// Red Mesa canyon renderer: layered mesas, stratified walls, river, road, scrub.
import { hash1, clamp, lerp } from './rng.js';

export const canyonCenter = (z) => Math.sin(z * 0.0016) * 0.34 + Math.sin(z * 0.00043 + 1.7) * 0.22;
export const canyonHalf = (z) => 0.92 + Math.sin(z * 0.0011 + 0.6) * 0.16;

// Project world (x: -1..1 across canyon, y: 0 floor..1 high, z: along course).
export function project(cam, wx, wy, wz, W, H) {
  const d = wz - cam.z;
  if (d < 6) return null;
  const s = 340 / (d + 120);                       // perspective scale
  const horizon = H * 0.40 - cam.y * H * 0.10;
  const cx = W / 2 - cam.x * W * 0.16;
  return {
    x: cx + (wx + canyonCenter(wz) - canyonCenter(cam.z)) * s * W * 0.62,
    y: horizon + (0.52 - wy) * s * H * 1.55,
    s, d,
  };
}

function mesaLayer(ctx, W, horizon, seed, par, base, amp, color, camZ) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, horizon + 4);
  const off = (camZ * par) % 260;
  for (let x = -260; x <= W + 260; x += 52) {
    const i = Math.floor((x + off) / 52) + seed * 100;
    const h1 = hash1(i, seed), h2 = hash1(i + 1, seed);
    const top = horizon - base - h1 * amp;
    ctx.lineTo(x - off, top); ctx.lineTo(x - off + 34, top);
    ctx.lineTo(x - off + 52, horizon - base - h2 * amp);
  }
  ctx.lineTo(W, horizon + 4); ctx.closePath(); ctx.fill();
}

