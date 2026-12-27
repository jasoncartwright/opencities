// The Causeway Coast in Northern Ireland, from its open laser scans and heights, all under the Open Government Licence. The coast itself was flown in 2021, about 200 m inland, and the Bann as far as Coleraine. Around the towns there is a scan of 2010, and beyond that the national survey has a height every 10 m.
// The coast's points come from the same service as Belfast's, and `belfast.mjs` reads them.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { belfastPhoto as coastPhoto, COAST, EMPTY, pointsAround } from "./belfast.mjs";
import { fromIrishGrid } from "./dublin.mjs";
import { EARTH, METERS } from "./geo.mjs";
import { cacheDir, getBytes } from "./net.mjs";
import { filesIn } from "./poland.mjs";
import { fitRoofs } from "./prague.mjs";

export const CAUSEWAY = [55.07, -6.8, 55.38, -6.27];
export { COAST, coastPhoto };
export const TOWNS = { name: "Land & Property Services, OSNI Open Data: River Basin LIDAR 2010 and 10 m DTM, edited by OpenCities", license: "OGL-UK-3.0", url: "https://www.opendatani.gov.uk/dataset/osni-open-data-river-basin-lidar-2010-dtms-and-dsms", notice: "Contains public sector information licensed under the terms of the Open Government Licence v3.0." };

export const CAUSEWAY_PHOTO = { name: "Department of Agriculture, Environment and Rural Affairs (DAERA) and Bluesky, 2021 NI 3D Coastal Survey. Away from the coast, contains modified Copernicus Sentinel data 2025", license: "OGL-UK-3.0; Copernicus Sentinel data terms (free, full and open)", url: "https://www.arcgis.com/home/item.html?id=9c0fd3d15cfd446a9678cd6ea4d54dc7" };

const SCAN = (name) => `https://opendatani.blob.core.windows.net/lpslidar/${name}.zip`;
/** The bare ground of 2010 in squares of 1 km, and for Bushmills also the points on its roofs. */
const OLD = [SCAN("Coleraine-Portstewart-Portrush_15_03_2010"), SCAN("Bushmills_15_03_2010")];
/** The national survey's heights, as lists of east, north and height. Sheets 1 to 25 cover this coast. */
const SHEETS = "https://admin.opendatani.gov.uk/dataset/bea57cd0-c9aa-45cd-b048-3b6d60b04fbe/resource/2974c9cb-0027-4ee4-9095-02c50b6b73a7/download/osni_10m_dtm_sheets_1-50.zip";
/** The part of the Irish Grid that is kept from them, in meters, and how far apart they are. */
const WIDE = { east: 262000, north: 423000, cols: 5300, rows: 2700, cell: 10 };

const SIDE = 128;
/** Heights in decimeters on a square meter grid, in blocks, because most of a map of the coast is sea or was never flown. */
export class Blocks {
  constructor(n) { this.n = n; this.wide = Math.ceil(n / SIDE); this.map = new Map(); }
  get(c, r) { if (c < 0 || r < 0 || c >= this.n || r >= this.n) return EMPTY; const b = this.map.get((r >> 7) * this.wide + (c >> 7)); return b ? b[(r & 127) * SIDE + (c & 127)] : EMPTY; }
  set(c, r, v) { const k = (r >> 7) * this.wide + (c >> 7); let b = this.map.get(k); if (!b) this.map.set(k, (b = new Int16Array(SIDE * SIDE).fill(EMPTY))); b[(r & 127) * SIDE + (c & 127)] = v; }
  /** Calls `each(column, row, value)` for every known spot. */
  each(on) { for (const [k, b] of this.map) { const c0 = (k % this.wide) * SIDE, r0 = Math.floor(k / this.wide) * SIDE; for (let i = 0; i < b.length; i++) if (b[i] !== EMPTY) on(c0 + (i & 127), r0 + (i >> 7), b[i]); } }
  save(file) { const keys = [...this.map.keys()], out = Buffer.alloc(8 + keys.length * (4 + SIDE * SIDE * 2)); out.writeUInt32LE(this.n, 0); out.writeUInt32LE(keys.length, 4); keys.forEach((k, i) => { out.writeUInt32LE(k, 8 + i * 4); const b = this.map.get(k); Buffer.from(b.buffer, b.byteOffset, b.byteLength).copy(out, 8 + keys.length * 4 + i * SIDE * SIDE * 2); }); writeFileSync(file, out); }
  static load(file) { const b = readFileSync(file), out = new Blocks(b.readUInt32LE(0)), many = b.readUInt32LE(4), all = new Int16Array(b.buffer.slice(b.byteOffset + 8 + many * 4, b.byteOffset + b.length)); for (let i = 0; i < many; i++) out.map.set(b.readUInt32LE(8 + i * 4), all.subarray(i * SIDE * SIDE, (i + 1) * SIDE * SIDE)); return out; }
}

