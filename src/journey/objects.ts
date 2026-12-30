import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { glass, surfaceVertex } from "./shaders";

export type Uniforms = Record<string, T.IUniform>;
export const finish = (shader: string) => shader.trim().slice(0, -1) + "\n#include <colorspace_fragment>\n}";
const tau = Math.PI * 2;

function crystal(base: Uniforms, metal: number, lines = 0) {
  return new T.ShaderMaterial({
    vertexShader: surfaceVertex,
    fragmentShader: finish(glass),
    uniforms: { ...base, metal: { value: metal }, lines: { value: lines } },
    side: T.DoubleSide,
  });
}

// Polished continuous rings. The fine concentric inlays live in the
// material so they cannot alternate depth with the glass as it rotates.
const haloGlass = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vN, vP;
  uniform sampler2D env;
  uniform vec2 resolution;
  uniform float aspect, metal;
  void main(){
    vec3 n=normalize(vN), eye=normalize(-vP);
    vec3 r=reflect(-eye,n);
    float rim=pow(1.-clamp(dot(eye,n),0.,1.),2.);
    vec2 uv=gl_FragCoord.xy/resolution;
    vec2 bend=refract(-eye,n,.7).xy * vec2(.14/aspect,.14);
    vec3 through=sqrt(textureLod(env,uv+bend,3.).rgb);
    vec3 brass=mix(vec3(.66,.36,.18),vec3(1.,.86,.62),.5+.5*r.y);
    vec3 hue=mix(vec3(.28,.66,.6),brass,metal);
    float key=dot(r,normalize(vec3(-.54,.8,.37)));
    float shoulder=dot(r,normalize(vec3(.66,-.45,.6)));
    float light=pow(max(0.,key),5.)+.78*pow(max(0.,shoulder),7.);
    float groove=cos(31.416*vUv.y);
    float inlay=smoothstep(.48,1.,groove)*(1.-smoothstep(.025,.095,fwidth(vUv.y)));
    vec3 c=mix(.74*through,.52*hue,metal)+hue*(.18+.38*rim);
    c+=vec3(1.,.92,.77)*(.4*rim+.14*inlay+.74*light);
    gl_FragColor=vec4(pow(c,vec3(2.2)),1.);
  }
`;

export function portal(u: Uniforms) {
  const group = new T.Group();
  for (const [radius, width, z, metal] of [
    [2.51, 0.16, 0, 0.14],
    [2.24, 0.031, -0.09, 0.94],
    [2.76, 0.042, 0.06, 0.96],
    [2.99, 0.023, -0.06, 0.73],
  ]) {
    const material = new T.ShaderMaterial({
      uniforms: { ...u, metal: { value: metal } },
      vertexShader: surfaceVertex,
      fragmentShader: finish(haloGlass),
    });
    const ring = new T.Mesh(new T.TorusGeometry(radius, width, width > 0.1 ? 64 : 20, 240), material);
    ring.position.z = z;
    group.add(ring);
  }
  return group;
}

export function laboratory(u: Uniforms) {
  const group = new T.Group();
  const metal = crystal(u, 0.83, 1);
  const light = new T.MeshBasicMaterial({ color: new T.Color(0.45, 1.4, 2.8) });
  const ribs: T.BufferGeometry[] = [],
    rails: T.BufferGeometry[] = [];
  for (let i = 0; i < 38; i++) {
    const angle = i * 0.067;
    ribs.push(new T.TorusGeometry(4.1, 0.14, 6, 8).rotateZ(angle).translate(0, 0, 4 - i * 1.42));
    if (i % 3 === 0)
      rails.push(new T.TorusGeometry(3.93, 0.021, 5, 8).rotateZ(angle).translate(0, 0, 4 - i * 1.42));
  }
  for (let i = 0; i < 64; i++) {
    const a = (i * tau) / 64;
    ribs.push(new T.BoxGeometry(0.085, 0.23, 55).translate(0, 4.29, -22).rotateZ(a));
    if (i % 8 === 0) rails.push(new T.BoxGeometry(0.018, 0.02, 55).translate(0, 3.69, -22).rotateZ(a));
  }
  group.add(new T.Mesh(mergeGeometries(ribs), metal), new T.Mesh(mergeGeometries(rails), light));
  const gem = new T.Mesh(new T.OctahedronGeometry(1.24, 1), crystal(u, 0.15));
  gem.position.z = -2;
  group.add(gem);
  return group;
}

export function emblem(u: Uniforms) {
  const group = new T.Group();
  const gold = crystal(u, 0.88);
  const paths: T.BufferGeometry[] = [];
  for (let i = 0; i < 6; i++) {
    paths.push(new T.TorusGeometry(1.24, 0.028, 10, 120).scale(0.34, 1, 1).rotateZ((i * Math.PI) / 6));
  }
  paths.push(new T.TorusGeometry(1.62, 0.079, 16, 156), new T.TorusGeometry(1.78, 0.018, 8, 160));
  group.add(new T.Mesh(mergeGeometries(paths), gold));
  return group;
}
