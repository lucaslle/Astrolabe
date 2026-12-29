import { useState } from 'preact/hooks';
import type { Data } from '../data/model';
import { addDays, type Day, WEEKDAYS, weekdayOf } from '../logic/days';
import { draftOf, saveItem } from '../logic/edit';
import { hours } from '../logic/format';
import { toggleStep } from '../logic/points';
import type { App } from '../state';
import { THEMES } from '../theme';
import { read, submit } from '../ui/events';
import { Pencil } from '../ui/Icons';

const FIRST_NIGHT = 8;
const MAX_NIGHT = 10;

const setHealth = (data: Data, date: Day, patch: Partial<Data['health'][string]>): Data => ({
  ...data,
  health: { ...data.health, [date]: { ...data.health[date], ...patch } as Data['health'][string] },
});
const shortDay = (date: Day) => WEEKDAYS[weekdayOf(date)].slice(0, 3).replace(/^./, (c) => c.toUpperCase());

/** Adds steps the same way as the edit window. */
const addSteps = (data: Data, goalId: number, names: string[], today: Day) => {
  const draft = draftOf(data, 'goals', goalId, today);
  const steps = Array.isArray(draft.steps) ? draft.steps : [];
  return saveItem(data, 'goals', goalId, { ...draft, steps: [...steps, ...names.map((text) => ({ id: null, text, date: '' }))] }, today);
};

