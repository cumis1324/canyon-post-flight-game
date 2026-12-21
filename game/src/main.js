// Canyon Post — Red Mesa Mail Run. Chase-view canyon flight, 3 mail missions.
import { clamp, lerp, gradeFor, ringHit, hash1 } from './rng.js';
import { drawSky, drawCanyon, project, canyonHalf } from './terrain.js';
import { drawPlane } from './plane.js';
import { drawHud } from './hud.js';
import { MISSIONS, buildCourse, COURSE_END } from './missions.js';
import { SoundBank } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number.parseInt(params.get('seed') ?? '7', 10) || 7;
const shot = params.get('shot');
const sound = new SoundBank();
let W = 1280, H = 720, DPR = 1;
function resize() {
  DPR = Math.min(2, devicePixelRatio || 1);
  W = innerWidth; H = innerHeight;
  canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
}
addEventListener('resize', resize); resize();

const keys = new Set();
let mouse = null, state;
function freshState() {
  const course = buildCourse(seed);
  return {
    t: 0, z: 0, x: 0, y: 0.52, vx: 0, vy: 0, roll: 0, pitch: 0,
    throttle: 0.62, speed: 118, fuel: 1, hull: 1, score: 0, combo: 1,
    mission: 0, done: 0, course, cargo: [], cargoReady: 0, particles: [],
    banner: '✉ RED MESA MAIL RUN — thread the rings!', bannerUntil: 4200,
    over: false, won: false, paused: false, shake: 0, flash: 0, elapsed: 0,
    message: '', wind: 0, landed: false,
  };
}
state = freshState();

function stageShot(n) {
  const s = state;
  s.paused = false; s.bannerUntil = 1e9;
  if (n === '1') {
    const r0 = s.course.rings[0];
    s.z = r0.z - 430; s.x = r0.x - 0.14; s.y = r0.y + 0.04; s.roll = -0.22; s.score = 0;
    s.banner = '✉ MISSION 1 — THREAD THE MAIL RINGS';
  } else if (n === '2') {
    s.mission = 1; s.done = 1; s.score = 2450; s.combo = 3;
    const pad = s.course.pads[1];
    s.z = pad.z - 330; s.x = pad.x - 0.12; s.y = 0.5; s.roll = 0.18;
    s.course.rings.forEach(r => { r.done = true; });
    s.course.pads[0].hit = true;
    s.cargo.push({ x: pad.x - 0.05, y: 0.30, z: pad.z - 150, vz: 130, vy: -0.22 });
    s.banner = '📦 CARGO AWAY — HOMESTEAD PAD AHEAD';
  } else if (n === '3') {
    s.mission = 2; s.done = 2; s.score = 3980; s.combo = 4; s.fuel = 0.46; s.hull = 0.82;
    const b = s.course.beacons[2];
    s.z = b.z - 360; s.x = b.x + 0.16; s.y = 0.58; s.roll = 0.3; s.flash = 0.5;
    s.course.rings.forEach(r => { r.done = true; });
    s.course.pads.forEach((p, i) => { p.hit = i < 3; });
    s.course.beacons[0].done = s.course.beacons[1].done = true;
    s.banner = '⛈ STORM RESCUE — FOLLOW THE BEACONS';
  } else if (n === '4') {
    s.mission = 2; s.done = 5; s.score = 5120; s.combo = 5; s.fuel = 0.31; s.hull = 0.9;
    s.z = s.course.runwayZ - 520; s.x = 0.05; s.y = 0.34; s.throttle = 0.34; s.speed = 82; s.roll = -0.08;
    s.course.rings.forEach(r => { r.done = true; });
    s.course.pads.forEach((p, i) => { p.hit = i < 3; });
    s.course.beacons.forEach(b => { b.done = true; });
    s.banner = '🛬 FINAL APPROACH — RED MESA STRIP';
  }
  s.elapsed = [8, 74, 132, 188][Number(n) - 1] ?? 8;
  s.wind = n === '3' ? 0.48 : 0.14;
  s.staged = true;
}
if (shot) stageShot(shot);

