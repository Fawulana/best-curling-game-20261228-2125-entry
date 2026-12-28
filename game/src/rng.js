// Deterministic seeded randomness: the same seed deals the same ice and the
// same skip's errors, so staged screenshots render identically every time.

export function makeRng(seed = 1) {
  let state = (seed >>> 0) || 1;
  const next = () => {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  };
  return {
    next,
    range: (lo, hi) => lo + next() * (hi - lo),
    // Roughly normal error in [-1, 1], for a skip's hand.
    gauss: () => (next() + next() + next() - 1.5) / 1.5,
    pick: (list) => list[Math.floor(next() * list.length) % list.length],
  };
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
