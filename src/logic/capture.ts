import type { Data, EventType, Subject } from '../data/model';
import { addDays, type Day, dayText, isDay, makeDay, MONTHS, WEEKDAYS, weekdayOf } from './days';
import { PASTELS } from '../theme';
import { capitalize, mentions, plain } from './text';

/** What a typed line means, with the `label` shown before the user confirms. */
export type Capture = { label: string } & (
  | { kind: 'goal'; name: string }
  | { kind: 'grade'; subject: number; grade: number }
  | { kind: 'expense'; name: string; amount: number; cat: number | null }
  | { kind: 'exam'; date: Day; chapters: number; subject: number | null; subjectName: string }
  | { kind: 'event'; name: string; date: Day; time: string; type: EventType }
  | { kind: 'task'; name: string }
  | { kind: 'note'; title: string; body: string }
);

const DEFAULT_CHAPTERS = 4;
const TITLE_LENGTH = 34;
const ACTION = /^(acheter|appeler|rappeler|envoyer|payer|reserver|faire|prendre|repondre|ranger|laver|imprimer|poster|preparer|penser a|ne pas oublier)(\s|$)/;
const AMOUNT = /(\d{1,3}(?:[ \u00a0\u202f]\d{3})+|\d+)(?:[.,](\d{1,2}))?\s*(?:€(\d{2}(?!\d))?|euros?(?![a-zà-ÿ]))/i;
const NEAR_DAY = new RegExp(`(^|\\s)(apres-demain|demain|aujourd'hui|ce soir|${WEEKDAYS.join('|')})(?=$|[\\s,.])`);
const FULL_DAY = new RegExp(`(^|\\s)(?:le\\s+)?(\\d{1,2})(?:er)?\\s+(${MONTHS.map(plain).join('|')})(?=$|[\\s,.])`);
const HOUR = /(^|\s)(?:a\s+)?(\d{1,2})\s?h\s?(\d{2})?(?=$|[\s,.])/;

const tidy = (text: string) =>
  capitalize(text.replace(/\s+/g, ' ').trim().replace(/\s+(à|a|le|pour|de|vers)$/i, '').replace(/^(à|a|le|de)\s+/i, '').trim());

const guessCat = (low: string) => {
  if (/\b(train|metro|bus|essence|taxi|parking)\b/.test(low)) return 'Transport';
  if (/\b(resto|restaurant|cine|cinema|bar|concert|cafe)\b/.test(low)) return 'Sorties';
  if (/\b(abonnement|forfait)\b/.test(low)) return 'Abonnements';
  if (/\b(loyer|electricite)\b/.test(low)) return 'Logement';
  return 'Courses';
};

const guessType = (low: string): EventType => {
  if (/\b(dentiste|medecin|kine|sport|piscine|docteur)\b/.test(low)) return 'sante';
  if (/\b(reunion|cours|amphi|expose)\b/.test(low)) return 'travail';
  return 'perso';
};

/** The next time this date comes, today included. Skips years without a 29 February. */
const nextDate = (month: number, date: number, today: Day) => {
  const year = Number(today.slice(0, 4));
  return Array.from({ length: 9 }, (_, i) => makeDay(year + i, month, date)).find((d) => isDay(d) && d >= today);
};

const nearDate = (word: string, today: Day) => {
  if (word === 'demain') return addDays(today, 1);
  if (word === 'apres-demain') return addDays(today, 2);
  const weekday = WEEKDAYS.indexOf(word);
  return weekday < 0 ? today : addDays(today, (weekday - weekdayOf(today) + 7) % 7 || 7);
};

