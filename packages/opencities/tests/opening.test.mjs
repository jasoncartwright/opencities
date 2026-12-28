import assert from "node:assert/strict";
import test from "node:test";
import { bringIn } from "../src/engine/squares.ts";

test("visible blocks finish before small details without holding the first draw", async () => {
  const spots = Array.from({ length: 6 }, (_, i) => ({ key: String(i), box: [0, 600 * i, 80, 600 * i + 80] }));
  const order = [];
  let drawn;
  const firstDraw = new Promise(resolve => { drawn = resolve; });
  const city = bringIn({
    spots, firstDraw, focusFirst: [0, 0], eye: () => ({ x: 0, z: 0, angle: 0, half: 1 }),
    load: async key => ({ key, s: true }),
    steps: spot => [() => order.push(spot.key)],
    small: rows => [() => order.push("detail " + rows.key)],
  });
  await city.opening;
  assert.deepEqual(order, ["0", "1", "2", "3"]);
  assert.equal(city.covered(), false);
  drawn();
  await city.whole;
  assert.equal(order.length, 12);
  assert.deepEqual(order.slice(0, 6), spots.map(s => s.key));
  assert.equal(city.covered(), true);
});

test("a still viewer gets a frame when coverage changes without more geometry", async () => {
  let frames = 0;
  const city = bringIn({
    spots: [], eye: () => ({ x: 0, z: 0, angle: 0, half: 1 }),
    firstDraw: Promise.resolve(), onCovered: () => { frames++; },
  });
  await city.whole;
  assert.equal(frames, 1);
});

test("closing before the first draw settles the stream without revealing it", async () => {
  const city = bringIn({
    spots: [], eye: () => ({ x: 0, z: 0, angle: 0, half: 1 }),
    firstDraw: new Promise(() => {}), onCovered: () => assert.fail("closed"),
  });
  await city.opening;
  city.stop();
  assert.deepEqual(await city.whole, []);
  assert.equal(city.busy(), false);
  assert.equal(city.covered(), false);
});
