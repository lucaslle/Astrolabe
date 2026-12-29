import type { Data } from '../data/model';
import { potTotal } from '../logic/budget';
import { freePlace } from '../logic/capture';
import { type Day, daysBetween, dayText, monthOf } from '../logic/days';
import { euro, plural } from '../logic/format';
import { linkedNotes, matches, type Note, removeNote, unlink } from '../logic/notes';
import { plain } from '../logic/text';
import type { App } from '../state';
import { NOTE_KINDS } from '../theme';
import { read } from '../ui/events';

const FILTERS = ['Tout', ...Object.keys(NOTE_KINDS)];
const whenText = (e: { date: Day; time: string }) => dayText(e.date) + (e.time ? ` à ${e.time}` : '');

/** Everything outside the notes that holds the searched words. */
const searchElsewhere = ({ data, show }: App, query: string) => {
  const has = (text: string) => plain(text).includes(query);
  const seeDay = (date: Day) => () => show({ screen: 'calendrier', month: monthOf(date), picked: date });
  const examName = (x: Data['exams'][number]) => `Partiel, ${data.subjects.find((s) => s.id === x.subject)?.name}`;
  const catName = (id: number | null) => data.cats.find((c) => c.id === id)?.name ?? '';
  return [
    ...data.events.filter((e) => has(e.name)).map((e) => ({ title: e.name, sub: whenText(e), kind: 'Calendrier', open: seeDay(e.date) })),
    ...data.exams.filter((x) => has(examName(x))).map((x) => ({ title: examName(x), sub: dayText(x.date), kind: 'Études', open: () => show({ screen: 'etudes' }) })),
    ...data.tasks.filter((t) => has(t.name)).map((t) => ({ title: t.name, sub: t.doneOn ? `Fait le ${dayText(t.doneOn)}` : 'À faire', kind: 'Tâche', open: () => show({ screen: 'jour' }) })),
    ...data.expenses
      .filter((x) => has(`${x.name} ${catName(x.cat)}`))
      .map((x) => ({ title: x.name, sub: `${euro(x.amount)}, ${dayText(x.date)}`, kind: 'Dépense', open: () => show({ screen: 'budget', budgetMonth: monthOf(x.date) }) })),
    ...data.goals.filter((g) => has(`${g.name} ${g.steps.map((s) => s.name).join(' ')}`)).map((g) => ({ title: g.name, sub: 'Objectif', kind: 'Objectif', open: () => show({ screen: 'sante' }) })),
  ].map((x) => ({ ...x, on: false, bg: 'transparent', dot: 'var(--ink)' }));
};

/** What the note is about elsewhere in the app. */
const refsOf = ({ data, today, show }: App, note: Note) => {
  const { about } = note;
  return [
    ...data.pots
      .filter((p) => about?.list === 'pots' && p.id === about.id)
      .map((p) => ({ title: `${euro(potTotal(p))} de côté`, sub: `Budget, objectif ${euro(p.goal)}`, go: () => show({ screen: 'budget' }) })),
    ...data.exams
      .filter((x) => about?.list === 'subjects' && x.subject === about.id && x.date >= today)
      .map((x) => ({ title: `Partiel, ${data.subjects.find((s) => s.id === x.subject)?.name}`, sub: `${dayText(x.date)}, J-${daysBetween(today, x.date)}`, go: () => show({ screen: 'etudes' }) })),
    ...data.goals
      .filter((g) => about?.list === 'goals' && g.id === about.id)
      .map((g) => ({ title: `${g.steps.filter((s) => s.doneOn).length} sur ${plural(g.steps.length, 'étape', 'étapes')}`, sub: g.name, go: () => show({ screen: 'sante' }) })),
    ...data.events.filter((e) => e.note === note.id).map((e) => ({ title: e.name, sub: whenText(e), go: () => show({ screen: 'calendrier', month: monthOf(e.date), picked: e.date }) })),
  ];
};

