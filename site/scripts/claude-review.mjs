// Lets Claude read a pull request, and writes what it found as a check named "claude-review" and as one comment. The rules are in .github/claude-review.md.
//   node site/scripts/claude-review.mjs 663 --look   says which kind it is and what it would send, without asking Claude
//   node site/scripts/claude-review.mjs --new --look  lists the versions that no review has read yet
//   node site/scripts/claude-review.mjs 663          does it, and --new does it for all of those. Only the job in .github/workflows/claude-review.yml runs this
// Claude gets no tools and nothing from a pull request ever runs here, so a trick in a pull request can at most change this one answer.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { must, REPO, run } from "./pull-request.mjs";

/** Which Claude reads which kind, and how hard it thinks. This decides the cost. */
export const MODELS = {
  small: { model: "claude-haiku-5-5", effort: "medium", rules: "Buildings and small changes to one place" },
  city: { model: "claude-haiku-5-5", effort: "medium", rules: "Cities" },
  app: { model: "claude-opus-5-6", effort: "medium", rules: "The whole site" },
};
const CONTEXT = "claude-review", MARK = "<!-- claude-review -->";
/** About 200,000 tokens. What doesn't fit is named, and then a person has to look. */
const MOST = 600_000;

const SMALL = /^places\/[a-z]{2}\/[a-z0-9-]+\/((buildings|bridges|businesses)\/[a-z0-9-]+\.json|postboxes\.json|SOURCES\.md|LESSONS\.md)$/;
const APP = [/^packages\/opencities\/src\/engine\/(?!styles\.ts$)/, /^packages\/opencities\/src\/[^/]+$/, /(^|\/)package(-lock)?\.json$/, /^site\/(?!public\/|scripts\/art\/|scripts\/check-regions\.mjs$|tests\/)/, /^live\//, /^\.github\//, /^(LICENSE|SECURITY\.md|CLAUDE\.md)$/];
/** Made by a command from open map data, or not text. They are far too large to read, and `npm run check` tests them. */
const MADE = /^places\/[^/]+\/[^/]+\/((scene|facts|street|about|road-facts|rails|sights|postboxes|christmas|signs|furniture)\.json|(models|near|interiors)\/.*)$|\.(bin|webp|jpe?g|png|glb|gif|ico|woff2?|pbf)$|(^|\/)package-lock\.json$/;

export const kindOf = (paths) => (paths.some((f) => APP.some((r) => r.test(f))) ? "app" : paths.length && paths.every((f) => SMALL.test(f)) && new Set(paths.map((f) => f.split("/").slice(0, 3).join("/"))).size === 1 ? "small" : "city");
/** The part for everyone and the part for this kind. */
export function rulesFor(kind, page) {
  const parts = Object.fromEntries(page.split(/^## /m).slice(1).map((p) => [p.slice(0, p.indexOf("\n")).trim(), p.slice(p.indexOf("\n")).trim()]));
  if (!parts.Everyone || !parts[MODELS[kind].rules]) throw new Error("A part of .github/claude-review.md is missing");
  return `${parts.Everyone}\n\n## This pull request: ${MODELS[kind].rules}\n\n${parts[MODELS[kind].rules]}`;
}
/** The pull request as text. `unread` lists the files that Claude should have seen and couldn't. */
export function textOf({ title, body, files }) {
  const made = files.filter((f) => MADE.test(f.filename)), unread = [];
  let text = JSON.stringify({ title, description: body ?? "" }), room = MOST - text.length;
  // Code first, so data is what gets left out when it is too much.
  for (const f of [...files].sort((a, b) => a.filename.startsWith("places/") - b.filename.startsWith("places/"))) {
    if (made.includes(f)) continue;
    const part = `\n\n=== ${f.status} ${JSON.stringify(f.filename)}\n${f.patch ?? ""}`;
    if ((f.patch === undefined && f.changes > 0) || part.length > room) { unread.push(f.filename); continue; }
    text += part; room -= part.length;
  }
  if (made.length) text += `\n\n=== Not shown, because a command made them or they aren't text\n${made.map((f) => f.filename).join("\n").slice(0, 20_000)}`;
  if (unread.length) text += `\n\n=== Not shown, because they are too large\n${unread.join("\n").slice(0, 20_000)}`;
  return { text, unread };
}
/** Words from Claude may repeat words from a pull request, so they can't call anyone, link anywhere or hide anything. */
export const plain = (s) => String(s).replace(/<!--|-->/g, "").replace(/[<>]/g, (c) => (c === "<" ? "&lt;" : "&gt;")).replace(/@/g, "@\u200b").replace(/https?:\/\//gi, "").replace(/[[\]!]/g, "\\$&").slice(0, 1200);

const SCHEMA = {
  type: "object", additionalProperties: false, required: ["findings", "summary", "verdict"],
  properties: {
    findings: { type: "array", items: { type: "object", additionalProperties: false, required: ["file", "problem", "change"], properties: { file: { type: "string" }, problem: { type: "string", description: "What is wrong, with the exact words quoted" }, change: { type: "string", description: "What to change" } } } },
    summary: { type: "string", description: "One plain sentence for the contributor" },
    verdict: { type: "string", enum: ["pass", "stop", "unsure"] },
  },
};
/** What GitHub shows. Only a clear pass counts as one: a doubt, or a file that Claude couldn't read, goes to a person. */
export function resultOf(answer, unread) {
  if (answer.verdict === "stop") return { state: "failure", says: "Claude found something to change" };
  if (answer.verdict !== "pass") return { state: "error", says: "Claude isn't sure, so a person decides" };
  if (unread.length) return { state: "error", says: `Claude couldn't read ${unread.length} large files, so a person decides` };
  return { state: "success", says: "Claude found nothing to stop it" };
}

/** Reviews began here. What was pushed earlier is read only when somebody types its number. */
const SINCE = "2026-12-27T23:29:00Z", ROUND = 10;
/** The pull requests whose newest version still needs a review, the longest waiting first. A review that has said "reading" for half an hour was cut off. */
export function waiting(pulls, now = Date.now()) {
  const since = (p) => [p.createdAt, p.commits.nodes[0]?.commit.checkSuites.nodes[0]?.createdAt, p.timelineItems.nodes[0]?.createdAt].filter(Boolean).sort().at(-1);
  return pulls.filter((p) => {
    const seen = p.commits.nodes[0]?.commit.status?.contexts.find((c) => c.context === CONTEXT);
    return !p.isDraft && since(p) >= SINCE && (!seen || (seen.state === "PENDING" && now - Date.parse(seen.createdAt) > 30 * 60_000));
  }).sort((a, b) => since(a).localeCompare(since(b))).map((p) => p.number);
}
async function allOpen() {
  const [owner, name] = REPO.split("/"), pulls = [];
  for (let after = null; ;) {
    const query = `query($after:String){repository(owner:"${owner}",name:"${name}"){pullRequests(first:50,after:$after,states:OPEN){pageInfo{hasNextPage endCursor} nodes{number isDraft createdAt timelineItems(last:1,itemTypes:READY_FOR_REVIEW_EVENT){nodes{... on ReadyForReviewEvent{createdAt}}} commits(last:1){nodes{commit{status{contexts{context state createdAt}} checkSuites(first:1){nodes{createdAt}}}}}}}}}`;
    const { nodes, pageInfo } = JSON.parse(await must("gh", ["api", "graphql", "-f", `query=${query}`, ...(after ? ["-f", `after=${after}`] : [])])).data.repository.pullRequests;
    pulls.push(...nodes);
    if (!pageInfo.hasNextPage) return pulls;
    after = pageInfo.endCursor;
  }
}
async function everyNew(look) {
  const numbers = waiting(await allOpen());
  console.log(numbers.length ? `To read: ${numbers.map((n) => `#${n}`).join(" ")}` : "Every new version has been read");
  if (look) return;
  // One that fails doesn't stop the others.
  for (const n of numbers.slice(0, ROUND)) try { await main(String(n), false); } catch (e) { console.error(`#${n}: ${e.message}`); process.exitCode = 1; }
}

export async function askClaude(kind, rules, text) {
  const { default: Anthropic } = await import(process.env.ANTHROPIC_SDK ? pathToFileURL(process.env.ANTHROPIC_SDK).href : "@anthropic-ai/sdk");
  const { model, effort } = MODELS[kind], haiku = model.includes("haiku");
  const stream = new Anthropic().beta.messages.stream({
    model, max_tokens: 32_000, thinking: { type: "adaptive" }, output_config: { effort, format: { type: "json_schema", schema: SCHEMA } },
    // When a safety filter declines by mistake, another model answers. Haiku doesn't have this.
    ...(haiku ? {} : { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" }),
    system: [{ type: "text", text: rules, cache_control: { type: "ephemeral" } }],
    messages: [{ role: "user", content: `<pull_request>\n${text}\n</pull_request>\n\nReview the pull request above by your rules.` }],
  });
  const reply = await stream.finalMessage();
  console.log(`${reply.model}: ${reply.stop_reason}, ${JSON.stringify(reply.usage)}`);
  if (reply.stop_reason !== "end_turn") throw new Error(`Claude gave no usable answer: ${reply.stop_reason}`);
  return JSON.parse(reply.content.filter((b) => b.type === "text").map((b) => b.text).join(""));
}

async function main(number, look) {
  if (!/^[1-9]\d{0,6}$/.test(number ?? "")) throw new Error("Say which pull request, such as 663");
  const api = async (path, ...more) => JSON.parse(await must("gh", ["api", `repos/${REPO}/${path}`, ...more]));
  const pull = await api(`pulls/${number}`), sha = pull.head.sha;
  if (pull.state !== "open" || pull.draft) return console.log(`#${number} is ${pull.draft ? "a draft" : pull.state}, so there is nothing to review`);
  const files = (await api(`pulls/${number}/files?per_page=100`, "--paginate", "--slurp")).flat();
  const kind = kindOf(files.flatMap((f) => [f.filename, f.previous_filename].filter(Boolean))), rules = rulesFor(kind, readFileSync(join(fileURLToPath(import.meta.url), "../../../.github/claude-review.md"), "utf8")), { text, unread } = textOf({ title: pull.title, body: pull.body, files });
  if (files.length < pull.changed_files) unread.push("more files than GitHub lists");
  if (look) return console.log(JSON.stringify({ number: pull.number, kind, model: MODELS[kind].model, files: files.length, characters: rules.length + text.length, unread }));
  const status = (state, description) => api(`statuses/${sha}`, "-X", "POST", "-f", `state=${state}`, "-f", `context=${CONTEXT}`, "-f", `description=${description.slice(0, 140)}`);
  await status("pending", "Claude is reading it");
  let answer;
  try { answer = await askClaude(kind, rules, text); } catch (e) {
    await status("error", "Claude couldn't review it, so a person decides");
    throw e;
  }
  // Somebody pushed meanwhile: that version gets a review of its own.
  if ((await api(`pulls/${number}`)).head.sha !== sha) { await status("error", "There is a newer version"); return console.log("There is a newer version, so this answer doesn't count"); }
  const { state, says } = resultOf(answer, unread);
  const findings = answer.findings.slice(0, 5).map((f) => `- **${plain(f.file)}:** ${plain(f.problem)} ${plain(f.change)}`);
  const body = [MARK, `**${says}.** ${plain(answer.summary)}`, findings.join("\n"), "_Written by an AI, which can be wrong. If it is, say so here, and a person decides._"].filter(Boolean).join("\n\n");
  const old = (await api(`issues/${number}/comments?per_page=100`, "--paginate", "--slurp")).flat().find((c) => c.user?.login === "github-actions[bot]" && c.body?.startsWith(MARK));
  // No comment when all is well, so nobody gets an email for nothing.
  if (old) await api(`issues/comments/${old.id}`, "-X", "PATCH", "-f", `body=${body}`);
  else if (state !== "success" || findings.length) await api(`issues/${number}/comments`, "-X", "POST", "-f", `body=${body}`);
  await status(state, says);
  console.log(`#${number} ${kind}: ${says}`);
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await (process.argv.includes("--new") ? everyNew(process.argv.includes("--look")) : main(process.argv[2], process.argv.includes("--look")));
