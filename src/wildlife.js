// Guardians of Arcana — small ambient wildlife for the world.
import * as THREE from "three";
import { M, basic, put, glowSprite } from "./characters.js";

export function createButterfly(color = 0xffd27a, size = 1) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.08, roughness: 0.75, side: THREE.DoubleSide, transparent: true, opacity: 0.96 });
  const dark = M(0x2a2018, { roughness: 0.9 });
  const body = new THREE.Group();
  g.add(body);
  put(body, new THREE.CapsuleGeometry(0.025 * size, 0.14 * size, 3, 6), dark, [0, 0, 0], [Math.PI / 2, 0, 0]);
  put(body, new THREE.SphereGeometry(0.035 * size, 8, 6), dark, [0, 0, 0.09 * size]);
  const wings = [];
  for (const s of [-1, 1]) {
    put(body, new THREE.CylinderGeometry(0.004 * size, 0.004 * size, 0.1 * size, 4), dark, [s * 0.02 * size, 0.03 * size, 0.13 * size], [0.5, 0, -s * 0.3]);
    const w = new THREE.Group();
    w.position.set(s * 0.02 * size, 0.02 * size, 0);
    body.add(w);
    put(w, new THREE.SphereGeometry(0.11 * size, 10, 7), mat, [s * 0.1 * size, 0, 0.04 * size], [0, 0, s * 0.3], [1.25, 0.12, 0.9]);
    put(w, new THREE.SphereGeometry(0.075 * size, 8, 6), mat, [s * 0.07 * size, -0.01 * size, -0.07 * size], [0.2, 0, s * 0.2], [1.0, 0.1, 0.8]);
    wings.push({ group: w, s });
  }
  let t = Math.random() * 10;
  return {
    group: g,
    update(dt, time = 0) {
      t += dt;
      body.position.y = 0.15 * size + Math.sin(t * 4 + time * 0.7) * 0.08 * size;
      body.rotation.y = Math.sin(t * 0.7) * 0.6;
      for (let i = 0; i < wings.length; i++) {
        const w = wings[i];
        w.group.rotation.z = w.s * (0.35 + Math.sin(t * 18 + i) * 0.55);
      }
    },
  };
}

