const pad = (n: number) => String(n).padStart(2, '0');

/** Local time, as `AAAA-MM-JJTHHMMSS`. */
export const stampOf = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;

const KINDS: Record<string, string> = { jour: 'sauvegarde du jour', import: 'avant un import', restauration: 'avant une restauration', maj: 'avant une mise à jour' };

/** `2027-01-14T093000-jour.json` becomes « 14 janvier 2027 à 09:30, sauvegarde du jour ». */
export const backupLabel = (name: string) => {
  const [, year, month, day, hour, minute, kind] = name.match(/^(\d{4})-(\d\d)-(\d\d)T(\d\d)(\d\d)\d\d-(\w+)\.json$/) ?? [];
  if (!year) return name;
  const date = new Date(Number(year), Number(month) - 1, Number(day)).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  return `${date} à ${hour}:${minute}, ${KINDS[kind] ?? kind}`;
};
