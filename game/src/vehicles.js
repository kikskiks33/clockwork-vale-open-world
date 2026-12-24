// The steerable rowboat: the one vehicle you drive yourself. The tram
// and ferry run their loops once their clutches are in; the rowboat is
// moored on the south bank from the first second and goes where you
// row it — WASD, anywhere the canal water reaches.

import { CANAL, WORLD } from './world.js';
import { drawStickman } from './stickman.js';

export function makeRowboat() {
  return { x: 980, y: 1186, angle: 0, vx: 0, vy: 0, wake: 0 };
}

// Row with WASD: thrust follows the keys, the hull keeps a little
// momentum and turns its nose into the travel direction. The canal
// banks are the only walls; bridges pass overhead.
export function steerRowboat(G, keys, dt) {
  const b = G.boat;
  const mx = (keys['d'] || keys['arrowright'] ? 1 : 0) - (keys['a'] || keys['arrowleft'] ? 1 : 0);
  const my = (keys['s'] || keys['arrowdown'] ? 1 : 0) - (keys['w'] || keys['arrowup'] ? 1 : 0);
  const len = Math.hypot(mx, my) || 1;
  if (mx || my) {
    b.vx += (mx / len) * 620 * dt;
    b.vy += (my / len) * 620 * dt;
  }
  const drag = Math.exp(-1.9 * dt);
  b.vx *= drag; b.vy *= drag;
  const speed = Math.hypot(b.vx, b.vy);
  if (speed > 345) { b.vx *= 345 / speed; b.vy *= 345 / speed; }
  b.x = Math.max(90, Math.min(WORLD.w - 90, b.x + b.vx * dt));
  b.y = Math.max(CANAL.top + 34, Math.min(CANAL.bottom - 34, b.y + b.vy * dt));
  if (speed > 24) {
    const want = Math.atan2(b.vy, b.vx);
    let turn = want - b.angle;
    while (turn > Math.PI) turn -= Math.PI * 2;
    while (turn < -Math.PI) turn += Math.PI * 2;
    b.angle += turn * Math.min(1, dt * 5.5);
  }
  b.wake = Math.min(1, speed / 300);
  G.player.x = b.x; G.player.y = b.y - 6;
  G.player.pose = 'row';
  G.player.phase = G.t;
  G.player.facing = Math.cos(b.angle) >= 0 ? 1 : -1;
}

export function drawRowboat(ctx, G) {
  const b = G.boat;
  const aboard = G.player.riding === 'boat';
  ctx.save();
  ctx.translate(b.x, b.y);
  // wake: two foam lines trailing the hull while it moves
  if (b.wake > 0.08) {
    ctx.strokeStyle = `rgba(215,240,255,${0.55 * b.wake})`;
    ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-Math.cos(b.angle) * 46 - Math.sin(b.angle) * side * 20,
                 -Math.sin(b.angle) * 46 + Math.cos(b.angle) * side * 20);
      ctx.lineTo(-Math.cos(b.angle) * (120 + b.wake * 90) - Math.sin(b.angle) * side * 44,
                 -Math.sin(b.angle) * (120 + b.wake * 90) + Math.cos(b.angle) * side * 44);
      ctx.stroke();
    }
  }
  ctx.rotate(b.angle);
  // hull, pointed at the bow so the heading reads at a glance
  ctx.fillStyle = 'rgba(16,34,48,0.4)';
  ctx.beginPath(); ctx.ellipse(4, 18, 78, 22, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#9c5a34';
  ctx.beginPath();
  ctx.moveTo(84, 0); ctx.quadraticCurveTo(40, -30, -58, -26);
  ctx.lineTo(-72, 0); ctx.quadraticCurveTo(-58, 26, 40, 30);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 5; ctx.stroke();
  ctx.fillStyle = '#c98a52';
  ctx.beginPath();
  ctx.moveTo(66, 0); ctx.quadraticCurveTo(30, -19, -48, -17);
  ctx.lineTo(-56, 0); ctx.quadraticCurveTo(-48, 17, 30, 19);
  ctx.closePath(); ctx.fill();
  // bench seats + a coiled rope and lantern at the bow
  ctx.fillStyle = '#7a4a28';
  ctx.fillRect(-38, -19, 13, 38); ctx.fillRect(14, -18, 13, 36);
  ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(46, 8, 10, 0, 6.29); ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.arc(72, 0, 8, 0, 6.29); ctx.fill();
  // oars sweep when someone is rowing
  const sweep = aboard ? Math.sin(G.t * 4.6) * 0.5 : 0.12;
  ctx.strokeStyle = '#6e4525'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    const ox = -6 + Math.sin(sweep) * 26, oy = side * (30 + Math.cos(sweep) * 30);
    ctx.beginPath(); ctx.moveTo(-6, side * 14); ctx.lineTo(ox, oy); ctx.stroke();
    ctx.fillStyle = '#8a5a34';
    ctx.beginPath(); ctx.ellipse(ox, oy, 15, 7, side * 0.7, 0, 6.29); ctx.fill();
  }
  ctx.restore();
  if (aboard) {
    drawStickman(ctx, b.x - Math.cos(b.angle) * 8, b.y - 4, {
      h: 80, facing: Math.cos(b.angle) >= 0 ? 1 : -1, pose: 'row', phase: G.t,
      scarf: '#e8b13a', hat: '#b84a32',
    });
  }
}
