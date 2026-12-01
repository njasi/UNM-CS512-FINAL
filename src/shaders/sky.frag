// Sky / background.
//
// Pulled in with `#include "sky.frag"` (see Shader.load), so this file has
// no #version or main(). In scope: Ray struct, PI, u_time (seconds).


// inputs from js (src/setup/sky.js), uploaded as floats every frame
uniform vec3 u_skyVec0;//handL
uniform vec3 u_skyVec1;//handR
uniform vec3 u_skyVec2;//for beats
uniform float u_skyFloat0;// bass:  a.fft[0], lowest band (kick + bass line)
uniform float u_skyFloat1;// highs: a.fft.at(-1), highest band (hi-hats, cymbals, "s" sounds)
uniform float u_skyState;// which sky, set by sky.js (scene name or number keys)

const float SKY_RAMP_SECONDS = -4.0f;
vec2 g;//for the noise gradient

vec2 ToScreen(vec3 p){
  vec4 clip = uProjectionMatrix * uModelViewMatrix * uModelTransformationMatrix * vec4(p, 1.0);
  return clip.xy / clip.w * 0.5 + 0.5;
}

float HandEffect(vec2 tc, vec3 l, vec3 r){
  float aspect = uProjectionMatrix[1][1] / uProjectionMatrix[0][0];
  vec2 lh = (tc - ToScreen(l)) * vec2(aspect, 1.0);
  vec2 rh = (tc - ToScreen(r)) * vec2(aspect, 1.0);
  float dl = length(lh);
  float dr = length(rh);
  float ssa=0.02;
  float ssb = 0.4;
  float smoothed = smoothstep(ssa, ssb, dl) * smoothstep(ssa, ssb, dr);
  return clamp(smoothed, 0.0, 1.0);
}



// gotten from: https://github.com/stegu/psrdnoise/blob/main/src/psrdnoise2.glsl
//======================================================================
//
// psrdnoise2.glsl
//
// Authors: Stefan Gustavson (stefan.gustavson@gmail.com)
// and Ian McEwan (ijm567@gmail.com)
// Version 2021-12-02, published under the MIT license (see below)
//
// Copyright (c) 2021 Stefan Gustavson and Ian McEwan.
//
// Permission is hereby granted, free of charge, to any person obtaining a
// copy of this software and associated documentation files (the "Software"),
// to deal in the Software without restriction, including without limitation
// the rights to use, copy, modify, merge, publish, distribute, sublicense,
// and/or sell copies of the Software, and to permit persons to whom the
// Software is furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included
// in all copies or substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL
// THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
// FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER
// DEALINGS IN THE SOFTWARE.
//

//
// Periodic (tiling) 2-D simplex noise (hexagonal lattice gradient noise)
// with rotating gradients and analytic derivatives.
//
// This is (yet) another variation on simplex noise. Unlike previous
// implementations, the grid is axis-aligned and slightly stretched in
// the y direction to permit rectangular tiling.
// The noise pattern can be made to tile seamlessly to any integer period
// in x and any even integer period in y. Odd periods may be specified
// for y, but then the actual tiling period will be twice that number.
//
// The rotating gradients give the appearance of a swirling motion, and
// can serve a similar purpose for animation as motion along z in 3-D
// noise. The rotating gradients in conjunction with the analytic
// derivatives allow for "flow noise" effects as presented by Ken
// Perlin and Fabrice Neyret.
//


