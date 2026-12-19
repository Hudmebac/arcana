// Guardians of Arcana — the vertical slice: Whispering Forest.
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import {
  SAVE_KEY, SAVE_BACKUP_KEY, ELEMENTS, fusionFor, STORY, ENEMIES, XP_LEVELS, defaultLook,
  ORIGINS, INTERACT, BESTIARY, LORE, QUEST_STAGES, REGIONS, SPELL_RANKS, blessingCost,
  OUTER_REGIONS, regionSealRadius, JOURNEYS, SIGILS, ITEMS, GEAR_SLOTS, BAG, SHOPS, CHESTS, CHEST_LOOT, itemSummary, healScale, rarityOf, enhanceCost,
  journeyReward, journeyBonus,
  DIFFICULTY, TRIALS, MATERIALS, NODE_KINDS, RECIPES, CONTRACTS, SUBBOSSES, ENEMY_DROPS, ENEMY_DAMAGE,
  ENEMY_AGGRO_RANGE, ENEMY_LEASH_RANGE, KEY_ACTIONS, keyMap, keyLabel,
} from "./data.js";
import {
  createMage, createElder, createTerragorn, createEliteMark, glowTexture,
} from "./characters.js";
import {
  createBlightling, createGloomHound, createThornWisp, createSpiritWolf,
  createFenCrawler, createAshWraith, createShardSentry, createFrostling,
  createRevenant, createIronWarden, createZenithGuard,
} from "./creatures.js";
import { World, PLACES, heightAt, regionAt } from "./world.js";
import { FX } from "./spells.js";
import { UI } from "./ui.js";
import { audio } from "./audio.js";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (k) => k * k * (3 - 2 * k);
const angleLerp = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * clamp(t, 0, 1);
const dist2 = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
// Cast time by slot: the primary Attunement is 25% slower than it was written
// and the secondary 50% slower. The global gate and the spell's own cooldown
// both take the same factor, so the wait between casts is what grows.
const CAST_TIME = [1.25, 1.5];
// The shared gate between any two weapon casts is 50% longer than the last
// setting, so it now runs at 2.25 times the base wait. It can hold back a
// fast spell after its own cooldown ends.
const GLOBAL_CAST_MULT = 2.25;
const CAST_GATE = [0.34 * CAST_TIME[0] * GLOBAL_CAST_MULT, 0.34 * CAST_TIME[1] * GLOBAL_CAST_MULT];

function segmentDistance(p, a, b) {
  const ab = b.clone().sub(a);
  const len = ab.lengthSq();
  const t = len ? clamp(p.clone().sub(a).dot(ab) / len, 0, 1) : 0;
  return p.distanceTo(a.clone().addScaledVector(ab, t));
}

