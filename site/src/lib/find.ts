import { type Listed, plain } from "./brand.ts";

/** A shop as the search knows it: its name, its kind, and every spot in the city with that name. */
export type ShopRow = { name: string; kind: string; spots: [lat: number, lon: number][] };
/** `shops.json`: a column for each, so it stays small. Spots are whole hundred-thousandths of a degree, each as the difference from the one before it. */
export type ShopList = { names: string[]; kinds: string[]; kind: number[]; spots: number[][] };
const FINE = 1e5;

/** Packs a place's shops for the search. Branches with the same name and kind share a line. */
export function shopList(shops: { name: string; kind: string; at: number[] }[]): ShopList {
  const rows = new Map<string, { name: string; kind: string; at: number[][] }>();
  for (const { name, kind, at } of shops) { const key = `${name}|${kind}`, row = rows.get(key); if (row) row.at.push(at); else rows.set(key, { name, kind, at: [at] }); }
  const sorted = [...rows.values()].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0)), kinds = [...new Set(sorted.map((r) => r.kind))];
  let was = [0, 0];
  return { names: sorted.map((r) => r.name), kinds, kind: sorted.map((r) => kinds.indexOf(r.kind)), spots: sorted.map((r) => r.at.flatMap((at) => { const now = at.map((v) => Math.round(v * FINE)), step = [now[0] - was[0], now[1] - was[1]]; was = now; return step; })) };
}
export function shopRows({ names, kinds, kind, spots }: ShopList): ShopRow[] {
  let lat = 0, lon = 0;
  return names.map((name, i) => ({ name, kind: kinds[kind[i]], spots: Array.from({ length: spots[i].length / 2 }, (_, k): [number, number] => [(lat += spots[i][k * 2]) / FINE, (lon += spots[i][k * 2 + 1]) / FINE]) }));
}

/** Writing without spaces between words, where any part of a name can be what someone looks for. */
const JOINED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u;
/** How many typing mistakes a word may have. Short words turn into other words too easily, so in four letters only two swapped ones count. */
const allowed = (w: string) => (w.length < 4 || /\d/.test(w) ? 0 : w.length < 7 ? 1 : 2);

/** Whether `typed` is how a word begins, apart from `most` letters that are wrong, missing, extra or swapped with their neighbor. Gives the number, or null when there are more. */
export function slips(typed: string, word: string, most: number): number | null {
  if (word.startsWith(typed)) return 0;
  if (!most || word.length < typed.length - most) return null;
  // Almost nobody gets the first letter wrong, and this skips most of a large city's shops.
  if (typed[0] !== word[0] && !(typed[0] === word[1] && typed[1] === word[0])) return null;
  const long = Math.min(word.length, typed.length + most);
  let before: number[] = [], last = Array.from({ length: long + 1 }, (_, k) => k);
  for (let i = 1; i <= typed.length; i++) {
    const row = [i];
    let least = i;
    for (let k = 1; k <= long; k++) {
      let n = Math.min(last[k] + 1, row[k - 1] + 1, last[k - 1] + Number(typed[i - 1] !== word[k - 1]));
      if (i > 1 && k > 1 && typed[i - 1] === word[k - 2] && typed[i - 2] === word[k - 1]) n = Math.min(n, before[k - 2] + 1);
      row.push(n);
      least = Math.min(least, n);
    }
    if (least > most) return null;
    before = last; last = row;
  }
  const n = Math.min(...last);
  return n > most ? null : n;
}
const swapped = (a: string, b: string) => { const i = [...a].findIndex((c, k) => c !== b[k]); return i >= 0 && a[i] === b[i + 1] && a[i + 1] === b[i] && b.startsWith(a.slice(i + 2), i + 2); };

/** Something to find, with its names made ready once. */
export type Entry<T> = { it: T; names: { text: string; words: string[] }[] };
export const entry = <T>(it: T, names: (string | undefined)[]): Entry<T> => ({ it, names: [...new Set(names.flatMap((n) => (n ? [plain(n)] : [])))].filter(Boolean).map((text) => ({ text, words: text.split(" ") })) });

/** How well a name fits, lower is better: the whole name, how it begins, words in it. Null when it doesn't fit as typed. */
function fits(text: string, q: string): number | null {
  if (text === q) return 0;
  if (text.startsWith(q)) return 1;
  if (` ${text}`.includes(` ${q}`)) return 2;
  if (JOINED.test(q) && text.includes(q)) return 2;
  return q.includes(" ") && q.split(" ").every((w) => ` ${text}`.includes(` ${w}`)) ? 3 : null;
}
/** The same with typing mistakes, or with the spaces left out. */
function nearly(words: string[], text: string, typed: string[], q: string): number | null {
  const whole = text.replaceAll(" ", ""), run = q.replaceAll(" ", "");
  if (run.length > 4 && whole.startsWith(run)) return 4;
  let sum = 0;
  for (const w of typed) {
    let best: number | null = null;
    for (const word of words) { const n = slips(w, word, allowed(w)); if (n !== null && (n === 0 || w.length > 4 || swapped(w, word)) && (best === null || n < best)) best = n; }
    if (best === null) return null;
    sum += best;
  }
  return 4 + sum;
}
const bestOf = <T>(e: Entry<T>, score: (n: Entry<T>["names"][number]) => number | null) => e.names.reduce<number | null>((best, n) => { const s = score(n); return s !== null && (best === null || s < best) ? s : best; }, null);

/** What fits, best first and otherwise in the order given. Typing mistakes count only when nothing fits as typed. */
export function find<T>(list: Entry<T>[], query: string, forgive = true): { found: T[]; exact: boolean } {
  const q = plain(query);
  if (!q) return { found: [], exact: true };
  const pick = (score: (n: Entry<T>["names"][number]) => number | null) => list.flatMap((e) => { const s = bestOf(e, score); return s === null ? [] : [{ it: e.it, s }]; }).sort((a, b) => a.s - b.s).map((x) => x.it);
  const found = pick((n) => fits(n.text, q));
  if (found.length || !forgive) return { found, exact: true };
  const typed = q.split(" ");
  return { found: pick((n) => nearly(n.words, n.text, typed, q)), exact: false };
}

/** The spot closest to another one. */
export function closest(spots: [number, number][], [lat, lon]: [number, number]) {
  const wide = Math.cos((lat * Math.PI) / 180), far = (s: [number, number]) => Math.hypot(s[0] - lat, (s[1] - lon) * wide);
  return spots.reduce((a, b) => (far(b) < far(a) ? b : a));
}

const cities = new WeakMap<Listed[], Entry<Listed>[]>();
/** Places whose name is almost what was typed, for when no place fits. Only their own names count, because "main" is one letter from a country somewhere. */
export const nearPlaces = (places: Listed[], query: string) => { let list = cities.get(places); if (!list) cities.set(places, (list = places.map((p) => entry(p, [p.name, p.english])))); return find(list, query).found; };
