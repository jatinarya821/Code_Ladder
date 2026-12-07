import mongoose from 'mongoose'
import { Group } from './models.js'
import { fail } from './validation.js'

// Both the reservation and its release are committed with the new reference.
// The write also makes concurrent group deletion conflict and retry.
export async function reserveGroups(filters, action) {
  const session = await mongoose.startSession()
  try {
    return await session.withTransaction(async () => {
      const reserved = []
      for (const filter of filters) {
        const group = await Group.findOneAndUpdate(
          { ...filter, active: true, deleting: { $ne: true } },
          { $inc: { pendingReferences: 1 } },
          { new: true, session },
        )
        if (!group) fail(400, 'Choose available, active groups.')
        reserved.push(group._id)
      }
      const result = await action(session)
      for (const id of reserved) await Group.updateOne({ _id: id }, { $inc: { pendingReferences: -1 } }, { session })
      return result
    })
  } finally {
    await session.endSession()
  }
}
