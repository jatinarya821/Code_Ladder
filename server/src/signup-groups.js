import { Group } from './models.js'
import { reserveGroups } from './group-reservations.js'

export async function findOrCreateGroup(type, name, parentBatchId = null, session = null) {
  name = name.trim()
  if (!name) throw new Error('Group names must contain text.')
  const filter = { type, nameKey: name.toLowerCase(), parentBatchId }
  const now = new Date()
  return Group.findOneAndUpdate(filter, {
    $setOnInsert: { name, active: true, createdAt: now, updatedAt: now },
  }, { new: true, upsert: true, timestamps: false, session })
}

export async function provisionSignupGroups() {
  const migrations = Group.db.collection('migrations')
  const migration = { _id: 'signup-batches-2024-2029-section-a' }
  if (await migrations.findOne(migration)) return

  for (let year = 2024; year <= 2029; year++) {
    const batch = await findOrCreateGroup('batch', String(year))
    if (batch.active) await reserveGroups([{ _id: batch._id, type: 'batch' }], session => findOrCreateGroup('section', 'A', batch._id, session))
  }
  await migrations.updateOne(migration, { $setOnInsert: { completedAt: new Date() } }, { upsert: true })
}
