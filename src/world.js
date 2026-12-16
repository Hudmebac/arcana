// Guardians of Arcana — the Whispering Forest: terrain, groves, shrine, corruption, sanctum.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { glowTexture, createBrazier } from "./characters.js";
import { createShopkeeper } from "./creatures.js";
import { createButterfly, createFish, createBird, createRabbit, createDeer, createCrab, createFrog, createBat } from "./wildlife.js";
import { groundTexture, groundBumpTexture, cloudTexture, stoneTexture, waterTexture, waterBumpTexture, waterfallTexture, foamTexture, ashTexture, marshTexture, crystalTexture, tiled } from "./textures.js";
import { REGIONS, OUTER_REGIONS, regionSealRadius, WORLD_EDGE, worldEdgeRadius, SHOPS, CHESTS, GATHER, NODE_KINDS } from "./data.js";

const TAU = Math.PI * 2;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smoothstep = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

// Shorthand for the scenery groups below: place a mesh in a parent with a
// position, a rotation and a scale, the way characters.js does it.
function put(parent, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(pos[0], pos[1], pos[2]);
  m.rotation.set(rot[0], rot[1], rot[2]);
  m.scale.set(scale[0], scale[1], scale[2]);
  m.castShadow = true;
  parent.add(m);
  return m;
}

// A round energy wall that follows the ground all the way round. It marks
// the sanctum seal and every locked outer land, so a wall that pushes the
// player back is always something the player can see.
function sealRingWall(center, radius, height, curtainMat, strandColor, segments = 96, radiusZ = radius, strandSpacing = 2.9, polar = null) {
  const baseY = heightAt(center.x, center.z);
  const ring = new THREE.Group();
  ring.position.set(center.x, baseY, center.z);
  const pt = polar || ((a) => ({ x: Math.cos(a) * radius, z: Math.sin(a) * radiusZ }));
  const pos = new Float32Array(segments * 18);
  let perimeter = 0;
  for (let i = 0; i < segments; i++) {
    const a0 = (i / segments) * TAU, a1 = ((i + 1) / segments) * TAU;
    const p0 = pt(a0), p1 = pt(a1);
    const x0 = p0.x, z0 = p0.z, x1 = p1.x, z1 = p1.z;
    perimeter += Math.hypot(x1 - x0, z1 - z0);
    const b0 = heightAt(center.x + x0, center.z + z0) - baseY - 0.5;
    const b1 = heightAt(center.x + x1, center.z + z1) - baseY - 0.5;
    const t0 = b0 + height + 0.5, t1 = b1 + height + 0.5;
    pos.set([
      x0, b0, z0, x1, b1, z1, x1, t1, z1,
      x0, b0, z0, x1, t1, z1, x0, t0, z0,
    ], i * 18);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  ring.add(new THREE.Mesh(geo, curtainMat));
  const strandMat = new THREE.MeshBasicMaterial({ color: strandColor, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
  const count = polar
    ? Math.max(1, Math.round(perimeter / strandSpacing))
    : Math.max(1, Math.round((TAU * Math.sqrt((radius * radius + radiusZ * radiusZ) / 2)) / strandSpacing));
  const strands = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 4), strandMat, count);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU;
    const sp = pt(a);
    const sx = sp.x, sz = sp.z;
    const base = heightAt(center.x + sx, center.z + sz) - baseY;
    dummy.position.set(sx, base + height / 2, sz);
    dummy.scale.set(1, height - 0.2, 1);
    dummy.updateMatrix();
    strands.setMatrixAt(i, dummy.matrix);
  }
  strands.instanceMatrix.needsUpdate = true;
  ring.add(strands);
  return ring;
}

function segmentDistance3(p, a, b) {
  const abx = b.x - a.x, aby = b.y - a.y, abz = b.z - a.z;
  const apx = p.x - a.x, apy = p.y - a.y, apz = p.z - a.z;
  const len = abx * abx + aby * aby + abz * abz;
  const t = len ? Math.max(0, Math.min(1, (apx * abx + apy * aby + apz * abz) / len)) : 0;
  return Math.hypot(apx - abx * t, apy - aby * t, apz - abz * t);
}

export const PLACES = {
  shrine: { x: 0, z: -6 },
  maren: { x: 3.0, z: -7.0 },
  start: { x: 0, z: 14 },
  blooms: [
    { x: -26, z: -34, name: "West Hollow" },
    { x: 28, z: -46, name: "Thorn Reach" },
    { x: -4, z: -64, name: "The Quiet Stair" },
  ],
  brambles: { x: 38, z: -14 },
  wolfDen: { x: 38, z: -18 },
  gate: { x: 0, z: -98 },
  vault: { x: -44, z: -70 },
  relic: { x: -44, z: -74.5 },
  arena: { x: 0, z: -124 },
  terragorn: { x: 0, z: -133 },
  pond: { x: 24, z: 14 },
  bigTree: { x: -32, z: 16 },
};

const PATH = [[0, 26], [0, 8], [0, -24], [-1, -48], [0, -70], [0, -96], [0, -124], [0, -146]];

function distToSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const len = dx * dx + dz * dz;
  const t = len ? clamp01(((px - ax) * dx + (pz - az) * dz) / len) : 0;
  const x = ax + dx * t, z = az + dz * t;
  return Math.hypot(px - x, pz - z);
}
export function pathDistance(x, z) {
  let d = Infinity;
  for (let i = 0; i < PATH.length - 1; i++) {
    d = Math.min(d, distToSegment(x, z, PATH[i][0], PATH[i][1], PATH[i + 1][0], PATH[i + 1][1]));
  }
  return d;
}

// Water bodies. One ribbon of river climbs from the east spring down the
// northern slope, a stream carries the pond's overflow into it, and the river
// pours over a rock lip into the lake in the south-east lowland.
export const WATER = {
  river: {
    halfWidth: 4.0,
    bank: 5.5,
    depth: 0.62,
    points: [
      { x: 71, z: 9, y: 3.45 },
      { x: 70, z: 16, y: 3.4 },
      { x: 74, z: 26, y: 3.05 },
      { x: 72, z: 40, y: 2.35 },
      { x: 68, z: 54, y: 1.55 },
      { x: 66, z: 68, y: 0.95 },
      { x: 64, z: 82, y: 0.62 },
      { x: 62, z: 96, y: 0.45 },
      { x: 60, z: 112, y: 0.38 },
    ],
  },
  stream: {
    halfWidth: 1.7,
    bank: 3.0,
    depth: 0.45,
    points: [
      { x: 30, z: 14, y: 5.3 },
      { x: 38, z: 15, y: 4.9 },
      { x: 46, z: 16, y: 4.5 },
      { x: 54, z: 16, y: 4.1 },
      { x: 61, z: 16, y: 3.78 },
      { x: 68, z: 16, y: 3.45 },
    ],
  },
  lake: { x: 58, z: -78, r: 21, level: 0, depth: 1.15, shore: 9 },
  spring: { x: 71, z: 10.5, top: 5.45 },
};

function samplePolyline(x, z, pts) {
  let bestD = Infinity;
  let bestY = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const dx = b.x - a.x, dz = b.z - a.z;
    const len = dx * dx + dz * dz;
    const t = len ? clamp01(((x - a.x) * dx + (z - a.z) * dz) / len) : 0;
    const px = a.x + dx * t, pz = a.z + dz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < bestD) { bestD = d; bestY = a.y + (b.y - a.y) * t; }
  }
  return { d: bestD, y: bestY };
}

// How far a point sits from any water edge; negative means it is in the water.
export function waterClearance(x, z) {
  const rv = samplePolyline(x, z, WATER.river.points);
  const st = samplePolyline(x, z, WATER.stream.points);
  const dl = Math.hypot(x - WATER.lake.x, z - WATER.lake.z) - WATER.lake.r;
  return Math.min(rv.d - WATER.river.halfWidth, st.d - WATER.stream.halfWidth, dl);
}

// How strongly a point belongs to one of the outer regions (1 at the heart,
// 0 outside the skirt). The forest is the fallback everywhere else.
export function regionWeight(id, x, z) {
  const r = REGIONS[id];
  if (!r) return 0;
  const d = Math.hypot(x - r.center.x, z - r.center.z);
  return 1 - smoothstep(r.radius * 0.62, r.radius, d);
}

export function regionAt(x, z) {
  let best = "forest";
  let bestW = 0.35;
  for (const id of OUTER_REGIONS) {
    const w = regionWeight(id, x, z);
    if (w > bestW) { bestW = w; best = id; }
  }
  return best;
}

export function heightAt(x, z) {
  let h =
    Math.sin(x * 0.052) * 1.05 +
    Math.cos(z * 0.043) * 1.2 +
    Math.sin((x + z) * 0.026) * 1.65 +
    Math.cos(Math.hypot(x * 0.62, z * 0.5) * 0.095) * 1.1 +
    Math.sin(x * 0.13 + z * 0.07) * 0.32;
  h += Math.max(0, -z - 70) * 0.02;
  h += Math.sin(x * 0.011 + 1.2) * Math.cos(z * 0.009) * 2.4;

  // ---- regional terrain ----
  // Marsh: low, soft, and pocked with standing water.
  const wMarsh = regionWeight("marsh", x, z);
  if (wMarsh > 0.001) {
    const roll = Math.sin(x * 0.07 + 2.1) * 0.7 + Math.cos(z * 0.06 - 0.6) * 0.6 + Math.sin((x + z) * 0.031) * 0.5;
    const pools = Math.max(0, Math.sin(x * 0.085) * Math.cos(z * 0.075) - 0.42) * 2.4;
    h = mix(h, 0.35 + roll - pools, wMarsh);
  }
  // Emberfall: long ash ridges cut by dry channels.
  const wEmber = regionWeight("ember", x, z);
  if (wEmber > 0.001) {
    const ridge = Math.abs(Math.sin(x * 0.05 + z * 0.017)) * 4.2 + Math.abs(Math.cos(z * 0.062 - 1.1)) * 3.1;
    const channel = Math.max(0, Math.sin(x * 0.14) * Math.cos(z * 0.16) - 0.6) * 2.2;
    h = mix(h, 2.4 + ridge - channel, wEmber);
  }
  // Caverns: a floor of blue stone spiked with crystal ridges.
  const wCav = regionWeight("caverns", x, z);
  if (wCav > 0.001) {
    const spire = Math.pow(Math.max(0, Math.sin(x * 0.09 + 1.2) * Math.cos(z * 0.08)), 2) * 6;
    h = mix(h, 3.6 + spire + Math.sin(z * 0.03) * 2, wCav);
  }
  // Tidefall Shore: soft dunes, low enough that the sea is only a rumour.
  const wShore = regionWeight("shore", x, z);
  if (wShore > 0.001) {
    const dunes = Math.sin(x * 0.045 + 1.7) * 0.55 + Math.cos(z * 0.038) * 0.42 + Math.sin((x - z) * 0.021) * 0.33;
    const pools = Math.max(0, Math.sin(x * 0.06 + 0.4) * Math.cos(z * 0.055 - 1.2) - 0.56) * 2.2;
    h = mix(h, 1.7 + dunes - pools, wShore);
  }
  // Starfall Hollow: a shallow bowl, ringed by a raised lip of night stone.
  const wStar = regionWeight("starfall", x, z);
  if (wStar > 0.001) {
    const cd = Math.hypot(x - REGIONS.starfall.center.x, z - REGIONS.starfall.center.z);
    const bowl = 1 - smoothstep(6, 46, cd);
    const rim = smoothstep(36, 64, cd) * 3.4;
    const ridges = Math.abs(Math.sin(x * 0.07 + z * 0.05)) * 1.2;
    h = mix(h, 1.5 + ridges + rim - bowl * 2.6, wStar);
  }

  // Frostveil Pass: long wind-packed ridges with shallow drifts between them.
  // Everything is walkable — the cold is the hazard here, not the ground.
  const wFrost = regionWeight("frost", x, z);
  if (wFrost > 0.001) {
    const ridge = Math.abs(Math.sin(x * 0.045 + z * 0.02)) * 2.2;
    const drift = Math.sin(z * 0.07 - 0.8) * 0.7 + Math.cos(x * 0.06 + 1.4) * 0.55;
    const cornice = Math.max(0, Math.sin(x * 0.021 + 2.2) * Math.cos(z * 0.019)) * 1.1;
    h = mix(h, 2.6 + ridge + drift + cornice, wFrost);
  }
  // The Sunken Court: three broad terraces stepping down to a flat court. Each
  // step falls about half a metre over a two-metre ramp, so it reads as stairs
  // without ever asking for a jump.
  const wSunken = regionWeight("sunken", x, z);
  if (wSunken > 0.001) {
    const cd = Math.hypot(x - REGIONS.sunken.center.x, z - REGIONS.sunken.center.z);
    const k = cd / 15;
    const f = smoothstep(0.78, 1, k - Math.floor(k));
    const tiers = Math.min(6, Math.floor(k) + f);
    const ripple = Math.sin(x * 0.09 + 1.1) * Math.cos(z * 0.08) * 0.16;
    h = mix(h, 1.8 + tiers * 0.55 + ripple, wSunken);
  }
  // Ashen Citadel: a raised plateau, with one gentle ramp on the side that
  // faces its ward. The wall is the only other way up, and it is not a way.
  const wCitadel = regionWeight("citadel", x, z);
  if (wCitadel > 0.001) {
    const c = REGIONS.citadel;
    const cd = Math.hypot(x - c.center.x, z - c.center.z);
    const wa = Math.atan2((c.ward ? c.ward.x : c.center.x) - c.center.x, (c.ward ? c.ward.z : c.center.z) - c.center.z);
    const rampX = c.center.x + Math.sin(wa) * 27;
    const rampZ = c.center.z + Math.cos(wa) * 27;
    const rampD = Math.hypot(x - rampX, z - rampZ);
    const plateau = 3.6 * (1 - smoothstep(21, 31, cd));
    const ramp = 3.6 * (1 - smoothstep(15, 31, rampD));
    h = mix(h, 2.0 + Math.max(plateau, ramp), wCitadel);
  }
  // Radiant Zenith: a wide flight of shallow steps climbing to a flat summit.
  const wZenith = regionWeight("zenith", x, z);
  if (wZenith > 0.001) {
    const cd = Math.hypot(x - REGIONS.zenith.center.x, z - REGIONS.zenith.center.z);
    const k = cd / 13;
    const f = smoothstep(0.72, 1, k - Math.floor(k));
    const climb = Math.min(6.4, (Math.floor(k) + f) * 0.62);
    const sway = Math.sin(x * 0.05 + z * 0.04) * 0.22;
    h = mix(h, 2.2 + (6.4 - climb) + sway, wZenith);
  }

  const glade = 1 - smoothstep(7, 24, Math.hypot(x, z + 4));
  h = mix(h, 0.32, glade);
  const arena = 1 - smoothstep(19, 31, Math.hypot(x, z + 124));
  h = mix(h, 1.25, arena);
  const pond = 1 - smoothstep(4, 12, Math.hypot(x - PLACES.pond.x, z - PLACES.pond.z));
  h -= pond * 0.62;

  // Carved water beds. Depths are taken from the local ground, so a channel
  // always cuts into its own bank instead of hanging above low terrain.
  const base = h;
  for (const body of [WATER.river, WATER.stream]) {
    const s = samplePolyline(x, z, body.points);
    const outer = body.halfWidth * 1.3 + 1.2;
    if (s.d < outer) {
      const bed = base - body.depth;
      // flat bed, then a steep grassy bank so the water edge meets the turf
      const k = 1 - smoothstep(body.halfWidth * 0.7, body.halfWidth * 1.3, s.d);
      h = mix(h, Math.min(h, bed), k);
    }
  }
  // The lake is a designed bowl: turf meets the waterline just above the
  // surface all the way round, the bed drops to the middle, then a bank climbs
  // back to the hillside. Letting natural ground decide the shoreline left the
  // disc floating over low ground on one side and buried in the bank on the other.
  const dl = Math.hypot(x - WATER.lake.x, z - WATER.lake.z);
  if (dl < WATER.lake.r + WATER.lake.shore) {
    const lip = WATER.lake.level + 0.04;
    if (dl <= WATER.lake.r) {
      // the rim stays 4 cm above the water, so the disc's edge is always hidden
      h = lip - (WATER.lake.depth + 0.04) * (1 - smoothstep(0.45, 1, dl / WATER.lake.r));
    } else {
      const k = smoothstep(0, 1, (dl - WATER.lake.r) / WATER.lake.shore);
      h = Math.max(mix(lip, h, k), lip + 0.42 * k);
    }
  }
  return h;
}

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a += 0x6D2B79F5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function discolored(c, amount, rand) {
  const hsl = {};
  c.getHSL(hsl);
  return new THREE.Color().setHSL(
    hsl.h + (rand() - 0.5) * amount,
    Math.max(0, Math.min(1, hsl.s + (rand() - 0.5) * amount)),
    Math.max(0, Math.min(1, hsl.l + (rand() - 0.5) * amount * 0.6)),
  );
}

export class World {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    scene.add(this.group);
    this.colliders = [];
    this.blockers = [];
    this.braziers = [];
    this.blooms = [];
    this.regionGates = {};
    this.marshPools = [];
    this.emberVents = [];
    this.crystalClusters = [];
    this.hazards = [];
    this.chests = {};
    this.shopPosts = {};
    this.nodes = [];
    this.zenithMotes = [];
    this.wildlife = [];
    this.time = 0;
    // One clock shared by the grass and fern shaders, so the wind moves as one.
    this.windTime = { value: 0 };
    this.clouds = [];
    this.gateOpen = false;
    this.vaultOpen = false;
    this.bramblesBurned = false;
    this.rand = rng(20260401);

