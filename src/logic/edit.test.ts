import { expect, test } from 'vitest';
import { wipe, withExamples } from '../data/examples';
import { type Data, emptyData, parseData } from '../data/model';
import { sample } from '../data/sample';
import { freePlace } from './capture';
import { type Draft, draftOf, type EditList, nameOf, removeItem, saveItem, SPECS } from './edit';
import { linkedNotes, matches, removeNote, unlink } from './notes';
import { levelOf } from './progress';
import { planRevisions } from './revision';
import { voyageOf } from './voyage';

const TODAY = '2027-01-14';
const LISTS = Object.keys(SPECS) as EditList[];
const examples = () => withExamples(emptyData(), TODAY);
const edit = (data: Data, list: EditList, id: number | null, patch: Draft) => saveItem(data, list, id, { ...draftOf(data, list, id, TODAY), ...patch }, TODAY);

test.each(['2027-01-14', '2028-02-29', '2027-03-01', '2026-12-31'])('les exemples du %s sont des données valides, sans rien dans le futur du budget', (today) => {
  const data = withExamples({ ...emptyData(), profile: { ...emptyData().profile, name: 'Zoé' } }, today);
  expect(parseData(JSON.stringify(data))).toEqual(data);
  expect(data.profile.name).toBe('Zoé');
  expect([...data.expenses, ...data.incomes].every((x) => x.date <= today)).toBe(true);
});

test.each(LISTS)('%s : ouvrir puis enregistrer ne change rien', (list) => {
  const data = examples();
  for (const { id } of data[list]) expect(edit(data, list, id, {})).toEqual(data);
});

test.each([
  ['habits', { name: 'Lire' }], ['tasks', { name: 'Lire' }], ['events', { name: 'Lire' }], ['exams', { date: '2027-02-01' }], ['subjects', { name: 'Lire', short: 'L' }],
  ['cats', { name: 'Livres' }], ['expenses', { name: 'Livre', amount: '1 200,50' }], ['incomes', { name: 'Aide', amount: '5' }], ['pots', { name: 'Vélo', goal: '300' }], ['goals', { name: 'Lire' }],
] as [EditList, Draft][])('%s : ajoute, valide, puis supprime', (list, patch) => {
  const data = examples();
  const added = edit(data, list, null, patch);
  expect(added[list]).toHaveLength(data[list].length + 1);
  expect(parseData(JSON.stringify(added))).toEqual(added);
  expect(removeItem(added, list, data.nextId)[list]).toEqual(data[list]);
});

test.each([
  ['habits', { name: '  ' }, 'Nom : ce champ est vide'],
  ['events', { name: 'x', date: '' }, 'Date : ce champ est vide'],
  ['exams', { date: TODAY }, 'après aujourd\'hui'],
  ['exams', { date: '2027-02-01', chapters: '31' }, 'entre 1 et 30'],
  ['exams', { date: '2027-02-01', chapters: '2,5' }, 'nombre entier'],
  ['subjects', { name: 'x', short: 'x', coef: '0' }, 'à partir de 0,5'],
  ['subjects', { name: 'x', short: 'x', grades: [{ id: null, text: '21', date: '' }] }, 'entre 0 et 20'],
  ['cats', { name: 'Courses' }, 'existe déjà'],
  ['expenses', { name: 'x', amount: '' }, 'Montant en €'],
  ['incomes', { name: 'x', amount: '-3' }, 'positif'],
  ['pots', { name: 'x', goal: '10', moves: [{ id: null, text: '5', date: '' }] }, 'versement'],
] as [EditList, Draft, string][])('%s : refuse %j', (list, patch, reason) => {
  expect(() => edit(examples(), list, null, patch)).toThrow(reason);
});

test('un partiel passé reste modifiable sans changer sa date', () => {
  const data = { ...sample(), exams: [{ ...sample().exams[0], date: '2027-01-02' }] };
  expect(edit(data, 'exams', 41, { chapters: '3' }).exams[0].chapters).toBe(3);
  expect(() => edit(data, 'exams', 41, { date: '2027-01-03' })).toThrow('après');
});

test('cocher des chapitres dans la fenêtre donne les points, sans séance aujourd\'hui', () => {
  const after = edit(sample(), 'exams', 41, { done: ['1', '2', '3'].map((text) => ({ id: null, text, date: '' })) });
  expect(after.exams[0].done).toEqual({ 1: '2027-01-12', 2: '2027-01-13', 3: '2027-01-13' });
  expect(levelOf(after).points).toBe(40);
  expect(Object.keys(edit(after, 'exams', 41, { chapters: '2' }).exams[0].done)).toEqual(['1', '2']);
});

test('modifier un objectif garde les étapes déjà faites', () => {
  const data = examples();
  const goal = data.goals[1];
  const draft = draftOf(data, 'goals', goal.id, TODAY);
  const after = edit(data, 'goals', goal.id, { steps: [...(draft.steps as []), { id: null, text: 'voyager', date: '' }] });
  expect(after.goals[1].steps.slice(0, 4)).toEqual(goal.steps);
  expect(after.goals[1].steps[4]).toEqual({ id: data.nextId, name: 'Voyager', doneOn: null });
});

test('supprimer une matière supprime ses partiels, une catégorie garde ses dépenses', () => {
  const data = examples();
  expect(removeItem(data, 'subjects', data.subjects[0].id).exams).toHaveLength(2);
  expect(removeItem(data, 'cats', 2).expenses).toEqual(data.expenses);
  expect(nameOf(data, 'exams', data.exams[0].id)).toBe('partiel de Statistiques');
});

test('notes : liens, recherche et suppression', () => {
  const data = examples();
  const [travel, , sami] = data.notes;
  expect(linkedNotes(data.notes, sami).map((n) => n.title)).toEqual(['Voyage d\'été', 'Idées cadeaux', 'Adresses à Lyon']);
  expect(linkedNotes(unlink(data.notes, sami.id, travel.id), sami)).toHaveLength(2);
  expect(data.notes.filter((n) => matches(n, { filter: 'Personnes', query: 'séville' }))).toEqual([sami]);
  const after = removeNote(data, sami.id);
  expect(after.notes.some((n) => n.links.includes(sami.id))).toBe(false);
  expect(after.events.some((e) => e.note === sami.id)).toBe(false);
});

test('place 30 notes sans jamais les superposer', () => {
  const notes: { x: number; y: number }[] = [];
  for (let i = 0; i < 30; i++) notes.push(freePlace(notes));
  expect(new Set(notes.map((n) => `${n.x} ${n.y}`)).size).toBe(30);
});

test('effacer les exemples rend une app vide, sans leurs limites de budget', () => {
  const data = { ...examples(), profile: sample().profile };
  expect(data.settings.examples).toBe(true);
  expect(wipe(data)).toEqual({ ...emptyData(), profile: sample().profile, nextId: data.nextId });
});

test('tout vider garde les catégories de l\'utilisateur', () => {
  const data = { ...sample(), cats: [{ id: 1, name: 'Livres', max: 30, color: '' }] };
  expect(wipe(data)).toEqual({ ...emptyData(), cats: data.cats, profile: data.profile, nextId: data.nextId });
});

test('compte les étapes du voyage du jour', () => {
  const data = examples();
  expect(voyageOf(data, planRevisions(data, TODAY).sessions, TODAY)).toEqual({ total: 11, done: 4 });
  expect(voyageOf(emptyData(), [], TODAY)).toEqual({ total: 0, done: 0 });
});
