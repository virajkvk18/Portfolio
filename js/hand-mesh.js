// Rigged hands. One skinned mesh (the open WebXR "generic hand", MIT) is
// loaded once, smoothed, and dressed two ways: living skin with nails for the
// human, ceramic shell with dark glowing joints for the robot. Both share one
// skeleton layout, so the two hands mirror each other exactly.
// Hand frame for every hand: wrist at origin, fingers +Y, palm +Z, thumb -X.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";

const CHAINS = [
  ["thumb", "thumb-metacarpal", "thumb-phalanx-proximal", "thumb-phalanx-distal", "thumb-tip"],
  ["index", "index-finger-phalanx-proximal", "index-finger-phalanx-intermediate", "index-finger-phalanx-distal", "index-finger-tip"],
  ["middle", "middle-finger-phalanx-proximal", "middle-finger-phalanx-intermediate", "middle-finger-phalanx-distal", "middle-finger-tip"],
  ["ring", "ring-finger-phalanx-proximal", "ring-finger-phalanx-intermediate", "ring-finger-phalanx-distal", "ring-finger-tip"],
  ["pinky", "pinky-finger-phalanx-proximal", "pinky-finger-phalanx-intermediate", "pinky-finger-phalanx-distal", "pinky-finger-tip"],
];
// the model ships with every bone as a sibling; this is the real hierarchy
const PARENTS = {
  "thumb-metacarpal": "wrist", "thumb-phalanx-proximal": "thumb-metacarpal", "thumb-phalanx-distal": "thumb-phalanx-proximal", "thumb-tip": "thumb-phalanx-distal",
};
for (const f of ["index", "middle", "ring", "pinky"]) {
  PARENTS[`${f}-finger-metacarpal`] = "wrist";
  PARENTS[`${f}-finger-phalanx-proximal`] = `${f}-finger-metacarpal`;
  PARENTS[`${f}-finger-phalanx-intermediate`] = `${f}-finger-phalanx-proximal`;
  PARENTS[`${f}-finger-phalanx-distal`] = `${f}-finger-phalanx-intermediate`;
  PARENTS[`${f}-finger-tip`] = `${f}-finger-phalanx-distal`;
}
const CURL = [1.3, 1.6, 1.05]; // max bend per joint, radians
const THUMB_CURL = [0.4, 0.62, 0.95];
const SPREAD = [0, 0.3, 0.07, -0.13, -0.34]; // fan of the fingers at spread = 1
const PALM_LEN = 1.04; // wrist to middle knuckle in hand-frame units

let rig = null;

// ------------------------------------------------------------------ smoothing
// One round of midpoint subdivision with Phong tessellation: new vertices are
// pushed onto the curved surface implied by the normals, so silhouettes round
// off instead of staying faceted. Skin weights are blended and re-normalised.
function subdivide(g) {
  const A = (name) => g.getAttribute(name);
  const read = (attr, n) => { const o = []; for (let i = 0; i < attr.count; i++) { o.push(attr.getX(i), attr.getY(i)); if (n > 2) o.push(attr.getZ(i)); if (n > 3) o.push(attr.getW(i)); } return o; };
  const P = read(A("position"), 3), N = read(A("normal"), 3), U = read(A("uv"), 2), SI = read(A("skinIndex"), 4), SW = read(A("skinWeight"), 4);
  const idx = Array.from(g.index.array);
  const mids = new Map();
  const mid = (a, b) => {
    const key = a < b ? a * 1048576 + b : b * 1048576 + a;
    let m = mids.get(key);
    if (m !== undefined) return m;
    m = P.length / 3;
    const a3 = a * 3, b3 = b * 3;
    let nx = N[a3] + N[b3], ny = N[a3 + 1] + N[b3 + 1], nz = N[a3 + 2] + N[b3 + 2];
    const nl = Math.hypot(nx, ny, nz) || 1;
    N.push(nx / nl, ny / nl, nz / nl);
    const mx = (P[a3] + P[b3]) / 2, my = (P[a3 + 1] + P[b3 + 1]) / 2, mz = (P[a3 + 2] + P[b3 + 2]) / 2;
    const da = (mx - P[a3]) * N[a3] + (my - P[a3 + 1]) * N[a3 + 1] + (mz - P[a3 + 2]) * N[a3 + 2];
    const db = (mx - P[b3]) * N[b3] + (my - P[b3 + 1]) * N[b3 + 1] + (mz - P[b3 + 2]) * N[b3 + 2];
    const k = 0.375;
    P.push(mx - k * (da * N[a3] + db * N[b3]), my - k * (da * N[a3 + 1] + db * N[b3 + 1]), mz - k * (da * N[a3 + 2] + db * N[b3 + 2]));
    U.push((U[a * 2] + U[b * 2]) / 2, (U[a * 2 + 1] + U[b * 2 + 1]) / 2);
    const w = new Map();
    for (const v of [a, b]) for (let q = 0; q < 4; q++) { const wt = SW[v * 4 + q]; if (wt > 0) w.set(SI[v * 4 + q], (w.get(SI[v * 4 + q]) || 0) + wt * 0.5); }
    const top = [...w.entries()].sort((x, y) => y[1] - x[1]).slice(0, 4);
    const sum = top.reduce((s, e) => s + e[1], 0) || 1;
    for (let q = 0; q < 4; q++) { SI.push(top[q] ? top[q][0] : 0); SW.push(top[q] ? top[q][1] / sum : 0); }
    mids.set(key, m);
    return m;
  };
  const out = [];
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t], b = idx[t + 1], c = idx[t + 2];
    const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);
    out.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  o.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  o.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  o.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(SI, 4));
  o.setAttribute("skinWeight", new THREE.Float32BufferAttribute(SW, 4));
  o.setIndex(out);
  return o;
}

