// Makes the list of the world's cities that people can ask for, in site/assets/cities. From Natural Earth, which is in the public domain.
// Run it only to update the list: node site/scripts/world-cities.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { LANGUAGES } from "../../packages/opencities/src/builder/languages.mjs";

const FROM = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_10m_populated_places.geojson", to = new URL("../assets/cities/", import.meta.url);
const r = await fetch(FROM);
if (!r.ok) throw new Error(`Natural Earth answered ${r.status}`);
const seen = new Set(), all = (await r.json()).features.map((f) => f.properties).filter((p) => /^Q\d+$/.test(p.WIKIDATAID ?? "") && !/station|historic/i.test(p.FEATURECLA)).sort((a, b) => b.POP_MAX - a.POP_MAX)
  .filter((p) => !seen.has(p.WIKIDATAID) && seen.add(p.WIKIDATAID));
mkdirSync(to, { recursive: true });
// One city on each line: its number at Wikidata, name, region, country and where it is. The largest come first.
const file = (name, lines) => writeFileSync(new URL(`${name}.json`, to), `[\n${lines.map((l) => JSON.stringify(l)).join(",\n")}\n]\n`), english = (p) => p.NAME_EN || p.NAME;
file("en", all.map((p) => [p.WIKIDATAID, english(p), p.ADM1NAME ?? "", /^[A-Z]{2}$/.test(p.ISO_A2) ? p.ISO_A2 : "", +p.LATITUDE.toFixed(2), +p.LONGITUDE.toFixed(2)]));
// In other languages only the names that differ.
for (const l of LANGUAGES) { const names = all.flatMap((p) => { const n = p[`NAME_${l.toUpperCase()}`]; return n && n !== english(p) ? [[p.WIKIDATAID, n]] : []; }); if (names.length) file(l, names); }
console.log(`${all.length} cities`);
