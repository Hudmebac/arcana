// Guardians of Arcana — content: elements, fusions, hero options, story, bestiary.

export const SAVE_KEY = "guardians-of-arcana-v2";
export const SAVE_BACKUP_KEY = "guardians-of-arcana-v2-backup";

export const ELEMENT_ORDER = ["fire", "storm", "water", "earth", "light", "shadow"];

export const ELEMENTS = {
  fire: {
    id: "fire", name: "Fire", title: "The Ember", color: 0xff8a4c, css: "#ff9a5c",
    soft: "#ffd0a8", dark: "#8a3a18",
    blurb: "Warmth that remembers the sun. Ember Lance sears a single path and leaves it burning.",
    spell: { name: "Ember Lance", power: 17, cost: 10, speed: 30, radius: 1.5, cd: 0.5, kick: 0.16, flare: 2.7, spin: 1.2, trail: 1.3 },
  },
  storm: {
    id: "storm", name: "Storm", title: "The Tempest", color: 0x9db9ff, css: "#a9c0ff",
    soft: "#dbe6ff", dark: "#3d4a8a",
    blurb: "The sky's quick temper. Arc Bolt leaps from your staff faster than thought.",
    spell: { name: "Arc Bolt", power: 13, cost: 8, speed: 46, radius: 1.1, cd: 0.44, kick: 0.07, flare: 2.0, spin: 7, trail: 0.75 },
  },
  water: {
    id: "water", name: "Water", title: "The Tide", color: 0x6fd8e8, css: "#7fe2ee",
    soft: "#c8f6fb", dark: "#2a6a78",
    blurb: "Patience with teeth. Tide Dart slows what it touches, and the sea always returns.",
    spell: { name: "Tide Dart", power: 12, cost: 8, speed: 34, radius: 1.3, cd: 0.5, kick: 0.09, flare: 2.2, spin: 2.6, trail: 1.15 },
  },
  earth: {
    id: "earth", name: "Earth", title: "The Deep Root", color: 0xa6d98c, css: "#b2e39a",
    soft: "#e2f6d4", dark: "#3f6a38",
    blurb: "The promise underneath everything. Stone Fist rises where you command it.",
    spell: { name: "Stone Fist", power: 24, cost: 14, speed: 18, radius: 2.4, cd: 0.75, kick: 0.24, flare: 3.1, spin: 0.8, trail: 1.5 },
  },
  light: {
    id: "light", name: "Light", title: "The Dawn", color: 0xffe3a0, css: "#ffeaa8",
    soft: "#fff8de", dark: "#8a6a28",
    blurb: "Gently, everything is seen. Gleam pierces in a straight and shining line.",
    spell: { name: "Gleam", power: 21, cost: 12, speed: 60, radius: 0.9, cd: 0.6, kick: 0.1, flare: 2.4, spin: 4.5, trail: 0.65 },
  },
  shadow: {
    id: "shadow", name: "Shadow", title: "The Quiet", color: 0xb795ff, css: "#c3a6ff",
    soft: "#e6d9ff", dark: "#4a3570",
    blurb: "Not every dark thing is cruel. Umbral Bolt drinks a little of what it touches and gives it back to you.",
    spell: { name: "Umbral Bolt", power: 19, cost: 12, speed: 32, radius: 1.2, cd: 0.5, kick: 0.12, flare: 2.5, spin: 1.8, trail: 1.25 },
  },
};

export const STARTING_ELEMENTS = ["fire", "storm"];

// ---------------- regions ----------------
// Four areas share one continuous world. Each has its own palette, weather,
// enemy roster and fixed difficulty: enemies do NOT scale with the player's
// level, so levels and spell ranks are what carry you deeper.
export const REGIONS = {
  forest: {
    id: "forest", name: "Whispering Forest", subtitle: "The old wood",
    center: { x: 0, z: -40 }, radius: 88, reqLevel: 1,
    hp: 1, dmg: 1, xp: 1, armor: 0,
    fog: 0xc9d8c4, fogDensity: 0.0048, sky: 0xc9d8c4,
    skyTop: 0x5b93c4, skyMid: 0xc4d8d2, skyBottom: 0xfde0b2, sunOpacity: 0.66,
    hemiSky: 0xd9ecff, hemiGround: 0x66705a, sun: 0xffe9c8, sunI: 2.55,
    enemies: ["blightling", "hound", "wisp"],
    blurb: "A green hush of old trees, shy fireflies, and one very tired Guardian.",
    entry: "The old wood breathes out around you. Somewhere, roots are whispering.",
  },
  marsh: {
    id: "marsh", name: "Gloomroot Marsh", subtitle: "Where the river forgets",
    center: { x: -126, z: 14 }, radius: 74, reqLevel: 4,
    ward: { x: -64, z: 10 },
    hp: 1.8, dmg: 1.45, xp: 1.6, armor: 0,
    fog: 0x93a894, fogDensity: 0.0086, sky: 0xa2b7a0,
    skyTop: 0x7a9388, skyMid: 0xa8bda8, skyBottom: 0xd2d8bd, sunOpacity: 0.38,
    hemiSky: 0xc2d8c4, hemiGround: 0x44543e, sun: 0xd9e6c0, sunI: 1.9,
    enemies: ["fencrawler", "fencrawler", "blightling"], pack: 7,
    blurb: "Black water, drowned roots, and lanterns nobody lit.",
    entry: "Black water closes over the old road. Lanterns nobody lit sway ahead.",
    lore: "marsh",
  },
  ember: {
    id: "ember", name: "Emberfall Wastes", subtitle: "The sky remembers fire",
    center: { x: 132, z: -28 }, radius: 76, reqLevel: 7,
    ward: { x: 68, z: -10 },
    hp: 2.6, dmg: 1.8, xp: 2.1, armor: 6,
    fog: 0xd6b49c, fogDensity: 0.0064, sky: 0xd8bda8,
    skyTop: 0x8a5946, skyMid: 0xd0b1a0, skyBottom: 0xf3cfa2, sunOpacity: 0.72,
    hemiSky: 0xffd8b8, hemiGround: 0x60443a, sun: 0xffc890, sunI: 2.1,
    enemies: ["ashwraith", "hound", "ashwraith"], pack: 7,
    blurb: "Cracked ash flats under a low red sun. Nothing here is cool to the touch.",
    entry: "Warm ash drifts across the flats. The sky hangs low and red.",
    lore: "ember",
  },
  caverns: {
    id: "caverns", name: "Crystal Caverns", subtitle: "The deep answering light",
    center: { x: 0, z: -226 }, radius: 72, reqLevel: 11,
    ward: { x: 0, z: -162 },
    hp: 3.6, dmg: 2.05, xp: 2.8, armor: 14,
    fog: 0x8fb2c4, fogDensity: 0.0092, sky: 0x5f7d98,
    skyTop: 0x1b2b3d, skyMid: 0x44657c, skyBottom: 0x93b7c4, sunOpacity: 0.28,
    hemiSky: 0xbde9ff, hemiGround: 0x34464e, sun: 0xcae8ff, sunI: 1.62,
    enemies: ["shardsentry", "wisp", "shardsentry"], pack: 6,
    blurb: "A cathedral of blue stone, where the light arrives a hundred years late.",
    entry: "Blue stone hums underfoot. The dark here is full of light.",
    lore: "caverns",
  },
  shore: {
    id: "shore", name: "Tidefall Shore", subtitle: "Where the river meets the sea",
    center: { x: 6, z: 152 }, radius: 68, reqLevel: 14,
    ward: { x: 0, z: 82 },
    hp: 3.0, dmg: 1.85, xp: 3.4, armor: 14,
    fog: 0xd8e2d4, fogDensity: 0.0055, sky: 0xcfe0dc,
    skyTop: 0x5b8fa8, skyMid: 0xbcd8d4, skyBottom: 0xf6eccf, sunOpacity: 0.68,
    hemiSky: 0xdff4ff, hemiGround: 0x6a6a58, sun: 0xffeccc, sunI: 2.2,
    enemies: ["wisp", "fencrawler", "wisp"], pack: 6,
    blurb: "Pale sand, wreck ribs, and shallow pools that keep the sky for a while.",
    entry: "Salt wind pulls at your robes. Wreck ribs line the pale sand.",
    lore: "shore",
  },
  starfall: {
    id: "starfall", name: "Starfall Hollow", subtitle: "Where the sky came down",
    center: { x: -168, z: -196 }, radius: 64, reqLevel: 17,
    ward: { x: -96, z: -128 },
    hp: 3.2, dmg: 2.05, xp: 4.2, armor: 18,
    fog: 0x9a96c4, fogDensity: 0.0072, sky: 0x6a6c9c,
    skyTop: 0x1d2140, skyMid: 0x4a4f80, skyBottom: 0xa8b0d0, sunOpacity: 0.3,
    hemiSky: 0xcfd4ff, hemiGround: 0x3b3a4a, sun: 0xd8dcff, sunI: 1.5,
    enemies: ["shardsentry", "ashwraith", "shardsentry"], pack: 6,
    blurb: "A bowl of night-blue stone, full of fallen stars that still remember burning.",
    entry: "Fallen stars glow in the hollow. The night sky is too close.",
    lore: "starfall",
  },
  frost: {
    id: "frost", name: "Frostveil Pass", subtitle: "Where the wind keeps its teeth",
    center: { x: 170, z: 150 }, radius: 66, reqLevel: 21,
    ward: { x: 104, z: 92 },
    hp: 4.0, dmg: 2.2, xp: 5.2, armor: 20,
    fog: 0xdfe8f0, fogDensity: 0.0072, sky: 0xd8e4ee,
    skyTop: 0x6f8fb0, skyMid: 0xc6d8e6, skyBottom: 0xeef4f8, sunOpacity: 0.55,
    hemiSky: 0xe8f4ff, hemiGround: 0x5a6470, sun: 0xe4f0ff, sunI: 2.0,
    enemies: ["frostling", "hound", "frostling"], pack: 6,
    blurb: "Blue snow over old road stones. The cold here is patient and well fed.",
    entry: "The pass keeps its cold like a promise. Snow squeaks underfoot.",
    lore: "frost",
  },
  sunken: {
    id: "sunken", name: "The Sunken Court", subtitle: "A hall under green water",
    center: { x: -140, z: 120 }, radius: 68, reqLevel: 25,
    ward: { x: -78, z: 72 },
    hp: 4.8, dmg: 2.4, xp: 6.0, armor: 24,
    fog: 0xa8cabc, fogDensity: 0.0088, sky: 0xa4c4bc,
    skyTop: 0x33605e, skyMid: 0x7fa8a4, skyBottom: 0xcfe4d8, sunOpacity: 0.4,
    hemiSky: 0xc8ece4, hemiGround: 0x3a4c46, sun: 0xd6f0e4, sunI: 1.8,
    enemies: ["revenant", "wisp", "revenant"], pack: 6,
    blurb: "Marble steps that go down into still water, and a throne nobody sits on.",
    entry: "Marble steps descend into green water. A drowned court keeps its peace.",
    lore: "sunken",
  },
  citadel: {
    id: "citadel", name: "Ashen Citadel", subtitle: "The forge that never banked",
    center: { x: 150, z: -176 }, radius: 70, reqLevel: 29,
    ward: { x: 86, z: -116 },
    hp: 5.6, dmg: 2.7, xp: 7.2, armor: 28,
    fog: 0xbfa898, fogDensity: 0.0076, sky: 0xb8a294,
    skyTop: 0x5c3a34, skyMid: 0xa88678, skyBottom: 0xe8c8a8, sunOpacity: 0.5,
    hemiSky: 0xffd8bc, hemiGround: 0x4a3a34, sun: 0xffc79a, sunI: 2.0,
    enemies: ["ironwarden", "ashwraith", "ironwarden"], pack: 5,
    blurb: "Black walls, red windows, and a bell that rings for no one.",
    entry: "The forge-walls stand black against a red sky. A bell waits to ring.",
    lore: "citadel",
  },
  zenith: {
    id: "zenith", name: "Radiant Zenith", subtitle: "The last bright stair",
    center: { x: -190, z: 236 }, radius: 64, reqLevel: 33,
    ward: { x: -132, z: 196 },
    hp: 6.6, dmg: 3.0, xp: 8.6, armor: 32,
    fog: 0xe8e0cc, fogDensity: 0.0058, sky: 0xe4dcc8,
    skyTop: 0x2c4a78, skyMid: 0x9fc0dc, skyBottom: 0xf8eccc, sunOpacity: 0.7,
    hemiSky: 0xfff4d8, hemiGround: 0x5c5a50, sun: 0xfff0cc, sunI: 2.4,
    enemies: ["zenithguard", "revenant", "zenithguard"], pack: 5,
    blurb: "Steps of pale gold climbing into clear air. Everything here is watching.",
    entry: "Pale gold steps climb into clear air. Everything here is watching.",
    lore: "zenith",
  },
};

