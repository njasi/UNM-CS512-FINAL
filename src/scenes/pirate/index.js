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
import { RENDER_PASS_BASIC } from "PotatoEngine/src/renderers";
import {
  PIRATE_MATERIAL_AMBIENT_ONLY,
  PIRATE_MATERIAL_FLAT,
  PIRATE_MATERIAL_SEA_COMPLETE,
  PIRATE_MATERIAL_SHIP,
} from "./setup/materials";
import { LIGHT_DIRECTIONAL } from "PotatoEngine/src/lights/Light";
import { MAT_DANCER } from "../../setup/materials";
import {
  SHADER_PROGRAM_PHONG,
  SHADER_PROGRAM_WATER,
} from "../../setup/programs";
import { loadOBJ } from "PotatoEngine/src/objects/loaders";
import { makeShipBundle } from "./ship";
import { TexturedMaterial } from "PotatoEngine/src/materials";
import { buildBasicDancer } from "../../dancer/model";

export const SCENE_PIRATE = "SCENE_PIRATE";
export const SCENE_PIRATE_PREVIEW = "SCENE_PIRATE_PREVIEW";

const CAMERA_RADIUS = Math.hypot(4 - 0.2, 11 - 4);
const ROTATION_RATE = 5000;

let dancer;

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
      objects: buildSceneObjects(),
      lights: buildSceneLights(),
    }),
    onEnter,
    onExit: (scene)=>{  if(scene.scoreKeeper) {
      scene.scoreKeeper.stop()
      scene.scoreKeeper.reset()
    }},
    update,
    passes: { [RENDER_PASS_BASIC]: true },
  });

  scene.registerSceneState(SCENE_PIRATE_PREVIEW, {
    background: rgba(0, 0, 0, 0),
    rotationX: 0,
    rotationY: 0,
    setup: () => ({
      objects: buildSceneObjects(),
      lights: buildSceneLights(),
    }),
    onEnter: onEnterPreview,
    update: updatePreview,
    passes: { [RENDER_PASS_BASIC]: true },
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
      scene.camera.x =
        CAMERA_RADIUS * Math.cos(scene.time / ROTATION_RATE) + -0.2;
      scene.camera.z =
        CAMERA_RADIUS * Math.sin(scene.time / ROTATION_RATE) + -4;
      scene.camera.yaw = -scene.time / ROTATION_RATE - Math.PI / 2;
    }

    this.getMaterial(PIRATE_MATERIAL_SEA_COMPLETE).setTextureExtraUniform(
      TexturedMaterial.TEXTURE_TYPE_DISPLACEMENT,
      "uDisplacementV",
      scene.time / 45000,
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
  }
}

/**
 * build objects for our simple scene
 *
 * NOTE: in a ray traced scene, lights are also objects
 */
function buildSceneObjects() {
  const waterPillar = generateCylinderObject(
    "water",
    rgb(255, 255, 255),
    64,
    10,
    20,
    {
      segments_h: 32,
    },
  );
  waterPillar.materialLabelSecondary = PIRATE_MATERIAL_AMBIENT_ONLY + "_WATER";
  waterPillar.position = [0, -10, 1];
  waterPillar.rotation[0] = Math.PI / 2;

  dancer = buildBasicDancer();
  dancer.torso.position = [14, 11, 30];

  const shipItem = makeShipBundle();

  // TODO: seems like dancer is entangled with the other logic, unsure how to seperate it
  // maybe just messily tacking the dancer onto the scene object would work
  // const dancer = buildDancer();

  return [
    {
      object: waterPillar,
      programLabel: SHADER_PROGRAM_WATER,
      materialLabel: PIRATE_MATERIAL_SEA_COMPLETE,
    },
    {
      object: dancer.torso,
      programLabel: SHADER_PROGRAM_WATER,
      materialLabel: PIRATE_MATERIAL_SEA_COMPLETE,
      options: { addChildren: true },
    },
    shipItem,
    // {
    //   object: dancer.torso,
    //   programLabel: SHADER_PROGRAM_PHONG,
    //   materialLabel: "dancer",
    //   options: { addChildren: true },
    // },
  ];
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
  if (scene.userPoseCanvas) {
    scene.userPoseCanvas.dancer = dancer;
  }
  if(scene.scoreKeeper) {
    scene.scoreKeeper.reset()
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
  if (scene.userPoseCanvas) {
    scene.userPoseCanvas.dancer = dancer;
  }
  scene.camera.x = -37;
  scene.camera.y = -15;
  scene.camera.z = -45;
  scene.camera.yaw = 0.95;
  scene.camera.pitch = -0.135;
  scene.background = rgb(0, 0, 0);
}
