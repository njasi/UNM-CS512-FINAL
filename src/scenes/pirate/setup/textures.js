import { TextureColorRamp } from "PotatoEngine/src/materials";
import { colorsPirate } from "./colors";
import { rgb } from "PotatoEngine/src/util/color";

export const PIRATE_TEXTURE_SHIP = "PIRATE_TEXTURE_SHIP";
export const PIRATE_TEXTURE_WOOD = "PIRATE_TEXTURE_WOOD";
export const PIRATE_TEXTURE_WOOD_BUMP = "PIRATE_TEXTURE_WOOD_BUMP";
export const PIRATE_TEXTURE_METAL_BUMP = "PIRATE_TEXTURE_METAL_BUMP";
export const PIRATE_TEXTURE_SEA = "PIRATE_TEXTURE_SEA";
export const PIRATE_TEXTURE_SEA_DISPLACEMENT =
  "PIRATE_TEXTURE_SEA_DISPLACEMENT";
export const PIRATE_TEXTURE_FOAM_COLOR_RAMP = "PIRATE_TEXTURE_FOAM_COLOR_RAMP";
export const PIRATE_TEXTURE_FOAM_COLOR_RAMP2 =
  "PIRATE_TEXTURE_FOAM_COLOR_RAMP2";

let colorRampTexture;
let colorRampFoamTexture;

/**
 * Add the pirate texture structs to the scene
 * @param {Scene} scene
 */
export function addTexturesPirate(scene) {
  scene.createTexture(
    PIRATE_TEXTURE_SEA_DISPLACEMENT,
    "./public/pirate/wave_displacement2.png",
  );
  scene.createTexture(PIRATE_TEXTURE_SEA, "./public/pirate/sea.png", {
    wrapS: true,
    wrapT: true,
    blackMipmaps: 4,
  });
  scene.createTexture(PIRATE_TEXTURE_WOOD, "./public/pirate/wood.png");
  scene.createTexture(
    PIRATE_TEXTURE_WOOD_BUMP,
    "./public/pirate/wood_bump.png",
  );
  scene.createTexture(
    PIRATE_TEXTURE_METAL_BUMP,
    "./public/pirate/metal_bump.png",
  );
  scene.createTexture(PIRATE_TEXTURE_SHIP, "./public/pirate/pirate-ship.png");
  colorRampTexture = new TextureColorRamp(
    scene.gl,
    colorsPirate.water,
    colorsPirate.waterDark,
    { label: PIRATE_TEXTURE_FOAM_COLOR_RAMP },
  );
  scene.addTexture(PIRATE_TEXTURE_FOAM_COLOR_RAMP, colorRampTexture);
  colorRampFoamTexture = new TextureColorRamp(
    scene.gl,
    rgb(0, 0, 0),
    colorsPirate.waterFoam,
    { label: PIRATE_TEXTURE_FOAM_COLOR_RAMP2 },
  );
  scene.addTexture(PIRATE_TEXTURE_FOAM_COLOR_RAMP2, colorRampFoamTexture);
}
