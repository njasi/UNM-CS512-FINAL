import { common } from "PotatoEngine/src/materials";
import { PhongShaderProgram } from "PotatoEngine/src/shaders";
import { SHADER_PROGRAM_PHONG } from "../../setup/programs";

export const TEAPOT_TEXTURE = "TEAPOT_TEXTURE";
export const TEAPOT_MATERIAL_CERAMIC = "TEAPOT_MATERIAL_CERAMIC";
export const TEAPOT_MATERIAL_PATTERN = "TEAPOT_MATERIAL_PATTERN";

/**
 * Add the pirate texture structs to the scene
 * @param {Scene} scene
 */
export function addTexturesTeapot(scene) {
  //   scene.createTexture(
  //     TEAPOT_TEXTURE,
  //     "./public/pirate/wave_displacement2.png",
  //   );
}

/**
 * Add all the needed materials to the scene
 * @param {Scene} scene
 */
export function addMaterialsTeapot(scene) {
  // phong mats
  scene.addMaterial(
    common.generateMaterial(TEAPOT_MATERIAL_CERAMIC, {
      ka: [0.4, 0.4, 0.4],
      kd: [0.4, 0.4, 0.4],
      ks: [0.8, 0.8, 0.8],
      specularExp: 32,
    }),
    SHADER_PROGRAM_PHONG,
  );

  // texture phong mat
  //   const teapot = new TexturedMaterial(TEAPOT_MATERIAL_PATTERN, {
  //     [TexturedMaterial.TEXTURE_TYPE_ALBEDO]: {
  //       textureLabel: TEAPOT_TEXTURE,
  //     },
  //   });
  //   scene.addMaterial(teapot, SHADER_PROGRAM_WATER);
}
