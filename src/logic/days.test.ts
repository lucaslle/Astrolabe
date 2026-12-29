import { afterEach, expect, test, vi } from 'vitest';
import { addDays, addMonths, dayOf, daysBetween, dayText, isDay, lastDayOf, watchDay, weekdayOf } from './days';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

test('passe les mois, les années et les 29 février', () => {
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
  expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  expect(addMonths('2026-12', 1)).toBe('2027-01');
  expect(addMonths('2027-01', -1)).toBe('2026-12');
  expect(lastDayOf('2028-02')).toBe('2028-02-29');
  expect(lastDayOf('2027-12')).toBe('2027-12-31');
});

test.each(['Europe/Paris', 'America/New_York', 'Pacific/Auckland'])('compte juste aux changements d\'heure, %s', (zone) => {
  vi.stubEnv('TZ', zone);
  expect(daysBetween('2027-03-27', '2027-03-29')).toBe(2);
  expect(addDays('2027-10-30', 2)).toBe('2027-11-01');
  expect(dayOf(new Date(2027, 2, 28, 23, 59))).toBe('2027-03-28');
  expect(dayOf(new Date(2027, 2, 29, 0, 0))).toBe('2027-03-29');
});

test('écrit les jours et refuse les dates impossibles', () => {
  expect(weekdayOf('2027-01-14')).toBe(4);
  expect(dayText('2027-02-01')).toBe('1er février');
  expect(dayText('2027-08-14')).toBe('14 août');
  expect(['2027-02-29', '2027-13-01', '2027-1-1', '', null].map(isDay)).toEqual([false, false, false, false, false]);
});

test('prévient à minuit et au réveil de l\'ordinateur, une seule fois par jour', () => {
  vi.useFakeTimers({ now: new Date(2026, 11, 31, 23, 59, 30) });
  const seen: string[] = [];
  const stop = watchDay((day) => seen.push(day));
  vi.advanceTimersByTime(20_000);
  expect(seen).toEqual([]);
  vi.advanceTimersByTime(60_000);
  expect(seen).toEqual(['2027-01-01']);
  vi.setSystemTime(new Date(2027, 0, 4, 8, 0));
  vi.advanceTimersByTime(10_000);
  expect(seen).toEqual(['2027-01-01', '2027-01-04']);
  stop();
  vi.setSystemTime(new Date(2027, 0, 5, 8, 0));
  vi.advanceTimersByTime(60_000);
  expect(seen).toHaveLength(2);
});
