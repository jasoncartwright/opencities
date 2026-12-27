// The shore around the Giant's Causeway: its boulder beaches, the rocks that dry at low tide, and the path. Every 80 cm, or 1.6 m in the bays beside it, of Northern Ireland's laser scan of its coast (2021) becomes a corner, in the color of the photo that the same plane took.
// The columns themselves are in giants-causeway.mjs. Run with: node site/scripts/art/causeway-shore.mjs places/gb/causeway-coast, after causeway-ground.mjs. Add an id to draw only one.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { boxOf, inside } from "../../../packages/opencities/src/builder/geo.mjs";
import { CAUSEWAY as HOME, GATE, GRAND, LITTLE, MIDDLE, PORT_GANNY, PORT_NOFFER, SHORE } from "./causeway-patches.mjs";
import { drawGround } from "./coast-ground.mjs";
import { apart } from "./scan-ground.mjs";

const folder = process.argv[2], columns = [GRAND, MIDDLE, LITTLE, GATE], boxes = columns.map(boxOf);
const { center } = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), notes = "Drawn in code by site/scripts/art/causeway-shore.mjs from Northern Ireland's laser scan of its coast, with colors from the photo taken with it.";
const SHORES = [
  { edge: SHORE, at: [150, 60], cell: 0.8, id: "giants-causeway-shore", name: "Giant's Causeway", building: "w177043247" },
  { edge: PORT_NOFFER, at: [240, 200], cell: 1.6, most: 4000, id: "port-noffer", name: "Giant's Causeway", building: "w177043247" },
  { edge: PORT_GANNY, at: [-250, -150], cell: 1.6, most: 4000, id: "port-ganny", name: "Giant's Causeway", building: "w177043247" },
];
for (const shore of SHORES) if (!process.argv[3] || shore.id === process.argv[3]) await drawGround(folder, {
  home: HOME, notes, grass: [1.14, 1.02, 0.86], ...shore,
  /** How far a spot is under the columns, which hide it. Below 0 it is that far beside them. */
  covered: (q) => columns.reduce((m, ring, i) => (q[0] > boxes[i][0] - 2 && q[1] > boxes[i][1] - 2 && q[0] < boxes[i][2] + 2 && q[1] < boxes[i][3] + 2 ? Math.max(m, inside(q, ring) ? apart(q, ring) : -apart(q, ring)) : m), -9),
}, center);
