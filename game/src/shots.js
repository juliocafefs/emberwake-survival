// Staged scenes for the entry's screenshots. The game reads ?shot=<name>
// and sets up a real, playable position — the camp as it would stand on
// day two, the night attack it was built for — then freezes the simulation
// so the maker's browser can photograph it. Nothing here draws anything;
// it only arranges the game's own pieces.

import { CAMP_SPOT } from './world.js';
import { makeStructure } from './structures.js';
import { createWolf } from './creatures.js';

function buildCamp(state, withWalls) {
  const { x, y } = CAMP_SPOT;
  state.structures.push(makeStructure('fire', x, y + 5, 0, 1.7));
  state.structures.push(makeStructure('torch', x - 64, y - 54, 0, 4.2));
  if (withWalls) {
    state.structures.push(makeStructure('wall', x + 74, y - 46, 0.5, 2.3));
    state.structures.push(makeStructure('wall', x + 78, y + 52, -0.5, 5.9));
  }
}

function fellOneTree(state) {
  // A stump near camp: proof of gathering, left by the survivor's stick.
  let best = null;
  let bestD = Infinity;
  for (const n of state.world.nodes) {
    if (n.kind !== 'tree') continue;
    const d = Math.hypot(n.x - (CAMP_SPOT.x - 170), n.y - (CAMP_SPOT.y + 90));
    if (d < bestD) {
      bestD = d;
      best = n;
    }
  }
  if (best) {
    best.kind = 'stump';
    best.hp = Number.POSITIVE_INFINITY;
  }
}

function stageCamp(state) {
  buildCamp(state, true);
  fellOneTree(state);
  const p = state.player;
  p.x = CAMP_SPOT.x - 40;
  p.y = CAMP_SPOT.y + 18;
  p.facing = 0.5;
  p.inv = { wood: 6, stone: 4, berry: 2, meat: 1, feast: 1 };
  p.health = 100;
  p.hunger = 76;
  p.buildSel = 'wall';
  state.day = 2;
  state.tod = 0.455; // golden afternoon
}

function stageNight(state) {
  buildCamp(state, true);
  const p = state.player;
  p.x = CAMP_SPOT.x - 28;
  p.y = CAMP_SPOT.y + 2;
  p.facing = 0.15;
  p.inv = { wood: 3, stone: 1, berry: 1, meat: 0, feast: 1 };
  p.health = 63;
  p.hunger = 38;
  p.buildSel = 'torch';
  state.day = 2;
  state.tod = 0.8; // deep night
  const spots = [
    [CAMP_SPOT.x + 196, CAMP_SPOT.y - 92, 30],
    [CAMP_SPOT.x + 238, CAMP_SPOT.y + 84, 18],
    [CAMP_SPOT.x + 128, CAMP_SPOT.y + 138, 30],
  ];
  for (const [x, y, hp] of spots) {
    const wolf = createWolf(x, y, state.rng);
    wolf.hp = hp;
    wolf.facing = Math.atan2(p.y - y, p.x - x);
    state.wolves.push(wolf);
  }
}

function stageGather(state) {
  // Morning work: the survivor mid-swing on a pine, berries waiting nearby.
  let tree = null;
  let bestD = Infinity;
  for (const n of state.world.nodes) {
    if (n.kind !== 'tree') continue;
    const d = Math.hypot(n.x - 1150, n.y - 820);
    if (d < bestD) {
      bestD = d;
      tree = n;
    }
  }
  const p = state.player;
  if (tree) {
    tree.hp = 2; // two swings in, one to go
    p.x = tree.x - 58;
    p.y = tree.y + 8;
    p.facing = Math.atan2(tree.y - p.y, tree.x - p.x);
    p.swingT = 0.11;
    state.particles.burst(tree.x - 8, tree.y - 30, '#a9743f', 9, 120);
    state.particles.addText(tree.x, tree.y - 84, '+1 Wood', '#ffe9a8');
  }
  p.inv = { wood: 4, stone: 0, berry: 2, meat: 0, feast: 0 };
  p.health = 100;
  p.hunger = 88;
  state.day = 1;
  state.tod = 0.16; // morning
}

function stageDawn(state) {
  buildCamp(state, true);
  const p = state.player;
  p.x = CAMP_SPOT.x - 46;
  p.y = CAMP_SPOT.y + 26;
  p.facing = 0.9;
  p.inv = { wood: 2, stone: 2, berry: 1, meat: 0, feast: 2 };
  p.health = 82;
  p.hunger = 57;
  state.day = 3;
  state.tod = 0.035; // sunrise
  state.banner = 'DAY 3';
  state.bannerSub = 'You are still standing';
  state.bannerColor = '#ffd94d';
  state.bannerT = 999;
  const wolf = createWolf(CAMP_SPOT.x + 420, CAMP_SPOT.y - 190, state.rng);
  wolf.state = 'flee';
  wolf.facing = Math.atan2(wolf.y - 1000, wolf.x - 1400);
  state.wolves.push(wolf);
}

export function applyShot(state, name) {
  state.mode = 'play';
  state.frozen = true;
  if (name === 'night') stageNight(state);
  else if (name === 'gather') stageGather(state);
  else if (name === 'dawn') stageDawn(state);
  else stageCamp(state);
  // The camera centres on the survivor in every scene.
  state.cam.x = Math.max(0, Math.min(2800 - 1280, state.player.x - 640));
  state.cam.y = Math.max(0, Math.min(2000 - 720, state.player.y - 360));
}
