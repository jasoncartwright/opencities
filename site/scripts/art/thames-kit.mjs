// What the bridges over the Thames in London share: a bridge's own directions, boxes and bars along it, arches, piers, parapets and lamps, and the last step that puts a model on the map.
// `u` runs along a bridge from `from`, a [lat, lon], toward `facing`, in degrees counterclockwise from true east, and `v` to the left of that. Heights are meters above the sea, as in the Environment Agency's laser scan.
import { readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { glb, shape } from "./tools.mjs";

const { PI, abs, cos, hypot, max, min, round, sin, sqrt } = Math;
/** Reads a list of [spot, value] at any spot along it. */
export const between = (list) => (u) => {
  if (u <= list[0][0]) return list[0][1];
  for (let i = 1; i < list.length; i++) if (u <= list[i][0]) { const [[a, p], [b, q]] = [list[i - 1], list[i]]; return p + ((q - p) * (u - a)) / (b - a); }
  return list.at(-1)[1];
};
/** Cuts a stretch into even pieces of about `step` meters. */
export const pieces = (a, b, step) => { const n = max(1, round(abs(b - a) / step)); return Array.from({ length: n }, (_, i) => [a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n]); };
/** Four [u, v] corners, counterclockwise. `out` moves them all outward. */
export const rect = (u0, u1, v0, v1, out = 0) => [[u0 - out, v0 - out], [u1 + out, v0 - out], [u1 + out, v1 + out], [u0 - out, v1 + out]];
/** `n` corners on a circle or an oval, counterclockwise. */
export const ring = (u, v, r, n = 12, q = r, turn = 0) => Array.from({ length: n }, (_, i) => { const a = ((i + turn) / n) * 2 * PI; return [u + r * cos(a), v + q * sin(a)]; });
/** The outline of a pier across the river: straight sides and a pointed or round nose at both ends. `half` is half its thickness, and `nose` how far each end sticks out. */
export const boat = (u, half, v0, v1, nose, out = 0, n = 6) => {
  const h = half + out, k = nose + out, end = (v, w) => Array.from({ length: n + 1 }, (_, i) => { const a = (PI * i) / n; return [u - w * h * cos(a), v + w * k * sin(a)]; });
  return [...end(v0, -1), ...end(v1, 1)];
};

/** `middle` is the model's own spot along `u`, and `zero` the height of its foot. `bend` is how far the middle line leaves the straight one. */
export function frame({ from, facing, middle = 0, zero, bend = () => 0 }) {
  const s = shape(), t = (facing * PI) / 180, C = cos(t), S = sin(t);
  const P = (u, v, y) => { const q = v + bend(u), a = u - middle; return [a * C - q * S, y - zero, -(a * S + q * C)]; };
  const spot = (u, v = 0) => { const q = v + bend(u), e = u * C - q * S, n = u * S + q * C; return [from[0] + n / 111320, from[1] + e / (111320 * cos((from[0] * PI) / 180))].map((x) => round(x * 1e6) / 1e6); };
  const f = (h) => (typeof h === "function" ? h : () => h);
  /** A flat piece that is seen from the side that `toward` points to, in the bridge's own directions [u, v, up]. */
  const flat = (m, corners, toward) => {
    const q = corners.map((c) => P(...c)), n = [0, 0, 0];
    q.forEach((a, i) => { const b = q[(i + 1) % q.length]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]); });
    if (hypot(...n) < 1e-6) return;
    const out = [toward[0] * C - toward[1] * S, toward[2], -(toward[0] * S + toward[1] * C)];
    if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) q.reverse();
    for (let i = 1; i + 1 < q.length; i++) s.tri(m, q[0], q[i], q[i + 1]);
  };
  const end = (m, u, v0, v1, low, high, w) => flat(m, [[u, v0, f(low)(u)], [u, v1, f(low)(u)], [u, v1, f(high)(u)], [u, v0, f(high)(u)]], [w, 0, 0]);
  /** A box along the bridge, between two heights that may change along it. `ends` leaves out the walls at its two ends. */
  const box = (m, u0, u1, v0, v1, low, high, { ends = true, under = true, top = true } = {}) => {
    const [a, b, c, d] = [f(low)(u0), f(low)(u1), f(high)(u0), f(high)(u1)];
    for (const [v, w] of [[v0, -1], [v1, 1]]) flat(m, [[u0, v, a], [u1, v, b], [u1, v, d], [u0, v, c]], [0, w, 0]);
    if (ends) { end(m, u0, v0, v1, low, high, -1); end(m, u1, v0, v1, low, high, 1); }
    if (top) flat(m, [[u0, v0, c], [u1, v0, d], [u1, v1, d], [u0, v1, c]], [0, 0, 1]);
    if (under) flat(m, [[u0, v0, a], [u1, v0, b], [u1, v1, b], [u0, v1, a]], [0, 0, -1]);
  };
  /** The same in short pieces, so it follows a slope, a bend or an arch. */
  const long = (m, u0, u1, v0, v1, low, high, step = 12, o = {}) => {
    for (const [a, b] of pieces(u0, u1, step)) box(m, a, b, v0, v1, low, high, { ...o, ends: false });
    if (o.ends !== false) { end(m, u0, v0, v1, low, high, -1); end(m, u1, v0, v1, low, high, 1); }
  };
  /** An upright sheet at one `v`, seen from the side `w`. */
  const sheet = (m, u0, u1, v, w, low, high, step = 2) => { for (const [a, b] of pieces(u0, u1, step)) flat(m, [[a, v, f(low)(a)], [b, v, f(low)(b)], [b, v, f(high)(b)], [a, v, f(high)(a)]], [0, w, 0]); };
  /** A straight bar from one spot to another, with a square section. `rod` leaves out its two ends, for bars that end inside something else. */
  const rod = (m, a, b, w, h = w, ends = false) => {
    const p = P(...a), q = P(...b), d = [0, 1, 2].map((i) => q[i] - p[i]), l = hypot(...d) || 1, e = d.map((v) => v / l), side = abs(e[1]) > 0.95 ? [S, 0, C] : [-e[2], 0, e[0]], n = hypot(...side), x = side.map((v) => v / n), y = [x[1] * e[2] - x[2] * e[1], x[2] * e[0] - x[0] * e[2], x[0] * e[1] - x[1] * e[0]];
    const at = (o, i, j) => o.map((v, k) => v + (x[k] * i * w) / 2 + (y[k] * j * h) / 2), k = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    k.forEach(([i, j], c) => { const [g, r] = k[(c + 1) % 4]; s.quad(m, at(q, i, j), at(q, g, r), at(p, g, r), at(p, i, j)); });
    if (ends) { s.quad(m, ...k.map(([i, j]) => at(p, i, j))); s.quad(m, ...k.toReversed().map(([i, j]) => at(q, i, j))); }
  };
  const bar = (m, a, b, w, h = w) => rod(m, a, b, w, h, true);
  /** A flat top over any outline, also one that turns inward. */
  const lid = (m, outline, y, up = 1) => { const v = outline.map((p) => new Vector2(...p)); for (const t of ShapeUtils.triangulateShape(v, [])) flat(m, t.map((i) => [...outline[i], y]), [0, 0, up]); };
  /** A solid whose outline changes with its height: rings of [[u, v] corners, height], from the bottom up, with as many corners each. */
  const stack = (m, rings, top = true) => {
    for (let i = 1; i < rings.length; i++) {
      const [[p, y], [q, z]] = [rings[i - 1], rings[i]], n = p.length, area = p.reduce((a, b, j) => a + b[0] * p[(j + 1) % n][1] - b[1] * p[(j + 1) % n][0], 0), way = area < 0 ? -1 : 1;
      p.forEach((a, j) => { const k = (j + 1) % n, b = p[k]; let c = [[...a, y], [...b, y], [...q[k], z], [...q[j], z]].map((v) => P(...v)); if (way < 0) c = c.reverse(); s.quad(m, ...c); });
    }
    if (top) lid(m, ...rings.at(-1));
    // Closed below as well where it stands clear of the riverbed. Balusters are too small for that to show.
    if (rings[0][1] > -4 && rings[0][0].length > 5) lid(m, ...rings[0], -1);
  };
  /** The same shape at several heights: [how far out, height] from the bottom up. `outline` takes how far out it goes. */
  const rise = (m, outline, steps, top = true) => stack(m, steps.map(([o, y]) => [outline(o), y]), top);
  /** How many triangles there are, and how high they reach, for a last look. */
  const count = () => { let n = 0, high = -1e9; for (const p of s.sets.values()) { n += p.length / 9; for (let i = 1; i < p.length; i += 3) high = max(high, p[i]); } return `${round(n)} triangles, ${(high + zero).toFixed(1)} m above the sea, ${s.sets.size} colors`; };
  return { s, P, spot, flat, box, long, sheet, bar, rod, stack, rise, lid, count, at: spot(middle), zero, middle };
}

