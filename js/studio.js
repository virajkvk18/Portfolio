// Design studio page: the same hands and painted sky as the main story, living
// behind the page. The human hand opens the page among its own work; at the
// end of the page the machine reaches back and the two touch.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { createHand, POSES, loadHandModel } from "./hands.js";
import { createBackdrop } from "./act1.js";
import { DESIGN } from "./content.js";

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const basis = (x, y, z) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
const Q_HUMAN_SIDE = basis(V(0, 1, 0), V(1, 0, 0), V(0, 0, -1));
const Q_ROBOT_SIDE = basis(V(0, -1, 0), V(-1, 0, 0), V(0, 0, -1));

function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d");
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,0.35)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

async function start() {
  const canvas = document.getElementById("studio-scene");
  const intro = document.querySelector(".studio-intro");
  const outro = document.querySelector(".studio-outro");
  if (!canvas || !intro) return;
  const body = document.body;
  const mobile = matchMedia("(max-width: 860px)").matches;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  } catch {
    body.classList.add("no-webgl");
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.25 : 1.5));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.localClippingEnabled = true;

  await loadHandModel("/assets/models/hand.glb", mobile ? 1 : 2);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 100);
  camera.position.set(0, 0, 10);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.5;
  const key = new THREE.DirectionalLight(0xfff0e0, 2.2);
  key.position.set(-4, 6, 6);
  const rim = new THREE.DirectionalLight(0x5368ff, 2.2);
  rim.position.set(5, 2, -5);
  scene.add(key, rim, new THREE.HemisphereLight(0xcfd8ff, 0x2a1c14, 0.35));

  const backdrop = createBackdrop();
  const U = backdrop.uniforms;
  scene.add(backdrop.mesh);

  const human = createHand("human");
  const robot = createHand("robot");
  human.group.scale.x = -1;
  const hRig = new THREE.Group(), rRig = new THREE.Group();
  hRig.add(human.group);
  rRig.add(robot.group);
  scene.add(hRig, rRig);

  // the work, drifting around the hand that made it
  const loader = new THREE.TextureLoader();
  const picks = [2, 6, 8, 3, 0, 7, 11].slice(0, mobile ? 5 : 7).map((i) => DESIGN[i]).filter(Boolean);
  const cards = picks.map((d, i) => {
    const holder = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, toneMapped: false });
    const art = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    const frame = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x0c0d12, transparent: true, opacity: 0 }));
    frame.position.z = -0.012;
    holder.add(frame, art);
    const card = { holder, art, frame, mat, ready: false, seed: i * 1.7 + 0.4, w: 1.3, h: 1 };
    loader.load(d.src, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      mat.map = tex; mat.needsUpdate = true;
      const a = tex.image.width / tex.image.height;
      card.h = a > 1 ? 1.05 : 1.45; card.w = card.h * a;
      art.scale.set(card.w, card.h, 1);
      frame.scale.set(card.w + 0.09, card.h + 0.09, 1);
      card.ready = true;
    });
    scene.add(holder);
    return card;
  });

  // dust and the touch
  const glowTex = glowTexture();
  const dn = mobile ? 220 : 520;
  const dp = new Float32Array(dn * 3);
  for (let i = 0; i < dn; i++) dp.set([(Math.random() - 0.5) * 22, (Math.random() - 0.5) * 13, (Math.random() - 0.5) * 12 - 2], i * 3);
  const dg = new THREE.BufferGeometry();
  dg.setAttribute("position", new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ map: glowTex, size: 0.07, color: 0xb9c6ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xc7ff4a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
  const touchLight = new THREE.PointLight(0xc7ff4a, 0, 9, 1.6);
  scene.add(dust, glow, touchLight);

  const tipA = V(0, 0, 0), tipB = V(0, 0, 0), tmp = V(0, 0, 0), Y = V(0, 1, 0);
  const qa = new THREE.Quaternion();
  const place = (rig, hand, target) => {
    rig.position.set(0, 0, 0);
    rig.updateMatrixWorld(true);
    hand.tipWorld(1, tipA);
    rig.position.copy(target).sub(tipA);
  };
  const cA = new THREE.Color(), cB = new THREE.Color();
  const PAPER_TOP = new THREE.Color(0xe9e4d6), PAPER_BOT = new THREE.Color(0xd9d2bf);
  const INK_TOP = new THREE.Color(0x05060b), INK_BOT = new THREE.Color(0x0b0e1c);
  const NIGHT_TOP = new THREE.Color(0x04050d), NIGHT_BOT = new THREE.Color(0x1a2270);

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener("pointermove", (e) => { pointer.tx = (e.clientX / innerWidth) * 2 - 1; pointer.ty = -((e.clientY / innerHeight) * 2 - 1); }, { passive: true });
  addEventListener("resize", () => {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  });

  const born = performance.now();
  let last = born;
  let tone = "";
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) return;
    const time = (now - born) / 1000;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    pointer.x += (pointer.tx - pointer.x) * (1 - Math.exp(-dt * 4));
    pointer.y += (pointer.ty - pointer.y) * (1 - Math.exp(-dt * 4));
    const px = pointer.x, py = pointer.y;
    const vh = innerHeight;
    const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    const halfW = halfH * camera.aspect;

    // ---- opener: how far the intro has scrolled away
    const p = clamp(scrollY / Math.max(1, intro.offsetHeight), 0, 1.4);
    const light = 1 - smooth(0.3, 0.9, p);
    const arrive = reduced ? 1 : easeOut(clamp((time - 0.15) / 1.7));
    const want = light > 0.5 ? "light" : "dark";
    if (want !== tone) { tone = want; body.dataset.tone = tone; }

    // ---- closer: the outro block tracks the hands to its own place on screen
    let k = 0, oy = 0, shown = false;
    if (outro) {
      const r = outro.getBoundingClientRect();
      shown = r.top < vh && r.bottom > 0;
      k = clamp((vh - r.top) / (vh * 0.5 + r.height * 0.55));
      oy = (1 - (2 * (r.top + r.height * 0.62)) / vh) * halfH;
    }
    const night = shown ? smooth(0.05, 0.6, k) : 0;

    // ---- sky
    U.uTop.value.copy(INK_TOP).lerp(NIGHT_TOP, night).lerp(PAPER_TOP, light);
    U.uBot.value.copy(INK_BOT).lerp(NIGHT_BOT, night).lerp(PAPER_BOT, light);
    const drift = scrollY * 0.0011;
    cA.set(0x5368ff).multiplyScalar(0.085 + night * 0.2);
    cB.set(0xfff6e6).multiplyScalar(0.26);
    U.uGlow.value.copy(cA).lerp(cB, light);
    U.uGlowPos.value.set(lerp(lerp(0.5 + Math.sin(drift) * 0.32, 0.5, night), mobile ? 0.5 : 0.7, light), lerp(lerp(0.5 + Math.cos(drift * 0.8) * 0.22, 0.5 + oy / halfH / 2, night), 0.5, light));
    U.uGlowSize.value = lerp(0.85, 0.6, light);
    U.uVig.value = lerp(0.5, 0.14, light);
    U.uTime.value = time;
    U.uAspect.value = innerWidth / vh;
    dust.material.opacity = (1 - light) * 0.5;
    dust.rotation.y = time * 0.012;
    dust.position.y = (scrollY * 0.0016) % 6;
    key.intensity = lerp(1.8, 2.3, light);
    scene.environmentIntensity = lerp(0.4, 0.55, light);

    // ---- hands
    hRig.visible = rRig.visible = false;
    let amount = 0;
    if (p < 1.15) {
      hRig.visible = true;
      const cx = mobile ? 0 : halfW * 0.44;
      hRig.quaternion.identity();
      hRig.position.set(cx, lerp(-9, mobile ? -3.0 : -2.1, arrive) - p * 7.5 + Math.sin(time * 0.8) * 0.05, 0);
      hRig.rotation.set(0.1, -0.45 + Math.sin(time * 0.35) * 0.22 + p * 1.6 + px * 0.25, Math.sin(time * 0.5) * 0.03);
      human.spread = 1;
      human.setPose(POSES.open, 0.08);
      human.breathe(time, 0.03);
      const n = cards.length;
      cards.forEach((c, i) => {
        const a = (i / n) * Math.PI * 2 + time * 0.16 + p * 2.6 + c.seed * 0.2;
        const out = 1 + p * 1.6;
        const rx = (mobile ? 1.35 : 2.7) * out, rz = 1.5 * out;
        c.holder.position.set(cx + Math.cos(a) * rx, (mobile ? -1.0 : 0.35) + Math.sin(a * 1.3 + c.seed) * (mobile ? 0.55 : 0.75) + p * 2.4 + Math.sin(time * 0.7 + c.seed) * 0.08, Math.sin(a) * rz);
        c.holder.rotation.set(Math.sin(time * 0.5 + c.seed) * 0.08 - py * 0.1, -Math.cos(a) * 0.55 + px * 0.2, Math.sin(c.seed * 3) * 0.12);
        const s = (mobile ? 0.5 : 0.9) * (0.4 + 0.6 * arrive);
        c.holder.scale.setScalar(s);
        const o = c.ready ? arrive * clamp(1.25 - p * 1.5) : 0;
        c.mat.opacity = o; c.frame.material.opacity = o;
        c.holder.visible = o > 0.01;
      });
    } else cards.forEach((c) => { c.holder.visible = false; });

    if (shown) {
      hRig.visible = rRig.visible = true;
      const close = easeOut(clamp(k / 0.85));
      const gap = lerp(mobile ? 3.4 : 7, 0.03, close);
      const bob = Math.sin(time * 0.7) * 0.05;
      const roll = mobile ? 0.25 : 0.4;
      hRig.rotation.set(0, 0, 0); rRig.rotation.set(0, 0, 0);
      hRig.quaternion.copy(Q_HUMAN_SIDE).multiply(qa.setFromAxisAngle(Y, roll));
      rRig.quaternion.copy(Q_ROBOT_SIDE).multiply(qa.setFromAxisAngle(Y, -roll));
      human.spread = 0;
      human.setPose(POSES.reach, 0.12);
      robot.setPose(POSES.reach, 0.12);
      human.breathe(time, 0.025);
      robot.breathe(time * 1.6 + 2, 0.012);
      if (mobile) { hRig.scale.setScalar(0.6); rRig.scale.setScalar(0.6); } else { hRig.scale.setScalar(1); rRig.scale.setScalar(1); }
      place(hRig, human, tmp.set(-gap / 2, oy + bob, 0));
      place(rRig, robot, tmp.set(gap / 2, oy - bob, 0));
      amount = smooth(0.6, 0.9, k);
      robot.setPower && robot.setPower(1 + amount);
      tmp.set(0, oy, 0);
      glow.position.copy(tmp);
      touchLight.position.copy(tmp);
    } else if (hRig.visible) hRig.scale.setScalar(mobile ? 0.8 : 1);
    const gs = 0.3 + amount * 2.1 + Math.sin(time * 22) * 0.07 * amount;
    glow.scale.set(gs, gs, 1);
    glow.material.opacity = clamp(amount * 1.1);
    touchLight.intensity = amount * 6;

    camera.position.set(px * 0.3, py * 0.2, 10);
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
  body.classList.add("scene-ready");

  // ---- type: the same editorial entrance as the story
  const gsap = window.gsap;
  if (gsap && !reduced) {
    gsap.from(".studio-intro > *", { y: 46, opacity: 0, duration: 1.1, ease: "power3.out", stagger: 0.11, delay: 0.25 });
    if (window.ScrollTrigger) {
      gsap.registerPlugin(window.ScrollTrigger);
      gsap.to(".studio-intro-inner", { yPercent: -18, opacity: 0, ease: "none", scrollTrigger: { trigger: intro, start: "top top", end: "bottom 35%", scrub: true } });
      if (outro) gsap.from(".studio-outro > *", { y: 50, opacity: 0, duration: 1, ease: "power3.out", stagger: 0.12, scrollTrigger: { trigger: outro, start: "top 62%" } });
    }
  }
}

start();
