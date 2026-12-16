// Guardians of Arcana — revamped enemies and animal shopkeepers.
import * as THREE from "three";
import { M, basic, put, rawPut, glowSprite } from "./characters.js";

const TAU = Math.PI * 2;

function eye(parent, pos, r, irisColor, opts = {}) {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  if (opts.rot) g.rotation.set(opts.rot[0] || 0, opts.rot[1] || 0, opts.rot[2] || 0);
  parent.add(g);
  put(g, new THREE.SphereGeometry(r, 12, 9), M(0xf2eee2, { roughness: 0.35 }), [0, 0, 0], [0, 0, 0], [1, 1, 0.72]);
  put(g, new THREE.SphereGeometry(r * 0.62, 10, 8), M(irisColor, { roughness: 0.25 }), [0, 0, r * 0.55], [0, 0, 0], [1, 1, 0.42]);
  put(g, new THREE.SphereGeometry(r * 0.34, 8, 6), basic(0x0a0808), [0, 0, r * 0.82], [0, 0, 0], [1, 1, 0.35]);
  const hi = new THREE.Mesh(new THREE.SphereGeometry(r * 0.16, 5, 4), basic(0xffffff));
  hi.position.set(r * 0.2, r * 0.22, r * 0.95);
  g.add(hi);
  return g;
}

function glowEye(parent, pos, r, color, opts = {}) {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  if (opts.rot) g.rotation.set(opts.rot[0] || 0, opts.rot[1] || 0, opts.rot[2] || 0);
  parent.add(g);
  put(g, new THREE.SphereGeometry(r * 1.25, 10, 8), M(0x120c16, { roughness: 0.8 }), [0, 0, -r * 0.15], [0, 0, 0], [1, 1, 0.55]);
  put(g, new THREE.SphereGeometry(r, 10, 8), basic(color), [0, 0, r * 0.18], [0, 0, 0], [1, 1, 0.5]);
  put(g, new THREE.SphereGeometry(r * 0.38, 7, 5), basic(0x1a0a1a), [0, 0, r * 0.62], [0, 0, 0], [1, 1, 0.35]);
  return g;
}

function paw(parent, mat, pos, r = 0.07) {
  const p = new THREE.Group();
  p.position.set(pos[0], pos[1], pos[2]);
  parent.add(p);
  put(p, new THREE.SphereGeometry(r, 10, 8), mat, [0, 0, 0], [0, 0, 0], [1.0, 0.8, 1.15]);
  for (let i = 0; i < 3; i++) {
    put(p, new THREE.SphereGeometry(r * 0.32, 6, 5), mat, [-r * 0.55 + i * r * 0.55, -r * 0.35, r * 0.75], [0, 0, 0], [1, 0.8, 1.1]);
  }
  return p;
}

/* ============================ ENEMIES ============================ */

export function createBlightling() {
  const group = new THREE.Group();
  const chitin = new THREE.MeshStandardMaterial({ color: 0x2e2238, emissive: 0x3a1a5a, emissiveIntensity: 0.35, roughness: 0.5, metalness: 0.15 });
  const chitinLight = M(0x4a3558, { roughness: 0.45, metalness: 0.1 });
  const belly = M(0x5a4a3a, { roughness: 0.95 });
  const dark = M(0x1c1424, { roughness: 0.85 });
  const glowMat = new THREE.MeshStandardMaterial({ color: 0x9a5cff, emissive: 0x7a2cff, emissiveIntensity: 1.1, roughness: 0.4 });
  const body = new THREE.Group();
  body.position.y = 0.42;
  group.add(body);

  // segmented abdomen
  put(body, new THREE.SphereGeometry(0.34, 18, 14), chitin, [0, 0, -0.2], [0, 0, 0], [1.0, 0.78, 1.25]);
  put(body, new THREE.SphereGeometry(0.3, 16, 12), chitinLight, [0, 0.02, -0.34], [0, 0, 0], [0.95, 0.72, 1.0]);
  put(body, new THREE.SphereGeometry(0.24, 14, 10), chitin, [0, 0.02, -0.46], [0, 0, 0], [0.9, 0.68, 0.9]);
  for (const z of [-0.12, -0.28, -0.42]) put(body, new THREE.TorusGeometry(0.3, 0.018, 5, 18), dark, [0, 0, z], [Math.PI / 2, 0, 0], [1, 1, 0.8]);
  put(body, new THREE.SphereGeometry(0.28, 16, 12), chitinLight, [0, 0.04, 0.16], [0, 0, 0], [0.95, 0.85, 0.9]);

  // wing cases with ridges
  for (const s of [-1, 1]) {
    const ely = new THREE.Group();
    ely.position.set(s * 0.13, 0.16, -0.16);
    ely.rotation.set(0.15, s * 0.15, s * 0.25);
    body.add(ely);
    put(ely, new THREE.SphereGeometry(0.3, 16, 12, 0, Math.PI, 0, Math.PI * 0.62), chitin, [0, 0, 0], [0, 0, 0], [0.85, 0.55, 1.35]);
    for (let k = 0; k < 3; k++) put(ely, new THREE.TorusGeometry(0.22, 0.012, 4, 12, Math.PI), dark, [0, 0.02, -0.12 + k * 0.14], [0, 0, 0], [1, 1, 0.6]);
  }
  for (const [x, y, z, r] of [[-0.16, 0.28, -0.12, 0.07], [0.16, 0.28, -0.12, 0.07], [0, 0.3, -0.3, 0.09]]) {
    const sac = put(body, new THREE.SphereGeometry(r, 10, 8), glowMat, [x, y, z]);
    sac.castShadow = false;
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.4;
    put(body, new THREE.ConeGeometry(0.045, 0.22 + (i % 2) * 0.08, 5), dark, [Math.cos(a) * 0.3, 0.12 + (i % 2) * 0.1, -0.2 + Math.sin(a) * 0.32], [Math.sin(a) * 0.7, a, -Math.cos(a) * 0.7]);
  }

  // head, mandibles and antennae
  const head = new THREE.Group();
  head.position.set(0, 0.02, 0.4);
  body.add(head);
  put(head, new THREE.SphereGeometry(0.2, 14, 10), chitinLight, [0, 0, 0], [0, 0, 0], [0.9, 0.8, 0.9]);
  put(head, new THREE.SphereGeometry(0.13, 12, 8), dark, [0, -0.06, 0.1], [0, 0, 0], [1, 0.65, 0.9]);
  const mandibles = [];
  for (const s of [-1, 1]) {
    const m = new THREE.Group();
    m.position.set(s * 0.1, -0.06, 0.16);
    head.add(m);
    put(m, new THREE.ConeGeometry(0.045, 0.22, 6), dark, [s * 0.04, -0.02, 0.08], [1.2, 0, -s * 0.45]);
    put(m, new THREE.ConeGeometry(0.025, 0.12, 5), chitinLight, [s * 0.02, -0.06, 0.16], [1.4, 0, s * 0.3]);
    mandibles.push(m);
    const ant = new THREE.Group();
    ant.position.set(s * 0.09, 0.12, 0.1);
    head.add(ant);
    put(ant, new THREE.CylinderGeometry(0.012, 0.018, 0.3, 5), dark, [s * 0.04, 0.12, 0.08], [0.5, 0, -s * 0.35]);
    put(ant, new THREE.SphereGeometry(0.025, 6, 5), glowMat, [s * 0.1, 0.26, 0.16]);
    glowEye(head, [s * 0.11, 0.05, 0.16], 0.045, 0xe0b0ff, { rot: [0, s * 0.25, 0] });
    glowEye(head, [s * 0.06, 0.13, 0.13], 0.025, 0xd0a0ff, { rot: [0, s * 0.15, 0] });
  }

  // six jointed legs
  const legs = [];
  for (const side of [-1, 1]) {
    for (let row = 0; row < 3; row++) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.24, -0.02, 0.2 - row * 0.2);
      body.add(hip);
      put(hip, new THREE.CylinderGeometry(0.028, 0.035, 0.26, 6), dark, [side * 0.1, -0.1, 0], [0, 0, side * 0.9]);
      const knee = new THREE.Group();
      knee.position.set(side * 0.22, -0.2, 0);
      hip.add(knee);
      put(knee, new THREE.CylinderGeometry(0.02, 0.028, 0.28, 6), chitinLight, [0, -0.12, 0], [0, 0, -side * 0.35]);
      put(knee, new THREE.ConeGeometry(0.025, 0.1, 5), dark, [0, -0.28, 0.02], [Math.PI, 0, 0]);
      legs.push({ hip, knee, side, row });
    }
  }
  const glow = glowSprite(0x9a5cff, 1.2, group);
  glow.position.y = 0.45;
  let t = Math.random() * 10, flashT = 0;
  return {
    group, type: "blightling", radius: 0.5, height: 1.0,
    update(dt, moving = false) {
      t += dt;
      if (flashT > 0) { flashT -= dt; chitin.emissiveIntensity = 3.2; }
      else chitin.emissiveIntensity = 0.35 + Math.sin(t * 3) * 0.1;
      const gait = t * (moving ? 10 : 2.4);
      body.position.y = 0.42 + Math.abs(Math.sin(gait)) * (moving ? 0.035 : 0.008);
      body.rotation.z = Math.sin(gait * 0.5) * 0.04;
      head.rotation.y = Math.sin(t * 1.4) * 0.12;
      mandibles[0].rotation.y = Math.sin(t * 6) * 0.18;
      mandibles[1].rotation.y = -Math.sin(t * 6) * 0.18;
      for (const l of legs) {
        const ph = gait + (l.row + (l.side > 0 ? 0 : 1)) * Math.PI;
        l.hip.rotation.x = Math.sin(ph) * (moving ? 0.5 : 0.06);
        l.knee.rotation.x = Math.max(0, Math.sin(ph + 0.9)) * (moving ? 0.4 : 0.04);
      }
      glowMat.emissiveIntensity = 1.0 + Math.sin(t * 3.4) * 0.25;
      glow.scale.setScalar(1.1 + Math.sin(t * 4) * 0.15);
    },
    hit() { flashT = 0.12; },
  };
}

export function createGloomHound() {
  const group = new THREE.Group();
  const fur = new THREE.MeshStandardMaterial({ color: 0x2a2234, emissive: 0x2a1640, emissiveIntensity: 0.35, roughness: 0.95 });
  const furLight = M(0x4a3d58, { roughness: 0.95 });
  const dark = M(0x16121c, { roughness: 0.9 });
  const clawMat = M(0x0e0c12, { roughness: 0.6 });
  const tooth = M(0xe8e0d0, { roughness: 0.5 });
  const glowMat = new THREE.MeshStandardMaterial({ color: 0x7a4cff, emissive: 0x6a2cff, emissiveIntensity: 1.0, roughness: 0.5 });
  const body = new THREE.Group();
  body.position.y = 0.78;
  group.add(body);

  // torso and belly
  put(body, new THREE.SphereGeometry(0.34, 18, 14), fur, [0, 0.02, 0.28], [0, 0, 0], [1.0, 1.05, 1.15]);
  put(body, new THREE.CapsuleGeometry(0.25, 0.5, 5, 12), fur, [0, 0, -0.05], [Math.PI / 2, 0, 0], [1.0, 1.0, 0.95]);
  put(body, new THREE.SphereGeometry(0.3, 16, 12), fur, [0, 0, -0.4], [0, 0, 0], [1.0, 1.05, 1.1]);
  put(body, new THREE.SphereGeometry(0.24, 14, 10), furLight, [0, -0.14, 0.02], [0, 0, 0], [0.9, 0.55, 1.6]);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    put(body, new THREE.ConeGeometry(0.09, 0.28, 5), i % 2 ? furLight : fur, [Math.cos(a) * 0.3, 0.18 + Math.sin(a) * 0.12, 0.42], [0.9, a, 0]);
  }
  const neck = new THREE.Group();
  neck.position.set(0, 0.2, 0.48);
  body.add(neck);
  put(neck, new THREE.CapsuleGeometry(0.2, 0.22, 4, 10), fur, [0, 0.08, 0.08], [0.55, 0, 0]);

  // head and jaw
  const head = new THREE.Group();
  head.position.set(0, 0.28, 0.68);
  body.add(head);
  put(head, new THREE.SphereGeometry(0.25, 16, 12), fur, [0, 0, 0], [0, 0, 0], [1.0, 0.92, 1.12]);
  put(head, new THREE.SphereGeometry(0.17, 14, 10), furLight, [0, -0.06, 0.22], [0, 0, 0], [0.95, 0.72, 1.25]);
  put(head, new THREE.SphereGeometry(0.07, 10, 8), dark, [0, -0.04, 0.42], [0, 0, 0], [1.1, 0.8, 0.8]);
  const jaw = new THREE.Group();
  jaw.position.set(0, -0.12, 0.16);
  head.add(jaw);
  put(jaw, new THREE.SphereGeometry(0.12, 12, 8), furLight, [0, -0.03, 0.14], [0, 0, 0], [0.9, 0.45, 1.35]);
  put(jaw, new THREE.SphereGeometry(0.055, 8, 6), dark, [0, -0.02, 0.27], [0, 0, 0], [1.1, 0.5, 0.7]);
  for (const s of [-1, 1]) {
    put(jaw, new THREE.ConeGeometry(0.018, 0.07, 5), tooth, [s * 0.07, 0.02, 0.2], [0.2, 0, 0]);
    put(head, new THREE.ConeGeometry(0.022, 0.09, 5), tooth, [s * 0.08, -0.09, 0.3], [Math.PI, 0, 0]);
    const ear = new THREE.Group();
    ear.position.set(s * 0.15, 0.2, -0.02);
    head.add(ear);
    put(ear, new THREE.ConeGeometry(0.09, 0.26, 6), fur, [0, 0.1, 0], [0.15, 0, s * 0.25]);
    put(ear, new THREE.ConeGeometry(0.05, 0.18, 5), furLight, [0, 0.09, 0.025], [0.15, 0, s * 0.25]);
    put(head, new THREE.BoxGeometry(0.11, 0.035, 0.06), dark, [s * 0.12, 0.12, 0.2], [0, 0, s * 0.25]);
    glowEye(head, [s * 0.12, 0.06, 0.21], 0.042, 0xd0a0ff, { rot: [0, s * 0.25, 0] });
  }
  for (let i = 0; i < 6; i++) {
    put(body, new THREE.ConeGeometry(0.055, 0.22 + (i % 2) * 0.08, 5), dark, [0, 0.32 - i * 0.015, 0.38 - i * 0.16], [0.5, 0, 0]);
  }

  // four jointed legs with paws and claws
  const legs = [];
  for (const side of [-1, 1]) {
    for (let front = 0; front < 2; front++) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.22, -0.12, front ? 0.3 : -0.38);
      body.add(hip);
      put(hip, new THREE.CapsuleGeometry(0.075, 0.22, 4, 8), fur, [0, -0.16, 0], [0.08, 0, side * 0.05]);
      const knee = new THREE.Group();
      knee.position.set(0, -0.32, 0);
      hip.add(knee);
      put(knee, new THREE.CapsuleGeometry(0.055, 0.2, 4, 8), furLight, [0, -0.14, 0.02], [-0.12, 0, 0]);
      const p = new THREE.Group();
      p.position.set(0, -0.28, 0.04);
      knee.add(p);
      put(p, new THREE.SphereGeometry(0.09, 10, 8), fur, [0, 0, 0.03], [0, 0, 0], [1.0, 0.55, 1.25]);
      for (let c = 0; c < 3; c++) put(p, new THREE.ConeGeometry(0.02, 0.07, 5), clawMat, [-0.045 + c * 0.045, -0.01, 0.14], [Math.PI / 2, 0, 0]);
      legs.push({ hip, knee, side, front });
    }
  }

  // tail and shadow wisps
  const tail = new THREE.Group();
  tail.position.set(0, 0.1, -0.68);
  body.add(tail);
  put(tail, new THREE.CapsuleGeometry(0.07, 0.28, 4, 8), fur, [0, -0.08, -0.16], [-0.9, 0, 0]);
  put(tail, new THREE.CapsuleGeometry(0.055, 0.26, 4, 8), furLight, [0, -0.2, -0.38], [-1.15, 0, 0]);
  put(tail, new THREE.ConeGeometry(0.09, 0.24, 6), fur, [0, -0.32, -0.56], [-1.35, 0, 0]);
  const wisps = [];
  for (let i = 0; i < 4; i++) {
    const w = put(body, new THREE.TetrahedronGeometry(0.05, 0), glowMat, [Math.cos(i * 1.7) * 0.35, 0.35 + (i % 2) * 0.15, -0.1 - i * 0.12]);
    w.castShadow = false;
    w.userData.keep = true;
    wisps.push(w);
  }
  const glow = glowSprite(0x7a4cff, 1.5, group);
  glow.position.set(0, 0.75, 0);
  let t = Math.random() * 10, flashT = 0;
  return {
    group, type: "hound", radius: 0.8, height: 1.4,
    update(dt, moving = false) {
      t += dt;
      if (flashT > 0) { flashT -= dt; fur.emissiveIntensity = 3; }
      else fur.emissiveIntensity = 0.3 + Math.sin(t * 2.4) * 0.08;
      const gait = t * (moving ? 10 : 2.4);
      body.position.y = 0.78 + Math.abs(Math.sin(gait)) * (moving ? 0.035 : 0.008);
      body.rotation.z = Math.sin(gait) * (moving ? 0.025 : 0.008);
      head.position.y = 0.28 + Math.sin(t * 1.8) * 0.015;
      head.rotation.x = -0.04 + Math.sin(t * 1.2) * 0.03;
      jaw.rotation.x = 0.06 + (moving ? 0.16 : 0) + Math.sin(t * 3.2) * 0.03;
      tail.rotation.y = Math.sin(t * 3.6) * 0.35;
      tail.rotation.x = Math.sin(t * 2.1) * 0.08;
      for (const l of legs) {
        const ph = gait + ((l.front && l.side > 0) || (!l.front && l.side < 0) ? 0 : Math.PI);
        l.hip.rotation.x = Math.sin(ph) * (moving ? 0.55 : 0.05);
        l.knee.rotation.x = Math.max(0, Math.sin(ph + 0.8)) * (moving ? 0.45 : 0.04);
      }
      glowMat.emissiveIntensity = 0.9 + Math.sin(t * 3.1) * 0.25;
      for (let i = 0; i < wisps.length; i++) {
        wisps[i].position.y = 0.35 + (i % 2) * 0.15 + Math.sin(t * 1.8 + i) * 0.06;
        wisps[i].rotation.y += dt * 1.2;
      }
      glow.scale.setScalar(1.5 + Math.sin(t * 3) * 0.18);
    },
    hit() { flashT = 0.12; },
  };
}

