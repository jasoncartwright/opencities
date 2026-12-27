// Puts shapes on the map whose every corner has a color of its own, such as rock and stones colored from a photo.
// A shape is a list of loose triangles for each surface: meters east, up and south, the way each corner faces, and its color as red, green and blue from 0 to 255.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { MeshoptSimplifier as Simplifier } from "meshoptimizer";
import { packNear } from "../../../packages/opencities/src/builder/detail.mjs";
import { readGlb } from "../../../packages/opencities/src/builder/glb.mjs";
import { addLandmark, addToScene, moved, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";

const { floor, hypot, max, min, round } = Math;
const hex = (c) => `#${c.map((v) => max(0, min(255, round(v))).toString(16).padStart(2, "0")).join("")}`;

/** What is left of a triangle above a height. The map's sea is painted, not deep, so whatever goes under it would show through. `up` reads a corner's height, and `between` makes the corner where a side meets the water. */
function above(three, level, up, between) {
  if (three.every((q) => up(q) >= level)) return [three];
  const left = three.flatMap((a, i) => { const b = three[(i + 1) % 3], [ha, hb] = [up(a) - level, up(b) - level]; return [...(ha >= 0 ? [a] : []), ...(ha >= 0 !== hb >= 0 && ha && hb ? [between(a, b, ha / (ha - hb))] : [])]; });
  return left.slice(2).map((q, i) => [left[0], left[i + 1], q]);
}

/** `sea` is the height of the water in the model's own meters. Nothing under it is drawn. */
export function painted({ sea = -Infinity } = {}) {
  const sets = new Map(), set = (kind) => { if (!sets.has(kind)) sets.set(kind, { position: [], normal: [], color: [] }); return sets.get(kind); };
  const put = (s, [x, y, z], n, c) => { s.position.push(x, y, z); s.normal.push(n[0], n[1], n[2]); s.color.push(c[0], c[1], c[2]); };
  return { sets, count: () => [...sets.values()].reduce((n, s) => n + s.position.length / 9, 0), /** Three corners, each as [spot, direction, color]. */ tri(kind, ...three) { const s = set(kind); for (const t of above(three, sea, (q) => q[0][1], (a, b, at) => a.map((v, i) => v.map((w, j) => w + (b[i][j] - w) * at)))) for (const [p, n, c] of t) put(s, p, n, c); } };
}

/** The `most` colors that stand for a long list best, and which of them each one becomes. */
export function fewColors(colors, most) {
  const n = colors.length / 3, step = max(1, floor(n / 20_000)), some = []; for (let i = 0; i < n; i += step) some.push([colors[i * 3], colors[i * 3 + 1], colors[i * 3 + 2]]);
  some.sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]);
  let list = Array.from({ length: min(most, some.length) }, (_, i) => some[floor(((i + 0.5) * some.length) / min(most, some.length))].slice());
  const nearest = (r, g, b) => { let best = 0, least = Infinity; for (let i = 0; i < list.length; i++) { const d = (list[i][0] - r) ** 2 + (list[i][1] - g) ** 2 + (list[i][2] - b) ** 2; if (d < least) { least = d; best = i; } } return best; };
  for (let t = 0; t < 8; t++) { const sum = list.map(() => [0, 0, 0, 0]); for (const c of some) { const s = sum[nearest(...c)]; s[0] += c[0]; s[1] += c[1]; s[2] += c[2]; s[3]++; } list = list.map((c, i) => (sum[i][3] ? [0, 1, 2].map((j) => sum[i][j] / sum[i][3]) : c)); }
  const known = new Map();
  return { list, of(r, g, b) { const key = (round(r) << 16) | (round(g) << 8) | round(b); if (!known.has(key)) known.set(key, nearest(r, g, b)); return list[known.get(key)]; } };
}

function glbOf(sets) {
  const line = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), chunks = [], g = { asset: { version: "2.0" }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }], meshes: [{ primitives: [] }], materials: [], accessors: [], bufferViews: [], buffers: [] };
  let at = 0;
  const list = (values) => { const b = Buffer.from(Float32Array.from(values).buffer); g.bufferViews.push({ buffer: 0, byteOffset: at, byteLength: b.length }); chunks.push(b); at += b.length; return g.accessors.push({ bufferView: g.bufferViews.length - 1, componentType: 5126, count: values.length / 3, type: "VEC3" }) - 1; };
  for (const [name, { position, normal, color }] of sets) {
    const palette = fewColors(color, floor(250 / sets.size)), shade = new Array(color.length);
    for (let i = 0; i < color.length; i += 3) { const c = palette.of(color[i], color[i + 1], color[i + 2]); for (const j of [0, 1, 2]) shade[i + j] = line(round(c[j]) / 255); }
    g.materials.push({ name, pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0 } });
    g.meshes[0].primitives.push({ attributes: { POSITION: list(position), NORMAL: list(normal), COLOR_0: list(shade) }, material: g.materials.length - 1 });
  }
  g.buffers.push({ byteLength: at });
  let head = JSON.stringify(g); head += " ".repeat((4 - (head.length % 4)) % 4);
  const u = (...v) => Buffer.from(new Uint32Array(v).buffer);
  return Buffer.concat([u(0x46546c67, 2, 28 + head.length + at, head.length, 0x4e4f534a), Buffer.from(head), u(at, 0x004e4942), ...chunks]);
}

/**
 * One surface without gaps, from heights on a square grid, for the light version. People stand on that one even while they see the detailed one, and colors simplified one by one would leave holes between them.
 * `heights` are meters up from the model's own spot, NaN where there is nothing, `low` is the west and south edge of the grid, and `colorAt` paints each triangle from its middle, as [east, north, up].
 */