// The regions beyond the forest, in the order the story points to them.
export const OUTER_REGIONS = ["marsh", "ember", "caverns", "shore", "starfall", "frost", "sunken", "citadel", "zenith"];

// Radius of a locked land's seal ring. It sits a little behind its ward gate,
// or on the land edge where the gate stands outside the land.
export function regionSealRadius(def) {
  const gateD = Math.hypot(def.ward.x - def.center.x, def.ward.z - def.center.z);
  return Math.min(def.radius, gateD) - 0.9;
}

// The playable edge is the far side of every land, seen from one point inside
// the forest. A ray from here reaches the furthest land it meets, so the edge
// wraps all ten lands and the roads between them without cutting any land off.
// The clamp and the visible mist wall both use this same curve.
const WORLD_LANDS = ["forest", ...OUTER_REGIONS];
export const WORLD_EDGE = { x: -10, z: 0, margin: 8, inset: 0.995 };

export function worldEdgeRadius(theta) {
  const ux = Math.cos(theta), uz = Math.sin(theta);
  let far = 0;
  for (const id of WORLD_LANDS) {
    const def = REGIONS[id];
    const dx = def.center.x - WORLD_EDGE.x, dz = def.center.z - WORLD_EDGE.z;
    const rr = def.radius + WORLD_EDGE.margin;
    const b = dx * ux + dz * uz;
    const disc = b * b - (dx * dx + dz * dz - rr * rr);
    if (disc >= 0) far = Math.max(far, b + Math.sqrt(disc));
  }
  return far;
}

// Food and bandages rise with the land they are used in. A cloth that saves
// you in the forest is a scratch in the Zenith, so the same bandage mends
// more the deeper the road goes. The scale follows the level a land asks for:
// ×1 in the forest, about ×2.2 in Frostveil, ×2.9 in the Zenith.
export function healScale(regionId) {
  const r = REGIONS[regionId] || REGIONS.forest;
  return 1 + Math.max(0, (r.reqLevel || 1) - 1) * 0.06;
}

// Shrine blessings: each offering costs 40 crystals more than the last.
export const blessingCost = (n) => 60 + n * 40;

// Spell training: crystals buy ranks, ranks cut through armour.
export const SPELL_RANKS = {
  max: 3,
  cost: [0, 10, 24],           // crystal cost to reach rank 2 / 3
  power: [1, 1.3, 1.65],       // damage multiplier by rank (index 0 = rank 1)
  label: ["I", "II", "III"],
  armourPierce: 11,            // rank * this is the armour it offsets
};

// ---------------- difficulty ----------------
// Every foe's blow is lifted by this much before region, trial and difficulty
// are counted. A hit is meant to hurt: stand in a pack and the health bar
// drains fast, so stepping out of telegraphs and dodging matter. Playtests
// across the forest and outer lands settled on 2.1: a standing mage still
// falls in the outer lands, but a dodging mage has room to answer.
export const ENEMY_DAMAGE = 2.1;

// An enemy notices the mage only inside this range and with a clear line of
// sight. Once alerted it keeps chasing until the mage leaves the range or
// reaches a safe place. The leash stops a chase from running across the world.
export const ENEMY_AGGRO_RANGE = 20;
export const ENEMY_LEASH_RANGE = 26;

// One choice, made when the mage is made and changeable in the pause menu.
// dmg is the damage you take, hp is the health foes carry. Nothing else moves.
export const DIFFICULTY = [
  { id: "story", name: "Story", note: "Gentle fights. You take 40% less damage and foes carry 15% less health.", dmg: 0.6, hp: 0.85 },
  { id: "balanced", name: "Balanced", note: "The world as written. Foes and blows at full strength.", dmg: 1, hp: 1 },
  { id: "brave", name: "Brave", note: "Harder fights. You take 45% more damage and foes carry 25% more health.", dmg: 1.45, hp: 1.25 },
];

const F = (a, b) => [a, b].sort((x, y) => ELEMENT_ORDER.indexOf(x) - ELEMENT_ORDER.indexOf(y));

function fusion(id, name, pair, kind, color, css, power, cost, cooldown, desc, extra = {}) {
  const [a, b] = F(pair[0], pair[1]);
  return { id, name, pair: [a, b], kind, color, css, power, cost, cooldown, desc, ...extra };
}

export const FUSIONS = [
  fusion("firestorm", "Firestorm", ["fire", "storm"], "meteor", 0xffa06a, "#ffb27a", 26, 40, 7,
    "Three burning stars fall where you point. The forest remembers to be afraid of the sky.",
    { hits: 3, radius: 4.2 }),
  fusion("steamveil", "Steam Veil", ["fire", "water"], "vortex", 0xcfe8e4, "#d8efec", 7, 28, 6,
    "A scalding mist that clings and blinds. Enemies inside are slowed; you are harder to see.",
    { radius: 4.6, ticks: 4 }),
  fusion("magmabloom", "Magma Bloom", ["fire", "earth"], "burst", 0xff9a5c, "#ffad74", 52, 32, 6,
    "The ground opens its mouth and exhales. A short-range eruption that leaves embers blooming.",
    { radius: 4.6 }),
  fusion("solarburst", "Solar Burst", ["fire", "light"], "nova", 0xffd88a, "#ffe3a0", 46, 34, 7,
    "You become, for a heartbeat, the middle of the morning. A radiant nova that mends you as it burns.",
    { radius: 6.4, heal: 18 }),
  fusion("cinderveil", "Cinder Veil", ["fire", "shadow"], "dash", 0xd07ca0, "#e08cb0", 28, 24, 5,
    "Step through the space between sparks. Nothing can follow where you go, but the embers do.",
    { radius: 2.8 }),
  fusion("frozenwave", "Frozen Wave", ["water", "storm"], "wave", 0x9fe8ff, "#b2f0ff", 32, 30, 6,
    "A wall of cold that rolls forward and roots the wicked in place.",
    { radius: 3.0, slow: 3 }),
  fusion("magneticshock", "Magnetic Shock", ["earth", "storm"], "chain", 0xbfe08a, "#cdeaa0", 27, 30, 6,
    "Stone remembers lightning. The bolt finds one enemy, then another, then another.",
    { targets: 4, stun: 1.6 }),
  fusion("stormhalo", "Storm Halo", ["storm", "light"], "orbit", 0xd6e0ff, "#e2eaff", 13, 34, 8,
    "Three small tempests orbit you like loyal bees, stinging anything that comes close.",
    { duration: 7, count: 3 }),
  fusion("voidtempest", "Void Tempest", ["storm", "shadow"], "vortex", 0xb08cff, "#c3a6ff", 11, 38, 8,
    "A quiet hurricane with a hungry eye. It pulls, it holds, it takes.",
    { radius: 4.4, ticks: 6, pull: 5 }),
  fusion("verdanttide", "Verdant Tide", ["water", "earth"], "healzone", 0x9fe3b0, "#b2efc2", 20, 28, 7,
    "Warm rain with the smell of cut grass. Stand in it and the forest puts you back together.",
    { radius: 4.2, heal: 26 }),
  fusion("prismrain", "Prism Rain", ["water", "light"], "rain", 0xc6f0ff, "#d6f7ff", 11, 32, 7,
    "Sunlight through rain — a soft storm of bright needles that slows everything beneath it.",
    { radius: 5.0, ticks: 6, slow: 2 }),
  fusion("abyssaltide", "Abyssal Tide", ["water", "shadow"], "wave", 0x9a8ae0, "#ae9ff0", 36, 30, 7,
    "A tide from somewhere far below. It takes a little of their strength and lends it to you.",
    { radius: 3.2, lifesteal: 0.4 }),
  fusion("radiantbulwark", "Radiant Bulwark", ["earth", "light"], "shield", 0xffe6a8, "#fff0c0", 60, 26, 9,
    "The patience of stone, gilded. A shield of warm light that holds far more than it should.",
    { duration: 8, shield: 60 }),
  fusion("umbralroot", "Umbral Root", ["earth", "shadow"], "roots", 0xb59ad8, "#c8aee8", 22, 28, 6,
    "Roots that learned to grow in the dark. They hold, and they keep what they hold.",
    { radius: 4.4, hold: 2.6 }),
  fusion("primearcana", "Prime Arcana", ["light", "shadow"], "beam", 0xffe9c0, "#fff2d0", 95, 55, 12,
    "Both halves of the same truth, spoken at once. A line of white fire that remembers everything.",
    { radius: 1.2 }),
];

export const FUSION_MAP = Object.fromEntries(FUSIONS.map((f) => [f.id, f]));
export function fusionFor(a, b) {
  if (!a || !b || a === b) return null;
  const key = F(a, b).join("+");
  return FUSIONS.find((f) => f.pair.join("+") === key) || null;
}

// ---------------- hero ----------------
export const SKIN_TONES = [
  { id: "porcelain", name: "Porcelain", color: 0xf5d6bd },
  { id: "warm", name: "Warm", color: 0xe3b08a },
  { id: "honey", name: "Honey", color: 0xc98d5f },
  { id: "umber", name: "Umber", color: 0x8f5a3c },
  { id: "deep", name: "Deep", color: 0x5d3928 },
];

export const HAIR_COLORS = [
  { id: "chestnut", name: "Chestnut", color: 0x5a3324 },
  { id: "raven", name: "Raven", color: 0x241d24 },
  { id: "sable", name: "Sable", color: 0x4a352c },
  { id: "sunlit", name: "Sunlit", color: 0xb07a3c },
  { id: "silver", name: "Silver", color: 0xbfc0bd },
  { id: "moss", name: "Moss", color: 0x4a6b4a },
];

export const HAIR_STYLES = [
  { id: "wanderer", name: "Wanderer" },
  { id: "braid", name: "Braid" },
  { id: "curls", name: "Curls" },
  { id: "topknot", name: "Topknot" },
  { id: "hood", name: "Runehood" },
];

export const ROBES = [
  { id: "fern", name: "Fern", color: 0x2f6b52, trim: 0xe6c98f },
  { id: "twilight", name: "Twilight", color: 0x38466f, trim: 0xd8d2a8 },
  { id: "ember", name: "Ember", color: 0x7c3a2e, trim: 0xf0c98a },
  { id: "plum", name: "Plum", color: 0x5c3459, trim: 0xe8c8a2 },
  { id: "tide", name: "Tide", color: 0x2c5b6b, trim: 0xbfe6e0 },
  { id: "bark", name: "Bark", color: 0x5a4a32, trim: 0xd9c08a },
];

export const TRIMS = [
  { id: "gold", name: "Gold", color: 0xe6c98f },
  { id: "silver", name: "Silver", color: 0xcfd6da },
  { id: "teal", name: "Teal", color: 0x7fd8c4 },
  { id: "ember", name: "Ember", color: 0xffa06a },
  { id: "moss", name: "Moss", color: 0xa8c98a },
];

