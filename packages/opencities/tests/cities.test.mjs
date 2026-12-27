import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { CITIES, surfacePassages, typicalRoofIn } from "../src/builder/records.mjs";
import { project } from "../src/builder/geo.mjs";

const at = (path) => new URL(path, import.meta.url), files = readdirSync(at("../src/builder/cities/")).filter((f) => f.endsWith(".mjs"));

test("each city's file is named after its place, and its box holds that place", async () => {
  assert.equal(files.length, CITIES.length);
  for (const f of files) {
    const { default: city } = await import(at(`../src/builder/cities/${f}`)), [, country, place] = /^([a-z]{2})-(.+)\.mjs$/.exec(f), [s, w, n, e] = city.box;
    const { center: [lat, lon] } = JSON.parse(readFileSync(at(`../../../places/${country}/${place}/place.json`), "utf8"));
    assert.ok(lat > s && lat < n && lon > w && lon < e, `${f}: its box doesn't hold ${place}`);
  }
});
test("no two cities' boxes overlap, so it never matters which is read first", () => {
  for (const [i, { box: [s, w, n, e] }] of CITIES.entries()) for (const { box: [a, b, c, d] } of CITIES.slice(i + 1)) assert.ok(s >= c || a >= n || w >= d || b >= e, `[${[s, w, n, e]}] overlaps [${[a, b, c, d]}]`);
});

test("Seoul estimates tiled roofs only for low houses in the lanes", () => {
  const center = [37.5745, 126.987], roof = typicalRoofIn(center);
  const house = { n: 42, size: 100, box: [-10, -10, 10, 10], ring: [[-10, -10], [10, -10], [10, 10], [-10, 10]], t: { building: "house" } };
  for (const at of [[37.5735, 126.9898], [37.582, 126.984]]) {
    const p = project(at);
    assert.ok(roof(house, p)[2]);
    assert.equal(roof({ ...house, t: { building: "house", "roof:shape": "flat" } }, p), undefined);
    assert.equal(roof({ ...house, how: 2, height: 14 }, p), undefined);
  }
  assert.equal(roof(house, project(center)), undefined);
});

test("Nakwon streets run at grade without opening unrelated tunnels", () => {
  const streets = [517318140, 1].map((id) => ({ id, tags: { highway: "primary", tunnel: "yes", layer: "-1" } }));
  surfacePassages([37.5745, 126.987], streets);
  assert.deepEqual(streets[0].tags, { highway: "primary" });
  assert.equal(streets[1].tags.tunnel, "yes");
});
