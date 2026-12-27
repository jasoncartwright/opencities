/*! sheetmetalsigns, MIT, (c) 2026 andyszy: https://github.com/william-wei-zhu/opencities/blob/main/packages/opencities/src/engine/explore/signs/LICENSE */
import * as THREE from "three";
import { type Solid } from "../pick.ts";
import type { World } from "./collide.ts";
import type { Roads } from "./roads.ts";
import { signFragment, signVertex } from "./shops.ts";
import { draw, fontsFor, measure, type Sign, type StyleId } from "./signs/index.js";
import type { Post, thingsOf } from "./things.ts";

type Corner = [lat: number, lon: number, a: number, bearingA: number, b: number, bearingB: number, generic?: 1];
export type SignFile = { style: StyleId; green?: true; names: [name: string, name2?: string][]; corners: Corner[] };
type Plate = { x: number; y: number; z: number; nx: number; nz: number; wide: number; tall: number; index: number; style: StyleId };
type Mount = { plates: Plate[]; post: Post & { y: number; side: number } };
type Paths = { net: Roads; walks: number };
type Street = { index: number; style: StyleId; dx: number; dz: number; wide: number; tall: number };
type Things = ReturnType<typeof thingsOf>;
const SEEN = 110, CELL = 60, W = 384, H = 96, COLS = 4, RADIUS = 0.036;
const sided = (style: StyleId) => style === "korea" || style === "tokyo" || style === "hong-kong" || style === "los-angeles";
const nameOf = ({ names, green }: SignFile, i: number): Sign => ({ name: names[i][0], name2: names[i][1], green });
const street = (file: SignFile, style: StyleId, index: number, bearing: number): Street => {
  const angle = bearing * Math.PI / 180, { width, height } = measure(style, nameOf(file, index));
  return { index, style, dx: Math.sin(angle), dz: -Math.cos(angle), wide: width, tall: height };
};

/** The two outside curbs, including both halves of a divided street. */
function curbs(roads: Roads, x: number, z: number, { dx, dz }: Street, paths?: Paths) {
  let low = Infinity, high = -Infinity;
  const include = (net: Roads, end = Infinity) => {
    for (const p of net.near(x, z, 14)) {
      if (p.road >= end || Math.abs(p.dx * dz - p.dz * dx) > 0.35 || net.away(p, x, z) > 14) continue;
      const along = Math.max(0, Math.min(p.long, (x - p.ax) * p.dx + (z - p.az) * p.dz));
      const side = (p.az + along * p.dz - z) * dx - (p.ax + along * p.dx - x) * dz;
      low = Math.min(low, side - p.width / 2);
      high = Math.max(high, side + p.width / 2);
    }
  };
  include(roads);
  // Walking streets have curbs too. A cycle lane is not another street.
  if (paths) include(paths.net, paths.walks);
  return [low, high];
}

/** Two bits choose the curb of each street. Flipping both gives the opposite corner. */
function* sidewalks(roads: Roads, px: number, pz: number, a: Street, b: Street, paths?: Paths) {
  const det = a.dx * b.dz - a.dz * b.dx;
  if (Math.abs(det) < 0.2) return;
  const first = curbs(roads, px, pz, a, paths), second = curbs(roads, px, pz, b, paths);
  if (!Number.isFinite(first[0]) || !Number.isFinite(second[0])) return;
  for (const gap of paths ? [0.95, 1.65, 2.4, 3.4] : [0.95, 1.65, 2.4]) for (const side of [0, 3, 1, 2]) {
    const u = side & 1 ? first[1] + gap : first[0] - gap, v = side & 2 ? second[1] + gap : second[0] - gap;
    const x = px + (b.dx * u - a.dx * v) / det, z = pz + (b.dz * u - a.dz * v) / det;
    if (Math.hypot(x - px, z - pz) <= 30) yield { x, z, side };
  }
}