//
// 2-D tiling simplex noise with rotating gradients and analytical derivative.
// "vec2 x" is the point (x,y) to evaluate,
// "vec2 period" is the desired periods along x and y, and
// "float alpha" is the rotation (in radians) for the swirling gradients.
// The "float" return value is the noise value, and
// the "out vec2 gradient" argument returns the x,y partial derivatives.
//
// Setting either period to 0.0 or a negative value will skip the wrapping
// along that dimension. Setting both periods to 0.0 makes the function
// execute about 15% faster.
//
// Not using the return value for the gradient will make the compiler
// eliminate the code for computing it. This speeds up the function
// by 10-15%.
//
// The rotation by alpha uses one single addition. Unlike the 3-D version
// of psrdnoise(), setting alpha == 0.0 gives no speedup.
//
float psrdnoise(vec2 x, vec2 period, float alpha, out vec2 gradient) {

	// Transform to simplex space (axis-aligned hexagonal grid)
	vec2 uv = vec2(x.x + x.y*0.5, x.y);

	// Determine which simplex we're in, with i0 being the "base"
	vec2 i0 = floor(uv);
	vec2 f0 = fract(uv);
	// o1 is the offset in simplex space to the second corner
	float cmp = step(f0.y, f0.x);
	vec2 o1 = vec2(cmp, 1.0-cmp);

	// Enumerate the remaining simplex corners
	vec2 i1 = i0 + o1;
	vec2 i2 = i0 + vec2(1.0, 1.0);

	// Transform corners back to texture space
	vec2 v0 = vec2(i0.x - i0.y * 0.5, i0.y);
	vec2 v1 = vec2(v0.x + o1.x - o1.y * 0.5, v0.y + o1.y);
	vec2 v2 = vec2(v0.x + 0.5, v0.y + 1.0);

	// Compute vectors from v to each of the simplex corners
	vec2 x0 = x - v0;
	vec2 x1 = x - v1;
	vec2 x2 = x - v2;

	vec3 iu, iv;
	vec3 xw, yw;

	// Wrap to periods, if desired
	if(any(greaterThan(period, vec2(0.0)))) {
		xw = vec3(v0.x, v1.x, v2.x);
		yw = vec3(v0.y, v1.y, v2.y);
		if(period.x > 0.0)
			xw = mod(vec3(v0.x, v1.x, v2.x), period.x);
		if(period.y > 0.0)
			yw = mod(vec3(v0.y, v1.y, v2.y), period.y);
		// Transform back to simplex space and fix rounding errors
		iu = floor(xw + 0.5*yw + 0.5);
		iv = floor(yw + 0.5);
	} else { // Shortcut if neither x nor y periods are specified
		iu = vec3(i0.x, i1.x, i2.x);
		iv = vec3(i0.y, i1.y, i2.y);
	}

	// Compute one pseudo-random hash value for each corner
	vec3 hash = mod(iu, 289.0);
	hash = mod((hash*51.0 + 2.0)*hash + iv, 289.0);
	hash = mod((hash*34.0 + 10.0)*hash, 289.0);

	// Pick a pseudo-random angle and add the desired rotation
	vec3 psi = hash * 0.07482 + alpha;
	vec3 gx = cos(psi);
	vec3 gy = sin(psi);

	// Reorganize for dot products below
	vec2 g0 = vec2(gx.x,gy.x);
	vec2 g1 = vec2(gx.y,gy.y);
	vec2 g2 = vec2(gx.z,gy.z);

	// Radial decay with distance from each simplex corner
	vec3 w = 0.8 - vec3(dot(x0, x0), dot(x1, x1), dot(x2, x2));
	w = max(w, 0.0);
	vec3 w2 = w * w;
	vec3 w4 = w2 * w2;

	// The value of the linear ramp from each of the corners
	vec3 gdotx = vec3(dot(g0, x0), dot(g1, x1), dot(g2, x2));

	// Multiply by the radial decay and sum up the noise value
	float n = dot(w4, gdotx);

	// Compute the first order partial derivatives
	vec3 w3 = w2 * w;
	vec3 dw = -8.0 * w3 * gdotx;
	vec2 dn0 = w4.x * g0 + dw.x * x0;
	vec2 dn1 = w4.y * g1 + dw.y * x1;
	vec2 dn2 = w4.z * g2 + dw.z * x2;
	gradient = 10.9 * (dn0 + dn1 + dn2);

	// Scale the return value to fit nicely into the range [-1,1]
	return 10.9 * n;
}
 //================================================================================

