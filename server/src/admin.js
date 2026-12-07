import { Router } from 'express'
import mongoose from 'mongoose'
import { Group, Problem, User } from './models.js'
import { fail, fields, pagination, textField } from './validation.js'
import { reserveGroups } from './group-reservations.js'

export const adminRoutes = Router()
adminRoutes.get('/problems', async (req, res) => {
  const { page, limit, skip } = pagination(req.query)
  const rows = await Problem.find().populate('userId', 'name').sort({ _id: -1 }).skip(skip).limit(limit + 1).lean()
  res.json({ items: rows.slice(0, limit), page, limit, hasMore: rows.length > limit })
})
adminRoutes.delete('/problems/:id', async (req, res) => {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) fail(400, 'Invalid problem ID.')
  if (!(await Problem.deleteOne({ _id: req.params.id })).deletedCount) fail(404, 'Problem not found.')
  res.sendStatus(204)
})
adminRoutes.get('/groups', async (req, res) => {
  const { page, limit, skip } = pagination(req.query)
  const items = await Group.find().sort({ type: 1, nameKey: 1, _id: 1 }).skip(skip).limit(limit + 1).lean()
  res.json({ items: items.slice(0, limit), page, limit, hasMore: items.length > limit })
})
adminRoutes.get('/groups/:id/usage', async (req, res) => {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) fail(400, 'Invalid group ID.')
  const group = await Group.findById(req.params.id).lean()
  if (!group) fail(404, 'Group not found.')
  const field = { batch: 'batchId', section: 'sectionId', club: 'clubId' }[group.type]
  const [members, sections] = await Promise.all([
    User.countDocuments({ [field]: group._id }),
    group.type === 'batch' ? Group.countDocuments({ parentBatchId: group._id }) : 0,
  ])
  res.json({ members, sections })
})
adminRoutes.post('/groups', async (req, res) => {
  const body = fields(req.body, ['type', 'name', 'parentBatchId'])
  if (!['batch', 'section', 'club'].includes(body.type)) fail(400, 'Choose a valid group type.')
  const name = textField(body.name, 'group name', 100)
  let parentBatchId = null
  if (body.type === 'section') {
    if (!mongoose.isObjectIdOrHexString(body.parentBatchId)) fail(400, 'Choose an active parent batch.')
    const parent = await Group.findOne({ _id: body.parentBatchId, type: 'batch', active: true })
    if (!parent) fail(400, 'Choose an active parent batch.')
    parentBatchId = parent._id
  } else if (body.parentBatchId) fail(400, 'Only sections have a parent batch.')
  const create = async session => (await Group.create([{ type: body.type, name, parentBatchId }], session ? { session } : {}))[0]
  const group = parentBatchId ? await reserveGroups([{ _id: parentBatchId, type: 'batch' }], create) : await create()
  res.status(201).json(group)
})
adminRoutes.delete('/groups/:id', async (req, res) => {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) fail(400, 'Invalid group ID.')
  const session = await mongoose.startSession()
  try {
    const result = await session.withTransaction(async () => {
      // Keep the legacy flags in the filter during rolling deployments.
      const group = await Group.findOneAndUpdate(
        { _id: req.params.id, deleting: { $ne: true }, pendingReferences: { $in: [0, null] } },
        { $set: { deleting: true } }, { new: true, session },
      )
      if (!group) {
        if (!await Group.exists({ _id: req.params.id }).session(session)) fail(404, 'Group not found.')
        fail(409, 'This group is being used or changed. Try again.')
      }
      const field = { batch: 'batchId', section: 'sectionId', club: 'clubId' }[group.type]
      const members = await User.countDocuments({ [field]: group._id }).session(session)
      const sections = group.type === 'batch' ? await Group.countDocuments({ parentBatchId: group._id }).session(session) : 0
      if (members || sections) {
        // Undo the flag within the transaction before committing the response.
        await Group.updateOne({ _id: group._id }, { $set: { deleting: false } }, { session })
        return { members, sections }
      }
      await Group.deleteOne({ _id: group._id, deleting: true }, { session })
      return null
    })
    if (result) return res.status(409).json({ error: 'Cannot delete this group while it has linked members or sections.', ...result })
    res.sendStatus(204)
  } finally {
    await session.endSession()
  }
})
adminRoutes.patch('/groups/:id', async (req, res) => {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) fail(400, 'Invalid group ID.')
  const body = fields(req.body, ['name', 'active'])
  const group = await Group.findById(req.params.id)
  if (!group) fail(404, 'Group not found.')
  if ('name' in body) group.name = textField(body.name, 'group name', 100)
  if ('active' in body) {
    if (typeof body.active !== 'boolean') fail(400, 'Invalid group status.')
    group.active = body.active
  }
  await group.save()
  res.json(group)
})
