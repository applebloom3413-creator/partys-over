// art.js — every sprite, painted pixel by pixel with the Pix painter:
// the kid, Chompy the Gator, the rest of the band, items, and the jumpscare.
'use strict';

const ART = { kid: {}, chompy: {}, items: {} };

// ---------------------------------------------------------------- you

const KID = { skin: '#e2b490', hair: '#5a3a24', hood: '#3a6ab8', hoodDk: '#2a4c88', jeans: '#2c3654', shoe: '#1c1820', hat1: '#f0c840', hat2: '#e04a78', eye: '#201820' };

// the kid from the party, still wearing a paper party hat. 14x22, feet at (7, 21)
function kidPix(dir, f) {
  const p = new Pix(14, 22);
  const side = dir === 'left' || dir === 'right';
  if (side) {
    p.rect(5, 17, 2, f ? 3 : 4, KID.jeans); p.rect(7, 17, 2, f ? 4 : 3, shade(KID.jeans, -0.2));
    p.rect(5, f ? 19 : 20, 3, 1, KID.shoe); p.rect(7, f ? 20 : 19, 3, 1, KID.shoe);
  } else {
    p.rect(4, 17, 2, f ? 3 : 4, KID.jeans); p.rect(8, 17, 2, f ? 4 : 3, KID.jeans);
    p.rect(4, f ? 19 : 20, 2, 1, KID.shoe); p.rect(8, f ? 20 : 19, 2, 1, KID.shoe);
  }
  // hoodie
  p.rect(side ? 4 : 3, 11, side ? 6 : 8, 6, KID.hood);
  p.rect(side ? 4 : 3, 16, side ? 6 : 8, 1, KID.hoodDk);
  if (side) { p.rect(6, 12, 2, 4, KID.hoodDk); p.set(7, 16, KID.skin); }
  else { p.rect(2, 12, 1, 4, KID.hoodDk); p.rect(11, 12, 1, 4, KID.hoodDk); p.set(2, 16, KID.skin); p.set(11, 16, KID.skin); }
  if (dir === 'down') { p.rect(6, 12, 1, 2, '#d8d8e0'); p.rect(8, 12, 1, 2, '#d8d8e0'); }
  // head
  p.ellipse(7, 7.5, 4.5, 4.2, KID.skin);
  if (dir === 'up') p.ellipse(7, 7.5, 4.5, 4.2, KID.hair, true);
  else if (dir === 'down') {
    p.rect(2, 3, 10, 3, KID.hair, true);
    p.set(5, 8, KID.eye); p.set(9, 8, KID.eye);
    p.set(4, 10, '#e89a90'); p.set(10, 10, '#e89a90');
  } else {
    p.rect(2, 3, 10, 3, KID.hair, true); p.rect(2, 3, 4, 7, KID.hair, true);
    p.set(9, 8, KID.eye); p.set(10, 10, '#e89a90');
  }
  // the party hat, a bit crooked
  p.poly([7.5, -0.5, 4, 5, 10.5, 4], KID.hat1);
  p.rect(0, 2, 14, 1, KID.hat2, KID.hat1);
  p.rect(0, 4, 14, 1, KID.hat2, KID.hat1);
  p.outline();
  return dir === 'left' ? p.flipX() : p;
}

// ---------------------------------------------------------------- Chompy the Gator

const CHC = {
  g: '#4c8a3a', gd: '#36662a', gl: '#76ae50', belly: '#d6c478', bellyDk: '#b0a058',
  vest: '#6a3a8e', tooth: '#eeeadc', metal: '#8a8e98', metalDk: '#5a5e68',
  hat: '#3e2450', band: '#d8b040', bow: '#c83848', socket: '#120c10', mouth: '#2a1418',
};

