// The story's 3D world, part one: lighting, the painted sky, the two hands,
// and the first four chapters (reach, red, tunnel, storm) plus the closing touch.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { createHand, POSES } from "./hands.js";
import { createBackdrop, createCalmWorld, createCoins, createSwarm, createShatterPane } from "./act1.js";
import { createShards, createBurnPages } from "./red.js";

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const remap = (x, a, b, c, d) => lerp(c, d, clamp((x - a) / (b - a)));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

const V = (x, y, z) => new THREE.Vector3(x, y, z);
function basisQuat(xv, yv, zv) {
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xv, yv, zv));
}
// Hands that enter from the sides with the back of the hand to camera, thumbs up.
const Q_HUMAN_SIDE = basisQuat(V(0, 1, 0), V(1, 0, 0), V(0, 0, -1)); // mirrored hand, fingers +X
const Q_ROBOT_SIDE = basisQuat(V(0, -1, 0), V(-1, 0, 0), V(0, 0, -1)); // fingers -X

export function textTexture(lines, { w = 1024, h = 512, font = '900 120px "Inter Tight"', color = "#f3efe4", bg = null, align = "center", lineHeight = 1.0, pad = 60, sub = null } = {}) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const x = c.getContext("2d");
  if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); }
  x.font = font;
  x.textAlign = align;
  x.textBaseline = "middle";
  x.fillStyle = color;
  const size = parseFloat(font.match(/(\d+)px/)[1]);
  const total = lines.length * size * lineHeight;
  lines.forEach((ln, i) => {
    const y = h / 2 - total / 2 + size * lineHeight * (i + 0.5);
    x.fillText(ln, align === "center" ? w / 2 : pad, y, w - pad * 2);
  });
  if (sub) {
    x.font = '500 26px "JetBrains Mono"';
    x.globalAlpha = 0.7;
    x.fillText(sub, align === "center" ? w / 2 : pad, h - pad);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d");
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.25, "rgba(255,255,255,0.45)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

// ---------------------------------------------------------------- tunnel
function createTunnel() {
  const c = document.createElement("canvas");
  c.width = 1024; c.height = 1024;
  const x = c.getContext("2d");
  x.fillStyle = "#000"; x.fillRect(0, 0, 1024, 1024);
  x.font = '500 22px "JetBrains Mono"';
  const words = ["prompt", "draft", "review", "ship", "0", "1", "human", "loop", "agent", "render", "eval", "taste", "{ }", "=>", "direct", "build"];
  for (let col = 0; col < 32; col++) {
    let y = Math.random() * 60;
    while (y < 1024) {
      const w = words[(Math.random() * words.length) | 0];
      const lime = Math.random() > 0.82;
      x.fillStyle = lime ? "#c7ff4a" : `rgba(120,140,255,${0.25 + Math.random() * 0.75})`;
      x.save(); x.translate(col * 32 + 16, y); x.rotate(Math.PI / 2); x.fillText(w, 0, 0); x.restore();
      y += x.measureText(w).width + 18 + Math.random() * 60;
    }
  }
  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  const uniforms = { map: { value: map }, uTime: { value: 0 }, uSpeed: { value: 0 }, uFade: { value: 1 } };
  const tube = new THREE.Mesh(
    new THREE.CylinderGeometry(2.7, 2.7, 110, 48, 1, true),
    new THREE.ShaderMaterial({
      uniforms, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: "varying vec2 vUv; varying float vZ; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.0); vZ = -mv.z; gl_Position = projectionMatrix * mv; }",
      fragmentShader: /* glsl */ `
        uniform sampler2D map; uniform float uTime; uniform float uSpeed; uniform float uFade;
        varying vec2 vUv; varying float vZ;
        void main(){
          vec2 uv = vec2(vUv.x * 3.0, vUv.y * 9.0 - uTime * (0.12 + uSpeed * 0.5));
          vec3 a = texture2D(map, uv).rgb;
          vec3 b = texture2D(map, uv * vec2(0.5, 0.31) + 0.37).rgb;
          float fog = exp(-vZ * 0.045);
          float streak = smoothstep(0.985, 1.0, fract(vUv.x * 40.0 + sin(vUv.x * 91.0))) * uSpeed;
          vec3 col = (a * 1.6 + b * 0.5) * fog + vec3(0.3, 0.4, 1.0) * streak * fog * 2.0;
          gl_FragColor = vec4(col * 1.8, uFade);
        }`,
    })
  );
  tube.rotation.x = Math.PI / 2;
  tube.position.z = -50;
  const group = new THREE.Group();
  group.add(tube);
  const rings = [];
  const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xc7ff4a).multiplyScalar(2.2), toneMapped: false, transparent: true });
  for (let i = 0; i < 14; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.012, 6, 64), ringMat);
    r.position.z = -6 - i * 7;
    group.add(r);
    rings.push(r);
  }
  const end = new THREE.Mesh(new THREE.CircleGeometry(2.7, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xb9c6ff).multiplyScalar(3), toneMapped: false }));
  end.position.z = -104;
  group.add(end);
  return { group, uniforms, rings };
}

