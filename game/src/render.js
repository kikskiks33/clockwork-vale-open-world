// Rendering Clockwork Vale: a flat oblique city — ground you can read at a
// glance, buildings lifted toward the viewer, and every machine's belt
// drawn to the shortcut it opens, so cause and effect share the frame.

import { WORLD, CANAL, DISTRICTS, BUILDINGS, MACHINES, BRIDGES, STREETS } from './world.js';
import { drawStickman } from './stickman.js';
import { drawRowboat } from './vehicles.js';

const INK = '#2b2118';

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, ((n >> 16) & 255) * f));
  const g = Math.min(255, Math.max(0, ((n >> 8) & 255) * f));
  const b = Math.min(255, Math.max(0, (n & 255) * f));
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function drawWorld(ctx, G, vw, vh) {
  const cam = G.cam;
  // dusk sky beyond the city edge
  const sky = ctx.createLinearGradient(0, 0, 0, vh);
  sky.addColorStop(0, '#2e3a5c'); sky.addColorStop(0.55, '#7a5a6e'); sky.addColorStop(1, '#c98a5a');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, vw, vh);

  ctx.save();
  ctx.translate(vw / 2, vh / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);
  const view = { x0: cam.x - vw / 2 / cam.zoom - 80, x1: cam.x + vw / 2 / cam.zoom + 80,
                 y0: cam.y - vh / 2 / cam.zoom - 520, y1: cam.y + vh / 2 / cam.zoom + 80 };
  const seen = (x, y, m = 0) => x > view.x0 - m && x < view.x1 + m && y > view.y0 - m && y < view.y1 + m;

  drawGround(ctx, G, seen);
  drawCanal(ctx, G);
  drawBelts(ctx, G);
  for (const b of BRIDGES) drawBridge(ctx, G, b);
  drawFerry(ctx, G);
  drawRowboat(ctx, G);
  drawTramRails(ctx, G);

  // painter's order: everything standing on the ground, by foot line
  const standing = [];
  for (const b of BUILDINGS) if (seen(b.x + b.w / 2, b.y + b.d, 300)) standing.push({ y: b.y + b.d, f: () => drawBuilding(ctx, G, b) });
  for (const d of G.dressing) if (seen(d.x, d.y, 60)) standing.push({ y: d.y, f: () => drawDressing(ctx, G, d) });
  for (const m of MACHINES) if (seen(m.x, m.y, 260)) standing.push({ y: m.y + 14, f: () => drawMachine(ctx, G, m) });
  for (const n of G.npcs) standing.push({ y: n.y, f: () => drawStickman(ctx, n.x, n.y, n) });
  if (!G.player.riding) {
    const p = G.player;
    standing.push({ y: p.y, f: () => drawStickman(ctx, p.x, p.y, {
      h: 88, facing: p.facing, pose: p.pose, phase: p.phase,
      scarf: '#e8b13a', hat: '#b84a32', grip: p.grip,
    }) });
  }
  standing.sort((a, b) => a.y - b.y);
  for (const s of standing) s.f();

  drawTram(ctx, G);
  drawGears(ctx, G, seen);
  drawCraneCrate(ctx, G);
  if (G.machines['lanterns'].on > 0.5) drawLanternStrings(ctx, G);
  if (G.machines['beacon'].on > 0.5) drawBeacon(ctx, G);
  ctx.restore();

  // warm vignette so the city feels like late afternoon
  const vg = ctx.createRadialGradient(vw / 2, vh / 2, vh * 0.42, vw / 2, vh / 2, vh * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(26,16,34,0.34)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, vw, vh);
}

function drawGround(ctx, G, seen) {
  for (const d of DISTRICTS) {
    if (!seen(d.x + d.w / 2, d.y + d.h / 2, 700)) continue;
    ctx.fillStyle = d.ground;
    rr(ctx, d.x, d.y, d.w, d.h, 46); ctx.fill();
    ctx.strokeStyle = d.trim; ctx.lineWidth = 7; ctx.stroke();
    // cobble speckle, deterministic per district
    ctx.fillStyle = 'rgba(255,240,210,0.10)';
    let s = d.x * 7 + d.y * 13;
    for (let i = 0; i < 130; i++) {
      s = (s * 1664525 + 1013904223) >>> 0;
      const px = d.x + 26 + (s % 1000) / 1000 * (d.w - 52);
      s = (s * 1664525 + 1013904223) >>> 0;
      const py = d.y + 26 + (s % 1000) / 1000 * (d.h - 52);
      ctx.beginPath(); ctx.arc(px, py, 5, 0, 6.29); ctx.fill();
    }
  }
  // paved streets — the routes, readable from any screenshot
  ctx.lineCap = 'round';
  for (const seg of STREETS) {
    ctx.strokeStyle = '#c9b18a'; ctx.lineWidth = 74;
    ctx.beginPath(); ctx.moveTo(seg[0][0], seg[0][1]); ctx.lineTo(seg[1][0], seg[1][1]); ctx.stroke();
    ctx.strokeStyle = 'rgba(120,92,58,0.55)'; ctx.lineWidth = 5; ctx.setLineDash([26, 22]);
    ctx.beginPath(); ctx.moveTo(seg[0][0], seg[0][1]); ctx.lineTo(seg[1][0], seg[1][1]); ctx.stroke();
    ctx.setLineDash([]);
  }
  // spawn plaza ring
  ctx.strokeStyle = '#e8c87a'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.ellipse(1310, 1520, 210, 96, 0, 0, 6.29); ctx.stroke();
  ctx.strokeStyle = 'rgba(232,200,122,0.4)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(1310, 1520, 150, 66, 0, 0, 6.29); ctx.stroke();
}

