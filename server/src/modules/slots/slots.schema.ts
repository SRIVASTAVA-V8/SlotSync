
import { z } from 'zod';

const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

const isValidDate = (value: string) => {
  if (!datePattern.test(value)) return false;

  const date = new Date(`${value}T00:00:00.000Z`);

  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value;
};

export const generateSlotsSchema = z.object({
  fromDate: z.string()
    .refine(isValidDate, 'Invalid fromDate. Use YYYY-MM-DD'),

  toDate: z.string()
    .refine(isValidDate, 'Invalid toDate. Use YYYY-MM-DD'),

  dailyStart: z.string()
    .regex(timePattern, 'Use HH:mm format for dailyStart'),

  dailyEnd: z.string()
    .regex(timePattern, 'Use HH:mm format for dailyEnd'),
}).refine(
  (data) => data.fromDate <= data.toDate,
  {
    message: 'toDate must be on or after fromDate',
    path: ['toDate'],
  }
).refine(
  (data) => data.dailyStart < data.dailyEnd,
  {
    message: 'dailyEnd must be later than dailyStart',
    path: ['dailyEnd'],
  }
);

export type GenerateSlotsInput =
  z.infer<typeof generateSlotsSchema>;

export const updateSlotAvailabilitySchema = z.object({
  status: z.enum(['available', 'unavailable']),

  reason: z.string()
    .trim()
    .max(250, 'Reason cannot exceed 250 characters')
    .optional(),
}).refine(
  (data) =>
    data.status !== 'unavailable' ||
    Boolean(data.reason?.trim()),
  {
    message: 'A reason is required when marking a slot unavailable',
    path: ['reason'],
  }
);

export type UpdateSlotAvailabilityInput =
  z.infer<typeof updateSlotAvailabilitySchema>;


export const getSlotsSchema = z.object({
  date: z.string().refine(
    isValidDate,
    'Invalid date. Use YYYY-MM-DD'
  ),
});

export type GetSlotsInput = z.infer<typeof getSlotsSchema>;
