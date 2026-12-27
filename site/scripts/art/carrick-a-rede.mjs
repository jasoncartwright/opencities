// The rope bridge of Carrick-a-Rede and the two cliffs it joins. How high it hangs, how far it sags and how wide it is come from Northern Ireland's laser scan of its coast (2021), which hit it about 500 times. The ropes, the net and the boards are simplified.
// Run with: node site/scripts/art/carrick-a-rede.mjs places/gb/causeway-coast, after causeway-ground.mjs. Add "rock" or "bridge" to draw only one.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { CARRICK as HOME, CARRICK_ROCK } from "./causeway-patches.mjs";
import { SCAN } from "./coast-scan.mjs";
import { drawGround } from "./coast-ground.mjs";
import { lightOf, painted, putPainted, unitOf } from "./painted.mjs";
import { around } from "./scan-ground.mjs";

const { hypot, sin } = Math, folder = process.argv[2], only = process.argv[3], read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), { center } = read("place.json");
const about = { name: "Carrick-a-Rede Rope Bridge", building: "w28524490", by: "jasoncartwright" };

if (only !== "bridge") await drawGround(folder, {
  home: HOME, edge: CARRICK_ROCK, at: [-60, 60], cell: 0.85, crags: 0.5, tide: 0.9, tone: [0.86, 0.8, 0.72], keep: (kind) => kind === 2, most: 6000, id: "carrick-a-rede-rock", ...about,
  notes: "Drawn in code by site/scripts/art/carrick-a-rede.mjs from Northern Ireland's laser scan of its coast, with colors from the photo taken with it. How the basalt looks from the side is made up.",
}, center);

