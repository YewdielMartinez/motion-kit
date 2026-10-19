export const liquidFragment = `
void main() {
  float center = 1. - smoothstep(0., .5, distance(vUv, vec2(.5)));
  vec2 wave = vec2(sin(vUv.y * 18. + uTime), cos(vUv.x * 20. - uTime));
  vec2 distortion = wave * center * uAmount;
  vec2 currentUv = cover(vUv + distortion * uProgress, uImageSize0);
  vec2 nextUv = cover(vUv - distortion * (1. - uProgress), uImageSize1);
  gl_FragColor = mix(texture2D(uImage0, currentUv), texture2D(uImage1, nextUv), uProgress);
}`;
