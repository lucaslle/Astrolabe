import { bool, type Checked, day, isObject, list, number, object, oneOf, optional, orNull, record, text, time, whole } from './check';

export const SCHEMA_VERSION = 3;

const id = whole();
const chapters = record((key) => whole(1)(Number(key)), day);

const checkData = object({
  schemaVersion: whole(),
  /** Always above every id in use, so an id is never given twice. */
  nextId: id,
  profile: object({ name: text, school: text, course: text, color: text }),
  /** `examples`: the data shown is the sample student life. */
  settings: object({ theme: oneOf('soleil', 'lagon', 'foret', 'cerisier', 'aurore'), mode: oneOf('clair', 'sombre', 'auto'), examples: bool }),
  /** `days`: every day the habit was ticked. */
  habits: list(object({ id, name: text, icon: text, color: text, days: list(day) })),
  tasks: list(object({ id, name: text, createdOn: day, doneOn: orNull(day) })),
  /** An empty `time` means the whole day. */
  events: list(object({ id, name: text, date: day, time, type: oneOf('perso', 'travail', 'sante', 'proches'), note: orNull(id) })),
  subjects: list(object({ id, name: text, short: text, color: text, coef: number(0), grades: list(number(0, 20)) })),
  /** `done`: chapter to the day it was revised. `skip`: chapter to the day it was postponed from. */
  exams: list(object({ id, subject: id, date: day, chapters: whole(1), done: chapters, skip: chapters })),
  /** Without `max`, the category has no limit. */
  cats: list(object({ id, name: text, max: orNull(number(0)), color: text })),
  expenses: list(object({ id, name: text, amount: number(0), cat: orNull(id), date: day })),
  incomes: list(object({ id, name: text, amount: number(0), date: day })),
  pots: list(object({ id, name: text, goal: number(0), moves: list(object({ date: day, amount: number() })) })),
  goals: list(object({ id, name: text, color: text, steps: list(object({ id, name: text, doneOn: orNull(day) })) })),
  notes: list(object({
    id, title: text, body: text, kind: oneOf('Projets', 'Idées', 'Personnes', 'Savoirs'), x: number(0, 100), y: number(0, 100), links: list(id),
    about: orNull(object({ list: oneOf('pots', 'subjects', 'goals'), id })),
  })),
  health: record(day, object({ sleep: optional(number(0, 24)), water: optional(whole()), sport: optional(bool) })),
  /** Points by reason, see logic/points.ts. */
  points: record(text, whole()),
});

export type Data = Checked<typeof checkData>;
export type Habit = Data['habits'][number];
export type Exam = Data['exams'][number];
export type Subject = Data['subjects'][number];
export type EventType = Data['events'][number]['type'];

export const emptyData = (): Data => ({
  schemaVersion: SCHEMA_VERSION,
  nextId: 6,
  profile: { name: '', school: '', course: '', color: 'var(--p5)' },
  settings: { theme: 'soleil', mode: 'auto', examples: false },
  habits: [], tasks: [], events: [], subjects: [], exams: [],
  cats: [
    { id: 1, name: 'Logement', max: null, color: '#6F7BF0' },
    { id: 2, name: 'Courses', max: null, color: '#2FA37E' },
    { id: 3, name: 'Transport', max: null, color: '#4C7DF0' },
    { id: 4, name: 'Sorties', max: null, color: '#FF6B4A' },
    { id: 5, name: 'Abonnements', max: null, color: '#F2B233' },
  ],
  expenses: [], incomes: [], pots: [], goals: [], notes: [], health: {}, points: {},
});

type Raw = Record<string, unknown>;

/** Each entry turns the data of version N into version N + 1. Never change one after a release. */
const MIGRATIONS: Record<number, (old: Raw) => Raw> = {
  1: (old) => {
    const fresh = emptyData();
    return { ...fresh, schemaVersion: 2, profile: { ...fresh.profile, ...(isObject(old.profile) ? old.profile : {}) } };
  },
  2: (old) => ({ ...old, schemaVersion: 3, settings: { ...(isObject(old.settings) ? old.settings : {}), examples: false } }),
};

/** Reads the text of a data file, or throws an error written for the user. */
export const parseData = (source: string): Data => {
  let raw: unknown;
  try {
    raw = JSON.parse(source);
  } catch {
    throw new Error('Ce fichier est abîmé ou incomplet.');
  }
  if (!isObject(raw) || !Number.isInteger(raw.schemaVersion)) throw new Error('Ce fichier ne contient pas de données Astrolabe.');
  if (Number(raw.schemaVersion) > SCHEMA_VERSION) throw new Error('Ces données viennent d\'une version plus récente d\'Astrolabe. Mets l\'app à jour pour les ouvrir.');
  try {
    let current = raw;
    for (let version = Number(raw.schemaVersion); version < SCHEMA_VERSION; version++) current = MIGRATIONS[version](current);
    const data = checkData(current);
    const ids = [...data.habits, ...data.tasks, ...data.events, ...data.subjects, ...data.exams, ...data.cats, ...data.expenses, ...data.incomes, ...data.pots, ...data.goals, ...data.goals.flatMap((g) => g.steps), ...data.notes].map((x) => x.id);
    if (new Set(ids).size !== ids.length || ids.some((x) => x >= data.nextId)) throw new Error('Identifiants incorrects.');
    if (data.exams.some((x) => !data.subjects.some((s) => s.id === x.subject))) throw new Error('Partiel sans matière.');
    return data;
  } catch {
    throw new Error('Il manque des informations dans ce fichier.');
  }
};
