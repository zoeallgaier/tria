// Draws icons/daily-box.png, the daily's face: Mini City's own suggestion box
// (suggestO in games/triacity/index.html), on the square's own stone.
//
//   python3 -m http.server 8791 --bind 127.0.0.1     # the repo, in another shell
//   node gen-daily-box.js
//
// Run it again after changing suggestO. Three squares side by side, N art
// pixels each, for .daily-box-art's layers in css/app.css: the box on its
// ground, the slip, and what of the box stands in front of the slip (so a
// press can post the slip). Needs Playwright.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const N = 69;        // across the disc: 46 CSS px, two device pixels an art pixel on a 3x phone
const FOOT = 45;     // the row the box's middle stands on
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto('http://localhost:8791/games/triacity/index.html?dev&demo');
  await p.waitForFunction(() => window.TC && TC.suggestO, null, { timeout: 30000 });
  const url = await p.evaluate(({ N, FOOT }) => {
    const box = { u0: -16, u1: 16, v0: -16, v1: 16, z1: 40 };
    const SLOT = 26, O = TC.suggestO;
    const draw = (m) => {
      const s = TC.renderI(m, box), c = document.createElement('canvas');
      c.width = c.height = N;
      c.getContext('2d').drawImage(s, Math.floor(N / 2) - s.ax, FOOT - s.ay);
      return c;
    };
    const whole = draw(O), bare = draw((x, y, z) => z < SLOT ? O(x, y, z) : null);
    // the slip by itself, and as deep again below the slot
    const slip = draw((x, y, z) => z >= SLOT ? O(x, y, z) : z > SLOT - 8 ? O(x, y, SLOT + 0.5) : null);
    const px = (c) => c.getContext('2d').getImageData(0, 0, N, N);
    const W = px(whole), B = px(bare), S = px(slip);
    // in each column the slip stands in, what is under its last row in view is in front of it
    const front = document.createElement('canvas'); front.width = front.height = N;
    const F = new ImageData(N, N);
    for (let x = 0; x < N; x++) {
      let last = -1, any = false;
      for (let y = 0; y < N; y++) {
        const i = (y * N + x) * 4;
        if (S.data[i + 3]) any = true;
        if (W.data[i + 3] && (!B.data[i + 3] || [0, 1, 2].some(k => W.data[i + k] !== B.data[i + k]))) last = y;
      }
      if (!any) continue;
      for (let y = last + 1; y < N; y++) for (let k = 0; k < 4; k++) F.data[(y * N + x) * 4 + k] = B.data[(y * N + x) * 4 + k];
    }
    front.getContext('2d').putImageData(F, 0, 0);

    const out = document.createElement('canvas'); out.width = N * 3; out.height = N;
    const g = out.getContext('2d'), GC = TC.GC;
    // the square's stone: two to one, its rings running past
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const X = x - N / 2, Y = (y - FOOT) * 2, u = (Y + X) / 2 + 108, v = (Y - X) / 2 + 28, d = Math.hypot(u, v);
      const ring = Math.floor((d - 64) / 28), a = (Math.atan2(v, u) + Math.PI * 2) % (Math.PI * 2);
      g.fillStyle = ((d - 64) % 28 + 28) % 28 < 1.2 ? GC.promJ : (Math.floor(a * (4 + ring * 2) / Math.PI) + ring) % 2 ? GC.paveLit : GC.plaza;
      g.fillRect(x, y, 1, 1);
    }
    g.save(); g.globalAlpha = 0.22; g.fillStyle = '#0a2a30';
    g.beginPath(); g.ellipse(N / 2 + 9, FOOT, 24, 12, 0, 0, Math.PI * 2); g.fill(); g.restore();
    g.drawImage(bare, 0, 0);
    g.drawImage(slip, N, 0);
    g.drawImage(front, N * 2, 0);
    return out.toDataURL('image/png');
  }, { N, FOOT });
  const file = path.join(__dirname, 'icons', 'daily-box.png');
  fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
  console.log('wrote', file);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
