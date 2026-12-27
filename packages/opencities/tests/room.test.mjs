import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { cameraAt, ceilingAt, keepIn, onFloor } from "../src/engine/room.ts";

// A square room, 10 m each way, with one column east of its middle.
const room = { outline: [[-5, -5], [5, -5], [5, 5], [-5, 5]], columns: [[2, 0, 1]], ceiling: { wall: 3 } };

test("people stay on the floor, and out of the columns", () => {
  assert.deepEqual(keepIn(room, { x: 0, z: 0 }, 0.35), { x: 0, z: 0 });
  assert.equal(keepIn(room, { x: 4.9, z: 0 }, 0.35).x, 4.65);
  assert.equal(keepIn(room, { x: -7, z: 0 }, 0.35).x, -4.65);
  const at = keepIn(room, { x: 1.2, z: 0 }, 0.35);
  assert.ok(Math.abs(at.x - 0.65) < 1e-9 && at.z === 0);
});

test("the camera stays in the room, and rises when there is no room behind", () => {
  const open = cameraAt(room, { x: 0, y: 1.5, z: 0 }, [0, 0, 1], 2);
  assert.deepEqual(open, { x: 0, y: 1.5, z: 2, slid: false });
  const near = cameraAt(room, { x: -4.5, y: 1.5, z: 0 }, [-1, 0, 0], 4.6);
  assert.ok(near.slid && onFloor(room, near.x, near.z) && near.y === 2.5, JSON.stringify(near));
  assert.equal(cameraAt(room, { x: 0, y: 1.5, z: 0 }, [0, 1, 0], 20).y, 2.5);
  assert.equal(cameraAt(room, { x: 0, y: 1.5, z: 0 }, [0, -1, 0], 20).y, 0.3);
});

test("a wall never stands between the camera and the person", () => {
  // Someone in a niche south of the room, near its side.
  const niched = { outline: [[-5, -5], [-1, -5], [-1, -8], [1, -8], [1, -5], [5, -5], [5, 5], [-5, 5]], ceiling: { wall: 3 } };
  const eye = cameraAt(niched, { x: 0.8, y: 1.5, z: 7 }, [Math.SQRT1_2, 0, -Math.SQRT1_2], 5);
  for (let i = 0; i <= 50; i++) assert.ok(onFloor(niched, 0.8 + ((eye.x - 0.8) * i) / 50, 7 + ((eye.z - 7) * i) / 50), JSON.stringify(eye));
});

test("a dome rises over the middle of a round hall", () => {
  const hall = { ceiling: { wall: 20, dome: 20, niche: 10 } };
  assert.equal(ceilingAt(hall, 0, 0), 40);
  assert.equal(ceilingAt(hall, 25, 0), 10);
});

test("someone can walk from the Pantheon's door to its middle", () => {
  const hall = JSON.parse(readFileSync(new URL("../../../places/it/rome/interiors/r3374342.json", import.meta.url), "utf8"));
  const at = { x: hall.start.at[0], z: -hall.start.at[1] };
  assert.ok(onFloor(hall, at.x, at.z));
  for (let i = 0; i < 200; i++) { at.z += 0.1; keepIn(hall, at, 0.35); }
  assert.ok(Math.abs(at.x) < 0.01 && Math.abs(at.z - 2) < 0.01, `stopped at ${at.x}, ${at.z}`);
});