addEventListener('keydown', (e) => {
  sound.unlock();
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code);
  if (e.code === 'KeyR') { state = freshState(); announce('Restarted. Mission 1: thread 8 mail rings.'); }
  if (e.code === 'KeyP') state.paused = !state.paused;
  if (e.code === 'KeyM') announce(sound.toggleMute() ? 'Muted.' : 'Sound on.');
  if (e.code === 'Space') dropCargo();
});
addEventListener('keyup', (e) => keys.delete(e.code));
canvas.addEventListener('pointermove', (e) => { mouse = { x: e.clientX / W, y: e.clientY / H }; });
canvas.addEventListener('pointerdown', (e) => { sound.unlock(); mouse = { x: e.clientX / W, y: e.clientY / H }; if (e.button === 0 && state.mission === 1) dropCargo(); });
function announce(text) { statusEl.textContent = text; }
function banner(text, ms = 3400) { state.banner = text; state.bannerUntil = state.t + ms; announce(text); }

function dropCargo() {
  const s = state;
  if (s.over || s.paused || s.mission !== 1 || s.cargoReady > 0) return;
  s.cargo.push({ x: s.x, y: s.y - 0.06, z: s.z + 30, vz: s.speed * 1.55, vy: 0 });
  s.cargoReady = 1.1; sound.tone(420, 0.16, 'triangle', 0.1, -180);
  banner('📦 CARGO AWAY!', 1400);
}
function burst(x, y, z, color, n = 26) {
  for (let i = 0; i < n; i++) {
    const a = hash1(i, Math.floor(z)) * Math.PI * 2, sp = 0.1 + hash1(i + 40, Math.floor(z)) * 0.3;
    state.particles.push({ x, y, z, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: 20, life: 1, color });
  }
}
function addScore(base, x, y, z, color) {
  const pts = base * state.combo;
  state.score += pts; burst(x, y, z, color);
  return pts;
}
function nextMission() {
  const s = state;
  if (s.mission < 2) {
    s.mission++; s.done = 0; s.combo = Math.min(6, s.combo + 1);
    s.fuel = Math.min(1, s.fuel + 0.35);
    banner(`✅ ${MISSIONS[s.mission].name} — ${MISSIONS[s.mission].goal}`, 4600);
    sound.chime(4);
  }
}
function endGame(won, reason) {
  const s = state;
  if (s.over) return;
  s.over = true; s.won = won;
  if (won) s.score += Math.round(s.fuel * 600 + s.hull * 500);
  banner(won ? '🏆 MAIL DELIVERED — YOU LANDED AT RED MESA!' : `💥 ${reason}`, 1e9);
  announce(`${won ? 'You win' : 'Flight over'}. Score ${s.score}. Grade ${gradeFor(s.score)}. Press R to restart.`);
  if (won) sound.chime(6); else sound.thud();
}

