// The heads-up display, drawn in the same flat, warm style as the world:
// health and hunger bars, a day clock with a sun-and-moon dial, the
// inventory, the build menu, and the title and game-over screens.

import { BUILD_COSTS, BUILD_NAMES, PLAYER, VIEW_H, VIEW_W } from './config.js';
import { canAfford, costText } from './structures.js';

function panel(ctx, x, y, w, h, alpha = 0.72) {
  ctx.fillStyle = `rgba(16, 20, 26, ${alpha})`;
  ctx.strokeStyle = 'rgba(255, 233, 168, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
}

function heart(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.85);
  ctx.bezierCurveTo(x - s * 1.15, y + s * 0.1, x - s * 0.55, y - s * 0.85, x, y - s * 0.2);
  ctx.bezierCurveTo(x + s * 0.55, y - s * 0.85, x + s * 1.15, y + s * 0.1, x, y + s * 0.85);
  ctx.fill();
}

function bar(ctx, x, y, w, h, frac, from, to) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
  if (frac > 0) {
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, from);
    grad.addColorStop(1, to);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x, y, Math.max(h, w * frac), h, h / 2);
    ctx.fill();
  }
}

function phaseName(tod) {
  if (tod < 0.07) return 'Dawn';
  if (tod < 0.48) return 'Daytime';
  if (tod < 0.6) return 'Dusk — build now';
  if (tod < 0.965) return 'Night — the wolves are out';
  return 'First light';
}