export const Memory = ({ app }: { app: App }) => {
  const { data, view, show, change, changeWithUndo } = app;
  const query = plain(view.query.trim());
  const open = data.notes.find((n) => n.id === view.openNote);
  const patch = (edit: (note: Note) => Partial<Note>) => change((d) => ({ ...d, notes: d.notes.map((n) => (n.id === view.openNote ? { ...n, ...edit(n) } : n)) }));
  const linked = open ? linkedNotes(data.notes, open) : [];
  const refs = open ? refsOf(app, open) : [];
  const results = [
    ...data.notes
      .filter((n) => matches(n, view))
      .reverse()
      .map((n) => ({
        title: n.title || 'Sans titre',
        sub: n.body.split('\n')[0] || 'Note vide',
        kind: n.kind as string,
        dot: NOTE_KINDS[n.kind].star,
        on: n.id === open?.id,
        bg: n.id === open?.id ? NOTE_KINDS[n.kind].tint : 'transparent',
        open: () => show({ openNote: n.id }),
      })),
    ...(query && view.filter === 'Tout' ? searchElsewhere(app, query) : []),
  ];

  const ui = {
    listTitle: query ? plural(results.length, 'résultat', 'résultats') : plural(results.length, 'note', 'notes'),
    results,
    noResult: !results.length,
    noNote: !open,
    emptyText: data.notes.length ? 'Rien trouvé. Essaie un autre mot ou un autre filtre.' : 'Ta mémoire est vide. Note une première idée dans la barre au-dessus.',
    filters: FILTERS.map((label) => ({
      label,
      on: view.filter === label,
      bg: view.filter === label ? 'var(--ink)' : 'var(--soft)',
      fg: view.filter === label ? 'var(--onink)' : 'var(--ink)',
      pick: () => show({ filter: label }),
    })),
    newNote: () => {
      show({ openNote: data.nextId, filter: 'Tout', query: '' });
      change((d) => ({ ...d, nextId: d.nextId + 1, notes: [...d.notes, { id: d.nextId, title: '', body: '', kind: 'Idées', ...freePlace(d.notes), links: [], about: null }] }));
    },
    note: open && {
      title: open.title,
      body: open.body,
      kind: open.kind,
      tint: NOTE_KINDS[open.kind].tint,
      refs,
      hasRefs: refs.length > 0,
      setTitle: read((title) => patch(() => ({ title }))),
      setBody: read((body) => patch(() => ({ body }))),
      setKind: read((kind) => patch(() => ({ kind: kind as Note['kind'] }))),
      link: read((id) => {
        if (id) patch((n) => ({ links: [...n.links, Number(id)] }));
      }),
      links: linked.map((n) => ({
        title: n.title || 'Sans titre',
        tint: NOTE_KINDS[n.kind].tint,
        open: () => show({ openNote: n.id }),
        cutLabel: `Délier ${n.title || 'Sans titre'}`,
        cut: () => change((d) => ({ ...d, notes: unlink(d.notes, open.id, n.id) })),
      })),
      others: data.notes.filter((n) => n.id !== open.id && !linked.includes(n)).map((n) => ({ id: n.id, title: n.title || 'Sans titre' })),
      remove: () => {
        changeWithUndo((d) => removeNote(d, open.id), 'Note supprimée.');
        show({ openNote: null });
      },
    },
  };

  return (
    <main class="cards">
      <section class="card" style="flex: 1 1 440px; gap: 14px">
        <div class="between wrap">
          <h2 class="title">{ui.listTitle}</h2>
          <button
            type="button"
            onClick={ui.newNote}
            style="min-height: 44px; border: 0; border-radius: 14px; background: var(--ink); color: var(--onink); padding: 0 16px; font-weight: 600; font-size: 15px"
          >
            Nouvelle note
          </button>
        </div>
        <div role="group" aria-label="Filtrer" style="display: flex; flex-wrap: wrap; gap: 4px">
          {ui.filters.map((f, i) => (
            <button
              type="button"
              key={i}
              onClick={f.pick}
              aria-pressed={f.on}
              style={`min-height: 44px; border: 0; border-radius: 14px; background: ${f.bg}; color: ${f.fg}; padding: 0 12px; font-weight: 500; font-size: 15px`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div style="display: flex; flex-direction: column; gap: 2px; max-height: 456px; overflow-y: auto">
          {ui.results.map((n, i) => (
            <button
              type="button"
              key={i}
              class="tile"
              onClick={n.open}
              aria-pressed={n.on}
              style={`flex: none; text-align: left; border: 0; border-radius: 14px; background: ${n.bg}; padding: 10px 12px; min-height: 64px; display: flex; align-items: center; gap: 14px`}
            >
              <span aria-hidden="true" style={`flex: none; width: 12px; height: 12px; border-radius: 50%; background: ${n.dot}`}></span>
              <span style="flex: 1; min-width: 0">
                <span style="display: block; font-weight: 600">{n.title}</span>
                <span style="display: block; font-size: 14px; color: var(--mut); white-space: nowrap; overflow: hidden; text-overflow: ellipsis">{n.sub}</span>
              </span>
              <span class="small muted">{n.kind}</span>
            </button>
          ))}
          {ui.noResult && <p style="margin: 8px 0; color: var(--mut)">{ui.emptyText}</p>}
        </div>
      </section>
      <section class="card" style="flex: 999 1 560px; gap: 16px">
        {ui.note && (
          <>
            <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px">
              <label style="display: flex; align-items: center; gap: 10px; color: var(--mut); font-size: 15px">
                Rangée dans
                <select
                  value={ui.note.kind}
                  onChange={ui.note.setKind}
                  style={`min-height: 44px; border: 0; border-radius: 14px; background: ${ui.note.tint}; color: var(--ink); padding: 0 12px; font-weight: 500`}
                >
                  <option value="Projets">Projets</option>
                  <option value="Idées">Idées</option>
                  <option value="Personnes">Personnes</option>
                  <option value="Savoirs">Savoirs</option>
                </select>
              </label>
              <button type="button" onClick={ui.note.remove} style="min-height: 44px; border: 0; background: transparent; border-radius: 14px; padding: 0 12px; font-weight: 500; color: var(--bad)">
                Supprimer
              </button>
            </div>
            <input
              aria-label="Titre de la note"
              placeholder="Titre"
              value={ui.note.title}
              onInput={ui.note.setTitle}
              style="width: 100%; box-sizing: border-box; border: 0; border-radius: 12px; background: transparent; padding: 0; font-size: 40px; font-weight: 600; letter-spacing: -0.04em; line-height: 1.15"
            />
            <textarea
              aria-label="Contenu de la note"
              placeholder="Écris ce que tu veux garder"
              value={ui.note.body}
              onInput={ui.note.setBody}
              rows={5}
              style="width: 100%; box-sizing: border-box; border: 0; border-radius: 16px; background: var(--soft); padding: 16px 18px; font-family: inherit; font-size: 17px; line-height: 1.55; color: inherit; resize: vertical"
            ></textarea>
            <div style="display: flex; flex-direction: column; gap: 8px">
              <h3 style="margin: 0; font-size: 16px; font-weight: 600">Notes reliées</h3>
              <div class="row tight wrap">
                {ui.note.links.map((k, i) => (
                  <span key={i} style={`display: flex; align-items: center; background: ${k.tint}; border-radius: 14px`}>
                    <button type="button" onClick={k.open} style="min-height: 44px; border: 0; background: transparent; border-radius: 14px; padding: 0 4px 0 16px; font-weight: 500">
                      {k.title}
                    </button>
                    <button
                      type="button"
                      onClick={k.cut}
                      aria-label={k.cutLabel}
                      style="width: 44px; height: 44px; border: 0; background: transparent; border-radius: 14px; display: grid; place-items: center"
                    >
                      <svg width="11" height="11" viewBox="0 0 14 14" stroke="var(--ink)" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                        <path d="M2 2l10 10M12 2L2 12" />
                      </svg>
                    </button>
                  </span>
                ))}
                <select
                  aria-label="Relier à une autre note"
                  value=""
                  onChange={ui.note.link}
                  style="min-height: 44px; max-width: 220px; border: 0; border-radius: 14px; background: var(--soft); padding: 0 12px; font-weight: 500"
                >
                  <option value="">Relier à…</option>
                  {ui.note.others.map((o, i) => (
                    <option key={i} value={o.id}>
                      {o.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {ui.note.hasRefs && (
              <div style="display: flex; flex-direction: column; gap: 8px">
                <h3 style="margin: 0; font-size: 16px; font-weight: 600">Dans ton quotidien</h3>
                <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 6px">
                  {ui.note.refs.map((x, i) => (
                    <button
                      type="button"
                      key={i}
                      onClick={x.go}
                      style="text-align: left; border: 0; border-radius: 16px; background: var(--black); color: #FFFFFF; padding: 12px 16px; min-height: 60px"
                    >
                      <span style="display: block; font-weight: 600">{x.title}</span>
                      <span style="display: block; font-size: 14px; color: #B9BECC">{x.sub}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
        {ui.noNote && <p style="margin: auto; color: var(--mut)">Choisis une étoile ou une note pour l'ouvrir.</p>}
      </section>
    </main>
  );
};
