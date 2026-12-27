// The Old Bushmills Distillery: the dark stone warehouse, the long range with its name on the roof, the two kilns with their pagodas, and the whitewashed gables by the car park. Where they stand comes from OpenStreetMap, and how high their eaves and ridges are from Northern Ireland's laser scan of 2010. Windows, doors and letters follow openly licensed photos on Wikimedia Commons, and the backs are guesses.
// Run with: node site/scripts/art/bushmills-distillery.mjs places/gb/causeway-coast, after npm run new.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { TOWNS } from "../../../packages/opencities/src/builder/causeway.mjs";
import { lightOf, painted, putPainted, unitOf } from "./painted.mjs";
import { around } from "./scan-ground.mjs";

const { cos, hypot, max, min, PI, sin } = Math, folder = process.argv[2], read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8"));
const HOME = [55.2023, -6.519], map = around(HOME, read("place.json").center), land = map.land(read("scene.json").hills), AT = [-32, -34], base = land(AT);
const BASALT = [104, 91, 78], BROWN = [122, 88, 70], WHITE = [232, 230, 222], SLATE = [62, 63, 66], TILES = [92, 74, 62], LEAD = [150, 152, 152], BRICK = [142, 88, 66], RED = [104, 30, 28], DARK = [44, 40, 40], LETTER = [240, 239, 232];

/** Each letter as lines on a grid 4 wide and 6 high. */
const FONT = { O: [[1, 0, 3, 0, 4, 1.5, 4, 4.5, 3, 6, 1, 6, 0, 4.5, 0, 1.5, 1, 0]], L: [[0, 6, 0, 0, 3.6, 0]], D: [[0, 0, 0, 6, 2.4, 6, 4, 4.4, 4, 1.6, 2.4, 0, 0, 0]], B: [[0, 0, 0, 6, 2.8, 6, 3.7, 4.6, 2.8, 3.2, 0, 3.2], [2.8, 3.2, 4, 1.7, 2.9, 0, 0, 0]], U: [[0, 6, 0, 1.4, 1, 0, 3, 0, 4, 1.4, 4, 6]], S: [[4, 5, 3, 6, 1, 6, 0, 4.8, 1, 3.4, 3, 2.7, 4, 1.4, 3, 0, 1, 0, 0, 1]], H: [[0, 0, 0, 6], [4, 0, 4, 6], [0, 3, 4, 3]], M: [[0, 0, 0, 6, 2, 2.4, 4, 6, 4, 0]], I: [[2, 0, 2, 6]], T: [[0, 6, 4, 6], [2, 6, 2, 0]], E: [[3.7, 0, 0, 0, 0, 6, 3.7, 6], [0, 3.1, 3, 3.1]], R: [[0, 0, 0, 6, 2.9, 6, 4, 4.6, 2.9, 3, 0, 3], [2, 3, 4, 0]], Y: [[0, 6, 2, 3, 4, 6], [2, 3, 2, 0]], C: [[4, 5, 3, 6, 1, 6, 0, 4.5, 0, 1.5, 1, 0, 3, 0, 4, 1]], o: [[1, 0, 2.4, 0, 3.2, 1, 3.2, 2.6, 2.4, 3.6, 1, 3.6, 0.2, 2.6, 0.2, 1, 1, 0]], '"': [[1.2, 6, 1, 4.6], [2.6, 6, 2.4, 4.6]] };