/** Load and prepare the rigged hand. Resolves false when it cannot be used. */
export async function loadHandMesh(url = "/assets/models/hand.glb", levels = 2) {
  try {
    const scene = (await new GLTFLoader().loadAsync(url)).scene;
    let mesh = null;
    const bones = {};
    scene.traverse((o) => { if (o.isSkinnedMesh) mesh = o; if (o.isBone) bones[o.name] = o; });
    if (!mesh || !bones.wrist) return false;
    scene.updateMatrixWorld(true);
    for (const [child, parent] of Object.entries(PARENTS)) if (bones[child] && bones[parent]) bones[parent].attach(bones[child]);
    scene.updateMatrixWorld(true);

    let geo = mesh.geometry;
    for (let i = 0; i < levels; i++) geo = subdivide(geo);
    geo.computeBoundingSphere();
    mesh.geometry = geo;

    // the hand frame, in world space and in the geometry's own space
    const P = (n) => bones[n].getWorldPosition(new THREE.Vector3());
    const W = P("wrist");
    const y = P("middle-finger-phalanx-proximal").sub(W);
    const scale = PALM_LEN / y.length();
    y.normalize();
    const x = P("pinky-finger-phalanx-proximal").sub(P("index-finger-phalanx-proximal"));
    x.addScaledVector(y, -x.dot(y)).normalize();
    const z = new THREE.Vector3().crossVectors(x, y);
    const toHand = new THREE.Matrix4().makeBasis(x, y, z).setPosition(W).invert();
    toHand.premultiply(new THREE.Matrix4().makeScale(scale, scale, scale)); // world -> hand frame
    const toGeo = mesh.matrixWorld.clone().invert(); // world -> geometry
    const dirGeo = (v) => v.clone().transformDirection(toGeo);
    const thumbPalm = new THREE.Vector3().addScaledVector(x, 0.8).addScaledVector(y, -0.12).addScaledVector(z, 0.58).normalize();

    // nails: an ellipse on the back of each last phalanx, in geometry space
    const nails = CHAINS.map(([name, , , distal, tip], i) => {
      const D = P(distal), T = P(tip);
      const a = T.clone().sub(D);
      const L = a.length();
      a.normalize();
      const back = (i === 0 ? thumbPalm : z).clone().negate();
      back.addScaledVector(a, -back.dot(a)).normalize();
      const b = new THREE.Vector3().crossVectors(a, back);
      const gs = new THREE.Vector3().setFromMatrixScale(toGeo).x;
      return {
        c: D.clone().addScaledVector(a, L * 0.6).applyMatrix4(toGeo), a: dirGeo(a), b: dirGeo(b), n: dirGeo(back),
        r: new THREE.Vector2(L * 0.3 * gs, L * (i === 0 ? 0.3 : 0.26) * gs),
      };
    });

    // wrist cross-section (hand frame), for the forearm that continues the mesh
    const hf = new THREE.Matrix4().multiplyMatrices(toHand, mesh.matrixWorld); // geometry -> hand frame
    const v = new THREE.Vector3();
    const pos = geo.getAttribute("position");
    let minY = 1e9;
    for (let i = 0; i < pos.count; i++) minY = Math.min(minY, v.fromBufferAttribute(pos, i).applyMatrix4(hf).y);
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(hf);
      if (v.y < minY + 0.1 || v.y > minY + 0.22) continue;
      x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z);
    }
    rig = {
      scene, toHand, scale, thumbPalm, nails,
      palmGeo: dirGeo(z), alongGeo: dirGeo(y),
      wrist: { y: minY, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, rx: (x1 - x0) / 2, rz: (z1 - z0) / 2 },
    };
    return true;
  } catch (e) {
    console.warn("hand model unavailable, using the built-in hands", e);
    rig = null;
    return false;
  }
}
export const handMeshReady = () => !!rig;

