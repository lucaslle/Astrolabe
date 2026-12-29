import { capitalize } from './text';
import { type Day, dayText, type Month, MONTHS, WEEKDAYS, weekdayOf } from './days';

export const euro = (n: number) => `${n.toLocaleString('fr-FR', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })} €`;
export const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;
/** A grade, « – » when there is none. */
export const mark = (n: number | null) => (n === null ? '–' : n.toLocaleString('fr-FR', { maximumFractionDigits: 1 }));
/** « 7 h 30 » */
export const hours = (h: number) => `${Math.floor(h)} h${h % 1 ? ` ${String(Math.round((h % 1) * 60)).padStart(2, '0')}` : ''}`;
/** « Jeudi 14 janvier » */
export const longDay = (day: Day) => `${capitalize(WEEKDAYS[weekdayOf(day)])} ${dayText(day)}`;
export const monthName = (month: Month) => MONTHS[Number(month.slice(5)) - 1];
/** « de janvier », « d'avril » */
export const ofMonth = (month: Month) => (/^[ao]/.test(monthName(month)) ? `d'${monthName(month)}` : `de ${monthName(month)}`);
/** Reads « 1 200,50 ». NaN when it is not a number. */
export const parseNumber = (text: string) => (text.trim() ? Number(text.replace(/\s/g, '').replace(',', '.')) : NaN);
