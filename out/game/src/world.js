// The island: one seeded generation pass scatters trees, rocks and berry
// bushes over the grass, keeping a clearing where the survivor makes camp.
// Nodes are the gathering targets — chop, mine and pick them for resources.

import { ISLAND, NODE_YIELD, WORLD_H, WORLD_W } from './config.js';
import { islandFactor, randRange } from './random.js';

export const CAMP_SPOT = { x: 1500, y: 1100 };

export class World {
  constructor(rng) {
    this.nodes = [];
    this.decor = [];
    const placed = [];

    const clearOfCamp = (x, y, r) => Math.hypot(x - CAMP_SPOT.x, y - CAMP_SPOT.y) > r;
    const spaced = (x, y, gap) => placed.every((p) => Math.hypot(p.x - x, p.y - y) > gap);

    const scatter = (kind, count, gap, campClear) => {
      let tries = 0;
      let made = 0;
      while (made < count && tries < count * 30) {
        tries++;
        const x = randRange(rng, 90, WORLD_W - 90);
        const y = randRange(rng, 90, WORLD_H - 90);
        if (islandFactor(x, y, ISLAND) > 0.9) continue;
        if (!clearOfCamp(x, y, campClear)) continue;
        if (!spaced(x, y, gap)) continue;
        const node = {
          kind,
          x,
          y,
          hp: NODE_YIELD[kind].hp,
          maxHp: NODE_YIELD[kind].hp,
          phase: rng() * Math.PI * 2,
          scale: randRange(rng, 0.85, 1.2),
          berries: kind === 'bush' ? 2 : 0,
          regrowT: 0,
          dead: false,
        };
        this.nodes.push(node);
        placed.push(node);
        made++;
      }
    };

    scatter('tree', 95, 52, 170);
    scatter('rock', 26, 70, 150);
    scatter('bush', 30, 64, 130);

    // Ground dressing: grass tufts, pebbles and little shore flowers.
    for (let i = 0; i < 420; i++) {
      const x = randRange(rng, 40, WORLD_W - 40);
      const y = randRange(rng, 40, WORLD_H - 40);
      const f = islandFactor(x, y, ISLAND);
      if (f > 0.97) continue;
      const roll = rng();
      this.decor.push({
        x,
        y,
        kind: roll < 0.72 ? 'grass' : roll < 0.9 ? 'pebble' : 'flower',
        phase: rng() * Math.PI * 2,
        scale: randRange(rng, 0.7, 1.3),
        hue: Math.floor(randRange(rng, 0, 3)),
      });
    }
  }

  update(dt) {
    for (const node of this.nodes) {
      if (node.hitT > 0) node.hitT = Math.max(0, node.hitT - dt);
      if (node.kind === 'bush' && node.berries === 0 && !node.dead) {
        node.regrowT -= dt;
        if (node.regrowT <= 0) node.berries = 2;
      }
    }
  }

  // The closest living node to a point, optionally of given kinds.
  nearestNode(x, y, maxDist, kinds = null) {
    let best = null;
    let bestD = maxDist;
    for (const node of this.nodes) {
      if (node.dead) continue;
      if (kinds && !kinds.includes(node.kind)) continue;
      if (node.kind === 'bush' && node.berries === 0) continue;
      const d = Math.hypot(node.x - x, node.y - y);
      if (d < bestD) {
        bestD = d;
        best = node;
      }
    }
    return best;
  }
}
