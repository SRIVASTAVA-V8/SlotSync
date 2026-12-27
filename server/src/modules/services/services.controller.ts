
import type {
  Request,
  Response,
  NextFunction,
} from 'express';

import {
  createService as createServiceRecord,
  getAllServices,
  updateService as updateServiceRecord,
} from './services.service.js';

export const createService = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        message: 'Authentication required',
      });
    }

    const service = await createServiceRecord(
      req.body,
      req.user.userId
    );

    return res.status(201).json({
      message: 'Service created successfully',
      service,
    });
  } catch (error) {
    next(error);
  }
};

export const getServices = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const services = await getAllServices();

    return res.status(200).json({
      services,
    });
  } catch (error) {
    next(error);
  }
};

export const updateService = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const serviceId = req.params.id;

if (typeof serviceId !== 'string') {
  return res.status(400).json({
    message: 'Invalid service ID',
  });
}

const service = await updateServiceRecord(
  serviceId,
  req.body
);

    return res.status(200).json({
      message: 'Service updated successfully',
      service,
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