export const understand = (typed: string, data: Data, today: Day): Capture | null => {
  const text = typed.normalize('NFC').trim();
  if (!text) return null;
  const low = plain(text);

  const goal = text.match(/^objectif\s*:?\s+(.+)/i);
  if (goal) return { kind: 'goal', name: capitalize(goal[1].trim()), label: 'Objectifs' };

  const subject: Subject | undefined = data.subjects.find((s) => mentions(text, s.name) || mentions(text, s.short));
  const score = text.match(/(?<![\d.,])(\d{1,2}(?:[.,]\d+)?)\s*\/\s*20(?!\d)/);
  const grade = score ? Number(score[1].replace(',', '.')) : NaN;
  if (subject && grade <= 20) return { kind: 'grade', subject: subject.id, grade, label: `Études, note en ${subject.name}` };

  const money = text.match(AMOUNT);
  if (money) {
    const catName = guessCat(low);
    const cat = data.cats.find((c) => plain(c.name) === plain(catName));
    const amount = Number(`${money[1].replace(/\D/g, '')}.${money[2] ?? money[3] ?? 0}`);
    return { kind: 'expense', name: tidy(text.replace(money[0], ' ')) || catName, amount, cat: cat?.id ?? null, label: `Dépense, ${cat?.name ?? 'Sans catégorie'}` };
  }

  const near = low.match(NEAR_DAY);
  const written = low.match(FULL_DAY);
  const fullDate = written ? nextDate(MONTHS.map(plain).indexOf(written[3]) + 1, Number(written[2]), today) : undefined;
  const hour = low.match(HOUR);
  const time = hour && Number(hour[2]) < 24 && Number(hour[3] ?? 0) < 60 ? `${hour[2].padStart(2, '0')}:${hour[3] ?? '00'}` : '';
  if (near || fullDate || time) {
    const date = fullDate ?? (near ? nearDate(near[2], today) : today);
    const spans = [fullDate ? written : null, near, time ? hour : null].filter((m) => m !== null);
    const kept = Array.from({ length: text.length }, (_, i) => (spans.some((m) => i >= m.index! && i < m.index! + m[0].length) ? '' : text[i]));
    const name = tidy(kept.join('')) || 'Rendez-vous';
    if (/(^|\s)(partiel|examen|exam|controle)(\s|$)/.test(low) && date > today) {
      const count = low.match(/(\d{1,2})\s*chapitres?/);
      const subjectName = subject?.name ?? (tidy(name.replace(/,?\s*\d{1,2}\s*chapitres?/i, '').replace(/^(partiel|examen|exam|contrôle|controle)\s*(de la\s|de l['’]|du\s|des\s|de\s|d['’])?\s*/i, '').replace(/[,\s]+$/, '')) || 'Autre matière');
      return { kind: 'exam', date, chapters: count ? Math.max(1, Number(count[1])) : DEFAULT_CHAPTERS, subject: subject?.id ?? null, subjectName, label: `Études, partiel le ${dayText(date)}` };
    }
    return { kind: 'event', name, date, time, type: guessType(low), label: `Calendrier, ${dayText(date)}${time ? ` à ${time}` : ''}` };
  }

  if (ACTION.test(low)) return { kind: 'task', name: capitalize(text), label: 'À faire' };
  const body = capitalize(text.replace(/^(idée|idee|note)\s*:\s*/i, ''));
  const title = body.length > TITLE_LENGTH ? `${body.slice(0, TITLE_LENGTH - 2).replace(/\s+\S*$/, '')}…` : body;
  return { kind: 'note', title, body, label: 'Mémoire, Idées' };
};

/** The freest place in the constellation, in % of the map, which is about twice as wide as tall. */
export const freePlace = (notes: { x: number; y: number }[]) => {
  let best = { x: 60, y: 14, free: notes.length ? -1 : Infinity };
  for (let x = 8; x <= 92; x += 7) for (let y = 8; y <= 88; y += 8) {
    const free = Math.min(...notes.map((n) => Math.hypot((n.x - x) * 2, n.y - y)));
    if (notes.length && free > best.free) best = { x, y, free };
  }
  return { x: best.x, y: best.y };
};

/** Files a captured line in the data. */
export const fileCapture = (data: Data, capture: Capture, today: Day): Data => {
  const id = data.nextId;
  const next = { ...data, nextId: id + 1 };
  const cited = (text: string) => data.notes.filter((n) => n.title.length > 2 && mentions(text, n.title)).map((n) => n.id);
  switch (capture.kind) {
    case 'goal':
      return { ...next, goals: [...data.goals, { id, name: capture.name, color: PASTELS[(data.goals.length + 2) % PASTELS.length], steps: [] }] };
    case 'grade':
      return { ...data, subjects: data.subjects.map((s) => (s.id === capture.subject ? { ...s, grades: [...s.grades, capture.grade] } : s)) };
    case 'expense':
      return { ...next, expenses: [...data.expenses, { id, name: capture.name, amount: capture.amount, cat: capture.cat, date: today }] };
    case 'exam': {
      const exam = { id, date: capture.date, chapters: capture.chapters, done: {}, skip: {} };
      if (capture.subject !== null) return { ...next, exams: [...data.exams, { ...exam, subject: capture.subject }] };
      const subject = { id: id + 1, name: capture.subjectName, short: capture.subjectName, color: PASTELS[data.subjects.length % PASTELS.length], coef: 1, grades: [] };
      return { ...data, nextId: id + 2, subjects: [...data.subjects, subject], exams: [...data.exams, { ...exam, subject: subject.id }] };
    }
    case 'event':
      return { ...next, events: [...data.events, { id, name: capture.name, date: capture.date, time: capture.time, type: capture.type, note: cited(capture.name)[0] ?? null }] };
    case 'task':
      return { ...next, tasks: [...data.tasks, { id, name: capture.name, createdOn: today, doneOn: null }] };
    case 'note':
      return { ...next, notes: [...data.notes, { id, title: capture.title, body: capture.body, kind: 'Idées', ...freePlace(data.notes), links: cited(capture.body), about: null }] };
  }
};
