// gen-game-plots.mjs: the Mini Games menu's sprites, out of the games themselves.
//
//   python3 -m http.server 8765     (from the repo root, in another shell)
//   node gen-game-plots.mjs
//
// Opens each game headless (Playwright, Chrome) and takes its own sprites: CyberDefense's
// Base (every frame of its loop), Tria City's tower (every phase of its rotor) and Triassic Park's station at each level (lit and dark),
// every biome's plants, and each biome's soil. Each sprite is halved (a 2 x 2 block becomes
// its most common colour, or nothing when it is mostly clear), since the menu's tile is
// half the games'. Writes games/plots/atlas.png and games/plots/plots.json. Rerun it when
// either game's art changes; then bump and sync.
import { createRequire } from 'module';
import { writeFileSync, mkdirSync } from 'fs';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); }
catch { ({ chromium } = createRequire(process.env.PLAYWRIGHT_FROM || '/Users/ty/.npm/_npx/1efdf6826795197b/node_modules/')('playwright')); }

const HOST = process.env.HOST || 'http://localhost:8765';
const b = await chromium.launch({ channel: 'chrome' });
const page = await b.newPage();
page.on('pageerror', e => console.log('page error:', e.message));

// in the page: a sprite canvas to { w, h, ax, ay, px: [...] }, halved
const HALVE = `(c) => {
  const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data;
  const W = Math.ceil(w / 2), H = Math.ceil(h / 2), px = new Array(W * H).fill(0);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const n = new Map(); let solid = 0;
    for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
      const X = x * 2 + dx, Y = y * 2 + dy; if (X >= w || Y >= h) continue;
      const k = (Y * w + X) * 4; if (d[k + 3] < 128) continue;
      solid++; const v = (d[k] << 16) | (d[k + 1] << 8) | d[k + 2]; n.set(v, (n.get(v) || 0) + 1);
    }
    if (solid < 2) continue;
    let best = 0, bn = 0; for (const [v, c2] of n) if (c2 > bn) { best = v; bn = c2; }
    px[y * W + x] = 0xff000000 | best;
  }
  // trimmed to its ink, the anchor carried with it
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (px[y * W + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) return { w: 1, h: 1, ax: 0, ay: 0, px: [0] };
  const tw = x1 - x0 + 1, th = y1 - y0 + 1, tp = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) tp.push(px[y * W + x]);
  return { w: tw, h: th, ax: Math.round(c.ax / 2) - x0, ay: Math.round(c.ay / 2) - y0, px: tp };
}`;

const sprites = {};
// CYBERDEFENSE: the Base's loop
await page.goto(`${HOST}/games/cyberdefense/index.html?test`);
await page.waitForFunction(() => window.__cd && window.__cd.SPR);
sprites.cdBase = await page.evaluate(`(() => { const H = ${HALVE}; return window.__cd.SPR.base.map(H); })()`);

