#version 300 es
precision highp float;

in vec2 vUV;
uniform sampler2D u_phong;
uniform sampler2D u_ray;
uniform sampler2D u_history;
uniform float u_splitAngle;
uniform float u_fadeRatio;
out vec4 outColor;

void main() {
    vec2 resolution = vec2(textureSize(u_phong, 0));
    vec2 p = (vUV - vec2(0.5)) * resolution;
    vec2 direction = vec2(cos(u_splitAngle), sin(u_splitAngle));
    float side = dot(p, direction);

    vec3 current = side < 0.0
        ? texture(u_phong, vUV).rgb
        : texture(u_ray, vUV).rgb;

    if (u_fadeRatio > 0.0) {
        vec3 history = texture(u_history, vUV).rgb;
        current = mix(current, history, u_fadeRatio);
    }
    outColor = vec4(current, 1.0);
}
