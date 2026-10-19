/*
 * Shaders for the particle hero. Own GLSL (not iyo's): state texture XY = position,
 * ZW = velocity; the simulation pulls each point toward the zero lines of a
 * radial / grid / square field mixed with a Chladni plate (four Newton-like
 * projections, step .4) or toward a word, and pushes it away from the pointer.
 */

export const fullscreenVertex = `#version 300 es
precision highp float;
out vec2 vUv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  vUv = p;
  gl_Position = vec4(p * 2. - 1., 0., 1.);
}`;

export const simulationFragment = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uState, uMask;
uniform float uTime, uDt, uMix, uFrequency, uDistortion, uNoise, uJitter, uMouseSpeed, uAspect;
uniform vec2 uModes, uMouse;
uniform int uPattern;
out vec4 outState;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
float field(vec2 p) {
  float base = sin(length(p) * uFrequency * .35);
  if (uPattern == 1) base = sin(p.x * uFrequency * .35) * sin(p.y * uFrequency * .35);
  if (uPattern == 2) base = sin(max(abs(p.x), abs(p.y)) * uFrequency * .35);
  float chladni = sin(uModes.x * 3.14159265 * (p.x + 1.) * .5) * sin(uModes.y * 3.14159265 * (p.y + 1.) * .5);
  float spots = (hash(floor(p * 12.)) - .5) * uNoise * .08;
  float jitter = sin(uTime * 42. + hash(p * 30.) * 6.283) * uJitter * .015;
  return mix(base, chladni, clamp(uDistortion * .2, 0., .85)) + spots + jitter;
}
void main() {
  vec4 state = texture(uState, vUv);
  vec2 pos = state.xy;
  vec2 vel = state.zw;
  vec2 p = (vUv - .5) * 2.;
  for (int i = 0; i < 4; i++) {
    float f = field(p);
    float e = .003;
    vec2 g = vec2(field(p + vec2(e, 0.)) - field(p - vec2(e, 0.)), field(p + vec2(0., e)) - field(p - vec2(0., e))) / (2. * e);
    float q = dot(g, g);
    if (q > .00001) p -= f * g / q * .4;
  }
  vec2 word = texture(uMask, vUv).xy;
  float text = step(hash(vUv), uMix);
  vec2 target = mix(p * .88, word, text);
  target.x *= max(uAspect, 1.);
  float dt60 = uDt * 60.;
  vel *= pow(.91, dt60);
  vec2 delta = target - pos;
  float dist = length(delta);
  if (dist > .004 * (1. - text)) vel += delta / max(dist, .00001) * mix(.0016, .0009, text) * dt60;
  vec2 away = pos - uMouse;
  float r = length(away);
  vel += away / max(r, .0001) * (1. - smoothstep(0., .28, r)) * uMouseSpeed * .017 * dt60;
  vel += vec2(sin(uTime + vUv.x * 400.), cos(uTime + vUv.y * 400.)) * .00003 * dt60;
  pos += vel * dt60;
  outState = vec4(pos, vel);
}`;

export const pointsVertex = `#version 300 es
precision highp float;
uniform sampler2D uState;
uniform int uSize;
uniform float uAspect, uDpr, uPointSize;
void main() {
  ivec2 uv = ivec2(gl_VertexID % uSize, gl_VertexID / uSize);
  vec2 p = texelFetch(uState, uv, 0).xy;
  gl_Position = vec4(p.x / max(uAspect, 1.), p.y, 0., 1.);
  gl_PointSize = uPointSize * uDpr;
}`;

export const pointsFragment = `#version 300 es
precision highp float;
uniform vec3 uColor;
uniform float uOpacity;
out vec4 outColor;
void main() {
  float a = (1. - smoothstep(.12, .5, length(gl_PointCoord - .5))) * .44 * uOpacity;
  outColor = vec4(uColor, a);
}`;
