import { expect, test } from 'vitest';
import { backupLabel, stampOf } from './dates';
import { emptyData, parseData } from './model';
import { sample } from './sample';

test('écrit puis relit les mêmes données, accents compris', () => {
  const data = sample();
  expect(parseData(JSON.stringify(data))).toEqual(data);
});

test.each([
  ['{"schemaVersion":1,', 'abîmé'],
  ['[]', 'ne contient pas'],
  ['{"name":"x"}', 'ne contient pas'],
  ['{"schemaVersion":99}', 'plus récente'],
  ['{"schemaVersion":0}', 'Il manque'],
  ['{"schemaVersion":1,"profile":{"name":4}}', 'Il manque'],
  ['{"schemaVersion":2}', 'Il manque'],
])('refuse %s', (text, reason) => {
  expect(() => parseData(text)).toThrow(reason);
});

test('date la sauvegarde en heure locale', () => {
  expect(stampOf(new Date(2027, 0, 5, 9, 3, 7))).toBe('2027-01-05T090307');
});

test('nomme les sauvegardes en français', () => {
  expect(backupLabel('2027-01-14T093000-jour.json')).toBe('14 janvier 2027 à 09:30, sauvegarde du jour');
});

test('migre les données de la version 1 sans perdre le prénom', () => {
  const data = parseData('{"schemaVersion":1,"profile":{"name":"Zoé"}}');
  expect(data).toEqual({ ...emptyData(), profile: { ...emptyData().profile, name: 'Zoé' } });
});

test('migre les données de la version 2, sans les prendre pour des exemples', () => {
  const { settings, ...rest } = sample();
  const old = { ...rest, schemaVersion: 2, settings: { theme: settings.theme, mode: settings.mode } };
  expect(parseData(JSON.stringify(old))).toEqual(sample());
});

test.each([
  ['une date impossible', { tasks: [{ id: 6, name: 'x', createdOn: '2027-02-29', doneOn: null }] }],
  ['une heure impossible', { events: [{ id: 6, name: 'x', date: '2027-01-14', time: '24:00', type: 'perso', note: null }] }],
  ['une note au-dessus de 20', { subjects: [{ id: 6, name: 'x', short: 'x', color: '', coef: 1, grades: [21] }] }],
  ['un montant négatif', { incomes: [{ id: 6, name: 'x', amount: -1, date: '2027-01-14' }] }],
  ['un partiel sans matière', { exams: [{ id: 6, subject: 9, date: '2027-01-14', chapters: 1, done: {}, skip: {} }] }],
  ['un identifiant en double', { pots: [{ id: 1, name: 'x', goal: 1, moves: [] }] }],
  ['un identifiant pas encore distribué', { nextId: 5 }],
])('refuse %s', (_, patch) => {
  expect(() => parseData(JSON.stringify({ ...emptyData(), nextId: 10, ...patch }))).toThrow('Il manque');
});