// a big animatronic gator in a purple vest and a little top hat. 24x34, feet at (12, 33).
// His eyes are left as empty sockets: the game lights them up red, so they glow in the dark.
function chompyPix(dir, f) {
  const p = new Pix(24, 34);
  const side = dir === 'left' || dir === 'right';
  if (dir === 'up') p.poly([10, 24, 14, 24, 13, 34, 11, 34], CHC.gd);       // tail
  if (side) p.poly([7, 22, 9, 28, 0, 32], CHC.gd);
  // legs and big feet
  p.rect(7, 27, 4, f ? 5 : 6, CHC.gd); p.rect(13, 27, 4, f ? 6 : 5, CHC.gd);
  p.rect(6, f ? 31 : 32, 6, 2, CHC.g); p.rect(12, f ? 32 : 31, 6, 2, CHC.g);
  // body
  p.ellipse(12, 21, 7.5, 7.5, CHC.g);
  if (dir !== 'up') {
    p.ellipse(side ? 14 : 12, 22, 4.5, 5.5, CHC.belly, true);
    for (let y = 19; y < 28; y += 2) p.rect(0, y, 24, 1, CHC.bellyDk, CHC.belly);
    p.rect(4, 14, 4, 10, CHC.vest, CHC.g); p.rect(16, 14, 4, 10, CHC.vest, CHC.g);
    if (!side) p.rect(10, 14, 4, 2, CHC.bow);
  } else {
    p.rect(4, 14, 16, 10, CHC.vest, CHC.g);
    for (let y = 15; y < 26; y += 3) p.rect(11, y, 2, 1, CHC.gl);
  }
  // arms: one has torn skin, with the metal showing underneath
  if (side) {
    p.rect(11, 16, 3, 9, CHC.gd); p.rect(11, 21, 3, 3, CHC.metal);
    p.set(11, 25, CHC.tooth); p.set(13, 25, CHC.tooth);
  } else {
    p.rect(2, 16, 3, 9, CHC.g); p.rect(19, 16, 3, 9, CHC.g);
    p.rect(19, 20, 3, 4, CHC.metal); p.set(20, 21, CHC.metalDk);
    for (const x of [2, 4, 19, 21]) p.set(x, 25, CHC.tooth);
  }
  // head
  if (dir === 'down') {
    p.ellipse(12, 7.5, 8, 6, CHC.g);
    p.ellipse(7.5, 4, 2.8, 2.6, CHC.g); p.ellipse(16.5, 4, 2.8, 2.6, CHC.g);
    p.ellipse(12, 11.5, 6.5, 3.5, CHC.gl);
    p.rect(6, 12, 13, 1, CHC.mouth);
    for (let x = 6; x <= 18; x += 2) p.set(x, 13, CHC.tooth);
    for (let x = 7; x <= 17; x += 2) p.set(x, 11, CHC.tooth);
    p.set(10, 9, CHC.socket); p.set(14, 9, CHC.socket);
    p.ellipse(7.5, 4.5, 1.6, 1.4, CHC.socket); p.ellipse(16.5, 4.5, 1.6, 1.4, CHC.socket);
    p.rect(17, 7, 2, 2, CHC.metal);
  } else if (dir === 'up') {
    p.ellipse(12, 7.5, 8, 6, CHC.g);
    p.ellipse(7.5, 4, 2.8, 2.6, CHC.g); p.ellipse(16.5, 4, 2.8, 2.6, CHC.g);
    p.rect(11, 5, 2, 8, CHC.gd);
  } else {
    p.ellipse(9, 7.5, 6.5, 5.5, CHC.g);
    p.ellipse(11, 4, 2.8, 2.6, CHC.g);
    p.rect(12, 7, 11, 4, CHC.gl); p.rect(12, 10, 11, 2, CHC.g);
    p.rect(13, 10, 10, 1, CHC.mouth);
    for (let x = 13; x <= 22; x += 2) { p.set(x, 9, CHC.tooth); p.set(x + 1, 11, CHC.tooth); }
    p.set(21, 7, CHC.socket);
    p.ellipse(11, 4.5, 1.6, 1.4, CHC.socket);
    p.rect(5, 8, 2, 2, CHC.metal);
  }
  // the little top hat
  const hx = side ? 6 : 9;
  p.rect(hx, 0, 6, 3, CHC.hat); p.rect(hx, 2, 6, 1, CHC.band); p.rect(hx - 1, 3, 8, 1, CHC.hat);
  p.outline();
  return dir === 'left' ? p.flipX() : p;
}
// where the eye sockets are, for each way he can face (relative to the sprite's top-left)
const CHOMPY_EYES = { down: [[7, 4], [16, 4]], right: [[11, 4]], left: [[11, 4]], up: [] };

// ---------------------------------------------------------------- the rest of the band (asleep... for now)

