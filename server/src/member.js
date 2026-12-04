import { Router } from 'express'
import mongoose from 'mongoose'
import { Problem, User } from './models.js'
import { catalog } from './catalog.js'
import { account } from './auth.js'
import { fail, fields, pagination, textField } from './validation.js'
import { problemUrl } from './problem-url.js'

export const personal = Router()
personal.get('/', (req, res) => res.json(account(req.user)))

personal.patch('/goals', async (req, res) => {
  const goals = fields(req.body, ['dailyGoal', 'weeklyTarget'])
  if (Object.values(goals).some(n => !Number.isSafeInteger(n) || n < 1)) fail(400, 'Targets must be positive whole numbers.')
  const user = await User.findByIdAndUpdate(req.user.id, { $set: goals }, { new: true, runValidators: true })
  if (!user) fail(401, 'Sign in to continue.')
  res.json(account(user))
})

const categories = { platform: catalog.platforms, topic: catalog.topics, difficulty: catalog.difficulties }
function checkCategories(data) {
  for (const [key, choices] of Object.entries(categories)) {
    if (Object.hasOwn(data, key) && !choices.some(item => item.key === data[key])) fail(400, 'Choose a valid ' + key + '.')
  }
}
personal.get('/problems', async (req, res) => {
  const { page, limit, skip } = pagination(req.query)
  checkCategories(req.query)
  const filter = { userId: req.user._id }
  for (const field of Object.keys(categories)) {
    if (req.query[field]) filter[field] = req.query[field]
  }
  const rows = await Problem.find(filter).sort({ solvedOn: -1, _id: -1 }).skip(skip).limit(limit + 1).lean()
  res.json({ items: rows.slice(0, limit), page, limit, hasMore: rows.length > limit })
})

function applyProblem(entry, body) {
  const allowed = ['title', 'url', 'platform', 'topic', 'difficulty', 'solvedOn']
  fields(body, allowed)
  checkCategories(body)
  if ('title' in body) entry.title = textField(body.title, 'title', 200)
  if ('solvedOn' in body) entry.solvedOn = textField(body.solvedOn, 'solve date', 10)
  for (const key of Object.keys(categories)) if (key in body) entry[key] = body[key]
  Object.assign(entry, problemUrl('url' in body ? body.url : entry.url, entry.platform))
}

personal.post('/problems', async (req, res) => {
  const entry = new Problem({ userId: req.user.id })
  applyProblem(entry, req.body)
  await entry.save()
  res.status(201).json(entry)
})

function ownerFilter(req) {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) fail(400, 'Invalid problem ID.')
  return { _id: req.params.id, userId: req.user._id }
}
personal.patch('/problems/:id', async (req, res) => {
  const entry = await Problem.findOne(ownerFilter(req))
  if (!entry) fail(404, 'Problem not found.')
  applyProblem(entry, req.body)
  await entry.save()
  res.json(entry)
})
personal.delete('/problems/:id', async (req, res) => {
  const result = await Problem.deleteOne(ownerFilter(req))
  if (!result.deletedCount) fail(404, 'Problem not found.')
  res.sendStatus(204)
})

export async function listUsers(req, res) {
  const { page, limit, skip } = pagination(req.query)
  const users = await User.find().sort({ _id: 1 }).skip(skip).limit(limit + 1)
  res.json({ items: users.slice(0, limit).map(account), page, limit, hasMore: users.length > limit })
}
