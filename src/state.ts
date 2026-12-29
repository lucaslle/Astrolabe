import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { type Data, parseData } from './data/model';
import { load, replace, save } from './data/storage';
import { type Day, dayOf, type Month, watchDay } from './logic/days';
import type { EditList } from './logic/edit';

export type Screen = 'jour' | 'memoire' | 'etudes' | 'calendrier' | 'budget' | 'sante' | 'compte';
/** What the screens show. A null day or month follows today. */
export type View = { screen: Screen; openNote: number | null; filter: string; query: string; month: Month | null; picked: Day | null; budgetMonth: Month | null };
export type Editing = { list: EditList; id: number | null; date: Day };
type Toast = { text: string; before: Data };

export type App = {
  data: Data;
  today: Day;
  view: View;
  show: (patch: Partial<View>) => void;
  /** Applies a change and saves it. */
  change: (edit: (data: Data) => Data) => void;
  /** Same as `change`, with a message that can undo it. */
  changeWithUndo: (edit: (data: Data) => Data, text: string) => void;
  edit: (list: EditList, id?: number | null, date?: Day) => void;
};

export const textOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

export const useAstrolabe = () => {
  const [data, setData] = useState<Data | null>(null);
  const [blocked, setBlocked] = useState('');
  const [isFirstRun, setIsFirstRun] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [today, setToday] = useState(() => dayOf(new Date()));
  const [view, setView] = useState<View>({ screen: 'jour', openNote: null, filter: 'Tout', query: '', month: null, picked: null, budgetMonth: null });
  const [editing, setEditing] = useState<Editing | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const latest = useRef<Data | null>(null);

  const set = (next: Data) => {
    latest.current = next;
    setData(next);
  };

  useEffect(() => watchDay(setToday), []);
  useEffect(() => {
    load().then((loaded) => {
      if (loaded.status === 'ready') set(parseData(loaded.text));
      else if (loaded.status === 'empty') setIsFirstRun(true);
      else setBlocked(loaded.setAside ? `Ton fichier de données est illisible. Il a été mis de côté sous le nom « ${loaded.setAside} », rien n'est effacé.` : 'Ton fichier de données a disparu, mais il reste des sauvegardes.');
    }).catch((error) => setBlocked(textOf(error)));
  }, []);

  const persist = (next: Data) => save(next).then(() => setSaveError(''), (error) => setSaveError(textOf(error)));
  const start = (first: Data) => {
    set(first);
    void persist(first);
  };

  const change = useCallback((edit: (data: Data) => Data) => {
    const before = latest.current;
    if (!before) return;
    const next = edit(before);
    if (next === before) return;
    set(next);
    setToast(null);
    void persist(next);
  }, []);

  const changeWithUndo = (edit: (data: Data) => Data, text: string) => {
    const before = latest.current;
    change(edit);
    if (before) setToast({ text, before });
  };

  const replaceAll = async (next: Data, kind: 'import' | 'restauration') => {
    await replace(next, kind);
    set(next);
    setBlocked('');
    setSaveError('');
    setToast(null);
  };

  const show = (patch: Partial<View>) => setView((v) => ({ ...v, ...patch }));
  const edit = (list: EditList, id: number | null = null, date = today) => setEditing({ list, id, date });
  const app: App | null = data && { data, today, view, show, change, changeWithUndo, edit };
  return { app, blocked, isFirstRun, today, start, saveError, editing, toast, closeToast: () => setToast(null), closeEditor: () => setEditing(null), replaceAll };
};
