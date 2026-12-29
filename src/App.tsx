import { useEffect, useState } from 'preact/hooks';
import { planRevisions } from './logic/revision';
import { voyageOf } from './logic/voyage';
import { Account } from './screens/Account';
import { Budget } from './screens/Budget';
import { Calendar } from './screens/Calendar';
import { Health } from './screens/Health';
import { Memory } from './screens/Memory';
import { Studies } from './screens/Studies';
import { Today } from './screens/Today';
import { useAstrolabe } from './state';
import { CaptureBar } from './ui/Capture';
import { ExamplesNote } from './ui/ExamplesNote';
import { DataTools } from './ui/DataTools';
import { EditDialog } from './ui/EditDialog';
import { Hero } from './ui/Hero';
import { Cross } from './ui/Icons';
import { UpdateNote, useUpdates } from './ui/Updates';
import { Welcome } from './ui/Welcome';

const useDarkDevice = () => {
  const [query] = useState(() => matchMedia('(prefers-color-scheme: dark)'));
  const [dark, setDark] = useState(query.matches);
  useEffect(() => {
    const update = () => setDark(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return dark;
};

export const App = () => {
  const { app, blocked, isFirstRun, today, start, saveError, editing, toast, closeToast, closeEditor, replaceAll } = useAstrolabe();
  const deviceDark = useDarkDevice();
  const updates = useUpdates(today);

  if (blocked) return (
    <div class={deviceDark ? 'cap t-soleil sombre' : 'cap t-soleil'}>
      <main class="card" style="max-width: 720px; margin: 24px auto; gap: 16px">
        <h1 class="dialog-title">Tes données ne peuvent pas s'ouvrir</h1>
        <p class="flat" role="alert">{blocked}</p>
        <DataTools lost onReplace={replaceAll} />
      </main>
    </div>
  );
  if (!app) return isFirstRun ? <Welcome today={today} dark={deviceDark} onStart={start} /> : null;

  const { data, view } = app;
  const { theme, mode } = data.settings;
  const dark = mode === 'sombre' || (mode === 'auto' && deviceDark);
  const plan = planRevisions(data, today);
  const screens = {
    jour: () => <Today app={app} plan={plan} />,
    memoire: () => <Memory app={app} />,
    etudes: () => <Studies app={app} plan={plan} />,
    calendrier: () => <Calendar app={app} plan={plan} />,
    budget: () => <Budget app={app} />,
    sante: () => <Health app={app} />,
    compte: () => <Account app={app} onReplace={replaceAll} updates={updates} />,
  };

  return (
    <div class={`cap t-${theme}${dark ? ' sombre' : ''}`}>
      <div style="max-width: 1416px; margin: 0 auto; display: flex; flex-direction: column; gap: 12px">
        <Hero app={app} voyage={voyageOf(data, plan.sessions, today)} />
        {saveError && <p class="warning" role="alert">Ta dernière modification n'a pas pu être enregistrée. {saveError}</p>}
        <UpdateNote updates={updates} />
        <CaptureBar app={app} />
        {data.settings.examples && <ExamplesNote app={app} />}
        {screens[view.screen]()}
      </div>
      {editing && <EditDialog key={`${editing.list}-${editing.id}`} app={app} editing={editing} onClose={closeEditor} />}
      <div aria-live="polite">
        {toast && (
          <div class="toast">
            <span style="min-width: 0">{toast.text}</span>
            <button type="button" class="button strong" style="background: #FFFFFF; color: #0C0F1A" onClick={() => app.change(() => toast.before)}>Annuler</button>
            <button type="button" class="pencil" aria-label="Fermer le message" onClick={closeToast}><Cross color="#FFFFFF" /></button>
          </div>
        )}
      </div>
    </div>
  );
};
