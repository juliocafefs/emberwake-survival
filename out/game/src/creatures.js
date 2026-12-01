// The Hollow Wolves: the island's threat. They slide out of the treeline
// when night falls, circle in the dark, and rush the survivor — but they
// shy from campfire light and cannot pass a built wall. At dawn they run
// for the shore and are gone.

import { ISLAND, WOLF } from './config.js';
import { islandFactor, randRange } from './random.js';
import { collideWalls, inFireWard } from './structures.js';
import { sfx } from './audio.js';

export function createWolf(x, y, rng) {
  return {
    x,
    y,
    radius: 17,
    hp: WOLF.health,
    speed: WOLF.baseSpeed * randRange(rng, 0.9, 1.18),
    biteCd: randRange(rng, 0.2, 0.8),
    wob: rng() * Math.PI * 2,
    facing: 0,
    state: 'hunt',
    hurtT: 0,
    dead: false,
  };
}

function spawnPoint(rng) {
  // A point just inside the island's edge, at a random bearing.
  const a = rng() * Math.PI * 2;
  return {
    x: ISLAND.cx + Math.cos(a) * ISLAND.rx * 0.93,
    y: ISLAND.cy + Math.sin(a) * ISLAND.ry * 0.93,
  };
}

export function isNight(tod) {
  return tod >= 0.585 && tod < 0.965;
}

export function updateWolves(state, dt) {
  const { player, rng } = state;

  // Spawning: only in the dark, capped by how deep the run has gone.
  if (isNight(state.tod) && state.mode === 'play') {
    state.spawnT -= dt;
    const cap = 2 + state.day;
    if (state.spawnT <= 0 && state.wolves.length < cap) {
      state.spawnT = WOLF.spawnEvery * randRange(rng, 0.75, 1.25);
      const p = spawnPoint(rng);
      state.wolves.push(createWolf(p.x, p.y, rng));
      if (state.wolves.length === 1) sfx.howl();
    }
  }

  const dawnFleeing = state.tod >= 0.965 || state.tod < 0.07;

  for (const wolf of state.wolves) {
    wolf.biteCd -= dt;
    wolf.hurtT = Math.max(0, wolf.hurtT - dt);
    wolf.wob += dt * 9;

    let tx;
    let ty;
    let speed = wolf.speed;
    if (dawnFleeing || wolf.state === 'flee') {
      wolf.state = 'flee';
      // Run outward, away from the island's heart, and vanish at the shore.
      const dx = wolf.x - ISLAND.cx;
      const dy = wolf.y - ISLAND.cy;
      const d = Math.hypot(dx, dy) || 1;
      tx = wolf.x + (dx / d) * 100;
      ty = wolf.y + (dy / d) * 100;
      speed *= 1.35;
      if (islandFactor(wolf.x, wolf.y, ISLAND) > 0.99) wolf.dead = true;
    } else {
      tx = player.x;
      ty = player.y;
      // Firelight is a wall of its own kind: inside a campfire's ward a wolf
      // creeps at a third of its pace, giving the survivor room to fight.
      if (inFireWard(state.structures, wolf.x, wolf.y)) speed *= 0.34;
    }

    const dx = tx - wolf.x;
    const dy = ty - wolf.y;
    const dist = Math.hypot(dx, dy) || 1;
    wolf.facing = Math.atan2(dy, dx);
    if (dist > 26) {
      wolf.x += (dx / dist) * speed * dt;
      wolf.y += (dy / dist) * speed * dt;
    }
    collideWalls(state.structures, wolf);

    // The bite.
    if (wolf.state === 'hunt' && state.mode === 'play') {
      const dp = Math.hypot(player.x - wolf.x, player.y - wolf.y);
      if (dp < WOLF.biteRange && wolf.biteCd <= 0) {
        wolf.biteCd = WOLF.biteCooldown;
        state.hurtPlayer(WOLF.biteDamage, wolf.x, wolf.y);
      }
    }
  }

  state.wolves = state.wolves.filter((w) => !w.dead);
}
