// Modern scene: the pirate scene with everything taken out but the dancer and the light.
// Plain white dancer, the pirate scene's light, and the camera stays put.
// The light slowly wanders around the dancer (vvvvStyleWanderer), always pointing at it.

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
import {
  mat4Identity,
  mat4Translate,
  mat4RotateX,
  mat4RotateY,
  mat4RotateZ,
  transformPoint,
} from "PotatoEngine/src/util/transformations";

export const SCENE_MODERN = "SCENE_MODERN";
export const SCENE_MODERN_PREVIEW = "SCENE_MODERN_PREVIEW";

export const MODERN_MATERIAL_DANCER = "MODERN_MATERIAL_DANCER";

// where the dancer is; the lights always point here
const DANCER = [0, 0, 0];

// The lights before the wanderer moves them. Each gets its own wanderer (seed), so they drift independently.
// The pirate light pointed along [-1, -1, 0]; from [10, 10, 0] it points at the dancer the same way.
const LIGHTS = [
  { label: "sampleLight", position: [10, 10, 0], seed: 0 },
];

// how the lights wander: moved up to WANDER_TRANSLATE units each way on x, y and z, turned up to WANDER_ROTATE
// radians each way about the dancer, at WANDER_SPEED (the noise reaches a new random value about every 6 seconds)
const WANDER_TRANSLATE = [8, 8, 8];
const WANDER_ROTATE = 0.6;
const WANDER_SPEED = 0.16;

let actors = {};

/**
 * Register the modern scene into the scene
 * @param {Scene} scene
 */
export function registerSceneModern(scene) {
  // plain white: the engine phong shader's default material values
  scene.addMaterial(
    generateMaterial(MODERN_MATERIAL_DANCER, {
      ka: [0.2, 0.2, 0.2],
      kd: [0.8, 0.8, 0.8],
      ks: [0, 0, 0],
      specularExp: 1,
    }),
    SHADER_PROGRAM_PHONG,
  );

  scene.registerSceneState(SCENE_MODERN, {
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
    },
    passes: {
      [RENDER_PASS_BASIC]: true,
      [RENDER_PASS_TRANSPARENT]: false,
      [RayRenderPass.RENDER_PASS_RAY]: false,
    },
  });

  scene.registerSceneState(SCENE_MODERN_PREVIEW, {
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
 * build objects for the modern scene: just the dancer
 */
function buildSceneObjects(mode) {
  const items = [];

  actors[mode] = buildCylinderDancer({
    materialLabel: MODERN_MATERIAL_DANCER,
    programLabel: SHADER_PROGRAM_PHONG,
  });

  items.push({
    object: actors[mode].torso,
    programLabel: SHADER_PROGRAM_PHONG,
    materialLabel: MODERN_MATERIAL_DANCER,
    options: { addChildren: true },
  });

  return items;
}

/**
 * build lights for the modern scene: the pirate scene's light
 * (where it is and where it points are set every frame in update())
 */
function buildSceneLights() {
  return LIGHTS.map(({ label }) => new Light(label, [0, 5, 0], {
    type: LIGHT_DIRECTIONAL,
    direction: [-1, -1, 0],
  }));
}

//noise based, imitation vvvv wanderer
/**
 * vvvvStyleWanderer: a 3D point that drifts slowly and smoothly around, each of x, y, z about -1..1,
 * like vvvv's Wanderer node with a high smooth value. Each axis is smooth 1D noise running along
 * time * speed; seed gives each wanderer its own path.
 * @param {number} time seconds (the same clock as u_time)
 * @param {number} speed how fast it wanders
 * @param {number} seed
 * @returns {number[]} x, y, z
 */
export function vvvvStyleWanderer(time, speed, seed = 0) {
  const t = time * speed;
  return [smoothNoise(t, seed * 3), smoothNoise(t, seed * 3 + 1), smoothNoise(t, seed * 3 + 2)];
}

// Smooth 1D noise (Perlin style), about -1..1: a random slope at every whole number,
// blended between them with a quintic curve so it has no corners
function smoothNoise(x, seed) {
  const slope = (n) => {
    const h = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
    return (h - Math.floor(h)) * 2 - 1;
  };
  const i = Math.floor(x), f = x - i;
  const fade = f * f * f * (f * (f * 6 - 15) + 10);
  const a = slope(i) * f, b = slope(i + 1) * (f - 1);
  return 2 * (a + fade * (b - a));
}

/**
 * One light's wander matrix: a translation from one wanderer and a rotation about the dancer
 * from another (translate * rotateY * rotateX * rotateZ)
 * @param {number} time seconds
 * @param {number} seed the light's seed
 * @returns {Float32Array}
 */
function wanderMatrix(time, seed) {
  const move = vvvvStyleWanderer(time, WANDER_SPEED, seed);
  const turn = vvvvStyleWanderer(time, WANDER_SPEED, seed + 10);
  let m = mat4Translate(mat4Identity(), move.map((v, i) => v * WANDER_TRANSLATE[i]));
  m = mat4RotateY(m, turn[1] * WANDER_ROTATE);
  m = mat4RotateX(m, turn[0] * WANDER_ROTATE);
  m = mat4RotateZ(m, turn[2] * WANDER_ROTATE);
  return m;
}

/**
 * Update function to call every render (this is the scene): move each light by its wander matrix,
 * and point it at the dancer again
 * @param {number} dt change in time since last frame
 */
function update(dt) {
  const time = this.time / 1000;   // seconds since the scene started, the same clock as u_time
  for (const { label, position, seed } of LIGHTS) {
    const light = this.getLight(label);
    const p = transformPoint(position, wanderMatrix(time, seed));
    light.position = p;
    light.direction = [DANCER[0] - p[0], DANCER[1] - p[1], DANCER[2] - p[2]];
  }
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
    scene.userPoseCanvas.dancer = undefined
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
