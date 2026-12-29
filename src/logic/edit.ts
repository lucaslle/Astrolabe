import type { Data } from '../data/model';
import { PASTELS, STAR, STRONG } from '../theme';
import { addDays, type Day, isDay } from './days';
import { parseNumber } from './format';
import { toggleChapter } from './points';
import { capitalize } from './text';

export type EditList = 'habits' | 'tasks' | 'events' | 'exams' | 'subjects' | 'cats' | 'expenses' | 'incomes' | 'pots' | 'goals';
export type Row = { id: number | null; text: string; date: Day };
export type Draft = Record<string, string | Row[]>;
type Option = { id: string; name: string };
export type Field = { key: string; label: string } & (
  | { type: 'text' | 'time' | 'icon' }
  | { type: 'date' }
  | { type: 'number'; min?: number; max?: number; whole?: boolean; optional?: boolean }
  | { type: 'choice'; options: Option[] }
  | { type: 'color'; colors: string[] }
  | { type: 'rows'; of: 'step' | 'grade' | 'move' }
  | { type: 'chapters' }
);
type Spec = { one: string; add: string; edit: string; warn?: string };

export const SPECS: Record<EditList, Spec> = {
  habits: { one: 'habitude', add: 'Nouvelle habitude', edit: 'Modifier l\'habitude' },
  tasks: { one: 'tâche', add: 'Nouvelle tâche', edit: 'Modifier la tâche' },
  events: { one: 'rendez-vous', add: 'Nouveau rendez-vous', edit: 'Modifier le rendez-vous' },
  exams: { one: 'partiel', add: 'Nouveau partiel', edit: 'Modifier le partiel' },
  subjects: { one: 'matière', add: 'Nouvelle matière', edit: 'Modifier la matière', warn: 'Supprimer une matière supprime aussi ses partiels.' },
  cats: { one: 'catégorie', add: 'Nouvelle catégorie', edit: 'Modifier la catégorie', warn: 'Si tu la supprimes, ses dépenses restent, sans catégorie.' },
  expenses: { one: 'dépense', add: 'Nouvelle dépense', edit: 'Modifier la dépense' },
  incomes: { one: 'entrée', add: 'Nouvelle entrée', edit: 'Modifier l\'entrée' },
  pots: { one: 'épargne', add: 'Nouvelle épargne', edit: 'Modifier l\'épargne' },
  goals: { one: 'objectif', add: 'Nouvel objectif', edit: 'Modifier l\'objectif' },
};

const NAME: Field = { key: 'name', label: 'Nom', type: 'text' };
const DATE: Field = { key: 'date', label: 'Date', type: 'date' };
const AMOUNT: Field = { key: 'amount', label: 'Montant en €', type: 'number' };
const COLOR: Field = { key: 'color', label: 'Couleur', type: 'color', colors: PASTELS };
export const EVENT_TYPES: Option[] = [{ id: 'perso', name: 'Perso' }, { id: 'travail', name: 'Cours' }, { id: 'sante', name: 'Santé' }, { id: 'proches', name: 'Proches' }];
const named = (items: { id: number; name: string }[]): Option[] => items.map((x) => ({ id: String(x.id), name: x.name }));

export const fieldsOf = (data: Data, list: EditList): Field[] => {
  switch (list) {
    case 'habits': return [NAME, { key: 'icon', label: 'Icône', type: 'icon' }, COLOR];
    case 'tasks': return [{ ...NAME, label: 'Tâche' }];
    case 'events': return [NAME, DATE, { key: 'time', label: 'Heure, vide pour toute la journée', type: 'time' }, { key: 'type', label: 'Type', type: 'choice', options: EVENT_TYPES }, { key: 'note', label: 'Note à te rappeler', type: 'choice', options: [{ id: '', name: 'Aucune' }, ...data.notes.map((n) => ({ id: String(n.id), name: n.title || 'Sans titre' }))] }];
    case 'exams': return [{ key: 'subject', label: 'Matière', type: 'choice', options: named(data.subjects) }, DATE, { key: 'chapters', label: 'Nombre de chapitres', type: 'number', whole: true, min: 1, max: 30 }, { key: 'done', label: 'Chapitres déjà révisés', type: 'chapters' }];
    case 'subjects': return [NAME, { key: 'short', label: 'Nom court, pour le plan', type: 'text' }, { key: 'coef', label: 'Coefficient', type: 'number', min: 0.5 }, { key: 'grades', label: 'Notes sur 20', type: 'rows', of: 'grade' }, COLOR];
    case 'cats': return [NAME, { key: 'max', label: 'Budget du mois en €, vide pour ne pas fixer de limite', type: 'number', optional: true }, { ...COLOR, colors: STRONG } as Field];
    case 'expenses': return [{ ...NAME, label: 'Quoi' }, AMOUNT, DATE, { key: 'cat', label: 'Catégorie', type: 'choice', options: [...named(data.cats), { id: '', name: 'Sans catégorie' }] }];
    case 'incomes': return [NAME, AMOUNT, DATE];
    case 'pots': return [NAME, { key: 'goal', label: 'Objectif en €', type: 'number', min: 1 }, { key: 'moves', label: 'Versements, avec un moins pour un retrait', type: 'rows', of: 'move' }];
    case 'goals': return [NAME, { key: 'steps', label: 'Étapes', type: 'rows', of: 'step' }, COLOR];
  }
};

