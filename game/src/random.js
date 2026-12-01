// A tiny seeded random generator, so an island is the same island for a
// given seed — the screenshot scenes rely on that.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randRange(rng, lo, hi) {
  return lo + rng() * (hi - lo);
}

export function randInt(rng, lo, hi) {
  return Math.floor(randRange(rng, lo, hi + 1));
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

// Distance from a point to the island centre, normalised: 1.0 is the sand's
// edge, below 1 is dry land.
export function islandFactor(x, y, island) {
  const dx = (x - island.cx) / island.rx;
  const dy = (y - island.cy) / island.ry;
  return Math.sqrt(dx * dx + dy * dy);
}