    this.buildSky();
    this.buildTerrain();
    this.buildTrees();
    this.buildUnderstory();
    this.buildPond();
    this.buildWater();
    this.buildShrine();
    this.buildBigTree();
    this.buildGate();
    this.buildArena();
    this.buildBrambles();
    this.buildVault();
    this.buildBlooms();
    this.buildFireflies();
    this.buildLightShafts();
    this.buildRuins();
    this.buildRegionProps();
    this.buildRegionHazards();
    this.buildRegionGates();
    this.buildWorldEdge();
    this.buildTradingPosts();
    this.buildChests();
    this.buildGatherNodes();
    this.smoothScenery();
    this.finishScenery();
    this.buildWildlife();
  }

  /* ---------- sky & ground ---------- */
  buildSky() {
    const geo = new THREE.SphereGeometry(600, 32, 20);
    const sunPos = new THREE.Vector3(120, 96, -220);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        top: { value: new THREE.Color(0x5b93c4) },
        mid: { value: new THREE.Color(0xc4d8d2) },
        bottom: { value: new THREE.Color(0xfde0b2) },
        sunDir: { value: sunPos.clone().normalize() },
      },
      vertexShader: `varying vec3 vPos; void main(){ vPos = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; uniform vec3 sunDir; varying vec3 vPos;
        void main(){
          vec3 d = normalize(vPos);
          float h = clamp(d.y, -0.2, 1.0);
          vec3 c = mix(bottom, mid, smoothstep(-0.02, 0.3, h));
          c = mix(c, top, smoothstep(0.24, 0.86, h));
          // Warm haze low in the sun's quarter, and a tight bright crown.
          float sd = max(dot(d, sunDir), 0.0);
          float haze = pow(sd, 5.0) * (1.0 - smoothstep(0.0, 0.6, h));
          c += vec3(1.0, 0.72, 0.42) * haze * 0.32;
          c += vec3(1.0, 0.88, 0.68) * pow(sd, 64.0) * 0.28;
          // A gentle dither keeps the gradient free of colour bands.
          float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
          c += (n - 0.5) * 0.004;
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    const sky = new THREE.Mesh(geo, mat);
    sky.frustumCulled = false;
    this.group.add(sky);
    this.sky = sky;

    const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xfff2cc, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.66 }));
    sun.position.copy(sunPos);
    sun.scale.setScalar(116);
    this.group.add(sun);
    this.sunSprite = sun;
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffe0ac, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.2 }));
    halo.position.copy(sun.position);
    halo.scale.setScalar(260);
    this.group.add(halo);

    // Distant ridges. These live well outside the playable ring so they read as
    // a horizon rather than hills the regions have to grow around. Three rings
    // overlap into a range, lighter with distance so the horizon has depth.
    const ridgeTones = [0x6a857f, 0x7f9a94, 0x96aca9];
    const ridgeMats = ridgeTones.map((color) => new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: false }));
    const counts = [26, 22, 18];
    for (let ring = 0; ring < 3; ring++) {
      const count = counts[ring];
      const matRing = ridgeMats[ring];
      for (let i = 0; i < count; i++) {
        const a = (i / count) * TAU + 0.2 + ring * 0.15 + (this.rand() - 0.5) * 0.08;
        // Keep the horizon ridges outside the playable edge, so the wider
        // outer lands never grow a mountain in the middle of a road.
        const r = worldEdgeRadius(a) + 72 + ring * 38 + this.rand() * 22;
        const h = 30 + ring * 14 + this.rand() * (54 + ring * 14);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(48 + this.rand() * 58, h, 18), matRing);
        cone.position.set(WORLD_EDGE.x + Math.cos(a) * r, h * 0.3 - 24, WORLD_EDGE.z + Math.sin(a) * r);
        cone.rotation.y = this.rand() * TAU;
        this.group.add(cone);
      }
    }

    // Soft cloud banks high over the wood. They drift slowly, so the sky is
    // never a flat wall of colour.
    const cloudTex = cloudTexture();
    for (let i = 0; i < 16; i++) {
      const matCloud = new THREE.SpriteMaterial({
        map: cloudTex, color: i % 4 ? 0xffffff : 0xfff0d8, transparent: true,
        opacity: 0.5 + this.rand() * 0.32, depthWrite: false, fog: false,
      });
      const sprite = new THREE.Sprite(matCloud);
      const a = (i / 16) * TAU + this.rand() * 0.5;
      const r = 150 + this.rand() * 190;
      const w = 110 + this.rand() * 130;
      sprite.position.set(Math.cos(a) * r, 72 + this.rand() * 58, Math.sin(a) * r - 40);
      sprite.scale.set(w, w * 0.46, 1);
      this.group.add(sprite);
      this.clouds.push({ sprite, drift: 0.45 + this.rand() * 0.8, r });
    }
  }

  buildTerrain() {
    const size = 630, seg = 252;
    const geo = new THREE.PlaneGeometry(size, size, seg, seg);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cGrass = new THREE.Color(0x46643e);
    const cGrass2 = new THREE.Color(0x58764a);
    const cDark = new THREE.Color(0x304a35);
    const cPath = new THREE.Color(0x9a8058);
    const cSand = new THREE.Color(0x9d8d68);
    const cStone = new THREE.Color(0x6d6757);
    const cMoss = new THREE.Color(0x5d7a46);
    const cMarsh = new THREE.Color(0x4b5a33);
    const cMud = new THREE.Color(0x5c4d35);
    const cAsh = new THREE.Color(0x6a5449);
    const cAshPale = new THREE.Color(0xa1948a);
    const cCrystal = new THREE.Color(0x536a74);
    const cCrystalPale = new THREE.Color(0x8aa4ae);
    const cShore = new THREE.Color(0xd9c8a4);
    const cShoreWet = new THREE.Color(0x8d9a84);
    const cStar = new THREE.Color(0x4a4468);
    const cStarPale = new THREE.Color(0x8c84b8);
    const cFrost = new THREE.Color(0xa8c4d8);
    const cFrostPale = new THREE.Color(0xe8f2f8);
    const cFrostRock = new THREE.Color(0x7a8a96);
    const cSunken = new THREE.Color(0x6f8f86);
    const cSunkenStone = new THREE.Color(0xa8bcb0);
    const cCitadel = new THREE.Color(0x4a3a36);
    const cCitadelRust = new THREE.Color(0x8a5a48);
    const cZenith = new THREE.Color(0xd2c49e);
    const cZenithPale = new THREE.Color(0xf6eed4);
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const y = heightAt(x, z);
      pos.setY(i, y);
      const n = (Math.sin(x * 0.31) * Math.cos(z * 0.27) + Math.sin(x * 0.07 + z * 0.11)) * 0.5 + 0.5;
      tmp.copy(cGrass).lerp(cGrass2, n);
      const litter = Math.max(0, Math.sin(x * 0.53 + 1.7) * Math.cos(z * 0.47 - 0.4) - 0.25);
      tmp.lerp(cPath, litter * 0.28);
      const dPath = pathDistance(x, z);
      if (dPath < 4.8) {
        const k = 1 - smoothstep(2.0, 4.8, dPath);
        tmp.lerp(cPath, k * (0.76 + n * 0.22));
      }
      const dPond = Math.hypot(x - PLACES.pond.x, z - PLACES.pond.z);
      if (dPond < 11) tmp.lerp(cSand, (1 - smoothstep(5, 11, dPond)) * 0.7);
      const dGlade = Math.hypot(x, z + 6);
      if (dGlade < 16) tmp.lerp(cMoss, (1 - smoothstep(5, 16, dGlade)) * 0.5);
      const dArena = Math.hypot(x, z + 124);
      if (dArena < 26) tmp.lerp(cStone, 1 - smoothstep(16, 26, dArena));
      // Biome wash: the same ground texture, tinted per region.
      const wM = regionWeight("marsh", x, z);
      if (wM > 0.01) {
        tmp.lerp(cMarsh, wM * 0.9);
        const wet = Math.max(0, Math.sin(x * 0.085) * Math.cos(z * 0.075) - 0.42) * 2.4;
        tmp.lerp(cMud, Math.min(1, wet * 0.8) * wM);
      }
      const wE = regionWeight("ember", x, z);
      if (wE > 0.01) {
        tmp.lerp(cAsh, wE * 0.86);
        const pale = Math.max(0, Math.sin(x * 0.21 + z * 0.17)) * 0.5;
        tmp.lerp(cAshPale, pale * wE);
      }
      const wC = regionWeight("caverns", x, z);
      if (wC > 0.01) {
        tmp.lerp(cCrystal, wC * 0.85);
        tmp.lerp(cCrystalPale, Math.max(0, Math.sin(x * 0.17) * Math.cos(z * 0.15)) * 0.6 * wC);
      }
      const wS = regionWeight("shore", x, z);
      if (wS > 0.01) {
        tmp.lerp(cShore, wS * 0.88);
        const wet = Math.max(0, Math.sin(x * 0.06 + 0.4) * Math.cos(z * 0.055 - 1.2) - 0.56) * 2.2;
        tmp.lerp(cShoreWet, Math.min(1, wet) * wS);
      }
      const wSt = regionWeight("starfall", x, z);
      if (wSt > 0.01) {
        tmp.lerp(cStar, wSt * 0.9);
        tmp.lerp(cStarPale, Math.max(0, Math.sin(x * 0.13 + z * 0.11)) * 0.55 * wSt);
      }
      // Ice: blue-white with grey stone showing through the drifts.
      const wFr = regionWeight("frost", x, z);
      if (wFr > 0.01) {
        tmp.lerp(cFrost, wFr * 0.9);
        const rime = Math.max(0, Math.sin(x * 0.09 + 1.3) * Math.cos(z * 0.075)) * 0.9;
        tmp.lerp(cFrostPale, rime * wFr);
        const rock = Math.max(0, Math.cos(x * 0.05 + z * 0.045) - 0.6) * 2;
        tmp.lerp(cFrostRock, Math.min(1, rock) * wFr * 0.8);
      }
      // Drowned marble: green water staining pale stone.
      const wSu = regionWeight("sunken", x, z);
      if (wSu > 0.01) {
        tmp.lerp(cSunken, wSu * 0.85);
        const stone = Math.max(0, Math.sin(x * 0.07 + z * 0.06)) * 0.8;
        tmp.lerp(cSunkenStone, stone * wSu);
      }
      // Soot and rust: black stone with iron-red seams.
      const wCi = regionWeight("citadel", x, z);
      if (wCi > 0.01) {
        tmp.lerp(cCitadel, wCi * 0.9);
        const rust = Math.max(0, Math.sin(x * 0.11 + z * 0.09 - 1.2)) * 0.8;
        tmp.lerp(cCitadelRust, rust * wCi);
      }
      // Pale gold steps.
      const wZe = regionWeight("zenith", x, z);
      if (wZe > 0.01) {
        tmp.lerp(cZenith, wZe * 0.88);
        tmp.lerp(cZenithPale, Math.max(0, Math.sin(x * 0.08 + z * 0.07)) * 0.7 * wZe);
      }
      colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
      // skirt color (single color attr does the rest)
    }
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 1, metalness: 0, flatShading: false,
      map: groundTexture(), bumpMap: groundBumpTexture(), bumpScale: 0.55,
    });
    const terrain = new THREE.Mesh(geo, mat);
    terrain.receiveShadow = true;
    this.group.add(terrain);
    this.terrain = terrain;

  }

  // Let a gentle wind move the instanced grass and ferns. The sway is small and
  // starts at the root, so nothing lifts off the ground.
  makeWindy(mat, amp) {
    const time = this.windTime;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uWindTime = time;
      shader.vertexShader = `uniform float uWindTime;\n${shader.vertexShader}`.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          float windPhase = instanceMatrix[3][0] * 0.55 + instanceMatrix[3][2] * 0.42;
        #else
          float windPhase = 0.0;
        #endif
        float windSway = sin(uWindTime * 1.55 + windPhase) * ${amp.toFixed(4)} + sin(uWindTime * 2.9 + windPhase * 1.7) * ${(amp * 0.4).toFixed(4)};
        float windLift = max(0.0, transformed.y);
        transformed.x += windSway * windLift;
        transformed.z += windSway * 0.55 * windLift;`,
      );
    };
    mat.customProgramCacheKey = () => `wind-${amp}`;
    return mat;
  }

  nearPlace(x, z, pad = 0) {
    if (Math.hypot(x, z + 6) < 18 + pad) return true;
    if (Math.hypot(x - 1, z - 13) < 9 + pad) return true;
    if (Math.hypot(x - PLACES.pond.x, z - PLACES.pond.z) < 14 + pad) return true;
    if (Math.hypot(x, z + 98) < 10 + pad) return true;
    if (Math.hypot(x, z + 124) < 28 + pad) return true;
    if (Math.hypot(x - PLACES.bigTree.x, z - PLACES.bigTree.z) < 10 + pad) return true;
    if (Math.hypot(x - PLACES.brambles.x, z - PLACES.brambles.z) < 8 + pad) return true;
    if (Math.hypot(x - PLACES.vault.x, z - PLACES.vault.z) < 8 + pad) return true;
    if (waterClearance(x, z) < 3.2 + pad) return true;
    for (const b of PLACES.blooms) if (Math.hypot(x - b.x, z - b.z) < 8 + pad) return true;
    for (const id of OUTER_REGIONS) {
      const w = REGIONS[id].ward;
      if (w && Math.hypot(x - w.x, z - w.z) < 11 + pad) return true;
    }
    return false;
  }

  nearShop(x, z, pad = 6) {
    for (const s of SHOPS) if (Math.hypot(x - s.x, z - s.z) < pad) return true;
    return false;
  }

  buildTrees() {
    const rand = this.rand;
    const spots = [];
    let guard = 0;
    while (spots.length < 268 && guard++ < 6000) {
      const x = (rand() * 2 - 1) * 98;
      const z = -148 + rand() * 176;
      if (pathDistance(x, z) < 6) continue;
      if (this.nearPlace(x, z)) continue;
      if (Math.hypot(x, z + 45) > 100) continue;
      let ok = true;
      for (const s of spots) if (Math.hypot(x - s.x, z - s.z) < 3.4) { ok = false; break; }
      if (!ok) continue;
      spots.push({ x, z, pine: rand() < 0.42, s: 0.8 + rand() * 0.8, rot: rand() * TAU });
    }
    const trunkGeo = new THREE.CylinderGeometry(0.42, 0.62, 1, 16);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5a4632, roughness: 1, flatShading: false });
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, spots.length);
    trunks.castShadow = true;
    trunks.receiveShadow = true;

    const broad = spots.filter((s) => !s.pine);
    const pine = spots.filter((s) => s.pine);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: false });
    const broadGeo = mergeGeometries([
      [0, 0, 0, 1, 0.76, 1],
      [0.56, 0.32, 0.16, 0.62, 0.5, 0.62],
      [-0.5, 0.26, -0.24, 0.56, 0.46, 0.56],
      [0.08, 0.62, -0.08, 0.5, 0.42, 0.5],
    ].map(([x, y, z, sx, sy, sz]) => {
      const g = new THREE.IcosahedronGeometry(1, 2);
      g.scale(sx, sy, sz);
      g.translate(x, y, z);
      return g;
    }));
    const pineGeo = mergeGeometries([
      [0.95, 1.0, 0],
      [0.72, 0.8, 0.5],
      [0.46, 0.62, 0.92],
    ].map(([r, h, base]) => {
      const g = new THREE.ConeGeometry(r, h, 18);
      g.translate(0, base + h / 2, 0);
      return g;
    }));
    const canopies = new THREE.InstancedMesh(broadGeo, leafMat, broad.length);
    const pines = new THREE.InstancedMesh(pineGeo, leafMat, pine.length);
    canopies.castShadow = pines.castShadow = true;

    const dummy = new THREE.Object3D();
    const c = new THREE.Color();
    spots.forEach((s, i) => {
      const h = s.pine ? 6.5 + s.s * 4 : 4.2 + s.s * 3.2;
      const y = heightAt(s.x, s.z);
      dummy.position.set(s.x, y + h / 2, s.z);
      dummy.rotation.set(0, s.rot, 0);
      dummy.scale.set(s.s, h, s.s);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      // collider
      this.addCollider(s.x, s.z, 0.55 + s.s * 0.35);
    });
    broad.forEach((s, i) => {
      const y = heightAt(s.x, s.z);
      const h = 4.2 + s.s * 3.2;
      const w = 2.1 + s.s * 1.7;
      dummy.position.set(s.x, y + h * 0.9, s.z);
      dummy.rotation.set(0, s.rot, 0);
      dummy.scale.set(w * 0.68, w * 0.5, w * 0.68);
      dummy.updateMatrix();
      canopies.setMatrixAt(i, dummy.matrix);
      if (this.rand() < 0.07) c.setHSL(0.1 + this.rand() * 0.04, 0.4 + this.rand() * 0.12, 0.25 + this.rand() * 0.08);
      else c.setHSL(0.27 + (this.rand() - 0.5) * 0.045, 0.3 + this.rand() * 0.1, 0.21 + this.rand() * 0.09);
      canopies.setColorAt(i, c);
    });
    pine.forEach((s, i) => {
      const y = heightAt(s.x, s.z);
      const h = 6.5 + s.s * 4;
      const w = 1.6 + s.s * 1.0;
      dummy.position.set(s.x, y + h * 0.42, s.z);
      dummy.rotation.set(0, s.rot, 0);
      dummy.scale.set(w * 0.78, h * 0.5, w * 0.78);
      dummy.updateMatrix();
      pines.setMatrixAt(i, dummy.matrix);
      c.setHSL(0.31 + (this.rand() - 0.5) * 0.04, 0.28 + this.rand() * 0.1, 0.17 + this.rand() * 0.08);
      pines.setColorAt(i, c);
    });
    for (const m of [trunks, canopies, pines]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      this.group.add(m);
    }
    this.treeCount = spots.length;
  }

  buildUnderstory() {
    const rand = this.rand;
    const dummy = new THREE.Object3D();
    const c = new THREE.Color();

    // grass tufts — three blades, not traffic cones. Four sides, open at the
    // root, is enough for a blade this thin and saves a third of the triangles.
    const grassGeo = mergeGeometries([-1, 0, 1].map((k, i) => {
      const g = new THREE.ConeGeometry(0.024, 0.5, 4, 1, true);
      g.rotateZ(k * 0.3);
      g.rotateX((i - 1) * 0.18);
      g.translate(k * 0.05, 0.235, (i % 2) * 0.03);
      return g;
    }));
    const grassMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: false });
    this.makeWindy(grassMat, 0.075);
    const grass = new THREE.InstancedMesh(grassGeo, grassMat, 1700);
    for (let i = 0; i < 1700; i++) {
      const x = (rand() * 2 - 1) * 92;
      const z = -142 + rand() * 168;
      const y = heightAt(x, z);
      const s = 0.45 + rand() * 0.6;
      dummy.position.set(x, y, z);
      dummy.rotation.set((rand() - 0.5) * 0.18, rand() * TAU, (rand() - 0.5) * 0.18);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      grass.setMatrixAt(i, dummy.matrix);
      c.setHSL(0.25 + rand() * 0.06, 0.3 + rand() * 0.16, 0.2 + rand() * 0.13);
      grass.setColorAt(i, c);
    }
    grass.instanceMatrix.needsUpdate = true;
    if (grass.instanceColor) grass.instanceColor.needsUpdate = true;
    grass.receiveShadow = true;
    this.group.add(grass);

    // ferns — low rosettes that give the floor depth
    const fernParts = [];
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      const g = new THREE.ConeGeometry(0.055, 0.78, 4);
      g.scale(1, 1, 0.38);
      g.rotateZ(Math.PI * 0.56);
      g.rotateY(a);
      g.translate(0, 0.1, 0);
      fernParts.push(g);
    }
    const fernGeo = mergeGeometries(fernParts);
    const fernMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: false });
    this.makeWindy(fernMat, 0.045);
    const ferns = new THREE.InstancedMesh(fernGeo, fernMat, 760);
    for (let i = 0; i < 760; i++) {
      let x = (rand() * 2 - 1) * 88, z = -140 + rand() * 166;
      if (pathDistance(x, z) < 2.7 || Math.hypot(x - 0, z - 4) < 3.8) { i--; continue; }
      const y = heightAt(x, z);
      const s = 0.55 + rand() * 1.05;
      dummy.position.set(x, y + 0.01, z);
      dummy.rotation.set(0, rand() * TAU, 0);
      dummy.scale.set(s, s * (0.75 + rand() * 0.45), s);
      dummy.updateMatrix();
      ferns.setMatrixAt(i, dummy.matrix);
      c.setHSL(0.26 + rand() * 0.05, 0.32 + rand() * 0.14, 0.17 + rand() * 0.1);
      ferns.setColorAt(i, c);
    }
    ferns.instanceMatrix.needsUpdate = true;
    if (ferns.instanceColor) ferns.instanceColor.needsUpdate = true;
    this.group.add(ferns);

    // low bushes / thickets
    const bushGeo = mergeGeometries([
      [0, 0, 0, 1, 0.72, 1], [0.6, 0.18, 0.12, 0.62, 0.52, 0.62], [-0.52, 0.12, -0.1, 0.58, 0.48, 0.58],
    ].map(([x, y, z, sx, sy, sz]) => {
      const g = new THREE.IcosahedronGeometry(1, 2);
      g.scale(sx, sy, sz); g.translate(x, y, z); return g;
    }));
    const bushes = new THREE.InstancedMesh(bushGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: false }), 143);
    const bushAnchors = [[9.4, 4.6], [-6.4, 10.0], [5.8, 4.0], [-6.0, 2.4], [8.4, -1.8], [-8.2, 14.0], [4.9, 17.0], [-5.2, 16.2]];
    for (let i = 0; i < 143; i++) {
      let x = (rand() * 2 - 1) * 88, z = -140 + rand() * 166;
      const anchor = bushAnchors[i];
      if (anchor) { x = anchor[0]; z = anchor[1]; }
      else if (pathDistance(x, z) < 4.4 || this.nearPlace(x, z, 1) || Math.hypot(x, z - 4) < 8) { i--; continue; }
      const y = heightAt(x, z);
      const s = anchor ? 1.0 + rand() * 0.45 : 0.5 + rand() * 0.9;
      dummy.position.set(x, y + s * 0.25, z);
      dummy.rotation.set(0, rand() * TAU, 0);
      dummy.scale.set(s, s * (0.6 + rand() * 0.3), s);
      dummy.updateMatrix();
      bushes.setMatrixAt(i, dummy.matrix);
      c.setHSL(0.27 + rand() * 0.05, 0.3 + rand() * 0.12, 0.16 + rand() * 0.09);
      bushes.setColorAt(i, c);
    }
    bushes.instanceMatrix.needsUpdate = true;
    if (bushes.instanceColor) bushes.instanceColor.needsUpdate = true;
    bushes.castShadow = true;
    this.group.add(bushes);

    // stones marking the worn path edge
    const stoneGeo = new THREE.DodecahedronGeometry(0.28, 0);
    const pathStones = new THREE.InstancedMesh(stoneGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }), 130);
    for (let i = 0; i < 130; i++) {
      const x = (rand() * 2 - 1) * 55, z = 10 - rand() * 122;
      const d = pathDistance(x, z);
      if (d < 2.5 || d > 3.9) { i--; continue; }
      const y = heightAt(x, z);
      dummy.position.set(x, y + 0.025, z);
      dummy.rotation.set(rand() * TAU, rand() * TAU, rand() * TAU);
      dummy.scale.set(0.3 + rand() * 0.42, 0.11 + rand() * 0.12, 0.27 + rand() * 0.36);
      dummy.updateMatrix();
      pathStones.setMatrixAt(i, dummy.matrix);
      c.setHSL(0.12 + rand() * 0.08, 0.05 + rand() * 0.06, 0.3 + rand() * 0.12);
      pathStones.setColorAt(i, c);
    }
    pathStones.instanceMatrix.needsUpdate = true;
    if (pathStones.instanceColor) pathStones.instanceColor.needsUpdate = true;
    this.group.add(pathStones);

    // rocks
    const rockGeo = new THREE.DodecahedronGeometry(1, 0);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x7d8074, roughness: 1, flatShading: true });
    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, 92);
    rocks.castShadow = rocks.receiveShadow = true;
    for (let i = 0; i < 92; i++) {
      const x = (rand() * 2 - 1) * 92;
      const z = -142 + rand() * 168;
      // Keep the old path and the sanctum floor clear: the arena is a fight
      // space, not a place to trip over a boulder.
      if (pathDistance(x, z) < 4 || Math.hypot(x, z + 124) < 28) { i--; continue; }
      const s = 0.35 + rand() * 1.6;
      dummy.position.set(x, heightAt(x, z) + s * 0.35, z);
      dummy.rotation.set(rand() * TAU, rand() * TAU, rand() * TAU);
      dummy.scale.set(s, s * (0.5 + rand() * 0.4), s * (0.7 + rand() * 0.5));
      dummy.updateMatrix();
      rocks.setMatrixAt(i, dummy.matrix);
      // Every rock from waist height up stops a walk. The old cut-off let a
      // mage stroll through the boulders that could not be stepped over.
      if (s > 0.55 && !this.nearShop(x, z)) this.addCollider(x, z, s * 0.85);
      c.setHSL(0.18 + rand() * 0.08, 0.06 + rand() * 0.08, 0.32 + rand() * 0.14);
      rocks.setColorAt(i, c);
    }
    rocks.instanceMatrix.needsUpdate = true;
    if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true;
    this.group.add(rocks);

    // glowing mushrooms
    const shroomCap = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.16, 7, 5, 0, TAU, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x5fd8c0, emissiveIntensity: 0.7, roughness: 0.7 }),
      90,
    );
    const shroomStem = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.04, 0.05, 0.24, 5), new THREE.MeshStandardMaterial({ color: 0xd8d4bc }), 90);
    for (let i = 0; i < 90; i++) {
      const x = (rand() * 2 - 1) * 88;
      const z = -140 + rand() * 164;
      const y = heightAt(x, z);
      const s = 0.7 + rand() * 1.5;
      dummy.position.set(x, y + 0.24 * s, z);
      dummy.rotation.set(0, rand() * TAU, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      shroomStem.setMatrixAt(i, dummy.matrix);
      dummy.position.set(x, y + 0.24 * s + 0.14 * s, z);
      dummy.scale.set(s, s * 0.8, s);
      dummy.updateMatrix();
      shroomCap.setMatrixAt(i, dummy.matrix);
      c.setHSL(0.44 + rand() * 0.08, 0.5, 0.5 + rand() * 0.2);
      shroomCap.setColorAt(i, c);
    }
    shroomStem.instanceMatrix.needsUpdate = true;
    shroomCap.instanceMatrix.needsUpdate = true;
    if (shroomCap.instanceColor) shroomCap.instanceColor.needsUpdate = true;
    this.group.add(shroomStem, shroomCap);

    // glade flowers — tiny clustered blooms with stems, never floating confetti
    const FLOWERS = 84;
    const flowerGeo = new THREE.IcosahedronGeometry(0.038, 0);
    flowerGeo.scale(1, 0.65, 1);
    const flowerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x2a1c0c, emissiveIntensity: 0.08, roughness: 0.95 });
    const flowers = new THREE.InstancedMesh(flowerGeo, flowerMat, FLOWERS);
    const stems = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.006, 0.01, 0.12, 4), new THREE.MeshStandardMaterial({ color: 0x4b6438, roughness: 1 }), FLOWERS);
    const flowerCols = [0xf4deb2, 0xe8cfa4, 0xf8e6c0, 0xd6c0e8, 0xefc9ae, 0xe9d9ae];
    const clusters = [[-7.2, -2.2, 4.8], [6.8, 2.2, 4.2], [-8.4, -6.5, 4.0], [4.8, -10.5, 4.4], [-13.5, -3.5, 3.8], [-11.8, 1.8, 3.2], [10.5, -4.6, 3.4]];
    for (let i = 0; i < FLOWERS; i++) {
      const c = clusters[i % clusters.length];
      const a = rand() * TAU, r = Math.sqrt(rand()) * c[2];
      const x = PLACES.shrine.x + c[0] + Math.cos(a) * r;
      const z = PLACES.shrine.z + c[1] + Math.sin(a) * r * 0.9;
      const y = heightAt(x, z);
      const s = 0.5 + rand() * 0.4;
      const lean = (rand() - 0.5) * 0.18;
      dummy.position.set(x, y + 0.06 * s, z);
      dummy.rotation.set(lean, rand() * TAU, lean * 0.6);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      stems.setMatrixAt(i, dummy.matrix);
      dummy.position.set(x, y + 0.125 * s, z);
      dummy.rotation.set(rand() * 0.4, rand() * TAU, rand() * 0.4);
      const bs = 0.55 + rand() * 0.5;
      dummy.scale.set(bs, bs, bs);
      dummy.updateMatrix();
      flowers.setMatrixAt(i, dummy.matrix);
      flowers.setColorAt(i, new THREE.Color(flowerCols[Math.floor(rand() * flowerCols.length)]));
    }
    stems.instanceMatrix.needsUpdate = true;
    flowers.instanceMatrix.needsUpdate = true;
    if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
    stems.receiveShadow = true;
    this.group.add(stems, flowers);

    // fallen logs
    const logMat = new THREE.MeshStandardMaterial({ color: 0x4e3d2b, roughness: 1, flatShading: true });
    for (let i = 0; i < 12; i++) {
      const x = (rand() * 2 - 1) * 80, z = -130 + rand() * 140;
      if (pathDistance(x, z) < 6 || this.nearPlace(x, z, 2)) continue;
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.42, 2.4 + rand() * 2.6, 6), logMat);
      log.position.set(x, heightAt(x, z) + 0.35, z);
      log.rotation.set(Math.PI / 2 + (rand() - 0.5) * 0.2, rand() * TAU, 0);
      log.castShadow = true;
      this.group.add(log);
    }
  }

  buildPond() {
    const { x, z } = PLACES.pond;
    // Sits a little lower and a little inside the bank, so the water never
    // floats out past the low rim as a pale sheet.
    const y = heightAt(x, z) + 0.22;
    const group = new THREE.Group();
    group.position.set(x, y, z);
    group.scale.set(0.93, 1, 0.93);
    this.group.add(group);

    const pondMap = tiled(waterTexture(), 3, 3);
    const pondBump = tiled(waterBumpTexture(), 4, 4);
    const water = new THREE.Mesh(
      new THREE.CircleGeometry(8.6, 48),
      new THREE.MeshStandardMaterial({
        map: pondMap, bumpMap: pondBump, bumpScale: 0.34,
        color: 0x8fe0da, roughness: 0.07, metalness: 0.36, envMapIntensity: 1.5,
        transparent: true, opacity: 0.87,
      }),
    );
    water.rotation.x = -Math.PI / 2;
    group.add(water);
    this.water = water;
    this.waterBaseY = y;
    this.pondMap = pondMap;
    this.pondBump = pondBump;

    // A thin foam line inside the rim softens where the water meets the bank.
    const pondFoam = new THREE.Mesh(
      new THREE.RingGeometry(8.0, 8.62, 64, 1),
      new THREE.MeshBasicMaterial({ map: tiled(foamTexture(), 7, 1.2), color: 0xe6fbf6, transparent: true, opacity: 0.22, depthWrite: false }),
    );
    pondFoam.rotation.x = -Math.PI / 2;
    pondFoam.position.y = 0.025;
    pondFoam.renderOrder = 3;
    group.add(pondFoam);
    const deep = new THREE.Mesh(new THREE.CircleGeometry(9.4, 40), new THREE.MeshStandardMaterial({ color: 0x103c44, roughness: 1, transparent: true, opacity: 0.56 }));
    deep.rotation.x = -Math.PI / 2;
    deep.position.y = -0.06;
    group.add(deep);

    const padMat = new THREE.MeshStandardMaterial({ color: 0x4d8a4a, roughness: 0.8, flatShading: true });
    for (let i = 0; i < 9; i++) {
      const a = this.rand() * TAU, r = 1.4 + this.rand() * 3.8;
      const pad = new THREE.Mesh(new THREE.CircleGeometry(0.5 + this.rand() * 0.5, 9), padMat);
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(Math.cos(a) * r, 0.02, Math.sin(a) * r);
      group.add(pad);
      if (this.rand() > 0.5) {
        const lotus = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.16, 6), new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffd8a0, emissiveIntensity: 1.1 }));
        lotus.position.set(pad.position.x, 0.1, pad.position.z);
        group.add(lotus);
      }
    }
    const reedMat = new THREE.MeshStandardMaterial({ color: 0x6f8a4a, roughness: 1 });
    for (let i = 0; i < 26; i++) {
      const a = this.rand() * TAU;
      const r = 8.2 + this.rand() * 1.6;
      const reed = new THREE.Mesh(new THREE.ConeGeometry(0.045, 1 + this.rand() * 0.9, 4), reedMat);
      reed.position.set(Math.cos(a) * r, 0.4, Math.sin(a) * r);
      reed.rotation.z = (this.rand() - 0.5) * 0.25;
      group.add(reed);
    }
    // Kept inside the water disc and above the swell, so the glow never floats
    // out over the low bank as a pale sheet.
    const glow = new THREE.Mesh(new THREE.CircleGeometry(8.2, 36), new THREE.MeshBasicMaterial({ color: 0x8ff0e0, transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false }));
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.065;
    group.add(glow);
    this.pondGlow = glow;
    this.addCollider(x, z, 0); // placeholder (no block: pond is walkable)
  }

  /* ---------- stream, river, lake, waterfall ---------- */
  buildWater() {
    this.flows = [];
    const waterTex = waterTexture();
    const waterBump = waterBumpTexture();

    const ribbon = (body, tint, opacity, speed, vScale, lift) => {
      const curve = new THREE.CatmullRomCurve3(body.points.map((p) => new THREE.Vector3(p.x, p.y, p.z)));
      const n = 160;
      const pts = curve.getPoints(n);
      const pos = [], uv = [], idx = [];
      // The surface rides on the carved bed, may only ever run downhill, and
      // widens until it actually touches the bank instead of hovering over it.
      let level = Infinity;
      for (let i = 0; i <= n; i++) {
        const p = pts[i];
        level = Math.min(level, heightAt(p.x, p.z) + lift);
        const y = level;
        const a = pts[Math.max(0, i - 1)];
        const b = pts[Math.min(n, i + 1)];
        let tx = b.x - a.x, tz = b.z - a.z;
        const len = Math.hypot(tx, tz) || 1;
        tx /= len; tz /= len;
        const nx = -tz, nz = tx;
        let half = body.halfWidth * 0.75;
        const reach = body.halfWidth * 1.45;
        for (let step = 0.4; step <= reach; step += 0.4) {
          const hl = heightAt(p.x + nx * step, p.z + nz * step);
          const hr = heightAt(p.x - nx * step, p.z - nz * step);
          half = step;
          if (hl > y - 0.02 || hr > y - 0.02) break;
        }
        // Drop each edge onto its own bank: where the channel is wide the water
        // otherwise hangs above the grass as a glassy lip.
        const yL = Math.min(y, heightAt(p.x + nx * half, p.z + nz * half) + 0.03);
        const yR = Math.min(y, heightAt(p.x - nx * half, p.z - nz * half) + 0.03);
        pos.push(p.x + nx * half, yL, p.z + nz * half);
        pos.push(p.x - nx * half, yR, p.z - nz * half);
        const v = (i / n) * vScale;
        uv.push(0, v, 1, v);
        if (i < n) {
          // wind the surface so its front face is up; the old order left the
          // ribbon's good side underneath, so the water only lit correctly
          // because it was double-sided
          const k = i * 2;
          idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      const map = tiled(waterTex, 1.8, 1);
      const bump = tiled(waterBump, 2.4, 6);
      const mat = new THREE.MeshStandardMaterial({
        map, bumpMap: bump, bumpScale: 0.3,
        color: tint, transparent: true, opacity,
        roughness: 0.09, metalness: 0.34, envMapIntensity: 1.35,
        side: THREE.DoubleSide, depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.renderOrder = 2;
      this.group.add(mesh);
      this.flows.push({ map, speed, bump, bumpSpeed: speed * 0.55 });
      return mesh;
    };

    this.riverMesh = ribbon(WATER.river, 0x96e2dc, 0.84, 0.5, 18, 0.44);
    this.streamMesh = ribbon(WATER.stream, 0x96e2dc, 0.8, 0.85, 12, 0.32);

    // lake
    const lakeMap = tiled(waterTex, 9, 9);
    const lakeBump = tiled(waterBump, 12, 12);
    const lakeMat = new THREE.MeshStandardMaterial({
      map: lakeMap, bumpMap: lakeBump, bumpScale: 0.34,
      color: 0x8fe0da, transparent: true, opacity: 0.88,
      roughness: 0.06, metalness: 0.4, envMapIntensity: 1.6, depthWrite: false,
    });
    const lakeY = WATER.lake.level;
    this.lakeY = lakeY;
    // A dark bed under the shallow surface gives the lake depth in the middle.
    const deepLake = new THREE.Mesh(
      new THREE.CircleGeometry(WATER.lake.r - 1.2, 64),
      new THREE.MeshBasicMaterial({ color: 0x0c3a44, transparent: true, opacity: 0.42, depthWrite: false }),
    );
    deepLake.rotation.x = -Math.PI / 2;
    deepLake.position.set(WATER.lake.x, lakeY - 0.05, WATER.lake.z);
    this.group.add(deepLake);
    const lake = new THREE.Mesh(new THREE.CircleGeometry(WATER.lake.r, 72), lakeMat);
    lake.rotation.x = -Math.PI / 2;
    lake.position.set(WATER.lake.x, lakeY, WATER.lake.z);
    lake.renderOrder = 2;
    this.group.add(lake);
    this.lakeMesh = lake;
    this.flows.push({ map: lakeMap, speed: 0.05, bump: lakeBump, bumpSpeed: 0.022 });

    // A soft foam line where the water meets the bank, so the disc's edge
    // reads as a shoreline instead of a cut circle.
    const shoreFoam = new THREE.Mesh(
      new THREE.RingGeometry(WATER.lake.r - 2.1, WATER.lake.r - 0.05, 96, 1),
      new THREE.MeshBasicMaterial({
        map: tiled(foamTexture(), 8, 1.5), color: 0xdff6f2,
        transparent: true, opacity: 0.24, depthWrite: false,
      }),
    );
    shoreFoam.rotation.x = -Math.PI / 2;
    shoreFoam.position.set(WATER.lake.x, lakeY + 0.02, WATER.lake.z);
    shoreFoam.renderOrder = 3;
    this.group.add(shoreFoam);

    // lily pads and reeds on the lake
    const padMat = new THREE.MeshStandardMaterial({ color: 0x4d8a4a, roughness: 0.85, flatShading: true });
    for (let i = 0; i < 26; i++) {
      const a = this.rand() * TAU, r = 3 + this.rand() * 16;
      const pad = new THREE.Mesh(new THREE.CircleGeometry(0.45 + this.rand() * 0.6, 9), padMat);
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(WATER.lake.x + Math.cos(a) * r, lakeY + 0.03, WATER.lake.z + Math.sin(a) * r);
      this.group.add(pad);
    }
    const reedMat = new THREE.MeshStandardMaterial({ color: 0x6f8a4a, roughness: 1 });
    for (let i = 0; i < 46; i++) {
      const a = this.rand() * TAU;
      const r = WATER.lake.r - 0.6 + this.rand() * 2.4;
      const reed = new THREE.Mesh(new THREE.ConeGeometry(0.05, 1 + this.rand() * 1.3, 4), reedMat);
      reed.position.set(WATER.lake.x + Math.cos(a) * r, lakeY + 0.45, WATER.lake.z + Math.sin(a) * r);
      reed.rotation.z = (this.rand() - 0.5) * 0.25;
      this.group.add(reed);
    }
    // small stone isle
    const isleX = WATER.lake.x + 4, isleZ = WATER.lake.z - 3;
    const isle = new THREE.Mesh(
      new THREE.DodecahedronGeometry(3.1, 0),
      new THREE.MeshStandardMaterial({ color: 0x6b7361, roughness: 1, flatShading: true }),
    );
    isle.position.set(isleX, lakeY - 0.95, isleZ);
    isle.scale.set(1.2, 0.55, 1);
    this.group.add(isle);
    this.addCollider(isleX, isleZ, 3.0);

    // the spring cliff and its fall into the head of the river
    const sx = WATER.spring.x;
    const sz = WATER.spring.z;
    const top = WATER.spring.top;
    const bedY = heightAt(WATER.river.points[0].x, WATER.river.points[0].z) + 0.44;
    const fallTex = waterfallTexture();
    for (let i = 0; i < 2; i++) {
      const map = tiled(fallTex, 1, 1);
      const sheet = new THREE.Mesh(
        new THREE.PlaneGeometry(3.6 - i * 0.7, top - bedY + 0.3),
        new THREE.MeshBasicMaterial({ map, color: 0xdffcff, transparent: true, opacity: 0.78 - i * 0.18, depthWrite: false, side: THREE.DoubleSide }),
      );
      sheet.position.set(sx, bedY + (top - bedY) / 2, sz + 0.55 + i * 0.3);
      this.group.add(sheet);
      this.flows.push({ map, speed: 1.4 + i * 0.3 });
    }
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x6a7062, roughness: 1, flatShading: true });
    for (let i = 0; i < 8; i++) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.3 + this.rand() * 1.6, 0), rockMat);
      rock.position.set(sx + (this.rand() - 0.5) * 6.4, 2.9 + this.rand() * 2.6, sz - 1.5 - this.rand() * 2.4);
      rock.rotation.set(this.rand() * TAU, this.rand() * TAU, this.rand() * TAU);
      rock.castShadow = true;
      this.group.add(rock);
    }
    const lip = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.45, 1.8), rockMat);
    lip.position.set(sx, top, sz - 0.35);
    lip.castShadow = true;
    this.group.add(lip);
    this.addCollider(sx, sz - 1.1, 2.6);

    const foam = new THREE.Mesh(
      new THREE.CircleGeometry(1.8, 24),
      new THREE.MeshBasicMaterial({ map: tiled(foamTexture(), 2, 2), color: 0xeaffff, transparent: true, opacity: 0.5, depthWrite: false }),
    );
    foam.rotation.x = -Math.PI / 2;
    foam.position.set(sx, bedY + 0.03, sz + 0.9);
    this.group.add(foam);
    this.fallFoam = foam;

    const mist = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xdff8ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.2 }));
    mist.position.set(sx, bedY + 0.9, sz + 0.8);
    mist.scale.set(10, 7, 1);
    this.group.add(mist);
    this.fallMist = mist;
  }

  buildShrine() {
    const { x, z } = PLACES.shrine;
    const g = new THREE.Group();
    g.position.set(x, heightAt(x, z) + 0.02, z);
    this.group.add(g);

    const stone = new THREE.MeshStandardMaterial({ color: 0x8b7f69, roughness: 1, flatShading: true, map: tiled(stoneTexture(), 3, 3) });
    const stoneDark = new THREE.MeshStandardMaterial({ color: 0x635c4c, roughness: 1, flatShading: true, map: tiled(stoneTexture(), 2, 2) });
    const moss = new THREE.MeshStandardMaterial({ color: 0x5d7442, roughness: 1, flatShading: true });
    const gold = new THREE.MeshStandardMaterial({ color: 0xd9b779, emissive: 0x5a3d16, emissiveIntensity: 0.24, metalness: 0.38, roughness: 0.55 });
    const bronze = new THREE.MeshStandardMaterial({ color: 0x4c4434, roughness: 0.8, metalness: 0.3, flatShading: true });

    const base = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 7.1, 0.24, 18), stoneDark);
    base.position.y = 0.05; base.receiveShadow = true; g.add(base);
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(5.95, 5.95, 0.12, 18), stone);
    floor.position.y = 0.19; floor.receiveShadow = true; g.add(floor);
    // worn stone ring, laid slab by slab
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      const tile = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.09, 2.1), i % 3 === 0 ? stoneDark : stone);
      tile.position.set(Math.cos(a) * 4.72, 0.25, Math.sin(a) * 4.72);
      tile.rotation.y = -a;
      tile.receiveShadow = true;
      g.add(tile);
      if (i % 4 === 1) {
        const patch = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42 + this.rand() * 0.18, 0), moss);
        patch.position.set(Math.cos(a) * 4.9, 0.28, Math.sin(a) * 4.9);
        patch.scale.set(1.2, 0.16, 1.1);
        g.add(patch);
      }
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(4.69, 0.028, 4, 44), gold);
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.3; g.add(ring);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.02, 4, 36), gold);
    ring2.rotation.x = -Math.PI / 2; ring2.position.y = 0.3; g.add(ring2);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.2;
      const mark = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.25, 6), gold);
      mark.rotation.x = -Math.PI / 2; mark.position.set(Math.cos(a) * 3.78, 0.305, Math.sin(a) * 3.78);
      g.add(mark);
    }
    // low entry steps
    for (let i = 0; i < 3; i++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(5.8 - i * 0.7, 0.12, 0.52), i === 1 ? stone : stoneDark);
      step.position.set(0, 0.05 + i * 0.02, 6.35 - i * 0.48);
      step.receiveShadow = true;
      g.add(step);
    }

    // pillars
    for (const [px, pz, hgt] of [[-5.3, 3.6, 2.4], [5.3, 3.6, 2.1], [-4.7, -3.6, 4.2], [4.7, -3.6, 4.6]]) {
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.86, 0.26, 8), stoneDark);
      foot.position.set(px, 0.3, pz); foot.receiveShadow = true; g.add(foot);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.57, hgt, 8), stone);
      col.position.set(px, 0.42 + hgt / 2, pz);
      col.castShadow = true; col.receiveShadow = true;
      g.add(col);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.022, 4, 12), gold);
      collar.rotation.x = Math.PI / 2; collar.position.set(px, 0.42 + hgt * 0.66, pz); g.add(collar);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.5, 0.2, 8), stone);
      cap.position.set(px, 0.42 + hgt + 0.08, pz); cap.castShadow = true; g.add(cap);
      const mossCap = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.67, 0.09, 8), moss);
      mossCap.position.set(px, 0.42 + hgt + 0.21, pz); g.add(mossCap);
      for (let k = 0; k < 3; k++) {
        const a = this.rand() * TAU;
        const patch = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18 + this.rand() * 0.12, 0), moss);
        patch.position.set(px + Math.cos(a) * 0.5, 0.75 + this.rand() * (hgt - 0.6), pz + Math.sin(a) * 0.5);
        patch.scale.set(1, 0.24, 0.9);
        g.add(patch);
      }
      // weathered seams and roots
      for (let s = 1; s < 4; s++) {
        const seam = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.015, 4, 12), stoneDark);
        seam.rotation.x = Math.PI / 2; seam.position.set(px, 0.42 + (hgt * s) / 4, pz); g.add(seam);
      }
      const root = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.7, 5), moss);
      root.position.set(px + 0.45, 0.9, pz - 0.1); root.rotation.z = 0.5; g.add(root);
      // creeping vines
      for (let v = 0; v < 2; v++) {
        const vine = new THREE.Mesh(new THREE.TorusGeometry(0.5 + v * 0.035, 0.022, 4, 12, Math.PI * 1.35), moss);
        vine.position.set(px, 0.7 + v * 1.15, pz);
        vine.rotation.set(Math.PI / 2, 0.35 + v * 1.4, 0.2);
        g.add(vine);
      }
      this.addCollider(PLACES.shrine.x + px, PLACES.shrine.z + pz, 0.72);
    }
    // arch
    for (const s of [-1, 1]) {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.56, 5.2, 8), stone);
      shaft.position.set(s * 2.9, 2.85, -7.2); shaft.castShadow = true; g.add(shaft);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.55, 0.22, 8), stoneDark);
      cap.position.set(s * 2.9, 5.5, -7.2); g.add(cap);
      const vine = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.022, 4, 12, Math.PI * 1.1), moss);
      vine.position.set(s * 2.9, 1.9, -7.2); vine.rotation.set(Math.PI / 2, 0.6, 0.1); g.add(vine);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.72, 1.0), stoneDark);
    lintel.position.set(0, 5.95, -7.2); lintel.castShadow = true; g.add(lintel);
    const crest = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.055, 4, 18, Math.PI), gold);
    crest.position.set(0, 5.6, -6.68); g.add(crest);
    const hanging = [];
    for (let i = 0; i < 7; i++) {
      const len = 0.7 + this.rand() * 2.2;
      const vine = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.01, len, 4), moss);
      vine.position.set(-2.4 + i * 0.8, 5.6 - len / 2, -6.8);
      g.add(vine);
      hanging.push(vine);
    }
    const sigil = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.56, 6), gold);
    sigil.position.set(0, 5.5, -6.66); g.add(sigil);
    this.shrineSigil = sigil;
    this.addCollider(PLACES.shrine.x - 2.6, PLACES.shrine.z - 7.2, 0.8);
    this.addCollider(PLACES.shrine.x + 2.6, PLACES.shrine.z - 7.2, 0.8);

    // altar
    const altarStep = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 2.0), stone);
    altarStep.position.set(0, 0.34, -6.2); altarStep.receiveShadow = true; g.add(altarStep);
    const altar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 1.1), stoneDark);
    altar.position.set(0, 0.82, -6.2); altar.castShadow = true; g.add(altar);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.32, 0.28, 8), gold);
    bowl.position.set(0, 1.27, -6.2); g.add(bowl);
    const flame = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 0), new THREE.MeshStandardMaterial({ color: 0xfff0c0, emissive: 0xffc870, emissiveIntensity: 3 }));
    flame.position.set(0, 1.48, -6.2); g.add(flame);
    const fGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffd890, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.7 }));
    fGlow.position.set(0, 1.48, -6.2); fGlow.scale.setScalar(3); g.add(fGlow);
    this.altarFlame = flame;
    this.addCollider(PLACES.shrine.x, PLACES.shrine.z - 6.2, 1.1);

    // braziers
    for (const [px, pz] of [[-5.6, 1.8], [5.6, 1.8]]) {
      const b = createBrazier(1.15);
      b.group.position.set(px, 0.27, pz);
      b.group.rotation.y = Math.PI;
      g.add(b.group);
      this.braziers.push(b);
    }

    // floating rune shards
    this.runeShards = new THREE.Group();
    this.runeShards.position.set(0, 3.2, -4.5);
    g.add(this.runeShards);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), new THREE.MeshStandardMaterial({ color: 0xffe6b0, emissive: 0xe0b060, emissiveIntensity: 1.6, roughness: 0.4 }));
      shard.position.set(Math.cos(a) * 2.6, Math.sin(i * 1.7) * 0.5, Math.sin(a) * 1.9);
      shard.userData = { a, base: shard.position.y, speed: 0.3 + this.rand() * 0.3 };
      this.runeShards.add(shard);
    }

    // bronze welcome lanterns
    // central earth sigil
    const glyph = new THREE.Group();
    glyph.position.set(0, 0.31, 0);
    g.add(glyph);
    const glyphMat = new THREE.MeshStandardMaterial({ color: 0x8f7a50, emissive: 0x2a1d0c, emissiveIntensity: 0.25, roughness: 0.8 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.01, 1.75), glyphMat);
      spoke.position.set(Math.cos(a) * 0.88, 0, Math.sin(a) * 0.88);
      spoke.rotation.y = -a;
      glyph.add(spoke);
    }
    const glyphRing = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.035, 4, 40), glyphMat);
    glyphRing.rotation.x = -Math.PI / 2; glyph.add(glyphRing);
    const glyphEye = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.5, 6), glyphMat);
    glyphEye.rotation.x = -Math.PI / 2; glyph.add(glyphEye);

    for (const [px, pz] of [[-6.4, 5.4], [6.4, 5.4]]) {
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.16, 6), bronze);
      foot.position.set(px, 0.28, pz); g.add(foot);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 2.5, 6), bronze);
      post.position.set(px, 0.36 + 1.25, pz); g.add(post);
      const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.34, 6, 1, true), bronze);
      cage.position.set(px, 2.9, pz); g.add(cage);
      const lamp = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 0), new THREE.MeshStandardMaterial({ color: 0xfff2c8, emissive: 0xffc070, emissiveIntensity: 2.2, roughness: 0.4 }));
      lamp.position.set(px, 2.9, pz); g.add(lamp);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.14, 6), bronze);
      roof.position.set(px, 3.12, pz); g.add(roof);
      const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffcb86, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.46 }));
      gl.position.copy(lamp.position); gl.scale.setScalar(1.4); g.add(gl);
    }
  }

  buildBigTree() {
    const { x, z } = PLACES.bigTree;
    const y = heightAt(x, z);
    const g = new THREE.Group();
    g.position.set(x, y - 0.4, z);
    this.group.add(g);
    const bark = new THREE.MeshStandardMaterial({ color: 0x54402c, roughness: 1, flatShading: true });
    const barkDark = new THREE.MeshStandardMaterial({ color: 0x3c2d20, roughness: 1, flatShading: true });
    const leaf = new THREE.MeshStandardMaterial({ color: 0x477a46, roughness: 1, flatShading: true });
    const leaf2 = new THREE.MeshStandardMaterial({ color: 0x5d9250, roughness: 1, flatShading: true });

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 3.3, 15, 9), bark);
    trunk.position.y = 7.5; trunk.castShadow = true; g.add(trunk);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + 0.3;
      const root = new THREE.Mesh(new THREE.ConeGeometry(0.8, 4.6, 5), barkDark);
      root.position.set(Math.cos(a) * 2.6, 1.1, Math.sin(a) * 2.6);
      root.rotation.set(Math.cos(a) * 0.9, 0, -Math.sin(a) * 0.9);
      root.castShadow = true;
      g.add(root);
    }
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(4.2 + this.rand() * 2.4, 0), i % 2 ? leaf : leaf2);
      blob.position.set(Math.cos(a) * (4 + this.rand() * 3), 15 + this.rand() * 3.5, Math.sin(a) * (4 + this.rand() * 3));
      blob.scale.set(1.15, 0.7, 1.15);
      blob.castShadow = true;
      g.add(blob);
    }
    // hanging vines
    const vineMat = new THREE.MeshStandardMaterial({ color: 0x6a8a48, roughness: 1 });
    for (let i = 0; i < 10; i++) {
      const a = this.rand() * TAU;
      const len = 3 + this.rand() * 5;
      const vine = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.02, len, 4), vineMat);
      vine.position.set(Math.cos(a) * 4.6, 12 - len / 2, Math.sin(a) * 4.6);
      g.add(vine);
    }
    // glowing hollow
    const hollow = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), new THREE.MeshStandardMaterial({ color: 0x9fffe0, emissive: 0x6fd8b0, emissiveIntensity: 1.6, transparent: true, opacity: 0.85 }));
    hollow.position.set(0, 4.4, 2.6);
    g.add(hollow);
    const hg = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0x8ff0d0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.5 }));
    hg.position.copy(hollow.position); hg.scale.setScalar(3); g.add(hg);
    this.addCollider(x, z, 3.2);
  }

  buildGate() {
    const { x, z } = PLACES.gate;
    const y = heightAt(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    this.group.add(g);
    const stone = new THREE.MeshStandardMaterial({ color: 0x7c7d6c, roughness: 1, flatShading: true });
    const dark = new THREE.MeshStandardMaterial({ color: 0x555a4e, roughness: 1, flatShading: true });
    const runeMat = new THREE.MeshStandardMaterial({ color: 0xd8b878, emissive: 0x8a6a28, emissiveIntensity: 0.8, metalness: 0.4, roughness: 0.55 });

    for (const s of [-1, 1]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(2.0, 10.5, 2.0), stone);
      col.position.set(s * 5.2, 5.25, 0);
      col.castShadow = true; col.receiveShadow = true;
      g.add(col);
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.8, 2.6), dark);
      base.position.set(s * 5.2, 0.4, 0); g.add(base);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.7, 2.4), dark);
      cap.position.set(s * 5.2, 10.6, 0); g.add(cap);
      for (let i = 0; i < 3; i++) {
        const glyph = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.26, 5), runeMat);
        glyph.position.set(s * 5.2, 2.6 + i * 2.2, 1.02);
        g.add(glyph);
      }
      this.addCollider(x + s * 5.2, z, 1.5);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(13.4, 1.5, 2.4), dark);
    lintel.position.set(0, 10.9, 0); lintel.castShadow = true; g.add(lintel);
    const crest = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.25, 6), runeMat);
    crest.position.set(0, 11.0, 1.25); g.add(crest);

    // barrier
    const barrierGroup = new THREE.Group();
    g.add(barrierGroup);
    const barrierMat = new THREE.MeshBasicMaterial({ color: 0x9a6cff, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const barrier = new THREE.Mesh(new THREE.PlaneGeometry(26, 9.4), barrierMat);
    barrier.position.set(0, 4.9, 0);
    barrierGroup.add(barrier);
    const strandMat = new THREE.MeshBasicMaterial({ color: 0xd0b0ff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < 9; i++) {
      const strand = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 9.2, 4), strandMat);
      strand.position.set((i / 8 - 0.5) * 24.4, 4.8, 0.05);
      barrierGroup.add(strand);
    }
    const bg = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xa070ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.35 }));
    bg.position.set(0, 5, 0); bg.scale.set(30, 11, 1); barrierGroup.add(bg);

    // The seal is a ring, not just the arch. Wrap the same violet curtain and
    // strands round the whole sanctum so the boundary is seen on every side.
    const arenaPlace = PLACES.arena;
    const sealRingR = Math.hypot(x - arenaPlace.x, z - arenaPlace.z);
    const sealRing = sealRingWall(arenaPlace, sealRingR, 9.2, barrierMat, 0xd0b0ff, 96);
    sealRing.position.set(arenaPlace.x - x, heightAt(arenaPlace.x, arenaPlace.z) - y, arenaPlace.z - z);
    barrierGroup.add(sealRing);
    this.gateGroup = g;
    this.gateBarrier = barrierGroup;
    this.gateBarrierPanel = barrier;
    this.gateBlock = { x, z, r: 4.2, active: () => !this.gateOpen };
    this.blockers.push(this.gateBlock);
    // The seal is a ring of corruption around the sanctum, not a fence just
    // around the arch. The ring passes through the gate, so a mage who walks
    // round the columns meets the same seal and still needs the blooms.
    const arena = PLACES.arena;
    const ringR = Math.hypot(x - arena.x, z - arena.z);
    const stepA = 2.6 / ringR;
    this.sealBlocks = [];
    for (let a = 0; a < TAU; a += stepA) {
      const b = {
        x: arena.x + Math.cos(a) * ringR, z: arena.z + Math.sin(a) * ringR,
        r: 1.6, active: () => !this.gateOpen,
      };
      this.sealBlocks.push(b);
      this.blockers.push(b);
    }
    this.gateRuneMat = runeMat;
  }

  buildArena() {
    const { x, z } = PLACES.arena;
    const y = heightAt(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    this.group.add(g);
    const stone = new THREE.MeshStandardMaterial({ color: 0x847b66, roughness: 1, flatShading: true, map: tiled(stoneTexture(), 4, 4) });
    const dark = new THREE.MeshStandardMaterial({ color: 0x5c5749, roughness: 1, flatShading: true, map: tiled(stoneTexture(), 6, 6) });
    const moss = new THREE.MeshStandardMaterial({ color: 0x556d3e, roughness: 1, flatShading: true });
    const rune = new THREE.MeshStandardMaterial({ color: 0xa89060, emissive: 0x32230f, emissiveIntensity: 0.18, metalness: 0.3, roughness: 0.7 });

    const floor = new THREE.Mesh(new THREE.CylinderGeometry(24, 24.5, 0.3, 32), dark);
    floor.position.y = -0.13; floor.receiveShadow = true; g.add(floor);
    for (let i = 0; i < 2; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(8 + i * 9, 0.045, 4, 64), i === 0 ? moss : stone);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.02;
      g.add(ring);
    }
    // cracked radial seams
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.18;
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.025, 18 + this.rand() * 3), dark);
      line.position.set(Math.cos(a) * 10.5, 0.015, Math.sin(a) * 10.5);
      line.rotation.y = -a + Math.PI / 2;
      g.add(line);
    }
    // broken slabs and moss between the circles
    for (let i = 0; i < 18; i++) {
      const a = this.rand() * TAU, r = 4 + this.rand() * 17;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(1.1 + this.rand() * 1.6, 0.05, 0.7 + this.rand()), i % 4 === 0 ? moss : stone);
      slab.position.set(Math.cos(a) * r, 0.015, Math.sin(a) * r);
      slab.rotation.y = this.rand() * TAU;
      slab.receiveShadow = true;
      g.add(slab);
    }
    // standing stones
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.4;
      const h = 4 + this.rand() * 5;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.1, h, 7), i % 3 === 0 ? moss : stone);
      col.position.set(Math.cos(a) * 23, h / 2, Math.sin(a) * 23);
      col.rotation.z = (this.rand() - 0.5) * 0.16;
      col.castShadow = true;
      g.add(col);
      if (i % 3 !== 0) {
        const cap = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), i % 2 ? moss : stone);
        cap.position.set(Math.cos(a) * 23 + 0.1, h - 0.2, Math.sin(a) * 23);
        cap.scale.set(1.25, 0.3, 1.05);
        cap.rotation.y = this.rand() * TAU;
        g.add(cap);
      } else {
        const chip = new THREE.Mesh(new THREE.DodecahedronGeometry(0.7, 0), stone);
        chip.position.set(Math.cos(a) * 23 + 0.3, h + 0.1, Math.sin(a) * 23);
        chip.scale.set(1.2, 0.45, 1);
        chip.rotation.set(0.3, this.rand() * TAU, 0.2);
        g.add(chip);
      }
      const mossPatch = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), moss);
      mossPatch.position.set(Math.cos(a) * 23 - 0.55, 1.1 + this.rand() * (h - 2), Math.sin(a) * 23 + 0.4);
      mossPatch.scale.set(0.6, 1.4, 0.45);
      g.add(mossPatch);
      this.addCollider(x + Math.cos(a) * 23, z + Math.sin(a) * 23, 1.1);
    }
    // fallen column drums
    for (let i = 0; i < 7; i++) {
      const a = this.rand() * TAU, r = 17.5 + this.rand() * 4;
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.65 + this.rand() * 0.2, 0.7, 2.6 + this.rand() * 2.2, 7), i % 2 ? stone : moss);
      drum.position.set(Math.cos(a) * r, 0.55, Math.sin(a) * r);
      drum.rotation.set(Math.PI / 2, 0, a + (this.rand() - 0.5) * 0.5);
      drum.castShadow = true;
      g.add(drum);
    }
    // central seal
    const seal = new THREE.Mesh(new THREE.RingGeometry(4.6, 5.1, 6), rune);
    seal.rotation.x = -Math.PI / 2; seal.position.y = 0.02; g.add(seal);
    this.arenaSeal = seal;

    // corruption barrier (hidden until the fight)
    const barrier = new THREE.Group();
    barrier.visible = false;
    g.add(barrier);
    this.arenaBarrier = barrier;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      const ob = new THREE.Mesh(new THREE.ConeGeometry(0.34, 3.2 + (i % 3) * 0.8, 5), new THREE.MeshStandardMaterial({ color: 0x27232b, emissive: 0x332040, emissiveIntensity: 0.28, roughness: 0.9, flatShading: true }));
      ob.position.set(Math.cos(a) * 24, 1.6, Math.sin(a) * 24);
      ob.rotation.y = a;
      ob.rotation.z = (this.rand() - 0.5) * 0.22 + 0.08;
      barrier.add(ob);
      const thorn = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.8, 4), new THREE.MeshStandardMaterial({ color: 0x1b171e, roughness: 1, flatShading: true }));
      thorn.position.set(Math.cos(a) * 23.5, 0.9, Math.sin(a) * 23.5);
      thorn.rotation.set(Math.cos(a) * 0.7, a, -Math.sin(a) * 0.7);
      barrier.add(thorn);
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(24, 0.12, 5, 48), new THREE.MeshBasicMaterial({ color: 0x6a5a7a, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 3.2; barrier.add(ring);
    this.arenaRing = ring;

    for (const [px, pz] of [[-8, -8], [8, -8], [-8, 10], [8, 10]]) {
      const b = createBrazier(1.3);
      b.group.position.set(px, 0, pz);
      g.add(b.group);
      this.braziers.push(b);
    }
    // guardian pedestal
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.4, 1.0, 9), stone);
    ped.position.set(0, 0.5, -10); ped.receiveShadow = true; g.add(ped);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + 0.3;
      const root = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.3, 2.6 + this.rand() * 1.6, 5), dark);
      root.position.set(Math.cos(a) * 4.8, 0.7, -10 + Math.sin(a) * 4.8);
      root.rotation.set(Math.cos(a) * 1.15, 0, -Math.sin(a) * 1.15);
      root.castShadow = true;
      g.add(root);
    }
    // pine silhouettes framing the sanctum
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x2f4938, roughness: 1, flatShading: true });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU + 0.2, r = 28 + this.rand() * 9;
      const wx = x + Math.cos(a) * r, wz = z + Math.sin(a) * r;
      const h = 6.5 + this.rand() * 6;
      const base = heightAt(wx, wz) - y;
      const pine = new THREE.Mesh(new THREE.ConeGeometry(1.7 + this.rand() * 1.2, h, 6), pineMat);
      pine.position.set(Math.cos(a) * r, base + h / 2, Math.sin(a) * r);
      pine.rotation.y = this.rand() * TAU;
      pine.castShadow = true;
      g.add(pine);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, h * 0.35, 5), dark);
      trunk.position.set(Math.cos(a) * r, base + h * 0.17, Math.sin(a) * r);
      g.add(trunk);
    }
    this.arenaPedestal = ped;
  }

  buildBrambles() {
    const { x, z } = PLACES.brambles;
    const y = heightAt(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    this.group.add(g);
    const thorn = new THREE.MeshStandardMaterial({ color: 0x241a20, roughness: 0.95, flatShading: true });
    const dead = new THREE.MeshStandardMaterial({ color: 0x3a2c24, roughness: 1, flatShading: true });
    this.brambleMat = thorn;
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * TAU;
      const r = 2.6 + this.rand() * 1.2;
      const h = 1.4 + this.rand() * 2.2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.16 + this.rand() * 0.12, h, 4), i % 4 === 0 ? dead : thorn);
      spike.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r);
      spike.rotation.set(Math.cos(a) * 0.5, a, -Math.sin(a) * 0.5);
      spike.castShadow = true;
      g.add(spike);
    }
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      const vine = new THREE.Mesh(new THREE.TorusGeometry(2.4 + this.rand() * 1.0, 0.09, 4, 12, Math.PI * 1.2), thorn);
      vine.position.y = 0.8 + this.rand() * 1.2;
      vine.rotation.set(Math.PI / 2, a, this.rand() * 0.4);
      g.add(vine);
    }
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0x7a4cff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.28 }));
    glow.position.y = 1.6; glow.scale.setScalar(6); g.add(glow);
    this.brambleGroup = g;
    this.brambleGlow = glow;
    this.brambleBlock = { x, z, r: 3.8, active: () => !this.bramblesBurned };
    this.blockers.push(this.brambleBlock);

    // little den shrine
    const stone = new THREE.MeshStandardMaterial({ color: 0x77796a, roughness: 1, flatShading: true });
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.3, 9), stone);
    ring.position.y = 0.15; g.add(ring);
    this.wolfRing = ring;
  }

  buildVault() {
    const { x, z } = PLACES.vault;
    const y = heightAt(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    this.group.add(g);
    const stone = new THREE.MeshStandardMaterial({ color: 0x6c7260, roughness: 1, flatShading: true });
    const dark = new THREE.MeshStandardMaterial({ color: 0x4c5246, roughness: 1, flatShading: true });
    // rock mound
    for (let i = 0; i < 6; i++) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(3 + this.rand() * 2, 0), i % 2 ? stone : dark);
      rock.position.set((this.rand() - 0.5) * 7, 1.4 + this.rand() * 1.6, -2.4 - this.rand() * 2.4);
      rock.rotation.set(this.rand() * TAU, this.rand() * TAU, this.rand() * TAU);
      rock.scale.y = 0.8;
      rock.castShadow = true;
      g.add(rock);
    }
    const door = new THREE.Mesh(new THREE.BoxGeometry(3.4, 4.6, 0.7), dark);
    door.position.set(0, 2.3, 0.2); door.castShadow = true; g.add(door);
    this.vaultDoor = door;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(4.4, 5.4, 0.4), stone);
    frame.position.set(0, 2.5, -0.1); g.add(frame);
    const rune = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.9, 6), new THREE.MeshStandardMaterial({ color: 0xbfe8a0, emissive: 0x6fbf60, emissiveIntensity: 0.9 }));
    rune.position.set(0, 2.5, 0.58); g.add(rune);
    this.vaultRune = rune;
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0x8fe080, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.25 }));
    glow.position.set(0, 2.5, 0.7); glow.scale.setScalar(4); g.add(glow);
    this.vaultGlow = glow;
    this.addCollider(x, z, 2.3);

    // relic pedestal inside
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 1.2, 7), stone);
    ped.position.set(0, 0.6, -2.4); g.add(ped);
    const seed = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 1), new THREE.MeshStandardMaterial({ color: 0xe8ffc8, emissive: 0xa8f080, emissiveIntensity: 2.2, roughness: 0.3 }));
    seed.position.set(0, 1.7, -2.4); seed.visible = false; g.add(seed);
    this.relicSeed = seed;
    const sg = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xa8f080, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.5 }));
    sg.position.copy(seed.position); sg.scale.setScalar(2.6); sg.visible = false; g.add(sg);
    this.relicGlow = sg;
  }

  buildBlooms() {
    PLACES.blooms.forEach((place, index) => {
      const y = heightAt(place.x, place.z);
      const root = new THREE.Group();
      root.position.set(place.x, y + 0.02, place.z);
      this.group.add(root);

      const corrupt = new THREE.Group();
      root.add(corrupt);
      const ground = new THREE.Mesh(
        new THREE.CircleGeometry(5.2, 22),
        new THREE.MeshStandardMaterial({ color: 0x19101f, emissive: 0x24102f, emissiveIntensity: 0.25, roughness: 1, transparent: true, opacity: 0.92 }),
      );
      ground.rotation.x = -Math.PI / 2; ground.position.y = 0.05; corrupt.add(ground);
      const crystalMat = new THREE.MeshStandardMaterial({ color: 0x30253f, emissive: 0x452864, emissiveIntensity: 0.5, roughness: 0.6, flatShading: true });
      const thorns = new THREE.MeshStandardMaterial({ color: 0x151018, roughness: 0.95, flatShading: true });
      for (let i = 0; i < 4; i++) {
        const h = 2.2 + this.rand() * 2.6;
        const spire = new THREE.Mesh(new THREE.ConeGeometry(0.7 + this.rand() * 0.35, h, 5), crystalMat);
        spire.position.set((this.rand() - 0.5) * 1.8, h / 2, (this.rand() - 0.5) * 1.8);
        spire.rotation.set((this.rand() - 0.5) * 0.35, this.rand() * TAU, (this.rand() - 0.5) * 0.35);
        spire.castShadow = true;
        corrupt.add(spire);
      }
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        const h = 0.8 + this.rand() * 1.4;
        const thorn = new THREE.Mesh(new THREE.ConeGeometry(0.12, h, 4), thorns);
        thorn.position.set(Math.cos(a) * (1.4 + this.rand() * 2.6), h / 2, Math.sin(a) * (1.4 + this.rand() * 2.6));
        thorn.rotation.set(Math.cos(a) * 0.55, a, -Math.sin(a) * 0.55);
        corrupt.add(thorn);
      }
      const ring = new THREE.Mesh(new THREE.TorusGeometry(3.0, 0.09, 4, 30), crystalMat);
      ring.rotation.x = -Math.PI / 2 + 0.25; ring.position.y = 1.7; corrupt.add(ring);
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.06, 4, 26), crystalMat);
      ring2.rotation.x = Math.PI / 2 - 0.3; ring2.position.y = 2.4; corrupt.add(ring2);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0x70509a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.28 }));
      glow.position.y = 2.2; glow.scale.setScalar(5.6); corrupt.add(glow);

      // motes
      const count = 26;
      const pos = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const a = this.rand() * TAU, r = 1 + this.rand() * 3.2;
        pos[i * 3] = Math.cos(a) * r;
        pos[i * 3 + 1] = 0.6 + this.rand() * 3.4;
        pos[i * 3 + 2] = Math.sin(a) * r;
      }
      const motesGeo = new THREE.BufferGeometry();
      motesGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      const motes = new THREE.Points(motesGeo, new THREE.PointsMaterial({ color: 0xd0a0ff, size: 0.16, map: glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 }));
      corrupt.add(motes);

      // healed bloom (hidden at first)
      const healed = new THREE.Group();
      healed.visible = false;
      root.add(healed);
      const hMoss = new THREE.MeshStandardMaterial({ color: 0x3c5734, roughness: 1, flatShading: true });
      for (let i = 0; i < 9; i++) {
        const a = this.rand() * TAU, r = 0.7 + this.rand() * 2.6;
        const patch = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8 + this.rand() * 0.5, 0), hMoss);
        patch.position.set(Math.cos(a) * r, 0.06, Math.sin(a) * r);
        patch.rotation.y = this.rand() * TAU;
        patch.scale.set(1.4, 0.13, 1.05);
        healed.add(patch);
      }
      const stemMat = new THREE.MeshStandardMaterial({ color: 0x5f8f4a, roughness: 1 });
      const budMats = [
        new THREE.MeshStandardMaterial({ color: 0xfff1cf, emissive: 0x6a5524, emissiveIntensity: 0.18, roughness: 0.75 }),
        new THREE.MeshStandardMaterial({ color: 0xf3dcc0, emissive: 0x5a4420, emissiveIntensity: 0.15, roughness: 0.8 }),
        new THREE.MeshStandardMaterial({ color: 0xd6e2ef, emissive: 0x3a4a5c, emissiveIntensity: 0.15, roughness: 0.8 }),
      ];
      const clusters = [[-1.7, 0.9], [1.6, 0.6], [0.2, -1.4], [-0.7, -0.3], [2.3, -0.3]];
      for (let i = 0; i < 18; i++) {
        const c0 = clusters[i % clusters.length];
        const a = this.rand() * TAU, r = 0.15 + this.rand() * 0.55;
        const x = c0[0] + Math.cos(a) * r, z = c0[1] + Math.sin(a) * r;
        const h = 0.28 + this.rand() * 0.35;
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.024, h, 4), stemMat);
        stem.position.set(x, h / 2, z);
        healed.add(stem);
        const bud = new THREE.Mesh(new THREE.IcosahedronGeometry(0.05, 0), budMats[i % budMats.length]);
        bud.position.set(x, h + 0.03, z);
        bud.scale.set(1, 0.75, 1);
        healed.add(bud);
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.16, 3), stemMat);
        leaf.position.set(x + 0.04, 0.16, z);
        leaf.rotation.z = 0.8;
        healed.add(leaf);
      }
      const beam = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xbfffb0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.1 }));
      beam.position.y = 1.0; beam.scale.set(3.6, 4.2, 1); healed.add(beam);

      this.blooms.push({
        index, place, root, corrupt, healed, glow, ring, ring2, ground, crystalMat, motes,
        cleansed: false, cleanseT: 0, phase: this.rand() * TAU,
      });
      this.addCollider(place.x, place.z, 2.0);
    });
  }

  buildFireflies() {
    const count = 170;
    const base = new Float32Array(count * 3);
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const nearGlade = i < 90;
      const a = this.rand() * TAU;
      const r = nearGlade ? 3 + this.rand() * 18 : 8 + this.rand() * 70;
      const cx = nearGlade ? PLACES.shrine.x : 0;
      const cz = nearGlade ? PLACES.shrine.z : -55;
      const x = cx + Math.cos(a) * r;
      const z = cz + Math.sin(a) * r;
      base[i * 3] = x;
      base[i * 3 + 1] = heightAt(x, z) + 0.6 + this.rand() * 3.1;
      base[i * 3 + 2] = z;
      pos.set([base[i * 3], base[i * 3 + 1], base[i * 3 + 2]], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    this.fireflyBase = base;
    this.fireflyPos = pos;
    this.fireflies = new THREE.Points(geo, new THREE.PointsMaterial({
      color: 0xffeab4, size: 0.17, map: glowTexture(), transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, opacity: 0.72, sizeAttenuation: true,
    }));
    this.fireflies.frustumCulled = false;
    this.group.add(this.fireflies);

    const pcount = 170;
    const ppos = new Float32Array(pcount * 3);
    this.pollenBase = new Float32Array(pcount * 3);
    for (let i = 0; i < pcount; i++) {
      const a = this.rand() * TAU, r = this.rand() * 80;
      const x = Math.cos(a) * r, z = -60 + Math.sin(a) * r;
      ppos[i * 3] = this.pollenBase[i * 3] = x;
      ppos[i * 3 + 1] = this.pollenBase[i * 3 + 1] = heightAt(x, z) + 0.6 + this.rand() * 6;
      ppos[i * 3 + 2] = this.pollenBase[i * 3 + 2] = z;
    }
    const pgeo = new THREE.BufferGeometry();
    pgeo.setAttribute("position", new THREE.BufferAttribute(ppos, 3));
    this.pollenPos = ppos;
    this.pollen = new THREE.Points(pgeo, new THREE.PointsMaterial({
      color: 0xfff6d6, size: 0.055, map: glowTexture(), transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, opacity: 0.34,
    }));
    this.pollen.frustumCulled = false;
    this.group.add(this.pollen);
  }

  buildLightShafts() {
    const c = document.createElement("canvas");
    c.width = 64; c.height = 256;
    const gx = c.getContext("2d");
    const grd = gx.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0, "rgba(255,244,200,0.55)");
    grd.addColorStop(0.55, "rgba(255,240,190,0.18)");
    grd.addColorStop(1, "rgba(255,240,190,0)");
    gx.fillStyle = grd; gx.fillRect(0, 0, 64, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.shafts = [];
    for (let i = 0; i < 7; i++) {
      const a = this.rand() * TAU, r = 4 + this.rand() * 16;
      const x = PLACES.shrine.x + Math.cos(a) * r;
      const z = PLACES.shrine.z + Math.sin(a) * r * 0.8;
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.24, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
      for (const rot of [0, Math.PI / 2]) {
        const shaft = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 13), mat.clone());
        shaft.position.set(x, heightAt(x, z) + 6.2, z);
        shaft.rotation.set(0.22, rot, 0.15);
        this.group.add(shaft);
        this.shafts.push(shaft);
      }
    }
  }

  buildRuins() {
    const stone = new THREE.MeshStandardMaterial({ color: 0x7a7c6c, roughness: 1, flatShading: true });
    const moss = new THREE.MeshStandardMaterial({ color: 0x5d7a46, roughness: 1, flatShading: true });
    const spots = [[-11, -16], [13, -28], [-16, -49], [18, -70], [-12, -84], [12, -90], [-33, -58], [34, -82]];
    for (const [x, z] of spots) {
      const y = heightAt(x, z);
      const h = 1.4 + this.rand() * 2.4;
      const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.7, h, 7), stone);
      stump.position.set(x, y + h / 2, z);
      stump.rotation.z = (this.rand() - 0.5) * 0.25;
      stump.castShadow = true;
      this.group.add(stump);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.66, 0.2, 7), moss);
      cap.position.set(x, y + h, z);
      this.group.add(cap);
      this.addCollider(x, z, 0.7);
    }
  }

  /* ---------- ground hazards ---------- */
  // Two hazards sit on the ground and read before they hurt: sour bogs that
  // poison a mage who stands in them, and ash strikes that mark the ground
  // and then fall. Each one is a single flat mesh, so the frame cost is small.
  buildRegionHazards() {
    const rand = this.rand;
    const spot = (id, pad, frac) => {
      const def = REGIONS[id];
      const a = rand() * TAU;
      const r = pad + Math.sqrt(rand()) * (def.radius * frac - pad);
      const x = def.center.x + Math.cos(a) * r;
      const z = def.center.z + Math.sin(a) * r;
      return { x, z, y: heightAt(x, z) };
    };

    for (const [id, count, size] of [["marsh", 6, 3.0], ["shore", 4, 2.6], ["sunken", 5, 2.8]]) {
      for (let i = 0; i < count; i++) {
        const p = spot(id, 9, 0.9);
        if (this.nearShop(p.x, p.z, 8)) continue;
        const r = size * (0.8 + rand() * 0.6);
        // A bog is dark, still water with a sick film on its edge, not a bright
        // green disc: it has to sit in the marsh without shouting.
        const mat = new THREE.MeshStandardMaterial({
          color: 0x2b4630, roughness: 0.16, metalness: 0.28,
          transparent: true, opacity: 0.86, side: THREE.DoubleSide,
        });
        const mesh = new THREE.Mesh(new THREE.CircleGeometry(r, 20), mat);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(p.x, p.y + 0.06, p.z);
        this.group.add(mesh);
        const rimMat = new THREE.MeshBasicMaterial({
          color: 0x86b84a, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending,
          depthWrite: false, side: THREE.DoubleSide,
        });
        const rim = new THREE.Mesh(new THREE.RingGeometry(r * 0.9, r, 20), rimMat);
        rim.rotation.x = -Math.PI / 2;
        rim.position.set(p.x, p.y + 0.09, p.z);
        this.group.add(rim);
        this.hazards.push({
          kind: "bog", region: id, x: p.x, z: p.z, y: p.y, r, mesh, mat, rim, rimMat,
          phase: rand() * TAU,
        });
      }
    }

    for (const [id, count, size] of [["ember", 7, 3.0], ["citadel", 7, 3.2], ["zenith", 5, 2.8]]) {
      for (let i = 0; i < count; i++) {
        const p = spot(id, 10, 0.9);
        if (this.nearShop(p.x, p.z, 8)) continue;
        const r = size * (0.85 + rand() * 0.4);
        const mat = new THREE.MeshBasicMaterial({
          color: 0xff7a3c, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending,
          depthWrite: false, side: THREE.DoubleSide,
        });
        const mesh = new THREE.Mesh(new THREE.RingGeometry(r * 0.42, r, 22), mat);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(p.x, p.y + 0.09, p.z);
        this.group.add(mesh);
        this.hazards.push({
          kind: "ash", region: id, x: p.x, z: p.z, y: p.y, r, mesh, mat,
          phase: rand() * 5.2, period: 5.2, warnAt: 3.2, strikeAt: 4.0,
          striking: false, wasStriking: false,
        });
      }
    }
  }

  /* ---------- region props & wards ---------- */
  buildRegionProps() {
    const rand = this.rand;
    const dummy = new THREE.Object3D();
    const spot = (id, rMin, rMax) => {
      const def = REGIONS[id];
      const a = rand() * TAU;
      const r = rMin + Math.sqrt(rand()) * (rMax - rMin);
      const x = def.center.x + Math.cos(a) * r;
      const z = def.center.z + Math.sin(a) * r;
      return { x, z, y: heightAt(x, z) };
    };

    // --- Gloomroot Marsh: reeds, standing water, drowned trees ---
    const reedMat = new THREE.MeshStandardMaterial({ color: 0x6b7d44, roughness: 1, flatShading: true });
    const REEDS = 560;
    const reeds = new THREE.InstancedMesh(new THREE.ConeGeometry(0.06, 1.8, 4), reedMat, REEDS);
    for (let i = 0; i < REEDS; i++) {
      // Clump the reeds so the marsh grows in stands instead of evenly everywhere.
      const base = spot("marsh", 5, REGIONS.marsh.radius * 0.94);
      const a = rand() * TAU, r = rand() * 4.2;
      const x = base.x + Math.cos(a) * r;
      const z = base.z + Math.sin(a) * r;
      dummy.position.set(x, heightAt(x, z) + 0.8, z);
      dummy.rotation.set((rand() - 0.5) * 0.22, rand() * TAU, (rand() - 0.5) * 0.3);
      dummy.scale.set(0.8 + rand() * 0.5, 0.6 + rand() * 1.3, 0.8 + rand() * 0.5);
      dummy.updateMatrix();
      reeds.setMatrixAt(i, dummy.matrix);
    }
    reeds.instanceMatrix.needsUpdate = true;
    this.group.add(reeds);

    const mudMat = new THREE.MeshStandardMaterial({ map: tiled(marshTexture(), 2, 2), color: 0x4a5442, roughness: 0.9, metalness: 0.08 });
    // Still, shallow water: murky enough to see the mud bed under it, with the
    // same ripple texture the river uses so the surface reads as water and not paint.
    const poolRipples = tiled(waterTexture(), 2, 2);
    const poolWaterMat = new THREE.MeshStandardMaterial({
      map: poolRipples, color: 0x78ac93, roughness: 0.13, metalness: 0.32, transparent: true, opacity: 0.72,
    });
    this.flows.push({ map: poolRipples, speed: 0.05 });
    const shoreMat = new THREE.MeshBasicMaterial({ color: 0xa8d4b4, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    for (let i = 0; i < 22; i++) {
      const p = spot("marsh", 7, REGIONS.marsh.radius * 0.9);
      const rad = 3 + rand() * 5.4;
      // Wet mud bank, then the water film sitting a few centimetres above it.
      const bank = new THREE.Mesh(new THREE.CircleGeometry(rad * 1.06, 20), mudMat);
      bank.rotation.x = -Math.PI / 2;
      bank.position.set(p.x, p.y + 0.02, p.z);
      this.group.add(bank);
      const water = new THREE.Mesh(new THREE.CircleGeometry(rad * 0.96, 20), poolWaterMat);
      water.rotation.x = -Math.PI / 2;
      water.position.set(p.x, p.y + 0.07, p.z);
      this.group.add(water);
      const shore = new THREE.Mesh(new THREE.RingGeometry(rad * 0.94, rad * 1.06, 20), shoreMat);
      shore.rotation.x = -Math.PI / 2;
      shore.position.set(p.x, p.y + 0.065, p.z);
      this.group.add(shore);
      this.marshPools.push({ x: p.x, z: p.z, r: rad });
    }

    // Low mist, so the marsh reads wet before you see a single pool.
    const mistMat = new THREE.SpriteMaterial({ map: glowTexture(), color: 0xc4dcc6, transparent: true, opacity: 0.11, depthWrite: false });
    for (let i = 0; i < 18; i++) {
      const p = spot("marsh", 6, REGIONS.marsh.radius * 0.95);
      const mist = new THREE.Sprite(mistMat.clone());
      mist.position.set(p.x, p.y + 1.2 + rand() * 1.4, p.z);
      mist.scale.set(20 + rand() * 14, 5 + rand() * 3.5, 1);
      this.group.add(mist);
    }

    const deadMat = new THREE.MeshStandardMaterial({ color: 0x3b3428, roughness: 1, flatShading: true });
    for (const id of ["marsh", "ember"]) {
      const count = id === "marsh" ? 26 : 14;
      for (let i = 0; i < count; i++) {
        const p = spot(id, 10, REGIONS[id].radius * 0.9);
        const h = 3.4 + rand() * 4;
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.34, h, 6), deadMat);
        trunk.position.set(p.x, p.y + h / 2, p.z);
        trunk.rotation.z = (rand() - 0.5) * 0.3;
        trunk.castShadow = true;
        this.group.add(trunk);
        for (let k = 0; k < 2; k++) {
          const branch = new THREE.Mesh(new THREE.ConeGeometry(0.1, 1.5, 4), deadMat);
          branch.position.set(p.x + (rand() - 0.5) * 1.5, p.y + h * (0.55 + rand() * 0.3), p.z + (rand() - 0.5) * 1.5);
          branch.rotation.set((rand() - 0.5) * 1.3, rand() * TAU, (rand() - 0.5) * 1.3);
          this.group.add(branch);
        }
        this.addCollider(p.x, p.z, 0.45);
      }
    }

    // --- Emberfall Wastes: ash stone, broken columns, ember vents ---
    const ashRock = new THREE.MeshStandardMaterial({ map: tiled(ashTexture(), 1, 1), color: 0x7d6a5c, roughness: 1, flatShading: true });
    const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), ashRock, 90);
    for (let i = 0; i < 90; i++) {
      const p = spot("ember", 5, REGIONS.ember.radius * 0.94);
      const s = 0.5 + rand() * 1.9;
      dummy.position.set(p.x, p.y + s * 0.45, p.z);
      dummy.rotation.set(rand() * TAU, rand() * TAU, rand() * TAU);
      dummy.scale.set(s, s * (0.5 + rand() * 0.5), s);
      dummy.updateMatrix();
      rocks.setMatrixAt(i, dummy.matrix);
      if (s > 0.8 && !this.nearShop(p.x, p.z)) this.addCollider(p.x, p.z, s * 0.85);
    }
    rocks.instanceMatrix.needsUpdate = true;
    this.group.add(rocks);

    const columnMat = new THREE.MeshStandardMaterial({ color: 0x4b4038, roughness: 1, flatShading: true });
    for (let i = 0; i < 14; i++) {
      const p = spot("ember", 8, REGIONS.ember.radius * 0.88);
      const h = 2.4 + rand() * 5.5;
      const col = new THREE.Mesh(new THREE.BoxGeometry(1.1 + rand() * 0.7, h, 1.1 + rand() * 0.7), columnMat);
      col.position.set(p.x, p.y + h / 2, p.z);
      col.rotation.set((rand() - 0.5) * 0.18, rand() * TAU, (rand() - 0.5) * 0.18);
      col.castShadow = true;
      this.group.add(col);
      this.addCollider(p.x, p.z, 0.9);
    }

    for (let i = 0; i < 12; i++) {
      const p = spot("ember", 6, REGIONS.ember.radius * 0.9);
      const mat = new THREE.MeshBasicMaterial({ color: 0xff8a4c, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false });
      const vent = new THREE.Mesh(new THREE.RingGeometry(0.55, 1.5, 16), mat);
      vent.rotation.x = -Math.PI / 2;
      vent.position.set(p.x, p.y + 0.12, p.z);
      this.group.add(vent);
      // The ground ring alone gets buried by the ash ridges and reads as a
      // stain, so a low wall of heat marks the burn radius and rises as it blows.
      const wallMat = new THREE.MeshBasicMaterial({ color: 0xff7a40, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      const wall = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 2.0, 1, 16, 1, true), wallMat);
      wall.position.set(p.x, p.y + 0.55, p.z);
      wall.visible = false;
      this.group.add(wall);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xff9a5c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.22 }));
      glow.position.set(p.x, p.y + 1.1, p.z);
      glow.scale.set(4.4, 3, 1);
      this.group.add(glow);
      // The cycle runs on world time plus a per-vent phase, so a vent keeps its
      // own rhythm without carrying a timer through resets.
      this.emberVents.push({ x: p.x, y: p.y, z: p.z, r: 2.1, phase: rand() * 4.4, ring: vent, mat, wall, wallMat, glow, active: false, scorched: false, wasActive: false });
    }

    // --- Crystal Caverns: spires and loose shards ---
    const crystalMat = new THREE.MeshStandardMaterial({
      map: tiled(crystalTexture(), 1, 2), color: 0x9fd8e8, emissive: 0x2f7188,
      emissiveIntensity: 0.85, roughness: 0.32, metalness: 0.12, flatShading: true,
    });
    for (let i = 0; i < 48; i++) {
      const p = spot("caverns", 5, REGIONS.caverns.radius * 0.92);
      const h = 2.4 + rand() * 7.6;
      const rad = 0.4 + rand() * 0.72;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 5), crystalMat);
      spire.position.set(p.x, p.y + h / 2 - 0.2, p.z);
      spire.rotation.set((rand() - 0.5) * 0.22, rand() * TAU, (rand() - 0.5) * 0.22);
      spire.castShadow = true;
      this.group.add(spire);
      if (!this.nearShop(p.x, p.z)) this.addCollider(p.x, p.z, Math.max(0.45, rad * 0.9));
    }
    const shardMat = new THREE.MeshStandardMaterial({ color: 0xbfeaf2, emissive: 0x4a9ab0, emissiveIntensity: 0.6, roughness: 0.4, flatShading: true });
    // Only some shards can be shattered, so those burn brighter than the scenery.
    const clusterMat = new THREE.MeshStandardMaterial({ color: 0xd8f6ff, emissive: 0x6fc6de, emissiveIntensity: 1.15, roughness: 0.34, flatShading: true });
    for (let i = 0; i < 64; i++) {
      const p = spot("caverns", 4, REGIONS.caverns.radius * 0.94);
      const cluster = i % 4 === 0;
      const s = cluster ? 0.62 + rand() * 0.62 : 0.32 + rand() * 0.85;
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(s, 0), cluster ? clusterMat : shardMat);
      shard.position.set(p.x, p.y + s * 0.6, p.z);
      shard.rotation.set(rand() * TAU, rand() * TAU, rand() * TAU);
      this.group.add(shard);
      if (cluster) {
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xd8f6ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.3 }));
        glow.position.set(p.x, p.y + s * 0.9, p.z);
        glow.scale.setScalar(3.2 + s);
        this.group.add(glow);
        this.crystalClusters.push({ x: p.x, z: p.z, y: p.y + s * 0.6, r: s + 0.8, mesh: shard, glow, alive: true, regrow: 0 });
      }
    }
    const glowRing = new THREE.MeshBasicMaterial({ color: 0x8fe8ff, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const glowSprite = new THREE.SpriteMaterial({ map: glowTexture(), color: 0x9fe8ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.18 });
    for (let i = 0; i < 14; i++) {
      const p = spot("caverns", 8, REGIONS.caverns.radius * 0.9);
      const glow = new THREE.Sprite(glowSprite.clone());
      glow.position.set(p.x, p.y + 2.4, p.z);
      glow.scale.set(6, 5, 1);
      this.group.add(glow);
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.6, 3.2, 22), glowRing);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(p.x, p.y + 0.06, p.z);
      this.group.add(ring);
    }

    // --- Tidefall Shore: pale stones, wreck ribs, shallow tide pools ---
    const sandMat = new THREE.MeshStandardMaterial({ map: tiled(ashTexture(), 3, 3), color: 0xd0c1a2, roughness: 1, flatShading: true });
    const sandRocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), sandMat, 46);
    for (let i = 0; i < 46; i++) {
      const p = spot("shore", 6, REGIONS.shore.radius * 0.94);
      const s = 0.5 + rand() * 1.4;
      dummy.position.set(p.x, p.y + s * 0.34, p.z);
      dummy.rotation.set(rand() * TAU, rand() * TAU, rand() * TAU);
      dummy.scale.set(s, s * (0.4 + rand() * 0.4), s);
      dummy.updateMatrix();
      sandRocks.setMatrixAt(i, dummy.matrix);
      if (s > 0.8 && !this.nearShop(p.x, p.z)) this.addCollider(p.x, p.z, s * 0.85);
    }
    sandRocks.instanceMatrix.needsUpdate = true;
    this.group.add(sandRocks);

    // Ribs of an old wreck, half swallowed by the sand.
    const ribMat = new THREE.MeshStandardMaterial({ color: 0xd2c7ae, roughness: 0.9, flatShading: true });
    for (let i = 0; i < 6; i++) {
      const p = spot("shore", 12, REGIONS.shore.radius * 0.82);
      const yaw = rand() * TAU;
      for (let k = 0; k < 3; k++) {
        const rib = new THREE.Mesh(new THREE.TorusGeometry(1.4 + k * 0.5, 0.13, 4, 7, Math.PI), ribMat);
        rib.position.set(p.x, p.y - 0.3 + k * 0.1, p.z + (k - 1) * 0.7);
        rib.rotation.set(0, yaw + (rand() - 0.5) * 0.3, (rand() - 0.5) * 0.35);
        this.group.add(rib);
      }
      this.addCollider(p.x, p.z, 1.2);
    }

    // Tide pools: wet sand, then a thin film that still holds the sky.
    const tideRipples = tiled(waterTexture(), 2, 2);
    const tideMat = new THREE.MeshStandardMaterial({ map: tideRipples, color: 0x9ad2c8, roughness: 0.12, metalness: 0.25, transparent: true, opacity: 0.7 });
    this.flows.push({ map: tideRipples, speed: 0.04 });
    const wetMat = new THREE.MeshStandardMaterial({ map: tiled(marshTexture(), 2, 2), color: 0x8f8a74, roughness: 0.88 });
    for (let i = 0; i < 8; i++) {
      const p = spot("shore", 8, REGIONS.shore.radius * 0.86);
      const rad = 2.6 + rand() * 4;
      const wet = new THREE.Mesh(new THREE.CircleGeometry(rad, 18), wetMat);
      wet.rotation.x = -Math.PI / 2;
      wet.position.set(p.x, p.y + 0.02, p.z);
      this.group.add(wet);
      const film = new THREE.Mesh(new THREE.CircleGeometry(rad * 0.9, 18), tideMat);
      film.rotation.x = -Math.PI / 2;
      film.position.set(p.x, p.y + 0.06, p.z);
      this.group.add(film);
    }

    // --- Starfall Hollow: violet stone, craters, fallen stars ---
    const starRockMat = new THREE.MeshStandardMaterial({ color: 0x4c476a, roughness: 1, flatShading: true });
    const starRocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), starRockMat, 40);
    for (let i = 0; i < 40; i++) {
      const p = spot("starfall", 8, REGIONS.starfall.radius * 0.95);
      const s = 0.6 + rand() * 1.6;
      dummy.position.set(p.x, p.y + s * 0.36, p.z);
      dummy.rotation.set(rand() * TAU, rand() * TAU, rand() * TAU);
      dummy.scale.set(s, s * (0.45 + rand() * 0.45), s);
      dummy.updateMatrix();
      starRocks.setMatrixAt(i, dummy.matrix);
      if (s > 0.8 && !this.nearShop(p.x, p.z)) this.addCollider(p.x, p.z, s * 0.85);
    }
    starRocks.instanceMatrix.needsUpdate = true;
    this.group.add(starRocks);

    const craterMat = new THREE.MeshStandardMaterial({ color: 0x302c48, roughness: 1, flatShading: true });
    for (let i = 0; i < 8; i++) {
      const p = spot("starfall", 10, REGIONS.starfall.radius * 0.88);
      const rad = 2.4 + rand() * 3.6;
      const lip = new THREE.Mesh(new THREE.RingGeometry(rad * 0.8, rad, 16), craterMat);
      lip.rotation.x = -Math.PI / 2;
      lip.position.set(p.x, p.y + 0.06, p.z);
      this.group.add(lip);
    }

    const starMat = new THREE.MeshStandardMaterial({ color: 0xe4dcff, emissive: 0x7a6ad0, emissiveIntensity: 1.3, roughness: 0.3, flatShading: true });
    for (let i = 0; i < 14; i++) {
      const p = spot("starfall", 6, REGIONS.starfall.radius * 0.9);
      const s = 0.4 + rand() * 0.7;
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(s, 0), starMat);
      shard.position.set(p.x, p.y + s * 0.7, p.z);
      shard.rotation.set(rand() * TAU, rand() * TAU, rand() * TAU);
      this.group.add(shard);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xc8baff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.3 }));
      glow.position.set(p.x, p.y + s + 0.5, p.z);
      glow.scale.setScalar(2.4 + s * 2);
      this.group.add(glow);
    }
  }

  // One stall per region: counter, canopy, lantern and a keeper who does not
  // move. Cheap to draw and easy to read from a distance.
  buildTradingPosts() {
    this.buildDeepRegionProps();
    this.buildTradingPostsReal();
  }

  // The four deep lands. Each gets one instanced crowd of scenery plus a few
  // hand-placed landmarks, so the land reads as a place and still costs little.
  buildDeepRegionProps() {
    const rand = this.rand;
    const dummy = new THREE.Object3D();
    const spot = (id, rMin, rMax) => {
      const def = REGIONS[id];
      const a = rand() * TAU;
      const r = rMin + Math.sqrt(rand()) * (rMax - rMin);
      const x = def.center.x + Math.cos(a) * r;
      const z = def.center.z + Math.sin(a) * r;
      return { x, z, y: heightAt(x, z) };
    };
    const scatter = (geo, mat, count, place, opts = {}) => {
      const mesh = new THREE.InstancedMesh(geo, mat, count);
      mesh.castShadow = opts.shadow !== false;
      mesh.receiveShadow = false;
      for (let i = 0; i < count; i++) {
        place(dummy, i);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
      this.group.add(mesh);
      return mesh;
    };

    /* --- Frostveil Pass: ice spires, drifts, dead trees, wind-cut stones --- */
    const rimeMat = new THREE.MeshStandardMaterial({ color: 0xd6ecfa, emissive: 0x5c88aa, emissiveIntensity: 0.4, roughness: 0.26, metalness: 0.14, flatShading: true });
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xeaf4fb, roughness: 0.86, flatShading: true });
    const deadMat = new THREE.MeshStandardMaterial({ color: 0x4a5058, roughness: 1, flatShading: true });
    const iceRockMat = new THREE.MeshStandardMaterial({ color: 0x8fa2b0, roughness: 1, flatShading: true });
    const frostR = REGIONS.frost.radius;
    scatter(new THREE.ConeGeometry(0.44, 3.4, 4), rimeMat, 64, (d) => {
      const p = spot("frost", 10, frostR * 0.94);
      const s = 0.5 + rand() * 1.5;
      d.position.set(p.x, p.y + s * 1.6, p.z);
      d.rotation.set((rand() - 0.5) * 0.24, rand() * TAU, (rand() - 0.5) * 0.24);
      d.scale.set(s * (0.6 + rand() * 0.5), s, s * (0.6 + rand() * 0.5));
    });
    scatter(new THREE.SphereGeometry(1, 7, 4), snowMat, 120, (d) => {
      const p = spot("frost", 6, frostR * 0.97);
      d.position.set(p.x, p.y + 0.06, p.z);
      d.rotation.set(0, rand() * TAU, 0);
      d.scale.set(1.6 + rand() * 2.6, 0.26 + rand() * 0.22, 1.4 + rand() * 2.2);
    }, { shadow: false });
    scatter(new THREE.DodecahedronGeometry(0.62, 0), iceRockMat, 36, (d) => {
      const p = spot("frost", 8, frostR * 0.95);
      const wide = 0.7 + rand() * 0.9;
      d.position.set(p.x, p.y + 0.24, p.z);
      d.rotation.set(rand() * TAU, rand() * TAU, rand() * TAU);
      d.scale.set(wide, 0.5 + rand() * 0.8, 0.7 + rand() * 0.9);
      if (wide * 0.62 > 0.5 && !this.nearShop(p.x, p.z)) this.addCollider(p.x, p.z, wide * 0.55);
    });
    for (let i = 0; i < 14; i++) {
      const p = spot("frost", 10, frostR * 0.88);
      const g = new THREE.Group();
      g.position.set(p.x, p.y, p.z);
      g.rotation.y = rand() * TAU;
      const h = 2.4 + rand() * 2.6;
      put(g, new THREE.CylinderGeometry(0.13, 0.24, h, 5), deadMat, [0, h / 2, 0]);
      for (let b = 0; b < 3; b++) {
        const a = (b / 3) * TAU + rand();
        put(g, new THREE.ConeGeometry(0.09, 1.1 + rand() * 0.7, 4), deadMat,
          [Math.cos(a) * 0.32, h * (0.55 + b * 0.12), Math.sin(a) * 0.32],
          [Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7]);
      }
      this.group.add(g);
      this.addCollider(p.x, p.z, 0.4);
    }

    /* --- The Sunken Court: broken columns, a throne, still pools, reeds --- */
    const marbleMat = new THREE.MeshStandardMaterial({ color: 0xb8c8bc, roughness: 0.7, metalness: 0.06, flatShading: true });
    const courtR = REGIONS.sunken.radius;
    const columns = [];
    scatter(new THREE.CylinderGeometry(0.46, 0.54, 1, 8), marbleMat, 44, (d, i) => {
      const p = spot("sunken", 12, courtR * 0.92);
      const h = 0.9 + rand() * 3.6;
      d.position.set(p.x, p.y + h / 2 - 0.2, p.z);
      d.rotation.set((rand() - 0.5) * 0.09, rand() * TAU, (rand() - 0.5) * 0.09);
      d.scale.set(0.8 + rand() * 0.5, h, 0.8 + rand() * 0.5);
      // The whole colonnade is stone: every column stops a walk, not one in three.
      columns.push(p);
    });
    for (const p of columns) this.addCollider(p.x, p.z, 0.55);
    const court = REGIONS.sunken.center;
    const throne = new THREE.Group();
    throne.position.set(court.x, heightAt(court.x, court.z), court.z);
    throne.rotation.y = Math.atan2(REGIONS.sunken.ward.x - court.x, REGIONS.sunken.ward.z - court.z);
    put(throne, new THREE.BoxGeometry(3.2, 0.5, 2.4), marbleMat, [0, 0.25, 0]);
    put(throne, new THREE.BoxGeometry(3.2, 3.4, 0.5), marbleMat, [0, 2.2, -1.2]);
    for (const s of [-1, 1]) put(throne, new THREE.BoxGeometry(0.45, 1.5, 2.2), marbleMat, [s * 1.6, 1.2, 0]);
    put(throne, new THREE.BoxGeometry(1.5, 0.35, 1.4), marbleMat, [0, 0.6, 0.35], [0, 0, 0.03]);
    put(throne, new THREE.BoxGeometry(1.3, 1.7, 0.28), marbleMat, [0, 1.5, -0.95]);
    this.group.add(throne);
    this.addCollider(court.x, court.z + 0.6, 2.0);
    const poolMat = new THREE.MeshStandardMaterial({ color: 0x8fc4b4, roughness: 0.1, metalness: 0.35, transparent: true, opacity: 0.58 });
    for (let i = 0; i < 12; i++) {
      const p = spot("sunken", 8, courtR * 0.9);
      const disc = new THREE.Mesh(new THREE.CircleGeometry(2.4 + rand() * 3.4, 16), poolMat);
      disc.rotation.x = -Math.PI / 2;
      disc.position.set(p.x, heightAt(p.x, p.z) + 0.08, p.z);
      this.group.add(disc);
      this.marshPools.push({ x: p.x, z: p.z, r: 2.4, court: true });
    }
    const sunkenReedMat = new THREE.MeshStandardMaterial({ color: 0x5d7a58, roughness: 1, flatShading: true });
    scatter(new THREE.ConeGeometry(0.06, 1.5, 4), sunkenReedMat, 150, (d) => {
      const p = spot("sunken", 8, courtR * 0.95);
      d.position.set(p.x, p.y + 0.7, p.z);
      d.rotation.set((rand() - 0.5) * 0.2, rand() * TAU, (rand() - 0.5) * 0.26);
      d.scale.set(0.9, 0.6 + rand() * 1.1, 0.9);
    }, { shadow: false });

    /* --- Ashen Citadel: curtain wall, crenellations, braziers, siege iron --- */
    const sootMat = new THREE.MeshStandardMaterial({ color: 0x3b302c, roughness: 1, flatShading: true });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x6a5048, roughness: 0.8, metalness: 0.35, flatShading: true });
    const citR = REGIONS.citadel.radius;
    const wallR = citR * 0.78;
    const wallCount = 26;
    const cit = REGIONS.citadel.center;
    scatter(new THREE.BoxGeometry(5.4, 3.4, 1.0), sootMat, wallCount, (d, i) => {
      const a = (i / wallCount) * TAU;
      const x = cit.x + Math.cos(a) * wallR;
      const z = cit.z + Math.sin(a) * wallR;
      d.position.set(x, heightAt(x, z) + 1.5, z);
      d.rotation.set(0, -a + Math.PI / 2, (rand() - 0.5) * 0.04);
      d.scale.set(1, 0.8 + rand() * 0.5, 1);
      if (!this.nearShop(x, z)) this.addCollider(x, z, 2.3);
    });
    scatter(new THREE.BoxGeometry(1.15, 1.0, 1.1), sootMat, wallCount * 2, (d, i) => {
      const seg = Math.floor(i / 2);
      const a = (seg / wallCount) * TAU;
      const off = (i % 2 ? 1 : -1) * 1.4;
      const x = cit.x + Math.cos(a) * wallR + Math.cos(a + Math.PI / 2) * off;
      const z = cit.z + Math.sin(a) * wallR + Math.sin(a + Math.PI / 2) * off;
      d.position.set(x, heightAt(x, z) + 3.2, z);
      d.rotation.set(0, -a + Math.PI / 2, 0);
      d.scale.set(1, 1, 1);
    });
    // A gap in the wall on the ward side, so the ramp is the way in.
    const wa = Math.atan2(REGIONS.citadel.ward.x - cit.x, REGIONS.citadel.ward.z - cit.z);
    for (let i = 0; i < 6; i++) {
      const p = spot("citadel", 6, citR * 0.5);
      const b = createBrazier(1.1);
      b.group.position.set(p.x, heightAt(p.x, p.z), p.z);
      this.group.add(b.group);
      this.braziers.push(b);
      this.addCollider(p.x, p.z, 0.5);
    }
    for (let i = 0; i < 12; i++) {
      const p = spot("citadel", 14, citR * 0.9);
      const g = new THREE.Group();
      g.position.set(p.x, heightAt(p.x, p.z), p.z);
      g.rotation.set((rand() - 0.5) * 0.3, rand() * TAU, (rand() - 0.5) * 0.3);
      put(g, new THREE.TorusGeometry(0.72, 0.12, 5, 12), ironMat, [0, 0.72, 0], [0, 0, 0]);
      put(g, new THREE.BoxGeometry(2.2, 0.16, 0.16), ironMat, [0.5, 0.2, 0.3], [0, 0.3, 0.1]);
      this.group.add(g);
    }
    // The gate side stays clear of wall, so the ramp reads as the entrance.
    this.citadelGateAngle = wa;

    /* --- Radiant Zenith: gold stairs, light motes, tall slim statues --- */
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xe8d9ae, roughness: 0.45, metalness: 0.28, emissive: 0x6a5a2a, emissiveIntensity: 0.2, flatShading: true });
    const zenR = REGIONS.zenith.radius;
    const zen = REGIONS.zenith.center;
    for (let flight = 0; flight < 4; flight++) {
      const a = (flight / 4) * TAU + 0.4;
      for (let s = 0; s < 16; s++) {
        const r = 10 + s * (zenR * 0.62 / 16);
        const x = zen.x + Math.cos(a) * r;
        const z = zen.z + Math.sin(a) * r;
        const step = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.28, 1.05), goldMat);
        step.position.set(x, heightAt(x, z) + 0.12, z);
        step.rotation.y = -a;
        step.receiveShadow = true;
        this.group.add(step);
      }
    }
    this.zenithMotes = [];
    const moteMat = new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffe9b0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.5 });
    for (let i = 0; i < 34; i++) {
      const p = spot("zenith", 4, zenR * 0.9);
      const m = new THREE.Sprite(moteMat.clone());
      m.position.set(p.x, p.y + 1.2 + rand() * 3.2, p.z);
      m.scale.setScalar(0.7 + rand() * 0.9);
      this.group.add(m);
      this.zenithMotes.push({ sprite: m, base: p.y + 1.2 + rand() * 2.4, phase: rand() * 10 });
    }
    for (let i = 0; i < 10; i++) {
      const p = spot("zenith", 12, zenR * 0.88);
      const g = new THREE.Group();
      g.position.set(p.x, heightAt(p.x, p.z), p.z);
      g.rotation.y = Math.atan2(zen.x - p.x, zen.z - p.z);
      put(g, new THREE.CylinderGeometry(0.62, 0.8, 0.5, 6), goldMat, [0, 0.25, 0]);
      put(g, new THREE.CylinderGeometry(0.2, 0.32, 2.6, 7), goldMat, [0, 1.7, 0]);
      put(g, new THREE.SphereGeometry(0.24, 8, 6), goldMat, [0, 3.15, 0]);
      put(g, new THREE.TorusGeometry(0.34, 0.035, 4, 16), goldMat, [0, 3.62, 0], [Math.PI / 2, 0, 0]);
      this.group.add(g);
      this.addCollider(p.x, p.z, 0.7);
    }
  }

  buildTradingPostsReal() {
    const wood = new THREE.MeshStandardMaterial({ color: 0x5a4432, roughness: 0.95, flatShading: true });
    const dark = new THREE.MeshStandardMaterial({ color: 0x3b2d22, roughness: 1, flatShading: true });
    const keeperKind = { pedlar: "fox", reedmarket: "heron", ashcamp: "salamander", factor: "mole", tidepost: "crab", starfallcamp: "owl", rimepost: "cat", drownedstall: "turtle", forgecamp: "boar", skycamp: "goat" };
    for (const shop of SHOPS) {
      const { x, z } = shop;
      const y = heightAt(x, z);
      const region = REGIONS[shop.region] || REGIONS.forest;
      const cloth = new THREE.MeshStandardMaterial({ color: new THREE.Color(region.sun).lerp(new THREE.Color(region.fog), 0.45), roughness: 0.9, flatShading: true, side: THREE.DoubleSide });
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.rotation.y = Math.atan2(region.center.x - x, region.center.z - z);

      const counter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.9, 0.9), wood);
      counter.position.set(0, 0.45, 0);
      counter.castShadow = true;
      g.add(counter);
      const top = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 1.05), dark);
      top.position.set(0, 0.94, 0);
      g.add(top);

      for (const sx of [-1.5, 1.5]) {
        for (const sz of [-0.42, 0.42]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.4, 0.12), dark);
          post.position.set(sx, 1.2, sz);
          g.add(post);
        }
      }
      for (const s of [-1, 1]) {
        const panel = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 2.1), cloth);
        panel.position.set(s * 0.82, 2.36, 0);
        panel.rotation.z = -s * 0.26;
        g.add(panel);
      }

      const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.24), new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xffb14a, emissiveIntensity: 1.4, roughness: 0.4 }));
      lantern.position.set(1.5, 1.95, 0.5);
      g.add(lantern);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffc27a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.4 }));
      glow.position.set(1.5, 1.95, 0.5);
      glow.scale.set(3.4, 3.4, 1);
      g.add(glow);

      // A hanging sign with a gold coin: a stall reads as a shop from the road.
      const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.2, 5), dark);
      signPost.position.set(-1.5, 2.85, 0.5);
      g.add(signPost);
      const sign = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.62, 0.08), wood);
      sign.position.set(-1.5, 3.15, 0.5);
      g.add(sign);
      const coin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.2, 0.05, 12),
        new THREE.MeshStandardMaterial({ color: 0xffd88a, emissive: 0xffb14a, emissiveIntensity: 0.9, metalness: 0.5, roughness: 0.35 }),
      );
      coin.rotation.x = Math.PI / 2;
      coin.position.set(-1.5, 3.15, 0.56);
      g.add(coin);

      const keeper = createShopkeeper(keeperKind[shop.id] || "fox");
      this.batchModel(keeper.group);
      // Keep the keeper out of the scenery merge, so its limbs still move.
      keeper.group.traverse((o) => { if (o.isMesh) o.userData.keep = true; });
      keeper.group.position.set(0, 0, -1.15);
      keeper.group.rotation.y = 0;
      g.add(keeper.group);

      this.group.add(g);
      this.addCollider(x, z, 1.4);
      this.shopPosts[shop.id] = { group: g, x, z, glow, keeper };
    }
  }

  // Treasure chests from the same list the game reads, so the mesh and the
  // save always describe the same box.
  buildChests() {
    const wood = new THREE.MeshStandardMaterial({ color: 0x5a3f2a, roughness: 0.9, flatShading: true });
    const gold = new THREE.MeshStandardMaterial({ color: 0xe6c98f, metalness: 0.5, roughness: 0.35 });
    for (const c of CHESTS) {
      const y = heightAt(c.x, c.z);
      const g = new THREE.Group();
      g.position.set(c.x, y, c.z);
      g.rotation.y = this.rand() * TAU;

      const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.52, 0.62), wood);
      body.position.y = 0.26;
      body.castShadow = true;
      g.add(body);
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 0.66), gold);
      band.position.y = 0.28;
      g.add(band);

      const lidPivot = new THREE.Group();
      lidPivot.position.set(0, 0.52, -0.31);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.99, 0.16, 0.66), wood);
      lid.position.set(0, 0.08, 0.31);
      lid.castShadow = true;
      lidPivot.add(lid);
      const lidBand = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.7), gold);
      lidBand.position.set(0, 0.08, 0.31);
      lidPivot.add(lidBand);
      g.add(lidPivot);

      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffd27a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.34 }));
      glow.position.set(0, 0.9, 0);
      glow.scale.set(1.7, 1.7, 1);
      g.add(glow);

      this.group.add(g);
      this.chests[c.id] = { id: c.id, group: g, lid: lidPivot, glow, pos: { x: c.x, z: c.z }, open: false, fade: 0 };
    }
  }

  // Gathering nodes. Each land grows one kind of material on a golden-angle
  // spiral, so every node is reachable on foot and no two sit on top of each
  // other. Nodes steer clear of gates, traders, chests and the keepers.
  buildGatherNodes() {
    this.nodes = [];
    const rand = this.rand;
    const KEEPERS = {
      frost: [176, 140], sunken: [-148, 112], citadel: [156, -186], zenith: [-186, 246],
    };
    const busy = [];
    for (const s of Object.values(this.shopPosts)) busy.push({ x: s.x, z: s.z });
    for (const c of Object.values(this.chests)) if (c.pos) busy.push(c.pos);
    for (const id in GATHER) {
      const def = REGIONS[id];
      const g = GATHER[id];
      const kind = NODE_KINDS[g.kind];
      if (!def || !kind || !def.center) continue;
      const ward = def.ward || def.center;
      const maxR = def.radius * 0.72;
      const keeper = KEEPERS[id];
      let placed = 0;
      for (let i = 0; i < g.count * 10 && placed < g.count; i++) {
        const a = i * 2.399963 + (def.center.x + def.center.z) * 0.01;
        const r = 11 + Math.sqrt((i + 0.5) / (g.count * 10)) * (maxR - 11);
        const x = def.center.x + Math.cos(a) * r;
        const z = def.center.z + Math.sin(a) * r;
        if (Math.hypot(x - ward.x, z - ward.z) < 9) continue;
        if (keeper && Math.hypot(x - keeper[0], z - keeper[1]) < 13) continue;
        if (busy.some((b) => Math.hypot(x - b.x, z - b.z) < 9)) continue;
        if (waterClearance(x, z) < 1) continue;
        if (Math.hypot(x, z + 6) < 16) continue;

        const y = heightAt(x, z);
        const gGroup = new THREE.Group();
        gGroup.position.set(x, y, z);
        gGroup.rotation.y = rand() * TAU;
        const mat = new THREE.MeshStandardMaterial({
          color: kind.color, emissive: kind.color, emissiveIntensity: 0.42,
          roughness: 0.65, metalness: 0.08, flatShading: true,
        });
        const darkMat = new THREE.MeshStandardMaterial({ color: 0x4a4a40, roughness: 1, flatShading: true });
        if (g.kind === "herb") {
          for (let s = 0; s < 3; s++) {
            const aa = (s / 3) * TAU + rand() * 0.6;
            put(gGroup, new THREE.ConeGeometry(0.09, 0.75 + rand() * 0.4, 4), mat,
              [Math.cos(aa) * 0.16, 0.35, Math.sin(aa) * 0.16],
              [Math.sin(aa) * 0.22, rand() * TAU, -Math.cos(aa) * 0.22]);
          }
        } else if (g.kind === "ore") {
          for (let s = 0; s < 3; s++) {
            const aa = (s / 3) * TAU + rand();
            put(gGroup, new THREE.DodecahedronGeometry(0.24 + rand() * 0.18, 0), darkMat,
              [Math.cos(aa) * 0.24, 0.18, Math.sin(aa) * 0.24],
              [rand() * TAU, rand() * TAU, rand() * TAU]);
          }
          put(gGroup, new THREE.OctahedronGeometry(0.16, 0), mat, [0, 0.3, 0], [0.3, rand(), 0.2]);
        } else if (g.kind === "crystal") {
          for (let s = 0; s < 3; s++) {
            const aa = (s / 3) * TAU + rand();
            put(gGroup, new THREE.OctahedronGeometry(0.18 + rand() * 0.16, 0), mat,
              [Math.cos(aa) * 0.2, 0.3 + rand() * 0.2, Math.sin(aa) * 0.2],
              [rand() * 0.4, rand() * TAU, rand() * 0.4], [0.8, 1.5, 0.8]);
          }
        } else if (g.kind === "relic") {
          put(gGroup, new THREE.BoxGeometry(0.7, 0.26, 0.42), darkMat, [0, 0.12, 0], [0.1, 0.4, 0.16]);
          put(gGroup, new THREE.BoxGeometry(0.5, 0.3, 0.5), mat, [0.22, 0.32, 0.12], [0.3, rand() * TAU, 0.2]);
          put(gGroup, new THREE.TorusGeometry(0.2, 0.03, 4, 12), mat, [-0.24, 0.3, -0.1], [Math.PI / 2, 0.4, 0]);
        } else if (g.kind === "ashsteel") {
          put(gGroup, new THREE.DodecahedronGeometry(0.36, 0), darkMat, [0, 0.22, 0], [0.4, rand() * TAU, 0.2], [1.2, 0.8, 1.2]);
          put(gGroup, new THREE.IcosahedronGeometry(0.16, 0), mat, [0.1, 0.34, 0.08]);
          put(gGroup, new THREE.ConeGeometry(0.08, 0.4, 4), mat, [-0.2, 0.34, 0.16], [0.3, 0, -0.4]);
        } else {
          put(gGroup, new THREE.ConeGeometry(0.5, 0.3, 7), mat, [0, 0.13, 0], [0, rand() * TAU, 0], [1, 1, 1]);
          for (let s = 0; s < 3; s++) {
            const aa = (s / 3) * TAU + rand();
            put(gGroup, new THREE.TetrahedronGeometry(0.1, 0), mat,
              [Math.cos(aa) * 0.26, 0.2, Math.sin(aa) * 0.26], [rand(), rand(), rand()]);
          }
        }
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({
          map: glowTexture(), color: kind.color, transparent: true,
          blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.3,
        }));
        glow.position.y = 0.55;
        glow.scale.setScalar(2.2);
        gGroup.add(glow);
        this.group.add(gGroup);
        this.nodes.push({
          id: `${id}-${placed}`, region: id, kind: g.kind, item: kind.item,
          x, z, mesh: gGroup, glow, alive: true, regrow: 0,
        });
        placed++;
      }
    }
    this.makeNodeMarker();
  }

  // One ring marks the nearest gather node, so a patch of moonleaf is easy to
  // pick out of the undergrowth without a mesh on every node.
  makeNodeMarker() {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffe6a8, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending,
      depthWrite: false, side: THREE.DoubleSide,
    });
    const marker = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.88, 24), mat);
    marker.rotation.x = -Math.PI / 2;
    marker.visible = false;
    this.group.add(marker);
    this.nodeMarker = marker;
  }

  takeNode(node) {
    if (!node || !node.alive) return false;
    node.alive = false;
    node.regrow = 90;
    node.mesh.visible = false;
    node.glow.visible = false;
    return true;
  }

  resetNodes() {
    for (const n of this.nodes) {
      n.alive = true;
      n.regrow = 0;
      n.mesh.visible = true;
      n.glow.visible = true;
    }
  }

  openChestMesh(id) {
    const c = this.chests && this.chests[id];
    if (!c || c.open) return false;
    c.open = true;
    c.lid.rotation.x = -1.15;
    c.glow.material.color.setHex(0xd8d2c0);
    c.glow.material.opacity = 0.2;
    c.fade = 0.7;
    return true;
  }

  buildRegionGates() {
    for (const id of OUTER_REGIONS) {
      const def = REGIONS[id];
      if (!def.ward) continue;
      const { x, z } = def.ward;
      const y = heightAt(x, z);
      const dirX = x - REGIONS.forest.center.x;
      const dirZ = z - REGIONS.forest.center.z;
      const len = Math.hypot(dirX, dirZ) || 1;
      const rot = Math.atan2(dirX / len, dirZ / len);
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.rotation.y = rot;
      this.group.add(g);

      const stone = new THREE.MeshStandardMaterial({ color: 0x707468, roughness: 1, flatShading: true, map: tiled(stoneTexture(), 1, 2) });
      const dark = new THREE.MeshStandardMaterial({ color: 0x4a4f46, roughness: 1, flatShading: true });
      for (const s of [-1, 1]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, 6.6, 7), stone);
        col.position.set(s * 3.2, 3.3, 0);
        col.castShadow = true;
        g.add(col);
        const base = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 0.5, 7), dark);
        base.position.set(s * 3.2, 0.25, 0);
        g.add(base);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.7, 0.7, 7), dark);
        cap.position.set(s * 3.2, 6.85, 0);
        g.add(cap);
        for (let k = 0; k < 3; k++) {
          const glyph = new THREE.Mesh(new THREE.RingGeometry(0.14, 0.24, 5), dark);
          glyph.position.set(s * 3.2, 1.7 + k * 1.5, 0.78);
          g.add(glyph);
        }
      }
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.8, 1.5), dark);
      lintel.position.y = 7.3;
      lintel.castShadow = true;
      g.add(lintel);

      const barrierMat = new THREE.MeshBasicMaterial({
        color: 0x9fe8d0, transparent: true, opacity: 0.2,
        side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
      });
      const barrier = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 6.6), barrierMat);
      barrier.position.y = 3.3;
      g.add(barrier);

      const runeMat = new THREE.MeshStandardMaterial({ color: 0xd8e8e0, emissive: 0x6a3a5a, emissiveIntensity: 1.1, roughness: 0.5, metalness: 0.3 });
      const rune = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.72, 6), runeMat);
      rune.position.set(0, 7.3, 0.8);
      g.add(rune);

      const sealR = regionSealRadius(def);
      const sealRing = sealRingWall(def.center, sealR, 6.6, barrierMat, 0xd8fff0, Math.max(80, Math.ceil((TAU * sealR) / 3.0)));
      this.group.add(sealRing);
      this.regionGates[id] = { id, group: g, barrier, barrierMat, rune, sealRing, open: false, pos: { x, z } };
      for (const s of [-1, 1]) {
        this.addCollider(x + Math.cos(rot) * 3.2 * s, z - Math.sin(rot) * 3.2 * s, 1.0);
      }
      for (const s of [-1, 0, 1]) {
        this.blockers.push({
          x: x + Math.cos(rot) * 1.9 * s,
          z: z - Math.sin(rot) * 1.9 * s,
          r: 1.45,
          active: () => !this.regionGates[id].open,
        });
      }
    }
  }

  buildWorldEdge() {
    // The outer clamp is the last wall the player can meet. Give it a visible
    // mist curtain on the same curve, so the edge of the map is not an
    // invisible stop and the wall matches the ground the player can reach.
    const edgeMat = new THREE.MeshBasicMaterial({ color: 0x9fe8d0, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const edge = sealRingWall(WORLD_EDGE, 1, 10, edgeMat, 0xd8fff0, 240, 1, 4.5, (a) => {
      const r = worldEdgeRadius(a) * WORLD_EDGE.inset;
      return { x: Math.cos(a) * r, z: Math.sin(a) * r };
    });
    this.group.add(edge);
    this.worldEdge = edge;
    this.worldEdgeMat = edgeMat;
  }

  /* ---------- runtime ---------- */
  wadingAt(x, z) {
    for (const p of this.marshPools) {
      if (Math.hypot(x - p.x, z - p.z) < p.r * 0.9) return true;
    }
    return false;
  }

  // The first cluster a bolt passes through shatters; returns it so the game
  // can play the blast, or null when the bolt hit no crystal.
  shatterCrystal(prev, pos, radius) {
    for (const c of this.crystalClusters) {
      if (c.alive && segmentDistance3(c, prev, pos) <= c.r + radius) {
        this.setCrystal(c, false, 20);
        return c;
      }
    }
    return null;
  }

  setCrystal(c, alive, regrow = 0) {
    c.alive = alive;
    c.regrow = alive ? 0 : regrow;
    c.mesh.visible = alive;
    c.glow.visible = alive;
  }

  resetRegionHazards() {
    for (const c of this.crystalClusters) this.setCrystal(c, true);
    for (const v of this.emberVents) v.scorched = false;
    for (const h of this.hazards) { h.striking = false; h.wasStriking = false; }
  }

  addCollider(x, z, r) {
    this.colliders.push({ x, z, r });
  }

  /* The handles the World keeps for itself: a glow that pulses, a group that
     lifts or fades. A handled mesh must never be merged, and a handled group
     keeps its own moving parts. */
  hardRefs() {
    const set = new Set();
    const gather = (value, depth = 0) => {
      if (!value || depth > 3) return;
      if (value.isObject3D) { set.add(value); return; }
      if (Array.isArray(value)) { for (const item of value) gather(item, depth + 1); return; }
      if (typeof value !== "object") return;
      for (const key in value) gather(value[key], depth + 1);
    };
    for (const key in this) {
      if (key === "group" || key === "scene") continue;
      gather(this[key], 1);
    }
    return set;
  }

  /* Wildlife and shopkeepers are built from many tiny pieces. Bake the still
     pieces under each moving group into one mesh per material, so heads, wings
     and arms still move but cost one draw call per material instead of one per
     piece. The pieces stay inside their own group, so animation still works. */
  batchModel(root) {
    const buckets = new Map();
    root.traverse((child) => {
      if (!child.isMesh) return;
      if (child.isInstancedMesh || child.isSkinnedMesh) return;
      if (child.userData.keep || child.userData.noMerge) return;
      // A mesh with children (antler tines, for example) stays as their holder.
      if (child.children.length) return;
      const mat = child.material;
      const geo = child.geometry;
      const parent = child.parent;
      if (!mat || Array.isArray(mat) || !geo || !parent) return;
      const key = `${parent.uuid}|${mat.uuid}|${geo.index ? "i" : "n"}|${Object.keys(geo.attributes).sort().join(",")}|${child.castShadow ? 1 : 0}|${child.receiveShadow ? 1 : 0}`;
      if (!buckets.has(key)) buckets.set(key, { parent, list: [] });
      buckets.get(key).list.push(child);
    });
    let merged = 0;
    for (const { parent, list } of buckets.values()) {
      if (list.length < 2) continue;
      const pieces = [];
      for (const mesh of list) {
        mesh.updateMatrix();
        const piece = mesh.geometry.clone();
        piece.applyMatrix4(mesh.matrix);
        pieces.push(piece);
      }
      const geometry = mergeGeometries(pieces, false);
      for (const piece of pieces) piece.dispose();
      if (!geometry) continue;
      const mesh = new THREE.Mesh(geometry, list[0].material);
      mesh.castShadow = list[0].castShadow;
      mesh.receiveShadow = list[0].receiveShadow;
      mesh.matrixAutoUpdate = false;
      for (const old of list) old.removeFromParent();
      parent.add(mesh);
      merged++;
    }
    return merged;
  }

  /* Props that used to be pure decoration became real obstacles: if a solid
     thing stands on the ground and is wide enough to see, it now stops a walk.
     Flat decals, hanging tops and glowing effects are skipped. */
  addDecorColliders(keep) {
    const box = new THREE.Box3();
    const centre = new THREE.Vector3();
    const size = new THREE.Vector3();
    const additions = [];
    this.group.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.visible) return;
      if (keep.has(o)) return;
      const mat = o.material;
      if (!mat || mat.transparent || mat.blending === THREE.AdditiveBlending) return;
      if (o.userData.noCollide) return;
      box.setFromObject(o);
      if (box.isEmpty()) return;
      box.getSize(size);
      box.getCenter(centre);
      if (size.y < 0.7 || size.y > 6) return;
      const radius = Math.max(size.x, size.z) * 0.42;
      if (radius < 0.42 || radius > 3.2) return;
      const ground = heightAt(centre.x, centre.z);
      if (box.min.y > ground + 1.1) return;
      if (this.hasColliderNear(centre.x, centre.z, radius * 0.7)) return;
      additions.push({ x: centre.x, z: centre.z, r: radius });
    });
    for (const c of additions) this.addCollider(c.x, c.z, c.r);
  }

  hasColliderNear(x, z, maxGap) {
    for (const c of this.colliders) {
      if (Math.hypot(c.x - x, c.z - z) < c.r + maxGap) return true;
    }
    return false;
  }

  /* Thousands of small meshes meant thousands of draw calls. The ones that
     never move are baked into one mesh per material inside their own group,
     so the view still culls a whole clearing at a time. */
  mergeStatic(hard) {
    // Every still piece that shares a material becomes one mesh. Draw calls are
    // the cost that hurts weak laptops, and a few big meshes beat a thousand
    // small ones. Pieces that belong to a moving group are baked into that
    // group, so its motion still carries them.
    const buckets = new Map();
    this.group.traverse((child) => {
      if (!child.isMesh) return;
      if (child.isInstancedMesh || child.isSkinnedMesh || child.children.length) return;
      if (child.userData.keep || hard.has(child)) return;
      let anchor = this.group;
      let node = child.parent;
      while (node && node !== this.group) {
        if (hard.has(node)) {
          if (node.isMesh) return;
          anchor = node;
          break;
        }
        node = node.parent;
      }
      const geo = child.geometry;
      const key = `${anchor.uuid}|${child.material.uuid}|${geo.index ? "i" : "n"}|${Object.keys(geo.attributes).sort().join(",")}|${child.castShadow ? 1 : 0}|${child.receiveShadow ? 1 : 0}`;
      if (!buckets.has(key)) buckets.set(key, { anchor, list: [] });
      buckets.get(key).list.push(child);
    });

    const anchorSpace = new THREE.Matrix4();
    const local = new THREE.Matrix4();
    let merged = 0;
    for (const { anchor, list } of buckets.values()) {
      if (list.length < 2) continue;
      anchorSpace.copy(anchor.matrixWorld).invert();
      const pieces = [];
      for (const mesh of list) {
        const piece = mesh.geometry.clone();
        mesh.updateWorldMatrix(true, false);
        local.copy(anchorSpace).multiply(mesh.matrixWorld);
        piece.applyMatrix4(local);
        pieces.push(piece);
      }
      const geometry = mergeGeometries(pieces, false);
      for (const piece of pieces) piece.dispose();
      if (!geometry) continue;
      const mesh = new THREE.Mesh(geometry, list[0].material);
      mesh.castShadow = list[0].castShadow;
      mesh.receiveShadow = list[0].receiveShadow;
      mesh.matrixAutoUpdate = false;
      anchor.add(mesh);
      for (const old of list) old.removeFromParent();
      merged++;
    }
    this.mergedMeshes = merged;
  }

  /* One pass at the end of the build: shade the scenery smooth and give every
     low-poly form more sides, so the whole world matches the softer cast.
     Sizes and radii stay the same, so colliders and height queries do not move. */
  smoothScenery() {
    const mats = new Set();
    const swap = new Map();
    const up = (geo) => {
      if (!geo) return geo;
      if (swap.has(geo)) return swap.get(geo);
      const t = geo.type, p = geo.parameters || {};
      let g = geo;
      if (t === "DodecahedronGeometry" || t === "IcosahedronGeometry") {
        // Small props stay lean: flowers keep 20 faces, pebbles 80, only
        // forms a hand spans get the full 180.
        const r = p.radius || 1;
        const need = r < 0.12 ? 0 : r < 0.45 ? 1 : 2;
        if ((p.detail || 0) < need) g = new THREE.IcosahedronGeometry(r, need);
      } else if (t === "SphereGeometry") {
        const r = p.radius || 1;
        const w = p.widthSegments || 12, h = p.heightSegments || 8;
        const minW = r < 0.25 ? 10 : 18, minH = r < 0.25 ? 6 : 12;
        if (w < minW || h < minH) g = new THREE.SphereGeometry(r, Math.max(minW, w), Math.max(minH, h), p.phiStart || 0, p.phiLength ?? TAU, p.thetaStart || 0, p.thetaLength ?? Math.PI);
      } else if (t === "ConeGeometry") {
        const rs = p.radialSegments || 8;
        const r = p.radius || 0;
        // Reeds and other thin stems only need 6 sides; the thinnest 4.
        const need = r < 0.03 ? 4 : r < 0.08 ? 6 : 16;
        if (rs < need) g = new THREE.ConeGeometry(p.radius || 1, p.height || 1, need, p.heightSegments || 1, !!p.openEnded, p.thetaStart || 0, p.thetaLength ?? TAU);
      } else if (t === "CylinderGeometry") {
        const rs = p.radialSegments || 8;
        const rmax = Math.max(p.radiusTop || 0, p.radiusBottom || 0);
        const thin = (p.radiusTop || 0) < 0.05 && (p.radiusBottom || 0) < 0.08;
        // Stems and pins stay at 6 sides (4 for hair-thin stems), never 8+.
        const need = rmax < 0.02 ? 4 : rmax < 0.08 ? 6 : thin ? 8 : 16;
        if (rs < need) g = new THREE.CylinderGeometry(p.radiusTop ?? 1, p.radiusBottom ?? 1, p.height || 1, need, p.heightSegments || 1, !!p.openEnded, p.thetaStart || 0, p.thetaLength ?? TAU);
      }
      if (g !== geo) { g.computeVertexNormals(); swap.set(geo, g); }
      return g;
    };
    this.group.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const ng = up(o.geometry);
      if (ng !== o.geometry) o.geometry = ng;
      const list = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of list) if (m && m.isMeshStandardMaterial && m.flatShading) mats.add(m);
    });
    for (const m of mats) { m.flatShading = false; m.needsUpdate = true; }
  }

  finishScenery() {
    this.group.updateMatrixWorld(true);
    const hard = this.hardRefs();
    this.addDecorColliders(hard);
    this.mergeStatic(hard);
    this.group.updateMatrixWorld(true);
  }

  // Small animals that make each land feel alive. They are visual only: no
  // colliders and no effect on saves or combat.
  buildWildlife() {
    const rand = this.rand;
    const pick = (arr) => arr[Math.floor(rand() * arr.length)];
    const blocked = (x, z) => {
      if (this.nearShop(x, z, 6)) return true;
      for (const shop of SHOPS) if (Math.hypot(x - shop.x, z - shop.z) < 7) return true;
      for (const id of OUTER_REGIONS) {
        const w = REGIONS[id].ward;
        if (w && Math.hypot(x - w.x, z - w.z) < 10) return true;
      }
      return false;
    };
    const add = (model, x, z, y, face = rand() * TAU) => {
      this.batchModel(model.group);
      model.group.position.set(x, y, z);
      model.group.rotation.y = face;
      model.group.traverse((o) => { if (o.isMesh) o.castShadow = false; });
      this.group.add(model.group);
      this.wildlife.push(model);
    };
    const scatter = (make, count, regionId, opts = {}) => {
      const r = REGIONS[regionId] || REGIONS.forest;
      const min = opts.min ?? 8;
      const max = opts.max ?? r.radius * 0.82;
      for (let i = 0; i < count; i++) {
        for (let tries = 0; tries < 30; tries++) {
          const a = rand() * TAU;
          const dist = min + Math.sqrt(rand()) * Math.max(0, max - min);
          const x = r.center.x + Math.cos(a) * dist;
          const z = r.center.z + Math.sin(a) * dist;
          if (blocked(x, z)) continue;
          if (opts.ground && pathDistance(x, z) < 4.5) continue;
          if (opts.ground && opts.places !== false && this.nearPlace(x, z)) continue;
          if (waterClearance(x, z) < (opts.water ?? 2.4)) continue;
          const lift = typeof opts.lift === "function" ? opts.lift() : (opts.lift ?? 0);
          add(make(), x, z, heightAt(x, z) + lift, rand() * TAU);
          break;
        }
      }
    };

    // Whispering Forest: butterflies, songbirds, rabbits and a pair of deer.
    scatter(() => createButterfly(pick([0xf0b84a, 0xe890b8, 0x7ec8f0, 0xf0e0b0]), 0.7 + rand() * 0.5), 9, "forest", { lift: () => 0.5 + rand() * 0.7, water: 1.2, min: 4, max: 58 });
    scatter(() => createBird({ body: 0x6a5a48, wing: 0x3a3028, belly: 0xd8c8a8, peck: true, size: 0.8 + rand() * 0.25 }), 4, "forest", { ground: true, lift: 0 });
    scatter(() => createRabbit({ color: pick([0xc8a882, 0xb09070, 0xd8c0a0]), size: 0.9 + rand() * 0.2 }), 5, "forest", { ground: true });
    scatter(() => createDeer({ color: 0x9a7a5a, antlers: rand() < 0.6, graze: true, size: 0.95 + rand() * 0.1 }), 2, "forest", { ground: true, min: 16, max: 62 });

    // Gloomroot Marsh: herons at the water edge, frogs and marsh butterflies.
    scatter(() => createBird({ body: 0x9aa8b0, wing: 0x4a5a64, belly: 0xd0d8d8, beak: 0xd8c070, longNeck: true, longBeak: true, legs: 0x4a5048, peck: true, size: 1.0 }), 3, "marsh", { water: 0.6, places: false, lift: 0 });
    scatter(() => createFrog({ color: pick([0x6a9a4a, 0x7aa858, 0x5a8a5a]), size: 0.8 + rand() * 0.3 }), 5, "marsh", { ground: true, places: false, water: -1.6 });
    scatter(() => createButterfly(pick([0x9fd8b0, 0xe8d080]), 0.65 + rand() * 0.4), 4, "marsh", { lift: () => 0.45 + rand() * 0.6, water: 1.0, min: 4, max: 48 });

    // Emberfall Wastes: a few soot-dark crows.
    scatter(() => createBird({ body: 0x3a3030, wing: 0x1a1616, beak: 0x8a7a68, flying: true, size: 0.85 }), 4, "ember", { lift: () => 5 + rand() * 4, water: -99, min: 5, max: 52 });

    // Crystal Caverns: pale bats circling the stone.
    scatter(() => createBat({ color: 0x4a4660, size: 0.9 + rand() * 0.3 }), 6, "caverns", { lift: () => 2.5 + rand() * 3.5, water: -99, min: 4, max: 52 });

    // Tidefall Shore: gulls overhead, crabs on the sand.
    scatter(() => createBird({ body: 0xf0f0e8, wing: 0x9aa4ac, beak: 0xe8b040, flying: true, size: 0.9 }), 5, "shore", { lift: () => 5 + rand() * 5, water: -99, min: 5, max: 50 });
    scatter(() => createCrab({ color: pick([0xd86a3a, 0xe08a50, 0xc85a40]), size: 0.8 + rand() * 0.35 }), 7, "shore", { ground: true, places: false, water: -1.2, min: 5, max: 50 });
    scatter(() => createButterfly(pick([0xf0d070, 0xf0e0c0]), 0.7 + rand() * 0.4), 5, "shore", { lift: () => 0.5 + rand() * 0.7, water: 1.2, min: 4, max: 50 });

    // Starfall Hollow: night bats and pale glowing butterflies.
    scatter(() => createBat({ color: 0x3a3660, size: 0.85 + rand() * 0.3 }), 6, "starfall", { lift: () => 2.5 + rand() * 3.5, water: -99, min: 4, max: 48 });
    scatter(() => createButterfly(0x8ab8f0, 0.7 + rand() * 0.4), 4, "starfall", { lift: () => 0.5 + rand() * 0.6, water: 1.2, min: 4, max: 46 });
    scatter(() => createRabbit({ color: 0xb8b0c8, size: 0.85, still: true }), 2, "starfall", { ground: true });

    // Frostveil Pass: white hares and snow birds on the wing.
    scatter(() => createRabbit({ color: 0xf0f4f8, belly: 0xffffff, size: 0.9 + rand() * 0.15 }), 4, "frost", { ground: true });
    scatter(() => createBird({ body: 0xf0f4f8, wing: 0xc8d4e0, beak: 0xd8b050, flying: true, size: 0.8 }), 3, "frost", { lift: () => 5 + rand() * 5, water: -99, min: 5, max: 50 });

    // The Sunken Court: a few bats and frogs by the still water.
    scatter(() => createBat({ color: 0x3a4a48, size: 0.85 + rand() * 0.25 }), 4, "sunken", { lift: () => 2.5 + rand() * 3, water: -99, min: 4, max: 48 });
    scatter(() => createFrog({ color: 0x4a8a6a, size: 0.8 + rand() * 0.25 }), 3, "sunken", { ground: true, places: false, water: -1.4 });

    // Ashen Citadel: dark crows above the forge walls.
    scatter(() => createBird({ body: 0x2a2428, wing: 0x181418, beak: 0x5a5048, flying: true, size: 0.9 }), 4, "citadel", { lift: () => 5 + rand() * 5, water: -99, min: 5, max: 50 });

    // Radiant Zenith: gold butterflies, white birds and a pale stag.
    scatter(() => createButterfly(pick([0xf0ca70, 0xf0dca0]), 0.75 + rand() * 0.4), 6, "zenith", { lift: () => 0.5 + rand() * 0.7, water: 1.2, min: 4, max: 46 });
    scatter(() => createBird({ body: 0xf8f4e8, wing: 0xd8d0c0, beak: 0xe8c060, flying: true, size: 0.85 }), 3, "zenith", { lift: () => 5 + rand() * 5, water: -99, min: 5, max: 48 });
    scatter(() => createDeer({ color: 0xe8dcc0, antlers: true, graze: true, size: 1.0 }), 1, "zenith", { ground: true, min: 10, max: 42 });

    // A few frogs around the forest pond, and fish in the lake.
    for (let i = 0; i < 6; i++) {
      for (let tries = 0; tries < 12; tries++) {
        const a = rand() * TAU;
        const r = 4.4 + rand() * 2.0;
        const x = PLACES.pond.x + Math.cos(a) * r;
        const z = PLACES.pond.z + Math.sin(a) * r;
        if (blocked(x, z) || pathDistance(x, z) < 2.5) continue;
        add(createFrog({ color: pick([0x6a9a4a, 0x7aa858]), size: 0.8 + rand() * 0.3 }), x, z, heightAt(x, z) + 0.02, rand() * TAU);
        break;
      }
    }
    for (let i = 0; i < 7; i++) {
      const a = rand() * TAU;
      const r = Math.sqrt(rand()) * WATER.lake.r * 0.6;
      const x = WATER.lake.x + Math.cos(a) * r;
      const z = WATER.lake.z + Math.sin(a) * r;
      const fish = createFish(pick([0x8fd8e8, 0xe8b060, 0x9ad8b0]), 0.7 + rand() * 0.6);
      this.batchModel(fish.group);
      fish.group.position.set(x, 0.14 + rand() * 0.18, z);
      fish.group.rotation.y = rand() * TAU;
      fish.group.traverse((o) => { if (o.isMesh) o.castShadow = false; });
      this.group.add(fish.group);
      this.wildlife.push(fish);
    }
  }

  resolveCollisions(pos, radius) {
    const all = this.colliders.concat(this.blockers);
    for (const c of all) {
      if (c.active && !c.active()) continue;
      if (!c.r) continue;
      const dx = pos.x - c.x, dz = pos.z - c.z;
      const d = Math.hypot(dx, dz);
      const min = c.r + radius;
      if (d < min && d > 0.0001) {
        const push = (min - d);
        pos.x += (dx / d) * push;
        pos.z += (dz / d) * push;
      } else if (d <= 0.0001) {
        pos.x += min;
      }
    }
    this.clampToRegion(pos);
  }

  clampToRegion(pos) {
    // The playable world is one continuous map now, so only the outer edge is
    // clamped — each region is walled off by its own ward gate instead. The
    // edge follows every land, so no outer land is cut off.
    const dx = pos.x - WORLD_EDGE.x, dz = pos.z - WORLD_EDGE.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.0001) return;
    const limit = worldEdgeRadius(Math.atan2(dz, dx)) * WORLD_EDGE.inset;
    if (d > limit) {
      const k = limit / d;
      pos.x = WORLD_EDGE.x + dx * k;
      pos.z = WORLD_EDGE.z + dz * k;
    }
  }

  openRegion(id) {
    const gate = this.regionGates[id];
    if (!gate || gate.open) return false;
    gate.open = true;
    gate.barrier.visible = false;
    gate.sealRing.visible = false;
    gate.rune.material.emissive.setHex(0x9fe8b0);
    gate.rune.material.color.setHex(0xe8fff0);
    return true;
  }

  cleanseBloom(i) {
    const b = this.blooms[i];
    if (!b || b.cleansed) return false;
    b.cleansed = true;
    b.cleanseT = 0.001;
    return true;
  }

  burnBrambles() {
    if (this.bramblesBurned) return false;
    this.bramblesBurned = true;
    this.brambleBurnT = 0.001;
    return true;
  }

  openGate() {
    if (this.gateOpen) return false;
    this.gateOpen = true;
    this.gateOpenT = 0.001;
    this.gateRuneMat.emissive.setHex(0x6fd8b0);
    this.gateRuneMat.color.setHex(0xc8ffe0);
    return true;
  }

  openVault() {
    if (this.vaultOpen) return false;
    this.vaultOpen = true;
    this.vaultOpenT = 0.001;
    this.relicSeed.visible = true;
    this.relicGlow.visible = true;
    return true;
  }

  setArenaBarrier(on) {
    this.arenaBarrier.visible = on;
    this.arenaBarrierActive = on;
  }

  update(dt, time, focus = null) {
    this.time = time;
    this.windTime.value = time;
    // Clouds drift and wrap around the wood, so the same banks keep passing.
    for (const c of this.clouds) {
      const p = c.sprite.position;
      p.x += c.drift * dt;
      if (p.x > c.r) p.x = -c.r;
    }
    if (this.water) {
      this.water.position.y = Math.sin(time * 0.9) * 0.03;
      this.water.material.opacity = 0.85 + Math.sin(time * 0.7) * 0.03;
      if (this.pondMap) {
        this.pondMap.offset.x = Math.sin(time * 0.11) * 0.025;
        this.pondMap.offset.y = time * 0.014;
      }
      if (this.pondBump) {
        this.pondBump.offset.x = time * 0.026;
        this.pondBump.offset.y = time * 0.038;
      }
    }
    if (this.pondGlow) this.pondGlow.material.opacity = 0.05 + Math.sin(time * 1.3) * 0.015;
    if (this.flows) for (const f of this.flows) {
      f.map.offset.y -= dt * f.speed;
      if (f.bump) {
        f.bump.offset.y -= dt * (f.bumpSpeed ?? f.speed * 0.5);
        f.bump.offset.x = Math.sin(time * 0.17 + f.speed * 9) * 0.04;
      }
    }
    if (this.lakeMesh) this.lakeMesh.position.y = this.lakeY + Math.sin(time * 0.6) * 0.02;
    if (this.fallFoam) this.fallFoam.material.opacity = 0.44 + Math.sin(time * 3.1) * 0.12;
    if (this.fallMist) this.fallMist.material.opacity = 0.17 + Math.sin(time * 1.7) * 0.06;
    for (const id in this.regionGates) {
      const gt = this.regionGates[id];
      if (!gt.open) gt.barrierMat.opacity = 0.15 + Math.sin(time * 2.1 + gt.pos.x * 0.07) * 0.06;
      gt.rune.rotation.z += dt * 0.55;
    }
    if (this.worldEdgeMat) this.worldEdgeMat.opacity = 0.12 + Math.sin(time * 0.7) * 0.025;

    // Ember vents breathe in a slow, readable cycle: warn, erupt, rest.
    for (const v of this.emberVents) {
      const t = (time + v.phase) % 4.4;
      const warn = t >= 2.7 && t < 3.5;
      const erupt = t >= 3.5 && t < 4.1;
      v.active = erupt;
      // A fast pulse, not a slow glow, is what makes "about to blow" read.
      const heat = erupt ? 1 : warn ? ((t - 2.7) / 0.8) * (0.6 + 0.4 * Math.sin(t * 26)) : 0;
      const h = 0.35 + heat * 1.85;
      v.wall.visible = heat > 0.01;
      v.wall.scale.set(1, h, 1);
      v.wall.position.y = v.y + 0.05 + h * 0.5;
      v.wallMat.opacity = heat * 0.5;
      v.ring.scale.setScalar(1 + heat * 0.45);
      v.mat.opacity = 0.22 + heat * 0.62;
      v.glow.material.opacity = 0.1 + heat * 0.55;
      v.glow.scale.set(4.4 + heat * 2.2, 3 + heat * 2.6, 1);
    }
    // Ground hazards: a bog breathes, an ash mark brightens before it falls.
    for (const h of this.hazards) {
      if (h.kind === "bog") {
        const k = Math.sin(time * 1.1 + h.phase);
        h.mat.opacity = 0.82 + k * 0.04;
        h.rimMat.opacity = 0.1 + k * 0.05;
        h.rim.scale.setScalar(1 + k * 0.02);
        continue;
      }
      const t = (time + h.phase) % h.period;
      const warn = t >= h.warnAt && t < h.strikeAt;
      h.striking = t >= h.strikeAt && t < h.strikeAt + 0.35;
      const heat = h.striking ? 1 : warn ? (t - h.warnAt) / (h.strikeAt - h.warnAt) : 0;
      h.mat.opacity = 0.12 + heat * 0.62;
      h.mesh.scale.setScalar(1 + heat * 0.1);
    }
    for (const c of this.crystalClusters) {
      if (!c.alive) continue;
      c.glow.material.opacity = 0.26 + Math.sin(time * 1.8 + c.x * 0.3) * 0.08;
      c.mesh.rotation.y += dt * 0.12;
    }

    for (const id in this.chests) {
      const c = this.chests[id];
      if (!c.open) {
        c.glow.material.opacity = 0.28 + Math.sin(time * 2.2 + c.pos.x * 0.4) * 0.09;
      } else if (c.fade > 0) {
        c.fade = Math.max(0, c.fade - dt);
        c.glow.material.opacity = c.fade * 0.28;
        if (c.fade === 0) c.glow.visible = false;
      }
    }
    for (const id in this.shopPosts) {
      const s = this.shopPosts[id];
      const near = !focus || Math.hypot(focus.x - s.x, focus.z - s.z) < 130;
      s.group.visible = near;
      if (!near) continue;
      if (s.glow) s.glow.material.opacity = 0.36 + Math.sin(time * 2.6 + s.x * 0.3) * 0.08;
      if (s.keeper) s.keeper.update(dt, time);
    }
    for (const w of this.wildlife) {
      const p = w.group.position;
      const near = !focus || Math.hypot(focus.x - p.x, focus.z - p.z) < 70;
      w.group.visible = near;
      if (near) w.update(dt, time);
    }
    // Gathering nodes breathe while they are there, and come back on their own.
    for (const n of this.nodes) {
      if (n.alive) {
        n.glow.position.y = 0.55 + Math.sin(time * 1.6 + n.x * 0.3) * 0.07;
        n.glow.material.opacity = 0.26 + Math.sin(time * 1.8 + n.x * 0.4) * 0.08;
      } else {
        n.regrow -= dt;
        if (n.regrow <= 0) {
          n.alive = true;
          n.regrow = 0;
          n.mesh.visible = true;
          n.glow.visible = true;
        }
      }
    }
    if (this.nodeMarker && this.nodeMarker.visible) {
      this.nodeMarker.scale.setScalar(1 + Math.sin(time * 3.2) * 0.08);
    }
    if (this.zenithMotes) {
      for (const m of this.zenithMotes) {
        m.sprite.position.y = m.base + Math.sin(time * 0.5 + m.phase) * 0.45;
        m.sprite.material.opacity = 0.34 + Math.sin(time * 0.9 + m.phase) * 0.16;
      }
    }

    for (const b of this.braziers) b.update(dt);

    if (this.altarFlame) {
      this.altarFlame.scale.setScalar(1 + Math.sin(time * 4.4) * 0.1);
      this.altarFlame.material.emissiveIntensity = 2.8 + Math.sin(time * 3.7) * 0.5;
    }
    if (this.shrineSigil) this.shrineSigil.rotation.z += dt * 0.25;
    if (this.runeShards) {
      for (const shard of this.runeShards.children) {
        const u = shard.userData;
        u.a += dt * u.speed;
        shard.position.x = Math.cos(u.a) * 2.6;
        shard.position.z = Math.sin(u.a) * 1.9;
        shard.position.y = u.base + Math.sin(time * 1.4 + u.a) * 0.3;
        shard.rotation.y += dt * 0.8;
      }
    }
    // fireflies
    if (this.fireflies) {
      const p = this.fireflyPos, b = this.fireflyBase;
      for (let i = 0; i < p.length / 3; i++) {
        const k = i * 3;
        p[k] = b[k] + Math.sin(time * 0.35 + i * 1.7) * 1.4;
        p[k + 1] = b[k + 1] + Math.sin(time * 0.6 + i * 2.3) * 0.5;
        p[k + 2] = b[k + 2] + Math.cos(time * 0.3 + i * 1.1) * 1.4;
      }
      this.fireflies.geometry.attributes.position.needsUpdate = true;
      this.fireflies.material.opacity = 0.75 + Math.sin(time * 0.9) * 0.15;
    }
    if (this.pollen) {
      const p = this.pollenPos, b = this.pollenBase;
      for (let i = 0; i < p.length / 3; i++) {
        const k = i * 3;
        p[k] = b[k] + Math.sin(time * 0.18 + i) * 2.2;
        p[k + 1] = b[k + 1] + Math.sin(time * 0.24 + i * 0.7) * 0.9;
        p[k + 2] = b[k + 2] + Math.cos(time * 0.15 + i * 0.5) * 2.2;
      }
      this.pollen.geometry.attributes.position.needsUpdate = true;
    }
    if (this.shafts) {
      const op = 0.2 + Math.sin(time * 0.35) * 0.06;
      for (const s of this.shafts) s.material.opacity = op;
    }

    // blooms
    for (const b of this.blooms) {
      if (!b.cleansed) {
        b.glow.material.opacity = 0.24 + Math.sin(time * 1.6 + b.phase) * 0.06;
        b.ring.rotation.z += dt * 0.25;
        b.ring2.rotation.z -= dt * 0.18;
        b.crystalMat.emissiveIntensity = 0.5 + Math.sin(time * 1.8 + b.phase) * 0.12;
        b.glow.scale.setScalar(5.6 + Math.sin(time * 2 + b.phase) * 0.35);
        b.motes.rotation.y += dt * 0.15;
        b.motes.position.y = Math.sin(time * 0.8 + b.phase) * 0.2;
      } else if (b.cleanseT > 0 && b.cleanseT < 1.6) {
        b.cleanseT += dt;
        const k = clamp01(b.cleanseT / 1.2);
        b.corrupt.scale.setScalar(1 - k);
        b.corrupt.position.y = -k * 2.2;
        b.corrupt.rotation.y += dt * 2;
        b.glow.material.color.setHex(0xd8ffd0);
        b.glow.material.opacity = 0.92 * (1 - k) + 0.2;
        b.glow.scale.setScalar(5.6 + k * 3.4);
        b.ring.scale.setScalar(1 + k * 1.8);
        b.ring2.scale.setScalar(1 + k * 1.2);
        if (k >= 1) {
          b.corrupt.visible = false;
          b.healed.visible = true;
          b.glow.material.opacity = 0.07;
          b.glow.scale.setScalar(3);
          b.cleanseT = 1.6;
        }
      } else if (b.cleansed) {
        b.healed.rotation.y += dt * 0.06;
        b.glow.material.opacity = 0.05 + Math.sin(time * 1.2 + b.phase) * 0.015;
      }
    }

    // brambles burning
    if (this.bramblesBurned) {
      this.brambleBurnT = (this.brambleBurnT || 0) + dt;
      const k = clamp01(this.brambleBurnT / 1.1);
      this.brambleMat.emissive.setHex(0xff7a30);
      this.brambleMat.emissiveIntensity = 3 * (1 - k) + 0.2;
      this.brambleGroup.scale.setScalar(Math.max(0.001, 1 - k));
      this.brambleGroup.position.y -= dt * 0.3;
      this.brambleGlow.material.opacity = 0.4 * (1 - k);
      if (k >= 1) this.brambleGroup.visible = false;
    }

    // gate
    if (this.gateOpen) {
      this.gateOpenT = (this.gateOpenT || 0) + dt;
      const k = clamp01(this.gateOpenT / 1.4);
      this.gateBarrier.scale.y = Math.max(0.001, 1 - k);
      this.gateBarrier.position.y = k * 4;
      if (k >= 1) this.gateBarrier.visible = false;
    } else if (this.gateBarrier) {
      this.gateBarrierPanel.material.opacity = 0.18 + Math.sin(time * 1.2) * 0.05;
    }

    // vault
    if (this.vaultOpen) {
      this.vaultOpenT = (this.vaultOpenT || 0) + dt;
      const k = clamp01(this.vaultOpenT / 1.2);
      this.vaultDoor.position.y = 2.3 - k * 4.4;
      this.vaultDoor.rotation.x = k * 0.25;
      this.vaultGlow.material.opacity = 0.3 + k * 0.2;
      this.relicSeed.rotation.y += dt * 0.7;
      this.relicGlow.scale.setScalar(2.4 + Math.sin(time * 2) * 0.2);
    }
    if (this.relicSeed && this.relicSeed.visible) this.relicSeed.position.y = 1.7 + Math.sin(time * 1.4) * 0.06;

    if (this.arenaBarrierActive) {
      this.arenaRing.rotation.z += dt * 0.1;
      this.arenaRing.material.opacity = 0.22 + Math.sin(time * 1.4) * 0.06;
      this.arenaSeal.material.emissiveIntensity = 0.8 + Math.sin(time * 2) * 0.2;
    }
  }
}
