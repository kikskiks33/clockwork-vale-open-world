// The people of Clockwork Vale are stick figures with every joint showing —
// a pose you can read from across the canal. Poses are exaggerated on
// purpose: leaning hard into a lever, knees bent under a crane crate,
// scarf flying on the tram. State in, silhouette out.

function limb(ctx, x1, y1, x2, y2, x3, y3, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.stroke();
  // joint dots so elbows and knees read as joints, not bends in a wire
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x2, y2, w * 0.42, 0, 6.29); ctx.fill();
}

function hand(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill();
}

// opts: { h, facing (1|-1), pose, phase, scarf, hat, skin, grip:{x,y}|null }
export function drawStickman(ctx, x, y, o) {
  const h = o.h || 84;
  const f = o.facing || 1;
  const ink = o.ink || '#2b2118';
  const skin = o.skin || '#f2c894';
  const t = o.phase || 0;
  const lw = Math.max(4, h * 0.085);

  // shadow first, so feet stay planted on the cobbles
  ctx.fillStyle = 'rgba(30,20,10,0.28)';
  ctx.beginPath(); ctx.ellipse(x, y + 3, h * 0.30, h * 0.09, 0, 0, 6.29); ctx.fill();

  let hipY = y - h * 0.46;
  let lean = 0;                 // torso tilt, radians-ish (x offset at shoulder)
  let bob = 0;
  let legSwing = 0, armSwing = 0;
  let crouch = 0;

  if (o.pose === 'walk' || o.pose === 'run') {
    const sp = o.pose === 'run' ? 1.7 : 1;
    legSwing = Math.sin(t * 9 * sp) * h * 0.30 * (o.pose === 'run' ? 1.25 : 1);
    armSwing = Math.sin(t * 9 * sp) * h * 0.24;
    bob = Math.abs(Math.sin(t * 9 * sp)) * h * 0.045;
    lean = f * h * (o.pose === 'run' ? 0.16 : 0.07);
  } else if (o.pose === 'pull') {
    // both hands on the lever, whole body hauled back against it
    lean = -f * h * 0.30;
    crouch = h * 0.10;
    bob = Math.sin(t * 2.2) * h * 0.02;
  } else if (o.pose === 'duck') {
    crouch = h * 0.34;
    lean = f * h * 0.34;
  } else if (o.pose === 'row') {
    // seated, rocking with each stroke of the oars
    crouch = h * 0.30;
    lean = f * Math.sin(t * 4.6) * h * 0.17;
    bob = Math.abs(Math.sin(t * 4.6)) * h * 0.02;
  } else if (o.pose === 'ride') {
    bob = Math.sin(t * 13) * h * 0.015;
    lean = f * h * 0.05;
  } else if (o.pose === 'cheer') {
    bob = Math.abs(Math.sin(t * 6)) * h * 0.16;
  } else { // idle breathing
    bob = Math.sin(t * 1.8) * h * 0.012;
    armSwing = Math.sin(t * 1.8) * h * 0.02;
  }

  hipY += crouch - bob;
  const hipX = x;
  const shoX = hipX + lean;
  const shoY = hipY - h * 0.34 + crouch * 0.35;
  const headR = h * 0.155;
  const headX = shoX + lean * 0.35;
  const headY = shoY - headR - h * 0.045;

  // legs: staggered stance, knees bent the way the pose demands
  const footSpread = o.pose === 'pull' ? h * 0.34 : h * 0.20;
  const f1x = x + f * footSpread + legSwing;
  const f2x = x - f * footSpread * 0.8 - legSwing;
  const lift1 = (o.pose === 'walk' || o.pose === 'run') ? Math.max(0, Math.sin(t * 9 + 1.2)) * h * 0.10 : 0;
  const lift2 = (o.pose === 'walk' || o.pose === 'run') ? Math.max(0, Math.sin(t * 9 + 4.3)) * h * 0.10 : 0;
  const kneeBend = crouch * 0.9 + h * 0.06;
  limb(ctx, hipX, hipY, (hipX + f1x) / 2 + f * kneeBend, (hipY + y) / 2, f1x, y - lift1, lw, ink);
  limb(ctx, hipX, hipY, (hipX + f2x) / 2 + f * kneeBend * 0.7, (hipY + y) / 2, f2x, y - lift2, lw, ink);
  // boots
  ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = lw * 0.9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(f1x, y - lift1); ctx.lineTo(f1x + f * h * 0.13, y - lift1); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(f2x, y - lift2); ctx.lineTo(f2x + f * h * 0.13, y - lift2); ctx.stroke();

  // torso with a waistcoat stripe of colour
  ctx.strokeStyle = ink; ctx.lineWidth = lw * 1.25; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(shoX, shoY); ctx.stroke();
  if (o.scarf) {
    ctx.strokeStyle = o.scarf; ctx.lineWidth = lw * 0.85;
    ctx.beginPath();
    ctx.moveTo(hipX + (shoX - hipX) * 0.25, hipY + (shoY - hipY) * 0.25);
    ctx.lineTo(shoX, shoY);
    ctx.stroke();
  }

  // arms
  if (o.pose === 'pull' && o.grip) {
    // two arms, elbows out, hands stacked on the lever grip
    const gx = o.grip.x, gy = o.grip.y;
    limb(ctx, shoX, shoY, (shoX + gx) / 2 + f * h * 0.10, (shoY + gy) / 2 + h * 0.14, gx, gy, lw, ink);
    limb(ctx, shoX, shoY + 3, (shoX + gx) / 2 - f * h * 0.02, (shoY + gy) / 2 + h * 0.20, gx - f * 4, gy + h * 0.07, lw, ink);
    hand(ctx, gx, gy, lw * 0.85, skin);
    hand(ctx, gx - f * 4, gy + h * 0.07, lw * 0.85, skin);
  } else if (o.pose === 'cheer') {
    limb(ctx, shoX, shoY, shoX - h * 0.24, shoY - h * 0.22, shoX - h * 0.30, shoY - h * 0.44, lw, ink);
    limb(ctx, shoX, shoY, shoX + h * 0.24, shoY - h * 0.22, shoX + h * 0.30, shoY - h * 0.44, lw, ink);
    hand(ctx, shoX - h * 0.30, shoY - h * 0.44, lw * 0.8, skin);
    hand(ctx, shoX + h * 0.30, shoY - h * 0.44, lw * 0.8, skin);
  } else if (o.pose === 'duck') {
    // hands over the head, elbows wide — crate incoming
    limb(ctx, shoX, shoY, shoX + f * h * 0.30, shoY + h * 0.05, headX + f * h * 0.08, headY - headR * 0.7, lw, ink);
    limb(ctx, shoX, shoY, shoX - f * h * 0.22, shoY + h * 0.10, headX - f * h * 0.10, headY - headR * 0.6, lw, ink);
    hand(ctx, headX + f * h * 0.08, headY - headR * 0.7, lw * 0.8, skin);
    hand(ctx, headX - f * h * 0.10, headY - headR * 0.6, lw * 0.8, skin);
  } else if (o.pose === 'row') {
    // both arms reaching for the oar handles, sweeping with the stroke
    const reach = Math.sin(t * 4.6) * h * 0.12;
    limb(ctx, shoX, shoY, shoX + f * h * 0.22 + reach, shoY + h * 0.14, shoX + f * h * 0.34 + reach, shoY + h * 0.30, lw, ink);
    limb(ctx, shoX, shoY + 3, shoX + f * h * 0.18 + reach, shoY + h * 0.20, shoX + f * h * 0.30 + reach, shoY + h * 0.36, lw, ink);
    hand(ctx, shoX + f * h * 0.34 + reach, shoY + h * 0.30, lw * 0.8, skin);
    hand(ctx, shoX + f * h * 0.30 + reach, shoY + h * 0.36, lw * 0.8, skin);
  } else if (o.pose === 'ride') {
    // one hand on the rail, one waving at the districts going past
    limb(ctx, shoX, shoY, shoX + f * h * 0.26, shoY + h * 0.16, shoX + f * h * 0.34, shoY + h * 0.30, lw, ink);
    const wave = Math.sin(t * 7) * h * 0.06;
    limb(ctx, shoX, shoY, shoX - f * h * 0.24, shoY - h * 0.18, shoX - f * h * 0.28 + wave, shoY - h * 0.40, lw, ink);
    hand(ctx, shoX + f * h * 0.34, shoY + h * 0.30, lw * 0.8, skin);
    hand(ctx, shoX - f * h * 0.28 + wave, shoY - h * 0.40, lw * 0.8, skin);
  } else {
    const a1x = shoX + f * h * 0.10 - armSwing;
    const a2x = shoX - f * h * 0.10 + armSwing;
    limb(ctx, shoX, shoY, (shoX + a1x) / 2 + f * h * 0.05, shoY + h * 0.20, a1x, shoY + h * 0.38, lw, ink);
    limb(ctx, shoX, shoY, (shoX + a2x) / 2 - f * h * 0.03, shoY + h * 0.20, a2x, shoY + h * 0.38, lw, ink);
    hand(ctx, a1x, shoY + h * 0.38, lw * 0.8, skin);
    hand(ctx, a2x, shoY + h * 0.38, lw * 0.8, skin);
  }

  // head + face: three strokes, expression follows the pose
  ctx.fillStyle = skin;
  ctx.strokeStyle = ink; ctx.lineWidth = Math.max(2.5, lw * 0.55);
  ctx.beginPath(); ctx.arc(headX, headY, headR, 0, 6.29); ctx.fill(); ctx.stroke();
  const ex = headX + f * headR * 0.38, ey = headY - headR * 0.12;
  ctx.fillStyle = ink;
  ctx.beginPath(); ctx.arc(ex, ey, headR * 0.11, 0, 6.29); ctx.fill();
  ctx.strokeStyle = ink; ctx.lineWidth = Math.max(2, lw * 0.4); ctx.lineCap = 'round';
  ctx.beginPath();
  if (o.pose === 'pull') {          // gritted teeth
    ctx.moveTo(headX + f * headR * 0.15, headY + headR * 0.42);
    ctx.lineTo(headX + f * headR * 0.72, headY + headR * 0.42);
  } else if (o.pose === 'duck') {   // small o of alarm
    ctx.arc(headX + f * headR * 0.45, headY + headR * 0.45, headR * 0.16, 0, 6.29);
  } else {                          // grin
    ctx.arc(headX + f * headR * 0.30, headY + headR * 0.28, headR * 0.34, f > 0 ? 0.15 : 2.6, f > 0 ? 1.5 : 3.9);
  }
  ctx.stroke();

  // hat + scarf tail: the only colour a person needs
  if (o.hat) {
    ctx.fillStyle = o.hat;
    ctx.beginPath();
    ctx.ellipse(headX, headY - headR * 0.72, headR * 1.25, headR * 0.34, lean * 0.004, 0, 6.29);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(headX, headY - headR * 0.78, headR * 0.78, Math.PI, 0);
    ctx.fill();
  }
  if (o.scarf) {
    const flutter = Math.sin(t * 6 + x * 0.01) * h * 0.05;
    ctx.strokeStyle = o.scarf; ctx.lineWidth = lw * 0.95; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(shoX, shoY + 2);
    ctx.quadraticCurveTo(shoX - f * h * 0.26, shoY + h * 0.02 + flutter,
                         shoX - f * h * 0.40, shoY + h * 0.14 + flutter * 1.6);
    ctx.stroke();
  }
  return { headX, headY, shoX, shoY };
}
