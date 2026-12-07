import { common, TexturedMaterial } from "PotatoEngine/src/materials";
import { SHADER_PROGRAM_PHONG } from "../../setup/programs";

export const TEAPOT_TEXTURE_BLUE = "TEAPOT_TEXTURE_BLUE";
export const TEAPOT_TEXTURE_BLUE_ADJUSTED = "TEAPOT_TEXTURE_BLUE_ADJUSTED";

export const TEAPOT_MATERIAL_CERAMIC = "TEAPOT_MATERIAL_CERAMIC";
export const TEAPOT_MATERIAL_PATTERN_ADJUSTED = "TEAPOT_MATERIAL_PATTERN";
export const TEAPOT_MATERIAL_PATTERN = "TEAPOT_MATERIAL_PATTERN";

/**
 * Add the pirate texture structs to the scene
 * @param {Scene} scene
 */
export function addTexturesTeapot(scene) {
  scene.createTexture(TEAPOT_TEXTURE_BLUE, "./public/teapot/blue_flowers.jpg");
  scene.createTexture(
    TEAPOT_TEXTURE_BLUE_ADJUSTED,
    "./public/teapot/teapot_porcelain_baked_large.png",
  );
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

  scene.addMaterial(
    new TexturedMaterial(TEAPOT_MATERIAL_PATTERN_ADJUSTED, {
      [TexturedMaterial.TEXTURE_TYPE_ALBEDO]: {
        textureLabel: TEAPOT_TEXTURE_BLUE_ADJUSTED,
        extraUniforms: {
          [TexturedMaterial.U_TILE]: [1, 1],
        },
      },
    }),
    SHADER_PROGRAM_PHONG,
  );

  scene.addMaterial(
    new TexturedMaterial(TEAPOT_MATERIAL_PATTERN, {
      [TexturedMaterial.TEXTURE_TYPE_ALBEDO]: {
        textureLabel: TEAPOT_TEXTURE_BLUE,
        extraUniforms: {
          [TexturedMaterial.U_TILE]: [0.4, 0.4],
        },
      },
    }),
    SHADER_PROGRAM_PHONG,
  );
}
