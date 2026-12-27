#!/bin/bash
# Measures one place's loading speed from the shared copy. One run at a time.
#   measure.sh COPY PLACE BRANCH COMMIT        for example: measure.sh ~/opencities-speed gb/bath claude/project-thread-f10xi1 028b738f
# Only the place, London and the maps that touch them are prepared, so it takes seconds instead of minutes.
# TOUR=1 doesn't measure: it leaves the site running for a look in Chrome. End it with stop.sh COPY.
# FULL=1 prepares every place, to compare. PREPARE_ONLY=1 stops before the site starts.
# EXACT=1 measures the commit you name, given in full, even if the branch has moved on. Use it for a before and after.
# COPY is a separate clone with an empty file named .speed-copy in it. Never your own folder, because changes there are thrown away:
#   git clone --filter=blob:none --depth 1 --no-checkout URL COPY && cd COPY && touch .speed-copy && printf '.speed*\n' >> .git/info/exclude
set -euo pipefail
copy=$1 place=$2 branch=$3 want=$4 port=3517
[ -f "$copy/.speed-copy" ] || { echo "Not the shared speed copy: $copy"; exit 2; }
cd "$copy"
if [ -z "${PREPARE_ONLY:-}" ]; then
  if pgrep -fl 'scripts/speed\.mjs' ; then echo "Another speed run is going. Stopped."; exit 3; fi
  if lsof -nP -iTCP:$port -sTCP:LISTEN; then echo "Port $port is taken. Stopped."; exit 3; fi
fi
ref="refs/heads/$branch"; [ -z "${EXACT:-}" ] || ref=$want
git fetch -q --filter=blob:none --depth 1 origin "$ref"
commit=$(git rev-parse FETCH_HEAD)
case $commit in "$want"*) ;; *) echo "NOTE: the branch is now at $commit, not $want. Measuring the newer one." ;; esac

# The place, London, and every map that touches one of them.
git ls-tree -r --name-only "$commit" places/ | grep -E '^places/[^/]+/[^/]+/place\.json$' > .speed-list
cat > .speed-near.mjs <<'JS'
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
const [commit, ...want] = process.argv.slice(2), files = readFileSync(".speed-list", "utf8").trim().split("\n");
const out = execFileSync("git", ["cat-file", "--batch"], { input: files.map((f) => `${commit}:${f}`).join("\n") + "\n", maxBuffer: 1e9 });
let at = 0; const all = files.map((f) => { const end = out.indexOf(10, at), size = +out.subarray(at, end).toString().split(" ")[2], text = out.subarray(end + 1, end + 1 + size).toString(); at = end + size + 2; const { center, reach } = JSON.parse(text); return { id: f.slice(7, -11), center, reach }; });
const touch = (a, b) => { const both = (a.reach + b.reach) / 111320; return Math.abs(a.center[0] - b.center[0]) < both && Math.abs(a.center[1] - b.center[1]) * Math.cos(a.center[0] * Math.PI / 180) < both; };
const mine = want.map((id) => all.find((a) => a.id === id) ?? (() => { throw new Error(`${id} is not on this branch`); })());
console.log(all.filter((a) => mine.some((m) => m === a || touch(a, m) || touch(m, a))).map((a) => a.id).join("\n"));
JS
near=$(node .speed-near.mjs "$commit" "$place" gb/london)
if [ -n "${FULL:-}" ]; then git sparse-checkout disable; else
  { echo '/*'; echo '!/places/*/*/'; for p in $near; do echo "/places/$p/"; done; } | git sparse-checkout set --no-cone --stdin
fi
git checkout -q -f --detach "$commit"
git clean -qfd places
lock=$(git rev-parse "$commit:package-lock.json")
if [ "$(cat .speed-lock 2>/dev/null)" != "$lock" ]; then npm install --no-audit --no-fund; git checkout -q -f; echo "$lock" > .speed-lock; fi
rm -rf site/public/places site/public/viewer site/public/opencities.js
if [ -z "${FULL:-}" ]; then
  # Links and shared decks may name maps that are left out here.
  node -e '
    const fs = require("fs"), here = new Set(process.argv[1].split(/\s+/)), read = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
    const links = Object.fromEntries(Object.entries(read("examples/links.json")).filter(([id]) => id !== "connector/bay-bridge" || (here.has("us/san-francisco") && here.has("us/oakland"))));
    const has = (id) => here.has(id) || id in links;
    fs.writeFileSync("examples/links.json", JSON.stringify(links));
    fs.writeFileSync("examples/shared-decks.json", JSON.stringify(read("examples/shared-decks.json").filter((s) => s.places.every(has))));
  ' "$near"
fi
echo "Preparing: $(echo $near)"
node site/scripts/prepare.mjs
[ -z "${PREPARE_ONLY:-}" ] || exit 0
(cd site && exec ../node_modules/.bin/next dev -p $port) > .speed-site.log 2>&1 & server=$!
echo $server > .speed-pid
stop() { pkill -P $server 2>/dev/null || true; kill $server 2>/dev/null || true; wait $server 2>/dev/null || true; rm -f .speed-pid; }
trap stop EXIT
for i in $(seq 120); do curl -sf -o /dev/null "http://localhost:$port/places/$place/place.json" && break; kill -0 $server || { cat .speed-site.log; exit 4; }; sleep 0.5; done
curl -sf -o /dev/null "http://localhost:$port/opencities.js"
if [ -n "${TOUR:-}" ]; then trap - EXIT; disown $server; echo "Commit $commit is at http://localhost:$port/${place#*/} until you run stop.sh"; exit 0; fi
echo "Commit measured: $commit"
CHANNEL=chrome node site/scripts/speed.mjs "$place" gb/london
