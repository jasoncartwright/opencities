// Reads the points of Northern Ireland's laser scan of its coast (2021) around one spot, for models finer than the map's own ground: cliffs, the stones of the Giant's Causeway, and the walls of a ruined castle.
import sharp from "sharp";
import { pointsAround } from "../../../packages/opencities/src/builder/belfast.mjs";
import { EARTH, METERS } from "../../../packages/opencities/src/builder/geo.mjs";
import { getBytes } from "../../../packages/opencities/src/builder/net.mjs";

const { PI, atan, cos, floor, hypot, max, min, sinh } = Math;

/** Whom to credit for shapes made from it. The place lists the same page under its sources. */
export const SCAN = "https://www.arcgis.com/home/item.html?id=a8cc7cc1603443139e41b9c6ef5b67f1";

/** Every point within `half` meters of `home` as [east, north, meters above the sea, kind], in lists of equal length. Noise and the sea are left out. */
export async function coastPoints(home, half) {
  const kx = METERS * cos((home[0] * PI) / 180), out = { x: [], y: [], z: [], kind: [] };
  await pointsAround(home, half, (p, kinds) => {
    for (let i = 0; i < kinds.length; i++) {
      const kind = kinds[i];
      if (kind === 7 || kind === 9 || kind === 18) continue;
      const x = (((p[i * 3] / EARTH) * 180) / PI - home[1]) * kx, y = ((atan(sinh(p[i * 3 + 1] / EARTH)) * 180) / PI - home[0]) * METERS;
      if (max(x, -x) > half || max(y, -y) > half) continue;
      out.x.push(x); out.y.push(y); out.z.push(p[i * 3 + 2]); out.kind.push(kind);
    }
  }, { fine: Infinity });
  return out;
}

/** A square grid of one height for each `cell`, from the points that `keep` says yes to. `pick` chooses between several in one square. Holes are filled from their neighbors, `times` over, and stay NaN beyond that. */
export function grid(points, half, cell, keep, pick = max, times = 6) {
  const n = Math.ceil((half * 2) / cell), up = new Float32Array(n * n).fill(NaN);
  for (let i = 0; i < points.x.length; i++) {
    if (!keep(points.kind[i], i)) continue;
    const c = floor((points.x[i] + half) / cell), r = floor((half - points.y[i]) / cell);
    if (c < 0 || r < 0 || c >= n || r >= n) continue;
    const k = r * n + c; up[k] = Number.isNaN(up[k]) ? points.z[i] : pick(up[k], points.z[i]);
  }
  for (let t = 0; t < times; t++) {
    const was = up.slice();
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const k = r * n + c;
      if (!Number.isNaN(was[k])) continue;
      let sum = 0, seen = 0;
      for (let b = max(0, r - 1); b <= min(n - 1, r + 1); b++) for (let a = max(0, c - 1); a <= min(n - 1, c + 1); a++) { const v = was[b * n + a]; if (!Number.isNaN(v)) { sum += v; seen++; } }
      if (seen >= 2) up[k] = sum / seen;
    }
  }
  /** The height at a spot, in straight lines between squares. `sea` where nothing was measured. */
  const at = (x, y, sea = NaN) => {
    const u = (x + half) / cell - 0.5, v = (half - y) / cell - 0.5, i = max(0, min(n - 2, floor(u))), j = max(0, min(n - 2, floor(v))), a = max(0, min(1, u - i)), b = max(0, min(1, v - j));
    let sum = 0, all = 0;
    for (const [q, w] of [[j * n + i, (1 - a) * (1 - b)], [j * n + i + 1, a * (1 - b)], [(j + 1) * n + i, (1 - a) * b], [(j + 1) * n + i + 1, a * b]]) if (!Number.isNaN(up[q]) && w > 0) { sum += up[q] * w; all += w; }
    return all > 0 ? sum / all : sea;
  };
  return { up, n, cell, half, at };
}