export function createThornWisp() {
  const group = new THREE.Group();
  const bark = M(0x2a2036, { roughness: 0.9 });
  const barkLight = M(0x4a3a5a, { roughness: 0.85 });
  const leafMat = M(0x3a5a4a, { roughness: 0.8, side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
  const orbMat = new THREE.MeshStandardMaterial({ color: 0x6a3a80, emissive: 0x9a4cc0, emissiveIntensity: 1.5, roughness: 0.35 });
  const wingMat = new THREE.MeshStandardMaterial({ color: 0x8a6ab0, emissive: 0x6a3a9a, emissiveIntensity: 0.45, transparent: true, opacity: 0.42, side: THREE.DoubleSide, roughness: 0.5 });
  const eyeWhite = M(0xf0e4ff, { roughness: 0.3 });
  const iris = M(0x9a4cc0, { roughness: 0.25, emissive: 0x6a2a9a, emissiveIntensity: 0.8 });
  const pupil = basic(0x1a0a20);
  const body = new THREE.Group();
  body.position.y = 1.0;
  group.add(body);

  put(body, new THREE.IcosahedronGeometry(0.22, 1), orbMat, [0, 0, 0]);
  put(body, new THREE.SphereGeometry(0.12, 12, 9), new THREE.MeshBasicMaterial({ color: 0xe0b0ff }), [0, 0, 0]);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    put(body, new THREE.TorusGeometry(0.34, 0.022, 5, 14, Math.PI * 1.15), bark, [0, 0, 0], [0, a, Math.PI * 0.42]);
    for (let k = 0; k < 3; k++) {
      const ang = (k / 3) * TAU + a;
      put(body, new THREE.ConeGeometry(0.035, 0.18, 5), barkLight, [Math.cos(ang) * 0.36, Math.sin(ang * 1.3) * 0.18, Math.sin(ang) * 0.36], [Math.sin(ang) * 0.8, ang, -Math.cos(ang) * 0.8]);
    }
  }
  put(body, new THREE.TorusGeometry(0.35, 0.025, 5, 20), bark, [0, 0.02, 0], [Math.PI / 2, 0, 0]);
  put(body, new THREE.TorusGeometry(0.28, 0.02, 5, 18), barkLight, [0, 0.22, 0], [Math.PI / 2, 0, 0]);

  const eyeGroup = new THREE.Group();
  eyeGroup.position.set(0, 0.02, 0.22);
  body.add(eyeGroup);
  put(eyeGroup, new THREE.SphereGeometry(0.15, 16, 12), M(0x1a1020, { roughness: 0.8 }), [0, 0, -0.02], [0, 0, 0], [1.05, 0.9, 0.55]);
  put(eyeGroup, new THREE.SphereGeometry(0.12, 16, 12), eyeWhite, [0, 0, 0.02], [0, 0, 0], [1, 0.88, 0.55]);
  put(eyeGroup, new THREE.SphereGeometry(0.07, 12, 10), iris, [0, 0, 0.075], [0, 0, 0], [1, 1, 0.4]);
  put(eyeGroup, new THREE.SphereGeometry(0.035, 8, 6), pupil, [0, 0, 0.105], [0, 0, 0], [0.8, 1.2, 0.35]);
  put(eyeGroup, new THREE.SphereGeometry(0.018, 6, 5), basic(0xffffff), [0.035, 0.035, 0.12]);

  const wings = [];
  for (const side of [-1, 1]) {
    for (let k = 0; k < 2; k++) {
      const w = new THREE.Group();
      w.position.set(side * 0.16, 0.1 - k * 0.16, -0.06);
      w.rotation.set(0.1, side * 0.4, side * (0.35 + k * 0.25));
      body.add(w);
      put(w, new THREE.SphereGeometry(0.2, 12, 8), wingMat, [side * 0.22, 0.02, 0], [0, 0, side * 0.2], [1.5, 0.16, 0.8]);
      put(w, new THREE.CylinderGeometry(0.008, 0.012, 0.42, 5), barkLight, [side * 0.22, 0.02, 0], [0, 0, side * 1.25]);
      wings.push({ group: w, side, k });
    }
  }
  const tendrils = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.4;
    const tr = new THREE.Group();
    tr.position.set(Math.cos(a) * 0.16, -0.22, Math.sin(a) * 0.16);
    body.add(tr);
    put(tr, new THREE.CylinderGeometry(0.012, 0.02, 0.34, 5), bark, [0, -0.17, 0], [0.1, 0, Math.cos(a) * 0.2]);
    put(tr, new THREE.ConeGeometry(0.035, 0.12, 5), leafMat, [0, -0.36, 0], [0, 0, 0], [0.8, 1, 0.4]);
    tendrils.push({ group: tr, a });
  }
  const spores = [];
  for (let i = 0; i < 5; i++) {
    const s = put(body, new THREE.TetrahedronGeometry(0.035, 0), new THREE.MeshBasicMaterial({ color: 0xd0a0ff }), [Math.cos(i * 1.3) * 0.45, Math.sin(i * 1.7) * 0.2, Math.sin(i * 1.3) * 0.45]);
    s.castShadow = false;
    s.userData.keep = true;
    spores.push(s);
  }
  const glow = glowSprite(0xb060e0, 1.6, group);
  glow.position.y = 1.0;
  let t = Math.random() * 10, flashT = 0;
  return {
    group, type: "wisp", radius: 0.5, height: 1.4,
    update(dt) {
      t += dt;
      if (flashT > 0) { flashT -= dt; orbMat.emissiveIntensity = 3.4; }
      else orbMat.emissiveIntensity = 1.4 + Math.sin(t * 3.4) * 0.3;
      body.position.y = 1.0 + Math.sin(t * 1.6) * 0.08;
      body.rotation.y = Math.sin(t * 0.5) * 0.15;
      body.rotation.z = Math.sin(t * 0.9) * 0.04;
      eyeGroup.rotation.y = Math.sin(t * 0.8) * 0.22;
      eyeGroup.rotation.x = Math.sin(t * 0.6) * 0.08;
      for (const w of wings) w.group.rotation.z = w.side * (0.35 + w.k * 0.25) + Math.sin(t * 14 + w.k * 1.2) * 0.45;
      for (const tr of tendrils) tr.group.rotation.x = Math.sin(t * 1.8 + tr.a) * 0.18;
      for (let i = 0; i < spores.length; i++) {
        const a = t * 0.9 + i * 1.3;
        spores[i].position.set(Math.cos(a) * 0.45, Math.sin(t * 1.7 + i) * 0.2, Math.sin(a) * 0.45);
        spores[i].rotation.y += dt * 1.5;
      }
      glow.scale.setScalar(1.5 + Math.sin(t * 2.6) * 0.2);
    },
    hit() { flashT = 0.12; },
  };
}

export function createFenCrawler() {
  const group = new THREE.Group();
  const shell = new THREE.MeshStandardMaterial({ color: 0x2f4a32, emissive: 0x14260f, emissiveIntensity: 0.35, roughness: 0.42, metalness: 0.15 });
  const shellLight = M(0x4a6a42, { roughness: 0.45, metalness: 0.1 });
  const belly = M(0x3d3a26, { roughness: 0.95 });
  const dark = M(0x1a2218, { roughness: 0.8 });
  const mud = M(0x4a3a28, { roughness: 1 });
  const reed = M(0x6a7a3a, { roughness: 0.9 });
  const body = new THREE.Group();
  body.position.y = 0.42;
  group.add(body);

  put(body, new THREE.SphereGeometry(0.34, 18, 12), belly, [0, -0.08, -0.08], [0, 0, 0], [1.05, 0.5, 1.35]);
  for (const s of [-1, 1]) {
    const ely = new THREE.Group();
    ely.position.set(s * 0.15, 0.08, -0.1);
    ely.rotation.set(0.05, s * 0.08, s * 0.12);
    body.add(ely);
    put(ely, new THREE.SphereGeometry(0.36, 18, 14, 0, Math.PI, 0, Math.PI * 0.62), shell, [0, 0, 0], [0, 0, 0], [0.95, 0.62, 1.35]);
    for (let k = 0; k < 3; k++) put(ely, new THREE.TorusGeometry(0.27, 0.014, 5, 14, Math.PI), dark, [0, 0.02, -0.16 + k * 0.16], [0, 0, 0], [1, 1, 0.55]);
    put(ely, new THREE.SphereGeometry(0.1, 10, 7), mud, [s * 0.08, 0.16, -0.12], [0, 0, 0], [1.2, 0.35, 1.4]);
  }
  put(body, new THREE.CylinderGeometry(0.02, 0.02, 0.62, 6), dark, [0, 0.3, -0.1], [Math.PI / 2, 0, 0]);
  put(body, new THREE.SphereGeometry(0.3, 16, 12), shellLight, [0, 0.08, 0.26], [0, 0, 0], [1.0, 0.62, 0.85]);
  put(body, new THREE.TorusGeometry(0.29, 0.025, 5, 18), dark, [0, 0.02, 0.26], [Math.PI / 2, 0, 0], [1, 1, 0.85]);
  put(body, new THREE.ConeGeometry(0.07, 0.34, 8), dark, [0, 0.28, 0.48], [0.9, 0, 0]);
  put(body, new THREE.ConeGeometry(0.035, 0.18, 6), shellLight, [0, 0.38, 0.62], [1.0, 0, 0]);

  const head = new THREE.Group();
  head.position.set(0, 0, 0.5);
  body.add(head);
  put(head, new THREE.SphereGeometry(0.18, 14, 10), dark, [0, 0, 0], [0, 0, 0], [1.0, 0.8, 0.9]);
  put(head, new THREE.SphereGeometry(0.12, 12, 8), belly, [0, -0.06, 0.08], [0, 0, 0], [1, 0.6, 0.9]);
  const mandibles = [];
  for (const s of [-1, 1]) {
    const m = new THREE.Group();
    m.position.set(s * 0.09, -0.06, 0.14);
    head.add(m);
    put(m, new THREE.ConeGeometry(0.04, 0.2, 6), dark, [s * 0.03, -0.02, 0.08], [1.2, 0, -s * 0.5]);
    mandibles.push(m);
    const ant = new THREE.Group();
    ant.position.set(s * 0.08, 0.1, 0.08);
    head.add(ant);
    put(ant, new THREE.CylinderGeometry(0.01, 0.016, 0.28, 5), dark, [s * 0.04, 0.1, 0.08], [0.5, 0, -s * 0.4]);
    put(ant, new THREE.SphereGeometry(0.022, 6, 5), shellLight, [s * 0.1, 0.23, 0.16]);
    glowEye(head, [s * 0.13, 0.05, 0.08], 0.04, 0xb8ff8a, { rot: [0, s * 0.5, 0] });
  }

  const legs = [];
  for (const side of [-1, 1]) {
    for (let row = 0; row < 3; row++) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.28, -0.02, 0.26 - row * 0.24);
      body.add(hip);
      put(hip, new THREE.CylinderGeometry(0.03, 0.04, 0.28, 6), dark, [side * 0.12, -0.1, 0], [0, 0, side * 0.95]);
      const knee = new THREE.Group();
      knee.position.set(side * 0.24, -0.2, 0);
      hip.add(knee);
      put(knee, new THREE.CylinderGeometry(0.022, 0.03, 0.28, 6), shellLight, [0, -0.12, 0], [0, 0, -side * 0.35]);
      put(knee, new THREE.ConeGeometry(0.028, 0.1, 5), dark, [0, -0.28, 0.02], [Math.PI, 0, 0]);
      legs.push({ hip, knee, side, row });
    }
  }
  for (let i = 0; i < 3; i++) {
    const x = -0.12 + i * 0.12;
    put(body, new THREE.CylinderGeometry(0.012, 0.018, 0.34 + (i % 2) * 0.12, 5), reed, [x, 0.34, -0.28 + i * 0.1], [0.15, 0, (i - 1) * 0.2]);
    put(body, new THREE.ConeGeometry(0.035, 0.16, 5), reed, [x + 0.02, 0.54 + (i % 2) * 0.12, -0.25 + i * 0.1], [0.15, 0, (i - 1) * 0.2], [0.7, 1, 0.4]);
  }
  const drips = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.6;
    const d = put(body, new THREE.SphereGeometry(0.025, 6, 5), new THREE.MeshBasicMaterial({ color: 0x8fd8c8, transparent: true, opacity: 0.65 }), [Math.cos(a) * 0.28, -0.22, Math.sin(a) * 0.3], [0, 0, 0], [0.8, 1.4, 0.8]);
    d.castShadow = false;
    d.userData.keep = true;
    drips.push(d);
  }
  const glow = glowSprite(0x7fe06a, 1.1, group);
  glow.position.set(0, 0.36, 0.1);
  let t = Math.random() * 10, flashT = 0;
  return {
    group, type: "fencrawler", radius: 0.55, height: 0.9,
    update(dt, moving = false) {
      t += dt;
      if (flashT > 0) { flashT -= dt; shell.emissiveIntensity = 3; }
      else shell.emissiveIntensity = 0.3 + Math.sin(t * 2.6) * 0.08;
      const gait = t * (moving ? 9 : 2.2);
      body.position.y = 0.42 + Math.abs(Math.sin(gait)) * (moving ? 0.025 : 0.006);
      body.rotation.z = Math.sin(gait * 0.5) * 0.04;
      head.rotation.y = Math.sin(t * 1.2) * 0.16;
      mandibles[0].rotation.y = Math.sin(t * 5) * 0.16;
      mandibles[1].rotation.y = -Math.sin(t * 5) * 0.16;
      for (const l of legs) {
        const ph = gait + (l.row + (l.side > 0 ? 0 : 1)) * Math.PI;
        l.hip.rotation.x = Math.sin(ph) * (moving ? 0.45 : 0.05);
        l.knee.rotation.x = Math.max(0, Math.sin(ph + 0.9)) * (moving ? 0.35 : 0.03);
      }
      for (let i = 0; i < drips.length; i++) {
        const k = (t * 1.4 + i * 0.25) % 1;
        drips[i].position.y = -0.2 - k * 0.22;
        drips[i].material.opacity = 0.65 * (1 - k);
      }
      glow.scale.setScalar(1 + Math.sin(t * 2.4) * 0.12);
    },
    hit() { flashT = 0.12; },
  };
}

export function createAshWraith() {
  const group = new THREE.Group();
  const cloak = new THREE.MeshStandardMaterial({ color: 0x2a1c1c, emissive: 0x3a1508, emissiveIntensity: 0.35, roughness: 1, side: THREE.DoubleSide });
  const cloakDark = M(0x1a1212, { roughness: 1 });
  const charred = M(0x3a2a24, { roughness: 0.95 });
  const bone = M(0x3a2a22, { roughness: 0.8 });
  const ember = new THREE.MeshStandardMaterial({ color: 0xff9a5c, emissive: 0xff6a2c, emissiveIntensity: 2.4, roughness: 0.35 });
  const ash = M(0x5a4a44, { roughness: 1 });
  const body = new THREE.Group();
  body.position.y = 1.05;
  group.add(body);

  const strips = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU;
    const st = new THREE.Group();
    st.position.set(Math.cos(a) * 0.28, -0.35, Math.sin(a) * 0.28);
    body.add(st);
    put(st, new THREE.ConeGeometry(0.16, 0.85, 5), i % 2 ? cloak : cloakDark, [0, -0.35, 0], [Math.PI, 0, 0], [1, 1, 0.45]);
    put(st, new THREE.ConeGeometry(0.1, 0.35, 4), cloakDark, [0, -0.78, 0.02], [Math.PI, 0, 0], [1, 1, 0.4]);
    strips.push({ group: st, a });
  }
  put(body, new THREE.CylinderGeometry(0.24, 0.36, 0.72, 12, 1, true), cloak, [0, 0.12, 0]);
  put(body, new THREE.SphereGeometry(0.28, 14, 10), cloak, [0, 0.42, 0], [0, 0, 0], [1.0, 0.75, 0.85]);
  for (const s of [-1, 1]) {
    put(body, new THREE.SphereGeometry(0.18, 12, 8, 0, TAU, 0, Math.PI * 0.55), charred, [s * 0.3, 0.52, 0], [0, 0, s * 0.25], [1.2, 0.7, 1.0]);
    put(body, new THREE.ConeGeometry(0.06, 0.22, 5), charred, [s * 0.38, 0.62, -0.05], [0.2, 0, s * 0.5]);
  }
  const core = put(body, new THREE.IcosahedronGeometry(0.13, 1), ember, [0, 0.18, 0.22]);
  core.userData.keep = true;
  for (let i = 0; i < 3; i++) put(body, new THREE.TorusGeometry(0.17 - i * 0.02, 0.018, 5, 12, Math.PI * 0.8), bone, [0, 0.3 - i * 0.1, 0.2], [0, 0, Math.PI * 0.1]);

  const head = new THREE.Group();
  head.position.set(0, 0.68, 0.02);
  body.add(head);
  put(head, new THREE.SphereGeometry(0.25, 16, 12, 0, TAU, 0, Math.PI * 0.78), cloak, [0, 0.02, -0.02], [0.08, 0, 0], [1.0, 1.08, 1.05]);
  put(head, new THREE.ConeGeometry(0.18, 0.36, 7), cloakDark, [0, 0.22, -0.12], [-0.55, 0, 0]);
  put(head, new THREE.SphereGeometry(0.17, 14, 10), bone, [0, -0.02, 0.06], [0, 0, 0], [0.9, 1.05, 0.8]);
  put(head, new THREE.SphereGeometry(0.12, 12, 8), M(0x120a08, { roughness: 1 }), [0, -0.04, 0.16], [0, 0, 0], [1, 0.9, 0.55]);
  put(head, new THREE.SphereGeometry(0.08, 10, 7), bone, [0, -0.13, 0.12], [0, 0, 0], [1.0, 0.55, 0.8]);
  for (const s of [-1, 1]) {
    glowEye(head, [s * 0.07, 0, 0.2], 0.035, 0xffd2a0, { rot: [0, s * 0.2, 0] });
    put(head, new THREE.BoxGeometry(0.08, 0.02, 0.03), bone, [s * 0.07, 0.06, 0.19], [0, 0, s * 0.2]);
    put(head, new THREE.ConeGeometry(0.02, 0.08, 5), bone, [s * 0.07, -0.1, 0.19], [Math.PI, 0, 0]);
  }
  put(head, new THREE.BoxGeometry(0.09, 0.025, 0.03), ember, [0, -0.13, 0.19]);

  const arms = [];
  for (const s of [-1, 1]) {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * 0.32, 0.42, 0);
    body.add(shoulder);
    put(shoulder, new THREE.CylinderGeometry(0.07, 0.1, 0.34, 8), cloak, [s * 0.04, -0.17, 0.04], [0.15, 0, s * 0.25]);
    const elbow = new THREE.Group();
    elbow.position.set(s * 0.08, -0.34, 0.08);
    shoulder.add(elbow);
    put(elbow, new THREE.CylinderGeometry(0.05, 0.075, 0.3, 8), cloakDark, [0, -0.15, 0.04], [0.25, 0, 0]);
    const hand = new THREE.Group();
    hand.position.set(0, -0.32, 0.1);
    elbow.add(hand);
    put(hand, new THREE.SphereGeometry(0.055, 8, 6), bone, [0, 0, 0], [0, 0, 0], [0.9, 0.8, 1.1]);
    for (let f = 0; f < 4; f++) put(hand, new THREE.CapsuleGeometry(0.012, 0.06, 3, 5), bone, [-0.035 + f * 0.023, -0.07, 0.03], [0.5, 0, (f - 1.5) * 0.12]);
    put(hand, new THREE.CapsuleGeometry(0.013, 0.045, 3, 5), bone, [s * 0.05, -0.02, 0.04], [0.4, 0, s * 0.8]);
    arms.push({ shoulder, elbow, hand, side: s });
  }
  const motes = [];
  for (let i = 0; i < 9; i++) {
    const a = Math.random() * TAU;
    const r = 0.3 + Math.random() * 0.35;
    const m = put(body, new THREE.TetrahedronGeometry(0.03 + Math.random() * 0.025), ember, [Math.cos(a) * r, -0.4 + Math.random() * 1.0, Math.sin(a) * r]);
    m.castShadow = false;
    m.userData.keep = true;
    motes.push({ mesh: m, base: m.position.clone(), phase: Math.random() * 10, amp: 0.08 + Math.random() * 0.12 });
  }
  const flakes = [];
  for (let i = 0; i < 6; i++) {
    const a = Math.random() * TAU;
    const f = put(body, new THREE.TetrahedronGeometry(0.025, 0), ash, [Math.cos(a) * 0.4, -0.2 + Math.random() * 0.8, Math.sin(a) * 0.4]);
    f.castShadow = false;
    f.userData.keep = true;
    flakes.push({ mesh: f, base: f.position.clone(), phase: Math.random() * 10 });
  }
  const glow = glowSprite(0xff8a4c, 1.7, group);
  glow.position.y = 0.85;
  let t = Math.random() * 10, flashT = 0;
  return {
    group, type: "ashwraith", radius: 0.6, height: 2.0,
    update(dt) {
      t += dt;
      if (flashT > 0) { flashT -= dt; ember.emissiveIntensity = 4.2; }
      else ember.emissiveIntensity = 2.2 + Math.sin(t * 3.4) * 0.45;
      body.position.y = 1.05 + Math.sin(t * 1.3) * 0.09;
      body.rotation.z = Math.sin(t * 0.9) * 0.04;
      body.rotation.y = Math.sin(t * 0.6) * 0.07;
      head.rotation.x = Math.sin(t * 0.8) * 0.05;
      head.rotation.y = Math.sin(t * 0.5) * 0.12;
      core.rotation.y += dt * 1.2;
      core.scale.setScalar(1 + Math.sin(t * 4) * 0.08);
      for (const s of strips) s.group.rotation.x = Math.sin(t * 1.4 + s.a) * 0.08;
      for (const a of arms) {
        a.shoulder.rotation.x = -0.15 + Math.sin(t * 1.1 + a.side) * 0.08;
        a.elbow.rotation.x = -0.25 + Math.sin(t * 1.3 + a.side) * 0.06;
      }
      for (const m of motes) {
        m.mesh.position.y = m.base.y + Math.sin(t * 1.6 + m.phase) * m.amp;
        m.mesh.rotation.y += dt * 1.5;
        m.mesh.rotation.x += dt * 0.9;
      }
      for (const f of flakes) {
        f.mesh.position.y = f.base.y - ((t * 0.18 + f.phase) % 0.6);
        f.mesh.rotation.y += dt * 0.8;
      }
      glow.scale.setScalar(1.6 + Math.sin(t * 2.8) * 0.2);
    },
    hit() { flashT = 0.12; },
  };
}

