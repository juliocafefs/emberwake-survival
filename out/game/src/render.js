// Rendering: the island from above — water, sand, grass, trees and rocks,
// the survivor and the wolves — then the day-night light laid over it all:
// a darkness sheet with warm holes cut where firelight falls.

import { FIRE, ISLAND, TORCH, VIEW_H, VIEW_W, WORLD_H, WORLD_W } from './config.js';
import { lightRadius } from './structures.js';
import { mulberry32 } from './random.js';

// 0 in full day, up to 1 in deep night.
export function darkness(tod) {
  const ramp = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  if (tod < 0.48) return 0;
  if (tod < 0.62) return ramp(0.48, 0.62, tod);
  if (tod < 0.94) return 1;
  return 1 - ramp(0.94, 1.0, tod); // first light: back to 0 as the cycle wraps
}

// Warm colour wash at dawn and dusk, 0..1.
export function golden(tod) {
  if (tod < 0.1) return 1 - tod / 0.1;
  if (tod > 0.44 && tod < 0.64) return 1 - Math.abs(tod - 0.54) / 0.1;
  return 0;
}

const lightCanvas = document.createElement('canvas');
lightCanvas.width = VIEW_W;
lightCanvas.height = VIEW_H;

// Fixed meadow patches, the same every frame and every island.
const patchRng = mulberry32(99);
const patches = Array.from({ length: 16 }, () => ({
  x: 300 + patchRng() * (WORLD_W - 600),
  y: 260 + patchRng() * (WORLD_H - 520),
  rx: 130 + patchRng() * 220,
  ry: 80 + patchRng() * 130,
  tone: patchRng(),
}));

function drawWater(ctx, state) {
  ctx.fillStyle = '#17485c';
  ctx.fillRect(state.cam.x - 40, state.cam.y - 40, VIEW_W + 80, VIEW_H + 80);
  ctx.strokeStyle = 'rgba(140, 210, 225, 0.16)';
  ctx.lineWidth = 3;
  const off = (state.time * 22) % 90;
  ctx.beginPath();
  for (let y = -90 + off; y < VIEW_H + 120; y += 90) {
    for (let x = -40; x < VIEW_W + 40; x += 90) {
      ctx.moveTo(state.cam.x + x, state.cam.y + y);
      ctx.quadraticCurveTo(state.cam.x + x + 22, state.cam.y + y - 7, state.cam.x + x + 45, state.cam.y + y);
    }
  }
  ctx.stroke();
}

