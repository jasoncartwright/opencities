// The Dark Hedges: old beeches on both sides of Bregagh Road, whose branches meet over it. The road and the length of the rows come from OpenStreetMap. The trunks and branches are drawn in code, after openly licensed photos on Wikimedia Commons: no open survey shows where each tree stands. Their leaves are the map's own trees, so they look like the others near and far.
// Run with: node site/scripts/art/dark-hedges.mjs places/gb/causeway-coast, after npm run new, which makes trees.bin again.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { ROUND, withShape } from "../../../packages/opencities/src/engine/tree-shapes.mjs";
import { lightOf, painted, putPainted, unitOf } from "./painted.mjs";
import { around, noise } from "./scan-ground.mjs";

const { cos, floor, hypot, max, min, PI, sin } = Math, folder = process.argv[2], read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8"));
const HOME = [55.1347, -6.3809], map = around(HOME, read("place.json").center), { hills } = read("scene.json"), AT = [0, 0], base = map.land(hills)(AT), ground = groundOf(hills);
/** The ground exactly as people walk on it, in flat triangles. */
const land = ([x, y]) => ground(x + map.offset[0], -(y + map.offset[1]));
/** The middle of the road along the rows (OpenStreetMap way 1061037719), in meters east and north of HOME. */
const ROAD = [[164, -200.5], [80, -108.4], [-66.2, 52.2], [-226, 218.5]], parts = ROAD.slice(1).map((q, i) => hypot(q[0] - ROAD[i][0], q[1] - ROAD[i][1])), LONG = parts.reduce((a, b) => a + b);
const along = (d) => { let i = 0; while (i < parts.length - 1 && d > parts[i]) d -= parts[i++]; const [a, b] = [ROAD[i], ROAD[i + 1]], l = parts[i], u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return { at: [a[0] + u[0] * d, a[1] + u[1] * d], side: [-u[1], u[0]] }; };
/** The same random numbers from 0 to 1 on every run. */
const dice = (seed) => { let k = 0; return () => { const v = sin(seed * 127.1 + ++k * 311.7) * 43758.5453; return v - floor(v); }; };
/** Where the map keeps a spot in trees.bin: half meters east and north of its center. */
const flat = project(read("place.json").center), half = (x, y) => { const [lat, lon] = map.spot([x, y]); return flat.to({ lat, lon }); };
const plus = (a, b, t = 1) => a.map((v, j) => v + b[j] * t), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// A tree every 12 m or so on each side. About one in ten has fallen in a storm, and left a gap.
const TREES = []; for (const s of [-1, 1]) for (let d = s > 0 ? 4 : 9, k = 0; d < LONG - 2; k++) { const r = dice(k * 2 + (s > 0 ? 1 : 0) + 31), { at, side } = along(d), off = s * (5.1 + r() * 1.4); if (r() > 0.09) { let x = at[0] + side[0] * off, y = at[1] + side[1] * off; const [e, n] = half(x, y); x += (Math.round(e) - e) / 2; y += (Math.round(n) - n) / 2; TREES.push({ x, y, up: land([x, y]) - base, road: [-side[0] * s, -side[1] * s], seed: k * 7 + (s > 0 ? 3 : 0), tall: 16 + r() * 2, crown: 19.5 + r() * 3 }); } d += 10 + r() * 4.5; }

// The leaves are crowns of the map's own, one over every trunk, wide enough to meet over the road. The map draws a trunk and a stem under each, which these must hide. How wide they are and which way they lean depends on a tree's place in trees.bin, so ours take the places where they are slim, and the others move up.
const file = join(folder, "trees.bin"), raw = readFileSync(file), list = new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)), others = [], line = ROAD.map(([x, y]) => half(x, y)), off = (q) => min(...line.slice(1).map((b, i) => { const a = line[i], w = [b[0] - a[0], b[1] - a[1]], t = max(0, min(1, ((q[0] - a[0]) * w[0] + (q[1] - a[1]) * w[1]) / (w[0] ** 2 + w[1] ** 2))); return hypot(q[0] - a[0] - w[0] * t, q[1] - a[1] - w[1] * t); }));
// Those that this script planted before go first.
for (let i = 0; i < list.length; i += 3) if (off([list[i], list[i + 1]]) > 30) others.push([list[i], list[i + 1], list[i + 2]]);
/** The number that varies a tree, and how wide it makes it: `planting` in engine/detail.ts and `stand` in engine/shaders.ts. */
const varied = (k) => (k * 3 * 0.137) % 1, wideOf = (v) => 0.85 + 0.4 * ((v * 17.3) % 1), planted = new Array(others.length + TREES.length);
for (let k = planted.length - 1, t = TREES.length - 1; t >= 0; k--) if (wideOf(varied(k)) < 0.92) { const tree = TREES[t--]; tree.varied = varied(k); planted[k] = [...half(tree.x, tree.y).map(Math.round), withShape(Math.round(tree.crown * 10), ROUND)]; }
for (let k = 0, o = 0; k < planted.length; k++) planted[k] ??= others[o++];
/** Where the map's own stem is at a height, in meters east and north of the tree's middle, and how thick: `broadleaf` in engine/explore/grow.ts. */
function stemOf(tree) {
  let s = (ROUND * 101 + 29 + (floor(tree.varied * 74) % 2) * 73) * 7919 + 13; const roll = () => { s = (s * 16807) % 2147483647; return -0.03 + (0.06 * s) / 2147483647; }, lean = [roll(), roll()], a = tree.varied * 43, wide = wideOf(tree.varied), tall = tree.crown;
  const knots = [[0, 0, 0, 1.08], [0.186, 0.006, 0, 0.89], [0.31, 0, 0, 0.74], [0.5676, ...lean, 0.46], [0.77, 0, 0, 0.01]];
  return (h) => { const f = max(0, min(0.769, h / tall)), i = knots.findIndex((k) => k[0] > f), [p, q] = [knots[i - 1], knots[i]], t = (f - p[0]) / (q[0] - p[0]), [x, z, r] = [1, 2, 3].map((j) => (p[j] + (q[j] - p[j]) * t) * tall * wide); return { at: [x * cos(a) - z * sin(a), -(x * sin(a) + z * cos(a))], thick: r * 0.028 }; };
}

