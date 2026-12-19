// Guardians of Arcana — interface: HUD, screens, codex, map, dialogue.
import {
  ELEMENTS, FUSIONS, fusionFor, QUEST_STAGES, BESTIARY, LORE, STORY,
  HAIR_COLORS, HAIR_STYLES, ROBES, TRIMS, SKIN_TONES, ORIGINS, lookColors, REGION,
  SPELL_RANKS, REGIONS, OUTER_REGIONS, JOURNEYS, SIGILS, SIGIL_ORDER,
  ITEMS, GEAR_SLOTS, RARITIES, rarityOf, gearSlotName, BAG, itemSummary, SHOPS, CHESTS, DIFFICULTY, TIER_LABELS, enhanceCost,
  MATERIALS, MATERIAL_ORDER, CONTRACTS, TRIALS, blessingCost, journeyReward, journeyBonus,
  KEY_ACTIONS, keyMap, keyLabel,
} from "./data.js";

const svg = (inner, w = 24) => `<svg viewBox="0 0 ${w} ${w}" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;

const ICONS = {
  fire: svg('<path d="M12 2.8c2 3.4 5.2 5 5.2 9a5.2 5.2 0 0 1-10.4 0c0-2.1 1-3.4 2.3-4.6 0 1.3.6 2.4 1.7 2.9C12 7.8 11 5.2 12 2.8Z"/><path d="M12 13.4c1.3 1.5 1.7 2.4 1.7 3.4a1.8 1.8 0 0 1-3.6 0c0-1 .6-2 1.9-3.4Z"/>'),
  storm: svg('<path d="M13.4 2.6 5.8 13.4h5.1l-1.1 8 7.9-11.3h-5.3l1-7.5Z"/>'),
  water: svg('<path d="M2.8 8.6c3-2.8 6.2 2.8 9.2 0s6.2 2.8 9.2 0"/><path d="M2.8 15.4c3-2.8 6.2 2.8 9.2 0s6.2 2.8 9.2 0"/>'),
  earth: svg('<path d="M2.4 19.4 8.8 6.8l3.6 6.2 2.6-3.4 6.6 9.8H2.4Z"/><path d="M6 15.4h4.2"/>'),
  light: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2.2M12 19.8V22M2 12h2.2M19.8 12H22M5 5l1.6 1.6M17.4 17.4 19 19M19 5l-1.6 1.6M6.6 17.4 5 19"/>'),
  shadow: svg('<path d="M15.8 3.6a8.4 8.4 0 1 0 4.6 13.2 7.2 7.2 0 0 1-4.6-13.2Z"/><path d="M18.4 4.6v3M16.9 6.1h3"/>'),
  fusion: svg('<path d="M8.4 3.6 14 12l-5.6 8.4L2.8 12 8.4 3.6Z"/><path d="M15.6 3.6 21.2 12l-5.6 8.4L10 12l5.6-8.4Z"/>'),
  book: svg('<path d="M3.4 5.2c2.8-1 5.2-.8 8.6 1.2 3.4-2 5.8-2.2 8.6-1.2v13.4c-2.8-1-5.2-.8-8.6 1.2-3.4-2-5.8-2.2-8.6-1.2V5.2Z"/><path d="M12 6.4v13.4"/>'),
  map: svg('<path d="M2.8 6.2 9 4l6 2.2L21.2 4v13.8L15 20l-6-2.2L2.8 20V6.2Z"/><path d="M9 4v13.8M15 6.2V20"/>'),
  pause: svg('<path d="M9 4.5v15M15 4.5v15" stroke-width="2.2"/>'),
  sound: svg('<path d="M4 9.4h3.4L12 5.6v12.8L7.4 14.6H4V9.4Z"/><path d="M15.4 9a4 4 0 0 1 0 6M17.8 6.6a7.4 7.4 0 0 1 0 10.8"/>'),
  mute: svg('<path d="M4 9.4h3.4L12 5.6v12.8L7.4 14.6H4V9.4Z"/><path d="m15.4 9.4 4.6 5.2M20 9.4l-4.6 5.2"/>'),
  wolf: svg('<path d="M3.6 4.6 7 7.4h10l3.4-2.8v5.8c0 4.6-3.8 8-8.4 10-4.6-2-8.4-5.4-8.4-10V4.6Z"/><path d="M8.8 11.6h.02M15.2 11.6h.02M10.6 15.2c.8.7 2 .7 2.8 0"/>'),
  crystal: svg('<path d="M12 2.8 19 9l-7 12.2L5 9l7-6.2Z"/><path d="M5 9h14M12 2.8 9 9l3 12.2L15 9l-3-6.2Z"/>'),
  spark: svg('<path d="M12 2.6c.7 4.2 2.6 6.1 6.8 6.8-4.2.7-6.1 2.6-6.8 6.8-.7-4.2-2.6-6.1-6.8-6.8 4.2-.7 6.1-2.6 6.8-6.8Z"/><path d="M18.6 15.4c.3 2 1.2 2.9 3.2 3.2-2 .3-2.9 1.2-3.2 3.2-.3-2-1.2-2.9-3.2-3.2 2-.3 2.9-1.2 3.2-3.2Z"/>'),
  gate: svg('<path d="M4 21V10.4a8 8 0 0 1 16 0V21"/><path d="M8 21v-9.8a4 4 0 0 1 8 0V21"/><path d="M2.4 21h19.2"/>'),
  seal: svg('<circle cx="12" cy="12" r="8.6"/><path d="M12 5.4 17 12l-5 6.6L7 12l5-6.6Z"/>'),
  scroll: svg('<path d="M6 3.6h12v13.2c0 1.6-1.1 2.6-2.6 2.6H8.6C7.1 19.4 6 18.4 6 16.8V3.6Z"/><path d="M9.4 7.4h6M9.4 10.6h6M9.4 13.8h3.6"/>'),
  boss: svg('<path d="M12 2.6 20.4 7v10L12 21.4 3.6 17V7L12 2.6Z"/><path d="M8.4 11.4c1-1.4 2.2-2 3.6-2s2.6.6 3.6 2c-1 1.6-2.2 2.4-3.6 2.4s-2.6-.8-3.6-2.4Z"/><circle cx="12" cy="11.4" r=".9"/>'),
  staff: svg('<path d="M7 21 14.4 6.4"/><circle cx="16" cy="5" r="2.6"/><path d="M16 1.4v1M16 7.6v1M12.4 5h1M18.6 5h1"/>'),
  check: svg('<path d="m4.6 12.6 4.6 4.8 10.2-10.8"/>'),
  lock: svg('<rect x="5" y="10.4" width="14" height="10" rx="1.6"/><path d="M8.4 10.4V7.8a3.6 3.6 0 0 1 7.2 0v2.6"/>'),
  arrow: svg('<path d="M4 12h15M13.6 5.8 20 12l-6.4 6.2"/>'),
  heart: svg('<path d="M12 20.4S3.6 15 3.6 9.2a4.6 4.6 0 0 1 8.4-2.6 4.6 4.6 0 0 1 8.4 2.6c0 5.8-8.4 11.2-8.4 11.2Z"/>'),
  bag: svg('<path d="M5.4 8.6h13.2l-1 11H6.4l-1-11Z"/><path d="M8.6 8.6V7a3.4 3.4 0 0 1 6.8 0v1.6"/><path d="M9.4 12.2h5.2"/>'),
  shop: svg('<path d="M3 9.4 5.2 4h13.6L21 9.4"/><path d="M3 9.4c0 1.5 1.2 2.6 2.7 2.6S8.4 10.9 8.4 9.4c0 1.5 1.2 2.6 2.7 2.6s2.7-1.1 2.7-2.6c0 1.5 1.2 2.6 2.7 2.6s2.7-1.1 2.7-2.6"/><path d="M5 12v8h14v-8M10 20v-4.4h4V20"/>'),
  chest: svg('<rect x="3.4" y="9.6" width="17.2" height="9.8" rx="1.2"/><path d="M3.4 13.4h17.2M9.4 9.6V7.2a2.6 2.6 0 0 1 5.2 0v2.4"/><circle cx="12" cy="15.6" r="1.1"/>'),
  bandage: svg('<rect x="3.2" y="8.6" width="17.6" height="6.8" rx="3.4" transform="rotate(-18 12 12)"/><path d="M8.4 9.6 15.6 14.4M11 8.2l2.4 7.6"/>'),
  food: svg('<path d="M4.4 15.4c0-4 3.4-6.8 7.6-6.8s7.6 2.8 7.6 6.8c0 1.6-1.2 2.6-2.8 2.6H7.2c-1.6 0-2.8-1-2.8-2.6Z"/><path d="M7.4 8.6c1-2 2.6-3 4.6-3s3.6 1 4.6 3M6 11.4l11 3.2"/>'),
  flask: svg('<path d="M9.4 3.4h5.2M10.4 3.4v4.4L6 16a3 3 0 0 0 2.7 4.4h6.6A3 3 0 0 0 18 16l-4.4-8.2V3.4"/><path d="M7.6 14.4h8.8"/>'),
  armour: svg('<path d="M12 2.8 19.6 6v6.2c0 4.2-3.2 7-7.6 9-4.4-2-7.6-4.8-7.6-9V6L12 2.8Z"/><path d="M12 8.2v7.6M8.8 12h6.4"/>'),
  ring: svg('<circle cx="12" cy="14.4" r="5.4"/><path d="m9.4 8.4 2.6-4.4 2.6 4.4"/><circle cx="12" cy="14.4" r="1.4"/>'),
  back: svg('<path d="M8.4 4.2h7.2l4.2 15.6-6.2-2.2-1.6 2-1.6-2-6.2 2.2L8.4 4.2Z"/><path d="M9.8 4.2c.8 2 3.6 2 4.4 0"/>'),
  feet: svg('<path d="M8.4 3.8h5v8.4l4.8 3.2c1.2.8.8 2.8-.8 2.8H7.2c-1 0-1.8-.8-1.8-1.8V3.8h3Z"/><path d="M5.4 15.4h11.2"/>'),
  hands: svg('<path d="M7.2 12.4V6.6a1.4 1.4 0 0 1 2.8 0V5.4a1.4 1.4 0 0 1 2.8 0v1.2a1.4 1.4 0 0 1 2.8 0v1.2a1.4 1.4 0 0 1 2.2 1.2v3.4c0 3.2-2.2 5.4-5.2 5.4s-5.4-2.2-5.4-5.4Z"/><path d="M9.6 12.4v3.4M12.4 12.4v3.4"/>'),
  offhand: svg('<path d="M12 2.8 20 6.4v5.8c0 4.2-3.2 7.2-8 9-4.8-1.8-8-4.8-8-9V6.4L12 2.8Z"/><path d="M8.8 9.2h6.4M8.8 12.2h6.4M12 9.2v7"/>'),
  legs: svg('<path d="M7.2 3.4h9.6l1.2 17.2h-4.4L12 10.8l-1.6 9.8H6L7.2 3.4Z"/><path d="M7 6.8h10"/>'),
  neck: svg('<path d="M5 4c1 4.2 3.2 6.6 7 7.8 3.8-1.2 6-3.6 7-7.8"/><path d="M12 11.8 14.2 15 12 19.6 9.8 15 12 11.8Z"/>'),
  shoulder: svg('<path d="M4.2 15.2C4.4 8.8 7.6 4.8 12 4.8s7.6 4 7.8 10.4l-3.8 2.2c-.4-3.8-2-6-4-6s-3.6 2.2-4 6l-3.8-2.2Z"/><path d="M6 9.8c2.2-1.2 4.2-1.8 6-1.8s3.8.6 6 1.8"/>'),
  trinket: svg('<circle cx="12" cy="14" r="5.2"/><path d="M9.2 9.2 12 4.4l2.8 4.8M12 11.8v4.4"/>'),
  waist: svg('<rect x="3.4" y="8.4" width="17.2" height="7.2" rx="1.2"/><rect x="9.4" y="9.8" width="5.2" height="4.4" rx=".8"/><path d="M6 8.4V6.6M18 15.6v1.8"/>'),
  wrist: svg('<path d="M8.2 4.6 17 6.8l-1.2 5.2-8.8-2.2 1.2-5.2ZM7.8 12.2l8.6 2-1.2 5.2-8.8-2 1.4-5.2Z"/><path d="M9 7.2l5.4 1.2M8.8 14.8l5.4 1.2"/>'),
};

const PAUSE_TABS = [["main", "Overview"], ["loadout", "Loadout"], ["settings", "Settings"]];

export class UI {
  constructor() {
    this.root = document.getElementById("screens");
    this.hudEl = document.getElementById("hud");
    this.toastEl = document.getElementById("toasts");
    this.dmgEl = document.getElementById("damage-layer");
    this.promptEl = document.getElementById("prompt");
    this.bossEl = document.getElementById("boss-ui");
    this.letterboxEl = document.getElementById("letterbox");
    this.flashEl = document.getElementById("flash");
    this.reticleEl = document.getElementById("reticle");
    this.lockonEl = document.getElementById("lockon");
    this.vignetteEl = document.getElementById("vignette");
    this.handlers = {};
    this.currentScreen = null;
    this.lookDraft = null;
    this.codexTab = "elements";
    this.pauseTab = "main";
    this.pauseReturn = null;
    this.difficulty = "balanced";
    this.mapBuilt = false;
    this.dialogue = null;
    this.savedState = null;
    this.keys = keyMap();
    this.rebind = null;
    this.buildHUD();
    this.bindGlobal();
  }

  on(action, fn) { this.handlers[action] = fn; return this; }
  emit(action, payload) { if (this.handlers[action]) this.handlers[action](payload); }

  bindGlobal() {
    document.addEventListener("click", (e) => {
      const el = e.target.closest("[data-act]");
      if (!el) return;
      const act = el.dataset.act;
      if (el.disabled) return;
      if (act === "rebind") { this.startRebind(el); return; }
      if (act === "resume") { this.emit("resume"); return; }
      if (act === "close" || act === "closeScreens") { this.closeScreens(); this.emit("screenClose"); return; }
      this.emit(act, { ...el.dataset, el });
    });
    document.addEventListener("input", (e) => {
      const el = e.target && e.target.closest ? e.target.closest("[data-audio]") : null;
      if (!el) return;
      const value = Number(el.value) / 100;
      const out = el.parentElement ? el.parentElement.querySelector(".volume-val") : null;
      if (out) out.textContent = `${Math.round(value * 100)}%`;
      this.emit("audioVolume", { kind: el.dataset.audio, value });
    });
    document.addEventListener("change", (e) => {
      const el = e.target && e.target.closest ? e.target.closest("[data-audio]") : null;
      if (!el) return;
      this.emit("audioCommit", { kind: el.dataset.audio });
    });
    // While a key button listens, the next key press is the new binding. The
    // capture phase stops the game from also acting on that key.
    document.addEventListener("keydown", (e) => {
      if (!this.rebind) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.repeat) return;
      const { action, el } = this.rebind;
      if (e.code === "Escape") { this.cancelRebind(); return; }
      this.rebind = null;
      if (el) el.classList.remove("listening");
      this.emit("rebind", { action, code: e.code });
    }, true);
  }

  startRebind(el) {
    if (this.rebind) this.cancelRebind();
    if (!el || !el.isConnected) return;
    this.rebind = { action: el.dataset.action, el };
    el.textContent = "Press a key…";
    el.classList.add("listening");
  }

  cancelRebind() {
    if (!this.rebind) return;
    const { el } = this.rebind;
    this.rebind = null;
    if (el && el.isConnected) {
      el.textContent = keyLabel(this.keys[el.dataset.action]);
      el.classList.remove("listening");
    }
  }

  // Show the current keys on the HUD after a change or when a journey loads.
  applyKeys(map) {
    this.keys = keyMap(map || {});
    if (this.rebind) this.cancelRebind();
    const c = this.hudCache;
    if (!c) return;
    const k = (id) => keyLabel(this.keys[id]);
    const btn = (act) => this.hudEl.querySelector(`[data-act="${act}"]`);
    if (btn("bag")) btn("bag").title = `Bag (${k("bag")})`;
    if (btn("codex")) btn("codex").title = `Codex (${k("codex")})`;
    if (btn("map")) btn("map").title = `Map (${k("map")})`;
    if (btn("journeys")) btn("journeys").title = `Journeys, goals & contracts (${k("journal")})`;
    const pKey = k("pause");
    if (btn("pause")) btn("pause").title = pKey === "Esc" ? "Pause (Esc)" : `Pause (Esc or ${pKey})`;
    if (c.runeA) {
      const kbd = c.runeA.querySelector(".kbd");
      if (kbd) kbd.textContent = k("cast1");
      c.runeA.title = k("cast1");
    }
    if (c.runeB) {
      const kbd = c.runeB.querySelector(".kbd");
      if (kbd) kbd.textContent = k("cast2");
      c.runeB.title = k("cast2");
    }
    if (c.quick) c.quick.forEach((el, i) => { el.dataset.key = k(`quick${i + 1}`); });
  }

  /* ---------------- HUD ---------------- */
  buildHUD() {
    this.hudEl.innerHTML = `
      <div class="vitals">
        <div class="sigil"><span class="lvl" id="hud-level">1</span><span class="lbl">Arcana</span></div>
        <div class="bars">
          <div class="who"><span class="name" id="hud-name">Aster</span><span class="role" id="hud-origin">Shrine-Born</span></div>
          <div class="hp-line">
            <span class="hp-label">Health</span>
            <div class="bar hp"><i id="hud-hp"></i><span id="hud-hp-text">100 / 100</span></div>
          </div>
          <div class="bar mana"><i id="hud-mana"></i></div>
          <div class="bar xp" id="hud-xp-wrap"><i id="hud-xp"></i></div>
        </div>
      </div>
      <div class="quest" id="hud-quest"></div>
      <div class="journeylog" id="hud-journey"></div>
      <div class="area" id="hud-area"><span class="aname"></span><span class="asub"></span><span class="adiff hidden" id="hud-diff"></span></div>
      <div class="hud-tools">
        <div class="crystals">${ICONS.crystal}<span id="hud-crystals">0</span></div>
        <button class="orb-btn bag-btn" data-act="bag" title="Bag (B)" aria-label="Open bag">${ICONS.bag}<span class="bag-count" id="hud-bag">0</span></button>
        <button class="orb-btn" data-act="codex" title="Codex (C)" aria-label="Open codex">${ICONS.book}</button>
        <button class="orb-btn" data-act="map" title="Map (M)" aria-label="Open map">${ICONS.map}</button>
        <button class="orb-btn" data-act="journeys" title="Journeys, goals & contracts (J)" aria-label="Open journeys and goals">${ICONS.scroll}</button>
        <button class="orb-btn" data-act="pause" title="Pause (Esc)" aria-label="Pause">${ICONS.pause}</button>
      </div>
      <div class="attune-frame">
        <div class="rune" id="rune-a" data-rune="a" title="Key 1"></div>
        <div class="fusion" id="hud-fusion">
          <div class="shape"></div>
          <div class="fname" id="hud-fusion-name">Fusion</div>
          <div class="fkey" id="hud-fusion-key">F · Fusion</div>
        </div>
        <div class="rune" id="rune-b" data-rune="b" title="Key 2"></div>
      </div>
      <div class="quickbar" id="hud-quick">
        <button class="quick empty" id="quick-3" data-act="quick" data-slot="3" title="Key 3"></button>
        <button class="quick empty" id="quick-4" data-act="quick" data-slot="4" title="Key 4"></button>
        <button class="quick empty" id="quick-5" data-act="quick" data-slot="5" title="Key 5"></button>
      </div>
      <div class="stamina"><i id="hud-stamina"></i></div>
      <div class="companion-chip hidden" id="hud-companion"><span class="gem"></span><span id="hud-companion-name">Spirit Wolf</span></div>
      <div class="buff-chip hidden" id="hud-buff"><span id="hud-buff-text">Ember</span></div>
      <div class="combo-chip hidden" id="hud-combo"><span id="hud-combo-text">×2</span><i id="hud-combo-bar"></i></div>
      <div class="riposte-pip" id="hud-riposte">Riposte</div>
    `;
    this.hudCache = {
      level: this.hudEl.querySelector("#hud-level"),
      name: this.hudEl.querySelector("#hud-name"),
      origin: this.hudEl.querySelector("#hud-origin"),
      hp: this.hudEl.querySelector("#hud-hp"),
      hpText: this.hudEl.querySelector("#hud-hp-text"),
      mana: this.hudEl.querySelector("#hud-mana"),
      xp: this.hudEl.querySelector("#hud-xp"),
      crystals: this.hudEl.querySelector("#hud-crystals"),
      bag: this.hudEl.querySelector("#hud-bag"),
      quest: this.hudEl.querySelector("#hud-quest"),
      journey: this.hudEl.querySelector("#hud-journey"),
      riposte: this.hudEl.querySelector("#hud-riposte"),
      area: this.hudEl.querySelector("#hud-area"),
      areaName: this.hudEl.querySelector("#hud-area .aname"),
      areaSub: this.hudEl.querySelector("#hud-area .asub"),
      diff: this.hudEl.querySelector("#hud-diff"),
      runeA: this.hudEl.querySelector("#rune-a"),
      runeB: this.hudEl.querySelector("#rune-b"),
      quick: [3, 4, 5].map((k) => this.hudEl.querySelector(`#quick-${k}`)),
      fusion: this.hudEl.querySelector("#hud-fusion"),
      fusionName: this.hudEl.querySelector("#hud-fusion-name"),
      fusionKey: this.hudEl.querySelector("#hud-fusion-key"),
      stamina: this.hudEl.querySelector("#hud-stamina"),
      companion: this.hudEl.querySelector("#hud-companion"),
      companionName: this.hudEl.querySelector("#hud-companion-name"),
      buff: this.hudEl.querySelector("#hud-buff"),
      buffText: this.hudEl.querySelector("#hud-buff-text"),
      combo: this.hudEl.querySelector("#hud-combo"),
      comboText: this.hudEl.querySelector("#hud-combo-text"),
      comboBar: this.hudEl.querySelector("#hud-combo-bar"),
    };
  }

  showHUD(on = true) {
    this.hudEl.classList.toggle("show", on);
    // Hidden HUD buttons must stay out of the tab order.
    this.hudEl.inert = !on;
  }
  showReticle(on) { this.reticleEl.classList.toggle("show", on); }

  setVitals(s) {
    const c = this.hudCache;
    if (!c) return;
    c.level.textContent = s.level;
    c.name.textContent = s.name;
    c.origin.textContent = s.origin;
    const hpFrac = s.hp / Math.max(1, s.maxHp);
    c.hp.style.width = `${Math.max(0, Math.min(100, hpFrac * 100))}%`;
    c.hpText.textContent = `${Math.ceil(Math.max(0, s.hp))} / ${s.maxHp}`;
    if (c.hp.parentElement) c.hp.parentElement.classList.toggle("low", hpFrac < 0.3 && s.hp > 0);
    c.mana.style.width = `${Math.max(0, Math.min(100, (s.mana / s.maxMana) * 100))}%`;
    c.stamina.style.width = `${Math.max(0, Math.min(100, s.stamina))}%`;
    // Show whether a dodge is in hand: it needs a fifth of the bar.
    if (c.stamina.parentElement) c.stamina.parentElement.classList.toggle("dodge-ready", s.stamina >= 20);
    if (c.xp) {
      const hasNext = s.xpNext !== null && s.xpNext !== undefined;
      c.xp.style.width = `${(hasNext ? Math.max(0, Math.min(1, s.xpFrac || 0)) : 1) * 100}%`;
      const next = s.nextUnlock
        ? ` · Next road: ${s.nextUnlock.name} at level ${s.nextUnlock.reqLevel}`
        : "";
      c.xp.parentElement.title = hasNext
        ? `Level ${s.level} · ${Math.floor(s.xp || 0)} / ${s.xpNext} XP · ${Math.ceil(s.xpToNext || 0)} XP to level ${s.level + 1}${next}`
        : `Level ${s.level} · ${Math.floor(s.xp || 0)} XP · highest level${next}`;
    }
    c.crystals.textContent = s.crystals;
    this.vignetteEl.classList.toggle("low", hpFrac < 0.3 && s.hp > 0);
  }

  // A short flash on the health bar makes each hit easy to read.
  pulseHealth() {
    const c = this.hudCache;
    if (!c || !c.hp || !c.hp.parentElement) return;
    const bar = c.hp.parentElement;
    bar.classList.remove("hit");
    void bar.offsetWidth;
    bar.classList.add("hit");
    clearTimeout(this.hpHitTimer);
    this.hpHitTimer = setTimeout(() => bar.classList.remove("hit"), 360);
  }

  // An Ember Tonic raises spell power for a while; the chip counts it down.
  setBuff(seconds, power = 0) {
    const c = this.hudCache;
    if (!c || !c.buff) return;
    const on = seconds > 0;
    if (c.buff.classList.contains("hidden") === on) c.buff.classList.toggle("hidden", !on);
    if (on) c.buffText.textContent = `Ember +${Math.round(power * 100)}% · ${Math.ceil(seconds)}s`;
  }

  // A run of clean hits: the count, and a bar that drains as the run cools.
  setCombo(count, frac) {
    const c = this.hudCache;
    if (!c || !c.combo) return;
    const on = count >= 2;
    if (c.combo.classList.contains("hidden") === on) c.combo.classList.toggle("hidden", !on);
    if (!on) return;
    const text = `×${count}`;
    if (c.comboText.textContent !== text) c.comboText.textContent = text;
    c.comboBar.style.width = `${Math.max(0, Math.min(1, frac)) * 100}%`;
  }

  setBag(used, capacity) {
    const c = this.hudCache;
    if (!c || !c.bag) return;
    c.bag.textContent = used;
    c.bag.parentElement.title = `Bag (${keyLabel(this.keys.bag)}) · ${used} / ${capacity} kinds`;
    c.bag.parentElement.classList.toggle("full", used >= capacity);
  }

  // Keys 3, 4 and 5 sit at the bottom left: what they hold and how many are left.
  setQuick(list) {
    const c = this.hudCache;
    if (!c || !c.quick) return;
    (list || []).forEach((s, i) => {
      const el = c.quick[i];
      if (!el) return;
      const sig = `${s.id}|${s.count}|${s.key}`;
      if (el.dataset.sig === sig) return;
      el.dataset.sig = sig;
      const bound = s.id && s.count > 0;
      el.classList.toggle("empty", !s.id);
      el.classList.toggle("out", !!s.id && s.count <= 0);
      el.innerHTML = s.id
        ? `<span class="qk">${s.key}</span><span class="qg">${ICONS[s.glyph] || ICONS.spark}</span><span class="qn">${s.count}</span>`
        : `<span class="qk">${s.key}</span><span class="qg"></span>`;
      el.title = s.id ? `${s.key} · ${s.name} × ${s.count}` : `${s.key} · empty. Drag a potion onto it in the bag.`;
      el.setAttribute("aria-label", el.title);
      el.setAttribute("aria-disabled", bound ? "false" : "true");
    });
  }

  setQuest(stageIndex, info = {}) {
    const stage = QUEST_STAGES[Math.min(stageIndex, QUEST_STAGES.length - 1)];
    let progress = "";
    let bar = null;
    if (stageIndex === 1) {
      progress = `${info.cleansed || 0} / 3 blooms cleansed`;
      bar = (info.cleansed || 0) / 3;
    }
    if (stageIndex === 3 && info.bossHp !== undefined) progress = `Terragorn · ${Math.ceil(info.bossHp)}%`;
    if (stageIndex >= 5 && info.restored) {
      const opened = info.opened || 0;
      const jd = info.journeysDone || 0;
      const jt = info.totalJourneys || JOURNEYS.length;
      progress = `${opened} / 9 wards open · ${jd} / ${jt} journeys complete`;
      bar = (opened / 9) * 0.5 + (jd / Math.max(1, jt)) * 0.5;
    }
    this.hudCache.quest.innerHTML = `
      <div class="chapter">${stage.chapter}</div>
      <div class="objective">${stage.objective}</div>
      ${progress ? `<div class="progress">${progress}</div>` : ""}
      ${bar !== null ? `<div class="qbar"><i style="width:${(Math.max(0, Math.min(1, bar)) * 100).toFixed(0)}%"></i></div>` : ""}
      <div class="way hidden"><i class="arw">${svg('<circle cx="12" cy="12" r="10.2" fill="none" stroke="rgba(230,201,143,0.4)" stroke-width="1.1"/><path d="M12 2.8 19.4 11.6h-4.6v9.6H9.2v-9.6H4.6L12 2.8Z" fill="currentColor" stroke="none"/>')}</i><b class="dst">—</b><span class="wht"></span></div>
    `;
  }

  // The compass line under the quest: an arrow that turns with the view, the
  // true compass word and the distance to the mark.
  setWaypoint(info) {
    const q = this.hudCache && this.hudCache.quest;
    if (!q) return;
    const way = q.querySelector(".way");
    if (!way) return;
    if (!info) { way.classList.add("hidden"); return; }
    way.classList.remove("hidden");
    way.querySelector(".arw").style.transform = `rotate(${Math.round(info.rot)}deg)`;
    way.querySelector(".dst").textContent = info.dist < 4 ? "here" : `${Math.round(info.dist)} m`;
    way.querySelector(".wht").textContent = `${info.word} · ${info.label}`;
  }

  setJourney(text) {
    const el = this.hudCache && this.hudCache.journey;
    if (!el) return;
    if (el.dataset.text === text) return;
    el.dataset.text = text;
    el.innerHTML = text;
    el.classList.toggle("show", !!text);
  }

  setRiposte(on) {
    const el = this.hudCache && this.hudCache.riposte;
    if (!el) return;
    el.classList.toggle("show", !!on);
  }

  setArea(name, sub = "") {
    const c = this.hudCache;
    if (!c || !c.area) return;
    if (c.areaName.textContent === name && c.areaSub.textContent === sub) return;
    c.areaName.textContent = name;
    c.areaSub.textContent = sub;
    c.area.classList.remove("pulse");
    void c.area.offsetWidth;
    c.area.classList.add("pulse");
  }

  // A gold dot on the Journeys button while a contract waits to be claimed.
  setJourneyBadge(count = 0) {
    const btn = this.hudEl.querySelector('[data-act="journeys"]');
    if (!btn) return;
    btn.classList.toggle("alert", count > 0);
    btn.title = count > 0
      ? `Journeys, goals & contracts (${keyLabel(this.keys.journal)}) · ${count} reward${count === 1 ? "" : "s"} ready to claim`
      : `Journeys, goals & contracts (${keyLabel(this.keys.journal)})`;
  }

  // The badge under the area name: world difficulty and the land's trial.
  setAreaDiff(text, diffId = "balanced", trialId = 1) {
    const c = this.hudCache;
    if (!c || !c.diff) return;
    c.diff.textContent = text || "";
    c.diff.className = `adiff d-${diffId} t-${trialId}${text ? "" : " hidden"}`;
  }

  setLoadout(slotA, slotB, fusion) {
    const c = this.hudCache;
    const paint = (el, id) => {
      const e = ELEMENTS[id] || ELEMENTS.fire;
      el.style.setProperty("--rune-color", e.css);
      const slotKey = keyLabel(el === c.runeA ? this.keys.cast1 : this.keys.cast2);
      el.innerHTML = `<span class="cd"></span><div class="ename">${e.name}</div>${ICONS[id] || ICONS.fire}<span class="mp">${e.spell.cost}</span><span class="kbd">${escapeHtml(slotKey)}</span>`;
      el.title = `${slotKey} · Cast ${e.name}`;
      el.classList.add("active");
    };
    paint(c.runeA, slotA);
    paint(c.runeB, slotB);
    c.fusionName.textContent = fusion ? fusion.name : "No fusion";
    c.fusionKey.textContent = fusion ? `${keyLabel(this.keys.fusion)} · Fusion` : "Needs two elements";
    c.fusion.classList.toggle("ready", !!fusion);
  }

  setFusionCooldown(seconds) {
    const c = this.hudCache;
    if (!c) return;
    if (seconds > 0) {
      c.fusion.classList.add("cooling");
      c.fusion.classList.remove("ready");
      c.fusionKey.textContent = `Recharging · ${Math.ceil(seconds)}s`;
    } else {
      c.fusion.classList.remove("cooling");
      c.fusion.classList.add("ready");
      c.fusionKey.textContent = `${keyLabel(this.keys.fusion)} · Fusion`;
    }
  }

  setRuneCooldown(slot, cd, total = 0.34) {
    const c = this.hudCache;
    if (!c) return;
    const el = slot === 0 ? c.runeA : c.runeB;
    const left = cd || 0;
    const cooling = left > 0.02;
    if (el.classList.contains("cooling") !== cooling) el.classList.toggle("cooling", cooling);
    // A sweep runs down as the spell recharges, so the wait can be seen.
    const k = total > 0 ? Math.min(1, left / total) : 0;
    el.style.setProperty("--cd", k.toFixed(3));
  }

  // A short flare on the rune that just fired, so the two hands read apart.
  flashRune(slot) {
    const c = this.hudCache;
    if (!c) return;
    const el = slot === 0 ? c.runeA : c.runeB;
    const timers = (this.runeTimers = this.runeTimers || []);
    clearTimeout(timers[slot]);
    el.classList.add("firing");
    timers[slot] = setTimeout(() => el.classList.remove("firing"), 190);
  }

  // Projected bracket over the locked foe or the foe under the pointer:
  // corners, name, distance, health and a short hint before locking.
  setLockOn(info) {
    const el = this.lockonEl;
    if (!el) return;
    if (!info) {
      if (el.classList.contains("show")) el.classList.remove("show");
      el.classList.remove("no-hp", "soft", "boss");
      return;
    }
    const name = el.querySelector(".lname");
    const dist = el.querySelector(".ldist");
    el.classList.add("show");
    el.classList.toggle("soft", !!info.soft);
    el.classList.toggle("boss", !!info.boss);
    el.style.left = `${info.x.toFixed(1)}px`;
    el.style.top = `${info.y.toFixed(1)}px`;
    el.style.setProperty("--box", `${Math.round(info.size)}px`);
    if (name.textContent !== info.name) name.textContent = info.name;
    const range = `${Math.round(info.dist)} m`;
    if (dist.textContent !== range) dist.textContent = range;
    const hint = el.querySelector(".lhint");
    if (hint) {
      const text = info.hint || "";
      if (hint.textContent !== text) hint.textContent = text;
      hint.style.display = text ? "" : "none";
    }
    const fill = el.querySelector(".lbar i");
    // A keeper's health sits on the big bar, so the bracket drops its own.
    el.classList.toggle("no-hp", info.frac === undefined);
    if (fill && info.frac !== undefined) fill.style.width = `${Math.max(0, Math.min(1, info.frac)) * 100}%`;
  }

  setCompanion(name, color) {
    const c = this.hudCache;
    if (!c) return;
    c.companion.classList.toggle("hidden", !name);
    if (name) {
      c.companionName.textContent = name;
      c.companion.style.setProperty("--c", color);
    }
  }

  setPrompt(key, text) {
    if (!key) { this.promptEl.classList.remove("show"); return; }
    this.promptEl.innerHTML = `<span class="key">${key}</span><span class="txt">${text}</span>`;
    this.promptEl.classList.add("show");
  }

  toast(text, kind = "") {
    const el = document.createElement("div");
    el.className = `toast ${kind}`;
    el.innerHTML = text;
    this.toastEl.appendChild(el);
    while (this.toastEl.children.length > 4) this.toastEl.firstElementChild.remove();
    setTimeout(() => {
      el.classList.add("out");
      setTimeout(() => el.remove(), 500);
    }, 4800);
  }

  damageAt(x, y, text, kind = "") {
    if (x < -100 || y < -100) return;
    const el = document.createElement("div");
    el.className = `dmg ${kind}`;
    el.textContent = text;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    this.dmgEl.appendChild(el);
    setTimeout(() => el.remove(), 1000);
  }

  boss(show, data = {}) {
    this.bossEl.classList.toggle("show", show);
    // A keeper bar sits under the quest card, so it never covers the goal.
    this.bossEl.classList.toggle("keeper", /^keeper/i.test(data.subtitle || ""));
    if (!show) return;
    if (!this.bossEl.dataset.built || (data.name && data.name !== this.bossName)) {
      this.bossName = data.name;
      this.bossEl.dataset.built = "1";
      this.bossEl.innerHTML = `
        <div class="boss-sub">${data.subtitle || "Guardian of Earth"}</div>
        <div class="boss-name">${data.name || "Terragorn"}</div>
        <div class="boss-track"><i id="boss-fill"></i></div>`;
      this.bossFill = this.bossEl.querySelector("#boss-fill");
    }
    if (data.frac !== undefined && this.bossFill) this.bossFill.style.width = `${Math.max(0, data.frac * 100)}%`;
  }

  letterbox(on) { this.letterboxEl.classList.toggle("on", on); }

  flash(color = "#fff7e0", strength = 0.5, duration = 700) {
    this.flashEl.style.background = color;
    try {
      this.flashEl.animate([{ opacity: strength }, { opacity: 0 }], { duration, easing: "ease-out" });
    } catch { this.flashEl.style.opacity = 0; }
  }

  closeScreens() {
    const active = document.activeElement;
    if (active && this.root.contains(active)) active.blur();
    for (const s of this.root.querySelectorAll(".screen")) s.classList.remove("open");
    this.currentScreen = null;
    this.stopDialogue();
    this.letterbox(false);
    this.showHUD(true);
  }

  showScreen(name, keepFocus = null) {
    for (const s of this.root.querySelectorAll(".screen")) s.classList.toggle("open", s.dataset.screen === name);
    this.currentScreen = name;
    this.showHUD(!(name === "dialogue" || name === "restore"));
    // The HUD sits behind a menu. Keep its buttons out of the menu's tab order.
    if (name) this.hudEl.inert = true;
    if (!name || name === "title" || name === "dialogue") return;
    const open = this.root.querySelector(`.screen[data-screen="${name}"]`);
    if (!open) return;
    let focus = null;
    if (keepFocus) {
      const keys = Object.keys(keepFocus);
      const matches = [...open.querySelectorAll("button, input, select, textarea, [tabindex]")].filter((el) => {
        const data = el.dataset;
        return Object.keys(data).length === keys.length && keys.every((key) => data[key] === keepFocus[key]);
      });
      if (matches.length === 1) focus = matches[0];
    }
    focus = focus || open.querySelector("[data-autofocus]") || open.querySelector(".btn.primary:not([disabled])") || open.querySelector("button:not([disabled]), input");
    if (focus) focus.focus({ preventScroll: true });
  }

  screen(name) { this.showScreen(name); }

  /* ---------------- title ---------------- */
  showTitle(hasSave, savedName, savedPlace) {
    // The desktop shell opens the page with ?desktop=1. Hide its own download link there.
    let inApp = false;
    try {
      inApp = new URLSearchParams(location.search).has("desktop");
    } catch {
      inApp = false;
    }
    const tkeys = keyMap(this.savedState?.keys || {});
    const tmove = ["forward", "left", "back", "right"].map((id) => tkeys[id]);
    const twalk = tmove.every((code) => code.startsWith("Key"))
      ? tmove.map((code) => code.slice(3)).join("")
      : tmove.map((code) => keyLabel(code)).join(" ");
    this.root.querySelectorAll('.screen[data-screen="title"]').forEach((n) => n.remove());
    const el = document.createElement("section");
    el.className = "screen title open";
    el.dataset.screen = "title";
    el.innerHTML = `
      <div class="title-inner">
        <div class="title-eyebrow">A tale of the Whispering Forest</div>
        <h1 class="title-logo">Guardians<br><em>of Arcana</em></h1>
        <div class="title-rule"></div>
        <p class="title-copy">Six Guardians hold the world together. One of them is dreaming badly.
          Walk the old forest, <b>fuse the elements</b>, and call a friend home.</p>
        <div class="title-actions">
          ${hasSave
            ? `<button class="btn primary" data-act="continueGame">Continue · ${savedName || "Aster"}</button>
               <button class="btn" data-act="newGame">New Journey</button>`
            : `<button class="btn primary" data-act="newGame">Begin the Journey</button>`}
          <button class="btn ghost small" data-act="titleCodex">The Arcana</button>
          ${inApp ? "" : `<a class="btn ghost small title-download" href="./downloads/GuardiansOfArcana-Setup.exe" download>Download for Windows</a>`}
        </div>
        ${hasSave ? `<div class="saved-note">A journey already begun waits in ${savedPlace || "the shrine glade"}.</div>` : `<div class="saved-note">A quiet adventure for curious mages, ages 10 and up.</div>`}
        ${inApp ? "" : `<div class="saved-note title-download-note">Play here in your browser, or download the Windows game to install and play offline.</div>`}
      </div>
      <div class="title-foot">
        <span><kbd>${twalk}</kbd> Walk</span>
        <span><kbd>LMB</kbd> Look · <kbd>RMB</kbd> Turn</span>
        <span><kbd>${keyLabel(tkeys.cast1)}</kbd>/<kbd>${keyLabel(tkeys.cast2)}</kbd> Cast</span>
        <span><kbd>${keyLabel(tkeys.fusion)}</kbd> Fuse</span>
        <span><kbd>${keyLabel(tkeys.lock)}</kbd> / <kbd>Click foe</kbd> Target</span>
        <span><kbd>Esc</kbd> Pause</span>
      </div>
    `;
    this.root.appendChild(el);
    this.showScreen("title");
    this.showHUD(false);
    this.currentScreen = "title";
  }

  hideTitle() {
    const t = this.root.querySelector('.screen[data-screen="title"]');
    if (t) t.classList.remove("open");
    this.currentScreen = null;
  }

  // Replacing an old journey is a choice, not an accident.
  showNewGameConfirm(savedName, savedPlace) {
    this.root.querySelectorAll('.screen[data-screen="confirm-new"]').forEach((n) => n.remove());
    const el = document.createElement("section");
    el.className = "screen dim";
    el.dataset.screen = "confirm-new";
    el.innerHTML = `
      <div class="confirm-wrap">
        <div class="kicker">Your saved journey</div>
        <h2>Start a new journey?</h2>
        <p><b>${escapeHtml(savedName || "Aster")}</b>'s journey waits in ${escapeHtml(savedPlace || "the shrine glade")}. A new journey replaces it. This cannot be undone.</p>
        <div class="cinematic-actions">
          <button class="btn primary" data-act="backToTitle" data-autofocus>Keep my journey</button>
          <button class="btn ghost" data-act="confirmNewGame">Start a new journey</button>
        </div>
      </div>
    `;
    this.root.appendChild(el);
    this.showScreen("confirm-new");
    this.showHUD(false);
  }

  /* ---------------- customize ---------------- */
  showCustomize(look) {
    this.lookDraft = { ...look };
    this.root.querySelectorAll('.screen[data-screen="customize"]').forEach((n) => n.remove());
    const el = document.createElement("section");
    el.className = "screen customize open";
    el.dataset.screen = "customize";
    el.innerHTML = `
      <div class="customize-panel">
        <div class="kicker">Shape your mage</div>
        <h2 class="cust-title">Who answers<br>the forest?</h2>
        <p class="cust-sub">Two Attunements, one name, and a very old forest that has been waiting for someone exactly like you.</p>

        <div class="field">
          <div class="field-label">Your name</div>
          <input class="name-input" id="cust-name" maxlength="16" value="${escapeHtml(look.name)}" autocomplete="off" spellcheck="false" data-autofocus />
        </div>

        <div class="field">
          <div class="field-label">Where you began</div>
          <div class="chips" id="origin-chips">
            ${ORIGINS.map((o) => `<button class="chip ${o.id === look.origin ? "on" : ""}" data-set="origin" data-value="${o.id}" title="${o.desc}">${o.name}</button>`).join("")}
          </div>
          <p class="cust-note" id="origin-note" style="margin-top:10px">${ORIGINS.find((o) => o.id === look.origin).desc} <span style="color:var(--gold)">${ORIGINS.find((o) => o.id === look.origin).perk}</span></p>
        </div>

        <div class="field">
          <div class="field-label">How the forest fights</div>
          <div class="chips" id="diff-chips">
            ${DIFFICULTY.map((d) => `<button class="chip ${d.id === this.difficulty ? "on" : ""}" data-diff="${d.id}" title="${escapeHtml(d.note)}">${d.name}</button>`).join("")}
          </div>
          <p class="cust-note" id="diff-note" style="margin-top:10px">${DIFFICULTY.find((d) => d.id === this.difficulty).note} You can change it later in the pause menu.</p>
        </div>

        <div class="field">
          <div class="field-label">Robe colour</div>
          <div class="swatches" id="robe-swatches">
            ${ROBES.map((r) => `<button class="swatch ${r.id === look.robe ? "on" : ""}" data-set="robe" data-value="${r.id}" title="${r.name}" style="background:${hex(r.color)}"></button>`).join("")}
          </div>
        </div>

        <div class="field">
          <div class="field-label">Trim</div>
          <div class="swatches" id="trim-swatches">
            ${TRIMS.map((t) => `<button class="swatch ${t.id === look.trim ? "on" : ""}" data-set="trim" data-value="${t.id}" title="${t.name}" style="background:${hex(t.color)}"></button>`).join("")}
          </div>
        </div>

        <div class="field">
          <div class="field-label">Hair</div>
          <div class="swatches" id="hair-swatches" style="margin-bottom:10px">
            ${HAIR_COLORS.map((h) => `<button class="swatch ${h.id === look.hair ? "on" : ""}" data-set="hair" data-value="${h.id}" title="${h.name}" style="background:${hex(h.color)}"></button>`).join("")}
          </div>
          <div class="chips" id="style-chips">
            ${HAIR_STYLES.map((h) => `<button class="chip ${h.id === look.style ? "on" : ""}" data-set="style" data-value="${h.id}">${h.name}</button>`).join("")}
          </div>
        </div>

        <div class="field">
          <div class="field-label">Skin</div>
          <div class="swatches" id="skin-swatches">
            ${SKIN_TONES.map((s) => `<button class="swatch ${s.id === look.skin ? "on" : ""}" data-set="skin" data-value="${s.id}" title="${s.name}" style="background:${hex(s.color)}"></button>`).join("")}
          </div>
        </div>

        <div class="cust-actions">
          <button class="btn primary" data-act="beginGame">Enter the Forest</button>
          <button class="link-btn" data-act="backToTitle">Return to title</button>
        </div>
        <p class="cust-note" style="margin-top:16px">You can change your robes later at the shrine.</p>
      </div>
      <div class="stage-caption">
        <div class="cap-kicker">Your mage</div>
        <div class="cap-name" id="cap-name">${escapeHtml(look.name)}</div>
        <div class="cap-role" id="cap-origin">${ORIGINS.find((o) => o.id === look.origin).name}</div>
      </div>
      <div class="stage-hint">Your choices appear live · The mage turns to show them</div>
    `;
    this.root.appendChild(el);
    this.showScreen("customize");
    this.showHUD(false);

    const panel = el.querySelector(".customize-panel");
    panel.addEventListener("click", (e) => {
      const d = e.target.closest("[data-diff]");
      if (d) {
        this.difficulty = d.dataset.diff;
        el.querySelectorAll("[data-diff]").forEach((n) => n.classList.toggle("on", n === d));
        const def = DIFFICULTY.find((x) => x.id === d.dataset.diff);
        el.querySelector("#diff-note").textContent = `${def.note} You can change it later in the pause menu.`;
        this.emit("difficulty", { id: d.dataset.diff });
        return;
      }
      const b = e.target.closest("[data-set]");
      if (!b) return;
      const key = b.dataset.set, value = b.dataset.value;
      this.lookDraft[key] = value;
      const group = b.parentElement;
      group.querySelectorAll(".chip, .swatch").forEach((n) => n.classList.toggle("on", n === b));
      if (key === "origin") {
        const o = ORIGINS.find((x) => x.id === value);
        el.querySelector("#cap-origin").textContent = o.name;
        el.querySelector("#origin-note").innerHTML = `${o.desc} <span style="color:var(--gold)">${o.perk}</span>`;
      }
      this.emit("lookChange", { ...this.lookDraft });
    });
    el.querySelector("#cust-name").addEventListener("input", (e) => {
      const v = e.target.value.replace(/[<>]/g, "").slice(0, 16);
      this.lookDraft.name = v;
      el.querySelector("#cap-name").textContent = v || "The mage";
      this.emit("lookChange", { ...this.lookDraft });
    });
    el.querySelector("#cust-name").addEventListener("keydown", (e) => { if (e.key === "Enter") this.emit("beginGame"); });
    setTimeout(() => el.querySelector("#cust-name").focus(), 350);
  }

  /* ---------------- codex ---------------- */
  openCodex(state) {
    this.savedState = state;
    this.root.querySelectorAll('.screen[data-screen="codex"]').forEach((n) => n.remove());
    const el = document.createElement("section");
    el.className = "screen dim";
    el.dataset.screen = "codex";
    el.innerHTML = `
      <div class="codex-wrap">
        <div class="screen-head">
          <div>
            <div class="kicker">The Arcana</div>
            <h2 class="screen-title">Codex</h2>
            <p class="subtitle" style="margin-top:10px">Everything a young mage has learned, and a few things the forest has not told you yet.</p>
          </div>
          <button class="close-x" data-act="close" aria-label="Close codex">✕</button>
        </div>
        <div class="codex-tabs" id="codex-tabs">
          ${[["elements", "Attunements"], ["fusions", "Fusions"], ["bestiary", "Bestiary"], ["lore", "Lore"]].map(([id, label]) =>
            `<button class="codex-tab ${id === this.codexTab ? "on" : ""}" data-tab="${id}">${label}</button>`).join("")}
        </div>
        <div class="codex-list" id="codex-list"></div>
        <div class="codex-note" id="codex-note"></div>
      </div>
    `;
    this.root.appendChild(el);
    this.showScreen("codex");
    el.querySelector("#codex-tabs").addEventListener("click", (e) => {
      const b = e.target.closest("[data-tab]");
      if (!b) return;
      this.codexTab = b.dataset.tab;
      el.querySelectorAll(".codex-tab").forEach((n) => n.classList.toggle("on", n === b));
      this.renderCodex(el, state);
    });
    this.renderCodex(el, state);
  }

  renderCodex(el, state) {
    const list = el.querySelector("#codex-list");
    const note = el.querySelector("#codex-note");
    const owned = state.elements || ["fire", "storm"];
    if (this.codexTab === "elements") {
      list.innerHTML = ELEMENT_ORDER_LOCAL.map((id) => {
        const e = ELEMENTS[id];
        const on = owned.includes(id);
        return entry(e.id, e.name, on ? e.title : "Not yet attuned", e.blurb, on ? "" : "Sealed", e.css, !on);
      }).join("");
      note.innerHTML = `Fusions are made by holding two Attunements at once. <b>Your loadout can be changed in the pause menu</b> once you have more than two.`;
    } else if (this.codexTab === "fusions") {
      list.innerHTML = FUSIONS.map((f) => {
        const a = ELEMENTS[f.pair[0]], b = ELEMENTS[f.pair[1]];
        const ready = owned.includes(f.pair[0]) && owned.includes(f.pair[1]);
        const meta = `${a.name} + ${b.name} · ${f.kind.toUpperCase()}`;
        const desc = ready ? f.desc : `Sealed until you carry both ${a.name} and ${b.name}.`;
        return entry(f.id, f.name, meta, desc, ready ? `${f.cost} mana · ${f.cooldown}s recharge` : "Undiscovered", f.css, !ready);
      }).join("");
      note.innerHTML = `A fusion is an argument the elements enjoy having. <b>Press F</b> to cast the fusion of your two equipped Attunements. Healing fusions give back more in deeper lands.`;
    } else if (this.codexTab === "bestiary") {
      const known = state.bestiary || ["blightling", "hound", "wisp"];
      list.innerHTML = BESTIARY.map((b) => entry(b.id, b.name, b.meta, b.desc, known.includes(b.id) ? b.fx : "Not yet encountered", b.id === "terragorn" ? "#b2e39a" : b.id === "wolf" ? "#7fe2ee" : "#c3a6ff", !known.includes(b.id))).join("");
      note.innerHTML = `Corruption is grief that forgot to end. <b>The forest does not ask you to hate it.</b>`;
    } else {
      list.innerHTML = LORE.map((l) => entry(l.id, l.name, l.meta, l.desc, "", "#e6c98f")).join("");
      note.innerHTML = `“The Arcana is not a thing you have. It is a conversation you keep having.” — Elder Maren`;
    }
  }

  openMap(state) {
    this.root.querySelectorAll('.screen[data-screen="map"]').forEach((n) => n.remove());
    const el = document.createElement("section");
    el.className = "screen dim";
    el.dataset.screen = "map";
    const st = state || this.savedState || {};
    const blooms = st.blooms || [false, false, false];
    const raw = (x, z) => ({
      x: Math.max(4, Math.min(96, 50 + x * 0.84)),
      y: Math.max(4, Math.min(96, 10 + ((20 - z) / 172) * 86)),
    });
    const pct = (v) => `${v.toFixed(1)}%`;
    const pos = (x, z) => { const p = raw(x, z); return { left: pct(p.x), top: pct(p.y) }; };
    // Where the mage stands. The map is the forest, so a mark in another land
    // would sit off the paper: the side panel says where you are instead.
    const me = st.player || null;
    const inForest = (st.areaId || "forest") === "forest";
    const here = !!(me && inForest);
    // The quest mark, drawn with a dashed line from where you stand.
    const q = st.quest || null;
    const qHere = !!(q && (q.land || "forest") === "forest");
    const qLine = here && qHere ? { a: raw(me.x, me.z), b: raw(q.x, q.z) } : null;
    const qDist = q && me ? Math.round(Math.hypot(q.x - me.x, q.z - me.z)) : 0;
    const diff = DIFFICULTY.find((d) => d.id === (st.difficulty || "balanced")) || DIFFICULTY[1];
    const trialNow = TRIALS.find((t) => t.id === (st.trial || 1)) || TRIALS[0];
    const allContracts = st.contracts || CONTRACTS.map((c) => ({ ...c, count: 0, done: false }));
    const openedCount = OUTER_REGIONS.filter((id) => st.regions && st.regions[id]).length;
    const li = st.levelInfo || { level: st.level || 1, xp: st.xp || 0, next: null };
    const nu = st.nextUnlock || null;
    const tc = st.trackedContract ? allContracts.find((c) => c.id === st.trackedContract) : null;

    const markers = [];
    const facing = me && Number.isFinite(me.rot)
      ? `<i class="facing" style="transform:rotate(${Math.round(me.rot * 180 / Math.PI)}deg)"></i>`
      : "";
    if (here) markers.push(marker("You", pos(me.x, me.z), "you", facing));
    if (qHere) markers.push(marker("Quest", pos(q.x, q.z), "goal"));
    markers.push(marker("The Shrine Glade", pos(0, -6), "gold"));
    blooms.forEach((done, i) => markers.push(marker(`Bloom ${["I", "II", "III"][i]}`, pos([-26, 28, -4][i], [-34, -46, -64][i]), done ? "done" : "violet")));
    markers.push(marker(st.brambles ? "Burned Thicket" : "Burned Thicket", pos(38, -14), st.brambles ? "done" : ""));
    markers.push(marker(st.vaultOpen ? "Deep Root Vault" : "Sealed Vault", pos(-44, -70), st.vaultOpen ? "done" : ""));
    markers.push(marker(st.gateOpen ? "Sunken Sanctum" : "Sanctum Gate", pos(0, -98), st.gateOpen ? "gold" : ""));
    markers.push(marker(st.restored ? "Terragorn Restored" : "Guardian's Arena", pos(0, -124), st.restored ? "done" : "violet"));
    // Shops and unopened chests, so a trader is never a lucky find.
    for (const shop of SHOPS) {
      if (shop.region !== "forest") continue;
      markers.push(marker(shop.name, pos(shop.x, shop.z), "shop", "", "top"));
    }
    for (const c of CHESTS) {
      if (c.region !== "forest" || (st.chests && st.chests[c.id])) continue;
      markers.push(marker("Chest", pos(c.x, c.z), "chest"));
    }
    const landMeta = (id) => {
      const j = JOURNEYS.find((x) => x.id === id);
      const js = (st.journeys || {})[id];
      const trial = TRIALS.find((t) => t.id === ((st.trials || {})[id] || 1)) || TRIALS[0];
      const step = j ? (js?.done ? "Journey clear" : `Journey ${Math.min((js?.step || 0) + 1, j.steps.length)} / ${j.steps.length}`) : "";
      return `${trial.name}${step ? ` · ${step}` : ""}`;
    };
    const shopRows = SHOPS.map((s) => {
      const open = s.region === "forest" || !!(st.regions && st.regions[s.region]);
      const land = (REGIONS[s.region] || REGIONS.forest).name;
      return `<div class="map-item map-travel">
        <span class="dotmark ${open ? "on" : ""}"></span>
        <span class="mitem">${escapeHtml(s.name)}<em class="map-trial">${escapeHtml(land)}</em></span>
        <span class="mjump">${open
          ? `<button class="mjump-btn" data-act="travel" data-region="${s.region}" data-spot="trader" aria-label="Travel to ${escapeHtml(s.name)}">Shop</button>`
          : `<span class="mstate">Locked</span>`}</span>
      </div>`;
    }).join("");
    const travelRows = [REGIONS.forest]
      .concat(OUTER_REGIONS.map((id) => REGIONS[id]))
      .map((r) => {
        const open = r.id === "forest" || !!(st.regions && st.regions[r.id]);
        const meta = `Level ${r.reqLevel} · ${diff.name} · ${r.id === "forest" ? "The old wood" : landMeta(r.id)}`;
        let tag = "";
        if (open) {
          const regionContracts = allContracts.filter((c) => c.region === r.id);
          if (tc && tc.region === r.id && !tc.done) tag = "Tracked";
          else if (regionContracts.some((c) => c.done)) tag = "Claim ready";
        }
        return travelRow(r, open, meta, !!q && q.land === r.id, st.level || 1, tag);
      })
      .join("");

    el.innerHTML = `
      <div class="map-wrap">
        <div class="screen-head">
          <div>
            <div class="kicker">${REGION.name}</div>
            <h2 class="screen-title">The Forest Map</h2>
            <p class="subtitle" style="margin-top:10px">${REGION.blurb}</p>
          </div>
          <button class="close-x" data-act="close" aria-label="Close map">✕</button>
        </div>
        <div class="map-body">
          <div class="map-left">
            <div class="map-canvas">
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                  <linearGradient id="mapglow" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#8fd8b0" stop-opacity="0.10"/>
                    <stop offset="100%" stop-color="#0a1a14" stop-opacity="0"/>
                  </linearGradient>
                </defs>
                <rect width="100" height="100" fill="url(#mapglow)"/>
                <path d="M14 60 C18 40 34 30 48 34 C62 20 82 26 88 44 C96 62 84 78 70 82 C58 94 38 92 28 82 C16 78 10 70 14 60Z" fill="none" stroke="rgba(150,200,160,0.14)" stroke-width="0.5"/>
                <path d="M20 52 C30 44 36 52 44 46 C52 40 60 48 68 42" fill="none" stroke="rgba(150,200,160,0.12)" stroke-width="0.4"/>
                <path d="M20 66 C30 58 38 68 48 60 C58 52 66 62 78 54" fill="none" stroke="rgba(150,200,160,0.1)" stroke-width="0.4"/>
                <path d="M68 22 C74 32 70 44 76 54 C80 62 76 74 70 84" fill="none" stroke="rgba(111,216,196,0.28)" stroke-width="0.5"/>
                <path d="M50 92 C50 78 50 66 50 54 C50 44 50 34 50 22" fill="none" stroke="rgba(230,201,143,0.35)" stroke-width="0.45" stroke-dasharray="1.2 1.6"/>
                <ellipse cx="70" cy="20" rx="7" ry="4.4" fill="rgba(90,180,180,0.18)" stroke="rgba(140,230,220,0.3)" stroke-width="0.3"/>
                <circle cx="50" cy="17" r="5.2" fill="rgba(230,201,143,0.08)" stroke="rgba(230,201,143,0.4)" stroke-width="0.4"/>
                <circle cx="50" cy="85" r="9" fill="rgba(160,110,240,0.08)" stroke="rgba(180,140,255,0.3)" stroke-width="0.4"/>
                <text x="50" y="9.5" text-anchor="middle" fill="rgba(244,236,216,0.4)" font-size="2.6" letter-spacing="0.8">WHISPERING FOREST</text>
                <text x="50" y="97" text-anchor="middle" fill="rgba(195,166,255,0.5)" font-size="2.4" letter-spacing="0.8">TO THE CRYSTAL CAVERNS</text>
              </svg>
              ${qLine ? `<svg class="map-line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line x1="${qLine.a.x.toFixed(1)}" y1="${qLine.a.y.toFixed(1)}" x2="${qLine.b.x.toFixed(1)}" y2="${qLine.b.y.toFixed(1)}"/></svg>` : ""}
              ${markers.join("")}
            </div>
            <div class="map-legend">
              <span class="legend-item"><span class="dotmark on"></span>Key place</span>
              <span class="legend-item"><span class="dotmark" style="background:#c3a6ff;box-shadow:0 0 10px #c3a6ff"></span>Corruption</span>
              <span class="legend-item"><span class="dotmark" style="background:#b2e39a;box-shadow:0 0 10px #b2e39a"></span>Healed / complete</span>
              <span class="legend-item"><span class="dotmark" style="background:#9fe8ff;box-shadow:0 0 10px #9fe8ff"></span>You are here</span>
              <span class="legend-item"><span class="dotmark" style="background:#ffd88a;box-shadow:0 0 10px #ffd88a"></span>Quest</span>
              <span class="legend-item"><span class="dotmark" style="background:#ffd08a;border-radius:50%;box-shadow:0 0 10px #ffd08a"></span>Shop</span>
              <span class="legend-item"><span class="dotmark" style="background:#b98a52;box-shadow:0 0 8px #b98a52"></span>Chest</span>
            </div>
          </div>
          <div class="map-side">
            <h3>${REGION.name}</h3>
            <p>${REGION.blurb}</p>
            ${q ? `<p class="map-quest"><b>${escapeHtml(q.label)}</b> · ${escapeHtml(q.where)}${qHere && here ? ` · ${qDist} m away` : qHere ? " · in the forest" : ` · travel to ${escapeHtml((REGIONS[q.land] || REGIONS.forest).name)}`}</p>` : ""}
            ${me ? `<p class="map-you">${here
              ? `<b>You are here.</b> Your mark stands where you do, so the map can point the way.`
              : `<b>This map shows the forest.</b> You stand in ${escapeHtml(st.area || "another land")}.`}</p>` : ""}
            <div class="map-purse">Purse · <b>${st.crystals ?? 0} crystals</b> · Level <b>${st.level || 1}</b></div>
            <div class="map-diff"><b>Difficulty · ${diff.name}</b> — you take ×${diff.dmg} damage, foes carry ×${diff.hp} health. · <b>Here: ${escapeHtml(st.area || REGION.name)} · ${trialNow.name}</b> — foes ×${trialNow.hp} health, ×${trialNow.dmg} damage · drops ×${trialNow.loot} · XP ×${trialNow.xp}.</div>
            <div class="jstats map-stats">
              <div class="jstat"><span>Level</span><b>${st.level || 1}</b><em>${li.next ? `${Math.max(0, li.next - (li.xp || 0))} XP to next` : "Highest level"}</em></div>
              <div class="jstat"><span>Wards open</span><b>${openedCount} / 9</b><em>outer roads</em></div>
              <div class="jstat"><span>Journeys</span><b>${st.journeysDone || 0} / ${JOURNEYS.length}</b><em>roads finished</em></div>
              <div class="jstat"><span>Contracts</span><b>${st.contractsReady || 0}</b><em>ready to claim</em></div>
            </div>
            <p class="map-hint">${nu ? (nu.ready ? `<b style="color:var(--gold)">${escapeHtml(nu.name)}</b> is ready — open its ward gate.` : `Next road: <b style="color:var(--gold)">${escapeHtml(nu.name)}</b> at level ${nu.reqLevel} (you are ${st.level || 1}, ${nu.gap} level${nu.gap === 1 ? "" : "s"} to go).`) : "Every ward is open."}</p>
            ${tc ? `<p class="map-hint">Tracked contract: <b style="color:var(--gold)">${escapeHtml(tc.label)}</b> · ${tc.done ? `ready to claim in Journeys (${keyLabel(this.keys.journal)})` : `${Math.min(tc.count, tc.goal.count)} / ${tc.goal.count} · ${escapeHtml(REGIONS[tc.region].name)}`}</p>` : ""}
            <div class="field-label">What next</div>
            <p class="map-hint"><b style="color:var(--gold)">${escapeHtml(st.lead?.land || REGION.name)}</b> · ${escapeHtml(st.lead?.text || "Look around and see what the forest asks.")}</p>
            <div class="divider" style="margin:16px 0"></div>
            <div class="field-label">Shops</div>
            <p class="map-hint">Every land keeps one trader. Travel to a shop you have opened, or walk up to its counter and press <b>E</b>. A gold coin hangs over every stall.</p>
            <div class="map-list">${shopRows}</div>
            <div class="divider" style="margin:16px 0"></div>
            <div class="map-list">
              ${mapRow("Cleanse the corruption blooms", blooms.filter(Boolean).length === 3, `${blooms.filter(Boolean).length} / 3`)}
              ${mapRow("Free the Burned Thicket", st.brambles, st.brambles ? "Freed" : "Brambled")}
              ${mapRow("Open the Deep Root vault", st.vaultOpen, st.vaultOpen ? "Open" : "Sealed")}
              ${mapRow("Enter the Sunken Sanctum", st.gateOpen, st.gateOpen ? "Open" : "Closed")}
              ${mapRow("Restore Terragorn", st.restored, st.restored ? "Restored" : st.bossDefeated ? "Ready" : "Unknown")}
            </div>
            <div class="divider" style="margin:20px 0"></div>
            <div class="field-label">Fast travel</div>
            <p class="map-hint">Nine outer lands, each harder than the last. Choose one you have opened, then its ward or its shop. Each land shows its level, world difficulty, trial and journey.</p>
            <div class="map-list">${travelRows}</div>
          </div>
        </div>
      </div>
    `;
    this.root.appendChild(el);
    this.showScreen("map");
  }

  /* ---------------- journeys ---------------- */
  openJournal(state) {
    // Coming back from Journeys should land on the same spot and button.
    if (this.currentScreen === "pause") {
      const pause = this.root.querySelector('.screen[data-screen="pause"]');
      this.pauseReturn = {
        scrollTop: pause?.querySelector(".pause-body")?.scrollTop || 0,
        focus: { act: "journeys" },
      };
    }
    this.savedState = state;
    this.root.querySelectorAll('.screen[data-screen="journal"]').forEach((n) => n.remove());
    const el = document.createElement("section");
    el.className = "screen dim";
    el.dataset.screen = "journal";
    const journeys = state.journeys || {};
    const sigils = state.sigils || [];
    const opened = state.regions || {};
    const mats = state.materials || {};
    const pouchItems = MATERIAL_ORDER.map((id) => {
      const m = MATERIALS[id];
      const n = mats[id] || 0;
      return `<span class="craft-mat ${n ? "on" : ""}" style="--c:${hex(m.color)}"><i></i>${escapeHtml(m.name)} <b>${n}</b></span>`;
    }).join("");
    const levelNow = state.level || 1;
    const li = state.levelInfo || { level: levelNow, xp: state.xp || 0, next: null, toNext: 0, frac: 0 };
    const openedCount = OUTER_REGIONS.filter((id) => opened[id]).length;
    const journeysDone = JOURNEYS.filter((j) => (journeys[j.id] || {}).done).length;
    const allContracts = state.contracts || CONTRACTS.map((c) => ({ ...c, count: 0, done: false }));
    const isOpen = (c) => c.region === "forest" || !!opened[c.region];
    const trialFor = (region) => TRIALS.find((t) => t.id === ((state.trials || {})[region] || 1)) || TRIALS[0];
    const trackedId = state.trackedContract || null;
    const readyContracts = allContracts.filter((c) => isOpen(c) && c.done);
    const activeContracts = allContracts.filter((c) => isOpen(c) && !c.done);
    const lockedContracts = allContracts.filter((c) => !isOpen(c));
    const contractRow = (c, locked = false) => {
      const tr = trialFor(c.region);
      const pay = Math.round(c.reward.crystals * tr.loot);
      const payXp = Math.round(c.reward.xp * tr.xp);
      const matText = Object.entries(c.reward.mats || {}).map(([m, n]) => `${n} ${MATERIALS[m].name}`).join(", ");
      const bonus = tr.id > 1 ? ` · ${tr.name} bonus included (crystals ×${tr.loot} · XP ×${tr.xp})` : "";
      const reward = `${pay} crystals · ${payXp} xp${matText ? ` · ${matText}` : ""}${bonus}`;
      const tracked = trackedId === c.id;
      const region = REGIONS[c.region];
      const frac = locked ? 0 : c.done ? 1 : Math.min(1, c.count / c.goal.count);
      const stateText = locked
        ? `Opens in ${region.name} · level ${region.reqLevel}${levelNow >= region.reqLevel ? " · ward ready" : ` (you are ${levelNow})`}`
        : `${escapeHtml(reward)} · ${c.done ? "Ready to claim" : `${Math.min(c.count, c.goal.count)} / ${c.goal.count}`}`;
      const trackBtn = locked ? "" : `<button class="btn tiny ${tracked ? "" : "ghost"}" data-act="trackContract" data-id="${c.id}">${tracked ? "Tracking" : "Track"}</button>`;
      const claimBtn = locked
        ? `<button class="btn small ghost" disabled>Locked</button>`
        : c.done
          ? `<button class="btn small" data-act="claimContract" data-id="${c.id}">Claim</button>`
          : `<button class="btn small ghost" data-act="claimContract" data-id="${c.id}" disabled>Working</button>`;
      return `<div class="craft-row contract-row ${c.done && !locked ? "ready" : ""} ${locked ? "locked" : ""} ${tracked ? "tracked" : ""}">
        <span class="train-name">${escapeHtml(c.label)}<b>${escapeHtml(region.name)} · ${locked ? `Level ${region.reqLevel}` : `${tr.name} mode`}${tracked ? " · Tracked" : ""}</b></span>
        <span class="train-desc">${stateText}${locked ? "" : `<span class="goal-bar cbar"><i style="width:${(frac * 100).toFixed(0)}%"></i></span>`}</span>
        <span class="c-actions">${trackBtn}${claimBtn}</span>
      </div>`;
    };
    const contractBlock = (list, locked = false) => list.map((c) => contractRow(c, locked)).join("");
    const cards = JOURNEYS.map((j) => {
      const js = journeys[j.id] || { step: 0, count: 0, done: false };
      const open = !!(state.regions && state.regions[j.id]);
      const tr = trialFor(j.region);
      const step = !js.done ? j.steps[Math.min(js.step, j.steps.length - 1)] : null;
      const rw = !js.done ? journeyReward(j, js.step) : null;
      const bonus = journeyBonus(j);
      const steps = j.steps.map((s, i) => {
        const done = i < js.step;
        const active = !js.done && i === js.step;
        const tally = s.goal.type === "bounty" ? (active ? "Bounty" : "—") : `${active ? Math.min(js.count, s.goal.count) : done ? s.goal.count : 0} / ${s.goal.count}`;
        return `<div class="jstep ${done ? "done" : active ? "on" : "locked"}">
          <span class="jmark"></span>
          <span class="jlabel">${escapeHtml(s.label)}</span>
          <span class="jtally">${done ? "Clear" : tally}</span>
        </div>`;
      }).join("");
      const prog = !js.done && step && step.goal.type !== "bounty"
        ? `<div class="jprog"><i style="width:${(Math.min(1, js.count / step.goal.count) * 100).toFixed(0)}%"></i></div>`
        : "";
      const rwBits = rw ? [`+${rw.xp} XP`, `+${rw.crystals} crystals`].concat(rw.sigil ? [`Sigil: ${SIGILS[rw.sigil].name} (${SIGILS[rw.sigil].note})`] : []) : [];
      const rewardLine = js.done
        ? `Journey complete · bonus paid: <b>+${bonus.xp} XP · +${bonus.crystals} crystals</b>.`
        : open
          ? `This step: <b>${rwBits.join(" · ")}</b><br>Road bonus: +${bonus.xp} XP · +${bonus.crystals} crystals${step && step.goal.type === "bounty" ? ' · <span style="color:var(--gold-bright)">Bounty waits</span>' : ""}`
          : `Opens at level ${REGIONS[j.region].reqLevel}${levelNow >= REGIONS[j.region].reqLevel ? " — the ward is ready" : ` (you are ${levelNow})`}. Road bonus: +${bonus.xp} XP · +${bonus.crystals} crystals.`;
      const tags = j.sigils.map((id) => `<span class="sigil-tag ${sigils.includes(id) ? "on" : ""}" style="--c:${SIGILS[id].color}">${SIGILS[id].name}</span>`).join("");
      return `<article class="journey ${open ? "" : "locked"} ${js.done ? "done" : ""}">
        <div class="journey-head">
          <div>
            <div class="kicker">${REGIONS[j.region].name}${open ? ` · ${escapeHtml(tr.name)}` : " · sealed"}</div>
            <h3>${escapeHtml(j.name)}</h3>
          </div>
          <div class="journey-badge">${js.done ? "Complete" : open ? `Step ${Math.min(js.step + 1, j.steps.length)} / ${j.steps.length}` : `Level ${REGIONS[j.region].reqLevel}`}</div>
        </div>
        <p>${escapeHtml(j.blurb)}</p>
        <div class="jsteps">${steps}</div>
        ${prog}
        <div class="jreward">${rewardLine}</div>
        <div class="journey-sigils">${tags}</div>
      </article>`;
    }).join("");
    el.innerHTML = `
      <div class="journal-wrap">
        <div class="screen-head">
          <div>
            <div class="kicker">What the road is asking</div>
            <h2 class="screen-title">Journeys</h2>
            <p class="subtitle" style="margin-top:10px">${JOURNEYS.length} outer roads, three steps each. Every step prints its pay, every road leaves two sigils and a completion bonus, and every land has repeatable contracts to grind.</p>
          </div>
          <button class="close-x" data-act="close" aria-label="Close journeys">✕</button>
        </div>
        <div class="jstats">
          <div class="jstat"><span>Level</span><b>${levelNow}</b><em>${li.next ? `${Math.max(0, li.next - (li.xp || 0))} XP to next` : "Highest level"}</em></div>
          <div class="jstat"><span>Wards open</span><b>${openedCount} / 9</b><em>outer roads</em></div>
          <div class="jstat"><span>Journeys</span><b>${journeysDone} / ${JOURNEYS.length}</b><em>roads finished</em></div>
          <div class="jstat"><span>Contracts ready</span><b>${readyContracts.length}</b><em>${activeContracts.length} in progress</em></div>
          <div class="jstat"><span>Sigils</span><b>${sigils.length} / ${SIGIL_ORDER.length}</b><em>slot two in pause</em></div>
        </div>
        <div class="journal-grid">${cards}</div>
        <div class="field-label" style="margin-top:34px">Contracts · repeatable grind</div>
        <p class="subtitle" style="margin-top:8px">Two jobs in every land, from the forest to the Zenith. Kill jobs ask for 20 of a foe in most lands; gather jobs fill the pouch. Claim one and it opens again. Track one to keep it on the HUD and compass; harder trials pay more crystals and XP.</p>
        ${readyContracts.length ? `<div class="jgroup-label ready">Ready to claim · ${readyContracts.length}</div><div class="craft-list">${contractBlock(readyContracts)}</div>` : ""}
        ${activeContracts.length ? `<div class="jgroup-label">In progress · ${activeContracts.length}</div><div class="craft-list">${contractBlock(activeContracts)}</div>` : ""}
        ${lockedContracts.length ? `<div class="jgroup-label muted">Locked roads · ${lockedContracts.length}</div><div class="craft-list">${contractBlock(lockedContracts, true)}</div>` : ""}
        <div class="field-label" style="margin-top:26px">Pouch</div>
        <div class="craft-pouch" style="margin-top:10px">${pouchItems}</div>
        <div class="codex-note">Sigils: <b>${sigils.length} / ${SIGIL_ORDER.length}</b> found. Slot two of them in the pause menu. <kbd>J</kbd> opens this page anywhere. Tracked contract: <b>${trackedId ? escapeHtml((allContracts.find((c) => c.id === trackedId) || {}).label || "none") : "none"}</b>.</div>
      </div>
    `;
    this.root.appendChild(el);
    this.showScreen("journal");
  }

  /* ---------------- bag ---------------- */
  openBag(state) {
    this.savedState = state;
    this.root.querySelectorAll('.screen[data-screen="bag"]').forEach((n) => n.remove());
    const el = document.createElement("section");
    el.className = "screen dim";
    el.dataset.screen = "bag";
    const bag = state.bag || [];
    const cap = state.bagSlots || BAG.base;
    const gear = state.gear || {};
    const heal = state.healScale || 1;
    const total = gearTotals(gear);
    const mats = state.materials || {};
    const pouchItems = MATERIAL_ORDER.map((id) => {
      const m = MATERIALS[id];
      const n = mats[id] || 0;
      return `<span class="craft-mat ${n ? "on" : ""}" style="--c:${hex(m.color)}"><i></i>${escapeHtml(m.name)} <b>${n}</b></span>`;
    }).join("");
    el.innerHTML = `
      <div class="bag-wrap">
        <div class="screen-head">
          <div>
            <div class="kicker">What you carry</div>
            <h2 class="screen-title">Bag</h2>
            <p class="subtitle" style="margin-top:10px">Room for <b>${cap} kinds</b> of thing. Each kind stacks up to ${BAG.stack}. Shops buy back what you no longer need. Food and bandages mend <b>×${heal.toFixed(1)}</b> here, since this land hits hard.</p>
          </div>
          <button class="close-x" data-act="close" aria-label="Close bag">✕</button>
        </div>
        <div class="bag-top">
          <div class="bag-stat"><span>Crystals</span><b>${state.crystals ?? 0}</b></div>
          <div class="bag-stat"><span>Space</span><b>${bag.length} / ${cap}</b></div>
          <div class="bag-stat"><span>Spell power</span><b>${total.power ? `+${Math.round(total.power * 100)}%` : "—"}</b></div>
          <div class="bag-stat"><span>Critical</span><b>${total.crit ? `${(total.crit * 100).toFixed(1).replace(/\.0$/, "")}%` : "—"}</b></div>
          <div class="bag-stat"><span>Spirit</span><b>${state.spirit ?? 10}</b></div>
          <div class="bag-stat"><span>Quick heal</span><b>R</b></div>
        </div>
        <div class="field-label" style="margin-top:26px">Quick keys</div>
        <div class="quick-edit" id="quick-edit">${[0, 1, 2].map((i) => quickChip(state, i)).join("")}</div>
        <p class="subtitle quick-hint">Drag a potion, food or bandage from the bag onto <b>3</b>, <b>4</b> or <b>5</b>. Drag one slot onto another to swap them. Click ✕ to clear a slot. In play, press the key to use it.</p>
        <div class="field-label">Character wardrobe</div>
        <div class="rarity-key">${RARITIES.map((r) => `<span style="--rc:${r.css}"><i></i>${r.name}</span>`).join("")}</div>
        <p class="subtitle quick-hint wardrobe-hint">Thirteen slots. Equip a piece from the bag and your mage wears it at once. Rarity shows its strength: Common, Uncommon, Rare, Epic, Mythical and Legendary. Weapons and armour carry critical chance. Enhance gear from base to Tier I–V with crystals and pouch materials.</p>
        <div class="gear-row wardrobe-grid">${GEAR_SLOTS.map((s) => gearCard(s, gear[s.id], state)).join("")}</div>
        <div class="field-label" style="margin-top:26px">Inside the bag</div>
        <div class="item-list">
          ${bag.length ? bag.map((row) => bagRow(row, { heal, state })).join("") : `<div class="cust-note">The bag is empty. Bandages and food keep a mage standing; treasure chests and shops fill it quickly.</div>`}
        </div>
        <div class="field-label" style="margin-top:26px">Pouch</div>
        <div class="craft-pouch">${pouchItems}</div>
        <div class="bag-foot">
          <div class="cust-note">Gathering fills the pouch, not the bag. <b>Take the materials to the workbench</b> to turn them into salves, staves and plate.</div>
          <button class="btn small" data-act="craftOpen">Open the workbench</button>
          ${state.bagCost !== null && state.bagCost !== undefined
            ? `<button class="btn small ${(state.crystals ?? 0) < state.bagCost ? "ghost" : ""}" data-act="buyBagSlots">More space · ${state.bagCost} crystals</button>`
            : `<span class="cust-note">The bag cannot grow further.</span>`}
        </div>
      </div>
    `;
    this.root.appendChild(el);
    this.wireQuickDnD(el);
    this.showScreen("bag");
    this.showHUD(true);
  }

  // Drag a bag item onto quick key 3, 4 or 5. Drag a filled key onto another
  // key to swap them. Both paths end in game.assignQuick / game.swapQuick.
  wireQuickDnD(screen) {
    let held = null;
    const clearOver = () => screen.querySelectorAll(".quick-drop.over").forEach((n) => n.classList.remove("over"));
    screen.querySelectorAll("[data-drag]").forEach((row) => {
      const id = row.dataset.drag;
      if (!id) return;
      row.addEventListener("dragstart", (e) => {
        held = `item:${id}`;
        try { e.dataTransfer.setData("text/plain", held); } catch {}
        e.dataTransfer.effectAllowed = "copy";
        row.classList.add("dragging");
      });
      row.addEventListener("dragend", () => { held = null; row.classList.remove("dragging"); clearOver(); });
    });
    screen.querySelectorAll(".quick-drop").forEach((chip) => {
      const slot = chip.dataset.slot;
      if (chip.draggable) {
        chip.addEventListener("dragstart", (e) => {
          held = `slot:${slot}`;
          try { e.dataTransfer.setData("text/plain", held); } catch {}
          e.dataTransfer.effectAllowed = "move";
          chip.classList.add("dragging");
        });
        chip.addEventListener("dragend", () => { held = null; chip.classList.remove("dragging"); clearOver(); });
      }
      chip.addEventListener("dragover", (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = chip.draggable ? "move" : "copy";
        chip.classList.add("over");
      });
      chip.addEventListener("dragleave", () => chip.classList.remove("over"));
      chip.addEventListener("drop", (e) => {
        e.preventDefault();
        chip.classList.remove("over");
        let raw = "";
        try { raw = (e.dataTransfer.getData("text/plain") || "").trim(); } catch {}
        if (!raw) raw = held || "";
        if (raw.startsWith("item:")) this.emit("assignQuick", { slot, item: raw.slice(5) });
        else if (raw.startsWith("slot:") && raw.slice(5) !== slot) this.emit("swapQuick", { from: raw.slice(5), to: slot });
      });
    });
  }

  /* ---------------- workbench ---------------- */
  openCraft(state) {
    this.savedState = state;
    this.root.querySelectorAll('.screen[data-screen="craft"]').forEach((n) => n.remove());
    const el = document.createElement("section");
    el.className = "screen dim";
    el.dataset.screen = "craft";
    const mats = state.materials || {};
    const pouchItems = MATERIAL_ORDER.map((id) => {
      const m = MATERIALS[id];
      const n = mats[id] || 0;
      return `<span class="craft-mat ${n ? "on" : ""}" style="--c:${hex(m.color)}"><i></i>${escapeHtml(m.name)} <b>${n}</b></span>`;
    }).join("");
    const rows = (state.recipes || []).map((r) => {
      const cost = Object.entries(r.need || {}).map(([m, n]) => {
        const ok = (mats[m] || 0) >= n;
        return `<span class="${ok ? "have" : "lack"}">${n} ${escapeHtml(MATERIALS[m].name)}</span>`;
      }).join(" · ");
      return `<div class="craft-row">
        <span class="train-name">${escapeHtml(r.name)}</span>
        <span class="train-desc">${escapeHtml(r.desc)}<br><span class="craft-cost">${cost}</span></span>
        <button class="btn small ${r.can ? "" : "ghost"}" data-act="craft" data-id="${r.id}" ${r.can ? "" : "disabled"}>Craft</button>
      </div>`;
    }).join("");
    el.innerHTML = `
      <div class="craft-wrap">
        <div class="screen-head">
          <div>
            <div class="kicker">What the road gave you</div>
            <h2 class="screen-title">The Workbench</h2>
            <p class="subtitle" style="margin-top:10px">Gather what the lands leave lying about, then make something worth carrying. Nothing here costs crystals.</p>
          </div>
          <button class="close-x" data-act="close" aria-label="Close workbench">✕</button>
        </div>
        <div class="field-label">Pouch</div>
        <div class="craft-pouch" style="margin-top:10px">${pouchItems}</div>
        <div class="field-label" style="margin-top:26px">Recipes</div>
        <div class="craft-list">${rows}</div>
        <div class="bag-foot" style="margin-top:24px">
          <div class="cust-note">Bag space: <b>${state.bagUsed ?? 0} / ${state.bagCapacity ?? BAG.base}</b>. Gear needs a free slot; the satchel makes more.</div>
          <button class="btn small" data-act="bag">Back to the bag</button>
        </div>
      </div>
    `;
    this.root.appendChild(el);
    this.showScreen("craft");
    this.showHUD(true);
  }

  /* ---------------- shops ---------------- */
  openShop(state) {
    this.savedState = state;
    this.root.querySelectorAll('.screen[data-screen="shop"]').forEach((n) => n.remove());
    const el = document.createElement("section");
    el.className = "screen dim";
    el.dataset.screen = "shop";
    const shop = state.shop || { name: "Trader", blurb: "", stock: [], region: "forest" };
    const bag = state.bag || [];
    const cap = state.bagSlots || BAG.base;
    const gold = state.crystals ?? 0;
    const region = REGIONS[shop.region] || REGIONS.forest;
    const heal = state.healScale || 1;
    const full = bag.length >= cap;
    el.innerHTML = `
      <div class="shop-wrap">
        <div class="screen-head">
          <div>
            <div class="kicker">${escapeHtml(region.name)} · Trading post</div>
            <h2 class="screen-title">${escapeHtml(shop.name)}</h2>
            <p class="subtitle" style="margin-top:10px">${escapeHtml(shop.blurb)}</p>
          </div>
          <button class="close-x" data-act="close" aria-label="Close shop">✕</button>
        </div>
        <div class="bag-top">
          <div class="bag-stat"><span>Crystals</span><b>${gold}</b></div>
          <div class="bag-stat"><span>Bag space</span><b>${bag.length} / ${cap}</b></div>
          <div class="bag-stat"><span>Sells for</span><b>40%</b></div>
        </div>
        <div class="shop-cols">
          <div>
            <div class="field-label">For sale</div>
            <div class="item-list">
              ${shop.stock.map((id) => stockRow(ITEMS[id], gold, full, heal, bag)).join("")}
            </div>
          </div>
          <div>
            <div class="field-label">Your bag</div>
            <div class="item-list">
              ${bag.length ? bag.map((row) => bagRow(row, { sell: true, heal })).join("") : `<div class="cust-note">Nothing to sell. Treasure and spare gear all find a price here.</div>`}
            </div>
          </div>
        </div>
        <div class="shop-upgrade">
          <div>
            <div class="field-label">Bigger bag</div>
            <div class="cust-note" style="margin-top:6px">Each purchase adds ${BAG.step} more kinds of thing, up to ${BAG.max}.</div>
          </div>
          ${state.bagCost !== null && state.bagCost !== undefined
            ? `<button class="btn small ${gold < state.bagCost ? "ghost" : ""}" data-act="buyBagSlots">Add ${BAG.step} slots · ${state.bagCost} crystals</button>`
            : `<span class="cust-note">The bag is as big as it goes.</span>`}
        </div>
      </div>
    `;
    this.root.appendChild(el);
    this.showScreen("shop");
    this.showHUD(true);
  }

  /* ---------------- pause ---------------- */
  // Short feedback shown in place on a button, so it stays inside the panel.
  flashButton(btn, label, { warn = false, hold = 2600 } = {}) {
    if (typeof btn === "string") btn = this.root.querySelector(btn);
    if (!btn || btn.disabled) return false;
    const original = btn._flashLabel || btn.textContent;
    clearTimeout(btn._flashT);
    btn._flashLabel = original;
    btn.textContent = label;
    btn.classList.add("flash");
    btn.classList.toggle("warn", !!warn);
    btn._flashT = setTimeout(() => {
      if (btn.isConnected) {
        btn.textContent = original;
        btn.classList.remove("flash", "warn");
      }
      btn._flashLabel = null;
      btn._flashT = null;
    }, hold);
    return true;
  }

  // A refused Loadout action answers on the button that was pressed, rather
  // than hiding a toast behind the pause screen.
  flashPauseAction(selector, label) {
    if (this.currentScreen !== "pause") return false;
    return this.flashButton(`.pause-body ${selector}`, label, { warn: true, hold: 2400 });
  }

  markSaved(label = "Saved", warn = false) {
    return this.flashButton('.pause-foot [data-act="saveGame"]', label, { warn, hold: 3000 });
  }

  openPause(state, resetScroll = false) {
    // Keep the HUD key hints and key buttons in step with the save.
    this.applyKeys(state.keys || {});
    // A setting change rebuilds this screen. Remember the control that had
    // focus, so a keyboard user stays on it instead of jumping to Close.
    const tab = this.pauseTab || "main";
    const old = this.root.querySelector('.screen[data-screen="pause"]');
    const active = document.activeElement;
    const pending = this.pauseReturn || null;
    this.pauseReturn = null;
    let keepFocus = old && active && active !== old && old.contains(active) ? { ...active.dataset } : null;
    if (!keepFocus && pending) keepFocus = pending.focus;
    const oldScroll = pending ? pending.scrollTop : old ? old.querySelector(".pause-body")?.scrollTop || 0 : 0;
    this.root.querySelectorAll('.screen[data-screen="pause"]').forEach((n) => n.remove());
    const el = document.createElement("section");
    // Rebuilding after a click should not replay the opening fade: the panel
    // would flash transparent on every setting change.
    el.className = old ? "screen dim no-fade" : "screen dim";
    el.dataset.screen = "pause";
    const loadout = state.loadout || ["fire", "storm"];
    el.innerHTML = `
      <div class="pause-wrap">
        <div class="pause-panel">
          <div class="pause-head">
            <div>
              <div class="kicker">A moment to breathe</div>
              <h2 class="pause-title">Paused</h2>
              <p class="pause-sub">${state.area || REGION.name} · ${state.name || "Aster"}, ${state.origin || "Shrine-Born"}. Take your time. The forest is patient.</p>
            </div>
            <button class="close-x" data-act="resume" aria-label="Resume" data-autofocus>✕</button>
          </div>
          ${this.pauseTabsHtml(tab)}
          <div class="pause-body" id="pause-panel" role="tabpanel" aria-labelledby="pause-tab-${tab}">${this.pauseBodyHtml(state, tab, loadout)}</div>
          <div class="pause-foot">
            <button class="btn primary" data-act="resume">Resume</button>
            <button class="btn small" data-act="saveGame">Save journey</button>
            <button class="btn small" data-act="journeys">Journeys</button>
            <button class="btn small ghost" data-act="quitToTitle" style="margin-left:auto">Return to title</button>
          </div>
        </div>
      </div>
    `;
    this.root.appendChild(el);
    this.showScreen("pause", keepFocus);
    const bodyEl = el.querySelector(".pause-body");
    if (bodyEl && !resetScroll) bodyEl.scrollTop = oldScroll;
    // The button that reaches the top rank becomes disabled, so it cannot
    // hold focus. Move to the next spell still able to train, or the tab.
    if (keepFocus?.act === "trainSpell" && (!document.activeElement || document.activeElement === document.body)) {
      const train = [...el.querySelectorAll('[data-act="trainSpell"]')];
      const at = train.findIndex((b) => b.dataset.element === keepFocus.element);
      const next = train.slice(at + 1).find((b) => !b.disabled)
        || train.find((b) => !b.disabled)
        || el.querySelector('.pause-tab[data-pause-tab="loadout"]');
      if (next) next.focus();
    }
    this.bindPauseEvents(el, state, loadout);
  }

  pauseTabsHtml(tab) {
    return `<nav class="pause-tabs" role="tablist" aria-label="Pause menu">
            ${PAUSE_TABS.map(([id, label]) => `<button id="pause-tab-${id}" class="pause-tab ${tab === id ? "on" : ""}" role="tab" aria-selected="${tab === id}" aria-controls="pause-panel" tabindex="${tab === id ? "0" : "-1"}" data-pause-tab="${id}">${label}</button>`).join("")}
          </nav>`;
  }

  pauseBodyHtml(state, tab, loadout) {
    if (tab === "loadout") return this.pauseLoadoutHtml(state, loadout);
    if (tab === "settings") return this.pauseSettingsHtml(state, loadout);
    return this.pauseOverviewHtml(state);
  }

  pauseOverviewHtml(state) {
    const li = state.levelInfo || { level: state.level || 1, xp: state.xp || 0, next: null, toNext: 0, frac: 0 };
    const nu = state.nextUnlock || null;
    return `
      <div class="pause-card">
        <div class="field-label">The road ahead</div>
        <p class="pause-lead"><b>${escapeHtml(state.lead?.land || REGION.name)}</b> · ${escapeHtml(state.lead?.text || "Look around and see what the forest asks.")}</p>
      </div>
      ${this.pauseGoalsHtml(state)}
      <div class="pstat-row pause-glance">
        <div class="pstat"><span>Level ${state.level || 1}</span><b>${li.next ? `${Math.floor(li.xp || 0)} / ${li.next} XP` : `${Math.floor(li.xp || 0)} XP`}</b><em>${li.next ? `${Math.ceil(li.toNext || 0)} XP to level ${(state.level || 1) + 1}` : "Highest level"}</em></div>
        <div class="pstat"><span>Next road</span><b>${nu ? escapeHtml(nu.name) : "All open"}</b><em>${nu ? (nu.ready ? "Ward ready to open" : `Level ${nu.reqLevel} · ${nu.gap} to go`) : "Every ward is open"}</em></div>
      </div>
      <div class="goal-bar pbar"><i style="width:${((li.frac || 0) * 100).toFixed(0)}%"></i></div>
      <p class="cust-note pause-hint">Your progress saves on its own. Open <b>Loadout</b> to change spells and sigils, or <b>Settings</b> for difficulty, sound and comfort.</p>
    `;
  }

  pauseGoalsHtml(state) {
    const rows = [];
    const area = state.areaId || state.region || "forest";
    const journey = JOURNEYS.find((j) => j.id === area);
    if (journey) {
      const js = (state.journeys && state.journeys[journey.id]) || { step: 0, count: 0, done: false };
      const steps = journey.steps;
      const step = js.done ? null : steps[Math.min(js.step, steps.length - 1)];
      const tally = js.done
        ? "Complete"
        : step.goal.type === "bounty"
          ? `Step ${Math.min(js.step + 1, steps.length)} / ${steps.length}`
          : `${Math.min(js.count || 0, step.goal.count)} / ${step.goal.count}`;
      const text = js.done
        ? `<b>${escapeHtml(journey.name)}</b> · every step done`
        : `<b>${escapeHtml(journey.name)}</b> · ${escapeHtml(step.label)}`;
      rows.push(`<div class="pause-goal"><div class="pause-goal-head"><span class="pause-goal-tag">Journey</span><span class="pause-goal-prog">${tally}</span></div><div class="pause-goal-text">${text}</div></div>`);
    }
    const tracked = state.trackedContract
      ? (state.contracts || []).find((c) => c.id === state.trackedContract)
      : null;
    const trackedOpen = tracked && (tracked.region === "forest" || !!(state.regions && state.regions[tracked.region]));
    if (trackedOpen) {
      const count = Math.min(Number(tracked.count) || 0, tracked.goal.count);
      const prog = tracked.done ? "Ready to claim" : `${count} / ${tracked.goal.count}`;
      const land = tracked.region !== area && REGIONS[tracked.region] ? `<span class="pause-goal-where">${escapeHtml(REGIONS[tracked.region].name)}</span>` : "";
      rows.push(`<div class="pause-goal ${tracked.done ? "ready" : ""}"><div class="pause-goal-head"><span class="pause-goal-tag">Contract</span><span class="pause-goal-prog">${prog}</span></div><div class="pause-goal-text"><b>${escapeHtml(tracked.label)}</b>${land}</div></div>`);
    }
    if (!rows.length) return "";
    return `
      <div class="pause-goals">
        <div class="field-label">Active goals</div>
        ${rows.join("")}
      </div>`;
  }

  pauseLoadoutHtml(state, loadout) {
    const owned = state.elements || ["fire", "storm"];
    const rows = [0, 1].map((slot) => `
      <div class="field" style="margin-top:12px">
        <div class="field-label">Attunement ${slot === 0 ? "I" : "II"} · ${slot === 0 ? keyLabel(this.keys.cast1) : keyLabel(this.keys.cast2)}</div>
        <div class="chips" data-slot="${slot}">
          ${owned.map((id) => {
            const e = ELEMENTS[id];
            const on = loadout[slot] === id;
            return `<button class="chip ${on ? "on" : ""}" data-loadout="${id}" data-slot="${slot}" style="${on ? `border-color:${e.css};color:${e.css}` : ""}">${e.name}</button>`;
          }).join("")}
        </div>
      </div>`).join("");
    const bless = state.blessings || { hp: 0, mana: 0 };
    const fusion = fusionFor(loadout[0], loadout[1]);
    const ranks = state.ranks || {};
    const wallet = Math.max(0, Math.floor(Number(state.crystals) || 0)).toLocaleString("en-US");
    const ownedSigils = [...new Set(state.sigils || [])];
    const sigilSlots = state.sigilSlots || [null, null];
    const sigilRows = ownedSigils.length
      ? `<div class="field" style="margin-top:0">
          <div class="field-label">Sigils · two at a time</div>
          ${[0, 1].map((slot) => `
            <div class="field" style="margin-top:10px">
              <div class="field-label">Sigil ${slot === 0 ? "I" : "II"}</div>
              <div class="chips" data-sigil-slot="${slot}">
                ${ownedSigils.map((id) => {
                  const s = SIGILS[id];
                  const on = sigilSlots[slot] === id;
                  return `<button class="chip ${on ? "on" : ""}" data-sigil="${id}" data-slot="${slot}" title="${s.note}" style="${on ? `border-color:${s.color};color:${s.color}` : ""}">${s.name}</button>`;
                }).join("")}
              </div>
            </div>`).join("")}
        </div>`
      : `<div class="field" style="margin-top:0">
          <div class="field-label">Sigils · two at a time</div>
          <p class="cust-note">No sigils yet. The journeys in the outer regions leave them behind.</p>
        </div>`;
    const trainRows = owned.map((id) => {
      const e = ELEMENTS[id];
      const rank = ranks[id] || 1;
      const maxed = rank >= SPELL_RANKS.max;
      const cost = maxed ? 0 : SPELL_RANKS.cost[rank] || 0;
      const poor = state.crystals < cost;
      const gain = Math.round((SPELL_RANKS.power[rank] / SPELL_RANKS.power[rank - 1] - 1) * 100);
      return `<div class="train-row">
        <span class="train-name" style="color:${e.css}">${e.name} <b>${SPELL_RANKS.label[rank - 1] || "I"}</b></span>
        <span class="train-desc">${maxed ? "Mastered" : `Rank ${SPELL_RANKS.label[rank]} · +${gain}% power · ${cost} crystals`}</span>
        <button class="btn small ${poor ? "ghost" : ""}" data-act="trainSpell" data-element="${id}" ${maxed ? "disabled" : ""}>${maxed ? "—" : "Train"}</button>
      </div>`;
    }).join("");
    return `
      ${this.buildStatsHtml(state)}
      <div class="pause-grid">
        <div class="pause-col">
          <div class="field" style="margin-top:0">
            <div class="field-label">Attunements</div>
            ${rows}
            <p class="pause-fusion">Fusion ready: <b>${fusion ? fusion.name : "none"}</b>${fusion ? ` · ${fusion.cost} mana` : ""}</p>
          </div>
          <div class="field" style="margin-top:20px">
            <div class="field-label">Attunement training<b class="pause-wallet">${wallet} crystals</b></div>
            <div class="train-list">${trainRows}</div>
            <p class="cust-note" style="margin-top:10px">Armour in the Emberfall and the Caverns shrugs off untrained spells.</p>
          </div>
        </div>
        <div class="pause-col">
          ${sigilRows}
          <div class="field" style="margin-top:20px">
            <div class="field-label">Shrine blessings<b class="pause-wallet">${wallet} crystals</b></div>
            <p class="cust-note" style="margin-top:8px">${state.atShrine ? "The shrine is listening. Each offering is a small, permanent gift." : "Stand beside a shrine in the glade to make an offering."}</p>
            <div class="pause-actions" style="margin-top:10px">
              <button class="btn small ${state.atShrine ? "" : "ghost"}" data-act="bless" data-kind="hp" ${(bless.hp || 0) >= 5 ? "disabled" : ""}>${(bless.hp || 0) >= 5 ? "Health at its fullest" : `+8 health · ${blessingCost(bless.hp || 0)} crystals`}</button>
              <button class="btn small ${state.atShrine ? "" : "ghost"}" data-act="bless" data-kind="mana" ${(bless.mana || 0) >= 5 ? "disabled" : ""}>${(bless.mana || 0) >= 5 ? "Mana at its fullest" : `+8 mana · ${blessingCost(bless.mana || 0)} crystals`}</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // The numbers gear, sigils, blessings and level add up to, using the same
  // rules as the game so the pause screen never promises more than a hit deals.
  buildStatsHtml(state) {
    const totals = gearTotals(state.gear || {});
    const slots = Array.isArray(state.sigilSlots) ? state.sigilSlots : [];
    const has = (id) => slots.includes(id);
    const level = state.level || 1;
    const powerParts = [];
    if (level > 1) powerParts.push(`Level +${(level - 1) * 10}%`);
    if (totals.power > 0) powerParts.push(`Gear +${Math.round(totals.power * 100)}%`);
    if (has("keen")) powerParts.push("Keen +12%");
    const powerMult = (1 + (level - 1) * 0.1) * (1 + totals.power) * (has("keen") ? 1.12 : 1);
    const baseHp = Math.round(Number(state.maxHp) || 100);
    const baseMana = Math.round(Number(state.maxMana) || 100);
    const hp = baseHp + Math.round(totals.maxHp);
    const mana = baseMana + Math.round(totals.maxMana);
    const crit = Math.min(0.5, totals.crit || 0);
    const gearResist = Math.min(0.65, totals.resist || 0);
    const taken = 1 - (1 - gearResist) * (has("warded") ? 0.88 : 1);
    const takenParts = [];
    if (gearResist > 0) takenParts.push(`Gear −${Math.round(gearResist * 100)}%`);
    if (has("warded")) takenParts.push("Warded −12%");
    const spirit = Math.max(0, 10 + (level - 1) + (totals.spirit || 0) + (has("tide") ? 8 : 0));
    const regen = 1.9 + spirit * 0.1;
    const spiritParts = [];
    if (totals.spirit > 0) spiritParts.push(`Gear +${Math.round(totals.spirit)}`);
    if (has("tide")) spiritParts.push("Tide +8");
    const rows = [
      ["Spell power", `×${powerMult.toFixed(2)}`, powerParts.length ? powerParts.join(" · ") : "No bonuses yet"],
      ["Health", `${hp}`, totals.maxHp > 0 ? `Base ${baseHp} · Gear +${Math.round(totals.maxHp)}` : `Base ${baseHp} · no gear`],
      ["Mana", `${mana}`, totals.maxMana > 0 ? `Base ${baseMana} · Gear +${Math.round(totals.maxMana)}` : `Base ${baseMana} · no gear`],
      ["Critical chance", `${(crit * 100).toFixed(1).replace(/\.0$/, "")}%`, crit > 0 ? "From gear · crits deal ×1.5" : "No gear crit yet"],
      ["Damage taken", taken > 0 ? `−${Math.round(taken * 100)}%` : "0%", takenParts.length ? takenParts.join(" · ") : "No protection yet"],
      ["Mana recovery", `${regen.toFixed(1)} /s`, spiritParts.length ? `Spirit ${spirit} · ${spiritParts.join(" · ")}` : `Spirit ${spirit} · no Spirit gear`],
    ];
    return `
      <div class="build-stats">
        <div class="field-label">Build summary</div>
        <div class="build-grid">
          ${rows.map(([label, value, note]) => `<div class="build-stat"><span>${label}</span><b>${value}</b><em>${note}</em></div>`).join("")}
        </div>
      </div>`;
  }

  pauseSettingsHtml(state, loadout) {
    const trialRegion = state.areaId || state.region || "forest";
    const trialOpen = !!(trialRegion && state.regions && state.regions[trialRegion]);
    const trialNow = (state.trials && state.trials[trialRegion]) || 1;
    const diffNow = DIFFICULTY.find((d) => d.id === (state.difficulty || "balanced")) || DIFFICULTY[1];
    const trialDef = TRIALS.find((t) => t.id === trialNow) || TRIALS[0];
    const trialBlock = trialOpen ? `
      <div class="field" style="margin-top:20px">
        <div class="field-label">Land trial · ${escapeHtml(state.area || REGIONS[trialRegion].name)}</div>
        <div class="chips" style="margin-top:8px">
          ${TRIALS.map((t) => `<button class="chip ${t.id === trialNow ? "on" : ""}" data-act="trial" data-region="${trialRegion}" data-level="${t.id}" title="${escapeHtml(t.note)}">${t.name}</button>`).join("")}
        </div>
        <p class="cust-note" style="margin-top:8px">${escapeHtml(trialDef.note)} The story stays the same.</p>
      </div>` : "";
    const keymap = keyMap(state.keys || {});
    const k = (id) => keyLabel(keymap[id]);
    const moveKeys = ["forward", "left", "back", "right"].map((id) => keymap[id]);
    const wasd = moveKeys.every((code) => code.startsWith("Key"))
      ? moveKeys.map((code) => code.slice(3)).join("")
      : moveKeys.map((code) => keyLabel(code)).join(" ");
    const controls = `
      <div class="control"><kbd>${wasd}</kbd> Walk</div>
      <div class="control"><kbd>${k("sprint")}</kbd> Sprint</div>
      <div class="control"><kbd>${k("toggleSprint")}</kbd> Keep sprint on / off</div>
      <div class="control"><kbd>${k("dodge")}</kbd> Dodge</div>
      <div class="control"><kbd>${k("recentre")}</kbd> Recentre the view</div>
      <div class="control"><kbd>LMB</kbd> Look around</div>
      <div class="control"><kbd>RMB</kbd> Turn the mage</div>
      <div class="control"><kbd>LMB</kbd> + <kbd>RMB</kbd> Walk where you look</div>
      <div class="control"><kbd>${k("cast1")}</kbd> Cast ${ELEMENTS[loadout[0]].name}</div>
      <div class="control"><kbd>${k("cast2")}</kbd> Cast ${ELEMENTS[loadout[1]].name}</div>
      <div class="control"><kbd>${k("quick1")}</kbd><kbd>${k("quick2")}</kbd><kbd>${k("quick3")}</kbd> Quick potions</div>
      <div class="control"><kbd>${k("fusion")}</kbd> Fusion</div>
      <div class="control"><kbd>Click foe</kbd> Lock target (LMB / RMB)</div>
      <div class="control"><kbd>${k("lock")}</kbd> Lock on / next target</div>
      <div class="control"><kbd>MMB</kbd> Lock / release target</div>
      <div class="control"><kbd>${k("interact")}</kbd> Interact / cleanse</div>
      <div class="control"><kbd>${k("bag")}</kbd> Bag &nbsp; <kbd>${k("heal")}</kbd> Quick heal</div>
      <div class="control"><kbd>${k("codex")}</kbd> Codex &nbsp; <kbd>${k("map")}</kbd> Map &nbsp; <kbd>${k("journal")}</kbd> Journeys</div>
      <div class="control"><kbd>Esc</kbd> or <kbd>${k("pause")}</kbd> Pause / resume</div>
    `;
    const rebindRows = KEY_ACTIONS.map((a) => `
      <div class="rebind-row">
        <span>${a.label}</span>
        <button class="key-btn" data-act="rebind" data-action="${a.id}" aria-label="Change key for ${a.label}">${escapeHtml(k(a.id))}</button>
      </div>`).join("");
    return `
      <div class="pause-grid">
        <div class="pause-col">
          <div class="field" style="margin-top:0">
            <div class="field-label">Difficulty</div>
            <div class="chips" id="pause-diff">
              ${DIFFICULTY.map((d) => `<button class="chip ${d.id === (state.difficulty || "balanced") ? "on" : ""}" data-act="difficulty" data-id="${d.id}" title="${escapeHtml(d.note)}">${d.name}</button>`).join("")}
            </div>
            <p class="cust-note" style="margin-top:8px;max-width:none">${escapeHtml(diffNow.note)}</p>
          </div>
          ${trialBlock}
          <div class="field" style="margin-top:20px">
            <div class="field-label">Comfort</div>
            <div class="chips" style="margin-top:8px">
              ${[[0.6, "Slow look"], [1, "Normal look"], [1.6, "Quick look"]].map(([v, label]) => `<button class="chip ${Math.abs((state.comfort?.look ?? 1) - v) < 0.01 ? "on" : ""}" data-act="comfort" data-key="look" data-value="${v}">${label}</button>`).join("")}
            </div>
            <div class="chips" style="margin-top:8px">
              <button class="chip ${state.comfort?.shake !== false ? "on" : ""}" data-act="comfort" data-key="shake" data-value="1">Screen shake on</button>
              <button class="chip ${state.comfort?.shake === false ? "on" : ""}" data-act="comfort" data-key="shake" data-value="0">Screen shake off</button>
              <button class="chip ${state.comfort?.soft ? "on" : ""}" data-act="comfort" data-key="soft" data-value="1">Soft graphics</button>
              <button class="chip ${!state.comfort?.soft ? "on" : ""}" data-act="comfort" data-key="soft" data-value="0">Full glow</button>
            </div>
          </div>
        </div>
        <div class="pause-col">
          <div class="field" style="margin-top:0">
            <div class="field-label">Sound</div>
            <div class="chips" style="margin-top:8px">
              <button class="chip ${!state.muted ? "on" : ""}" data-act="toggleMute" data-mute="on">Sound on</button>
              <button class="chip ${state.muted ? "on" : ""}" data-act="toggleMute" data-mute="off">Sound off</button>
            </div>
            <div class="volume-row">
              <label for="vol-music">Music</label>
              <input id="vol-music" type="range" min="0" max="100" step="5" value="${Math.round((state.music ?? 0.55) * 100)}" data-audio="music" aria-label="Music volume" />
              <span class="volume-val">${Math.round((state.music ?? 0.55) * 100)}%</span>
            </div>
            <div class="volume-row">
              <label for="vol-sfx">Effects</label>
              <input id="vol-sfx" type="range" min="0" max="100" step="5" value="${Math.round((state.sfx ?? 1) * 100)}" data-audio="sfx" aria-label="Effects volume" />
              <span class="volume-val">${Math.round((state.sfx ?? 1) * 100)}%</span>
            </div>
          </div>
          <details class="pause-details">
            <summary>Controls</summary>
            <div class="controls">${controls}</div>
            <div class="rebind-wrap">
              <div class="rebind-head">
                <div class="field-label" style="margin:0">Change keys</div>
                <button class="btn small ghost" data-act="resetKeys">Reset keys</button>
              </div>
              <p class="cust-note" style="max-width:none;margin-top:6px">Click a key, then press the new key. Esc cancels. If the new key is already in use, the two keys swap.</p>
              <div class="rebind-grid">${rebindRows}</div>
            </div>
          </details>
        </div>
      </div>
    `;
  }

  bindPauseEvents(el, state, loadout) {
    el.addEventListener("click", (e) => {
      const tabBtn = e.target.closest("[data-pause-tab]");
      if (tabBtn) {
        this.showPauseTab(tabBtn.dataset.pauseTab, state);
        return;
      }
      const sigil = e.target.closest("[data-sigil]");
      if (sigil) {
        this.emit("sigilChange", { slot: sigil.dataset.slot, sigil: sigil.dataset.sigil });
        return;
      }
      const b = e.target.closest("[data-loadout]");
      if (!b) return;
      const slot = Number(b.dataset.slot);
      const id = b.dataset.loadout;
      const next = [...loadout];
      if (next[1 - slot] === id) next[1 - slot] = next[slot];
      next[slot] = id;
      this.emit("loadoutChange", next);
      this.openPause({ ...state, loadout: next });
    });
    el.addEventListener("keydown", (e) => {
      const tabBtn = e.target.closest?.("[data-pause-tab]");
      if (!tabBtn) return;
      const ids = PAUSE_TABS.map(([id]) => id);
      const at = ids.indexOf(tabBtn.dataset.pauseTab);
      let nextAt = null;
      if (e.key === "ArrowRight") nextAt = (at + 1) % ids.length;
      else if (e.key === "ArrowLeft") nextAt = (at + ids.length - 1) % ids.length;
      else if (e.key === "Home") nextAt = 0;
      else if (e.key === "End") nextAt = ids.length - 1;
      if (nextAt === null) return;
      e.preventDefault();
      if (ids[nextAt] === this.pauseTab) return;
      this.showPauseTab(ids[nextAt], state);
    });
  }

  showPauseTab(tab, state) {
    this.pauseTab = tab;
    this.openPause(state, true);
    const next = this.root.querySelector(`.pause-tab[data-pause-tab="${this.pauseTab}"]`);
    if (next) next.focus({ preventScroll: true });
  }

  /* ---------------- dialogue ---------------- */
  showDialogue({ speaker, role, lines, id }) {
    this.stopDialogue();
    this.root.querySelectorAll('.screen[data-screen="dialogue"]').forEach((n) => n.remove());
    const el = document.createElement("section");
    el.className = "screen";
    el.dataset.screen = "dialogue";
    el.innerHTML = `
      <div class="dialogue" data-act="dialogueNext">
        <div class="speaker">${escapeHtml(speaker)}<small>${escapeHtml(role || "")}</small></div>
        <div class="line" id="dialogue-line"></div>
        <div class="advance"><span class="line-rule"></span><span id="dialogue-hint">Click or press Space</span></div>
      </div>
    `;
    this.root.appendChild(el);
    this.showScreen("dialogue");
    this.showHUD(false);
    this.letterbox(true);
    this.dialogue = { el, lines, index: 0, id, typing: false, timer: null, full: "", lastAdvance: 0 };
    el.addEventListener("click", () => this.advanceDialogue());
    this.renderDialogueLine();
  }

  renderDialogueLine() {
    const d = this.dialogue;
    if (!d) return;
    const line = d.lines[d.index];
    if (!line) return;
    const text = typeof line === "string" ? line : line.text;
    const speakerEl = d.el.querySelector(".speaker");
    const roleEl = d.el.querySelector(".speaker small");
    if (typeof line !== "string") {
      speakerEl.childNodes[0].nodeValue = line.speaker;
      roleEl.textContent = line.role || "";
    } else {
      speakerEl.childNodes[0].nodeValue = d.speaker || "";
      roleEl.textContent = d.role || "";
    }
    d.full = text;
    d.typing = true;
    let i = 0;
    const out = d.el.querySelector("#dialogue-line");
    out.textContent = "";
    const hint = d.el.querySelector("#dialogue-hint");
    hint.textContent = "Click to hurry";
    clearInterval(d.timer);
    d.timer = setInterval(() => {
      i += 2;
      out.textContent = d.full.slice(0, i) + (i < d.full.length ? "▍" : "");
      if (i >= d.full.length) {
        clearInterval(d.timer);
        d.typing = false;
        out.textContent = d.full;
        hint.textContent = d.index < d.lines.length - 1 ? "Click or press Space" : "Click to continue";
      }
    }, 16);
  }

  advanceDialogue() {
    const d = this.dialogue;
    if (!d) return;
    // One press, one sentence. A held key or a double event must not skip a
    // line, so a second press inside a fifth of a second is ignored.
    const now = performance.now();
    if (now - d.lastAdvance < 220) return;
    d.lastAdvance = now;
    if (d.typing) {
      clearInterval(d.timer);
      d.typing = false;
      d.el.querySelector("#dialogue-line").textContent = d.full;
      d.el.querySelector("#dialogue-hint").textContent = d.index < d.lines.length - 1 ? "Click or press Space" : "Click to continue";
      return;
    }
    if (d.index < d.lines.length - 1) {
      d.index++;
      this.renderDialogueLine();
    } else {
      const id = d.id;
      this.stopDialogue();
      this.closeScreens();
      this.emit("dialogueDone", { id });
    }
  }

  stopDialogue() {
    if (this.dialogue && this.dialogue.timer) clearInterval(this.dialogue.timer);
    this.dialogue = null;
  }

  get dialogueOpen() { return !!this.dialogue; }

  /* ---------------- cinematics ---------------- */
  showRestore() {
    this.root.querySelectorAll('.screen[data-screen="restore"]').forEach((n) => n.remove());
    const el = document.createElement("section");
    el.className = "screen";
    el.dataset.screen = "restore";
    el.innerHTML = `
      <div class="cinematic-wrap" style="background:radial-gradient(ellipse at 50% 20%, rgba(120,200,130,0.10), transparent 62%)">
        <div class="cinematic-kicker">Guardian restored</div>
        <h2 class="cinematic-title">Terragorn</h2>
        <div class="cinematic-role">The Root of the World · Guardian of Earth</div>
        <p class="quote">“${STORY.guardian[2]}”</p>
        <p class="quote-2">${STORY.guardian[3]}</p>
        <div class="reward-list">
          <div class="reward">
            <div class="rglyph">${ICONS.earth}</div>
            <div class="rkicker">Attunement</div>
            <div class="rname">Earth</div>
            <div class="rdesc">The Deep Root answers to you. Stone Fist rises where you will it.</div>
          </div>
          <div class="reward">
            <div class="rglyph">${ICONS.heart}</div>
            <div class="rkicker">Guardian gift</div>
            <div class="rname">Heart of the Forest</div>
            <div class="rdesc">A seed of Terragorn's own heart. It is warm, and it is listening.</div>
          </div>
          <div class="reward">
            <div class="rglyph">${ICONS.spark}</div>
            <div class="rkicker">Mage's growth</div>
            <div class="rname">+25 Max Mana</div>
            <div class="rdesc">The Arcana makes room for itself. Your fusions hit a little harder now.</div>
          </div>
        </div>
        <div class="divider"></div>
        <div class="cinematic-actions">
          <button class="btn primary" data-act="restoreContinue">Continue</button>
        </div>
      </div>
    `;
    this.root.appendChild(el);
    this.showScreen("restore");
    this.showHUD(false);
    this.letterbox(true);
  }

  showEpilogue(state) {
    this.root.querySelectorAll('.screen[data-screen="epilogue"]').forEach((n) => n.remove());
    const el = document.createElement("section");
    el.className = "screen dim";
    el.dataset.screen = "epilogue";
    const secrets = [state.brambles, state.vaultOpen].filter(Boolean).length;
    el.innerHTML = `
      <div class="cinematic-wrap">
        <div class="cinematic-kicker">Epilogue</div>
        <h2 class="cinematic-title">The World<br>Breathes Again</h2>
        <div class="cinematic-role">${REGION.name}</div>
        <p class="quote">“The roots are loud today,” Maren says, and smiles. “They are arguing about the sun. I think they missed him.”</p>
        <p class="quote-2">Terragorn stands in the sanctum with moss growing warm on his shoulders, and the whole forest leans toward him again. In the north, beyond the gate, something blue is glowing between the stones — the Crystal Caverns, waiting.</p>
        <div class="reward-list">
          <div class="reward"><div class="rkicker">Blooms cleansed</div><div class="rname">${(state.blooms || []).filter(Boolean).length} / 3</div></div>
          <div class="reward"><div class="rkicker">Secrets found</div><div class="rname">${secrets} / 2</div></div>
          <div class="reward"><div class="rkicker">Starlight gathered</div><div class="rname">${state.crystals || 0}</div></div>
        </div>
        <div class="divider"></div>
        <div class="cinematic-actions">
          <button class="btn primary" data-act="keepExploring">Keep Exploring</button>
          <button class="btn" data-act="quitToTitle">Return to Title</button>
        </div>
        <div class="saved-note">Next: ${REGION.next} · a region still sleeping</div>
      </div>
    `;
    this.root.appendChild(el);
    this.showScreen("epilogue");
    this.showHUD(false);
    this.letterbox(true);
  }

  showDeath() {
    this.root.querySelectorAll('.screen[data-screen="death"]').forEach((n) => n.remove());
    const el = document.createElement("section");
    el.className = "screen dim";
    el.dataset.screen = "death";
    el.innerHTML = `
      <div class="death-wrap">
        <div class="cinematic-kicker">The forest is gentle</div>
        <h2>The roots catch you</h2>
        <p>You wake at the shrine with moss in your hair and Maren's hand on your shoulder. Nothing is lost — only a little time.</p>
        <div class="cinematic-actions" style="margin-top:26px">
          <button class="btn primary" data-act="revive">Return to the Glade</button>
        </div>
      </div>
    `;
    this.root.appendChild(el);
    this.showScreen("death");
    this.showHUD(false);
    this.letterbox(true);
  }
}

