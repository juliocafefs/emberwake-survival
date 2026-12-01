// The survivor: movement, health and hunger, the stick swing that gathers
// and fights, eating, cooking and placing builds. All player rules live
// here; rendering only reads the result.

import { BUILD_NAMES, FOODS, ISLAND, NODE_YIELD, PLAYER } from './config.js';
import { down, input, pressed } from './input.js';
import { canAfford, costText, makeStructure, nearestFire, payCost, collideWalls } from './structures.js';
import { islandFactor } from './random.js';
import { sfx } from './audio.js';

export function createPlayer(x, y) {
  return {
    x,
    y,
    radius: PLAYER.radius,
    facing: -Math.PI / 2,
    health: PLAYER.maxHealth,
    hunger: PLAYER.maxHunger,
    inv: { wood: 0, stone: 0, berry: 0, meat: 0, feast: 0 },
    buildSel: null,
    swingT: 0,
    swingCd: 0,
    hurtT: 0,
    kvx: 0,
    kvy: 0,
    walkWob: 0,
    moving: false,
  };
}

function give(state, item, n, x, y) {
  const p = state.player;
  p.inv[item] += n;
  state.stats.gathered += n;
  const label = { wood: 'Wood', stone: 'Stone', berry: 'Berry', meat: 'Meat', feast: 'Feast' }[item];
  state.particles.addText(x, y - 26, `+${n} ${label}`, '#ffe9a8');
  sfx.pickup();
}

// One stick hit on a node: a tree or rock takes damage, a bush is picked.
export function hitNode(state, node) {
  const p = state.player;
  if (node.kind === 'bush') {
    if (node.berries > 0) {
      const n = node.berries;
      node.berries = 0;
      node.regrowT = 40;
      state.particles.burst(node.x, node.y - 10, '#e34a5e', 7, 90);
      give(state, 'berry', n, node.x, node.y);
    }
    return;
  }
  node.hp -= 1;
  node.hitT = 0.16;
  const chip = node.kind === 'tree' ? '#a9743f' : '#9aa3ad';
  state.particles.burst(node.x, node.y - 14, chip, 6, 110);
  sfx.chop();
  if (node.hp > 0) return;

  const y = NODE_YIELD[node.kind];
  for (const [item, n] of Object.entries(y.gives)) give(state, item, n, node.x, node.y);
  sfx.crack();
  if (node.kind === 'tree') {
    node.kind = 'stump'; // a felled tree stays on the island as a stump
    node.hp = Number.POSITIVE_INFINITY;
    state.particles.burst(node.x, node.y - 20, '#7c5a33', 14, 150);
  } else {
    node.dead = true;
    state.particles.burst(node.x, node.y - 8, '#8b95a1', 12, 140);
  }
}

function swing(state) {
  const p = state.player;
  if (p.swingCd > 0) return;
  p.swingCd = PLAYER.swingCooldown;
  p.swingT = 0.22;
  sfx.swing();

  const inArc = (x, y) => {
    const d = Math.hypot(x - p.x, y - p.y);
    if (d > PLAYER.swingRange + 14) return false;
    let a = Math.atan2(y - p.y, x - p.x) - p.facing;
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return Math.abs(a) < PLAYER.swingArc / 2 || d < 26;
  };

  let hitSomething = false;
  for (const node of state.world.nodes) {
    if (node.dead || node.kind === 'stump') continue;
    if (node.kind === 'bush' && node.berries === 0) continue;
    if (inArc(node.x, node.y)) {
      hitNode(state, node);
      hitSomething = true;
      break; // one node per swing
    }
  }
  for (const wolf of state.wolves) {
    if (!inArc(wolf.x, wolf.y)) continue;
    wolf.hp -= PLAYER.swingDamage;
    wolf.hurtT = 0.18;
    const d = Math.hypot(wolf.x - p.x, wolf.y - p.y) || 1;
    wolf.x += ((wolf.x - p.x) / d) * 26;
    wolf.y += ((wolf.y - p.y) / d) * 26;
    state.particles.burst(wolf.x, wolf.y - 8, '#5a6270', 8, 130);
    sfx.wolfHit();
    hitSomething = true;
    if (wolf.hp <= 0 && !wolf.dead) {
      wolf.dead = true;
      state.stats.kills += 1;
      give(state, 'meat', 1, wolf.x, wolf.y);
      state.particles.burst(wolf.x, wolf.y, '#434a58', 16, 170);
      sfx.wolfDie();
    }
  }
  return hitSomething;
}

function tryBuild(state) {
  const p = state.player;
  const kind = p.buildSel;
  if (!kind) return;
  if (!canAfford(p.inv, kind)) {
    state.showMsg(`${BUILD_NAMES[kind]} needs ${costText(kind)}`);
    sfx.denied();
    return;
  }
  const x = p.x + Math.cos(p.facing) * 54;
  const y = p.y + Math.sin(p.facing) * 54;
  if (islandFactor(x, y, ISLAND) > 0.95) {
    state.showMsg('Too close to the water');
    sfx.denied();
    return;
  }
  const blocked =
    state.structures.some((s) => Math.hypot(s.x - x, s.y - y) < 36) ||
    state.world.nodes.some((n) => !n.dead && n.kind !== 'stump' && Math.hypot(n.x - x, n.y - y) < 30);
  if (blocked) {
    state.showMsg('No room to build there');
    sfx.denied();
    return;
  }
  payCost(p.inv, kind);
  state.structures.push(makeStructure(kind, x, y, p.facing, Math.random() * 10));
  state.stats.built += 1;
  state.particles.burst(x, y, '#d9b878', 10, 100);
  state.showMsg(`${BUILD_NAMES[kind]} built`);
  sfx.place();
}