const TILES = "https://tiles-eu1.arcgis.com/kswen6BYexuc1SUk/arcgis/rest/services/Lot1_Ortho_NI/MapServer/tile";
/** The survey's own photo around `home`, taken from the plane that carried the scanner: red, green and blue for each `cell` of the same grid as `grid`. Black where there is none. */
export async function coastPhoto(home, half, cell) {
  const kx = METERS * cos((home[0] * PI) / 180), n = Math.ceil((half * 2) / cell), z = max(16, min(20, Math.ceil(Math.log2((156543 * cos((home[0] * PI) / 180)) / cell)))), m = 2 ** z;
  const across = (lon) => ((lon + 180) / 360) * m, down = (lat) => ((1 - Math.asinh(Math.tan((lat * PI) / 180)) / PI) / 2) * m;
  const x0 = floor(across(home[1] - half / kx)), x1 = floor(across(home[1] + half / kx)), y0 = floor(down(home[0] + half / METERS)), y1 = floor(down(home[0] - half / METERS)), wide = (x1 - x0 + 1) * 256, long = (y1 - y0 + 1) * 256, all = new Uint8Array(wide * long * 3), jobs = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) jobs.push([x, y]);
  await Promise.all(Array.from({ length: 12 }, async () => {
    for (let job; (job = jobs.pop()); ) {
      // A tile far out at sea doesn't exist.
      const [x, y] = job, b = await getBytes(`${TILES}/${z}/${y}/${x}`, { tries: 3, timeout: 60_000 }).catch((e) => { if (/404/.test(e.message)) return null; throw e; });
      if (!b) continue;
      const { data, info } = await sharp(b).removeAlpha().toColourspace("srgb").raw().toBuffer({ resolveWithObject: true });
      for (let r = 0; r < info.height; r++) all.set(data.subarray(r * info.width * 3, (r + 1) * info.width * 3), (((y - y0) * 256 + r) * wide + (x - x0) * 256) * 3);
    }
  }));
  // Each square is the average of the photo under it.
  const rgb = new Float32Array(n * n * 3), px = (c) => (across(home[1] + (c * cell - half) / kx) - x0) * 256, py = (r) => (down(home[0] + (half - r * cell) / METERS) - y0) * 256;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const a = max(0, floor(px(c))), b = min(wide, max(a + 1, floor(px(c + 1)))), t = max(0, floor(py(r))), u = min(long, max(t + 1, floor(py(r + 1)))), k = (r * n + c) * 3;
    let count = 0;
    for (let y = t; y < u; y++) for (let x = a; x < b; x++) { const q = (y * wide + x) * 3; for (const j of [0, 1, 2]) rgb[k + j] += all[q + j]; count++; }
    if (count) for (const j of [0, 1, 2]) rgb[k + j] /= count;
  }
  return { rgb, n, cell, half };
}

/** How much sunlight fell on each square when the photo was taken, from 0 to 1. The sun's place in the sky isn't written down, so it is the one whose shadows match the photo best. */
function sunlight(top, photo) {
  const { n, cell } = top, up = Float32Array.from(top.up, (h) => (Number.isNaN(h) ? 0 : h)), step = max(1, floor(n / 260)), tall = up.reduce((a, b) => max(a, b), 0);
  const lit = (c, r, dx, dy, rise) => { const h = up[r * n + c]; for (let d = 1.5; ; d *= 1.12) { const x = floor(c + (dx * d) / cell), y = floor(r - (dy * d) / cell), need = h + d * rise + 0.3; if (need > tall || x < 0 || y < 0 || x >= n || y >= n) return true; if (up[y * n + x] > need) return false; } };
  const spots = [];
  for (let r = 1; r < n - 1; r += step) for (let c = 1; c < n - 1; c += step) { const k = r * n + c, q = photo.rgb[k * 3] + photo.rgb[k * 3 + 1] + photo.rgb[k * 3 + 2]; if (!Number.isNaN(top.up[k]) && top.up[k] > 0.6 && q > 3) spots.push([c, r, Math.log(q), (up[k + 1] - up[k - 1]) / (2 * cell), (up[k - n] - up[k + n]) / (2 * cell)]); }
  let best = [-Infinity];
  for (let turn = 95; turn <= 265; turn += 10) for (let high = 14; high <= 50; high += 4) {
    const a = (turn * PI) / 180, e = (high * PI) / 180, dx = Math.sin(a), dy = cos(a), rise = Math.tan(e), s = [0, 0, 0, 0, 0];
    for (const [c, r, v, gx, gy] of spots) { const w = max(0, (-gx * dx * cos(e) - gy * dy * cos(e) + Math.sin(e)) / hypot(gx, gy, 1)), l = w > 0 && lit(c, r, dx, dy, rise) ? 0.25 + w : 0; s[0] += l; s[1] += v; s[2] += l * l; s[3] += v * v; s[4] += l * v; }
    const m = spots.length, fit = (m * s[4] - s[0] * s[1]) / Math.sqrt((m * s[2] - s[0] ** 2) * (m * s[3] - s[1] ** 2));
    if (fit > best[0]) best = [fit, turn, high];
  }
  const [fit, turn, high] = best, a = (turn * PI) / 180, e = (high * PI) / 180, dx = Math.sin(a), dy = cos(a), out = new Float32Array(n * n);
  for (let r = 1; r < n - 1; r++) for (let c = 1; c < n - 1; c++) { const k = r * n + c, gx = (up[k + 1] - up[k - 1]) / (2 * cell), gy = (up[k - n] - up[k + n]) / (2 * cell), w = max(0, (-gx * dx * cos(e) - gy * dy * cos(e) + Math.sin(e)) / hypot(gx, gy, 1)); out[k] = w > 0 && lit(c, r, dx, dy, Math.tan(e)) ? w : 0; }
  return { light: out, turn, high, fit };
}

