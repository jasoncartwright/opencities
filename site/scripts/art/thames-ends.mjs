// Tidies the streets at the ends of the Thames bridges, after `npm run roads -- places/gb/london`:
//   node site/scripts/art/thames-ends.mjs places/gb/london
// Then run `npm run road-facts` for London again. It can run twice without doing anything twice.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const file = join(process.argv[2], "scene.json"), scene = JSON.parse(readFileSync(file, "utf8"));
const NEAR = 150, PIECE = 4;
const isModel = (_, i) => scene.deckPaths?.[i] === "model";
const ends = scene.decks.filter(isModel).flatMap((d) => [d.slice(1, 3), d.slice(-3, -1)]);

// The low wall beside a raised street comes in pieces of up to 12 m, and each is left out where its middle meets another street. Where streets fan out from a bridge, long pieces reached across a lane. With a point every 4 m the pieces are short enough to stop beside it.
scene.decks = scene.decks.map((deck, i) => {
  if (scene.deckPaths?.[i] || deck[0] < 2) return deck;
  const line = deck.slice(0, 4);
  for (let j = 4; j < deck.length; j += 3) {
    const a = deck.slice(j - 3, j), b = deck.slice(j, j + 3), pieces = Math.ceil((Math.hypot(a[0] - b[0], a[1] - b[1]) - 1.5) / 2 / PIECE);
    for (let k = 1; k < pieces; k++) {
      const [x, y, up] = a.map((v, c) => v + ((b[c] - v) * k) / pieces);
      if (ends.some(([u, v]) => Math.hypot(u - x, v - y) < NEAR * 2)) line.push(Math.round(x), Math.round(y), Math.round(up * 10) / 10);
    }
    line.push(...b);
  }
  return line;
});

// North of Blackfriars Bridge the road splits in two before the junction. The map has nothing between the two sides, so people fell through there. Three strips close it, too narrow for traffic: two south of the street that crosses there, and one north of it, as far as the point where the two sides meet.
for (const strip of [[7.5, 2718, 1307, 28.1, 2714, 1328, 27.3], [7.5, 2734, 1307, 28.1, 2731, 1332, 27.3], [8.5, 2722, 1340, 27.1, 2726, 1347, 27, 2732, 1358, 26.7, 2739, 1376, 26.2, 2743, 1386, 26]]) {
  if (scene.decks.some((d) => String(d) === String(strip))) continue;
  scene.decks.push(strip);
  scene.deckColors?.push("");
}
writeFileSync(file, JSON.stringify(scene));
