import express from 'express'
import mongoose from 'mongoose'
import { catalog } from './catalog.js'
import { Group, Problem, User, groupTypes } from './models.js'
import { admin, auth, member, requireSecret } from './auth.js'
import { listUsers, personal } from './member.js'
import { pagination } from './validation.js'
import { provisionSignupGroups } from './signup-groups.js'
import { community, dashboard, leaderboard, profile } from './progress.js'
import { adminRoutes } from './admin.js'

const app = express()
app.disable('x-powered-by')
app.set('query parser', 'simple')
const origin = process.env.CLIENT_ORIGIN || 'http://localhost:5173'
app.use((req, res, next) => {
  res.vary('Origin')
  if (req.get('Origin') === origin) {
    res.set('Access-Control-Allow-Origin', origin)
    if (req.method === 'OPTIONS') {
      res.set('Access-Control-Allow-Headers', 'Authorization, Content-Type')
      res.set('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS')
      return res.sendStatus(204)
    }
  }
  next()
})

app.get('/api/v1/health', async (_req, res) => {
  res.set('Cache-Control', 'no-store')
  try {
    await mongoose.connection.db.command({ ping: 1 }, { timeoutMS: 2000 })
    res.json({ status: 'ready' })
  } catch {
    res.status(503).json({ status: 'unavailable' })
  }
})

app.get('/api/v1/catalog', (_req, res) => res.json(catalog))
app.get('/api/v1/community', community)
app.get('/api/v1/leaderboards', leaderboard)
app.get('/api/v1/profiles/:userId', profile)

app.get('/api/v1/groups', async (req, res) => {
  const { type, parentBatchId } = req.query
  const { page, limit, skip } = pagination(req.query)
  if (type !== undefined && !groupTypes.includes(type)) {
    return res.status(400).json({ error: 'Choose batch, section or club.' })
  }
  if (parentBatchId !== undefined && !mongoose.isObjectIdOrHexString(parentBatchId)) {
    return res.status(400).json({ error: 'Invalid parentBatchId.' })
  }
  const filter = { active: true, deleting: { $ne: true } }
  if (type) filter.type = type
  if (parentBatchId) filter.parentBatchId = parentBatchId
  const items = await Group.find(filter).select('_id type name parentBatchId')
    .sort({ nameKey: 1, _id: 1 }).skip(skip).limit(limit + 1).lean()
  res.json({ items: items.slice(0, limit), page, limit, hasMore: items.length > limit })
})

app.use('/api/v1', express.json({ limit: '16kb' }))
app.use('/api/v1/auth', auth)
app.get('/api/v1/me/dashboard', member, dashboard)
app.use('/api/v1/me', member, personal)
app.get('/api/v1/admin/users', member, admin, listUsers)
app.use('/api/v1/admin', member, admin, adminRoutes)
app.use((_req, res) => res.status(404).json({ error: 'Route not found.' }))
app.use((err, _req, res, _next) => {
  if (err.publicStatus) return res.status(err.publicStatus).json({ error: err.message })
  if (err.code === 11000) {
    const message = err.keyPattern?.email ? 'This email is already registered.' : err.keyPattern?.nameKey ? 'This group already exists.' : 'This problem is already in your log.'
    return res.status(409).json({ error: message })
  }
  if (err.name === 'VersionError') return res.status(409).json({ error: 'This entry changed. Refresh your list.' })
  if (err.name === 'ValidationError') {
    const message = err.errors?.solvedOn ? 'Choose a valid solve date up to today in India.' : 'Check the required fields.'
    return res.status(400).json({ error: message })
  }
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON.' })
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Request is too large.' })
  res.status(503).json({ error: 'Service unavailable.' })
})

requireSecret()
let server
try {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/code_ladder', {
    serverSelectionTimeoutMS: 5000, bufferCommands: false,
  })
  const topology = await mongoose.connection.db.admin().command({ hello: 1 })
  if (!topology.setName && topology.msg !== 'isdbgrid') {
    throw new Error('MongoDB transactions require a replica set or sharded cluster.')
  }
  await Promise.all([Group.createIndexes(), User.createIndexes(), Problem.createIndexes()])
  await provisionSignupGroups()
  server = app.listen(Number(process.env.PORT || 4000), () => {
    console.log('Code Ladder API listening on port', server.address().port)
  })
} catch (error) {
  console.error('Database startup failed. Check MONGODB_URI, database access, replica set and existing indexes.', error.name)
  if (error.message === 'MongoDB transactions require a replica set or sharded cluster.') console.error(error.message)
  process.exitCode = 1
  await mongoose.disconnect()
}

async function shutdown() {
  if (server) await new Promise(resolve => server.close(resolve))
  await mongoose.disconnect()
}
process.once('SIGINT', shutdown)
process.once('SIGTERM', shutdown)
