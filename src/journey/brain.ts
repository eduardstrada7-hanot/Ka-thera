import * as T from "three";
import { PLYLoader } from "three/examples/jsm/loaders/PLYLoader.js";
import cortexURL from "./cortex.ply?url";
import { useLoader } from "@react-three/fiber";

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
    const f = Math.cos(35 * y + 3 * x * x + 3 * z + 1.2 * Math.sin(6 * x) + 2 * x * z);
    const scale = 1 + 0.021 * f;
    pos.setXYZ(
      i,
      side * 0.435 + 0.58 * x * scale,
      -1.025 + 0.46 * y * scale - 0.06 * x * side,
      -0.69 + 0.64 * z * scale,
    );
    light[i] = 158 + 19 * f;
  }
  geo.setAttribute("light", new T.BufferAttribute(light, 1));
  geo.computeVertexNormals();
  return geo;
}

function stem() {
  const profile = [
    [0, -1.99],
    [0.085, -1.985],
    [0.128, -1.94],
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

// The depth weights belong to the anatomical mesh. Broad, diffuse lighting
// reveals the folds without sampling the changing scene behind the model.
const vertexShader = /* glsl */ `
  attribute float light;
  varying float exposure;
  varying vec3 vNormalView, local;
  void main(){
    exposure = light / 255.;
    local = position;
    vNormalView = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
  }
`;

const fragmentShader = /* glsl */ `
  varying float exposure;
  varying vec3 vNormalView, local;
  void main(){
    vec3 n = normalize(vNormalView);
    float light = 0.5 + 0.5 * dot(n, normalize(vec3(-0.56,0.78,0.60)));
    float fill = 0.5 + 0.5 * dot(n, normalize(vec3(0.86,0.12,0.46)));
    float depth = smoothstep(.04,1.,exposure);

    // Very soft variation in tissue color, fixed in object coordinates.
    vec3 p = local * 10.;
    vec3 mottling = sin(p + sin(p.zxy * 1.37) + 0.45*sin(p.yzx*2.1));
    float warmth = dot(mottling, vec3(.035,.022,.028));
    vec3 rose = vec3(.66,.33,.31);
    vec3 peach = vec3(1.,.78,.68);
    vec3 tissue = mix(rose,peach,.15 + .72*depth + warmth);
    vec3 color = tissue * (.37 + .61*light*light + .15*fill);
    color *= mix(vec3(.55,.51,.53),vec3(1.),depth);
    color += vec3(.080,.045,.047) * (1.-depth);
    color += vec3(.018,.047,.045) * fill;
    gl_FragColor = vec4(pow(clamp(color,0.,.965),vec3(2.2)),1.);
    #include <colorspace_fragment>
  }
`;

export function cortex(template: T.BufferGeometry) {
  // Leave the loader cache unchanged when motion is toggled.
  const geo = template.clone();
  geo.scale(0.00021, 0.00021, 0.00021);
  geo.computeVertexNormals();
  const brain = new T.Group();
  const material = new T.ShaderMaterial({ vertexShader, fragmentShader });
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