function drawCanal(ctx, G) {
  const pumpOn = G.machines['dock-pump'].on;
  const waterY = CANAL.top + pumpOn * 26; // the pump visibly drops the dock water
  const grad = ctx.createLinearGradient(0, CANAL.top, 0, CANAL.bottom);
  grad.addColorStop(0, '#3a7ca8'); grad.addColorStop(0.5, '#2e6a96'); grad.addColorStop(1, '#25587e');
  ctx.fillStyle = '#8a7a5e';
  ctx.fillRect(0, CANAL.top - 34, WORLD.w, CANAL.bottom - CANAL.top + 68);
  ctx.fillStyle = grad;
  ctx.fillRect(0, waterY, WORLD.w, CANAL.bottom - waterY);
  // flow lines sliding east
  ctx.strokeStyle = 'rgba(200,235,255,0.5)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const y = waterY + 22 + (i * 67) % (CANAL.bottom - waterY - 40);
    const x = ((i * 431 + G.t * 90) % (WORLD.w + 240)) - 120;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 74, y); ctx.stroke();
  }
  // moored boats along the south bank
  for (const bx of [300, 940, 1760, 2740, 3180]) {
    ctx.fillStyle = '#7a4a30';
    ctx.beginPath();
    ctx.moveTo(bx - 62, CANAL.bottom - 26); ctx.lineTo(bx + 62, CANAL.bottom - 26);
    ctx.lineTo(bx + 40, CANAL.bottom - 4); ctx.lineTo(bx - 40, CANAL.bottom - 4);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(bx, CANAL.bottom - 26); ctx.lineTo(bx, CANAL.bottom - 86); ctx.stroke();
    ctx.fillStyle = '#e8dcc0';
    ctx.beginPath();
    ctx.moveTo(bx, CANAL.bottom - 86); ctx.lineTo(bx + 40, CANAL.bottom - 30); ctx.lineTo(bx, CANAL.bottom - 30);
    ctx.closePath(); ctx.fill();
  }
}

function drawBelts(ctx, G) {
  // the drive belts: machine -> the shortcut it moves, dashes running
  // toward the target once engaged, slack and grey before
  for (const m of MACHINES) {
    if (!m.link) continue;
    const on = G.machines[m.id].on;
    // the bridge lever's belt is the cover's dominant diagonal: a wide
    // gold underlay so lever -> canal -> gear -> deck reads in one frame
    if (m.id === 'bridge-lever') {
      ctx.strokeStyle = 'rgba(255,205,92,0.75)';
      ctx.lineWidth = 24; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(m.x, m.y - 46);
      ctx.quadraticCurveTo((m.x + m.tx) / 2, Math.min(m.y, m.ty) - 90, m.tx, m.ty - 30);
      ctx.stroke();
    }
    ctx.strokeStyle = on > 0.05 ? '#3a2c1e' : 'rgba(58,44,30,0.35)';
    ctx.lineWidth = m.id === 'bridge-lever' ? 14 : 9; ctx.lineCap = 'round';
    ctx.setLineDash([20, 15]);
    ctx.lineDashOffset = -G.t * (on > 0.05 ? 130 : 0);
    ctx.beginPath();
    ctx.moveTo(m.x, m.y - 46);
    ctx.quadraticCurveTo((m.x + m.tx) / 2, Math.min(m.y, m.ty) - 90, m.tx, m.ty - 30);
    ctx.stroke();
    ctx.setLineDash([]);
    // pulley at the far end
    ctx.fillStyle = '#5a4632';
    ctx.beginPath(); ctx.arc(m.tx, m.ty - 30, 17, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#c9a45c';
    ctx.beginPath(); ctx.arc(m.tx, m.ty - 30, 7, 0, 6.29); ctx.fill();
  }
}

function drawBridge(ctx, G, b) {
  const open = G.machines[b.machine].on; // 0 raised, 1 flat across
  const deckLen = (CANAL.bottom - CANAL.top + 130) * (0.34 + 0.66 * open);
  const lift = (1 - open) * 150;
  // stone piers both banks
  ctx.fillStyle = '#7a6c58';
  ctx.fillRect(b.x - 74, CANAL.bottom - 6, 148, 44);
  ctx.fillRect(b.x - 74, CANAL.top - 38, 148, 44);
  // deck: planks from the south pier toward the north, tip rising as it closes
  const x0 = b.x, y0 = CANAL.bottom + 26;
  const x1 = b.x, y1 = y0 - deckLen;
  ctx.save();
  ctx.translate(x0, y0);
  ctx.rotate(Math.atan2(lift, deckLen) * 0.0); // deck stays in plan; lift drawn as shadow gap
  ctx.fillStyle = 'rgba(20,30,40,0.35)';
  ctx.fillRect(-58, -deckLen + lift * 0.35, 116, deckLen);
  const plankGrad = ctx.createLinearGradient(0, 0, 0, -deckLen);
  plankGrad.addColorStop(0, '#a87c50'); plankGrad.addColorStop(1, '#8a6238');
  ctx.fillStyle = plankGrad;
  ctx.fillRect(-62, -deckLen - lift * 0.55, 124, deckLen);
  ctx.strokeStyle = 'rgba(70,46,24,0.6)'; ctx.lineWidth = 4;
  for (let py = -34; py > -deckLen; py -= 36) {
    ctx.beginPath(); ctx.moveTo(-62, py - lift * 0.55 * (-py / deckLen)); ctx.lineTo(62, py - lift * 0.55 * (-py / deckLen)); ctx.stroke();
  }
  // rails + posts
  ctx.strokeStyle = '#5a3d24'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  for (const sx of [-62, 62]) {
    ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, -deckLen - lift * 0.55); ctx.stroke();
  }
  // counterweight chains to the tip
  ctx.strokeStyle = 'rgba(40,32,24,0.8)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-62, 0); ctx.lineTo(0, -deckLen - lift * 0.55); ctx.lineTo(62, 0); ctx.stroke();
  ctx.restore();
  // tram rails continuing over the deck
  ctx.strokeStyle = '#4a4238'; ctx.lineWidth = 5;
  for (const sx of [-26, 26]) {
    ctx.beginPath(); ctx.moveTo(b.x + sx, CANAL.bottom + 90);
    ctx.lineTo(b.x + sx, CANAL.top - 90); ctx.stroke();
  }
}

