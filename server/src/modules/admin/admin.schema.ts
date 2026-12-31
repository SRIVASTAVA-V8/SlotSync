
import { z } from 'zod';

const datePattern = /^\d{4}-\d{2}-\d{2}$/;

const isValidDate = (value: string) => {
  if (!datePattern.test(value)) return false;

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
};

export const adminBookingsSchema = z.object({
  serviceId: z.string().regex(
    /^[0-9a-fA-F]{24}$/,
    'Invalid service ID'
  ).optional(),

  date: z.string().refine(
    isValidDate,
    'Invalid date. Use YYYY-MM-DD'
  ).optional(),
});

export type AdminBookingsInput = z.infer<
  typeof adminBookingsSchema
>;
