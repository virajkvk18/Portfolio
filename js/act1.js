// Pieces of the first act: the painted sky behind every scene, the calm world
// that is half meadow and half wireframe, the tool coins that orbit the hand,
// the petals and pixels that drift between the two sides, and the pane of
// glass that the whole picture shatters into.
import * as THREE from "three";
import { TOOLS } from "./content.js";

const GLSL_NOISE = /* glsl */ `
float hash21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1,0)), f.x), mix(hash21(i + vec2(0,1)), hash21(i + vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = 0.5, v = 0.0; for (int i = 0; i < 5; i++) { v += a * vnoise(p); p = p * 2.02 + 17.3; a *= 0.5; } return v; }`;

// same noise on the CPU, for terrain heights
const fract = (x) => x - Math.floor(x);
const hash = (x, y) => { let a = fract(x * 123.34), b = fract(y * 456.21); const d = a * (a + 45.32) + b * (b + 45.32); a += d; b += d; return fract(a * b); };
const vnoise = (x, y) => {
  const ix = Math.floor(x), iy = Math.floor(y);
  let fx = x - ix, fy = y - iy;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
};
const fbm = (x, y) => { let a = 0.5, v = 0; for (let i = 0; i < 4; i++) { v += a * vnoise(x, y); x = x * 2.02 + 17.3; y = y * 2.02 + 17.3; a *= 0.5; } return v; };
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ------------------------------------------------------------------ backdrop
/** A full-screen painted sky: gradient, soft clouds, a glow and light shafts. */
export function createBackdrop() {
  const uniforms = {
    uTop: { value: new THREE.Color(0x0b0c12) }, uBot: { value: new THREE.Color(0x0b0c12) },
    uGlow: { value: new THREE.Color(0x000000) }, uGlowPos: { value: new THREE.Vector2(0.5, 0.5) }, uGlowSize: { value: 0.6 },
    uCloud: { value: new THREE.Color(0xffffff) }, uClouds: { value: 0 }, uShift: { value: new THREE.Vector2() },
    uShaft: { value: new THREE.Color(0xffffff) }, uShafts: { value: 0 },
    uVig: { value: 0.3 }, uTime: { value: 0 }, uAspect: { value: 1 },
  };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: /* glsl */ `
      uniform vec3 uTop, uBot, uGlow, uCloud, uShaft; uniform vec2 uGlowPos, uShift;
      uniform float uGlowSize, uClouds, uShafts, uVig, uTime, uAspect; varying vec2 vUv;
      ${GLSL_NOISE}
      void main(){
        vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
        float n = fbm(p * 1.4 + uTime * 0.01);
        vec3 col = mix(uBot, uTop, smoothstep(0.0, 1.0, vUv.y + (n - 0.5) * 0.18));
        if (uClouds > 0.001) {
          float c = fbm(p * vec2(1.3, 2.9) + uShift + vec2(uTime * 0.012, 0.0));
          float c2 = fbm(p * vec2(2.6, 5.0) - uShift * 1.7 + vec2(uTime * 0.02, 3.0));
          float m = smoothstep(0.42, 0.78, c * 0.7 + c2 * 0.3) * smoothstep(0.18, 0.7, vUv.y + c2 * 0.2);
          col = mix(col, uCloud * (0.86 + 0.14 * c2), m * uClouds);
        }
        vec2 g = p - (uGlowPos - 0.5) * vec2(uAspect, 1.0);
        col += uGlow * exp(-dot(g, g) / (uGlowSize * uGlowSize) * 2.0);
        if (uShafts > 0.001) {
          float sx = p.x * 2.6;
          float sh = pow(fbm(vec2(sx * 2.0, uTime * 0.04)) * 1.25, 3.0) + pow(vnoise(vec2(sx * 8.0 + 3.0, uTime * 0.07)), 7.0) * 0.7;
          col += uShaft * sh * uShafts * (0.25 + 0.75 * vUv.y);
        }
        col *= 1.0 - uVig * dot(p, p);
        gl_FragColor = vec4(col, 1.0);
      }`,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = -1000;
  return { mesh, uniforms };
}

