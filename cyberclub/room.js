'use strict';
// Пять комнат клуба. Неподвижное рисуется в кэш (drawRoom), живое — каждый кадр (drawRoomLive).
const THEMES = [
  { w: ['#40336b', '#4a3c79'], n: ['#53438a', '#5e4d99'], cap: '#7a68b8', floor: ['#5b5178', '#645a83'], slab: ['#2b1f4d', '#201638'], rug: ['#7b3fd0', '#8a4be0', '#ffcf4a'], neon: ['#ff3da5', '#ff8fd0'], sky: ['#4a2f86', '#26184d', '#130b2b'], grid: 'rgba(255,255,255,.05)' },
  { w: ['#1f6a78', '#237685'], n: ['#2a8595', '#3092a3'], cap: '#7fd0d8', floor: ['#c98d55', '#d1975f'], slab: ['#7a4b28', '#5f391d'], rug: ['#2f59c9', '#3767dd', '#ffe066'], neon: ['#ffb020', '#ffe08a'], sky: ['#2f7f9a', '#174a63', '#0b2536'], grid: 'rgba(90,45,15,.35)' },
  { w: ['#5a1f3c', '#672546'], n: ['#722a4c', '#803157'], cap: '#e0b04a', floor: ['#ede4dc', '#cfc0c4'], slab: ['#8c6a2c', '#6e521f'], rug: ['#a3214f', '#b82a5d', '#ffd35c'], neon: ['#ffb300', '#ffe08a'], sky: ['#7d2b50', '#441630', '#210a18'], grid: 'rgba(200,150,60,.5)' },
  { w: ['#1a2350', '#202b60'], n: ['#222e66', '#293777'], cap: '#5f7cff', floor: ['#262b4d', '#2b3158'], slab: ['#141833', '#0f1228'], rug: ['#1c4bd6', '#2458ee', '#3ff2ff'], neon: ['#2f7bff', '#9fd0ff'], sky: ['#27408f', '#121c4a', '#080d26'], grid: 'rgba(80,140,255,.3)' },
  { w: ['#c9d3ee', '#d6dff6'], n: ['#dde5f8', '#e9effd'], cap: '#ffffff', floor: ['#39305f', '#423870'], slab: ['#8f9cc9', '#707cab'], rug: ['#00a8b8', '#00bccb', '#ffffff'], neon: ['#00d5e8', '#b8fbff'], sky: ['#5a3ea8', '#2a1b63', '#120a33'], grid: 'rgba(0,230,255,.35)' },
];
let theme = THEMES[0];

function poster(x, w, bg, kind) {
  wallN(x, 1.35, w, .8, () => {
    fill(INK, 0, 0, 1, 1); fill(bg, .06, .05, .88, .9);
    if (kind === 0) { dot(.5, .42, .26, '#ffe066'); fill(INK, .38, .34, .08, .12); fill(INK, .56, .34, .08, .12); fill(INK, .36, .56, .3, .05); }
    else if (kind === 1) { g.fillStyle = '#ffd35c'; g.beginPath(); g.moveTo(.2, .56); g.lineTo(.2, .24); g.lineTo(.36, .4); g.lineTo(.5, .18); g.lineTo(.64, .4); g.lineTo(.8, .24); g.lineTo(.8, .56); g.fill(); }
    else { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(.58, .14); g.lineTo(.28, .46); g.lineTo(.48, .46); g.lineTo(.4, .7); g.lineTo(.72, .36); g.lineTo(.52, .36); g.fill(); }
    fill('#fff', .16, .78, .68, .09);
  });
}
function plant(x, y) {
  box(x, y, 0, .42, .42, .4, '#e8e2f5'); const [px, py] = iso(x + .21, y + .21, .42);
  for (const [a, l] of [[-.9, 24], [-.45, 34], [0, 40], [.45, 33], [.9, 23]]) { g.save(); g.translate(px, py); g.rotate(a); g.fillStyle = '#35b566'; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.ellipse(0, -l / 2, 6, l / 2, 0, 0, 7); g.fill(); g.stroke(); g.restore(); }
}
function runner(points, T) { poly(points.map(p => iso(...p)), T.rug[0]); poly(points.map(p => iso(...p)), null, T.rug[2], 2.5); }

