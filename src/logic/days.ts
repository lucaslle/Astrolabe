/** A calendar day, `AAAA-MM-JJ`, with no time zone. */
export type Day = string;
/** `AAAA-MM`. */
export type Month = string;

export const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const WEEKDAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

const DAY_MS = 864e5;
const pad = (n: number) => String(n).padStart(2, '0');
// Days are counted in UTC, where every day lasts 24 hours.
const utc = (day: Day) => Date.parse(`${day}T00:00:00Z`);
const fromUtc = (ms: number): Day => new Date(ms).toISOString().slice(0, 10);

/** The day shown by the computer's clock. */
export const dayOf = (date: Date): Day => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
export const isDay = (value: unknown): value is Day =>
  typeof value === 'string' && /^\d{4}-\d\d-\d\d$/.test(value) && !Number.isNaN(utc(value)) && fromUtc(utc(value)) === value;
export const makeDay = (year: number, month: number, day: number): Day => `${year}-${pad(month)}-${pad(day)}`;

export const addDays = (day: Day, count: number): Day => fromUtc(utc(day) + count * DAY_MS);
export const daysBetween = (from: Day, to: Day) => Math.round((utc(to) - utc(from)) / DAY_MS);
/** 0 is Sunday. */
export const weekdayOf = (day: Day) => new Date(utc(day)).getUTCDay();

export const monthOf = (day: Day): Month => day.slice(0, 7);
export const addMonths = (month: Month, count: number): Month => {
  const [year, index] = month.split('-').map(Number);
  return new Date(Date.UTC(year, index - 1 + count, 1)).toISOString().slice(0, 7);
};
export const lastDayOf = (month: Month): Day => addDays(`${addMonths(month, 1)}-01`, -1);

/** « 1er février » */
export const dayText = (day: Day) => {
  const [, month, date] = day.split('-').map(Number);
  return `${date === 1 ? '1er' : date} ${MONTHS[month - 1]}`;
};

/** Calls back when the day changes, including after the computer sleeps. Returns the stop function. */
export const watchDay = (onChange: (today: Day) => void) => {
  let today = dayOf(new Date());
  const timer = setInterval(() => {
    const now = dayOf(new Date());
    if (now === today) return;
    today = now;
    onChange(now);
  }, 10_000);
  return () => clearInterval(timer);
};
