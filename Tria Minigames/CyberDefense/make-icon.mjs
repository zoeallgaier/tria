#!/usr/bin/env node
/* Build the app icon from the game's own art.

   The web page (blackout-protocol/index.html) is the source: this pulls its ART block into headless
   Chrome and renders the Railgun with the game's voxel renderer, palette and outline, so the icon
   always matches the board. The scene is one 128 × 128 pixel-art master (every mark on one pixel
   grid, no smooth gradients), scaled up by whole steps:

     a hero Railgun (the game's railHead with longer rails and a fourth coil, on the Railgun base),
     standing on its lit tile, its purple light stepping out into the void in quarter-tile cells,
     firing its slug (white core, purple charge spiral) into a pair of red eyes in the void.

   Writes (opaque RGB, as the App Store requires):
     CyberDefense/Assets.xcassets/AppIcon.appiconset/AppIcon.png   1024
     blackout-protocol/icon-512.png, icon-180.png, icon.svg

   Needs Playwright (playwright-core) and Google Chrome. Run: node CyberDefense/make-icon.mjs
   Add --preview <dir> to write the master and 1024 there instead, without touching the project. */
import { createRequire } from 'module';
import fs from 'fs';
import os from 'os';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WEB = path.join(HERE, '..', 'blackout-protocol');
const APPICON = path.join(HERE, 'CyberDefense', 'Assets.xcassets', 'AppIcon.appiconset', 'AppIcon.png');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const pv = process.argv.indexOf('--preview'), PREVIEW = pv > 0 ? process.argv[pv + 1] : null;

// playwright-core: a normal install if there is one, else any copy npx has cached
function loadPlaywright() {
  const tries = [HERE + '/'];
  const npx = path.join(os.homedir(), '.npm', '_npx');
  if (fs.existsSync(npx)) for (const d of fs.readdirSync(npx)) tries.push(path.join(npx, d, 'node_modules') + '/');
  for (const t of tries) { try { return createRequire(t)('playwright-core'); } catch {} }
  throw new Error('playwright-core not found: run `npm i -g playwright-core` (or `npx playwright --version` once)');
}