// ------------------------------------------------------------------ materials
const NOISE = /* glsl */ `
float hHash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float hNoise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hHash(i), hHash(i + vec3(1,0,0)), f.x), mix(hHash(i + vec3(0,1,0)), hHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hHash(i + vec3(0,0,1)), hHash(i + vec3(1,0,1)), f.x), mix(hHash(i + vec3(0,1,1)), hHash(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
const PARS = /* glsl */ `
uniform vec3 uPalmDir; uniform vec3 uAlong;
uniform vec3 uNailC[5]; uniform vec3 uNailA[5]; uniform vec3 uNailB[5]; uniform vec3 uNailN[5]; uniform vec2 uNailR[5];
uniform float uArm; uniform vec2 uFade; uniform vec3 uGlow; uniform float uPower;
varying vec3 vBind; varying vec3 vBindN; varying float vJoint;
${NOISE}`;
const DITHER = /* glsl */ `
  if (uArm > 0.5) {
    float fade = smoothstep(uFade.x, uFade.y, vBind.y);
    float dn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    if (fade < dn) discard;
  }`;
const MASKS = /* glsl */ `
  vec3 bn = normalize(vBindN);
  float palmSide = uArm > 0.5 ? 0.0 : smoothstep(-0.1, 0.5, dot(bn, uPalmDir));
  float nail = 0.0, tipNear = 0.0;
  if (uArm < 0.5) for (int i = 0; i < 5; i++) {
    vec3 d = vBind - uNailC[i];
    float ea = dot(d, uNailA[i]) / uNailR[i].x, eb = dot(d, uNailB[i]) / uNailR[i].y;
    float facing = smoothstep(0.3, 0.62, dot(bn, uNailN[i]));
    nail = max(nail, (1.0 - smoothstep(0.78, 1.0, ea * ea + eb * eb)) * facing * step(abs(dot(d, uNailN[i])), uNailR[i].x * 3.0));
    tipNear = max(tipNear, 1.0 - smoothstep(0.0, uNailR[i].x * 3.4, length(d)));
  }`;

function uniformsFor(arm) {
  const n = rig.nails;
  return {
    uPalmDir: { value: rig.palmGeo }, uAlong: { value: rig.alongGeo },
    uNailC: { value: n.map((k) => k.c) }, uNailA: { value: n.map((k) => k.a) }, uNailB: { value: n.map((k) => k.b) },
    uNailN: { value: n.map((k) => k.n) }, uNailR: { value: n.map((k) => k.r) },
    uArm: { value: arm ? 1 : 0 }, uFade: { value: new THREE.Vector2(-5.6, -3.4) },
    uGlow: { value: new THREE.Color(0x5368ff) }, uPower: { value: 1 },
  };
}
function patch(material, arm, fragmentColor, extra = {}) {
  const uniforms = uniformsFor(arm);
  material.userData.uniforms = uniforms;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vBind; varying vec3 vBindN; varying float vJoint; uniform float uArm;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        vBind = position; vBindN = normal; vJoint = 0.0;
        #ifdef USE_SKINNING
          vJoint = 1.0 - max(max(skinWeight.x, skinWeight.y), max(skinWeight.z, skinWeight.w));
        #endif`);
    let f = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${PARS}`)
      .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>\n${DITHER}`)
      .replace("#include <color_fragment>", `#include <color_fragment>\n${MASKS}\n${fragmentColor}`);
    for (const [k, v] of Object.entries(extra)) f = f.replace(k, `${k}\n${v}`);
    shader.fragmentShader = f;
  };
  material.customProgramCacheKey = () => (arm ? "arm" : "hand") + fragmentColor.length + Object.keys(extra).join();
  return material;
}