const metersOf = ([lat0, lon0], half) => { const kx = METERS * Math.cos((lat0 * Math.PI) / 180); return (lat, lon) => [(lon - lon0) * kx + half, half - (lat - lat0) * METERS]; };

/** Lines of numbers, much faster than splitting them into words. Calls `each(east, north, height)`. */
function lines(b, each) {
  const v = [0, 0, 0];
  for (let at = 0; at < b.length; ) {
    let k = 0;
    while (at < b.length && b[at] !== 10) {
      if (b[at] <= 32) { at++; continue; }
      let n = 0, sign = 1, dot = 0;
      for (; at < b.length && b[at] > 32; at++) { const c = b[at]; if (c === 45) sign = -1; else if (c === 46) dot = 1; else { n = n * 10 + c - 48; if (dot) dot *= 10; } }
      if (k < 3) v[k++] = (sign * n) / (dot || 1);
    }
    at++;
    if (k === 3) each(v[0], v[1], v[2]);
  }
}

/** Turns the Irish Grid into columns and rows, near one spot of it. Straight lines over 2 km are right to within a few centimeters. */
function fromGrid(east, north, spot) {
  const S = 2000, [a, b, c, d] = [[0, 0], [S, 0], [0, S], [S, S]].map(([x, y]) => spot(...fromIrishGrid(east + x, north + y)));
  return (e, n) => { const u = (e - east) / S, v = (n - north) / S; return [0, 1].map((i) => (a[i] * (1 - u) + b[i] * u) * (1 - v) + (c[i] * (1 - u) + d[i] * u) * v); };
}

/** The scan of 2010: bare ground everywhere, and tops where there are points. */
async function older(spot, n, ground, top) {
  for (const url of OLD) for (const f of filesIn(await getBytes(url, { timeout: 900_000 }))) {
    if (/\/DTM_1M\/[^/]*\.asc$/i.test(f.name)) {
      const text = f.read(), head = text.toString("latin1", 0, 300).split(/\r?\n/).slice(0, 6).map((l) => l.trim().split(/\s+/)), [cols, rows, x, y] = head.map((l) => Number(l[1])), middle = /center/i.test(head[2][0]) ? 0 : 0.5, to = fromGrid(x, y, spot);
      let at = 0, k = 0;
      for (let i = 0; i < 6; at++) if (text[at] === 10) i++;
      for (; at < text.length && k < cols * rows; k++) {
        while (text[at] <= 32) at++;
        let v = 0, sign = 1, dot = 0;
        for (; at < text.length && text[at] > 32; at++) { const c = text[at]; if (c === 45) sign = -1; else if (c === 46) dot = 1; else { v = v * 10 + c - 48; if (dot) dot *= 10; } }
        v = (sign * v) / (dot || 1);
        if (v < -9 || v > 600) continue;
        const [c, r] = to(x + (k % cols) + middle, y + rows - 1 - Math.floor(k / cols) + middle);
        // The two grids are turned against each other, so each height also goes to the squares it touches.
        for (const [i, j] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) { const p = Math.floor(c + i), q = Math.floor(r + j); if (p >= 0 && q >= 0 && p < n && q < n) ground.set(p, q, Math.round(v * 10)); }
      }
    } else if (/_raw\.xyz$/i.test(f.name)) {
      let to;
      lines(f.read(), (e, m, v) => { to ??= fromGrid(Math.floor(e / 1000) * 1000, Math.floor(m / 1000) * 1000, spot); const [c, r] = to(e, m).map(Math.floor), h = Math.round(v * 10); if (c >= 0 && r >= 0 && c < n && r < n && v > -9 && v < 600 && h > top.get(c, r)) top.set(c, r, h); });
    }
  }
}

