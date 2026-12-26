// Особые ночи: звездопад, кровавая луна, гроза, северное сияние. Каждая меняет небо, свет и одно правило погони.
// main.js создаёт Nights(g). plan выбирает ночь, omen объявляет её на въезде в город, begin и step ведут погоню, paint красит небо.
window.Nights = g => {
  'use strict';
  const { T, L, R, V, scene, sky, train, clamp, lerp, ease, play, voice, pop, big, puff, burst, boom, tracer, halo, tag, cars, lords, ROOF, SLOTS, glowMat } = g;
  const { min, max, abs, sin, cos, hypot, PI } = Math, S = () => g.S(), route = () => Meta.index, tall = () => innerWidth < innerHeight;
  const tones = o => { for (const k in o) o[k] = new T.Color(o[k]); return o; };
  // foes: сколько тварей, run: их скорость, rate: скорострельность пушек, pay: плата за рассвет, moon и hemi: сколько остаётся света
  const KINDS = {
    stars: { name: L('Звездопад', 'Starfall'), rule: L('сбивай звёзды: в них детали', 'shoot the stars: they carry scrap'), color: '#ffe08a', moon: 1, hemi: 1.08,
      c: tones({ top: '#0c1140', low: '#5a62b8', fog: '#2b3268', moon: '#d8d0ff', hemi: '#9aa0e6', ridge: '#383f72' }) },
    blood: { name: L('Кровавая луна', 'Blood Moon'), rule: L('тварей больше, монет вдвое', 'more beasts, double coins'), color: '#ff6a58', foes: 1.3, run: 1.08, pay: 2, moon: 1.15, hemi: 1,
      c: tones({ top: '#2c0410', low: '#b8362a', fog: '#5a1a22', moon: '#ff9478', hemi: '#cc7c78', ridge: '#401320' }) },
    storm: { name: L('Гроза', 'Thunderstorm'), rule: L('перехвати молнию, и она ударит по стае', 'catch the lightning and it strikes the pack'), color: '#8fe0ff', moon: 0.62, hemi: 0.95,
      c: tones({ top: '#0a1019', low: '#40505f', fog: '#25313f', moon: '#a4bcd4', hemi: '#7c90a8', ridge: '#242e3b' }) },
    aurora: { name: L('Северное сияние', 'Northern Lights'), rule: L('пушки бьют чаще, но и тварей больше', 'your guns fire faster, but the pack is bigger'), color: '#7fffc8', foes: 1.45, rate: 1.7, shot: '#9fffe0', moon: 1, hemi: 1.12,
      c: tones({ top: '#061c2c', low: '#2f9a84', fog: '#1f4c54', moon: '#b8ffe8', hemi: '#8ad8c8', ridge: '#1f444a' }) },
  };
  const ALL = Object.keys(KINDS), POOL = [['stars', 'aurora'], ['aurora', 'stars', 'storm']], DEBUT = ['stars', 'aurora', 'blood', 'storm'], CHANCE = 0.72;
  const kind = () => KINDS[S().twist];

  // ---------- Какой будет ночь ----------
  // Первая и последняя ночь рейса обычные. В первой поездке по рейсу вторая ночь знакомит с новой, на первом рейсе третья остаётся обычной.
  function plan(first) {
    const s = S(), n = s.night, r = route(); s.twist = ''; if (first) { s.debut = g.debut(); s.lastTwist = ''; return; }
    if (n < 2 || g.bossNight(n)) return;
    if (s.debut && !r && n > 2) return;
    if (s.debut && n === 2 && DEBUT[r]) s.twist = DEBUT[r];
    else if (R() < CHANCE) { const from = (POOL[r] || ALL).filter(k => k !== s.lastTwist); s.twist = from[Math.floor(R(from.length))]; }
    if (s.twist) s.lastTwist = s.twist;
  }
  // Въезд в город: небо меняется, название и правило на экране
  function omen() { const k = kind(); if (!k) return; big(k.name, k.color, k.rule); voice('omen', 'golden'); if (S().twist === 'storm') thunder(0.6); }

  // ---------- Молния ----------
  let flash = 0, later = [];
  function thunder(k = 1) { flash = max(flash, k); voice('thunder', 'explode'); g.shake(0.35 * k); }
  function bolt(a, b, width = 5, color = '#d8f6ff') {
    const n = 8; let p = a; for (let i = 1; i <= n; i++) { const q = a.clone().lerp(b, i / n); if (i < n) q.add(V(R(-1.5, 1.5), R(-0.6, 0.6), R(-1.5, 1.5))); tracer(p, q, color, width, 0.24); if (i > 1 && i < n - 1 && R() < 0.35) tracer(q, q.clone().add(V(R(-4, 4), R(-4.5, -1.5), R(-4, 4))), color, width * 0.45, 0.16); p = q; }
  }
  // Перехваченная молния скачет по стае, ближние к вагону первыми
  function chain(x, from, most = 7) {
    const prey = g.foes().filter(f => f.hp > 0 && !f.gold && !f.plot && !f.ride && f.type !== 'boss' && f.born > 0.1).sort((a, b) => hypot(a.x - x, a.z) - hypot(b.x - x, b.z)).filter(f => hypot(f.x - x, f.z) < 34).slice(0, most); let p = from;
    prey.forEach((f, i) => { later.push({ t: 0.07 * i, go() { if (f.hp <= 0) return; const to = V(f.x, f.y + 1, f.z); bolt(i ? V(p.x, p.y, p.z) : from, to, 3.4, '#9fe8ff'); p = to; boom(to.x, 2, to.z, 260, '#9fe8ff'); burst(to.x, 1, to.z, 8, { spark: true, color: '#bff0ff', a: 0.45, b: 0.04, g: 5, vx: train.v * 0.7 }, 7); play('shot', 'tesla'); f.slow = 2; g.hurtFoe(f, 4.4 * g.tough(), true); } }); });
    return prey.length;
  }

  // ---------- Гроза: молния целит в вагон, кольцо над ним сбивают, и она бьёт по стае ----------
  // every: пауза между ударами, dur: сколько времени на кольцо, hits: сколько попаданий, part: какую долю вагона снимает удар
  const STORM = { first: 5.5, every: [6.4, 5.8, 5.2, 4.8, 4.5, 4.5], dur: [2.9, 2.7, 2.5, 2.4, 2.3, 2.3], hits: [3, 4, 4, 5, 5, 5], part: 0.17 };
  const sky0 = x => V(x - R(8, 16), 32, -R(12, 18)); // откуда бьёт: подальше от камеры, чтобы вблизи не было толстой полосы
  let st = null, stars = [];
  function aim() {
    const list = S().cars, live = list.map((c, i) => (c.loose ? -1 : i)).filter(i => i >= 0), rod = list.findIndex(c => c.kind === 'storm' && !c.loose), r = route();
    st.i = rod >= 0 ? rod : live.length ? live[Math.floor(R(live.length))] : -1; st.rod = rod >= 0; st.t = 0; st.n++; st.dur = STORM.dur[r]; play('lock'); voice('charge', 'steam');
    st.mark = lords.mark({ n: STORM.hits[r], size: 4.6, color: '#7fe6ff', spark: '#d8f6ff', y: ROOF + 3.2, z: 0, rx: cars.mid(st.i), done: caught });
    if (Meta.first('storm')) st.teach = 0.7;
  }
  function caught() {
    const x = train.x + cars.mid(st.i), at = V(x, ROOF + 3.2, 0); st.mark = null; st.next = STORM.every[route()] * R(0.85, 1.15); st.caught = (st.caught || 0) + 1;
    bolt(sky0(x), at, 5); thunder(1); boom(x, ROOF + 3, 0, 700, '#bff0ff'); burst(x, ROOF + 3, 0, 22, { spark: true, color: '#d8f6ff', a: 0.5, b: 0.04, g: 4, vx: train.v }, 10); g.slow(0.5);
    chain(x, at); pop(L('Перехватил!', 'Caught it!'), x, ROOF + 4.4, 0, '#9fe8ff');
  }
  function strike() {
    const i = st.i, s = S(), c = s.cars[i], x = train.x + cars.mid(i); st.mark.gone = true; st.mark = null; st.next = STORM.every[route()] * R(0.85, 1.15); bolt(sky0(x), V(x, ROOF + 0.3, 0), 5); thunder(1); boom(x, ROOF + 1, 0, 700, '#bff0ff');
    if (st.rod) { pop(L('Громоотвод!', 'Lightning rod!'), x, ROOF + 4, 0, '#9fe8ff'); chain(x, V(x, ROOF + 1.8, 0), 5); return; }
    g.harm((c ? c.max : s.max * 0.6) * STORM.part, i, 'storm'); cars.ignite(i, 0.8); train.shake = 1.4; g.red(0.6); play('hurt'); burst(x, ROOF + 0.5, 0, 26, { spark: true, color: '#d8f6ff', a: 0.55, b: 0.05, g: 8, vx: train.v * 0.8 }, 9);
    for (const j of [2 * i, 2 * i + 1]) { const m = g.slots()[j]; if (m) m.jam = max(m.jam || 0, 2.4); }
  }
  function storm(dt) {
    const s = S(); if (!st.mark) { if ((st.next -= dt) <= 0 && s.chase < g.CHASE - 3) aim(); return; }
    st.t += dt; const k = st.t / st.dur, x = train.x + cars.mid(st.i); Object.assign(st.mark, { rx: cars.mid(st.i), left: 1 - k }); lords.warn(st.i, k, '#3ab8ff');
    if (R() < dt * (14 + 40 * k)) { const a = V(x + R(-3.2, 3.2), ROOF + R(0, 0.6), R(-1.2, 1.2)); tracer(a, a.clone().add(V(R(-1.4, 1.4), R(0.6, 2.4), R(-1, 1))), '#9fe8ff', 1.4, 0.1); }
    if (st.teach > 0) { st.teach -= dt; g.slow(0.3); tag('teach', L('Держи палец на кольце', 'Press and hold the ring'), x, ROOF + 0.9, 0, '#ffe08a'); }
    if (k >= 1) strike();
  }

  // ---------- Звездопад: звёзды падают на стаю. Сбил в воздухе, получил детали; последняя, самая большая, несёт ящик ----------
  const STAR = { first: 4.6, every: 3.4, n: 7, hits: 3, dur: 3, last: { hits: 8, dur: 4.6 } };
  let starDef = null;
  function star(huge) {
    if (!starDef) { const k = window.Kit.make(); k.rock(0.62, '#fff6d0', { vary: 0 }); for (const [rx, rz] of [[0, 0], [PI, 0], [PI / 2, 0], [-PI / 2, 0], [0, PI / 2], [0, -PI / 2]]) k.cone(0.3, 1.5, 4, '#ffd45a', { x: -sin(rz) * 0.75, y: cos(rx) * cos(rz) * 0.75, z: sin(rx) * 0.75, rx, rz, vary: 0 }); starDef = k.build(); }
    const t = tall(), tail = g.tail(), side = R() < 0.5 ? 1 : -1, size = huge ? 1.9 : 1, o = new T.Group(), body = new T.Mesh(starDef, glowMat); o.add(body); body.scale.setScalar(size);
    // Летит с дальнего края экрана: на высоком экране это хвост, на широком левая сторона дороги
    const from = t ? [-tail - R(14, 22), 13, R(-5, 5)] : [R(-tail, 2), 13, -25], to = t ? [-R(3, tail * 0.7), 0.5, side * R(5, 7.5)] : [from[0] - R(2, 9), 0.5, R() < 0.6 ? -R(4.5, 8) : R(4.5, 7)];
    // У короткого поезда камера ближе: старт опускается, пока звезда на трети пути не окажется ниже строки сверху
    const at = k => [lerp(from[0], to[0], k), lerp(from[1], to[1], Math.pow(k, 1.25)), lerp(from[2], to[2], k)], spot = k => { const [x, y, z] = at(k); return g.toScreen(train.x + x, y, z); }, top = innerHeight * (t ? 0.13 : 0.17), high = k => { const p = spot(k); return p.ok && p.y <= top; };
    while (from[1] > 5 && high(0.3)) from[1] -= 0.5; const way = V(to[0] - from[0], to[1] - from[1], to[2] - from[2]).normalize();
    const glow = halo('#ffd24a', 9 * size, 0.9); o.add(glow); for (let i = 1; i < 6; i++) { const h = halo(i < 3 ? '#ffe08a' : '#ff9a4a', (5.4 - i * 0.7) * size, 0.6 - i * 0.09); h.position.copy(way).multiplyScalar(-i * 1.05 * size); o.add(h); }
    // Влетает из-за края за полсекунды, а кольцо и отсчёт начинаются, только когда звезду видно и она ниже строки сверху
    const seen = k => { const p = spot(k); return p.ok && p.x > 26 && p.x < innerWidth - 26 && p.y > top && p.y < innerHeight * 0.92; }; let k0 = 0; while (k0 < 0.62 && !seen(k0)) k0 += 0.02;
    scene.add(o); const q = { o, body, from, to, at, k0, t: k0 ? -0.5 : 0, k: 0, huge, dur: huge ? STAR.last.dur : STAR.dur, size, mark: null }; stars.push(q); fly(q, 0); voice('starFall', huge ? 'golden' : 'ghost');
    if (huge) big(L('Большая звезда!', 'The great star!'), '#ffe08a'); return q;
  }
  function broke(q) {
    const { x, y, z } = q.o.position; q.dead = true; st.hit = (st.hit || 0) + 1; g.shake(q.huge ? 0.6 : 0.25); play('explode'); voice('starHit', 'merge'); boom(x, y, z, q.huge ? 900 : 420, '#ffe08a'); burst(x, y, z, q.huge ? 50 : 26, { spark: true, color: '#ffe08a', a: 0.55, b: 0.05, g: 6, vx: train.v * 0.8 }, q.huge ? 13 : 9);
    if (q.huge) { g.fly('crate', 1, x, y, z); g.fly('scrap', 4, x, y, z); big(L('Ящик со звезды!', 'A crate from the star!'), '#ffe08a'); } else { S().scrap += 2; pop('+2 ⚙', x, y + 1, z, '#ffe08a'); }
  }
  // Долетела до земли: взрыв посреди стаи
  function landed(q) {
    const x = q.o.position.x, z = q.o.position.z, r = q.huge ? 8 : 5.5; q.dead = q.mark.gone = true; g.shake(q.huge ? 0.7 : 0.3); play('explode'); boom(x, 1.5, z, q.huge ? 700 : 320, '#ffb04a'); burst(x, 0.6, z, 20, { spark: true, color: '#ffc45a', a: 0.6, b: 0.05, g: 7 }, 10); burst(x, 0.5, z, 7, { a: 0.8, b: 2.6, color: '#55627e' }, 6);
    g.blow(x, z, () => { for (const f of g.foes()) if (f.hp > 0 && f.type !== 'boss' && !f.gold && !f.plot && hypot(f.x - x, f.z - z) < r) g.hurtFoe(f, 3.4 * g.tough()); });
  }
  function rain(dt) {
    if (st.n < STAR.n && (st.next -= dt) <= 0 && S().chase < g.CHASE - 5) { st.n++; st.next = STAR.every * R(0.85, 1.15) + (st.n === STAR.n - 1 ? 0.8 : 0); star(st.n === STAR.n); }
  }
  function fly(q, dt) {
    q.t += dt; q.k = q.t < 0 ? lerp(max(0, q.k0 - 0.24), q.k0, 1 + q.t / 0.5) : min(1, lerp(q.k0, 1, q.t / q.dur)); const [rx, y, z] = q.at(q.k); q.o.position.set(train.x + rx, y, z); q.body.rotation.x += dt * 3; q.body.rotation.y += dt * 4;
    if (q.t >= 0 && !q.mark) q.mark = lords.mark({ n: q.huge ? STAR.last.hits : STAR.hits, size: 3.5 * (q.huge ? 1.5 : 1), color: '#ffe08a', spark: '#fff0b0', done: () => broke(q) });
    if (q.mark) Object.assign(q.mark, { rx, y, z, left: 1 - q.t / q.dur }); return [rx, y, z];
  }
  function moveStars(dt) {
    for (const q of stars) {
      const [rx, y, z] = fly(q, dt);
      if (R() < dt * 60) puff(train.x + rx + R(-0.4, 0.4), y + R(-0.4, 0.4), z + R(-0.4, 0.4), { spark: true, color: R() < 0.5 ? '#ffe08a' : '#ffb04a', a: 0.42 * q.size, b: 0.04, vx: train.v * 0.86, vy: R(-0.5, 1), life: 0.6 });
      if (!q.dead && q.t >= q.dur) landed(q);
    }
    for (const q of stars) if (q.dead) scene.remove(q.o); stars = stars.filter(q => !q.dead);
  }

  // ---------- Ход погони ----------
  function stop() { for (const q of stars) { scene.remove(q.o); if (q.mark) q.mark.gone = true; if (st) burst(q.o.position.x, q.o.position.y, q.o.position.z, 12, { spark: true, color: '#ffe08a', a: 0.4, b: 0.04, g: 5, vx: train.v }, 6); } stars = []; if (st && st.mark) st.mark.gone = true; st = null; later = []; }
  function begin() {
    const s = S(), k = kind(); stop(); if (!k) return; st = { kind: s.twist, n: 0, next: s.twist === 'storm' ? STORM.first : STAR.first }; if (s.twist === 'stars') s.golden = true; big(k.name, k.color, s.left ? L('Спутник остался в городе', 'Your companion was left behind') : k.rule); voice(s.twist === 'blood' ? 'howl' : 'omen', s.twist === 'blood' ? 'boss' : 'golden');
  }
  function step(dt) {
    for (const e of later) if ((e.t -= dt) <= 0) { e.done = true; e.go(); } later = later.filter(e => !e.done); if (!st) return;
    if (st.kind === 'storm') storm(dt); if (st.kind === 'stars') { rain(dt); moveStars(dt); }
    if (st.kind === 'aurora' && R() < dt * 16) { const live = g.slots().map((m, i) => (m ? i : -1)).filter(i => i >= 0); if (live.length) { const x = train.x + SLOTS[live[Math.floor(R(live.length))]]; puff(x + R(-0.7, 0.7), ROOF + R(0.4, 1.6), R(-0.7, 0.7), { spark: true, color: R() < 0.6 ? '#7fffc8' : '#c89aff', a: 0.3, b: 0.03, vx: train.v, vy: R(1.5, 3.5), life: 0.6 }); } }
  }
  function hint() {
    if (!st) return ''; const t = S().chase;
    if (st.kind === 'storm') return st.mark ? (st.rod ? L('Грозовой вагон ловит молнии сам', 'Your Storm Car catches lightning by itself') : L('Молния целит в вагон! Держи палец на кольце', 'Lightning is aiming at a wagon! Hold on the ring')) : '';
    if (st.kind === 'stars' && stars.length) return stars.some(q => q.huge) ? L('В большой звезде ящик с оружием. Сбей её!', 'The great star holds a weapon crate. Shoot it down!') : (st.n < 4 ? L('Сбей звезду, пока она в воздухе', 'Shoot the star while it is in the air') : '');
    return t > 2.4 && t < 7 ? { blood: L('Кровавая луна: за этот рассвет заплатят вдвое', 'Blood Moon: this dawn pays double'), aurora: L('Сияние заряжает пушки!', 'The lights are charging your guns!') }[st.kind] || '' : '';
  }

  // ---------- Небо и свет ----------
  // Занавеси сияния: ленты за горами, видны в кадрах, где камера смотрит на небо
  const veil = [[-2.5, 1.7, 236, 34, 96, '#4affb0', '#9a6aff'], [-2.2, 1.3, 250, 52, 84, '#3af0d0', '#c86aff'], [-2.8, 1.5, 262, 70, 74, '#8affa0', '#6a7aff']].map(([a0, span, r, low, high, c1, c2], n) => {
    const N = 72, geo = new T.PlaneGeometry(1, 1, N, 1), p = geo.attributes.position; for (let i = 0; i <= N; i++) for (let j = 0; j < 2; j++) { const u = i / N, a = a0 + u * span, q = r + sin(u * 11 + n) * 9; p.setXYZ(j * (N + 1) + i, cos(a) * q, low + sin(u * 7 + n * 2) * 8 + sin(u * 19 + n) * 6 + (j ? 0 : high), sin(a) * q); }
    const m = new T.Mesh(geo, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false, uniforms: { t: { value: 0 }, a: { value: 0 }, c1: { value: new T.Color(c1) }, c2: { value: new T.Color(c2) } },
      vertexShader: 'varying vec2 p; void main(){ p = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: 'uniform float t, a; uniform vec3 c1, c2; varying vec2 p; void main(){ float w = sin(p.x * 21. + sin(p.x * 9. + t * .5) * 2.4 + t * .35) * .5 + .5, s = sin(p.x * 150. + sin(p.x * 23. - t * .8) * 5. + t * 1.4) * .5 + .5; float v = p.y, k = pow(1. - v, 1.5) * smoothstep(0., .07, v) * (.25 + .75 * w) * (.45 + .55 * s) * smoothstep(0., .12, p.x) * smoothstep(1., .88, p.x); gl_FragColor = vec4(mix(c1, c2, smoothstep(.08, .75, v)), k * a);\n#include <colorspace_fragment>\n}' }));
    m.frustumCulled = false; m.visible = false; m.renderOrder = 1; sky.add(m); return m;
  });
  // Дождь: косые струи вокруг камеры, наклон зависит от скорости поезда
  const DROPS = 420, drops = Array.from({ length: DROPS }, () => [R(80), R(27), R(62), R(0.85, 1.25)]), rainGeo = new T.BufferGeometry(); rainGeo.setAttribute('position', new T.BufferAttribute(new Float32Array(DROPS * 6), 3));
  const shower = new T.LineSegments(rainGeo, new T.LineBasicMaterial({ color: '#b4d6ff', transparent: true, opacity: 0, depthWrite: false, fog: false })); shower.frustumCulled = false; shower.visible = false; scene.add(shower);
  function pour(a) {
    shower.visible = a > 0.02; if (!shower.visible) return; shower.material.opacity = 0.62 * a;
    const p = rainGeo.attributes.position.array, cx = g.look().x + 4, cz = g.look().z - 6, t = g.clock(), lean = (5 + train.v) * 0.045, wrap = (v, c, w) => c + ((((v - c) % w) + w * 1.5) % w) - w / 2;
    drops.forEach(([x, y, z, k], i) => { const h = 27 - ((y + t * 31 * k) % 27), wx = wrap(x - t * 5 * k, cx, 80), wz = wrap(z, cz, 62), j = i * 6; p[j] = wx; p[j + 1] = h; p[j + 2] = wz; p[j + 3] = wx + lean; p[j + 4] = h + 1.25 * k; p[j + 5] = wz; }); rainGeo.attributes.position.needsUpdate = true;
  }
  const RED = new T.Color('#e8260f'), WHITE = new T.Color('#cfe8ff'), DISC = new T.Color('#dcebff'), WAVE = [new T.Color('#6dffc0'), new T.Color('#b48aff')], tmp = new T.Color();
  let amount = 0, look = null, far = 2, damp = 0, heard = 0; // damp: обычный дождик, без грозы: в топях всегда, в лесу через ночь-другую
  const drizzle = s => (document.body.classList.contains('depot') ? 0 : s.loc === 'swamp' ? 0.4 : s.loc === 'forest' && (s.night * 7 + Meta.index * 3) % 5 < 2 ? 0.5 : 0);
  // k: насколько уже рассвело. Зовётся после того, как main.js поставил обычные цвета местности.
  function paint(dt, k) {
    const s = S(), own = kind(), mode = g.mode(), to = own && ['arrive', 'raid', 'chase', 'dawn', 'lost'].includes(mode) ? 1 : 0, li = g.light; if (to) look = own;
    amount = lerp(amount, to, ease(to ? 1.3 : 1.8, dt)); if (!to && amount < 0.01) { amount = 0; look = null; } flash = max(0, flash - dt * 3.2);
    const a = look ? amount * (1 - k) * (mode === 'raid' ? 0.72 : 1) : 0, // в городе слабее: дома и добыча должны быть видны
      is = id => (look === KINDS[id] ? a : 0), t = g.clock(); li.moonDisc.material.color.copy(DISC); li.moonDisc.material.opacity = 0.9; li.moonCore.visible = true;
    if (a > 0) {
      for (const [key, c] of [['top', li.top], ['low', li.low], ['fog', li.fog], ['moon', li.moon.color], ['hemi', li.hemi.color], ['ridge', li.ridge]]) c.lerp(look.c[key], a * 0.92); li.moon.intensity *= lerp(1, look.moon, a); li.hemi.intensity *= lerp(1, look.hemi, a);
      if (is('aurora')) { tmp.copy(WAVE[0]).lerp(WAVE[1], 0.5 + 0.5 * sin(t * 0.7)); li.hemi.color.lerp(tmp, 0.42 * a); li.fog.lerp(tmp, 0.1 * a); }
      if (is('storm')) { li.moonDisc.material.opacity = 0.9 * (1 - a); li.moonCore.visible = a < 0.5; li.stars.opacity *= 1 - a; }
      // Зарницы вдали, пока поезд стоит в городе
      if (is('storm') > 0.4 && mode === 'raid' && dt && (far -= dt) <= 0) { far = R(5, 10); thunder(0.45); }
      if (is('stars') && dt && R() < dt * 2.4 && mode !== 'raid') { const c = g.look(), q = V(c.x + R(-190, 40), R(60, 120), c.z - R(170, 210)); tracer(q, q.clone().add(V(-R(12, 22), -R(7, 12), 0)), '#fff0c0', 14, 0.5); }
      if (is('stars') && dt && R() < dt * 7 && mode === 'raid') puff(g.look().x + R(-14, 14), R(8, 13), g.look().z + R(-16, 8), { spark: true, color: '#ffe9b0', a: 0.24, b: 0.05, vx: -1.5, vy: -R(3, 5), life: 1.8 });
    }
    const red = is('blood'); li.moonCore.scale.setScalar(1 + red * 1.7); li.moonDisc.scale.setScalar(78 * (1 + red * 1.1)); if (red) { li.moonCore.material.color.lerp(RED, red); li.moonDisc.material.color.lerp(RED, red); li.moonDisc.material.opacity = 0.9 - red * 0.35; }
    veil.forEach((m, i) => { const u = m.material.uniforms; u.a.value = is('aurora') * 0.95; u.t.value = t + i * 7; m.visible = u.a.value > 0.02; }); damp = lerp(damp, drizzle(s) * (1 - k), ease(0.8, dt)); const wet = max(is('storm'), damp); pour(wet); if (abs(wet - heard) > 0.02 || (!wet && heard)) { heard = wet; if (window.Sound && window.Sound.rain) window.Sound.rain(wet); }
    if (flash > 0.01) { const f = flash * (0.75 + 0.25 * sin(t * 70)); li.hemi.intensity += f * 2.6; li.moon.intensity += f * 1.6; for (const c of [li.top, li.low, li.fog]) c.lerp(WHITE, f * 0.42); }
  }
  // Начало погони: камера на миг показывает небо над поездом
  const LOOK = 2.1;
  const view = (t, x) => (!st || S().chase > LOOK ? null : t ? [x + 13, 5, 17, x - 9, 7.1, -9, 5] : [x + 13, 3, 16, x - 9, 6.8, -9, 5]);

  return { get rain() { return max(damp, st && st.kind === 'storm' ? amount : 0); },
    KINDS, STORM, STAR, plan, omen, begin, step, stop, hint, paint, view, star, get st() { return st; }, get stars() { return stars; }, get on() { return st ? st.kind : ''; }, get amount() { return amount; }, get lift() { return look ? amount * 3 : 0; }, // lift: насколько поднять взгляд на въезде, чтобы было видно небо
    get name() { const k = kind(); return k ? k.name : ''; }, get color() { const k = kind(); return k ? k.color : ''; },
    get foes() { return (st && KINDS[st.kind].foes) || 1; }, get run() { return (st && KINDS[st.kind].run) || 1; }, get rate() { return (st && KINDS[st.kind].rate) || 1; }, get shot() { return (st && KINDS[st.kind].shot) || ''; }, get pay() { const k = kind(); return (k && k.pay) || 1; },
    reset() { stop(); amount = flash = 0; look = null; plan(true); },
    // Вагон i выпал из состава: удар перенацеливается
    shift(i) { if (!st || !st.mark || st.i === undefined || st.i < i) return; st.i = st.i === i ? min(i, S().cars.length - 1) : st.i - 1; if (st.rod && !(S().cars[st.i] && S().cars[st.i].kind === 'storm')) st.rod = false; },
  };
};
