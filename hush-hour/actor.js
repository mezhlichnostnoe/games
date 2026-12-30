// Люди в движении: позы, ходьба, удары, лицо.
(function () {
  'use strict';
  const T = window.THREE, M = window.Models, PI = Math.PI, { lit } = window.Paint, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k, damp = (k, dt) => 1 - Math.exp(-k * dt);
  // ---------- люди в движении ----------
  class Actor {
    constructor(kind, scene, un = null, tone = 0) { // un — свои сдвиг и освещение этажа; обёртка w ставит человека на его настоящее место
      const P = window.Paint, was = P.at; P.at = un; this.un = un; this.kind = kind; this.mat = lit({ CHAR: 1 }); if (window.Rich.on) { this.skin = window.Rich.mat({ CHAR: 1 }, {}, 1); Object.assign(this.skin.userData.u, { uFade: this.mat.userData.u.uFade, uFlash: this.mat.userData.u.uFlash }); } P.at = was; this.w = new T.Group(); scene.add(this.w); this.J = M.person(kind, this.mat, this.skin, tone); this.g = this.J.root; this.g.rotation.order = 'YXZ'; this.w.add(this.g); this.ph = 0; this.fade = 1; this.px = 0; this.pz = 0; this.y = 0; this.rx = 0; this.a = 0; this.v = 0; this.set = {}; this.k = {}; this.seenPos = null;
    }
    // Костюм вора: те же детали в других цветах.
    dress(id = 'night') { if (this.suit === id) return; this.suit = id; const dye = window.Feats.dye(id); this.g.traverse(o => { if (o.userData.part) o.geometry = window.Rich.geo(o.userData.part, dye); }); }
    // s: x z a speed crouch run lie sit swing side wind rest dial guard climb y load pose
    // Карточка на шнурке у пояса сзади: видно, у кого её можно стащить.
    tag(c) { const k = c === 'gold' ? 0xffb52e : 0x2f8fff, W = this.J.P.w || 1, b = M.make().box(0.07, 0.05, 0.03, 0xaeb8c4, { y: 0.02, r: 0.008 }).cyl(0.01, 0.01, 0.06, 8, 0x23262f, { y: -0.02 }).box(0.22, 0.29, 0.018, k, { y: -0.19, r: 0.016, glow: 0.5 }).box(0.17, 0.1, 0.024, 0xf4f1ea, { y: -0.24, r: 0.008, glow: 0.12 }).box(0.06, 0.065, 0.027, 0x3a4256, { x: -0.04, y: -0.24, r: 0.006 }).box(0.17, 0.035, 0.024, 0xf4f1ea, { y: -0.115, r: 0.006, glow: 0.12 }), g = new T.Group(); g.position.set(-0.2 * W, 0.04, -0.155 * W); g.rotation.set(0.16, 0.9, 0, 'YXZ'); g.add(new T.Mesh(b.build(), this.mat)); this.J.hips.add(g); this.pass = g; }
    update(s, dt) {
      const J = this.J, P = J.P, fast = damp(14, dt), jump = this.seenPos && Math.hypot(s.x - this.seenPos.x, s.z - this.seenPos.z) > 0.6;
      if (!this.seenPos) { this.px = s.x; this.pz = s.z; this.a = s.a; }
      const kk = jump || this.slide > 0 ? damp(s.swing > 0.02 || s.guard ? 26 : 6, dt) : 1; if (jump) this.slide = 0.5; this.slide = (this.slide || 0) - dt; this.seenPos = { x: s.x, z: s.z }; this.px += (s.x - this.px) * kk; this.pz += (s.z - this.pz) * kk;
      this.a += window.turnTo(s.a, this.a) * damp(16, dt); this.v += ((s.speed || 0) - this.v) * damp(12, dt);
      const pose = s.pose, v = pose === 'run' ? 3.5 : this.v, m = clamp(v / 1.4, 0, 1), run = clamp((v - 3) / 1.4, 0, 1), cr = s.crouch ? 1 : 0; this.ph += v * dt * (s.crouch ? 4.6 : mix(3.6, 2.75, run)) / (P.hip / 0.6);
      const sw = Math.sin(this.ph), amp = m * mix(cr ? 0.5 : 0.62, 1.02, run), t = performance.now() / 1000 + (this.kind.length), br = Math.sin(t * 1.9) * 0.02;
      const q = { hip: P.hip - Math.abs(Math.cos(this.ph)) * 0 + Math.abs(sw) * 0.035 * m, lean: 0.05 * m + 0.26 * run, twist: sw * 0.12 * m, hx: -0.1 * run, hy: 0, aL: sw * amp * 0.85 + br, aR: -sw * amp * 0.85 + br, zL: 0.16 + (P.splay || 0), zR: -0.16 - (P.splay || 0), fL: -0.25 - 1.15 * run, fR: -0.25 - 1.15 * run, lL: -sw * amp, lR: sw * amp, sL: amp * 1.15 * Math.max(0, Math.sin(this.ph + 2.4)), sR: amp * 1.15 * Math.max(0, Math.sin(this.ph + 2.4 + PI)), rx: 0, y: 0, roll: 0 };
      if (cr) { q.hip -= 0.2; q.lean = 0.62; q.hx = -0.5; q.lL -= 0.85; q.lR -= 0.85; q.sL += 1.35; q.sR += 1.35; q.aL = -0.55 + sw * 0.25 * m; q.aR = -0.55 - sw * 0.25 * m; q.fL = q.fR = -0.9; }
      if (s.load) q.lean += 0.12 * s.load;
      if (s.sit) { q.hip = 0.55; q.lL = q.lR = -1.5; q.sL = q.sR = 1.35; q.lean = -0.18; q.aL = q.aR = -0.6; q.fL = q.fR = -0.5; q.hx = 0.05; }
      if (s.watch && this.kind === 'gamer') { const e = Math.sin(t * 7), k = Math.sin(t * 0.9); q.lean = 0.1 + 0.04 * k; q.aL = -0.62 + 0.03 * e; q.aR = -0.62 - 0.03 * e; q.fL = -0.95; q.fR = -0.95; q.zL = -0.52; q.zR = 0.52; q.hx = 0.04; q.roll = 0.07 * k; } // водит геймпадом вслед за игрой
      else if (s.watch) { const e = Math.max(0, Math.sin(t * 1.15)) ** 3; q.lean = -0.12; q.aL = -0.55; q.fL = -1.05; q.zL = 0.02; q.aR = mix(-0.55, -1.25, e); q.fR = mix(-1, -2.15, e); q.zR = mix(-0.02, 0.12, e); q.hx = 0.02 + 0.1 * e; }
      if (s.mix) { const e = this.kind === 'owl' ? 0.15 * Math.sin(t * 1.3) : Math.sin(t * 5.2); q.lean = 0.06 + 0.03 * e; q.aL = -0.95 + 0.05 * Math.sin(t * 2.1); q.aR = -0.95 - 0.06 * Math.sin(t * 2.6); q.fL = -0.75 + 0.07 * e; q.fR = -0.75 - 0.07 * e; q.zL = 0.1; q.zR = -0.1; q.hx = 0.05 + 0.13 * Math.max(0, e); q.roll = 0.03 * Math.sin(t * 2.6); }
      if (s.cook) { const a = t * 3.1, e = Math.max(0, Math.sin(t * 0.55) - 0.82) / 0.18; q.lean = 0.12 + 0.02 * Math.sin(t * 1.5); q.aR = mix(-1.0 + 0.1 * Math.sin(a), -1.35, e); q.fR = mix(-0.62 + 0.09 * Math.cos(a), -2.0, e); q.zR = mix(0.12 + 0.12 * Math.cos(a), 0.3, e); q.aL = -0.5; q.fL = -1.0; q.zL = 0.34; q.hx = mix(0.3, -0.05, e); q.roll = 0.03 * Math.sin(t * 1.5); q.hip -= 0.012 * (1 + Math.sin(t * 3)); } // мешает половником, иногда пробует
      if (pose === 'run') { q.lean = 0.12; q.y = 0.02 * Math.abs(sw); }
      else if (pose === 'watch') { const e = this.kind === 'guard' ? Math.max(0, Math.sin(t * 0.7)) ** 4 : 0; q.lean = 0.08; q.aL = -0.95 + 0.04 * Math.sin(t * 5.1); q.fL = -0.7 + 0.05 * Math.sin(t * 6.3); q.zL = 0.1; q.aR = mix(-0.95 - 0.04 * Math.sin(t * 5.7), -1.3, e); q.fR = mix(-0.7 - 0.05 * Math.sin(t * 6.9), -2.15, e); q.zR = mix(-0.1, 0.12, e); q.hx = -0.04 - 0.16 * Math.max(0, Math.sin(t * 0.6)); }
      else if (pose === 'stream') { const e = clamp(Math.sin(t * 0.9) * 2.4 - 0.6, 0, 1), k = clamp(-Math.sin(t * 0.9) * 2.4 - 1, 0, 1); q.lean = 0.04 + 0.05 * k; q.aR = mix(-0.95, -2.3, e); q.fR = mix(-0.72 + 0.05 * Math.sin(t * 8), -0.75 + 0.42 * Math.sin(t * 10), e); q.zR = mix(-0.08, -0.42, e); q.aL = mix(-0.95, -1.5, k); q.fL = mix(-0.72 - 0.05 * Math.sin(t * 7), -1.0 + 0.3 * Math.sin(t * 9), k); q.zL = mix(0.08, 0.3, k); q.roll = 0.06 * Math.sin(t * 2.3); q.hx = 0.03 + 0.08 * Math.sin(t * 4.6); } // машет зрителям
      else if (pose === 'repair') { const e = Math.sin(t * 7) * (Math.sin(t * 0.8) > -0.2 ? 1 : 0); q.lean = 0.26; q.aL = -0.95; q.fL = -1.0; q.zL = -0.18; q.aR = -1.0 + 0.03 * e; q.fR = -0.92 - 0.05 * e; q.zR = 0.16 + 0.03 * e; q.hx = 0.32; }
      else if (pose === 'cards') { const e = Math.max(0, Math.sin(t * 2.3)); q.lean = 0.08; q.aL = -0.9; q.fL = -1.05 + 0.04 * Math.sin(t * 1.7); q.zL = 0.0; q.aR = mix(-0.75, -1.15, e); q.fR = mix(-1.35, -0.45, e); q.zR = mix(0.1, -0.12, e); q.hx = 0.12 + 0.05 * e; }
      else if (pose === 'fix') { const e = Math.sin(t * 5.4); q.lean = 0.16; q.aL = -0.95; q.fL = -0.85; q.zL = -0.05; q.aR = -1.0 + 0.08 * e; q.fR = -0.75 - 0.12 * e; q.zR = 0.06 + 0.06 * e; q.hx = 0.2; }
      else if (pose === 'guard') { const e = Math.max(0, Math.sin(t * 0.55)) ** 6; q.aL = -0.2; q.fL = -0.4; q.aR = mix(-0.55, -1.3, e); q.fR = mix(-1.05, -2.15, e); q.zR = mix(-0.12, 0.12, e); q.roll = 0.03 * Math.sin(t * 0.8); q.hx = 0.04 * e; } // стоит на посту с пончиком
      else if (pose === 'doze') { const e = Math.sin(t * 1.3); q.lean = -0.1 + 0.015 * e; q.aL = -0.5; q.fL = -1.55; q.zL = -0.12; q.aR = -0.42; q.fR = -1.6; q.zR = 0.12; q.hx = 0.62 + 0.05 * e; q.roll = 0.05; } // спит сидя, руки на животе
      else if (pose === 'polish') { const e = Math.sin(t * 8), k = Math.sin(t * 0.7); q.lean = 0.12; q.aR = -1.5 + 0.14 * e + 0.15 * k; q.fR = -0.45; q.zR = 0.02 + 0.2 * Math.sin(t * 8 + 1.6); q.aL = 0.5; q.fL = -1.0; q.zL = 0.0; q.twist = 0.08 * k; q.hx = 0.05; }
      else if (pose === 'up') { q.aL = q.aR = -2.85 + 0.05 * Math.sin(t * 9); q.fL = q.fR = -0.3; q.zL = 0.42; q.zR = -0.42; q.lean = -0.04; q.hx = -0.06; q.roll = 0.03 * Math.sin(t * 3); } // руки вверх
      else if (pose === 'radio') { q.aL = -0.85; q.fL = -2.3; q.zL = 0.28; q.aR = -0.15 + 0.1 * Math.sin(t * 6); q.fR = -0.6; q.zR = -0.3; q.hx = 0.12; } // докладывает в рацию
      if (s.dream) { q.aL = -1.5 + 0.07 * Math.sin(t * 1.7); q.aR = -1.5 + 0.07 * Math.sin(t * 1.7 + 1.2); q.fL = q.fR = -0.08; q.zL = 0.1; q.zR = -0.1; q.roll = 0.06 * Math.sin(this.ph * 0.5 + t * 0.9); q.hx = 0.12; q.lean = 0.02; }
      if (s.dangle) { q.sL = 1.2 + 0.32 * Math.sin(t * 1.7); q.sR = 1.2 - 0.32 * Math.sin(t * 1.7 + 0.4); q.lean = 0.08; q.aL = 0.28; q.aR = 0.28; q.fL = q.fR = -0.12; q.zL = 0.42; q.zR = -0.42; q.hx = -0.04 + 0.04 * Math.sin(t * 0.7); }
      if (s.cheer) { const e = Math.abs(Math.sin(t * 5)); q.aL = -2.5 - 0.3 * e; q.aR = -2.5 - 0.3 * (1 - e); q.fL = q.fR = -0.45; q.zL = 0.5; q.zR = -0.5; q.lean = -0.06; q.roll = 0.06 * Math.sin(t * 5); q.hx = -0.1; }
      if (s.guard) { q.aL = -1.05; q.aR = -0.95; q.fL = q.fR = -1.75; q.zL = 0.28; q.zR = -0.28; q.lean += 0.12; if (!m) { q.lL = -0.28; q.lR = 0.22; q.hip -= 0.03; q.sL = q.sR = 0.25; } }
      if (s.swing > 0.02) { const k = Math.sin(clamp(s.swing, 0, 1) * PI) , n = s.side > 0 ? 'L' : 'R'; q['a' + n] = mix(q['a' + n], -1.6, k); q['f' + n] = mix(q['f' + n], -0.05, k); q.twist = (s.side > 0 ? -1 : 1) * 0.6 * k; q.lean += 0.15 * k; }
      if (s.wind !== undefined) { q.aR = -2.75; q.fR = -1; q.zR = -0.45; q.aL = -0.8; q.fL = -1.4; q.lean = -0.2; q.twist = -0.55; if (s.wind === 'slam') { q.aL = -2.9; q.fL = -0.7; q.zL = 0.2; q.zR = -0.2; q.aR = -2.9; q.fR = -0.7; q.twist = 0; q.lean = -0.32; } else if (s.wind !== 'hook') { q.aR = 0.75; q.fR = -2; q.zR = -0.3; q.lean = 0.02; q.twist = -0.75; } }
      if (s.rest > 0) { const k = clamp(s.rest * 2.2, 0, 1); q.aR = mix(q.aR, -1.05, k); q.fR = mix(q.fR, -0.1, k); q.lean = mix(q.lean, 0.62, k); q.twist = mix(q.twist, 0.6, k); }
      if (s.dash) { q.lean = 0.35; q.hip -= 0.14; q.lL = -1.05; q.lR = 0.85; q.sL = 0.7; q.sR = 0.5; q.aL = 0.7; q.aR = -1.2; q.zL = 0.7; q.zR = -0.7; q.fL = q.fR = -0.7; q.hx = -0.1; }
      if (s.dizzy) { q.hx = 0.3; q.lean = 0.15 + Math.sin(t * 7) * 0.12; q.roll = Math.sin(t * 5) * 0.12; q.aL = q.aR = 0.1; q.fL = q.fR = -0.2; }
      if (s.dial) { q.aR = -1; q.fR = -2.35; q.zR = -0.5; q.aL = -0.5 + Math.sin(t * 14) * 0.25; q.fL = -1.3; q.hx = 0.1; }
      if (s.point) { q.aR = -1.55; q.fR = -0.05; }
      if (s.climb !== undefined) { const k = Math.sin(s.climb * PI); q.y = k * 0.62; q.lean = 0.7 * k; q.lL = -1.3 * k; q.lR = 0.6 * k; q.sL = 1.6 * k; q.sR = 0.7 * k; q.aL = q.aR = -1.3 * k; }
      if (s.work) { q.aL = -1.15 + Math.sin(t * 16) * 0.14; q.aR = -1.15 - Math.sin(t * 16) * 0.14; q.fL = q.fR = -0.5; q.lean = 0.3; }
      if (s.lie !== undefined) { q.rx = -PI / 2; q.y = s.lie; q.hip = P.hip; q.lean = 0; q.twist = 0; q.hx = 0.1; q.lL = -0.06; q.lR = 0.05; q.sL = q.sR = 0.05; q.aL = q.aR = 0; q.zL = s.spread ? 1.25 : 0.2; q.zR = s.spread ? -1.25 : -0.2; q.fL = q.fR = s.spread ? -0.2 : 0; if (!s.spread) { q.zL = 0.06; q.zR = -0.06; } if (s.spread) { q.lL = -0.1; q.lR = -0.1; } }
      if (s.shake) { q.roll += Math.sin(t * 60) * 0.05; }
      const S = this.set, go = (k, f) => { S[k] = S[k] === undefined ? q[k] : S[k] + (q[k] - S[k]) * f; return S[k]; };
      const quick = damp(s.swing > 0.02 || s.rest > 0 ? 34 : 15, dt);
      J.hips.position.y = go('hip', fast); J.body.rotation.x = go('lean', quick); J.body.rotation.y = go('twist', quick); J.body.rotation.z = go('roll', quick); J.head.rotation.x = go('hx', fast) - J.body.rotation.x * 0.45; J.head.rotation.y = this.hy = (this.hy || 0) + ((s.look || (pose === 'watch' ? Math.sin(t * 0.8) * 0.4 : pose === 'guard' ? Math.sin(t * 0.5) * 0.55 : 0)) - (this.hy || 0)) * damp(9, dt);
      if (J.tail) { const T1 = this.tail || (this.tail = { x: 0, vx: 0, z: 0, vz: 0, a: this.a }), turnV = clamp(window.turnTo(this.a, T1.a) / Math.max(dt, 1e-3), -9, 9); T1.a = this.a; T1.vx += ((-0.16 * v - 0.12 * Math.abs(sw) * m) - T1.x) * 90 * dt - T1.vx * 7 * dt; T1.vz += (0.09 * turnV + 0.1 * sw * m - T1.z) * 90 * dt - T1.vz * 7 * dt; T1.x = clamp(T1.x + T1.vx * dt, -1.2, 0.5); T1.z = clamp(T1.z + T1.vz * dt, -0.8, 0.8); J.tail.rotation.set(this.kind === 'thief' ? -T1.x : T1.x * 0.35, 0, T1.z); }
      if (M.face) M.face(this, s.mood, dt, s.look || 0);
      J.armL.rotation.set(go('aL', quick), 0, go('zL', quick)); J.armR.rotation.set(go('aR', quick), 0, go('zR', quick)); J.foreL.rotation.x = go('fL', quick); J.foreR.rotation.x = go('fR', quick);
      J.legL.rotation.x = go('lL', fast); J.legR.rotation.x = go('lR', fast); J.shinL.rotation.x = go('sL', fast); J.shinR.rotation.x = go('sR', fast);
      go('rx', damp(9, dt)); go('y', damp(12, dt));
      const lay = -S.rx / (PI / 2), fx = Math.sin(this.a), fz = Math.cos(this.a), off = lay * (P.hip + 0.12);
      this.g.position.set(this.px + fx * off, S.y, this.pz + fz * off); this.g.rotation.set(S.rx, this.a, 0);
      if (J.bag) { const b = s.bag || 0, k = this.bagK = (this.bagK || 0) + (b - (this.bagK || 0)) * damp(9, dt), z = 0.42 + k * 0.78; J.bag.scale.set(z, z * (1 + 0.03 * sw * m), z); J.bag.position.y = 0.3 - k * 0.04; J.bag.rotation.x = -0.1 + 0.08 * sw * m; J.bag.visible = J.bag.userData.strap.visible = k > 0.02; }
      this.fade += ((s.show === false ? 0 : 1) - this.fade) * damp(11, dt); this.mat.userData.u.uFade.value = this.fade; this.g.visible = this.fade > 0.02;
      const F = this.mat.userData.u.uFlash.value; F.set(0, 0, 0); if (s.flash > 0) F.setScalar(0.2 * clamp(s.flash / 0.16, 0, 1)); if (s.warn) F.set(0.4 * s.warn, 0.01 * s.warn, 0);
    }
    head() { return { x: this.g.position.x + (this.set.rx < -0.8 ? Math.sin(this.a) * -1.35 : 0), y: (this.set.rx < -0.8 ? 0.35 + this.set.y : this.J.hips.position.y + this.set.y + 1.02 * this.J.P.tall), z: this.g.position.z + (this.set.rx < -0.8 ? Math.cos(this.a) * -1.35 : 0) }; }
  }
  window.Actor = Actor;
})();