/** The height of the ground under roofs and trees: the middle of the nearest known spots around each, at most 40 m away. */
function under(ground, top) {
  const add = [];
  top.each((c, r) => {
    if (ground.get(c, r) !== EMPTY) return;
    for (let far = 1; far <= 40; far += far < 6 ? 1 : 3) {
      const seen = [];
      for (let i = 0; i < 16; i++) { const v = ground.get(c + Math.round(Math.cos((i * Math.PI) / 8) * far), r + Math.round(Math.sin((i * Math.PI) / 8) * far)); if (v !== EMPTY) seen.push(v); }
      if (seen.length >= 5) { add.push(c, r, seen.sort((a, b) => a - b)[seen.length >> 1]); break; }
    }
  });
  for (let i = 0; i < add.length; i += 3) ground.set(add[i], add[i + 1], add[i + 2]);
}

/** The ground and the top of whatever stands on it around a center, both in `Blocks`. Kept on disk, because it takes some minutes. */
async function survey(center, half) {
  const n = half * 2, file = join(cacheDir, `causeway-${createHash("sha256").update(JSON.stringify([center, half, 3])).digest("hex").slice(0, 20)}`), names = ["ground", "top"];
  if (names.every((q) => existsSync(`${file}-${q}`))) { const [ground, top] = names.map((q) => Blocks.load(`${file}-${q}`)); return { ground, top, n, half }; }
  const [ground, top, low, high] = Array.from({ length: 4 }, () => new Blocks(n)), spot = metersOf(center, half);
  await older(spot, n, ground, top);
  await pointsAround(center, half, (points, kinds) => {
    for (let i = 0; i < kinds.length; i++) {
      const kind = kinds[i];
      // Noise, and the sea.
      if (kind === 7 || kind === 9 || kind === 18) continue;
      const lat = (Math.atan(Math.sinh(points[i * 3 + 1] / EARTH)) * 180) / Math.PI, lon = ((points[i * 3] / EARTH) * 180) / Math.PI, [c, r] = spot(lat, lon).map(Math.floor);
      if (c < 0 || r < 0 || c >= n || r >= n) continue;
      const v = Math.round(points[i * 3 + 2] * 10), was = high.get(c, r);
      if (v > was) high.set(c, r, v);
      // Ground, paving, and ground that the survey sets aside beside water.
      if (kind === 2 || kind === 11 || kind === 20) { const now = low.get(c, r); if (now === EMPTY || v < now) low.set(c, r, v); }
    }
  });
  low.each((c, r, v) => ground.set(c, r, v)); high.each((c, r, v) => top.set(c, r, v));
  under(ground, top);
  mkdirSync(cacheDir, { recursive: true });
  names.forEach((q, i) => [ground, top][i].save(`${file}-${q}`));
  return { ground, top, n, half };
}
const kept = new Map();
/** The scans around a center, read once for the ground and the roofs. */
export const levels = (center, half) => { const key = `${center} ${half}`; if (!kept.has(key)) kept.set(key, survey(center, half)); return kept.get(key); };
const around = ([s, w, n, e]) => ({ center: [(s + n) / 2, (w + e) / 2], half: Math.ceil(((n - s) * METERS) / 2) + 40 });

/** The national survey's heights, in decimeters, row by row from the south. */
async function sheets() {
  const file = join(cacheDir, "causeway-osni-10m");
  if (!existsSync(file)) {
    const { east, north, cols, rows, cell } = WIDE, up = new Int16Array(cols * rows).fill(EMPTY);
    for (const f of filesIn(await getBytes(SHEETS, { timeout: 900_000 }))) {
      const no = Number(/^Sheet(\d+)/i.exec(f.name)?.[1]);
      if (!(no <= 25)) continue;
      lines(f.read(), (e, m, v) => { const c = Math.floor((e - east) / cell), r = Math.floor((m - north) / cell); if (c >= 0 && r >= 0 && c < cols && r < rows) up[r * cols + c] = Math.round(v * 10); });
    }
    mkdirSync(cacheDir, { recursive: true });
    writeFileSync(file, Buffer.from(up.buffer));
  }
  const b = readFileSync(file);
  return new Int16Array(b.buffer, b.byteOffset, WIDE.cols * WIDE.rows);
}

