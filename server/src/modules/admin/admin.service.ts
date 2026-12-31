
import Booking from '../../models/booking.js';
import Slot from '../../models/slots.js';
import { getIstDayRange } from '../../utils/timezone.js';
import type { AdminBookingsInput } from './admin.schema.js';

export const getAllBookings = async (
  filters: AdminBookingsInput
) => {
  const bookingFilter: Record<string, unknown> = {};

  // Filter by service
  if (filters.serviceId) {
    bookingFilter.service = filters.serviceId;
  }

  // Filter by appointment date
  if (filters.date) {
    const { start, end } = getIstDayRange(filters.date);

    const slots = await Slot.find({
      startTime: {
        $gte: start,
        $lt: end,
      },
      ...(filters.serviceId
        ? { service: filters.serviceId }
        : {}),
    }).select('_id');

    const slotIds = slots.map((slot) => slot._id);

    bookingFilter.slot = { $in: slotIds };
  }

  const bookings = await Booking.find(bookingFilter)
    .populate('user', 'name email')
    .populate('service', 'name durationMins')
    .populate('slot', 'startTime endTime status')
    .sort({ createdAt: -1 });

  return bookings;
};
