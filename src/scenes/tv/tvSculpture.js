// The TV sculpture from HW6 (main.js), drawn by its own render pass after the engine's passes.
// Changed from HW6:
//   - TV bodies: no textures; HW5's material on black plastic, lit by the scene's spotlights
//   - screens: the user's webcam (video1), its center square
//   - the buttons (channel, screens, shuffle x/y/z) are pressed at random by a timer
//   - no sound, clouds, ball, cylinder, torus, shader editors, mouse or keys
//   - the camera, projection and canvas come from the engine
import RenderPass from "PotatoEngine/src/renderers/RenderPass";
import { createTvScreen, createOpenCube, createPlane } from "./models";
import { multiply, translate, rotateX, rotateY, rotateZ, transformPoint } from "./transforms";
import { SPOTLIGHTS, AMBIENT, spotPosition, spotTarget } from "./setup/lights";
import { KA, KD, KS, SHININESS } from "./setup/materials";

export const RENDER_PASS_TV = "tv";

const TV_COLOR = [0.03, 0.03, 0.03];   // black plastic
const BUTTON_SECONDS_MIN = 3, BUTTON_SECONDS_MAX = 5;   // a random button is pressed every 3 to 5 seconds

/**
 * Add the TV sculpture's render pass to the scene. It starts disabled; turn it on in a scene's passes.
 * @param {Scene} scene
 * @param {*} options
 * @param {number[]} options.position where the bottom center of the stack stands, in world space
 * @param {number} options.scale size of the stack (1 = HW6 size)
 * @param {number} options.turn turn of the whole stack about its vertical axis, in radians
 */