export function createShardSentry() {
  const group = new THREE.Group();
  const crystal = new THREE.MeshStandardMaterial({ color: 0x7dc8dc, emissive: 0x2a6a84, emissiveIntensity: 0.45, roughness: 0.25, metalness: 0.25, flatShading: true });
  const crystalLight = new THREE.MeshStandardMaterial({ color: 0xa8e4f2, emissive: 0x4fa8c8, emissiveIntensity: 0.5, roughness: 0.2, metalness: 0.2, flatShading: true });
  const stone = M(0x2f4a58, { roughness: 0.9, metalness: 0.15 });
  const dark = M(0x1a2a32, { roughness: 0.9 });
  const eyeMat = basic(0x9fe8f8);
  const body = new THREE.Group();
  body.position.y = 1.0;
  group.add(body);

  rawPut(body, new THREE.OctahedronGeometry(0.42, 0), crystal, [0, 0, 0], [0, Math.PI / 8, 0], [1.0, 1.3, 0.8]);
  rawPut(body, new THREE.OctahedronGeometry(0.2, 0), crystalLight, [0, 0.05, 0.3], [0, 0, 0], [1, 1.2, 0.6]);
  put(body, new THREE.CylinderGeometry(0.26, 0.34, 0.28, 10), stone, [0, -0.36, 0]);
  put(body, new THREE.TorusGeometry(0.28, 0.035, 5, 14), dark, [0, -0.24, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 3; i++) {
    const a = -0.5 + i * 0.5;
    rawPut(body, new THREE.ConeGeometry(0.1, 0.5 + (i % 2) * 0.2, 5), crystal, [Math.sin(a) * 0.3, 0.25 + (i % 2) * 0.1, -0.32], [-0.5, 0, a]);
  }
  for (const s of [-1, 1]) {
    rawPut(body, new THREE.OctahedronGeometry(0.22, 0), crystal, [s * 0.48, 0.26, 0], [0, 0, s * 0.4], [1, 1.2, 0.9]);
    rawPut(body, new THREE.ConeGeometry(0.08, 0.34, 5), crystalLight, [s * 0.58, 0.42, 0], [0, 0, s * 0.6]);
  }

  const head = new THREE.Group();
  head.position.set(0, 0.62, 0.04);
  body.add(head);
  rawPut(head, new THREE.OctahedronGeometry(0.24, 0), crystal, [0, 0, 0], [0, Math.PI / 8, 0], [0.9, 1.1, 0.9]);
  rawPut(head, new THREE.ConeGeometry(0.1, 0.28, 5), crystalLight, [0, 0.28, 0], [0, 0, 0]);
  put(head, new THREE.TorusGeometry(0.13, 0.025, 5, 14), dark, [0, 0.02, 0.2], [0, 0, 0]);
  const eyeMesh = put(head, new THREE.SphereGeometry(0.075, 12, 9), eyeMat, [0, 0.02, 0.21], [0, 0, 0], [1.2, 0.8, 0.5]);
  eyeMesh.castShadow = false;

  const arms = [];
  for (const s of [-1, 1]) {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * 0.5, 0.2, 0);
    body.add(shoulder);
    put(shoulder, new THREE.CylinderGeometry(0.09, 0.11, 0.34, 8), stone, [0, -0.17, 0]);
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.34, 0);
    shoulder.add(elbow);
    rawPut(elbow, new THREE.OctahedronGeometry(0.14, 0), crystal, [0, 0, 0], [0, 0, 0], [0.9, 1.3, 0.9]);
    rawPut(elbow, new THREE.ConeGeometry(0.1, 0.42, 5), crystal, [0, -0.26, 0], [Math.PI, 0, 0]);
    const hand = new THREE.Group();
    hand.position.set(0, -0.48, 0);
    elbow.add(hand);
    for (let f = 0; f < 3; f++) rawPut(hand, new THREE.ConeGeometry(0.035, 0.2, 5), crystalLight, [-0.07 + f * 0.07, -0.08, 0.02], [Math.PI, 0, (f - 1) * 0.2]);
    rawPut(hand, new THREE.ConeGeometry(0.03, 0.16, 5), crystalLight, [s * 0.09, -0.02, 0.02], [Math.PI, 0, s * 0.8]);
    arms.push({ shoulder, elbow, hand, side: s });
  }

  const legs = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(s * 0.24, -0.36, 0);
    body.add(hip);
    put(hip, new THREE.CylinderGeometry(0.11, 0.13, 0.3, 8), stone, [0, -0.15, 0]);
    const knee = new THREE.Group();
    knee.position.set(0, -0.3, 0);
    hip.add(knee);
    rawPut(knee, new THREE.OctahedronGeometry(0.13, 0), crystal, [0, 0, 0], [0, 0, 0], [0.9, 1.2, 0.9]);
    rawPut(knee, new THREE.ConeGeometry(0.12, 0.32, 5), crystal, [0, -0.16, 0], [Math.PI, 0, 0]);
    rawPut(knee, new THREE.OctahedronGeometry(0.16, 0), crystalLight, [0, -0.32, 0.08], [0, 0, 0], [1.1, 0.6, 1.5]);
    legs.push({ hip, knee, side: s });
  }
  const shards = [];
  for (let i = 0; i < 4; i++) {
    const sh = rawPut(body, new THREE.OctahedronGeometry(0.08, 0), crystalLight, [Math.cos(i * 1.6) * 0.65, 0.1 + (i % 2) * 0.25, Math.sin(i * 1.6) * 0.65], [0, i, 0], [0.7, 1.5, 0.7]);
    sh.castShadow = false;
    sh.userData.keep = true;
    shards.push(sh);
  }
  const glow = glowSprite(0x9fe8ff, 0.95, group);
  glow.position.set(0, 1.15, 0.2);
  let t = Math.random() * 10, flashT = 0, step = 0;
  return {
    group, type: "shardsentry", radius: 0.75, height: 1.9,
    update(dt, moving = false) {
      t += dt;
      if (flashT > 0) { flashT -= dt; crystal.emissiveIntensity = 2.4; }
      else crystal.emissiveIntensity = 0.45 + Math.sin(t * 1.8) * 0.1;
      step += dt * (moving ? 5.2 : 1.4);
      legs.forEach((l, i) => {
        l.hip.rotation.x = Math.sin(step + (i ? Math.PI : 0)) * (moving ? 0.38 : 0.03);
        l.knee.rotation.x = Math.max(0, Math.sin(step + (i ? Math.PI : 0) + 0.8)) * (moving ? 0.3 : 0.02);
      });
      body.position.y = 1.0 + Math.abs(Math.sin(step)) * (moving ? 0.04 : 0.01);
      body.rotation.y = Math.sin(t * 0.7) * 0.08;
      head.rotation.y = Math.sin(t * 0.9) * 0.14;
      arms.forEach((a, i) => {
        a.shoulder.rotation.x = Math.sin(step + (i ? Math.PI : 0)) * (moving ? 0.28 : 0.04);
        a.elbow.rotation.x = -0.12 + Math.sin(t * 1.1 + i * Math.PI) * 0.08;
      });
      for (let i = 0; i < shards.length; i++) {
        const a = t * 0.8 + i * 1.6;
        shards[i].position.set(Math.cos(a) * 0.65, 0.1 + (i % 2) * 0.25 + Math.sin(t * 1.4 + i) * 0.08, Math.sin(a) * 0.65);
        shards[i].rotation.y += dt * 1.2;
      }
      glow.scale.setScalar(0.95 + Math.sin(t * 2.2) * 0.1);
    },
    hit() { flashT = 0.12; },
  };
}

export function createSpiritWolf() {
  const group = new THREE.Group();
  const fur = new THREE.MeshStandardMaterial({ color: 0xb8ded8, emissive: 0x4fb8a8, emissiveIntensity: 0.42, roughness: 0.55, transparent: true, opacity: 0.82 });
  const furLight = new THREE.MeshStandardMaterial({ color: 0xd8f2ec, emissive: 0x7fd8c8, emissiveIntensity: 0.38, roughness: 0.5, transparent: true, opacity: 0.7 });
  const dark = M(0x2a4a4a, { roughness: 0.7, transparent: true, opacity: 0.8 });
  const eyeMat = basic(0xe8fff8);
  const body = new THREE.Group();
  body.position.y = 0.72;
  group.add(body);

  put(body, new THREE.SphereGeometry(0.3, 18, 14), fur, [0, 0.02, 0.26], [0, 0, 0], [1.0, 1.05, 1.15]);
  put(body, new THREE.CapsuleGeometry(0.22, 0.46, 5, 12), fur, [0, 0, -0.05], [Math.PI / 2, 0, 0], [1.0, 1.0, 0.95]);
  put(body, new THREE.SphereGeometry(0.27, 16, 12), fur, [0, 0, -0.38], [0, 0, 0], [1.0, 1.05, 1.1]);
  put(body, new THREE.SphereGeometry(0.2, 14, 10), furLight, [0, -0.13, 0.02], [0, 0, 0], [0.9, 0.55, 1.6]);
  const neck = new THREE.Group();
  neck.position.set(0, 0.18, 0.44);
  body.add(neck);
  put(neck, new THREE.CapsuleGeometry(0.18, 0.2, 4, 10), fur, [0, 0.08, 0.08], [0.55, 0, 0]);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    put(neck, new THREE.ConeGeometry(0.075, 0.26, 5), i % 2 ? furLight : fur, [Math.cos(a) * 0.24, 0.1 + Math.sin(a) * 0.1, 0.08], [0.8, a, 0]);
  }

  const head = new THREE.Group();
  head.position.set(0, 0.28, 0.64);
  body.add(head);
  put(head, new THREE.SphereGeometry(0.23, 16, 12), fur, [0, 0, 0], [0, 0, 0], [1.0, 0.92, 1.12]);
  put(head, new THREE.SphereGeometry(0.15, 14, 10), furLight, [0, -0.06, 0.2], [0, 0, 0], [0.95, 0.72, 1.3]);
  put(head, new THREE.SphereGeometry(0.06, 10, 8), dark, [0, -0.04, 0.38], [0, 0, 0], [1.1, 0.8, 0.8]);
  const jaw = new THREE.Group();
  jaw.position.set(0, -0.11, 0.15);
  head.add(jaw);
  put(jaw, new THREE.SphereGeometry(0.1, 12, 8), furLight, [0, -0.03, 0.13], [0, 0, 0], [0.9, 0.45, 1.3]);
  for (const s of [-1, 1]) {
    const ear = new THREE.Group();
    ear.position.set(s * 0.14, 0.18, -0.02);
    head.add(ear);
    put(ear, new THREE.ConeGeometry(0.08, 0.26, 6), fur, [0, 0.1, 0], [0.15, 0, s * 0.22]);
    put(ear, new THREE.ConeGeometry(0.045, 0.18, 5), furLight, [0, 0.09, 0.025], [0.15, 0, s * 0.22]);
    put(head, new THREE.BoxGeometry(0.1, 0.03, 0.05), dark, [s * 0.11, 0.11, 0.18], [0, 0, s * 0.25]);
    const eyeMesh = put(head, new THREE.SphereGeometry(0.04, 10, 8), eyeMat, [s * 0.11, 0.05, 0.2], [0, 0, 0], [1.0, 0.85, 0.55]);
    eyeMesh.castShadow = false;
    put(head, new THREE.SphereGeometry(0.02, 6, 5), basic(0x2a6a6a), [s * 0.11, 0.05, 0.225], [0, 0, 0], [1, 1, 0.4]);
  }

  const legs = [];
  for (const side of [-1, 1]) {
    for (let front = 0; front < 2; front++) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.19, -0.12, front ? 0.28 : -0.36);
      body.add(hip);
      put(hip, new THREE.CapsuleGeometry(0.06, 0.22, 4, 8), fur, [0, -0.16, 0], [0.08, 0, side * 0.04]);
      const knee = new THREE.Group();
      knee.position.set(0, -0.32, 0);
      hip.add(knee);
      put(knee, new THREE.CapsuleGeometry(0.045, 0.2, 4, 8), furLight, [0, -0.14, 0.02], [-0.12, 0, 0]);
      const p = new THREE.Group();
      p.position.set(0, -0.28, 0.04);
      knee.add(p);
      put(p, new THREE.SphereGeometry(0.075, 10, 8), fur, [0, 0, 0.03], [0, 0, 0], [1.0, 0.55, 1.25]);
      for (let c = 0; c < 3; c++) put(p, new THREE.ConeGeometry(0.018, 0.06, 5), furLight, [-0.04 + c * 0.04, -0.01, 0.12], [Math.PI / 2, 0, 0]);
      legs.push({ hip, knee, side, front });
    }
  }
  const tail = new THREE.Group();
  tail.position.set(0, 0.08, -0.64);
  body.add(tail);
  put(tail, new THREE.CapsuleGeometry(0.065, 0.26, 4, 8), fur, [0, -0.06, -0.16], [-0.9, 0, 0]);
  put(tail, new THREE.CapsuleGeometry(0.055, 0.24, 4, 8), furLight, [0, -0.18, -0.38], [-1.15, 0, 0]);
  put(tail, new THREE.ConeGeometry(0.09, 0.26, 6), fur, [0, -0.3, -0.56], [-1.35, 0, 0]);
  const ribbons = [];
  for (let i = 0; i < 3; i++) {
    const r = put(body, new THREE.ConeGeometry(0.07, 0.6, 5), furLight, [0, 0.28 + i * 0.04, -0.2 - i * 0.12], [0.9, 0, 0], [0.5, 1, 0.25]);
    r.castShadow = false;
    ribbons.push(r);
  }
  const glow = glowSprite(0x8ff0dc, 1.2, group);
  glow.position.y = 0.6;
  let t = 0;
  return {
    group, type: "wolf", radius: 0.7, height: 1.2,
    update(dt, moving = false) {
      t += dt;
      const gait = t * (moving ? 10 : 2.4);
      body.position.y = 0.72 + Math.abs(Math.sin(gait)) * (moving ? 0.03 : 0.008);
      body.rotation.z = Math.sin(gait) * (moving ? 0.02 : 0.006);
      head.position.y = 0.28 + Math.sin(t * 1.4) * 0.015;
      head.rotation.x = -0.03 + Math.sin(t * 1.1) * 0.025;
      jaw.rotation.x = 0.04 + (moving ? 0.1 : 0) + Math.sin(t * 2.4) * 0.02;
      tail.rotation.y = Math.sin(t * 3) * 0.35;
      tail.rotation.x = Math.sin(t * 1.8) * 0.08;
      for (const l of legs) {
        const ph = gait + ((l.front && l.side > 0) || (!l.front && l.side < 0) ? 0 : Math.PI);
        l.hip.rotation.x = Math.sin(ph) * (moving ? 0.55 : 0.04);
        l.knee.rotation.x = Math.max(0, Math.sin(ph + 0.8)) * (moving ? 0.45 : 0.03);
      }
      for (let i = 0; i < ribbons.length; i++) ribbons[i].rotation.x = 0.9 + Math.sin(t * 1.6 + i) * 0.12;
      fur.opacity = 0.8 + Math.sin(t * 1.6) * 0.05;
      furLight.opacity = 0.68 + Math.sin(t * 1.8 + 1) * 0.05;
      glow.scale.setScalar(1.15 + Math.sin(t * 2.2) * 0.14);
    },
  };
}

