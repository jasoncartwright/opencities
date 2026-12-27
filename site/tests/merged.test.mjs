import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, beforeEach, test } from "node:test";
import { build } from "esbuild";
import { isGood, listToSave, readMerged, SAVED } from "../src/lib/merged.ts";

const pull = (number, user = "ada", more = {}) => ({ number, title: `Add tower ${number}`, merged_at: `2026-12-${String(10 + (number % 18)).padStart(2, "0")}T00:00:00Z`, user: { login: user, type: "User" }, ...more });
const refused = async () => { throw new Error("GitHub answered 403"); };
const late = async () => { throw new DOMException("The operation was aborted due to timeout", "TimeoutError"); };
const site = (answer, status = 200) => async () => Response.json(answer, { status });
const quiet = { say: () => {}, wait: async () => {} };

test("the list is read page by page, and one refused page fails it all", async () => {
  const first = Array.from({ length: 100 }, (_, i) => pull(i + 1)), rest = [pull(101), pull(102, "ada", { merged_at: null }), pull(103, "robot", { user: { login: "robot", type: "Bot" } })];
  const all = await readMerged({}, async (path) => (path.includes("&page=1&") ? first : rest));
  assert.equal(all.length, 101);
  assert.ok(isGood(all));
  await assert.rejects(readMerged({}, async (path) => (path.includes("&page=1&") ? first : refused())), /403/);
});

test("a refusal, an error or an empty list is never good", () => {
  for (const bad of [[], null, undefined, { message: "API rate limit exceeded" }, "", [pull(1), {}], [pull(1, "ada", { title: undefined })]]) assert.equal(isGood(bad), false);
  assert.equal(isGood([pull(1)]), true);
});

test("a new version takes the live site's list when GitHub refuses, is late or sends nothing", async () => {
  for (const ask of [refused, late, async () => []]) assert.deepEqual(await listToSave({ own: true, ask, get: site([pull(7)]), ...quiet }), [pull(7)]);
  assert.deepEqual(await listToSave({ own: true, ask: async () => [pull(8)], get: site([pull(7)]), ...quiet }), [pull(8)]);
});

test("without any good list, nothing is saved, and GitHub is asked again only after a wait", async () => {
  const waits = [];
  for (const get of [site([]), site({ error: "not found" }, 404), late]) assert.equal(await listToSave({ own: true, ask: refused, get, say: () => {}, wait: async (ms) => { waits.push(ms); } }), null);
  assert.deepEqual(waits, [60_000, 60_000, 60_000]);
});

test("a test or a fork asks the live site and leaves GitHub alone", async () => {
  let asked = 0;
  assert.deepEqual(await listToSave({ own: false, ask: async () => { asked++; return [pull(8)]; }, get: site([pull(7)]), ...quiet }), [pull(7)]);
  assert.equal(asked, 0);
});

// The real code behind the certificates, in a small folder of its own.
const home = mkdtempSync(join(tmpdir(), "merged-")), data = join(home, "public/places"), before = process.cwd(), real = globalThis.fetch;
mkdirSync(data, { recursive: true });
const write = (file, value) => writeFileSync(join(data, file), JSON.stringify(value));
write("index.json", []); write("credits.json", []); write("works.json", {});
await build({ entryPoints: [join(import.meta.dirname, "../src/lib/contributors.ts")], bundle: true, platform: "node", format: "esm", outfile: join(home, "contributors.mjs"), logLevel: "error" });
const { findCertificate, contributors } = await import(join(home, "contributors.mjs"));
process.chdir(home);
let lists = 0;
/** GitHub, where the list answers with `list` and the files of a pull request always work. */
const github = (list) => { lists = 0; globalThis.fetch = async (url) => { if (/\/files\?/.test(url)) return Response.json([{ filename: "site/a.ts", status: "added" }]); lists++; return list(); }; };
beforeEach(() => { delete process.env.NEXT_PHASE; write(SAVED, [pull(7)]); });
after(() => { globalThis.fetch = real; delete process.env.NEXT_PHASE; process.chdir(before); rmSync(home, { recursive: true, force: true }); });

test("a certificate works while GitHub refuses the list, and doesn't ask for it", async () => {
  for (const list of [() => new Response(null, { status: 403 }), late]) {
    github(list);
    assert.equal((await findCertificate("ada/7")).path, "ada/7");
    assert.equal(lists, 0);
  }
});

test("a certificate that is newer than the saved list comes from GitHub", async () => {
  github(() => Response.json([pull(9), pull(7)]));
  assert.equal((await findCertificate("ada/9")).path, "ada/9");
  assert.equal(await findCertificate("ada/99"), undefined);
  // A refusal must not say that it doesn't exist, because that answer would be kept.
  github(() => new Response(null, { status: 403 }));
  await assert.rejects(findCertificate("ada/9"), /403/);
});

test("a build takes the saved list. Later a refusal fails, so the last good page stays", async () => {
  github(() => new Response(null, { status: 403 }));
  process.env.NEXT_PHASE = "phase-production-build";
  assert.deepEqual((await contributors()).map((c) => c.user), ["ada"]);
  assert.equal(lists, 0);
  delete process.env.NEXT_PHASE;
  await assert.rejects(contributors(), /403/);
});
