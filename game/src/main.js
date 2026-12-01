// Emberwake — Isle of the Hollow Wolves.
// Boot and the game loop: the day cycle turns here, dawns and nightfalls
// are announced here, and every other file is wired into one state.

import { DAY_SECONDS, VIEW_H, VIEW_W, WORLD_H, WORLD_W } from './config.js';
import { mulberry32 } from './random.js';
import { attachInput, endFrameInput, pressed } from './input.js';
import { unlockAudio, sfx } from './audio.js';
import { World, CAMP_SPOT } from './world.js';
import { Particles } from './particles.js';
import { createPlayer, hurtPlayer, updatePlayer } from './player.js';
import { updateWolves } from './creatures.js';
import { render } from './render.js';
import { drawGameOver, drawHUD, drawTitle } from './hud.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function newRun(seed) {
  const rng = mulberry32(seed);
  const state = {
    mode: 'title',
    frozen: false,
    time: 0,
    day: 1,
    tod: 0.3,
    prevTod: 0.3,
    rng: mulberry32(seed + 999),
    world: new World(rng),
    player: createPlayer(CAMP_SPOT.x - 40, CAMP_SPOT.y + 20),
    wolves: [],
    structures: [],
    particles: new Particles(),
    cam: { x: 0, y: 0 },
    spawnT: 4,
    msg: '',
    msgT: 0,
    banner: '',
    bannerSub: '',
    bannerColor: '#ffd94d',
    bannerT: 0,
    stats: { gathered: 0, built: 0, kills: 0 },
  };
  state.hurtPlayer = (dmg, fx, fy) => hurtPlayer(state, dmg, fx, fy);
  state.showMsg = (text) => {
    state.msg = text;
    state.msgT = 2.4;
  };
  return state;
}

function announce(state, big, sub, color) {
  state.banner = big;
  state.bannerSub = sub;
  state.bannerColor = color;
  state.bannerT = 3.2;
}

function updateCycle(state, dt) {
  state.prevTod = state.tod;
  state.tod += dt / DAY_SECONDS;
  if (state.tod >= 1) {
    state.tod -= 1;
    state.day += 1;
    announce(state, `DAY ${state.day}`, 'You are still standing', '#ffd94d');
    sfx.dawn();
  } else if (state.prevTod < 0.585 && state.tod >= 0.585) {
    announce(state, 'NIGHT FALLS', 'The Hollow Wolves are coming', '#ff8a7a');
    sfx.howl();
  }
}

function followCamera(state, dt) {
  if (state.mode === 'title') {
    // A slow drift over the camp clearing behind the title.
    state.cam.x = CAMP_SPOT.x - VIEW_W / 2 + Math.sin(state.time * 0.07) * 130;
    state.cam.y = CAMP_SPOT.y - VIEW_H / 2 + Math.cos(state.time * 0.05) * 60;
    return;
  }
  const tx = Math.max(0, Math.min(WORLD_W - VIEW_W, state.player.x - VIEW_W / 2));
  const ty = Math.max(0, Math.min(WORLD_H - VIEW_H, state.player.y - VIEW_H / 2));
  const k = state.frozen ? 1 : Math.min(1, dt * 7);
  state.cam.x += (tx - state.cam.x) * k;
  state.cam.y += (ty - state.cam.y) * k;
}

// --- boot -----------------------------------------------------------------

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? (shotName ? 7 : Date.now() % 100000));

let state = newRun(seed);
if (shotName) {
  applyShot(state, shotName);
} else {
  state.cam.x = CAMP_SPOT.x - VIEW_W / 2;
  state.cam.y = CAMP_SPOT.y - VIEW_H / 2;
}

attachInput(canvas);
window.addEventListener('keydown', unlockAudio);
window.addEventListener('pointerdown', unlockAudio);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000 || 0.016);
  last = now;
  state.time += dt;

  if (pressed('Enter')) {
    if (state.mode === 'title') {
      state.mode = 'play';
      state.tod = 0.1;
      announce(state, 'DAY 1', 'Gather by day. Build before dusk.', '#ffd94d');
    } else if (state.mode === 'over') {
      const fresh = newRun((Date.now() % 100000) + 1);
      fresh.mode = 'play';
      fresh.tod = 0.1;
      state = fresh;
      announce(state, 'DAY 1', 'Gather by day. Build before dusk.', '#ffd94d');
    }
  }

  if (state.mode === 'play' && !state.frozen) {
    updateCycle(state, dt);
    updatePlayer(state, dt);
    updateWolves(state, dt);
    state.world.update(dt);
  }
  if (!state.frozen) {
    state.msgT = Math.max(0, state.msgT - dt);
    state.bannerT = Math.max(0, state.bannerT - dt);
  }
  // Firelight embers rise whether the simulation runs or a scene is staged.
  for (const s of state.structures) {
    if (s.kind === 'fire' && Math.random() < dt * 9) state.particles.embers(s.x, s.y, 1);
    if (s.kind === 'torch' && Math.random() < dt * 4) state.particles.embers(s.x, s.y - 16, 1);
  }
  state.particles.update(dt);
  followCamera(state, dt);

  render(ctx, state);
  if (state.mode === 'play' || state.mode === 'over') drawHUD(ctx, state);
  if (state.mode === 'title') drawTitle(ctx, state);
  if (state.mode === 'over') drawGameOver(ctx, state);

  endFrameInput();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
