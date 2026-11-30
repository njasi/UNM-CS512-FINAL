// Sky / background.
//
// Pulled in with `#include "sky.frag"` (see Shader.load), so this file has
// no #version or main(). In scope: Ray struct, PI, u_time (seconds).
//
// ray.direction  unit-length direction, +y is up
//
// Return value is linear color; it gets gamma corrected afterwards,
// so pow(x, 2.2) on a value makes it show on screen at that brightness.

// inputs from js (src/setup/sky.js), uploaded as floats every frame
uniform vec3 u_skyVec0;//handL
uniform vec3 u_skyVec1;//handR
uniform vec3 u_skyVec2;//footL
uniform vec3 u_skyVec3;//footR
uniform float u_skyFloat0;// bass:  a.fft[0], lowest band (kick + bass line)
uniform float u_skyFloat1;// highs: a.fft.at(-1), highest band (hi-hats, cymbals, "s" sounds)
uniform float u_skyState;// which sky, set by sky.js (scene name or number keys)

// seconds for one black -> red cycle
const float SKY_RAMP_SECONDS = 4.0f;



// stripes across tc.x, res stripes per 1.0
// rotated by angle around (0.5, 0.5) + aoff
// shaped by a parabola (k: <1 wide, 1 smooth, >1 thin), then smoothstep(ss0, ss1)
float Osc(vec2 tc, float res, vec2 offset, float angle, vec2 aoff, float k, float ss0, float ss1){
  vec2 pivot = vec2(0.5) + aoff;
  float s = sin(angle);
  float c = cos(angle);
  tc -= pivot;
  tc = vec2(tc.x * c - tc.y * s,
            tc.x * s + tc.y * c);
  tc += pivot;

  float x = fract(tc.x * res + offset.x);
  x = pow(4.0 * x * (1.0 - x), k);      // parabola: 0 -> 1 -> 0 across each stripe
  return smoothstep(ss0, ss1, x);
}



vec4 sky(Ray ray) {
  // which sky to show, set by sky.js
  int caseTest = int(u_skyState);

  // shared by every case
  float ramp = fract(u_time / SKY_RAMP_SECONDS);   // 0 -> 1 then snaps back to 0
  float bass = clamp(u_skyFloat0, 0.0f, 1.0f);
  float highs = clamp(u_skyFloat1, 0.0f, 1.0f);

  vec3 d = normalize(ray.direction);
  vec2 uv = vec2(atan(d.z, d.x) / (2.0 * PI) + 0.5, asin(d.y) / PI + 0.5);   // sky coord, 0..1

  vec3 color = vec3(0.0);

  switch (caseTest) {
    case 0: {
      float tst = Osc(uv, 100.0, vec2(pow(highs, 2.2f), 0.0), 0.0, vec2(0.0), 4.0, 0.3, 0.7);
      color = vec3(pow(uv.x, 2.2f), pow(bass, 2.2f) * uv.y, pow(highs, 2.2f) * tst);
      break;
    }
    case 1: {
      // white stripes, rotated 45 degrees
      float stripes = Osc(uv, 24.0, vec2(0.0), 0.785, vec2(0.0), 1.0, 0.0, 1.0);
      color = vec3(stripes);
      break;
    }
    case 2: {
      // black -> red over time
      color = vec3(pow(ramp, 2.2f), 0.0, 0.0);
      break;
    }
    default:
      break;   // black
  }

  return vec4(color, 1.0f);
}