export function createFrostling() {
  const group = new THREE.Group();
  const hide = new THREE.MeshStandardMaterial({ color: 0xc4d8e4, emissive: 0x2a4a68, emissiveIntensity: 0.18, roughness: 0.9 });
  const hideLight = M(0xe4eef6, { roughness: 0.9 });
  const ice = new THREE.MeshStandardMaterial({ color: 0xb8e2f4, emissive: 0x4f9fc8, emissiveIntensity: 0.45, roughness: 0.25, metalness: 0.15, flatShading: true });
  const dark = M(0x2a3a48, { roughness: 0.8 });
  const nose = M(0x1a2a38, { roughness: 0.5 });
  const body = new THREE.Group();
  body.position.y = 0.62;
  group.add(body);

  put(body, new THREE.SphereGeometry(0.28, 18, 14), hide, [0, 0.02, 0.28], [0, 0, 0], [1.0, 1.02, 1.15]);
  put(body, new THREE.CapsuleGeometry(0.21, 0.42, 5, 12), hide, [0, 0, -0.05], [Math.PI / 2, 0, 0], [1.0, 1.0, 0.95]);
  put(body, new THREE.SphereGeometry(0.27, 16, 12), hide, [0, 0, -0.38], [0, 0, 0], [1.0, 1.05, 1.1]);
  put(body, new THREE.SphereGeometry(0.19, 14, 10), hideLight, [0, -0.13, 0.02], [0, 0, 0], [0.9, 0.55, 1.6]);
  const neck = new THREE.Group();
  neck.position.set(0, 0.18, 0.44);
  body.add(neck);
  put(neck, new THREE.CapsuleGeometry(0.17, 0.18, 4, 10), hide, [0, 0.08, 0.08], [0.55, 0, 0]);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    put(neck, new THREE.ConeGeometry(0.07, 0.24, 5), i % 2 ? hideLight : hide, [Math.cos(a) * 0.23, 0.1 + Math.sin(a) * 0.1, 0.08], [0.8, a, 0]);
  }

  const head = new THREE.Group();
  head.position.set(0, 0.24, 0.62);
  body.add(head);
  put(head, new THREE.SphereGeometry(0.23, 16, 12), hide, [0, 0, 0], [0, 0, 0], [1.0, 0.92, 1.1]);
  put(head, new THREE.SphereGeometry(0.15, 14, 10), hideLight, [0, -0.06, 0.2], [0, 0, 0], [0.95, 0.72, 1.15]);
  put(head, new THREE.SphereGeometry(0.055, 10, 8), nose, [0, -0.04, 0.35], [0, 0, 0], [1.1, 0.8, 0.8]);
  const jaw = new THREE.Group();
  jaw.position.set(0, -0.11, 0.15);
  head.add(jaw);
  put(jaw, new THREE.SphereGeometry(0.09, 12, 8), hideLight, [0, -0.03, 0.12], [0, 0, 0], [0.9, 0.45, 1.2]);
  for (const s of [-1, 1]) {
    const ear = new THREE.Group();
    ear.position.set(s * 0.14, 0.17, -0.02);
    head.add(ear);
    put(ear, new THREE.ConeGeometry(0.08, 0.24, 6), hide, [0, 0.1, 0], [0.15, 0, s * 0.25]);
    put(ear, new THREE.ConeGeometry(0.045, 0.16, 5), hideLight, [0, 0.09, 0.025], [0.15, 0, s * 0.25]);
    put(ear, new THREE.ConeGeometry(0.025, 0.14, 5), dark, [s * 0.03, 0.24, 0], [0.15, 0, s * 0.4]);
    put(head, new THREE.BoxGeometry(0.1, 0.03, 0.05), dark, [s * 0.11, 0.11, 0.18], [0, 0, s * 0.25]);
    glowEye(head, [s * 0.11, 0.05, 0.2], 0.038, 0x9fe4ff, { rot: [0, s * 0.25, 0] });
    put(head, new THREE.ConeGeometry(0.035, 0.14, 5), hideLight, [s * 0.17, -0.06, 0.12], [0.2, 0, s * 0.9]);
  }
  for (let i = 0; i < 5; i++) {
    rawPut(body, new THREE.ConeGeometry(0.06, 0.24 + (i % 2) * 0.1, 5), ice, [0, 0.3 - i * 0.01, 0.34 - i * 0.15], [0.35, 0, 0]);
  }

  const legs = [];
  for (const side of [-1, 1]) {
    for (let front = 0; front < 2; front++) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.19, -0.1, front ? 0.28 : -0.36);
      body.add(hip);
      put(hip, new THREE.CapsuleGeometry(0.065, 0.2, 4, 8), hide, [0, -0.15, 0], [0.08, 0, side * 0.04]);
      const knee = new THREE.Group();
      knee.position.set(0, -0.3, 0);
      hip.add(knee);
      put(knee, new THREE.CapsuleGeometry(0.05, 0.18, 4, 8), hideLight, [0, -0.13, 0.02], [-0.12, 0, 0]);
      const p = new THREE.Group();
      p.position.set(0, -0.26, 0.04);
      knee.add(p);
      put(p, new THREE.SphereGeometry(0.085, 10, 8), hide, [0, 0, 0.03], [0, 0, 0], [1.05, 0.55, 1.3]);
      for (let c = 0; c < 3; c++) put(p, new THREE.ConeGeometry(0.02, 0.07, 5), ice, [-0.045 + c * 0.045, -0.01, 0.14], [Math.PI / 2, 0, 0]);
      legs.push({ hip, knee, side, front });
    }
  }
  const tail = new THREE.Group();
  tail.position.set(0, 0.08, -0.64);
  body.add(tail);
  put(tail, new THREE.CapsuleGeometry(0.06, 0.28, 4, 8), hide, [0, -0.06, -0.16], [-0.9, 0, 0]);
  put(tail, new THREE.CapsuleGeometry(0.05, 0.26, 4, 8), hideLight, [0, -0.18, -0.4], [-1.15, 0, 0]);
  put(tail, new THREE.ConeGeometry(0.08, 0.24, 6), hide, [0, -0.3, -0.58], [-1.35, 0, 0]);
  const glow = glowSprite(0x9fd8ff, 0.8, group);
  glow.position.set(0, 0.7, 0.2);
  let t = Math.random() * 10, flashT = 0;
  return {
    group, type: "frostling", radius: 0.55, height: 1.0,
    update(dt, moving = false) {
      t += dt;
      if (flashT > 0) { flashT -= dt; ice.emissiveIntensity = 2.4; }
      else ice.emissiveIntensity = 0.45 + Math.sin(t * 2.2) * 0.1;
      const gait = t * (moving ? 11 : 2.6);
      body.position.y = 0.62 + Math.abs(Math.sin(gait)) * (moving ? 0.028 : 0.006);
      body.rotation.z = Math.sin(gait * 0.5) * 0.035;
      head.rotation.y = Math.sin(t * 1.5) * 0.2;
      head.rotation.x = -0.02 + Math.sin(t * 1.1) * 0.025;
      jaw.rotation.x = 0.04 + (moving ? 0.08 : 0) + Math.sin(t * 2.2) * 0.02;
      tail.rotation.y = Math.sin(t * 2.6) * 0.3;
      tail.rotation.x = Math.sin(t * 1.7) * 0.08;
      for (const l of legs) {
        const ph = gait + ((l.front && l.side > 0) || (!l.front && l.side < 0) ? 0 : Math.PI);
        l.hip.rotation.x = Math.sin(ph) * (moving ? 0.55 : 0.04);
        l.knee.rotation.x = Math.max(0, Math.sin(ph + 0.8)) * (moving ? 0.42 : 0.03);
      }
      glow.scale.setScalar(0.8 + Math.sin(t * 2.4) * 0.08);
    },
    hit() { flashT = 0.12; },
  };
}

export function createRevenant() {
  const group = new THREE.Group();
  const coat = new THREE.MeshStandardMaterial({ color: 0x3f5c54, emissive: 0x1a3330, emissiveIntensity: 0.3, roughness: 1, side: THREE.DoubleSide });
  const coatDark = M(0x263a34, { roughness: 1 });
  const shirt = M(0x9aa89a, { roughness: 0.9 });
  const bone = M(0xb8c8bc, { roughness: 0.8 });
  const skin = M(0x7a9a8c, { roughness: 0.9 });
  const wood = M(0x5a4432, { roughness: 0.9 });
  const metal = M(0x9aa8a0, { roughness: 0.4, metalness: 0.5 });
  const seaweed = M(0x3a5a3a, { roughness: 0.9 });
  const dark = M(0x14201c, { roughness: 1 });
  const body = new THREE.Group();
  body.position.y = 0.95;
  group.add(body);

  const legs = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(s * 0.16, -0.42, 0);
    body.add(hip);
    put(hip, new THREE.CapsuleGeometry(0.075, 0.2, 4, 8), coatDark, [0, -0.14, 0]);
    const knee = new THREE.Group();
    knee.position.set(0, -0.28, 0);
    hip.add(knee);
    put(knee, new THREE.CapsuleGeometry(0.06, 0.18, 4, 8), coatDark, [0, -0.12, 0]);
    put(knee, new THREE.SphereGeometry(0.09, 10, 8), dark, [0, -0.24, 0.05], [0, 0, 0], [1.0, 0.6, 1.5]);
    legs.push({ hip, knee, side: s });
  }
  put(body, new THREE.CylinderGeometry(0.24, 0.42, 0.95, 14, 1, true), coat, [0, -0.18, 0]);
  put(body, new THREE.CylinderGeometry(0.23, 0.28, 0.55, 12), coat, [0, 0.32, 0]);
  put(body, new THREE.CylinderGeometry(0.26, 0.28, 0.1, 12), coatDark, [0, 0.02, 0]);
  put(body, new THREE.BoxGeometry(0.14, 0.5, 0.03), shirt, [0, 0.34, 0.25], [-0.05, 0, 0]);
  for (let i = 0; i < 3; i++) put(body, new THREE.SphereGeometry(0.022, 6, 5), metal, [0, 0.5 - i * 0.13, 0.28]);
  const tails = [];
  for (let i = 0; i < 3; i++) {
    const t = new THREE.Group();
    t.position.set((i - 1) * 0.16, -0.35, -0.28);
    body.add(t);
    put(t, new THREE.ConeGeometry(0.16, 0.8, 5), i === 1 ? coatDark : coat, [0, -0.35, -0.08], [Math.PI + 0.15, 0, 0], [1, 1, 0.35]);
    tails.push(t);
  }
  put(body, new THREE.CylinderGeometry(0.3, 0.24, 0.18, 12, 1, true), coatDark, [0, 0.68, -0.02]);
  for (const s of [-1, 1]) {
    put(body, new THREE.SphereGeometry(0.16, 12, 8, 0, TAU, 0, Math.PI * 0.55), coat, [s * 0.3, 0.58, 0], [0, 0, s * 0.25], [1.2, 0.7, 1.0]);
    put(body, new THREE.ConeGeometry(0.05, 0.2, 5), coatDark, [s * 0.38, 0.68, -0.04], [0.2, 0, s * 0.5]);
  }
  for (let i = 0; i < 4; i++) put(body, new THREE.ConeGeometry(0.035, 0.45 + (i % 2) * 0.15, 5), seaweed, [0.24 + i * 0.02, 0.1, 0.1 - i * 0.05], [0.2, 0, -0.25 - i * 0.1], [0.7, 1, 0.35]);

  const head = new THREE.Group();
  head.position.set(0, 0.88, 0.02);
  body.add(head);
  put(head, new THREE.CylinderGeometry(0.07, 0.09, 0.14, 10), skin, [0, -0.12, 0]);
  put(head, new THREE.SphereGeometry(0.2, 16, 12), bone, [0, 0.02, 0], [0, 0, 0], [0.9, 1.05, 0.9]);
  put(head, new THREE.SphereGeometry(0.14, 12, 9), skin, [0, -0.04, 0.1], [0, 0, 0], [0.9, 0.85, 0.75]);
  put(head, new THREE.SphereGeometry(0.045, 8, 6), bone, [0, -0.02, 0.2], [0, 0, 0], [0.8, 0.9, 1]);
  put(head, new THREE.SphereGeometry(0.06, 8, 6), dark, [0, -0.1, 0.16], [0, 0, 0], [1.0, 0.45, 0.7]);
  for (const s of [-1, 1]) {
    put(head, new THREE.SphereGeometry(0.06, 8, 6), dark, [s * 0.075, 0.03, 0.16], [0, 0, 0], [1.0, 0.8, 0.5]);
    glowEye(head, [s * 0.075, 0.03, 0.19], 0.032, 0x9ff0d8, { rot: [0, s * 0.2, 0] });
    put(head, new THREE.BoxGeometry(0.09, 0.018, 0.03), bone, [s * 0.075, 0.09, 0.17], [0, 0, s * 0.2]);
    put(head, new THREE.ConeGeometry(0.02, 0.08, 5), bone, [s * 0.06, -0.09, 0.18], [Math.PI, 0, 0]);
  }
  for (let i = 0; i < 7; i++) {
    const a = -0.9 + i * 0.3;
    put(head, new THREE.ConeGeometry(0.04, 0.34 + (i % 2) * 0.12, 5), coatDark, [Math.sin(a) * 0.17, -0.08, -0.12 + Math.cos(a) * 0.06], [0.25, 0, Math.sin(a) * 0.25], [0.8, 1, 0.5]);
  }
  put(head, new THREE.TorusGeometry(0.17, 0.025, 5, 14), metal, [0, 0.14, 0], [Math.PI / 2, 0, 0]);

  const arms = [];
  for (const s of [-1, 1]) {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * 0.3, 0.54, 0);
    body.add(shoulder);
    put(shoulder, new THREE.CylinderGeometry(0.07, 0.09, 0.34, 8), coat, [s * 0.04, -0.17, 0.02], [0.1, 0, s * 0.2]);
    const elbow = new THREE.Group();
    elbow.position.set(s * 0.08, -0.34, 0.05);
    shoulder.add(elbow);
    put(elbow, new THREE.CylinderGeometry(0.055, 0.075, 0.32, 8), coatDark, [0, -0.16, 0.04], [0.25, 0, 0]);
    put(elbow, new THREE.TorusGeometry(0.06, 0.015, 5, 10), metal, [0, -0.3, 0.08], [Math.PI / 2, 0, 0]);
    const hand = new THREE.Group();
    hand.position.set(0, -0.34, 0.1);
    elbow.add(hand);
    put(hand, new THREE.SphereGeometry(0.05, 8, 6), bone, [0, 0, 0], [0, 0, 0], [0.9, 0.8, 1.1]);
    for (let f = 0; f < 4; f++) put(hand, new THREE.CapsuleGeometry(0.011, 0.055, 3, 5), bone, [-0.032 + f * 0.021, -0.065, 0.025], [0.5, 0, (f - 1.5) * 0.12]);
    arms.push({ shoulder, elbow, hand, side: s });
  }
  const bow = new THREE.Group();
  bow.position.set(0, -0.02, 0.04);
  bow.rotation.set(0.1, 0, 0.2);
  arms[0].hand.add(bow);
  put(bow, new THREE.TorusGeometry(0.5, 0.03, 6, 20, Math.PI * 1.25), wood, [0, 0, 0], [0, 0, Math.PI * 0.38]);
  put(bow, new THREE.CylinderGeometry(0.007, 0.007, 0.95, 4), M(0xd8e0d4, { roughness: 1, transparent: true, opacity: 0.65 }), [0.18, 0, 0], [0, 0, 0.1]);
  put(bow, new THREE.CylinderGeometry(0.035, 0.035, 0.16, 8), metal, [0.02, 0, 0], [0, 0, 0.4]);
  const quiver = new THREE.Group();
  quiver.position.set(0.18, 0.4, -0.26);
  quiver.rotation.set(0.15, 0, -0.35);
  body.add(quiver);
  put(quiver, new THREE.CylinderGeometry(0.07, 0.06, 0.5, 8), wood, [0, 0, 0]);
  put(quiver, new THREE.TorusGeometry(0.07, 0.015, 5, 10), metal, [0, 0.22, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 3; i++) {
    put(quiver, new THREE.CylinderGeometry(0.008, 0.008, 0.4, 4), wood, [-0.03 + i * 0.03, 0.35, 0], [0.1, 0, (i - 1) * 0.12]);
    put(quiver, new THREE.ConeGeometry(0.03, 0.1, 4), shirt, [-0.03 + i * 0.03, 0.56, 0], [0.1, 0, (i - 1) * 0.12], [0.5, 1, 1]);
  }
  const drips = [];
  for (let i = 0; i < 4; i++) {
    const d = put(body, new THREE.SphereGeometry(0.02, 6, 5), new THREE.MeshBasicMaterial({ color: 0x8fd8c8, transparent: true, opacity: 0.6 }), [-0.2 + i * 0.13, -0.5, 0.2 + (i % 2) * 0.1], [0, 0, 0], [0.8, 1.5, 0.8]);
    d.castShadow = false;
    d.userData.keep = true;
    drips.push(d);
  }
  const glow = glowSprite(0x8fd8c8, 1.5, group);
  glow.position.y = 1.2;
  let t = Math.random() * 10, flashT = 0;
  return {
    group, type: "revenant", radius: 0.65, height: 1.9,
    update(dt, moving = false) {
      t += dt;
      if (flashT > 0) { flashT -= dt; coat.emissiveIntensity = 3; }
      else coat.emissiveIntensity = 0.28 + Math.sin(t * 1.8) * 0.08;
      const gait = t * (moving ? 5.4 : 1.1);
      body.position.y = 0.95 + Math.abs(Math.sin(gait)) * (moving ? 0.025 : 0.008);
      body.rotation.z = Math.sin(gait) * (moving ? 0.03 : 0.012);
      body.rotation.y = Math.sin(t * 0.7) * 0.05;
      head.rotation.y = Math.sin(t * 0.6) * 0.12;
      head.rotation.x = Math.sin(t * 0.9) * 0.03;
      legs.forEach((l, i) => {
        l.hip.rotation.x = Math.sin(gait + (i ? Math.PI : 0)) * (moving ? 0.3 : 0.02);
        l.knee.rotation.x = Math.max(0, Math.sin(gait + (i ? Math.PI : 0) + 0.8)) * (moving ? 0.25 : 0.02);
      });
      for (let i = 0; i < tails.length; i++) tails[i].rotation.x = Math.sin(t * 1.2 + i * 0.6) * 0.08;
      arms[0].shoulder.rotation.x = -0.35 + Math.sin(t * 0.9) * 0.05;
      arms[0].elbow.rotation.x = -0.55 + Math.sin(t * 1.1) * 0.04;
      arms[1].shoulder.rotation.x = -0.1 + Math.sin(t * 0.8 + 1) * 0.05;
      arms[1].elbow.rotation.x = -0.35 + Math.sin(t * 1.2) * 0.04;
      bow.rotation.z = 0.2 + Math.sin(t * 0.9) * 0.04;
      for (let i = 0; i < drips.length; i++) {
        const k = (t * 1.1 + i * 0.25) % 1;
        drips[i].position.y = -0.5 - k * 0.3;
        drips[i].material.opacity = 0.6 * (1 - k);
      }
      glow.scale.setScalar(1.4 + Math.sin(t * 2.1) * 0.16);
    },
    hit() { flashT = 0.12; },
  };
}

