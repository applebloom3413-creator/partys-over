// story.js — Night 1: everything you can look at and use, what you should do next,
// checkpoints, getting caught, and the ending.
'use strict';

function newState() {
  const c = (x, y) => tileCenter(x, y);
  return {
    night: 1, flags: {}, toys: 0,
    code: '' + rand(2, 9) + rand(0, 9) + rand(0, 9),          // the prize cage code (Chompy's high score)
    cp: c(5, 17),
    items: [c(9, 15), c(3, 21), c(15, 16), c(28, 26)].map(p => ({ kind: 'duck', x: p.x, y: p.y })),
  };
}

// the band on stage blocks the way (Chompy only until he wakes up)
function syncBand() {
  EXTRA_SOLID.clear();
  EXTRA_SOLID.add('18,2'); EXTRA_SOLID.add('24,2');
  if (!G.state.flags.awake) EXTRA_SOLID.add('21,2');
}

function checkpoint() {
  const p = Play.p;
  G.state.cp = { x: p.hidden ? G.state.cp.x : p.x, y: p.hidden ? G.state.cp.y : p.y };
  G.checkpoint = JSON.parse(JSON.stringify(G.state));
  saveGame(G.checkpoint);
}

// back to the last checkpoint, after Chompy gets you (or when you continue a saved game)
function restoreCheckpoint() {
  G.state = JSON.parse(JSON.stringify(G.checkpoint));
  syncBand();
  placePlayer(G.state.cp.x, G.state.cp.y);
  if (G.state.flags.awake) chompyRespawn(); else chompyReset(true);
  Play.rings = [];
  Audio.setMood(G.state.flags.awake ? 'hunt' : 'calm', 2);
}

// ---------------------------------------------------------------- what to do next

function objective() {
  const f = G.state.flags;
  if (f.key) return 'ESCAPE through the FRONT DOORS!';
  if (f.codeSeen) return 'Open the PRIZE CAGE in the LOBBY. Code: ' + G.state.code;
  if (f.fuse) return 'Put the FUSE in the FUSE BOX (SERVICE ROOM)';
  if (f.memo && f.fuseIn) return 'Check the TOP SCORE on GATOR BASH (ARCADE)';
  if (f.memo && f.fuseBoxSeen) return 'Find a spare FUSE in the KITCHEN';
  if (f.memo && f.needPower) return 'Turn the power back on. Find the FUSE BOX!';
  if (f.memo) return 'Find the TOP SCORE on GATOR BASH (ARCADE)';
  if (f.doorTried) return 'Find the door key. Look around the LOBBY!';
  return 'Find a way out!';
}

// ---------------------------------------------------------------- things in the building

const flagsNow = () => G.state.flags;
const OBJECTS = [
  { id: 'flyer', tx: 10, ty: 19, floor: true, label: 'Read' },
  { id: 'twinkle', tx: 18, ty: 2, label: 'Look' },
  { id: 'chompy', tx: 21, ty: 2, label: 'Look' },
  { id: 'gumdrop', tx: 24, ty: 2, label: 'Look' },
  { id: 'drawing', tx: 24, ty: 13, floor: true, label: 'Read' },
  { id: 'gatorbash', tx: 8, ty: 1, label: 'Look', glint: () => flagsNow().fuseIn && !flagsNow().codeSeen && flagsNow().memo },
  { id: 'drawer', tx: 33, ty: 1, label: 'Search', glint: () => flagsNow().fuseBoxSeen && !flagsNow().fuse && !flagsNow().fuseIn },
  { id: 'fridge', tx: 41, ty: 1, label: 'Read' },
  { id: 'fusebox', tx: 40, ty: 12, wall: true, label: 'Open', glint: () => flagsNow().fuse },
  { id: 'log', tx: 38, ty: 12, wall: true, label: 'Read' },
  { id: 'heads', tx: 36, ty: 21, label: 'Look' },
  { id: 'cage', tx: 17, ty: 22, label: 'Open', glint: () => flagsNow().codeSeen && !flagsNow().key },
  { id: 'memo', tx: 20, ty: 18, wall: true, label: 'Read', glint: () => flagsNow().doorTried && !flagsNow().memo },
  { id: 'doors', tx: 21, ty: 28, wall: true, label: 'Open', glint: () => flagsNow().key },
  { id: 'doors2', tx: 22, ty: 28, wall: true, label: 'Open', glint: () => false },
];

