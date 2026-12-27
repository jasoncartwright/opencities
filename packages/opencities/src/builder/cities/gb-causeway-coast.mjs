import { CAUSEWAY, COAST, TOWNS, causewayGround, causewayRoofs } from "../causeway.mjs";

// The coast from Portstewart Strand to Carrick-a-Rede, with Coleraine, Portrush and Bushmills. Knocklayd, Fair Head and Rathlin Island stand beyond the map's edge, so the country around it is drawn too.
export default {
  box: CAUSEWAY, ground: causewayGround, whole: true, mountains: true, roofs: causewayRoofs,
  groundSource: { ...TOWNS, used: "Bare ground away from the coast" },
  source: { ...COAST, used: "Bare ground along the coast, heights and shapes of roofs, and the shapes of the cliffs, the Giant's Causeway and other landmarks" },
};
