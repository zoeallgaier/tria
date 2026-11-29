// THE GAMES' TILE: the 2:1 isometric plinth every piece in the games stands on (CyberDefense's
// tool plates, the Mini Games field), as pixel art for the games splash. node gen-game-tile.mjs
import { writeFileSync } from 'fs';
const W = 32, H = 16, D = 4, K = '#0a0708';
const TOP = '#282121', LEDGE = '#524641', LEFT = '#1a1516', RIGHT = '#171313'; // the plinth's hover set (RAMP.slab, .asph)
const hw = (y) => y < 8 ? 2 * (y + 1) : 2 * (H - y);
const inTop = (x, y) => y >= 0 && y < H && Math.abs(x + 0.5 - W / 2) <= hw(y);
const solid = (x, y) => { for (let d = 0; d <= D; d++) if (inTop(x, y - d)) return true; return false; };
let rects = '';
for (let y = 0; y < H + D; y++) for (let x = 0; x < W; x++) {
  if (!solid(x, y)) continue;
  const edge = !solid(x - 1, y) || !solid(x + 1, y) || !solid(x, y - 1) || !solid(x, y + 1);
  let c = edge ? K : inTop(x, y) ? (!inTop(x, y - 1) || !inTop(x, y - 2) && y < 8 ? LEDGE : TOP) : x < W / 2 ? LEFT : RIGHT;
  if (!edge && inTop(x, y) && y >= 8 && !inTop(x, y + 1)) c = K;   // the top's lower rim, its seam with the faces
  rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${c}"/>`;
}
writeFileSync('games/plots/tile.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H + D}" width="${W}" height="${H + D}" shape-rendering="crispEdges">${rects}</svg>\n`);
console.log('games/plots/tile.svg');
