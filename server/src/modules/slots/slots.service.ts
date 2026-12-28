
import Service from '../../models/service.js';
import Slot from '../../models/slots.js';

import type { GenerateSlotsInput, UpdateSlotAvailabilityInput} from './slots.schema.js';

export const generateSlots = async (
  serviceId: string,
  input: GenerateSlotsInput
) => {
  const service = await Service.findById(serviceId);

  if (!service) {
    throw new Error('Service not found');
  }

  const { fromDate, toDate, dailyStart, dailyEnd } = input;

  const durationMs = service.durationMins * 60 * 1000;

  const [startHour, startMinute] = dailyStart
    .split(':')
    .map(Number);

  const [endHour, endMinute] = dailyEnd
    .split(':')
    .map(Number);

  const startMinutes = startHour * 60 + startMinute;
  const endMinutes = endHour * 60 + endMinute;

  const generatedSlots = [];

  // Iterate through each calendar date, inclusively.
  const currentDate = new Date(`${fromDate}T00:00:00.000Z`);
  const lastDate = new Date(`${toDate}T00:00:00.000Z`);

  while (currentDate <= lastDate) {
    const dateString = currentDate.toISOString().slice(0, 10);

    const dailyStartTime = new Date(
      `${dateString}T${dailyStart}:00.000Z`
    );

    const dailyEndTime = new Date(
      `${dateString}T${dailyEnd}:00.000Z`
    );

    let slotStart = dailyStartTime.getTime();

    while (slotStart + durationMs <= dailyEndTime.getTime()) {
      const slotEnd = slotStart + durationMs;

      generatedSlots.push({
        service: service._id,
        startTime: new Date(slotStart),
        endTime: new Date(slotEnd),
        status: 'available',
        bookedBy: null,
      });

      slotStart = slotEnd;
    }

    // Advance by one UTC calendar day.
    currentDate.setUTCDate(currentDate.getUTCDate() + 1);
  }

  if (generatedSlots.length === 0) {
    return {
      requestedSlots: 0,
      message: 'No slots fit within the specified working hours',
    };
  }

  try {
    const insertedSlots = await Slot.insertMany(
      generatedSlots,
      { ordered: false }
    );

    return {
      requestedSlots: generatedSlots.length,
      insertedSlots: insertedSlots.length,
      skippedSlots: generatedSlots.length - insertedSlots.length,
    };
  } catch (error: unknown) {
    // An unordered insert can insert valid documents and still
    // throw when duplicate-key errors occur.
    const mongoError = error as {
      code?: number;
      writeErrors?: Array<{ code?: number }>;
    };

    const isDuplicateOnly =
      mongoError.code === 11000 ||
      (
        Array.isArray(mongoError.writeErrors) &&
        mongoError.writeErrors.length > 0 &&
        mongoError.writeErrors.every(
          (writeError) => writeError.code === 11000
        )
      );

    if (!isDuplicateOnly) {
      throw error;
    }

    // Query the requested time range to report how many
    // matching slots exist after the unordered insertion.
    const firstStart = generatedSlots[0].startTime;
    const lastEnd = generatedSlots[generatedSlots.length - 1].endTime;

    const existingCount = await Slot.countDocuments({
      service: service._id,
      startTime: { $gte: firstStart, $lt: lastEnd },
    });

    return {
      requestedSlots: generatedSlots.length,
      insertedSlots: null,
      existingOrInsertedSlots: existingCount,
      message: 'Generation completed; duplicate slots were skipped',
    };
  }
};

export const updateSlotAvailability = async (
  serviceId: string,
  slotId: string,
  adminId: string,
  input: UpdateSlotAvailabilityInput
) => {
  const now = new Date();

  const filter = {
    _id: slotId,
    service: serviceId,
    status: input.status === 'unavailable'
      ? 'available'
      : 'unavailable',
  };

  const update =
    input.status === 'unavailable'
      ? {
          $set: {
            status: 'unavailable',
            unavailableReason: input.reason,
            unavailableBy: adminId,
            unavailableAt: now,
          },
        }
      : {
          $set: {
            status: 'available',
            bookedBy: null,
            unavailableReason: null,
            unavailableBy: null,
            unavailableAt: null,
          },
        };

  const slot = await Slot.findOneAndUpdate(
    filter,
    update,
    {
      new: true,
      runValidators: true,
    }
  );

  if (!slot) {
    const existingSlot = await Slot.findOne({
      _id: slotId,
      service: serviceId,
    });

    if (!existingSlot) {
      throw new Error('Slot not found');
    }

    if (existingSlot.status === 'booked') {
      throw new Error('Booked slot cannot be marked unavailable');
    }

    throw new Error(
      input.status === 'unavailable'
        ? 'Slot is not currently available'
        : 'Slot is not currently unavailable'
    );
  }

  return slot;
};


export const getSlotsByDate = async (
  serviceId: string,
  date: string
) => {
  const service = await Service.findOne({
    _id: serviceId,
    isActive: true,
  });

  if (!service) {
    throw new Error('Service not found');
  }

  const startOfDay = new Date(`${date}T00:00:00.000Z`);

  const endOfDay = new Date(startOfDay);
  endOfDay.setUTCDate(endOfDay.getUTCDate() + 1);

  const slots = await Slot.find({
    service: serviceId,
    startTime: {
      $gte: startOfDay,
      $lt: endOfDay,
    },
  }).sort({ startTime: 1 });

  return slots;
};
