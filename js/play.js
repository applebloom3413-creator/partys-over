// play.js — walking around in the dark: you, your flashlight, the things you can
// pick up, hiding, and drawing the whole place with its lights.
'use strict';

const Play = {
  cam: { x: 0, y: 0 },
  p: { x: 0, y: 0, dir: 'down', fx: 0, fy: 1, ang: Math.PI / 2, moving: false, sneak: false, anim: 0, stepT: 0, hidden: null, flash: true },
  noises: [],          // sounds made this frame (Chompy listens for these)
  rings: [],           // the ripples that show how far a sound carries
  target: null,        // the thing you'd use if you pressed A right now
  room: null, roomT: 0,
  shake: 0, lightsIn: 0, creakT: 600,
};

const WALK = 1.15, TIPTOE = 0.55;

function placePlayer(x, y) {
  const p = Play.p;
  Object.assign(p, { x, y, hidden: null, moving: false, dir: 'down', fx: 0, fy: 1, ang: Math.PI / 2 });
  snapCamera();
}

// ---------------------------------------------------------------- moving

function boxBlocked(x, y) {
  return solidPx(x - 4, y - 4) || solidPx(x + 4, y - 4) || solidPx(x - 4, y) || solidPx(x + 4, y);
}

function makeNoise(x, y, r) {
  Play.noises.push({ x, y, r });
  Play.rings.push({ x, y, r, t: 0 });
}

function inBalls() { const p = Play.p; return tileAt(Math.floor(p.x / TS), Math.floor(p.y / TS)) === 'B'; }

function movePlayer() {
  const p = Play.p;
  if (p.hidden) { p.moving = false; return; }
  let dx = (Input.held.right ? 1 : 0) - (Input.held.left ? 1 : 0);
  let dy = (Input.held.down ? 1 : 0) - (Input.held.up ? 1 : 0);
  p.sneak = !!Input.held.b;
  const balls = inBalls();
  let sp = p.sneak ? TIPTOE : WALK;
  if (balls) sp *= 0.7;
  p.moving = !!(dx || dy);
  if (p.moving) {
    const len = Math.hypot(dx, dy); dx /= len; dy /= len;
    p.fx = dx; p.fy = dy;
    if (Math.abs(dx) > Math.abs(dy) + 0.01) p.dir = dx < 0 ? 'left' : 'right';
    else if (dy) p.dir = dy < 0 ? 'up' : 'down';
    const nx = p.x + dx * sp, ny = p.y + dy * sp;
    if (!boxBlocked(nx, p.y)) p.x = nx;
    else if (!dy) {                                     // nudge around corners when walking into a doorway's edge
      for (const s of [1, -1]) if (!boxBlocked(nx, p.y + s * 3)) { p.y += s * 0.8; break; }
    }
    if (!boxBlocked(p.x, ny)) p.y = ny;
    else if (!dx) {
      for (const s of [1, -1]) if (!boxBlocked(p.x + s * 3, ny)) { p.x += s * 0.8; break; }
    }
    p.anim += sp;
    p.stepT -= sp;
    if (p.stepT <= 0) {
      p.stepT = 14;
      // footsteps: walking is loud, tiptoeing is silent... except in the ball pit, where everything rustles
      if (balls) { Audio.rustle(); makeNoise(p.x, p.y, p.sneak ? 40 : 110); }
      else if (p.sneak) Audio.step(p.anim % 28 < 14, 0.012);
      else { Audio.step(p.anim % 28 < 14); makeNoise(p.x, p.y, 72); }
    }
  }
  // the flashlight swings smoothly toward where you're facing
  const target = Math.atan2(p.fy, p.fx);
  const diff = ((target - p.ang) % TAU + TAU * 1.5) % TAU - Math.PI;
  p.ang += diff * 0.25;
}

// ---------------------------------------------------------------- things to use

function objCenter(o) { return { x: o.tx * TS + 8, y: o.ty * TS + (o.wall ? 14 : 8) }; }

