// gen-rail-buildings.mjs: the two buildings at the head of the Moments rail, out of the games themselves.
//
//   python3 -m http.server 8765     (from the repo root, in another shell)
//   node gen-rail-buildings.mjs
//
// Opens each game headless (Playwright, Chromium) and takes its own sprite, so the rail's building is the
// game's: CyberDefense's Base (SPR.base[0], the first frame of its loop, `?test`: window.__cd) and Mini City's
// Mini Heights (towerModel through renderISteps, exactly the job the city runs, `?dev`: window.TC), once for
// every storey count from the least the tower has (its lot's `min`) to TOP, since the tower rises a storey for
// every ten residents and the rail draws the one the city would (placeArt in app.js).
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
const TOP = +(process.env.TOP || 12);   // the tallest Mini Heights drawn (120 residents); a taller city shows this one
const BOX = [96, 100];                   // the building's box in the rail, in points (.np-place-art in css/app.css)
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
const out = { cyberdefense: null, minicity: {} };

// CYBERDEFENSE: the Base, the first frame of its loop
await page.goto(`${HOST}/games/cyberdefense/index.html?test`);
await page.waitForFunction(() => window.__cd && window.__cd.SPR);
const cd = await page.evaluate(`(${TRIM})(window.__cd.SPR.base[0])`);
writeFileSync('games/rail/cyberdefense.webp', bytes(cd.webp));
out.cyberdefense = [cd.w, cd.h];

// MINI CITY: Mini Heights at every height, the city's own tower job (towerJob in the game)
const src = await (await fetch(`${HOST}/games/triacity/index.html`)).text();
const HW = +src.match(/TOWER_HW = (\d+)/)[1];
await page.goto(`${HOST}/games/triacity/index.html?dev`);
await page.waitForFunction(() => window.TC && window.TC.towerModel);
const MIN = await page.evaluate(() => window.TC.LOTS[0].min);
for (let floors = MIN; floors <= TOP; floors++) {
  const s = await page.evaluate(`(() => {
    const TC = window.TC, T = TC.LOTS[0], floors = ${floors}, hw = ${HW}, H = TC.LOBBY + floors * TC.STOREY;
    const it = TC.renderISteps(TC.towerModel(T, floors), { u0: -hw - 6, u1: hw + 6, v0: -T.D - 2, v1: 20, z1: H + TC.CROWN_Z });
    let r = it.next(); while (!r.done) r = it.next();
    return (${FIT})(r.value, ${BOX[0] * 3}, ${BOX[1] * 3});
  })()`);
  writeFileSync(`games/rail/minicity-${floors}.webp`, bytes(s.webp));
  out.minicity[floors] = [s.w, s.h];
}
await b.close();
writeFileSync('games/rail/rail.json', JSON.stringify({ min: MIN, top: TOP, ...out }) + '\n');
console.log(`games/rail: the Base ${cd.w}x${cd.h}; Mini Heights ${MIN} to ${TOP} storeys`, JSON.stringify(out.minicity));
