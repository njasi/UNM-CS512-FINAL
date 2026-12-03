#version 300 es
// Copy of PotatoEngine/src/shaders/fragment/phongTextured.frag for the TV scene floor.
// Changes: highp instead of mediump, the 2D psrdnoise from sky.frag on the base color so it looks like concrete,
// and soft edged spotlights (see LIGHT_SPOT in phongShading).
precision highp float;
#define MAX_LIGHTS 64

in vec3 vColor;
in vec3 vPosition;
in vec3 vNormal;
in vec3 vTangent;
in vec2 vTexCoord;

out vec4 fragColor;

const int LIGHT_POINT = 0;
const int LIGHT_SPOT = 1;
const int LIGHT_DIRECTIONAL = 2;

struct Material {
    vec3 ka;
    vec3 kd;
    vec3 ks;
    float specularExp;
    float alpha;
};

// Material mat;
uniform Material mat;

// TODO secondary albedo map that can be blended?
// an array of maps would be great, but easier to just have 2
// think most effects will be achievable with 3 so maybe 3?
// - normal (top layer only)
// - multiply (direct multiplication of pixel colors)
// - screen (inverse multiplication 1 - (1-top)(1-bottom))
// - subtract (subtract pixel values (- value becomes black))
// - additive (add pixel values (above 1 becomes white))
// - darken (take the darkest pixel)
// - lighten (take the lightest pixel)
// these are all really easy to implement so this might be my next step
// oh after reimplementing phong mat information on the textured materials....
uniform sampler2D uColorRampMap;
uniform bool uUseColorRampMap;
uniform vec2 uTileColorRamp;

uniform sampler2D uColorRampSecondaryMap;
uniform bool uUseColorRampSecondaryMap;
uniform vec2 uTileColorRampSecondary;

uniform sampler2D uAlbedoMap;
uniform bool uUseAlbedoMap;
uniform vec2 uTileAlbedo;

uniform sampler2D uAlbedo2Map;
uniform bool uUseAlbedo2Map;
uniform vec2 uTileAlbedo2;
// TODO actually use
uniform vec2 uAlbedoBlendMode;

uniform sampler2D uBumpMap;
uniform bool uUseBumpMap;
uniform vec2 uTileBump;
uniform float uBumpScale;

uniform sampler2D uNormalMap;
uniform bool uUseNormalMap;
uniform vec2 uTileNormal;
uniform float uNormalScale;

uniform sampler2D uDisplacementMap;
uniform bool uUseDisplacementMap;
uniform vec2 uTileDisplacement;
uniform float uDisplacementU;
uniform float uDisplacementV;
uniform float uDisplacementStrength;

layout(std140) uniform LightBlock {
    // x, y, z, type
    vec4 positionType[MAX_LIGHTS];
    // r, g, b, intensity
    vec4 colorIntensity[MAX_LIGHTS];
    // attA, attB, attC, cutoff
    vec4 attenuationCutoff[MAX_LIGHTS];
    // dirX, dirY, dirZ, spotExponent
    vec4 directionExponent[MAX_LIGHTS];
};

uniform int uLightCount;
uniform uint uLightMask[4];

// test if a light is enabled in the bitmap
bool isLightEnabled(int i) {
    uint word = uLightMask[i / 32];
    uint bit = 1u << uint(i % 32);

    return (word & bit) != 0u;
}

// convert RGB to luminance (Rec._601 standard, https://en.wikipedia.org/wiki/Rec._601)
// or you can use a height map texture
float height(vec2 uv) {
    vec3 c = texture(uBumpMap, uv).rgb;
    return 1.f - dot(c, vec3(0.299f, 0.587f, 0.114f));
}

// steal the normal shading from the provided hw6 source
vec3 getShadingNormal(vec2 uv) {
    vec3 N = normalize(vNormal);

    // if there is no normal/bump make sure we use the surface normal directly
    // important that this does not get multiplied against TBN like the others
    // was why things looked wonkyy
    if(!uUseNormalMap && !uUseBumpMap) {
        return N;
    }

    vec3 T = normalize(vTangent - dot(vTangent, N) * N);
    vec3 B = cross(N, T);
    mat3 TBN = mat3(T, B, N);

    vec3 n = vec3(0.0f, 0.0f, 1.0f);

    if(uUseNormalMap) {
        // Normal mapping: the texture stores the tangent-space normal in [0, 1]
        n = texture(uNormalMap, uv * uTileNormal).rgb * 2.0f - 1.0f;
        n.xy *= uNormalScale;
    }

    if(uUseBumpMap) {
        // Bump mapping: tilt the normal against the gradient of the height field
        vec2 du = vec2(1.0f / float(textureSize(uBumpMap, 0).x), 0.0f);
        vec2 dv = vec2(0.0f, 1.0f / float(textureSize(uBumpMap, 0).y));

        float dhdu = (height(uv * uTileBump + du) -
            height(uv * uTileBump - du)) * 0.5f;
        float dhdv = (height(uv * uTileBump + dv) -
            height(uv * uTileBump - dv)) * 0.5f;

        n = vec3(-uBumpScale * dhdu, -uBumpScale * dhdv, 1.0f);
    }

    return normalize(TBN * normalize(n));
}

// given the Light source, calculate the contribution
// ambient light has 
vec3 ambient(vec3 baseColor) {
    return mat.ka * baseColor;
}

