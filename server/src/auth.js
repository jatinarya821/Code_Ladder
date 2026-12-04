import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import { Router } from 'express'
import { Group, User } from './models.js'
import { fail, fields, textField } from './validation.js'

const derive = promisify(scrypt)
const options = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }
const issuer = 'code-ladder'
const missingUserHash = 's1:' + randomBytes(16).toString('hex') + ':' + randomBytes(32).toString('hex')

export function requireSecret() {
  if (Buffer.byteLength(process.env.JWT_SECRET || '') < 32) {
    throw new Error('Set JWT_SECRET to at least 32 random bytes.')
  }
}

function account(user) {
  const { _id, name, email, role, batchId, sectionId, clubId, dailyGoal, weeklyTarget } = user
  return { _id, name, email, role, batchId, sectionId, clubId, dailyGoal, weeklyTarget }
}

function session(user) {
  const token = jwt.sign({}, process.env.JWT_SECRET, {
    subject: user.id, issuer, expiresIn: '1h', algorithm: 'HS256',
  })
  return { token, user: account(user) }
}

function credentials(body) {
  const email = textField(body.email, 'email address', 254).toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail(400, 'Enter a valid email address.')
  if (typeof body.password !== 'string' || !body.password.length || body.password.length > 128) {
    fail(400, 'Enter a password of up to 128 characters.')
  }
  return { email, password: body.password }
}

export const auth = Router()
auth.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); next() })
auth.post('/register', async (req, res) => {
  const body = fields(req.body, ['name', 'email', 'password', 'batchId', 'sectionId', 'clubId'])
  const { email, password } = credentials(body)
  if (password.length < 8) fail(400, 'Use at least 8 characters for your password.')
  const name = textField(body.name, 'name', 100)
  const { batchId, sectionId, clubId = null } = body
  if (![batchId, sectionId, ...(clubId === null ? [] : [clubId])].every(id => mongoose.isObjectIdOrHexString(id))) {
    fail(400, 'Choose valid groups.')
  }
  const [batch, section, club] = await Promise.all([
    Group.exists({ _id: batchId, type: 'batch', active: true }),
    Group.exists({ _id: sectionId, type: 'section', parentBatchId: batchId, active: true }),
    clubId ? Group.exists({ _id: clubId, type: 'club', active: true }) : true,
  ])
  if (!batch || !section || !club) fail(400, 'Choose an active batch, a section in that batch, and an available club.')
  const salt = randomBytes(16).toString('hex')
  const hash = await derive(password, salt, 32, options)
  const user = await User.create({ name, email, batchId, sectionId, clubId, passwordHash: 's1:' + salt + ':' + hash.toString('hex') })
  res.status(201).json(session(user))
})

auth.post('/login', async (req, res) => {
  const { email, password } = credentials(fields(req.body, ['email', 'password']))
  const user = await User.findOne({ email }).select('+passwordHash')
  const [, salt, stored] = (user?.passwordHash || missingUserHash).split(':')
  const actual = await derive(password, salt, 32, options)
  if (!timingSafeEqual(actual, Buffer.from(stored, 'hex')) || !user) fail(401, 'Email or password is incorrect.')
  res.json(session(user))
})

export async function member(req, res, next) {
  res.set('Cache-Control', 'no-store')
  const token = /^Bearer ([^\s]+)$/i.exec(req.get('Authorization') || '')?.[1]
  let claims
  try { claims = jwt.verify(token, process.env.JWT_SECRET, { issuer, algorithms: ['HS256'] }) }
  catch { fail(401, 'Sign in to continue.') }
  if (!mongoose.isObjectIdOrHexString(claims.sub)) fail(401, 'Sign in to continue.')
  req.user = await User.findById(claims.sub)
  if (!req.user) fail(401, 'Sign in to continue.')
  next()
}

export function admin(req, _res, next) {
  if (req.user.role !== 'admin') fail(403, 'Admin access required.')
  next()
}

export { account }
