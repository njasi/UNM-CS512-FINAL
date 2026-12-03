import {
    ProceduralMaterialProgram,
    PhongShaderProgram,
    RayShaderProgram
} from "PotatoEngine/src/shaders"

export const SHADER_PROGRAM_RAY = "SHADER_PROGRAM_RAY"
export const SHADER_PROGRAM_PHONG = "SHADER_PROGRAM_PHONG"
export const SHADER_PROGRAM_WATER = "SHADER_PROGRAM_WATER"
export const SHADER_PROGRAM_WATER_DANCER = "SHADER_PROGRAM_WATER_DANCER"
export const SHADER_PROGRAM_PROCEDURAL = "SHADER_PROGRAM_PROCEDURAL"
export let rayProgram

/**
 * Add all of the needed programs to the scene
 * @param {Scene} scene
 */
export function addPrograms(scene) {
    rayProgram = scene.createProgram(
        SHADER_PROGRAM_RAY,
        "./PotatoEngine/src/shaders/vertex/ray.vert",
        "./PotatoEngine/src/shaders/fragment/ray.frag",
        RayShaderProgram
    )

    scene.createProgram(
        SHADER_PROGRAM_PROCEDURAL,
        "./PotatoEngine/src/shaders/vertex/procedural.vert",
        "./PotatoEngine/src/shaders/fragment/proceduralTile.frag",
        ProceduralMaterialProgram
    )

    scene.createProgram(
        SHADER_PROGRAM_PHONG,
        "./PotatoEngine/src/shaders/vertex/phongTextured.vert",
        "./PotatoEngine/src/shaders/fragment/phongTextured.frag",
        PhongShaderProgram
    )

    scene.createProgram(
        SHADER_PROGRAM_WATER, 
        "./src/scenes/pirate/waterPhongTextured.vert",
        "./PotatoEngine/src/shaders/fragment/phongTextured.frag",
        PhongShaderProgram
    )

    scene.createProgram(
        SHADER_PROGRAM_WATER_DANCER, 
        "./src/scenes/pirate/waterPhongTexturedDancer.vert",
        "./PotatoEngine/src/shaders/fragment/phongTextured.frag",
        PhongShaderProgram
    )
}
