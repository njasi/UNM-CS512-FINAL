import {
  FloatingObject,
  generateCylinder,
  generateCylinderObject,
  SceneObject,
} from "PotatoEngine/src/objects";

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
  const floatingBarrel = barrelPrim.toSceneObject(
    OBJECT_BARREL,
    FloatingObject,
    {
      waterFunction: waterLevel,
    },
  );

  floatingBarrel.materialLabel = MATERIAL_WOOD;
  floatingBarrel.materialLabelSecondary = MATERIAL_FLAT;
  floatingBarrel.label = label;

  floatingBarrel.position = [
    Math.random() * 60 - 40,
    Math.random() * -20,
    (Math.random() - 0.5) * 60,
  ];
  floatingBarrel.rotation = [
    Math.random() * 2 * Math.PI,
    Math.random() * 2 * Math.PI,
    Math.random() * 2 * Math.PI,
  ];

  const strap = generateCylinderObject(
    label + "_strap1",
    colors.steel,
    32,
    0.9,
    0.2,
  );
  strap.materialLabel = MATERIAL_METAL;
  strap.materialLabelSecondary = MATERIAL_SHINY;
  strap.position[2] = 0.7;

  const strap2 = generateCylinderObject(
    label + "_strap2",
    colors.steel,
    32,
    0.9,
    0.2,
  );
  strap2.materialLabel = MATERIAL_METAL;
  strap2.materialLabelSecondary = MATERIAL_SHINY;
  strap2.position[2] = -0.7;

  floatingBarrel.lightingCenter = undefined;
  strap.lightingCenter = undefined;
  strap2.lightingCenter = undefined;

  floatingBarrel.addChild(strap);
  floatingBarrel.addChild(strap2);

  return floatingBarrel;
}
