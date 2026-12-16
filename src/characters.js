// Guardians of Arcana — procedural stylized 3D characters.
import * as THREE from "three";
import { lookColors, ITEMS } from "./data.js";

const D = Math.PI / 180;
let _glowTex = null;
export function glowTexture() {
  if (_glowTex) return _glowTex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, "rgba(255,255,255,1)");
  grd.addColorStop(0.28, "rgba(255,255,255,0.75)");
  grd.addColorStop(0.65, "rgba(255,255,255,0.18)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  _glowTex = new THREE.CanvasTexture(c);
  _glowTex.colorSpace = THREE.SRGBColorSpace;
  return _glowTex;
}

export function M(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    // Smooth by default, with a softer sheen than raw facets gave. Stone,
    // crystal and thorns keep their edges, and low-poly round forms (an
    // icosahedron, a dodecahedron) are smoothed in roundGeo below.
    color, roughness: 0.48, metalness: 0.02, flatShading: false, ...opts,
  });
}
export function basic(color, opts = {}) {
  return new THREE.MeshBasicMaterial({ color, ...opts });
}
export function put(parent, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
  const m = new THREE.Mesh(geo, mat);
      m.position.set(pos[0], pos[1], pos[2]);
  m.rotation.set(rot[0], rot[1], rot[2]);
  m.scale.set(scale[0], scale[1], scale[2]);
  m.geometry = roundGeo(geo);
  m.material = facetMat(mat, geo);
  m.castShadow = true;
  m.receiveShadow = false;
  parent.add(m);
  return m;
}

// A mesh that keeps its own hard edges: rocks, crystals, armour plates and
// other things that should not be smoothed into balls.
export function rawPut(parent, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(pos[0], pos[1], pos[2]);
  m.rotation.set(rot[0], rot[1], rot[2]);
  m.scale.set(scale[0], scale[1], scale[2]);
  m.castShadow = true;
  m.receiveShadow = false;
  parent.add(m);
  return m;
}

// One place to control how faceted the cast looks. A rock, crystal or thorn
// keeps its edges; cloth, skin, fur and bone lose them.
const HARD = new Set(["BoxGeometry", "TetrahedronGeometry", "OctahedronGeometry"]);
const facetedCache = new WeakMap();
const facetOriginals = new Set();
const roundCache = new WeakMap();
// Copies live material changes to the cloned facet materials, so recolouring a
// base material also recolours the meshes that use its soft or hard clone.
function syncFacets() {
  for (const mat of facetOriginals) {
    const key = facetedCache.get(mat);
    if (!key) continue;
    for (const kind of ["hard", "soft"]) {
      const c = key[kind];
      if (!c) continue;
      if (mat.color) c.color = mat.color;
      if (mat.emissive) c.emissive = mat.emissive;
      if (mat.sheenColor) c.sheenColor = mat.sheenColor;
      c.roughness = mat.roughness;
      c.metalness = mat.metalness;
      c.emissiveIntensity = mat.emissiveIntensity;
      c.sheenRoughness = mat.sheenRoughness;
      c.opacity = mat.opacity;
    }
  }
}
// A dodecahedron or icosahedron drawn as a smooth ball: same outline, no
// visible triangles across it. Detail 2 gives the spheres enough rings to
// read round up close. Anything with a real shape (a cone, a box, a torus)
// is left exactly as built.
function roundGeo(geo) {
  if (!geo) return geo;
  const t = geo.type;
  const p = geo.parameters || {};
  let g = roundCache.get(geo);
  if (g) return g;
  if (t === "DodecahedronGeometry" || t === "IcosahedronGeometry") {
    g = new THREE.IcosahedronGeometry(p.radius || 1, 2);
  } else if (t === "SphereGeometry") {
    const w = p.widthSegments || 12, h = p.heightSegments || 8;
    if (w >= 20 && h >= 14) return geo;
    g = new THREE.SphereGeometry(p.radius || 1, Math.max(20, w), Math.max(14, h), p.phiStart || 0, p.phiLength ?? Math.PI * 2, p.thetaStart || 0, p.thetaLength ?? Math.PI);
  } else if (t === "ConeGeometry" || t === "CylinderGeometry") {
    const rs = p.radialSegments || 8;
    if (rs >= 16) return geo;
    const n = 18, open = !!p.openEnded;
    g = t === "ConeGeometry"
      ? new THREE.ConeGeometry(p.radius || 1, p.height || 1, n, p.heightSegments || 1, open, p.thetaStart || 0, p.thetaLength ?? Math.PI * 2)
      : new THREE.CylinderGeometry(p.radiusTop ?? 1, p.radiusBottom ?? 1, p.height || 1, n, p.heightSegments || 1, open, p.thetaStart || 0, p.thetaLength ?? Math.PI * 2);
  } else if (t === "CapsuleGeometry") {
    const rs = p.radialSegments || 8;
    if (rs >= 16) return geo;
    g = new THREE.CapsuleGeometry(p.radius || 0.5, p.height ?? p.length ?? 1, Math.max(8, p.capSegments || 4), 18, p.heightSegments || 1);
  } else {
    return geo;
  }
  roundCache.set(geo, g);
  return g;
}
function facetMat(mat, geo) {
  if (!mat || !geo) return mat;
  const hard = HARD.has(geo.type);
  if (mat.userData && mat.userData.facet) return mat;
  let key = facetedCache.get(mat);
  if (!key) { key = {}; facetedCache.set(mat, key); facetOriginals.add(mat); }
  const want = hard;
  if (key[want ? "hard" : "soft"] === undefined) {
    const c = mat.clone();
    if (mat.color) c.color = mat.color;
    if (mat.emissive) c.emissive = mat.emissive;
    if (mat.sheenColor) c.sheenColor = mat.sheenColor;
    c.userData = { ...(mat.userData || {}), facet: true };
    c.flatShading = want;
    c.needsUpdate = true;
    key[want ? "hard" : "soft"] = c;
  }
  return key[want ? "hard" : "soft"];
}
// Bounty elites wear a gold crown, a pulsing halo and a ring on the ground so
// a named foe reads as a named foe from across the region, not as a bigger bug.
export function createEliteMark(height = 1.2) {
  const group = new THREE.Group();
  const gold = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.95, depthWrite: false });

  const crownBase = height * 1.15 + 0.5;
  const crown = new THREE.Group();
  crown.position.y = crownBase;
  group.add(crown);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
    const shard = put(crown, new THREE.ConeGeometry(0.11, 0.4, 4), gold,
      [Math.cos(a) * 0.28, 0.17, Math.sin(a) * 0.28]);
    shard.castShadow = false;
  }
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.028, 5, 20), gold);
  hoop.rotation.x = Math.PI / 2;
  crown.add(hoop);

  const halo = glowSprite(0xffd27a, 1.7, group);
  halo.position.y = height + 0.3;

  const ground = new THREE.Mesh(
    new THREE.RingGeometry(0.72, 0.88, 24),
    new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0.06;
  group.add(ground);

  return {
    group,
    tick(dt, t = 0) {
      crown.rotation.y += dt * 1.1;
      crown.position.y = crownBase + Math.sin(t * 1.8) * 0.07;
      hoop.rotation.z += dt * 1.6;
      halo.material.opacity = 0.42 + Math.sin(t * 2.4) * 0.12;
      ground.scale.setScalar(1 + Math.sin(t * 1.6) * 0.06);
      ground.material.opacity = 0.4 + Math.sin(t * 1.6) * 0.12;
    },
  };
}

export function glowSprite(color, scale = 1, parent) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture(), color, transparent: true, blending: THREE.AdditiveBlending,
    depthWrite: false, opacity: 0.85,
  }));
  s.scale.setScalar(scale);
  if (parent) parent.add(s);
  return s;
}
function lerpColor(mat, target, k) {
  if (!mat) return;
  mat.color.lerp(target, k);
  if (mat.emissive) mat.emissive.lerp(target, k * 0.8);
}

/* ============================ HERO ============================ */

function buildHair(style, hairMat, robeMat, head, group, cap) {
  group.clear();
  const capGeo = new THREE.SphereGeometry(0.283, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62);
  if (style === "hood") {
    const hood = put(group, new THREE.SphereGeometry(0.33, 12, 9, 0, Math.PI * 2, 0, Math.PI * 0.72), robeMat, [0, 0.02, -0.01]);
    hood.scale.set(1.02, 1.02, 1.05);
    put(group, new THREE.TorusGeometry(0.3, 0.035, 5, 14, Math.PI * 1.4), robeMat, [0, 0.02, 0.03], [0, Math.PI / 2, -Math.PI * 0.7]);
    const rim = put(group, new THREE.TorusGeometry(0.315, 0.022, 5, 16), hairMat, [0, 0.06, -0.02], [Math.PI / 2, 0, 0]);
    rim.scale.set(1, 1, 0.85);
    const face = put(group, new THREE.SphereGeometry(0.245, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.7), M(0x1a1410, { roughness: 1 }), [0, 0.02, 0.04]);
    face.scale.set(0.98, 1, 0.98);
    return;
  }
  cap(hairMat);
  // side-swept locks frame the face without cutting across it
  for (const s of [-1, 1]) {
    put(group, new THREE.SphereGeometry(0.06, 7, 5), hairMat,
      [s * 0.235, 0.06, 0.12], [0, 0, s * 0.22], [0.55, 1.5, 0.45]);
  }
  put(group, new THREE.SphereGeometry(0.085, 7, 5), hairMat,
    [-0.075, 0.21, 0.19], [0, 0, 0.5], [1.2, 0.7, 0.7]);
  if (style === "wanderer") {
    for (let i = 0; i < 5; i++) {
      const a = -0.5 + i * 0.25;
      put(group, new THREE.ConeGeometry(0.055, 0.16 + (i % 2) * 0.05, 5), hairMat,
        [Math.sin(a) * 0.22, 0.05 + Math.abs(a) * 0.03, 0.22 - Math.abs(a) * 0.02], [0.55, a, -0.1]);
    }
    put(group, new THREE.SphereGeometry(0.09, 8, 6), hairMat, [0.2, 0.09, -0.2], [0, 0, 0], [1, 0.9, 1]);
    put(group, new THREE.TorusGeometry(0.07, 0.013, 4, 10), M(0xe6c98f, { metalness: 0.4 }), [0.2, 0.17, -0.2], [Math.PI / 2, 0, 0.2]);
  } else if (style === "braid") {
    put(group, new THREE.SphereGeometry(0.1, 8, 6), hairMat, [0.06, 0.1, -0.27]);
    let y = -0.02, x = 0.05, z = -0.31;
    for (let i = 0; i < 5; i++) {
      put(group, new THREE.SphereGeometry(0.075 - i * 0.008, 7, 6), hairMat, [x, y, z], [0, 0, 0], [1, 0.9, 1]);
      y -= 0.115; x += 0.012; z += 0.008;
    }
    put(group, new THREE.TorusGeometry(0.055, 0.014, 4, 8), M(0xe6c98f, { metalness: 0.4 }), [x, y + 0.09, z], [Math.PI / 2, 0, 0]);
  } else if (style === "curls") {
    const spots = [[-0.2, 0.1, -0.1], [0.2, 0.1, -0.1], [-0.14, 0.18, 0.15], [0.14, 0.18, 0.15], [0, 0.22, -0.2], [-0.24, 0.04, 0.05], [0.24, 0.04, 0.05]];
    for (const [x, y, z] of spots) put(group, new THREE.DodecahedronGeometry(0.1, 0), hairMat, [x, y, z], [0, 0, 0], [1, 0.85, 1]);
  } else if (style === "topknot") {
    put(group, new THREE.SphereGeometry(0.13, 9, 7), hairMat, [0, 0.28, -0.05], [0, 0, 0], [1, 0.85, 1]);
    put(group, new THREE.TorusGeometry(0.085, 0.018, 4, 10), M(0xe6c98f, { metalness: 0.5 }), [0, 0.23, -0.05], [Math.PI / 2.2, 0, 0]);
    put(group, new THREE.ConeGeometry(0.04, 0.16, 4), hairMat, [0.02, 0.38, -0.06], [0.2, 0, -0.2]);
  }
}

