// The real ground along the Causeway Coast: its cliffs, bays and headlands.
// The map has a height every 38 m, which turns a cliff of 100 m into a gentle hill and leaves the land hanging over the sea. Here every square that needs it is cut into smaller ones, 4 m across, from Northern Ireland's laser scans, and comes down to the water at the shore.
// Run with: node site/scripts/art/causeway-ground.mjs places/gb/causeway-coast, right after npm run new, and before the models that stand on it. It changes only `hills` in scene.json, and can run again whenever an outline in causeway-patches.mjs changes.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { scannedGround } from "../../../packages/opencities/src/builder/causeway.mjs";
import { boxOf, inside } from "../../../packages/opencities/src/builder/geo.mjs";
import { PATCHES, START } from "./causeway-patches.mjs";
import { landOf } from "./coast-ground.mjs";
import { apart, around } from "./scan-ground.mjs";

const { abs, ceil, floor, max, min, round, sqrt } = Math, folder = process.argv[2], file = join(folder, "scene.json"), scene = JSON.parse(readFileSync(file, "utf8")), { center, reach } = JSON.parse(readFileSync(join(folder, "place.json"), "utf8"));
const N = 10, MOST = 2400, ROUGH = 0.55, { half, across, low } = scene.hills, cell = (2 * half) / (across - 1), small = cell / N, map = around(center, center);
const dLat = (half + 0) / 111320, dLon = dLat / Math.cos((center[0] * Math.PI) / 180);
const scan = await scannedGround([center[0] - dLat, center[1] - dLon, center[0] + dLat, center[1] + dLon]);

// The ground as it is now, for wherever the scans know nothing.
const first = scene.hills.steps, before = []; first.reduce((s, v) => (before.push((s + v) / 10), s + v), 0);
const spot = (k) => [(k % across) * cell - half, half - floor(k / across) * cell];

const land = landOf(scene), onLand = (i, j) => land([i * small - half, half - j * small]);
const plain = (x, y) => { const c = min(across - 1.001, max(0, (x + half) / cell)), r = min(across - 1.001, max(0, (half - y) / cell)), i = floor(c), j = floor(r), u = c - i, v = r - j, k = j * across + i; return u + v <= 1 ? before[k] + (before[k + 1] - before[k]) * u + (before[k + across] - before[k]) * v : before[k + across + 1] + (before[k + across] - before[k + across + 1]) * (1 - u) + (before[k + 1] - before[k + across + 1]) * (1 - v); };
const scanAt = (x, y) => scan(...map.spot([x, y]));

const start = map.from(START);
const patches = PATCHES.map(({ home, edge }) => { const [ox, oy] = map.from(home), ring = edge.map(([x, y]) => [x + ox, y + oy]); return { ring, box: boxOf(ring) }; });
/** How far a spot is inside a model's outline, or -1. */
const under = ([x, y]) => patches.reduce((m, { ring, box: b }) => (x > b[0] && x < b[2] && y > b[1] && y < b[3] && inside([x, y], ring) ? max(m, apart([x, y], ring)) : m), -1);

/** How far a spot is from the shore, up to 16 m. */
const SIDE = 16, shores = new Map();
for (const ring of scene.land) for (let a = 0, b = ring.length - 2; a < ring.length; b = a, a += 2) {
  const [ax, ay, bx, by] = [ring[a] / 2, ring[a + 1] / 2, ring[b] / 2, ring[b + 1] / 2];
  for (let i = floor(min(ax, bx) / SIDE) - 1; i <= floor(max(ax, bx) / SIDE) + 1; i++) for (let j = floor(min(ay, by) / SIDE) - 1; j <= floor(max(ay, by) / SIDE) + 1; j++) { const key = `${i},${j}`; if (!shores.has(key)) shores.set(key, []); shores.get(key).push([ax, ay, bx - ax, by - ay]); }
}
const toShore = (x, y) => (shores.get(`${floor(x / SIDE)},${floor(y / SIDE)}`) ?? []).reduce((m, [ax, ay, dx, dy]) => { const t = max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return min(m, Math.hypot(x - ax - t * dx, y - ay - t * dy)); }, SIDE);

