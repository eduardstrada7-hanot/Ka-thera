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
    // Translucent jade with a warm edge on the side facing the key light.
    vec3 jade=vec3(.29,.64,.57);
    vec3 milk=vec3(.83,.90,.78);
    vec3 amber=vec3(1.,.71,.5);
    float sunrise=smoothstep(.18,.95,dot(N,normalize(vec3(-.9,.5,-.18))));
    vec3 pearl=mix(jade,milk,.18+.62*key);
    vec3 c=pearl*(.24+.54*key+.28*fill)+.26*sqrt(glass);
    c=mix(c,amber*(.48+.52*key),sunrise*.76);
    c+=mix(tint,accent,sunrise)*rim*.60;
    float soft=pow(max(0.,dot(R,normalize(vec3(-.3,.88,.34)))),9.);
    float d=R.y+.23*R.x-.68;
    float width=.07+.42*fwidth(d);
    float strip=.07/width*exp(-abs(d)/width);
    c+=vec3(1.,.98,.88)*(.32*soft+.28*strip);
    c+=tint*exp(-abs(R.x-.72)*10.)*.29;
    c*=.085+.915*exposure;
    c+=vec3(.017,.072,.078);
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

// Navigation landmarks, not anatomical claims. Sample the outer cortex once
// on each hemisphere, then project those local points with the moving mesh.
export function careLandmarks(brain: T.Group) {
  const positions = (brain.children[0] as T.Mesh).geometry.attributes.position;
  const spots = [
    [0.59, 0.81],
    [-0.38, 0.86],
    [-1.16, 0.36],
    [1.26, 0.08],
    [0.22, 0.18],
    [-0.53, -0.05],
    [0.66, -0.66],
    [-1.14, -0.52],
  ];
  return spots.map(([z, y]) =>
    [1, -1].map((side) => {
      const anchor = new T.Vector3();
      let best = -Infinity;
      for (let i = 0; i < positions.count; i++) {
        const distance = (positions.getY(i) - y) ** 2 + (positions.getZ(i) - z) ** 2;
        const score = side * positions.getX(i) - distance * 17;
        if (score > best) {
          anchor.fromBufferAttribute(positions, i);
          best = score;
        }
      }
      return anchor;
    }),
  );
}
