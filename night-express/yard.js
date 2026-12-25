// «Окна депо»: дома спасённых у путей. Довёз попутчика до победы, и его дом оживает.
// main.js создаёт Yard(g) и зовёт settle после победы, step каждый шаг в меню и в начале дороги.
window.Yard = g => {
  'use strict';
  const { M, L, R, V, scene, train, play, big, puff, burst, boom, model, puppet, halo, tag, trip } = g;
  const { abs, sin, PI } = Math;
  // x, z: место дома, wait: где стоит хозяин, gift: что бросает на поезд при отправлении
  const SPOTS = {
    fixer: { x: -6, z: -10, wait: 1.6, gift: ['scrap', 5] },
    stoker: { x: -14, z: -10.5, wait: 2, gift: ['coal', 1] },
    gunner: { x: -22, z: -10, wait: 2, gift: ['crate', 1] },
  };
  const ROLES = Object.keys(SPOTS), at = {}, home = role => !!Meta.save.home[role];
  let fresh = [], pause = 0;
  for (const role of ROLES) {
    const s = SPOTS[role], dark = model(M.yard(role, false)), lit = model(M.yard(role, true)), who = puppet(M.rider(role)), glow = halo('#ffc46b', 11, 0.55);
    for (const o of [dark, lit]) o.position.set(s.x, 0, s.z);
    who.position.set(s.x + s.wait, 0, s.z + 4.6); who.rotation.y = -PI / 2; glow.position.set(s.x, 2.6, s.z + 3);
    for (const o of [dark, lit, who, glow]) { o.visible = false; scene.add(o); }
    at[role] = { ...s, dark, lit, who, glow, jump: 0, sent: false };
  }
  // Дом показываем зажжённым, если его ещё не нужно зажечь на глазах у игрока
  function show() {
    const near = abs(train.x) < 170;
    for (const role of ROLES) { const h = at[role], on = home(role) && !fresh.includes(role); h.dark.visible = near && !on; h.lit.visible = h.who.visible = h.glow.visible = near && on; }
  }
  function light(role) {
    fresh = fresh.filter(r => r !== role); const h = at[role]; h.jump = 1.6; show();
    play('home'); boom(h.x, 3, h.z + 4, 260, '#ffc46b'); burst(h.x, 3, h.z + 3, 26, { spark: true, color: '#ffd483', a: 0.35, b: 0.04, g: 5, life: 1.2 }, 6);
    big(L(`${trip.ROLES[role].name} дома!`, `${trip.ROLES[role].name} is home!`), '#ffd483');
  }
  // Победа: кто ехал на крыше, поселился в депо. Ответ: новые жильцы.
  function settle(riders) {
    const list = Meta.settle(riders.map(r => r.role).filter(r => SPOTS[r])); fresh.push(...list);
    return list;
  }
  const reset = () => { for (const h of Object.values(at)) h.sent = false; pause = 0.9; show(); };
  function step(dt, mode, time, clock) {
    show(); if (abs(train.x) > 170) return;
    if (mode !== 'menu') fresh = [];
    if (fresh.length && !Meta.depot && time > 0.8 && (pause -= dt) < 0) { pause = 1.8; light(fresh[0]); }
    ROLES.forEach((role, i) => {
      const h = at[role]; if (!h.who.visible) return;
      h.jump = Math.max(0, h.jump - dt); const hop = h.jump > 0 || (mode === 'drive' && !h.sent);
      h.who.position.y = hop ? abs(sin(clock * 9 + i)) * 0.7 : abs(sin(clock * 1.7 + i)) * 0.06;
      h.glow.material.opacity = 0.5 + sin(clock * 6 + i * 2) * 0.05;
      if (role === 'stoker' && R() < dt * 5) puff(h.x + 2, 6.6, h.z - 0.6, { vy: R(1.4, 2.2), a: 0.35, b: 1.5, life: 1.8, color: '#8893a8' });
      // Отправление: хозяин бросает подарок на уходящий поезд
      if (mode === 'drive' && g.night() === 1 && !h.sent && time > 0.7 + i * 0.55) { h.sent = true; h.jump = 1; play('gift'); play('hook'); g.pop(TAKE[role], h.x + h.wait, 3.4, h.z + 4.6); g.fly(h.gift[0], h.gift[1], h.x + h.wait, 1.8, h.z + 4.6); }
    });
  }
  // Меню: имена над домами и строка о том, чей это дом и что он даёт. Дома подсвечиваются по очереди, касание выбирает дом.
  const WHOSE = { fixer: L('Дом механика', "Mechanic's house"), stoker: L('Дом кочегара', "Stoker's house"), gunner: L('Вышка стрелка', "Gunner's tower") };
  const GIVES = { fixer: L('5\u00a0деталей', '5\u00a0scrap'), stoker: L('1\u00a0уголь', '1\u00a0coal'), gunner: L('пушку на крышу', 'a roof gun') };
  const TAKE = { fixer: L('Держи детали!', 'Take this scrap!'), stoker: L('Держи уголь!', 'Take this coal!'), gunner: L('Держи пушку!', 'Take this gun!') };
  const spot = halo('#bcd6ff', 13, 0); spot.material.depthTest = false; scene.add(spot);
  const note = document.getElementById('home'); let pick = 0, turn = 0, said = '';
  function names(dt, quiet) {
    turn += dt; if (turn > 5) { turn = 0; pick = (pick + 1) % 3; }
    const show = !quiet && !Meta.depot && !fresh.length, role = ROLES[pick], h = at[role], live = h.lit.visible, tall = innerWidth < innerHeight;
    spot.visible = show; spot.position.set(h.x, 3.2, h.z + 2.5); spot.material.color.set(live ? '#ffc46b' : '#bcd6ff'); spot.material.opacity = Math.min(1, turn * 2, (5 - turn) * 2) * (live ? 0.75 : 0.5);
    note.style.opacity = show ? Math.max(0, Math.min(1, turn * 3, (5 - turn) * 3)) : 0;
    const str = `${WHOSE[role]}${live ? '' : L(': пусто', ': empty')}\n${live ? L(`В начале рейса даёт ${GIVES[role]}`, `Gives ${GIVES[role]} at the start of a run`) : L(`Довези его до победы: будет давать ${GIVES[role]}`, `Finish a run with them to start each run with ${GIVES[role]}`)}`;
    if (str !== said) note.textContent = said = str;
    if (show && tall && innerHeight > 700) ROLES.forEach((r, i) => tag('yard' + r, trip.ROLES[r].name, at[r].x, 7.4, at[r].z, at[r].lit.visible ? '#ffd9a0' : i === pick ? '#dfe9ff' : '#8fa0bd'));
  }
  // Касание дома в меню
  function touch(x, y, toScreen) {
    let best = -1, d = 70; ROLES.forEach((r, i) => { const p = toScreen(at[r].x, 3.5, at[r].z), k = Math.hypot(p.x - x, p.y - y); if (k < d) { d = k; best = i; } });
    if (best < 0) return; pick = best; turn = 0.34; play('click'); if (home(ROLES[best])) at[ROLES[best]].jump = 1.2;
  }
  return { settle, step, reset, names, touch, get pick() { return ROLES[pick]; }, home, get fresh() { return fresh; }, spots: SPOTS, zone: (x, z) => x > -32 && x < 6 && z < -3 && z > -17 };
};