// stripes across tc.x, res stripes per 1.0
// rotated by angle around (0.5, 0.5) + aoff
// shaped by a parabola (k: <1 wide, 1 smooth, >1 thin), then smoothstep(ss0, ss1)
float Osc(vec2 tc, float res, vec2 offset, float angle, vec2 aoff, float k, float ss0, float ss1){
  //somewhere here have to scale the resolution for intuitive results
  tc*=6.0;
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

//~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

vec3 bias(vec3 t, float b){
  return pow(t, vec3(log(b) / log(0.5)));
}

vec2 Mirror(vec2 x) { return 1.0 - abs(mod(x, 2.0) - 1.0); }

vec2 rotate2d(vec2 p, float angle, vec2 pivot){
  float s = sin(angle);
  float c = cos(angle);
  p -= pivot;
  p = vec2(p.x * c - p.y * s,
           p.x * s + p.y * c);
  return p + pivot;
}

//~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~COLOR THINGS~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
//https://iquilezles.org/articles/palettes/
// cosine based palette, 4 vec3 params
struct Palette {
    vec3 a;
    vec3 b;
    vec3 c;
    vec3 d;
};

const Palette PAL0 = Palette(vec3(0.5, 0.5, 0.5), vec3(0.5, 0.5, 0.5), vec3(1.0, 1.0, 1.0), vec3(0.00, 0.33, 0.67));
const Palette PAL1 = Palette(vec3(0.5, 0.5, 0.5), vec3(0.5, 0.5, 0.5), vec3(1.0, 1.0, 1.0), vec3(0.00, 0.10, 0.20));
const Palette PAL2 = Palette(vec3(0.5, 0.5, 0.5), vec3(0.5, 0.5, 0.5), vec3(1.0, 1.0, 1.0), vec3(0.30, 0.20, 0.20));
const Palette PAL3 = Palette(vec3(0.5, 0.5, 0.5), vec3(0.5, 0.5, 0.5), vec3(1.0, 1.0, 0.5), vec3(0.80, 0.90, 0.30));
const Palette PAL4 = Palette(vec3(0.5, 0.5, 0.5), vec3(0.5, 0.5, 0.5), vec3(1.0, 0.7, 0.4), vec3(0.00, 0.15, 0.20));
const Palette PAL5 = Palette(vec3(0.5, 0.5, 0.5), vec3(0.5, 0.5, 0.5), vec3(2.0, 1.0, 0.0), vec3(0.50, 0.20, 0.25));
const Palette PAL6 = Palette(vec3(0.8, 0.5, 0.4), vec3(0.2, 0.4, 0.2), vec3(2.0, 1.0, 1.0), vec3(0.00, 0.25, 0.25));

// color(t) = a + b * cos(2π(c*t + d))
vec3 palette(float t, Palette p) {
    return p.a + p.b * cos(6.28318 * (p.c * t + p.d));
}

//primary and secondary for convenience
vec3 black   = vec3(0.0, 0.0, 0.0);
vec3 red     = vec3(1.0, 0.0, 0.0);
vec3 green   = vec3(0.0, 1.0, 0.0);
vec3 blue    = vec3(0.0, 0.0, 1.0);
vec3 yellow  = vec3(1.0, 1.0, 0.0);
vec3 cyan    = vec3(0.0, 1.0, 1.0);
vec3 magenta = vec3(1.0, 0.0, 1.0);
vec3 white   = vec3(1.0, 1.0, 1.0);

vec4 sky(Ray ray) {
  // which sky to show, set by sky.js
  int caseTest = int(u_skyState);

  // shared by every case
  float ramp = fract(u_time / SKY_RAMP_SECONDS);   // 0 -> 1 then snaps back to 0
  //bool flip = mod(floor(u_time / SKY_RAMP_SECONDS), 2.0) > 0.5;   // false for n seconds, then true for n seconds, repeating
  float bass = clamp(u_skyFloat0, 0.0f, 1.0f);
  float highs = clamp(u_skyFloat1, 0.0f, 1.0f);
  float beat = u_skyVec2.x;//1 on the frame of the beat and then decays copuld be cool
  float beatCount = u_skyVec2.y;//countyer fot the beats
  bool flip = mod(floor(beatCount / 8.0), 2.0) == 1.0;


  vec3 d = normalize(ray.direction);
  vec2 suv = vNdc * 0.5 + 0.5;          // texcoord: 0..1, (0,0) bottom-left
  vec2 uv = vec2(atan(d.z, d.x) / (2.0 * PI) + 0.5, asin(d.y) / PI + 0.5);   // sky coord, 0..1//this has to be scaled when using

  vec3 color = vec3(0.0);
  float hands = HandEffect(suv,u_skyVec0, u_skyVec1);
  float push = 1.0 - hands; //move stuff
  vec2 warped = uv + push * 0.02;//warpeduv


  switch (caseTest) {
    case 0: {
      float tst = Osc(warped, 20.0, vec2(highs, 0.0), psrdnoise(Mirror(uv*vec2(2.0)*(distance(u_skyVec0,u_skyVec1)*.3)),vec2(0.0),0.0,g), vec2(0.0), 4.0*(hands*2.0), 0.3, 0.7);
      //color = vec3(uv.x, bass * uv.y, highs * tst);
      Palette rainbow = PAL0;
      color = palette(tst*bass,rainbow);
      break;
    }
    case 1: {
      // white stripes, rotated 45 degrees
      float k = 0.8;
      float rs = 5.0;
      float cd = 1.0-distance(u_skyVec0,u_skyVec1)*0.01;
      float rb = bass*.5;
      float oh = highs;
      rb+=rb;
      oh+=oh;
      vec2 rsuv = rotate2d(suv,rb,vec2(oh));      
      vec2 resol = vec2(rsuv.x*u_skyVec0.y*.8,rsuv.y*u_skyVec1.y*.8);
      float stripesr = 1.0-(Osc(resol, rs, vec2(0.0)*cd, bass*.1, vec2(highs), k, 0.48, 0.51)*Osc(resol, rs, vec2(0.0)*cd, 1.57+highs*.1, vec2(highs), k, 0.48, 0.51));  
      float stripesg = 1.0-(Osc(resol, rs, vec2(0.2)*cd, bass*.1, vec2(highs), k, 0.48, 0.51)*Osc(resol, rs, vec2(0.2)*cd, 1.57+highs*.1, vec2(highs), k, 0.48, 0.51));  
      float stripesb = 1.0-(Osc(resol, rs, vec2(0.4)*cd, bass*.1, vec2(highs), k, 0.48, 0.51)*Osc(resol, rs, vec2(0.4)*cd, 1.57+highs*.1, vec2(highs), k, 0.48, 0.51));  
      float nb = psrdnoise(uv * 20.0*bass, vec2(0.0), 0.0, g);     
      vec3 rc = red   * stripesr;
      vec3 gc = green * stripesg;
      vec3 bc = blue  * stripesb;
      vec3 rgb = rc + gc + bc;
      Palette bg = PAL5;
      bg.d += vec3(0.1 * sin(u_time));
      bg.a += vec3(0.05 * sin(u_time));//a and b must match for this shrinking
      bg.b -= vec3(0.05 * abs(sin(u_time)));//a and b must match for this shrinking
      bg.c += vec3(0.0002 * sin(u_time));
      color = bias(palette(bass*(nb*.5),bg)*abs(u_skyVec0.x)+rgb,(bass*highs)*.9);
      break;
    }
   case 2: {
      // white stripes, rotated 45 degrees
      float k = 0.8;
      float rs = 3.0;
      float cd = 1.0-distance(u_skyVec0,u_skyVec1)*0.01;
      float kr = 0.0;
      vec2 kal = abs(suv - 0.5);
      vec2 rot = rotate2d(kal, radians(mod(u_time*2.0, 360.0)), vec2(0.0,0.0));
      vec2 resol = vec2(rot.x*cd*.35*u_skyVec0.y,rot.y*cd*.35*u_skyVec1.y);
      float stripesr = 1.0-(Osc(resol, rs, vec2(0.0), 0.0, vec2(0.0), k, 0.48, 0.51)*Osc(resol, rs, vec2(0.0)*cd, 1.57, vec2(0.0), k, 0.48, 0.51));  
      float stripesg = 1.0-(Osc(resol, rs, vec2(0.2)*bass, 0.0, vec2(0.0), k, 0.48, 0.51)*Osc(resol, rs, vec2(0.2)*highs, 1.57, vec2(0.0), k, 0.48, 0.51));  
      float stripesb = 1.0-(Osc(resol, rs, vec2(0.4)*bass, 0.0, vec2(0.0), k, 0.48, 0.51)*Osc(resol, rs, vec2(0.4)*highs, 1.57, vec2(0.0), k, 0.48, 0.51));  
      vec3 rc = red   * stripesr;
      vec3 gc = green * stripesg;
      vec3 bc = blue  * stripesb;
      vec3 rgb = ((rc + gc + bc)*bass)+(rc + gc + bc)*.5;
      vec3 rgb2 = vec3(1.0)-rgb;
      if(flip){color = rgb2;}else{color=rgb;}      
      break;
    }
    default:
      break;   // black
  }
  
  return vec4(bias(color, 0.7), 1.0f);
}