export const ORIGINS = [
  {
    id: "shrineborn", name: "Shrine-Born", perk: "+15 max mana",
    desc: "Raised among the quiet stones. Magic pools in you the way rain pools in a leaf.",
  },
  {
    id: "stormchased", name: "Storm-Chased", perk: "+8% movement speed",
    desc: "The sky has been following you since you were small. You learned to keep up.",
  },
  {
    id: "rootwalker", name: "Root-Walker", perk: "+20 max health",
    desc: "You grew up climbing the old roots. The forest still catches you when you fall.",
  },
  {
    id: "starreader", name: "Star-Reader", perk: "Fusions recharge 20% faster",
    desc: "You read the night like a book. Two stars in particular have been waiting for you.",
  },
];

export function defaultLook() {
  return {
    name: "Aster",
    origin: "shrineborn",
    robe: "fern",
    trim: "gold",
    hair: "chestnut",
    style: "wanderer",
    skin: "warm",
  };
}

export function lookColors(look) {
  const robe = ROBES.find((r) => r.id === look.robe) || ROBES[0];
  const trim = TRIMS.find((t) => t.id === look.trim) || TRIMS[0];
  const hair = HAIR_COLORS.find((h) => h.id === look.hair) || HAIR_COLORS[0];
  const skin = SKIN_TONES.find((s) => s.id === look.skin) || SKIN_TONES[1];
  return { robe, trim, hair, skin };
}

export function originPerk(id) {
  const o = ORIGINS.find((x) => x.id === id) || ORIGINS[0];
  return o.perk;
}

// ---------------- quests ----------------
export const QUEST_STAGES = [
  {
    chapter: "Chapter I · The Whispering Forest", title: "A Forest Asleep",
    objective: "Speak with Elder Maren at the shrine glade.",
    hint: "Walk forward, toward the lanterns.",
  },
  {
    chapter: "Chapter I · The Whispering Forest", title: "Three Dark Blooms",
    objective: "Cleanse the corruption blooms.",
    hint: "Elder Maren marked them on your map.",
  },
  {
    chapter: "Chapter I · The Whispering Forest", title: "The Sunken Sanctum",
    objective: "Open the sanctum gate to the north.",
    hint: "The gate answers to a cleansed forest.",
  },
  {
    chapter: "Chapter II · The Root of the World", title: "A Guardian's Nightmare",
    objective: "Break the corruption's hold on Terragorn.",
    hint: "Dodge the shockwaves. Aim for the heart.",
  },
  {
    chapter: "Chapter II · The Root of the World", title: "Restore the Guardian",
    objective: "Call Terragorn home.",
    hint: "Stand close to the glowing core and press E.",
  },
  {
    chapter: "Epilogue · The Wider World", title: "The Road Beyond",
    objective: "Open the ward gates beyond the forest.",
    hint: "Nine outer roads wait. Each asks for a level; gather, train and unseal them one by one.",
  },
  {
    chapter: "Epilogue · The Wider World", title: "Every Road Walked",
    objective: "Walk every road and finish its journey.",
    hint: "Every ward is open. Finish the journeys, take contracts, and try the harder trials.",
  },
];

export const STORY = {
  intro: [
    "The Whispering Forest has gone quiet.",
    "Not the gentle quiet of snowfall — a held breath, a waiting.",
    "You are the first mage to answer in a hundred years. Two Attunements burn in you: Fire, and Storm.",
    "Somewhere beneath the roots, a Guardian is dreaming badly.",
  ],
  marenIntro: [
    { speaker: "Elder Maren", role: "Keeper of the Glade", text: "You came. The forest felt you before I did — a warmth in the roots, like spring arriving early." },
    { speaker: "Elder Maren", role: "Keeper of the Glade", text: "I am Maren. I keep this glade, and it keeps me. And you... you carry two Attunements. Fire and Storm. The Arcana has not chosen so boldly in a hundred years." },
    { speaker: "Elder Maren", role: "Keeper of the Glade", text: "Something is poisoning the Whispering Forest. Three corruption blooms — knots of shadow strangling the roots. Cleanse them, and the road north will remember itself." },
    { speaker: "Elder Maren", role: "Keeper of the Glade", text: "Beyond that road sleeps Terragorn, Guardian of Earth. He is not our enemy. He is our friend, trapped in a nightmare. When you find him... restore him. Do not destroy him." },
    { speaker: "Elder Maren", role: "Keeper of the Glade", text: "Go gently. The glade will mend you whenever you return. And listen — the roots whisper to those patient enough to hear." },
  ],
  marenHints: [
    "The blooms pulse with a heartbeat not their own. Their guardians will not let you near quietly.",
    "Fire and Storm are quarrelsome friends. Press F and let them argue — a Firestorm is a fine argument.",
    "Three blooms. The forest is not asking you to be quick. It is asking you to be thorough.",
    "The gate north opens when the roots are clean. Stone is stubborn, but grateful.",
    "He will not know you at first. That is the corruption speaking, not Terragorn.",
    "The sanctum's heart is exposed when he kneels. Stand close. Put your hand on the light.",
    "You did what the old orders could not. You reminded a Guardian who he was.",
    "Earth answers to you now. Try it in your loadout — the Deep Root vault in the west will know you.",
  ],
  marenAfter: [
    "The glade is louder this morning. Can you hear it? Roots, arguing about the sun.",
    "Terragorn is awake, and the whole forest leans toward him again. Even the stones look relieved.",
    "Nine ward gates stand beyond the glade. Each asks for a level, and each hides a story worth walking for.",
    "Gloomroot Marsh lies west. The water there forgets where it is going; keep to the lanterns and mind the fen crawlers.",
    "If one road grows quiet, open Journeys and take a contract. Every land has work that never runs out — the forest included.",
    "The roads are longer than the forest, and they pay better. Read the land's trial before you step through its ward; the HUD keeps it in view.",
    "Every ward you open writes a new page in your Codex. The deep lands have old stories, and they tell them to everyone who unseals the gate.",
  ],
  guardian: [
    "Little light... you burn so quietly.",
    "I dreamed of stone. Of a weight that would not lift.",
    "You did not break me. You called me home.",
    "Earth is yours now. Not as a weapon. As a promise.",
  ],
  companion: [
    "A spirit wolf shakes off a hundred years of brambles and presses its cold nose to your hand.",
    "The wolf will follow you now. It remembers being loved.",
    "The spirit wolf circles the clearing once, then settles at your heel.",
  ],
  vault: [
    "The stone door splits along a seam of green light.",
    "Inside: a seed the size of a heart, still warm. The Heart of the Forest.",
    "Whatever grows from this will be enormous. Terragorn will want to meet it.",
  ],
};

export const BESTIARY = [
  {
    id: "blightling", name: "Blightling", meta: "Corruption · Crawler",
    desc: "A knot of root and shadow with too many legs. It moves in twitches, as if the corruption is still deciding what shape to make.",
    fx: "Fragile. Never alone.",
  },
  {
    id: "hound", name: "Gloom Hound", meta: "Corruption · Hunter",
    desc: "A wolf of the forest, wrapped in a bad dream. It is not cruel — it is lost. The violet in its eyes is not its own.",
    fx: "Charges in a straight line. Dodge sideways.",
  },
  {
    id: "wisp", name: "Thorn Wisp", meta: "Corruption · Sentry",
    desc: "A seed of corruption that learned to float. It keeps its distance and spits barbs, like a nettle with opinions.",
    fx: "Ranged. Close the gap or break its line.",
  },
  {
    id: "fencrawler", name: "Fen Crawler", meta: "Marsh · Crawler",
    desc: "A beetle the size of a dog, shell packed with river mud that never quite dries. It moves in short, patient surges.",
    fx: "Fast and many-legged. Keep it at staff's length.",
  },
  {
    id: "ashwraith", name: "Ash Wraith", meta: "Wastes · Cinder",
    desc: "Someone who stayed out in the Emberfall too long. The hood is empty; the embers inside are not.",
    fx: "Ranged fire. Break line of sight or close fast.",
  },
  {
    id: "shardsentry", name: "Shard Sentry", meta: "Caverns · Armoured",
    desc: "A sentinel grown, not built. Blue crystal plates shift over a single cold eye, and it has all the time in the world.",
    fx: "Heavy armour. Train your attunements — low ranks barely scratch it.",
  },
  {
    id: "frostling", name: "Rime Stalker", meta: "Pass · Hunter",
    desc: "A lean shape of packed snow with a cold blue heart. It hunts by sound and does not leave tracks.",
    fx: "Fast. It circles before it strikes.",
  },
  {
    id: "revenant", name: "Court Revenant", meta: "Court · Archer",
    desc: "A courtier who kept every appointment, including the last one. The bow is waterlogged and still true.",
    fx: "Ranged. Break the line or close the water.",
  },
  {
    id: "ironwarden", name: "Iron Warden", meta: "Citadel · Armoured",
    desc: "A suit of plate that the forge forgot to finish emptying. It walks the wall on a schedule nobody set.",
    fx: "Heavy armour and a long reach. Train your ranks.",
  },
  {
    id: "zenithguard", name: "Zenith Guard", meta: "Zenith · Watcher",
    desc: "Light, standing up. It has been at the top of the stair since the stair was built, and it asks one question.",
    fx: "Ranged, quick, and patient. Keep moving.",
  },
  {
    id: "wolf", name: "Spirit Wolf", meta: "Ally · Companion",
    desc: "An old guardian of the thicket, freed from a cage of black brambles. Its fur is the colour of moonlight on water.",
    fx: "Fights beside you. Cannot fall.",
  },
  {
    id: "terragorn", name: "Terragorn", meta: "Guardian · Earth",
    desc: "The Root of the World. Older than the forest, kinder than he looks, and currently dreaming something terrible. His heart is a green sun in a cage of stone.",
    fx: "Shockwaves, falling stone, and roots that remember you. Restore, do not destroy.",
  },
];

export const LORE = [
  {
    id: "guardians", name: "The Guardians", meta: "The old covenant",
    desc: "Six colossal Guardians hold the world's elements in balance: Fire, Water, Earth, Storm, Light, Shadow. They were not made to be worshipped, but to be befriended — and when they sleep badly, the world has nightmares.",
  },
  {
    id: "arcana", name: "The Arcana", meta: "Magic, plainly",
    desc: "Arcana is not a substance. It is an agreement between a person and an element. A mage asks; the element answers if it likes the question. Fusions are two elements answering at once.",
  },
  {
    id: "whispering", name: "The Whispering Forest", meta: "Place",
    desc: "The forest speaks, but slowly, and mostly about weather. Its oldest tree is said to have been the first thing Terragorn ever planted. Maren's glade sits in its shadow.",
  },
  {
    id: "corruption", name: "The Corruption", meta: "Affliction",
    desc: "Where a Guardian's dream curdles, corruption grows. It is not evil in itself — it is grief that forgot to end. Cleansing a bloom is less an exorcism than a kindness.",
  },
  {
    id: "terragorn", name: "Terragorn", meta: "Guardian of Earth",
    desc: "The Root of the World, the mountain that walks, the patient one. He has been asleep beneath the Sunken Sanctum since before the village had a name. He is fond of moss, and of small animals.",
  },
  {
    id: "wolves", name: "Spirit Wolves", meta: "Creature",
    desc: "Not ghosts — more like memories the forest keeps on purpose. They protect old places. A freed spirit wolf will choose a person and follow them for the rest of that person's very long life.",
  },
  {
    id: "marsh", name: "Gloomroot Marsh", meta: "Outer road · level 4",
    desc: "The river forgot its way here and spread out to think. Fen crawlers keep the reeds tidy, and lantern lights drift where no hand lit them. Maren says the marsh is not haunted; it is only lonely.",
  },
  {
    id: "ember", name: "Emberfall Wastes", meta: "Outer road · level 7",
    desc: "A battlefield that never cooled. Every ember out here was a fire once, and the ash remembers the names of the ones that mattered. Ash wraiths are what stays behind to keep watch.",
  },
  {
    id: "caverns", name: "Crystal Caverns", meta: "Outer road · level 11",
    desc: "Blue stone grows in slow rings, and the sentries that guard it were grown the same way. The caverns answer a trained attunement and ignore a careless one.",
  },
  {
    id: "shore", name: "Tidefall Shore", meta: "Outer road · level 14",
    desc: "The river ends here and the sea begins. Wreck ribs on the sand belong to boats that tried to carry a Guardian's gift home. The tide kept the cargo and a little of the crew.",
  },
  {
    id: "starfall", name: "Starfall Hollow", meta: "Outer road · level 17",
    desc: "A star fell into this bowl of night-blue stone long ago and never quite cooled. The sentries here stand in its light the way moths stand in a lamp.",
  },
  {
    id: "frost", name: "Frostveil Pass", meta: "Outer road · level 21",
    desc: "The pass has been closed since before the village had a name. Rime stalkers hunt by sound in the blue snow, and the glacier gives up rime cores to a warm hand and a firm spell.",
  },
  {
    id: "sunken", name: "The Sunken Court", meta: "Outer road · level 25",
    desc: "A hall under green water, where the court kept every appointment, including the last one. Relic piles hold what the water did not want; the court's revenants hold the rest.",
  },
  {
    id: "citadel", name: "Ashen Citadel", meta: "Outer road · level 29",
    desc: "The forge has burned for a hundred years and made nothing but soldiers. Iron wardens walk the wall on a schedule nobody set, and the bloom gives up ashsteel only to rank and patience.",
  },
  {
    id: "zenith", name: "Radiant Zenith", meta: "Outer road · level 33",
    desc: "The last bright stair. Every road in the world points here, where light stands up and asks one question. Only one mage has ever come back down.",
  },
];