export function createIronWarden() {
  const group = new THREE.Group();
  const plate = new THREE.MeshStandardMaterial({ color: 0x4a3f3a, metalness: 0.6, roughness: 0.45 });
  const plateLight = new THREE.MeshStandardMaterial({ color: 0x6a5a50, metalness: 0.65, roughness: 0.4 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x8a5a48, metalness: 0.45, roughness: 0.5 });
  const dark = M(0x1a1512, { roughness: 0.8 });
  const cloth = M(0x5a2a22, { roughness: 1, side: THREE.DoubleSide });
  const ember = new THREE.MeshStandardMaterial({ color: 0xffb07a, emissive: 0xff6a2c, emissiveIntensity: 2.2, roughness: 0.3 });
  const body = new THREE.Group();
  body.position.y = 1.05;
  group.add(body);

  const legs = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(s * 0.24, -0.42, 0);
    body.add(hip);
    put(hip, new THREE.CapsuleGeometry(0.15, 0.18, 4, 10), plate, [0, -0.16, 0]);
    put(hip, new THREE.SphereGeometry(0.16, 12, 9), plateLight, [0, -0.32, 0.04], [0, 0, 0], [1.0, 0.8, 1.1]);
    const knee = new THREE.Group();
    knee.position.set(0, -0.34, 0);
    hip.add(knee);
    put(knee, new THREE.CapsuleGeometry(0.12, 0.16, 4, 10), plate, [0, -0.14, 0]);
    put(knee, new THREE.BoxGeometry(0.26, 0.14, 0.42), trim, [0, -0.3, 0.08]);
    put(knee, new THREE.SphereGeometry(0.13, 10, 8), plateLight, [0, -0.26, 0.2], [0, 0, 0], [1.0, 0.6, 1.2]);
    legs.push({ hip, knee, side: s });
  }
  for (const s of [-1, 1]) {
    put(body, new THREE.BoxGeometry(0.24, 0.34, 0.06), plate, [s * 0.26, -0.3, 0.16], [0.1, 0, s * 0.12]);
    put(body, new THREE.BoxGeometry(0.26, 0.05, 0.07), trim, [s * 0.26, -0.46, 0.18], [0.1, 0, s * 0.12]);
  }
  put(body, new THREE.CylinderGeometry(0.34, 0.42, 0.8, 14), plate, [0, 0.18, 0]);
  put(body, new THREE.SphereGeometry(0.36, 16, 12), plateLight, [0, 0.36, 0.08], [0, 0, 0], [1.0, 0.85, 0.75]);
  put(body, new THREE.TorusGeometry(0.33, 0.045, 6, 16), trim, [0, 0.56, 0], [Math.PI / 2, 0, 0]);
  put(body, new THREE.CylinderGeometry(0.4, 0.42, 0.12, 14), trim, [0, -0.18, 0]);
  put(body, new THREE.BoxGeometry(0.16, 0.5, 0.04), cloth, [0, 0.12, 0.4], [0.05, 0, 0]);
  put(body, new THREE.OctahedronGeometry(0.07, 0), ember, [0, 0.32, 0.42], [0, 0, 0], [0.8, 1.2, 0.4]);
  for (let i = 0; i < 3; i++) put(body, new THREE.BoxGeometry(0.025, 0.16 + (i % 2) * 0.08, 0.02), ember, [-0.16 + i * 0.16, 0.12 + (i % 2) * 0.08, 0.4], [0, 0, 0.3 - i * 0.3]);
  put(body, new THREE.CylinderGeometry(0.22, 0.3, 0.16, 12), plateLight, [0, 0.66, 0]);

  const helm = new THREE.Group();
  helm.position.set(0, 0.92, 0.02);
  body.add(helm);
  put(helm, new THREE.SphereGeometry(0.27, 16, 12, 0, TAU, 0, Math.PI * 0.72), plate, [0, 0.02, 0], [0, 0, 0], [1.0, 1.05, 1.05]);
  put(helm, new THREE.CylinderGeometry(0.26, 0.24, 0.22, 12), plate, [0, -0.12, 0]);
  put(helm, new THREE.BoxGeometry(0.36, 0.08, 0.08), dark, [0, -0.02, 0.24]);
  put(helm, new THREE.BoxGeometry(0.28, 0.035, 0.04), ember, [0, -0.02, 0.28]);
  put(helm, new THREE.BoxGeometry(0.08, 0.24, 0.06), trim, [0, 0.02, 0.25]);
  put(helm, new THREE.ConeGeometry(0.12, 0.26, 6), trim, [0, 0.3, -0.02]);
  for (let i = 0; i < 5; i++) put(helm, new THREE.ConeGeometry(0.05, 0.3, 5), cloth, [0, 0.36 + i * 0.02, -0.12 - i * 0.06], [-0.5 - i * 0.1, 0, 0], [0.7, 1, 0.4]);

  const arms = [];
  for (const s of [-1, 1]) {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * 0.5, 0.5, 0);
    body.add(shoulder);
    put(shoulder, new THREE.SphereGeometry(0.28, 14, 10, 0, TAU, 0, Math.PI * 0.62), plateLight, [0, 0.02, 0], [0, 0, s * 0.22], [1.15, 0.85, 1.05]);
    put(shoulder, new THREE.TorusGeometry(0.22, 0.035, 5, 14), trim, [0, -0.08, 0], [Math.PI / 2, 0, 0]);
    put(shoulder, new THREE.ConeGeometry(0.07, 0.22, 5), trim, [s * 0.12, 0.2, 0], [0, 0, s * 0.5]);
    put(shoulder, new THREE.CapsuleGeometry(0.11, 0.22, 4, 10), plate, [0, -0.24, 0]);
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.44, 0);
    shoulder.add(elbow);
    put(elbow, new THREE.SphereGeometry(0.14, 12, 9), plateLight, [0, 0, 0], [0, 0, 0], [1.0, 0.9, 1.1]);
    put(elbow, new THREE.CapsuleGeometry(0.1, 0.24, 4, 10), plate, [0, -0.22, 0.02]);
    put(elbow, new THREE.CylinderGeometry(0.12, 0.1, 0.12, 10), trim, [0, -0.38, 0.03]);
    const hand = new THREE.Group();
    hand.position.set(0, -0.48, 0.04);
    elbow.add(hand);
    put(hand, new THREE.SphereGeometry(0.11, 12, 9), plate, [0, 0, 0], [0, 0, 0], [1.0, 0.85, 1.1]);
    for (let f = 0; f < 3; f++) put(hand, new THREE.CapsuleGeometry(0.025, 0.06, 3, 6), plateLight, [-0.055 + f * 0.055, -0.08, 0.04], [0.4, 0, 0]);
    arms.push({ shoulder, elbow, hand, side: s });
  }
  const mace = new THREE.Group();
  mace.position.set(0, -0.02, 0.06);
  mace.rotation.set(0.1, 0, 0.15);
  arms[1].hand.add(mace);
  put(mace, new THREE.CylinderGeometry(0.035, 0.045, 0.9, 8), trim, [0, 0.25, 0]);
  put(mace, new THREE.SphereGeometry(0.06, 8, 6), trim, [0, -0.2, 0]);
  put(mace, new THREE.SphereGeometry(0.16, 12, 9), plateLight, [0, 0.74, 0]);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    put(mace, new THREE.BoxGeometry(0.08, 0.24, 0.12), plate, [Math.cos(a) * 0.16, 0.74, Math.sin(a) * 0.16], [0, -a, 0]);
  }
  put(mace, new THREE.ConeGeometry(0.08, 0.2, 6), trim, [0, 0.96, 0]);
  const cape = new THREE.Group();
  cape.position.set(0, 0.5, -0.3);
  body.add(cape);
  for (let i = 0; i < 3; i++) put(cape, new THREE.ConeGeometry(0.22, 0.9, 5), cloth, [(i - 1) * 0.2, -0.35, -0.05], [Math.PI + 0.12, 0, (i - 1) * 0.1], [1, 1, 0.3]);
  const glow = glowSprite(0xff9a5c, 1.3, group);
  glow.position.y = 1.9;
  let t = Math.random() * 10, flashT = 0, step = 0;
  return {
    group, type: "ironwarden", radius: 0.85, height: 2.1,
    update(dt, moving = false) {
      t += dt;
      if (flashT > 0) { flashT -= dt; ember.emissiveIntensity = 5; }
      else ember.emissiveIntensity = 2.0 + Math.sin(t * 3.1) * 0.45;
      step += dt * (moving ? 4.4 : 1.2);
      legs.forEach((l, i) => {
        l.hip.rotation.x = Math.sin(step + (i ? Math.PI : 0)) * (moving ? 0.34 : 0.03);
        l.knee.rotation.x = Math.max(0, Math.sin(step + (i ? Math.PI : 0) + 0.8)) * (moving ? 0.28 : 0.02);
      });
      body.position.y = 1.05 + Math.abs(Math.sin(step)) * (moving ? 0.035 : 0.008);
      body.rotation.z = Math.sin(step * 0.5) * (moving ? 0.04 : 0.01);
      helm.rotation.y = Math.sin(t * 0.5) * 0.12;
      helm.rotation.x = Math.sin(t * 0.8) * 0.02;
      arms.forEach((a, i) => {
        a.shoulder.rotation.x = Math.sin(step + (i ? Math.PI : 0)) * (moving ? 0.24 : 0.03);
        a.shoulder.rotation.z = (i ? -1 : 1) * 0.08 + Math.sin(t * 0.8 + i) * 0.03;
        a.elbow.rotation.x = -0.18 + Math.sin(t * 0.9 + i) * 0.04;
      });
      mace.rotation.z = 0.15 + Math.sin(t * 0.9) * 0.05;
      cape.rotation.x = 0.05 + Math.sin(t * 1.2) * 0.03 + (moving ? 0.08 : 0);
      glow.scale.setScalar(1.2 + Math.sin(t * 2.4) * 0.12);
    },
    hit() { flashT = 0.12; },
  };
}

export function createZenithGuard() {
  const group = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color: 0xe6d4a4, emissive: 0x7a6428, emissiveIntensity: 0.32, roughness: 0.35, metalness: 0.3 });
  const goldLight = new THREE.MeshStandardMaterial({ color: 0xffe8b0, emissive: 0xa8863c, emissiveIntensity: 0.42, roughness: 0.3, metalness: 0.2 });
  const robe = new THREE.MeshStandardMaterial({ color: 0xd8c89c, emissive: 0x5a4a22, emissiveIntensity: 0.12, roughness: 0.7, transparent: true, opacity: 0.92, side: THREE.DoubleSide });
  const light = basic(0xffdc90);
  const body = new THREE.Group();
  body.position.y = 1.4;
  group.add(body);

  put(body, new THREE.ConeGeometry(0.42, 1.9, 16, 1, true), robe, [0, -0.25, 0]);
  put(body, new THREE.CylinderGeometry(0.28, 0.44, 0.5, 14, 1, true), robe, [0, -0.85, 0]);
  const ribbons = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    const r = new THREE.Group();
    r.position.set(Math.cos(a) * 0.3, -0.55, Math.sin(a) * 0.3);
    body.add(r);
    put(r, new THREE.ConeGeometry(0.12, 1.15, 5), i % 2 ? robe : gold, [0, -0.5, 0], [Math.PI, 0, 0], [1, 1, 0.3]);
    ribbons.push({ group: r, a });
  }
  put(body, new THREE.CylinderGeometry(0.24, 0.32, 0.72, 14), gold, [0, 0.12, 0]);
  put(body, new THREE.SphereGeometry(0.3, 16, 12), goldLight, [0, 0.38, 0.04], [0, 0, 0], [1.0, 0.8, 0.8]);
  put(body, new THREE.TorusGeometry(0.27, 0.04, 6, 16), goldLight, [0, 0.52, 0], [Math.PI / 2, 0, 0]);
  put(body, new THREE.OctahedronGeometry(0.09, 0), light, [0, 0.34, 0.28], [0, 0, 0], [0.9, 1.2, 0.4]);
  for (const s of [-1, 1]) {
    put(body, new THREE.SphereGeometry(0.18, 12, 8, 0, TAU, 0, Math.PI * 0.55), goldLight, [s * 0.34, 0.5, 0], [0, 0, s * 0.25], [1.2, 0.7, 1.0]);
    put(body, new THREE.ConeGeometry(0.07, 0.3, 5), goldLight, [s * 0.46, 0.62, 0], [0, 0, s * 0.7]);
  }

  const head = new THREE.Group();
  head.position.set(0, 0.78, 0.02);
  body.add(head);
  put(head, new THREE.CylinderGeometry(0.08, 0.1, 0.14, 10), gold, [0, -0.12, 0]);
  put(head, new THREE.SphereGeometry(0.2, 18, 14), goldLight, [0, 0.02, 0], [0, 0, 0], [0.9, 1.08, 0.9]);
  put(head, new THREE.SphereGeometry(0.05, 8, 6), goldLight, [0, -0.02, 0.19], [0, 0, 0], [0.8, 0.9, 1]);
  put(head, new THREE.SphereGeometry(0.045, 8, 6), gold, [0, -0.09, 0.17], [0, 0, 0], [1.0, 0.3, 0.5]);
  for (const s of [-1, 1]) {
    put(head, new THREE.SphereGeometry(0.04, 8, 6), light, [s * 0.075, 0.03, 0.17], [0, 0, 0], [1.0, 0.7, 0.5]);
    put(head, new THREE.BoxGeometry(0.08, 0.015, 0.02), gold, [s * 0.075, 0.085, 0.17], [0, 0, s * 0.15]);
  }
  const crown = new THREE.Group();
  crown.position.set(0, 0.2, 0);
  head.add(crown);
  put(crown, new THREE.TorusGeometry(0.19, 0.02, 5, 18), goldLight, [0, 0, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    put(crown, new THREE.ConeGeometry(0.035, 0.2 + (i % 2) * 0.08, 5), light, [Math.cos(a) * 0.18, 0.1, Math.sin(a) * 0.18]);
  }
  const halo = new THREE.Group();
  halo.position.set(0, 0.95, -0.05);
  body.add(halo);
  put(halo, new THREE.TorusGeometry(0.38, 0.025, 5, 28), light, [0, 0, 0], [Math.PI / 2.2, 0, 0]);
  put(halo, new THREE.TorusGeometry(0.5, 0.015, 5, 30), light, [0, 0, 0], [Math.PI / 2.6, 0.4, 0]);

  const arms = [];
  for (const s of [-1, 1]) {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * 0.34, 0.46, 0);
    body.add(shoulder);
    put(shoulder, new THREE.CapsuleGeometry(0.075, 0.24, 4, 10), gold, [s * 0.04, -0.2, 0.02], [0.1, 0, s * 0.2]);
    const elbow = new THREE.Group();
    elbow.position.set(s * 0.08, -0.38, 0.04);
    shoulder.add(elbow);
    put(elbow, new THREE.CapsuleGeometry(0.06, 0.24, 4, 10), robe, [0, -0.16, 0.04], [0.2, 0, 0]);
    put(elbow, new THREE.TorusGeometry(0.07, 0.018, 5, 12), goldLight, [0, -0.3, 0.08], [Math.PI / 2, 0, 0]);
    const hand = new THREE.Group();
    hand.position.set(0, -0.34, 0.1);
    elbow.add(hand);
    put(hand, new THREE.SphereGeometry(0.06, 10, 8), goldLight, [0, 0, 0], [0, 0, 0], [0.9, 0.85, 1.1]);
    for (let f = 0; f < 4; f++) put(hand, new THREE.CapsuleGeometry(0.013, 0.05, 3, 5), goldLight, [-0.035 + f * 0.023, -0.065, 0.025], [0.4, 0, (f - 1.5) * 0.1]);
    put(hand, new THREE.OctahedronGeometry(0.05, 0), light, [0, -0.1, 0.06]);
    arms.push({ shoulder, elbow, hand, side: s });
  }
  const wings = [];
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const w = new THREE.Group();
      w.position.set(s * 0.28, 0.55 - k * 0.12, -0.18);
      w.rotation.set(0.1, s * 0.3, s * (0.35 + k * 0.22));
      body.add(w);
      put(w, new THREE.ConeGeometry(0.1, 0.85 - k * 0.12, 5), robe, [s * 0.28, 0.02, 0], [0, 0, s * 1.15], [1, 1, 0.25]);
      put(w, new THREE.ConeGeometry(0.045, 0.7 - k * 0.1, 5), light, [s * 0.28, 0.02, 0.02], [0, 0, s * 1.15], [1, 1, 0.2]);
      wings.push({ group: w, side: s, k });
    }
  }
  const motes = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    const m = put(body, new THREE.OctahedronGeometry(0.04, 0), light, [Math.cos(a) * 0.55, 0.1 + (i % 3) * 0.18, Math.sin(a) * 0.55]);
    m.castShadow = false;
    m.userData.keep = true;
    motes.push({ mesh: m, phase: a });
  }
  const glow = glowSprite(0xffd27a, 1.2, group);
  glow.position.y = 1.7;
  let t = Math.random() * 10, flashT = 0, step = 0;
  return {
    group, type: "zenithguard", radius: 0.7, height: 2.4,
    update(dt, moving = false) {
      t += dt;
      if (flashT > 0) { flashT -= dt; gold.emissiveIntensity = 2.4; }
      else gold.emissiveIntensity = 0.32 + Math.sin(t * 1.9) * 0.08;
      step += dt * (moving ? 4.8 : 1.1);
      body.position.y = 1.4 + Math.sin(step) * (moving ? 0.05 : 0.02);
      body.rotation.z = Math.sin(t * 0.8) * 0.03;
      head.rotation.y = Math.sin(t * 0.6) * 0.14;
      head.rotation.x = Math.sin(t * 0.9) * 0.02;
      halo.rotation.z += dt * 0.9;
      halo.rotation.y = Math.sin(t * 0.6) * 0.16;
      crown.rotation.y += dt * 0.35;
      for (const r of ribbons) r.group.rotation.x = Math.sin(t * 1.2 + r.a) * 0.08;
      for (const w of wings) w.group.rotation.z = w.side * (0.35 + w.k * 0.22) + Math.sin(t * 2.2 + w.k) * 0.12;
      arms.forEach((a, i) => {
        a.shoulder.rotation.x = -0.12 + Math.sin(t * 1.1 + i * Math.PI) * 0.1;
        a.elbow.rotation.x = -0.22 + Math.sin(t * 1.3 + i) * 0.06;
      });
      for (const m of motes) {
        const a = t * 0.7 + m.phase;
        m.mesh.position.set(Math.cos(a) * 0.55, 0.1 + Math.sin(t * 1.4 + m.phase) * 0.16 + m.phase * 0.04, Math.sin(a) * 0.55);
        m.mesh.rotation.y += dt * 1.4;
      }
      glow.scale.setScalar(1.15 + Math.sin(t * 2.2) * 0.14);
    },
    hit() { flashT = 0.12; },
  };
}

/* ======================= SHOPKEEPER ANIMALS ======================= */

