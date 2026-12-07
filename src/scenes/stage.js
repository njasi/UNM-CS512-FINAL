// example simple scene that we can start with

import { RayObject } from "PotatoEngine/src/objects";
import { SHADER_PROGRAM_RAY } from "../setup/programs";
import { Scene } from "PotatoEngine";
import { buildCylinderDancer } from "../dancer/model";
import { rgba } from "PotatoEngine/src/util/color";
import { RayMaterial } from "PotatoEngine/src/materials";
import {
  RayRenderPass,
  RENDER_PASS_BASIC,
  RENDER_PASS_SKY,
  RENDER_PASS_TRANSPARENT,
} from "PotatoEngine/src/renderers";

export const SCENE_STAGE = "SCENE_STAGE";
export const RAY_MAT_BLUE_GLASS = "blueGlass";
export const RAY_MAT_LIGHT = "MAT_LIGHT";
export const RAY_MAT_DANCER = "RAY_MAT_DANCER";

let dancer;

/**
 * Register the simple scene into the scene
 * @param {Scene} scene
 */
export function registerSceneStage(scene) {
  scene.registerSceneState(SCENE_STAGE, {
    background: rgba(0, 0, 0, 1),
    rotationX: 0,
    rotationY: 0,
    setup: () => ({
      objects: buildSimpleSceneObjects(),
      lights: buildSimpleSceneLights(),
    }),
    onEnter,
    update,
    passes: {
      [RENDER_PASS_BASIC]: false,
      [RENDER_PASS_TRANSPARENT]: false,
      [RayRenderPass.RENDER_PASS_RAY]: true,
      [RENDER_PASS_SKY]: false,
    },
  });

  const glass = new RayMaterial(RAY_MAT_BLUE_GLASS, {
    ka: [0, 0, 1],
    kd: [0, 0, 1],
    ks: [0, 0, 1],
    refractiveIndex: 2.42,
  });

  const light = new RayMaterial(RAY_MAT_LIGHT, {
    ka: [1, 1, 1],
    kd: [1, 1, 1],
    ks: [1, 1, 1],
  });

  const dancerMaterial = new RayMaterial(RAY_MAT_DANCER, {
    ka: [1, 0, 0],
    kd: [1, 0, 0],
    ks: [1, 0, 0],
  });

  const rayPass = scene.getRenderPass(RayRenderPass.RENDER_PASS_RAY);
  for (const material of [light, glass, dancerMaterial]) {
    scene.addMaterial(material, SHADER_PROGRAM_RAY);
    // double validate that the raypass actually has the material
    if (!rayPass.materialMap.has(material.label)) {
      rayPass.addMaterial(material);
    }
  }
}

/**
 * build objects for our simple scene
 *
 * NOTE: in a ray traced scene, lights are also objects
 */
function buildSimpleSceneObjects() {
  const light = new RayObject("testLightSphere", RayObject.OBJECT_TYPE_SPHERE, {
    position: [0, 6, 0],
    radius: 3,
    light: true,
    lightPower: 6,
    materialIndex: -2,
    materialLabel: RAY_MAT_LIGHT,
    passes: [RayRenderPass.RENDER_PASS_RAY],
  });

  dancer = buildCylinderDancer({
    ray: true,
    programLabel: SHADER_PROGRAM_RAY,
    materialIndex: -2,
    materialLabel: RAY_MAT_DANCER,
  });

  return [
    {
      object: light,
      programLabel: SHADER_PROGRAM_RAY,
      materialLabel: RAY_MAT_LIGHT,
    },
    {
      object: dancer.torso,
      programLabel: SHADER_PROGRAM_RAY,
      materialLabel: RAY_MAT_DANCER,
      options: {
        addChildren: true,
      },
    },
  ];
}

/**
 * build lights for our simple scene
 *
 * NOTE: in a ray traced scene, lights are objects so use buildSimpleSceneObjects instead
 */
function buildSimpleSceneLights() {
  return [];
}

/**
 * function to run when we enter this scene
 * @param {Scene} scene
 */
function onEnter(scene) {
  if (scene.userPoseCanvas) {
    scene.userPoseCanvas.dancer = dancer;
  }
  if(scene.scoreKeeper) {
    scene.scoreKeeper.reset()
    scene.scoreKeeper.start()
  }
  scene.camera.x = 0;
  scene.camera.y = 0;
  scene.camera.z = -6.5;

  scene.camera.yaw = 0;
  scene.camera.pitch = 0;
  scene.camera.fov = 0.6;

  const pass = scene.getRenderPass(RayRenderPass.RENDER_PASS_RAY);

  console.log("Ray pass:", {
    enabled: pass.enabled,
    objects: pass.objects.size,
    lights: pass.lights.size,
    materials: pass.materials.length,
  });
}
/**
 * Update function to call every render
 *
 * NOTE: this is in addition to the main scene callback
 *
 * if you need to access the scene you could move this into the
 * register function or we can update Scene.update to also
 * pass itself in as well as dt, just let me know
 *
 * @param {number} dt change in time since last frame
 */
function update(dt) {
  // TODO
}
