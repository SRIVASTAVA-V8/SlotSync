
import { z } from 'zod';

export const createServiceSchema = z.object({
  name: z.string()
    .trim()
    .min(2, 'Service name must contain at least 2 characters'),

  description: z.string()
    .trim()
    .optional(),

  durationMins: z.number()
    .int('Duration must be a whole number')
    .positive('Duration must be greater than zero'),
});

export const updateServiceSchema = z.object({
  name: z.string()
    .trim()
    .min(2)
    .optional(),

  description: z.string()
    .trim()
    .optional(),

  durationMins: z.number()
    .int()
    .positive()
    .optional(),

  isActive: z.boolean().optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided' }
);

export type CreateServiceInput =
  z.infer<typeof createServiceSchema>;

export type UpdateServiceInput =
  z.infer<typeof updateServiceSchema>;