export function createMage(look) {
  const colors = lookColors(look);
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  // Sheen gives the cloth a soft rim under the sun instead of a flat matte cone.
  const robeMat = new THREE.MeshPhysicalMaterial({
    color: colors.robe.color, roughness: 0.84, metalness: 0.02, flatShading: false,
    sheen: 0.6, sheenRoughness: 0.72,
    sheenColor: new THREE.Color(colors.trim.color).lerp(new THREE.Color(0xffffff), 0.4),
  });
  const robeDark = M(new THREE.Color(colors.robe.color).multiplyScalar(0.62).getHex(), { roughness: 1 });
  const trimMat = M(colors.trim.color, { roughness: 0.6, metalness: 0.35 });
  const skinMat = M(colors.skin.color, { roughness: 0.95 });
  const lipMat = M(0xb86a5a, { roughness: 0.7 });
  const hairMat = M(colors.hair.color, { roughness: 0.98, flatShading: true });
  const leather = M(0x3a2b1e, { roughness: 1 });
  const dark = M(0x1b1712, { roughness: 1 });
  const skirtMat = M(new THREE.Color(colors.robe.color).multiplyScalar(0.62).getHex(), { roughness: 1 });
  const bootMat = M(0x3a2b1e, { roughness: 1 });
  const bootCuffMat = M(0x6a4a2c, { roughness: 0.8 });

  // shadow blob
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.52, 20), basic(0x04120c, { transparent: true, opacity: 0.28, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.02;
  group.add(blob);

  // robe
  put(body, new THREE.CylinderGeometry(0.28, 0.54, 0.98, 24, 1), robeMat, [0, 0.62, 0]);
  put(body, new THREE.CylinderGeometry(0.5, 0.56, 0.13, 10, 1), robeDark, [0, 0.15, 0]);
  put(body, new THREE.CylinderGeometry(0.502, 0.505, 0.026, 16, 1, true), trimMat, [0, 0.215, 0]);
  put(body, new THREE.CylinderGeometry(0.29, 0.34, 0.13, 10), trimMat, [0, 0.79, 0]);
  const buckle = put(body, new THREE.OctahedronGeometry(0.055, 0), trimMat, [0, 0.79, 0.33]);
  buckle.scale.set(0.8, 0.9, 0.4);
  // tabard front panel
  put(body, new THREE.BoxGeometry(0.29, 0.62, 0.02), robeDark, [0, 0.48, 0.34], [0.06, 0, 0]);
  put(body, new THREE.BoxGeometry(0.045, 0.59, 0.012), trimMat, [0, 0.48, 0.352], [0.06, 0, 0]);

  const torso = put(body, new THREE.SphereGeometry(0.31, 10, 8), robeMat, [0, 1.04, 0], [0, 0, 0], [1.05, 0.95, 0.9]);
  put(body, new THREE.TorusGeometry(0.2, 0.03, 4, 14), trimMat, [0, 1.22, 0], [Math.PI / 2, 0, 0]);

  // layered shoulders and overskirt — silhouette beyond a single cone, arms stay visible
  for (const s of [-1, 1]) {
    put(body, new THREE.SphereGeometry(0.17, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.56), robeDark, [s * 0.31, 1.14, 0], [0, 0, s * 0.18], [1.3, 0.8, 1.1]);
    const clasp = put(body, new THREE.OctahedronGeometry(0.035, 0), trimMat, [s * 0.31, 1.21, 0.11]);
    clasp.scale.set(0.7, 1, 0.45);
  }
  put(body, new THREE.CylinderGeometry(0.255, 0.31, 0.13, 10, 1, true), robeDark, [0, 1.22, 0]);
  put(body, new THREE.CylinderGeometry(0.308, 0.311, 0.02, 14, 1, true), trimMat, [0, 1.16, 0]);
  put(body, new THREE.CylinderGeometry(0.37, 0.6, 0.34, 12, 1, true), skirtMat, [0, 0.34, 0]);
  put(body, new THREE.CylinderGeometry(0.598, 0.602, 0.024, 18, 1, true), trimMat, [0, 0.18, 0]);
  // Soft vertical folds give the skirt weight, and small hem stitches catch the light.
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.2;
    const fold = put(body, new THREE.CapsuleGeometry(0.026, 0.42, 3, 6), robeDark,
      [Math.cos(a) * 0.47, 0.35, Math.sin(a) * 0.47], [0, Math.PI / 2 - a, 0]);
    fold.scale.set(0.75, 1, 0.55);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.4;
    put(body, new THREE.BoxGeometry(0.035, 0.035, 0.012), trimMat,
      [Math.cos(a) * 0.595, 0.18, Math.sin(a) * 0.595], [0, Math.PI / 2 - a, 0]);
  }

  // cape
  const capeGeo = new THREE.PlaneGeometry(0.66, 1.12, 5, 6);
  const pa = capeGeo.attributes.position;
  for (let i = 0; i < pa.count; i++) {
    const x = pa.getX(i), y = pa.getY(i);
    pa.setZ(i, Math.sin((x / 0.66 + 0.5) * Math.PI) * 0.11 + Math.pow((y + 0.56) / 1.12, 2) * 0.12);
  }
  capeGeo.computeVertexNormals();
  const cape = put(body, capeGeo, new THREE.MeshPhysicalMaterial({
    color: colors.robe.color, roughness: 0.86, side: THREE.DoubleSide, flatShading: false,
    sheen: 0.5, sheenRoughness: 0.75,
    sheenColor: new THREE.Color(colors.trim.color).lerp(new THREE.Color(0xffffff), 0.35),
  }), [0, 0.72, -0.44], [0.08, 0, 0]);
  cape.scale.set(1.16, 1.04, 1);
  cape.castShadow = true;
  const capeTrimMat = M(colors.trim.color, { roughness: 0.6, metalness: 0.35 });
  put(body, new THREE.BoxGeometry(0.75, 0.03, 0.015), capeTrimMat, [0, 0.17, -0.47], [0.08, 0, 0]);
  // darker lining inside the cloak, so the back reads as layered cloth
  const capeLining = new THREE.Mesh(capeGeo, new THREE.MeshStandardMaterial({ color: 0x1b1712, roughness: 1, side: THREE.DoubleSide, flatShading: false }));
  // Sits just inside the cloak (towards the body), so it reads as lining
  // through the shoulder gap instead of z-fighting across the back.
  capeLining.position.set(0, 0.012, 0.035);
  capeLining.scale.set(0.9, 0.93, 1);
  capeLining.castShadow = false;
  cape.add(capeLining);

  // sash at the waist, knotted with a hanging tail
  const sashMat = M(colors.trim.color, { roughness: 0.9, metalness: 0.06 });
  put(body, new THREE.CylinderGeometry(0.318, 0.35, 0.15, 12, 1, true), sashMat, [0, 0.82, 0]);
  put(body, new THREE.BoxGeometry(0.12, 0.42, 0.02), sashMat, [-0.19, 0.6, 0.27], [0.05, -0.25, 0.18]);
  for (const s of [-1, 1]) {
    put(body, new THREE.TorusGeometry(0.17, 0.014, 4, 12, Math.PI * 1.1), trimMat, [s * 0.31, 1.12, 0], [Math.PI / 2, 0, s * 0.18]);
  }

  // belt with a metal buckle, low on the waist, and a small hip pouch
  put(body, new THREE.CylinderGeometry(0.332, 0.34, 0.075, 12, 1, true), leather, [0, 0.745, 0]);
  const beltBuckle = put(body, new THREE.BoxGeometry(0.1, 0.08, 0.028), trimMat, [0, 0.745, 0.362]);
  beltBuckle.castShadow = false;
  put(body, new THREE.BoxGeometry(0.16, 0.17, 0.1), leather, [0.29, 0.55, 0.11], [0, 0.42, 0]);
  put(body, new THREE.BoxGeometry(0.165, 0.05, 0.105), trimMat, [0.29, 0.63, 0.11], [0, 0.42, 0]);
  // A small field journal and a bundle of herbs hang on the other hip.
  put(body, new THREE.BoxGeometry(0.13, 0.18, 0.06), M(0x5a3a2a, { roughness: 0.9 }), [-0.29, 0.56, 0.1], [0, -0.35, -0.08]);
  put(body, new THREE.BoxGeometry(0.14, 0.03, 0.07), trimMat, [-0.29, 0.65, 0.1], [0, -0.35, -0.08]);
  for (let i = 0; i < 3; i++) {
    put(body, new THREE.ConeGeometry(0.02, 0.18, 4), M(0x5a8a44, { roughness: 0.8 }),
      [-0.24 + i * 0.025, 0.7, -0.18], [0.2, 0, -0.2 + i * 0.2]);
  }

  // a lowered cowl sits behind the head: an open collar with a bright rim, so
  // the hood reads without hiding the face or the hair
  const cowlGeo = new THREE.CylinderGeometry(0.30, 0.40, 0.24, 12, 1, true, Math.PI * 0.36, Math.PI * 1.28);
  put(body, cowlGeo, robeDark, [0, 1.27, 0], [0.05, 0, 0]);
  const hoodPeak = put(body, new THREE.ConeGeometry(0.21, 0.36, 7), robeDark, [0, 1.4, -0.3], [-0.62, 0, 0]);
  hoodPeak.scale.set(1.25, 1, 0.8);
  const cowlRimGeo = new THREE.TorusGeometry(0.302, 0.017, 4, 20, Math.PI * 1.5);
  cowlRimGeo.rotateZ(Math.PI * 0.75);
  cowlRimGeo.rotateX(Math.PI / 2);
  const cowlRim = put(body, cowlRimGeo, trimMat, [0, 1.385, 0], [0.05, 0, 0]);
  cowlRim.castShadow = false;
  // A fine chain and brooch hold the cowl at the collarbone.
  for (const s of [-1, 1]) {
    put(body, new THREE.CylinderGeometry(0.007, 0.007, 0.26, 5), trimMat, [s * 0.14, 1.19, 0.285], [0, 0, s * 1.05]);
  }
  const brooch = put(body, new THREE.OctahedronGeometry(0.045, 0), trimMat, [0, 1.17, 0.315], [0, 0, 0], [0.9, 1.1, 0.45]);
  brooch.castShadow = false;

  // chest sigil: a small gem in the element colour, with a gold ring around it
  const sigilMat = new THREE.MeshStandardMaterial({
    color: 0xff8a4c, emissive: 0xff8a4c, emissiveIntensity: 1.6, roughness: 0.3, metalness: 0.1, flatShading: true,
  });
  const sigil = put(body, new THREE.OctahedronGeometry(0.072, 0), sigilMat, [0, 1.06, 0.295], [0, 0, 0], [0.85, 1.25, 0.5]);
  sigil.castShadow = false;
  const sigilRing = put(body, new THREE.TorusGeometry(0.1, 0.011, 4, 16), trimMat, [0, 1.06, 0.288]);
  sigilRing.castShadow = false;
  const sigilGlow = glowSprite(0xff8a4c, 0.42, body);
  sigilGlow.position.set(0, 1.06, 0.32);

  // head
  const head = new THREE.Group();
  head.position.set(0, 1.5, 0);
  head.scale.setScalar(0.95);
  body.add(head);
  put(head, new THREE.SphereGeometry(0.265, 14, 11), skinMat, [0, 0, 0], [0, 0, 0], [1, 1.02, 0.97]);
  put(head, new THREE.SphereGeometry(0.06, 6, 5), skinMat, [0, -0.02, 0.26], [0, 0, 0], [0.8, 0.7, 1]);
  // eyes
  for (const s of [-1, 1]) {
    const eye = put(head, new THREE.SphereGeometry(0.042, 8, 7), dark, [s * 0.095, 0.03, 0.23], [0, 0, 0], [0.9, 1.1, 0.7]);
    eye.castShadow = false;
    const hi = new THREE.Mesh(new THREE.SphereGeometry(0.014, 5, 4), basic(0xffffff));
    hi.position.set(s * 0.105, 0.055, 0.262);
    head.add(hi);
    put(head, new THREE.BoxGeometry(0.075, 0.016, 0.02), hairMat, [s * 0.1, 0.115, 0.235], [0, 0, s * 0.12]);
    put(head, new THREE.SphereGeometry(0.05, 6, 5), M(0xf0a08a, { transparent: true, opacity: 0.22, roughness: 1 }), [s * 0.15, -0.05, 0.2], [0, 0, 0], [1, 0.6, 0.5]).castShadow = false;
  }
  put(head, new THREE.TorusGeometry(0.052, 0.008, 4, 10, Math.PI * 0.85), dark, [0, -0.1, 0.225], [0, 0, Math.PI], [1, 0.8, 1]);
  // neck, ears and the small planes of the face
  put(body, new THREE.CylinderGeometry(0.095, 0.115, 0.2, 12), skinMat, [0, 1.34, 0]);
  for (const s of [-1, 1]) {
    put(head, new THREE.SphereGeometry(0.05, 8, 6), skinMat, [s * 0.255, 0, 0], [0, 0, 0], [0.5, 1, 0.8]);
    put(head, new THREE.SphereGeometry(0.032, 6, 5), M(0xc98f76, { roughness: 0.9 }), [s * 0.265, 0, 0.012], [0, 0, 0], [0.35, 0.7, 0.45]);
    put(head, new THREE.SphereGeometry(0.045, 7, 6), skinMat, [s * 0.135, -0.025, 0.195], [0, 0, 0], [0.7, 0.55, 0.5]);
  }
  put(head, new THREE.CapsuleGeometry(0.022, 0.07, 3, 6), skinMat, [0, 0.015, 0.255], [0.15, 0, 0]);
  put(head, new THREE.SphereGeometry(0.05, 8, 6), lipMat, [0, -0.088, 0.235], [0, 0, 0], [1.0, 0.3, 0.5]);
  put(head, new THREE.SphereGeometry(0.055, 8, 6), lipMat, [0, -0.118, 0.228], [0, 0, 0], [0.95, 0.35, 0.5]);
  put(head, new THREE.SphereGeometry(0.055, 8, 6), skinMat, [0, -0.175, 0.185], [0, 0, 0], [0.85, 0.6, 0.7]);

  const hairGroup = new THREE.Group();
  head.add(hairGroup);
  const cap = (mat) => {
    // A hairline cap that sits behind the brow, so the face stays readable.
    const c = put(hairGroup, new THREE.SphereGeometry(0.283, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.44), mat, [0, 0.03, -0.035]);
    c.scale.set(1.03, 1.02, 1.02);
  };
  buildHair(look.style, hairMat, robeMat, head, hairGroup, cap);

  // arms
  function arm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.31, 1.12, 0);
    body.add(shoulder);
    put(shoulder, new THREE.SphereGeometry(0.115, 8, 6), robeMat, [0, 0, 0]);
    put(shoulder, new THREE.CylinderGeometry(0.085, 0.1, 0.34, 7), robeMat, [0, -0.17, 0]);
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.34, 0);
    shoulder.add(elbow);
    put(elbow, new THREE.CylinderGeometry(0.07, 0.085, 0.3, 7), robeMat, [0, -0.15, 0]);
    put(elbow, new THREE.CylinderGeometry(0.14, 0.075, 0.16, 8, 1, true), robeDark, [0, -0.27, 0]);
    put(elbow, new THREE.TorusGeometry(0.082, 0.018, 4, 10), trimMat, [0, -0.3, 0], [Math.PI / 2, 0, 0]);
    // leather wrist wrap under the cuff
    put(elbow, new THREE.CylinderGeometry(0.078, 0.084, 0.075, 8, 1, true), leather, [0, -0.325, 0]);
    put(elbow, new THREE.TorusGeometry(0.085, 0.009, 4, 10), trimMat, [0, -0.352, 0], [Math.PI / 2, 0, 0]);
    const hand = new THREE.Group();
    hand.position.set(0, -0.35, 0);
    elbow.add(hand);
    put(hand, new THREE.SphereGeometry(0.075, 9, 7), skinMat, [0, 0, 0]);
    for (let f = 0; f < 4; f++) {
      put(hand, new THREE.CapsuleGeometry(0.016, 0.05, 3, 6), skinMat,
        [-0.045 + f * 0.03, -0.075, 0.012], [0.18, 0, (f - 1.5) * 0.08]);
    }
    put(hand, new THREE.CapsuleGeometry(0.018, 0.045, 3, 6), skinMat,
      [side * 0.065, -0.025, 0.03], [0.2, 0, side * 0.75]);
    return { shoulder, elbow, hand };
  }
  const armL = arm(1);
  const armR = arm(-1);

  // staff in right hand
  const staff = new THREE.Group();
  staff.position.set(0, 0, 0.02);
  staff.rotation.set(0.12, 0, 0.16);
  armR.hand.add(staff);
  // Own materials on the shaft and prongs, so a worn weapon can change the look.
  const shaftMat = M(0x3a2b1e, { roughness: 0.96 });
  const prongMat = M(0x8a6a3c, { roughness: 0.5, metalness: 0.42 });
  put(staff, new THREE.CylinderGeometry(0.026, 0.036, 1.68, 6), shaftMat, [0, 0.52, 0]);
  put(staff, new THREE.CylinderGeometry(0.04, 0.04, 0.12, 6), prongMat, [0, 1.28, 0]);
  put(staff, new THREE.TorusGeometry(0.055, 0.02, 4, 10), prongMat, [0, -0.32, 0], [Math.PI / 2, 0, 0]);
  // leather wraps up the shaft and a grip under the hand
  put(staff, new THREE.CylinderGeometry(0.039, 0.039, 0.14, 7), leather, [0, -0.3, 0]);
  for (const y of [0.1, 0.34, 1.2]) {
    put(staff, new THREE.TorusGeometry(0.038, 0.011, 4, 9), leather, [0, y, 0], [Math.PI / 2, 0, 0]);
  }
  for (const y of [0.55, 0.82, 1.02]) {
    put(staff, new THREE.TorusGeometry(0.034, 0.006, 4, 10), prongMat, [0, y, 0], [Math.PI / 2, 0, 0]);
  }
  put(staff, new THREE.CylinderGeometry(0.004, 0.004, 0.16, 4), leather, [0.1, 1.25, 0], [0, 0, -0.5]);
  const charm = put(staff, new THREE.OctahedronGeometry(0.032, 0), trimMat, [0.16, 1.16, 0], [0, 0, 0], [0.8, 1.2, 0.5]);
  charm.castShadow = false;

  // Crystal head: a cut gem, an additive core and small shards that circle it.
  const crystal = new THREE.Mesh(new THREE.IcosahedronGeometry(0.085, 0), new THREE.MeshStandardMaterial({
    color: 0xffb070, emissive: 0xff7a30, emissiveIntensity: 1.5, roughness: 0.22, metalness: 0.05, flatShading: true,
  }));
  crystal.position.set(0, 1.42, 0);
  staff.add(crystal);
  const orb = crystal;
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 6), new THREE.MeshBasicMaterial({
    color: 0xffd2a8, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  core.position.copy(crystal.position);
  staff.add(core);
  const shardGroup = new THREE.Group();
  shardGroup.position.copy(crystal.position);
  staff.add(shardGroup);
  const shardMat = new THREE.MeshStandardMaterial({
    color: 0xffb070, emissive: 0xff7a30, emissiveIntensity: 1.7, roughness: 0.35, metalness: 0.05, flatShading: true,
  });
  const shards = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const sh = new THREE.Mesh(new THREE.TetrahedronGeometry(0.031, 0), shardMat);
    sh.position.set(Math.cos(a) * 0.15, Math.sin(a * 1.7) * 0.03, Math.sin(a) * 0.15);
    sh.rotation.set(a, a * 0.6, 0);
    sh.castShadow = false;
    shardGroup.add(sh);
    shards.push(sh);
  }
  const orbGlow = glowSprite(0xffa060, 0.32, staff);
  orbGlow.position.set(0, 1.42, 0);
  const ringGeo = new THREE.TorusGeometry(0.112, 0.01, 4, 18);
  const staffRing = new THREE.Mesh(ringGeo, trimMat);
  staffRing.position.set(0, 1.42, 0);
  staffRing.rotation.set(Math.PI / 2, 0, 0);
  staff.add(staffRing);
  const ring2 = new THREE.Mesh(ringGeo, trimMat);
  ring2.position.set(0, 1.42, 0);
  ring2.rotation.set(0, Math.PI / 3, 0);
  staff.add(ring2);
  // a second halo appears as the attunement is trained
  const rankRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.16, 0.009, 4, 22),
    new THREE.MeshBasicMaterial({ color: 0xff8a4c, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  rankRing.position.set(0, 1.42, 0);
  rankRing.rotation.set(Math.PI / 2, 0, 0);
  rankRing.visible = false;
  staff.add(rankRing);
  // three prongs with glowing tips and a branch curl cradling the crystal
  const tipMat = new THREE.MeshBasicMaterial({ color: 0xffc890, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  const tips = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    put(staff, new THREE.ConeGeometry(0.02, 0.17, 4), prongMat, [Math.cos(a) * 0.1, 1.515, Math.sin(a) * 0.1], [0.2, a, 0]);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 5), tipMat);
    tip.position.set(Math.cos(a) * 0.112, 1.605, Math.sin(a) * 0.112);
    staff.add(tip);
    tips.push(tip);
  }
  put(staff, new THREE.TorusGeometry(0.118, 0.02, 4, 14, Math.PI * 1.25), leather, [0, 1.42, 0], [0, 0, -Math.PI * 0.35]);

  // boots peeking from the robe: toe, shaft, sole and laces
  const boots = [];
  const bootCuffs = [];
  for (const s of [-1, 1]) {
    const b = new THREE.Group();
    b.position.set(s * 0.15, 0.05, 0.31);
    body.add(b);
    put(b, new THREE.SphereGeometry(0.1, 12, 9), bootMat, [0, 0, 0], [0, 0, 0], [0.9, 0.7, 1.5]);
    put(b, new THREE.CylinderGeometry(0.085, 0.1, 0.18, 10), bootMat, [0, 0.1, -0.06]);
    put(b, new THREE.SphereGeometry(0.075, 10, 8), bootMat, [0, -0.01, 0.09], [0, 0, 0], [0.95, 0.55, 0.75]);
    put(b, new THREE.BoxGeometry(0.18, 0.025, 0.3), dark, [0, -0.065, 0.01]);
    for (let k = 0; k < 3; k++) {
      put(b, new THREE.TorusGeometry(0.055, 0.008, 4, 10, Math.PI), leather, [0, 0.04 + k * 0.035, 0.075], [0.25, 0, 0]);
    }
    const cuff = put(b, new THREE.TorusGeometry(0.078, 0.022, 4, 10), bootCuffMat, [0, 0.18, -0.06], [Math.PI / 2, 0, 0]);
    cuff.visible = false;
    bootCuffs.push(cuff);
    boots.push(b);
  }

  // ---------------- character wardrobe pieces ----------------
  // Every slot has its own meshes and materials. setGear() toggles them and
  // tints them from the item's rarity palette, so new gear changes the model.
  const chestPlateMat = M(0x8a8a8a, { roughness: 0.42, metalness: 0.55 });
  const chestAccentMat = M(0xcccccc, { roughness: 0.5, metalness: 0.35, emissive: 0x444444, emissiveIntensity: 0.35 });
  const chestCollar = put(body, new THREE.TorusGeometry(0.205, 0.028, 4, 16), chestPlateMat, [0, 1.2, 0], [Math.PI / 2, 0, 0]);
  chestCollar.visible = false;
  const chestPlates = [];
  for (const s of [-1, 1]) {
    const p = put(body, new THREE.BoxGeometry(0.15, 0.15, 0.035), chestPlateMat, [s * 0.125, 1.03, 0.275], [-0.08, 0, s * 0.08]);
    p.visible = false;
    chestPlates.push(p);
  }
  const chestGem = put(body, new THREE.OctahedronGeometry(0.05, 0), chestAccentMat, [0, 1.21, 0.275], [0, 0, 0], [0.85, 1.15, 0.45]);
  chestGem.visible = false;

  const shoulderMat = M(0x9a9a9a, { roughness: 0.4, metalness: 0.6 });
  const shoulderTrimMat = M(0xcccccc, { roughness: 0.45, metalness: 0.5 });
  const shoulderExtras = [];
  for (const [side, armObj] of [[1, armL], [-1, armR]]) {
    const sg = new THREE.Group();
    sg.visible = false;
    armObj.shoulder.add(sg);
    put(sg, new THREE.SphereGeometry(0.185, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.52), shoulderMat, [0, 0.02, 0], [0, 0, side * 0.16], [1.22, 0.86, 1.12]);
    put(sg, new THREE.TorusGeometry(0.16, 0.018, 4, 12), shoulderTrimMat, [0, 0.015, 0], [Math.PI / 2, 0, 0]);
    put(sg, new THREE.ConeGeometry(0.035, 0.12, 4), shoulderTrimMat, [side * 0.09, 0.12, 0], [0, 0, -side * 0.4]);
    shoulderExtras.push(sg);
  }

  const gloveMat = M(0xaaaaaa, { roughness: 0.7 });
  const gloveTrimMat = M(0xcccccc, { roughness: 0.5, metalness: 0.4 });
  const handExtras = [];
  for (const armObj of [armL, armR]) {
    const hg = new THREE.Group();
    hg.visible = false;
    armObj.hand.add(hg);
    put(hg, new THREE.SphereGeometry(0.088, 9, 7), gloveMat, [0, -0.005, 0.005], [0, 0, 0], [1, 1.05, 1.12]);
    put(hg, new THREE.TorusGeometry(0.078, 0.022, 4, 10), gloveTrimMat, [0, 0.075, 0], [Math.PI / 2, 0, 0]);
    handExtras.push(hg);
  }

  const bracerMat = M(0xaaaaaa, { roughness: 0.45, metalness: 0.5 });
  const bracerTrimMat = M(0xcccccc, { roughness: 0.5, metalness: 0.45 });
  const wristExtras = [];
  for (const armObj of [armL, armR]) {
    const wg = new THREE.Group();
    wg.visible = false;
    armObj.elbow.add(wg);
    put(wg, new THREE.CylinderGeometry(0.095, 0.09, 0.15, 8), bracerMat, [0, -0.285, 0]);
    put(wg, new THREE.TorusGeometry(0.098, 0.014, 4, 10), bracerTrimMat, [0, -0.225, 0], [Math.PI / 2, 0, 0]);
    put(wg, new THREE.TorusGeometry(0.094, 0.012, 4, 10), bracerTrimMat, [0, -0.335, 0], [Math.PI / 2, 0, 0]);
    wristExtras.push(wg);
  }

  const ringMat = M(0xdddddd, { roughness: 0.3, metalness: 0.6 });
  const ringGemMat = M(0xffffff, { roughness: 0.25, metalness: 0.2, emissive: 0x888888, emissiveIntensity: 0.8 });
  const fingerExtras = [];
  for (const armObj of [armL, armR]) {
    const fg = new THREE.Group();
    fg.visible = false;
    armObj.hand.add(fg);
    put(fg, new THREE.TorusGeometry(0.048, 0.012, 5, 12), ringMat, [0, 0.01, 0.02], [Math.PI / 2.4, 0, 0]);
    put(fg, new THREE.OctahedronGeometry(0.022, 0), ringGemMat, [0, 0.055, 0.045]);
    fingerExtras.push(fg);
  }

  const neckMat = M(0xffffff, { roughness: 0.28, metalness: 0.2, emissive: 0x888888, emissiveIntensity: 0.9 });
  const neckTrimMat = M(0xcccccc, { roughness: 0.4, metalness: 0.55 });
  const neckGroup = new THREE.Group();
  neckGroup.visible = false;
  body.add(neckGroup);
  put(neckGroup, new THREE.TorusGeometry(0.18, 0.012, 4, 18), neckTrimMat, [0, 1.255, 0], [Math.PI / 2 + 0.14, 0, 0]);
  for (const s of [-1, 1]) put(neckGroup, new THREE.CylinderGeometry(0.008, 0.008, 0.13, 5), neckTrimMat, [s * 0.05, 1.21, 0.29], [0, 0, s * 0.5]);
  put(neckGroup, new THREE.OctahedronGeometry(0.062, 0), neckMat, [0, 1.15, 0.31], [0, 0, 0], [0.85, 1.2, 0.5]);
  const neckGlow = glowSprite(0xffffff, 0.24, neckGroup);
  neckGlow.position.set(0, 1.15, 0.34);

  const trinketMat = M(0xffffff, { roughness: 0.3, metalness: 0.15, emissive: 0x888888, emissiveIntensity: 0.8 });
  const trinketTrimMat = M(0xcccccc, { roughness: 0.4, metalness: 0.55 });
  const trinketGroup = new THREE.Group();
  trinketGroup.visible = false;
  body.add(trinketGroup);
  put(trinketGroup, new THREE.BoxGeometry(0.022, 0.16, 0.022), trinketTrimMat, [0, 0.12, 0]);
  put(trinketGroup, new THREE.TorusGeometry(0.06, 0.012, 4, 12), trinketTrimMat, [0, 0, 0]);
  put(trinketGroup, new THREE.OctahedronGeometry(0.062, 0), trinketMat, [0, -0.01, 0.01], [0, 0, 0], [0.85, 1.2, 0.6]);
  const trinketGlow = glowSprite(0xffffff, 0.26, trinketGroup);
  trinketGlow.position.set(0, -0.01, 0.05);
  trinketGroup.position.set(-0.31, 0.65, 0.16);

  const waistMat = M(0xaaaaaa, { roughness: 0.65 });
  const waistTrimMat = M(0xcccccc, { roughness: 0.45, metalness: 0.5 });
  const waistGroup = new THREE.Group();
  waistGroup.visible = false;
  body.add(waistGroup);
  put(waistGroup, new THREE.CylinderGeometry(0.342, 0.35, 0.115, 12, 1, true), waistMat, [0, 0.745, 0]);
  put(waistGroup, new THREE.BoxGeometry(0.115, 0.095, 0.03), waistTrimMat, [0, 0.745, 0.368]);
  for (const s of [-1, 1]) {
    put(waistGroup, new THREE.BoxGeometry(0.12, 0.24, 0.03), waistMat, [s * 0.31, 0.63, 0.12], [0, s * 0.55, s * 0.06]);
    put(waistGroup, new THREE.BoxGeometry(0.125, 0.035, 0.035), waistTrimMat, [s * 0.31, 0.52, 0.12], [0, s * 0.55, s * 0.06]);
  }

  const legMat = M(0xaaaaaa, { roughness: 0.8 });
  const legTrimMat = M(0xcccccc, { roughness: 0.45, metalness: 0.45 });
  const legGroup = new THREE.Group();
  legGroup.visible = false;
  body.add(legGroup);
  put(legGroup, new THREE.TorusGeometry(0.385, 0.018, 4, 18), legTrimMat, [0, 0.5, 0], [Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) {
    put(legGroup, new THREE.BoxGeometry(0.085, 0.36, 0.03), legMat, [s * 0.13, 0.33, 0.44], [-0.58, 0, s * 0.08]);
    put(legGroup, new THREE.BoxGeometry(0.09, 0.035, 0.04), legTrimMat, [s * 0.13, 0.23, 0.535], [-0.58, 0, s * 0.08]);
  }

  // Held in Offhand: a buckler, tome, focus orb or lantern in the free hand.
  const offhand = new THREE.Group();
  offhand.position.set(0.01, -0.02, 0.05);
  offhand.rotation.set(-0.15, 0, 0.12);
  offhand.visible = false;
  armL.hand.add(offhand);
  const ohMetalMat = M(0xbbbbbb, { roughness: 0.42, metalness: 0.55 });
  const ohClothMat = M(0x999999, { roughness: 0.85 });
  const ohAccentMat = M(0xdddddd, { roughness: 0.4, metalness: 0.45, emissive: 0x444444, emissiveIntensity: 0.5 });
  const ohGemMat = M(0xffffff, { roughness: 0.25, metalness: 0.1, emissive: 0x888888, emissiveIntensity: 1.2 });
  const ohParts = {};
  {
    const og = new THREE.Group(); og.visible = false; offhand.add(og); ohParts.buckler = og;
    put(og, new THREE.CylinderGeometry(0.17, 0.17, 0.035, 14), ohMetalMat, [0, -0.08, 0.06], [Math.PI / 2, 0, 0]);
    put(og, new THREE.SphereGeometry(0.055, 8, 6), ohAccentMat, [0, -0.08, 0.095], [0, 0, 0], [1, 1, 0.6]);
    put(og, new THREE.TorusGeometry(0.155, 0.016, 4, 18), ohAccentMat, [0, -0.08, 0.085]);
  }
  {
    const og = new THREE.Group(); og.visible = false; offhand.add(og); ohParts.tome = og;
    put(og, new THREE.BoxGeometry(0.19, 0.25, 0.055), ohClothMat, [0, -0.1, 0.07]);
    put(og, new THREE.BoxGeometry(0.165, 0.225, 0.06), ohAccentMat, [0.008, -0.1, 0.071]);
    put(og, new THREE.OctahedronGeometry(0.04, 0), ohGemMat, [0.01, -0.08, 0.11], [0, 0, 0], [0.8, 1.1, 0.4]);
  }
  {
    const og = new THREE.Group(); og.visible = false; offhand.add(og); ohParts.orb = og;
    put(og, new THREE.SphereGeometry(0.09, 12, 10), ohGemMat, [0, -0.04, 0.1]);
    put(og, new THREE.TorusGeometry(0.14, 0.014, 4, 18), ohMetalMat, [0, -0.04, 0.1], [Math.PI / 2, 0, 0]);
    put(og, new THREE.TorusGeometry(0.14, 0.012, 4, 18), ohAccentMat, [0, -0.04, 0.1], [0, Math.PI / 2, 0]);
  }
  {
    const og = new THREE.Group(); og.visible = false; offhand.add(og); ohParts.lantern = og;
    put(og, new THREE.CylinderGeometry(0.045, 0.075, 0.19, 6), ohMetalMat, [0, -0.1, 0.09]);
    put(og, new THREE.SphereGeometry(0.055, 9, 7), ohGemMat, [0, -0.1, 0.09]);
    put(og, new THREE.TorusGeometry(0.055, 0.012, 4, 12), ohAccentMat, [0, 0.01, 0.09]);
  }
  const offhandGlow = glowSprite(0xffffff, 0.28, offhand);
  offhandGlow.position.set(0, -0.07, 0.12);

  // Distinct staff heads for the six weapon looks.
  const weaponStyles = {};
  function styleGroup(name) {
    const sg = new THREE.Group();
    sg.position.set(0, 1.42, 0);
    sg.visible = false;
    staff.add(sg);
    weaponStyles[name] = sg;
    return sg;
  }
  {
    const sg = styleGroup("wood");
    const leafMat = M(0x5a8a44, { roughness: 0.8, side: THREE.DoubleSide });
    for (const s of [-1, 1]) {
      put(sg, new THREE.CylinderGeometry(0.009, 0.014, 0.22, 5), prongMat, [s * 0.07, 0.14, 0], [0, 0, -s * 0.55]);
      put(sg, new THREE.ConeGeometry(0.038, 0.1, 4), leafMat, [s * 0.155, 0.23, 0], [0, 0, -s * 0.9], [0.6, 1, 1]);
    }
  }
  {
    const sg = styleGroup("ember");
    const flameMat = M(0xff7a30, { emissive: 0xff5a18, emissiveIntensity: 1.6, roughness: 0.4, flatShading: true });
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      put(sg, new THREE.ConeGeometry(0.032, 0.18, 5), flameMat, [Math.cos(a) * 0.09, 0.14, Math.sin(a) * 0.09], [Math.sin(a) * 0.25, 0, Math.cos(a) * 0.25]);
    }
  }
  {
    const sg = styleGroup("crystal");
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      put(sg, new THREE.OctahedronGeometry(0.034, 0), prongMat, [Math.cos(a) * 0.17, 0.04 + (i % 2) * 0.07, Math.sin(a) * 0.17], [a, a, 0], [0.6, 1.5, 0.6]);
    }
  }
  {
    const sg = styleGroup("frost");
    const iceMat = M(0xcfeeff, { emissive: 0x6fb8e8, emissiveIntensity: 1.0, roughness: 0.25, metalness: 0.1, flatShading: true });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      put(sg, new THREE.ConeGeometry(0.026, 0.2, 4), iceMat, [Math.cos(a) * 0.13, 0.06, Math.sin(a) * 0.13]);
    }
    put(sg, new THREE.OctahedronGeometry(0.03, 0), iceMat, [0, -0.16, 0], [0, 0, 0], [0.7, 1.4, 0.7]);
  }
  {
    const sg = styleGroup("star");
    const starMat = M(0xffe8a0, { emissive: 0xffd070, emissiveIntensity: 1.5, roughness: 0.3, flatShading: true });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      put(sg, new THREE.TetrahedronGeometry(0.042, 0), starMat, [Math.cos(a) * 0.2, 0.02 * (i - 1.5), Math.sin(a) * 0.2], [a, a * 1.2, 0]);
    }
    put(sg, new THREE.TorusGeometry(0.21, 0.008, 4, 20), starMat, [0, 0, 0], [Math.PI / 2, 0, 0]);
  }
  {
    const sg = styleGroup("dawn");
    const rayMat = M(0xfff0b8, { emissive: 0xffd980, emissiveIntensity: 1.5, roughness: 0.35 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      put(sg, new THREE.ConeGeometry(0.022, 0.15, 4), rayMat, [Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0], [0, 0, a - Math.PI / 2]);
    }
    put(sg, new THREE.TorusGeometry(0.16, 0.014, 4, 20), rayMat, [0, 0, 0]);
  }

  const anim = { t: 0, phase: 0, speed: 0, castT: 0, hurtT: 0, dodgeT: 0 };
  let orbColor = new THREE.Color(0xff8a4c);
  let rank = 1;
  let weaponEmissive = 2.2;
  let weaponScale = 1;
  let gearState = {};
  let currentLook = look;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const RARITY_RANK = { common: 0, uncommon: 1, rare: 2, epic: 3, mythical: 4, legendary: 5 };

  // Base colours from the chosen robe, trim, skin and hair.
  function paintBase(baseLook) {
    const c = lookColors(baseLook);
    robeMat.color.setHex(c.robe.color);
    robeDark.color.setHex(new THREE.Color(c.robe.color).multiplyScalar(0.62).getHex());
    skirtMat.color.copy(robeDark.color);
    cape.material.color.setHex(c.robe.color);
    capeLining.material.color.setHex(0x1b1712);
    capeTrimMat.color.setHex(c.trim.color);
    trimMat.color.setHex(c.trim.color);
    trimMat.emissive.setHex(c.trim.color);
    trimMat.emissiveIntensity = 0.12;
    sashMat.color.setHex(c.trim.color);
    bootMat.color.setHex(0x3a2b1e);
    bootCuffMat.color.setHex(0x6a4a2c);
    bootCuffs.forEach((cu) => { cu.visible = false; });
    cape.scale.set(1.16, 1.04, 1);
    const sheen = new THREE.Color(c.trim.color).lerp(new THREE.Color(0xffffff), 0.4);
    robeMat.sheenColor.copy(sheen);
    cape.material.sheenColor.copy(sheen);
  }

  // Apply the whole wardrobe: each equipped item shows its meshes and palette.
  function applyGearVisuals() {
    paintBase(currentLook);
    const g = gearState || {};
    const itemOf = (slot) => (g[slot] ? ITEMS[g[slot]] : null);
    const rankOf = (it) => (it && it.rarity != null ? RARITY_RANK[it.rarity] || 0 : 0);
    const tierOf = (it) => (it && it.tier) || 0;
    const lookOf = (slot) => { const it = itemOf(slot); return it && it.look ? it.look : null; };
    const darken = (hex, k) => new THREE.Color(hex).multiplyScalar(k).getHex();

    // Chest: robe cloth, trim, collar and chest plates.
    {
      const lk = lookOf("chest");
      if (lk) {
        const it = itemOf("chest");
        const r = rankOf(it);
        const t = tierOf(it);
        robeMat.color.setHex(lk.cloth);
        robeDark.color.setHex(darken(lk.cloth, 0.56));
        trimMat.color.setHex(lk.accent);
        trimMat.emissive.setHex(lk.accent);
        trimMat.emissiveIntensity = 0.12 + r * 0.03 + t * 0.025;
        robeMat.sheenColor.setHex(lk.accent);
        chestPlateMat.color.setHex(lk.metal);
        chestAccentMat.color.setHex(lk.accent);
        chestAccentMat.emissive.setHex(lk.accent);
        chestAccentMat.emissiveIntensity = 0.35 + r * 0.12 + t * 0.08;
        chestCollar.visible = true;
        chestPlates.forEach((p) => { p.visible = true; p.scale.setScalar(0.92 + r * 0.05 + t * 0.02); });
        chestGem.visible = true;
        chestGem.scale.set(0.85 + r * 0.06 + t * 0.03, 1.15 + r * 0.08 + t * 0.04, 0.45);
      } else {
        chestCollar.visible = false;
        chestPlates.forEach((p) => { p.visible = false; });
        chestGem.visible = false;
      }
    }

    // Back: cloak colour, lining, trim and length.
    {
      const lk = lookOf("back");
      if (lk) {
        const it = itemOf("back");
        const r = rankOf(it);
        const t = tierOf(it);
        cape.material.color.setHex(lk.cloth);
        cape.material.sheenColor.setHex(lk.accent);
        capeLining.material.color.setHex(lk.metal);
        capeTrimMat.color.setHex(lk.accent);
        cape.scale.set(1.16 + r * 0.035 + t * 0.012, 1.04 + r * 0.022 + t * 0.008, 1);
      }
    }

    // Shoulder: pauldrons on both arms.
    {
      const lk = lookOf("shoulder");
      shoulderExtras.forEach((sg) => { sg.visible = !!lk; });
      if (lk) {
        const it = itemOf("shoulder");
        const r = rankOf(it);
        const t = tierOf(it);
        shoulderMat.color.setHex(lk.metal);
        shoulderTrimMat.color.setHex(lk.accent);
        shoulderExtras.forEach((sg) => sg.scale.setScalar(0.94 + r * 0.045 + t * 0.02));
      }
    }

    // Hands: gloves over both hands.
    {
      const lk = lookOf("hands");
      handExtras.forEach((hg) => { hg.visible = !!lk; });
      if (lk) {
        const it = itemOf("hands");
        const r = rankOf(it);
        const t = tierOf(it);
        gloveMat.color.setHex(darken(lk.cloth, 0.86));
        gloveTrimMat.color.setHex(lk.accent);
        handExtras.forEach((hg) => hg.scale.setScalar(0.95 + r * 0.02 + t * 0.01));
      }
    }

    // Wrist: bracers on both forearms.
    {
      const lk = lookOf("wrist");
      wristExtras.forEach((wg) => { wg.visible = !!lk; });
      if (lk) {
        const it = itemOf("wrist");
        const r = rankOf(it);
        const t = tierOf(it);
        bracerMat.color.setHex(lk.metal);
        bracerMat.roughness = Math.max(0.18, 0.5 - r * 0.04 - t * 0.02);
        bracerTrimMat.color.setHex(lk.accent);
      }
    }

    // Finger: a ring on each hand with a small gem.
    {
      const lk = lookOf("finger");
      fingerExtras.forEach((fg) => { fg.visible = !!lk; });
      if (lk) {
        const it = itemOf("finger");
        const r = rankOf(it);
        const t = tierOf(it);
        ringMat.color.setHex(lk.metal);
        ringGemMat.color.setHex(lk.gem);
        ringGemMat.emissive.setHex(lk.gem);
        ringGemMat.emissiveIntensity = 0.7 + r * 0.25 + t * 0.12;
      }
    }

    // Neck: amulet chain and glowing pendant.
    {
      const lk = lookOf("neck");
      neckGroup.visible = !!lk;
      if (lk) {
        const it = itemOf("neck");
        const r = rankOf(it);
        const t = tierOf(it);
        neckMat.color.setHex(lk.gem);
        neckMat.emissive.setHex(lk.gem);
        neckMat.emissiveIntensity = 0.9 + r * 0.25 + t * 0.15;
        neckTrimMat.color.setHex(lk.accent);
        neckGlow.material.color.setHex(lk.gem);
      }
    }

    // Trinket: a glowing charm at the left hip.
    {
      const lk = lookOf("trinket");
      trinketGroup.visible = !!lk;
      if (lk) {
        const it = itemOf("trinket");
        const r = rankOf(it);
        const t = tierOf(it);
        trinketMat.color.setHex(lk.gem);
        trinketMat.emissive.setHex(lk.gem);
        trinketMat.emissiveIntensity = 0.8 + r * 0.25 + t * 0.15;
        trinketTrimMat.color.setHex(lk.metal);
        trinketGlow.material.color.setHex(lk.gem);
        trinketGroup.scale.setScalar(0.94 + r * 0.055 + t * 0.02);
      }
    }

    // Waist: girdle, buckle and side tassets; sash matches the accent.
    {
      const lk = lookOf("waist");
      waistGroup.visible = !!lk;
      if (lk) {
        const it = itemOf("waist");
        const r = rankOf(it);
        const t = tierOf(it);
        waistMat.color.setHex(lk.cloth);
        waistTrimMat.color.setHex(lk.accent);
        waistMat.roughness = Math.max(0.2, 0.72 - r * 0.07 - t * 0.02);
        sashMat.color.setHex(lk.accent);
      }
    }

    // Legs: overskirt colour, hem band and front panels.
    {
      const lk = lookOf("legs");
      legGroup.visible = !!lk;
      if (lk) {
        skirtMat.color.setHex(lk.cloth);
        legMat.color.setHex(darken(lk.cloth, 0.78));
        legTrimMat.color.setHex(lk.accent);
      }
    }

    // Feet: boots and cuffs.
    {
      const lk = lookOf("feet");
      if (lk) {
        const it = itemOf("feet");
        const r = rankOf(it);
        const t = tierOf(it);
        bootMat.color.setHex(lk.cloth);
        bootMat.roughness = Math.max(0.25, 0.9 - r * 0.08 - t * 0.02);
        bootCuffMat.color.setHex(lk.accent);
        bootCuffs.forEach((cu) => { cu.visible = true; cu.scale.setScalar(0.95 + r * 0.03 + t * 0.015); });
      }
    }

    // Main hand weapon.
    applyWeaponVisual(g.weapon);

    // Held in Offhand: shape and glow depend on rarity.
    {
      const lk = lookOf("offhand");
      offhand.visible = !!lk;
      if (lk) {
        const it = itemOf("offhand");
        const r = rankOf(it);
        const t = tierOf(it);
        ohMetalMat.color.setHex(lk.metal);
        ohClothMat.color.setHex(lk.cloth);
        ohAccentMat.color.setHex(lk.accent);
        ohAccentMat.emissive.setHex(lk.accent);
        ohAccentMat.emissiveIntensity = 0.25 + r * 0.12 + t * 0.08;
        ohGemMat.color.setHex(lk.gem);
        ohGemMat.emissive.setHex(lk.gem);
        ohGemMat.emissiveIntensity = 0.9 + r * 0.3 + t * 0.15;
        offhandGlow.material.color.setHex(lk.gem);
        const order = ["buckler", "tome", "orb", "tome", "buckler", "lantern"];
        const shape = order[r] || "buckler";
        for (const k in ohParts) ohParts[k].visible = k === shape;
        offhand.scale.setScalar(0.9 + r * 0.045 + t * 0.02);
      } else {
        for (const k in ohParts) ohParts[k].visible = false;
      }
    }
    syncFacets();
  }

  function setGear(next) {
    const out = {};
    for (const slot of ["weapon", "back", "chest", "feet", "finger", "hands", "offhand", "legs", "neck", "shoulder", "trinket", "waist", "wrist"]) {
      out[slot] = next && next[slot] && ITEMS[next[slot]] && ITEMS[next[slot]].slot === slot ? next[slot] : null;
    }
    gearState = out;
    applyGearVisuals();
  }

  function applyLook(next) {
    const c = lookColors(next);
    if (next.style !== look.style) buildHair(next.style, hairMat, robeMat, head, hairGroup, cap);
    look.style = next.style;
    currentLook = next;
    paintBase(next);
    skinMat.color.setHex(c.skin.color);
    hairMat.color.setHex(c.hair.color);
    applyGearVisuals();
  }

  function setElement(color) {
    orbColor = new THREE.Color(color);
    orb.material.color.copy(orbColor);
    orb.material.emissive.copy(orbColor);
    orbGlow.material.color.copy(orbColor);
    rankRing.material.color.copy(orbColor);
    shardMat.color.copy(orbColor);
    shardMat.emissive.copy(orbColor);
    sigilMat.color.copy(orbColor);
    sigilMat.emissive.copy(orbColor);
    sigilGlow.material.color.copy(orbColor);
    core.material.color.copy(orbColor).lerp(new THREE.Color(0xffffff), 0.6);
    tipMat.color.copy(orbColor).lerp(new THREE.Color(0xffffff), 0.45);
    syncFacets();
  }

  // A worn weapon changes shaft, prongs, glow and one of six head styles.
  const WEAPON_LOOK = {
    oakStave: { shaft: 0x6a4a2c, rough: 0.95, prong: 0x9a7a46, metal: 0.32, scale: 0.96, glow: 2.0, style: "wood" },
    emberRod: { shaft: 0x2a211c, rough: 0.84, prong: 0x5a4636, metal: 0.5, scale: 1.08, glow: 3.0, style: "ember" },
    crystalStave: { shaft: 0xc8d4de, rough: 0.55, prong: 0xe6c98f, metal: 0.62, scale: 1.15, glow: 2.8, style: "crystal" },
  };
  const DEFAULT_WEAPON = { shaft: 0x3a2b1e, rough: 0.96, prong: 0x8a6a3c, metal: 0.42, scale: 1, glow: 2.2, style: null };
  function applyWeaponVisual(id) {
    const it = id ? ITEMS[id] : null;
    const w = (it && it.look && it.slot === "weapon" ? it.look : null) || WEAPON_LOOK[id] || DEFAULT_WEAPON;
    shaftMat.color.setHex(w.shaft ?? 0x3a2b1e);
    shaftMat.roughness = w.rough ?? 0.96;
    prongMat.color.setHex(w.prong ?? 0x8a6a3c);
    prongMat.metalness = w.metal ?? 0.42;
    const tier = (it && it.tier) || 0;
    weaponEmissive = (w.glow ?? 2.2) + tier * 0.3;
    weaponScale = (w.scale ?? 1) * (1 + tier * 0.02);
    for (const k in weaponStyles) {
      weaponStyles[k].visible = k === w.style;
      weaponStyles[k].scale.setScalar(1 + tier * 0.03);
    }
    setRankGlow(rank);
    syncFacets();
  }
  function setWeapon(id) {
    applyWeaponVisual(id);
  }

  // Rank 2 and 3 grow the gem, brighten its halo and add a ring of light.
  function setRankGlow(next) {
    rank = Math.max(1, Math.min(3, Math.round(Number(next) || 1)));
    orb.scale.setScalar((0.92 + (rank - 1) * 0.11) * weaponScale);
    rankRing.visible = rank > 1;
    rankRing.scale.setScalar(1 + (rank - 2) * 0.2);
    orbGlow.material.opacity = 0.45 + (rank - 1) * 0.07;
  }

  function cast(kind) {
    anim.castT = 0.42;
    anim.castKind = kind || "bolt";
  }
  function hurt() { anim.hurtT = 0.34; }

  function update(dt) {
    anim.t += dt;
    const t = anim.t;
    const moving = anim.speed > 0.2;
    anim.phase += dt * (1.4 + anim.speed * 1.15);
    const swing = Math.sin(anim.phase);
    const run = Math.min(1, anim.speed / 7);

    if (anim.castT > 0) anim.castT -= dt;
    if (anim.hurtT > 0) anim.hurtT -= dt;

    const breathe = Math.sin(t * 1.9) * 0.012;
    const bob = moving ? Math.abs(Math.sin(anim.phase)) * (0.035 + run * 0.03) : breathe;
    body.position.y = bob;
    body.rotation.z = moving ? Math.sin(anim.phase) * 0.035 * (0.4 + run) : Math.sin(t * 0.9) * 0.01;
    body.rotation.x = anim.hurtT > 0 ? -0.18 * (anim.hurtT / 0.34) : 0;

    // arms
    const castEnv = anim.castT > 0 ? Math.sin((1 - anim.castT / 0.42) * Math.PI) : 0;
    const swingAmt = moving ? 0.55 * (0.4 + run) : 0.03;
    armL.shoulder.rotation.x = swing * swingAmt;
    armR.shoulder.rotation.x = -swing * swingAmt * 0.55;
    armL.shoulder.rotation.z = 0.12 + (moving ? 0 : Math.sin(t * 1.7) * 0.02);
    armR.shoulder.rotation.z = -0.12;
    armL.elbow.rotation.x = -0.22 - Math.abs(swing) * 0.28 * (moving ? 1 : 0);
    armR.elbow.rotation.x = -0.3;
    armL.shoulder.rotation.x -= castEnv * 1.65;
    armL.shoulder.rotation.z += castEnv * 0.5;
    armL.elbow.rotation.x -= castEnv * 0.5;
    armR.shoulder.rotation.x -= castEnv * 0.55;
    armR.elbow.rotation.x -= castEnv * 0.35;
    staff.rotation.x = 0.12 + castEnv * 0.75;
    staff.rotation.z = 0.16 - castEnv * 0.12;

    cape.rotation.x = 0.08 + Math.sin(t * 1.4) * 0.03 + run * 0.16 + castEnv * 0.1;
    cape.rotation.z = moving ? Math.sin(anim.phase * 0.5) * 0.04 : Math.sin(t * 0.7) * 0.015;

    head.rotation.y = Math.sin(t * 0.5) * 0.06;
    head.rotation.x = Math.sin(t * 1.2) * 0.02 - castEnv * 0.08;

    orb.position.y = 1.42 + Math.sin(t * 2.2) * 0.012 * (reduce ? 0 : 1);
    core.position.y = orb.position.y;
    shardGroup.position.y = orb.position.y;
    orbGlow.scale.setScalar((0.24 + castEnv * 0.18) * (1 + Math.sin(t * 3.1) * 0.06) * (0.9 + (rank - 1) * 0.1) * weaponScale);
    orb.material.emissiveIntensity = weaponEmissive + Math.sin(t * 3) * 0.4 + castEnv * 2 + (rank - 1) * 0.55;
    core.material.opacity = 0.8 + Math.sin(t * 4.1) * 0.15;
    core.scale.setScalar((1 + Math.sin(t * 3.4) * 0.09) * (0.95 + castEnv * 0.35));
    if (rankRing.visible) rankRing.rotation.z += dt * 0.5;
    staffRing.rotation.z += dt * 0.6;
    ring2.rotation.y += dt * 0.4;
    // crystal turns slowly, shards circle it, the chest sigil answers the cast
    orb.rotation.y += dt * 0.38;
    orb.rotation.x += dt * 0.12;
    if (!reduce) {
      shardGroup.rotation.y += dt * 0.9;
      shardGroup.rotation.x = Math.sin(t * 0.8) * 0.12;
      for (let i = 0; i < shards.length; i++) {
        const sh = shards[i];
        sh.position.y = Math.sin(t * 1.7 + i * 2.1) * 0.04;
        sh.rotation.z += dt * 1.4;
      }
    }
    sigilMat.emissiveIntensity = 1.3 + Math.sin(t * 2.6) * 0.3 + castEnv * 1.2;
    sigilGlow.material.opacity = 0.3 + Math.sin(t * 2.6) * 0.06 + castEnv * 0.25;
    tipMat.opacity = 0.7 + Math.sin(t * 3.6) * 0.2 + castEnv * 0.3;

    for (let i = 0; i < boots.length; i++) {
      const s = i === 0 ? 1 : -1;
      boots[i].position.z = 0.31 + (moving ? Math.sin(anim.phase + (s > 0 ? 0 : Math.PI)) * 0.13 : 0);
      boots[i].position.y = 0.05 + (moving ? Math.max(0, Math.sin(anim.phase + (s > 0 ? 0 : Math.PI))) * 0.07 : 0);
    }
  }

  return {
    group, head, hand: armR.hand, staff, orbMat: orb.material,
    anim, applyLook, setElement, setRankGlow, setWeapon, setGear, cast, hurt, update,
    radius: 0.45, height: 1.8,
  };
}

