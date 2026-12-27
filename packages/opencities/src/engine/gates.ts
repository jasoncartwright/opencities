import type { Vector2 } from "three";

/** A place where a street and tracks cross at the same height. `shut` while a train comes, stands on it or leaves. */
export type Crossing = { shut: boolean; trains: [way: number, at: number][] };
/** Where cars wait for a train: how far along their route, for cars going forward (1) or back (-1). */
export type Gate = { at: number; way: 1 | -1; crossing: Crossing };
type Spot = { x: number; y: number; z: number };

const SQUARE = 60, LEVEL = 1.6;
/** Finds every street that crosses the way of a train without a bridge. Streets are lists of points east and north, and `lines` are the trains' ways as points in the scene, with the meters to each. Tracks side by side share one crossing, so nobody waits between them. */
export function gatesOf(streets: { points: Vector2[]; heights?: number[] }[], lines: { line: Spot[]; at: number[] }[], ground: (x: number, z: number) => number) {
  const squares = new Map<string, [way: number, piece: number][]>(), crossings: Crossing[] = [];
  const each = (ax: number, ay: number, bx: number, by: number, on: (key: string) => void) => { for (let i = Math.floor(Math.min(ax, bx) / SQUARE); i <= Math.floor(Math.max(ax, bx) / SQUARE); i++) for (let j = Math.floor(Math.min(ay, by) / SQUARE); j <= Math.floor(Math.max(ay, by) / SQUARE); j++) on(`${i},${j}`); };
  lines.forEach(({ line }, w) => { for (let i = 0; i + 1 < line.length; i++) each(line[i].x, -line[i].z, line[i + 1].x, -line[i + 1].z, (key) => { const l = squares.get(key); if (l) l.push([w, i]); else squares.set(key, [[w, i]]); }); });
  const gates = streets.map(({ points, heights }) => {
    const met: { at: number; way: number; along: number }[] = [];
    let gone = 0;
    for (let s = 0; s + 1 < points.length; s++) {
      const a = points[s], b = points[s + 1], ux = b.x - a.x, uy = b.y - a.y, long = Math.hypot(ux, uy), seen = new Set<string>();
      each(a.x, a.y, b.x, b.y, (key) => { for (const [w, i] of squares.get(key) ?? []) {
        if (seen.has(`${w},${i}`)) continue; seen.add(`${w},${i}`);
        const { line, at } = lines[w], p = line[i], q = line[i + 1], vx = q.x - p.x, vy = p.z - q.z, k = ux * vy - uy * vx;
        if (Math.abs(k) < 1e-6) continue;
        const t = ((p.x - a.x) * vy - (-p.z - a.y) * vx) / k, r = ((p.x - a.x) * uy - (-p.z - a.y) * ux) / k;
        if (t < 0 || t > 1 || r < 0 || r > 1) continue;
        const x = a.x + ux * t, y = a.y + uy * t, up = heights ? heights[s] + (heights[s + 1] - heights[s]) * t : ground(x, -y);
        if (Math.abs(p.y + (q.y - p.y) * r - up) < LEVEL) met.push({ at: gone + long * t, way: w, along: at[i] + (at[i + 1] - at[i]) * r });
      } });
      gone += long;
    }
    const out: Gate[] = [];
    let last: { to: number; crossing: Crossing; back: Gate } | null = null;
    for (const m of met.sort((a, b) => a.at - b.at)) {
      if (last && m.at - last.to < 24) { last.to = m.at; last.back.at = m.at + 8; last.crossing.trains.push([m.way, m.along]); continue; }
      const crossing: Crossing = { shut: false, trains: [[m.way, m.along]] }, back: Gate = { at: m.at + 8, way: -1, crossing };
      crossings.push(crossing); out.push({ at: m.at - 8, way: 1, crossing }, back);
      last = { to: m.at, crossing, back };
    }
    return out.filter((g) => g.at > 0 && g.at < gone);
  });
  return { gates, crossings };
}
