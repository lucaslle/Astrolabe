import { useState } from 'preact/hooks';
import type { Data } from '../data/model';
import { addDays, type Day, lastDayOf, MONTHS, monthOf, weekdayOf } from '../logic/days';
import { saveItem } from '../logic/edit';
import { longDay, plural } from '../logic/format';
import { postponeChapter } from '../logic/points';
import type { Plan } from '../logic/revision';
import type { App } from '../state';
import { EVENT_COLORS } from '../theme';
import { read, submit } from '../ui/events';
import { Pencil } from '../ui/Icons';

type Line = { name: string; when: string; color?: string; edit?: () => void; editLabel: string; skip?: () => void; skipLabel?: string };

const linesOn = ({ data, change, edit }: App, plan: Plan, date: Day): Line[] => {
  const subjectOf = (exam?: Data['exams'][number]) => data.subjects.find((s) => s.id === exam?.subject);
  return [
    ...data.exams
      .filter((x) => x.date === date)
      .map((x) => ({ name: `Partiel, ${subjectOf(x)?.short}`, when: 'Partiel', color: subjectOf(x)?.color, edit: () => edit('exams', x.id), editLabel: 'Modifier le partiel' })),
    ...data.events
      .filter((e) => e.date === date)
      .sort((a, b) => a.time.localeCompare(b.time))
      .map((e) => ({ name: e.name, when: e.time || 'Journée', color: EVENT_COLORS[e.type], edit: () => edit('events', e.id), editLabel: `Modifier ${e.name}` })),
    ...plan.sessions
      .filter((s) => s.date === date && !s.done)
      .map((s) => {
        const subject = subjectOf(data.exams.find((x) => x.id === s.exam));
        const name = `${subject?.short}, chap. ${s.chapter}`;
        return { name, when: 'Réviser', color: subject?.color, editLabel: '', skip: () => change((d) => postponeChapter(d, s.exam, s.chapter, date)), skipLabel: `Reporter ${name}` };
      }),
  ];
};