function draw(fine) {
  const g = painted(), to = ([x, y, h]) => [x - AT[0], h - base, -(y - AT[1])], less = (a, b) => a.map((v, j) => v - b[j]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  /** A flat shape whose corners run counterclockwise as seen from outside. */
  const face = (kind, color, ...q) => { const p = q.map(to), n = unitOf(cross(less(p[1], p[0]), less(p[2], p[0]))); for (let i = 1; i + 1 < p.length; i++) g.tri(kind, [p[0], n, color], [p[i], n, color], [p[i + 1], n, color]); };
  /** A wall between two spots with the outside on its right, and what goes on it: `s` meters along, `h` above the sea. */
  const wall = (a, b, low, high, kind, color) => {
    const long = hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], out = [u[1], -u[0]], on = (s, h, off = 0) => [a[0] + u[0] * s + out[0] * off, a[1] + u[1] * s + out[1] * off, h];
    face(kind, color, on(0, low), on(long, low), on(long, high), on(0, high));
    return { long, on, panel: (kind2, color2, s, h, wide, tall, off = 0.03, arch = 0) => { const w = wide / 2; face(kind2, color2, on(s - w, h, off), on(s + w, h, off), on(s + w, h + tall, off), ...(arch ? [on(s, h + tall + arch, off)] : []), on(s - w, h + tall, off)); } };
  };
  /** Words along a slope: `from` is their lower left corner, `along` the way they run, `up` the way the slope rises. */
  const words = (text, from, along, up, tall, wide = tall * 0.72) => {
    if (!fine) return; const n = unitOf(cross([along[0], along[2], -along[1]], [up[0], up[2], -up[1]])), lift = [n[0], -n[2], n[1]], k = tall / 6, t = tall * 0.085, at = (x, y) => from.map((v, j) => v + along[j] * x + up[j] * y + lift[j] * 0.07);
    [...text].forEach((c, i) => { for (const line of FONT[c] ?? []) for (let j = 0; j + 3 < line.length; j += 2) { const [x0, y0, x1, y1] = line.slice(j, j + 4).map((v) => v * k), l = hypot(x1 - x0, y1 - y0) || 1, [dx, dy] = [((x1 - x0) / l) * t, ((y1 - y0) / l) * t], o = i * wide, s = (wide * 0.82) / tall / 0.667; face("render", LETTER, at(o + (x0 - dx + dy) * s, y0 - dy - dx), at(o + (x1 + dx + dy) * s, y1 + dy - dx), at(o + (x1 + dx - dy) * s, y1 + dy + dx), at(o + (x0 - dx - dy) * s, y0 - dy + dx)); } });
  };
  /** A building with one ridge from `a` to `b`. `hip` is how far the ridge stops short of each end: 0 leaves a gable. */
  const house = ({ a, b, half, low, eaves, ridge, hip = [0, 0], kind, color, roof = SLATE, over = 0.2 }) => {
    const long = hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], n = [-u[1], u[0]], at = (s, w, h) => [a[0] + u[0] * s + n[0] * w, a[1] + u[1] * s + n[1] * w, h], xy = (s, w) => at(s, w).slice(0, 2);
    const walls = [wall(xy(0, -half), xy(long, -half), low, eaves, kind, color), wall(xy(long, -half), xy(long, half), low, eaves, kind, color), wall(xy(long, half), xy(0, half), low, eaves, kind, color), wall(xy(0, half), xy(0, -half), low, eaves, kind, color)];
    if (!hip[0]) face(kind, color, at(0, half, eaves), at(0, -half, eaves), at(0, 0, ridge)); if (!hip[1]) face(kind, color, at(long, -half, eaves), at(long, half, eaves), at(long, 0, ridge));
    const fall = ((ridge - eaves) / half) * over, w = half + over, e = eaves - fall + 0.05, s0 = -over, s1 = long + over, r0 = hip[0] || -over, r1 = long - (hip[1] || -over), top = ridge + 0.05;
    face("slate", roof, at(s0, -w, e), at(s1, -w, e), at(r1, 0, top), at(r0, 0, top)); face("slate", roof, at(s1, w, e), at(s0, w, e), at(r0, 0, top), at(r1, 0, top));
    if (hip[0]) face("slate", roof, at(s0, w, e), at(s0, -w, e), at(r0, 0, top)); if (hip[1]) face("slate", roof, at(s1, -w, e), at(s1, w, e), at(r1, 0, top));
    return { walls, at, long };
  };
  const window = (w, s, h, wide, tall, brick = BRICK) => { if (!fine) return; if (brick) { w.panel("brick", brick, s, h - 0.12, wide + 0.55, tall + 0.24, 0.02, 0.3); } w.panel("render", RED, s, h, wide, tall, 0.05, 0.14); w.panel("render", DARK, s, h + tall * 0.52, wide * 0.86, 0.07, 0.07); };

  // The warehouse: a hipped roof over five windows, and a flat one behind a black parapet over three.
  const [NW, NE, SE, SW] = [[-38.2, -46.6], [-27, -46.9], [-27.8, -71.1], [-39, -70.7]], mix = (p, q, t) => p.map((v, j) => v + (q[j] - v) * t), W = mix(NW, SW, 0.38), E = mix(NE, SE, 0.38), low = 17.4, eaves = 31.3;
  const front = wall(NW, SW, low, eaves, "ashlar", BASALT), end = wall(SW, SE, low, eaves, "ashlar", BASALT), back = wall(SE, NE, low, eaves, "ashlar", BASALT), north = wall(NE, NW, low, eaves, "ashlar", BASALT);
  for (const [a, b] of [[NE, NW], [NW, W], [W, E], [E, NE]]) wall(a, b, eaves, eaves + 1.05, "metal", [34, 34, 36]);
  face("lead", [96, 98, 100], [...NW, eaves + 0.9], [...W, eaves + 0.9], [...E, eaves + 0.9], [...NE, eaves + 0.9]);
  { const top = 34.5, m = (p, q, t, h) => [...mix(p, q, t), h], r0 = m(mix(W, E, 0.5), mix(SW, SE, 0.5), 0.3, top), r1 = m(mix(W, E, 0.5), mix(SW, SE, 0.5), 0.72, top), at = (p) => [...p, eaves + 0.05];
    face("slate", SLATE, at(W), at(SW), r1, r0); face("slate", SLATE, at(SW), at(SE), r1); face("slate", SLATE, at(SE), at(E), r0, r1); face("slate", SLATE, at(E), at(W), r0);
    const u = unitOf([SW[0] - W[0], SW[1] - W[1], 0]), foot = mix(W, SW, 0.5), ridge = mix(mix(W, E, 0.5), mix(SW, SE, 0.5), 0.5), up = unitOf([ridge[0] - foot[0], ridge[1] - foot[1], top - eaves]);
    for (const [text, high, tall, wide] of [["DISTILLERY Co", 0.45, 1.25, 1], ['"BUSHMILLS"', 2.35, 1.25, 1], ["OLD", 4.25, 1.15, 1]]) words(text, [...foot, eaves + 0.05].map((v, j) => v + u[j] * (-text.length * wide) / 2 + up[j] * high), u, up, tall, wide); }
  for (const [w, sides] of [[front, 1], [back, -1]]) for (const h of [20.2, 23.6, 26.7, 29.7]) for (let i = 0; i < 8; i++) { const s = i < 3 ? 1.7 + i * 2.9 : 11.2 + (i - 3) * 2.9; window(w, sides > 0 ? s : w.long - s, h, 1.05, 0.85); }
  for (const h of [22.9, 26, 29]) for (const s of [2, 5.6, 9.2]) window(end, s, h, 0.8, 1.6); if (fine) { end.panel("render", RED, 5.6, 18.6, 1.3, 2.3); end.panel("render", RED, 9.2, 19, 0.8, 1.5); front.panel("metal", DARK, 9.6, low, 0.14, eaves - low, 0.12); front.panel("metal", DARK, front.long - 0.3, low, 0.14, eaves - low, 0.12); }

  // The long range behind it, with the distillery's name on the side of the roof that faces the car park.
  const range = house({ a: [-39, -13.4], b: [18, -18], half: 7.1, low: 17, eaves: 27.1, ridge: 32.3, kind: "brick", color: BROWN });
  { const p = range.at(0, -7.1, 27.1), q = range.at(1, -7.1, 27.1), r = range.at(0, 0, 32.3), u = unitOf(less(q, p)), up = unitOf(less(r, p)); words('"OLD BUSHMILLS" DISTILLERY Co', p.map((v, j) => v + u[j] * 14 + up[j] * 5.2), u, up, 1.7, 1.3);
    if (fine) for (let i = 0; i < 6; i++) { const c = p.map((v, j) => v + u[j] * (11 + i * 7.6) + up[j] * 3.2 + (j === 2 ? 0.08 : 0)); face("glass", [120, 136, 146], c, c.map((v, j) => v + u[j] * 0.7), c.map((v, j) => v + u[j] * 0.7 + up[j]), c.map((v, j) => v + up[j])); } }
  for (let i = 0; i < 14; i++) { const s = 6 + i * 3.6; window(range.walls[0], s, 24.6, 0.9, 1); window(range.walls[2], range.walls[2].long - s, 24.6, 0.9, 1); }

  // Two kilns, whose steep roofs sweep up to a pagoda each. They let out the smoke of the peat.
  const tier = (c, turn, r0, h0, r1, h1, kind, color) => { const at = (r, h, i) => { const a = turn + PI / 4 + (i * PI) / 2, d = r * Math.SQRT2; return [c[0] + cos(a) * d, c[1] + sin(a) * d, h]; }; for (let i = 0; i < 4; i++) { const q = [at(r0, h0, i), at(r0, h0, i + 1), at(r1, h1, i + 1), at(r1, h1, i)]; face(kind, color, ...(r1 < 0.02 ? q.slice(0, 3) : q)); } };
  for (const c of [[-43, -9.4], [-41.8, -19]]) {
    const turn = -0.08; tier(c, turn, 4.7, 16, 4.7, 27, "brick", BROWN);
    [[4.95, 26.9], [3.7, 28.3], [2.75, 29.8], [2.05, 31.5], [1.7, 33.2]].reduce((a, b) => { tier(c, turn, a[0], a[1], b[0], b[1], "slate", SLATE); return b; });
    tier(c, turn, 1.95, 33.2, 1.95, 33.5, "render", LEAD); tier(c, turn, 1.95, 33.5, 1.6, 33.55, "render", LEAD); tier(c, turn, 1.6, 33.5, 1.6, 34.3, "render", DARK); tier(c, turn, 1.8, 34.05, 1.8, 34.3, "render", LEAD);
    [[2.75, 34.3], [1.75, 34.75], [0.95, 35.4], [0.4, 36], [0.05, 36.3]].reduce((a, b) => { tier(c, turn, a[0], a[1], b[0], b[1], "render", LEAD); return b; }); tier(c, turn, 1.6, 34.29, 2.75, 34.29, "render", DARK);
    if (fine) { tier(c, turn, 0.05, 36.2, 0.05, 37, "metal", DARK); tier(c, turn, 0.05, 36.95, 0.22, 37.15, "metal", DARK); tier(c, turn, 0.22, 37.15, 0.01, 37.4, "metal", DARK); }
  }

  // The whitewashed buildings: the tall gable by the car park, two small ones beside it, and the twin roofs behind.
  const big = house({ a: [-67.2, -45], b: [-72, -16.7], half: 7.4, low: 15, eaves: 25, ridge: 29.6, kind: "render", color: WHITE });
  const left = house({ a: [-56.4, -38.6], b: [-58.4, -18], half: 3.5, low: 16, eaves: 22.4, ridge: 25.4, kind: "render", color: WHITE }), right = house({ a: [-48.9, -38.2], b: [-50.8, -18], half: 4, low: 16, eaves: 22.6, ridge: 26.4, kind: "render", color: WHITE });
  house({ a: [-76.4, -6.8], b: [-47.5, -3.2], half: 5.3, low: 14, eaves: 24, ridge: 27.1, kind: "render", color: WHITE }); house({ a: [-73, -17.6], b: [-47.5, -14.8], half: 5.6, low: 14, eaves: 24.6, ridge: 27.3, kind: "render", color: WHITE });
  // The low one in front of the long range, under brown tiles.
  const shop = house({ a: [-36, -33.7], b: [-15, -34.4], half: 5, low: 17.5, eaves: 21.8, ridge: 24.3, kind: "render", color: WHITE, roof: TILES });
  if (fine) {
    big.walls[3].panel("render", DARK, 11.4, 17.2, 1.7, 2.3); big.walls[3].panel("render", [120, 122, 124], 11, 19.7, 3, 0.12, 0.3);
    right.walls[3].panel("render", RED, 3, 17.6, 1.5, 2, 0.03, 0.5); left.walls[3].panel("render", DARK, 3.6, 17.8, 1, 1.9);
    for (let i = 0; i < 6; i++) if (i !== 3) { shop.walls[0].panel("render", DARK, 2.2 + i * 3.3, 19.6, 1.1, 1.2); } shop.walls[0].panel("render", RED, 12.1, 18.4, 1.5, 2.4);
    for (let i = 0; i < 6; i++) big.walls[2].panel("render", DARK, 3 + i * 4.3, 21.5, 0.9, 1.1);
  }
  return g;
}
const full = draw(true), far = draw(false);
console.log(`${full.count().toLocaleString("en")} triangles, ${far.count()} from far away`);
await putPainted(folder, { id: "old-bushmills-distillery", name: "Old Bushmills Distillery", building: "w177041929", at: map.spot(AT), by: "jasoncartwright", replaces: ["w438847793", "w438847815", "w708592442", "w708592443", "w708592441"], open: true, source: TOWNS.url, license: "ODbL-1.0", notes: "Drawn in code by site/scripts/art/bushmills-distillery.mjs. Outlines come from OpenStreetMap, and the heights of eaves and ridges from the laser scan of 2010. Windows and letters follow photos on Wikimedia Commons. The backs are guesses." }, { full, small: full, light: lightOf(far) });
