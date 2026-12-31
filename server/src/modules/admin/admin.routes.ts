
import { Router } from 'express';

import { getAllBookingsController } from './admin.controller.js';
import { adminBookingsSchema } from './admin.schema.js';

import authMiddleware from '../../middleware/auth.middleware.js';
import requireRole from '../../middleware/role.middleware.js';
import validate from '../../middleware/validate.js';

const router = Router();

router.get(
  '/bookings',
  authMiddleware,
  requireRole('admin'),
  validate(adminBookingsSchema, 'query'),
  getAllBookingsController
);

export default router;
