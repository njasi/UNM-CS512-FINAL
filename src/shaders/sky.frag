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

//===================================3d==========================
//
// psrdnoise3.glsl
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
// Periodic (tiling) 3-D simplex noise (tetrahedral lattice gradient noise)
// with rotating gradients and analytic derivatives.
//
// This is (yet) another variation on simplex noise. Unlike previous
// implementations, the grid is axis-aligned to permit rectangular tiling.
// The noise pattern can be made to tile seamlessly to any integer periods
// up to 289 units in the x, y and z directions. Specifying a longer
// period than 289 will result in errors in the noise field.
//
// This particular version of 3-D noise also implements animation by rotating
// the generating gradient at each lattice point around a pseudo-random axis.
// The rotating gradients give the appearance of a swirling motion, and
// can serve a similar purpose for animation as motion along the fourth
// dimension in 4-D noise. 
//
// The rotating gradients in conjunction with the built-in ability to
// compute exact analytic derivatives allow for "flow noise" effects
// as presented by Ken Perlin and Fabrice Neyret.
//

// Use Perlin's rotated grid instead of the new tiling grid?
// Enabling this adds about 1% to the execution time and
// requires all periods to be multiples of 3. Other
// integer periods can be specified, but when not evenly
// divisible by 3, the actual period will be 3 times longer.
// Take care not to overstep the maximum allowed period (288).
//#define PERLINGRID

// Enable faster gradient rotations?
// Enabling this saves about 10% on execution time,
// but the function will not run faster for alpha = 0.
//#define FASTROTATION


// Permutation polynomial for the hash value
vec4 permute(vec4 x) {
     vec4 xm = mod(x, 289.0);
     return mod(((xm*34.0)+10.0)*xm, 289.0);
}

