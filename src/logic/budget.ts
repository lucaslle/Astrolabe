import type { Data } from '../data/model';
import { addMonths, type Day, daysBetween, lastDayOf, type Month, monthOf } from './days';

/** Adds in cents, so 0.1 + 0.2 gives 0.3. */
const sum = (amounts: number[]) => amounts.reduce((total, x) => total + Math.round(x * 100), 0) / 100;
const during = <T extends { date: Day }>(items: T[], month: Month) => items.filter((x) => monthOf(x.date) === month);
const amounts = (items: { amount: number }[]) => sum(items.map((x) => x.amount));

export const potTotal = (pot: Data['pots'][number]) => amounts(pot.moves);

export const monthBudget = (data: Data, month: Month, today: Day) => {
  const expenses = during(data.expenses, month);
  const income = amounts(during(data.incomes, month));
  const spent = amounts(expenses);
  const saved = amounts(during(data.pots.flatMap((p) => p.moves), month));
  const left = sum([income, -spent, -saved]);
  const daysLeft = month === monthOf(today) ? daysBetween(today, lastDayOf(month)) + 1 : 0;
  const cats = data.cats.map((cat) => {
    const catSpent = amounts(expenses.filter((x) => x.cat === cat.id));
    return { id: cat.id, spent: catSpent, over: cat.max === null ? 0 : Math.max(0, sum([catSpent, -cat.max])) };
  });
  return {
    income, spent, saved, left, daysLeft, cats,
    withoutCat: amounts(expenses.filter((x) => !data.cats.some((c) => c.id === x.cat))),
    /** Whole euros, only for the current month. */
    perDay: daysLeft && left > 0 ? Math.floor(left / daysLeft) : 0,
  };
};

/** Copies the incomes of the month before that this month does not have yet. */
export const copyIncomes = (data: Data, month: Month): Data => {
  const known = during(data.incomes, month).map((x) => x.name);
  const end = lastDayOf(month);
  const copies = during(data.incomes, addMonths(month, -1)).filter((x) => !known.includes(x.name)).map((x, i) => {
    const date = month + x.date.slice(7);
    return { ...x, id: data.nextId + i, date: date > end ? end : date };
  });
  return { ...data, nextId: data.nextId + copies.length, incomes: [...data.incomes, ...copies] };
};
