
import type { Request, Response, NextFunction } from 'express';

import {
  createBooking as createBookingService,
  getMyBookings,
  cancelBooking as cancelBookingService,
} from './bookings.service.js';


// CREATE BOOKING
export const createBooking = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        message: 'Authentication required',
        code: 'UNAUTHORIZED',
      });
    }

    const booking = await createBookingService(
      req.user.userId,
      req.body
    );

    return res.status(201).json({
      message: 'Booking created successfully',
      booking,
    });
  } catch (error) {
    if (error instanceof Error) {
      const errors: Record<string, { status: number; code: string }> = {
        'Slot not found': {
          status: 404,
          code: 'SLOT_NOT_FOUND',
        },
        'Service is inactive or not found': {
          status: 404,
          code: 'SERVICE_INACTIVE',
        },
        'Slot is no longer available': {
          status: 409,
          code: 'SLOT_UNAVAILABLE',
        },
      };

      const knownError = errors[error.message];

      if (knownError) {
        return res.status(knownError.status).json({
          message: error.message,
          code: knownError.code,
        });
      }
    }

    next(error);
  }
};


// GET MY BOOKINGS
export const getMyBookingsController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        message: 'Authentication required',
        code: 'UNAUTHORIZED',
      });
    }

    const bookings = await getMyBookings(req.user.userId);

    return res.status(200).json({
      count: bookings.length,
      bookings,
    });
  } catch (error) {
    next(error);
  }
};


// CANCEL BOOKING
export const cancelBooking = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        message: 'Authentication required',
        code: 'UNAUTHORIZED',
      });
    }

    const bookingId = req.params.id;

    if (typeof bookingId !== 'string') {
      return res.status(400).json({
        message: 'Invalid booking ID',
        code: 'INVALID_BOOKING_ID',
      });
    }

    const isAdmin = req.user.role === 'admin';

    const booking = await cancelBookingService(
      bookingId,
      req.user.userId,
      isAdmin
    );

    return res.status(200).json({
      message: 'Booking cancelled successfully',
      booking,
    });
  } catch (error) {
    if (error instanceof Error) {
      const errors: Record<string, { status: number; code: string }> = {
        'Booking not found': {
          status: 404,
          code: 'BOOKING_NOT_FOUND',
        },
        'You are not allowed to cancel this booking': {
          status: 403,
          code: 'FORBIDDEN',
        },
        'Booking is already cancelled': {
          status: 409,
          code: 'BOOKING_ALREADY_CANCELLED',
        },
      };

      const knownError = errors[error.message];

      if (knownError) {
        return res.status(knownError.status).json({
          message: error.message,
          code: knownError.code,
        });
      }
    }

    next(error);
  }
};