//
// 3-D tiling simplex noise with rotating gradients and first order
// analytical derivatives.
// "vec3 x" is the point (x,y,z) to evaluate
// "vec3 period" is the desired periods along x,y,z, up to 289.
// (If Perlin's grid is used, multiples of 3 up to 288 are allowed.)
// "float alpha" is the rotation (in radians) for the swirling gradients.
// The "float" return value is the noise value, and
// the "out vec3 gradient" argument returns the x,y,z partial derivatives.
//
// The function executes 15-20% faster if alpha is constant == 0.0
// across all fragments being executed in parallel.
// (This speedup will not happen if FASTROTATION is enabled. Do not specify
// FASTROTATION if you are not actually going to use the rotation.)
//
// Setting any period to 0.0 or a negative value will skip the periodic
// wrap for that dimension. Setting all periods to 0.0 makes the function
// execute 10-15% faster.
//
// Not using the return value for the gradient will make the compiler
// eliminate the code for computing it. This speeds up the function by
// around 10%.
//
float psrdnoise(vec3 x, vec3 period, float alpha, out vec3 gradient)
{

#ifndef PERLINGRID
  // Transformation matrices for the axis-aligned simplex grid
  const mat3 M = mat3(0.0, 1.0, 1.0,
                      1.0, 0.0, 1.0,
                      1.0, 1.0, 0.0);

  const mat3 Mi = mat3(-0.5, 0.5, 0.5,
                        0.5,-0.5, 0.5,
                        0.5, 0.5,-0.5);
#endif

  vec3 uvw;

  // Transform to simplex space (tetrahedral grid)
#ifndef PERLINGRID
  // Use matrix multiplication, let the compiler optimise
  uvw = M * x;
#else
  // Optimised transformation to uvw (slightly faster than
  // the equivalent matrix multiplication on most platforms)
  uvw = x + dot(x, vec3(1.0/3.0));
#endif

  // Determine which simplex we're in, i0 is the "base corner"
  vec3 i0 = floor(uvw);
  vec3 f0 = fract(uvw); // coords within "skewed cube"

  // To determine which simplex corners are closest, rank order the
  // magnitudes of u,v,w, resolving ties in priority order u,v,w,
  // and traverse the four corners from largest to smallest magnitude.
  // o1, o2 are offsets in simplex space to the 2nd and 3rd corners.
  vec3 g_ = step(f0.xyx, f0.yzz); // Makes comparison "less-than"
  vec3 l_ = 1.0 - g_;             // complement is "greater-or-equal"
  vec3 g = vec3(l_.z, g_.xy);
  vec3 l = vec3(l_.xy, g_.z);
  vec3 o1 = min( g, l );
  vec3 o2 = max( g, l );

  // Enumerate the remaining simplex corners
  vec3 i1 = i0 + o1;
  vec3 i2 = i0 + o2;
  vec3 i3 = i0 + vec3(1.0);

  vec3 v0, v1, v2, v3;

  // Transform the corners back to texture space
#ifndef PERLINGRID
  v0 = Mi * i0;
  v1 = Mi * i1;
  v2 = Mi * i2;
  v3 = Mi * i3;
#else
  // Optimised transformation (mostly slightly faster than a matrix)
  v0 = i0 - dot(i0, vec3(1.0/6.0));
  v1 = i1 - dot(i1, vec3(1.0/6.0));
  v2 = i2 - dot(i2, vec3(1.0/6.0));
  v3 = i3 - dot(i3, vec3(1.0/6.0));
#endif

  // Compute vectors to each of the simplex corners
  vec3 x0 = x - v0;
  vec3 x1 = x - v1;
  vec3 x2 = x - v2;
  vec3 x3 = x - v3;

  if(any(greaterThan(period, vec3(0.0)))) {
    // Wrap to periods and transform back to simplex space
    vec4 vx = vec4(v0.x, v1.x, v2.x, v3.x);
    vec4 vy = vec4(v0.y, v1.y, v2.y, v3.y);
    vec4 vz = vec4(v0.z, v1.z, v2.z, v3.z);
	// Wrap to periods where specified
	if(period.x > 0.0) vx = mod(vx, period.x);
	if(period.y > 0.0) vy = mod(vy, period.y);
	if(period.z > 0.0) vz = mod(vz, period.z);
    // Transform back
#ifndef PERLINGRID
    i0 = M * vec3(vx.x, vy.x, vz.x);
    i1 = M * vec3(vx.y, vy.y, vz.y);
    i2 = M * vec3(vx.z, vy.z, vz.z);
    i3 = M * vec3(vx.w, vy.w, vz.w);
#else
    v0 = vec3(vx.x, vy.x, vz.x);
    v1 = vec3(vx.y, vy.y, vz.y);
    v2 = vec3(vx.z, vy.z, vz.z);
    v3 = vec3(vx.w, vy.w, vz.w);
    // Transform wrapped coordinates back to uvw
    i0 = v0 + dot(v0, vec3(1.0/3.0));
    i1 = v1 + dot(v1, vec3(1.0/3.0));
    i2 = v2 + dot(v2, vec3(1.0/3.0));
    i3 = v3 + dot(v3, vec3(1.0/3.0));
#endif
	// Fix rounding errors
    i0 = floor(i0 + 0.5);
    i1 = floor(i1 + 0.5);
    i2 = floor(i2 + 0.5);
    i3 = floor(i3 + 0.5);
  }

  // Compute one pseudo-random hash value for each corner
  vec4 hash = permute( permute( permute( 
              vec4(i0.z, i1.z, i2.z, i3.z ))
            + vec4(i0.y, i1.y, i2.y, i3.y ))
            + vec4(i0.x, i1.x, i2.x, i3.x ));

  // Compute generating gradients from a Fibonacci spiral on the unit sphere
  vec4 theta = hash * 3.883222077;  // 2*pi/golden ratio
  vec4 sz    = hash * -0.006920415 + 0.996539792; // 1-(hash+0.5)*2/289
  vec4 psi   = hash * 0.108705628 ; // 10*pi/289, chosen to avoid correlation

  vec4 Ct = cos(theta);
  vec4 St = sin(theta);
  vec4 sz_prime = sqrt( 1.0 - sz*sz ); // s is a point on a unit fib-sphere

  vec4 gx, gy, gz;

  // Rotate gradients by angle alpha around a pseudo-random ortogonal axis
#ifdef FASTROTATION
  // Fast algorithm, but without dynamic shortcut for alpha = 0
  vec4 qx = St;         // q' = norm ( cross(s, n) )  on the equator
  vec4 qy = -Ct; 
  vec4 qz = vec4(0.0);

  vec4 px =  sz * qy;   // p' = cross(q, s)
  vec4 py = -sz * qx;
  vec4 pz = sz_prime;

  psi += alpha;         // psi and alpha in the same plane
  vec4 Sa = sin(psi);
  vec4 Ca = cos(psi);

  gx = Ca * px + Sa * qx;
  gy = Ca * py + Sa * qy;
  gz = Ca * pz + Sa * qz;
#else
  // Slightly slower algorithm, but with g = s for alpha = 0, and a
  // useful conditional speedup for alpha = 0 across all fragments
  if(alpha != 0.0) {
    vec4 Sp = sin(psi);          // q' from psi on equator
    vec4 Cp = cos(psi);

    vec4 px = Ct * sz_prime;     // px = sx
    vec4 py = St * sz_prime;     // py = sy
    vec4 pz = sz;

    vec4 Ctp = St*Sp - Ct*Cp;    // q = (rotate( cross(s,n), dot(s,n))(q')
    vec4 qx = mix( Ctp*St, Sp, sz);
    vec4 qy = mix(-Ctp*Ct, Cp, sz);
    vec4 qz = -(py*Cp + px*Sp);

    vec4 Sa = vec4(sin(alpha));       // psi and alpha in different planes
    vec4 Ca = vec4(cos(alpha));

    gx = Ca * px + Sa * qx;
    gy = Ca * py + Sa * qy;
    gz = Ca * pz + Sa * qz;
  }
  else {
    gx = Ct * sz_prime;  // alpha = 0, use s directly as gradient
    gy = St * sz_prime;
    gz = sz;  
  }
#endif

  // Reorganize for dot products below
  vec3 g0 = vec3(gx.x, gy.x, gz.x);
  vec3 g1 = vec3(gx.y, gy.y, gz.y);
  vec3 g2 = vec3(gx.z, gy.z, gz.z);
  vec3 g3 = vec3(gx.w, gy.w, gz.w);

  // Radial decay with distance from each simplex corner
  vec4 w = 0.5 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3));
  w = max(w, 0.0);
  vec4 w2 = w * w;
  vec4 w3 = w2 * w;

  // The value of the linear ramp from each of the corners
  vec4 gdotx = vec4(dot(g0,x0), dot(g1,x1), dot(g2,x2), dot(g3,x3));

  // Multiply by the radial decay and sum up the noise value
  float n = dot(w3, gdotx);

  // Compute the first order partial derivatives
  vec4 dw = -6.0 * w2 * gdotx;
  vec3 dn0 = w3.x * g0 + dw.x * x0;
  vec3 dn1 = w3.y * g1 + dw.y * x1;
  vec3 dn2 = w3.z * g2 + dw.z * x2;
  vec3 dn3 = w3.w * g3 + dw.w * x3;
  gradient = 39.5 * (dn0 + dn1 + dn2 + dn3);

  // Scale the return value to fit nicely into the range [-1,1]
  return 39.5 * n;
}
//======================curl noise=============================
// Curl noise: Bridson, Hourihan & Nordenstam 2007, https://doi.org/10.1145/1276377.1276435
// 2D: the curl of a scalar potential psi is (dpsi/dy, -dpsi/dx)
vec2 curlNoise(vec2 p, float t) {
  vec2 gr;
  psrdnoise(p, vec2(0.0), t, gr);
  return vec2(gr.y, -gr.x);
}

