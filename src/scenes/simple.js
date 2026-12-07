// example simple scene that we can start with

import { generateSphereObject } from "PotatoEngine/src/objects";
import { SHADER_PROGRAM_PHONG } from "../setup/programs";
import { Scene } from "PotatoEngine";
import { Light } from "PotatoEngine/src/lights";
import { buildBasicDancer } from "../dancer/model";
import { rgb, rgba } from "PotatoEngine/src/util/color";
import { MAT_DANCER } from "../setup/materials";
import { RENDER_PASS_BASIC } from "PotatoEngine/src/renderers";

export const SCENE_SIMPLE = "SCENE_SIMPLE";
export const SCENE_SIMPLE_PREVIEW = "SCENE_SIMPLE_PREVIEW";

let actors = {};

/**
 * Register the simple scene into the scene
 * @param {Scene} scene
 */
export function registerSceneSimple(scene) {
  scene.registerSceneState(SCENE_SIMPLE, {
    background: rgba(64, 112, 255, 1),
    rotationX: 0,
    rotationY: 0,
    setup: () => ({
      objects: buildSimpleSceneObjects("game"),
      lights: buildSimpleSceneLights(),
    }),
    onEnter,
    onExit: (scene)=>{
      if(scene.scoreKeeper) {
        scene.scoreKeeper.stop()
      }
    },
    update,
    passes: { [RENDER_PASS_BASIC]: true },
  });
  scene.registerSceneState(SCENE_SIMPLE_PREVIEW, {
    background: rgba(64, 112, 255, 1),
    rotationX: 0,
    rotationY: 0,
    setup: () => ({
      objects: buildSimpleSceneObjects("preview"),
      lights: buildSimpleSceneLights(),
    }),
    onEnter: onEnterPreview,
    update,
    passes: { [RENDER_PASS_BASIC]: true },
  });
}

/**
 * build objects for our simple scene
 *
 * NOTE: in a ray traced scene, lights are also objects
 */
function buildSimpleSceneObjects(mode) {
  //const sphere = generateSphereObject("sampleSphere", rgb(255, 0, 0), 16, 1);
  //sphere.position = [-10, 0, 0];

  // TODO: seems like dancer is entangled with the other logic, unsure how to seperate it
  // maybe just messily tacking the dancer onto the scene object would work
  // const dancer = buildBasicDancer();

  actors[mode] = buildBasicDancer();

  return [
    /*{
      object: sphere,
      programLabel: SHADER_PROGRAM_PHONG,
      materialLabel: MAT_DANCER,
    },*/
    {
      object: actors[mode].torso,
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
  const light = new Light("sampleLight", [0, 5, 0]);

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

  if(scene.scoreKeeper) {
    scene.scoreKeeper.start()
  }

  scene.camera.x = 0;
  scene.camera.y = -3;
  scene.camera.z = -35;
  scene.camera.yaw = 0.2;
  scene.camera.pitch = -0.09;
}

function onEnterPreview(scene) {
  if (scene.videoPoseCanvas && scene.userPoseCanvas) {
    scene.userPoseCanvas.dancer = undefined
    scene.videoPoseCanvas.dancer = actors["preview"];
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