const BARK = [126, 121, 110], MOSS = [92, 98, 62];
/** `sides` around a trunk, a limb, a branch and a twig, and `cuts` along each. */
function draw({ sides, cuts, road }) {
  const g = painted(), to = ([x, y, h]) => [x - AT[0], h, -(y - AT[1])];
  const tube = (path, radii, n, tint) => {
    let u = null; const rings = path.map((p, i) => { const t = unitOf(plus(path[min(i + 1, path.length - 1)], path[max(i - 1, 0)], -1)); u = unitOf(u ? plus(u, t, -(u[0] * t[0] + u[1] * t[1] + u[2] * t[2])) : cross(t, Math.abs(t[0]) > 0.7 ? [0, 1, 0] : [1, 0, 0])); const v = cross(t, u); return Array.from({ length: n }, (_, k) => { const a = (k * 2 * PI) / n, out = plus(u.map((w) => w * cos(a)), v, sin(a)); return [plus(p, out, radii[i] * (n > 5 ? 0.88 + 0.24 * noise(p[0] * 1.3 + out[0] * 2, p[1] * 1.3 + out[1] * 2, p[2] * 0.5) : 1)), out]; }); });
    for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < n; k++) { const q = [rings[i][k], rings[i + 1][k], rings[i + 1][(k + 1) % n], rings[i][(k + 1) % n]].map(([p, o]) => [to(p), [o[0], o[2], -o[1]], tint(p)]); g.tri("rock", q[0], q[2], q[1]); g.tri("rock", q[0], q[3], q[2]); }
  };
  for (const tree of TREES) {
    const r = dice(tree.seed * 13 + 5), shade = 0.82 + r() * 0.3, tint = (p) => { const h = p[2] - tree.up, t = shade * (0.72 + 0.55 * noise(p[0] * 1.7, p[1] * 1.7, h * 0.5)), m = max(0, 1 - h / 2.6) * 0.5; return BARK.map((v, j) => (v * (1 - m) + MOSS[j] * m) * t); };
    /** Limbs wind as they grow. They rise steeply, and then those on the road's side reach out over it. */
    const grow = (from, dir, long, thick, depth) => {
      const n = cuts[depth], path = [from], radii = [thick], bend = [0, 0.36, 0.55, 0.5][depth] * (4 / max(4, n)) ** 0.5; let d = dir, sway = [r() - 0.5, r() - 0.5, r() - 0.5];
      for (let i = 1; i <= n; i++) {
        sway = sway.map((v) => -0.55 * v + (r() - 0.5) * 1.1);
        const h = path.at(-1)[2] - tree.up, lift = h > tree.tall * 0.8 ? -0.3 : depth === 1 ? 0.12 : 0, over = depth ? 0.07 : 0;
        d = unitOf([d[0] + sway[0] * bend + tree.road[0] * over, d[1] + sway[1] * bend + tree.road[1] * over, d[2] + sway[2] * bend * 0.6 + lift]);
        path.push(plus(path.at(-1), d, long / n)); radii.push(thick * (1 - (i / n) * (depth ? 0.45 : 0.16)));
      }
      // The foot of a trunk spreads into its roots, and it swells again where the limbs leave it.
      if (!depth) { radii[0] = thick * 1.7; if (n > 2) { radii[1] = thick * 1.12; radii[n] = thick * 1.05; } }
      // A trunk narrows into its limbs, or its open end would show as a rim.
      if (sides[depth]) tube(depth ? path : [...path, plus(path.at(-1), d, 0.35), plus(path.at(-1), d, 0.8)], depth ? radii : [...radii, radii[n] * 0.74, radii[n] * 0.3], sides[depth], tint);
      if (depth === 3 || !sides[depth + 1]) return;
      const many = depth ? 3 : 4 + floor(r() * 3), turn = r() * 2 * PI;
      for (let k = 0; k < many; k++) {
        const a = turn + (k * 2 * PI) / many + (r() - 0.5) * 0.8, wide = depth ? 0.8 : 0.35 + r() * 0.45, side = unitOf(cross(d, Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), other = cross(d, side), out = plus(side.map((v) => v * cos(a)), other, sin(a)), lean = depth ? 0.12 : 0.16;
        const start = depth ? path[max(1, n - (k % 3))] : path.at(-1), way = unitOf([d[0] + out[0] * wide + tree.road[0] * lean, d[1] + out[1] * wide + tree.road[1] * lean, d[2] + out[2] * wide * 0.7]);
        grow(start, way, tree.tall * [0, 0.4, 0.28, 0.19][depth + 1] * (0.8 + r() * 0.45), (depth ? radii[max(1, n - (k % 3))] * 0.6 : thick * 0.62) * (0.85 + r() * 0.3), depth + 1);
      }
    };
    // The map draws a plain trunk under every crown. This one goes around it, and so does the middle limb, up into the leaves.
    const fork = 2.9 + r() * 1.7, stem = stemOf(tree); grow([tree.x, tree.y, tree.up - 0.5], [0, 0, 1], fork, max(stem(0).thick * 1.28 + 0.04, 0.58 + r() * 0.22), 0);
    if (sides[1]) { const rise = [fork - 0.7, fork + 1, 0.31 * tree.crown, 0.42 * tree.crown, 0.5676 * tree.crown, 0.7 * tree.crown].map((h) => [h, stem(h)]); tube(rise.map(([h, { at }]) => [tree.x + at[0], tree.y + at[1], tree.up + h]), rise.map(([, { thick }]) => max(0.05, thick * 1.25 + 0.04)), sides[1], tint); }
  }
  // The road, with fallen leaves along its edges, a hand's width over the map's ground.
  const across = [-3.1, -2.5, -1.2, 0, 1.2, 2.5, 3.1], spot = (d, o) => { const { at, side } = along(max(0, min(LONG - 0.01, d))), x = at[0] + side[0] * o, y = at[1] + side[1] * o, far = Math.abs(o), v = (0.86 + 0.3 * noise(x * 0.6, y * 0.6, 3)) * (far < 0.6 ? 1.04 : 1); return [[x - AT[0], land([x, y]) - base + (far > 3 ? 0.02 : 0.1), -(y - AT[1])], [0, 1, 0], (far > 3 ? [104, 98, 66] : far > 2 ? [106, 98, 82] : [112, 111, 108]).map((c) => c * v)]; };
  for (let d = 0; d < LONG; d += road) for (let i = 0; i + 1 < across.length; i++) { const [a, b, c, e] = [spot(d, across[i]), spot(d, across[i + 1]), spot(d + road, across[i + 1]), spot(d + road, across[i])]; const up = (b[0][0] - a[0][0]) * (c[0][2] - a[0][2]) - (b[0][2] - a[0][2]) * (c[0][0] - a[0][0]) < 0; for (const t of [[a, b, c], [a, c, e]]) g.tri("rock", ...(up ? t : [t[0], t[2], t[1]])); }
  return g;
}
const full = draw({ sides: [10, 7, 4, 3], cuts: [5, 7, 4, 2], road: 3 }), small = draw({ sides: [6, 4, 3, 0], cuts: [3, 4, 2, 1], road: 8 }), far = draw({ sides: [4, 3, 0, 0], cuts: [1, 2, 1, 1], road: 40 });
console.log(`${TREES.length} trees along ${LONG.toFixed(0)} m. ${full.count().toLocaleString("en")} triangles, ${small.count().toLocaleString("en")} on a phone`);
await putPainted(folder, { id: "the-dark-hedges", name: "The Dark Hedges", building: "r6577233", at: map.spot(AT), by: "jasoncartwright", open: true, source: "https://www.openstreetmap.org/relation/6577233", license: "ODbL-1.0", notes: "Drawn in code by site/scripts/art/dark-hedges.mjs. The road and the length of the rows come from OpenStreetMap. Where each tree stands, its height and its branches are made up, after photos on Wikimedia Commons." }, { full, small, light: lightOf(far) });

writeFileSync(file, Buffer.from(Int16Array.from(planted.flat()).buffer));
console.log(`${TREES.length} crowns, beside ${others.length.toLocaleString("en")} other trees`);