if (only !== "rock") {
  const AT = [-18, 40], map = around(HOME, center), base = map.land(read("scene.json").hills)(AT), to = ([x, y, h]) => [x - AT[0], h - base, -(y - AT[1])], less = (a, b) => a.map((v, j) => v - b[j]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // From the cliff on the land to the island, as the scan found it: spot, and height of the boards.
  const PATH = [[-25.3, 11.7, 21.42], [-22.1, 13.6, 21.14], [-17.6, 16.6, 21.06], [-13.2, 19.6, 21.24], [-9.7, 22, 21.62]], parts = PATH.slice(1).map((q, i) => hypot(q[0] - PATH[i][0], q[1] - PATH[i][1])), long = parts.reduce((a, b) => a + b, 0);
  const at = (d) => { let i = 0; while (i < parts.length - 1 && d > parts[i]) d -= parts[i++]; const [a, b] = [PATH[i], PATH[i + 1]], t = d / parts[i]; return a.map((v, j) => v + (b[j] - v) * t); }, dir = unitOf([PATH.at(-1)[0] - PATH[0][0], PATH.at(-1)[1] - PATH[0][1], 0]), side = [-dir[1], dir[0]];
  const on = (d, s, up) => { const [x, y, h] = at(d); return [x + side[0] * s, y + side[1] * s, h + up]; };
  const draw = (fine, plain = false) => {
    const g = painted(), roll = (i) => { const v = sin(i * 127.1) * 43758.5453; return v - Math.floor(v); };
    const box = (kind, [a, b, c, d], thick, color) => { const p = [a, b, c, d].map(to), q = p.map(([x, y, z]) => [x, y - thick, z]), n = [0, 1, 0]; g.tri(kind, ...[p[0], p[1], p[2]].map((v) => [v, n, color])); g.tri(kind, ...[p[0], p[2], p[3]].map((v) => [v, n, color])); const under = color.map((v) => v * 0.6); g.tri(kind, ...[q[0], q[2], q[1]].map((v) => [v, [0, -1, 0], under])); g.tri(kind, ...[q[0], q[3], q[2]].map((v) => [v, [0, -1, 0], under])); for (let i = 0; i < 4; i++) { const [e, f] = [i, (i + 1) % 4], m = unitOf(cross(less(p[f], p[e]), [0, 1, 0])); g.tri(kind, [p[e], m, under], [q[e], m, under], [q[f], m, under]); g.tri(kind, [p[e], m, under], [q[f], m, under], [p[f], m, under]); } };
    /** A rope or a pole between two spots. */
    const rope = (a, b, r, color, kind = "rope", sides = fine ? 5 : 3) => { const [p, q] = [to(a), to(b)], along = unitOf(less(q, p)), u = unitOf(cross(along, Math.abs(along[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), v = cross(along, u), ring = Array.from({ length: sides }, (_, i) => { const t = (i * 2 * Math.PI) / sides; return u.map((w, j) => w * Math.cos(t) + v[j] * sin(t)); }); for (let i = 0; i < sides; i++) { const [m, n] = [ring[i], ring[(i + 1) % sides]], c = [[p, m], [q, m], [q, n], [p, n]].map(([s, k]) => [s.map((w, j) => w + k[j] * r), k, color]); g.tri(kind, c[0], c[1], c[2]); g.tri(kind, c[0], c[2], c[3]); } };
    const ROPE = [176, 158, 120], NET = [92, 112, 104], WOOD = [134, 112, 84], STEEL = [120, 124, 126], step = fine ? 0.25 : 1;
    // People stand on the plain version, so its boards and stairs have no gaps to fall through.
    if (plain) for (let d = -0.5; d < long + 0.5; d += 1) { const e = Math.min(long + 0.5, d + 1); box("wood", [on(d, -0.6, 0.03), on(e, -0.6, 0.03), on(e, 0.6, 0.03), on(d, 0.6, 0.03)], 0.06, WOOD); }
    // Boards along the bridge, two side by side, on battens that stick out to the ropes.
    else for (let d = 0, i = 0; d < long - 0.01; d += 2.2, i++) for (const s of [-0.32, 0.02]) { const e = Math.min(long, d + 2.17), tone = 0.85 + 0.3 * roll(i * 2 + s); for (let a = d; a < e - 0.01; a += 1.1) { const b = Math.min(e, a + 1.1); box("wood", [on(a, s, 0.03), on(b, s, 0.03), on(b, s + 0.3, 0.03), on(a, s + 0.3, 0.03)], 0.05, WOOD.map((v) => v * tone)); } }
    if (!plain) for (let d = 0.2; d < long; d += fine ? 0.55 : 2.2) box("wood", [on(d, -0.46, -0.02), on(d + 0.09, -0.46, -0.02), on(d + 0.09, 0.46, -0.02), on(d, 0.46, -0.02)], 0.07, WOOD.map((v) => v * 0.7));
    for (const s of [-1, 1]) {
      // Two thick ropes to hold on to and two that carry the boards, with a net between them.
      for (const [out, up, r] of [[0.66, 1.06, 0.045], [0.6, 0.62, 0.022], [0.46, -0.05, 0.05]]) for (let d = 0; d < long - 0.01; d += 1.1) rope(on(d, s * out, up), on(Math.min(long, d + 1.1), s * out, up), r, ROPE);
      if (!plain) for (let d = 0; d < long - 0.01; d += step) { rope(on(d, s * 0.66, 1.06), on(Math.min(long, d + step), s * 0.46, -0.05), 0.012, NET, "rope", 3); rope(on(Math.min(long, d + step), s * 0.66, 1.06), on(d, s * 0.46, -0.05), 0.012, NET, "rope", 3); }
      for (const d of [0, long]) { rope(on(d, s * 0.7, -1.4), on(d, s * 0.7, 1.35), 0.07, STEEL, "steel"); rope(on(d, s * 0.66, 1.06), on(d ? long + 3.2 : -3.2, s * 0.9, d ? 0.2 : -0.3), 0.04, ROPE); }
    }
    // The steep steel stairs down to it from the land.
    const [t, b] = [[-26, 2.6, 28.1], [-25.8, 11.2, 21.45]], n = fine ? 25 : 9, s = 0.45, run = less(b, t);
    for (let i = 0; i < n; i++) { const [p, q] = [i / n, (i + (plain ? 1 : 0.9)) / n].map((k) => t.map((v, j) => v + run[j] * k)), h = p[2], end = plain ? q[2] : h; box("steel", [[p[0] - s, p[1], h], [p[0] + s, p[1], h], [q[0] + s, q[1], end], [q[0] - s, q[1], end]].reverse(), 0.05, STEEL); }
    for (const x of [-s, s]) { rope([t[0] + x, t[1], t[2] - 0.15], [b[0] + x, b[1], b[2] - 0.15], 0.06, STEEL, "steel"); rope([t[0] + x, t[1], t[2] + 1], [b[0] + x, b[1], b[2] + 1], 0.03, STEEL, "steel"); for (let i = 0; i <= 5; i++) { const q = t.map((v, j) => v + (run[j] * i) / 5); rope([q[0] + x, q[1], q[2] - 1.2], [q[0] + x, q[1], q[2] + 1], 0.03, STEEL, "steel"); } }
    return g;
  };
  const full = draw(true), small = draw(false);
  console.log(`The bridge is ${long.toFixed(1)} m long. ${full.count()} triangles, ${small.count()} on a phone`);
  await putPainted(folder, { id: "carrick-a-rede-rope-bridge", ...about, at: map.spot(AT), partly: true, source: SCAN, license: "ODbL-1.0", notes: "Drawn in code by site/scripts/art/carrick-a-rede.mjs. Its height, its sag and its width come from Northern Ireland's laser scan of its coast. The ropes, the net, the boards and the stairs are simplified." }, { full, small, light: lightOf(draw(false, true)) });
}