const kept = new Map();
/** The height of a small corner: the scan's, the sea's, or the map's own. Under a model it is low enough to stay hidden, but not in its outermost meter and a half, where the model still dives into it. */
function truth(i, j) {
  const key = j * across * N + i;
  if (kept.has(key)) return kept.get(key);
  const x = i * small - half, y = half - j * small;
  let h = null;
  if (!onLand(i, j)) h = 0;
  else {
    const deep = under([x, y]);
    // Where the scan met only water under a model, the map's own coarse heights would stand up through it.
    h = scanAt(x, y) ?? (deep > 0 ? 0 : null);
    if (h !== null && deep > 1.5) { let least = h; for (let a = -4.5; a <= 4.5; a += 1.5) for (let b = -4.5; b <= 4.5; b += 1.5) least = min(least, scanAt(x + a, y + b) ?? least); const near = max(0, min(1, (9 - Math.hypot(x - start[0], y - start[1])) / 4)), hidden = h + (least - 0.8 - h) * min(1, (deep - 1.5) / 3); h = hidden + (h - 0.3 - hidden) * near; }
    // The map's shore often runs through the middle of a cliff. The ground comes down to it evenly there, or its edge would look like teeth.
    if (h !== null) { const away = toShore(x, y); h = max(0, away < SIDE ? min(h, (away * 4) / (1 - away / SIDE)) : h); }
  }
  kept.set(key, h);
  return h;
}

const up = before.slice(), scored = [], SPOTS = Array.from({ length: 49 }, (_, i) => [(i % 7) / 6, floor(i / 7) / 6]);
// Only squares near the shore are cut: farther inland the hills are gentle, and the scans stop.
for (let r = 0; r + 1 < across; r++) for (let c = 0; c + 1 < across; c++) {
  const k = r * across + c, corners = [k, k + 1, k + across, k + across + 1], p = spot(k);
  const wet = corners.map((_, q) => !onLand((c + (q & 1)) * N, (r + (q >> 1)) * N)), forced = SPOTS.some(([a, b]) => under([p[0] + a * cell, p[1] - b * cell]) > -1);
  if (wet.every(Boolean) && !forced) continue;
  let miss = 0, count = 0, known = 0;
  const own = corners.map((q, n) => (wet[n] ? 0 : truth((q % across) * N, floor(q / across) * N) ?? before[q]));
  for (let j = 0; j <= N; j += 2) for (let i = 0; i <= N; i += 2) {
    const t = truth(c * N + i, r * N + j); count++; if (t === null) continue; known++;
    const u = i / N, v = j / N, f = u + v <= 1 ? own[0] + (own[1] - own[0]) * u + (own[2] - own[0]) * v : own[3] + (own[2] - own[3]) * (1 - u) + (own[1] - own[3]) * (1 - v); miss += (t - f) ** 2;
  }
  if (known < count * 0.6 && !forced) continue;
  const rough = sqrt(miss / known);
  if (forced || rough > ROUGH) scored.push([forced ? Infinity : rough, k]);
}
scored.sort((a, b) => b[0] - a[0]);
const chosen = scored.slice(0, MOST).map(([, k]) => k), at = (i, j) => { const t = truth(i, j); return t === null ? plain(i * small - half, half - j * small) : t; };
console.log(`${scored.length} squares miss the real ground by more than ${ROUGH} m. ${chosen.length} are cut, the last of them off by ${scored[chosen.length - 1][0].toFixed(2)} m.`);
// Corners at sea come down to the water everywhere, so no shore hangs in the air. Corners of finer squares are exactly the scan's.
for (let k = 0; k < up.length; k++) if (up[k] > 0 && !onLand((k % across) * N, floor(k / across) * N)) up[k] = 0;
for (const k of chosen) for (const q of [k, k + 1, k + across, k + across + 1]) up[q] = at((q % across) * N, floor(q / across) * N);
let was = 0, square = 0;
const whole = (v) => round((v - low) * 10), squares = [], steps = [];
for (const k of chosen.sort((a, b) => a - b)) { squares.push(k - square); square = k; const c = k % across, r = floor(k / across); for (let q = 0; q < N * N; q++) { const v = whole(at(c * N + (q % N), r * N + floor(q / N))); steps.push(v - was); was = v; } }
was = 0;
scene.hills = { ...scene.hills, steps: up.map((v) => { const n = whole(v), s = n - was; was = n; return s; }), fine: { across: N, squares, steps } };
writeFileSync(file, JSON.stringify(scene));
console.log(`Moved ${up.filter((v, k) => abs(v - before[k]) > 0.05).length} of the map's own heights. The finer ones take ${ceil(JSON.stringify(scene.hills.fine).length / 1024)} KB.`);
