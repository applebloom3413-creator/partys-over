// chompy.js — Chompy the Gator's brain.
// His one rule: he hunts by SOUND. His eyes are bad, so he only sees you up close,
// but footsteps and squeaky toys bring him running. Tiptoe, hide, or throw a duck.
'use strict';

const SIGHT = 52;          // how close you have to be before he sees you
const CATCH = 11;
const SPEED = { wander: 0.42, listen: 0.74, search: 0.66, chase: 0.95 };
// places he likes to walk between
const WAYPOINTS = [[7, 4], [6, 9], [21, 6], [18, 16], [26, 16], [35, 4], [37, 9], [37, 17], [33, 19], [22, 23], [27, 26], [10, 17], [5, 21]];

const Chompy = {
  x: 0, y: 0, dir: 'down', state: 'stage', path: [], goal: null, pathFor: '',
  wait: 0, alert: 0, alertCh: '', last: null, lost: 0, grace: 0, repath: 0,
  stepT: 0, anim: 0, heartT: 0, drumT: 0, look: 0,
};

function chompyReset(onStage) {
  Object.assign(Chompy, { path: [], goal: null, pathFor: '', wait: 0, alert: 0, last: null, lost: 0, repath: 0, dir: 'down' });
  if (onStage) { Object.assign(Chompy, tileCenter(21, 2)); Chompy.state = 'stage'; }
}

// the moment he steps off the stage
function chompyWake() {
  chompyReset(true);
  Chompy.state = 'wander';
  Chompy.wait = 30;
  syncBand();
}

// put him somewhere far from you (after you get caught, or when loading a save)
function chompyRespawn() {
  const p = Play.p;
  let best = WAYPOINTS[0], bd = -1;
  for (const w of WAYPOINTS) {
    const c = tileCenter(w[0], w[1]), d = Math.hypot(c.x - p.x, c.y - p.y);
    if (d > bd) { bd = d; best = w; }
  }
  chompyReset(false);
  Object.assign(Chompy, tileCenter(best[0], best[1]));
  Chompy.state = 'wander';
  Chompy.wait = 60;
  Chompy.grace = 240;          // a few seconds where he won't notice you, so you can get your bearings
}

function setGoal(x, y, state) {
  Chompy.state = state;
  Chompy.goal = { x, y };
  Chompy.wait = 0;
  Chompy.repath = 0;
}

function pickWaypoint() {
  const p = Play.p;
  let w;
  if (Math.random() < 0.35) {
    // sometimes he wanders toward wherever you are...
    let bd = 1e9;
    for (const c of WAYPOINTS) { const t = tileCenter(c[0], c[1]), d = Math.hypot(t.x - p.x, t.y - p.y); if (d < bd) { bd = d; w = c; } }
  } else w = WAYPOINTS[rand(0, WAYPOINTS.length - 1)];
  const t = tileCenter(w[0], w[1]);
  setGoal(t.x, t.y, 'wander');
}

function faceToward(dx, dy) {
  if (Math.abs(dx) > Math.abs(dy)) Chompy.dir = dx < 0 ? 'left' : 'right';
  else if (dy) Chompy.dir = dy < 0 ? 'up' : 'down';
}

// try to move, sliding along walls
function chompyStep(dx, dy) {
  const C = Chompy;
  if (!solidPx(C.x + dx + Math.sign(dx) * 4, C.y)) C.x += dx;
  if (!solidPx(C.x, C.y + dy)) C.y += dy;
}

function walkTo(goal, speed) {
  const C = Chompy;
  const gtx = Math.floor(goal.x / TS), gty = Math.floor(goal.y / TS);
  const key = gtx + ',' + gty;
  if (C.repath-- <= 0 || C.pathFor !== key) {
    C.path = findPath(Math.floor(C.x / TS), Math.floor(C.y / TS), gtx, gty);
    C.pathFor = key; C.repath = 30;
  }
  let tx, ty;
  if (C.path.length) { const n = tileCenter(C.path[0][0], C.path[0][1]); tx = n.x; ty = n.y; }
  else { tx = goal.x; ty = goal.y; }
  const dx = tx - C.x, dy = ty - C.y, d = Math.hypot(dx, dy);
  if (d <= speed + 0.3) {
    C.x = tx; C.y = ty;
    if (C.path.length) C.path.shift();
    else return true;                                  // arrived
  } else {
    C.x += dx / d * speed; C.y += dy / d * speed;
    faceToward(dx, dy);
  }
  C.anim += speed;
  return false;
}