/** The lower edge of an arch from `a` to `b`: flat like a part of a circle, or an oval that starts upright. */
export const arch = (a, b, spring, crown, oval = false) => (u) => { const t = min(1, abs((u - (a + b) / 2) / ((b - a) / 2))); return spring + (crown - spring) * (oval ? sqrt(max(0, 1 - t * t)) : 1 - t * t); };

/** Road, footways and the dark underside, from `from` to `to`. The map lays its own road over the middle, 0.2 m higher. */
export function deck(b, { from, to, D, W, E, kerb = 2.6, road = "stone #57585a", walk = "stone #9a968d", under = "paint #3f4444", thick = 0.9 }) {
  b.long(under, from, to, W + 0.25, E - 0.25, (u) => D(u) - thick, (u) => D(u) - 0.3, 10, { top: false });
  b.long(road, from, to, W + kerb, E - kerb, (u) => D(u) - 0.32, (u) => D(u) - 0.2, 10, { under: false });
  for (const [p, q] of [[W + 0.1, W + kerb], [E - kerb, E - 0.1]]) b.long(walk, from, to, p, q, (u) => D(u) - 0.32, (u) => D(u) + 0.1, 10, { under: false });
}
/** The [low, high] of something at the bridge's edge: from `inn` meters inside it to `out` meters outside. */
export const edge = (v, w, out, inn) => [v + w * out, v - w * inn].sort((p, q) => p - q);
/** The block a bridge starts from on each bank, up to the underside of its road. */
export function abutment(b, m, { from, to, W, E, D, foot = -5, out = 0.25, thick = 0.4, trim }) {
  b.long(m, from, to, W - out, E + out, foot, (u) => D(u) - thick, 8);
  if (trim) for (const [v, w] of [[W, -1], [E, 1]]) b.long(trim, from, to, ...edge(v, w, out + 0.15, 0), (u) => D(u) - thick - 0.35, (u) => D(u) - thick + 0.05, 8);
}
/** A parapet along one edge. `kind` is `wall`, `posts`, `balusters`, `quatrefoil` or `lattice`. `gaps` are the stretches where a pier's own stone stands in its way. */
export function parapet(b, { from, to, v, w, D, kind, high = 1.15, thick = 0.3, step = 0.5, bay = 4, color, trim = color, fill = color, gaps = [] }) {
  let runs = [[from, to]];
  for (const [g, h] of gaps) runs = runs.flatMap(([p, q]) => (h <= p || g >= q ? [[p, q]] : [[p, g], [h, q]].filter(([x, y]) => y - x > 0.2)));
  const up = (o) => (u) => D(u) + o, e = (out, inn) => edge(v, w, out, inn);
  for (const [p, q] of runs) {
    b.long(trim, p, q, ...e(0.08, thick + 0.08), up(high - 0.16), up(high), 10); b.long(trim, p, q, ...e(0.05, thick + 0.05), up(0), up(0.22), 10);
    if (kind === "wall") { b.long(color, p, q, ...e(0, thick), up(0.2), up(high - 0.15), 10, { top: false, under: false }); }
    else for (const [x] of [...pieces(p, q, bay), [q]]) b.box(trim, x - 0.2, x + 0.2, ...e(0.07, thick + 0.07), up(0.1), up(high - 0.05), { under: false });
    if (kind === "posts") for (const [x, y] of pieces(p, q, step)) b.rod(fill, [(x + y) / 2, v - w * thick * 0.5, up(0.2)(x)], [(x + y) / 2, v - w * thick * 0.5, up(high - 0.12)(x)], step * 0.34, 0.07);
    if (kind === "balusters") for (const [x, y] of pieces(p, q, step)) { const u = (x + y) / 2, c = v - w * thick * 0.5; b.stack(fill, [[ring(u, c, step * 0.17, 5), up(0.2)(u)], [ring(u, c, step * 0.32, 5), up(0.42)(u)], [ring(u, c, step * 0.15, 5), up(high - 0.35)(u)], [ring(u, c, step * 0.3, 5), up(high - 0.15)(u)]], false); }
    if (kind === "lattice") for (const [x, y] of pieces(p, q, step)) for (const [g, h] of [[x, y], [y, x]]) b.rod(fill, [g, v - w * thick * 0.5, up(0.2)(g)], [h, v - w * thick * 0.5, up(high - 0.14)(h)], 0.06, 0.09);
    // A row of round openings with a cross of points in each, seen as a dark flower on a pale plate
    if (kind === "quatrefoil") { b.long(color, p, q, ...e(-0.05, thick - 0.05), up(0.2), up(high - 0.15), 10, { top: false, under: false }); for (const [x, y] of pieces(p, q, step)) { const u = (x + y) / 2, r = min(step, high - 0.35) * 0.2, z = up((high + 0.05) / 2)(u); for (const side of [w, -w]) { const c = side === w ? v - w * 0.04 : v - w * (thick - 0.04); for (const [i, j] of [[-1, -0.6], [1, -0.6], [0, 0.9]]) b.flat(fill, Array.from({ length: 6 }, (_, k) => [u + i * r + r * 0.85 * cos((k * PI) / 3), c, z + j * r + r * 0.85 * sin((k * PI) / 3)]), [0, side, 0]); } } }
  }
}
/** A street lamp on a parapet or a pier, with one, two or three lanterns. */
export function lamp(b, u, v, y, { color, glow = "lamp #f7eccf", high = 4.2, arms = 3, reach = 0.6, base = 0.24, big = 0.2 } = {}) {
  b.stack(color, [[ring(u, v, base, 6), y], [ring(u, v, base * 0.9, 6), y + 0.7], [ring(u, v, 0.09, 6), y + 0.95], [ring(u, v, 0.06, 6), y + high]]);
  const heads = arms === 1 ? [[0, high]] : arms === 2 ? [[-reach, high * 0.88], [reach, high * 0.88]] : [[-reach, high * 0.74], [reach, high * 0.74], [0, high]];
  if (arms > 1) b.rod(color, [u - reach, v, y + heads[0][1]], [u + reach, v, y + heads[0][1]], 0.07);
  for (const [o, h] of heads) { b.stack(glow, [[ring(u + o, v, big * 0.6, 6), y + h], [ring(u + o, v, big, 6), y + h + big * 2.4]], false); b.stack(color, [[ring(u + o, v, big * 1.2, 6), y + h + big * 2.4], [ring(u + o, v, 0.03, 6), y + h + big * 4]]); }
}

