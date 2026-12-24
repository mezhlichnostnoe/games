'use strict';
// Всё нарисовано кодом. Начало координат каждой фигуры — точка на полу под ней.
const INK = '#12172b', FONT = '"Trebuchet MS","Segoe UI",sans-serif', PI = Math.PI;
let g; const setCtx = c => { g = c; };
function shade(hex, k) { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)))); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; }
const fill = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
function dot(x, y, r, c, line) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = c; g.fill(); if (line) { g.strokeStyle = INK; g.lineWidth = line; g.stroke(); } }
function oval(x, y, a, b, c, line, rot = 0) { g.beginPath(); g.ellipse(x, y, a, b, rot, 0, 7); if (c) { g.fillStyle = c; g.fill(); } if (line) { g.strokeStyle = INK; g.lineWidth = line; g.stroke(); } }
function round(x, y, w, h, r, c, line, lw = 2.5) { g.beginPath(); g.roundRect(x, y, w, h, r); if (c) { g.fillStyle = c; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = lw; g.stroke(); } }
function path(d, c, line = 3) { const p = new Path2D(d); if (c) { g.fillStyle = c; g.fill(p); } if (line) { g.strokeStyle = INK; g.lineWidth = line; g.lineJoin = g.lineCap = 'round'; g.stroke(p); } }
function limb(pts, c, w) { g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(pts[0], pts[1]); if (pts.length === 6) g.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); else g.lineTo(pts[2], pts[3]); g.strokeStyle = INK; g.lineWidth = w + 5; g.stroke(); g.strokeStyle = c; g.lineWidth = w; g.stroke(); }
function glow(x, y, r, color, a = 1) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, color); q.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); }
function label(s, x, y, size, color, line = INK, width = 4) { g.font = `900 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (width) { g.strokeStyle = line; g.lineWidth = width; g.strokeText(s, x, y); } g.fillStyle = color; g.fillText(s, x, y); }
// Мохнатый контур: зубцы шерсти вокруг овала.
function fur(x, y, a, b, n, len, c, time = 0, line = 3) {
  g.beginPath(); for (let i = 0; i <= n; i++) { const p = i / n * PI * 2 - PI / 2, q = (i + .5) / n * PI * 2 - PI / 2, k = len * (.75 + .35 * Math.sin(i * 2.7 + 1)) + Math.sin(time * 2 + i) * .8; const ex = x + Math.cos(p) * a, ey = y + Math.sin(p) * b; if (!i) g.moveTo(ex, ey); else g.lineTo(ex, ey); if (i < n) g.quadraticCurveTo(x + Math.cos(p + .04) * (a + k * .6), y + Math.sin(p + .04) * (b + k * .6), x + Math.cos(q) * (a + k), y + Math.sin(q) * (b + k)); }
  g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = INK; g.lineWidth = line; g.lineJoin = 'round'; g.stroke();
}

// ——— Еда и вещи: рисуются в центре, размер около 34 ———
const ICON = {
  fish() { path('M-15 0C-8-11 5-11 11 0 5 11-8 11-15 0Z', '#5cc8ff'); path('M10 0 18-8V8Z', '#2f9ae0'); dot(-7, -2, 2.4, INK); path('M0-6C3-3 3 3 0 6', null, 2); },
  battery() { round(-9, -12, 18, 26, 4, '#ffd23f', INK, 3); round(-4, -16, 8, 5, 1.5, '#dfe6f5', INK, 2.5); fill('#2c3350', -7.5, 5, 15, 7); path('M2-8-4 2H0L-2 9 5-2H1Z', '#fff', 0); },
  sock() { path('M-5-15H8V3C8 7 4 9 1 11L-6 15C-13 18-17 9-11 5L-5 1Z', '#ff6fae'); fill('#fff', -4, -13.500, 10.500, 5); path('M-5-2H8M-6 4 5 7', null, 2); },
  cake() { path('M-14 0H14V13H-14Z', '#ffcf8a'); path('M-14 0C-14-9 14-9 14 0-9 4-4 4-14 0Z', '#ff8fc4'); fill('#ff5d9e', -12.500, 6, 25, 3); round(-2, -16, 4, 9, 1.5, '#fff', INK, 2); dot(0, -18, 3, '#ffb020', 2); },
  melon() { path('M-17-6H17C16 9 7 15 0 15S-16 9-17-6Z', '#3fbf73'); path('M-12.5-6H12.5C11.500 5 5 9.500 0 9.500S-11.500 5-12.500-6Z', '#ff5d6e', 2); for (const [a, b] of [[-5, -1], [5, -1], [0, 4]]) oval(a, b, 1.4, 2.2, INK); },
  corn() { path('M0-17C10-14 9 6 0 13-9 6-10-14 0-17Z', '#ffd23f'); path('M-7-6H7M-8 0H8M-6 6H6M-3-15V11M3-15V11', null, 1.5); path('M0 17C-13 14-15 2-12-6-6 0-2 8 0 17Z', '#4fc46a', 2.6); path('M0 17C13 14 15 2 12-6 6 0 2 8 0 17Z', '#3fae5c', 2.6); },
  milk() { path('M-6-17H6V-9L10-3V15H-10V-3L-6-9Z', '#f7fbff'); fill('#3fa7ff', -8.500, 1, 17, 7); round(-7, -19, 14, 5, 2, '#ff5d6e', INK, 2.4); },
  fruit() { fruitShape(0, 3, 1.15); },
  // привычки: короткий знак для карточек и плана
  't.blink'() { path('M-16 0Q0-17 16 0 0 17-16 0Z', '#fff'); dot(0, 0, 7, '#ff9a2e', 2.4); oval(0, 0, 2, 6, INK); },
  't.volt'() { path('M4-17-11 3H-1L-5 17 11-4H1Z', '#ffd23f'); },
  't.copy'() { path('M-16-9Q0-3 16-9 17 8 7 8 2 8 0 3-2 8-7 8-17 8-16-9Z', '#c084ff'); for (const s of [-1, 1]) oval(s * 8, -1, 4, 3, '#fff', 2, s * .3); },
  't.sing'() { path('M0-14Q-15 5 0 13 15 5 0-14Z', '#7fdcff'); g.globalAlpha = .7; oval(-4, 4, 2.500, 4.500, '#fff', 0, .4); g.globalAlpha = 1; },
  't.capy'() { fruitShape(0, 3, 1.15); },
  't.goose'() { UPICON.lamp(); path('M-17-13-7-3M-7-13-17-3', null, 3); },
  't.loaf'() { dot(-5, 4, 9, '#ffc22e', 2.6); dot(5, -3, 9, '#ffc22e', 2.6); label('×3', 1, 1, 15, '#fff', INK, 4.5); },
  coin() { dot(0, 0, 11, '#ffc22e', 3); dot(-1, -1, 7, '#ffe07a'); }, phone() { round(-8, -13, 16, 26, 4, '#39435f', INK, 3); fill('#7df0ff', -5.500, -9, 11, 16); },
  bear() { dot(-8, -8, 5, '#c98a4b', 2.5); dot(8, -8, 5, '#c98a4b', 2.5); dot(0, 0, 12, '#dda05f', 3); oval(0, 4, 5, 4, '#ffe3bd'); dot(-4.500, -2.500, 1.8, INK); dot(4.500, -2.500, 1.8, INK); dot(0, 2.500, 1.8, INK); },
  key() { limb([-2, 0, 13, 0], '#ffd23f', 4); limb([10, 0, 10, 6], '#ffd23f', 3); dot(-7, 0, 7, '#ffd23f', 3); dot(-7, 0, 2.6, INK); },
  camera() { round(-14, -9, 28, 21, 5, '#39435f', INK, 3); fill('#39435f', -6, -13, 11, 6); dot(0, 2, 7, '#7df0ff', 3); path('M-15-14 15 15', null, 8); g.strokeStyle = '#ff4d5e'; g.lineWidth = 4.5; g.stroke(new Path2D('M-15-14 15 15')); },
  curtain() { fill('#e0465e', -13, -10, 11, 22); fill('#e0465e', 2, -10, 11, 22); path('M-15-11H15M-13-10V12H-2C-4 4-4-3-2-10M13-10V12H2C4 4 4-3 2-10', null, 2.8); },
};
const icon = (k, x, y, s = 1) => { g.save(); g.translate(x, y); g.scale(s, s); ICON[k](); g.restore(); };
const iconUrl = k => { const c = document.createElement('canvas'); c.width = c.height = 96; const old = g; g = c.getContext('2d'); g.setTransform(2.3, 0, 0, 2.3, 48, 51); (ICON[k] || UPICON[k])(); g = old; return c.toDataURL(); };
const UPICON = {
  lamp() { path('M-15 5-3-4 4 5-8 14Z', '#ffd23f'); path('M-5-6 3-13 11-2 4 6Z', '#ff8a3a'); path('M8-14 15-18M13-7 20-7M4-17 4-20', null, 3); },
  door() { path('M-7-2V-8A7 7 0 0 1 7-8V-2', null, 7); g.strokeStyle = '#c9d4ea'; g.lineWidth = 3; g.stroke(new Path2D('M-7-2V-8A7 7 0 0 1 7-8V-2')); round(-12, -3, 24, 18, 5, '#ffc22e', INK, 3); dot(0, 4, 3, INK); fill(INK, -1.500, 5, 3, 6); },
  ad() { path('M-14-3 8-13V13L-14 5Z', '#ff6f5e'); round(-18, -4, 7, 10, 3, '#fff', INK, 3); path('M-8 6-5 15H0L-2 8', '#ffd23f'); path('M13-6 18-9M14 0H20M13 6 18 9', null, 3); },
  gift() { round(-14, -5, 28, 20, 3, '#e0465e', INK, 3); round(-17, -11, 34, 9, 3, '#ff6f7f', INK, 3); fill('#ffd23f', -3, -10, 6, 24); path('M0-11C-14-24-17-10 0-11 17-10 14-24 0-11Z', '#ffd23f', 2.6); },
  mystery() { oval(0, 0, 13, 16.500, '#b27cff', 3); path('M-9-4Q0-10 9-4M-11 4Q0-2 11 4', null, 0); label('?', 0, 1, 20, '#ffe26a', INK, 4); },
  room() { path('M-17-3 0-16 17-3Z', '#e0465e'); fill('#ffe9b8', -13, -3, 26, 17); path('M-13-3V14H13V-3', null, 3); round(-5, 2, 10, 12, 2, '#7a55e0', INK, 2.600); path('M0-16V-20L8-18 0-15', '#ffd23f', 2.2); },
  bot() { g.save(); robot(-3, 17, .4, .2); g.restore(); },
  lab() { path('M-5-16V-5L-14 11C-15 15-13 16-11 16H11C13 16 15 15 14 11L5-5V-16Z', '#dff6ff'); path('M-9.500 4H9.500L13 11Q14 14.500 11 14.500H-11Q-14 14.500-13 11Z', '#ff62b0', 0); path('M-8-16H8', null, 4); dot(-3, 9, 2.500, '#fff'); dot(4, 6, 1.800, '#fff'); path('M-5-16V-5L-14 11C-15 15-13 16-11 16H11C13 16 15 15 14 11L5-5V-16', null, 3); },
  plan() { for (const [a, b, c] of [[-15, -15, '#7a55e0'], [1, -15, '#ff62b0'], [-15, 1, '#ffd23f'], [1, 1, '#a6e83a']]) round(a, b, 14, 14, 3.500, c, INK, 2.8); },
  egg() { oval(0, 0, 13, 16.5, '#b8f27c', 3); oval(-4, -5, 3.5, 4.5, '#7bc94a'); oval(6, 3, 3, 4, '#7bc94a'); oval(-3, 9, 2.6, 2.6, '#7bc94a'); },
};

// ——— Гости ———
const SKIN = ['#ffd9b5', '#f0b98a', '#c98a5e', '#8f5c3e'], WEAR = ['#ff6f5e', '#3fa7ff', '#ffc22e', '#35c98a', '#ff8fc4', '#a78bfa'], HAIR = ['#3a2418', '#1e1b28', '#b8632d', '#f0c14d', '#6a4430'];
function guest(x, y, s, seed, o) {
  const wear = WEAR[seed % 6], skin = SKIN[(seed >> 3) % 4], hair = HAIR[(seed >> 5) % 5], hat = (seed >> 8) % 5, T = o.time * 10 + seed % 7, st = o.walk ? Math.sin(T) : 0, kid = seed % 5 === 0 ? .82 : 1;
  g.save(); g.translate(x, y); g.scale(s * kid, s * kid); g.fillStyle = 'rgba(8,8,30,.3)'; g.beginPath(); g.ellipse(0, 0, 15, 5, 0, 0, 7); g.fill();
  if (o.tail) tail(9, -14, o.time, .72);
  limb([-5, -12, -5 + st * 5, -2], '#39415f', 6); limb([5, -12, 5 - st * 5, -2], '#39415f', 6); g.translate(0, -Math.abs(st) * 3 - (o.joy ? Math.abs(Math.sin(o.time * 12)) * 8 : 0));
  const arm = d => limb([d * 13, -31, d * (o.joy ? 21 : 18) + (o.photo ? -d * 8 : 0), o.joy ? -48 : o.photo ? -38 : -20 + st * d * 3], wear, 5);
  if (!o.photo || o.back) { arm(-1); arm(1); }
  path('M-15-14C-16-46-13-64 0-64S16-46 15-14C10-9-10-9-15-14Z', wear); g.save(); g.clip(new Path2D('M-15-14C-16-46-13-64 0-64S16-46 15-14C10-9-10-9-15-14Z')); if (!o.back) oval(0, -47, 12.500, 11, skin); fill(shade(wear, -.2), -16, -17, 32, 8); if (seed % 3 === 0) fill('#fff', -16, -28, 32, 4); g.restore();
  if (o.back) { if (seed % 2) round(-9, -38, 18, 18, 6, WEAR[(seed + 2) % 6], INK, 2.5); }
  else {
    const blink = !o.odd && (o.time * .7 + seed % 5) % 3 < .1; for (const d of [-1, 1]) if (blink) path(`M${d * 5 - 2.5}-48H${d * 5 + 2.5}`, null, 2); else { oval(d * 5, -48, 2.2, 3, o.odd ? '#8a35e0' : INK); }
    if (o.sad) path('M-4-40Q0-44 4-40', null, 2); else if (o.joy) path('M-5-43Q0-42 5-43 4-36 0-36-4-36-5-43Z', '#8c2448', 2); else path('M-4-42Q0-38.500 4-42', null, 2);
  }
  if (hat === 0) { path('M-14-53C-14-72 14-72 14-53Z', hair); } else if (hat === 1) { path('M-14-54C-14-74 14-74 14-54Z', WEAR[(seed + 3) % 6]); if (!o.back) oval(0, -54, 17, 3.500, WEAR[(seed + 3) % 6], 2.5); dot(0, -70, 3.5, '#fff', 2); } else if (hat === 2) { path('M-14-50C-20-74 20-74 14-50 8-58-8-58-14-50Z', hair); dot(-13, -64, 5.5, hair, 2.5); dot(13, -64, 5.5, hair, 2.5); } else if (hat === 3) { oval(0, -56, 21, 5, '#f2dba4', 2.6); path('M-11-57C-11-73 11-73 11-57Z', '#f2dba4'); fill('#e0465e', -10, -60, 20, 3); } else { path('M-13-54-15-68-7-62-3-73 3-63 10-71 13-54Z', hair); }
  if (o.photo && !o.back) { arm(-1); arm(1); } if (o.photo) { const py = o.back ? -46 : -40; g.save(); g.translate(o.back ? 14 : 0, py); round(-9, -7, 18, 13, 3, '#2b3350', INK, 2.5); dot(0, 0, 4, '#7df0ff', 2); fill('#fff', 3, -10, 5, 3); g.restore(); }
  g.restore();
}
function prop(k, x, y, s, o = {}) {
  g.save(); g.translate(x, y); g.scale(s, s); if (o.lit) g.translate(Math.sin(o.time * 30) * 1.5, 0); g.fillStyle = 'rgba(8,8,30,.3)'; g.beginPath(); g.ellipse(0, 0, 18, 5, 0, 0, 7); g.fill();
  if (k === 'plant') { for (const [a, b] of [[-20, -52], [20, -50], [-9, -64], [10, -62], [0, -56]]) path(`M0-20Q${a * .2}${b * .8} ${a}${b} ${a * 1.2}${b * .55} 0-20Z`, '#3fbf73', 2.6); path('M-14-22H14L10 0H-10Z', '#e07b4a'); round(-16, -26, 32, 8, 3, '#f09a66', INK, 2.6); }
  else { path('M-14-36H14L11 0H-11Z', '#6f86b8'); path('M-6-30-5-5M6-30 5-5', null, 2.4); path('M-17-37C-17-50 17-50 17-37Z', '#8fa6d6'); round(-7, -43, 14, 5, 2, '#2b3350'); }
  if (o.fake) { const blink = o.time % .9 < .16; for (const d of [-1, 1]) if (blink) path(`M${d * 6 - 4}-14H${d * 6 + 4}`, null, 2.4); else { dot(d * 6, -14, 5, '#fff', 2.4); dot(d * 6, -14, 2.2, '#8a35e0'); } tail(12, -4, o.time, .55); }
  g.restore();
}

// ——— Вольеры ———
const ROOM = { blink: ['#3b3f7d', '#2c2f63', '#58508f'], volt: ['#7d4a3b', '#5f342c', '#8f6a50'], copy: ['#2f7480', '#22565f', '#4c8f8f'], sing: ['#8a3658', '#6b2745', '#a85a6a'], capy: ['#3f8f86', '#2c6d68', '#7fb8a0'], goose: ['#5a7d3c', '#43602b', '#8aa35a'], loaf: ['#a8643a', '#864a28', '#c99561'], none: ['#39455e', '#2b354b', '#4a5670'] };
const at = (px, py, s, f) => { g.save(); g.translate(px, py); g.scale(s, s); f(); g.restore(); };
const DECOR = {
  blink: {
    wall(x, y, w, h) { for (let i = 0; i < w / 26; i++) for (let j = 0; j < 7; j++) dot(x + 13 + i * 26, y + 16 + j * 24 + (i % 2) * 12, 2.4, 'rgba(255,255,255,.12)'); },
    left(x, y, w, h, fy) { at(x + w * .15, fy + 4, 1, () => { round(-24, -34, 44, 34, 3, '#c79257', INK, 3); path('M-24-20H20M-4-34V-20', null, 2.4); }); },
    right(x, y, w, h, fy) { at(x + w * .87, fy + 34, .8, () => { path('M-16 0H12M-8-6V6M-2-7V7M4-5V5M12 0 20-6V6Z', null, 5); g.strokeStyle = '#f3f6ff'; g.lineWidth = 2; g.stroke(new Path2D('M-16 0H12M-8-6V6M-2-7V7M4-5V5M12 0 20-6V6Z')); dot(-18, 0, 5, '#f3f6ff', 2.4); dot(-19, -1, 1.5, INK); }); at(x + w * .85, y + h * .36, 1, () => { round(-14, -18, 28, 32, 3, '#ffe9b8', INK, 3); path('M-7-2Q0-10 7-2 0 6-7-2Z', '#fff', 2.2); dot(0, -2, 2, INK); }); },
  },
  volt: {
    wall(x, y, w, h) { for (let i = 0; i * 22 < h; i++) for (let j = -1; j * 44 < w; j++) { g.strokeStyle = 'rgba(0,0,0,.16)'; g.lineWidth = 2; g.strokeRect(x + j * 44 + (i % 2) * 22, y + i * 22, 44, 22); } },
    left(x, y, w, h) { at(x + w * .14, y + h * .4, 1, () => { round(-14, -14, 28, 28, 6, '#f3f6ff', INK, 3); dot(-5, 0, 2.6, INK); dot(5, 0, 2.6, INK); path('M10 10Q26 26 12 40T22 66', null, 4); path('M22 66 18 74M22 66 28 73', null, 2.4); }); },
    right(x, y, w, h, fy) { at(x + w * .87, fy + 30, .75, () => { g.rotate(1.2); round(-9, -12, 18, 26, 4, '#9aa4bd', INK, 3); round(-4, -16, 8, 5, 1.5, '#dfe6f5', INK, 2.5); path('M-9-2-3 3 2-3 9 2', null, 2.6); }); at(x + w * .88, y + h * .38, .9, () => { path('M0-18 17 12H-17Z', '#ffd23f'); path('M2-9-4 2H0L-2 9 5-1H1Z', INK, 0); }); },
  },
  copy: {
    wall(x, y, w, h, fy) { for (let i = 0; i * 30 < w; i += 2) fill('rgba(255,255,255,.06)', x + i * 30, y, 30, fy - y - 7); },
    left(x, y, w, h, fy) { at(x + w * .15, fy, 1, () => { round(-15, -62, 30, 56, 14, '#bdf0f5', INK, 3.5); path('M-12-6-16 4M12-6 16 4', null, 4); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(new Path2D('M-6-50-9-34M2-50-5-26')); }); },
    right(x, y, w, h, fy) { g.strokeStyle = INK; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x + w * .68, y + h * .34); g.quadraticCurveTo(x + w * .84, y + h * .42, x + w, y + h * .32); g.stroke(); at(x + w * .8, y + h * .43, .7, () => ICON.sock()); at(x + w * .92, y + h * .42, .7, () => ICON.sock()); at(x + w * .86, fy + 34, .7, () => { g.rotate(.9); ICON.sock(); }); },
  },
  sing: {
    wall(x, y, w, h, fy) { for (const s of [0, 1]) for (let i = 0; i < 3; i++) { const px = s ? x + w - i * w * .07 : x + i * w * .07; path(`M${px} ${y}Q${px + (s ? -1 : 1) * w * .13} ${y + h * .35} ${px + (s ? -1 : 1) * 4} ${fy}L${px} ${fy}Z`, i % 2 ? '#c23a5a' : '#a92f50', 2.4); } },
    left(x, y, w, h, fy) { at(x + w * .15, fy + 14, 1, () => { limb([0, 0, 0, -38], '#aab6d0', 3); oval(0, -44, 6, 8, '#3c4762', 3); path('M-10 1H10', null, 5); }); },
    right(x, y, w, h, fy) { at(x + w * .86, fy + 32, .85, () => { path('M-9 0H9L6 10H-6Z', '#ffcf8a', 2.6); path('M-10 0Q-10-8 0-9T10 0Z', '#ff8fc4', 2.6); for (const [a, b] of [[16, 9], [21, 5], [14, 4]]) dot(a, b, 2, '#ffcf8a', 1.5); }); at(x + w * .86, y + h * .4, .95, () => { path('M-5 12V-10L10-14V8', null, 3.4); oval(-9, 12, 6, 4.500, '#ffd23f', 2.6); oval(6, 8, 6, 4.500, '#ffd23f', 2.6); }); },
  },
  capy: {
    wall(x, y, w, h, fy) { g.strokeStyle = 'rgba(255,255,255,.1)'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i * 28 < w; i++) { g.moveTo(x + i * 28, y); g.lineTo(x + i * 28, fy - 7); } for (let j = 0; j * 28 < fy - y; j++) { g.moveTo(x, y + j * 28); g.lineTo(x + w, y + j * 28); } g.stroke(); },
    left(x, y, w, h, fy) { at(x + w * .16, fy + 10, 1, () => { path('M-24-26H24L19 4H-19Z', '#c79257'); path('M-9-26-7 4M8-26 6 4M-22-12H22', null, 2.2); oval(0, -27, 24, 6, '#8fe3ff', 3); for (const q of [-10, 6]) path(`M${q}-38Q${q - 7}-46 ${q}-52T${q}-64`, null, 0), g.save(), g.strokeStyle = 'rgba(255,255,255,.5)', g.lineWidth = 4, g.lineCap = 'round', g.stroke(new Path2D(`M${q}-38Q${q - 7}-46 ${q}-52T${q}-64`)), g.restore(); }); },
    right(x, y, w, h, fy) { at(x + w * .86, fy + 32, .8, () => { path('M-17-4C-14 14 14 14 17-4L11-5Q0 7-11-5Z', '#3fbf73', 2.8); path('M-11-5Q0 7 11-5L7-6Q0 2-7-6Z', '#ff8f9a', 0); for (const [a, b] of [[-22, 8], [23, 6], [20, 11]]) oval(a, b, 1.8, 2.6, INK); }); at(x + w * .87, y + h * .36, 1, () => { for (const [a, b] of [[-8, 20], [6, 24]]) { limb([a, b, a, -22], '#8fd05a', 6); path(`M${a - 4}-6H${a + 4}M${a - 4} 8H${a + 4}`, null, 2.2); } path('M6-18Q20-26 22-12 12-8 6-18Z', '#6fc04a', 2.4); }); },
  },
  goose: {
    wall(x, y, w, h, fy) { for (let i = 0; i * 34 < w; i++) { fill(i % 2 ? 'rgba(0,0,0,.1)' : 'rgba(255,255,255,.05)', x + i * 34, y, 34, fy - y - 7); } },
    left(x, y, w, h, fy) { at(x + w * .16, fy + 10, .95, () => { path('M-22 2Q-28-22-10-26L-13-34H7L4-26Q22-22 18 2Z', '#d9c49a'); path('M-11-26H5', null, 3.4); ICON.key.call(null); g.translate(18, -4); ICON.phone(); }); },
    right(x, y, w, h, fy) { at(x + w * .86, fy + 31, .95, () => { g.rotate(1.3); path('M0-17C10-14 9 6 0 13-9 6-10-14 0-17Z', '#ffd23f', 2.8); path('M-7-6H7M-8 0H8M-6 6H6M-3-15V11M3-15V11', null, 1.6); path('M0 17C-13 14-15 2-12-6-6 0-2 8 0 17Z', '#4fc46a', 2.6); }); at(x + w * .86, y + h * .38, 1, () => { g.rotate(-.05); round(-16, -21, 32, 40, 2, '#ffe9b8', INK, 3); fill('#e0465e', -12, -17, 24, 6); path('M-7 13Q-8 3-3 1V-3A5 5 0 0 1 7-3L12-1 7 1Q9 12 9 13Z', '#fff', 2.2); dot(3, -4, 1.4, INK); }); },
  },
  loaf: {
    wall(x, y, w, h, fy) { for (let i = 0; i * 24 < w; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2) fill('rgba(255,255,255,.07)', x + i * 24, y + j * 24, 24, Math.min(24, Math.max(0, fy - 7 - y - j * 24))); },
    left(x, y, w, h, fy) { at(x + w * .16, fy + 4, 1, () => { round(-24, -54, 48, 56, 6, '#8f9cc4', INK, 3); round(-17, -36, 34, 26, 4, '#2b1a14', INK, 2.6); path('M-10-13Q-12-24-4-28-2-20 3-26 10-20 9-13Z', '#ff9a2e', 0); for (const q of [-12, 0, 12]) dot(q, -45, 3.500, '#ff5d6e', 2); }); },
    right(x, y, w, h, fy) { at(x + w * .87, fy + 28, .85, () => { g.rotate(1.45); path('M-6-15H6V-8L9-3V13H-9V-3L-6-8Z', '#f7fbff', 2.6); fill('#3fa7ff', -7.500, 1, 15, 6); }); g.globalAlpha = .75; oval(x + w * .74, fy + 38, 13, 4, '#fff'); g.globalAlpha = 1; at(x + w * .86, y + h * .42, 1, () => { path('M-24 0H24', null, 6); for (const [a, c] of [[-13, '#e8a548'], [10, '#d9923a']]) { path(`M${a - 10}-3Q${a - 11}-16 ${a}-16T${a + 10}-3Z`, c, 2.6); path(`M${a - 4}-13 ${a - 1}-7M${a + 3}-13 ${a + 6}-7`, null, 2); } }); },
  },
};
function room(k, x, y, w, h) {
  const [a, b] = k.split('.'), [wall, low, floor] = ROOM[a], fy = y + h * .74, m = x + w / 2; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fill(wall, x, y, w, h); fill(floor, x, fy, w, h); fill(low, x, fy - 7, w, 7);
  if (a === 'none') at(m, fy + 8, 1, () => { round(-26, -36, 52, 38, 4, '#c79257', INK, 3); path('M-26-24H26M-26-6H26', null, 2.4); label('+', 0, -14, 32, '#fff'); });
  else { const A = DECOR[a], B = DECOR[b || a]; A.wall(x, y, w, h, fy); A.left(x, y, w, h, fy); B.right(x, y, w, h, fy); }
  const lampY = y + 4; g.fillStyle = 'rgba(255,240,190,.13)'; g.beginPath(); g.moveTo(m - 16, lampY); g.lineTo(m + 16, lampY); g.lineTo(m + w * .36, y + h); g.lineTo(m - w * .36, y + h); g.fill();
  g.restore();
}
// Стекло, рама, лампа тревоги и табличка поверх монстра.
const STAR = 'M0-10 3-3 10-3 4 2 6 9 0 5-6 9-4 2-10-3-3-3Z';
// Убранство вольера и награды монстра зависят от уровня дружбы.
function decor(x, y, w, h, lv, time) {
  if (lv >= 3) { oval(x + w / 2, y + h * .86, Math.min(w * .36, 100), h * .1, '#ffcf4a', 3); oval(x + w / 2, y + h * .86, Math.min(w * .29, 82), h * .07, '#e0465e', 2.5); }
  if (lv >= 4) for (const s of [-1, 1]) { g.save(); g.translate(x + w / 2 + s * w * .27, y + h * .3); g.scale(1.1, 1.1); path(STAR, '#ffd23f', 2.5); g.restore(); }
  if (lv >= 2) { const n = Math.max(6, Math.round(w / 32)); g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x + 6, y + 12); for (let i = 0; i < n; i++) g.quadraticCurveTo(x + (i + .5) * w / n, y + 30, x + (i + 1) * w / n, y + 12); g.stroke(); const c = ['#ff6f5e', '#ffd23f', '#5dffa0', '#6fc6ff']; for (let i = 0; i < n; i++) { const on = Math.floor(time * 2 + i) % 3; dot(x + (i + .5) * w / n, y + 25, 5, on ? c[i % 4] : shade(c[i % 4], -.35), 2); if (on) glow(x + (i + .5) * w / n, y + 25, 15, c[i % 4], .45); } }
}
function regalia(k, lv, time) {
  if (lv >= 3) { path('M-28-34-22-20-16-34', '#3fa7ff', 2.5); g.save(); g.translate(-22, -15); g.scale(.85, .85); dot(0, 0, 11, '#ffc22e', 3); g.scale(.6, .6); path(STAR, '#fff', 0); g.restore(); }
  if (lv >= 5) { const x = k === 'sing' ? -12 : k === 'copy' ? 6 : 0, y = crownAt(k); g.save(); g.translate(x, y + Math.sin(time * 3)); path('M-18 0-21-20-9-9 0-25 9-9 21-20 18 0Z', '#ffd23f', 3); dot(0, -6, 3, '#ff4d5e', 1.5); g.restore(); for (let i = 0; i < 4; i++) { const q = (time * .5 + i / 4) % 1; g.globalAlpha = 1 - q; dot(Math.cos(i * 2.4) * 48, -20 - q * 90, 3, '#fff2a8'); } g.globalAlpha = 1; }
}
function frame(x, y, w, h, name, lv = 1, part = 0) {
  g.fillStyle = 'rgba(200,240,255,.09)'; g.beginPath(); g.moveTo(x + w * .1, y); g.lineTo(x + w * .3, y); g.lineTo(x + w * .08, y + h); g.lineTo(x, y + h); g.lineTo(x, y + h * .5); g.fill(); g.beginPath(); g.moveTo(x + w * .36, y); g.lineTo(x + w * .42, y); g.lineTo(x + w * .2, y + h); g.lineTo(x + w * .14, y + h); g.fill();
  g.strokeStyle = INK; g.lineWidth = 13; g.strokeRect(x + 4, y + 4, w - 8, h - 8); g.strokeStyle = lv >= 4 ? '#ffc22e' : '#8796b8'; g.lineWidth = 7; g.strokeRect(x + 4, y + 4, w - 8, h - 8); for (const [a, b] of [[4, 4], [w - 4, 4], [4, h - 4], [w - 4, h - 4]]) dot(x + a, y + b, 3, '#cfd9ef', 1.5);
  if (name) { g.font = `900 14px ${FONT}`; const full = g.measureText(name).width, fs = 14 * Math.min(1, (w - 58) / full), tw = full * fs / 14 + 46, px = x + w / 2 - tw / 2, py = y + h - 25; round(px, py, tw, 23, 8, '#fff', INK, 3); g.save(); g.beginPath(); g.roundRect(px + 1.5, py + 1.5, tw - 3, 20, 7); g.clip(); fill('#ffd23f', px, py, tw * part, 23); g.restore(); path(`M${px + 14} ${py + 19}l-9-9c-3-7 6-10 9-4 3-6 12-3 9 4Z`, '#ff4d6e', 2.2); label(lv, px + 14, py + 11, 11, '#fff', INK, 2.5); label(name, x + w / 2 + 10, py + 12, fs, INK, INK, 0); }
}
function bubble(x, y, part, k, time, hot) { const s = 1 + (hot ? Math.sin(time * 10) * .08 : Math.sin(time * 4) * .03); g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 3.5; g.beginPath(); g.arc(0, 0, 22, PI * .62, PI * 2.38); g.lineTo(0, 32); g.closePath(); g.stroke(); g.fill(); if (part >= 0) { g.strokeStyle = part > .4 ? '#2fc46b' : '#ff4d5e'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 18.5, -PI / 2, -PI / 2 + PI * 2 * part); g.stroke(); } if (k.startsWith('m:')) { g.beginPath(); g.arc(0, 0, 17, 0, 7); g.clip(); monster(k.slice(2), 0, 16, .27, { time: 1, noShadow: true }); } else if (k === '?') label('?', 0, 1, 26, '#7a55e0', INK, 0); else icon(k, 0, 1, .74); g.restore(); }
function drawHand(x, y, time) { const k = (Math.sin(time * 6) + 1) / 2; g.save(); g.translate(x + 8 + k * 7, y + 6 + k * 9); g.rotate(-.35); g.scale(1.25, 1.25); path('M-4 2Q-4-4 0-4 4-4 4 2V14L15 17Q20 19 18 25L15 36H-2L-11 22Q-12 17-7 18L-4 21Z', '#fff', 3); g.restore(); }
