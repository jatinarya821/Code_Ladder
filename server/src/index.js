import express from 'express'
import mongoose from 'mongoose'
import { catalog } from './catalog.js'
import { Group, Problem, User, groupTypes } from './models.js'

const app = express()
app.disable('x-powered-by')
app.set('query parser', 'simple')
const origin = process.env.CLIENT_ORIGIN || 'http://localhost:5173'
app.use((req, res, next) => {
  res.vary('Origin')
  if (req.get('Origin') === origin) res.set('Access-Control-Allow-Origin', origin)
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

function positiveInteger(value) {
  return typeof value === 'string' && /^[1-9]\d*$/.test(value) && Number.isSafeInteger(Number(value))
}

app.get('/api/v1/groups', async (req, res) => {
  const { type, parentBatchId, page = '1', limit = '20' } = req.query
  if (!positiveInteger(page) || !positiveInteger(limit) || Number(limit) > 100 ||
      !Number.isSafeInteger((Number(page) - 1) * Number(limit))) {
    return res.status(400).json({ error: 'Use a positive page and a limit from 1 to 100.' })
  }
  if (type !== undefined && !groupTypes.includes(type)) {
    return res.status(400).json({ error: 'Choose batch, section or club.' })
  }
  if (parentBatchId !== undefined && !mongoose.isObjectIdOrHexString(parentBatchId)) {
    return res.status(400).json({ error: 'Invalid parentBatchId.' })
  }
  const filter = { active: true }
  if (type) filter.type = type
  if (parentBatchId) filter.parentBatchId = parentBatchId
  const items = await Group.find(filter).select('_id type name parentBatchId')
    .sort({ nameKey: 1, _id: 1 }).skip((Number(page) - 1) * Number(limit)).limit(Number(limit)).lean()
  res.json({ items, page: Number(page), limit: Number(limit) })
})

app.use((_req, res) => res.status(404).json({ error: 'Route not found.' }))
app.use((_err, _req, res, _next) => res.status(503).json({ error: 'Service unavailable.' }))

let server
try {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/code_ladder', {
    serverSelectionTimeoutMS: 5000, bufferCommands: false,
  })
  await Promise.all([Group.createIndexes(), User.createIndexes(), Problem.createIndexes()])
  server = app.listen(Number(process.env.PORT || 4000), () => {
    console.log('Code Ladder API listening on port', server.address().port)
  })
} catch (error) {
  console.error('Database startup failed. Check MONGODB_URI, database access and existing indexes.', error.name)
  process.exitCode = 1
  await mongoose.disconnect()
}

async function shutdown() {
  if (server) await new Promise(resolve => server.close(resolve))
  await mongoose.disconnect()
}
process.once('SIGINT', shutdown)
process.once('SIGTERM', shutdown)
