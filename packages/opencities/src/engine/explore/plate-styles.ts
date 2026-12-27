// How each city's street plates look, and where in it. A city is here only when a source says what its plates look like, because every city has its own.

/** What a plate looks like. Lengths are parts of its height, unless they say meters. */
export type Style = {
  /** The name as it is written, one entry for each line. The first may be the kind of street, which is smaller. */
  lines: (name: string) => string[]; small?: boolean;
  /** Its height in meters, with one line and with more. A little larger than the real ones, so it can be read from the middle of the street. */
  tall: [one: number, more: number];
  /** From the outside in: a color, and how far it is from the edge. The last one is behind the letters. */
  colors: [color: string, inset: number][];
  ink: string; font: string; left?: boolean;
  /** On posts at the corners instead of walls, each reaching out over the sidewalk of its own street, with the name on both sides. */
  post?: boolean;
  /** The end of a name that is written small and high, as in "42 St". */
  raised?: RegExp;
  /** Streets with no houses beside them that would carry their name. */
  bare: RegExp;
};
type Ring = [lat: number, lon: number][];

/** One line, or two that are cut where they come out most alike. `at` finds every place for a cut, and a hyphen stays at the end of its line. */
const cut = (words: string, long: number, at = /(?<= )(?!- )|(?<=-)(?! )/g) => {
  if (words.length <= long) return [words];
  const twos = [...words.matchAll(at)].map(({ index }) => [words.slice(0, index).trimEnd(), words.slice(index)]).filter(([a, b]) => a && b), longest = (two: string[]) => Math.max(...two.map((l) => l.length));
  return twos.sort((a, b) => longest(a) - longest(b))[0] ?? [words];
};
const KIND = /^(RUE|BOULEVARD|AVENUE|PLACE|PASSAGE|IMPASSE|QUAI|SQUARE|COUR|COURS|VILLA|ALLÉE|CITÉ|GALERIE|RUELLE|SENTIER|CHEMIN|PORT|PORTE|ROUTE|ROND-POINT|ESPLANADE|HAMEAU|PARVIS)\s+(.+)$/;

/** Blue enamel with a green edge, and the kind of street on its own line: https://www.pariszigzag.fr/insolite/lieux-insolites/plaques-rues-parisiennes/ */
export const PARIS: Style = {
  lines(name) { const all = name.toLocaleUpperCase("fr"), m = KIND.exec(all); return m ? [m[1], ...cut(m[2], 16)] : ["", ...cut(all, 16)]; }, small: true,
  tall: [0.56, 0.56], colors: [["#1d5a3c", 0], ["#f4f4ee", 0.065], ["#17439b", 0.083]], ink: "#ffffff", font: '700 $px "Avenir Next Condensed", "Arial Narrow", "Helvetica Neue", Arial, sans-serif',
  bare: /^(Pont|Passerelle|Souterrain|Tunnel|Voie|Boulevard Périphérique)(\s|$)/,
};
/** Black capitals on white, as in most boroughs. Many add the postal district in red, which the map doesn't tell us: https://www.londontravelwatch.org.uk/wp-content/uploads/2021/02/Where_am_I_-_Street_name_signs_in_London_June_2003.pdf */
export const LONDON: Style = {
  lines: (name) => cut(name.toLocaleUpperCase("en"), 9),
  tall: [0.32, 0.5], colors: [["#b9b9b4", 0], ["#f3f3ef", 0.02]], ink: "#1b1b1b", font: '700 $px "Avenir Next Condensed", "Arial Narrow", "Helvetica Neue", Arial, sans-serif', left: true,
  bare: /\b(Bridge|Tunnel|Underpass|Flyover|Path|Footpath|Subway)$/,
};
/** Dark blue enamel with thin white capitals, on corner houses. A long word goes on without a hyphen: https://onsamsterdam.nl/artikelen/jungle-van-straatnaamborden and https://commons.wikimedia.org/wiki/File:2024_Bellamydwarsstraat,_Asd-naambord.jpg */
export const AMSTERDAM: Style = {
  lines: (name) => cut(name.toLocaleUpperCase("nl"), 12, /(?<= )|(?<=-)|(?<=[A-Z]{4})(?=(STRAAT|GRACHT|PLEIN|KADE|LAAN|WEG|BURGWAL|STEEG|PLANTSOEN|DIJK|MARKT)$)/g),
  tall: [0.32, 0.5], colors: [["#1f2f78", 0]], ink: "#ffffff", font: '500 $px "Gill Sans", "Gill Sans MT", "Avenir Next", "Helvetica Neue", Arial, sans-serif', left: true,
  bare: /(brug|tunnel|Brug|Tunnel|Ringweg[\w-]*)$/,
};

