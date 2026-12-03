import { Scene } from "PotatoEngine";
import {
  common,
  TextureColorRamp,
  TexturedMaterial,
} from "PotatoEngine/src/materials";
import { rgb } from "PotatoEngine/src/util/color";
import { PhongShaderProgram } from "PotatoEngine/src/shaders";
import {
  ambientOnly,
  metallic,
  vertColor,
  wood,
} from "PotatoEngine/src/materials/common";
import {
  SHADER_PROGRAM_PHONG,
  SHADER_PROGRAM_WATER,
  SHADER_PROGRAM_WATER_DANCER,
} from "../../../setup/programs";
import {
  PIRATE_TEXTURE_FOAM_COLOR_RAMP,
  PIRATE_TEXTURE_FOAM_COLOR_RAMP2,
  PIRATE_TEXTURE_METAL_BUMP,
  PIRATE_TEXTURE_SEA,
  PIRATE_TEXTURE_SEA_DISPLACEMENT,
  PIRATE_TEXTURE_SHIP,
  PIRATE_TEXTURE_WOOD,
  PIRATE_TEXTURE_WOOD_BUMP,
} from "./textures";

// export const SHADER_PROGRAM_PHONG = "phong";
// export const SHADER_PROGRAM_WATER = "phong_water";

export const PIRATE_MATERIAL_AMBIENT_ONLY = "PIRATE_MATERIAL_AMBIENT_ONLY";
export const PIRATE_MATERIAL_AMBIENT_ONLY_DANCER = "PIRATE_MATERIAL_AMBIENT_ONLY_DANCER";
export const PIRATE_MATERIAL_SHINY = "PIRATE_MATERIAL_SHINY";
export const PIRATE_MATERIAL_FLAT = "PIRATE_MATERIAL_FLAT";

export const PIRATE_MATERIAL_METAL = "PIRATE_MATERIAL_METAL";
export const PIRATE_MATERIAL_SHIP = "PIRATE_MATERIAL_SHIP";
export const PIRATE_MATERIAL_WOOD = "PIRATE_MATERIAL_WOOD";
export const PIRATE_MATERIAL_SEA_COMPLETE = "PIRATE_MATERIAL_SEA_COMPLETE";
export const PIRATE_MATERIAL_SEA_COMPLETE_BIG = "PIRATE_MATERIAL_SEA_COMPLETE_BIG";

/**
 * Add all the needed materials to the scene
 * @param {Scene} scene
 */
