import { useState } from 'preact/hooks';
import { type Draft, draftOf, type Field, fieldsOf, nameOf, removeItem, type Row, saveItem, SPECS } from '../logic/edit';
import { type App, type Editing, textOf } from '../state';
import { COLOR_NAMES, ICONS } from '../theme';
import { read, submit } from './events';
import { Cross } from './Icons';
import { Modal } from './Modal';

type InputProps = { field: Field; draft: Draft; today: string; set: (value: string | Row[]) => void };

const ROW_WORDS = { step: ['Étape', 'Ajouter une étape'], grade: ['Note', 'Ajouter une note'], move: ['Versement', 'Ajouter un versement'] };

const FieldInput = ({ field, draft, today, set }: InputProps) => {
  const value = String(draft[field.key]);
  switch (field.type) {
    case 'text': case 'number':
      return <label class="label">{field.label}<input class="field" inputMode={field.type === 'number' ? 'decimal' : undefined} value={value} onInput={read(set)} /></label>;
    case 'time': case 'date':
      return <label class="label">{field.label}<input class="field" type={field.type} value={value} onInput={read(set)} /></label>;
    case 'choice':
      return <label class="label">{field.label}<select class="field" value={value} onChange={read(set)}>{field.options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select></label>;
    case 'icon': case 'color': {
      const isIcon = field.type === 'icon';
      const options = field.type === 'color' ? field.colors.map((id) => ({ id, name: COLOR_NAMES[id] })) : ICONS.map(([name, id]) => ({ id, name }));
      return (
        <div class="label" role="group" aria-label={field.label}>{field.label}
          <div class="row tight wrap">{options.map(({ id, name }) => (
            <button key={id} type="button" class="swatch" aria-label={name} aria-pressed={value === id} onClick={() => set(id)} style={`background: ${isIcon ? 'var(--soft)' : id}`}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={isIcon ? id : value === id ? 'M6 12.5l4 4L18 8' : 'M0 0'} /></svg>
            </button>
          ))}</div>
        </div>
      );
    }
    case 'rows': {
      const rows = draft[field.key] as Row[];
      const [word, add] = ROW_WORDS[field.of];
      const patch = (i: number, change: Partial<Row>) => set(rows.map((r, j) => (i === j ? { ...r, ...change } : r)));
      return (
        <div class="label" role="group" aria-label={field.label}>{field.label}
          {rows.map((r, i) => (
            <div key={i} class="row tight">
              {field.of === 'move' && <input class="field" type="date" style="flex: 1 1 150px" aria-label={`Date du versement ${i + 1}`} value={r.date} onInput={read((date) => patch(i, { date }))} />}
              <input class="field grow" aria-label={`${word} ${i + 1}`} inputMode={field.of === 'step' ? undefined : 'decimal'} value={r.text} onInput={read((text) => patch(i, { text }))} />
              <button type="button" class="swatch" style="flex: none; background: var(--soft)" aria-label={`Retirer ${word.toLowerCase()} ${i + 1}`} onClick={() => set(rows.filter((_, j) => j !== i))}><Cross /></button>
            </div>
          ))}
          <button type="button" class="button" style="align-self: flex-start; color: var(--ink)" onClick={() => set([...rows, { id: null, text: '', date: today }])}>{add}</button>
        </div>
      );
    }
    case 'chapters': {
      const rows = draft[field.key] as Row[];
      const count = Math.max(0, Math.min(30, parseInt(String(draft.chapters), 10) || 0));
      return (
        <div class="label" role="group" aria-label={field.label}>{field.label}
          <div class="row tight wrap">{Array.from({ length: count }, (_, i) => String(i + 1)).map((n) => {
            const on = rows.some((r) => r.text === n);
            return <button key={n} type="button" class="swatch" aria-label={`Chapitre ${n}`} aria-pressed={on} onClick={() => set(on ? rows.filter((r) => r.text !== n) : [...rows, { id: null, text: n, date: '' }])} style={`background: var(${on ? '--ink' : '--soft'}); color: var(${on ? '--onink' : '--ink'}); font-weight: 600; font-size: 16px`}>{n}</button>;
          })}</div>
        </div>
      );
    }
  }
};

export const EditDialog = ({ app, editing, onClose }: { app: App; editing: Editing; onClose: () => void }) => {
  const { data, today, change, changeWithUndo } = app;
  const { list, id } = editing;
  const spec = SPECS[list];
  const [draft, setDraft] = useState(() => draftOf(data, list, id, editing.date));
  const [error, setError] = useState('');
  const title = id === null ? spec.add : spec.edit;

  const saveDraft = () => {
    try {
      const next = saveItem(data, list, id, draft, today);
      change(() => next);
      onClose();
    } catch (e) {
      setError(textOf(e));
    }
  };
  const remove = (itemId: number) => {
    changeWithUndo((d) => removeItem(d, list, itemId), `Supprimé : ${nameOf(data, list, itemId)}`);
    onClose();
  };

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit(saveDraft)} style="display: flex; flex-direction: column; gap: 16px">
        <div class="between"><h2 class="dialog-title">{title}</h2><button type="button" class="pencil" style="background: var(--soft)" onClick={onClose} aria-label="Fermer sans enregistrer"><Cross /></button></div>
        {fieldsOf(data, list).map((field) => <FieldInput key={field.key} field={field} draft={draft} today={today} set={(value) => { setError(''); setDraft((d) => ({ ...d, [field.key]: value })); }} />)}
        {id !== null && spec.warn && <p class="muted flat" style="font-size: 15px">{spec.warn}</p>}
        {error && <p class="warning" role="alert">{error}</p>}
        <div class="between wrap">
          {id !== null && <button type="button" class="button danger" onClick={() => remove(id)}>Supprimer</button>}
          <button type="submit" class="button strong" style="margin-left: auto">Enregistrer</button>
        </div>
      </form>
    </Modal>
  );
};