export function createFish(color = 0x8fd8e8, size = 1) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.25 });
  const fin = M(color, { roughness: 0.5, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
  const dark = M(0x1a2a2a, { roughness: 0.4 });
  const body = new THREE.Group();
  g.add(body);
  put(body, new THREE.SphereGeometry(0.2 * size, 14, 10), bodyMat, [0, 0, 0], [0, 0, 0], [0.7, 0.8, 1.5]);
  put(body, new THREE.SphereGeometry(0.11 * size, 10, 8), M(0xe8e0c8, { roughness: 0.7 }), [0, -0.02 * size, 0.02 * size], [0, 0, 0], [0.65, 0.6, 1.3]);
  put(body, new THREE.ConeGeometry(0.13 * size, 0.3 * size, 6), fin, [0, 0, -0.36 * size], [-Math.PI / 2, 0, 0], [0.5, 1, 1]);
  put(body, new THREE.ConeGeometry(0.09 * size, 0.22 * size, 5), fin, [0, 0.17 * size, -0.02 * size], [0.2, 0, 0], [0.35, 1, 1]);
  for (const s of [-1, 1]) {
    put(body, new THREE.ConeGeometry(0.06 * size, 0.16 * size, 5), fin, [s * 0.16 * size, -0.02 * size, 0.08 * size], [0, 0, -s * 1.1], [0.4, 1, 1]);
    put(body, new THREE.SphereGeometry(0.035 * size, 8, 6), M(0xf8f0e0, { roughness: 0.3 }), [s * 0.09 * size, 0.05 * size, 0.2 * size]);
    put(body, new THREE.SphereGeometry(0.018 * size, 6, 5), dark, [s * 0.1 * size, 0.05 * size, 0.22 * size]);
  }
  const tail = new THREE.Group();
  tail.position.set(0, 0, -0.27 * size);
  body.add(tail);
  put(tail, new THREE.ConeGeometry(0.12 * size, 0.3 * size, 6), fin, [0, 0, -0.12 * size], [-Math.PI / 2, 0, 0], [0.35, 1, 1]);
  let t = Math.random() * 10;
  return {
    group: g,
    update(dt, time = 0) {
      t += dt;
      body.position.y = Math.sin(time * 1.4 + t) * 0.04 * size;
      body.rotation.y = Math.sin(time * 0.9 + t) * 0.12;
      tail.rotation.y = Math.sin(time * 7 + t) * 0.5;
    },
  };
}

export function createBird(opts = {}) {
  const g = new THREE.Group();
  const size = opts.size || 1;
  const bodyMat = M(opts.body ?? 0x8a7a66, { roughness: 0.92 });
  const wingMat = M(opts.wing ?? 0x5a4a3a, { roughness: 0.92 });
  const beakMat = M(opts.beak ?? 0xd8a84a, { roughness: 0.5 });
  const dark = M(0x1a1410, { roughness: 0.7 });
  const legMat = M(opts.legs ?? 0x4a4034, { roughness: 0.8 });
  const body = new THREE.Group();
  g.add(body);
  const baseY = opts.flying ? 0 : 0.2 * size;
  body.position.y = baseY;
  put(body, new THREE.SphereGeometry(0.2 * size, 16, 12), bodyMat, [0, 0, 0], [0, 0, 0], [0.85, 0.85, 1.35]);
  put(body, new THREE.SphereGeometry(0.11 * size, 12, 9), M(opts.belly ?? 0xd8c8a8, { roughness: 0.9 }), [0, -0.05 * size, 0.06 * size], [0, 0, 0], [0.8, 0.7, 1.2]);
  let head = body;
  if (opts.longNeck) {
    const neck = new THREE.Group();
    neck.position.set(0, 0.1 * size, 0.16 * size);
    body.add(neck);
    put(neck, new THREE.CylinderGeometry(0.055 * size, 0.08 * size, 0.38 * size, 8), bodyMat, [0, 0.16 * size, 0.04 * size], [0.35, 0, 0]);
    head = new THREE.Group();
    head.position.set(0, 0.36 * size, 0.1 * size);
    neck.add(head);
  } else {
    head = new THREE.Group();
    head.position.set(0, 0.12 * size, 0.2 * size);
    body.add(head);
  }
  put(head, new THREE.SphereGeometry(0.13 * size, 14, 10), bodyMat, [0, 0, 0], [0, 0, 0], [1, 0.95, 1.05]);
  const beakLen = opts.longBeak ? 0.4 * size : 0.18 * size;
  put(head, new THREE.ConeGeometry(0.05 * size, beakLen, 6), beakMat, [0, -0.02 * size, 0.12 * size + beakLen * 0.45], [Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) {
    put(head, new THREE.SphereGeometry(0.028 * size, 8, 6), M(0xf8f0e0, { roughness: 0.3 }), [s * 0.085 * size, 0.035 * size, 0.07 * size]);
    put(head, new THREE.SphereGeometry(0.014 * size, 6, 5), dark, [s * 0.095 * size, 0.035 * size, 0.095 * size]);
  }
  const wings = [];
  for (const s of [-1, 1]) {
    const w = new THREE.Group();
    body.add(w);
    if (opts.flying) {
      w.position.set(s * 0.16 * size, 0.05 * size, 0);
      put(w, new THREE.SphereGeometry(0.2 * size, 12, 8), wingMat, [s * 0.14 * size, 0, -0.02 * size], [0, 0, s * 0.25], [1.45, 0.16, 0.85]);
      for (let k = 0; k < 3; k++) put(w, new THREE.ConeGeometry(0.05 * size, 0.24 * size, 5), wingMat, [s * (0.26 + k * 0.08) * size, -0.01 * size, -0.06 * size - k * 0.04 * size], [0, 0, s * (1.1 + k * 0.15)], [0.8, 1, 0.3]);
    } else {
      // Folded wings rest along the sides instead of sticking out like arms.
      w.position.set(s * 0.13 * size, 0.03 * size, -0.04 * size);
      put(w, new THREE.SphereGeometry(0.2 * size, 12, 8), wingMat, [s * 0.03 * size, 0, 0], [0.08, 0, s * 0.12], [0.45, 0.95, 1.0]);
      for (let k = 0; k < 3; k++) put(w, new THREE.ConeGeometry(0.045 * size, 0.22 * size, 5), wingMat, [s * 0.05 * size, -0.04 * size, -0.1 * size - k * 0.05 * size], [0.35, 0, s * (0.4 + k * 0.18)], [0.8, 1, 0.3]);
    }
    wings.push({ group: w, s });
  }
  const tail = new THREE.Group();
  tail.position.set(0, 0, -0.24 * size);
  body.add(tail);
  for (let i = 0; i < 3; i++) put(tail, new THREE.ConeGeometry(0.06 * size, 0.26 * size, 5), i % 2 ? wingMat : bodyMat, [(i - 1) * 0.06 * size, 0, -0.1 * size], [-Math.PI / 2, 0, (i - 1) * 0.18], [0.8, 1, 0.35]);
  const legs = [];
  if (!opts.flying) {
    for (const s of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(s * 0.07 * size, -0.12 * size, 0.02 * size);
      body.add(leg);
      put(leg, new THREE.CylinderGeometry(0.012 * size, 0.016 * size, 0.24 * size, 5), legMat, [0, -0.12 * size, 0]);
      for (let k = 0; k < 3; k++) put(leg, new THREE.ConeGeometry(0.015 * size, 0.08 * size, 4), legMat, [(k - 1) * 0.03 * size, -0.25 * size, 0.03 * size], [Math.PI / 2, 0, (k - 1) * 0.35]);
      legs.push(leg);
    }
  } else {
    for (const s of [-1, 1]) put(body, new THREE.ConeGeometry(0.02 * size, 0.12 * size, 4), legMat, [s * 0.06 * size, -0.1 * size, -0.08 * size], [1.2, 0, 0]);
  }
  let t = Math.random() * 10;
  return {
    group: g,
    update(dt, time = 0) {
      t += dt;
      if (opts.flying) {
        body.position.y = baseY + Math.sin(t * 2 + time * 0.6) * 0.08 * size;
        body.rotation.z = Math.sin(t * 1.3) * 0.08;
        for (let i = 0; i < wings.length; i++) wings[i].group.rotation.z = wings[i].s * (0.15 + Math.sin(t * 9 + i * 0.4) * 0.55);
      } else {
        body.position.y = baseY + Math.sin(t * 1.4) * 0.008 * size;
        head.rotation.y = Math.sin(t * 0.6) * 0.25;
        head.rotation.x = Math.max(0, Math.sin(t * 1.1)) * (opts.peck ? 0.45 : 0.06);
        for (let i = 0; i < wings.length; i++) wings[i].group.rotation.z = wings[i].s * (0.12 + Math.sin(t * 2 + i) * 0.04);
        legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 1.6 + i * Math.PI) * 0.08; });
      }
      tail.rotation.y = Math.sin(t * 1.4) * 0.12;
    },
  };
}