export const ENEMIES = {
  blightling: { name: "Blightling", hp: 51, speed: 2.7, damage: 6, radius: 0.55, xp: 6, starlight: 2, reach: 1.2, attackCd: 2.2, color: 0x8a5cff },
  hound: { name: "Gloom Hound", hp: 88, speed: 4.0, damage: 10, radius: 0.8, xp: 12, starlight: 3, reach: 1.7, attackCd: 2.7, color: 0x9a7cff },
  wisp: { name: "Thorn Wisp", hp: 44, speed: 2.3, damage: 8, radius: 0.5, xp: 8, starlight: 3, reach: 14, attackCd: 2.8, color: 0xc07cd8 },
  // Region enemies. Their region multiplies these further (see REGIONS).
  fencrawler: { name: "Fen Crawler", hp: 96, speed: 3.3, damage: 12, radius: 0.55, xp: 17, starlight: 2, reach: 1.3, attackCd: 2.0, color: 0x8fd06a },
  ashwraith: { name: "Ash Wraith", hp: 118, speed: 2.4, damage: 14, radius: 0.6, xp: 24, starlight: 3, reach: 16, attackCd: 2.9, color: 0xff8a4c },
  shardsentry: { name: "Shard Sentry", hp: 240, speed: 2.1, damage: 19, radius: 0.8, xp: 38, starlight: 4, reach: 2.0, attackCd: 2.5, color: 0x8fd8e8 },
  // Boss health is set against the +50% spell power a level-6 mage carries:
  // a plain 1 / 2 rotation burns it down in about 26 seconds.
  terragorn: { name: "Terragorn", hp: 1140, speed: 2.0, damage: 26, radius: 3.2, xp: 220, starlight: 30, color: 0x9fd08a },
  // The deep roads. Each one is a step harder than the last, and each asks for
  // a different answer: speed, range, armour, or nerve.
  frostling: { name: "Rime Stalker", hp: 120, speed: 3.4, damage: 18, radius: 0.55, xp: 44, starlight: 5, reach: 1.5, attackCd: 2.0, color: 0xcfe8ff },
  revenant: { name: "Court Revenant", hp: 165, speed: 2.1, damage: 22, radius: 0.65, xp: 56, starlight: 6, reach: 15, attackCd: 2.6, color: 0x8fb8c8 },
  // Damage here is measured against the health a mage carries at the level the
  // land opens: a hit takes a sixth of it, so four foes in a ring are a real
  // threat without one foe ending the fight in four blows.
  ironwarden: { name: "Iron Warden", hp: 230, speed: 1.9, damage: 21, radius: 0.85, xp: 70, starlight: 8, reach: 2.2, attackCd: 2.4, color: 0x9a8f7a },
  zenithguard: { name: "Zenith Guard", hp: 200, speed: 2.5, damage: 22, radius: 0.7, xp: 88, starlight: 10, reach: 17, attackCd: 2.5, color: 0xffe3a0 },
};

// ---------------- trials ----------------
// Each land can be set to a harder trial from the pause menu once you have
// unsealed it. A trial lifts health and damage, and pays back in experience,
// crystals and materials. Nothing else about the land changes.
export const TRIALS = [ { id: 1, name: "Walk", note: "The land as written. Foes and rewards ×1.0.", hp: 1, dmg: 1, loot: 1, xp: 1 },
  { id: 2, name: "Trial", note: "Foes carry 40% more health and hit 15% harder. Crystals and drops ×1.8 · XP ×1.3.", hp: 1.4, dmg: 1.15, loot: 1.8, xp: 1.3 },
  { id: 3, name: "Nightmare", note: "Foes carry 80% more health and hit 30% harder. Crystals and drops ×2.6 · XP ×1.7.", hp: 1.8, dmg: 1.3, loot: 2.6, xp: 1.7 },
];

// The forest holds ~717 XP end to end (enemies 84, cleanses 135, brambles 28,
// wolf 40, relic 60, Terragorn 220, restoration 150) — level 10 by itself.
// The wards ask for 4 / 7 / 11: the three cleanses cover 4, the forest side
// content plus a single kill covers 7, and the story plus one marsh pack
// (155 XP) covers 11. Packs respawn, so a player who skips a fight is never
// walled in short of the next level.
export const XP_LEVELS = [0, 30, 80, 145, 210, 270, 350, 450, 570, 700, 850, 1020, 1220,
  1450, 1700, 1980, 2280, 2600, 2950, 3320, 3720, 4150, 4620, 5120, 5660, 6250, 6890,
  7580, 8330, 9140, 10010, 10950, 11960, 13050, 14230, 15500, 16870, 18340, 19920, 21620];

export const REGION = {
  name: "The Whispering Forest",
  blurb: "A green hush of old trees, shy fireflies, and one very tired Guardian.",
  next: "The Crystal Caverns",
};

// ---------------- sigils ----------------
// Two slots, six passives. Journeys hand them out, so a longer journey is
// what makes a mage wider rather than just stronger.
export const SIGILS = {
  swift: { id: "swift", name: "Swift Step", note: "+10% movement speed", color: "#9fe3b0" },
  warded: { id: "warded", name: "Warded", note: "-12% damage taken", color: "#c8f6fb" },
  keen: { id: "keen", name: "Keen", note: "+12% spell power", color: "#ffeaa8" },
  tide: { id: "tide", name: "Tidebound", note: "+8 Spirit", color: "#7fe2ee" },
  farsight: { id: "farsight", name: "Farsight", note: "+15 m lock-on range", color: "#c3a6ff" },
  duelist: { id: "duelist", name: "Duelist", note: "Riposte lasts 2 s longer", color: "#ffb27a" },
  gleaner: { id: "gleaner", name: "Gleaner", note: "+30% crystals from foes", color: "#ffe08a" },
  mend: { id: "mend", name: "Mend", note: "+35% healing from food and shrines", color: "#a8f0c0" },
  hunter: { id: "hunter", name: "Hunter", note: "+20% damage to bounties", color: "#ffd0a0" },
  strider: { id: "strider", name: "Strider", note: "+6 Spirit while walking", color: "#9fd8ff" },
};
export const SIGIL_ORDER = ["swift", "warded", "keen", "tide", "farsight", "duelist", "gleaner", "mend", "hunter", "strider"];

// ---------------- journeys ----------------
// Three regional quest lines, three steps each. Each step ends on a bounty,
// and the two steps before it hand out the sigils that make the last one fair.
export const JOURNEYS = [
  {
    id: "marsh", region: "marsh", name: "Drowned Roads",
    blurb: "The water remembers a road. Something still walks it, and it has been walking a long time.",
    sigils: ["swift", "tide"],
    steps: [
      { label: "Break the fen crawler nests", goal: { type: "kill", enemy: "fencrawler", count: 12 } },
      { label: "Scatter the blightlings in the reeds", goal: { type: "kill", enemy: "blightling", count: 10 } },
      {
        label: "Put down the Bogmaw", goal: { type: "bounty", enemy: "fencrawler", count: 1 },
        // Bounty health is set by hand: about nine good casts at the level this
        // road opens, whatever the region's enemy health multiplier is.
        bounty: { name: "The Bogmaw", x: -108, z: 4, hp: 285 },
      },
    ],
  },
  {
    id: "ember", region: "ember", name: "The Sky Remembers",
    blurb: "Every ember out here was a fire once. The Wastes keeps the names of the ones that mattered.",
    sigils: ["keen", "farsight"],
    steps: [
      { label: "Quiet the ash wraiths", goal: { type: "kill", enemy: "ashwraith", count: 10 } },
      { label: "Drive off the gloom hounds", goal: { type: "kill", enemy: "hound", count: 8 } },
      {
        label: "Silence the Cinder Herald", goal: { type: "bounty", enemy: "ashwraith", count: 1 },
        bounty: { name: "Cinder Herald", x: 112, z: -34, hp: 290 },
      },
    ],
  },
  {
    id: "caverns", region: "caverns", name: "The Deep Answer",
    blurb: "The crystals hum when you are near, and stop when they have decided about you.",
    sigils: ["warded", "duelist"],
    steps: [
      { label: "Crack the shard sentries", goal: { type: "kill", enemy: "shardsentry", count: 8 } },
      { label: "Clear the thorn wisps", goal: { type: "kill", enemy: "wisp", count: 10 } },
      {
        label: "Break the Hollow Sentinel", goal: { type: "bounty", enemy: "shardsentry", count: 1 },
        bounty: { name: "Hollow Sentinel", x: 0, z: -208, hp: 400 },
      },
    ],
  },
  {
    id: "shore", region: "shore", name: "Salt and Rope",
    blurb: "The tide left something of its own on the sand, and it is not ready to go back.",
    sigils: ["gleaner", "mend"],
    steps: [
      { label: "Quiet the lantern wisps", goal: { type: "kill", enemy: "wisp", count: 8 } },
      { label: "Clear the crawlers from the shallows", goal: { type: "kill", enemy: "fencrawler", count: 8 } },
      {
        label: "Face the Salt Widow", goal: { type: "bounty", enemy: "fencrawler", count: 1 },
        bounty: { name: "The Salt Widow", x: 22, z: 146, hp: 320 },
      },
    ],
  },
  {
    id: "starfall", region: "starfall", name: "The Fallen Sky",
    blurb: "A star came down here and never cooled. Someone has been feeding it.",
    sigils: ["hunter", "strider"],
    steps: [
      { label: "Break the fallen sentries", goal: { type: "kill", enemy: "shardsentry", count: 6 } },
      { label: "Dark the ash wraiths", goal: { type: "kill", enemy: "ashwraith", count: 6 } },
      {
        label: "Put out the Last Lantern", goal: { type: "bounty", enemy: "shardsentry", count: 1 },
        bounty: { name: "The Last Lantern", x: -150, z: -186, hp: 430 },
      },
    ],
  },
  {
    id: "frost", region: "frost", name: "The Long Thaw",
    blurb: "The pass has been closed since before the village had a name. Something up there likes it closed.",
    sigils: ["keen", "swift"],
    steps: [
      { label: "Clear the rime stalkers from the road", goal: { type: "kill", enemy: "frostling", count: 10 } },
      { label: "Break rime cores from the glacier", goal: { type: "gather", item: "rimecore", count: 8 } },
      {
        label: "Face the Rimewarden", goal: { type: "bounty", enemy: "frostling", count: 1 },
        bounty: { name: "The Rimewarden", x: 176, z: 140, hp: 3800 },
      },
    ],
  },
  {
    id: "sunken", region: "sunken", name: "A Court With No King",
    blurb: "The hall went under quietly. The court kept its manners, and its grudges.",
    sigils: ["warded", "tide"],
    steps: [
      { label: "Lay the court revenants to rest", goal: { type: "kill", enemy: "revenant", count: 10 } },
      { label: "Search the relic piles", goal: { type: "gather", item: "relicshard", count: 8 } },
      {
        label: "Put down the Drowned King", goal: { type: "bounty", enemy: "revenant", count: 1 },
        bounty: { name: "The Drowned King", x: -148, z: 112, hp: 4600 },
      },
    ],
  },
  {
    id: "citadel", region: "citadel", name: "The Bell That Rings Alone",
    blurb: "The forge has been burning for a hundred years and has made nothing but soldiers.",
    sigils: ["duelist", "mend"],
    steps: [
      { label: "Break the iron wardens", goal: { type: "kill", enemy: "ironwarden", count: 8 } },
      { label: "Chisel ashsteel from the bloom", goal: { type: "gather", item: "ashsteel", count: 8 } },
      {
        label: "Topple the Ashen Lord", goal: { type: "bounty", enemy: "ironwarden", count: 1 },
        bounty: { name: "The Ashen Lord", x: 156, z: -186, hp: 4600 },
      },
    ],
  },
  {
    id: "zenith", region: "zenith", name: "The Last Bright Stair",
    blurb: "Every road in the world points here. Only one mage has ever come back down.",
    sigils: ["farsight", "hunter"],
    steps: [
      { label: "Hold the stair against the zenith guard", goal: { type: "kill", enemy: "zenithguard", count: 8 } },
      { label: "Scoop starlight crust from the steps", goal: { type: "gather", item: "starforged", count: 8 } },
      {
        label: "Meet the Zenith Warden", goal: { type: "bounty", enemy: "zenithguard", count: 1 },
        bounty: { name: "The Zenith Warden", x: -186, z: 246, hp: 4400 },
      },
    ],
  },
];

