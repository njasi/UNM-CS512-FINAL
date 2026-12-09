import { RayObject } from "PotatoEngine/src/objects";
import { SHADER_PROGRAM_RAY } from "../setup/programs";
import { Scene } from "PotatoEngine";
import { buildCylinderDancer } from "../dancer/model";
import { rgba } from "PotatoEngine/src/util/color";
import {
  RayMaterial,
  RayTextureDescriptor,
  TD,
} from "PotatoEngine/src/materials";
import {
  RayRenderPass,
  RENDER_PASS_BASIC,
  RENDER_PASS_SKY,
  RENDER_PASS_TRANSPARENT,
} from "PotatoEngine/src/renderers";

export const SCENE_STAGE = "SCENE_STAGE";
export const SCENE_STAGE_PREVIEW = "SCENE_STAGE_PREVIEW"
export const RAY_MAT_GLASS = "RAY_MAT_GLASS";
export const RAY_MAT_SPOTLIGHT = "RAY_MAT_SPOTLIGHT";
export const RAY_MAT_DANCER = "RAY_MAT_DANCER";
export const RAY_MAT_STAGE = "RAY_MAT_STAGE";
export const RAY_MAT_SEATS = "RAY_MAT_SEATS";
export const RAY_MAT_WALL = "RAY_MAT_WALL";
export const RAY_MAT_FLOOR = "RAY_MAT_FLOOR";
export const RAY_MAT_HOUSING = "RAY_MAT_HOUSING";
const RAY_MAT_STICK = (i) => `RAY_MAT_STICK_${i}`;

const SPOTLIGHT_POWER = 2.5;
const SPOTLIGHT_COLOR = [1, 1, 1];
const LIGHT_STICK_COUNT = 24;
const LIGHT_STICK_POWER = 0.12;

let actors = {};
let glassBall;
let spotlightMaterial;
const sticks = [];

const PI = Math.PI;

// world position of a point in a cube's local (unit cube) space
function cubeLocalToWorld(cube, local) {
  const [a, b, g] = cube.rotation;
  const [sx, sy, sz] = cube.scale;
  const x = local[0] * sx, y = local[1] * sy, z = local[2] * sz;
  // Rx
  const y1 = y * Math.cos(a) - z * Math.sin(a);
  const z1 = y * Math.sin(a) + z * Math.cos(a);
  // Ry
  const x2 = x * Math.cos(b) + z1 * Math.sin(b);
  const z2 = -x * Math.sin(b) + z1 * Math.cos(b);
  // Rz
  const x3 = x2 * Math.cos(g) - y1 * Math.sin(g);
  const y3 = x2 * Math.sin(g) + y1 * Math.cos(g);
  return [
    cube.position[0] + x3,
    cube.position[1] + y3,
    cube.position[2] + z2,
  ];
}

/**
 * Register the stage scene into the scene
 * @param {Scene} scene
 */
