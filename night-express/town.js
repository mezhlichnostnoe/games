// Находки в городе: спящий великан, колокол, сейф, человек. main.js создаёт Finds(g) и зовёт plan, open, step, leave.
// Координаты f.x, f.z местные, от центра города, как у домов.
window.Finds = g => {
  'use strict';
  const { T, M, L, R, V, town, hero, train, lerp, clamp, ease, play, pop, big, puff, burst, boom, model, puppet, halo, tag, trip } = g;
  const { min, max, abs, sin, cos, atan2, hypot, PI } = Math;
  const defs = {}, def = (k, make) => defs[k] || (defs[k] = make()), prop = k => def(k, () => M.find(k));
  const NAMES = { giant: L('Великан спит', 'Sleeping giant'), bell: L('Колокол', 'Bell'), safe: L('Сейф', 'Safe'), guest: L('Человек!', 'Survivor!') };
  // Свои материалы: тело великана светлее модели, как у остальных тварей
  const hide = new T.MeshLambertMaterial({ vertexColors: true, color: new T.Color(1.9, 1.9, 1.9) });
  const SPOTS = [[0, -18.5], [24, -22], [-24.5, -22], [0.5, -25.5], [-12, -25.5], [13, -25.5], [24.5, -10], [-25, -10]];
  let f = null;
  const wx = () => g.townX() + f.x, far = () => hypot(wx() - hero.x, f.z - hero.z), still = () => hypot(hero.vx, hero.vz) < 1;

  // Свободное место: не вплотную к домам, не перед дверью и не за домом, где его не видно
  function spot(room) {
    const ok = SPOTS.filter(([x, z]) => g.houses.every(h => max(abs(h.x - x) - 4.2, abs(h.z - z) - 3.4) > room && hypot(h.dx - x, h.dz - z) > 5 && !(abs(h.x - x) < 7 && h.z > z && h.z - z < 11)));
    return ok[Math.floor(R(ok.length))] || [24.5, -10];
  }
  function choose(S) {
    const shuffle = a => a.map(v => [R(), v]).sort((x, y) => x[0] - y[0]).map(p => p[1]), all = ['giant', 'guest', 'bell', 'safe'];
    if (S.fresh && S.night === 1) return null; // первый город учит углю и ящикам
    if (!S.finds || !S.finds.length) S.finds = S.fresh ? all : shuffle(all);
    const i = max(0, S.finds.findIndex(k => k !== 'guest' || S.riders.length < S.wagons));
    return S.finds.splice(i, 1)[0];
  }
  function clear() { if (f) { for (const o of f.objs) town.remove(o); f = null; } }
  const add = o => { town.add(o); f.objs.push(o); return o; };

  // Город построен: поставить находку этой ночи
  function plan(kind) {
    const S = g.S();
    if (!kind && S.findNight === S.night) return;
    S.findNight = S.night; clear(); kind = kind || choose(S); if (!kind) return;
    const [x, z] = spot(kind === 'giant' ? 4.2 : 2.4);
    f = { kind, x, z, objs: [], t: 0, done: false, size: { giant: [3, 3], bell: [2.6, 2.6], safe: [2.2, 1.6], guest: [2.6, 2.2] }[kind] };
    f.glow = add(halo('#ffd483', 9, 0.6)); f.glow.material.depthTest = false; f.glow.position.set(x, 2, z + 1);
    if (kind === 'giant') {
      if (window.Arts && window.Arts.has('brute')) { // тот же громила, что и в погоне: врос в мостовую по пояс, дышит, глаза закрыты
        const o = f.obj = add(window.Arts.person('brute')); o.scale.setScalar(1.8); o.position.set(x, -1.9, z); o.rotation.y = -PI / 2 + 0.3; o.live.body.setColorAt(0, new T.Color(1.7, 1.6, 1.7)); f.eyes = o.live.eyes;
      } else {
        const o = f.obj = add(puppet(M.foe('brute'))); o.scale.setScalar(1.8); o.position.set(x, -1.1, z); o.rotation.y = -PI / 2 + 0.3;
        o.children[0].material = hide; for (const { o: leg } of o.limbs) leg.material = hide; f.eyes = o.children[1];
      }
      f.eyes.visible = false; f.red = add(halo('#ff4a3a', 7, 0)); f.red.position.set(x, 3.4, z + 1.6); f.look = 'sleep'; f.wait = 2;
    }
    if (kind === 'bell') { add(model(prop('belfry'))).position.set(x, 0, z); f.bell = add(model(prop('bell'))); f.bell.position.set(x, 5.6, z); }
    if (kind === 'safe') { add(model(prop('safe'))).position.set(x, 0, z); f.door = add(model(prop('door'))); f.door.position.set(x - 0.85, 0, z + 0.72); }
    if (kind === 'guest') {
      add(model(def('eventstand', () => M.event('stand')))).position.set(x, 0, z);
      f.role = trip.pickRole(S.riders.map(r => r.role));
      f.obj = add(puppet(def('rider' + f.role, () => M.rider(f.role)))); f.obj.position.set(x, 1.1, z); f.walk = 0;
    }
  }
  // Поезд подъезжает: разложить добычу вокруг великана. Если такой спутник уже подсел по дороге, в городе ждёт другой
  function open() {
    if (f && f.kind === 'guest' && g.S().riders.some(r => r.role === f.role)) {
      const { x, y, z } = f.obj.position; town.remove(f.obj); f.objs = f.objs.filter(o => o !== f.obj); f.role = trip.pickRole(g.S().riders.map(r => r.role));
      f.obj = add(puppet(def('rider' + f.role, () => M.rider(f.role)))); f.obj.position.set(x, y, z);
    }
    if (!f || f.kind !== 'giant' || f.loot) return;
    f.loot = [['scrap', 2, 0.2], ['coal', 1, 1.0], ['crate', 1, 1.65], ['coal', 1, 2.3], ['scrap', 2, 2.95]].map(([kind, n, a]) => g.lay(kind, n, wx() + cos(a) * 4, f.z + sin(a) * 4));
  }

  // Шаг находки. Возвращает подсказку или null.
  function step(dt) {
    if (!f) return null;
    const S = g.S(), d = far(), clock = g.clock(); f.t += dt;
    f.glow.material.opacity = f.done ? 0 : 0.5 + sin(clock * 3) * 0.12;
    if (!f.done && !(f.kind === 'guest' && f.with)) g.edge('find', f.look === 'open' ? L('Замри!', 'Freeze!') : NAMES[f.kind], wx(), { giant: 6, bell: 8, safe: 3.6, guest: 4.6 }[f.kind], f.z, f.look === 'open' ? '#ff6a5c' : f.look === 'stir' ? '#ffb04a' : '#ffd48a');
    if (f.solid !== false) g.pushOut(hero, wx(), f.z, f.size, 0.45);
    return { giant, bell, safe, guest }[f.kind](dt, d, S, clock);
  }

  // Раз, два, три, замри: пока глаза закрыты, иди. Открыл глаза, стой.
  function giant(dt, d, S, clock) {
    if (f.foe) { if (f.foe.hp <= 0 && !f.paid) { f.paid = true; for (let i = 0; i < 4; i++) g.dropLoot('scrap', f.foe.x, f.foe.z); const n = g.earn(8); big(L(`Великан повержен! +${n} монет`, `Giant down! +${n} coins`), '#ffd070'); } return null; }
    if (f.done) return null;
    f.wait -= dt; f.obj.scale.set(1.8, 1.8 * (1 + sin(clock * 1.6) * 0.035), 1.8);
    if (f.wait <= 0) {
      if (f.look === 'sleep') { f.look = 'stir'; f.wait = 0.55; if (d < 13) play('search'); }
      else if (f.look === 'stir') { f.look = 'open'; f.wait = R(1, 1.6); f.eyes.visible = true; f.grace = 0.25; if (d < 13) play('tap'); }
      else { f.look = 'sleep'; f.wait = R(1.5, 2.8); f.eyes.visible = false; }
    }
    f.obj.rotation.z = f.look === 'stir' ? sin(clock * 34) * 0.035 : 0; f.red.material.opacity = lerp(f.red.material.opacity, f.look === 'open' ? 0.9 : 0, ease(12, dt));
    if (f.look === 'sleep' && R() < dt * 1.6) { pop('z', wx() + R(-0.5, 0.5), 4.6, f.z); if (d < 13) play('snore'); }
    if (f.look === 'open') { f.grace -= dt; if (f.grace < 0 && d < 7.5 && !still()) return wake(); }
    if (f.loot && f.loot.every(i => i.state !== 'pop')) { f.done = true; const n = g.earn(8); play('merge'); big(L(`Не разбудил! +${n} монет`, `Not a sound! +${n} coins`), '#ffd070'); return null; }
    return d < 11 ? f.look === 'open' ? L('Замри! Он смотрит', 'Freeze! He is looking') : f.look === 'stir' ? L('Шевелится… остановись!', 'He stirs… stop!') : L('Спит. Забирай добычу и замирай, когда откроет глаза', 'Asleep. Grab the loot and freeze when he opens his eyes') : null;
  }
  function wake() {
    f.done = true; f.solid = false; f.obj.visible = f.red.visible = false; f.look = '';
    f.foe = g.spawn('brute', wx(), f.z) || { hp: 1 }; Object.assign(f.foe, { big: 1.8, hp: f.foe.hp * 2.5, born: 1 });
    big(L('Великан проснулся!', 'The giant is awake!'), '#ff6a5c'); play('wake'); g.shake(0.7); burst(wx(), 1, f.z, 16, { color: '#5c5a70', a: 0.7, b: 2.4, life: 1 }, 5);
    return null;
  }

  // Звон собирает тварей у колокольни, потом колокол падает на них.
  function bell(dt, d, S, clock) {
    const o = f.bell;
    if (f.done) { if (f.v !== undefined && o.position.y > 0.1) { f.v += 40 * dt; o.position.y = max(0.1, o.position.y - f.v * dt); if (o.position.y <= 0.1) crush(S); } return null; }
    if (!f.ring) {
      if (d < 3.4 && still()) { f.pull = (f.pull || 0) + dt; o.rotation.x = sin(f.pull * 14) * 0.12; g.progress(f.pull / 0.7); if (f.pull > 0.7) { f.ring = 8; play('bell'); big(L('Дон-н-н!', 'Dong!'), '#ffd483'); } } else f.pull = 0;
      return d < 9 ? g.foes().length < 3 ? L('Колокол накроет тварей. Сейчас их мало: вернись, когда соберутся', 'The bell crushes beasts. Few are here now: come back when they gather') : L('Встань у колокольни: твари сбегутся на звон', 'Stand by the belfry: beasts will run to the sound') : null;
    }
    f.ring -= dt; o.rotation.x = sin(clock * 7) * 0.55; const beat = Math.floor(clock * 7 / PI); if (beat !== f.beat) { f.beat = beat; play('bell'); burst(wx(), 5.6, f.z, 4, { spark: true, color: '#ffd483', a: 0.25, b: 0.05 }, 4); }
    tag('ring', String(Math.ceil(f.ring)), wx(), 3.2, f.z, '#ff8a6a');
    if (f.ring <= 0) { f.done = true; f.v = 2; }
    return L('Твари бегут на звон. Обыскивай дома, пока тихо!', 'The beasts chase the sound. Search while it lasts!');
  }
  function crush(S) {
    let n = 0; for (const o of g.foes()) if (o.hp > 0 && hypot(o.x - wx(), o.z - f.z) < 6.5) { g.hurtFoe(o, 1e7); n++; }
    f.bell.rotation.x = 0.25; g.shake(1); g.slow(0.35); play('explode'); play('ram'); boom(wx(), 2, f.z, 300, '#ffd483'); burst(wx(), 0.6, f.z, 26, { color: '#6b6478', a: 0.8, b: 2.6, life: 1.1 }, 8);
    S.noise = max(0, S.noise - 35); for (let i = 0; i < min(5, Math.ceil(n / 2)); i++) g.dropLoot('scrap', wx(), f.z + 2.6);
    big(n ? L(`Колокол накрыл тварей: ${n}`, `Crushed by the bell: ${n}`) : L('Колокол упал. Стало тише', 'The bell fell. It is quieter now'), '#ffd483');
  }

  // Долго и шумно, зато монеты. Начатое не пропадает.
  function safe(dt, d, S) {
    if (f.done) { f.door.rotation.y = lerp(f.door.rotation.y, -1.9, ease(5, dt)); return null; }
    if (d < 3.1 && still()) {
      f.k = (f.k || 0) + dt / 4.5 * (1 + 0.15 * g.lv('hands')); g.addNoise(dt * 5.5); g.progress(f.k);
      if (R() < dt * 16) puff(wx() + R(-0.2, 0.5), 1.1, f.z + 0.9, { spark: true, color: '#ffc04a', a: 0.22, b: 0.03, g: 9, vx: R(-3, 3), vy: R(1, 4), vz: R(1, 3), life: 0.5 });
      f.tick = (f.tick || 0) - dt; if (f.tick < 0) { f.tick = 0.3; play('lock'); }
      if (f.k >= 1) {
        f.done = true; const n = g.earn(min(26, 10 + S.night * 4)); play('safe'); play('coins'); g.shake(0.4); big(L(`Сейф открыт! +${n} монет`, `Safe cracked! +${n} coins`), '#ffd070');
        burst(wx(), 1.2, f.z + 1, 24, { spark: true, color: '#ffd070', a: 0.4, b: 0.05, g: 9 }, 6); for (let i = 0; i < 4; i++) g.dropLoot('scrap', wx(), f.z + 1.8);
      }
      return L('Вскрываю сейф… Шумно!', 'Cracking the safe… It is loud!');
    }
    return d < 9 ? f.k ? L(`Сейф вскрыт на ${Math.floor(f.k * 100)}%. Вернись и закончи`, `Lock picked: ${Math.floor(f.k * 100)}%. Come back to finish`) : L('Сейф: стой рядом, пока не вскроешь', 'A safe: stand by it until it opens') : null;
  }

  // Человек бежит за героем и замирает от страха, если рядом тварь.
  function guest(dt, d, S, clock) {
    if (f.done) { if (!(f.note > 0)) return null; f.note -= dt; return trip.about(f.role, f.note); }
    const o = f.obj, X = g.townX();
    if (!f.with) {
      o.position.y = 1.1 + abs(sin(clock * 6)) * 0.3; o.rotation.y = atan2(-(hero.z - f.z), hero.x - wx());
      if (d < 3.2) { f.with = true; o.position.y = 0; o.position.z = f.z + 1.8; f.solid = false; play('hook'); big(L('Веди его к поезду!', 'Lead them to the train!'), '#ffd08a'); f.glow.visible = false; }
      return d < 11 ? L('Подойди к человеку и доведи его до поезда', 'Reach the survivor and lead them to the train') : null;
    }
    const x = X + o.position.x, z = o.position.z, dx = hero.x - x, dz = hero.z - z, k = hypot(dx, dz) || 1, scared = g.foes().some(q => q.hp > 0 && hypot(q.x - x, q.z - z) < 2.8);
    const v = scared || k < 1.7 ? 0 : 6.3; f.walk += v * dt * 2.1;
    const at = { x: x + dx / k * v * dt, z: z + dz / k * v * dt, turn: f.turn }; g.around(at, hero, v * dt, 0.4); f.turn = at.turn;
    o.position.set(at.x - X, scared ? -0.25 : at.z > -4.3 ? 0.3 : 0, at.z); o.rotation.y = atan2(-dz, dx); for (const { o: leg, l } of o.limbs) leg.rotation.z = v ? sin(f.walk + l.ph) * l.amp : 0;
    if (scared || k > 9) g.edge('find', scared ? L('Страшно!', 'Help!') : L('Подожди!', 'Wait!'), at.x, 3, at.z, scared ? '#ff8a7a' : '#ffd48a');
    if (at.z > -5.4 && at.x > train.x - g.tail() - 1 && at.x < train.x + 2) aboard();
    return scared ? L('Он боится. Отгони тварь рядом с ним', 'They\'re scared. Kill the beast next to them') : k > 9 ? L('Не убегай далеко: он отстал', 'Slow down: they fell behind') : L('Веди человека к поезду', 'Lead the survivor to the train');
  }
  function aboard() {
    const o = f.obj; f.done = true; f.objs = f.objs.filter(q => q !== o); town.remove(o);
    trip.board(f.role, o, V(g.townX() + o.position.x - train.x, o.position.y, o.position.z)); f.note = Meta.save.home[f.role] ? 4 : 6.5;
  }
  // Поезд уходит: спутник, который почти добежал, успевает запрыгнуть
  const waiting = () => !!f && f.kind === 'guest' && !!f.with && !f.done, close = () => abs(f.obj.position.x + g.townX() - train.x + 8) < 16 && f.obj.position.z > -13;
  // Ответ: true, если спутник остался в городе
  function leave() { if (!waiting()) return false; if (close()) { aboard(); return false; } f.done = true; return true; }
  return {
    plan, open, step, leave, clear, lonely: () => waiting() && !close(),
    get now() { return f; }, wx: () => (f ? wx() : 0),
    // Куда бегут твари: на звон, если герой не под носом
    lure: q => (f && f.ring > 0 && !f.done && hypot(q.x - hero.x, q.z - hero.z) > 2.6 ? { x: wx(), z: f.z } : null),
    near: (x, z, r) => !!f && hypot(f.x - x, f.z - z) < r,
  };
};
