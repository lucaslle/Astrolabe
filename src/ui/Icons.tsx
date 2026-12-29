const PENCIL = 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3';

type PencilProps = { of: { edit: () => void; editLabel: string }; corner?: boolean; color?: string; margin?: string };

export const Pencil = ({ of, corner, color = 'var(--ink)', margin }: PencilProps) => (
  <button type="button" class={corner ? 'pencil corner' : 'pencil'} onClick={of.edit} aria-label={of.editLabel} style={margin && `margin: ${margin}`}>
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke={color} stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={PENCIL} /></svg>
  </button>
);

export const Cross = ({ color = 'var(--ink)' }: { color?: string }) => (
  <svg width="12" height="12" viewBox="0 0 14 14" stroke={color} stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12" /></svg>
);

const STAR = 'M50 5Q52 48 95 50Q52 52 50 95Q48 52 5 50Q48 48 50 5Z';

/** The symbol of the app icon, in white for the drawn skies. */
export const Logo = () => (
  <svg width="28" height="28" viewBox="0 0 100 100" aria-hidden="true">
    <mask id="logo-ring" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
      <rect width="100" height="100" fill="#FFFFFF" />
      <path d={STAR} stroke="#000000" stroke-width="9" />
      <circle cx="72.6" cy="27.4" r="22" />
    </mask>
    <circle cx="50" cy="50" r="32" fill="none" stroke="#FFFFFF" stroke-width="7.5" mask="url(#logo-ring)" />
    <path d={STAR} fill="#FFFFFF" stroke="#FFFFFF" stroke-width="2.5" stroke-linejoin="round" />
    <circle cx="72.6" cy="27.4" r="9.5" fill="#FFC46B" />
  </svg>
);
