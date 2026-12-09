const { Scene } = require("PotatoEngine");
const { default: flight } = require("PotatoEngine/src/controls/flight");
const {
  makeEditorTabs,
  syncProperties,
} = require("PotatoEngine/src/controls/sceneEditor");
const {
  RayRenderPass,
  ProceduralMaterialRenderPass,
  RENDER_PASS_BASIC,
  addBasicRenderPass,
} = require("PotatoEngine/src/renderers");

const { addMaterials } = require("./setup/materials");
const { addTextures } = require("./setup/textures");
const { initSceneObjects } = require("./objects");
const {
  addPrograms,
  SHADER_PROGRAM_RAY,
  SHADER_PROGRAM_PHONG,
} = require("./setup/programs");

const { cacheOBJ } = require("PotatoEngine/src/objects/loaders");
const { setupPoseEstimation } = require("./pose");
const {
  registerSceneSimple,
  SCENE_SIMPLE,
  registerSceneStage,
} = require("./scenes");
const { addSky, updateSky } = require("./setup/sky");
const { updateSongVideo } = require("./setup/songVideos");
const {
  SCENE_PIRATE,
  registerScenePirate,
  SCENE_PIRATE_PREVIEW,
} = require("./scenes/pirate");
const { registerSceneTV } = require("./scenes/tv");
const { registerSceneModern } = require("./scenes/modern");
const { setupInputControls } = require("./setup/interface");
const {
  hideShadow,
  setInterpolatedInnerShadow,
  updateWebcamAspect,
} = require("./util");
const { rgba } = require("PotatoEngine/src/util/color");
const { registerSceneTeapot } = require("./scenes/teapot");
const { addCollideCompositePass } = require("./scenes/collide/composite");
const { registerSceneCollide } = require("./scenes/collide");
const { registerSceneBobcat } = require("./scenes/bobcat");

const scene = new Scene("glcanvas");
scene.camera.fov = 0.6;
scene.camera.speed = 20;
scene.camera.move(0, 2, -10);
scene.camera.pitch = 0.1;
scene.state = "MENU";

// we want to show our menu items as soon as possible
setupInputControls(scene);

flight.setupMouseControls(scene, {
  scalePitch: 1,
  scaleYaw: -1,
});
const cameraCB = flight.setupKeyboardControls(scene);

/**
 * Register your scenes here, and then add them to the menu
 * in src/setup/interface/menu.js
 */
function registerScenes() {
  registerSceneSimple(scene);
  registerScenePirate(scene);
  registerSceneTeapot(scene);
  registerSceneStage(scene);
  registerSceneTV(scene);
  registerSceneModern(scene);
  registerSceneCollide(scene);
  registerSceneBobcat(scene);
}

const demoWrapper = document.getElementById("canvas-wrapper");
/**
 * Scene update callback
 * @param {*} dt
 */
function updateScene(dt) {
  requestAnimationFrame(scene.render);

  if (scene.state === "GAME") {
    const score = scene.scoreKeeper.totalScore;

    setInterpolatedInnerShadow(demoWrapper, score, [255, 0, 0], [0, 0, 255], {
      blur: 200,
      spread: -1,
    });
  } else {
    hideShadow(demoWrapper);
  }

  syncProperties();
  cameraCB(dt);
  updateSky(scene.userPoseCanvas?.dancer);
  updateSongVideo(scene);
}

scene.setUpdateCB(updateScene);

/**
 * Init the dancing setup idk what you expected
 * @returns {*}
 */
async function initDancingTM() {
  let dancer;

  scene.userPoseCanvas = false;

  const vals = await setupPoseEstimation(
    "video1",
    "videocanvas1",
    "video2",
    "videocanvas2",
    "webCamera",
    "threshold",
    "threshold-value",
    "smoothing",
    "smoothing-value",
  );

  // const { videoPoseCanvas, userPoseCanvas, poseEstimator } = vals;
  const { scoreKeeper, videoPoseCanvas, userPoseCanvas, poseEstimator } = vals;

  /*if (dancer) {
    userPoseCanvas.dancer = dancer;
  }*/

  // slap it into the scene for simplicity sake
  scene.scoreKeeper = scoreKeeper;
  scene.userPoseCanvas = userPoseCanvas;
  scene.videoPoseCanvas = videoPoseCanvas;

  const video1 = document.getElementById("video1");
  const video2 = document.getElementById("video2");

  for (const video of [video1, video2]) {
    video.addEventListener("loadedmetadata", () => {
      updateWebcamAspect(video);
    });
    video.addEventListener("resize", () => {
      updateWebcamAspect(video);
    });
    updateWebcamAspect(video);
  }

  return { videoPoseCanvas, userPoseCanvas, poseEstimator };
}

/**
 * Main init function
 * - load the scene shaders
 * - init all objects
 * - initialize buffers
 * - attach keyboard, mouse, input listeners
 * - start animation loop
 */
async function main() {
  addPrograms(scene);
  RayRenderPass.add(scene, SHADER_PROGRAM_RAY);
  addBasicRenderPass(scene);
  addSky(scene, "video2");
  // collide pass added in the register function for its scene

  addMaterials(scene);
  addTextures(scene);
  // ProceduralMaterialRenderPass.add(scene, {
  //   width: 512,
  //   height: 512,
  //   materials: PROCEDURAL_MATERIALS,
  // });
  registerScenes();

  await scene.load(async () => {
    scene.setLoadingMessage("Loading Pose Detection Model");
    await initDancingTM();
    scene.setLoadingMessage("Loading .obj files");
    await Promise.all([
      cacheOBJ("./public/pirate/pirate_ship.obj", "pirate_ship"),
      cacheOBJ("./public/teapot/utah_teapot_aligned.obj", "utah_teapot"),
    ]);
  });

  // switch to whatever song is selected by default or whatever
  // you are debugging
  scene.switchScene(SCENE_PIRATE_PREVIEW);

  makeEditorTabs(scene);

  // scene.getProgram(SHADER_PROGRAM_RAY).uniforms.u_ambientStrength = 0.99;
  requestAnimationFrame(scene.render);
}

main();