export function addMaterialsPirate(scene) {
  // phong mats
  scene.addMaterial(
    ambientOnly(PIRATE_MATERIAL_AMBIENT_ONLY + "_WATER"),
    SHADER_PROGRAM_WATER,
  );
  scene.addMaterial(
    ambientOnly(PIRATE_MATERIAL_AMBIENT_ONLY_DANCER),
    SHADER_PROGRAM_WATER_DANCER,
  );
  scene.addMaterial(
    ambientOnly(PIRATE_MATERIAL_AMBIENT_ONLY),
    SHADER_PROGRAM_PHONG,
  );
  scene.addMaterial(
    wood(PIRATE_MATERIAL_FLAT, rgb(255, 255, 255)),
    SHADER_PROGRAM_PHONG,
  );
  scene.addMaterial(
    metallic(PIRATE_MATERIAL_SHINY, rgb(255, 255, 255)),
    SHADER_PROGRAM_PHONG,
  );

  // texture mats
  const sea = new TexturedMaterial(PIRATE_MATERIAL_SEA_COMPLETE, {
    [TexturedMaterial.TEXTURE_TYPE_ALBEDO]: {
      textureLabel: PIRATE_TEXTURE_SEA,
      extraUniforms: {
        [TexturedMaterial.U_TILE]: [7 * 0.5, 7 * 0.5],
      },
    },
    [TexturedMaterial.TEXTURE_TYPE_ALBEDO2]: {
      textureLabel: PIRATE_TEXTURE_SEA,
      extraUniforms: {
        [TexturedMaterial.U_TILE]: [12 * 0.5, 12 * 0.5],
      },
    },
    [TexturedMaterial.TEXTURE_TYPE_DISPLACEMENT]: {
      textureLabel: PIRATE_TEXTURE_SEA_DISPLACEMENT,
      extraUniforms: {
        uDisplacementStrength: 0.3,
        [TexturedMaterial.U_TILE]: [3 * 0.5, 3 * 0.5],
      },
    },
    [TexturedMaterial.TEXTURE_TYPE_COLOR_RAMP]: {
      textureLabel: PIRATE_TEXTURE_FOAM_COLOR_RAMP,
    },
    [TexturedMaterial.TEXTURE_TYPE_COLOR_RAMP2]: {
      textureLabel: PIRATE_TEXTURE_FOAM_COLOR_RAMP2,
    },
  });

  // texture mats
  const seaBig = new TexturedMaterial(PIRATE_MATERIAL_SEA_COMPLETE_BIG, {
    [TexturedMaterial.TEXTURE_TYPE_ALBEDO]: {
      textureLabel: PIRATE_TEXTURE_SEA,
      extraUniforms: {
        [TexturedMaterial.U_TILE]: [7 * 0.2, 7 * 0.2],
      },
    },
    [TexturedMaterial.TEXTURE_TYPE_ALBEDO2]: {
      textureLabel: PIRATE_TEXTURE_SEA,
      extraUniforms: {
        [TexturedMaterial.U_TILE]: [12 * 0.2, 12 * 0.2],
      },
    },
    [TexturedMaterial.TEXTURE_TYPE_DISPLACEMENT]: {
      textureLabel: PIRATE_TEXTURE_SEA_DISPLACEMENT,
      extraUniforms: {
        uDisplacementStrength: 0.3,
        [TexturedMaterial.U_TILE]: [3 * 0.2, 3 * 0.2],
      },
    },
    [TexturedMaterial.TEXTURE_TYPE_COLOR_RAMP]: {
      textureLabel: PIRATE_TEXTURE_FOAM_COLOR_RAMP,
    },
    [TexturedMaterial.TEXTURE_TYPE_COLOR_RAMP2]: {
      textureLabel: PIRATE_TEXTURE_FOAM_COLOR_RAMP2,
    },
  });

  const woodMaterial = new TexturedMaterial(PIRATE_MATERIAL_WOOD, {
    [TexturedMaterial.TEXTURE_TYPE_ALBEDO]: {
      textureLabel: PIRATE_TEXTURE_WOOD,
      extraUniforms: {
        [TexturedMaterial.U_TILE]: [3, 3],
      },
    },
    [TexturedMaterial.TEXTURE_TYPE_BUMP]: {
      textureLabel: PIRATE_TEXTURE_WOOD_BUMP,
      extraUniforms: {
        [TexturedMaterial.U_BUMP_SCALE]: 5,
        [TexturedMaterial.U_TILE]: [3, 3],
      },
    },
  });

  const metalMaterial = new TexturedMaterial(PIRATE_MATERIAL_METAL, {
    [TexturedMaterial.TEXTURE_TYPE_BUMP]: {
      textureLabel: PIRATE_TEXTURE_METAL_BUMP,
      extraUniforms: {
        [TexturedMaterial.U_BUMP_SCALE]: 5,
        [TexturedMaterial.U_TILE]: [3, 1],
      },
    },
  });

  const ship = new TexturedMaterial(PIRATE_MATERIAL_SHIP, {
    [TexturedMaterial.TEXTURE_TYPE_ALBEDO]: {
      textureLabel: PIRATE_TEXTURE_SHIP,
    },
  });

  scene.addMaterial(sea, SHADER_PROGRAM_WATER);
  scene.addMaterial(seaBig, SHADER_PROGRAM_WATER_DANCER);
  scene.addMaterial(woodMaterial, SHADER_PROGRAM_PHONG);
  scene.addMaterial(metalMaterial, SHADER_PROGRAM_PHONG);
  scene.addMaterial(ship, SHADER_PROGRAM_PHONG);
}

/**
 * Update the color ramp texture with new start and end
 * @param {rgb} colorShadow
 * @param {rgb} colorBackground
 * @param {TextureColorRamp} [ramp=colorRampTexture]
 * @param {TextureColorRamp} [foamRamp=colorRampFoamTexture]
 */
export function setWaterColorRamp(
  colorShadow,
  colorBackground,
  colorFoam,
  ramp = colorRampTexture,
  foamRamp = colorRampFoamTexture,
) {
  ramp.setColors(colorBackground, colorShadow);
  foamRamp.setColors(rgb(0, 0, 0), colorFoam);
}
