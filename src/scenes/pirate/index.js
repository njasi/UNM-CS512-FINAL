// example simple scene that we can start with

import { generateSphereObject, SceneObject } from "PotatoEngine/src/objects";
import { Scene } from "PotatoEngine";
import { Light } from "PotatoEngine/src/lights";
import { rgb, rgba } from "PotatoEngine/src/util/color";
import { RENDER_PASS_BASIC } from "PotatoEngine/src/renderers";
import { PIRATE_MATERIAL_FLAT, PIRATE_MATERIAL_SHIP } from "./setup/materials";
import { LIGHT_DIRECTIONAL } from "PotatoEngine/src/lights/Light";
import { MAT_DANCER } from "../../setup/materials";
import { SHADER_PROGRAM_PHONG } from "../../setup/programs";
import { loadOBJ } from "PotatoEngine/src/objects/loaders";
import { makeShipBundle } from "./ship";

export const SCENE_PIRATE = "SCENE_PIRATE";

const CAMERA_RADIUS = Math.hypot(4 - 0.2, 11 - 4);
const ROTATION_RATE = 5000;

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
    update,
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
    scene.camera.x =
      CAMERA_RADIUS * Math.cos(scene.time / ROTATION_RATE) + -0.2;
    scene.camera.z = CAMERA_RADIUS * Math.sin(scene.time / ROTATION_RATE) + -4;
    scene.camera.yaw = -scene.time / ROTATION_RATE - Math.PI / 2;
  }
}

/**
 * build objects for our simple scene
 *
 * NOTE: in a ray traced scene, lights are also objects
 */
function buildSceneObjects() {
  const sphere = generateSphereObject("sampleSphere", rgb(255, 0, 0), 16, 1);
  sphere.position = [-10, 0, 0];

  const shipItem = makeShipBundle();

  // TODO: seems like dancer is entangled with the other logic, unsure how to seperate it
  // maybe just messily tacking the dancer onto the scene object would work
  // const dancer = buildDancer();

  return [
    {
      object: sphere,
      programLabel: SHADER_PROGRAM_PHONG,
      materialLabel: MAT_DANCER,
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
  scene.camera.x = -4;
  scene.camera.y = -7;
  scene.camera.z = -11;
  scene.camera.yaw = 0.5;
  scene.camera.pitch = -0.17;
  // TODO
}
