// Aurelia Drift — canvas rendering: starfield, belt, planets, station, ship and nebula glow.
export function drawWorld(ctx, state, t) {
  const { width: W, height: H } = state.view;
  const camX = Math.max(0, Math.min(2600 - W, state.ship.x - W / 2));
  const camY = Math.max(0, Math.min(1800 - H, state.ship.y - H / 2));
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#070b1e'); g.addColorStop(1, '#0d1030');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // nebula blobs
  for (const [nx, ny, nr, col] of [[300, 160, 300, 'rgba(88,60,180,.16)'], [1050, 560, 360, 'rgba(20,120,160,.13)'], [700, 300, 240, 'rgba(200,60,120,.10)']]) {
    const rg = ctx.createRadialGradient(nx, ny, 0, nx, ny, nr); rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg; ctx.fillRect(nx - nr, ny - nr, nr * 2, nr * 2);
  }
  ctx.save(); ctx.translate(-camX, -camY);
  for (const s of state.world.stars) { ctx.globalAlpha = 0.45 + 0.4 * Math.sin(t / 700 + s.tw); ctx.fillStyle = '#dfe8ff'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
  // asteroid belt band
  ctx.strokeStyle = 'rgba(150,130,105,.10)'; ctx.lineWidth = 90; ctx.beginPath(); ctx.moveTo(1420, 700); ctx.lineTo(2120, 820); ctx.stroke();
  for (const a of state.world.asteroids) { ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(a.spin + t / 9000); ctx.fillStyle = '#7d7468'; ctx.beginPath(); ctx.arc(0, 0, a.r * 0.62, 0, 7); ctx.fill(); ctx.fillStyle = '#5d564d'; ctx.beginPath(); ctx.arc(-a.r / 4, -a.r / 5, a.r / 3.4, 0, 7); ctx.fill(); ctx.restore(); }
  for (const p of state.world.planets) {
    const glow = ctx.createRadialGradient(p.x, p.y, p.r * 0.4, p.x, p.y, p.r * 2.1); glow.addColorStop(0, p.color + '55'); glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 2.1, 0, 7); ctx.fill();
    ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.20)'; ctx.beginPath(); ctx.arc(p.x - p.r / 3, p.y - p.r / 3, p.r / 2.1, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.arc(p.x + p.r / 3, p.y + p.r / 3, p.r / 1.7, 0, 7); ctx.fill();
    if (p.station) { ctx.strokeStyle = '#ffe9a3'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 12 + Math.sin(t / 400) * 2, 0, 7); ctx.stroke(); }
    ctx.font = 'bold 15px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
    ctx.fillText(p.name, p.x, p.y - p.r - 16);
    ctx.font = '12px system-ui'; ctx.fillStyle = p.scanned ? '#8dff9a' : '#aab4d4';
    ctx.fillText(p.scanned ? '✓ scanned · ' + p.type : p.type, p.x, p.y + p.r + 20);
  }
  // ship with engine flame
  const sh = state.ship;
  ctx.save(); ctx.translate(sh.x, sh.y); ctx.rotate(sh.angle);
  if (state.thrust > 0) { ctx.fillStyle = '#ffb35c'; ctx.beginPath(); ctx.moveTo(-13, -5); ctx.lineTo(-24 - Math.random() * 8, 0); ctx.lineTo(-13, 5); ctx.fill(); }
  ctx.fillStyle = '#eaf2ff'; ctx.beginPath(); ctx.moveTo(17, 0); ctx.lineTo(-11, -10); ctx.lineTo(-6, 0); ctx.lineTo(-11, 10); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3fa7ff'; ctx.beginPath(); ctx.arc(4, 0, 4.5, 0, 7); ctx.fill();
  ctx.restore();
  ctx.restore();
  state.cam = { x: camX, y: camY };
}
