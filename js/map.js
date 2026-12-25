// map.js — Chompy's Party Planet: the building, its rooms and its furniture.
// The map is a grid of 16-pixel tiles. Letters are floors, '#' is wall, and
// capital letters are furniture you bump into (some of it you can hide in).
'use strict';

const TS = 16, MW = 44, MH = 29;
const GRID = [];                                        // GRID[ty][tx] = tile letter
const SOLID_TILES = new Set([...'#TACOFPRLXEQSGW']);
const HIDE_TILES = new Set([...'TLQ']);                 // tables, lockers, the photo booth / pantry
const EXTRA_SOLID = new Set();                          // "x,y" tiles blocked by the band on stage

const ROOMS = [
  { id: 'arcade',  name: 'ARCADE',       x0: 1,  y0: 1,  x1: 12, y1: 11, floor: 'a' },
  { id: 'party',   name: 'PARTY ROOM',   x0: 14, y0: 1,  x1: 29, y1: 17, floor: 'p' },
  { id: 'kitchen', name: 'KITCHEN',      x0: 31, y0: 1,  x1: 42, y1: 11, floor: 'k' },
  { id: 'ballpit', name: 'BALL PIT',     x0: 1,  y0: 13, x1: 12, y1: 22, floor: 'm' },
  { id: 'service', name: 'SERVICE ROOM', x0: 31, y0: 13, x1: 42, y1: 22, floor: 's' },
  { id: 'lobby',   name: 'LOBBY',        x0: 14, y0: 19, x1: 29, y1: 27, floor: 'l' },
];

function buildGrid() {
  GRID.length = 0;
  for (let y = 0; y < MH; y++) GRID.push(Array(MW).fill('#'));
  const fill = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) GRID[y][x] = c; };
  const put = (c, ...xy) => { for (let i = 0; i < xy.length; i += 2) GRID[xy[i + 1]][xy[i]] = c; };
  for (const r of ROOMS) fill(r.x0, r.y0, r.x1, r.y1, r.floor);
  fill(15, 1, 28, 3, 'g');                        // the stage
  fill(2, 14, 8, 20, 'B');                        // the ball pit itself
  // doorways
  fill(13, 6, 13, 7, 'a');                        // arcade - party room
  fill(6, 12, 7, 12, 'a');                        // arcade - ball pit
  fill(30, 5, 30, 6, 'k');                        // party room - kitchen
  fill(36, 12, 37, 12, 'k');                      // kitchen - service room
  fill(30, 15, 30, 16, 's');                      // party room - service room
  fill(21, 18, 22, 18, 'l');                      // party room - lobby
  fill(13, 15, 13, 16, 'm');                      // ball pit - party room
  fill(13, 20, 13, 21, 'm');                      // ball pit - lobby
  // arcade: cabinets (G is Gator Bash) and snack tables
  put('A', 2, 1, 3, 1, 5, 1, 6, 1, 10, 1, 11, 1, 3, 6, 4, 6, 9, 6, 10, 6);
  put('G', 8, 1);
  put('T', 3, 10, 10, 10);
  // party room: speakers on the stage, party tables
  put('S', 15, 1, 28, 1);
  put('T', 17, 7, 26, 7, 21, 11, 17, 14, 26, 14);
  // kitchen
  put('C', 32, 1, 33, 1, 34, 1, 35, 1, 38, 1, 39, 1, 34, 6, 35, 6, 36, 6, 37, 6, 38, 6);
  put('O', 36, 1, 37, 1);
  put('F', 41, 1);
  put('Q', 31, 10);
  put('T', 40, 9);
  // service room
  put('L', 32, 13, 33, 13, 34, 13, 42, 16, 42, 17);
  put('X', 41, 21, 42, 21, 42, 20, 32, 21);
  put('W', 36, 21, 37, 21);
  // ball pit room
  put('T', 10, 13, 11, 22);
  // lobby: prize shelves, the prize counter, a photo booth, benches, the front doors
  put('R', 15, 19, 16, 19, 17, 19, 18, 19);
  put('P', 15, 22, 16, 22, 17, 22, 18, 22, 19, 22);
  put('Q', 28, 20);
  put('T', 25, 24, 27, 26);
  put('E', 20, 28, 21, 28, 22, 28, 23, 28);
}