// calculate the overall phong lighting value for one light
vec3 phongShading(
    vec3 N,
    vec3 baseColor,
    vec3 position,
    vec3 color,
    vec3 direction,
    vec3 attenuation,
    float intensity,
    float cutoff,
    float spotExponent,
    int type
) {
    vec3 L;
    float fatt = 1.f;

    if(type == LIGHT_DIRECTIONAL) {
        L = normalize(-direction);
    } else {
        vec3 _L = position - vPosition;
        float d = length(_L);
        L = normalize(_L);
        fatt = 1.0f / (attenuation.x + attenuation.y * d + attenuation.z * d * d);

        if(type == LIGHT_SPOT) {
            // TV scene: spotlights with a soft edge. spotExponent holds the softness here: how much of
            // the cone, from the edge in, fades out (0 = hard edge, 1 = fades all the way from the middle)
            float spotCos = dot(normalize(direction), normalize(-_L));
            float softness = clamp(spotExponent, 0.01f, 1.0f);
            fatt *= smoothstep(cos(cutoff), cos(cutoff * (1.0f - softness)), spotCos);
        }
    }

    vec3 V = normalize(-vPosition);
    vec3 R = reflect(-L, N);

    float diff = max(dot(N, L), 0.0f);
    float spec = pow(max(dot(V, R), 0.0f), mat.specularExp);

    return fatt * intensity * color * vec3(mat.kd * baseColor * diff + mat.ks * spec);
}

// get the displaced uv coord if the displacement map is enabled
vec2 getDisplacedUV() {
    if(!uUseDisplacementMap) {
        return vTexCoord;
    }
    vec2 displacementUV = vTexCoord + vec2(uDisplacementU, uDisplacementV);
    displacementUV *= uTileDisplacement;
    // unsure if this is standard but this layout makes the most sense to me
    // black (mapped to -1) shifts down-left
    // white (mapped to+1) shifts up-right.
    float displacement = texture(uDisplacementMap, displacementUV).r * 2.0f - 1.0f;

    // base reasonable strength, may abandon the 0.05 for more transparent
    // control on the user end?
    float strength = uDisplacementStrength == 0.f ? 1.f : uDisplacementStrength;
    float displacementScale = 0.05f * strength;

    return vTexCoord + vec2(displacement) * displacementScale;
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

const float FLOOR_OFFSET = 0.25;   // added to the floor's color everywhere, lit or not

void main() {
    // mat.ka = vec3(0.2f, 0.2f, 0.2f);
    // mat.kd = vec3(0.8f, 0.8f, 0.8f);
    // mat.ks = vec3(0.f, 0.f, 0.f);
    // mat.specularExp = 1.0f;
    // mat.alpha = 1.0f;

    vec2 uv = getDisplacedUV();

    vec4 texel = vec4(1.0f);

    if(uUseAlbedoMap) {
        texel = texture(uAlbedoMap, uv * uTileAlbedo);

        if(uUseColorRampMap) {

            // NOTE: get luminance => assuming we gonna color ramp only grayscale
            float lum = dot(texel.rgb, vec3(0.299f, 0.587f, 0.114f));
            texel.rgb = vec3(1.0f);
            texel.rgb = texture(uColorRampMap, vec2(lum, 0.5f)).rgb;
        }
    }

    // apply secondary albedo
    if(uUseAlbedo2Map) {
        vec3 albedo2 = texture(uAlbedo2Map, uv * uTileAlbedo2).rgb;

        if(uUseColorRampSecondaryMap) {
            // NOTE: get luminance => assuming we gonna color ramp only grayscale
            float lum = dot(albedo2, vec3(0.299f, 0.587f, 0.114f));
            albedo2 = texture(uColorRampSecondaryMap, vec2(lum, 0.5f)).rgb;
        }

        // later switch on uAlbedoBlendMode but for now i just need lighten
        texel.rgb = max(texel.rgb, albedo2);
    }

    // maybe blending mode options between vColor & texel?
    vec3 baseColor = vColor * texel.rgb;

    // concrete: fine 2D noise on the base color (0.6 to 1, never black)
    vec2 g;
    float n = psrdnoise(vTexCoord * 170.0, vec2(0.0), 0.0, g);
    baseColor *= 0.8 + 0.2 * n;
    vec3 N = getShadingNormal(uv);

    // ambient only calcuated once
    vec3 totalColor = ambient(baseColor);

    // NOTE: per object light culling, not needed if low number of lights
    //       probably add a bool to disable it somewhere by default...
    for(int i = 0; i < uLightCount && i < MAX_LIGHTS; ++i) {
        if(!isLightEnabled(i)) {
            continue;
        }

        vec3 position = positionType[i].xyz;
        int type = int(positionType[i].w);

        vec3 color = colorIntensity[i].rgb;
        float intensity = colorIntensity[i].w;

        vec3 attenuation = attenuationCutoff[i].xyz;
        float cutoff = attenuationCutoff[i].w;

        vec3 direction = directionExponent[i].xyz;
        float spotExponent = directionExponent[i].w;

        totalColor += phongShading(N, baseColor, position, color, direction, attenuation, intensity, cutoff, spotExponent, type);
    }

    // concrete: an offset so the floor outside the spotlights is gray, not black
    totalColor = clamp(totalColor + FLOOR_OFFSET * baseColor, 0.0f, 1.0f);

    fragColor = vec4(totalColor, mat.alpha);
}