const SHORT: Record<string, string> = { Street: "St", Avenue: "Av", Place: "Pl", Drive: "Dr", Boulevard: "Blvd", Highway: "Hwy", Parkway: "Pkwy", Road: "Rd", Court: "Ct", Lane: "La", Plaza: "Plz", West: "W", East: "E", North: "N", South: "S" };
/** White on green with a white frame, in upper and lower case, with a short ending and no "nd" or "th" after a number: https://forgotten-ny.com/2021/05/street-signs-greenpoint/ and https://forgotten-ny.com/2014/04/the-perversity-of-street-sign-replacement/. There is one for each street at every corner: https://comptroller.nyc.gov/wp-content/uploads/documents/MD19_082F.pdf */
export const NEW_YORK: Style = {
  lines(name) {
    const words = name.replace(/ \(.*\)$/, "").replace(/\b(\d+)(st|nd|rd|th)\b/, "$1").replace(/^Saint /, "St ").split(" "), last = words.length - 1;
    // "West Street" and "North End Avenue" keep their first word, because it is the name.
    return [words.map((w, i) => (i === last && last > 0) || (i === last - 1 && i > 0 && /^(West|East|North|South)$/.test(words[last])) || (i === 0 && /^(West|East|North|South)$/.test(w) && !(words[1] in SHORT) && !/^(End|Side)$/.test(words[1] ?? "End")) ? SHORT[w] ?? w : w).join(" ")];
  },
  tall: [0.36, 0.36], colors: [["#f3f3ef", 0], ["#0b6b47", 0.05]], ink: "#ffffff", font: '600 $px "Highway Gothic", Interstate, Overpass, "Helvetica Neue", Arial, sans-serif', post: true, raised: / (St|Av|Pl|Dr|Blvd|Hwy|Pkwy|Rd|Ct|La|Plz)$/,
  bare: /\b(Bridge|Tunnel|Expressway|Turnpike|Extension|Spur|Walkway|Walk|Greenway|Transverse|Loop|Level|Connector|Ramp|Path|Trail|FDR Drive|Center Drive|West Drive|East Drive)\b/,
};
/** The same in reddish brown, in historic districts: https://forgotten-ny.com/2014/04/the-perversity-of-street-sign-replacement/ */
const HISTORIC: Style = { ...NEW_YORK, colors: [["#f3f3ef", 0], ["#6e3226", 0.05]] };

/** The cities with plates. `other` is where they have another style. `not` is what their maps also show where plates look different, or where we don't know. */
export const PLATED: Record<string, { style: Style; not?: Ring[]; other?: { style: Style; areas: () => Promise<Ring[]> } }> = {
  // Neuilly, Levallois and Clichy, past the city's border.
  "fr/paris": { style: PARIS, not: [[[48.90076, 2.32036], [48.89963, 2.31853], [48.89596, 2.30755], [48.88987, 2.29505], [48.88946, 2.2915], [48.88657, 2.28566], [48.88295, 2.28099], [48.8787, 2.27996], [48.87796, 2.27749], [48.88028, 2.25889], [48.93, 2.25], [48.93, 2.32]]] },
  // Hackney, which has green ones, and Lewisham, which has blue ones. Their borders are from OpenStreetMap, relations 51806 and 184724, simplified.
  "gb/london": { style: LONDON, not: [
    [[51.5647, -0.1045], [51.5608, -0.0986], [51.5602, -0.0916], [51.5541, -0.0904], [51.5518, -0.0796], [51.5481, -0.0767], [51.5461, -0.0767], [51.5466, -0.0838], [51.5373, -0.0866], [51.533, -0.0971], [51.5292, -0.0954], [51.5262, -0.085], [51.5203, -0.0853], [51.5198, -0.0833], [51.5222, -0.0762], [51.5273, -0.0773], [51.5299, -0.0745], [51.5312, -0.0663], [51.5333, -0.0622], [51.5355, -0.0625], [51.5358, -0.0449], [51.5447, -0.0333], [51.5423, -0.029], [51.5433, -0.0166], [51.58, -0.0166], [51.58, -0.1045]],
    [[51.4288, -0.0751], [51.4262, -0.01], [51.4689, -0.0131], [51.4681, -0.0151], [51.4745, -0.0228], [51.4802, -0.0169], [51.4815, -0.0264], [51.4868, -0.0234], [51.4935, -0.0299], [51.4929, -0.0401], [51.49, -0.0425], [51.4879, -0.054], [51.4692, -0.0523], [51.4635, -0.0457], [51.4569, -0.0462], [51.455, -0.0417], [51.4499, -0.0461], [51.4503, -0.0576], [51.448, -0.0616], [51.4412, -0.0651], [51.4376, -0.0634]],
  ] },
  "nl/amsterdam": { style: AMSTERDAM },
  // Not New Jersey, west of the middle of the Hudson. Some corners in Midtown have blue signs, and we found no list of them, so they are green here.
  "us/new-york": { style: NEW_YORK, not: [[[40.6, -74.055], [40.68, -74.05], [40.7, -74.025], [40.72, -74.025], [40.74, -74.017], [40.76, -74.011], [40.79, -73.989], [40.82, -73.968], [40.85, -73.951], [40.85, -74.3], [40.6, -74.3]]], other: { style: HISTORIC, areas: () => import("./plates-new-york.ts").then((m) => m.DISTRICTS) } },
};
