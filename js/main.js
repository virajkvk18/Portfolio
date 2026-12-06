// Human × AI — boot, scroll timeline, gates and the render loop.
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { createWorld, clamp, smooth } from "./world.js";
import { createWorld2 } from "./world2.js";
import { createGate } from "./gate.js";
import { createUI } from "./ui.js";
import { loadHandModel } from "./hands.js";
import { audio } from "./audio.js";
import { PROJECTS, JOURNEY } from "./content.js";

const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);

const $ = (s) => document.querySelector(s);
const body = document.body;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const mobile = matchMedia("(max-width: 860px), (pointer: coarse) and (max-width: 1100px)").matches;
const params = new URLSearchParams(location.search);

// Story chapters. Lengths are in screen heights of scrolling.
const CH = [
  { id: "reach", len: 3.4 },
  { id: "red", len: 5.0 },
  { id: "tunnel", len: 1.6 },
  { id: "storm", len: 2.8 },
  { id: "projects", len: PROJECTS.length * 0.62 },
  { id: "design", len: 3.0 },
  { id: "journey", len: JOURNEY.length * 0.5 },
  { id: "anatomy", len: 2.4 },
  { id: "outro", len: 1.8 },
];
let total = 0;
for (const c of CH) { c.start = total; total += c.len; c.end = total; }
const chapter = (id) => CH.find((c) => c.id === id);

// Soft colour fades that hide the cut between two scenes.
const CUTS = [
  { at: chapter("tunnel").start, color: "#101a52", w: 0.08 },
  { at: chapter("storm").start, color: "#f3f1ea", w: 0.14 },
  { at: chapter("projects").start, color: "#05060a", w: 0.14 },
  { at: chapter("design").start, color: "#ded8c8", w: 0.16 },
  { at: chapter("journey").start, color: "#0a0d2a", w: 0.14 },
  { at: chapter("anatomy").start, color: "#05060a", w: 0.12 },
  { at: chapter("outro").start, color: "#05060a", w: 0.1 },
];
const BLOOM = { reach: 0.18, red: 0.45, tunnel: 0.95, storm: 0.85, projects: 0.42, design: 0, journey: 0.6, anatomy: 0.6, outro: 0.7 };

const state = {
  time: 0, dt: 0.016, ch: "reach", t: 0, u: 0,
  hold: 0, shatter: 0, plug: 0, flash: 0,
  pointer: { x: 0, y: 0 }, w: innerWidth, h: innerHeight,
};
const gates = {
  reach: { at: chapter("reach").end, done: false, label: "Tap<br>hold" },
  red: { at: chapter("red").end, done: false, label: "Hold to<br>plug in" },
};

function fail(message) {
  body.classList.remove("is-gated", "is-locked", "is-booting");
  $("#gate").remove();
  $("#track").style.height = "0";
  const p = document.createElement("p");
  p.className = "noscript";
  p.textContent = message;
  body.appendChild(p);
}