export const Calendar = ({ app, plan }: { app: App; plan: Plan }) => {
  const { today, view, show, change } = app;
  const [evName, setEvName] = useState('');
  const [evTime, setEvTime] = useState('18:00');
  const [evType, setEvType] = useState('perso');
  const month = view.month ?? monthOf(today);
  const picked = view.picked ?? today;
  const first = `${month}-01`;
  const blanks = Array.from({ length: (weekdayOf(first) + 6) % 7 }, () => ({
    n: 0,
    blank: true,
    selected: false,
    vis: 'hidden',
    evs: [] as Line[],
    more: '',
    label: '',
    bg: '',
    ring: '',
    numBg: '',
    numFg: '',
    pick: () => {},
  }));
  const pickedEvents = linesOn(app, plan, picked);

  const ui = {
    days: [
      ...blanks,
      ...Array.from({ length: Number(lastDayOf(month).slice(8)) }, (_, i) => {
        const date = addDays(first, i);
        const evs = linesOn(app, plan, date);
        const selected = date === picked;
        return {
          n: i + 1,
          blank: false,
          vis: 'visible',
          selected,
          evs: evs.slice(0, 2),
          more: evs.length > 2 ? `+ ${evs.length - 2}` : '',
          label: `${i + 1} ${MONTHS[Number(month.slice(5)) - 1]}, ${evs.length ? plural(evs.length, 'élément', 'éléments') : 'rien de prévu'}`,
          bg: 'var(--soft2)',
          ring: selected ? 'inset 0 0 0 2px var(--ink)' : 'none',
          numBg: date === today ? 'var(--ink)' : 'transparent',
          numFg: date === today ? 'var(--onink)' : 'var(--ink)',
          pick: () => show({ month, picked: date }),
        };
      }),
    ],
    pickedTitle: longDay(picked),
    pickedEvents,
    pickedEmpty: !pickedEvents.length,
    evName,
    evTime,
    evType,
    setEvName: read(setEvName),
    setEvTime: read(setEvTime),
    setEvType: read(setEvType),
    addEvent: submit(() => {
      if (!evName.trim()) return;
      change((d) => saveItem(d, 'events', null, { name: evName, date: picked, time: evTime, type: evType, note: '' }, today));
      setEvName('');
    }),
  };

  return (
    <main class="cards">
      <section aria-label="Mois" style="flex: 999 1 600px; min-width: 0; box-sizing: border-box; background: var(--card); border-radius: 24px; padding: 16px; overflow-x: auto">
        <div style="min-width: 600px">
          <div style="display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 6px; padding: 4px 0 10px; color: var(--mut); font-size: 14px">
            <span style="padding-left: 12px">Lun</span>
            <span style="padding-left: 12px">Mar</span>
            <span style="padding-left: 12px">Mer</span>
            <span style="padding-left: 12px">Jeu</span>
            <span style="padding-left: 12px">Ven</span>
            <span style="padding-left: 12px">Sam</span>
            <span style="padding-left: 12px">Dim</span>
          </div>
          <div style="display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 6px">
            {ui.days.map((d, i) => (
              <button
                type="button"
                key={i}
                class="tile"
                onClick={d.pick}
                aria-label={d.label}
                aria-pressed={d.selected}
                disabled={d.blank}
                style={`visibility: ${d.vis}; height: 118px; min-width: 0; border: 0; border-radius: 16px; background: ${d.bg}; box-shadow: ${d.ring}; padding: 8px; display: flex; flex-direction: column; align-items: stretch; gap: 4px; text-align: left`}
              >
                <span
                  style={`align-self: flex-start; min-width: 28px; height: 28px; box-sizing: border-box; border-radius: 14px; padding: 0 5px; line-height: 28px; text-align: center; font-weight: 600; font-size: 15px; background: ${d.numBg}; color: ${d.numFg}`}
                >
                  {d.n}
                </span>
                {d.evs.map((e, i) => (
                  <span key={i} style={`display: block; background: ${e.color}; border-radius: 7px; padding: 3px 7px; font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis`}>
                    {e.name}
                  </span>
                ))}
                {d.more && <span style="font-size: 12px; font-weight: 500; line-height: 1.2; padding-left: 7px">{d.more}</span>}
              </button>
            ))}
          </div>
        </div>
      </section>
      <section class="card" style="flex: 1 1 340px; gap: 16px">
        <h2 style="margin: 0; font-weight: 600; font-size: 20px; letter-spacing: -0.015em; font-size: 28px; letter-spacing: -0.03em">{ui.pickedTitle}</h2>
        <div style="display: flex; flex-direction: column; gap: 6px">
          {ui.pickedEvents.map((e, i) => (
            <div key={i} style={`display: flex; align-items: center; gap: 12px; background: ${e.color}; border-radius: 16px; padding: 6px 6px 6px 16px`}>
              <span style="font-weight: 600; width: 62px">{e.when}</span>
              <span style="flex: 1; min-width: 0">{e.name}</span>
              {e.edit && <Pencil of={{ edit: e.edit, editLabel: e.editLabel }} />}
              {e.skip && (
                <button
                  type="button"
                  onClick={e.skip}
                  aria-label={e.skipLabel}
                  style="min-height: 44px; border: 0; background: transparent; border-radius: 14px; padding: 0 10px; font-size: 14px; text-decoration: underline"
                >
                  Reporter
                </button>
              )}
            </div>
          ))}
          {ui.pickedEmpty && <p class="muted flat">Rien de prévu. Ajoute un rendez-vous ci-dessous ou garde ta journée libre.</p>}
        </div>
        <form onSubmit={ui.addEvent} style="display: flex; flex-direction: column; gap: 12px; margin-top: auto">
          <label class="label">
            Rendez-vous
            <input
              placeholder="Ex. coiffeur"
              value={ui.evName}
              onInput={ui.setEvName}
              style="min-height: 48px; box-sizing: border-box; border: 0; border-radius: 14px; background: var(--soft); padding: 0 16px; font-size: 16px; font-weight: 400; color: var(--ink)"
            />
          </label>
          <div class="row">
            <label class="label grow">
              Heure
              <input class="field" type="time" value={ui.evTime} onInput={ui.setEvTime} />
            </label>
            <label class="label grow">
              Type
              <select class="field" value={ui.evType} onChange={ui.setEvType}>
                <option value="perso">Perso</option>
                <option value="travail">Cours</option>
                <option value="sante">Santé</option>
                <option value="proches">Proches</option>
              </select>
            </label>
          </div>
          <button class="button strong" type="submit">
            Ajouter au calendrier
          </button>
        </form>
      </section>
    </main>
  );
};
