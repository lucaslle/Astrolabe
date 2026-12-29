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
