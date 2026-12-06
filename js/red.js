// The red stage: rules etched on rising shards of glass, then the old
// headlines catching fire.
import * as THREE from "three";
import { PRINCIPLES, HEADLINES } from "./content.js";

const rand = (a, b) => a + Math.random() * (b - a);

function shardShape(n, rx, ry) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rand(-0.22, 0.22);
    const k = rand(0.78, 1.0);
    pts.push([Math.cos(a) * rx * k, Math.sin(a) * ry * k]);
  }
  return pts;
}

/** One shard: frosted glass polygon with lit edges, optionally carrying a rule. */
function shardTexture(card) {
  const W = 1024, H = 660;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const x = c.getContext("2d");
  const pts = shardShape(card ? 6 : 5, W * 0.49, H * 0.48).map(([px, py]) => [W / 2 + px, H / 2 + py]);
  const path = () => { x.beginPath(); pts.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py))); x.closePath(); };
  path();
  const g = x.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, "rgba(255,236,226,0.30)");
  g.addColorStop(0.5, "rgba(255,200,190,0.10)");
  g.addColorStop(1, "rgba(255,240,232,0.24)");
  x.fillStyle = g;
  x.fill();
  x.save();
  path(); x.clip();
  // streaks of reflected light inside the glass
  for (let i = 0; i < 5; i++) {
    x.fillStyle = `rgba(255,255,255,${rand(0.03, 0.09)})`;
    const sx = rand(0, W);
    x.beginPath(); x.moveTo(sx, 0); x.lineTo(sx + rand(40, 160), 0); x.lineTo(sx - 240 + rand(40, 160), H); x.lineTo(sx - 240, H); x.fill();
  }
  x.restore();
  path();
  x.lineJoin = "round";
  x.strokeStyle = "rgba(255,246,238,0.95)"; x.lineWidth = 3; x.stroke();
  x.strokeStyle = "rgba(255,246,238,0.22)"; x.lineWidth = 14; x.stroke();
  if (card) {
    const [num, title, body] = card;
    x.textAlign = "center"; x.textBaseline = "middle";
    x.shadowColor = "rgba(90,8,0,0.55)"; x.shadowBlur = 18;
    x.fillStyle = "#fff5ee";
    x.font = 'italic 500 58px "Playfair Display"';
    x.fillText(num, W / 2, H * 0.27);
    let size = 104;
    x.font = `900 ${size}px "Inter Tight"`;
    while (x.measureText(title).width > W * 0.66 && size > 40) { size -= 4; x.font = `900 ${size}px "Inter Tight"`; }
    x.fillText(title, W / 2, H * 0.45);
    x.font = '500 34px "Inter Tight"';
    const words = body.split(" ");
    const lines = [""];
    for (const w of words) {
      const next = lines[lines.length - 1] ? lines[lines.length - 1] + " " + w : w;
      if (x.measureText(next).width > W * 0.56) lines.push(w); else lines[lines.length - 1] = next;
    }
    lines.forEach((ln, i) => x.fillText(ln, W / 2, H * 0.62 + i * 46));
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function createShards(mobile) {
  const group = new THREE.Group();
  const shards = [];
  const add = (card, i, n) => {
    const mat = new THREE.MeshBasicMaterial({ map: shardTexture(card), transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0 });
    const w = card ? (mobile ? 2.5 : 3.3) : rand(1.0, 2.2);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.645), mat);
    const side = i % 2 ? 1 : -1;
    m.userData = card
      ? { card: true, x: side * (mobile ? 0.75 : rand(2.5, 3.5)), z: rand(0.6, 2.2), start: 0.04 + (i / n) * 0.62, tilt: side * -0.3, spin: rand(-0.12, 0.12) }
      : { card: false, x: rand(-7.5, 7.5), z: rand(-6, -1.5), start: rand(0, 0.8), tilt: rand(-0.6, 0.6), spin: rand(-0.5, 0.5) };
    m.renderOrder = card ? 6 : 2;
    group.add(m);
    shards.push(m);
  };
  for (let i = 0; i < (mobile ? 6 : 10); i++) add(null, i, 10);
  PRINCIPLES.forEach((p, i) => add(p, i, PRINCIPLES.length));
  return {
    group,
    /** k: 0..1 through the rising-shards beat */
    update(k, time, px, py) {
      group.visible = k > 0 && k < 1;
      if (!group.visible) return;
      for (const m of shards) {
        const u = m.userData;
        const life = (k - u.start) / (u.card ? 0.34 : 0.3); // 0..1 while this shard crosses the frame
        const on = life > 0 && life < 1;
        m.visible = on;
        if (!on) continue;
        const y = -5.6 + life * 11.2;
        const depth = u.card ? 1 : 0.4;
        m.position.set(u.x + px * 0.35 * (u.z + 7) * 0.12, y + py * 0.2, u.z);
        m.rotation.set(Math.sin(time * 0.4 + u.start * 40) * 0.1, u.tilt + Math.sin(time * 0.3 + u.start * 20) * 0.08, u.spin + (life - 0.5) * 0.12);
        m.material.opacity = Math.min(1, Math.min(life, 1 - life) * 6) * depth;
      }
    },
  };
}

