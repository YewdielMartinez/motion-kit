export const blurFragment = `
void main() {
  vec2 uv = cover(vUv, uImageSize0);
  float angle = uProgress * 1.5707963;
  vec2 delta = vec2(cos(angle), sin(angle)) * uAmount / uImageSize0;
  vec4 color = texture2D(uImage0, uv) * .1964825501511404;
  color += (texture2D(uImage0, uv + delta * 1.411764705882353) + texture2D(uImage0, uv - delta * 1.411764705882353)) * .2969069646728344;
  color += (texture2D(uImage0, uv + delta * 3.2941176470588234) + texture2D(uImage0, uv - delta * 3.2941176470588234)) * .09447039785044732;
  color += (texture2D(uImage0, uv + delta * 5.176470588235294) + texture2D(uImage0, uv - delta * 5.176470588235294)) * .010381362401148057;
  gl_FragColor = color;
}`;
