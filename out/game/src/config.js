// Emberwake tuning: world size, day length, costs and survival rates.
// One place for every number the other files share.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const WORLD_W = 2800;
export const WORLD_H = 2000;
export const ISLAND = { cx: 1400, cy: 1000, rx: 1250, ry: 850 };

export const DAY_SECONDS = 170; // one full dawn-to-dawn cycle

// Time-of-day landmarks on the 0..1 cycle.
export const TOD = {
  dawn: 0.0,
  dayStart: 0.07,
  duskStart: 0.48,
  nightStart: 0.60,
  deepNight: 0.78,
};

export const PLAYER = {
  radius: 16,
  speed: 238,
  maxHealth: 100,
  maxHunger: 100,
  hungerDrain: 0.5, // per second
  starveDamage: 1.6, // health per second at zero hunger
  fireHeal: 3.2, // health per second resting by a campfire, fed
  swingRange: 82,
  swingArc: 1.9, // radians
  swingDamage: 12,
  swingCooldown: 0.34,
  gatherRange: 100,
};

export const BUILD_COSTS = {
  fire: { wood: 5 },
  torch: { wood: 2, stone: 1 },
  wall: { wood: 3 },
};

export const BUILD_NAMES = { fire: 'Campfire', torch: 'Torch', wall: 'Wall' };

export const FIRE = { lightRadius: 205, healRadius: 155, wardRadius: 118 };
export const TORCH = { lightRadius: 128 };

export const WOLF = {
  health: 30,
  biteDamage: 8,
  biteCooldown: 0.95,
  biteRange: 36,
  baseSpeed: 128,
  spawnEvery: 6.5,
};

export const FOODS = {
  berry: { hunger: 22, health: 0, label: 'Berry' },
  meat: { hunger: 12, health: -4, label: 'Raw meat (risky)' },
  feast: { hunger: 65, health: 18, label: 'Ember feast' },
};

export const NODE_YIELD = {
  tree: { hp: 3, gives: { wood: 3 }, label: 'Wood' },
  rock: { hp: 4, gives: { stone: 3 }, label: 'Stone' },
  bush: { hp: 1, gives: { berry: 2 }, label: 'Berry' },
};