function eat(state) {
  const p = state.player;
  const order = ['feast', 'berry', 'meat'];
  const item = order.find((k) => p.inv[k] > 0);
  if (!item) {
    state.showMsg('Nothing to eat — gather berries by day');
    sfx.denied();
    return;
  }
  const food = FOODS[item];
  p.inv[item] -= 1;
  p.hunger = Math.min(PLAYER.maxHunger, p.hunger + food.hunger);
  p.health = Math.max(1, Math.min(PLAYER.maxHealth, p.health + food.health));
  state.particles.addText(p.x, p.y - 30, food.label, '#ffd9a0');
  sfx.eat();
}

function cook(state) {
  const p = state.player;
  const fire = nearestFire(state.structures, p.x, p.y, 150);
  if (!fire) {
    state.showMsg('Cooking needs a campfire');
    sfx.denied();
    return;
  }
  if (p.inv.meat <= 0) {
    state.showMsg('No meat to cook — wolves drop it');
    sfx.denied();
    return;
  }
  p.inv.meat -= 1;
  p.inv.feast += 1;
  state.particles.burst(fire.x, fire.y - 12, '#ffb347', 10, 80);
  state.particles.addText(fire.x, fire.y - 40, '+1 Ember feast', '#ffc46b');
  sfx.cook();
}

export function hurtPlayer(state, dmg, fromX, fromY) {
  const p = state.player;
  p.health -= dmg;
  p.hurtT = 0.32;
  const d = Math.hypot(p.x - fromX, p.y - fromY) || 1;
  p.kvx = ((p.x - fromX) / d) * 210;
  p.kvy = ((p.y - fromY) / d) * 210;
  state.particles.burst(p.x, p.y - 10, '#e34a5e', 8, 120);
  sfx.hurt();
}

export function updatePlayer(state, dt) {
  const p = state.player;
  p.swingCd = Math.max(0, p.swingCd - dt);
  p.swingT = Math.max(0, p.swingT - dt);
  p.hurtT = Math.max(0, p.hurtT - dt);

  // Aim at the mouse; move with the keys.
  const mwx = state.cam.x + input.mouseX;
  const mwy = state.cam.y + input.mouseY;
  p.facing = Math.atan2(mwy - p.y, mwx - p.x);

  let mx = 0;
  let my = 0;
  if (down('KeyW') || down('ArrowUp')) my -= 1;
  if (down('KeyS') || down('ArrowDown')) my += 1;
  if (down('KeyA') || down('ArrowLeft')) mx -= 1;
  if (down('KeyD') || down('ArrowRight')) mx += 1;
  p.moving = mx !== 0 || my !== 0;
  if (p.moving) {
    const len = Math.hypot(mx, my);
    p.x += (mx / len) * PLAYER.speed * dt;
    p.y += (my / len) * PLAYER.speed * dt;
    p.walkWob += dt * 11;
  }
  p.x += p.kvx * dt;
  p.y += p.kvy * dt;
  p.kvx *= Math.pow(0.001, dt);
  p.kvy *= Math.pow(0.001, dt);

  // Stay on the island, out of the walls.
  const f = islandFactor(p.x, p.y, ISLAND);
  if (f > 0.985) {
    const dx = (p.x - ISLAND.cx) / ISLAND.rx;
    const dy = (p.y - ISLAND.cy) / ISLAND.ry;
    const d = Math.hypot(dx, dy) || 1;
    p.x = ISLAND.cx + (dx / d) * ISLAND.rx * 0.985;
    p.y = ISLAND.cy + (dy / d) * ISLAND.ry * 0.985;
  }
  collideWalls(state.structures, p);

  // Actions.
  if (pressed('Space') || input.clicked) swing(state);
  if (pressed('KeyE')) {
    const node = state.world.nearestNode(p.x, p.y, PLAYER.gatherRange);
    if (node) hitNode(state, node);
  }
  if (pressed('Digit1')) p.buildSel = p.buildSel === 'fire' ? null : 'fire';
  if (pressed('Digit2')) p.buildSel = p.buildSel === 'torch' ? null : 'torch';
  if (pressed('Digit3')) p.buildSel = p.buildSel === 'wall' ? null : 'wall';
  if (pressed('KeyF')) tryBuild(state);
  if (pressed('KeyQ')) eat(state);
  if (pressed('KeyC')) cook(state);

  // The body's slow arithmetic.
  p.hunger = Math.max(0, p.hunger - PLAYER.hungerDrain * dt);
  if (p.hunger <= 0) p.health -= PLAYER.starveDamage * dt;
  const fire = nearestFire(state.structures, p.x, p.y, 155);
  if (fire && p.hunger > 25) {
    p.health = Math.min(PLAYER.maxHealth, p.health + PLAYER.fireHeal * dt);
  }
  if (p.health <= 0) {
    p.health = 0;
    state.mode = 'over';
  }
}
