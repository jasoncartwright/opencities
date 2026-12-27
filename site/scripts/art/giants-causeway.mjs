// The Giant's Causeway, drawn stone by stone: the Grand, Middle and Little Causeways, and the Giant's Gate where the path passes through.
// Each column is one cell of a grid of hexagons that was shaken a little, so most have six sides and some five or seven, as in the real one. How high it stands comes from Northern Ireland's laser scan of its coast (2021), which hit most of them two or three times, and its color from the photo that the same plane took.
// Run with: node site/scripts/art/giants-causeway.mjs places/gb/causeway-coast, after causeway-ground.mjs.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { inside, METERS } from "../../../packages/opencities/src/builder/geo.mjs";
import { clear } from "./coast-ground.mjs";
import { CAUSEWAY as HOME, GATE, GRAND, LITTLE, MIDDLE } from "./causeway-patches.mjs";
import { coastPhoto, coastPoints, colorsAt, grid, ownColors, SCAN } from "./coast-scan.mjs";
import { lightSkin, painted, putPainted, unitOf } from "./painted.mjs";
import { around } from "./scan-ground.mjs";
import { mix } from "./tools.mjs";

const { PI, cos, floor, hypot, max, min, round, sin } = Math;
const folder = process.argv[2], only = process.argv[3], read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), map = around(HOME, read("place.json").center), HALF = 160, PITCH = 0.59, PHONE_PITCH = 1.05;

const PARTS = [
  { id: "giants-causeway", name: "Giant's Causeway", building: "w177043247", at: [-34, 60], own: ([x, y]) => inside([x, y], GRAND) && y >= -4 },
  { id: "giants-causeway-crest", name: "Giant's Causeway", building: "w177043247", at: [90, 30], own: ([x, y]) => inside([x, y], GRAND) && y < -4 },
  { id: "giants-causeway-middle", name: "Giant's Causeway", building: "w177043247", at: [-60, -70], own: (q) => !inside(q, GRAND) && [MIDDLE, LITTLE, GATE].some((r) => inside(q, r)) },
];

/** Whether a column belongs to any part. Past the last ones there is only the shore, which lies lower, so their sides go down into it. */
const drawn = ({ i, j }, pitch) => PARTS.some((p) => p.own([(i + (j & 1) / 2) * pitch, j * pitch * 0.866]));
/** The same random numbers from 0 to 1 on every run. */
const roll = (i, j, k = 0) => { const v = sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - floor(v); };

const points = await coastPoints(HOME, HALF), stones = new Map(), BUCKET = 0.5;
for (let i = 0; i < points.x.length; i++) { if (points.kind[i] !== 2) continue; const k = `${floor(points.x[i] / BUCKET)},${floor(points.y[i] / BUCKET)}`; if (!stones.has(k)) stones.set(k, []); stones.get(k).push(i); }
/** The middle height of the scan's points within `far` meters. */
function scanned([x, y], far) {
  const up = []; for (let a = floor((x - far) / BUCKET); a <= floor((x + far) / BUCKET); a++) for (let b = floor((y - far) / BUCKET); b <= floor((y + far) / BUCKET); b++) for (const i of stones.get(`${a},${b}`) ?? []) if (hypot(points.x[i] - x, points.y[i] - y) <= far) up.push(points.z[i]);
  return up.length ? up.sort((p, q) => p - q)[up.length >> 1] : null;
}
const top = grid(points, HALF, 0.16, (kind) => kind === 2, max, 8), photo = await coastPhoto(HOME, HALF, 0.16), paint = colorsAt(ownColors(top, photo, { say: console.log }));

/** The color of a stone: what the photo shows there. */
const stoneColor = ([x, y]) => clear(paint(x, y, 0.2), paint(x, y, 1.6), 0.86);
const LICHEN = [150, 112, 58], SPRAY = [122, 88, 48], BASALT = [82, 74, 66];
const blend = (a, b, t) => a.map((v, j) => mix(v, b[j], t));