export function createRabbit(opts = {}) {
  const g = new THREE.Group();
  const size = opts.size || 1;
  const fur = M(opts.color ?? 0xc8a882, { roughness: 0.98 });
  const light = M(opts.belly ?? 0xf0e4d0, { roughness: 0.95 });
  const pink = M(0xe0a0a0, { roughness: 0.8 });
  const dark = M(0x1a1410, { roughness: 0.5 });
  const body = new THREE.Group();
  g.add(body);
  body.position.y = 0.26 * size;
  put(body, new THREE.SphereGeometry(0.22 * size, 16, 12), fur, [0, 0, -0.04 * size], [0, 0, 0], [0.95, 0.95, 1.25]);
  put(body, new THREE.SphereGeometry(0.15 * size, 12, 9), light, [0, -0.04 * size, 0.04 * size], [0, 0, 0], [0.85, 0.8, 1.0]);
  const head = new THREE.Group();
  head.position.set(0, 0.16 * size, 0.2 * size);
  body.add(head);
  put(head, new THREE.SphereGeometry(0.16 * size, 16, 12), fur, [0, 0, 0], [0, 0, 0], [1.0, 0.95, 1.05]);
  put(head, new THREE.SphereGeometry(0.09 * size, 12, 8), light, [0, -0.04 * size, 0.11 * size], [0, 0, 0], [1.0, 0.7, 1.0]);
  put(head, new THREE.SphereGeometry(0.035 * size, 8, 6), pink, [0, -0.005 * size, 0.2 * size], [0, 0, 0], [1.2, 0.8, 0.8]);
  const ears = [];
  for (const s of [-1, 1]) {
    const ear = new THREE.Group();
    ear.position.set(s * 0.08 * size, 0.14 * size, -0.02 * size);
    head.add(ear);
    put(ear, new THREE.CapsuleGeometry(0.045 * size, 0.22 * size * (opts.longEars || 1), 4, 8), fur, [s * 0.025 * size, 0.16 * size * (opts.longEars || 1), 0], [0.12, 0, s * 0.16], [0.85, 1, 0.55]);
    put(ear, new THREE.CapsuleGeometry(0.025 * size, 0.16 * size * (opts.longEars || 1), 4, 8), pink, [s * 0.025 * size, 0.16 * size * (opts.longEars || 1), 0.025 * size], [0.12, 0, s * 0.16], [0.8, 1, 0.4]);
    ears.push(ear);
    put(head, new THREE.SphereGeometry(0.035 * size, 8, 6), M(0xf8f0e0, { roughness: 0.3 }), [s * 0.085 * size, 0.04 * size, 0.1 * size]);
    put(head, new THREE.SphereGeometry(0.018 * size, 6, 5), dark, [s * 0.09 * size, 0.04 * size, 0.125 * size]);
    put(head, new THREE.CylinderGeometry(0.004 * size, 0.004 * size, 0.14 * size, 4), light, [s * 0.13 * size, -0.02 * size, 0.12 * size], [0, 0, s * 1.25]);
  }
  for (const s of [-1, 1]) {
    const front = put(body, new THREE.CapsuleGeometry(0.045 * size, 0.16 * size, 4, 8), fur, [s * 0.1 * size, -0.2 * size, 0.1 * size]);
    const back = new THREE.Group();
    back.position.set(s * 0.11 * size, 0.02 * size, -0.16 * size);
    body.add(back);
    put(back, new THREE.SphereGeometry(0.09 * size, 10, 8), fur, [0, -0.04 * size, 0], [0, 0, 0], [0.85, 1.0, 1.3]);
    put(back, new THREE.SphereGeometry(0.045 * size, 8, 6), light, [0, -0.07 * size, 0.08 * size], [0, 0, 0], [0.9, 0.6, 1.2]);
    front.userData.side = s;
  }
  put(body, new THREE.SphereGeometry(0.075 * size, 10, 8), light, [0, 0.05 * size, -0.3 * size]);
  let t = Math.random() * 10;
  return {
    group: g,
    update(dt, time = 0) {
      t += dt;
      const hop = opts.still ? 0 : Math.max(0, Math.sin(t * 2.2 + time * 0.4)) * 0.06 * size;
      body.position.y = 0.26 * size + hop;
      body.rotation.x = Math.sin(t * 1.1) * 0.025;
      head.rotation.y = Math.sin(t * 0.7 + time * 0.2) * 0.3;
      head.rotation.x = Math.max(0, Math.sin(t * 1.3 + 1)) * 0.22;
      for (let i = 0; i < ears.length; i++) ears[i].rotation.z = Math.sin(t * 2.4 + i * 0.6) * 0.08;
    },
  };
}

