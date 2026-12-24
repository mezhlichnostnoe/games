// События в пути: попутчик, поезд-призрак, горящий мост, торговец. main.js создаёт Trip(g) и зовёт plan, step, animate, end.
window.Trip = g => {
  'use strict';
  const { T, M, L, R, V, scene, train, clamp, lerp, ease, play, pop, big, puff, burst, boom, model, mesh, puppet, halo, tag, road, solidMat, CAR_X, ROOF } = g;
  const { min, max, abs, sin, cos, atan2, PI } = Math;
  const HOLE = 36, PARTS = 8, NEED = 24; // мост: длина, пролёты, нужная скорость
  let ev = null, last = '';

  // Дыра в земле под мостом: материалы земли, насыпи и рельсов не рисуются между x и y.
  const hole = { value: new T.Vector2(1, 0) }, fallen = { value: new T.Vector2(1, 0) };
  function cut(mat, range) {
    mat.onBeforeCompile = s => {
      s.uniforms.cutX = range;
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

  function choose() {
    const S = g.S();
    if (!S.trips || !S.trips.length) S.trips = g.first() ? ['rider', 'bridge', 'ghost', 'trader'] : shuffle(['rider', 'bridge', 'ghost', 'trader']);
    // Торговец бесполезен без деталей, попутчику нужно место, повтор подряд скучен.
    const ok = k => !(k === 'trader' && S.night === 1) && !(k === 'rider' && S.riders.length >= S.wagons) && k !== last;
    const i = max(0, S.trips.findIndex(ok));
    return (last = S.trips.splice(i, 1)[0]);
  }
  const add = o => { scene.add(o); ev.objs.push(o); return o; };
  const target = t => { road().push({ done: false, ...t }); return road()[road().length - 1]; };

  // x: где начинается событие. Возвращает, сколько метров пути оно занимает.
  function plan(x, kind = choose()) {
    const S = g.S(), n = min(S.night, 6);
    ev = { kind, x, t: 0, calm: 0, on: false, objs: [], len: { rider: 130, ghost: 190, bridge: 175, trader: 170 }[kind] };
    if (kind === 'rider') {
      const rx = x + 78, z = -5.4, have = S.riders.map(r => r.role), role = pickRole(have);
      const stand = model(prop('stand')); stand.position.set(rx, 0, z); stand.add(halo('#ffd08a', 9, 0.7)); stand.children[stand.children.length - 1].position.y = 3.4; add(stand);
      const o = person(role); o.position.set(rx, 1.1, z); o.rotation.y = PI; add(o);
      Object.assign(ev, { role, who: o, rx, z, pack: 3 + n });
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
      const a = ev.a = x + 118; ev.b = a + HOLE; ev.hot = 0;
      const pit = add(model(prop('ravine'))); pit.position.x = a;
      ev.parts = Array.from({ length: PARTS }, (_, i) => { const o = add(model(prop('bridge'))); o.position.x = a + (i + 0.5) * HOLE / PARTS; o.v = 0; if (i % 2) for (const z of [-2.2, 2.2]) { const h = halo('#ff7a2e', 6, 0.75); h.position.set(0, 0.9, z); o.add(h); } return o; });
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
          if (w.fix && S.hull >= S.max) { ev.calm = ev.t + 0.5; play('tap'); pop(L('Поезд цел', 'No damage'), w.x, 4, w.z); return; }
          if (S.scrap < w.cost) { if (!(w.wait > ev.t)) { w.wait = ev.t + 0.8; play('tap'); pop(L('Мало деталей', 'Not enough scrap'), w.x, 4, w.z); } return; }
          w.done = true; ev.calm = ev.t + 0.5; S.scrap -= w.cost; o.visible = false; play('coins'); play('merge'); ev.sold = true;
          if (id === 'fix') { const add = min(35, S.max - S.hull); S.hull += add; pop('+' + max(1, Math.round(add)), train.x - 8, 5, 0); burst(train.x - 8, 2, 1.8, 14, { spark: true, color: '#9fffd0', a: 0.3, b: 0.04, g: 6, vx: train.v }, 4); } else g.fly(id, id === 'coal' ? 2 : 1, w.x, w.y, w.z);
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
  // Человек запрыгивает на первый свободный вагон. from: откуда, относительно поезда.
  function board(role, o, from) {
    const S = g.S(), r = ROLES[role], used = S.riders.map(p => p.car); let car = 0; while (used.includes(car)) car++;
    o.car = car; o.position.set(CAR_X[car], ROOF, 0); train.group.add(o); o.bx = undefined;
    S.riders.push({ role, obj: o, car, cd: 1, k: 0, from });
    big(L(`${r.name} с нами!`, `${r.name} aboard!`), r.color);
    if (role === 'stoker') { S.coal += 2; pop(L('+2 угля', '+2 coal'), train.x - 5.8, 6.4, 0); }
  }

  const TITLES = { rider: [L('Человек у путей!', 'Someone by the tracks!'), '#ffd08a'], ghost: [L('Поезд-призрак', 'Ghost Train'), '#8fe6ff'], bridge: [L('Мост горит!', 'The bridge is burning!'), '#ff7a4a'], trader: [L('Торговец', 'The Trader'), '#ffd483'] };
  const mood = () => !!ev && ev.on && !ev.over;
  // Шаг события в дороге. Возвращает подсказку или null.
  function step(dt) {
    if (!ev) return null;
    const S = g.S(), x = train.x;
    if (!ev.on) { if (x < ev.x) return null; ev.on = true; big(...TITLES[ev.kind]); play({ rider: 'ambush', ghost: 'ghost', bridge: 'fire', trader: 'arrive' }[ev.kind]); start(); }
    ev.t += dt;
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
      return out ? null : L('Держи палец на сундуках призрака: их можно сбить', 'Hold on the ghost\'s chests to knock them loose');
    }
    if (ev.kind === 'bridge') {
      for (const o of ev.parts) if (o.visible && R() < dt * 7) puff(o.position.x + R(-2, 2), o.position.y + 0.4, R() < 0.5 ? -2.2 : 2.2, { spark: R() < 0.7, color: R() < 0.5 ? '#ff7a2e' : '#ffc04a', a: 0.45, b: 0.05, vy: R(2, 5), life: R(0.5, 1) });
      const tail = x - g.tail();
      // Пролёты рушатся сразу за последним вагоном
      for (const o of ev.parts) {
        if (!o.v && tail > o.position.x + 2) { o.v = 0.5; play('crash'); g.shake(0.3); puffs(o.position.x, 0.5, 0, '#5c5a70', 6); }
        if (o.v) { o.v += 16 * dt; o.position.y -= o.v * dt; o.rotation.z += dt * 0.5; o.rotation.x += dt * 0.35; }
      }
      if (tail > ev.a) { fallen.value.set(ev.a, min(ev.b, tail)); g.sleepers(); }
      if (ev.fate === undefined && x > ev.a - 3) {
        ev.fate = train.v >= NEED;
        if (ev.fate) { big(L('Проскочим!', 'We\'ll make it!'), '#7fe0c0'); play('horn'); }
      }
      if (ev.fate !== undefined && !ev.over && tail > ev.b - 1) {
        ev.over = true; g.slow(0.4);
        if (ev.fate) { play('merge'); S.scrap += 4; pop('+4 ⚙', x - 5.8, 6.4, 0); }
        else { play('ram'); g.hurt(14); big(L('Еле выбрались!', 'Barely across!'), '#ff6a5c'); }
      }
      if (tail > ev.b + 45) finish();
      if (ev.fate !== undefined) return null;
      const k = clamp((train.v - 14) / (NEED - 14), 0, 1), full = Math.round(k * 8);
      tag('steam', '▮'.repeat(full) + '▯'.repeat(8 - full), x - 5.8, 7.4, 0, k >= 1 ? '#7fe0c0' : '#ffb04a');
      return k >= 1 ? L('Пара хватит! Держи скорость', 'Enough steam! Keep it up') : L('Жми по поезду быстро: поднимай пар!', 'Tap the train fast: build up steam!');
    }
    // Торговец
    const out = ev.t > 10.5 || ev.wares.every(w => w.done);
    if (out && !ev.out) { ev.out = true; for (const w of ev.wares) w.done = true; pop(ev.sold ? L('Удачной дороги!', 'Safe travels!') : L('Ну, как знаешь', 'Suit yourself'), x + ev.at - 5, 5, ev.z); }
    ev.at = ev.out ? ev.at - dt * min(26, 4 + (ev.t2 = (ev.t2 || 0) + dt) * 9) : lerp(ev.at, 1, ease(1.6, dt));
    ev.group.visible = true; ev.group.position.set(x + ev.at, sin(g.clock() * 13) * 0.03, ev.z);
    if (ev.who.limbs) ev.who.limbs.forEach(({ o }, i) => { o.rotation.z = sin(g.clock() * 5 + i * PI) * 0.35; });
    for (const w of ev.wares) w.x = x + ev.at + w.slot;
    for (const w of ev.wares) if (!w.done) { w.obj.children[0].rotation.y += dt; if (ev.t > 1) { const whole = w.fix && S.hull >= S.max; tag('ware' + w.slot, `${w.name}\n${whole ? L('не нужен', 'not needed') : w.cost + ' ⚙'}`, w.x, 4.3, w.z, S.scrap >= w.cost && !whole ? '#9fffdc' : '#c9d3e6'); } }
    if (ev.out && ev.at < -60) finish();
    return ev.out ? null : L(`Коснись товара, чтобы купить. Деталей: ${S.scrap}`, `Tap a ware to buy it. Scrap: ${S.scrap}`);
  }
  const puffs = (x, y, z, color, n) => burst(x, y, z, n, { color, a: 0.7, b: 2.2, life: 1.1 }, 4);
  function start() {
    const S = g.S();
    if (ev.kind === 'rider') for (let i = 0; i < ev.pack; i++) { const a = i / ev.pack * PI * 2, f = g.spawn(i % 3 ? 'walker' : 'runner', ev.rx + cos(a) * R(3, 5), ev.z - 1.5 + sin(a) * R(2, 3.5)); if (f) { f.wait = ev.rx - 1; f.home = [f.x, f.z]; } }
    if (ev.kind === 'ghost' && S.night > 1) ev.guards = [2.5, 4.5].slice(0, S.night > 2 ? 2 : 1);
  }
  // Скорость поезда на время события или null
  function speed(dt) {
    if (!mood()) return null;
    if (ev.kind === 'rider') return ev.saved ? null : lerp(train.v, ev.rx - train.x < 50 ? 8.5 : 14, ease(1.6, dt));
    if (ev.kind === 'bridge') return ev.fate === undefined ? max(13, train.v - (train.v - 14) * 0.3 * dt) : lerp(train.v, ev.fate ? 26 : 13, ease(1.5, dt));
    return null;
  }
  // Нажатие во время разгона. true: нажатие потрачено.
  function press() {
    if (!mood() || ev.kind !== 'bridge' || ev.fate !== undefined) return false;
    train.v = min(29, train.v + 1.15); play('steam'); g.shake(0.1);
    burst(train.x - 5.8, 4.5, 0, 5, { spark: true, color: '#ffb35c', a: 0.35, b: 0.04, g: 4, vx: train.v * 0.7, vy: 4 }, 3);
    return true;
  }
  function view(tall, k) {
    if (!mood() && !(ev && ev.kind === 'bridge' && ev.on)) return null;
    const x = train.x;
    if (ev.kind === 'bridge' && x > ev.a - 16 && x - g.tail() < ev.b + 4) return [x + 13 * k, 8.5, 23 * k, x - 9, tall ? -2 : 0, 0, 2.2];
    if (ev.kind === 'trader' && ev.t > 0.5 && !ev.out) return [x + 1.5, tall ? 9.5 : 7.5, ev.z + 15 * k, x + 1, tall ? 1.4 : 1.8, ev.z - 3, 2.4];
    if (ev.kind === 'ghost' && !ev.out) return tall ? [x - 22, 13.5, 3, x + 16, 1.2, -4.2, 1.6] : [x - 19, 10.5, 8, x + 15, 2, -4, 1.6];
    if (ev.kind === 'rider' && !ev.saved && ev.rx - x < 55) return tall ? [x - 17, 12.5, 5, x + 14, 0.5, -2.2, 1.6] : [x - 16, 9.5, 8, x + 14, 1, -2.5, 1.6];
    return null;
  }

  // Попутчики на крышах: каждый шаг в любом режиме, после расстановки вагонов
  function animate(dt) {
    const S = g.S(), night = g.mode() === 'chase';
    for (const r of S.riders) {
      const o = r.obj;
      if (r.k < 1) { r.k = min(1, r.k + dt / 0.55); const k = r.k; o.position.set(lerp(r.from.x, o.position.x, k), lerp(r.from.y, ROOF, k) + sin(k * PI) * 3.5, lerp(r.from.z, o.position.z, k)); o.rotation.y = k * 9; continue; }
      o.position.y = ROOF; r.kick = max(0, (r.kick || 0) - dt);
      const f = r.role === 'gunner' && ['chase', 'drive', 'raid'].includes(g.mode()) ? g.nearest(train.x + CAR_X[r.car], 0, 24) : null;
      r.rot = f ? atan2(-f.z, f.x - train.x - CAR_X[r.car]) : r.rot || 0; o.rotation.y = r.rot;
      if (o.limbs) o.limbs.forEach(({ o: leg }, i) => { leg.rotation.z = r.role === 'gunner' ? 0 : sin(g.clock() * 6 + i * PI) * 0.12; });
      if (o.children[0]) o.children[0].rotation.z = -r.kick * 1.5;
      if (r.role === 'fixer' && night && S.hull > 0 && S.hull < S.max) { S.hull = min(S.max, S.hull + 0.4 * dt); if (R() < dt * 4) puff(train.x + CAR_X[r.car] + R(-2, 2), 2.4, 1.6, { spark: true, color: '#9fffd0', a: 0.25, b: 0.04, vx: train.v }); }
      r.cd -= dt;
      if (f && r.cd <= 0) { r.cd = 0.55; r.kick = 0.1; g.shoot(V(train.x + CAR_X[r.car] + cos(r.rot), ROOF + 1.2, -sin(r.rot)), f, 0.9 * (1 + 0.45 * (min(S.night, 8) - 1)) * g.power(), '#ffe08a', 1.2); }
    }
    if (ev && ev.guards && ev.guards.length && ev.t > ev.guards[0] && !ev.out) { ev.guards.shift(); const f = g.spawn('runner', train.x + R(-8, 2), ev.z); if (f) f.born = 0.3; }
  }
  const finish = () => { ev.over = true; };
  // Убрать всё событие (конец дороги, пропуск, новый рейс)
  function end() {
    if (!ev) return;
    for (const o of ev.objs) scene.remove(o);
    if (ev.mat) ev.mat.dispose();
    hole.value.set(1, 0); fallen.value.set(1, 0); ev = null;
  }
  function reset() { end(); const S = g.S(); if (S) for (const r of S.riders) train.group.remove(r.obj); }
  return {
    ROLES, pickRole, about, board, plan, step, animate, end, reset, speed, press, view,
    get now() { return ev; },
    // Пустое место вокруг события: деревья не закрывают призрака и человека
    zone: (x, z) => !!ev && x > ev.x + 40 && x < ev.x + ev.len + 60 && (ev.kind === 'trader' ? z > 2 && z < 30 : ev.kind === 'bridge' ? abs(z) < 26 && x > ev.a - 14 && x < ev.b + 14 : z < -3 && z > -13),
    hole: x => x > hole.value.x && x < hole.value.y, gone: x => x > fallen.value.x && x < fallen.value.y,
  };
};
