import { expect, test } from 'vitest';
import type { Data } from '../data/model';
import { sample } from '../data/sample';
import { postponeChapter, toggleChapter } from './points';
import { planRevisions } from './revision';

const TODAY = '2027-01-14';
const exam = (date: string, chapters: number, id = 40, patch = {}) => ({ id, subject: 30, date, chapters, done: {}, skip: {}, ...patch });
const events = (date: string, count: number): Data['events'] => Array.from({ length: count }, (_, i) => ({ id: 70 + i, name: 'x', date, time: '', type: 'perso', note: null }));
const data = (exams: Data['exams'], busy: Data['events'] = []): Data => ({ ...sample(), exams, events: busy });
const slots = (d: Data, today = TODAY) => planRevisions(d, today).sessions.map((s) => `${s.exam}.${s.chapter} ${s.date.slice(5)}`);

test('répartit les chapitres jusqu\'à la veille', () => {
  expect(slots(data([exam('2027-01-20', 3)]))).toEqual(['40.1 01-14', '40.2 01-16', '40.3 01-18']);
  expect(slots(data([exam('2027-01-15', 2)]))).toEqual(['40.1 01-14', '40.2 01-14']);
});

test('passe la fin de l\'année', () => {
  expect(slots(data([exam('2027-01-02', 3)]), '2026-12-30')).toEqual(['40.1 12-30', '40.2 12-31', '40.3 01-01']);
});

test.each([[0, 2], [1, 2], [2, 1], [3, 1], [4, 0], [5, 0]])('avec %i rendez-vous, %i séances au plus', (count, room) => {
  const plan = planRevisions(data([exam('2027-01-15', 5)], events(TODAY, count)), TODAY);
  expect(plan.sessions).toHaveLength(room);
  expect(plan.unplaced).toBe(5 - room);
});

test('sert d\'abord le partiel le plus proche, et une seule séance un jour de partiel', () => {
  const plan = planRevisions(data([exam('2027-01-16', 9, 41), exam('2027-01-15', 2, 40)]), TODAY);
  expect(plan.sessions.map((s) => `${s.exam} ${s.date}`)).toEqual(['40 2027-01-14', '40 2027-01-14', '41 2027-01-15']);
  expect(plan.unplaced).toBe(8);
});

test('ignore les partiels passés ou du jour', () => {
  expect(planRevisions(data([exam('2027-01-10', 4), exam(TODAY, 4, 41)]), TODAY)).toEqual({ sessions: [], unplaced: 0 });
});

test('reporter déplace le chapitre plus tard sans remplir le créneau libéré', () => {
  const before = data([exam('2027-01-16', 4)]);
  expect(slots(before)).toEqual(['40.1 01-14', '40.2 01-14', '40.3 01-15', '40.4 01-15']);
  const plan = planRevisions(postponeChapter(before, 40, 1, TODAY), TODAY);
  expect(plan.sessions.filter((s) => s.date === TODAY)).toHaveLength(1);
  expect(plan.sessions.filter((s) => s.chapter === 1).every((s) => s.date > TODAY)).toBe(true);
  expect(plan.sessions.length + plan.unplaced).toBe(4);
  expect(plan.unplaced).toBe(1);
});

test('un report ancien ne place jamais rien dans le passé', () => {
  const full = data([exam('2027-01-15', 1, 40, { skip: { 1: '2027-01-02' } })], events(TODAY, 4));
  expect(planRevisions(full, TODAY)).toEqual({ sessions: [], unplaced: 1 });
  expect(slots({ ...full, events: [] })).toEqual(['40.1 01-14']);
});

test('cocher un chapitre n\'en ajoute pas un autre le même jour', () => {
  const before = data([exam('2027-01-20', 3)]);
  const after = toggleChapter(before, 40, 1, TODAY);
  expect(slots(after)).toEqual(slots(before));
  expect(planRevisions(after, TODAY).sessions[0].done).toBe(true);
  expect(slots(after, '2027-01-15')).toEqual(['40.2 01-15', '40.3 01-17']);
});