/* helpers */
const ELEMENT_ORDER_LOCAL = ["fire", "storm", "water", "earth", "light", "shadow"];

function entry(id, name, meta, desc, fx, accent, locked = false) {
  return `<article class="entry ${locked ? "locked" : ""}" style="--accent:${accent || "#e6c98f"}">
    <div class="glyph">${ICONS[id] || ICONS.spark}</div>
    <div>
      <h4>${escapeHtml(name)} ${locked ? `<span style="opacity:.5;font-family:var(--sans);font-size:9px;letter-spacing:.2em;vertical-align:middle"> · ${ICONS.lock ? "" : ""}SEALED</span>` : ""}</h4>
      <div class="meta">${escapeHtml(meta)}</div>
      <p>${escapeHtml(desc)}</p>
      ${fx ? `<div class="fx">${escapeHtml(fx)}</div>` : ""}
    </div>
  </article>`;
}

function marker(label, pos, kind, extra = "", cls = "") {
  return `<div class="map-marker ${cls}" style="left:${pos.left};top:${pos.top}">
    <div class="pin ${kind || ""}"></div>${extra}<span>${escapeHtml(label)}</span>
  </div>`;
}

function travelRow(reg, open, meta, target = false, meLevel = 1, tag = "") {
  const ward = reg.id === "forest" ? "Shrine" : "Ward";
  const shop = SHOPS.find((s) => s.region === reg.id);
  if (!open) {
    const ready = meLevel >= reg.reqLevel;
    return `<div class="map-item map-travel"><span class="dotmark"></span><span class="mitem">${escapeHtml(reg.name)}</span><span class="mstate">Locked · Level ${reg.reqLevel}${ready ? " · ward ready" : ` (you are ${meLevel})`}</span></div>`;
  }
  const jump = (spot, label) => `<button class="mjump-btn" data-act="travel" data-region="${reg.id}" data-spot="${spot}" aria-label="Travel to ${escapeHtml(reg.name)} ${label.toLowerCase()}">${label}</button>`;
  return `<div class="map-item map-travel${target ? " target" : ""}"><span class="dotmark on"></span><span class="mitem">${escapeHtml(reg.name)}${meta ? `<em class="map-trial">${escapeHtml(meta)}</em>` : ""}${target ? `<em class="map-quest-tag">Quest</em>` : ""}${tag ? `<em class="map-quest-tag">${escapeHtml(tag)}</em>` : ""}</span><span class="mjump">${jump("ward", ward)}${shop ? jump("trader", "Shop") : ""}</span></div>`;
}