function drawTramRails(ctx, G) {
  ctx.strokeStyle = 'rgba(74,66,56,0.85)'; ctx.lineWidth = 5;
  const loop = [[1310, 1520], [1310, 700], [2855, 700], [2855, 1000], [1310, 1000], [1310, 1520]];
  for (const off of [-26, 26]) {
    ctx.beginPath();
    loop.forEach(([x, y], i) => {
      const [nx, ny] = loop[(i + 1) % loop.length];
      const dx = Math.sign(nx - x), dy = Math.sign(ny - y);
      const px = x + (dy !== 0 ? off : 0), py = y + (dx !== 0 ? off : 0);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();
  }
  // sleepers
  ctx.strokeStyle = 'rgba(90,66,40,0.5)'; ctx.lineWidth = 7;
  for (let i = 0; i < loop.length - 1; i++) {
    const [x, y] = loop[i], [nx, ny] = loop[i + 1];
    const len = Math.hypot(nx - x, ny - y);
    for (let s = 30; s < len; s += 56) {
      const px = x + (nx - x) * s / len, py = y + (ny - y) * s / len;
      const vert = Math.abs(ny - y) > Math.abs(nx - x);
      ctx.beginPath();
      if (vert) { ctx.moveTo(px - 38, py); ctx.lineTo(px + 38, py); }
      else { ctx.moveTo(px, py - 38); ctx.lineTo(px, py + 38); }
      ctx.stroke();
    }
  }
}

export function drawTram(ctx, G) {
  const tr = G.tram;
  const active = G.machines['tram-clutch'].on > 0.5;
  ctx.save();
  ctx.translate(tr.x, tr.y);
  // keep the roof up: flip for westbound, quarter-turn only on the bridge leg
  if (Math.abs(Math.cos(tr.angle)) > 0.7) ctx.scale(Math.cos(tr.angle) >= 0 ? 1 : -1, 1);
  else ctx.rotate(Math.sin(tr.angle) >= 0 ? Math.PI / 2 : -Math.PI / 2);
  ctx.fillStyle = 'rgba(25,18,10,0.3)';
  rr(ctx, -96, -34, 192, 84, 20); ctx.fill();
  // body, brass and teal, roof a touch lighter
  ctx.fillStyle = active ? '#2e7d74' : '#5c6e6a';
  rr(ctx, -98, -52, 196, 88, 18); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
  ctx.fillStyle = '#e8c87a';
  rr(ctx, -98, -52, 196, 26, 14); ctx.fill();
  // windows with passengers silhouetted
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = '#cfe8f2';
    rr(ctx, -82 + i * 46, -20, 34, 38, 7); ctx.fill();
    ctx.fillStyle = 'rgba(43,33,24,0.75)';
    ctx.beginPath(); ctx.arc(-65 + i * 46, 2, 9, 0, 6.29); ctx.fill();
  }
  // pantograph sparks when the clutch is in
  ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-30, -52); ctx.lineTo(0, -84); ctx.lineTo(34, -52); ctx.stroke();
  if (active && Math.sin(G.t * 23) > 0.55) {
    ctx.fillStyle = '#ffe89a';
    ctx.beginPath(); ctx.arc(0, -88, 8, 0, 6.29); ctx.fill();
  }
  // wheels
  ctx.fillStyle = '#33302c';
  for (const wx of [-64, 64]) { ctx.beginPath(); ctx.arc(wx, 42, 17, 0, 6.29); ctx.fill(); }
  ctx.restore();
  // the keeper rides the roof, scarf flying — vehicle, proven in one frame
  if (G.player.riding === 'tram') {
    drawStickman(ctx, tr.x, tr.y - 58, {
      h: 80, facing: Math.cos(tr.angle) >= 0 ? 1 : -1, pose: 'ride', phase: G.t,
      scarf: '#e8b13a', hat: '#b84a32',
    });
  }
}