export function registerSceneStage(scene) {
  scene.registerSceneState(SCENE_STAGE, {
    background: rgba(0, 0, 0, 1),
    rotationX: 0,
    rotationY: 0,
    setup: () => ({
      objects: buildSceneObjects("game"),
      lights: buildSceneLights(),
    }),
    onExit:(scene)=>{
      if(scene.scoreKeeper) {
        scene.scoreKeeper.stop()
      }
      scene.getRenderPass(RENDER_PASS_SKY).enabled = true
      scene.camera.fov = 0.6
    },
    onEnter:(scene)=>{onEnter(scene, "game")},
    update,
    passes: {
      [RENDER_PASS_BASIC]: false,
      [RENDER_PASS_TRANSPARENT]: false,
      [RayRenderPass.RENDER_PASS_RAY]: true,
      [RENDER_PASS_SKY]: false,
    },
  });

  scene.registerSceneState(SCENE_STAGE_PREVIEW, {
    background: rgba(0, 0, 0, 1),
    rotationX: 0,
    rotationY: 0,
    setup: () => ({
      objects: buildSceneObjects("preview"),
      lights: buildSceneLights(),
    }),
    onEnter:(scene)=>{onEnter(scene, "preview")},
    onExit:(scene)=>{
      scene.getRenderPass(RENDER_PASS_SKY).enabled = true
      scene.camera.fov = 0.6
    },
    update,
    passes: {
      [RENDER_PASS_BASIC]: false,
      [RENDER_PASS_TRANSPARENT]: false,
      [RayRenderPass.RENDER_PASS_RAY]: true,
      [RENDER_PASS_SKY]: false,
    },
  });

  const mat = (label, color, extra = {}) =>
    new RayMaterial(label, { ka: color, kd: color, ks: color, ...extra });

  spotlightMaterial = mat(RAY_MAT_SPOTLIGHT, SPOTLIGHT_COLOR);

  const materials = [
    spotlightMaterial,
    new RayMaterial(RAY_MAT_GLASS, {
      ka: [0.1, 0.1, 0.1],
      kd: [0.88, 0.96, 0.98],
      ks: [1, 1, 1],
      refractiveIndex: 1.5,
    }),
    mat(RAY_MAT_DANCER, [1, 0.1, 0.1]),
    mat(RAY_MAT_STAGE, [0.1, 0.1, 0.1]),
    mat(RAY_MAT_SEATS, [0.2, 0.2, 0.2]),
    mat(RAY_MAT_WALL, [0, 0, 0.01]),
    mat(RAY_MAT_HOUSING, [0, 0, 0]), // spotlight torus

    // checker floor
    new RayMaterial(RAY_MAT_FLOOR, {
      ka: [0.1, 0.1, 0.1],
      kd: [1, 1, 1],
      ks: [0.3, 0.3, 0.3],
      reflectivity: 0.15,
      textureInformation: [
        new RayTextureDescriptor(
          TD.SOURCE_FUNCTION,
          TD.BLEND_NORMAL,
          TD.TEXTURE_ALBEDO,
          0,
        ),
      ],
    }),
  ];

  // one material per light stick, random color between cyan and pink
  for (let i = 0; i < LIGHT_STICK_COUNT; i++) {
    const t = Math.random();1
    const color = [
      0.1 + (1.0 - 0.1) * t,
      0.8 + (0.2 - 0.8) * t,
      1.0 + (0.8 - 1.0) * t,
    ];
    materials.push(mat(RAY_MAT_STICK(i), color));
  }

  const rayPass = scene.getRenderPass(RayRenderPass.RENDER_PASS_RAY);
  for (const material of materials) {
    scene.addMaterial(material, SHADER_PROGRAM_RAY);
    // make sure raypass actually has the material
    if (!rayPass.materialMap.has(material.label)) {
      rayPass.addMaterial(material);
    }
  }
}

/**
 * build objects for our scene
 *
 * NOTE: in a ray traced scene, lights are also objects
 */