const show = (n: number | null) => (n === null ? '' : String(n).replace('.', ','));
const row = (text: string, date: Day = '', id: number | null = null): Row => ({ id, text, date });
const find = <K extends EditList>(data: Data, list: K, id: number | null) => (data[list] as Data[K][number][]).find((x) => x.id === id) as Data[K][number] | undefined;

/** The values shown when the window opens. `date` is the day given to a new item. */
export const draftOf = (data: Data, list: EditList, id: number | null, date: Day): Draft => {
  switch (list) {
    case 'habits': { const x = find(data, list, id); return { name: x?.name ?? '', icon: x?.icon ?? STAR, color: x?.color ?? PASTELS[data.habits.length % PASTELS.length] }; }
    case 'tasks': return { name: find(data, list, id)?.name ?? '' };
    case 'events': { const x = find(data, list, id); return { name: x?.name ?? '', date: x?.date ?? date, time: x?.time ?? '', type: x?.type ?? 'perso', note: data.notes.some((n) => n.id === x?.note) ? String(x?.note) : '' }; }
    case 'exams': { const x = find(data, list, id); return { subject: String(x?.subject ?? data.subjects[0]?.id ?? ''), date: x?.date ?? '', chapters: String(x?.chapters ?? 4), done: Object.keys(x?.done ?? {}).map((c) => row(c)) }; }
    case 'subjects': { const x = find(data, list, id); return { name: x?.name ?? '', short: x?.short ?? '', coef: show(x?.coef ?? 1), grades: (x?.grades ?? []).map((g) => row(show(g))), color: x?.color ?? PASTELS[data.subjects.length % PASTELS.length] }; }
    case 'cats': { const x = find(data, list, id); return { name: x?.name ?? '', max: show(x?.max ?? null), color: x?.color ?? STRONG[data.cats.length % STRONG.length] }; }
    case 'expenses': { const x = find(data, list, id); return { name: x?.name ?? '', amount: show(x?.amount ?? null), date: x?.date ?? date, cat: data.cats.some((c) => c.id === x?.cat) ? String(x?.cat) : '' }; }
    case 'incomes': { const x = find(data, list, id); return { name: x?.name ?? '', amount: show(x?.amount ?? null), date: x?.date ?? date }; }
    case 'pots': { const x = find(data, list, id); return { name: x?.name ?? '', goal: show(x?.goal ?? null), moves: (x?.moves ?? []).map((m) => row(show(m.amount), m.date)) }; }
    case 'goals': { const x = find(data, list, id); return { name: x?.name ?? '', steps: (x?.steps ?? []).map((s) => row(s.name, '', s.id)), color: x?.color ?? PASTELS[(data.goals.length + 2) % PASTELS.length] }; }
  }
};

/** Reads the draft field by field, or throws the message to show. */
const readerOf = (fields: Field[], draft: Draft) => {
  const labelOf = (key: string) => fields.find((f) => f.key === key)?.label ?? key;
  const text = (key: string) => String(draft[key] ?? '').trim();
  const need = (key: string) => {
    if (!text(key)) throw new Error(`${labelOf(key)} : ce champ est vide.`);
    return text(key);
  };
  return {
    text,
    need,
    ref: (key: string) => (text(key) ? Number(text(key)) : null),
    date: (key: string): Day => {
      if (!isDay(need(key))) throw new Error(`${labelOf(key)} : choisis une date.`);
      return text(key);
    },
    number: (key: string) => {
      const f = fields.find((x) => x.key === key);
      if (f?.type !== 'number') throw new Error(`Champ inconnu : ${key}`);
      const n = parseNumber(text(key));
      const min = f.min ?? 0;
      if (Number.isFinite(n) && n >= min && n <= (f.max ?? Infinity) && (!f.whole || Number.isInteger(n))) return n;
      throw new Error(`${f.label} : indique un nombre${f.whole ? ' entier' : ''}${f.max ? ` entre ${min} et ${f.max}` : min ? ` à partir de ${show(min)}` : ' positif'}.`);
    },
    rows: (key: string) => (draft[key] as Row[]).filter((r) => r.text.trim()).map((r) => ({ ...r, text: r.text.trim() })),
  };
};

