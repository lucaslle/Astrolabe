import { useState } from 'preact/hooks';
import { wipe, withExamples } from '../data/examples';
import type { Data } from '../data/model';
import { plural } from '../logic/format';
import type { App } from '../state';
import { COLOR_NAMES, PASTELS } from '../theme';
import { DataTools, type Replace } from '../ui/DataTools';
import { read, submit } from '../ui/events';
import { Confirm } from '../ui/Modal';
import { ThemePicker } from '../ui/ThemePicker';
import { type Updates, VersionCard } from '../ui/Updates';

const MODES: [Data['settings']['mode'], string][] = [
  ['clair', 'Clair'],
  ['sombre', 'Sombre'],
  ['auto', 'Comme mon appareil'],
];

export const Account = ({ app, onReplace, updates }: { app: App; onReplace: Replace; updates: Updates }) => {
  const { data, today, change, changeWithUndo } = app;
  const { theme, mode } = data.settings;
  const [draft, setDraft] = useState(data.profile);
  const [meDone, setMeDone] = useState('');
  const [wiping, setWiping] = useState(false);
  const write = (key: keyof Data['profile']) =>
    read((value) => {
      setDraft((d) => ({ ...d, [key]: value }));
      setMeDone('');
    });

  const ui = {
    modes: MODES.map(([id, name]) => ({
      name,
      on: mode === id,
      bg: mode === id ? 'var(--ink)' : 'transparent',
      fg: mode === id ? 'var(--onink)' : 'var(--ink)',
      pick: () => change((d) => ({ ...d, settings: { ...d.settings, mode: id } })),
    })),
    meInitial: (draft.name.trim()[0] ?? '?').toUpperCase(),
    meColor: draft.color,
    meName: draft.name,
    meSchool: draft.school,
    meCourse: draft.course,
    meDone,
    meColors: PASTELS.map((color) => ({
      color,
      name: COLOR_NAMES[color],
      on: draft.color === color,
      ring: draft.color === color ? '0 0 0 2px var(--card), 0 0 0 4px var(--ink)' : 'none',
      pick: () => {
        setDraft((d) => ({ ...d, color }));
        setMeDone('');
      },
    })),
    setMeName: write('name'),
    setMeSchool: write('school'),
    setMeCourse: write('course'),
    saveMe: submit(() => {
      change((d) => ({ ...d, profile: { ...draft, name: draft.name.trim() } }));
      setMeDone('Profil enregistré.');
    }),
    dataText: `${[plural(data.notes.length, 'note', 'notes'), plural(data.events.length, 'rendez-vous', 'rendez-vous'), plural(data.expenses.length, 'dépense', 'dépenses')].join(', ')}.`,
    askWipe: () => setWiping(true),
    refill: () => changeWithUndo((d) => withExamples(d, today), 'Exemples remis à la place de tes données.'),
  };

  return (
    <main class="cards">
      <section class="card" style="flex: 1 1 100%; gap: 18px">
        <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px">
          <h2 class="title">Thème</h2>
          <div role="group" aria-label="Luminosité" style="display: flex; flex-wrap: wrap; gap: 2px; background: var(--soft); border-radius: 18px; padding: 4px">
            {ui.modes.map((o, i) => (
              <button
                type="button"
                key={i}
                onClick={o.pick}
                aria-pressed={o.on}
                style={`min-height: 44px; border: 0; border-radius: 14px; padding: 0 18px; font-weight: 500; font-size: 15px; background: ${o.bg}; color: ${o.fg}`}
              >
                {o.name}
              </button>
            ))}
          </div>
        </div>
        <ThemePicker theme={theme} onPick={(id) => change((d) => ({ ...d, settings: { ...d.settings, theme: id } }))} />
      </section>
      <form class="card" onSubmit={ui.saveMe} style="flex: 999 1 560px; gap: 16px">
        <h2 class="title">Profil</h2>
        <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 16px">
          <span aria-hidden="true" style={`width: 72px; height: 72px; border: 0; border-radius: 50%; display: grid; place-items: center; font-weight: 600; background: ${ui.meColor}; font-size: 30px`}>
            {ui.meInitial}
          </span>
          <div class="row tight wrap" role="group" aria-label="Couleur de l'avatar">
            {ui.meColors.map((o, i) => (
              <button
                key={i}
                type="button"
                onClick={o.pick}
                aria-label={o.name}
                aria-pressed={o.on}
                style={`width: 44px; height: 44px; border: 0; border-radius: 50%; background: ${o.color}; box-shadow: ${o.ring}`}
              ></button>
            ))}
          </div>
        </div>
        <div style="display: flex; flex-wrap: wrap; gap: 12px">
          <label class="label half">
            Prénom
            <input class="field" type="text" autoComplete="given-name" value={ui.meName} onInput={ui.setMeName} />
          </label>
        </div>
        <div style="display: flex; flex-wrap: wrap; gap: 12px">
          <label class="label half">
            École ou université
            <input class="field" type="text" autoComplete="off" value={ui.meSchool} onInput={ui.setMeSchool} />
          </label>
          <label class="label half">
            Formation
            <input class="field" type="text" autoComplete="off" value={ui.meCourse} onInput={ui.setMeCourse} />
          </label>
        </div>

        <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-top: auto">
          <button class="button strong" type="submit">
            Enregistrer
          </button>
          <span class="muted" role="status">
            {ui.meDone}
          </span>
        </div>
      </form>
      <section class="card" style="flex: 1 1 380px; gap: 10px">
        <h2 class="title">Tes données</h2>
        <p style="margin: 0 0 4px; color: var(--mut)">{ui.dataText}</p>
        <button type="button" class="button" onClick={ui.askWipe}>
          Tout vider et repartir de zéro
        </button>
        <button type="button" class="button" onClick={ui.refill}>
          Remettre les exemples
        </button>
        <DataTools onReplace={onReplace} />
      </section>
      <VersionCard updates={updates} />
      {wiping && (
        <Confirm
          title="Tout vider ?"
          text="Tes habitudes, notes, cours, rendez-vous, dépenses et points seront effacés. Tes catégories de budget, ton profil et ton thème restent."
          button="Tout vider"
          onYes={() => {
            setWiping(false);
            changeWithUndo(wipe, 'Tout est vidé.');
          }}
          onNo={() => setWiping(false)}
        />
      )}
    </main>
  );
};
