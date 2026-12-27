 
(function () {
'use strict';
const T = window.THREE; if (!T) return;
const { sin, cos, PI, max, min, floor, pow } = Math; let seed = 11; const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const k = seed / 2147483647; return b === undefined ? k * a : a + k * (b - a); };
const small = (navigator.deviceMemory || 8) <= 3, SIDE = small ? 512 : 1024;
 
 
 
const shades = new Map(), mix = (a, b, k) => { const q = Math.round(k * 40), key = a + b + q; let s = shades.get(key); if (!s) shades.set(key, s = new T.Color(a).lerp(new T.Color(b), q / 40).getStyle()); return s; };
function* sheet(look, t, slow) {  
const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d', { willReadFrequently: !!slow }); x.lineCap = 'round'; shades.clear();
const needles = (px, py, ang, len, thick, shade) => {  
const n = floor(len / 2.3), dx = cos(ang), dy = sin(ang); if (len > 58) for (let q = 1; q < 6; q++) { const k = q / 6.2; for (const s of [-1, 1]) needles(px + dx * len * k, py + dy * len * k, ang + s * rnd(0.6, 0.85), len * (0.46 - 0.30 * k) * rnd(0.8, 1.15), thick * 0.72, shade * 0.8); } x.strokeStyle = mix(look.bark, look.deep, 0.4); x.lineWidth = thick * 0.34; x.beginPath(); x.moveTo(px, py); x.lineTo(px + dx * len, py + dy * len); x.stroke();
for (let i = 0; i < n; i++) { const k = i / n, ax = px + dx * len * k, ay = py + dy * len * k, l = thick * (1.15 - 0.55 * k) * rnd(0.7, 1.2); for (const s of [-1, 1]) { const a = ang + s * rnd(0.55, 0.95); x.strokeStyle = mix(mix(look.deep, look.mid, rnd()), look.tip, k * k * 0.75 * shade + rnd(0.14)); x.lineWidth = rnd(1.1, 2.1); x.beginPath(); x.moveTo(ax, ay); x.lineTo(ax + cos(a) * l, ay + sin(a) * l); x.stroke(); } }
if (look.snow) for (let i = 0; i < n * 0.5; i++) { const k = rnd(0.12, 0.98); x.fillStyle = mix('#cfe0f2', '#f4f8ff', rnd()); x.beginPath(); x.ellipse(px + dx * len * k + rnd(-2, 2), py + dy * len * k + rnd(-3, 2), rnd(3, thick * 0.42), rnd(2, thick * 0.26), ang, 0, 7); x.fill(); }
};
const branch = function* (ox, dense, wide, droop) {  
const cx = ox + 128, H = 612; let sx = cx; const at = k => [cx + sin(k * 2.4 + ox) * 9, 640 - 10 - H * k];
const N = dense; for (let i = N; i >= 0; i--) { const k = i / N, [px, py] = at(k * 0.94), l = wide * pow(sin(PI * min(1, 0.16 + k * 0.80)), 0.8) * (1 - k * 0.42); for (const s of [-1, 1]) { if (rnd() < droop) continue; const a = -PI / 2 + s * (1.02 - k * 0.38 + rnd(-0.13, 0.13)); needles(px, py, a, l * rnd(0.78, 1.1), 12, 1); } yield; }
x.strokeStyle = look.bark; x.lineWidth = 7; x.beginPath(); x.moveTo(...at(0)); for (let k = 0.1; k <= 0.9; k += 0.1) x.lineTo(...at(k)); x.stroke(); needles(...at(0.7), -PI / 2, H * 0.27, 13, 1);
};
const twigs = (ox, wild) => {  
const go = (px, py, a, l, w) => { if (l < 11) return; const bx = px + cos(a) * l * 0.5 + rnd(-3, 3), by = py + sin(a) * l * 0.5, ex = px + cos(a) * l, ey = py + sin(a) * l; x.strokeStyle = mix(look.bark, look.pale || '#8a7664', rnd(0.5)); x.lineWidth = w; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(bx, by, ex, ey); x.stroke();
if (look.snow && w > 1.6) { x.strokeStyle = '#e6eefb'; x.lineWidth = w * 0.6; x.beginPath(); x.moveTo(px - 1, py - w * 0.45); x.quadraticCurveTo(bx - 1, by - w * 0.45, ex - 1, ey - w * 0.45); x.stroke(); }
const n = l > 60 ? 3 : 2; for (let i = 0; i < n; i++) go(px + (ex - px) * rnd(0.45, 1), py + (ey - py) * rnd(0.45, 1), a + rnd(-wild, wild), l * rnd(0.52, 0.78), max(1.1, w * 0.62)); };
go(ox + 128, 636, -PI / 2, 190, 8); go(ox + 128, 500, -PI / 2 + 0.2, 180, 6); go(ox + 126, 440, -PI / 2 - 0.25, 170, 5); go(ox + 128, 330, -PI / 2, 150, 4);
};
x.save(); for (let i = 0; i < 4; i++) { x.save(); x.beginPath(); x.rect(i * 256 + 2, 0, 252, 640); x.clip(); if (look.bare && i < 3) twigs(i * 256, 0.6 + i * 0.12); else if (i === 0) yield* branch(0, 19, 126, 0.0); if (i === 1) yield* branch(256, 15, 124, 0.08); if (i === 2) yield* branch(512, 16, 112, 0.18); yield;
if (i === 3) for (let j = 0; j < 46; j++) { const px = 768 + 20 + rnd(216), top = rnd(30), l = rnd(180, 600); x.strokeStyle = mix(look.deep, look.moss || look.tip, rnd(0.2, 1)); x.lineWidth = rnd(2, 5); x.beginPath(); x.moveTo(px, top); x.bezierCurveTo(px + rnd(-14, 14), top + l * 0.3, px + rnd(-16, 16), top + l * 0.6, px + rnd(-12, 12), top + l); x.stroke(); for (let q = 0; q < l; q += 14) { const s = rnd() < 0.5 ? -1 : 1; x.lineWidth = rnd(1.5, 3); x.beginPath(); x.moveTo(px, top + q); x.lineTo(px + s * rnd(5, 13), top + q + rnd(4, 15)); x.stroke(); } }
x.restore(); } x.restore();
 
x.fillStyle = look.bark; x.fillRect(0, 660, 1024, 364); for (let i = 0; i < 2600; i++) { const px = rnd(1024), py = 660 + rnd(364), h = rnd(8, 46); x.strokeStyle = mix(look.bark, rnd() < 0.55 ? '#0d0908' : look.pale || '#8a7664', rnd(0.15, 0.6)); x.lineWidth = rnd(1, 4.5); x.beginPath(); x.moveTo(px, py); x.lineTo(px + rnd(-4, 4), py + h); x.stroke(); if (i % 200 === 199) yield; }
if (look.snow) for (let i = 0; i < 260; i++) { x.fillStyle = '#e4eefb'; x.beginPath(); x.ellipse(rnd(1024), 660 + rnd(364), rnd(2, 9), rnd(4, 22), 0, 0, 7); x.fill(); }
 
const deep = new T.Color(look.mid).convertLinearToSRGB(); const band = slow ? 130 : 650; for (let y = 0; y < 650; y += band) { yield; const d = x.getImageData(0, y, 1024, band), p = d.data; for (let i = 0; i < p.length; i += 4) if (p[i + 3] < 8) { p[i] = deep.r * 255; p[i + 1] = deep.g * 255; p[i + 2] = deep.b * 255; p[i + 3] = 1; } x.putImageData(d, 0, y); } yield;
let pic = c; if (SIDE < 1024) { pic = document.createElement('canvas'); pic.width = pic.height = SIDE; pic.getContext('2d').drawImage(c, 0, 0, SIDE, SIDE); }
t.dispose(); t.image = pic; t.needsUpdate = true; t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = small ? 1 : 4;
}
 
function later() { const c = document.createElement('canvas'); c.width = c.height = 1; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = small ? 1 : 4; return t; }
const LOOK = {
dry: { deep: '#15110f', mid: '#2c2420', tip: '#5a4c40', bark: '#241d1a', pale: '#75695f', bare: 1 },
drysnow: { deep: '#1a1819', mid: '#35322f', tip: '#6a6866', bark: '#2b2727', pale: '#8f8d90', bare: 1, snow: 1 },
burn: { deep: '#0a0808', mid: '#171212', tip: '#3a302c', bark: '#120e0e', pale: '#4a403b', bare: 1 },
dead: { deep: '#1c1720', mid: '#3d3447', tip: '#7c7088', bark: '#393042', pale: '#a79db2', bare: 1 },
forest: { deep: '#0b1a15', mid: '#1b352a', tip: '#4a6b4c', bark: '#2b241f', pale: '#6a6058' },
snow: { deep: '#12262c', mid: '#24434a', tip: '#5f8590', bark: '#3b3330', pale: '#8d8a8c', snow: 1 },
swamp: { deep: '#1a2414', mid: '#33432a', tip: '#66753a', moss: '#75834a', bark: '#262519', pale: '#6d6f4c', bare: 1 },
};
 
const SNAG = { forest: 'dry', snow: 'drysnow' }, maps = {}, map = n => maps[n] || (maps[n] = later()), drawn = {}, jobs = {};
 
const turn = (n, ms) => { const j = jobs[n] = jobs[n] || { it: sheet(LOOK[n], map(n), ms < 99), seed: 4001 + n.length * 977 }, t0 = performance.now(); let r; seed = j.seed; do r = j.it.next(); while (!r.done && performance.now() - t0 < ms); j.seed = seed; if (r.done) { drawn[n] = 1; delete jobs[n]; } return r.done; };
const sheets = loc => [loc, SNAG[loc]].filter(n => LOOK[n] && !drawn[n]);
function ready(loc) { for (const n of sheets(loc)) turn(n, Infinity); }
function brew(stay, show) { return new Promise(done => { const go = () => { if (!stay()) return done(); const n = ['snow', 'burn', 'swamp', 'dead', 'forest'].flatMap(sheets)[0]; if (!n) return done(); if (turn(n, 5)) show(map(n)); requestAnimationFrame(go); }; requestAnimationFrame(go); }); }
window.Leaf = { LOOK, map, ready, brew };
let level = 0; try { level = JSON.parse(localStorage.getItem('night-express.save')).level || 0; } catch (e) {   }
ready(['forest', 'snow', 'burn', 'swamp', 'dead'][level] || 'forest');
})();