// 3D: the curl of a vector potential (psi1, psi2, psi3), each a noise offset from the others
vec3 curlNoise(vec3 p, float t) {
  vec3 g1, g2, g3;
  psrdnoise(p, vec3(0.0), t, g1);
  psrdnoise(p + vec3(31.4, 47.2, 12.9), vec3(0.0), t, g2);
  psrdnoise(p + vec3(-23.7, 15.1, 58.3), vec3(0.0), t, g3);
  return vec3(g3.y - g2.z, g1.z - g3.x, g2.x - g1.y);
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
  float amp        = bass+highs;
  float beat = u_skyVec2.x;//1 on the frame of the beat and then decays copuld be cool
  float beatCount = u_skyVec2.y;//countyer fot the beats
  bool flip = mod(floor(beatCount / 8.0), 2.0) == 1.0;
  if (caseTest == 5) caseTest = int(fract(sin(floor(beatCount / 32.0) * 78.233) * 43758.5453) * 5.0);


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
      // audio: in the Fuse patch all three came from the Meter's Level
      float starBounce = bass+highs/2.0;
      float orbSize    = bass+highs;
      

      vec2 tc  = vec2(uv.x, 1.0 - uv.y);    // sky coords from the ray, Fuse TexCoord style (y = 0 at top)
      // vec2 stc = vec2(suv.x, 1.0 - suv.y);  // SCREEN VERSION: screen coords for the orb

      // orb direction from the camera: x = right, y = up, -z = straight ahead
      // (0.26, 0.27, -1.0) = top right of the starting view, same spot as Fuse's (0.76, 0.23)
      // bigger x/y moves it further out; if your camera starts facing +Z, flip the signs of x and z
      vec3 orbDir = normalize(vec3(0.50, 0.1, -1.0));
      float orbScale = 0.35;  // overall orb size: lower = farther away (1.0 = Fuse size, was 0.7)

      // Fuse gradient noise
      // [0] = RAINBOW NOISE: frequency is the 600.0 in tc * 600.0 (was 100.0; raise it for finer noise)
      // [1] = orb noise
      // Integrator adds 0.02 per frame = 1.2 per second at 60 fps
      vec3 gp[2] = vec3[2](vec3(tc * 600.0, u_time * 1.2 + starBounce * 1.07),
                           vec3(d.xy * 11.36, amp));   // orb noise (was 34.08, before that 5.68)
                           
      float gn[2];
      for (int j = 0; j < 2; j++) {
        vec3 i = floor(gp[j]), f = fract(gp[j]), u = f * f * (3.0 - 2.0 * f);
        float c[8];
        for (int k = 0; k < 8; k++) {
          vec3 o = vec3(k & 1, (k >> 1) & 1, k >> 2);
          vec3 h = fract((i + o) * vec3(0.1031, 0.1030, 0.0973));
          h += dot(h, h.yxz + 19.19);
          h = fract((h.xxy + h.yxx) * h.zyx);
          c[k] = dot(h * 2.0 - 1.0, f - o);
        }
        gn[j] = 2.0 * mix(mix(mix(c[0], c[1], u.x), mix(c[2], c[3], u.x), u.y),
                          mix(mix(c[4], c[5], u.x), mix(c[6], c[7], u.x), u.y), u.z);
      }

      // Fuse random noise, frequency 12 (star mask / SPARKLE, was 2)
      float r = 0.0;
      for (int k = 0; k < 4; k++) {
        vec3 p = fract((tc * 12.0 * (float(k + 1) * 0.132) * 1500.0 + 50.0).xyx * 0.1031);
        p += dot(p, p.yzx + 33.33);
        r += fract((p.x + p.y) * p.z);
      }
      r /= 4.0;

      // stars: rainbow noise (gn[0]) colored by the palette, masked by the random noise
      float a = clamp(gn[0], 0.0, 1.0);
      float m = a * step(r, 0.17);
      vec3 rainbow = palette(a, PAL0);   // RAINBOW PALETTE: swap PAL0 for PAL1..PAL6
      float starLine = 0.4;    // STAR CUTOFF HEIGHT: 0.5 = horizon, 0.6 = about 18 degrees up, 1.0 = straight up
      float starSoft = 0.03;   // STAR EDGE SOFTNESS: smaller = sharper
      float skyMask = smoothstep(starLine - starSoft, starLine + starSoft, 1.0 - tc.y);
      vec3 stars = (rainbow * m + m) * skyMask;
      vec3 skyBlue = vec3(0.005,0.005,0.02);//*(1.0-skyMask);//reverse the skymask ans 

      // orb (Fuse smoothstep had Min > Max; same curve written as 1 - smoothstep)
      // distance between directions, so the orb is round; radius is in radians (0.07 = about 4 degrees)
      float s   = (0.07 + orbSize * 0.15) * orbScale;
      float orb = 1.0 - smoothstep(s - 0.02 * orbScale, s, distance(d, orbDir));

      float n2  = clamp(gn[1], -1.0, 1.0) + amp;

      color = stars * (1.0 - orb) + 0.7 * (orb * 0.7 + n2 * 0.99 * orb)+skyBlue;
      break;
    }
    case 2: {
      // white stripes, rotated 45 degrees
      float k = 0.8;
      float rs = 5.0;
      float cd = 1.0-distance(u_skyVec0,u_skyVec1)*0.01;
      float rb = bass*.5;
      float oh = highs;
      rb+=rb;
      oh+=oh;
      vec2 rsuv = rotate2d(suv,rb,vec2(oh));      
      float hl = u_skyVec0.y == 0.0 ? 1.0 : u_skyVec0.y;   // hands start at exactly 0 before a game has happened so it needs to check for it beecause it causes bad design
      float hr = u_skyVec1.y == 0.0 ? 1.0 : u_skyVec1.y;
      vec2 resol = vec2(rsuv.x*hl*.8,rsuv.y*hr*.8);
      //vec2 resol = vec2(rsuv.x*u_skyVec0.y*.8,rsuv.y*u_skyVec1.y*.8);   //it was 0 initially and was just one pixel color flashing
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
    /*
    case 3: {
      float aspect = uProjectionMatrix[1][1] / uProjectionMatrix[0][0];
      float dl = length((suv - ToScreen(u_skyVec0+(amp*.5))) * vec2(aspect, 1.0));
      float dr = length((suv - ToScreen(u_skyVec1+(amp*.5))) * vec2(aspect, 1.0));
      float area = 1.0 - smoothstep(0.1, 1.0, min(dl, dr));
      vec2 ruv = uv + vec2(amp) * 0.01;
      float r = 0.0;
      for (int k = 0; k < 4; k++) {
        vec3 p = fract((ruv * 12.0 * (float(k + 1) * 0.132) * 1500.0 + 50.0).xyx * 0.1031);
        p += dot(p, p.yzx + 33.33);
        r += fract((p.x + p.y) * p.z);
      }
      vec2 cn = curlNoise(uv * 20.0, u_time*area*2.0);
      vec3 rslt = vec3(cn * 0.25 * 0.5, .5)*r;
      float rsltf = (rslt.x*rslt.y*rslt.z)*.3;
      vec3 addback = vec3(rsltf,rsltf,rsltf)*(rslt*rsltf)+rsltf;
      if (all(lessThanEqual(addback, vec3(0.01)))) { addback += r*0.05; }
      color = addback;
      break;
    }
    */
    case 3: {
      float aspect = uProjectionMatrix[1][1] / uProjectionMatrix[0][0];
      float dl = length((suv - ToScreen(u_skyVec0+(amp*.5))) * vec2(aspect, 1.0));
      float dr = length((suv - ToScreen(u_skyVec1+(amp*.5))) * vec2(aspect, 1.0));
      float area = 1.0 - smoothstep(0.1, 1.0, min(dl, dr));
      vec2 ruv = uv + vec2(amp) * 0.01;
      float r = 0.0;
      for (int k = 0; k < 4; k++) {
        vec3 p = fract((ruv * 12.0 * (float(k + 1) * 0.132) * 1500.0 + 50.0).xyx * 0.1031);
        p += dot(p, p.yzx + 33.33);
        r += fract((p.x + p.y) * p.z);
      }
      //vec2 cn = curlNoise(uv * 20.0, u_time*area*2.0);
      vec2 cn = curlNoise(uv * 20.0 + vec2(amp * 0.5) * 0.5 * (1.0 - area), u_time*area*2.0);
      vec3 rslt = vec3(cn * 0.25 * 0.5, .5)*r;
      float rsltf = (rslt.x*rslt.y*rslt.z)*.3;
      vec3 addback = vec3(rsltf,rsltf,rsltf)*(rslt*rsltf)+rsltf;
      if (all(lessThanEqual(addback, vec3(0.01)))) { addback += r*0.05; }
      color = addback;
      break;
    }
   case 4: {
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