function drawFerry(ctx, G) {
  const f = G.ferry;
  const active = G.machines['ferry-winch'].on > 0.5;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.fillStyle = 'rgba(18,34,48,0.4)';
  ctx.beginPath(); ctx.ellipse(0, 26, 104, 26, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = active ? '#8a5a38' : '#6e5138';
  ctx.beginPath();
  ctx.moveTo(-104, 8); ctx.lineTo(104, 8); ctx.lineTo(72, 44); ctx.lineTo(-72, 44);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
  ctx.fillStyle = '#c9a45c'; ctx.fillRect(-104, -6, 208, 16);
  // little cabin + lantern mast
  ctx.fillStyle = '#a87c50'; rr(ctx, -34, -58, 68, 54, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffe2a0'; rr(ctx, -22, -46, 44, 30, 6); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(58, -6); ctx.lineTo(58, -92); ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.arc(58, -98, 11, 0, 6.29); ctx.fill();
  ctx.restore();
  if (G.player.riding === 'ferry') {
    drawStickman(ctx, f.x - 62, f.y - 4, {
      h: 82, facing: 1, pose: 'ride', phase: G.t, scarf: '#e8b13a', hat: '#b84a32',
    });
  }
}

function drawBuilding(ctx, G, b) {
  const { x, y, w, d, h, kind, c } = b;
  // long afternoon shadow
  ctx.fillStyle = 'rgba(40,26,40,0.22)';
  ctx.beginPath();
  ctx.moveTo(x, y + d); ctx.lineTo(x + w, y + d);
  ctx.lineTo(x + w + h * 0.55, y + d + h * 0.30); ctx.lineTo(x + h * 0.55, y + d + h * 0.30);
  ctx.closePath(); ctx.fill();
  // front face
  ctx.fillStyle = shade(c, 0.82);
  ctx.fillRect(x, y + d - h, w, h);
  // side face
  ctx.fillStyle = shade(c, 0.66);
  ctx.beginPath();
  ctx.moveTo(x + w, y + d - h); ctx.lineTo(x + w + 26, y + d - h - 20);
  ctx.lineTo(x + w + 26, y + d - 20); ctx.lineTo(x + w, y + d);
  ctx.closePath(); ctx.fill();
  // roof
  ctx.fillStyle = kind === 'glass' ? 'rgba(190,235,220,0.92)' : shade(c, 1.22);
  ctx.beginPath();
  ctx.moveTo(x, y + d - h); ctx.lineTo(x + 26, y + d - h - 20);
  ctx.lineTo(x + w + 26, y + d - h - 20); ctx.lineTo(x + w, y + d - h);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(43,33,24,0.55)'; ctx.lineWidth = 4; ctx.stroke();
  // windows on the front, lit when the lanterns are on
  const lit = G.machines['lanterns'].on > 0.5;
  const cols = Math.max(2, Math.floor(w / 62));
  const rows = Math.max(1, Math.floor(h / 74));
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    ctx.fillStyle = lit ? '#ffd76a' : 'rgba(220,238,248,0.85)';
    rr(ctx, x + 22 + i * (w - 44) / Math.max(1, cols - 1 || 1) - 13,
       y + d - h + 24 + j * 66, 26, 34, 6);
    if (cols === 1) rr(ctx, x + w / 2 - 13, y + d - h + 24 + j * 66, 26, 34, 6);
    ctx.fill();
  }
  // door
  ctx.fillStyle = '#4a3421';
  rr(ctx, x + w / 2 - 19, y + d - 58, 38, 58, 9); ctx.fill();

  if (kind === 'tower') drawClockTower(ctx, G, b);
  else if (kind === 'lighthouse') {
    // red-and-cream bands and a lamp room — the east horizon marker
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#c44a3a' : '#f0e6d2';
      const bw = w * (1 - i * 0.09);
      ctx.fillRect(x + (w - bw) / 2, y + d - h + i * h / 5, bw, h / 5);
    }
    ctx.fillStyle = '#33404e';
    ctx.fillRect(x + w * 0.28, y + d - h - 64, w * 0.44, 64);
    ctx.fillStyle = '#ffe89a';
    ctx.beginPath(); ctx.arc(x + w / 2, y + d - h - 32, 19, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#c44a3a';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.18, y + d - h - 64); ctx.lineTo(x + w / 2, y + d - h - 122);
    ctx.lineTo(x + w * 0.82, y + d - h - 64); ctx.closePath(); ctx.fill();
    const beam = ctx.createRadialGradient(x + w / 2, y + d - h - 32, 8, x + w / 2, y + d - h - 32, 330);
    beam.addColorStop(0, 'rgba(255,232,154,0.34)'); beam.addColorStop(1, 'rgba(255,232,154,0)');
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.arc(x + w / 2, y + d - h - 32, 330, 0, 6.29); ctx.fill();
  }
  else if (kind === 'foundry') {
    for (const cx of [x + w * 0.24, x + w * 0.72]) {
      ctx.fillStyle = '#5c4a42'; ctx.fillRect(cx - 17, y + d - h - 118, 34, 104);
      ctx.fillStyle = '#7a655c'; ctx.fillRect(cx - 22, y + d - h - 128, 44, 16);
      // smoke puffs drift with the bellows
      const puff = G.machines['bellows'].on > 0.5 ? 1 : 0.45;
      for (let i = 0; i < 3; i++) {
        const ph = (G.t * 0.24 * puff + i / 3) % 1;
        ctx.fillStyle = `rgba(230,225,220,${0.5 * (1 - ph)})`;
        ctx.beginPath();
        ctx.arc(cx + ph * 64, y + d - h - 140 - ph * 92, 15 + ph * 30, 0, 6.29);
        ctx.fill();
      }
    }
    if (G.machines['bellows'].on > 0.5) { // furnace mouth glow
      ctx.fillStyle = `rgba(255,${140 + Math.sin(G.t * 9) * 40 | 0},50,0.9)`;
      ctx.beginPath(); ctx.arc(x + w * 0.5, y + d - 34, 26, 0, 6.29); ctx.fill();
    }
  } else if (kind === 'glass') {
    ctx.strokeStyle = 'rgba(90,140,125,0.8)'; ctx.lineWidth = 5;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(x + w * i / 4, y + d - h);
      ctx.lineTo(x + w * i / 4 + 26, y + d - h - 20);
      ctx.stroke();
    }
    if (G.machines['dome-crank'].on > 0.5) { // dome cracked open, leaves spilling
      ctx.fillStyle = '#5f9a52';
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.ellipse(x + 30 + i * w / 6, y + d - h - 26 - Math.sin(G.t * 2 + i) * 5, 24, 13, i, 0, 6.29);
        ctx.fill();
      }
    }
  } else if (kind === 'shop' || kind === 'stall') {
    // striped awning — market colour at a glance
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#e8dcc0' : shade(c, 1.05);
      ctx.beginPath();
      ctx.moveTo(x + 8 + i * (w - 16) / 6, y + d - 66);
      ctx.lineTo(x + 8 + (i + 1) * (w - 16) / 6, y + d - 66);
      ctx.lineTo(x + 2 + (i + 1) * (w - 16) / 6, y + d - 40);
      ctx.lineTo(x + 2 + i * (w - 16) / 6, y + d - 40);
      ctx.closePath(); ctx.fill();
    }
  } else if (kind === 'barn') {
    ctx.strokeStyle = 'rgba(90,50,36,0.7)'; ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x + w / 2 - 34, y + d - 84); ctx.lineTo(x + w / 2 + 34, y + d);
    ctx.moveTo(x + w / 2 + 34, y + d - 84); ctx.lineTo(x + w / 2 - 34, y + d);
    ctx.stroke();
  }
}

