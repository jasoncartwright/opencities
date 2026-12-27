import { plain } from "./brand.ts";

/** Whether this site takes requests for cities. It needs a database and an email service, so it is off in forks and local copies. */
export const WISHES = process.env.NEXT_PUBLIC_WISHES === "1";
export type City = { id: string; name: string; region: string; country: string };
type Row = [id: string, name: string, region: string, country: string];

/** The cities with exactly this name, in English or the visitor's language, the largest first. Several can share one, such as Springfield. After them come cities that are also called this, such as Mumbai for Bombay. */
export function named(world: Row[], own: Map<string, string>, typed: string, also: [id: string, ...names: string[]][] = [], most = 5): City[] {
  const q = plain(typed);
  if (q.length < 2) return [];
  const others = new Set(also.filter(([, ...names]) => names.some((n) => plain(n) === q)).map(([id]) => id)), first: City[] = [], then: City[] = [];
  for (const [id, name, region, country] of world) { const local = own.get(id), list = plain(name) === q || (local && plain(local) === q) ? first : others.has(id) ? then : null; list?.push({ id, name: local ?? name, region, country }); if (first.length === most) break; }
  return [...first, ...then].slice(0, most);
}

const files = new Map<string, Promise<unknown>>();
const load = <T>(name: string) => { let f = files.get(name) as Promise<T> | undefined; if (!f) { files.set(name, f = fetch(`/places/cities/${name}.json`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<T>; })); f.catch(() => files.delete(name)); } return f; };
/** Looks a name up in the list of the world's cities. The list comes to the browser when someone first searches for a city that isn't here, so what they type is sent nowhere. */
export async function lookUp(typed: string, language: string) {
  const [world, own, also] = await Promise.all([load<Row[]>("en"), language === "en" ? [] : load<[string, string][]>(language).catch(() => []), load<[string, ...string[]][]>("also").catch(() => [])]);
  return named(world, new Map(own), typed, also);
}
/** What a city is called in a language, from its number. Also one that went live in the meantime. */
export async function nameOf(id: string, language: string) {
  const [world, own, here] = await Promise.all([load<Row[]>("en").catch(() => []), language === "en" ? [] : load<[string, string][]>(language).catch(() => []), load<Record<string, { name: string }>>("here").catch(() => ({}) as Record<string, { name: string }>)]);
  return own.find(([x]) => x === id)?.[1] ?? world.find(([x]) => x === id)?.[1] ?? here[id]?.name ?? "OpenCities";
}