/** Columns of about `pitch` meters across, on the same spots for every part, so parts meet without a gap. */
function columns(pitch) {
  const row = pitch * 0.866, seat = (i, j) => [(i + (j & 1) / 2 + (roll(i, j) - 0.5) * 0.52) * pitch, j * row + (roll(i, j, 1) - 0.5) * 0.52 * pitch], made = new Map();
  return (i, j) => {
    const key = `${i},${j}`;
    if (!made.has(key)) {
      const [x, y] = seat(i, j), found = scanned([x, y], pitch * 0.6) ?? scanned([x, y], 1) ?? scanned([x, y], 2.2), h = found === null ? null : found + (roll(i, j, 2) - 0.5) * 0.09, turn = roll(i, j, 3) * 2 * PI, lean = 0.02 + 0.07 * roll(i, j, 4) ** 2;
      made.set(key, { i, j, x, y, h, lean: [cos(turn) * lean, sin(turn) * lean], dome: [0.03, 0.022, -0.02, 0.008][floor(roll(i, j, 5) * 4)], joint: 0.34 + 0.3 * roll(i, j, 6), first: roll(i, j, 7), shade: 0.88 + 0.24 * roll(i, j, 8) });
    }
    return made.get(key);
  };
}
const topAt = (s, x, y) => s.h + s.lean[0] * (x - s.x) + s.lean[1] * (y - s.y) - s.dome;

/** The outline of a column: everything closer to its middle than to any other's. Each corner knows which neighbor lies beyond the side that starts there. */
function cellOf(s, column, pitch) {
  let ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => ({ x: s.x + a * 2 * pitch, y: s.y + b * 2 * pitch, beyond: null }));
  const others = []; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (a || b) others.push(column(s.i + a, s.j + b));
  others.sort((p, q) => hypot(p.x - s.x, p.y - s.y) - hypot(q.x - s.x, q.y - s.y));
  for (const o of others) {
    const dx = o.x - s.x, dy = o.y - s.y, half = (o.x * o.x + o.y * o.y - s.x * s.x - s.y * s.y) / 2, over = (q) => q.x * dx + q.y * dy - half, next = [];
    for (let k = 0; k < ring.length; k++) {
      const a = ring[k], b = ring[(k + 1) % ring.length], da = over(a), db = over(b), cut = () => { const t = da / (da - db); return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }; };
      if (da <= 0) { next.push(a); if (db > 0) next.push({ ...cut(), beyond: o }); } else if (db <= 0) next.push({ ...cut(), beyond: a.beyond });
    }
    ring = next;
  }
  return ring.filter((q, k) => { const p = ring[(k + 1) % ring.length]; return hypot(p.x - q.x, p.y - q.y) > 0.02; });
}

