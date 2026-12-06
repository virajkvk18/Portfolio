// The story's 3D world, part two: the hologram workbench (projects),
// the design ring, the journey particle sculptures and the anatomy plate.
import * as THREE from "three";
import { createHybridHand, POSES } from "./hands.js";
import { PROJECTS, DESIGN, JOURNEY } from "./content.js";
import { clamp, lerp, smooth } from "./world.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- holograms
function holoMaterial(tint) {
  return new THREE.ShaderMaterial({
    uniforms: { uTint: { value: new THREE.Color(tint) }, uTime: { value: 0 }, uAlpha: { value: 1 } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vV; varying float vY;
      void main(){
        vec4 w = modelMatrix * vec4(position, 1.0);
        vY = w.y;
        vec4 mv = viewMatrix * w;
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uTint; uniform float uTime; uniform float uAlpha;
      varying vec3 vN; varying vec3 vV; varying float vY;
      void main(){
        float fres = pow(clamp(1.0 - abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0), 2.0);
        float scan = 0.5 + 0.5 * sin(vY * 70.0 - uTime * 5.0);
        float sweep = smoothstep(0.92, 1.0, sin(vY * 2.2 - uTime * 1.4));
        vec3 col = uTint * (0.22 + fres * 1.7) * (0.72 + 0.28 * scan) + uTint * sweep * 0.9;
        gl_FragColor = vec4(col, (0.1 + fres * 0.75 + sweep * 0.25) * uAlpha);
      }`,
  });
}

function shapeParts(kind) {
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const C = (rt, rb, h, seg = 24) => new THREE.CylinderGeometry(rt, rb, h, seg);
  const T = (r, tube, arc = Math.PI * 2) => new THREE.TorusGeometry(r, tube, 10, 40, arc);
  const parts = [];
  const add = (g, p = [0, 0, 0], r = [0, 0, 0]) => parts.push({ g, p, r });
  switch (kind) {
    case "film":
      add(B(2.0, 1.15, 0.08), [0, -0.15, 0]);
      add(T(0.36, 0.07), [-0.62, 0.92, 0]); add(T(0.36, 0.07), [0.42, 0.98, 0]);
      add(T(0.12, 0.04), [-0.62, 0.92, 0]); add(T(0.12, 0.04), [0.42, 0.98, 0]);
      add(new THREE.TetrahedronGeometry(0.34), [0, -0.15, 0.2], [0.6, 0.4, 0]);
      add(B(2.0, 0.16, 0.1), [0, 0.5, 0], [0, 0, 0.09]);
      break;
    case "play":
      add(B(1.9, 1.3, 0.28));
      add(C(0.34, 0.34, 0.1, 3), [0.04, 0, 0.22], [Math.PI / 2, 0, Math.PI / 2]);
      for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; add(B(0.16, 0.16, 0.16), [Math.cos(a) * 1.45, Math.sin(a) * 1.05, Math.sin(a * 2) * 0.3], [a, a, 0]); }
      break;
    case "lens":
      add(B(1.7, 1.05, 0.5)); add(C(0.44, 0.5, 0.6), [0.1, 0, 0.5], [Math.PI / 2, 0, 0]);
      add(T(0.56, 0.035), [0.1, 0, 0.82]); add(T(0.3, 0.03), [0.1, 0, 0.84]);
      add(B(0.5, 0.22, 0.3), [-0.45, 0.62, 0]); add(C(0.07, 0.07, 0.12), [0.6, 0.58, 0]);
      break;
    case "stall":
      add(B(1.8, 0.7, 0.95), [0, -0.65, 0]);
      add(new THREE.ConeGeometry(1.42, 0.75, 4), [0, 0.92, 0], [0, Math.PI / 4, 0]);
      add(C(0.03, 0.03, 1.25, 8), [-0.82, -0.02, 0.4]); add(C(0.03, 0.03, 1.25, 8), [0.82, -0.02, 0.4]);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2 === 0 || i === 1) add(B(0.11, 0.11, 0.03), [-0.14 + i * 0.14, -0.5 - j * 0.14, 0.5]);
      break;
    case "jar":
      add(new THREE.LatheGeometry([[0.001, -0.95], [0.56, -0.95], [0.64, -0.3], [0.64, 0.35], [0.46, 0.58], [0.46, 0.74]].map(([x, y]) => new THREE.Vector2(x, y)), 28));
      add(C(0.52, 0.52, 0.18), [0, 0.86, 0]); add(T(0.86, 0.018), [0, -0.1, 0], [Math.PI / 2, 0, 0]);
      add(B(0.7, 0.5, 0.02), [0, -0.2, 0.66]);
      break;
    case "book":
      add(B(1.0, 1.3, 0.07), [-0.5, 0, 0.08], [0, 0.38, 0]); add(B(1.0, 1.3, 0.07), [0.5, 0, 0.08], [0, -0.38, 0]);
      add(T(0.36, 0.045), [0.72, -0.55, 0.6]); add(C(0.04, 0.04, 0.5, 8), [1.05, -0.92, 0.6], [0, 0, 0.75]);
      for (let i = 0; i < 4; i++) add(B(0.6, 0.03, 0.02), [-0.5, 0.36 - i * 0.2, 0.2], [0, 0.38, 0]);
      break;
    case "city":
      for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const h = 0.25 + Math.random() * 1.35; add(B(0.28, h, 0.28), [(i - 2) * 0.4, -0.9 + h / 2, (j - 2) * 0.4]); }
      add(B(2.2, 0.03, 2.2), [0, -0.92, 0]);
      break;
    case "lock":
    default:
      add(B(1.25, 1.0, 0.42), [0, -0.38, 0]);
      add(T(0.42, 0.095, Math.PI), [0, 0.12, 0]);
      add(C(0.13, 0.13, 0.1), [0, -0.3, 0.24], [Math.PI / 2, 0, 0]); add(B(0.08, 0.3, 0.06), [0, -0.52, 0.24]);
      break;
  }
  return parts;
}

function createWorkbench() {
  const group = new THREE.Group();
  const holos = PROJECTS.map((p) => {
    const g = new THREE.Group();
    const mat = holoMaterial(p.tint);
    const lineMat = new THREE.LineBasicMaterial({ color: new THREE.Color(p.tint).multiplyScalar(1.7), toneMapped: false, transparent: true });
    for (const part of shapeParts(p.holo)) {
      const m = new THREE.Mesh(part.g, mat);
      m.position.fromArray(part.p); m.rotation.fromArray(part.r);
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(part.g, 24), lineMat);
      m.add(e);
      g.add(m);
    }
    g.scale.setScalar(0.0001);
    g.userData = { mat, lineMat, k: 0 };
    group.add(g);
    return g;
  });
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.95, 0.16, 56), new THREE.MeshStandardMaterial({ color: 0x15171f, metalness: 0.9, roughness: 0.35 }));
  disc.position.y = -1.75;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.022, 8, 96), ringMat);
  ring.rotation.x = Math.PI / 2; ring.position.y = -1.66;
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.01, 8, 96), ringMat);
  ring2.rotation.x = Math.PI / 2; ring2.position.y = -1.66;
  const coneMat = new THREE.ShaderMaterial({
    uniforms: { uTint: { value: new THREE.Color(0xc7ff4a) } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: "uniform vec3 uTint; varying vec2 vUv; void main(){ gl_FragColor = vec4(uTint, pow(clamp(1.0 - vUv.y, 0.0, 1.0), 2.2) * 0.2); }",
  });
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 1.7, 3.4, 56, 1, true), coneMat);
  cone.position.y = 0.05;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xc7ff4a).multiplyScalar(2.6), toneMapped: false, transparent: true }));
  const light = new THREE.PointLight(0xc7ff4a, 14, 9, 1.8);
  light.position.set(0, 0.2, 0.6);
  group.add(disc, ring, ring2, cone, light);
  group.position.set(1.5, 0.15, 0);
  return { group, holos, ringMat, coneMat, beam, light };
}

// ---------------------------------------------------------------- design ring
function createDesignRing() {
  const group = new THREE.Group();
  const loader = new THREE.TextureLoader();
  const N = DESIGN.length, R = 6.6;
  const cards = DESIGN.map((d, i) => {
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    const frame = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x111111 }));
    frame.position.z = -0.02;
    const holder = new THREE.Group();
    holder.add(frame, mesh);
    const a = (i / N) * Math.PI * 2;
    holder.position.set(Math.sin(a) * R, i % 2 ? 0.34 : -0.3, Math.cos(a) * R);
    holder.rotation.y = a;
    holder.rotation.z = (i % 2 ? -1 : 1) * 0.035;
    holder.scale.set(2.5, 1.5, 1);
    group.add(holder);
    return { holder, mesh, frame, mat, src: d.src, loaded: false };
  });
  let started = false;
  function load() {
    if (started) return;
    started = true;
    cards.forEach((c) => loader.load(c.src, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
      c.mat.map = tex; c.mat.needsUpdate = true; c.loaded = true;
      const asp = tex.image.width / tex.image.height;
      const h = asp > 1.2 ? 1.55 : 2.25;
      c.mesh.scale.set(1, 1, 1);
      c.holder.scale.set(h * asp, h, 1);
      c.frame.scale.set(1 + 0.06 / asp, 1.06, 1);
    }));
  }
  group.position.set(0, 0.35, -R);
  group.rotation.x = 0.06;
  return { group, cards, load, N };
}

// ---------------------------------------------------------------- journey sculptures
function sampleWord(word, count) {
  const c = document.createElement("canvas");
  c.width = 640; c.height = 260;
  const x = c.getContext("2d", { willReadFrequently: true });
  x.fillStyle = "#fff";
  x.textAlign = "center"; x.textBaseline = "middle";
  x.font = '900 210px "Inter Tight"';
  x.fillText(word, 320, 138, 600);
  const data = x.getImageData(0, 0, 640, 260).data;
  const hit = [];
  for (let py = 0; py < 260; py += 2) for (let px = 0; px < 640; px += 2) if (data[(py * 640 + px) * 4 + 3] > 128) hit.push(px, py);
  const out = new Float32Array(count * 3);
  const n = hit.length / 2;
  for (let i = 0; i < count; i++) {
    const k = ((Math.random() * n) | 0) * 2;
    const stray = Math.random() > 0.94;
    out[i * 3] = ((hit[k] + Math.random() * 2) / 640 - 0.5) * 6.6 + (stray ? (Math.random() - 0.5) * 2.4 : 0);
    out[i * 3 + 1] = -((hit[k + 1] + Math.random() * 2) / 260 - 0.5) * 2.7 + (stray ? (Math.random() - 0.5) * 2.4 : 0);
    out[i * 3 + 2] = (Math.random() - 0.5) * (stray ? 2.5 : 0.4);
  }
  return out;
}

function createSculpture(count) {
  const shapes = JOURNEY.map((j) => sampleWord(j.shape, count));
  const from = new Float32Array(shapes[0]);
  const to = new Float32Array(shapes[0]);
  const seed = new Float32Array(count * 4);
  for (let i = 0; i < count * 4; i++) seed[i] = Math.random();
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(to, 3));
  g.setAttribute("aFrom", new THREE.BufferAttribute(from, 3));
  g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 4));
  const uniforms = { uTime: { value: 0 }, uMix: { value: 1 }, uMouse: { value: V(99, 99, 0) }, uFade: { value: 1 }, uPx: { value: 1 } };
  const points = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec3 aFrom; attribute vec4 aSeed;
      uniform float uTime; uniform float uMix; uniform vec3 uMouse; uniform float uPx;
      varying float vS; varying float vHot;
      void main(){
        float k = clamp((uMix - aSeed.x * 0.35) / 0.65, 0.0, 1.0);
        k = k * k * (3.0 - 2.0 * k);
        vec3 p = mix(aFrom, position, k);
        // burst outward mid-flight so the word dissolves and re-forms
        float mid = sin(k * 3.14159);
        p += (aSeed.yzw - 0.5) * vec3(3.2, 2.6, 3.0) * mid;
        p += sin(uTime * 1.4 + aSeed.w * 40.0) * 0.012;
        // the cursor pushes the points apart
        vec3 w = (modelMatrix * vec4(p, 1.0)).xyz;
        vec2 d = w.xy - uMouse.xy;
        float f = exp(-dot(d, d) * 2.2);
        w.xy += normalize(d + 0.0001) * f * 0.3;
        w.z += f * (aSeed.y - 0.3) * 1.4;
        vHot = f; vS = aSeed.z;
        vec4 mv = viewMatrix * vec4(w, 1.0);
        gl_PointSize = uPx * (3.4 + aSeed.z * 4.6 + f * 2.5) / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uFade; varying float vS; varying float vHot;
      void main(){
        float a = smoothstep(0.5, 0.05, length(gl_PointCoord - 0.5));
        vec3 col = mix(vec3(0.73, 0.78, 1.0), vec3(0.78, 1.0, 0.29), step(0.72, vS));
        col = mix(col, vec3(1.0, 0.5, 0.34), vHot);
        gl_FragColor = vec4(col * 1.15, a * uFade * 0.8 * (1.0 - 0.75 * vHot));
      }`,
  }));
  points.frustumCulled = false;
  let current = 0;
  return {
    points, uniforms,
    setShape(i) {
      if (i === current) return false;
      // start from wherever the points are now
      const m = uniforms.uMix.value;
      const a = g.attributes.aFrom.array, b = g.attributes.position.array;
      if (m < 1) for (let k = 0; k < a.length; k++) a[k] = a[k] + (b[k] - a[k]) * m;
      else a.set(b);
      b.set(shapes[i]);
      g.attributes.aFrom.needsUpdate = true;
      g.attributes.position.needsUpdate = true;
      uniforms.uMix.value = 0;
      current = i;
      return true;
    },
  };
}

// ---------------------------------------------------------------- part two
export function createWorld2({ scene, camera, world, mobile }) {
  const bench = createWorkbench();
  scene.add(bench.group, bench.beam);
  const ring = createDesignRing();
  scene.add(ring.group);
  const sculpture = createSculpture(mobile ? 4200 : 9000);
  sculpture.points.position.set(mobile ? 0 : -1.7, mobile ? 1.2 : 0.2, 0);
  if (mobile) sculpture.points.scale.setScalar(0.55);
  scene.add(sculpture.points);
  const hybrid = createHybridHand();
  hybrid.group.scale.setScalar(1.12);
  scene.add(hybrid.group);

  const { human, robot, hRig, rRig, BG } = world;
  const tip = V(0, 0, 0), target = V(0, 0, 0), mid = V(0, 0, 0), up = V(0, 1, 0);
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane(V(0, 0, 1), 0);
  const ndc = new THREE.Vector2();
  const tintCol = new THREE.Color();
  let shown = -1;

  const api = {
    hybrid,
    projectIndex: 0,
    designIndex: 0,
    journeyIndex: 0,
    events: { project: null, journey: null },
    preload() { ring.load(); },
    /** @returns true when this module owns the current chapter */
    update(s) {
      const { time, ch, t } = s;
      const px = s.pointer.x, py = s.pointer.y;
      bench.group.visible = bench.beam.visible = ch === "projects";
      ring.group.visible = ch === "design";
      sculpture.points.visible = ch === "journey";
      hybrid.group.visible = ch === "anatomy";

      if (ch === "projects") {
        const n = PROJECTS.length;
        const f = clamp(t) * n;
        const idx = Math.min(n - 1, Math.floor(f));
        api.projectIndex = idx;
        api.projectFloat = Math.min(n - 1, f - 0.5 < 0 ? 0 : f - 0.5);
        if (idx !== shown) { const dir = idx > shown ? 1 : -1; shown = idx; api.events.project && api.events.project(idx, dir); }
        tintCol.set(PROJECTS[idx].tint);
        bench.ringMat.color.copy(tintCol).multiplyScalar(1.5);
        bench.coneMat.uniforms.uTint.value.copy(tintCol);
        bench.light.color.copy(tintCol);
        bench.beam.material.color.copy(tintCol).multiplyScalar(1.9);
        bench.holos.forEach((g, i) => {
          const u = g.userData;
          u.k += ((i === idx ? 1 : 0) - u.k) * (1 - Math.exp(-s.dt * 7));
          g.visible = u.k > 0.01;
          g.scale.setScalar(Math.max(0.0001, u.k) * (mobile ? 0.8 : 1.05));
          g.rotation.y = time * 0.35 + (1 - u.k) * 3 + px * 0.5;
          g.rotation.x = Math.sin(time * 0.5) * 0.08 - py * 0.2;
          g.position.y = Math.sin(time * 0.9) * 0.07 + (1 - u.k) * -0.6;
          u.mat.uniforms.uTime.value = time;
          u.mat.uniforms.uAlpha.value = u.k * (0.85 + 0.15 * Math.sin(time * 30) * (1 - u.k));
          u.lineMat.opacity = u.k;
        });
        bench.group.position.set(mobile ? 0 : 1.5, mobile ? 1.0 : 0.15, 0);
        bench.group.scale.setScalar(mobile ? 0.7 : 1);

        // the human directs with an open palm, the machine points the beam
        hRig.visible = rRig.visible = true;
        const bx = bench.group.position.x, by = bench.group.position.y;
        hRig.position.set(bx - 3.3, by - 3.6 + Math.sin(time * 0.8) * 0.07, 1.6);
        hRig.rotation.set(-0.35, Math.PI - 0.75, 0.42 + Math.sin(time * 0.6) * 0.04);
        rRig.position.set(bx + 3.1, by - 3.3 + Math.cos(time * 0.7) * 0.05, 1.3);
        rRig.rotation.set(-0.3, Math.PI + 0.7, -0.5);
        human.setPose(POSES.open, 0.1); robot.setPose(POSES.point, 0.1);
        human.breathe(time, 0.04); robot.breathe(time * 2.2, 0.012);
        robot.tipWorld(1, tip);
        target.set(bx, by + 0.1, 0);
        mid.addVectors(tip, target).multiplyScalar(0.5);
        bench.beam.position.copy(mid);
        bench.beam.scale.set(1 + Math.sin(time * 40) * 0.3, tip.distanceTo(target), 1 + Math.sin(time * 40) * 0.3);
        bench.beam.quaternion.setFromUnitVectors(up, target.clone().sub(tip).normalize());
        bench.beam.material.opacity = 0.75 + Math.sin(time * 17) * 0.2;

        world.bg.copy(BG.projects).lerp(tintCol, 0.03);
        world.sky(0x05060b, 0x0d1020);
        world.U.uBot.value.lerp(tintCol, 0.05);
        world.U.uGlow.value.copy(tintCol).multiplyScalar(0.035); world.U.uGlowPos.value.set(mobile ? 0.5 : 0.62, 0.5); world.U.uGlowSize.value = 0.7; world.U.uVig.value = 0.5;
        world.camPos.set(px * 0.55, 0.25 + py * 0.3, mobile ? 11.5 : 9.2);
        world.camLook.set(mobile ? 0 : 0.4, mobile ? 0.3 : -0.15, 0);
        world.fog = { near: 9, far: 28 };
        return true;
      }

      if (ch === "design") {
        ring.load();
        const n = ring.N;
        const f = clamp(t) * (n - 1);
        api.designIndex = Math.round(f);
        ring.group.rotation.y = -(f / n) * Math.PI * 2 + px * 0.05;
        const fade = smooth(0, 0.08, t) * (1 - smooth(0.94, 1, t));
        ring.cards.forEach((c, i) => {
          c.mat.opacity = c.loaded ? fade : 0;
          c.frame.material.transparent = true;
          c.frame.material.opacity = fade;
          const dist = Math.abs(i - f);
          const k = Math.exp(-dist * dist * 1.2);
          c.holder.position.y += (((i % 2 ? 0.34 : -0.3) + k * 0.12) - c.holder.position.y) * 0.1;
        });
        // one human hand, pinching the card in front: this half is not automated
        hRig.visible = true;
        hRig.position.set(mobile ? 0.4 : 1.25, -3.25 + Math.sin(time * 0.9) * 0.05, 1.3);
        hRig.rotation.set(-0.3, Math.PI - 0.25, 0.16 + Math.sin(f * Math.PI * 2) * 0.1);
        human.setPose(POSES.pinch, 0.12);
        human.breathe(time, 0.03);
        world.bg.copy(BG.design);
        world.camPos.set(px * 0.35, 0.3 + py * 0.2, mobile ? 8.6 : 6.6);
        world.camLook.set(0, 0.25, -2);
        world.fog = { near: 7.5, far: 14 };
        world.key.intensity = 3.4; world.rim.intensity = 0.8;
        return true;
      }

      if (ch === "journey") {
        const n = JOURNEY.length;
        const idx = Math.min(n - 1, Math.floor(clamp(t) * n));
        if (sculpture.setShape(idx) || api.journeyIndex !== idx) {
          api.journeyIndex = idx;
          api.events.journey && api.events.journey(idx);
        }
        const u = sculpture.uniforms;
        u.uMix.value = Math.min(1, u.uMix.value + s.dt / 1.5);
        u.uTime.value = time;
        u.uFade.value = smooth(0, 0.05, t) * (1 - smooth(0.96, 1, t));
        u.uPx.value = s.h * 0.0095 * (mobile ? 0.45 : 1);
        ndc.set(px, py);
        ray.setFromCamera(ndc, camera);
        if (px === 0 && py === 0) u.uMouse.value.set(99, 99, 0); // the cursor has not moved yet
        else if (ray.ray.intersectPlane(plane, target)) u.uMouse.value.copy(target);
        sculpture.points.rotation.y = Math.sin(time * 0.25) * 0.18 + px * 0.12;
        sculpture.points.rotation.x = py * -0.08;
        world.bg.copy(BG.journey);
        world.sky(0x060822, 0x16206a);
        world.U.uGlow.value.set(0x5368ff).multiplyScalar(0.14); world.U.uGlowPos.value.set(mobile ? 0.5 : 0.36, 0.52); world.U.uGlowSize.value = 0.8; world.U.uVig.value = 0.45;
        world.camPos.set(px * 0.3, py * 0.2, 9.4);
        world.camLook.set(0, 0, 0);
        world.fog = { near: 9, far: 30 };
        return true;
      }

      if (ch === "anatomy") {
        const g = hybrid.group;
        const rise = smooth(0, 0.18, t);
        g.position.set(0, lerp(-5, mobile ? -2.0 : -2.25, rise), 0);
        g.rotation.set(-0.08, Math.sin(time * 0.35) * 0.4 + px * 0.35, 0);
        hybrid.setPose(POSES.open, 0.08);
        hybrid.breathe(time, 0.03);
        hybrid.setSeam(Math.sin(time * 0.55) * 0.36 - 0.02);
        world.bg.copy(BG.anatomy);
        world.sky(0x07080c, 0x151a2e);
        world.U.uGlow.value.set(0x5368ff).multiplyScalar(0.1); world.U.uGlowSize.value = 0.75; world.U.uVig.value = 0.5;
        world.camPos.set(px * 0.25, 0.1 + py * 0.15, mobile ? 11 : 9);
        world.camLook.set(0, -0.2, 0);
        world.fog = { near: 9, far: 30 };
        world.rim.intensity = 4;
        return true;
      }
      return false;
    },
  };
  return api;
}
