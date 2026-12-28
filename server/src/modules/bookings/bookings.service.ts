
import Booking from '../../models/booking.js';
import Slot from '../../models/slots.js';
import Service from '../../models/service.js';
import type { CreateBookingInput } from './bookings.schema.js';

// CREATE BOOKING
export const createBooking = async (
  userId: string,
  input: CreateBookingInput
) => {
  // First, confirm that the slot belongs to an active service.
  const slotDetails = await Slot.findById(input.slotId).select('service');

  if (!slotDetails) {
    throw new Error('Slot not found');
  }

  const service = await Service.findOne({
    _id: slotDetails.service,
    isActive: true,
  });

  if (!service) {
    throw new Error('Service is inactive or not found');
  }

  // Atomically claim the slot.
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
    }
  );

  if (!slot) {
    throw new Error('Slot is no longer available');
  }

  // Create the booking after successfully claiming the slot.
  try {
    const booking = await Booking.create({
      user: userId,
      slot: slot._id,
      service: slot.service,
    });

    return booking;
  } catch (error) {
    // Release only the slot claimed by this user.
    await Slot.updateOne(
      {
        _id: slot._id,
        status: 'booked',
        bookedBy: userId,
      },
      {
        $set: {
          status: 'available',
          bookedBy: null,
        },
      }
    );

    throw error;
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
  // Only the owner or an admin can cancel.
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

  // Atomically change confirmed booking to cancelled.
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
    }
  );

  if (!booking) {
    const existingBooking = await Booking.findById(bookingId);

    if (!existingBooking) {
      throw new Error('Booking not found');
    }

    if (
      !isAdmin &&
      existingBooking.user.toString() !== userId
    ) {
      throw new Error('You are not allowed to cancel this booking');
    }

    throw new Error('Booking is already cancelled');
  }

  // Release the slot so another user can book it.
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
    }
  );

  if (!releasedSlot) {
    // The booking has been cancelled, but its slot could not
    // be released. Surface this as a server error for investigation.
    throw new Error('Booking cancelled but slot release failed');
  }

  return booking;
};
