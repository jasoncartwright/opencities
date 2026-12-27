/** The inside of a building, as a scene of its own that someone walks in. Loaded only when they go in. */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { loadAvatar } from "./explore/avatar.ts";
import { backOf, EYES, pulled, type Spin, spinFrom, tilted, turned, type View } from "./explore/views.ts";
import type { buildLight } from "./light.ts";
import { cameraAt, keepIn, lightsOf, type RoomFile } from "./room.ts";

/** Indoors people go at their own pace, not at the city's. Meters per second. */
const WALK = 4, RUN = 8, RADIUS = 0.35;

export async function interiorOf(room: RoomFile, url: string, folder: string, avatar: string, renderer: THREE.WebGLRenderer, lights: ReturnType<typeof buildLight>["uniforms"]) {
  const [{ scene: hall }, person] = await Promise.all([new GLTFLoader().loadAsync(url), loadAvatar(folder, avatar, renderer, lights)]);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(65, 1, 0.15, 400), owned: { dispose(): void }[] = [];
  hall.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const old = o.material as THREE.MeshStandardMaterial;
    // The viewer works in screen colors.
    o.material = new THREE.MeshLambertMaterial({ color: old.color.clone().convertLinearToSRGB(), side: THREE.DoubleSide, flatShading: true });
    owned.push(o.geometry, o.material);
    old.dispose();
  });
  // Both the day's lights and the night's are in the scene, and the city's time of day says how much of each shines.
  const times = lightsOf(room), where = ([e, n, up]: [number, number, number], to: THREE.Vector3) => to.set(e, up, -n);
  const sky = new THREE.HemisphereLight(), background = new THREE.Color(), lit: { light: THREE.PointLight | THREE.SpotLight; strength: number; night: boolean }[] = [];
  scene.background = background;
  times.forEach((time, i) => {
    for (const lamp of time.lamps ?? []) {
      const light = new THREE.PointLight(lamp.color, 0, 0, 0);
      where(lamp.at, light.position);
      lit.push({ light, strength: lamp.strength, night: i === 1 });
      scene.add(light);
    }
    for (const spot of time.spots ?? []) {
      const light = new THREE.SpotLight(spot.color, 0, 0, (spot.angle * Math.PI) / 180, 0.15, 0);
      where(spot.from, light.position);
      where(spot.to, light.target.position);
      lit.push({ light, strength: spot.strength, night: i === 1 });
      scene.add(light, light.target);
    }
  });
  const [day, night] = times.map((t) => ({ sky: new THREE.Color(t.sky), floor: new THREE.Color(t.floor), background: new THREE.Color(t.background), fill: t.fill }));
  const shine = () => {
    const k = Math.max(0, Math.min(1, lights.uNight.value));
    sky.color.lerpColors(day.sky, night.sky, k);
    sky.groundColor.lerpColors(day.floor, night.floor, k);
    sky.intensity = day.fill + (night.fill - day.fill) * k;
    background.lerpColors(day.background, night.background, k);
    for (const l of lit) l.light.intensity = l.strength * (l.night ? k : 1 - k);
  };
  shine();
  scene.add(hall, sky, person.group, person.jets);

  const at = new THREE.Vector3(room.start.at[0], 0, -room.start.at[1]), held = new Set<string>(), aim = new THREE.Vector3(), size = new THREE.Vector2();
  let yaw = (-room.start.facing * Math.PI) / 180, turn = yaw + Math.PI, pitch = -0.08, view: View = "behind", sideways = 0, forward = 0, gone = false;
  let spin: Spin = { yaw: 0, pitch: 0, far: 4.6, eyes: false };
  return {
    scene, camera, held, at,
    /** A thumb stick, from -1 to 1 each way. */
    push(x: number, y: number) { sideways = x; forward = y; },
    look(dx: number, dy: number) {
      if (view === "orbit") { spin = turned(spin, dx, dy); return; }
      yaw -= dx * 0.005; pitch = tilted(view, pitch + dy * 0.004);
    },
    zoom(by: number) { if (view === "orbit") { spin = pulled(spin, by); spin.far = Math.min(60, spin.far); } },
    view: () => view,
    setView(next: View) {
      if (next === "orbit" && view !== "orbit") { held.clear(); sideways = forward = 0; spin = spinFrom(view, yaw, pitch, 4.6); }
      else pitch = tilted(next, pitch);
      view = next;
    },
    step(dt: number) {
      if (gone) return;
      shine();
      const still = view === "orbit", ahead = still ? 0 : Number(held.has("up")) - Number(held.has("down")) + forward, side = still ? 0 : Number(held.has("right")) - Number(held.has("left")) + sideways;
      const going = Math.hypot(ahead, side) > 0.15, fast = held.has("fast");
      if (going) {
        const way = Math.atan2(-Math.sin(yaw) * ahead + Math.cos(yaw) * side, -Math.cos(yaw) * ahead - Math.sin(yaw) * side), pace = fast ? RUN : WALK;
        turn += Math.atan2(Math.sin(way - turn), Math.cos(way - turn)) * Math.min(1, dt * 12);
        const n = Math.max(1, Math.ceil((pace * dt) / 0.2));
        for (let i = 0; i < n; i++) { at.x += (Math.sin(way) * pace * dt) / n; at.z += (Math.cos(way) * pace * dt) / n; keepIn(room, at, RADIUS); }
      }
      person.play(going ? "run" : "idle", going ? (fast ? 1.8 : 1.1) : 1, going ? (fast ? 0.16 : -0.1) : 0);
      person.group.position.copy(at);
      person.group.rotation.set(0, turn, 0);
      person.step(dt);

      renderer.getSize(size);
      camera.aspect = size.x / Math.max(1, size.y);
      // A tall screen needs a wider look to show the room.
      camera.fov = camera.aspect < 1 ? 80 : 65;
      camera.updateProjectionMatrix();
      if (view === "first" || (still && spin.eyes)) {
        person.group.visible = false;
        camera.position.set(at.x, EYES.standing, at.z);
        const [x, y, z] = still ? backOf(spin.yaw, spin.pitch) : backOf(yaw, pitch);
        camera.lookAt(at.x - x, EYES.standing - y, at.z - z);
        return;
      }
      aim.set(at.x, 1.5, at.z);
      const way = still ? backOf(spin.yaw, spin.pitch) : backOf(yaw, pitch), eye = cameraAt(room, aim, way, still ? spin.far : 4.6);
      person.group.visible = Math.hypot(eye.x - aim.x, eye.y - aim.y, eye.z - aim.z) > 1.2;
      camera.position.set(eye.x, eye.y, eye.z);
      // Moved by a wall, it turns to keep the person in view.
      if (eye.slid) camera.lookAt(aim);
      else camera.lookAt(aim.x - way[0], aim.y - way[1], aim.z - way[2]);
    },
    leave() { if (gone) return; gone = true; person.dispose(); owned.forEach((o) => o.dispose()); for (const l of lit) l.light.dispose(); },
  };
}
export type Interior = Awaited<ReturnType<typeof interiorOf>>;