/* ============================ ELDER MAREN ============================ */

export function createElder() {
  const group = new THREE.Group();
  const robe = M(0x4d5a3a, { roughness: 1 });
  const robeDark = M(0x35402a, { roughness: 1 });
  const shawl = M(0x8f7c54, { roughness: 1 });
  const shawlDark = M(0x6a5a3c, { roughness: 1 });
  const skin = M(0xd8b28e, { roughness: 1 });
  const skinShade = M(0xc49a78, { roughness: 1 });
  const hair = M(0xd8d4c6, { roughness: 1 });
  const hairDark = M(0xb8b4a6, { roughness: 1 });
  const wood = M(0x4a3524, { roughness: 1 });
  const woodLight = M(0x6a4a2c, { roughness: 0.9 });
  const leather = M(0x5a3f2a, { roughness: 0.95 });
  const metal = M(0xc9a86a, { roughness: 0.4, metalness: 0.45 });
  const leaf = M(0x5a8a44, { roughness: 0.8, side: THREE.DoubleSide });
  const lip = M(0x9a5a4a, { roughness: 0.8 });
  const eyeWhite = M(0xf0ece0, { roughness: 0.4 });
  const iris = M(0x4a6a4a, { roughness: 0.3 });
  const pupil = basic(0x1a1410);
  const flameMat = new THREE.MeshStandardMaterial({ color: 0xffe0a0, emissive: 0xffb060, emissiveIntensity: 2.6, roughness: 0.3 });

  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.52, 20), basic(0x04120c, { transparent: true, opacity: 0.26, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.02; group.add(blob);

  const body = new THREE.Group();
  group.add(body);

  // boots under the hem
  for (const s of [-1, 1]) {
    put(body, new THREE.SphereGeometry(0.1, 10, 8), leather, [s * 0.15, 0.06, 0.22], [0, 0, 0], [0.9, 0.65, 1.45]);
    put(body, new THREE.CylinderGeometry(0.085, 0.095, 0.16, 10), leather, [s * 0.15, 0.14, 0.12]);
  }

  // layered robe and skirt
  put(body, new THREE.CylinderGeometry(0.25, 0.46, 1.0, 20, 1), robe, [0, 0.56, 0]);
  put(body, new THREE.CylinderGeometry(0.32, 0.52, 0.5, 18, 1, true), robeDark, [0, 0.36, 0]);
  put(body, new THREE.CylinderGeometry(0.515, 0.52, 0.028, 20, 1, true), shawlDark, [0, 0.13, 0]);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.3;
    const fold = put(body, new THREE.CapsuleGeometry(0.025, 0.42, 3, 6), robeDark,
      [Math.cos(a) * 0.42, 0.38, Math.sin(a) * 0.42], [0, Math.PI / 2 - a, 0]);
    fold.scale.set(0.8, 1, 0.55);
  }
  // front apron with a stitched border
  put(body, new THREE.BoxGeometry(0.3, 0.62, 0.025), shawlDark, [0, 0.48, 0.4], [0.08, 0, 0]);
  put(body, new THREE.BoxGeometry(0.035, 0.58, 0.015), metal, [0, 0.48, 0.415], [0.08, 0, 0]);
  for (const s of [-1, 1]) put(body, new THREE.BoxGeometry(0.035, 0.58, 0.015), metal, [s * 0.13, 0.48, 0.405], [0.08, 0, 0]);

  // torso and shawl
  put(body, new THREE.SphereGeometry(0.3, 16, 12), robe, [0, 1.08, 0], [0, 0, 0], [1.02, 0.95, 0.88]);
  put(body, new THREE.CylinderGeometry(0.27, 0.31, 0.16, 14), robeDark, [0, 0.95, 0]);
  put(body, new THREE.TorusGeometry(0.3, 0.035, 6, 18), shawl, [0, 1.24, 0], [Math.PI / 2, 0, 0]);
  put(body, new THREE.SphereGeometry(0.3, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), shawl, [0, 1.28, -0.02], [0.08, 0, 0], [1.22, 0.62, 1.08]);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.2;
    put(body, new THREE.ConeGeometry(0.03, 0.16, 4), shawlDark, [Math.cos(a) * 0.34, 1.14, Math.sin(a) * 0.3], [Math.PI, 0, 0]);
  }
  const brooch = put(body, new THREE.OctahedronGeometry(0.055, 0), metal, [0, 1.2, 0.31], [0, 0, 0], [0.9, 1.15, 0.45]);
  brooch.castShadow = false;

  // satchel and strap
  put(body, new THREE.BoxGeometry(0.22, 0.24, 0.13), leather, [0.3, 0.62, -0.08], [0, 0.25, 0.08]);
  put(body, new THREE.BoxGeometry(0.23, 0.06, 0.14), shawlDark, [0.3, 0.74, -0.08], [0, 0.25, 0.08]);
  put(body, new THREE.CylinderGeometry(0.018, 0.018, 0.62, 6), leather, [0.18, 1.02, 0.2], [0.25, 0, -0.55]);
  for (let i = 0; i < 3; i++) put(body, new THREE.ConeGeometry(0.022, 0.2, 4), leaf, [0.36 + i * 0.025, 0.8, -0.16], [0.2, 0, -0.2 + i * 0.2]);

  // arms
  function arm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.29, 1.2, 0);
    body.add(shoulder);
    put(shoulder, new THREE.SphereGeometry(0.115, 12, 9), robe, [0, 0, 0], [0, 0, 0], [1.05, 0.95, 1]);
    put(shoulder, new THREE.CylinderGeometry(0.085, 0.105, 0.34, 10), robe, [0, -0.17, 0]);
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.34, 0);
    shoulder.add(elbow);
    put(elbow, new THREE.CylinderGeometry(0.075, 0.095, 0.3, 10), robe, [0, -0.15, 0]);
    put(elbow, new THREE.CylinderGeometry(0.115, 0.08, 0.14, 10, 1, true), robeDark, [0, -0.27, 0]);
    put(elbow, new THREE.TorusGeometry(0.085, 0.016, 5, 12), shawl, [0, -0.31, 0], [Math.PI / 2, 0, 0]);
    const hand = new THREE.Group();
    hand.position.set(0, -0.36, 0);
    elbow.add(hand);
    put(hand, new THREE.SphereGeometry(0.07, 10, 8), skin, [0, 0, 0], [0, 0, 0], [0.9, 1, 0.85]);
    for (let f = 0; f < 4; f++) put(hand, new THREE.CapsuleGeometry(0.015, 0.045, 3, 6), skin, [-0.04 + f * 0.027, -0.07, 0.012], [0.2, 0, (f - 1.5) * 0.08]);
    put(hand, new THREE.CapsuleGeometry(0.017, 0.04, 3, 6), skin, [side * 0.06, -0.02, 0.03], [0.2, 0, side * 0.7]);
    return { shoulder, elbow, hand };
  }
  const armL = arm(1);
  const armR = arm(-1);

  // head
  put(body, new THREE.CylinderGeometry(0.085, 0.105, 0.18, 12), skinShade, [0, 1.43, 0.02]);
  const head = new THREE.Group();
  head.position.set(0, 1.62, 0.05);
  head.rotation.x = 0.06;
  body.add(head);
  put(head, new THREE.SphereGeometry(0.22, 18, 14), skin, [0, 0, 0], [0, 0, 0], [0.95, 1.06, 0.92]);
  put(head, new THREE.SphereGeometry(0.14, 12, 9), skin, [0, -0.12, 0.08], [0, 0, 0], [0.95, 0.7, 0.85]);
  put(head, new THREE.SphereGeometry(0.05, 8, 6), skin, [0, -0.03, 0.22], [0, 0, 0], [0.85, 0.8, 1]);
  put(head, new THREE.CapsuleGeometry(0.02, 0.06, 3, 6), skin, [0, 0.03, 0.215], [0.15, 0, 0]);
  put(head, new THREE.SphereGeometry(0.045, 8, 6), lip, [0, -0.105, 0.2], [0, 0, 0], [1, 0.3, 0.5]);
  put(head, new THREE.SphereGeometry(0.05, 8, 6), lip, [0, -0.13, 0.195], [0, 0, 0], [0.95, 0.32, 0.5]);
  for (const s of [-1, 1]) {
    put(head, new THREE.SphereGeometry(0.05, 8, 6), skinShade, [s * 0.13, -0.02, 0.17], [0, 0, 0], [0.7, 0.55, 0.5]);
    put(head, new THREE.SphereGeometry(0.045, 8, 6), skin, [s * 0.215, 0, 0], [0, 0, 0], [0.45, 1, 0.75]);
    put(head, new THREE.SphereGeometry(0.028, 6, 5), skinShade, [s * 0.225, 0, 0.012], [0, 0, 0], [0.35, 0.7, 0.45]);
    put(head, new THREE.SphereGeometry(0.042, 10, 8), eyeWhite, [s * 0.075, 0.02, 0.19], [0, 0, 0], [1, 0.85, 0.55]);
    put(head, new THREE.SphereGeometry(0.022, 8, 6), iris, [s * 0.075, 0.02, 0.225], [0, 0, 0], [1, 1, 0.45]);
    put(head, new THREE.SphereGeometry(0.011, 6, 5), pupil, [s * 0.075, 0.02, 0.24], [0, 0, 0], [1, 1, 0.4]);
    put(head, new THREE.SphereGeometry(0.006, 5, 4), basic(0xffffff), [s * 0.08, 0.03, 0.247]);
    put(head, new THREE.SphereGeometry(0.048, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), skinShade, [s * 0.075, 0.04, 0.185], [0.25, 0, 0], [1, 0.5, 0.6]);
    put(head, new THREE.BoxGeometry(0.075, 0.014, 0.018), hair, [s * 0.075, 0.085, 0.185], [0, 0, s * 0.12]);
    put(head, new THREE.TorusGeometry(0.035, 0.005, 4, 8, Math.PI * 0.7), skinShade, [s * 0.11, -0.075, 0.175], [0, 0, s * 0.5]);
  }
  // silver hair, bun and loose strands
  put(head, new THREE.SphereGeometry(0.235, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hair, [0, 0.02, -0.015], [0, 0, 0], [1.02, 1, 1.02]);
  put(head, new THREE.SphereGeometry(0.11, 12, 9), hair, [0, 0.2, -0.13], [0, 0, 0], [1, 0.95, 1]);
  put(head, new THREE.TorusGeometry(0.065, 0.012, 5, 12), metal, [0, 0.25, -0.13], [0.4, 0, 0]);
  for (const s of [-1, 1]) {
    put(head, new THREE.ConeGeometry(0.045, 0.3, 6), hair, [s * 0.17, -0.13, -0.04], [0, 0, s * 0.18]);
    put(head, new THREE.ConeGeometry(0.025, 0.2, 5), hairDark, [s * 0.2, -0.02, 0.06], [0, 0, s * 0.25]);
  }
  put(head, new THREE.ConeGeometry(0.05, 0.26, 6), hair, [0.04, -0.16, -0.16], [0.2, 0, 0.1]);

  // staff with a hanging lantern
  const staff = new THREE.Group();
  staff.position.set(0, -0.02, 0.04);
  staff.rotation.set(0.08, 0, 0.1);
  armR.hand.add(staff);
  put(staff, new THREE.CylinderGeometry(0.028, 0.036, 1.9, 10), wood, [0, 0.55, 0]);
  for (const y of [0.1, 0.35, 0.8, 1.15]) put(staff, new THREE.TorusGeometry(0.036, 0.01, 5, 10), woodLight, [0, y, 0], [Math.PI / 2, 0, 0]);
  put(staff, new THREE.CylinderGeometry(0.04, 0.04, 0.1, 8), metal, [0, 1.48, 0]);
  put(staff, new THREE.TorusGeometry(0.1, 0.018, 6, 14, Math.PI * 1.25), woodLight, [0.08, 1.48, 0], [0, 0, -0.3]);
  const lantern = new THREE.Group();
  lantern.position.set(0.18, 1.34, 0);
  staff.add(lantern);
  put(lantern, new THREE.CylinderGeometry(0.008, 0.008, 0.16, 5), metal, [0, 0.15, 0]);
  put(lantern, new THREE.CylinderGeometry(0.09, 0.11, 0.05, 8), metal, [0, 0.05, 0]);
  put(lantern, new THREE.CylinderGeometry(0.085, 0.1, 0.05, 8), metal, [0, -0.2, 0]);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    put(lantern, new THREE.CylinderGeometry(0.008, 0.008, 0.22, 5), metal, [Math.cos(a) * 0.085, -0.075, Math.sin(a) * 0.085]);
  }
  const glass = put(lantern, new THREE.CylinderGeometry(0.075, 0.085, 0.2, 10, 1, true), new THREE.MeshStandardMaterial({ color: 0xffe8b8, transparent: true, opacity: 0.28, roughness: 0.15, side: THREE.DoubleSide }), [0, -0.075, 0]);
  glass.castShadow = false;
  const flame = put(lantern, new THREE.SphereGeometry(0.05, 10, 8), flameMat, [0, -0.08, 0], [0, 0, 0], [0.8, 1.25, 0.8]);
  flame.castShadow = false;
  const lg = glowSprite(0xffc27a, 0.95, lantern);
  lg.position.set(0, -0.07, 0);
  put(lantern, new THREE.ConeGeometry(0.11, 0.08, 8), metal, [0, 0.11, 0]);

  let t = 0;
  function update(dt) {
    t += dt;
    body.position.y = Math.sin(t * 1.1) * 0.008;
    body.rotation.z = Math.sin(t * 0.6) * 0.012;
    head.rotation.y = Math.sin(t * 0.33) * 0.18;
    head.rotation.x = 0.06 + Math.sin(t * 0.8) * 0.02;
    head.position.y = 1.62 + Math.sin(t * 1.1) * 0.008;
    armL.shoulder.rotation.x = Math.sin(t * 0.7) * 0.04;
    armL.elbow.rotation.x = -0.18 + Math.sin(t * 0.8) * 0.03;
    armR.shoulder.rotation.x = -0.08 + Math.sin(t * 0.7 + 1) * 0.03;
    armR.elbow.rotation.x = -0.22;
    staff.rotation.z = 0.1 + Math.sin(t * 0.6) * 0.015;
    lantern.rotation.z = Math.sin(t * 1.2) * 0.08;
    lantern.rotation.x = Math.sin(t * 0.9 + 0.5) * 0.05;
    flame.scale.setScalar(1 + Math.sin(t * 5.3) * 0.12);
    lg.scale.setScalar(0.95 + Math.sin(t * 3.2) * 0.06);
    flameMat.emissiveIntensity = 2.4 + Math.sin(t * 4.1) * 0.5;
  }
  return { group, update, radius: 0.5, height: 1.7 };
}

