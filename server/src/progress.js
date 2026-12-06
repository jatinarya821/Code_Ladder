import { catalog } from './catalog.js'
import { Problem, User, Group } from './models.js'
import { fail, pagination } from './validation.js'
import mongoose from 'mongoose'

const dayMs = 86400000
const format = date => date.toISOString().slice(0, 10)
export function indiaToday(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}
export function weekStart(today) {
  const date = new Date(today + 'T00:00:00Z')
  date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7)
  return format(date)
}
export function summarize(entries, today = indiaToday()) {
  const start = weekStart(today)
  const dates = [...new Set(entries.map(p => p.solvedOn).filter(d => d <= today))].sort()
  let longest = 0, currentRun = 0, previous = null
  for (const date of dates) {
    const stamp = Date.parse(date + 'T00:00:00Z')
    currentRun = previous !== null && stamp - previous === dayMs ? currentRun + 1 : 1
    longest = Math.max(longest, currentRun)
    previous = stamp
  }
  const todayStamp = Date.parse(today + 'T00:00:00Z')
  const current = previous !== null && todayStamp - previous <= dayMs ? currentRun : 0
  const weights = Object.fromEntries(catalog.difficulties.map(d => [d.key, d.points]))
  const topics = Object.fromEntries(catalog.topics.map(t => [t.key, 0]))
  const difficulties = Object.fromEntries(catalog.difficulties.map(d => [d.key, 0]))
  let points = 0, daily = 0, weekly = 0
  for (const entry of entries) {
    points += weights[entry.difficulty] || 0
    if (Object.hasOwn(topics, entry.topic)) topics[entry.topic]++
    if (Object.hasOwn(difficulties, entry.difficulty)) difficulties[entry.difficulty]++
    if (entry.solvedOn === today) daily++
    if (entry.solvedOn >= start && entry.solvedOn <= today) weekly++
  }
  return { total: entries.length, points, daily, weekly, currentStreak: current, longestStreak: longest, topics, difficulties }
}
export async function dashboard(req, res) {
  const entries = await Problem.find({ userId: req.user._id }).select('solvedOn topic difficulty').lean()
  res.json({ ...summarize(entries), dailyGoal: req.user.dailyGoal, weeklyTarget: req.user.weeklyTarget })
}
export async function community(_req, res) {
  const today = indiaToday()
  const start = weekStart(today)
  const entries = await Problem.aggregate([
    { $match: { solvedOn: { $gte: start, $lte: today } } },
    { $group: { _id: { date: '$solvedOn', difficulty: '$difficulty' }, count: { $sum: 1 }, users: { $addToSet: '$userId' } } },
  ])
  const dates = Array.from({ length: 7 }, (_, i) => format(new Date(Date.parse(start + 'T00:00:00Z') + i * dayMs)))
  const users = new Set()
  const difficulties = Object.fromEntries(catalog.difficulties.map(d => [d.key, 0]))
  const days = dates.map(date => ({ date, count: 0 }))
  for (const entry of entries) {
    days.find(day => day.date === entry._id.date).count += entry.count
    if (Object.hasOwn(difficulties, entry._id.difficulty)) difficulties[entry._id.difficulty] += entry.count
    entry.users.forEach(id => users.add(String(id)))
  }
  res.json({ start, days, students: users.size, difficulties })
}
export async function profile(req, res) {
  if (!mongoose.isObjectIdOrHexString(req.params.userId)) fail(400, 'Invalid profile ID.')
  const user = await User.findById(req.params.userId).select('name').lean()
  if (!user) fail(404, 'Profile not found.')
  const entries = await Problem.find({ userId: user._id }).select('solvedOn topic difficulty').lean()
  res.json({ id: user._id, name: user.name, ...summarize(entries) })
}
export async function leaderboard(req, res) {
  const { period = 'weekly', groupId } = req.query
  if (!['weekly', 'all'].includes(period)) fail(400, 'Choose weekly or all.')
  const { page, limit, skip } = pagination(req.query)
  const filter = {}
  if (groupId !== undefined) {
    if (!mongoose.isObjectIdOrHexString(groupId)) fail(400, 'Invalid group ID.')
    const group = await Group.findById(groupId).lean()
    if (!group) fail(404, 'Group not found.')
    filter[{ batch:'batchId', section:'sectionId', club:'clubId' }[group.type]] = group._id
  }
  const users = await User.find(filter).select('name').lean()
  const today = indiaToday()
  const match = { userId: { $in: users.map(u => u._id) } }
  if (period === 'weekly') match.solvedOn = { $gte: weekStart(today), $lte: today }
  const totals = await Problem.aggregate([
    { $match: match },
    { $group: { _id: '$userId', solved: { $sum: 1 }, points: { $sum: { $switch: {
      branches: catalog.difficulties.map(d => ({ case: { $eq: ['$difficulty', d.key] }, then: d.points })), default: 0,
    } } } } },
  ])
  const byId = new Map(totals.map(t => [String(t._id), t]))
  const ranked = users.map(u => ({ id: String(u._id), name: u.name, solved: byId.get(String(u._id))?.solved || 0, points: byId.get(String(u._id))?.points || 0 }))
    .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name) || a.id.localeCompare(b.id))
  let rank = 0
  ranked.forEach((row, index) => { if (!index || row.points !== ranked[index - 1].points) rank = index + 1; row.rank = rank })
  res.json({ items: ranked.slice(skip, skip + limit), page, limit, hasMore: skip + limit < ranked.length, total: ranked.length })
}
