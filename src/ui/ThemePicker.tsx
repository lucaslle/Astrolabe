import { type ThemeId, THEMES } from '../theme';

export const ThemePicker = ({ theme, onPick }: { theme: ThemeId; onPick: (id: ThemeId) => void }) => (
  <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 10px">
    {(Object.keys(THEMES) as ThemeId[]).map((id) => {
      const { name, gold, sun, hill, base, acc } = THEMES[id];
      const on = id === theme;
      return (
        <button
          type="button"
          key={id}
          class="tile"
          onClick={() => onPick(id)}
          aria-pressed={on}
          style={`border: 0; border-radius: 20px; padding: 8px 8px 12px; background: var(--soft); color: var(--ink); box-shadow: ${on ? 'inset 0 0 0 3px var(--ink)' : 'none'}; text-align: left; display: flex; flex-direction: column; gap: 10px`}
        >
          <svg viewBox="0 0 200 120" aria-hidden="true" style="width: 100%; display: block; border-radius: 14px">
            <rect width="200" height="120" fill={gold[0]} />
            <rect y="42" width="200" height="40" fill={gold[1]} />
            <circle cx="118" cy="62" r="17" fill={sun} />
            <path d="M0 84V70L36 56L70 72L112 60L150 76L200 58V84Z" fill={hill} opacity=".75" />
            <rect y="82" width="200" height="38" fill={base} />
            <rect y="82" width="200" height="5" fill={gold[2]} />
            <path d="M66 58v36H46z" fill="#FFFFFF" />
            <path d="M69 66l17 28H69z" fill={acc} />
            <path d="M42 97h50l-8 9H50z" fill="#FFFFFF" />
          </svg>
          <span style="padding: 0 6px; display: flex; justify-content: space-between; gap: 6px">
            <span style="font-weight: 600">{name}</span>
            <span class="small muted" style="flex: none">{on ? 'Actif' : ''}</span>
          </span>
        </button>
      );
    })}
  </div>
);
