// Вагоны: у каждого своя прочность и свой вид. Разбитый вагон отрывается вместе с пушками, поэтому лишний вагон это щит.
// main.js создаёт Cars(g) и зовёт reset, step, hit, drop. Сами вагоны лежат в S.cars: { kind, hp, max, fire, loose, ... }, первый стоит за кабиной.
(function () {
  'use strict';
  const M = window.Models, K = () => window.Kit.make(), PI = Math.PI;
  const DARK = '#1e2633', IRON = '#3a4658', STEEL = '#7d8da3', COPPER = '#d8814a', WOOD = '#6f4a3b', DEEP = '#4a2f2c', AMBER = '#ffc46b', GOLD = '#f2b56a';

  // Общая основа: рама, кузов, карниз, крыша, фонари. Размеры те же, что у Models.wagon(): длина 7, крыша на 3.42.
  function shell(s, g, paint, o = {}) {
    s.box(7, .32, 2.13, DARK, { y: .95 }).box(6.82, 2.05, 2.46, paint, { y: 2.06 }).box(7, .2, 2.84, o.eave || DARK, { y: 3.17 }).box(6.94, .15, 2.44, o.roof || '#344052', { y: 3.345 });
    for (const m of [-1, 1]) s.box(.5, .14, .27, COPPER, { x: m * 3.61, y: .95 });
    for (const k of [-1, 1]) {
      s.box(6.83, .11, .144, COPPER, { y: 1.2, z: k * 1.27 }).box(6.96, .064, .104, o.trim || GOLD, { y: 3.08, z: k * 1.363 });
      for (const m of [-1, 1]) { s.box(.12, 1.98, .13, DEEP, { x: m * 3.3, y: 2.09, z: k * 1.27 }).box(.45, .24, .27, IRON, { x: m * 2.157, y: .81, z: k * 1.03 }).box(.12, .38, .19, COPPER, { x: 3.35 * m, y: 2.68, z: k * 1.35 }); g.box(.145, .22, .2, o.lamp || '#ffcd7a', { x: 3.35 * m, y: 2.68, z: k * 1.36 }); }
    }
  }
  const both = fn => { fn(1); fn(-1); };
  const LOOK = {
    // Клёпаная сталь, смотровые щели, шипы по бокам
    iron(s, g) {
      shell(s, g, '#4d5d73', { roof: '#2b3646', trim: STEEL, lamp: '#ff6a4a' });
      both(k => {
        for (let i = -2; i <= 2; i++) { const x = i * 1.34; s.box(1.26, 1.62, .2, i % 2 ? '#6c7f98' : '#7f93ab', { x, y: 2.12, z: k * 1.36, rx: -k * .06 }); for (const a of [-.48, .48]) for (const y of [1.5, 2.75]) s.box(.13, .13, .1, COPPER, { x: x + a, y, z: k * 1.48 }); }
        for (const x of [-2.4, 0, 2.4]) { s.box(1, .34, .12, DARK, { x, y: 2.42, z: k * 1.47 }); g.box(.82, .12, .1, '#ff8a4a', { x, y: 2.42, z: k * 1.52 }); }
        for (let i = -3; i <= 3; i++) s.cone(.17, .8, 5, STEEL, { x: i * .98, y: 1.62, z: k * 1.86, rx: k * PI / 2 });
        s.box(6.7, .5, .24, IRON, { y: 1.12, z: k * 1.5, rx: -k * .3 });
      });
      for (const x of [-3.2, 0, 3.2]) s.box(.3, .24, 2.5, STEEL, { x, y: 3.45 });
    },
    // Ящики и снаряды вдоль бортов, лента патронов
    guns(s, g) {
      shell(s, g, '#8a4a24', { roof: '#3b3036', trim: '#ffcf5a' });
      both(k => {
        s.box(6.4, .16, .5, WOOD, { y: 1.52, z: k * 1.5 }).box(6.4, .1, .12, COPPER, { y: 2.02, z: k * 1.68 });
        for (let i = 0; i < 9; i++) { const x = -2.8 + i * .7; s.cyl(.16, .16, .62, 7, i % 3 ? '#d9a04a' : '#b8482f', { x, y: 1.9, z: k * 1.48 }); s.cone(.16, .32, 7, i % 3 ? COPPER : '#ffd483', { x, y: 2.36, z: k * 1.48 }); }
        for (const x of [-2.2, 2.2]) s.box(1.5, .5, .12, DEEP, { x, y: 2.72, z: k * 1.28 }); g.box(1.24, .26, .1, '#ffb04a', { x: -2.2, y: 2.72, z: k * 1.32 }).box(1.24, .26, .1, '#ffb04a', { x: 2.2, y: 2.72, z: k * 1.32 });
        s.cyl(.52, .52, .12, 10, '#ffcf5a', { y: 2.68, z: k * 1.36, rx: PI / 2 }).cyl(.38, .38, .14, 10, '#a5321f', { y: 2.68, z: k * 1.38, rx: PI / 2 }); for (const r of [0, PI / 2]) s.box(.9, .09, .06, '#ffe9a8', { y: 2.68, z: k * 1.47, rz: r });
      });
      s.box(.8, .5, 1.5, '#7a6a3a', { y: 3.68 }).box(.86, .1, 1.56, COPPER, { y: 3.72 });
    },
    // Кузница на ходу: труба, горн, большая шестерня
    smith(s, g) {
      shell(s, g, '#1f6b66', { roof: '#2b3f4a', trim: '#9fffd8', lamp: '#8fffe0' });
      both(k => {
        s.box(2.3, 1.5, .14, DARK, { x: -2, y: 2.05, z: k * 1.27 }); g.box(2, 1.2, .1, '#ff9a3a', { x: -2, y: 2.02, z: k * 1.31 }); s.box(2.1, .12, .12, IRON, { x: -2, y: 2.05, z: k * 1.36 }).box(.12, 1.3, .12, IRON, { x: -2, y: 2.05, z: k * 1.36 });
        s.cyl(.72, .72, .16, 12, GOLD, { x: 1.35, y: 2.12, z: k * 1.36, rx: PI / 2 }).cyl(.34, .34, .22, 10, DARK, { x: 1.35, y: 2.12, z: k * 1.38, rx: PI / 2 }); for (let i = 0; i < 8; i++) { const a = i * PI / 4; s.box(.28, .28, .16, GOLD, { x: 1.35 + Math.cos(a) * .8, y: 2.12 + Math.sin(a) * .8, z: k * 1.36, rz: a }); }
        for (const x of [2.55, 2.95]) s.box(.12, 1.3, .1, STEEL, { x, y: 2.1, z: k * 1.36, rz: .16 }); s.box(.44, .24, .14, STEEL, { x: 2.46, y: 2.8, z: k * 1.38, rz: .16 });
      });
      s.cyl(.26, .3, 1.1, 8, DARK, { x: 0, y: 3.95, z: -.72 }).cyl(.36, .36, .14, 8, COPPER, { x: 0, y: 4.48, z: -.72 }).box(1, .34, .5, '#4a5a66', { x: 0, y: 3.6, z: .5 }).box(.6, .2, .4, STEEL, { x: .1, y: 3.86, z: .5 });
    },
    // Открытый кузов с горой угля, пушки стоят на двух помостах
    coal(s, g) {
      shell(s, g, '#4a3a34', { roof: '#241f24', trim: COPPER, lamp: '#ff9a4a' });
      both(k => {
        for (let i = -3; i <= 3; i++) s.box(.2, 1.9, .2, '#6e4a34', { x: i, y: 2.06, z: k * 1.34 }); s.box(6.7, .2, .18, COPPER, { y: 2.55, z: k * 1.38 });
        for (let i = 0; i < 11; i++) s.rock(.36 + (i * 7 % 4) * .06, i % 3 ? '#171c28' : '#2a3140', { x: -3 + i * .6, y: 3.5 + (i % 2) * .1, z: k * (1.02 - (i % 3) * .1), ry: i });
        for (const x of [-2, .6, 2.6]) g.rock(.16, '#ff7a2e', { x, y: 3.62, z: k * 1.05 });
        s.box(.9, .9, .12, '#241f24', { x: 0, y: 1.9, z: k * 1.46 }); g.rock(.26, '#ff8a3a', { x: 0, y: 1.88, z: k * 1.52, sz: .5 });
      });
      for (const [x, z, r] of [[0, 0, .62], [-.35, .4, .4], [.4, -.35, .44], [3.1, 0, .42], [-3.1, 0, .42]]) s.rock(r, '#1b2130', { x, y: 3.55, z }); for (const x of [-1.7, 1.7]) s.box(1.9, .12, 1.9, WOOD, { x, y: 3.42 });
    },
    // Синий вагон с сейфовой дверью и золотом
    bank(s, g) {
      shell(s, g, '#2f4a9a', { roof: '#26305a', trim: '#ffd84a', eave: '#26305a' });
      both(k => {
        s.box(6.84, .3, .1, '#ffd84a', { y: 1.5, z: k * 1.27 }).cyl(.86, .86, .16, 14, STEEL, { y: 2.16, z: k * 1.34, rx: PI / 2 }).cyl(.66, .66, .18, 14, IRON, { y: 2.16, z: k * 1.37, rx: PI / 2 }).cyl(.2, .2, .26, 8, '#ffd84a', { y: 2.16, z: k * 1.42, rx: PI / 2 }); for (let i = 0; i < 3; i++) s.box(1.1, .1, .1, '#ffd84a', { y: 2.16, z: k * 1.5, rz: i * PI / 3 });
        for (const x of [-2.35, 2.35]) { s.box(1.5, 1, .12, '#1c2a5c', { x, y: 2.36, z: k * 1.27 }); g.box(1.26, .76, .1, '#ffe9a0', { x, y: 2.36, z: k * 1.31 }); for (const a of [-.4, 0, .4]) s.box(.08, .9, .1, '#ffd84a', { x: x + a, y: 2.36, z: k * 1.38 }); }
      });
      s.box(.9, .3, 1.3, '#7a5a2a', { y: 3.56 }); for (let i = 0; i < 5; i++) g.box(.34, .16, .22, i % 2 ? '#ffd84a' : '#ffbf2e', { x: -.2 + (i % 2) * .4, y: 3.8 + (i > 3 ? .16 : 0), z: -.42 + i % 3 * .42 });
    },
    // Тёмный вагон с катушками и громоотводами
    storm(s, g) {
      shell(s, g, '#3a2f5e', { roof: '#231d3c', trim: '#7fe6ff', lamp: '#8ff0ff' });
      both(k => {
        for (const x of [-2.5, -.85, .85, 2.5]) { s.box(1.1, 1.36, .12, '#231d3c', { x, y: 2.12, z: k * 1.28 }); g.box(.12, 1.16, .08, '#7fe6ff', { x: x - .24, y: 2.12, z: k * 1.35, rz: .22 }).box(.12, .9, .08, '#c8f6ff', { x: x + .2, y: 2.1, z: k * 1.35, rz: -.22 }); }
        g.box(6.6, .07, .07, '#7fe6ff', { y: 1.42, z: k * 1.36 });
        for (const x of [-3.05, 3.05]) { for (let i = 0; i < 4; i++) s.cyl(.26 - i * .03, .28 - i * .03, .1, 8, COPPER, { x, y: 3.52 + i * .17, z: k * .86 }); s.cyl(.06, .06, .8, 6, STEEL, { x, y: 3.9, z: k * .86 }); g.ball(.17, '#a8f4ff', { x, y: 4.36, z: k * .86 }); }
      });
      s.cyl(.4, .52, .3, 8, IRON, { y: 3.56 }).cyl(.08, .1, 1.5, 6, STEEL, { y: 4.3 }); g.rock(.24, '#c8f6ff', { y: 5.1, sy: 1.5 });
    },
  };
  // Кузов вагона: Models.car, если Астра его сделает, иначе эти
  M.car = M.car || (kind => { const make = LOOK[kind]; if (!make) return M.wagon(0); const s = K(), g = K(); make(s, g); return { solid: s.build(), glow: g.build(), roof: 3.42 }; });

  window.Cars = g => {
    const { T, L, R, scene, train, clamp, lerp, ease, play, voice, pop, big, puff, burst, boom, tracer, model, halo, tag, CAR_X, ROOF, LEN, SLOTS, track, places } = g;
    const { min, max, sin, cos } = Math, S = () => g.S(), $ = id => document.getElementById(id);
    // hp: крепость относительно обычного вагона, lure: насколько охотнее на него лезут твари
    const KINDS = {
      plain: { name: L('Вагон', 'Carriage'), what: L('два места для пушек', 'two gun mounts'), hp: 1 },
      iron: { name: L('Броневагон', 'Ironclad'), what: L('вдвое крепче, и твари лезут на него первым', 'twice as tough, and beasts go for it first'), hp: 2, lure: 2.6, wide: 1.12 },
      guns: { name: L('Оружейный вагон', 'Gun Car'), what: L('пушки на нём стреляют на 40% чаще', 'guns on it fire 40% faster'), hp: 1, wide: 1.24 },
      smith: { name: L('Вагон-мастерская', 'Workshop Car'), what: L('на ходу чинит весь поезд', 'repairs the whole train on the move'), hp: 1 },
      coal: { name: L('Угольный вагон', 'Coal Car'), what: L('+3 угля сейчас и каждую ночь', '+3 coal now and every night'), hp: 1 },
      bank: { name: L('Почтовый вагон', 'Mail Car'), what: L('платит монеты за каждый рассвет, пока цел', 'pays coins every dawn while it survives'), hp: 0.8 },
      storm: { name: L('Грозовой вагон', 'Storm Car'), what: L('бьёт током всех, кто на нём висит', 'shocks every beast clinging to it'), hp: 1 },
    };
    const SPECIAL = Object.keys(KINDS).slice(1), BASE = 50, LOCO = 80, LOOSE = 5;
    const defs = {}, body = kind => defs[kind] || (defs[kind] = M.car(kind)), wheelsOf = places[0].def.wheels;
    // Корпус из депо и броня из города усиливают и паровоз, и вагоны
    const tough = () => (1 + 0.15 * g.lv('hull')) * (1 + 0.25 * S().up.armor) * S().grit, sizeOf = kind => BASE * KINDS[kind].hp * tough(), locoMax = () => LOCO * tough();
    const make = (kind, part = 1) => { const m = sizeOf(kind); return { kind, max: m, hp: m * part, fire: 0, burn: 0, loose: 0, hurt: 0, late: part, zap: 0 }; };
    const list = () => S().cars, has = kind => list().some(c => c.kind === kind && !c.loose);
    const whole = () => { const s = S(); let hp = s.hull, m = s.max; for (const c of s.cars) { hp += c.hp; m += c.max; } return { hp, max: m, k: hp / m }; };
    // Номер вагона под точкой мира x. -1: паровоз
    const at = x => { const off = train.x - x; return off < 7.2 || !list().length ? -1 : min(list().length - 1, Math.floor((off - 7.2) / LEN)); };
    const mid = i => (i < 0 ? -3.6 : CAR_X[i]); // середина вагона относительно носа
    // Куда лезет тварь: чаще в хвост, броневагон отвлекает на себя, до паровоза добираются немногие
    function aim() {
      const cars = list(); if (!cars.length) return R(2, 6.6);
      const w = cars.map((c, i) => (c.loose ? 0.05 : 1) * (KINDS[c.kind].lure || 1) * (i === cars.length - 1 ? 1.6 : 1)); let r = R(w.reduce((a, b) => a + b, 0.35));
      for (let i = 0; i < w.length; i++) if ((r -= w[i]) < 0) return -CAR_X[i] + R(-3.1, 3.1);
      return R(4.8, 7);
    }
    // Броня куплена: все стали крепче, прибавка сразу целая
    function rescale() { const s = S(), to = locoMax(); s.hull += to - s.max; s.max = to; for (const c of s.cars) { const m = sizeOf(c.kind); c.hp += m - c.max; c.max = m; } }
    // Починка: сначала то, что побито сильнее. Ответ: сколько починили.
    function mend(n) {
      const s = S(); let left = n;
      for (let guard = 0; left > 0.01 && guard < 60; guard++) {
        const all = [...s.cars.filter(c => !c.loose), { loco: true, hp: s.hull, max: s.max }].filter(c => c.hp < c.max - 0.01).sort((a, b) => a.hp / a.max - b.hp / b.max); if (!all.length) break;
        const c = all[0], add = min(left, c.max - c.hp, max(1, n / 6)); if (c.loco) s.hull += add; else c.hp += add; left -= add;
      }
      return n - left;
    }
    const heal = part => { const s = S(); s.hull = min(s.max, s.hull + s.max * part); for (const c of s.cars) if (!c.loose) c.hp = min(c.max, c.hp + c.max * part); };

    let news = 0; // первая потеря: время замирает на миг
    // Удар по вагону. floor: ниже этой доли прочность не падает (в дороге). Ответ: сколько снято.
    function hit(i, dmg, floor = 0) {
      const s = S(), c = s.cars[i];
      if (!c) { const was = s.hull; s.hull = max(floor * s.max, s.hull - dmg); s.hurt = 0.35; return max(0, was - s.hull); }
      if (c.loose) return 0;
      const was = c.hp; c.hp = max(floor * c.max, c.hp - dmg); c.hurt = 0.35;
      if (c.hp <= 0) { c.hp = 0; loosen(i); }
      return was - c.hp;
    }
    const armedAt = i => !!(g.slots()[2 * i] || g.slots()[2 * i + 1]);
    // pit: вагон висит над пропастью и упадёт, когда доедет до этой точки
    function loosen(i, pit) {
      const c = list()[i], first = Meta.first('loose'); c.fire = 0; c.first = first; c.pit = pit;
      c.loose = pit ? 9 : armedAt(i) ? LOOSE + (first ? 2 : 0) : 1.6; c.span = c.loose; if (first) news = 1.6;
      voice('creak', 'snap'); play('crash'); g.shake(0.7); g.slow(first ? 0.25 : 0.55); boom(train.x + CAR_X[i] + 3.8, 2.4, 1.4, 260, '#ffb35c');
      burst(train.x + CAR_X[i] + 3.8, 1.2, 0, 22, { spark: true, color: '#ffb35c', a: 0.4, b: 0.04, g: 9, vx: train.v * 0.8 }, 7);
      big(pit ? L('Хвост не проскочит!', 'The tail won\'t make it!') : L('Вагон отрывается!', 'A wagon is breaking off!'), '#ff6a5c');
    }

    // Рассвет или гибель босса: стая отступила, и команда успевает притянуть отрывающийся вагон обратно
    function hold() {
      list().forEach((c, i) => {
        if (!c.loose || c.pit) return; const x = train.x + CAR_X[i]; c.loose = 0; c.hp = c.max * 0.12; voice('coupled', 'hook'); play('merge'); g.shake(0.3); burst(x + 3.8, 1.2, 0, 18, { spark: true, color: '#9fffd0', a: 0.36, b: 0.04, g: 7, vx: train.v }, 6); pop(L('Вагон удержали!', 'Wagon saved!'), x, 6, 0, '#7fe0c0');
      });
    }

    // ---------- Потеря вагона ----------
    // how: 'tail' отстаёт, 'side' слетает набок, 'pit' падает в пропасть, 'prey' его тянет к себе босс (w.to: точка)
    let wrecks = [];
    function drop(i, how) {
      const s = S(), c = s.cars[i]; if (!c) return null; how = how || (i === s.cars.length - 1 ? 'tail' : 'side');
      const x = train.x + CAR_X[i] - train.slide[i], o = new T.Group(), def = body(c.kind), shellObj = model(def); o.add(shellObj); for (const part of [places[i].armor, places[i].scars]) if (part) { const q = model(part.def); q.scale.copy(part.scale); shellObj.add(q); }
      for (const w of wheelsOf) { const q = new T.Mesh(g.wheelGeo(w.r), g.solidMat); q.position.set(w.x, w.y, w.z); q.r = w.r; o.add(q); }
      const w = { o, how, kind: c.kind, x, y: 0.3, z: track(x), vx: train.v * (how === 'pit' ? 0.5 : 1), vy: how === 'side' ? 4.5 : 0, vz: how === 'side' ? (R() < 0.5 ? 6 : -6) : 0, spin: 0, roll: 0, tilt: 0, t: 0, riders: [], next: 0.2 };
      const gone = g.dropSlots(i); for (const m of gone.filter(Boolean)) { m.obj.position.set(m.side, ROOF - 0.3, 0); m.obj.scale.setScalar(1.1); o.add(m.obj); }
      w.guns = gone.filter(Boolean).length;
      s.cars.splice(i, 1); for (let j = i; j < CAR_X.length; j++) train.slide[j] = j < s.cars.length ? (train.slide[j + 1] || 0) + LEN : 0;
      o.position.set(x, w.y, w.z); scene.add(o); wrecks.push(w); s.lostCars = (s.lostCars || 0) + 1;
      // Кто висел на этом вагоне, остаётся с ним
      for (const f of g.foes()) { if (f.hp <= 0 || f.type === 'boss' || f.gold || f.plot) continue; const j = f.cling > 0 || f.on ? at(f.x) : -2; if (Math.abs(f.x - x) < 3.9 && (f.cling > 0 || f.on)) { f.ride = w; f.rx = f.x - x; f.rz = f.z; f.cling = 1; w.riders.push(f); } else if (j !== -2 || f.off > g.tail() - 1) f.off = aim(); }
      g.trip.shift(i, x); g.shifted(i);
      play(how === 'side' ? 'explode' : 'hook'); voice('uncouple', 'crash'); g.shake(how === 'side' ? 0.9 : 0.6); boom(x + 3, 2, 1, 340, '#ff9a4a'); burst(x + 3.6, 1, 0, 26, { spark: true, color: '#ffb35c', a: 0.4, b: 0.04, g: 9, vx: train.v * 0.7 }, 8); burst(x, 2.2, 0, 14, { color: '#6f4a3b', a: 0.5, b: 0.08, g: 11, vx: train.v * 0.6 }, 7);
      const chip = $('cars').children[i + 1]; if (chip) { chip.classList.add('gone'); }
      if (!s.cars.length) big(L('Вагонов не осталось!', 'No wagons left!'), '#ff6a5c');
      else if (w.guns) pop(L(`Потеряно пушек: ${w.guns}`, `Guns lost: ${w.guns}`), x, 5.5, 0, '#ff8a7a');
      return w;
    }
    // Босс погиб с вагоном в лапах: вагон падает на насыпь
    function release(w) { if (w.how === 'prey') Object.assign(w, { how: 'side', vx: train.v * 0.7, vy: 2, vz: -5, t: 0 }); }
    function moveWrecks(dt) {
      for (const w of wrecks) {
        w.t += dt; const o = w.o;
        if (w.how === 'prey') { const [px, py, pz] = w.to(); w.x = lerp(w.x + train.v * dt * max(0, 1 - w.t), px, ease(2.6, dt)); w.y = lerp(w.y, py, ease(3, dt)); w.z = lerp(w.z, pz, ease(3, dt)); w.tilt = lerp(w.tilt, 0.5, ease(1.5, dt)); w.roll = sin(w.t * 9) * 0.25; }
        else {
          const slow = w.how === 'tail' ? 5.5 : w.how === 'pit' ? 2 : 9; w.vx = max(w.how === 'pit' ? 3 : 0, w.vx - slow * dt); w.x += w.vx * dt;
          if (w.how !== 'tail') { w.vy -= (w.how === 'pit' ? 15 : 17) * dt; w.y += w.vy * dt; w.z += w.vz * dt; w.roll += (w.how === 'side' ? w.vz * 0.32 : 0.25) * dt * (w.down ? 0.2 : 1); w.tilt += (w.how === 'pit' ? 0.62 : 0.2) * dt * (w.down ? 0 : 1); }
          if (w.how === 'side' && w.y < 0.6 && w.vy < 0) { w.y = 0.6; if (!w.down) { w.down = true; g.shake(0.5); play('ram'); burst(w.x, 0.5, w.z, 18, { a: 0.8, b: 2.6, color: '#55627e', vx: w.vx * 0.5 }, 7); burst(w.x, 1, w.z, 14, { color: '#6f4a3b', a: 0.5, b: 0.08, g: 11, vx: w.vx * 0.5 }, 7); } w.vy = -w.vy * 0.25; w.vz *= 0.5; }
        }
        if ((w.next -= dt) <= 0) { w.next = R(0.1, 0.22); puff(w.x + R(-3, 3), w.y + R(2, 3.6), w.z + R(-1, 1), { a: 0.5, b: 2.2, life: 1.3, vy: R(1.5, 3), color: '#38343f' }); if (w.t < 3) puff(w.x + R(-3, 3), w.y + R(1.6, 3), w.z + 1.3, { spark: true, color: '#ff9a3a', a: 0.5, b: 0.05, vy: R(1.5, 3.5), life: 0.6 }); }
        // Далеко позади взрывается: было видно, что потеря настоящая
        if (w.how === 'tail' && !w.blown && w.t > 2.2) { w.blown = true; boom(w.x, 3, 0, 700, '#ff9a4a'); play('explode'); g.shake(0.35); burst(w.x, 2.4, 0, 34, { spark: true, color: '#ff9a4a', a: 0.9, b: 0.08, g: 5 }, 11); burst(w.x, 2.4, 0, 12, { color: '#3a3440', a: 1.4, b: 4, life: 1.6 }, 6); }
        o.position.set(w.x, w.y, w.z); o.rotation.set(w.roll, 0, w.how === 'pit' ? w.tilt : -w.tilt, 'YXZ'); for (const q of o.children) if (q.r) q.rotation.z -= w.vx * dt / q.r;
        for (const f of w.riders) { f.x = w.x + f.rx; f.y = 1.1 + w.y - 0.3; f.z = f.rz + w.z; f.ph += dt * 9; }
      }
      wrecks = wrecks.filter(w => { const live = w.how === 'prey' ? !w.eaten : w.x > train.x - 88 && w.y > -40 && w.t < 9; if (!live) { scene.remove(w.o); for (const f of w.riders) f.hp = 0; } return live; });
    }

    // ---------- Огонь: жжёт вагон и через несколько секунд перекидывается на соседний. Сбивают паром: держать палец на огне. ----------
    const FIRE = { dps: 0.055, spread: 5.5, douse: 1.5 };
    const flames = CAR_X.map(() => { const h = halo('#ff7a2e', 11, 0); h.visible = false; h.renderOrder = 3; scene.add(h); return h; });
    function ignite(i, power = 1) { const c = list()[i]; if (!c || c.loose) return false; if (!c.fire) { c.burn = 0; play('fire'); boom(train.x + CAR_X[i], ROOF + 1, 1, 260, '#ff8a3a'); } c.fire = max(c.fire, power); return true; }
    const burning = () => list().findIndex(c => c.fire > 0);
    // Языки пламени: внешний слой красный, внутренний жёлтый
    // Язык пламени: изогнутая капля, к кончику темнеет и тает
    const tongue = new T.LatheGeometry([[0.3, -0.1], [0.44, 0.18], [0.4, 0.5], [0.24, 0.95], [0.1, 1.38], [0, 1.75]].map(p => new T.Vector2(...p)), 9); { const q = tongue.attributes.position, c = new Float32Array(q.count * 3); for (let i = 0; i < q.count; i++) { const y = Math.max(0, q.getY(i)) / 1.75; q.setX(i, q.getX(i) + Math.sin(y * 4) * 0.16 * y); q.setZ(i, q.getZ(i) + Math.cos(y * 5) * 0.1 * y); const k = Math.pow(1 - y, 1.3); c.set([0.15 + k, (0.1 + k) * (0.45 + 0.55 * k), k * k * 0.6], i * 3); } tongue.setAttribute('color', new T.BufferAttribute(c, 3)); }
    const TONGUES = 13, blaze = ['#ff5210', '#ffc23a'].map((color, k) => { const m = new T.InstancedMesh(tongue, new T.MeshBasicMaterial({ color, vertexColors: true, fog: false, transparent: true, opacity: k ? 0.9 : 0.75, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }), CAR_X.length * TONGUES); m.frustumCulled = false; m.count = 0; m.renderOrder = 2; scene.add(m); return m; });
    const bm = new T.Matrix4(), bq = new T.Quaternion(), be = new T.Euler(), bp = new T.Vector3(), bs = new T.Vector3();
    function drawFire() {
      const t = g.clock(), wind = g.mode() === 'chase' ? -0.35 : 0; let n = 0;
      list().forEach((c, i) => {
        if (!(c.fire > 0)) return; const x0 = train.x + CAR_X[i] - train.slide[i], big = 0.45 + c.fire * 0.75;
        for (let j = 0; j < TONGUES; j++, n++) {
          const side = j % 3 - 1, x = x0 - 3.1 + j / (TONGUES - 1) * 6.2, z = side * 1.15 + sin(j * 5.1) * 0.25, h = big * (0.85 + sin(t * (9 + j % 4) + j * 2.3) * 0.32 + sin(t * 17 + j) * 0.14) * (side ? 0.85 : 1.25);
          for (let k = 0; k < 2; k++) blaze[k].setMatrixAt(n, bm.compose(bp.set(x, side ? ROOF - 0.55 : ROOF - 0.1, track(x) + z), bq.setFromEuler(be.set(wind + sin(t * 7 + j) * 0.14, 0, 0.42 + sin(t * 6 + j * 1.7) * 0.16)), bs.set(big * (k ? 0.62 : 1.15), max(0.05, h * (k ? 0.72 : 1.35)), big * (k ? 0.62 : 1.15))));
        }
      });
      for (const m of blaze) { m.count = n; m.instanceMatrix.needsUpdate = true; }
    }
    // Босс тянет вагон: k от 0 до 1, вагон дрожит и приподнимается
    const pulls = CAR_X.map(() => 0), tug = (i, k) => { if (i >= 0) pulls[i] = k; };
    // Струя пара из паровоза в горящий вагон, пока держат палец
    function douse(i, dt) {
      const c = list()[i]; if (!c || !c.fire) return; c.fire = max(0, c.fire - dt * FIRE.douse / (g.S().hard ? 1.25 : 1)); const x = train.x + CAR_X[i], z = track(x);
      for (let n = 0; n < 2; n++) { const k = R(), hx = g.hero.x, tx = x + R(-2.2, 2.2); puff(lerp(hx, tx, k), 5 + sin(k * PI) * 2.2, lerp(track(hx), z, k) + R(-0.3, 0.3), { vx: train.v + (tx - hx) * 0.6, vy: R(-1, 1), a: 0.35, b: 1.2, life: 0.4, color: '#e6f2ff' }); }
      if (R() < dt * 20) puff(x + R(-2.6, 2.6), ROOF + 0.4, z + R(-1, 1), { a: 0.6, b: 2, life: 0.7, vy: R(2, 4), vx: train.v * 0.7, color: '#dfe9f5' });
      if ((c.hiss = (c.hiss || 0) - dt) < 0) { c.hiss = 0.16; play('steam'); }
      if (!c.fire) { play('merge'); pop(L('Потушен!', 'Fire out!'), x, ROOF + 2.4, 0, '#9fffd0'); }
    }
    // Горящий вагон под пальцем
    function pickFire(x, y, toScreen) { let b = -1, d = 74; list().forEach((c, i) => { if (!c.fire) return; for (const dx of [-2, 0, 2]) { const p = toScreen(train.x + CAR_X[i] + dx, ROOF + 0.4, track(train.x + CAR_X[i])), k = Math.hypot(p.x - x, p.y - y); if (p.ok && k < d) { d = k; b = i; } } }); return b; }

    // ---------- Полоски над вагонами и маленький поезд в верхней строке ----------
    const barMat = () => new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { k: { value: 1 }, late: { value: 1 }, a: { value: 0 }, c: { value: new T.Color() } },
      vertexShader: 'varying vec2 p; void main(){ p = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: 'uniform float k, late, a; uniform vec3 c; varying vec2 p; void main(){ vec2 e = vec2(min(p.x, 1. - p.x) * 12., min(p.y, 1. - p.y)); if (min(e.x, 1.) * 1. < .12 && e.y < .12) discard; vec3 col = vec3(.02, .03, .06); float al = .72; if (e.y > .2 && p.x > .016 && p.x < .984) { float x = (p.x - .016) / .968; if (x < k) { col = c * (.82 + .3 * p.y); al = 1.; } else if (x < late) { col = vec3(1., .92, .8); al = .95; } } gl_FragColor = vec4(col, al * a);\n#include <colorspace_fragment>\n}' });
    const bars = CAR_X.map(() => { const m = new T.Mesh(new T.PlaneGeometry(5, 0.46), barMat()); m.visible = false; m.renderOrder = 7; m.frustumCulled = false; scene.add(m); return m; });
    const GOOD = '#74d69a', WARN = '#ffb84a', BAD = '#ff5a4a', tone = k => (k > 0.6 ? GOOD : k > 0.3 ? WARN : BAD);
    function paint(dt, camera) {
      const s = S(), mode = g.mode(), seen = ['drive', 'chase', 'raid'].includes(mode), fight = mode !== 'raid';
      s.hurt = max(0, (s.hurt || 0) - dt);
      bars.forEach((b, i) => {
        const c = s.cars[i], u = b.material.uniforms, k = c ? c.hp / c.max : 0; if (c) { c.hurt = max(0, c.hurt - dt); c.late = c.hurt > 0 ? max(c.late, k) : max(k, c.late - dt * 0.6); c.eye = c.hurt > 0 ? 2.2 : max(0, (c.eye || 0) - dt); }
        // В пути полоска видна только после удара: прочность и так есть в верхней строке
        const calm = mode === 'drive' && c && !(c.eye > 0 || c.loose || c.fire > 0), show = seen && c && !calm && !train.slide[i] && (k < 0.995 || c.hurt > 0) ? 1 : 0;
        u.a.value = lerp(u.a.value, show * (c && (c.hurt > 0 || fight) ? 1 : 0.65), ease(7, dt || 0.016)); b.visible = u.a.value > 0.02; if (!b.visible) return;
        const x = train.x + CAR_X[i] - train.slide[i]; b.position.set(x, 0.85, track(x) + 2.25); b.quaternion.copy(camera.quaternion);
        const away = c && c.loose ? clamp(c.loose / c.span, 0, 1) : -1; u.k.value = away < 0 ? k : away; u.late.value = away < 0 && c ? c.late : u.k.value; u.c.value.set(c && c.loose ? (sin(g.clock() * 22) > 0 ? '#ffffff' : BAD) : tone(k));
      });
      hud(); drawFire();
      flames.forEach((h, i) => { const c = s.cars[i]; h.visible = !!c && c.fire > 0; if (h.visible) { const x = train.x + CAR_X[i] - train.slide[i]; h.position.set(x, ROOF + 0.7, track(x) + 0.6); h.material.opacity = c.fire * (0.6 + sin(g.clock() * 23 + i) * 0.15); h.scale.setScalar(9 + sin(g.clock() * 17) * 0.8); } });
    }
    let shown = '';
    function hud() {
      const s = S(), box = $('cars'); if (!box) return; const n = s.cars.length + 1, menu = g.mode() === 'menu'; if (menu) return;
      while (box.children.length < n) { const e = document.createElement('i'); e.innerHTML = '<b></b><em></em>'; if (!box.children.length) e.className = 'loco'; box.append(e); }
      while (box.children.length > n && !box.querySelector('.gone')) box.lastChild.remove();
      const gone = box.querySelector('.gone'); if (gone && box.children.length > n) { gone.t = (gone.t || 0) + 1; if (gone.t > 24) gone.remove(); }
      const live = [...box.children].filter(e => !e.classList.contains('gone')), key = [];
      live.forEach((e, i) => {
        const c = i ? s.cars[i - 1] : { hp: s.hull, max: s.max, kind: 'loco', hurt: s.hurt }; if (!c) return; const k = clamp(c.hp / c.max, 0, 1);
        const cls = (i ? 'k-' + c.kind : 'loco') + (c.hurt > 0 ? ' hurt' : '') + (c.loose ? ' loose' : '') + (c.fire ? ' fire' : ''), h = Math.round(k * 100), id = cls + h; key.push(id); if (e.key === id) return; e.key = id;
        e.className = cls; e.firstChild.style.height = max(c.hp > 0 ? 8 : 0, h) + '%'; e.firstChild.style.background = tone(k);
      });
      shown = key.join();
    }

    // ---------- Шаг ----------
    const scarDefs = {}, WORN = [0.7, 0.4]; // ниже: пробоины, большие пробоины
    function step(dt) {
      const s = S(), mode = g.mode(), clock = g.clock(), fight = mode === 'chase' || mode === 'drive', calm = mode === 'menu' || mode === 'end'; news = max(0, news - dt);
      places.forEach((p, i) => {
        const c = s.cars[i]; if (!c) return;
        if (p.kind !== c.kind) { p.kind = c.kind; const d = body(c.kind); p.children[0].geometry = d.solid; p.children[1].geometry = d.glow; }
        p.rotation.z = -0.05 * pulls[i] + (pulls[i] ? sin(clock * 27) * 0.012 : 0); p.position.y += pulls[i] * 0.3; pulls[i] = max(0, pulls[i] - dt * 3);
        const k = c.hp / c.max, x = train.x + CAR_X[i] - train.slide[i], z = track(x), look = calm ? 0 : WORN.filter(w => k < w).length;
        if (p.look !== look || p.of !== c) {
          const same = p.of === c, mended = same && look < (p.look || 0); p.of = c; p.look = look; if (p.scars) p.remove(p.scars); p.scars = null;
          const d = look && (scarDefs[look] || (scarDefs[look] = g.ask('scars', look))); if (d) { p.add(p.scars = model(d)); p.scars.scale.z = KINDS[c.kind].wide || 1.03; }
          if (same && !calm && mode !== 'lost') { burst(x, 2.6, 1.6, mended ? 10 : 12, mended ? { spark: true, color: '#9fffd0', a: 0.28, b: 0.04, g: 6, vx: train.v } : { color: '#6f4a3b', a: 0.4, b: 0.08, g: 11, vx: train.v * 0.7 }, 5); if (!mended) play('crash'); }
        }
        if (calm) return;
        const wind = mode === 'chase' ? -9 : 0;
        if (k < 0.5 && R() < dt * (k < 0.25 ? 6 : 3)) puff(x + R(-2.6, 2.6), 3.5, z - 0.9, { vx: train.v * 0.4, vy: R(1.6, 2.8), vz: wind + R(-0.5, 0.5), a: 0.35, b: 1.7, life: 1.2, color: '#38343f' });
        if (k < 0.25 && R() < dt * 9) puff(x + (R() < 0.5 ? -1.9 : 1.7) + R(-0.4, 0.4), R(2.2, 2.8), z + 1.6, { spark: true, color: R() < 0.5 ? '#ff8a3a' : '#ffc45a', a: 0.5, b: 0.06, life: 0.5, vx: train.v * 0.8, vy: R(1.8, 3.2) });
        if (c.fire > 0) {
          c.burn += dt; g.harm(c.max * FIRE.dps * dt * (0.5 + c.fire * 0.5), i, 'fire');
          if (R() < dt * 26 * (0.35 + c.fire)) puff(x + R(-3, 3), ROOF + R(0.6, 1.8), z + R(-1.1, 1.2), { spark: true, color: ['#ff6a22', '#ffa034', '#ffd05a'][Math.floor(R(3))], a: R(0.16, 0.34), b: 0.03, life: R(0.5, 0.9), vx: train.v * 0.66, vy: R(3, 7), vz: wind * 0.4 });
          if (R() < dt * 5) puff(x + R(-2, 2), ROOF + 1.6, z, { a: 0.5, b: 2.4, life: 1.1, vx: train.v * 0.4, vy: 3, vz: wind, color: '#2a262f' });
          if (c.burn > FIRE.spread) { c.burn = 0; const to = [i - 1, i + 1].filter(j => s.cars[j] && !s.cars[j].fire && !s.cars[j].loose); if (to.length) { const j = to[Math.floor(R(to.length))]; ignite(j, 0.8); pop(L('Огонь перекинулся!', 'The fire spreads!'), train.x + CAR_X[j], ROOF + 2.6, 0, '#ff8a4a'); } }
        }
        // Горное ремесло на ходу: мастерская чинит, грозовой вагон бьёт прилипших
        if (fight && c.kind === 'smith' && !c.loose && !c.fire && whole().k < 0.999) { mend(whole().max * 0.0075 * dt); if (R() < dt * 3) { const j = Math.floor(R(s.cars.length)); puff(train.x + CAR_X[j] + R(-2.5, 2.5), 2.6, track(train.x + CAR_X[j]) + 1.6, { spark: true, color: '#9fffd0', a: 0.28, b: 0.04, vx: train.v, vy: 2 }); } }
        if (fight && c.kind === 'storm' && !c.loose && (c.zap -= dt) <= 0) {
          const prey = g.foes().filter(f => f.hp > 0 && !f.ride && f.cling > 0 && !f.gold && Math.abs(f.x - x) < 4.2); c.zap = prey.length ? 0.75 : 0.15;
          for (const f of prey.slice(0, 5)) { const a = g.V(x, ROOF + 1.9, z), b = g.V(f.x, f.y + 1.2, f.z), q = a.clone().lerp(b, 0.5).add(g.V(R(-0.6, 0.6), R(-0.3, 0.6), 0)); tracer(a, q, '#7fe6ff', 2, 0.12); tracer(q, b, '#c8f6ff', 2, 0.12); f.full = f.full || f.hp; g.hurtFoe(f, max(f.full * 0.22, 1)); f.slow = 1; } if (prey.length) { play('shot', 'tesla'); boom(x, ROOF + 1.6, z, 130, '#7fe6ff'); }
        }
        if (c.loose) {
          const was = c.loose; if (c.pit) { c.loose = max(0.02, (c.pit - x) / max(8, train.v)); if (x > c.pit) return void (c.fell = true); } else c.loose = c.loose - dt * (news > 0 ? 0.55 : 1) || -1e-3; p.rotation.x += sin(clock * 34) * 0.022;
          if (R() < dt * 40) puff(x + 3.7, R(0.7, 1.4), z + R(-0.4, 0.4), { spark: true, color: R() < 0.5 ? '#ffb35c' : '#fff0c0', a: 0.3, b: 0.04, vx: train.v * 0.6, vy: R(1, 5), g: 9, life: 0.6 });
          if (Math.ceil(was) !== Math.ceil(c.loose) && c.loose > 0) play('lock');
          if (armedAt(i)) { if (!calm && mode !== 'lost') tag('loose' + i, L('Забери пушки: ', 'Save the guns: ') + max(1, Math.ceil(c.loose)), x, -0.35, z + 2.25, '#ff9a8a'); } else if (c.loose > 1 && !c.pit) c.loose = 1; // пушек больше нет: ждать нечего
        }
      });
      for (let i = s.cars.length - 1; i >= 0; i--) if (s.cars[i].fell) drop(i, 'pit'); else if (s.cars[i].loose < 0) drop(i);
      if (dt) moveWrecks(dt);
    }

    // ---------- Какой вагон привезут в город ----------
    function offer() { const s = S(); if (!s.bag || !s.bag.length) s.bag = SPECIAL.map(k => [R(), k]).sort((a, b) => a[0] - b[0]).map(p => p[1]); const i = max(0, s.bag.findIndex(k => !has(k))); return s.bag.splice(i, 1)[0]; }
    function add(kind = 'plain', part = 1, from = 34) {
      const s = S(); if (s.cars.length >= CAR_X.length) return -1; const i = s.cars.length; s.cars.push(make(kind, part)); train.slide[i] = from; places[i].of = null;
      if (kind === 'coal') { s.coal += 3; pop(L('+3 угля', '+3 coal'), train.x - 5.8, 6.4, 0); }
      return i;
    }
    // Обычный вагон перестраивают в особый
    function refit(i, kind) { const c = list()[i]; if (!c) return; const k = c.hp / c.max; c.kind = kind; c.max = sizeOf(kind); c.hp = c.max * max(k, 0.6); places[i].of = null; const x = train.x + CAR_X[i]; boom(x, 3, 1, 320, '#9fffe0'); burst(x, 2.4, 0, 30, { spark: true, color: '#9fffe0', a: 0.36, b: 0.04, g: 6 }, 7); burst(x, 1.6, 0, 12, { a: 0.8, b: 2.6, life: 1, color: '#8d9ab3' }, 6); if (kind === 'coal') S().coal += 3; }
    function reset() {
      for (const w of wrecks) scene.remove(w.o); wrecks = []; const s = S(); s.max = s.hull = locoMax(); s.cars = Array.from({ length: 2 + g.lv('train') }, () => make('plain')); s.lostCars = 0; for (const p of places) p.of = null; news = 0; const box = $('cars'); if (box) box.innerHTML = '';
    }
    return {
      KINDS, SPECIAL, FIRE, LOOSE, make, reset, add, refit, offer, has, whole, at, mid, aim, rescale, mend, heal, hit, loosen, hold, drop, release, step, paint, ignite, douse, burning, pickFire, body, sizeOf, wheels: wheelsOf, armedAt,
      // Приехали в город: пожар тушат на станции
      calm() { for (const c of list()) c.fire = 0; },
      get bars() { return bars.map(b => b.visible); }, get wrecks() { return wrecks; }, get news() { return news; }, get looks() { return list().map((c, i) => places[i].look || 0); }, // looks: насколько побитым выглядит каждый вагон
      tug, dawnPay: () => (has('bank') ? 25 : 0), rate: i => (list()[i >> 1] && list()[i >> 1].kind === 'guns' ? 1.4 : 1),
      // Подсказка: сначала пушки с отрывающегося вагона, пожар ждёт дольше
      hint(what) { if (what === 'fire') return burning() >= 0 ? L('Вагон горит! Держи палец на огне', 'A wagon is on fire! Hold on the flames') : ''; const i = list().findIndex(c => c.loose > 0); return i >= 0 && armedAt(i) ? L('Перетащи пушки с этого вагона на другие крыши!', 'Drag the guns from that wagon to other roofs!') : ''; },
    };
  };
})();
