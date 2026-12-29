import type { Data } from '../data/model';
import { plain } from './text';

export type Note = Data['notes'][number];

/** Links work both ways. */
export const linkedNotes = (notes: Note[], note: Note) => notes.filter((n) => n.id !== note.id && (note.links.includes(n.id) || n.links.includes(note.id)));

export const unlink = (notes: Note[], a: number, b: number) =>
  notes.map((n) => (n.id === a ? { ...n, links: n.links.filter((id) => id !== b) } : n.id === b ? { ...n, links: n.links.filter((id) => id !== a) } : n));

export const matches = (note: Note, { filter, query }: { filter: string; query: string }) =>
  (filter === 'Tout' || note.kind === filter) && plain(`${note.title} ${note.body}`).includes(plain(query.trim()));

export const removeNote = (data: Data, id: number): Data => ({
  ...data,
  notes: data.notes.filter((n) => n.id !== id).map((n) => ({ ...n, links: n.links.filter((link) => link !== id) })),
  events: data.events.map((e) => (e.note === id ? { ...e, note: null } : e)),
});
