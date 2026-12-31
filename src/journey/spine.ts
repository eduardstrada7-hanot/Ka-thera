import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Uniforms } from "./objects";
import { step } from "./story";

const vertexShader = /* glsl */ `
  attribute float disc;
  varying float vDisc;
  varying vec3 vN,vP;
  void main(){
    vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
    vP=p.xyz;
    vN=normalMatrix*mat3(instanceMatrix)*normal;
    vDisc=disc;
    gl_Position=projectionMatrix*p;
  }
`;
const fragmentShader = /* glsl */ `
  varying vec3 vN,vP;
  varying float vDisc;
  uniform vec3 tint,accent;
  uniform sampler2D env;
  uniform vec2 resolution;
  uniform float aspect;
  // Broaden the reflected softboxes where a facet covers just a few pixels.
  float band(float d,float width){
    float w=width+.35*fwidth(d);
    return width/w*exp(-abs(d)/w);
  }
  void main(){
    vec3 n=normalize(vN),v=normalize(-vP);
    vec3 r=reflect(-v,n);
    vec2 uv=gl_FragCoord.xy/resolution;
    vec2 bend=refract(-v,n,.68).xy*vec2(.13/aspect,.13);
    vec3 glass=sqrt(textureLod(env,uv+bend,2.6).rgb);
    float edge=pow(1.-clamp(dot(v,n),0.,1.),2.4);
    vec3 blue=mix(vec3(.28,.78,1.),tint,.32);
    vec3 violet=mix(vec3(.52,.32,1.),accent,.46);
    vec3 hue=mix(violet,blue,smoothstep(-.65,.8,n.x+.18*n.y));
    float light=.5+.5*dot(n,normalize(vec3(-.44,.86,.36)));
    vec3 c=glass*.58+hue*(.09+.46*light+.78*edge);
    c+=vec3(.73,.88,1.)*(.28*light*light+.9*band(r.x+.38*r.y+.44,.13)+.57*band(r.y-.65,.12));
    c+=hue*.7*band(r.x+.24*r.y-.68,.18);
    c=mix(c,blue*.63+vec3(.36,.43,.5)*(.34+edge)+.19*glass,vDisc);
    gl_FragColor=vec4(pow(c,vec3(2.2)),1.);
    #include <colorspace_fragment>
  }
`;

function oval(x: number, y: number, z: number, a: number, b: number, c: number) {
  return new T.SphereGeometry(1, 16, 10).scale(a, b, c).translate(x, y, z);
}

// Sweep the bony processes along a curved, tapered axis.
function process(points: number[][], radius: number, tip: number) {
  const curve = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z)));
  const geo = new T.TubeGeometry(curve, 10, radius, 10);
  const pos = geo.attributes.position;
  const vertex = new T.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const t = Math.floor(i / 11) / 10;
    const scale = (1 - t + tip * t) * (1 - step(0.84, 1, t));
    vertex.fromBufferAttribute(pos, i).lerp(curve.getPointAt(t), 1 - scale);
    pos.setXYZ(i, vertex.x, vertex.y, vertex.z);
  }
  geo.computeVertexNormals();
  return geo;
}