// ------------------------------------------------------------------ burning pages
function pageTexture(headline, i) {
  const W = 512, H = 720;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const x = c.getContext("2d");
  x.fillStyle = "#efe9da"; x.fillRect(0, 0, W, H);
  x.fillStyle = "#111";
  x.textAlign = "center";
  x.font = 'italic 700 40px "Playfair Display"';
  x.fillText("The Daily Panic", W / 2, 62);
  x.fillRect(32, 84, W - 64, 3); x.fillRect(32, 92, W - 64, 1);
  x.font = '500 13px "JetBrains Mono"';
  x.fillText(`LATE EDITION  ·  NO. ${404 + i}  ·  PRICE: YOUR PEACE OF MIND`, W / 2, 116);
  x.textAlign = "left";
  x.font = '900 54px "Inter Tight"';
  const words = headline.toUpperCase().split(" ");
  const lines = [""];
  for (const w of words) {
    const next = lines[lines.length - 1] ? lines[lines.length - 1] + " " + w : w;
    if (x.measureText(next).width > W - 72) lines.push(w); else lines[lines.length - 1] = next;
  }
  lines.slice(0, 5).forEach((ln, k) => x.fillText(ln, 36, 190 + k * 56));
  let y = 190 + Math.min(5, lines.length) * 56;
  x.fillStyle = "rgba(17,17,17,0.5)";
  for (let col = 0; col < 2; col++) for (let r = 0; y + r * 15 < H - 40; r++) {
    x.fillRect(36 + col * 228, y + r * 15, r % 7 === 6 ? 120 : 196 + Math.random() * 14, 5);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function createBurnPages(mobile) {
  const group = new THREE.Group();
  const LAYOUT = [[0, 0.1, 2.4, 0.04, 1.25], [-2.5, 0.9, 0.6, -0.2, 1], [2.6, -0.5, 0.2, 0.16, 1.05], [-1.3, -1.5, 1.2, 0.3, 0.8], [1.5, 1.6, -0.6, -0.28, 0.95], [-3.7, -0.9, -1.4, 0.12, 1.1], [3.9, 1.1, -1.8, -0.1, 1.15]];
  const pages = LAYOUT.slice(0, mobile ? 5 : 7).map(([px, py, pz, rz, sc], i) => {
    const uniforms = { map: { value: pageTexture(HEADLINES[i % HEADLINES.length], i) }, uBurn: { value: 0 }, uSeed: { value: Math.random() * 10 }, uShow: { value: 0 } };
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.1, 12, 16), new THREE.ShaderMaterial({
      uniforms, transparent: true, side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        uniform float uBurn, uSeed; varying vec2 vUv;
        void main(){ vUv = uv; vec3 p = position;
          p.z += sin(p.y * 2.4 + uSeed) * 0.06 + sin(p.x * 3.0 + uSeed * 2.0) * 0.04 + uBurn * (uv.y - 0.2) * 0.25; // paper curls as it burns
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D map; uniform float uBurn, uSeed, uShow; varying vec2 vUv;
        float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1,0)), f.x), mix(h(i + vec2(0,1)), h(i + vec2(1,1)), f.x), f.y); }
        float fbm(vec2 p){ float a = 0.5, v = 0.0; for (int i = 0; i < 4; i++) { v += a * n(p); p = p * 2.1 + 5.3; a *= 0.5; } return v; }
        void main(){
          // fire eats inward from the bottom edge and the sides
          float edge = min(min(vUv.x, 1.0 - vUv.x) * 1.6, vUv.y * 0.9 + 0.08);
          float field = edge * 0.55 + fbm(vUv * 3.6 + uSeed) * 0.75;
          float front = uBurn * 1.5 - 0.12;
          float d = field - front;
          if (d < 0.0) discard;
          vec3 col = texture2D(map, vUv).rgb;
          col = mix(col, vec3(0.05, 0.02, 0.015), smoothstep(0.16, 0.035, d));            // char
          col += vec3(3.2, 1.05, 0.16) * smoothstep(0.05, 0.0, d) * step(0.001, uBurn);    // ember rim
          col += vec3(1.6, 0.35, 0.05) * smoothstep(0.14, 0.03, d) * 0.35 * step(0.001, uBurn);
          gl_FragColor = vec4(col, uShow);
        }`,
    }));
    m.position.set(px, py, pz);
    m.rotation.z = rz;
    m.scale.setScalar(sc);
    m.userData = { uniforms, base: m.position.clone(), rz, start: 0.12 + i * 0.1 };
    group.add(m);
    return m;
  });

  // sparks that lift off the burning edges
  const N = mobile ? 90 : 220;
  const seeds = new Float32Array(N * 4);
  for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
  const eg = new THREE.BufferGeometry();
  eg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  eg.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 4));
  const eu = { uTime: { value: 0 }, uAmount: { value: 0 }, uPx: { value: 600 } };
  const embers = new THREE.Points(eg, new THREE.ShaderMaterial({
    uniforms: eu, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec4 aSeed; uniform float uTime, uAmount, uPx; varying float vA;
      void main(){
        float life = fract(aSeed.x + uTime * (0.12 + aSeed.y * 0.16));
        vec3 p = vec3((aSeed.z - 0.5) * 10.0 + sin(life * 7.0 + aSeed.w * 6.28) * 0.5, -2.6 + life * 6.4, (aSeed.w - 0.5) * 5.0);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vA = uAmount * smoothstep(0.0, 0.1, life) * (1.0 - life) * step(aSeed.y, uAmount + 0.2);
        gl_PointSize = uPx * (0.02 + aSeed.y * 0.04) / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: "varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(3.0, 1.1, 0.25) * smoothstep(0.5, 0.0, d), vA); }",
  }));
  embers.frustumCulled = false;
  group.add(embers);

  return {
    group,
    /** k: 0..1 through the burning beat. Returns how fiercely things burn (0..1) for sound. */
    update(k, time, px) {
      group.visible = k > 0 && k < 1;
      if (!group.visible) return 0;
      let heat = 0;
      pages.forEach((m, i) => {
        const u = m.userData;
        const burn = THREE.MathUtils.clamp((k - u.start) / 0.42, 0, 1);
        u.uniforms.uBurn.value = burn;
        u.uniforms.uShow.value = THREE.MathUtils.smoothstep(k, i * 0.012, 0.08 + i * 0.012);
        m.position.set(u.base.x + px * 0.2 * (u.base.z + 3), u.base.y + Math.sin(time * 0.6 + i) * 0.1 - (1 - u.uniforms.uShow.value) * 1.5, u.base.z);
        m.rotation.set(Math.sin(time * 0.5 + i * 2) * 0.12, Math.sin(time * 0.35 + i) * 0.22, u.rz + Math.sin(time * 0.4 + i) * 0.04);
        heat = Math.max(heat, 4 * burn * (1 - burn));
      });
      eu.uTime.value = time;
      eu.uAmount.value = heat;
      eu.uPx.value = innerHeight;
      return heat;
    },
  };
}
