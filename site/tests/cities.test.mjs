import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { hereOf } from "../scripts/cities.mjs";
import { named } from "../src/lib/world.ts";

const world = [["Q1", "Springfield", "Illinois", "US", 39.8, -89.6], ["Q2", "Lisbon", "Lisboa", "PT", 38.72, -9.14], ["Q3", "Springfield", "Missouri", "US", 37.2, -93.3], ["Q4", "Osaka", "Osaka", "JP", 34.69, 135.5]];
const own = new Map([["Q4", "大阪市"], ["Q2", "Lisboa"]]);

test("a city is found by its whole name, in English or the visitor's language", () => {
  assert.deepEqual(named(world, own, "lisboa").map((c) => c.id), ["Q2"]);
  assert.deepEqual(named(world, own, " LISBON ").map((c) => c.name), ["Lisboa"]);
  assert.deepEqual(named(world, own, "大阪市").map((c) => c.id), ["Q4"]);
  assert.deepEqual(named(world, own, "Springfield").map((c) => c.region), ["Illinois", "Missouri"]);
  for (const x of ["", "L", "Lisb", "Gotham"]) assert.deepEqual(named(world, own, x), []);
});
test("a city is on the map by its number, or by its name when it is close", () => {
  const here = hereOf(world, [{ id: "pt/lisbon", name: "Lisbon", center: [38.7, -9.1], wikidata: "Q2", walk: { at: [1, 2] } }, { id: "us/springfield", name: "Springfield", center: [39.8, -89.65] }]);
  assert.deepEqual(here, { Q2: { id: "pt/lisbon", name: "Lisbon", at: [1, 2] }, Q1: { id: "us/springfield", name: "Springfield", at: [39.8, -89.65] } });
});
test("another spelling of a name is still the same city", () => {
  const list = [["Q61", "Washington", "", "US", 38.9, -77.04], ["Q8", "Buri Ram", "", "TH", 15, 103.1], ["Q9", "Hamburg", "", "DE", 53.55, 10]];
  const here = hereOf(list, [{ id: "us/washington", name: "Washington, DC", center: [38.89, -77.02] }, { id: "th/buriram", name: "Buriram", center: [14.99, 103.1] }, { id: "de/wedel", name: "Wedel", center: [53.58, 9.7] }]);
  assert.deepEqual(Object.values(here).map((p) => p.id), ["us/washington", "th/buriram"]);
});
test("the list holds each city once, with a number", () => {
  const folder = new URL("../assets/cities/", import.meta.url), en = JSON.parse(readFileSync(new URL("en.json", folder))), ids = new Set(en.map(([id]) => id));
  assert.equal(ids.size, en.length); assert.ok(en.length > 7000 && en.every(([id, name]) => /^Q\d+$/.test(id) && name));
  for (const f of readdirSync(folder)) assert.ok(JSON.parse(readFileSync(new URL(f, folder))).every(([id, name]) => ids.has(id) && name), f);
});
