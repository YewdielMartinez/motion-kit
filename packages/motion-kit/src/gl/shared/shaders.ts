export const fullscreenVertex = `
attribute vec2 position;
varying vec2 vUv;
void main() {
  vUv = position * .5 + .5;
  gl_Position = vec4(position, 0., 1.);
}`;

export const fragmentHeader = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uImage0;
uniform sampler2D uImage1;
uniform vec2 uSize;
uniform vec2 uImageSize0;
uniform vec2 uImageSize1;
uniform float uTime;
uniform float uProgress;
uniform float uAmount;
uniform float uHasImage;
vec2 cover(vec2 uv, vec2 imageSize) {
  float aspect = uSize.x / uSize.y;
  float imageAspect = imageSize.x / imageSize.y;
  vec2 scale = vec2(min(aspect / imageAspect, 1.), min(imageAspect / aspect, 1.));
  return (uv - .5) * scale + .5;
}
float noise(vec2 point) {
  return fract(sin(dot(point, vec2(12.9898, 78.233))) * 43758.5453);
}
`;