const times = (c, k) => c.map((v) => max(8, min(245, v * k)));
function draw(part, pitch, base, { plain = false } = {}) {
  const g = painted({ sea: -base }), column = columns(pitch), row = pitch * 0.866, to = (x, y, h) => [x - part.at[0], h - base, -(y - part.at[1])];
  let count = 0;
  for (let j = floor(-150 / row); j * row < 100; j++) for (let i = floor(-60 / pitch); i * pitch < 100; i++) {
    if (!part.own([(i + (j & 1) / 2) * pitch, j * row])) continue;
    const s = column(i, j); if (s.h === null || s.h < -0.2) continue;
    count++;
    const ring = cellOf(s, column, pitch), own = stoneColor([s.x, s.y]), gold = roll(s.i, s.j, 10), color = blend(own, SPRAY, s.h > 0.8 && s.h < 2.6 && gold > 0.45 ? 0.3 : 0), wet = s.h < 1.1 + 0.5 * s.first, kind = wet ? "paint" : "rock", up = unitOf([-s.lean[0], 1, s.lean[1]]), corners = ring.map((q) => { const out = [q.x - s.x, q.y - s.y], l = hypot(...out) || 1, bend = s.dome * 9; return { ...q, h: topAt(s, q.x, q.y), n: unitOf([up[0] + (out[0] / l) * bend, 1, up[2] - (out[1] / l) * bend]) }; });
    const crown = times(color, s.shade * 1.08), rim = times(color, s.shade * 0.74), middle = [to(s.x, s.y, s.h), up, crown];
    corners.forEach((a, k) => { const b = corners[(k + 1) % corners.length]; if (plain) { if (k > 0 && k + 1 < corners.length) g.tri(kind, [to(corners[0].x, corners[0].y, corners[0].h), up, color], [to(a.x, a.y, a.h), up, color], [to(b.x, b.y, b.h), up, color]); } else g.tri(kind, middle, [to(a.x, a.y, a.h), a.n, rim], [to(b.x, b.y, b.h), b.n, rim]); });
    // A side shows only above the neighbor's own top.
    const side = blend(color, BASALT, 0.5), lichen = s.h > 3 && gold > 0.5 ? 0.45 * (gold - 0.3) : 0;
    corners.forEach((a, k) => {
      const b = corners[(k + 1) % corners.length], o = a.beyond, deep = !o || drawn(o, pitch) ? 0 : 1.6, beyond = (q) => (o && o.h !== null && o.h >= -0.2 ? topAt(o, q.x, q.y) - deep : min(q.h - 0.1, -0.6)), [la, lb] = [beyond(a), beyond(b)];
      if (max(a.h - la, b.h - lb) < 0.004) return;
      const n = unitOf([b.y - a.y, 0, b.x - a.x]), fall = max(a.h - la, b.h - lb), cuts = [0];
      if (fall > s.joint * 1.4 && !plain) for (let d = s.joint * (0.5 + s.first); d < fall - deep - 0.12; d += s.joint) cuts.push(d);
      cuts.push(fall);
      for (let c = 0; c + 1 < cuts.length; c++) {
        const high = (q, l) => max(q.h - cuts[c], min(q.h, l - 0.02)), foot = (q, l) => max(q.h - cuts[c + 1], min(q.h, l - 0.02)), tone = s.shade * (0.82 + 0.3 * roll(s.i + c * 7, s.j, 9)), light = times(blend(side, LICHEN, c ? 0 : lichen), tone), dark = times(side, tone * (cuts.length > 2 ? 0.62 : 0.8)), pa = to(a.x, a.y, high(a, la)), pb = to(b.x, b.y, high(b, lb)), qa = to(a.x, a.y, foot(a, la)), qb = to(b.x, b.y, foot(b, lb));
        g.tri(kind, [pa, n, light], [qa, n, dark], [qb, n, dark]); g.tri(kind, [pa, n, light], [qb, n, dark], [pb, n, light]);
      }
    });
  }
  console.log(`${part.id}: ${count.toLocaleString("en")} columns ${pitch} m across, ${g.count().toLocaleString("en")} triangles`);
  return g;
}

const land = map.land(read("scene.json").hills), smooth = grid(points, HALF, 0.8, (kind) => kind === 2, (a, b) => a * 0.6 + b * 0.4, 3);
// A model's spot is saved to about 10 cm. Counting from the saved spot keeps the parts from drifting apart.
for (const part of PARTS) part.at = map.from(map.spot(part.at).map((v) => round(v * 1e6) / 1e6));
for (const part of PARTS) {
  if (only && part.id !== only) continue;
  const base = land(part.at), low = [-60, -150], cell = 0.8, wide = 200, heights = new Float32Array(wide * 315).fill(NaN);
  for (let k = 0; k < heights.length; k++) { const q = [low[0] + (k % wide) * cell, low[1] + floor(k / wide) * cell]; if ([[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]].some(([a, b]) => part.own([q[0] + a, q[1] + b]))) { const h = smooth.at(...q); if (h > -0.5) heights[k] = h - base; } }
  const light = await lightSkin({ heights, wide, cell, low: [low[0] - part.at[0], low[1] - part.at[1]] }, ([x, y]) => times(stoneColor([x + part.at[0], y + part.at[1]]), 0.95), { sea: -base });
  await putPainted(folder, {
    id: part.id, name: part.name, building: part.building, at: map.spot(part.at), by: "jasoncartwright", partly: true, source: SCAN, license: "ODbL-1.0",
    notes: "Drawn in code by site/scripts/art/giants-causeway.mjs. How high each stone stands comes from Northern Ireland's laser scan of its coast, and its color from the photo taken with it. Which sides each column has, its joints and its rounded top are made up, because no open survey shows them.",
  }, { full: draw(part, PITCH, base), small: draw(part, PHONE_PITCH, base, { plain: true }), light });
}
