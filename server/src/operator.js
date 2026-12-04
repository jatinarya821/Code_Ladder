import mongoose from 'mongoose'
import { Group, User } from './models.js'

const [command, ...args] = process.argv.slice(2)
async function ensureGroup(type, name, parentBatchId = null) {
  name = name.trim()
  if (!name) throw new Error('Group names must contain text.')
  const filter = { type, nameKey: name.toLowerCase(), parentBatchId }
  const group = await Group.findOneAndUpdate(filter, { $setOnInsert: { ...filter, name, active: true } }, {
    new: true, upsert: true, setDefaultsOnInsert: true,
  })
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
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/code_ladder', { serverSelectionTimeoutMS: 5000 })
  if (command === 'promote') {
    const result = await User.updateOne({ _id: args[0] }, { $set: { role: 'admin' } })
    if (!result.matchedCount) throw new Error('Account not found.')
    console.log('Admin role confirmed for', args[0])
  } else if (command === 'groups') {
    await Group.createIndexes()
    const batch = await ensureGroup('batch', args[0])
    await ensureGroup('section', args[1], batch._id)
    if (args[2]) await ensureGroup('club', args[2])
    console.log('Registration groups are ready.')
  }
} catch (err) {
  console.error(err.name === 'Error' ? err.message : 'Operation failed: ' + err.name)
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
