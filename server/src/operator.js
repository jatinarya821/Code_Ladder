import mongoose from 'mongoose'
import { Group, User } from './models.js'
import { findOrCreateGroup } from './signup-groups.js'
import { reserveGroups } from './group-reservations.js'

const [command, ...args] = process.argv.slice(2)
async function ensureGroup(type, name, parentBatchId = null, session = null) {
  const group = await findOrCreateGroup(type, name, parentBatchId, session)
  if (!group.active) throw new Error('That group is archived.')
  return group
}

try {
  if (command === 'promote' && (args.length !== 1 || !mongoose.isObjectIdOrHexString(args[0]))) {
    throw new Error('Usage: npm run promote-admin -- <userId>')
  }
  if (command === 'groups' && (args.length < 2 || args.length > 3 || args.some(v => !v.trim()))) {
    throw new Error('Usage: npm run add-groups -- <batch> <section> [club]')
  }
  if (command === 'recover-group-locks' && (args.length !== 1 || args[0] !== '--confirm-api-stopped')) {
    throw new Error('Stop every API instance and group operator first; then run npm run recover-group-locks -- --confirm-api-stopped')
  }
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/code_ladder', { serverSelectionTimeoutMS: 5000 })
  if (command === 'promote') {
    const result = await User.updateOne({ _id: args[0] }, { $set: { role: 'admin' } })
    if (!result.matchedCount) throw new Error('Account not found.')
    console.log('Admin role confirmed for', args[0])
  } else if (command === 'recover-group-locks') {
    const result = await Group.updateMany(
      { $or: [{ deleting: true }, { pendingReferences: { $ne: 0, $exists: true } }] },
      { $set: { deleting: false, pendingReferences: 0 } },
    )
    console.log('Cleared old group locks:', result.modifiedCount)
  } else if (command === 'groups') {
    await Group.createIndexes()
    const batch = await ensureGroup('batch', args[0])
    await reserveGroups([{ _id: batch._id, type: 'batch' }], session => ensureGroup('section', args[1], batch._id, session))
    if (args[2]) await ensureGroup('club', args[2])
    console.log('Registration groups are ready.')
  }
} catch (err) {
  console.error(err.name === 'Error' ? err.message : 'Operation failed: ' + err.name)
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
