import { type Day, isDay } from '../logic/days';

/** Reads an unknown value, or throws when it is not what the model expects. */
export type Check<T> = (value: unknown) => T;
export type Checked<C> = C extends Check<infer T> ? T : never;

const test = <T>(accepts: (value: unknown) => boolean): Check<T> => (value) => {
  if (!accepts(value)) throw new Error('Valeur inattendue.');
  return value as T;
};

export const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

export const text = test<string>((v) => typeof v === 'string');
export const bool = test<boolean>((v) => typeof v === 'boolean');
export const day = test<Day>(isDay);
export const time = test<string>((v) => typeof v === 'string' && /^(([01]\d|2[0-3]):[0-5]\d)?$/.test(v));
export const number = (min = -Infinity, max = Infinity) => test<number>((v) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max);
export const whole = (min = 0, max = Number.MAX_SAFE_INTEGER) => test<number>((v) => Number.isInteger(v) && Number(v) >= min && Number(v) <= max);
export const oneOf = <const T extends string>(...values: T[]) => test<T>((v) => values.some((x) => x === v));
export const orNull = <T>(check: Check<T>): Check<T | null> => (value) => (value === null ? null : check(value));
export const optional = <T>(check: Check<T>): Check<T | undefined> => (value) => (value === undefined ? undefined : check(value));

export const list = <T>(check: Check<T>): Check<T[]> => (value) => {
  if (!Array.isArray(value)) throw new Error('Liste attendue.');
  return value.map((item) => check(item));
};

export const record = <T>(key: Check<unknown>, check: Check<T>): Check<Record<string, T>> => (value) => {
  if (!isObject(value)) throw new Error('Objet attendu.');
  return Object.fromEntries(Object.entries(value).map(([k, v]) => {
    key(k);
    return [k, check(v)];
  }));
};

export const object = <S extends Record<string, Check<unknown>>>(shape: S): Check<{ [K in keyof S]: Checked<S[K]> }> => (value) => {
  if (!isObject(value)) throw new Error('Objet attendu.');
  return Object.fromEntries(Object.entries(shape).map(([key, check]) => [key, check(value[key])])) as { [K in keyof S]: Checked<S[K]> };
};
