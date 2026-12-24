'use strict';
// Рисование в изометрии. Мировые координаты: x — вправо-вниз, y — влево-вниз, z — вверх, в клетках.
let TY = 20; // на высоком экране смотрим круче сверху
const TX = 32, TZ = 40, INK = '#17102b';
const iso = (x, y, z = 0) => [(x - y) * TX, (x + y) * TY - z * TZ];
let g; // текущий контекст
const setCtx = ctx => { g = ctx; };

function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))));
  return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`;
}
function poly(points, fill, stroke, width = 1.5) {
  g.beginPath(); points.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = width; g.lineJoin = 'round'; g.stroke(); }
}
function box(x, y, z, w, d, h, color, line = INK) {
  const p = iso;
  poly([p(x, y + d, z + h), p(x + w, y + d, z + h), p(x + w, y + d, z), p(x, y + d, z)], shade(color, -.18), line);
  poly([p(x + w, y, z + h), p(x + w, y + d, z + h), p(x + w, y + d, z), p(x + w, y, z)], shade(color, -.38), line);
  poly([p(x, y, z + h), p(x + w, y, z + h), p(x + w, y + d, z + h), p(x, y + d, z + h)], shade(color, .08), line);
}
// Плоскость на грани: рисуем внутри единичного квадрата (0,0)–(1,1).
function face(o, u, v, draw) {
  g.save(); g.transform(u[0] - o[0], u[1] - o[1], v[0] - o[0], v[1] - o[1], o[0], o[1]);
  g.beginPath(); g.rect(0, 0, 1, 1); g.clip(); draw(); g.restore();
}
const wallN = (x, z, w, h, draw) => face(iso(x, 0, z + h), iso(x + w, 0, z + h), iso(x, 0, z), draw);
const wallW = (y, z, w, h, draw) => face(iso(0, y + w, z + h), iso(0, y, z + h), iso(0, y + w, z), draw);
const fill = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
function dot(x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
function glow(x, y, r, color, a = 1) {
  const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, color); q.addColorStop(1, 'rgba(0,0,0,0)');
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore();
}
function label(str, x, y, size, color, line = INK, width = 4) {
  g.font = `900 ${size}px "Trebuchet MS","Segoe UI",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  if (width) { g.strokeStyle = line; g.lineWidth = width; g.strokeText(str, x, y); }
  g.fillStyle = color; g.fillText(str, x, y);
}
function round(x, y, w, h, r, c, line, lw = 2) { g.beginPath(); g.roundRect(x, y, w, h, r); if (c) { g.fillStyle = c; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = lw; g.stroke(); } }
function coin(x, y, r) {
  dot(x, y, r, INK); dot(x, y, r * .86, '#ffb020'); dot(x - r * .06, y - r * .08, r * .66, '#ffd95a');
  g.fillStyle = '#c77a08'; g.beginPath(); g.moveTo(x + r * .12, y - r * .48); g.lineTo(x - r * .3, y + r * .08); g.lineTo(x - r * .02, y + r * .08); g.lineTo(x - r * .12, y + r * .48); g.lineTo(x + r * .3, y - r * .1); g.lineTo(x + r * .02, y - r * .1); g.fill();
}

