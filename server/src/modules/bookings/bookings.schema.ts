
import { z } from 'zod';

export const createBookingSchema = z.object({
  slotId: z.string().regex(
    /^[0-9a-fA-F]{24}$/,
    'Invalid slot ID'
  ),
});

export const bookingIdSchema = z.object({
  id: z.string().regex(
    /^[0-9a-fA-F]{24}$/,
    'Invalid booking ID'
  ),
});

export type CreateBookingInput = z.infer<
  typeof createBookingSchema
>;