// ------------------------------------------------------------------ calm world
function column(h, wire) {
  const g = new THREE.Group();
  const shaft = new THREE.CylinderGeometry(0.4, 0.48, h, wire ? 20 : 48, wire ? 10 : 1);
  if (!wire) {
    const p = shaft.getAttribute("position");
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const k = 1 + 0.035 * Math.cos(Math.atan2(z, x) * 20);
      p.setX(i, x * k); p.setZ(i, z * k);
    }
    shaft.computeVertexNormals();
  }
  const parts = [
    [shaft, 0, h / 2, 0],
    [new THREE.CylinderGeometry(0.6, 0.66, 0.3, wire ? 16 : 40), 0, 0.15, 0],
    [new THREE.CylinderGeometry(0.62, 0.44, 0.32, wire ? 16 : 40), 0, h + 0.16, 0],
    [new THREE.BoxGeometry(1.36, 0.2, 1.36), 0, h + 0.42, 0],
  ];
  const mat = wire
    ? new THREE.MeshBasicMaterial({ color: new THREE.Color(0x5368ff).multiplyScalar(1.5), wireframe: true, transparent: true, toneMapped: false })
    : new THREE.MeshStandardMaterial({ color: 0xb9b1a0, roughness: 0.95, transparent: true });
  for (const [geo, x, y, z] of parts) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    g.add(m);
  }
  g.userData.mat = mat;
  return g;
}

