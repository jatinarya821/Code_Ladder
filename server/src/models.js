import mongoose from 'mongoose'
import { catalog } from './catalog.js'

const { Schema } = mongoose
const options = { timestamps: true, autoIndex: false }
const requiredText = { type: String, required: true, trim: true }
const groupRef = { type: Schema.Types.ObjectId, ref: 'Group' }
export const groupTypes = ['batch', 'section', 'club']

const groupSchema = new Schema({
  type: { type: String, required: true, enum: groupTypes },
  name: requiredText,
  nameKey: requiredText,
  parentBatchId: {
    ...groupRef, default: null,
    required() { return this.type === 'section' },
    validate(value) { return value == null || this.type === 'section' },
  },
  active: { type: Boolean, default: true, required: true },
  pendingReferences: { type: Number, default: 0, min: 0 },
  deleting: { type: Boolean, default: false },
}, options)
groupSchema.pre('validate', function () {
  this.nameKey = this.name?.toLowerCase()
})
groupSchema.index({ type: 1, parentBatchId: 1, nameKey: 1 }, { unique: true })

const goal = { type: Number, required: true, min: 1, validate: Number.isSafeInteger }
const userSchema = new Schema({
  name: requiredText,
  email: { ...requiredText, lowercase: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['student', 'admin'], required: true, default: 'student' },
  batchId: { ...groupRef, required: true },
  sectionId: { ...groupRef, required: true },
  clubId: { ...groupRef, default: null },
  dailyGoal: { ...goal, default: 2 },
  weeklyTarget: { ...goal, default: 10 },
}, options)
userSchema.index({ email: 1 }, { unique: true })
userSchema.index({ batchId: 1 })
userSchema.index({ sectionId: 1 })
userSchema.index({ clubId: 1 })

function catalogField(entries) {
  return { type: String, required: true, enum: entries.map(entry => entry.key) }
}

const istDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
})
function validSolveDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value + 'T00:00:00Z')
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value &&
    value <= istDate.format(new Date())
}

const problemSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  title: requiredText,
  url: requiredText,
  canonicalUrl: requiredText,
  platform: catalogField(catalog.platforms),
  topic: catalogField(catalog.topics),
  difficulty: catalogField(catalog.difficulties),
  solvedOn: { type: String, required: true, validate: validSolveDate },
}, { ...options, optimisticConcurrency: true })
problemSchema.index({ userId: 1, canonicalUrl: 1 }, { unique: true })
problemSchema.index({ userId: 1, solvedOn: -1 })
problemSchema.index({ solvedOn: 1, userId: 1 })

export const Group = mongoose.model('Group', groupSchema)
export const User = mongoose.model('User', userSchema)
export const Problem = mongoose.model('Problem', problemSchema)
