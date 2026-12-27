import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { groundOf } from "../src/engine/hills.ts";
import { solidsOf } from "../src/engine/pick.ts";
import { worldOf } from "../src/engine/explore/collide.ts";
import { cornersOf, mount, onPost, outsideOf, stripOf } from "../src/engine/explore/plates.ts";
import { AMSTERDAM, LONDON, NEW_YORK, PARIS, PLATED } from "../src/engine/explore/plate-styles.ts";
import { roadsOf } from "../src/engine/explore/roads.ts";
import { roadFactsOf } from "../src/engine/road-facts.ts";
import { project } from "../src/builder/geo.mjs";

test("the kind of street has its own line in Paris", () => { assert.deepEqual(PARIS.lines("Rue des Écouffes"), ["RUE", "DES ÉCOUFFES"]); assert.deepEqual(PARIS.lines("Sous le Pont"), ["", "SOUS LE PONT"]); });
test("a long name takes two lines", () => {
  assert.deepEqual(PARIS.lines("Rue des Hospitalières Saint-Gervais"), ["RUE", "DES HOSPITALIÈRES", "SAINT-GERVAIS"]);
  assert.deepEqual(PARIS.lines("Rue des Hospitalières-Saint-Gervais"), ["RUE", "DES HOSPITALIÈRES-", "SAINT-GERVAIS"]);
  assert.deepEqual(PARIS.lines("Rue Vieille du Temple"), ["RUE", "VIEILLE", "DU TEMPLE"]);
  assert.deepEqual(PARIS.lines("Rue Constantinopolitaine"), ["RUE", "CONSTANTINOPOLITAINE"], "one word stays whole");
  assert.deepEqual(LONDON.lines("Albert Street"), ["ALBERT", "STREET"]);
  assert.deepEqual(LONDON.lines("Strand"), ["STRAND"]);
  assert.deepEqual(AMSTERDAM.lines("Bellamydwarsstraat"), ["BELLAMYDWARS", "STRAAT"], "a long Dutch word goes on without a hyphen");
  assert.deepEqual(AMSTERDAM.lines("Kalverstraat"), ["KALVERSTRAAT"]);
});
test("New York writes names short, but not when that would lose the name", () => {
  const short = { "West 42nd Street": "W 42 St", "5th Avenue": "5 Av", "West Street": "West St", "North End Avenue": "North End Av", "West Broadway": "W Broadway", "Park Avenue South": "Park Av S", "Avenue of the Americas": "Avenue of the Americas", "West 155th Street (surface)": "W 155 St", Broadway: "Broadway" };
  for (const [name, on] of Object.entries(short)) assert.deepEqual(NEW_YORK.lines(name), [on]);
});
test("four posts at a crossing, each with both names and off both streets", () => {
  const roads = [[12, -100, 0, 0, 0, 100, 0], [8, 0, -100, 0, 0, 0, 100]], all = cornersOf(roads, (i) => ["Main Street", "Oak Street"][i], undefined, undefined, true).all();
  assert.equal(all.length, 8);
  assert.equal(new Set(all.map((c) => `${c.post.x},${c.post.z}`)).size, 4);
  for (const { post, name } of all) { assert.ok(Math.abs(post.z) > 6 && Math.abs(post.x) > 4); assert.equal(Math.abs(name === "Main Street" ? post.dx : post.dz), 1); }
});
test("a street goes on into the next piece with its name, and not around a bend or into another street", () => {
  const ends = (next, name = "Main Street") => { const c = cornersOf([[8, 0, 0, 10, 0], [8, 0, -100, 0, 0, 0, 100], [8, 10, 0, ...next]], (i) => ["Main Street", "Oak Street", name][i]).all().find((q) => q.name === "Main Street" && q.line[0].x === 0); return c.line.at(-1); };
  assert.deepEqual(ends([200, 0]), { x: 100, z: -0 });
  assert.equal(ends([10, 200]).x, 5);
  assert.equal(ends([200, 0], "Elm Street").x, 5);
});
test("no plates where nothing meets", () => {
  const names = (i) => (i < 2 ? "Rue A" : undefined);
  assert.equal(cornersOf([[6, 0, 0, 200, 0], [6, 200, 0, 400, 0]], names).all().length, 0);
  // Two ways from the crossing, on both sides of the street.
  assert.equal(cornersOf([[6, 0, 0, 200, 0], [6, 200, 0, 400, 0], [6, 200, 0, 200, 300]], names).all().length, 4);
  assert.equal(cornersOf([[6, 0, 0, 200, 0], [6, 200, 0, 400, 0], [6, 200, 0, 200, 300]], names, (p) => p.x < 90).all().length, 0, "only the part of the city that has plates");
  assert.equal(cornersOf([[6, 0, 0, 200, 0], [6, 200, 0, 200, 300]], (i) => ["Pont A", undefined][i], undefined, PARIS.bare).all().length, 0, "a bridge has no houses");
});

