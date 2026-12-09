import { RayObject } from "PotatoEngine/src/objects";
import {
  generateCube,
  generateSphere,
} from "PotatoEngine/src/objects/primitives";
import { Light } from "PotatoEngine/src/lights";
import { rgb } from "PotatoEngine/src/util/color";
import { RayMaterial } from "PotatoEngine/src/materials";
import { generateMaterial } from "PotatoEngine/src/materials/common";
import { RayRenderPass, RENDER_PASS_BASIC } from "PotatoEngine/src/renderers";
import { SHADER_PROGRAM_PHONG, SHADER_PROGRAM_RAY } from "../../setup/programs";
import { buildCylinderDancer } from "../../dancer/model";
import {
  addCollideCompositePass,
  TARGET_COLLIDE_PHONG,
  TARGET_COLLIDE_RAY,
  TARGET_COLLIDE_HISTORY_A,
  TARGET_COLLIDE_HISTORY_B,
} from "./composite";
import PrimitiveObject from "PotatoEngine/src/objects/PrimitiveObject";

export const SCENE_COLLIDE = "SCENE_COLLIDE";
export const SCENE_COLLIDE_PREVIEW = "SCENE_COLLIDE_PREVIEW";
const RAY_PASS = RayRenderPass.RENDER_PASS_RAY;
const PHONG = SHADER_PROGRAM_PHONG;
const RAY = SHADER_PROGRAM_RAY;
const FOV = 0.8;
const ROOM_RADIUS = 20;
const RAY_BOUNCES = 6;
const RAY_GLASS_MODE = 0;

const MAT_DANCER = "collide_dancer";
const MAT_FLOOR = "collide_floor";
const MAT_SPHERE = "collide_sphere";
const MAT_ROOM = "collide_room";
const MAT_LIGHT = "collide_light_ray";
const phongMat = (name) => `${name}_phong`;
const rayMat = (name) => `${name}_ray`;

/**
 * Register the collision scene, note that we want it after the
 * basic and ray passes are already registered
 * @param {Scene} scene
 */
export function registerSceneCollide(scene) {
  addMaterials(scene);
  const composite = addCollideCompositePass(scene, {
    splitAngle: 0,
    splitSpeed: 0.25,
    fadeRatio: 0.65,
  });
  const pipeline = makeComparisonPipeline(scene, composite);

  for (const [name, preview] of [
    [SCENE_COLLIDE, false],
    [SCENE_COLLIDE_PREVIEW, true],
  ]) {
    let actors;
    scene.registerSceneState(name, {
      background: rgb(12, 14, 20),
      setup: () => {
        actors = buildScene();
        return { objects: actors.objects, lights: actors.lights };
      },
      onEnter(scene) {
        pipeline.enter();
        scene.camera.x = 0;
        scene.camera.y = 0;
        scene.camera.z = preview ? -14 : -11;
        scene.camera.yaw = 0;
        scene.camera.pitch = 0;
        scene.camera.free = false;
        scene.camera.fov = FOV;
        scene.camera.usePerspective();

        if (preview) {
          if (scene.userPoseCanvas) scene.userPoseCanvas.dancer = undefined;
          if (scene.videoPoseCanvas)
            scene.videoPoseCanvas.dancer = actors.phong;
        } else {
          scene.videoPoseCanvas?.resetDancer?.();
          if (scene.userPoseCanvas) scene.userPoseCanvas.dancer = actors.phong;
          scene.scoreKeeper?.start();
        }
      },
      update() {
        for (const [source, target] of actors.pairs) {
          for (const prop of ["position", "rotation", "scale"]) {
            for (let i = 0; i < 3; i++) {
              target[prop][i] = source[prop][i];
            }
          }
        }
        pipeline.resize();
      },
      onExit(scene) {
        if (!preview) scene.scoreKeeper?.stop();
        if (scene.userPoseCanvas?.dancer === actors.phong) {
          scene.userPoseCanvas.dancer = undefined;
        }
        if (scene.videoPoseCanvas?.dancer === actors.phong) {
          scene.videoPoseCanvas.dancer = undefined;
        }
        pipeline.exit();
      },
    });
  }
}

/**
 * add scene specificmaterials
 * @param {Scene} scene 
 */
