import { wipe } from '../data/examples';
import type { App } from '../state';

export const ExamplesNote = ({ app }: { app: App }) => (
  <section class="card" aria-label="Exemples" style="flex-direction: row; flex-wrap: wrap; align-items: center; gap: 8px; padding: 12px 16px 12px 20px">
    <p class="flat" style="flex: 1 1 260px">
      Tu vois des exemples. Efface-les quand tu veux commencer avec tes données : ce que tu as ajouté entre-temps partira aussi.
    </p>
    <button type="button" class="button strong" onClick={() => app.changeWithUndo(wipe, 'Exemples effacés.')}>
      Effacer les exemples
    </button>
    <button type="button" class="button" onClick={() => app.change((d) => ({ ...d, settings: { ...d.settings, examples: false } }))}>
      Les garder
    </button>
  </section>
);