function mapRow(label, done, state) {
  return `<div class="map-item"><span class="dotmark ${done ? "on" : ""}"></span><span class="mitem">${label}</span><span class="mstate">${state}</span></div>`;
}

function gearTotals(gear) {
  const t = { power: 0, maxHp: 0, maxMana: 0, resist: 0, crit: 0, spirit: 0 };
  for (const s of GEAR_SLOTS) {
    const it = ITEMS[gear && gear[s.id]];
    if (!it || !it.mods) continue;
    for (const k in t) if (it.mods[k]) t[k] += it.mods[k];
  }
  t.resist = Math.min(0.65, t.resist);
  t.crit = Math.min(0.5, t.crit);
  return t;
}

function enhanceInfo(it, state) {
  const cost = enhanceCost(it);
  if (!cost) return null;
  const nextLabel = TIER_LABELS[(it.tier || 0) + 1];
  const mats = Object.entries(cost.mats).map(([m, n]) => `${n} ${MATERIALS[m].name}`).join(" · ");
  const can = !!state && (state.crystals ?? 0) >= cost.crystals && Object.entries(cost.mats).every(([m, n]) => (state.materials?.[m] || 0) >= n);
  return { cost, nextLabel, mats, can, title: `Enhance to Tier ${nextLabel}: ${cost.crystals} crystals · ${mats}` };
}

