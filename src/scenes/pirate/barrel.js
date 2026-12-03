import {
  generateCylinder,
  generateCylinderObject,
  SceneObject,
} from "PotatoEngine/src/objects";
import { rgb } from "PotatoEngine/src/util/color";
import {
  PIRATE_MATERIAL_FLAT,
  PIRATE_MATERIAL_METAL,
  PIRATE_MATERIAL_SHINY,
  PIRATE_MATERIAL_WOOD,
} from "./setup/materials";
import { colorsPirate } from "./setup/colors";

/**
 * Generate a simple floating barrel
 * @param {string} label
 * @returns {SceneObject}
 */
export function makeBarrel(label) {
  const barrelPrim = generateCylinder(8, 0.75, 2, {
    bulge: 0.25,
    segments_h: 8,
    prism: true,
  });
  barrelPrim.generateColors(rgb(255, 255, 255));

  // TODO: may not want to make the barrel float
  const barrel = barrelPrim.toSceneObject(label);

  barrel.materialLabel = PIRATE_MATERIAL_WOOD;
  barrel.materialLabelSecondary = PIRATE_MATERIAL_FLAT;
  barrel.label = label;

  barrel.position = [
    Math.random() * 60 - 40,
    Math.random() * -20,
    (Math.random() - 0.5) * 60,
  ];
  barrel.rotation = [
    Math.random() * 2 * Math.PI,
    Math.random() * 2 * Math.PI,
    Math.random() * 2 * Math.PI,
  ];

  const strap = generateCylinderObject(
    label + "_strap1",
    colorsPirate.steel,
    32,
    0.9,
    0.2,
  );
  strap.materialLabel = PIRATE_MATERIAL_METAL;
  strap.materialLabelSecondary = PIRATE_MATERIAL_SHINY;
  strap.position[2] = 0.7;

  const strap2 = generateCylinderObject(
    label + "_strap2",
    colorsPirate.steel,
    32,
    0.9,
    0.2,
  );
  strap2.materialLabel = PIRATE_MATERIAL_METAL;
  strap2.materialLabelSecondary = PIRATE_MATERIAL_SHINY;
  strap2.position[2] = -0.7;

  barrel.lightingCenter = undefined;
  strap.lightingCenter = undefined;
  strap2.lightingCenter = undefined;

  barrel.addChild(strap);
  barrel.addChild(strap2);

  return barrel;
}