// What a journey step pays. Deeper roads and later steps pay more, and the
// journal prints the exact numbers before you set out.
export function journeyReward(j, index) {
  const lvl = (REGIONS[j.region] || REGIONS.forest).reqLevel || 1;
  return {
    xp: 90 + lvl * 14 + index * 45,
    crystals: 14 + lvl * 2 + index * 6,
    sigil: j.sigils[index] || null,
  };
}

// The purse handed over when a whole road is walked.
export function journeyBonus(j) {
  const lvl = (REGIONS[j.region] || REGIONS.forest).reqLevel || 1;
  return { xp: 140 + lvl * 25, crystals: 35 + lvl * 3 };
}

// ---------------- goods, gear & shops ----------------
// One bag, a full character wardrobe and one currency: crystals. A shop buys
// back at 40% of the shelf price, so selling is useful but not a way to get rich.
export const RARITIES = [
  { id: "common", name: "Common", order: 0, css: "#d8d2c0", color: 0xd8d2c0, price: 1, stat: 1 },
  { id: "uncommon", name: "Uncommon", order: 1, css: "#8fd08a", color: 0x8fd08a, price: 2.2, stat: 1.45 },
  { id: "rare", name: "Rare", order: 2, css: "#7fc8ff", color: 0x7fc8ff, price: 4.2, stat: 2.0 },
  { id: "epic", name: "Epic", order: 3, css: "#c3a6ff", color: 0xc3a6ff, price: 7.5, stat: 2.7 },
  { id: "mythical", name: "Mythical", order: 4, css: "#ffb060", color: 0xffb060, price: 12, stat: 3.6 },
  { id: "legendary", name: "Legendary", order: 5, css: "#ffe08a", color: 0xffe08a, price: 20, stat: 4.8 },
];
export const RARITY_ORDER = RARITIES.map((r) => r.id);
export const RARITY_MAP = Object.fromEntries(RARITIES.map((r) => [r.id, r]));
export function rarityOf(it) { return RARITY_MAP[it && it.rarity] || RARITY_MAP.common; }

// The character wardrobe. Every slot has its own visible piece on the model.
export const GEAR_SLOTS = [
  { id: "weapon", name: "Weapon", noun: "Staff", glyph: "staff", note: "Main hand. Raises spell power." },
  { id: "back", name: "Back", noun: "Cloak", glyph: "back", note: "Cloaks and mantles. Mana and protection." },
  { id: "chest", name: "Chest", noun: "Robe", glyph: "armour", note: "Robes and plate. Health and protection." },
  { id: "feet", name: "Feet", noun: "Boots", glyph: "feet", note: "Boots and greaves. Health and recovery." },
  { id: "finger", name: "Finger", noun: "Ring", glyph: "ring", note: "Rings. Spell power and mana." },
  { id: "hands", name: "Hands", noun: "Gloves", glyph: "hands", note: "Gloves and gauntlets. Spell power and mana." },
  { id: "offhand", name: "Held in Offhand", noun: "Focus", glyph: "offhand", note: "Shields, tomes and foci. Mana and protection." },
  { id: "legs", name: "Legs", noun: "Leggings", glyph: "legs", note: "Leggings and kilts. Health and mana." },
  { id: "neck", name: "Neck", noun: "Amulet", glyph: "neck", note: "Amulets. Mana and recovery." },
  { id: "shoulder", name: "Shoulder", noun: "Mantle", glyph: "shoulder", note: "Mantles and pauldrons. Health and protection." },
  { id: "trinket", name: "Trinket", noun: "Charm", glyph: "trinket", note: "Charms. Small gifts of power." },
  { id: "waist", name: "Waist", noun: "Girdle", glyph: "waist", note: "Belts and girdles. Health and protection." },
  { id: "wrist", name: "Wrist", noun: "Bracers", glyph: "wrist", note: "Bracers and cuffs. Mana and recovery." },
];
const SLOT_MAP = Object.fromEntries(GEAR_SLOTS.map((s) => [s.id, s]));
export function gearSlotName(id) { return (SLOT_MAP[id] && SLOT_MAP[id].name) || id; }

export const BAG = { base: 12, step: 6, max: 30, prices: [60, 110, 180], stack: 9 };

function item(id, name, kind, glyph, price, desc, extra = {}) {
  return { id, name, kind, glyph, price, sale: Math.max(1, Math.round(price * 0.4)), desc, ...extra };
}