/* ============================ TERRAGORN ============================ */

export function createTerragorn() {
  const root = new THREE.Group();
  const rock = new THREE.MeshStandardMaterial({ color: 0x7c7462, roughness: 1, flatShading: true });
  const rockDark = new THREE.MeshStandardMaterial({ color: 0x555448, roughness: 1, flatShading: true });
  const rockLight = new THREE.MeshStandardMaterial({ color: 0x968d74, roughness: 1, flatShading: true });
  const rockWarm = new THREE.MeshStandardMaterial({ color: 0x8a7a62, roughness: 1, flatShading: true });
  const moss = M(0x506b39, { roughness: 1 });
  const mossLight = M(0x718f4c, { roughness: 1 });
  const mossBright = M(0x8fae5a, { roughness: 1 });
  const rootMat = M(0x4a3a2a, { roughness: 1 });
  const leafMat = M(0x5a8a44, { roughness: 0.8, side: THREE.DoubleSide });
  const flowerMat = M(0xffe0a0, { roughness: 0.7, emissive: 0x6a5524, emissiveIntensity: 0.2 });
  const coreMat = new THREE.MeshStandardMaterial({ color: 0x6f9a55, emissive: 0x4f8a48, emissiveIntensity: 1.0, roughness: 0.55, flatShading: true });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x9fffa8 });
  const crackMat = new THREE.MeshBasicMaterial({ color: 0x9fffa8, transparent: true, opacity: 0.55, depthWrite: false });

  // hips: a group so moss and vines do not inherit the boulder's squash
  const hips = new THREE.Group();
  hips.position.set(0, 2.55, 0);
  root.add(hips);
  rawPut(hips, new THREE.IcosahedronGeometry(1.15, 1), rockDark, [0, 0, 0], [0, 0.4, 0], [1.35, 0.9, 1.0]);
  rawPut(hips, new THREE.IcosahedronGeometry(0.6, 1), rockWarm, [0.3, 0.5, 0.4], [0, 0, 0], [1.4, 0.5, 1.2]);
  put(hips, new THREE.SphereGeometry(0.55, 12, 8), moss, [0.2, 0.55, 0.35], [0, 0, 0], [1.5, 0.35, 1.2]);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    put(hips, new THREE.TorusGeometry(1.15, 0.06, 5, 14, Math.PI * 0.7), rootMat, [0, 0.1 + i * 0.18, 0], [0.2, a, 1.2]);
  }

  // legs
  function leg(side) {
    const hip = new THREE.Group(); hip.position.set(side * 0.85, 2.3, 0); root.add(hip);
    rawPut(hip, new THREE.IcosahedronGeometry(0.55, 1), rock, [0, -0.55, 0], [0, 0, side * 0.05], [0.85, 1.2, 0.85]);
    put(hip, new THREE.SphereGeometry(0.34, 10, 7), moss, [side * 0.12, -0.35, 0.28], [0, 0, 0], [1.2, 0.4, 0.9]);
    const knee = new THREE.Group(); knee.position.set(0, -1.12, 0); hip.add(knee);
    rawPut(knee, new THREE.IcosahedronGeometry(0.42, 1), rockLight, [0, 0, 0], [0.2, 0, 0], [1, 0.9, 1]);
    rawPut(knee, new THREE.IcosahedronGeometry(0.5, 1), rock, [0, -0.55, 0.02], [0, 0, 0], [0.8, 1.25, 0.8]);
    rawPut(knee, new THREE.IcosahedronGeometry(0.62, 1), rockDark, [0, -1.15, 0.2], [0, 0, 0], [1.1, 0.55, 1.5]);
    put(knee, new THREE.SphereGeometry(0.4, 10, 7), moss, [side * 0.25, -1.05, 0.3], [0, 0, 0], [1, 0.4, 1.2]);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      rawPut(knee, new THREE.ConeGeometry(0.09, 0.75, 5), rootMat, [Math.cos(a) * 0.32, -1.45, 0.42 + Math.sin(a) * 0.28], [Math.cos(a) * 0.9, 0, -Math.sin(a) * 0.9]);
    }
    return { hip, knee };
  }
  const legL = leg(1), legR = leg(-1);

  // torso
  const torso = new THREE.Group(); torso.position.set(0, 2.75, 0); root.add(torso);
  rawPut(torso, new THREE.IcosahedronGeometry(1.45, 1), rock, [0, 0.95, 0], [0.05, 0.5, 0], [1.25, 1.15, 0.95]);
  rawPut(torso, new THREE.IcosahedronGeometry(1.0, 1), rockLight, [0.2, 1.8, -0.1], [0.2, 0, 0], [1.3, 0.7, 1.0]);
  rawPut(torso, new THREE.IcosahedronGeometry(0.7, 1), rockWarm, [-0.75, 1.25, 0.25], [0, 0, 0], [0.9, 1.1, 0.9]);
  put(torso, new THREE.SphereGeometry(0.9, 14, 9), moss, [-0.5, 1.55, 0.6], [0, 0, 0], [1.2, 0.4, 1]);
  put(torso, new THREE.SphereGeometry(0.75, 14, 9), mossLight, [0.6, 0.4, 0.6], [0, 0, 0], [1.3, 0.35, 1]);
  put(torso, new THREE.SphereGeometry(0.55, 12, 8), mossBright, [0.2, 2.15, 0.1], [0, 0, 0], [1.4, 0.35, 1.1]);
  // chest hollow and core
  put(torso, new THREE.TorusGeometry(0.56, 0.17, 6, 14), rockDark, [0, 1.0, 0.92]);
  const hollow = put(torso, new THREE.CircleGeometry(0.66, 16), M(0x1c2118, { roughness: 1 }), [0, 1.0, 0.89]);
  hollow.castShadow = false;
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.31, 1), coreMat);
  core.position.set(0, 1.0, 0.98); torso.add(core);
  const coreHeart = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 1), new THREE.MeshBasicMaterial({ color: 0xd8ffc0 }));
  coreHeart.position.set(0, 1.0, 1.1); torso.add(coreHeart);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.4;
    rawPut(torso, new THREE.IcosahedronGeometry(0.24, 1), i % 2 ? rockDark : rockLight, [Math.cos(a) * 0.58, 1.0 + Math.sin(a) * 0.46, 0.86], [0, 0, 0], [0.85, 1.8, 0.55]);
  }
  const coreGlow = glowSprite(0x8ff0a0, 1.05, torso);
  coreGlow.material.opacity = 0.55; coreGlow.position.set(0, 1.0, 1.05);
  // glowing cracks and vines
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.6;
    const crack = rawPut(torso, new THREE.BoxGeometry(0.05, 0.5 + (i % 2) * 0.2, 0.03), crackMat, [Math.cos(a) * 0.72, 0.8 + (i % 2) * 0.35, 0.72], [0.2, a, 0.35 + i * 0.2]);
    crack.castShadow = false;
  }
  for (let i = 0; i < 3; i++) {
    const v = put(torso, new THREE.TorusGeometry(1.0 + i * 0.12, 0.055, 5, 18, Math.PI * 0.7), moss, [0, 0.7 + i * 0.45, 0.2], [0.2, 0.3 * i, 1.9 + i * 0.3]);
    v.scale.set(1, 0.45, 1);
  }

  // head
  const head = new THREE.Group(); head.position.set(0, 2.35, 0.12); torso.add(head);
  rawPut(head, new THREE.IcosahedronGeometry(0.72, 1), rock, [0, 0, 0], [0, 0.4, 0], [1.0, 0.9, 1.1]);
  rawPut(head, new THREE.IcosahedronGeometry(0.5, 1), rockDark, [0, -0.28, 0.32], [0, 0, 0], [1.0, 0.45, 0.8]);
  rawPut(head, new THREE.IcosahedronGeometry(0.55, 1), rockLight, [0, 0.22, 0.28], [0.2, 0, 0], [1.0, 0.35, 0.7]);
  for (const s of [-1, 1]) {
    put(head, new THREE.SphereGeometry(0.16, 10, 8), M(0x1c2118, { roughness: 1 }), [s * 0.26, 0.03, 0.55], [0, 0, 0], [1.1, 0.8, 0.5]);
    const eye = put(head, new THREE.SphereGeometry(0.085, 10, 8), eyeMat, [s * 0.26, 0.03, 0.62], [0, 0, 0], [1, 0.8, 0.55]);
    eye.castShadow = false;
    // branch antlers
    const a1 = rawPut(head, new THREE.CylinderGeometry(0.09, 0.15, 1.4, 6), rootMat, [s * 0.45, 0.46, 0.0], [0.06, 0, s * 0.98]);
    rawPut(a1, new THREE.CylinderGeometry(0.04, 0.08, 0.82, 5), rootMat, [s * 0.16, 0.7, 0.0], [0, 0, s * 1.18]);
    rawPut(a1, new THREE.CylinderGeometry(0.03, 0.06, 0.6, 5), moss, [-s * 0.14, 0.74, 0.0], [0.1, 0, -s * 0.95]);
    rawPut(a1, new THREE.CylinderGeometry(0.03, 0.055, 0.52, 5), mossLight, [s * 0.22, 0.98, 0.0], [0.05, 0, s * 0.52]);
    for (let k = 0; k < 3; k++) {
      put(a1, new THREE.ConeGeometry(0.09, 0.3, 5), leafMat, [s * (0.28 + k * 0.12), 0.95 + k * 0.12, 0.05], [0.2, k, s * 0.8], [0.7, 1, 0.35]);
    }
  }
  // moss crown and small plants
  put(head, new THREE.SphereGeometry(0.3, 12, 8), moss, [0, 0.55, 0.02], [0, 0, 0], [1.3, 0.5, 1.2]);
  put(head, new THREE.SphereGeometry(0.2, 10, 7), mossLight, [0.3, 0.46, 0.14], [0, 0, 0], [1, 0.55, 1]);
  put(head, new THREE.SphereGeometry(0.17, 10, 7), mossBright, [-0.26, 0.43, -0.06], [0, 0, 0], [1, 0.5, 1]);
  for (let i = 0; i < 3; i++) {
    put(head, new THREE.ConeGeometry(0.07, 0.34, 5), leafMat, [0.1 + i * 0.1, 0.72, 0.05], [0.2, i, 0.3], [0.8, 1, 0.3]);
  }
  put(head, new THREE.SphereGeometry(0.06, 8, 6), flowerMat, [0.28, 0.68, 0.12]);
  // root beard
  const beardRoots = [];
  for (let i = 0; i < 5; i++) {
    const a = -0.5 + i * 0.25;
    const br = new THREE.Group();
    br.position.set(Math.sin(a) * 0.42, -0.42, 0.36);
    head.add(br);
    rawPut(br, new THREE.CylinderGeometry(0.025, 0.05, 0.5 + (i % 2) * 0.2, 5), rootMat, [0, -0.25, 0.02], [0.2, 0, Math.sin(a) * 0.2]);
    put(br, new THREE.ConeGeometry(0.06, 0.22, 5), moss, [0, -0.55 - (i % 2) * 0.1, 0.04], [0, 0, 0], [0.8, 1, 0.5]);
    beardRoots.push(br);
  }

  // arms
  function arm(side) {
    const shoulder = new THREE.Group(); shoulder.position.set(side * 1.55, 1.7, 0); torso.add(shoulder);
    rawPut(shoulder, new THREE.IcosahedronGeometry(0.66, 1), rockLight, [0, 0.05, 0], [0, 0, 0], [1.1, 1, 1.05]);
    put(shoulder, new THREE.SphereGeometry(0.5, 12, 8), moss, [side * 0.2, 0.35, 0.1], [0, 0, 0], [1.2, 0.4, 1.1]);
    rawPut(shoulder, new THREE.IcosahedronGeometry(0.42, 1), rock, [0, -0.7, 0], [0, 0, 0], [0.75, 1.6, 0.75]);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      put(shoulder, new THREE.CylinderGeometry(0.025, 0.012, 1.1 + (i % 2) * 0.7, 5), moss, [Math.cos(a) * 0.32, -1.05, Math.sin(a) * 0.3], [Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12]);
    }
    const elbow = new THREE.Group(); elbow.position.set(0, -1.4, 0); shoulder.add(elbow);
    rawPut(elbow, new THREE.IcosahedronGeometry(0.38, 1), rockDark, [0, 0, 0]);
    rawPut(elbow, new THREE.IcosahedronGeometry(0.44, 1), rock, [0, -0.65, 0], [0, 0, 0], [0.7, 1.5, 0.7]);
    const fist = new THREE.Group(); fist.position.set(0, -1.45, 0.05); elbow.add(fist);
    rawPut(fist, new THREE.IcosahedronGeometry(0.62, 1), rockDark, [0, 0, 0], [0, 0.3, 0], [1.1, 0.95, 1.1]);
    put(fist, new THREE.SphereGeometry(0.34, 10, 7), mossLight, [0, 0.3, 0.3], [0, 0, 0], [1.2, 0.4, 1]);
    for (let i = 0; i < 3; i++) {
      rawPut(elbow, new THREE.IcosahedronGeometry(0.18, 1), rockWarm, [-0.25 + i * 0.25, -1.85, 0.35], [0, 0, 0], [0.9, 0.8, 1.1]);
    }
    return { shoulder, elbow };
  }
  const armL = arm(1), armR = arm(-1);

  // small ferns on the shoulders
  const ferns = [];
  for (const [side, armObj] of [[1, armL], [-1, armR]]) {
    for (let i = 0; i < 3; i++) {
      const f = put(armObj.shoulder, new THREE.ConeGeometry(0.07, 0.42, 5), leafMat, [side * (0.1 + i * 0.1), 0.55, 0.1 + i * 0.05], [0.2, i, side * 0.5], [0.8, 1, 0.3]);
      ferns.push(f);
    }
  }

  const state = { mode: "dormant", t: 0, modeT: 0, restored: false };
  let time = 0;
  function setMode(mode) {
    if (state.mode === mode) return;
    state.mode = mode; state.modeT = 0;
  }
  function restore() {
    state.restored = true;
    moss.color.setHex(0x6fae52);
    mossLight.color.setHex(0xa8d872);
    mossBright.color.setHex(0xc8f08a);
    coreMat.emissive.setHex(0xbfffa0);
    coreMat.color.setHex(0xd8ffc0);
    eyeMat.color.setHex(0xe8ffb8);
    crackMat.color.setHex(0xd8ffc0);
    setMode("restored");
  }
  function update(dt) {
    state.t += dt; state.modeT += dt; time += dt;
    const m = state.mode;
    const breath = Math.sin(time * 0.9) * 0.03;
    let torsoX = 0.02, bodyY = 2.75, armLX = 0.05, armRX = 0.05, armLZ = 0.06, armRZ = -0.06, headX = 0;
    if (m === "dormant") {
      torsoX = 0.42; bodyY = 2.3; armLX = -0.4; armRX = -0.4; armLZ = 0.22; armRZ = -0.22; headX = 0.3;
      coreMat.emissiveIntensity = 0.6 + Math.sin(time * 1.2) * 0.2;
    } else if (m === "awake") {
      torsoX = 0.04 + breath;
      armLX = -0.16 + Math.sin(time * 1.1) * 0.04;
      armRX = -0.16 + Math.sin(time * 1.1 + 1) * 0.04;
      armLZ = 0.11; armRZ = -0.11;
      coreMat.emissiveIntensity = 2.1 + Math.sin(time * 2.4) * 0.5;
    } else if (m === "slam") {
      const k = state.modeT;
      const raise = k < 0.7 ? Math.min(1, k / 0.6) : Math.max(0, 1 - (k - 0.7) / 0.35);
      armLZ = 0.11 + raise * 0.8; armRZ = -0.11 - raise * 0.8;
      armLX = -raise * 2.2; armRX = -raise * 2.2;
      torsoX = 0.04 - raise * 0.18;
      coreMat.emissiveIntensity = 2.1 + raise * 2;
    } else if (m === "stagger") {
      torsoX = -0.28; headX = -0.2; armLZ = 0.5; armRZ = -0.5; armLX = -0.3; armRX = -0.3;
      coreMat.emissiveIntensity = 1.2;
    } else if (m === "kneel") {
      torsoX = 0.5; bodyY = 2.2; armLX = -0.1; armRX = -0.1; armLZ = 0.35; armRZ = -0.35; headX = 0.45;
      coreMat.emissiveIntensity = 1.6 + Math.sin(time * 1.7) * 0.4;
    } else if (m === "restored") {
      torsoX = -0.04 + breath; bodyY = 2.85;
      armLZ = 0.42; armRZ = -0.42; armLX = -0.5; armRX = -0.5;
      headX = -0.18;
      coreMat.emissiveIntensity = 3.2 + Math.sin(time * 1.6) * 0.7;
    }
    torso.position.y = bodyY;
    torso.rotation.x += (torsoX - torso.rotation.x) * Math.min(1, dt * 4);
    head.rotation.x += (headX - head.rotation.x) * Math.min(1, dt * 3);
    armL.shoulder.rotation.x += (armLX - armL.shoulder.rotation.x) * Math.min(1, dt * 5);
    armR.shoulder.rotation.x += (armRX - armR.shoulder.rotation.x) * Math.min(1, dt * 5);
    armL.shoulder.rotation.z += (armLZ - armL.shoulder.rotation.z) * Math.min(1, dt * 5);
    armR.shoulder.rotation.z += (armRZ - armR.shoulder.rotation.z) * Math.min(1, dt * 5);
    legL.hip.rotation.x = m === "kneel" ? -0.5 : 0;
    legR.hip.rotation.x = m === "kneel" ? -0.5 : 0;
    core.rotation.y += dt * 0.35;
    coreHeart.scale.setScalar(1 + Math.sin(time * 3.2) * 0.12);
    coreGlow.scale.setScalar(2.0 + Math.sin(time * 2.3) * 0.25 + (m === "restored" ? 0.7 : 0));
    coreGlow.material.opacity = 0.6 + Math.sin(time * 2.1) * 0.1;
    crackMat.opacity = 0.4 + Math.sin(time * 2.2) * 0.16 + (m === "restored" ? 0.2 : 0);
    for (let i = 0; i < beardRoots.length; i++) beardRoots[i].rotation.x = Math.sin(time * 0.9 + i * 0.7) * 0.05;
    for (let i = 0; i < ferns.length; i++) ferns[i].rotation.z = Math.sin(time * 1.2 + i * 0.8) * 0.08;
  }
  return {
    group: root, torso, head, core, coreGlow, arms: { armL, armR }, legs: { legL, legR },
    state, setMode, restore, update, radius: 2.4, height: 6.4,
    coreWorld(out) { return core.getWorldPosition(out); },
  };
}

