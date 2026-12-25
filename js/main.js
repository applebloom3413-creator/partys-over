// main.js — boots the game: title screen, the frame loop, touch controls.
'use strict';

const G = { scene: 'loading', frame: 0, state: null, checkpoint: null, busy: false };

// ---------------------------------------------------------------- big creepy text

const bigCache = new Map();
function drawBig(str, x, y, color, scale, outline = '#000', drips = true) {
  const key = str + color + outline + drips;
  let cv = bigCache.get(key);
  if (!cv) {
    const w = textWidth(str) + 2, h = FONT_H + 6;
    cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const c = cv.getContext('2d');
    drawText(c, str, 1, 1, outline, null);
    drawText(c, str, 0, 0, color, null);
    if (drips) {
      // drips running off the bottoms of the letters
      const img = c.getImageData(0, 0, w, h), d = img.data, r = seeded(str.length * 13);
      for (let x = 0; x < w; x++) {
        let low = -1;
        for (let y = 0; y < 9; y++) if (d[(y * w + x) * 4 + 3] && d[(y * w + x) * 4] > 120) low = y;
        if (low < 6 || r() > 0.3) continue;
        const len = 1 + Math.floor(r() * 4);
        for (let y = low + 1; y <= low + len && y < h; y++) { const i = (y * w + x) * 4; d[i] = 122; d[i + 1] = 16; d[i + 2] = 24; d[i + 3] = 255; }
      }
      c.putImageData(img, 0, 0);
    }
    bigCache.set(key, cv);
  }
  const w = cv.width * scale;
  ctx.drawImage(cv, Math.round(x === 'center' ? (W - w) / 2 : x), y, w, cv.height * scale);
}

// ---------------------------------------------------------------- title + night card

const Title = { menu: null, i: 0 };

function drawTitle() {
  ctx.fillStyle = '#05040a'; ctx.fillRect(0, 0, W, H);
  // Chompy's face, barely there in the dark, eyes burning
  const flick = Math.sin(G.frame / 50) * 0.5 + 0.5;
  const glitch = Math.random() < 0.015;
  ctx.globalAlpha = 0.4 + flick * 0.2 + (glitch ? 0.4 : 0);
  ctx.drawImage(ART.face, 80 + (glitch ? rand(-3, 3) : 0), 2);
  ctx.globalAlpha = 1;
  Light.lights = [{ x: 160, y: 40, r: 130, i: 0.5 + flick * 0.25, color: [140, 255, 120], flicker: 2 }];
  Light.ambient = 0.55;
  Light.draw(G.frame);
  if (G.frame % 240 > 6) { ctx.fillStyle = '#ff3020'; ctx.fillRect(124, 7, 4, 17); ctx.fillRect(192, 7, 4, 17); ctx.fillStyle = '#ffd0a0'; ctx.fillRect(125, 11, 2, 6); ctx.fillRect(193, 11, 2, 6); }
  drawBig("PARTY'S OVER", 'center', 96, '#c8c0b0', 3, '#2a0808');
  centerText("Chompy's Party Planet", 134, '#7aae5a');
  if (Title.menu) {
    Title.menu.forEach((o, i) => {
      const y = 150 + i * 12;
      centerText(o, y, i === Title.i ? '#f0e4c8' : '#5a5468');
      if (i === Title.i) { ctx.fillStyle = GOLD; const x = Math.round((W - textWidth(o)) / 2) - 10; for (let k = 0; k < 4; k++) ctx.fillRect(x + k, y + 1 + k, 1, 7 - k * 2); }
    });
  } else if (Math.floor(G.frame / 35) % 2 === 0) centerText('PRESS A', 154, '#a89880');
  let beat = false;
  try { beat = localStorage.getItem('partys-over-beat-night1') === '1'; } catch (e) {}
  if (beat) drawText(ctx, 'NIGHT 1 SURVIVED', 6, 168, '#6a8a5a', '#000');
  Light.post(G.frame);
}

function drawNightCard() {
  ctx.fillStyle = '#05040a'; ctx.fillRect(0, 0, W, H);
  drawBig('NIGHT ' + G.state.night, 'center', 54, '#c8c0b0', 3, '#2a0808');
  centerText('12:00 AM', 96, '#e83a3a');
  Light.post(G.frame);
}

async function titleScreen() {
  G.scene = 'title';
  Title.menu = null;
  Audio.setMood('title', 1);
  await fadeIn(60);
  await waitPress('a', 'start');
  Audio.select();
  const save = loadSave();
  Title.menu = save ? ['CONTINUE', 'NEW GAME'] : ['NEW GAME'];
  Title.i = 0;
  for (;;) {
    await nextFrame();
    if (Input.pressed.up || Input.pressed.down) { Title.i = (Title.i + 1) % Title.menu.length; Audio.blip(1.3); }
    if (Input.pressed.a || Input.pressed.start) break;
  }
  Audio.select();
  const pick = Title.menu[Title.i];
  await fadeOut(40);
  if (pick === 'CONTINUE') {
    G.checkpoint = Object.assign(newState(), save);
    restoreCheckpoint();
    G.scene = 'play';
    await fadeIn(40);
    return;
  }
  G.state = newState();
  G.checkpoint = JSON.parse(JSON.stringify(G.state));
  syncBand();
  chompyReset(true);
  placePlayer(G.state.cp.x, G.state.cp.y);
  Play.room = null;
  G.scene = 'card';
  Audio.setMood('silent', 1);
  await fadeIn(30);
  await wait(130);
  await fadeOut(30);
  G.scene = 'play';
  Audio.setMood('calm', 3);
  await fadeIn(90);
  await runScript(STORY.wake);
}