function standing(world: World, roads: Roads, px: number, pz: number, a: Street, b: Street, clear: Things["clear"], paths?: Paths, keep?: Mount): Mount[] {
  const found: Mount[] = [], tall = 2.9 + a.tall + b.tall + 0.1;
  if (keep) found[keep.post.side] = keep;
  for (const { x, z, side } of sidewalks(roads, px, pz, a, b, paths)) {
    if (found[side] || (keep && side !== 3 - keep.post.side) || !clear(x, z)) continue;
    const edge = roads.edge(x, z), path = paths?.net.edge(x, z) ?? Infinity, y = world.ground(x, z);
    if (edge < 0.5 || path < 0.3 || Math.min(edge, path) > 3.5 || world.bridge(x, Infinity, z) > y || world.push({ x, y, z }, 0.15, tall)) continue;
    const plates: Plate[] = [];
    let bottom = y + 2.9;
    for (const { index, style, dx, dz, wide, tall } of [a, b]) {
      // Leave the letters clear of the pole. Prefer the end away from the crossing.
      const away = (x - px) * dx + (z - pz) * dz < 0 ? -1 : 1;
      for (const way of [away, -away]) {
        const along = way * (wide / 2 + 0.03), cx = x + dx * along, cz = z + dz * along;
        if (world.push({ x: cx, y: bottom, z: cz }, wide / 2 + 0.04, tall) || world.bridge(cx, Infinity, cz) > y) continue;
        plates.push({ index, style, x: cx, y: bottom + tall / 2, z: cz, nx: -dz * way, nz: dx * way, wide, tall });
        break;
      }
      bottom += tall + 0.055;
    }
    if (plates.length !== 2) continue;
    const mount = { plates, post: { x, y, z, r: RADIUS, tall, side } };
    if (found[3 - side]) return [found[3 - side], mount];
    found[side] = mount;
  }
  const single = found.find(Boolean);
  return single ? [single] : [];
}

export function mountSigns(file: SignFile, corner: Corner, [x, z]: readonly [number, number], world: World, roads: Roads, clear: Things["clear"], paths?: Paths, keep?: Mount): Mount[] {
  const style = corner[6] ? "generic" : file.style;
  const a = street(file, style, corner[2], corner[3]), b = street(file, style, corner[4], corner[5]);
  return standing(world, roads, x, z, a, b, clear, paths, keep);
}

/** Left to right as seen from this side. Turn the sheet over, not the lettering. */
export function faceOf(s: Plate, side: number) {
  const nx = s.nx * side, nz = s.nz * side, x = s.x + nx * 0.008, z = s.z + nz * 0.008;
  return { ax: x - nz * s.wide / 2, az: z + nx * s.wide / 2, bx: x + nz * s.wide / 2, bz: z - nx * s.wide / 2, nx, nz };
}

