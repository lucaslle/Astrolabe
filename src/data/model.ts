export const SCHEMA_VERSION = 1;

export type Data = {
  schemaVersion: number;
  profile: { name: string };
};

export const emptyData = (): Data => ({ schemaVersion: SCHEMA_VERSION, profile: { name: '' } });

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

/** Reads the text of a data file, or throws an error written for the user. */
export const parseData = (text: string): Data => {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('Ce fichier est abîmé ou incomplet.');
  }
  if (!isObject(raw) || !Number.isInteger(raw.schemaVersion)) throw new Error('Ce fichier ne contient pas de données Astrolabe.');
  if (Number(raw.schemaVersion) > SCHEMA_VERSION) throw new Error('Ces données viennent d\'une version plus récente d\'Astrolabe. Mets l\'app à jour pour les ouvrir.');
  if (raw.schemaVersion !== SCHEMA_VERSION || !isObject(raw.profile) || typeof raw.profile.name !== 'string') throw new Error('Il manque des informations dans ce fichier.');
  return { schemaVersion: SCHEMA_VERSION, profile: { name: raw.profile.name } };
};