// ---------------------------------------------------------------- storm -> network
function createStorm(count) {
  const seed = new Float32Array(count * 4);
  const target = new Float32Array(count * 3);
  const layers = [5, 8, 10, 8, 5];
  const nodes = layers.map((n, li) => Array.from({ length: n }, (_, k) => V((li - 2) * 2.25, (k - (n - 1) / 2) * 0.82, (Math.random() - 0.5) * 0.6)));
  const edges = [];
  for (let li = 0; li < layers.length - 1; li++) for (const a of nodes[li]) {
    const pick = [...nodes[li + 1]].sort(() => Math.random() - 0.5).slice(0, 3);
    for (const b of pick) edges.push([a, b]);
  }
  const all = nodes.flat();
  const tmp = V(0, 0, 0);
  for (let i = 0; i < count; i++) {
    seed.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
    if (i < count * 0.32) {
      const n = all[(Math.random() * all.length) | 0];
      tmp.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(0.17 * Math.cbrt(Math.random())).add(n);
    } else {
      const [a, b] = edges[(Math.random() * edges.length) | 0];
      tmp.lerpVectors(a, b, Math.random());
      tmp.x += (Math.random() - 0.5) * 0.03; tmp.y += (Math.random() - 0.5) * 0.03;
    }
    target.set([tmp.x, tmp.y, tmp.z], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(target, 3));
  g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 4));
  const uniforms = { uTime: { value: 0 }, uOrder: { value: 0 }, uFade: { value: 1 }, uPx: { value: 1 } };
  const points = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec4 aSeed; uniform float uTime; uniform float uOrder; uniform float uPx;
      varying float vMix; varying float vS;
      void main(){
        vec3 s = aSeed.xyz - 0.5;
        // chaos: a churning cloud with a slow vortex
        float ang = uTime * (0.25 + aSeed.w * 0.5) + aSeed.x * 6.283;
        float rad = 2.0 + aSeed.y * 6.5;
        vec3 chaos = vec3(cos(ang) * rad, s.y * 7.5 + sin(uTime * 0.9 + aSeed.z * 30.0) * 0.8, sin(ang) * rad * 0.6 - 1.5);
        chaos += vec3(sin(uTime * 1.7 + aSeed.y * 50.0), cos(uTime * 1.3 + aSeed.x * 40.0), sin(uTime * 1.1 + aSeed.z * 60.0)) * 0.45;
        float k = clamp((uOrder - aSeed.w * 0.45) / 0.55, 0.0, 1.0);
        k = k * k * (3.0 - 2.0 * k);
        vec3 p = mix(chaos, position, k);
        p += s * 0.03 * sin(uTime * 2.0 + aSeed.w * 40.0) * k;
        vMix = k; vS = aSeed.w;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = uPx * (mix(17.0, 13.0, k) * (0.5 + aSeed.z)) / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uFade; varying float vMix; varying float vS;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        vec3 noise = mix(vec3(1.0, 0.45, 0.3), vec3(0.62, 0.7, 1.0), step(0.3, vS));
        vec3 order = mix(vec3(0.33, 0.41, 1.0), vec3(0.78, 1.0, 0.29), step(0.8, vS));
        gl_FragColor = vec4(mix(noise, order, vMix) * (0.7 + vMix * 0.9), a * uFade * (0.55 + 0.45 * vMix));
      }`,
  }));
  points.frustumCulled = false;

  // lightning: three jagged lines, re-rolled on every strike
  const bolts = [];
  const boltMat = new THREE.LineBasicMaterial({ color: new THREE.Color(0xdfe6ff).multiplyScalar(4), toneMapped: false, transparent: true, opacity: 0 });
  for (let b = 0; b < 3; b++) {
    const lg = new THREE.BufferGeometry();
    lg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(18 * 3), 3));
    const line = new THREE.Line(lg, boltMat);
    line.frustumCulled = false;
    bolts.push(line);
  }
  // rain: short streaks that fall while the storm is still noise
  const RAIN = Math.round(count * 0.16);
  const rp = new Float32Array(RAIN * 6), rs = new Float32Array(RAIN * 4), re = new Float32Array(RAIN * 2);
  for (let i = 0; i < RAIN; i++) {
    const x = (Math.random() - 0.5) * 30, y = Math.random(), z = -9 + Math.random() * 16, sp = 0.7 + Math.random() * 0.7;
    rp.set([x, 0, z, x, 0, z], i * 6); rs.set([y, sp, y, sp], i * 4); re.set([0, 1], i * 2);
  }
  const rg = new THREE.BufferGeometry();
  rg.setAttribute("position", new THREE.BufferAttribute(rp, 3));
  rg.setAttribute("aSeed", new THREE.BufferAttribute(rs, 2));
  rg.setAttribute("aEnd", new THREE.BufferAttribute(re, 1));
  const rainU = { uTime: uniforms.uTime, uAmount: { value: 0 } };
  const rain = new THREE.LineSegments(rg, new THREE.ShaderMaterial({
    uniforms: rainU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec2 aSeed; attribute float aEnd; uniform float uTime; varying float vA;
      void main(){
        vec3 p = position;
        float y = fract(aSeed.x - uTime * aSeed.y * 0.95);
        p.y = y * 20.0 - 10.0 + aEnd * (0.5 + aSeed.y * 0.5);
        p.x += (1.0 - y) * 2.6 + aEnd * 0.09;
        vA = (1.0 - aEnd * 0.8) * smoothstep(0.0, 0.12, y) * smoothstep(1.0, 0.86, y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: "uniform float uAmount; varying float vA; void main(){ gl_FragColor = vec4(vec3(0.72, 0.8, 1.0), vA * uAmount * 0.5); }",
  }));
  rain.frustumCulled = false;
  const group = new THREE.Group();
  group.add(points, rain, ...bolts);
  function strike() {
    const x0 = (Math.random() - 0.5) * 9, x1 = x0 + (Math.random() - 0.5) * 5;
    bolts.forEach((line, bi) => {
      const a = line.geometry.attributes.position;
      for (let i = 0; i < 18; i++) {
        const t = i / 17;
        const j = Math.sin(t * Math.PI) * 1.1;
        a.setXYZ(i, lerp(x0, x1, t) + (Math.random() - 0.5) * j + bi * 0.03, lerp(5.2, -4.4, t), -2 + (Math.random() - 0.5) * j);
      }
      a.needsUpdate = true;
    });
  }
  return { group, uniforms, rainU, boltMat, strike };
}

// ---------------------------------------------------------------- world
export function createWorld({ renderer, scene, camera, mobile }) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.4;
  scene.fog = new THREE.Fog(0x0b0c12, 9, 30);
  scene.background = new THREE.Color(0x0b0c12);
  scene.add(camera); // the shatter pane rides on the camera

  const key = new THREE.DirectionalLight(0xfff0e0, 1.9);
  key.position.set(-4, 6, 6);
  const rim = new THREE.DirectionalLight(0x5368ff, 2.4);
  rim.position.set(5, 2, -5);
  const fill = new THREE.HemisphereLight(0xcfd8ff, 0x2a1c14, 0.3);
  scene.add(key, rim, fill);

  // the two hands, used by most chapters
  const human = createHand("human");
  const robot = createHand("robot");
  human.group.scale.x = -1;
  const hRig = new THREE.Group();
  const rRig = new THREE.Group();
  hRig.add(human.group);
  rRig.add(robot.group);
  scene.add(hRig, rRig);

  // fingertip energy
  const glowTex = glowTexture();
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xc7ff4a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
  const touchLight = new THREE.PointLight(0xc7ff4a, 0, 9, 1.6);
  const arcGeo = new THREE.BufferGeometry();
  arcGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(12 * 3), 3));
  const arcMat = new THREE.LineBasicMaterial({ color: new THREE.Color(0xe8ffb0).multiplyScalar(4), toneMapped: false, transparent: true, opacity: 0 });
  const arc = new THREE.Line(arcGeo, arcMat);
  arc.frustumCulled = false;
  scene.add(glow, touchLight, arc);

  // dust that drifts through the dark scenes
  const dustN = mobile ? 260 : 700;
  const dpos = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) dpos.set([(Math.random() - 0.5) * 22, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 16], i * 3);
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dpos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ map: glowTex, size: 0.06, color: 0xb9c6ff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(dust);

  const backdrop = createBackdrop();
  const calm = createCalmWorld({ mobile });
  const coins = createCoins();
  const swarm = createSwarm(mobile ? 120 : 300);
  const pane = createShatterPane(camera);
  const shards = createShards(mobile);
  const pages = createBurnPages(mobile);
  const tunnel = createTunnel();
  const storm = createStorm(mobile ? 2400 : 6000);
  scene.add(backdrop.mesh, calm.group, coins.group, swarm.mesh, shards.group, pages.group, tunnel.group, storm.group);

  const bgCol = new THREE.Color();
  const BG = {
    reach: new THREE.Color(0xdcdfea), red: new THREE.Color(0x8f160b), plug: new THREE.Color(0x101a52), ash: new THREE.Color(0x160504),
    tunnel: new THREE.Color(0x03040a), storm: new THREE.Color(0x1a2036), calm: new THREE.Color(0x0a1030),
    projects: new THREE.Color(0x090a10), design: new THREE.Color(0xded8c8), journey: new THREE.Color(0x0a0d2a),
    anatomy: new THREE.Color(0x0b0d10), outro: new THREE.Color(0x0b0c12),
  };
  const U = backdrop.uniforms;
  const cA = new THREE.Color(), cB = new THREE.Color();
  let flatSky = true;
  /** Paint the sky with a vertical gradient and reset its extras. */
  function sky(top, bot) {
    flatSky = false;
    U.uTop.value.set(top); U.uBot.value.set(bot);
  }

  const tipA = V(0, 0, 0), tipB = V(0, 0, 0), mid = V(0, 0, 0), tmp = V(0, 0, 0), dirv = V(0, 0, 0);
  const Y = V(0, 1, 0);
  let boltTimer = 2, boltLife = 0;
  const camPos = V(0, 0, 9), camLook = V(0, 0, 0);
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qS = new THREE.Quaternion();
  const pS = V(0, 0, 0);
  const TILT = new THREE.Euler();

  /** Move a rig so its hand's index fingertip lands exactly on `target`. */
  function place(rig, hand, target) {
    rig.position.set(0, 0, 0);
    rig.updateMatrixWorld(true);
    hand.tipWorld(1, tipA);
    rig.position.copy(target).sub(tipA);
  }
  /** Both hands reaching, index fingertips `gap` apart around `at`. */
  function touchPose(at, gap, time, tiltZ = 0, roll = 0.4, humanPose = POSES.reach) {
    const bob = Math.sin(time * 0.7) * 0.05;
    qa.setFromEuler(TILT.set(0, 0, tiltZ));
    hRig.quaternion.copy(Q_HUMAN_SIDE).multiply(qb.setFromAxisAngle(Y, roll)).premultiply(qa);
    rRig.quaternion.copy(Q_ROBOT_SIDE).multiply(qb.setFromAxisAngle(Y, -roll)).premultiply(qa);
    human.setPose(humanPose, 0.12);
    robot.setPose(POSES.reach, 0.12);
    human.breathe(time, 0.025);
    robot.breathe(time * 1.6 + 2, 0.012);
    dirv.set(1, 0, 0).applyQuaternion(qa);
    place(hRig, human, tmp.copy(at).addScaledVector(dirv, -gap / 2).setY(tmp.y + bob));
    place(rRig, robot, tmp.copy(at).addScaledVector(dirv, gap / 2).setY(tmp.y - bob));
  }

  function energy(amount, time) {
    hRig.updateMatrixWorld(true); rRig.updateMatrixWorld(true);
    human.tipWorld(1, tipA);
    robot.tipWorld(1, tipB);
    mid.addVectors(tipA, tipB).multiplyScalar(0.5);
    glow.position.copy(mid);
    const s = 0.3 + amount * 2.2 + Math.sin(time * 22) * 0.08 * amount;
    glow.scale.set(s, s, 1);
    glow.material.opacity = clamp(amount * 1.2);
    touchLight.position.copy(mid);
    touchLight.intensity = amount * 7;
    const a = arcGeo.attributes.position;
    const len = tipA.distanceTo(tipB);
    for (let i = 0; i < 12; i++) {
      const t = i / 11;
      const j = Math.sin(t * Math.PI) * Math.min(0.22, len * 0.4);
      a.setXYZ(i, lerp(tipA.x, tipB.x, t) + (Math.random() - 0.5) * j, lerp(tipA.y, tipB.y, t) + (Math.random() - 0.5) * j, lerp(tipA.z, tipB.z, t) + (Math.random() - 0.5) * j);
    }
    a.needsUpdate = true;
    arcMat.opacity = len < 1.3 ? clamp(amount * 1.6) * (0.5 + Math.random() * 0.5) : 0;
  }

  const api = {
    human, robot, hRig, rRig, BG, key, rim, dust, glowTex, pane, roll: 0, heat: 0, sky, U,
    events: { thunder: null },
    /**
     * @param s state: { time, dt, ch, t, hold, shatter, plug, pointer:{x,y}, w, h }
     */
    update(s) {
      const { time, ch } = s;
      const t = clamp(s.t);
      const px = s.pointer.x, py = s.pointer.y;
      const is = (id) => ch === id;

      // defaults; each chapter turns on what it needs
      hRig.visible = rRig.visible = false;
      tunnel.group.visible = storm.group.visible = false;
      let amount = 0, reveal = 0, coinShow = 0, swarmAmt = 0, shardK = 0, burnK = 0;
      let fogNear = 9, fogFar = 30;
      flatSky = true;
      U.uGlow.value.set(0x000000); U.uClouds.value = 0; U.uShafts.value = 0; U.uVig.value = 0.32; U.uGlowSize.value = 0.6; U.uGlowPos.value.set(0.5, 0.5);
      dust.visible = !is("tunnel") && !is("design") && !is("reach");
      dust.rotation.y = time * 0.01;
      dust.material.color.set(is("red") ? 0xffc9b8 : 0xb9c6ff);
      key.intensity = 1.9; key.color.set(0xfff0e0); rim.intensity = 2.4; rim.color.set(0x5368ff);
      scene.environmentIntensity = 0.4;
      human.spread = 0; robot.spread = 0;
      robot.setPower && robot.setPower(1);
      api.roll = 0; api.heat = 0;

      if (is("reach")) {
        // ---- 1. a hand alone in the light; 2. its tools; 3. the world, and the machine
        const arrive = easeOut(clamp(t / 0.14));
        const join = smooth(0.48, 0.68, t);
        reveal = smooth(0.5, 0.76, t);
        sky(cA.set(0xd3dcfa).lerp(cB.set(0x6f8fe6), reveal), cA.clone().set(0xf4efe4).lerp(cB.set(0xf1e4cc), reveal));
        U.uGlow.value.set(0xfff6e6).multiplyScalar(0.22 * (1 - reveal) + 0.1);
        U.uGlowPos.value.set(lerp(0.5, 0.2, reveal), lerp(0.52, 0.8, reveal));
        U.uGlowSize.value = lerp(0.55, 0.8, reveal);
        U.uClouds.value = reveal * 0.95; U.uCloud.value.set(0xffffff); U.uShift.value.set(px * 0.02, 0);
        U.uVig.value = 0.12;
        bgCol.copy(BG.reach);
        key.intensity = 2.0; rim.intensity = 1.2; rim.color.set(0x9fb0ff);
        scene.environmentIntensity = 0.5;
        fogNear = lerp(4, 18, arrive); fogFar = lerp(20, 90, arrive);

        // the meeting (computed first, then blended with the solo pose)
        const closing = easeOut(remap(t, 0.56, 0.94, 0, 1));
        const gap = lerp(lerp(10.5, 0.62, closing), 0.035, s.hold * s.hold) + s.shatter * 1.2;
        touchPose(V(0, 0.2, 0), gap, time, -0.4, 0.45, t < 0.14 ? POSES.point : join < 0.5 ? POSES.open : POSES.reach);
        hRig.visible = true;
        rRig.visible = t > 0.54;
        human.spread = 1 - join;
        // solo: far away and pointing at you, then upright and turning
        pS.set(0, lerp(-0.7, -1.2, arrive), lerp(-17, 0, arrive));
        qS.setFromEuler(TILT.set(lerp(1.2, 0.1, arrive), lerp(-1.0, 0.75, smooth(0.1, 0.5, t)) + px * 0.25, 0.06));
        hRig.position.lerpVectors(pS, hRig.position, join);
        qb.copy(hRig.quaternion);
        hRig.quaternion.copy(qS).slerp(qb, join);

        coinShow = smooth(0.13, 0.2, t) * (1 - smooth(0.42, 0.5, t));
        swarmAmt = smooth(0.52, 0.8, t) * 0.9;
        amount = smooth(0.8, 1, t) * 0.25 + s.hold * 0.8 + (s.shatter > 0 ? (1 - s.shatter) : 0);
        camPos.set(px * 0.45, 0.2 + py * 0.3, lerp(5.6, 9.8, smooth(0.44, 0.72, t)) - s.hold * 0.6);
        camLook.set(0, lerp(-0.3, 0.2, join), 0);
      } else if (is("red")) {
        // ---- the hand in the red light, the rules on glass, the burning headlines, the plug
        const burn = smooth(0.62, 0.8, t);
        const meet = smooth(0.84, 0.9, t);
        const plugged = Math.max(s.hold * 0.9, s.plug);
        sky(cA.set(0xc2230f).lerp(cB.set(0x230705), burn).lerp(BG.plug, plugged), cA.clone().set(0x5e0a06).lerp(cB.set(0x0c0303), burn).lerp(cB.set(0x05081c), plugged));
        U.uShafts.value = (1 - burn * 0.75) * (1 - plugged); U.uShaft.value.set(0xff8a66).multiplyScalar(0.55);
        U.uVig.value = 0.6;
        bgCol.copy(BG.red).lerp(BG.ash, burn).lerp(BG.plug, plugged);
        key.intensity = 2.4; key.color.set(0xffd9c0); rim.color.set(0xff5a3c).lerp(cB.set(0x5368ff), Math.max(meet, s.hold)); rim.intensity = 3;
        fogNear = 8; fogFar = 30;

        if (t < 0.72) {
          // a single open hand rises into the light
          hRig.visible = true;
          const rise = easeOut(clamp(t / 0.15));
          hRig.position.set(0, lerp(-8, -1.65, rise) - smooth(0.6, 0.71, t) * 8, 0);
          hRig.rotation.set(0.1, -0.55 + t * 1.9 + px * 0.25, Math.sin(time * 0.5) * 0.03);
          human.spread = 1;
          human.setPose(POSES.open, 0.08);
          human.breathe(time, 0.03);
        }
        shardK = remap(t, 0.19, 0.66, 0, 1);
        burnK = remap(t, 0.62, 0.9, 0, 1);
        if (meet > 0) {
          hRig.visible = rRig.visible = true;
          const gap = lerp(lerp(9, 0.7, easeOut(remap(t, 0.85, 0.99, 0, 1))), 0.035, s.hold * s.hold);
          touchPose(V(0, 0.1, 0), gap, time, 0.4, 0.45);
          amount = meet * 0.25 + s.hold * 0.9;
          robot.setPower && robot.setPower(1 + s.hold * 2);
        }
        api.roll = Math.sin(smooth(0.6, 0.9, t) * Math.PI) * 0.1;
        camPos.set(px * 0.4, py * 0.25, 9.4 - t * 0.6 - s.hold * 0.7);
        camLook.set(0, 0, 0);
      } else if (is("tunnel")) {
        tunnel.group.visible = true;
        const z = -easeInOut(t) * 92;
        camPos.set(px * 0.5 + Math.sin(time * 0.9) * 0.12, py * 0.4 + Math.cos(time * 0.7) * 0.12, z);
        camLook.set(0, 0, z - 10);
        api.roll = Math.sin(t * Math.PI) * 0.5;
        tunnel.uniforms.uTime.value = time;
        tunnel.uniforms.uSpeed.value = Math.sin(t * Math.PI);
        tunnel.uniforms.uFade.value = smooth(0, 0.08, t);
        tunnel.rings.forEach((r, i) => { r.scale.setScalar(1 + Math.sin(time * 3 + i) * 0.015); });
        bgCol.copy(BG.tunnel);
        fogNear = 20; fogFar = 140;
      } else if (is("storm")) {
        storm.group.visible = true;
        const order = smooth(0.52, 0.86, t);
        const dark = smooth(0.0, 0.14, t);
        // out of the tunnel into open sky, which closes in, then clears into night
        sky(cA.set(0x9fb4ee).lerp(cB.set(0x161b30), dark).lerp(cB.set(0x060a22), order), cA.clone().set(0xf3ead8).lerp(cB.set(0x39405e), dark).lerp(cB.set(0x121a4e), order));
        U.uClouds.value = 1 - order * 0.9; U.uCloud.value.set(0xffffff).lerp(cB.set(0x7e86ab), dark).lerp(cB.set(0x2a3466), order);
        storm.rainU.uAmount.value = dark * (1 - smooth(0.4, 0.62, t));
        U.uGlow.value.set(0x5368ff).multiplyScalar(0.16 * order); U.uGlowSize.value = 0.9;
        U.uShift.value.set(time * 0.03 + t * 1.4, t * 0.8);
        U.uVig.value = 0.5;
        storm.uniforms.uTime.value = time;
        storm.uniforms.uOrder.value = order;
        storm.uniforms.uFade.value = smooth(0.03, 0.14, t) * (1 - smooth(0.95, 1.0, t) * 0.4);
        storm.uniforms.uPx.value = s.h * 0.0095;
        storm.group.rotation.y = Math.sin(time * 0.2) * 0.12 * order + px * 0.1;
        storm.group.position.y = -0.7 * order;
        boltTimer -= s.dt;
        if (order < 0.3 && t > 0.1 && boltTimer <= 0) {
          boltTimer = 1.6 + Math.random() * 2.6;
          boltLife = 0.32;
          storm.strike();
          api.events.thunder && api.events.thunder(Math.random());
        }
        boltLife = Math.max(0, boltLife - s.dt);
        storm.boltMat.opacity = boltLife > 0 ? (Math.random() > 0.35 ? 1 : 0.2) * (boltLife / 0.32) : 0;
        bgCol.copy(BG.storm).lerp(BG.calm, order);
        if (boltLife > 0.2) { U.uTop.value.lerp(cB.set(0x8088b0), 0.5); U.uBot.value.lerp(cB.set(0x8088b0), 0.4); }
        // the hands rise as conductors once the noise starts to organise
        const rise = smooth(0.5, 0.8, t);
        if (rise > 0) {
          hRig.visible = rRig.visible = true;
          const y = lerp(-8.5, -3.7, rise);
          hRig.position.set(-3.4, y + Math.sin(time * 0.8) * 0.08, 2.2);
          rRig.position.set(3.4, y + Math.cos(time * 0.8) * 0.08, 2.2);
          hRig.rotation.set(-0.2, Math.PI - 0.45, 0.3 + Math.sin(time * 0.9) * 0.05);
          rRig.rotation.set(-0.2, Math.PI + 0.45, -0.3 - Math.sin(time * 0.9) * 0.05);
          human.setPose(POSES.point, 0.1); robot.setPose(POSES.point, 0.1);
          human.breathe(time, 0.02); robot.breathe(time * 1.5, 0.01);
        }
        camPos.set(px * 0.6, py * 0.35, lerp(12.5, 10.5, t));
        camLook.set(0, 0, 0);
        fogNear = 12; fogFar = 40;
      } else if (is("outro")) {
        hRig.visible = rRig.visible = true;
        const close = easeOut(clamp(t / 0.55));
        touchPose(V(0, 0.9, 0), lerp(6, 0.03, close), time, 0, 0.4);
        amount = smooth(0.3, 0.55, t) * 0.9;
        sky(0x04050d, 0x1a2270);
        U.uGlow.value.set(0x5368ff).multiplyScalar(0.12 + 0.3 * amount); U.uGlowPos.value.set(0.5, 0.6); U.uGlowSize.value = 0.8;
        U.uShafts.value = 0.1 * amount; U.uShaft.value.set(0x8fa0ff);
        bgCol.copy(BG.outro);
        camPos.set(px * 0.4, 0.4 + py * 0.25, 9.6);
        camLook.set(0, 0.5, 0);
      }

      calm.set(reveal, time, camera, s.h);
      calm.uniforms.uFog.value.copy(bgCol);
      calm.uniforms.uSkyTop.value.copy(U.uTop.value); calm.uniforms.uSkyBot.value.copy(U.uBot.value);
      coins.update(human.anchorWorld("palm", mid), time, t, coinShow);
      swarm.mesh.visible = swarmAmt > 0.002;
      swarm.uniforms.uTime.value = time; swarm.uniforms.uAmount.value = swarmAmt; swarm.uniforms.uCentre.value.set(0, 0.3, 0);
      shards.update(shardK, time, px, py);
      api.heat = pages.update(burnK, time, px);
      pane.update(s.shatter);

      if (is("reach") || is("red") || is("outro")) energy(amount, time);
      else { glow.material.opacity = 0; touchLight.intensity = 0; arcMat.opacity = 0; }

      api.fog = { near: fogNear, far: fogFar };
      api.bg = bgCol;
      api.camPos = camPos;
      api.camLook = camLook;
    },
    /** Call once every chapter module has had its say, just before rendering. */
    finish(s) {
      if (flatSky) { U.uTop.value.copy(api.bg); U.uBot.value.copy(api.bg).multiplyScalar(0.82); }
      U.uTime.value = s.time;
      U.uAspect.value = s.w / s.h;
    },
  };
  return api;
}

function easeInOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