export function createDeer(opts = {}) {
  const g = new THREE.Group();
  const size = opts.size || 1;
  const fur = M(opts.color ?? 0x9a7a5a, { roughness: 0.98 });
  const light = M(0xe0d0b8, { roughness: 0.95 });
  const dark = M(0x2a2018, { roughness: 0.8 });
  const hoof = M(0x1a1410, { roughness: 0.6 });
  const body = new THREE.Group();
  g.add(body);
  body.position.y = 0.86 * size;
  put(body, new THREE.SphereGeometry(0.34 * size, 18, 14), fur, [0, 0, 0.08 * size], [0, 0, 0], [0.85, 0.95, 1.45]);
  put(body, new THREE.SphereGeometry(0.24 * size, 14, 10), light, [0, -0.1 * size, 0.06 * size], [0, 0, 0], [0.8, 0.6, 1.45]);
  put(body, new THREE.SphereGeometry(0.24 * size, 14, 10), fur, [0, 0.06 * size, 0.38 * size], [0, 0, 0], [0.9, 1.0, 0.9]);
  const neck = new THREE.Group();
  neck.position.set(0, 0.28 * size, 0.44 * size);
  body.add(neck);
  put(neck, new THREE.CapsuleGeometry(0.11 * size, 0.3 * size, 4, 10), fur, [0, 0.16 * size, 0.06 * size], [0.55, 0, 0]);
  const head = new THREE.Group();
  head.position.set(0, 0.42 * size, 0.2 * size);
  neck.add(head);
  put(head, new THREE.SphereGeometry(0.17 * size, 16, 12), fur, [0, 0, 0], [0, 0, 0], [0.9, 0.9, 1.2]);
  put(head, new THREE.SphereGeometry(0.11 * size, 12, 8), light, [0, -0.05 * size, 0.15 * size], [0, 0, 0], [0.9, 0.75, 1.1]);
  put(head, new THREE.SphereGeometry(0.04 * size, 8, 6), dark, [0, -0.04 * size, 0.28 * size], [0, 0, 0], [1.1, 0.8, 0.8]);
  const ears = [];
  for (const s of [-1, 1]) {
    const ear = new THREE.Group();
    ear.position.set(s * 0.14 * size, 0.1 * size, -0.02 * size);
    head.add(ear);
    put(ear, new THREE.SphereGeometry(0.085 * size, 10, 8), fur, [s * 0.07 * size, 0, 0], [0, 0, s * 0.35], [1.3, 0.45, 0.7]);
    put(ear, new THREE.SphereGeometry(0.05 * size, 8, 6), light, [s * 0.08 * size, 0.01 * size, 0.02 * size], [0, 0, s * 0.35], [1.2, 0.35, 0.5]);
    ears.push(ear);
    put(head, new THREE.SphereGeometry(0.032 * size, 8, 6), M(0xf8f0e0, { roughness: 0.3 }), [s * 0.1 * size, 0.04 * size, 0.12 * size]);
    put(head, new THREE.SphereGeometry(0.016 * size, 6, 5), dark, [s * 0.105 * size, 0.04 * size, 0.145 * size]);
    if (opts.antlers) {
      const a1 = put(head, new THREE.CylinderGeometry(0.018 * size, 0.03 * size, 0.5 * size, 5), dark, [s * 0.1 * size, 0.32 * size, -0.02 * size], [0.08, 0, s * 0.45]);
      put(a1, new THREE.CylinderGeometry(0.012 * size, 0.02 * size, 0.3 * size, 5), dark, [s * 0.1 * size, 0.16 * size, 0], [0.2, 0, s * 0.8]);
      put(a1, new THREE.CylinderGeometry(0.01 * size, 0.018 * size, 0.26 * size, 5), dark, [-s * 0.08 * size, 0.2 * size, 0], [0.1, 0, -s * 0.7]);
    }
  }
  const legs = [];
  for (const side of [-1, 1]) {
    for (let front = 0; front < 2; front++) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.2 * size, -0.24 * size, front ? 0.34 * size : -0.34 * size);
      body.add(hip);
      put(hip, new THREE.CapsuleGeometry(0.07 * size, 0.3 * size, 4, 8), fur, [0, -0.18 * size, 0]);
      put(hip, new THREE.CapsuleGeometry(0.045 * size, 0.32 * size, 4, 8), M(0x6a5540, { roughness: 0.9 }), [0, -0.48 * size, 0.02 * size]);
      put(hip, new THREE.BoxGeometry(0.09 * size, 0.08 * size, 0.15 * size), hoof, [0, -0.68 * size, 0.04 * size]);
      legs.push({ hip, side, front });
    }
  }
  put(body, new THREE.SphereGeometry(0.09 * size, 10, 8), light, [0, 0.12 * size, -0.56 * size], [0, 0, 0], [0.9, 0.8, 0.8]);
  let t = Math.random() * 10;
  return {
    group: g,
    update(dt, time = 0) {
      t += dt;
      body.position.y = 0.86 * size + Math.sin(t * 1.2) * 0.008;
      neck.rotation.x = Math.sin(t * 0.5 + time * 0.2) * 0.04 + (opts.graze ? Math.max(0, Math.sin(t * 0.35)) * 0.35 : 0);
      neck.rotation.y = Math.sin(t * 0.4 + time * 0.15) * 0.14;
      head.rotation.y = Math.sin(t * 0.55 + time * 0.1) * 0.18;
      head.rotation.x = Math.sin(t * 0.8) * 0.04;
      for (let i = 0; i < ears.length; i++) ears[i].rotation.z = Math.sin(t * 2 + i * 0.8) * 0.08;
      for (const l of legs) l.hip.rotation.x = Math.sin(t * 1.5 + (l.front ? 0 : Math.PI) + (l.side > 0 ? 0 : Math.PI)) * 0.04;
    },
  };
}

