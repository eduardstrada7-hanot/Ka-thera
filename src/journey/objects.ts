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

function tube(fn: (a: number) => T.Vector3, width: number, closed = false, segments = 160) {
  const path = new T.CatmullRomCurve3(
    Array.from({ length: segments + 1 }, (_, i) => fn(i / segments)),
    closed,
  );
  return new T.TubeGeometry(path, segments, width, 8, closed);
}

export function portal(u: Uniforms) {
  const group = new T.Group();
  const clear = crystal(u, 0.04),
    silver = crystal(u, 0.88),
    etched = crystal(u, 0.45, 1);
  const specs = [
    [2.49, 0.29, 0, clear],
    [2.51, 0.076, 0.29, silver],
    [2.51, 0.064, -0.3, etched],
    [2.22, 0.046, 0, silver],
    [2.81, 0.042, 0, etched],
    [2.09, 0.026, -0.2, silver],
    [2.97, 0.012, 0.09, silver],
    [2.9, 0.009, 0.08, silver],
    [1.98, 0.012, -0.14, silver],
  ] as const;
  for (const [radius, width, z, mat] of specs) {
    const mesh = new T.Mesh(new T.TorusGeometry(radius, width, width > 0.1 ? 52 : 12, 240), mat);
    mesh.position.z = z;
    group.add(mesh);
  }
  const filigree: T.BufferGeometry[] = [];
  for (let i = 0; i < 9; i++) {
    filigree.push(
      tube(
        (s) => {
          const a = s * tau,
            f = a * 3 + i * 0.16;
          const r = 2.47 + 0.49 * Math.cos(f);
          return new T.Vector3(r * Math.cos(a), r * Math.sin(a), 0.48 * Math.sin(f));
        },
        i % 4 === 0 ? 0.035 : 0.009,
        true,
        240,
      ),
    );
  }
  group.add(new T.Mesh(mergeGeometries(filigree), silver));
  const marks = new T.InstancedMesh(new T.BoxGeometry(0.015, 0.085, 0.017), silver, 240);
  for (let i = 0; i < 240; i++) {
    const a = (tau * i) / 240;
    marks.setMatrixAt(
      i,
      new T.Matrix4()
        .makeRotationZ(a)
        .multiply(new T.Matrix4().makeTranslation(0, 2.894, 0))
        .scale(new T.Vector3(1, i % 10 === 0 ? 2 : 0.68, 1)),
    );
  }
  group.add(marks);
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
