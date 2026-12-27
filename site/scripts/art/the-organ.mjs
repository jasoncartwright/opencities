// The Organ, the tall upright columns in the cliff east of the Giant's Causeway. Where the rock face runs, and how high its foot and its top are, comes from Northern Ireland's laser scan of its coast (2021). The single columns are made up, because no survey from the air shows them.
// Run with: node site/scripts/art/the-organ.mjs places/gb/causeway-coast, after causeway-ground.mjs.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { coastPoints, grid, SCAN } from "./coast-scan.mjs";
import { painted, putPainted, unitOf } from "./painted.mjs";
import { around, noise } from "./scan-ground.mjs";
import { mix } from "./tools.mjs";

const { cos, floor, hypot, max, min, PI, sin } = Math, folder = process.argv[2], read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8"));
const HOME = [55.24142, -6.50382], AT = [-12, 0], map = around(HOME, read("place.json").center), base = map.land(read("scene.json").hills)(AT);
const roll = (i, k = 0) => { const v = sin(i * 127.1 + k * 74.7) * 43758.5453; return v - floor(v); };
const top = grid(await coastPoints(HOME, 45), 45, 0.5, () => true, max, 2);

/** Every half meter from south to north: where the ground jumps up the most, its foot and its top. */
const face = [];
for (let y = -26; y <= 21; y += 0.5) { let best = 0, x = -4; for (let a = -8; a <= 4; a += 0.5) { const d = top.at(a + 1, y) - top.at(a, y); if (d > best) { best = d; x = a; } } face.push({ x, y, foot: top.at(x - 1.5, y), top: top.at(x + 2.5, y) }); }
const even = (key, i) => { let sum = 0, n = 0; for (let k = max(0, i - 3); k <= min(face.length - 1, i + 3); k++) if (!Number.isNaN(face[k][key])) { sum += face[k][key]; n++; } return sum / n; };
const line = face.map((f, i) => ({ y: f.y, x: even("x", i), foot: even("foot", i), top: even("top", i) }));
const on = (y) => { const t = max(0, min(line.length - 1.001, (y + 26) * 2)), i = floor(t), a = line[i], b = line[i + 1]; return Object.fromEntries(["x", "foot", "top"].map((k) => [k, mix(a[k], b[k], t - i)])); };

const ROCK = [[58, 52, 46], [78, 70, 60], [98, 88, 74], [120, 109, 92]], MOSS = [96, 98, 58];
function draw(wide, tier) {
  const g = painted(), to = (x, y, h) => [x - AT[0], h - base, -(y - AT[1])];
  for (let row = 0; row < 3; row++) for (let k = 0; ; k++) {
    const y = -26 + (k + (row & 1) / 2) * wide, seed = k * 3 + row; if (y > 21) break;
    const f = on(y), end = min(1, min(y + 26, 21 - y) / 5), all = (f.top - f.foot) * mix(0.75, 1, end), x = f.x - 1.1 + row * wide * 0.85 + (roll(seed) - 0.5) * 0.12;
    // The front ones broke off at different heights, and those behind stand taller.
    const high = f.foot + all * [0.42 + 0.08 * noise(y * 0.35, 3, 7) + 0.12 * roll(seed, 1), 0.62 + 0.05 * noise(y * 0.3, 8, 2) + 0.1 * roll(seed, 2), 0.9 + 0.08 * roll(seed, 3)][row], low = row ? f.foot + all * [0, 0.3, 0.55][row] : f.foot - 1.2;
    const own = 0.8 + 0.42 * roll(seed, 4), turn = roll(seed, 5) * 0.5, ring = Array.from({ length: 6 }, (_, i) => { const a = turn + (i * PI) / 3; return [x + cos(a) * wide * 0.56, y + sin(a) * wide * 0.56]; });
    const color = (h, i) => { const t = max(0, min(2.99, 1.5 * noise(y * 0.5, h * 0.12, row) + 1.3 * roll(seed + floor(h / tier) * 17, 6))), j = floor(t), c = ROCK[j].map((v, q) => mix(v, ROCK[j + 1][q], t - j)), damp = max(0, 1 - (h - f.foot) / 3) * 0.5; return c.map((v, q) => mix(v * own * (i ? 1 : 0.78), MOSS[q], damp * 0.7)); };
    const cap = [122, 116, 92].map((v) => v * own); for (let i = 1; i < 5; i++) g.tri("rock", ...[ring[0], ring[i], ring[i + 1]].map((q) => [to(...q, high), [0, 1, 0], cap]));
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % 6], n = unitOf([(a[0] + b[0]) / 2 - x, 0, -((a[1] + b[1]) / 2 - y)]); if (n[0] > 0.45) return;
      for (let h = high; h > low; h -= tier) { const l = max(low, h - tier), up = color(h - 0.1, 1), dark = color(h - 0.1, 0); g.tri("rock", [to(...a, h), n, up], [to(...a, l), n, dark], [to(...b, l), n, dark]); g.tri("rock", [to(...a, h), n, up], [to(...b, l), n, dark], [to(...b, h), n, up]); }
    });
  }
  return g;
}
const full = draw(0.5, 1.3), small = draw(0.9, 4);
console.log(`Foot ${line[0].foot.toFixed(1)} to ${line.at(-1).foot.toFixed(1)} m, top ${line[0].top.toFixed(1)} to ${line.at(-1).top.toFixed(1)} m. ${full.count()} triangles, ${small.count()} on a phone`);
await putPainted(folder, { id: "the-organ", name: "Giant's Causeway", building: "w177043247", partly: true, at: map.spot(AT), by: "jasoncartwright", source: SCAN, license: "ODbL-1.0", notes: "Drawn in code by site/scripts/art/the-organ.mjs. Where the rock face runs, its foot and its top come from Northern Ireland's laser scan of its coast. The single columns are made up." }, { full, small });