function updateChompy() {
  const C = Chompy, p = Play.p;
  if (C.state === 'stage' || C.state === 'gone' || G.busy) return;
  if (C.alert > 0) C.alert--;
  if (C.grace > 0) C.grace--;
  const dist = Math.hypot(p.x - C.x, p.y - C.y);
  const canSee = !p.hidden && C.grace <= 0 && dist < SIGHT && los(C.x, C.y - 20, p.x, p.y - 8);

  if (canSee) {
    if (C.state !== 'chase') {
      C.state = 'chase'; C.alert = 60; C.alertCh = '!';
      Audio.roar(); Play.shake = 12; Light.glitch = 6;
    }
    C.last = { x: p.x, y: p.y }; C.lost = 0;
  } else if (C.grace <= 0) {
    // listening for noises
    for (const n of Play.noises) {
      if (Math.hypot(n.x - C.x, n.y - C.y) > n.r) continue;
      if (C.state === 'chase') { C.last = { x: n.x, y: n.y }; continue; }
      if (C.state !== 'listen' || C.alert <= 0) { C.alert = 40; C.alertCh = '?'; Audio.servo(0.04); }
      setGoal(n.x, n.y, 'listen');
    }
  }

  let moving = false;
  if (C.state === 'chase') {
    if (!canSee) {
      // he keeps going for a little while after you get out of sight, then starts searching
      C.lost++;
      if (p.hidden || C.lost > 80) { setGoal(C.last.x, C.last.y, 'search'); }
    }
    if (C.state === 'chase') {
      if (canSee && dist < 40) {
        const dx = p.x - C.x, dy = p.y - C.y;
        chompyStep(dx / dist * SPEED.chase, dy / dist * SPEED.chase);
        faceToward(dx, dy); C.anim += SPEED.chase;
      } else walkTo(C.last, SPEED.chase);
      moving = true;
    }
  } else if (C.wait > 0) {
    // standing still, looking around
    C.wait--;
    if (++C.look % 40 === 0) { C.dir = ['left', 'down', 'right', 'up'][(C.look / 40) % 4]; if (Math.random() < 0.4) Audio.servo(0.012 * Math.max(0, 1 - dist / 200)); }
    if (C.wait === 0 && C.state !== 'wander') C.state = 'wander', C.goal = null;
  } else if (!C.goal) pickWaypoint();
  else {
    moving = true;
    if (walkTo(C.goal, SPEED[C.state])) {
      C.goal = null;
      C.wait = C.state === 'search' ? 160 : C.state === 'listen' ? 110 : rand(40, 140);
      if (C.state === 'search') { C.alert = 50; C.alertCh = '?'; }
    }
  }

  // got you!
  if (!p.hidden && dist < CATCH && C.grace <= 0) { runScript(jumpscare); return; }

  // heavy footsteps you can hear coming (louder when he's close)
  if (moving) {
    C.stepT -= C.state === 'chase' ? 1.4 : 1;
    if (C.stepT <= 0) {
      C.stepT = 22;
      const vol = Math.max(0, 1 - dist / 280) * 0.32;
      if (vol > 0.01) Audio.bigStep(vol);
    }
  }
  // your heart pounds when he's close
  if (dist < 130) {
    if (--C.heartT <= 0) { Audio.heartbeat(0.22 * (1 - dist / 130) + 0.04); C.heartT = 18 + dist * 0.35; }
  }
  // a fast drum while he's chasing you
  if (C.state === 'chase' && --C.drumT <= 0) { Audio.tone(55, 0.12, 'square', 0.04); Audio.noiseHit(0.05, 900, 0.08); C.drumT = 16; }
}

// where his glowing eyes are on screen right now (empty when he's facing away)
function chompyEyes(ox, oy) {
  const C = Chompy;
  return CHOMPY_EYES[C.dir].map(([ex, ey]) => [Math.round(C.x) - 12 + ex - ox, Math.round(C.y) - 33 + ey - oy]);
}