/** The calm before the shatter: a lake between a meadow and its wireframe twin. */
export function createCalmWorld({ mobile }) {
  const group = new THREE.Group();
  group.position.y = -2.7;
  const shared = {
    uReveal: { value: 0 }, uTime: { value: 0 }, uSeam: { value: 0.4 },
    uFog: { value: new THREE.Color(0xe9ecf6) }, uCam: { value: new THREE.Vector3() },
    uSkyTop: { value: new THREE.Color(0xaec0f2) }, uSkyBot: { value: new THREE.Color(0xf3efe4) },
  };
  const height = (x, z) => {
    const bowl = sstep(4.5, 13, Math.hypot(x * 0.8, z + 4));
    const far = sstep(-12, -34, z);
    return bowl * (0.45 + fbm(x * 0.11, z * 0.11) * 1.9) + far * (1.2 + fbm(x * 0.06 + 9, z * 0.06) * 4.4) - 0.3 * (1 - bowl);
  };

  const tg = new THREE.PlaneGeometry(84, 58, mobile ? 80 : 150, mobile ? 56 : 104);
  tg.rotateX(-Math.PI / 2);
  tg.translate(0, 0, -15);
  const tp = tg.getAttribute("position");
  for (let i = 0; i < tp.count; i++) tp.setY(i, height(tp.getX(i), tp.getZ(i)));
  const SIDE = /* glsl */ `
    float sideOf(vec3 w){ return smoothstep(-0.9, 0.9, w.x - uSeam + (vnoise(w.xz * 0.33) - 0.5) * 2.6); }
    float gridLine(vec2 q){ vec2 g = abs(fract(q - 0.5) - 0.5) / fwidth(q); return 1.0 - min(min(g.x, g.y), 1.0); }`;
  const terrain = new THREE.Mesh(tg, new THREE.ShaderMaterial({
    uniforms: shared, transparent: true,
    vertexShader: "varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: /* glsl */ `
      uniform float uReveal, uTime, uSeam; uniform vec3 uFog, uCam; varying vec3 vW;
      ${GLSL_NOISE}${SIDE}
      void main(){
        float h = vW.y + 2.7;
        float side = sideOf(vW);
        float n = fbm(vW.xz * 0.8);
        vec3 grass = mix(vec3(0.16, 0.3, 0.1), vec3(0.5, 0.58, 0.2), n);
        grass = mix(grass, vec3(0.42, 0.5, 0.46), smoothstep(1.6, 5.5, h) * 0.75);
        grass *= 0.72 + 0.28 * smoothstep(-0.2, 0.9, h);
        float line = gridLine(vW.xz * 0.8);
        vec3 digi = mix(vec3(0.5, 0.58, 0.92), vec3(0.08, 0.12, 0.7), line);
        digi = mix(digi, vec3(0.3, 0.38, 0.8), smoothstep(1.6, 5.5, h) * 0.5);
        digi += vec3(0.78, 1.0, 0.29) * step(0.975, hash21(floor(vW.xz * 0.8 - 0.5))) * (0.5 + 0.5 * sin(uTime * 2.0 + vW.x));
        vec3 col = mix(grass, digi, side);
        col += vec3(0.78, 1.0, 0.29) * (1.0 - abs(side * 2.0 - 1.0)) * 0.3;
        col = mix(col, uFog, smoothstep(14.0, 62.0, length(vW - uCam)) * 0.92);
        gl_FragColor = vec4(col, uReveal);
      }`,
  }));
  const water = new THREE.Mesh(new THREE.PlaneGeometry(40, 30).rotateX(-Math.PI / 2).translate(0, 0.02, -4), new THREE.ShaderMaterial({
    uniforms: shared, transparent: true,
    vertexShader: "varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: /* glsl */ `
      uniform float uReveal, uTime, uSeam; uniform vec3 uFog, uCam, uSkyTop, uSkyBot; varying vec3 vW;
      ${GLSL_NOISE}${SIDE}
      void main(){
        vec3 V = normalize(uCam - vW);
        float fres = pow(1.0 - max(V.y, 0.0), 2.5);
        float r = fbm(vW.xz * vec2(0.45, 2.4) + vec2(uTime * 0.04, uTime * 0.1));
        vec3 col = mix(uSkyTop * 0.5, uSkyBot * 0.9, fres) + smoothstep(0.6, 0.78, r) * 0.12;
        float side = sideOf(vW);
        col = mix(col, col * vec3(0.8, 0.86, 1.08) + vec3(0.2, 0.28, 0.95) * gridLine(vW.xz * 0.8 + r * 0.25) * 0.5, side);
        col = mix(col, uFog, smoothstep(14.0, 60.0, length(vW - uCam)) * 0.9);
        gl_FragColor = vec4(col, uReveal);
      }`,
  }));
  group.add(terrain, water);

  const colA = column(6.4, false);
  colA.position.set(-4.6, 0.5, -7.6);
  colA.rotation.z = 0.03;
  const colB = column(5.2, true);
  colB.position.set(5.0, 0.7, -9.2);
  group.add(colA, colB);

  // flowers on the living side, pixels on the rendered one
  const N = mobile ? 700 : 1800;
  const fp = [], fs = [];
  for (let tries = 0; fp.length < N * 3 && tries < N * 8; tries++) {
    const x = (Math.random() - 0.5) * 52, z = -30 + Math.random() * 36;
    const h = height(x, z);
    if (h < 0.12 || h > 3.2) continue;
    fp.push(x, h + 0.06 + Math.random() * 0.22, z);
    fs.push(Math.random(), Math.random(), Math.random());
  }
  const fg = new THREE.BufferGeometry();
  fg.setAttribute("position", new THREE.Float32BufferAttribute(fp, 3));
  fg.setAttribute("aSeed", new THREE.Float32BufferAttribute(fs, 3));
  const flowerU = { ...shared, uPx: { value: 600 } };
  const flowers = new THREE.Points(fg, new THREE.ShaderMaterial({
    uniforms: flowerU, transparent: true, depthWrite: false,
    vertexShader: /* glsl */ `
      attribute vec3 aSeed; uniform float uPx, uTime, uSeam; varying vec3 vSeed; varying float vSide; varying float vFog;
      ${GLSL_NOISE}
      void main(){
        vec4 w = modelMatrix * vec4(position, 1.0);
        vSide = smoothstep(-0.9, 0.9, w.x - uSeam + (vnoise(w.xz * 0.33) - 0.5) * 2.6);
        w.x += sin(uTime * 1.2 + aSeed.x * 30.0) * 0.04 * (1.0 - vSide);
        w.y += vSide * (0.25 + 0.2 * sin(uTime * 1.5 + aSeed.y * 40.0));
        vec4 mv = viewMatrix * w;
        vSeed = aSeed; vFog = smoothstep(14.0, 55.0, -mv.z);
        gl_PointSize = uPx * (0.1 + aSeed.z * 0.12) / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uReveal; uniform vec3 uFog; varying vec3 vSeed; varying float vSide; varying float vFog;
      void main(){
        vec2 c = gl_PointCoord - 0.5;
        float round = smoothstep(0.5, 0.36, length(c));
        float a = mix(round, 1.0, step(0.5, vSide));
        vec3 petal = vSeed.x < 0.3 ? vec3(1.0, 0.36, 0.25) : vSeed.x < 0.55 ? vec3(1.0, 0.62, 0.7) : vSeed.x < 0.8 ? vec3(0.98, 0.96, 0.9) : vec3(0.7, 0.62, 1.0);
        petal *= 0.72 + 0.28 * smoothstep(0.05, 0.3, length(c));
        vec3 pixel = vSeed.y < 0.8 ? vec3(0.22, 0.3, 1.0) : vec3(0.78, 1.0, 0.29);
        vec3 col = mix(mix(petal, pixel, step(0.5, vSide)), uFog, vFog);
        gl_FragColor = vec4(col, a * uReveal * (1.0 - vFog * 0.7));
      }`,
  }));
  group.add(flowers);

  // slanting sunlight from the living side
  const rayMat = new THREE.ShaderMaterial({
    uniforms: shared, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform float uReveal, uTime; varying vec2 vUv; void main(){ float a = smoothstep(0.0, 0.35, vUv.x) * smoothstep(1.0, 0.65, vUv.x) * smoothstep(0.0, 0.5, vUv.y); gl_FragColor = vec4(vec3(1.0, 0.95, 0.82), a * 0.1 * uReveal * (0.8 + 0.2 * sin(uTime * 0.6 + vUv.x * 9.0))); }",
  });
  for (let i = 0; i < 3; i++) {
    const ray = new THREE.Mesh(new THREE.PlaneGeometry(2.4 + i, 22), rayMat);
    ray.position.set(-7 + i * 2.6, 8, -5 - i * 2);
    ray.rotation.z = -0.5;
    group.add(ray);
  }

  return {
    group, uniforms: shared,
    set(reveal, time, camera, px) {
      group.visible = reveal > 0.002;
      if (!group.visible) return;
      shared.uReveal.value = reveal;
      shared.uTime.value = time;
      shared.uCam.value.copy(camera.position);
      flowerU.uPx.value = px;
      colA.userData.mat.opacity = reveal;
      colB.userData.mat.opacity = reveal * 0.85;
    },
  };
}

// ------------------------------------------------------------------ tool coins
function coinTexture([label, sub, tint]) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d");
  x.fillStyle = "#fbf9f3";
  x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill();
  x.strokeStyle = tint; x.lineWidth = 9;
  x.beginPath(); x.arc(128, 128, 108, 0, 7); x.stroke();
  x.fillStyle = "#111";
  x.textAlign = "center"; x.textBaseline = "middle";
  let size = 50;
  x.font = `900 ${size}px "Inter Tight"`;
  while (x.measureText(label).width > 176 && size > 20) { size -= 2; x.font = `900 ${size}px "Inter Tight"`; }
  x.fillText(label, 128, 120);
  x.font = '500 15px "JetBrains Mono"';
  x.fillStyle = tint;
  x.fillText(sub.toUpperCase(), 128, 162, 170);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
/** The tools I work with, as coins circling the hand. */
export function createCoins() {
  const group = new THREE.Group();
  const edge = new THREE.MeshStandardMaterial({ color: 0xf3efe4, roughness: 0.35, metalness: 0.2, transparent: true });
  const geo = new THREE.CylinderGeometry(0.3, 0.3, 0.04, 56);
  const coins = TOOLS.map((tool, i) => {
    const face = new THREE.MeshBasicMaterial({ map: coinTexture(tool), transparent: true });
    const m = new THREE.Mesh(geo, [edge, face, face]);
    m.userData = { phase: (i / TOOLS.length) * Math.PI * 2, tilt: (i % 3 - 1) * 0.5, lift: ((i * 37) % 10) / 10 - 0.5, face };
    group.add(m);
    return m;
  });
  return {
    group,
    /** centre: world position to orbit; show: 0..1 overall; t: chapter progress */
    update(centre, time, t, show) {
      group.visible = show > 0.002;
      if (!group.visible) return;
      coins.forEach((m, i) => {
        const u = m.userData;
        const s = sstep(0.0, 0.08, show - i * 0.035) * Math.min(1, show * 2);
        const a = u.phase + time * 0.42 + t * 5.0;
        const r = 1.45 + Math.sin(time * 0.5 + i) * 0.14;
        m.position.set(centre.x + Math.cos(a) * r, centre.y + u.lift * 1.5 + Math.sin(a * 2 + i) * 0.16, centre.z + Math.sin(a) * r * 0.8 + 0.25);
        m.rotation.set(Math.PI / 2 + Math.sin(time * 0.9 + i * 1.3) * 0.45, Math.PI / 2 + u.tilt * 0.3, Math.sin(time * 0.7 + i) * 0.35);
        m.scale.setScalar(Math.max(0.001, s));
        u.face.opacity = s;
      });
      edge.opacity = Math.min(1, show * 2);
    },
  };
}

// ------------------------------------------------------------------ petals and pixels
export function createSwarm(count) {
  const base = new THREE.PlaneGeometry(1, 1, 1, 3);
  const g = new THREE.InstancedBufferGeometry();
  g.index = base.index;
  g.setAttribute("position", base.getAttribute("position"));
  g.setAttribute("uv", base.getAttribute("uv"));
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
  g.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seeds, 4));
  g.instanceCount = count;
  const uniforms = { uTime: { value: 0 }, uAmount: { value: 0 }, uCentre: { value: new THREE.Vector3() } };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec4 aSeed; uniform float uTime, uAmount; uniform vec3 uCentre;
      varying vec2 vUv; varying float vKind; varying float vShade; varying float vSeed; varying float vA;
      mat3 rot(vec3 a, float t){ float c = cos(t), s = sin(t), o = 1.0 - c;
        return mat3(o*a.x*a.x+c, o*a.x*a.y-a.z*s, o*a.z*a.x+a.y*s, o*a.x*a.y+a.z*s, o*a.y*a.y+c, o*a.y*a.z-a.x*s, o*a.z*a.x-a.y*s, o*a.y*a.z+a.x*s, o*a.z*a.z+c); }
      void main(){
        vUv = uv; vSeed = aSeed.x;
        vKind = step(0.5, aSeed.w);                       // 0 = petal from the human side, 1 = pixel from the machine side
        float dir = mix(1.0, -1.0, vKind);
        float life = fract(aSeed.x * 7.0 + uTime * (0.028 + aSeed.y * 0.03));
        vec3 c = vec3((life * 2.0 - 1.0) * 12.0 * dir,
                      (aSeed.y - 0.5) * 8.0 + sin(life * 9.0 + aSeed.z * 6.28) * 0.9 - life * 1.4 * (1.0 - vKind),
                      (aSeed.z - 0.5) * 8.0 + 1.0);
        vec3 p = position * (0.14 + aSeed.x * 0.2) * mix(1.0, 0.45, vKind);
        p.z += (1.0 - vKind) * (p.y * p.y) * 2.2;         // petals cup
        mat3 R = rot(normalize(aSeed.xyz - 0.5 + 0.01), uTime * (0.5 + aSeed.y * 1.6) * mix(1.0, 0.35, vKind) + aSeed.z * 30.0);
        p = R * p;
        vShade = 0.72 + 0.28 * abs((R * vec3(0.0, 0.0, 1.0)).z);
        vA = step(fract(aSeed.z * 13.7), uAmount) * smoothstep(0.0, 0.08, life) * smoothstep(1.0, 0.9, life);
        gl_Position = projectionMatrix * viewMatrix * vec4(uCentre + c + p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUv; varying float vKind; varying float vShade; varying float vSeed; varying float vA;
      void main(){
        vec2 q = vUv - 0.5;
        float petal = smoothstep(0.5, 0.44, length(q * vec2(1.0 + (q.y + 0.5) * 0.9, 1.0)));
        vec3 pc = mix(vec3(1.0, 0.33, 0.24), vec3(1.0, 0.62, 0.72), vUv.y + vSeed * 0.4 - 0.2) * vShade;
        vec3 xc = (vSeed < 0.75 ? vec3(0.2, 0.28, 1.0) : vec3(0.78, 1.0, 0.29)) * (0.85 + 0.6 * vShade);
        float a = mix(petal, 1.0, vKind) * vA;
        if (a < 0.02) discard;
        gl_FragColor = vec4(mix(pc, xc, vKind), a * mix(0.95, 0.8, vKind));
      }`,
  }));
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}

// ------------------------------------------------------------------ shatter pane
/** The last frame of a scene, broken into shards that fly past the camera. */
export function createShatterPane(camera) {
  const NX = 13, NY = 8;
  const P = [];
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
    const edge = i === 0 || j === 0 || i === NX || j === NY;
    P.push([(i + (edge ? 0 : (Math.random() - 0.5) * 0.8)) / NX, (j + (edge ? 0 : (Math.random() - 0.5) * 0.8)) / NY]);
  }
  const pos = [], uv = [], cen = [], rnd = [], bary = [];
  const tri = (a, b, c) => {
    const pts = [P[a], P[b], P[c]];
    const cx = (pts[0][0] + pts[1][0] + pts[2][0]) / 3, cy = (pts[0][1] + pts[1][1] + pts[2][1]) / 3;
    const r = [Math.random(), Math.random(), Math.random(), Math.random()];
    pts.forEach((p, k) => {
      pos.push(p[0] - 0.5, p[1] - 0.5, 0); uv.push(p[0], p[1]); cen.push(cx - 0.5, cy - 0.5, 0); rnd.push(...r);
      bary.push(k === 0 ? 1 : 0, k === 1 ? 1 : 0, k === 2 ? 1 : 0);
    });
  };
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1;
    if (Math.random() > 0.5) { tri(a, b, d); tri(a, d, c); } else { tri(a, b, c); tri(b, d, c); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("aCen", new THREE.Float32BufferAttribute(cen, 3));
  g.setAttribute("aRnd", new THREE.Float32BufferAttribute(rnd, 4));
  g.setAttribute("aBary", new THREE.Float32BufferAttribute(bary, 3));
  let tex = new THREE.FramebufferTexture(4, 4);
  const uniforms = { uMap: { value: tex }, uT: { value: 0 }, uOrigin: { value: new THREE.Vector2(0, 0) } };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec3 aCen; attribute vec4 aRnd; attribute vec3 aBary; uniform float uT; uniform vec2 uOrigin;
      varying vec2 vUv; varying vec3 vBary; varying float vLife; varying float vShade;
      mat3 rot(vec3 a, float t){ float c = cos(t), s = sin(t), o = 1.0 - c;
        return mat3(o*a.x*a.x+c, o*a.x*a.y-a.z*s, o*a.z*a.x+a.y*s, o*a.x*a.y+a.z*s, o*a.y*a.y+c, o*a.y*a.z-a.x*s, o*a.z*a.x-a.y*s, o*a.y*a.z+a.x*s, o*a.z*a.z+c); }
      void main(){
        vUv = uv; vBary = aBary;
        vec2 away = aCen.xy - uOrigin;
        float delay = length(away) * 0.42 + aRnd.y * 0.1;
        float t = clamp((uT * 1.7 - delay) / (1.0 - delay * 0.5), 0.0, 3.0);
        float e = 1.0 - pow(1.0 - min(t, 1.0), 3.0);
        mat3 R = rot(normalize(aRnd.xyz - 0.5 + 0.001), t * (1.2 + aRnd.w * 5.0));
        vec3 dir = normalize(vec3(away * 1.5 + (aRnd.xy - 0.5) * 0.5, 0.25 + aRnd.z * 0.5));
        vec3 p = aCen + R * (position - aCen) + dir * (e * (0.7 + aRnd.w * 1.2) + max(t - 1.0, 0.0) * 0.5);
        p.y -= t * t * 0.2;
        vLife = t; vShade = 0.55 + 0.45 * abs((R * vec3(0.0, 0.0, 1.0)).z);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap; varying vec2 vUv; varying vec3 vBary; varying float vLife; varying float vShade;
      void main(){
        vec3 c = pow(texture2D(uMap, vUv).rgb, vec3(2.2)); // the grab is display-encoded
        float edge = 1.0 - smoothstep(0.0, 0.03, min(min(vBary.x, vBary.y), vBary.z));
        float moved = smoothstep(0.0, 0.08, vLife);
        c = c * mix(1.0, vShade, moved) + edge * moved * 0.55;
        gl_FragColor = vec4(c, 1.0 - smoothstep(1.3, 2.3, vLife));
      }`,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 999;
  mesh.visible = false;
  camera.add(mesh);
  const size = new THREE.Vector2();
  return {
    mesh,
    /** Call right after the frame has been drawn to the screen. */
    capture(renderer) {
      renderer.getDrawingBufferSize(size);
      if (tex.image.width !== size.x || tex.image.height !== size.y) {
        tex.dispose();
        tex = new THREE.FramebufferTexture(size.x, size.y);
        uniforms.uMap.value = tex;
      }
      renderer.setRenderTarget(null);
      renderer.copyFramebufferToTexture(tex);
    },
    update(t) {
      mesh.visible = t > 0 && t < 1;
      if (!mesh.visible) return;
      uniforms.uT.value = t;
      const d = 0.6;
      const h = 2 * d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      mesh.position.set(0, 0, -d);
      mesh.scale.set(h * camera.aspect, h, h);
    },
  };
}