function addMaterials(scene) {
  const rayPass = scene.getRenderPass(RAY_PASS);
  for (const [name, options] of [
    [
      MAT_DANCER,
      {
        ka: [0.12, 0.08, 0.06],
        kd: [0.8, 0.36, 0.16],
        ks: [0.8, 0.8, 0.8],
        specularExp: 48,
        alpha: 1,
      },
    ],
    [
      MAT_FLOOR,
      {
        ka: [0.08, 0.08, 0.1],
        kd: [0.35, 0.4, 0.5],
        ks: [0.7, 0.7, 0.7],
        specularExp: 64,
        reflectivity: 0.5,
      },
    ],
    [
      MAT_SPHERE,
      {
        ka: [0.06, 0.08, 0.12],
        kd: [0.16, 0.45, 0.8],
        ks: [0.9, 0.9, 0.9],
        specularExp: 64,
        reflectivity: 0.6,
      },
    ],
  ]) {
    scene.addMaterial(generateMaterial(phongMat(name), options), PHONG);
    const rayOptions =
      name === MAT_DANCER
        ? {
            ka: [0.96, 0.98, 1.0],
            kd: [0.95, 0.98, 1.0],
            ks: [1, 1, 1],
            specularExp: 96,
            refractiveIndex: 1.45,
            reflectivity: 0,
          }
        : options;
    addRayMaterial(new RayMaterial(rayMat(name), rayOptions));
  }
  scene.addMaterial(
    generateMaterial(phongMat(MAT_ROOM), {
      ka: [0.12, 0.16, 0.24],
      kd: [0.32, 0.42, 0.58],
      ks: [0.7, 0.7, 0.7],
      specularExp: 48,
      alpha: 1,
    }),
    PHONG,
  );
  addRayMaterial(
    new RayMaterial(rayMat(MAT_ROOM), {
      ka: [0.92, 0.96, 1.0],
      kd: [0.25, 0.32, 0.45],
      ks: [1, 1, 1],
      specularExp: 96,
      refractiveIndex: 1,
      // reflectivity: 0.82,
    }),
  );
  addRayMaterial(new RayMaterial(MAT_LIGHT, { ka: [1, 1, 1] }));

  function addRayMaterial(material) {
    scene.addMaterial(material, RAY);
    if (!rayPass.materialMap.has(material.label)) rayPass.addMaterial(material);
  }
}

/**
 * Build the scene contents for both passes
 * @returns
 */