export const Health = ({ app }: { app: App }) => {
  const { data, today, change, edit } = app;
  const [night, setNight] = useState(6);
  const [stepDrafts, setStepDrafts] = useState<Record<number, string>>({});
  const [goalName, setGoalName] = useState('');
  const [goalSteps, setGoalSteps] = useState('');
  const look = THEMES[data.settings.theme];

  const nights = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const nightDay = nights[night];
  const slept = nights.map((date) => data.health[date]?.sleep).filter((h) => h !== undefined);
  const average = slept.length ? Math.round((slept.reduce((a, b) => a + b, 0) / slept.length) * 60) / 60 : null;
  const sleep = (by: number) => () =>
    change((d) => {
      const now = d.health[nightDay]?.sleep;
      return setHealth(d, nightDay, { sleep: now === undefined ? FIRST_NIGHT : Math.max(0, Math.min(MAX_NIGHT, now + by)) });
    });
  const water = data.health[today]?.water ?? 0;
  const monday = addDays(today, -((weekdayOf(today) + 6) % 7));
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const sportN = week.filter((date) => data.health[date]?.sport).length;

  const ui = {
    sleepAvg: average === null ? '–' : hours(average),
    sleepText: slept.length === 7 ? 'en moyenne sur 7 nuits' : slept.length ? `en moyenne, ${slept.length} sur 7 nuits notées` : 'aucune nuit notée',
    nightLabel: night === 6 ? 'Cette nuit' : `Nuit de ${WEEKDAYS[weekdayOf(nightDay)]}`,
    sleepLess: sleep(-0.5),
    sleepMore: sleep(0.5),
    nights: nights.map((date, i) => {
      const h = data.health[date]?.sleep;
      const text = h === undefined ? '–' : hours(h);
      return {
        text,
        h: `${(h ?? 0) * 16}px`,
        day: shortDay(date),
        on: i === night,
        label: `${shortDay(date)}, ${h === undefined ? 'non notée' : text}`,
        pick: () => setNight(i),
        color: i === night ? look.acc2 : look.bar,
      };
    }),
    waterN: water,
    waterText: water > 1 ? 'verres sur 8' : 'verre sur 8',
    glasses: Array.from({ length: 8 }, (_, i) => ({
      on: i < water,
      h: i < water ? '78%' : '0%',
      label: `Verre ${i + 1}`,
      set: () => change((d) => setHealth(d, today, { water: water === i + 1 ? i : i + 1 })),
    })),
    sportN,
    sportText: `${sportN > 1 ? 'séances' : 'séance'} cette semaine`,
    sport: week.map((date) => {
      const on = Boolean(data.health[date]?.sport);
      return {
        on,
        day: shortDay(date),
        label: `Séance ${WEEKDAYS[weekdayOf(date)]}`,
        bg: on ? 'var(--ink)' : 'var(--soft)',
        fg: on ? 'var(--onink)' : 'var(--ink)',
        later: date > today,
        toggle: () => change((d) => setHealth(d, date, { sport: !on })),
      };
    }),
    goals: data.goals.map((g) => {
      const done = g.steps.filter((s) => s.doneOn).length;
      return {
        name: g.name,
        color: g.color,
        count: g.steps.length ? `${done} sur ${g.steps.length}` : 'À découper',
        edit: () => edit('goals', g.id),
        editLabel: `Modifier ${g.name}`,
        bars: g.steps.map((_, i) => ({ bg: i < done ? 'var(--ink)' : 'var(--faint)' })),
        steps: g.steps.map((s) => ({ name: s.name, done: s.doneOn !== null, toggle: () => change((d) => toggleStep(d, g.id, s.id, today)) })),
        stepLabel: `Nouvelle étape pour ${g.name}`,
        draft: stepDrafts[g.id] ?? '',
        setDraft: read((v) => setStepDrafts((all) => ({ ...all, [g.id]: v }))),
        addStep: submit(() => {
          const name = stepDrafts[g.id]?.trim();
          if (!name) return;
          change((d) => addSteps(d, g.id, [name], today));
          setStepDrafts((all) => ({ ...all, [g.id]: '' }));
        }),
      };
    }),
    goalName,
    goalSteps,
    setGoalName: read(setGoalName),
    setGoalSteps: read(setGoalSteps),
    addGoal: submit(() => {
      if (!goalName.trim()) return;
      change((d) => saveItem(d, 'goals', null, { ...draftOf(d, 'goals', null, today), name: goalName, steps: goalSteps.split('\n').map((text) => ({ id: null, text, date: '' })) }, today));
      setGoalName('');
      setGoalSteps('');
    }),
  };

  return (
    <main class="cards">
      <section class="card on-dark" style="flex: 2 1 460px; background: var(--deep); color: #FFFFFF; gap: 20px">
        <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 12px">
          <div>
            <h2 class="title">Sommeil</h2>
            <div style="font-weight: 600; font-size: 44px; line-height: 1.1; letter-spacing: -0.04em">{ui.sleepAvg}</div>
            <span style="color: var(--ondeep)">{ui.sleepText}</span>
          </div>
          <div style="display: flex; align-items: center; gap: 6px">
            <span style="padding-right: 6px">{ui.nightLabel}</span>
            <button
              type="button"
              onClick={ui.sleepLess}
              aria-label="Retirer une demi-heure"
              style="width: 44px; height: 44px; border: 0; border-radius: 14px; background: var(--deep2); color: #FFFFFF; font-size: 20px"
            >
              −
            </button>
            <button
              type="button"
              onClick={ui.sleepMore}
              aria-label="Ajouter une demi-heure"
              style="width: 44px; height: 44px; border: 0; border-radius: 14px; background: var(--deep2); color: #FFFFFF; font-size: 20px"
            >
              +
            </button>
          </div>
        </div>
        <div style="display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 8px; align-items: end; height: 220px">
          {ui.nights.map((n, i) => (
            <button
              type="button"
              key={i}
              onClick={n.pick}
              aria-pressed={n.on}
              aria-label={n.label}
              style="border: 0; background: transparent; color: #FFFFFF; padding: 0; border-radius: 12px; display: flex; flex-direction: column; align-items: center; gap: 6px"
            >
              <span style="font-weight: 500; font-size: 14px">{n.text}</span>
              <span class="mv" style={`display: block; width: 100%; height: ${n.h}; border-radius: 12px; background: ${n.color}`}></span>
              <span style="font-size: 14px; color: var(--ondeep)">{n.day}</span>
            </button>
          ))}
        </div>
      </section>
      <section class="card" style="flex: 1 1 280px; gap: 20px">
        <div>
          <h2 class="title">Eau</h2>
          <div style="font-weight: 600; font-size: 44px; line-height: 1.1; letter-spacing: -0.04em">{ui.waterN}</div>
          <span class="muted">{ui.waterText}</span>
        </div>
        <div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; margin-top: auto">
          {ui.glasses.map((g, i) => (
            <button
              type="button"
              key={i}
              onClick={g.set}
              aria-label={g.label}
              aria-pressed={g.on}
              style="height: 106px; border: 0; border-radius: 16px; background: var(--track); padding: 0; overflow: hidden; display: flex; align-items: flex-end"
            >
              <span class="mv" style={`display: block; width: 100%; height: ${g.h}; background: #4C7DF0`}></span>
            </button>
          ))}
        </div>
      </section>
      <section class="card" style="flex: 1 1 240px; gap: 20px">
        <div>
          <h2 class="title">Sport</h2>
          <div style="font-weight: 600; font-size: 44px; line-height: 1.1; letter-spacing: -0.04em">{ui.sportN}</div>
          <span class="muted">{ui.sportText}</span>
        </div>
        <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; margin-top: auto">
          {ui.sport.map((s, i) => (
            <button
              type="button"
              key={i}
              onClick={s.toggle}
              disabled={s.later}
              aria-label={s.label}
              aria-pressed={s.on}
              style={`height: 50px; border: 0; border-radius: 14px; background: ${s.bg}; color: ${s.fg}; font-weight: 500; padding: 0`}
            >
              {s.day}
            </button>
          ))}
        </div>
      </section>
      {ui.goals.map((g, i) => (
        <section key={i} class="card" style={`flex: 1 1 320px; background: ${g.color}; gap: 12px`}>
          <div class="between">
            <h2 style="margin: 0; font-weight: 600; font-size: 20px; letter-spacing: -0.015em; font-size: 24px; letter-spacing: -0.03em">{g.name}</h2>
            <span style="display: flex; align-items: center; gap: 2px; white-space: nowrap; font-weight: 500">
              {g.count}
              <Pencil of={g} margin="-10px -14px -10px 0" />
            </span>
          </div>
          <div aria-hidden="true" style="display: flex; gap: 4px">
            {g.bars.map((b, i) => (
              <span key={i} style={`flex: 1; height: 6px; border-radius: 3px; background: ${b.bg}`}></span>
            ))}
          </div>
          <div style="display: flex; flex-direction: column">
            {g.steps.map((s, i) => (
              <label key={i} style="display: flex; align-items: center; gap: 14px; min-height: 48px; cursor: pointer">
                <input type="checkbox" checked={s.done} onChange={s.toggle} />
                <span>{s.name}</span>
              </label>
            ))}
          </div>
          <form onSubmit={g.addStep} style="display: flex; gap: 6px; margin-top: auto">
            <input
              aria-label={g.stepLabel}
              placeholder="Nouvelle étape"
              value={g.draft}
              onInput={g.setDraft}
              style="flex: 1; min-width: 0; min-height: 44px; box-sizing: border-box; border: 0; border-radius: 14px; background: var(--card); padding: 0 14px"
            />
            <button type="submit" style="min-height: 44px; border: 0; border-radius: 14px; background: var(--ink); color: var(--onink); padding: 0 16px; font-weight: 600">
              Ajouter
            </button>
          </form>
        </section>
      ))}
      <form class="card" onSubmit={ui.addGoal} style="flex: 1 1 100%; gap: 14px">
        <h2 class="title">Nouvel objectif</h2>
        <div class="cards">
          <label style="flex: 1 1 280px; min-width: 0; display: flex; flex-direction: column; gap: 6px; font-weight: 500; font-size: 14px; color: var(--mut)">
            Ce que tu veux atteindre
            <input
              placeholder="Ex. valider mon semestre"
              value={ui.goalName}
              onInput={ui.setGoalName}
              style="min-height: 48px; padding: 0 16px; width: 100%; box-sizing: border-box; border: 0; border-radius: 14px; background: var(--soft); color: var(--ink); font-size: 16px; font-weight: 400"
            />
          </label>
          <label style="flex: 2 1 380px; min-width: 0; display: flex; flex-direction: column; gap: 6px; font-weight: 500; font-size: 14px; color: var(--mut)">
            Les étapes, une par ligne
            <textarea
              rows={3}
              placeholder="Tu peux aussi les ajouter plus tard"
              value={ui.goalSteps}
              onInput={ui.setGoalSteps}
              style="padding: 12px 16px; font-family: inherit; line-height: 1.5; resize: vertical; width: 100%; box-sizing: border-box; border: 0; border-radius: 14px; background: var(--soft); color: var(--ink); font-size: 16px; font-weight: 400"
            ></textarea>
          </label>
          <button type="submit" style="align-self: flex-end; min-height: 48px; border: 0; border-radius: 14px; background: var(--ink); color: var(--onink); padding: 0 24px; font-weight: 600">
            Créer l'objectif
          </button>
        </div>
      </form>
    </main>
  );
};