export function addTVSculpture(scene, { position = [0, 0, 0], scale = 1, turn = 0 } = {}) {
  const gl = scene.gl;

  const VERTEX_SHADER = `#version 300 es
in vec3 aPosition;
in vec3 aNormal;
in vec3 aTangent;
in vec2 aTexCoord;

uniform mat4 uParentView;  // view * the space the object sits in (rotation + translation only)
uniform mat4 uLocal;       // the object's transform inside that space; identity for top-level objects
uniform mat4 uProjection;

out vec3 vPosition;
out vec3 vNormal;
out vec3 vTangent;
out vec2 vTexCoord;
out vec3 vObjPos;      // position in the parent's space, used by triplanar mapping
out vec3 vObjNormal;   // normal in the parent's space

void main() {
  vec4 objPos = uLocal * vec4(aPosition, 1.0);
  vec4 p = uParentView * objPos;
  vPosition = p.xyz;

  // Inverse transpose for potential non-uniform scalings
  mat3 mv = mat3(uParentView * uLocal);
  vNormal = transpose(inverse(mv)) * aNormal;
  vTangent = mv * aTangent;
  vTexCoord = aTexCoord;

  vObjPos = objPos.xyz;
  vObjNormal = transpose(inverse(mat3(uLocal))) * aNormal;

  gl_Position = uProjection * p;
}
`;

  const FRAGMENT_SHADER = `#version 300 es
precision mediump float;

in vec3 vPosition;
in vec3 vNormal;
in vec3 vTangent;
in vec2 vTexCoord;
in vec3 vObjPos;
in vec3 vObjNormal;

uniform sampler2D uTexture;
uniform int uMapping;  // 2 = video (unlit), 3 = HW5 phong
uniform vec4 uVideoCrop;  // part of the video frame shown on a screen: (u0, v0, u1, v1)
uniform ivec3 uScreenOrient;  // x: 1 = upside down, y: 1 = mirrored left to right, z: quarter turns (0 to 3)
uniform vec3 uBaseColor;  // TV body color

out vec4 fragColor;

// HW5 material, and the scene's lights
vec3 N, V, Kd, Ks, Ka; //global
uniform float shininess;
uniform float uKa, uKd, uKs;
uniform float uAmbient;             // ambient light intensity (white)
const int SPOTS = ${SPOTLIGHTS.length};
uniform vec3 uLightColors[SPOTS];   // spotlight colors, times their intensity
uniform vec3 uSpotPos[SPOTS];       // spotlight positions, eye space
uniform vec3 uSpotDir[SPOTS];       // direction each spotlight points, eye space
uniform float uSpotCutoff[SPOTS];   // radians from the middle of the cone to its edge
uniform float uSpotSoftness[SPOTS]; // how much of the cone, from the edge in, fades out (0 hard, 1 soft)

// HW5's pointLight, inside a cone: full in the middle, fading out toward the edge over the softness part,
// nothing outside (the same as dancer.frag and concrete.frag, so the TVs match the dancer and the floor)
vec3 spotLight(in vec3 lightPos, in vec3 lightDir, in vec3 lightColor, in float cutoff, in float softness)
{
    vec3 L = normalize(lightPos - vPosition);
    float spotCos = dot(normalize(lightDir), -L);
    float cone = smoothstep(cos(cutoff), cos(cutoff * (1.0 - clamp(softness, 0.01, 1.0))), spotCos);
    vec3 R = reflect(-L, N);
    float diff = max(dot(N, L), 0.0);
    float spec = pow(max(dot(V, R), 0.0), shininess);
    return cone * lightColor * (Kd * diff + Ks * spec);
}

void main() {
  // Video: the screen gives off its own light, so show the frame as is with no shading
  if (uMapping == 2) {
    // Orient the picture: a flip runs a coordinate the other way (0.2..0.6 becomes 0.6..0.2),
    // and a quarter turn swaps the two coordinates
    vec2 t = vTexCoord;
    if (uScreenOrient.y == 1) t.x = 1.0 - t.x;
    if (uScreenOrient.x == 1) t.y = 1.0 - t.y;
    if (uScreenOrient.z == 1) t = vec2(t.y, 1.0 - t.x);
    else if (uScreenOrient.z == 2) t = 1.0 - t;
    else if (uScreenOrient.z == 3) t = vec2(1.0 - t.y, t.x);
    vec2 uv = mix(uVideoCrop.xy, uVideoCrop.zw, t);
    fragColor = vec4(texture(uTexture, uv).rgb, 1.0);
    return;
  }

  vec3 col = uBaseColor;

  Ka = uKa * col;
  Kd = uKd * col;
  Ks = vec3(uKs);

  N = normalize(vNormal);
  V = normalize(-vPosition);           // camera sits at the origin

  vec3 color = Ka * uAmbient;
  for (int i = 0; i < SPOTS; i++) color += spotLight(uSpotPos[i], uSpotDir[i], uLightColors[i], uSpotCutoff[i], uSpotSoftness[i]);
  fragColor = vec4(color, 1.0);
}
`;

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    return shader;
  }

  const ATTRIBUTES = { aPosition: 0, aNormal: 1, aTexCoord: 2, aTangent: 3 };

  function createProgram(vsSource, fsSource) {
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, vsSource));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fsSource));
    for (const name in ATTRIBUTES) gl.bindAttribLocation(prog, ATTRIBUTES[name], name);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    return prog;
  }

  const program = createProgram(VERTEX_SHADER, FRAGMENT_SHADER);
  const uParentView = gl.getUniformLocation(program, "uParentView");
  const uLocal = gl.getUniformLocation(program, "uLocal");
  const uProjection = gl.getUniformLocation(program, "uProjection");
  const uMapping = gl.getUniformLocation(program, "uMapping");
  const uVideoCrop = gl.getUniformLocation(program, "uVideoCrop");
  const uScreenOrient = gl.getUniformLocation(program, "uScreenOrient");

  function bindAttribute(name, data, size) {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.vertexAttribPointer(ATTRIBUTES[name], size, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(ATTRIBUTES[name]);
  }

  function createMesh({ positions, normals, tangents, texCoords, indices }) {
    const previousVAO = gl.getParameter(gl.VERTEX_ARRAY_BINDING);   // added: give the engine its own back
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    bindAttribute("aPosition", positions, 3);
    bindAttribute("aNormal", normals, 3);
    bindAttribute("aTangent", tangents, 3);
    bindAttribute("aTexCoord", texCoords, 2);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    gl.bindVertexArray(previousVAO);
    return { vao, count: indices.length };
  }

  function scaleMatrix(sx, sy, sz) {
    return new Float32Array([
      sx, 0,  0,  0,
      0,  sy, 0,  0,
      0,  0,  sz, 0,
      0,  0,  0,  1
    ]);
  }

  const openCubeMesh = createMesh(createOpenCube());
  const planeMesh = createMesh(createPlane());

  function withTVTextureUpload(texture, data, upload) {
    const previousBinding = gl.getParameter(gl.TEXTURE_BINDING_2D);
    const previousFlipY = gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL);
    const previousColorSpace = gl.getParameter(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL);
    try {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, data ? gl.NONE : gl.BROWSER_DEFAULT_WEBGL);
      return upload();
    } finally {
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, previousFlipY);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, previousColorSpace);
      gl.bindTexture(gl.TEXTURE_2D, previousBinding);
    }
  }

  // Upload an image into an existing texture. Set data for maps that hold numbers rather than
  // colors (normal and height maps), so the browser doesn't color-correct them. onLoad (which
  // receives the image) and onError are optional callbacks.
  function setTextureImage(texture, url, data = false, onLoad = () => {}, onError = () => {}) {
    const image = new Image();
    image.onerror = onError;
    image.onload = () => {
      // NOTE: make sure tate is restored beforedoing anyrhing else
      withTVTextureUpload(texture, data, () => {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      });
      if (url.startsWith("blob:")) URL.revokeObjectURL(url);
      onLoad(image);
    };
    image.src = url;
  }

  // A 1x1 texture of one color, shown until an image loads and used for missing maps
  function solidTexture(rgba) {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(rgba));
    return texture;
  }

  // Noise texture: TV snow rendered on the GPU into a 512x512 texture, new every frame
  // Render to texture: https://webglfundamentals.org/webgl/lessons/webgl-render-to-texture.html
  // Data textures:     https://webglfundamentals.org/webgl/lessons/webgl-data-textures.html
  // Hash: pcg3d from Mark Jarzynski and Marc Olano, "Hash Functions for GPU Rendering",
  //       Journal of Computer Graphics Techniques 9(3), 2020, http://jcgt.org/published/0009/03/02/
  const NOISE_SIZE = 512;

  const NOISE_VERTEX_SHADER = `#version 300 es
in vec3 aPosition;
void main() {
  // The plane spans -0.5..0.5; doubled, it covers the whole texture (-1..1 in clip space)
  gl_Position = vec4(aPosition.xy * 2.0, 0.0, 1.0);
}
`;

  const NOISE_FRAGMENT_SHADER = `#version 300 es
precision highp float;
precision highp int;    // 32-bit integers for the hash
uniform uint uSeed;     // new every frame, so the snow moves
uniform bool uColor;    // false: gray snow (one value in r, g and b); true: each channel random
out vec4 fragColor;

// Three numbers in, three unrelated random numbers out
uvec3 pcg3d(uvec3 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return v;
}

void main() {
  // Hash this pixel's position with the seed, scaled to 0..1
  vec3 r = vec3(pcg3d(uvec3(uvec2(gl_FragCoord.xy), uSeed))) / 4294967295.0;
  fragColor = vec4(uColor ? r : vec3(r.x), 1.0);
}
`;

  // The texture to render into, allocated with no data (null)
  const noiseTexture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, noiseTexture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, NOISE_SIZE, NOISE_SIZE, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);   // hard-edged specks, no mipmaps
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  // Wrapping stays REPEAT (the default), so the snow tiles across a TV body

  // A framebuffer with the texture as its only attachment. No depth buffer: the noise pass
  // draws one flat plane, so there's nothing to sort.
  const noiseFramebuffer = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, noiseFramebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, noiseTexture, 0);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
    console.error("The noise framebuffer can't be rendered to on this system");
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  const noiseProgram = createProgram(NOISE_VERTEX_SHADER, NOISE_FRAGMENT_SHADER);
  const uNoiseSeed = gl.getUniformLocation(noiseProgram, "uSeed");
  const uNoiseColor = gl.getUniformLocation(noiseProgram, "uColor");
  let noiseFrame = 0;      // the seed: counts frames, so every frame gets new snow
  let colorSnow = false;   // gray or colored; the channel button picks it at random each time ch 2 comes on

  // Render a new frame of snow into noiseTexture, then point drawing back at the canvas.
  // The viewport has to match whatever is being drawn into, each time it changes.
  function renderNoise() {
    gl.bindFramebuffer(gl.FRAMEBUFFER, noiseFramebuffer);
    gl.viewport(0, 0, NOISE_SIZE, NOISE_SIZE);
    gl.useProgram(noiseProgram);
    gl.uniform1ui(uNoiseSeed, noiseFrame++);
    gl.uniform1i(uNoiseColor, colorSnow ? 1 : 0);
    gl.bindVertexArray(planeMesh.vao);
    gl.drawElements(gl.TRIANGLES, planeMesh.count, gl.UNSIGNED_SHORT, 0);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    gl.useProgram(program);   // back to the scene program
  }

  // changed: takes the id of a video already on the page (video1, the user's webcam) instead of a url
  function loadVideoTexture(id) {
    const video = document.getElementById(id);

    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    // No mipmaps: they would have to be rebuilt every frame
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return { texture, video };
  }

  // Copy the video's current frame into its texture; called once per render
  function updateVideoTexture(v) {
    if (v.blocked || v.video.readyState < v.video.HAVE_CURRENT_DATA) return;
    try {
      // make sure we do not leave flipY enabled for data uploads elsewhere
      withTVTextureUpload(v.texture, false, () => {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v.video);
      });
    } catch (e) {
      // WebGL refuses video from another site that doesn't allow it. Stop trying, so the
      // error doesn't end the render loop; the screens stay black and the rest still draws.
      v.blocked = true;
      console.error("Can't use this video as a texture (the site doesn't allow cross-origin use):", e.message);
    }
  }

  const tvVideo = loadVideoTexture("video1");   // shared by every TV

  // Test pattern images for channel 3, in public/tv/tc. Each time the channel
  // button reaches ch 3, one of them is picked at random.
  const TEST_PATTERN_FOLDER = "./public/tv/tc";
  const TEST_PATTERNS = ["FuBK_STANDARD.png", "PM5544_with_non-PAL_signals.png", "Testcard_F.jpg"];

  const blackTexture = solidTexture([0, 0, 0, 255]);   // shown on ch 3 if no test pattern loaded
  const testPatterns = [];                              // the ones that loaded: { texture, aspect }
  for (const file of TEST_PATTERNS) {
    const texture = solidTexture([0, 0, 0, 255]);
    setTextureImage(texture, `${TEST_PATTERN_FOLDER}/${encodeURIComponent(file)}`, false,
      image => testPatterns.push({ texture, aspect: image.naturalWidth / image.naturalHeight }),
      () => { gl.deleteTexture(texture); console.warn("Couldn't load test pattern", file); });
  }

  // Channels: ch 1 the video, ch 2 snow, ch 3 a test pattern, and Mix: all three on different screens
  const SOURCES = ["video", "snow", "test"];   // what ch 1, 2 and 3 show
  let channel = 0;            // 0, 1, 2 for ch 1 to 3; 3 for Mix
  let testPattern = null;     // the test pattern picked for ch 3

  // A random test pattern, a different one from `previous` when there's more than one
  function pickTestPattern(previous) {
    if (!testPatterns.length) return null;
    const others = testPatterns.filter(p => p !== previous);
    const choices = others.length ? others : testPatterns;
    return choices[Math.floor(Math.random() * choices.length)];
  }

  // The picture for one source: its texture and its aspect (width / height; null while the
  // video's size isn't known yet). pattern is the test pattern to use for "test".
  // changed: the video is shown as its center square, so its aspect is 1, and square is
  // the part of the frame that square is
  function picture(source, pattern) {
    if (source === "video") {
      const v = tvVideo.video;
      return { texture: tvVideo.texture, aspect: v.videoWidth ? 1 : null,
               square: coverCrop(1, v.videoWidth / v.videoHeight) };
    }
    if (source === "snow") return { texture: noiseTexture, aspect: 1 };
    return pattern || { texture: blackTexture, aspect: 1 };
  }

  // added: a crop of the square picture, moved into the center square of the video frame
  function insideSquare([u0, v0, u1, v1], [s0, t0, s1, t1]) {
    return [s0 + u0 * (s1 - s0), t0 + v0 * (t1 - t0), s0 + u1 * (s1 - s0), t0 + v1 * (t1 - t0)];
  }

  // Mix: every screen gets its own random source, and its own test pattern if it's showing one.
  // How each picture sits on its screen follows the Screens button, as on the other channels.
  // Picked again each time Mix comes on.
  function mixScreens() {
    for (const tv of tvs) {
      const source = SOURCES[Math.floor(Math.random() * SOURCES.length)];
      tv.mix = { source, pattern: pickTestPattern(null) };
    }
  }

  // Channel button (changed: a function the timer calls instead of a click listener)
  function channelButton() {
    channel = (channel + 1) % 4;
    if (channel === 1 || channel === 3) colorSnow = Math.random() < 0.5;   // gray or colored snow, picked each time
    if (channel === 2) testPattern = pickTestPattern(testPattern);
    if (channel === 3) mixScreens();
  }

  // Screens button. Goes through these, on every channel including Mix:
  //   spread:         one picture across all the screens
  //   repeat:         the whole picture on every screen
  //   mix:            some screens spread, some repeat, picked at random
  //   spread shuffle: spread, but the pieces of the picture swapped between screens at random
  const SCREEN_MODES = ["spread", "repeat", "mix", "spread shuffle"];
  let screenMode = 0;

  // A random order of 0..n-1 in which nothing stays in its own place (when n is at least 2)
  function derangement(n) {
    const order = [...Array(n).keys()];
    if (n < 2) return order;
    do {
      for (let i = n - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
    } while (order.some((k, i) => k === i));
    return order;
  }

  // Pick the random parts of mix and spread shuffle; done each time one of them comes on
  function arrangeScreens() {
    for (const tv of tvs) tv.screenSpread = Math.random() < 0.5;

    // Pieces are swapped only between screens of the same shape and size (the 16:9s among
    // themselves, the squares among themselves). Each piece then keeps exactly its place in the
    // picture, corners and all, and just moves to another monitor: no stretching, no overlaps,
    // no repeats.
    const groups = new Map();
    for (const tv of tvs) {
      const key = tv.screenHalf.map(h => h.toFixed(4)).join();
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(tv);
    }
    for (const group of groups.values()) {
      const order = derangement(group.length);
      group.forEach((tv, i) => tv.pieceOf = group[order[i]]);
    }
  }

  // changed: a function the timer calls instead of a click listener
  function screensButton() {
    screenMode = (screenMode + 1) % SCREEN_MODES.length;
    if (SCREEN_MODES[screenMode] === "mix" || SCREEN_MODES[screenMode] === "spread shuffle") arrangeScreens();
  }

  // Orientation shuffles for the pictures on the screens, each switched on or off by itself:
  //   x: some screens upside down (flipped around the x axis)
  //   y: some screens mirrored left to right (flipped around the y axis)
  //   z: every screen turned a random number of quarter turns (around the z axis)
  // Which screens get what is picked at random each time a shuffle is switched on.
  const shuffleOn = { x: false, y: false, z: false };

  function pickOrientations(axis) {
    for (const tv of tvs) {
      if (axis === "x") tv.flipX = Math.random() < 0.5;
      if (axis === "y") tv.flipY = Math.random() < 0.5;
      if (axis === "z") tv.quarterTurns = Math.floor(Math.random() * 4);
    }
  }

  // changed: a function the timer calls instead of the three toggle buttons
  function shuffleButton(axis) {
    shuffleOn[axis] = !shuffleOn[axis];
    if (shuffleOn[axis]) pickOrientations(axis);
  }

  // added: the timer. Every BUTTON_SECONDS_MIN to BUTTON_SECONDS_MAX seconds (picked at random each time)
  // one of the buttons is pressed, picked at random.
  const BUTTONS = [channelButton, screensButton, () => shuffleButton("x"), () => shuffleButton("y"), () => shuffleButton("z")];
  let nextPress = 0;
  function pressRandomButton(t) {
    if (nextPress - t > BUTTON_SECONDS_MAX) nextPress = t;   // the scene clock starts again at 0 on every scene switch (preview to game)
    if (t < nextPress) return;
    nextPress = t + BUTTON_SECONDS_MIN + Math.random() * (BUTTON_SECONDS_MAX - BUTTON_SECONDS_MIN);
    BUTTONS[Math.floor(Math.random() * BUTTONS.length)]();
  }

  const VIDEO = 2, PHONG = 3;   // changed: PHONG (HW5) instead of the HW6 texture mappings

  // Draw one mesh. uParentView (the space it sits in) and the texture are set by the caller.
  function drawMesh(mesh, mapping, local) {
    gl.uniformMatrix4fv(uLocal, false, local);
    gl.uniform1i(uMapping, mapping);
    gl.bindVertexArray(mesh.vao);
    gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
  }

  // A TV: an open box with a border around the opening, inner walls running back
  // from the border, and a curved video screen just behind the opening.
  //
  // size is the box's half-height and aspect is the screen opening's width / height;
  // the box is as wide as the opening plus the border on each side. border and depth
  // are relative to size. The TV's own space is translate(position) * rotateY(turn), and every
  // part is built in real units inside it.
  class TV {
    constructor({ position = [0, 0, 0], size = 1, aspect = 1, border = 0.2, depth = 0.5 } = {}) {
      this.position = position;
      this.size = size;
      this.aspect = aspect;
      this.border = border;            // width of the border strips, relative to size
      this.depth = depth;              // how far the inner walls run back, relative to size
      this.turn = 0;                   // turn about its vertical axis, in radians (set by stackTVs)
      this.flipX = false; this.flipY = false; this.quarterTurns = 0;   // picked by the orientation shuffles
      this.orient = [0, 0, 0];          // the orientation the screen uses this frame
      this.videoCrop = [0, 0, 1, 1];   // part of the picture shown on the screen: u0, v0, u1, v1 (set each frame in render)
      this.build();
    }

    // Work out every part; call again after changing size, aspect, border or depth
    build() {
      const b = this.border * this.size;     // border width
      const iy = this.size - b;              // opening half-height
      const ix = iy * this.aspect;           // opening half-width
      const hx = ix + b, hy = this.size, hz = this.size;   // box half-extents
      this.half = [hx, hy, hz];

      // Screen: a little larger than the opening so its edges tuck behind the inner walls.
      // createTvScreen takes arc lengths; asin turns the half-widths we want into them.
      const margin = 0.05 * this.size;
      const sx = ix + margin, sy = iy + margin;     // screen half-extents (straight across)
      const R = 1.25 * Math.max(hx, hy);            // curvature radius grows with the TV; smaller curves more
      this.screenHalf = [sx, sy];
      this.screenMesh = createMesh(createTvScreen(30, 30, 2 * R * Math.asin(sx / R), 2 * R * Math.asin(sy / R), R));

      // How far the screen curves back from its center at a point (x, y) on it
      const sagAt = (x, y) => R * (1 - Math.cos(Math.asin(x / R)) * Math.cos(Math.asin(y / R)));

      // Bring the screen forward, so its center bulges out past the front of the frame. It can only
      // come forward until the edge of the opening (where it curves back least: the middle of the
      // top and bottom edges) is still just behind the frame, or it would poke through the border.
      const edgeSag = Math.min(sagAt(0, iy), sagAt(ix, 0));
      const forward = Math.min(0.15 * this.size, edgeSag - 0.02 * this.size);
      this.screenLocal = translate(0, 0, hz + forward);   // the screen's center (local z = 0) is its front-most point

      // How far behind the front the screen's corners end up; the inner walls have to reach at
      // least that far (plus a little), or you'd see past their ends at the corners
      const cornerDepth = sagAt(sx, sy) - forward;
      const d = Math.max(this.depth * this.size, cornerDepth + 0.05 * this.size);   // inner wall depth

      // Body: the -1..1 open cube scaled to the box
      this.parts = [{ mesh: openCubeMesh, local: scaleMatrix(hx, hy, hz) }];

      for (let k = 0; k < 4; k++) {
        const side = rotateZ(k * Math.PI / 2);        // k = 0 top, 1 left, 2 bottom, 3 right
        const horizontal = k % 2 === 0;               // top and bottom run along x
        const along = horizontal ? hx : hy;           // half-length of the box edge this side runs along
        const reach = horizontal ? hy : hx;           // distance from the center to that edge
        const innerAlong = horizontal ? ix : iy;      // same two, for the opening
        const innerReach = horizontal ? iy : ix;

        // Border strip: scale to (2 * along - b) x b, move to the edge at the front (z = hz).
        // Shifted by -b/2 along the strip so the four strips tile the corners without overlapping.
        this.parts.push({ mesh: planeMesh, local: multiply(side,
          multiply(translate(-b / 2, reach - b / 2, hz),
            scaleMatrix(2 * along - b, b, 1))) });

        // Inner wall: scale to (2 * innerAlong) x d, rotate 90 degrees about x so it stands
        // perpendicular to the border facing the center, then move it to the opening's edge,
        // running from z = hz back to z = hz - d.
        this.parts.push({ mesh: planeMesh, local: multiply(side,
          multiply(translate(0, innerReach, hz - d / 2),
            multiply(rotateX(Math.PI / 2), scaleMatrix(2 * innerAlong, d, 1)))) });
      }
      this.wallDepth = d;
      this.screenForward = forward;
    }

    draw(view, screenTexture) {
      const space = multiply(translate(...this.position), rotateY(this.turn));
      gl.uniformMatrix4fv(uParentView, false, multiply(view, space));

      for (const { mesh, local } of this.parts) drawMesh(mesh, PHONG, local);

      gl.bindTexture(gl.TEXTURE_2D, screenTexture);
      gl.uniform4fv(uVideoCrop, this.videoCrop);
      gl.uniform3i(uScreenOrient, ...this.orient);
      drawMesh(this.screenMesh, VIDEO, this.screenLocal);
    }
  }

  // The part of a picture (as u0, v0, u1, v1) that covers a target of the given aspect without
  // stretching: the picture is scaled to fill it, and whatever sticks out is cropped evenly.
  function coverCrop(targetAspect, pictureAspect) {
    if (!pictureAspect) return [0, 0, 1, 1];
    const uSpan = Math.min(1, targetAspect / pictureAspect);
    const vSpan = Math.min(1, pictureAspect / targetAspect);
    const u0 = (1 - uSpan) / 2, v0 = (1 - vSpan) / 2;
    return [u0, v0, u0 + uSpan, v0 + vSpan];
  }

  // The box around all the screens, from the TVs' positions (x0, y0, x1, y1)
  function screenWall(tvs) {
    const rects = tvs.map(({ position: [x, y], screenHalf: [sx, sy] }) => [x - sx, y - sy, x + sx, y + sy]);
    return [Math.min(...rects.map(r => r[0])), Math.min(...rects.map(r => r[1])),
            Math.max(...rects.map(r => r[2])), Math.max(...rects.map(r => r[3]))];
  }

  // Which part of a picture one screen shows.
  //   spread: one picture covers the whole wall, like a video wall, and this screen shows the
  //           part that falls on it
  //   repeat: this screen shows the whole picture, cropped to the screen's shape
  //   pieceOf: the screen whose place in the wall this one shows (itself, unless shuffled). The
  //            piece keeps this screen's own size and shape, so nothing stretches, and it's
  //            moved in if needed so it stays inside the wall.
  //   turned:  the picture is turned a quarter (or three quarters) on this screen, so the piece
  //            is taken the other way round (tall instead of wide), so nothing stretches
  function screenCrop(tv, wall, pictureAspect, spread, pieceOf = tv, turned = false) {
    const [sx, sy] = turned ? [tv.screenHalf[1], tv.screenHalf[0]] : tv.screenHalf;
    if (!spread) return coverCrop(sx / sy, pictureAspect);

    const [x0, y0, x1, y1] = wall;
    const [u0, v0, u1, v1] = coverCrop((x1 - x0) / (y1 - y0), pictureAspect);
    const clamp = (value, lo, hi) => Math.min(Math.max(value, lo), hi);
    const x = clamp(pieceOf.position[0], x0 + sx, x1 - sx);
    const y = clamp(pieceOf.position[1], y0 + sy, y1 - sy);
    const u = px => u0 + (px - x0) / (x1 - x0) * (u1 - u0);
    const v = py => v0 + (py - y0) / (y1 - y0) * (v1 - v0);
    return [u(x - sx), v(y - sy), u(x + sx), v(y + sy)];
  }

  // Randomness in the stack, picked again on each page load
  const STACK_RANDOM = {
    rowShift: 0.4,   // each row moves left or right by up to this much, so rows can overhang
    extraGap: 0.2,   // up to this much extra space between neighbors in a row
    turn: 0.09,      // each TV turns about its vertical axis by up to this much (radians, about 5°)
    depth: 0.3      // each TV moves forward or back by up to this much
  };
  const randomBetween = limit => (Math.random() * 2 - 1) * limit;   // from -limit to limit

  // Stack TVs in rows from the bottom up. Each row lists its TVs' aspects; their left-to-right order
  // is shuffled. Rows sit directly on top of each other, and the whole stack is centered on the
  // origin. sideGap is the smallest space between neighbors in a row.
  function stackTVs(rows, sideGap = 0.05) {
    const built = rows.map(aspects => {
      const row = aspects.map(aspect => new TV({ aspect }));
      for (let i = row.length - 1; i > 0; i--) {   // random order: wide one on the left or the right
        const j = Math.floor(Math.random() * (i + 1));
        [row[i], row[j]] = [row[j], row[i]];
      }
      for (const tv of row) tv.turn = randomBetween(STACK_RANDOM.turn);
      return row;
    });
    const rowHeights = built.map(row => Math.max(...row.map(tv => 2 * tv.half[1])));
    const stackHeight = rowHeights.reduce((a, b) => a + b, 0);

    let y = -stackHeight / 2;                 // bottom of the current row
    built.forEach((row, r) => {
      // Width each TV takes up once turned (its box seen from the front), so neighbors never touch
      const widths = row.map(tv => 2 * (tv.half[0] * Math.cos(tv.turn) + tv.half[2] * Math.abs(Math.sin(tv.turn))));
      const gaps = row.slice(1).map(() => sideGap + Math.random() * STACK_RANDOM.extraGap);
      const rowWidth = widths.reduce((a, b) => a + b, 0) + gaps.reduce((a, b) => a + b, 0);
      let x = -rowWidth / 2 + randomBetween(STACK_RANDOM.rowShift);   // left edge of the next TV
      row.forEach((tv, i) => {
        tv.position = [x + widths[i] / 2, y + tv.half[1], randomBetween(STACK_RANDOM.depth)];
        x += widths[i] + (gaps[i] || 0);
      });
      y += rowHeights[r];
    });
    return built.flat();
  }

  const tvs = stackTVs([
    [16 / 9, 4 / 3],   // bottom
    [16 / 9, 4 / 3],
    [16 / 9, 4 / 3],
    [16 / 9]           // top
  ]);

  // The imaginary ground plane: the height the bottom row of TVs stands on
  const GROUND_Y = Math.min(...tvs.map(tv => tv.position[1] - tv.half[1]));

  // changed: the stack's place in the world (from the options), instead of the mouse and keys.
  // It's moved up so the bottom row stands on `position`.
  const stackSpace = multiply(translate(position[0], position[1] - GROUND_Y * scale, position[2]),
    multiply(rotateY(turn), scaleMatrix(scale, scale, scale)));

  // Render the TVs (changed: called by the render pass each frame, with the engine's view and projection)
  function render(view, projection, t) {
    pressRandomButton(t);

    renderNoise();   // first, into the noise texture; then everything below draws to the canvas
    gl.useProgram(program);

    gl.uniformMatrix4fv(uProjection, false, projection);

    // HW5 material and the spotlights. The lights are in world space, so they go into eye space with the view.
    const spotPos = [], spotDir = [];
    for (const spot of SPOTLIGHTS) {
      const p = transformPoint(view, spotPosition(spot)), t = transformPoint(view, spotTarget(spot));
      spotPos.push(...p);
      spotDir.push(t[0] - p[0], t[1] - p[1], t[2] - p[2]);
    }
    gl.uniform1f(gl.getUniformLocation(program, "uKa"), KA);
    gl.uniform1f(gl.getUniformLocation(program, "uAmbient"), AMBIENT);
    gl.uniform1f(gl.getUniformLocation(program, "uKd"), KD);
    gl.uniform1f(gl.getUniformLocation(program, "uKs"), KS);
    gl.uniform1f(gl.getUniformLocation(program, "shininess"), SHININESS);
    gl.uniform3fv(gl.getUniformLocation(program, "uLightColors"), SPOTLIGHTS.flatMap(({ color, intensity }) => color.map(c => c * intensity)));
    gl.uniform3fv(gl.getUniformLocation(program, "uSpotPos"), spotPos);
    gl.uniform3fv(gl.getUniformLocation(program, "uSpotDir"), spotDir);
    gl.uniform1fv(gl.getUniformLocation(program, "uSpotCutoff"), SPOTLIGHTS.map(s => s.cutoff));
    gl.uniform1fv(gl.getUniformLocation(program, "uSpotSoftness"), SPOTLIGHTS.map(s => s.softness));
    gl.uniform3fv(gl.getUniformLocation(program, "uBaseColor"), TV_COLOR);

    const tvView = multiply(view, stackSpace);

    gl.activeTexture(gl.TEXTURE0);
    updateVideoTexture(tvVideo);

    // Each screen's picture and crop; redone each frame, so it follows the video size and TV positions.
    // On Mix every screen has its own source; the Screens mode applies on every channel.
    const wall = screenWall(tvs);
    for (const tv of tvs) {
      const mixed = channel === 3;
      const pic = mixed ? picture(tv.mix.source, tv.mix.pattern) : picture(SOURCES[channel], testPattern);
      const mode = SCREEN_MODES[screenMode];
      const spread = mode === "spread" || mode === "spread shuffle" || (mode === "mix" && tv.screenSpread);
      // Orientation shuffles that are switched on: [upside down, mirrored, quarter turns]
      tv.orient = [shuffleOn.x && tv.flipX ? 1 : 0, shuffleOn.y && tv.flipY ? 1 : 0, shuffleOn.z ? tv.quarterTurns : 0];
      tv.videoCrop = screenCrop(tv, wall, pic.aspect, spread, mode === "spread shuffle" ? tv.pieceOf : tv,
                                tv.orient[2] % 2 === 1);
      if (pic.square) tv.videoCrop = insideSquare(tv.videoCrop, pic.square);   // added
      tv.draw(tvView, pic.texture);
    }
  }

  // added: the render pass that runs render() after the engine's passes
  scene.addRenderPass(new RenderPass(RENDER_PASS_TV, {
    objIndependent: true,
    setup: (gl) => gl.enable(gl.DEPTH_TEST),
    updateUniforms: (gl, _program, scene, _pass, matrices) => {
      const previousVAO = gl.getParameter(gl.VERTEX_ARRAY_BINDING);
      render(multiply(matrices.viewTransform, matrices.sceneTransform), matrices.projectionTransform, scene.time / 1000);
      gl.bindVertexArray(previousVAO);
    },
  }));
}