// the scene, run in the page after the ART block
function scene() {
  const S = 2.5;                       // model scale: one model unit is S icon pixels
  const N = 128;                       // the master is N × N
  const AIM = -Math.PI / 2;            // heading: up and to the right, along the grid
  const G = [45, 89];                  // the Railgun's ground point on the master
  const RAIL_LEN = 17;

  // the Railgun from the board (railHead), the rails run out to RAIL_LEN with their three coils
  // spread along them and the bore between them fully charged: it's firing
  const heroHead = (u, v, z) => {
    const av = Math.abs(v);
    if (u >= 1 && u < RAIL_LEN && Math.abs(av - 1.4) < 0.5 && z >= 7.5 && z < 10.5) return u >= RAIL_LEN - 1 ? 'wire+' : z >= 10 ? 'steel+' : 'steel';
    for (const cu of [5, 9.5, 14]) if (Math.abs(u - cu) < 0.5 && av < 2.3 && z >= 7 && z < 11) return 'gold';
    if (u >= 1 && u < RAIL_LEN - 1 && av < 0.9 && z >= 8.5 && z < 9.5) return 'gold@3';
    // the breech roof: an inset plate with a lit charge strip down its middle, toward the rails
    if (u >= -5 && u < 2 && av < 3.2 && z >= 11 && z < 12) return u >= -3.5 && u < 0.5 && av < 0.6 ? 'gold' : u >= -4 && u < 1 && av < 2.2 ? 'steel' : 'steel+';
    return u < 1 ? railHead(u, v, z) : undefined;
  };
  const scaled = m => (u, v, z) => m(u / S, v / S, z / S);
  const base = paint(trace(voxelize(scaled(railBaseModel), 8 * S, 6 * S, 1)));
  const head = paint(trace(voxelize(scaled(heroHead), (RAIL_LEN + 1) * S, 13 * S, 1), AIM));
  const gun = stack(base, head);

  // ground point → screen, for a model point (u along the rails, v across, z up)
  const ca = Math.cos(AIM), sa = Math.sin(AIM);
  const toScreen = (u, v, z) => {
    const U = (u * ca - v * sa) * S, V = (u * sa + v * ca) * S;
    return [G[0] + U - V, G[1] + (U + V) / 2 - z * S];
  };

  const c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d');
  const im = g.createImageData(N, N), d = im.data;
  const put = (x, y, hex) => {
    x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= N || y >= N) return;
    const n = parseInt(hex.slice(1), 16), i = (y * N + x) * 4;
    d[i] = n >> 16; d[i + 1] = (n >> 8) & 255; d[i + 2] = n & 255; d[i + 3] = 255;
  };

  // the ground: tiles of 16 model units, the Railgun's tile centred on G. Light is decided per
  // quarter-tile cell (by the cell's centre), so its edge steps like the board's void
  const T = 16 * S, Q = T / 4;
  // the ground under your light leans purple as it brightens; the void stays the page's warm black
  const GROUND = ['#0c0a0a', '#130f12', '#1a1419', '#221a23', '#2a1f2e'];   // void → lit
  const LINE = ['#0c0a0a', '#191418', '#231b22', '#2e232e', '#3a2c3b'];
  const GLOW = ['#33243f', '#3d2a50', '#493163'];                            // the gun's own tile, outward → in
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const X = x + 0.5 - G[0], Y = y + 0.5 - G[1], U = X / 2 + Y, V = -X / 2 + Y;
    const cu = (Math.floor((U + T / 2) / Q) + 0.5) * Q - T / 2, cv = (Math.floor((V + T / 2) / Q) + 0.5) * Q - T / 2;
    const r = Math.hypot(cu, cv) / T;                                 // cell distance from the gun, in tiles
    const L = r < 0.8 ? 4 : r < 1.15 ? 3 : r < 1.5 ? 2 : r < 1.9 ? 1 : 0;
    const fu = ((U + T / 2) % T + T) % T, fv = ((V + T / 2) % T + T) % T;
    const edge = fu < 1 || fv < 1;
    let col = edge ? LINE[L] : GROUND[L];
    // the glow steps by the same quarter-tile cells, brightest round the gun's own tile
    if (!edge && L >= 3) col = r < 0.4 ? GLOW[2] : r < 0.6 ? GLOW[1] : r < 0.8 ? GLOW[0] : col;
    put(x, y, col);
  }
  g.putImageData(im, 0, 0);

  // the slug, as the board draws its first frames: a hard white line two pixels thick with the
  // purple ramp under it, and a spiral of charge round it, from the muzzle out past the eyes
  const P = RAMP.gold;
  const [mx, my] = toScreen(RAIL_LEN + 0.5, 0, 9);
  const dx = 2, dy = -1, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, px = -uy, py = ux;
  const dot = (x, y, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), 1, 1); };
  const HIT = 22;                                                    // the slug meets the bot this far out, in pixels along x
  const EYE = [Math.round(mx) + HIT, Math.round(my) - HIT / 2];
  for (let s = 6; s < 200; s += 2) {
    const x = mx + ux * s, y = my + uy * s, o = Math.sin(s * 0.36) * 3.2;
    dot(x + px * o, y + py * o, s % 4 ? P[2] : P[3]);
  }
  for (let i = 0; i * 2 < 140; i++) {
    const x = Math.round(mx) + i * 2, y = Math.round(my) - i;
    g.fillStyle = P[4]; g.fillRect(x, y - 2, 2, 1);
    g.fillStyle = '#ffffff'; g.fillRect(x, y - 1, 2, 2);
    g.fillStyle = P[3]; g.fillRect(x, y + 1, 2, 1);
  }

  // a bot in the void: only its eyes show. Each eye is 3 × 2, the hostile red with a hot corner
  const eyes = (x, y) => {
    for (const ex of [x - 4, x + 2]) {
      g.fillStyle = RAMP.eye[2]; g.fillRect(ex, y, 3, 2);
      g.fillStyle = RAMP.eye[3]; g.fillRect(ex, y, 3, 1);
      g.fillStyle = RAMP.eye[4]; g.fillRect(ex, y, 1, 1);
    }
  };
  // the one the slug is punching through: its eyes just above the line, the hit flaring white
  // then purple round the strike, with red sparks off the bot
  {
    const [x, y] = EYE;
    eyes(x + 1, y - 7);
    g.fillStyle = P[2]; for (const [a, b] of [[-8, 0], [8, 0], [0, -6], [0, 6], [-6, -4], [6, 4], [-6, 4], [6, -4]]) g.fillRect(x + a, y + b, 1, 1);
    g.fillStyle = P[3]; g.fillRect(x - 4, y - 2, 9, 5); g.fillRect(x - 2, y - 4, 5, 9);
    g.fillStyle = P[4]; g.fillRect(x - 3, y - 2, 7, 5); g.fillRect(x - 1, y - 3, 3, 7);
    g.fillStyle = '#ffffff'; g.fillRect(x - 2, y - 1, 5, 3);
    g.fillStyle = RAMP.eye[3]; for (const [a, b] of [[-10, -3], [10, 3], [-7, 6], [8, -7], [12, -1], [4, -9]]) g.fillRect(x + a, y + b, 1, 1);
  }
  // two more, watching from the void
  eyes(22, 30);
  eyes(106, 106);

  // a flash at the muzzle
  g.fillStyle = P[3]; g.fillRect(Math.round(mx) - 2, Math.round(my) - 3, 5, 5);
  g.fillStyle = '#ffffff'; g.fillRect(Math.round(mx) - 1, Math.round(my) - 2, 3, 3);

  // the Railgun over its slug's root, backlit: one ring of deep purple round its outline
  {
    const ox = G[0] - gun.ax, oy = G[1] - gun.ay, w = gun.width, h = gun.height;
    const a = gun.getContext('2d').getImageData(0, 0, w, h).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && a[(y * w + x) * 4 + 3] > 0;
    g.fillStyle = '#34205a';
    for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++)
      if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) g.fillRect(ox + x, oy + y, 1, 1);
    g.drawImage(gun, ox, oy);
  }

  // whole-step scales of the master, and a 180 shrunk smoothly from the 1024
  const up = f => { const o = document.createElement('canvas'); o.width = o.height = N * f; const x = o.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(c, 0, 0, N * f, N * f); return o; };
  const big = up(8), mid = up(4);
  const small = document.createElement('canvas'); small.width = small.height = 180;
  { const x = small.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(big, 0, 0, 180, 180); }
  const rgba = cv => Array.from(cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data);
  return { N, master: rgba(c), big: rgba(big), mid: rgba(mid), small: rgba(small) };
}

