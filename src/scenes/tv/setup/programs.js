import { PhongShaderProgram } from "PotatoEngine/src/shaders";

export const SHADER_PROGRAM_CONCRETE = "SHADER_PROGRAM_CONCRETE";
export const SHADER_PROGRAM_TV_DANCER = "SHADER_PROGRAM_TV_DANCER";

/**
 * Add the TV scene programs: the engine's phong with the scene's fragment shaders (concrete floor, dancer)
 * @param {Scene} scene
 */
export function addProgramsTV(scene) {
  scene.createProgram(
    SHADER_PROGRAM_CONCRETE,
    "./PotatoEngine/src/shaders/vertex/phongTextured.vert",
    "./src/scenes/tv/concrete.frag",
    PhongShaderProgram,
  );

  scene.createProgram(
    SHADER_PROGRAM_TV_DANCER,
    "./PotatoEngine/src/shaders/vertex/phongTextured.vert",
    "./src/scenes/tv/dancer.frag",
    PhongShaderProgram,
  );
}
