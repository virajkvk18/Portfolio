// The opening gesture: a sheet of circuit-frosted glass covers the scene.
// Drawing on it melts a trail. Draw a V and the whole sheet opens.
import * as THREE from "three";
import { audio } from "./audio.js";

const FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uMask;
uniform vec2 uRes;
uniform float uTime;
uniform vec3 uOpen; // xy = centre (aspect space), z = radius
varying vec2 vUv;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p){
  float a = 0.5, v = 0.0;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 11.7; a *= 0.5; }
  return v;
}
void main(){
  vec2 uv = vUv;
  vec2 p = uv * vec2(uRes.x / uRes.y, 1.0);
  float m = texture2D(uMask, uv).r;
  float n = fbm(p * 3.0 + uTime * 0.03);
  float d = distance(p, uOpen.xy) + (n - 0.5) * 0.3;
  float reveal = 1.0 - smoothstep(uOpen.z - 0.3, uOpen.z, d);
  float open = clamp(max(m, reveal), 0.0, 1.0);

  // frost: soft clouds plus fine crystals
  float f = fbm(p * 6.0 + n * 2.0);
  float crystals = pow(fbm(p * 24.0 + f * 3.0), 2.2);

  // circuit traces that pulse like something is thinking behind the glass
  vec2 g = p * 15.0;
  vec2 id = floor(g), fr = fract(g);
  float h = hash(id);
  float on = step(0.52, hash(id + 7.3));
  float lineH = smoothstep(0.035, 0.0, abs(fr.y - 0.5));
  float lineV = smoothstep(0.035, 0.0, abs(fr.x - 0.5));
  float trace = (h > 0.5 ? lineH : lineV) * on;
  float node = smoothstep(0.13, 0.07, length(fr - 0.5)) * step(0.88, hash(id + 3.1));
  float pulse = 0.5 + 0.5 * sin(uTime * 1.6 + h * 40.0 + p.x * 3.0 - p.y * 2.0);

  vec3 col = mix(vec3(0.028, 0.032, 0.06), vec3(0.09, 0.115, 0.24), f);
  col += crystals * vec3(0.3, 0.36, 0.62) * 0.7;
  col += (trace * 0.4 + node) * vec3(0.33, 0.41, 1.0) * (0.25 + 0.75 * pulse);
  col *= 1.0 - 0.55 * length(uv - 0.5);

  // the melting edge glows
  float rim = smoothstep(0.02, 0.45, open) * (1.0 - smoothstep(0.45, 0.95, open));
  col += rim * vec3(0.78, 1.0, 0.29) * 1.3;

  float alpha = (1.0 - smoothstep(0.3, 0.9, open)) * 0.94 + rim * 0.25;
  gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
}`;

export function createGate({ renderer, el, onEnter, reduced }) {
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const maskCanvas = document.createElement("canvas");
  maskCanvas.width = 512;
  maskCanvas.height = 288;
  const mctx = maskCanvas.getContext("2d");
  mctx.fillStyle = "#000";
  mctx.fillRect(0, 0, 512, 288);
  const maskTex = new THREE.CanvasTexture(maskCanvas);
  maskTex.minFilter = maskTex.magFilter = THREE.LinearFilter;

  const uniforms = {
    uMask: { value: maskTex },
    uRes: { value: new THREE.Vector2(1, 1) },
    uTime: { value: 0 },
    uOpen: { value: new THREE.Vector3(0.5, 0.5, 0) },
  };
  const quad = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: FRAG,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    })
  );
  quad.frustumCulled = false;
  scene.add(quad);

  let active = true;
  let entered = false;
  let armed = false; // becomes true once the boot counter finishes
  let pts = [];
  let drawing = false;
  let lastT = 0;

  function paint(x, y, r) {
    const cx = (x / innerWidth) * 512;
    const cy = (y / innerHeight) * 288;
    const rr = (r / innerHeight) * 288;
    const g = mctx.createRadialGradient(cx, cy, 0, cx, cy, rr);
    g.addColorStop(0, "rgba(255,255,255,0.9)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    mctx.fillStyle = g;
    mctx.beginPath();
    mctx.arc(cx, cy, rr, 0, Math.PI * 2);
    mctx.fill();
    maskTex.needsUpdate = true;
  }

  // A stroke counts when it reads as a "V": down one arm to a low point,
  // then back up the other, both arms fairly straight and leaning apart.
  function findLoop() {
    const n = pts.length;
    if (n < 9) return null;
    const minDim = Math.min(innerWidth, innerHeight);
    let v = 0;
    for (let i = 1; i < n; i++) if (pts[i].y > pts[v].y) v = i;
    if (v < 3 || v > n - 4) return null;
    const A = pts[0], V = pts[v], B = pts[n - 1];
    const h1 = V.y - A.y, h2 = V.y - B.y;
    if (h1 < minDim * 0.13 || h2 < h1 * 0.72) return null;
    const dx1 = V.x - A.x, dx2 = B.x - V.x;
    if (dx1 * dx2 <= 0) return null; // must keep travelling the same way across
    if (Math.abs(dx1) < h1 * 0.12 || Math.abs(dx2) < h2 * 0.12 || Math.abs(dx1) > h1 * 1.7 || Math.abs(dx2) > h2 * 1.7) return null;
    const run = (from, to) => { let d = 0; for (let i = from; i < to; i++) d += Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y); return d; };
    if (run(0, v) > Math.hypot(dx1, h1) * 1.32 || run(v, n - 1) > Math.hypot(dx2, h2) * 1.32) return null;
    return { x: (A.x + B.x + V.x * 2) / 4, y: (A.y + B.y + V.y * 2) / 4 };
  }

  function enter(x, y) {
    if (entered) return;
    entered = true;
    drawing = false;
    document.body.classList.remove("is-drawing");
    audio.drawEnd();
    audio.success();
    const aspect = innerWidth / innerHeight;
    uniforms.uOpen.value.set((x / innerWidth) * aspect, 1 - y / innerHeight, 0);
    const done = () => { active = false; };
    if (reduced) { uniforms.uOpen.value.z = 4; done(); }
    else window.gsap.to(uniforms.uOpen.value, { z: 2.6 * Math.max(1, aspect), duration: 1.9, ease: "power2.inOut", onComplete: done });
    onEnter();
  }

  function addPoint(e) {
    const p = { x: e.clientX, y: e.clientY };
    const last = pts[pts.length - 1];
    if (last && Math.hypot(p.x - last.x, p.y - last.y) < 7) return;
    pts.push(p);
    paint(p.x, p.y, Math.max(46, innerHeight * 0.075));
  }

  el.addEventListener("pointerdown", (e) => {
    if (!armed || entered || e.target.closest("button")) return;
    audio.enable();
    document.getElementById("sound")?.setAttribute("aria-pressed", "true");
    const s = document.getElementById("sound");
    if (s) s.textContent = "Sound on";
    drawing = true;
    pts = [];
    el.setPointerCapture(e.pointerId);
    document.body.classList.add("is-drawing");
    audio.drawStart();
    addPoint(e);
    lastT = performance.now();
  });
  el.addEventListener("pointermove", (e) => {
    if (!drawing) return;
    const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of events.length ? events : [e]) addPoint(ev);
    const now = performance.now();
    const speed = Math.hypot(e.movementX, e.movementY) / Math.max(1, now - lastT);
    lastT = now;
    audio.drawMove(speed * 0.5);
    const loop = findLoop();
    if (loop) enter(loop.x, loop.y);
  });
  const stop = () => {
    if (!drawing) return;
    drawing = false;
    document.body.classList.remove("is-drawing");
    audio.drawEnd();
    if (!entered) audio.fail();
  };
  el.addEventListener("pointerup", stop);
  el.addEventListener("pointercancel", stop);

  return {
    get active() { return active; },
    get entered() { return entered; },
    arm() { armed = true; },
    /** Open instantly, with no animation (deep links, previews). */
    skip() { entered = true; active = false; },
    enterCentre() { enter(innerWidth / 2, innerHeight / 2); },
    update(time) {
      uniforms.uTime.value = time;
      uniforms.uRes.value.set(innerWidth, innerHeight);
      // failed strokes slowly freeze over again
      if (!entered && !drawing) {
        mctx.fillStyle = "rgba(0,0,0,0.035)";
        mctx.fillRect(0, 0, 512, 288);
        maskTex.needsUpdate = true;
      }
    },
    render() {
      const auto = renderer.autoClear;
      renderer.autoClear = false;
      renderer.setRenderTarget(null);
      renderer.render(scene, cam);
      renderer.autoClear = auto;
    },
  };
}
