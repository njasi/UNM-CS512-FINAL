import { generateNGonPrismObject, SceneObject } from "PotatoEngine/src/objects";
import { mat4Identity, mat4RotateZ } from "PotatoEngine/src/util/transformations";

/**
 * Generate a simple rotating rupee
 * @param {string} label 
 * @param {*} color 
 * @returns {SceneObject}
 */
export function makeRupee(label, color = colors.greenRupee) {
  const rupee = generateNGonPrismObject(label, color, 6, 0.5, 0.35, {
    bulge: 0.5,
  });
  rupee.vertices = new Float32Array(
    transformVertices(rupee.vertices, mat4RotateZ(mat4Identity(), Math.PI / 6)),
  );
  rupee.materialLabel = MATERIAL_SHINY;
  rupee.rotation[0] = Math.PI / 2;
  rupee.scale[0] = 0.5;

  rupee.setUpdateCB(function (dt) {
    this.rotation[2] += (dt * Math.PI) / 3;
  });

  return rupee;
}
