// Карточки: дверь с цветной полосой открывает только карточка того же цвета, отмычка её не берёт. Карточка висит у охранника на поясе.
// Стащить её можно со спины, у дремлющего или у вырубленного. Держишь E — вор сам идёт за охранником след в след. Спустя время охранник хватится пропажи и пойдёт искать вора.
(function (root) {
  'use strict';
  const TAU = Math.PI * 2, hyp = Math.hypot, turn = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
  const PASS = { reach: 1.25, back: 1.95, walk: 0.9, doze: 0.6, down: 0.45, read: 0.5, gap: 0.86, glue: 3.4, fuss: [50, 75], colors: ['blue', 'gold'] };
  const lies = f => f.state === 'ko' || f.state === 'sleep' || f.state === 'sofa' && !!f.bed.doze; // не видит вора, подходи с любой стороны
  const calm = f => ['sofa', 'walk', 'idle', 'home', 'check', 'look', 'fix'].includes(f.state) && !f.eye;
  const behind = (p, f) => Math.abs(turn(Math.atan2(p.x - f.x, p.z - f.z), f.a)) > PASS.back;
  const holder = (S, c) => S.folk.find(f => f.card === c) || null; // у кого сейчас карточка этого цвета
  function near(S, add) {
    const p = S.p; for (const f of S.folk) {
      if (!f.card || S.plan.regOf(f.x) !== S.plan.regOf(p.x) || hyp(f.x - p.x, f.z - p.z) > PASS.reach + 0.2 || !(lies(f) || calm(f) && behind(p, f)) || !S.plan.clear(p.x, p.z, f.x, f.z, 1.2, 1.2)) continue;
      add('u' + f.id, 'swipe', f.x, f.z, PASS.reach, lies(f) ? (f.state === 'ko' ? PASS.down : PASS.doze) : PASS.walk, { f, y: 1.1, bias: -0.4 });
    }
  }
  function door(S, add, d) {
    if (S.pass.has(d.card)) add('d' + d.id, 'badge', d.x, d.z, 0.95, PASS.read, { d, y: 1.2, noise: 0.5 });
    else if (S.k.clone) add('d' + d.id, 'clone', d.x, d.z, 0.95, S.k.clone, { d, y: 1.2, noise: 0.9 * S.k.hush });
    else add('d' + d.id, 'badge', d.x, d.z, 0.95, PASS.read, { d, y: 1.2, off: 'card', bias: 0.3 });
  }
  // Пока рука тянется к карточке, вор держится за спиной идущего охранника.
  function tail(S, dt, f) {
    const p = S.p; if (lies(f)) return; const x = f.x - Math.sin(f.a) * PASS.gap - p.x, z = f.z - Math.cos(f.a) * PASS.gap - p.z, d = hyp(x, z); if (d < 0.05) return; const s = Math.min(d, PASS.glue * dt), ox = p.x, oz = p.z;
    p.x += x / d * s; p.z += z / d * s; S.plan.push(p, 0.26, true); p.moving = hyp(p.x - ox, p.z - oz) > dt * 0.35;
  }
  function take(S, f) { const c = f.card; S.pass.add(c); f.card = null; f.fuss = S.t + PASS.fuss[0] + S.rnd() * (PASS.fuss[1] - PASS.fuss[0]); S.stat.cards = (S.stat.cards || 0) + 1; S.emit('card', { f, card: c, x: f.x, z: f.z }); }
  // Хватился: проверяет карман только на ногах и в спокойную минуту. Дальше обычный поиск вора, это одна улика.
  function step(S) { for (const f of S.folk) if (f.fuss && S.t > f.fuss && ['walk', 'idle', 'home'].includes(f.state)) { f.fuss = 0; if (!S.police) S.onClue(f, { kind: 'card', x: f.x, z: f.z }); } }
  root.Pass = { PASS, near, door, tail, take, step, holder, behind, lies }; if (typeof module !== 'undefined') module.exports = root.Pass;
})(typeof window === 'undefined' ? globalThis : window);