function skinMaterial(clip, arm) {
  const m = new THREE.MeshPhysicalMaterial({
    color: 0xa66e4d, roughness: 0.6, metalness: 0, sheen: 0.22, sheenRoughness: 0.6, sheenColor: 0xd9765a,
    clippingPlanes: clip || null,
  });
  return patch(m, arm, /* glsl */ `
    vec3 skin = diffuseColor.rgb;
    float mott = hNoise(vBind * (uArm > 0.5 ? 9.0 : 130.0)) * 0.6 + hNoise(vBind * (uArm > 0.5 ? 26.0 : 420.0)) * 0.4;
    skin *= 0.93 + 0.14 * mott;
    skin = mix(skin, skin * vec3(1.14, 0.95, 0.9) + vec3(0.05, 0.012, 0.01), palmSide * 0.6);          // paler, pinker palm
    skin = mix(skin, skin * vec3(1.12, 0.82, 0.78), tipNear * (0.2 + 0.25 * palmSide));                 // blood at the fingertips
    skin = mix(skin, skin * vec3(1.06, 0.86, 0.82), smoothstep(0.2, 0.34, vJoint) * (1.0 - palmSide) * 0.3); // knuckles
    skin *= 1.0 - 0.2 * smoothstep(0.3, 0.46, vJoint) * palmSide;                                   // creases where the fingers fold
    skin = mix(skin, vec3(0.8, 0.6, 0.54), nail * 0.75);
    diffuseColor.rgb = skin;`, {
    "#include <roughnessmap_fragment>": "roughnessFactor = mix(roughnessFactor + (mott - 0.5) * 0.14, 0.34, nail);",
    "#include <normal_fragment_maps>": /* glsl */ `
      { float s = uArm > 0.5 ? 60.0 : 900.0; vec3 q = vBind * s;
        vec3 g = vec3(hNoise(q + vec3(0.7,0,0)) - hNoise(q - vec3(0.7,0,0)), hNoise(q + vec3(0,0.7,0)) - hNoise(q - vec3(0,0.7,0)), hNoise(q + vec3(0,0,0.7)) - hNoise(q - vec3(0,0,0.7)));
        normal = normalize(normal + g * 0.11 * (1.0 - nail)); }`,
    "#include <emissivemap_fragment>": /* glsl */ `
      { float rimH = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 2.4);
        totalEmissiveRadiance += vec3(0.8, 0.2, 0.1) * rimH * 0.16; }`,
  });
}

function shellMaterial(clip, arm) {
  const m = new THREE.MeshPhysicalMaterial({
    color: 0xb4b9c6, roughness: 0.26, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.14,
    clippingPlanes: clip || null,
  });
  return patch(m, arm, /* glsl */ `
    float along = dot(vBind, uAlong);
    float jv = uArm > 0.5 ? (1.0 - smoothstep(0.03, 0.05, abs(fract(vBind.y * 1.15) - 0.5))) * 0.4 : vJoint;
    float joint = smoothstep(0.2, 0.3, jv);
    float seam = smoothstep(0.1, 0.2, jv) * (1.0 - smoothstep(0.2, 0.3, jv));
    float ridge = smoothstep(0.3, 0.5, abs(fract(along * 260.0) - 0.5));
    vec3 shell = diffuseColor.rgb * (0.96 + 0.04 * hNoise(vBind * 60.0));
    shell = mix(shell, vec3(0.07, 0.078, 0.1) * (0.75 + 0.25 * ridge), palmSide * 0.94);   // soft-touch grip on the palm side
    shell = mix(shell, vec3(0.035, 0.038, 0.05), joint);                                    // open joints
    float pad = tipNear * palmSide;
    diffuseColor.rgb = shell;`, {
    "#include <roughnessmap_fragment>": "roughnessFactor = mix(mix(roughnessFactor, 0.62, palmSide), 0.5, joint);",
    "#include <metalnessmap_fragment>": "metalnessFactor = mix(metalnessFactor, 0.85, joint);",
    "#include <emissivemap_fragment>": /* glsl */ `
      totalEmissiveRadiance += uGlow * seam * 2.4 * uPower + vec3(0.78, 1.0, 0.29) * smoothstep(0.55, 0.9, pad) * 2.2 * uPower;`,
  });
}

function forearm(material) {
  const w = rig.wrist;
  const g = new THREE.CylinderGeometry(1, 1, 1, 48, 30, true);
  const p = g.getAttribute("position");
  const y0 = w.y + 0.16, y1 = -5.8;
  for (let i = 0; i < p.count; i++) {
    const t = 0.5 - p.getY(i); // 0 at the wrist, 1 at the far end
    const y = y0 + (y1 - y0) * t;
    const k = 0.955 + 0.52 * THREE.MathUtils.smoothstep(w.y - y, 0, 3.4) - 0.12 * THREE.MathUtils.smoothstep(w.y - y, 3.2, 5.6);
    p.setXYZ(i, w.cx + p.getX(i) * w.rx * k, y, w.cz + p.getZ(i) * w.rz * k);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, material);
  m.frustumCulled = false;
  return m;
}

