// Машинист упал в городе: кочегар и механик бегут к нему, пушки поезда отгоняют стаю, раненого волокут в кабину.
// main.js зовёт start, пока on() истинно, вместо вылазки идёт step. Потом на крыше кабины он встаёт (rise).
window.Rescue = g => {
  'use strict';
  const { V, R, hero, scene, train, lerp, clamp, ease, play, puff, burst, boom, tracer, big, L } = g, { min, max, hypot, atan2, sin, cos, abs } = Math, A = window.Arts;
  const DOOR = { x: -5.8, z: -1.9 }; let crew = null, s = null;
  const men = () => crew || (crew = ['stoker', 'fixer'].map(r => { const o = g.person(r); o.visible = false; scene.add(o); return o; }));
  function start() {
    s = { t: 0, x: hero.x, z: hero.z, shot: 0, done: false }; hero.down = 'fall'; hero.downT = 0; hero.vx = hero.vz = 0; hero.aim = null;
    big(L('Машинист ранен!', 'The driver is down!'), '#ff6a5c'); play('hurt'); g.slow(0.35); g.shake(0.7);
    men().forEach((o, i) => { o.visible = true; o.position.set(train.x + DOOR.x + (i ? 0.8 : -0.8), 1.1, DOOR.z); });
    boom(hero.x, 1, hero.z, 300, '#ffb35c'); for (const f of g.foes()) { const dx = f.x - hero.x, dz = f.z - hero.z, k = hypot(dx, dz) || 1; if (k < 8) { f.x += dx / k * (8 - k) * 0.6; f.z = min(-2.4, f.z + dz / k * (8 - k) * 0.6); f.slow = 3; } }
  }
  function step(dt) {
    s.t += dt; hero.downT += dt; const tx = train.x + DOOR.x, tz = DOOR.z, far = hypot(tx - s.x, tz - s.z), mx = (tx - s.x) / (far || 1), mz = (tz - s.z) / (far || 1), go = 1.6, haul = clamp(far / 6.5, 1.6, 3), k = clamp((s.t - go) / haul, 0, 1);
    hero.x = lerp(s.x, tx, k); hero.z = lerp(s.z, tz, k); if (s.t > 0.75 && hero.down === 'fall') { hero.down = 'lie'; } if (k > 0) hero.down = 'drag';
    hero.lie = atan2(mz, -mx); // головой к поезду
    men().forEach((o, i) => {
      const side = i ? 1 : -1, hx = hero.x + mx * 1.05 - mz * side * 0.42, hz = hero.z + mz * 1.05 + mx * side * 0.42, near = clamp(s.t / go, 0, 1), a = near * near * (3 - 2 * near), sx = tx + side * 0.8, y = z => (z > -2.6 ? 1.1 - clamp((-1.9 - z) / 0.7, 0, 1) * 0.8 : z > -4.3 ? 0.3 : 0);
      const x = k > 0 ? hx : lerp(sx, hx, a), z = k > 0 ? hz : lerp(tz, hz, a); o.position.set(x, y(z), z); o.clip = k > 0 ? 'drag' : near < 1 ? 'run' : 'idle'; o.rotation.y = k > 0 ? atan2(mz, -mx) : atan2(-(hz - tz), hx - sx);
    });
    if (k > 0 && k < 1 && R() < dt * 16) puff(hero.x - mx, 0.1, hero.z - mz, { a: 0.2, b: 0.7, life: 0.6, vy: 0.4, color: '#59616e' });
    // Пушки прикрывают: стая не подходит ближе четырёх шагов
    s.shot -= dt; let prey = null, best = 9;
    for (const f of g.foes()) { if (f.hp <= 0) continue; const dx = f.x - hero.x, dz = f.z - hero.z, d = hypot(dx, dz) || 1; if (d < best) { best = d; prey = f; } const want = d > 5 ? -1 : d < 4 ? 1.6 : 0; f.ph += dt * 8; f.rot = atan2(dz, -dx); f.x += dx / d * want * 4 * dt; f.z = min(-2.6, f.z + dz / d * want * 4 * dt); }
    if (prey && s.shot <= 0 && s.t > 0.4) { s.shot = 0.16; const from = V(train.x - 9 + R(-2, 2), g.ROOF + 1, 0); tracer(from, V(prey.x, 1, prey.z), '#ffd27a', 0.5, 0.1); play('gun'); burst(prey.x, 1, prey.z, 4, { spark: true, color: '#ffd27a', a: 0.2, b: 0.03, g: 8 }, 4); g.hurtFoe(prey, 1.2); }
    if (k >= 1 || s.skip) finish();
  }
  function finish() { if (!s) return; s = null; for (const o of men()) o.visible = false; hero.down = 'lie'; hero.downT = -0.7; g.leave(); }
  // На крыше кабины: лежит, потом поднимается и снова стреляет
  function rise(dt) { if (!hero.down || s) return false; hero.downT += dt; if (hero.downT >= 0) hero.down = 'rise'; if (hero.downT >= 2.1) { hero.down = null; play('reload'); return false; } return true; }
  return { start, step, rise, on: () => !!s, skip() { if (s && s.t > 0.9) s.skip = true; }, reset() { if (s) { s = null; for (const o of men()) o.visible = false; } hero.down = null; } };
};