function starAt(p, x, y, c) {
  ['..#..', '.###.', '#####', '.###.', '.#.#.'].forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') p.set(x - 2 + i, y - 2 + j, c); }));
}

// Twinkle the Star Bunny, slumped over her keyboard. 20x34, feet at (10, 33)
function twinklePix() {
  const p = new Pix(20, 34);
  const fur = '#d8d0e6', furDk = '#a89cc0', pink = '#e8a0b8';
  p.rect(5, 0, 3, 10, fur); p.rect(6, 2, 1, 7, pink);
  p.poly([11, 6, 14, 4, 19, 9, 17, 11], fur);                // one ear flopped over
  p.ellipse(10, 13, 6, 5, fur);
  p.rect(6, 12, 3, 1, '#3a2a40'); p.rect(12, 12, 3, 1, '#3a2a40');   // eyes shut tight
  p.set(9, 15, pink); p.set(10, 15, pink);
  p.rect(9, 17, 2, 2, '#f4f0e8');
  p.ellipse(10, 25, 7, 7, '#c4bcd8');
  p.ellipse(10, 26, 4, 5, '#ece6f2', true);
  starAt(p, 10, 24, '#f0c840');
  p.rect(2, 20, 3, 9, furDk); p.rect(15, 20, 3, 9, furDk);
  p.rect(5, 30, 4, 3, fur); p.rect(11, 30, 4, 3, fur);
  p.outline();
  return p;
}

// Gumdrop the Candy Clown, asleep at the drums. 22x30, feet at (11, 29)
function gumdropPix() {
  const p = new Pix(22, 30);
  const red = '#c83040', redLt = '#e85868', redDk = '#8a1c2c';
  p.ellipse(11, 18, 9.5, 11, red);
  p.rect(0, 26, 22, 4, null);                                // a flat bottom, like a real gumdrop
  const r = seeded(5);
  for (let i = 0; i < 30; i++) p.set(Math.floor(r() * 22), Math.floor(r() * 26), '#f4e0e4', red);
  p.ellipse(7, 12, 2.5, 3.5, redLt, red);
  p.ellipse(7.5, 16, 2.5, 2.5, '#f4f0ec'); p.ellipse(14.5, 16, 2.5, 2.5, '#f4f0ec');
  p.rect(6, 16, 3, 1, '#2a1a24'); p.rect(13, 16, 3, 1, '#2a1a24');
  p.ellipse(11, 19, 1.8, 1.8, '#f02838');
  for (let x = 6; x <= 16; x++) p.set(x, 22 + Math.round(Math.sin((x - 6) / 10 * Math.PI) * 2), '#3a0a14');
  p.ellipse(11, 5, 2.5, 2.5, '#e01830'); p.line(11, 3, 13, 0, '#3a6a2a');
  p.rect(0, 17, 3, 6, redDk); p.rect(19, 17, 3, 6, redDk);
  p.rect(0, 22, 3, 2, '#f4f0ec'); p.rect(19, 22, 3, 2, '#f4f0ec');
  p.rect(4, 26, 5, 3, '#e8d040'); p.rect(13, 26, 5, 3, '#e8d040');
  p.outline();
  return p;
}

// ---------------------------------------------------------------- items

function duckPix() {           // a squeaky rubber duck
  const p = new Pix(10, 9);
  p.ellipse(5, 6, 4.5, 2.8, '#f0d040');
  p.ellipse(3.5, 3, 2.4, 2.4, '#f0d040');
  p.rect(0, 3, 2, 1, '#f08a2a');
  p.set(3, 2, '#1a1418');
  p.rect(5, 5, 3, 1, '#c8a830');
  p.outline();
  return p;
}
function fusePix() {
  const p = new Pix(11, 6);
  p.rect(2, 1, 7, 4, '#a8d0e8'); p.rect(3, 2, 5, 1, '#e8f4ff');
  p.rect(0, 1, 2, 4, '#c0c4cc'); p.rect(9, 1, 2, 4, '#c0c4cc');
  p.rect(4, 3, 3, 1, '#e08a3a');
  p.outline();
  return p;
}
function keyPix() {
  const p = new Pix(11, 6);
  p.ellipse(2.5, 3, 2.5, 2.5, '#e8c040'); p.set(2, 3, null); p.set(2, 2, null);
  p.rect(5, 2, 6, 2, '#e8c040'); p.rect(8, 4, 1, 1, '#e8c040'); p.rect(10, 4, 1, 1, '#e8c040');
  p.outline();
  return p;
}
function paperPix() {
  const p = new Pix(8, 9);
  p.rect(0, 0, 8, 9, '#e8e4d8');
  for (let y = 2; y < 8; y += 2) p.rect(1, y, 5 + (y % 4 ? 1 : 0), 1, '#8a8a90');
  p.outline();
  return p;
}

