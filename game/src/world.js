// Clockwork Vale — the city itself: seven districts split by one canal,
// twenty-one machines, and seven shortcuts that only open when a machine
// somewhere else is turned. Everything here is plain data plus a seeded
// scatter so the streets look the same on every visit.

export const WORLD = { w: 3400, h: 2300 };
export const CANAL = { top: 1040, bottom: 1240 }; // the water band across the middle

// A tiny seeded random: same seed, same cobbles, every load.
export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const DISTRICTS = [
  { id: 'dockside',    x: 60,   y: 1320, w: 880,  h: 900, ground: '#8a7a5c', trim: '#6e5f45' },
  { id: 'brassmarket', x: 980,  y: 1320, w: 980,  h: 900, ground: '#a8895a', trim: '#8a6d42' },
  { id: 'millfield',   x: 2000, y: 1320, w: 1340, h: 900, ground: '#9aa860', trim: '#7c8a4a' },
  { id: 'foundry',     x: 60,   y: 60,   w: 780,  h: 900, ground: '#7d6a63', trim: '#5f4f49' },
  { id: 'glasshouse',  x: 880,  y: 60,   w: 760,  h: 900, ground: '#7fae7a', trim: '#5f8a5c' },
  { id: 'tower',       x: 1680, y: 60,   w: 820,  h: 900, ground: '#7a8aa8', trim: '#5c6c88' },
  { id: 'lantern',     x: 2540, y: 60,   w: 800,  h: 900, ground: '#8d7ba8', trim: '#6d5c88' },
];

// Buildings: extruded boxes the renderer lifts off the ground. `kind`
// picks the roof dressing (chimney, dome, sails, stalls, tower...).
export const BUILDINGS = [
  // Dockside warehouses + the crane base
  { x: 180, y: 1500, w: 260, d: 150, h: 120, kind: 'warehouse', c: '#9c6b4f' },
  { x: 520, y: 1620, w: 220, d: 140, h: 100, kind: 'warehouse', c: '#8a5f47' },
  { x: 240, y: 1900, w: 300, d: 160, h: 90,  kind: 'warehouse', c: '#a8795a' },
  { x: 640, y: 1960, w: 200, d: 130, h: 130, kind: 'house', c: '#b08a63' },
  // Brassmarket stalls and shops around the spawn plaza
  { x: 1120, y: 1560, w: 190, d: 120, h: 95,  kind: 'shop', c: '#c46a4a' },
  { x: 1420, y: 1500, w: 210, d: 130, h: 115, kind: 'shop', c: '#b85c3e' },
  { x: 1180, y: 1900, w: 240, d: 140, h: 105, kind: 'shop', c: '#cd7a52' },
  { x: 1560, y: 1860, w: 200, d: 125, h: 140, kind: 'house', c: '#c98a5a' },
  { x: 1720, y: 1560, w: 170, d: 110, h: 90,  kind: 'stall', c: '#d9a05a' },
  // Millfield barns
  { x: 2220, y: 1620, w: 230, d: 145, h: 100, kind: 'barn', c: '#a85f4a' },
  { x: 2680, y: 1560, w: 200, d: 130, h: 90,  kind: 'barn', c: '#9c5540' },
  { x: 2380, y: 1960, w: 260, d: 150, h: 85,  kind: 'barn', c: '#b06a50' },
  { x: 2960, y: 1900, w: 210, d: 135, h: 110, kind: 'house', c: '#c49a6a' },
  // Foundry sheds + chimneys
  { x: 200, y: 300, w: 300, d: 170, h: 130, kind: 'foundry', c: '#6e5a52' },
  { x: 580, y: 520, w: 220, d: 140, h: 110, kind: 'foundry', c: '#7a655c' },
  { x: 240, y: 680, w: 240, d: 140, h: 95,  kind: 'house', c: '#8a7468' },
  // Glasshouse domes
  { x: 1060, y: 320, w: 280, d: 180, h: 120, kind: 'glass', c: '#a8d8c8' },
  { x: 1420, y: 620, w: 220, d: 150, h: 100, kind: 'glass', c: '#98cbb8' },
  { x: 1040, y: 700, w: 200, d: 130, h: 85,  kind: 'house', c: '#a8b89a' },
  // Lantern quarter houses
  { x: 2700, y: 320, w: 210, d: 135, h: 150, kind: 'house', c: '#9a86b8' },
  { x: 3000, y: 560, w: 230, d: 140, h: 125, kind: 'house', c: '#8a76a8' },
  { x: 2740, y: 720, w: 190, d: 120, h: 105, kind: 'shop', c: '#a894c4' },
  // Tower heights — the clock tower sits right on the north bank so it
  // looms over the spawn bridge, plus its neighbours
  { x: 1960, y: 700, w: 190, d: 170, h: 430, kind: 'tower', c: '#8a9ab8' },
  { x: 1820, y: 300, w: 220, d: 140, h: 140, kind: 'house', c: '#94a4c0' },
  { x: 2220, y: 420, w: 200, d: 130, h: 120, kind: 'house', c: '#8494b4' },
  { x: 2260, y: 760, w: 180, d: 120, h: 100, kind: 'shop', c: '#9cacc8' },
  // Canal lighthouse on the north-east bank — the horizon marker you
  // steer the rowboat by, visible from the spawn bridge on a clear dusk
  { x: 3130, y: 800, w: 120, d: 120, h: 380, kind: 'lighthouse', c: '#e8e0d0' },
];

