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
  RENDER_PASS_SKY,
  RENDER_PASS_TRANSPARENT,
} from "PotatoEngine/src/renderers";
import { LIGHT_DIRECTIONAL } from "PotatoEngine/src/lights/Light";
import { SHADER_PROGRAM_PHONG } from "../../setup/programs";

import { loadOBJ } from "PotatoEngine/src/objects/loaders";
import { buildCylinderDancer } from "../../dancer/model";
import {
  TEAPOT_MATERIAL_CERAMIC,
  TEAPOT_MATERIAL_PATTERN,
  TEAPOT_MATERIAL_PATTERN_ADJUSTED,
} from "./setup";

export const SCENE_TEAPOT_VOID = "SCENE_TEAPOT_VOID";
export const SCENE_TEAPOT_VOID_PREVIEW = "SCENE_TEAPOT_VOID_PREVIEW";

const CAMERA_RADIUS = Math.hypot(4 - 0.2, 11 - 4);
const ROTATION_RATE = 10000;
const TEAPOT_COUNT = [12, 18, 24];

// maybe will be more robust this way
let actors = {};

/**
 * Register the simple scene into the scene
 * @param {Scene} scene
 */
export function registerSceneTeapot(scene) {
  scene.registerSceneState(SCENE_TEAPOT_VOID, {
    background: rgb(0, 0, 0),
    setup: () => buildScene("game"),
    onEnter: (scene) => onEnter(scene, "game"),
    onExit: (scene) => {
      if (scene.scoreKeeper) {
        scene.scoreKeeper.stop();
        scene.camera.fov = 0.6; // reset to default fov
      }
    },
    passes: {
      [RENDER_PASS_BASIC]: true,
      [RENDER_PASS_TRANSPARENT]: false,
      [RayRenderPass.RENDER_PASS_RAY]: false,
      //[RENDER_PASS_SKY]: false,
    },
  });

  scene.registerSceneState(SCENE_TEAPOT_VOID_PREVIEW, {
    background: rgb(0, 0, 0),
    setup: () => buildScene("preview"),
    onEnter: (scene) => onEnter(scene, "preview"),
    passes: {
      [RENDER_PASS_BASIC]: true,
      [RENDER_PASS_TRANSPARENT]: false,
      [RayRenderPass.RENDER_PASS_RAY]: false,
      //[RENDER_PASS_SKY]: false,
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
  function update(dt) {}

  /**
   * Update function to call every render for the preview
   *
   * @param {number} dt change in time since last frame
   */
  function updatePreview(dt) {}
}

/**
 * Build the dancer and surrounding teapots.
 *
 * @param {"game"|"preview"} mode
 */
function buildScene(mode) {
  const objects = [];

  let headTeapot = loadOBJ("utah_teapot");
  headTeapot.generateColors(rgb(255, 255, 255));
  headTeapot = headTeapot.toSceneObject("TEAPOT_HEAD", SceneObject, {
    materialLabel: TEAPOT_MATERIAL_PATTERN_ADJUSTED,
    materialLabelSecondary: TEAPOT_MATERIAL_CERAMIC,
    programLabel: SHADER_PROGRAM_PHONG,
  });
  headTeapot.position = [0, -0.5, 0];
  headTeapot.scale = [0.6, 0.8, 0.6];

  const dancer = buildCylinderDancer({
    materialLabel: TEAPOT_MATERIAL_PATTERN,
    materialLabelSecondary: TEAPOT_MATERIAL_CERAMIC,
    programLabel: SHADER_PROGRAM_PHONG,
    headItem: headTeapot,
  });

  dancer.torso.position = [0, 0, 0];
  // dancer.torso.scale = [0.85, 0.85, 0.85];

  objects.push({
    object: dancer.torso,
    programLabel: SHADER_PROGRAM_PHONG,
    materialLabel: TEAPOT_MATERIAL_CERAMIC,
    options: { addChildren: true },
  });

  let index = 0;

  for (let ring = 0; ring < TEAPOT_COUNT.length; ring++) {
    const count = TEAPOT_COUNT[ring];
    const radius = 5.5 + ring * 6;

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + ring * 0.2;

      let teapot = loadOBJ("utah_teapot");
      teapot.generateColors(rgb(255, 255, 255));
      teapot = teapot.toSceneObject(`FLOATING_TEAPOT_${index++}`, SceneObject, {
        // materialLabel: TEAPOT_MATERIAL_CERAMIC,
        materialLabel: TEAPOT_MATERIAL_PATTERN_ADJUSTED,
        materialLabelSecondary: TEAPOT_MATERIAL_CERAMIC,
        programLabel: SHADER_PROGRAM_PHONG,
      });

      const position = [
        Math.cos(angle) * radius,
        Math.sin(i * 2.4 + ring) * (7 + ring),
        Math.sin(angle) * radius,
      ];

      const scale = 0.45 + ((i + ring) % 4) * 0.07;

      teapot.position = position;
      teapot.scale = [scale, scale, scale];
      teapot.rotation = [
        Math.sin(i) * 0.3,
        angle + Math.PI / 2,
        Math.cos(i) * 0.3,
      ];

      animateTeapot(teapot, i + ring * count);

      objects.push(teapot);
    }
  }

  actors[mode] = dancer;

  return {
    objects,
    lights: buildSceneLights(),
  };
}

/**
 * build lights for our simple scene
 *
 * NOTE: in a ray traced scene, lights are objects so use buildSimpleSceneObjects instead
 */
function buildSceneLights() {
  return [
    new Light("teapotVoidKey", [0, 8, -4], {
      type: LIGHT_DIRECTIONAL,
      direction: [-0.4, -1, 0.3],
    }),

    new Light("teapotVoidRim", [0, 5, 8], {
      type: LIGHT_DIRECTIONAL,
      direction: [0.4, -0.4, -1],
    }),
  ];
}

/**
 * function to run when we enter this scene
 * @param {Scene} scene
 */
function onEnter(scene, mode) {
  if (scene.videoPoseCanvas && scene.userPoseCanvas && scene.scoreKeeper) {
    if (mode === "preview") {
      scene.userPoseCanvas.dancer = undefined;
      scene.videoPoseCanvas.dancer = actors[mode];
    } else {
      scene.videoPoseCanvas.resetDancer();
      scene.userPoseCanvas.dancer = actors[mode];
      scene.scoreKeeper.start();
    }
  }

  scene.background = rgb(4, 3, 10);
  scene.camera.free = false;

  if (mode === "preview") {
    scene.camera.x = 0;
    scene.camera.y = 0;
    scene.camera.z = -20;
    scene.camera.fov = 0.8;
    scene.camera.yaw = 0.035;
    scene.camera.pitch = 0.025;
  } else {
    scene.camera.x = 0;
    scene.camera.y = 0;
    scene.camera.z = -22;
    scene.camera.fov = 0.8;
    scene.camera.yaw = 0;
    scene.camera.pitch = -0.04;
  }
}

/**
 * Add a floating animation to a teapot.
 *
 * The animation is handled by the SceneObject itself.
 */
function animateTeapot(teapot, index) {
  const basePosition = [...teapot.position];
  const baseRotation = [...teapot.rotation];

  const phase = index * 1.618;
  const bobAmount = 0.15 + (index % 4) * 0.07;
  const driftAmount = 0.1 + (index % 3) * 0.05;
  const spin = (index % 2 === 0 ? 1 : -1) * 0.12;

  teapot.setUpdateCB(function (dt, scene) {
    const t = scene.time / 1000 + phase;

    this.position = [
      basePosition[0] + Math.sin(t * 0.4) * driftAmount,
      basePosition[1] + Math.sin(t) * bobAmount,
      basePosition[2] + Math.cos(t * 0.4) * driftAmount,
    ];

    this.rotation = [
      baseRotation[0] + Math.sin(t * 0.5) * 0.08,
      baseRotation[1] + t * spin,
      baseRotation[2] + Math.cos(t * 0.6) * 0.08,
    ];
  });
}
