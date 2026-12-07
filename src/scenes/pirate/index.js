// example simple scene that we can start with

import {
  generateCylinderObject,
  generateGridObject,
  generateSphereObject,
  SceneObject,
} from "PotatoEngine/src/objects";
import { Scene } from "PotatoEngine";
import { Light } from "PotatoEngine/src/lights";
import { rgb, rgba } from "PotatoEngine/src/util/color";
import {
  RayRenderPass,
  RENDER_PASS_BASIC,
  RENDER_PASS_TRANSPARENT,
} from "PotatoEngine/src/renderers";
import {
  PIRATE_MATERIAL_AMBIENT_ONLY,
  PIRATE_MATERIAL_AMBIENT_ONLY_DANCER,
  PIRATE_MATERIAL_FLAT,
  PIRATE_MATERIAL_SEA_COMPLETE,
  PIRATE_MATERIAL_SEA_COMPLETE_BIG,
  PIRATE_MATERIAL_SHIP,
} from "./setup/materials";
import { LIGHT_DIRECTIONAL } from "PotatoEngine/src/lights/Light";
import { MAT_DANCER } from "../../setup/materials";
import {
  SHADER_PROGRAM_PHONG,
  SHADER_PROGRAM_WATER,
  SHADER_PROGRAM_WATER_DANCER,
} from "../../setup/programs";
import { loadOBJ } from "PotatoEngine/src/objects/loaders";
import { makeShipBundle } from "./ship";
import { TexturedMaterial } from "PotatoEngine/src/materials";
import { buildCylinderDancer } from "../../dancer/model";

export const SCENE_PIRATE = "SCENE_PIRATE";
export const SCENE_PIRATE_PREVIEW = "SCENE_PIRATE_PREVIEW";

const CAMERA_RADIUS = Math.hypot(4 - 0.2, 11 - 4);
const ROTATION_RATE = 10000;

let actors = {};

/**
 * Register the simple scene into the scene
 * @param {Scene} scene
 */
export function registerScenePirate(scene) {
  scene.registerSceneState(SCENE_PIRATE, {
    background: rgba(0, 0, 0, 0),
    rotationX: 0,
    rotationY: 0,
    setup: () => ({
      objects: buildSceneObjects("game"),
      lights: buildSceneLights(),
    }),
    onEnter,
    onExit: (scene)=>{
      if(scene.scoreKeeper) {
        scene.scoreKeeper.stop()
      }
    },
    update,
    passes: {
      [RENDER_PASS_BASIC]: true,
      [RENDER_PASS_TRANSPARENT]: false,
      [RayRenderPass.RENDER_PASS_RAY]: false,
    },
  });

  scene.registerSceneState(SCENE_PIRATE_PREVIEW, {
    background: rgba(0, 0, 0, 0),
    rotationX: 0,
    rotationY: 0,
    setup: () => ({
      objects: (() => buildSceneObjects("preview"))(),
      lights: buildSceneLights(),
    }),
    onEnter: onEnterPreview,
    update: updatePreview,
    passes: {
      [RENDER_PASS_BASIC]: true,
      [RENDER_PASS_TRANSPARENT]: false,
      [RayRenderPass.RENDER_PASS_RAY]: false,
    },
  });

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
    if (!scene.camera.free) {
      const phase = (scene.time / ROTATION_RATE) % 2;
      const progress = phase <= 1 ? phase : 2 - phase;
      const angle = Math.PI * progress;

      scene.camera.x = CAMERA_RADIUS * Math.cos(angle) - 0.2;
      scene.camera.z = -CAMERA_RADIUS * Math.sin(angle) - 4;
      scene.camera.yaw = angle - Math.PI / 2;
    }

    this.getMaterial(PIRATE_MATERIAL_SEA_COMPLETE).setTextureExtraUniform(
      TexturedMaterial.TEXTURE_TYPE_DISPLACEMENT,
      "uDisplacementV",
      scene.time / 15000,
    );
    this.getMaterial(PIRATE_MATERIAL_SEA_COMPLETE_BIG).setTextureExtraUniform(
      TexturedMaterial.TEXTURE_TYPE_DISPLACEMENT,
      "uDisplacementV",
      scene.time / 15000,
    );
  }

  /**
   * Update function to call every render for the preview
   *
   * @param {number} dt change in time since last frame
   */
  function updatePreview(dt) {
    this.getMaterial(PIRATE_MATERIAL_SEA_COMPLETE).setTextureExtraUniform(
      TexturedMaterial.TEXTURE_TYPE_DISPLACEMENT,
      "uDisplacementV",
      scene.time / 15000,
    );
    this.getMaterial(PIRATE_MATERIAL_SEA_COMPLETE_BIG).setTextureExtraUniform(
      TexturedMaterial.TEXTURE_TYPE_DISPLACEMENT,
      "uDisplacementV",
      scene.time / 15000,
    );
  }
}