function makeFox() {
  const g = new THREE.Group();
  const fur = M(0xc86a2a, { roughness: 0.95 }), furLight = M(0xf0e2c8, { roughness: 0.95 }), furDark = M(0x3a2a22, { roughness: 0.95 });
  const white = M(0xf8f0e0, { roughness: 0.9 }), nose = M(0x1a1210, { roughness: 0.5 }), vest = M(0x3a5a3a, { roughness: 0.9 });
  const leather = M(0x5a3f2a, { roughness: 0.9 }), gold = M(0xd8b060, { metalness: 0.4, roughness: 0.4 }), cap = M(0x4a6a3a, { roughness: 0.9 });
  const body = new THREE.Group(); g.add(body);
  for (const s of [-1, 1]) {
    put(body, new THREE.CapsuleGeometry(0.09, 0.22, 4, 8), furDark, [s * 0.14, 0.28, 0]);
    paw(body, furDark, [s * 0.14, 0.08, 0.06], 0.085);
  }
  put(body, new THREE.CapsuleGeometry(0.26, 0.42, 5, 12), fur, [0, 0.82, 0], [0, 0, 0], [1, 1, 0.85]);
  put(body, new THREE.SphereGeometry(0.2, 14, 10), white, [0, 0.82, 0.17], [0, 0, 0], [0.85, 1.15, 0.55]);
  put(body, new THREE.CylinderGeometry(0.27, 0.3, 0.36, 12, 1, true), vest, [0, 0.88, 0]);
  put(body, new THREE.CylinderGeometry(0.285, 0.29, 0.06, 12), leather, [0, 0.7, 0]);
  put(body, new THREE.BoxGeometry(0.07, 0.07, 0.03), gold, [0, 0.7, 0.29]);
  put(body, new THREE.BoxGeometry(0.18, 0.2, 0.1), leather, [0.3, 0.62, -0.02], [0, 0.2, 0.08]);
  const tail = new THREE.Group(); tail.position.set(0, 0.55, -0.22); body.add(tail);
  put(tail, new THREE.SphereGeometry(0.16, 12, 9), fur, [0, -0.02, -0.18], [0.5, 0, 0], [1, 0.8, 1.5]);
  put(tail, new THREE.SphereGeometry(0.14, 12, 9), fur, [0, 0.12, -0.38], [0.7, 0, 0], [1, 0.8, 1.4]);
  put(tail, new THREE.ConeGeometry(0.11, 0.26, 8), white, [0, 0.28, -0.56], [0.9, 0, 0]);
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.28, 1.02, 0); body.add(sh);
    put(sh, new THREE.CapsuleGeometry(0.075, 0.2, 4, 8), fur, [s * 0.03, -0.14, 0.02], [0.1, 0, s * 0.18]);
    const el = new THREE.Group(); el.position.set(s * 0.06, -0.28, 0.04); sh.add(el);
    put(el, new THREE.CapsuleGeometry(0.06, 0.18, 4, 8), furDark, [0, -0.1, 0.04], [0.25, 0, 0]);
    paw(el, furDark, [0, -0.24, 0.08], 0.07);
    arms.push({ sh, el, s });
  }
  const head = new THREE.Group(); head.position.set(0, 1.32, 0.02); body.add(head);
  put(head, new THREE.SphereGeometry(0.24, 18, 14), fur, [0, 0, 0], [0, 0, 0], [1, 0.95, 1.0]);
  put(head, new THREE.SphereGeometry(0.15, 14, 10), white, [0, -0.06, 0.2], [0, 0, 0], [0.95, 0.72, 1.25]);
  put(head, new THREE.SphereGeometry(0.055, 10, 8), nose, [0, -0.03, 0.36], [0, 0, 0], [1.1, 0.8, 0.8]);
  put(head, new THREE.SphereGeometry(0.09, 10, 7), white, [0, -0.13, 0.14], [0, 0, 0], [0.9, 0.45, 1.1]);
  for (const s of [-1, 1]) {
    const ear = new THREE.Group(); ear.position.set(s * 0.15, 0.18, -0.02); head.add(ear);
    put(ear, new THREE.ConeGeometry(0.1, 0.3, 6), fur, [0, 0.12, 0], [0.1, 0, s * 0.2]);
    put(ear, new THREE.ConeGeometry(0.055, 0.2, 5), furLight, [0, 0.11, 0.025], [0.1, 0, s * 0.2]);
    put(ear, new THREE.ConeGeometry(0.035, 0.12, 5), furDark, [0, 0.28, 0], [0.1, 0, s * 0.2]);
    eye(head, [s * 0.105, 0.04, 0.2], 0.045, 0x6a8a3a, { rot: [0, s * 0.25, 0] });
    put(head, new THREE.BoxGeometry(0.1, 0.025, 0.04), furDark, [s * 0.1, 0.11, 0.19], [0, 0, s * 0.2]);
    put(head, new THREE.ConeGeometry(0.03, 0.12, 5), white, [s * 0.16, -0.08, 0.12], [0.2, 0, s * 0.9]);
  }
  put(head, new THREE.CylinderGeometry(0.22, 0.25, 0.08, 12), cap, [0, 0.24, 0.02], [0.05, 0, 0]);
  put(head, new THREE.ConeGeometry(0.16, 0.16, 10), cap, [0, 0.32, 0.02], [0.05, 0, 0]);
  put(head, new THREE.ConeGeometry(0.035, 0.22, 5), gold, [0.16, 0.32, 0.02], [0.2, 0, -0.5]);
  let t = Math.random() * 10;
  return { group: g, radius: 0.55, height: 1.65, update(dt) { t += dt; body.position.y = Math.sin(t * 1.5) * 0.01; head.rotation.y = Math.sin(t * 0.45) * 0.16; head.rotation.x = Math.sin(t * 0.8) * 0.025; tail.rotation.y = Math.sin(t * 1.8) * 0.22; tail.rotation.x = Math.sin(t * 1.2) * 0.06; arms.forEach((a, i) => { a.sh.rotation.x = Math.sin(t * 0.9 + i * Math.PI) * 0.05; a.el.rotation.x = -0.18 + Math.sin(t * 1.1 + i) * 0.04; }); } };
}

function makeHeron() {
  const g = new THREE.Group();
  const feather = M(0x7a9aa8, { roughness: 0.9 }), light = M(0xd8e4e8, { roughness: 0.9 }), dark = M(0x3a4a58, { roughness: 0.9 });
  const beak = M(0xd8a84a, { roughness: 0.5 }), leg = M(0x4a4a3a, { roughness: 0.8 }), reed = M(0x8a9a4a, { roughness: 0.9 }), leather = M(0x5a3f2a, { roughness: 0.9 });
  const body = new THREE.Group(); g.add(body);
  for (const s of [-1, 1]) {
    put(body, new THREE.CylinderGeometry(0.035, 0.045, 0.42, 8), leg, [s * 0.11, 0.42, 0]);
    put(body, new THREE.SphereGeometry(0.055, 8, 6), leg, [s * 0.11, 0.22, 0.02]);
    put(body, new THREE.CylinderGeometry(0.03, 0.04, 0.36, 8), leg, [s * 0.11, 0.12, 0]);
    for (let k = 0; k < 3; k++) put(body, new THREE.ConeGeometry(0.025, 0.16, 5), leg, [s * 0.11 + (k - 1) * 0.05, 0.03, 0.08], [Math.PI / 2, 0, (k - 1) * 0.35]);
  }
  put(body, new THREE.SphereGeometry(0.3, 18, 14), feather, [0, 0.92, 0], [0, 0, 0], [1.0, 1.15, 0.85]);
  put(body, new THREE.SphereGeometry(0.22, 14, 10), light, [0, 0.9, 0.16], [0, 0, 0], [0.9, 1.1, 0.55]);
  for (const s of [-1, 1]) {
    put(body, new THREE.SphereGeometry(0.24, 14, 10), feather, [s * 0.24, 0.92, -0.04], [0, 0, s * 0.15], [0.55, 1.2, 0.9]);
    for (let k = 0; k < 3; k++) put(body, new THREE.ConeGeometry(0.07, 0.42 - k * 0.06, 5), dark, [s * 0.32, 0.72 + k * 0.12, -0.16], [0.2, 0, s * 0.2], [0.8, 1, 0.35]);
  }
  const tail = new THREE.Group(); tail.position.set(0, 0.78, -0.24); body.add(tail);
  for (let i = 0; i < 3; i++) put(tail, new THREE.ConeGeometry(0.07, 0.42, 5), i % 2 ? dark : feather, [(i - 1) * 0.08, -0.12, -0.16], [Math.PI + 0.5, 0, (i - 1) * 0.15], [0.8, 1, 0.35]);
  const neck = new THREE.Group(); neck.position.set(0, 1.08, 0.04); body.add(neck);
  put(neck, new THREE.CylinderGeometry(0.075, 0.1, 0.34, 10), feather, [0, 0.14, 0.02], [-0.15, 0, 0]);
  put(neck, new THREE.CylinderGeometry(0.065, 0.075, 0.26, 10), light, [0, 0.38, 0.08], [-0.25, 0, 0]);
  const head = new THREE.Group(); head.position.set(0, 0.56, 0.14); neck.add(head);
  put(head, new THREE.SphereGeometry(0.15, 16, 12), feather, [0, 0, 0], [0, 0, 0], [1, 0.95, 1.05]);
  put(head, new THREE.SphereGeometry(0.11, 12, 9), light, [0, -0.02, 0.08], [0, 0, 0], [0.95, 0.85, 0.9]);
  put(head, new THREE.ConeGeometry(0.055, 0.42, 8), beak, [0, -0.03, 0.3], [Math.PI / 2, 0, 0]);
  put(head, new THREE.ConeGeometry(0.03, 0.18, 6), beak, [0, -0.07, 0.2], [Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) {
    eye(head, [s * 0.1, 0.03, 0.1], 0.035, 0xd8c040, { rot: [0, s * 0.55, 0] });
    put(head, new THREE.ConeGeometry(0.03, 0.26, 5), dark, [s * 0.06, 0.16, -0.12], [-0.8, 0, s * 0.3]);
  }
  put(head, new THREE.ConeGeometry(0.3, 0.14, 14), reed, [0, 0.16, 0], [0.05, 0, 0]);
  put(head, new THREE.CylinderGeometry(0.18, 0.22, 0.08, 12), reed, [0, 0.22, 0], [0.05, 0, 0]);
  put(body, new THREE.BoxGeometry(0.2, 0.24, 0.1), leather, [0.28, 0.72, -0.04], [0, 0.2, 0.08]);
  put(body, new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6), leather, [0.16, 0.95, 0.16], [0.2, 0, -0.5]);
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.28, 1.02, 0.02); body.add(sh);
    put(sh, new THREE.CapsuleGeometry(0.06, 0.2, 4, 8), feather, [s * 0.04, -0.12, 0.02], [0.1, 0, s * 0.2]);
    const el = new THREE.Group(); el.position.set(s * 0.08, -0.26, 0.04); sh.add(el);
    put(el, new THREE.ConeGeometry(0.07, 0.34, 5), feather, [0, -0.14, 0.04], [0.2, 0, 0], [0.8, 1, 0.4]);
    put(el, new THREE.ConeGeometry(0.04, 0.22, 5), dark, [0, -0.26, 0.06], [0.2, 0, 0], [0.8, 1, 0.4]);
    arms.push({ sh, el, s });
  }
  let t = Math.random() * 10;
  return { group: g, radius: 0.55, height: 1.85, update(dt) { t += dt; body.position.y = Math.sin(t * 1.3) * 0.008; neck.rotation.y = Math.sin(t * 0.4) * 0.14; head.rotation.y = Math.sin(t * 0.55) * 0.12; head.rotation.x = Math.sin(t * 0.9) * 0.04; tail.rotation.y = Math.sin(t * 1.4) * 0.12; arms.forEach((a, i) => { a.sh.rotation.x = Math.sin(t * 0.8 + i * Math.PI) * 0.05; a.el.rotation.x = -0.12 + Math.sin(t * 1 + i) * 0.04; }); } };
}

function makeSalamander() {
  const g = new THREE.Group();
  const skin = M(0xd85a2a, { roughness: 0.7 }), dark = M(0x3a2a24, { roughness: 0.85 }), belly = M(0xf0b060, { roughness: 0.85 });
  const spot = M(0xffd070, { emissive: 0xff8a3c, emissiveIntensity: 0.5, roughness: 0.6 }), cloth = M(0x5a3a2a, { roughness: 0.95 }), leather = M(0x3a2a22, { roughness: 0.9 });
  const body = new THREE.Group(); g.add(body);
  for (const s of [-1, 1]) {
    put(body, new THREE.CapsuleGeometry(0.1, 0.2, 4, 8), skin, [s * 0.16, 0.28, 0]);
    put(body, new THREE.SphereGeometry(0.1, 10, 8), skin, [s * 0.16, 0.08, 0.06], [0, 0, 0], [1, 0.55, 1.35]);
    for (let k = 0; k < 3; k++) put(body, new THREE.ConeGeometry(0.025, 0.08, 5), dark, [s * 0.16 + (k - 1) * 0.05, 0.04, 0.18], [Math.PI / 2, 0, (k - 1) * 0.3]);
  }
  put(body, new THREE.CapsuleGeometry(0.28, 0.42, 5, 12), skin, [0, 0.82, 0], [0, 0, 0], [1, 1, 0.85]);
  put(body, new THREE.SphereGeometry(0.22, 14, 10), belly, [0, 0.82, 0.17], [0, 0, 0], [0.9, 1.15, 0.55]);
  put(body, new THREE.CylinderGeometry(0.29, 0.31, 0.14, 12), cloth, [0, 0.66, 0]);
  put(body, new THREE.BoxGeometry(0.2, 0.22, 0.1), leather, [0.3, 0.62, -0.02], [0, 0.2, 0.08]);
  const tail = new THREE.Group(); tail.position.set(0, 0.55, -0.22); body.add(tail);
  put(tail, new THREE.CapsuleGeometry(0.14, 0.34, 4, 10), skin, [0, -0.08, -0.24], [-0.9, 0, 0], [1, 0.8, 1]);
  put(tail, new THREE.CapsuleGeometry(0.09, 0.3, 4, 10), skin, [0, -0.18, -0.52], [-1.1, 0, 0], [1, 0.8, 1]);
  put(tail, new THREE.ConeGeometry(0.08, 0.26, 6), skin, [0, -0.24, -0.74], [-1.25, 0, 0]);
  for (let i = 0; i < 4; i++) put(tail, new THREE.ConeGeometry(0.04, 0.16, 5), spot, [0, 0.02 - i * 0.03, -0.12 - i * 0.16], [-0.8, 0, 0]);
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.3, 1.0, 0); body.add(sh);
    put(sh, new THREE.CapsuleGeometry(0.075, 0.2, 4, 8), skin, [s * 0.03, -0.14, 0.02], [0.1, 0, s * 0.2]);
    const el = new THREE.Group(); el.position.set(s * 0.06, -0.28, 0.04); sh.add(el);
    put(el, new THREE.CapsuleGeometry(0.06, 0.18, 4, 8), skin, [0, -0.1, 0.04], [0.25, 0, 0]);
    const hand = new THREE.Group(); hand.position.set(0, -0.24, 0.08); el.add(hand);
    put(hand, new THREE.SphereGeometry(0.07, 10, 8), skin, [0, 0, 0], [0, 0, 0], [1, 0.7, 1.1]);
    for (let f = 0; f < 4; f++) put(hand, new THREE.CapsuleGeometry(0.016, 0.05, 3, 5), skin, [-0.045 + f * 0.03, -0.04, 0.05], [0.4, 0, (f - 1.5) * 0.15]);
    arms.push({ sh, el, s });
  }
  const head = new THREE.Group(); head.position.set(0, 1.32, 0.02); body.add(head);
  put(head, new THREE.SphereGeometry(0.24, 18, 14), skin, [0, 0, 0], [0, 0, 0], [1.05, 0.85, 1.0]);
  put(head, new THREE.SphereGeometry(0.16, 14, 10), belly, [0, -0.06, 0.18], [0, 0, 0], [0.95, 0.6, 1.15]);
  for (const s of [-1, 1]) {
    put(head, new THREE.SphereGeometry(0.04, 8, 6), dark, [s * 0.07, 0.02, 0.3]);
    eye(head, [s * 0.14, 0.08, 0.16], 0.045, 0xffd040, { rot: [0, s * 0.5, 0] });
    put(head, new THREE.BoxGeometry(0.11, 0.03, 0.05), dark, [s * 0.13, 0.16, 0.15], [0, 0, s * 0.3]);
    for (let k = 0; k < 3; k++) put(head, new THREE.ConeGeometry(0.03, 0.22, 5), spot, [s * 0.2, 0.12 - k * 0.04, -0.1], [0.2, 0, s * 0.9 + k * 0.2]);
  }
  put(head, new THREE.BoxGeometry(0.16, 0.02, 0.04), dark, [0, -0.1, 0.26]);
  let t = Math.random() * 10;
  return { group: g, radius: 0.55, height: 1.5, update(dt) { t += dt; body.position.y = Math.sin(t * 1.5) * 0.01; head.rotation.y = Math.sin(t * 0.5) * 0.16; head.rotation.x = Math.sin(t * 0.8) * 0.03; tail.rotation.y = Math.sin(t * 1.8) * 0.25; tail.rotation.x = Math.sin(t * 1.2) * 0.06; arms.forEach((a, i) => { a.sh.rotation.x = Math.sin(t * 0.9 + i * Math.PI) * 0.05; a.el.rotation.x = -0.18 + Math.sin(t * 1.1 + i) * 0.04; }); } };
}

function makeMole() {
  const g = new THREE.Group();
  const fur = M(0x3a3238, { roughness: 1 }), light = M(0x6a5a60, { roughness: 1 }), pink = M(0xd89a9a, { roughness: 0.7 }), claw = M(0xd8d0c0, { roughness: 0.5 });
  const helmet = M(0x6a5a3a, { metalness: 0.4, roughness: 0.5 }), lamp = M(0xffe0a0, { emissive: 0xffb040, emissiveIntensity: 1.8, roughness: 0.3 });
  const vest = M(0x4a3a2a, { roughness: 0.95 }), crystal = M(0x8fd8e8, { emissive: 0x3a7f9a, emissiveIntensity: 0.8, roughness: 0.3 }), leather = M(0x3a2a1e, { roughness: 0.9 });
  const body = new THREE.Group(); g.add(body);
  for (const s of [-1, 1]) {
    put(body, new THREE.CapsuleGeometry(0.11, 0.18, 4, 8), fur, [s * 0.16, 0.26, 0]);
    put(body, new THREE.SphereGeometry(0.12, 10, 8), pink, [s * 0.16, 0.08, 0.08], [0, 0, 0], [1, 0.55, 1.4]);
    for (let k = 0; k < 3; k++) put(body, new THREE.ConeGeometry(0.03, 0.1, 5), claw, [s * 0.16 + (k - 1) * 0.055, 0.04, 0.2], [Math.PI / 2, 0, (k - 1) * 0.3]);
  }
  put(body, new THREE.SphereGeometry(0.34, 18, 14), fur, [0, 0.78, 0], [0, 0, 0], [1.0, 1.15, 0.9]);
  put(body, new THREE.SphereGeometry(0.24, 14, 10), light, [0, 0.78, 0.18], [0, 0, 0], [0.9, 1.1, 0.55]);
  put(body, new THREE.CylinderGeometry(0.3, 0.34, 0.3, 12, 1, true), vest, [0, 0.82, 0]);
  put(body, new THREE.BoxGeometry(0.2, 0.22, 0.1), leather, [0.32, 0.62, -0.02], [0, 0.2, 0.08]);
  for (let i = 0; i < 3; i++) put(body, new THREE.OctahedronGeometry(0.05, 0), crystal, [0.32 + (i - 1) * 0.04, 0.78, 0.02], [0, i, 0], [0.7, 1.4, 0.7]);
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.34, 0.95, 0); body.add(sh);
    put(sh, new THREE.CapsuleGeometry(0.09, 0.18, 4, 8), fur, [s * 0.03, -0.12, 0.02], [0.1, 0, s * 0.2]);
    const el = new THREE.Group(); el.position.set(s * 0.06, -0.26, 0.04); sh.add(el);
    put(el, new THREE.CapsuleGeometry(0.075, 0.16, 4, 8), fur, [0, -0.1, 0.04], [0.25, 0, 0]);
    const hand = new THREE.Group(); hand.position.set(0, -0.22, 0.08); el.add(hand);
    put(hand, new THREE.SphereGeometry(0.09, 10, 8), pink, [0, 0, 0], [0, 0, 0], [1, 0.7, 1.1]);
    for (let f = 0; f < 3; f++) put(hand, new THREE.ConeGeometry(0.035, 0.18, 5), claw, [-0.06 + f * 0.06, -0.08, 0.08], [0.5, 0, (f - 1) * 0.25]);
    arms.push({ sh, el, s });
  }
  const head = new THREE.Group(); head.position.set(0, 1.28, 0.02); body.add(head);
  put(head, new THREE.SphereGeometry(0.24, 18, 14), fur, [0, 0, 0], [0, 0, 0], [1, 0.95, 1.0]);
  put(head, new THREE.ConeGeometry(0.12, 0.26, 10), pink, [0, -0.05, 0.26], [Math.PI / 2, 0, 0]);
  put(head, new THREE.SphereGeometry(0.055, 10, 8), pink, [0, -0.04, 0.38]);
  for (const s of [-1, 1]) {
    put(head, new THREE.SphereGeometry(0.05, 8, 6), pink, [s * 0.17, 0.1, -0.02], [0, 0, 0], [0.8, 1, 0.5]);
    put(head, new THREE.TorusGeometry(0.06, 0.012, 5, 12), M(0xd8b060, { metalness: 0.5, roughness: 0.35 }), [s * 0.1, 0.04, 0.2], [0, s * 0.25, 0]);
    put(head, new THREE.SphereGeometry(0.025, 8, 6), basic(0x1a1010), [s * 0.1, 0.04, 0.22]);
    for (let k = 0; k < 3; k++) put(head, new THREE.CylinderGeometry(0.005, 0.005, 0.14, 4), M(0xe8e0d0, { roughness: 0.6 }), [s * 0.14, -k * 0.03, 0.2], [0, 0, s * 0.9]);
  }
  put(head, new THREE.SphereGeometry(0.25, 16, 10, 0, TAU, 0, Math.PI * 0.55), helmet, [0, 0.12, 0], [0, 0, 0], [1.05, 0.8, 1.05]);
  put(head, new THREE.CylinderGeometry(0.06, 0.07, 0.1, 10), helmet, [0, 0.22, 0.2], [Math.PI / 2, 0, 0]);
  const lampMesh = put(head, new THREE.SphereGeometry(0.055, 10, 8), lamp, [0, 0.22, 0.26]);
  lampMesh.castShadow = false;
  const glow = glowSprite(0xffc27a, 0.7, head); glow.position.set(0, 0.22, 0.3);
  let t = Math.random() * 10;
  return { group: g, radius: 0.55, height: 1.45, update(dt) { t += dt; body.position.y = Math.sin(t * 1.4) * 0.008; head.rotation.y = Math.sin(t * 0.45) * 0.15; head.rotation.x = Math.sin(t * 0.8) * 0.025; arms.forEach((a, i) => { a.sh.rotation.x = Math.sin(t * 0.8 + i * Math.PI) * 0.05; a.el.rotation.x = -0.2 + Math.sin(t * 1 + i) * 0.04; }); lampMesh.scale.setScalar(1 + Math.sin(t * 3) * 0.05); glow.scale.setScalar(0.7 + Math.sin(t * 2.4) * 0.05); } };
}