function drawRoom(club) {
  const { w, d } = Club.HALL, H = 2.55, n = club.cur, T = theme;
  poly([iso(0, d), iso(w, d), iso(w, d, -.45), iso(0, d, -.45)], T.slab[0], INK, 2);
  poly([iso(w, 0), iso(w, d), iso(w, d, -.45), iso(w, 0, -.45)], T.slab[1], INK, 2);
  for (let x = 0; x < w; x++) for (let y = 0; y < d; y++) poly([iso(x, y), iso(x + 1, y), iso(x + 1, y + 1), iso(x, y + 1)], T.floor[(x + y) % 2]);
  g.strokeStyle = T.grid; g.lineWidth = 1.2;
  if (n === 1) for (let y = 0; y <= d * 2; y++) { g.beginPath(); g.moveTo(...iso(0, y / 2)); g.lineTo(...iso(w, y / 2)); g.stroke(); }
  else if (n > 1) for (let i = 1; i < w; i++) { g.beginPath(); g.moveTo(...iso(i, 0)); g.lineTo(...iso(i, d)); g.moveTo(...iso(0, i)); g.lineTo(...iso(w, i)); g.stroke(); }
  if (n === 4) for (let x = 1; x < w; x += 2) for (let y = 1; y < d; y += 2) poly([iso(x - .16, y), iso(x, y - .16), iso(x + .16, y), iso(x, y + .16)], '#3ff2ff');
  // ковёр: квадрат в середине или дорожки между рядами
  if (Club.HALL.aisle) {
    if (n === 3) { poly([iso(.15, .1), iso(5, .1), iso(5, 5), iso(.15, 5)], '#1b2f8f'); poly([iso(.15, .1), iso(5, .1), iso(5, 5), iso(.15, 5)], null, T.rug[2], 3); }
    runner([[5.1, .7], [5.95, .7], [5.95, 6.8], [5.1, 6.8]], T);
  } else {
    for (let x = 2; x < 5; x++) for (let y = 2; y < 5; y++) poly([iso(x, y), iso(x + 1, y), iso(x + 1, y + 1), iso(x, y + 1)], T.rug[(x + y) % 2 ? 0 : 1]);
    poly([iso(2, 2), iso(5, 2), iso(5, 5), iso(2, 5)], null, T.rug[2], 3); poly([iso(2.18, 2.18), iso(4.82, 2.18), iso(4.82, 4.82), iso(2.18, 4.82)], null, 'rgba(255,255,255,.25)', 1.5);
  }
  // стены
  const wall = (c, cells) => {
    fill(c[0], 0, 0, 1, 1);
    if (n === 0) for (let r = 0; r < 12; r++) for (let i = -1; i < cells * 2; i++) { if ((r * 7 + i * 13) % 5 === 0) fill(c[1], (i + (r % 2) / 2) / (cells * 2) + .003, r / 12 + .008, 1 / (cells * 2) - .006, 1 / 12 - .016); }
    else for (let i = 0; i < cells; i++) { if (i % 2) fill(c[1], i / cells, 0, 1 / cells, 1); if (n > 2) fill('rgba(0,0,0,.14)', i / cells, 0, .004, 1); }
    if (n === 1 || n === 2) { fill(n === 1 ? '#fff' : '#ffd35c', 0, .66, 1, .018); fill('rgba(0,0,0,.16)', 0, .678, 1, .33); }
    fill('rgba(0,0,0,.25)', 0, .95, 1, .05); fill('rgba(255,255,255,.12)', 0, 0, 1, .02);
  };
  wallW(0, 0, d, H, () => wall(T.w, d)); wallN(0, 0, w, H, () => wall(T.n, w));
  poly([iso(0, d, 0), iso(0, d, H), iso(-.22, d, H), iso(-.22, d, -.45), iso(0, d, -.45)], T.slab[0], INK, 2);
  poly([iso(w, 0, 0), iso(w, 0, H), iso(w, -.22, H), iso(w, -.22, -.45), iso(w, 0, -.45)], T.slab[1], INK, 2);
  poly([iso(0, d, H), iso(0, 0, H), iso(w, 0, H), iso(w, -.22, H), iso(-.22, -.22, H), iso(-.22, d, H)], T.cap, INK, 2);

  if (n === 0) {
    for (const [c, lw] of [[INK, 11], ['#8e97b5', 7], ['#c3cbe2', 2]]) { g.strokeStyle = c; g.lineWidth = lw; g.lineJoin = 'round'; g.beginPath(); g.moveTo(...iso(.1, d - .1, 2.32)); g.lineTo(...iso(.1, .1, 2.32)); g.lineTo(...iso(5.4, .1, 2.32)); g.lineTo(...iso(5.4, .1, 2.6)); g.stroke(); }
    poster(3.32, .62, '#ff5d7a', 0);
    wallW(3.5, 1.3, .7, .85, () => { fill(INK, 0, 0, 1, 1); fill('#27c4c9', .06, .05, .88, .9); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(.5, .14); g.lineTo(.78, .62); g.lineTo(.22, .62); g.fill(); dot(.5, .46, .1, '#ff5d7a'); fill('#123', .16, .76, .68, .1); });
    if (!club.studio) { box(.12, .12, 0, .8, .75, .55, '#c89158'); box(.22, .2, .55, .55, .5, .42, '#d9a468'); }
  } else if (n === 1) { poster(2.9, .6, '#ff7a3a', 2); poster(4.75, .6, '#7a4be0', 0); plant(.12, 5.1); }
  else if (n === 2) { poster(3.32, .62, '#7a1f45', 1); if (!club.studio) plant(.2, .2); }
  else if (n === 3) {
    for (const y of [2.38]) { g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.moveTo(...iso(.1, d, y)); g.lineTo(...iso(.1, .1, y)); g.lineTo(...iso(5.6, .1, y)); g.stroke(); g.strokeStyle = '#8fa0d8'; g.lineWidth = 5; g.stroke(); g.strokeStyle = '#4c5b9c'; g.lineWidth = 2; g.setLineDash([5, 6]); g.stroke(); g.setLineDash([]); }
    poster(4.75, .6, '#1c4bd6', 1);
  } else { poster(3.32, .62, '#00a8b8', 1); }
  let trophies = 0; // кубки турниров стоят на холодильнике
  if (club.cups) { const k = Math.min(3, club.cups); trophies = k; }
  // дверь
  wallN(5.72, 0, 1.12, 2.05, () => { fill(INK, 0, 0, 1, 1); const q = g.createLinearGradient(0, 0, 0, 1); q.addColorStop(0, '#ffe9a8'); q.addColorStop(1, '#ff9d4d'); g.fillStyle = q; g.fillRect(.08, .04, .84, .96); for (let i = 0; i < 5; i++) fill(`rgba(90,40,60,${.25 + i * .08})`, .08, .5 + i * .1, .84, .05); });
  if (!club.neon) wallN(5.8, 2.12, .95, .28, () => { fill(INK, 0, 0, 1, 1); fill('#2fae6a', .04, .1, .92, .8); });
  if (club.ac) { box(2.05, 0, 1.78, .95, .24, .36, '#f3f6ff'); front({ side: 'n', at: 0, off: 0 }, 2.1, .245, 1.8, .85, .12, () => { fill('#9fb3d6', 0, .1, 1, .3); fill('#9fb3d6', 0, .6, 1, .3); }); }
  // холодильник у левой стены
  box(.1, 5.95, 0, .72, .78, 1.55, ['#e8425a', '#2f7bff', '#d9a72e', '#ff3da5', '#00c2d1'][n]);
  face(iso(.82, 6.68, 1.45), iso(.82, 6.02, 1.45), iso(.82, 6.68, .12), () => { fill('#bff4ff', 0, 0, 1, 1); for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) fill(['#ff5d7a', '#ffcf4a', '#3ddc84', '#7a5cff'][(r + i) % 4], .08 + i * .23, .06 + r * .25, .16, .16); fill('rgba(255,255,255,.35)', .1, 0, .12, 1); });
  for (let i = 0; i < trophies; i++) { const [x, y] = iso(.46, 6.08 + i * .27, 1.55); cupIcon(x, y - 9, .66); }
}