async function useObject(o) {
  const fl = G.state.flags;
  switch (o.id) {
    case 'flyer':
      await readNote({ title: "CHOMPY'S PARTY PLANET", text: 'Where the fun NEVER ends!\n\nMeet CHOMPY the Gator and the PARTY PALS band! Live show every hour!\n\nPizza! Prizes! The biggest ball pit in town!\nOpen 10 AM to 9 PM.' });
      await say('you', '9 PM...? It has to be way later than that now.');
      break;
    case 'twinkle':
      await say('info', 'TWINKLE the Star Bunny. She plays the keyboard in the band.');
      await say('info', 'Her eyes are shut tight. ...Good. Keep them that way.');
      break;
    case 'gumdrop':
      await say('info', 'GUMDROP the Candy Clown. It plays the drums.');
      await say('you', "It's... sticky. Why is it sticky?");
      break;
    case 'chompy':
      if (fl.awake) { await say('info', "Chompy's spot on the stage is empty."); await say('you', 'Where did he GO?'); break; }
      await say('info', 'CHOMPY the Gator! The star of the show.');
      await say('info', 'His mouth is hanging open, just a little.');
      Audio.servo(0.05); Chompy.dir = 'down';
      Play.shake = 4;
      await say('you', '...Did his head just move?');
      break;
    case 'drawing':
      await readNote({ style: 'crayon', title: 'MY BIRTHDAY', text: 'A crayon drawing of Chompy with bright red eyes. Under it, someone wrote:\n\nCHOMPY WALKS AROUND WHEN NOBODY IS LOOKING. HE LISTENS FOR US.' });
      break;
    case 'gatorbash':
      if (!fl.fuseIn) {
        await say('info', 'GATOR BASH! Whack the gators, win tickets!');
        await say('info', "The screen is black. There's no power.");
        fl.needPower = true;
        if (fl.memo) await say('you', 'I need to turn the power back on to see the top score.');
        break;
      }
      Audio.select();
      await readNote({ style: 'screen', title: 'GATOR BASH  -  HIGH SCORES', glow: true,
        text: `1. CHOMPY ........ ${G.state.code}\n2. ZAP ............ 120\n3. LUNA ............ 95\n4. MAX ............. 61\n5. BOB ............. 12` });
      if (!fl.codeSeen) {
        fl.codeSeen = true;
        const c = G.state.code.split('').join('-');
        await say('you', `Chompy has the top score: ${c}.`);
        await say('you', fl.memo ? "That's the code for the prize cage!" : 'Huh. I wonder if that number is important.');
        checkpoint();
      }
      break;
    case 'drawer':
      if (fl.fuse || fl.fuseIn) { await say('info', 'Just spoons and forks.'); break; }
      Audio.creak();
      await say('info', 'You open the drawer... Spoons. Forks. A rubber band. And...');
      Audio.pickup(); fl.fuse = true;
      await say('info', 'A FUSE!');
      if (!fl.awake) await STORY.wakeChompy();
      break;
    case 'fridge':
      await readNote({ title: 'NOTE TO STAFF', text: 'Who keeps eating the leftover pizza at night??\n\nThere are BITE MARKS on the freezer door. BIG ones.\n\n- Cook' });
      break;
    case 'fusebox':
      if (fl.fuseIn) { await say('info', 'The power is on. The fuse box hums.'); break; }
      if (fl.fuse) { await STORY.power(); break; }
      Audio.creak();
      await say('info', 'The FUSE BOX. One of the fuses is missing!');
      await say('info', 'A label inside says: SPARE FUSES ARE IN THE KITCHEN DRAWER.');
      fl.fuseBoxSeen = true;
      break;
    case 'log':
      await readNote({ title: 'MAINTENANCE LOG', tip: 'TIP: Hold B to tiptoe. Tiptoeing is silent!',
        text: "MON: Chompy's new robot ears work GREAT. He turns toward any sound.\nTUE: His eyes are not so good. He can't see far in the dark.\nWED: I unplugged him. He still moved.\nI'm not working nights anymore. - Gus" });
      break;
    case 'heads':
      await say('info', 'A workbench with spare Chompy heads on it.');
      await say('you', "Their eyes are following me. ...No they aren't. Right?");
      break;
    case 'cage':
      if (fl.key) { await say('info', 'The prize cage is empty now.'); break; }
      await say('info', 'The PRIZE CAGE. It has a lock with 3 numbers.');
      if (await keypad(G.state.code)) {
        Audio.creak();
        makeNoise(17 * TS + 8, 22 * TS, 150);                 // the cage door squeals... loudly
        fl.key = true; Audio.pickup();
        await say('info', 'The cage swings open with a loud SQUEAL. You got the DOOR KEY!');
        await say('you', 'Now get to the front doors. FAST.');
        checkpoint();
      }
      break;
    case 'doors': case 'doors2':
      if (fl.key) { await STORY.escape(); break; }
      Audio.chain();
      await say('info', 'The front doors are chained shut, with a big lock.');
      if (!fl.doorTried) { fl.doorTried = true; await say('you', 'There has to be a key around here somewhere.'); }
      break;
    case 'memo':
      fl.memo = true;
      await readNote({ title: 'TO ALL STAFF', text: "The FRONT DOOR KEY is kept in the PRIZE CAGE.\n\nThe cage code is the TOP SCORE on GATOR BASH, in the arcade.\n(Nobody has EVER beaten Chompy's score!)\n\n- Phil, Manager" });
      if (fl.codeSeen) await say('you', `The top score... ${G.state.code.split('').join('-')}! I already saw it!`);
      break;
  }
}

