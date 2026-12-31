
const IST_OFFSET_MINUTES = 330;

/**
 * Converts an IST calendar date and time into a UTC Date.
 *
 * Example:
 * 2026-12-29 + 09:00 IST
 * becomes 2026-12-29T03:30:00.000Z
 */
export const istToUtc = (
  date: string,
  time: string
): Date => {
  const [year, month, day] = date.split('-').map(Number);
  const [hours, minutes] = time.split(':').map(Number);

  const utcTimestamp =
    Date.UTC(year, month - 1, day, hours, minutes) -
    IST_OFFSET_MINUTES * 60 * 1000;

  return new Date(utcTimestamp);
};

/**
 * Returns UTC boundaries representing one IST calendar day.
 */
export const getIstDayRange = (date: string) => {
  const start = istToUtc(date, '00:00');

  const [year, month, day] = date.split('-').map(Number);

  const nextDay = new Date(Date.UTC(year, month - 1, day + 1));

  const nextDate = [
    nextDay.getUTCFullYear(),
    String(nextDay.getUTCMonth() + 1).padStart(2, '0'),
    String(nextDay.getUTCDate()).padStart(2, '0'),
  ].join('-');

  const end = istToUtc(nextDate, '00:00');

  return { start, end };
};
