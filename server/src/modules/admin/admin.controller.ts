
import type { Request, Response, NextFunction } from 'express';

import { getAllBookings } from './admin.service.js';

export const getAllBookingsController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const filters = {
      serviceId:
        typeof req.query.serviceId === 'string'
          ? req.query.serviceId
          : undefined,

      date:
        typeof req.query.date === 'string'
          ? req.query.date
          : undefined,
    };

    const bookings = await getAllBookings(filters);

    return res.status(200).json({
      count: bookings.length,
      bookings,
    });
  } catch (error) {
    next(error);
  }
};
