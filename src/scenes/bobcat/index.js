// Bobcat scene: plain like Madrone (the dancer and one light, the camera stays put),
// with a green dancer and one green light that pulses at 125 bpm (a scaled sine, so it swells, never cuts out).

import { Scene } from "PotatoEngine";
import { Light } from "PotatoEngine/src/lights";
import { rgb, rgba } from "PotatoEngine/src/util/color";
import {
  RayRenderPass,
  RENDER_PASS_BASIC,
  RENDER_PASS_TRANSPARENT,
} from "PotatoEngine/src/renderers";
import { LIGHT_DIRECTIONAL } from "PotatoEngine/src/lights/Light";
import { generateMaterial } from "PotatoEngine/src/materials/common";
import { SHADER_PROGRAM_PHONG } from "../../setup/programs";
import { buildCylinderDancer } from "../../dancer/model";
import { generateGridObject } from "PotatoEngine/src/objects";

export const SCENE_BOBCAT = "SCENE_BOBCAT";
export const SCENE_BOBCAT_PREVIEW = "SCENE_BOBCAT_PREVIEW";

export const BOBCAT_MATERIAL_DANCER = "BOBCAT_MATERIAL_DANCER";
export const BOBCAT_MATERIAL_FLOOR = "BOBCAT_MATERIAL_FLOOR";

const FLOOR_Y = -4.4; // the cylinder dancer's feet (same as the TV scene)
const FLOOR_SIZE = 8;

const LIGHT = "bobcatLight";
const LIGHT2 = "bobcatLight2"; // the other side, a little more yellow, on a cos

// the pulse: brightness goes from PULSE_MIN to PULSE_MAX and back once per beat
const BPM = 125;
const PULSE_MIN = 0.3;
const PULSE_MAX = 1.0;

let actors = {};

/**
 * Register the bobcat scene into the scene
 * @param {Scene} scene
 */
export function registerSceneBobcat(scene) {
  // plain green
  scene.addMaterial(
    generateMaterial(BOBCAT_MATERIAL_DANCER, {
      ka: [0, 0.2, 0],
      kd: [0, 1, 0],
      ks: [0, 0, 0],
      specularExp: 1,
    }),
    SHADER_PROGRAM_PHONG,
  );

  // the floor: the default phong, white, lit, no specular
  scene.addMaterial(
    generateMaterial(BOBCAT_MATERIAL_FLOOR, {
      ka: [0.2, 0.2, 0.2],
      kd: [0.8, 0.8, 0.8],
      ks: [0, 0, 0],
      specularExp: 1,
    }),
    SHADER_PROGRAM_PHONG,
  );

  scene.registerSceneState(SCENE_BOBCAT, {
    background: rgba(0, 0, 0, 0),
    rotationX: 0,
    rotationY: 0,
    setup: () => ({
      objects: buildSceneObjects("game"),
      lights: buildSceneLights(),
    }),
    onEnter,
    update,
    onExit: (scene) => {
      if (scene.scoreKeeper) {
        scene.scoreKeeper.stop();
      }
    },
    passes: {
      [RENDER_PASS_BASIC]: true,
      [RENDER_PASS_TRANSPARENT]: false,
      [RayRenderPass.RENDER_PASS_RAY]: false,
    },
  });

  scene.registerSceneState(SCENE_BOBCAT_PREVIEW, {
    background: rgba(0, 0, 0, 0),
    rotationX: 0,
    rotationY: 0,
    setup: () => ({
      objects: buildSceneObjects("preview"),
      lights: buildSceneLights(),
    }),
    onEnter: onEnterPreview,
    update,
    passes: {
      [RENDER_PASS_BASIC]: true,
      [RENDER_PASS_TRANSPARENT]: false,
      [RayRenderPass.RENDER_PASS_RAY]: false,
    },
  });
}

/**
 * the floor: a white FLOOR_SIZE square under the dancer
 */
function buildFloor() {
  return generateGridObject("bobcatFloor", rgb(255, 255, 255), 1, FLOOR_SIZE, { y_c: FLOOR_Y });
}

/**
 * build objects for the bobcat scene: the floor and the dancer
 */
function buildSceneObjects(mode) {
  actors[mode] = buildCylinderDancer({
    materialLabel: BOBCAT_MATERIAL_DANCER,
    programLabel: SHADER_PROGRAM_PHONG,
  });

  return [
    {
      object: buildFloor(),
      programLabel: SHADER_PROGRAM_PHONG,
      materialLabel: BOBCAT_MATERIAL_FLOOR,
    },
    {
      object: actors[mode].torso,
      programLabel: SHADER_PROGRAM_PHONG,
      materialLabel: BOBCAT_MATERIAL_DANCER,
      options: { addChildren: true },
    },
  ];
}

/**
 * build lights for the bobcat scene: one green light, where Madrone's light starts
 */
function buildSceneLights() {
  return [
    new Light(LIGHT, [10, 10, 0], {
      type: LIGHT_DIRECTIONAL,
      direction: [-1, -1, 0],
      color: [0, 1, 0],
      intensity: PULSE_MAX,
    }),
    new Light(LIGHT2, [-10, 10, 0], {
      type: LIGHT_DIRECTIONAL,
      direction: [1, -1, 0],
      color: [0.25, 1, 0],
      intensity: PULSE_MAX,
    }),
  ];
}

/**
 * Update function to call every render (this is the scene): pulse the light
 * @param {number} dt change in time since last frame
 */
function update(dt) {
  const time = this.time / 1000; // seconds since the scene started
  const wave = 0.5 + 0.5 * Math.sin(2 * Math.PI * (BPM / 60) * time); // 0..1, once per beat
  this.getLight(LIGHT).intensity = PULSE_MIN + (PULSE_MAX - PULSE_MIN) * wave;
  const wave2 = 0.5 + 0.5 * Math.cos(2 * Math.PI * (BPM / 60) * time); // same, with cos
  this.getLight(LIGHT2).intensity = PULSE_MIN + (PULSE_MAX - PULSE_MIN) * wave2;
}

/**
 * function to run when we enter this scene
 * @param {Scene} scene
 */
function onEnter(scene) {
  if (scene.videoPoseCanvas && scene.userPoseCanvas && scene.scoreKeeper) {
    scene.videoPoseCanvas.resetDancer();
    scene.userPoseCanvas.dancer = actors["game"];
    scene.scoreKeeper.start();
  }
  scene.camera.x = -6; // dancer roughly on the left third line
  scene.camera.y = -1;
  scene.camera.z = -25;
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
  if (scene.videoPoseCanvas && scene.userPoseCanvas) {
    scene.userPoseCanvas.dancer = undefined;
    scene.videoPoseCanvas.dancer = actors["preview"];
  }
  scene.camera.x = 0;
  scene.camera.y = -1;
  scene.camera.z = -25;
  scene.camera.yaw = 0;
  scene.camera.pitch = 0;
  scene.camera.free = false;
  scene.background = rgb(0, 0, 0);
}
