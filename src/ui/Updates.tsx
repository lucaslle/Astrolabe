import { useEffect, useState } from 'preact/hooks';
import { version } from '../../package.json';
import { checkUpdate, installUpdate, type NewVersion } from '../data/storage';
import type { Day } from '../logic/days';
import { Modal } from './Modal';

const ASKED_FAILED = 'Impossible de vérifier pour le moment. Regarde si tu as Internet, puis réessaie.';
const INSTALL_FAILED = 'La mise à jour n\'a pas pu s\'installer. Rien n\'a changé, tu peux continuer et réessayer plus tard.';

/** Looks for a new version at launch and once a day. Without Internet, it says nothing. */
export const useUpdates = (today: Day) => {
  const [found, setFound] = useState<NewVersion | null>(null);
  const [isHidden, setIsHidden] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);
  const [error, setError] = useState('');
  const [answer, setAnswer] = useState('');

  const look = async () => {
    const next = await checkUpdate();
    setFound(next);
    setIsHidden(false);
    return next;
  };
  useEffect(() => { look().catch(() => undefined); }, [today]);

  const ask = async () => {
    setAnswer('Vérification…');
    try {
      setAnswer((await look()) ? 'Une mise à jour est disponible, en haut de la page.' : 'Tu as la dernière version.');
    } catch {
      setAnswer(ASKED_FAILED);
    }
  };
  const install = async () => {
    setError('');
    setIsInstalling(true);
    try {
      await installUpdate();
    } catch {
      setError(INSTALL_FAILED);
    }
    setIsInstalling(false);
  };
  return { found: isHidden ? null : found, isInstalling, error, answer, ask, install, hide: () => setIsHidden(true) };
};

export type Updates = ReturnType<typeof useUpdates>;

export const UpdateNote = ({ updates }: { updates: Updates }) => {
  const { found, isInstalling, error, install, hide } = updates;
  if (!found) return null;
  return (
    <section class="card" aria-label="Mise à jour" style="gap: 10px">
      <h2 class="title">Mise à jour disponible : Astrolabe {found.version}</h2>
      {found.notes && <p class="flat" style="white-space: pre-line; max-height: 200px; overflow-y: auto">{found.notes}</p>}
      <p class="muted flat">Tes données sont sauvegardées avant l'installation, puis l'app redémarre.</p>
      {error && <p class="warning" role="alert">{error}</p>}
      <div class="row wrap">
        <button type="button" class="button strong" onClick={install}>Installer et redémarrer</button>
        <button type="button" class="button" onClick={hide}>Plus tard</button>
      </div>
      {isInstalling && (
        <Modal title="Mise à jour en cours" alert onClose={() => undefined}>
          <h2 class="dialog-title">Mise à jour en cours</h2>
          <p class="muted" role="status" style="margin: 12px 0 0">Astrolabe télécharge la nouvelle version, puis redémarre. Ne ferme pas l'app.</p>
        </Modal>
      )}
    </section>
  );
};

export const VersionCard = ({ updates: { answer, ask } }: { updates: Updates }) => (
  <section class="card" style="flex: 1 1 100%; flex-direction: row; flex-wrap: wrap; align-items: center; gap: 12px">
    <h2 class="title">Astrolabe {version}</h2>
    <span class="muted" role="status" style="flex: 1 1 200px">{answer}</span>
    <button type="button" class="button" onClick={ask}>Chercher une mise à jour</button>
  </section>
);