function buildScene() {
  const phong = buildCylinderDancer({
    programLabel: PHONG,
    materialLabel: phongMat(MAT_DANCER),
    passes: [RENDER_PASS_BASIC],
  });
  const ray = buildCylinderDancer({
    ray: true,
    programLabel: RAY,
    materialLabel: rayMat(MAT_DANCER),
  });

  const pairs = [];
  pairTrees(phong.torso, ray.torso);

  function pairTrees(source, target) {
    source.label = `phong-${source.label}`;
    target.label = `ray-${target.label}`;
    if (source.children.length !== target.children.length) {
      throw new Error("Collide: dancer hierarchies must match");
    }
    if (!(target instanceof RayObject)) {
      throw new Error("Collide: ray dancer must consist of RayObjects");
    }
    target.passes = target.shouldDraw ? [RAY_PASS] : [];
    pairs.push([source, target]);
    source.children.forEach((child, i) => pairTrees(child, target.children[i]));
  }

  const objects = [
    { object: phong.torso, options: { addChildren: true } },
    { object: ray.torso, options: { addChildren: true } },
  ];

  // inward-facing sphere and intersection inverted ray sphere room
  const room = generateSphere(64, ROOM_RADIUS);
  makeSphereInward(room);
  room.generateColors(rgb(255, 255, 255));
  objects.push(
    room.toSceneObject("phong-room", undefined, {
      programLabel: PHONG,
      materialLabel: phongMat(MAT_ROOM),
      passes: [RENDER_PASS_BASIC],
      lightingRadius: ROOM_RADIUS,
    }),
    new RayObject("ray-room", RayObject.OBJECT_TYPE_INVERTED_SPHERE, {
      radius: ROOM_RADIUS,
      programLabel: RAY,
      materialLabel: rayMat(MAT_ROOM),
      passes: [RAY_PASS],
      castShadow: false,
    }),
  );

  addPair("floor", "cube", [0, -3.95, 0], [12, 0.25, 12], MAT_FLOOR);

  // testing spheres, todo make more interesting scene later
  // addPair(
  //   "sphere-left",
  //   "sphere",
  //   [-2.3, -2.7, 0],
  //   [0.8, 0.8, 0.8],
  //   MAT_SPHERE,
  // );
  // addPair(
  //   "sphere-right",
  //   "sphere",
  //   [2.3, -2.7, 0],
  //   [0.8, 0.8, 0.8],
  //   MAT_SPHERE,
  // );

  /**
   * Add a object to both passes at once at once
   * @param {*} label
   * @param {*} shape
   * @param {*} position
   * @param {*} scale
   * @param {*} material
   */
  function addPair(label, shape, position, scale, material) {
    const cube = shape === "cube";
    const primitive = cube ? generateCube() : generateSphere(32, 1);
    primitive.generateColors(rgb(255, 255, 255));
    const common = { position: [...position], scale: [...scale] };
    const mesh = primitive.toSceneObject(`phong-${label}`, undefined, {
      ...common,
      programLabel: PHONG,
      materialLabel: phongMat(material),
      passes: [RENDER_PASS_BASIC],
      lightingRadius: Math.hypot(...scale),
    });
    const intersection = new RayObject(
      `ray-${label}`,
      cube ? RayObject.OBJECT_TYPE_CUBE : RayObject.OBJECT_TYPE_SPHERE,
      {
        position: [...position],
        scale: [...scale],
        ...(cube ? { halfSize: 1 } : { radius: 1 }),
        programLabel: RAY,
        materialLabel: rayMat(material),
        passes: [RAY_PASS],
        faces: 0,
      },
    );
    objects.push(mesh, intersection);
    pairs.push([mesh, intersection]);
  }

  const lightSpecs = [
    { name: "key", position: [-3, 5, 5], power: 3 },
    { name: "fill", position: [4, 3, 2], power: 1.5 },
  ];
  const lights = lightSpecs.map(({ name, position, power }) => {
    objects.push(
      new RayObject(`ray-light-${name}`, RayObject.OBJECT_TYPE_SPHERE, {
        position: [...position],
        radius: 0.12,
        light: true,
        lightPower: power,
        materialLabel: MAT_LIGHT,
        programLabel: RAY,
        passes: [RAY_PASS],
      }),
    );
    return new Light(`phong-light-${name}`, [...position], {
      intensity: power,
      attA: 1,
      attB: 0,
      attC: 0.1,
    });
  });

  return { objects, lights, phong, ray, pairs };
}

/**
 * update a sphere to make its normals face inward
 * @param {PrimitiveObject} primitive
 */
function makeSphereInward(primitive) {
  const { vertices, normals, indices } = primitive;
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i] * 4;
    const b = indices[i + 1] * 4;
    const c = indices[i + 2] * 4;
    const u = [0, 1, 2].map((j) => vertices[b + j] - vertices[a + j]);
    const v = [0, 1, 2].map((j) => vertices[c + j] - vertices[a + j]);
    const cross = [
      u[1] * v[2] - u[2] * v[1],
      u[2] * v[0] - u[0] * v[2],
      u[0] * v[1] - u[1] * v[0],
    ];
    const facing = cross.reduce((dot, n, j) => dot + n * vertices[a + j], 0);
    if (Math.abs(facing) < 1e-8) {
      // pole degeneracy edge case
      continue;
    }
    if (facing > 0) {
      for (let j = 0; j < indices.length; j += 3) {
        [indices[j + 1], indices[j + 2]] = [indices[j + 2], indices[j + 1]];
      }
    }
    break;
  }
  for (let i = 0; i < normals.length; i++) {
    normals[i] *= -1;
  }
}

/**
 * Controller to allow us to cleanly reroute pass output temporarily
 * should not make side effects in other scenes, let me know if you guys notice anything
 */