// Colour palettes for each rarity, used on the character model and in the UI.
export const GEAR_LOOK_PALETTES = {
  common: { cloth: 0x8e876e, accent: 0xd8ccb0, metal: 0x8a7c60, gem: 0xe8e0c8 },
  uncommon: { cloth: 0x486f4a, accent: 0xb4dc8a, metal: 0x8a7a4a, gem: 0x9fe08a },
  rare: { cloth: 0x345f80, accent: 0xa8e4ff, metal: 0xb8c8d8, gem: 0x7fd8ff },
  epic: { cloth: 0x583d82, accent: 0xd8b8ff, metal: 0xc8a8e8, gem: 0xb08cff },
  mythical: { cloth: 0x874628, accent: 0xffbc78, metal: 0xe0a868, gem: 0xff9a4c },
  legendary: { cloth: 0xaa8738, accent: 0xfff2b8, metal: 0xffe08a, gem: 0xfff6d0 },
};
const RARITY_STAT = { common: 1, uncommon: 1.45, rare: 2.0, epic: 2.7, mythical: 3.6, legendary: 4.8 };
// Every gear piece has a base version and five enhancement tiers: I to V.
// Weapons and armour carry critical chance, and each tier raises it.
export const MAX_TIER = 5;
export const TIER_LABELS = ["Base", "I", "II", "III", "IV", "V"];
const TIER_STAT = [1, 1.2, 1.45, 1.75, 2.1, 2.5];
const TIER_PRICE = [1, 1.6, 2.5, 4, 6.5, 10];
const ENHANCE_MATS = ["moonleaf", "stormiron", "rimecore", "relicshard", "ashsteel", "starforged"];
const SLOT_CRIT = { weapon: 0.012, chest: 0.008 };
const SLOT_BASE = {
  weapon: { power: 0.07 },
  back: { maxMana: 7, resist: 0.015 },
  chest: { maxHp: 12, resist: 0.04 },
  feet: { maxHp: 5, spirit: 1 },
  finger: { power: 0.02, maxMana: 5 },
  hands: { power: 0.025, maxMana: 4 },
  offhand: { maxMana: 8, resist: 0.025 },
  legs: { maxHp: 8, maxMana: 3 },
  neck: { maxMana: 8, spirit: 1.5 },
  shoulder: { maxHp: 5, resist: 0.03 },
  trinket: { maxMana: 6, spirit: 1.5, power: 0.015 },
  waist: { maxHp: 6, resist: 0.03 },
  wrist: { maxMana: 6, spirit: 1 },
};
const SLOT_PRICE = {
  weapon: 45, back: 38, chest: 45, feet: 35, finger: 32, hands: 32, offhand: 38,
  legs: 36, neck: 38, shoulder: 36, trinket: 35, waist: 35, wrist: 32,
};
const RARITY_LORE = {
  common: "Plain work, made to last the first road.",
  uncommon: "Better cloth and a careful hand, made for the outer roads.",
  rare: "A fine piece, cool to the touch and bright at the edge.",
  epic: "A deep-road treasure that hums when danger is near.",
  mythical: "Old power sleeps in its seams, and wakes for a worthy hand.",
  legendary: "A relic of the last bright stair, warm with morning light.",
};
const SLOT_LORE = {
  weapon: "It sharpens every spell you cast.",
  back: "It hangs from your shoulders and turns the wind aside.",
  chest: "It guards your heart and carries your colours.",
  feet: "It keeps your step sure on broken ground.",
  finger: "It circles a finger with a quiet promise.",
  hands: "It steadies every gesture you make.",
  offhand: "It waits in your free hand and answers your call.",
  legs: "It moves with you and keeps the road's bite away.",
  neck: "It rests at your throat and feeds your mana.",
  shoulder: "It broadens your silhouette and blunts a blow.",
  trinket: "A small charm with a stubborn gift.",
  waist: "It gathers your robes and holds them fast.",
  wrist: "It wraps your arm in cloth and metal.",
};
// One named item for every slot and rarity: thirteen slots, six rarities each.
const GEAR_NAMES = {
  weapon: ["Oaken Stave", "Ember Rod", "Crystal Stave", "Rime Stave", "Starfall Scepter", "Dawnstar Scepter"],
  back: ["Traveller's Cloak", "Fenwoven Cloak", "Tidecaller Cloak", "Starfall Drape", "Rimebound Cloak", "Aurora Cloak"],
  chest: ["Traveller's Coat", "Bramble Mail", "Sentinel Plate", "Tideweave Robe", "Court Mail", "Ashen Plate"],
  feet: ["Roadwalker Boots", "Marshstrider Boots", "Tidewalker Boots", "Starstep Sabatons", "Frostveil Greaves", "Zenith Striders"],
  finger: ["Copper Band", "Marsh-Glass Ring", "Tide Pearl Ring", "Starfall Signet", "Drowned Signet", "Zenith Ring"],
  hands: ["Cloth Wraps", "Fenweave Gloves", "Tidecaller Gloves", "Starfall Gloves", "Rimebound Gauntlets", "Zenith Gauntlets"],
  offhand: ["Wooden Buckler", "Reedbound Tome", "Tideglass Focus", "Starfall Codex", "Rimebound Aegis", "Zenith Lantern"],
  legs: ["Wool Leggings", "Fenwalker Leggings", "Tideweave Leggings", "Starfall Leggings", "Rimebound Kilt", "Zenith Greaves"],
  neck: ["Moon Charm", "Ember Locket", "Tidemoon Amulet", "Starfall Pendant", "Frostveil Torc", "Zenith Halo"],
  shoulder: ["Cloth Mantle", "Reed Mantle", "Tideglass Pauldrons", "Starfall Pauldrons", "Rimebound Pauldrons", "Zenith Mantle"],
  trinket: ["Lucky Pebble", "Wolf-Fang Charm", "Tide Pearl", "Starfall Core", "Drowned Crown", "Zenith Crown"],
  waist: ["Leather Belt", "Fenbound Belt", "Tideglass Girdle", "Starfall Sash", "Rimebound Girdle", "Zenith Girdle"],
  wrist: ["Linen Wraps", "Fenbound Bracers", "Tideglass Bracers", "Starfall Bracers", "Rimebound Bracers", "Zenith Bracers"],
};
// Old gear keeps its id, or a new one, and its set stats.
const GEAR_EXISTING = {
  "weapon:common": { id: "oakStave", mods: { power: 0.08 }, price: 40, desc: "A young branch that agreed to help. +8% spell power.", look: { shaft: 0x6a4a2c, rough: 0.95, prong: 0x9a7a46, metal: 0.32, scale: 0.96, glow: 2.0, style: "wood" } },
  "weapon:uncommon": { id: "emberRod", mods: { power: 0.16 }, price: 95, desc: "Blackened ashwood with a coal still warm inside. +16% spell power.", look: { shaft: 0x2a211c, rough: 0.84, prong: 0x6a4a36, metal: 0.5, scale: 1.08, glow: 3.0, style: "ember" } },
  "weapon:rare": { id: "crystalStave", mods: { power: 0.26 }, price: 170, desc: "A single blue shard, humming on key. +26% spell power.", look: { shaft: 0xc8d4de, rough: 0.55, prong: 0xe6c98f, metal: 0.62, scale: 1.15, glow: 2.8, style: "crystal" } },
  "weapon:epic": { id: "rimeStave", mods: { power: 0.30, maxMana: 10 }, price: 0, forged: true, desc: "A rod of blue ice that never melts. +30% spell power, +10 mana.", look: { shaft: 0xa8d0e8, rough: 0.42, prong: 0xd8f0ff, metal: 0.5, scale: 1.12, glow: 3.2, style: "frost" } },
  "weapon:mythical": { id: "starScepter", mods: { power: 0.34 }, price: 0, treasure: true, desc: "A fallen star, still polite enough to be held. +34% spell power.", look: { shaft: 0x2a2a5a, rough: 0.55, prong: 0xffe08a, metal: 0.68, scale: 1.18, glow: 3.4, style: "star" } },
  "weapon:legendary": { id: "weapon_legendary", mods: { power: 0.46, maxMana: 15 }, desc: "A staff of morning light from the top of the last stair. +46% spell power, +15 mana.", look: { shaft: 0xfff0c8, rough: 0.3, prong: 0xffe08a, metal: 0.8, scale: 1.24, glow: 4.0, style: "dawn" } },
  "chest:common": { id: "travelCoat", mods: { maxHp: 15, resist: 0.06 }, price: 45, desc: "Waxed cloth with too many pockets. +15 health, −6% damage taken." },
  "chest:uncommon": { id: "brambleMail", mods: { maxHp: 30, resist: 0.10 }, price: 105, desc: "Woven thorn that grew the right way. +30 health, −10% damage taken." },
  "chest:rare": { id: "sentinelPlate", mods: { maxHp: 45, resist: 0.15 }, price: 180, desc: "Cavern stone, cut thin and kind. +45 health, −15% damage taken." },
  "chest:epic": { id: "tideweave", mods: { maxHp: 35, resist: 0.12, maxMana: 15 }, price: 0, treasure: true, desc: "Salt-white cloth that never quite dries. +35 health, −12% damage taken, +15 mana." },
  "chest:mythical": { id: "courtMail", mods: { maxHp: 50, resist: 0.16 }, price: 0, forged: true, desc: "Green-bronze rings from a drowned hall. +50 health, −16% damage taken." },
  "chest:legendary": { id: "ashenPlate", mods: { maxHp: 70, resist: 0.18, maxMana: 10 }, price: 0, forged: true, desc: "Citadel steel, still warm. +70 health, −18% damage taken, +10 mana." },
  "neck:common": { id: "moonCharm", mods: { maxMana: 20 }, price: 50, desc: "A pale pebble on a cord. +20 maximum mana." },
  "neck:uncommon": { id: "emberLocket", mods: { spirit: 6 }, price: 80, desc: "Warm even when the wind is not. +6 Spirit." },
  "trinket:uncommon": { id: "wolfFang", mods: { power: 0.06, maxHp: 10 }, price: 0, treasure: true, desc: "A gift the spirit wolf insists you keep. +6% spell power, +10 health." },
  "trinket:rare": { id: "tidePearl", mods: { maxMana: 15, spirit: 4 }, price: 125, desc: "The sea's slow patience in a shell. +15 maximum mana and +4 Spirit." },
  "trinket:legendary": { id: "zenithCrown", mods: { maxMana: 30, spirit: 8, power: 0.10 }, price: 0, forged: true, desc: "A thin band of morning light. +30 mana, +8 Spirit, +10% spell power." },
};
function scaleMods(base, factor) {
  const out = {};
  for (const k in base) {
    const v = base[k] * factor;
    if (k === "crit") out[k] = Math.max(0.001, Math.round(v * 1000) / 1000);
    else if (k === "power" || k === "resist") out[k] = Math.max(0.01, Math.round(v * 100) / 100);
    else out[k] = Math.max(1, Math.round(v));
  }
  return out;
}
function buildGear() {
  const out = {};
  for (const slot of GEAR_SLOTS) {
    RARITIES.forEach((r, rank) => {
      const ex = GEAR_EXISTING[`${slot.id}:${r.id}`] || {};
      const baseId = ex.id || `${slot.id}_${r.id}`;
      const baseMods = ex.mods || scaleMods(SLOT_BASE[slot.id] || {}, RARITY_STAT[r.id]);
      const baseCrit = Math.max(0.001, Math.round((SLOT_CRIT[slot.id] || 0.002) * r.stat * 1000) / 1000);
      const basePrice = ex.price !== undefined ? ex.price : Math.max(10, Math.round((SLOT_PRICE[slot.id] * r.price) / 5) * 5);
      const baseLook = ex.look || { ...GEAR_LOOK_PALETTES[r.id], variant: rank };
      const baseDesc = ex.desc || `${RARITY_LORE[r.id]} ${SLOT_LORE[slot.id]}`;
      const baseName = GEAR_NAMES[slot.id][rank];
      for (let tier = 0; tier <= MAX_TIER; tier++) {
        const id = tier === 0 ? baseId : `${baseId}_t${tier}`;
        const mods = tier === 0 ? { ...baseMods, crit: baseCrit } : scaleMods({ ...baseMods, crit: baseCrit }, TIER_STAT[tier]);
        const price = tier === 0
          ? basePrice
          : Math.max(10, Math.round((basePrice > 0 ? basePrice : SLOT_PRICE[slot.id] * r.price) * TIER_PRICE[tier] / 5) * 5);
        const look = { ...baseLook, tier };
        const desc = tier === 0 ? baseDesc : `${baseDesc} Enhanced to Tier ${TIER_LABELS[tier]}.`;
        const extra = { slot: slot.id, rarity: r.id, tier, tierLabel: tier ? TIER_LABELS[tier] : "", tierSet: tier ? TIER_LABELS[tier] : null, baseId, basePrice, mods, look };
        if (tier < MAX_TIER) extra.enhanceTo = `${baseId}_t${tier + 1}`;
        if (ex.treasure) extra.treasure = true;
        if (ex.forged) extra.forged = true;
        const name = tier === 0 ? baseName : `${baseName} · Tier ${TIER_LABELS[tier]}`;
        out[id] = item(id, name, slot.id === "weapon" ? "weapon" : "armour", slot.glyph, price, desc, extra);
      }
    });
  }
  // The satchel is a utility charm: it widens the bag once, then is gone.
  out.satchel = item("satchel", "Woven Satchel", "trinket", "trinket", 0,
    "Wider straps, deeper pockets. Your bag holds six more things.",
    { slot: "trinket", rarity: "uncommon", mods: {}, bagSlots: 6, forged: true });
  return out;
}
// Cost to raise a gear piece to its next tier. Weapons and armour use crystals
// and the pouch material that matches their rarity.
export function enhanceCost(it) {
  if (!it || !it.slot || it.bagSlots) return null;
  const tier = it.tier || 0;
  if (tier >= MAX_TIER || !it.enhanceTo) return null;
  const next = tier + 1;
  const rarity = rarityOf(it);
  const basePrice = it.basePrice > 0 ? it.basePrice : Math.round((SLOT_PRICE[it.slot] || 35) * rarity.price);
  const crystals = Math.max(20, Math.round((basePrice * 0.3 * next) / 5) * 5);
  const mat = ENHANCE_MATS[Math.min(ENHANCE_MATS.length - 1, rarity.order)];
  const count = 2 + next * 2 + rarity.order;
  return { crystals, mats: { [mat]: count }, nextId: it.enhanceTo, nextTier: next };
}

export const ITEMS = {
  // --- things you use ---
  bandage: item("bandage", "Linen Bandage", "consumable", "bandage", 8,
    "Clean cloth and a little green salve. The forest taught Maren this trick.", { use: { heal: 30 } }),
  ration: item("ration", "Trail Ration", "consumable", "food", 4,
    "Honey bread and dried berries. Good for the legs as much as the ribs.", { use: { heal: 12, stamina: 100 } }),
  moonTea: item("moonTea", "Moon Tea", "consumable", "flask", 10,
    "Cold, sweet, and bright at the edges. It fills the mana you spent.", { use: { mana: 40, manaShare: 0.45 } }),
  emberTonic: item("emberTonic", "Ember Tonic", "consumable", "flask", 16,
    "Ash-capped and fiery. Your spells bite harder for half a minute.",
    { use: { heal: 15, buff: { power: 0.25, time: 30 } } }),

  // --- the full character wardrobe: 13 slots, 6 rarities each ---
  ...buildGear(),
};

// ---------------- materials & gathering ----------------
// Six things the world grows, drops or hides. They take no bag space: the
// pouch counts them itself, so gathering never costs a slot.
export const MATERIALS = {
  moonleaf: { id: "moonleaf", name: "Moonleaf", color: 0x9fe3b0, glyph: "leaf", where: "Whispering Forest and Gloomroot Marsh" },
  stormiron: { id: "stormiron", name: "Stormiron", color: 0xa9c0ff, glyph: "ore", where: "Emberfall Wastes and Crystal Caverns" },
  rimecore: { id: "rimecore", name: "Rime Core", color: 0xcfe8ff, glyph: "crystal", where: "Frostveil Pass" },
  relicshard: { id: "relicshard", name: "Relic Shard", color: 0x8fd8c8, glyph: "relic", where: "The Sunken Court" },
  ashsteel: { id: "ashsteel", name: "Ashsteel", color: 0xd8a07a, glyph: "ore", where: "Ashen Citadel" },
  starforged: { id: "starforged", name: "Starforged Sand", color: 0xffe08a, glyph: "crystal", where: "Radiant Zenith" },
};
export const MATERIAL_ORDER = ["moonleaf", "stormiron", "rimecore", "relicshard", "ashsteel", "starforged"];

