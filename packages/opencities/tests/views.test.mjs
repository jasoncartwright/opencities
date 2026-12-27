import assert from "node:assert/strict";
import test from "node:test";
import { backOf, nextView, ORBIT, PITCH, tilted, zoomed } from "../src/engine/explore/views.ts";

test("one button goes round the three views", () => {
  assert.equal(nextView("behind"), "first");
  assert.equal(nextView("first"), "orbit");
  assert.equal(nextView("orbit"), "behind");
});

test("through their own eyes they look up higher than from behind", () => {
  assert.equal(tilted("first", -5), PITCH.first[0]);
  assert.ok(PITCH.first[0] < PITCH.behind[0]);
  assert.equal(tilted("behind", 0.3), 0.3);
});

test("the circling camera comes no nearer and goes no farther than its limits", () => {
  assert.equal(zoomed(4, 0.01), ORBIT.near);
  assert.equal(zoomed(4, 1000), ORBIT.far);
  assert.equal(zoomed(4, 2), 8);
});

test("the camera is south of someone who looks north, and above them when they look down", () => {
  const [x, y, z] = backOf(0, 0.5);
  assert.ok(Math.abs(x) < 1e-9 && y > 0 && z > 0);
  assert.ok(Math.abs(Math.hypot(x, y, z) - 1) < 1e-9);
});
