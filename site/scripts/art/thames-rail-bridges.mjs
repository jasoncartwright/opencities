// London's older railway bridges over the Thames, drawn for the map: Fulham, Battersea, Hungerford, Blackfriars and Cannon Street.
// Usage, from the main folder: node site/scripts/art/thames-rail-bridges.mjs places/gb/london [fulham|battersea|...], and then node site/scripts/art/thames-rails.mjs
// Heights of the rails, girders and roofs and the widths are measured from the Environment Agency's 1 m laser scan, and piers stand where the scan or OpenStreetMap has them.
// Lattices, arches, columns and colors are read from open photos on Wikimedia Commons, and their sizes are estimated.
import { abutment, band, between, boat, drawAll, edge, frame, parapet, pieces, rect, ribs, ring, road, smooth } from "./thames-kit.mjs";

const { PI, cos, max, min, sin } = Math;
/** The floor that the tracks lie on. The map draws each track with a steel trough of 1.5 m under it, so the floor hides those from below and between them. */
const floor = (b, { from, to, W, E, R, top = "stone #6b675f", under = "paint #3a403f", thick = 1.65 }) => { b.long(under, from, to, W, E, (u) => R(u) - thick, (u) => R(u) - 0.6, 10, { top: false }); b.long(top, from, to, W, E, (u) => R(u) - 0.6, (u) => R(u) - 0.3, 10, { under: false }); };
/** People can stand on the rails, but no street follows them. The line stays over the water, so it never lifts a road that passes under the bridge on a bank. */
const track = (b, R, [from, to]) => road(b, Object.assign((u) => R(u), { from, to }), [from, to], 4);
/** A girder of crossed bars between two flat plates, with a post at every few panels. */
function lattice(b, { from, to, v, low, high, color, dark, panel = 1.6, cross = 1, bar = 0.16, wide = 0.6, posts = 6, plate = 0.32 }) {
  const { long, rod, box } = b;
  long(color, from, to, v - wide / 2, v + wide / 2, low, (u) => low(u) + plate, 8); long(color, from, to, v - wide / 2, v + wide / 2, (u) => high(u) - plate, high, 8);
  const cells = pieces(from, to, panel);
  cells.forEach(([p], i) => {
    const q = cells[min(cells.length - 1, i + cross - 1)][1];
    if (i + cross > cells.length) return;
    rod(color, [p, v - 0.09, low(p) + plate * 0.8], [q, v - 0.09, high(q) - plate * 0.8], bar, 0.08); rod(dark, [q, v + 0.09, low(q) + plate * 0.8], [p, v + 0.09, high(p) - plate * 0.8], bar, 0.08);
  });
  for (const [p] of [...pieces(from, to, panel * posts), [to]]) box(color, p - 0.18, p + 0.18, v - wide * 0.4, v + wide * 0.4, low, high, { under: false });
}
/** Round columns under a bridge, each on a wider foot and with a plain ring at its head. */
const column = (b, m, u, v, r, foot, head, { base = m, cap = m, n = 14, low = foot + 6.5 } = {}) => { b.rise(base, (o) => ring(u, v, o, n), [[r * 1.35, foot], [r * 1.3, low], [r * 1.05, low + 0.5]]); b.rise(m, (o) => ring(u, v, o, n), [[r, low + 0.3], [r * 0.95, head - 0.9]], false); b.rise(cap, (o) => ring(u, v, o, n), [[r * 0.95, head - 0.95], [r * 1.25, head - 0.6], [r * 1.25, head]]); };