// A node kind is what a mage sees growing out of the ground.
export const NODE_KINDS = {
  herb: { name: "Moonleaf", item: "moonleaf", color: 0x9fe3b0, verb: "Gather moonleaf" },
  ore: { name: "Ore vein", item: "stormiron", color: 0xa9c0ff, verb: "Mine the vein" },
  crystal: { name: "Crystal", item: "rimecore", color: 0xcfe8ff, verb: "Break off a shard" },
  relic: { name: "Relic pile", item: "relicshard", color: 0x8fd8c8, verb: "Search the rubble" },
  ashsteel: { name: "Ashsteel bloom", item: "ashsteel", color: 0xd8a07a, verb: "Chisel the bloom" },
  starforged: { name: "Starlight crust", item: "starforged", color: 0xffe08a, verb: "Scoop the sand" },
};

// Nodes grow in a loose ring inside each land. The world places them along a
// golden spiral, so no two runs look the same but every land is always stocked.
export const GATHER = {
  forest: { kind: "herb", count: 8 },
  marsh: { kind: "herb", count: 9 },
  ember: { kind: "ore", count: 9 },
  caverns: { kind: "ore", count: 9 },
  shore: { kind: "herb", count: 8 },
  starfall: { kind: "ore", count: 8 },
  frost: { kind: "crystal", count: 10 },
  sunken: { kind: "relic", count: 10 },
  citadel: { kind: "ashsteel", count: 10 },
  zenith: { kind: "starforged", count: 10 },
};

// ---------------- crafting ----------------
// A recipe names what it makes and what it eats. Gear comes out of the pouch,
// not the crystal purse, so a patient gatherer is never priced out.
export const RECIPES = [
  {
    id: "bandage", name: "Linen Bandage ×2", out: { item: "bandage", n: 2 },
    need: { moonleaf: 2 },
    desc: "Clean cloth, green salve, and a little patience.",
  },
  {
    id: "moonTea", name: "Moon Tea", out: { item: "moonTea", n: 1 },
    need: { moonleaf: 3, relicshard: 1 },
    desc: "Cold and bright at the edges. It fills the mana you spent.",
  },
  {
    id: "emberTonic", name: "Ember Tonic", out: { item: "emberTonic", n: 1 },
    need: { stormiron: 2, ashsteel: 1 },
    desc: "Your spells bite harder for half a minute.",
  },
  {
    id: "rimeStave", name: "Rime Stave", out: { item: "rimeStave", n: 1 },
    need: { rimecore: 4, stormiron: 2 },
    desc: "A weapon worth the climb. +30% spell power.",
  },
  {
    id: "courtMail", name: "Court Mail", out: { item: "courtMail", n: 1 },
    need: { relicshard: 4, stormiron: 3 },
    desc: "Armour from the drowned hall. +50 health.",
  },
  {
    id: "ashenPlate", name: "Ashen Plate", out: { item: "ashenPlate", n: 1 },
    need: { ashsteel: 4, relicshard: 3 },
    desc: "Citadel steel. +70 health and a softer blow.",
  },
  {
    id: "zenithCrown", name: "Zenith Crown", out: { item: "zenithCrown", n: 1 },
    need: { starforged: 4, rimecore: 3 },
    desc: "The last trinket. Mana that comes back on its own.",
  },
  {
    id: "satchel", name: "Woven Satchel", out: { item: "satchel", n: 1 },
    need: { moonleaf: 6, relicshard: 2 },
    desc: "Six more places to put things.",
  },
];

// ---------------- bounties of the deep roads ----------------
// One named keeper per land. It stays where it is put until someone takes it
// down, then it returns after a while so the road can be walked again.
// Health here is measured, not guessed: about twenty-five seconds of steady
// casting at the level the land opens with trained spells. The longer cast
// times took the old numbers to thirty-two seconds, so they came down by a
// quarter. Each keeper is timed in its own land, because damage grows with
// level: the Drowned King ran eight seconds long and came down again, and the
// Ashen Lord lost a little of its own so it lands on the same mark. The four
// lesser keepers used to fall in thirteen to seventeen seconds, so they were
// lifted to about twenty-five, level with the named keeper of each land. The
// combo run and the elemental reactions then cut every fight short, so the
// whole list was raised again to hold the twenty-five second mark. The flare
// gave the default fire-and-storm pair a reaction of its own, and the list
// rose once more so both that pair and a reaction pair land on the mark.
// They replace the journey bounty, so there is one keeper and not two.
// Two keepers to a deep land: the named one that leaves a relic, and a lesser
// one that only pays crystals. Both return quickly, so a road is never quiet.
export const SUBBOSSES = [
  { id: "rimewarden", region: "frost", enemy: "frostling", name: "The Rimewarden", x: 176, z: 140, hp: 3450, drop: "rimeStave" },
  { id: "hoarfrost", region: "frost", enemy: "frostling", name: "The Hoarfrost Sentinel", x: 146, z: 186, hp: 3460, drop: null },
  { id: "drownedking", region: "sunken", enemy: "revenant", name: "The Drowned King", x: -148, z: 112, hp: 3690, drop: "courtMail" },
  { id: "mourningknight", region: "sunken", enemy: "revenant", name: "The Mourning Knight", x: -168, z: 152, hp: 3720, drop: null },
  { id: "ashlord", region: "citadel", enemy: "ironwarden", name: "The Ashen Lord", x: 156, z: -186, hp: 3950, drop: "ashenPlate" },
  { id: "forgewarden", region: "citadel", enemy: "ironwarden", name: "The Forge Warden", x: 120, z: -212, hp: 3960, drop: null },
  { id: "zenith", region: "zenith", enemy: "zenithguard", name: "The Zenith Warden", x: -186, z: 246, hp: 4100, drop: "zenithCrown" },
  { id: "paleherald", region: "zenith", enemy: "zenithguard", name: "The Pale Herald", x: -214, z: 208, hp: 4100, drop: null },
];

// ---------------- contracts ----------------
// Two repeatable jobs in every land, from the forest to the Zenith. Kill
// contracts ask for a real grind (20 of a foe in most lands) and gather
// contracts keep the pouch full. They never end, so a mage who likes a road
// can keep walking it for crystals, experience and materials.
export const CONTRACTS = [
  // Whispering Forest
  { id: "cfo1", region: "forest", label: "Cull 20 blightlings", goal: { type: "kill", enemy: "blightling", count: 20 }, reward: { crystals: 35, xp: 90, mats: { moonleaf: 3 } } },
  { id: "cfo2", region: "forest", label: "Gather 12 moonleaf", goal: { type: "gather", item: "moonleaf", count: 12 }, reward: { crystals: 25, xp: 70, mats: { moonleaf: 2 } } },
  // Gloomroot Marsh
  { id: "cm1", region: "marsh", label: "Cull 20 fen crawlers", goal: { type: "kill", enemy: "fencrawler", count: 20 }, reward: { crystals: 55, xp: 260, mats: { moonleaf: 3 } } },
  { id: "cm2", region: "marsh", label: "Gather 12 moonleaf", goal: { type: "gather", item: "moonleaf", count: 12 }, reward: { crystals: 45, xp: 210, mats: { moonleaf: 2 } } },
  // Emberfall Wastes
  { id: "ce1", region: "ember", label: "Cull 20 ash wraiths", goal: { type: "kill", enemy: "ashwraith", count: 20 }, reward: { crystals: 70, xp: 360, mats: { stormiron: 3 } } },
  { id: "ce2", region: "ember", label: "Gather 12 stormiron", goal: { type: "gather", item: "stormiron", count: 12 }, reward: { crystals: 50, xp: 260, mats: { stormiron: 2 } } },
  // Crystal Caverns
  { id: "cca1", region: "caverns", label: "Cull 20 thorn wisps", goal: { type: "kill", enemy: "wisp", count: 20 }, reward: { crystals: 85, xp: 440, mats: { stormiron: 3 } } },
  { id: "cca2", region: "caverns", label: "Gather 10 stormiron", goal: { type: "gather", item: "stormiron", count: 10 }, reward: { crystals: 65, xp: 350, mats: { stormiron: 2 } } },
  // Tidefall Shore
  { id: "csh1", region: "shore", label: "Cull 20 lantern wisps", goal: { type: "kill", enemy: "wisp", count: 20 }, reward: { crystals: 95, xp: 480, mats: { moonleaf: 4 } } },
  { id: "csh2", region: "shore", label: "Gather 10 moonleaf", goal: { type: "gather", item: "moonleaf", count: 10 }, reward: { crystals: 75, xp: 400, mats: { moonleaf: 2 } } },
  // Starfall Hollow
  { id: "cst1", region: "starfall", label: "Cull 20 ash wraiths", goal: { type: "kill", enemy: "ashwraith", count: 20 }, reward: { crystals: 110, xp: 560, mats: { stormiron: 3 } } },
  { id: "cst2", region: "starfall", label: "Gather 10 starforged", goal: { type: "gather", item: "starforged", count: 10 }, reward: { crystals: 95, xp: 500, mats: { starforged: 2 } } },
  // The deep roads
  { id: "cf1", region: "frost", label: "Cull 12 rime stalkers", goal: { type: "kill", enemy: "frostling", count: 12 }, reward: { crystals: 70, xp: 340, mats: { rimecore: 2 } } },
  { id: "cf2", region: "frost", label: "Gather 8 rime cores", goal: { type: "gather", item: "rimecore", count: 8 }, reward: { crystals: 55, xp: 280, mats: { stormiron: 2 } } },
  { id: "cs1", region: "sunken", label: "Quiet 12 court revenants", goal: { type: "kill", enemy: "revenant", count: 12 }, reward: { crystals: 90, xp: 420, mats: { relicshard: 2 } } },
  { id: "cs2", region: "sunken", label: "Search 8 relic piles", goal: { type: "gather", item: "relicshard", count: 8 }, reward: { crystals: 70, xp: 330, mats: { moonleaf: 4 } } },
  { id: "cc1", region: "citadel", label: "Break 10 iron wardens", goal: { type: "kill", enemy: "ironwarden", count: 10 }, reward: { crystals: 110, xp: 520, mats: { ashsteel: 2 } } },
  { id: "cc2", region: "citadel", label: "Chisel 8 ashsteel blooms", goal: { type: "gather", item: "ashsteel", count: 8 }, reward: { crystals: 85, xp: 400, mats: { stormiron: 3 } } },
  { id: "cz1", region: "zenith", label: "Hold against 10 zenith guards", goal: { type: "kill", enemy: "zenithguard", count: 10 }, reward: { crystals: 140, xp: 680, mats: { starforged: 2 } } },
  { id: "cz2", region: "zenith", label: "Scoop 8 starlight crusts", goal: { type: "gather", item: "starforged", count: 8 }, reward: { crystals: 100, xp: 500, mats: { rimecore: 3 } } },
];

export function itemSummary(it, heal = 1) {
  if (!it) return "";
  const u = it.use, m = it.mods;
  if (u) {
    const bits = [];
    if (u.heal) bits.push(`Heals ${Math.round(u.heal * heal)} health`);
    if (u.mana) bits.push(u.manaShare ? `Restores ${Math.round(u.manaShare * 100)}% of your mana` : `Restores ${u.mana} mana`);
    if (u.stamina) bits.push("Fills stamina");
    if (u.buff) bits.push(`+${Math.round(u.buff.power * 100)}% spell power for ${u.buff.time} s`);
    return bits.join(" · ");
  }
  if (m) {
    const bits = [];
    if (m.power) bits.push(`+${Math.round(m.power * 100)}% spell power`);
    if (m.maxHp) bits.push(`+${m.maxHp} health`);
    if (m.maxMana) bits.push(`+${m.maxMana} mana`);
    if (m.resist) bits.push(`−${Math.round(m.resist * 100)}% damage taken`);
    if (m.spirit) bits.push(`+${m.spirit} Spirit`);
    if (m.crit) bits.push(`+${(m.crit * 100).toFixed(1).replace(/\.0$/, "")}% critical chance`);
    return bits.join(" · ");
  }
  return "";
}