for (const id of Object.keys(PLATED)) test(`plates in ${id} are on outside walls beside their own street`, () => {
  const read = (f) => JSON.parse(readFileSync(new URL(`../../../places/${id}/${f}`, import.meta.url), "utf8")), scene = read("scene.json"), place = read("place.json"), facts = roadFactsOf(read("road-facts.json"), scene), nameOf = (i) => facts.road(i)?.name, ground = groundOf(scene.hills);
  const world = worldOf(solidsOf(scene, ground, true), ground, scene.decks ?? []), { style, not } = PLATED[id], { to } = project(place.center), spot = ([lat, lon]) => { const [x, y] = to({ lat, lon }); return [x / 2, -y / 2]; };
  // One corner in every few, because London has 60,000.
  const all = cornersOf(scene.roads, nameOf, outsideOf(not?.map((ring) => ring.map(spot))), style.bare, style.post).all(), corners = all.filter((_, i) => i % Math.ceil(all.length / 3000) === 0), net = roadsOf(scene.roads), plates = corners.map((c) => (c.post ? onPost(world, net, c, style) : mount(world, c, style))).filter(Boolean);
  assert.ok(plates.length > corners.length * 0.2, `${plates.length} of ${corners.length}`);
  let astray = 0;
  for (const p of plates) {
    assert.ok(Math.abs(Math.hypot(p.nx, p.nz) - 1) < 1e-6);
    // The street is in front of the plate, and never behind it.
    const x = p.x + p.nx * 2, z = p.z + p.nz * 2;
    if (![...net.near(x, z, 18)].some((q) => nameOf(q.road) === p.name && net.away(q, x, z) < q.width / 2 + 13)) astray++;
  }
  assert.equal(astray, 0);
});
test("plates are over the shopfronts, on one line at each building", () => {
  assert.ok(Math.abs(stripOf({ low: 20, high: 40 }, 20) - 24.1) < 1e-9);
  assert.equal(stripOf({ low: 20, high: 40 }, 20.8), stripOf({ low: 20, high: 40 }, 20), "a sloping street keeps the line");
  assert.ok(stripOf({ low: 20, high: 40 }, 23) > 25.4, "one floor up where the street is much higher");
});
test("plates at a corner are as close to it, and as high", () => {
  // Two streets of 6 m that cross, with a house of 20 m in the corner 5 m from both, on a slope.
  const ring = [[5, -5], [45, -5], [45, -45], [5, -45]].map(([x, z]) => ({ x, y: -z })), house = { id: "", ring, low: 0, high: 20, box: { min: { x: 5, z: -45 }, max: { x: 45, z: -5 } } };
  const names = (i) => ["Rue A", "Rue B"][i], world = worldOf([house], (x) => x / 60, []);
  const [a, b] = cornersOf([[12, 0, 0, 200, 0], [12, 0, 0, 0, 200]], names).all().map((c) => mount(world, c, PARIS)).filter(Boolean);
  assert.equal(a.y, b.y);
  const off = (p) => Math.hypot(p.x - 5, p.z + 5) - p.wide / 2;
  assert.ok(off(a) > 0.34 && off(a) < 0.45 && off(b) > 0.34 && off(b) < 0.45, `${off(a)} ${off(b)}`);
});
