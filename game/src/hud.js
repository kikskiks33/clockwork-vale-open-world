// The HUD carries all the words, so the city itself stays label-free:
// goal and counts top-left, a map that matches the world top-right, one
// instruction along the bottom, one contextual meter when it matters.

import { WORLD, CANAL, DISTRICTS, MACHINES, ROUTES } from './world.js';

const DISTRICT_NAMES = {
  dockside: 'Dockside', brassmarket: 'Brassmarket', millfield: 'Millfield',
  foundry: 'Foundry Row', glasshouse: 'Glasshouse', lantern: 'Lantern Quarter',
  tower: 'Tower Heights',
};

function panel(ctx, x, y, w, h, r = 16) {
  ctx.fillStyle = 'rgba(26,20,34,0.78)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = 'rgba(232,200,122,0.55)'; ctx.lineWidth = 2.5; ctx.stroke();
}

export function drawHud(ctx, G, vw, vh) {
  const done = Object.values(G.machines).filter((m) => m.on > 0.5).length;
  const shortcuts = MACHINES.filter((m) => m.link && G.machines[m.id].on > 0.5).length;

  // title + goal, top-left
  panel(ctx, 18, 16, 398, 118);
  ctx.fillStyle = '#f4ead2';
  ctx.font = '800 30px Georgia, serif';
  ctx.fillText('CLOCKWORK VALE', 38, 54);
  ctx.font = '700 21px system-ui, sans-serif';
  ctx.fillStyle = '#e8b13a';
  ctx.fillText(`MACHINES  ${done}/21`, 38, 88);
  ctx.fillStyle = '#cfe8f2';
  ctx.fillText(`SHORTCUTS  ${shortcuts}/7`, 238, 88);
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillStyle = '#d8cbb2';
  ctx.fillText(`⚙ ${G.gearsCollected} gears · rowboat F · 3 routes`, 38, 116);

  // one small link label while a machine drives its shortcut, so the
  // belt's cause and effect cannot be read as decoration
  if (G.linkLabel) {
    ctx.font = '800 20px system-ui, sans-serif';
    const w = ctx.measureText(G.linkLabel).width + 44;
    panel(ctx, vw / 2 - w / 2, 18, w, 46, 23);
    ctx.fillStyle = '#ffd76a'; ctx.textAlign = 'center';
    ctx.fillText(G.linkLabel, vw / 2, 49);
    ctx.textAlign = 'left';
  }

  drawMinimap(ctx, G, vw - 252, 16, 234, 158);

  // one instruction, bottom centre — always the next useful action
  const msg = G.prompt;
  if (msg) {
    ctx.font = '700 23px system-ui, sans-serif';
    const w = ctx.measureText(msg).width + 56;
    panel(ctx, vw / 2 - w / 2, vh - 74, w, 52, 26);
    ctx.fillStyle = '#ffe9b8';
    ctx.textAlign = 'center';
    ctx.fillText(msg, vw / 2, vh - 40);
    ctx.textAlign = 'left';
  }

  // contextual meter, bottom-right: engage progress or the crane bell
  if (G.meter) {
    const w = 252, x = vw - w - 20, y = vh - 96;
    panel(ctx, x, y, w, 74);
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillStyle = G.meter.danger ? '#ff9a7a' : '#ffe9b8';
    ctx.fillText(G.meter.label, x + 18, y + 28);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.roundRect(x + 18, y + 40, w - 36, 16, 8); ctx.fill();
    ctx.fillStyle = G.meter.danger ? '#e85a3a' : '#e8b13a';
    ctx.beginPath();
    ctx.roundRect(x + 18, y + 40, Math.max(10, (w - 36) * Math.min(1, G.meter.value)), 16, 8);
    ctx.fill();
  }

  // toast: what just changed in the world, in plain words
  if (G.toast && G.t - G.toastAt < 4.2) {
    const a = Math.min(1, (4.2 - (G.t - G.toastAt)) / 0.8);
    ctx.globalAlpha = a;
    ctx.font = '800 27px Georgia, serif';
    const w = ctx.measureText(G.toast).width + 64;
    panel(ctx, vw / 2 - w / 2, 84, w, 56, 28);
    ctx.fillStyle = '#ffe9b8'; ctx.textAlign = 'center';
    ctx.fillText(G.toast, vw / 2, 121);
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
  }

  if (G.mapOpen) drawBigMap(ctx, G, vw, vh);
  if (G.won) drawWin(ctx, G, vw, vh);
}

