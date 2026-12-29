import { useState } from 'preact/hooks';
import type { Data } from '../data/model';
import { type Capture, fileCapture, understand } from '../logic/capture';
import { type Day, dayText, monthOf } from '../logic/days';
import { euro, mark, plural } from '../logic/format';
import type { App, View } from '../state';
import { read, submit } from './events';

const COLORS: Record<Capture['kind'], string> = { goal: 'var(--p5)', grade: 'var(--p6)', expense: 'var(--p3)', exam: 'var(--p6)', event: 'var(--p4)', task: 'var(--p1)', note: 'var(--p2)' };

/** What was filed, and where « Voir » leads. */
const describe = (capture: Capture, data: Data, today: Day): { text: string; to: Partial<View> } => {
  const titleOf = (id: number) => data.notes.find((n) => n.id === id)?.title;
  switch (capture.kind) {
    case 'goal':
      return { text: `${capture.name}, ajouté à tes objectifs.`, to: { screen: 'sante' } };
    case 'grade':
      return { text: `${mark(capture.grade)} sur 20 ajouté en ${data.subjects.find((s) => s.id === capture.subject)?.name}.`, to: { screen: 'etudes' } };
    case 'expense':
      return { text: `${capture.name}, ${euro(capture.amount)}, rangé dans Budget.`, to: { screen: 'budget', budgetMonth: null } };
    case 'exam':
      return { text: `Partiel, ${capture.subjectName} : ${plural(capture.chapters, 'chapitre réparti', 'chapitres répartis')} d'ici le ${dayText(capture.date)}.`, to: { screen: 'etudes' } };
    case 'event': {
      const linked = data.events.at(-1)?.note;
      return {
        text: `${capture.name}, noté pour le ${dayText(capture.date)}${capture.time ? ` à ${capture.time}` : ''}${linked ? `, relié à ${titleOf(linked)}` : ''}.`,
        to: { screen: 'calendrier', month: monthOf(capture.date), picked: capture.date === today ? null : capture.date },
      };
    }
    case 'task':
      return { text: `${capture.name}, ajouté à tes tâches.`, to: { screen: 'jour' } };
    case 'note': {
      const note = data.notes.at(-1);
      const names = note?.links.map(titleOf).join(' et ');
      return { text: `Idée gardée en mémoire${names ? `, reliée à ${names}` : ''}.`, to: { screen: 'memoire', openNote: note?.id, filter: 'Tout', query: '' } };
    }
  }
};

export const CaptureBar = ({ app }: { app: App }) => {
  const { data, today, show, change } = app;
  const [text, setText] = useState('');
  const [filed, setFiled] = useState<{ after: Data; before: Data; typed: string; text: string; to: Partial<View> } | null>(null);
  const guess = understand(text, data, today);
  // Any later change would be lost by « Annuler », so the message goes away with it.
  const current = filed?.after === data ? filed : null;
  const examples = [
    'Boulangerie 6,50 €',
    'Dentiste mardi à 14h',
    "Partiel d'anglais le 28 janvier, 4 chapitres",
    ...data.subjects.slice(0, 1).map((s) => `15/20 en ${s.short.toLowerCase()}`),
    'Idée : inviter Léa et Sami à dîner',
  ];

  const ui = {
    capText: text,
    setCap: read((value) => {
      setText(value);
      setFiled(null);
    }),
    capGuess: guess?.label,
    capColor: guess ? COLORS[guess.kind] : 'transparent',
    capture: submit(() => {
      if (!guess) return;
      const after = fileCapture(data, guess, today);
      change(() => after);
      setText('');
      setFiled({ after, before: data, typed: text, ...describe(guess, after, today) });
    }),
    filed: current && {
      text: current.text,
      see: () => show(current.to),
      undo: () => {
        change(() => current.before);
        setText(current.typed);
        setFiled(null);
      },
    },
    showEx: !current,
    examples: examples.map((example) => ({ text: example, use: () => setText(example) })),
  };

  return (
    <section class="card" aria-label="Tout noter" style="gap: 12px; padding: 16px">
      <form onSubmit={ui.capture} style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center">
        <input
          aria-label="Vide ta tête ici"
          placeholder="Vide ta tête ici : une idée, une tâche, une dépense, un rendez-vous"
          value={ui.capText}
          onInput={ui.setCap}
          style="flex: 1 1 320px; min-width: 0; min-height: 56px; box-sizing: border-box; border: 0; border-radius: 16px; background: var(--soft); padding: 0 20px; font-size: 18px"
        />
        {ui.capGuess && <span style={`background: ${ui.capColor}; border-radius: 14px; padding: 12px 16px; font-size: 15px; font-weight: 500`}>{ui.capGuess}</span>}
        <button type="submit" style="min-height: 56px; border: 0; border-radius: 16px; background: var(--ink); color: var(--onink); padding: 0 28px; font-weight: 600">
          Noter
        </button>
      </form>
      <div aria-live="polite" style="display: flex; flex-wrap: wrap; align-items: center; gap: 6px; min-height: 44px; padding-left: 4px; font-size: 15px">
        {ui.filed && (
          <>
            <span style="font-weight: 500; padding-right: 8px">{ui.filed.text}</span>
            <button type="button" onClick={ui.filed.see} style="min-height: 44px; border: 0; border-radius: 14px; background: var(--soft); padding: 0 16px; font-weight: 500">
              Voir
            </button>
            <button
              type="button"
              onClick={ui.filed.undo}
              style="min-height: 44px; border: 0; border-radius: 14px; background: transparent; padding: 0 12px; font-weight: 500; text-decoration: underline"
            >
              Annuler
            </button>
          </>
        )}
        {ui.showEx && (
          <>
            <span style="color: var(--mut); padding-right: 8px">Essaie</span>
            {ui.examples.map((x, i) => (
              <button type="button" key={i} onClick={x.use} style="min-height: 44px; border: 0; border-radius: 14px; background: var(--soft); padding: 0 16px">
                {x.text}
              </button>
            ))}
          </>
        )}
      </div>
    </section>
  );
};