export function drawSky(ctx, W, H, cam, storm, t) {
  const horizon = H * 0.40 - cam.y * H * 0.10;
  const g = ctx.createLinearGradient(0, 0, 0, horizon + H * 0.2);
  if (storm > 0.5) { g.addColorStop(0, '#232c3d'); g.addColorStop(0.7, '#4a4a58'); g.addColorStop(1, '#8a6a5e'); }
  else { g.addColorStop(0, '#2e6fb8'); g.addColorStop(0.45, '#7db8dd'); g.addColorStop(0.82, '#f6c177'); g.addColorStop(1, '#ffd9a0'); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (storm <= 0.5) { // sun with halo
    const sx = W * 0.78, sy = H * 0.15;
    const halo = ctx.createRadialGradient(sx, sy, 8, sx, sy, 190);
    halo.addColorStop(0, 'rgba(255,244,200,0.95)'); halo.addColorStop(0.25, 'rgba(255,214,140,0.45)'); halo.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = halo; ctx.fillRect(sx - 200, sy - 200, 400, 400);
    ctx.fillStyle = '#fff3cf'; ctx.beginPath(); ctx.arc(sx, sy, 34, 0, 7); ctx.fill();
  }
  // clouds: soft ellipses drifting with distance travelled
  for (let i = 0; i < 14; i++) {
    const cx = ((hash1(i, 77) * 1.4 - 0.2) * W - (cam.z * (2 + hash1(i, 78) * 3)) % (W * 1.4) + W * 1.4) % (W * 1.4) - W * 0.2;
    const cy = H * (0.05 + hash1(i, 79) * 0.24), cw = 90 + hash1(i, 80) * 210;
    ctx.fillStyle = storm > 0.5 ? 'rgba(38,42,56,0.88)' : 'rgba(255,250,240,0.82)';
    for (let k = 0; k < 5; k++) {
      ctx.beginPath();
      ctx.ellipse(cx + (k - 2) * cw * 0.22, cy + Math.sin(k * 2.1 + i) * 7, cw * (0.34 - Math.abs(k - 2) * 0.05), cw * 0.13, 0, 0, 7);
      ctx.fill();
    }
  }
  mesaLayer(ctx, W, horizon, 3, 0.010, 26, 92, storm > 0.5 ? '#3d3a4a' : '#9a6a72', cam.z);
  mesaLayer(ctx, W, horizon, 5, 0.022, 6, 70, storm > 0.5 ? '#4a3c42' : '#b06a52', cam.z);
  return horizon;
}

const STRATA = ['#8c4a34', '#a85a38', '#c17345', '#9c5138', '#b96a42', '#7e4230'];
export function drawCanyon(ctx, W, H, cam, seed, storm) {
  const SEG = 46, FAR = 1500;
  const start = Math.floor(cam.z / SEG) * SEG;
  const rows = [];
  for (let z = start; z <= cam.z + FAR; z += SEG) {
    const c = canyonCenter(z), half = canyonHalf(z);
    rows.push({ z, c, half });
  }
  // Build projected edge points directly (world x already includes centre offset).
  const pts = rows.map(({ z, c, half }) => {
    const mk = (wx, wy) => {
      const d = Math.max(6, z - cam.z), s = 340 / (d + 120);
      const horizon = H * 0.40 - cam.y * H * 0.10;
      return { x: W / 2 - cam.x * W * 0.16 + (wx - canyonCenter(cam.z)) * s * W * 0.62, y: horizon + (0.52 - wy) * s * H * 1.55, s };
    };
    return {
      z, s: mk(c, 0).s,
      floorL: mk(c - half, 0), floorR: mk(c + half, 0),
      rimL: mk(c - half - 0.85, 0.78), rimR: mk(c + half + 0.85, 0.78),
      midL: mk(c - half - 0.34, 0.38), midR: mk(c + half + 0.34, 0.38),
      river: mk(c + Math.sin(z * 0.004) * 0.3, 0), road: mk(c - 0.45 + Math.sin(z * 0.002) * 0.12, 0),
    };
  }).filter(p => p.z > cam.z + 4);
  const poly = (a, b, c2, d2, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c2.x, c2.y); ctx.lineTo(d2.x, d2.y); ctx.closePath(); ctx.fill(); };
  for (let i = pts.length - 2; i >= 0; i--) {
    const a = pts[i], b = pts[i + 1], band = Math.abs(Math.floor(a.z / SEG)) % STRATA.length;
    const shade = storm > 0.5 ? 0.72 : 1;
    ctx.globalAlpha = shade;
    poly(a.rimL, b.rimL, b.midL, a.midL, STRATA[(band + 2) % 6]);
    poly(a.midL, b.midL, b.floorL, a.floorL, STRATA[band]);
    poly(a.rimR, b.rimR, b.midR, a.midR, STRATA[(band + 3) % 6]);
    poly(a.midR, b.midR, b.floorR, a.floorR, STRATA[(band + 1) % 6]);
    // canyon floor: warm sand alternating with scrub tint
    poly(a.floorL, b.floorL, b.floorR, a.floorR, band % 2 ? '#c98d55' : '#d29a5e');
    // river ribbon + dirt road
    const rw = Math.max(1, a.s * W * 0.055), rw2 = Math.max(1, b.s * W * 0.055);
    poly({ x: a.river.x - rw, y: a.river.y }, { x: b.river.x - rw2, y: b.river.y }, { x: b.river.x + rw2, y: b.river.y }, { x: a.river.x + rw, y: a.river.y }, storm > 0.5 ? '#3d6a7d' : '#4fa8b8');
    const dw = Math.max(1, a.s * W * 0.03), dw2 = Math.max(1, b.s * W * 0.03);
    poly({ x: a.road.x - dw, y: a.road.y }, { x: b.road.x - dw2, y: b.road.y }, { x: b.road.x + dw2, y: b.road.y }, { x: a.road.x + dw, y: a.road.y }, '#a9764a');
    ctx.globalAlpha = 1;
  }
  // scrub, cacti and boulders sprinkled on the floor (deterministic per segment)
  for (let i = pts.length - 1; i >= 0; i--) {
    const a = pts[i]; if (a.s < 0.05) continue;
    for (let k = 0; k < 3; k++) {
      const h = hash1(Math.floor(a.z / SEG) * 3 + k, seed);
      if (h < 0.35) continue;
      const wx = canyonCenter(a.z) + (h - 0.5) * 1.5;
      const p = project(cam, wx - canyonCenter(a.z), 0, a.z + h * 30, W, H);
      if (!p) continue;
      const size = clamp(p.s * 46, 2, 44);
      if (h > 0.78) { // saguaro
        ctx.strokeStyle = '#3f7a44'; ctx.lineWidth = Math.max(1.5, size * 0.16); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - size);
        ctx.moveTo(p.x, p.y - size * 0.55); ctx.lineTo(p.x - size * 0.34, p.y - size * 0.55); ctx.lineTo(p.x - size * 0.34, p.y - size * 0.85);
        ctx.moveTo(p.x, p.y - size * 0.42); ctx.lineTo(p.x + size * 0.34, p.y - size * 0.42); ctx.lineTo(p.x + size * 0.34, p.y - size * 0.72);
        ctx.stroke();
      } else { // boulder / scrub tuft
        ctx.fillStyle = h > 0.6 ? '#8a5c40' : '#6d7a3c';
        ctx.beginPath(); ctx.ellipse(p.x, p.y - size * 0.14, size * 0.42, size * 0.24, 0, 0, 7); ctx.fill();
      }
    }
  }
  // birds riding a thermal, far ahead
  ctx.strokeStyle = 'rgba(40,30,40,0.75)'; ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const bx = W * (0.3 + i * 0.09) + Math.sin(cam.z * 0.01 + i * 2) * 22;
    const by = H * 0.24 + Math.sin(cam.z * 0.02 + i) * 12, w = 9 + i;
    const flap = Math.sin(performance.now() / 180 + i * 1.7) * 4;
    ctx.beginPath(); ctx.moveTo(bx - w, by - flap); ctx.quadraticCurveTo(bx, by + 3, bx, by);
    ctx.quadraticCurveTo(bx, by + 3, bx + w, by - flap); ctx.stroke();
  }
}
export { lerp };