function drawMinimap(ctx, G, x, y, w, h) {
  panel(ctx, x, y, w, h);
  const sx = (w - 20) / WORLD.w, sy = (h - 20) / WORLD.h;
  for (const d of DISTRICTS) {
    ctx.fillStyle = d.ground;
    ctx.fillRect(x + 10 + d.x * sx, y + 10 + d.y * sy, d.w * sx, d.h * sy);
  }
  ctx.fillStyle = '#2e6a96';
  ctx.fillRect(x + 10, y + 10 + CANAL.top * sy, WORLD.w * sx, (CANAL.bottom - CANAL.top) * sy);
  // the three routes to the clock tower, colour-coded on both maps
  for (const route of ROUTES) {
    ctx.strokeStyle = route.color; ctx.lineWidth = 3; ctx.lineJoin = 'round';
    ctx.beginPath();
    route.pts.forEach(([px, py], i) => {
      const mx = x + 10 + px * sx, my = y + 10 + py * sy;
      if (i === 0) ctx.moveTo(mx, my); else ctx.lineTo(mx, my);
    });
    ctx.stroke();
  }
  // rowboat marker on the canal
  ctx.fillStyle = '#7ac8f2';
  ctx.beginPath();
  ctx.arc(x + 10 + G.boat.x * sx, y + 10 + G.boat.y * sy, 4.5, 0, 6.29);
  ctx.fill();
  // machines: gold once turning, pale before
  for (const m of MACHINES) {
    ctx.fillStyle = G.machines[m.id].on > 0.5 ? '#e8b13a' : 'rgba(244,234,210,0.8)';
    ctx.beginPath();
    ctx.arc(x + 10 + m.x * sx, y + 10 + m.y * sy, 3.4, 0, 6.29);
    ctx.fill();
  }
  // player + tram
  ctx.fillStyle = '#ff5a3a';
  ctx.beginPath(); ctx.arc(x + 10 + G.player.x * sx, y + 10 + G.player.y * sy, 5.5, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#2e7d74';
  ctx.fillRect(x + 10 + G.tram.x * sx - 5, y + 10 + G.tram.y * sy - 4, 10, 8);
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillStyle = '#d8cbb2';
  ctx.fillText('MAP · M', x + 14, y + h - 10);
}

function drawBigMap(ctx, G, vw, vh) {
  ctx.fillStyle = 'rgba(16,12,26,0.72)';
  ctx.fillRect(0, 0, vw, vh);
  const w = Math.min(vw - 140, 980), h = w * WORLD.h / WORLD.w;
  const x = vw / 2 - w / 2, y = vh / 2 - h / 2;
  panel(ctx, x - 18, y - 58, w + 36, h + 92, 20);
  ctx.fillStyle = '#f4ead2';
  ctx.font = '800 30px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('Clockwork Vale — seven districts, one canal', vw / 2, y - 18);
  ctx.textAlign = 'left';
  const sx = w / WORLD.w, sy = h / WORLD.h;
  for (const d of DISTRICTS) {
    ctx.fillStyle = d.ground;
    ctx.beginPath();
    ctx.roundRect(x + d.x * sx, y + d.y * sy, d.w * sx, d.h * sy, 14);
    ctx.fill();
    ctx.fillStyle = 'rgba(38,28,18,0.9)';
    ctx.font = '800 21px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(DISTRICT_NAMES[d.id], x + (d.x + d.w / 2) * sx, y + (d.y + 92) * sy);
    ctx.textAlign = 'left';
  }
  ctx.fillStyle = '#2e6a96';
  ctx.fillRect(x, y + CANAL.top * sy, w, (CANAL.bottom - CANAL.top) * sy);
  ctx.fillStyle = '#cfe8f2';
  ctx.font = '700 18px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('— the canal —', vw / 2, y + (CANAL.top + 118) * sy);
  ctx.textAlign = 'left';
  for (const route of ROUTES) {
    ctx.strokeStyle = route.color; ctx.lineWidth = 5; ctx.lineJoin = 'round';
    ctx.setLineDash(route.id === 'canal' ? [12, 9] : []);
    ctx.beginPath();
    route.pts.forEach(([px, py], i) => {
      if (i === 0) ctx.moveTo(x + px * sx, y + py * sy);
      else ctx.lineTo(x + px * sx, y + py * sy);
    });
    ctx.stroke();
  }
  ctx.setLineDash([]);
  // route legend along the bottom of the map panel
  ctx.font = '800 19px system-ui, sans-serif';
  let lx = x + 16;
  for (const route of ROUTES) {
    ctx.fillStyle = route.color;
    ctx.fillRect(lx, y + h + 14, 30, 7);
    ctx.fillText(route.name, lx + 40, y + h + 24);
    lx += 40 + ctx.measureText(route.name).width + 34;
  }
  for (const m of MACHINES) {
    ctx.fillStyle = G.machines[m.id].on > 0.5 ? '#e8b13a' : '#f4ead2';
    ctx.beginPath(); ctx.arc(x + m.x * sx, y + m.y * sy, 6, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(43,33,24,0.7)'; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.fillStyle = '#ff5a3a';
  ctx.beginPath(); ctx.arc(x + G.player.x * sx, y + G.player.y * sy, 9, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#d8cbb2';
  ctx.font = '600 18px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('gold dots are turning · pale dots are waiting · M to close', vw / 2, y + h + 62);
  ctx.textAlign = 'left';
}

function drawWin(ctx, G, vw, vh) {
  ctx.fillStyle = 'rgba(16,12,26,0.55)';
  ctx.fillRect(0, 0, vw, vh);
  const w = 640, h = 270, x = vw / 2 - w / 2, y = vh / 2 - h / 2;
  panel(ctx, x, y, w, h, 24);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b8';
  ctx.font = '800 44px Georgia, serif';
  ctx.fillText('The whole city turns.', vw / 2, y + 82);
  ctx.font = '600 23px system-ui, sans-serif';
  ctx.fillStyle = '#f4ead2';
  ctx.fillText('21 machines engaged · 7 shortcuts open', vw / 2, y + 132);
  ctx.fillText(`${G.gearsCollected} gears gathered on the way`, vw / 2, y + 170);
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillStyle = '#e8b13a';
  ctx.fillText('Keep wandering — or press R to wind the city down', vw / 2, y + 224);
  ctx.textAlign = 'left';
}