function update(dt) {
  const s = state;
  s.t += dt * 1000;
  if (s.paused) return;
  if (s.staged) { // screenshot staging: hold the composed scene, keep it alive
    s.roll += Math.sin(s.t / 700) * 0.0006;
    updateParticles(dt);
    return;
  }
  if (!s.over) s.elapsed += dt;
  const storm = s.mission === 2 ? 1 : 0;
  s.wind = storm ? Math.sin(s.t / 1400) * 0.55 + Math.sin(s.t / 370) * 0.22 : Math.sin(s.t / 2600) * 0.08;
  // steering: keys win, else mouse position steers toward pointer
  let ax = 0, ay = 0;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) ax -= 1;
  if (keys.has('ArrowRight') || keys.has('KeyD')) ax += 1;
  if (keys.has('ArrowUp') || keys.has('KeyW')) ay += 1;
  if (keys.has('ArrowDown') || keys.has('KeyS')) ay -= 1;
  if (!ax && !ay && mouse) {
    ax = clamp((mouse.x - 0.5) * 2.6 - s.x * 0.7, -1, 1);
    ay = clamp((0.52 - mouse.y) * 2.2 - (s.y - 0.52) * 0.8, -1, 1);
    if (Math.abs(ax) < 0.06) ax = 0;
    if (Math.abs(ay) < 0.06) ay = 0;
  }
  if (keys.has('ShiftLeft') || keys.has('ShiftRight')) s.throttle = clamp(s.throttle + dt * 0.55, 0.12, 1);
  if (keys.has('ControlLeft') || keys.has('ControlRight')) s.throttle = clamp(s.throttle - dt * 0.55, 0.12, 1);
  const targetSpeed = 62 + s.throttle * 128;
  s.speed = lerp(s.speed, targetSpeed, dt * 1.6);
  s.vx = lerp(s.vx, ax * 0.85 + s.wind * 0.24, dt * 3.2);
  s.vy = lerp(s.vy, ay * 0.62, dt * 3.0);
  s.roll = lerp(s.roll, clamp(-s.vx * 0.62, -0.72, 0.72), dt * 4.5);
  s.pitch = lerp(s.pitch, clamp(s.vy * 0.7, -0.5, 0.5), dt * 4);
  const prevZ = s.z;
  if (!s.over) {
    s.z += s.speed * dt * 1.9;
    s.x = clamp(s.x + s.vx * dt, -1.25, 1.25);
    s.y = clamp(s.y + s.vy * dt, 0.02, 1.05);
    s.fuel = Math.max(0, s.fuel - dt * (0.004 + s.throttle * 0.0075));
    if (s.fuel <= 0) { s.throttle = 0.12; s.y = Math.max(0.02, s.y - dt * 0.07); }
    s.cargoReady = Math.max(0, s.cargoReady - dt);
    s.score += Math.round(dt * s.speed * 0.06);
  }
  s.shake = Math.max(0, s.shake - dt * 2.2);
  s.flash = Math.max(0, s.flash - dt * 1.8);
  if (storm && hash1(Math.floor(s.t / 2600), seed) > 0.55 && (s.t % 2600) < 90 && s.flash === 0) {
    s.flash = 0.85; sound.thunder();
  }
  // canyon wall scrape
  const half = canyonHalf(s.z) - 0.14;
  if (!s.over && Math.abs(s.x) > half && s.y < 0.74) {
    s.hull = Math.max(0, s.hull - dt * 0.16); s.shake = Math.min(1, s.shake + dt * 3);
    s.x = Math.sign(s.x) * half; s.vx *= -0.35;
    if (Math.random() < dt * 6) burst(s.x, s.y, s.z + 40, '#ffb347', 8);
    if (s.hull <= 0) endGame(false, 'HULL GONE — THE CANYON WINS');
  }
  // ground / landing
  const onStrip = s.mission === 2 && s.done >= 5 && s.z > s.course.runwayZ - 60 && s.z < s.course.runwayZ + 760 && Math.abs(s.x) < 0.3;
  if (!s.over && s.y <= 0.055) {
    if (onStrip && s.speed < 118) { s.landed = true; endGame(true); }
    else if (onStrip) { s.hull -= 0.25; s.y = 0.16; s.vy = 0.25; banner('⚠ TOO FAST — GO AROUND, CTRL TO SLOW', 2600); sound.alarm(); }
    else { s.hull = Math.max(0, s.hull - dt * 0.5); s.y = 0.055; s.shake = 0.7; if (s.hull <= 0) endGame(false, 'CRASHED ON THE CANYON FLOOR'); }
  }
  // objectives crossing the plane's z
  const c = s.course;
  if (!s.over && s.mission === 0) for (const r of c.rings) {
    if (!r.done && !r.missed && prevZ < r.z && s.z >= r.z) {
      if (ringHit(s.x, s.y, r)) {
        r.done = true; s.done++;
        const pts = addScore(300, r.x, r.y, r.z, '#ffd23e');
        banner(`⭕ RING ${s.done}/8  +${pts}`, 1900); sound.chime(s.combo);
        s.combo = Math.min(6, s.combo + (s.done % 3 === 0 ? 1 : 0));
        if (s.done >= 8) nextMission();
      } else { r.missed = true; s.combo = 1; banner('✗ RING MISSED — COMBO LOST', 1700); sound.alarm(); }
    }
  }
  if (!s.over && s.mission === 2) for (const b of c.beacons) {
    if (!b.done && !b.missed && prevZ < b.z && s.z >= b.z) {
      if (ringHit(s.x, s.y, { ...b, r: 0.36 })) {
        b.done = true; s.done++;
        const pts = addScore(350, b.x, b.y, b.z, '#57e389');
        banner(s.done >= 5 ? '🛬 ALL BEACONS — LAND ON THE STRIP AHEAD!' : `🆘 BEACON ${s.done}/5  +${pts}`, 2600);
        sound.chime(s.combo);
      } else { b.missed = true; s.combo = 1; banner('✗ BEACON MISSED IN THE STORM', 1700); }
    }
  }
  // cargo physics + pad scoring
  for (const crate of s.cargo) {
    crate.z += crate.vz * dt; crate.vz = Math.max(24, crate.vz - dt * 46);
    crate.vy -= dt * 0.55; crate.y += crate.vy * dt;
    crate.x += s.wind * dt * 0.12;
    if (crate.y <= 0.02 && !crate.landed) {
      crate.landed = true; crate.y = 0.02; burst(crate.x, 0.05, crate.z, '#d9b078', 18); sound.thud();
      if (s.mission === 1) {
        const pad = c.pads.find(p => !p.hit && Math.abs(p.z - crate.z) < 150 && Math.abs(p.x - crate.x) < 0.34);
        if (pad) {
          pad.hit = true; s.done++;
          const pts = addScore(450, pad.x, 0.1, pad.z, '#57e389');
          banner(`🎯 PAD HIT ${s.done}/3  +${pts}`, 2400); sound.chime(s.combo);
          if (s.done >= 3) nextMission();
        } else banner('📦 CARGO DOWN — OFF THE PAD', 1800);
      }
    }
  }
  s.cargo = s.cargo.filter(crate => crate.z > s.z - 160);
  if (!s.over && s.z > COURSE_END) endGame(s.mission === 2 && s.done >= 5, 'OUT OF CANYON — MAIL UNDELIVERED');
  if (!s.over && s.fuel <= 0 && s.y <= 0.06) endGame(false, 'OUT OF FUEL');
  updateParticles(dt);
  sound.setEngine(s.throttle);
}
function updateParticles(dt) {
  const s = state;
  for (const p of s.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.life -= dt * 1.1; }
  s.particles = s.particles.filter(p => p.life > 0);
}

