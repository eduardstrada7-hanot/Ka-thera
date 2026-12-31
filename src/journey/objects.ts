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
