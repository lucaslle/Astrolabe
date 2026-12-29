/** Lower case, without accents. Keeps the length of NFC text. */
export const plain = (text: string) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/’/g, '\'');
export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const wordsOf = (text: string) => plain(text).split(/[^a-z0-9]+/).filter(Boolean).map((word) => word.replace(/s$/, ''));

/** True when `text` holds `name` as whole words, whatever the accents and plurals. */
export const mentions = (text: string, name: string) => {
  const words = wordsOf(name).join(' ');
  return words.length > 1 && ` ${wordsOf(text).join(' ')} `.includes(` ${words} `);
};
