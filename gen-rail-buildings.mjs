// gen-rail-buildings.mjs: the two pieces at the head of the Moments rail, out of the games themselves.
//
//   python3 -m http.server 8765     (from the repo root, in another shell)
//   node gen-rail-buildings.mjs
//
// Opens each game headless (Playwright, Chromium) and takes its own sprite, so the rail's building is the
// game's: CyberDefense's Railgun as its app icon has it
// (HERO, through the game's own renderer, turned to run along Mini Heights' front; the Base until 2026-12-27, Zoe: "the
// railgun. like the app icon itself", "angle the railgun the same way as mini heights"), and Mini City's
// Mini Heights (towerModel through renderISteps, exactly the job the city runs, `?dev`: window.TC), at
// STOREYS: shorter than the twelve it first had, standing over the Base beside it but never towering (Zoe,
// 2026-12-19: "make the tower a little shorter and resize for better size compared to the base", then of five
// storeys at 80 points, "find a happy medium", "not that short").
// The Railgun is drawn at the icon's pixels, then fitted to a face's width (GUN_BOX) as Mini Heights is. Mini Heights is far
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
const BOX = (process.env.BOX || '92,92').split(',').map(Number);  // its box in the rail, in points: the Base is 98 by 72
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
const bytes = (url) => Buffer.from(url.split(',')[1], 'base64');
mkdirSync('games/rail', { recursive: true });
for (const f of readdirSync('games/rail')) unlinkSync('games/rail/' + f);
const out = { cyberdefense: null, minicity: null };

// CYBERDEFENSE: the app icon's Railgun: its long rails with three lit coils (make-icon.mjs's heroHead), the brown plinth
// it stands on there (the game's own Railgun has a solar garden now), and the purple ring round it. AIM is its heading:
// the icon's is -PI / 2, up to the right; PI runs it up to the left, along Mini Heights' front, lit from the same side
const GUN_BOX = [74, 74], AIM = Math.PI;
const HERO = `(() => {
  const S = 2.5, RAIL_LEN = 17;
  const base = (u, v, z) => {
    const au = Math.abs(u), av = Math.abs(v), r = Math.hypot(u, v);
    if (z < 3) {
      if (au >= 7 || av >= 7 || au + av >= 12.5) return;
      if (z >= 2 && au + av > 9) return mod(Math.floor((u - v) / 1.5), 2) ? 'gold@1' : 'slab+';
      if (z >= 1 && z < 2) return u > 6 && av < 1 || v > 6 && au < 1 ? 'gold' : 'slab-';
      return 'slab';
    }
    if (z < 4 && au >= 4.5 && au < 6 && av >= 4.5 && av < 6) return 'steel';
    if (z < 5 && r < 4.4) return z >= 4 ? 'steel+' : 'steel';
  };
  const hero = (u, v, z) => {
    const av = Math.abs(v);
    if (u >= 1 && u < RAIL_LEN && Math.abs(av - 1.4) < 0.5 && z >= 7.5 && z < 10.5) return u >= RAIL_LEN - 1 ? 'wire+' : z >= 10 ? 'steel+' : 'steel';
    for (const cu of [5, 9.5, 14]) if (Math.abs(u - cu) < 0.5 && av < 2.3 && z >= 7 && z < 11) return 'gold';
    if (u >= 1 && u < RAIL_LEN - 1 && av < 0.9 && z >= 8.5 && z < 9.5) return 'gold@3';
    if (u >= -5 && u < 2 && av < 3.2 && z >= 11 && z < 12) return u >= -3.5 && u < 0.5 && av < 0.6 ? 'gold' : u >= -4 && u < 1 && av < 2.2 ? 'steel' : 'steel+';
    return u < 1 ? railHead(u, v, z) : undefined;
  };
  const scaled = m => (u, v, z) => m(u / S, v / S, z / S);
  const gun = stack(paint(trace(voxelize(scaled(base), 8 * S, 6 * S, 1))), paint(trace(voxelize(scaled(hero), (RAIL_LEN + 1) * S, 13 * S, 1), ${AIM})));
  const w = gun.width, h = gun.height, a = gun.getContext('2d').getImageData(0, 0, w, h).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && a[(y * w + x) * 4 + 3] > 0;
  const c = document.createElement('canvas'); c.width = w + 2; c.height = h + 2;
  const g = c.getContext('2d'); g.fillStyle = '#34205a';
  for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) g.fillRect(x + 1, y + 1, 1, 1);
  g.drawImage(gun, 1, 1);
  return c;
})()`;
const game = await (await fetch(`${HOST}/games/cyberdefense/index.html`)).text();
const open = game.indexOf('<script>\n(() =>');
await page.setContent(game.slice(0, open) + '</body></html>');
await page.addScriptTag({ content: `(() => {${game.slice(game.indexOf('(() => {', open) + 8, game.indexOf('/* ART:END */'))}\nwindow.__gun = (${FIT})(${HERO}, ${GUN_BOX[0] * 3}, ${GUN_BOX[1] * 3});\n})();` });
const cd = await page.evaluate(() => window.__gun);
writeFileSync('games/rail/cyberdefense.webp', bytes(cd.webp));
out.cyberdefense = [cd.w, cd.h];

// MINI CITY: Mini Heights, the city's own tower job (towerJob in the game) at STOREYS
const src = await (await fetch(`${HOST}/games/triacity/index.html`)).text();
const HW = +src.match(/TOWER_HW = (\d+)/)[1];
await page.goto(`${HOST}/games/triacity/index.html?dev`);
await page.waitForFunction(() => window.TC && window.TC.towerModel);
const s = await page.evaluate(`(() => {
  const TC = window.TC, T = TC.LOTS[0], floors = ${STOREYS}, hw = ${HW}, H = TC.LOBBY + floors * TC.STOREY;
  const it = TC.renderISteps(TC.towerModel(T, floors), { u0: -hw - 6, u1: hw + 6, v0: -T.D - 2, v1: 20, z1: H + TC.CROWN_Z });
  let r = it.next(); while (!r.done) r = it.next();
  return (${FIT})(r.value, ${BOX[0] * 3}, ${BOX[1] * 3});
})()`);
writeFileSync('games/rail/minicity.webp', bytes(s.webp));
out.minicity = [s.w, s.h];
await b.close();
writeFileSync('games/rail/rail.json', JSON.stringify({ storeys: STOREYS, ...out }) + '\n');
console.log(`games/rail: the Railgun ${cd.w}x${cd.h}; Mini Heights ${STOREYS} storeys, ${s.w}x${s.h} device pixels`);
