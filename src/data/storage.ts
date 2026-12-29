import { invoke } from '@tauri-apps/api/core';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { stampOf } from './dates';
import type { Data } from './model';

export type Loaded = { status: 'empty' } | { status: 'ready'; text: string } | { status: 'damaged'; setAside: string | null };

const now = () => stampOf(new Date());
const write = (data: Data) => JSON.stringify(data, null, 2);

let last: Promise<unknown> = Promise.resolve();

/** Runs the writes one after the other, so an old state never lands on a newer one. */
const queue = (job: () => Promise<void>): Promise<void> => {
  const run = last.then(job);
  last = run.catch(() => undefined);
  return run;
};

export const load = () => invoke<Loaded>('load', { stamp: now() });

let waiting: { data: Data; done: Promise<void> } | null = null;

/** Fast typing keeps only the latest state among the writes that have not started. */
export const save = (data: Data): Promise<void> => {
  if (waiting) {
    waiting.data = data;
    return waiting.done;
  }
  const slot = { data, done: Promise.resolve() };
  waiting = slot;
  slot.done = queue(() => {
    if (waiting === slot) waiting = null;
    return invoke('save', { text: write(slot.data), stamp: now() });
  });
  return slot.done;
};

export const replace = (data: Data, kind: 'import' | 'restauration') => {
  waiting = null;
  return queue(() => invoke('replace', { text: write(data), kind, stamp: now() }));
};
export const listBackups = () => invoke<string[]>('backups');
export const readBackup = (name: string) => invoke<string>('read_backup', { name });
export const exportData = () => last.then(() => invoke<boolean>('export_data', { name: `Astrolabe ${now().slice(0, 10)}.json` }));
export const pickImport = () => invoke<string | null>('pick_import');
export const openFolder = () => invoke<void>('open_folder');

export type NewVersion = { version: string; notes: string };
export const checkUpdate = () => invoke<NewVersion | null>('check_update');
/** The app restarts at the end, so this only comes back with an error. */
export const installUpdate = () => last.then(() => invoke<void>('install_update', { stamp: now() }));

/** Tauri closes the window once the handler is done, so pending writes finish first. */
export const waitForSavesOnClose = () => getCurrentWindow().onCloseRequested(async () => { await last; });
