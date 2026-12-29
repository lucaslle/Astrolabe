import type { Data } from '../data/model';
import { addDays, type Day, daysBetween } from './days';

export type Session = { exam: number; chapter: number; date: Day; done: boolean };
export type Plan = { sessions: Session[]; unplaced: number };

const roomOn = ({ events, exams }: Data, date: Day) => {
  const busy = events.filter((e) => e.date === date).length;
  const base = busy >= 4 ? 0 : busy >= 2 || exams.some((x) => x.date === date) ? 1 : 2;
  // A postponed chapter keeps its old slot closed.
  const left = exams.flatMap((x) => Object.values(x.skip)).filter((d) => d === date).length;
  return base - left;
};

/** Spreads the chapters left between today and the day before each exam, nearest exam first. */
export const planRevisions = (data: Data, today: Day): Plan => {
  const plan: Plan = { sessions: [], unplaced: 0 };
  const used: Record<Day, number> = {};
  const add = (exam: number, chapter: number, date: Day, done: boolean) => {
    used[date] = (used[date] ?? 0) + 1;
    plan.sessions.push({ exam, chapter, date, done });
  };
  const hasRoom = (date: Day) => roomOn(data, date) > (used[date] ?? 0);
  const coming = data.exams.filter((x) => x.date > today).sort((a, b) => a.date.localeCompare(b.date));

  for (const x of data.exams) for (const [chapter, date] of Object.entries(x.done)) if (date === today) add(x.id, Number(chapter), date, true);

  for (const x of coming) {
    const span = daysBetween(today, x.date);
    const rest = Array.from({ length: x.chapters }, (_, i) => i + 1).filter((chapter) => !x.done[chapter]);
    // Today's finished chapters keep their share, otherwise ticking one would pull the next one to today.
    const doneToday = Object.values(x.done).filter((date) => date === today).length;
    rest.forEach((chapter, k) => {
      const first = x.skip[chapter] ? Math.max(0, daysBetween(today, x.skip[chapter]) + 1) : 0;
      const aim = Math.max(first, Math.floor(((k + doneToday) * span) / (rest.length + doneToday)));
      const later = Array.from({ length: Math.max(0, span - aim) }, (_, i) => aim + i);
      const sooner = Array.from({ length: Math.max(0, Math.min(aim, span) - first) }, (_, i) => Math.min(aim, span) - 1 - i);
      const slot = [...later, ...sooner].find((i) => hasRoom(addDays(today, i)));
      if (slot === undefined) plan.unplaced++;
      else add(x.id, chapter, addDays(today, slot), false);
    });
  }
  plan.sessions.sort((a, b) => a.date.localeCompare(b.date));
  return plan;
};