/** Metal arches between stone piers. Each span has ribs, a face on both sides with something in the corners over the arch, and a cornice under the parapet. */
export function ribs(b, { D, W, E, spans, spring, crown = 1.5, oval = false, count = 8, rib = 0.9, foot = rib * 1.4, color, dark, cornice = color, corner, n = 20, cover = 0.95 }) {
  const { long, sheet, flat } = b;
  for (const [p, q] of spans) {
    const top = D((p + q) / 2) - crown, low = arch(p, q, spring, top, oval), over = (u) => { const t = abs((u - (p + q) / 2) / ((q - p) / 2)); return min(low(u) + rib + (foot - rib) * t * t, D(u) - cover); }, step = (q - p) / n;
    for (let i = 1; i < count; i++) { const v = W + ((E - W) * i) / count; for (const w of [-1, 1]) sheet(dark, p, q, v + w * 0.14, w, low, (u) => D(u) - cover, step * 2); long(color, p, q, v - 0.28, v + 0.28, (u) => low(u) - 0.02, (u) => low(u) + 0.1, step * 2, { ends: false, top: false }); }
    for (const [v, w] of [[W, -1], [E, 1]]) {
      long(color, p, q, ...edge(v, w, 0.02, 0.5), low, over, step, { ends: false });
      long(cornice, p, q, ...edge(v, w, 0.14, 0.4), (u) => low(u) + 0.02, (u) => low(u) + 0.2, step, { ends: false }); long(cornice, p, q, ...edge(v, w, 0.12, 0.4), (u) => over(u) - 0.14, over, step, { ends: false });
      corner?.({ p, q, v, w, low, over, step, high: (u) => D(u) - cover });
    }
  }
}
/** The band that runs along the whole bridge under its parapet. */
export const band = (b, m, { from, to, W, E, D, low = 0.95, high = 0.02, out = 0.25 }) => { for (const [v, w] of [[W, -1], [E, 1]]) { b.long(m, from, to, ...edge(v, w, out * 0.4, 0.6), (u) => D(u) - low, (u) => D(u) + high, 8); b.long(m, from, to, ...edge(v, w, out, 0.2), (u) => D(u) - 0.3, (u) => D(u) + high, 8); } };