const tileAt = (tx, ty) => (tx < 0 || ty < 0 || tx >= MW || ty >= MH) ? '#' : GRID[ty][tx];
const solidAt = (tx, ty) => SOLID_TILES.has(tileAt(tx, ty)) || EXTRA_SOLID.has(tx + ',' + ty);
const solidPx = (x, y) => solidAt(Math.floor(x / TS), Math.floor(y / TS));
// walls stop light and eyesight; furniture doesn't
const wallPx = (x, y) => { const t = tileAt(Math.floor(x / TS), Math.floor(y / TS)); return t === '#' || t === 'E'; };
const roomAt = (tx, ty) => ROOMS.find(r => tx >= r.x0 && tx <= r.x1 && ty >= r.y0 && ty <= r.y1) || null;
const tileCenter = (tx, ty) => ({ x: tx * TS + 8, y: ty * TS + 12 });

// can someone at (x0, y0) see (x1, y1)?
function los(x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 4);
  for (let i = 1; i < n; i++) if (wallPx(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false;
  return true;
}

// how far light gets in every direction from (x, y) before a wall stops it.
// Going up, it carries on a little way into the wall so the wall's face gets lit.
function castRays(x, y, r, n = 200) {
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU, dx = Math.cos(a), dy = Math.sin(a);
    let d = 0;
    while (d < r) { d += 2; if (wallPx(x + dx * d, y + dy * d)) break; }
    out[i] = Math.min(r, d + (dy < -0.2 ? 12 : 3));
  }
  return out;
}

// shortest walk between two tiles (4 directions), as a list of tiles after the start
function findPath(sx, sy, gx, gy) {
  if (solidAt(gx, gy)) {
    // aim for the closest open tile next to the goal instead
    let best = null;
    for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) if (!solidAt(gx + dx, gy + dy)) { best = [gx + dx, gy + dy]; break; }
    if (!best) return [];
    [gx, gy] = best;
  }
  const prev = new Int32Array(MW * MH).fill(-1), start = sy * MW + sx, goal = gy * MW + gx;
  prev[start] = start;
  const q = [start];
  for (let qi = 0; qi < q.length; qi++) {
    const c = q[qi];
    if (c === goal) break;
    const cx = c % MW, cy = (c / MW) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy, ni = ny * MW + nx;
      if (nx < 0 || ny < 0 || nx >= MW || ny >= MH || prev[ni] !== -1 || solidAt(nx, ny)) continue;
      prev[ni] = c; q.push(ni);
    }
  }
  if (prev[goal] === -1) return [];
  const path = [];
  for (let c = goal; c !== start; c = prev[c]) path.push([c % MW, (c / MW) | 0]);
  return path.reverse();
}

// ---------------------------------------------------------------- drawing the building

const MAPC = { canvas: null, cabs: [] };          // the pre-drawn map, and where the arcade screens are

const WALLPAPER = {
  arcade:  { base: '#1c1c42', trim: '#0e0e26' },
  party:   { base: '#55286a', trim: '#361646' },
  kitchen: { base: '#c4c4bc', trim: '#7a7a74' },
  ballpit: { base: '#2a8484', trim: '#185252' },
  service: { base: '#56585e', trim: '#36383e' },
  lobby:   { base: '#86283a', trim: '#3a1018' },
};
const CONFETTI = ['#e85a7a', '#58c0e8', '#f0d050', '#78d068', '#c070e0'];
const BALLS = ['#e84a5a', '#4a8ae8', '#f0d040', '#58c868', '#e870c8', '#f08a3a'];