function gearCard(slot, id, state) {
  const it = ITEMS[id];
  const r = it ? rarityOf(it) : null;
  const enh = it && !it.bagSlots ? enhanceInfo(it, state) : null;
  return `<div class="gear-card ${it ? "on" : ""}"${r ? ` style="--rc:${r.css}"` : ""}>
    <div class="item-glyph">${ICONS[slot.glyph] || ICONS.spark}</div>
    <div class="gear-body">
      <div class="item-meta">${slot.name}${r ? ` · <span class="rarity-tag">${r.name}</span>` : ""}${it && it.tier ? ` · Tier ${TIER_LABELS[it.tier]}` : ""}</div>
      <h4>${it ? escapeHtml(it.name) : "Empty"}</h4>
      <p>${it ? `${escapeHtml(itemSummary(it))} ${escapeHtml(it.desc)}` : escapeHtml(slot.note)}</p>
      ${enh ? `<div class="enhance-cost">Next: Tier ${enh.nextLabel} · ${enh.cost.crystals} crystals · ${enh.mats}</div>` : ""}
      ${it ? `<div class="gear-actions"><button class="btn tiny ghost" data-act="unequipItem" data-slot="${slot.id}">Remove</button>${enh ? `<button class="btn tiny ${enh.can ? "" : "ghost"}" data-act="enhanceItem" data-item="${it.id}" ${enh.can ? "" : "disabled"} title="${escapeHtml(enh.title)}">Enhance · ${enh.cost.crystals} crystals</button>` : `<span class="tier-max">Tier V · Max</span>`}</div>` : ""}
    </div>
  </div>`;
}