// ——— Персонажи ———
const SKIN = ['#ffd7b0', '#f3bd8f', '#d99a6a', '#9c6442'], HAIR = ['#3b2417', '#1d1a26', '#a8582a', '#e8b84a', '#7a3b8f', '#d8492f'], HOOD = ['#3d8bff', '#3ddc84', '#ffb020', '#ff6b4a', '#27c4c9', '#b06bff'];
function guestLook(q) {
  const s = q.seed, base = { skin: SKIN[s % 4], hair: HAIR[(s >> 3) % 6], top: HOOD[(s >> 6) % 6], style: (s >> 9) % 4, pants: '#39406b', size: 1 };
  if (q.type === 'kid') return { ...base, size: .86, pack: '#ff5d7a' };
  if (q.type === 'loud') return { ...base, top: '#e5344b', style: 4, hair: '#ff7a1a', angryBrows: true, size: 1.06 };
  if (q.type === 'sleep') return { ...base, top: '#7d86b8', style: 5, bags: true };
  if (q.type === 'cheat') return { ...base, top: '#2c2f45', style: 5, mask: '#39ff7a', pants: '#1d1f30' };
  if (q.type === 'rich') return { ...base, top: '#ffffff', coat: '#d9a72e', style: s % 2 ? 2 : 0, glasses: '#1d1a26', pants: '#ffffff', size: 1.08 };
  if (q.type === 'star') return { ...base, top: '#ff4fae', hair: s % 2 ? '#ff8fd0' : '#e8e2f5', style: s % 2 ? 2 : 1, glasses: 'rgba(255,220,90,.75)', stripe: '#ffe066', pants: '#7a4be0', size: 1.06 };
  return { ...base, top: '#1b1a33', stripe: '#2ff0c0', phones: '#2ff0c0', size: 1.04 };
}
const CREW = {
  admin: { skin: '#ffd7b0', hair: '#7a3b8f', top: '#2f7bff', coat: '#1c4bd6', style: 2, pants: '#2b3566', size: 1.04, phones: '#ffffff' },
  tech: { skin: '#d99a6a', hair: '#1d1a26', top: '#35b566', style: 6, cap: '#35b566', capDark: '#1f8a49', pants: '#2a7a4a', size: 1.06 },
  bar: { skin: '#9c6442', hair: '#1d1a26', top: '#f3f6ff', apron: '#e5344b', style: 3, pants: '#2a2643', size: 1.04 },
};
const MOM = { skin: '#ffd7b0', hair: '#a8582a', top: '#e86aa6', coat: '#c9457f', style: 2, bun: true, pants: '#7a3b5e', size: 1.18 };
const OWNER = { skin: '#f3bd8f', hair: '#4a2b1a', top: '#ff8a1f', style: 6, cap: '#ff8a1f', pants: '#2b3566', size: 1.1, bolt: true };
const STAR = { skin: '#ffd7b0', hair: '#2fd6c3', top: '#ffe04a', style: 3, pants: '#5a3fc0', size: 1.12, glasses: 'rgba(160,240,255,.35)' };
function person(x, y, z, L, o) {
  const [px, py] = iso(x, y, z), t0 = o.time * 11 + (o.phase || 0), run = o.walk ? Math.sin(t0) : 0, back = o.back;
  g.save(); g.translate(px, py);
  if (!o.sit) { g.fillStyle = 'rgba(10,5,30,.35)'; g.beginPath(); g.ellipse(0, 0, 15 * L.size, 7.5 * L.size, 0, 0, 7); g.fill(); }
  g.scale(L.size * (o.flip ? -1 : 1), L.size);
  const breathe = o.walk ? -Math.abs(run) * 3.5 : Math.sin(o.time * 2.4 + (o.phase || 0)) * .7;
  g.lineJoin = g.lineCap = 'round';
  const limb = (x1, y1, x2, y2, c, w = 7) => { g.strokeStyle = INK; g.lineWidth = w + 3; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  if (o.sit && !back) { limb(-5, -8, -7, 4, L.pants); limb(5, -8, 7, 4, L.pants); }
  else if (!o.sit) { limb(-5, -13, -5 + run * 5, -2 - Math.max(0, run) * 4, L.pants); limb(5, -13, 5 - run * 5, -2 - Math.max(0, -run) * 4, L.pants); }
  g.translate(0, breathe + (o.sit ? 4 : 0));
  if (L.pack && !back) round(-13, -34, 26, 20, 7, L.pack, INK, 2.5);
  const arm = (side) => {
    if (o.cheer) limb(side * 10, -30, side * 17, -44 + Math.sin(o.time * 14 + side) * 3, L.top, 6);
    else if (o.work) limb(side * 10, -28, side * 8 + 5, -20 + Math.sin(o.time * 22 + side) * 4, L.top, 6);
    else limb(side * 11, -29, side * 13 - run * side * 5, -17 - Math.abs(run) * 2, L.top, 6);
  };
  if (!(o.sit && back)) arm(-1);
  round(-11, -35, 22, 25, 9, L.top, INK, 2.5);
  if (L.coat) { g.fillStyle = L.coat; g.fillRect(-9.7, -33, 5.5, 22); g.fillRect(4.2, -33, 5.5, 22); }
  if (L.apron && !back) round(-7, -28, 14, 17, 3, L.apron);
  if (L.stripe) { g.fillStyle = L.stripe; g.fillRect(-10, -24, 20, 4); }
  if (L.pack && back) { round(-9, -34, 18, 20, 6, L.pack, INK, 2.5); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(-6, -24, 12, 7); }
  if (L.bolt) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(2, -31); g.lineTo(-5, -22); g.lineTo(-1, -22); g.lineTo(-3, -14); g.lineTo(5, -24); g.lineTo(1, -24); g.fill(); }
  if (!(o.sit && back)) arm(1);
  if (o.carry) { round(6, -30, 10, 15, 3, '#ff3d5a', INK, 2.5); g.fillStyle = '#fff'; g.fillRect(8, -25, 6, 4); }
  // голова
  g.translate(0, -47); if (o.sleep) g.rotate(.32 + Math.sin(o.time * 2) * .05); if (o.shake) g.rotate(Math.sin(o.time * 30) * .08);
  const head = () => { dot(0, 0, 15.5, INK); dot(0, 0, 13.4, L.skin); }, cut = (a, b, r = 14.8) => { g.fillStyle = L.hair; g.strokeStyle = INK; g.lineWidth = 2.2; g.beginPath(); g.arc(0, 0, r, a, b); };
  head();
  if (back) {
    cut(Math.PI * .88, Math.PI * 2.12); g.quadraticCurveTo(0, 12, -13.6, 5.5); g.closePath(); g.fill(); g.stroke();
    if (L.style === 5) { g.fillStyle = L.top; g.beginPath(); g.arc(0, 0, 16, 0, 7); g.fill(); g.stroke(); }
  } else {
    if (!L.angryBrows || o.mood >= 0) for (const s of [-1, 1]) dot(s * 8, 5.5, 2.4, 'rgba(255,90,90,.35)');
    const blink = (o.time + (o.phase || 0)) % 3.4 < .12 || o.sleep;
    for (const s of [-1, 1]) { if (blink) { g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(s * 5 - 2.4, 1.5); g.lineTo(s * 5 + 2.4, 1.5); g.stroke(); } else { g.fillStyle = INK; g.beginPath(); g.ellipse(s * 5, 1, 2.3, 3.2, 0, 0, 7); g.fill(); dot(s * 5 + .8, -.4, .9, '#fff'); } }
    if (L.bags) { g.strokeStyle = 'rgba(90,60,140,.6)'; g.lineWidth = 1.6; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 5, 3.4, 2.6, .3, 2.8); g.stroke(); } }
    if (o.mood < 0 || L.angryBrows) { g.strokeStyle = INK; g.lineWidth = 2.2; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 8, -5); g.lineTo(s * 2.6, -2.6); g.stroke(); } }
    g.strokeStyle = INK; g.lineWidth = 2; g.beginPath();
    if (o.mood > 0) { g.arc(0, 5, 4.2, 0, Math.PI); g.closePath(); g.fillStyle = '#8c2438'; g.fill(); } else if (o.mood < 0) g.arc(0, 10, 3.6, Math.PI * 1.15, Math.PI * 1.85); else { g.moveTo(-2.6, 7); g.lineTo(2.6, 7); }
    g.stroke();
    cut(Math.PI * .95, Math.PI * 2.05);
    if (L.style === 0) g.quadraticCurveTo(6, -8, -4, -4); else if (L.style === 1) { g.lineTo(9, -5); g.lineTo(4, -2); g.lineTo(0, -6); g.lineTo(-5, -2); g.lineTo(-9, -5); } else if (L.style === 2) { g.lineTo(13, 6); g.quadraticCurveTo(9, -7, 0, -6); g.quadraticCurveTo(-9, -7, -13, 6); } else g.quadraticCurveTo(0, -9, -13, -1);
    g.closePath(); g.fill(); g.stroke();
    if (L.style === 5) { g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 15, Math.PI * .85, Math.PI * 2.15); g.stroke(); g.strokeStyle = L.top; g.lineWidth = 4; g.stroke(); }
  }
  if (L.mask && !back) { round(-11, -3, 22, 8, 4, INK); fill(L.mask, -8, -.5, 5, 2.6); fill(L.mask, 3, -.5, 5, 2.6); }
  if (L.bun) { dot(0, -18, 7.5, INK); dot(0, -18, 5.6, L.hair); }
  if (L.style === 4) { g.fillStyle = L.hair; g.strokeStyle = INK; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-8, -12); g.lineTo(-7, -23); g.lineTo(-2, -16); g.lineTo(1, -26); g.lineTo(4, -16); g.lineTo(9, -22); g.lineTo(8, -11); g.closePath(); g.fill(); g.stroke(); }
  if (L.cap) { g.fillStyle = L.cap; g.strokeStyle = INK; g.lineWidth = 2.4; g.beginPath(); g.arc(0, -5.5, 14.6, Math.PI, 0); g.closePath(); g.fill(); g.stroke(); if (!back) { g.beginPath(); g.ellipse(5, -6.5, 13, 3, 0, 0, 7); g.fillStyle = L.capDark || '#e06a00'; g.fill(); g.stroke(); } dot(0, -20.5, 2.4, '#fff'); }
  if (L.glasses && !back) { g.strokeStyle = INK; g.lineWidth = 2.4; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 5.6, 1, 5, 0, 7); g.fillStyle = L.glasses; g.fill(); g.stroke(); } }
  if (L.phones || o.sit && back) { const c = L.phones || '#ff5d7a'; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.arc(0, -1, 16, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); g.strokeStyle = c; g.lineWidth = 3; g.stroke(); for (const s of [-1, 1]) round(s * 15 - 4, -6, 8, 13, 4, c, INK, 2.2); }
  g.restore();
}

