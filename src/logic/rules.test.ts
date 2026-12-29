import { expect, test } from 'vitest';
import { type Data, emptyData } from '../data/model';
import { sample } from '../data/sample';
import { copyIncomes, monthBudget, potTotal } from './budget';
import { toggleChapter, toggleHabit, toggleStep, toggleTask } from './points';
import { generalAverage, levelOf, streakOf, tasksOn } from './progress';

const TODAY = '2027-01-14';

const money = (): Data => ({
  ...emptyData(),
  nextId: 50,
  cats: [{ id: 1, name: 'Courses', max: 30, color: '' }, { id: 2, name: 'Sorties', max: null, color: '' }],
  incomes: [{ id: 10, name: 'Bourse', amount: 320, date: '2027-01-31' }, { id: 11, name: 'APL', amount: 190, date: '2027-01-05' }],
  expenses: [
    { id: 20, name: 'a', amount: 30.1, cat: 1, date: '2027-01-01' },
    { id: 21, name: 'b', amount: 0.2, cat: 1, date: '2027-01-31' },
    { id: 22, name: 'c', amount: 10, cat: 99, date: TODAY },
    { id: 23, name: 'd', amount: 500, cat: 2, date: '2026-12-31' },
  ],
  pots: [{ id: 30, name: 'Voyage', goal: 800, moves: [{ date: '2026-12-20', amount: 100 }, { date: TODAY, amount: 40 }] }],
});

test('calcule le mois en cours sans compter les autres', () => {
  const month = monthBudget(money(), '2027-01', TODAY);
  expect(month).toMatchObject({ income: 510, spent: 40.3, saved: 40, left: 429.7, daysLeft: 18, perDay: 23, withoutCat: 10 });
  expect(month.cats).toEqual([{ id: 1, spent: 30.3, over: 0.3 }, { id: 2, spent: 0, over: 0 }]);
  expect(potTotal(money().pots[0])).toBe(140);
});

test('un autre mois n\'a pas de montant par jour, un mois dépassé non plus', () => {
  expect(monthBudget(money(), '2026-12', TODAY)).toMatchObject({ income: 0, spent: 500, saved: 100, left: -600, daysLeft: 0, perDay: 0 });
  expect(monthBudget({ ...money(), incomes: [] }, '2027-01', TODAY)).toMatchObject({ left: -80.3, perDay: 0 });
  expect(monthBudget(money(), '2027-01', '2027-01-31')).toMatchObject({ daysLeft: 1, perDay: 429 });
});

test('recopie les entrées du mois précédent une seule fois', () => {
  const once = copyIncomes(money(), '2027-02');
  expect(once.incomes.slice(2)).toEqual([{ id: 50, name: 'Bourse', amount: 320, date: '2027-02-28' }, { id: 51, name: 'APL', amount: 190, date: '2027-02-05' }]);
  expect(once.nextId).toBe(52);
  expect(copyIncomes(once, '2027-02').incomes).toEqual(once.incomes);
});

test.each([
  [[], 0],
  [['2027-01-14'], 1],
  [['2027-01-13', '2027-01-12'], 2],
  [['2027-01-14', '2027-01-13', '2027-01-11'], 2],
  [['2027-01-12'], 0],
])('série de %j', (days, streak) => {
  expect(streakOf({ id: 1, name: '', icon: '', color: '', days }, TODAY)).toBe(streak);
});

test('la série passe la fin de l\'année', () => {
  expect(streakOf({ id: 1, name: '', icon: '', color: '', days: ['2026-12-30', '2026-12-31', '2027-01-01'] }, '2027-01-01')).toBe(3);
});

test('une tâche reste jusqu\'à ce qu\'elle soit faite, puis part le lendemain', () => {
  expect(tasksOn(sample(), '2027-03-01')).toHaveLength(1);
  const done = toggleTask(sample(), 11, TODAY);
  expect(tasksOn(done, TODAY)).toHaveLength(1);
  expect(tasksOn(done, '2027-01-15')).toHaveLength(0);
});

test('pondère la moyenne et ignore les matières sans note', () => {
  expect(generalAverage(sample().subjects)).toBeCloseTo((13.25 * 3 + 10.25 * 3 + 14 * 2 + 16) / 9);
  expect(generalAverage([{ ...sample().subjects[0], grades: [] }])).toBeNull();
  expect(generalAverage([])).toBeNull();
});

test.each([
  ['habitude', 10, (d: Data) => toggleHabit(d, 10, TODAY)],
  ['tâche', 15, (d: Data) => toggleTask(d, 11, TODAY)],
  ['chapitre', 20, (d: Data) => toggleChapter(d, 40, 3, TODAY)],
  ['étape', 50, (d: Data) => toggleStep(d, 50, 51, TODAY)],
])('%s : %i points, une seule fois', (_, points, toggle) => {
  const once = toggle(sample());
  expect(levelOf(once).points).toBe(points);
  expect(toggle(once)).toEqual(sample());
  expect(levelOf(toggle(toggle(once))).points).toBe(points);
});

test('garde les points des jours passés et des éléments supprimés', () => {
  let data = toggleHabit(sample(), 10, TODAY);
  data = toggleHabit(data, 10, '2027-01-15');
  expect(levelOf(data).points).toBe(20);
  expect(levelOf({ ...data, habits: [] }).points).toBe(20);
});

test('ne donne rien pour un élément ou un chapitre qui n\'existe pas', () => {
  expect(toggleHabit(sample(), 999, TODAY)).toEqual(sample());
  expect(toggleChapter(sample(), 40, 6, TODAY)).toEqual(sample());
});

test.each([[0, 'Moussaillon', 500], [499, 'Moussaillon', 1], [500, 'Matelot', 500], [2499, 'Capitaine', 1], [2500, 'Amiral', undefined], [9000, 'Amiral', undefined]])('%i points : %s', (points, rank, missing) => {
  const level = levelOf({ ...emptyData(), points: { x: points } });
  expect(level.rank).toBe(rank);
  expect(level.next?.missing).toBe(missing);
});
