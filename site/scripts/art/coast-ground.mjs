// Draws a stretch of the coast itself as a model: every corner at its height in Northern Ireland's laser scan, and in the color of the survey's own photo.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { boxOf, inside } from "../../../packages/opencities/src/builder/geo.mjs";
import { coastPhoto, coastPoints, colorsAt, grid, ownColors, SCAN } from "./coast-scan.mjs";
import { lightSkin, painted, putPainted, unitOf } from "./painted.mjs";
import { apart, around, noise } from "./scan-ground.mjs";
import { mix } from "./tools.mjs";

const { abs, ceil, floor, hypot, max, min } = Math, AROUND = [[1, 0], [0.7, 0.7], [0, 1], [-0.7, 0.7], [-1, 0], [-0.7, -0.7], [0, -1], [0.7, -0.7]];
/** A photo is taken through air, which dulls and blues it, most of all what is dark. Here basalt is brown and black again, as from close by. */
export function clear(near, wide, much = 1) {
  const c = [0, 1, 2].map((j) => wide[j] + (near[j] - wide[j]) * 1.15), gray = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
  // Rock is as blue as it is green in the photo. Grass never is, and in the shade it only looks a little cold.
  const rock = share((c[2] - 0.86 * c[1] + 3) / (0.08 * c[1] + 5)), grass = (1 - rock) * share((c[1] - c[0]) / 8 + 0.4), other = 1 - rock - grass;
  // Deep shade is lighter on the spot than it looks from a plane.
  // Gravel in full sun is too bright for the photo, and would be white here.
  const lift = (v) => (v < 72 ? 24 + (v * 2) / 3 : v > 150 ? 150 + (v - 150) * 0.35 : v);
  return [0, 1, 2].map((j) => min(225, lift(rock * gray * [1.07, 0.99, 0.89][j] + grass * mix(c[j], gray * [0.94, 1.09, 0.64][j], 0.65) + other * c[j] * [1.05, 1.01, 0.94][j]) * much));
}

const share = (v) => max(0, min(1, v)), BASALT = [[52, 46, 41], [68, 61, 54], [84, 76, 67], [101, 92, 80], [122, 113, 99]], TUFTS = [92, 101, 55];
/** Basalt seen from the side: upright columns, each a little lighter or darker, and grass wherever a ledge holds some earth. */
function cragColor([x, y, h], photo, stone) {
  const tone = share(noise(x * 0.8, y * 0.8, h * 0.1) * 0.55 + noise(x * 0.17, y * 0.17, h * 0.33) * 0.6 - 0.12) * 3.99, i = floor(tone), rock = BASALT[i].map((v, j) => mix(v, BASALT[i + 1][j], tone - i)), grass = share((noise(x * 0.24, y * 0.24, h * 0.55) - 0.6) * 6) * (h > 6 ? 0.75 : 0);
  return photo.map((v, j) => mix(v, mix(rock[j], TUFTS[j], grass), stone * 0.85));
}

/** Whether a spot is on the map's land, in meters from a middle that is `offset` from the map's own. The shore is long, so where it crosses each line from west to east is worked out only once. */
export function landOf(scene, [ox, oy] = [0, 0]) {
  const rows = new Map(), cutsOf = (y) => { const cuts = []; for (const r of scene.land) for (let a = 0, b = r.length - 2; a < r.length; b = a, a += 2) { const [ax, ay, bx, by] = [r[a] / 2, r[a + 1] / 2, r[b] / 2, r[b + 1] / 2]; if (ay > y !== by > y) cuts.push(ax + ((y - ay) * (bx - ax)) / (by - ay)); } return cuts; };
  return ([x, y]) => { if (!rows.has(y)) rows.set(y, cutsOf(y + oy + 0.01)); let c = 0; for (const v of rows.get(y)) if (v < x + ox) c++; return c % 2 === 1; };
}

