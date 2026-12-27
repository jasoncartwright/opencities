// Where models of the ground itself stand on the Causeway Coast. causeway-ground.mjs keeps the map's own ground hidden under them, and each model's script draws what is inside.
/** The middle of the Giant's Causeway. */
export const CAUSEWAY = [55.241, -6.5118];
/** Where people start to walk: the flat path beside the columns. `walk` in place.json is the same spot. The map puts them on its own ground first, so that comes up to just under the model there. */
export const START = [55.24006, -6.51107];
/** Where the columns are, in meters east and north of HOME, traced from the survey's own photo and scan. */
export const GRAND = [[-15, 96], [-9, 87], [-9, 73], [0, 66], [14, 55], [19, 40], [21, 21], [28, 14], [36, 1], [34, -13], [38, -17], [44, -28], [49, -41], [52, -54], [57, -66], [61, -79], [66, -96], [66, -108], [58, -109], [57, -96], [50, -82], [40, -79], [32, -70], [22, -66], [13, -55], [6, -42], [-6, -29], [-15, -21], [-21, -9], [-30, 6], [-32, 14], [-27, 29], [-23, 42], [-23, 61], [-23, 76], [-22, 90]];
export const MIDDLE = [[-33, -48], [-20, -50], [-8, -54], [4, -62], [16, -68], [28, -72], [38, -82], [47, -86], [42, -92], [34, -100], [20, -103], [4, -104], [-8, -108], [-14, -100], [-14, -88], [-10, -80], [-22, -76], [-32, -66]];
export const LITTLE = [[-50, -82], [-38, -80], [-26, -84], [-16, -88], [-14, -102], [-18, -112], [-16, -124], [-20, -140], [-30, -142], [-38, -130], [-46, -118], [-50, -100]];
export const GATE = [[58, -112], [66, -113], [78, -112], [90, -110], [96, -118], [97, -130], [92, -134], [84, -133], [76, -134], [68, -130], [60, -124]];

/** The shore around it: boulders, the foreshore and the path. */
export const SHORE = [[-88, -186], [-92, -120], [-92, -60], [-62, -30], [-42, 16], [-34, 104], [-4, 110], [46, 24], [110, 0], [190, -14], [246, -40], [286, -84], [300, -128], [282, -152], [236, -146], [196, -150], [150, -142], [118, -140], [104, -146], [70, -146], [50, -138], [34, -142], [10, -156], [-10, -176], [-40, -190]];

/** The shores of the bays on both sides. They reach a little over the first one, because each model's edge dives into the ground. */
export const PORT_NOFFER = [[272, -60], [286, -128], [340, -128], [378, -92], [402, -22], [420, 60], [424, 140], [420, 220], [424, 300], [422, 350], [400, 392], [384, 436], [366, 440], [358, 380], [352, 312], [300, 296], [312, 226], [340, 170], [348, 110], [312, 50], [262, 28], [250, -20]];
export const PORT_GANNY = [[-78, -110], [-76, -176], [-40, -178], [-12, -162], [2, -176], [-8, -226], [-26, -268], [-62, -300], [-130, -318], [-240, -322], [-318, -318], [-342, -290], [-346, -250], [-340, -214], [-240, -206], [-180, -152], [-120, -140]];

/** Dunluce Castle, and the rock it stands on, with the gap that cuts it off from the land and the bay beside it. */
export const DUNLUCE = [55.2106, -6.5791];
export const DUNLUCE_ROCK = [[-82, 62], [-62, 40], [-44, 27], [-30, 41], [-26.5, 36], [-19, 36], [-12, 26], [14, 34], [46, 40], [62, 56], [78, 80], [92, 100], [112, 106], [122, 120], [120, 150], [118, 188], [112, 214], [92, 228], [54, 238], [28, 224], [22, 178], [12, 208], [-10, 210], [-20, 184], [-30, 188], [-56, 188], [-70, 178], [-68, 142], [-80, 118], [-74, 92]];

/** Carrick-a-Rede: the whole island, and the cliff on the land that the rope bridge starts from. */
export const CARRICK = [55.2394, -6.3322];
export const CARRICK_ROCK = [[-78, -16], [-78, 14], [-46, 34], [-36, 62], [-14, 84], [0, 130], [4, 174], [50, 176], [104, 162], [138, 112], [134, 70], [60, 48], [34, 40], [30, 20], [24, -12], [-4, -12], [-12, -30], [-24, -34], [-36, -20], [-50, -8]];

/** Each outline is in meters east and north of its `home`, which is [latitude, longitude]. */
export const PATCHES = [SHORE, PORT_NOFFER, PORT_GANNY].map((edge) => ({ home: CAUSEWAY, edge })).concat({ home: DUNLUCE, edge: DUNLUCE_ROCK }, { home: CARRICK, edge: CARRICK_ROCK });