// ---------------------------------------------------------------- the jumpscare

// Chompy's face, jaws open as wide as they go, coming right at you. 160x90 (drawn 2x or bigger)
function facePix() {
  const p = new Pix(160, 90);
  const { g, gd, gl, tooth } = CHC;
  p.ellipse(80, 23, 72, 21, g);
  p.ellipse(46, 14, 18, 13, g); p.ellipse(114, 14, 18, 13, g);
  // the mouth and the dark throat
  p.poly([12, 26, 148, 26, 138, 84, 22, 84], '#4a0c16');
  p.ellipse(80, 60, 30, 20, '#1e0408');
  p.ellipse(80, 62, 15, 10, '#060002');
  p.ellipse(80, 84, 42, 9, '#a83848');
  p.rect(70, 78, 20, 2, '#7a2030');
  // lower jaw
  p.poly([8, 78, 152, 78, 142, 90, 18, 90], g);
  p.rect(8, 86, 144, 4, gd);
  // teeth: big crooked upper ones, smaller lower ones, one missing
  for (let i = 0; i < 12; i++) {
    if (i === 7) continue;
    const x = 16 + i * 11, len = (i === 1 || i === 10) ? 20 : 10 + (i % 3) * 3;
    p.poly([x, 26, x + 9, 26, x + 4.5 + (i % 2 ? 1 : -1), 26 + len], tooth);
    p.line(x + 6, 27, x + 5, 26 + len - 3, '#c8c4b0');
  }
  for (let i = 0; i < 11; i++) { const x = 22 + i * 11; p.poly([x, 80, x + 8, 80, x + 4, 69 - (i % 2) * 3], tooth); }
  p.rect(12, 24, 136, 2, gd);
  // bumpy scales
  const r = seeded(11);
  for (let i = 0; i < 140; i++) p.set(Math.floor(r() * 160), Math.floor(r() * 26), r() < 0.5 ? gl : gd, g);
  // eyes: yellow, with slits that blaze red
  p.ellipse(46, 13, 10, 9, '#d8c040'); p.ellipse(114, 13, 10, 9, '#d8c040');
  p.rect(44, 5, 4, 17, '#ff2a1a'); p.rect(112, 5, 4, 17, '#ff2a1a');
  p.rect(45, 9, 2, 6, '#fff0c0'); p.rect(113, 9, 2, 6, '#fff0c0');
  // angry brows
  p.poly([28, 4, 62, 9, 62, 5, 32, 1], gd); p.poly([132, 4, 98, 9, 98, 5, 128, 1], gd);
  p.ellipse(68, 20, 3, 2, CHC.socket); p.ellipse(92, 20, 3, 2, CHC.socket);
  // a rip in his cheek, with metal and wires underneath
  p.poly([122, 22, 142, 17, 147, 30, 128, 32], CHC.metal);
  p.set(127, 24, CHC.metalDk); p.set(136, 22, CHC.metalDk); p.set(141, 27, CHC.metalDk);
  p.line(130, 30, 126, 40, '#d83030'); p.line(134, 30, 133, 42, '#3060d8');
  p.outline();
  return p;
}

// ---------------------------------------------------------------- build it all

function buildArt() {
  for (const d of ['down', 'up', 'left', 'right']) {
    ART.kid[d] = [kidPix(d, 0).canvas(), kidPix(d, 1).canvas()];
    ART.chompy[d] = [chompyPix(d, 0).canvas(), chompyPix(d, 1).canvas()];
  }
  ART.twinkle = twinklePix().canvas();
  ART.gumdrop = gumdropPix().canvas();
  ART.items = { duck: duckPix().canvas(), fuse: fusePix().canvas(), key: keyPix().canvas(), paper: paperPix().canvas() };
  ART.face = facePix().canvas();
}