function findTarget() {
  const p = Play.p;
  if (p.hidden) return { kind: 'unhide', label: 'Come out' };
  const rx = p.x + p.fx * 10, ry = p.y - 5 + p.fy * 10;
  let best = null, bd = 1e9;
  for (const o of OBJECTS) {
    if (o.when && !o.when()) continue;
    const c = objCenter(o), d = Math.hypot(c.x - rx, c.y - ry), lim = o.floor ? 14 : 20;
    if (d < lim && d < bd) { best = o; bd = d; }
  }
  for (const it of G.state.items) {
    if (it.flying) continue;
    const d = Math.hypot(it.x - rx, it.y - ry);
    if (d < 14 && d < bd) { best = { kind: 'item', item: it, label: 'Pick up' }; bd = d; }
  }
  if (best) return best;
  for (const [ax, ay] of [[rx, ry], [p.x + p.fx * 14, p.y - 4 + p.fy * 14]]) {
    const tx = Math.floor(ax / TS), ty = Math.floor(ay / TS);
    if (HIDE_TILES.has(tileAt(tx, ty))) return { kind: 'hide', tx, ty, label: 'Hide' };
  }
  return null;
}

async function pressA() {
  const t = Play.target, p = Play.p;
  if (t && t.kind === 'unhide') {
    p.hidden = null; Audio.creak();
    return;
  }
  if (t && t.kind === 'hide') {
    p.hidden = { tx: t.tx, ty: t.ty };
    Audio.creak(); Audio.rustle();
    if (!G.state.flags.hidOnce) { G.state.flags.hidOnce = true; await say('info', 'You hide. Chompy can\'t find you in here! Press A again to come out.'); }
    return;
  }
  if (t && t.kind === 'item') {
    const it = t.item;
    G.state.items.splice(G.state.items.indexOf(it), 1);
    G.state.toys++;
    Audio.pickup();
    if (!G.state.flags.duckOnce) {
      G.state.flags.duckOnce = true;
      await say('info', 'You got a squeaky RUBBER DUCK!');
      await say('info', 'Press A to throw it. When it lands, it SQUEAKS... and anything that hunts by sound will go look.');
    }
    return;
  }
  if (t) { await useObject(t); return; }
  if (G.state.toys > 0) throwDuck();
}

function throwDuck() {
  const p = Play.p;
  G.state.toys--;
  G.state.items.push({ kind: 'duck', x: p.x, y: p.y - 2, vx: p.fx * 2.3, vy: p.fy * 2.3, z: 8, vz: 1.5, flying: true });
  Audio.tone(500, 0.12, 'triangle', 0.03, 300);
}

function updateItems() {
  for (const it of G.state.items) {
    if (!it.flying) continue;
    if (!solidPx(it.x + it.vx, it.y)) it.x += it.vx; else it.vx = -it.vx * 0.3;
    if (!solidPx(it.x, it.y + it.vy)) it.y += it.vy; else it.vy = -it.vy * 0.3;
    it.z += it.vz; it.vz -= 0.12;
    if (it.z <= 0) {
      it.z = 0; it.flying = false;
      delete it.vx; delete it.vy; delete it.vz;
      Audio.squeak();
      makeNoise(it.x, it.y, 170);
    }
  }
}

// ---------------------------------------------------------------- the frame

function snapCamera() {
  const p = Play.p;
  Play.cam.x = clamp(p.x - W / 2, 0, MW * TS - W);
  Play.cam.y = clamp(p.y - 10 - H / 2, 0, MH * TS - H);
}

function updatePlay() {
  Play.noises.length = 0;
  if (!G.busy) {
    movePlayer();
    Play.target = findTarget();
    if (Input.pressed.a) runScript(pressA);
    updateItems();
  } else Play.target = null;
  updateChompy();
  for (const r of Play.rings) r.t++;
  Play.rings = Play.rings.filter(r => r.t < 30);
  if (Play.shake > 0) Play.shake--;
  if (Play.lightsIn > 0) Play.lightsIn--;
  // the camera follows you, a little behind
  const p = Play.p, cam = Play.cam;
  cam.x = lerp(cam.x, clamp(p.x - W / 2, 0, MW * TS - W), 0.15);
  cam.y = lerp(cam.y, clamp(p.y - 10 - H / 2, 0, MH * TS - H), 0.15);
  // the name of the room you walk into
  const room = roomAt(Math.floor(p.x / TS), Math.floor(p.y / TS));
  if (room && room.id !== Play.room) { Play.room = room.id; Play.roomT = 140; }
  if (Play.roomT > 0) Play.roomT--;
  // the building creaks now and then
  if (--Play.creakT <= 0) { Play.creakT = rand(700, 1500); Math.random() < 0.5 ? Audio.creak() : Audio.noiseHit(0.4, 300, 0.05); }
}

