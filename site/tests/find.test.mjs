import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { closest, entry, find, nearPlaces, shopList, shopRows, slips } from "../src/lib/find.ts";

const root = new URL("../../places/", import.meta.url), names = (dir) => readdirSync(dir).filter((f) => !f.startsWith("."));
const places = names(root).flatMap((c) => names(new URL(`${c}/`, root)).map((p) => new URL(`${c}/${p}/`, root))).filter((d) => existsSync(new URL("place.json", d))).map((d) => JSON.parse(readFileSync(new URL("place.json", d), "utf8")));
const landmarks = places.flatMap((p) => (p.landmarks ?? []).map((l) => entry(`${l.name}, ${p.name}`, [l.name])));
const first = (q) => find(landmarks, q).found[0];

test("a landmark is found from anywhere, also with a typing mistake", () => {
  for (const q of ["Eiffel Tower", "eiffel", "Eifel Tower", "eifel", "Eiffle Tower", "eiffeltower", "tower eiffel"]) assert.equal(first(q), "Eiffel Tower, Paris", q);
  for (const q of ["statue of libery", "Satue of Liberty"]) assert.equal(first(q), "Statue of Liberty, New York", q);
  assert.equal(first("colloseum"), first("colosseum"));
});
test("short words and numbers must be right", () => {
  const list = ["Maui", "Pier 39", "Rome", "Bari"].map((n) => entry(n, [n]));
  for (const q of ["main", "pier 38", "pari", "xome"]) assert.deepEqual(find(list, q).found, [], q);
  // Two letters that changed places are clear enough.
  assert.deepEqual(find(list, "rmoe").found, ["Rome"]);
});
test("a name that fits as typed keeps near misses out", () => {
  const list = ["Marken Hall", "Market Hall", "The Market", "Market"].map((n) => entry(n, [n]));
  assert.deepEqual(find(list, "market"), { found: ["Market", "Market Hall", "The Market"], exact: true });
  assert.deepEqual(find(list, "markat", false).found, []);
});
test("places are found with a mistake, by their own names only", () => {
  const ids = (q) => nearPlaces(places, q).map((p) => p.id);
  for (const [q, id] of [["bostn", "us/boston"], ["Chigaco", "us/chicago"], ["Reykjavk", "is/reykjavik"], ["san fransisco", "us/san-francisco"], ["newyork", "us/new-york"]]) if (places.some((p) => p.id === id)) assert.equal(ids(q)[0], id, q);
  assert.deepEqual(ids("germny"), []);
});
test("scripts without spaces fit in the middle of a name", () => {
  const list = [entry("tower", ["東京タワー"])];
  assert.deepEqual(find(list, "タワー").found, ["tower"]);
});
test("counts mistakes in the beginning of a word", () => {
  assert.equal(slips("eifel", "eiffel", 1), 1);
  assert.equal(slips("starbcuks", "starbucks", 2), 1);
  assert.equal(slips("harrods", "harrisons", 1), null);
});
test("shops keep their names, kinds and spots in the small file", () => {
  const shops = [{ name: "B", kind: "cafe", at: [40.77403, -73.95976] }, { name: "A", kind: "bar", at: [40.7, -74] }, { name: "B", kind: "cafe", at: [40.75125, -73.97321] }];
  const rows = shopRows(JSON.parse(JSON.stringify(shopList(shops))));
  assert.deepEqual(rows, [{ name: "A", kind: "bar", spots: [[40.7, -74]] }, { name: "B", kind: "cafe", spots: [[40.77403, -73.95976], [40.75125, -73.97321]] }]);
  assert.deepEqual(closest(rows[1].spots, [40.7512, -73.973]), [40.75125, -73.97321]);
});
test("a large city's shops are searched within a few frames", () => {
  const { shops } = JSON.parse(readFileSync(new URL("fr/paris/street.json", root), "utf8")), list = shopRows(shopList(shops)).map((s) => entry(s.name, [s.name]));
  const start = performance.now();
  for (const q of ["starbcuks", "boulangerei", "monoprx"]) assert.ok(find(list, q).found.length, q);
  assert.ok((performance.now() - start) / 3 < 250);
});