// A quick key in the bag screen. Shows what it holds, and takes drops.
function quickChip(state, i) {
  const id = (state.quick || [])[i];
  const it = ITEMS[id];
  const used = it && it.use;
  return `<div class="quick-drop ${used ? "on" : "empty"}" data-slot="${i + 3}"${used ? ` draggable="true"` : ""}>
    <span class="qk">${i + 3}</span>
    <span class="qg">${used ? ICONS[it.glyph] || ICONS.spark : ""}</span>
    <span class="qname">${used ? escapeHtml(it.name) : "Empty"}</span>
    ${used ? `<button class="qclear" data-act="assignQuick" data-slot="${i + 3}" data-item="" title="Clear key ${i + 3}" aria-label="Clear key ${i + 3}">✕</button>` : ""}
  </div>`;
}

function bagRow(row, opts = {}) {
  const it = ITEMS[row.id];
  if (!it) return "";
  const enh = it.slot && !it.bagSlots && opts.state ? enhanceInfo(it, opts.state) : null;
  const actions = [];
  if (opts.sell) actions.push(`<button class="btn tiny" data-act="sellItem" data-item="${it.id}">Sell · ${it.sale}</button>`);
  if (it.use) actions.push(`<button class="btn tiny" data-act="useItem" data-item="${it.id}">Use</button>`);
  if (it.slot) actions.push(`<button class="btn tiny" data-act="equipItem" data-item="${it.id}">Equip</button>`);
  if (enh) actions.push(`<button class="btn tiny ${enh.can ? "" : "ghost"}" data-act="enhanceItem" data-item="${it.id}" ${enh.can ? "" : "disabled"} title="${escapeHtml(enh.title)}">Enhance · ${enh.cost.crystals} crystals</button>`);
  if (!opts.sell) actions.push(`<button class="btn tiny ghost" data-act="dropItem" data-item="${it.id}">Drop</button>`);
  const r = it.slot ? rarityOf(it) : null;
  const tierTxt = it.tier ? ` · Tier ${TIER_LABELS[it.tier]}` : "";
  const kind = it.slot ? `${r.name} · ${it.bagSlots ? "Bag upgrade" : gearSlotName(it.slot)}${tierTxt}` : it.use ? "food & drink · drag to a quick key" : "food & drink";
  const drag = it.use ? ` draggable="true" data-drag="${it.id}"` : "";
  const tint = r ? ` style="--rc:${r.css}"` : "";
  return `<article class="item-row ${it.slot ? "gear" : ""}"${drag}${tint}>
    <div class="item-glyph">${ICONS[it.glyph] || ICONS.spark}</div>
    <div class="item-body">
      <h4>${escapeHtml(it.name)}${row.n > 1 ? `<span class="item-count">× ${row.n}</span>` : ""}</h4>
      <div class="item-meta">${kind}</div>
      ${enh ? `<div class="enhance-cost">Next: Tier ${enh.nextLabel} · ${enh.cost.crystals} crystals · ${enh.mats}</div>` : ""}
      <p>${escapeHtml(itemSummary(it, opts.heal || 1))}. ${escapeHtml(it.desc)}</p>
    </div>
    <div class="item-actions">${actions.join("")}</div>
  </article>`;
}