function drawClockTower(ctx, G, b) {
  const cx = b.x + b.w / 2, topY = b.y + b.d - b.h;
  // spire
  ctx.fillStyle = '#3e5a7a';
  ctx.beginPath();
  ctx.moveTo(b.x - 8, topY - 16); ctx.lineTo(cx + 13, topY - 168); ctx.lineTo(b.x + b.w + 34, topY - 16);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = '#e8b13a';
  ctx.beginPath(); ctx.arc(cx + 13, topY - 178, 12, 0, 6.29); ctx.fill();
  // clock face — hands turn once the clock machine is engaged
  const clockOn = G.machines['clock'].on > 0.5;
  const ang = clockOn ? G.t * 0.5 : 2.4;
  ctx.fillStyle = '#f4ead2';
  ctx.beginPath(); ctx.arc(cx, topY + 74, 56, 0, 6.29); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * 6.283;
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 44, topY + 74 + Math.sin(a) * 44, 4, 0, 6.29); ctx.fill();
  }
  ctx.strokeStyle = INK; ctx.lineCap = 'round';
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(cx, topY + 74);
  ctx.lineTo(cx + Math.cos(ang) * 34, topY + 74 + Math.sin(ang) * 34); ctx.stroke();
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(cx, topY + 74);
  ctx.lineTo(cx + Math.cos(ang * 12) * 46, topY + 74 + Math.sin(ang * 12) * 46); ctx.stroke();
  // belfry arches
  ctx.fillStyle = 'rgba(30,40,60,0.85)';
  for (const ax of [cx - 52, cx - 6, cx + 40]) { rr(ctx, ax, topY + 152, 30, 52, 14); ctx.fill(); }
}

