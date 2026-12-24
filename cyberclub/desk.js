'use strict';
// Рабочее место: столы, пять уровней ПК, экраны, кресла, сборка.
const DESK = [null, { top: '#a8703f', leg: '#7d4f2b' }, { top: '#3a3558', leg: '#2a2643' }, { top: '#2b2350', leg: '#1d1838' }, { top: '#e9ecfb', leg: '#b9c0de' }, { top: '#f2c14a', leg: '#5a3fc0' }];
const CHAIR = ['', '#6d6fa8', '#ff8a3a', '#ff3d77', '#2f9bff', '#a24bff'];
// a — вдоль стола, b — от стены, z — вверх
function lbox(s, a, b, z, aw, bd, h, color) { if (s.side === 'n') box(s.at + a, s.off + b, z, aw, bd, h, color); else box(s.off + b, s.at + a, z, bd, aw, h, color); }
const lp = (s, a, b, z) => s.side === 'n' ? iso(s.at + a, s.off + b, z) : iso(s.off + b, s.at + a, z);
function front(s, a, b, z, aw, h, draw) { // грань, обращённая к игроку
  if (s.side === 'n') face(lp(s, a, b, z + h), lp(s, a + aw, b, z + h), lp(s, a, b, z), draw);
  else face(lp(s, a + aw, b, z + h), lp(s, a, b, z + h), lp(s, a + aw, b, z), draw);
}
function drawScreen(kind, time, seed) {
  if (kind === 'idle') { fill('#1c2f6b', 0, 0, 1, 1); dot(.5, .5, .2 + .03 * Math.sin(time * 3), '#4de1ff'); dot(.5, .5, .11, '#1c2f6b'); return; }
  if (kind === 'freeze') { fill('#1565ff', 0, 0, 1, 1); fill('#fff', .2, .25, .1, .16); fill('#fff', .2, .55, .1, .16); fill('#fff', .45, .25, .08, .46); fill('#fff', .45, .25, .22, .08); fill('#fff', .45, .63, .22, .08); if (time % .6 < .3) fill('rgba(255,255,255,.25)', 0, (time * .7) % 1, 1, .08); return; }
  if (kind === 'cheat') { fill('#0c1f12', 0, 0, 1, 1); for (let i = 0; i < 6; i++) fill('#39ff7a', .06 + i * .16, (time * (.5 + i * .13) + i * .3) % 1, .06, .16); dot(.5, .5, .2, '#ff3d4f'); dot(.5, .5, .1, '#0c1f12'); return; }
  const mode = seed % 3;
  if (mode === 0) { // бегун
    fill('#5fd2ff', 0, 0, 1, 1); fill('#46b35a', 0, .72, 1, .28);
    for (let i = 0; i < 3; i++) { const x = 1.2 - ((time * .7 + i * .45) % 1.4); fill('#d2552f', x, .52, .1, .2); fill('#fff', (x * 1.4) % 1.2 - .1, .16 + i * .06, .2, .07); }
    fill('#ffcf3a', .2, .54 - Math.abs(Math.sin(time * 5)) * .22, .13, .18);
  } else if (mode === 1) { // гонка
    fill('#241447', 0, 0, 1, 1); fill('#ff5da8', 0, .38, 1, .04); g.fillStyle = '#3c3266'; g.beginPath(); g.moveTo(.45, .42); g.lineTo(.55, .42); g.lineTo(1, 1); g.lineTo(0, 1); g.fill();
    for (let i = 0; i < 4; i++) { const k = ((time * 1.4 + i / 4) % 1) ** 2; fill('#fff', .5 - .02 * k - .004, .42 + k * .58, .01 + .05 * k, .02 + .08 * k); }
    const x = .5 + Math.sin(time * 1.7) * .2; fill('#2ff0c0', x - .12, .72, .24, .14); fill('#111', x - .1, .84, .06, .07); fill('#111', x + .04, .84, .06, .07);
  } else { // арена
    fill('#1b3a34', 0, 0, 1, 1); for (let i = 0; i < 5; i++) dot((Math.sin(time * 1.3 + i * 2) + 1) / 2, (Math.cos(time * .9 + i * 1.7) + 1) / 2, .07, i % 2 ? '#ff5d5d' : '#5dff9b');
    dot(.5, .5, .1, '#ffe066'); g.strokeStyle = '#fff'; g.lineWidth = .025; g.beginPath(); g.moveTo(.5, .5); g.lineTo(.5 + .5 * Math.cos(time * 3), .5 + .5 * Math.sin(time * 3)); g.stroke();
  }
}
const SCREEN_LIGHT = { idle: '#2a5fff', freeze: '#1d6bff', play: '#6bd0ff', cheat: '#20c050' };
function drawDesk(s, level, screen, time, seed, pulse) {
  const D = DESK[level], rgb = i => `hsl(${(time * 90 + i * 70) % 360},95%,62%)`;
  lbox(s, -.72, .1, 0, .12, .75, .62, D.leg); lbox(s, .6, .1, 0, .12, .75, .62, D.leg);
  if (level >= 3) { const [x, y] = lp(s, 0, .7, .2); glow(x, y, level === 5 ? 60 : 46, `hsl(${time * 60 % 360},90%,45%)`, .7); }
  lbox(s, -.8, .05, .62, 1.6, .88, .1, D.top);
  // монитор
  if (level === 1) { lbox(s, -.55, .14, .72, .82, .42, .66, '#d8cfb4'); front(s, -.48, .565, .8, .68, .5, () => drawScreen(screen, time, seed)); }
  else {
    const w = [0, 0, .88, 1.08, .72, 1.16][level], h = [0, 0, .6, .72, .66, .84][level], a = level === 2 ? -.6 : -.76, c = level === 2 ? '#2a2745' : level === 4 ? '#f6f8ff' : level === 5 ? '#ffd35c' : '#15122a';
    if (level === 4) { lbox(s, a + .74, .22, .84, w - .1, .08, h, c); front(s, a + .78, .305, .88, w - .18, h - .08, () => drawScreen(screen === 'play' ? 'idle' : screen, time + 5, seed + 1)); }
    lbox(s, a + w / 2 - .14, .26, .72, .28, .2, .12, '#1a1730'); lbox(s, a, .32, .84, w, .08, h, c);
    front(s, a + .04, .405, .88, w - .08, h - .08, () => drawScreen(screen, time, seed));
    if (level === 5) { const [x, y] = lp(s, a + w / 2, .36, .84 + h + .28); g.strokeStyle = rgb(0); g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, 13, 5, 0, 0, 7); g.stroke(); g.fillStyle = '#ffd35c'; g.strokeStyle = INK; g.lineWidth = 2; const hop = Math.sin(time * 3) * 2; g.beginPath(); g.moveTo(x - 7, y + 2 + hop); g.lineTo(x - 8, y - 8 + hop); g.lineTo(x - 3, y - 3 + hop); g.lineTo(x, y - 11 + hop); g.lineTo(x + 3, y - 3 + hop); g.lineTo(x + 8, y - 8 + hop); g.lineTo(x + 7, y + 2 + hop); g.closePath(); g.fill(); g.stroke(); }
  }
  // корпус
  if (level === 1) { lbox(s, .42, .2, .72, .28, .5, .55, '#d8cfb4'); front(s, .42, .7, .72, .28, .55, () => { fill('#8a8268', .2, .12, .6, .08); fill('#8a8268', .2, .28, .6, .08); dot(.5, .75, .12, '#3ddc84'); }); }
  else {
    const h = [0, 0, .62, .78, .7, .92][level]; lbox(s, .42, .15, .72, .32, .55, h, ['', '', '#26233c', '#15122a', '#f6f8ff', '#3a2480'][level]);
    front(s, .42, .7, .72, .32, h, () => { if (level === 2) { fill('#4de1ff', .42, .1, .16, .8); return; } if (level === 4) fill('#15203f', .12, .06, .76, .88); for (let i = 0; i < 3; i++) { g.strokeStyle = level === 4 ? ['#4de1ff', '#2f9bff', '#7a5cff'][i] : rgb(i); g.lineWidth = .1; g.beginPath(); g.arc(.5, .2 + i * .3, .2, 0, 7); g.stroke(); } });
  }
  lbox(s, -.46, .68, .72, .56, .2, .04, level === 1 ? '#efe7cf' : level === 4 ? '#2f9bff' : '#4b4570'); lbox(s, .2, .72, .72, .1, .14, .05, level >= 3 ? '#ff3da5' : '#efe7cf');
  const [x, y] = lp(s, -.1, .8, 1); glow(x, y, 62, SCREEN_LIGHT[screen], .3 + (pulse || 0));
}
function drawChair(s, level, back) {
  const c = CHAIR[level], [x, y] = lp(s, 0, 1.45, 0);
  if (!back) { g.fillStyle = 'rgba(10,5,30,.3)'; g.beginPath(); g.ellipse(x, y, 19, 11, 0, 0, 7); g.fill(); lbox(s, -.06, 1.4, 0, .12, .12, .34, '#2a2643'); lbox(s, -.28, 1.18, .34, .56, .5, .1, c); return; }
  lbox(s, -.27, 1.68, .42, .54, .09, level === 1 ? .36 : .5, c); if (level >= 4) lbox(s, -.27, 1.775, .74, .54, .02, .08, '#ffffff');
}
function drawEmptySpot(s, price, can, time) {
  const q = [[-.72, .15], [.72, .15], [.72, 1.6], [-.72, 1.6]].map(([a, b]) => lp(s, a, b, .01));
  poly(q, can ? `rgba(61,220,132,${.24 + .12 * Math.sin(time * 5)})` : 'rgba(255,255,255,.1)');
  g.setLineDash([7, 6]); poly(q, null, can ? '#5dffa0' : 'rgba(255,255,255,.5)', 3); g.setLineDash([]);
  const [x, y] = lp(s, 0, .85, .25), str = short(price), w = 30 + str.length * 10;
  round(x - w / 2, y - 13, w, 26, 13, can ? '#1fa75a' : '#3a3160', INK, 3); coin(x - w / 2 + 14, y, 9); label(str, x + 9, y + 1, 15, can ? '#fff' : '#d4cbf5', INK, 0);
}
function drawBuild(s, n, time) {
  const hop = Math.abs(Math.sin(time * 4)) * .06, D = DESK[1];
  if (n === 0) { lbox(s, -.55, .25, hop, 1.1, .85, .75, '#d9a05a'); front(s, -.55, 1.1, hop, 1.1, .75, () => { fill('#b87c3b', .42, 0, .16, 1); fill('#fff', .1, .55, .24, .3); }); return; }
  lbox(s, -.72, .1, 0, .12, .75, .62, D.leg); lbox(s, .6, .1, 0, .12, .75, .62, D.leg); lbox(s, -.8, .05, .62, 1.6, .88, .1, D.top);
  if (n > 1) lbox(s, .42, .2, .72, .28, .5, .55, '#d8cfb4');
  lbox(s, -.5, .3, .72 + hop, .6, .5, .5, '#d9a05a');
}
