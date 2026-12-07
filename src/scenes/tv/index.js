// TV scene: the pirate scene with the ship and water taken out, a concrete platform,
// a white dancer and the HW6 TV sculpture behind it, lit by red, green, blue and white spotlights

import { generateGridObject } from "PotatoEngine/src/objects";
import { Scene } from "PotatoEngine";
import { Light } from "PotatoEngine/src/lights";
import { rgb, rgba } from "PotatoEngine/src/util/color";
import {
  RayRenderPass,
  RENDER_PASS_BASIC,
  RENDER_PASS_TRANSPARENT,
} from "PotatoEngine/src/renderers";
import { TV_MATERIAL_DANCER, TV_MATERIAL_FLOOR, addMaterialsTV } from "./setup/materials";
import { FLOOR_Y, SPOTLIGHTS, FLOOR_LIGHTS, spotPosition, spotTarget } from "./setup/lights";
import { rotateY } from "./transforms";
import { LIGHT_SPOT } from "PotatoEngine/src/lights/Light";
import { SHADER_PROGRAM_CONCRETE, SHADER_PROGRAM_TV_DANCER, addProgramsTV } from "./setup/programs";
import { buildCylinderDancer } from "../../dancer/model";
import { addTVSculpture, RENDER_PASS_TV } from "./tvSculpture";

export const SCENE_TV = "SCENE_TV";
export const SCENE_TV_PREVIEW = "SCENE_TV_PREVIEW";

// the platform: its width and depth, and where its center is front to back
const PLATFORM_SIZE = 26;
const PLATFORM_Z = -4;

// how fast the floor lights turn about the dancer, in radians a second: one turn every 4 seconds (about 1.57)
const FLOOR_LIGHTS_SPEED = 2 * Math.PI / 4;

let actors = {};

/**
 * Register the TV scene into the scene
 * @param {Scene} scene
 */
export function registerSceneTV(scene) {
  addProgramsTV(scene);
  addMaterialsTV(scene);
  addTVSculpture(scene, { position: [0, FLOOR_Y, -10], scale: 2, turn: -0.3 });

  scene.registerSceneState(SCENE_TV, {
    background: rgba(0, 0, 0, 0),
    rotationX: 0,
    rotationY: 0,
    setup: () => ({
      objects: buildSceneObjects("game"),
      lights: buildSceneLights(),
    }),
    onEnter,
    update,
    onExit: (scene)=>{
      if(scene.scoreKeeper) {
        scene.scoreKeeper.stop()
      }
      scene.setRenderPassEnabled(RENDER_PASS_TV, false);
    },
    passes: {
      [RENDER_PASS_BASIC]: true,
      [RENDER_PASS_TRANSPARENT]: false,
      [RayRenderPass.RENDER_PASS_RAY]: false,
      [RENDER_PASS_TV]: true,
    },
  });

  scene.registerSceneState(SCENE_TV_PREVIEW, {
    background: rgba(0, 0, 0, 0),
    rotationX: 0,
    rotationY: 0,
    setup: () => ({
      objects: buildSceneObjects("preview"),
      lights: buildSceneLights(),
    }),
    onEnter: onEnterPreview,
    update,
    onExit: (scene) => scene.setRenderPassEnabled(RENDER_PASS_TV, false),
    passes: {
      [RENDER_PASS_BASIC]: true,
      [RENDER_PASS_TRANSPARENT]: false,
      [RayRenderPass.RENDER_PASS_RAY]: false,
      [RENDER_PASS_TV]: true,
    },
  });
}

/**
 * build objects for the TV scene: the floor and the dancer
 * (the TVs are drawn by their own render pass, see tvSculpture.js)
 */
function buildSceneObjects(mode) {
  const items = [];

  // a square platform, big enough for the dancer and the TVs
  const floor = generateGridObject("floor", rgb(185, 185, 180), 1, PLATFORM_SIZE, {
    y_c: FLOOR_Y,
    z_c: PLATFORM_Z,
  });

  items.push({
    object: floor,
    programLabel: SHADER_PROGRAM_CONCRETE,
    materialLabel: TV_MATERIAL_FLOOR,
  });

  actors[mode] = buildCylinderDancer({
    materialLabel: TV_MATERIAL_DANCER,
    programLabel: SHADER_PROGRAM_TV_DANCER,
  });

  items.push({
    object: actors[mode].torso,
    programLabel: SHADER_PROGRAM_TV_DANCER,
    materialLabel: TV_MATERIAL_DANCER,
    options: { addChildren: true },
  });

  return items;
}

/**
 * build the lights: the spotlights in setup/lights.js
 */
function buildSceneLights() {
  return SPOTLIGHTS.map(({ color, intensity, cutoff, softness }, i) =>
    new Light(`tvSpot${i}`, [0, 0, 0], {   // position and direction are set every frame in update()
      type: LIGHT_SPOT,
      color: rgb(255 * color[0], 255 * color[1], 255 * color[2]),
      intensity,
      cutoff,
      spotExponent: softness,   // the TV scene's shaders read this as the softness of the edge
      // HW5's lights don't fade with distance; attC isn't 0 because the engine's light culling divides by it
      attB: 0,
      attC: 0.0001,
    }));
}

/**
 * Update function to call every render (this is the scene).
 * Animate FLOOR_LIGHTS.matrix here; the lights are then moved to match.
 * @param {number} dt change in time since last frame
 */
function update(dt) {
  // turn the floor lights about the dancer: starting at 20 degrees, FLOOR_LIGHTS_SPEED radians a second
  // (this.time is in milliseconds since the scene started, the same clock as u_time)
  FLOOR_LIGHTS.matrix = rotateY(20 * Math.PI / 180 + this.time / 1000 * FLOOR_LIGHTS_SPEED);

  // move the engine lights to where the spotlights are this frame (the TV pass does its own)
  SPOTLIGHTS.forEach((spot, i) => {
    const light = this.getLight(`tvSpot${i}`);
    const p = spotPosition(spot), t = spotTarget(spot);
    light.position = p;
    light.direction = [t[0] - p[0], t[1] - p[1], t[2] - p[2]];
  });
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
  scene.camera.x = 0;
  scene.camera.y = -2;
  scene.camera.z = -30;
  scene.camera.yaw = 0;
  scene.camera.pitch = 0;
  scene.camera.free = false;
  scene.background = rgb(0, 0, 0);
}

/**
 * function to run when we enter the preview
 * @param {Scene} scene
 */
function onEnterPreview(scene) {
  if (scene.userPoseCanvas && scene.videoPoseCanvas) {
    scene.videoPoseCanvas.dancer = actors["preview"];
    scene.userPoseCanvas.dancer = undefined;
  }
  scene.camera.x = 0;
  scene.camera.y = -2;
  scene.camera.z = -30;
  scene.camera.yaw = 0;
  scene.camera.pitch = 0;
  scene.background = rgb(0, 0, 0);
}
