import { useState } from 'preact/hooks';
import { addDays } from '../logic/days';
import { saveItem } from '../logic/edit';
import { plural } from '../logic/format';
import { postponeChapter, toggleChapter, toggleHabit, toggleTask } from '../logic/points';
import { levelOf, streakOf, tasksOn } from '../logic/progress';
import type { Plan } from '../logic/revision';
import type { App } from '../state';
import { EVENT_COLORS, PASTELS, STAR, THEMES } from '../theme';
import { read, submit } from '../ui/events';
import { Pencil } from '../ui/Icons';

export const Today = ({ app, plan }: { app: App; plan: Plan }) => {
  const { data, today, show, change, edit } = app;
  const [habitDraft, setHabitDraft] = useState('');
  const [taskDraft, setTaskDraft] = useState('');
  const tasks = tasksOn(data, today);
  const sessions = plan.sessions.filter((s) => s.date === today);
  const level = levelOf(data);
  const events = data.events.filter((e) => e.date === today).sort((a, b) => a.time.localeCompare(b.time));
  const subjectOf = (examId: number) => data.subjects.find((s) => s.id === data.exams.find((x) => x.id === examId)?.subject);
  const look = (done: boolean) => ({ done, deco: done ? 'line-through' : 'none', fg: done ? 'var(--mut)' : 'var(--ink)' });
  const doneCount = tasks.filter((t) => t.doneOn).length + sessions.filter((s) => s.done).length;

  const ui = {
    habitCount: `${data.habits.filter((h) => h.days.includes(today)).length} sur ${data.habits.length}`,
    noHabit: !data.habits.length,
    habits: data.habits.map((h) => {
      const done = h.days.includes(today);
      const streak = streakOf(h.days, today);
      return {
        name: h.name,
        icon: h.icon,
        done,
        bg: done ? h.color : 'var(--soft)',
        checkBd: done ? 'var(--ink)' : 'var(--line)',
        checkBg: done ? 'var(--ink)' : 'transparent',
        checkOp: done ? 1 : 0,
        streakText: streak ? plural(streak, 'jour de suite', 'jours de suite') : 'À commencer',
        week: Array.from({ length: 7 }, (_, i) => ({ bg: h.days.includes(addDays(today, i - 6)) ? 'var(--ink)' : 'var(--faint)' })),
        toggle: () => change((d) => toggleHabit(d, h.id, today)),
        edit: () => edit('habits', h.id),
        editLabel: `Modifier ${h.name}`,
      };
    }),
    habitDraft,
    setHabitDraft: read(setHabitDraft),
    addHabit: submit(() => {
      if (!habitDraft.trim()) return;
      change((d) => saveItem(d, 'habits', null, { name: habitDraft, icon: STAR, color: PASTELS[d.habits.length % PASTELS.length] }, today));
      setHabitDraft('');
    }),
    taskCount: `${doneCount} sur ${tasks.length + sessions.length}`,
    noTask: !tasks.length && !sessions.length,
    tasks: [
      ...sessions.map((s) => {
        const name = `Réviser ${subjectOf(s.exam)?.short}, chapitre ${s.chapter}`;
        return {
          ...look(s.done),
          name,
          study: !s.done,
          plain: false,
          toggle: () => change((d) => toggleChapter(d, s.exam, s.chapter, today)),
          remove: () => change((d) => postponeChapter(d, s.exam, s.chapter, today)),
          removeLabel: `Reporter : ${name}`,
          edit: () => {},
          editLabel: '',
        };
      }),
      ...tasks.map((t) => ({
        ...look(t.doneOn !== null),
        name: t.name,
        study: false,
        plain: true,
        toggle: () => change((d) => toggleTask(d, t.id, today)),
        remove: () => {},
        removeLabel: '',
        edit: () => edit('tasks', t.id),
        editLabel: `Modifier ${t.name}`,
      })),
    ],
    taskDraft,
    setTaskDraft: read(setTaskDraft),
    addTask: submit(() => {
      if (!taskDraft.trim()) return;
      change((d) => saveItem(d, 'tasks', null, { name: taskDraft }, today));
      setTaskDraft('');
    }),
    goCal: () => show({ screen: 'calendrier', month: null, picked: null }),
    todayEvents: [
      ...data.exams
        .filter((x) => x.date === today)
        .map((x) => ({
          color: subjectOf(x.id)?.color,
          when: 'Partiel',
          name: subjectOf(x.id)?.name,
          memo: '',
          noteLabel: '',
          openNote: () => {},
          edit: () => edit('exams', x.id),
          editLabel: 'Modifier le partiel',
        })),
      ...events.map((e) => {
        const note = data.notes.find((n) => n.id === e.note);
        return {
          color: EVENT_COLORS[e.type],
          when: e.time || 'Journée',
          name: e.name,
          memo: note?.body.split('\n')[0] || note?.title,
          noteLabel: `Ouvrir « ${note?.title || 'Sans titre'} »`,
          openNote: () => show({ screen: 'memoire', openNote: e.note }),
          edit: () => edit('events', e.id),
          editLabel: `Modifier ${e.name}`,
        };
      }),
    ],
    rank: level.rank,
    level: level.level,
    miles: level.points.toLocaleString('fr-FR'),
    acc: THEMES[data.settings.theme].acc,
    levelPct: `${level.next ? 100 - level.next.missing / 5 : 100}%`,
    nextText: level.next ? `Encore ${level.next.missing} milles pour devenir ${level.next.rank}` : 'Tu as atteint le plus haut grade',
  };
  const noToday = !ui.todayEvents.length;

  return (
    <main class="cards">
      <section class="card" style="flex: 999 1 560px; gap: 16px">
        <div class="between baseline">
          <h2 class="title">Habitudes</h2>
          <span class="muted">{ui.habitCount}</span>
        </div>
        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 8px">
          {ui.habits.map((h, i) => (
            <div key={i} style="position: relative">
              <button
                type="button"
                class="tile"
                onClick={h.toggle}
                aria-pressed={h.done}
                style={`width: 100%; height: 100%; box-sizing: border-box; text-align: left; border: 0; border-radius: 18px; background: ${h.bg}; padding: 16px; min-height: 148px; display: flex; flex-direction: column; justify-content: space-between; gap: 14px`}
              >
                <span style="display: flex; gap: 12px; align-items: center">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d={h.icon} />
                  </svg>
                  <span style={`width: 28px; height: 28px; border-radius: 50%; box-sizing: border-box; border: 2px solid ${h.checkBd}; background: ${h.checkBg}; display: grid; place-items: center`}>
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 14 14"
                      fill="none"
                      stroke="var(--onink)"
                      stroke-width="2.2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      aria-hidden="true"
                      style={`opacity: ${h.checkOp}`}
                    >
                      <path d="M2 7.500l3.200 3.200L12 3.800" />
                    </svg>
                  </span>
                </span>
                <span style="display: flex; flex-direction: column; gap: 2px">
                  <span style="font-weight: 600; font-size: 17px; letter-spacing: -0.01em; line-height: 1.25">{h.name}</span>
                  <span style="font-size: 14px; color: var(--mut2)">{h.streakText}</span>
                </span>
                <span aria-hidden="true" style="display: flex; gap: 4px">
                  {h.week.map((w, i) => (
                    <span key={i} style={`flex: 1; height: 4px; border-radius: 2px; background: ${w.bg}`}></span>
                  ))}
                </span>
              </button>
              <Pencil of={h} corner />
            </div>
          ))}
        </div>
        {ui.noHabit && <p class="muted flat">Aucune habitude. Commence par une seule, facile à tenir.</p>}
        <form onSubmit={ui.addHabit} style="display: flex; gap: 8px; margin-top: auto">
          <input class="field grow" aria-label="Nouvelle habitude" placeholder="Nouvelle habitude" value={ui.habitDraft} onInput={ui.setHabitDraft} />
          <button class="button strong" type="submit">
            Ajouter
          </button>
        </form>
      </section>
      <section class="card" style="flex: 1 1 380px; gap: 8px">
        <div class="between baseline">
          <h2 class="title">À faire</h2>
          <span class="muted">{ui.taskCount}</span>
        </div>
        <div style="display: flex; flex-direction: column">
          {ui.tasks.map((t, i) => (
            <div key={i} style="display: flex; align-items: center; gap: 4px">
              <label style="flex: 1; min-width: 0; display: flex; align-items: center; gap: 14px; min-height: 56px; cursor: pointer">
                <input type="checkbox" checked={t.done} onChange={t.toggle} />
                <span style={`text-decoration: ${t.deco}; color: ${t.fg}; font-weight: 500`}>{t.name}</span>
              </label>
              {t.study && (
                <button
                  type="button"
                  onClick={t.remove}
                  aria-label={t.removeLabel}
                  style="min-height: 44px; border: 0; background: transparent; border-radius: 12px; padding: 0 4px; font-size: 14px; text-decoration: underline"
                >
                  Reporter
                </button>
              )}
              {t.plain && <Pencil of={t} color="var(--mut)" />}
            </div>
          ))}
        </div>
        {ui.noTask && <p class="muted flat">Rien à faire pour le moment.</p>}
        <form onSubmit={ui.addTask} style="display: flex; gap: 8px; margin-top: auto">
          <input class="field grow" aria-label="Nouvelle tâche" placeholder="Nouvelle tâche" value={ui.taskDraft} onInput={ui.setTaskDraft} />
          <button class="button strong" type="submit">
            Ajouter
          </button>
        </form>
      </section>
      <section class="card" style="flex: 999 1 560px; gap: 16px">
        <div class="between">
          <h2 class="title">Au programme, et ce qu'il faut te rappeler</h2>
          <button type="button" onClick={ui.goCal} style="min-height: 44px; border: 0; border-radius: 14px; background: var(--soft); padding: 0 16px; font-weight: 500; font-size: 15px">
            Voir le calendrier
          </button>
        </div>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 8px">
          {ui.todayEvents.map((e, i) => (
            <div key={i} style={`position: relative; background: ${e.color}; border-radius: 18px; padding: 16px 16px 8px; display: flex; flex-direction: column; gap: 2px`}>
              <Pencil of={e} corner />
              <span style="font-weight: 600; font-size: 26px; letter-spacing: -0.03em; line-height: 1.15">{e.when}</span>
              <span style="font-weight: 500">{e.name}</span>
              {e.memo && (
                <>
                  <span style="margin-top: 10px; font-size: 15px">{e.memo}</span>
                  <button
                    type="button"
                    onClick={e.openNote}
                    style="align-self: flex-start; margin-top: auto; min-height: 44px; border: 0; background: transparent; border-radius: 10px; padding: 0; font-weight: 500; font-size: 15px; text-decoration: underline"
                  >
                    {e.noteLabel}
                  </button>
                </>
              )}
            </div>
          ))}
        </div>
        {noToday && <p class="muted flat">Rien de prévu aujourd'hui.</p>}
      </section>
      <section class="card on-dark" style="flex: 1 1 380px; background: var(--black); color: #FFFFFF; justify-content: space-between; gap: 16px">
        <div class="between baseline">
          <h2 class="title">{ui.rank}</h2>
          <span style="color: #B9BECC">Niveau {ui.level}</span>
        </div>
        <div style="display: flex; flex-direction: column; gap: 10px">
          <span style="font-size: 44px; font-weight: 600; letter-spacing: -0.04em; line-height: 1">{ui.miles}</span>
          <div style="height: 8px; border-radius: 4px; background: rgba(255,255,255,.18); overflow: hidden">
            <div class="mv" style={`height: 8px; border-radius: 4px; background: ${ui.acc}; width: ${ui.levelPct}`}></div>
          </div>
          <span style="color: #B9BECC">{ui.nextText}</span>
        </div>
      </section>
    </main>
  );
};
