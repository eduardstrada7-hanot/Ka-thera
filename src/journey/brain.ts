import * as T from "three";
import { PLYLoader } from "three/examples/jsm/loaders/PLYLoader.js";
import cortexURL from "./cortex.ply?url";
import { useLoader } from "@react-three/fiber";
import type { Uniforms } from "./objects";

// The modified fsaverage5 mesh carries its attribution and license in the PLY header.
// Its coordinates use hundredths of a millimetre. Positive Z faces the frontal lobes.
export function useHemispheres() {
  return useLoader(PLYLoader, cortexURL, (loader) => {
    loader.setCustomPropertyNameMapping({ light: ["light"] });
  });
}

// Fine transverse folds distinguish the cerebellum from the cerebral cortex.
function cerebellum(side: number) {
  const geo = new T.SphereGeometry(1, 76, 108);
  const pos = geo.attributes.position;
  const light = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const f = Math.cos(46 * y + 5 * x * x + 3 * z + Math.sin(8 * x) + 2 * x * z);
    const scale = 1 + 0.035 * f;
    pos.setXYZ(
      i,
      side * 0.435 + 0.58 * x * scale,
      -1.025 + 0.46 * y * scale - 0.06 * x * side,
      -0.69 + 0.64 * z * scale,
    );
    light[i] = 145 + 31 * f;
  }
  geo.setAttribute("light", new T.BufferAttribute(light, 1));
  geo.computeVertexNormals();
  return geo;
}

function stem() {
  const profile = [
    [0.105, -1.99],
    [0.128, -1.97],
    [0.14, -1.77],
    [0.174, -1.55],
    [0.23, -1.38],
    [0.3, -1.27],
    [0.32, -1.12],
    [0.24, -0.98],
    [0.21, -0.77],
    [0.29, -0.42],
  ];
  const geo = new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    42,
  );
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    pos.setZ(i, pos.getZ(i) - 0.03 + 0.18 * (y + 1.08));
  }
  geo.setAttribute("light", new T.BufferAttribute(new Float32Array(pos.count).fill(182), 1));
  geo.computeVertexNormals();
  return geo;
}

// Diffuse light in the sulci keeps the folds legible beneath the glass coating.
const vertexShader = /* glsl */ `
  attribute float light;
  varying float exposure;
  varying vec3 vN, vP;
  void main(){
    exposure=light/255.;
    vec4 p=modelViewMatrix*vec4(position,1.);
    vP=p.xyz;
    vN=normalMatrix*normal;
    gl_Position=projectionMatrix*p;
  }
`;
const fragmentShader = /* glsl */ `
  uniform vec3 tint,accent;
  uniform sampler2D env;
  uniform vec2 resolution;
  varying float exposure;
  varying vec3 vN,vP;
  void main() {
    vec3 N=normalize(vN), V=normalize(-vP);
    float key=max(0.,dot(N,normalize(vec3(-.5,.78,.63))));
    float fill=max(0.,dot(N,normalize(vec3(.8,.22,.42))));
    float rim=pow(1.-clamp(dot(V,N),0.,1.),2.15);
    vec3 R=reflect(-V,N);
    vec2 uv=gl_FragCoord.xy/resolution;
    vec2 ref=refract(-V,N,.72).xy*.12;
    vec3 glass=vec3(textureLod(env,uv+ref*1.08,2.5).r,textureLod(env,uv+ref,2.5).g,textureLod(env,uv+ref*.91,2.5).b);
    vec3 hue=mix(mix(vec3(.46,.30,1.),accent,.48),mix(vec3(.19,.82,1.),tint,.55),smoothstep(-1.,1.,N.x));
    vec3 pearl=mix(vec3(.69,.77,1.),hue,.42);
    vec3 c=pearl*(.27+.65*key+.31*fill)+.3*sqrt(glass);
    c+=hue*rim*.86;
    float soft=pow(max(0.,dot(R,normalize(vec3(-.3,.88,.34)))),12.);
    float d=R.y+.23*R.x-.68;
    float width=.052+.38*fwidth(d);
    float strip=.052/width*exp(-abs(d)/width);
    c+=vec3(.82,.96,1.)*(.55*soft+.44*strip);
    c+=hue*exp(-abs(R.x-.72)*12.)*.37;
    c*=.06+.94*exposure;
    c+=vec3(.023,.026,.085);
    gl_FragColor=vec4(pow(c,vec3(2.2)),1.);
    #include <colorspace_fragment>
  }
`;

export function cortex(uniforms: Uniforms, template: T.BufferGeometry) {
  // Leave the loader cache unchanged when motion is toggled.
  const geo = template.clone();
  geo.scale(0.00021, 0.00021, 0.00021);
  geo.computeVertexNormals();
  const brain = new T.Group();
  const material = new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader });
  for (const part of [geo, cerebellum(-1), cerebellum(1), stem()]) {
    brain.add(new T.Mesh(part, material));
  }
  return brain;
}
