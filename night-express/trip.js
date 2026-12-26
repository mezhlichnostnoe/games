// События в пути: попутчик, поезд-призрак, горящий мост, торговец. main.js создаёт Trip(g) и зовёт plan, step, animate, end.
window.Trip = g => {
  'use strict';
  const { T, M, L, R, V, scene, train, clamp, lerp, ease, play, voice, pop, big, puff, burst, boom, model, mesh, puppet, halo, tag, road, solidMat, CAR_X, ROOF } = g;
  const { min, max, abs, sin, cos, atan2, PI } = Math;
  const HOLE = 40, PARTS = 8; // мост: длина, пролёты
  // Манометр по рейсам. need: сколько секунд держать стрелку в зелёном, wide: ширина зелёного, pace: как быстро он ходит
  const STEAM = { need: [3.4, 5.2, 5.2, 5.1, 5.5, 5.5], wide: [0.36, 0.27, 0.25, 0.24, 0.215, 0.215], pace: [0.75, 1.15, 1.22, 1.3, 1.45, 1.5], part: 0.6 };
  let ev = null, last = ''; const gauge = window.Gauge(L);

  // Дыра в земле под мостом: материалы земли, насыпи и рельсов не рисуются между x и y.
  const hole = { value: new T.Vector2(1, 0) }, fallen = { value: new T.Vector2(1, 0) };
  function cut(mat, range) {
    const was = mat.onBeforeCompile;
    mat.onBeforeCompile = s => {
      was(s); s.uniforms.cutX = range;
      s.vertexShader = 'varying float vCutX;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCutX = (modelMatrix * vec4(position, 1.)).x;');
      s.fragmentShader = 'uniform vec2 cutX;\nvarying float vCutX;\n' + s.fragmentShader.replace('void main() {', 'void main() {\nif (vCutX > cutX.x && vCutX < cutX.y) discard;');
    };
  }
  cut(g.groundMat, hole); cut(g.bedMat, hole); cut(g.railMat, fallen);

  // Кто подсел. gunner стреляет с крыши, fixer чинит в погоне, stoker даёт уголь.
  const ROLES = {
    gunner: { name: L('Стрелок', 'Gunner'), does: L('стреляет с крыши', 'shoots from the roof'), color: '#ffd070' },
    fixer: { name: L('Механик', 'Mechanic'), does: L('чинит поезд на ходу', 'repairs the train on the move'), color: '#7fe0c0' },
    stoker: { name: L('Кочегар', 'Stoker'), does: L('+2 угля сейчас и +1 каждую ночь', '+2 coal now and +1 every night'), color: '#ff9a4a' },
  };
  const defs = {}, def = (k, make) => defs[k] || (defs[k] = make());
  // Сначала те, чей дом в депо ещё пуст
  function pickRole(have) { const free = Object.keys(ROLES).filter(r => !have.includes(r)), lost = free.filter(r => !Meta.save.home[r]), from = lost.length ? lost : free.length ? free : Object.keys(ROLES); return from[Math.floor(R(from.length))]; }
  // Кто подсел и зачем его везти. left: сколько секунд ещё показывать
  const about = (role, left) => left > 3 || Meta.save.home[role] ? `${ROLES[role].name}: ${ROLES[role].does}. ${L(`+${g.fare()} монет за каждый рассвет`, `+${g.fare()} coins every dawn`)}` : L('Довези до победы, и у него будет дом в депо', 'Reach the final dawn and they get a home at the depot');
  const person = role => puppet(def('rider' + role, () => M.rider(role)));
  const prop = kind => def('event' + kind, () => M.event(kind));
  const shuffle = a => a.map(v => [R(), v]).sort((x, y) => x[0] - y[0]).map(p => p[1]);

  // Первая поездка по рейсу знакомит с новым, дальше события выпадают случайно
  const DEBUT = [['rider', 'bridge', 'rocks', 'trader'], ['stray', 'rival', 'bridge', 'ghost'], ['rocks', 'bridge', 'rival', 'stray'], ['bridge', 'stray', 'rival', 'rider'], ['rival', 'bridge', 'rocks', 'stray']];
  function choose() {
    const S = g.S();
    if (!S.trips) S.trips = g.debut() && DEBUT[Meta.index] ? DEBUT[Meta.index].slice() : null;
    const deck = () => shuffle(['rider', 'bridge', 'ghost', 'trader', 'stray', 'rocks', 'rival']); if (!S.trips || !S.trips.length) S.trips = deck();
    // Торговец бесполезен без деталей, попутчику нужно место, повтор подряд скучен.
    const ok = k => !(k === 'trader' && S.night === 1) && !(k === 'rider' && S.riders.length >= S.wagons) && !(more[k] && !more[k].ok(S)) && k !== last;
    let i = S.trips.findIndex(ok); if (i < 0) { S.trips = deck(); i = max(0, S.trips.findIndex(ok)); } // остались только неподходящие: новая колода, иначе к полному поезду придёт пятый вагон
    return (last = S.trips.splice(i, 1)[0]);
  }
  const add = o => { scene.add(o); ev.objs.push(o); return o; };
  const target = t => { road().push({ done: false, ...t }); return road()[road().length - 1]; };

  // x: где начинается событие. Возвращает, сколько метров пути оно занимает.
  function plan(x, kind = choose()) {
    const S = g.S(), n = min(S.night, 6), rookie = kind === 'bridge' && !Meta.save.seen.gauge ? 24 : 0;
    ev = { kind, x, t: 0, calm: 0, on: false, objs: [], len: { rider: 130, ghost: 190, bridge: 190 + rookie, trader: 170 }[kind] };
    if (more[kind]) { ev.len = more[kind].len; more[kind].plan(ev, x); return ev.len; }
    if (kind === 'rider') {
      const rx = x + 78, z = -5.4, have = S.riders.map(r => r.role), role = pickRole(have);
      const stand = model(prop('stand')); stand.position.set(rx, 0, z); stand.add(halo('#ffd08a', 9, 0.7)); stand.children[stand.children.length - 1].position.y = 3.4; add(stand);
      const o = person(role); o.position.set(rx, 1.1, z); o.rotation.y = PI; add(o);
      Object.assign(ev, { role, who: o, rx, z, pack: 3 + n, keep: rx + 12 });
      ev.mark = target({ kind: 'rider', x: rx, y: 2.2, z, obj: o, tap: () => { if (rx < train.x + 32 && rx > train.x - 7) takeAboard(); } });
    }
    if (kind === 'ghost') {
      const group = add(new T.Group()), mat = ev.mat = new T.MeshBasicMaterial({ vertexColors: true, color: '#7fdcff', transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, fog: false });
      const ghost = (d, px) => { for (const geo of [d.solid, d.glow]) if (geo) { const m = new T.Mesh(geo, mat); m.position.set(px, 0.3, 0); group.add(m); } };
      ghost(def('loco', () => M.loco()), 0); for (let i = 0; i < 3; i++) ghost(def('wagon' + i, () => M.wagon(i)), CAR_X[i]);
      ev.lamp = halo('#8fe6ff', 9, 0); ev.lamp.position.set(0.6, 3.4, 0); group.add(ev.lamp);
      group.visible = false; ev.group = group; ev.z = -7.5; ev.at = -70;
      ev.chests = [['scrap', 5], ['coal', 2], ['crate', 1]].map(([gives, count], i) => {
        const o = new T.Group(), box = model(g.loot(gives === 'crate' ? 'crate' : gives)); box.scale.setScalar(gives === 'crate' ? 2.3 : 3); box.position.y = 0.9; o.add(box, halo('#ffd483', 5.5, 0.75)); o.children[1].position.y = 1; o.position.set(CAR_X[i], ROOF, 0); group.add(o);
        const c = target({ kind: 'chest', x: -1e6, y: ROOF + 1, z: ev.z, obj: o, hp: 8 * (1 + 0.25 * (n - 1)), slot: CAR_X[i] });
        c.breaks = () => { c.done = true; o.visible = false; play('loot'); boom(c.x, c.y, c.z, 200, '#ffd483'); burst(c.x, c.y, c.z, 16, { spark: true, color: '#8fe6ff', a: 0.4, b: 0.04, g: 5, vx: train.v }, 6); g.fly(gives, count, c.x, c.y, c.z); };
        return c;
      });
    }
    if (kind === 'bridge') {
      const a = ev.a = x + 128 + rookie; ev.b = a + HOLE; Object.assign(ev, { p: 0.12, pv: 0, c: 0.5, w: STEAM.wide[Meta.index], fill: 0, hot: 0, ph: R(6.28) });
      const pit = add(model(prop('ravine'))); pit.position.x = a;
      const stone = [S.loc + '_rock', 'forest_rock'].find(n => window.Arts && window.Arts.has(n)); // каменные выступы на обоих берегах
      if (stone) add(model(def('banks' + S.loc, () => ({ solid: window.Arts.pile(Array.from({ length: 64 }, (_, i) => { const side = i % 2, k = (i >> 1) % 16, low = i >> 5, w = 3.4 + (i * 7 % 5) * 0.6; return [stone, { x: side ? HOLE + 0.6 : -0.6, y: -1.2 - w * 1.4 - low * 6 - (i * 5 % 4) * 0.6, z: (k - 7.5) * 6.4 + low * 3, sx: w * 0.8, sy: w * 1.15, sz: w * 1.2, ry: i * 2.1, c: low ? '#6a6a74' : '#a0a0aa' }]; })), glow: null })))).position.x = a;
      ev.parts = Array.from({ length: PARTS }, (_, i) => { const o = add(model(prop('bridge'))); o.position.x = a + (i + 0.5) * HOLE / PARTS; o.v = 0; if (i % 2) for (const z of [-2.2, 2.2]) { const h = halo('#ff6420', 3.6, 0.34); h.position.set(0, 0.9, z); o.add(h); } return o; });
      hole.value.set(a, ev.b);
    }
    if (kind === 'trader') {
      const cart = ev.group = add(model(prop('cart'))); cart.visible = false; ev.z = 6.4; ev.at = -60;
      ev.who = person('trader'); ev.who.position.set(-0.4, 1.15, -0.85); ev.who.scale.setScalar(1.25); ev.who.rotation.y = -PI / 2; cart.add(ev.who);
      const k = 1 + 0.35 * (n - 1);
      ev.wares = [['crate', 8, L('Модуль', 'Module')], ['fix', 5, L('Ремонт', 'Repair')], ['coal', 4, L('2 угля', '2 coal')]].map(([id, cost, name], i) => {
        const o = new T.Group(), box = model(id === 'fix' ? prop('kit') : g.loot(id)); box.scale.setScalar(id === 'crate' ? 1.8 : 2.2); o.add(box, halo('#ffd483', 3.6, 0.5)); o.position.set(-2.1 + i * 3.4, 2, 0); cart.add(o);
        const w = target({ kind: 'ware', x: -1e6, y: 2.4, z: ev.z, obj: o, slot: -2.1 + i * 3.4, name, cost: Math.round(cost * k) });
        w.fix = id === 'fix';
        w.tap = () => {
          if (w.done || ev.t < ev.calm) return; // второй щелчок подряд ничего не покупает
          if (w.fix && g.cars().whole().k > 0.995) { ev.calm = ev.t + 0.5; play('tap'); pop(L('Поезд цел', 'No damage'), w.x, 4, w.z); return; }
          if (S.scrap < w.cost) { if (!(w.wait > ev.t)) { w.wait = ev.t + 0.8; play('tap'); pop(L('Мало деталей', 'Not enough scrap'), w.x, 4, w.z); } return; }
          w.done = true; ev.calm = ev.t + 0.5; S.scrap -= w.cost; o.visible = false; play('coins'); play('merge'); ev.sold = true;
          if (id === 'fix') { const all = g.cars().whole(), add = g.cars().mend(all.max * 0.3); pop('+' + max(1, Math.round(add / all.max * 100)) + '%', train.x - 8, 5, 0); burst(train.x - 8, 2, 1.8, 14, { spark: true, color: '#9fffd0', a: 0.3, b: 0.04, g: 6, vx: train.v }, 4); } else g.fly(id, id === 'coal' ? 2 : 1, w.x, w.y, w.z);
        };
        return w;
      });
    }
    return ev.len;
  }

  function takeAboard() {
    if (!ev || ev.kind !== 'rider' || ev.mark.done) return;
    const r = ROLES[ev.role];
    ev.mark.done = true; ev.saved = true; scene.remove(ev.who); play('hook'); play('save');
    g.rope(ev.rx, 2, ev.z);
    board(ev.role, ev.who, V(ev.rx - train.x, 1.1, ev.z)); ev.note = Meta.save.home[ev.role] ? 4 : 6.5;
  }
  // Место спутника: вагон, где ещё никого нет. Вагонов не осталось: рядом с машинистом (-1).
  function seat(S, skip) { const used = S.riders.filter(r => r !== skip).map(r => r.car); let best = -1, n = 9; for (let i = 0; i < S.wagons; i++) { const k = used.filter(c => c === i).length; if (k < n) { n = k; best = i; } } return best; }
  const place = car => (car < 0 ? -7.3 : CAR_X[car]);
  // Вагон i оторвался: кто на нём ехал, перепрыгивает на соседний
  function shift(i, x) { const S = g.S(); for (const r of S.riders) { if (r.car > i) r.car--; else if (r.car === i) { r.car = -2; } r.obj.car = r.car; } for (const r of S.riders) if (r.car === -2) { r.car = seat(S, r); r.obj.car = r.car < 0 ? undefined : r.car; r.from = V(x - train.x, ROOF, 0); r.k = 0; } for (const r of S.riders) { r.obj.bx = place(r.car); r.obj.bz = 0; } }
  // Человек запрыгивает на первый свободный вагон. from: откуда, относительно поезда.
  function board(role, o, from) {
    const S = g.S(), r = ROLES[role], car = seat(S);
    o.car = car; o.position.set(place(car), ROOF, 0); train.group.add(o); o.bx = undefined;
    S.riders.push({ role, obj: o, car, cd: 1, k: 0, from });
    big(L(`${r.name} с нами!`, `${r.name} aboard!`), r.color);
    if (role === 'stoker') { S.coal += 2; pop(L('+2 угля', '+2 coal'), train.x - 5.8, 6.4, 0); }
  }

  const TITLES = { rider: [L('Человек у путей!', 'Someone by the tracks!'), '#ffd08a'], ghost: [L('Поезд-призрак', 'Ghost Train'), '#8fe6ff'], bridge: [L('Мост горит! Разгоняйся!', 'Burning bridge! Full speed!'), '#ff7a4a'], trader: [L('Торговец', 'The Trader'), '#ffd483'] };
  const mood = () => !!ev && ev.on && !ev.over;
  // Шаг события в дороге. Возвращает подсказку или null. Событие кончилось раньше срока: пустой кусок пути убираем
  function step(dt) { const tale = run(dt); if (ev && ev.over && !ev.early && !(ev.seen > 0)) sooner(); return tale; }
  function sooner() { ev.early = true; ev.len -= g.sooner(ev.x + ev.len, ev.keep || 0); }
  function run(dt) {
    if (!ev) return null;
    const S = g.S(), x = train.x;
    if (!ev.on) { if (x < ev.x) return null; ev.on = true; const m = more[ev.kind]; big(...(m ? m.title : TITLES[ev.kind])); play(m ? m.sound : { rider: 'ambush', ghost: 'ghost', bridge: 'fire', trader: 'arrive' }[ev.kind]); if (m && m.start) m.start(ev); start(); }
    ev.t += dt; if (more[ev.kind]) return more[ev.kind].step(ev, dt);
    if (ev.kind === 'rider') {
      if (!ev.saved) ev.who.position.y = 1.1 + abs(sin(g.clock() * 6)) * 0.35;
      if (!ev.saved && !ev.over && x > ev.rx + 7) { ev.over = ev.mark.done = true; ev.who.visible = false; puffs(ev.rx, 1.5, ev.z, '#8d9ab3', 8); pop(L('Не успели…', 'Too late…'), ev.rx, 4, ev.z); }
      if (ev.saved) { ev.note = max(0, ev.note - dt); if (!ev.note) ev.over = true; return ev.note ? about(ev.role, ev.note) : null; }
      if (ev.over) return null;
      if (ev.rx < x + 60) tag('help', L('Помоги!', 'Help!'), ev.rx, 5.2, ev.z, '#ffd08a');
      return ev.rx < x + 32 ? L('Коснись человека, чтобы забрать его', 'Tap the person to pull them aboard') : L('Отгони тварей от человека', 'Drive the beasts away');
    }
    if (ev.kind === 'ghost') {
      const out = ev.t > 11.5 || (ev.chests.every(c => c.done) && ev.t > 3), goal = out ? 130 : 30 + sin(ev.t * 0.7) * 2.5;
      if (out && !ev.out) { ev.out = true; play('horn'); for (const c of ev.chests) c.done = true; }
      ev.at = lerp(ev.at, goal, ease(out ? 0.7 : 1.3, dt)); ev.group.visible = true; ev.group.position.set(x + ev.at, 0, ev.z);
      const show = out ? clamp((90 - ev.at) / 45, 0, 1) : min(1, ev.t / 1.2);
      ev.mat.opacity = show * (0.34 + sin(g.clock() * 5) * 0.05); ev.lamp.material.opacity = show * 0.8;
      if (R() < dt * 22) puff(x + ev.at - R(30), R(0.4, 4), ev.z + R(-1.6, 1.6), { color: '#7fc4e8', a: 0.4, b: 1.5, life: 0.9, vx: 8, vy: 0.8 });
      for (const c of ev.chests) if (!c.done) { c.x = x + ev.at + c.slot; c.obj.children[0].rotation.y += dt * 1.5; }
      if (ev.at > 100) finish();
      return out ? null : L('Держи палец на сундуках призрака: их можно сбить', 'Press and hold the chests on the ghost train');
    }
    if (ev.kind === 'bridge') {
      for (const o of ev.parts) if (o.visible && R() < dt * 7) puff(o.position.x + R(-2, 2), o.position.y + 0.4, R() < 0.5 ? -2.2 : 2.2, { spark: R() < 0.7, color: R() < 0.5 ? '#ff7a2e' : '#ffc04a', a: 0.45, b: 0.05, vy: R(2, 5), life: R(0.5, 1) });
      const tail = x - g.tail();
      // Пролёты рушатся сразу за последним вагоном
      for (const o of ev.parts) {
        if (!o.v && (tail > o.position.x + 2 || (ev.pit && S.cars.length < ev.cars && abs(o.position.x - ev.pit) < 4.5))) { o.v = 0.5; play('crash'); g.shake(0.3); puffs(o.position.x, 0.5, 0, '#5c5a70', 6); }
        if (o.v) { o.v += 16 * dt; o.position.y -= o.v * dt; o.rotation.z += dt * 0.5; o.rotation.x += dt * 0.35; }
      }
      if (tail > ev.a) { fallen.value.set(ev.a, min(ev.b, tail)); g.sleepers(); }
      // Пара набрано достаточно: проходят все. Чуть не хватило: последний вагон падает. Совсем мало: ещё и остальным достаётся.
      if (ev.fate === undefined && x > ev.a - 3) {
        const end = S.cars.length - 1; ev.cars = S.cars.length; ev.fate = ev.fill >= 1 ? 2 : ev.fill >= STEAM.part ? 1 : 0;
        if (ev.fate === 2) { big(L('Проскочим!', 'We\'ll make it!'), '#7fe0c0'); play('horn'); }
        else if (end > 0) { ev.pit = ev.a + HOLE / 2; g.cars().loosen(end, ev.pit); }
        else { g.slow(0.4); big(L('Мост рушится!', 'The bridge is collapsing!'), '#ff6a5c'); }
      }
      if (ev.pit) { const c = S.cars[ev.cars - 1]; if (c && c.loose && g.cars().armedAt(ev.cars - 1)) g.slow(0.4); else if (!c && !ev.dropped) { ev.dropped = true; ev.falls = 0; g.slow(0.3); g.shake(1); big(L('Вагон рухнул в пропасть!', 'A wagon fell into the abyss!'), '#ff6a5c'); } if (ev.dropped) ev.falls += dt; } // успеть перетащить пушки
      if (ev.fate !== undefined && !ev.over && tail > ev.b - 1) {
        ev.over = true; g.slow(0.5);
        if (ev.fate === 2) { play('merge'); S.scrap += 5; pop('+5 ⚙', x - 5.8, 6.4, 0); big(L('Весь состав цел!', 'Every wagon made it!'), '#7fe0c0'); }
        else { play('ram'); if (!ev.fate || !ev.pit) { g.hurt(ev.pit ? 0.16 : 0.3, 'bridge'); if (Meta.index) g.cars().ignite(S.cars.length - 1, 0.8); } big(ev.fate ? L('Прорвались!', 'We broke through!') : L('Еле выбрались!', 'Barely across!'), ev.fate ? '#ffd08a' : '#ff6a5c'); }
      }
      if (tail > ev.b + 45) finish();
      return ev.fate === undefined ? steam(dt) : ev.pit && !ev.dropped && g.cars().armedAt(ev.cars - 1) ? L('Перетащи пушки с последнего вагона!', 'Drag the guns off the last wagon!') : null;
    }
    // Торговец
    const out = ev.t > 10.5 || ev.wares.every(w => w.done);
    if (out && !ev.out) { ev.out = true; for (const w of ev.wares) w.done = true; pop(ev.sold ? L('Удачной дороги!', 'Safe travels!') : L('Ну, как знаешь', 'Suit yourself'), x + ev.at - 5, 5, ev.z); }
    ev.at = ev.out ? ev.at - dt * min(26, 4 + (ev.t2 = (ev.t2 || 0) + dt) * 9) : lerp(ev.at, 1, ease(1.6, dt));
    ev.group.visible = true; ev.group.position.set(x + ev.at, sin(g.clock() * 13) * 0.03, ev.z);
    if (ev.who.limbs) ev.who.limbs.forEach(({ o }, i) => { o.rotation.z = sin(g.clock() * 5 + i * PI) * 0.35; });
    if (ev.out) g.glow(); else g.glow(x + ev.at + 0.6, 4.6, ev.z + 2.6);
    for (const w of ev.wares) w.x = x + ev.at + w.slot;
    for (const w of ev.wares) if (!w.done) { w.obj.children[0].rotation.y = (w.fix ? PI / 2 : 0.5) + Math.sin(ev.t * 1.3 + w.slot) * 0.45; if (ev.t > 1) { const whole = w.fix && g.cars().whole().k > 0.995; tag('ware' + w.slot, `${w.name}\n${whole ? L('не нужен', 'not needed') : w.cost + ' ⚙'}`, w.x, 4.3, w.z, S.scrap >= w.cost && !whole ? '#9fffdc' : '#c9d3e6'); } }
    if (ev.out && ev.at < -60) finish();
    return ev.out ? null : L(`Коснись товара, чтобы купить. Деталей: ${S.scrap}`, `Tap an item to buy it. Scrap: ${S.scrap}`);
  }
  // Давление растёт, пока держишь вентиль, и падает, когда отпустил. Стрелка в зелёном: пар копится. Красное: клапан срывает.
  function steam(dt) {
    const S = g.S(), x = train.x, r = Meta.index, full = ev.fill >= 1, hold = g.holding() && !ev.hot && !full, t = ev.t * STEAM.pace[r] + ev.ph;
    if (ev.teach === undefined) ev.teach = Meta.first('gauge') ? 3 : 0; if (ev.teach > 0) { ev.teach -= dt; g.slow(0.5); }
    ev.pv = lerp(ev.pv, full ? (ev.c - ev.p) * 4 : ev.hot ? -0.75 : hold ? 0.62 : -0.5, ease(8, dt)); ev.p = clamp(ev.p + ev.pv * dt, 0, 1); if (ev.p === 0 || ev.p === 1) ev.pv = 0;
    ev.c = 0.54 + sin(t) * 0.19 + sin(t * 2.3 + 1) * 0.08; const inside = abs(ev.p - ev.c) < ev.w / 2 && !ev.hot;
    if (ev.hot > 0) { ev.hot = max(0, ev.hot - dt); if (R() < dt * 90) puff(x - 2 + R(-1, 1), 4.6, R(-0.5, 0.5), { a: 0.7, b: 3, life: 0.9, color: '#e6f2ff', vx: train.v * 0.7, vy: R(5, 10), vz: R(-4, 4) }); }
    else if (ev.p > 0.965 && !full) { ev.hot = 1; ev.fill = max(0, ev.fill - 0.12); voice('overheat', 'steam'); play('hurt'); g.shake(0.5); pop(L('Перегрев!', 'Overheated!'), x - 3, 6.5, 0, '#ff8a7a'); }
    if (!full) {
      ev.fill = clamp(ev.fill + (inside ? dt / STEAM.need[r] : -dt * 0.03), 0, 1); if (inside && (ev.beat = (ev.beat || 0) - dt) <= 0) { ev.beat = 0.34; play('steam'); g.shake(0.08); }
      if (ev.fill >= 1) { voice('fullSteam', 'merge'); play('horn'); g.shake(0.4); big(L('ПОЛНЫЙ ПАР!', 'FULL STEAM!'), '#ffe08a'); burst(x - 1, 5, 0, 30, { spark: true, color: '#ffd070', a: 0.5, b: 0.05, g: 4, vx: train.v }, 9); }
    }
    if (inside || full) { for (let i = R() < dt * 70 ? 2 : 0; i--;) puff(x - 1 + R(-0.2, 0.2), 5.2, R(-0.2, 0.2), { spark: true, color: R() < 0.5 ? '#ff7a2e' : '#ffc04a', a: 0.4 + ev.fill * 0.3, b: 0.05, vx: train.v * 0.7, vy: R(5, 9), life: 0.6 }); for (const s of [-1, 1]) if (R() < dt * 24) puff(x - 2.4, 1, s * 1.3, { a: 0.5, b: 2.2, life: 0.6, color: '#e6f2ff', vx: train.v * 0.5, vz: s * R(4, 8), vy: 0.6 }); }
    return full ? L('Пара хватит на весь состав!', 'Steam enough for the whole train!') : ev.teach > 0 || ev.t < 3.5 ? L('Держи палец: давление растёт. Отпусти: падает. Лови зелёное!', 'Hold to raise pressure, release to drop it. Stay in the green!') : ev.fill < STEAM.part ? L(`В зелёном: копится пар. Успей ${Math.round(STEAM.part * 100)}%!`, `Green builds steam. Reach ${Math.round(STEAM.part * 100)}%!`) : L('Ещё немного, иначе упадёт последний вагон!', 'A bit more, or the last wagon falls!');
  }
  const puffs = (x, y, z, color, n) => burst(x, y, z, n, { color, a: 0.7, b: 2.2, life: 1.1 }, 4);
  function start() {
    const S = g.S();
    if (ev.kind === 'rider') for (let i = 0; i < ev.pack; i++) { const a = i / ev.pack * PI * 2, f = g.spawn(i % 3 ? 'walker' : 'runner', ev.rx + cos(a) * R(3, 5), ev.z - 1.5 + sin(a) * R(2, 3.5)); if (f) { f.wait = ev.rx - 1; f.home = [f.x, f.z]; } }
    if (ev.kind === 'ghost' && S.night > 1) ev.guards = [2.5, 4.5].slice(0, S.night > 2 ? 2 : 1);
  }
  // Скорость поезда на время события или null
  function speed(dt) {
    if (!mood()) return null; if (more[ev.kind]) return more[ev.kind].speed ? more[ev.kind].speed(ev, dt) : null;
    if (ev.kind === 'rider') return ev.saved ? null : lerp(train.v, ev.rx - train.x < 50 ? 8.5 : 14, ease(1.6, dt));
    if (ev.kind === 'bridge') return lerp(train.v, ev.fate === undefined ? (ev.fill >= 1 ? 25 : 13 + ev.fill * 5) : ev.fate === 2 ? 27 : ev.dropped ? 14 : 19, ease(1.4, dt));
    return null;
  }
  // Палец занят вентилем: true, пушки в это время не таскаем
  const press = () => mood() && ev.kind === 'bridge' && ev.fate === undefined;
  function view(tall, k) {
    if (!mood() && !(ev && ev.on && (ev.kind === 'bridge' || ev.seen > 0))) return null;
    const x = train.x, q = g.tail() / 30; if (more[ev.kind]) return more[ev.kind].view(ev, tall, k);
    // Вагон летит вниз: камера провожает его, потом догоняет поезд
    const w = ev.falls < 1.15 && g.cars().wrecks.find(w => w.how === 'pit'); if (w) { const y = max(-9, w.y); return tall ? [w.x + 9, 11, 19, w.x + 1.5, y * 0.75 + 3.4, 0, 6] : [w.x + 11, 8, 19, w.x + 2.5, y * 0.7 + 1.5, 0, 6]; }
    // Хвост висит над пропастью: видно весь состав, чтобы успеть перетащить пушки
    if (ev.kind === 'bridge' && ev.pit && x - g.tail() < ev.b + (ev.dropped ? -4 : 6)) return tall ? [x + 7, 24 * max(0.8, q), 8, x - 18 * q, -1, -0.6, 2.6] : [x - 6 * q, 14, 25 * max(0.8, q), x - 17 * q, -1.5, 0, 2.6];
    if (ev.kind === 'bridge' && ev.fate !== undefined && x > ev.a - 16 && x - g.tail() < ev.b + 4) return [x + 13 * k, 8.5, 23 * k, x - 9, tall ? -2 : 0, 0, 2.2];
    if (ev.kind === 'bridge' && ev.fate === undefined) return tall ? [x - 19, 15, 6.5, x + 17, -3.5, -0.4, 1.5] : [x - 15, 10.5, 11, x + 19, -1.5, -0.6, 1.5];
    if (ev.kind === 'trader' && ev.t > 0.5 && !ev.out) return [x + 1.5, tall ? 10.5 : 7.5, ev.z + (tall ? 18.5 : 15) * k, x + 1, tall ? 1.4 : 1.8, ev.z - 3, 2.4];
    if (ev.kind === 'ghost' && !ev.out) return tall ? [x - 22, 13.5, 3, x + 16, 1.2, -4.2, 1.6] : [x - 19, 10.5, 8, x + 15, 2, -4, 1.6];
    if (ev.kind === 'rider' && !ev.saved && ev.rx - x < 55) return tall ? [x - 17, 12.5, 5, x + 14, 0.5, -2.2, 1.6] : [x - 16, 9.5, 8, x + 14, 1, -2.5, 1.6];
    return null;
  }

  // Попутчики на крышах: каждый шаг в любом режиме, после расстановки вагонов
  function animate(dt) {
    const S = g.S(), night = g.mode() === 'chase'; gauge.draw(mood() && ev.kind === 'bridge' && ev.fate === undefined && g.mode() === 'drive' ? { ...ev, hold: g.holding() } : null, dt);
    for (const r of S.riders) {
      const o = r.obj;
      if (r.k < 1) { r.k = min(1, r.k + dt / 0.55); const k = r.k; o.position.set(lerp(r.from.x, o.position.x, k), lerp(r.from.y, ROOF, k) + sin(k * PI) * 3.5, lerp(r.from.z, o.position.z, k)); o.rotation.y = k * 9; continue; }
      o.position.y = ROOF; r.kick = max(0, (r.kick || 0) - dt);
      const z = g.track(train.x + place(r.car)), f = r.role === 'gunner' && ['chase', 'drive', 'raid'].includes(g.mode()) ? g.nearest(train.x + place(r.car), z, 24) : null;
      r.rot = f ? atan2(z - f.z, f.x - train.x - place(r.car)) : r.rot || 0; o.rotation.y = r.rot;
      if (o.limbs) o.limbs.forEach(({ o: leg }, i) => { leg.rotation.z = r.role === 'gunner' ? 0 : sin(g.clock() * 6 + i * PI) * 0.12; });
      if (o.children[0]) o.children[0].rotation.z = -r.kick * 1.5;
      if (r.role === 'fixer' && night && S.hull > 0 && g.cars().whole().k < 0.999) { g.cars().mend(g.cars().whole().max * 0.004 * dt); if (R() < dt * 4) puff(train.x + place(r.car) + R(-2, 2), 2.4, 1.6, { spark: true, color: '#9fffd0', a: 0.25, b: 0.04, vx: train.v }); }
      r.cd -= dt;
      if (f && r.cd <= 0) { r.cd = 0.55; r.kick = 0.1; g.shoot(V(train.x + place(r.car) + cos(r.rot), ROOF + 1.2, z - sin(r.rot)), f, 0.9 * (1 + 0.45 * (min(S.night, 8) - 1)) * g.power(), '#ffe08a', 1.2); }
    }
    if (ev && ev.guards && ev.guards.length && ev.t > ev.guards[0] && !ev.out) { ev.guards.shift(); const f = g.spawn('runner', train.x + R(-8, 2), ev.z); if (f) f.born = 0.3; }
  }
  const finish = () => { ev.over = true; };
  const more = window.Roads(g, { ev: () => ev, add, target, puffs, finish, sooner, HOLE });
  // Убрать всё событие (конец дороги, пропуск, новый рейс)
  function end() { g.glow();
    gauge.hide(); if (!ev) return; if (more[ev.kind] && more[ev.kind].end) more[ev.kind].end(ev); if (g.lords()) g.lords().clear();
    for (const o of ev.objs) scene.remove(o);
    if (ev.mat) ev.mat.dispose();
    hole.value.set(1, 0); fallen.value.set(1, 0); ev = null;
  }
  function reset() { end(); const S = g.S(); if (S) for (const r of S.riders) train.group.remove(r.obj); }
  return {
    ROLES, pickRole, about, board, shift, plan, step, animate, end, reset, speed, press, view,
    get now() { return ev; }, STEAM, get aside() { return mood() && !['bridge', 'trader'].includes(ev.kind); },
    // Цель для пушек поезда, когда тварей рядом нет
    prey: x => (mood() && more[ev.kind] && more[ev.kind].prey ? more[ev.kind].prey(ev, x) : null),
    // Пустое место вокруг события: деревья не закрывают призрака и человека
    zone: (x, z) => !!ev && more[ev.kind] ? more[ev.kind].zone(ev, x, z) : !!ev && x > ev.x + 40 && x < ev.x + ev.len + 60 && (ev.kind === 'trader' ? z > 2 && z < 30 : ev.kind === 'bridge' ? abs(z) < 26 && x > ev.a - 14 && x < ev.b + 14 : z < -3 && z > -13),
    hole: x => x > hole.value.x && x < hole.value.y, gone: x => x > fallen.value.x && x < fallen.value.y,
  };
};
