// Кто караулит рейс: в меню за депо из тумана поднимается босс выбранного рейса. Говорит без слов, что впереди и что у каждого рейса он свой.
// Ещё не побеждён: глаза горят. Побеждён: ранен, глаза красные, ждёт сильный бой. Побеждён и сильный: никого, тихо. Рейс закрыт: тёмная фигура с закрытыми глазами.
// main.js создаёт Lurk(g) и зовёт step каждый шаг в меню и в начале дороги, names каждый кадр, touch на касание.
window.Lurk = g => {
  'use strict';
  const T = window.THREE, { M, L, R, scene, train, halo, voice, tag, solidMat, glowMat, clamp, lerp, ease } = g, { sin, cos, abs, max, min, PI, atan2, hypot } = Math;
  // size: рост в меню, eyes: точка глаза относительно головы, color: их цвет, roar: голос, name: на какой высоте подпись, glow: сияние вокруг глаз, lit: насколько тело светлее обычного
  const WHO = [
    { size: 1.6, eyes: [2.98, 4.6, 0.46], color: '#ff7a3a', roar: 'boss', name: 12.4, glow: 3 },
    { size: 1.42, eyes: [1.16, 0.24, 0.42], color: '#8ff0ff', roar: 'giantRoar', name: 12.8, glow: 3.4 },
    { size: 1.4, eyes: [1.1, 0.5, 0.52], color: '#ff9a2a', roar: 'wyrmRoar', name: 13, glow: 3, lit: 1.5 },
    { size: 1.5, eyes: [2.9, 1.5, 0.75], color: '#c8ff5a', roar: 'mireRoar', name: 11.6, glow: 4 },
    { size: 1.18, eyes: [1.06, 0.4, 0.36], color: '#ff4a7a', roar: 'lordRise', name: 13.2, glow: 3.4 },
  ];
  // Где стоит: на высоком экране правее названия, за домами, на широком над карточкой рейса
  const SPOT = { tall: [-15.8, -26], wide: [5.4, -27] };
  const HEAD = new T.Matrix4(), DIM = { live: [0.34, 0.37, 0.52], shut: [0.05, 0.06, 0.1] }, rigs = [];
  let cur = -1, k = 0, hold = 0.5, flash = 0, blink = 0, shut = false, torn = false, roared = false, cycle = 0, clock = 0;

  function make(i) {
    let rig;
    const A = window.Arts;
    if (i) rig = window.Lords.build(i, solidMat, glowMat);
    else if (A && A.has('boss1')) {
      // Вожак из мастерской: живой скелет, раны включаются отдельными движениями
      const o = new T.Group(), p = new A.Pack('boss1', 1); o.add(p.o); p.body.material = p.body.material.clone(); A.bones(p.body.material, p.kit.tex); if (p.eyes) { p.eyes.material = p.eyes.material.clone(); A.bones(p.eyes.material, p.kit.tex); } p.set(0, new T.Matrix4(), 'idle', 0); p.show(1);
      rig = { o, skin: p.body.material, fire: p.eyes ? p.eyes.material : glowMat.clone(), head: o, live: p };
    }
    else {
      const o = new T.Group(), skin = solidMat.clone(), fire = glowMat.clone(), body = [false, true].map(hurt => {
        const def = hurt && M.bossHurt ? M.bossHurt(0) : M.boss(0), b = new T.Group(); b.add(new T.Mesh(def.solid, skin), new T.Mesh(def.glow, fire));
        b.legs = def.limbs.map(l => { const m = new T.Mesh(def.limb, skin); m.position.set(l.x, l.y, l.z); b.add(m); return { m, l }; }); o.add(b); return b;
      }); rig = { o, skin, fire, body, head: o };
    }
    const w = WHO[i], at = i === 3 ? rig.upper : rig.head;
    rig.halos = [1, -1].map(s => { const h = halo(w.color, w.glow, 0); h.name = 'eye'; h.position.set(w.eyes[0] + 0.25, w.eyes[1], w.eyes[2] * s); at.add(h); return h; });
    rig.o.traverse(m => { m.castShadow = m.receiveShadow = false; }); rig.o.visible = false; rig.o.scale.setScalar(w.size); scene.add(rig.o);
    return rig;
  }
  // Живёт: дышит, водит головой, шевелит руками. Те же шарниры, что в бою, только спокойно.
  const POSE = [
    (r, t) => { if (r.live) { const c = (flash > 0.25 ? 'roar' : 'idle') + (torn ? 'T' : ''); r.live.row(c, flash > 0.25 ? (1 - flash) * 1.6 : t); r.live.pose.needsUpdate = true; r.live.bone('head', HEAD); r.halos.forEach((h, n) => h.position.set(WHO[0].eyes[0] + 0.25, WHO[0].eyes[1], WHO[0].eyes[2] * (n ? -1 : 1)).applyMatrix4(HEAD)); return; } /* сияние глаз идёт за головой: в рыке она поднята */ r.body.forEach((b, n) => { b.visible = torn === !!n; b.rotation.z = sin(t * 1.1) * 0.02; b.legs.forEach(({ m, l }) => { m.rotation.z = (l.rest || 0) + sin(t * 1.1 + l.ph) * 0.05; }); }); },
    (r, t) => {
      r.torso.rotation.set(sin(t * 0.7) * 0.03, 0, sin(t * 1.1) * 0.04); r.head.rotation.set(0, sin(t * 0.45) * 0.28, 0.1);
      r.arms.forEach((a, i) => { const s = i ? -1 : 1; a.rotation.set(-s * (0.42 + sin(t * 1.1) * 0.04), 0, 0.4 + sin(t * 1.1 + i * 2.4) * 0.14); a.fore.rotation.z = 0.7 + sin(t * 1.1 + i) * 0.12; });
    },
    // Змей висит над лесом: шея дугой, крылья раскрыты, хвост уходит вниз и вьётся
    (r, t) => {
      const beat = sin(t * 2.6), lift = beat * 0.3, at = i => [3.4 - i * 1.02, 6.6 + lift - Math.pow(max(0, i - 1.5), 1.35) * 0.42 + sin(t * 1.3 - i * 0.6) * 0.1 * i, sin(t * 0.9 - i * 0.62) * 0.2 * i], put = (o, i) => { const p = at(i), q = at(i - 0.05); o.position.set(...p); o.rotation.set(0, atan2(p[2] - q[2], q[0] - p[0]), atan2(q[1] - p[1], hypot(q[0] - p[0], q[2] - p[2])), 'YZX'); };
      put(r.head, -0.75); r.head.rotation.set(0, sin(t * 0.5) * 0.24, -0.14); r.jaw.rotation.z = -0.2 - max(0, sin(t * 0.9)) * 0.2 - flash * 0.4; r.coils.forEach((c, i) => put(c, i));
      r.wings.forEach((w, i) => { const s = i ? -1 : 1; w.rotation.set(-s * (0.3 + beat * 0.42), 0, 0.5); w.tip.rotation.x = s * (0.2 - sin(t * 2.6 - 0.9) * 0.45); });
    },
    (r, t) => { r.upper.rotation.z = 0.1 + max(0, sin(t * 0.8)) * 0.16 + flash * 0.3; r.lower.rotation.z = -0.06 - flash * 0.16; r.body.rotation.z = sin(t * 0.8) * 0.02; },
    (r, t) => {
      r.body.position.y = 0.7 + sin(t * 0.9) * 0.35; r.head.rotation.set(0, sin(t * 0.4) * 0.3, -0.08);
      r.hands.forEach((h, i) => { const s = i ? -1 : 1, c = 0.5 + sin(t * 1.1 + i * 1.7) * 0.3 - flash * 0.5; h.position.set(2.4, 4 + sin(t * 0.9 + i) * 0.4 + flash * 1.4, s * 4.1); h.rotation.set(0, s * 0.3, -0.25 - c * 0.3); for (const n of [...h.fingers, h.thumb]) { n.rotation.z = -0.18 - c * 0.75; n.end.rotation.z = -0.3 - c * 0.9; } });
    },
  ];
  // Кого показать для выбранного рейса, -1: никого
  function who() {
    if (Meta.level.endless) return Meta.save.open > 5 ? Math.floor(cycle / 7) % 5 : 0;
    return Meta.save.hard[Meta.index] ? -1 : Meta.index;
  }
  const place = () => SPOT[innerWidth < innerHeight ? 'tall' : 'wide'], smooth = v => v * v * (3 - 2 * v);
  // Рёв: глаза вспыхивают, тело подаётся вперёд
  function roar(power = 1) { if (cur < 0 || shut) return; flash = power; voice(WHO[cur].roar, 'boss'); }
  // Логово: в ночь босса поезд выезжает из тоннеля, а он поднимается из-за горы и рычит вслед. x: где портал
  let post = null;
  function watch(i, x, hard) { unwatch(); rigs[i] = rigs[i] || make(i); post = { i, x, hard, t: 0, roared: false, at: DEN[i] }; }
  function unwatch() { if (post) rigs[post.i].o.visible = false; post = null; }
  function guard(dt, now) {
    const p = post, [dx, dy, dz, yaw] = p.at[innerWidth < innerHeight ? 0 : 1]; p.t += dt; shut = torn = false; blink = 1; flash = max(0, flash - dt * 0.7);
    if (!p.roared && p.t > 0.95) { p.roared = true; flash = 1; voice(WHO[p.i].roar, 'boss'); g.shake(0.45); }
    if (train.x > p.x + 75) return unwatch(); draw(p.i, smooth(clamp((p.t - 0.2) / 0.8, 0, 1)), now, p.x + dx, dz, yaw, p.hard, dy);
  }
  function step(dt, mode, time, now) {
    if (post) return guard(dt, now); clock = now; const near = abs(train.x) < 60, menu = mode === 'menu'; if (menu) cycle += dt;
    const want = menu && near ? who() : -1;
    if (cur !== want || !near) {
      // Уходит: из меню быстро, при отправлении медленно тает в тумане позади поезда
      if (cur >= 0 && !menu && near && !roared) { roared = true; if (time < 1) roar(); }
      k = near ? max(0, k - dt * (menu ? 3.2 : 0.42)) : 0; if (!k) { if (cur >= 0) rigs[cur].o.visible = false; cur = want; hold = menu ? 0.35 : 0; if (cur >= 0) { rigs[cur] = rigs[cur] || make(cur); } }
    } else if (cur >= 0) { if ((hold -= dt) < 0) { const was = k; k = min(1, k + dt * 0.8); if (k > 0.97 && was <= 0.97 && !shut) flash = 0.6; } roared = false; }
    flash = max(0, flash - dt * 0.9); if (cur < 0) return;
    const [px, pz] = place(), i = Meta.index; if (menu) { shut = Meta.level.endless ? Meta.save.open < 6 : i >= Meta.save.open; torn = !shut && !!Meta.save.won[cur]; }
    if ((blink -= dt) < -0.16) blink = R(2.6, 6); draw(cur, smooth(k), now, px, pz, px < -5 ? -1.05 : -1.35, false);
  }
  // i: кто, s: насколько вышел из тумана, yaw: куда смотрит, hard: сильный бой, глаза красные
  function draw(i, s, now, px, pz, yaw, hard, py = 0) {
    const r = rigs[i], w = WHO[i]; r.o.visible = s > 0.001; POSE[i](r, now); if (r.wounds) r.wounds.visible = torn;
    const air = i === 2, deep = air ? 0 : -(w.name + 2) * (1 - s); r.o.position.set(px, py + deep + (air ? (1 - s) * 11 : 0), pz);
    r.o.rotation.y = yaw + sin(now * 0.3) * 0.06; r.o.rotation.z = flash * -0.07; r.o.scale.setScalar(w.size * (1 + flash * 0.05));
    const lid = shut ? 0 : blink < 0 ? 0.08 : 1, fire = shut ? 0.03 : (0.75 + sin(now * 2.3) * 0.12 + flash * 0.9) * (0.25 + 0.75 * lid) * (air ? s : 1);
    r.fire.color.setScalar(fire); if (torn || hard) r.fire.color.multiply(HURT); const d = DIM[shut ? 'shut' : 'live'], f = (1 + flash * 0.5) * (shut ? 1 : w.lit || 1); r.skin.color.setRGB(d[0] * f, d[1] * f, d[2] * f);
    for (const h of r.halos) { h.material.opacity = shut ? 0 : (0.5 + sin(now * 2.3) * 0.08 + flash * 0.3) * lid * s; h.material.color.set(torn || hard ? '#ff3b46' : w.color); h.scale.setScalar(w.glow * (1 + flash * 0.4)); }
  }
  const HURT = new T.Color(1, 0.55, 0.5);
  // Где стоит в логове относительно портала: вбок, вверх, вглубь, поворот. На высоком экране встаёт над горой, на широком за поездом
  const DEN = [[[-5, 12, -5, -0.6], [8.4, 0.2, -15.2, -0.95]], [[-14, 13.5, -12, -0.6], [9.4, 0, -14, -0.95]], [[-10, 12, -8, -0.6], [9.2, 0, -14, -0.95]], [[-13, 16, -11, -0.6], [8.6, 3, -15.2, -0.95]], [[-14, 15, -12, -0.6], [9.2, 0, -14, -0.95]]];
  const NAMES = Meta.LEVELS.slice(0, 5).map(l => l.boss.name);
  let seen = '', under = 0;
  // Имя над головой: на высоком экране сразу под названием игры, на узком боком ниже кнопок. У закрытого рейса имени нет, пока до него не доехали.
  function names(quiet) {
    if (quiet || cur < 0 || k < 0.75 || Meta.depot) return; const [px, pz] = place(), tall = innerWidth < innerHeight, str = shut ? '???' : NAMES[cur] + (torn ? ' ×2' : ''), p = g.toScreen(px, tall ? 9 : WHO[cur].name, pz);
    if (seen !== innerWidth + 'x' + innerHeight) { seen = innerWidth + 'x' + innerHeight; under = document.querySelector('#title h1').getBoundingClientRect().bottom; }
    if (tall) p.y = under + 13; else if (p.x + str.length * 4.4 > innerWidth - 176) p.y = max(p.y, 64);
    tag('lurk', str, 0, 0, 0, shut ? '#8fa0bd' : torn ? '#ff9a8a' : '#ffb0a0', p);
  }
  // Где на экране его голова. Касание: рычит
  const spot = () => { const [px, pz] = place(); return g.toScreen(px, WHO[cur].name * (innerWidth < innerHeight ? 0.72 : 0.62), pz); };
  function touch(x, y) {
    if (cur < 0 || k < 0.9 || shut) return false; const p = spot(); if (hypot(p.x - x, p.y - y) > (innerWidth < innerHeight ? 0.075 : 0.15) * innerHeight) return false;
    if (flash < 0.3) { roar(); g.shake(0.35); } return true;
  }
  // zone: просека, чтобы лес не закрывал босса
  function rest() { if (cur >= 0 && rigs[cur].o.visible) { rigs[cur].o.visible = false; k = 0; cur = -1; } }
  return { step, rest, names, touch, roar, spot, watch, unwatch, get post() { return post; }, zone: (x, z) => (!!post && z < -2 && z > -34 && x > post.x - 19 && x < post.x + (innerWidth < innerHeight ? 11 : 26)) || (z < -16 && z > -34 && x > -23 && x < -5) || (z < -4 && z > -34 && x > -5 && x < 13), get state() { return { cur, k, shut, torn, flash, visible: cur >= 0 && !!rigs[cur] && rigs[cur].o.visible }; } };
};
