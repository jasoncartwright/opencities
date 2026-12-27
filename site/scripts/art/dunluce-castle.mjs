// Dunluce Castle and the rock it stands on. The walls are traced from Northern Ireland's laser scan of its coast (2021), with the ragged tops they have today. The windows, the doors and the arch under the bridge are placed after openly licensed photos on Wikimedia Commons, because a scan from the air doesn't see them.
// Run with: node site/scripts/art/dunluce-castle.mjs places/gb/causeway-coast, after causeway-ground.mjs. Add "rock" or "walls" to draw only one.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DUNLUCE as HOME, DUNLUCE_ROCK } from "./causeway-patches.mjs";
import { coastPoints, grid, SCAN } from "./coast-scan.mjs";
import { drawGround } from "./coast-ground.mjs";
import { painted, putPainted, unitOf } from "./painted.mjs";
import { roundTower, rubble, wallsOf } from "./ruins.mjs";
import { around } from "./scan-ground.mjs";

const folder = process.argv[2], only = process.argv[3], read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), { center } = read("place.json");
const DECK = [35.1, 34.4], BUILDING = "w439002546", NAME = "Dunluce Castle", by = "jasoncartwright", ground = (kind) => kind === 2;

/** Where the bridge's road ends on the castle's rock and on the land, in meters from HOME. */
const BRIDGE = [[-25.4, 54.5], [-24.4, 41]];
/** The ground at both ends of the bridge comes up to its road, so nobody steps into a gap. Between them stays open, under the arch. */
const crossing = ([x, y]) => {
  const [a, b] = BRIDGE, l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], d = (x - a[0]) * u[0] + (y - a[1]) * u[1], off = Math.abs((x - a[0]) * u[1] - (y - a[1]) * u[0]);
  if (off > 2.1 || d < -2.6 || d > l + 5 || (d > 0.7 && d < l - 0.7)) return null;
  return (d < 1 ? DECK[0] : DECK[1] + Math.max(0, d - l) * 0.18) - 0.06;
};

if (only !== "walls") await drawGround(folder, {
  home: HOME, edge: DUNLUCE_ROCK, at: [-60, 150], cell: 0.85, crags: 0.45, tide: 0.5, tone: [0.92, 0.88, 0.8], most: 7000, keep: ground, crossing, id: "dunluce-rock", name: NAME, building: BUILDING,
  notes: "Drawn in code by site/scripts/art/dunluce-castle.mjs from Northern Ireland's laser scan of its coast, with colors from the photo taken with it. How the basalt looks from the side is made up.",
}, center);

