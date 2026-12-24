// Clockwork Vale — turn one machine here, open a road across the canal.
// The whole city is walkable from the first second; the 21 machines are
// how its 7 shortcuts open. Hold E at a machine to engage it to the city
// shaft, ride the tram and the ferry once their clutches are in, and mind
// the dock crane: the bell rings before the crate sweeps.

import { WORLD, CANAL, BUILDINGS, MACHINES, BRIDGES, gearScatter, dressing } from './world.js';
import { drawWorld } from './render.js';
import { drawHud } from './hud.js';
import { makeRowboat, steerRowboat } from './vehicles.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let vw = 1280, vh = 720;
function resize() {
  vw = canvas.width = window.innerWidth;
  vh = canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

const TOASTS = {
  'bridge-lever': 'The bridge is coming down across the canal!',
  'tram-clutch': 'The tram is rolling — board it with F',
  'crane-win': 'The crane lift is yours — stand in its shadow ring',
  'ferry-winch': 'The ferry is crossing — board it with F',
  'sluice': 'The Millfield bridge is down!',
  'zipline': 'The zipline to Tower Heights is taut!',
  'gate-winch': 'The gate to Tower Heights swings open!',
};

function freshState() {
  const machines = {};
  for (const m of MACHINES) machines[m.id] = { on: 0, target: 0 };
  return {
    t: 0,
    cam: { x: 1310, y: 1400, zoom: 0.92 },
    player: { x: 1240, y: 1460, facing: 1, pose: 'idle', phase: 0, riding: null, grip: null, duck: false },
    machines,
    gears: gearScatter(),
    gearsCollected: 0,
    dressing: dressing(),
    npcs: makeNpcs(),
    tram: { x: 1310, y: 1000, angle: Math.PI / 2, seg: 4, u: 0 },
    ferry: { x: 620, y: 1310, dir: -1 },
    boat: makeRowboat(),
    linkLabel: null,
    crane: { crateX: 668, crateY: 1290, shadowY: 1560, bell: 0, phase: 0 },
    nearMachine: null,
    engage: 0,
    prompt: 'Walk with WASD · hold E at the big lever',
    meter: null,
    toast: null, toastAt: -99,
    mapOpen: false,
    won: false,
    zipline: null,
  };
}

function makeNpcs() {
  const folk = [
    { x: 1180, y: 1680, scarf: '#3a7ca8', hat: '#e8dcc0' },
    { x: 1520, y: 1620, scarf: '#b84a6e', hat: '#5a4632' },
    { x: 700, y: 1700, scarf: '#4a8a44', hat: '#c9a45c' },
    { x: 2400, y: 1700, scarf: '#c46a2a', hat: '#e8dcc0' },
    { x: 1200, y: 640, scarf: '#7a5aa8', hat: '#3e5a7a' },
    { x: 2050, y: 640, scarf: '#e8b13a', hat: '#8a4a6e' },
    { x: 2900, y: 980, scarf: '#2e7d74', hat: '#b84a32' },
    { x: 420, y: 700, scarf: '#a85f4a', hat: '#4a4238' },
  ];
  return folk.map((n, i) => ({
    ...n, h: 76, facing: i % 2 ? -1 : 1, pose: 'walk', phase: i * 1.7,
    homeX: n.x, homeY: n.y, wander: i * 2.3,
  }));
}

let G = freshState();
const keys = {};
window.addEventListener('keydown', (e) => {
  keys[e.key.toLowerCase()] = true;
  if (e.key.toLowerCase() === 'm') G.mapOpen = !G.mapOpen;
  if (e.key.toLowerCase() === 'r' && G.won) G = freshState();
  if (e.key.toLowerCase() === 'f') tryBoard();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase())) e.preventDefault();
});
window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

