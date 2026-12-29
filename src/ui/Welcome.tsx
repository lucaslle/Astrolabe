import { useState } from 'preact/hooks';
import { withExamples } from '../data/examples';
import { type Data, emptyData } from '../data/model';
import type { Day } from '../logic/days';
import type { ThemeId } from '../theme';
import { read, submit } from './events';
import { ThemePicker } from './ThemePicker';

type Props = { today: Day; dark: boolean; onStart: (data: Data) => void };

/** First launch. Nothing is saved before the last choice. */
export const Welcome = ({ today, dark, onStart }: Props) => {
  const [name, setName] = useState('');
  const [theme, setTheme] = useState<ThemeId>('soleil');
  const [isNamed, setIsNamed] = useState(false);
  const [error, setError] = useState('');

  const start = (withSamples: boolean) => {
    const empty = emptyData();
    const mine = { ...empty, profile: { ...empty.profile, name: name.trim() }, settings: { ...empty.settings, theme } };
    onStart(withSamples ? withExamples(mine, today) : mine);
  };

  return (
    <div class={`cap t-${theme}${dark ? ' sombre' : ''}`} style="display: grid; place-items: center">
      <main class="card" style="width: 100%; max-width: 820px; gap: 20px">
        {isNamed ? (
          <>
            <h1 class="dialog-title" tabIndex={-1} ref={(title) => title?.focus()}>
              On commence comment, {name.trim()} ?
            </h1>
            <div class="row wrap">
              <button type="button" class="tile choice" onClick={() => start(false)}>
                <strong>Partir de zéro</strong>
                <span>Une app vide, prête pour tes cours, ton budget et tes idées.</span>
              </button>
              <button type="button" class="tile choice" onClick={() => start(true)}>
                <strong>Regarder avec des exemples</strong>
                <span>La vie d'un étudiant imaginaire, à effacer d'un clic quand tu veux.</span>
              </button>
            </div>
            <button type="button" class="button" style="align-self: flex-start" onClick={() => setIsNamed(false)}>
              Retour
            </button>
          </>
        ) : (
          <form onSubmit={submit(() => (name.trim() ? setIsNamed(true) : setError('Indique ton prénom.')))} style="display: flex; flex-direction: column; gap: 20px">
            <div>
              <h1 class="dialog-title">Bienvenue dans Astrolabe</h1>
              <p class="muted" style="margin: 8px 0 0">
                Tes cours, ton budget et tes idées au même endroit. Tout reste sur cet ordinateur.
              </p>
            </div>
            <label class="label">
              Ton prénom
              <input
                class="field"
                autoComplete="given-name"
                autoFocus
                value={name}
                onInput={read((value) => {
                  setName(value);
                  setError('');
                })}
              />
            </label>
            {error && (
              <p class="warning" role="alert">
                {error}
              </p>
            )}
            <div class="label" role="group" aria-label="Ton thème">
              Ton thème
              <ThemePicker theme={theme} onPick={setTheme} />
            </div>
            <button type="submit" class="button strong" style="align-self: flex-end">
              Continuer
            </button>
          </form>
        )}
      </main>
    </div>
  );
};
