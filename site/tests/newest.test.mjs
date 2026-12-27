import assert from "node:assert/strict";
import test from "node:test";
import { readJoined } from "../scripts/joined.mjs";
import { newToday } from "../src/lib/newest.ts";

const noon = new Date(2026, 11, 27, 12), at = (day, hour) => new Date(2026, 11, day, hour).toISOString();
const name = (places, now = noon) => newToday(places, now)?.id ?? null;

test("it names the place that went live last today", () => {
  assert.equal(name([{ id: "a", added: "2026-12-27", joined: at(27, 8) }, { id: "b", added: "2026-12-25", joined: at(27, 11) }, { id: "c", added: "2026-12-27" }]), "b");
});
test("a place that waited for days before it went live is new on the day it did", () => {
  assert.equal(name([{ id: "a", added: "2026-12-25", joined: at(27, 1) }]), "a");
  assert.equal(name([{ id: "a", added: "2026-12-27", joined: at(26, 23) }]), null);
});
test("on a day without a new place there is none", () => {
  assert.equal(name([{ id: "a", added: "2026-12-26" }, { id: "b" }]), null);
  assert.equal(name([]), null);
});
test("without the project's history, the day it was added counts", () => {
  assert.equal(name([{ id: "a", added: "2026-12-26" }, { id: "b", added: "2026-12-27" }]), "b");
});
test("the history gives each place the moment it went live, and the oldest commit of a short copy is left out", () => {
  const log = "@2026-12-27T09:51:02-06:00 e32d287a d778b713\n\nplaces/us/provo/place.json\n@2026-12-27T09:51:35-05:00 900973d9\n\nplaces/gb/fareham/place.json\nplaces/kr/seoul/place.json\n@2026-12-27T08:00:00-05:00 \n\nplaces/fr/paris/place.json\n";
  assert.deepEqual(readJoined(log), { "us/provo": "2026-12-27T15:51:02.000Z", "gb/fareham": "2026-12-27T14:51:35.000Z", "kr/seoul": "2026-12-27T14:51:35.000Z" });
});
