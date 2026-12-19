// Draws the desktop app icon in code (no image tools needed):
// a dark rounded tile, a gold ring and a four-point arcane star.
// Writes desktop/assets/icon.png (256) and desktop/assets/icon.ico (16..256).
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(here, "assets");

const SIZE = 256;
const cx = SIZE / 2;
const cy = SIZE / 2;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (edge0, edge1, x) => {
  const t = clamp((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const over = (dst, src) => {
  // dst, src = [r, g, b, a] in 0..1
  const a = src[3] + dst[3] * (1 - src[3]);
  if (a <= 0) return [0, 0, 0, 0];
  return [
    (src[0] * src[3] + dst[0] * dst[3] * (1 - src[3])) / a,
    (src[1] * src[3] + dst[1] * dst[3] * (1 - src[3])) / a,
    (src[2] * src[3] + dst[2] * dst[3] * (1 - src[3])) / a,
    a,
  ];
};

const GOLD = [0xe6 / 255, 0xc9 / 255, 0x8f / 255];
const GOLD_LIGHT = [0xff / 255, 0xf6 / 255, 0xdc / 255];
const GOLD_DARK = [0xa5 / 255, 0x7c / 255, 0x45 / 255];

function sample(x, y) {
  const px = x + 0.5 - cx;
  const py = y + 0.5 - cy;
  const r = Math.hypot(px, py);

  // Rounded tile with a soft vertical gradient.
  const half = 118;
  const rad = 52;
  const qx = Math.abs(px) - (half - rad);
  const qy = Math.abs(py) - (half - rad);
  const dTile = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rad;
  let col = [0, 0, 0, 0];
  if (dTile < 1) {
    const inside = 1 - smooth(-1, 1, dTile);
    const t = clamp((y / SIZE));
    const glow = Math.exp(-(r * r) / (2 * 78 * 78));
    let bg = mix([0x0b / 255, 0x26 / 255, 0x27 / 255], [0x07 / 255, 0x0c / 255, 0x16 / 255], t);
    bg = mix(bg, [0x1a / 255, 0x45 / 255, 0x3f / 255], glow * 0.55);
    col = [bg[0], bg[1], bg[2], inside];
  }

  // Thin inner ring.
  const dInner = Math.abs(r - 74) - 1.2;
  if (dInner < 1) {
    const a = (1 - smooth(-1, 1, dInner)) * 0.42;
    col = over(col, [GOLD[0], GOLD[1], GOLD[2], a]);
  }

  // Main gold ring with a light-to-dark sweep.
  const dRing = Math.abs(r - 96) - 4.2;
  if (dRing < 1) {
    const a = 1 - smooth(-1, 1, dRing);
    const sweep = clamp(0.5 + 0.5 * Math.sin(Math.atan2(py, px) - 0.9));
    const ringCol = mix(GOLD_DARK, GOLD_LIGHT, sweep);
    col = over(col, [ringCol[0], ringCol[1], ringCol[2], a]);
  }

  // Six small orbs on the inner ring.
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 - Math.PI / 2;
    const ox = Math.cos(ang) * 74;
    const oy = Math.sin(ang) * 74;
    const d = Math.hypot(px - ox, py - oy) - 4.4;
    if (d < 1) {
      const a = 1 - smooth(-1, 1, d);
      col = over(col, [GOLD_LIGHT[0], GOLD_LIGHT[1], GOLD_LIGHT[2], a * 0.95]);
    }
  }

  // Four-point arcane star: an astroid-shaped sparkle.
  const ax = Math.abs(px);
  const ay = Math.abs(py);
  const STAR_R = 66;
  const star = Math.pow(ax, 0.56) + Math.pow(ay, 0.56) - Math.pow(STAR_R, 0.56);
  if (star < 2.5) {
    // Soft halo around the star.
    const halo = 1 - smooth(-3, 2.5, star);
    col = over(col, [GOLD[0], GOLD[1], GOLD[2], halo * 0.35]);
    const core = 1 - smooth(-1.1, 1.1, star);
    const t = clamp(r / STAR_R);
    const starCol = mix(GOLD_LIGHT, GOLD_DARK, t * 0.85);
    col = over(col, [starCol[0], starCol[1], starCol[2], core]);
  }

  // Small bright core dot.
  const dCore = r - 9;
  if (dCore < 1.5) {
    const a = 1 - smooth(-1.5, 1.5, dCore);
    col = over(col, [1, 1, 1, a * 0.85]);
  }

  return col;
}

function render(size) {
  const img = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // 2x2 supersampling for clean edges at small sizes.
      let acc = [0, 0, 0, 0];
      for (const [sx, sy] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) {
        const sxg = (x + sx) * (SIZE / size);
        const syg = (y + sy) * (SIZE / size);
        const c = sample(clamp(sxg, 0, SIZE - 0.001), clamp(syg, 0, SIZE - 0.001));
        acc[0] += c[0] * c[3];
        acc[1] += c[1] * c[3];
        acc[2] += c[2] * c[3];
        acc[3] += c[3];
      }
      const a = acc[3] / 4;
      const o = (y * size + x) * 4;
      if (a > 0.0001) {
        img[o] = Math.round(clamp(acc[0] / (4 * a)) * 255);
        img[o + 1] = Math.round(clamp(acc[1] / (4 * a)) * 255);
        img[o + 2] = Math.round(clamp(acc[2] / (4 * a)) * 255);
        img[o + 3] = Math.round(clamp(a) * 255);
      }
    }
  }
  return img;
}

// ---- minimal PNG writer ----
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function png(size, rgba) {
  const stride = size * 4 + 1;
  const raw = Buffer.alloc(stride * size);
  for (let y = 0; y < size; y++) {
    raw[y * stride] = 0;
    rgba.copy(raw, y * stride + 1, y * size * 4, (y + 1) * size * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function ico(entries) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(entries.length, 4);
  const dir = [];
  let offset = 6 + entries.length * 16;
  for (const { size, data } of entries) {
    const e = Buffer.alloc(16);
    e[0] = size >= 256 ? 0 : size;
    e[1] = size >= 256 ? 0 : size;
    e[2] = 0;
    e[3] = 0;
    e.writeUInt16LE(1, 4);
    e.writeUInt16LE(32, 6);
    e.writeUInt32LE(data.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += data.length;
    dir.push(e);
  }
  return Buffer.concat([header, ...dir, ...entries.map((e) => e.data)]);
}

mkdirSync(outDir, { recursive: true });
const sizes = [256, 128, 64, 48, 32, 16];
const entries = sizes.map((size) => ({ size, data: png(size, render(size)) }));
writeFileSync(path.join(outDir, "icon.png"), entries[0].data);
writeFileSync(path.join(outDir, "icon.ico"), ico(entries));
console.log("Wrote icon.png and icon.ico to", outDir);