export function createCrab(opts = {}) {
  const g = new THREE.Group();
  const size = opts.size || 1;
  const shell = M(opts.color ?? 0xd86a3a, { roughness: 0.5 });
  const light = M(0xf0a070, { roughness: 0.55 });
  const dark = M(0x1a1010, { roughness: 0.5 });
  const body = new THREE.Group();
  g.add(body);
  put(body, new THREE.SphereGeometry(0.2 * size, 16, 12), shell, [0, 0.16 * size, 0], [0, 0, 0], [1.25, 0.65, 0.9]);
  put(body, new THREE.SphereGeometry(0.15 * size, 12, 9), light, [0, 0.11 * size, 0.06 * size], [0, 0, 0], [1.15, 0.45, 0.8]);
  const eyes = [];
  for (const s of [-1, 1]) {
    const st = new THREE.Group();
    st.position.set(s * 0.08 * size, 0.25 * size, 0.08 * size);
    body.add(st);
    put(st, new THREE.CylinderGeometry(0.018 * size, 0.022 * size, 0.12 * size, 6), shell, [0, 0.06 * size, 0]);
    put(st, new THREE.SphereGeometry(0.045 * size, 10, 8), M(0xf8f0e0, { roughness: 0.3 }), [0, 0.13 * size, 0.01 * size]);
    put(st, new THREE.SphereGeometry(0.024 * size, 8, 6), dark, [0, 0.13 * size, 0.045 * size]);
    eyes.push(st);
  }
  const claws = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group();
    sh.position.set(s * 0.22 * size, 0.18 * size, 0.04 * size);
    body.add(sh);
    put(sh, new THREE.CapsuleGeometry(0.04 * size, 0.12 * size, 4, 8), shell, [s * 0.08 * size, 0, 0], [0, 0, s * 1.1]);
    const claw = new THREE.Group();
    claw.position.set(s * 0.2 * size, 0.02 * size, 0.06 * size);
    sh.add(claw);
    put(claw, new THREE.SphereGeometry(0.08 * size, 10, 8), shell, [0, 0, 0], [0, 0, 0], [1.1, 0.8, 1.2]);
    put(claw, new THREE.ConeGeometry(0.04 * size, 0.12 * size, 6), light, [0, -0.02 * size, 0.1 * size], [Math.PI / 2, 0, 0]);
    claws.push({ sh, claw, s });
  }
  const legs = [];
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const hip = new THREE.Group();
      hip.position.set(s * 0.16 * size, 0.1 * size, -0.08 * size + k * 0.08 * size);
      body.add(hip);
      put(hip, new THREE.CylinderGeometry(0.02 * size, 0.026 * size, 0.16 * size, 5), shell, [s * 0.07 * size, -0.04 * size, 0], [0, 0, s * 1.0]);
      put(hip, new THREE.CylinderGeometry(0.015 * size, 0.02 * size, 0.14 * size, 5), light, [s * 0.15 * size, -0.11 * size, 0], [0, 0, -s * 0.35]);
      legs.push({ hip, s, k });
    }
  }
  let t = Math.random() * 10;
  return {
    group: g,
    update(dt, time = 0) {
      t += dt;
      body.position.y = Math.sin(t * 2 + time * 0.3) * 0.008 * size;
      eyes.forEach((e, i) => { e.rotation.z = Math.sin(t * 1.4 + i * Math.PI) * 0.1; });
      for (const c of claws) c.claw.rotation.z = Math.sin(t * 2 + c.s) * 0.12;
      for (const l of legs) l.hip.rotation.x = Math.sin(t * 6 + l.k * 1.4 + (l.s > 0 ? 0 : Math.PI)) * 0.25;
    },
  };
}

