export const matcapFragment = `
void main() {
  vec2 point = (vUv - .5) * 2.5;
  point.x *= uSize.x / uSize.y;
  float radius = length(point);
  if (radius > 1.) { gl_FragColor = vec4(.04, .06, .08, 1.); return; }
  vec3 normal = normalize(vec3(point, sqrt(max(0., 1. - dot(point, point)))));
  float angle = uTime * .2 + uProgress * 6.28318;
  vec2 rotated = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * normal.xy;
  vec2 matcapUv = rotated * .495 + .5;
  float hemisphere = clamp(1. - dot(normalize(vec3(1., -1., 1.)), normal), 0., 1.);
  vec3 metal = mix(vec3(.1), vec3(1.), hemisphere) + pow(normal.z, 24.) * uAmount;
  vec3 mapped = texture2D(uImage0, matcapUv).rgb;
  metal = mix(metal, mapped + metal * .15, uHasImage);
  gl_FragColor = vec4(metal, 1.);
}`;
