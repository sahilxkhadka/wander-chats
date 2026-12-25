// Small helpers shared by the whole engine.

export const TAU = Math.PI * 2;

export const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);

export const lerp = (a, b, t) => a + (b - a) * t;

export const smooth = t => t * t * (3 - 2 * t);

/** Moves a value towards a goal at the same pace whatever the frame rate. */
export const ease = (from, to, rate, dt) => to + (from - to) * Math.exp(-rate * dt);

/** A seeded random number source, so that a scene can be replayed exactly. */
export function seeded(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x9e3779b9) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 16), 0x21f0aaad);
    t = Math.imul(t ^ (t >>> 15), 0x735a2d97);
    return ((t ^ (t >>> 15)) >>> 0) / 4294967296;
  };
}

const spot = (ix, iy, seed) => {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 2246822519);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};

/** Smooth random hills between 0 and 1. With `period` set, the pattern repeats without a seam. */
export function hills(x, y, seed = 0, period = 0) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const u = smooth(x - ix), v = smooth(y - iy);
  const wrap = i => (period ? ((i % period) + period) % period : i);
  const a = spot(wrap(ix), wrap(iy), seed), b = spot(wrap(ix + 1), wrap(iy), seed);
  const c = spot(wrap(ix), wrap(iy + 1), seed), d = spot(wrap(ix + 1), wrap(iy + 1), seed);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
