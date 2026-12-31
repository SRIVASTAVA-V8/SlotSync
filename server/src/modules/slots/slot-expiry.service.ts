
import Slot from '../../models/slots.js';
import { emitSlotUpdate } from '../../config/socket.js';

export const expirePastSlots = async () => {
  const now = new Date();

  // Find available slots whose start time has passed.
  const expiredCandidates = await Slot.find({
    status: 'available',
    startTime: { $lte: now },
  }).select('_id service');

  let expiredCount = 0;

  for (const candidate of expiredCandidates) {
    // Atomically expire this slot.
    const expiredSlot = await Slot.findOneAndUpdate(
      {
        _id: candidate._id,
        status: 'available',
        startTime: { $lte: now },
      },
      {
        $set: {
          status: 'unavailable',
          unavailableReason: 'Appointment time has passed',
          unavailableBy: null,
          unavailableAt: now,
        },
      },
      {
        new: true,
      }
    );

    // Another operation may have changed the slot already.
    if (!expiredSlot) {
      continue;
    }

    expiredCount++;

    emitSlotUpdate(
      'slot:unavailable',
      expiredSlot.service.toString(),
      expiredSlot._id.toString(),
      'unavailable'
    );
  }

  return expiredCount;
};
