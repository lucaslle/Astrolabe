import { expect, test } from 'vitest';
import { parseData } from '../data/model';
import { sample } from '../data/sample';
import { fileCapture, understand } from './capture';

const TODAY = '2027-01-14';
const read = (text: string, today = TODAY) => understand(text, sample(), today);

test.each([
  ['Boulangerie 6,50 €', { kind: 'expense', name: 'Boulangerie', amount: 6.5, cat: 2, label: 'Dépense, Courses' }],
  ['Ordinateur 1 200 €', { kind: 'expense', name: 'Ordinateur', amount: 1200 }],
  ['Café 2€50', { kind: 'expense', name: 'Café', amount: 2.5, cat: 4 }],
  ['Métro 12 euros', { kind: 'expense', name: 'Métro', amount: 12, cat: 3 }],
  ['Dentiste mardi à 14h', { kind: 'event', name: 'Dentiste', date: '2027-01-19', time: '14:00', type: 'sante' }],
  ['Réunion après-demain à 9 h 30', { kind: 'event', name: 'Réunion', date: '2027-01-16', time: '09:30', type: 'travail' }],
  ['Cinéma jeudi', { kind: 'event', date: '2027-01-21', time: '' }],
  ['Partiel d\'anglais le 28 janvier, 4 chapitres', { kind: 'exam', date: '2027-01-28', chapters: 4, subject: 33 }],
  ['Partiel d’histoire le 1er février', { kind: 'exam', date: '2027-02-01', chapters: 4, subject: null, subjectName: 'Histoire' }],
  ['15/20 en stats', { kind: 'grade', subject: 31, grade: 15 }],
  ['12,5/20 en microeconomie', { kind: 'grade', subject: 30, grade: 12.5 }],
  ['Objectif : lire 12 livres', { kind: 'goal', name: 'Lire 12 livres' }],
  ['Acheter des ampoules', { kind: 'task', name: 'Acheter des ampoules' }],
  ['Répondre à Léa', { kind: 'task', name: 'Répondre à Léa' }],
  ['Idée : un vinyle pour Léa', { kind: 'note', title: 'Un vinyle pour Léa' }],
  ['25/20 en stats', { kind: 'note' }],
  ['Rendez-vous le 31 février', { kind: 'note' }],
  ['Le micro-ondes chauffe mal', { kind: 'note' }],
])('comprend « %s »', (text, expected) => {
  expect(read(text)).toMatchObject(expected);
});

test('lit aussi les accents décomposés', () => {
  expect(read('Réunion demain à 14h'.normalize('NFD'))).toEqual(read('Réunion demain à 14h'));
});

test('ne comprend rien dans un texte vide', () => {
  expect(read('   ')).toBeNull();
});

test('une date déjà passée vise l\'année suivante', () => {
  expect(read('Fête le 2 janvier', '2026-12-30')).toMatchObject({ date: '2027-01-02' });
  expect(read('Fête le 14 janvier')).toMatchObject({ date: TODAY });
  expect(read('Fête le 13 janvier')).toMatchObject({ date: '2028-01-13' });
  expect(read('Fête le 29 février')).toMatchObject({ date: '2028-02-29' });
  expect(read('Fête demain', '2027-12-31')).toMatchObject({ date: '2028-01-01' });
});

test.each([
  ['Boulangerie 6,50 €', 'expenses', { name: 'Boulangerie', date: TODAY }],
  ['Déjeuner avec Sami demain', 'events', { note: 60 }],
  ['Sami adore les échecs', 'notes', { links: [60], kind: 'Idées' }],
  ['Acheter du pain', 'tasks', { createdOn: TODAY, doneOn: null }],
  ['Objectif lire', 'goals', { steps: [] }],
  ['Partiel d\'anglais le 28 janvier', 'exams', { subject: 33 }],
  ['Partiel d\'histoire le 28 janvier', 'exams', { subject: 101 }],
] as const)('range « %s » dans %s', (text, list, expected) => {
  const filed = fileCapture(sample(), read(text)!, TODAY);
  expect(filed[list]).toHaveLength(sample()[list].length + 1);
  expect(filed[list].at(-1)).toMatchObject(expected);
  expect(parseData(JSON.stringify(filed))).toEqual(filed);
});

test('ajoute la note à la matière', () => {
  expect(fileCapture(sample(), read('15/20 en stats')!, TODAY).subjects[1].grades).toEqual([9, 11.5, 15]);
});