function drawFloor(c, ch, x, y, tx, ty) {
  const r = seeded(tx * 92821 + ty * 6151 + 7);
  const px = (col, ax, ay, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(x + ax, y + ay, w, h); };
  switch (ch) {
    case 'a':   // arcade carpet: dark, with little neon squiggles
      px('#16163a', 0, 0, 16, 16);
      for (let i = 0; i < 3; i++) {
        const col = ['#2ad0e0', '#e848b0', '#e8d040'][Math.floor(r() * 3)], ax = Math.floor(r() * 13), ay = Math.floor(r() * 14);
        px(col, ax, ay, 2, 1); px(col, ax + 1, ay + 1, 2, 1);
      }
      break;
    case 'p':   // party room carpet with confetti
      px('#3a1f4e', 0, 0, 16, 16);
      for (let i = 0; i < 5; i++) px(CONFETTI[Math.floor(r() * 5)], Math.floor(r() * 15), Math.floor(r() * 15), r() < 0.5 ? 2 : 1, 1);
      break;
    case 'g': { // stage boards; the front edge has a row of (dead) light bulbs
      px('#6e4628', 0, 0, 16, 16);
      for (let ay = 3; ay < 16; ay += 4) { px('#4e301a', 0, ay, 16, 1); px('#4e301a', Math.floor(r() * 16), ay - 3, 1, 3); }
      if (tileAt(tx, ty + 1) !== 'g' && !SOLID_TILES.has(tileAt(tx, ty + 1))) {
        px('#3a2214', 0, 12, 16, 4); px('#8a7040', 3, 13, 2, 2); px('#8a7040', 11, 13, 2, 2);
      }
      break;
    }
    case 'k':   // kitchen tiles
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) px((i + j) % 2 ? '#a4a6a4' : '#d0d0c8', i * 8, j * 8, 8, 8);
      if (r() < 0.3) px('#8a8a7a', Math.floor(r() * 12), Math.floor(r() * 12), 3, 2);   // a smudge
      break;
    case 'l':   // the lobby's black and white checkerboard
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) px((i + j) % 2 ? '#1c1a20' : '#d8d4ca', i * 8, j * 8, 8, 8);
      break;
    case 'm': { // soft play mats in big squares of colour
      const col = ['#3a6ab0', '#c84848', '#e0b840', '#48a060'][((tx >> 1) + (ty >> 1)) % 4];
      px(col, 0, 0, 16, 16);
      px(shade(col, -0.3), tx % 2 ? 15 : 0, 0, 1, 16); px(shade(col, -0.3), 0, ty % 2 ? 15 : 0, 16, 1);
      break;
    }
    case 'B':   // plastic balls
      px('#1a1826', 0, 0, 16, 16);
      for (let i = 0; i < 10; i++) {
        const col = BALLS[Math.floor(r() * BALLS.length)], ax = Math.floor(r() * 14) - 1, ay = Math.floor(r() * 14) - 1;
        px(shade(col, -0.35), ax, ay + 1, 4, 3); px(col, ax, ay, 4, 3); px(col, ax + 1, ay - 1, 2, 5); px('#ffffff', ax + 1, ay, 1, 1);
      }
      break;
    case 's':   // concrete with stains
      px('#4a4a50', 0, 0, 16, 16);
      for (let i = 0; i < 6; i++) px(r() < 0.5 ? '#56565c' : '#3e3e44', Math.floor(r() * 16), Math.floor(r() * 16));
      if (r() < 0.15) px('#2e2e32', Math.floor(r() * 8), Math.floor(r() * 8), 6, 4);
      break;
  }
}

function drawWall(c, x, y, tx, ty) {
  // wall tops: a dark slab with a lighter rim wherever it meets the floor, so rooms read clearly
  c.fillStyle = '#231e2e'; c.fillRect(x, y, TS, TS);
  c.fillStyle = '#3a3248';
  const open = (dx, dy) => { const t = tileAt(tx + dx, ty + dy); return t !== '#' && t !== 'E'; };
  if (open(-1, 0)) c.fillRect(x, y, 1, TS);
  if (open(1, 0)) c.fillRect(x + TS - 1, y, 1, TS);
  if (open(0, -1)) c.fillRect(x, y, TS, 1);
  const below = tileAt(tx, ty + 1);
  if (below === '#' || below === 'E') return;
  // this wall faces into the room below it: paint the wallpaper on its face
  const room = roomAt(tx, ty + 1) || roomAt(tx, ty + 2) || ROOMS[1];
  const wp = WALLPAPER[room.id], r = seeded(tx * 311 + ty * 97);
  const px = (col, ax, ay, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(x + ax, y + ay, w, h); };
  px('#2a2434', 0, 4, 16, 1);
  px(wp.base, 0, 5, 16, 11);
  if (room.id === 'party' && ty === 0 && tx >= 15 && tx <= 28) {
    // the stage curtain
    px('#7a1626', 0, 5, 16, 11);
    for (let i = 1; i < 16; i += 3) px('#5a0e1a', i, 5, 1, 11);
    px('#c8a040', 0, 5, 16, 1);
  } else if (room.id === 'arcade') {
    px('#2ad0e0', 0, 9, 16, 1); px('#e848b0', 0, 11, 16, 1);
  } else if (room.id === 'party') {
    for (let i = 0; i < 2; i++) { const ax = 2 + Math.floor(r() * 11), ay = 7 + Math.floor(r() * 4); px('#e8c850', ax, ay + 1, 3, 1); px('#e8c850', ax + 1, ay, 1, 3); }
  } else if (room.id === 'kitchen') {
    for (let i = 0; i < 16; i += 4) px('#9a9a94', i, 5, 1, 11);
    px('#9a9a94', 0, 9, 16, 1);
  } else if (room.id === 'ballpit') {
    for (let i = 0; i < 16; i++) px('#e8d050', i, 9 + Math.round(Math.sin((x + i) / 3) * 1.5));
  } else if (room.id === 'service') {
    px('#7a6a5a', 0, 7, 16, 2); px('#5a4a3a', 0, 9, 16, 1);
    if (r() < 0.4) px('#46484e', Math.floor(r() * 12), 10, 4, 4);
  } else if (room.id === 'lobby') {
    for (let i = 0; i < 16; i += 8) { px('#3a1018', i + 3, 8, 2, 1); px('#3a1018', i + 2, 9, 4, 1); px('#3a1018', i + 3, 10, 2, 1); }
  }
  px(wp.trim, 0, 14, 16, 2);
}