// an opaque RGB PNG from RGBA bytes
function png(rgba, w, h) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, o = y * (w * 3 + 1) + 1 + x * 3;
    raw[o] = rgba[i]; raw[o + 1] = rgba[i + 1]; raw[o + 2] = rgba[i + 2];
  }
  const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = b => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t, b) => { const l = Buffer.alloc(4); l.writeUInt32BE(b.length); const tb = Buffer.concat([Buffer.from(t), b]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(tb)); return Buffer.concat([l, tb, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// the master as an SVG of pixel runs, one rect per run of a colour along a row
function svg(rgba, N, scale = 4) {
  const hex = i => '#' + [rgba[i], rgba[i + 1], rgba[i + 2]].map(v => v.toString(16).padStart(2, '0')).join('');
  const bg = hex(0), runs = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N;) {
    const col = hex((y * N + x) * 4); let e = x + 1;
    while (e < N && hex((y * N + e) * 4) === col) e++;
    if (col !== bg) runs.push(`<rect x="${x * scale}" y="${y * scale}" width="${(e - x) * scale}" height="${scale}" fill="${col}"/>`);
    x = e;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${N * scale} ${N * scale}" shape-rendering="crispEdges">\n<rect width="${N * scale}" height="${N * scale}" fill="${bg}"/>\n${runs.join('')}\n</svg>\n`;
}

const { chromium } = loadPlaywright();
const html = fs.readFileSync(path.join(WEB, 'index.html'), 'utf8');
const open = html.indexOf('<script>\n(() =>');
const art = html.slice(html.indexOf('(() => {', open) + 8, html.indexOf('/* ART:END */'));
const browser = await chromium.launch({ executablePath: CHROME });
try {
  const page = await browser.newPage();
  page.on('pageerror', e => console.error('page error:', e.message));
  // the page's own markup (its code reaches for a few elements before the art), minus web fonts
  await page.setContent(html.slice(0, open).replace(/<link[^>]*fonts[^>]*>/g, '') + '</body></html>');
  await page.addScriptTag({ content: `(() => {${art}\nwindow.__icon = (${scene})();\n})();` });
  const r = await page.evaluate(() => window.__icon);
  const N = r.N;
  if (PREVIEW) {
    fs.mkdirSync(PREVIEW, { recursive: true });
    fs.writeFileSync(path.join(PREVIEW, 'master.png'), png(r.master, N, N));
    fs.writeFileSync(path.join(PREVIEW, 'icon-1024.png'), png(r.big, N * 8, N * 8));
    fs.writeFileSync(path.join(PREVIEW, 'icon-180.png'), png(r.small, 180, 180));
    console.log('preview written to', PREVIEW);
  } else {
    fs.writeFileSync(APPICON, png(r.big, N * 8, N * 8));
    fs.writeFileSync(path.join(WEB, 'icon-512.png'), png(r.mid, N * 4, N * 4));
    fs.writeFileSync(path.join(WEB, 'icon-180.png'), png(r.small, 180, 180));
    fs.writeFileSync(path.join(WEB, 'icon.svg'), svg(r.master, N));
    console.log('wrote AppIcon.png (1024), icon-512.png, icon-180.png, icon.svg');
  }
} finally {
  await browser.close();
}