/* ============================ ENEMIES ============================ */

export function createBlightling() {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x3c2b4a, emissive: 0x4a1f6e, emissiveIntensity: 0.6, roughness: 0.9, flatShading: true });
  const thornMat = M(0x241a2e, { roughness: 0.9 });
  const eyeMat = basic(0xd6a0ff);
  const body = put(group, new THREE.IcosahedronGeometry(0.38, 0), bodyMat, [0, 0.42, 0], [0, 0, 0], [1, 0.9, 1]);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    put(group, new THREE.ConeGeometry(0.07, 0.34, 4), thornMat, [Math.cos(a) * 0.3, 0.5 + (i % 2) * 0.12, Math.sin(a) * 0.3], [Math.sin(a) * 0.6, a, -Math.cos(a) * 0.6]);
  }
  const eyes = [];
  for (const s of [-1, 1]) {
    eyes.push(put(group, new THREE.SphereGeometry(0.055, 6, 5), eyeMat, [s * 0.13, 0.46, 0.3]));
  }
  const legs = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const leg = new THREE.Group();
    leg.position.set(Math.cos(a) * 0.24, 0.3, Math.sin(a) * 0.24);
    group.add(leg);
    put(leg, new THREE.CylinderGeometry(0.03, 0.045, 0.32, 4), thornMat, [0, -0.16, 0], [0, 0, 0]);
    put(leg, new THREE.SphereGeometry(0.05, 5, 4), thornMat, [0, -0.32, 0]);
    legs.push(leg);
  }
  const glow = glowSprite(0x9a5cff, 1.2, group); glow.position.y = 0.42;
  let t = Math.random() * 10, flashT = 0;
  return {
    group, type: "blightling", radius: 0.5, height: 1.0,
    update(dt, moving = false) {
      t += dt;
      if (flashT > 0) { flashT -= dt; bodyMat.emissiveIntensity = 3.2; }
      else bodyMat.emissiveIntensity = 0.55 + Math.sin(t * 3) * 0.15;
      const hop = moving ? Math.abs(Math.sin(t * 7)) : 0;
      body.position.y = 0.42 + hop * 0.1;
      body.rotation.z = Math.sin(t * 3.5) * 0.08;
      legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 7 + i * 1.6) * 0.5 * (moving ? 1 : 0.2); });
      glow.scale.setScalar(1.1 + Math.sin(t * 4) * 0.15);
    },
    hit() { flashT = 0.12; },
  };
}

