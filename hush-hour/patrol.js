// Робот-патруль: катится по своему маршруту, останавливается и осматривается. Видит в темноте, но не слышит; глаза низко, поэтому за любой мебелью вору вприсядку спокойно.
// На спине кнопка: подойти сзади, пока он стоит, и подержать E — уснёт на время. Спящему можно прилепить глушилку, тогда он не встанет до утра.
(function (root) {
  'use strict';
  const TAU = Math.PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), hyp = Math.hypot, turn = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
  const BOT = { speed: 1.15, hurry: 1.7, turn: 2.3, half: 0.46, eye: 0.85, charge: 0.75, low: 0.6, warn: 4, lose: 1.3, scan: 3, look: 0.95, sleep: 26, boot: 2, hold: 1.3, body: 0.42, back: 1.85, reach: 1.1, wait: 3 };
  // Точка маршрута: [x, z, остановка]. Начинает с любой остановки, чтобы ночи отличались.
  function make(S, b, i) {
    const stops = b.route.map((p, k) => (p[2] ? k : -1)).filter(k => k >= 0), at = stops[Math.floor(S.rnd() * stops.length)], p = b.route[at], n = b.route[(at + 1) % b.route.length], a = Math.atan2(n[0] - p[0], n[1] - p[1]);
    return { r: 5, half: BOT.half, ...b, type: 'bot', x: p[0], z: p[1], a: 0, base: a, ang: a, clock: i, see: 0, warn: 0, max: BOT.warn, howl: 0, rest: 0, gone: 0, next: 0, red: false, left: 0, jam: false, nap: 0, boot: 0, mode: 'scan', i: at, t: 0, face: a, path: null, held: false, stuck: 0, roll: 0, moving: false };
  }
  // Едет к точке: сначала поворачивается, потом трогается. true — приехал.
  function drive(S, dt, q, x, z, v) {
    const dx = x - q.x, dz = z - q.z, d = hyp(dx, dz); if (d < 0.07) return true; const a = Math.atan2(dx, dz), off = turn(a, q.ang); q.ang += clamp(off, -BOT.turn * dt, BOT.turn * dt); q.moving = false; if (Math.abs(off) > 0.4) return false;
    const block = S.folk.some(f => { if (['sleep', 'sofa', 'wake'].includes(f.state)) return false; const ex = f.x - q.x, ez = f.z - q.z, e = hyp(ex, ez); return e < 0.95 && (ex * dx + ez * dz) / (e * d || 1) > 0.5; }); if (block && (q.stuck += dt) < BOT.wait) return false; if (!block) q.stuck = 0; // пропускает охранника, а если тот не уходит, протискивается
    const s = Math.min(d, v * dt); q.x += dx / d * s; q.z += dz / d * s; q.roll += s; q.moving = true; return false;
  }
  const zone = (S, q) => q.rooms || (q.rooms = new Set(q.route.map(p => S.plan.roomAt(p[0], p[1])).filter(Boolean)));
  // Проверить место, где мелькнул вор. Едет, только если туда можно попасть, не открывая дверей.
  function check(S, q) {
    q.mode = 'scan'; q.t = 0; q.face = q.ang; const l = q.last; if (!l || !zone(S, q).has(S.plan.roomAt(l.x, l.z))) return; const p = S.plan.path(q.x, q.z, l.x, l.z); if (!p || !p.length) return; let L = 0, a = q; for (const k of p) { L += hyp(k.x - a.x, k.z - a.z); if (!zone(S, q).has(S.plan.roomAt(k.x, k.z)) && S.plan.doors.some(d => d.open < 0.6 && hyp(d.x - k.x, d.z - k.z) < 0.8)) return; a = k; } if (L > 9) return; q.path = p.slice(0, -1); q.mode = 'check';
  }
  // Вернуться на маршрут: к ближайшей его точке, до которой есть прямая.
  function home(S, q) { let b = 0, bd = 1e9; q.route.forEach((p, i) => { const d = hyp(p[0] - q.x, p[1] - q.z); if (d < bd && S.plan.clear(q.x, q.z, p[0], p[1], 0.3, 0.3)) { bd = d; b = i; } }); q.i = b; q.mode = bd < 1e8 ? 'go' : 'home'; if (q.mode === 'home') { const p = q.route[b = 0]; q.i = b; q.path = S.plan.path(q.x, q.z, p[0], p[1]); if (!q.path) q.mode = 'go'; } }
  function wake(S, q) { q.nap = 0; q.boot = BOT.boot; q.see = 0; S.emit('botwake', { x: q.x, z: q.z, q }); }
  function alarm(S, q, at) { if (q.warn > 0 || q.howl > 0 || q.rest > 0) return; q.last = at; q.see = 0; q.warn = BOT.warn; q.gone = 0; q.next = 0; S.emit('camwarn', { x: q.x, z: q.z, q }); }
  function step(S, dt, q) {
    const p = S.p, C = root.RULES || BOT.rules; q.moving = false; q.held = !!(p.act && p.act.goal && p.act.goal.q === q && p.act.goal.kind === 'switch'); crowd(S, q);
    if (!S.live(q)) { if (q.warn > 0 || q.howl > 0) S.emit('camoff', { x: q.x, z: q.z, q }); q.warn = q.howl = q.see = 0; if (q.nap > 0 && !q.jam && (q.nap -= dt) <= 0) wake(S, q); return; }
    if (q.boot > 0) { q.boot -= dt; if (q.boot <= 0) { q.mode = 'scan'; q.t = 0; q.face = q.ang; } return; }
    q.clock += dt; const free = !p.hidden && p.down <= 0, low = p.crouch && !p.climb, near = free && S.plan.regOf(p.x) === S.plan.regOf(q.x) ? hyp(p.x - q.x, p.z - q.z) : 99, hit = free && S.covers(q, p.x, p.z, low ? 0.75 : 1.5); if (hit) q.last = { x: p.x, z: p.z };
    if (q.howl > 0) { q.howl -= dt; q.next -= dt; if (q.next <= 0) { q.next = 0.6; S.noise(q.x, q.z, C.cam.far, 1.5); S.street(C.near.howl); S.emit('howling', { x: q.x, z: q.z }); } if (q.last) q.ang += clamp(turn(Math.atan2(q.last.x - q.x, q.last.z - q.z), q.ang), -BOT.turn * dt, BOT.turn * dt); if (q.howl <= 0) { q.rest = C.cam.rest; S.emit('camoff', { x: q.x, z: q.z, q }); check(S, q); } return; }
    if (q.rest > 0) q.rest -= dt;
    if (q.warn > 0) {
      if (q.last) q.ang += clamp(turn(Math.atan2(q.last.x - q.x, q.last.z - q.z), q.ang), -BOT.turn * 1.4 * dt, BOT.turn * 1.4 * dt); q.gone = hit ? 0 : q.gone + dt; q.warn -= dt; q.next -= dt; if (q.next <= 0) { q.next = q.warn < 1.6 ? 0.3 : 0.55; S.noise(q.x, q.z, C.cam.soft, 0.7); S.emit('beep', { x: q.x, z: q.z, left: q.warn, q }); }
      if (q.gone >= BOT.lose) { q.warn = q.see = 0; S.emit('camcalm', { x: q.x, z: q.z, q }); check(S, q); } else if (q.warn <= 0) { if (hit) { q.warn = 0; S.wail(q); } else q.warn = 0.001; } return; // спрятался до нуля — робот ещё ищет, полицию вызовет, только если увидит снова
    }
    if (q.held) return; // держат кнопку на спине: он застыл
    if (near < BOT.body + 0.3 && !q.rest) { if (Math.abs(turn(Math.atan2(p.x - q.x, p.z - q.z), q.ang)) < BOT.back || p.moving && !low) { S.emit('bump', { x: q.x, z: q.z, q }); alarm(S, q, { x: p.x, z: p.z }); return; } } // наехал на вора или вор налетел на него
    const was = q.see; q.see = clamp(q.see + (hit && !q.rest ? dt / BOT.charge * (low ? BOT.low : 1) : -dt * 0.6), 0, 1); if (hit && !was) S.emit('camsee', { x: q.x, z: q.z, q }); if (q.see >= 1) { alarm(S, q, q.last); return; }
    if (hit && !q.rest) { q.ang += clamp(turn(Math.atan2(p.x - q.x, p.z - q.z), q.ang), -BOT.turn * 0.6 * dt, BOT.turn * 0.6 * dt); return; } // что-то заметил: встал и присматривается
    const v = S.police ? BOT.hurry : BOT.speed;
    if (q.mode === 'scan') { q.t += dt; const k = clamp(q.t / BOT.scan, 0, 1), w = q.face + Math.sin(k * TAU) * BOT.look; q.ang += clamp(turn(w, q.ang), -BOT.turn * dt, BOT.turn * dt); if (k >= 1) { if (q.off) { q.off = false; home(S, q); } else { q.i = (q.i + 1) % q.route.length; q.mode = 'go'; } } return; }
    if (q.mode === 'check' || q.mode === 'home') { const n = q.path && q.path[0]; if (!n) { if (q.mode === 'home') q.mode = 'go'; else { q.mode = 'scan'; q.t = 0; q.face = q.ang; q.off = true; } return; } if (drive(S, dt, q, n.x, n.z, v)) q.path.shift(); return; }
    const n = q.route[q.i]; if (drive(S, dt, q, n[0], n[1], v)) { if (n[2]) { q.mode = 'scan'; q.t = 0; q.face = q.ang; } else q.i = (q.i + 1) % q.route.length; }
  }
  // Робот тяжёлый: людей он отодвигает, сам не сдвигается.
  function crowd(S, q) {
    const P = S.plan, p = S.p, r = P.regOf(q.x); for (const o of [p, ...S.folk]) { const me = o === p; if (me ? p.hidden || p.climb : ['sleep', 'sofa', 'ko', 'wake'].includes(o.state)) continue; if (P.regOf(o.x) !== r) continue; const dx = o.x - q.x, dz = o.z - q.z, d = hyp(dx, dz), R = BOT.body + (me ? 0.24 : 0.16); if (d < R && d > 1e-3) { const k = (R - d) / d; o.x += dx * k; o.z += dz * k; P.push(o, me ? 0.26 : 0.22, true); } }
  }
  const behind = (p, q) => Math.abs(turn(Math.atan2(p.x - q.x, p.z - q.z), q.ang)) > BOT.back;
  // Что можно сделать рядом с роботом.
  function near(S, add) {
    const p = S.p; for (const q of S.cams) { if (q.type !== 'bot' || q.jam || hyp(q.x - p.x, q.z - p.z) > 1.6) continue; const x = q.x - Math.sin(q.ang) * 0.3, z = q.z - Math.cos(q.ang) * 0.3; if (!S.plan.clear(p.x, p.z, x, z, 2, 2)) continue;
      if (q.nap > 0) { if (S.jams > 0) add('j' + q.id, 'jam', x, z, 1.25, 1.3, { q, y: 1, bias: 0.1 }); } else if (S.live(q) && !(q.boot > 0) && !(q.warn > 0) && !(q.howl > 0) && behind(p, q)) add('o' + q.id, 'switch', x, z, BOT.reach, BOT.hold, { q, y: 1, noise: 0.7, bias: -0.15 }); }
  }
  function off(S, q) { q.nap = BOT.sleep; q.see = 0; S.emit('botoff', { x: q.x, z: q.z, q }); }
  // Кулаком по роботу: звон на весь зал, и он смотрит прямо на вора.
  function clang(S) { const p = S.p; for (const q of S.cams) if (q.type === 'bot' && S.plan.regOf(p.x) === S.plan.regOf(q.x) && hyp(q.x - p.x, q.z - p.z) < 1.25) { p.a = Math.atan2(q.x - p.x, q.z - p.z); S.noise(q.x, q.z, 8, 1.2); S.loud(8); S.emit('clang', { x: q.x, z: q.z, q }); if (S.live(q) && !(q.boot > 0)) { q.rest = 0; alarm(S, q, { x: p.x, z: p.z }); } return true; } return false; }
  root.Patrol = { BOT, make, step, near, off, clang }; if (typeof module !== 'undefined') module.exports = root.Patrol;
})(typeof window === 'undefined' ? globalThis : window);
