// The mail plane, drawn from a chase camera: cream fuselage, red wings, mail sacks,
// spinning prop blur, banking with roll, wingtip vapour trails.
export function drawPlane(ctx, x, y, scale, roll, pitch, t, speed01) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(roll); ctx.scale(scale, scale * (1 - pitch * 0.12));
  // vapour trails from wingtips
  if (speed01 > 0.45) {
    ctx.strokeStyle = `rgba(255,255,255,${0.10 + speed01 * 0.16})`; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (const dir of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(dir * 148, 6);
      ctx.quadraticCurveTo(dir * 138, 44, dir * 112, 92); ctx.stroke();
    }
  }
  // tailplane + fin (behind fuselage)
  ctx.fillStyle = '#b8372e';
  ctx.beginPath(); ctx.moveTo(-58, 34); ctx.lineTo(58, 34); ctx.lineTo(44, 50); ctx.lineTo(-44, 50); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d2453a';
  ctx.beginPath(); ctx.moveTo(-7, 40); ctx.lineTo(0, -6); ctx.lineTo(10, 40); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f6ead2'; ctx.font = 'bold 15px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('✉', 1, 30);
  // main wing (slight dihedral, red tips)
  const wing = ctx.createLinearGradient(-160, 0, 160, 0);
  wing.addColorStop(0, '#a52e28'); wing.addColorStop(0.18, '#e8dcc0'); wing.addColorStop(0.5, '#f6ead2');
  wing.addColorStop(0.82, '#e8dcc0'); wing.addColorStop(1, '#a52e28');
  ctx.fillStyle = wing;
  ctx.beginPath();
  ctx.moveTo(-162, -4); ctx.quadraticCurveTo(-80, -20, 0, -18); ctx.quadraticCurveTo(80, -20, 162, -4);
  ctx.lineTo(150, 12); ctx.quadraticCurveTo(70, 2, 0, 3); ctx.quadraticCurveTo(-70, 2, -150, 12);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,40,30,0.35)'; ctx.lineWidth = 1.4; ctx.stroke();
  // aileron lines + roundels
  ctx.strokeStyle = 'rgba(90,40,30,0.4)';
  for (const dir of [-1, 1]) { ctx.beginPath(); ctx.moveTo(dir * 96, -13); ctx.lineTo(dir * 96, 6); ctx.stroke(); }
  for (const dir of [-1, 1]) {
    ctx.fillStyle = '#2e6fb8'; ctx.beginPath(); ctx.arc(dir * 122, -2, 11, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(dir * 122, -2, 6.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#d2453a'; ctx.beginPath(); ctx.arc(dir * 122, -2, 3, 0, 7); ctx.fill();
  }
  // fuselage tapering toward viewer-bottom (tail near camera)
  const body = ctx.createLinearGradient(0, -46, 0, 62);
  body.addColorStop(0, '#fbf3dd'); body.addColorStop(0.55, '#f0dfba'); body.addColorStop(1, '#d9bd8a');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -52);
  ctx.bezierCurveTo(24, -40, 27, -6, 20, 26);
  ctx.bezierCurveTo(15, 50, 8, 62, 0, 64);
  ctx.bezierCurveTo(-8, 62, -15, 50, -20, 26);
  ctx.bezierCurveTo(-27, -6, -24, -40, 0, -52);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,40,30,0.35)'; ctx.stroke();
  // red cheatline + registration
  ctx.fillStyle = '#c23a30'; ctx.fillRect(-19, 18, 38, 6);
  ctx.fillStyle = '#5a3a28'; ctx.font = 'bold 10px system-ui'; ctx.fillText('N-POST', 0, 42);
  // canopy with pilot silhouette + glint
  const glass = ctx.createLinearGradient(-14, -44, 14, -14);
  glass.addColorStop(0, '#bfe6f5'); glass.addColorStop(0.5, '#5fa8c8'); glass.addColorStop(1, '#2e6a8c');
  ctx.fillStyle = glass;
  ctx.beginPath(); ctx.ellipse(0, -28, 15, 19, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(40,30,26,0.85)';
  ctx.beginPath(); ctx.arc(0, -31, 6.5, 0, 7); ctx.fill();           // helmet
  ctx.fillRect(-7, -26, 14, 9);                                       // shoulders
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.ellipse(-6, -38, 4, 8, -0.5, 0, 7); ctx.fill(); // glint
  // mail sacks strapped behind canopy
  for (const dir of [-1, 1]) {
    ctx.fillStyle = '#b98d55';
    ctx.beginPath(); ctx.ellipse(dir * 17, 2, 9, 13, dir * 0.25, 0, 7); ctx.fill();
    ctx.strokeStyle = '#7a5a34'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(dir * 10, -6); ctx.lineTo(dir * 24, 10); ctx.stroke();
  }
  // landing gear + spats
  ctx.strokeStyle = '#4a3a30'; ctx.lineWidth = 4;
  for (const dir of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(dir * 13, 22); ctx.lineTo(dir * 30, 46); ctx.stroke();
    ctx.fillStyle = '#33302e'; ctx.beginPath(); ctx.ellipse(dir * 32, 52, 7, 11, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#c23a30'; ctx.beginPath(); ctx.ellipse(dir * 32, 47, 8, 6, 0, Math.PI, 7); ctx.fill();
  }
  // nose + prop blur disc ahead of canopy (seen over the top)
  ctx.fillStyle = '#c23a30'; ctx.beginPath(); ctx.ellipse(0, -52, 13, 9, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(0, -58);
  ctx.fillStyle = 'rgba(240,240,235,0.16)';
  ctx.beginPath(); ctx.ellipse(0, 0, 52, 15, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(60,50,45,0.55)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  const a = t * 0.09;
  for (let i = 0; i < 2; i++) {
    const ang = a + i * Math.PI;
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(ang) * 50, Math.sin(ang) * 14); ctx.stroke();
  }
  ctx.fillStyle = '#f6ead2'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, 7); ctx.fill();
  ctx.restore();
  // nav lights
  const blink = (t % 900) < 120;
  ctx.fillStyle = '#ff4a3d'; ctx.beginPath(); ctx.arc(-160, 0, blink ? 5 : 3.4, 0, 7); ctx.fill();
  ctx.fillStyle = '#3dff7a'; ctx.beginPath(); ctx.arc(160, 0, blink ? 5 : 3.4, 0, 7); ctx.fill();
  ctx.restore();
}
