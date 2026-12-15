// Guardians of Arcana — procedural textures. The project ships no image assets,
// so every floor and water surface is drawn into a canvas once and reused.
import * as THREE from "three";

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext("2d") };
}

function finish(c, repeatX, repeatY) {
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  return tex;
}

function noise(ctx, w, h, count, alpha, size, colors) {
  for (let i = 0; i < count; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const r = size * (0.4 + Math.random());
    ctx.fillStyle = colors[Math.floor(Math.random() * colors.length)];
    ctx.globalAlpha = alpha * (0.4 + Math.random() * 0.6);
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.6 + Math.random() * 0.7), Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/* ---------------- ground / forest floor ---------------- */
let ground = null;
export function groundTexture() {
  if (ground) return ground;
  const { c, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = "#b4b4a6";
  ctx.fillRect(0, 0, 256, 256);
  // neutral patches: the terrain vertex colours do the tinting
  for (let i = 0; i < 26; i++) {
    const x = Math.random() * 256, y = Math.random() * 256;
    const r = 18 + Math.random() * 46;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const dark = Math.random() > 0.5;
    g.addColorStop(0, dark ? "rgba(96,98,86,0.42)" : "rgba(226,228,210,0.4)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  noise(ctx, 256, 256, 900, 0.35, 1.4, ["#8d8f7d", "#d2d4c0", "#a8aa96", "#77796a"]);
  // dry leaf litter
  noise(ctx, 256, 256, 220, 0.5, 2.2, ["#a89272", "#c0aa84", "#8a7558"]);
  // little stones and twigs
  for (let i = 0; i < 60; i++) {
    ctx.strokeStyle = "rgba(60,52,38,0.5)";
    ctx.lineWidth = 1;
    const x = Math.random() * 256, y = Math.random() * 256;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 12, y + (Math.random() - 0.5) * 12);
    ctx.stroke();
  }
  // short bent grass strands, so the floor reads as living ground up close
  for (let i = 0; i < 380; i++) {
    const x = Math.random() * 256, y = Math.random() * 256;
    const a = Math.random() * Math.PI * 2;
    const len = 4 + Math.random() * 9;
    const bend = (Math.random() - 0.5) * 5;
    ctx.strokeStyle = Math.random() > 0.5 ? "rgba(112,128,86,0.4)" : "rgba(72,88,58,0.34)";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a) * len * 0.6 + bend, y + Math.sin(a) * len * 0.6, x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }
  // small pebbles: dark seat, pale top, a speck of highlight
  for (let i = 0; i < 46; i++) {
    const x = Math.random() * 256, y = Math.random() * 256;
    const r = 1.3 + Math.random() * 2.6;
    ctx.fillStyle = "rgba(58,54,44,0.42)";
    ctx.beginPath(); ctx.ellipse(x + 0.7, y + 0.9, r, r * 0.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(186,182,166,0.5)";
    ctx.beginPath(); ctx.ellipse(x, y, r * 0.92, r * 0.75, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(240,238,224,0.5)";
    ctx.beginPath(); ctx.ellipse(x - r * 0.25, y - r * 0.28, r * 0.34, r * 0.24, 0, 0, Math.PI * 2); ctx.fill();
  }
  ground = finish(c, 46, 46);
  return ground;
}

/* ---------------- ground relief ---------------- */
let groundBump = null;
export function groundBumpTexture() {
  if (groundBump) return groundBump;
  const { c, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, 256, 256);
  // broad soft mounds, then grit. Grey is the surface, white is raised.
  for (let i = 0; i < 90; i++) {
    const x = Math.random() * 256, y = Math.random() * 256;
    const r = 10 + Math.random() * 40;
    const up = Math.random() > 0.45;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, up ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.16)");
    g.addColorStop(1, "rgba(128,128,128,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 2600; i++) {
    const x = Math.random() * 256, y = Math.random() * 256;
    const r = 0.6 + Math.random() * 1.5;
    const v = Math.random() > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${v},${v},${v},${0.06 + Math.random() * 0.12})`;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  groundBump = new THREE.CanvasTexture(c);
  groundBump.wrapS = groundBump.wrapT = THREE.RepeatWrapping;
  groundBump.repeat.set(46, 46);
  groundBump.anisotropy = 4;
  return groundBump;
}

/* ---------------- soft clouds for the sky ---------------- */
let clouds = null;
export function cloudTexture() {
  if (clouds) return clouds;
  const { c, ctx } = makeCanvas(512, 256);
  ctx.clearRect(0, 0, 512, 256);
  // Cool shaded bellies first, then sunlit puffs on top, so a cloud has depth.
  const puffs = [];
  for (let i = 0; i < 34; i++) {
    const x = 80 + Math.random() * 352;
    const y = 112 + Math.random() * 58;
    puffs.push({ x, y, r: 28 + Math.random() * 52 });
  }
  for (const p of puffs) {
    const g = ctx.createRadialGradient(p.x, p.y + p.r * 0.28, 0, p.x, p.y + p.r * 0.28, p.r * 1.15);
    g.addColorStop(0, "rgba(142,170,200,0.34)");
    g.addColorStop(0.6, "rgba(160,186,210,0.16)");
    g.addColorStop(1, "rgba(160,186,210,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + p.r * 0.28, p.r * 1.15, p.r * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const p of puffs) {
    const g = ctx.createRadialGradient(p.x - p.r * 0.16, p.y - p.r * 0.3, 0, p.x, p.y, p.r);
    g.addColorStop(0, "rgba(255,255,255,0.66)");
    g.addColorStop(0.5, "rgba(255,252,244,0.36)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.r * 1.1, p.r * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  clouds = new THREE.CanvasTexture(c);
  clouds.colorSpace = THREE.SRGBColorSpace;
  clouds.wrapS = clouds.wrapT = THREE.ClampToEdgeWrapping;
  return clouds;
}

/* ---------------- worked stone floors ---------------- */
let stone = null;
export function stoneTexture() {
  if (stone) return stone;
  const { c, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = "#cfcabb";
  ctx.fillRect(0, 0, 256, 256);
  const cells = 4;
  const s = 256 / cells;
  for (let row = 0; row < cells; row++) {
    for (let col = 0; col < cells; col++) {
      const shade = 188 + Math.floor(Math.random() * 32);
      ctx.fillStyle = `rgb(${shade + 8},${shade + 4},${shade - 14})`;
      const inset = 2;
      ctx.fillRect(col * s + inset, row * s + inset, s - inset * 2, s - inset * 2);
      // slab grain
      for (let i = 0; i < 12; i++) {
        ctx.fillStyle = `rgba(${shade - 22},${shade - 20},${shade - 30},0.18)`;
        ctx.beginPath();
        ctx.ellipse(
          col * s + inset + Math.random() * (s - inset * 2),
          row * s + inset + Math.random() * (s - inset * 2),
          1 + Math.random() * 8, 1 + Math.random() * 3,
          Math.random() * Math.PI, 0, Math.PI * 2,
        );
        ctx.fill();
      }
      // chipped corner
      if (Math.random() > 0.72) {
        ctx.fillStyle = "rgba(120,116,104,0.5)";
        ctx.beginPath();
        ctx.moveTo(col * s + inset, row * s + inset);
        ctx.lineTo(col * s + s * 0.28, row * s + inset);
        ctx.lineTo(col * s + inset, row * s + s * 0.22);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
  // mortar lines
  ctx.strokeStyle = "rgba(118,114,102,0.8)";
  ctx.lineWidth = 3;
  for (let i = 0; i <= cells; i++) {
    ctx.beginPath(); ctx.moveTo(i * s, 0); ctx.lineTo(i * s, 256); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i * s); ctx.lineTo(256, i * s); ctx.stroke();
  }
  // moss in the joints
  noise(ctx, 256, 256, 90, 0.22, 3.2, ["#5d7442", "#6f8a4a"]);
  stone = finish(c, 1, 1);
  return stone;
}

/* ---------------- water ---------------- */
let water = null;
export function waterTexture() {
  if (water) return water;
  const { c, ctx } = makeCanvas(256, 256);
  // Deep water, with lighter pools where the sky catches the surface.
  const base = ctx.createLinearGradient(0, 0, 256, 256);
  base.addColorStop(0, "#1d6574");
  base.addColorStop(0.5, "#2b828c");
  base.addColorStop(1, "#1a5768");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 18; i++) {
    const x = Math.random() * 256, y = Math.random() * 256;
    const r = 26 + Math.random() * 54;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, Math.random() > 0.5 ? "rgba(124,220,214,0.20)" : "rgba(10,48,64,0.26)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  // Long ripple strokes: bright crests and dark troughs.
  for (let i = 0; i < 46; i++) {
    const y = Math.random() * 256;
    const amp = 3 + Math.random() * 9;
    const phase = Math.random() * Math.PI * 2;
    ctx.strokeStyle = Math.random() > 0.45 ? "rgba(170,242,238,0.30)" : "rgba(8,46,62,0.34)";
    ctx.lineWidth = 1 + Math.random() * 2.4;
    ctx.beginPath();
    for (let x = 0; x <= 256; x += 8) {
      const yy = y + Math.sin((x / 256) * Math.PI * 2 + phase) * amp;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Soft glints on the crests.
  for (let i = 0; i < 90; i++) {
    const x = Math.random() * 256, y = Math.random() * 256;
    const len = 2 + Math.random() * 7;
    ctx.fillStyle = `rgba(224,252,248,${0.18 + Math.random() * 0.22})`;
    ctx.beginPath();
    ctx.ellipse(x, y, len, 0.9 + Math.random() * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  water = finish(c, 2, 2);
  return water;
}

/* ---------------- water ripple height (bump) ---------------- */
let waterBump = null;
export function waterBumpTexture() {
  if (waterBump) return waterBump;
  const { c, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, 256, 256);
  // Overlapping swell lines tilt the surface as they scroll.
  for (let i = 0; i < 26; i++) {
    const y0 = (i / 26) * 256;
    const amp = 3 + Math.random() * 5;
    const phase = Math.random() * Math.PI * 2;
    ctx.strokeStyle = i % 2 ? "rgba(255,255,255,0.32)" : "rgba(0,0,0,0.28)";
    ctx.lineWidth = 1.5 + Math.random() * 1.6;
    ctx.beginPath();
    for (let x = 0; x <= 256; x += 8) {
      const yy = y0 + Math.sin((x / 256) * Math.PI * 2 + phase) * amp;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  for (let i = 0; i < 260; i++) {
    const x = Math.random() * 256, y = Math.random() * 256;
    const r = 3 + Math.random() * 10;
    const up = Math.random() > 0.5;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, up ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.22)");
    g.addColorStop(1, "rgba(128,128,128,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  waterBump = new THREE.CanvasTexture(c);
  waterBump.wrapS = waterBump.wrapT = THREE.RepeatWrapping;
  waterBump.anisotropy = 4;
  return waterBump;
}

/* ---------------- falling water ---------------- */
let fall = null;
export function waterfallTexture() {
  if (fall) return fall;
  const { c, ctx } = makeCanvas(128, 256);
  ctx.fillStyle = "rgba(186,236,240,0.16)";
  ctx.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 70; i++) {
    const x = Math.random() * 128;
    const w = 1 + Math.random() * 5;
    const h = 40 + Math.random() * 200;
    const y = Math.random() * 256;
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, "rgba(240,255,255,0.0)");
    g.addColorStop(0.4, "rgba(232,252,255,0.75)");
    g.addColorStop(1, "rgba(190,232,240,0.0)");
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
  }
  fall = finish(c, 2, 1);
  return fall;
}

/* ---------------- soft edge foam ---------------- */
let foam = null;
export function foamTexture() {
  if (foam) return foam;
  const { c, ctx } = makeCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);
  for (let i = 0; i < 90; i++) {
    const x = Math.random() * 128, y = Math.random() * 128;
    const r = 2 + Math.random() * 9;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(255,255,255,0.7)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  foam = finish(c, 1, 1);
  return foam;
}

/* ---------------- ash flats ---------------- */
let ash = null;
export function ashTexture() {
  if (ash) return ash;
  const { c, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = "#b9b2a8";
  ctx.fillRect(0, 0, 256, 256);
  // soft drifts so the flats do not read as a flat grey card
  for (let i = 0; i < 22; i++) {
    const x = Math.random() * 256, y = Math.random() * 256;
    const r = 22 + Math.random() * 52;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, Math.random() > 0.5 ? "rgba(206,200,190,0.4)" : "rgba(148,142,132,0.35)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // branching cracks through the cooled crust
  for (let i = 0; i < 26; i++) {
    let x = Math.random() * 256, y = Math.random() * 256;
    let a = Math.random() * Math.PI * 2;
    ctx.strokeStyle = "rgba(74,68,62,0.5)";
    ctx.lineWidth = 0.8 + Math.random() * 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    const steps = 3 + Math.floor(Math.random() * 5);
    for (let s = 0; s < steps; s++) {
      a += (Math.random() - 0.5) * 1.5;
      x += Math.cos(a) * (8 + Math.random() * 22);
      y += Math.sin(a) * (8 + Math.random() * 22);
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  noise(ctx, 256, 256, 700, 0.3, 1.3, ["#8f887e", "#cbc4ba", "#a9a298"]);
  // a few embers still warm under the ash
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = "rgba(196,110,64,0.45)";
    ctx.beginPath();
    ctx.arc(Math.random() * 256, Math.random() * 256, 0.8 + Math.random() * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ash = finish(c, 1, 1);
  return ash;
}

/* ---------------- marsh mud ---------------- */
let marsh = null;
export function marshTexture() {
  if (marsh) return marsh;
  const { c, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = "#8d8467";
  ctx.fillRect(0, 0, 256, 256);
  // damp hollows sitting in the mud
  for (let i = 0; i < 30; i++) {
    const x = Math.random() * 256, y = Math.random() * 256;
    const r = 10 + Math.random() * 34;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(82,74,54,0.5)");
    g.addColorStop(1, "rgba(82,74,54,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.5 + Math.random() * 0.5), Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  noise(ctx, 256, 256, 520, 0.28, 1.5, ["#6f6750", "#a29a7c", "#7d7459"]);
  // pale reed strokes pressed into the wet ground
  for (let i = 0; i < 90; i++) {
    const x = Math.random() * 256, y = Math.random() * 256;
    ctx.strokeStyle = "rgba(196,190,150,0.3)";
    ctx.lineWidth = 0.6 + Math.random() * 0.7;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 6, y + 5 + Math.random() * 14);
    ctx.stroke();
  }
  // algae film
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = "rgba(104,128,72,0.35)";
    ctx.beginPath();
    ctx.arc(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  marsh = finish(c, 1, 1);
  return marsh;
}

/* ---------------- crystal facets ---------------- */
let crystal = null;
export function crystalTexture() {
  if (crystal) return crystal;
  const { c, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = "#cfe6ea";
  ctx.fillRect(0, 0, 256, 256);
  // faceted shards: triangles meeting at a few shared points
  const points = [];
  for (let i = 0; i < 16; i++) points.push({ x: Math.random() * 256, y: Math.random() * 256 });
  for (let i = 0; i < 34; i++) {
    const a = points[Math.floor(Math.random() * points.length)];
    const b = points[Math.floor(Math.random() * points.length)];
    const d = points[Math.floor(Math.random() * points.length)];
    const shade = 196 + Math.floor(Math.random() * 48);
    ctx.fillStyle = `rgba(${shade - 18},${shade + 4},${shade + 10},0.32)`;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(d.x, d.y);
    ctx.closePath();
    ctx.fill();
  }
  // bright seams between facets
  ctx.strokeStyle = "rgba(246,255,255,0.55)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 22; i++) {
    const a = points[i % points.length];
    const b = points[(i * 5 + 3) % points.length];
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  noise(ctx, 256, 256, 260, 0.16, 1.2, ["#b6d2d8", "#e6f6f8"]);
  crystal = finish(c, 1, 1);
  return crystal;
}

// Materials want their own repeat, so hand out texture clones that share pixels.
export function tiled(tex, rx, ry) {
  const t = tex.clone();
  t.needsUpdate = true;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  return t;
}
