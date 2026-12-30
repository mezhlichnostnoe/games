// Банк: круглая дверь хранилища и фиолетовые завесы. Дверь открывает только колесо: по коду из кабинета управляющего или на слух, четыре цифры.
// Завеса горит и гаснет по кругу, перед включением мигает. Под ней не проползти, поэтому её проходят, пока она погасла.
(function (root) {
  'use strict';
  // code — сколько секунд крутить колесо с готовым кодом, speed — доля хода двери за секунду, noise — гул двери, warn — предупреждение завесы
  const VAULT = { digits: 4, code: 2.6, speed: 0.34, noise: 5, warn: 0.6 };
  // Всё, что лежит в хранилище, закрыто, пока закрыта дверь.
  function setup(S) {
    const V = S.vault, h = S.house.safe; if (!V || !h.door) return; V.big = true; V.door = S.door(h.door); while (V.need.length < VAULT.digits) V.need.push(Math.floor(S.rnd() * 10));
    const no = S.house.rooms.findIndex(r => r.id === h.room) + 1; for (const l of S.loot) if (S.plan.roomAt(l.x, l.z) === no) l.safe = true;
  }
  function open(S) { const V = S.vault, d = V.door; d.lock = false; d.want = 1; d.speed = VAULT.speed; d.auto = d.trace = false; d.side = 1; const r = VAULT.noise * S.k.hush; S.noise(d.x, d.z, r, 1.1); S.loud(r); S.emit('vault', { x: d.x, z: d.z, d }); }
  // Завеса: live — горит, warn — сейчас загорится.
  function pulse(S, q) {
    const T = q.on + q.off, u = (((S.t + (q.ph || 0)) % T) + T) % T, was = q.warn; q.live = u < q.on; q.warn = u > T - VAULT.warn; q.rise = q.warn ? (u - T + VAULT.warn) / VAULT.warn : 0; q.left = q.live ? q.on - u : T - u; if (q.warn && !was && S.beamOn(q) && S.plan.regOf(q.x) === S.plan.regOf(S.p.x)) S.emit('curtain', { q, x: q.x, z: q.z });
  }
  root.Vault = { VAULT, setup, open, pulse }; if (typeof module !== 'undefined') module.exports = root.Vault;
})(typeof window === 'undefined' ? globalThis : window);