// ---------------------------------------------------------------- scripted moments

const STORY = {};

STORY.wake = async () => {
  Play.p.flash = false;
  await wait(70);
  await say('you', '...Huh?');
  await say('you', 'I must have fallen asleep in the ball pit.');
  await say('you', "Where did everybody go? The party's over... and it's SO dark.");
  Audio.click(); Play.p.flash = true;
  await wait(30);
  await say('info', 'You click on your flashlight.');
  await say('info', 'Walk with the arrows. Press A to look at things and pick them up.');
  checkpoint();
};

STORY.wakeChompy = async () => {
  await wait(20);
  Audio.thud(); Play.shake = 24; Light.glitch = 10;
  await wait(50);
  Audio.servo(0.07); await wait(40);
  Audio.bigStep(0.3); await wait(28); Audio.bigStep(0.3); await wait(28); Audio.bigStep(0.32);
  await say('you', 'W-what was that?!');
  await say('you', 'It came from the PARTY ROOM...');
  G.state.flags.awake = true;
  chompyWake();
  Audio.setMood('hunt', 4);
  Audio.sting();
  await say('info', 'Something is walking around out there. Something BIG.');
  await say('info', 'TIP: Hold B to tiptoe. Hide under tables, or in lockers, with A!');
  checkpoint();
};

STORY.power = async () => {
  const fl = G.state.flags;
  await say('info', 'You push the fuse into the empty slot...');
  Audio.click(); await wait(25);
  fl.fuse = false; fl.fuseIn = true;
  Audio.powerUp(); Play.shake = 10; Play.lightsIn = 70;
  await wait(80);
  await say('info', 'The lights flicker on all over the building!');
  makeNoise(40 * TS + 8, 13 * TS, 400);                       // ...and everyone heard that
  await say('you', 'Uh oh. That was LOUD.');
  checkpoint();
};

STORY.escape = async () => {
  Audio.chain(); await wait(40);
  Audio.creak();
  await say('info', 'The chain falls to the floor with a CLANK. You push the doors open...');
  await fadeOut(40);
  G.scene = 'outro';
  Audio.setMood('silent', 2);
  await fadeIn(30);
  await say('you', 'Cold air! Stars! I MADE IT OUT!');
  await say('you', "I am never, EVER falling asleep at a party again.");
  await wait(50);
  Audio.setMood('calm', 1);
  await say('nobody', 'Somewhere behind you, a music box starts to play.');
  await fadeOut(50);
  // ...and you wake up. Back at the start, with nothing.
  G.state = newState();
  syncBand();
  Chompy.state = 'gone';
  placePlayer(5 * TS + 8, 17 * TS + 12);
  Play.p.flash = false;
  G.scene = 'play';
  await fadeIn(80);
  await say('you', '...Huh?');
  await say('you', 'Wait. This is the BALL PIT.');
  await say('you', "How am I back inside? Is it... midnight AGAIN?");
  Audio.sting(); Light.glitch = 30; Play.shake = 20;
  await wait(70);
  await fadeOut(60);
  try { localStorage.setItem('partys-over-beat-night1', '1'); localStorage.removeItem(SAVE_KEY); } catch (e) {}
  G.scene = 'end';
  Audio.setMood('title', 2);
  await fadeIn(40);
  await waitPress('a', 'start');
  Audio.select();
  await fadeOut(40);
  titleScreen();
};

// ---------------------------------------------------------------- caught!

const Scare = { t: 0, tip: '' };
const TIPS = [
  'Chompy hunts by SOUND. Hold B to tiptoe!',
  'Throw a rubber duck with A. Chompy will go see what squeaked!',
  'Hide under tables or in lockers. He can\'t find you in there!',
  "Chompy can't see far in the dark. Keep your distance!",
  'Hear your heart pounding? He is close. HIDE!',
  'Watch for his red eyes in the dark.',
];