function currentTarget() {
  const s = state, c = s.course;
  if (s.mission === 0) { const r = c.rings.find(r2 => !r2.done && !r2.missed); return r && { ...r, text: `RING ${Math.max(0, Math.round(r.z - s.z))} m` }; }
  if (s.mission === 1) { const p = c.pads.find(p2 => !p2.hit && p2.z > s.z - 120); return p && { x: p.x, y: 0.08, z: p.z, text: `PAD ${Math.max(0, Math.round(p.z - s.z))} m — SPACE TO DROP` }; }
  const b = c.beacons.find(b2 => !b2.done && !b2.missed);
  if (b) return { ...b, text: `BEACON ${Math.max(0, Math.round(b.z - s.z))} m` };
  return { x: 0, y: 0.05, z: c.runwayZ + 200, text: `STRIP ${Math.max(0, Math.round(c.runwayZ - s.z))} m — SLOW + DESCEND` };
}

function drawRing(r) {
  const s = state, p = project(s, r.x, r.y, r.z, W, H);
  if (!p || p.d > 1500) return;
  const rad = Math.max(4, r.r * p.s * H * 0.60);
  const pulse = 1 + Math.sin(s.t / 240) * 0.04;
  ctx.save(); ctx.translate(p.x, p.y);
  ctx.shadowColor = r.done ? '#57e389' : '#ffd23e'; ctx.shadowBlur = 22;
  ctx.strokeStyle = r.done ? 'rgba(87,227,137,0.9)' : r.missed ? 'rgba(160,160,160,0.5)' : '#ffd23e';
  ctx.lineWidth = Math.max(2, rad * 0.11);
  ctx.beginPath(); ctx.ellipse(0, 0, rad * pulse, rad * 1.18 * pulse, 0, 0, 7); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = Math.max(1, rad * 0.035);
  ctx.beginPath(); ctx.ellipse(0, 0, rad * 0.86, rad * 1.02, 0, 0, 7); ctx.stroke();
  // pennant flags around the ring
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + s.t / 1600;
    const fx = Math.cos(a) * rad, fy = Math.sin(a) * rad * 1.18;
    ctx.fillStyle = i % 2 ? '#d2453a' : '#2e6fb8';
    ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + rad * 0.16, fy + rad * 0.07); ctx.lineTo(fx, fy + rad * 0.14); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#fff3d6'; ctx.font = `800 ${Math.max(11, rad * 0.34)}px system-ui`; ctx.textAlign = 'center';
  ctx.fillText('✉', 0, rad * 0.13);
  ctx.restore();
}
function drawPad(pad) {
  const s = state, p = project(s, pad.x, 0, pad.z, W, H);
  if (!p || p.d > 1500) return;
  const w = Math.max(6, p.s * W * 0.155);
  // target rings flat on the floor
  for (const [f, col] of [[1, pad.hit ? '#57e389' : '#ffd23e'], [0.66, '#fff3d6'], [0.34, '#d2453a']]) {
    ctx.fillStyle = col; ctx.globalAlpha = 0.88;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, w * f, w * f * 0.30, 0, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // homestead: cabin, roof, water tower, fence posts
  const hx = p.x + w * 1.15, hs = Math.max(4, p.s * 90);
  ctx.fillStyle = '#8a5c40'; ctx.fillRect(hx - hs * 0.5, p.y - hs * 0.62, hs, hs * 0.62);
  ctx.fillStyle = '#6e3a2c';
  ctx.beginPath(); ctx.moveTo(hx - hs * 0.62, p.y - hs * 0.62); ctx.lineTo(hx, p.y - hs * 1.02); ctx.lineTo(hx + hs * 0.62, p.y - hs * 0.62); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd98a'; ctx.fillRect(hx - hs * 0.32, p.y - hs * 0.46, hs * 0.2, hs * 0.24);
  ctx.fillRect(hx + hs * 0.14, p.y - hs * 0.46, hs * 0.2, hs * 0.24);
  ctx.strokeStyle = '#5a4030'; ctx.lineWidth = Math.max(1, hs * 0.05);
  ctx.beginPath();
  ctx.moveTo(hx + hs * 0.85, p.y); ctx.lineTo(hx + hs * 0.95, p.y - hs * 1.15);
  ctx.moveTo(hx + hs * 1.25, p.y); ctx.lineTo(hx + hs * 1.15, p.y - hs * 1.15); ctx.stroke();
  ctx.fillStyle = '#a9764a'; ctx.beginPath(); ctx.ellipse(hx + hs * 1.05, p.y - hs * 1.28, hs * 0.34, hs * 0.24, 0, 0, 7); ctx.fill();
  if (!pad.hit) { // smoke signal column so the pad reads from far
    ctx.fillStyle = 'rgba(255,120,60,0.45)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y - w * 0.26, w * 0.04, w * 0.26, 0, 0, 7); ctx.fill();
  }
}
function drawBeacon(b) {
  const s = state, p = project(s, b.x, b.y, b.z, W, H);
  if (!p || p.d > 1500) return;
  const r = Math.max(5, p.s * 38), pulse = 1 + Math.sin(s.t / 180) * 0.22;
  const beam = ctx.createLinearGradient(p.x, p.y, p.x, p.y - r * 9);
  beam.addColorStop(0, 'rgba(87,227,137,0.55)'); beam.addColorStop(1, 'rgba(87,227,137,0)');
  ctx.fillStyle = beam; ctx.fillRect(p.x - r * 0.22, p.y - r * 9, r * 0.44, r * 9);
  ctx.save(); ctx.shadowColor = '#57e389'; ctx.shadowBlur = 26;
  ctx.fillStyle = b.done ? '#57e389' : '#baffd2';
  ctx.beginPath(); ctx.arc(p.x, p.y, r * pulse, 0, 7); ctx.fill(); ctx.restore();
  ctx.strokeStyle = '#57e389'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(p.x, p.y, r * (1.7 + Math.sin(s.t / 300) * 0.3), 0, 7); ctx.stroke();
  ctx.fillStyle = '#123524'; ctx.font = `800 ${Math.max(11, r * 0.9)}px system-ui`; ctx.textAlign = 'center';
  ctx.fillText('+', p.x, p.y + r * 0.34);
  // stranded hiker tent below the beacon
  const g = project(s, b.x, 0, b.z, W, H);
  if (g) {
    const tw = Math.max(4, g.s * 70);
    ctx.fillStyle = '#e8873a';
    ctx.beginPath(); ctx.moveTo(g.x - tw, g.y); ctx.lineTo(g.x, g.y - tw * 0.85); ctx.lineTo(g.x + tw, g.y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7a3a1c';
    ctx.beginPath(); ctx.moveTo(g.x - tw * 0.3, g.y); ctx.lineTo(g.x, g.y - tw * 0.55); ctx.lineTo(g.x + tw * 0.3, g.y); ctx.closePath(); ctx.fill();
  }
}
function drawRunway() {
  const s = state, z0 = s.course.runwayZ, z1 = z0 + 760;
  if (z1 < s.z || z0 - s.z > 1600) return;
  const corner = (x, z) => project(s, x, 0, z, W, H) ?? { x: W / 2 + x * W * 2.4, y: H * 1.25, s: 2 };
  const a = corner(-0.30, z0), b = corner(0.30, z0), c2 = corner(0.30, z1), d = corner(-0.30, z1);
  ctx.fillStyle = '#4a4642';
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c2.x, c2.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#f6ead2'; ctx.lineWidth = 3; ctx.stroke();
  for (let i = 0; i < 9; i++) { // centreline dashes + threshold bars
    const z = z0 + 40 + i * 82, p = project(s, 0, 0, z, W, H);
    if (!p) continue;
    const w = Math.max(2, p.s * W * 0.018), h = Math.max(2, p.s * H * 0.05);
    ctx.fillStyle = '#fff3d6'; ctx.fillRect(p.x - w / 2, p.y - h / 2, w, h);
  }
  for (let i = -2; i <= 2; i++) {
    const p = project(s, i * 0.11, 0, z0 + 26, W, H);
    if (p) { ctx.fillStyle = '#fff'; ctx.fillRect(p.x - Math.max(2, p.s * 14), p.y - 2, Math.max(4, p.s * 28), Math.max(2, p.s * 8)); }
  }
  for (let i = 0; i <= 10; i++) { // edge lights
    const z = z0 + i * 76;
    for (const side of [-0.34, 0.34]) {
      const p = project(s, side, 0, z, W, H);
      if (!p) continue;
      ctx.save(); ctx.shadowColor = '#ffd23e'; ctx.shadowBlur = 12;
      ctx.fillStyle = '#ffe9a0'; ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(2, p.s * 9), 0, 7); ctx.fill(); ctx.restore();
    }
  }
  // hangar + tower + windsock beside the strip
  const hp = project(s, 0.62, 0, z0 + 240, W, H);
  if (hp) {
    const hs = Math.max(6, hp.s * 150);
    ctx.fillStyle = '#7d8a94'; ctx.fillRect(hp.x - hs * 0.7, hp.y - hs * 0.55, hs * 1.4, hs * 0.55);
    ctx.fillStyle = '#5d6a74';
    ctx.beginPath(); ctx.ellipse(hp.x, hp.y - hs * 0.55, hs * 0.7, hs * 0.34, 0, Math.PI, 7); ctx.fill();
    ctx.fillStyle = '#3d4a54'; ctx.fillRect(hp.x - hs * 0.4, hp.y - hs * 0.5, hs * 0.8, hs * 0.5);
    ctx.fillStyle = '#f6ead2'; ctx.font = `800 ${Math.max(9, hs * 0.17)}px system-ui`; ctx.textAlign = 'center';
    ctx.fillText('RED MESA POST', hp.x, hp.y - hs * 0.72);
  }
  const wp = project(s, -0.52, 0, z0 + 90, W, H);
  if (wp) {
    const hs = Math.max(5, wp.s * 110);
    ctx.strokeStyle = '#e8e2d4'; ctx.lineWidth = Math.max(1.5, hs * 0.04);
    ctx.beginPath(); ctx.moveTo(wp.x, wp.y); ctx.lineTo(wp.x, wp.y - hs); ctx.stroke();
    const sway = Math.sin(s.t / 320) * hs * 0.08 + s.wind * hs * 0.3;
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? '#fff' : '#e8873a';
      ctx.beginPath();
      ctx.moveTo(wp.x + i * hs * 0.16, wp.y - hs + sway * i * 0.22);
      ctx.lineTo(wp.x + (i + 1) * hs * 0.16, wp.y - hs + sway * (i + 1) * 0.22 + hs * 0.03);
      ctx.lineTo(wp.x + (i + 1) * hs * 0.16, wp.y - hs * 0.82 + sway * (i + 1) * 0.22);
      ctx.lineTo(wp.x + i * hs * 0.16, wp.y - hs * 0.82 + sway * i * 0.22);
      ctx.closePath(); ctx.fill();
    }
  }
}
function drawCargo() {
  const s = state;
  for (const crate of s.cargo) {
    const p = project(s, crate.x, crate.y, crate.z, W, H);
    if (!p) continue;
    const size = clamp(p.s * 64, 5, 64);
    if (!crate.landed) { // parachute canopy + lines
      ctx.fillStyle = '#d2453a';
      ctx.beginPath(); ctx.ellipse(p.x, p.y - size * 0.95, size * 0.85, size * 0.42, 0, Math.PI, 7); ctx.fill();
      ctx.fillStyle = '#f6ead2';
      ctx.beginPath(); ctx.ellipse(p.x, p.y - size * 0.95, size * 0.4, size * 0.42, 0, Math.PI, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(60,40,30,0.8)'; ctx.lineWidth = 1.4;
      for (const dir of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(p.x + dir * size * 0.8, p.y - size * 0.92); ctx.lineTo(p.x, p.y - size * 0.3); ctx.stroke(); }
    }
    ctx.fillStyle = '#b98d55'; ctx.fillRect(p.x - size * 0.34, p.y - size * 0.34, size * 0.68, size * 0.68);
    ctx.strokeStyle = '#7a5a34'; ctx.lineWidth = Math.max(1, size * 0.06); ctx.strokeRect(p.x - size * 0.34, p.y - size * 0.34, size * 0.68, size * 0.68);
    ctx.beginPath(); ctx.moveTo(p.x - size * 0.34, p.y); ctx.lineTo(p.x + size * 0.34, p.y); ctx.stroke();
    ctx.fillStyle = '#fff3d6'; ctx.font = `800 ${Math.max(9, size * 0.4)}px system-ui`; ctx.textAlign = 'center';
    ctx.fillText('✉', p.x, p.y + size * 0.16);
  }
}
function drawRain() {
  const s = state;
  ctx.strokeStyle = 'rgba(190,215,240,0.5)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 150; i++) {
    const x = (hash1(i, 31) * W + s.t * 0.55 + s.wind * 260) % W;
    const y = (hash1(i, 32) * H + s.t * 1.15) % H;
    ctx.moveTo(x, y); ctx.lineTo(x - 7 - s.wind * 16, y + 24);
  }
  ctx.stroke();
}