// ——— Пузыри и значки ———
function bubble(x, y, part, icon, time, urgent) {
  const s = 1 + (urgent ? Math.sin(time * 10) * .08 : 0); g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 17, Math.PI * .62, Math.PI * 2.38); g.lineTo(0, 26); g.closePath(); g.stroke(); g.fill();
  if (Number.isFinite(part)) { g.strokeStyle = '#e4def5'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 14, 0, 7); g.stroke(); g.strokeStyle = part > .5 ? '#2fc46b' : part > .25 ? '#ffae1a' : '#ff3d4f'; g.beginPath(); g.arc(0, 0, 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, part)); g.stroke(); }
  if (icon === 'pc' || icon === 'pro') { round(-8, -7, 16, 11, 2, icon === 'pro' ? '#7a3fe0' : '#3d8bff', INK, 1.8); fill(INK, -2, 4, 4, 3); fill(INK, -5, 7, 10, 2); if (icon === 'pro') { g.fillStyle = '#ffd95a'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 2 : 4.6; g.lineTo(Math.cos(a) * r, -1.5 + Math.sin(a) * r); } g.fill(); } }
  else if (icon === 'rich') { g.fillStyle = '#ffc531'; g.strokeStyle = INK; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-9, 7); g.lineTo(-10, -6); g.lineTo(-4, 0); g.lineTo(0, -9); g.lineTo(4, 0); g.lineTo(10, -6); g.lineTo(9, 7); g.closePath(); g.fill(); g.stroke(); }
  else if (icon === 'star') { g.fillStyle = '#ff4fae'; g.strokeStyle = INK; g.lineWidth = 1.8; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 4.6 : 10.5; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); }
  else if (icon === 'cheat') { g.strokeStyle = '#ff3d4f'; g.lineWidth = 2.6; g.beginPath(); g.arc(0, 0, 6.5, 0, 7); g.moveTo(-10, 0); g.lineTo(-3, 0); g.moveTo(3, 0); g.lineTo(10, 0); g.moveTo(0, -10); g.lineTo(0, -3); g.moveTo(0, 3); g.lineTo(0, 10); g.stroke(); }
  else if (icon === 'mom') { dot(0, 0, 9.5, INK); dot(0, 0, 7.6, '#fff'); g.strokeStyle = '#e0457f'; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -5); g.lineTo(0, 0); g.lineTo(4, 2.5); g.stroke(); }
  else if (icon === 'drink') { round(-5, -9, 10, 17, 3, '#ff3d5a', INK, 1.8); fill('#fff', -4, -3, 8, 5); }
  else if (icon === 'sleep') { label('Z', -3, 2, 15, '#6a5ae0', INK, 0); label('z', 6, -4, 11, '#6a5ae0', INK, 0); }
  else if (icon === 'freeze') { g.strokeStyle = '#ff3d4f'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -8); g.lineTo(0, 1); g.stroke(); dot(0, 7.5, 2.9, '#ff3d4f'); }
  else if (icon === 'ok') { g.strokeStyle = '#2fc46b'; g.lineWidth = 4.5; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(-6, 0); g.lineTo(-1, 6); g.lineTo(7, -6); g.stroke(); }
  g.restore();
}
function drawCash(x, y, n, time) {
  const h = Math.min(5, 2 + Math.floor(n / 25)), hop = Math.abs(Math.sin(time * 4)) * 5;
  glow(x, y - 8, 40, '#ffb020', .45);
  for (let k = 0; k < h; k++) { const yy = y - k * 5 - hop * (k / h); g.fillStyle = INK; g.beginPath(); g.ellipse(x, yy, 14, 8, 0, 0, 7); g.fill(); g.fillStyle = k % 2 ? '#ffb020' : '#ffd95a'; g.beginPath(); g.ellipse(x, yy - 1, 12, 6.4, 0, 0, 7); g.fill(); }
  coin(x, y - h * 5 - 11 - hop, 12);
}
function drawHand(x, y, time) {
  const k = (Math.sin(time * 6) + 1) / 2; g.save(); g.translate(x + 8 + k * 7, y + 6 + k * 9); g.rotate(-.35); g.scale(1.25, 1.25);
  g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 3; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-4, 2); g.quadraticCurveTo(-4, -4, 0, -4); g.quadraticCurveTo(4, -4, 4, 2); g.lineTo(4, 14); g.lineTo(15, 17); g.quadraticCurveTo(20, 19, 18, 25); g.lineTo(15, 36); g.lineTo(-2, 36); g.lineTo(-11, 22); g.quadraticCurveTo(-12, 17, -7, 18); g.lineTo(-4, 21); g.closePath(); g.stroke(); g.fill(); g.restore();
}
