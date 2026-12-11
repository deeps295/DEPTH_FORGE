import * as THREE from "three";
import type { SampleMaterialMode } from "../RealisticSamples";
import { getCatalogPalette, normalizeModelGroup } from "./builderUtils";
import { buildFurnitureOrHousehold } from "./furnitureHouseholdBuilders";
import { buildElectronicsOrMechanical } from "./electronicsMechanicalBuilders";
import { buildFashionOrVehicle } from "./fashionVehiclesBuilders";
import { buildSculptureOrOther } from "./sculptureOthersBuilders";

/**
 * Constructs and normalizes a realistic procedural 3D model for any gallery shape ID.
 * Falls back cleanly to a machined steel/copper mechanical assembly if an unknown key is given.
 */
export function buildCatalogModel(
  shape: string,
  mode: SampleMaterialMode = "studio",
  wireframe = false
): THREE.Group {
  const raw = new THREE.Group();
  const palette = getCatalogPalette(mode, wireframe);

  const built =
    buildFurnitureOrHousehold(shape, raw, palette) ||
    buildElectronicsOrMechanical(shape, raw, palette) ||
    buildFashionOrVehicle(shape, raw, palette) ||
    buildSculptureOrOther(shape, raw, palette);

  if (!built) {
    buildElectronicsOrMechanical("prototype", raw, palette);
  }

  return normalizeModelGroup(raw);
}
