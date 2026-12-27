// London's older road bridges over the Thames, drawn for the map: Putney, Wandsworth, Battersea, Albert, Chelsea, Vauxhall, Lambeth, Westminster, Blackfriars and Southwark.
// Usage, from the main folder: node site/scripts/art/thames-bridges.mjs places/gb/london [putney|wandsworth|...], and then npm run roads
// Heights of the roads, widths, towers and cables are measured from the Environment Agency's 1 m laser scan, and piers stand where OpenStreetMap has them.
// Arches, ribs, parapets, lamps and colors are read from open photos on Wikimedia Commons, and their sizes are estimated.
import { abutment, arch, band, between, boat, deck, drawAll, edge, frame, lamp, parapet, pieces, rect, ribs, ring, road, smooth } from "./thames-kit.mjs";

const { PI, abs, cos, max, min, sign, sin, sqrt } = Math;
const MEASURED = "The road's height, the bridge's width and the spots of its piers are measured. The arches, parapets, lamps and colors are read from open photos, and their sizes are estimated.";

const BRIDGES = {
  /** Sir Joseph Bazalgette's granite bridge of 1886: five wide stone arches. */
  putney() {
    const STONE = "ashlar #b7b0a1", TRIM = "stone #c6c0b1", DARK = "ashlar #85806f", IRON = "metal #2e2f2f";
    const D = smooth([[-120, 7.1], [-90, 7.67], [-40, 9.02], [0, 10.14], [50, 11.1], [70, 11.38], [90, 11.1], [140, 10.03], [180, 8.93], [220, 7.7], [245, 6.9]]), [W, E] = [-12.4, 12.4], b = frame({ from: [51.466368, -0.213564], facing: 54.96, middle: 70, zero: D(70) - 0.2 }), { box, long, rise, flat, sheet } = b;
    const PIERS = [[0, 2.8], [44.8, 2.6], [94.9, 2.8], [139.8, 2.7]], FROM = -62, TO = 200, ends = [-43.5, 181.5];
    const spans = [ends[0], ...PIERS.flatMap(([u, h]) => [u - h, u + h]), ends[1]].reduce((l, u, i, a) => (i % 2 ? l : [...l, [u, a[i + 1]]]), []);
    for (const [p, q] of spans) {
      const low = arch(p, q, 3.1, D((p + q) / 2) - 1.55, true), N = 24, at = (i) => (p + q) / 2 - ((q - p) / 2) * cos((PI * i) / N);
      for (let i = 0; i < N; i++) {
        const [x, y] = [at(i), at(i + 1)], c = (p + q) / 2 - (x + y) / 2;
        flat(DARK, [[x, W, low(x)], [y, W, low(y)], [y, E, low(y)], [x, E, low(x)]], [c / 40, 0, -1]);
        for (const [v, w] of [[W, -1], [E, 1]]) {
          flat(STONE, [[x, v, low(x)], [y, v, low(y)], [y, v, D(y) - 0.5], [x, v, D(x) - 0.5]], [0, w, 0]);
          // The ring of long stones around the arch, a little proud of the wall
          const r = (u) => { const t = (u - (p + q) / 2) / ((q - p) / 2); return [u + t * 1.25, min(low(u) + 1.05 * sqrt(max(0, 1 - t * t * 0.9)), D(u) - 0.55)]; }, [a, c2] = [r(x), r(y)], o = v + w * 0.14;
          flat(TRIM, [[x, o, low(x)], [y, o, low(y)], [c2[0], o, c2[1]], [a[0], o, a[1]]], [0, w, 0]); flat(TRIM, [[a[0], o, a[1]], [c2[0], o, c2[1]], [c2[0], v, c2[1]], [a[0], v, a[1]]], [0, 0, 1]); flat(DARK, [[x, o, low(x)], [y, o, low(y)], [y, v, low(y)], [x, v, low(x)]], [0, 0, -1]);
        }
      }
    }
    for (const [u, h] of PIERS) {
      rise(DARK, (o) => boat(u, h, W, E, 3.6, o), [[0.5, -5], [0.4, 1.6]]); rise(STONE, (o) => boat(u, h, W, E, 3.4, o), [[0.1, 1.5], [0, 4.6]]); rise(TRIM, (o) => boat(u, h, W, E, 3.4, o), [[0.15, 4.5], [0.25, 4.8], [-0.5, 5.6]]);
      box(STONE, u - h, u + h, W + 0.02, E - 0.02, 2, D(u) - 0.5);
      for (const [v, w] of [[W, -1], [E, 1]]) { box(STONE, u - 1.5, u + 1.5, ...edge(v, w, 0.7, 0.3), 5, (x) => D(x) - 0.4); box(TRIM, u - 1.75, u + 1.75, ...edge(v, w, 0.95, 0.5), D(u) - 0.5, D(u) + 0.1); box(STONE, u - 1.4, u + 1.4, ...edge(v, w, 0.6, 0.55), D(u), D(u) + 1.35); box(TRIM, u - 1.6, u + 1.6, ...edge(v, w, 0.75, 0.7), D(u) + 1.3, D(u) + 1.5); lamp(b, u, v, D(u) + 1.5, { color: IRON, high: 4.4 }); }
    }
    abutment(b, STONE, { from: FROM, to: ends[0], W, E, D, trim: TRIM }); abutment(b, STONE, { from: ends[1], to: TO, W, E, D, trim: TRIM });
    for (const [v, w] of [[W, -1], [E, 1]]) { long(TRIM, FROM, TO, ...edge(v, w, 0.4, 0.4), (u) => D(u) - 0.45, (u) => D(u) + 0.08, 8); for (const [p] of pieces(FROM, TO, 1.6)) box(TRIM, p + 0.5, p + 0.95, ...edge(v, w, 0.32, 0), (u) => D(u) - 0.8, (u) => D(u) - 0.42, { top: false }); parapet(b, { from: FROM, to: TO, v: v + w * 0.05, w, D, kind: "wall", color: STONE, trim: TRIM, high: 1.25, thick: 0.45, gaps: PIERS.map(([u]) => [u - 1.4, u + 1.4]) }); for (const u of [ends[0] - 2, 22, 70, 117, ends[1] + 2]) lamp(b, u, v, D(u) + 1.25, { color: IRON, high: 4.2 }); }
    deck(b, { from: FROM, to: TO, D, W, E, kerb: 4, under: DARK, thick: 0.6 });
    return [b, { id: "putney-bridge", name: "Putney Bridge", building: "w376986982", road: road(b, D, [FROM, TO], 24, 0, E - W - 0.9), notes: MEASURED }];
  },
  /** The bridge of 1940: three spans of blue steel girders, deep over the piers and thin in the middle. */
  wandsworth() {
    const BLUE = "paint #6f97ba", PALE = "paint #a9bfd0", DEEP = "paint #3e6288", GRANITE = "ashlar #8f8b82", TRIM = "stone #a29d92", IRON = "metal #33383d";
    const D = smooth([[-130, 6.8], [-100, 7.8], [-60, 9.18], [0, 11.3], [30, 12.22], [45, 12.4], [60, 12.26], [100, 11.04], [150, 9.24], [180, 8.07], [205, 7.1]]), [W, E] = [-9.6, 9.6], b = frame({ from: [51.464635, -0.187501], facing: 120.92, middle: 45, zero: D(45) - 0.2 }), { box, long, rise, sheet, flat } = b;
    const PIERS = [0, 90.8], FROM = -76, TO = 168, ends = [-55, 147];
    // How deep the girders are: 4.6 m over the piers, and less than 2 m in the middle and at both banks.
    const deep = (u) => { const t = u < PIERS[0] ? (u - ends[0]) / (PIERS[0] - ends[0]) : u > PIERS[1] ? (ends[1] - u) / (ends[1] - PIERS[1]) : abs(u - 45.4) / 45.4; return 1.75 + 2.9 * max(0, min(1, t)) ** 2.1; }, low = (u) => D(u) - deep(u);
    for (let i = 0; i <= 6; i++) { const v = W + 0.35 + ((E - W - 0.7) * i) / 6, out = i === 0 ? -1 : i === 6 ? 1 : 0; for (const w of [-1, 1]) sheet(out ? (w === out ? BLUE : DEEP) : DEEP, ends[0], ends[1], v + w * 0.12, w, low, (u) => D(u) - 0.5, 3); long(out ? PALE : DEEP, ends[0], ends[1], v - 0.35, v + 0.35, (u) => low(u) - 0.1, (u) => low(u) + 0.06, 3); }
    for (const [v, w] of [[W, -1], [E, 1]]) {
      // Upright ribs every few meters cut the outer girder into panels.
      for (const [p] of [...pieces(ends[0], ends[1], 2.55), [ends[1]]]) box(PALE, p - 0.09, p + 0.09, ...edge(v, w, 0.02, 0.35), low, (u) => D(u) - 0.45, { under: false, top: false });
      long(PALE, ends[0], ends[1], ...edge(v, w, 0.32, 0.5), (u) => D(u) - 0.5, (u) => D(u) + 0.12, 6); long(DEEP, ends[0], ends[1], ...edge(v, w, 0.2, 0.5), (u) => D(u) - 0.72, (u) => D(u) - 0.48, 6);
      parapet(b, { from: FROM, to: TO, v: v + w * 0.15, w, D, kind: "wall", color: BLUE, trim: PALE, high: 1.15, thick: 0.22 });
      for (const [p] of [...pieces(ends[0], ends[1], 5.1), [ends[1]]]) box(PALE, p - 0.12, p + 0.12, ...edge(v, w, 0.24, 0.12), D, (u) => D(u) + 1.1);
      for (const [p] of [...pieces(FROM + 6, TO - 6, 28), [TO - 6]]) lamp(b, p, v, D(p) + 1.1, { color: IRON, arms: 1, high: 6, base: 0.14 });
    }
    for (const u of PIERS) { rise(GRANITE, (o) => boat(u, 2.6, W + 1, E - 1, 2.6, o), [[0.5, -5], [0.3, 1.6], [0, 1.8], [0, low(u) - 1.3]]); rise(TRIM, (o) => boat(u, 2.6, W + 1, E - 1, 2.6, o), [[0.2, low(u) - 1.4], [0.2, low(u) - 0.9]]); for (let i = 0; i <= 6; i++) { const v = W + 0.35 + ((E - W - 0.7) * i) / 6; box(IRON, u - 0.8, u + 0.8, v - 0.4, v + 0.4, low(u) - 0.95, low(u) + 0.05); } }
    for (const [p, q, a] of [[FROM, ends[0] + 0.6, 1], [ends[1] - 0.6, TO, -1]]) { abutment(b, GRANITE, { from: p, to: q, W, E, D, trim: TRIM }); const u = a > 0 ? q - 2 : p + 2; for (const [v, w] of [[W, -1], [E, 1]]) { box(TRIM, u - 1.3, u + 1.3, ...edge(v, w, 0.75, 0.75), -1, D(u) + 1.7); box(GRANITE, u - 1.5, u + 1.5, ...edge(v, w, 0.95, 0.95), D(u) + 1.6, D(u) + 1.95); } }
    deck(b, { from: FROM, to: TO, D, W, E, kerb: 3, under: DEEP, thick: 0.7 });
    return [b, { id: "wandsworth-bridge", name: "Wandsworth Bridge", building: "w376243939", road: road(b, D, [FROM, TO], 18.6, 0, E - W - 0.9), notes: "The road's height, the bridge's width and its two piers are measured. The girders' depth, their panels, the lamps and the blues are read from open photos, and their sizes are estimated." }];
  },
  /** Bazalgette's bridge of 1890: five iron arches with gold leaves in the corners. */
  battersea() {
    const IRON = "paint #56604f", DARK = "paint #3d4339", CORNICE = "paint #6b7462", GOLD = "paint #c39c43", GRANITE = "ashlar #a9a294", TRIM = "stone #bab4a6", FOOT = "ashlar #7d786a", LAMP = "metal #33352f";
    const D = smooth([[-110, 5.6], [-90, 5.83], [-50, 7.19], [0, 8.99], [60, 10.98], [75, 11.28], [90, 10.98], [140, 9.31], [190, 7.59], [220, 6.86], [240, 6.6]]), [W, E] = [-7.2, 7.2], b = frame({ from: [51.480521, -0.171969], facing: 119.3, middle: 74, zero: D(74) - 0.2 }), { box, long, rise, rod, flat, sheet } = b;
    const PIERS = [0, 47, 101.2, 147.8], H = 2, FROM = -58, TO = 206, ends = [-41.5, 188], stops = [ends[0], ...PIERS.flatMap((u) => [u - H, u + H]), ends[1]], spans = stops.flatMap((u, i) => (i % 2 ? [] : [[u, stops[i + 1]]]));
    ribs(b, { D, W, E, spans, spring: 3.7, crown: 1.45, count: 7, rib: 0.55, color: IRON, dark: DARK, cornice: CORNICE, corner({ p, q, v, w, over, high, step }) {
      sheet(DARK, p, q, v - w * 0.12, w, (u) => min(over(u), high(u)), high, step);
      // Gold leaves fill both corners over the arch, inside a frame.
      const mid = (p + q) / 2, reach = (q - p) * 0.31, lo = (u) => over(u) + 0.22, hi = (u) => high(u) - 0.16;
      for (const s of [-1, 1]) { const at = s < 0 ? p + 0.5 : q - 0.5, tip = mid + s * ((q - p) / 2 - reach); sheet(GOLD, min(at, tip), max(at, tip), v - w * 0.04, w, (u) => min(lo(u), hi(u)), hi, step / 2); const c = at - s * 2.3, z = (lo(c) + hi(c)) / 2, r = min(0.7, (hi(c) - lo(c)) * 0.32); flat(IRON, ring(c, z, r, 10).map(([x, y]) => [x, v + w * 0.02, y]), [0, w, 0]); flat(GOLD, ring(c, z, r * 0.6, 10).map(([x, y]) => [x, v + w * 0.05, y]), [0, w, 0]); for (let k = 1; k < 5; k++) { const x = at - s * (2.3 + k * 1.45); if (hi(x) - lo(x) > 0.5) flat(DARK, ring(x, (lo(x) + hi(x)) / 2, (hi(x) - lo(x)) * 0.17, 6).map(([a, y]) => [a, v - w * 0.01, y]), [0, w, 0]); } }
    } });
    band(b, CORNICE, { from: ends[0], to: ends[1], W, E, D, low: 0.98 });
    for (const u of PIERS) {
      rise(FOOT, (o) => boat(u, 2.3, W, E, 2.9, o), [[0.5, -5], [0.4, 2.4], [0, 2.8]]); rise(GRANITE, (o) => boat(u, 1.9, W, E, 1.9, o), [[0.1, 2.7], [0, 3.7], [-0.6, 4.4]]); box(GRANITE, u - H - 0.05, u + H + 0.05, W + 0.05, E - 0.05, 2.5, D(u) - 0.6);
      for (const [v, w] of [[W, -1], [E, 1]]) { box(GRANITE, u - 1.35, u + 1.35, ...edge(v, w, 0.65, 0.5), 3.8, D(u) - 0.5); box(TRIM, u - 1.55, u + 1.55, ...edge(v, w, 0.85, 0.6), D(u) - 0.6, D(u) - 0.05); box(GRANITE, u - 1.25, u + 1.25, ...edge(v, w, 0.55, 0.55), D(u) - 0.1, D(u) + 1.45); box(TRIM, u - 1.4, u + 1.4, ...edge(v, w, 0.7, 0.7), D(u) + 1.4, D(u) + 1.6); lamp(b, u, v, D(u) + 1.6, { color: LAMP, high: 4 }); }
    }
    for (const [v, w] of [[W, -1], [E, 1]]) { parapet(b, { from: FROM, to: TO, v: v + w * 0.08, w, D, kind: "posts", color: CORNICE, trim: IRON, fill: CORNICE, high: 1.2, thick: 0.26, step: 0.42, gaps: PIERS.map((u) => [u - 1.25, u + 1.25]) }); for (const [p, q] of spans) lamp(b, (p + q) / 2, v, D((p + q) / 2) + 1.2, { color: LAMP, high: 3.6 }); }
    abutment(b, GRANITE, { from: FROM, to: ends[0], W, E, D, trim: TRIM }); abutment(b, GRANITE, { from: ends[1], to: TO, W, E, D, trim: TRIM });
    deck(b, { from: FROM, to: TO, D, W, E, kerb: 2.9, under: DARK });
    return [b, { id: "battersea-bridge", name: "Battersea Bridge", building: "w378295022", road: road(b, D, [FROM, TO], 14, 0, E - W - 0.9), notes: MEASURED }];
  },
  /** Rowland Ordish's bridge of 1873, held by straight iron stays and by cables, with two piers that were added in the middle a century later. */
  albert() {
    const CREAM = "paint #e9e5d6", PINK = "paint #d9b3ac", BLUE = "paint #a9bfcb", GREEN = "paint #bccfb9", DARK = "paint #8d8a80", CONC = "concrete #a39f94", BULB = "lamp #ffe9b8", GOLD = "gold #c9a54a", WOOD = "wood #6d6a60";
    const D = smooth([[-85, 5.9], [-70, 6.51], [-40, 7.78], [0, 9.42], [30, 10.33], [60, 10.6], [90, 10.39], [120, 9.67], [150, 8.33], [180, 7.07], [205, 6.4]]), [W, E] = [-6.6, 6.6], b = frame({ from: [51.481733, -0.166434], facing: 107.2, middle: 61, zero: D(61) - 0.2 }), { box, long, rise, stack, rod, bar, flat, sheet } = b;
    const T = [0, 121.9], FROM = -64, TO = 186, ends = [-49, 169], SIDE = 8.4, HEAD = 28.3;
    // The girders at both edges are taller than the road is thick: pink panels between cream ribs, and a rail on top.
    for (const [v, w] of [[W, -1], [E, 1]]) {
      long(CREAM, ends[0], ends[1], ...edge(v, w, 0, 0.3), (u) => D(u) - 1.3, (u) => D(u) + 1.15, 5);
      sheet(PINK, ends[0], ends[1], v + w * 0.05, w, (u) => D(u) - 1.05, (u) => D(u) + 0.55, 5); sheet(PINK, ends[0], ends[1], v - w * 0.33, -w, (u) => D(u) + 0.2, (u) => D(u) + 0.85, 5);
      long(CREAM, ends[0], ends[1], ...edge(v, w, 0.22, 0.35), (u) => D(u) - 1.4, (u) => D(u) - 1.15, 5); long(CREAM, ends[0], ends[1], ...edge(v, w, 0.16, 0.42), (u) => D(u) + 1.08, (u) => D(u) + 1.3, 5); long(CREAM, ends[0], ends[1], ...edge(v, w, 0.14, 0.2), (u) => D(u) + 0.52, (u) => D(u) + 0.68, 5);
      for (const [p, q] of pieces(ends[0], ends[1], 2.4)) { box(CREAM, p - 0.09, p + 0.09, ...edge(v, w, 0.14, 0.38), (u) => D(u) - 1.3, (u) => D(u) + 1.1); const c = (p + q) / 2; flat(CREAM, ring(c, D(c) - 0.25, 0.3, 8).map(([x, y]) => [x, v + w * 0.09, y]), [0, w, 0]); flat(GOLD, ring(c, D(c) - 0.25, 0.15, 6).map(([x, y]) => [x, v + w * 0.12, y]), [0, w, 0]); }
    }
    for (const [p] of pieces(ends[0], ends[1], 4.8)) box(DARK, p - 0.12, p + 0.12, W + 0.3, E - 0.3, (u) => D(u) - 1.35, (u) => D(u) - 0.6);
    // The cable's height beside the road, as the scan shows it, and how far out it hangs. Four bulbs' worth of light runs along it after dark.
    const cable = between([[-49, 8.6], [-40, 11.2], [-35, 12.6], [-30, 14.4], [-25, 16.8], [-20, 19.2], [-15, 21.8], [-10, 24], [-5, 26], [0, 27.6], [5, 26.2], [10, 24.1], [15, 22.2], [20, 20.4], [30, 17.4], [40, 14.9], [50, 13.1], [61, 12.2], [72, 13.1], [82, 14.9], [92, 17.4], [102, 20.4], [107, 22.2], [112, 24.1], [117, 26.2], [122, 27.6], [127, 26], [132, 24], [137, 21.8], [142, 19.2], [147, 16.8], [152, 14.4], [157, 12.6], [162, 11.2], [169, 8.8]]);
    const far = (u) => { const t = min(1, min(abs(u - T[0]), abs(u - T[1])) / 48); return SIDE - 0.1 - 1.5 * t; };
    for (const w of [-1, 1]) {
      for (const [p, q] of pieces(ends[0], ends[1], 2.5)) { rod(CREAM, [p, w * far(p), cable(p)], [q, w * far(q), cable(q)], 0.3, 0.36); const l = [(p + q) / 2, w * (far((p + q) / 2) + 0.17), (cable(p) + cable(q)) / 2]; box(BULB, l[0] - 0.14, l[0] + 0.14, ...edge(l[1], w, 0.09, 0.09), l[2] - 0.12, l[2] + 0.12); }
      for (const [p, q] of pieces(ends[0], ends[1], 4.8)) if (cable(q) > D(q) + 1.7 && min(abs(q - T[0]), abs(q - T[1])) > 3) rod(CREAM, [q, w * far(q), cable(q)], [q, w * (6.55 + 0.1), D(q) + 1.2], 0.09);
      // Straight stays fan out from the head of each tower to the girder, eight to a side of the river.
      for (const t of T) for (const s of [-1, 1]) for (const [d, z] of [[12.5, 0], [25, 0.5], [36.5, 1], [47.5, 1.5]]) { const u = t + s * d; bar(CREAM, [t + s * 0.8, w * (SIDE - 0.1), HEAD - 2 - z * 0.2], [u, w * 6.75, D(u) + 0.9], 0.2, 0.26); for (let k = 1; k < 12; k++) { const f = k / 12, c = [t + s * 0.8 + (u - t - s * 0.8) * f, w * (SIDE - 0.1 + (6.75 - SIDE + 0.1) * f + 0.13), HEAD - 2 - z * 0.2 + (D(u) + 0.9 - HEAD + 2 + z * 0.2) * f]; box(BULB, c[0] - 0.12, c[0] + 0.12, ...edge(c[1], w, 0.07, 0.07), c[2] - 0.12, c[2] + 0.12); } }
    }
    for (const t of T) {
      for (const w of [-1, 1]) {
        const v = w * SIDE, o = (r) => ring(t, v, r, 8, r, 0.5), y = D(t);
        rise(CONC, (r) => ring(t, v, r, 16), [[2.3, -5], [2.2, 2.6], [2.35, 2.7], [2.35, 3.2]]); rise(CREAM, (r) => ring(t, v, r, 16), [[2.1, 3.1], [2.05, 5.6], [2.3, 5.8], [2.3, 6.2], [1.75, 6.7], [1.65, y - 0.4]]);
        // Each tower is a slim core with eight columns around it, tied by rings.
        rise(BLUE, o, [[1, y - 0.5], [0.82, HEAD - 2.4]], false); for (let k = 0; k < 8; k++) { const a = (k * PI) / 4, at = (r) => [t + r * cos(a), v + r * sin(a)]; bar(CREAM, [...at(1.32), y - 0.5], [...at(1.06), HEAD - 2.6], 0.34, 0.34); }
        for (const [z, r, h] of [[y + 0.7, 1.72, 0.5], [y + 4.9, 1.6, 0.35], [y + 9.1, 1.52, 0.35], [y + 13.2, 1.46, 0.35]]) rise(z > y + 1 ? GREEN : CREAM, o, [[r - 0.12, z], [r, z + 0.08], [r, z + h], [r - 0.15, z + h + 0.1]]);
        rise(CREAM, o, [[1.2, HEAD - 2.9], [1.65, HEAD - 2.5], [1.65, HEAD - 2.1], [1.25, HEAD - 1.9], [1.25, HEAD - 0.6], [1.75, HEAD - 0.3], [1.75, HEAD], [1, HEAD + 0.35]]); for (let k = 0; k < 8; k++) { const a = ((k + 0.5) * PI) / 4; stack(CREAM, [[ring(t + 1.5 * cos(a), v + 1.5 * sin(a), 0.16, 4), HEAD], [ring(t + 1.5 * cos(a), v + 1.5 * sin(a), 0.03, 4), HEAD + 0.9]]); }
        rise(GREEN, o, [[0.72, HEAD + 0.3], [0.66, HEAD + 1.4], [0.9, HEAD + 1.55], [0.35, HEAD + 2.2], [0.14, HEAD + 2.9], [0.02, HEAD + 3.9]]); rise(GOLD, (r) => ring(t, v, r, 6), [[0.05, HEAD + 2.9], [0.2, HEAD + 3.1], [0.05, HEAD + 3.3]]);
        for (const r of [6.2, 10.5, 14.7]) for (let k = 0; k < 8; k++) { const a = (k * PI) / 4; stack(BULB, [[ring(t + 1.72 * cos(a), v + 1.72 * sin(a), 0.1, 4), y + r - 0.95], [ring(t + 1.72 * cos(a), v + 1.72 * sin(a), 0.1, 4), y + r - 0.72]]); }
      }
      // The two towers of a pair are joined by a shallow iron arch over the road.
      const N = 14, up = (v) => HEAD - 1.4, lo = (v) => HEAD - 4.2 + 2 * sqrt(max(0, 1 - (v / 7.3) ** 2)); for (let i = 0; i < N; i++) { const [p, q] = [i, i + 1].map((k) => -7.4 + (14.8 * k) / N); for (const w of [-1, 1]) flat(PINK, [[t + w * 0.22, p, lo(p)], [t + w * 0.22, q, lo(q)], [t + w * 0.22, q, up(q)], [t + w * 0.22, p, up(p)]], [w, 0, 0]); rod(CREAM, [t, p, lo(p)], [t, q, lo(q)], 0.7, 0.26); rod(CREAM, [t, p, lo(p)], [t, p, up(p)], 0.55, 0.14); } bar(CREAM, [t, -7.6, HEAD - 1.35], [t, 7.6, HEAD - 1.35], 0.75, 0.32); for (const [p] of pieces(-7, 7, 1.4)) box(BULB, t - 0.42, t + 0.42, p - 0.1, p + 0.1, HEAD - 1.62, HEAD - 1.42);
    }
    // The two concrete piers in the middle
    for (const w of [-1, 1]) { rise(CONC, (r) => ring(61.2, w * 9.3, r, 16), [[2.6, -5], [2.5, 4.9], [2.3, 5.1]]); }
    box(DARK, 60.4, 62, -9.6, 9.6, 5, 6.3); box(CREAM, 60.2, 62.2, W - 0.3, E + 0.3, 6.2, D(61) - 1.35);
    for (const [p, q] of [[FROM, ends[0]], [ends[1], TO]]) { abutment(b, "brick #8b6a55", { from: p, to: q, W, E, D, trim: "stone #b9b2a2" }); for (const [v, w] of [[W, -1], [E, 1]]) parapet(b, { from: p, to: q, v, w, D, kind: "wall", color: CREAM, high: 1.25, thick: 0.35 }); }
    // The eight-sided booths where people once paid a toll, a pair at each end
    for (const u of [-50.5, 170.5]) for (const w of [-1, 1]) { const o = (r) => ring(u, w * 7.7, r, 8, r, 0.5), y = D(u); rise("ashlar #a79f8f", o, [[1.75, -3], [1.75, y]]); rise(CREAM, o, [[1.55, y], [1.55, y + 2.75]]); rise(DARK, o, [[1.95, y + 2.7], [1.95, y + 2.9], [0.9, y + 3.6], [0.5, y + 3.75], [0.5, y + 4.1], [0.05, y + 4.6]]); for (let k = 0; k < 8; k++) { const a = ((k + 0.5) * PI) / 4 + PI / 8 - PI / 8, c = ((k + 1) * PI) / 4, r = 1.55 * cos(PI / 8) + 0.02, at = (s, z) => [u + r * cos(c) - s * sin(c), w * 7.7 + r * sin(c) + s * cos(c), z]; flat("glass #55626a", [at(-0.32, y + 1.2), at(0.32, y + 1.2), at(0.32, y + 2.3), at(-0.32, y + 2.3)], [cos(c), sin(c), 0]); } }
    for (const u of [-30, 30, 61, 92, 152]) for (const w of [-1, 1]) lamp(b, u, w * 6.45, D(u) + 1.25, { color: CREAM, arms: 1, high: 2.7, base: 0.16, big: 0.26 });
    deck(b, { from: FROM, to: TO, D, W, E, kerb: 2.2, under: DARK });
    return [b, { id: "albert-bridge", name: "Albert Bridge", building: "w378295023", road: road(b, D, [FROM, TO], 12.6, 0, E - W - 0.9), notes: "The road, the four towers, the curve of the cables and their heights are measured from the scan, and the piers stand where OpenStreetMap has them. The stays, the columns of the towers, the panels, the toll booths, the bulbs and the colors are read from open photos, and their sizes are estimated." }];
  },
  /** The suspension bridge of 1937, with cables in six-sided bundles and footways outside the towers. */
  chelsea() {
    const WHITE = "paint #dfe0dc", SHADE = "paint #a9aca9", RED = "paint #8f3340", NAVY = "paint #474d86", GRANITE = "ashlar #8e8a80", TRIM = "stone #a5a096", IRON = "metal #bfc1bf", GOLD = "gold #c8a24a", CREST = "paint #4d86ab";
    const D = smooth([[-105, 9], [-80, 10.05], [-50, 10.69], [0, 11.8], [30, 12.24], [54, 12.34], [80, 12.2], [110, 11.74], [150, 10.84], [180, 10.23], [205, 9.3]]), [W, E] = [-12.7, 12.7], b = frame({ from: [51.484038, -0.149712], facing: 96.78, middle: 54, zero: D(54) - 0.2 }), { box, long, rise, stack, rod, bar, flat, sheet } = b;
    const T = [0, 107.8], FROM = -66, TO = 178, ends = [-51, 159], V = 7.6, HEAD = 28.4;
    const cable = (u) => (u < T[0] ? 27.9 - (27.9 - 11.4) * (1 - (1 - (T[0] - u) / 50) ** 1.35) : u > T[1] ? 27.9 - (27.9 - 11.6) * (1 - (1 - min(1, (u - T[1]) / 50)) ** 1.35) : 13.5 + 14.4 * ((u - 53.9) / 53.9) ** 2);
    for (const w of [-1, 1]) {
      const v = w * V, at = (u) => [u, v, cable(u)]; for (const [p, q] of [...pieces(-49.5, 0, 5), ...pieces(0, 107.8, 6), ...pieces(107.8, 157.3, 5)]) { rod(RED, at(p), at(q), 0.52, 0.52); }
      // White clamps and hangers, and the stiff girders that the road hangs from
      for (const [p] of [...pieces(-42, -4, 6.7), ...pieces(6.7, 107.8, 6.74), ...pieces(114.5, 152, 6.7)]) if (abs(p) > 3 && abs(p - 107.8) > 3 && cable(p) > D(p) + 1.4) { rod(WHITE, [p, v, D(p) + 0.6], [p, v, cable(p)], 0.13); stack(WHITE, [[ring(p, v, 0.22, 6), D(p) + 0.7], [ring(p, v, 0.12, 6), D(p) + 1.7]]); box(WHITE, p - 0.38, p + 0.38, v - 0.34, v + 0.34, cable(p) - 0.36, cable(p) + 0.36); }
      long(WHITE, ends[0], ends[1], v - 0.5, v + 0.5, (u) => D(u) - 1.95, (u) => D(u) + 0.75, 6); long(SHADE, ends[0], ends[1], v - 0.6, v + 0.6, (u) => D(u) + 0.7, (u) => D(u) + 0.82, 6);
      for (const t of T) {
        // A steel tower that narrows a little, on a pair of bearings
        stack(WHITE, [[rect(t - 1.35, t + 1.35, v - 0.85, v + 0.85), D(t) - 2], [rect(t - 1.05, t + 1.05, v - 0.72, v + 0.72), HEAD - 1.2], [rect(t - 0.8, t + 0.8, v - 0.72, v + 0.72), HEAD]]); for (const s of [-1, 1]) for (const x of [-0.55, 0.55]) flat(SHADE, [[t + x - 0.05, v + s * 0.88, D(t) + 1], [t + x + 0.05, v + s * 0.88, D(t) + 1], [t + x + 0.05, v + s * 0.76, HEAD - 1.4], [t + x - 0.05, v + s * 0.76, HEAD - 1.4]], [0, s, 0]);
        box(SHADE, t - 1.6, t + 1.6, v - 1.1, v + 1.1, 7.6, 8.2); for (let k = -3; k <= 3; k++) box(WHITE, t + k * 0.42 - 0.08, t + k * 0.42 + 0.08, v - 0.9, v + 0.9, 8.1, D(t) - 1.9);
      }
      // The cable's end disappears into a sloping white housing.
      for (const [u, s] of [[-50, 1], [157.8, -1]]) stack(WHITE, [[rect(min(u, u + s * 8), max(u, u + s * 8), v - 0.75, v + 0.75), D(u)], [rect(min(u, u + s * 8), max(u, u + s * 8), v - 0.75, v + 0.75), D(u) + 0.9], [rect(s > 0 ? u + 5.6 : u - 8, s > 0 ? u + 8 : u - 5.6, v - 0.5, v + 0.5), D(u) + 3]]);
      const [c, y] = [w > 0 ? E : W, D];
      for (const [p, q] of pieces(ends[0], ends[1], 6.74)) { box(WHITE, p - 0.14, p + 0.14, ...edge(c, w, 0, 5), (u) => D(u) - 0.95, (u) => D(u) - 0.35, { top: false }); bar(WHITE, [p, w * V, D(p) - 1.85], [p, w * (abs(c) - 0.4), D(p) - 0.8], 0.2, 0.26); }
      long(WHITE, FROM, TO, ...edge(c, w, 0.08, 0.35), (u) => D(u) - 0.75, (u) => D(u) + 0.12, 7); parapet(b, { from: FROM, to: TO, v: c, w, D, kind: "posts", color: WHITE, trim: WHITE, fill: NAVY, high: 1.2, thick: 0.14, step: 0.26, bay: 2.25 });
      for (const p of [-36, -18, 18, 36, 54, 72, 90, 126, 144]) { const g = w * (V - 0.15); rod(IRON, [p + 1, g, D(p)], [p + 1, g, D(p) + 7.2], 0.16); for (const s of [-1, 1]) { rod(IRON, [p + 1, g, D(p) + 6.9], [p + 1, g + s * 1.3, D(p) + 7.1], 0.08); stack("lamp #f7eccf", [[ring(p + 1, g + s * 1.3, 0.12, 6), D(p) + 6.5], [ring(p + 1, g + s * 1.3, 0.24, 6), D(p) + 6.9]]); } }
      // A post with a shield and a golden galleon on both sides of each entrance
      for (const u of [-58, 168]) { const y0 = D(u); stack(WHITE, [[rect(u - 0.7, u + 0.7, w * 10.4 - 0.7, w * 10.4 + 0.7), y0], [rect(u - 0.5, u + 0.5, w * 10.4 - 0.5, w * 10.4 + 0.5), y0 + 1], [rect(u - 0.34, u + 0.34, w * 10.4 - 0.34, w * 10.4 + 0.34), y0 + 7.4]]); box(CREST, u - 0.5, u + 0.5, w * 10.4 - 0.5, w * 10.4 + 0.5, y0 + 7.4, y0 + 8.7); stack(GOLD, [[ring(u, w * 10.4, 0.4, 8), y0 + 8.7], [ring(u, w * 10.4, 0.62, 8), y0 + 9.1], [ring(u, w * 10.4, 0.18, 8), y0 + 10.1]]); for (const s of [-1, 1]) { rod(IRON, [u, w * 10.4, y0 + 7], [u, w * 10.4 + s * 1.9, y0 + 7.4], 0.1); stack("lamp #f7eccf", [[ring(u, w * 10.4 + s * 1.9, 0.14, 6), y0 + 6.8], [ring(u, w * 10.4 + s * 1.9, 0.26, 6), y0 + 7.25]]); } }
    }
    for (const [p] of pieces(ends[0], ends[1], 6.74)) box(SHADE, p - 0.16, p + 0.16, -V, V, (u) => D(u) - 1.9, (u) => D(u) - 0.6);
    for (const t of T) { rise(GRANITE, (o) => boat(t, 3, W + 1.4, E - 1.4, 3, o), [[0.6, -5], [0.3, 6.4]]); rise(TRIM, (o) => boat(t, 3, W + 1.4, E - 1.4, 3, o), [[0.5, 6.3], [0.5, 7], [0.1, 7.6]]); box("paint #5b5f60", t - 1.3, t + 1.3, -1.2, 1.2, 7.5, D(t) - 2); }
    abutment(b, GRANITE, { from: FROM, to: ends[0], W, E, D, trim: TRIM }); abutment(b, GRANITE, { from: ends[1], to: TO, W, E, D, trim: TRIM });
    deck(b, { from: FROM, to: TO, D, W, E, kerb: 4.7, under: SHADE, thick: 0.75 });
    return [b, { id: "chelsea-bridge", name: "Chelsea Bridge", building: "w257000703", road: road(b, D, [FROM, TO], 25, 0, E - W - 0.9), notes: "The road, the four towers, the curve of the cables and their heights are measured from the scan, and the piers stand where OpenStreetMap has them. The hangers, the girders, the railings, the lamps, the entrance posts and the colors are read from open photos, and their sizes are estimated." }];
  },
  /** The steel bridge of 1906, painted red, white, blue and yellow, with eight bronze women on its piers. */
  vauxhall() {
    const YELLOW = "paint #d9a63c", WHITE = "paint #e6e1d3", RED = "paint #a83336", NAVY = "paint #3d4a66", DARK = "paint #5e6064", GRANITE = "ashlar #9d978a", TRIM = "stone #b2ac9e", FOOT = "ashlar #77725f", BRONZE = "copper #4b3c31", IRON = "metal #3c3f45";
    const D = smooth([[-115, 6.7], [-90, 7.6], [-40, 9.02], [0, 10.05], [50, 11.02], [72, 11.18], [100, 10.94], [140, 10.09], [180, 8.92], [230, 7.46], [250, 7.1]]), [W, E] = [-11.9, 11.9], b = frame({ from: [51.487215, -0.126191], facing: 144.08, middle: 74, zero: D(74) - 0.2 }), { box, long, rise, stack, rod, flat, sheet } = b;
    const PIERS = [0, 49.1, 99.2, 147.7], H = 2.1, FROM = -62, TO = 214, ends = [-45, 196], stops = [ends[0], ...PIERS.flatMap((u) => [u - H, u + H]), ends[1]], spans = stops.flatMap((u, i) => (i % 2 ? [] : [[u, stops[i + 1]]]));
    ribs(b, { D, W, E, spans, spring: 4, crown: 1.75, count: 9, rib: 0.75, foot: 0.95, color: YELLOW, dark: DARK, cornice: YELLOW, cover: 1.15, corner({ p, q, v, w, over, high }) {
      // White posts stand on the arch, with a cross between each pair near the piers.
      const list = pieces(p, q, 2.1); for (const [i, [x, y]] of list.entries()) { if (i && high(x) - over(x) > 0.25) box(WHITE, x - 0.13, x + 0.13, ...edge(v, w, -0.05, 0.4), over, high, { under: false, top: false }); if (min(high(x) - over(x), high(y) - over(y)) > 1.3) for (const [g, h] of [[x, y], [y, x]]) rod(WHITE, [g, v - w * 0.25, over(g)], [h, v - w * 0.25, high(h)], 0.1, 0.14); }
    } });
    band(b, NAVY, { from: ends[0], to: ends[1], W, E, D, low: 1.2, high: -0.35, out: 0.2 }); for (const [v, w] of [[W, -1], [E, 1]]) { long(RED, ends[0], ends[1], ...edge(v, w, 0.55, 0.3), (u) => D(u) - 0.55, (u) => D(u) - 0.05, 8); long(WHITE, ends[0], ends[1], ...edge(v, w, 0.42, 0.3), (u) => D(u) - 0.06, (u) => D(u) + 0.12, 8); }
    for (const [i, u] of PIERS.entries()) {
      rise(FOOT, (o) => boat(u, 2.6, W - 1, E + 1, 4.6, o), [[0.6, -5], [0.4, 2.2]]); rise(GRANITE, (o) => boat(u, 2.5, W - 1, E + 1, 3.2, o), [[0.2, 2.1], [0, 4.4]]); rise(TRIM, (o) => boat(u, 2.5, W - 1, E + 1, 3.2, o), [[0.25, 4.3], [0.25, 4.7], [-0.5, 5.2]]); box(GRANITE, u - H - 0.05, u + H + 0.05, W + 0.1, E - 0.1, 2, D(u) - 0.9);
      for (const [v, w] of [[W, -1], [E, 1]]) {
        // A tall red frame around a pale niche, with its statue on a white block
        const o = (x) => v + w * x, y = D(u) + 1.75, side = (a, c) => edge(v, w, a, c);
        box(RED, u - 1.75, u + 1.75, ...side(0.25, 0.6), 4.6, y); for (const s of [-1, 1]) { box(RED, u + s * 1.42 - 0.33, u + s * 1.42 + 0.33, ...side(1.1, 0), 4.6, y); } box(RED, u - 1.95, u + 1.95, ...side(1.25, 0.75), y - 0.1, y + 0.3); box(RED, u - 1.75, u + 1.75, ...side(1.1, 0), y - 0.75, y); flat(YELLOW, [[u - 1.08, o(0.27), 5.4], [u + 1.08, o(0.27), 5.4], [u + 1.08, o(0.27), y - 0.8], [u - 1.08, o(0.27), y - 0.8]], [0, w, 0]); box(WHITE, u - 0.9, u + 0.9, ...side(1.3, 0), 4.8, 6.1); box(NAVY, u - 1.8, u + 1.8, ...side(1.35, 0), 4.4, 4.85);
        const c = o(0.85), S = (r, q, z, dx = 0) => [ring(u + dx, c, r, 10, q), z]; stack(BRONZE, [S(0.55, 0.42, 6.1), S(0.52, 0.4, 6.4), S(0.42, 0.34, 7.6, 0.05), S(0.46, 0.36, 8.1), S(0.34, 0.28, 8.7), S(0.5, 0.32, 9.2), S(0.52, 0.3, 9.45), S(0.2, 0.18, 9.65), S(0.14, 0.14, 9.75), S(0.2, 0.22, 9.9), S(0.21, 0.23, 10.1), S(0.09, 0.1, 10.3)]);
        const t = i % 2 ? 1 : -1; rod(BRONZE, [u + t * 0.46, c, 9.35], [u + t * 0.58, c + w * 0.12, 8.7], 0.19); rod(BRONZE, [u + t * 0.58, c + w * 0.12, 8.75], [u + t * 0.1, c + w * 0.42, 8.85], 0.17); rod(BRONZE, [u - t * 0.46, c, 9.35], [u - t * 0.6, c + w * 0.05, 8.2], 0.2); box(BRONZE, u - 0.25, u + 0.3, ...edge(c + w * 0.45, w, 0.12, 0.12), 8.75, 9.05);
      }
    }
    for (const [v, w] of [[W, -1], [E, 1]]) { parapet(b, { from: ends[0], to: ends[1], v: v + w * 0.1, w, D, kind: "posts", trim: RED, fill: YELLOW, color: RED, high: 1.35, thick: 0.3, step: 0.36, bay: 3.2, gaps: PIERS.map((u) => [u - 1.75, u + 1.75]) }); for (const [p, q] of spans) for (const f of [0.25, 0.75]) { const u = p + (q - p) * f; lamp(b, u, v - w * 0.1, D(u) + 1.35, { color: IRON, arms: 1, high: 6.4, base: 0.13 }); } }
    for (const [p, q, u] of [[FROM, ends[0], ends[0] - 2.4], [ends[1], TO, ends[1] + 2.4]]) { abutment(b, GRANITE, { from: p, to: q, W, E, D, trim: TRIM }); for (const [v, w] of [[W, -1], [E, 1]]) { parapet(b, { from: p, to: q, v: v + w * 0.1, w, D, kind: "wall", color: GRANITE, trim: TRIM, high: 1.3, thick: 0.4, gaps: [[u - 2, u + 2]] }); rise(GRANITE, (o) => rect(u - 2, u + 2, ...edge(v, w, 1.4, 1), o), [[0.2, -3], [0.2, D(u) - 0.2], [0, D(u)], [0, D(u) + 2.1]]); rise(TRIM, (o) => rect(u - 2, u + 2, ...edge(v, w, 1.4, 1), o), [[0.25, D(u) + 2], [0.25, D(u) + 2.35], [-0.6, D(u) + 2.7]]); } }
    deck(b, { from: FROM, to: TO, D, W, E, kerb: 2.6, under: DARK });
    return [b, { id: "vauxhall-bridge", name: "Vauxhall Bridge", building: "w378283142", road: road(b, D, [FROM, TO], 23, 0, E - W - 0.9), notes: `${MEASURED} The eight bronze statues are simple standing figures.` }];
  },
  /** The steel bridge of 1932, red like the benches of the House of Lords, with a pair of obelisks at each end. */
  lambeth() {
    const RED = "paint #92404a", ROSE = "paint #a85a60", DARK = "paint #45383a", BLACK = "paint #2f2f31", GRANITE = "ashlar #b0a797", TRIM = "stone #c0b8a8", FOOT = "ashlar #837c6b", GOLD = "gold #c6a04b";
    const D = smooth([[-95, 6.5], [-70, 6.9], [-50, 7.57], [-40, 7.95], [0, 9.55], [50, 11.18], [77, 11.6], [100, 11.28], [140, 10.06], [180, 8.38], [200, 7.71], [225, 7.4]]), [W, E] = [-9.4, 9.4], b = frame({ from: [51.494426, -0.121918], facing: 170.41, middle: 77, zero: D(77) - 0.2 }), { box, long, rise, stack, rod, flat, sheet } = b;
    const PIERS = [0, 50.1, 104.8, 154.9], H = 2.2, FROM = -58, TO = 212, ends = [-41.5, 195.5], stops = [ends[0], ...PIERS.flatMap((u) => [u - H, u + H]), ends[1]], spans = stops.flatMap((u, i) => (i % 2 ? [] : [[u, stops[i + 1]]]));
    ribs(b, { D, W, E, spans, spring: 3.7, crown: 1.55, count: 8, rib: 0.8, foot: 1.15, color: RED, dark: DARK, cornice: ROSE, corner({ p, q, v, w, over, high, step }) {
      sheet(RED, p, q, v - w * 0.1, w, (u) => min(over(u), high(u)), high, step);
      for (const [x] of pieces(p, q, 1.85).slice(1)) if (high(x) - over(x) > 0.3) { box(ROSE, x - 0.12, x + 0.12, ...edge(v, w, 0.02, 0.2), over, high, { under: false, top: false }); }
      for (const [x, y] of pieces(p, q, 1.85)) if (min(high(x) - over(x), high(y) - over(y)) > 0.9) flat(DARK, [[x + 0.35, v - w * 0.07, over(x) + 0.35], [y - 0.35, v - w * 0.07, over(y) + 0.35], [y - 0.35, v - w * 0.07, high(y) - 0.3], [x + 0.35, v - w * 0.07, high(x) - 0.3]], [0, w, 0]);
    } });
    band(b, ROSE, { from: ends[0], to: ends[1], W, E, D });
    for (const u of PIERS) {
      rise(FOOT, (o) => boat(u, 2.6, W, E, 5, o), [[0.5, -5], [0.35, 2.2]]); rise(GRANITE, (o) => boat(u, 2.6, W, E, 4.4, o), [[0.1, 2.1], [0, 4.2]]); rise(TRIM, (o) => boat(u, 2.6, W, E, 4.4, o), [[0.2, 4.1], [0.2, 4.5], [-0.8, 5.1]]); box(GRANITE, u - H - 0.05, u + H + 0.05, W + 0.05, E - 0.05, 2, D(u) - 0.7);
      for (const [v, w] of [[W, -1], [E, 1]]) {
        rise(GRANITE, (o) => rect(u - 1.6, u + 1.6, ...edge(v, w, 1, 0.6), o), [[0.2, 4.4], [0, 5.4], [0, D(u) + 1.3]]); rise(TRIM, (o) => rect(u - 1.6, u + 1.6, ...edge(v, w, 1, 0.6), o), [[0.2, D(u) + 1.25], [0.2, D(u) + 1.55], [-0.2, D(u) + 1.7]]);
        // Lamp posts of open ironwork, four legs with a lantern on top
        const c = v + w * 0.2, y = D(u) + 1.6; for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) rod(RED, [u + s * 0.38, c + t * 0.38, y], [u + s * 0.24, c + t * 0.24, y + 5], 0.11); for (let k = 0; k < 6; k++) { const z = y + k * 0.82, r = 0.38 - 0.023 * k; for (const [s, t, g, h] of [[-1, -1, 1, 1], [1, 1, -1, -1]]) { rod(RED, [u + s * r, c + t * r, z], [u + s * r * 0.95, c + h * r * 0.95, z + 0.82], 0.06); rod(RED, [u + s * r, c + t * r, z], [u + g * r * 0.95, c + t * r * 0.95, z + 0.82], 0.06); } } stack(BLACK, [[rect(u - 0.4, u + 0.4, c - 0.4, c + 0.4), y + 5], [rect(u - 0.4, u + 0.4, c - 0.4, c + 0.4), y + 5.15]]); stack("lamp #f7eccf", [[rect(u - 0.27, u + 0.27, c - 0.27, c + 0.27), y + 5.15], [rect(u - 0.38, u + 0.38, c - 0.38, c + 0.38), y + 6]], false); stack(BLACK, [[rect(u - 0.48, u + 0.48, c - 0.48, c + 0.48), y + 6], [rect(u - 0.12, u + 0.12, c - 0.12, c + 0.12), y + 6.5], [rect(u - 0.02, u + 0.02, c - 0.02, c + 0.02), y + 7.1]]);
      }
    }
    for (const [v, w] of [[W, -1], [E, 1]]) { parapet(b, { from: ends[0], to: ends[1], v: v + w * 0.08, w, D, kind: "posts", color: BLACK, trim: BLACK, fill: ROSE, high: 1.25, thick: 0.24, step: 0.34, bay: 2.8, gaps: PIERS.map((u) => [u - 1.6, u + 1.6]) }); for (const [p, q] of spans) { const u = (p + q) / 2; lamp(b, u, v, D(u) + 1.25, { color: BLACK, arms: 1, high: 4.6, base: 0.15 }); } }
    for (const [p, q, u] of [[FROM, ends[0], ends[0] - 4], [ends[1], TO, ends[1] + 4]]) { abutment(b, GRANITE, { from: p, to: q, W, E, D, trim: TRIM }); for (const [v, w] of [[W, -1], [E, 1]]) {
      parapet(b, { from: p, to: q, v: v + w * 0.1, w, D, kind: "wall", color: GRANITE, trim: TRIM, high: 1.3, thick: 0.45, gaps: [[u - 1.3, u + 1.3]] });
      const c = v + w * 0.3, y = D(u), o = (r) => rect(u - r, u + r, c - r, c + r); stack(GRANITE, [[o(1.35), -2], [o(1.35), y + 2.2]]); stack(TRIM, [[o(1.35), y + 2.1], [o(1.55), y + 2.3], [o(1.55), y + 2.6], [o(1.05), y + 2.9]]); stack(GRANITE, [[o(0.95), y + 2.8], [o(0.62), y + 9.6], [o(0.42), y + 10]]); stack(TRIM, [[ring(u, c, 0.32, 8), y + 10], [ring(u, c, 0.5, 8), y + 10.4], [ring(u, c, 0.46, 8), y + 10.9], [ring(u, c, 0.2, 8), y + 11.4], [ring(u, c, 0.03, 8), y + 11.7]]);
    } }
    deck(b, { from: FROM, to: TO, D, W, E, kerb: 3.2, under: DARK });
    return [b, { id: "lambeth-bridge", name: "Lambeth Bridge", building: "w378460900", road: road(b, D, [FROM, TO], 18.4, 0, E - W - 0.9), notes: MEASURED }];
  },
  /** Thomas Page's bridge of 1862: seven flat iron arches, green like the benches of the House of Commons, with details by Charles Barry. */
  westminster() {
    const GREEN = "paint #6f9477", PALE = "paint #93b194", DARK = "paint #3f5a49", GOLD = "gold #c8a44e", SHIELD = "paint #a63c39", GRANITE = "ashlar #b3aa97", TRIM = "stone #c1b9a7", FOOT = "ashlar #827b69";
    const D = smooth([[-120, 6.6], [-90, 7.1], [-40, 8.57], [0, 9.5], [50, 10.34], [93, 10.62], [130, 10.38], [160, 9.97], [180, 9.6], [210, 9.01], [240, 8.3], [260, 7.92], [280, 7.6]]), [W, E] = [-12.95, 12.95], b = frame({ from: [51.500817, -0.120444], facing: 177.41, middle: 93, zero: D(93) - 0.2 }), { box, long, rise, stack, rod, flat, sheet } = b;
    const PIERS = [0, 34.8, 73, 112.6, 150.7, 186], H = 1.5, FROM = -54, TO = 238, ends = [-33.5, 219.5], stops = [ends[0], ...PIERS.flatMap((u) => [u - H, u + H]), ends[1]], spans = stops.flatMap((u, i) => (i % 2 ? [] : [[u, stops[i + 1]]]));
    ribs(b, { D, W, E, spans, spring: 4.1, crown: 1.45, oval: true, count: 12, rib: 0.45, foot: 0.6, color: GREEN, dark: DARK, cornice: PALE, n: 26, corner({ p, q, v, w, over, high, step }) {
      sheet(DARK, p, q, v - w * 0.14, w, (u) => min(over(u), high(u)), high, step / 2);
      for (const s of [-1, 1]) {
        const at = s < 0 ? p : q, u = at - s * 1.35, r = 0.78, z = high(u) - r - 0.15, disc = (m, x, y, k, o, n = 12) => flat(m, ring(x, y, k, n).map(([a, c]) => [a, v + w * o, c]), [0, w, 0]);
        // A round frame with a shield, then smaller rings toward the middle
        disc(GREEN, u, z, r, -0.02); disc(PALE, u, z, r * 0.82, 0.01); flat(SHIELD, [[u - 0.36, v + w * 0.04, z + 0.4], [u + 0.36, v + w * 0.04, z + 0.4], [u + 0.36, v + w * 0.04, z - 0.05], [u, v + w * 0.04, z - 0.5], [u - 0.36, v + w * 0.04, z - 0.05]], [0, w, 0]); flat(GOLD, [[u - 0.36, v + w * 0.06, z + 0.08], [u + 0.36, v + w * 0.06, z + 0.08], [u + 0.36, v + w * 0.06, z - 0.08], [u - 0.36, v + w * 0.06, z - 0.08]], [0, w, 0]);
        let x = u - s * 1.35; for (let k = 0; k < 7; k++) { const room = high(x) - over(x), t = min(0.5, room * 0.42); if (t < 0.13) break; const y = high(x) - t - 0.05; disc(GREEN, x, y, t, -0.03, 10); for (let j = 0; j < 4; j++) { const a = (j * PI) / 2; disc(DARK, x + t * 0.38 * cos(a), y + t * 0.38 * sin(a), t * 0.3, 0, 6); } x -= s * (t * 2 + 0.12); }
      }
    } });
    band(b, PALE, { from: ends[0], to: ends[1], W, E, D, low: 0.95, out: 0.3 }); for (const [v, w] of [[W, -1], [E, 1]]) for (const [p, q] of pieces(ends[0], ends[1], 1.1)) box(GREEN, p + 0.3, p + 0.75, ...edge(v, w, 0.2, 0), (u) => D(u) - 0.72, (u) => D(u) - 0.42, { top: false });
    for (const u of [...PIERS, ends[0] - 1.5, ends[1] + 1.5]) {
      const pier = PIERS.includes(u);
      if (pier) { rise(FOOT, (o) => boat(u, 2, W, E, 3.2, o, 2), [[0.55, -5], [0.35, 2.2]]); rise(GRANITE, (o) => boat(u, 1.7, W, E, 2.5, o, 2), [[0.15, 2.1], [0, 4]]); rise(TRIM, (o) => boat(u, 1.7, W, E, 2.5, o, 2), [[0.15, 3.9], [0.15, 4.25], [-0.6, 5]]); box(GRANITE, u - H - 0.05, u + H + 0.05, W + 0.05, E - 0.05, 2, D(u) - 0.7); }
      for (const [v, w] of [[W, -1], [E, 1]]) {
        const o = (r) => ring(u, v + w * 0.35, r, 8, r, 0.5), y = D(u); rise(GRANITE, o, [[1.25, pier ? 3.9 : -3], [1.2, 5], [1.05, 5.4], [1.05, y - 0.9]]); rise(TRIM, o, [[1.05, y - 1], [1.35, y - 0.6], [1.35, y - 0.1], [1.05, y + 0.1], [1.05, y + 1.05], [1.3, y + 1.2], [1.3, y + 1.4], [0.6, y + 1.6]]);
        // Three lanterns on a green column
        const c = v + w * 0.35, z = y + 1.55; stack(GREEN, [[ring(u, c, 0.5, 8), z], [ring(u, c, 0.36, 8), z + 0.5], [ring(u, c, 0.17, 8), z + 0.8], [ring(u, c, 0.12, 8), z + 2.9]]); stack(GOLD, [[ring(u, c, 0.22, 8), z + 1.6], [ring(u, c, 0.22, 8), z + 1.75]]); for (const [d, h] of [[-0.8, 2.5], [0.8, 2.5], [0, 3.2]]) { if (d) rod(GREEN, [u, c, z + 2.1], [u + d, c, z + 2.5], 0.09); stack("lamp #f7eccf", [[ring(u + d, c, 0.16, 8), z + h], [ring(u + d, c, 0.3, 8), z + h + 0.65]], false); stack(GREEN, [[ring(u + d, c, 0.34, 8), z + h + 0.65], [ring(u + d, c, 0.12, 8), z + h + 1], [ring(u + d, c, 0.02, 8), z + h + 1.35]]); } if (true) rod(GREEN, [u, c, z + 2.8], [u, c, z + 3.25], 0.1);
      }
    }
    for (const [v, w] of [[W, -1], [E, 1]]) parapet(b, { from: ends[0], to: ends[1], v: v + w * 0.1, w, D, kind: "quatrefoil", color: PALE, trim: GREEN, fill: DARK, high: 1.2, thick: 0.26, step: 0.95, bay: 3.8, gaps: [...PIERS, ends[0] - 1.5, ends[1] + 1.5].map((u) => [u - 1, u + 1]) });
    for (const [p, q] of [[FROM, ends[0]], [ends[1], TO]]) { abutment(b, GRANITE, { from: p, to: q, W, E, D, trim: TRIM }); for (const [v, w] of [[W, -1], [E, 1]]) parapet(b, { from: p, to: q, v: v + w * 0.1, w, D, kind: "wall", color: GRANITE, trim: TRIM, high: 1.25, thick: 0.45, gaps: [[ends[0] - 2.5, ends[0] - 0.5], [ends[1] + 0.5, ends[1] + 2.5]] }); }
    deck(b, { from: FROM, to: TO, D, W, E, kerb: 4.4, under: DARK });
    return [b, { id: "westminster-bridge", name: "Westminster Bridge", building: "r19306462", road: road(b, D, [FROM, TO], 25.4, 0, E - W - 0.9), notes: MEASURED }];
  },
  /** Joseph Cubitt's bridge of 1869: five iron arches in red and white, and piers with stout granite columns that carry small stone balconies. */
  blackfriars() {
    const RED = "paint #b04a50", ROSE = "paint #c98a88", WHITE = "paint #e4dcd0", DARK = "paint #5d5555", GRANITE = "stone #a08478", PORT = "stone #c5bba6", FOOT = "ashlar #7f7867", STONE = "ashlar #aca491", IRON = "metal #7d2f33";
    const D = smooth([[-120, 6.4], [-90, 7.24], [-40, 8.84], [0, 10.14], [50, 11.46], [100, 12.68], [122, 12.86], [150, 12.57], [200, 11.36], [240, 10.43], [280, 9.32], [310, 8.37], [330, 7.9]]), [W, E] = [-16.4, 16.4], b = frame({ from: [51.5088, -0.104425], facing: 88.66, middle: 122, zero: D(122) - 0.2 }), { box, long, rise, stack, rod, flat, sheet } = b;
    const PIERS = [31, 91.2, 153, 213.2], H = 2.7, FROM = -44, TO = 288, ends = [-24, 268], stops = [ends[0], ...PIERS.flatMap((u) => [u - H, u + H]), ends[1]], spans = stops.flatMap((u, i) => (i % 2 ? [] : [[u, stops[i + 1]]]));
    ribs(b, { D, W, E, spans, spring: 4.4, crown: 1.9, count: 10, rib: 0.95, foot: 1.2, color: ROSE, dark: DARK, cornice: RED, cover: 1.05, corner({ p, q, v, w, over, high, step }) {
      // White ironwork with rows of small openings fills the corners.
      sheet(DARK, p, q, v - w * 0.3, w, (u) => min(over(u), high(u)), high, step); for (const [x, y] of pieces(p, q, 0.95)) { const u = (x + y) / 2, room = high(u) - over(u); if (room < 0.2) continue; box(WHITE, x - 0.09, x + 0.09, ...edge(v, w, -0.06, 0.2), over, high, { under: false, top: false }); for (let z = high(u) - 0.9; z > over(u) + 0.1; z -= 0.9) for (const [g, h] of [[x, y], [y, x]]) rod(WHITE, [g, v - w * 0.12, z], [h, v - w * 0.12, z + 0.85], 0.12, 0.16); }
    } });
    band(b, RED, { from: ends[0], to: ends[1], W, E, D, low: 1.1, high: -0.1, out: 0.35 }); for (const [v, w] of [[W, -1], [E, 1]]) long(WHITE, ends[0], ends[1], ...edge(v, w, 0.42, 0.3), (u) => D(u) - 0.14, (u) => D(u) + 0.1, 8);
    const pulpit = (u, foot) => { for (const [v, w] of [[W, -1], [E, 1]]) {
      // One stout polished column on a round base, a carved top, and a balcony over it
      const c = v + w * 1.6, o = (r) => ring(u, c, r, 16), y = D(u); rise(STONE, o, [[2.9, foot], [2.9, 4.4], [2.6, 4.7]]); rise(PORT, o, [[2.35, 4.6], [2.35, 5], [1.95, 5.4]]); rise(GRANITE, o, [[1.75, 5.3], [1.65, y - 2.9]]); rise(PORT, o, [[1.7, y - 3], [1.9, y - 2.8], [1.75, y - 2.6], [2.3, y - 1.6], [2.6, y - 1.4], [2.6, y - 0.9], [2.4, y - 0.8]]); rise(PORT, o, [[2.45, y - 0.9], [2.45, y + 0.15]]);
      for (let k = 0; k < 16; k++) { const a = (k / 16) * 2 * PI, x = [u + 2.25 * cos(a), c + 2.25 * sin(a)]; if ((x[1] - v) * w > 0.1) stack(PORT, [[ring(...x, 0.12, 5), y + 0.1], [ring(...x, 0.2, 5), y + 0.5], [ring(...x, 0.1, 5), y + 1]], false); }
      const half = Array.from({ length: 13 }, (_, k) => { const a = (w > 0 ? 0 : PI) + (k / 12) * PI; return [u + 2.3 * cos(a), c + 2.3 * sin(a)]; }); for (let k = 0; k < 12; k++) b.bar(PORT, [...half[k], y + 1.12], [...half[k + 1], y + 1.12], 0.42, 0.26); for (const s of [-1, 1]) { box(PORT, u + s * 2.3 - 0.35, u + s * 2.3 + 0.35, ...edge(v, w, 1.7, 0.4), y - 0.1, y + 1.4); }
    } };
    for (const u of PIERS) { rise(FOOT, (o) => boat(u, 3, W, E, 5.6, o), [[0.6, -5], [0.4, 2.4], [0, 2.8]]); rise(STONE, (o) => boat(u, 2.8, W, E, 4.6, o), [[0, 2.7], [0, 3.9], [-0.5, 4.3]]); box(STONE, u - H - 0.05, u + H + 0.05, W + 0.05, E - 0.05, 2, D(u) - 0.8); pulpit(u, 2.7); }
    pulpit(ends[0] - 2.8, -3); pulpit(ends[1] + 2.8, -1);
    const gaps = [ends[0] - 2.8, ...PIERS, ends[1] + 2.8].map((u) => [u - 2.6, u + 2.6]);
    for (const [v, w] of [[W, -1], [E, 1]]) {
      // A low arcade of white iron columns under a rose rail
      parapet(b, { from: ends[0], to: ends[1], v: v + w * 0.15, w, D, kind: "balusters", color: WHITE, trim: ROSE, fill: WHITE, high: 1.2, thick: 0.34, step: 0.62, bay: 4.96, gaps });
      for (const [p, q] of spans) for (const f of [0.2, 0.5, 0.8]) { const u = p + (q - p) * f; lamp(b, u, v, D(u) + 1.2, { color: IRON, arms: 2, high: 6, base: 0.15, reach: 0.7 }); }
    }
    for (const [p, q] of [[FROM, ends[0]], [ends[1], TO]]) { abutment(b, STONE, { from: p, to: q, W, E, D, trim: PORT }); for (const [v, w] of [[W, -1], [E, 1]]) parapet(b, { from: p, to: q, v: v + w * 0.15, w, D, kind: "wall", color: PORT, trim: PORT, high: 1.2, thick: 0.45, gaps }); }
    deck(b, { from: FROM, to: TO, D, W, E, kerb: 4.2, under: DARK });
    return [b, { id: "blackfriars-bridge", name: "Blackfriars Bridge", building: "w123464163", road: road(b, D, [FROM, TO], 32, 0, E - W - 0.9), notes: MEASURED }];
  },
  /** The steel bridge of 1921 with Sir Ernest George's stone towers on its piers, green and yellow. */
  southwark() {
    const GREEN = "paint #3f8478", PALE = "paint #5d9f91", YELLOW = "paint #d3b257", DARK = "paint #4c574c", STONE = "ashlar #a89f8c", TRIM = "stone #bbb29e", FOOT = "ashlar #7b7461", IRON = "metal #2f5f55";
    const D = smooth([[-120, 8.6], [-90, 9.69], [-40, 10.8], [0, 11.69], [50, 12.72], [69, 12.98], [90, 12.72], [140, 11.62], [180, 10.64], [220, 9.3], [240, 8.8]]), [W, E] = [-8.7, 8.7], b = frame({ from: [51.508323, -0.094395], facing: 69.95, middle: 69, zero: D(69) - 0.2 }), { box, long, rise, stack, rod, flat, sheet } = b;
    const PIERS = [0, 44.8, 91.9, 136.9], H = 2, FROM = -54, TO = 190, ends = [-36, 173], stops = [ends[0], ...PIERS.flatMap((u) => [u - H, u + H]), ends[1]], spans = stops.flatMap((u, i) => (i % 2 ? [] : [[u, stops[i + 1]]]));
    ribs(b, { D, W, E, spans, spring: 5.1, crown: 1.7, count: 7, rib: 0.7, foot: 1.05, color: GREEN, dark: DARK, cornice: PALE, corner({ p, q, v, w, over, high }) {
      // Yellow posts between the arch and the road
      for (const [x] of pieces(p, q, 1.5).slice(1)) if (high(x) - over(x) > 0.2) { box(YELLOW, x - 0.15, x + 0.15, ...edge(v, w, -0.08, 0.35), over, high, { under: false, top: false }); if (high(x) - over(x) > 1.4) box(YELLOW, x - 0.24, x + 0.24, ...edge(v, w, -0.02, 0.4), (u) => high(u) - 0.35, high, { top: false }); }
    } });
    band(b, GREEN, { from: ends[0], to: ends[1], W, E, D });
    for (const u of PIERS) {
      rise(FOOT, (o) => boat(u, 2.6, W, E, 4.4, o), [[0.6, -5], [0.4, 3], [0, 3.4]]); rise(STONE, (o) => boat(u, 2.4, W, E, 3, o), [[0, 3.3], [0, 4.6], [-0.7, 5.2]]); box(STONE, u - H - 0.05, u + H + 0.05, W + 0.05, E - 0.05, 3, D(u) - 0.7);
      for (const [v, w] of [[W, -1], [E, 1]]) {
        // A tall stone turret with a recess toward the road and a curved top
        const r = (o) => rect(u - 1.55, u + 1.55, ...edge(v, w, 1.5, 0.55), o), y = D(u), z = y + 3; rise(STONE, r, [[0.25, 4.6], [0.1, 6], [0, 6.3], [0, y - 0.6]]); rise(TRIM, r, [[0, y - 0.7], [0.18, y - 0.5], [0.18, y - 0.1], [0, y]]); rise(STONE, r, [[0, y - 0.1], [0, z]]); rise(TRIM, r, [[0, z - 0.1], [0.3, z + 0.1], [0.3, z + 0.4], [0, z + 0.5]]);
        const [v0, v1] = edge(v, w, 1.45, 0.5); for (const s of [-1, 1]) { const x = u + s * 1.5; flat(TRIM, [[x, v0, z + 0.45], [x, v1, z + 0.45], [x, v1 - 0.5, z + 0.85], [x, (v0 + v1) / 2, z + 1.05], [x, v0 + 0.5, z + 0.85]], [s, 0, 0]); } const cap = [[v0, 0.45], [v0 + 0.5, 0.85], [(v0 + v1) / 2, 1.05], [v1 - 0.5, 0.85], [v1, 0.45]]; for (let k = 0; k < 4; k++) flat(TRIM, [[u - 1.5, cap[k][0], z + cap[k][1]], [u + 1.5, cap[k][0], z + cap[k][1]], [u + 1.5, cap[k + 1][0], z + cap[k + 1][1]], [u - 1.5, cap[k + 1][0], z + cap[k + 1][1]]], [0, 0, 1]);
        const inn = v - w * 0.57, out = v + w * 1.52; flat("ashlar #7f7766", [[u - 0.65, inn, y + 0.1], [u + 0.65, inn, y + 0.1], [u + 0.65, inn, y + 2.4], [u - 0.65, inn, y + 2.4]], [0, -w, 0]); for (const k of [7, 7.9, 8.8]) box(TRIM, u - 1.6, u + 1.6, ...edge(v, w, 1.56, 0), k, k + 0.1);
      }
    }
    for (const [v, w] of [[W, -1], [E, 1]]) {
      // Yellow panels in a green frame, with a lamp over each quarter of a span
      parapet(b, { from: ends[0], to: ends[1], v: v + w * 0.08, w, D, kind: "wall", color: YELLOW, trim: GREEN, high: 1.3, thick: 0.24, gaps: PIERS.map((u) => [u - 1.55, u + 1.55]) });
      for (const [p, q] of spans) { for (const [x] of [...pieces(p, q, 1.9), [q]]) box(GREEN, x - 0.12, x + 0.12, ...edge(v, w, 0.16, 0.24), D, (u) => D(u) + 1.2); for (const f of [0.27, 0.73]) { const u = p + (q - p) * f; lamp(b, u, v, D(u) + 1.3, { color: IRON, high: 4.4 }); } }
    }
    for (const [p, q, u] of [[FROM, ends[0], ends[0] - 1.6], [ends[1], TO, ends[1] + 1.6]]) { abutment(b, STONE, { from: p, to: q, W, E, D, trim: TRIM }); for (const [v, w] of [[W, -1], [E, 1]]) { parapet(b, { from: p, to: q, v: v + w * 0.08, w, D, kind: "wall", color: STONE, trim: TRIM, high: 1.3, thick: 0.45, gaps: [[u - 1.5, u + 1.5]] }); const r = (o) => rect(u - 1.5, u + 1.5, ...edge(v, w, 0.9, 0.55), o); rise(STONE, r, [[0, -2], [0, D(u) + 2]]); rise(TRIM, r, [[0.2, D(u) + 1.9], [0.2, D(u) + 2.25], [-0.5, D(u) + 2.6]]); } }
    deck(b, { from: FROM, to: TO, D, W, E, kerb: 2.8, under: DARK });
    return [b, { id: "southwark-bridge", name: "Southwark Bridge", building: "w2700151", road: road(b, D, [FROM, TO], 17, 0, E - W - 0.9), notes: MEASURED }];
  },
};

await drawAll(BRIDGES);