export function createFrog(opts = {}) {
  const g = new THREE.Group();
  const size = opts.size || 1;
  const skin = M(opts.color ?? 0x6a9a4a, { roughness: 0.75 });
  const belly = M(0xd8d090, { roughness: 0.85 });
  const dark = M(0x1a1410, { roughness: 0.5 });
  const body = new THREE.Group();
  g.add(body);
  body.position.y = 0.12 * size;
  put(body, new THREE.SphereGeometry(0.16 * size, 16, 12), skin, [0, 0, 0], [0, 0, 0], [1.1, 0.8, 1.2]);
  put(body, new THREE.SphereGeometry(0.12 * size, 12, 9), belly, [0, -0.05 * size, 0.04 * size], [0, 0, 0], [1.0, 0.6, 1.1]);
  for (const s of [-1, 1]) {
    put(body, new THREE.SphereGeometry(0.06 * size, 10, 8), skin, [s * 0.1 * size, 0.1 * size, 0.08 * size]);
    put(body, new THREE.SphereGeometry(0.035 * size, 8, 6), M(0xffe070, { roughness: 0.3 }), [s * 0.1 * size, 0.12 * size, 0.12 * size]);
    put(body, new THREE.SphereGeometry(0.018 * size, 6, 5), dark, [s * 0.1 * size, 0.12 * size, 0.145 * size]);
    const back = new THREE.Group();
    back.position.set(s * 0.16 * size, 0, -0.06 * size);
    body.add(back);
    put(back, new THREE.SphereGeometry(0.1 * size, 10, 8), skin, [s * 0.06 * size, -0.02 * size, -0.04 * size], [0, 0, s * 0.3], [0.9, 0.7, 1.5]);
    put(back, new THREE.CapsuleGeometry(0.03 * size, 0.1 * size, 3, 6), skin, [s * 0.14 * size, -0.02 * size, 0.06 * size], [0.4, 0, s * 0.9]);
    put(body, new THREE.CapsuleGeometry(0.035 * size, 0.08 * size, 3, 6), skin, [s * 0.08 * size, -0.1 * size, 0.12 * size], [0.5, 0, s * 0.2]);
  }
  let t = Math.random() * 10;
  return {
    group: g,
    update(dt, time = 0) {
      t += dt;
      body.position.y = 0.12 * size + Math.max(0, Math.sin(t * 1.8 + time * 0.2)) * 0.04 * size;
      body.rotation.x = Math.sin(t * 0.8) * 0.03;
    },
  };
}

