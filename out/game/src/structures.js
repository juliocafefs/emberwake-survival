// Things the survivor builds: campfires (light, healing, cooking), torches
// (a smaller, cheaper light) and walls (a hard stop for wolves). Building
// is how gathered wood and stone answer the night.

import { BUILD_COSTS, FIRE, TORCH } from './config.js';

export function canAfford(inv, kind) {
  const cost = BUILD_COSTS[kind];
  return Object.entries(cost).every(([item, n]) => (inv[item] ?? 0) >= n);
}

export function payCost(inv, kind) {
  for (const [item, n] of Object.entries(BUILD_COSTS[kind])) inv[item] -= n;
}

export function costText(kind) {
  return Object.entries(BUILD_COSTS[kind])
    .map(([item, n]) => `${n} ${item}`)
    .join(' + ');
}

export function makeStructure(kind, x, y, angle, seed) {
  return {
    kind,
    x,
    y,
    angle,
    hp: kind === 'wall' ? 70 : Number.POSITIVE_INFINITY,
    seed,
    born: 0,
  };
}

// Light radius a structure throws, 0 for walls.
export function lightRadius(s) {
  if (s.kind === 'fire') return FIRE.lightRadius;
  if (s.kind === 'torch') return TORCH.lightRadius;
  return 0;
}

export function nearestFire(structures, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const s of structures) {
    if (s.kind !== 'fire') continue;
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
}

// Is this point inside any campfire's ward, where wolves slow and shy away?
export function inFireWard(structures, x, y) {
  for (const s of structures) {
    if (s.kind !== 'fire') continue;
    if (Math.hypot(s.x - x, s.y - y) < FIRE.wardRadius) return true;
  }
  return false;
}

// Push a circle (the player, a wolf) out of every wall it overlaps.
export function collideWalls(structures, body) {
  for (const s of structures) {
    if (s.kind !== 'wall') continue;
    const dx = body.x - s.x;
    const dy = body.y - s.y;
    const d = Math.hypot(dx, dy);
    const min = 24 + body.radius;
    if (d > 0.001 && d < min) {
      body.x = s.x + (dx / d) * min;
      body.y = s.y + (dy / d) * min;
    }
  }
}