// A stall in every region, so a bag can always be emptied and refilled.
// The two deep roads sell the best gear; everything is also found in chests.
export const SHOPS = [
  {
    id: "pedlar", name: "Pell the Pedlar", region: "forest", x: 7.5, z: -0.5,
    blurb: "A cart that has been everywhere and complained about all of it.",
    stock: ["bandage", "ration", "moonTea", "oakStave", "travelCoat", "moonCharm", "back_common", "hands_common", "oakStave_t1", "travelCoat_t1"],
  },
  {
    id: "reedmarket", name: "The Reed Market", region: "marsh", x: -138, z: 36,
    blurb: "Three planks over the water, and a woman who knows what a wet mage needs.",
    stock: ["bandage", "ration", "moonTea", "brambleMail", "oakStave", "back_uncommon", "waist_uncommon", "back_uncommon_t1", "waist_uncommon_t1"],
  },
  {
    id: "ashcamp", name: "Ash Camp", region: "ember", x: 142, z: -6,
    blurb: "A tent of stitched hide under the red sun. Everything here is warm.",
    stock: ["bandage", "emberTonic", "emberRod", "emberLocket", "brambleMail", "finger_uncommon", "wrist_uncommon", "emberRod_t1", "finger_uncommon_t1"],
  },
  {
    id: "factor", name: "The Crystal Factor", region: "caverns", x: 16, z: -252,
    blurb: "She weighs crystals by eye and never once looks at your face.",
    stock: ["moonTea", "emberTonic", "crystalStave", "sentinelPlate", "moonCharm", "offhand_rare", "shoulder_rare", "back_rare", "crystalStave_t1", "offhand_rare_t2"],
  },
  {
    id: "tidepost", name: "Tidefall Post", region: "shore", x: 8, z: 128,
    blurb: "Half a boat, turned upside down and called a shop. It works.",
    stock: ["ration", "bandage", "moonTea", "tidePearl", "tideweave", "feet_rare", "neck_rare", "waist_rare", "feet_rare_t1", "neck_rare_t1"],
  },
  {
    id: "starfallcamp", name: "Starfall Camp", region: "starfall", x: -150, z: -206,
    blurb: "A circle of stones and a trader who collects things that fell from the sky.",
    stock: ["emberTonic", "moonTea", "crystalStave", "sentinelPlate", "tidePearl", "legs_epic", "hands_epic", "wrist_epic", "legs_epic_t1", "hands_epic_t2"],
  },
  {
    id: "rimepost", name: "Rime Post", region: "frost", x: 186, z: 168,
    blurb: "A hut of packed snow with a stove inside and a very serious cat.",
    stock: ["bandage", "ration", "emberTonic", "rimeStave", "feet_epic", "offhand_epic", "shoulder_epic", "rimeStave_t1", "rimeStave_t2"],
  },
  {
    id: "drownedstall", name: "The Drowned Stall", region: "sunken", x: -118, z: 96,
    blurb: "A marble counter, half sunk, still doing business.",
    stock: ["moonTea", "bandage", "courtMail", "tidePearl", "moonCharm", "neck_mythical", "waist_mythical", "trinket_mythical", "courtMail_t1", "courtMail_t2"],
  },
  {
    id: "forgecamp", name: "Forge Camp", region: "citadel", x: 128, z: -152,
    blurb: "The only warm tent on the wall. The smith sells what the citadel drops.",
    stock: ["emberTonic", "moonTea", "ashenPlate", "hands_mythical", "legs_mythical", "feet_mythical", "crystalStave", "ashenPlate_t1", "ashenPlate_t2"],
  },
  {
    id: "skycamp", name: "Sky Camp", region: "zenith", x: -168, z: 260,
    blurb: "Two climbers, one kettle, and a view that costs nothing.",
    stock: ["moonTea", "emberTonic", "zenithCrown", "weapon_legendary", "back_legendary", "offhand_legendary", "neck_legendary", "wrist_legendary", "weapon_legendary_t1", "weapon_legendary_t2", "back_legendary_t1", "offhand_legendary_t1", "neck_legendary_t1", "wrist_legendary_t1", "satchel"],
  },
];

// Treasure, three to a region. Some sit on the road; some need a walk.
export const CHESTS = [
  { id: "f1", region: "forest", x: 20, z: 2, tier: 1 },
  { id: "f2", region: "forest", x: -22, z: -80, tier: 1 },
  { id: "f3", region: "forest", x: 46, z: -36, tier: 1 },
  { id: "m1", region: "marsh", x: -152, z: -22, tier: 2 },
  { id: "m2", region: "marsh", x: -104, z: 46, tier: 1 },
  { id: "m3", region: "marsh", x: -142, z: 62, tier: 2 },
  { id: "e1", region: "ember", x: 152, z: 20, tier: 2 },
  { id: "e2", region: "ember", x: 108, z: -72, tier: 2 },
  { id: "e3", region: "ember", x: 160, z: -54, tier: 2 },
  { id: "c1", region: "caverns", x: 36, z: -238, tier: 3 },
  { id: "c2", region: "caverns", x: -30, z: -262, tier: 3 },
  { id: "c3", region: "caverns", x: 10, z: -178, tier: 2 },
  { id: "s1", region: "shore", x: 30, z: 172, tier: 3 },
  { id: "s2", region: "shore", x: -22, z: 142, tier: 2 },
  { id: "s3", region: "shore", x: 46, z: 128, tier: 3 },
  { id: "t1", region: "starfall", x: -192, z: -222, tier: 3 },
  { id: "t2", region: "starfall", x: -140, z: -232, tier: 3 },
  { id: "t3", region: "starfall", x: -176, z: -160, tier: 3 },
  { id: "fr1", region: "frost", x: 196, z: 138, tier: 3 },
  { id: "fr2", region: "frost", x: 150, z: 182, tier: 3 },
  { id: "fr3", region: "frost", x: 188, z: 196, tier: 4 },
  { id: "su1", region: "sunken", x: -168, z: 92, tier: 3 },
  { id: "su2", region: "sunken", x: -108, z: 132, tier: 4 },
  { id: "su3", region: "sunken", x: -172, z: 156, tier: 4 },
  { id: "ci1", region: "citadel", x: 176, z: -196, tier: 4 },
  { id: "ci2", region: "citadel", x: 124, z: -208, tier: 4 },
  { id: "ci3", region: "citadel", x: 192, z: -152, tier: 4 },
  { id: "ze1", region: "zenith", x: -214, z: 214, tier: 4 },
  { id: "ze2", region: "zenith", x: -164, z: 206, tier: 4 },
  { id: "ze3", region: "zenith", x: -218, z: 258, tier: 4 },
];

// Every wardrobe piece can drop from a chest, in its own rarity band and tier.
const gearDrops = (rarities, maxTier) => Object.values(ITEMS)
  .filter((it) => it.slot && !it.use && !it.bagSlots && rarities.includes(it.rarity) && (it.tier || 0) <= maxTier)
  .map((it) => it.id);
export const CHEST_LOOT = {
  1: { crystals: [18, 32], chance: 0.6, items: ["bandage", "ration", ...gearDrops(["common", "uncommon"], 1)] },
  2: { crystals: [34, 55], chance: 0.65, items: ["moonTea", "emberTonic", ...gearDrops(["uncommon", "rare"], 2)] },
  3: { crystals: [60, 95], chance: 0.68, items: ["emberTonic", "moonTea", ...gearDrops(["rare", "epic"], 3)] },
  4: { crystals: [95, 150], chance: 0.72, items: ["emberTonic", "moonTea", ...gearDrops(["epic", "mythical", "legendary"], 5)] },
};

// What a fallen foe leaves behind. Every enemy type names one material, so a
// grind has a shape: the land you walk tells you what you will carry home.
export const ENEMY_DROPS = {
  blightling: ["moonleaf"],
  hound: ["moonleaf"],
  wisp: ["moonleaf"],
  fencrawler: ["moonleaf"],
  ashwraith: ["stormiron"],
  shardsentry: ["stormiron"],
  frostling: ["rimecore"],
  revenant: ["relicshard"],
  ironwarden: ["ashsteel"],
  zenithguard: ["starforged"],
};

export const INTERACT = {
  maren: "Speak with Elder Maren",
  bloom: "Cleanse the corruption bloom",
  brambles: "Burn the black brambles",
  wolf: "Free the spirit wolf",
  gate: "Open the sanctum gate",
  vault: "Open the Deep Root vault",
  relic: "Take the Heart of the Forest",
  shrine: "Rest at the shrine",
  core: "Restore Terragorn",
};

// Keys the player can change in the pause menu. Each value is a keyboard
// event code, so the binding works on every keyboard layout.
export const KEY_ACTIONS = [
  { id: "forward", label: "Walk forward", def: "KeyW" },
  { id: "left", label: "Walk left", def: "KeyA" },
  { id: "back", label: "Walk back", def: "KeyS" },
  { id: "right", label: "Walk right", def: "KeyD" },
  { id: "sprint", label: "Sprint (hold)", def: "ShiftLeft" },
  { id: "toggleSprint", label: "Keep sprint on / off", def: "KeyT" },
  { id: "dodge", label: "Dodge", def: "Space" },
  { id: "recentre", label: "Recentre the view", def: "KeyQ" },
  { id: "cast1", label: "Cast spell 1", def: "Digit1" },
  { id: "cast2", label: "Cast spell 2", def: "Digit2" },
  { id: "quick1", label: "Use quick item 1", def: "Digit3" },
  { id: "quick2", label: "Use quick item 2", def: "Digit4" },
  { id: "quick3", label: "Use quick item 3", def: "Digit5" },
  { id: "fusion", label: "Fusion", def: "KeyF" },
  { id: "interact", label: "Interact / cleanse", def: "KeyE" },
  { id: "lock", label: "Lock on / next target", def: "Tab" },
  { id: "heal", label: "Quick heal", def: "KeyR" },
  { id: "bag", label: "Bag", def: "KeyB" },
  { id: "codex", label: "Codex", def: "KeyC" },
  { id: "map", label: "Map", def: "KeyM" },
  { id: "journal", label: "Journeys", def: "KeyJ" },
  { id: "pause", label: "Pause (Esc always works)", def: "KeyP" },
];

// Default keys with the saved changes laid over them. Unknown or empty values
// fall back to the default, so an old save or a damaged entry never breaks input.
export function keyMap(overrides = {}) {
  const map = {};
  for (const a of KEY_ACTIONS) {
    const custom = overrides && typeof overrides[a.id] === "string" ? overrides[a.id] : "";
    map[a.id] = custom || a.def;
  }
  return map;
}

const KEY_NAMES = {
  Space: "Space", Tab: "Tab", Enter: "Enter", Backspace: "Backspace", Escape: "Esc",
  ShiftLeft: "Shift", ShiftRight: "Shift", ControlLeft: "Ctrl", ControlRight: "Ctrl",
  AltLeft: "Alt", AltRight: "Alt", MetaLeft: "Meta", MetaRight: "Meta",
  ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→",
  Comma: ",", Period: ".", Slash: "/", Semicolon: ";", Quote: "'",
  BracketLeft: "[", BracketRight: "]", Backquote: "`", Minus: "-", Equal: "=", Backslash: "\\",
  Insert: "Insert", Delete: "Delete", Home: "Home", End: "End", PageUp: "Page Up", PageDown: "Page Down",
};

// A short label for a key code, such as KeyW -> W or ShiftLeft -> Shift.
export function keyLabel(code) {
  if (!code) return "—";
  if (KEY_NAMES[code]) return KEY_NAMES[code];
  if (code.startsWith("Key")) return code.slice(3);
  if (code.startsWith("Digit")) return code.slice(5);
  if (code.startsWith("Numpad")) return `Num ${code.slice(6)}`;
  return code;
}
