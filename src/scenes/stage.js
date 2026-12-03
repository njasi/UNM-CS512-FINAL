// example simple scene that we can start with

import { RayObject } from "PotatoEngine/src/objects";
import { SHADER_PROGRAM_RAY, SHADER_PROGRAM_PHONG } from "../setup/programs";
import { Scene } from "PotatoEngine";
import { buildBasicDancer } from "../dancer/model";
import { rgb, rgba } from "PotatoEngine/src/util/color";
import { MAT_DANCER } from "../setup/materials";
import { RayMaterial } from "PotatoEngine/src/materials";
import {
  RayRenderPass,
  RENDER_PASS_BASIC,
  RENDER_PASS_SKY,
  RENDER_PASS_TRANSPARENT,
} from "PotatoEngine/src/renderers";

export const SCENE_STAGE = "SCENE_STAGE";
let dancer;

const MAT_BLUE_GLASS = "blueGlass";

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

  const glass = new RayMaterial(MAT_BLUE_GLASS, {
    ka: [0, 0, 1],
    kd: [0, 0, 1],
    ks: [0, 0, 1],
    refractiveIndex: 2.42,
  });

  scene.addMaterial(glass, SHADER_PROGRAM_RAY);
}

/**
 * build objects for our simple scene
 *
 * NOTE: in a ray traced scene, lights are also objects
 */
function buildSimpleSceneObjects() {
  const light = new RayObject("testLightSphere", RayObject.OBJECT_TYPE_SPHERE, {
    radius: 0.5,
    light: true,
    lightPower: 3,
    materialIndex: -2,
  });

  const stage1 = new RayObject("testCube", RayObject.OBJECT_TYPE_CUBE, {
    halfSize: 2,
    position: [0, -5, -10],
    materialIndex: -1
  });

  // const stage2 = generateCubeObject("stage1", rgb(127,127,127));
  // stage2.position = [0, -5, -10];
  // stage2.scale = [5, 1, 5];

  dancer = buildBasicDancer();

  return [
    {
      object: light,
      programLabel: SHADER_PROGRAM_RAY
    },
    {
      object: stage1,
      programLabel: SHADER_PROGRAM_RAY,
    },
    {
      object: dancer.torso,
      programLabel: SHADER_PROGRAM_PHONG,
      materialLabel: "dancer",
      options: { addChildren: true },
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

  scene.camera.x = 0;
  scene.camera.y = -3;
  scene.camera.z = -35;
  scene.camera.yaw = 0.2;
  scene.camera.pitch = -0.09;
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
