export const grainFragment = `
void main() {
  vec4 color = texture2D(uImage0, cover(vUv, uImageSize0));
  float grain = noise(floor(vUv * uSize) + floor(uTime * 24.)) - .5;
  gl_FragColor = vec4(color.rgb + grain * uAmount, color.a);
}`;