type Without<T> = Omit<T, 'id'>;
const put = <K extends EditList>(data: Data, list: K, id: number | null, item: Without<Data[K][number]>): Data => {
  const items = data[list] as Data[K][number][];
  if (id !== null) return { ...data, [list]: items.map((x) => (x.id === id ? { ...item, id } : x)) };
  return { ...data, nextId: data.nextId + 1, [list]: [...items, { ...item, id: data.nextId }] };
};

/** Creates the item when `id` is null. Throws an error written for the user. */
export const saveItem = (data: Data, list: EditList, id: number | null, draft: Draft, today: Day): Data => {
  const r = readerOf(fieldsOf(data, list), draft);
  switch (list) {
    case 'habits': return put(data, list, id, { name: r.need('name'), icon: r.need('icon'), color: r.need('color'), days: find(data, list, id)?.days ?? [] });
    case 'tasks': { const old = find(data, list, id); return put(data, list, id, { name: r.need('name'), createdOn: old?.createdOn ?? today, doneOn: old?.doneOn ?? null }); }
    case 'events': return put(data, list, id, { name: r.need('name'), date: r.date('date'), time: r.text('time'), type: r.need('type') as Data['events'][number]['type'], note: r.ref('note') });
    case 'exams': {
      const old = find(data, list, id);
      const subject = r.ref('subject');
      if (subject === null) throw new Error('Ajoute d\'abord une matière.');
      const date = r.date('date');
      if (date <= today && date !== old?.date) throw new Error('Choisis une date après aujourd\'hui.');
      const chapters = r.number('chapters');
      const kept = (days: Record<string, Day>) => Object.fromEntries(Object.entries(days).filter(([c]) => Number(c) <= chapters));
      const examId = id ?? data.nextId;
      let next = put(data, list, id, { subject, date, chapters, done: kept(old?.done ?? {}), skip: kept(old?.skip ?? {}) });
      const ticked = r.rows('done').map((x) => Number(x.text));
      for (let c = 1; c <= chapters; c++) if (ticked.includes(c) !== Boolean(old?.done[c])) next = toggleChapter(next, examId, c, addDays(today, -1));
      return next;
    }
    case 'subjects': {
      const grades = r.rows('grades').map((x) => parseNumber(x.text));
      if (grades.some((n) => !(n >= 0 && n <= 20))) throw new Error('Chaque note doit être entre 0 et 20.');
      return put(data, list, id, { name: r.need('name'), short: r.need('short'), coef: r.number('coef'), grades, color: r.need('color') });
    }
    case 'cats': {
      const name = r.need('name');
      if (data.cats.some((c) => c.id !== id && c.name === name)) throw new Error('Cette catégorie existe déjà.');
      return put(data, list, id, { name, max: r.text('max') ? r.number('max') : null, color: r.need('color') });
    }
    case 'expenses': return put(data, list, id, { name: r.need('name'), amount: r.number('amount'), date: r.date('date'), cat: r.ref('cat') });
    case 'incomes': return put(data, list, id, { name: r.need('name'), amount: r.number('amount'), date: r.date('date') });
    case 'pots': {
      const moves = r.rows('moves').map((x) => ({ date: x.date, amount: parseNumber(x.text) }));
      if (moves.some((m) => !Number.isFinite(m.amount) || !isDay(m.date))) throw new Error('Chaque versement a besoin d\'une date et d\'un montant.');
      return put(data, list, id, { name: r.need('name'), goal: r.number('goal'), moves });
    }
    case 'goals': {
      const old = find(data, list, id);
      let { nextId } = data;
      const steps = r.rows('steps').map((x) => ({ id: x.id ?? nextId++, name: capitalize(x.text), doneOn: old?.steps.find((s) => s.id === x.id)?.doneOn ?? null }));
      return put({ ...data, nextId }, list, id, { name: r.need('name'), steps, color: r.need('color') });
    }
  }
};

export const removeItem = (data: Data, list: EditList, id: number): Data => {
  const next = { ...data, [list]: data[list].filter((x) => x.id !== id) };
  return list === 'subjects' ? { ...next, exams: data.exams.filter((x) => x.subject !== id) } : next;
};

export const nameOf = (data: Data, list: EditList, id: number) => {
  if (list === 'exams') return `partiel de ${data.subjects.find((s) => s.id === find(data, list, id)?.subject)?.name ?? ''}`;
  return data[list].find((x) => x.id === id)?.name ?? '';
};