// The 21 machines. kind drives the drawing; `link` machines drive a
// shortcut somewhere else and get a belt drawn to their target — that
// belt is the whole promise of the game, so it is always on screen.
export const MACHINES = [
  // Brassmarket (spawn)
  { id: 'bridge-lever', district: 'brassmarket', x: 1170, y: 1410, kind: 'lever',  link: 'bridge',  tx: 1310, ty: 1140 },
  { id: 'tram-clutch',  district: 'brassmarket', x: 1660, y: 1420, kind: 'wheel',  link: 'tram',    tx: 1310, ty: 1140 },
  { id: 'carousel',     district: 'brassmarket', x: 1470, y: 1760, kind: 'wheel' },
  // Dockside
  { id: 'crane-win',    district: 'dockside', x: 430, y: 1440, kind: 'crane',  link: 'crane-lift', tx: 430, ty: 1140 },
  { id: 'dock-pump',    district: 'dockside', x: 760, y: 1400, kind: 'pump' },
  { id: 'ferry-winch',  district: 'dockside', x: 620, y: 1300, kind: 'wheel',  link: 'ferry',   tx: 620, ty: 1140 },
  // Millfield
  { id: 'windmill',     district: 'millfield', x: 2520, y: 1480, kind: 'mill' },
  { id: 'sluice',       district: 'millfield', x: 2380, y: 1340, kind: 'lever',  link: 'bridge2', tx: 2380, ty: 1140 },
  { id: 'zipline',      district: 'millfield', x: 2980, y: 1420, kind: 'wheel',  link: 'zipline', tx: 2055, ty: 870 },
  // Foundry
  { id: 'bellows',      district: 'foundry', x: 430, y: 560, kind: 'pump' },
  { id: 'forge-hammer', district: 'foundry', x: 660, y: 760, kind: 'hammer' },
  { id: 'chimney-lift', district: 'foundry', x: 330, y: 860, kind: 'wheel' },
  // Glasshouse
  { id: 'sprinklers',   district: 'glasshouse', x: 1200, y: 560, kind: 'pump' },
  { id: 'dome-crank',   district: 'glasshouse', x: 1470, y: 420, kind: 'wheel' },
  { id: 'fan-gate',     district: 'glasshouse', x: 1260, y: 880, kind: 'lever' },
  // Lantern quarter
  { id: 'lanterns',     district: 'lantern', x: 2860, y: 430, kind: 'wheel' },
  { id: 'bell',         district: 'lantern', x: 3080, y: 760, kind: 'bell' },
  { id: 'gate-winch',   district: 'lantern', x: 2640, y: 900, kind: 'wheel',  link: 'gate',    tx: 2520, ty: 900 },
  // Tower heights
  { id: 'clock',        district: 'tower', x: 2055, y: 920, kind: 'wheel' },
  { id: 'tower-lift',   district: 'tower', x: 1920, y: 920, kind: 'lever' },
  { id: 'beacon',       district: 'tower', x: 2340, y: 900, kind: 'bell' },
];

