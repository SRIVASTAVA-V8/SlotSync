
import Service from '../../models/service.js';
import Slot from '../../models/slots.js';

import type {
  GenerateSlotsInput,
  UpdateSlotAvailabilityInput,
} from './slots.schema.js';

import {
  istToUtc,
  getIstDayRange,
} from '../../utils/timezone.js';

import { emitSlotUpdate } from '../../config/socket.js';

// GENERATE SLOTS
export const generateSlots = async (
  serviceId: string,
  input: GenerateSlotsInput
) => {
  const service = await Service.findById(serviceId);

  if (!service) {
    throw new Error('Service not found');
  }

  if (!service.isActive) {
    throw new Error('Cannot generate slots for inactive service');
  }

  const durationMs = service.durationMins * 60 * 1000;

  const [startHours, startMinutes] =
    input.dailyStart.split(':').map(Number);

  const [endHours, endMinutes] =
    input.dailyEnd.split(':').map(Number);

  const dailyStartMinutes = startHours * 60 + startMinutes;
  const dailyEndMinutes = endHours * 60 + endMinutes;

  const generatedSlots = [];

  const [fromYear, fromMonth, fromDay] =
    input.fromDate.split('-').map(Number);

  const [toYear, toMonth, toDay] =
    input.toDate.split('-').map(Number);

  const currentDate = new Date(
    Date.UTC(fromYear, fromMonth - 1, fromDay)
  );

  const lastDate = new Date(
    Date.UTC(toYear, toMonth - 1, toDay)
  );

  // Capture current time once for consistent filtering.
  const now = new Date();

  while (currentDate <= lastDate) {
    const date = [
      currentDate.getUTCFullYear(),
      String(currentDate.getUTCMonth() + 1).padStart(2, '0'),
      String(currentDate.getUTCDate()).padStart(2, '0'),
    ].join('-');

    for (
      let minute = dailyStartMinutes;
      minute + service.durationMins <= dailyEndMinutes;
      minute += service.durationMins
    ) {
      const hours = Math.floor(minute / 60);
      const mins = minute % 60;

      const time = `${String(hours).padStart(2, '0')}:${String(
        mins
      ).padStart(2, '0')}`;

      // Convert IST input to UTC for MongoDB.
      const startTime = istToUtc(date, time);

      const endTime = new Date(
        startTime.getTime() + durationMs
      );

      // Skip slots whose start time has passed.
      if (startTime <= now) {
        continue;
      }

      generatedSlots.push({
        service: service._id,
        startTime,
        endTime,
        status: 'available' as const,
        bookedBy: null,
      });
    }

    currentDate.setUTCDate(currentDate.getUTCDate() + 1);
  }

  if (generatedSlots.length === 0) {
    return {
      requestedSlots: 0,
      insertedSlots: 0,
      skippedSlots: 0,
      message: 'No future slots to generate',
    };
  }

  try {
    const inserted = await Slot.insertMany(
      generatedSlots,
      { ordered: false }
    );

    return {
      requestedSlots: generatedSlots.length,
      insertedSlots: inserted.length,
      skippedSlots: generatedSlots.length - inserted.length,
      message: 'Slots generated successfully',
    };
  } catch (error) {
    const bulkError = error as {
      insertedDocs?: unknown[];
      writeErrors?: { code?: number }[];
    };

    // Only handle duplicate-key errors as skipped slots.
    const writeErrors = bulkError.writeErrors;

    if (
      writeErrors?.length &&
      writeErrors.every((writeError) => writeError.code === 11000)
    ) {
      const insertedCount = bulkError.insertedDocs?.length ?? 0;

      return {
        requestedSlots: generatedSlots.length,
        insertedSlots: insertedCount,
        skippedSlots: generatedSlots.length - insertedCount,
        message: 'Existing slots were skipped',
      };
    }

    // Validation and other database errors should not be hidden.
    throw error;
  }
};


// UPDATE SLOT AVAILABILITY (ADMIN)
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
    startTime: { $gt: now },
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
      throw new Error('Booked slots cannot be modified');
    }

    if (existingSlot.startTime <= now) {
      throw new Error('Past slots cannot be modified');
    }

    throw new Error(
      input.status === 'unavailable'
        ? 'Slot is not currently available'
        : 'Slot is not currently unavailable'
    );
  }

  // Emit only after the database update succeeds.
  if (input.status === 'unavailable') {
    emitSlotUpdate(
      'slot:unavailable',
      slot.service.toString(),
      slot._id.toString(),
      'unavailable'
    );
  } else {
    emitSlotUpdate(
      'slot:released',
      slot.service.toString(),
      slot._id.toString(),
      'available'
    );
  }

  return slot;
};


// GET SLOTS BY DATE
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

  const { start, end } = getIstDayRange(date);

  return Slot.find({
    service: serviceId,
    startTime: {
      $gte: start,
      $lt: end,
    },
  }).sort({ startTime: 1 });
};