// ---- staged screenshots: ?shot=cover|tram|crane|ferry freezes a real
// moment of play (same code paths, fixed clock) for the dossier.
const shot = new URLSearchParams(location.search).get('shot');
function stageShot(name) {
  const on = (id, v = 1) => { G.machines[id].on = v; G.machines[id].target = v; };
  if (name === 'cover') {
    // second 7: both hands hauling the lever, belt taut to the pulley,
    // bridge half down, tram waiting on the far bank, tower beyond
    G.t = 7.0;
    on('bridge-lever', 0.42); on('tram-clutch');
    G.player.x = 1102; G.player.y = 1402; G.player.facing = 1; G.player.pose = 'pull';
    G.player.grip = { x: 1179, y: 1254 }; G.player.phase = 7.0;
    G.nearMachine = 'bridge-lever';
    G.tram.x = 1700; G.tram.y = 1000; G.tram.angle = Math.PI;
    G.cam = { x: 1500, y: 1130, zoom: 0.68 };
    G.prompt = 'Hold E — engage the bridge lever';
    G.meter = { label: 'ENGAGING · BRIDGE LEVER', value: 0.42 };
    G.linkLabel = '[E] HOLD → EAST BRIDGE LOWERING';
    G.frozen = true;
  } else if (name === 'boat') {
    // steering the rowboat east under the open bridge, wake trailing,
    // tram crossing overhead — a vehicle you drive, not a ride
    G.t = 21.0;
    on('bridge-lever'); on('tram-clutch'); on('carousel'); on('lanterns'); on('dock-pump');
    G.player.riding = 'boat';
    G.boat.x = 1620; G.boat.y = 1152; G.boat.angle = -0.06; G.boat.wake = 1;
    G.player.x = 1620; G.player.y = 1146; G.player.pose = 'row'; G.player.facing = 1;
    G.tram.x = 1310; G.tram.y = 1140; G.tram.angle = Math.PI / 2;
    G.cam = { x: 1560, y: 1160, zoom: 0.86 };
    G.prompt = 'Steering the rowboat · WASD row · F step ashore';
    G.meter = { label: 'CANAL ROUTE · EAST', value: 0.55 };
    G.frozen = true;
  } else if (name === 'city') {
    // the whole vale at once: seven districts, the canal, landmarks,
    // shortcuts open and shut, three routes on the minimap
    G.t = 64.0;
    for (const id of ['bridge-lever', 'tram-clutch', 'carousel', 'dock-pump',
      'windmill', 'bellows', 'sprinklers', 'lanterns', 'clock', 'ferry-winch']) on(id);
    G.player.riding = 'boat';
    G.boat.x = 1700; G.boat.y = 1140; G.boat.angle = 0; G.boat.wake = 0.8;
    G.player.x = 1700; G.player.y = 1134; G.player.pose = 'row'; G.player.facing = 1;
    G.tram.x = 1310; G.tram.y = 1140; G.tram.angle = Math.PI / 2;
    G.cam = { x: 1700, y: 1120, zoom: 0.335 };
    G.prompt = '7 districts · 3 routes to the clock tower · M map';
    G.frozen = true;
  } else if (name === 'crane') {
    G.t = 38.0;
    on('bridge-lever'); on('tram-clutch'); on('dock-pump');
    G.player.x = 640; G.player.y = 1588; G.player.facing = 1; G.player.pose = 'duck';
    G.crane.crateX = 668; G.crane.crateY = 1330; G.crane.shadowY = 1560; G.crane.bell = 1;
    G.cam = { x: 560, y: 1420, zoom: 0.9 };
    G.prompt = 'The bell! Duck with C under the crate';
    G.meter = { label: '⚠ CRANE BELL — DUCK!', value: 0.78, danger: true };
    G.frozen = true;
  } else if (name === 'ferry') {
    G.t = 54.0;
    on('bridge-lever'); on('tram-clutch'); on('dock-pump'); on('ferry-winch'); on('crane-win');
    G.player.riding = 'ferry';
    G.ferry.x = 620; G.ferry.y = 1140;
    G.player.x = 558; G.player.y = 1136;
    G.tram.x = 1310; G.tram.y = 1140; G.tram.angle = Math.PI / 2;
    G.cam = { x: 860, y: 1180, zoom: 0.84 };
    G.prompt = 'Ferry deck · the pump drained the dock · F to step off';
    G.frozen = true;
  }
}
if (shot) stageShot(shot);

// ---- helpers ----------------------------------------------------------
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

function bridgeOpenAt(x) {
  for (const b of BRIDGES) {
    if (Math.abs(x - b.x) < 66 && G.machines[b.machine].on > 0.85) return true;
  }
  return false;
}

function blocked(x, y) {
  if (x < 46 || x > WORLD.w - 46 || y < 60 || y > WORLD.h - 40) return true;
  if (y > CANAL.top - 6 && y < CANAL.bottom + 6 && !bridgeOpenAt(x)) return true;
  for (const b of BUILDINGS) {
    if (x > b.x - 14 && x < b.x + b.w + 14 && y > b.y + b.d - 34 && y < b.y + b.d + 16) return true;
  }
  // the lantern gate between the quarter and Tower Heights
  if (G.machines['gate-winch'].on <= 0.5 && Math.abs(x - 2530) < 22 && y > 760 && y < 1020) return true;
  return false;
}

