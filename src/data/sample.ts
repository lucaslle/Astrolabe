import { type Data, emptyData } from './model';

/** The prototype's subjects, exams and appointments, for the tests. */
export const sample = (): Data => ({
  ...emptyData(),
  nextId: 100,
  profile: { name: 'Zoé', school: 'Université', course: 'Licence d\'économie', color: 'var(--p2)' },
  habits: [{ id: 10, name: 'Lire 10 pages', icon: '', color: '', days: ['2027-01-12', '2027-01-13'] }],
  tasks: [{ id: 11, name: 'Appeler le dentiste', createdOn: '2027-01-10', doneOn: null }],
  events: ['09:30', '12:30', '18:30'].map((time, i) => ({ id: 20 + i, name: `Rendez-vous ${i}`, date: '2027-01-14', time, type: 'perso' as const, note: null })),
  subjects: [
    { id: 30, name: 'Microéconomie', short: 'Micro', color: 'var(--p4)', coef: 3, grades: [12, 14.5] },
    { id: 31, name: 'Statistiques', short: 'Stats', color: 'var(--p1)', coef: 3, grades: [9, 11.5] },
    { id: 32, name: 'Droit des affaires', short: 'Droit', color: 'var(--p2)', coef: 2, grades: [13, 15] },
    { id: 33, name: 'Anglais', short: 'Anglais', color: 'var(--p3)', coef: 1, grades: [16] },
  ],
  exams: [
    { id: 41, subject: 30, date: '2027-01-26', chapters: 6, done: { 1: '2027-01-12' }, skip: {} },
    { id: 40, subject: 31, date: '2027-01-22', chapters: 5, done: { 1: '2027-01-11', 2: '2027-01-13' }, skip: {} },
  ],
  goals: [{ id: 50, name: 'Courir 10 km', color: '', steps: [{ id: 51, name: '5 km', doneOn: null }] }],
  notes: [{ id: 60, title: 'Sami', body: 'Allergique aux noix.', kind: 'Personnes', x: 69, y: 24, links: [], about: { list: 'goals', id: 50 } }],
  health: { '2027-01-13': { sleep: 7.5, water: 5, sport: true } },
});
