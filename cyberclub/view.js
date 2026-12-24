'use strict';
// Сцена: сортировка по глубине, эффекты, попадания касаний.
const View = (() => {
  const canvas = document.getElementById('scene'), ctx = canvas.getContext('2d'), stage = document.getElementById('stage');
  const B = { l: -236, r: 236, t: -114, b: 300 }; // границы комнаты в базовых единицах
  let W = 0, H = 0, dpr = 1, scale = 1, ox = 0, oy = 0, cache = null, dirty = true, time = 0;
  const floats = [], sparks = [], flashes = {};
  let shakeT = 0, chat = [];

  // Новый размер применяется в начале кадра: иначе холст очистится после отрисовки и мигнёт.
  let stale = true; const resize = () => { stale = true; };
  function fit() {
    W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const r = stage.getBoundingClientRect();
    TY = Math.max(20, Math.min(27, (r.height / (r.width / (B.r - B.l)) - 150) / 14)); B.b = 14 * TY + 20;
    scale = Math.min(r.width / (B.r - B.l), r.height / (B.b - B.t), 2.1);
    ox = r.left + r.width / 2 - (B.l + B.r) / 2 * scale; oy = r.top + r.height / 2 - (B.t + B.b) / 2 * scale;
    document.getElementById('hint').style.bottom = Math.max(6, r.bottom - (oy + B.b * scale) - 58) + 'px';
    dirty = true;
  }
  const toWorld = (cx, cy) => [(cx - ox) / scale, (cy - oy) / scale];
  const toScreen = (x, y) => [ox + x * scale, oy + y * scale];

  function room(club) {
    theme = THEMES[club.cur];
    if (!dirty && cache) return;
    cache = cache || document.createElement('canvas'); cache.width = canvas.width; cache.height = canvas.height;
    const c = cache.getContext('2d'); setCtx(c);
    const q = c.createRadialGradient(ox * dpr, (oy + 60 * scale) * dpr, 0, ox * dpr, (oy + 60 * scale) * dpr, Math.max(W, H) * dpr * .75);
    theme.sky.forEach((k, i) => q.addColorStop([0, .55, 1][i], k)); c.fillStyle = q; c.fillRect(0, 0, cache.width, cache.height);
    c.setTransform(dpr * scale, 0, 0, dpr * scale, ox * dpr, oy * dpr);
    c.strokeStyle = 'rgba(255,255,255,.028)'; c.lineWidth = 2;
    for (let i = -26; i < 34; i++) { c.beginPath(); c.moveTo(...iso(i, -26)); c.lineTo(...iso(i, 34)); c.moveTo(...iso(-26, i)); c.lineTo(...iso(34, i)); c.stroke(); }
    drawRoom(club); dirty = false;
  }

  const spotPoint = (i, z = 1) => { const s = Club.HALL.spots[i]; return lp(s, 0, .9, z); };
  const cashPoint = i => { const s = Club.HALL.spots[i], p = lp(s, -.62, 1.35, .1); return p; };
  const guestTop = q => { const [x, y] = iso(q.x, q.y, q.state === 'play' ? .25 : 0); return [x, y - 86]; };

  function float(x, y, str, color = '#ffe066', size = 19, icon = false) { floats.push({ x, y, str, color, size, icon, life: 1.3 }); if (floats.length > 30) floats.shift(); }
  function burst(x, y, n, colors, power = 1) { for (let i = 0; i < n && sparks.length < 260; i++) { const a = Math.random() * 7, v = (60 + Math.random() * 130) * power; sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90 * power, c: colors[i % colors.length], r: 2 + Math.random() * 3.5, life: .6 + Math.random() * .5 }); } }
  const PARTY = ['#ff3da5', '#ffcf4a', '#4de1ff', '#5dff9b', '#ffffff'];

  function draw(club, dt, ui) {
    if (stale) { stale = false; fit(); }
    time += dt; room(club);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(cache, 0, 0); setCtx(ctx);
    shakeT = Math.max(0, shakeT - dt);
    const sh = shakeT > 0 ? Math.sin(time * 70) * shakeT * 10 : 0;
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, (ox + sh) * dpr, oy * dpr);
    const live = club.streamLeft > 0;
    drawRoomLive(club, time);

    const items = [], add = (key, fn) => items.push([key, fn]);
    const price = club.price('pc');
    Club.HALL.spots.forEach((s, i) => {
      const r = club.spots[i], level = club.levels[i], q = r.guest !== null && club.guests.find(o => o.id === r.guest), seated = q && q.state === 'play', key = s.at + s.off;
      if (level) {
        const kind = seated ? q.trouble === 'freeze' || q.trouble === 'cheat' ? q.trouble : 'play' : 'idle';
        flashes[i] = Math.max(0, (flashes[i] || 0) - dt * 1.4);
        const look = Math.min(5, level + [0, 1, 1, 2, 2][club.cur]); // в дорогих залах техника сразу новее
        add(key + .55, () => drawDesk(s, look, kind, time, q ? q.seed : 0, flashes[i])); add(key + 1.3, () => drawChair(s, look, false)); add(key + 1.62, () => drawChair(s, look, true));
      } else if (r.build >= 0) add(key + .6, () => drawBuild(s, r.build, time));
      else if (price !== null) add(key, () => drawEmptySpot(s, price, club.money >= price, time));
    });
    if (club.sofa) add(9.6, drawBench);
    for (const q of club.guests) {
      const L = guestLook(q), seated = q.state === 'play', sofa = club.sofa && q.state === 'wait' && q.y < 6.2, walk = Math.hypot(q.vx, q.vy) > .1 && !seated;
      const dx = q.vx - q.vy, dy = q.vx + q.vy, side = seated && Club.HALL.spots[q.spot].side;
      const mood = q.state === 'leave' ? q.mood : q.state === 'wait' ? (q.wait < q.maxWait * .3 ? -1 : q.wait > q.maxWait * .6 ? 1 : 0) : 1;
      add(q.x + q.y + (seated ? .02 : sofa ? 3 : 0), () => person(q.x, q.y, seated ? .3 : sofa ? .34 : 0, L, { time, phase: q.seed % 9, walk, back: seated || walk && dy < -.1, flip: seated ? side === 'w' : walk ? dx < 0 : true, sit: seated || sofa, mood, sleep: q.trouble === 'sleep', shake: q.trouble === 'freeze', cheer: q.state === 'leave' && q.mood > 0 }));
    }
    for (const q of club.guests) if (q.trouble === 'mom') { const s = Club.HALL.spots[q.spot]; const x = s.side === 'n' ? s.at - .8 : s.off + 1.9, y = s.side === 'n' ? s.off + 1.9 : s.at - .8; add(x + y, () => person(x, y, 0, MOM, { time, mood: -1, flip: s.side === 'w', work: true })); }
    if (club.bar) add(9.2, () => drawBar(time));
    for (const w of club.staff) { const go = Math.hypot(w.vx, w.vy) > .1; add(w.x + w.y + (w.role === 'bar' && !go ? -.1 : .01), () => person(w.x, w.y, 0, CREW[w.role], { time, phase: w.role.length, walk: go, back: go ? w.vx + w.vy < -.1 : w.work > 0, flip: go ? w.vx - w.vy < 0 : w.role === 'admin', mood: 1, work: w.work > 0, carry: w.carry })); }
    const o = club.owner, moving = Math.hypot(o.vx, o.vy) > .1;
    add(o.x + o.y + .01, () => person(o.x, o.y, 0, OWNER, { time, walk: moving, back: moving ? o.vx + o.vy < -.1 : o.work > 0, flip: moving ? o.vx - o.vy < 0 : false, mood: 1, work: o.work > 0, carry: o.carry }));
    if (club.studio) { const s = Club.HALL.studio; add(s.x + s.y + .9, () => drawStudio(s, club.studio, live, time)); }
    if (live && !club.studio) add(Club.HALL.star.x + Club.HALL.star.y + .5, () => {
      person(Club.HALL.star.x, Club.HALL.star.y, 0, STAR, { time, mood: 1, cheer: Math.sin(time * 1.3) > -.2, walk: false }); const [x, y] = iso(Club.HALL.star.x + .8, Club.HALL.star.y + .2);
      g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 46); g.stroke(); g.lineWidth = 9; g.beginPath(); g.arc(x, y - 58, 13, 0, 7); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 5; g.stroke(); glow(x, y - 58, 60, '#ffffff', .5); round(x - 4, y - 66, 8, 15, 2, '#15122a');
    });
    items.sort((a, b) => a[0] - b[0]); for (const it of items) it[1]();

    if (live) { // свет стрима
      const f = Math.min(1, club.streamLeft * 2, (club.streamLen - club.streamLeft) * 2);
      for (let i = 0; i < 4; i++) { const a = time * .8 + i * 1.6, [x, y] = iso(3.5 + Math.cos(a) * 2.6, 3.5 + Math.sin(a) * 2.6); glow(x, y, 105, `hsl(${(time * 50 + i * 90) % 360},95%,50%)`, .42 * f); }
    }
    // деньги, пузыри
    club.spots.forEach((s, i) => { if (s.cash) { const [x, y] = cashPoint(i); drawCash(x, y, s.cash, time); } if (s.build >= 0) { const [x, y] = spotPoint(i, 1.25); label(`${s.build}/${Club.BUILD}`, x, y - 14, 17, '#fff'); } });
    for (const q of [...club.guests].sort((a, b) => a.x + a.y - b.x - b.y)) {
      const [x, y] = guestTop(q);
      if (q.state === 'wait' || q.state === 'enter') { const chosen = q.spot >= 0, p = q.wait / q.maxWait; bubble(x, y - (club.sofa && q.state === 'wait' && q.y < 6.2 ? 8 : 0), chosen ? NaN : Number.isFinite(q.maxWait) ? p : 1, chosen ? 'ok' : ['pro', 'rich', 'star'].includes(q.type) ? q.type : 'pc', time, !chosen && p < .3); }
      else if (q.trouble) { const taken = club.queued('help', q.id); bubble(x, y + 4, q.trouble === 'cheat' ? q.left / q.time : q.troubleLeft / Club.TROUBLE_WAIT, taken ? 'ok' : q.trouble, time, !taken); }
      else if (q.state === 'play') { const p = 1 - q.left / q.time; round(x - 17, y + 6, 34, 8, 4, INK); round(x - 15, y + 8, Math.max(4, 30 * p), 4, 2, '#5dff9b'); }
    }
    for (const d of club.gifts) { const [x, y] = iso(d.x, d.y, d.z), a = Math.min(1, d.life * 2), k = 1 + Math.sin(time * 7 + d.id) * .07; g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(k, k); glow(0, 0, 44, '#ff3da5', .6); round(-21, -18, 42, 36, 11, '#ff3da5', INK, 3); coin(0, -5, 10); label('+' + short(d.n), 0, 11, 12, '#fff', INK, 3); g.restore(); }

    for (const s of sparks) { s.life -= dt; s.vy += 330 * dt; s.x += s.vx * dt; s.y += s.vy * dt; g.globalAlpha = Math.max(0, Math.min(1, s.life * 2.5)); g.fillStyle = s.c; g.fillRect(s.x - s.r / 2, s.y - s.r / 2, s.r, s.r * 1.4); } g.globalAlpha = 1;
    for (let i = sparks.length; i--;) if (sparks[i].life <= 0) sparks.splice(i, 1);
    for (const f of floats) { f.life -= dt; f.y -= 38 * dt; g.globalAlpha = Math.max(0, Math.min(1, f.life * 2)); const k = 1 + Math.max(0, f.life - 1.1) * 2; label(f.str, f.x + (f.icon ? 9 : 0), f.y, f.size * k, f.color, INK, 5); if (f.icon) coin(f.x - f.str.length * 5.5 - 6, f.y - 1, 9); } g.globalAlpha = 1;
    for (let i = floats.length; i--;) if (floats[i].life <= 0) floats.splice(i, 1);

    // чат стрима
    chat = chat.filter(m => (m.life -= dt) > 0); if (!live) chat.length = 0;
    if (live) { g.font = '700 12px "Trebuchet MS",sans-serif'; chat.slice(-4).forEach((m, i, all) => { const y = B.b - 12 - (all.length - 1 - i) * 21, w = g.measureText(m.s).width + 18; g.globalAlpha = Math.min(1, m.life); round(B.l + 4, y - 10, w, 19, 9, 'rgba(15,8,40,.82)'); g.textAlign = 'left'; g.fillStyle = m.c; g.fillText(m.s, B.l + 13, y); }); g.globalAlpha = 1; }
    const hand = ui && ui.hand && ui.hand(); if (hand) drawHand(hand[0], hand[1], time);
  }

  function pick(club, cx, cy) {
    const [x, y] = toWorld(cx, cy); let best = null, min = 1;
    const test = (px, py, rx, ry, hit, bias = 0) => { const d = Math.hypot((x - px) / rx, (y - py) / ry); if (d < 1 && d + bias < min) { min = d + bias; best = hit; } };
    for (const d of club.gifts) { const p = iso(d.x, d.y, d.z); test(p[0], p[1], 36, 34, { k: 'gift', id: d.id }, -2); }
    for (const q of club.guests) if ((q.state === 'wait' || q.state === 'enter') && q.spot < 0) { const p = iso(q.x, q.y); test(p[0], p[1] - 46, 34, 62, { k: 'guest', id: q.id }, -.3); }
    club.spots.forEach((s, i) => { const p = spotPoint(i, .75); test(p[0], p[1], 66, 74, { k: 'spot', i }); if (s.cash) { const m = cashPoint(i); test(m[0], m[1] - 12, 30, 34, { k: 'spot', i }, -.6); } });
    return best;
  }
  return {
    resize, draw, pick, float, burst, toScreen, spotPoint, cashPoint, guestTop, PARTY,
    redraw() { dirty = true; }, clear() { floats.length = sparks.length = 0; chat.length = 0; }, flash(i) { flashes[i] = 1; }, shake(n = .25) { shakeT = n; },
    say(s) { if (chat.some(m => m.s === s)) return; chat.push({ s, c: PARTY[Math.floor(Math.random() * 4)], life: 7 }); if (chat.length > 6) chat.shift(); },
  };
})();
