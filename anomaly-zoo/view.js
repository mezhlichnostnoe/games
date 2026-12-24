'use strict';
// Сцена: статичный слой, жители, темнота с лучом фонаря, эффекты поверх.
const View = (() => {
  const canvas = document.getElementById('scene'), ctx = canvas.getContext('2d'), back = document.createElement('canvas'), night = document.createElement('canvas');
  let W = 400, H = 620, S = 1, ox = 0, oy = 0, dpr = 1, stale = true, shake = 0, flash = 0, fx = [], floats = [], gloom = 0, slide = 0, game = null, shownHall = ''; const PARTY = ['#ff6f5e', '#ffd23f', '#a6e83a', '#3fa7ff', '#ff8fc4', '#fff'];
  const HALLS = [['#e8dcc0', '#d8c9a6', '#c94a58', '#ffd23f'], ['#cfe3ea', '#b7d0dc', '#2f7fb8', '#7df0ff'], ['#e6d3ec', '#d2b7de', '#7b3fa8', '#ffd23f']]; // плитка, плитка, дорожка, кайма
  function resize(z) {
    if (z) game = z; const b = document.getElementById('stage').getBoundingClientRect(), a = b.width / Math.max(1, b.height); dpr = Math.min(2, window.devicePixelRatio || 1);
    H = a > 1.15 ? 470 : 620; W = Math.max(360, Math.min(a > 1.15 ? 940 : 700, H * a)); S = Math.min(b.width / W, b.height / H); ox = b.left + (b.width - W * S) / 2; oy = b.top + (b.height - H * S) / 2;
    const w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr); if (canvas.width !== w || canvas.height !== h) { canvas.width = back.width = w; canvas.height = back.height = h; night.width = Math.ceil(w / 2); night.height = Math.ceil(h / 2); }
    if (game) game.size(W, H); stale = true;
  }
  const world = c => c.setTransform(S * dpr, 0, 0, S * dpr, ox * dpr, oy * dpr), toWorld = (x, y) => [(x - ox) / S, (y - oy) / S], toScreen = (x, y) => [x * S + ox, y * S + oy];
  const mScale = c => Math.min(c.h / 178, c.w / 135);
  function paintBack(z) {
    const c = back.getContext('2d'), [f1, f2, carpet, trim] = HALLS[z.room % 3]; setCtx(c); c.setTransform(1, 0, 0, 1, 0, 0); fill('#1c2338', 0, 0, back.width, back.height); world(c); const l = -ox / S, r = (innerWidth - ox) / S, q = z.hall;
    fill(f1, l, q.y, r - l, q.h); for (let i = Math.floor(l / 44); i * 44 < r; i++) for (let j = 0; j * 26 < q.h; j++) if ((i + j) % 2) fill(f2, i * 44, q.y + j * 26, 44, Math.min(26, q.h - j * 26));
    fill(carpet, l, q.y + q.h * .4, r - l, q.h * .26); fill(trim, l, q.y + q.h * .4, r - l, 3); fill(trim, l, q.y + q.h * .66 - 3, r - l, 3); for (let i = Math.floor(l / 30); i * 30 < r; i++) { g.fillStyle = PARTY[((i % 5) + 5) % 5]; g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.moveTo(i * 30 + 3, q.y + 3); g.lineTo(i * 30 + 27, q.y + 3); g.lineTo(i * 30 + 15, q.y + 20); g.closePath(); g.fill(); g.stroke(); } fill('rgba(18,23,43,.3)', l, q.y, r - l, 7);
    z.cells.forEach((k, i) => { const m = z.monsters.find(o => o.cell === i); room(m ? m.k : 'none', k.x + 4, k.y + 4, k.w - 8, k.h - 8); }); stale = false;
  }
  function burst(x, y, n, colors = PARTY, power = 1) { for (let i = 0; i < n && fx.length < 260; i++) { const a = Math.random() * 7, v = (60 + Math.random() * 190) * power; fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90 * power, r: 2.5 + Math.random() * 3.5, c: colors[i % colors.length], life: .5 + Math.random() * .6 }); } }
  function float(x, y, s, c = '#fff', size = 20) { x = Math.max(50, Math.min(W - 50, x)); for (const f of floats) if (f.age < .5 && Math.abs(f.x - x) < 70 && Math.abs(f.y - y) < 20) y -= 21; floats.push({ x, y: Math.max(16, y), s, c, size, age: 0 }); if (floats.length > 14) floats.shift(); }
  const place = (z, m) => { const k = z.cells[m.cell]; return { k, cx: k.x + k.w / 2, fy: k.y + k.h * .85, s: mScale(k) }; };
  const absent = (z, m) => m.out || m.away || m.heist || z.hidden && z.hidden.m === m;

  function resident(z, m, T, isNight) {
    const { k, cx, fy, s } = place(z, m), lv = z.level(m.k), o = { time: T + m.cell * 2, night: isNight, lit: m.lit, esc: m.esc, happy: m.happy > 0, gross: m.gross > 0, need: m.need, tired: m.stress >= 1, watched: m.watched, cry: m.cry, fruit: m.fruit, bitten: m.bitten > 0 };
    if (!absent(z, m)) {
      g.save(); g.beginPath(); g.rect(k.x + 7, k.y + 7, k.w - 14, k.h - 14); g.clip(); decor(k.x, k.y, k.w, k.h, lv, T); const grow = (1 + (lv - 1) * .02) * (isNight && z.has(m, 'blink') ? 1 + Math.min(1, m.esc) * .35 : 1), jig = isNight && m.esc > .6 ? Math.sin(T * 34) * 3 * (m.esc - .5) : 0, q = s * grow * .96, y = fy + (grow - 1) * 40;
      monster(m.k, cx + jig, y, q, o); g.translate(cx + jig, y); g.scale(q, q); regalia(m.k, lv, T); g.restore();
    }
    if (m.curtain > 0) { const p = Math.min(1, (5 - m.curtain) * 4, m.curtain * 4); for (const d of [0, 1]) { const w = (k.w / 2 - 6) * p; fill('#d63f58', d ? k.x + k.w - 6 - w : k.x + 6, k.y + 7, w, k.h - 14); for (let i = 1; i < 6; i++) fill('rgba(0,0,0,.16)', (d ? k.x + k.w - 6 - w : k.x + 6) + w * i / 6, k.y + 7, 6 * p, k.h - 14); } }
  }
  function crack(k, i, big) { g.strokeStyle = 'rgba(230,248,255,.85)'; g.lineWidth = 2; const a = k.x + k.w * .7, b = k.y + k.h * .4; g.beginPath(); for (let j = 0; j < 7; j++) { const p = j * .9 + i, r = (big ? 62 : 30) * (.7 + (j % 3) * .2); g.moveTo(a, b); g.lineTo(a + Math.cos(p) * r * .5 + 4, b + Math.sin(p) * r * .5); g.lineTo(a + Math.cos(p + .15) * r, b + Math.sin(p + .15) * r); } g.stroke(); }
  function people(z, T, isNight) { // коридор: дальние раньше ближних
    const row = [], hall = lane => z.at(0, lane)[1], ps = Math.min(1.12, z.hall.h / 135);
    for (const p of Zoo.PROPS) row.push([hall(.5), () => prop(p.k, p.u * W, hall(.5), ps * .85)]);
    for (const q of z.guests) row.push([hall(q.lane) + (q.photo && q.state !== 'leave' ? 999 : 0), () => guest(q.u * W, hall(q.lane), ps, q.seed, { time: T, walk: q.state === 'walk' || q.state === 'leave', back: q.state === 'watch' && q.cell < 2, joy: q.joy > 0 || q.shown, sad: q.sad, photo: q.photo, odd: q.mimic && (q.shown || T % 1.7 < .55), tail: q.mimic && (q.shown || T % 1.7 < .8) })]);
    if (z.hidden) { const q = z.hidden; row.push([hall(.5) + 1, () => prop(q.k, q.u * W, hall(.5), ps * .85, { fake: q.lit, lit: q.lit, time: T })]); }
    if (z.tour && isNight) z.tour.seeds.forEach((seed, i) => { const q = z.tour, x = (q.u + (i - 1.5) * Math.min(.075, 36 / W)) * W, y = hall(.72 + (i % 2) * .14); row.push([y, () => guest(x + (q.scared ? Math.sin(T * 40 + i) * 2 : 0), y, ps, seed, { time: T, walk: !q.scared && Math.abs(q.to - q.u) > .01, joy: q.cheer > T || !!z.thief, sad: q.scared })]); });
    for (const m of z.monsters) if (m.out) row.push([m.out.y + 999, () => monster(m.k, m.out.x, m.out.y, .72, { time: T, night: true, lit: m.lit, esc: .3, run: true, fruit: m.fruit })]);
    if (z.thief) { const h = z.thief.heist; row.push([h.y + 999, () => { monster(z.thief.k, h.x, h.y, .8, { time: T, night: true, lit: true, esc: .2, run: true, fruit: z.thief.fruit }); g.save(); g.translate(h.x + h.dir * 28, h.y - 34); g.scale(h.dir * 1.3, 1.3); g.rotate(.5); UPICON.lamp(); g.restore(); }]); }
    row.sort((a, b) => a[0] - b[0]).forEach(r => r[1]());
  }
  function darkness(z, c, on, isNight, star) {
    const n = night.getContext('2d'), sc = S * dpr / 2, X = (ox * dpr) / 2, Y = (oy * dpr) / 2; n.setTransform(1, 0, 0, 1, 0, 0); n.globalCompositeOperation = 'source-over'; n.clearRect(0, 0, night.width, night.height); n.fillStyle = `rgba(7,8,30,${.955 * gloom})`; n.fillRect(0, 0, night.width, night.height); n.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r, a) => { const lx = x * sc + X, ly = y * sc + Y, q = n.createRadialGradient(lx, ly, 0, lx, ly, r * sc); q.addColorStop(0, `rgba(0,0,0,${a})`); q.addColorStop(.72, `rgba(0,0,0,${a * .95})`); q.addColorStop(1, 'rgba(0,0,0,0)'); n.fillStyle = q; n.fillRect(lx - r * sc, ly - r * sc, r * 2 * sc, r * 2 * sc); };
    if (on) hole(z.light.x, z.light.y, z.radius() * 1.22, z.battery < 25 && !z.thief && Math.random() < .25 ? .5 : 1);
    if (star) { const k = z.cells[star.cell]; hole(k.x + k.w / 2, k.y + k.h * .52, Math.min(k.w, k.h) * .74, 1); } if (isNight && z.tour) hole(z.tour.u * W, z.at(0, .8)[1] - 30, 88, .62);
    if (isNight) for (const m of z.monsters) { const p = z.center(m), gone = absent(z, m) && !m.out; if (gone) continue; if (z.has(m, 'volt')) hole(p[0], p[1] - 40, 46 + Math.min(1, m.esc) * 40, .3 + Math.min(1, m.esc) * .3); if (m.out) hole(p[0], p[1], 60, .45); if (m.cry > 0 || !m.fruit && z.has(m, 'capy')) hole(p[0], p[1], 80, .4); }
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(night, 0, 0, canvas.width, canvas.height); world(c); if (on) glow(z.light.x, z.light.y, z.radius() * 1.15, '#ffdf8a', .2);
  }
  function nightSigns(z, T, ps) {
    for (const m of z.monsters) {
      const { k, cx, fy, s } = place(z, m), here = !absent(z, m);
      if (here && !m.lit && !(m.cry > 0)) { const grow = z.has(m, 'blink') ? 1 + Math.min(1, m.esc) * .35 : 1; glint(m.k, cx, fy + (grow - 1) * 40, s * grow * .96, T); }
      if (m.out || m.esc > .5) { const p = .5 + .5 * Math.sin(T * (m.out ? 18 : 6 + m.esc * 10)), x = k.x + 24, y = k.y + 25; glow(x, y, 40, '#ff3040', .5 + p * .5); dot(x, y, 9, p > .5 ? '#ff5060' : '#a01828', 3); } // лампа тревоги видна и в темноте
      if (m.cry > 0) { for (let i = 0; i < 3; i++) { const q = (T * .8 + i / 3) % 1; g.globalAlpha = 1 - q; g.strokeStyle = '#ffb3d0'; g.lineWidth = 4; g.beginPath(); g.arc(cx, fy - 40, 45 + q * 75, 0, 7); g.stroke(); } g.globalAlpha = 1; for (let i = 0; i < 3; i++) dot(cx - 20 + i * 20, k.y + 26, 7, i < m.hits ? '#5dffa0' : '#fff', 3); }
      else if (here && !m.fruit && z.has(m, 'capy')) bubble(cx + k.w * .28, k.y + k.h * .19 + 12, -1, 'fruit', T, true);
    }
    if (z.thief) { const h = z.thief.heist; g.strokeStyle = '#ff4d5e'; g.lineWidth = 5; g.beginPath(); g.arc(h.x, h.y - 38, 56 + Math.sin(T * 12) * 4, 0, 7); g.stroke(); }
    const q = z.tour; if (!q || !q.wish || q.scared || z.thief) return; const m = z.get(q.wish); if (!m) return;
    bubble(Math.max(30, Math.min(W - 30, q.u * W)), z.at(0, .8)[1] - 92 * ps, q.t / q.len, 'm:' + q.wish, T, q.t < 4); if (q.show > 0) ring(...z.center(m), 58, q.show, '#5dffa0');
  }
  function ring(x, y, r, part, color) { g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 13; g.beginPath(); g.arc(x, y - 14, r, 0, 7); g.stroke(); g.strokeStyle = color; g.lineWidth = 7; g.beginPath(); g.arc(x, y - 14, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * part); g.stroke(); }
  function daySigns(z, T, ps) {
    for (const m of z.monsters) {
      const k = z.cells[m.cell], x = k.x + k.w / 2, y = k.y + k.h * .19; m.birds.forEach((b, i) => { if (b.t < 0) return; const p = z.birdSpot(m, i), up = (b.gone || 0) * 190; g.globalAlpha = Math.max(0, 1 - (b.gone || 0) * 1.7); pigeon(p[0] + (i % 2 ? 1 : -1) * up * .5, p[1] - up, Math.min(1.25, k.w / 160), T + i, { fly: b.t < 1.1 || b.gone, flip: i === 1 }); g.globalAlpha = 1; });
      if (z.menu === m.cell) z.menuSpots(m.cell).forEach((p, i) => { const f = z.menuOf(m.k)[i], no = z.wrong[Zoo.face(m.k)] && z.wrong[Zoo.face(m.k)][f]; g.globalAlpha = no ? .45 : 1; dot(p[0], p[1], Math.min(24, k.w * .105), '#fff', 3); icon(f, p[0], p[1], Math.min(.92, k.w / 245)); if (no) path(`M${p[0] - 14} ${p[1] - 14}L${p[0] + 14} ${p[1] + 14}`, null, 4); g.globalAlpha = 1; });
      else if (z.has(m, 'blink') && m.stress >= 1) bubble(x + k.w * .28, y + 12, -1, 'curtain', T, true); else if (m.need && m.gross <= 0) bubble(x + k.w * .28, y + 12, Math.max(0, 1 - m.hungry / 9), z.knowsFood(m.k) ? z.food(m.k) : '?', T, m.hungry > 5);
    }
    for (const q of z.guests) if (q.photo && q.state !== 'leave') { const x = q.u * W, y = z.at(0, q.lane)[1]; g.strokeStyle = '#ff4d5e'; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y, 22, 8, 0, 0, 7); g.stroke(); bubble(x, y - 92 * ps, -1, 'camera', T, true); }
  }
  function draw(z, dt, ui) {
    game = z; const c = ctx, T = z.t, isNight = z.phase === 'night', star = z.show && z.show.k ? z.get(z.show.k) : null, on = isNight && z.dark <= 0, ps = Math.min(1.12, z.hall.h / 135); gloom += ((isNight ? 1 : z.phase === 'dusk' ? .3 : z.show ? .78 : 0) - gloom) * Math.min(1, dt * 3.5 || 0);
    const sig = z.room + z.monsters.map(m => m.k + m.cell).join(); if (stale || sig !== shownHall) { shownHall = sig; paintBack(z); } setCtx(c); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(back, 0, 0); world(c); if (shake > 0) { shake -= dt; c.translate(Math.sin(performance.now() / 14) * 6 * shake * 3, Math.cos(performance.now() / 11) * 5 * shake * 3); }
    for (const m of z.monsters) resident(z, m, T, isNight);
    z.cells.forEach((k, i) => { const m = z.monsters.find(q => q.cell === i); frame(k.x, k.y, k.w, k.h, m ? nameOf(m.k) : '', m ? z.level(m.k) : 1, m ? z.progress(m.k) : 0); if (m && (m.out || isNight && m.esc > .75)) crack(k, i, m.out); });
    people(z, T, isNight); if (gloom > .02) darkness(z, c, on, isNight, star);
    if (isNight) nightSigns(z, T, ps); else if (star) { const k = z.cells[star.cell], p = z.show.t / z.show.len; ring(k.x + k.w / 2, k.y + k.h * .5 + 14, k.h * .4, p, p > .4 ? '#ffd23f' : '#ff4d5e'); } else if (z.phase === 'day' && !z.show) daySigns(z, T, ps);
    for (const p of fx) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; if (p.life > 0) { g.globalAlpha = Math.min(1, p.life * 3); dot(p.x, p.y, p.r, p.c); } } g.globalAlpha = 1; fx = fx.filter(p => p.life > 0);
    for (const f of floats) { f.age += dt; g.globalAlpha = Math.max(0, Math.min(1, (1.5 - f.age) * 3)); const s = f.age < .12 ? .6 + f.age * 4 : 1.05; label(f.s, f.x, f.y - f.age * 26, f.size * s, f.c, INK, 5); g.globalAlpha = 1; } floats = floats.filter(f => f.age < 1.45);
    c.setTransform(1, 0, 0, 1, 0, 0); if (flash > 0) { flash -= dt * 3; fill(`rgba(255,255,255,${Math.max(0, flash) * .55})`, 0, 0, canvas.width, canvas.height); } if (slide > 0) { slide -= dt * 3.2; fill(`rgba(18,23,43,${Math.max(0, slide)})`, 0, 0, canvas.width, canvas.height); } world(c);
    const p = ui && ui.hand && ui.hand(); if (p) drawHand(p[0], p[1], performance.now() / 1000);
  }
  return { resize, draw, burst, float, toWorld, toScreen, PARTY, redraw() { stale = true; }, shake(n) { shake = Math.max(shake, n); }, flash() { flash = 1; }, slide() { slide = 1; stale = true; }, clear() { fx = []; floats = []; }, cellTop(i) { const k = game.cells[i]; return [k.x + k.w / 2, k.y + k.h * .3]; } };
})();