function drawStats(ctx, state) {
  const p = state.player;
  panel(ctx, 14, 14, 268, 76);
  heart(ctx, 34, 33, 9, '#ff5d6c');
  ctx.fillStyle = '#f5eeda';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('HEALTH', 50, 38);
  bar(ctx, 118, 26, 150, 13, p.health / PLAYER.maxHealth, '#d63a4a', '#ff7a5c');
  // Hunger: a little orange berry for an icon.
  ctx.fillStyle = '#ffa53a';
  ctx.beginPath();
  ctx.arc(34, 66, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7ec850';
  ctx.fillRect(32, 56, 5, 4);
  ctx.fillStyle = '#f5eeda';
  ctx.fillText('HUNGER', 50, 71);
  bar(ctx, 118, 59, 150, 13, p.hunger / PLAYER.maxHunger, '#d97c1e', '#ffc44d');
  if (p.hunger <= 0) {
    ctx.fillStyle = '#ff8a7a';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.fillText('STARVING', 224, 52);
  }
}

function drawClock(ctx, state) {
  const w = 232;
  const x = VIEW_W / 2 - w / 2;
  panel(ctx, x, 14, w, 58);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillText(`DAY ${state.day}`, VIEW_W / 2, 38);
  ctx.fillStyle = '#cfd6dd';
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillText(phaseName(state.tod), VIEW_W / 2, 57);
  // Sun-and-moon dial: a dot rides the arc across the panel's top edge.
  const t = state.tod;
  const ax = x + 18 + t * (w - 36);
  const ay = 20 - Math.sin(t * Math.PI) * 7;
  const night = t >= 0.6 || t < 0.02;
  ctx.fillStyle = night ? '#dfe8ff' : '#ffd94d';
  ctx.beginPath();
  ctx.arc(ax, ay, night ? 5 : 6.5, 0, Math.PI * 2);
  ctx.fill();
}

const ITEM_DRAW = {
  wood(ctx, x, y) {
    ctx.fillStyle = '#a9743f';
    ctx.beginPath(); ctx.roundRect(x - 13, y - 6, 26, 12, 6); ctx.fill();
    ctx.fillStyle = '#d9b878';
    ctx.beginPath(); ctx.arc(x + 10, y, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#a9743f'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(x + 10, y, 3, 0, Math.PI * 2); ctx.stroke();
  },
  stone(ctx, x, y) {
    ctx.fillStyle = '#9aa3ad';
    ctx.beginPath();
    ctx.moveTo(x - 12, y + 7); ctx.lineTo(x - 7, y - 7); ctx.lineTo(x + 5, y - 10);
    ctx.lineTo(x + 13, y + 2); ctx.lineTo(x + 8, y + 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c3ccd4';
    ctx.beginPath(); ctx.moveTo(x - 7, y - 7); ctx.lineTo(x + 5, y - 10); ctx.lineTo(x + 2, y); ctx.lineTo(x - 5, y + 1); ctx.closePath(); ctx.fill();
  },
  berry(ctx, x, y) {
    ctx.fillStyle = '#e34a5e';
    for (const [dx, dy] of [[-7, 3], [5, 4], [0, -6]]) {
      ctx.beginPath(); ctx.arc(x + dx, y + dy, 6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#7ec850';
    ctx.fillRect(x - 2, y - 14, 4, 5);
  },
  meat(ctx, x, y) {
    ctx.fillStyle = '#e58aa0';
    ctx.beginPath(); ctx.ellipse(x - 3, y, 12, 8.5, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f5eeda';
    ctx.beginPath(); ctx.arc(x + 9, y + 5, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(x + 4, y + 2, 7, 4);
  },
  feast(ctx, x, y) {
    ctx.fillStyle = '#c96a2e';
    ctx.beginPath(); ctx.ellipse(x - 2, y + 1, 13, 9, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8934a';
    ctx.beginPath(); ctx.ellipse(x - 4, y - 2, 8, 5, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1.6;
    for (const dx of [-6, 2]) {
      ctx.beginPath();
      ctx.moveTo(x + dx, y - 10);
      ctx.quadraticCurveTo(x + dx + 3, y - 14, x + dx, y - 18);
      ctx.stroke();
    }
  },
};

function drawInventory(ctx, state) {
  const items = ['wood', 'stone', 'berry', 'meat', 'feast'];
  const names = { wood: 'Wood', stone: 'Stone', berry: 'Berry', meat: 'Meat', feast: 'Feast' };
  const slot = 58;
  const gap = 8;
  const total = items.length * slot + (items.length - 1) * gap;
  const x0 = VIEW_W / 2 - total / 2;
  const y = VIEW_H - slot - 14;
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const x = x0 + i * (slot + gap);
    panel(ctx, x, y, slot, slot, 0.66);
    ITEM_DRAW[item](ctx, x + slot / 2, y + 22);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f5eeda';
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillText(String(state.player.inv[item]), x + slot / 2 + 16, y + slot - 8);
    ctx.fillStyle = '#aeb8c0';
    ctx.font = '600 9.5px system-ui, sans-serif';
    ctx.fillText(names[item].toUpperCase(), x + slot / 2 - 6, y + slot - 8);
  }
}

function drawBuildMenu(ctx, state) {
  const kinds = ['fire', 'torch', 'wall'];
  const keys = ['1', '2', '3'];
  const w = 118;
  const h = 56;
  const x0 = VIEW_W - w - 14;
  let y = VIEW_H - h - 14;
  // Drawn bottom-up: fire lowest.
  for (let i = kinds.length - 1; i >= 0; i--) {
    const kind = kinds[i];
    const selected = state.player.buildSel === kind;
    const afford = canAfford(state.player.inv, kind);
    panel(ctx, x0, y, w, h, selected ? 0.88 : 0.6);
    if (selected) {
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.roundRect(x0, y, w, h, 10); ctx.stroke();
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = afford ? '#ffe9a8' : '#8b95a1';
    ctx.font = '800 12.5px system-ui, sans-serif';
    ctx.fillText(`${keys[i]}  ${BUILD_NAMES[kind]}`, x0 + 9, y + 21);
    ctx.fillStyle = afford ? '#cfd6dd' : '#ff8a7a';
    ctx.font = '600 11.5px system-ui, sans-serif';
    ctx.fillText(costText(kind), x0 + 9, y + 39);
    ctx.fillStyle = '#aeb8c0';
    ctx.font = '600 10px system-ui, sans-serif';
    ctx.fillText(selected ? 'F: place it' : '', x0 + 9, y + 51);
    y -= h + 7;
  }
}

export function drawHUD(ctx, state) {
  drawStats(ctx, state);
  drawClock(ctx, state);
  drawInventory(ctx, state);
  drawBuildMenu(ctx, state);

  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(245, 238, 218, 0.66)';
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillText('WASD move · Space/click swing · E gather · Q eat · C cook at fire', 16, VIEW_H - 34);
  ctx.fillText('Survive the night: firelight heals you and slows the wolves.', 16, VIEW_H - 16);

  if (state.msgT > 0) {
    ctx.globalAlpha = Math.min(1, state.msgT / 0.6);
    ctx.textAlign = 'center';
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(16,14,8,0.8)';
    ctx.strokeText(state.msg, VIEW_W / 2, 104);
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(state.msg, VIEW_W / 2, 104);
    ctx.globalAlpha = 1;
  }

  if (state.bannerT > 0) {
    const a = Math.min(1, state.bannerT / 0.8);
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.font = '900 54px system-ui, sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(14,12,6,0.65)';
    const y = 210;
    ctx.strokeText(state.banner, VIEW_W / 2, y);
    ctx.fillStyle = state.bannerColor;
    ctx.fillText(state.banner, VIEW_W / 2, y);
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText(state.bannerSub, VIEW_W / 2, y + 34);
    ctx.fillStyle = '#f5eeda';
    ctx.fillText(state.bannerSub, VIEW_W / 2, y + 34);
    ctx.globalAlpha = 1;
  }
}

export function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(10, 14, 22, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.fillText('EMBERWAKE', VIEW_W / 2, 240);
  ctx.fillStyle = '#f5eeda';
  ctx.font = '600 22px system-ui, sans-serif';
  ctx.fillText('Isle of the Hollow Wolves', VIEW_W / 2, 282);
  ctx.font = '500 16.5px system-ui, sans-serif';
  ctx.fillStyle = '#cfd6dd';
  ctx.fillText('Gather by day. Build before dusk. Still be standing at dawn.', VIEW_W / 2, 336);
  ctx.fillText('WASD move · Space swing · E gather · 1/2/3 choose a build · F place · Q eat · C cook', VIEW_W / 2, 380);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '800 21px system-ui, sans-serif';
  const blink = Math.sin(state.time * 3) > -0.2;
  if (blink) ctx.fillText('Press ENTER to wash ashore', VIEW_W / 2, 448);
}

export function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(12, 8, 10, 0.68)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff8a7a';
  ctx.font = '900 58px system-ui, sans-serif';
  ctx.fillText('THE ISLE CLAIMS YOU', VIEW_W / 2, 250);
  ctx.fillStyle = '#f5eeda';
  ctx.font = '600 20px system-ui, sans-serif';
  const s = state.stats;
  ctx.fillText(
    `You survived ${state.day - 1} full ${state.day - 1 === 1 ? 'day' : 'days'} · gathered ${s.gathered} · built ${s.built} · wolves felled ${s.kills}`,
    VIEW_W / 2,
    308,
  );
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '800 19px system-ui, sans-serif';
  if (Math.sin(state.time * 3) > -0.2) ctx.fillText('Press ENTER to try again', VIEW_W / 2, 372);
}
