import { expect, test } from 'vitest';
import { backupLabel, stampOf } from './dates';
import { emptyData, parseData } from './model';

test('écrit puis relit les mêmes données, accents compris', () => {
  const data = { ...emptyData(), profile: { name: 'Zoé' } };
  expect(parseData(JSON.stringify(data))).toEqual(data);
});

test.each([
  ['{"schemaVersion":1,', 'abîmé'],
  ['[]', 'ne contient pas'],
  ['{"name":"x"}', 'ne contient pas'],
  ['{"schemaVersion":99}', 'plus récente'],
  ['{"schemaVersion":0}', 'Il manque'],
  ['{"schemaVersion":1,"profile":{"name":4}}', 'Il manque'],
])('refuse %s', (text, reason) => {
  expect(() => parseData(text)).toThrow(reason);
});

test('date la sauvegarde en heure locale', () => {
  expect(stampOf(new Date(2027, 0, 5, 9, 3, 7))).toBe('2027-01-05T090307');
});

test('nomme les sauvegardes en français', () => {
  expect(backupLabel('2027-01-14T093000-jour.json')).toBe('14 janvier 2027 à 09:30, sauvegarde du jour');
});
