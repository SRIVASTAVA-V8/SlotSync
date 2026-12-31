
import type {
  Request,
  Response,
  NextFunction,
} from 'express';

import { generateSlots,updateSlotAvailability,getSlotsByDate } from './slots.service.js';

export const generateServiceSlots = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const serviceId = req.params.serviceId;

    if (typeof serviceId !== 'string') {
      return res.status(400).json({
        message: 'Invalid service ID',
      });
    }

    const result = await generateSlots(serviceId, req.body);

    return res.status(200).json({
      message: 'Slot generation completed',
      result,
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === 'Service not found'
    ) {
      return res.status(404).json({
        message: 'Service not found',
      });
    }

    next(error);
  }
};

export const changeSlotAvailability = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { serviceId, slotId } = req.params;

    if (
      typeof serviceId !== 'string' ||
      typeof slotId !== 'string'
    ) {
      return res.status(400).json({
        message: 'Invalid service or slot ID',
      });
    }

    if (!req.user) {
      return res.status(401).json({
        message: 'Authentication required',
      });
    }

    const slot = await updateSlotAvailability(
      serviceId,
      slotId,
      req.user.userId,
      req.body
    );

    return res.status(200).json({
      message: 'Slot availability updated successfully',
      slot,
    });
  } catch (error) {
    if (error instanceof Error) {
      const statusCodes: Record<string, number> = {
        'Slot not found': 404,
        'Booked slot cannot be marked unavailable': 409,
        'Past slots cannot be modified': 409,
        'Slot is not currently available': 409,
        'Slot is not currently unavailable': 409,
      };

      const statusCode = statusCodes[error.message];

      if (statusCode) {
        return res.status(statusCode).json({
          message: error.message,
        });
      }
    }

    next(error);
  }
};

export const getServiceSlots = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const serviceId = req.params.serviceId;

    if (typeof serviceId !== 'string') {
      return res.status(400).json({
        message: 'Invalid service ID',
      });
    }

    const date = req.query.date;

    if (typeof date !== 'string') {
      return res.status(400).json({
        message: 'A valid date query parameter is required',
      });
    }

    const slots = await getSlotsByDate(serviceId, date);

    return res.status(200).json({
      count: slots.length,
      slots,
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'Service not found') {
      return res.status(404).json({
        message: error.message,
      });
    }

    next(error);
  }
};
