
import { Router } from 'express';

import {
  createService,
  getServices,
  updateService,
} from './services.controller.js';

import {
  createServiceSchema,
  updateServiceSchema,
} from './services.schema.js';

import validate from '../../middleware/validate.js';
import authMiddleware from '../../middleware/auth.middleware.js';
import requireRole from '../../middleware/role.middleware.js';

const router = Router();

// Publicly accessible to authenticated users.
router.get('/', authMiddleware, getServices);

// Admin-only service creation.
router.post(
  '/',
  authMiddleware,
  requireRole('admin'),
  validate(createServiceSchema),
  createService
);

// Admin-only service updates.
router.patch(
  '/:id',
  authMiddleware,
  requireRole('admin'),
  validate(updateServiceSchema),
  updateService
);

export default router;
