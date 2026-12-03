// Seeded randomness and smooth noise. Everything hand-drawn on the site (edge wobble, node sizes,
// particle starts) comes from here, so the same seed always draws the same sketch on server and client.

export type Random = () => number;

/** mulberry32: small, fast, seeded PRNG returning [0, 1). */
export function createRandom(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic hash of an integer lattice point and seed to [-1, 1]. */
function hash1(x: number, seed: number): number {
  let h = Math.imul(x ^ Math.imul(seed, 0x27d4eb2d), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 15), 0x297a2d39);
  h ^= h >>> 12;
  return ((h >>> 0) / 4294967295) * 2 - 1;
}

/** Smooth 1D value noise in [-1, 1]. */
export function noise1(x: number, seed = 0): number {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return hash1(i, seed) * (1 - u) + hash1(i + 1, seed) * u;
}

/** Two octaves of 1D noise: a slow drift plus a finer tremor, like a hand holding a pen. */
export function wobble(x: number, seed = 0): number {
  return noise1(x, seed) * 0.75 + noise1(x * 2.7 + 13.1, seed + 1) * 0.25;
}

export type Point = { x: number; y: number; z: number };

/**
 * Points along a line from `a` to `b` that drift sideways like a hand-drawn stroke.
 * Ends stay pinned so strokes still meet their nodes. `amplitude` is in the same units as the points.
 */
export function wobblyLine(a: Point, b: Point, seed: number, segments = 24, amplitude = 0.018): Point[] {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy) || 1;
  const nx = -dy / length;
  const ny = dx / length;
  const points: Point[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const pin = Math.sin(Math.PI * t);
    const offset = wobble(t * 2.2 * length + seed * 0.37, seed) * amplitude * pin;
    points.push({
      x: a.x + dx * t + nx * offset,
      y: a.y + dy * t + ny * offset,
      z: a.z + (b.z - a.z) * t,
    });
  }
  return points;
}