function makeComparisonPipeline(scene, composite) {
  const gl = scene.gl;
  const basic = scene.getRenderPass(RENDER_PASS_BASIC);
  const ray = scene.getRenderPass(RAY_PASS);
  let saved;
  const targetSpecs = [
    [TARGET_COLLIDE_PHONG, true],
    [TARGET_COLLIDE_RAY, false],
    [TARGET_COLLIDE_HISTORY_A, false],
    [TARGET_COLLIDE_HISTORY_B, false],
  ];

  /**
   * update the ray tracer uniforms
   * @param {*} values
   */
  function setRayUniforms(values) {
    const program = scene.getProgram(RAY);
    const previous = gl.getParameter(gl.CURRENT_PROGRAM);
    try {
      program.use(gl);
      for (const [name, value] of Object.entries(values)) {
        program.uniforms[name] = value;
      }
    } finally {
      gl.useProgram(previous);
    }
  }

  /**
   * handlecanvas resize without breaking everything lol
   * @returns 
   */
  function resize() {
    const { width, height } = scene.canvas;
    if (width <= 0 || height <= 0) return;
    let resized = false;
    for (const [label, depth] of targetSpecs) {
      const existing = scene.renderTargets.get(label);
      if (!existing || existing.width !== width || existing.height !== height) {
        if (existing) scene.removeRenderTarget(label);
        scene.createRenderTarget(label, width, height, { depth });
        resized = true;
      }
    }
    // no previous frame, careful to not blend stale history
    if (resized) composite.resetHistory();
    if (resized || scene.camera.aspect !== width / height) {
      scene.camera.aspect = width / height;
      scene.camera.usePerspective();
    }
  }

  return {
    resize,
    enter() {
      if (saved) {
        throw new Error("Collide pipeline already active");
      }
      saved = {
        enabled: new Map([...scene.passes.values()].map((p) => [p, p.enabled])),
        basic: { output: basic.output, viewport: basic.viewport },
        ray: {
          output: ray.output,
          viewport: ray.viewport,
          setup: ray.setup,
          cleanup: ray.cleanup,
        },
        rayUniforms: Object.fromEntries(
          ["u_maxBounces", "u_glassMode"].map((key) => [
            key,
            scene.getProgram(RAY).uniforms[key],
          ]),
        ),
        camera: Object.fromEntries(
          [
            "x",
            "y",
            "z",
            "yaw",
            "pitch",
            "free",
            "fov",
            "aspect",
            "projection",
          ].map((k) => [k, scene.camera[k]]),
        ),
      };
      try {
        resize();
        composite.resetHistory();
        composite.vao = gl.createVertexArray();
        composite.presentPass.vao = composite.vao;
        for (const p of scene.passes.values()) p.enabled = false;
        basic.enabled = ray.enabled = composite.enabled = true;
        composite.presentPass.enabled = true;
        setRayUniforms({
          u_maxBounces: RAY_BOUNCES,
          u_glassMode: RAY_GLASS_MODE,
        });
        basic.output = TARGET_COLLIDE_PHONG;
        ray.output = TARGET_COLLIDE_RAY;
        basic.viewport = ray.viewport = undefined;

        // camera setups are different so compensate for that
        // in the ray pass
        const { setup, cleanup } = saved.ray;
        let originalFov;
        ray.setup = function (gl, scene, pass) {
          scene._clearActiveMaterial();
          setup?.call(this, gl, scene, pass);
          originalFov = scene.camera.fov;
          scene.camera.fov = 0.5 / Math.tan(originalFov / 2);
        };
        ray.cleanup = function (gl, scene, pass) {
          scene.camera.fov = originalFov;
          cleanup?.call(this, gl, scene, pass);
        };
      } catch (error) {
        this.exit();
        throw error;
      }
    },
    exit() {
      if (!saved) {
        return;
      }
      Object.assign(basic, saved.basic);
      Object.assign(ray, saved.ray);
      Object.assign(scene.camera, saved.camera);
      setRayUniforms(saved.rayUniforms);
      for (const [pass, enabled] of saved.enabled) {
        pass.enabled = enabled;
      }
      if (composite.vao) {
        gl.deleteVertexArray(composite.vao);
      }
      composite.vao = composite.presentPass.vao = undefined;
      composite.resetHistory();
      for (const [label] of targetSpecs) {
        scene.removeRenderTarget(label);
      }
      saved = undefined;
    },
  };
}