function buildSceneObjects(mode) {
  const passes = [RayRenderPass.RENDER_PASS_RAY];
  const entries = [];

  const add = (object, materialLabel) => {
    object.materialLabel = materialLabel;
    entries.push({ object, programLabel: SHADER_PROGRAM_RAY, materialLabel });
    return object;
  };

  const cube = (label, materialLabel, position, rotation, scale) =>
    add(
      new RayObject(label, RayObject.OBJECT_TYPE_CUBE, {
        halfSize: 0.5,
        position,
        rotation,
        scale,
        materialLabel,
        passes,
      }),
      materialLabel,
    );

  // stage
  cube("stageBack", RAY_MAT_STAGE, [0, -1.8, -13], [0, 0, 0], [3, 0.4, 6]);
  cube("stageFront", RAY_MAT_STAGE, [0, -1.8, -7], [0, 0, 0], [6, 0.4, 6]);

  const seats = [
    // right seating
    cube("seatsRight", RAY_MAT_SEATS, [7.5, -1.5, -9], [PI, 0.00159, -2.24159], [3, 1, 10]),
    // left angled
    cube("seatsLeftAngled", RAY_MAT_SEATS, [-5, -1.5, -1], [-0.6641, 0.4549, -1.05928], [3, 1, 6]),
    // left seating
    cube("seatsLeft", RAY_MAT_SEATS, [-7.5, -1.5, -9], [0, 0, -0.9], [3, 1, 10]),
    // right angled
    cube("seatsRightAngled", RAY_MAT_SEATS, [5, -1.5, -1], [-2.47594, 0.45568, -2.08163], [3, 1, 6]),
    // back seating
    cube("seatsBack", RAY_MAT_SEATS, [0, -1.5, 1.5], [-1.56978, 0.6708, -1.57016], [3, 0.5, 4]),
  ];

  // walls
  cube("wallBack", RAY_MAT_WALL, [0, 0, -18], [0, 0, 0], [1000, 100, 0.5]);
  cube("wallFront", RAY_MAT_WALL, [0, 0, 10], [0, 0, 0], [1000, 100, 0.5]);
  cube("wallRight", RAY_MAT_WALL, [10, 0, 0], [0, 0, 0], [0.5, 100, 1000]);
  cube("wallLeft", RAY_MAT_WALL, [-10, 0, 0], [0, 0, 0], [0.5, 100, 1000]);

  // floor
  add(
    new RayObject("floor", RayObject.OBJECT_TYPE_PLANE, {
      position: [0, -2, 0],
      width: -1,
      depth: -1,
      uvScale: 10,
      materialLabel: RAY_MAT_FLOOR,
      passes,
    }),
    RAY_MAT_FLOOR,
  );

  // spotlights are a sphere light inside a stretched torus
  const housing = (label, position, rotation) =>
    add(
      new RayObject(label, RayObject.OBJECT_TYPE_TORUS, {
        radius: 0.4,
        radiusMinor: 0.1,
        position,
        rotation,
        scale: [1, 7.5, 1],
        materialLabel: RAY_MAT_HOUSING,
        passes,
      }),
      RAY_MAT_HOUSING,
    );

  // toruses
  housing("spotHousingLeft", [-2.2, 3.5, -3], [-1.893, 0.9708, 1.56963]);
  housing("spotHousingRight", [2.2, 3.5, -3], [1.89018, 0.9708, 1.56963]);

  for (const [label, x] of [["spotLeft", -2.2], ["spotRight", 2.2]]) {
    add(
      new RayObject(label, RayObject.OBJECT_TYPE_SPHERE, {
        position: [x, 3.6, -3],
        radius: 0.3,
        light: true,
        lightPower: SPOTLIGHT_POWER,
        materialLabel: RAY_MAT_SPOTLIGHT,
        passes,
      }),
      RAY_MAT_SPOTLIGHT,
    );
  }

  // ---- light sticks, scattered over the 5 seating cubes ----
  sticks.length = 0;
  for (let i = 0; i < LIGHT_STICK_COUNT; i++) {
    const seat = seats[i % 5];
    const local = [
      Math.random() * 0.8 - 0.2,
      0.75,
      Math.random() * 0.8,
    ];
    const p = cubeLocalToWorld(seat, local);
    const obj = add(
      new RayObject(`lightStick${i}`, RayObject.OBJECT_TYPE_SPHERE, {
        position: p,
        radius: 0.12,
        light: true,
        lightPower: LIGHT_STICK_POWER,
        materialLabel: RAY_MAT_STICK(i),
        passes,
      }),
      RAY_MAT_STICK(i),
    );
    sticks.push({ obj, baseY: p[1], phase: Math.random() * 6.28 });
  }

  actors[mode] = buildCylinderDancer({
    ray: true,
    programLabel: SHADER_PROGRAM_RAY,
    materialIndex: -2,
    materialLabel: RAY_MAT_GLASS,
  });
  actors[mode].torso.position = [0, 0, -5];
  actors[mode].torso.scale = [0.25, 0.25, 0.25];
  entries.push({
    object: actors[mode].torso,
    programLabel: SHADER_PROGRAM_RAY,
    materialLabel: RAY_MAT_GLASS,
    options: { addChildren: true },
  });

  return entries;
}

/**
 * NOTE: in a ray traced scene, lights are objects so use buildSceneObjects instead
 */
function buildSceneLights() {
  return [];
}

/**
 * function to run when we enter this scene
 * @param {Scene} scene
 */
function onEnter(scene, mode) {
  if(scene.userPoseCanvas )
  if(mode === "preview") {
    if (scene.videoPoseCanvas && scene.userPoseCanvas) {
      scene.userPoseCanvas.dancer = undefined
      scene.videoPoseCanvas.dancer = actors["preview"];
    }
  } else {
    if (scene.videoPoseCanvas && scene.userPoseCanvas && scene.scoreKeeper) {
      scene.videoPoseCanvas.resetDancer();
      scene.userPoseCanvas.dancer = actors["game"];
      scene.scoreKeeper.start()
    }
  }

  scene.camera.x = -2;
  scene.camera.y = -1.5;
  scene.camera.z = -8;

  scene.camera.yaw = 0;
  scene.camera.pitch = 0;
  scene.camera.fov = 1.5;
}

/**
 * Update function to call every render
 *
 * NOTE: this is in addition to the main scene callback
 *
 * @param {number} dt change in time since last frame
 */
function update(dt) {
  const t = performance.now() / 1000;

  // light sticks bop up and down
  for (const s of sticks) {
    s.obj.position[1] = s.baseY + Math.sin(t * 7 + s.phase) * 0.1;
  }
}