/** Meters on the Irish Grid from latitude and longitude, near a center: the other way around from `fromIrishGrid`, by asking it a few times. */
function toGrid(center) {
  const kx = METERS * Math.cos((center[0] * Math.PI) / 180);
  let [e, n] = [295000, 440000];
  const near = (lat, lon, e0, n0) => { let [a, b] = [e0, n0]; for (let i = 0; i < 4; i++) { const [y, x] = fromIrishGrid(a, b); a += (lon - x) * kx; b += (lat - y) * METERS; } return [a, b]; };
  [e, n] = near(...center, e, n);
  // Worked out in full every 2 km, with straight lines between.
  const STEP = 2000, known = new Map(), knot = (i, j) => { const k = i * 1000 + j; if (!known.has(k)) known.set(k, near(center[0] + (j * STEP) / METERS, center[1] + (i * STEP) / kx, e + i * STEP, n + j * STEP)); return known.get(k); };
  return (lat, lon) => {
    const x = ((lon - center[1]) * kx) / STEP, y = ((lat - center[0]) * METERS) / STEP, i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, [a, b, c, d] = [knot(i, j), knot(i + 1, j), knot(i, j + 1), knot(i + 1, j + 1)];
    return [0, 1].map((q) => (a[q] * (1 - u) + b[q] * u) * (1 - v) + (c[q] * (1 - u) + d[q] * u) * v);
  };
}

/** The bare ground, for `ground` in a city's file: the middle of nine spots of a scan, or else the national survey's height. Null at sea. */
export async function causewayGround(box, say = () => {}) {
  say("Reading bare ground from Northern Ireland's laser scans and heights...");
  const { center, half } = around(box), { ground } = await levels(center, half), spot = metersOf(center, half), wide = await sheets(), grid = toGrid(center), { east, north, cols, rows, cell } = WIDE;
  // The sea is the map's zero, so nothing goes below it. The world's heights hold a few false pits offshore.
  const shallow = (world) => Math.max(0, Math.min(world, 2));
  return (lat, lon, world = 0) => {
    const [c, r] = spot(lat, lon).map(Math.floor), seen = [];
    for (let j = r - 4; j <= r + 4; j += 4) for (let i = c - 4; i <= c + 4; i += 4) { const v = ground.get(i, j); if (v !== EMPTY) seen.push(v); }
    if (seen.length > 3) return Math.max(0, seen.sort((a, b) => a - b)[seen.length >> 1] / 10);
    const [e, m] = grid(lat, lon), x = (e - east) / cell - 0.5, y = (m - north) / cell - 0.5, i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
    if (i < 0 || j < 0 || i + 1 >= cols || j + 1 >= rows) return Math.max(0, world);
    const four = [wide[j * cols + i], wide[j * cols + i + 1], wide[(j + 1) * cols + i], wide[(j + 1) * cols + i + 1]];
    return four.includes(EMPTY) ? shallow(world) : Math.max(0, ((four[0] * (1 - u) + four[1] * u) * (1 - v) + (four[2] * (1 - u) + four[3] * u) * v) / 10);
  };
}

/** The scans' own bare ground at a spot, for ground finer than the map's: the middle of the square meters around it, in meters, or null where nothing was flown. */
export async function scannedGround(box) {
  const { center, half } = around(box), { ground } = await levels(center, half), spot = metersOf(center, half);
  return (lat, lon) => {
    const [c, r] = spot(lat, lon).map(Math.floor), seen = [];
    for (let j = r - 1; j <= r + 1; j++) for (let i = c - 1; i <= c + 1; i++) { const v = ground.get(i, j); if (v !== EMPTY) seen.push(v); }
    return seen.length ? seen.sort((a, b) => a - b)[seen.length >> 1] / 10 : null;
  };
}

/** What stands above the ground on a square meter grid around a center, in decimeters. */
export async function above(center, half) {
  const { ground, top, n } = await levels(center, half), up = new Int16Array(n * n).fill(EMPTY);
  top.each((c, r, v) => { const g = ground.get(c, r); if (g !== EMPTY) up[r * n + c] = Math.max(0, v - g); });
  return { up, n, half };
}

/** Every roof's gutter, ridge and shape, for `roofs` in a city's file. Farther inland than the scans reach, buildings keep the map's height or a typical one. */
export async function causewayRoofs(buildings, box, { center, drawn = [], say = () => {} } = {}) {
  say("Reading roofs from the coast's laser scan...");
  return fitRoofs(buildings, { ...(await above(center, around(box).half)), center, drawn, say, paint: () => "", whose: "laser scan", newer: true, stepped: true });
}