function stockRow(it, gold, bagFull, heal = 1, bag = []) {
  if (!it) return "";
  const poor = gold < it.price;
  // What the bag already holds, and how many crystals are missing for a buy.
  const owned = bag.find((b) => b.id === it.id)?.n || 0;
  const note = poor ? ` · short ${it.price - gold}` : owned ? ` · in bag ×${owned}` : "";
  const r = it.slot ? rarityOf(it) : null;
  const tierTxt = it.tier ? ` · Tier ${TIER_LABELS[it.tier]}` : "";
  const kind = it.slot ? `${r.name} · ${it.bagSlots ? "Bag upgrade" : gearSlotName(it.slot)}${tierTxt}` : "food & drink";
  const tint = r ? ` style="--rc:${r.css}"` : "";
  return `<article class="item-row shop-row${it.slot ? " gear" : ""}"${tint}>
    <div class="item-glyph">${ICONS[it.glyph] || ICONS.spark}</div>
    <div class="item-body">
      <h4>${escapeHtml(it.name)}</h4>
      <div class="item-meta">${kind} · ${it.price} crystals${note}</div>
      <p>${escapeHtml(itemSummary(it, heal))}. ${escapeHtml(it.desc)}</p>
    </div>
    <div class="item-actions">
      <button class="btn tiny ${poor || bagFull ? "ghost" : ""}" data-act="buyItem" data-item="${it.id}" title="${poor ? "Not enough crystals" : bagFull ? "Your bag is full" : "Buy"}">Buy</button>
    </div>
  </article>`;
}

function hex(n) { return `#${n.toString(16).padStart(6, "0")}`; }
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