/**
 * build objects for our simple scene
 *
 * NOTE: in a ray traced scene, lights are also objects
 */
function buildSceneObjects(mode) {
  console.log("building scene object for pirate", mode);

  const items = [];

  const waterPillar = generateCylinderObject(
    "water",
    rgb(255, 255, 255),
    64,
    10,
    20,
    {
      segments_h: 16,
    },
  );
  waterPillar.materialLabelSecondary = PIRATE_MATERIAL_AMBIENT_ONLY + "_WATER";
  waterPillar.position = [0, -10, 1];
  waterPillar.rotation[0] = Math.PI / 2;

  items.push({
    object: waterPillar,
    programLabel: SHADER_PROGRAM_WATER,
    materialLabel: PIRATE_MATERIAL_SEA_COMPLETE,
  });

  const shipItem = makeShipBundle();

  actors[mode] = buildCylinderDancer({
    materialLabel: PIRATE_MATERIAL_SEA_COMPLETE_BIG,
    materialLabelSecondary: PIRATE_MATERIAL_AMBIENT_ONLY_DANCER,
    programLabel: SHADER_PROGRAM_WATER_DANCER,
  });

  if (mode==="preview") {
    actors[mode].torso.position = [14, 11, 30];
  } else {
    actors[mode].torso.scale = [0.4, 0.4, 0.4];
    actors[mode].torso.position = [0, 6.5, 4];
  }

  items.push({
    object: actors[mode].torso,
    programLabel: SHADER_PROGRAM_WATER,
    materialLabel: PIRATE_MATERIAL_SEA_COMPLETE,
    options: { addChildren: true },
  });

  items.push(shipItem);

  return items;
}

/**
 * build lights for our simple scene
 *
 * NOTE: in a ray traced scene, lights are objects so use buildSimpleSceneObjects instead
 */
function buildSceneLights() {
  const light = new Light("sampleLight", [0, 5, 0], {
    type: LIGHT_DIRECTIONAL,
    direction: [-1, -1, 0],
  });

  return [light];
}

/**
 * function to run when we enter this scene
 * @param {Scene} scene
 */
function onEnter(scene) {
  if (scene.videoPoseCanvas && scene.userPoseCanvas && scene.scoreKeeper) {
    scene.videoPoseCanvas.resetDancer();
    scene.userPoseCanvas.dancer = actors["game"];
    scene.scoreKeeper.start()
  }
  scene.camera.x = -4;
  scene.camera.y = -7;
  scene.camera.z = -11;
  scene.camera.yaw = 0.5;
  scene.camera.pitch = -0.17;
  scene.camera.free = false;
  scene.background = rgb(0, 0, 0);
  // TODO
}

/**
 * function to run when we enter this scene
 * @param {Scene} scene
 */
function onEnterPreview(scene) {
  if (scene.videoPoseCanvas && scene.userPoseCanvas) {
    scene.userPoseCanvas.dancer = undefined
    scene.videoPoseCanvas.dancer = actors["preview"];
  }
  scene.camera.x = -37;
  scene.camera.y = -15;
  scene.camera.z = -45;
  scene.camera.yaw = 0.95;
  scene.camera.pitch = -0.135;
  scene.background = rgb(0, 0, 0);
}