// ------------------------------------------------------------------ hand
/**
 * @param {"human"|"robot"} kind
 * @param {THREE.Plane[]} [clip]
 * @param {number[]} pose initial curls
 */
export function createMeshHand(kind, clip, pose) {
  const group = new THREE.Group();
  const model = SkeletonUtils.clone(rig.scene);
  let mesh = null;
  const bones = {};
  model.traverse((o) => { if (o.isSkinnedMesh) mesh = o; if (o.isBone) bones[o.name] = o; });
  const fit = new THREE.Group();
  fit.matrixAutoUpdate = false;
  fit.matrix.copy(rig.toHand);
  fit.add(model);
  group.add(fit);
  group.updateMatrixWorld(true);
  mesh.frustumCulled = false;

  const human = kind === "human";
  const make = human ? skinMaterial : shellMaterial;
  const materials = { hand: make(clip, false), arm: make(clip, true) };
  mesh.material = materials.hand;
  group.add(forearm(materials.arm));

  // the join between hand and forearm is dressed, not hidden
  const w = rig.wrist;
  const band = human
    ? new THREE.Mesh(new THREE.TorusGeometry(1, 0.085, 12, 64), new THREE.MeshStandardMaterial({ color: 0x15161c, roughness: 0.85, clippingPlanes: clip || null }))
    : new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 12, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x5368ff).multiplyScalar(2), toneMapped: false, clippingPlanes: clip || null }));
  band.rotation.x = Math.PI / 2;
  band.scale.set(w.rx * 1.03, w.rz * 1.03, human ? 1.5 : 1);
  band.position.set(w.cx, w.y + 0.07, w.cz);
  materials.band = band.material;
  group.add(band);

  // bend axes: each joint folds toward the palm, the thumb across it
  const zAxis = new THREE.Vector3(0, 0, 1);
  const thumbN = new THREE.Vector3(0.8, -0.12, 0.58).normalize();
  const fingers = CHAINS.map(([name, ...names], fi) => {
    const joints = names.slice(0, 3).map((n) => bones[n]);
    const tip = bones[names[3]];
    joints.forEach((b, k) => {
      const next = k < 2 ? joints[k + 1] : tip;
      const d = next.getWorldPosition(new THREE.Vector3()).sub(b.getWorldPosition(new THREE.Vector3())).normalize();
      const inv = b.getWorldQuaternion(new THREE.Quaternion()).invert();
      b.userData.axis = d.clone().cross(fi === 0 ? thumbN : zAxis).normalize().applyQuaternion(inv);
      b.userData.fan = zAxis.clone().applyQuaternion(inv);
      b.userData.rest = b.quaternion.clone();
    });
    return { name, root: joints[0], joints, tip, curl: 0 };
  });
  const q = new THREE.Quaternion(), q2 = new THREE.Quaternion();
  const palmAnchor = new THREE.Object3D();
  palmAnchor.position.set(0, 0.6, 0.16);
  group.add(palmAnchor);

  const api = {
    kind, group, fingers, palmAnchor, materials, rigged: true,
    spread: 0,
    setCurl(i, c, wob = 0) {
      const f = fingers[i];
      f.curl = c;
      const max = i === 0 ? THUMB_CURL : CURL;
      for (let k = 0; k < 3; k++) {
        const b = f.joints[k];
        b.quaternion.copy(b.userData.rest).multiply(q.setFromAxisAngle(b.userData.axis, (c + wob) * max[k] - (i === 0 ? 0 : 0.07)));
        if (k === 0 && api.spread) b.quaternion.multiply(q2.setFromAxisAngle(b.userData.fan, SPREAD[i] * api.spread * (1 - c * 0.7)));
      }
    },
    setPose(p, blend = 1) {
      for (let i = 0; i < 5; i++) api.setCurl(i, fingers[i].curl + (p[i] - fingers[i].curl) * blend);
    },
    breathe(t, amount = 0.03) {
      for (let i = 0; i < 5; i++) api.setCurl(i, fingers[i].curl, Math.sin(t * 1.3 + i * 1.7) * amount);
    },
    /** Robot only: how brightly the joints glow, 0..n. */
    setPower(v) { for (const m of [materials.hand, materials.arm]) m.userData.uniforms.uPower.value = v; },
    tipWorld(i, out) { return fingers[i].tip.getWorldPosition(out); },
    anchorWorld(name, out) {
      if (name === "palm") return palmAnchor.getWorldPosition(out);
      return fingers.find((f) => f.name === name).tip.getWorldPosition(out);
    },
  };
  api.setPose(pose || [0.2, 0.2, 0.3, 0.36, 0.42]);
  return api;
}