function drawMachine(ctx, G, m) {
  const st = G.machines[m.id];
  const on = st.on;
  const near = G.nearMachine === m.id;
  // plinth + status ring: gold and turning once engaged, grey before
  ctx.fillStyle = 'rgba(40,28,18,0.28)';
  ctx.beginPath(); ctx.ellipse(m.x, m.y + 8, 62, 20, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = on > 0.5 ? '#e8b13a' : 'rgba(240,230,210,0.75)';
  ctx.lineWidth = near ? 7 : 4;
  ctx.setLineDash(on > 0.5 ? [16, 12] : []);
  ctx.lineDashOffset = -G.t * 40;
  ctx.beginPath(); ctx.ellipse(m.x, m.y + 6, 66, 24, 0, 0, 6.29); ctx.stroke();
  ctx.setLineDash([]);
  if (near && on <= 0.5) { // gentle pulse so the eye lands on the task
    ctx.strokeStyle = `rgba(255,214,106,${0.55 + Math.sin(G.t * 5) * 0.3})`;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(m.x, m.y + 6, 80 + Math.sin(G.t * 5) * 6, 30, 0, 0, 6.29); ctx.stroke();
  }

  const spin = on > 0.05 ? G.t * 2.6 : 0.6;
  if (m.kind === 'lever') {
    // the big two-hand lever: base housing, long arm, brass grip
    ctx.fillStyle = '#5a4632'; rr(ctx, m.x - 34, m.y - 66, 68, 70, 10); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#c9a45c';
    ctx.beginPath(); ctx.arc(m.x, m.y - 58, 17, 0, 6.29); ctx.fill(); ctx.stroke();
    const pull = G.player.pose === 'pull' && G.nearMachine === m.id
      ? 0.55 + Math.sin(G.t * 2.2) * 0.16
      : on * 0.9;
    const gx = m.x + Math.sin(-0.5 + pull) * 100;
    const gy = m.y - 58 - Math.cos(-0.5 + pull) * 100;
    ctx.strokeStyle = '#7a4a28'; ctx.lineWidth = 15; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(m.x, m.y - 58); ctx.lineTo(gx, gy); ctx.stroke();
    ctx.fillStyle = '#e8b13a';
    ctx.beginPath(); ctx.arc(gx, gy, 19, 0, 6.29); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
    m.gripX = gx; m.gripY = gy;
  } else if (m.kind === 'wheel') {
    ctx.fillStyle = '#5a4632'; rr(ctx, m.x - 30, m.y - 52, 60, 56, 9); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
    ctx.save(); ctx.translate(m.x, m.y - 84); ctx.rotate(spin);
    ctx.strokeStyle = on > 0.5 ? '#e8b13a' : '#a8895a'; ctx.lineWidth = 11;
    ctx.beginPath(); ctx.arc(0, 0, 44, 0, 6.29); ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 44, Math.sin(a) * 44); ctx.stroke();
      ctx.fillStyle = '#7a4a28';
      ctx.beginPath(); ctx.arc(Math.cos(a) * 52, Math.sin(a) * 52, 9, 0, 6.29); ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = '#c9a45c';
    ctx.beginPath(); ctx.arc(m.x, m.y - 84, 12, 0, 6.29); ctx.fill();
  } else if (m.kind === 'pump') {
    ctx.fillStyle = '#3e6a7a'; rr(ctx, m.x - 36, m.y - 92, 72, 96, 12); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
    const piston = on > 0.05 ? Math.sin(G.t * 7) * 20 : 0;
    ctx.fillStyle = '#c9a45c'; ctx.fillRect(m.x - 9, m.y - 138 + piston, 18, 52);
    ctx.beginPath(); ctx.arc(m.x, m.y - 144 + piston, 16, 0, 6.29); ctx.fill(); ctx.stroke();
    // outflow pipe with water once running
    ctx.strokeStyle = '#2e4a56'; ctx.lineWidth = 13; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(m.x + 36, m.y - 30); ctx.lineTo(m.x + 86, m.y - 30); ctx.lineTo(m.x + 86, m.y + 2); ctx.stroke();
    if (on > 0.5) {
      ctx.strokeStyle = 'rgba(150,220,255,0.9)'; ctx.lineWidth = 8;
      ctx.setLineDash([14, 10]); ctx.lineDashOffset = -G.t * 220;
      ctx.beginPath(); ctx.moveTo(m.x + 86, m.y); ctx.lineTo(m.x + 86, m.y + 34); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(120,200,245,0.55)';
      ctx.beginPath(); ctx.ellipse(m.x + 86, m.y + 40, 44, 13, 0, 0, 6.29); ctx.fill();
    }
    if (m.id === 'sprinklers' && on > 0.5) {
      ctx.strokeStyle = 'rgba(170,230,255,0.75)'; ctx.lineWidth = 5;
      for (let i = 0; i < 7; i++) {
        const a = -2.6 + i * 0.42 + Math.sin(G.t * 3) * 0.1;
        ctx.beginPath(); ctx.moveTo(m.x, m.y - 120);
        ctx.quadraticCurveTo(m.x + Math.cos(a) * 130, m.y - 120 + Math.sin(a) * 130 - 60,
                             m.x + Math.cos(a) * 210, m.y + 16);
        ctx.stroke();
      }
    }
  } else if (m.kind === 'mill') {
    // windmill tower with four sails
    ctx.fillStyle = '#c9b18a';
    ctx.beginPath();
    ctx.moveTo(m.x - 46, m.y + 4); ctx.lineTo(m.x - 26, m.y - 196);
    ctx.lineTo(m.x + 26, m.y - 196); ctx.lineTo(m.x + 46, m.y + 4);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#8a5a38';
    ctx.beginPath(); ctx.moveTo(m.x - 38, m.y - 192); ctx.lineTo(m.x, m.y - 246); ctx.lineTo(m.x + 38, m.y - 192);
    ctx.closePath(); ctx.fill();
    ctx.save(); ctx.translate(m.x, m.y - 196); ctx.rotate(on > 0.05 ? G.t * 1.15 : 0.4);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = '#e8dcc0';
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(16, -128); ctx.lineTo(52, -118); ctx.lineTo(20, -8);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(90,66,40,0.7)'; ctx.lineWidth = 4; ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = '#5a3d24';
    ctx.beginPath(); ctx.arc(m.x, m.y - 196, 13, 0, 6.29); ctx.fill();
  } else if (m.kind === 'crane') {
    // dock crane: mast, jib over the street, counterweight — the crate
    // itself is drawn later so it can pass over the player's head
    ctx.fillStyle = '#6e5138'; rr(ctx, m.x - 30, m.y - 230, 60, 234, 10); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 16; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(m.x, m.y - 222); ctx.lineTo(m.x + 238, m.y - 262); ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(m.x, m.y - 222); ctx.lineTo(m.x - 96, m.y - 196); ctx.stroke();
    ctx.fillStyle = '#4a4238'; rr(ctx, m.x - 132, m.y - 214, 52, 62, 8); ctx.fill();
    // warning bell on the mast, swinging before each sweep
    const bellSwing = Math.sin(G.t * 6) * (G.crane.bell > 0 ? 0.5 : 0.06);
    ctx.save(); ctx.translate(m.x + 44, m.y - 206); ctx.rotate(bellSwing);
    ctx.fillStyle = '#e8b13a';
    ctx.beginPath();
    ctx.moveTo(-17, 22); ctx.quadraticCurveTo(-14, -16, 0, -20);
    ctx.quadraticCurveTo(14, -16, 17, 22); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  } else if (m.kind === 'hammer') {
    ctx.fillStyle = '#5c4a42'; rr(ctx, m.x - 44, m.y - 40, 88, 44, 8); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
    const liftA = on > 0.05 ? Math.abs(Math.sin(G.t * 3.4)) * 0.85 : 0.15;
    ctx.save(); ctx.translate(m.x - 30, m.y - 118); ctx.rotate(-liftA);
    ctx.fillStyle = '#7a4a28'; ctx.fillRect(0, -9, 118, 18);
    ctx.fillStyle = '#4a4238'; rr(ctx, 104, -30, 44, 60, 8); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#6e5138'; ctx.fillRect(m.x - 42, m.y - 122, 24, 86);
    if (on > 0.5 && Math.sin(G.t * 3.4) > 0.96) { // spark burst on the strike
      ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const a = -0.4 - i * 0.45;
        ctx.beginPath(); ctx.moveTo(m.x + 60, m.y - 44);
        ctx.lineTo(m.x + 60 + Math.cos(a) * 44, m.y - 44 + Math.sin(a) * 44); ctx.stroke();
      }
    }
  } else if (m.kind === 'bell') {
    ctx.fillStyle = '#6e5138';
    ctx.fillRect(m.x - 52, m.y - 168, 18, 172);
    ctx.fillRect(m.x + 34, m.y - 168, 18, 172);
    ctx.fillRect(m.x - 64, m.y - 186, 128, 24);
    const swing = on > 0.05 ? Math.sin(G.t * 2.8) * 0.42 : 0.05;
    ctx.save(); ctx.translate(m.x, m.y - 162); ctx.rotate(swing);
    ctx.fillStyle = on > 0.5 ? '#e8b13a' : '#b89a5a';
    ctx.beginPath();
    ctx.moveTo(-40, 66); ctx.quadraticCurveTo(-34, -6, 0, -14);
    ctx.quadraticCurveTo(34, -6, 40, 66); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#8a6d2e'; ctx.fillRect(-46, 60, 92, 14);
    ctx.restore();
    if (on > 0.5) { // sound rings
      ctx.strokeStyle = `rgba(255,224,150,${0.5 - (G.t % 1) * 0.4})`; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(m.x, m.y - 110, 60 + (G.t % 1) * 90, 0, 6.29); ctx.stroke();
    }
  }
  // engaged sparkle: a few gold motes rising off a running machine
  if (on > 0.5) {
    ctx.fillStyle = 'rgba(255,214,106,0.85)';
    for (let i = 0; i < 3; i++) {
      const ph = (G.t * 0.7 + i / 3 + m.x * 0.001) % 1;
      ctx.beginPath();
      ctx.arc(m.x + Math.sin(ph * 9 + i) * 30, m.y - 60 - ph * 90, 4.5 * (1 - ph) + 1.5, 0, 6.29);
      ctx.fill();
    }
  }
}

