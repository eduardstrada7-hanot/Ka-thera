import { memo, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useFBO } from "@react-three/drei/core/Fbo.js";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import * as T from "three";
import { landscape, lettering, randomSource } from "./art";
import { atmosphere, clipVertex, panel, particleFragment, particleVertex, surfaceVertex } from "./shaders";
import { spinalColumn } from "./spine";
import { cortex, useHemispheres } from "./brain";
import { emblem, finish, laboratory, portal, type Uniforms } from "./objects";
import { care, clamp, gallery, lab, motion, step } from "./story";

const small = matchMedia("(max-width: 720px)").matches || navigator.hardwareConcurrency <= 4;
const colors = care.map(({ color, second }) =>
  [color, second].map((c) => new T.Color(c).convertLinearToSRGB()),
);
const purple = new T.Color(0.84, 0.09, 1);
const warm = [new T.Color(1, 0.89, 0.38), new T.Color(1, 0.44, 0.06)];
const mix = T.MathUtils.lerp;

function particles(u: Uniforms, layer: number, n: number) {
  const geom = new T.BufferGeometry();
  const rnd = randomSource(layer + 9);
  geom.setAttribute("seed", new T.BufferAttribute(Float32Array.from({ length: n * 4 }, rnd), 4));
  geom.setAttribute("position", new T.BufferAttribute(new Float32Array(n * 3), 3));
  const cloud = new T.Points(
    geom,
    new T.ShaderMaterial({
      uniforms: { ...u, layer: { value: layer }, opacity: { value: 1 } },
      vertexShader: particleVertex,
      fragmentShader: finish(particleFragment),
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  cloud.frustumCulled = false;
  return cloud;
}

function build(texture: T.Texture, template: T.BufferGeometry) {
  const u = {
    env: { value: texture },
    time: { value: 0 },
    aspect: { value: 1 },
    transition: { value: 0 },
    gold: { value: 0 },
    burst: { value: 0 },
    ratio: { value: 1 },
    travel: { value: 0 },
    opacity: { value: 1 },
    tint: { value: new T.Color() },
    accent: { value: new T.Color() },
    center: { value: new T.Vector2() },
    resolution: { value: new T.Vector2() },
  };
  const sky = new T.Scene();
  const plane = new T.PlaneGeometry(1, 1);
  const backdrop = new T.Mesh(
    plane,
    new T.ShaderMaterial({
      uniforms: u,
      vertexShader: clipVertex,
      fragmentShader: atmosphere,
      depthWrite: false,
    }),
  );
  backdrop.frustumCulled = false;
  sky.add(backdrop);
  const stars = particles(u, 0, small ? 3500 : 9900),
    river = particles(u, 1, small ? 18000 : 62000);
  sky.add(stars, river);
  const scene = new T.Group();
  const dust = particles(u, 2, small ? 1400 : 5300);
  dust.renderOrder = 12;
  const gate = portal(u),
    brain = cortex(u, template),
    spine = spinalColumn(u),
    tunnel = laboratory(u),
    seal = emblem(u);
  const type = new T.Mesh(
    plane,
    new T.MeshBasicMaterial({
      color: 0xe5efff,
      map: lettering(["A SPACE", "TO FEEL", "HUMAN."]),
      transparent: true,
      alphaTest: 0.025,
      depthWrite: false,
    }),
  );
  type.renderOrder = 13;
  scene.add(dust, gate, brain, spine.group, tunnel, seal, type);
  const cards = care.map((item, i) => {
    const mesh = new T.Mesh(
      plane,
      new T.ShaderMaterial({
        vertexShader: surfaceVertex,
        fragmentShader: finish(panel),
        depthWrite: false,
        transparent: true,
        uniforms: {
          ...u,
          focus: { value: 0 },
          opacity: { value: 1 },
          hover: { value: 0 },
          zoom: { value: 0 },
          art: { value: null },
          label: { value: lettering(item.title.toUpperCase().split(" "), i) },
        },
      }),
    );
    mesh.userData.index = i;
    scene.add(mesh);
    return mesh;
  });
  function dispose() {
    for (const obj of [scene, sky])
      obj.traverse((o) => {
        if (o instanceof T.Mesh || o instanceof T.Points) {
          if (o instanceof T.InstancedMesh) o.dispose();
          o.geometry.dispose();
          o.material.map?.dispose();
          o.material.uniforms?.art?.value?.dispose();
          o.material.uniforms?.label?.value?.dispose();
          o.material.dispose();
        }
      });
  }
  return { u, scene, sky, stars, river, dust, gate, brain, spine, tunnel, seal, type, cards, dispose };
}

function Scene({ ready }: { ready: () => void }) {
  const { gl, size, camera, scene } = useThree();
  const target = useFBO(
    Math.round(size.width * (small ? 0.86 : 1)),
    Math.round(size.height * (small ? 0.86 : 1)),
    {
      type: T.UnsignedByteType,
      depthBuffer: false,
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
    },
  );
  const template = useHemispheres();
  const world = useMemo(() => build(target.texture, template), [target.texture, template]);
  const { u, sky, stars, river, dust, gate, brain, spine, tunnel, seal, type, cards } = world;
  const stats = useRef({
    presented: false,
    frames: 0,
    time: 0,
    elapsed: 0,
    density: small ? 0.62 : 1,
    targetDensity: small ? 0.62 : 1,
    mouse: new T.Vector2(),
  }).current;

  useLayoutEffect(() => {
    scene.background = target.texture;
    // R3F ticks while the composer is still mounting. Only a render of the
    // main scene (not our offscreen sky) can release the loading screen.
    const previous = scene.onAfterRender;
    let reveal = 0;
    scene.onAfterRender = (...args) => {
      previous.apply(scene, args);
      scene.onAfterRender = previous;
      reveal = requestAnimationFrame(() => {
        stats.presented = true;
        ready();
      });
    };
    // Keep procedural gallery artwork out of the opening camera move.
    let task = 0;
    function next() {
      if (motion.position < 0.1 && stats.time < 1.85) {
        task = requestAnimationFrame(next);
        return;
      }
      const card = cards
        .filter((m) => !m.material.uniforms.art.value)
        .sort(
          (a, b) =>
            Math.abs(a.userData.index + gallery - motion.position) -
            Math.abs(b.userData.index + gallery - motion.position),
        )[0];
      if (!card) return;
      card.material.uniforms.art.value = landscape(card.userData.index);
      task = requestAnimationFrame(next);
    }
    task = requestAnimationFrame(next);
    return () => {
      cancelAnimationFrame(reveal);
      scene.onAfterRender = previous;
      cancelAnimationFrame(task);
      scene.background = null;
      world.dispose();
    };
  }, [world, scene, target.texture, cards, ready, stats]);

  useEffect(() => {
    const canvas = gl.domElement;
    const ray = new T.Raycaster(),
      pointer = new T.Vector2();
    function hit(e: MouseEvent) {
      if (motion.position < 1.55 || motion.position > lab - 0.5) return -1;
      pointer.set((e.clientX / size.width) * 2 - 1, 1 - (e.clientY / size.height) * 2);
      ray.setFromCamera(pointer, camera);
      const result = ray.intersectObjects(
        cards.filter(
          (c) =>
            c.visible && c.material.uniforms.focus.value > 0.1 && c.material.uniforms.opacity.value > 0.25,
        ),
        false,
      )[0];
      return result?.object.userData.index ?? -1;
    }
    function move(e: MouseEvent) {
      motion.hover = hit(e);
      canvas.classList.toggle("hot", motion.hover >= 0);
    }
    function leave() {
      motion.hover = -1;
      canvas.classList.remove("hot");
    }
    function click(e: MouseEvent) {
      const i = hit(e);
      if (i >= 0) motion.open(i);
    }
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerleave", leave);
    canvas.addEventListener("click", click);
    return () => {
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("click", click);
    };
  }, [gl, camera, cards, size]);

  useFrame((_, dt) => {
    // Keep the canvas, bloom and drawing buffer stable. Gradually reduce
    // particle count on slow devices instead of swapping renderers mid-frame.
    if (stats.presented && !small && stats.frames < 68) {
      if (++stats.frames > 20) stats.elapsed += dt;
      if (stats.frames === 68 && stats.elapsed > 1.5) stats.targetDensity = 0.62;
    }
    dt = Math.min(dt, 1 / 30);
    if (stats.presented) stats.time += dt;
    stats.density = T.MathUtils.damp(stats.density, stats.targetDensity, 1.5, dt);
    const t = stats.time,
      p = motion.position,
      aspect = size.width / size.height;
    const mobile = aspect < 0.91;
    const intro = step(0, 0.99, p),
      leave = step(1, 1.88, p);
    const enterLab = step(lab - 1, lab, p),
      gold = step(lab + 0.1, lab + 0.88, p),
      out = step(lab + 1, lab + 2, p);
    const fly = step(1.05, 1.97, p) * (1 - enterLab);
    const opening = step(0, 1.85, t);
    const current = clamp(p - gallery, 0, care.length - 1);
    const selected = motion.selected;
    const zoom = motion.zoom;
    // Wrap the winding seam behind the sculpture, never across the visible panels.
    const wrap = (d: number) => d - Math.round(d / care.length) * care.length;
    const slot = p - gallery + (selected < 0 ? 0 : wrap(selected - p + gallery) * zoom);
    const x = mix(mobile ? 0.5 : 0.704, mobile ? 0.5 : 0.746, intro);
    const y = mobile ? 0.728 : 0.512 + 0.148 * intro;
    const scale = mobile ? Math.min(0.393, aspect * 0.865) : Math.min(1, aspect * 0.69);
    u.center.value.set(mix(x, 0.5, leave), mix(y, 0.5, leave) + 0.282 * out);
    u.time.value = t;
    u.aspect.value = aspect;
    u.transition.value = fly;
    u.gold.value = gold;
    u.burst.value = Math.sin(Math.PI * step(lab + 0.04, lab + 1, p)) + 0.06 * Math.sin(t * 0.95) + out * 0.52;
    u.travel.value = p;
    u.ratio.value = gl.getPixelRatio() * clamp(size.height / 850, 0.76, 1.42);
    gl.getDrawingBufferSize(u.resolution.value);
    const idx = Math.floor(current),
      next = Math.min(idx + 1, care.length - 1);
    for (const [i, col] of [u.tint.value, u.accent.value].entries()) {
      col
        .copy(colors[idx][i])
        .lerp(colors[next][i], step(0, 1, current - idx))
        .lerp(warm[i], gold);
    }
    u.accent.value.lerp(purple, 1 - leave);
    for (const points of [stars, river, dust]) {
      const count = points.geometry.attributes.seed.count;
      points.geometry.setDrawRange(0, Math.floor(count * stats.density));
      points.material.uniforms.opacity.value =
        (points === stars ? 0.87 : points === dust ? 0.23 * leave : 0.78) *
        (1 - enterLab * 0.87 * (1 - gold)) *
        (1 - out * 0.75);
    }
    stats.mouse.x = T.MathUtils.damp(stats.mouse.x, motion.x, 3.8, dt);
    stats.mouse.y = T.MathUtils.damp(stats.mouse.y, motion.y, 3.8, dt);
    const mx = stats.mouse.x,
      my = stats.mouse.y;
    const z =
      10 +
      2.6 * (1 - opening) -
      0.66 * intro * (1 - leave) -
      0.74 * Math.sin(leave * Math.PI) -
      1.4 * Math.sin(enterLab * Math.PI);
    camera.position.set(mx * 0.29, my * 0.21, z);
    camera.lookAt(mx * 0.065, my * 0.046, 0);
    camera.updateMatrixWorld();
    // Keep the halo behind the cortex, then recede before the gallery arrives.
    const fade = 1 - step(1.02, 1.36, p);
    const halo = 1.38;
    gate.visible = fade > 0.001;
    gate.position.set((x - 0.5) * 7.68 * aspect * halo, (y - 0.5) * 7.68 * halo, 10 * (1 - halo));
    gate.rotation.set(
      0.23 + 0.055 * Math.cos(0.23 * t),
      -0.36 - 0.085 * Math.sin(t * 0.2) - intro * 1.63 - leave * 1.02,
      -0.53 + t * 0.046 + intro * 1.53,
      "ZXY",
    );
    gate.scale.setScalar(halo * scale * (0.45 + 0.55 * opening) * fade * (1 - 0.41 * intro));
    const w = (7.68 * aspect * z) / 10;
    const tw = mobile ? Math.min(w * 0.8, z * 0.392) : Math.min(w * (0.421 + intro * 0.082), 6.9);
    type.visible = p < 1.55;
    type.scale.set(tw, (tw * 2) / 3, 1);
    type.position.set(mobile ? 0 : -w * 0.421 + tw / 2, mobile ? -1.09 : 0.18, 0);
    type.material.opacity = step(0.6, 1.65, t) * (1 - step(1.04, 1.49, p));
    const brainScale = mobile ? Math.min(0.75, aspect * 1.44) : Math.min(1.42, aspect * 0.83);
    const sizeFactor = brainScale * fade * (0.56 + 0.44 * opening) * (1 - 0.39 * intro);
    brain.visible = fade > 0.001;
    brain.position.set((x - 0.5) * w, (y - 0.5) * 0.768 * z + 0.2 * sizeFactor, 0);
    brain.scale.setScalar(sizeFactor);
    brain.rotation.set(
      0.18 + 0.04 * Math.cos(t * 0.32),
      -1.22 + 0.18 * Math.sin(t * 0.18) + 0.22 * mx + 1.5 * intro,
      -0.025,
      "YXZ",
    );

    const orbit = step(1.68, 2, p);
    const reveal = step(1.22, 1.5, p) * (1 - enterLab);
    spine.group.visible = reveal > 0.001;
    if (spine.group.visible) {
      spine.group.scale.setScalar(((reveal * z) / 10) * (mobile ? Math.min(0.9, aspect * 2.16) : 0.98));
      // One quarter turn per panel. Use the continuous scroll coordinate, not the
      // rounded panel index or the wrapped orbit, so direction changes are seamless.
      spine.pose(-0.88 - (p - gallery) * Math.PI * 0.5 + 0.18 * mx + 0.1 * Math.sin(t * 0.48), t);
    }
    const radius = (10 * (mobile ? 0.96 : 0.674) * w) / (10 + (mobile ? 0.96 : 0.674) * w);
    const cardWidth = Math.min(
      ((mobile ? 0.79 : 0.511) * w * (10 - radius)) / 10,
      (7.2 * (10 - radius)) / 10,
    );
    // Open a sightline to the spine as the two nearest panels pass each other.
    const gap = Math.sin(Math.PI * slot) ** 2 * (1 - zoom);
    const drop = ((mobile ? 0.09 : 0.55) * (10 - radius)) / 10;
    cards.forEach((card, i) => {
      const delta = wrap(i - slot);
      const a = (delta * Math.PI * 2) / cards.length;
      const side = Math.cos(a),
        active = step(0.2, 1, side);
      const focus = step(0.12, 1, side);
      const chosen = selected === i ? zoom : 0;
      const alpha = step(1.68, 1.98, p) * (1 - step(lab - 0.97, lab - 0.18, p));
      // The helix is continuous in height. Rear panels fade at the winding seam.
      const visible = alpha * (1 - step(2.12, 3.95, Math.abs(delta))) * (0.42 + 0.58 * active);
      const uniforms = card.material.uniforms;
      card.visible = visible > 0.008 && !!uniforms.art.value;
      if (!card.visible) return;
      card.position.set(
        radius * Math.sin(a) * (1 + gap * (mobile ? 0.63 : 0.45) * (1 - step(0.5, 1, Math.abs(delta)))),
        -drop * (1 - chosen) -
          delta * (mobile ? 0.45 : 0.53) +
          0.052 * Math.sin(t * 0.8 + i) -
          (1 - orbit) * 4.6 +
          enterLab * 5,
        radius * side + chosen * (10 - radius) * 0.31,
      );
      card.rotation.set(-0.035, a * 0.79, -0.025 * Math.sin(a));
      const cw = cardWidth * (1 + 0.45 * chosen);
      card.scale.set(cw, cw / (mobile ? 1.65 : 1.84), 1);
      uniforms.opacity.value = visible * (1 - zoom + chosen);
      uniforms.focus.value = focus;
      uniforms.hover.value = T.MathUtils.damp(uniforms.hover.value, motion.hover === i ? 1 : 0, 6, dt);
      uniforms.zoom.value = chosen;
      card.renderOrder = 5 + 4 * side;
    });
    tunnel.visible = p > lab - 0.99 && p < lab + 0.88;
    tunnel.position.set(0, 0, -36 * (1 - enterLab) + gold * 65);
    tunnel.rotation.z = t * 0.046 + enterLab * 0.45 + gold * 0.67;
    tunnel.children[2].rotation.set(t * 0.21, t * 0.33, p);
    seal.visible = gold > 0.01;
    seal.position.y = out * 2.14;
    seal.scale.setScalar(gold * (mobile ? Math.min(0.85, aspect * 1.34) : 1) * (1 - out * 0.64));
    seal.rotation.set(0.12 * Math.cos(t), 0.38 * Math.sin(0.58 * t) + (1 - gold) * 5, 0.18 * t);
    gl.setRenderTarget(target);
    gl.render(sky, camera);
    gl.setRenderTarget(null);
  }, -1);
  return <primitive object={world.scene} />;
}

export default memo(function World({ ready, fail }: { ready: () => void; fail: () => void }) {
  return (
    <Canvas
      flat
      dpr={Math.min(small ? 1.3 : 1.5, devicePixelRatio)}
      camera={{ position: [0, 0, 10], fov: 42, near: 0.1, far: 90 }}
      gl={{ alpha: false, antialias: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => gl.domElement.addEventListener("webglcontextlost", fail, { once: true })}
    >
      <Scene ready={ready} />
      {!small && (
        <EffectComposer multisampling={2}>
          <Bloom mipmapBlur intensity={0.49} luminanceThreshold={0.83} radius={0.65} />
        </EffectComposer>
      )}
    </Canvas>
  );
});
