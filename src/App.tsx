import { useEffect, useState } from 'preact/hooks';
import { backupLabel } from './data/dates';
import { type Data, emptyData, parseData } from './data/model';
import { exportData, listBackups, load, openFolder, pickImport, readBackup, replace, save } from './data/storage';

type Pending = { data: Data; kind: 'import' | 'restauration'; from: string };

const textOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

export const App = () => {
  const [data, setData] = useState<Data | null>(null);
  const [blocked, setBlocked] = useState('');
  const [backups, setBackups] = useState<string[]>([]);
  const [pending, setPending] = useState<Pending | null>(null);
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');

  const attempt = async (job: () => Promise<string | void>) => {
    setError('');
    setInfo('');
    try {
      setInfo((await job()) ?? '');
    } catch (e) {
      setError(textOf(e));
    }
    setBackups(await listBackups().catch(() => []));
  };

  useEffect(() => {
    void attempt(async () => {
      try {
        const loaded = await load();
        if (loaded.status === 'ready') setData(parseData(loaded.text));
        else if (loaded.status === 'empty') setData(emptyData());
        else setBlocked(loaded.setAside ? `Ton fichier de données est illisible. Il a été mis de côté sous le nom « ${loaded.setAside} », rien n'est effacé.` : 'Ton fichier de données a disparu, mais il reste des sauvegardes.');
      } catch (e) {
        setBlocked(textOf(e));
      }
    });
  }, []);

  const rename = (name: string) => {
    if (!data) return;
    const next = { ...data, profile: { ...data.profile, name } };
    setData(next);
    void attempt(async () => {
      await save(next);
      return 'Enregistré.';
    });
  };

  const askImport = () => attempt(async () => {
    const text = await pickImport();
    if (text !== null) setPending({ data: parseData(text), kind: 'import', from: 'le fichier choisi' });
  });

  const askRestore = (name: string) => attempt(async () => {
    setPending({ data: parseData(await readBackup(name)), kind: 'restauration', from: `la sauvegarde du ${backupLabel(name)}` });
  });

  const confirm = ({ data: next, kind }: Pending) => attempt(async () => {
    await replace(next, kind);
    setData(next);
    setBlocked('');
    setPending(null);
    return 'Données remplacées.';
  });

  return (
    <main>
      <h1>Astrolabe</h1>
      {blocked && (
        <section role="alert">
          <h2>Tes données ne peuvent pas s'ouvrir</h2>
          <p>{blocked}</p>
          {backups.length > 0 && <button type="button" class="strong" onClick={() => askRestore(backups[0])}>Reprendre la dernière sauvegarde</button>}
        </section>
      )}
      {data && (
        <section>
          <label for="name">Ton prénom</label>
          <input id="name" value={data.profile.name} onInput={(e) => rename(e.currentTarget.value)} />
        </section>
      )}
      {pending && (
        <section role="alertdialog" aria-labelledby="replace-title">
          <h2 id="replace-title">Remplacer tes données actuelles ?</h2>
          <p>Elles seront remplacées par {pending.from}.{!blocked && ' Une sauvegarde de l\'état actuel est gardée.'}</p>
          <div class="row">
            <button type="button" class="strong" onClick={() => confirm(pending)}>Remplacer</button>
            <button type="button" onClick={() => setPending(null)}>Annuler</button>
          </div>
        </section>
      )}
      <p role="status">{info}</p>
      {error && <p role="alert" class="bad">{error}</p>}
      <section>
        <h2>Tes données</h2>
        <div class="row">
          <button type="button" disabled={!data} onClick={() => attempt(async () => ((await exportData()) ? 'Export terminé.' : ''))}>Exporter</button>
          <button type="button" onClick={askImport}>Importer</button>
          <button type="button" onClick={() => attempt(openFolder)}>Ouvrir le dossier de mes données</button>
        </div>
        <h2>Sauvegardes</h2>
        {backups.length === 0 && <p>Aucune pour l'instant.</p>}
        <ul>
          {backups.map((name) => (
            <li key={name}>
              <span>{backupLabel(name)}</span>
              <button type="button" aria-label={`Restaurer la sauvegarde du ${backupLabel(name)}`} onClick={() => askRestore(name)}>Restaurer</button>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
};