export function createBat(opts = {}) {
  const g = new THREE.Group();
  const size = opts.size || 1;
  const fur = M(opts.color ?? 0x4a3a52, { roughness: 0.9 });
  const wingMat = M(0x2a2030, { roughness: 0.85, side: THREE.DoubleSide, transparent: true, opacity: 0.88 });
  const body = new THREE.Group();
  g.add(body);
  body.position.y = 0.2 * size;
  put(body, new THREE.SphereGeometry(0.1 * size, 12, 9), fur, [0, 0, 0], [0, 0, 0], [0.85, 1.1, 1.0]);
  put(body, new THREE.SphereGeometry(0.075 * size, 10, 8), fur, [0, 0.1 * size, 0.04 * size]);
  for (const s of [-1, 1]) {
    put(body, new THREE.ConeGeometry(0.04 * size, 0.12 * size, 5), fur, [s * 0.05 * size, 0.18 * size, 0], [0.1, 0, s * 0.25]);
    put(body, new THREE.SphereGeometry(0.02 * size, 6, 5), M(0xffd070, { roughness: 0.3 }), [s * 0.03 * size, 0.11 * size, 0.1 * size]);
  }
  const wings = [];
  for (const s of [-1, 1]) {
    const w = new THREE.Group();
    w.position.set(s * 0.08 * size, 0.02 * size, 0);
    body.add(w);
    put(w, new THREE.SphereGeometry(0.16 * size, 10, 7), wingMat, [s * 0.16 * size, 0, 0], [0, 0, s * 0.15], [1.4, 0.08, 0.9]);
    for (let k = 0; k < 2; k++) put(w, new THREE.ConeGeometry(0.035 * size, 0.16 * size, 4), wingMat, [s * (0.24 + k * 0.06) * size, 0, -0.04 * size - k * 0.04 * size], [0, 0, s * (1.1 + k * 0.2)], [0.8, 1, 0.25]);
    wings.push({ group: w, s });
  }
  let t = Math.random() * 10;
  return {
    group: g,
    update(dt, time = 0) {
      t += dt;
      body.position.y = 0.2 * size + Math.sin(t * 2.2 + time * 0.5) * 0.06 * size;
      body.rotation.z = Math.sin(t * 1.4) * 0.1;
      for (const w of wings) w.group.rotation.z = w.s * (0.1 + Math.sin(t * 12) * 0.6);
    },
  };
}
