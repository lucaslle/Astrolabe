import { useEffect, useState } from 'preact/hooks';
import { backupLabel } from '../data/dates';
import { type Data, parseData } from '../data/model';
import { exportData, listBackups, openFolder, pickImport, readBackup } from '../data/storage';
import { textOf } from '../state';
import { Confirm } from './Modal';

export type Replace = (data: Data, kind: 'import' | 'restauration') => Promise<void>;
type Pending = { data: Data; kind: 'import' | 'restauration'; from: string };

/** Export, import and backups. `lost` is true when the data file could not be opened. */
export const DataTools = ({ lost, onReplace }: { lost?: boolean; onReplace: Replace }) => {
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
  useEffect(() => { void attempt(async () => {}); }, []);

  const askImport = () => attempt(async () => {
    const text = await pickImport();
    if (text !== null) setPending({ data: parseData(text), kind: 'import', from: 'le fichier choisi' });
  });
  const askRestore = (name: string) => attempt(async () => {
    setPending({ data: parseData(await readBackup(name)), kind: 'restauration', from: `la sauvegarde du ${backupLabel(name)}` });
  });
  const confirm = ({ data, kind }: Pending) => {
    setPending(null);
    void attempt(async () => {
      await onReplace(data, kind);
      return 'Données remplacées.';
    });
  };

  return (
    <>
      <div class="row wrap">
        {lost && backups.length > 0 && <button type="button" class="button strong" onClick={() => askRestore(backups[0])}>Reprendre la dernière sauvegarde</button>}
        {!lost && <button type="button" class="button" onClick={() => attempt(async () => ((await exportData()) ? 'Export terminé.' : ''))}>Exporter</button>}
        <button type="button" class="button" onClick={askImport}>Importer</button>
        <button type="button" class="button" onClick={() => attempt(openFolder)}>Ouvrir le dossier de mes données</button>
      </div>
      <p role="status" class="flat">{info}</p>
      {error && <p role="alert" class="warning">{error}</p>}
      <h3 class="flat" style="font-size: 16px; font-weight: 600">Sauvegardes</h3>
      {!backups.length && <p class="muted flat">Aucune pour l'instant.</p>}
      <div style="display: flex; flex-direction: column; gap: 6px; max-height: 260px; overflow-y: auto">
        {backups.map((name) => (
          <div key={name} class="between" style="flex: none"><span>{backupLabel(name)}</span><button type="button" class="button" aria-label={`Restaurer la sauvegarde du ${backupLabel(name)}`} onClick={() => askRestore(name)}>Restaurer</button></div>
        ))}
      </div>
      {pending && <Confirm title="Remplacer tes données ?" text={`Elles seront remplacées par ${pending.from}.${lost ? '' : ' Une sauvegarde de l\'état actuel est gardée.'}`} button="Remplacer" onYes={() => confirm(pending)} onNo={() => setPending(null)} />}
    </>
  );
};
