// Procedural, fully jointed hands. Two skins share one skeleton:
// a human hand (soft capsules, warm skin) and a robot hand (plated segments,
// glowing joints). Local frame: wrist at origin, fingers along +Y,
// palm faces +Z, thumb on -X.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { loadHandMesh, handMeshReady, createMeshHand } from "./hand-mesh.js";

/** Load the rigged hand model. If it fails, the procedural hands below are used. */
export const loadHandModel = loadHandMesh;

const FINGERS = [
  { name: "thumb", x: -0.44, y: 0.2, z: 0.07, len: [0.36, 0.3, 0.25], r: 0.105, splay: 0.92, roll: -0.75 },
  { name: "index", x: -0.33, y: 1.0, z: 0, len: [0.42, 0.27, 0.22], r: 0.088, splay: 0.07, roll: 0 },
  { name: "middle", x: -0.1, y: 1.04, z: 0, len: [0.46, 0.3, 0.23], r: 0.09, splay: 0.01, roll: 0 },
  { name: "ring", x: 0.13, y: 1.0, z: 0, len: [0.42, 0.28, 0.22], r: 0.085, splay: -0.06, roll: 0 },
  { name: "pinky", x: 0.34, y: 0.9, z: 0, len: [0.33, 0.21, 0.19], r: 0.074, splay: -0.15, roll: 0 },
];
const CURL = [1.25, 1.55, 1.1]; // max bend per joint, radians
const THUMB_CURL = [0.55, 0.9, 0.9];

export const POSES = {
  open: [0.05, 0.04, 0.03, 0.05, 0.08],
  relaxed: [0.22, 0.2, 0.3, 0.36, 0.42],
  point: [0.55, 0.02, 0.82, 0.88, 0.92],
  reach: [0.28, 0.06, 0.34, 0.5, 0.62], // the fresco reach: index leads, rest trail
  fist: [0.7, 0.95, 0.98, 0.98, 0.98],
  pinch: [0.62, 0.5, 0.3, 0.22, 0.2],
};

