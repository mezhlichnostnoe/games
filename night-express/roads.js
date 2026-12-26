// Манометр для горящего моста и три события в пути: брошенный вагон, камнепад, чёрный бронепоезд. Общие правила событий в trip.js.
(() => {
  'use strict';
  const { min, max, abs, sin, cos, atan2, PI } = Math;

  // ---------- Манометр: стрелка, зелёная зона, кольцо набранного пара и вентиль под прибором ----------
  window.Gauge = L => {
    const box = document.getElementById('gauge'), cv = box.querySelector('canvas'), c = cv.getContext('2d'), wheel = box.querySelector('svg'), A = p => (0.75 + p * 1.5) * PI; let turn = 0, shown = 0;
    box.querySelector('small').textContent = L('ДЕРЖИ', 'HOLD');
    const arc = (r, from, to, w, color) => { c.beginPath(); c.arc(0, 0, r, from, to); c.lineWidth = w; c.strokeStyle = color; c.stroke(); };
    return {
      // p: давление, c: середина зелёной зоны, w: её ширина, fill: сколько пара набрано, hot: перегрев, hold: держат ли вентиль
      draw(o, dt) {
        shown = o ? min(1, shown + dt * 5) : max(0, shown - dt * 4); box.style.display = shown > 0 ? 'flex' : 'none'; box.style.opacity = shown; document.body.classList.toggle('steam', shown > 0); if (!o) return;
        const px = Math.round(cv.clientWidth * min(2, devicePixelRatio || 1)); if (cv.width !== px) cv.width = cv.height = px;
        c.setTransform(px / 200, 0, 0, px / 200, px / 2, px / 2); c.clearRect(-100, -100, 200, 200); c.lineCap = 'butt';
        const inside = abs(o.p - o.c) < o.w / 2 && !o.hot, full = o.fill >= 1;
        let g = c.createLinearGradient(-70, -80, 70, 80); g.addColorStop(0, '#ffe8b4'); g.addColorStop(0.45, '#c98a3a'); g.addColorStop(1, '#5e3714'); arc(87, 0, 2 * PI, 15, g); arc(94.5, 0, 2 * PI, 2, '#3a220d'); arc(79.5, 0, 2 * PI, 2, '#3a220d');
        for (let i = 0; i < 12; i++) { c.beginPath(); c.arc(cos(i * PI / 6 + 0.26) * 87, sin(i * PI / 6 + 0.26) * 87, 2.6, 0, 7); c.fillStyle = '#fff0cf'; c.fill(); }
        g = c.createRadialGradient(0, -20, 8, 0, 0, 80); g.addColorStop(0, o.hot ? '#5a2030' : '#2a3a58'); g.addColorStop(1, '#0a101d'); c.beginPath(); c.arc(0, 0, 79, 0, 7); c.fillStyle = g; c.fill();
        arc(70, A(0), A(1), 11, '#05080f'); if (o.fill > 0.005) { c.shadowColor = '#7fffc4'; c.shadowBlur = inside || full ? 14 : 0; arc(70, A(0), A(min(1, o.fill)), 9, full ? '#ffe08a' : '#5cf0ae'); c.shadowBlur = 0; }
        for (let i = 0; i <= 20; i++) { const a = A(i / 20), r = i % 5 ? 58 : 54; c.beginPath(); c.moveTo(cos(a) * 62, sin(a) * 62); c.lineTo(cos(a) * r, sin(a) * r); c.lineWidth = i % 5 ? 1.5 : 3; c.strokeStyle = '#d9e2f2'; c.stroke(); }
        arc(46, A(0.94), A(1), 12, '#ff4030'); if (!full) { c.shadowColor = '#5cffb4'; c.shadowBlur = inside ? 18 : 4; arc(46, A(max(0, o.c - o.w / 2)), A(min(1, o.c + o.w / 2)), 14, inside ? '#8dffcf' : '#35c98a'); c.shadowBlur = 0; }
        c.save(); c.rotate(A(o.p) + (o.hot ? sin(performance.now() / 18) * 0.05 : 0)); c.beginPath(); c.moveTo(-15, -4.5); c.lineTo(57, -1.6); c.lineTo(57, 1.6); c.lineTo(-15, 4.5); c.closePath(); c.fillStyle = o.hot ? '#ff5a4a' : inside ? '#ffffff' : '#ffb35c'; c.shadowColor = '#000'; c.shadowBlur = 6; c.fill(); c.restore();
        c.beginPath(); c.arc(0, 0, 10, 0, 7); c.fillStyle = '#d99a48'; c.fill(); c.beginPath(); c.arc(-2, -2, 4, 0, 7); c.fillStyle = '#ffe8b4'; c.fill();
        c.fillStyle = full ? '#ffe08a' : '#ffffff'; c.textAlign = 'center'; c.font = '800 25px "Segoe UI", system-ui, sans-serif'; c.fillText(Math.floor(min(1, o.fill) * 100) + '%', 0, 45);
        turn += dt * (o.hold ? 5 : -3) * (o.p > 0 || o.hold ? 1 : 0); wheel.style.transform = `rotate(${turn}rad) scale(${o.hold ? 0.93 : 1})`; box.classList.toggle('held', !!o.hold); box.classList.toggle('full', full);
      },
      hide() { shown = 0; box.style.display = 'none'; document.body.classList.remove('steam'); },
    };
  };

  // ---------- События ----------
  // g: мир из main.js, ev(): текущее событие, add: добавить предмет, который уберут вместе с событием, target: цель для касания или стрельбы
  window.Roads = (g, { ev: now, add, target, puffs, finish, sooner, HOLE }) => {
    const { T, M, L, R, V, scene, train, clamp, lerp, ease, play, voice, pop, big, puff, burst, boom, model, halo, tag, solidMat, CAR_X, ROOF } = g;
    const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, defs = {}, def = (k, make) => defs[k] || (defs[k] = ['buffer', 'ram', 'tower'].includes(k) && window.Arts && window.Arts.has(k) ? window.Arts.still(k) : make()), kit = fn => { const s = window.Kit.make(), l = window.Kit.make(); fn(s, l); return { solid: s.build(), glow: l.parts.length ? l.build() : null }; };
    const tall = () => innerWidth < innerHeight, route = () => Meta.index, night = () => min(6, g.S().night), Z = -7.6; // второй путь слева от поезда

    // Рельсы второго пути: одна модель на 12 м, повторённая вдоль дороги
    const railGeo = () => kit(s => { s.box(12.05, 0.16, 3.2, '#2b3446', { y: 0.02, vary: 0.04 }); for (let i = 0; i < 10; i++) s.box(0.5, 0.14, 2.9, '#5d4438', { x: -5.4 + i * 1.2, y: 0.13 }); for (const k of [-1.05, 1.05]) s.box(12.05, 0.16, 0.14, '#9fb4d0', { y: 0.28, z: k, vary: 0 }); });
    function siding(x, len) { const d = def('rails', railGeo), n = Math.ceil(len / 12), o = new T.InstancedMesh(d.solid, solidMat, n), m = new T.Matrix4(); for (let i = 0; i < n; i++) o.setMatrixAt(i, m.makeTranslation(x + i * 12 + 6, 0, Z)); o.frustumCulled = false; o.receiveShadow = true; add(o); return o; }
    // Упор в конце пути
    function deadEnd(x, turn = 0) {
      const b = add(model(def('buffer', () => kit((s, l) => { for (const k of [-0.9, 0.9]) s.box(0.3, 1.7, 0.3, '#4a2f2c', { y: 0.85, z: k }).box(1.5, 0.25, 0.25, '#4a2f2c', { x: 0.6, y: 0.6, z: k, rz: 0.6 }); s.box(0.35, 0.5, 2.6, '#8a3a2c', { y: 1.35 }); l.box(0.2, 0.3, 0.3, '#ff5a3a', { y: 1.9 }); })))); b.position.set(x, 0.2, Z); b.rotation.y = turn;
    }
    const wheels = (o, list, mat) => { for (const w of list) { const q = new T.Mesh(g.wheelGeo(w.r), mat || solidMat); q.position.set(w.x, w.y, w.z); q.r = w.r; o.add(q); } };

    // ---------- Брошенный вагон: отгони тварей и подцепи крюком, он встанет в хвост ----------
    const stray = {
      len: 165, title: [L('Брошенный вагон!', 'An abandoned wagon!'), '#ffd08a'], sound: 'ambush', ok: S => S.cars.length < CAR_X.length,
      plan(ev, x) {
        const C = g.cars(), S = g.S(), left = C.SPECIAL.filter(k => !C.has(k)); ev.type = left.length && R() < 0.35 + route() * 0.1 ? left[Math.floor(R(left.length))] : 'plain'; ev.rx = x + 92; ev.keep = ev.rx + 34;
        siding(ev.rx - 24, 48); const o = ev.car = add(new T.Group()), scars = g.ask('scars', 1); o.add(model(C.body(ev.type))); if (scars) o.add(model(scars)); wheels(o, C.wheels); o.position.set(ev.rx, 0.3, Z); o.rotation.x = -0.05; const h = halo('#ffd08a', 13, 0.5); h.position.y = 3; o.add(h);
        deadEnd(ev.rx - 23, PI); deadEnd(ev.rx + 23);
        ev.mark = target({ kind: 'stray', x: ev.rx, y: 2.8, z: Z, obj: o, tap: () => { if (ev.rx < train.x + 32 && ev.rx > train.x - 8) hook(ev); } });
      },
      start(ev) { const n = 4 + night() + (route() > 2 ? 2 : 0); for (let i = 0; i < n; i++) { const a = i / n * PI * 2, f = g.spawn(i % 4 === 3 ? 'brute' : i % 2 ? 'runner' : 'walker', ev.rx + cos(a) * R(4, 6), Z + 1 + sin(a) * R(2.4, 3.6)); if (f) { f.wait = ev.rx - 2; f.home = [f.x, f.z]; } } },
      step(ev, dt) {
        const S = g.S(), x = train.x, C = g.cars(), kind = C.KINDS[ev.type], name = ev.type === 'plain' ? L('Крепкий вагон', 'Sturdy wagon') : kind.name;
        if (ev.pull !== undefined) {
          // Катится по своему пути, а за хвостом поезда выходит на главный
          ev.pull += dt; const k = ev.pull / 1.7, to = CAR_X[S.cars.length] - 9; ev.rel = lerp(ev.rel0, to, smooth(k)); ev.car.position.set(x + ev.rel, 0.3, Z * (1 - smooth((ev.pull - 0.75) / 0.9))); ev.car.rotation.set(0, 0, sin(ev.pull * 13) * 0.012); for (const q of ev.car.children) if (q.r) q.rotation.z -= dt * 9;
          if (R() < dt * 50) puff(x + ev.rel + R(-3, 3), 0.4, ev.car.position.z + (R() < 0.5 ? 1 : -1), { spark: true, color: '#ffb35c', a: 0.3, b: 0.04, vx: train.v * 0.5, vy: R(1, 4), g: 9, life: 0.5 });
          if (k >= 1 && !ev.over) { ev.over = true; ev.seen = 1.5; scene.remove(ev.car); if (C.add(ev.type, 0.6, 9) >= 0) { big(kind === C.KINDS.plain ? L('+1 вагон!', '+1 wagon!') : name + '!', '#7fe0c0'); play('merge'); } ev.note = 4; }
          if (ev.over) { ev.seen -= dt; ev.note -= dt; if (ev.note <= 0) return null; return ev.type === 'plain' ? L('Место ещё для двух пушек. Почини вагон у мастера', 'Room for two more guns. Have a smith repair it') : `${name}: ${kind.what}`; }
          return null;
        }
        if (!ev.over && x > ev.rx + 8) { ev.over = ev.mark.done = true; pop(L('Не успели…', 'Too late…'), ev.rx, 5, Z); }
        if (ev.over) return null;
        if (ev.rx < x + 62) tag('stray', name, ev.rx, 5.6, Z, ev.type === 'plain' ? '#ffd08a' : '#9fffdc');
        return ev.rx < x + 32 ? L('Коснись вагона: крюк подцепит его к хвосту', 'Tap the wagon to hook it to your train') : L('Отгони тварей от вагона', 'Drive the beasts away from the wagon');
      },
      speed: (ev, dt) => (ev.pull !== undefined ? null : lerp(train.v, ev.rx - train.x < 52 ? 8.5 : 14, ease(1.6, dt))),
      view(ev, tall, k) {
        const x = train.x, end = x + CAR_X[max(0, g.S().cars.length - (ev.over ? 1 : 0))]; if (ev.pull !== undefined && (!ev.over || ev.seen > 0)) return tall ? [end + 17, 15.5, 9.5, end - 2, 0.5, -1.4, 3] : [end + 9, 9.5, 18, end + 1, 1.5, -1.5, 3];
        return ev.pull === undefined && ev.rx - x < 60 && !ev.over ? (tall ? [x - 17, 13.5, 5, x + 14, 0.5, -3.4, 1.6] : [x - 16, 10, 8, x + 14, 1, -3.4, 1.6]) : null;
      },
      zone: (ev, x, z) => z < -3 && z > -13 && x > ev.rx - 34 && x < ev.rx + 34,
    };
    function hook(ev) { if (ev.pull !== undefined || ev.over || ev.mark.done) return; ev.mark.done = true; ev.pull = 0; ev.rel0 = ev.rx - train.x; play('hook'); play('save'); g.rope(ev.rx, 2.4, Z + 1.4); g.shake(0.4); burst(ev.rx, 1, Z, 14, { spark: true, color: '#ffb35c', a: 0.4, b: 0.04, g: 8 }, 6); }

    // ---------- Камнепад: глыбы катятся со скал на вагоны, их разбивают в воздухе ----------
    const ROCKS = { n: [5, 6, 7, 8, 9, 9], gap: [1.25, 1.1, 1, 0.95, 0.9, 0.9], hits: [2, 2, 3, 3, 3, 3], part: 0.17 };
    const STONE = { forest: ['#3f4c64', '#55637e', '#6f7f9c'], snow: ['#5c6f8c', '#a9bdd6', '#eef6ff'], burn: ['#3a2a30', '#54404a', '#7a5a52'], swamp: ['#2c4438', '#40604c', '#6a8f5c'], dead: ['#2c2244', '#453667', '#6d5a94'] };
    function cliff(loc) {
      const stone = [loc + '_rock', 'forest_rock'].find(n => window.Arts && window.Arts.has(n));
      if (stone) { // скала из тех же камней, что лежат у дороги: стена, уступы, осыпь
        const list = [], put = (x, y, z, s, up, i, c) => list.push([stone, { x, y, z, sx: s, sy: s * up, sz: s, ry: i * 2.4, rx: (i % 3 - 1) * 0.12, c }]);
        for (let i = 0; i < 16; i++) { const x = i * 9; if (!window.Gorge) { const h = i * 7 % 5; put(x, -1, -24 - i % 3 * 2, 9 + h, 1.35 + h * 0.14, i, '#6d6d78'); put(x + 4, -0.6, -17.5 - i % 2 * 1.5, 5.4 + i % 3 * 0.7, 1.15 + h * 0.08, i + 5, '#a4a4ae'); } put(x + 1, 0, -12.6 - i % 3 * 0.5, 2.2 + i % 4 * 0.45, 0.95, i + 9, '#d6d6dc'); put(x + 5.5, 0, -10.2 - i % 2 * 0.7, 0.9 + i % 3 * 0.3, 0.9, i + 2, '#fff'); }
        return { solid: window.Arts.pile(list), glow: null };
      }
      return kit(s => { const c = STONE[loc] || STONE.forest; for (let i = 0; i < 13; i++) { const x = i * 11, h = 9 + (i * 7 % 5) * 1.6; s.cone(8.5, h * 1.5, 6, c[0], { x, y: h * 0.62, z: -23 - (i % 3) * 2, ry: i, sx: 1.25 }).rock(5.4, c[1], { x: x + 3, y: 2.4 + i % 3, z: -16.5 - (i % 2) * 1.5, ry: i * 1.7, sy: 1.25 }).rock(3.1, c[1], { x: x - 3, y: 1.1, z: -12.4, ry: i }).rock(3.4, c[2], { x: x + 1, y: h * 0.86, z: -18.5, ry: i * 2.2, sy: 0.55 }).rock(1.3, c[2], { x: x + 5, y: 0.5, z: -10, ry: i * 3 }); } });
    }
    const rocks = {
      len: 215, title: [L('Камнепад!', 'Rockfall!'), '#ffb35c'], sound: 'crash', ok: () => true,
      plan(ev, x) { const loc = g.S().loc, o = add(model(def('cliff' + loc, () => cliff(loc)))); o.position.x = x + 26; if (window.Gorge && window.Arts) { const wall = add(new T.Mesh(def('wall' + loc, () => window.Gorge.cliff(136, loc)), solidMat)); wall.position.x = x + 26; wall.receiveShadow = true; wall.frustumCulled = false; } ev.keep = x + 182; ev.n = ROCKS.n[route()] + (night() > 3 ? 1 : 0); ev.sent = ev.broke = ev.fell = 0; ev.next = 1.3; },
      step(ev, dt) {
        const B = g.lords(), C = g.cars(), S = g.S(); if (R() < dt * 16) puff(train.x + R(-26, 22), R(5, 13), R(-20, -13), { a: 0.7, b: 2.6, color: '#8a8496', life: 1.2, vy: -2 });
        if (ev.sent < ev.n && (ev.next -= dt) <= 0) {
          const last = ev.sent === ev.n - 1, cars = S.cars.length, i = cars ? Math.floor(R(cars)) : -1, size = last ? 1.75 : R(0.95, 1.2); ev.sent++; ev.next = ROCKS.gap[route()] * (last ? 1 : R(0.85, 1.15)) + (ev.sent === ev.n - 1 ? 0.9 : 0); g.shake(0.25); voice('rockfall', 'crash'); if (last) big(L('Последняя, самая большая!', 'The last and biggest one!'), '#ffb35c');
          const from = V(train.x + C.mid(i) + (tall() ? R(-3, 3) : R(2, 9)), tall() ? 11 : 10.5, -16), z0 = from.z, y0 = from.y, at = 0.52;
          burst(from.x, y0, z0, 9, { a: 0.8, b: 2.6, color: '#8a8496' }, 4);
          B.launch('rock', from, i, { dur: last ? 2.7 : 2.2 - route() * 0.08, hits: ROCKS.hits[route()] + (last ? 3 : 0), size, bare: true,
            // Скатывается, бьётся о насыпь и подпрыгивает к крыше
            path(k) { if (k < at) { const q = k / at; return [lerp(y0, 1, q * q), lerp(z0, -5.4, q)]; } if (!this.hop) { this.hop = true; g.shake(0.2); play('crack'); burst(this.obj.position.x, 0.5, -5.4, 9, { a: 0.7, b: 2.2, color: '#8a8496', vx: train.v * 0.6 }, 5); } const q = (k - at) / (1 - at); return [lerp(1, ROOF + 0.6, q) + sin(q * PI) * 4.4, lerp(-5.4, 0, q)]; },
            shot: () => { ev.broke++; S.scrap++; pop('+1 ⚙', train.x - 5.8, 6.4, 0); }, land: i => { ev.fell++; g.harm(max(C.sizeOf('plain') * 0.6, i < 0 ? S.max : S.cars[i].max) * ROCKS.part * (last ? 1.8 : 1), i, 'rocks'); play('hurt'); } });
        }
        if (ev.sent === ev.n && !B.shots.length && !ev.over) { if ((ev.rest = (ev.rest || 0) + dt) > 0.5) { ev.over = true; if (!ev.fell) { big(L('Ни одного камня!', 'Not a scratch!'), '#7fe0c0'); play('merge'); S.scrap += 4; pop('+4 ⚙', train.x - 5.8, 6.4, 0); } } }
        return ev.over ? null : L('Разбивай глыбы, пока не упали на вагоны!', 'Smash the boulders before they hit the wagons!');
      },
      view(ev, tall) { const x = train.x, q = g.tail() / 30; return tall ? [x + 8 + 3 * q, 24 + 8 * q, 8, x - 12 * q, 4, -5.6, 1.6] : [x + 2, 12, 22, x - 13 * q, 4.6, -5, 1.6]; },
      zone: (ev, x, z) => z < -3 && z > -34 && x > ev.x + 14 && x < ev.x + 176,
    };

    // ---------- Чёрный бронепоезд: идёт рядом и бьёт по вагонам из башен ----------
    const RIVAL = { cars: [2, 2, 3, 3, 3, 3], hp: [28, 34, 42, 50, 58, 56], every: [2.7, 2.4, 2.1, 1.85, 1.65, 1.65], part: [0.14, 0.17, 0.19, 0.21, 0.23, 0.22], time: 19, guns: 0.22 };
    const black = solidMat.clone(); black.color.set(window.Arts ? '#d4c4dc' : '#6a5c72'); const ember = g.glowMat.clone(); ember.color.set('#ff5a36');
    const dark = (d, o = new T.Group()) => { const a = new T.Mesh(d.solid, black); a.castShadow = true; o.add(a); if (d.glow) o.add(new T.Mesh(d.glow, ember)); return o; };
    const ram = () => kit((s, l) => {
      const I = '#4a4456', H = '#2a2432'; s.box(0.5, 2.3, 3.4, I, { x: 1.5, y: 1.5, rz: -0.35 }).box(0.4, 0.4, 3.9, H, { x: 1.8, y: 2.5 }); for (let i = -2; i <= 2; i++) s.cone(0.3, 2, 5, '#a9b2c4', { x: 2.7, y: 1 + abs(i) * 0.18, z: i * 0.75, rz: -PI / 2 });
      for (const k of [-1, 1]) { s.cone(0.34, 2.6, 6, '#c9bfae', { x: 0.6, y: 5.3, z: k * 1.25, rx: k * 0.75, rz: -0.35 }); l.box(0.3, 0.42, 0.75, '#ffcf5a', { x: 1.15, y: 3.55, z: k * 0.62, rx: k * 0.4 }); } s.box(0.5, 1.5, 2.3, '#c9bfae', { x: 0.85, y: 3.4 }).box(0.55, 0.5, 1.7, '#c9bfae', { x: 0.95, y: 2.45 }); for (let i = -2; i <= 2; i++) s.box(0.2, 0.5, 0.16, H, { x: 1.2, y: 2.45, z: i * 0.32 });
      s.cyl(0.07, 0.07, 4.6, 5, H, { x: -6.4, y: 6.2 }); for (let i = 0; i < 4; i++) s.box(0.95, 1.5 - i * 0.22, 0.07, '#b0302c', { x: -6.95 - i * 0.9, y: 7.6 - (i % 2) * 0.13, ry: (i % 2 ? 1 : -1) * 0.25 });
    });
    const tower = () => kit((s, l) => { s.cyl(1.35, 1.55, 0.7, 10, '#3f3a4c', { y: 0.35 }).cyl(0.75, 1.25, 1, 8, '#5a5468', { y: 1.15 }).cyl(0.3, 0.36, 2.5, 8, '#2a2632', { x: 1.6, y: 1.25, rz: -PI / 2 }).cyl(0.48, 0.48, 0.5, 8, '#8a8398', { x: 2.75, y: 1.25, rz: -PI / 2 }); for (let i = 0; i < 6; i++) s.cone(0.14, 0.7, 4, '#a9b2c4', { x: cos(i * 1.05) * 1.35, y: 0.95, z: sin(i * 1.05) * 1.35 }); l.box(0.16, 0.24, 1, '#ffcf5a', { x: 1.02, y: 1.4 }); });
    const rival = {
      len: 395, title: [L('Чёрный бронепоезд!', 'The Black Armoured Train!'), '#ff6a5c'], sound: 'horn', ok: () => route() > 0,
      plan(ev, x) {
        const n = RIVAL.cars[route()], C = g.cars(), o = ev.group = add(new T.Group()), hp = RIVAL.hp[route()] * (1 + 0.22 * (night() - 1)); ev.rails = siding(x - 40, 480); ev.at = -92; ev.parts = [];
        const unit = (d, px, list) => { const p = new T.Group(); dark(d, p); wheels(p, list, black); p.position.set(px, 0.3, 0); o.add(p); ev.parts.push(p); return p; };
        dark(def('ram', ram), unit(def('loco', () => M.loco()), 0, g.locoWheels)); ev.lamp = halo('#ff5a36', 12, 0.9); ev.lamp.position.set(1.4, 3.6, 0); ev.parts[0].add(ev.lamp);
        ev.towers = Array.from({ length: n }, (_, i) => { const p = unit(C.body('iron'), CAR_X[i], C.wheels), t = dark(def('tower', tower)); t.position.y = ROOF - 0.3; p.add(t); return { i, car: p, obj: t, hp, full: hp, cd: 0, px: CAR_X[i] }; }); ev.shot = 3.1; o.visible = false;
      },
      step(ev, dt) {
        const S = g.S(), x = train.x, B = g.lords(), C = g.cars(), alive = ev.towers.filter(t => t.hp > 0), clock = g.clock();
        if (!ev.win && !ev.out && ev.t > RIVAL.time) { ev.out = true; for (const t of ev.towers) if (t.mark) t.mark.gone = true; play('horn'); big(L('Бронепоезд ушёл вперёд', 'The armoured train pulls away'), '#ff8a7a'); }
        ev.fast = ev.win ? max(-34, (ev.fast || 0) - dt * 15) : ev.out ? min(40, (ev.fast || 0) + dt * 16) : 0; ev.at = ev.win || ev.out ? ev.at + ev.fast * dt : lerp(ev.at, 1.5 + sin(ev.t * 0.6) * 1.6, ease(1.25, dt)); ev.group.visible = true; ev.group.position.set(x + ev.at, 0, Z);
        ev.parts.forEach((p, i) => { p.position.y = 0.3 + sin(clock * 11 + i * 1.7) * 0.03; for (const q of p.children) if (q.r) q.rotation.z -= (train.v + ev.fast) * dt / q.r; });
        if (R() < dt * 26) puff(x + ev.at + 0.2, 6, Z, { a: 0.8, b: 3.4, life: 1.3, color: '#1c1822', vx: train.v * 0.4, vy: 3, vz: -5 }); if (R() < dt * 12) puff(x + ev.at + 0.2, 5.6, Z, { spark: true, color: '#ff5a2a', a: 0.3, b: 0.04, vx: train.v * 0.6, vy: 5, vz: -3, life: 0.8 });
        for (const t of ev.towers) {
          const wx = x + ev.at + t.px; if (t.hp <= 0) { t.obj.rotation.z = lerp(t.obj.rotation.z, 0.5, ease(3, dt)); if (R() < dt * 30) puff(wx + R(-1.4, 1.4), ROOF + 1, Z, { spark: R() < 0.5, a: 0.8, b: 1.6, color: R() < 0.5 ? '#ff7a2e' : '#2a262f', vx: train.v * 0.6, vy: R(2, 5), life: 0.8 }); continue; }
          if (ev.t > 1.7 && !t.mark && !ev.out) t.mark = B.mark({ n: 5, of: 5, hp: t.hp, full: t.full, size: 3.8, color: '#ff8a5c', spark: '#ffb04a', y: ROOF + 1.4, z: Z, hit: m => { t.hp = m.hp; t.obj.scale.setScalar(1.07); }, done: () => fell(ev, t) });
          if (t.mark) Object.assign(t.mark, { rx: ev.at + t.px, left: t.aim === undefined ? 1 : 1 - t.k }); t.obj.scale.setScalar(lerp(t.obj.scale.x, 1, ease(9, dt)));
          const to = t.aim === undefined ? sin(clock * 0.7 + t.i * 2) * 0.5 - PI / 2 : atan2(-(0 - Z), x + C.mid(t.aim) - wx); t.obj.rotation.y = lerp(t.obj.rotation.y, to, ease(6, dt));
          if (t.aim !== undefined) {
            t.k += dt / 1.05; B.warn(t.aim, min(1, t.k) * 0.5); const ax = wx + cos(t.obj.rotation.y) * 2.9, az = Z - sin(t.obj.rotation.y) * 2.9; if (R() < dt * 60) puff(ax, ROOF + 1.1, az, { spark: true, color: '#ffb04a', a: 0.3 + t.k * 0.5, b: 0.05, life: 0.18, vx: train.v, vy: 0 });
            if (t.k >= 1) { const i = min(t.aim, S.cars.length - 1), part = RIVAL.part[route()]; t.aim = undefined; voice('cannon', 'shot', 'mortar'); g.shake(0.25); boom(ax, ROOF + 1.2, az, 160, '#ff9a4a'); B.launch('fire', V(ax, ROOF + 1.1, az), i, { dur: 1.45, hits: 2, arc: 2.4, size: 0.95, land: i => { const c = S.cars[i]; g.harm((c ? c.max : S.max) * part, i, 'rival', c ? 0 : 0.06); play('hurt'); if (c && route() > 1 && R() < 0.4) C.ignite(i, 0.7); } }); }
          }
        }
        if (!ev.win && !ev.out && ev.t > ev.shot && alive.length) { ev.shot = ev.t + RIVAL.every[route()] * R(0.85, 1.15) * (alive.length > 1 ? 1 : 1.2); const free = alive.filter(t => t.aim === undefined); if (free.length) { const t = free[Math.floor(R(free.length))]; t.aim = S.cars.length ? Math.floor(R(S.cars.length)) : -1; t.k = 0; play('lock'); } }
        if (ev.win) {
          ev.win += dt; for (const [i, p] of ev.parts.entries()) { const k = clamp(ev.win - 0.25 - i * 0.22, 0, 1.6); if (k > 0 && !p.blown) { p.blown = true; g.shake(0.6); play(i % 2 ? 'explode' : 'ram'); boom(x + ev.at + p.position.x, 3, Z, 620, '#ff8a3a'); burst(x + ev.at + p.position.x, 2.6, Z, 24, { spark: true, color: '#ff9a4a', a: 0.7, b: 0.06, g: 7, vx: train.v * 0.7 }, 11); burst(x + ev.at + p.position.x, 2.6, Z, 9, { a: 1.2, b: 3.4, color: '#2a262f', vx: train.v * 0.5 }, 6); } p.rotation.x = -min(1.35, k * k * 1.5); p.position.z = -k * 3.2; p.position.y = 0.3 + max(0, sin(k * 2)) * 0.8 - k * 0.3; }
        }
        // Второй путь обрывается в тумане, а то, что было за ним, подъезжает ближе
        if ((ev.win > 2.4 || ev.out && ev.at > 70) && !ev.early) { sooner(); const n = min(ev.rails.count, max(1, Math.floor((x + 92 - ev.x + 40) / 12))); if (n < ev.rails.count) deadEnd(ev.x - 40 + n * 12 - 1.5); ev.rails.count = n; }
        if (ev.at > 120 || ev.at < -105 && (ev.win || ev.out)) finish();
        return ev.win || ev.out ? null : ev.t < 1.7 ? '' : L('Бей по башням и сбивай снаряды в воздухе!', 'Shoot the turrets and knock shells out of the air!');
      },
      // Пушки поезда помогают, но башню добивает машинист
      prey(ev, x) { let b = null, d = 24; for (const t of ev.towers) { if (!t.mark || t.mark.gone || t.hp <= 0) continue; const wx = train.x + ev.at + t.px, k = Math.hypot(wx - x, Z); if (k < d) { d = k; b = { type: 'mark', x: wx, y: ROOF + 0.6, z: Z, hp: 1, take: dmg => { const m = t.mark; if (!m || m.gone) return; const low = m.full * 0.12; t.hp = m.hp = max(min(m.hp, low), m.hp - dmg * RIVAL.guns); m.n = Math.ceil(m.hp / m.full * m.of); } }; } } return b; },
      view(ev, tall) { const x = train.x, q = max(0.85, g.tail() / 30); return ev.win > 1.6 ? null : tall ? [x + 9, 23, 10, x - 13 * q, 0.5, -4, 1.7] : [x + 1, 13.5, 21, x - 13 * q, 1.6, -4, 1.7]; },
      zone: (ev, x, z) => z < -3 && z > -13 && x > ev.x - 40 && x < ev.x + ev.len + 40,
      end(ev) { for (const t of ev.towers) if (t.mark) t.mark.gone = true; },
    };
    function fell(ev, t) {
      const x = train.x + ev.at + t.px; t.hp = 0; t.aim = undefined; g.shake(0.7); play('explode'); boom(x, ROOF + 1.6, Z, 460, '#ff9a4a'); burst(x, ROOF + 1, Z, 26, { spark: true, color: '#ff9a4a', a: 0.6, b: 0.05, g: 8, vx: train.v }, 9); burst(x, ROOF + 1, Z, 9, { color: '#3f3a4c', a: 0.8, b: 0.1, g: 11, vx: train.v }, 7); g.fly('scrap', 2, x, ROOF + 1.5, Z);
      if (ev.towers.some(t => t.hp > 0)) return; ev.win = 0.01; g.slow(0.35); g.fly('scrap', 4 + night(), x, ROOF + 1, Z); g.fly('crate', 1, x, ROOF + 2, Z); const n = g.earn(8 + night() * 2); big(L('Бронепоезд разбит!', 'Armoured train destroyed!'), '#ffc46b'); if (n) pop(L(`+${n} монет`, `+${n} coins`), train.x - 5.8, 8, 0, '#ffd84a'); play('coins'); play('horn');
    }
    return { stray, rocks, rival };
  };
})();