export async function lightSkin({ heights, wide, cell, low }, colorAt, { most = 9000, error = 0.12, colors = 40, sea = -Infinity } = {}) {
  await Simplifier.ready;
  const at = new Int32Array(heights.length).fill(-1), place = [], index = [];
  heights.forEach((h, k) => { if (!Number.isNaN(h)) { at[k] = place.length / 3; place.push(low[0] + (k % wide) * cell, h, -(low[1] + floor(k / wide) * cell)); } });
  for (let k = 0; k + wide + 1 < heights.length; k++) {
    if (k % wide === wide - 1) continue;
    const [a, b, c, d] = [at[k], at[k + 1], at[k + wide + 1], at[k + wide]];
    if (a >= 0 && b >= 0 && c >= 0 && d >= 0) index.push(...(Math.abs(heights[k] - heights[k + wide + 1]) < Math.abs(heights[k + 1] - heights[k + wide]) ? [a, b, c, a, c, d] : [a, b, d, b, c, d]));
  }
  const spots = new Float32Array(place);
  let list = new Uint32Array(index), wrong = error;
  for (; ; wrong *= 1.25) { list = Simplifier.simplify(new Uint32Array(index), spots, 3, most * 3, wrong, ["ErrorAbsolute"])[0]; if (list.length <= most * 3 || wrong > 3) break; }
  const name = new Map(), corners = [], drawn = [], spotOf = (v) => [spots[v * 3], spots[v * 3 + 1], -spots[v * 3 + 2]];
  for (let i = 0; i < list.length; i += 3) for (const t of above([0, 1, 2].map((j) => spotOf(list[i + j])), sea, (q) => q[1], (a, b, at) => a.map((v, j) => v + (b[j] - v) * at))) {
    const three = t.map((q) => { const c = q.map((v) => round(v * 10)), key = c.join(); if (!name.has(key)) { name.set(key, corners.length); corners.push(c); } return name.get(key); });
    if (new Set(three).size === 3) drawn.push(...three);
  }
  const paint = []; for (let i = 0; i < drawn.length; i += 3) paint.push(...colorAt([0, 2, 1].map((j) => (corners[drawn[i]][j] + corners[drawn[i + 1]][j] + corners[drawn[i + 2]][j]) / 30)));
  const palette = fewColors(paint, colors), groups = new Map();
  for (let i = 0; i < drawn.length; i += 3) { const c = hex(palette.of(paint[i], paint[i + 1], paint[i + 2])); if (!groups.has(c)) groups.set(c, []); groups.get(c).push(drawn[i], drawn[i + 1], drawn[i + 2]); }
  console.log(`The light version has ${drawn.length / 3} triangles and is at most ${wrong.toFixed(2)} m off.`);
  return { corners: corners.flatMap((c, i) => (i ? c.map((v, j) => v - corners[i - 1][j]) : c)), faces: [...groups].map(([c, f]) => [c, "plain", ...f]) };
}

/** A painted shape as a light version, corner for corner, for one that was drawn simply enough already. Its corners count north where the detailed shape counts south. */
export function lightOf({ sets }, colors = 24) {
  const color = [], name = new Map(), corners = [], drawn = [];
  for (const s of sets.values()) for (let i = 0; i < s.position.length; i += 9) {
    const three = [0, 3, 6].map((j) => { const c = [round(s.position[i + j] * 10), round(s.position[i + j + 1] * 10), round(-s.position[i + j + 2] * 10)], key = c.join(); if (!name.has(key)) { name.set(key, corners.length); corners.push(c); } return name.get(key); });
    if (new Set(three).size === 3) { drawn.push(three); color.push(...[0, 1, 2].map((j) => (s.color[i + j] + s.color[i + 3 + j] + s.color[i + 6 + j]) / 3)); }
  }
  const palette = fewColors(color, colors), groups = new Map();
  drawn.forEach((t, i) => { const c = hex(palette.of(color[i * 3], color[i * 3 + 1], color[i * 3 + 2])); if (!groups.has(c)) groups.set(c, []); groups.get(c).push(...t); });
  return { corners: corners.flatMap((c, i) => (i ? c.map((v, j) => v - corners[i - 1][j]) : c)), faces: [...groups].map(([c, f]) => [c, "plain", ...f]) };
}

/** Adds a painted shape to a place, as `npm run landmark` would. `small` is the shape for phones, where simplifying `full` would tear it, and `light` comes from lightSkin. */
export async function putPainted(folder, about, { full, small, light }) {
  const dir = mkdtempSync(join(tmpdir(), "painted-")), file = join(dir, "model.glb");
  try {
    writeFileSync(file, glbOf(full.sets));
    const model = await addLandmark(folder, file, about, console.log);
    if (small) {
      writeFileSync(file, glbOf(small.sets));
      const { soup, ...pictures } = await readGlb(readFileSync(file)), made = await packNear(moved(soup, {}), pictures);
      writeFileSync(join(folder, "near", `${model.id}-small.bin`), made.small);
      console.log(`On a phone it has ${made.smallFaces.toLocaleString("en")} triangles and downloads ${round(made.small.length / 1024)} KB.`);
    }
    if (light) {
      Object.assign(model, light);
      saveModel(folder, model);
      writeFileSync(join(folder, "scene.json"), JSON.stringify(addToScene(JSON.parse(readFileSync(join(folder, "scene.json"), "utf8")), model, JSON.parse(readFileSync(join(folder, "place.json"), "utf8")).center)));
    }
    return model;
  } finally { rmSync(dir, { recursive: true }); }
}
export const unitOf = (v) => { const l = hypot(...v) || 1; return v.map((q) => q / l); };