export function createGloomHound() {
  const group = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({ color: 0x2e2738, emissive: 0x2a1640, emissiveIntensity: 0.5, roughness: 0.95, flatShading: true });
  const spikeMat = M(0x1c1622, { roughness: 0.9 });
  const eyeMat = basic(0xc89cff);
  const body = put(group, new THREE.CapsuleGeometry(0.28, 0.62, 4, 7), furMat, [0, 0.62, 0], [0, 0, Math.PI / 2]);
  const chest = put(group, new THREE.SphereGeometry(0.32, 8, 6), furMat, [0, 0.66, 0.34], [0, 0, 0], [1, 1.1, 0.9]);
  const head = new THREE.Group(); head.position.set(0, 0.82, 0.62); group.add(head);
  put(head, new THREE.DodecahedronGeometry(0.26, 0), furMat, [0, 0, 0], [0, 0, 0], [1, 0.9, 1.2]);
  put(head, new THREE.ConeGeometry(0.13, 0.3, 5), furMat, [0, -0.06, 0.28], [Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) {
    put(head, new THREE.ConeGeometry(0.07, 0.22, 4), spikeMat, [s * 0.13, 0.2, -0.05], [0.2, 0, s * 0.25]);
    put(head, new THREE.SphereGeometry(0.04, 5, 4), eyeMat, [s * 0.1, 0.06, 0.22]);
  }
  for (let i = 0; i < 5; i++) {
    put(group, new THREE.ConeGeometry(0.06, 0.3, 4), spikeMat, [0, 0.85 - i * 0.02, 0.2 - i * 0.16], [0.5, 0, 0]);
  }
  const legs = [];
  for (let i = 0; i < 4; i++) {
    const x = i % 2 === 0 ? 0.2 : -0.2;
    const z = i < 2 ? 0.34 : -0.34;
    const leg = new THREE.Group(); leg.position.set(x, 0.48, z); group.add(leg);
    put(leg, new THREE.CylinderGeometry(0.055, 0.045, 0.5, 5), furMat, [0, -0.25, 0]);
    put(leg, new THREE.SphereGeometry(0.07, 5, 4), spikeMat, [0, -0.5, 0.03]);
    legs.push(leg);
  }
  const tail = new THREE.Group(); tail.position.set(0, 0.7, -0.55); group.add(tail);
  put(tail, new THREE.ConeGeometry(0.08, 0.55, 4), furMat, [0, -0.2, -0.15], [-0.9, 0, 0]);
  const glow = glowSprite(0x7a4cff, 1.6, group); glow.position.set(0, 0.7, 0);
  let t = Math.random() * 10, flashT = 0;
  return {
    group, type: "hound", radius: 0.8, height: 1.4,
    update(dt, moving = false) {
      t += dt;
      if (flashT > 0) { flashT -= dt; furMat.emissiveIntensity = 3; }
      else furMat.emissiveIntensity = 0.45 + Math.sin(t * 2.4) * 0.12;
      const gait = t * (moving ? 11 : 3);
      legs.forEach((l, i) => { l.rotation.x = Math.sin(gait + (i % 2) * Math.PI + (i < 2 ? 0 : Math.PI)) * (moving ? 0.75 : 0.06); });
      body.position.y = 0.62 + Math.abs(Math.sin(gait)) * 0.035;
      head.position.y = 0.82 + Math.sin(t * 1.8) * 0.02;
      tail.rotation.y = Math.sin(t * 4) * 0.3;
      glow.scale.setScalar(1.5 + Math.sin(t * 3) * 0.18);
    },
    hit() { flashT = 0.12; },
  };
}

export function createThornWisp() {
  const group = new THREE.Group();
  const orbMat = new THREE.MeshStandardMaterial({ color: 0x5a3a70, emissive: 0x9a4cc0, emissiveIntensity: 1.4, roughness: 0.4, flatShading: true });
  const thornMat = M(0x2a2036, { roughness: 0.8 });
  const eyeMat = basic(0xffc0f0);
  const orb = put(group, new THREE.IcosahedronGeometry(0.26, 1), orbMat, [0, 0.9, 0]);
  const ring = new THREE.Group(); ring.position.y = 0.9; group.add(ring);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const thorn = put(ring, new THREE.ConeGeometry(0.05, 0.4, 4), thornMat, [Math.cos(a) * 0.4, Math.sin(a) * 0.18, Math.sin(a) * 0.4], [0, -a, Math.PI / 2 - 0.3]);
  }
  const eye = put(group, new THREE.SphereGeometry(0.1, 8, 6), eyeMat, [0, 0.92, 0.2], [0, 0, 0], [1, 0.7, 0.6]);
  const pupil = put(group, new THREE.SphereGeometry(0.045, 6, 5), basic(0x2a0a30), [0, 0.92, 0.27]);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    put(group, new THREE.ConeGeometry(0.03, 0.5, 4), thornMat, [Math.cos(a) * 0.12, 0.55, Math.sin(a) * 0.12], [Math.PI, 0, 0]);
  }
  const glow = glowSprite(0xb060e0, 1.6, group); glow.position.y = 0.9;
  let t = Math.random() * 10, flashT = 0;
  return {
    group, type: "wisp", radius: 0.5, height: 1.4,
    update(dt) {
      t += dt;
      if (flashT > 0) { flashT -= dt; orbMat.emissiveIntensity = 3.4; }
      else orbMat.emissiveIntensity = 1.3 + Math.sin(t * 3.4) * 0.3;
      group.position.y = Math.sin(t * 1.6) * 0.08;
      ring.rotation.y += dt * 1.4;
      ring.rotation.x = Math.sin(t * 0.8) * 0.3;
      orb.rotation.y += dt * 0.5;
      eye.scale.set(1 + Math.sin(t * 2) * 0.05, 0.7, 0.6);
      glow.scale.setScalar(1.5 + Math.sin(t * 2.6) * 0.2);
    },
    hit() { flashT = 0.12; },
  };
}