function drawCraneCrate(ctx, G) {
  const c = G.crane;
  const m = MACHINES.find((k) => k.id === 'crane-win');
  // cable from jib tip to the crate
  ctx.strokeStyle = 'rgba(40,32,24,0.9)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(m.x + 238, m.y - 262); ctx.lineTo(c.crateX, c.crateY - 46); ctx.stroke();
  // shadow on the street — the readable danger zone
  ctx.fillStyle = c.bell > 0 ? 'rgba(190,60,40,0.34)' : 'rgba(30,20,12,0.30)';
  ctx.beginPath(); ctx.ellipse(c.crateX, c.shadowY, 66, 22, 0, 0, 6.29); ctx.fill();
  if (c.bell > 0) {
    ctx.strokeStyle = 'rgba(220,80,50,0.8)'; ctx.lineWidth = 4; ctx.setLineDash([12, 10]);
    ctx.beginPath(); ctx.ellipse(c.crateX, c.shadowY, 78, 27, 0, 0, 6.29); ctx.stroke();
    ctx.setLineDash([]);
  }
  // the crate itself, swinging a little
  ctx.save(); ctx.translate(c.crateX, c.crateY); ctx.rotate(Math.sin(G.t * 1.7) * 0.07);
  ctx.fillStyle = '#a87c50'; rr(ctx, -52, -46, 104, 92, 8); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
  ctx.strokeStyle = 'rgba(90,60,32,0.8)'; ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-52, -46); ctx.lineTo(52, 46); ctx.moveTo(52, -46); ctx.lineTo(-52, 46);
  ctx.stroke();
  ctx.restore();
}