// The vertebral canal runs through the gap between the body and the posterior arch.
function vertebra(region: number) {
  const neck = region === 0,
    thorax = region === 1;
  const parts: T.BufferGeometry[] = [];
  const profile = [
    [0, -0.091],
    [0.31, -0.091],
    [0.335, -0.078],
    [0.303, -0.02],
    [0.306, 0.035],
    [0.33, 0.077],
    [0.31, 0.089],
    [0, 0.089],
  ];
  const body = new T.LatheGeometry(
    profile.map(([x, y]) => new T.Vector2(x, y)),
    32,
  );
  body.scale(1, 1, 0.78).translate(0, 0, 0.25);
  parts.push(body);
  for (const s of [-1, 1]) {
    parts.push(
      process(
        [
          [s * 0.19, 0.012, 0.18],
          [s * 0.235, 0.015, -0.086],
          [s * 0.15, 0.006, -0.246],
          [0, 0, -0.32],
        ],
        0.098,
        0.78,
      ),
      process(
        [
          [s * 0.2, 0.01, -0.13],
          [s * 0.37, 0.044, -0.19],
          [s * 0.59, 0.06, -0.27],
          [s * (neck ? 0.73 : 0.81), 0.01, -0.31],
        ],
        0.094,
        0.54,
      ),
      oval(s * 0.29, 0.076, -0.155, 0.105, 0.084, 0.119).rotateX(0.12),
      oval(s * 0.244, -0.067, -0.236, 0.084, 0.079, 0.102),
    );
  }
  const tip = thorax ? -0.29 : -0.105;
  parts.push(
    process(
      [
        [0, 0.006, -0.225],
        [0, -0.013, -0.417],
        [0, tip * 0.74, -0.62],
        [0, tip, neck ? -0.71 : -0.9],
      ],
      0.116,
      0.54,
    ),
  );
  const disc = oval(0, -0.111, 0.247, 0.297, 0.043, 0.22);
  parts.push(disc);
  return combine(parts, disc);
}

function combine(parts: T.BufferGeometry[], disc?: T.BufferGeometry) {
  for (const part of parts) {
    const values = new Float32Array(part.attributes.position.count);
    if (part === disc) values.fill(1);
    part.setAttribute("disc", new T.BufferAttribute(values, 1));
  }
  return mergeGeometries(parts);
}

// Tapered fused segments with paired openings and a curved coccyx.
function sacrum() {
  const parts: T.BufferGeometry[] = [];
  for (let i = 0; i < 5; i++) {
    const width = 1 - i * 0.15,
      y = -0.158 * i,
      z = 0.19 - 0.095 * i;
    parts.push(oval(0, y, z, 0.39 * width, 0.138, 0.228 * width));
    for (const s of [-1, 1]) {
      parts.push(
        process(
          [
            [s * 0.16 * width, y, z],
            [s * 0.48 * width, y + 0.021, z - 0.11],
            [s * 0.65 * width, y + 0.05, z - 0.17],
          ],
          0.076,
          0.92,
        ),
      );
      parts.push(oval(s * 0.53 * width, y, z - 0.179, 0.128 * width, 0.159, 0.142 * width));
    }
  }
  parts.push(
    process(
      [
        [0, -0.64, -0.18],
        [0, -0.82, -0.187],
        [0, -1.01, -0.035],
      ],
      0.104,
      0.26,
    ),
  );
  return combine(parts);
}

export function spinalColumn(uniforms: Uniforms) {
  const group = new T.Group();
  const material = new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader });
  const sections = [7, 12, 5, 1].map((count, i) => {
    const mesh = new T.InstancedMesh(i === 3 ? sacrum() : vertebra(i), material, count);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled = false;
    group.add(mesh);
    return mesh;
  });
  const joint = new T.Object3D();
  const slope = new T.Vector3(),
    up = new T.Vector3(0, 1, 0);
  const above = new T.Vector3(),
    below = new T.Vector3();

  function pose(turn: number, time: number) {
    const phase = time * 0.75 + turn * 0.53;
    function path(point: T.Vector3, y: number) {
      const wave = 0.24 * Math.sin(y * 1.17 + phase) + 0.09 * Math.sin(y * 0.72 - phase);
      const curve = -0.31 * Math.sin(1.33 * y + 0.65);
      return point.set(wave + curve * Math.sin(turn), y, curve * Math.cos(turn));
    }
    let y = 3.27,
      i = 0;
    for (const mesh of sections) {
      for (let j = 0; j < mesh.count; j++, i++) {
        const scale = 0.68 + 0.34 * step(0, 13, i) + 0.21 * step(14, 23, i);
        path(joint.position, y);
        slope.subVectors(path(above, y + 0.05), path(below, y - 0.05)).normalize();
        joint.quaternion.setFromUnitVectors(up, slope);
        joint.rotateY(turn + 0.23 * Math.sin(y * 0.96 + phase));
        joint.scale.setScalar(scale);
        joint.updateMatrix();
        mesh.setMatrixAt(j, joint.matrix);
        y -= 0.222 * scale;
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  return { group, pose };
}
