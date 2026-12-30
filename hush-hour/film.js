// Короткие сцены на движке игры: начало в фургоне, дорога в Город, финал после банка, поимка. Любую можно пропустить одной кнопкой, целиком каждая идёт один раз.
(function () {
  'use strict';
  const T = window.THREE, X = 15, Z = 10, PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = k => k * k * (3 - 2 * k), $ = id => document.getElementById(id);
  // Кадр: sec — длина; a, b — откуда и куда едет камера [x, y, z, куда смотрит x, y, z, угол обзора]; who — поза вора; map, pig, rain — что видно в кадре; big — крупная надпись; snd — звук в начале.
  const SIT = { x: X + 0.35, z: Z + 0.82, a: 0, speed: 0, sit: true, dangle: true, y: 0.22 }, DESK = { x: X - 0.3, z: Z - 0.27, a: PI + 0.25, speed: 0, sit: true, mood: 'focus', y: 0.42 };
  const SETS = {
    intro: { at: 'base', shots: [
      { sec: 4.4, who: DESK, a: [X + 1.5, 9.5, Z + 15, X + 3.4, 15.5, -70, 40], b: [X - 1.2, 2.5, Z + 11.5, X - 1, 1.7, Z, 40] },
      { sec: 3.4, who: DESK, map: 1, a: [X + 1.7, 2.1, Z + 4.4, X - 0.1, 1.55, Z - 0.5, 34], b: [X + 0.95, 1.95, Z + 2.5, X + 0.15, 1.62, Z - 0.6, 34] },
      { sec: 5, who: DESK, map: 1, pins: true, a: [X + 1.05, 1.97, Z + 0.72, X + 1.02, 1.89, Z - 0.8, 40], b: [X + 1.1, 1.95, Z + 0.44, X + 1.08, 1.87, Z - 0.8, 40], snd: 'map' },
      { sec: 3.2, who: { ...SIT, mood: 'smug' }, big: true, a: [X + 1.5, 1.7, Z + 4.6, X + 0.35, 1.28, Z + 0.7, 34], b: [X + 0.75, 1.62, Z + 3.7, X + 0.35, 1.24, Z + 0.7, 34], snd: 'stamp' } ] },
    city: { at: 'house', shots: [
      { sec: 4.2, a: [-1, 7.5, 34, 6, 2, 14, 38], b: [10, 6, 33, 15, 1.6, 15, 38], snd: 'engine' },
      { sec: 3.4, who: { a: 2.6, mood: 'focus' }, a: [21, 4.6, 31, 15.5, 1, 22.5, 34], b: [18.2, 3.8, 29.6, 15, 1.1, 22, 34] },
      { sec: 3, who: { a: PI, mood: 'smug' }, big: true, a: [16.5, 7.5, 31, 16.5, 1.4, 15, 34], b: [16.5, 6.2, 26.5, 16.5, 1.8, 15, 34], snd: 'spot' } ] },
    final: { at: 'base', shots: [
      { sec: 3.6, pig: true, who: { ...SIT, mood: 'happy' }, dawn: 0.15, a: [X + 2.6, 1.75, Z + 2.1, X + 1.36, 1.12, Z + 0.5, 30], b: [X + 1.0, 1.55, Z + 2.5, X + 1.36, 1.14, Z + 0.5, 30], snd: 'finale' },
      { sec: 4.2, pig: true, rain: true, who: { ...SIT, mood: 'happy', cheer: true }, dawn: 0.35, a: [X + 0.7, 1.9, Z + 5.6, X + 0.75, 1.45, Z + 0.6, 36], b: [X + 0.75, 1.8, Z + 4.4, X + 0.8, 1.5, Z + 0.6, 36], snd: 'jingle' },
      { sec: 2.8, pig: true, rain: true, dawn: 0.5, who: { ...SIT, mood: 'happy' }, a: [X - 3.4, 3.1, Z + 3.6, X - 1.5, 2.8, Z + 0.35, 30], b: [X - 2.7, 3.05, Z + 3, X - 1.5, 2.82, Z + 0.35, 30], snd: 'meow' },
      { sec: 7.5, pig: true, rain: true, big: true, top: true, dawn: 1, who: { ...SIT, mood: 'happy', cheer: true }, a: [X + 0.6, 2, Z + 5.4, X + 0.6, 2.05, Z, 38], b: [X + 0.1, 2.9, Z + 11.5, X + 0.1, 3.5, Z, 42] } ] },
    // Поимка: место вора неизвестно заранее, поэтому камера считается от него. near — рядом с вором, car — у полицейской машины.
    bust: { at: 'house', shots: [{ sec: 1.8, near: true, who: { a: 0, pose: 'up', mood: 'hurt' }, snd: 'notice' }, { sec: 2.1, big: true, who: { x: 17.6, z: 25.2, a: 0.35, pose: 'up', mood: 'wary', speed: 0 }, a: [11.5, 4.2, 34.5, 18.6, 1, 25, 32], b: [13.6, 3.6, 33, 18.9, 1, 25, 32], snd: 'door' }] },
    caught: { at: 'house', shots: [{ sec: 1.5, near: true, big: true, who: { a: 0, pose: 'up', mood: 'hurt' }, snd: 'notice' }] },
  };
  const F = window.Film = { on: null, who: null };
  // Карта города: бумага, улицы, река, десять булавок и нитка от окраины к банку.
  const PINS = [[118, 560], [214, 430], [150, 292], [286, 204], [430, 300], [548, 196], [600, 352], [716, 250], [790, 420], [896, 300]];
  function paper() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 680; const g = c.getContext('2d'); let s = 77; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
    g.fillStyle = '#e8d6ac'; g.fillRect(0, 0, 1024, 680); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${120 + r() * 60 | 0},${90 + r() * 40 | 0},50,${r() * 0.06})`; g.beginPath(); g.arc(r() * 1024, r() * 680, 4 + r() * 34, 0, 7); g.fill(); }
    // кварталы: слева редкие дома, справа плотный центр
    for (let y = 26; y < 660; y += 58) for (let x = 24; x < 1010; x += 66) { const city = x > 370, park = !city && r() < 0.3 || city && r() < 0.08; if (Math.abs(y - (330 + Math.sin(x / 150) * 90 - 250 + x * 0.42)) < 40) continue; g.fillStyle = park ? '#a9bd7c' : city ? ['#c9a877', '#bd9668', '#d3b485'][r() * 3 | 0] : '#dcc692'; g.fillRect(x, y, 52, 44); if (park) { for (let i = 0; i < 6; i++) { g.fillStyle = '#7f9a58'; g.beginPath(); g.arc(x + 8 + r() * 36, y + 8 + r() * 28, 4 + r() * 4, 0, 7); g.fill(); } continue; } const n = city ? 4 : 2; for (let i = 0; i < n; i++) { g.fillStyle = city ? '#8d6a48' : '#b8704f'; const w = city ? 20 : 15, h = city ? 16 : 12, bx = x + 4 + (i % 2) * 25, by = y + 4 + (i >> 1) * 20; g.fillStyle = 'rgba(70,45,25,.25)'; g.fillRect(bx + 3, by + 3, w, h); g.fillStyle = city ? ['#a07850', '#94694a', '#ad8559'][r() * 3 | 0] : '#c47a55'; g.fillRect(bx, by, w, h); } }
    const river = w => { g.lineWidth = w; g.beginPath(); for (let x = -10; x <= 1040; x += 20) g.lineTo(x, 80 + Math.sin(x / 150) * 90 + x * 0.42); g.stroke(); }; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#7ba6b0'; river(44); g.strokeStyle = '#94c0c6'; river(34); g.strokeStyle = 'rgba(255,255,255,.35)'; river(3);
    for (const [a, b, d, e] of [[0, 480, 1024, 470], [330, 0, 370, 680], [660, 0, 690, 680]]) { g.strokeStyle = '#a58a5c'; g.lineWidth = 15; g.beginPath(); g.moveTo(a, b); g.lineTo(d, e); g.stroke(); g.strokeStyle = '#f5e8c6'; g.lineWidth = 11; g.stroke(); }
    g.strokeStyle = 'rgba(110,75,40,.35)'; g.lineWidth = 2; for (const x of [341, 683]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 680); g.stroke(); } const v = g.createRadialGradient(512, 340, 260, 512, 340, 640); v.addColorStop(0, 'rgba(60,35,15,0)'); v.addColorStop(1, 'rgba(60,35,15,.5)'); g.fillStyle = v; g.fillRect(0, 0, 1024, 680); return c;
  }
  function pinned(M, k) { // k — сколько булавок уже воткнуто, дробная часть — как далеко протянута нитка
    const g = M.g, n = Math.floor(k); g.drawImage(M.back, 0, 0); g.strokeStyle = '#c8362b'; g.lineWidth = 5; g.beginPath(); for (let i = 0; i < Math.min(n, 10); i++) g.lineTo(...PINS[i]); if (n > 0 && n < 10) { const a = PINS[n - 1], b = PINS[n], q = k - n; g.lineTo(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q); } g.stroke();
    for (let i = 0; i < Math.min(n, 10); i++) { const [x, y] = PINS[i], last = i === 9, R = (last ? 40 : 25) * (i === n - 1 && n < 10 ? 1 + 0.35 * (1 - (k - n)) : 1); g.fillStyle = 'rgba(50,25,10,.35)'; g.beginPath(); g.arc(x + 5, y + 7, R, 0, 7); g.fill(); g.fillStyle = last ? '#f2b23e' : i > 3 ? '#7a55d8' : '#d8433a'; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.lineWidth = 4; g.strokeStyle = '#fff4d8'; g.stroke(); g.fillStyle = '#fff'; g.font = `900 ${last ? 46 : 30}px system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(last ? '$' : i + 1, x, y + 2); }
    M.tex.needsUpdate = true;
  }
  // Вещи сцены появляются один раз и живут в сцене меню невидимыми.
  function props(B) {
    if (B.film) return B.film; const s = B.scene, RR = window.Rich, own = RR.on && RR.has('v_body'), mat = () => (own ? RR.mat() : window.Paint.lit()), P = B.film = {};
    { const back = paper(), c = document.createElement('canvas'); c.width = 1024; c.height = 680; const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4; P.map = { back, g: c.getContext('2d'), tex }; const m = P.sheet = new T.Mesh(new T.PlaneGeometry(1.14, 0.757), new T.MeshBasicMaterial({ map: tex, color: new T.Color(0.86, 0.8, 0.72) })); m.position.set(X + 1.04, 1.93, Z - 0.735); s.add(m); pinned(P.map, 0); }
    P.pig = new T.Mesh(window.Models.loot('pigold'), mat()); P.pig.castShadow = true; P.pig.position.set(X + 1.36, 0.72, Z + 0.5); P.pig.scale.setScalar(1.5); s.add(P.pig);
    P.rain = new T.InstancedMesh(window.Models.loot('bigcoin'), mat(), 150); P.rain.frustumCulled = false; P.rain.castShadow = true; P.drop = Array.from({ length: 150 }, () => ({ x: X + 0.4 + (Math.random() - 0.5) * 9, z: Z + 1.75 + Math.random() * 2.3, y: 2 + Math.random() * 11, v: 0, r: Math.random() * 6, w: 2 + Math.random() * 5 })); s.add(P.rain); return P;
  }
  const m4 = new T.Matrix4(), q4 = new T.Quaternion(), eu = new T.Euler(), v3 = new T.Vector3(), one = new T.Vector3();
  function rain(P, dt) { P.drop.forEach((d, i) => { d.v = Math.max(-3.4, d.v - 5.5 * dt); d.y += d.v * dt; if (d.y < 0.03) { d.y = 0.03; if (d.v < -1.4) d.v *= -0.34; else { d.v = 0; d.rest = (d.rest || 0) + dt; if (d.rest > 0.5 + (i % 7) * 0.3) { d.rest = 0; d.y = 5 + Math.random() * 6; } } } const fly = d.y > 0.05 ? 1 : 0; d.r += d.w * dt * fly; m4.compose(v3.set(d.x, d.y, d.z), q4.setFromEuler(eu.set(fly ? d.r : 0, d.r * 0.7, fly ? d.r * 0.4 : 0)), one.setScalar(1.15)); P.rain.setMatrixAt(i, m4); }); P.rain.instanceMatrix.needsUpdate = true; }
  function hide(B) { const P = B && B.film; if (P) P.sheet.visible = P.pig.visible = P.rain.visible = false; }

  // text — надписи по кадрам, done — что делать после, sound — чем играть.
  F.start = (view, id, text, done, sound) => { const set = SETS[id]; if (!set || F.on) return false; F.on = { id, set, view, text: text || [], done, sound, i: -1, t: 0, all: 0 }; $('film').className = 'on ' + id; $('filmD').style.opacity = 0; next(); return true; };
  function next() {
    const O = F.on, s = O.set.shots[++O.i]; if (!s) { end(); return; } O.t = 0; O.s = s; F.who = s.who || null; const V = O.view, B = V.base, me = O.set.at === 'base' ? B.me : V.me; me.seenPos = null; if (O.set.at === 'base') { const P = props(B); P.sheet.visible = !!s.map; P.pig.visible = !!s.pig; P.rain.visible = !!s.rain; if (s.map && !s.pins) pinned(P.map, 0); O.pin = 0; }
    if (s.near) { const p = V.me, x = p.wx === undefined ? p.px : p.wx, y = p.wy || 0, z = p.pz; s.a = [x + 1.5, y + 5.4, z + 5.8, x, y + 0.95, z, 34]; s.b = [x + 0.5, y + 4.1, z + 4.7, x, y + 1.05, z, 34]; }
    const w = $('filmT'); w.className = ''; void w.offsetWidth; w.innerHTML = O.text[O.i] || ''; w.className = 'go' + (s.big ? ' ttl' : '') + (s.top ? ' hi' : ''); if (s.snd && O.sound) O.sound(s.snd);
  }
  function end() { const O = F.on; if (!O) return; F.on = null; F.who = null; hide(O.view.base); $('film').className = ''; const me = O.set.at === 'base' ? O.view.base.me : O.view.me; if (me) me.seenPos = null; if (O.set.at === 'house') { O.view.cam.fov = 34; O.view.cam.updateProjectionMatrix(); } if (O.done) O.done(); }
  F.skip = () => { if (F.on && F.on.all > 0.35) end(); };
  F.tick = dt => {
    const O = F.on; if (!O) return false; O.t += dt; O.all += dt; const s = O.s, P = O.view.base && O.view.base.film; if (O.t >= s.sec) { next(); return !!F.on; }
    if (s.pins && P) { const k = Math.min(10.2, O.t / s.sec * 12.5); if (Math.floor(k) > O.pin && O.pin < 10) { O.pin = Math.floor(k); if (O.sound) O.sound(O.pin === 10 ? 'spot' : 'dialtick'); } pinned(P.map, k); }
    if (s.pig && P) P.pig.rotation.y = -0.5 + 0.3 * Math.sin(O.all * 0.9); if (s.rain && P) rain(P, dt); if (s.dawn !== undefined) { const e = $('filmD'), now = +e.style.opacity || 0; e.style.opacity = (now + (s.dawn - now) * (1 - Math.exp(-1.1 * dt))).toFixed(3); } return true;
  };
  // Камера сцены ставится последней, поверх обычной.
  F.shoot = (cam, asp) => { const O = F.on; if (!O || !O.s.a) return; const s = O.s, k = ease(clamp(O.t / s.sec, 0, 1)), q = s.a.map((v, i) => v + (s.b[i] - v) * k); cam.position.set(q[0] + Math.sin(O.all * 0.7) * 0.03, q[1] + Math.sin(O.all * 0.9) * 0.025, q[2]); cam.fov = Math.min(82, 2 * Math.atan(Math.tan(q[6] * PI / 360) * Math.max(1, (s.near ? 0.9 : 1.2) / asp)) * 180 / PI); cam.lookAt(q[3], q[4], q[5]); cam.updateProjectionMatrix(); };
  F.total = id => SETS[id].shots.reduce((a, s) => a + s.sec, 0);
})();