// TRIASSIC PARK: the station at each level, the plants, the soils, Hell Creek's dinosaurs
const DINOS = ['herrerasaurus', 'hyperodapedon'];
await page.goto(`${HOST}/games/triassicpark/index.html?dev`);
await page.waitForFunction(() => window.TP && window.TP.stationSpr);
const park = await page.evaluate(`((DINOS) => {
  const H = ${HALVE}, T = window.TP;
  const station = T.LEVELS.map((_, i) => [0, 1].map(f => H(T.stationSpr(i + 1, f))));
  const kinds = [...new Set(T.AGES.flatMap(A => A.flora || []))].filter(k => k !== 'rocks');
  const flora = {}; for (const k of kinds) { try { flora[k] = H(T.floraSpr(k, 0)); } catch (e) {} }
  // the Triassic floodplain's own animals, grown (stage 3), every pose (0 to 2 the walk, 1
  // standing, 3 head down) in all eight headings, for the menu's plot (Zoe, 2026-11-28: "mini
  // dino sprites", "if its triassic park it should be triassic")
  const dino = {};
  for (const id of DINOS) for (let d = 0; d < 8; d++) for (let p = 0; p < 4; p++) dino[id + '.' + d + '.' + p] = H(T.creatureSpr(id, 3, p, d, true));
  return { station, flora, dino };
})(${JSON.stringify(DINOS)})`);
// the ages and soils are read off the source, which the page keeps to itself
const src = await (await fetch(`${HOST}/games/triassicpark/index.html`)).text();
const soils = {};
for (const m of src.matchAll(/^\s+(\w+):\s+\{ name: '[^']*', c: (\[[^\]]*\]) \}/gm)) soils[m[1]] = JSON.parse(m[2].replace(/'/g, '"'));
const ages = {};
for (const m of src.matchAll(/\{ id: '(\w+)', name: '([^']*)', ma: \d+, tier: \d, soil: '(\w+)'(, river: true)?, flora: (\[[^\]]*\])/g))
  ages[m[1]] = { name: m[2], soil: m[3], flora: JSON.parse(m[5].replace(/'/g, '"')).filter(k => k !== 'rocks' && park.flora[k]) };
// TRIA CITY: its Tria Tower in miniature, every phase of the halo's rotor (games/triacity, ?dev: window.TC)
await page.goto(`${HOST}/games/triacity/index.html?dev`);
await page.waitForFunction(() => window.TC && window.TC.plotFrames);
sprites.city = await page.evaluate(`(() => { const H = ${HALVE}; return window.TC.plotFrames().map(H); })()`);
await b.close();

// the atlas: one row per group, laid left to right
const list = [];
sprites.cdBase.forEach((s, f) => list.push(['cd.base.' + f, s]));
sprites.city.forEach((s, f) => list.push(['tc.city.' + f, s]));
park.station.forEach((fs, i) => fs.forEach((s, f) => list.push([`tp.station.${i + 1}.${f}`, s])));
for (const [k, s] of Object.entries(park.flora)) list.push(['tp.flora.' + k, s]);
for (const [k, s] of Object.entries(park.dino)) list.push(['tp.dino.' + k, s]);
const AW = 512; let x = 0, y = 0, rowH = 0;
const rects = {};
for (const [id, s] of list) {
  if (x + s.w > AW) { x = 0; y += rowH + 1; rowH = 0; }
  rects[id] = [x, y, s.w, s.h, s.ax, s.ay];
  x += s.w + 1; rowH = Math.max(rowH, s.h);
}
const AH = y + rowH;
const rgba = Buffer.alloc(AW * AH * 4);
for (const [id, s] of list) {
  const [rx, ry] = rects[id];
  for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) {
    const v = s.px[j * s.w + i]; if (!v) continue;
    const k = ((ry + j) * AW + rx + i) * 4;
    rgba[k] = (v >> 16) & 255; rgba[k + 1] = (v >> 8) & 255; rgba[k + 2] = v & 255; rgba[k + 3] = 255;
  }
}
// a PNG by hand: zlib's deflate and a CRC, nothing else needed
const zlib = await import('zlib');
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (buf) => { let c = 0xffffffff; for (const v of buf) c = crcT[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, data) => { const l = Buffer.alloc(4); l.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(t), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(AW, 0); ihdr.writeUInt32BE(AH, 4); ihdr[8] = 8; ihdr[9] = 6;
const raw = Buffer.alloc((AW * 4 + 1) * AH);
for (let j = 0; j < AH; j++) rgba.copy(raw, j * (AW * 4 + 1) + 1, j * AW * 4, (j + 1) * AW * 4);
const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
mkdirSync('games/plots', { recursive: true });
writeFileSync('games/plots/atlas.png', png);
writeFileSync('games/plots/plots.json', JSON.stringify({ rects, baseFrames: sprites.cdBase.length, cityFrames: sprites.city.length, levels: park.station.length, soils, ages }) + '\n');
console.log(`games/plots: ${list.length} sprites in ${AW}x${AH}, ${Object.keys(ages).length} ages, ${Object.keys(soils).length} soils`);
