import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/** Letters only, so "Buri Ram" is Buriram and "Qui Nhơn" is Quy Nhon. */
const plain = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "").replaceAll("y", "i");
const apart = ([a, b], [c, d]) => Math.hypot(a - c, (b - d) * Math.cos((a * Math.PI) / 180)) * 111.32;
/** Which of the world's cities are on the map: by their number at Wikidata, by the same name within 25 km, or by a name that begins with the other within 10 km, as in "Washington, DC". */
export function hereOf(world, places) {
  const here = {}, names = places.map((p) => ({ p, name: plain(p.name) })), numbers = new Map(places.filter((p) => p.wikidata).map((p) => [p.wikidata, p]));
  for (const [id, name, , , lat, lon] of world) { const n = plain(name), near = (km) => ({ p }) => apart([lat, lon], p.center) < km, p = numbers.get(id) ?? names.find((x) => x.name === n && near(25)(x))?.p ?? names.find((x) => (x.name.startsWith(n) || n.startsWith(x.name)) && near(10)(x))?.p; if (p) here[id] = { id: p.id, name: p.name, at: p.walk?.at ?? p.center }; }
  return here;
}
/** Sends the list of cities that people can ask for: one file for each language, without those that are here. `here.json` says where those are, for the emails. */
export function sendCities(from, to, places) {
  const read = (f) => JSON.parse(readFileSync(join(from, f), "utf8")), world = read("en.json"), here = hereOf(world, places);
  mkdirSync(to, { recursive: true });
  for (const f of readdirSync(from)) writeFileSync(join(to, f), JSON.stringify(read(f).filter(([id]) => !here[id]).map((c) => (f === "en.json" ? c.slice(0, 4) : c))));
  writeFileSync(join(to, "here.json"), JSON.stringify(here));
}
