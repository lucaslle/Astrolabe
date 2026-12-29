import type { Data } from '../data/model';
import type { Day } from './days';
import { tasksOn } from './progress';
import type { Session } from './revision';

/** The boat's trip to the lighthouse: one step for each habit, task and revision of the day. */
export type Voyage = { total: number; done: number };

export const voyageOf = (data: Data, sessions: Session[], today: Day): Voyage => {
  const steps = [...data.habits.map((h) => h.days.includes(today)), ...tasksOn(data, today).map((t) => t.doneOn !== null), ...sessions.filter((s) => s.date === today).map((s) => s.done)];
  return { total: steps.length, done: steps.filter(Boolean).length };
};
