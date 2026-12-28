
import { Router } from 'express';

import { generateServiceSlots,changeSlotAvailability,getServiceSlots} from './slots.controller.js';
import { generateSlotsSchema,updateSlotAvailabilitySchema, getSlotsSchema } from './slots.schema.js';

import validate from '../../middleware/validate.js';
import authMiddleware from '../../middleware/auth.middleware.js';
import requireRole from '../../middleware/role.middleware.js';

const router = Router();

router.post(
  '/:serviceId/generate',
  authMiddleware,
  requireRole('admin'),
  validate(generateSlotsSchema),
  generateServiceSlots
);
router.patch(
  '/:serviceId/slots/:slotId/availability',
  authMiddleware,
  requireRole('admin'),
  validate(updateSlotAvailabilitySchema),
  changeSlotAvailability
);


router.get(
  '/:serviceId/slots',
  authMiddleware,
  validate(getSlotsSchema, 'query'),
  getServiceSlots
);

export default router;
