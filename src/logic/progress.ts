import type { Data, Habit, Subject } from '../data/model';
import { addDays, type Day } from './days';

/** Days in a row up to today. A habit not ticked yet today keeps yesterday's streak. */
export const streakOf = ({ days }: Habit, today: Day) => {
  const ticked = new Set(days);
  let date = ticked.has(today) ? today : addDays(today, -1);
  let streak = 0;
  for (; ticked.has(date); date = addDays(date, -1)) streak++;
  return streak;
};

/** Unfinished tasks stay from one day to the next, finished ones leave the day after. */
export const tasksOn = (data: Data, today: Day) => data.tasks.filter((t) => t.doneOn === null || t.doneOn === today);

export const subjectAverage = ({ grades }: Subject) => (grades.length ? grades.reduce((a, b) => a + b, 0) / grades.length : null);

/** Weighted by coefficient. Subjects without a grade do not count. */
export const generalAverage = (subjects: Subject[]) => {
  let total = 0;
  let weight = 0;
  for (const subject of subjects) {
    const average = subjectAverage(subject);
    if (average === null) continue;
    total += average * subject.coef;
    weight += subject.coef;
  }
  return weight ? total / weight : null;
};

const RANKS = ['Moussaillon', 'Matelot', 'Timonier', 'Second', 'Capitaine', 'Amiral'];
const LEVEL_POINTS = 500;

export const levelOf = (data: Data) => {
  const points = Object.values(data.points).reduce((a, b) => a + b, 0);
  const index = Math.min(Math.floor(points / LEVEL_POINTS), RANKS.length - 1);
  const next = index + 1 < RANKS.length ? { rank: RANKS[index + 1], missing: (index + 1) * LEVEL_POINTS - points } : null;
  return { points, level: index + 1, rank: RANKS[index], next };
};