function makeCrab() {
  const g = new THREE.Group();
  const shell = M(0xc84a2a, { roughness: 0.5 }), light = M(0xf08a5a, { roughness: 0.55 }), belly = M(0xf0c8a0, { roughness: 0.8 });
  const eyeStalk = M(0xd85a3a, { roughness: 0.7 }), white = M(0xf8f0e0, { roughness: 0.35 }), pupil = basic(0x1a1010);
  const cloth = M(0x3a5a6a, { roughness: 0.95 }), rope = M(0xd8c090, { roughness: 0.9 });
  const body = new THREE.Group(); g.add(body);
  for (const s of [-1, 1]) {
    for (let k = 0; k < 2; k++) {
      const hip = new THREE.Group(); hip.position.set(s * 0.3, 0.42, -0.1 + k * 0.2); body.add(hip);
      put(hip, new THREE.CylinderGeometry(0.04, 0.05, 0.26, 6), shell, [s * 0.12, -0.1, 0], [0, 0, s * 0.9]);
      put(hip, new THREE.CylinderGeometry(0.03, 0.04, 0.24, 6), light, [s * 0.24, -0.22, 0], [0, 0, -s * 0.3]);
      put(hip, new THREE.ConeGeometry(0.035, 0.1, 5), shell, [s * 0.3, -0.34, 0], [Math.PI, 0, 0]);
    }
  }
  put(body, new THREE.SphereGeometry(0.38, 18, 14), shell, [0, 0.78, 0], [0, 0, 0], [1.25, 0.75, 0.9]);
  put(body, new THREE.SphereGeometry(0.3, 16, 12), belly, [0, 0.68, 0.08], [0, 0, 0], [1.1, 0.55, 0.8]);
  for (let i = 0; i < 3; i++) put(body, new THREE.TorusGeometry(0.28 - i * 0.04, 0.02, 5, 14, Math.PI), light, [0, 0.64 - i * 0.04, 0.12], [0, 0, 0], [1, 1, 0.6]);
  put(body, new THREE.CylinderGeometry(0.34, 0.36, 0.1, 14, 1, true), cloth, [0, 0.58, 0]);
  put(body, new THREE.TorusGeometry(0.35, 0.025, 5, 16), rope, [0, 0.58, 0], [Math.PI / 2, 0, 0]);
  const eyes = [];
  for (const s of [-1, 1]) {
    const st = new THREE.Group(); st.position.set(s * 0.14, 1.02, 0.12); body.add(st);
    put(st, new THREE.CylinderGeometry(0.03, 0.04, 0.2, 8), eyeStalk, [0, 0.1, 0]);
    put(st, new THREE.SphereGeometry(0.075, 12, 9), white, [0, 0.22, 0.02]);
    put(st, new THREE.SphereGeometry(0.04, 8, 6), pupil, [0, 0.22, 0.075]);
    put(st, new THREE.SphereGeometry(0.015, 5, 4), basic(0xffffff), [0.025, 0.245, 0.095]);
    eyes.push(st);
  }
  const claws = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.42, 0.82, 0.04); body.add(sh);
    put(sh, new THREE.CapsuleGeometry(0.075, 0.18, 4, 8), shell, [s * 0.08, -0.1, 0.02], [0, 0, s * 0.5]);
    const el = new THREE.Group(); el.position.set(s * 0.16, -0.22, 0.04); sh.add(el);
    put(el, new THREE.CapsuleGeometry(0.065, 0.14, 4, 8), light, [s * 0.06, -0.08, 0.04], [0, 0, s * 0.3]);
    const claw = new THREE.Group(); claw.position.set(s * 0.12, -0.2, 0.08); el.add(claw);
    put(claw, new THREE.SphereGeometry(0.13, 12, 9), shell, [0, 0, 0], [0, 0, 0], [1.1, 0.8, 1.2]);
    put(claw, new THREE.ConeGeometry(0.07, 0.22, 6), light, [s * 0.05, -0.04, 0.16], [Math.PI / 2, 0, s * 0.25]);
    put(claw, new THREE.ConeGeometry(0.055, 0.18, 6), shell, [-s * 0.05, -0.04, 0.14], [Math.PI / 2, 0, -s * 0.25]);
    claws.push({ sh, el, claw, s });
  }
  put(body, new THREE.BoxGeometry(0.14, 0.025, 0.04), pupil, [0, 0.68, 0.36]);
  let t = Math.random() * 10;
  return { group: g, radius: 0.6, height: 1.5, update(dt) { t += dt; body.position.y = Math.sin(t * 1.5) * 0.01; body.rotation.z = Math.sin(t * 0.7) * 0.015; eyes.forEach((e, i) => { e.rotation.z = Math.sin(t * 1.2 + i * Math.PI) * 0.08; e.rotation.x = Math.sin(t * 0.9 + i) * 0.05; }); claws.forEach((c, i) => { c.sh.rotation.x = Math.sin(t * 0.9 + i * Math.PI) * 0.06; c.el.rotation.x = -0.15 + Math.sin(t * 1.1 + i) * 0.05; c.claw.rotation.z = Math.sin(t * 1.4 + i) * 0.06; }); } };
}

function makeOwl() {
  const g = new THREE.Group();
  const feather = M(0x6a4a32, { roughness: 0.95 }), light = M(0xe8d8b8, { roughness: 0.9 }), dark = M(0x3a2a22, { roughness: 0.9 });
  const beak = M(0xd8a84a, { roughness: 0.5 }), cloak = M(0x2a2a5a, { roughness: 0.9 }), star = M(0xffe8a0, { emissive: 0xffd070, emissiveIntensity: 0.8, roughness: 0.4 });
  const leather = M(0x4a3524, { roughness: 0.9 }), talon = M(0x3a2a22, { roughness: 0.6 });
  const body = new THREE.Group(); g.add(body);
  for (const s of [-1, 1]) {
    put(body, new THREE.CapsuleGeometry(0.07, 0.16, 4, 8), feather, [s * 0.12, 0.26, 0]);
    for (let k = 0; k < 3; k++) put(body, new THREE.ConeGeometry(0.03, 0.12, 5), talon, [s * 0.12 + (k - 1) * 0.05, 0.06, 0.06], [Math.PI / 2, 0, (k - 1) * 0.3]);
  }
  put(body, new THREE.SphereGeometry(0.34, 18, 14), feather, [0, 0.82, 0], [0, 0, 0], [1, 1.15, 0.9]);
  put(body, new THREE.SphereGeometry(0.24, 14, 10), light, [0, 0.8, 0.2], [0, 0, 0], [0.85, 1.0, 0.5]);
  for (let i = 0; i < 5; i++) put(body, new THREE.ConeGeometry(0.05, 0.14, 5), light, [(i - 2) * 0.07, 0.62 + (i % 2) * 0.05, 0.3], [Math.PI, 0, 0], [1, 1, 0.5]);
  put(body, new THREE.SphereGeometry(0.38, 16, 10, 0, TAU, 0, Math.PI * 0.45), cloak, [0, 0.95, 0], [0, 0, 0], [1.0, 0.55, 0.9]);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + 0.3;
    const s = put(body, new THREE.OctahedronGeometry(0.03, 0), star, [Math.cos(a) * 0.3, 1.04, Math.sin(a) * 0.22]);
    s.castShadow = false;
  }
  const wings = [];
  for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(s * 0.3, 0.82, -0.02); body.add(w);
    put(w, new THREE.SphereGeometry(0.22, 14, 10), feather, [0, 0, 0], [0, 0, s * 0.12], [0.5, 1.25, 0.85]);
    for (let k = 0; k < 3; k++) put(w, new THREE.ConeGeometry(0.06, 0.3 - k * 0.04, 5), dark, [0, -0.12 - k * 0.03, -0.16], [0.2, 0, s * 0.2], [0.8, 1, 0.35]);
    wings.push(w);
  }
  const tail = new THREE.Group(); tail.position.set(0, 0.6, -0.26); body.add(tail);
  for (let i = 0; i < 3; i++) put(tail, new THREE.ConeGeometry(0.09, 0.4, 5), i % 2 ? dark : feather, [(i - 1) * 0.08, -0.1, -0.14], [Math.PI + 0.55, 0, (i - 1) * 0.15], [0.8, 1, 0.4]);
  const head = new THREE.Group(); head.position.set(0, 1.36, 0.02); body.add(head);
  put(head, new THREE.SphereGeometry(0.27, 18, 14), feather, [0, 0, 0], [0, 0, 0], [1.05, 0.95, 0.95]);
  for (const s of [-1, 1]) {
    put(head, new THREE.SphereGeometry(0.15, 14, 10), light, [s * 0.1, 0.01, 0.16], [0, 0, 0], [0.85, 0.9, 0.38]);
    eye(head, [s * 0.1, 0.03, 0.21], 0.075, 0xffd060, { rot: [0, s * 0.15, 0] });
    put(head, new THREE.BoxGeometry(0.12, 0.035, 0.04), dark, [s * 0.1, 0.14, 0.2], [0, 0, s * 0.25]);
    put(head, new THREE.ConeGeometry(0.07, 0.26, 6), feather, [s * 0.17, 0.22, -0.02], [0.1, 0, s * 0.35]);
    put(head, new THREE.ConeGeometry(0.035, 0.16, 5), dark, [s * 0.18, 0.28, -0.02], [0.1, 0, s * 0.35]);
  }
  put(head, new THREE.ConeGeometry(0.06, 0.18, 6), beak, [0, -0.05, 0.28], [Math.PI / 2, 0, 0]);
  put(head, new THREE.ConeGeometry(0.035, 0.1, 5), beak, [0, -0.1, 0.24], [Math.PI / 2, 0, 0]);
  put(body, new THREE.BoxGeometry(0.18, 0.22, 0.1), leather, [-0.3, 0.62, -0.02], [0, -0.2, -0.08]);
  put(body, new THREE.CylinderGeometry(0.02, 0.02, 0.55, 6), leather, [-0.16, 0.95, 0.16], [0.2, 0, 0.5]);
  let t = Math.random() * 10;
  return { group: g, radius: 0.55, height: 1.65, update(dt) { t += dt; body.position.y = Math.sin(t * 1.4) * 0.008; head.rotation.y = Math.sin(t * 0.5) * 0.22; head.rotation.z = Math.sin(t * 0.7) * 0.04; wings.forEach((w, i) => { w.rotation.z = Math.sin(t * 0.8 + i * Math.PI) * 0.04; }); tail.rotation.y = Math.sin(t * 1.3) * 0.12; } };
}

function makeCat() {
  const g = new THREE.Group();
  const fur = M(0xe8e8e8, { roughness: 1 }), shade = M(0xb8c0c8, { roughness: 1 }), pink = M(0xe8a0a0, { roughness: 0.8 });
  const white = M(0xf8f8f8, { roughness: 0.95 }), scarf = M(0x8a3a3a, { roughness: 0.95 }), gold = M(0xd8b060, { metalness: 0.5, roughness: 0.35 });
  const nose = M(0xd88a8a, { roughness: 0.6 }), leather = M(0x4a3524, { roughness: 0.9 });
  const body = new THREE.Group(); g.add(body);
  for (const s of [-1, 1]) {
    put(body, new THREE.CapsuleGeometry(0.09, 0.22, 4, 8), fur, [s * 0.14, 0.28, 0]);
    paw(body, shade, [s * 0.14, 0.08, 0.06], 0.085);
  }
  put(body, new THREE.CapsuleGeometry(0.27, 0.42, 5, 12), fur, [0, 0.82, 0], [0, 0, 0], [1, 1, 0.85]);
  put(body, new THREE.SphereGeometry(0.22, 14, 10), white, [0, 0.82, 0.18], [0, 0, 0], [0.85, 1.15, 0.55]);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU;
    put(body, new THREE.ConeGeometry(0.07, 0.2, 5), i % 2 ? shade : fur, [Math.cos(a) * 0.24, 1.04, Math.sin(a) * 0.2], [0.5, a, 0]);
  }
  put(body, new THREE.TorusGeometry(0.25, 0.065, 6, 16), scarf, [0, 1.08, 0], [Math.PI / 2, 0, 0]);
  put(body, new THREE.BoxGeometry(0.12, 0.38, 0.05), scarf, [0.2, 0.88, 0.2], [0.1, 0, -0.12]);
  for (let i = 0; i < 3; i++) put(body, new THREE.BoxGeometry(0.13, 0.03, 0.055), white, [0.2, 0.74 + i * 0.05, 0.22], [0.1, 0, -0.12]);
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.29, 1.02, 0); body.add(sh);
    put(sh, new THREE.CapsuleGeometry(0.08, 0.2, 4, 8), fur, [s * 0.03, -0.14, 0.02], [0.1, 0, s * 0.18]);
    const el = new THREE.Group(); el.position.set(s * 0.06, -0.28, 0.04); sh.add(el);
    put(el, new THREE.CapsuleGeometry(0.065, 0.18, 4, 8), fur, [0, -0.1, 0.04], [0.25, 0, 0]);
    paw(el, white, [0, -0.24, 0.08], 0.075);
    arms.push({ sh, el, s });
  }
  const tail = new THREE.Group(); tail.position.set(0, 0.55, -0.24); body.add(tail);
  put(tail, new THREE.CapsuleGeometry(0.075, 0.34, 4, 8), fur, [0, -0.04, -0.2], [0.7, 0, 0]);
  put(tail, new THREE.CapsuleGeometry(0.065, 0.3, 4, 8), shade, [0, 0.16, -0.42], [0.35, 0, 0]);
  put(tail, new THREE.ConeGeometry(0.085, 0.24, 8), fur, [0, 0.38, -0.5], [-0.1, 0, 0]);
  const head = new THREE.Group(); head.position.set(0, 1.36, 0.02); body.add(head);
  put(head, new THREE.SphereGeometry(0.25, 18, 14), fur, [0, 0, 0], [0, 0, 0], [1.05, 0.95, 1.0]);
  put(head, new THREE.SphereGeometry(0.15, 14, 10), white, [0, -0.07, 0.19], [0, 0, 0], [1.0, 0.72, 1.0]);
  put(head, new THREE.SphereGeometry(0.05, 10, 8), nose, [0, -0.03, 0.33], [0, 0, 0], [1.1, 0.8, 0.8]);
  put(head, new THREE.SphereGeometry(0.075, 10, 7), white, [0, -0.14, 0.12], [0, 0, 0], [0.9, 0.45, 1.0]);
  for (const s of [-1, 1]) {
    const ear = new THREE.Group(); ear.position.set(s * 0.16, 0.19, 0); head.add(ear);
    put(ear, new THREE.ConeGeometry(0.11, 0.28, 6), fur, [0, 0.12, 0], [0.08, 0, s * 0.25]);
    put(ear, new THREE.ConeGeometry(0.06, 0.18, 5), pink, [0, 0.11, 0.025], [0.08, 0, s * 0.25]);
    eye(head, [s * 0.11, 0.04, 0.2], 0.06, 0x6ac86a, { rot: [0, s * 0.22, 0] });
    put(head, new THREE.BoxGeometry(0.022, 0.085, 0.02), basic(0x0a1a0a), [s * 0.11, 0.04, 0.255], [0, s * 0.22, 0]);
    put(head, new THREE.TorusGeometry(0.085, 0.012, 5, 16), gold, [s * 0.11, 0.04, 0.235], [0, s * 0.22, 0]);
    put(head, new THREE.BoxGeometry(0.12, 0.03, 0.04), shade, [s * 0.11, 0.13, 0.19], [0, 0, -s * 0.18]);
    for (let k = 0; k < 3; k++) put(head, new THREE.CylinderGeometry(0.006, 0.006, 0.2, 4), white, [s * 0.19, -0.04 - k * 0.015, 0.25], [0, 0, s * (1.35 + k * 0.08)]);
  }
  put(head, new THREE.TorusGeometry(0.02, 0.008, 4, 10), gold, [0, 0.04, 0.29], [0, 0, Math.PI / 2]);
  put(head, new THREE.TorusGeometry(0.04, 0.008, 4, 10, Math.PI * 0.7), shade, [0, -0.1, 0.25], [0, 0, Math.PI]);
  put(body, new THREE.BoxGeometry(0.16, 0.2, 0.09), leather, [-0.3, 0.62, -0.02], [0, -0.2, -0.08]);
  let t = Math.random() * 10;
  return { group: g, radius: 0.55, height: 1.65, update(dt) { t += dt; body.position.y = Math.sin(t * 1.5) * 0.01; head.rotation.y = Math.sin(t * 0.45) * 0.16; head.rotation.x = Math.sin(t * 0.8) * 0.025; tail.rotation.y = Math.sin(t * 1.7) * 0.28; tail.rotation.x = Math.sin(t * 1.1) * 0.06; arms.forEach((a, i) => { a.sh.rotation.x = Math.sin(t * 0.9 + i * Math.PI) * 0.045; a.el.rotation.x = -0.18 + Math.sin(t * 1.1 + i) * 0.04; }); } };
}

