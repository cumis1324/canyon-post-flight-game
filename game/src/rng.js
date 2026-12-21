// Deterministic seeded random helpers (mulberry32) so ?seed= replays exactly.
export function mulberry32(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hash1(n, seed = 0) {
  let h = Math.imul((n | 0) ^ (seed | 0), 2654435761);
  h ^= h >>> 13; h = Math.imul(h, 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
export const clamp = (v, lo, hi) => v < lo ? lo : v > hi ? hi : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export function gradeFor(score) {
  if (score >= 5200) return 'S — Mesa Legend';
  if (score >= 4200) return 'A — Canyon Ace';
  if (score >= 3200) return 'B — Mail Runner';
  if (score >= 2200) return 'C — Dust Pilot';
  if (score >= 1200) return 'D — Rookie Post';
  return 'E — Grounded';
}
export function ringHit(px, py, ring) {
  const dx = px - ring.x, dy = py - ring.y;
  return dx * dx + dy * dy <= ring.r * ring.r;
}