// lights that come on when the power's back, per room
const ROOM_LIGHTS = [
  { room: 'party', tx: 18, ty: 3, r: 60, i: 0.55, color: [120, 160, 255], flicker: 1 },
  { room: 'party', tx: 21, ty: 3, r: 60, i: 0.55, color: [255, 120, 200], flicker: 1 },
  { room: 'party', tx: 24, ty: 3, r: 60, i: 0.55, color: [255, 220, 120], flicker: 1 },
  { room: 'party', tx: 21, ty: 11, r: 100, i: 0.35, color: [220, 200, 255] },
  { room: 'arcade', tx: 7, ty: 6, r: 80, i: 0.3, color: [200, 120, 255] },
  { room: 'kitchen', tx: 36, ty: 5, r: 110, i: 0.5, color: [220, 240, 255], flicker: 3 },
  { room: 'service', tx: 37, ty: 17, r: 80, i: 0.45, color: [255, 200, 140], flicker: 2 },
  { room: 'lobby', tx: 21, ty: 23, r: 100, i: 0.45, color: [255, 230, 200] },
];

function drawSprite(img, x, y, ox, oy) { ctx.drawImage(img, Math.round(x - ox), Math.round(y - oy)); }

function drawPlay() {
  const p = Play.p, C = Chompy, f = G.state.flags;
  let ox = Math.round(Play.cam.x), oy = Math.round(Play.cam.y);
  const sx = Play.shake ? rand(-2, 2) : 0, sy = Play.shake ? rand(-2, 2) : 0;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  ctx.drawImage(MAPC.canvas, ox - sx, oy - sy, W, H, 0, 0, W, H);
  ox -= sx; oy -= sy;

  // things lying on the floor
  for (const o of OBJECTS) if (o.floor && (!o.when || o.when())) drawSprite(ART.items.paper, o.tx * TS + 4, o.ty * TS + 4, ox, oy);
  for (const it of G.state.items) {
    if (it.flying) { ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(Math.round(it.x - ox - 3), Math.round(it.y - oy), 6, 2); }
    drawSprite(ART.items.duck, it.x - 5, it.y - 8 - it.z, ox, oy);
  }

  // everyone, back to front
  const actors = [
    { y: 2 * TS + 13, draw: () => drawSprite(ART.twinkle, 18 * TS + 8 - 10, 2 * TS + 13 - 33, ox, oy) },
    { y: 2 * TS + 13, draw: () => drawSprite(ART.gumdrop, 24 * TS + 8 - 11, 2 * TS + 13 - 29, ox, oy) },
  ];
  if (!p.hidden) actors.push({ y: p.y, draw: () => drawSprite(ART.kid[p.dir][p.moving && Math.floor(p.anim / 7) % 2 ? 1 : 0], p.x - 7, p.y - 21, ox, oy) });
  if (C.state !== 'gone') actors.push({ y: C.y, draw: () => drawSprite(ART.chompy[C.dir][Math.floor(C.anim / 9) % 2], C.x - 12, C.y - 33, ox, oy) });
  actors.sort((a, b) => a.y - b.y).forEach(a => a.draw());

  // ---- light
  const lights = [];
  const ly = p.y - 7;
  if (p.hidden) {
    const c = tileCenter(p.hidden.tx, p.hidden.ty);
    lights.push({ x: c.x - ox, y: c.y - oy - 4, r: 22, i: 0.35, color: [160, 150, 210] });
  } else {
    const rays = castRays(p.x, ly, 150);
    if (p.flash) lights.push({ x: p.x - ox, y: ly - oy, r: 140, i: 0.8, soft: true, ang: p.ang, cone: 0.56, rays, color: [255, 236, 190] });
    lights.push({ x: p.x - ox, y: ly - oy, r: 44, i: p.flash ? 0.6 : 0.3, rays, color: [190, 180, 230] });
  }
  if (f.fuseIn) {
    const k = Play.lightsIn > 0 ? (Math.random() < 0.5 ? 0 : 1) : 1;      // flicker as the power comes back
    for (const L of ROOM_LIGHTS) {
      const rm = ROOMS.find(r => r.id === L.room);
      lights.push({ x: L.tx * TS + 8 - ox, y: L.ty * TS + 8 - oy, r: L.r, i: L.i * k, color: L.color, flicker: L.flicker,
        clip: [rm.x0 * TS - ox, (rm.y0 - 1) * TS - oy, (rm.x1 + 1) * TS - 1 - ox, (rm.y1 + 1) * TS - 1 - oy] });
    }
    for (const cab of MAPC.cabs) lights.push({ x: cab.x + 5 - ox, y: cab.y + 6 - oy, r: 26, i: 0.6 * k, color: cab.gator ? [90, 255, 120] : [120, 200, 255] });
  }
  lights.push({ x: 22 * TS - ox, y: 27 * TS + 10 - oy, r: 40, i: 0.45, color: [255, 60, 60], flicker: 1 });     // the exit sign
  const eyes = C.state !== 'stage' && C.state !== 'gone' ? chompyEyes(ox, oy) : [];
  for (const [ex, ey] of eyes) lights.push({ x: ex, y: ey, r: 12, i: 0.6, color: [255, 40, 30] });
  Light.lights = lights;
  Light.ambient = f.fuseIn ? 0.84 : 0.9;
  if (p.hidden) Light.ambient = 0.97;
  Light.draw(G.frame);

  // ---- things that glow by themselves, drawn over the dark
  // Chompy's eyes (on the stage they stay dark... except for a blink, now and then)
  const blink = C.state === 'stage' && G.frame % 300 < 4 && Play.room === 'party';
  for (const [ex, ey] of (C.state === 'stage' ? (blink ? chompyEyes(ox, oy) : []) : eyes)) { ctx.fillStyle = '#ff3020'; ctx.fillRect(ex, ey, 2, 1); ctx.fillStyle = '#ffb090'; ctx.fillRect(ex, ey, 1, 1); }
  // arcade screens, once the power's on
  if (f.fuseIn) for (const cab of MAPC.cabs) {
    const x = cab.x - ox, y = cab.y - oy;
    if (x < -20 || x > W || y < -20 || y > H) continue;
    if (Play.lightsIn > 0 && Math.random() < 0.5) continue;
    for (let j = 0; j < cab.h; j++) {
      ctx.fillStyle = cab.gator ? ((j + (G.frame >> 3)) % 3 ? '#1a6a2a' : '#3ae86a') : ['#2040a0', '#3a70e0', '#e848b0', '#20a0c0'][(j + (G.frame >> 2) + cab.seed) % 4];
      ctx.fillRect(x, y + j, cab.w, 1);
    }
    if (cab.gator && (G.frame >> 4) % 2) { ctx.fillStyle = '#ff3020'; ctx.fillRect(x + 3, y + 2, 1, 1); ctx.fillRect(x + 7, y + 2, 1, 1); }
  }
  // the EXIT sign over the front doors
  ctx.fillStyle = '#2a0808'; ctx.fillRect(22 * TS - 12 - ox, 27 * TS + 8 - oy, 24, 9);
  drawText(ctx, 'EXIT', 22 * TS - 10 - ox, 27 * TS + 8 - oy, G.frame % 90 < 3 ? '#601010' : '#ff4848', null);
  // sparkles, so you can spot things to pick up and things you need next
  const glints = G.state.items.filter(it => !it.flying).map(it => [it.x, it.y - 6]);
  for (const o of OBJECTS) if ((o.floor && (!o.when || o.when())) || (o.glint && o.glint())) { const c = objCenter(o); glints.push([c.x, c.y - (o.wall ? 4 : 2)]); }
  glints.forEach(([gx, gy], i) => {
    const t = (G.frame + i * 37) % 70;
    if (t > 8) return;
    const s = t < 4 ? 1 : 2;
    ctx.fillStyle = '#fffbe0';
    ctx.fillRect(Math.round(gx - ox), Math.round(gy - oy) - s, 1, s * 2 + 1);
    ctx.fillRect(Math.round(gx - ox) - s, Math.round(gy - oy), s * 2 + 1, 1);
  });
  // you, peeking out of your hiding place
  if (p.hidden && G.frame % 160 > 12) {
    const c = tileCenter(p.hidden.tx, p.hidden.ty);
    ctx.fillStyle = '#f0f0ff'; ctx.fillRect(c.x - 3 - ox, c.y - 4 - oy, 1, 1); ctx.fillRect(c.x + 1 - ox, c.y - 4 - oy, 1, 1);
  }
  // sound ripples: how far your noise carries
  for (const r of Play.rings) {
    const rad = r.r * (r.t / 30), n = Math.max(8, Math.floor(rad / 3));
    ctx.fillStyle = `rgba(255,255,255,${(0.35 * (1 - r.t / 30)).toFixed(2)})`;
    for (let i = 0; i < n; i++) { const a = i / n * TAU; ctx.fillRect(Math.round(r.x - ox + Math.cos(a) * rad), Math.round(r.y - oy + Math.sin(a) * rad * 0.7), 1, 1); }
  }
  // ! when he sees you, ? when he hears something
  if (C.alert > 0 && C.state !== 'stage' && C.state !== 'gone') drawText(ctx, C.alertCh, Math.round(C.x - ox) - 1, Math.round(C.y - oy) - 46 + (C.alert > 50 ? -2 : 0), '#ff4040', '#000');

  Light.post(G.frame);
  drawHUD();
}

