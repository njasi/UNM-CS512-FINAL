import RenderPass from "PotatoEngine/src/renderers/RenderPass";
import { ShaderProgram } from "PotatoEngine/src/shaders";

export const RENDER_PASS_COLLIDE_COMPOSITE = "collide-composite";
export const RENDER_PASS_COLLIDE_PRESENT = "collide-present";
export const TARGET_COLLIDE_PHONG = "collide-phong";
export const TARGET_COLLIDE_RAY = "collide-ray";
export const TARGET_COLLIDE_HISTORY_A = "collide-history-a";
export const TARGET_COLLIDE_HISTORY_B = "collide-history-b";
const PROGRAM = "collide-composite-program";
const PRESENT_PROGRAM = "collide-present-program";
const COPY_VERT = "./PotatoEngine/src/shaders/vertex/copy.vert";

/**
 * manages the combo composite of phong and ray
 */
class CompositeProgram extends ShaderProgram {
  constructor(label, vertexShader, fragmentShader) {
    super(label, vertexShader, fragmentShader, {
      extraLocs: [
        "u_phong",
        "u_ray",
        "u_splitAngle",
        "u_history",
        "u_fadeRatio",
      ],
    });
  }
}

/**
 * Shader program to manage the fading effec
 */
class PresentProgram extends ShaderProgram {
  constructor(label, vertexShader, fragmentShader) {
    super(label, vertexShader, fragmentShader, {
      extraLocs: ["u_sceneTexture"],
    });
  }
}

/**
 * fullscreen triangle, perserve the relevant GL state
 * 
 * @param {*} gl 
 * @param {*} program 
 * @param {*} vao 
 * @param {*} textures 
 * @param {*} update 
 */
function drawFullscreen(gl, program, vao, textures, update = () => {}) {
  const caps = [gl.DEPTH_TEST, gl.CULL_FACE, gl.BLEND, gl.SCISSOR_TEST];
  const enabled = caps.map((cap) => gl.isEnabled(cap));
  const previousVAO = gl.getParameter(gl.VERTEX_ARRAY_BINDING);
  const previousUnit = gl.getParameter(gl.ACTIVE_TEXTURE);
  const previousTextures = [];

  try {
    caps.forEach((cap) => gl.disable(cap));
    for (const [unit, [uniform, texture]] of Object.entries(
      textures,
    ).entries()) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      previousTextures.push(gl.getParameter(gl.TEXTURE_BINDING_2D));
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(program.locs[uniform], unit);
    }
    update();
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  } finally {
    gl.bindVertexArray(previousVAO);
    for (let unit = 0; unit < previousTextures.length; unit++) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, previousTextures[unit]);
    }
    gl.activeTexture(previousUnit);
    caps.forEach((cap, i) => {
      if (enabled[i]) gl.enable(cap);
      else gl.disable(cap);
    });
  }
}

/**
 * Register after the basic/ray passes, before scene.load()... should be ok in its current place
 * fadeRatio is the weight of the previous composite (0 disables blur).
 * Both new passes remain disabled outside Collide.
 * @param {Scene} scene 
 * @param {Object} [options={}] 
 * @param {number} [options.splitAngle=0] 
 * @param {number} [options.splitSpeed=0] 
 * @param {number} [options.fadeRatio=0.85] 
 */
export function addCollideCompositePass(
  scene,
  { splitAngle = 0, splitSpeed = 0, fadeRatio = 0.85 } = {},
) {
  scene.createProgram(
    PROGRAM,
    COPY_VERT,
    "./src/scenes/collide/composite.frag",
    CompositeProgram,
  );
  scene.createProgram(
    PRESENT_PROGRAM,
    COPY_VERT,
    "./PotatoEngine/src/shaders/fragment/copy.frag",
    PresentProgram,
  );

  const pass = new RenderPass(RENDER_PASS_COLLIDE_COMPOSITE, {
    inputs: {
      phong: TARGET_COLLIDE_PHONG,
      ray: TARGET_COLLIDE_RAY,
      history: TARGET_COLLIDE_HISTORY_A,
    },
    output: TARGET_COLLIDE_HISTORY_B,
    objIndependent: true,
    programLabel: PROGRAM,
    setup: (_gl, scene) => scene._clearActiveMaterial(),

    updateUniforms: function (gl, program, scene, _pass, _matrices, inputs) {
      drawFullscreen(
        gl,
        program,
        this.vao,
        {
          u_phong: inputs.phong,
          u_ray: inputs.ray,
          u_history: inputs.history,
        },
        () => {
          gl.uniform1f(
            program.locs.u_splitAngle,
            (this.splitAngle + (scene.time / 1000) * this.splitSpeed) %
              (Math.PI * 2),
          );
          gl.uniform1f(
            program.locs.u_fadeRatio,
            this.historyValid ? Math.max(0, Math.min(0.99, this.fadeRatio)) : 0,
          );
        },
      );
    },

    cleanup: function () {
      [this.inputs.history, this.output] = [this.output, this.inputs.history];
      this.historyValid = true;
    },
  });

  pass.splitAngle = splitAngle;
  pass.splitSpeed = splitSpeed;
  pass.fadeRatio = fadeRatio;
  pass.resetHistory = function () {
    this.inputs.history = TARGET_COLLIDE_HISTORY_A;
    this.output = TARGET_COLLIDE_HISTORY_B;
    this.historyValid = false;
  };
  pass.resetHistory();
  pass.enabled = false;
  scene.addRenderPass(pass);

  // use the prev pass output to present the accumuklated composite
  const present = new RenderPass(RENDER_PASS_COLLIDE_PRESENT, {
    inputs: { scene: RenderPass.TARGET_PREV },
    output: RenderPass.TARGET_CANVAS,
    objIndependent: true,
    programLabel: PRESENT_PROGRAM,
    updateUniforms: function (gl, program, _scene, _pass, _matrices, inputs) {
      drawFullscreen(gl, program, this.vao, { u_sceneTexture: inputs.scene });
    },
  });
  present.enabled = false;
  scene.addRenderPass(present);
  pass.presentPass = present;
  return pass;
}