function drawIsland(ctx, state) {
  // Sand rim, then grass.
  ctx.fillStyle = '#d9b878';
  ctx.beginPath();
  ctx.ellipse(ISLAND.cx, ISLAND.cy, ISLAND.rx, ISLAND.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#79a84e';
  ctx.beginPath();
  ctx.ellipse(ISLAND.cx, ISLAND.cy, ISLAND.rx * 0.945, ISLAND.ry * 0.93, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const p of patches) {
    ctx.fillStyle = p.tone < 0.5 ? 'rgba(94, 143, 62, 0.5)' : 'rgba(146, 184, 92, 0.45)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Shore foam: a pale ring that breathes with the time.
  ctx.strokeStyle = 'rgba(240, 250, 250, 0.35)';
  ctx.lineWidth = 5 + Math.sin(state.time * 1.4) * 1.6;
  ctx.beginPath();
  ctx.ellipse(ISLAND.cx, ISLAND.cy, ISLAND.rx + 7, ISLAND.ry + 7, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawDecor(ctx, d, time) {
  if (d.kind === 'grass') {
    ctx.strokeStyle = '#5d8f3e';
    ctx.lineWidth = 2;
    const sway = Math.sin(time * 1.6 + d.phase) * 1.6;
    ctx.beginPath();
    for (const dx of [-4, 0, 4]) {
      ctx.moveTo(d.x + dx, d.y);
      ctx.lineTo(d.x + dx + sway, d.y - 8 * d.scale);
    }
    ctx.stroke();
  } else if (d.kind === 'pebble') {
    ctx.fillStyle = '#a8b0a0';
    ctx.beginPath();
    ctx.ellipse(d.x, d.y, 4.5 * d.scale, 3 * d.scale, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const colors = ['#ff8fb2', '#ffd94d', '#c39bff'];
    ctx.fillStyle = colors[d.hue];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(d.x + Math.cos(a) * 3.4, d.y + Math.sin(a) * 3.4, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.arc(d.x, d.y, 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function shadow(ctx, x, y, r) {
  ctx.fillStyle = 'rgba(20, 40, 20, 0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawTree(ctx, n, time) {
  const shake = n.hitT > 0 ? Math.sin(time * 70) * 2.2 : 0;
  const sway = Math.sin(time * 1.25 + n.phase) * 2;
  shadow(ctx, n.x, n.y + 4, 22 * n.scale);
  ctx.fillStyle = '#7c5a33';
  ctx.fillRect(n.x - 4.5 * n.scale + shake, n.y - 16 * n.scale, 9 * n.scale, 20 * n.scale);
  const greens = ['#3f7a34', '#4c8a3c', '#5da047'];
  const blobs = [[0, -38, 27], [-19, -26, 20], [19, -27, 21]];
  blobs.forEach(([dx, dy, r], i) => {
    ctx.fillStyle = greens[i];
    ctx.beginPath();
    ctx.arc(n.x + (dx + sway) * n.scale, n.y + dy * n.scale, r * n.scale, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = 'rgba(255,255,220,0.20)';
  ctx.beginPath();
  ctx.arc(n.x + (sway - 8) * n.scale, n.y - 46 * n.scale, 9 * n.scale, 0, Math.PI * 2);
  ctx.fill();
  if (n.hp < n.maxHp) miniBar(ctx, n.x, n.y - 74 * n.scale, n.hp / n.maxHp, '#ffd94d');
}

function drawRock(ctx, n, time) {
  const shake = n.hitT > 0 ? Math.sin(time * 70) * 1.8 : 0;
  shadow(ctx, n.x, n.y + 4, 20 * n.scale);
  ctx.fillStyle = '#8b95a1';
  ctx.beginPath();
  ctx.moveTo(n.x - 20 * n.scale + shake, n.y + 4);
  ctx.lineTo(n.x - 12 * n.scale + shake, n.y - 15 * n.scale);
  ctx.lineTo(n.x + 4 * n.scale + shake, n.y - 21 * n.scale);
  ctx.lineTo(n.x + 19 * n.scale + shake, n.y - 4 * n.scale);
  ctx.lineTo(n.x + 13 * n.scale + shake, n.y + 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#aeb8c2';
  ctx.beginPath();
  ctx.moveTo(n.x - 12 * n.scale + shake, n.y - 15 * n.scale);
  ctx.lineTo(n.x + 4 * n.scale + shake, n.y - 21 * n.scale);
  ctx.lineTo(n.x + 2 * n.scale + shake, n.y - 4 * n.scale);
  ctx.lineTo(n.x - 8 * n.scale + shake, n.y - 2 * n.scale);
  ctx.closePath();
  ctx.fill();
  if (n.hp < n.maxHp) miniBar(ctx, n.x, n.y - 34 * n.scale, n.hp / n.maxHp, '#ffd94d');
}

function drawBush(ctx, n, time) {
  const sway = Math.sin(time * 1.5 + n.phase) * 1.4;
  shadow(ctx, n.x, n.y + 3, 17 * n.scale);
  ctx.fillStyle = n.berries > 0 ? '#3c7031' : '#55703c';
  for (const [dx, dy, r] of [[0, -10, 15], [-12, -5, 11], [12, -5, 11]]) {
    ctx.beginPath();
    ctx.arc(n.x + (dx + sway) * n.scale, n.y + dy * n.scale, r * n.scale, 0, Math.PI * 2);
    ctx.fill();
  }
  if (n.berries > 0) {
    ctx.fillStyle = '#e34a5e';
    for (const [dx, dy] of [[-8, -12], [6, -16], [11, -6], [-2, -7]]) {
      ctx.beginPath();
      ctx.arc(n.x + (dx + sway) * n.scale, n.y + dy * n.scale, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawStump(ctx, n) {
  shadow(ctx, n.x, n.y + 3, 13);
  ctx.fillStyle = '#8a653c';
  ctx.fillRect(n.x - 8, n.y - 8, 16, 11);
  ctx.fillStyle = '#d9b878';
  ctx.beginPath();
  ctx.ellipse(n.x, n.y - 8, 8, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();
}

function miniBar(ctx, x, y, frac, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(x - 16, y, 32, 5);
  ctx.fillStyle = color;
  ctx.fillRect(x - 16, y, 32 * frac, 5);
}

function drawFlame(ctx, x, y, s, time, seed) {
  const flick = 1 + Math.sin(time * 12 + seed * 7) * 0.13 + Math.sin(time * 23 + seed * 3) * 0.07;
  const layers = [
    ['#ff7847', 15],
    ['#ffb347', 10.5],
    ['#ffe9a8', 6],
  ];
  for (const [color, r] of layers) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.62 * s, y);
    ctx.quadraticCurveTo(x - r * 0.5 * s, y - r * 1.15 * s * flick, x, y - r * 1.9 * s * flick);
    ctx.quadraticCurveTo(x + r * 0.5 * s, y - r * 1.15 * s * flick, x + r * 0.62 * s, y);
    ctx.closePath();
    ctx.fill();
  }
}

function drawStructure(ctx, s, time) {
  if (s.kind === 'fire') {
    // Warm pool of light on the grass, under everything else.
    const g = ctx.createRadialGradient(s.x, s.y, 8, s.x, s.y, FIRE.lightRadius);
    g.addColorStop(0, 'rgba(255, 150, 60, 0.30)');
    g.addColorStop(1, 'rgba(255, 150, 60, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(s.x - FIRE.lightRadius, s.y - FIRE.lightRadius, FIRE.lightRadius * 2, FIRE.lightRadius * 2);
    shadow(ctx, s.x, s.y + 5, 24);
    ctx.fillStyle = '#8b95a1';
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + s.seed;
      ctx.beginPath();
      ctx.arc(s.x + Math.cos(a) * 17, s.y + Math.sin(a) * 10, 4.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#7c5a33';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(s.x - 11, s.y + 5); ctx.lineTo(s.x + 10, s.y - 4);
    ctx.moveTo(s.x - 10, s.y - 4); ctx.lineTo(s.x + 11, s.y + 5);
    ctx.stroke();
    drawFlame(ctx, s.x, s.y + 2, 1, time, s.seed);
  } else if (s.kind === 'torch') {
    const g = ctx.createRadialGradient(s.x, s.y - 16, 4, s.x, s.y - 16, TORCH.lightRadius);
    g.addColorStop(0, 'rgba(255, 160, 70, 0.26)');
    g.addColorStop(1, 'rgba(255, 160, 70, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(s.x - TORCH.lightRadius, s.y - 16 - TORCH.lightRadius, TORCH.lightRadius * 2, TORCH.lightRadius * 2);
    ctx.strokeStyle = '#7c5a33';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y + 8);
    ctx.lineTo(s.x, s.y - 18);
    ctx.stroke();
    drawFlame(ctx, s.x, s.y - 16, 0.55, time, s.seed);
  } else if (s.kind === 'wall') {
    shadow(ctx, s.x, s.y + 6, 26);
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle);
    ctx.fillStyle = '#a9743f';
    ctx.beginPath(); ctx.roundRect(-29, -10, 58, 20, 4); ctx.fill();
    ctx.strokeStyle = '#7c5a33';
    ctx.lineWidth = 2;
    for (const dy of [-3.5, 3.5]) {
      ctx.beginPath(); ctx.moveTo(-29, dy); ctx.lineTo(29, dy); ctx.stroke();
    }
    ctx.fillStyle = '#8a653c';
    ctx.fillRect(-27, -13, 7, 26);
    ctx.fillRect(20, -13, 7, 26);
    ctx.restore();
    if (s.hp < 70) miniBar(ctx, s.x, s.y - 26, s.hp / 70, '#ffd94d');
  }
}

function drawWolf(ctx, w, time) {
  shadow(ctx, w.x, w.y + 6, 20);
  const flash = w.hurtT > 0.08;
  const body = flash ? '#cfd6dd' : '#454e5e';
  const dark = flash ? '#aeb8c0' : '#333b48';
  ctx.save();
  ctx.translate(w.x, w.y);
  ctx.rotate(w.facing);
  // Tail and legs.
  ctx.strokeStyle = dark;
  ctx.lineWidth = 4;
  const stride = Math.sin(w.wob) * 5;
  ctx.beginPath();
  ctx.moveTo(-14, 0); ctx.lineTo(-24, -4 + stride * 0.4);
  for (const [lx, ly] of [[-9, 9], [9, 9], [-9, -9], [9, -9]]) {
    ctx.moveTo(lx, ly * 0.6);
    ctx.lineTo(lx + stride * (ly > 0 ? 1 : -1), ly + 7);
  }
  ctx.stroke();
  // Body and head.
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(0, 0, 19, 11.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(17, -2, 9.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(22, -4); ctx.lineTo(31, -1.5); ctx.lineTo(22, 1.5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = dark;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(12, s * 6 - 2);
    ctx.lineTo(15, s * 12 - 2);
    ctx.lineTo(19, s * 6 - 2);
    ctx.closePath(); ctx.fill();
  }
  // Amber eyes, the thing you see first at night.
  ctx.fillStyle = '#ffb347';
  ctx.beginPath(); ctx.arc(20, -5, 1.9, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(20, 1.5, 1.9, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (w.hp < 30) miniBar(ctx, w.x, w.y - 26, w.hp / 30, '#ff8a7a');
}

function drawPlayer(ctx, p, time) {
  shadow(ctx, p.x, p.y + 6, 17);
  const bob = p.moving ? Math.abs(Math.sin(p.walkWob)) * 2.4 : 0;
  ctx.save();
  ctx.translate(p.x, p.y - bob);
  // Legs.
  ctx.fillStyle = '#4a3a2c';
  const stride = p.moving ? Math.sin(p.walkWob) * 6 : 0;
  ctx.fillRect(-8 + stride * 0.5, 6, 6, 10);
  ctx.fillRect(2 - stride * 0.5, 6, 6, 10);
  // Coat.
  ctx.fillStyle = p.hurtT > 0.12 ? '#c65b4e' : '#2e7f86';
  ctx.beginPath(); ctx.roundRect(-11, -10, 22, 19, 7); ctx.fill();
  // Scarf.
  ctx.fillStyle = '#e34a5e';
  ctx.beginPath();
  ctx.moveTo(-8, -9); ctx.lineTo(8, -9); ctx.lineTo(2 + Math.sin(time * 6) * 2, 0); ctx.lineTo(-4, -1);
  ctx.closePath(); ctx.fill();
  // Head and hair.
  ctx.fillStyle = '#f0c297';
  ctx.beginPath(); ctx.arc(0, -17, 8.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a3a22';
  ctx.beginPath(); ctx.arc(0, -19.5, 8.4, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(-8.4, -20, 16.8, 3.4);
  ctx.restore();

  // The stick: rests angled, sweeps through an arc when swung.
  const swingP = p.swingT > 0 ? 1 - p.swingT / 0.22 : 0;
  const sweep = p.swingT > 0 ? -2.1 * swingP + 0.9 : 0.55;
  const a = p.facing + sweep;
  const hx = p.x + Math.cos(p.facing) * 10;
  const hy = p.y - bob + Math.sin(p.facing) * 10 + 2;
  ctx.strokeStyle = '#8a653c';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(hx + Math.cos(a) * 30, hy + Math.sin(a) * 30);
  ctx.stroke();
  ctx.lineCap = 'butt';
}

function drawLighting(ctx, state) {
  const dark = darkness(state.tod);
  if (dark <= 0.01) return;
  const lctx = lightCanvas.getContext('2d');
  lctx.clearRect(0, 0, VIEW_W, VIEW_H);
  lctx.globalCompositeOperation = 'source-over';
  lctx.fillStyle = `rgba(8, 11, 38, ${0.9 * dark})`;
  lctx.fillRect(0, 0, VIEW_W, VIEW_H);
  lctx.globalCompositeOperation = 'destination-out';
  const cut = (x, y, r, strength) => {
    const sx = x - state.cam.x;
    const sy = y - state.cam.y;
    if (sx < -r || sy < -r || sx > VIEW_W + r || sy > VIEW_H + r) return;
    const g = lctx.createRadialGradient(sx, sy, 4, sx, sy, r);
    g.addColorStop(0, `rgba(0,0,0,${strength})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = g;
    lctx.fillRect(sx - r, sy - r, r * 2, r * 2);
  };
  for (const s of state.structures) {
    const r = lightRadius(s);
    if (r > 0) cut(s.x, s.y, r * (1 + Math.sin(state.time * 11 + s.seed * 9) * 0.03), 0.96);
  }
  cut(state.player.x, state.player.y, 76, 0.55);
  ctx.drawImage(lightCanvas, 0, 0);

  // Fireflies in the dark.
  if (dark > 0.45) {
    ctx.fillStyle = '#c8ff9a';
    for (let i = 0; i < 22; i++) {
      const fx = ((i * 173.3 + Math.sin(state.time * 0.4 + i * 2.1) * 26) % (VIEW_W + 40)) - 20;
      const fy = ((i * 97.7 + Math.cos(state.time * 0.3 + i * 1.7) * 20) % (VIEW_H + 40)) - 20;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(state.time * 1.3 + i * 2.7));
      ctx.globalAlpha = 0.5 * tw * dark;
      ctx.beginPath();
      ctx.arc(fx, fy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

export function render(ctx, state) {
  const { cam } = state;
  ctx.save();
  drawWater(ctx, state);
  ctx.translate(-cam.x, -cam.y);
  drawIsland(ctx, state);
  for (const d of state.world.decor) drawDecor(ctx, d, state.time);

  // Everything that stands on the island, far-to-near by foot line.
  const drawables = [];
  for (const n of state.world.nodes) {
    if (n.dead) continue;
    drawables.push({
      y: n.y,
      draw: () =>
        n.kind === 'tree' ? drawTree(ctx, n, state.time)
        : n.kind === 'rock' ? drawRock(ctx, n, state.time)
        : n.kind === 'bush' ? drawBush(ctx, n, state.time)
        : drawStump(ctx, n),
    });
  }
  for (const s of state.structures) drawables.push({ y: s.y, draw: () => drawStructure(ctx, s, state.time) });
  for (const w of state.wolves) drawables.push({ y: w.y, draw: () => drawWolf(ctx, w, state.time) });
  drawables.push({ y: state.player.y, draw: () => drawPlayer(ctx, state.player, state.time) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();

  state.particles.draw(ctx);
  ctx.restore();

  const g = golden(state.tod);
  if (g > 0.02) {
    ctx.fillStyle = `rgba(255, 116, 44, ${0.13 * g})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  drawLighting(ctx, state);

  // In the dark, a wolf is its eyes: two amber points that stay visible
  // after the light sheet goes down, so the threat reads before it arrives.
  if (darkness(state.tod) > 0.3) {
    ctx.fillStyle = '#ffb347';
    for (const w of state.wolves) {
      const hx = w.x + Math.cos(w.facing) * 19 - cam.x;
      const hy = w.y + Math.sin(w.facing) * 19 - 2 - cam.y;
      const px = -Math.sin(w.facing) * 3.6;
      const py = Math.cos(w.facing) * 3.6;
      ctx.beginPath(); ctx.arc(hx + px, hy + py, 2.1, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(hx - px, hy - py, 2.1, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Hurt pulse and the standing vignette.
  if (state.mode === 'play' && state.player.health < 30) {
    const a = 0.16 + 0.1 * Math.sin(state.time * 5);
    const grad = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.36, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.78);
    grad.addColorStop(0, 'rgba(180,20,30,0)');
    grad.addColorStop(1, `rgba(180,20,30,${a})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  const vg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.52, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.20)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}
