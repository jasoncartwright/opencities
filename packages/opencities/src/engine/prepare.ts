import type * as THREE from "three";

type Program = THREE.WebGLProgram & { isReady(): boolean };
const asked = new WeakSet<Program>();

/**
 * Lets the graphics chip get ready to draw something, while the page keeps answering. That takes it a while on someone's first visit, and it would freeze the page if it only began with the picture.
 * The first question about each finished program is slow too, up to 60 ms on a phone, and three.js would ask about all of them within one picture. So they are asked here, one at a time.
 */
export async function prepare(renderer: THREE.WebGLRenderer, what: THREE.Object3D, camera: THREE.Camera, scene: THREE.Scene | null, gone: () => boolean) {
  await renderer.compileAsync(what, camera, scene).catch(() => {});
  for (const program of [...(renderer.info.programs ?? [])] as unknown as Program[]) {
    if (gone()) return;
    if (asked.has(program) || !(renderer.info.programs as unknown as Program[]).includes(program) || !program.isReady()) continue;
    asked.add(program);
    const since = performance.now();
    program.getUniforms();
    if (performance.now() - since > 4) await new Promise((r) => setTimeout(r, 0));
  }
}