function draw() {
  const s = state, storm = s.mission === 2 ? 1 : 0;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (s.shake > 0) ctx.translate((hash1(Math.floor(s.t / 16), 9) - 0.5) * 14 * s.shake, (hash1(Math.floor(s.t / 16), 10) - 0.5) * 10 * s.shake);
  drawSky(ctx, W, H, s, storm, s.t);
  drawCanyon(ctx, W, H, s, seed, storm);
  drawRunway();
  const objects = [
    ...(s.mission === 1 ? s.course.pads.filter(p => !p.hit).map(p => ({ z: p.z, fn: () => drawPad(p) })) : []),
    ...(s.mission === 0 ? s.course.rings.map(r => ({ z: r.z, fn: () => drawRing(r) })) : []),
    ...(s.mission === 2 ? s.course.beacons.map(b => ({ z: b.z, fn: () => drawBeacon(b) })) : []),
  ].filter(o => o.z > s.z + 55 && o.z < s.z + 1550).sort((a, b) => b.z - a.z);
  for (const o of objects) o.fn();
  drawCargo();
  for (const p of s.particles) {
    const pp = project(s, p.x, p.y, p.z, W, H);
    if (!pp) continue;
    ctx.globalAlpha = clamp(p.life, 0, 1); ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(pp.x, pp.y, clamp(pp.s * 16, 1.5, 9), 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // plane shadow on the canyon floor
  const shadow = project(s, s.x, 0, s.z + 130, W, H);
  if (shadow) {
    ctx.fillStyle = 'rgba(60,30,20,0.34)';
    ctx.beginPath(); ctx.ellipse(shadow.x, shadow.y, clamp(shadow.s * 190, 12, 150), clamp(shadow.s * 34, 3, 26), 0, 0, 7); ctx.fill();
  }
  const planeX = W / 2 + s.x * W * 0.30;
  const planeY = H * 0.64 - (s.y - 0.5) * H * 0.36 + Math.sin(s.t / 420) * 3;
  drawPlane(ctx, planeX, planeY, clamp(Math.min(W, H) / 720, 0.62, 1.25), s.roll, s.pitch, s.t, s.throttle);
  if (storm) drawRain();
  if (s.flash > 0) { ctx.fillStyle = `rgba(230,238,255,${s.flash * 0.5})`; ctx.fillRect(-20, -20, W + 40, H + 40); }
  // vignette
  const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.78);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(20,8,10,0.34)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);

  const target = s.over ? null : currentTarget();
  const targetP = target ? project(s, target.x, target.y, target.z, W, H) : null;
  const mm = String(Math.floor(s.elapsed / 60)).padStart(2, '0');
  const ss = String(Math.floor(s.elapsed % 60)).padStart(2, '0');
  drawHud(ctx, W, H, {
    missionName: MISSIONS[s.mission].name, missionGoal: MISSIONS[s.mission].goal,
    done: s.done, need: MISSIONS[s.mission].need, score: s.score, combo: s.combo,
    timeText: `${mm}:${ss}`, heading: (38 + s.x * 26 + s.wind * 9 + 360) % 360,
    altitude: 340 + s.y * 2050, speed: s.speed, fuel: s.fuel, hull: s.hull,
    throttle: s.throttle,
    windText: `${s.wind >= 0 ? '→' : '←'} ${Math.abs(Math.round(s.wind * 34))} kt${storm ? ' GUSTING' : ''}`,
    cargoText: s.mission === 1 ? (s.cargoReady > 0 ? '📦 RELOADING…' : '📦 CARGO READY — SPACE') : '✉ MAIL ABOARD',
    target: targetP, targetText: target ? target.text : '',
    banner: s.t < s.bannerUntil ? s.banner : '',
  });
  if (s.paused) {
    ctx.fillStyle = 'rgba(10,12,20,0.55)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff3d6'; ctx.font = '800 44px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('⏸ PAUSED — P to fly', W / 2, H / 2);
  }
  if (s.over) {
    const pw = Math.min(560, W * 0.86), px = W / 2 - pw / 2, py = H * 0.30;
    ctx.fillStyle = 'rgba(16,20,28,0.88)'; ctx.strokeStyle = 'rgba(255,209,140,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(px, py, pw, 232, 18); ctx.fill(); ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff3d6'; ctx.font = '800 34px system-ui';
    ctx.fillText(s.won ? '🏆 MAIL DELIVERED!' : '💥 FLIGHT OVER', W / 2, py + 56);
    ctx.font = '700 21px system-ui'; ctx.fillStyle = '#dfe9f2';
    ctx.fillText(`SCORE ${s.score}   ·   TIME ${mm}:${ss}`, W / 2, py + 102);
    ctx.fillText(`FUEL ${Math.round(s.fuel * 100)}%   ·   HULL ${Math.round(s.hull * 100)}%`, W / 2, py + 136);
    ctx.fillStyle = '#ffd23e'; ctx.font = '800 27px system-ui';
    ctx.fillText(`GRADE ${gradeFor(s.score)}`, W / 2, py + 182);
    ctx.fillStyle = '#fff3d6'; ctx.font = '700 17px system-ui';
    ctx.fillText('Press R to fly the mail run again', W / 2, py + 214);
  }
}

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  update(dt); draw();
  requestAnimationFrame(frame);
}
announce('Canyon Post. Mission 1: thread 8 mail rings. Arrow keys or mouse steer.');
requestAnimationFrame(frame);
