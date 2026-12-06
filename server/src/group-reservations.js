import { Group } from './models.js'
import { fail } from './validation.js'

// A reservation prevents a group from being removed while a reference is created.
export async function reserveGroups(filters, action) {
  const reserved = []
  try {
    for (const filter of filters) {
      const group = await Group.findOneAndUpdate(
        { ...filter, active: true, deleting: { $ne: true } },
        { $inc: { pendingReferences: 1 } },
        { new: true },
      )
      if (!group) fail(400, 'Choose available, active groups.')
      reserved.push(group._id)
    }
    return await action()
  } finally {
    for (const id of reserved) await Group.updateOne({ _id: id }, { $inc: { pendingReferences: -1 } })
  }
}
