// gen-rail-buildings.mjs: the two buildings at the head of the Moments rail, out of the games themselves.
//
//   python3 -m http.server 8765     (from the repo root, in another shell)
//   node gen-rail-buildings.mjs
//
// Opens each game headless (Playwright, Chromium) and takes its own sprite, so the rail's building is the
// game's: CyberDefense's Base (SPR.base[0], the first frame of its loop, `?test`: window.__cd) and Mini City's
// Mini Heights (the city's own towerModel, `?dev`: window.TC) seen STRAIGHT ON (Zoe, 2026-12-27: "make the
// mini city moments icon a front view of the building"; it was the city's isometric view), by FRONT below, at
// STOREYS: shorter than the twelve it first had, standing over the Base beside it but never towering (Zoe,
// 2026-12-19: "make the tower a little shorter and resize for better size compared to the base", then of five
// storeys at 80 points, "find a happy medium", "not that short").
// The Base is the game's own pixels, untouched, drawn three device pixels an art pixel. Mini Heights is far
// bigger than a face, so it is fitted into BOX at a phone's three device pixels a point, each pixel the area
// average of the art under it put back on the nearest colour the art itself uses: the arch and the outline
// stay whole and nothing is painted that the game doesn't paint. Lossless WebP (a third of the PNG).
// Writes games/rail/*.webp and games/rail/rail.json. Rerun it when either building's art changes, then bump
// and sync.
import { createRequire } from 'module';
import { writeFileSync, mkdirSync, readdirSync, unlinkSync } from 'fs';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); }
catch { ({ chromium } = createRequire(process.env.PLAYWRIGHT_FROM || '/Users/ty/.npm/_npx/db89d7302a373f10/node_modules/')('playwright')); }

const HOST = process.env.HOST || 'http://localhost:8765';
const STOREYS = +(process.env.STOREYS || 7);                       // Mini Heights' storeys in the rail
const BOX = (process.env.BOX || '62,68').split(',').map(Number);  // its box in the rail, in points: exactly what .np-place-art img draws
const b = await chromium.launch();
const page = await b.newPage();
page.on('pageerror', e => console.log('page error:', e.message));

// in the page: a canvas trimmed to its ink, as it is
const TRIM = `(c) => {
  const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1;
  o.getContext('2d').drawImage(c, -x0, -y0);
  return { w: o.width, h: o.height, webp: o.toDataURL('image/webp', 1) };
}`;
// in the page: a canvas fitted into a box of BW by BH device pixels (see the header)
const FIT = `(c, BW, BH) => {
  const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 0) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const sw = x1 - x0 + 1, sh = y1 - y0 + 1, k = Math.min(BW / sw, BH / sh), W = Math.round(sw * k), H = Math.round(sh * k);
  const img = new ImageData(W, H), o = img.data, fx = sw / W, fy = sh / H;
  const pal = new Set();
  for (let q = 0; q < d.length; q += 4) if (d[q + 3] > 127) pal.add((d[q] << 16) | (d[q + 1] << 8) | d[q + 2]);
  const PAL = [...pal], memo = new Map();
  const near = (r, g, b) => {
    const key = (r >> 2 << 12) | (g >> 2 << 6) | (b >> 2);
    if (memo.has(key)) return memo.get(key);
    let best = 0, bd = Infinity;
    for (const v of PAL) { const dr = (v >> 16) - r, dg = ((v >> 8) & 255) - g, db = (v & 255) - b, dd = 2 * dr * dr + 4 * dg * dg + 3 * db * db; if (dd < bd) { bd = dd; best = v; } }
    memo.set(key, best); return best;
  };
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
    const ax = x0 + X * fx, bx = ax + fx, ay = y0 + Y * fy, by = ay + fy;
    let r = 0, g = 0, b = 0, a = 0, n = 0;
    for (let y = Math.floor(ay); y < Math.ceil(by); y++) {
      const cy = Math.min(by, y + 1) - Math.max(ay, y);
      for (let x = Math.floor(ax); x < Math.ceil(bx); x++) {
        const wt = cy * (Math.min(bx, x + 1) - Math.max(ax, x)), q = (y * w + x) * 4, al = d[q + 3] / 255 * wt;
        r += d[q] * al; g += d[q + 1] * al; b += d[q + 2] * al; a += al; n += wt;
      }
    }
    if (a / n < 0.3) continue;   // mostly air stays air
    const p = (Y * W + X) * 4, c = near(r / a, g / a, b / a);
    o[p] = c >> 16; o[p + 1] = (c >> 8) & 255; o[p + 2] = c & 255; o[p + 3] = 255;
  }
  const out = document.createElement('canvas'); out.width = W; out.height = H; out.getContext('2d').putImageData(img, 0, 0);
  return { w: W, h: H, webp: out.toDataURL('image/webp', 1) };
}`;
// in the page: a model seen from the front, a pixel a unit, x across and z up, shaded as the city's
// renderISteps shades a south face (its ramps, its cast shadows, its round parts, its outline)
const FRONT = `(model, { u0, u1, v0, v1, z1 }) => {
  const { matId, MATS, RAMP, LIGHT: L, SHADE_STEPS, hexInt, K } = window.__mat;
  const W = u1 - u0 + 2, H = z1 + 1, NV = v1 - v0, memo = new Map();
  const at = (u, v, z) => {
    if (z < 0 || z >= z1 || u < u0 || u >= u1 || v < v0 || v >= v1) return 0;
    const key = ((z * NV + (v - v0)) * W) + (u - u0);
    let m = memo.get(key);
    if (m === undefined) { const k = model(u + 0.5, v + 0.5, z + 0.5); m = k ? matId(k) + 1 : 0; memo.set(key, m); }
    return m;
  };
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), im = x.createImageData(W, H), d = im.data;
  const set = (i, hex) => { const n = hexInt(hex); d[i * 4] = n >> 16; d[i * 4 + 1] = (n >> 8) & 255; d[i * 4 + 2] = n & 255; d[i * 4 + 3] = 255; };
  for (let z = 0; z < z1; z++) for (let u = u0; u < u1; u++) {
    let v = v1 - 1; while (v >= v0 && !at(u, v, z)) v--;
    if (v < v0) continue;
    const M = MATS[at(u, v, z) - 1];
    let s;
    if (M.round) {
      let nu = 0, nv = 0, nz = 0;
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let q = -2; q <= 2; q++) if (!at(u + a, v + b, z + q)) { nu += a; nv += b; nz += q; }
      s = Math.round(1.6 + (nu * L[0] + nv * L[1] + nz * L[2]) / (Math.hypot(nu, nv, nz) || 1) * 2.2) + M.shift;
    } else if (M.idx >= 0) s = M.idx;
    else s = 2 + M.shift + (at(u, v, z + 1) ? 0 : 1);     // a lip of light along a top edge
    if (!M.emit) {
      if (SHADE_STEPS.some(t => at(Math.floor(u + 0.5 + L[0] * t), Math.floor(v + 1.5 + L[1] * t), Math.floor(z + 0.5 + L[2] * t)))) s -= 1;
      if (z < 2) s -= 1;
    }
    set((H - 1 - z) * W + u - u0 + 1, RAMP[M.ramp][Math.max(0, Math.min(4, s))]);
  }
  const op = i => d[i * 4 + 3] > 0, o = [];
  for (let y = 0; y < H; y++) for (let X = 0; X < W; X++) {
    const i = y * W + X; if (op(i)) continue;
    if ((X > 0 && op(i - 1)) || (X < W - 1 && op(i + 1)) || (y > 0 && op(i - W)) || (y < H - 1 && op(i + W))) o.push(i);
  }
  for (const i of o) set(i, K);
  x.putImageData(im, 0, 0);
  return c;
}`;
const bytes = (url) => Buffer.from(url.split(',')[1], 'base64');
mkdirSync('games/rail', { recursive: true });
for (const f of readdirSync('games/rail')) unlinkSync('games/rail/' + f);
const out = { cyberdefense: null, minicity: null };

