// The railways over five of London's Thames bridges: OpenStreetMap's tracks, platforms, masts and lines, as `npm run trains` lays them, moved up onto the decks that thames-rail-bridges.mjs draws.
// Usage, from the main folder: node site/scripts/art/thames-rails.mjs places/gb/london
// The map doesn't say how high a bridge is, so the command runs the trains 2 to 8 m too low over the river. The laser scan measured the rails.
// It leaves a file alone that it has already changed. The new file has no `made`, so `npm run trains` leaves it alone too. To read the railways again, delete rails.json, run `npm run trains -- places/gb/london`, and then this.
import { readFileSync, writeFileSync } from "node:fs";
import { between } from "./thames-kit.mjs";

const { abs, cos, hypot, max, min, PI, round, sin } = Math, place = process.argv[2] ?? "places/gb/london", read = (f) => JSON.parse(readFileSync(`${place}/${f}`, "utf8"));
const LOW = read("scene.json").hills.low, [LAT, LON] = read("place.json").center, METERS = 111320;
/** Each bridge's own directions, as in thames-rail-bridges.mjs; where its deck starts and ends; how far the change of height runs out over the land on both sides; how wide the railway is; and the measured height of the rails above the sea. */
const BRIDGES = [
  { from: [51.467108, -0.208993], facing: -106.88, deck: [14, 290], out: [-60, 340], wide: 14, rails: [[-40, 11.4], [0, 11.65], [20, 11.8], [60, 12.1], [120, 12.5], [180, 12.9], [240, 13.3], [290, 13.8], [340, 14.6]] },
  { from: [51.472953, -0.178773], facing: 149.54, deck: [-108, 155], out: [-200, 230], wide: 9, rails: [[-108, 11.1], [0, 11.18], [142, 11.24], [175, 11.4]] },
  { from: [51.505851, -0.119221], facing: 153.66, deck: [-93, 238], out: [-220, 330], wide: 32, rails: [[-93, 12.58], [240, 12.6]] },
  { from: [51.509075, -0.103154], facing: 88.62, deck: [-76, 270], out: [-240, 345], wide: 36, rails: [[-130, 13.4], [0, 13.5], [200, 13.5], [345, 13.6]] },
  // The rails keep their height all the way into Cannon Street station.
  { from: [51.507792, -0.092149], facing: 71.96, deck: [-52, 390], out: [-260, 460], wide: 40, rails: [[-120, 13.8], [0, 13.88], [45, 13.98], [90, 13.92], [140, 13.85], [185, 13.8]] },
].map((b) => {
  const t = (b.facing * PI) / 180, e = (b.from[1] - LON) * METERS * cos((LAT * PI) / 180), n = (b.from[0] - LAT) * METERS;
  return { ...b, at: (x, y) => [(x - e) * cos(t) + (y - n) * sin(t), (y - n) * cos(t) - (x - e) * sin(t)], up: between(b.rails), share: between([[b.out[0], 0], [b.deck[0], 1], [b.deck[1], 1], [b.out[1], 0]]) };
});
/** The bridge that a spot of the railway belongs to. A line may bend away from it on land. The Underground below keeps its own height. */
const owner = ([x, y, z]) => { for (const b of BRIDGES) { const [u, v] = b.at(x, y), past = max(0, b.deck[0] - u, u - b.deck[1]); if (u > b.out[0] && u < b.out[1] && abs(v) < b.wide + past * 0.7 && z + LOW > (past ? 8 : 4)) return { b, u, v }; } };
const moved = (q, over = 0) => { const o = owner(q); if (!o) return q; const k = o.b.share(o.u); return [q[0], q[1], q[2] + (o.b.up(o.u) + over - LOW - q[2]) * k]; };

const unpack = (list) => { const out = []; let at = [0, 0, 0]; for (let i = 0; i + 2 < list.length; i += 3) out.push((at = at.map((v, j) => v + list[i + j] / 10))); return out; };
const pack = (line) => { let last = [0, 0, 0]; return line.flatMap((q) => { const now = q.map((v) => round(v * 10)), d = now.map((v, j) => v - last[j]); last = now; return d; }); };
/** More points where the height changes, so a long straight piece doesn't cut through a deck. */
const finer = (line) => line.flatMap((a, i) => { const b = line[i + 1]; if (!b) return [a]; const o = [a, b].map(owner).find((p) => p), long = hypot(b[0] - a[0], b[1] - a[1]), n = o ? max(1, round(long / 25)) : 1; return Array.from({ length: n }, (_, k) => a.map((v, j) => v + ((b[j] - v) * k) / n)); });
const change = (list, over = 0, fine = true) => { const line = unpack(list); if (!line.some(owner)) return list; return pack((fine ? finer(line) : line).map((q) => moved(q, over))); };

const { made, ...rails } = read("rails.json"); let tracks = 0;
if (!made) { console.log("The railways are already on the bridges."); process.exit(); }
/** Whether the middle of a piece of track lies on one of the models. They have piers of their own, so the tracks there get none. */
const on = (a, b) => { const o = owner(a.map((v, j) => (v + b[j]) / 2)); return Boolean(o && o.u > o.b.deck[0] && o.u < o.b.deck[1]); };
rails.tracks = rails.tracks.flatMap(([kind, ...list]) => {
  if (!unpack(list).some(owner)) return [[kind, ...list]];
  const line = finer(unpack(list)).map((q) => moved(q)), parts = []; tracks++;
  for (let i = 0; i + 1 < line.length; i++) { const k = kind > 1 && kind < 4 && on(line[i], line[i + 1]) ? kind + 2 : kind; if (parts.at(-1)?.kind === k) parts.at(-1).line.push(line[i + 1]); else parts.push({ kind: k, line: [line[i], line[i + 1]] }); }
  return parts.map((p) => [p.kind, ...pack(p.line)]);
});
for (const r of rails.routes) r.line = change(r.line);
rails.platforms = rails.platforms.map((p) => change(p, 1, false));
const masts = []; { let at = [0, 0, 0]; for (let i = 0; i < rails.masts.length; i += 4) { at = at.map((v, j) => v + rails.masts[i + j] / 10); masts.push([moved(at), rails.masts[i + 3]]); } }
const spots = pack(masts.map(([q]) => q)); rails.masts = masts.flatMap(([, turn], i) => [...spots.slice(i * 3, i * 3 + 3), turn]);
writeFileSync(`${place}/rails.json`, `${JSON.stringify(rails)}\n`);
console.log(`${tracks} tracks now run over the Thames bridges at their measured height.`);