async function jumpscare() {
  Scare.t = 0;
  G.scene = 'scare';
  Audio.scream();
  Audio.setMood('silent', 0.05);
  for (let i = 0; i < 72; i++) { Scare.t = i; await nextFrame(); }
  G.scene = 'caught';
  Scare.tip = TIPS[rand(0, TIPS.length - 1)];
  await wait(40);
  await waitPress('a', 'start');
  Audio.select();
  await fadeOut(20);
  restoreCheckpoint();
  G.scene = 'play';
  await fadeIn(30);
}

function drawScare() {
  const t = Scare.t;
  ctx.fillStyle = t < 2 ? '#ffffff' : '#000'; ctx.fillRect(0, 0, W, H);
  if (t >= 2 && t < 64) {
    const k = Math.min(1, (t - 2) / 7);
    const s = 1.3 + k * 1.0 + Math.sin(t * 1.7) * 0.05;
    const w = 160 * s, h = 90 * s;
    const x = (W - w) / 2 + rand(-6, 6), y = (H - h) / 2 + 14 + rand(-5, 5);
    ctx.drawImage(ART.face, Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    // his eyes blaze
    ctx.fillStyle = '#ff5030';
    for (const ex of [44, 112]) ctx.fillRect(Math.round(x + ex * s), Math.round(y + 5 * s), Math.round(4 * s), Math.round(17 * s));
    if (t % 6 < 2) { ctx.globalAlpha = 0.28; ctx.fillStyle = '#ff0010'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
    Light.glitch = 2;
  }
  Light.post(G.frame);
}

function drawCaught() {
  ctx.fillStyle = '#05040a'; ctx.fillRect(0, 0, W, H);
  drawBig('CHOMPED!', 'center', 34, '#e83a3a', 4, '#2a0808');
  const lines = wrapText(Scare.tip, 260);
  lines.forEach((l, i) => centerText(l, 104 + i * 12, '#c8c0d8'));
  if (Math.floor(G.frame / 35) % 2 === 0) centerText('PRESS A TO TRY AGAIN', 150, '#a89880');
  Light.post(G.frame);
}

function drawOutro() {
  // outside, under the stars
  ctx.fillStyle = '#0a0c1e'; ctx.fillRect(0, 0, W, H);
  const r = seeded(3);
  for (let i = 0; i < 70; i++) { ctx.fillStyle = r() < 0.2 ? '#f0e8c8' : '#7a7a9a'; ctx.fillRect(Math.floor(r() * W), Math.floor(r() * 110), 1, 1); }
  ctx.fillStyle = '#10121e'; ctx.fillRect(0, 110, W, 70);
  // the building behind you, with its sign and the open doors
  ctx.fillStyle = '#2c2644'; ctx.fillRect(40, 60, 240, 60);
  ctx.fillStyle = '#3a3256'; ctx.fillRect(40, 60, 240, 3);
  ctx.fillStyle = '#e8c840'; ctx.fillRect(110, 44, 100, 18);
  ctx.fillStyle = '#4c8a3a'; ctx.fillRect(114, 48, 10, 10); ctx.fillStyle = '#ff3020'; ctx.fillRect(116, 50, 2, 1); ctx.fillRect(120, 50, 2, 1);
  drawText(ctx, "CHOMPY'S", 134, 48, '#2e5a1a', null);
  ctx.fillStyle = '#0a0810'; ctx.fillRect(140, 88, 40, 32);
  ctx.fillStyle = '#4a6078'; ctx.fillRect(132, 88, 8, 32); ctx.fillRect(180, 88, 8, 32);
  // the parking lot light
  ctx.fillStyle = '#3a3a44'; ctx.fillRect(250, 70, 2, 60); ctx.fillStyle = '#f0e0a0'; ctx.fillRect(246, 68, 10, 3);
  Light.lights = [{ x: 251, y: 72, r: 90, i: 0.7, color: [255, 230, 170] }, { x: 160, y: 52, r: 60, i: 0.5, color: [255, 220, 120] }];
  Light.ambient = 0.55;
  Light.draw(G.frame);
  Light.post(G.frame);
}

function drawEnd() {
  ctx.fillStyle = '#05040a'; ctx.fillRect(0, 0, W, H);
  drawBig('NIGHT 1 COMPLETE', 'center', 36, '#c8c0b0', 2, '#2a0808');
  centerText('You escaped Chompy... or did you?', 80, '#a89cb8');
  centerText('TWINKLE is waking up.', 98, '#d8d0e6');
  centerText('NIGHT 2 is coming soon...', 116, '#8a6a5a');
  if (Math.floor(G.frame / 35) % 2 === 0) centerText('PRESS A', 156, '#a89880');
  Light.post(G.frame);
}