/** One sheet of enamel and one mesh, including the galvanized posts. */
export function streetSigns(scene: THREE.Scene, world: World, roads: Roads, things: Things, file: SignFile, spot: (at: [number, number]) => readonly [number, number], uniforms: Record<string, THREE.IUniform>, small: boolean, base: string, paths?: Paths) {
  const slots = small ? 32 : 64, rows = slots / COLS, quads = slots * 24;
  const sheet = new THREE.DataTexture(new Uint8Array(COLS * W * rows * H * 4), COLS * W, rows * H);
  Object.assign(sheet, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 8, needsUpdate: true });
  const strip = Object.assign(document.createElement("canvas"), { width: W, height: H }), pen = strip.getContext("2d")!, page = new THREE.CanvasTexture(strip);
  page.flipY = false;
  const at = new Float32Array(quads * 12), uv = new Float32Array(quads * 8), out = new Float32Array(quads * 12), g = new THREE.BufferGeometry(), indices = [];
  for (let i = 0; i < quads * 4; i += 4) indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
  g.setIndex(indices); g.setDrawRange(0, 0);
  for (const [name, a, n] of [["position", at, 3], ["aAt", uv, 2], ["aOut", out, 3]] as const) g.setAttribute(name, new THREE.BufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage));
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ defines: { STREET_NAMES: 1 }, vertexShader: signVertex, fragmentShader: signFragment(SEEN, 0.35), uniforms: { ...uniforms, uSheet: { value: sheet } } }));
  mesh.frustumCulled = false; mesh.renderOrder = 12;
  scene.add(mesh);

  type Picture = { sign: Sign; plate: Plate; slot: number; loading: boolean; ready: boolean; painted: boolean };
  const fonts = new Map<string, FontFace>(), pictures = new Map<number, Picture>();
  // Each name can have local and plain lettering. Only pointed or slanted signs need a second picture.
  const key = (p: Plate, side: number) => 4 * p.index + (p.style === "generic" ? 2 : 0) + Number(sided(p.style) && side < 0);
  const prepare = async (picture: Picture) => {
    await Promise.all(fontsFor(picture.plate.style, picture.sign).map(({ family, weight, file }) => {
      let font = fonts.get(file);
      if (!font) {
        font = new FontFace(family, `url("${new URL(file, new URL(base, location.href))}")`, { weight: String(weight) });
        fonts.set(file, font);
        document.fonts.add(font);
      }
      return font.load();
    }));
    picture.ready = true;
  };
  const paint = (renderer: THREE.WebGLRenderer, { sign, slot, plate }: Picture) => {
    const width = H * plate.wide / plate.tall;
    pen.setTransform(1, 0, 0, 1, 0, 0); pen.clearRect(0, 0, W, H);
    pen.scale(W / width, 1);
    draw(pen, plate.style, sign, { width, height: H });
    page.needsUpdate = true;
    renderer.initTexture(sheet);
    renderer.copyTextureToTexture(page, sheet, null, new THREE.Vector2((slot % COLS) * W, Math.floor(slot / COLS) * H));
  };
  let count = 0;
  const quad = (ax: number, az: number, bx: number, bz: number, low: number, high: number, nx: number, nz: number, slot = -1) => {
    const k = count++, u = (slot % COLS) / COLS, v = Math.floor(slot / COLS) / rows, right = slot < 0 ? u : u + 1 / COLS, bottom = v + 1 / rows;
    at.set([ax, low, az, bx, low, bz, bx, high, bz, ax, high, az], 12 * k);
    uv.set([u, bottom, right, bottom, right, v, u, v], 8 * k);
    for (let i = 12 * k; i < 12 * k + 12; i += 3) { out[i] = nx; out[i + 2] = nz; }
  };
  const faces = [1, -1];
  let mounted = new Map<Corner, Mount[]>();
  const pole = ({ x, y, z, r, tall }: Post & { y: number }) => {
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, b = (i + 1) * Math.PI / 4, mid = (a + b) / 2;
      quad(x + r * Math.sin(a), z + r * Math.cos(a), x + r * Math.sin(b), z + r * Math.cos(b), y - 0.15, y + tall, Math.sin(mid), Math.cos(mid));
    }
  };
  const build = () => {
    count = 0;
    const posts: Post[] = [];
    for (const group of mounted.values()) for (const m of group) {
      if (m.plates.some((p) => faces.some((s) => !pictures.get(key(p, s))?.painted))) continue;
      for (const p of m.plates) for (const side of faces) {
        const { ax, az, bx, bz, nx, nz } = faceOf(p, side);
        quad(ax, az, bx, bz, p.y - p.tall / 2, p.y + p.tall / 2, nx, nz, pictures.get(key(p, side))!.slot);
      }
      posts.push(m.post); pole(m.post);
    }
    things.stand(posts, true);
    g.setDrawRange(0, count * 6);
    for (const a of Object.values(g.attributes)) a.needsUpdate = true;
  };

  const cells = new Map<string, Corner[]>(), cell = (x: number) => Math.floor(x / CELL);
  const point = (c: Corner) => spot([c[0], c[1]]);
  let indexed = 0, lastX = Infinity, lastZ = 0, revision = -1, lastWalls: Solid[] | undefined;
  let todo: Corner[] = [], next = new Map<Corner, Mount[]>(), usedQuads = 0;
  const wanted = new Map<number, Plate>();
  const clear = (x: number, z: number) => {
    if (!things.clear(x, z)) return false;
    for (const group of next.values()) for (const { post } of group) {
      if (Math.hypot(x - post.x, z - post.z) < 1.2) return false;
    }
    return true;
  };
  return {
    follow(renderer: THREE.WebGLRenderer, x: number, z: number, walls: Solid[]) {
      // Leave time in the two milliseconds to finish the last corner and update the mesh.
      const until = performance.now() + 2, startBy = until - 0.75;
      while (indexed < file.corners.length) {
        const c = file.corners[indexed++], [a, b] = point(c), k = `${cell(a)},${cell(b)}`, list = cells.get(k);
        if (list) list.push(c); else cells.set(k, [c]);
        if (indexed % 64 === 0 && performance.now() >= startBy) return;
      }
      if (performance.now() >= startBy) return;
      const wallsChanged = walls !== lastWalls;
      const changed = wallsChanged || things.revision !== revision;
      const moved = Math.hypot(x - lastX, z - lastZ);
      if (moved > SEEN || (mounted === next && (changed || moved > 12))) {
        lastX = x; lastZ = z; lastWalls = walls; revision = things.revision;
        const near: [number, Corner][] = [];
        const reach = Math.ceil((SEEN + 40) / CELL);
        for (let i = cell(x) - reach; i <= cell(x) + reach; i++) for (let j = cell(z) - reach; j <= cell(z) + reach; j++) for (const c of cells.get(`${i},${j}`) ?? []) {
          const [a, b] = point(c), d = Math.hypot(a - x, b - z);
          if (d < SEEN + 40) near.push([d, c]);
        }
        todo = near.sort(([a], [b]) => b - a).map(([, c]) => c);
        next = new Map(); wanted.clear(); usedQuads = 0;
        if (changed) for (const [c, group] of mounted) {
          // Lamps are listed anew every 70 m. Keep each post unless its own spot is taken.
          const still = group.filter(({ post, plates }) => things.clear(post.x, post.z) && (!wallsChanged ||
            (!world.push({ ...post }, 0.15, post.tall) && plates.every((p) => !world.push({ x: p.x, y: p.y - p.tall / 2, z: p.z }, p.wide / 2 + 0.04, p.tall)))));
          if (still.length) mounted.set(c, still); else mounted.delete(c);
        }
      }
      // Keep the old sheet visible while finding room for the nearest crossings.
      while (todo.length && usedQuads < quads) {
        if (performance.now() >= startBy) return;
        const c = todo.pop()!;
        let group = mounted.get(c);
        if (group?.some(({ post }) => !clear(post.x, post.z))) group = undefined;
        if (!group || group.length === 1) {
          group = mountSigns(file, c, point(c), world, roads, clear, paths, group?.[0]);
        }
        if (!group.length) continue;
        const extra = new Map<number, Plate>();
        let cost = 0;
        for (const m of group) {
          cost += m.plates.length * faces.length + 8;
          for (const p of m.plates) for (const side of faces) {
            const k = key(p, side);
            if (!wanted.has(k)) extra.set(k, p);
          }
        }
        if (wanted.size + extra.size > slots || usedQuads + cost > quads) continue;
        for (const [k, p] of extra) wanted.set(k, p);
        usedQuads += cost;
        next.set(c, group);
      }
      let dirty = mounted !== next;
      if (dirty) {
        if (performance.now() >= startBy) return;
        mounted = next;
        const used = new Set<number>();
        for (const [k, picture] of pictures) if (wanted.has(k)) used.add(picture.slot); else pictures.delete(k);
        let slot = 0;
        for (const [k, plate] of wanted) if (!pictures.has(k)) {
          while (used.has(slot)) slot++;
          const sign = nameOf(file, plate.index);
          if (sided(plate.style)) sign.outer = k % 2 ? "left" : "right";
          const picture = { sign, plate, slot: slot++, loading: false, ready: false, painted: false };
          pictures.set(k, picture);
        }
      }
      let left = 2;
      for (const k of wanted.keys()) {
        const picture = pictures.get(k)!;
        if (picture.painted || (picture.loading && !picture.ready)) continue;
        if (performance.now() >= startBy) break;
        if (!picture.loading) {
          picture.loading = true;
          void prepare(picture).catch((e) => console.warn("Street sign font:", e));
          continue;
        }
        paint(renderer, picture); picture.painted = dirty = true;
        if (!--left) break;
      }
      if (dirty) build();
    },
    dispose() {
      things.stand([], true);
      for (const font of fonts.values()) document.fonts.delete(font);
      mesh.removeFromParent(); g.dispose(); mesh.material.dispose(); sheet.dispose(); page.dispose();
    },
  };
}