function makeTurtle() {
  const g = new THREE.Group();
  const skin = M(0x4a7a6a, { roughness: 0.85 }), skinLight = M(0x8ab09a, { roughness: 0.85 }), shell = M(0x3a5a4a, { roughness: 0.7 });
  const shellDark = M(0x263a34, { roughness: 0.8 }), trim = M(0xc8b070, { metalness: 0.35, roughness: 0.5 }), cloth = M(0x5a4a3a, { roughness: 0.95 });
  const pearl = M(0xf0e8d8, { emissive: 0x8a8a7a, emissiveIntensity: 0.3, roughness: 0.4 }), leather = M(0x3a2a1e, { roughness: 0.9 });
  const body = new THREE.Group(); g.add(body);
  for (const s of [-1, 1]) {
    put(body, new THREE.CapsuleGeometry(0.1, 0.18, 4, 8), skin, [s * 0.16, 0.26, 0]);
    put(body, new THREE.SphereGeometry(0.11, 10, 8), skin, [s * 0.16, 0.08, 0.08], [0, 0, 0], [1, 0.55, 1.35]);
    for (let k = 0; k < 3; k++) put(body, new THREE.ConeGeometry(0.026, 0.08, 5), trim, [s * 0.16 + (k - 1) * 0.05, 0.04, 0.19], [Math.PI / 2, 0, (k - 1) * 0.3]);
  }
  put(body, new THREE.CapsuleGeometry(0.27, 0.42, 5, 12), skin, [0, 0.82, 0], [0, 0, 0], [1, 1, 0.85]);
  put(body, new THREE.SphereGeometry(0.22, 14, 10), skinLight, [0, 0.82, 0.17], [0, 0, 0], [0.9, 1.15, 0.55]);
  for (let i = 0; i < 3; i++) put(body, new THREE.BoxGeometry(0.2, 0.07, 0.03), skinLight, [0, 0.64 + i * 0.1, 0.24], [0.1, 0, 0]);
  put(body, new THREE.CylinderGeometry(0.31, 0.33, 0.12, 12), cloth, [0, 0.58, 0]);
  put(body, new THREE.BoxGeometry(0.2, 0.24, 0.1), leather, [0.31, 0.62, -0.04], [0, 0.2, 0.08]);
  // shell on back
  const back = new THREE.Group(); back.position.set(0, 0.86, -0.2); body.add(back);
  put(back, new THREE.SphereGeometry(0.38, 18, 14, 0, TAU, 0, Math.PI * 0.72), shell, [0, 0, 0], [0.25, 0, 0], [1.0, 0.85, 0.72]);
  put(back, new THREE.TorusGeometry(0.34, 0.035, 6, 18), trim, [0, 0.02, 0.06], [Math.PI / 2 - 0.25, 0, 0], [1, 1, 0.8]);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU;
    put(back, new THREE.OctahedronGeometry(0.07, 0), shellDark, [Math.cos(a) * 0.2, 0.12, Math.sin(a) * 0.12 - 0.02], [0.25, 0, 0], [1, 0.5, 1]);
  }
  // arms
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.31, 0.98, 0.02); body.add(sh);
    put(sh, new THREE.CapsuleGeometry(0.08, 0.2, 4, 8), skin, [s * 0.03, -0.14, 0.02], [0.1, 0, s * 0.2]);
    const el = new THREE.Group(); el.position.set(s * 0.06, -0.28, 0.04); sh.add(el);
    put(el, new THREE.CapsuleGeometry(0.065, 0.18, 4, 8), skin, [0, -0.1, 0.04], [0.25, 0, 0]);
    const hand = new THREE.Group(); hand.position.set(0, -0.24, 0.08); el.add(hand);
    put(hand, new THREE.ConeGeometry(0.08, 0.18, 6), skinLight, [0, -0.03, 0.05], [0.4, 0, 0], [1, 1, 0.5]);
    arms.push({ sh, el, s });
  }
  // long neck and head
  const neck = new THREE.Group(); neck.position.set(0, 1.14, 0.1); body.add(neck);
  put(neck, new THREE.CylinderGeometry(0.09, 0.12, 0.34, 10), skin, [0, 0.15, 0.06], [0.25, 0, 0]);
  const head = new THREE.Group(); head.position.set(0, 0.38, 0.14); neck.add(head);
  put(head, new THREE.SphereGeometry(0.17, 16, 12), skin, [0, 0, 0], [0, 0, 0], [0.95, 0.88, 1.1]);
  put(head, new THREE.ConeGeometry(0.08, 0.18, 8), skinLight, [0, -0.04, 0.19], [Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) {
    eye(head, [s * 0.12, 0.05, 0.1], 0.042, 0x8a6a2a, { rot: [0, s * 0.5, 0] });
    put(head, new THREE.BoxGeometry(0.1, 0.025, 0.04), skinLight, [s * 0.12, 0.12, 0.1], [0, 0, s * 0.25]);
    put(head, new THREE.CylinderGeometry(0.005, 0.005, 0.16, 4), skinLight, [s * 0.14, -0.04, 0.22], [0, 0, s * 0.9]);
  }
  // sunken crown and pearls
  put(head, new THREE.TorusGeometry(0.16, 0.025, 5, 16), trim, [0, 0.14, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    put(head, new THREE.ConeGeometry(0.035, 0.16, 5), trim, [Math.cos(a) * 0.15, 0.22, Math.sin(a) * 0.15]);
  }
  for (let i = 0; i < 5; i++) {
    const a = -0.8 + i * 0.4;
    put(body, new THREE.SphereGeometry(0.04, 8, 6), pearl, [Math.sin(a) * 0.2, 0.98, 0.2 + Math.cos(a) * 0.08]);
  }
  let t = Math.random() * 10;
  return { group: g, radius: 0.6, height: 1.6, update(dt) { t += dt; body.position.y = Math.sin(t * 1.3) * 0.008; neck.rotation.y = Math.sin(t * 0.4) * 0.12; head.rotation.y = Math.sin(t * 0.55) * 0.14; head.rotation.x = Math.sin(t * 0.8) * 0.03; arms.forEach((a, i) => { a.sh.rotation.x = Math.sin(t * 0.8 + i * Math.PI) * 0.05; a.el.rotation.x = -0.18 + Math.sin(t * 1 + i) * 0.04; }); } };
}

function makeBoar() {
  const g = new THREE.Group();
  const fur = M(0x5a3a2a, { roughness: 1 }), dark = M(0x2a1a14, { roughness: 0.95 }), tusk = M(0xe8dcc0, { roughness: 0.4 });
  const snout = M(0xc88a7a, { roughness: 0.8 }), iron = M(0x4a4a4a, { metalness: 0.6, roughness: 0.5 });
  const leather = M(0x3a2a1e, { roughness: 0.9 }), cloth = M(0x5a2a22, { roughness: 0.95 }), bristle = M(0x1a1210, { roughness: 0.9 });
  const body = new THREE.Group(); g.add(body);
  for (const s of [-1, 1]) {
    put(body, new THREE.CapsuleGeometry(0.11, 0.18, 4, 8), fur, [s * 0.17, 0.28, 0]);
    put(body, new THREE.SphereGeometry(0.11, 10, 8), dark, [s * 0.17, 0.08, 0.07], [0, 0, 0], [1, 0.6, 1.25]);
  }
  put(body, new THREE.SphereGeometry(0.34, 18, 14), fur, [0, 0.86, 0], [0, 0, 0], [1.1, 1.05, 0.9]);
  put(body, new THREE.SphereGeometry(0.24, 14, 10), dark, [0, 0.8, 0.18], [0, 0, 0], [0.9, 1.0, 0.55]);
  put(body, new THREE.BoxGeometry(0.4, 0.62, 0.045), leather, [0, 0.78, 0.31], [0.06, 0, 0]);
  put(body, new THREE.BoxGeometry(0.16, 0.18, 0.03), cloth, [0, 0.72, 0.34], [0.06, 0, 0]);
  put(body, new THREE.CylinderGeometry(0.32, 0.34, 0.12, 12), leather, [0, 0.62, 0]);
  put(body, new THREE.BoxGeometry(0.09, 0.08, 0.03), iron, [0, 0.62, 0.33]);
  for (const s of [-1, 1]) {
    put(body, new THREE.SphereGeometry(0.18, 12, 8, 0, TAU, 0, Math.PI * 0.55), iron, [s * 0.36, 1.02, 0], [0, 0, s * 0.25], [1.15, 0.75, 1.0]);
    put(body, new THREE.TorusGeometry(0.15, 0.022, 5, 12), iron, [s * 0.36, 0.98, 0], [Math.PI / 2, 0, 0]);
  }
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.3, 1.0, 0); body.add(sh);
    put(sh, new THREE.CapsuleGeometry(0.085, 0.2, 4, 8), fur, [s * 0.03, -0.14, 0.02], [0.1, 0, s * 0.2]);
    const el = new THREE.Group(); el.position.set(s * 0.06, -0.28, 0.04); sh.add(el);
    put(el, new THREE.CapsuleGeometry(0.07, 0.18, 4, 8), fur, [0, -0.1, 0.04], [0.25, 0, 0]);
    put(el, new THREE.SphereGeometry(0.085, 10, 8), dark, [0, -0.24, 0.08], [0, 0, 0], [1, 0.75, 1.15]);
    put(el, new THREE.BoxGeometry(0.12, 0.04, 0.12), dark, [0, -0.31, 0.08]);
    arms.push({ sh, el, s });
  }
  const head = new THREE.Group(); head.position.set(0, 1.38, 0.08); body.add(head);
  put(head, new THREE.SphereGeometry(0.26, 18, 14), fur, [0, 0, 0], [0, 0, 0], [1.0, 0.95, 1.0]);
  put(head, new THREE.CylinderGeometry(0.12, 0.16, 0.24, 10), snout, [0, -0.06, 0.26], [Math.PI / 2, 0, 0]);
  put(head, new THREE.CylinderGeometry(0.1, 0.1, 0.05, 12), snout, [0, -0.06, 0.38], [Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) put(head, new THREE.SphereGeometry(0.03, 6, 5), dark, [s * 0.04, -0.06, 0.41]);
  for (const s of [-1, 1]) {
    put(head, new THREE.ConeGeometry(0.04, 0.24, 6), tusk, [s * 0.13, -0.12, 0.26], [-0.4, 0, -s * 0.25]);
    put(head, new THREE.ConeGeometry(0.02, 0.12, 5), tusk, [s * 0.09, -0.14, 0.3], [-0.5, 0, -s * 0.1]);
    const ear = new THREE.Group(); ear.position.set(s * 0.19, 0.16, -0.02); head.add(ear);
    put(ear, new THREE.ConeGeometry(0.1, 0.24, 6), fur, [0, 0.12, 0], [0.1, 0, s * 0.55]);
    put(ear, new THREE.ConeGeometry(0.055, 0.16, 5), dark, [0, 0.11, 0.025], [0.1, 0, s * 0.55]);
    eye(head, [s * 0.12, 0.06, 0.2], 0.04, 0xd8a040, { rot: [0, s * 0.3, 0] });
    put(head, new THREE.BoxGeometry(0.11, 0.04, 0.05), dark, [s * 0.12, 0.14, 0.19], [0, 0, s * 0.25]);
  }
  for (let i = 0; i < 7; i++) put(head, new THREE.ConeGeometry(0.045, 0.2 + (i % 2) * 0.08, 5), bristle, [0, 0.2 + (i % 2) * 0.04, 0.1 - i * 0.07], [-0.35, 0, 0]);
  put(body, new THREE.TorusGeometry(0.09, 0.03, 5, 12, Math.PI * 1.5), fur, [0, 0.62, -0.36], [0, 0.4, 0]);
  const hammer = new THREE.Group(); hammer.position.set(-0.32, 0.5, 0.08); hammer.rotation.set(0, 0, 0.2); body.add(hammer);
  put(hammer, new THREE.CylinderGeometry(0.025, 0.03, 0.42, 6), leather, [0, -0.1, 0]);
  put(hammer, new THREE.BoxGeometry(0.2, 0.1, 0.1), iron, [0, 0.14, 0]);
  let t = Math.random() * 10;
  return { group: g, radius: 0.6, height: 1.7, update(dt) { t += dt; body.position.y = Math.sin(t * 1.3) * 0.008; head.rotation.y = Math.sin(t * 0.45) * 0.14; head.rotation.x = Math.sin(t * 0.8) * 0.03; arms.forEach((a, i) => { a.sh.rotation.x = Math.sin(t * 0.8 + i * Math.PI) * 0.05; a.el.rotation.x = -0.18 + Math.sin(t * 1 + i) * 0.04; }); } };
}

function makeGoat() {
  const g = new THREE.Group();
  const fur = M(0xf0ece0, { roughness: 0.95 }), shade = M(0xc8c0b0, { roughness: 0.95 }), horn = M(0xd8b870, { roughness: 0.5, metalness: 0.2 });
  const hoof = M(0x3a3028, { roughness: 0.7 }), scarf = M(0x3a6a8a, { roughness: 0.95 }), rope = M(0xd8c090, { roughness: 0.9 });
  const leather = M(0x5a3f2a, { roughness: 0.9 }), gold = M(0xe8d090, { metalness: 0.4, roughness: 0.4 });
  const body = new THREE.Group(); g.add(body);
  for (const s of [-1, 1]) {
    put(body, new THREE.CapsuleGeometry(0.085, 0.24, 4, 8), fur, [s * 0.14, 0.3, 0]);
    put(body, new THREE.CapsuleGeometry(0.07, 0.16, 4, 8), shade, [s * 0.14, 0.12, 0.02]);
    put(body, new THREE.BoxGeometry(0.1, 0.07, 0.16), hoof, [s * 0.14, 0.04, 0.05]);
  }
  put(body, new THREE.CapsuleGeometry(0.28, 0.44, 5, 12), fur, [0, 0.84, 0], [0, 0, 0], [1.05, 1, 0.85]);
  put(body, new THREE.SphereGeometry(0.23, 14, 10), shade, [0, 0.82, 0.18], [0, 0, 0], [0.85, 1.15, 0.55]);
  for (let i = 0; i < 7; i++) put(body, new THREE.ConeGeometry(0.06, 0.2, 5), i % 2 ? fur : shade, [(i - 3) * 0.07, 0.54, 0.22 + (i % 2) * 0.02], [Math.PI + 0.2, 0, 0]);
  put(body, new THREE.TorusGeometry(0.25, 0.06, 6, 16), scarf, [0, 1.08, 0], [Math.PI / 2, 0, 0]);
  put(body, new THREE.BoxGeometry(0.13, 0.4, 0.05), scarf, [-0.2, 0.86, 0.2], [0.1, 0, 0.12]);
  for (let i = 0; i < 3; i++) put(body, new THREE.BoxGeometry(0.14, 0.03, 0.055), fur, [-0.2, 0.7 + i * 0.05, 0.22], [0.1, 0, 0.12]);
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.3, 1.02, 0); body.add(sh);
    put(sh, new THREE.CapsuleGeometry(0.08, 0.2, 4, 8), fur, [s * 0.03, -0.14, 0.02], [0.1, 0, s * 0.2]);
    const el = new THREE.Group(); el.position.set(s * 0.06, -0.28, 0.04); sh.add(el);
    put(el, new THREE.CapsuleGeometry(0.065, 0.18, 4, 8), fur, [0, -0.1, 0.04], [0.25, 0, 0]);
    put(el, new THREE.SphereGeometry(0.075, 10, 8), hoof, [0, -0.24, 0.08], [0, 0, 0], [1, 0.75, 1.15]);
    arms.push({ sh, el, s });
  }
  const head = new THREE.Group(); head.position.set(0, 1.36, 0.04); body.add(head);
  put(head, new THREE.SphereGeometry(0.24, 18, 14), fur, [0, 0, 0], [0, 0, 0], [0.95, 0.95, 1.05]);
  put(head, new THREE.SphereGeometry(0.16, 14, 10), shade, [0, -0.08, 0.2], [0, 0, 0], [0.85, 0.8, 1.2]);
  put(head, new THREE.SphereGeometry(0.05, 10, 8), hoof, [0, -0.11, 0.34], [0, 0, 0], [1.1, 0.75, 0.8]);
  for (const s of [-1, 1]) put(head, new THREE.SphereGeometry(0.025, 6, 5), hoof, [s * 0.035, -0.09, 0.36]);
  for (const s of [-1, 1]) {
    const ear = new THREE.Group(); ear.position.set(s * 0.19, 0.08, 0); head.add(ear);
    put(ear, new THREE.SphereGeometry(0.09, 10, 8), fur, [s * 0.08, 0, 0], [0, 0, s * 0.4], [1.3, 0.5, 0.7]);
    put(ear, new THREE.SphereGeometry(0.055, 8, 6), shade, [s * 0.09, 0.01, 0.025], [0, 0, s * 0.4], [1.2, 0.4, 0.5]);
    eye(head, [s * 0.11, 0.07, 0.18], 0.038, 0xd8b040, { rot: [0, s * 0.35, 0] });
    put(head, new THREE.BoxGeometry(0.022, 0.05, 0.02), basic(0x1a120a), [s * 0.11, 0.07, 0.218], [0, 0, Math.PI / 2]);
    put(head, new THREE.BoxGeometry(0.1, 0.025, 0.04), shade, [s * 0.11, 0.13, 0.18], [0, 0, s * 0.2]);
    // curved horns
    put(head, new THREE.TorusGeometry(0.16, 0.035, 6, 14, Math.PI * 1.1), horn, [s * 0.12, 0.2, -0.04], [0.15, s * 0.25, s * 0.55]);
    put(head, new THREE.ConeGeometry(0.04, 0.14, 5), horn, [s * 0.3, 0.34, -0.1], [0.2, 0, -s * 0.9]);
    for (let k = 0; k < 3; k++) put(head, new THREE.ConeGeometry(0.03, 0.2, 5), fur, [s * 0.08, -0.16 - k * 0.03, 0.17], [0.3, 0, s * 0.2], [0.8, 1, 0.5]);
  }
  put(head, new THREE.ConeGeometry(0.05, 0.22, 5), fur, [0, -0.26, 0.16], [Math.PI + 0.1, 0, 0]);
  put(body, new THREE.TorusGeometry(0.16, 0.04, 5, 14), rope, [0.3, 0.62, -0.05], [0, 0.2, 0.4]);
  put(body, new THREE.BoxGeometry(0.28, 0.3, 0.16), leather, [0, 0.86, -0.3]);
  put(body, new THREE.BoxGeometry(0.3, 0.1, 0.18), leather, [0, 0.98, -0.3]);
  put(body, new THREE.OctahedronGeometry(0.04, 0), gold, [0, 0.98, -0.39]);
  let t = Math.random() * 10;
  return { group: g, radius: 0.55, height: 1.65, update(dt) { t += dt; body.position.y = Math.sin(t * 1.4) * 0.008; head.rotation.y = Math.sin(t * 0.45) * 0.16; head.rotation.x = Math.sin(t * 0.8) * 0.025; arms.forEach((a, i) => { a.sh.rotation.x = Math.sin(t * 0.85 + i * Math.PI) * 0.05; a.el.rotation.x = -0.18 + Math.sin(t * 1 + i) * 0.04; }); } };
}

export function createShopkeeper(kind) {
  switch (kind) {
    case "heron": return makeHeron();
    case "salamander": return makeSalamander();
    case "mole": return makeMole();
    case "crab": return makeCrab();
    case "owl": return makeOwl();
    case "cat": return makeCat();
    case "turtle": return makeTurtle();
    case "boar": return makeBoar();
    case "goat": return makeGoat();
    case "fox":
    default: return makeFox();
  }
}

// __CREATURES_MORE__
