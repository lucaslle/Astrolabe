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
export const save = (data: Data) => queue(() => invoke('save', { text: write(data), stamp: now() }));
export const replace = (data: Data, kind: 'import' | 'restauration') => queue(() => invoke('replace', { text: write(data), kind, stamp: now() }));
export const listBackups = () => invoke<string[]>('backups');
export const readBackup = (name: string) => invoke<string>('read_backup', { name });
export const exportData = () => last.then(() => invoke<boolean>('export_data', { name: `Astrolabe ${now().slice(0, 10)}.json` }));
export const pickImport = () => invoke<string | null>('pick_import');
export const openFolder = () => invoke<void>('open_folder');

/** Tauri closes the window once the handler is done, so pending writes finish first. */
export const waitForSavesOnClose = () => getCurrentWindow().onCloseRequested(async () => { await last; });