/** `edge` and `at` are in meters east and north of `home`. `at` should lie at sea, because heights count from there. `cell` is how far apart the corners are, and `covered` says how far a spot lies under another model, which hides it, or how far beside it, below 0. `crags` turns steep ground into bare basalt, which a photo from above only smears, and says how far its columns stand out, in meters. The scan saw the sea itself in a few places, so anything lower than `tide` that isn't land is left out. `tone` brings the red, green and blue of the photo closer to the map's around it, and `grass` does so only where the photo is green. Only bare ground and paving count, because the plane also saw the people on them. `crossing` gives the height of a road that crosses a spot, or null. */
export async function drawGround(folder, { home, edge, at, cell, covered = () => -9, wet = 1.2, tide = 0, tone = [1, 1, 1], grass = [1, 1, 1], crags = 0, keep = (kind) => kind === 2 || kind === 11, crossing = () => null, most, ...about }, center) {
  const map = around(home, center), box = boxOf(edge), half = ceil(max(...box.map(abs))) + 6, points = await coastPoints(home, half), tops = grid(points, half, cell, keep, max, 1), hit = grid(points, half, cell, () => true, max, 1), filled = grid(points, half, cell, keep, max, 8), lows = grid(points, half, cell, keep, min, 8), fine = max(0.25, cell / 2), photo = await coastPhoto(home, half, fine), own = colorsAt(ownColors(grid(points, half, fine, () => true, max, 5), photo, { say: console.log }));
  const scene = JSON.parse(readFileSync(join(folder, "scene.json"), "utf8")), land = map.land(scene.hills), base = land(at), onLand = landOf(scene, map.offset);
  const low = [box[0], box[1]].map((v) => (floor(v / cell) - 1) * cell), wide = ceil((box[2] - low[0]) / cell) + 2, long = ceil((box[3] - low[1]) / cell) + 2, spot = (k) => [low[0] + (k % wide) * cell, low[1] + floor(k / wide) * cell], up = new Float32Array(wide * long).fill(NaN), hidden = new Uint8Array(wide * long);
  for (let k = 0; k < up.length; k++) {
    const q = spot(k); if (!inside(q, edge)) continue;
    const d = apart(q, edge), under = land(q), over = covered(q); let h = tops.at(...q);
    // Where somebody stood in the way, the ground goes on from its neighbors.
    if (Number.isNaN(h) && !Number.isNaN(hit.at(...q))) h = min(hit.at(...q), filled.at(...q, Infinity));
    // Out at sea there is nothing, and the last rocks go down into the water.
    let v = Number.isNaN(h) || (h < tide && !onLand(q)) ? -0.6 : h;
    // Beside columns the ground is what lies at their feet, and under them it stays below the lowest one close by. Otherwise it would stand up between them in pale spikes.
    if (over > -cell && v > 0.5) { v = min(v, lows.at(...q, v)); if (over > 0) { for (const [a, b] of AROUND) v = min(v, lows.at(q[0] + a * 1.2, q[1] + b * 1.2, v)); v -= min(0.5, over); } }
    if (over > 1.4 && v > 0.5) hidden[k] = 1;
    // The outermost meters dive under the map's own ground, which is the real one there. Where it isn't, they take a little longer.
    const dive = under < v - 1 ? 4 : 2.5; if (d < dive && under > 0.2) v = mix(min(under, v) - 1.2, v, max(0, d - cell) / (dive - cell));
    const road = crossing(q); if (road !== null) v = max(v, road);
    up[k] = v;
  }
  // The water's edge is smooth. Where the map calls a pool between the rocks land, its wet floor shows instead of grass.
  const floors = up.map((v, k) => (Number.isNaN(v) ? 0 : max(0.3, min(1, land(spot(k)) + 0.25)))), ashore = up.map((v, k) => (Number.isNaN(v) || ![[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => onLand([spot(k)[0] + a * cell, spot(k)[1] + b * cell])) ? 0 : 1));
  for (let turn = 0; turn < 3; turn++) { const rough = up.slice(); for (let k = wide + 1; k < up.length - wide - 1; k++) {
    if (Number.isNaN(up[k]) || rough[k] > 1.6 - turn * 0.4) continue;
    let sum = 0, all = 0; for (const [q, w] of [[k, 4], [k - 1, 2], [k + 1, 2], [k - wide, 2], [k + wide, 2], [k - wide - 1, 1], [k - wide + 1, 1], [k + wide - 1, 1], [k + wide + 1, 1]]) if (!Number.isNaN(rough[q])) { sum += rough[q] * w; all += w; }
    up[k] = sum / all;
    if (ashore[k]) up[k] = max(up[k], floors[k]);
  } }
  const shown = (near, wide, much = 1) => { const c = clear(near, wide, much), green = share((c[1] - max(c[0], c[2])) / 10); return c.map((v, j) => v * tone[j] * mix(1, grass[j], green)); };
  const draw = (step) => {
    const g = painted({ sea: -base }), long3 = max(2.4, cell * 2.4) * step, seen = new Map(), known = (k, q) => (q >= 0 && q < up.length && !Number.isNaN(up[q]) ? up[q] : up[k]);
    const corner = (k) => {
      if (!seen.has(k)) {
        const [x, y] = spot(k), n = unitOf([(known(k, k - step) - known(k, k + step)) / (2 * step * cell), 1, -(known(k, k - step * wide) - known(k, k + step * wide)) / (2 * step * cell)]);
        seen.set(k, { p: [x, y, up[k]], n, stone: crags ? share((0.74 - n[1]) / 0.2) : 0 });
      }
      return seen.get(k);
    };
    const between = (a, b) => ({ p: a.p.map((v, j) => (v + b.p[j]) / 2), n: unitOf(a.n.map((v, j) => v + b.n[j])), stone: (a.stone + b.stone) / 2 });
    const show = (q) => {
      if (q.made) return q.made;
      const [x, y, h] = q.p, out = q.stone * 1.1 * crags * (noise(x * 0.75, y * 0.75, h * 0.09) * 0.6 + noise(x * 0.16, y * 0.16, h * 0.3) * 0.7 - 0.65), l = hypot(q.n[0], q.n[2]) || 1, color = shown(own(x, y, cell * step), own(x, y, cell * step * 4));
      return (q.made = [[x + (q.n[0] / l) * out - at[0], h - base, -(y - (q.n[2] / l) * out - at[1])], q.n, q.stone > 0 ? cragColor(q.p, color, q.stone) : color]);
    };
    const paint = (t) => {
      const sides = [0, 1, 2].map((j) => hypot(...t[j].p.map((v, i) => v - t[(j + 1) % 3].p[i]))), j = sides.indexOf(max(...sides));
      if (sides[j] > long3) { const [a, b, c] = [t[j], t[(j + 1) % 3], t[(j + 2) % 3]], m = between(a, b); paint([a, m, c]); paint([m, b, c]); return; }
      g.tri((t[0].p[2] + t[1].p[2] + t[2].p[2]) / 3 < wet ? "paint" : "rock", ...t.map(show));
    };
    for (let j = 0; j + step < long; j += step) for (let i = 0; i + step < wide; i += step) {
      const k = j * wide + i, four = [k, k + step, k + step * wide + step, k + step * wide];
      if (four.some((q) => Number.isNaN(up[q])) || four.every((q) => up[q] < -0.25) || four.every((q) => hidden[q])) continue;
      const [a, b, c, d] = four.map(corner);
      // Cut along the shorter diagonal, so a ledge isn't sawn into teeth.
      for (const t of abs(a.p[2] - c.p[2]) < abs(b.p[2] - d.p[2]) ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]]) paint(t);
    }
    return g;
  };
  const full = draw(1), phone = draw(max(2, ceil(Math.sqrt(full.count() / 42_000))));
  console.log(`${about.id}: ${full.count().toLocaleString("en")} triangles, ${phone.count().toLocaleString("en")} on a phone`);
  const light = await lightSkin({ heights: up.map((v) => (v < -0.6 ? NaN : v - base)), wide, cell, low: [low[0] - at[0], low[1] - at[1]] }, ([x, y]) => shown(own(x + at[0], y + at[1], 1.5), own(x + at[0], y + at[1], 5), 0.95), { most, sea: -base });
  return putPainted(folder, { by: "jasoncartwright", partly: true, source: SCAN, license: "ODbL-1.0", at: map.spot(at), ...about }, { full, small: phone, light });
}