export function createFenCrawler() {
  const group = new THREE.Group();
  const shellMat = new THREE.MeshStandardMaterial({ color: 0x2f4a32, emissive: 0x14260f, emissiveIntensity: 0.45, roughness: 0.95, flatShading: true });
  const bellyMat = M(0x3d3a26, { roughness: 1 });
  const eyeMat = basic(0x9cf07a);

  const body = new THREE.Group();
  body.position.y = 0.42;
  group.add(body);
  put(body, new THREE.DodecahedronGeometry(0.42, 0), shellMat, [0, 0, 0], [0, 0, 0], [1.15, 0.55, 1.3]);
  put(body, new THREE.SphereGeometry(0.3, 8, 6), bellyMat, [0, -0.12, 0.02], [0, 0, 0], [1.2, 0.42, 1.25]);
  for (let i = 0; i < 3; i++) {
    const plate = put(body, new THREE.ConeGeometry(0.13, 0.24, 5), shellMat, [0, 0.16, 0.24 - i * 0.22], [-0.5, 0, 0]);
    plate.scale.set(0.8, 1, 0.7);
  }

  const head = new THREE.Group();
  head.position.set(0, -0.02, 0.5);
  body.add(head);
  put(head, new THREE.SphereGeometry(0.17, 8, 6), bellyMat, [0, 0, 0], [0, 0, 0], [1, 0.85, 1.1]);
  for (const s of [-1, 1]) {
    put(head, new THREE.SphereGeometry(0.045, 6, 5), eyeMat, [s * 0.08, 0.06, 0.13]);
    put(head, new THREE.ConeGeometry(0.03, 0.16, 4), shellMat, [s * 0.1, 0.15, 0.02], [-0.2, 0, s * 0.35]);
    put(head, new THREE.ConeGeometry(0.028, 0.2, 4), bellyMat, [s * 0.06, -0.09, 0.16], [Math.PI * 0.62, 0, s * 0.2]);
  }

  const legs = [];
  for (let i = 0; i < 6; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const row = Math.floor(i / 2);
    const hip = new THREE.Group();
    hip.position.set(side * 0.3, 0.02, 0.22 - row * 0.22);
    body.add(hip);
    put(hip, new THREE.CylinderGeometry(0.028, 0.036, 0.3, 4), shellMat, [side * 0.12, -0.12, 0], [0, 0, side * 0.9]);
    const knee = new THREE.Group();
    knee.position.set(side * 0.24, -0.24, 0);
    hip.add(knee);
    put(knee, new THREE.CylinderGeometry(0.022, 0.03, 0.26, 4), bellyMat, [0, -0.11, 0], [0, 0, -side * 0.4]);
    legs.push({ hip, knee });
  }

  const drips = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.6;
    const d = put(body, new THREE.ConeGeometry(0.035, 0.16, 4), bellyMat, [Math.cos(a) * 0.28, -0.2, Math.sin(a) * 0.3], [Math.PI, 0, 0]);
    drips.push(d);
  }
  const glow = glowSprite(0x7fe06a, 1.1, group);
  glow.position.set(0, 0.34, 0.1);

  let t = Math.random() * 10, flashT = 0;
  return {
    group, type: "fencrawler", radius: 0.55, height: 0.9,
    update(dt, moving = false) {
      t += dt;
      if (flashT > 0) { flashT -= dt; shellMat.emissiveIntensity = 3; }
      else shellMat.emissiveIntensity = 0.4 + Math.sin(t * 2.6) * 0.1;
      const gait = t * (moving ? 9 : 2.2);
      legs.forEach((l, i) => {
        l.hip.rotation.x = Math.sin(gait + i * 1.1) * (moving ? 0.5 : 0.08);
        l.knee.rotation.x = Math.max(0, Math.sin(gait + i * 1.1 + 1.2)) * (moving ? 0.4 : 0.05);
      });
      body.position.y = 0.42 + Math.abs(Math.sin(gait)) * (moving ? 0.03 : 0.008);
      body.rotation.z = Math.sin(gait * 0.5) * 0.05;
      head.rotation.y = Math.sin(t * 1.2) * 0.18;
      drips.forEach((d, i) => { d.position.y = -0.2 - Math.max(0, Math.sin(t * 2 + i)) * 0.12; });
      glow.scale.setScalar(1 + Math.sin(t * 2.4) * 0.12);
    },
    hit() { flashT = 0.12; },
  };
}

export function createAshWraith() {
  const group = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 1.05;
  group.add(body);
  const cloakMat = new THREE.MeshStandardMaterial({ color: 0x2a1c1c, emissive: 0x3a1508, emissiveIntensity: 0.5, roughness: 1, side: THREE.DoubleSide, flatShading: true });
  const emberMat = new THREE.MeshStandardMaterial({ color: 0xff9a5c, emissive: 0xff7a3c, emissiveIntensity: 2.6, roughness: 0.3, flatShading: true });
  const eyeMat = basic(0xffd2a0);

  put(body, new THREE.ConeGeometry(0.46, 1.15, 9, 1, true), cloakMat, [0, -0.25, 0]);
  put(body, new THREE.SphereGeometry(0.24, 9, 7, 0, Math.PI * 2, 0, Math.PI * 0.72), cloakMat, [0, 0.42, 0], [0.12, 0, 0], [1, 1.05, 1]);
  put(body, new THREE.SphereGeometry(0.17, 8, 6), M(0x120a08, { roughness: 1 }), [0, 0.4, 0.06], [0, 0, 0], [1, 0.95, 0.6]);
  const core = put(body, new THREE.IcosahedronGeometry(0.16, 0), emberMat, [0, 0.05, 0.05]);
  for (const s of [-1, 1]) {
    put(body, new THREE.SphereGeometry(0.04, 6, 5), eyeMat, [s * 0.075, 0.43, 0.16]);
    const arm = new THREE.Group();
    arm.position.set(s * 0.34, 0.3, 0);
    body.add(arm);
    put(arm, new THREE.CylinderGeometry(0.06, 0.03, 0.5, 5), cloakMat, [s * 0.1, -0.2, 0.06], [0.2, 0, s * 0.5]);
  }

  const motes = [];
  for (let i = 0; i < 8; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 0.3 + Math.random() * 0.4;
    const mote = put(body, new THREE.TetrahedronGeometry(0.035 + Math.random() * 0.03), emberMat, [Math.cos(a) * r, -0.4 + Math.random() * 1.0, Math.sin(a) * r]);
    motes.push({ mesh: mote, base: mote.position.clone(), phase: Math.random() * 10, amp: 0.08 + Math.random() * 0.12 });
  }
  const glow = glowSprite(0xff8a4c, 1.7, group);
  glow.position.y = 0.85;

  let t = Math.random() * 10, flashT = 0;
  return {
    group, type: "ashwraith", radius: 0.6, height: 2.0,
    update(dt) {
      t += dt;
      if (flashT > 0) { flashT -= dt; emberMat.emissiveIntensity = 4.2; }
      else emberMat.emissiveIntensity = 2.4 + Math.sin(t * 3.4) * 0.5;
      body.position.y = 1.05 + Math.sin(t * 1.3) * 0.09;
      body.rotation.z = Math.sin(t * 0.9) * 0.05;
      body.rotation.y = Math.sin(t * 0.6) * 0.08;
      core.rotation.y += dt * 1.2;
      core.scale.setScalar(1 + Math.sin(t * 4) * 0.08);
      for (const m of motes) {
        m.mesh.position.y = m.base.y + Math.sin(t * 1.6 + m.phase) * m.amp;
        m.mesh.rotation.y += dt * 1.5;
        m.mesh.rotation.x += dt * 0.9;
      }
      glow.scale.setScalar(1.6 + Math.sin(t * 2.8) * 0.2);
    },
    hit() { flashT = 0.12; },
  };
}

export function createShardSentry() {
  const group = new THREE.Group();
  const crystalMat = new THREE.MeshStandardMaterial({ color: 0x8fd8e8, emissive: 0x3a7f9a, emissiveIntensity: 0.9, roughness: 0.35, metalness: 0.25, flatShading: true });
  const darkMat = M(0x2f4a58, { roughness: 0.9, metalness: 0.2 });
  const eyeMat = basic(0xcafcff);

  const body = new THREE.Group();
  body.position.y = 1.0;
  group.add(body);
  put(body, new THREE.OctahedronGeometry(0.52, 0), crystalMat, [0, 0, 0], [0, Math.PI / 8, 0], [1, 1.25, 0.85]);
  put(body, new THREE.CylinderGeometry(0.3, 0.42, 0.5, 6), darkMat, [0, -0.35, 0]);
  put(body, new THREE.SphereGeometry(0.11, 9, 7), eyeMat, [0, 0.12, 0.4], [0, 0, 0], [1.2, 0.8, 0.5]);
  put(body, new THREE.TorusGeometry(0.17, 0.02, 4, 14), darkMat, [0, 0.12, 0.4]);

  const crown = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    crown.push(put(body, new THREE.ConeGeometry(0.07, 0.42 + (i % 2) * 0.18, 4), crystalMat, [Math.cos(a) * 0.3, 0.62, Math.sin(a) * 0.3], [Math.sin(a) * 0.35, a, -Math.cos(a) * 0.35]));
  }

  const arms = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(s * 0.5, 0.15, 0);
    body.add(arm);
    put(arm, new THREE.ConeGeometry(0.11, 0.6, 4), crystalMat, [s * 0.12, -0.2, 0], [0, 0, s * 0.55]);
    arms.push(arm);
  }

  const legs = [];
  for (let i = 0; i < 4; i++) {
    const hip = new THREE.Group();
    hip.position.set(i % 2 === 0 ? 0.26 : -0.26, -0.45, i < 2 ? 0.24 : -0.24);
    body.add(hip);
    put(hip, new THREE.ConeGeometry(0.09, 0.72, 4), crystalMat, [0, -0.3, 0]);
    legs.push(hip);
  }
  const glow = glowSprite(0x9fe8ff, 1.5, group);
  glow.position.set(0, 1.15, 0.2);

  let t = Math.random() * 10, flashT = 0, step = 0;
  return {
    group, type: "shardsentry", radius: 0.75, height: 1.7,
    update(dt, moving = false) {
      t += dt;
      if (flashT > 0) { flashT -= dt; crystalMat.emissiveIntensity = 3.6; }
      else crystalMat.emissiveIntensity = 0.8 + Math.sin(t * 1.8) * 0.15;
      step += dt * (moving ? 5.2 : 1.4);
      legs.forEach((l, i) => { l.rotation.x = Math.sin(step + (i % 2) * Math.PI) * (moving ? 0.3 : 0.04); });
      body.position.y = 1.0 + Math.abs(Math.sin(step)) * (moving ? 0.04 : 0.01);
      body.rotation.y = Math.sin(t * 0.7) * 0.1;
      crown.forEach((c, i) => { c.rotation.y = t * 0.4 + i; });
      arms.forEach((a, i) => { a.rotation.x = Math.sin(t * 1.1 + i * Math.PI) * 0.12; });
      glow.scale.setScalar(1.3 + Math.sin(t * 2.2) * 0.14);
    },
    hit() { flashT = 0.12; },
  };
}

