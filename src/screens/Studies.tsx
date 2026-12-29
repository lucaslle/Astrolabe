import { useState } from 'preact/hooks';
import { addDays, daysBetween, dayText } from '../logic/days';
import { saveItem } from '../logic/edit';
import { longDay, mark, parseNumber, plural } from '../logic/format';
import { postponeChapter, toggleChapter } from '../logic/points';
import { generalAverage, subjectAverage } from '../logic/progress';
import type { Plan } from '../logic/revision';
import { type App, textOf } from '../state';
import { read, submit } from '../ui/events';
import { Pencil } from '../ui/Icons';

const gradesText = (grades: number[]) => {
  if (!grades.length) return 'Pas encore de note';
  const texts = grades.map(mark);
  return `Notes : ${[texts.slice(0, -1).join(' · '), texts.at(-1)].filter(Boolean).join(' et ')}`;
};

export const Studies = ({ app, plan }: { app: App; plan: Plan }) => {
  const { data, today, change, edit } = app;
  const [week, setWeek] = useState(0);
  const [gradeOf, setGradeOf] = useState('');
  const [grValue, setGrValue] = useState('');
  const [examOf, setExamOf] = useState('');
  const [exDate, setExDate] = useState('');
  const [exChapters, setExChapters] = useState('4');
  const [gradeError, setGradeError] = useState('');
  const [examError, setExamError] = useState('');

  const subjectOf = (examId: number) => data.subjects.find((s) => s.id === data.exams.find((x) => x.id === examId)?.subject);
  const chosen = (id: string) => data.subjects.find((s) => String(s.id) === id) ?? data.subjects[0];
  const coming = data.exams.filter((x) => x.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  const todo = plan.sessions.filter((s) => !s.done).length;
  const weekStart = addDays(today, week * 7);
  const weekEnd = addDays(weekStart, 6);

  const ui = {
    planText: !coming.length
      ? 'Ajoute un partiel pour créer ton plan.'
      : todo
        ? `${plural(todo, 'séance', 'séances')} à venir, réparties sur tes jours les moins chargés`
        : 'Tout est révisé, ou presque.',
    planWarn: plan.unplaced ? `${plural(plan.unplaced, 'chapitre ne rentre', 'chapitres ne rentrent')} plus avant le partiel. Allège une journée dans le calendrier ou commence par l'essentiel.` : '',
    weekBack: () => setWeek((w) => Math.max(0, w - 1)),
    weekNext: () => setWeek((w) => w + 1),
    weekText: `${weekStart.slice(0, 7) === weekEnd.slice(0, 7) ? dayText(weekStart).split(' ')[0] : dayText(weekStart)} au ${dayText(weekEnd)}`,
    planDays: Array.from({ length: 7 }, (_, i) => {
      const date = addDays(weekStart, i);
      const exams = data.exams.filter((x) => x.date === date).map((x) => ({ name: subjectOf(x.id)?.short }));
      const sessions = plan.sessions
        .filter((s) => s.date === date)
        .map((s) => {
          const subject = subjectOf(s.exam);
          return {
            ch: s.chapter,
            short: subject?.short,
            color: subject?.color,
            done: s.done,
            todo: !s.done,
            boxBg: s.done ? 'var(--ink)' : 'transparent',
            tick: s.done ? 1 : 0,
            toggle: () => change((d) => toggleChapter(d, s.exam, s.chapter, today)),
            skip: () => change((d) => postponeChapter(d, s.exam, s.chapter, date)),
            skipLabel: `Reporter ${subject?.short}, chapitre ${s.chapter}`,
          };
        });
      return { n: Number(date.slice(8)), day: longDay(date).slice(0, 3), sessions, exams, free: !sessions.length && !exams.length };
    }),
    exams: coming.map((x) => {
      const subject = subjectOf(x.id);
      const done = Object.keys(x.done).length;
      const days = daysBetween(today, x.date);
      return {
        name: subject?.name,
        when: longDay(x.date),
        left: days ? `J-${days}` : "Aujourd'hui",
        color: subject?.color.replace('--p', '--q'),
        pct: `${(done / x.chapters) * 100}%`,
        progress: `${plural(done, 'chapitre révisé', 'chapitres révisés')} sur ${x.chapters}`,
        edit: () => edit('exams', x.id),
        editLabel: `Modifier le partiel de ${subject?.name}`,
      };
    }),
    noExam: !coming.length,
    average: mark(generalAverage(data.subjects)),
    noSubject: !data.subjects.length,
    newSubject: () => edit('subjects'),
    subjects: data.subjects.map((s) => ({
      id: s.id,
      name: s.name,
      color: s.color,
      coef: s.coef.toLocaleString('fr-FR'),
      avg: mark(subjectAverage(s)),
      list: gradesText(s.grades),
      edit: () => edit('subjects', s.id),
      editLabel: `Modifier ${s.name}`,
    })),
    grSubject: chosen(gradeOf)?.id,
    grValue,
    setGrSubject: read(setGradeOf),
    setGrValue: read((v) => {
      setGrValue(v);
      setGradeError('');
    }),
    gradeError,
    addGrade: submit(() => {
      const grade = parseNumber(grValue);
      const subject = chosen(gradeOf);
      if (!subject) return setGradeError("Ajoute d'abord une matière.");
      if (!(grade >= 0 && grade <= 20)) return setGradeError('Indique une note entre 0 et 20.');
      change((d) => ({ ...d, subjects: d.subjects.map((s) => (s.id === subject.id ? { ...s, grades: [...s.grades, grade] } : s)) }));
      setGrValue('');
    }),
    exSubject: chosen(examOf)?.id,
    exDate,
    exChapters,
    minDate: addDays(today, 1),
    setExSubject: read(setExamOf),
    setExDate: read((v) => {
      setExDate(v);
      setExamError('');
    }),
    setExChapters: read((v) => {
      setExChapters(v);
      setExamError('');
    }),
    examError,
    addExam: submit(() => {
      try {
        const next = saveItem(data, 'exams', null, { subject: String(chosen(examOf)?.id ?? ''), date: exDate, chapters: exChapters, done: [] }, today);
        change(() => next);
        setExDate('');
      } catch (e) {
        setExamError(textOf(e));
      }
    }),
  };

  return (
    <main class="cards">
      <section class="card" style="flex: 999 1 620px; gap: 16px">
        <div class="between wrap">
          <div>
            <h2 class="title">Plan de révision</h2>
            <span class="muted">{ui.planText}</span>
          </div>
          <div style="display: flex; align-items: center; gap: 6px">
            <button
              type="button"
              onClick={ui.weekBack}
              aria-label="Sept jours avant"
              style="width: 44px; height: 44px; border: 0; border-radius: 14px; background: var(--soft); display: grid; place-items: center"
            >
              <svg width="9" height="15" viewBox="0 0 10 16" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M8 2L2 8l6 6" />
              </svg>
            </button>
            <span style="font-weight: 500; min-width: 170px; text-align: center">{ui.weekText}</span>
            <button
              type="button"
              onClick={ui.weekNext}
              aria-label="Sept jours après"
              style="width: 44px; height: 44px; border: 0; border-radius: 14px; background: var(--soft); display: grid; place-items: center"
            >
              <svg width="9" height="15" viewBox="0 0 10 16" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M2 2l6 6-6 6" />
              </svg>
            </button>
          </div>
        </div>
        <div style="overflow-x: auto">
          <div style="min-width: 760px; display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 6px">
            {ui.planDays.map((d, i) => (
              <div key={i} style="background: var(--soft2); border-radius: 18px; padding: 8px; min-height: 322px; box-sizing: border-box; display: flex; flex-direction: column; gap: 6px">
                <div style="padding: 4px 6px 2px; display: flex; align-items: baseline; gap: 6px">
                  <span style="font-weight: 600; font-size: 22px; letter-spacing: -0.03em">{d.n}</span>
                  <span class="small muted">{d.day}</span>
                </div>
                {d.exams.map((x, i) => (
                  <div key={i} style="background: var(--black); color: #FFFFFF; border-radius: 14px; padding: 12px 10px; font-size: 14px">
                    <span style="display: block; font-weight: 600">Partiel</span>
                    {x.name}
                  </div>
                ))}
                {d.sessions.map((x, i) => (
                  <div key={i} style={`background: ${x.color}; border-radius: 14px; overflow: hidden; display: flex; flex-direction: column`}>
                    <button
                      type="button"
                      onClick={x.toggle}
                      aria-pressed={x.done}
                      style="border: 0; background: transparent; text-align: left; padding: 10px 10px 4px; display: flex; flex-direction: column; gap: 8px; border-radius: 14px"
                    >
                      <span style={`width: 24px; height: 24px; border-radius: 8px; box-sizing: border-box; border: 2px solid var(--ink); background: ${x.boxBg}; display: grid; place-items: center`}>
                        <svg
                          width="12"
                          height="12"
                          viewBox="0 0 14 14"
                          fill="none"
                          stroke="var(--onink)"
                          stroke-width="2.4"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          aria-hidden="true"
                          style={`opacity: ${x.tick}`}
                        >
                          <path d="M2 7.500l3.200 3.200L12 3.800" />
                        </svg>
                      </span>
                      <span style="font-size: 14px; line-height: 1.3">
                        <span style="display: block; font-weight: 600">{x.short}</span>Chapitre {x.ch}
                      </span>
                    </button>
                    {x.todo && (
                      <button
                        type="button"
                        onClick={x.skip}
                        aria-label={x.skipLabel}
                        style="border: 0; background: transparent; min-height: 44px; padding: 0 10px; text-align: left; font-size: 14px; text-decoration: underline; border-radius: 14px"
                      >
                        Reporter
                      </button>
                    )}
                    {x.done && <span style="font-size: 14px; padding: 2px 10px 12px">Fait</span>}
                  </div>
                ))}
                {d.free && <span style="font-size: 14px; color: var(--mut); padding: 4px 6px">Libre</span>}
              </div>
            ))}
          </div>
        </div>
        {ui.planWarn && (
          <p class="warning" role="status">
            {ui.planWarn}
          </p>
        )}
      </section>
      <section class="card on-dark" style="flex: 1 1 340px; background: var(--deep); color: #FFFFFF; gap: 18px">
        <h2 class="title">Prochains partiels</h2>
        {ui.exams.map((x, i) => (
          <div key={i} style="display: flex; flex-direction: column; gap: 8px">
            <div style="display: flex; justify-content: space-between; align-items: flex-end; gap: 8px">
              <div style="min-width: 0">
                <span style="display: block; font-weight: 600; font-size: 17px">{x.name}</span>
                <span style="font-size: 14px; color: var(--ondeep)">{x.when}</span>
              </div>
              <div style="display: flex; align-items: center; gap: 2px">
                <span style="font-weight: 600; font-size: 36px; line-height: 1; letter-spacing: -0.05em; white-space: nowrap">{x.left}</span>
                <Pencil of={x} color="var(--ondeep)" margin="0 -12px 0 0" />
              </div>
            </div>
            <div style="height: 8px; border-radius: 4px; background: var(--deep2); overflow: hidden">
              <div class="mv" style={`height: 8px; border-radius: 4px; background: ${x.color}; width: ${x.pct}`}></div>
            </div>
            <span style="font-size: 14px; color: var(--ondeep)">{x.progress}</span>
          </div>
        ))}
        {ui.noExam && <p style="margin: 0; color: var(--ondeep)">Aucun partiel prévu. Ajoute le prochain ci-dessous.</p>}
      </section>
      <section class="card" style="flex: 999 1 620px; gap: 16px">
        <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 12px">
          <h2 class="title">Mes matières</h2>
          <button
            type="button"
            onClick={ui.newSubject}
            style="min-height: 44px; border: 0; border-radius: 14px; background: var(--soft); padding: 0 16px; font-weight: 500; font-size: 15px; margin-right: auto"
          >
            Nouvelle matière
          </button>
          <div style="display: flex; align-items: baseline; gap: 10px">
            <span class="muted">Moyenne générale</span>
            <span style="font-weight: 600; font-size: 44px; line-height: 1; letter-spacing: -0.045em">{ui.average}</span>
          </div>
        </div>
        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 8px">
          {ui.subjects.map((m, i) => (
            <div key={i} style={`position: relative; background: ${m.color}; border-radius: 18px; padding: 16px; display: flex; flex-direction: column; gap: 6px`}>
              <Pencil of={m} corner />
              <span style="font-weight: 600; padding-right: 32px">{m.name}</span>
              <span style="font-weight: 600; font-size: 34px; letter-spacing: -0.04em; line-height: 1.1">{m.avg}</span>
              <span style="font-size: 14px">Coefficient {m.coef}</span>
              <span style="font-size: 14px">{m.list}</span>
            </div>
          ))}
        </div>
        {ui.noSubject && <p class="muted flat">Ajoute ta première matière pour suivre tes notes et créer un plan de révision.</p>}
        <form onSubmit={ui.addGrade} style="display: flex; flex-wrap: wrap; gap: 8px; align-items: flex-end; margin-top: auto">
          <label style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; font-weight: 500; font-size: 14px; color: var(--mut); flex-basis: 180px">
            Matière
            <select class="field" value={ui.grSubject} onChange={ui.setGrSubject}>
              {ui.subjects.map((m, i) => (
                <option key={i} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>
          <label style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; font-weight: 500; font-size: 14px; color: var(--mut); flex-basis: 140px">
            Note sur 20
            <input class="field" inputMode="decimal" placeholder="Ex. 13,5" value={ui.grValue} onInput={ui.setGrValue} />
          </label>
          <button class="button strong" type="submit">
            Ajouter la note
          </button>
          {ui.gradeError && (
            <p class="warning" role="alert" style="flex: 1 1 100%">
              {ui.gradeError}
            </p>
          )}
        </form>
      </section>
      <form class="card" onSubmit={ui.addExam} style="flex: 1 1 340px; gap: 12px">
        <h2 class="title">Préparer un partiel</h2>
        <label style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; font-weight: 500; font-size: 14px; color: var(--mut); flex: none">
          Matière
          <select class="field" value={ui.exSubject} onChange={ui.setExSubject}>
            {ui.subjects.map((m, i) => (
              <option key={i} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </label>
        <div class="row">
          <label class="label grow">
            Date
            <input class="field" type="date" min={ui.minDate} value={ui.exDate} onInput={ui.setExDate} />
          </label>
          <label class="label grow">
            Chapitres
            <input class="field" type="number" min="1" max="30" value={ui.exChapters} onInput={ui.setExChapters} />
          </label>
        </div>
        {ui.examError && (
          <p class="warning" role="alert">
            {ui.examError}
          </p>
        )}
        <button type="submit" style="min-height: 48px; border: 0; border-radius: 14px; background: var(--ink); color: var(--onink); padding: 0 20px; font-weight: 600; margin-top: auto">
          Créer le plan
        </button>
      </form>
    </main>
  );
};
