import * as THREE from "three";
import type { Ground } from "./hills.ts";
import type { Rails } from "./rails.ts";

/** Lift towers stand on the rendered ground. Heights, cable sag, paint and
 * spacing are estimates. Both directions use the same sampled spans. */
export function gondolas(lines: NonNullable<Rails["gondolas"]>, ground: Ground, uNight?: THREE.IUniform<number>) {
  const group = new THREE.Group(), box = new THREE.BoxGeometry(), paint = new THREE.MeshBasicMaterial();
  const part = new THREE.Object3D(), color = new THREE.Color(), wire: number[] = [];
  const towers = new THREE.InstancedMesh(box, paint, lines.reduce((n, l) => n + 2 * l.points.length, 0));
  let fixed = 0, painted = false;
  function block(mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, width: number, height: number, depth: number, yaw: number, tint: number) {
    part.position.set(x, y, z);
    part.scale.set(width, height, depth);
    part.rotation.y = yaw;
    part.updateMatrix();
    mesh.setMatrixAt(i, part.matrix);
    if (!painted) mesh.setColorAt(i, color.setHex(tint));
  }
  const paths: { path: THREE.Vector3[]; distances: number[]; length: number; cars: number; side: number }[] = [];
  let count = 0;
  for (const { points } of lines) {
    if (points.length < 2) continue;
    const stops = points.map(([x, north, station]) => {
      const z = -north, base = ground(x, z);
      return { x, z, base, y: base + (station ? 11 : 24), station };
    });
    // Raise both ends of a span if its low point would cut through a ridge.
    for (let i = 1; i < stops.length; i++) {
      const a = stops[i - 1], b = stops[i], dx = b.x - a.x, dz = b.z - a.z;
      const sag = Math.hypot(dx, dz) * 0.025;
      let lift = 0;
      for (let j = 1; j < 16; j++) {
        const t = j / 16;
        lift = Math.max(lift, ground(a.x + dx * t, a.z + dz * t) + 9 - (a.y + (b.y - a.y) * t - 4 * sag * t * (1 - t)));
      }
      a.y += lift;
      b.y += lift;
    }
    for (const side of [-1, 1]) {
      const path: THREE.Vector3[] = [], distances: number[] = [];
      let length = 0;
      for (let i = 0; i < stops.length; i++) {
        const a = stops[Math.max(0, i - 1)], b = stops[i], c = stops[Math.min(stops.length - 1, i + 1)];
        const yaw = Math.atan2(c.x - a.x, c.z - a.z);
        if (side < 0) {
          if (b.station) {
            block(towers, fixed++, b.x, (b.base + b.y - 4.3) / 2, b.z, 9, b.y - b.base - 4.3, 15, yaw, 0xb8b5a9);
            block(towers, fixed++, b.x, b.y + 0.55, b.z, 10, 1.1, 16, yaw, 0x59636b);
          } else {
            block(towers, fixed++, b.x, (b.base + b.y) / 2, b.z, 1, b.y - b.base, 1, yaw, 0x68757b);
            block(towers, fixed++, b.x, b.y, b.z, 7, 0.65, 1.4, yaw, 0x424e55);
          }
        }
        const end = new THREE.Vector3(b.x + side * 2.6 * Math.cos(yaw), b.y, b.z - side * 2.6 * Math.sin(yaw));
        if (!i) { path.push(end); distances.push(0); continue; }
        const start = path[path.length - 1], span = start.distanceTo(end), steps = Math.max(2, Math.ceil(span / 18));
        for (let j = 1; j <= steps; j++) {
          const t = j / steps, p = start.clone().lerp(end, t), prev = path[path.length - 1];
          p.y -= 0.1 * span * t * (1 - t);
          wire.push(prev.x, prev.y, prev.z, p.x, p.y, p.z);
          length += prev.distanceTo(p);
          distances.push(length);
          path.push(p);
        }
      }
      const cars = Math.max(1, Math.round(length / 85));
      count += cars;
      paths.push({ path, distances, length, cars, side });
    }
  }
  towers.count = fixed;
  const cables = new THREE.BufferGeometry(), dark = new THREE.LineBasicMaterial({ color: 0x303941 }), wires = dark.color.clone(), dusk = new THREE.Color(0.13, 0.15, 0.22);
  cables.setAttribute("position", new THREE.Float32BufferAttribute(wire, 3));
  const cabins = new THREE.InstancedMesh(box, paint, count * 4);
  cabins.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  cabins.frustumCulled = false;
  group.add(towers, new THREE.LineSegments(cables, dark), cabins);
  const p = new THREE.Vector3();
  let previous = -Infinity;
  function move(clock: number) {
    // At 5 m/s a cabin moves at most 20 cm between these updates.
    if (!group.visible || Math.abs(clock - previous) < 0.04) return;
    previous = clock;
    // These colors get no light of their own, so they follow the evening by hand.
    paint.color.set(1, 1, 1).lerp(dusk, uNight?.value ?? 0);
    dark.color.copy(wires).multiply(paint.color);
    let n = 0;
    for (const { path, distances, length, cars, side } of paths) {
      const gap = length / cars, offset = ((side * clock * 5) % gap + gap) % gap;
      let j = 1;
      for (let k = 0; k < cars; k++) {
        const d = k * gap + offset;
        while (j < path.length - 1 && distances[j] < d) j++;
        const a = path[j - 1], b = path[j], yaw = Math.atan2(b.x - a.x, b.z - a.z);
        p.lerpVectors(a, b, (d - distances[j - 1]) / (distances[j] - distances[j - 1]));
        block(cabins, n++, p.x, p.y - 0.75, p.z, 0.13, 1.5, 0.13, yaw, 0x343940);
        block(cabins, n++, p.x, p.y - 1.55, p.z, 2.15, 0.24, 2.45, yaw, 0xe5e4da);
        block(cabins, n++, p.x, p.y - 2.3, p.z, 2, 1.3, 2.3, yaw, 0x294957);
        block(cabins, n++, p.x, p.y - 3.3, p.z, 2.1, 0.75, 2.4, yaw, 0xc44532);
      }
    }
    painted = true;
    cabins.instanceMatrix.needsUpdate = true;
  }
  move(0);
  return { group, move, dispose() { for (const item of [cabins, towers, box, paint, cables, dark]) item.dispose(); } };
}