/** The ground's own colors: the photo without its sunlight and shadows, which the site draws itself. In the shade a photo is dark, blue and dull, so there each color is stretched until its middle and its spread match the sunny ground of the same kind: the shore below 6 m, or the slopes and fields above it. Along the edge of a shadow neither is right, and the colors beside it are used. */
export function ownColors(top, photo, { say = () => {} } = {}) {
  const { n, cell } = top, sun = sunlight(top, photo), soft = blurred(sun.light, n, 1), dark = Uint8Array.from(soft, (v) => (v < 0.1 ? 1 : 0)), out = new Float32Array(n * n * 3), known = (k) => !Number.isNaN(top.up[k]) && top.up[k] > 0.7;
  const flat = (k, j) => Math.log(max(0.0006, (photo.rgb[k * 3 + j] / 255) ** 2.2 / (dark[k] ? 1 : 0.3 + soft[k]))), high = (k) => max(0, min(1, (top.up[k] - 4) / 4)) || 0;
  const middle = (keep, j) => { const v = []; for (let k = 0; k < n * n; k += 5) if (known(k) && keep(k)) v.push(flat(k, j)); if (v.length < 200) return null; v.sort((x, y) => x - y); return [v[v.length >> 1], (v[floor(v.length * 0.8)] - v[floor(v.length * 0.2)]) || 0.1]; };
  const kinds = [(k) => high(k) < 0.5, (k) => high(k) >= 0.5].map((kind) => [0, 1, 2].map((j) => { const lit = middle((k) => kind(k) && !dark[k], j) ?? middle((k) => !dark[k], j), shade = middle((k) => kind(k) && dark[k], j); return { lit, shade: shade ?? lit }; }));
  say(`The sun stood at ${sun.turn}°, ${sun.high}° high (fit ${sun.fit.toFixed(2)}). ${Math.round((100 * dark.reduce((a, d, k) => a + (known(k) ? d : 0), 0)) / max(1, dark.reduce((a, d, k) => a + Number(known(k)), 0)))}% of the ground was in the shade.`);
  for (let k = 0; k < n * n; k++) { const up = high(k); for (const j of [0, 1, 2]) {
    const v = flat(k, j), of = ({ lit, shade }) => (dark[k] ? (v - shade[0]) * min(1.1, lit[1] / shade[1]) * 0.8 + lit[0] - 0.12 : v);
    out[k * 3 + j] = min(1, Math.exp(up < 1 ? (up > 0 ? of(kinds[0][j]) * (1 - up) + of(kinds[1][j]) * up : of(kinds[0][j])) : of(kinds[1][j])));
  } }
  // The edges of shadows, and whatever stands so steep that the photo hardly sees it.
  const edge = Math.ceil(1.2 / cell), sure = new Float32Array(n * n), count = sums(dark, n);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const all = count(c - edge, r - edge, c + edge, r + edge), many = (min(n - 1, c + edge) - max(0, c - edge) + 1) * (min(n - 1, r + edge) - max(0, r - edge) + 1); sure[r * n + c] = known(r * n + c) ? (all === 0 || all === many ? 1 : 0.02) : 0.001; }
  const wide = Math.ceil(2.4 / cell), weight = sums(sure, n), mean = [0, 1, 2].map((j) => sums(sure.map((w, k) => w * out[k * 3 + j]), n)), rgb = new Float32Array(n * n * 3);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const k = r * n + c, box = [c - wide, r - wide, c + wide, r + wide], w = weight(...box); for (const j of [0, 1, 2]) rgb[k * 3 + j] = 255 * (sure[k] === 1 ? out[k * 3 + j] : mean[j](...box) / w) ** (1 / 2.2); }
  return { rgb, n, cell, half: top.half };
}
/** The sum of any rectangle of a square grid, in one step. */
function sums(list, n) {
  const all = new Float64Array((n + 1) * (n + 1));
  for (let r = 0; r < n; r++) { let row = 0; for (let c = 0; c < n; c++) { row += list[r * n + c]; all[(r + 1) * (n + 1) + c + 1] = all[r * (n + 1) + c + 1] + row; } }
  return (c0, r0, c1, r1) => { const [a, b, c, d] = [max(0, c0), max(0, r0), min(n - 1, c1) + 1, min(n - 1, r1) + 1]; return all[d * (n + 1) + c] - all[b * (n + 1) + c] - all[d * (n + 1) + a] + all[b * (n + 1) + a]; };
}
function blurred(list, n, wide) { const out = new Float32Array(n * n); for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { let s = 0, m = 0; for (let b = max(0, r - wide); b <= min(n - 1, r + wide); b++) for (let a = max(0, c - wide); a <= min(n - 1, c + wide); a++) { s += list[b * n + a]; m++; } out[r * n + c] = s / m; } return out; }

/** A color from such a grid, averaged over `wide` meters around a spot. */
export const colorsAt = ({ rgb, n, cell, half }) => (x, y, wide = cell) => {
  const c0 = max(0, floor((x + half - wide / 2) / cell)), c1 = min(n - 1, floor((x + half + wide / 2) / cell)), r0 = max(0, floor((half - y - wide / 2) / cell)), r1 = min(n - 1, floor((half - y + wide / 2) / cell)), sum = [0, 0, 0];
  let count = 0;
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const k = (r * n + c) * 3; for (const j of [0, 1, 2]) sum[j] += rgb[k + j]; count++; }
  return count ? sum.map((v) => v / count) : sum;
};
