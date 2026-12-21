// Three sequential mail missions over Red Mesa canyon, built from the run seed.
import { mulberry32 } from './rng.js';

export const MISSIONS = [
  { id: 1, name: 'MISSION 1 · RING RUN', goal: 'Thread 8 mail rings', need: 8 },
  { id: 2, name: 'MISSION 2 · CARGO DROP', goal: 'Drop cargo on 3 homestead pads — SPACE', need: 3 },
  { id: 3, name: 'MISSION 3 · STORM RESCUE', goal: 'Collect 5 rescue beacons, then land on the strip', need: 5 },
];

export function buildCourse(seed) {
  const rand = mulberry32(seed * 7919 + 13);
  const rings = [], pads = [], beacons = [];
  for (let i = 0; i < 8; i++) {
    rings.push({ z: 260 + i * 300, x: (rand() * 2 - 1) * 0.52, y: 0.28 + rand() * 0.5, r: 0.30, done: false, missed: false });
  }
  for (let i = 0; i < 6; i++) { // 6 pads offered, 3 hits required
    pads.push({ z: 2900 + i * 430, x: (rand() * 2 - 1) * 0.55, hit: false, passed: false });
  }
  for (let i = 0; i < 5; i++) {
    beacons.push({ z: 5900 + i * 360, x: (rand() * 2 - 1) * 0.58, y: 0.25 + rand() * 0.55, done: false, missed: false });
  }
  return { rings, pads, beacons, runwayZ: 8000 };
}
export const COURSE_END = 8600;