function drawDressing(ctx, G, d) {
  const s = d.s;
  if (d.kind === 'tree') {
    ctx.fillStyle = 'rgba(30,40,20,0.25)';
    ctx.beginPath(); ctx.ellipse(d.x + 14, d.y + 4, 40 * s, 13 * s, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#5a3d24'; ctx.lineWidth = 11 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x, d.y - 52 * s); ctx.stroke();
    const greens = ['#4a7d3e', '#5c8f4a', '#3e6e34'];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = greens[i];
      ctx.beginPath();
      ctx.arc(d.x + (i - 1) * 24 * s, d.y - (66 + (i === 1 ? 20 : 0)) * s, 29 * s, 0, 6.29);
      ctx.fill();
    }
  } else if (d.kind === 'lamp') {
    ctx.strokeStyle = '#3a342c'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x, d.y - 86 * s); ctx.stroke();
    const lit = G.machines['lanterns'].on > 0.5;
    if (lit) {
      const glow = ctx.createRadialGradient(d.x, d.y - 96 * s, 4, d.x, d.y - 96 * s, 66 * s);
      glow.addColorStop(0, 'rgba(255,214,106,0.55)'); glow.addColorStop(1, 'rgba(255,214,106,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(d.x, d.y - 96 * s, 66 * s, 0, 6.29); ctx.fill();
    }
    ctx.fillStyle = lit ? '#ffd76a' : '#d8e4ea';
    ctx.beginPath(); ctx.arc(d.x, d.y - 96 * s, 13 * s, 0, 6.29); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  } else if (d.kind === 'crate') {
    ctx.fillStyle = '#9c7448'; rr(ctx, d.x - 30 * s, d.y - 52 * s, 60 * s, 52 * s, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(80,54,28,0.8)'; ctx.lineWidth = 5;
    ctx.strokeRect(d.x - 30 * s, d.y - 52 * s, 60 * s, 52 * s);
    ctx.beginPath();
    ctx.moveTo(d.x - 30 * s, d.y - 52 * s); ctx.lineTo(d.x + 30 * s, d.y);
    ctx.moveTo(d.x + 30 * s, d.y - 52 * s); ctx.lineTo(d.x - 30 * s, d.y);
    ctx.stroke();
  } else if (d.kind === 'barrel') {
    ctx.fillStyle = '#7a5a3a';
    ctx.beginPath(); ctx.ellipse(d.x, d.y - 30 * s, 26 * s, 32 * s, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(60,40,20,0.8)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(d.x, d.y - 46 * s, 25 * s, 9 * s, 0, 0, 6.29); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(d.x, d.y - 16 * s, 25 * s, 9 * s, 0, 0, 6.29); ctx.stroke();
  } else if (d.kind === 'wheat') {
    ctx.strokeStyle = '#d9b45a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      const sway = Math.sin(G.t * 1.6 + d.x * 0.02 + i) * 6;
      ctx.beginPath(); ctx.moveTo(d.x + i * 9 * s, d.y);
      ctx.quadraticCurveTo(d.x + i * 11 * s, d.y - 34 * s, d.x + i * 13 * s + sway, d.y - 58 * s);
      ctx.stroke();
      ctx.fillStyle = '#e8c87a';
      ctx.beginPath(); ctx.ellipse(d.x + i * 13 * s + sway, d.y - 62 * s, 6 * s, 11 * s, 0.3, 0, 6.29); ctx.fill();
    }
  } else { // shrub
    ctx.fillStyle = d.hue > 0.5 ? '#5c9a52' : '#4a8a44';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(d.x + (i - 1) * 22 * s, d.y - 18 * s - (i === 1 ? 12 * s : 0), 24 * s, 0, 6.29);
      ctx.fill();
    }
    ctx.fillStyle = '#e88ab0';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(d.x + Math.sin(i * 2.4 + d.x) * 26 * s, d.y - 30 * s + Math.cos(i * 1.7) * 12 * s, 5, 0, 6.29);
      ctx.fill();
    }
  }
}

function drawGears(ctx, G, seen) {
  for (const g of G.gears) {
    if (g.taken || !seen(g.x, g.y, 40)) continue;
    const bob = Math.sin(G.t * 3 + g.spin) * 5;
    ctx.save(); ctx.translate(g.x, g.y - 22 + bob); ctx.rotate(G.t * 1.8 + g.spin);
    ctx.fillStyle = '#e8b13a';
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-5, -24, 10, 13);
    }
    ctx.beginPath(); ctx.arc(0, 0, 17, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#8a6d2e';
    ctx.beginPath(); ctx.arc(0, 0, 7, 0, 6.29); ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(30,20,10,0.25)';
    ctx.beginPath(); ctx.ellipse(g.x, g.y + 4, 20, 7, 0, 0, 6.29); ctx.fill();
  }
}

function drawLanternStrings(ctx, G) {
  // catenary strings over the lantern quarter streets
  const spans = [[[2700, 470], [3000, 470]], [[2760, 860], [3080, 860]], [[2860, 430], [2860, 860]]];
  for (const [[x0, y0], [x1, y1]] of spans) {
    ctx.strokeStyle = 'rgba(40,32,50,0.8)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x0, y0 - 150);
    ctx.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 - 96, x1, y1 - 150);
    ctx.stroke();
    const cols = ['#ffd76a', '#ff9a6a', '#9ad8ff', '#c4a8ff'];
    for (let i = 1; i < 9; i++) {
      const u = i / 9;
      const px = (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * (x0 + x1) / 2 + u * u * x1;
      const py = (1 - u) * (1 - u) * (y0 - 150) + 2 * (1 - u) * u * ((y0 + y1) / 2 - 96) + u * u * (y1 - 150);
      ctx.fillStyle = cols[i % 4];
      ctx.beginPath(); ctx.ellipse(px, py + 16, 11, 15, 0, 0, 6.29); ctx.fill();
    }
  }
}

function drawBeacon(ctx, G) {
  const x = 2340, y = 900 - 190;
  const a = G.t * 0.7;
  const grad = ctx.createRadialGradient(x, y, 6, x, y, 520);
  grad.addColorStop(0, 'rgba(255,232,154,0.5)'); grad.addColorStop(1, 'rgba(255,232,154,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.arc(x, y, 520, a - 0.16, a + 0.16);
  ctx.closePath(); ctx.fill();
}
