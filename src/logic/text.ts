/** Lower case, without accents. */
export const plain = (text: string) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/’/g, '\'');
export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