// ---------------------------------------------------------------- loop

function tick() {
  G.frame++;
  Input.poll();
  Audio.update();
  if (G.scene === 'play') updatePlay();
  const waiting = frameWaiters;
  frameWaiters = [];
  for (const r of waiting) r();
}

function render() {
  switch (G.scene) {
    case 'title': drawTitle(); break;
    case 'card': drawNightCard(); break;
    case 'play': drawPlay(); break;
    case 'scare': drawScare(); break;
    case 'caught': drawCaught(); break;
    case 'outro': drawOutro(); break;
    case 'end': drawEnd(); break;
    default: ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  }
  drawUI();
  if (Fade.amount > 0) {
    ctx.globalAlpha = Fade.amount; ctx.fillStyle = Fade.color; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
  }
  dctx.imageSmoothingEnabled = false;
  dctx.drawImage(screen, 0, 0, display.width, display.height);
}

let last = 0, acc = 0;
const STEP = 1000 / 60;
function loop(ts) {
  if (!last) last = ts;
  acc += Math.min(100, ts - last);
  last = ts;
  let n = 0;
  while (acc >= STEP - 1 && n < 2) { tick(); acc -= STEP; n++; }
  if (acc < 0) acc = 0;
  render();
  requestAnimationFrame(loop);
}

// ---------------------------------------------------------------- display + controls

const display = document.getElementById('display');
const dctx = display.getContext('2d');

function fitDisplay() {
  const box = document.getElementById('screen-wrap').getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const fit = Math.min(box.width * dpr / W, box.height * dpr / H);
  const scale = fit >= 3 ? Math.floor(fit) : Math.max(1, fit);
  display.width = Math.round(W * scale); display.height = Math.round(H * scale);
  display.style.width = (display.width / dpr) + 'px';
  display.style.height = (display.height / dpr) + 'px';
}
addEventListener('resize', fitDisplay);
addEventListener('orientationchange', () => setTimeout(fitDisplay, 250));

function bindButton(el, btn) {
  const up = () => { Input.up(btn); el.classList.remove('on'); };
  el.addEventListener('pointerdown', e => {
    e.preventDefault();
    // register the press first; capturing the finger is nice-to-have and can fail on a quick tap
    Input.down(btn); el.classList.add('on');
    try { el.setPointerCapture(e.pointerId); } catch (err) {}
  });
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('lostpointercapture', up);
}

// the d-pad does diagonals too: your thumb's angle from the middle picks one of 8 directions
const DPAD_DIRS = [['right'], ['down', 'right'], ['down'], ['down', 'left'], ['left'], ['up', 'left'], ['up'], ['up', 'right']];
function bindDpad(el) {
  let cur = [];
  const set = dirs => {
    for (const d of cur) if (!dirs.includes(d)) Input.up(d);
    for (const d of dirs) if (!cur.includes(d)) Input.down(d);
    cur = dirs;
    el.dataset.dir = dirs.join(' ');
  };
  const fromEvent = e => {
    const r = el.getBoundingClientRect();
    const x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
    if (Math.hypot(x, y) < r.width * 0.1) return cur;
    const a = Math.atan2(y, x);
    return DPAD_DIRS[(Math.round(a / (Math.PI / 4)) + 8) % 8];
  };
  el.addEventListener('pointerdown', e => { e.preventDefault(); set(fromEvent(e)); try { el.setPointerCapture(e.pointerId); } catch (err) {} });
  el.addEventListener('pointermove', e => { if (cur.length) set(fromEvent(e)); });
  const end = () => set([]);
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  el.addEventListener('lostpointercapture', end);
}

document.querySelectorAll('[data-btn]').forEach(el => bindButton(el, el.dataset.btn));
bindDpad(document.getElementById('dpad'));
// tapping the game picture itself counts as pressing A
bindButton(document.getElementById('screen-wrap'), 'a');
// silence when the game is hidden, so the music box can't follow you out of the app
document.addEventListener('visibilitychange', () => { if (document.hidden) Audio.pause(); else Audio.resume(); });
addEventListener('pagehide', () => Audio.pause());
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('dblclick', e => e.preventDefault());

// ---------------------------------------------------------------- go!

(async () => {
  Light.init();
  fitDisplay();
  Fade.amount = 1;
  buildArt();
  buildGrid();
  buildMapCanvas();
  G.state = newState();
  requestAnimationFrame(loop);
  titleScreen();
})();