// pixel helper for furniture
function box(c, col, x, y, w, h) { c.fillStyle = col; c.fillRect(x, y, w, h); }

function drawFurniture(c, ch, x, y, tx, ty) {
  const r = seeded(tx * 1297 + ty * 31);
  const room = roomAt(tx, ty);
  switch (ch) {
    case 'T': { // a round party table with a tablecloth, a slice of cake and a cup
      const cloth = ['#e8e0f0', '#f0c8d8', '#c8e0f0', '#f0e4b0'][Math.floor(r() * 4)];
      box(c, 'rgba(0,0,0,0.35)', x + 2, y + 13, 13, 3);
      box(c, shade(cloth, -0.3), x + 1, y + 9, 14, 5);
      box(c, cloth, x + 2, y + 2, 12, 9); box(c, cloth, x + 1, y + 3, 14, 7);
      for (let i = 0; i < 4; i++) box(c, CONFETTI[Math.floor(r() * 5)], x + 2 + Math.floor(r() * 11), y + 3 + Math.floor(r() * 6), 1, 1);
      box(c, '#ffffff', x + 4, y + 5, 5, 3);
      box(c, '#f0a0b8', x + 5, y + 4, 3, 2); box(c, '#fff4d0', x + 5, y + 4, 3, 1);
      box(c, '#d84858', x + 11, y + 4, 2, 3);
      break;
    }
    case 'A': case 'G': { // arcade cabinets (Gator Bash is the green one)
      const body = ch === 'G' ? '#2e7a2a' : ['#a02838', '#2848a0', '#6a2890', '#208868'][Math.floor(r() * 4)];
      box(c, shade(body, -0.4), x + 1, y - 6, 14, 22);
      box(c, body, x + 2, y - 6, 13, 22);
      box(c, ch === 'G' ? '#d8b830' : shade(body, 0.3), x + 3, y - 5, 11, 3);
      if (ch === 'G') { box(c, '#2e7a2a', x + 7, y - 5, 4, 2); box(c, '#ffffff', x + 9, y - 5, 1, 1); }
      box(c, '#08080c', x + 3, y - 1, 11, 7);
      box(c, shade(body, -0.25), x + 2, y + 7, 13, 3);
      box(c, '#e83a3a', x + 5, y + 8, 1, 1); box(c, '#e8d03a', x + 8, y + 8, 1, 1); box(c, '#3ae8e8', x + 11, y + 8, 1, 1);
      box(c, shade(body, -0.5), x + 2, y + 11, 13, 5);
      MAPC.cabs.push({ x: x + 3, y: y - 1, w: 11, h: 7, gator: ch === 'G', seed: tx * 7 + ty });
      break;
    }
    case 'C':   // steel counter
      box(c, '#b4b8bc', x, y + 1, 16, 5); box(c, '#e0e4e8', x, y + 1, 16, 1);
      box(c, '#6a6e76', x, y + 6, 16, 10); box(c, '#50545c', x + 7, y + 7, 1, 8);
      box(c, '#c0c4c8', x + 5, y + 9, 1, 2); box(c, '#c0c4c8', x + 10, y + 9, 1, 2);
      break;
    case 'O':   // oven
      box(c, '#3a3a40', x, y + 1, 16, 5);
      box(c, '#1a1a1e', x + 2, y + 2, 4, 3); box(c, '#1a1a1e', x + 10, y + 2, 4, 3);
      box(c, '#2a2a30', x, y + 6, 16, 10); box(c, '#3a2e1c', x + 3, y + 8, 10, 6);
      break;
    case 'F':   // tall fridge, with a note stuck on it
      box(c, '#a8aca8', x + 1, y - 10, 14, 26); box(c, '#d8dcd8', x + 2, y - 10, 12, 26);
      box(c, '#a8aca8', x + 2, y - 1, 12, 1);
      box(c, '#8a8e8a', x + 11, y - 7, 1, 4); box(c, '#8a8e8a', x + 11, y + 2, 1, 6);
      box(c, '#f0e070', x + 4, y - 6, 5, 5); box(c, '#a09040', x + 5, y - 5, 3, 1); box(c, '#a09040', x + 5, y - 3, 2, 1);
      break;
    case 'P':   // glass prize counter
      box(c, '#5a6e7e', x, y - 2, 16, 4); box(c, '#a8c0d0', x, y - 2, 16, 1);
      box(c, '#24303e', x, y + 2, 16, 12);
      for (let i = 0; i < 3; i++) box(c, CONFETTI[Math.floor(r() * 5)], x + 2 + i * 5, y + 6 + Math.floor(r() * 4), 3, 3);
      box(c, '#5a2a30', x, y + 14, 16, 2);
      break;
    case 'R': { // shelves of plushies: little Chompys, bunnies and gumdrops
      box(c, '#3a2414', x, y - 8, 16, 24); box(c, '#5a3a22', x + 1, y - 8, 14, 24);
      for (const sy of [-3, 4, 11]) {
        box(c, '#2a180c', x + 1, y + sy, 14, 1);
        for (let i = 0; i < 3; i++) {
          const col = ['#4c8a3a', '#e0d8ee', '#c83040'][Math.floor(r() * 3)];
          box(c, col, x + 2 + i * 5, y + sy - 4, 4, 4); box(c, '#101010', x + 3 + i * 5, y + sy - 3, 1, 1); box(c, '#101010', x + 4 + i * 5, y + sy - 3, 1, 1);
        }
      }
      break;
    }
    case 'L':   // locker
      box(c, '#2e3a4e', x + 1, y - 8, 14, 24); box(c, '#4a5a72', x + 2, y - 8, 12, 24);
      box(c, '#36445a', x + 8, y - 8, 1, 24);
      for (let i = 0; i < 3; i++) { box(c, '#232c3a', x + 3, y - 6 + i * 2, 4, 1); box(c, '#232c3a', x + 10, y - 6 + i * 2, 3, 1); }
      box(c, '#a0a8b4', x + 6, y + 3, 1, 3); box(c, '#a0a8b4', x + 10, y + 3, 1, 3);
      break;
    case 'X':   // cardboard boxes
      box(c, '#6a5032', x + 1, y + 4, 14, 11); box(c, '#8a6a42', x + 1, y + 4, 14, 3); box(c, '#c8b080', x + 7, y + 4, 2, 11);
      box(c, '#6a5032', x + 4, y - 2, 9, 6); box(c, '#9a7a4e', x + 4, y - 2, 9, 2);
      break;
    case 'Q':
      if (room && room.id === 'lobby') {   // photo booth with a red curtain
        box(c, '#2a2a30', x, y - 12, 16, 28); box(c, '#e8c840', x + 1, y - 12, 14, 4);
        box(c, '#a02838', x + 2, y - 7, 12, 22);
        for (let i = 3; i < 14; i += 3) box(c, '#781c28', x + i, y - 7, 1, 22);
      } else {                              // a tall pantry cupboard
        box(c, '#4a3020', x + 1, y - 10, 14, 26); box(c, '#7a5030', x + 2, y - 10, 12, 26);
        box(c, '#4a3020', x + 8, y - 10, 1, 26); box(c, '#d0b070', x + 6, y + 2, 1, 2); box(c, '#d0b070', x + 10, y + 2, 1, 2);
      }
      break;
    case 'S':   // big speaker
      box(c, '#18161c', x + 2, y - 4, 12, 19);
      box(c, '#2e2c34', x + 4, y - 2, 8, 7); box(c, '#0c0a0e', x + 6, y, 4, 3);
      box(c, '#2e2c34', x + 5, y + 7, 6, 6); box(c, '#0c0a0e', x + 7, y + 9, 2, 2);
      break;
    case 'W':   // workbench with spare Chompy heads on it
      box(c, '#3a2a1e', x, y + 4, 16, 12); box(c, '#5a4030', x, y + 4, 16, 3);
      box(c, '#4c8a3a', x + 3, y - 2, 10, 7); box(c, '#76ae50', x + 5, y + 3, 8, 3);
      box(c, '#120c10', x + 4, y - 1, 2, 2); box(c, '#120c10', x + 10, y - 1, 2, 2);
      for (let i = 5; i < 13; i += 2) box(c, '#eeeadc', x + i, y + 5, 1, 1);
      break;
    case 'E':   // the front doors, chained shut
      box(c, '#3a3a44', x, y, 16, 16); box(c, '#1e2a3a', x + 1, y + 2, 14, 12); box(c, '#4a6078', x + 3, y + 3, 2, 8);
      for (let i = 0; i < 16; i += 2) box(c, '#9a9aa4', x + i, y + 7 + (i % 4 === 0 ? 0 : 1), 2, 1);
      if (tx === 21) { box(c, '#d8b040', x + 13, y + 7, 6, 5); box(c, '#8a6a20', x + 15, y + 9, 2, 2); }
      break;
  }
}

