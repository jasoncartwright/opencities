import { SITE } from "./brand.ts";
import { github } from "./github.ts";

/** A merged pull request, with what the site shows of it. */
export type Pull = { number: number; title: string; merged_at: string; user: { login: string; type: string } };
/** The list as it was when the site was built, beside the maps. `scripts/merged.mjs` writes it. */
export const SAVED = "merged.json";
type Ask = <T>(path: string, init: RequestInit) => Promise<T>;

const isPull = (p: Partial<Pull> | null): p is Pull => Number.isInteger(p?.number) && typeof p?.title === "string" && typeof p.merged_at === "string" && p.user?.type === "User" && typeof p.user.login === "string";
/** Only a list with something in it, where every line can be read, is good enough to keep. */
export const isGood = (list: unknown): list is Pull[] => Array.isArray(list) && list.length > 0 && list.every(isPull);

/** Every merged pull request, newest first. It fails when GitHub refuses any page, so nobody takes half a list for the whole one. */
export async function readMerged(init: RequestInit, ask: Ask = github): Promise<Pull[]> {
  const all: (Partial<Pull> | null)[] = [];
  for (let page = 1; page <= 50; page++) {
    // The version in the address asks again after each deploy.
    const some = await ask<Partial<Pull>[]>(`pulls?state=closed&per_page=100&page=${page}&v=${process.env.VERCEL_GIT_COMMIT_SHA ?? "local"}`, init);
    all.push(...some);
    if (some.length < 100) break;
  }
  return all.filter(isPull).map(({ number, title, merged_at, user }) => ({ number, title, merged_at, user: { login: user.login, type: user.type } })).sort((a, b) => b.merged_at.localeCompare(a.merged_at));
}

/** The list to save with a new version of the site. opencities.dev asks GitHub, and takes the list of the version that is live when GitHub refuses. Tests, previews and forks take that one first, so they ask GitHub for nothing. Null when neither has a good one. */
export async function listToSave({ own, ask = github, get = fetch, wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms)), say = console.log }: { own: boolean; ask?: Ask; get?: typeof fetch; wait?: (ms: number) => Promise<void>; say?: (words: string) => void }): Promise<Pull[] | null> {
  const fromGitHub = async () => { const list = await readMerged({ cache: "no-store" }, ask); if (!isGood(list)) throw new Error("GitHub sent an empty list"); return list; };
  const fromSite = async () => { const r = await get(`${SITE}/places/${SAVED}`, { cache: "no-store", signal: AbortSignal.timeout(15_000) }), list: unknown = r.ok ? await r.json() : null; if (!isGood(list)) throw new Error(`the live site has no good list (${r.status})`); return list; };
  const ways = own ? [fromGitHub, fromSite, fromGitHub] : [fromSite, fromGitHub];
  for (const [i, way] of ways.entries()) {
    // Asking GitHub again at once only makes a refusal last longer.
    if (i && way === fromGitHub && own) await wait(60_000);
    try { return await way(); } catch (e) { say(`No list of merged pull requests this way: ${(e as Error).message}`); }
  }
  return null;
}
