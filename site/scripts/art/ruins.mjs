// Draws the walls of a ruin, with the broken tops that a laser scan found. A wall is a line on the ground; where it stands exactly, and how high it still is every half meter, comes from the scan.
import { grid } from "./coast-scan.mjs";
import { unitOf } from "./painted.mjs";
import { noise } from "./scan-ground.mjs";

const { ceil, hypot, max, min } = Math;

/** The corners of a round tower's wall, as one closed line that starts in the east and runs north. */
export const roundTower = ([x, y], r, many = 28) => Array.from({ length: many + 1 }, (_, i) => [x + Math.cos((i * 2 * Math.PI) / many) * r, y + Math.sin((i * 2 * Math.PI) / many) * r]);

/**
 * Walls for `points` of the scan. `bare` is the ground under a spot in meters above the sea, and `to` turns a spot into the model's own meters.
 * Each wall has a `line` in meters, its `thick`, and `holes`: how far along the line each one's middle is, how `wide` it is, and its `low` and `high` edge above the ground beside it.
 */
export function wallsOf(points, half, { bare, to, color, kind = "stone" }) {
  const cell = 0.25, top = grid(points, half, cell, () => true, max, 1);
  /** The highest point near a spot, or null where nothing stands. */
  const over = (x, y) => { let m = null; for (const a of [-0.2, 0.2]) for (const b of [-0.2, 0.2]) { const h = top.at(x + a, y + b); if (!Number.isNaN(h) && (m === null || h > m)) m = h; } return m; };
  return (g, { line, thick = 1.1, holes = [], least = 0.7, snap = 1.1 }, { step = 0.55, tall = 1.1 } = {}) => {
    const lengths = line.slice(1).map((q, i) => hypot(q[0] - line[i][0], q[1] - line[i][1])), all = lengths.reduce((a, b) => a + b, 0), closed = hypot(line[0][0] - line.at(-1)[0], line[0][1] - line.at(-1)[1]) < 0.1;
    const spot = (d) => { let i = 0; while (i < lengths.length - 1 && d > lengths[i]) d -= lengths[i++]; const [a, b] = [line[i], line[i + 1]], t = d / lengths[i]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
    // Stops every `step`, and one at each corner and at both edges of each hole.
    const edges = [0, all, ...lengths.map((_, i) => lengths.slice(0, i + 1).reduce((a, b) => a + b, 0)), ...holes.flatMap((h) => [h.at - h.wide / 2, h.at + h.wide / 2])], stops = [...edges];
    for (let d = step; d < all; d += step) if (edges.every((e) => Math.abs(e - d) > step * 0.45)) stops.push(d);
    stops.sort((a, b) => a - b);
    const seen = stops.filter((d, i) => !i || d - stops[i - 1] > 0.02).map((d) => {
      const [x, y] = spot(d), before = spot(max(0, d - 0.3)), after = spot(min(all, d + 0.3)), l = hypot(after[0] - before[0], after[1] - before[1]) || 1, side = [-(after[1] - before[1]) / l, (after[0] - before[0]) / l];
      let sum = 0, many = 0, high = null;
      for (let s = -snap; s <= snap; s += 0.2) { const q = [x + side[0] * s, y + side[1] * s], h = over(...q); if (h !== null && h - bare(q) > least) { sum += s; many++; } }
      const off = many ? sum / many : 0; for (let s = -0.4; s <= 0.4; s += 0.2) { const h = over(x + side[0] * (off + s), y + side[1] * (off + s)); if (h !== null && (high === null || h > high)) high = h; }
      return { d, x, y, side, off, high: high ?? -99 };
    });
    // The line keeps still where the scan is of two minds.
    const even = seen.map((_, i) => { const near = seen.slice(max(0, i - 3), i + 4).map((q) => q.off).sort((a, b) => a - b); return near[near.length >> 1]; });
    const at = seen.map((q, i) => { const c = [q.x + q.side[0] * even[i], q.y + q.side[1] * even[i]], [l, r] = [1, -1].map((s) => [c[0] + (q.side[0] * s * thick) / 2, c[1] + (q.side[1] * s * thick) / 2]), floors = [l, r, c].map(bare); return { d: q.d, l, r, ground: max(floors[0], floors[1]), foot: min(...floors) - 1.2, high: q.high }; });
    if (closed) at[at.length - 1] = { ...at[0], d: at.at(-1).d };
    const face = (a, b, out, [ha, hb], [la, lb]) => {
      const rows = max(1, ceil(max(ha - la, hb - lb) / tall - 0.2)), put = (q, h, l, t) => { const z = h + ((l - h) * t) / rows; return [to(...q, z), out, color(q, z, false)]; };
      for (let r = 0; r < rows; r++) { const [p, q, s, t] = [put(a, ha, la, r), put(b, hb, lb, r), put(b, hb, lb, r + 1), put(a, ha, la, r + 1)]; g.tri(kind, p, t, s); g.tri(kind, p, s, q); }
    };
    const flat = (a, b, [ha, hb], up, crown) => { const n = [0, up, 0], [p, q, s, t] = [[a.l, ha], [b.l, hb], [b.r, hb], [a.r, ha]].map(([c, h]) => [to(...c, h), n, color(c, h, crown)]); g.tri(kind, p, q, s); g.tri(kind, p, s, t); };
    const stands = (i) => at[i] && at[i + 1] && min(at[i].high - at[i].ground, at[i + 1].high - at[i + 1].ground) > least, end = (q, away) => face(q.l, q.r, away, [q.high, q.high], [q.foot, q.foot]);
    for (let i = 0; i + 1 < at.length; i++) {
      if (!stands(i)) continue;
      const a = at[i], b = at[i + 1], l = hypot(b.l[0] - a.l[0], b.l[1] - a.l[1]) || 1, along = [(b.l[0] - a.l[0]) / l, 0, -(b.l[1] - a.l[1]) / l], out = unitOf([a.l[0] - a.r[0] + b.l[0] - b.r[0], 0, -(a.l[1] - a.r[1] + b.l[1] - b.r[1])]), back = out.map((v) => -v), middle = (a.d + b.d) / 2, tops = [a.high, b.high], feet = [a.foot, b.foot];
      flat(a, b, tops, 1, true);
      const parts = holes.filter((h) => Math.abs(middle - h.at) < h.wide / 2).map((h) => { const low = min(a.ground, b.ground) + h.low; return [low, min(min(...tops) - 0.35, low + h.high - h.low), h]; }).filter(([low, high]) => high > low + 0.3).sort((p, q) => q[0] - p[0]);
      let from = tops; const sides = (hs, ls) => { face(a.l, b.l, out, hs, ls); face(b.r, a.r, back, [hs[1], hs[0]], [ls[1], ls[0]]); };
      for (const [low, high, h] of parts) {
        sides(from, [high, high]); flat(a, b, [high, high], -1, false); flat(a, b, [low, low], 1, true);
        if (Math.abs(a.d - (h.at - h.wide / 2)) < 0.03) face(a.l, a.r, along, [high, high], [low, low]);
        if (Math.abs(b.d - (h.at + h.wide / 2)) < 0.03) face(b.l, b.r, along.map((v) => -v), [high, high], [low, low]);
        from = [low, low];
      }
      sides(from, feet);
      if (!closed || i) { if (!stands(i - 1)) end(a, along.map((v) => -v)); }
      if (!closed || i + 2 < at.length) { if (!stands(i + 1)) end(b, along); }
    }
    return g;
  };
}
/** Rubble of a rough color, from dark to light by where it is. */
export const rubble = (base, spread = 0.35) => ([x, y], h) => { const t = 1 + spread * (noise(x * 0.55, y * 0.55, h * 0.6) * 0.5 + noise(x * 2.1, y * 2.1, h * 2.3) * 0.5 - 0.5) * 2; return base.map((v) => max(12, min(235, v * t))); };
