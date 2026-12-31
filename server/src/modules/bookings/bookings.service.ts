
import mongoose from 'mongoose';

import Booking from '../../models/booking.js';
import Slot from '../../models/slots.js';
import Service from '../../models/service.js';

import type { CreateBookingInput } from './bookings.schema.js';
import { emitSlotUpdate } from '../../config/socket.js';

// CREATE BOOKING
export const createBooking = async (
  userId: string,
  input: CreateBookingInput
) => {
  const session = await mongoose.startSession();

  let bookedSlotId: string | null = null;
  let bookedServiceId: string | null = null;
  let booking;

  try {
    await session.withTransaction(async () => {
      // 1. Verify that the slot exists.
      const slotDetails = await Slot.findById(input.slotId)
        .select('service')
        .session(session);

      if (!slotDetails) {
        throw new Error('Slot not found');
      }

      // 2. Verify that the associated service is active.
      const service = await Service.findOne({
        _id: slotDetails.service,
        isActive: true,
      }).session(session);

      if (!service) {
        throw new Error('Service is inactive or not found');
      }

      // 3. Atomically claim the future available slot.
      const slot = await Slot.findOneAndUpdate(
        {
          _id: input.slotId,
          status: 'available',
          startTime: { $gt: new Date() },
        },
        {
          $set: {
            status: 'booked',
            bookedBy: userId,
          },
        },
        {
          new: true,
          session,
        }
      );

      if (!slot) {
        throw new Error('Slot is no longer available');
      }

      bookedSlotId = slot._id.toString();
      bookedServiceId = slot.service.toString();
      // 4. Create the booking in the same transaction.
      const [createdBooking] = await Booking.create(
        [
          {
            user: userId,
            slot: slot._id,
            service: slot.service,
          },
        ],
        { session }
      );

      booking = createdBooking;
    });

    // The transaction has committed successfully.
    if (!bookedSlotId || !bookedServiceId || !booking) {
      throw new Error('Booking transaction did not complete');
    }

    // 5. Notify clients only after successful commit.
    emitSlotUpdate(
      'slot:booked',
       bookedServiceId,
       bookedSlotId,
      'booked'
    );

    return booking;
  } finally {
    await session.endSession();
  }
};


// GET MY BOOKINGS
export const getMyBookings = async (userId: string) => {
  return Booking.find({
    user: userId,
  })
    .populate('service', 'name durationMins')
    .populate('slot', 'startTime endTime status')
    .sort({ createdAt: -1 });
};


// CANCEL BOOKING
export const cancelBooking = async (
  bookingId: string,
  userId: string,
  isAdmin: boolean
) => {
  const session = await mongoose.startSession();

  let releasedSlotId: string | null = null;
  let releasedServiceId: string | null = null;
  let cancelledBooking;

  try {
    await session.withTransaction(async () => {
      // 1. Build the ownership filter.
      const filter: {
        _id: string;
        status: 'confirmed';
        user?: string;
      } = {
        _id: bookingId,
        status: 'confirmed',
      };

      if (!isAdmin) {
        filter.user = userId;
      }

      // 2. Atomically mark the booking as cancelled.
      const booking = await Booking.findOneAndUpdate(
        filter,
        {
          $set: {
            status: 'cancelled',
            cancelledAt: new Date(),
          },
        },
        {
          new: true,
          session,
        }
      );

      if (!booking) {
        const existingBooking = await Booking.findById(bookingId)
          .session(session);

        if (!existingBooking) {
          throw new Error('Booking not found');
        }

        if (
          !isAdmin &&
          existingBooking.user.toString() !== userId
        ) {
          throw new Error(
            'You are not allowed to cancel this booking'
          );
        }

        throw new Error('Booking is already cancelled');
      }

      // 3. Release the associated slot.
      const releasedSlot = await Slot.findOneAndUpdate(
        {
          _id: booking.slot,
          status: 'booked',
          bookedBy: booking.user,
        },
        {
          $set: {
            status: 'available',
            bookedBy: null,
          },
        },
        {
          new: true,
          session,
        }
      );

      if (!releasedSlot) {
        throw new Error(
          'Booking cancelled but slot release failed'
        );
      }

      releasedSlotId = releasedSlot._id.toString();
      releasedServiceId = releasedSlot.service.toString();
      cancelledBooking = booking;
    });

    // The transaction has committed successfully.
    if (!releasedSlotId || !releasedServiceId || !cancelledBooking) {
      throw new Error('Cancellation transaction did not complete');
    }

    // 4. Notify clients after successful commit.
    emitSlotUpdate(
   'slot:released',
      releasedServiceId,
      releasedSlotId,
      'available'
    );

    return cancelledBooking;
  } finally {
    await session.endSession();
  }
};