function tryBoard() {
  const p = G.player;
  if (p.riding === 'boat') {
    // step ashore on whichever bank is closer
    p.riding = null;
    p.x = G.boat.x;
    p.y = G.boat.y < 1140 ? CANAL.top - 52 : CANAL.bottom + 52;
    if (blocked(p.x, p.y)) p.y = p.y < 1140 ? CANAL.bottom + 52 : CANAL.top - 52;
    G.boat.vx = 0; G.boat.vy = 0;
    sfx.board();
    return;
  }
  if (p.riding) {
    p.riding = null;
    p.y += 84;
    if (blocked(p.x, p.y)) p.y -= 168;
    sfx.board();
    return;
  }
  if (dist(p.x, p.y, G.boat.x, G.boat.y) < 200) {
    p.riding = 'boat'; sfx.board(); return;
  }
  if (G.machines['tram-clutch'].on > 0.5 && dist(p.x, p.y, G.tram.x, G.tram.y) < 150) {
    p.riding = 'tram'; sfx.board(); return;
  }
  if (G.machines['ferry-winch'].on > 0.5 && dist(p.x, p.y, G.ferry.x, G.ferry.y) < 170) {
    p.riding = 'ferry'; sfx.board(); return;
  }
  // zipline: stand at the Millfield winch once it is taut
  if (G.machines['zipline'].on > 0.5 && dist(p.x, p.y, 2980, 1420) < 120 && !G.zipline) {
    G.zipline = { u: 0, fx: 2980, fy: 1420, tx: 2055, ty: 940 };
    sfx.board();
    return;
  }
  // crane lift: stand in the crate's shadow ring and ride it over the canal
  if (G.machines['crane-win'].on > 0.5 && dist(p.x, p.y, 668, 1560) < 130 && !G.zipline) {
    G.zipline = { u: 0, fx: p.x, fy: p.y, tx: 430, ty: 980 };
    sfx.board();
  }
}

function engageMachine(m) {
  G.machines[m.id].target = 1;
  sfx.engage();
  G.toast = TOASTS[m.id] || 'A machine catches — the city turns a little more';
  G.toastAt = G.t;
  const done = Object.values(G.machines).filter((k) => k.target > 0.5).length;
  if (done === 21 && !G.won) { G.won = true; sfx.win(); }
}

// ---- simulation -------------------------------------------------------
const TRAM_LOOP = [[1310, 1520], [1310, 700], [2855, 700], [2855, 1000], [1310, 1000]];
let last = performance.now();

