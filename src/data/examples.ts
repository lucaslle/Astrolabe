import { addDays, type Day, makeDay, monthOf } from '../logic/days';
import { toggleChapter, toggleHabit, toggleStep, toggleTask } from '../logic/points';
import { ICONS, PASTELS } from '../theme';
import { type Data, emptyData, type EventType } from './model';

/**
 * Starts again from nothing, keeping the profile, the look and every id already given.
 * The budget categories stay too, unless they are the ones of the examples.
 */
export const wipe = ({ cats, profile, settings, nextId }: Data): Data => {
  const empty = emptyData();
  return { ...empty, cats: settings.examples ? empty.cats : cats, profile, settings: { ...settings, examples: false }, nextId };
};

/** Replaces everything but the profile and the settings with a student's life around `today`. */
export const withExamples = (data: Data, today: Day): Data => {
  let nextId = 100;
  const id = () => nextId++;
  const [year, month] = today.split('-').map(Number);
  /** A day of this month, never after today. */
  const early = (date: number) => makeDay(year, month, Math.min(date, Number(today.slice(8))));
  const lastMonth = addDays(`${monthOf(today)}-01`, -10);
  const icon = (name: string) => ICONS.find((x) => x[0] === name)?.[1] ?? '';

  const HABITS: [string, string, string][] = [['Marcher 20 min', 'Marche', '1111111'], ['Lire 10 pages', 'Livre', '0111111'], ['M\'étirer', 'Étirement', '1010110'], ['Ranger 10 min', 'Maison', '1001110'], ['Relire le cours du jour', 'Crayon', '1111111'], ['Couper les écrans à 22 h', 'Lune', '0101010']];
  const habits = HABITS.map(([name, i], k) => ({ id: id(), name, icon: icon(i), color: PASTELS[k], days: [] }));
  const tasks = ['Appeler le dentiste', 'Renvoyer le dossier de bourse', 'Faire les courses pour samedi', 'Rendre le livre à la BU'].map((name) => ({ id: id(), name, createdOn: addDays(today, -2), doneOn: null }));

  const NOTES: [string, Data['notes'][number]['kind'], number, number, string][] = [
    ['Voyage d\'été', 'Projets', 47, 42, 'Séville ou Lisbonne, cinq jours en juillet, 800 € au total.\nSami a adoré Séville, lui demander ses adresses.\nRéserver les billets avant fin mars.'],
    ['Parler espagnol', 'Savoirs', 27, 18, 'Quinze minutes par jour, plutôt le matin.\nCe qui marche pour moi : les podcasts lents, à réécouter.'],
    ['Sami', 'Personnes', 69, 24, 'Allergique aux noix.\nAnniversaire le 3 mars.\nA vécu un an à Séville.'],
    ['Léa', 'Personnes', 86, 54, 'Passe ses partiels en même temps, lui proposer de réviser ensemble.\nCollectionne les vinyles.'],
    ['Idées cadeaux', 'Idées', 70, 80, 'Sami : un livre de recettes andalouses.\nLéa : un vinyle de jazz.'],
    ['Trouver un stage', 'Projets', 20, 60, 'Deux mois à partir de mai.\nFaire relire mon CV par le service orientation.\nRelancer une semaine après chaque envoi.'],
    ['Règle des 2 minutes', 'Savoirs', 37, 80, 'Si ça prend moins de deux minutes, le faire tout de suite. Sinon, le noter.'],
    ['Courir 10 km', 'Projets', 9, 32, 'Trois sorties par semaine, dont une longue le dimanche.\nChaussures à remplacer au printemps.'],
    ['Adresses à Lyon', 'Idées', 90, 12, 'Le bouchon près de la place Bellecour.\nLe marché de la Croix-Rousse, le samedi matin.'],
    ['TD de statistiques', 'Savoirs', 53, 74, 'Rendre l\'exercice 4 au début du TD.\nCorrigés en ligne le vendredi.'],
    ['Piscine', 'Savoirs', 10, 84, 'Prévoir une pièce de 1 € pour le casier.\nMoins de monde après 19 h.'],
    ['Élasticité-prix', 'Savoirs', 49, 7, 'Variation de la demande divisée par la variation du prix.\nÀ revoir avant le partiel de microéconomie.'],
  ];
  const firstNote = nextId;
  const note = (n: number) => firstNote + n - 1;
  const LINKS: Record<number, number[]> = { 1: [2, 3], 5: [3, 4], 6: [7], 7: [10], 8: [11], 9: [3] };
  const notes: Data['notes'] = NOTES.map(([title, kind, x, y, body], i) => ({ id: id(), title, kind, x, y, body, links: (LINKS[i + 1] ?? []).map(note), about: null }));

  const EVENTS: [number, string, string, EventType, number?][] = [[-10, '09:00', 'Reprise des cours', 'travail'], [-8, '19:00', 'Galette chez Léa', 'proches', 4], [-5, '10:30', 'Marché', 'perso'], [0, '09:30', 'TD de statistiques', 'travail', 10], [0, '12:30', 'Déjeuner avec Sami', 'proches', 3], [0, '18:30', 'Piscine', 'sante', 11], [2, '20:00', 'Dîner à la coloc', 'proches'], [5, '14:00', 'Dentiste', 'sante'], [8, '17:45', 'Train pour Lyon', 'perso', 9], [16, '20:00', 'Fête de fin de partiels', 'proches'], [19, '19:30', 'Soirée crêpes', 'proches']];
  const events = EVENTS.map(([offset, time, name, type, linked]) => ({ id: id(), date: addDays(today, offset), time, name, type, note: linked ? note(linked) : null }));

  const subject = (name: string, short: string, color: string, coef: number, grades: number[]) => ({ id: id(), name, short, color, coef, grades });
  const subjects = [subject('Microéconomie', 'Micro', PASTELS[3], 3, [12, 14.5]), subject('Statistiques', 'Stats', PASTELS[0], 3, [9, 11.5]), subject('Droit des affaires', 'Droit', PASTELS[1], 2, [13, 15]), subject('Anglais', 'Anglais', PASTELS[2], 1, [16])];
  const exam = (of: number, offset: number, chapters: number) => ({ id: id(), subject: subjects[of].id, date: addDays(today, offset), chapters, done: {}, skip: {} });
  const exams = [exam(1, 8, 5), exam(0, 12, 6), exam(2, 15, 4)];

  const LIMITS = [420, 180, 40, 70, 20];
  const cats = emptyData().cats.map((c, i) => ({ ...c, max: LIMITS[i] }));
  const EXPENSES: [string, number, number, number][] = [['Musique en ligne', 5, 7, 1], ['Forfait mobile', 5, 11, 2], ['Ticket de car', 3, 8, 3], ['Café entre amis', 4, 4, 4], ['Concert', 4, 15, 5], ['Épicerie', 2, 24, 6], ['Supermarché', 2, 38, 7], ['Loyer', 1, 420, 8], ['Marché', 2, 9, 9], ['Tickets de bus', 3, 22, 11], ['Cinéma', 4, 12, 12], ['Supermarché', 2, 34, 13]];
  const expenses = EXPENSES.map(([name, cat, amount, date]) => ({ id: id(), name, cat, amount, date: early(date) }));
  const INCOMES: [string, number, number][] = [['Bourse', 320, 5], ['APL', 190, 5], ['Job du week-end', 380, 10]];
  const incomes = INCOMES.map(([name, amount, date]) => ({ id: id(), name, amount, date: early(date) }));
  const pots = [{ id: id(), name: 'Voyage d\'été', goal: 800, moves: [{ date: lastMonth, amount: 420 }, { date: early(5), amount: 40 }] }];

  const goal = (name: string, color: string, steps: string[]) => ({ id: id(), name, color, steps: steps.map((s) => ({ id: id(), name: s, doneOn: null })) });
  const goals = [goal('Courir 10 km', PASTELS[0], ['3 km sans pause', '5 km', '8 km', '10 km']), goal('Parler espagnol', PASTELS[1], ['Choisir une méthode', '30 leçons', 'Une vraie conversation', 'Un film sans sous-titres']), goal('Trouver un stage', PASTELS[3], ['Refaire mon CV', 'Lister 15 entreprises', 'Envoyer 10 candidatures', 'Passer un entretien'])];
  notes[0].about = { list: 'pots', id: pots[0].id };
  notes[1].about = { list: 'goals', id: goals[1].id };
  notes[5].about = { list: 'goals', id: goals[2].id };
  notes[7].about = { list: 'goals', id: goals[0].id };
  notes[11].about = { list: 'subjects', id: subjects[0].id };

  const health = Object.fromEntries([7, 6.5, 8, 7.5, 6, 7, 7.5].map((sleep, i) => [addDays(today, i - 6), { sleep, water: i === 6 ? 5 : 6, sport: i === 4 || i === 6 }]));

  let next: Data = { ...data, settings: { ...data.settings, examples: true }, nextId, habits, tasks, notes, events, subjects, exams, cats, expenses, incomes, pots, goals, health, points: {} };
  HABITS.forEach(([, , week], k) => [...week].forEach((on, i) => { if (on === '1') next = toggleHabit(next, habits[k].id, addDays(today, i - 6)); }));
  next = toggleTask(next, tasks[0].id, today);
  for (const [k, chapter, offset] of [[0, 1, -3], [0, 2, -1], [1, 1, -2]]) next = toggleChapter(next, exams[k].id, chapter, addDays(today, offset));
  for (const [k, step] of [[0, 0], [1, 0], [1, 1], [2, 0]]) next = toggleStep(next, goals[k].id, goals[k].steps[step].id, addDays(today, -4));
  return next;
};