const BRIDGES = {
  /** William Jacomb's bridge of 1889: long lattice girders on pairs of iron cylinders, with a footpath on one side. */
  fulham() {
    const GREEN = "paint #58978c", DARK = "paint #3f7168", IRON = "paint #5c6f6a", CONC = "concrete #a09a8c", BRICK = "brick #8a6a55", TRIM = "stone #b0a898", WALK = "stone #8f8c84";
    const R = smooth([[-40, 11.4], [0, 11.65], [20, 11.8], [60, 12.1], [120, 12.5], [180, 12.9], [240, 13.3], [290, 13.8], [320, 14.1]]), b = frame({ from: [51.467108, -0.208993], facing: -106.88, middle: 150, zero: R(150) - 0.2, bend: between([[-20, -1.6], [20, -1.3], [60, -1.6], [120, -2.7], [180, -4.2], [240, -5.5], [290, -5.6]]) }), { box, long, rod, rise, flat } = b;
    const PIERS = [45, 77, 122, 168, 215, 253], FROM = 14, TO = 290, SIDE = 4.55, foot = (u) => R(u) - 0.2;
    floor(b, { from: FROM, to: TO, W: -SIDE + 0.3, E: SIDE - 0.3, R, under: DARK });
    for (const v of [-SIDE, SIDE]) lattice(b, { from: 18, to: TO, v, low: (u) => R(u) - 1.9, high: (u) => R(u) + 2.7, color: GREEN, dark: DARK, panel: 1.55, cross: 2, bar: 0.17, wide: 0.62, posts: 3 });
    for (const [p] of pieces(20, TO - 2, 3.1)) box(DARK, p - 0.14, p + 0.14, -SIDE, SIDE, (u) => R(u) - 1.95, (u) => R(u) - 1.6, { top: false });
    // The footpath hangs on brackets outside the upstream girder.
    long(WALK, FROM, TO, 4.95, 7.35, (u) => foot(u) - 0.35, (u) => foot(u) - 0.2, 10, { under: false }); long(DARK, FROM, TO, 4.95, 7.35, (u) => foot(u) - 0.75, (u) => foot(u) - 0.35, 10, { top: false });
    parapet(b, { from: FROM, to: TO, v: 7.4, w: 1, D: foot, kind: "lattice", color: GREEN, trim: GREEN, fill: DARK, high: 1.5, thick: 0.14, step: 0.75, bay: 4.65 });
    for (const [p] of pieces(24, TO - 4, 4.65)) rod(DARK, [p, 4.8, R(p) - 1.8], [p, 7.2, foot(p) - 0.7], 0.16, 0.2);
    for (const u of PIERS) {
      const y = R(u) - 1.95; for (const v of [-SIDE, SIDE]) { column(b, IRON, u, v, 1.45, -5, y, { base: CONC, cap: GREEN, n: 16, low: 2.4 }); for (const z of [5, 7.4]) rise(DARK, (o) => ring(u, v, o, 16), [[1.4, z], [1.56, z + 0.06], [1.56, z + 0.24], [1.4, z + 0.3]], false); }
      box(IRON, u - 0.45, u + 0.45, -SIDE, SIDE, y - 1.5, y - 0.3); for (const [p, q] of [[-SIDE + 1.3, SIDE - 1.3], [SIDE - 1.3, -SIDE + 1.3]]) rod(IRON, [u, p, 3.6], [u, q, y - 1.5], 0.24);
    }
    for (const [p, q] of [[FROM, 27], [271, TO]]) { abutment(b, BRICK, { from: p, to: q, W: -5.4, E: 7.6, D: R, thick: 1.9, trim: TRIM }); const u = p === FROM ? q - 1.6 : p + 1.6; for (const v of [-SIDE, SIDE]) { const r = (o) => rect(u - 1.3, u + 1.3, v - 0.62, v + 0.62, o); rise(BRICK, r, [[0, R(u) - 2], [0, R(u) + 2.9]]); rise(TRIM, r, [[0.15, R(u) + 2.8], [0.15, R(u) + 3.1], [-0.3, R(u) + 3.4]]); } }
    const path = (u) => foot(u) - 0.02; Object.assign(path, { from: FROM, to: TO });
    return [b, { id: "fulham-railway-bridge", name: "Fulham Railway Bridge", building: "w378537247", road: road(b, path, [FROM, TO], 2.4, 6.15), notes: "The heights of the rails, the girders and the footpath, their gentle bend and the spots of the piers are measured. The lattice, the cylinders, the ends and the green are read from open photos, and their sizes are estimated." }];
  },
  /** The bridge of 1863 by William Baker and T. H. Bertram: five low wrought-iron arches between stone piers. */
  battersea() {
    const GREEN = "paint #5d7a66", PALE = "paint #7d9683", DARK = "paint #38473e", STONE = "ashlar #7f796c", TRIM = "stone #989181", FOOT = "ashlar #635e53";
    const R = smooth([[-130, 11.1], [-95, 11.12], [0, 11.18], [95, 11.22], [142, 11.24], [175, 11.4]]), [W, E] = [-5.6, 5.6], b = frame({ from: [51.472953, -0.178773], facing: 149.54, middle: 23, zero: R(23) - 0.2 }), { box, long, rod, rise, sheet } = b;
    const PIERS = [-48, 0, 47, 94.5], H = 2.3, FROM = -108, TO = 155, ends = [-94, 141], stops = [ends[0], ...PIERS.flatMap((u) => [u - H, u + H]), ends[1]], spans = stops.flatMap((u, i) => (i % 2 ? [] : [[u, stops[i + 1]]])), D = (u) => R(u) + 0.15;
    floor(b, { from: FROM, to: TO, W: W + 0.3, E: E - 0.3, R, under: DARK });
    ribs(b, { D, W, E, spans, spring: 4.6, crown: 2, count: 5, rib: 0.95, foot: 1.15, color: GREEN, dark: DARK, cornice: PALE, corner({ p, q, v, w, over, high }) {
      // Upright and slanting bars fill the corners, so the sky shows through.
      for (const [x, y] of pieces(p, q, 1.75)) { if (high(x) - over(x) > 0.15) box(PALE, x - 0.11, x + 0.11, ...edge(v, w, -0.06, 0.3), over, high, { under: false, top: false }); const [a, c] = [high(x) - over(x), high(y) - over(y)]; if (max(a, c) > 0.5) { rod(GREEN, [x, v - w * 0.18, over(x)], [y, v - w * 0.18, high(y)], 0.13, 0.1); rod(GREEN, [y, v - w * 0.18, over(y)], [x, v - w * 0.18, high(x)], 0.13, 0.1); } }
    } });
    band(b, PALE, { from: FROM, to: TO, W, E, D, low: 0.98, high: 0.1, out: 0.3 });
    for (const u of PIERS) {
      rise(FOOT, (o) => boat(u, 2.6, W, E, 3, o), [[0.5, -5], [0.35, 2.6], [0, 3]]); rise(STONE, (o) => boat(u, 2.3, W, E, 2.2, o), [[0, 2.9], [0, 4.4]]); rise(TRIM, (o) => boat(u, 2.3, W, E, 2.2, o), [[0.2, 4.3], [0.2, 4.75], [-0.7, 5.4]]); box(STONE, u - H - 0.05, u + H + 0.05, W + 0.1, E - 0.1, 2.5, R(u) - 0.7);
      for (const [v, w] of [[W, -1], [E, 1]]) { box(STONE, u - 1.7, u + 1.7, ...edge(v, w, 0.6, 0.5), 4.6, R(u) - 0.5); box(TRIM, u - 1.95, u + 1.95, ...edge(v, w, 0.85, 0.6), R(u) - 0.6, R(u) + 0.2); }
    }
    for (const [v, w] of [[W, -1], [E, 1]]) parapet(b, { from: FROM, to: TO, v: v + w * 0.05, w, D: (u) => R(u) + 0.25, kind: "posts", color: PALE, trim: PALE, fill: GREEN, high: 1.15, thick: 0.12, step: 0.7, bay: 3.5 });
    for (const [p, q] of [[FROM, ends[0]], [ends[1], TO]]) { abutment(b, STONE, { from: p, to: q, W, E, D: R, thick: 0.6, trim: TRIM }); const u = p === FROM ? q - 1.4 : p + 1.4; for (const [v, w] of [[W, -1], [E, 1]]) { box(STONE, u - 1.6, u + 1.6, ...edge(v, w, 0.7, 0.4), -3, R(u) + 1.5); box(TRIM, u - 1.8, u + 1.8, ...edge(v, w, 0.9, 0.55), R(u) + 1.45, R(u) + 1.8); } }
    return [b, { id: "battersea-railway-bridge", name: "Battersea Railway Bridge", building: "w378536803", road: track(b, R, [-90, 137]), notes: "The heights of the rails, the width and the spots of the piers are measured. The arches, their ironwork, the railing and the colors are read from open photos, and their sizes are estimated." }];
  },
  /** Sir John Hawkshaw's bridge of 1864, on Brunel's two brick piers from an older footbridge and on iron cylinders. The footbridges of 2002 beside it are not part of this model. */
  hungerford() {
    const GREEN = "paint #47716f", DARK = "paint #2f4e4d", IRON = "metal #56605e", BRICK = "brick #9a5a42", TRIM = "stone #b9ab92", FOOT = "ashlar #7b7263";
    const R = smooth([[-130, 12.5], [-93, 12.58], [0, 12.6], [240, 12.6], [260, 12.6]]), b = frame({ from: [51.505851, -0.119221], facing: 153.66, middle: 72, zero: R(72) - 0.2 }), { box, long, rod, rise, stack, sheet, flat } = b;
    const FROM = -93, TO = 238, low = (u) => R(u) - 1.95, high = (u) => R(u) + 3.7;
    floor(b, { from: FROM, to: TO, W: -15.5, E: 14.1, R, under: DARK });
    for (const [v, to] of [[-15.7, TO], [14.3, TO], [-0.4, 196], [5.6, 196]]) {
      const outer = to === TO; if (outer) lattice(b, { from: FROM, to, v, low, high, color: GREEN, dark: DARK, panel: 2.45, cross: 2, bar: 0.3, wide: 0.85, posts: 2, plate: 0.55 }); else lattice(b, { from: FROM, to, v, low: (u) => R(u) - 0.4, high, color: GREEN, dark: DARK, panel: 2.45, cross: 2, bar: 0.26, wide: 0.7, posts: 2, plate: 0.45 });
    }
    for (const [p] of pieces(FROM + 2, TO - 2, 3.67)) box(DARK, p - 0.2, p + 0.2, -15.6, 14.2, (u) => low(u) - 0.35, (u) => R(u) - 1.6, { top: false });
    for (const u of [-54, 54, 104, 153]) { for (const v of [-14.2, -5, 3.4, 12.8]) column(b, IRON, u, v, 1.75, -5, low(u) - 0.3, { base: FOOT, cap: GREEN, n: 18, low: 1.6 }); box(DARK, u - 0.8, u + 0.8, -15.5, 14.1, low(u) - 1.5, low(u) - 0.3); }
    // Brunel's piers of 1845: red brick on stone, long enough for the trains, with a round nose at both ends that stays low beside the footbridges
    for (const [u, h] of [[0, 5.2], [203.5, 5.6]]) {
      rise(FOOT, (o) => boat(u, h, -14.6, 13.2, 4.6, o, 8), [[0.7, -5], [0.5, 2.2], [0, 2.6]]); rise(BRICK, (o) => boat(u, h - 0.4, -14.6, 13.2, 3.8, o, 8), [[0, 2.5], [0, 6.4]]); rise(TRIM, (o) => boat(u, h - 0.4, -14.6, 13.2, 3.8, o, 8), [[0.25, 6.3], [0.25, 6.9], [-0.6, 7.3]]);
      box(BRICK, u - h + 0.7, u + h - 0.7, -15.2, 13.8, 7, low(u) - 0.8); box(TRIM, u - h + 0.4, u + h - 0.4, -15.5, 14.1, low(u) - 0.9, low(u) - 0.3);
      for (const [v, w] of [[-15.2, -1], [13.8, 1]]) for (const s of [-1, 0, 1]) { const c = u + s * (h - 1.6) * 0.66; box(TRIM, c - 0.75, c + 0.75, ...edge(v, w, 0.12, 0.1), 7.6, low(u) - 1.3); box(BRICK, c - 0.5, c + 0.5, ...edge(v, w, 0.16, 0.1), 7.6, low(u) - 1.7); }
    }
    for (const [p, q] of [[FROM, -63], [213, TO]]) abutment(b, BRICK, { from: p, to: q, W: -15.2, E: 13.8, D: R, thick: 2.3, trim: TRIM });
    return [b, { id: "hungerford-bridge", name: "Hungerford Bridge", building: "w184107136", road: track(b, R, [-60, 209]), notes: "The heights of the rails and the girders, the width and the spots of the piers are measured. The crossed bars, the cylinders, the brick piers and the colors are read from open photos, and their sizes are estimated. The footbridges on both sides are not part of the model." }];
  },
  /** The bridge of 1886 by Sir John Wolfe Barry and Henry Marc Brunel: five iron arches, now with a station on top, beside the red columns of the bridge of 1864. The station is a plain shape, because its design is recent. */
  blackfriars() {
    const BLUE = "paint #8fa3ad", WHITE = "paint #d5d8d4", DARK = "paint #46525a", STONE = "ashlar #a69d8b", TRIM = "stone #bcb4a2", FOOT = "ashlar #787060", RED = "paint #a8372f", DEEP = "paint #7e2a26", ROOF = "metal #c9cdcf", UNDER = "paint #a9adae", POST = "paint #b9bdbf";
    const R = smooth([[-130, 13.4], [-75, 13.42], [0, 13.5], [200, 13.5], [270, 13.55], [300, 13.6]]), [W, E] = [-9.8, 26.6], b = frame({ from: [51.509075, -0.103154], facing: 88.62, middle: 91, zero: R(91) - 0.2 }), { box, long, rod, rise, stack, sheet, flat } = b;
    const PIERS = [0, 59.6, 122.3, 181.7], H = 2.4, FROM = -76, TO = 233, ends = [-50, 199], stops = [ends[0], ...PIERS.flatMap((u) => [u - H, u + H]), ends[1]], spans = stops.flatMap((u, i) => (i % 2 ? [] : [[u, stops[i + 1]]])), D = (u) => R(u) + 0.7;
    floor(b, { from: FROM, to: TO, W: W + 0.3, E: E - 0.3, R, under: DARK });
    ribs(b, { D, W, E, spans, spring: 4.4, crown: 2.6, count: 9, rib: 1, foot: 1.3, cover: 1.25, color: BLUE, dark: DARK, cornice: WHITE, corner({ p, q, v, w, over, high, step }) {
      sheet(DARK, p, q, v - w * 0.45, w, (u) => min(over(u), high(u)), high, step); for (const [x] of pieces(p, q, 2.6)) if (high(x) - over(x) > 0.2) box(WHITE, x - 0.16, x + 0.16, ...edge(v, w, -0.04, 0.45), over, high, { under: false, top: false });
    } });
    // The edge under the platforms: a pale band with brackets, and a plain screen above
    band(b, WHITE, { from: FROM, to: TO, W, E, D, low: 0.98, high: 0.1, out: 0.4 }); for (const [v, w] of [[W, -1], [E, 1]]) { for (const [p] of pieces(ends[0], ends[1], 2.6)) box(BLUE, p - 0.14, p + 0.14, ...edge(v, w, 0.34, 0), (u) => D(u) - 1.35, (u) => D(u) - 0.35); long(BLUE, FROM, TO, ...edge(v, w, 0.1, 0.12), (u) => D(u) + 0.1, (u) => D(u) + 1.5, 10); }
    for (const u of PIERS) {
      rise(FOOT, (o) => boat(u, 2.9, W, E, 4, o), [[0.6, -5], [0.4, 2.6], [0, 3]]); rise(STONE, (o) => boat(u, 2.6, W, E, 3.2, o), [[0, 2.9], [0, 4.2]]); rise(TRIM, (o) => boat(u, 2.6, W, E, 3.2, o), [[0.2, 4.1], [0.2, 4.6], [-0.6, 5.2]]); box(STONE, u - H - 0.05, u + H + 0.05, W + 0.1, E - 0.1, 2.5, R(u) - 0.7);
      for (const [v, w] of [[W, -1], [E, 1]]) { box(STONE, u - 2, u + 2, ...edge(v, w, 1.1, 0.5), 4.6, R(u) - 0.4); box(TRIM, u - 2.25, u + 2.25, ...edge(v, w, 1.35, 0.6), R(u) - 0.5, R(u) + 0.35); }
      // What is left of the bridge of 1864: a row of paired columns, painted red, with nothing on top
      for (const v of [31.7, 40]) { rise(FOOT, (o) => ring(u, v, o, 16), [[3.1, -5], [3, 2.6], [2.7, 3]]); for (const s of [-1, 1]) { const c = u + s * 1.35, o = (r) => ring(c, v, r, 16); rise(DEEP, o, [[1.3, 2.9], [1.3, 3.6], [1.08, 3.9]]); rise(RED, o, [[1.05, 3.8], [0.98, 10.4]], false); for (const z of [5.9, 8.1]) rise(DEEP, o, [[1, z], [1.14, z + 0.06], [1.14, z + 0.22], [1, z + 0.28]], false); for (let k = 0; k < 12; k++) { const a = (k / 12) * 2 * PI; rod(RED, [c + 1.06 * cos(a), v + 1.06 * sin(a), 3.9], [c + 0.99 * cos(a), v + 0.99 * sin(a), 10.4], 0.14, 0.14); } rise(DEEP, o, [[1, 10.3], [1.3, 10.8], [1.15, 11], [1.35, 11.8], [1.35, 12.3]]); } }
    }
    for (const [p, q] of [[FROM, ends[0]], [ends[1], TO]]) abutment(b, STONE, { from: p, to: q, W, E, D: R, thick: 0.6, trim: TRIM });
    // The station's roof over the tracks, as one plain sheet on posts
    const roof = between([[W, 19.1], [8.8, 20.4], [E, 19]]), [a, z] = [-74, 268]; for (const [p, q] of pieces(W, E, 6)) { flat(ROOF, [[a, p, roof(p)], [z, p, roof(p)], [z, q, roof(q)], [a, q, roof(q)]], [0, 0, 1]); flat(UNDER, [[a, p, roof(p) - 0.5], [z, p, roof(p) - 0.5], [z, q, roof(q) - 0.5], [a, q, roof(q) - 0.5]], [0, 0, -1]); for (const [u, w] of [[a, -1], [z, 1]]) flat(ROOF, [[u, p, roof(p) - 0.5], [u, q, roof(q) - 0.5], [u, q, roof(q)], [u, p, roof(p)]], [w, 0, 0]); }
    for (const [v, w] of [[W, -1], [E, 1]]) sheet(ROOF, a, z, v, w, () => roof(v) - 0.5, () => roof(v), 60);
    for (const [p, q] of pieces(a + 6, TO, 14.8)) for (const v of [-3.6, 9.4, 23]) rod(POST, [(p + q) / 2, v, R(0) + 0.6], [(p + q) / 2, v, roof(v) - 0.45], 0.32);
    return [b, { id: "blackfriars-railway-bridge", name: "Blackfriars Railway Bridge", building: "w147968997", replaces: ["w147968999", "w147969002", "w147969004", "w1226254366", "w1370729648", ...Array.from({ length: 12 }, (_, i) => `w${164438910 + i}`)], road: track(b, R, [-46, 195]), notes: "The heights of the rails, the roof and the red columns, the width and the spots of the piers are measured. The arches, the columns' shape and the colors are read from open photos, and their sizes are estimated. The station's roof is a plain sheet on purpose, because its design is recent." }];
  },
  /** Sir John Hawkshaw and Sir John Wolfe Barry's bridge of 1866: five flat spans of green girders on rows of thick columns. */
  cannon() {
    const GREEN = "paint #3f5a4c", DARK = "paint #2c3c35", PALE = "paint #b9bdb4", CONC = "concrete #b3ab9b", FOOT = "concrete #8c8576", STONE = "ashlar #9b9180", TRIM = "stone #b3aa98", GLASS = "glass #6e7b7c";
    const R = smooth([[-120, 13.8], [-50, 13.82], [0, 13.88], [45, 13.98], [90, 13.92], [140, 13.85], [185, 13.8]]), b = frame({ from: [51.507792, -0.092149], facing: 71.96, middle: 64, zero: R(64) - 0.2 }), { box, long, rod, rise, stack, flat, sheet } = b;
    // The west side runs straight and then fans out toward the station.
    const west = between([[-60, -22], [-40, -20.4], [0, -19.6], [88, -19.6], [130, -21.5], [150, -25.5], [174, -35]]), east = between([[-60, 14], [-40, 17], [0, 18.8], [130, 18.8], [150, 20], [174, 23.5]]), FROM = -52, TO = 174, low = (u) => R(u) - 2.15, high = (u) => R(u) + 0.75, PIERS = [0, 45, 90.3, 134.8];
    for (const [p, q] of pieces(FROM, TO, 7.5)) {
      const c = [[p, west(p)], [q, west(q)], [q, east(q)], [p, east(p)]]; flat("stone #6b675f", c.map(([u, v]) => [u, v, R(u) - 0.3]), [0, 0, 1]); flat(DARK, c.map(([u, v]) => [u, v, R(u) - 1.7]), [0, 0, -1]);
      // The outer girders: a plate with ribs, a flat top and bottom, and a pale edge with brackets under it
      for (const [side, w] of [[west, -1], [east, 1]]) {
        const slab = (m, out, inn, y0, y1, o = [0, w, 0]) => { const f = (u, d, y) => [u, side(u) + w * d, y(u)]; flat(m, [f(p, out, y0), f(q, out, y0), f(q, out, y1), f(p, out, y1)], o); flat(m, [f(p, -inn, y0), f(q, -inn, y0), f(q, -inn, y1), f(p, -inn, y1)], [0, -w, 0]); flat(m, [f(p, out, y1), f(q, out, y1), f(q, -inn, y1), f(p, -inn, y1)], [0, 0, 1]); flat(m, [f(p, out, y0), f(q, out, y0), f(q, -inn, y0), f(p, -inn, y0)], [0, 0, -1]); };
        slab(GREEN, 0, 0.35, low, high); slab(GREEN, 0.3, 0.5, (u) => high(u) - 0.18, high); slab(GREEN, 0.3, 0.5, low, (u) => low(u) + 0.2); slab(PALE, 0.42, 0, (u) => R(u) - 0.75, (u) => R(u) - 0.45);
        for (const [x] of pieces(p, q, 1.5)) { const v = side(x); box(GREEN, x - 0.07, x + 0.07, ...edge(v, w, 0.26, 0.1), low, high, { under: false, top: false }); } for (const [x] of pieces(p, q, 3)) { const v = side(x); box(PALE, x - 0.13, x + 0.13, ...edge(v, w, 0.4, 0), (u) => R(u) - 1.3, (u) => R(u) - 0.7); }
        for (const [x] of pieces(p, q, 2.5)) rod(GREEN, [x, side(x) - w * 0.2, high(x)], [x, side(x) - w * 0.2, high(x) + 1], 0.07); for (const h of [0.5, 1]) rod(GREEN, [p, side(p) - w * 0.2, high(p) + h], [q, side(q) - w * 0.2, high(q) + h], 0.07);
      }
      box(DARK, p - 0.25, p + 0.25, west(p) + 0.3, east(p) - 0.3, low, (u) => R(u) - 1.65, { top: false });
    }
    for (const u of PIERS) {
      const [v0, v1] = [west(u) + 1.9, east(u) - 1.9], y = low(u) - 1.6, n = 6;
      for (let i = 0; i < n; i++) {
        // A fluted column that was filled out with concrete, on a round foot
        const v = v0 + ((v1 - v0) * i) / (n - 1), o = (r) => ring(u, v, r, 20), star = (r) => Array.from({ length: 24 }, (_, k) => { const a = (k / 24) * 2 * PI, q = r - (k % 2 ? 0.14 : 0); return [u + q * cos(a), v + q * sin(a)]; }); rise(FOOT, o, [[2.55, -5], [2.5, 2.2], [2.1, 2.7]]); stack(CONC, [[star(1.95), 2.6], [star(1.8), y - 0.9]], false); rise(CONC, o, [[1.8, y - 0.95], [2.2, y - 0.5], [2.3, y - 0.4], [2.3, y]]);
      }
      box(DARK, u - 1.7, u + 1.7, v0 - 1.2, v1 + 1.2, y, low(u));
      // Pale boxes stand out from the girders over every pier.
      for (const [side, w] of [[west, -1], [east, 1]]) { box(GREEN, u - 1.9, u + 1.9, ...edge(side(u), w, 0.75, 0.2), low(u) - 0.1, R(u) + 1.2); box(PALE, u - 2.1, u + 2.1, ...edge(side(u), w, 0.95, 0.3), R(u) + 1.1, R(u) + 1.45); }
    }
    for (const [p, q] of [[FROM, -44], [172.5, TO]]) long(STONE, p, q, west((p + q) / 2) + 0.2, east((p + q) / 2) - 0.2, -5, (u) => low(u) - 0.02, 8);
    // Two small cabins on the deck, as the map has them
    for (const [u0, u1, v0, v1] of [[67, 77, 14.3, 17.2], [47, 57, -17.4, -14.4]]) { const y = R(u0); box(PALE, u0, u1, v0, v1, y - 0.3, y + 1.1); box(GLASS, u0 + 0.1, u1 - 0.1, v0 + 0.1, v1 - 0.1, y + 1.1, y + 2.2, { under: false }); box(DARK, u0 - 0.2, u1 + 0.2, v0 - 0.2, v1 + 0.2, y + 2.2, y + 2.45); }
    return [b, { id: "cannon-street-railway-bridge", name: "Cannon Street Railway Bridge", building: "w96718195", replaces: ["w1028919318", "w1028919319"], road: track(b, R, [-42, 170]), notes: "The heights of the rails, the width, the way it fans out and the spots of the piers are measured. The girders, the columns, the cabins and the colors are read from open photos, and their sizes are estimated." }];
  },
};

await drawAll(BRIDGES);