// Bridges cross the canal; `open` animates 0..1 as their machine turns.
export const BRIDGES = [
  { id: 'bridge',  x: 1310, machine: 'bridge-lever' },
  { id: 'bridge2', x: 2380, machine: 'sluice' },
];

// Routes the player reads at a glance: paved streets joining the districts.
export const STREETS = [
  [[620, 2100], [620, 1300]], [[1310, 2150], [1310, 1300]], [[2380, 2150], [2380, 1300]],
  [[200, 1760], [3200, 1760]], [[200, 700], [3200, 700]],
  [[330, 980], [330, 1300]], [[2855, 980], [2855, 1300]],
  [[430, 1440], [1310, 1440]], [[1660, 1420], [2380, 1420]],
];

// Three ways to the clock tower, drawn on both maps so route choice is
// the game: the long safe street west, the fast machine bridges, and
// the canal itself in the rowboat you steer.
export const ROUTES = [
  { id: 'safe', name: 'SAFE · west street', color: '#9ad8a8',
    pts: [[1310, 1520], [620, 1520], [620, 1300], [620, 1000], [330, 980], [330, 700], [2055, 700], [2055, 920]] },
  { id: 'fast', name: 'FAST · machine bridges', color: '#ffd76a',
    pts: [[1310, 1520], [1310, 1140], [1310, 700], [2055, 700], [2055, 920]] },
  { id: 'canal', name: 'CANAL · steer the rowboat', color: '#7ac8f2',
    pts: [[980, 1186], [1700, 1140], [2380, 1140], [2380, 1000], [2055, 920]] },
];

// Scattered gears to pick up on the way — small reward for wandering.
export function gearScatter() {
  const rnd = seeded(20261224);
  const gears = [];
  while (gears.length < 36) {
    const x = 120 + rnd() * (WORLD.w - 240);
    const y = 120 + rnd() * (WORLD.h - 240);
    if (y > CANAL.top - 30 && y < CANAL.bottom + 30) continue; // not in the water
    gears.push({ x, y, taken: false, spin: rnd() * 6.28 });
  }
  return gears;
}

// Deterministic street dressing: trees, lamps, crates, wheat tufts.
export function dressing() {
  const rnd = seeded(777);
  const items = [];
  for (const d of DISTRICTS) {
    for (let i = 0; i < 30; i++) {
      const x = d.x + 40 + rnd() * (d.w - 80);
      const y = d.y + 40 + rnd() * (d.h - 80);
      const kind = d.id === 'millfield' ? 'wheat'
        : d.id === 'dockside' ? (rnd() < 0.6 ? 'crate' : 'barrel')
        : d.id === 'glasshouse' ? 'shrub'
        : rnd() < 0.55 ? 'tree' : 'lamp';
      if (MACHINES.some((m) => Math.hypot(m.x - x, m.y - y) < 150)) continue;
      if (Math.abs(x - 1310) < 130 && y > 1240) continue; // bridge street
      if (Math.hypot((x - 1310) / 240, (y - 1520) / 120) < 1) continue; // spawn plaza
      items.push({ x, y, kind, s: 0.75 + rnd() * 0.45, hue: rnd() });
    }
  }
  return items;
}
