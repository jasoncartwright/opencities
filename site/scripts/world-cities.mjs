// Makes the list of the world's cities that people can ask for, in site/assets/cities. From Natural Earth, which is in the public domain,
// and from Wikidata (CC0): the large cities and capitals that Natural Earth lacks, their other names, and names that Natural Earth has wrong.
// Run it only to update the list: node site/scripts/world-cities.mjs
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { LANGUAGES } from "../../packages/opencities/src/builder/languages.mjs";
import { getJson } from "../../packages/opencities/src/builder/net.mjs";
import { plain } from "../src/lib/brand.ts";

const FROM = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_10m_populated_places.geojson", to = new URL("../assets/cities/", import.meta.url);
/** Cities with more than 500,000 people and capitals that Natural Earth doesn't have, by their number at Wikidata. */
const MORE = readFileSync(new URL("more-cities.txt", import.meta.url), "utf8").trim().split(/\s+/);
/** Cities that have a village's, a state's or an old name in Natural Earth, such as "Pochinki" for Cuttack. Their names come from Wikidata. */
const WRONG = new Set("Q71323 Q200805 Q273014 Q223587 Q207324 Q1023116 Q193802 Q675568 Q580649 Q40194 Q366010 Q2162128 Q1520 Q61089".split(" "));
/** A second entry for Mazatlán, with the number of a village. */
const TWICE = "Q3311957";
/** From this size on, a city is found by its other names too. */
const LARGE = 500_000;

const all = (await getJson(FROM)).features.map((f) => f.properties).filter((p) => /^Q\d+$/.test(p.WIKIDATAID ?? "") && p.WIKIDATAID !== TWICE && !/station|historic/i.test(p.FEATURECLA)).sort((a, b) => b.POP_MAX - a.POP_MAX), seen = new Set();
const cities = all.filter((p) => !seen.has(p.WIKIDATAID) && seen.add(p.WIKIDATAID)).map((p) => ({
  id: p.WIKIDATAID, name: p.NAME_EN || p.NAME, region: p.ADM1NAME ?? "", country: /^[A-Z]{2}$/.test(p.ISO_A2) ? p.ISO_A2 : "", at: [p.LATITUDE, p.LONGITUDE], people: p.POP_MAX, large: p.POP_MAX >= LARGE || /^Admin-0 capital/.test(p.FEATURECLA),
  names: Object.fromEntries(LANGUAGES.map((l) => [l, p[`NAME_${l.toUpperCase()}`]]).filter(([, n]) => n)), also: [p.NAME, ...(p.NAMEALT ?? "").split("|")],
}));

const SPEAKS = { zh: ["zh-hans", "zh-cn", "zh"], pt: ["pt-br", "pt"] };
/** What Wikidata says about some things, 50 at a time. One request after the other, because it turns away those who ask for much at once. */
async function ask(ids, props) {
  const out = {};
  for (let i = 0; i < ids.length; i += 50) Object.assign(out, (await getJson(`https://www.wikidata.org/w/api.php?${new URLSearchParams({ action: "wbgetentities", ids: ids.slice(i, i + 50).join("|"), props, languages: ["en", "mul", ...LANGUAGES.flatMap((l) => SPEAKS[l] ?? l)].join("|"), format: "json" })}`)).entities);
  return out;
}
const said = (e, languages) => languages.map((l) => e.labels?.[l]?.value).find(Boolean), english = (e) => said(e, ["en", "mul"]);
const value = (e, key) => { const c = (e.claims?.[key] ?? []).filter((x) => x.rank !== "deprecated" && x.mainsnak.datavalue); return (c.find((x) => x.rank === "preferred") ?? c.at(-1))?.mainsnak.datavalue.value; };

const listed = new Set(cities.map((c) => c.id)), twice = MORE.filter((id, i) => listed.has(id) || MORE.indexOf(id) !== i);
if (twice.length) throw new Error(`Natural Earth has these already: ${twice.join(" ")}`);
const added = await ask(MORE, "labels|aliases|claims"), around = await ask([...new Set(Object.values(added).flatMap((e) => [value(e, "P131")?.id, value(e, "P17")?.id]).filter(Boolean))], "labels|claims");
for (const id of MORE) {
  const e = added[id], at = value(e, "P625"), name = english(e);
  if (!name || !at) throw new Error(`Wikidata has no name or no place for ${id}`);
  const region = around[value(e, "P131")?.id], land = around[value(e, "P17")?.id];
  cities.push({ id, name, region: (region && english(region)) ?? "", country: (land && value(land, "P297")) ?? "", at: [at.latitude, at.longitude], people: Number(value(e, "P1082")?.amount ?? 0), large: true, names: {}, also: [] });
}
cities.sort((a, b) => b.people - a.people);

const large = cities.filter((c) => c.large || WRONG.has(c.id)), known = await ask(large.map((c) => c.id), "labels|aliases");
for (const c of large) {
  const e = known[c.id];
  if (!e || !english(e)) continue;
  if (WRONG.has(c.id)) Object.assign(c, { name: english(e), names: {} });
  for (const l of LANGUAGES) c.names[l] ??= said(e, SPEAKS[l] ?? [l]);
  c.also.push(english(e), c.name.replace(/ (City|District)$/, ""), ...(e.aliases?.en ?? []).map((a) => a.value), ...(e.aliases?.mul ?? []).map((a) => a.value));
}

mkdirSync(to, { recursive: true });
// One city on each line: its number at Wikidata, name, region, country and where it is. The largest come first.
const file = (name, lines) => writeFileSync(new URL(`${name}.json`, to), `[\n${lines.map((l) => JSON.stringify(l)).join(",\n")}\n]\n`);
file("en", cities.map((c) => [c.id, c.name, c.region, c.country, ...c.at.map((x) => +x.toFixed(2))]));
// In other languages only the names that differ.
for (const l of LANGUAGES) file(l, cities.flatMap((c) => (c.names[l] && c.names[l] !== c.name ? [[c.id, c.names[l]]] : [])));
// Other names that people may type, such as Bombay. Only ones that read as names, and each once.
file("also", cities.flatMap((c) => {
  const has = new Set([plain(c.name)]), more = c.also.filter((n) => { const p = plain(n ?? ""); return p.length > 2 && n.length < 40 && !/[,()]/.test(n) && !has.has(p) && has.add(p); });
  return more.length ? [[c.id, ...more]] : [];
}));
console.log(`${cities.length} cities, ${MORE.length} of them from Wikidata`);