function skinMaterial(clip) {
  const m = new THREE.MeshStandardMaterial({
    color: 0xd79f80,
    roughness: 0.58,
    metalness: 0,
    clippingPlanes: clip || null,
    clipShadows: true,
  });
  // Cheap subsurface feel: a warm rim that brightens at grazing angles.
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>
       float rimHand = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 2.6);
       totalEmissiveRadiance += vec3(0.95, 0.32, 0.2) * rimHand * 0.55;`
    );
  };
  return m;
}

function robotMaterials(clip) {
  const base = { clippingPlanes: clip || null, clipShadows: true };
  const glow = new THREE.Color(0x5368ff).multiplyScalar(3.2);
  return {
    shell: new THREE.MeshStandardMaterial({ color: 0x20232e, metalness: 0.88, roughness: 0.3, ...base }),
    plate: new THREE.MeshStandardMaterial({ color: 0xcfd4e2, metalness: 0.92, roughness: 0.22, ...base }),
    joint: new THREE.MeshStandardMaterial({ color: 0x0c0d12, metalness: 0.6, roughness: 0.55, ...base }),
    glow: new THREE.MeshBasicMaterial({ color: glow, toneMapped: false, ...base }),
    tip: new THREE.MeshBasicMaterial({ color: new THREE.Color(0xc7ff4a).multiplyScalar(2.4), toneMapped: false, ...base }),
  };
}

function addHumanFinger(spec, joints, mat, nailMat) {
  spec.len.forEach((len, k) => {
    const r = spec.r * (1 - 0.1 * k);
    const seg = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(0.02, len - r * 0.9), 8, 16), mat);
    seg.position.y = len / 2;
    seg.scale.z = 0.9;
    joints[k].add(seg);
    const knuckle = new THREE.Mesh(new THREE.SphereGeometry(r * 1.07, 16, 12), mat);
    knuckle.scale.z = 0.92;
    joints[k].add(knuckle);
    if (k === 2) {
      const nail = new THREE.Mesh(new THREE.SphereGeometry(r * 0.72, 14, 10), nailMat);
      nail.scale.set(0.9, 1.25, 0.28);
      nail.position.set(0, len * 0.62, -r * 0.78);
      joints[k].add(nail);
    }
  });
}

function addRobotFinger(spec, joints, M) {
  spec.len.forEach((len, k) => {
    const r = spec.r * (1 - 0.08 * k);
    const w = r * 1.95;
    const shell = new THREE.Mesh(new RoundedBoxGeometry(w, len * 0.74, w * 0.92, 3, r * 0.32), M.shell);
    shell.position.y = len * 0.54;
    joints[k].add(shell);
    // light plate on the back of the finger
    const plate = new THREE.Mesh(new RoundedBoxGeometry(w * 0.66, len * 0.5, w * 0.2, 2, r * 0.08), M.plate);
    plate.position.set(0, len * 0.54, -w * 0.42);
    joints[k].add(plate);
    // tendon strip on the palm side
    const tendon = new THREE.Mesh(new THREE.BoxGeometry(w * 0.12, len * 0.6, w * 0.06), M.glow);
    tendon.position.set(0, len * 0.54, w * 0.47);
    joints[k].add(tendon);
    // axle
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.02, r * 1.02, w * 1.12, 20), M.joint);
    axle.rotation.z = Math.PI / 2;
    joints[k].add(axle);
    for (const side of [-1, 1]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.5, r * 0.5, w * 0.06, 16), M.glow);
      cap.rotation.z = Math.PI / 2;
      cap.position.x = side * w * 0.58;
      joints[k].add(cap);
    }
    if (k === 2) {
      const pad = new THREE.Mesh(new THREE.SphereGeometry(r * 0.62, 14, 10), M.tip);
      pad.position.y = len * 0.94;
      pad.scale.set(1, 0.8, 0.9);
      joints[k].add(pad);
    }
  });
}

/**
 * @param {"human"|"robot"} kind
 * @param {{clip?: THREE.Plane[]}} [opts]
 */
export function createHand(kind, opts = {}) {
  if (handMeshReady()) return createMeshHand(kind, opts.clip, POSES.relaxed);
  const group = new THREE.Group();
  const clip = opts.clip;
  const fingers = [];
  const human = kind === "human";
  const skin = human ? skinMaterial(clip) : null;
  const nail = human ? new THREE.MeshStandardMaterial({ color: 0xf2cdbb, roughness: 0.32, clippingPlanes: clip || null }) : null;
  const M = human ? null : robotMaterials(clip);

  // palm
  if (human) {
    const palm = new THREE.Mesh(new RoundedBoxGeometry(0.94, 1.04, 0.28, 6, 0.14), skin);
    palm.position.y = 0.52;
    group.add(palm);
    const thenar = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 16), skin);
    thenar.scale.set(0.82, 1.3, 0.62);
    thenar.position.set(-0.3, 0.36, 0.09);
    group.add(thenar);
    const heel = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 16), skin);
    heel.scale.set(1.3, 0.7, 0.55);
    heel.position.set(0.08, 0.16, 0.05);
    group.add(heel);
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.42, 3.4, 28, 1), skin);
    forearm.scale.z = 0.72;
    forearm.position.y = -1.7;
    group.add(forearm);
    const wrist = new THREE.Mesh(new THREE.SphereGeometry(0.36, 22, 16), skin);
    wrist.scale.set(1.05, 0.9, 0.66);
    wrist.position.y = 0.0;
    group.add(wrist);
    // shirt cuff, so the arm reads as a person and not a mannequin
    const cloth = new THREE.MeshStandardMaterial({ color: 0x14161f, roughness: 0.92, clippingPlanes: clip || null });
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.58, 3.2, 28, 1), cloth);
    sleeve.scale.z = 0.8;
    sleeve.position.y = -2.5;
    group.add(sleeve);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.05, 10, 32), new THREE.MeshStandardMaterial({ color: 0xded8c8, roughness: 0.8, clippingPlanes: clip || null }));
    cuff.rotation.x = Math.PI / 2;
    cuff.scale.y = 0.8;
    cuff.position.y = -0.9;
    group.add(cuff);
  } else {
    const palm = new THREE.Mesh(new RoundedBoxGeometry(0.96, 1.02, 0.3, 4, 0.07), M.shell);
    palm.position.y = 0.52;
    group.add(palm);
    const back = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.72, 0.06, 2, 0.03), M.plate);
    back.position.set(0, 0.56, -0.17);
    group.add(back);
    for (const z of [-0.205, 0.16]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.022, 10, 40), M.glow);
      ring.position.set(0, 0.56, z);
      group.add(ring);
    }
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.34, 24), M.tip);
    core.rotation.x = Math.PI / 2;
    core.position.set(0, 0.56, 0);
    group.add(core);
    const wrist = new THREE.Mesh(new THREE.SphereGeometry(0.3, 22, 16), M.joint);
    wrist.position.y = -0.06;
    group.add(wrist);
    const wristRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.025, 10, 40), M.glow);
    wristRing.rotation.x = Math.PI / 2;
    wristRing.position.y = -0.28;
    group.add(wristRing);
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.44, 3.4, 10, 1), M.shell);
    forearm.position.y = -2.0;
    group.add(forearm);
    const armPlate = new THREE.Mesh(new RoundedBoxGeometry(0.5, 2.3, 0.12, 2, 0.05), M.plate);
    armPlate.position.set(0, -1.75, -0.36);
    group.add(armPlate);
    for (const x of [-0.36, 0.36]) {
      const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.5, 10), M.plate);
      piston.position.set(x, -0.95, 0.12);
      group.add(piston);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 2.0, 0.03), M.glow);
      strip.position.set(x * 0.92, -2.1, 0.26);
      group.add(strip);
    }
  }

  // fingers
  for (const spec of FINGERS) {
    const root = new THREE.Group();
    root.position.set(spec.x, spec.y, spec.z);
    root.rotation.set(0, spec.roll, spec.splay);
    group.add(root);
    const joints = [];
    let parent = root;
    spec.len.forEach((len, k) => {
      const j = new THREE.Group();
      if (k > 0) j.position.y = spec.len[k - 1];
      parent.add(j);
      joints.push(j);
      parent = j;
    });
    const tip = new THREE.Object3D();
    tip.position.y = spec.len[2];
    joints[2].add(tip);
    if (human) addHumanFinger(spec, joints, skin, nail);
    else addRobotFinger(spec, joints, M);
    fingers.push({ name: spec.name, root, joints, tip, curl: 0, baseSplay: spec.splay });
  }

  const palmAnchor = new THREE.Object3D();
  palmAnchor.position.set(0, 0.56, 0.2);
  group.add(palmAnchor);

  const api = {
    kind,
    group,
    fingers,
    palmAnchor,
    materials: human ? { skin, nail } : M,
    /** Set one finger's curl, 0 (straight) to 1 (closed). */
    setCurl(i, c) {
      const f = fingers[i];
      f.curl = c;
      const max = i === 0 ? THUMB_CURL : CURL;
      f.joints.forEach((j, k) => (j.rotation.x = c * max[k]));
    },
    /** Blend toward a pose (array of 5 curls). */
    setPose(pose, blend = 1) {
      for (let i = 0; i < 5; i++) api.setCurl(i, fingers[i].curl + (pose[i] - fingers[i].curl) * blend);
    },
    /** Small living motion so a held pose never looks frozen. */
    breathe(t, amount = 0.03) {
      for (let i = 0; i < 5; i++) {
        const f = fingers[i];
        const wob = Math.sin(t * 1.3 + i * 1.7) * amount;
        const max = i === 0 ? THUMB_CURL : CURL;
        f.joints.forEach((j, k) => (j.rotation.x = (f.curl + wob) * max[k]));
      }
    },
    tipWorld(i, out) {
      return fingers[i].tip.getWorldPosition(out);
    },
    anchorWorld(name, out) {
      if (name === "palm") return palmAnchor.getWorldPosition(out);
      const f = fingers.find((x) => x.name === name);
      return f.tip.getWorldPosition(out);
    },
  };
  api.setPose(POSES.relaxed);
  return api;
}

/**
 * The hybrid: one skeleton rendered twice and cut along a moving plane,
 * skin on one side, machine on the other.
 */
export function createHybridHand() {
  const plane = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0);
  const inverse = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
  const human = createHand("human", { clip: [inverse] });
  const robot = createHand("robot", { clip: [plane] });
  const group = new THREE.Group();
  group.add(human.group, robot.group);

  // glowing seam sheet at the cut
  const seam = new THREE.Mesh(
    new THREE.PlaneGeometry(0.012, 5.4),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0xc7ff4a).multiplyScalar(2.5), toneMapped: false, transparent: true, opacity: 0.9, depthTest: false })
  );
  seam.position.y = 0.2;
  seam.renderOrder = 5;
  group.add(seam);

  const n = new THREE.Vector3();
  const p = new THREE.Vector3();
  return {
    group,
    human,
    robot,
    setPose(pose, blend) {
      human.setPose(pose, blend);
      robot.setPose(pose, blend);
    },
    breathe(t, a) {
      human.breathe(t, a);
      robot.breathe(t, a);
    },
    /** Move the cut. `x` is in the hand's local space. Call after transforms update. */
    setSeam(x) {
      seam.position.x = x;
      group.updateWorldMatrix(true, false);
      n.set(1, 0, 0).transformDirection(group.matrixWorld);
      p.set(x, 0, 0).applyMatrix4(group.matrixWorld);
      plane.setFromNormalAndCoplanarPoint(n, p);
      inverse.setFromNormalAndCoplanarPoint(n.clone().negate(), p);
    },
    anchorWorld(name, out) {
      return human.anchorWorld(name, out);
    },
  };
}