// CYBERDEFENSE: the Base, the first frame of its loop
await page.goto(`${HOST}/games/cyberdefense/index.html?test`);
await page.waitForFunction(() => window.__cd && window.__cd.SPR);
const cd = await page.evaluate(`(${TRIM})(window.__cd.SPR.base[0])`);
writeFileSync('games/rail/cyberdefense.webp', bytes(cd.webp));
out.cyberdefense = [cd.w, cd.h];

// MINI CITY: Mini Heights, the city's own model at STOREYS. FRONT needs the city's materials, which its
// ?dev handle doesn't carry, so they are handed out in the copy this page is served, never in the game
const src = await (await fetch(`${HOST}/games/triacity/index.html`)).text();
const HW = +src.match(/TOWER_HW = (\d+)/)[1];
const HANDLE = 'if (DEV) window.TC = {';
if (!src.includes(HANDLE)) throw new Error('the city no longer has its ?dev handle where this script looks');
await page.route('**/games/triacity/index.html?dev', r => r.fulfill({ contentType: 'text/html; charset=utf-8',
  body: src.replace(HANDLE, 'window.__mat = { matId, MATS, RAMP, LIGHT, SHADE_STEPS, hexInt, K };\n' + HANDLE) }));
await page.goto(`${HOST}/games/triacity/index.html?dev`);
await page.waitForFunction(() => window.TC && window.TC.towerModel);
const s = await page.evaluate(`(() => {
  const TC = window.TC, T = TC.LOTS[0], floors = ${STOREYS}, hw = ${HW}, H = TC.LOBBY + floors * TC.STOREY;
  const c = (${FRONT})(TC.towerModel(T, floors), { u0: -hw - 6, u1: hw + 6, v0: -T.D - 2, v1: 20, z1: H + TC.CROWN_Z });
  return (${FIT})(c, ${BOX[0] * 3}, ${BOX[1] * 3});
})()`);
writeFileSync('games/rail/minicity.webp', bytes(s.webp));
out.minicity = [s.w, s.h];
await b.close();
writeFileSync('games/rail/rail.json', JSON.stringify({ storeys: STOREYS, ...out }) + '\n');
console.log(`games/rail: the Base ${cd.w}x${cd.h}; Mini Heights ${STOREYS} storeys, ${s.w}x${s.h} device pixels`);
