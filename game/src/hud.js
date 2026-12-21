// Lit instrument HUD: altitude / speed / heading tapes, fuel + hull bars,
// mission card, score, compass ribbon, target arrow, centre reticle.
import { clamp } from './rng.js';

function panel(ctx, x, y, w, h, r = 12) {
  ctx.fillStyle = 'rgba(16,20,28,0.72)';
  ctx.strokeStyle = 'rgba(255,209,140,0.55)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); ctx.stroke();
}
function label(ctx, text, x, y, size = 12, color = '#ffd18c', align = 'left', weight = '700') {
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px system-ui`; ctx.textAlign = align;
  ctx.fillText(text, x, y);
}
function bar(ctx, x, y, w, frac, color) {
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.beginPath(); ctx.roundRect(x, y, w, 9, 4); ctx.fill();
  ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y, Math.max(4, w * clamp(frac, 0, 1)), 9, 4); ctx.fill();
}

export function drawHud(ctx, W, H, s) {
  // title + mission card (top-left)
  panel(ctx, 16, 14, 330, 92);
  label(ctx, '✉ CANYON POST', 30, 40, 21, '#fff3d6', 'left', '800');
  label(ctx, s.missionName, 30, 62, 13, '#ffd18c');
  label(ctx, s.missionGoal, 30, 82, 12.5, '#dfe9f2', 'left', '600');
  // objective pips
  for (let i = 0; i < s.need; i++) {
    ctx.fillStyle = i < s.done ? '#57e389' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(34 + i * 22, 96, 6, 0, 7); ctx.fill();
  }
  label(ctx, `${s.done}/${s.need}`, 40 + s.need * 22, 100, 12, '#dfe9f2');

  // score card (top-right)
  panel(ctx, W - 216, 14, 200, 92);
  label(ctx, 'SCORE', W - 196, 38, 11, '#ffd18c');
  label(ctx, String(s.score).padStart(6, '0'), W - 196, 66, 27, '#ffffff', 'left', '800');
  label(ctx, `TIME ${s.timeText}   COMBO ×${s.combo}`, W - 196, 90, 12, '#dfe9f2', 'left', '600');

  // compass ribbon (top-centre)
  const cw = 340, cx = W / 2 - cw / 2;
  panel(ctx, cx, 14, cw, 40, 10);
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const base = Math.round(s.heading / 15) * 15;
  for (let abs = base - 60; abs <= base + 60; abs += 15) {
    const heading = ((abs % 360) + 360) % 360;
    const x = W / 2 + (abs - s.heading) * 2.6;
    if (x < cx + 10 || x > cx + cw - 48) continue;
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x, 44); ctx.lineTo(x, heading % 45 === 0 ? 34 : 39); ctx.stroke();
    if (heading % 45 === 0) label(ctx, dirs[heading / 45], x, 30, 12, '#fff3d6', 'center', '800');
  }
  ctx.fillStyle = '#ffb347';
  ctx.beginPath(); ctx.moveTo(W / 2 - 7, 16); ctx.lineTo(W / 2 + 7, 16); ctx.lineTo(W / 2, 26); ctx.closePath(); ctx.fill();
  label(ctx, `${String(Math.round(s.heading)).padStart(3, '0')}°`, W / 2 + cw / 2 - 8, 40, 13, '#ffd18c', 'right', '800');

  // instrument cluster (bottom-left): ALT / SPD / HDG big numerals
  panel(ctx, 16, H - 118, 356, 102);
  const cells = [
    ['ALTITUDE', `${Math.round(s.altitude)} ft`, s.altitude / 2400],
    ['AIRSPEED', `${Math.round(s.speed)} kt`, s.speed / 190],
    ['HEADING', `${String(Math.round(s.heading)).padStart(3, '0')}°`, s.heading / 360],
  ];
  cells.forEach(([name, val, frac], i) => {
    const x = 32 + i * 116;
    label(ctx, name, x, H - 92, 10.5, '#ffd18c');
    label(ctx, val, x, H - 64, 21, '#ffffff', 'left', '800');
    bar(ctx, x, H - 52, 100, frac, '#57c8e3');
  });
  label(ctx, 'FUEL', 32, H - 28, 10.5, s.fuel < 0.22 ? '#ff7a6b' : '#ffd18c');
  bar(ctx, 74, H - 36, 128, s.fuel, s.fuel < 0.22 ? '#ff5a4a' : '#ffb347');
  label(ctx, 'HULL', 216, H - 28, 10.5, s.hull < 0.35 ? '#ff7a6b' : '#ffd18c');
  bar(ctx, 258, H - 36, 98, s.hull, s.hull < 0.35 ? '#ff5a4a' : '#57e389');

  // throttle + wind (bottom-right)
  panel(ctx, W - 216, H - 118, 200, 102);
  label(ctx, 'THROTTLE', W - 196, H - 92, 10.5, '#ffd18c');
  bar(ctx, W - 196, H - 84, 160, s.throttle, '#57e389');
  label(ctx, `WIND ${s.windText}`, W - 196, H - 52, 13, '#dfe9f2', 'left', '700');
  label(ctx, s.cargoText, W - 196, H - 30, 12.5, '#ffd18c', 'left', '700');

  // centre reticle + target guidance arrow
  ctx.strokeStyle = 'rgba(255,243,214,0.85)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(W / 2, H * 0.46, 17, 0, 7); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(W / 2 - 30, H * 0.46); ctx.lineTo(W / 2 - 21, H * 0.46);
  ctx.moveTo(W / 2 + 21, H * 0.46); ctx.lineTo(W / 2 + 30, H * 0.46);
  ctx.moveTo(W / 2, H * 0.46 - 30); ctx.lineTo(W / 2, H * 0.46 - 21);
  ctx.stroke();
  if (s.target) {
    const dx = clamp(s.target.x - W / 2, -W * 0.36, W * 0.36);
    const dy = clamp(s.target.y - H * 0.46, -H * 0.3, H * 0.3);
    const ang = Math.atan2(dy, dx), ax = W / 2 + Math.cos(ang) * 64, ay = H * 0.46 + Math.sin(ang) * 64;
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang);
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-8, -8); ctx.lineTo(-4, 0); ctx.lineTo(-8, 8); ctx.closePath(); ctx.fill();
    ctx.restore();
    label(ctx, s.targetText, W / 2, H * 0.46 + 46, 13, '#ffd23e', 'center', '800');
  }
  // banner message
  if (s.banner) {
    ctx.fillStyle = 'rgba(16,20,28,0.66)';
    const w = Math.max(360, s.banner.length * 15);
    ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, H * 0.16, w, 52, 14); ctx.fill();
    label(ctx, s.banner, W / 2, H * 0.16 + 34, 24, '#fff3d6', 'center', '800');
  }
  // controls footer
  ctx.fillStyle = 'rgba(16,20,28,0.72)';
  ctx.beginPath(); ctx.roundRect(W / 2 - 262, H - 34, 524, 26, 9); ctx.fill();
  label(ctx, 'WASD/mouse steer · SHIFT/CTRL throttle · SPACE cargo · R restart',
    W / 2, H - 16, 12, 'rgba(255,243,214,0.95)', 'center', '600');
}
