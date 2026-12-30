// Банк: круглая дверь хранилища и фиолетовые завесы. Дверь открывает только колесо: по коду из кабинета управляющего или на слух, четыре цифры.
// Завеса горит и гаснет по кругу, перед включением мигает. Под ней не проползти, поэтому её проходят, пока она погасла.
(function (root) {
  'use strict';
  // code — сколько секунд крутить колесо с готовым кодом, speed — доля хода двери за секунду, noise — гул двери, warn — предупреждение завесы
  const VAULT = { digits: 4, code: 2.6, speed: 0.34, noise: 5, warn: 0.6 };
  // Створка: петля относительно середины проёма, длина, половина толщины, на сколько радиан поворачивается, с какой скоростью от неё отступают
  const LEAF = { x: -1.05, z: 0.239, len: 2.1, half: 0.2, swing: 2.72, back: 1.7 }, hyp = Math.hypot;
  const angle = k => LEAF.swing * k * k * (3 - 2 * k);
  // Всё, что лежит в хранилище, закрыто, пока закрыта дверь.
  function setup(S) {
    const V = S.vault, h = S.house.safe; if (!V || !h.door) return; V.big = true; V.door = S.door(h.door); while (V.need.length < VAULT.digits) V.need.push(Math.floor(S.rnd() * 10));
    const no = S.house.rooms.findIndex(r => r.id === h.room) + 1; for (const l of S.loot) if (S.plan.roomAt(l.x, l.z) === no) l.safe = true;
    const P = S.plan, C = 0.2; for (let k = 0; k < P.n; k++) if (P.walk[k] && parked(V.door, (k % P.nx + 0.5) * C, (Math.floor(k / P.nx) + 0.5) * C)) P.walk[k] = 0;
  }
  function open(S) { const V = S.vault, d = V.door; d.lock = false; d.want = 1; d.speed = VAULT.speed; d.auto = d.trace = false; d.side = 1; const r = VAULT.noise * S.k.hush; S.noise(d.x, d.z, r, 1.1); S.loud(r); S.emit('vault', { x: d.x, z: d.z, d }); }
  // Дверь идёт на того, кто стоит перед ней: он отступает, пока створка не прошла. Сквозь створку не пройти ни с какой стороны, за открытую не зайти.
  function swing(S, dt) {
    const V = S.vault, d = V && V.big && V.door; if (!d) return; V.back = false; if (!d.open) return; const a = angle(d.open), hx = d.x + LEAF.x, hz = d.z + LEAF.z, cx = Math.cos(a), cz = Math.sin(a), P = S.plan, reg = P.regOf(d.x);
    for (const o of [S.p, ...S.folk]) {
      const me = o === S.p, body = me ? 0.26 : 0.22, R = body + LEAF.half, far = LEAF.len + R; if (P.regOf(o.x) !== reg || me && (o.hidden || o.climb)) { o.floor = 0; continue; }
      const dx = o.x - hx, dz = o.z - hz, r = hyp(dx, dz); if (r > far + 0.3 || dz < -0.2) { o.floor = 0; continue; }
      const ahead = Math.atan2(dz, dx) > a, goal = hz + Math.sqrt(Math.max(0, far * far - dx * dx)); if (ahead && r < far) { o.floor = Math.min(goal, (o.floor || o.z) + LEAF.back * dt); if (o.z < o.floor) { if (me && o.floor < goal) V.back = true; o.z = o.floor; } } else o.floor = 0;
      const X = o.x - hx, Z = o.z - hz, t = Math.max(0, Math.min(LEAF.len, X * cx + Z * cz)), nx = X - cx * t, nz = Z - cz * t, n = hyp(nx, nz), M = R * Math.min(1, 0.2 + d.open * 6); if (n < M) { const s = ahead ? 1 : -1, k = M - n; if (t > 0 && t < LEAF.len || n < 1e-3) { o.x -= cz * k * s; o.z += cx * k * s; } else { o.x += nx / n * k; o.z += nz / n * k; } }
      P.push(o, body, true);
    }
  }
  // Место, где открытая створка стоит у стены: охрана его обходит всегда.
  function parked(d, x, z) { const dx = x - d.x - LEAF.x, dz = z - d.z - LEAF.z; if (dz < -0.3 || hyp(dx, dz) > LEAF.len + 0.42) return false; const c = Math.cos(LEAF.swing), s = Math.sin(LEAF.swing), t = Math.max(0, Math.min(LEAF.len, dx * c + dz * s)); return dx < 0 && Math.atan2(dz, dx) > LEAF.swing || hyp(dx - c * t, dz - s * t) < 0.42; }
  // Завеса: live — горит, warn — сейчас загорится.
  function pulse(S, q) {
    const T = q.on + q.off, u = (((S.t + (q.ph || 0)) % T) + T) % T, was = q.warn; q.live = u < q.on; q.warn = u > T - VAULT.warn; q.rise = q.warn ? (u - T + VAULT.warn) / VAULT.warn : 0; q.left = q.live ? q.on - u : T - u; if (q.warn && !was && S.beamOn(q) && S.plan.regOf(q.x) === S.plan.regOf(S.p.x)) S.emit('curtain', { q, x: q.x, z: q.z });
  }
  root.Vault = { VAULT, LEAF, angle, setup, open, swing, parked, pulse }; if (typeof module !== 'undefined') module.exports = root.Vault;
})(typeof window === 'undefined' ? globalThis : window);