export function createSpiritWolf() {
  const group = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({
    color: 0xbfe8e0, emissive: 0x6fd8c4, emissiveIntensity: 1.1,
    roughness: 0.6, transparent: true, opacity: 0.72, flatShading: true,
  });
  const eyeMat = basic(0xf0fffa);
  const body = put(group, new THREE.CapsuleGeometry(0.22, 0.55, 4, 7), furMat, [0, 0.58, 0], [0, 0, Math.PI / 2]);
  put(group, new THREE.SphereGeometry(0.26, 8, 6), furMat, [0, 0.6, 0.32], [0, 0, 0], [1, 1.05, 0.9]);
  const head = new THREE.Group(); head.position.set(0, 0.76, 0.58); group.add(head);
  put(head, new THREE.DodecahedronGeometry(0.22, 0), furMat, [0, 0, 0], [0, 0, 0], [1, 0.9, 1.2]);
  put(head, new THREE.ConeGeometry(0.1, 0.26, 5), furMat, [0, -0.05, 0.24], [Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) {
    put(head, new THREE.ConeGeometry(0.06, 0.2, 4), furMat, [s * 0.11, 0.18, -0.04], [0.2, 0, s * 0.25]);
    put(head, new THREE.SphereGeometry(0.035, 5, 4), eyeMat, [s * 0.085, 0.04, 0.19]);
  }
  const legs = [];
  for (let i = 0; i < 4; i++) {
    const leg = new THREE.Group();
    leg.position.set(i % 2 === 0 ? 0.17 : -0.17, 0.46, i < 2 ? 0.3 : -0.3);
    group.add(leg);
    put(leg, new THREE.CylinderGeometry(0.045, 0.035, 0.46, 5), furMat, [0, -0.23, 0]);
    legs.push(leg);
  }
  const tail = new THREE.Group(); tail.position.set(0, 0.66, -0.5); group.add(tail);
  put(tail, new THREE.ConeGeometry(0.07, 0.5, 4), furMat, [0, -0.18, -0.14], [-0.9, 0, 0]);
  const glow = glowSprite(0x8ff0dc, 1.9, group); glow.position.y = 0.6;
  let t = 0;
  return {
    group, type: "wolf", radius: 0.7, height: 1.2,
    update(dt, moving = false) {
      t += dt;
      const gait = t * (moving ? 10 : 2.4);
      legs.forEach((l, i) => { l.rotation.x = Math.sin(gait + (i % 2) * Math.PI + (i < 2 ? 0 : Math.PI)) * (moving ? 0.65 : 0.05); });
      body.position.y = 0.58 + Math.abs(Math.sin(gait)) * 0.03;
      head.position.y = 0.76 + Math.sin(t * 1.4) * 0.02;
      tail.rotation.y = Math.sin(t * 3) * 0.35;
      glow.scale.setScalar(1.8 + Math.sin(t * 2.2) * 0.2);
      furMat.opacity = 0.66 + Math.sin(t * 1.6) * 0.06;
    },
  };
}

/* ======================= deep-road creatures ======================= */

// Rime Stalker: a lean snow-pale hunter, low to the ground and quick on four
// legs. Its one cold eye is the only bright thing about it.
export function createFrostling() {
  const group = new THREE.Group();
  const hideMat = new THREE.MeshStandardMaterial({ color: 0xcfe4f2, emissive: 0x3a5f80, emissiveIntensity: 0.3, roughness: 0.9, flatShading: true });
  const iceMat = new THREE.MeshStandardMaterial({ color: 0xdff0ff, emissive: 0x6fa8d8, emissiveIntensity: 0.8, roughness: 0.3, metalness: 0.2, flatShading: true });
  const eyeMat = basic(0x9fe4ff);

  const body = new THREE.Group();
  body.position.y = 0.62;
  group.add(body);
  put(body, new THREE.DodecahedronGeometry(0.42, 0), hideMat, [0, 0, 0], [0, 0, 0], [0.92, 0.82, 1.5]);
  for (let i = 0; i < 4; i++) {
    put(body, new THREE.ConeGeometry(0.09, 0.34, 4), iceMat, [0, 0.28, 0.4 - i * 0.26], [-0.25, 0, 0]);
  }

  const head = new THREE.Group();
  head.position.set(0, 0.1, 0.66);
  body.add(head);
  put(head, new THREE.ConeGeometry(0.24, 0.62, 5), hideMat, [0, 0, 0.1], [Math.PI * 0.5, 0, 0]);
  put(head, new THREE.SphereGeometry(0.1, 7, 5), eyeMat, [0, 0.1, 0.12], [0, 0, 0], [1, 0.9, 0.7]);
  for (const s of [-1, 1]) {
    put(head, new THREE.ConeGeometry(0.05, 0.3, 4), iceMat, [s * 0.12, 0.28, -0.02], [0.2, 0, s * 0.4]);
  }

  const legs = [];
  for (let i = 0; i < 4; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const front = i < 2;
    const hip = new THREE.Group();
    hip.position.set(side * 0.3, -0.16, front ? 0.38 : -0.4);
    body.add(hip);
    put(hip, new THREE.CylinderGeometry(0.055, 0.045, 0.52, 5), hideMat, [0, -0.26, 0]);
    put(hip, new THREE.ConeGeometry(0.07, 0.16, 4), iceMat, [0, -0.52, 0.04], [Math.PI, 0, 0]);
    legs.push(hip);
  }

  const tail = new THREE.Group();
  tail.position.set(0, 0.1, -0.6);
  body.add(tail);
  put(tail, new THREE.ConeGeometry(0.09, 0.62, 4), hideMat, [0, -0.1, -0.24], [-0.9, 0, 0]);
  const glow = glowSprite(0x9fd8ff, 1.2, group);
  glow.position.set(0, 0.7, 0.2);

  let t = Math.random() * 10, flashT = 0;
  return {
    group, type: "frostling", radius: 0.55, height: 1.0,
    update(dt, moving = false) {
      t += dt;
      if (flashT > 0) { flashT -= dt; iceMat.emissiveIntensity = 3.4; }
      else iceMat.emissiveIntensity = 0.8 + Math.sin(t * 2.2) * 0.18;
      const gait = t * (moving ? 11 : 2.6);
      legs.forEach((l, i) => { l.rotation.x = Math.sin(gait + (i % 2) * Math.PI + (i < 2 ? 0 : Math.PI)) * (moving ? 0.6 : 0.05); });
      body.position.y = 0.62 + Math.abs(Math.sin(gait)) * (moving ? 0.03 : 0.008);
      body.rotation.z = Math.sin(gait * 0.5) * 0.04;
      head.rotation.y = Math.sin(t * 1.5) * 0.22;
      tail.rotation.y = Math.sin(t * 2.6) * 0.3;
      glow.scale.setScalar(1.1 + Math.sin(t * 2.4) * 0.12);
    },
    hit() { flashT = 0.12; },
  };
}

// Court Revenant: an upright drowned courtier with a bow and a ruined coat.
export function createRevenant() {
  const group = new THREE.Group();
  const clothMat = new THREE.MeshStandardMaterial({ color: 0x3f5c54, emissive: 0x1a3330, emissiveIntensity: 0.4, roughness: 1, side: THREE.DoubleSide, flatShading: true });
  const boneMat = M(0xb8c8bc, { roughness: 0.8 });
  const bowMat = M(0x5a4432, { roughness: 0.9 });
  const eyeMat = basic(0x9ff0d8);

  const body = new THREE.Group();
  body.position.y = 0.95;
  group.add(body);
  put(body, new THREE.ConeGeometry(0.44, 1.3, 8, 1, true), clothMat, [0, -0.1, 0]);
  put(body, new THREE.CylinderGeometry(0.24, 0.36, 0.56, 7), clothMat, [0, 0.52, 0]);
  put(body, new THREE.SphereGeometry(0.22, 9, 7), boneMat, [0, 0.94, 0.02], [0, 0, 0], [0.9, 1.05, 0.9]);
  put(body, new THREE.SphereGeometry(0.17, 8, 6), M(0x14201c, { roughness: 1 }), [0, 0.92, 0.09], [0, 0, 0], [1, 0.95, 0.55]);
  for (const s of [-1, 1]) put(body, new THREE.SphereGeometry(0.038, 6, 5), eyeMat, [s * 0.07, 0.96, 0.2]);
  put(body, new THREE.TorusGeometry(0.26, 0.035, 4, 14), boneMat, [0, 1.04, 0], [Math.PI / 2, 0, 0]);

  const arms = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(s * 0.34, 0.66, 0);
    body.add(arm);
    put(arm, new THREE.CylinderGeometry(0.06, 0.045, 0.62, 5), clothMat, [s * 0.05, -0.28, 0.06], [0.2, 0, s * 0.22]);
    arms.push(arm);
  }

  const bow = new THREE.Group();
  bow.position.set(0.36, 0.42, 0.3);
  bow.rotation.set(0.2, 0, -0.5);
  body.add(bow);
  put(bow, new THREE.TorusGeometry(0.56, 0.035, 4, 16, Math.PI * 1.25), bowMat, [0, 0, 0], [0, 0, Math.PI * 0.38]);
  put(bow, new THREE.CylinderGeometry(0.008, 0.008, 1.1, 3), M(0xd8e0d4, { roughness: 1, transparent: true, opacity: 0.6 }), [0, 0, 0], [0, 0, 0]);
  const glow = glowSprite(0x8fd8c8, 1.5, group);
  glow.position.y = 1.2;

  let t = Math.random() * 10, flashT = 0;
  return {
    group, type: "revenant", radius: 0.65, height: 1.9,
    update(dt, moving = false) {
      t += dt;
      if (flashT > 0) { flashT -= dt; clothMat.emissiveIntensity = 3; }
      else clothMat.emissiveIntensity = 0.35 + Math.sin(t * 1.8) * 0.1;
      const sway = moving ? Math.sin(t * 5.4) * 0.05 : Math.sin(t * 1.1) * 0.02;
      body.position.y = 0.95 + Math.abs(sway);
      body.rotation.z = sway * 0.6;
      body.rotation.y = Math.sin(t * 0.7) * 0.06;
      arms[0].rotation.x = Math.sin(t * 1.3) * 0.1 + (moving ? Math.sin(t * 5) * 0.2 : 0);
      arms[1].rotation.x = -Math.sin(t * 1.3) * 0.1;
      bow.rotation.z = -0.5 + Math.sin(t * 0.9) * 0.04;
      glow.scale.setScalar(1.4 + Math.sin(t * 2.1) * 0.16);
    },
    hit() { flashT = 0.12; },
  };
}

// Iron Warden: a broad suit of black plate with one ember behind the visor.
export function createIronWarden() {
  const group = new THREE.Group();
  const plateMat = new THREE.MeshStandardMaterial({ color: 0x4a3f3a, metalness: 0.55, roughness: 0.5, flatShading: true });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x8a5a48, metalness: 0.4, roughness: 0.6, flatShading: true });
  const emberMat = new THREE.MeshStandardMaterial({ color: 0xffb07a, emissive: 0xff7a3c, emissiveIntensity: 2.4, roughness: 0.3 });

  const body = new THREE.Group();
  body.position.y = 1.05;
  group.add(body);
  put(body, new THREE.CylinderGeometry(0.5, 0.62, 1.15, 7), plateMat, [0, 0.1, 0]);
  put(body, new THREE.CylinderGeometry(0.2, 0.5, 0.36, 7), plateMat, [0, -0.62, 0]);
  put(body, new THREE.TorusGeometry(0.28, 0.05, 4, 12), trimMat, [0, 0.74, 0], [Math.PI / 2, 0, 0]);

  const helm = new THREE.Group();
  helm.position.y = 0.95;
  body.add(helm);
  put(helm, new THREE.BoxGeometry(0.46, 0.5, 0.44), plateMat, [0, 0, 0]);
  put(helm, new THREE.ConeGeometry(0.26, 0.34, 5), plateMat, [0, 0.36, -0.04]);
  put(helm, new THREE.BoxGeometry(0.32, 0.07, 0.06), emberMat, [0, 0.02, 0.23]);

  const shoulders = [];
  for (const s of [-1, 1]) {
    const pad = new THREE.Group();
    pad.position.set(s * 0.52, 0.6, 0);
    body.add(pad);
    put(pad, new THREE.SphereGeometry(0.32, 7, 5, 0, Math.PI * 2, 0, Math.PI * 0.62), plateMat, [0, 0, 0], [0, 0, s * 0.24], [1, 0.8, 1]);
    put(pad, new THREE.ConeGeometry(0.09, 0.3, 4), trimMat, [s * 0.1, 0.24, 0], [0, 0, s * 0.5]);
    shoulders.push(pad);
  }

  const legs = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(s * 0.24, -0.74, 0);
    body.add(leg);
    put(leg, new THREE.CylinderGeometry(0.16, 0.13, 0.86, 6), plateMat, [0, -0.4, 0]);
    put(leg, new THREE.BoxGeometry(0.3, 0.16, 0.44), trimMat, [0, -0.84, 0.06]);
    legs.push(leg);
  }

  const mace = new THREE.Group();
  mace.position.set(0.66, 0.1, 0.16);
  body.add(mace);
  put(mace, new THREE.CylinderGeometry(0.045, 0.055, 1.0, 5), trimMat, [0, 0.1, 0]);
  put(mace, new THREE.DodecahedronGeometry(0.18, 0), plateMat, [0, 0.66, 0]);
  const glow = glowSprite(0xff9a5c, 1.3, group);
  glow.position.y = 1.9;

  let t = Math.random() * 10, flashT = 0, step = 0;
  return {
    group, type: "ironwarden", radius: 0.85, height: 2.1,
    update(dt, moving = false) {
      t += dt;
      if (flashT > 0) { flashT -= dt; emberMat.emissiveIntensity = 5; }
      else emberMat.emissiveIntensity = 2.2 + Math.sin(t * 3.1) * 0.5;
      step += dt * (moving ? 4.4 : 1.2);
      legs.forEach((l, i) => { l.rotation.x = Math.sin(step + i * Math.PI) * (moving ? 0.34 : 0.03); });
      body.position.y = 1.05 + Math.abs(Math.sin(step)) * (moving ? 0.035 : 0.008);
      body.rotation.z = Math.sin(step * 0.5) * 0.05;
      shoulders.forEach((p, i) => { p.rotation.z = Math.sin(t * 0.8 + i) * 0.04; });
      mace.rotation.z = Math.sin(t * 0.9) * 0.06;
      helm.rotation.y = Math.sin(t * 0.5) * 0.12;
      glow.scale.setScalar(1.2 + Math.sin(t * 2.4) * 0.12);
    },
    hit() { flashT = 0.12; },
  };
}

// Zenith Guard: a tall slim figure of pale gold light with a halo that will
// not settle.
export function createZenithGuard() {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf0e2bc, emissive: 0x8a7438, emissiveIntensity: 0.7, roughness: 0.4, metalness: 0.2, flatShading: true });
  const robeMat = new THREE.MeshStandardMaterial({ color: 0xe8dcb8, emissive: 0x6a5a2a, emissiveIntensity: 0.35, roughness: 0.7, transparent: true, opacity: 0.9, flatShading: true });
  const lightMat = new THREE.MeshBasicMaterial({ color: 0xfff0c0 });

  const body = new THREE.Group();
  body.position.y = 1.4;
  group.add(body);
  put(body, new THREE.ConeGeometry(0.42, 2.0, 8, 1, true), robeMat, [0, 0, 0]);
  put(body, new THREE.CylinderGeometry(0.16, 0.24, 1.1, 7), bodyMat, [0, 0.6, 0]);
  put(body, new THREE.SphereGeometry(0.19, 9, 7), bodyMat, [0, 1.24, 0], [0, 0, 0], [0.9, 1.15, 0.9]);
  put(body, new THREE.SphereGeometry(0.05, 6, 5), lightMat, [0, 1.3, 0.16], [0, 0, 0], [2.2, 0.7, 0.6]);

  const halo = new THREE.Group();
  halo.position.y = 1.66;
  body.add(halo);
  put(halo, new THREE.TorusGeometry(0.36, 0.028, 4, 22), lightMat, [0, 0, 0], [Math.PI / 2.4, 0, 0]);

  const arms = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(s * 0.28, 0.86, 0);
    body.add(arm);
    put(arm, new THREE.CylinderGeometry(0.05, 0.035, 0.8, 5), robeMat, [s * 0.1, -0.34, 0.06], [0.1, 0, s * 0.16]);
    put(arm, new THREE.OctahedronGeometry(0.08, 0), lightMat, [s * 0.14, -0.76, 0.1]);
    arms.push(arm);
  }

  const motes = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    motes.push({ mesh: put(body, new THREE.TetrahedronGeometry(0.04, 0), lightMat, [Math.cos(a) * 0.5, 0.2 + i * 0.14, Math.sin(a) * 0.5]), phase: a });
  }
  const glow = glowSprite(0xffe3a0, 2.0, group);
  glow.position.y = 1.7;

  let t = Math.random() * 10, flashT = 0, step = 0;
  return {
    group, type: "zenithguard", radius: 0.7, height: 2.4,
    update(dt, moving = false) {
      t += dt;
      if (flashT > 0) { flashT -= dt; bodyMat.emissiveIntensity = 4; }
      else bodyMat.emissiveIntensity = 0.65 + Math.sin(t * 1.9) * 0.15;
      step += dt * (moving ? 4.8 : 1.1);
      body.position.y = 1.4 + Math.sin(step) * (moving ? 0.05 : 0.02);
      body.rotation.z = Math.sin(t * 0.8) * 0.03;
      halo.rotation.z += dt * 0.9;
      halo.rotation.y = Math.sin(t * 0.6) * 0.16;
      arms.forEach((a, i) => { a.rotation.x = Math.sin(t * 1.1 + i * Math.PI) * 0.12; });
      for (const m of motes) {
        m.mesh.position.y = 0.2 + Math.sin(t * 1.4 + m.phase) * 0.16 + m.phase * 0.06;
        m.mesh.rotation.y += dt * 1.4;
      }
      glow.scale.setScalar(1.8 + Math.sin(t * 2.2) * 0.2);
    },
    hit() { flashT = 0.12; },
  };
}

/* ============================ props ============================ */

export function createBrazier(size = 1) {
  const group = new THREE.Group();
  const stone = M(0x5a5b4e, { roughness: 1 });
  put(group, new THREE.CylinderGeometry(0.22 * size, 0.3 * size, 0.8 * size, 7), stone, [0, 0.4 * size, 0]);
  put(group, new THREE.CylinderGeometry(0.42 * size, 0.24 * size, 0.3 * size, 8), stone, [0, 0.9 * size, 0]);
  const ember = new THREE.Mesh(new THREE.IcosahedronGeometry(0.14 * size, 0), new THREE.MeshStandardMaterial({ color: 0xffc090, emissive: 0xff8040, emissiveIntensity: 2.6 }));
  ember.position.y = 1.02 * size; group.add(ember);
  const glow = glowSprite(0xffa060, 1.5 * size, group); glow.position.y = 1.05 * size;
  let t = Math.random() * 10;
  return {
    group,
    update(dt) {
      t += dt;
      ember.scale.setScalar(1 + Math.sin(t * 6) * 0.12);
      ember.material.emissiveIntensity = 2.4 + Math.sin(t * 5) * 0.4;
      glow.scale.setScalar((1.4 + Math.sin(t * 4.2) * 0.18) * size);
    },
  };
}
