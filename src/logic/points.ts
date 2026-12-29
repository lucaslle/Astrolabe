import type { Data } from '../data/model';
import type { Day } from './days';

/**
 * Points are kept by reason (`habit:3:2027-01-14`), so one action never counts twice.
 * They stay when the item is deleted, and go when it is unticked.
 */
const award = (data: Data, reason: string, points: number, earned: boolean): Data => {
  const { [reason]: _, ...others } = data.points;
  return { ...data, points: earned ? { ...others, [reason]: points } : others };
};

const change = <T extends { id: number }>(items: T[], id: number, patch: (item: T) => T) => items.map((x) => (x.id === id ? patch(x) : x));

export const toggleHabit = (data: Data, id: number, date: Day): Data => {
  const habit = data.habits.find((x) => x.id === id);
  if (!habit) return data;
  const done = !habit.days.includes(date);
  const days = done ? [...habit.days, date].sort() : habit.days.filter((d) => d !== date);
  return award({ ...data, habits: change(data.habits, id, (x) => ({ ...x, days })) }, `habit:${id}:${date}`, 10, done);
};

export const toggleTask = (data: Data, id: number, today: Day): Data => {
  const task = data.tasks.find((x) => x.id === id);
  if (!task) return data;
  const doneOn = task.doneOn ? null : today;
  return award({ ...data, tasks: change(data.tasks, id, (x) => ({ ...x, doneOn })) }, `task:${id}`, 15, doneOn !== null);
};

export const toggleChapter = (data: Data, examId: number, chapter: number, today: Day): Data => {
  const exam = data.exams.find((x) => x.id === examId);
  if (!exam || chapter < 1 || chapter > exam.chapters) return data;
  const { [chapter]: was, ...others } = exam.done;
  const done = was ? others : { ...others, [chapter]: today };
  return award({ ...data, exams: change(data.exams, examId, (x) => ({ ...x, done })) }, `chapter:${examId}:${chapter}`, 20, !was);
};

export const toggleStep = (data: Data, goalId: number, stepId: number, today: Day): Data => {
  const step = data.goals.find((x) => x.id === goalId)?.steps.find((x) => x.id === stepId);
  if (!step) return data;
  const doneOn = step.doneOn ? null : today;
  const goals = change(data.goals, goalId, (g) => ({ ...g, steps: change(g.steps, stepId, (x) => ({ ...x, doneOn })) }));
  return award({ ...data, goals }, `step:${stepId}`, 50, doneOn !== null);
};

/** Moves a planned chapter to a later day. `date` is the day it was planned on. */
export const postponeChapter = (data: Data, examId: number, chapter: number, date: Day): Data =>
  ({ ...data, exams: change(data.exams, examId, (x) => ({ ...x, skip: { ...x.skip, [chapter]: date } })) });
