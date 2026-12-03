import {
    ProceduralMaterial,
    RayMaterial,
    PhongMaterial,
    RayTextureDescriptor,
    TD
} from "PotatoEngine/src/materials"

import {
    SHADER_PROGRAM_PROCEDURAL,
    SHADER_PROGRAM_PHONG,
    SHADER_PROGRAM_RAY
} from "./programs"
import { IMAGE_TEXTURE_SET, PROCEDURAL_TEXTURE_SET } from "./textures"
import { rgb } from "PotatoEngine/src/util/color"

import { generateMaterial } from "PotatoEngine/src/materials/common"
import { addMaterialsPirate } from "../scenes/pirate/setup/materials"
import { addMaterialsTeapot } from "../scenes/teapot/setup"

export const MAT_EXAMPLE = "MAT_EXAMPLE"
export const MAT_DANCER = "dancer"

/**
 * Add materials to the scene
 */
export function addMaterials(scene) {
    // scene specific materials
    addMaterialsPirate(scene);
    addMaterialsTeapot(scene);

    scene.addMaterial(
        new RayMaterial(MAT_EXAMPLE, {
            ka: [1, 1, 1],
            kd: [1, 1, 1],
            ks: [1, 1, 1],
            refractiveIndex: 1
        }),
        SHADER_PROGRAM_RAY
    )
    scene.addMaterial(
        generateMaterial("dancer", {
            ka: [0.2, 0.2, 0.2],
            kd: [0.55, 0.55, 0.55],
            ks: [0.35, 0.35, 0.35],
            specularExp: 3
        }),
        SHADER_PROGRAM_PHONG
    )
}