function freshState(look) {
  const origin = ORIGINS.find((o) => o.id === look.origin) || ORIGINS[0];
  const state = {
    version: 2,
    look: { ...look },
    level: 1,
    xp: 0,
    hp: 100,
    maxHp: 100,
    mana: 100,
    maxMana: 100,
    elements: ["fire", "storm"],
    loadout: ["fire", "storm"],
    blooms: [false, false, false],
    brambles: false,
    wolf: false,
    vaultOpen: false,
    relic: false,
    gateOpen: false,
    bossDefeated: false,
    restored: false,
    metMaren: false,
    stage: 0,
    crystals: 0,
    ranks: { fire: 1, storm: 1 },
    regions: { marsh: false, ember: false, caverns: false },
    journeys: {},
    sigils: [],
    sigilSlots: [null, null],
    // Keys 3, 4 and 5. Each holds one thing from the bag.
    quick: ["moonTea", "emberTonic", "bandage"],
    bestiary: ["blightling", "hound", "wisp"],
    lore: ["guardians", "arcana", "whispering", "corruption"],
    muted: false,
    music: 0.55,
    sfx: 1,
    bag: [{ id: "bandage", n: 2 }, { id: "ration", n: 1 }],
    bagSlots: BAG.base,
    bagUpgrades: 0,
    gear: Object.fromEntries(GEAR_SLOTS.map((s) => [s.id, null])),
    chests: {},
    // Things set down from the bag. Each one waits on the ground to be picked
    // up again, and stays there across a save.
    dropped: [],
    difficulty: "balanced",
    comfort: { look: 1, shake: true, soft: false },
    // Key changes from the pause menu. Empty means the default keys.
    keys: {},
    blessings: { hp: 0, mana: 0 },
    // The pouch counts gathered things; it takes no bag space.
    materials: {},
    // One trial level per land, 1 = Walk.
    trials: {},
    contracts: {},
    // The contract pinned to the HUD and compass, if any.
    trackedContract: null,
    keeperDown: {},
    keeperTime: {},
  };
  if (origin.id === "shrineborn") { state.maxMana += 15; }
  if (origin.id === "rootwalker") { state.maxHp += 20; }
  state.hp = state.maxHp;
  state.mana = state.maxMana;
  return state;
}

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ui = new UI();
    this.audio = audio;
    this.mode = "boot";
    this.time = 0;
    this.hudT = 0;
    this.timers = [];
    this.projectiles = [];
    this.enemyProjectiles = [];
    this.zones = [];
    this.orbits = [];
    this.enemies = [];
    this.keys = new Set();
    this.pointerLocked = false;
    this.mouse = { x: window.innerWidth / 2, y: window.innerHeight / 2, overUi: false };
    this.saveWarned = false;
    this.hover = null;
    this.hoverNode = null;
    this.hoverTarget = null;
    this.click = null;
    this.lookHold = 0;
    this.mouseBtn = { left: false, right: false };
    this.drag = { active: false, x: 0, y: 0 };
    this.lockHintShown = false;
    this.lockBlockedAt = 0;
    this.lockRetries = 0;
    this.lockRetryT = null;
    this.lockFailed = null;
    this.lastMouseDownAt = 0;
    this.overlayReturn = null;
    this.shakeAmt = 0;
    this.shakeT = 0;
    this.shakeDur = 1;
    this.lastPrompt = "";
    this.channel = null;
    this.near = null;
    this.hitstop = 0;
    this.bufferedCast = null;
    this.drops = [];
    this.droppedMeshes = [];
    this.autoSprint = false;
    this.dodgeDenyT = 0;
    this.keeperBarShown = false;
    this.combo = 0;
    this.comboT = 0;
    this.reactHint = false;
    this.stepAcc = 0;
    this.bobT = 0;
    this.camKick = 0;
    this.ambT = 6;
    this.heartT = 0;
    this.difficultyDraft = "balanced";
    // Quality starts at full. If a frame takes longer than the 60 fps budget,
    // the guard turns off MSAA, then sun shadows, then eases resolution to no
    // less than 80%. Bloom is the last thing to go. Blur is never the first cut.
    this.renderScale = 1;
    this.msaaOn = true;
    this.shadowsOn = true;
    this.autoQuality = false;
    this.bloomOffForSpeed = false;
    this.qualityToastShown = false;
    this.qualitySettle = 0;
    this.frameAcc = 0;
    this.frameCount = 0;

    this.saved = this.loadSave();
    this.look = this.saved?.look ? { ...this.saved.look } : defaultLook();
    this.state = this.saved || freshState(this.look);
    this.player = {
      pos: V(0, 0, 14), vel: V(), rot: Math.PI, maxHp: 100, hp: 100,
      maxMana: 100, mana: 100, stamina: 100, castCd: 0, fusionCd: 0, manaDelay: 0,
      invuln: 0, dodgeT: 0, dodgeCd: 0, dodgeDir: V(), shield: 0, shieldT: 0, sprintRamp: 0,
      slotCd: [0, 0], speedMult: 1, fusionMult: 1, sprinting: false, hurtT: 0,
      burn: 0, burnTick: 0, riposte: 0, emberBuff: 0, emberBuffPower: 0.25,
    };
    this.gearMods = { power: 0, maxHp: 0, maxMana: 0, resist: 0, spirit: 0, crit: 0 };
    this.shopId = null;
    this.applyGear();
    this.cam = { yaw: 0, pitch: 0.17, dist: 7.2, pos: V(0, 3, 20), init: false };
    this.camTarget = V(0, 1.5, 0);
    this.lockTarget = null;
    this.bossActive = false;
    this.bossAwakened = false;
    this.bossMaxHp = Math.round(ENEMIES.terragorn.hp * this.difficultyDef().hp);
    this.bossHp = this.bossMaxHp;
    this.bossPhase = 1;
    this.bossAttackCd = 2.5;
    this.wolf = null;
    this.shieldHandle = null;
    this.bossHintShown = false;
    this.cinema = null;
    this.region = "forest";
    this.wading = false;
    this.regionSpawnT = {};
    this.bounties = {};
    this.armourHintT = 0;
    this.envColors = {};
    for (const id in REGIONS) {
      const r = REGIONS[id];
      this.envColors[id] = {
        fog: new THREE.Color(r.fog), sky: new THREE.Color(r.sky),
        hemiSky: new THREE.Color(r.hemiSky), hemiGround: new THREE.Color(r.hemiGround),
        sun: new THREE.Color(r.sun),
        top: new THREE.Color(r.skyTop), mid: new THREE.Color(r.skyMid), bottom: new THREE.Color(r.skyBottom),
      };
    }

    this.setupRenderer();
    this.setupScene();
    this.bindUI();
    this.bindInput();
    this.bindLeaveSave();
    this.resize();
    window.addEventListener("resize", () => this.resize());
    this.showTitleScene();
  }

  /* ---------------- boot ---------------- */
  parseSave(raw) {
    if (!raw) return null;
    try {
      const data = JSON.parse(raw);
      if (!data || data.version !== 2 || !data.look) return null;
      const base = freshState({ ...defaultLook(), ...data.look });
      // Older saves stored three gear slots: weapon, armour and trinket. Move
      // each worn piece to the wardrobe slot it belongs to now.
      const gear = { ...base.gear };
      const validSlots = new Set(GEAR_SLOTS.map((s) => s.id));
      for (const key in (data.gear || {})) {
        const id = data.gear[key];
        const it = ITEMS[id];
        if (!it || !it.slot) continue;
        const target = key === "weapon" ? "weapon" : it.slot;
        if (validSlots.has(target)) gear[target] = id;
      }
      const dropped = Array.isArray(data.dropped)
        ? data.dropped
          .filter((d) => d && ITEMS[d.id] && Number.isFinite(d.x) && Number.isFinite(d.z))
          .map((d) => ({ id: d.id, x: d.x, z: d.z }))
        : [];
      return { ...base, ...data, dropped, look: { ...base.look, ...data.look }, gear };
    } catch {
      return null;
    }
  }

  loadSave() {
    let raw = null;
    try {
      raw = localStorage.getItem(SAVE_KEY);
    } catch {
      return null;
    }
    const main = this.parseSave(raw);
    if (main) return main;
    // The main copy is missing or damaged. Fall back to the backup copy and
    // put it back in the main slot so the next save is whole again.
    let backupRaw = null;
    try {
      backupRaw = localStorage.getItem(SAVE_BACKUP_KEY);
    } catch { /* storage blocked */ }
    const backup = this.parseSave(backupRaw);
    if (!backup) return null;
    this.recoveredFromBackup = true;
    try {
      localStorage.setItem(SAVE_KEY, backupRaw);
    } catch { /* the backup still works for this session */ }
    return backup;
  }

  save(announceFailure = false) {
    if (!this.state) return false;
    this.state.look = { ...this.look };
    // Remember the ground under the player's feet, so Continue puts you back
    // where you stopped. Only a live session counts: the title and customize
    // screens park the mage in the glade.
    if (this.mode === "play" || this.mode === "paused" || this.mode === "cinematic") {
      this.state.pos = {
        x: Math.round(this.player.pos.x * 10) / 10,
        z: Math.round(this.player.pos.z * 10) / 10,
      };
    }
    this.state.hp = Math.max(1, Math.round(this.player.hp));
    this.state.mana = Math.round(this.player.mana);
    // Gear adds to the max stats at runtime; the save keeps the base numbers.
    this.state.maxHp = this.player.maxHp - (this.gearMods?.maxHp || 0);
    this.state.maxMana = this.player.maxMana - (this.gearMods?.maxMana || 0);
    const payload = JSON.stringify({ ...this.state, savedAt: Date.now() });
    try {
      localStorage.setItem(SAVE_KEY, payload);
    } catch {
      // Never pretend a failed write worked. Say so once, or on every manual try.
      if (announceFailure || !this.saveWarned) {
        this.saveWarned = true;
        this.ui.toast("Your journey could not be saved. This browser is blocking site storage.", "warn");
      }
      return false;
    }
    this.saved = { ...this.state };
    this.saveWarned = false;
    // Keep a second copy, so one damaged entry does not lose the journey.
    try {
      localStorage.setItem(SAVE_BACKUP_KEY, payload);
    } catch { /* the main copy is safe */ }
    return true;
  }

  // A quiet autosave while you walk. No toast, no sound. It only writes when
  // you have moved a step, so standing still does not touch the disk.
  autosaveTick(dt) {
    this.autosaveT = (this.autosaveT || 0) + dt;
    if (this.autosaveT < 15) return;
    this.autosaveT = 0;
    if (!this.state || this.player.hp <= 0) return;
    const last = this.saved?.pos;
    if (last && dist2(last.x, last.z, this.player.pos.x, this.player.pos.z) < 1) return;
    this.save();
  }

  // Closing the tab or hiding the page is the moment the spot can be lost.
  bindLeaveSave() {
    const keep = () => {
      if (this.mode === "play" || this.mode === "paused" || this.mode === "cinematic") this.save();
    };
    window.addEventListener("pagehide", keep);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) return;
      if (this.mode === "play") this.pause();
      else keep();
    });
  }

  /* ---------------- how the world answers ---------------- */
  // Difficulty only moves two numbers: the damage you take and the health foes
  // carry. Everything else in the road stays as written.
  difficultyDef() {
    return DIFFICULTY.find((d) => d.id === this.state?.difficulty) || DIFFICULTY[1];
  }

  // A land's own trial. The forest has none: it is the place you learn in.
  trialOf(regionId) {
    const id = Number(this.state?.trials?.[regionId] || 1);
    return TRIALS.find((t) => t.id === id) || TRIALS[0];
  }

  setTrial(regionId, level) {
    const id = REGIONS[regionId] ? regionId : this.region;
    if (id === "forest") {
      this.ui.toast("The forest keeps its own pace.", "warn");
      this.audio.deny();
      return;
    }
    if (!this.state.regions?.[id]) {
      this.ui.toast("Unseal this land at its ward first.", "warn");
      this.audio.deny();
      return;
    }
    const next = Math.max(1, Math.min(TRIALS.length, Math.round(Number(level) || 1)));
    if (!this.state.trials) this.state.trials = {};
    this.state.trials[id] = next;
    this.save();
    this.audio.ui();
    const t = TRIALS[next - 1];
    // The corner label follows the trial at once, so the walk you are on is
    // written on the screen.
    const def = REGIONS[id];
    if (this.region === id) {
      this.syncDifficultyBadge();
      this.ui.setArea(def.name, def.subtitle);
    }
    this.refreshJourneyUi();
    this.ui.toast(`<b>${REGIONS[id].name} · ${t.name} trial</b>. ${t.note}`, "arcane");
    this.refreshPause();
  }

  setDifficulty(id) {
    if (!DIFFICULTY.some((d) => d.id === id)) return;
    this.state.difficulty = id;
    this.save();
    this.audio.ui();
    const d = this.difficultyDef();
    this.syncDifficultyBadge();
    this.ui.toast(`Difficulty: <b>${d.name}</b>. ${d.note}`, "arcane");
    this.refreshPause();
  }

  // The HUD writes both difficulty choices in the corner under the area name.
  syncDifficultyBadge() {
    if (!this.ui.setAreaDiff) return;
    const d = this.difficultyDef();
    const t = this.trialOf(this.region);
    this.ui.setAreaDiff(`${d.name} difficulty · ${t.name}`, d.id, t.id);
  }

  comfort() {
    return { look: 1, shake: true, soft: false, ...(this.state?.comfort || {}) };
  }

  /* ---------------- key bindings ---------------- */
  keyMap() { return keyMap(this.state?.keys || {}); }

  boundKey(action) { return this.keyMap()[action] || ""; }

  // The action bound to a key code. A changed key beats a default one, and the
  // unbound sprint key accepts Shifts on both sides of the keyboard.
  actionForCode(code, ignore = null) {
    const custom = this.state?.keys || {};
    for (const a of KEY_ACTIONS) {
      if (a.id !== ignore && custom[a.id] === code) return a.id;
    }
    for (const a of KEY_ACTIONS) {
      if (a.id !== ignore && !custom[a.id] && a.def === code) return a.id;
    }
    if (!custom.sprint && ignore !== "sprint" && (code === "ShiftLeft" || code === "ShiftRight")) return "sprint";
    return null;
  }

  setKey(action, code) {
    if (!this.state || !code) return;
    if (!KEY_ACTIONS.some((a) => a.id === action) || !this.state) return;
    // Esc always pauses and closes a menu, so it is never a key to bind.
    if (code === "Escape") return;
    if (!this.state.keys || typeof this.state.keys !== "object") this.state.keys = {};
    const prev = this.boundKey(action);
    const other = this.actionForCode(code, action);
    // A key already in use swaps with the old key of this action.
    if (other && other !== action) this.state.keys[other] = prev;
    this.state.keys[action] = code;
    // Drop overrides that match the default, to keep the save small.
    for (const a of KEY_ACTIONS) {
      if (this.state.keys[a.id] === a.def) delete this.state.keys[a.id];
    }
    this.keys.clear();
    this.player.sprinting = false;
    this.ui.applyKeys(this.keyMap());
    this.save();
    this.refreshPause();
    this.audio.ui();
  }

  resetKeys() {
    if (!this.state) return;
    this.state.keys = {};
    this.keys.clear();
    this.player.sprinting = false;
    this.ui.applyKeys(this.keyMap());
    this.save();
    this.refreshPause();
    this.audio.ui();
  }

  setComfort(key, value) {
    const c = this.comfort();
    if (key === "look") c.look = clamp(Number(value) || 1, 0.4, 2);
    else if (key === "shake" || key === "soft") c[key] = !!value;
    else return;
    this.state.comfort = c;
    this.applyGraphics();
    this.save();
    this.audio.ui();
    this.refreshPause();
  }

  // Full glow renders up to the pixel cap; Soft graphics stays at CSS pixels
  // and turns off bloom, motes, MSAA and sun shadows. The automatic scale
  // rides on top of both, never below 80% of the chosen base.
  graphicsPixelRatio() {
    const soft = this.comfort().soft;
    const base = soft
      ? Math.min(1, window.devicePixelRatio || 1)
      : Math.min(window.devicePixelRatio || 1, this.pixelCap || 1.35);
    return base * Math.max(0.8, this.renderScale || 1);
  }

  setMsaa(on) {
    const rt1 = this.composer && this.composer.renderTarget1;
    const rt2 = this.composer && this.composer.renderTarget2;
    if (!rt1 || !("samples" in rt1)) return;
    const n = on ? 2 : 0;
    if (rt1.samples === n && rt2.samples === n) return;
    rt1.samples = n;
    rt2.samples = n;
    rt1.dispose();
    rt2.dispose();
    this.composer.setSize(window.innerWidth, window.innerHeight);
  }

  applyResolution() {
    if (!this.renderer) return;
    const ratio = this.graphicsPixelRatio();
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    if (this.composer) {
      // The composer keeps its own copy of the ratio. Without this the scene
      // and bloom buffers stay at full size while only the final blit shrinks.
      this.composer.setPixelRatio(ratio);
      this.composer.setSize(window.innerWidth, window.innerHeight);
    }
  }

  applyGraphics() {
    const c = this.comfort();
    this.setMsaa(this.msaaOn && !c.soft);
    if (this.sun) this.sun.castShadow = this.shadowsOn && !c.soft;
    if (this.bloom) this.bloom.enabled = !c.soft && !this.bloomOffForSpeed;
    if (this.motes) this.motes.pts.visible = !c.soft;
    this.applyResolution();
  }

  nearShrine() {
    return dist2(this.player.pos.x, this.player.pos.z, PLACES.shrine.x, PLACES.shrine.z) < 9;
  }

  // Spare crystals become a small permanent gift at a shrine. The offering
  // lands in the save's base numbers, so gear maths stays correct.
  bless(kind) {
    if (kind !== "hp" && kind !== "mana") return;
    const blessSel = `[data-act="bless"][data-kind="${kind}"]`;
    if (!this.nearShrine()) {
      if (!this.ui.flashPauseAction(blessSel, "Stand at shrine")) this.ui.toast("Stand beside a shrine to make an offering.", "warn");
      this.audio.deny();
      return;
    }
    const b = this.state.blessings || (this.state.blessings = { hp: 0, mana: 0 });
    const taken = b[kind] || 0;
    if (taken >= 5) {
      if (!this.ui.flashPauseAction(blessSel, "Already full")) this.ui.toast("That blessing is as full as it goes.", "warn");
      this.audio.deny();
      return;
    }
    const cost = blessingCost(taken);
    if (this.state.crystals < cost) {
      if (!this.ui.flashPauseAction(blessSel, `Need ${cost} crystals`)) this.ui.toast(`An offering costs <b>${cost} crystals</b>.`, "warn");
      this.audio.deny();
      return;
    }
    this.state.crystals -= cost;
    b[kind] = taken + 1;
    if (kind === "hp") {
      this.state.maxHp += 8;
      this.player.maxHp += 8;
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 8);
    } else {
      this.state.maxMana += 8;
      this.player.maxMana += 8;
      this.player.mana = Math.min(this.player.maxMana, this.player.mana + 8);
    }
    this.fx.ring(this.player.pos, kind === "hp" ? 0xbfffb0 : 0x9fe8ff, 2.6, 0.6);
    this.fx.heal(this.player.pos.clone().add(V(0, 0.6, 0)), kind === "hp" ? 0xbfffb0 : 0x9fe8ff, 2);
    this.audio.levelUp();
    this.ui.toast(`<b>Blessing</b> · ${kind === "hp" ? "+8 maximum health" : "+8 maximum mana"}. The shrine keeps count.`, "arcane");
    this.updateVitals();
    this.save();
    this.refreshPause();
  }

  // One honest sentence about the nearest unfinished thing. The pause screen
  // and the map both show it, so a mage is never left guessing where to go.
  nextLead() {
    const s = this.state;
    const blooms = s.blooms.filter(Boolean).length;
    const forest = REGIONS.forest.name;
    if (!s.metMaren) return { land: forest, text: "Speak with Elder Maren beside the shrine." };
    if (blooms < 3) return { land: forest, text: `Cleanse the corruption blooms · ${blooms} / 3. Press M for the map.` };
    if (!s.gateOpen) return { land: forest, text: "Open the sanctum gate in the north of the forest." };
    if (!s.bossDefeated) return { land: forest, text: "Enter the Guardian's arena and face Terragorn." };
    if (!s.restored) return { land: forest, text: "Restore Terragorn at the heart of the sanctum." };
    for (const j of JOURNEYS) {
      const def = REGIONS[j.region];
      if (!s.regions?.[j.id]) {
        const ready = (s.level || 1) >= def.reqLevel;
        return { land: def.name, text: `Unseal this land at its ward · level ${def.reqLevel} ${ready ? "— you are ready." : `(you are ${s.level}).`}` };
      }
      const js = this.journeyState(j.id);
      if (js.done) continue;
      const step = this.journeyStep(j.id);
      if (!step) continue;
      const tally = step.goal.type === "bounty" ? "" : ` · ${js.count} / ${step.goal.count}`;
      return { land: def.name, text: `${j.name}: ${step.label}${tally}.` };
    }
    const tracked = s.trackedContract ? this.contractOf(s.trackedContract) : null;
    if (tracked && this.contractOpen(tracked)) {
      const st = this.contractState(tracked.id);
      return {
        land: REGIONS[tracked.region].name,
        text: st.done
          ? `Contract ready to claim: ${tracked.label}. Open Journeys (${keyLabel(this.boundKey("journal"))}).`
          : `Contract: ${tracked.label} · ${Math.min(st.count, tracked.goal.count)} / ${tracked.goal.count}.`,
      };
    }
    const untried = OUTER_REGIONS.find((id) => this.state.regions?.[id] && (this.state.trials?.[id] || 1) === 1);
    if (untried) {
      return {
        land: REGIONS[untried].name,
        text: "Set this land to Trial or Nightmare in the pause menu. Harder foes, better drops.",
      };
    }
    return { land: "The wide world", text: "Every road is walked. Gather, forge, and set a land to Nightmare for its best drops." };
  }

  // Where the next unfinished thing is: a point, a name and the land it sits
  // in. The compass in the HUD and the map both read it, so a quest always has
  // a direction and a place on the paper.
  questMark() {
    const s = this.state;
    if (!s) return null;
    const forest = "forest";
    if (!s.metMaren) {
      return { x: PLACES.maren.x, z: PLACES.maren.z, label: "Elder Maren", where: "Beside the shrine", land: forest };
    }
    const left = [];
    (s.blooms || []).forEach((done, i) => { if (!done && PLACES.blooms[i]) left.push(i); });
    if (left.length) {
      let best = left[0], bestD = Infinity;
      for (const i of left) {
        const b = PLACES.blooms[i];
        const d = Math.hypot(b.x - this.player.pos.x, b.z - this.player.pos.z);
        if (d < bestD) { bestD = d; best = i; }
      }
      const b = PLACES.blooms[best];
      return { x: b.x, z: b.z, label: `Corruption bloom ${best + 1}`, where: b.name || "Whispering Forest", land: forest };
    }
    if (!s.gateOpen) return { x: PLACES.gate.x, z: PLACES.gate.z, label: "The sanctum gate", where: "North of the glade", land: forest };
    if (!s.bossDefeated) return { x: PLACES.arena.x, z: PLACES.arena.z, label: "The Guardian's arena", where: "Inside the sanctum", land: forest };
    if (!s.restored) return { x: PLACES.terragorn.x, z: PLACES.terragorn.z, label: "Terragorn's heart", where: "Inside the sanctum", land: forest };

    const px = this.player.pos.x, pz = this.player.pos.z;
    const nearest = (list) => list.reduce((best, p) => {
      const d = Math.hypot(p.x - px, p.z - pz);
      return !best || d < best.d ? { p, d } : best;
    }, null);
    const wardMark = (id, label) => {
      const def = REGIONS[id];
      const w = def.ward || def.center;
      return { x: w.x, z: w.z, label, where: `${def.name} · level ${def.reqLevel}`, land: id };
    };

    const nodes = this.world && this.world.nodes ? this.world.nodes : [];
    const foes = this.enemies || [];
    // One open journey's next step, wherever it is.
    const stepMark = (j) => {
      if (s.journeys && s.journeys[j.id] && s.journeys[j.id].done) return null;
      const step = this.journeyStep(j.id);
      if (!step) return null;
      const def = REGIONS[j.region];
      const where = `${def.name} · ${j.name}`;
      if (step.goal.type === "bounty" && step.bounty) {
        return { x: step.bounty.x, z: step.bounty.z, label: step.bounty.name, where, land: j.region };
      }
      if (step.goal.type === "gather") {
        const hits = nodes.filter((n) => n.alive && NODE_KINDS[n.kind] && NODE_KINDS[n.kind].item === step.goal.item && n.region === j.region);
        const near = nearest(hits);
        if (near) return { x: near.p.x, z: near.p.z, label: step.label, where, land: j.region };
      }
      if (step.goal.type === "kill") {
        const hits = foes.filter((e) => !e.dead && !e.dying && e.type === step.goal.enemy && e.region === j.region)
          .map((e) => ({ x: e.char.group.position.x, z: e.char.group.position.z }));
        const near = nearest(hits);
        if (near) return { x: near.p.x, z: near.p.z, label: step.label, where, land: j.region };
      }
      return { x: def.center.x, z: def.center.z, label: step.label, where, land: j.region };
    };
    // The journey of the land under your feet first, then a tracked contract,
    // then the nearest open journey, and only then the next land still sealed.
    const tracked = s.trackedContract ? this.contractOf(s.trackedContract) : null;
    const contractMark = () => {
      if (!tracked || !this.contractOpen(tracked)) return null;
      const tc = this.contractState(tracked.id);
      if (tc.done) return null;
      const def = REGIONS[tracked.region];
      const where = `${def.name} · Contract`;
      if (tracked.goal.type === "gather") {
        const hits = nodes.filter((n) => n.alive && NODE_KINDS[n.kind] && NODE_KINDS[n.kind].item === tracked.goal.item && n.region === tracked.region);
        const near = nearest(hits);
        if (near) return { x: near.p.x, z: near.p.z, label: tracked.label, where, land: tracked.region };
      } else {
        const hits = foes.filter((e) => !e.dead && !e.dying && e.type === tracked.goal.enemy && e.region === tracked.region)
          .map((e) => ({ x: e.char.group.position.x, z: e.char.group.position.z }));
        const near = nearest(hits);
        if (near) return { x: near.p.x, z: near.p.z, label: tracked.label, where, land: tracked.region };
      }
      return { x: def.center.x, z: def.center.z, label: tracked.label, where, land: tracked.region };
    };
    const here = JOURNEYS.find((j) => j.id === this.region);
    if (here && s.regions && s.regions[here.id]) {
      const m = stepMark(here);
      if (m) return m;
    }
    const cm = contractMark();
    if (cm) return cm;
    for (const j of JOURNEYS) {
      if (!s.regions || !s.regions[j.id]) continue;
      const m = stepMark(j);
      if (m) return m;
    }
    const sealed = JOURNEYS.find((j) => !s.regions || !s.regions[j.id]);
    if (sealed) return wardMark(sealed.region, `Unseal ${REGIONS[sealed.region].name}`);
    return null;
  }

  // The compass arrow turns with the view, and the words give the true bearing.
  updateWaypoint() {
    const mark = this.questMark();
    if (!mark) { this.ui.setWaypoint(null); return; }
    const p = this.player.pos;
    const dx = mark.x - p.x, dz = mark.z - p.z;
    const dist = Math.hypot(dx, dz);
    const tx = dist > 0.001 ? dx / dist : 0, tz = dist > 0.001 ? dz / dist : -1;
    const fwdX = -Math.sin(this.cam.yaw), fwdZ = -Math.cos(this.cam.yaw);
    const dot = fwdX * tx + fwdZ * tz;
    const cross = fwdZ * tx - fwdX * tz;
    const rot = -Math.atan2(cross, dot) * (180 / Math.PI);
    const bearing = (Math.atan2(dx, -dz) * (180 / Math.PI) + 360) % 360;
    const words = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
    this.ui.setWaypoint({ rot, dist, word: words[Math.round(bearing / 45) % 8], label: mark.label });
  }

  setupRenderer() {
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: "high-performance" });
    // 1.35 is the cap, not 1.85: the forest, the bloom and the shadows are
    // fill-rate heavy, and the smaller buffer is the cheapest big saving.
    this.pixelCap = 1.35;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.pixelCap));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = true;
    // Three r187 dropped the soft variant, so PCF with a larger map and a
    // normal bias gives the clean edge instead.
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 1000);
    this.camera.position.set(0, 3, 20);
    this.camera.lookAt(0, 1.2, 0);
    this.composer = new EffectComposer(this.renderer);
    if ("samples" in this.composer.renderTarget1) {
      this.composer.renderTarget1.samples = 2;
      this.composer.renderTarget2.samples = 2;
    }
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.42, 0.6, 0.95);
    this.composer.addPass(this.bloom);
    // A light film grade: a soft edge darkening, a touch more colour and a
    // little grain, so the picture reads as a filmed scene, not a flat render.
    this.grade = new ShaderPass({
      uniforms: {
        tDiffuse: { value: null },
        time: { value: 0 },
        vig: { value: 0.9 },
        grain: { value: 0.016 },
        contrast: { value: 1.07 },
        saturation: { value: 1.14 },
      },
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform float time, vig, grain, contrast, saturation;
        varying vec2 vUv;
        void main() {
          vec4 c = texture2D(tDiffuse, vUv);
          float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
          c.rgb = mix(vec3(l), c.rgb, saturation);
          c.rgb = (c.rgb - 0.5) * contrast + 0.5;
          // Split tone: a little warmth in the light, a little cool in the shade.
          vec3 warm = c.rgb * vec3(1.06, 1.01, 0.93);
          vec3 cool = c.rgb * vec3(0.94, 0.99, 1.08);
          c.rgb = mix(cool, warm, smoothstep(0.12, 0.82, l));
          vec2 d = vUv - 0.5;
          float v = smoothstep(0.86, 0.22, length(d) * vig);
          c.rgb *= mix(0.8, 1.0, v);
          float n = fract(sin(dot(vUv * vec2(1024.0, 768.0) + time, vec2(12.9898, 78.233))) * 43758.5453);
          c.rgb += (n - 0.5) * grain;
          gl_FragColor = c;
        }`,
    });
    this.composer.addPass(this.grade);
    this.composer.addPass(new OutputPass());
    this.applyGraphics();
  }

  setupScene() {
    this.scene.fog = new THREE.FogExp2(0xcfe0d6, 0.0043);
    this.scene.background = new THREE.Color(0xcfe0d6);

    this.hemi = new THREE.HemisphereLight(0xdfefff, 0x6a7a5c, 1.02);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xfff0d2, 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.left = -26;
    this.sun.shadow.camera.right = 26;
    this.sun.shadow.camera.top = 26;
    this.sun.shadow.camera.bottom = -26;
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 160;
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.025;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);
    const fill = new THREE.DirectionalLight(0xa9c9ff, 0.42);
    fill.position.set(-30, 22, -18);
    this.scene.add(fill);
    // A cool rim light from behind lifts every body off the background.
    this.rim = new THREE.DirectionalLight(0xc4dcff, 0.8);
    this.rim.position.set(-18, 12, -26);
    this.scene.add(this.rim);
    this.scene.add(this.rim.target);

    this.world = new World(this.scene);
    this.fx = new FX(this.scene);

    this.mage = createMage(this.look);
    this.mage.setElement(ELEMENTS.fire.color);
    this.scene.add(this.mage.group);

    this.elder = createElder();
    this.world.batchModel(this.elder.group);
    this.elder.group.position.set(PLACES.maren.x, heightAt(PLACES.maren.x, PLACES.maren.z), PLACES.maren.z);
    this.scene.add(this.elder.group);

    this.terragorn = createTerragorn();
    this.world.batchModel(this.terragorn.group);
    this.terragorn.group.position.set(PLACES.terragorn.x, heightAt(PLACES.terragorn.x, PLACES.terragorn.z), PLACES.terragorn.z);
    this.scene.add(this.terragorn.group);
    this.terragorn.setMode("dormant");

    // Every body gets a soft patch of shade, so it sits on the ground.
    this.mage.group.add(this.contactShadow(1.15));
    this.elder.group.add(this.contactShadow(1.0));
    this.buildEnvironment();
    this.motes = this.makeMotes();
  }

  // A small sky bake gives every surface a soft reflection and sky light, so
  // cloth, metal and ice stop looking flat.
  buildEnvironment() {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const env = new THREE.Scene();
    const geo = new THREE.SphereGeometry(20, 24, 16);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        top: { value: new THREE.Color(0x7fb2e0) },
        mid: { value: new THREE.Color(0xcfe2da) },
        bottom: { value: new THREE.Color(0x6a7a5c) },
      },
      vertexShader: `varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform vec3 top, mid, bottom;
        varying vec3 vP;
        void main() {
          float h = normalize(vP).y;
          vec3 c = mix(bottom, mid, smoothstep(-0.35, 0.15, h));
          c = mix(c, top, smoothstep(0.1, 0.85, h));
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    env.add(new THREE.Mesh(geo, mat));
    const sun = new THREE.Mesh(new THREE.SphereGeometry(2.4, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff0cc }));
    sun.position.set(6, 9, -12);
    env.add(sun);
    const rt = pmrem.fromScene(env, 0.02);
    this.scene.environment = rt.texture;
    this.scene.environmentIntensity = 0.58;
    geo.dispose();
    mat.dispose();
    sun.geometry.dispose();
    sun.material.dispose();
    pmrem.dispose();
  }

  // A soft round patch of shade under a body. Cheap, and it grounds every
  // character far better than a hard shadow alone.
  contactShadow(scale = 1) {
    if (!this.shadowTex) {
      const c = document.createElement("canvas");
      c.width = c.height = 64;
      const g = c.getContext("2d");
      const grd = g.createRadialGradient(32, 32, 2, 32, 32, 30);
      grd.addColorStop(0, "rgba(0,0,0,0.5)");
      grd.addColorStop(0.55, "rgba(0,0,0,0.2)");
      grd.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = grd;
      g.fillRect(0, 0, 64, 64);
      this.shadowTex = new THREE.CanvasTexture(c);
    }
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.7 * scale, 1.7 * scale),
      new THREE.MeshBasicMaterial({ map: this.shadowTex, transparent: true, depthWrite: false }),
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.035;
    mesh.renderOrder = 1;
    return mesh;
  }

  // Slow motes of pollen in the air around the mage: the wood feels alive.
  makeMotes() {
    const count = 220;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 44;
      pos[i * 3 + 1] = Math.random() * 9 + 0.4;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 44;
    }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.1, map: glowTexture(), transparent: true, opacity: 0.45,
      depthWrite: false, blending: THREE.AdditiveBlending, color: 0xfff0c8,
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    this.scene.add(pts);
    return { pts, geo, pos };
  }

  updateMotes(dt) {
    const m = this.motes;
    if (!m) return;
    const p = this.player.pos;
    m.pts.position.set(p.x, p.y, p.z);
    const arr = m.pos;
    for (let i = 0; i < arr.length; i += 3) {
      arr[i] += Math.sin(this.time * 0.4 + i) * dt * 0.14;
      arr[i + 1] += dt * 0.18;
      arr[i + 2] += Math.cos(this.time * 0.33 + i) * dt * 0.14;
      if (arr[i + 1] > 9.5) arr[i + 1] = 0.4;
    }
    m.geo.attributes.position.needsUpdate = true;
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.applyResolution();
    this.qualitySettle = Math.max(this.qualitySettle || 0, 0.25);
  }

  showTitleScene() {
    this.mode = "title";
    if (document.pointerLockElement) document.exitPointerLock();
    this.resetActorsForTitle();
    this.ui.closeScreens();
    this.ui.savedState = this.uiState();
    this.ui.showTitle(!!this.saved, this.saved?.look?.name, this.savedPlaceName());
    this.ui.showHUD(false);
    this.ui.showReticle(false);
    this.ui.setLockOn(null);
    this.ui.boss(false);
    this.ui.setPrompt(null);
    this.ui.letterbox(false);
    this.camera.position.set(4.4, 3.2, 12.5);
    this.camera.lookAt(-1.2, 1.4, 3.8);
  }

  resetActorsForTitle() {
    this.clearEnemies();
    this.clearProjectiles();
    this.clearWolf();
    this.ui.setCompanion(null);
    this.player.pos.set(0, heightAt(0, 4), 4);
    this.player.hp = this.state.maxHp;
    this.player.mana = this.state.maxMana;
    this.player.manaDelay = 0;
    this.mage.applyLook(this.look);
    this.mage.group.position.copy(this.player.pos);
    this.mage.group.rotation.y = Math.PI;
    this.mage.anim.speed = 0;
    this.elder.group.position.set(PLACES.maren.x, heightAt(PLACES.maren.x, PLACES.maren.z), PLACES.maren.z);
    this.terragorn.group.position.set(PLACES.terragorn.x, heightAt(PLACES.terragorn.x, PLACES.terragorn.z), PLACES.terragorn.z);
    this.terragorn.setMode("dormant");
    this.world.setArenaBarrier(false);
  }

  /* ---------------- interface wiring ---------------- */
  bindUI() {
    this.ui.on("newGame", () => this.requestNewGame());
    this.ui.on("confirmNewGame", () => this.newGame());
    this.ui.on("backToTitle", () => this.showTitleScene());
    this.ui.on("continueGame", () => this.continueGame());
    this.ui.on("beginGame", () => this.beginGame());
    this.ui.on("lookChange", (look) => {
      this.look = { ...look };
      this.mage.applyLook(look);
      this.ui.savedState = this.uiState();
    });
    this.ui.on("codex", () => this.openCodex());
    this.ui.on("map", () => this.openMap());
    this.ui.on("travel", ({ region, spot }) => this.travelTo(region, spot));
    this.ui.on("titleCodex", () => this.openCodex());
    this.ui.on("pause", () => { if (this.mode === "play") this.pause(); });
    this.ui.on("resume", () => this.resume());
    this.ui.on("screenClose", () => this.closeOverlay());
    this.ui.on("saveGame", () => {
      const ok = this.save(true);
      if (this.ui.currentScreen === "pause") this.ui.markSaved(ok ? "Saved" : "Save failed", !ok);
      else if (ok) this.ui.toast("Journey saved.");
    });
    this.ui.on("difficulty", ({ id }) => {
      if (this.mode === "customize") this.difficultyDraft = id;
      else this.setDifficulty(id);
    });
    this.ui.on("comfort", ({ key, value }) => this.setComfort(key, key === "look" ? value : value === "1"));
    this.ui.on("rebind", ({ action, code }) => this.setKey(action, code));
    this.ui.on("resetKeys", () => this.resetKeys());
    this.ui.on("bless", ({ kind }) => this.bless(kind));
    this.ui.on("toggleMute", () => this.toggleMute());
    this.ui.on("audioVolume", ({ kind, value }) => this.setAudioVolume(kind, value));
    this.ui.on("audioCommit", () => { this.save(); this.audio.ui(); });
    this.ui.on("quitToTitle", () => this.quitToTitle());
    this.ui.on("loadoutChange", (loadout) => this.setLoadout(loadout));
    this.ui.on("journeys", () => this.openJournal());
    this.ui.on("sigilChange", ({ slot, sigil }) => this.setSigil(Number(slot), sigil));
    this.ui.on("trainSpell", ({ element }) => this.trainSpell(element));
    this.ui.on("bag", () => this.openBag());
    this.ui.on("useItem", ({ item }) => this.useItem(item));
    this.ui.on("quick", ({ slot }) => this.useQuickSlot(Number(slot) - 3));
    this.ui.on("assignQuick", ({ slot, item }) => this.assignQuick(Number(slot), item || null));
    this.ui.on("swapQuick", ({ from, to }) => this.swapQuick(Number(from), Number(to)));
    this.ui.on("equipItem", ({ item }) => this.equipItem(item));
    this.ui.on("unequipItem", ({ slot }) => this.unequipItem(slot));
    this.ui.on("enhanceItem", ({ item }) => this.enhanceItem(item));
    this.ui.on("dropItem", ({ item }) => this.dropItem(item));
    this.ui.on("buyItem", ({ item }) => this.buyItem(item));
    this.ui.on("sellItem", ({ item }) => this.sellItem(item));
    this.ui.on("buyBagSlots", () => this.buyBagSlots());
    this.ui.on("restoreContinue", () => this.afterRestoreContinue());
    this.ui.on("keepExploring", () => this.keepExploring());
    this.ui.on("revive", () => this.revive());
    this.ui.on("dialogueDone", ({ id }) => this.afterDialogue(id));
    this.ui.on("trial", ({ region, level }) => this.setTrial(region, level));
    this.ui.on("craft", ({ id }) => this.craftRecipe(id));
    this.ui.on("craftOpen", () => this.openCraft());
    this.ui.on("claimContract", ({ id }) => this.claimContract(id));
    this.ui.on("trackContract", ({ id }) => this.trackContract(id));
  }

  // Starting over replaces the saved journey, so ask first when one exists.
  requestNewGame() {
    if (this.saved && this.mode === "title") {
      this.ui.showNewGameConfirm(this.saved.look?.name || "Aster", this.savedPlaceName());
      return;
    }
    this.newGame();
  }

  newGame() {
    this.look = defaultLook();
    this.difficultyDraft = "balanced";
    this.ui.difficulty = this.difficultyDraft;
    this.mage.applyLook(this.look);
    this.mage.setElement(ELEMENTS.fire.color);
    this.state = freshState(this.look);
    this.mode = "customize";
    this.ui.showCustomize(this.look);
    this.ui.showHUD(false);
    this.ui.showReticle(false);
  }

  continueGame() {
    if (!this.saved) { this.newGame(); return; }
    this.state = { ...this.saved, look: { ...this.saved.look } };
    this.look = { ...this.state.look };
    this.mage.applyLook(this.look);
    this.startJourney(false);
  }

  beginGame() {
    if (this.mode !== "customize") return;
    const draft = this.ui.lookDraft || this.look;
    const safeName = (draft.name || "").replace(/[<>&"']/g, "").trim().slice(0, 16);
    const look = { ...draft, name: safeName || "Aster" };
    this.look = look;
    this.state = freshState(look);
    this.state.difficulty = this.difficultyDraft || "balanced";
    this.mage.applyLook(look);
    this.startJourney(true);
  }

  startJourney(isNew) {
    const recovered = this.recoveredFromBackup;
    this.recoveredFromBackup = false;
    this.ui.hideTitle();
    this.ui.closeScreens();
    this.mode = "play";
    this.resetForPlay();
    this.applyWorldState();
    this.spawnEnemies();
    this.spawnBounties();
    this.ensureTrackedContract(this.region);
    this.syncRegion();
    this.syncRanks();
    this.updateCamera(1 / 60);
    this.ui.applyKeys(this.keyMap());
    this.ui.showHUD(true);
    this.ui.showReticle(true);
    this.ui.letterbox(false);
    this.ui.setCompanion(this.state.wolf ? "Spirit Wolf" : null, "#7fe2ee");
    this.ui.setLoadout(this.state.loadout[0], this.state.loadout[1], fusionFor(this.state.loadout[0], this.state.loadout[1]));
    this.applyGraphics();
    this.updateQuest();
    this.updateVitals(true);
    this.audio.setMuted(!!this.state.muted);
    this.audio.setMusicVolume(this.state.music ?? 0.55);
    this.audio.setSfxVolume(this.state.sfx ?? 1);
    this.audio.ambience("forest");
    this.save();
    if (isNew) {
      this.beginDialogue(STORY.intro.map((text) => ({ speaker: "The Whispering Forest", role: "The old wood", text })), "intro");
    } else {
      this.ui.toast(this.resumed
        ? `Welcome back, <b>${this.look.name}</b>. You stand where you left off.`
        : `Welcome back, <b>${this.look.name}</b>. The forest kept your place.`, "arcane");
      if (recovered) this.ui.toast("The main save could not be read. <b>Your backup copy was restored.</b>", "warn");
      this.requestLock();
    }
  }

  resetForPlay() {
    const s = this.state;
    this.player.maxHp = s.maxHp;
    this.player.maxMana = s.maxMana;
    this.player.hp = clamp(s.hp || s.maxHp, 1, s.maxHp);
    this.player.mana = clamp(s.mana ?? s.maxMana, 0, s.maxMana);
    this.player.stamina = 100;
    this.player.castCd = 0;
    this.player.fusionCd = 0;
    this.player.manaDelay = 0;
    this.player.invuln = 1;
    this.player.burn = 0;
    this.player.burnTick = 0;
    this.wadeSeen = false;
    this.hover = null;
    this.hoverNode = null;
    this.hoverTarget = null;
    this.click = null;
    this.lockBlockedAt = 0;
    this.lockRetries = 0;
    if (this.lockRetryT) { clearTimeout(this.lockRetryT); this.lockRetryT = null; }
    this.ventHint = false;
    this.bogHint = false;
    this.ashHint = false;
    this.wading = false;
    this.world.resetRegionHazards();
    this.player.dodgeT = 0;
    this.player.shield = 0;
    this.player.shieldT = 0;
    this.player.emberBuff = 0;
    this.applyGear();
    this.applySigils();
    this.player.riposte = 0;
    this.ui.setRiposte(false);
    const spot = this.resumeSpot();
    this.resumed = spot.kept;
    this.player.pos.set(spot.x, heightAt(spot.x, spot.z), spot.z);
    this.player.vel.set(0, 0, 0);
    this.player.rot = Math.PI;
    this.player.hp = this.player.maxHp;
    this.mage.applyLook(this.look);
    this.mage.setElement(ELEMENTS[s.loadout[0]]?.color || ELEMENTS.fire.color);
    this.mage.group.position.copy(this.player.pos);
    this.mage.group.rotation.y = Math.PI;
    this.mage.anim.speed = 0;
    this.cam.yaw = 0;
    this.cam.pitch = 0.17;
    this.cam.dist = 7.2;
    this.cam.init = false;
    this.lockTarget = null;
    this.bossMaxHp = Math.round(ENEMIES.terragorn.hp * this.difficultyDef().hp);
    this.bossHp = this.bossMaxHp;
    this.bossPhase = 1;
    this.bossActive = false;
    this.bossAwakened = !!s.bossDefeated;
    this.bossAttackCd = 2.5;
    this.timers = [];
    this.channel = null;
    this.zones = [];
    this.orbits = [];
    this.clearProjectiles();
    this.syncDroppedMeshes();
    this.ui.boss(false);
    this.ui.setPrompt(null);
    this.ui.showReticle(true);
    this.terragorn.group.position.set(PLACES.terragorn.x, heightAt(PLACES.terragorn.x, PLACES.terragorn.z), PLACES.terragorn.z);
    if (!s.bossDefeated) this.terragorn.setMode("dormant");
  }

  // The land the save waits in, named on the title screen.
  savedPlaceName() {
    const p = this.saved?.pos;
    if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.z)) return "the shrine glade";
    const def = REGIONS[regionAt(p.x, p.z)];
    return def ? def.name : "the shrine glade";
  }

  // Where Continue puts you: the place you last stood, if it is safe to stand
  // there again. A new journey, a region you have not opened or the Guardian's
  // arena falls back to the shrine road.
  resumeSpot() {
    const p = this.state.pos;
    if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.z)) return { ...PLACES.start, kept: false };
    const id = regionAt(p.x, p.z);
    if (id !== "forest" && !(this.state.regions && this.state.regions[id])) return { ...PLACES.start, kept: false };
    // A point off the map is not a place to stand.
    const inLand = (r) => !!r && Math.hypot(p.x - r.center.x, p.z - r.center.z) <= r.radius + 12;
    if (!inLand(REGIONS.forest) && !OUTER_REGIONS.some((rid) => inLand(REGIONS[rid]))) {
      return { ...PLACES.start, kept: false };
    }
    if (!this.state.bossDefeated && dist2(p.x, p.z, PLACES.arena.x, PLACES.arena.z) < 22) return { ...PLACES.start, kept: false };
    return { x: p.x, z: p.z, kept: true };
  }

  applyWorldState() {
    const s = this.state;
    s.blooms.forEach((done, i) => {
      if (!done) return;
      const b = this.world.blooms[i];
      if (!b) return;
      b.cleansed = true;
      b.cleanseT = 1.6;
      b.corrupt.visible = false;
      b.healed.visible = true;
      b.glow.material.opacity = 0.16;
      b.glow.scale.setScalar(5);
    });
    if (s.brambles) {
      this.world.bramblesBurned = true;
      this.world.brambleGroup.visible = false;
    }
    if (s.gateOpen) {
      this.world.gateOpen = true;
      this.world.gateBarrier.visible = false;
      this.world.gateRuneMat.emissive.setHex(0x6fd8b0);
    }
    if (s.vaultOpen) {
      this.world.vaultOpen = true;
      this.world.vaultDoor.position.y = -2.1;
      this.world.vaultDoor.rotation.x = 0.25;
      this.world.relicSeed.visible = !s.relic;
      this.world.relicGlow.visible = !s.relic;
    }
    if (s.wolf) this.spawnWolf(true);
    if (s.regions) {
      for (const id of OUTER_REGIONS) {
        if (s.regions[id]) this.world.openRegion(id);
      }
    }
    if (s.restored) {
      this.terragorn.restore();
      this.world.setArenaBarrier(false);
      this.bossAwakened = true;
    } else if (s.bossDefeated) {
      this.terragorn.setMode("kneel");
      this.world.setArenaBarrier(false);
      this.bossAwakened = true;
    }
  }

  /* ---------------- input ---------------- */
  bindInput() {
    window.addEventListener("keydown", (e) => this.onKeyDown(e));
    window.addEventListener("keyup", (e) => {
      this.keys.delete(e.code);
      if (this.actionForCode(e.code) === "sprint") this.player.sprinting = false;
    });
    window.addEventListener("blur", () => {
      this.keys.clear();
      this.mouseBtn.left = this.mouseBtn.right = false;
      this.drag.active = false;
      this.click = null;
      // Leaving the window is a real pause; losing the mouse alone is not.
      if (this.mode === "play") this.pause();
    });
    document.addEventListener("pointerlockchange", () => {
      const was = this.pointerLocked;
      this.pointerLocked = document.pointerLockElement === this.canvas;
      this.mouseBtn.left = this.mouseBtn.right = false;
      this.drag.active = false;
      if (this.pointerLocked) {
        this.lockFailed = null;
        this.lockRetries = 0;
        this.lockHintShown = false;
        this.mouse.overUi = false;
        return;
      }
      this.keys.clear();
      this.click = null;
      this.mouse.overUi = true;
      if (!was || this.mode !== "play") return;
      // Chrome can swallow the Esc key press while the mouse is captured, so a
      // release that is not part of a mouse press is the player pausing. A
      // release during a mouse press only drops the capture: the game goes on
      // with drag-look, and Esc, P or the pause button still pause.
      const fromMouse = performance.now() - this.lastMouseDownAt < 250;
      if (fromMouse) this.onLockLost();
      else if (!document.hidden) this.pause();
    });
    document.addEventListener("pointerlockerror", (e) => {
      if (this.lockFailed) this.lockFailed(e);
    });
    // Mouse: LMB looks with the camera alone, RMB turns the mage with the view,
    // and holding both walks the way the view is pointed. Spells live on 1 / 2.
    // A quick click with LMB or RMB on a foe locks it; on anything else LMB
    // uses it. Tab walks the targets in view.
    document.addEventListener("mousemove", (e) => {
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
      if (!this.pointerLocked) this.mouse.overUi = e.target !== this.canvas;
      if (this.click) this.click.moved += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0);
      if (this.mode !== "play") return;
      if (this.pointerLocked) {
        this.aimMouse(e.movementX, e.movementY);
        return;
      }
      const d = this.drag;
      if (!d.active) return;
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      d.x = e.clientX;
      d.y = e.clientY;
      this.aimMouse(dx, dy);
    });
    this.canvas.addEventListener("mousedown", (e) => {
      if (this.mode !== "play") return;
      this.lastMouseDownAt = performance.now();
      if (e.button === 1) {
        e.preventDefault();
        this.middleTarget();
        if (!this.pointerLocked) this.requestLock();
        return;
      }
      if (e.button !== 0 && e.button !== 2) return;
      e.preventDefault();
      const other = e.button === 0 ? this.mouseBtn.right : this.mouseBtn.left;
      if (e.button === 0) this.mouseBtn.left = true;
      else this.mouseBtn.right = true;
      if (other) {
        // Both buttons together is the walk control, never a click on a foe.
        if (this.click) this.click.chord = true;
      } else if (!this.click) {
        this.click = {
          button: e.button, moved: 0, t: performance.now(), chord: false,
          locked: this.pointerLocked, x: e.clientX, y: e.clientY,
        };
      }
      if (!this.pointerLocked) {
        this.drag = { active: true, x: e.clientX, y: e.clientY };
        this.requestLock();
      }
    });
    window.addEventListener("mouseup", (e) => {
      if (e.button === 0) this.mouseBtn.left = false;
      else if (e.button === 2) this.mouseBtn.right = false;
      if (!this.mouseBtn.left && !this.mouseBtn.right) this.drag.active = false;
      const c = this.click;
      if (!c || c.button !== e.button) return;
      this.click = null;
      // A short press that did not drag is a click: lock the foe under the
      // pointer, or use the thing under the cursor with LMB when no foe is there.
      if (!c.chord && c.moved < 10 && performance.now() - c.t < 450 && this.mode === "play") {
        this.onWorldClick(c);
      }
    });
    this.canvas.addEventListener("mouseleave", () => {
      if (!this.pointerLocked) this.mouse.overUi = true;
    });
    this.canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    this.canvas.addEventListener("wheel", (e) => {
      if (this.mode !== "play") return;
      e.preventDefault();
      this.cam.dist = clamp(this.cam.dist + Math.sign(e.deltaY) * 0.55, 3.4, 10.5);
    }, { passive: false });
  }

  requestLock() {
    if (this.mode !== "play") return;
    if (document.pointerLockElement === this.canvas) return;
    // Ask for a plain lock, never { unadjustedMovement: true } first: browsers
    // that refuse the raw-input option reject its promise and use up the
    // click's user gesture doing it, so the plain retry behind it is refused
    // too and the pointer never locks. A plain lock is what actually works.
    let reported = false;
    this.lockFailed = (err) => {
      if (reported) return;
      reported = true;
      this.onLockError(err);
    };
    try {
      const q = this.canvas.requestPointerLock();
      if (q && q.catch) q.catch((err) => { if (this.lockFailed) this.lockFailed(err); });
    } catch (err) { this.lockFailed(err); }
  }

  onLockError(err) {
    this.pointerLocked = false;
    if (this.mode !== "play") return;
    // Chrome refuses mouse capture for 1.25 s after the player pressed Esc.
    // Ask again when that wait is over, so Resume gets the mouse back on its own.
    if (err && err.name === "SecurityError" && this.lockRetries < 3) {
      this.lockRetries++;
      if (!this.lockRetryT) {
        this.lockRetryT = setTimeout(() => {
          this.lockRetryT = null;
          if (this.mode === "play" && !this.pointerLocked) this.requestLock();
        }, 1350);
      }
      return;
    }
    if (this.lockHintShown) return;
    this.lockHintShown = true;
    this.ui.toast("Mouse capture is off. Click the game to capture it again, or drag with <b>LMB</b> / <b>RMB</b>.", "arcane");
  }

  onLockLost() {
    // The mouse capture dropped with a click, not with Esc. Say how to get it back.
    this.ui.toast("Mouse released. Click the game to capture it again, or press <b>Esc</b> to pause.", "arcane");
  }

  // Turn the view from the mouse and hold off lock-on for a moment, so a
  // deliberate mouse turn is never pulled back to the target.
  turnView(dYaw, dPitch) {
    if (!dYaw && !dPitch) return;
    this.cam.yaw += dYaw;
    this.cam.pitch = clamp(this.cam.pitch + dPitch, -0.24, 0.92);
    this.lookHold = 0.9;
  }

  // LMB looks; RMB turns the body to wherever the view is pointing.
  aimMouse(dx, dy) {
    const look = this.comfort().look;
    this.turnView(-dx * 0.0026 * look, dy * 0.0019 * look);
    if (this.mouseBtn.right) this.faceView();
  }

  faceView() {
    const p = this.player;
    p.rot = Math.atan2(-Math.sin(this.cam.yaw), -Math.cos(this.cam.yaw));
    this.mage.group.rotation.y = p.rot;
  }

  // Turn the body toward the mouse-aimed direction before a spell leaves the staff.
  faceAim() {
    const lock = this.getLockTarget();
    const dir = lock
      ? lock.pos.clone().sub(this.player.pos)
      : V(-Math.sin(this.cam.yaw), 0, -Math.cos(this.cam.yaw));
    dir.y = 0;
    if (dir.lengthSq() < 0.0001) return;
    this.player.rot = Math.atan2(dir.x, dir.z);
    this.mage.group.rotation.y = this.player.rot;
    this.mage.group.updateMatrixWorld(true);
  }

  onKeyDown(e) {
    if (this.ui.dialogueOpen) {
      // One press, one sentence. A held key repeats many times a second and
      // would otherwise race through the whole conversation.
      if (e.repeat) {
        e.preventDefault();
        return;
      }
      if (["Space", "Enter", "KeyE", "Escape"].includes(e.code)) {
        e.preventDefault();
        this.ui.advanceDialogue();
      }
      return;
    }
    if (this.ui.currentScreen) {
      const screen = this.ui.currentScreen;
      const pauseKey = this.boundKey("pause");
      if (e.repeat && (e.code === "Escape" || e.code === pauseKey)) return;
      if (e.code === "Escape") {
        if (screen === "pause") { this.resume(); return; }
        if (screen === "confirm-new") { this.showTitleScene(); return; }
        if (["codex", "map", "journal", "bag", "shop", "craft"].includes(screen)) { this.closeOverlay(); return; }
        return;
      }
      if (pauseKey && e.code === pauseKey && !e.repeat && screen === "pause") { this.resume(); return; }
      // Tab, Space and Enter belong to the open menu, not to the game.
      return;
    }
    if (this.mode !== "play") return;
    // Esc always pauses and is never rebound, so a menu is never out of reach.
    if (e.code === "Escape") { this.pause(); return; }
    const action = this.actionForCode(e.code);
    if (!action) return;
    // These keys are held down to move or run.
    const held = action === "forward" || action === "left" || action === "back" || action === "right" || action === "sprint";
    if (held) this.keys.add(e.code);
    e.preventDefault();
    // A held key must not fire, dodge or eat a bandage again and again: each
    // shot needs its own press, and the spell cooldown paces the rest.
    if (e.repeat && !held) return;
    switch (action) {
      case "dodge":
        this.dodge();
        break;
      case "recentre":
        // Put the view back behind the mage in one press.
        this.cam.yaw = this.player.rot + Math.PI;
        this.lookHold = Math.max(this.lookHold, 0.5);
        break;
      case "toggleSprint":
        // Sprint on a toggle, for hands that cannot hold a key the whole way.
        this.autoSprint = !this.autoSprint;
        this.audio.ui();
        this.ui.toast(this.autoSprint
          ? `Sprint stays on. Press <b>${keyLabel(this.boundKey("toggleSprint"))}</b> to walk again.`
          : `Sprint is back on the <b>${keyLabel(this.boundKey("sprint"))}</b> key.`);
        break;
      case "cast1":
        this.castSlot(0);
        break;
      case "cast2":
        this.castSlot(1);
        break;
      case "quick1":
        this.useQuickSlot(0);
        break;
      case "quick2":
        this.useQuickSlot(1);
        break;
      case "quick3":
        this.useQuickSlot(2);
        break;
      case "interact":
        this.interact();
        break;
      case "fusion":
        this.castFusion();
        break;
      case "lock":
        this.toggleLock();
        break;
      case "codex":
        this.openCodex();
        break;
      case "map":
        this.openMap();
        break;
      case "journal":
        this.openJournal();
        break;
      case "bag":
        this.openBag();
        break;
      case "heal":
        this.quickHeal();
        break;
      case "pause":
        // pause() ignores a second call once the mode is already paused.
        this.pause();
        break;
      default:
        break;
    }
  }

  /* ---------------- screens ---------------- */
  // Rebuild the pause menu after a change made while it is open.
  refreshPause() {
    if (this.mode !== "paused" || this.ui.currentScreen !== "pause") return;
    this.ui.openPause(this.uiState());
  }

  pause() {
    if (this.mode !== "play") return;
    if (this.lockRetryT) { clearTimeout(this.lockRetryT); this.lockRetryT = null; }
    this.mode = "paused";
    this.hoverTarget = null;
    this.bufferedCast = null;
    this.ui.setPrompt(null);
    this.ui.showReticle(false);
    this.ui.setLockOn(null);
    if (document.pointerLockElement) document.exitPointerLock();
    this.ui.pauseTab = "main";
    this.ui.openPause(this.uiState(), true);
    this.save();
    this.audio.ui();
  }

  resume() {
    if (this.mode === "title" || this.mode === "customize") return;
    this.ui.closeScreens();
    this.mode = "play";
    this.ui.showHUD(true);
    this.ui.showReticle(true);
    this.ui.letterbox(false);
    this.updateQuest();
    this.ui.setPrompt(null);
    this.lastPrompt = "";
    this.requestLock();
  }

  openCodex() {
    this.overlayReturn = this.mode === "title" ? "title" : this.ui.currentScreen === "pause" ? "pause" : "play";
    this.mode = "paused";
    this.ui.setPrompt(null);
    this.ui.showReticle(false);
    if (document.pointerLockElement) document.exitPointerLock();
    this.ui.openCodex(this.uiState());
  }

  openMap() {
    this.overlayReturn = this.mode === "title" ? "title" : this.ui.currentScreen === "pause" ? "pause" : "play";
    this.mode = "paused";
    this.ui.setPrompt(null);
    this.ui.showReticle(false);
    if (document.pointerLockElement) document.exitPointerLock();
    this.ui.openMap(this.uiState());
  }

  // The map carries you to a region you have already opened. You land by its
  // ward, or beside its trader's counter with a moment of grace.
  travelTo(id, spot) {
    const def = REGIONS[id];
    if (!def) return;
    if (this.mode === "title" || this.mode === "customize" || this.overlayReturn === "title") return;
    if (id !== "forest" && !(this.state.regions && this.state.regions[id])) return;
    if (this.bossActive && !this.state.bossDefeated) {
      this.ui.toast("The Guardian's dream holds you here.", "warn");
      this.audio.deny();
      return;
    }
    const shop = SHOPS.find((s) => s.region === id);
    let x;
    let z;
    let label;
    if (spot === "trader" && shop) {
      const dx = def.center.x - shop.x;
      const dz = def.center.z - shop.z;
      const len = Math.hypot(dx, dz) || 1;
      x = shop.x + (dx / len) * 2.6;
      z = shop.z + (dz / len) * 2.6;
      label = shop.name;
    } else {
      const ward = def.ward || { x: 0, z: 2 };
      const dx = def.center.x - ward.x;
      const dz = def.center.z - ward.z;
      const len = Math.hypot(dx, dz) || 1;
      const ux = dx / len;
      const uz = dz / len;
      // A gate sits on the edge of its land, and the shore and hollow gates
      // stand just outside it. Walk the line toward the middle until the
      // region owns the ground, so the area name and palette arrive with you.
      let step = def.ward ? 6 : 0;
      if (def.ward) {
        x = ward.x + ux * step;
        z = ward.z + uz * step;
        for (let s = step; s <= 60; s += 2) {
          if (regionAt(ward.x + ux * s, ward.z + uz * s) === id) {
            x = ward.x + ux * s;
            z = ward.z + uz * s;
            step = s;
            break;
          }
        }
      } else {
        x = ward.x;
        z = ward.z;
      }
      label = !def.ward ? "the shrine glade" : step <= 10 ? "the ward" : "the road inside the ward";
    }
    const p = this.player;
    p.pos.set(x, heightAt(x, z) + 0.06, z);
    p.vel.set(0, 0, 0);
    p.invuln = Math.max(p.invuln, 1.8);
    this.mage.group.position.copy(p.pos);
    // Nothing from the fight you left behind follows you through the map.
    this.lockTarget = null;
    this.ui.setLockOn(null);
    this.clearProjectiles();
    this.enemyProjectiles = [];
    if (this.channel) this.cancelChannel("The cleansing is interrupted.");
    if (this.wolf) this.wolf.group.position.set(x - 1.8, heightAt(x - 1.8, z - 1.8) + 0.04, z - 1.8);
    // Face the middle of the land you just arrived in.
    this.cam.yaw = Math.atan2(-(def.center.x - x), -(def.center.z - z));
    this.cam.pitch = -0.22;
    this.cam.init = false;
    this.syncRegion();
    this.ensureTrackedContract(def.id);
    this.refreshJourneyUi();
    this.updateQuest();
    this.closeOverlay();
    this.ui.toast(`<b>${def.name}</b> · you arrive at ${label}.${def.entry ? `<br><span class="toast-sub">${def.entry}</span>` : ""}`, "arcane");
    this.fx.ring(p.pos.clone().setY(p.pos.y + 0.08), 0x9fe8b0, 2.2, 0.5);
    this.audio.ward();
    this.save();
  }

  closeOverlay() {
    const back = this.overlayReturn;
    this.overlayReturn = null;
    if (back === "title") {
      this.mode = "title";
      this.ui.showScreen("title");
      this.ui.showHUD(false);
      this.ui.showReticle(false);
    } else if (back === "pause") {
      this.mode = "paused";
      this.ui.openPause(this.uiState());
    } else {
      this.resume();
    }
  }

  toggleMute() {
    this.state.muted = !this.state.muted;
    this.audio.setMuted(this.state.muted);
    this.save();
    this.refreshPause();
  }

  setAudioVolume(kind, value) {
    const v = Math.max(0, Math.min(1, Number(value) || 0));
    if (kind === "music") {
      this.state.music = v;
      this.audio.setMusicVolume(v);
    } else {
      this.state.sfx = v;
      this.audio.setSfxVolume(v);
    }
  }

  quitToTitle() {
    this.save();
    window.location.reload();
  }

  uiState() {
    const origin = ORIGINS.find((o) => o.id === this.look.origin) || ORIGINS[0];
    return {
      ...this.state,
      difficulty: this.state.difficulty || "balanced",
      comfort: this.comfort(),
      blessings: { hp: 0, mana: 0, ...(this.state.blessings || {}) },
      lead: this.nextLead(),
      quest: this.questMark(),
      atShrine: this.nearShrine(),
      name: this.look.name,
      origin: origin.name,
      loadout: [...this.state.loadout],
      elements: [...this.state.elements],
      ranks: { ...(this.state.ranks || {}) },
      regions: { ...(this.state.regions || {}) },
      area: (REGIONS[this.region] || REGIONS.forest).name,
      areaId: this.region,
      player: { x: this.player.pos.x, z: this.player.pos.z, rot: this.player.rot },
      trial: this.trialOf(this.region).id,
      trials: { ...(this.state.trials || {}) },
      materials: { ...(this.state.materials || {}) },
      contracts: CONTRACTS.map((c) => ({ ...c, ...this.contractState(c.id) })),
      trackedContract: this.state.trackedContract || null,
      levelInfo: this.xpInfo(),
      spirit: this.spirit(false),
      nextUnlock: this.nextUnlock(),
      contractsReady: CONTRACTS.filter((c) => this.contractOpen(c) && this.contractState(c.id).done).length,
      regionsOpened: OUTER_REGIONS.filter((id) => this.state.regions?.[id]).length,
      journeysDone: JOURNEYS.filter((j) => this.state.journeys?.[j.id]?.done).length,
      muted: this.state.muted,
      music: this.state.music ?? 0.55,
      sfx: this.state.sfx ?? 1,
      keys: this.keyMap(),
      flowers: this.state.blooms,
    };
  }

  /* ---------------- dialogue ---------------- */
  beginDialogue(lines, id) {
    this.mode = "paused";
    this.ui.setPrompt(null);
    this.ui.showReticle(false);
    if (document.pointerLockElement) document.exitPointerLock();
    this.ui.showDialogue({
      speaker: lines[0]?.speaker || "Elder Maren",
      role: lines[0]?.role || "",
      lines,
      id,
    });
  }

  afterDialogue(id) {
    this.mode = "play";
    this.ui.showHUD(true);
    this.ui.showReticle(true);
    this.ui.letterbox(false);
    if (id === "intro") {
      this.ui.toast(`Find <b>Elder Maren</b> beside the shrine. Aim the mouse at a foe and <b>click</b> to lock on, or press <b>${keyLabel(this.boundKey("lock"))}</b>. Hold <b>LMB</b> to look, <b>RMB</b> to turn, and press <b>${keyLabel(this.boundKey("cast1"))}</b> or <b>${keyLabel(this.boundKey("cast2"))}</b> to cast.`, "arcane");
      this.save();
    } else if (id === "maren") {
      this.state.metMaren = true;
      this.save();
      if (this.state.blooms.every(Boolean)) {
        this.setStage(2);
        this.ui.toast("The blooms are already quiet. <b>The sanctum gate has awakened.</b>", "arcane");
      } else {
        this.setStage(1);
        this.ui.toast("New quest: <b>Three Dark Blooms</b>. Press M for the map.", "arcane");
      }
    }
    this.requestLock();
  }

  talkMaren() {
    if (!this.state.metMaren) {
      this.beginDialogue(STORY.marenIntro, "maren");
      return;
    }
    let text;
    if (this.state.stage === 1) {
      const n = this.state.blooms.filter(Boolean).length;
      text = STORY.marenHints[Math.min(2, n)];
    } else if (this.state.stage === 2) text = STORY.marenHints[3];
    else if (this.state.stage === 3) text = STORY.marenHints[4];
    else if (this.state.stage === 4) text = STORY.marenHints[5];
    else if (this.state.stage >= 5) text = STORY.marenAfter[Math.floor(Math.random() * STORY.marenAfter.length)];
    else text = STORY.marenHints[0];
    this.beginDialogue([{ speaker: "Elder Maren", role: "Keeper of the Glade", text }], "marenHint");
  }

  setStage(n) {
    if (n > this.state.stage) this.state.stage = n;
    this.updateQuest();
    this.save();
  }

  updateQuest() {
    const opened = OUTER_REGIONS.filter((id) => this.state.regions?.[id]).length;
    const journeysDone = JOURNEYS.filter((j) => this.state.journeys?.[j.id]?.done).length;
    this.ui.setQuest(this.state.stage, {
      cleansed: this.state.blooms.filter(Boolean).length,
      bossHp: (this.bossHp / this.bossMaxHp) * 100,
      restored: this.state.restored,
      opened,
      journeysDone,
      totalJourneys: JOURNEYS.length,
    });
    this.refreshJourneyUi();
  }

  /* ---------------- journeys ---------------- */
  // Each outer region has a three-step quest line. The last step is a named
  // elite, so a journey ends on a fight you remember rather than a counter.
  journeyOf(id) {
    return JOURNEYS.find((j) => j.id === id) || null;
  }

  journeyState(id) {
    if (!this.state.journeys) this.state.journeys = {};
    return this.state.journeys[id] || (this.state.journeys[id] = { step: 0, count: 0, done: false });
  }

  journeyStep(id) {
    const j = this.journeyOf(id);
    const js = this.journeyState(id);
    return j && js.step < j.steps.length ? j.steps[js.step] : null;
  }

  // The left-hand goal stack: the current land's journey and the tracked
  // contract, each with a bar, a tally and the exact reward it pays.
  refreshJourneyUi() {
    if (!this.ui.setJourney) return;
    const blocks = [];
    const j = this.journeyOf(this.region);
    if (j && this.state.regions?.[j.id]) {
      const js = this.journeyState(j.id);
      const step = this.journeyStep(j.id);
      if (js.done) {
        blocks.push(`<div class="goal-card done"><div class="goal-kicker">Journey complete</div><div class="goal-line">${j.name}</div></div>`);
      } else if (step) {
        const frac = step.goal.type === "bounty" ? 0 : clamp(js.count / step.goal.count, 0, 1);
        const tally = step.goal.type === "bounty" ? "Find and defeat the bounty" : `${Math.min(js.count, step.goal.count)} / ${step.goal.count}`;
        const rw = journeyReward(j, js.step);
        const bits = [`+${rw.xp} XP`, `+${rw.crystals} cr`];
        if (rw.sigil) bits.push(`Sigil: ${SIGILS[rw.sigil].name}`);
        blocks.push(`<div class="goal-card">
          <div class="goal-kicker">Journey · <b>${j.name}</b></div>
          <div class="goal-line">${step.label}</div>
          <div class="goal-bar"><i style="width:${(frac * 100).toFixed(0)}%"></i></div>
          <div class="goal-foot"><span>${tally}</span><span>${bits.join(" · ")}</span></div>
        </div>`);
      }
    }
    const c = this.state.trackedContract ? this.contractOf(this.state.trackedContract) : null;
    if (c && this.contractOpen(c)) {
      const st = this.contractState(c.id);
      const pay = this.contractPay(c);
      const frac = st.done ? 1 : clamp(st.count / c.goal.count, 0, 1);
      const mats = Object.entries(pay.mats).map(([m, n]) => `${n} ${MATERIALS[m].name}`).join(", ");
      const bits = [`+${pay.crystals} cr`, `+${pay.xp} XP`].concat(mats ? [mats] : []);
      blocks.push(`<div class="goal-card contract ${st.done ? "ready" : ""}">
        <div class="goal-kicker">Contract · ${REGIONS[c.region].name}</div>
        <div class="goal-line">${c.label}</div>
        <div class="goal-bar"><i style="width:${(frac * 100).toFixed(0)}%"></i></div>
        <div class="goal-foot"><span>${st.done ? `Ready — claim in Journeys (${keyLabel(this.boundKey("journal"))})` : `${Math.min(st.count, c.goal.count)} / ${c.goal.count}`}</span><span>${bits.join(" · ")}</span></div>
      </div>`);
    }
    this.ui.setJourney(blocks.join(""));
  }

  journeyKill(enemy) {
    if (!enemy) return;
    const id = enemy.region;
    const j = this.journeyOf(id);
    if (!j || !this.state.regions?.[id]) return;
    const js = this.journeyState(id);
    if (js.done) return;
    const step = this.journeyStep(id);
    if (!step) return;
    // The bounty answers its own step; a normal kill must match the quarry.
    if (step.goal.type === "bounty") {
      if (!enemy.elite || enemy.journey !== id) return;
    } else if (step.goal.enemy !== enemy.type) return;
    js.count++;
    this.refreshJourneyUi();
    if (js.count >= step.goal.count) this.advanceJourney(id);
    else this.save();
  }

  // The middle step of a deep-road journey asks for materials, not kills.
  journeyGather(item, n = 1) {
    const id = this.region;
    const j = this.journeyOf(id);
    if (!j || !this.state.regions?.[id]) return;
    const js = this.journeyState(id);
    if (js.done) return;
    const step = this.journeyStep(id);
    if (!step || step.goal.type !== "gather" || step.goal.item !== item) return;
    js.count += n;
    this.refreshJourneyUi();
    if (js.count >= step.goal.count) this.advanceJourney(id);
    else this.save();
  }

  advanceJourney(id) {
    const j = this.journeyOf(id);
    const js = this.journeyState(id);
    const step = this.journeyStep(id);
    if (!j || !step) return;
    const index = js.step;
    js.step++;
    js.count = 0;
    const reward = journeyReward(j, index);
    this.addXp(reward.xp);
    this.state.crystals += reward.crystals;
    this.updateVitals();
    const sigil = reward.sigil;
    if (sigil && !this.state.sigils.includes(sigil)) {
      this.state.sigils.push(sigil);
      this.ui.toast(`<b>Sigil found: ${SIGILS[sigil].name}</b> — ${SIGILS[sigil].note}. Slot it in the pause menu.`, "arcane");
    }
    this.audio.levelUp();
    this.ui.flash("#ffe8a0", 0.18, 520);
    if (js.step >= j.steps.length) {
      js.done = true;
      const bonus = journeyBonus(j);
      this.addXp(bonus.xp);
      this.state.crystals += bonus.crystals;
      this.ui.toast(`<b>Journey complete · ${j.name}</b> The ${REGIONS[j.region].name} knows your name now. Bonus: <b>+${bonus.xp} XP · +${bonus.crystals} crystals</b>.`, "arcane");
      this.updateVitals();
    } else {
      this.ui.toast(`Step taken · <b>${step.label}</b>. Paid <b>+${reward.xp} XP · +${reward.crystals} crystals</b>. Next: ${j.steps[js.step].label}.`, "arcane");
      this.spawnBounty(id);
    }
    this.save();
    this.updateQuest();
  }

  spawnBounties() {
    for (const j of JOURNEYS) {
      if (this.state.regions?.[j.id]) this.spawnBounty(j.id);
    }
    this.spawnKeepers();
  }

  spawnBounty(id) {
    const j = this.journeyOf(id);
    const js = this.journeyState(id);
    if (!j || js.done) return;
    const step = j.steps[js.step];
    if (!step || step.goal.type !== "bounty") return;
    // The deep roads end on their keeper, so no second crown is spawned beside
    // it. If the keeper is resting, wake it, because the road waits on it.
    const keeper = SUBBOSSES.find((b) => b.region === id);
    if (keeper) {
      if (this.state.keeperDown?.[keeper.id]) {
        this.state.keeperDown[keeper.id] = false;
        this.state.keeperTime = { ...(this.state.keeperTime || {}), [keeper.id]: 0 };
      }
      this.spawnKeepers();
      return;
    }
    const alive = this.bounties[id];
    if (alive && !alive.dead) return;
    const b = step.bounty;
    this.bounties[id] = this.spawnEnemy(step.goal.enemy, b.x, b.z, j.region, {
      elite: true, name: b.name, journey: id, hp: b.hp,
    });
    const p = V(b.x, heightAt(b.x, b.z) + 0.2, b.z);
    this.fx.ring(p, 0xffd0a0, 3.6, 0.9);
    this.fx.flash(p.clone().setY(p.y + 1.2), 0xffc890, 4, 0.5, 10);
  }

  openJournal() {
    if (this.mode === "title") return;
    this.overlayReturn = this.ui.currentScreen === "pause" ? "pause" : "play";
    this.mode = "paused";
    this.ui.setPrompt(null);
    this.ui.showReticle(false);
    if (document.pointerLockElement) document.exitPointerLock();
    this.ui.openJournal(this.uiState());
  }

  /* ---------------- sigils ---------------- */
  hasSigil(id) {
    return Array.isArray(this.state.sigilSlots) && this.state.sigilSlots.includes(id);
  }

  // Spirit raises the slow mana recovery. Level, gear and sigils feed it.
  spirit(walking = false) {
    return Math.max(0, 10 + ((this.state?.level || 1) - 1)
      + (this.gearMods?.spirit || 0)
      + (this.hasSigil("tide") ? 8 : 0)
      + (this.hasSigil("strider") && walking ? 6 : 0));
  }

  manaRegenRate(walking = false) {
    return 1.9 + this.spirit(walking) * 0.10;
  }

  // Seconds after a spell before mana starts to return. Spirit shortens the
  // wait down to 1.4 s, so Spirit gear and the Tidebound sigil speed up
  // recovery two ways without erasing the pause after a cast.
  manaRegenDelay() {
    return clamp(2.6 - this.spirit(false) * 0.04, 1.4, 2.6);
  }

  ownsSigil(id) {
    return Array.isArray(this.state.sigils) && this.state.sigils.includes(id);
  }

  applySigils() {
    const origin = ORIGINS.find((o) => o.id === this.look.origin) || ORIGINS[0];
    this.player.speedMult = (origin.id === "stormchased" ? 1.08 : 1) * (this.hasSigil("swift") ? 1.1 : 1);
    this.player.fusionMult = origin.id === "starreader" ? 0.8 : 1;
  }

  setSigil(slot, id) {
    if (!this.ownsSigil(id)) return;
    if (!Array.isArray(this.state.sigilSlots)) this.state.sigilSlots = [null, null];
    const other = 1 - slot;
    if (this.state.sigilSlots[other] === id) this.state.sigilSlots[other] = this.state.sigilSlots[slot];
    this.state.sigilSlots[slot] = id;
    this.applySigils();
    this.updateVitals();
    this.audio.ui();
    this.save();
    this.refreshPause();
  }

  lockRange() {
    return 42 + (this.hasSigil("farsight") ? 15 : 0);
  }

  // A dodge that eats a hit is a perfect dodge: the answer is a riposte.
  grantRiposte() {
    const dur = 3 + (this.hasSigil("duelist") ? 2 : 0);
    const fresh = this.player.riposte <= 0;
    this.player.riposte = dur;
    this.ui.setRiposte(true);
    if (!fresh) return;
    this.ui.toast("<b>Riposte!</b> Your next casts strike 40% harder.", "arcane");
    const p = this.player.pos.clone();
    this.fx.ring(p.clone().setY(p.y + 0.12), 0xffe6a8, 2.8, 0.5);
    this.fx.burst(p.clone().add(V(0, 1, 0)), 0xffe6a8, 18, 3.5, 0.3, -1.2);
    this.audio.levelUp();
  }

  /* ---------------- gameplay loop ---------------- */
  start() {
    this.lastFrame = performance.now();
    const loop = () => {
      requestAnimationFrame(loop);
      const now = performance.now();
      const rawDt = (now - this.lastFrame) / 1000;
      const dt = Math.min(0.05, rawDt);
      this.lastFrame = now;
      this.tick(dt, rawDt);
    };
    requestAnimationFrame(loop);
  }

  tick(dt, rawDt = dt) {
    // Short hit pauses give heavy casts their weight.
    if (this.hitstop > 0) {
      this.hitstop = Math.max(0, this.hitstop - dt);
      dt *= 0.2;
    }
    this.time += dt;
    if (this.mode === "play") this.autosaveTick(dt);
    if (this.mode === "play") this.updatePlay(dt);
    else if (this.mode === "cinematic") this.updateCinematic(dt);
    else if (this.mode === "title") this.updateTitle(dt);
    else if (this.mode === "customize") this.updateCustomize(dt);

    if (this.mode === "play" || this.mode === "cinematic") {
      this.updateTimers(dt);
      this.shakeT = Math.max(0, this.shakeT - dt);
    }

    this.world.update(dt, this.time, this.player.pos);
    this.updateMotes(dt);
    if (this.grade) this.grade.uniforms.time.value = this.time;
    this.fx.update(dt);
    this.elder.update(dt);
    this.terragorn.update(dt);
    this.mage.update(dt);
    this.updateSun();
    this.updateHUD(dt);
    this.composer.render();
    this.watchFrameRate(rawDt);
  }

  /* Keep the frame budget under 60 fps by easing the costly effects first and
     the render scale last, with an 80% floor so the picture stays sharp. Fast
     machines keep full quality. */
  watchFrameRate(rawDt) {
    if (!this.renderer || !this.composer || this.mode === "boot" || document.hidden) return;
    if (this.qualitySettle > 0) {
      this.qualitySettle = Math.max(0, this.qualitySettle - rawDt);
      this.frameAcc = 0;
      this.frameCount = 0;
      return;
    }
    // A tab switch or a load hitch is a stall, not a measure. Slow but steady
    // frames still count, so a machine below 20 fps can ease as well.
    if (!(rawDt > 0) || rawDt > 0.12) { this.frameAcc = 0; this.frameCount = 0; return; }
    this.frameAcc += rawDt;
    this.frameCount += 1;
    if (this.frameAcc < 1 || this.frameCount < 30) return;
    const avg = this.frameAcc / this.frameCount;
    this.frameAcc = 0;
    this.frameCount = 0;
    // One isolated hitch in a second does not trigger an ease; a window with
    // repeated missed steps (about 59 fps or lower) does.
    if (avg <= 0.017) return;
    if (!this.easeGraphics(avg)) return;
    this.autoQuality = true;
    if (!this.qualityToastShown) {
      this.qualityToastShown = true;
      this.ui.toast("The frame rate dipped. <b>Graphics eased a little</b> so the game stays smooth.", "arcane");
    }
  }

  // Make the cheapest visible cut first. MSAA and shadow passes cost far more
  // than their share, so they go before the picture loses any sharpness. The
  // render scale stops at 80%, and bloom is dropped only after that floor.
  easeGraphics(avg) {
    const soft = this.comfort().soft;
    if (this.msaaOn && !soft) {
      this.msaaOn = false;
      this.applyGraphics();
      this.qualitySettle = 0.7;
      return true;
    }
    if (this.shadowsOn && !soft) {
      this.shadowsOn = false;
      this.applyGraphics();
      this.qualitySettle = 1;
      return true;
    }
    const scale = this.renderScale || 1;
    if (scale > 0.8001) {
      // Scale by the square root of the frame-time gap, then clamp at 80%.
      const factor = clamp(Math.sqrt(0.015 / avg) * 0.9, 0.55, 0.94);
      this.renderScale = Math.max(0.8, scale * factor);
      this.applyResolution();
      this.qualitySettle = 0.5;
      return true;
    }
    // Only drop bloom for a clearly slow window at the floor (~54 fps or
    // lower), not for a window with a couple of stray missed frames.
    if (!soft && avg > 0.0185 && this.bloom && this.bloom.enabled) {
      this.bloomOffForSpeed = true;
      this.bloom.enabled = false;
      this.qualitySettle = 0.5;
      return true;
    }
    return false;
  }

  updateSun() {
    const c = this.player.pos;
    this.sun.position.set(c.x + 30, c.y + 50, c.z + 24);
    this.sun.target.position.set(c.x, c.y + 1, c.z);
    this.sun.target.updateMatrixWorld();
    if (this.rim) {
      this.rim.position.set(c.x - 18, c.y + 12, c.z - 26);
      this.rim.target.position.set(c.x, c.y + 1, c.z);
      this.rim.target.updateMatrixWorld();
    }
  }

  updateTitle(dt) {
    const a = 0.55 + Math.sin(this.time * 0.07) * 0.22;
    const r = 8.6;
    const y = heightAt(0, 4);
    const cx = Math.sin(a) * r + 1.0, cz = Math.cos(a) * r + 4.0;
    this.camera.position.set(cx, Math.max(y + 3.3, heightAt(cx, cz) + 2.0), cz);
    this.camera.lookAt(-1.1, y + 1.5, 3.9);
    this.player.pos.set(0, y, 4);
    this.mage.group.position.copy(this.player.pos);
    this.mage.group.rotation.y = Math.PI + Math.sin(this.time * 0.12) * 0.16;
    this.mage.anim.speed = 0;
  }

  updateCustomize(dt) {
    this.mage.group.rotation.y = 0.32 + Math.sin(this.time * 0.42) * 0.38;
    this.mage.group.position.set(0, heightAt(0, 4), 4);
    this.player.pos.copy(this.mage.group.position);
    this.mage.anim.speed = 0;
    const y = heightAt(0, 4);
    this.camera.position.set(2.1, y + 1.85, y * 0 + 8.6);
    this.camera.lookAt(-1.15, y + 1.12, 4.3);
  }

  updateCinematic(dt) {
    const c = this.cinema;
    if (!c) { this.mode = "play"; return; }
    c.t += dt;
    const k = clamp(c.t / c.duration, 0, 1);
    c.fn(k);
    if (k >= 1) {
      this.cinema = null;
      if (c.onDone) c.onDone();
    }
  }

  beginCinema(duration, fn, onDone) {
    this.mode = "cinematic";
    this.cinema = { t: 0, duration, fn, onDone };
  }

  updateTimers(dt) {
    for (let i = this.timers.length - 1; i >= 0; i--) {
      // A callback can reset the list (a new journey, a return to the title),
      // so a slot may be empty by the time the loop reaches it.
      const t = this.timers[i];
      if (!t) continue;
      t.t -= dt;
      if (t.t <= 0) {
        this.timers.splice(i, 1);
        try { t.fn(); } catch (err) { console.error(err); }
      }
    }
  }

  later(fn, delayMs) {
    this.timers.push({ t: delayMs / 1000, fn });
  }

  updatePlay(dt) {
    this.lookHold = Math.max(0, this.lookHold - dt);
    this.updateAmbient(dt);
    this.updateEnvironment(dt);
    this.updateRegionSpawns(dt);
    this.updatePlayer(dt);
    this.updateRegionHazards(dt);
    this.updateProjectiles(dt);
    this.updateEnemyProjectiles(dt);
    this.updateDrops(dt);
    this.updateDropped(dt);
    this.updateZones(dt);
    this.updateOrbits(dt);
    for (const e of [...this.enemies]) this.updateEnemy(e, dt);
    this.updateBoss(dt);
    this.updateWolf(dt);
    this.updateInteractions();
    this.updateBountyHints();
    this.updateCamera(dt);
    this.updateBossHud();
    this.checkBossTrigger();
    this.checkAutoStage();
    if (this.mage.staff) this.mage.staff.updateMatrixWorld();
  }

  updateAmbient(dt) {
    this.ambT -= dt;
    if (this.ambT > 0) return;
    this.ambT = 6 + Math.random() * 9;
    if (this.audio.ambientKey === "forest") this.audio.chirp();
  }

  updatePlayer(dt) {
    const p = this.player;
    p.castCd = Math.max(0, p.castCd - dt);
    p.slotCd[0] = Math.max(0, p.slotCd[0] - dt);
    p.slotCd[1] = Math.max(0, p.slotCd[1] - dt);
    this.camKick = Math.max(0, this.camKick - dt * 4.5);
    if (this.bufferedCast) {
      const b = this.bufferedCast;
      b.ttl -= dt;
      if (p.castCd <= 0 && (p.slotCd[b.slot] || 0) <= 0) {
        this.bufferedCast = null;
        this.castSlot(b.slot);
      } else if (b.ttl <= 0) {
        this.bufferedCast = null;
      }
    }
    p.fusionCd = Math.max(0, p.fusionCd - dt);
    p.invuln = Math.max(0, p.invuln - dt);
    p.dodgeT = Math.max(0, p.dodgeT - dt);
    p.dodgeCd = Math.max(0, p.dodgeCd - dt);
    this.dodgeDenyT = Math.max(0, this.dodgeDenyT - dt);
    // A dodge pressed a moment early still fires when it can.
    if (p.dodgeBuffer > 0) {
      p.dodgeBuffer -= dt;
      if (p.dodgeCd <= 0 && p.stamina >= 20 && !this.channel) {
        p.dodgeBuffer = 0;
        this.dodge();
      }
    }
    p.winded = Math.max(0, (p.winded || 0) - dt);
    if (this.comboT > 0) {
      this.comboT = Math.max(0, this.comboT - dt);
      if (this.comboT === 0) this.combo = 0;
    }
    p.shieldT = Math.max(0, p.shieldT - dt);
    p.emberBuff = Math.max(0, p.emberBuff - dt);
    if (p.shieldT <= 0 && p.shield > 0) {
      p.shield = 0;
      if (this.shieldHandle) { this.shieldHandle.kill(); this.shieldHandle = null; }
    }
    // Mana returns a short moment after a spell that spends it. Spirit sets
    // the rate and shortens the wait.
    const walking = Math.hypot(p.vel.x, p.vel.z) > 0.6;
    const delayBefore = p.manaDelay || 0;
    const regenDt = delayBefore <= 0 ? dt : Math.max(0, dt - delayBefore);
    p.manaDelay = Math.max(0, delayBefore - dt);
    if (regenDt > 0) p.mana = Math.min(p.maxMana, p.mana + regenDt * this.manaRegenRate(walking));
    if (p.riposte > 0) {
      p.riposte = Math.max(0, p.riposte - dt);
      if (p.riposte === 0) this.ui.setRiposte(false);
    }
    p.burn = Math.max(0, p.burn - dt);
    if (p.burn > 0) {
      p.burnTick += dt;
      if (p.burnTick >= 0.6) {
        p.burnTick = 0;
        this.burnPlayer(4);
      }
    }

    let ix = 0, iz = 0;
    if (!this.channel) {
      const keys = this.keyMap();
      if (this.keys.has(keys.right)) ix += 1;
      if (this.keys.has(keys.left)) ix -= 1;
      if (this.keys.has(keys.forward)) iz += 1;
      if (this.keys.has(keys.back)) iz -= 1;
      // Both mouse buttons held: walk the way the view is pointed.
      if (this.mouseBtn.left && this.mouseBtn.right) iz += 1;
    }
    const forward = V(-Math.sin(this.cam.yaw), 0, -Math.cos(this.cam.yaw));
    const right = V(Math.cos(this.cam.yaw), 0, -Math.sin(this.cam.yaw));
    const wish = forward.multiplyScalar(iz).add(right.multiplyScalar(ix));
    if (wish.lengthSq() > 0) wish.normalize();

    const moving = wish.lengthSq() > 0.01;
    let holdingSprint = false;
    for (const code of this.keys) {
      if (this.actionForCode(code) === "sprint") { holdingSprint = true; break; }
    }
    // An empty bar stops the run for a moment, so sprint cannot be tapped back
    // to full speed from nothing.
    const wantSprint = (holdingSprint || this.autoSprint) && moving && !this.channel && p.stamina > 8 && !p.winded;
    // The run ramps up rather than snapping, so a long sprint feels earned.
    p.sprintRamp = Math.max(0, Math.min(1, (p.sprintRamp || 0) + (wantSprint ? dt * 1.7 : -dt * 5)));
    p.sprinting = wantSprint && p.sprintRamp > 0.15;
    const wading = (this.wading = this.world.wadingAt(p.pos.x, p.pos.z));
    if (wading && !this.wadeSeen) {
      this.wadeSeen = true;
      this.ui.toast("Black water <b>drags at your stride</b>.", "warn");
    }
    const base = (4.9 + 4.4 * p.sprintRamp) * p.speedMult * (wading ? 0.62 : 1);
    if (p.sprinting) p.stamina = Math.max(0, p.stamina - dt * (10 + 6 * p.sprintRamp));
    else p.stamina = Math.min(100, p.stamina + dt * (moving ? 15 : 24));
    if (p.stamina <= 0.5) p.winded = Math.max(p.winded || 0, 1.2);

    let target = wish.multiplyScalar(base);
    if (p.dodgeT > 0) target = p.dodgeDir.clone().multiplyScalar(14);
    // A quick start and a quick stop: the mage answers the keys at once.
    const accel = p.dodgeT > 0 ? 9 : wantSprint ? 12 : 18;
    p.vel.lerp(target, Math.min(1, dt * accel));
    if (!moving && p.dodgeT <= 0) p.vel.multiplyScalar(Math.max(0, 1 - dt * (16 + 3 * p.sprintRamp)));

    p.pos.addScaledVector(p.vel, dt);
    p.pos.y = heightAt(p.pos.x, p.pos.z);
    this.world.resolveCollisions(p.pos, 0.45);
    p.pos.y = heightAt(p.pos.x, p.pos.z);

    // keep out of the guardian
    if (this.bossActive) {
      const bp = this.terragorn.group.position;
      const d = dist2(p.pos.x, p.pos.z, bp.x, bp.z);
      if (d < 4.2 && d > 0.001) {
        const push = (4.2 - d);
        p.pos.x += ((p.pos.x - bp.x) / d) * push;
        p.pos.z += ((p.pos.z - bp.z) / d) * push;
      }
      const arenaD = dist2(p.pos.x, p.pos.z, PLACES.arena.x, PLACES.arena.z);
      if (arenaD > 21.5) {
        const k = 21.5 / arenaD;
        p.pos.x = PLACES.arena.x + (p.pos.x - PLACES.arena.x) * k;
        p.pos.z = PLACES.arena.z + (p.pos.z - PLACES.arena.z) * k;
        this.ui.toast("The corruption seals the arena. <b>Finish the fight.</b>", "warn");
      }
    }
    // A sealed land stops the mage at its ward gate. Walking round the arch
    // does not help: the whole edge answers the same seal.
    this.sealRegionWards();

    const speed = Math.hypot(p.vel.x, p.vel.z);
    this.stepAcc += speed * dt;
    if (speed > 0.7 && !this.channel) {
      const stride = p.sprinting ? 1.95 : 1.5;
      if (this.stepAcc >= stride) {
        this.stepAcc = 0;
        this.audio.step(p.sprinting);
        const foot = p.pos.clone().add(V(0, 0.06, 0));
        // Each region answers a footstep its own way.
        if (this.wading) {
          this.fx.ring(foot, 0xbfe6d0, 1.7, 0.5);
          this.fx.burst(foot, 0x9fd0b4, 6, 1.4, 0.12, 0.18);
        } else if (this.region === "marsh") {
          this.fx.ring(foot, 0xaee0c0, 1.1, 0.45);
          this.fx.burst(foot, 0x8fc4a4, 3, 0.9, 0.1, -0.1);
        } else if (this.region === "ember") {
          this.fx.burst(foot, 0xd9b48c, 4, 1.1, 0.12, 0.2);
        } else if (this.region === "caverns") {
          this.fx.burst(foot, 0xbfeaff, 3, 0.9, 0.1, 0.6);
        } else {
          this.fx.burst(foot, 0xd8dcc0, 3, 0.7, 0.06, -0.4);
        }
      }
    } else {
      this.stepAcc = 0;
    }
    if (speed > 0.4) {
      const targetRot = Math.atan2(p.vel.x, p.vel.z);
      p.rot = angleLerp(p.rot, targetRot, 1 - Math.exp(-dt * 14));
    } else if (!this.channel && !this.mouseBtn.left) {
      // Standing still, the mage turns with the view (unless LMB is just looking).
      const aimRot = Math.atan2(-Math.sin(this.cam.yaw), -Math.cos(this.cam.yaw));
      p.rot = angleLerp(p.rot, aimRot, 1 - Math.exp(-dt * 8));
    }
    p.hurtT = Math.max(0, p.hurtT - dt);
    this.armourHintT = Math.max(0, this.armourHintT - dt);

    this.mage.group.position.copy(p.pos);
    this.mage.group.rotation.y = p.rot;
    this.mage.anim.speed = speed;
    this.mage.anim.hurtT = Math.max(this.mage.anim.hurtT, p.hurtT);
    this.camTarget.copy(p.pos).add(V(0, 1.55, 0));
    if (this.channel) this.updateChannel(dt);
  }

  // The seal of a land still locked. It sits on the ward gate, so the gate is
  // the near side of it and a mage can always talk to the gate.
  sealRegionWards() {
    const p = this.player;
    const s = this.state;
    if (!s || !s.regions) return;
    for (const id of OUTER_REGIONS) {
      if (s.regions[id]) continue;
      const def = REGIONS[id];
      if (!def || !def.ward) continue;
      const sealR = regionSealRadius(def);
      const dx = p.pos.x - def.center.x;
      const dz = p.pos.z - def.center.z;
      const d = Math.hypot(dx, dz);
      if (d >= sealR || d < 0.001) continue;
      const k = (sealR + 0.35) / d;
      p.pos.x = def.center.x + dx * k;
      p.pos.z = def.center.z + dz * k;
      p.pos.y = heightAt(p.pos.x, p.pos.z);
      p.vel.multiplyScalar(0.2);
      if (this.time - (this.wardHintAt ?? -99) < 2.5) continue;
      this.wardHintAt = this.time;
      const hit = V(p.pos.x, p.pos.y + 1.0, p.pos.z);
      this.fx.ring(p.pos.clone().setY(p.pos.y + 0.15), 0x9fe8d0, 2.8, 0.55);
      this.fx.burst(hit, 0x9fe8d0, 12, 2.6, 0.18, 0.5);
      this.audio.deny();
      this.ui.toast(`<b>${def.name} is sealed.</b> Reach level ${def.reqLevel} and open its ward gate.`, "warn");
    }
  }

  // A named elite is only a bounty if you notice it. Say so once, up close.
  updateBountyHints() {
    for (const id in this.bounties) {
      const e = this.bounties[id];
      if (!e || e.dead || e.hinted) continue;
      if (e.char.group.position.distanceTo(this.player.pos) > 22) continue;
      e.hinted = true;
      this.ui.toast(`<b>Bounty · ${e.name}</b> has your scent.`, "warn");
      this.audio.deny();
    }
  }

  updateRegionHazards(dt) {
    const p = this.player;
    for (const v of this.world.emberVents) {
      const d = Math.hypot(p.pos.x - v.x, p.pos.z - v.z);
      const was = v.wasActive;
      v.wasActive = v.active;
      if (!v.active) {
        v.scorched = false;
        continue;
      }
      if (!was && d < 38) {
        const pos = V(v.x, heightAt(v.x, v.z) + 0.2, v.z);
        this.fx.ring(pos, 0xff7a3c, 2.4, 0.45);
        this.fx.burst(pos.clone().setY(pos.y + 0.4), 0xff8a4c, 22, 4.5, 0.22, -1.2);
        this.fx.flash(pos.clone().setY(pos.y + 0.9), 0xff8a4c, 4, 0.35, 8);
        this.audio.cast("fire");
      }
      if (!v.scorched && d < v.r && p.invuln <= 0) {
        v.scorched = true;
        this.hurtPlayer(Math.round(9 * REGIONS.ember.dmg), V(v.x, 0, v.z));
        p.burn = Math.max(p.burn, 2.4);
        p.burnTick = 0;
        if (!this.ventHint) {
          this.ventHint = true;
          this.ui.toast("Ember vents <b>warn, then burn</b>. Step clear.", "warn");
        }
      }
    }
    // Sour bogs and falling ash: both mark the ground before they hurt.
    for (const h of this.world.hazards || []) {
      const d = dist2(p.pos.x, p.pos.z, h.x, h.z);
      const regionDmg = (REGIONS[h.region] && REGIONS[h.region].dmg) || 1;
      if (h.kind === "bog") {
        if (d > h.r * 0.92 || p.invuln > 0) continue;
        this.hurtPlayer(Math.round(7 * regionDmg), V(h.x, 0, h.z));
        this.fx.burst(p.pos.clone().setY(p.pos.y + 0.4), 0x9fe07a, 10, 2.2, 0.16, 0.5);
        if (!this.bogHint) {
          this.bogHint = true;
          this.ui.toast("Sour bog <b>poisons</b>. Do not stand in it.", "warn");
        }
        continue;
      }
      const was = h.wasStriking;
      h.wasStriking = h.striking;
      if (!h.striking) continue;
      if (!was && d < 44) {
        const pos = V(h.x, heightAt(h.x, h.z) + 0.2, h.z);
        this.fx.ring(pos, 0xff9a44, h.r + 0.6, 0.45);
        this.fx.burst(pos.clone().setY(pos.y + 0.5), 0xff8a4c, 20, 4.2, 0.22, -1.3);
        this.fx.flash(pos.clone().setY(pos.y + 1.0), 0xff8a4c, 4.2, 0.32, 8);
        this.audio.cast("fire");
      }
      if (d < h.r && p.invuln <= 0) {
        this.hurtPlayer(Math.round(13 * regionDmg), V(h.x, 0, h.z));
        p.burn = Math.max(p.burn, 2.0);
        p.burnTick = 0;
        if (!this.ashHint) {
          this.ashHint = true;
          this.ui.toast("Ash strikes <b>mark the ground</b> before they fall.", "warn");
        }
      }
    }
    for (const c of this.world.crystalClusters) {
      if (c.alive) continue;
      c.regrow -= dt;
      if (c.regrow <= 0) {
        this.world.setCrystal(c, true);
        this.fx.ring(V(c.x, heightAt(c.x, c.z) + 0.1, c.z), 0xbfeaf2, 2.0, 0.6);
      }
    }
  }

  dodge() {
    const p = this.player;
    if (p.dodgeCd > 0 || p.stamina < 20 || this.channel) {
      // Keep the press a moment, and say why it did not fire once a half second.
      p.dodgeBuffer = Math.max(p.dodgeBuffer || 0, 0.22);
      if (this.dodgeDenyT <= 0) {
        this.dodgeDenyT = 0.45;
        this.audio.deny();
      }
      return;
    }
    const ix = (this.keys.has("KeyD") ? 1 : 0) - (this.keys.has("KeyA") ? 1 : 0);
    const iz = (this.keys.has("KeyW") ? 1 : 0) - (this.keys.has("KeyS") ? 1 : 0);
    const dir = V(
      -Math.sin(this.cam.yaw) * iz + Math.cos(this.cam.yaw) * ix, 0,
      -Math.cos(this.cam.yaw) * iz - Math.sin(this.cam.yaw) * ix,
    );
    if (dir.lengthSq() < 0.01) dir.set(Math.sin(this.cam.yaw), 0, Math.cos(this.cam.yaw));
    dir.normalize();
    p.dodgeDir.copy(dir);
    p.dodgeT = 0.32;
    p.dodgeCd = 0.55;
    p.invuln = Math.max(p.invuln, 0.55);
    p.stamina -= 20;
    const from = p.pos.clone().add(V(0, 0.3, 0));
    this.fx.streak(from, p.pos.clone().addScaledVector(dir, 5), 0xd8f0ff, 0.18, 0.3);
    this.fx.ring(p.pos.clone().setY(p.pos.y + 0.08), 0xd8f0ff, 1.5, 0.3);
    this.camKick = Math.min(0.2, this.camKick + 0.08);
    this.audio.ward();
  }

  updateCamera(dt) {
    const p = this.player;
    const yaw = this.cam.yaw;
    const fwd = V(-Math.sin(yaw), 0, -Math.cos(yaw));
    const right = V(Math.cos(yaw), 0, -Math.sin(yaw));
    const focus = p.pos.clone().add(V(0, 1.42, 0)).addScaledVector(fwd, 1.7).addScaledVector(right, 0.18);
    const lock = this.getLockTarget();
    // Lock-on frames the target, but never overrides a mouse turn just made.
    if (lock && this.lookHold <= 0) {
      const dx = lock.pos.x - p.pos.x;
      const dz = lock.pos.z - p.pos.z;
      const desiredYaw = Math.atan2(-dx, -dz);
      this.cam.yaw = angleLerp(this.cam.yaw, desiredYaw, 1 - Math.exp(-dt * 3.2));
      focus.lerp(lock.pos, 0.32);
    }
    const cy = this.cam.yaw;
    const cyRight = V(Math.cos(cy), 0, -Math.sin(cy));
    const horiz = Math.cos(this.cam.pitch) * this.cam.dist;
    const desired = focus.clone()
      .add(V(Math.sin(cy) * horiz, Math.sin(this.cam.pitch) * this.cam.dist + 0.3, Math.cos(cy) * horiz))
      .addScaledVector(cyRight, 0.8);
    desired.y = Math.max(desired.y, heightAt(desired.x, desired.z) + 0.65);
    // Keep the camera out of hills when the player backs into a slope.
    const boom = desired.clone().sub(focus);
    for (let i = 1; i <= 8; i++) {
      const q = focus.clone().addScaledVector(boom, i / 8);
      if (q.y < heightAt(q.x, q.z) + 0.5) {
        desired.copy(focus.clone().addScaledVector(boom, Math.max(0.3, (i - 1) / 8)));
        desired.y = Math.max(desired.y, heightAt(desired.x, desired.z) + 0.55);
        break;
      }
    }
    if (!this.cam.init) {
      this.cam.pos.copy(desired);
      this.cam.init = true;
    } else {
      this.cam.pos.lerp(desired, 1 - Math.exp(-dt * 8));
    }
    const pos = this.cam.pos.clone();
    if (this.camKick > 0) {
      const away = pos.clone().sub(focus).setY(0);
      if (away.lengthSq() > 0.0001) pos.addScaledVector(away.normalize(), this.camKick * 0.5);
    }
    const moveSpeed = Math.hypot(p.vel.x, p.vel.z);
    this.bobT += dt * moveSpeed * 1.6;
    const bob = Math.min(1, moveSpeed / 6.5) * 0.03;
    pos.y += Math.sin(this.bobT * 2) * bob;
    pos.x += Math.cos(this.bobT) * bob * 0.5;
    if (!this.restoreFov) {
      const targetFov = p.sprinting ? 63 : 58;
      if (Math.abs(this.camera.fov - targetFov) > 0.05) {
        this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 5);
        this.camera.updateProjectionMatrix();
      }
    }
    if (this.shakeT > 0) {
      const s = this.shakeAmt * (this.shakeT / this.shakeDur);
      pos.x += (Math.random() - 0.5) * s;
      pos.y += (Math.random() - 0.5) * s;
      pos.z += (Math.random() - 0.5) * s;
    }
    // A slow breath in the camera and a small roll on a strafe: the view feels
    // held rather than locked to a rail.
    pos.x += Math.sin(this.time * 0.7) * 0.012 + Math.sin(this.time * 1.31) * 0.005;
    pos.y += Math.cos(this.time * 0.93) * 0.008;
    this.camera.position.copy(pos);
    this.camera.lookAt(focus);
    const strafe = p.vel.x * cyRight.x + p.vel.z * cyRight.z;
    this.camera.rotateZ(clamp(-strafe * 0.0035, -0.02, 0.02));
    this.camTarget.copy(focus);
  }

  updateHUD(dt) {
    this.updateLockOnUi();
    this.hudT += dt;
    if (this.hudT < 0.09) return;
    this.hudT = 0;
    if (this.mode === "title" || this.mode === "customize") return;
    this.updateVitals();
    const fusion = fusionFor(this.state.loadout[0], this.state.loadout[1]);
    if (fusion) this.ui.setFusionCooldown(this.player.fusionCd);
    // The rune waits for both its own cooldown and the global cast gate, so the
    // sweep never finishes while a cast is still refused.
    this.ui.setRuneCooldown(0, Math.max(this.player.slotCd[0], this.player.castCd), this.slotCastTime(0));
    this.ui.setRuneCooldown(1, Math.max(this.player.slotCd[1], this.player.castCd), this.slotCastTime(1));
    this.updateWaypoint();
    const hpFrac = this.player.hp / Math.max(1, this.player.maxHp);
    if (hpFrac < 0.32 && hpFrac > 0) {
      this.heartT -= dt;
      if (this.heartT <= 0) { this.heartT = 0.9; this.audio.heartbeat(hpFrac < 0.16); }
    }
    this.updateKeeperBar();
  }

  // Draw the bracket over the locked foe, or a softer bracket over the foe the
  // mouse points at before a click. Runs every frame, not on the slow HUD tick.
  updateLockOnUi() {
    const playing = this.mode === "play";
    const lock = playing ? this.getLockTarget() : null;
    // The centre reticle answers to the crosshair, not to a free cursor far away.
    const center = playing && !lock ? this.targetCandidates(0.985)[0] || null : null;
    this.hoverTarget = playing && !lock ? (this.pointerLocked ? center : this.aimTarget()) : null;
    this.ui.reticleEl.classList.toggle("lock", !!lock);
    this.ui.reticleEl.classList.toggle("hot", !lock && !!center);
    this.ui.reticleEl.classList.toggle("show", playing);
    const shown = lock || this.hoverTarget;
    if (!shown) { this.ui.setLockOn(null); return; }
    const v = shown.pos.clone().project(this.camera);
    if (v.z > 1 || Math.abs(v.x) > 1.25 || Math.abs(v.y) > 1.3) { this.ui.setLockOn(null); return; }
    const dist = shown.pos.distanceTo(this.player.pos);
    this.ui.setLockOn({
      x: (v.x * 0.5 + 0.5) * window.innerWidth,
      y: (-v.y * 0.5 + 0.5) * window.innerHeight,
      size: clamp(520 / Math.max(2, dist), 26, 104),
      dist,
      name: shown.kind === "boss" ? "Terragorn" : (shown.ref.name || ENEMIES[shown.ref.type]?.name || "Foe"),
      boss: shown.kind === "boss",
      soft: !lock,
      hint: lock ? "" : (this.pointerLocked ? "Click or Tab to lock" : "Click to lock"),
      // The big bar already carries a keeper's health: one signal, not two.
      frac: !lock
        ? undefined
        : shown.kind === "enemy" && shown.ref.keeper && this.keeperBarShown
          ? undefined
          : shown.kind === "boss" ? this.bossHp / this.bossMaxHp : clamp(shown.ref.hp / Math.max(1, shown.ref.maxHp), 0, 1),
    });
  }

  // A keeper near the mage shows a named bar: a twenty-five second fight needs
  // a gauge you can read without locking on.
  updateKeeperBar() {
    // A bar belongs to a fight in progress, not to a death card or a menu.
    if (this.bossActive || this.mode !== "play" || this.ui.currentScreen) {
      if (this.keeperBarShown) { this.keeperBarShown = false; this.ui.boss(false); }
      return;
    }
    const live = Object.values(this.keepers || {}).filter((e) => e && !e.dead && !e.dying);
    let near = null;
    let best = 34;
    for (const e of live) {
      const g = e.char.group.position;
      const d = Math.hypot(g.x - this.player.pos.x, g.z - this.player.pos.z);
      if (d < best) { best = d; near = e; }
    }
    if (!near) {
      if (this.keeperBarShown) { this.keeperBarShown = false; this.ui.boss(false); }
      return;
    }
    this.keeperBarShown = true;
    this.ui.boss(true, {
      name: near.name || "Keeper",
      subtitle: `Keeper · ${this.trialOf(near.region).name}`,
      frac: near.hp / Math.max(1, near.maxHp),
    });
  }

  updateVitals(force = false) {
    const origin = ORIGINS.find((o) => o.id === this.look.origin) || ORIGINS[0];
    const xp = this.xpInfo();
    this.ui.setVitals({
      level: this.state.level,
      name: this.look.name || "Aster",
      origin: origin.name,
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      mana: this.player.mana,
      maxMana: this.player.maxMana,
      stamina: this.player.stamina,
      crystals: this.state.crystals,
      xp: xp.xp,
      xpFrac: xp.frac,
      xpNext: xp.next,
      xpToNext: xp.toNext,
      nextUnlock: this.nextUnlock(),
    });
    this.syncReadyBadge();
    if (this.ui.setBuff) this.ui.setBuff(this.player.emberBuff, this.player.emberBuffPower || 0);
    if (this.ui.setCombo) this.ui.setCombo(this.combo || 0, (this.comboT || 0) / 3.2);
    if (this.ui.setBag) this.ui.setBag(this.bagUsed(), this.bagCapacity());
    if (this.ui.setQuick) this.ui.setQuick(this.quickHud());
  }

  checkBossTrigger() {
    if (this.bossAwakened || this.state.bossDefeated || !this.state.gateOpen) return;
    if (dist2(this.player.pos.x, this.player.pos.z, PLACES.arena.x, PLACES.arena.z) < 20) {
      this.startBossFight();
    }
  }

  checkAutoStage() {
    if (this.state.stage === 0 && this.state.metMaren) this.setStage(1);
    if (this.state.stage <= 1 && this.state.blooms.every(Boolean)) this.setStage(2);
    if (this.state.stage >= 5 && this.state.stage < 6 && OUTER_REGIONS.every((id) => this.state.regions?.[id])) this.setStage(6);
  }

  /* ---------------- aim & lock ---------------- */
  combatTargets() {
    const out = this.enemies
      .filter((e) => !e.dead && !e.dying)
      .map((e) => ({
        kind: "enemy", ref: e,
        pos: e.char.group.position.clone().add(V(0, e.char.height * 0.55, 0)),
        radius: e.radius,
      }));
    if (this.bossActive && !this.state.bossDefeated) {
      out.push({ kind: "boss", ref: null, pos: this.terragorn.coreWorld(V()), radius: 2.6 });
    }
    return out;
  }

  dropLock() {
    this.lockTarget = null;
    this.lockBlockedAt = 0;
  }

  getLockTarget() {
    if (!this.lockTarget) return null;
    if (this.lockTarget.kind === "enemy") {
      const e = this.lockTarget.ref;
      if (!e || e.dead || e.dying) { this.dropLock(); return null; }
      const pos = e.char.group.position.clone().add(V(0, e.char.height * 0.55, 0));
      if (pos.distanceTo(this.player.pos) > this.lockRange()) { this.dropLock(); return null; }
      // A trunk or rock in the way for a moment does not throw the lock away;
      // held out of sight for more than a second it lets go.
      if (this.sightBlocked(this.player.pos, pos)) {
        if (!this.lockBlockedAt) this.lockBlockedAt = this.time;
        if (this.time - this.lockBlockedAt > 1.2) { this.dropLock(); return null; }
      } else {
        this.lockBlockedAt = 0;
      }
      return { kind: "enemy", ref: e, pos, radius: e.radius };
    }
    if (this.lockTarget.kind === "boss" && this.bossActive) {
      const pos = this.terragorn.coreWorld(V());
      if (pos.distanceTo(this.player.pos) > this.lockRange() - 2) { this.dropLock(); return null; }
      return { kind: "boss", ref: null, pos, radius: 2.6 };
    }
    this.dropLock();
    return null;
  }

  // Foes in front of the staff, ranked by how near they sit to the crosshair
  // rather than by raw distance — you lock what you are looking at.
  targetCandidates(cone = 0.55, maxDist = this.lockRange()) {
    // Measured from the camera's view ray, so the crosshair, not the horizon, is the centre.
    const fwd = this.camera.getWorldDirection(V());
    const eye = this.camera.position;
    const out = [];
    for (const t of this.combatTargets()) {
      const to = t.pos.clone().sub(eye);
      const camDist = to.length();
      // Range is measured from the mage, the same as the held lock and the cursor pick.
      const dist = t.pos.distanceTo(this.player.pos);
      if (dist < 1 || dist > maxDist) continue;
      const dot = to.normalize().dot(fwd);
      // A wide foe counts when the crosshair rests on its flank, not only its centre.
      const ratio = Math.min(0.85, t.radius / Math.max(1, camDist));
      const slack = 1 - Math.sqrt(1 - ratio * ratio);
      if (dot < cone - slack) continue;
      // A solid object between the two of you hides the foe from the staff.
      if (this.sightBlocked(this.player.pos, t.pos)) continue;
      out.push({ ...t, dist, dot: dot + slack });
    }
    return out.sort((a, b) => (b.dot * 3 - b.dist / maxDist) - (a.dot * 3 - a.dist / maxDist));
  }

  // A tree, boulder, stall or wall between the mage and a foe stops the pick.
  // The world keeps its solids as flat circles, so the test is a line against
  // those circles. Low, thin things (posts, reeds) are left out: they would
  // make aiming fiddly without hiding anything worth hiding behind.
  sightBlocked(from, to) {
    const world = this.world;
    if (!world) return false;
    const ax = from.x, az = from.z;
    const dx = to.x - ax, dz = to.z - az;
    const len2 = dx * dx + dz * dz;
    if (len2 < 0.01) return false;
    for (const list of [world.colliders, world.blockers]) {
      if (!list) continue;
      for (const c of list) {
        if (!c || !c.r || c.r < 0.7) continue;
        if (c.active && !c.active()) continue;
        // The ground under the mage's feet never blocks the view.
        const near = (c.x - ax) * (c.x - ax) + (c.z - az) * (c.z - az);
        if (near < (c.r + 1.2) * (c.r + 1.2)) continue;
        const t = ((c.x - ax) * dx + (c.z - az) * dz) / len2;
        if (t <= 0.05 || t >= 1) continue;
        const px = ax + dx * t - c.x, pz = az + dz * t - c.z;
        if (px * px + pz * pz < (c.r * 0.9) * (c.r * 0.9)) return true;
      }
    }
    return false;
  }

  isLockedTarget(t) {
    const cur = this.lockTarget;
    if (!cur || !t) return false;
    if (cur.kind === "boss" || t.kind === "boss") return cur.kind === t.kind;
    return cur.ref === t.ref;
  }

  lockOnto(t, silent = false) {
    if (!t) return;
    const same = this.isLockedTarget(t);
    this.lockTarget = { kind: t.kind, ref: t.ref };
    this.lockBlockedAt = 0;
    this.lookHold = 0;
    if (!silent && !same) this.audio.ui();
  }

  releaseLock() {
    if (!this.lockTarget) return;
    this.dropLock();
    this.audio.deny();
  }

  // Clicking a locked foe lets it go; clicking any other foe locks it.
  toggleTargetLock(t) {
    if (!t) return;
    if (this.isLockedTarget(t)) this.releaseLock();
    else this.lockOnto(t);
  }

  // Tab takes the target nearest the crosshair, and moving it again walks the
  // pack in view order. A lone held target releases, so Tab stays a toggle.
  toggleLock() {
    // With the cursor free, a foe under the pointer is the first pick.
    if (!this.lockTarget && this.hoverTarget) { this.lockOnto(this.hoverTarget); return; }
    const cands = this.targetCandidates();
    if (!cands.length) {
      this.releaseLock();
      this.audio.deny();
      return;
    }
    const idx = cands.findIndex((t) => this.isLockedTarget(t));
    if (idx === -1) this.lockOnto(cands[0]);
    else if (cands.length === 1) this.releaseLock();
    else this.lockOnto(cands[(idx + 1) % cands.length]);
  }

  // Middle mouse: lock the foe under the pointer, switch to another foe, or
  // release the held one. With nothing under the pointer it takes the nearest
  // foe in view, the same as Tab.
  middleTarget() {
    const t = this.aimTarget();
    if (t) { this.toggleTargetLock(t); return; }
    if (this.lockTarget) { this.releaseLock(); return; }
    this.toggleLock();
  }

  // The foe whose body is under a screen point. Big foes and keepers have a
  // wider reach, so they are easy to click.
  screenTargetAt(px, py, pad = 14) {
    if (!this.camera) return null;
    const v = V();
    const w = window.innerWidth, h = window.innerHeight;
    const range = this.lockRange();
    const focal = h * 0.5 / Math.tan((this.camera.fov * Math.PI) / 360);
    let best = null;
    let bestD = Infinity;
    for (const t of this.combatTargets()) {
      const dist = t.pos.distanceTo(this.player.pos);
      if (dist > range) continue;
      if (this.sightBlocked(this.player.pos, t.pos)) continue;
      v.copy(t.pos).project(this.camera);
      if (v.z > 1 || Math.abs(v.x) > 1.2 || Math.abs(v.y) > 1.2) continue;
      const sx = (v.x * 0.5 + 0.5) * w;
      const sy = (-v.y * 0.5 + 0.5) * h;
      const d = Math.hypot(sx - px, sy - py);
      const reach = pad + (t.radius / Math.max(1, dist)) * focal;
      if (d <= reach && d < bestD) { bestD = d; best = t; }
    }
    return best;
  }

  // The foe the mouse points at: under the cursor when the cursor is free, or
  // nearest the crosshair when the mouse is captured.
  aimTarget() {
    if (this.mode !== "play") return null;
    if (this.pointerLocked) {
      // Same range as a click and Tab, including the Farsight sigil.
      return this.targetCandidates(0.985)[0] || null;
    }
    if (this.mouse.overUi) return null;
    return this.screenTargetAt(this.mouse.x, this.mouse.y);
  }

  // A quick click with LMB or RMB: lock the foe under the pointer, or use the
  // thing under the cursor with LMB when there is no foe there.
  onWorldClick(c) {
    const t = c.locked ? this.aimTarget() : this.screenTargetAt(c.x, c.y);
    if (t) { this.toggleTargetLock(t); return; }
    if (c.button === 0 && this.hover) this.interact(this.hover);
  }

  aim() {
    this.mage.group.updateMatrixWorld(true);
    const origin = this.mage.staff.localToWorld(V(0, 1.42, 0));
    const lock = this.getLockTarget();
    if (lock) {
      const dir = lock.pos.clone().sub(origin).normalize();
      return { origin, dir, point: lock.pos.clone(), lock };
    }
    // Soft aim: a bolt loosed close to a foe still travels to it, so a quick
    // flick or a moving target does not swallow the shot.
    const assist = this.targetCandidates(0.965, 26)[0];
    if (assist) {
      const dir = assist.pos.clone().sub(origin).normalize();
      return { origin, dir, point: assist.pos.clone(), lock: null, assist };
    }
    this._ray = this._ray || new THREE.Raycaster();
    this._ray.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    const point = this.camera.position.clone().addScaledVector(this._ray.ray.direction, 30);
    const dir = point.clone().sub(origin).normalize();
    return { origin, dir, point, lock: null };
  }

  groundAlong(origin, dir, maxDist = 34) {
    let p = origin.clone();
    for (let d = 1.5; d < maxDist; d += 0.6) {
      p = origin.clone().addScaledVector(dir, d);
      if (p.y <= heightAt(p.x, p.z) + 0.25) {
        return V(p.x, heightAt(p.x, p.z) + 0.08, p.z);
      }
    }
    p = origin.clone().addScaledVector(dir, Math.min(maxDist, 22));
    return V(p.x, heightAt(p.x, p.z) + 0.08, p.z);
  }

  aimGround(maxDist) {
    const lock = this.getLockTarget();
    if (lock) return V(lock.pos.x, heightAt(lock.pos.x, lock.pos.z) + 0.08, lock.pos.z);
    const a = this.aim();
    return this.groundAlong(a.origin, a.dir, maxDist);
  }

  /* ---------------- casting ---------------- */
  // The full wait for a slot: its spell cooldown and the global gate, both
  // stretched by the slot's cast-time factor.
  slotCastTime(slot) {
    const e = ELEMENTS[this.state.loadout[slot]];
    const spellWait = Math.max(0.34, (e && e.spell.cd) || 0.34) * CAST_TIME[slot];
    return Math.max(spellWait, CAST_GATE[slot] ?? 0);
  }

  castSlot(slot) {
    if (this.mode !== "play" || this.channel) return;
    const p = this.player;
    if (p.castCd > 0 || (p.slotCd[slot] || 0) > 0) {
      // Buffer the press so a cast on the tail of the cooldown still fires.
      this.bufferedCast = { slot, ttl: this.slotCastTime(slot) + 0.06 };
      return;
    }
    const id = this.state.loadout[slot];
    if (!id) return;
    const e = ELEMENTS[id];
    if (!e) return;
    if (this.player.mana < e.spell.cost) {
      this.ui.toast("Not enough mana. The glade can restore you.", "warn");
      this.audio.deny();
      return;
    }
    this.faceAim();
    const a = this.aim();
    const origin = a.origin.clone().addScaledVector(a.dir, 0.5);
    this.player.mana -= e.spell.cost;
    this.player.manaDelay = this.manaRegenDelay();
    this.player.castCd = CAST_GATE[slot] ?? 0.34;
    this.player.slotCd[slot] = (e.spell.cd || 0.34) * CAST_TIME[slot];
    this.bufferedCast = null;
    const feel = e.spell;
    const power = Math.round(feel.power * this.damageScale() * this.rankPower(id));
    this.mage.setElement(e.color);
    if (this.mage.setRankGlow) this.mage.setRankGlow(this.rankOf(id));
    this.mage.cast("bolt");
    this.ui.flashRune(slot);
    this.audio.cast(id);
    // Weight lives in the cast: stone shoves the camera, storm barely stirs it.
    this.camKick = Math.min(0.34, this.camKick + (feel.kick ?? 0.1));
    this.fx.flash(origin.clone(), e.color, feel.flare ?? 2.4, 0.18, 4.5);
    this.fx.ring(this.player.pos.clone().setY(this.player.pos.y + 0.08), e.color, 1.15 + (feel.flare ?? 2.4) * 0.06, 0.35);
    this.fx.streak(origin, origin.clone().addScaledVector(a.dir, 1.2), e.color, 0.06, 0.12);

    if (id === "earth") {
      const p = this.groundAlong(origin, a.dir, 9);
      this.fx.ring(p, e.color, 3.4, 0.5);
      this.fx.burst(p, e.color, 18, 5, 0.22);
      this.fx.burst(p.clone().add(V(0, 0.2, 0)), 0x6a8a4a, 10, 3, 0.24);
      this.damageInRadius(p, 3.3, power, { color: e.color });
      this.shake(0.18, 0.2);
    } else if (id === "light") {
      const end = this.groundAlong(origin, a.dir, 45);
      this.fx.beam(origin, end, e.color, 0.22, 0.4);
      this.damageLine(origin, end, 1.7, power, { color: e.color });
      this.fx.impact(end, e.color, 0.9);
    } else {
      this.spawnProjectile({ origin, dir: a.dir, speed: e.spell.speed, color: e.color, damage: power, radius: e.spell.radius, element: id, lock: a.lock, spin: e.spell.spin, trail: e.spell.trail });
    }
    this.updateVitals();
  }

  castFusion() {
    if (this.mode !== "play" || this.channel) return;
    const f = fusionFor(this.state.loadout[0], this.state.loadout[1]);
    if (!f) {
      this.ui.toast("No fusion is ready. Two Attunements are needed.", "warn");
      this.audio.deny();
      return;
    }
    if (this.player.fusionCd > 0) {
      this.ui.toast(`Fusion recharging · ${Math.ceil(this.player.fusionCd)}s`, "warn");
      this.audio.deny();
      return;
    }
    if (this.player.mana < f.cost) {
      this.ui.toast("Not enough mana for a fusion.", "warn");
      this.audio.deny();
      return;
    }
    this.player.mana -= f.cost;
    this.player.manaDelay = this.manaRegenDelay();
    this.player.fusionCd = f.cooldown * this.player.fusionMult;
    this.faceAim();
    this.mage.cast("fusion");
    this.audio.fusion();
    this.shake(0.22, 0.35);
    this.ui.flash(f.css, 0.12, 380);
    this.castFusionKind(f);
    this.updateVitals();
  }

  castFusionKind(f) {
    const a = this.aim();
    const ground = this.aimGround(34);
    const color = f.color;
    f = { ...f, power: Math.round(f.power * this.damageScale()) };
    switch (f.kind) {
      case "meteor": {
        for (let i = 0; i < f.hits; i++) {
          this.later(() => {
            const p = ground.clone().add(V((i - 1) * 2.7, 0, (i % 2 ? 1 : -1) * 2.1));
            p.y = heightAt(p.x, p.z) + 0.1;
            const from = p.clone().add(V(2.5, 17, 7));
            this.fx.fallingStar(from, p, color, 0.55, () => {
              this.damageInRadius(p, f.radius, f.power, { color, crit: true, burn: true });
              this.fx.nova(p, color, f.radius, 0xffe0b0);
              this.shake(0.35, 0.4);
              this.audio.boom();
            });
          }, i * 190);
        }
        this.ui.toast(`<b>${f.name}</b>`, "arcane");
        break;
      }
      case "vortex": {
        this.spawnZone(ground, f.radius, 4.4, f.power, { color, tick: 0.75, pull: 5, slow: 0.6 });
        this.fx.zone(ground, color, f.radius, 4.4, 0x8a4cff);
        this.fx.nova(ground, color, f.radius * 0.8);
        break;
      }
      case "burst": {
        const p = this.groundAlong(a.origin, a.dir, 10);
        this.damageInRadius(p, f.radius, f.power, { color, burn: true });
        this.fx.nova(p, color, f.radius, 0xffd0a0);
        this.fx.burst(p, 0xffb070, 34, 8, 0.3);
        this.shake(0.45, 0.45);
        this.audio.boom();
        break;
      }
      case "nova": {
        const p = this.player.pos.clone().setY(this.player.pos.y + 0.5);
        this.damageInRadius(p, f.radius, f.power, { color });
        this.healPlayer(this.landHeal(f.heal || 0), false);
        this.fx.nova(p, color, f.radius, 0xfff0c0);
        this.fx.heal(p, color, 2.4);
        this.ui.flash("#fff4d8", 0.22, 500);
        break;
      }
      case "dash": {
        const gdir = V(a.dir.x, 0, a.dir.z).normalize();
        const start = this.player.pos.clone();
        this.player.invuln = 0.8;
        for (let i = 1; i <= 4; i++) {
          this.later(() => {
            const p = start.clone().addScaledVector(gdir, i * 2.1);
            p.y = heightAt(p.x, p.z) + 0.2;
            this.damageInRadius(p, 2.8, f.power, { color, burn: true });
            this.fx.ring(p, color, 2.8, 0.4);
            this.fx.burst(p, color, 8, 3, 0.18);
          }, i * 45);
        }
        const end = start.clone().addScaledVector(gdir, 8.6);
        end.y = heightAt(end.x, end.z);
        // Walk the dash in short steps and stop at the first solid thing, so
        // the mage no longer slides through a tree or a standing stone.
        const from = this.player.pos.clone();
        const steps = 18;
        let last = from.clone();
        for (let i = 1; i <= steps; i++) {
          const next = from.clone().addScaledVector(gdir, (8.6 * i) / steps);
          this.player.pos.copy(next);
          this.world.resolveCollisions(this.player.pos, 0.45);
          // A sideways push means a wall: slide along it. Losing forward
          // distance means a real stop, so keep the last good step.
          const wanted = next.clone().sub(from).dot(gdir);
          const got = this.player.pos.clone().sub(from).dot(gdir);
          if (got < wanted - 0.12) { this.player.pos.copy(last); break; }
          last.copy(this.player.pos);
        }
        this.world.resolveCollisions(this.player.pos, 0.45);
        this.player.pos.y = heightAt(this.player.pos.x, this.player.pos.z);
        this.fx.streak(start.clone().add(V(0, 1, 0)), end.clone().add(V(0, 1, 0)), color, 0.4, 0.5);
        this.audio.ward();
        break;
      }
      case "wave": {
        const gdir = V(a.dir.x, 0, a.dir.z).normalize();
        for (const d of [3, 6, 9]) {
          this.later(() => {
            const p = this.player.pos.clone().addScaledVector(gdir, d);
            p.y = heightAt(p.x, p.z) + 0.2;
            this.fx.nova(p, color, 3.6, 0xe8ffff);
            this.fx.burst(p, 0xd8ffff, 20, 5, 0.24);
            this.damageInRadius(p, 3.5, f.power, { color, slow: f.slow });
            this.shake(0.15, 0.25);
          }, d * 55);
        }
        break;
      }
      case "chain": {
        const candidates = this.combatTargets()
          .map((t) => ({ ...t, dist: t.pos.distanceTo(this.player.pos) }))
          .filter((t) => t.dist < 22)
          .sort((x, y) => x.dist - y.dist)
          .slice(0, f.targets);
        if (!candidates.length) {
          this.ui.toast("No targets in reach.", "warn");
          break;
        }
        let prev = a.origin.clone();
        candidates.forEach((t, i) => {
          this.later(() => {
            this.fx.beam(prev, t.pos, color, 0.16, 0.3);
            this.fx.impact(t.pos, color, 0.9);
            if (t.kind === "boss") this.hitBoss(f.power, { color });
            else { this.damageEnemy(t.ref, f.power, { color, stun: f.stun }); }
            this.audio.hit();
            prev = t.pos.clone();
          }, i * 90);
        });
        break;
      }
      case "orbit": {
        const handle = this.fx.orbit(this.player.pos.clone().setY(this.player.pos.y + 1.0), color, 2.3, f.count, f.duration);
        this.orbits.push({ handle, tick: 0, power: f.power, color });
        break;
      }
      case "healzone": {
        const p = this.player.pos.clone().setY(heightAt(this.player.pos.x, this.player.pos.z) + 0.1);
        this.healPlayer(this.landHeal(f.heal));
        this.fx.zone(p, color, f.radius, 3.4, 0xfff8d0);
        this.fx.heal(p, color, 3);
        this.fx.pillar(p, color, 6, 2.2);
        break;
      }
      case "rain": {
        this.spawnZone(ground, f.radius, 4.2, f.power, { color, tick: 0.65, slow: f.slow });
        this.fx.zone(ground, color, f.radius, 4.2, 0xffffff);
        for (let i = 0; i < 12; i++) {
          const p = ground.clone().add(V((Math.random() - 0.5) * f.radius * 1.6, 0, (Math.random() - 0.5) * f.radius * 1.6));
          this.fx.fallingStar(p.clone().add(V(0, 12, 0)), p, color, 0.4 + Math.random() * 0.3, null);
        }
        break;
      }
      case "shield": {
        this.player.shield = f.shield;
        this.player.shieldT = f.duration;
        if (this.shieldHandle) this.shieldHandle.kill();
        this.shieldHandle = this.fx.shield(this.mage.group, color, 1.55, f.duration);
        this.fx.ring(this.player.pos, color, 3, 0.6);
        this.healPlayer(this.landHeal(12), false);
        break;
      }
      case "roots": {
        for (const t of this.combatTargets()) {
          if (t.pos.distanceTo(ground) > f.radius + t.radius) continue;
          if (t.kind === "boss") this.hitBoss(f.power, { color });
          else {
            this.damageEnemy(t.ref, f.power, { color });
            if (t.ref && !t.ref.dead) t.ref.root = f.hold;
            this.fx.ring(t.pos.clone().setY(heightAt(t.pos.x, t.pos.z) + 0.1), color, 2.4, 0.6);
          }
        }
        this.fx.burst(ground, color, 26, 5, 0.2);
        this.fx.ring(ground, color, f.radius, 0.8);
        break;
      }
      case "beam": {
        const end = this.groundAlong(a.origin, a.dir, 48);
        this.fx.beam(a.origin, end, color, 0.55, 0.75);
        this.damageLine(a.origin, end, 2.0, f.power, { color, crit: true });
        this.fx.impact(end, color, 2.2, true);
        this.ui.flash("#fff6e0", 0.4, 600);
        this.shake(0.6, 0.7);
        this.audio.boom();
        break;
      }
      default:
        this.damageInRadius(ground, 4, f.power, { color });
        this.fx.nova(ground, color, 4);
    }
  }

  spawnProjectile({ origin, dir, speed, color, damage, radius = 1.2, element, lock = null, spin = 0, trail = 1 }) {
    const group = new THREE.Group();
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11 + radius * 0.045, 1), new THREE.MeshBasicMaterial({ color }));
    group.add(core);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture(), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    glow.scale.setScalar(1.35 + (trail - 1) * 0.5);
    group.add(glow);
    this.scene.add(group);
    const p = {
      group, pos: origin.clone(), prev: origin.clone(), dir: dir.clone().normalize(),
      speed, color, damage, radius, element, lock, spin, trail, life: 3.4, trailT: 0,
    };
    group.position.copy(p.pos);
    this.projectiles.push(p);
    return p;
  }

  updateProjectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (p.lock) {
        const lt = this.getLockTarget();
        if (lt) {
          const desired = lt.pos.clone().sub(p.pos).normalize();
          p.dir.lerp(desired, 1 - Math.exp(-dt * 8)).normalize();
        }
      }
      p.prev.copy(p.pos);
      p.pos.addScaledVector(p.dir, p.speed * dt);
      p.group.position.copy(p.pos);
      if (p.spin) {
        p.group.rotation.x += dt * p.spin;
        p.group.rotation.y += dt * p.spin * 0.7;
      }
      p.life -= dt;
      p.trailT += dt;
      if (p.trailT > 0.025) {
        p.trailT = 0;
        const w = 0.055 * p.trail * (0.7 + p.radius * 0.3);
        this.fx.streak(p.prev, p.pos, p.color, w, 0.12 + p.trail * 0.06);
      }
      let hit = false;
      const cluster = this.world.shatterCrystal(p.prev, p.pos, p.radius);
      if (cluster) {
        this.shatterCrystalCluster(cluster);
        hit = true;
      }
      if (!hit) for (const t of this.combatTargets()) {
        if (segmentDistance(t.pos, p.prev, p.pos) <= t.radius + p.radius) {
          this.fx.impact(t.pos, p.color, 1.1);
          if (t.kind === "boss") {
            this.hitBoss(p.damage, { color: p.color });
            if (p.element === "shadow") this.healPlayer(p.damage * 0.25, false);
          } else {
            const opts = { color: p.color, element: p.element };
            if (p.element === "fire") opts.burn = true;
            if (p.element === "water") { opts.slow = 2; opts.wet = true; }
            this.damageEnemy(t.ref, p.damage, opts);
            if (p.element === "storm") this.arcChain(t.pos, t.ref, p.damage * 0.45, p.color);
            if (p.element === "shadow") this.healPlayer(p.damage * 0.3, false);
          }
          hit = true;
          break;
        }
      }
      if (!hit && p.pos.y <= heightAt(p.pos.x, p.pos.z) + 0.14) {
        this.fx.impact(V(p.pos.x, heightAt(p.pos.x, p.pos.z) + 0.15, p.pos.z), p.color, 0.8);
        hit = true;
      }
      if (hit || p.life <= 0) {
        this.scene.remove(p.group);
        p.group.traverse((o) => {
          if (o.geometry) o.geometry.dispose();
          if (o.material) o.material.dispose();
        });
        this.projectiles.splice(i, 1);
      }
    }
  }

  shatterCrystalCluster(c) {
    const pos = V(c.x, c.y, c.z);
    this.fx.burst(pos, 0xbfeaf2, 28, 6.5, 0.24, -2.5);
    this.fx.ring(V(c.x, heightAt(c.x, c.z) + 0.1, c.z), 0x8fe8ff, 3.2, 0.5);
    this.fx.flash(pos, 0x8fe8ff, 4.5, 0.35, 10);
    this.audio.cast("storm");
    this.shake(0.22, 0.3);
    this.damageInRadius(pos, 4.8, Math.round(52 * this.damageScale()), {
      color: 0xbfeaf2, stun: 0.9, slow: 1.8, ignoreArmor: true,
    });
  }

  clearProjectiles() {
    for (const p of this.projectiles) {
      this.scene.remove(p.group);
      p.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    }
    this.projectiles = [];
    for (const p of this.enemyProjectiles) {
      this.scene.remove(p.group);
      p.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    }
    this.enemyProjectiles = [];
  }

  // Storm bolts leap to one nearby foe, so the fast element rewards positioning.
  arcChain(from, hitEnemy, dmg, color) {
    let best = null;
    let bestD = 7;
    for (const e of this.enemies) {
      if (!e || e === hitEnemy || e.dead || e.dying) continue;
      const d = e.char.group.position.distanceTo(from);
      if (d < bestD) { bestD = d; best = e; }
    }
    if (!best) return;
    const to = best.char.group.position.clone().add(V(0, best.char.height * 0.55, 0));
    this.fx.streak(from, to, color, 0.08, 0.2);
    this.fx.impact(to, color, 0.6);
    this.damageEnemy(best, dmg, { color, silent: true });
  }

  damageLine(from, to, radius, dmg, opts = {}) {
    for (const t of this.combatTargets()) {
      if (segmentDistance(t.pos, from, to) <= radius + t.radius) {
        if (t.kind === "boss") this.hitBoss(dmg, opts);
        else this.damageEnemy(t.ref, dmg, opts);
      }
    }
  }

  damageInRadius(point, radius, dmg, opts = {}) {
    let total = 0;
    for (const t of this.combatTargets()) {
      if (t.pos.distanceTo(point) > radius + t.radius) continue;
      if (t.kind === "boss") this.hitBoss(dmg, opts);
      else this.damageEnemy(t.ref, dmg, opts);
      total += dmg;
    }
    return total;
  }

  damageEnemy(enemy, dmg, opts = {}) {
    if (!enemy || enemy.dead || enemy.dying) return 0;
    // A foe that is struck knows where the blow came from, even through cover.
    enemy.aggro = true;
    // Weapons and armour add critical chance. A critical blow deals 50% more.
    if (!opts.crit && Math.random() < Math.min(0.5, this.gearMods?.crit || 0)) {
      dmg *= 1.5;
      opts = { ...opts, crit: true };
    }
    // A clean run of hits pays: up to a third more damage at ten in a row.
    if (!opts.silent && !opts.reaction) dmg *= 1 + Math.min(0.3, (this.combo || 0) * 0.01);
    // Armour only yields to trained attunements — this is what forces ranks.
    let kind = opts.crit ? "crit" : "";
    if (enemy.armor > 0 && !opts.ignoreArmor) {
      const rank = this.rankOf(opts.element || this.state.loadout[0]);
      const resist = Math.min(0.55, enemy.armor / (enemy.armor + SPELL_RANKS.armourPierce * rank * 1.6));
      dmg *= 1 - resist;
      // Grey numbers read as "the armour ate it", not as a weak spell.
      if (resist > 0.28) kind = "resist";
      if (resist > 0.28 && this.armourHintT <= 0) {
        this.armourHintT = 26;
        this.ui.toast("Armour turns the bolt. <b>Train your attunements</b> from the pause menu.", "warn");
      }
    }
    // Hunter sigil: a bounty feels the difference.
    if (enemy.elite && this.hasSigil("hunter")) dmg *= 1.2;
    enemy.hp -= dmg;
    // A blow shoves the foe a little, so a hit has weight.
    if (!opts.silent && !enemy.keeper) {
      const g = enemy.char.group.position;
      const dx = g.x - this.player.pos.x;
      const dz = g.z - this.player.pos.z;
      const d = Math.hypot(dx, dz) || 1;
      const push = Math.min(0.2, dmg * 0.0035);
      g.x += (dx / d) * push;
      g.z += (dz / d) * push;
    }
    if (opts.crit) {
      this.hitstop = Math.max(this.hitstop, 0.05);
      this.camKick = Math.min(0.3, this.camKick + 0.05);
      // A critical blow makes a small foe flinch for a heartbeat.
      if (!enemy.keeper) enemy.stun = Math.max(enemy.stun, 0.12);
    }
    enemy.flash = 0.14;
    if (enemy.char.hit) enemy.char.hit();
    const p = enemy.char.group.position.clone().add(V(0, enemy.char.height * 0.6, 0));
    if (!opts.silent) this.fx.impact(p, opts.color ?? 0xffd0a0, 0.75);
    this.audio.hit();
    const sp = this.screenPos(p);
    this.ui.damageAt(sp.x, sp.y, Math.round(dmg), kind);
    if (opts.burn) enemy.burn = 3;
    if (opts.slow) enemy.slow = Math.max(enemy.slow, opts.slow);
    if (opts.wet) enemy.wet = 3;
    if (opts.stun) enemy.stun = Math.max(enemy.stun, opts.stun);
    if (!opts.silent && !opts.reaction) {
      this.combo = (this.combo || 0) + 1;
      this.comboT = 3.2;
    }
    // A second element on a foe that still carries the first one reacts.
    if (opts.element && !opts.reaction && !opts.silent && enemy.hp > 0) {
      this.elementReaction(enemy, opts.element, dmg);
    }
    this.addBestiary(enemy.type);
    if (enemy.hp <= 0) this.killEnemy(enemy);
    return dmg;
  }

  // Water on fire makes steam, fire on water quenches, storm on fire flares,
  // storm on water shocks the pack, and earth on a slowed foe shatters it.
  // Most spend the first mark, so the reward is for switching elements, not
  // for one spell. The bonus damage is small on purpose: the stun, slow, root
  // and the spread of fire are the pay, so a reaction loadout does not cut a
  // keeper fight short.
  elementReaction(enemy, element, dmg) {
    const at = enemy.char.group.position.clone().add(V(0, enemy.char.height * 0.6, 0));
    const react = (label, color, mult, extra) => {
      const bonus = Math.max(4, Math.round(dmg * mult));
      this.damageEnemy(enemy, bonus, { color, silent: true, reaction: true });
      const sp = this.screenPos(at);
      // Each reaction carries its own colour, so fire never reads as water.
      this.ui.damageAt(sp.x, sp.y - 24, label, `react ${label.toLowerCase()}`);
      this.fx.burst(at, color, 16, 3.4, 0.22);
      this.fx.ring(at, color, 1.6, 0.35);
      this.audio.hit();
      if (extra) extra();
      if (!this.reactHint) {
        this.reactHint = true;
        this.ui.toast("Two elements in a row <b>react</b>. Storm on a burning foe flares.", "arcane");
      }
    };
    if (element === "water" && enemy.burn > 0) {
      enemy.burn = 0;
      react("STEAM", 0xd8f0ff, 0.12, () => { enemy.stun = Math.max(enemy.stun, 0.5); });
      return true;
    }
    if (element === "fire" && enemy.wet > 0) {
      enemy.wet = 0;
      react("QUENCH", 0xffb27a, 0.1, () => { enemy.slow = Math.max(enemy.slow, 2.5); });
      return true;
    }
    // The default pair: fire marks, storm flares. The burn is kept, not spent,
    // so the flare adds to the fire instead of eating its ticks, and the fire
    // jumps to the pack around the foe.
    if (element === "storm" && enemy.burn > 0) {
      react("FLARE", 0xffc46a, 0.09, () => {
        enemy.burn = Math.max(enemy.burn, 3);
        const p = enemy.char.group.position;
        for (const o of this.enemies) {
          if (!o || o === enemy || o.dead || o.dying) continue;
          if (o.char.group.position.distanceTo(p) < 6) o.burn = Math.max(o.burn, 3);
        }
      });
      return true;
    }
    if (element === "storm" && enemy.wet > 0) {
      enemy.wet = 0;
      react("SHOCK", 0xbfe0ff, 0.09, () => this.arcChain(at, enemy, dmg * 0.35, 0xbfe0ff));
      return true;
    }
    if (element === "earth" && enemy.slow > 0) {
      react("SHATTER", 0xd8c08a, 0.12, () => { enemy.root = Math.max(enemy.root, 0.8); });
      return true;
    }
    return false;
  }

  killEnemy(enemy, silent = false) {
    if (!enemy || enemy.dead) return;
    enemy.dead = true;
    enemy.dying = 0.55;
    // Carry the lock to the next foe in view so a pack keeps flowing.
    if (this.lockTarget && this.lockTarget.ref === enemy) {
      this.dropLock();
      const next = this.targetCandidates(0.55, 28)[0];
      if (next) this.lockOnto(next, true);
    }
    const p = enemy.char.group.position.clone().add(V(0, 0.5, 0));
    if (!silent) {
      this.fx.burst(p, 0xb08cff, 22, 4.5, 0.22);
      this.fx.ring(p, 0x9a6cff, 1.6, 0.4);
      this.audio.defeat();
      this.hitstop = Math.max(this.hitstop, 0.05);
    }
    this.addXp(enemy.xp);
    // Show the pay at the moment it is earned.
    const xpAt = this.screenPos(p);
    this.ui.damageAt(xpAt.x, xpAt.y - 24, `+${enemy.xp} XP`, "xp");
    this.journeyKill(enemy);
    this.contractKill(enemy);
    this.state.crystals += this.hasSigil("gleaner") ? Math.round(enemy.starlight * 1.3) : enemy.starlight;
    this.dropLoot(enemy, p);
    if (enemy.keeper) this.keeperFalls(enemy);
    this.updateVitals();
    this.save();
  }

  /* ---------------- loot & the pouch ---------------- */
  // A fallen foe leaves one thing from its land. Elites leave more, and bring
  // a bandage or a bottle for the road home.
  dropLoot(enemy, point) {
    const mats = ENEMY_DROPS[enemy.type];
    if (!mats || !mats.length) return;
    const trial = this.trialOf(enemy.region);
    const elite = !!enemy.elite;
    if (elite) {
      this.spawnLootDrop(mats[0], 2, point.clone());
      if (Math.random() < 0.6) {
        const pick = ["bandage", "ration", "moonTea"][Math.floor(Math.random() * 3)];
        if (this.canAdd(pick)) {
          this.bagAdd(pick, 1);
          this.ui.toast(`<b>${enemy.name || "The elite"}</b> also leaves a <b>${ITEMS[pick].name}</b>.`, "arcane");
        }
      }
      this.fx.burst(point, MATERIALS[mats[0]].color, 18, 3.2, 0.18);
      return;
    }
    const chance = Math.min(0.95, 0.6 * trial.loot);
    if (Math.random() > chance) return;
    const n = Math.random() > 0.85 ? 2 : 1;
    this.spawnLootDrop(mats[0], n, point.clone());
  }

  // Loot leaves a small bobbing shard. It hops, then flies to the mage, so the
  // fight pays out in something you can see.
  spawnLootDrop(id, n, point) {
    const mat = MATERIALS[id];
    if (!mat) return;
    const group = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.17, 2),
      new THREE.MeshBasicMaterial({ color: mat.color }),
    );
    group.position.copy(point).setY(point.y + 0.5);
    this.scene.add(group);
    this.drops.push({ id, n, group, pos: group.position.clone(), life: 26, t: 0 });
  }

  updateDrops(dt) {
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.t += dt;
      d.life -= dt;
      const target = this.player.pos.clone().add(V(0, 0.9, 0));
      const dist = d.pos.distanceTo(target);
      if (d.t > 0.35 && (dist < 9 || d.t > 1.4)) {
        d.pos.lerp(target, Math.min(1, dt * (dist < 3 ? 9 : 3.4)));
      } else {
        d.pos.y += Math.sin(d.t * 8) * 0.004;
      }
      d.group.position.copy(d.pos);
      d.group.rotation.y += dt * 2.6;
      if (dist < 1.2 || d.life <= 0) {
        if (dist < 1.2) {
          this.addMaterial(d.id, d.n, d.n > 1);
          this.fx.burst(d.pos, MATERIALS[d.id].color, 8, 1.6, 0.12);
          this.audio.ui();
        }
        this.scene.remove(d.group);
        d.group.geometry.dispose();
        d.group.material.dispose();
        this.drops.splice(i, 1);
      }
    }
  }

  materialCount(id) {
    return (this.state.materials && this.state.materials[id]) || 0;
  }

  addMaterial(id, n = 1, spoken = false) {
    if (!MATERIALS[id] || n <= 0) return;
    if (!this.state.materials) this.state.materials = {};
    this.state.materials[id] = this.materialCount(id) + n;
    if (spoken) {
      const m = MATERIALS[id];
      this.ui.toast(`<b>+${n} ${m.name}</b> · ${m.where}`, "arcane");
    }
  }

  // All or nothing: a recipe never eats half of what you gathered.
  spendMaterials(need = {}) {
    for (const id in need) if (this.materialCount(id) < need[id]) return false;
    for (const id in need) this.state.materials[id] = this.materialCount(id) - need[id];
    return true;
  }

  /* ---------------- gathering ---------------- */
  nodeNear() {
    const nodes = this.world?.nodes;
    if (!nodes) return null;
    let best = null;
    let bestD = 3.4;
    for (const node of nodes) {
      if (!node.alive) continue;
      const d = dist2(this.player.pos.x, this.player.pos.z, node.x, node.z);
      if (d < bestD) { bestD = d; best = node; }
    }
    return best;
  }

  // A gathered bush still says when it comes back, so the patch does not read
  // as empty ground.
  nodeRegrowing() {
    const nodes = this.world?.nodes;
    if (!nodes) return null;
    let best = null;
    let bestD = 3.4;
    for (const node of nodes) {
      if (node.alive || !(node.regrow > 0)) continue;
      const d = dist2(this.player.pos.x, this.player.pos.z, node.x, node.z);
      if (d < bestD) { bestD = d; best = node; }
    }
    return best;
  }

  gatherNode(node) {
    if (!node || !node.alive) return;
    const kind = NODE_KINDS[node.kind];
    const trial = this.trialOf(node.region);
    let n = 2 + (trial.loot >= 1.7 ? 1 : 0) + (Math.random() < 0.25 ? 1 : 0);
    if (!this.world.takeNode(node)) return;
    this.addMaterial(node.item, n);
    this.addXp(8 + this.state.level * 2);
    this.journeyGather(node.item, n);
    this.contractGather(node.item, n, node.region);
    const p = V(node.x, heightAt(node.x, node.z) + 0.7, node.z);
    this.fx.burst(p, MATERIALS[node.item].color, 14, 2.4, 0.16);
    this.fx.ring(p, MATERIALS[node.item].color, 1.3, 0.45);
    this.audio.ui();
    this.ui.toast(`<b>+${n} ${MATERIALS[node.item].name}</b>${kind ? ` · ${kind.name}` : ""}`, "arcane");
    this.updateVitals();
    this.save();
  }

  /* ---------------- crafting ---------------- */
  recipeOf(id) {
    return RECIPES.find((r) => r.id === id) || null;
  }

  craftable(id) {
    const r = this.recipeOf(id);
    if (!r) return false;
    for (const m in r.need) if (this.materialCount(m) < r.need[m]) return false;
    if (r.id === "satchel") return true;
    return this.canAdd(r.out.item);
  }

  craftState() {
    return {
      materials: { ...(this.state.materials || {}) },
      recipes: RECIPES.map((r) => ({
        ...r,
        can: this.craftable(r.id),
        have: { ...r.need },
      })),
      bagUsed: this.bagUsed(),
      bagCapacity: this.bagCapacity(),
      crystals: this.state.crystals,
    };
  }

  openCraft() {
    if (!this.state || this.mode === "title" || this.mode === "customize") return;
    this.overlayReturn = this.ui.currentScreen === "pause" ? "pause" : "play";
    this.mode = "paused";
    this.ui.setPrompt(null);
    this.ui.showReticle(false);
    this.ui.setLockOn(null);
    if (document.pointerLockElement) document.exitPointerLock();
    this.audio.ui();
    if (this.ui.openCraft) this.ui.openCraft(this.craftState());
    else this.ui.toast("The crafting bench is not ready yet.", "warn");
  }

  craftRecipe(id) {
    const r = this.recipeOf(id);
    if (!r) return;
    for (const m in r.need) {
      if (this.materialCount(m) < r.need[m]) {
        this.ui.toast(`Not enough <b>${MATERIALS[m].name}</b>.`, "warn");
        this.audio.deny();
        return;
      }
    }
    const satchel = r.id === "satchel";
    if (!satchel && !this.canAdd(r.out.item)) {
      this.ui.toast("Your bag is full. <b>Make room first.</b>", "warn");
      this.audio.deny();
      return;
    }
    if (!this.spendMaterials(r.need)) return;
    if (satchel) {
      this.state.bagSlots = Math.min(BAG.max + 6, (this.state.bagSlots || BAG.base) + 6);
      this.ui.toast(`The satchel holds more. <b>${this.bagCapacity()} kinds</b> of thing now.`, "arcane");
    } else {
      this.bagAdd(r.out.item, r.out.n || 1);
      this.ui.toast(`Forged <b>${ITEMS[r.out.item].name}</b>.`, "arcane");
    }
    this.audio.levelUp();
    this.updateVitals();
    this.save();
    if (this.ui.currentScreen === "craft" && this.ui.openCraft) this.ui.openCraft(this.craftState());
    if (this.ui.currentScreen === "bag") this.refreshBagScreen();
  }

  /* ---------------- contracts ---------------- */
  contractOf(id) {
    return CONTRACTS.find((c) => c.id === id) || null;
  }

  contractOpen(c) {
    return !!c && (c.region === "forest" || !!this.state.regions?.[c.region]);
  }

  contractState(id) {
    if (!this.state.contracts) this.state.contracts = {};
    const c = this.state.contracts[id] || (this.state.contracts[id] = { count: 0, done: false });
    return c;
  }

  // What a contract pays right now, with the land's trial folded in.
  contractPay(c) {
    const trial = this.trialOf(c.region);
    const r = c.reward || {};
    return {
      crystals: Math.round((r.crystals || 0) * trial.loot),
      xp: Math.round((r.xp || 0) * trial.xp),
      mats: { ...(r.mats || {}) },
      trial,
    };
  }

  contractLine(c) {
    const pay = this.contractPay(c);
    const mats = Object.entries(pay.mats).map(([m, n]) => `${n} ${MATERIALS[m].name}`).join(", ");
    return [`+${pay.crystals} crystals`, `+${pay.xp} XP`].concat(mats ? [mats] : []).join(" · ");
  }

  // Keep one contract in sight. Called only when the tracked one is missing
  // or its road is still sealed, so a chosen goal is never taken away.
  ensureTrackedContract(preferRegion) {
    const s = this.state;
    const cur = s.trackedContract ? this.contractOf(s.trackedContract) : null;
    if (cur && this.contractOpen(cur)) return cur;
    const pick = CONTRACTS.find((c) => c.region === preferRegion && this.contractOpen(c))
      || CONTRACTS.find((c) => this.contractOpen(c));
    s.trackedContract = pick ? pick.id : null;
    return pick;
  }

  trackContract(id) {
    const c = this.contractOf(id);
    if (!c || !this.contractOpen(c)) {
      this.ui.toast("That road is still sealed.", "warn");
      this.audio.deny();
      return;
    }
    const same = this.state.trackedContract === id;
    this.state.trackedContract = same ? null : id;
    this.audio.ui();
    this.save();
    this.refreshJourneyUi();
    if (!same) this.ui.toast(`Tracking contract · <b>${c.label}</b>. The HUD and compass will point the way.`, "arcane");
    if (this.ui.currentScreen === "journal") this.ui.openJournal(this.uiState());
  }

  contractKill(enemy) {
    if (!enemy || !enemy.region) return;
    let touched = false;
    for (const c of CONTRACTS) {
      if (c.region !== enemy.region || c.goal.type !== "kill" || c.goal.enemy !== enemy.type) continue;
      const st = this.contractState(c.id);
      if (st.done) continue;
      st.count++;
      touched = true;
      if (st.count >= c.goal.count) {
        st.done = true;
        this.ui.toast(`<b>Contract ready</b> · ${c.label}. Claim <b>${this.contractLine(c)}</b> in Journeys (${keyLabel(this.boundKey("journal"))}).`, "arcane");
      }
    }
    if (touched) {
      this.refreshJourneyUi();
      this.save();
    }
  }

  contractGather(item, n = 1, regionId = this.region) {
    let touched = false;
    for (const c of CONTRACTS) {
      if (c.region !== regionId || c.goal.type !== "gather" || c.goal.item !== item) continue;
      const st = this.contractState(c.id);
      if (st.done) continue;
      st.count += n;
      touched = true;
      if (st.count >= c.goal.count) {
        st.done = true;
        this.ui.toast(`<b>Contract ready</b> · ${c.label}. Claim <b>${this.contractLine(c)}</b> in Journeys (${keyLabel(this.boundKey("journal"))}).`, "arcane");
      }
    }
    if (touched) {
      this.refreshJourneyUi();
      this.save();
    }
  }

  // Repeatable on purpose: the road stays worth walking. A harder trial pays
  // more crystals and experience, so the grind has a dial.
  claimContract(id) {
    const c = this.contractOf(id);
    if (!c) return;
    const st = this.contractState(id);
    if (!st.done) {
      this.ui.toast(`Not finished yet · ${c.label}.`, "warn");
      this.audio.deny();
      return;
    }
    const pay = this.contractPay(c);
    this.state.crystals += pay.crystals;
    if (pay.xp) this.addXp(pay.xp);
    for (const m in pay.mats) this.addMaterial(m, pay.mats[m]);
    st.count = 0;
    st.done = false;
    if (!this.state.trackedContract) this.state.trackedContract = id;
    const matsText = Object.keys(pay.mats).length
      ? `, ${Object.keys(pay.mats).map((m) => `${pay.mats[m]} ${MATERIALS[m].name}`).join(" and ")}`
      : "";
    const trialText = pay.trial.id > 1 ? ` · ${pay.trial.name} bonus included` : "";
    this.audio.levelUp();
    this.ui.flash("#ffe8a0", 0.16, 420);
    this.ui.toast(`<b>Contract paid</b> · +${pay.crystals} crystals · +${pay.xp} XP${matsText}${trialText}. It is open again.`, "arcane");
    this.updateVitals();
    this.save();
    this.refreshJourneyUi();
    this.updateQuest();
    if (this.ui.currentScreen === "journal") this.ui.openJournal(this.uiState());
  }

  /* ---------------- keepers of the deep roads ---------------- */
  // One named keeper per land. It waits where it is put, and comes back after
  // a while, so a land can be farmed without the world feeling emptied.
  spawnKeepers() {
    if (!this.state.keeperDown) this.state.keeperDown = {};
    if (!this.state.keeperTime) this.state.keeperTime = {};
    this.keepers = this.keepers || {};
    for (const b of SUBBOSSES) {
      if (!this.state.regions?.[b.region]) continue;
      const down = this.state.keeperDown[b.id];
      if (down) {
        const since = Date.now() - (this.state.keeperTime[b.id] || 0);
        if (since < 150 * 1000) continue;
        this.state.keeperDown[b.id] = false;
      }
      const alive = this.keepers[b.id];
      if (alive && !alive.dead && !alive.dying) continue;
      const e = this.spawnEnemy(b.enemy, b.x, b.z, b.region, {
        elite: true, name: b.name, hp: b.hp, keeper: b.id, journey: b.region,
      });
      this.keepers[b.id] = e;
      const p = V(b.x, heightAt(b.x, b.z) + 0.2, b.z);
      this.fx.ring(p, 0xffc890, 4, 0.9);
    }
  }

  keeperFalls(enemy) {
    const b = SUBBOSSES.find((x) => x.id === enemy.keeper);
    if (!b) return;
    this.state.keeperDown[b.id] = true;
    this.state.keeperTime[b.id] = Date.now();
    this.keepers = this.keepers || {};
    delete this.keepers[b.id];
    const drop = b.drop;
    if (drop && ITEMS[drop] && this.canAdd(drop)) {
      this.bagAdd(drop, 1);
      this.ui.toast(`<b>${b.name} falls.</b> The keep left behind: <b>${ITEMS[drop].name}</b>.`, "arcane");
    } else {
      this.state.crystals += 140;
      this.ui.toast(`<b>${b.name} falls.</b> The keep pays 140 crystals for the full bag.`, "arcane");
    }
    this.audio.levelUp();
    this.ui.flash("#fff0c8", 0.2, 600);
    this.later(() => {
      if (!this.state) return;
      this.state.keeperDown[b.id] = false;
      this.spawnKeepers();
    }, 150 * 1000);
  }

  hitBoss(dmg, opts = {}) {
    if (!this.bossActive || this.state.bossDefeated) return;
    if (!opts.crit && Math.random() < Math.min(0.5, this.gearMods?.crit || 0)) {
      dmg *= 1.5;
      opts = { ...opts, crit: true };
    }
    this.bossHp = Math.max(0, this.bossHp - dmg);
    const core = this.terragorn.coreWorld(V());
    this.fx.impact(core, opts.color ?? 0xffd0a0, 1.2, true);
    this.audio.hit();
    const sp = this.screenPos(core);
    this.ui.damageAt(sp.x, sp.y, Math.round(dmg), "crit");
    this.ui.boss(true, { name: "Terragorn", subtitle: "The Root of the World", frac: this.bossHp / this.bossMaxHp });
    if (this.bossHp <= 0) {
      this.defeatBoss();
      return;
    }
    const frac = this.bossHp / this.bossMaxHp;
    if (frac <= 0.62 && this.bossPhase < 2) {
      this.bossPhase = 2;
      this.terragorn.setMode("stagger");
      this.ui.toast("Terragorn staggers. <b>You catch your breath.</b>", "arcane");
      this.audio.roar();
      this.hitstop = Math.max(this.hitstop, 0.08);
      // A stagger is a breath in the fight: a little health and a sip of mana.
      this.player.mana = Math.min(this.player.maxMana, this.player.mana + Math.round(this.player.maxMana * 0.1));
      this.healPlayer(30, false);
      this.spawnEnemy("blightling", PLACES.arena.x + 6, PLACES.arena.z - 6);
      this.spawnEnemy("blightling", PLACES.arena.x - 6, PLACES.arena.z - 4);
      this.spawnEnemy("hound", PLACES.arena.x + 2, PLACES.arena.z - 12);
      this.later(() => { if (this.bossActive) this.terragorn.setMode("awake"); }, 900);
      this.ui.flash("#d8ffc0", 0.16, 400);
    }
    if (frac <= 0.32 && this.bossPhase < 3) {
      this.bossPhase = 3;
      this.terragorn.setMode("stagger");
      this.ui.toast("The corruption is desperate. <b>Keep moving.</b>", "warn");
      this.audio.roar();
      this.hitstop = Math.max(this.hitstop, 0.08);
      this.player.mana = Math.min(this.player.maxMana, this.player.mana + Math.round(this.player.maxMana * 0.1));
      this.healPlayer(30, false);
      this.spawnEnemy("blightling", PLACES.arena.x + 9, PLACES.arena.z + 2);
      this.spawnEnemy("hound", PLACES.arena.x - 9, PLACES.arena.z + 4);
      this.later(() => { if (this.bossActive) this.terragorn.setMode("awake"); }, 900);
      this.ui.flash("#ffd0b0", 0.2, 500);
    }
  }

  /* ---------------- enemies ---------------- */
  spawnEnemy(type, x, z, regionId, opts = {}) {
    let char;
    if (type === "hound") char = createGloomHound();
    else if (type === "wisp") char = createThornWisp();
    else if (type === "fencrawler") char = createFenCrawler();
    else if (type === "ashwraith") char = createAshWraith();
    else if (type === "shardsentry") char = createShardSentry();
    else if (type === "frostling") char = createFrostling();
    else if (type === "revenant") char = createRevenant();
    else if (type === "ironwarden") char = createIronWarden();
    else if (type === "zenithguard") char = createZenithGuard();
    else char = createBlightling();
    this.world.batchModel(char.group);
    const base = ENEMIES[type] || ENEMIES.blightling;
    const region = REGIONS[regionId || regionAt(x, z)] || REGIONS.forest;
    const difficulty = this.difficultyDef();
    const trial = this.trialOf(region.id);
    // Difficulty is fixed per region: nothing scales with the player's level,
    // so levels and trained ranks are what carry you further out.
    char.group.position.set(x, heightAt(x, z), z);
    char.group.add(this.contactShadow(1.25));
    this.scene.add(char.group);
    const enemy = {
      char, type, region: region.id,
      hp: base.hp * region.hp * difficulty.hp * trial.hp, maxHp: base.hp * region.hp * difficulty.hp * trial.hp,
      damage: base.damage * region.dmg * trial.dmg * ENEMY_DAMAGE, speed: base.speed, radius: base.radius,
      armor: region.armor, trial: trial.id,
      xp: Math.round(base.xp * region.xp * trial.xp),
      starlight: Math.round(base.starlight * trial.loot), reach: base.reach,
      attackCd: 0.6 + Math.random() * 0.9, burn: 0, burnTick: 0, slow: 0, stun: 0,
      root: 0, dead: false, dying: 0, flash: 0, aggro: false, home: V(x, 0, z), strafe: Math.random() < 0.5 ? 1 : -1,
    };
    // Bounty elites: a bigger body, a gold mark and a harder hit. Each bounty
    // carries its own health so the fight lands at about nine good casts on
    // every road; the 1.65x fallback keeps the shape for any future elite.
    if (opts.elite) {
      // A keeper's health is built from two parts. Difficulty never lifts it
      // above the health written in its land, because the cast times do not
      // change: the full rise ran a Brave walk 3.5 s long. A trial keeps a
      // fifth of its own rise, so it still feels bigger: 8% more health on a
      // Trial and 16% on Nightmare, about two and four seconds of fight, on
      // top of the heavier blow and the better loot.
      const rise = Math.min(difficulty.hp, 1) * (1 + (trial.hp - 1) * 0.2);
      enemy.hp = enemy.maxHp = opts.hp
        ? Math.round(opts.hp * (opts.keeper ? rise : difficulty.hp * trial.hp))
        : Math.round(enemy.maxHp * 1.65);
      // A keeper hits hard enough to matter and soft enough to survive a long
      // fight. A journey bounty in the old lands keeps a sharper blow, but a
      // temper of its own now that every foe carries the extra lift.
      enemy.damage = Math.round(enemy.damage * (opts.keeper ? 1.2 : 1.3));
      enemy.xp = Math.round(enemy.xp * 3);
      enemy.starlight += 8;
      enemy.keeper = opts.keeper || null;
      enemy.radius *= 1.35;
      enemy.reach += 0.3;
      enemy.elite = true;
      enemy.journey = opts.journey;
      enemy.name = opts.name;
      char.group.scale.setScalar(1.45);
      enemy.mark = createEliteMark(char.height || 1.2);
      char.group.add(enemy.mark.group);
    }
    this.enemies.push(enemy);
    return enemy;
  }

  spawnEnemies() {
    this.clearEnemies();
    const bloomDefs = [
      ["blightling", "hound"],
      ["blightling", "wisp"],
      ["hound", "blightling"],
    ];
    PLACES.blooms.forEach((b, i) => {
      if (this.state.blooms[i]) return;
      bloomDefs[i].forEach((type, k) => {
        const a = (k / 2) * Math.PI * 2 + i * 0.8;
        const r = 5.8 + k * 1.0;
        this.spawnEnemy(type, b.x + Math.cos(a) * r, b.z + Math.sin(a) * r);
      });
    });
    this.spawnEnemy("hound", -38, -52);
    this.spawnEnemy("blightling", 42, -26);
    this.spawnEnemy("wisp", 14, -86);
    this.spawnEnemy("wisp", -36, -74);

    // Each outer region keeps its own pack, spawned at fixed difficulty.
    for (const id of OUTER_REGIONS) {
      const r = REGIONS[id];
      for (let i = 0; i < r.pack; i++) {
        const a = (i / r.pack) * Math.PI * 2 + Math.random() * 0.6;
        const rad = 16 + Math.random() * 28;
        const x = r.center.x + Math.cos(a) * rad;
        const z = r.center.z + Math.sin(a) * rad;
        this.spawnEnemy(r.enemies[i % r.enemies.length], x, z, id);
      }
    }
  }

  // Keep each region populated so an under-levelled mage can earn the levels
  // the next ward asks for instead of running out of enemies.
  updateRegionSpawns(dt) {
    // The forest keeps a roaming pack too, so forest contracts (Cull 20
    // blightlings) always have quarries to grind without emptying the wood.
    this.regionSpawnT.forest = (this.regionSpawnT.forest ?? 10) - dt;
    if (this.regionSpawnT.forest <= 0) {
      const alive = this.enemies.filter((e) => !e.dead && !e.dying && e.region === "forest" && !e.elite).length;
      const near = dist2(this.player.pos.x, this.player.pos.z, REGIONS.forest.center.x, REGIONS.forest.center.z) < REGIONS.forest.radius + 45;
      if (near && alive < 8) {
        this.regionSpawnT.forest = 6;
        const roster = ["blightling", "blightling", "hound", "blightling", "wisp"];
        const wanted = this.trackedKillTarget("forest");
        const type = wanted && Math.random() < 0.65 ? wanted : roster[Math.floor(Math.random() * roster.length)];
        for (let attempt = 0; attempt < 8; attempt++) {
          const a = Math.random() * Math.PI * 2;
          const rad = 26 + Math.random() * 44;
          const x = REGIONS.forest.center.x + Math.cos(a) * rad;
          const z = REGIONS.forest.center.z + Math.sin(a) * rad;
          if (dist2(x, z, this.player.pos.x, this.player.pos.z) < 24) continue;
          if (dist2(x, z, PLACES.shrine.x, PLACES.shrine.z) < 24) continue;
          if (regionAt(x, z) !== "forest") continue;
          this.spawnEnemy(type, x, z, "forest");
          break;
        }
      } else {
        this.regionSpawnT.forest = 5;
      }
    }
    for (const id of OUTER_REGIONS) {
      const r = REGIONS[id];
      this.regionSpawnT[id] = (this.regionSpawnT[id] ?? 10) - dt;
      if (this.regionSpawnT[id] > 0) continue;
      const alive = this.enemies.filter((e) => !e.dead && !e.dying && e.region === id).length;
      const dx = this.player.pos.x - r.center.x;
      const dz = this.player.pos.z - r.center.z;
      const near = Math.hypot(dx, dz) < r.radius + 45;
      if (!near || alive >= r.pack) continue;
      this.regionSpawnT[id] = 8;
      const wanted = this.trackedKillTarget(id);
      for (let attempt = 0; attempt < 6; attempt++) {
        const a = Math.random() * Math.PI * 2;
        const rad = 20 + Math.random() * 26;
        const x = r.center.x + Math.cos(a) * rad;
        const z = r.center.z + Math.sin(a) * rad;
        if (dist2(x, z, this.player.pos.x, this.player.pos.z) < 22) continue;
        const base = r.enemies[Math.floor(Math.random() * r.enemies.length)];
        const type = wanted && Math.random() < 0.6 ? wanted : base;
        this.spawnEnemy(type, x, z, id);
        break;
      }
    }
  }

  // If a kill contract is tracked in this land, its quarry spawns more often,
  // so a 20-kill grind never waits on a lucky dice roll.
  trackedKillTarget(regionId) {
    const id = this.state?.trackedContract;
    const c = id ? this.contractOf(id) : null;
    if (!c || c.region !== regionId || !this.contractOpen(c) || c.goal.type !== "kill") return null;
    return this.contractState(c.id).done ? null : c.goal.enemy;
  }

  // Keeps the Journeys button lit while any contract waits to be claimed.
  syncReadyBadge() {
    if (!this.ui.setJourneyBadge) return;
    this.ui.setJourneyBadge(CONTRACTS.filter((c) => this.contractOpen(c) && this.contractState(c.id).done).length);
  }

  rankOf(id) {
    return (this.state.ranks && this.state.ranks[id]) || 1;
  }

  rankPower(id) {
    const i = Math.min(SPELL_RANKS.power.length - 1, this.rankOf(id) - 1);
    return SPELL_RANKS.power[i];
  }

  syncRanks() {
    const active = this.state.loadout[0];
    if (this.mage && this.mage.setRankGlow) this.mage.setRankGlow(this.rankOf(active));
  }

  // Settle the sky, fog and HUD on the region the player is standing in.
  syncRegion() {
    const def = REGIONS[regionAt(this.player.pos.x, this.player.pos.z)] || REGIONS.forest;
    this.region = def.id;
    this.applyRegionLook(def, 1);
    this.ui.setArea(def.name, def.subtitle);
    this.syncDifficultyBadge();
  }

  // Blend the palette toward a region. k = 1 snaps it.
  applyRegionLook(def, k) {
    const c = this.envColors[def.id];
    if (!c) return;
    this.scene.fog.color.lerp(c.fog, k);
    if (this.scene.background && this.scene.background.lerp) this.scene.background.lerp(c.sky, k);
    this.hemi.color.lerp(c.hemiSky, k);
    this.hemi.groundColor.lerp(c.hemiGround, k);
    this.sun.color.lerp(c.sun, k);
    this.sun.intensity += (def.sunI - this.sun.intensity) * k;
    this.scene.fog.density += (def.fogDensity - this.scene.fog.density) * k;
    const u = this.world.sky && this.world.sky.material.uniforms;
    if (u) { u.top.value.lerp(c.top, k); u.mid.value.lerp(c.mid, k); u.bottom.value.lerp(c.bottom, k); }
    if (this.world.sunSprite) {
      this.world.sunSprite.material.color.lerp(c.sun, k);
      this.world.sunSprite.material.opacity += (def.sunOpacity - this.world.sunSprite.material.opacity) * k;
    }
  }

  updateEnvironment(dt) {
    const id = regionAt(this.player.pos.x, this.player.pos.z);
    if (id !== this.region) {
      const def = REGIONS[id] || REGIONS.forest;
      this.region = def.id;
      this.ui.setArea(def.name, def.subtitle);
      this.syncDifficultyBadge();
      this.ensureTrackedContract(def.id);
      this.ui.toast(`<b>${def.name}</b> · ${def.subtitle}${def.entry ? `<br><span class="toast-sub">${def.entry}</span>` : ""}`, "arcane");
      this.audio.ui();
      this.refreshJourneyUi();
      this.updateQuest();
    }
    this.applyRegionLook(REGIONS[this.region] || REGIONS.forest, Math.min(1, dt * 1.6));
  }

  clearEnemies() {
    for (const e of this.enemies) {
      this.scene.remove(e.char.group);
      e.char.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    }
    this.enemies = [];
    // The keepers went with them, so the next scene must spawn them again.
    this.keepers = {};
  }

  // A trader's counter keeps a patch of calm: no fight starts within reach of
  // the stall, so a bag can be sorted without a wisp at your ear.
  nearStall(pad = 6.5) {
    for (const s of SHOPS) {
      if (dist2(this.player.pos.x, this.player.pos.z, s.x, s.z) < pad) return true;
    }
    return false;
  }

  updateEnemy(e, dt) {
    if (e.dying > 0) {
      e.dying -= dt;
      const k = Math.max(0, e.dying / 0.55);
      e.char.group.scale.setScalar(k * 0.9 + 0.1);
      e.char.group.position.y -= dt * 0.9;
      if (e.dying <= 0) {
        this.scene.remove(e.char.group);
        const idx = this.enemies.indexOf(e);
        if (idx >= 0) this.enemies.splice(idx, 1);
      }
      return;
    }
    if (e.dead) return;
    const pos = e.char.group.position;
    const dx = this.player.pos.x - pos.x;
    const dz = this.player.pos.z - pos.z;
    const dist = Math.hypot(dx, dz);
    // Far foes are tiny specks in the fog. Hide them until the mage comes near.
    e.char.group.visible = dist < 90;
    e.attackCd = Math.max(0, e.attackCd - dt);
    e.flash = Math.max(0, e.flash - dt);
    e.wobble = (e.wobble || Math.random() * 6) + dt;
    if (e.mark) e.mark.tick(dt, e.wobble);
    if (e.burn > 0) {
      e.burn -= dt;
      e.burnTick += dt;
      if (e.burnTick >= 0.55) {
        e.burnTick = 0;
        this.damageEnemy(e, 4, { color: 0xff8a4c, silent: true });
        if (e.dead) return;
      }
    }
    if (e.wind > 0) e.wind = Math.max(0, e.wind - dt);
    if (e.slow > 0) e.slow -= dt;
    if (e.stun > 0) { e.stun -= dt; e.char.update(dt, false); return; }
    if (e.root > 0) { e.root -= dt; e.char.update(dt, false); return; }
    const homeDist = Math.hypot(pos.x - e.home.x, pos.z - e.home.z);
    const shrineDist = Math.hypot(this.player.pos.x - PLACES.shrine.x, this.player.pos.z - PLACES.shrine.z);
    const safeZone = shrineDist < 12.5 || this.nearStall();
    const inAggroRange = dist <= ENEMY_AGGRO_RANGE;
    // An enemy notices the mage only when the mage is close enough and in
    // clear sight. Once aggro is set, it stays set until the mage leaves the
    // aggro range or reaches a safe place.
    if (!e.aggro && inAggroRange && !safeZone && !this.sightBlocked(pos, this.player.pos)) {
      e.aggro = true;
    }
    if (safeZone || !inAggroRange || homeDist > ENEMY_LEASH_RANGE) {
      e.aggro = false;
      // retreat to their patch instead of chasing the player through the safe glade
      if (homeDist > 1.4) {
        const step = Math.min(homeDist, e.speed * 0.55 * dt);
        pos.x += ((e.home.x - pos.x) / homeDist) * step;
        pos.z += ((e.home.z - pos.z) / homeDist) * step;
        pos.y = heightAt(pos.x, pos.z);
      }
      e.char.update(dt, false);
      return;
    }
    if (!e.aggro) {
      // Out of sight and not yet alerted: stay near the patch and do not chase.
      if (homeDist > 1.4) {
        const step = Math.min(homeDist, e.speed * 0.55 * dt);
        pos.x += ((e.home.x - pos.x) / homeDist) * step;
        pos.z += ((e.home.z - pos.z) / homeDist) * step;
        pos.y = heightAt(pos.x, pos.z);
      }
      e.char.update(dt, false);
      return;
    }
    // A keeper slams the ground now and then: a wide red ring, then a second
    // to step out of it.
    if (e.keeper) {
      e.slamCd = (e.slamCd === undefined ? 5.5 : e.slamCd) - dt;
      if (e.slamCd <= 0 && dist < 11 && !(e.wind > 0)) {
        e.slamCd = 8;
        const spot = this.player.pos.clone();
        this.fx.ring(spot.clone().setY(heightAt(spot.x, spot.z) + 0.12), 0xff5a3c, 4.4, 1.2);
        this.audio.tell(e.type);
        this.later(() => {
          if (e.dead || e.dying || this.mode !== "play") return;
          const d = Math.hypot(this.player.pos.x - spot.x, this.player.pos.z - spot.z);
          // The slam is the keeper's big beat, not a one-blow kill: 1.2x its hit.
          if (d < 4.4) this.hurtPlayer(Math.round(e.damage * 1.2), spot);
          this.fx.impact(spot.clone().setY(heightAt(spot.x, spot.z) + 0.2), 0xff8a4c, 2.4);
          this.shake(0.45, 0.3);
        }, 1200);
      }
    }
    const slowFactor = e.slow > 0 ? 0.5 : 1;
    let moving = false;
    const casters = {
      wisp: { keep: 9, colour: 0xc07cd8, cd: 2.3, at: 1.1, spell: "shadow" },
      ashwraith: { keep: 11, colour: 0xff8a4c, cd: 2.5, at: 1.45, spell: "fire" },
      revenant: { keep: 10, colour: 0x8fd8c8, cd: 2.4, at: 1.4, spell: "water" },
      zenithguard: { keep: 11, colour: 0xffe3a0, cd: 2.6, at: 1.7, spell: "light" },
    }[e.type];
    if (casters) {
      // Casters hold a ring of distance and throw something. The court archers
      // and the zenith guard belong here too, so they shoot instead of reaching
      // across ten paces with a melee blow.
      const targetDist = casters.keep;
      const dir = dist > 0.01 ? V(dx / dist, 0, dz / dist) : V();
      if (dist < targetDist - 1.5) pos.addScaledVector(dir, -e.speed * slowFactor * dt);
      else if (dist > targetDist + 2) pos.addScaledVector(dir, e.speed * slowFactor * dt);
      // drift sideways so they are not a straight line to walk at
      pos.x += (-dz / (dist || 1)) * Math.sin((e.wobble || 0) * 1.3) * 0.55 * dt;
      pos.z += (dx / (dist || 1)) * Math.sin((e.wobble || 0) * 1.3) * 0.55 * dt;
      pos.y = heightAt(pos.x, pos.z);
      if (dist < 18 && e.attackCd <= 0) {
        // A bolt is telegraphed: the ring marks where it starts, and the shot
        // leaves after the ring, so a dodge has a fair window.
        e.attackCd = e.elite ? casters.cd + 0.6 : casters.cd;
        this.fx.ring(pos.clone().setY(pos.y + 0.1), casters.colour, 1.3, 0.42);
        this.audio.tell(e.type);
        this.later(() => {
          if (e.dead || e.dying || this.mode !== "play") return;
          const from = e.char.group.position.clone().add(V(0, casters.at, 0));
          this.spawnEnemyProjectile(from, this.player.pos.clone().add(V(0, 1.0, 0)), casters.colour, e.damage);
          this.audio.cast(casters.spell);
        }, 400);
      }
      moving = dist > 2;
    } else {
      const dir = dist > 0.01 ? V(dx / dist, 0, dz / dist) : V();
      // A foe holds its ground while a strike winds up, so the ring it drew is
      // where the blow will land.
      if (dist > e.reach * 0.85 && !(e.wind > 0)) {
        pos.addScaledVector(dir, e.speed * slowFactor * dt);
        moving = true;
      } else if (e.attackCd <= 0 && !(e.wind > 0)) {
        // Telegraph the strike so a dodge has a real window. An elite winds up
        // longer and glows wider, so its hit is readable from the gold mark.
        const wind = e.elite ? 640 : 460;
        const ringR = (e.elite ? 1.8 : e.type === "hound" ? 1.3 : 1.1);
        const spot = pos.clone();
        e.wind = wind / 1000;
        e.attackCd = e.elite ? 2.3 : e.type === "hound" ? 2.1 : 1.6;
        this.fx.ring(spot.clone().setY(spot.y + 0.08), e.elite ? 0xffd27a : 0xffc07a, ringR, wind / 1000 + 0.05);
        this.audio.tell(e.type);
        this.later(() => {
          const d2 = Math.hypot(this.player.pos.x - spot.x, this.player.pos.z - spot.z);
          if (!e.dead && this.mode === "play" && d2 <= e.reach + 0.9) this.hurtPlayer(e.damage, spot);
        }, wind);
      }
      if (e.type === "hound" && dist > 4 && dist < 12) {
        pos.x += (-dz / (dist || 1)) * e.strafe * 0.5 * dt;
        pos.z += (dx / (dist || 1)) * e.strafe * 0.5 * dt;
      }
      // Crawlers skitter side to side on the way in; harder to backpedal from.
      if (e.type === "fencrawler" && dist > 2.6) {
        const weave = Math.sin((e.wobble || 0) * 3.4 + e.strafe) * 0.85;
        pos.x += (-dz / (dist || 1)) * weave * dt;
        pos.z += (dx / (dist || 1)) * weave * dt;
      }
      this.world.resolveCollisions(pos, e.radius);
      pos.y = heightAt(pos.x, pos.z);
    }
    // face the player
    const rot = Math.atan2(dx, dz);
    e.char.group.rotation.y += Math.atan2(Math.sin(rot - e.char.group.rotation.y), Math.cos(rot - e.char.group.rotation.y)) * Math.min(1, dt * 7);
    e.char.update(dt, moving);
  }

  spawnEnemyProjectile(from, to, color, damage) {
    const group = new THREE.Group();
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18, 1), new THREE.MeshBasicMaterial({ color }));
    group.add(core);
    this.scene.add(group);
    const dir = to.clone().sub(from).normalize();
    this.enemyProjectiles.push({
      group, pos: from.clone(), prev: from.clone(), dir, speed: 13, damage, color, life: 4,
    });
  }

  updateEnemyProjectiles(dt) {
    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const p = this.enemyProjectiles[i];
      p.prev.copy(p.pos);
      p.pos.addScaledVector(p.dir, p.speed * dt);
      p.group.position.copy(p.pos);
      p.life -= dt;
      this.fx.streak(p.prev, p.pos, p.color, 0.06, 0.14);
      const center = this.player.pos.clone().add(V(0, 1.0, 0));
      if (center.distanceTo(p.pos) < 1.0) {
        this.hurtPlayer(p.damage, p.pos);
        this.scene.remove(p.group);
        p.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
        this.enemyProjectiles.splice(i, 1);
        continue;
      }
      if (p.life <= 0 || p.pos.y <= heightAt(p.pos.x, p.pos.z) + 0.1) {
        this.fx.impact(V(p.pos.x, heightAt(p.pos.x, p.pos.z) + 0.1, p.pos.z), p.color, 0.6);
        this.scene.remove(p.group);
        p.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
        this.enemyProjectiles.splice(i, 1);
      }
    }
  }

  /* ---------------- zones / orbits ---------------- */
  spawnZone(pos, radius, duration, dmg, opts = {}) {
    const zone = {
      pos: pos.clone(), radius, duration, dmg, color: opts.color ?? 0xffffff,
      tick: opts.tick ?? 0.75, tickT: 0, t: 0, pull: opts.pull || 0, slow: opts.slow || 0,
    };
    this.zones.push(zone);
    return zone;
  }

  updateZones(dt) {
    for (let i = this.zones.length - 1; i >= 0; i--) {
      const z = this.zones[i];
      z.t += dt;
      z.tickT += dt;
      if (z.pull) {
        for (const t of this.combatTargets()) {
          if (t.kind !== "enemy") continue;
          const d = t.pos.distanceTo(z.pos);
          if (d < z.radius * 1.4 && d > 0.5) {
            const dir = z.pos.clone().sub(t.pos).setY(0).normalize();
            t.ref.char.group.position.addScaledVector(dir, z.pull * dt);
          }
        }
      }
      if (z.tickT >= z.tick) {
        z.tickT = 0;
        this.damageInRadius(z.pos, z.radius, z.dmg, { color: z.color, slow: z.slow, silent: false });
        this.fx.ring(z.pos, z.color, z.radius * 0.8, 0.4);
      }
      if (z.t >= z.duration) this.zones.splice(i, 1);
    }
  }

  updateOrbits(dt) {
    for (let i = this.orbits.length - 1; i >= 0; i--) {
      const o = this.orbits[i];
      if (!o.handle || o.handle.dead) { this.orbits.splice(i, 1); continue; }
      o.tick += dt;
      if (o.tick >= 0.45) {
        o.tick = 0;
        const points = o.handle.hitPoints();
        for (const t of this.combatTargets()) {
          if (points.some((p) => p.distanceTo(t.pos) < 1.5 + t.radius)) {
            if (t.kind === "boss") this.hitBoss(o.power, { color: o.color });
            else this.damageEnemy(t.ref, o.power, { color: o.color, silent: true });
            this.fx.burst(t.pos, o.color, 8, 3, 0.16);
          }
        }
      }
    }
  }

  /* ---------------- wolf companion ---------------- */
  spawnWolf(atDen = false) {
    if (this.wolf) return;
    this.wolf = createSpiritWolf();
    const p = atDen
      ? V(PLACES.wolfDen.x, heightAt(PLACES.wolfDen.x, PLACES.wolfDen.z), PLACES.wolfDen.z)
      : this.player.pos.clone().add(V(-2, 0, -2));
    this.wolf.group.position.copy(p);
    this.scene.add(this.wolf.group);
    this.ui.setCompanion("Spirit Wolf", "#7fe2ee");
  }

  clearWolf() {
    if (this.wolf) {
      this.scene.remove(this.wolf.group);
      this.wolf = null;
    }
  }

  updateWolf(dt) {
    if (!this.wolf) return;
    const g = this.wolf.group;
    const p = this.player.pos;
    const near = this.enemies.filter((e) => !e.dead && !e.dying)
      .map((e) => ({ e, d: e.char.group.position.distanceTo(p) }))
      .filter((x) => x.d < 11)
      .sort((a, b) => a.d - b.d)[0];
    let target;
    if (near) {
      target = near.e.char.group.position.clone();
      const dx = target.x - p.x, dz = target.z - p.z;
      this.wolf.attackCd = (this.wolf.attackCd || 0) - dt;
      if (this.wolf.attackCd <= 0 && g.position.distanceTo(near.e.char.group.position) < 3.2) {
        this.wolf.attackCd = 2.1;
        this.damageEnemy(near.e, 11, { color: 0x8ff0dc });
        this.fx.streak(g.position.clone().add(V(0, 0.6, 0)), near.e.char.group.position.clone().add(V(0, 0.6, 0)), 0x8ff0dc, 0.1, 0.3);
        this.audio.hit();
      }
    } else {
      const behind = V(-Math.sin(this.player.rot) * 1.8, 0, -Math.cos(this.player.rot) * 1.8);
      target = p.clone().add(behind).add(V(1.4, 0, 0));
    }
    const to = target.clone().sub(g.position);
    to.y = 0;
    const dist = to.length();
    if (dist > 0.4) {
      const speed = dist > 6 ? 10 : 6;
      to.normalize();
      g.position.addScaledVector(to, Math.min(dist, speed * dt));
      g.rotation.y = Math.atan2(to.x, to.z);
    }
    g.position.y = heightAt(g.position.x, g.position.z) + 0.04;
    this.wolf.update(dt, dist > 0.5);
  }

  /* ---------------- interactions ---------------- */
  updateInteractions() {
    if (this.channel) { this.hover = null; return; }
    const p = this.player.pos;
    const options = [];
    const add = (dist, type, label, data = null, key = "E", pos = null) => options.push({ dist, type, label, data, key, pos });
    const at = (x, z, h) => V(x, heightAt(x, z) + h, z);

    const dMaren = dist2(p.x, p.z, PLACES.maren.x, PLACES.maren.z);
    if (dMaren < 4.4) add(dMaren, "maren", this.state.metMaren ? "Speak with Elder Maren" : INTERACT.maren, null, "E", at(PLACES.maren.x, PLACES.maren.z, 1.4));

    this.world.blooms.forEach((b, i) => {
      if (b.cleansed) return;
      const d = dist2(p.x, p.z, b.place.x, b.place.z);
      if (d < 7) add(d, "bloom", INTERACT.bloom, { bloom: b, index: i }, "E", at(b.place.x, b.place.z, 1.0));
    });

    if (!this.world.bramblesBurned) {
      const d = dist2(p.x, p.z, PLACES.brambles.x, PLACES.brambles.z);
      if (d < 6.2) add(d, "brambles", INTERACT.brambles, null, "E", at(PLACES.brambles.x, PLACES.brambles.z, 0.9));
    } else if (!this.state.wolf) {
      const d = dist2(p.x, p.z, PLACES.wolfDen.x, PLACES.wolfDen.z);
      if (d < 4.5) add(d, "wolf", INTERACT.wolf, null, "E", at(PLACES.wolfDen.x, PLACES.wolfDen.z, 0.8));
    }

    if (!this.state.gateOpen) {
      const d = dist2(p.x, p.z, PLACES.gate.x, PLACES.gate.z);
      if (d < 9) {
        const open = this.state.blooms.every(Boolean);
        add(d, open ? "gate" : "gateSealed", open ? INTERACT.gate : "The gate is sealed by corruption", null, open ? "E" : "—", at(PLACES.gate.x, PLACES.gate.z, 2.4));
      }
    }

    if (!this.state.vaultOpen && this.state.elements.includes("earth")) {
      const d = dist2(p.x, p.z, PLACES.vault.x, PLACES.vault.z);
      if (d < 5.2) add(d, "vault", INTERACT.vault, null, "E", at(PLACES.vault.x, PLACES.vault.z, 1.2));
    }
    if (this.state.vaultOpen && !this.state.relic) {
      const d = dist2(p.x, p.z, PLACES.relic.x, PLACES.relic.z);
      if (d < 4.6) add(d, "relic", INTERACT.relic, null, "E", at(PLACES.relic.x, PLACES.relic.z, 1.2));
    }
    if (this.state.bossDefeated && !this.state.restored) {
      const core = this.terragorn.group.position;
      const d = dist2(p.x, p.z, core.x, core.z);
      if (d < 10) add(d, "core", INTERACT.core, null, "E", V(core.x, core.y + 1.6, core.z));
    }
    const dShrine = dist2(p.x, p.z, PLACES.shrine.x, PLACES.shrine.z - 6.2);
    if (dShrine < 4.6) {
      // Say what an offering costs and what it gives before the key is pressed.
      const taken = (this.state.blessings && this.state.blessings.hp) || 0;
      const gift = taken >= 5 ? INTERACT.shrine : `Offer ${blessingCost(taken)} crystals · +8 max health`;
      add(dShrine, "shrine", gift, null, "E", at(PLACES.shrine.x, PLACES.shrine.z - 6.2, 1.3));
    }

    // Region wards: the gates only open for a mage who has done the levels.
    for (const id of OUTER_REGIONS) {
      const r = REGIONS[id];
      const gate = this.world.regionGates && this.world.regionGates[id];
      if (!r.ward || !gate || gate.open) continue;
      const d = dist2(p.x, p.z, r.ward.x, r.ward.z);
      if (d < 9) {
        const ok = this.state.level >= r.reqLevel;
        add(d, `ward:${id}`, ok ? `Unseal the way to ${r.name}` : `${r.name} · level ${r.reqLevel} (you ${this.state.level}, ${r.reqLevel - this.state.level} to go)`, { id }, ok ? "E" : "—", at(r.ward.x, r.ward.z, 2.2));
      }
    }

    // Trading posts, one to a region.
    for (const shop of SHOPS) {
      const d = dist2(p.x, p.z, shop.x, shop.z);
      if (d < 6.2) add(d, `shop:${shop.id}`, `Shop · ${shop.name}`, { id: shop.id }, "E", at(shop.x, shop.z, 1.3));
    }

    // Treasure chests, until the lid is open.
    for (const chest of CHESTS) {
      if (this.state.chests?.[chest.id]) continue;
      const d = dist2(p.x, p.z, chest.x, chest.z);
      if (d < 3.6) add(d, `chest:${chest.id}`, "Open the chest", { id: chest.id }, "E", at(chest.x, chest.z, 0.7));
    }

    // Items dropped from the bag wait on the ground until they are picked up.
    for (const d of this.state.dropped || []) {
      const it = ITEMS[d.id];
      if (!it) continue;
      const dd = dist2(p.x, p.z, d.x, d.z);
      if (dd < 3.4) add(dd, "dropped", `Pick up ${it.name}`, { drop: d }, "E", V(d.x, heightAt(d.x, d.z) + 0.55, d.z));
    }

    // Gathering nodes stand last in line: a chest or a trader at your elbow
    // is always the more useful answer.
    const node = this.nodeNear();
    if (node) {
      const kind = NODE_KINDS[node.kind];
      const d = dist2(p.x, p.z, node.x, node.z);
      add(d + 3, "node", kind ? kind.verb : "Gather", { node }, "E", at(node.x, node.z, 0.6));
    } else {
      const back = this.nodeRegrowing();
      if (back) add(3.4, "nodeBack", `Grows back in ${Math.ceil(back.regrow)} s`, null, "—", at(back.x, back.z, 0.6));
    }

    options.sort((a, b) => a.dist - b.dist);
    const best = options[0] || null;
    this.near = best;
    this.hover = this.pickHover(options);
    this.markNode();
    const shown = this.hover || best;
    if (!shown) {
      this.ui.setPrompt(null);
      this.lastPrompt = "";
      return;
    }
    const key = `${shown.type}:${shown.label}:${this.hover ? "click" : shown.key}`;
    if (key !== this.lastPrompt) {
      this.lastPrompt = key;
      this.ui.setPrompt(this.hover ? "Click" : shown.key, shown.label);
    }
  }

  // The interaction point under the cursor, or under the crosshair when the
  // mouse is captured. Only points close enough to use are offered.
  pickHover(options) {
    if (!options.length || !this.camera) return null;
    if (!this.pointerLocked && this.mouse.overUi) return null;
    const mx = this.pointerLocked ? window.innerWidth / 2 : this.mouse.x;
    const my = this.pointerLocked ? window.innerHeight / 2 : this.mouse.y;
    const v = V();
    let best = null;
    let bestD = 52;
    for (const o of options) {
      if (!o.pos) continue;
      v.copy(o.pos).project(this.camera);
      if (v.z > 1) continue;
      const sx = (v.x * 0.5 + 0.5) * window.innerWidth;
      const sy = (-v.y * 0.5 + 0.5) * window.innerHeight;
      const d = Math.hypot(sx - mx, sy - my);
      if (d < bestD) { bestD = d; best = o; }
    }
    return best;
  }

  // A ring on the ground marks the nearest gather node, and the node under the
  // cursor lifts and brightens so it is clear what a click will pick.
  markNode() {
    const p = this.player.pos;
    let nearest = null;
    let nd = 14;
    for (const n of this.world.nodes || []) {
      if (!n.alive) continue;
      const d = dist2(p.x, p.z, n.x, n.z);
      if (d < nd) { nd = d; nearest = n; }
    }
    const marker = this.world.nodeMarker;
    if (marker) {
      if (nearest) {
        marker.visible = true;
        marker.position.set(nearest.x, heightAt(nearest.x, nearest.z) + 0.07, nearest.z);
        marker.material.opacity = this.hoverNode === nearest ? 0.8 : 0.4;
      } else {
        marker.visible = false;
      }
    }
    const node = this.hover && this.hover.type === "node" ? this.hover.data.node : null;
    if (this.hoverNode && this.hoverNode !== node) {
      this.hoverNode.mesh.scale.setScalar(1);
      this.hoverNode.glow.scale.setScalar(2.2);
    }
    if (node) {
      node.mesh.scale.setScalar(1.16);
      node.glow.scale.setScalar(2.9);
    }
    this.hoverNode = node;
  }

  interact(target = this.hover || this.near) {
    if (this.mode !== "play" || !target) return;
    const n = target;
    if (n.type === "gateSealed") { this.ui.toast("The gate is sealed. <b>Cleanse all three blooms.</b>", "warn"); this.audio.deny(); return; }
    switch (n.type) {
      case "maren": this.talkMaren(); break;
      case "bloom": this.startChannel(n.data); break;
      case "brambles": this.burnBrambles(); break;
      case "wolf": this.freeWolf(); break;
      case "gate": this.openGate(); break;
      case "vault": this.openVault(); break;
      case "relic": this.takeRelic(); break;
      case "core": this.startRestoration(); break;
      case "shrine": this.restAtShrine(); break;
      case "chest": this.openChest(n.data.id); break;
      case "dropped": this.pickUpDropped(n.data.drop); break;
      case "node": this.gatherNode(n.data.node); break;
      default:
        if (typeof n.type === "string" && n.type.startsWith("ward:")) this.openRegionGate(n.data.id);
        else if (typeof n.type === "string" && n.type.startsWith("shop:")) this.openShop(n.data.id);
        else if (typeof n.type === "string" && n.type.startsWith("chest:")) this.openChest(n.data.id);
        break;
    }
  }

  startChannel({ bloom, index }) {
    if (this.channel) return;
    this.channel = { t: 0, dur: 1.45, bloom, index };
    this.fx.zone(V(bloom.place.x, heightAt(bloom.place.x, bloom.place.z) + 0.1, bloom.place.z), 0x9fe8b0, 4, 1.6, 0xfff0c0);
    this.ui.setPrompt("E", "Cleansing · 0%");
    this.audio.cast("earth");
  }

  updateChannel(dt) {
    if (!this.channel) return;
    this.channel.t += dt;
    const c = this.channel;
    const d = dist2(this.player.pos.x, this.player.pos.z, c.bloom.place.x, c.bloom.place.z);
    if (d > 8) { this.cancelChannel("The cleansing fades."); return; }
    if (c.t >= c.dur) {
      const bloom = c.bloom;
      this.channel = null;
      this.cleanseBloom(bloom);
    } else {
      this.ui.setPrompt("E", `Cleansing · ${Math.round((c.t / c.dur) * 100)}%`);
    }
  }

  cancelChannel(message) {
    if (!this.channel) return;
    this.channel = null;
    this.ui.setPrompt(null);
    this.lastPrompt = "";
    if (message) this.ui.toast(message, "warn");
  }

  cleanseBloom(bloom) {
    if (!bloom || bloom.cleansed) return;
    if (!this.world.cleanseBloom(bloom.index)) return;
    this.state.blooms[bloom.index] = true;
    const pos = bloom.root.position.clone().setY(bloom.root.position.y + 1.2);
    this.ui.flash("#eeffe2", 0.3, 600);
    this.fx.nova(pos, 0x9fe8b0, 8, 0xfff3c8);
    this.fx.heal(pos, 0xd8ffd0, 3.4);
    this.fx.pillar(pos, 0xd8ffd0, 9, 2.4);
    this.audio.restore();
    this.shake(0.22, 0.3);
    for (const e of [...this.enemies]) {
      if (e.char.group.position.distanceTo(pos) < 11) {
        this.fx.impact(e.char.group.position.clone().add(V(0, 0.6, 0)), 0x9fe8b0, 0.9);
        this.killEnemy(e, true);
      }
    }
    this.addXp(45);
    this.state.crystals += 4;
    this.healPlayer(25, false);
    this.player.mana = Math.min(this.player.maxMana, this.player.mana + 25);
    this.player.stamina = 100;
    const n = this.state.blooms.filter(Boolean).length;
    if (n >= 3) {
      this.setStage(2);
      this.ui.toast("<b>Bloom cleansed.</b> All three are quiet. The sanctum gate has awakened.", "arcane");
    } else {
      this.ui.toast(`<b>Bloom cleansed.</b> The roots breathe easier. ${n} / 3`, "arcane");
    }
    this.updateVitals();
    this.save();
  }

  burnBrambles() {
    if (!this.world.burnBrambles()) return;
    this.state.brambles = true;
    const pos = V(PLACES.brambles.x, heightAt(PLACES.brambles.x, PLACES.brambles.z) + 1.4, PLACES.brambles.z);
    this.fx.nova(pos, 0xff9a55, 7, 0xffd0a0);
    this.fx.burst(pos, 0xff7a40, 34, 7, 0.28);
    this.audio.boom();
    this.shake(0.4, 0.5);
    this.addXp(28);
    this.state.crystals += 3;
    this.ui.toast("The black brambles burn away. <b>Something is waiting inside.</b>", "warn");
    this.updateVitals();
    this.save();
  }

  freeWolf() {
    if (!this.state.brambles || this.state.wolf) return;
    this.state.wolf = true;
    this.addBestiary("wolf");
    this.spawnWolf(true);
    this.addXp(40);
    this.state.crystals += 5;
    this.fx.heal(V(PLACES.wolfDen.x, heightAt(PLACES.wolfDen.x, PLACES.wolfDen.z) + 0.6, PLACES.wolfDen.z), 0x8ff0dc, 3);
    this.fx.pillar(V(PLACES.wolfDen.x, heightAt(PLACES.wolfDen.x, PLACES.wolfDen.z), PLACES.wolfDen.z), 0x8ff0dc, 6, 2);
    this.audio.pickup();
    this.ui.toast(STORY.companion[0], "arcane");
    this.updateVitals();
    this.save();
  }

  openGate() {
    if (!this.state.blooms.every(Boolean)) {
      this.ui.toast("The gate is sealed. <b>Cleanse all three blooms.</b>", "warn");
      this.audio.deny();
      return;
    }
    if (!this.world.openGate()) return;
    this.state.gateOpen = true;
    const pos = V(PLACES.gate.x, heightAt(PLACES.gate.x, PLACES.gate.z) + 5, PLACES.gate.z);
    this.fx.nova(pos, 0xd8ffe0, 12, 0xbfffd0);
    this.fx.pillar(V(PLACES.gate.x, heightAt(PLACES.gate.x, PLACES.gate.z), PLACES.gate.z), 0xd8ffe0, 12, 2.6);
    this.ui.flash("#e8fff0", 0.35, 700);
    this.audio.portal();
    this.shake(0.3, 0.4);
    this.setStage(3);
    this.ui.toast("The Sunken Sanctum opens. <b>Terragorn is inside.</b>", "arcane");
    this.save();
  }

  openVault() {
    if (!this.state.elements.includes("earth")) {
      this.ui.toast("The rune is asleep. <b>Only the Deep Root can wake it.</b>", "warn");
      this.audio.deny();
      return;
    }
    if (!this.world.openVault()) return;
    this.state.vaultOpen = true;
    const pos = V(PLACES.vault.x, heightAt(PLACES.vault.x, PLACES.vault.z) + 2.5, PLACES.vault.z);
    this.fx.ring(pos, 0xbfe8a0, 5, 0.8, true);
    this.fx.nova(pos, 0xbfe8a0, 6, 0xe8ffd0);
    this.audio.portal();
    this.ui.toast(STORY.vault[0], "arcane");
    this.save();
  }

  takeRelic() {
    if (!this.state.vaultOpen || this.state.relic) return;
    this.state.relic = true;
    this.world.relicSeed.visible = false;
    this.world.relicGlow.visible = false;
    this.state.crystals += 10;
    this.addLore("terragorn");
    this.addXp(60);
    this.fx.heal(V(PLACES.relic.x, heightAt(PLACES.relic.x, PLACES.relic.z) + 1.2, PLACES.relic.z), 0xd8ffc0, 2.5);
    this.audio.pickup();
    this.ui.toast("You take the <b>Heart of the Forest</b>. It is warm, and it is listening.", "arcane");
    this.updateVitals();
    this.save();
  }

  restAtShrine() {
    this.healPlayer(this.player.maxHp, false);
    this.player.mana = this.player.maxMana;
    this.player.stamina = 100;
    this.player.burn = 0;
    this.player.burnTick = 0;
    this.player.invuln = Math.max(this.player.invuln, 1.2);
    this.fx.heal(this.player.pos.clone().add(V(0, 0.4, 0)), 0xbfffb0, 3);
    this.fx.ring(this.player.pos, 0xd8ffd0, 3.4, 0.7);
    this.audio.pickup();
    this.ui.toast("The glade mends you. <b>Health and mana restored.</b>");
    this.updateVitals();
    this.save();
  }

  /* ---------------- boss ---------------- */
  startBossFight() {
    if (this.bossAwakened) return;
    this.bossAwakened = true;
    this.bossActive = false;
    this.mode = "cinematic";
    this.ui.setPrompt(null);
    this.ui.showReticle(false);
    this.ui.showHUD(false);
    this.ui.letterbox(true);
    this.world.setArenaBarrier(true);
    this.audio.roar();
    this.shake(0.7, 1.2);
    const startCam = this.camera.position.clone();
    const startLook = this.camTarget.clone();
    const core = this.terragorn.coreWorld(V());
    const camEnd = V(3.6, heightAt(3.6, -112) + 5.2, -111);
    this.beginCinema(4.6, (k) => {
      const e = ease(k);
      this.camera.position.copy(startCam.clone().lerp(camEnd, e));
      this.camera.lookAt(startLook.clone().lerp(core, Math.min(1, e * 1.2)));
      if (k > 0.55) this.terragorn.setMode("awake");
      if (k > 0.8) this.ui.boss(true, { name: "Terragorn", subtitle: "The Root of the World", frac: 1 });
    }, () => {
      this.bossActive = true;
      this.mode = "play";
      this.lockTarget = { kind: "boss", ref: null };
      this.player.hp = this.player.maxHp;
      this.player.mana = this.player.maxMana;
      this.player.stamina = 100;
      this.player.invuln = Math.max(this.player.invuln, 1.4);
      this.bossAttackCd = 2.8;
      this.updateVitals();
      this.ui.showHUD(true);
      this.ui.showReticle(true);
      this.ui.letterbox(false);
      this.ui.boss(true, { name: "Terragorn", subtitle: "The Root of the World", frac: this.bossHp / this.bossMaxHp });
      this.setStage(3);
      this.ui.toast("<b>Terragorn, the Root of the World.</b> Locked on. Dodge the shockwaves.", "arcane");
      this.cam.init = false;
      this.cam.pos.copy(this.camera.position);
    });
  }

  updateBoss(dt) {
    if (!this.bossActive || this.state.bossDefeated || this.mode !== "play") return;
    const g = this.terragorn.group;
    const p = this.player.pos;
    const dx = p.x - g.position.x;
    const dz = p.z - g.position.z;
    const dist = Math.hypot(dx, dz);
    this.bossAttackCd = Math.max(0, this.bossAttackCd - dt);
    if (dist > 34) return;
    const speed = this.bossPhase >= 3 ? 2.3 : this.bossPhase === 2 ? 1.9 : 1.5;
    if (dist > 8.2) {
      g.position.x += (dx / dist) * speed * dt;
      g.position.z += (dz / dist) * speed * dt;
      const arenaD = dist2(g.position.x, g.position.z, PLACES.arena.x, PLACES.arena.z);
      if (arenaD > 18) {
        const k = 18 / arenaD;
        g.position.x = PLACES.arena.x + (g.position.x - PLACES.arena.x) * k;
        g.position.z = PLACES.arena.z + (g.position.z - PLACES.arena.z) * k;
      }
      g.position.y = heightAt(g.position.x, g.position.z);
      this.terragorn.legs.legL.hip.rotation.x = Math.sin(this.time * 4) * 0.22;
      this.terragorn.legs.legR.hip.rotation.x = -Math.sin(this.time * 4) * 0.22;
    } else {
      this.terragorn.legs.legL.hip.rotation.x = 0;
      this.terragorn.legs.legR.hip.rotation.x = 0;
    }
    g.rotation.y = Math.atan2(dx, dz);

    if (this.bossAttackCd > 0) return;
    if (dist < 11) {
      this.bossAttackCd = this.bossPhase >= 3 ? 2.0 : this.bossPhase === 2 ? 2.6 : 3.3;
      this.terragorn.setMode("slam");
      this.audio.roar();
      this.later(() => {
        if (!this.bossActive || this.mode !== "play") return;
        const bp = this.terragorn.group.position;
        const ground = V(bp.x, heightAt(bp.x, bp.z) + 0.1, bp.z);
        this.fx.nova(ground, 0xa8d8a0, 12, 0xfff0c0);
        this.fx.ring(ground, 0xa8d8a0, 13, 0.8);
        this.fx.burst(ground, 0x8a7a5a, 40, 9, 0.3);
        this.shake(0.8, 0.7);
        this.audio.boom();
        if (dist2(this.player.pos.x, this.player.pos.z, bp.x, bp.z) < 12.5) this.hurtPlayer(Math.round(14 * ENEMY_DAMAGE), bp);
        this.terragorn.setMode("awake");
      }, 780);
    } else if (dist < 30) {
      this.bossAttackCd = this.bossPhase >= 3 ? 3.6 : this.bossPhase === 2 ? 4.2 : 5.2;
      const rocks = this.bossPhase >= 3 ? 3 : this.bossPhase === 2 ? 2 : 1;
      for (let i = 0; i < rocks; i++) {
        this.later(() => {
          if (!this.bossActive || this.mode !== "play") return;
          const t = this.player.pos.clone();
          if (i > 0) t.add(V((i - 1) * 4.5, 0, (i % 2 ? 1 : -1) * 3.2));
          t.y = heightAt(t.x, t.z) + 0.1;
          this.fx.ring(t, 0xffd0a0, 3.4, 0.9);
          this.later(() => {
            if (!this.bossActive || this.mode !== "play") return;
            this.fx.fallingStar(t.clone().add(V(1, 16, 5)), t, 0xc0a878, 0.6, () => {
              if (!this.bossActive || this.mode !== "play") return;
              this.fx.nova(t, 0xc0a878, 3.6, 0xffe0b0);
              this.fx.burst(t, 0x8a7a5a, 22, 5, 0.3);
              this.shake(0.4, 0.4);
              this.audio.boom();
              if (dist2(this.player.pos.x, this.player.pos.z, t.x, t.z) < 3.7) this.hurtPlayer(Math.round(10 * ENEMY_DAMAGE), t);
            });
          }, 650);
        }, i * 260);
      }
    } else {
      this.bossAttackCd = 1.5;
    }
  }

  updateBossHud() {
    if (!this.bossActive) return;
    this.ui.boss(true, { name: "Terragorn", subtitle: "The Root of the World", frac: this.bossHp / this.bossMaxHp });
    if (!this.lockTarget) {
      const dist = dist2(this.player.pos.x, this.player.pos.z, this.terragorn.group.position.x, this.terragorn.group.position.z);
      if (dist < 24 && !this.bossHintShown) {
        this.bossHintShown = true;
        this.ui.toast("Press <b>Tab</b> to lock on to Terragorn.", "arcane");
      }
    }
  }

  defeatBoss() {
    if (this.state.bossDefeated) return;
    this.bossActive = false;
    this.state.bossDefeated = true;
    this.bossHp = 0;
    this.ui.boss(false);
    this.world.setArenaBarrier(false);
    this.ui.showReticle(false);
    this.terragorn.setMode("kneel");
    const core = this.terragorn.coreWorld(V());
    this.fx.nova(core, 0x9fe8b0, 9, 0xfff0c0);
    this.fx.pillar(core, 0xbfffa0, 10, 3);
    this.audio.boom();
    this.audio.restore();
    this.shake(0.9, 1.1);
    this.ui.flash("#e8ffe0", 0.4, 900);
    this.addXp(ENEMIES.terragorn.xp);
    this.state.crystals += ENEMIES.terragorn.starlight;
    this.addBestiary("terragorn");
    for (const e of [...this.enemies]) {
      if (e.char.group.position.distanceTo(this.terragorn.group.position) < 22) this.killEnemy(e, true);
    }
    this.setStage(4);
    this.updateVitals();
    this.save();
    this.mode = "cinematic";
    this.ui.showHUD(false);
    this.ui.letterbox(true);
    const startCam = this.camera.position.clone();
    const endCam = core.clone().add(V(6.5, 2.4, 8.5));
    this.beginCinema(3.4, (k) => {
      this.camera.position.copy(startCam.clone().lerp(endCam, ease(k)));
      this.camera.lookAt(core);
    }, () => {
      this.mode = "play";
      this.ui.showHUD(true);
      this.ui.letterbox(false);
      this.ui.showReticle(true);
      this.ui.toast("The corruption loosens its grip. <b>Restore Terragorn.</b> Stand close to his heart and press E.", "arcane");
      this.cam.init = false;
      this.cam.pos.copy(this.camera.position);
    });
  }

  startRestoration() {
    if (!this.state.bossDefeated || this.state.restored || this.mode !== "play") return;
    this.mode = "cinematic";
    this.ui.setPrompt(null);
    this.ui.showReticle(false);
    this.ui.showHUD(false);
    this.ui.letterbox(true);
    this.ui.boss(false);
    this.world.setArenaBarrier(false);
    this.terragorn.setMode("kneel");
    this.audio.restore();
    const core = this.terragorn.coreWorld(V());
    this.restoreFov = this.camera.fov;
    this.camera.fov = 50;
    this.camera.updateProjectionMatrix();
    this.fx.pillar(core, 0xbfffa0, 18, 7.4);
    this.fx.heal(core, 0xd8ffd0, 4.2);
    this.ui.flash("#f0ffe0", 0.45, 1200);
    this.shake(0.35, 1.4);
    const startAngle = Math.atan2(this.camera.position.x - core.x, this.camera.position.z - core.z);
    let restoredVisual = false;
    this.beginCinema(6.8, (k) => {
      const a = -0.55 + k * 0.65;
      const r = 15.5 - k * 1.2;
      this.camera.position.set(core.x + Math.sin(a) * r, core.y + 1.9 + Math.sin(k * Math.PI) * 0.6, core.z + Math.cos(a) * r);
      this.camera.lookAt(core.x, core.y + 1.7, core.z);
      if (k > 0.24 && !restoredVisual) {
        restoredVisual = true;
        this.terragorn.restore();
        this.fx.nova(core, 0xd8ffc0, 10, 0xffffff);
        this.fx.heal(core, 0xffffff, 6);
      }
      if (k > 0.45 && k < 0.55) this.ui.flash("#ffffff", 0.3, 700);
    }, () => {
      this.state.restored = true;
      this.state.bossDefeated = true;
      this.state.stage = 5;
      if (!this.state.elements.includes("earth")) this.state.elements.push("earth");
      this.state.maxMana += 25;
      this.state.xp += 150;
      this.player.maxMana = this.state.maxMana;
      this.player.mana = this.state.maxMana;
      this.player.hp = this.player.maxHp;
      this.player.fusionCd = 0;
      this.recalcLevel();
      this.addBestiary("terragorn");
      this.addLore("terragorn");
      this.world.setArenaBarrier(false);
      this.ui.boss(false);
      this.ui.letterbox(true);
      this.ui.showRestore();
      this.mode = "paused";
      this.ui.setLoadout(this.state.loadout[0], this.state.loadout[1], fusionFor(this.state.loadout[0], this.state.loadout[1]));
      this.updateQuest();
      this.updateVitals();
      this.save();
      if (document.pointerLockElement) document.exitPointerLock();
    });
  }

  afterRestoreContinue() {
    if (this.restoreFov) {
      this.camera.fov = this.restoreFov;
      this.camera.updateProjectionMatrix();
      this.restoreFov = null;
    }
    this.ui.showEpilogue(this.uiState());
    this.mode = "paused";
    this.ui.letterbox(true);
    this.updateQuest();
  }

  keepExploring() {
    this.ui.closeScreens();
    this.mode = "play";
    this.cam.init = false;
    this.ui.showHUD(true);
    this.ui.showReticle(true);
    this.ui.letterbox(false);
    this.state.stage = 5;
    this.updateQuest();
    this.save();
    this.ui.toast("<b>Earth is attuned.</b> Change your loadout in the pause menu, and try the Deep Root vault in the west.", "arcane");
    this.requestLock();
  }

  /* ---------------- bag, gear, shops & treasure ---------------- */
  // A woven satchel carries six beyond the shop's own limit.
  bagCapacity() { return Math.min(BAG.max + 6, this.state.bagSlots || BAG.base); }
  bagUsed() { return (this.state.bag || []).length; }
  bagCount(id) {
    return (this.state.bag || []).filter((r) => r.id === id).reduce((n, r) => n + r.n, 0);
  }

  canAdd(id) {
    const item = ITEMS[id];
    if (!item) return false;
    const stack = item.kind === "consumable" ? BAG.stack : 1;
    const bag = this.state.bag || [];
    if (bag.some((r) => r.id === id && r.n < stack)) return true;
    return bag.length < this.bagCapacity();
  }

  // Returns true only when the whole amount fits.
  bagAdd(id, n = 1) {
    const item = ITEMS[id];
    if (!item) return false;
    const bag = (this.state.bag = this.state.bag || []);
    const stack = item.kind === "consumable" ? BAG.stack : 1;
    let left = n;
    for (const row of bag) {
      if (left <= 0) break;
      if (row.id !== id || row.n >= stack) continue;
      const take = Math.min(left, stack - row.n);
      row.n += take;
      left -= take;
    }
    while (left > 0 && bag.length < this.bagCapacity()) {
      const take = Math.min(left, stack);
      bag.push({ id, n: take });
      left -= take;
    }
    return left === 0;
  }

  bagRemove(id, n = 1) {
    const bag = this.state.bag || [];
    let left = n;
    for (let i = bag.length - 1; i >= 0 && left > 0; i--) {
      const row = bag[i];
      if (row.id !== id) continue;
      const take = Math.min(left, row.n);
      row.n -= take;
      left -= take;
      if (row.n <= 0) bag.splice(i, 1);
    }
    return left === 0;
  }

  // Worn gear adds to the base stats the save keeps. Health and mana keep
  // their share, so equipping a coat never throws away progress.
  applyGear() {
    const mods = { power: 0, maxHp: 0, maxMana: 0, resist: 0, spirit: 0, crit: 0 };
    if (!this.state.gear || typeof this.state.gear !== "object") this.state.gear = {};
    const gear = this.state.gear;
    for (const slot of GEAR_SLOTS) {
      const it = ITEMS[gear[slot.id]];
      if (!it || !it.mods) continue;
      for (const k in it.mods) mods[k] = (mods[k] || 0) + it.mods[k];
    }
    // High tiers stack hard. Keep damage reduction and critical chance bounded.
    mods.resist = Math.min(0.65, mods.resist);
    mods.crit = Math.min(0.5, mods.crit);
    if (this.mage && this.mage.setGear) this.mage.setGear(gear);
    else if (this.mage && this.mage.setWeapon) this.mage.setWeapon(gear.weapon || null);
    this.gearMods = mods;
    const p = this.player;
    if (!p) return;
    const hpFrac = p.maxHp ? p.hp / p.maxHp : 1;
    const manaFrac = p.maxMana ? p.mana / p.maxMana : 1;
    p.maxHp = Math.round((this.state.maxHp || 100) + mods.maxHp);
    p.maxMana = Math.round((this.state.maxMana || 100) + mods.maxMana);
    p.hp = Math.min(p.maxHp, Math.max(1, Math.round(p.maxHp * hpFrac)));
    p.mana = Math.min(p.maxMana, Math.round(p.maxMana * manaFrac));
  }

  bagCost() {
    const n = this.state.bagUpgrades || 0;
    return n < BAG.prices.length ? BAG.prices[n] : null;
  }

  bagState() {
    return {
      ...this.uiState(),
      healScale: this.healScale(),
      bag: (this.state.bag || []).map((r) => ({ ...r })),
      bagSlots: this.bagCapacity(),
      gear: { ...this.state.gear },
      bagCost: this.bagCost(),
      gold: this.state.crystals,
    };
  }

  shopState(shopId) {
    return { ...this.bagState(), shop: SHOPS.find((s) => s.id === shopId) || SHOPS[0] };
  }

  openBag() {
    if (!this.state || this.mode === "title" || this.mode === "customize") return;
    this.overlayReturn = this.ui.currentScreen === "pause" ? "pause" : "play";
    this.mode = "paused";
    this.ui.setPrompt(null);
    this.ui.showReticle(false);
    this.ui.setLockOn(null);
    if (document.pointerLockElement) document.exitPointerLock();
    this.audio.ui();
    this.ui.openBag(this.bagState());
  }

  openShop(shopId) {
    const shop = SHOPS.find((s) => s.id === shopId);
    if (!shop) return;
    this.shopId = shop.id;
    this.overlayReturn = "play";
    this.mode = "paused";
    this.ui.setPrompt(null);
    this.ui.showReticle(false);
    this.ui.setLockOn(null);
    if (document.pointerLockElement) document.exitPointerLock();
    this.audio.ui();
    this.ui.openShop(this.shopState(shop.id));
  }

  refreshBagScreen() {
    if (this.ui.currentScreen === "bag") this.ui.openBag(this.bagState());
  }

  refreshShopScreen() {
    if (this.ui.currentScreen === "shop") this.ui.openShop(this.shopState(this.shopId));
  }

  useItem(id) {
    const item = ITEMS[id];
    if (!item || !item.use || this.player.hp <= 0) return;
    if (!this.bagCount(id)) return;
    // Never spend a bandage at full health or a Moon Tea at full mana.
    const onlyHeal = !!item.use.heal && !item.use.mana && !item.use.stamina && !item.use.buff;
    if (onlyHeal && this.player.hp >= this.player.maxHp) {
      this.ui.toast("Health is already full.", "warn");
      this.audio.deny();
      return;
    }
    if (item.use.mana && !item.use.heal && !item.use.buff && this.player.mana >= this.player.maxMana) {
      this.ui.toast("Mana is already full.", "warn");
      this.audio.deny();
      return;
    }
    this.bagRemove(id, 1);
    // Food and bandages mend more in the deep lands, where foes hit harder.
    if (item.use.heal) this.healPlayer(this.landHeal(item.use.heal));
    if (item.use.mana) {
      const gain = item.use.manaShare
        ? Math.max(item.use.mana, Math.round(this.player.maxMana * item.use.manaShare))
        : item.use.mana;
      this.player.mana = Math.min(this.player.maxMana, this.player.mana + gain);
      this.fx.heal(this.player.pos.clone().add(V(0, 0.6, 0)), 0x9fe8ff, 1.8);
    }
    if (item.use.stamina) this.player.stamina = 100;
    if (item.use.buff) {
      this.player.emberBuff = item.use.buff.time;
      this.player.emberBuffPower = item.use.buff.power;
    }
    this.audio.ui();
    this.ui.toast(`Used <b>${item.name}</b>. ${itemSummary(item, this.healScale())}`);
    this.updateVitals();
    this.save();
    this.refreshBagScreen();
  }

  // Where the three quick keys point. A missing or unknown id reads as empty.
  quickSlots() {
    const q = Array.isArray(this.state.quick) ? this.state.quick : [];
    return [0, 1, 2].map((i) => (ITEMS[q[i]] && ITEMS[q[i]].use ? q[i] : null));
  }

  quickHud() {
    const keys = this.keyMap();
    return this.quickSlots().map((id, i) => {
      const key = keyLabel(keys["quick" + (i + 1)]);
      if (!id) return { key, id: null, count: 0 };
      const it = ITEMS[id];
      return { key, id, name: it.name, glyph: it.glyph, count: this.bagCount(id) };
    });
  }

  // Keys 3, 4 and 5 use what the player put there. Nothing is used up twice.
  useQuickSlot(index) {
    if (this.player.hp <= 0) return;
    const id = this.quickSlots()[index];
    if (!id) {
      this.ui.toast(`<b>${keyLabel(this.boundKey("quick" + (index + 1)))}</b> is empty. Drag a potion onto it in the bag.`, "warn");
      this.audio.deny();
      return;
    }
    if (!this.bagCount(id)) {
      this.ui.toast(`No <b>${ITEMS[id].name}</b> left. Shops sell more.`, "warn");
      this.audio.deny();
      return;
    }
    this.useItem(id);
  }

  // Drag and drop in the bag sets a quick key. A null item clears it.
  assignQuick(slot, id) {
    const i = slot - 3;
    if (!(i >= 0 && i <= 2)) return;
    if (id && !(ITEMS[id] && ITEMS[id].use)) {
      this.ui.toast("Only potions, food and bandages fit on a quick key.", "warn");
      this.audio.deny();
      return;
    }
    if (!Array.isArray(this.state.quick)) this.state.quick = [null, null, null];
    if (this.state.quick[i] === (id || null)) { this.refreshBagScreen(); return; }
    this.state.quick[i] = id || null;
    this.updateVitals();
    this.save();
    this.audio.ui();
    this.ui.toast(id ? `<b>${ITEMS[id].name}</b> is now on key <b>${i + 3}</b>.` : `Key <b>${i + 3}</b> is empty.`);
    this.refreshBagScreen();
  }

  swapQuick(from, to) {
    const a = from - 3;
    const b = to - 3;
    if (a === b || a < 0 || b < 0 || a > 2 || b > 2) return;
    if (!Array.isArray(this.state.quick)) this.state.quick = [null, null, null];
    const t = this.state.quick[a];
    this.state.quick[a] = this.state.quick[b];
    this.state.quick[b] = t;
    this.updateVitals();
    this.save();
    this.audio.ui();
    this.refreshBagScreen();
  }

  // R picks the item that fits the wound: food for a scrape, a bandage for a
  // real hurt, the biggest bite left when the bag is thin. It never wastes a
  // bandage on a small cut or eats at full health.
  quickHeal() {
    if (this.player.hp <= 0) return;
    const missing = this.player.maxHp - this.player.hp;
    if (missing <= 0) {
      this.ui.toast("Health is already full.", "warn");
      this.audio.deny();
      return;
    }
    const stock = ["bandage", "ration", "emberTonic"].filter((i) => this.bagCount(i) > 0);
    if (!stock.length) {
      this.ui.toast("No bandages or food left. <b>Shops sell both.</b>", "warn");
      this.audio.deny();
      return;
    }
    const rated = stock.map((i) => ({ id: i, heal: this.landHeal(ITEMS[i].use.heal || 0) }));
    const fits = rated.filter((r) => r.heal >= missing).sort((a, b) => a.heal - b.heal)[0];
    const pick = fits || rated.sort((a, b) => b.heal - a.heal)[0];
    this.useItem(pick.id);
  }

  equipItem(id) {
    const item = ITEMS[id];
    if (!item || !item.slot) return;
    if (!this.bagCount(id)) return;
    // A satchel is worn once: it widens the bag, then it is gone.
    if (item.bagSlots) {
      this.bagRemove(id, 1);
      this.state.bagSlots = Math.min(BAG.max + 6, this.bagCapacity() + item.bagSlots);
      this.audio.levelUp();
      this.ui.toast(`The bag now holds <b>${this.bagCapacity()} kinds</b> of thing.`, "arcane");
      this.updateVitals();
      this.save();
      this.refreshBagScreen();
      this.refreshShopScreen();
      return;
    }
    const slot = item.slot;
    const before = this.state.gear?.[slot] || null;
    this.bagRemove(id, 1);
    if (before && !this.bagAdd(before, 1)) {
      this.bagAdd(id, 1);
      this.ui.toast("The bag is full. <b>Make room first.</b>", "warn");
      this.audio.deny();
      this.refreshBagScreen();
      return;
    }
    if (!this.state.gear) this.state.gear = Object.fromEntries(GEAR_SLOTS.map((s) => [s.id, null]));
    this.state.gear[slot] = id;
    this.applyGear();
    this.audio.levelUp();
    this.ui.toast(`Equipped <b>${item.name}</b> · ${rarityOf(item).name}. ${itemSummary(item)}`, "arcane");
    this.updateVitals();
    this.save();
    this.refreshBagScreen();
    this.refreshShopScreen();
  }

  unequipItem(slot) {
    const id = this.state.gear?.[slot];
    if (!id) return;
    if (!this.bagAdd(id, 1)) {
      this.ui.toast("The bag is full. <b>Make room first.</b>", "warn");
      this.audio.deny();
      return;
    }
    this.state.gear[slot] = null;
    this.applyGear();
    this.audio.ui();
    this.updateVitals();
    this.save();
    this.refreshBagScreen();
  }

  // Raise a weapon or armour piece one tier. Works on a worn piece or one in
  // the bag. Each tier adds stats and critical chance.
  enhanceItem(id) {
    const it = ITEMS[id];
    if (!it || !it.slot || it.bagSlots) return;
    const cost = enhanceCost(it);
    if (!cost) {
      this.ui.toast("This piece is already at <b>Tier V</b>.", "warn");
      this.audio.deny();
      return;
    }
    const slot = it.slot;
    const equipped = this.state.gear?.[slot] === id;
    if (!equipped && !this.bagCount(id)) return;
    if (this.state.crystals < cost.crystals) {
      this.ui.toast(`Enhancement needs <b>${cost.crystals} crystals</b>.`, "warn");
      this.audio.deny();
      return;
    }
    for (const m in cost.mats) {
      if (this.materialCount(m) < cost.mats[m]) {
        this.ui.toast(`Enhancement needs <b>${cost.mats[m]} ${MATERIALS[m].name}</b>.`, "warn");
        this.audio.deny();
        return;
      }
    }
    if (!equipped && this.bagCount(id) > 1 && !this.canAdd(cost.nextId)) {
      this.ui.toast("Your bag is full. <b>Make room first.</b>", "warn");
      this.audio.deny();
      return;
    }
    this.state.crystals -= cost.crystals;
    this.spendMaterials(cost.mats);
    if (equipped) this.state.gear[slot] = cost.nextId;
    else {
      this.bagRemove(id, 1);
      this.bagAdd(cost.nextId, 1);
    }
    this.applyGear();
    this.audio.levelUp();
    const next = ITEMS[cost.nextId];
    this.ui.toast(`Enhanced <b>${next.name}</b>.`, "arcane");
    this.updateVitals();
    this.save();
    this.refreshBagScreen();
    this.refreshShopScreen();
  }

  dropItem(id) {
    const item = ITEMS[id];
    if (!item || !this.bagCount(id)) return;
    this.bagRemove(id, 1);
    const spot = this.droppedSpot();
    const drop = { id, x: Math.round(spot.x * 100) / 100, z: Math.round(spot.z * 100) / 100 };
    if (!Array.isArray(this.state.dropped)) this.state.dropped = [];
    this.state.dropped.push(drop);
    this.droppedMeshes.push(this.spawnDroppedMesh(drop));
    this.ui.toast(`Dropped <b>${item.name}</b>. Press <b>E</b> on it to pick it up again.`);
    this.audio.ui();
    this.save();
    this.refreshBagScreen();
  }

  // A free patch of ground just in front of the mage. Repeated drops fan out
  // so each thing on the ground stays easy to see and pick up.
  droppedSpot() {
    const p = this.player.pos;
    const list = this.state.dropped || [];
    // Side-front first, so the gem is not hidden behind the mage from the camera.
    let best = { x: p.x + Math.sin(this.player.rot + 1.0) * 1.15, z: p.z + Math.cos(this.player.rot + 1.0) * 1.15 };
    let bestGap = -1;
    for (let i = 0; i < 12; i++) {
      const turn = 1.0 + (i === 0 ? 0 : (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.55);
      const radius = 1.15 + Math.floor(i / 6) * 0.7;
      const a = this.player.rot + turn;
      const x = p.x + Math.sin(a) * radius;
      const z = p.z + Math.cos(a) * radius;
      let gap = 99;
      for (const d of list) gap = Math.min(gap, dist2(d.x, d.z, x, z));
      if (gap > bestGap) { bestGap = gap; best = { x, z }; }
      if (gap > 0.85) break;
    }
    return best;
  }

  spawnDroppedMesh(drop) {
    const item = ITEMS[drop.id];
    const color = item.slot ? rarityOf(item).color : 0xffd27a;
    const group = new THREE.Group();
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.2, 0),
      new THREE.MeshBasicMaterial({ color }),
    );
    gem.position.y = 0.42;
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture(), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55,
    }));
    glow.position.y = 0.42;
    glow.scale.set(1.1, 1.1, 1);
    group.add(gem, glow);
    group.position.set(drop.x, heightAt(drop.x, drop.z), drop.z);
    this.scene.add(group);
    return { drop, group, gem, glow, t: 0 };
  }

  disposeDroppedMesh(m) {
    this.scene.remove(m.group);
    m.gem.geometry.dispose();
    m.gem.material.dispose();
    m.glow.material.dispose();
  }

  removeDroppedMesh(drop) {
    const i = this.droppedMeshes.findIndex((m) => m.drop === drop);
    if (i < 0) return;
    this.disposeDroppedMesh(this.droppedMeshes[i]);
    this.droppedMeshes.splice(i, 1);
  }

  // Rebuild the ground markers from the save when a journey starts or resumes.
  syncDroppedMeshes() {
    for (const m of this.droppedMeshes) this.disposeDroppedMesh(m);
    this.droppedMeshes = [];
    if (!Array.isArray(this.state.dropped)) this.state.dropped = [];
    for (const drop of this.state.dropped) this.droppedMeshes.push(this.spawnDroppedMesh(drop));
  }

  updateDropped(dt) {
    for (const m of this.droppedMeshes) {
      m.t += dt;
      m.gem.rotation.y += dt * 1.5;
      const y = 0.42 + Math.sin(m.t * 2.2) * 0.07;
      m.gem.position.y = y;
      m.glow.position.y = y;
      const s = 1.05 + Math.sin(m.t * 2.2 + 0.6) * 0.1;
      m.glow.scale.set(s, s, 1);
    }
  }

  pickUpDropped(drop) {
    const list = this.state.dropped || [];
    const i = list.indexOf(drop);
    if (i < 0) return;
    const item = ITEMS[drop.id];
    if (!item) { list.splice(i, 1); this.removeDroppedMesh(drop); this.save(); return; }
    if (!this.bagAdd(drop.id, 1)) {
      this.ui.toast("Your bag is full. <b>Make room first.</b>", "warn");
      this.audio.deny();
      return;
    }
    list.splice(i, 1);
    this.removeDroppedMesh(drop);
    this.fx.burst(V(drop.x, heightAt(drop.x, drop.z) + 0.5, drop.z), item.slot ? rarityOf(item).color : 0xffd27a, 8, 1.6, 0.12);
    this.audio.pickup();
    this.ui.toast(`Picked up <b>${item.name}</b>.`);
    this.updateVitals();
    this.save();
  }

  buyItem(id) {
    const shop = SHOPS.find((s) => s.id === this.shopId);
    if (!shop || !shop.stock.includes(id)) return;
    const item = ITEMS[id];
    if (!item) return;
    if (this.state.crystals < item.price) {
      this.ui.toast(`That costs <b>${item.price} crystals</b>.`, "warn");
      this.audio.deny();
      return;
    }
    if (!this.canAdd(id)) {
      this.ui.toast("Your bag is full. <b>Buy more space below.</b>", "warn");
      this.audio.deny();
      return;
    }
    this.state.crystals -= item.price;
    this.bagAdd(id, 1);
    this.audio.ui();
    this.ui.toast(`Bought <b>${item.name}</b>.`);
    this.updateVitals();
    this.save();
    this.refreshShopScreen();
  }

  sellItem(id) {
    const item = ITEMS[id];
    if (!item || !this.bagCount(id)) return;
    this.bagRemove(id, 1);
    this.state.crystals += item.sale;
    this.audio.ui();
    this.ui.toast(`Sold <b>${item.name}</b> for <b>${item.sale} crystals</b>.`);
    this.updateVitals();
    this.save();
    this.refreshShopScreen();
  }

  buyBagSlots() {
    const cost = this.bagCost();
    if (cost === null) {
      this.ui.toast("The bag is as big as it goes.");
      return;
    }
    if (this.state.crystals < cost) {
      this.ui.toast(`More space costs <b>${cost} crystals</b>.`, "warn");
      this.audio.deny();
      return;
    }
    this.state.crystals -= cost;
    this.state.bagUpgrades = (this.state.bagUpgrades || 0) + 1;
    this.state.bagSlots = Math.min(BAG.max + 6, this.bagCapacity() + BAG.step);
    this.audio.levelUp();
    this.ui.toast(`The bag now holds <b>${this.bagCapacity()} kinds</b> of thing.`, "arcane");
    this.updateVitals();
    this.save();
    this.refreshShopScreen();
    this.refreshBagScreen();
  }

  openChest(id) {
    const chest = CHESTS.find((c) => c.id === id);
    if (!chest || this.state.chests?.[id]) return;
    this.state.chests[id] = true;
    const loot = CHEST_LOOT[chest.tier] || CHEST_LOOT[1];
    const [lo, hi] = loot.crystals;
    const crystals = lo + Math.floor(Math.random() * (hi - lo + 1));
    this.state.crystals += crystals;
    let found = null;
    let missed = null;
    if (Math.random() < loot.chance) {
      const pick = loot.items[Math.floor(Math.random() * loot.items.length)];
      if (this.canAdd(pick)) { this.bagAdd(pick, 1); found = pick; } else missed = pick;
    }
    if (this.world.openChestMesh) this.world.openChestMesh(id);
    const pos = V(chest.x, heightAt(chest.x, chest.z) + 0.7, chest.z);
    this.fx.burst(pos, 0xffe0a0, 16, 2.8, 0.2);
    this.fx.ring(pos, 0xffd27a, 1.5, 0.5);
    this.audio.portal();
    if (found) this.ui.toast(`Treasure: <b>${crystals} crystals</b> and <b>${ITEMS[found].name}</b> · ${rarityOf(ITEMS[found]).name}.`, "arcane");
    else if (missed) this.ui.toast(`Treasure: <b>${crystals} crystals</b>. The ${ITEMS[missed].name} does not fit in your bag.`, "arcane");
    else this.ui.toast(`Treasure: <b>${crystals} crystals</b>.`, "arcane");
    this.save();
    this.updateVitals();
  }

  /* ---------------- damage & death ---------------- */
  hurtPlayer(amount, source) {
    if (this.mode !== "play") return;
    if (this.player.invuln > 0) {
      // A dodge that eats an attack is a perfect dodge. Answer it.
      if (this.player.dodgeT > 0.06) this.grantRiposte();
      return;
    }
    let dmg = amount
      * (this.hasSigil("warded") ? 0.88 : 1)
      * (1 - (this.gearMods?.resist || 0))
      * this.difficultyDef().dmg;
    if (this.player.shield > 0) {
      const absorbed = Math.min(this.player.shield, dmg);
      this.player.shield -= absorbed;
      dmg -= absorbed;
      const p = this.player.pos.clone().add(V(0, 1.1, 0));
      this.fx.ring(p, 0xffe6a8, 1.8, 0.4, true);
      this.ui.damageAt(this.screenPos(p).x, this.screenPos(p).y, Math.round(absorbed), "shield");
      if (this.player.shield <= 0 && this.shieldHandle) { this.shieldHandle.kill(); this.shieldHandle = null; }
    }
    if (dmg <= 0) { this.player.invuln = 0.3; return; }
    this.player.hp = Math.max(0, this.player.hp - dmg);
    // A hit breaks the run of clean blows.
    this.combo = 0;
    this.comboT = 0;
    // Short grace: long enough to step clear, short enough that a pack of
    // three can land again before the first blow is forgotten.
    this.player.invuln = 0.4;
    this.player.hurtT = 0.34;
    this.mage.hurt();
    this.audio.hurt();
    this.shake(0.35, 0.35);
    const sp = this.screenPos(this.player.pos.clone().add(V(0, 1.9, 0)));
    this.ui.damageAt(sp.x, sp.y, `-${Math.round(dmg)}`);
    this.updateVitals();
    this.ui.pulseHealth();
    if (this.channel) this.cancelChannel("The cleansing is interrupted.");
    if (this.player.hp <= 0) this.die();
    else {
      if (source) {
        const dir = this.player.pos.clone().sub(source).setY(0);
        if (dir.lengthSq() > 0.01) this.player.pos.addScaledVector(dir.normalize(), 0.6);
      }
      this.save();
    }
  }

  burnPlayer(amount) {
    if (this.mode !== "play" || this.player.hp <= 0) return;
    this.player.hp = Math.max(0, this.player.hp - amount);
    this.player.hurtT = Math.max(this.player.hurtT, 0.16);
    if (this.channel) this.cancelChannel("The cleansing is interrupted.");
    const sp = this.screenPos(this.player.pos.clone().add(V(0, 1.9, 0)));
    this.ui.damageAt(sp.x, sp.y, `-${Math.round(amount)}`);
    this.updateVitals();
    this.ui.pulseHealth();
    if (this.player.hp <= 0) this.die();
    else this.save();
  }

  // How much more food, bandages and healing spells mend in the land the mage
  // stands in. Deep roads hit harder, so the same spell must give more back.
  healScale() { return healScale(this.region); }

  landHeal(amount) { return Math.round(amount * this.healScale()); }

  healPlayer(amount, showText = true) {
    if (amount <= 0) return;
    if (this.hasSigil("mend")) amount *= 1.35;
    const before = this.player.hp;
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + amount);
    const healed = Math.round(this.player.hp - before);
    if (healed > 0 && showText) {
      const sp = this.screenPos(this.player.pos.clone().add(V(0, 1.9, 0)));
      this.ui.damageAt(sp.x, sp.y, `+${healed}`, "heal");
    }
    this.fx.heal(this.player.pos.clone().add(V(0, 0.3, 0)), 0xbfffb0, 2.2);
    this.updateVitals();
  }

  die() {
    if (this.mode === "paused") return;
    this.mode = "paused";
    this.player.hp = 0;
    this.channel = null;
    this.lockTarget = null;
    this.timers = [];
    this.ui.setPrompt(null);
    this.ui.showReticle(false);
    this.ui.setLockOn(null);
    this.ui.showHUD(false);
    this.ui.letterbox(true);
    this.ui.showDeath();
    this.audio.boom();
    if (document.pointerLockElement) document.exitPointerLock();
  }

  revive() {
    this.ui.closeScreens();
    this.mode = "play";
    this.ui.letterbox(false);
    this.ui.showHUD(true);
    this.ui.showReticle(true);
    this.player.hp = this.player.maxHp;
    this.player.mana = this.player.maxMana;
    this.player.stamina = 100;
    this.player.invuln = 2;
    // A death far from the glade costs time, not a long walk: the trader in
    // the region you fell in keeps a fire, and a calm patch around it.
    const post = this.region !== "forest" ? SHOPS.find((s) => s.region === this.region) : null;
    if (post) {
      this.player.pos.set(post.x + 2.6, heightAt(post.x + 2.6, post.z + 2.6), post.z + 2.6);
    } else {
      this.player.pos.set(0, heightAt(0, 2), 2);
    }
    this.player.vel.set(0, 0, 0);
    this.mage.group.position.copy(this.player.pos);
    this.cam.init = false;
    this.timers = [];
    this.clearProjectiles();
    this.enemyProjectiles = [];
    if (this.bossActive) {
      this.bossActive = false;
      this.bossAwakened = false;
      this.bossHp = this.bossMaxHp;
      this.bossPhase = 1;
      this.bossHintShown = false;
      this.terragorn.group.position.set(PLACES.terragorn.x, heightAt(PLACES.terragorn.x, PLACES.terragorn.z), PLACES.terragorn.z);
      this.terragorn.group.rotation.y = 0;
      this.terragorn.setMode(this.state.restored ? "restored" : "dormant");
      this.world.setArenaBarrier(false);
      this.ui.boss(false);
    }
    this.updateVitals();
    this.updateQuest();
    this.ui.toast(post ? "You wake by the trader's fire. <b>Nothing is lost.</b>" : "You wake at the shrine. <b>Nothing is lost.</b>");
    this.save();
    this.requestLock();
  }

  /* ---------------- region wards & training ---------------- */
  openRegionGate(id) {
    const def = REGIONS[id];
    if (!def || !this.state.regions || this.state.regions[id]) return;
    if (this.state.level < def.reqLevel) {
      this.ui.toast(`The ward holds. <b>Level ${def.reqLevel}</b> is needed for ${def.name}.`, "warn");
      this.audio.deny();
      return;
    }
    if (!this.world.openRegion(id)) return;
    this.state.regions[id] = true;
    const g = this.world.regionGates[id];
    const pos = V(g.pos.x, heightAt(g.pos.x, g.pos.z) + 1.6, g.pos.z);
    this.fx.nova(pos, 0x9fe8b0, 6, 0xfff0c0);
    this.fx.pillar(pos, 0xbfffd0, 8, 2);
    this.ui.flash("#e8fff0", 0.2, 500);
    this.ui.toast(`<b>${def.name}</b> opens. ${def.entry || def.blurb}`, "arcane");
    this.audio.restore();
    if (def.lore) this.addLore(def.lore);
    this.ensureTrackedContract(id);
    this.save();
    this.updateVitals();
    this.updateQuest();
    this.refreshJourneyUi();
    this.spawnBounties();
    this.spawnKeepers();
  }

  // Crystals buy trained ranks; ranks are the answer to armoured foes.
  trainSpell(id) {
    if (!id || !this.state.elements.includes(id)) return;
    if (!this.state.ranks) this.state.ranks = {};
    const rank = this.rankOf(id);
    if (rank >= SPELL_RANKS.max) return;
    const cost = SPELL_RANKS.cost[rank] || 0;
    if (this.state.crystals < cost) {
      if (!this.ui.flashPauseAction(`[data-act="trainSpell"][data-element="${id}"]`, `Need ${cost} crystals`)) this.ui.toast(`Training needs <b>${cost} crystals</b>.`, "warn");
      this.audio.deny();
      return;
    }
    this.state.crystals -= cost;
    this.state.ranks[id] = rank + 1;
    this.syncRanks();
    this.save();
    this.updateVitals();
    this.audio.levelUp();
    this.ui.flash(ELEMENTS[id].css, 0.16, 420);
    this.ui.toast(`<b>${ELEMENTS[id].name} ${SPELL_RANKS.label[rank]}</b> — it strikes harder and cuts through armour.`, "arcane");
    this.refreshPause();
  }

  /* ---------------- progression ---------------- */
  // +10% spell power per level, matching the +10% enemy health a higher-level
  // save spawns, so a level is felt in a fight instead of cancelled out.
  damageScale() {
    return (1 + (this.state.level - 1) * 0.1)
      * (this.hasSigil("keen") ? 1.12 : 1)
      * (1 + (this.gearMods?.power || 0))
      * (this.player.emberBuff > 0 ? 1 + this.player.emberBuffPower : 1)
      * (this.player.riposte > 0 ? 1.4 : 1);
  }

  xpInfo() {
    const lvl = this.state.level || 1;
    const floor = XP_LEVELS[lvl - 1] || 0;
    const next = XP_LEVELS[lvl] ?? null;
    const span = next !== null ? Math.max(1, next - floor) : 1;
    const xp = this.state.xp || 0;
    return {
      level: lvl,
      xp,
      floor,
      next,
      frac: next !== null ? clamp((xp - floor) / span, 0, 1) : 1,
      toNext: next !== null ? Math.max(0, next - xp) : 0,
      maxed: next === null,
    };
  }

  // The next sealed ward in road order, and whether the mage can open it now.
  nextUnlock() {
    if (!this.state) return null;
    const lvl = this.state.level || 1;
    for (const id of OUTER_REGIONS) {
      if (this.state.regions?.[id]) continue;
      const def = REGIONS[id];
      return { id, name: def.name, reqLevel: def.reqLevel, gap: Math.max(0, def.reqLevel - lvl), ready: lvl >= def.reqLevel };
    }
    return null;
  }

  addXp(amount) {
    this.state.xp += amount;
    this.recalcLevel();
  }

  recalcLevel() {
    let leveled = false;
    while (this.state.level < XP_LEVELS.length && this.state.xp >= XP_LEVELS[this.state.level]) {
      this.state.level++;
      this.state.maxHp += 10;
      this.state.maxMana += 6;
      this.applyGear();
      this.player.hp = this.player.maxHp;
      this.player.mana = this.player.maxMana;
      // The level-up is a breather: full stamina and a moment of safety.
      this.player.stamina = 100;
      this.player.invuln = Math.max(this.player.invuln, 1);
      leveled = true;
    }
    if (leveled) {
      this.audio.levelUp();
      this.ui.toast(`<b>Level ${this.state.level}</b> — the Arcana makes room for you. Spells strike 10% harder.`, "arcane");
      const ready = OUTER_REGIONS.filter((id) => !this.state.regions?.[id] && REGIONS[id].reqLevel === this.state.level);
      for (const id of ready) this.ui.toast(`<b>New road open · ${REGIONS[id].name}</b>. Open its ward gate to walk it.`, "arcane");
      this.fx.heal(this.player.pos.clone().add(V(0, 0.4, 0)), 0xffe8a0, 3);
      this.ui.flash("#fff4c8", 0.22, 600);
      this.updateVitals();
    }
  }

  addBestiary(id) {
    if (id && !this.state.bestiary.includes(id)) this.state.bestiary.push(id);
  }

  addLore(id) {
    if (!id || !LORE.some((l) => l.id === id)) return false;
    if (this.state.lore.includes(id)) return false;
    this.state.lore.push(id);
    const l = LORE.find((x) => x.id === id);
    this.ui.toast(`<b>Lore added · ${l.name}</b>. Read it in the Codex (${keyLabel(this.boundKey("codex"))}).`, "arcane");
    return true;
  }

  setLoadout(loadout) {
    if (!Array.isArray(loadout) || loadout.length < 2) return;
    const owned = loadout.filter((id) => this.state.elements.includes(id));
    if (owned.length < 2) return;
    this.state.loadout = [owned[0], owned[1]];
    const active = ELEMENTS[this.state.loadout[0]];
    if (active) this.mage.setElement(active.color);
    const fusion = fusionFor(this.state.loadout[0], this.state.loadout[1]);
    this.ui.setLoadout(this.state.loadout[0], this.state.loadout[1], fusion);
    this.save();
  }

  shake(amount, duration) {
    if (!this.comfort().shake) return;
    this.shakeAmt = Math.max(this.shakeAmt, amount);
    this.shakeT = Math.max(this.shakeT, duration);
    this.shakeDur = Math.max(duration, 0.001);
  }

  screenPos(pos) {
    const v = pos.clone().project(this.camera);
    return {
      x: (v.x * 0.5 + 0.5) * window.innerWidth,
      y: (-v.y * 0.5 + 0.5) * window.innerHeight,
    };
  }
}