if (only !== "rock") {
  const HALF = 130, AT = [-60, 150], map = around(HOME, center), base = map.land(read("scene.json").hills)(AT), points = await coastPoints(HOME, HALF), floor = grid(points, HALF, 0.5, ground, (a, b) => a * 0.5 + b * 0.5, 8);
  const bare = (q) => { const h = floor.at(...q); return Number.isNaN(h) ? 36 : h; }, to = (x, y, h) => [x - AT[0], h - base, -(y - AT[1])];
  const stone = rubble([97, 88, 76], 0.5), top = [118, 115, 90], color = (q, h, crown) => { const c = stone(q, h); return crown ? c.map((v, j) => v * 0.45 + top[j] * 0.55) : c; };
  const wall = wallsOf(points, HALF, { bare, to, color }), hole = (at, wide, low, high) => ({ at, wide, low, high });
  // Every wall runs along the line it has in the scan, seen from above. The rooms are named as the castle's own signs name them.
  const WALLS = [
    // The gatehouse, with the way in through its front.
    { line: [[-24.8, 69.4], [-18.3, 64.6]], thick: 1.3, holes: [hole(4, 1.7, 0, 2.7), hole(4, 0.8, 4.6, 5.8)] }, { line: [[-18.3, 64.8], [-13.4, 72]], thick: 0.9 }, { line: [[-24.6, 69.6], [-17.4, 76.2]], thick: 0.9 },
    // The south wall between the gatehouse and the round tower, with its two big windows.
    { line: [[-18.3, 65.3], [-13.9, 67.8], [-6.4, 67.6], [2.8, 66.1]], thick: 1.5, holes: [hole(9.4, 1.5, 0.7, 3.1), hole(14.6, 1.5, 0.7, 3.1)] },
    { line: roundTower([6.4, 67.6], 2.85), thick: 1.3, holes: [hole(12.6, 0.9, 5, 6.1), hole(15.4, 0.9, 2.4, 3.8), hole(17, 0.8, 5, 6)] },
    { line: roundTower([7.6, 93.1], 2.75), thick: 1.2, holes: [hole(14.6, 0.9, 3.6, 4.9), hole(17, 0.8, 1.2, 2.4)] },
    // The manor house, with its two gables.
    { line: [[-6.3, 92.6], [-6.5, 86.2], [-5.1, 71.4]], thick: 1.2, holes: [hole(4, 1.6, 1, 3.4), hole(9, 1.2, 0, 2.5), hole(13, 1.6, 1, 3.4), hole(17.6, 1.6, 1, 3.4)] },
    { line: [[-4.9, 71.3], [7.5, 72.1]], thick: 1.2, holes: [hole(2.6, 1.3, 3.8, 6)] }, { line: [[7.4, 72.1], [6.9, 78]], thick: 1.1 }, { line: [[6.9, 78.1], [2.4, 77.9]], thick: 1.1 },
    { line: [[2.4, 77.9], [1.3, 92.2]], thick: 1.2, holes: [hole(4, 1.2, 0, 2.4), hole(9.5, 1.5, 1, 3.2)] }, { line: [[-6.2, 92.2], [1.2, 93.2]], thick: 1.2, holes: [hole(4.6, 1.2, 3.6, 5.6)] },
    { line: [[-7.4, 103.2], [-6.7, 93.2]], thick: 1 }, { line: [[-7.4, 103.4], [-0.4, 103.8]], thick: 1 }, { line: [[-0.5, 103.8], [0.2, 93.7]], thick: 1 },
    { line: [[6.6, 96.4], [6, 100.9], [2.7, 103.6]], thick: 1.1 }, { line: [[6, 89.7], [6, 87.1]], thick: 1 },
    // The kitchens and the yard at the far end.
    { line: [[-18.4, 100.6], [-11.2, 103.2]], thick: 1 }, { line: [[-10, 103.8], [-2.6, 106.2], [1.6, 101.4]], thick: 1 }, { line: [[-28.8, 117.2], [-19, 101]], thick: 1 }, { line: [[-28.8, 117.2], [-25.2, 126.4]], thick: 1 },
    { line: [[-23.4, 120.2], [-17.6, 105.2]], thick: 0.9 }, { line: [[-12.8, 121.2], [-7.4, 105.1]], thick: 0.9 }, { line: [[-8.2, 121.2], [-2.6, 106.2]], thick: 1 }, { line: [[-25.2, 126.4], [-10, 128]], thick: 1 },
    // Along the way over the bridge.
    { line: [[-27.8, 65.7], [-26.7, 54.8]], thick: 0.7, least: 0.5 }, { line: [[-21.3, 61.9], [-23.6, 53.7]], thick: 0.7, least: 0.5 },
    // The outer court on the land.
    { line: [[-27.3, 41], [-31.4, 33.5], [-43.8, 17.3]], thick: 0.8 }, { line: [[-22.6, 41.2], [-22.9, 32], [-18.8, 0]], thick: 0.8 }, { line: [[-18.8, 0], [-10.6, -24.4]], thick: 0.8, least: 0.5 },
    { line: [[-37.5, -8.1], [-29.4, -5.6]], thick: 0.9 }, { line: [[-26.9, -4.4], [-12.5, 0.6], [-8.1, -8.8]], thick: 0.9 },
    { line: [[-10, -3.8], [8.1, 1.9], [13.1, -16.2], [-4.4, -23.1], [-10, -3.8]], thick: 0.9 }, { line: [[-4.4, -9.4], [8.8, -5]], thick: 0.7 },
    { line: [[-59.4, 11.9], [-41.9, -20.6], [-31.9, -37.5]], thick: 0.9, holes: [hole(9, 1.2, 0.8, 2.4), hole(16, 1.2, 0.8, 2.4)] }, { line: [[-59.4, 12.5], [-46.2, 19.4], [-43.8, 16.9], [-46.2, 13.8], [-50.6, 11.2], [-53.1, 14.4]], thick: 0.9, holes: [hole(5, 1, 3.4, 4.8)] }, { line: [[-52.5, 13.8], [-47.5, 4.4]], thick: 0.9 },
    { line: [[-41.9, -20], [-35.6, -16.2], [-31.9, -25]], thick: 0.9 }, { line: [[-30.6, -26.2], [-26.9, -34.4]], thick: 0.9 }, { line: [[-23.8, -45.6], [-6.9, -37.5]], thick: 0.8 },
  ];
  /** The bridge over the gap: a road between two low walls, on one round arch. */
  const bridge = (g) => {
    const [a, b] = BRIDGE, l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], out = [u[1], 0, u[0]], half = 1.65, road = (d) => DECK[0] + ((DECK[1] - DECK[0]) * d) / l, n = 22, wide = 2.6, middle = l * 0.52;
    const under = (d) => { const s = Math.abs(d - middle) / wide; return s >= 1 ? bare([a[0] + u[0] * d, a[1] + u[1] * d]) - 2 : road(middle) - 3.6 + Math.sqrt(1 - s * s) * 2.5; }, at = (d, s, h) => to(a[0] + u[0] * d - u[1] * s, a[1] + u[1] * d + u[0] * s, h), c = (d, s, h) => stone([a[0] + u[0] * d + s, a[1] + u[1] * d], h);
    const stops = [...new Set([...Array.from({ length: n + 1 }, (_, i) => (i * l) / n), middle - wide + 0.001, middle + wide - 0.001])].sort((p, q) => p - q), quad = (k, spots, paint) => { const p = spots.map((q) => [at(...q), k, paint ?? c(...q)]); g.tri("stone", p[0], p[1], p[2]); g.tri("stone", p[0], p[2], p[3]); };
    for (let i = 0; i + 1 < stops.length; i++) {
      const [p, q] = [stops[i], stops[i + 1]], [hp, hq] = [road(p), road(q)], [lp, lq] = [under(p), under(q)];
      for (const s of [-1, 1]) { const side = [-out[0] * s, 0, -out[2] * s]; for (const [t, w, h] of [[half, 1, 0.95], [half - 0.45, -1, 0.95]]) quad(side.map((v) => v * w), [[p, s * t, hp + h], [q, s * t, hq + h], [q, s * t, w > 0 ? lq : hq], [p, s * t, w > 0 ? lp : hp]]); quad([0, 1, 0], [[p, s * half, hp + 0.95], [q, s * half, hq + 0.95], [q, s * (half - 0.45), hq + 0.95], [p, s * (half - 0.45), hp + 0.95]], [132, 126, 104]); }
      quad([0, 1, 0], [[p, -half, hp], [q, -half, hq], [q, half, hq], [p, half, hp]], [128, 122, 112]); if (Math.abs((p + q) / 2 - middle) < wide) quad([0, -1, 0], [[p, -half, lp], [q, -half, lq], [q, half, lq], [p, half, lp]], [70, 63, 55]);
    }
    return g;
  };
  // Two houses of the outer court still have their roofs: their outlines from OpenStreetMap, their eaves and ridges from the scan.
  const houses = (g) => {
    for (const [a, b, c, d] of [[[-11.4, -24.1], [-5.3, -22.1], [-1.1, -34.5], [-7.2, -36.6]], [[-32.7, -35.8], [-26.5, -32.3], [-20.1, -43.7], [-26.4, -47.2]]]) {
      const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], [m, n] = [mid(a, b), mid(c, d)], foot = Math.min(...[a, b, c, d].map(bare)) - 0.5, eaves = foot + 3.3, ridge = foot + 8, slate = [82, 84, 88];
      const put = (kind, spots, c) => { const p = spots.map(([q, h]) => to(...q, h)), u = p[1].map((v, j) => v - p[0][j]), w = p[2].map((v, j) => v - p[0][j]), k = unitOf([u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]); for (let i = 2; i < p.length; i++) g.tri(kind, ...[0, i - 1, i].map((j) => [p[j], k, c ?? stone(...spots[j])])); };
      for (const [p, q] of [[b, c], [d, a]]) put("stone", [[p, foot], [p, eaves], [q, eaves], [q, foot]]);
      put("stone", [[a, foot], [a, eaves], [m, ridge], [b, eaves], [b, foot]]); put("stone", [[c, foot], [c, eaves], [n, ridge], [d, eaves], [d, foot]]);
      put("slate", [[b, eaves - 0.1], [m, ridge], [n, ridge], [c, eaves - 0.1]], slate); put("slate", [[d, eaves - 0.1], [n, ridge], [m, ridge], [a, eaves - 0.1]], slate);
    }
    return g;
  };
  const draw = (o) => { const g = painted(); for (const w of WALLS) wall(g, w, o); return houses(bridge(g)); }, full = draw({}), small = draw({ step: 1.4, tall: 5 });
  console.log(`${full.count()} triangles, ${small.count()} on a phone`);
  await putPainted(folder, { id: "dunluce-castle", name: NAME, building: BUILDING, at: map.spot(AT), by, open: true, partly: true, replaces: ["w617970642", "w439002545", "w439002547", "w439002548"], source: SCAN, license: "ODbL-1.0", notes: "Drawn in code by site/scripts/art/dunluce-castle.mjs. The walls and their broken tops come from Northern Ireland's laser scan of its coast. The windows, the doors and the bridge's arch are placed after photos on Wikimedia Commons." }, { full, small });
}