// little things painted on the walls: posters, signs, the fuse box, notes
function drawWallDecor(c) {
  const at = (tx, ty) => [tx * TS, ty * TS];
  // posters of the band in the lobby and party room
  for (const [tx, ty] of [[25, 18], [27, 18], [16, 18]]) {
    const [x, y] = at(tx, ty);
    box(c, '#e8c840', x + 3, y + 5, 10, 9); box(c, '#3a1f4e', x + 4, y + 6, 8, 7);
    box(c, '#4c8a3a', x + 5, y + 7, 6, 5); box(c, '#ff3020', x + 6, y + 8, 1, 1); box(c, '#ff3020', x + 9, y + 8, 1, 1); box(c, '#eeeadc', x + 6, y + 11, 4, 1);
  }
  // the fuse box (with a lightning bolt) and the clipboard log, in the service room
  { const [x, y] = at(40, 12); box(c, '#3a3c42', x + 2, y + 4, 12, 11); box(c, '#6a6c74', x + 3, y + 5, 10, 9); box(c, '#e8d040', x + 7, y + 6, 2, 3); box(c, '#e8d040', x + 6, y + 9, 2, 3); }
  { const [x, y] = at(38, 12); box(c, '#6a4a2a', x + 4, y + 5, 8, 10); box(c, '#e8e4d8', x + 5, y + 7, 6, 7); box(c, '#9a9a9a', x + 6, y + 9, 4, 1); box(c, '#9a9a9a', x + 6, y + 11, 3, 1); }
  // the manager's memo by the lobby door
  { const [x, y] = at(20, 18); box(c, '#e8e4d8', x + 4, y + 6, 8, 9); box(c, '#d84040', x + 7, y + 5, 2, 2); box(c, '#8a8a8a', x + 5, y + 9, 6, 1); box(c, '#8a8a8a', x + 5, y + 11, 5, 1); }
  // NO SHOES IN THE BALL PIT
  { const [x, y] = at(3, 12); box(c, '#f0f0e8', x + 2, y + 6, 12, 7); box(c, '#d03030', x + 4, y + 8, 8, 1); box(c, '#d03030', x + 4, y + 10, 6, 1); }
}

function buildMapCanvas() {
  const cv = document.createElement('canvas'); cv.width = MW * TS; cv.height = MH * TS;
  const c = cv.getContext('2d');
  MAPC.cabs = [];
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const ch = GRID[ty][tx], x = tx * TS, y = ty * TS;
    if (ch === '#') drawWall(c, x, y, tx, ty);
    else if (ch === 'E') drawWall(c, x, y, tx, ty);
    else drawFloor(c, SOLID_TILES.has(ch) ? (roomAt(tx, ty) || ROOMS[1]).floor : ch, x, y, tx, ty);
  }
  drawWallDecor(c);
  // furniture goes on last, top row first, so tall things can lean over the tile above
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const ch = GRID[ty][tx];
    if (SOLID_TILES.has(ch) && ch !== '#') drawFurniture(c, ch, tx * TS, ty * TS, tx, ty);
  }
  MAPC.canvas = cv;
}
