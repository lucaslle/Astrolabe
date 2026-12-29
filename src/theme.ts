import type { Data } from './data/model';

export const PASTELS = ['var(--p1)', 'var(--p2)', 'var(--p3)', 'var(--p4)', 'var(--p5)', 'var(--p6)'];
export const STRONG = ['#6F7BF0', '#2FA37E', '#4C7DF0', '#FF6B4A', '#F2B233', '#D45BA0'];
export const COLOR_NAMES: Record<string, string> = { 'var(--p1)': 'Corail', 'var(--p2)': 'Jaune', 'var(--p3)': 'Vert', 'var(--p4)': 'Lavande', 'var(--p5)': 'Bleu', 'var(--p6)': 'Rose', '#6F7BF0': 'Violet', '#2FA37E': 'Vert', '#4C7DF0': 'Bleu', '#FF6B4A': 'Corail', '#F2B233': 'Jaune', '#D45BA0': 'Rose' };
export const STAR = 'M12 3l2.700 5.600 6.100.8-4.500 4.200 1.100 6.100L12 16.800 6.600 19.700l1.100-6.100L3.200 9.400l6.100-.8z';
export const ICONS = [['Étoile', STAR],
  ['Marche', 'M13 4a1.5 1.5 0 1 0 0-.01M10 21l2-6-2.500-3 1-5 3.500 1 2 3 3 1M9.500 8L7 10v3M12 15l3 2 1 4'],
  ['Livre', 'M12 6c-2-1.500-5-2-9-2v14c4 0 7 .5 9 2 2-1.500 5-2 9-2V4c-4 0-7 .5-9 2zM12 6v14'],
  ['Étirement', 'M12 5a1.500 1.500 0 1 0 0-.01M4 9c5 2 11 2 16 0M12 10v5M12 15l-5 6M12 15l5 6'],
  ['Maison', 'M3 11l9-7 9 7M5.500 9.500V20h13V9.500M10 20v-6h4v6'],
  ['Crayon', 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3M12 20h8'],
  ['Lune', 'M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z'],
  ['Goutte', 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z']];

export type ThemeId = Data['settings']['theme'];
type Three = [string, string, string];
/** Colours of the drawn scenes. The other colours are CSS variables, in style.css. */
type Theme = { name: string; dawn: Three; day: Three; gold: Three; night: Three; n: Three; hill: string; base: string; sun: string; acc: string; bar: string; acc2: string; bottle: [string, string, string, string] };

export const THEMES: Record<ThemeId, Theme> = {
  soleil: { name: 'Coucher de soleil', dawn: ['#2B3A86', '#5F5BB0', '#F6A58C'], day: ['#123E9C', '#2F66C6', '#9AD0F2'], gold: ['#2C2A78', '#8A4A94', '#FF9B6B'], night: ['#080C28', '#2A2E72', '#7B62BE'], n: ['#080C28', '#1E2260', '#3D3B86'], hill: '#141A52', base: '#0A0E2C', sun: '#FFC46B', acc: '#FF6B4A', bar: '#7C86E8', acc2: '#FF9B6B', bottle: ['#8A4A94', '#C8647F', '#3A5BD0', '#2843A8'] },
  lagon: { name: 'Lagon', dawn: ['#0F4C63', '#1D7082', '#F7C59F'], day: ['#0B4F75', '#146F90', '#A8E6E0'], gold: ['#0E3F5C', '#1A737D', '#FFD08A'], night: ['#04161F', '#0E3B4E', '#2F8C93'], n: ['#04161F', '#0B3445', '#1B5F6B'], hill: '#0A3346', base: '#04202C', sun: '#FFE08F', acc: '#FF7A59', bar: '#4FB3BF', acc2: '#FFB36B', bottle: ['#1A737D', '#6FB9A8', '#2F9CB5', '#1B7391'] },
  foret: { name: 'Forêt', dawn: ['#2F4A3A', '#4A6D51', '#F3C9A5'], day: ['#1F5A41', '#317352', '#CDE8B5'], gold: ['#23452F', '#586732', '#F5C469'], night: ['#07150E', '#17382A', '#4E8565'], n: ['#07150E', '#143223', '#2C5A43'], hill: '#12301F', base: '#0A1D13', sun: '#FFE09A', acc: '#F08A3C', bar: '#7DB08A', acc2: '#F5B95F', bottle: ['#586732', '#C99A4E', '#3F8F78', '#2A6B5A'] },
  cerisier: { name: 'Cerisier', dawn: ['#5A2A5E', '#93456F', '#FFC2C7'], day: ['#6A2F70', '#9C4A80', '#FFD3DC'], gold: ['#4A235A', '#9A416A', '#FFB0A0'], night: ['#1A0A22', '#4A1F4E', '#9C5A8F'], n: ['#1A0A22', '#3D1846', '#6B3578'], hill: '#3A1644', base: '#220C2B', sun: '#FFD9C2', acc: '#FF5C7A', bar: '#C48AD6', acc2: '#FFA0A8', bottle: ['#9A416A', '#E58A95', '#7A5AC2', '#573E9C'] },
  aurore: { name: 'Aurore', dawn: ['#101B4B', '#2B4C7E', '#8FE3C0'], day: ['#12305E', '#2C6587', '#A5EBD0'], gold: ['#141A4A', '#34508A', '#7CF0C0'], night: ['#050A24', '#1B2A5E', '#3FA98C'], n: ['#050A24', '#142052', '#27566F'], hill: '#0C1238', base: '#060A24', sun: '#E9FFE0', acc: '#37D6A0', bar: '#7C9CF0', acc2: '#7CF0C0', bottle: ['#34508A', '#4FB59A', '#3A5BD0', '#2843A8'] }
};

export const NOTE_KINDS: Record<Data['notes'][number]['kind'], { star: string; tint: string }> = {
  Projets: { star: '#FF8A6B', tint: 'var(--p1)' },
  'Idées': { star: '#FFD166', tint: 'var(--p2)' },
  Personnes: { star: '#7FE0B8', tint: 'var(--p3)' },
  Savoirs: { star: '#A9B1FF', tint: 'var(--p4)' },
};
export const EVENT_COLORS: Record<Data['events'][number]['type'], string> = { perso: 'var(--p2)', travail: 'var(--p4)', sante: 'var(--p3)', proches: 'var(--p1)' };