/** Saves the model as a .glb file when `place` names one, or puts it on the map. */
async function put(s, o) {
  if (place.endsWith(".glb")) return writeFileSync(place, glb(s));
  const file = join(tmpdir(), `thames-${o.id}.glb`);
  writeFileSync(file, glb(s));
  await addLandmark(place, file, { by: "jasoncartwright", source: "https://environment.data.gov.uk/survey", license: "ODbL-1.0", credit: "Environment Agency, National LIDAR Programme", ...o }, console.log);
}
/** The place, or the .glb file for a look at one bridge, and the map's lowest ground, from which a model's road counts its heights. */
export const place = process.argv[2] ?? "places/gb/london";
const LOW = place.endsWith(".glb") ? 0 : JSON.parse(readFileSync(join(place, "scene.json"), "utf8")).hills.low;
/** The line that the map's street follows over a bridge: [lat, lon, height above the map's lowest ground]. It runs on past both ends, down to the street. `floor` is how wide people can walk, footways included. */
export const road = (b, D, [from, to], width, v = 0, floor) => ({ height: +(b.zero + 0.2 - LOW).toFixed(2), width, ...(floor && { floor: +max(floor, width).toFixed(1) }), ends: [b.spot(from, v), b.spot(to, v)], along: pieces(D.from, D.to, 10).flatMap(([p, q], i, all) => (i === all.length - 1 ? [p, q] : [p])).map((u) => [...b.spot(u, v), +(D(u) - LOW).toFixed(2)]) });
/** The height of a road from the scan's profile, evened out so it doesn't jump from one reading to the next. */
export const smooth = (list) => { const f = between(list), g = (u) => (f(u - 8) + f(u - 4) + 2 * f(u) + f(u + 4) + f(u + 8)) / 6; return Object.assign(g, { from: list[0][0], to: list.at(-1)[0] }); };
/** Draws every bridge in a list, or only those named after the place. */
export async function drawAll(bridges) {
  const only = process.argv.slice(3);
  for (const [name, draw] of Object.entries(bridges)) {
    if (only.length && !only.includes(name)) continue;
    const [b, o] = draw();
    console.log(`${o.name}: ${b.count()}`);
    await put(b.s, { at: b.at, ...o });
  }
}
