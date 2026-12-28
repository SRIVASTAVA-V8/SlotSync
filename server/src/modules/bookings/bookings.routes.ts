
import { Router } from 'express';

import {
  createBooking,
  getMyBookingsController,
  cancelBooking,
} from './bookings.controller.js';

import {
  createBookingSchema,
  bookingIdSchema,
} from './bookings.schema.js';

import validate from '../../middleware/validate.js';
import authMiddleware from '../../middleware/auth.middleware.js';

const router = Router();

// Create a booking
router.post(
  '/',
  authMiddleware,
  validate(createBookingSchema),
  createBooking
);

// Get logged-in user's bookings
router.get(
  '/me',
  authMiddleware,
  getMyBookingsController
);

// Cancel a booking
router.delete(
  '/:id',
  authMiddleware,
  validate(bookingIdSchema, 'params'),
  cancelBooking
);

export default router;