function step(now) {
  requestAnimationFrame(step);
  let dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (G.frozen) dt = 0;
  G.t += dt;
  const p = G.player;

  // machines wind up smoothly once engaged — bridges take their time
  for (const m of MACHINES) {
    const st = G.machines[m.id];
    if (st.on < st.target) st.on = Math.min(st.target, st.on + dt * 0.34);
  }

  // tram loop (waits at the bridge until the deck is flat)
  if (G.machines['tram-clutch'].on > 0.5 && dt > 0) {
    const [ax, ay] = TRAM_LOOP[G.tram.seg];
    const [bx, by] = TRAM_LOOP[(G.tram.seg + 1) % TRAM_LOOP.length];
    const segLen = dist(ax, ay, bx, by);
    const crossing = Math.abs(bx - 1310) < 4 && Math.abs(ax - 1310) < 4 &&
      ((ay < CANAL.top && by > CANAL.bottom) || (ay > CANAL.bottom && by < CANAL.top) ||
       (ay === 1000 && by === 1520) || (ay === 1520 && by === 700));
    const held = crossing && G.machines['bridge-lever'].on <= 0.85 &&
      ((G.tram.y < CANAL.top + 60 && by > ay) || (G.tram.y > CANAL.bottom - 60 && by < ay));
    if (!held) {
      G.tram.u += dt * 300 / segLen;
      if (G.tram.u >= 1) { G.tram.u = 0; G.tram.seg = (G.tram.seg + 1) % TRAM_LOOP.length; }
      const [cx, cy] = TRAM_LOOP[G.tram.seg];
      const [dx, dy] = TRAM_LOOP[(G.tram.seg + 1) % TRAM_LOOP.length];
      G.tram.x = cx + (dx - cx) * G.tram.u;
      G.tram.y = cy + (dy - cy) * G.tram.u;
      G.tram.angle = Math.atan2(dy - cy, dx - cx);
    }
  }
  // ferry shuttle
  if (G.machines['ferry-winch'].on > 0.5 && dt > 0) {
    G.ferry.y += G.ferry.dir * dt * 92;
    if (G.ferry.y < 1006) { G.ferry.y = 1006; G.ferry.dir = 1; }
    if (G.ferry.y > 1306) { G.ferry.y = 1306; G.ferry.dir = -1; }
  }
  // crane: bell, then the crate sweeps the dock street
  if (dt > 0) {
    G.crane.phase = (G.t % 11) / 11;
    const ph = G.crane.phase;
    const wasBell = G.crane.bell > 0;
    G.crane.bell = ph > 0.62 && ph < 0.78 ? 1 : 0;
    if (G.crane.bell && !wasBell && dist(p.x, p.y, 668, 1560) < 900) sfx.bell();
    const sweep = ph < 0.62 ? Math.sin(ph / 0.62 * Math.PI) : 1;
    G.crane.crateX = 520 + sweep * 300;
    G.crane.crateY = 1300 - Math.sin(ph * 6.28) * 26;
    G.crane.shadowY = 1560;
    // caught standing tall in the shadow when the sweep lands
    if (ph > 0.78 && ph < 0.86 && !p.riding && !p.duck &&
        Math.abs(p.x - G.crane.crateX) < 70 && Math.abs(p.y - 1560) < 46) {
      p.x -= 130; sfx.thud();
      G.toast = 'Bonked by the crate — duck with C when the bell rings';
      G.toastAt = G.t;
    }
  }

  // zipline ride to the tower
  if (G.zipline && dt > 0) {
    G.zipline.u += dt * 0.42;
    const u = Math.min(1, G.zipline.u);
    const z = G.zipline;
    p.x = z.fx + (z.tx - z.fx) * u;
    p.y = z.fy + (z.ty - z.fy) * u - Math.sin(u * Math.PI) * 60;
    p.pose = 'ride'; p.facing = z.tx >= z.fx ? 1 : -1; p.phase = G.t;
    if (u >= 1) { p.y = z.ty; G.zipline = null; }
  } else if (p.riding === 'boat') {
    if (dt > 0) steerRowboat(G, keys, dt);
  } else if (p.riding === 'tram') {
    p.x = G.tram.x; p.y = G.tram.y; p.pose = 'ride'; p.phase = G.t;
    p.facing = Math.cos(G.tram.angle) >= 0 ? 1 : -1;
  } else if (p.riding === 'ferry') {
    p.x = G.ferry.x - 62; p.y = G.ferry.y - 4; p.pose = 'ride'; p.phase = G.t; p.facing = 1;
  } else if (dt > 0) {
    // on foot
    let mx = (keys['d'] || keys['arrowright'] ? 1 : 0) - (keys['a'] || keys['arrowleft'] ? 1 : 0);
    let my = (keys['s'] || keys['arrowdown'] ? 1 : 0) - (keys['w'] || keys['arrowup'] ? 1 : 0);
    p.duck = !!(keys['c'] || keys['control']);
    const running = keys['shift'];
    const speed = p.duck ? 60 : running ? 380 : 245;
    const len = Math.hypot(mx, my) || 1;
    if (mx || my) {
      const nx = p.x + mx / len * speed * dt;
      const ny = p.y + my / len * speed * dt;
      if (!blocked(nx, p.y)) p.x = nx;
      if (!blocked(p.x, ny)) p.y = ny;
      if (mx) p.facing = Math.sign(mx);
      p.phase += dt * (running ? 1.5 : 1);
      p.pose = p.duck ? 'duck' : running ? 'run' : 'walk';
    } else {
      p.pose = p.duck ? 'duck' : 'idle';
      p.phase = G.t;
    }
    // gears underfoot
    for (const g of G.gears) {
      if (!g.taken && dist(p.x, p.y, g.x, g.y) < 52) {
        g.taken = true; G.gearsCollected++; sfx.gear();
      }
    }
  }

  // nearest machine + hold-E engage
  let near = null, nearD = 1e9;
  for (const m of MACHINES) {
    const d = dist(p.x, p.y, m.x, m.y);
    if (d < nearD) { nearD = d; near = m; }
  }
  G.nearMachine = nearD < 150 && !p.riding ? near.id : null;
  if (!G.frozen) {
    G.linkLabel = null;
    if (G.nearMachine && G.machines[near.id].target < 0.5) {
      if (keys['e']) {
        p.pose = near.kind === 'lever' ? 'pull' : 'pull';
        p.facing = near.x >= p.x ? 1 : -1;
        p.phase = G.t;
        p.grip = near.gripX !== undefined ? { x: near.gripX, y: near.gripY }
          : { x: near.x, y: near.y - 84 };
        G.engage += dt / 2.1;
        G.meter = { label: 'ENGAGING · HOLD E', value: G.engage };
        if (G.engage >= 1) { engageMachine(near); G.engage = 0; }
      } else {
        G.engage = Math.max(0, G.engage - dt * 2);
        G.meter = G.engage > 0.02 ? { label: 'ENGAGING · HOLD E', value: G.engage } : null;
      }
      G.prompt = 'Hold E — engage this machine to the city shaft';
      G.linkLabel = near.id === 'bridge-lever' ? '[E] HOLD → EAST BRIDGE LOWERING' : null;
    } else if (p.riding === 'boat') {
      G.prompt = 'Steering the rowboat · WASD row · F step ashore';
      G.meter = null; G.linkLabel = null;
    } else if (G.nearMachine) {
      G.prompt = 'This machine is turning · the belt runs to its shortcut';
      G.meter = null; G.engage = 0;
    } else if (p.riding === 'tram') {
      G.prompt = 'Riding the tram · F to hop off · M for the map';
      G.meter = null;
    } else if (p.riding === 'ferry') {
      G.prompt = 'Ferry deck · F to step off at the far bank';
      G.meter = null;
    } else if (G.crane.bell && dist(p.x, p.y, 668, 1560) < 520) {
      G.prompt = 'The bell! Duck with C under the crate';
      G.meter = { label: '⚠ CRANE BELL — DUCK!', value: 0.78, danger: true };
    } else if (dist(p.x, p.y, G.boat.x, G.boat.y) < 210) {
      G.prompt = 'F — take the rowboat · steer it with WASD';
      G.meter = null;
    } else if (G.machines['tram-clutch'].on > 0.5 && dist(p.x, p.y, G.tram.x, G.tram.y) < 170) {
      G.prompt = 'F — board the tram';
      G.meter = null;
    } else if (G.machines['ferry-winch'].on > 0.5 && dist(p.x, p.y, G.ferry.x, G.ferry.y) < 190) {
      G.prompt = 'F — board the ferry';
      G.meter = null;
    } else {
      const done = Object.values(G.machines).filter((k) => k.on > 0.5).length;
      G.prompt = done === 0
        ? 'Walk with WASD · hold E at the big lever'
        : 'WASD walk · Shift run · E engage · F ride · M map';
      G.meter = null;
    }
    if (p.pose !== 'pull') p.grip = null;
  }

  // townsfolk wander their home streets
  if (dt > 0) for (const n of G.npcs) {
    n.wander += dt * 0.24;
    const nx = n.homeX + Math.sin(n.wander) * 150;
    const ny = n.homeY + Math.cos(n.wander * 0.7) * 60;
    n.facing = nx >= n.x ? 1 : -1;
    n.x = nx; n.y = ny; n.phase += dt;
  }

  // camera: follow with a look-ahead toward the facing side
  if (!G.frozen) {
    const tx = p.x + p.facing * 70, ty = p.y - 90;
    G.cam.x += (tx - G.cam.x) * Math.min(1, dt * 3.2);
    G.cam.y += (ty - G.cam.y) * Math.min(1, dt * 3.2);
    G.cam.zoom = p.riding === 'boat' ? 0.84 : 0.92;
  }
  const halfW = vw / 2 / G.cam.zoom, halfH = vh / 2 / G.cam.zoom;
  if (!G.frozen) {
    G.cam.x = Math.max(halfW - 240, Math.min(WORLD.w - halfW + 240, G.cam.x));
    G.cam.y = Math.max(halfH - 300, Math.min(WORLD.h - halfH + 160, G.cam.y));
  }

  drawWorld(ctx, G, vw, vh);
  drawHud(ctx, G, vw, vh);
  const status = document.getElementById('status');
  if (status && G.prompt !== status.textContent) status.textContent = G.prompt;
}
requestAnimationFrame(step);