async function boot() {
  $("#track").style.height = total * 100 + "vh";

  // fonts first: several textures are drawn from them
  await Promise.all([
    Promise.race([
      Promise.all(['900 100px "Inter Tight"', '500 22px "JetBrains Mono"', 'italic 500 60px "Playfair Display"'].map((f) => document.fonts.load(f))),
      new Promise((r) => setTimeout(r, 2500)),
    ]),
    loadHandModel("/assets/models/hand.glb", mobile ? 1 : 2),
  ]);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: $("#gl"), antialias: false, powerPreference: "high-performance" });
  } catch (e) {
    fail("This portfolio needs WebGL, which your browser could not start. The contact details are below.");
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.25 : 1.5));
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 200);
  camera.position.set(0, 0, 10);

  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const target = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: mobile ? 2 : 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.6, 0.5, 1.0);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const world = createWorld({ renderer, scene, camera, mobile });
  const world2 = createWorld2({ scene, camera, world, mobile });

  const lockScroll = (on) => body.classList.toggle("is-locked", on);
  const track = $("#track");
  let unit = innerHeight; // pixels of scroll per screen height of story
  const measure = () => { unit = track.offsetHeight / total; };
  measure();
  const proxy = { y: 0 };
  let autoTween = null;
  function autoScroll(toU, duration, lock = true) {
    autoTween && autoTween.kill();
    proxy.y = scrollY;
    if (lock) lockScroll(true);
    autoTween = gsap.to(proxy, {
      y: toU * unit, duration: reduced ? 0 : duration, ease: "power2.inOut",
      onUpdate: () => scrollTo(0, proxy.y),
      onComplete: () => { if (lock) lockScroll(false); autoTween = null; },
    });
  }
  const ui = createUI({
    lockScroll,
    scrollToProject(i, instant) {
      const c = chapter("projects");
      const u = c.start + ((i + 0.5) / PROJECTS.length) * c.len;
      if (instant) scrollTo(0, u * unit);
      else autoScroll(u, 0.9, false);
    },
  });

  let started = false;
  world.events.thunder = (d) => { audio.thunder(d); state.flash = 0.3; };
  world2.events.project = (i, dir) => { ui.setProject(i, dir); if (started) audio.switchProject(dir); };
  world2.events.journey = (i) => { ui.setJourney(i); if (started) audio.step(); };
  ui.setProject(0);
  ui.setJourney(0);

  // ---------------------------------------------------------------- gate
  const gate = createGate({
    renderer, el: $("#gate"), reduced,
    onEnter() {
      started = true;
      setTimeout(() => { body.classList.remove("is-gated", "is-locked"); world2.preload(); }, reduced ? 0 : 900);
    },
  });
  $("#skip-gesture").addEventListener("click", () => gate.enterCentre());

  const count = { v: 0 };
  gsap.to(count, {
    v: 100, duration: reduced ? 0.2 : 1.9, ease: "power2.inOut",
    onUpdate: () => ($("#boot-count").textContent = String(Math.round(count.v)).padStart(2, "0")),
    onComplete: () => { body.classList.remove("is-booting"); body.classList.add("is-ready"); gate.arm(); },
  });

  function skipAll() {
    gates.reach.done = gates.red.done = true;
    state.shatter = 1; state.plug = 1;
    gate.skip();
    started = true;
    body.classList.remove("is-gated", "is-locked", "is-booting");
    body.classList.add("is-ready");
  }
  document.querySelectorAll('a[href="#contact"]').forEach((a) => a.addEventListener("click", skipAll));
  if (location.hash === "#contact") { skipAll(); requestAnimationFrame(() => $("#contact").scrollIntoView()); }
  if (params.has("ch") && chapter(params.get("ch"))) {
    skipAll();
    const c = chapter(params.get("ch"));
    requestAnimationFrame(() => scrollTo(0, (c.start + c.len * (parseFloat(params.get("t")) || 0.3)) * unit));
  } else if (!location.hash) {
    history.scrollRestoration = "manual";
    scrollTo(0, 0);
  }

  // ---------------------------------------------------------------- scroll
  let uRaw = 0;
  ScrollTrigger.create({
    trigger: "#track", start: "top top", end: "bottom top",
    onUpdate: (self) => { uRaw = self.progress * total; },
  });
  let lastScroll = performance.now();
  addEventListener("scroll", () => {
    lastScroll = performance.now();
    // a closed gate is a wall: you cannot scroll past it until you hold
    for (const g of Object.values(gates)) {
      if (!g.done && scrollY > (g.at - 0.004) * unit) { scrollTo(0, (g.at - 0.004) * unit); break; }
    }
  }, { passive: true });

  // ---------------------------------------------------------------- hold button
  const holdBtn = $("#hold");
  let holding = false, activeGate = null;
  const press = (e) => { if (e.type === "keydown" && e.key !== " " && e.key !== "Enter") return; if (e.repeat) return; e.preventDefault(); holding = true; audio.enable(); syncSound(); audio.holdStart(); };
  const release = () => { if (!holding) return; holding = false; audio.holdEnd(); };
  holdBtn.addEventListener("pointerdown", (e) => { holdBtn.setPointerCapture(e.pointerId); press(e); });
  holdBtn.addEventListener("pointerup", release);
  holdBtn.addEventListener("pointercancel", release);
  holdBtn.addEventListener("keydown", press);
  holdBtn.addEventListener("keyup", release);
  holdBtn.addEventListener("contextmenu", (e) => e.preventDefault());

  let grab = false;
  function completeGate(g) {
    g.done = true;
    holding = false;
    audio.holdEnd();
    audio.spark();
    state.flash = 1;
    holdBtn.hidden = true;
    if (g !== gates.reach) gsap.to(state, { hold: 0, duration: 1.2, ease: "power2.out" });
    if (g === gates.reach) {
      audio.shatter();
      grab = true; // the frame is captured after this frame's render, then the scene behind it changes
    } else {
      audio.whoosh(3.2);
      gsap.to(state, { plug: 1, duration: 0.8 });
      autoScroll(chapter("storm").start + 0.06, 3.6);
    }
  }

  // ---------------------------------------------------------------- sound + misc UI
  const soundBtn = $("#sound");
  function syncSound() { soundBtn.setAttribute("aria-pressed", String(audio.on)); soundBtn.textContent = audio.on ? "Sound on" : "Sound off"; }
  soundBtn.addEventListener("click", () => { audio.toggle(); syncSound(); });
  $("#replay").addEventListener("click", () => autoScroll(0, 2.4, false));
  document.querySelectorAll(".btn, #brand nav a").forEach((b) => b.addEventListener("pointerenter", () => audio.hover()));

  const ptr = { x: 0, y: 0 };
  addEventListener("pointermove", (e) => { ptr.x = (e.clientX / innerWidth) * 2 - 1; ptr.y = -((e.clientY / innerHeight) * 2 - 1); }, { passive: true });

  function resize() {
    state.w = innerWidth; state.h = innerHeight;
    renderer.setSize(innerWidth, innerHeight);
    composer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.fov = camera.aspect < 0.8 ? 52 : camera.aspect < 1.25 ? 42 : 35;
    camera.updateProjectionMatrix();
    measure();
    ScrollTrigger.refresh();
  }
  addEventListener("resize", resize);
  resize();

  // local-only helper for checking a frame at full resolution
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
    window.__shot = (name) => new Promise((done) => {
      window.__tick(2);
      renderer.domElement.toBlob((b) => fetch("/__shot?name=" + name, { method: "POST", body: b }).then(() => done(name)), "image/jpeg", 0.88);
    });
    window.__go = (id, t = 0.3) => { const c = chapter(id); u = uRaw = c.start + c.len * t; scrollTo(0, u * unit); };
    window.__tick = (n = 40) => { for (let i = 0; i < n; i++) frame(performance.now() / 1000 + i * 0.033, 33, true); };
    window.__state = state;
    window.__grab = () => { grab = true; };
    window.__dbg = { scene, camera, renderer, world, world2, bloom };
  }

  // ---------------------------------------------------------------- frame
  const veil = $("#veil");
  const hint = $("#scroll-hint");
  const panels = ["projects", "design", "journey", "anatomy"].map((id) => ({ id, el: $("#" + id), shown: false }));
  const v3 = new THREE.Vector3();
  let u = 0, lastCh = "";
  const project = (name) => {
    world2.hybrid.anchorWorld(name, v3).project(camera);
    return { x: (v3.x * 0.5 + 0.5) * innerWidth, y: (-v3.y * 0.5 + 0.5) * innerHeight };
  };

  const frame = (time, deltaMs, force) => {
    const dt = Math.min(0.05, deltaMs / 1000);
    state.dt = dt; state.time = time;
    if (document.hidden && !force) return;

    // smoothed scroll position, in screen heights
    let goal = uRaw;
    for (const g of Object.values(gates)) if (!g.done) { goal = Math.min(goal, g.at - 0.004); break; }
    u += (goal - u) * (reduced ? 1 : 1 - Math.exp(-dt * 7));
    state.u = u;
    const c = CH.find((x) => u < x.end) || CH[CH.length - 1];
    state.ch = c.id;
    state.t = (u - c.start) / c.len;
    state.pointer.x += (ptr.x - state.pointer.x) * 0.06;
    state.pointer.y += (ptr.y - state.pointer.y) * 0.06;

    if (c.id !== lastCh) { lastCh = c.id; body.dataset.ch = c.id; }

    // gates and the hold button
    activeGate = null;
    if (started) for (const [id, g] of Object.entries(gates)) if (!g.done && c.id === id && u > g.at - 0.07) activeGate = g;
    if (activeGate) {
      if (holdBtn.hidden) { holdBtn.hidden = false; $("#hold-label").innerHTML = activeGate.label; }
      state.hold = clamp(state.hold + (holding ? dt / 1.5 : -dt / 0.5));
      audio.holdSet(state.hold);
      if (state.hold >= 1) completeGate(activeGate);
    } else if (!holdBtn.hidden) { holdBtn.hidden = true; holding = false; audio.holdEnd(); }
    holdBtn.style.setProperty("--hold", state.hold.toFixed(3));

    // 3D
    world.update(state);
    world2.update(state);
    world.finish(state);
    scene.background.copy(world.bg);
    scene.fog.color.copy(world.bg);
    scene.fog.near = world.fog.near; scene.fog.far = world.fog.far;
    camera.position.lerp(world.camPos, reduced ? 1 : 1 - Math.exp(-dt * 9));
    if (c.id === "tunnel" || c.id === "red") camera.position.z = world.camPos.z; // these two travel; never lag behind
    camera.lookAt(world.camLook);
    if (world.roll) camera.rotateZ(world.roll);
    bloom.strength += ((BLOOM[c.id] ?? 0.6) + state.hold * 0.5 - bloom.strength) * 0.1;

    // HTML
    ui.updateLines(c.id, state.t);
    for (const p of panels) {
      const on = p.id === c.id ? clamp(Math.min(state.t / 0.06, (1 - state.t) / 0.06)) : 0;
      if (on > 0 !== p.shown) { p.shown = on > 0; p.el.hidden = !p.shown; }
      if (p.shown) p.el.style.setProperty("--show", on.toFixed(3));
    }
    if (c.id === "projects") ui.updateWheel(world2.projectFloat);
    if (c.id === "design") ui.setDesign(world2.designIndex);
    if (c.id === "anatomy") ui.updatePlate(project, smooth(0.12, 0.5, state.t));

    // veil: scene cuts and flashes
    let vo = 0, vc = "#fff";
    for (const cut of CUTS) { const o = 1 - Math.abs(u - cut.at) / cut.w; if (o > vo) { vo = o; vc = cut.color; } }
    state.flash = Math.max(0, state.flash - dt * 1.6);
    if (state.flash > vo) { vo = state.flash * 0.9; vc = "#f4f7ff"; }
    veil.style.opacity = vo.toFixed(3);
    veil.style.background = vc;

    hint.hidden = !(started && !activeGate && u < total - 1.6 && performance.now() - lastScroll > 2600 && !ui.pageOpen);

    audio.setScene(started ? c.id : "gate");
    audio.tick(dt);

    composer.render(dt);
    if (grab) {
      grab = false;
      world.pane.capture(renderer);
      state.hold = 0;
      state.flash = 0.5;
      const red = chapter("red");
      u = uRaw = red.start + 0.012;
      scrollTo(0, u * unit);
      state.shatter = 0.001;
      gsap.to(state, { shatter: 1, duration: reduced ? 0.01 : 2.6, ease: "none" });
      autoScroll(red.start + red.len * 0.1, reduced ? 0 : 3.2);
    }
    if (gate.active) { gate.update(time); gate.render(); }
  };
  gsap.ticker.add(frame);
}

boot();