function drawPanel(x, y, w, h) { ctx.fillStyle = 'rgba(6,4,12,0.72)'; ctx.fillRect(x, y, w, h); }

function drawHUD() {
  const p = Play.p, s = G.state;
  if (UI.note || UI.keypad) return;
  // what to do next
  const goal = objective();
  drawPanel(3, 3, textWidth(goal) + 18, 13);
  drawText(ctx, '★', 6, 5, '#f0c840', '#000');
  drawText(ctx, goal, 14, 5, '#e8e4f0', '#000');
  // what you're carrying
  let x = W - 6;
  const icon = (img, n) => { x -= img.width + (n ? 12 : 2); ctx.drawImage(img, x, 6); if (n) drawText(ctx, 'x' + n, x + img.width + 1, 5, '#e8e4f0', '#000'); };
  if (s.toys) icon(ART.items.duck, s.toys);
  if (s.flags.fuse) icon(ART.items.fuse);
  if (s.flags.key) icon(ART.items.key);
  if (G.busy) return;
  // the room you just walked into
  if (Play.roomT > 0 && Play.room) {
    const name = ROOMS.find(r => r.id === Play.room).name;
    ctx.globalAlpha = Math.min(1, Play.roomT / 30);
    drawBig(name, 'center', 24, '#d8d0e8', 2, '#1a0a20', false);
    ctx.globalAlpha = 1;
  }
  // what A would do
  let hint = null;
  if (p.hidden) hint = 'Hiding...  A: come out';
  else if (Play.target) hint = 'A: ' + Play.target.label;
  else if (s.toys > 0) hint = 'A: throw a duck';
  if (hint) {
    const w = textWidth(hint) + 12;
    drawPanel((W - w) / 2, 160, w, 14);
    centerText(hint, 162, Play.target || p.hidden ? '#f0e4c8' : '#a8a0b8');
  }
  if (p.sneak && p.moving) { drawPanel(4, 160, 46, 14); drawText(ctx, 'TIPTOE', 9, 162, '#9fc0f0', '#000'); }
}