function drawRoomLive(club, time) {
  const n = club.cur, T = theme, { w, d } = Club.HALL;
  if (n === 0) wallN(.75, 1.55, 1.1, .55, () => { // окно подвала: видно ноги прохожих
    fill(INK, 0, 0, 1, 1); fill('#ffb45e', .04, .08, .92, .84); fill('#ff8a4a', .04, .6, .92, .32);
    const p = (time * .12) % 1.8 - .3, s = Math.sin(time * 6) * .06;
    fill('#3a2352', p + s, .08, .07, .7); fill('#3a2352', p + .1 - s, .08, .07, .7); fill('#1c1130', p + s, .72, .12, .1); fill('#1c1130', p + .1 - s, .72, .12, .1);
    for (const x of [.33, .65]) fill(INK, x, 0, .025, 1);
  });
  else if (n === 1) wallW(1.4, 1.15, 3.6, 1.05, () => { // улица днём
    fill(INK, 0, 0, 1, 1); fill('#8fe3ff', .015, .05, .97, .9); dot(.85, .25, .05, '#fff3b0');
    for (let i = 0; i < 9; i++) { const h = .25 + (i * 37 % 10) / 28; fill(i % 2 ? '#5b8fc4' : '#4a7bb0', .02 + i * .108, .85 - h, .1, h); fill('#ffe9a8', .045 + i * .108, .9 - h, .02, .06); fill('#ffe9a8', .08 + i * .108, 1 - h, .02, .06); }
    fill('#4d5370', .015, .8, .97, .15); const x = (time * .16) % 1.3 - .15; fill('#ff5d5d', x, .74, .1, .1); fill('#ff5d5d', x + .02, .68, .055, .08);
    for (const k of [.33, .66]) fill(INK, k, 0, .012, 1);
  });
  else if (n === 2) wallW(1.7, 1.2, 2.6, .95, () => { // аквариум
    fill('#d9a72e', 0, 0, 1, 1); fill('#1687c9', .025, .07, .95, .86); fill('#e8cf8a', .025, .83, .95, .1);
    for (let i = 0; i < 4; i++) { g.strokeStyle = '#35b566'; g.lineWidth = .025; g.beginPath(); g.moveTo(.15 + i * .24, .85); g.quadraticCurveTo(.15 + i * .24 + Math.sin(time * 1.5 + i) * .05, .65, .15 + i * .24, .5); g.stroke(); }
    for (let i = 0; i < 5; i++) { const x = .5 + Math.sin(time * (.3 + i * .07) + i * 2) * .4, y = .25 + i * .1, k = Math.cos(time * (.3 + i * .07) + i * 2) > 0 ? 1 : -1; g.fillStyle = ['#ff8a3a', '#ffe066', '#ff5d9a', '#9dff7a', '#ffffff'][i]; g.beginPath(); g.ellipse(x, y, .035, .05, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - k * .025, y); g.lineTo(x - k * .06, y - .05); g.lineTo(x - k * .06, y + .05); g.fill(); }
  });
  else if (n === 3) wallW(1, 1.05, 4.2, 1.2, () => { // экран с матчем
    fill(INK, 0, 0, 1, 1); fill('#0f2f5c', .012, .045, .976, .91); fill('#14407c', .012, .045, .488, .91);
    for (let i = 0; i < 6; i++) dot(.5 + Math.sin(time * .9 + i * 1.3) * .42, .55 + Math.cos(time * 1.3 + i * 2.1) * .28, .022, i % 2 ? '#ff5d7a' : '#3ff2ff');
    fill('#ffe066', .485, .06, .03, .86); fill('#3ff2ff', .05, .1, .36 * (.6 + .4 * Math.sin(time * .5)), .06); fill('#ff5d7a', .59, .1, .36 * (.6 + .4 * Math.cos(time * .43)), .06);
  });
  else wallW(1, 1.05, 4.2, 1.2, () => { // ночной город и прожекторы
    fill('#5f6fa8', 0, 0, 1, 1); const q = g.createLinearGradient(0, 0, 0, 1); q.addColorStop(0, '#150a3d'); q.addColorStop(1, '#7a2f9e'); g.fillStyle = q; g.fillRect(.012, .045, .976, .91);
    for (let i = 0; i < 3; i++) { const a = Math.sin(time * .6 + i * 2) * .18; g.fillStyle = 'rgba(120,240,255,.22)'; g.beginPath(); g.moveTo(.2 + i * .3, .95); g.lineTo(.14 + i * .3 + a, .04); g.lineTo(.26 + i * .3 + a, .04); g.fill(); }
    for (let i = 0; i < 14; i++) { const h = .2 + (i * 53 % 11) / 22; fill('#1a1040', .012 + i * .07, .95 - h, .062, h); for (let k = 0; k < 3; k++) if ((i + k + Math.floor(time * .4)) % 3) fill('#ffe066', .025 + i * .07 + (k % 2) * .02, 1 - h + k * .09, .011, .035); }
    for (const k of [.25, .5, .75]) fill('#5f6fa8', k, 0, .008, 1);
  });
  if (n === 4) { const [x, y] = iso(3.5, 3.5); glow(x, y, 120, '#00a8c8', .22 + .06 * Math.sin(time * 2)); }
  if (!club.neon) return;
  const a = .8 + .2 * Math.sin(time * 3), z = Club.HALL.aisle || n === 2 || n === 4 ? .98 : 1.1;
  for (const [c, lw, al] of [[T.neon[0], 9, .3], [T.neon[1], 3, 1]]) { g.globalAlpha = al * a; g.strokeStyle = c; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); g.moveTo(...iso(.04, d - .1, z)); g.lineTo(...iso(.04, .04, z)); g.lineTo(...iso(w - 1.4, .04, z)); g.stroke(); }
  g.globalAlpha = 1;
  wallN(5.72, 2.1, 1.1, .36, () => fill('#1a1030', 0, 0, 1, 1)); const [x, y] = iso(6.27, 0, 2.28); glow(x, y, 60, T.neon[0], .6);
  g.save(); g.transform(1, TY / TX, 0, 1, x, y); label(t('club'), 0, 0, 13, '#ffffff', T.neon[0], 3); g.restore();
}
function cupIcon(x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#ffd35c'; g.strokeStyle = INK; g.lineWidth = 2.6; g.lineJoin = 'round';
  for (const k of [-1, 1]) { g.beginPath(); g.arc(k * 10, -6, 5.5, 0, 7); g.stroke(); }
  g.beginPath(); g.moveTo(-10, -15); g.lineTo(10, -15); g.quadraticCurveTo(9, 3, 2.5, 5); g.lineTo(2.5, 10); g.lineTo(8, 14); g.lineTo(-8, 14); g.lineTo(-2.5, 10); g.lineTo(-2.5, 5); g.quadraticCurveTo(-9, 3, -10, -15); g.fill(); g.stroke(); g.restore();
}
function drawBench() { const c = theme === THEMES[2] ? ['#c22a5e', '#d9376f'] : theme === THEMES[4] ? ['#ffffff', '#dfe8ff'] : theme === THEMES[3] ? ['#2f7bff', '#4b8dff'] : ['#ff5d7a', '#ff7a92']; for (let i = 0; i < 3; i++) box(5.95, 3.78 + i * .9, 0, .72, .9, .34, c[i % 2]); }
function drawBar(time) {
  box(1.62, 5.65, 0, .5, 1.25, .62, '#a8623a'); box(1.56, 5.6, .62, .62, 1.35, .07, '#ffd9a0');
  for (const [y, c] of [[5.8, '#ff5d7a'], [6.15, '#ffcf4a'], [6.5, '#3ddc84']]) { const [px, py] = iso(1.86, y, .69); round(px - 4, py - 13, 8, 13, 2, c, INK, 1.8); g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(px + 1, py - 13); g.lineTo(px + 4, py - 19); g.stroke(); }
  void time;
}
// Студия стримера: он сидит лицом к игроку за своим столом. 1 — ПК, 2 — микрофон, 3 — камера и свет.
function drawStudio(s, level, live, time) {
  const [px, py] = iso(s.x, s.y), hue = i => `hsl(${(time * 80 + i * 60) % 360},95%,62%)`;
  round(px - 17, py - 50, 34, 44, 11, '#7a4be0', INK, 3); round(px - 12, py - 45, 24, 8, 4, '#ffcf4a');
  if (level >= 3) for (const k of [-1, 1]) { g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(px + k * 31, py + 12); g.lineTo(px + k * 31, py - 62); g.stroke(); round(px + k * 31 - 10, py - 82, 20, 22, 5, live ? '#fffbe0' : '#b9b3d6', INK, 2.5); if (live) glow(px + k * 31, py - 70, 52, '#ffe9a0', .6); }
  if (live) person(s.x, s.y, 0, STAR, { time, mood: 1, cheer: Math.sin(time * 1.3) > .2 });
  // стол со встроенным корпусом
  const a = { x: s.x + .32, y: s.y + .32 }, w = .82, h = .52; box(a.x, a.y, 0, w, w, h, '#33246b'); box(a.x - .06, a.y - .06, h, w + .12, w + .12, .07, '#ff4fae');
  face(iso(a.x, a.y + w, h), iso(a.x + w, a.y + w, h), iso(a.x, a.y + w, 0), () => { fill('#120c28', .1, .16, .8, .68); for (let i = 0; i < 3; i++) { g.strokeStyle = hue(i); g.lineWidth = .07; g.beginPath(); g.arc(.25 + i * .25, .5, .1, 0, 7); g.stroke(); } });
  face(iso(a.x + w, a.y + w, h), iso(a.x + w, a.y, h), iso(a.x + w, a.y + w, 0), () => { fill(live ? '#ff3d4f' : '#4b4570', .14, .3, .72, .4); if (live && time % 1 < .6) dot(.3, .5, .09, '#fff'); fill('#fff', .46, .42, .3, .16); });
  // два монитора спинкой к игроку
  const [tx, ty] = iso(a.x + w / 2, a.y + w / 2, h + .07);
  for (const k of [-1, 1]) { const x = tx + k * 18; round(x - 2, ty - 6, 4, 9, 1, INK); round(x - 13, ty - 23, 26, 18, 3, '#1d1838', INK, 2.5); dot(x, ty - 14, 3.6, live ? hue(k + 1) : '#5a4fa0'); }
  if (live) glow(px, py - 42, 46, '#6bd0ff', .45);
  if (level >= 2) { g.strokeStyle = INK; g.lineWidth = 3.5; g.lineJoin = 'round'; g.beginPath(); g.moveTo(tx + 34, ty + 2); g.lineTo(tx + 32, ty - 30); g.lineTo(px + 15, py - 38); g.stroke(); round(px + 8, py - 45, 9, 14, 4.5, '#ff4fae', INK, 2.2); }
  if (level >= 3) { round(tx - 7, ty - 36, 14, 10, 3, '#f3f6ff', INK, 2.2); dot(tx, ty - 31, 3, live ? '#ff3d4f' : '#2a2643'); }
}
