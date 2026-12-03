import { generateMaterial } from "PotatoEngine/src/materials/common";
import { SHADER_PROGRAM_CONCRETE, SHADER_PROGRAM_TV_DANCER } from "./programs";
import { AMBIENT } from "./lights";

export const TV_MATERIAL_DANCER = "TV_MATERIAL_DANCER";
export const TV_MATERIAL_FLOOR = "TV_MATERIAL_FLOOR";

// The HW5 hands' material (the slider defaults)
export const KA = 0.2, KD = 0.8, KS = 0.5, SHININESS = 32;

// The engine's ambient is mat.ka * baseColor, with no ambient light, so the ambient light's
// intensity goes into ka here: ka * ambient, as in the phong equation
const ka = [KA * AMBIENT, KA * AMBIENT, KA * AMBIENT];

/**
 * Add the TV scene materials: HW5's material on the dancer and the floor
 * @param {Scene} scene
 */
export function addMaterialsTV(scene) {
  scene.addMaterial(
    generateMaterial(TV_MATERIAL_DANCER, {
      ka,
      kd: [KD, KD, KD],
      ks: [KS, KS, KS],
      specularExp: SHININESS,
    }),
    SHADER_PROGRAM_TV_DANCER,
  );

  scene.addMaterial(
    generateMaterial(TV_MATERIAL_FLOOR, {
      ka,
      kd: [KD, KD, KD],
      ks: [KS, KS, KS],
      specularExp: SHININESS,
    }),
    SHADER_PROGRAM_CONCRETE,
  );
}
