'use strict';
/* Аномалии собраны из частей: тело, лицо, верхушка, хвост. Гибрид 'volt.blink' — тело Вольта, лицо и верхушка Моргуна.
   Лица рисуются в координатах своего хозяина: eye — высота глаз, к ней лицо и привязано. s — масштаб чужого лица на этом теле.
   o: time, watched, lit, night, esc 0..1, happy, gross, need, tired, cry, run, fruit, bitten, thief */
const BEAST = {
  blink: {
    c: { body: '#7a55e0', limb: '#5a3ab8', belly: '#a58bf2' }, eye: -70, s: .92, top: [0, -97], crown: -102, backTop: true, tint: '#7a55e0',
    move(o) { const stiff = o.night ? o.lit : false; g.translate(stiff ? Math.sin(o.time * 40) * .6 : 0, o.happy ? -Math.abs(Math.sin(o.time * 8)) * 12 : 0); },
    stiff: o => o.night ? o.lit : o.watched && !o.happy && !o.need, creep: o => o.night && !o.lit,
    back(o, c) {
      const T = o.time, creep = this.creep(o), br = this.stiff(o) ? 0 : Math.sin(T * 3) * 2, reach = creep ? 14 + Math.min(1, o.esc) * 20 : 0;
      for (const s of [-1, 1]) limb([s * 15, -10, s * 17 + (o.run && !o.lit ? Math.sin(T * 16) * s * 9 : 0), -2], c.limb, 13);
      if (!o.happy) for (const s of [-1, 1]) { limb([s * 32, -52, s * (52 + reach * .3), -44 + br, s * (44 + reach * .2), creep ? -58 - reach : -16], c.body, 10); for (const q of [-6, 0, 6]) limb([s * (44 + reach * .2) + q, creep ? -62 - reach : -13, s * (44 + reach * .2) + q * 1.5, creep ? -73 - reach : -5], '#fff', 2.5); }
      else for (const s of [-1, 1]) limb([s * 30, -56, s * 52, -62, s * 48, -92 + Math.sin(T * 14 + s) * 6], c.body, 10);
    },
    body(o, c) { const stiff = this.stiff(o); fur(0, -55, 34, 47 + (stiff ? 0 : Math.sin(o.time * 3) * 2), 22, 8, c.body, stiff ? 0 : o.time); oval(0, -28, 19, 17, c.belly); },
    topper() { for (const s of [-1, 1]) path(`M${s * 14} -1Q${s * 18} -23 ${s * 32} -25Q${s * 32} -7 ${s * 27} 7Z`, '#ffd9a0'); },
    face(o) {
      const T = o.time, creep = this.creep(o), stiff = this.stiff(o), ex = stiff || o.need ? 0 : Math.sin(T * .9) * 5, shut = !creep && !stiff && T % 4 < .13, lid = this.c.body; dot(0, -70, 23, '#fff', 3);
      if (shut) { dot(0, -70, 21.5, lid); path('M-20-68Q0-58 20-68', null, 3); }
      else { dot(ex, -70, creep ? 14 : 12, '#ff9a2e'); if (creep) oval(ex, -70, 3.5, 11, INK); else dot(ex, -70, stiff ? 4 : 7, INK); dot(ex - 4, -75, 3.5, '#fff'); if (o.tired || o.gross) { g.save(); g.beginPath(); g.arc(0, -70, 21.5, 0, 7); g.clip(); fill(lid, -24, -95, 48, 23); g.restore(); path('M-21-72H21', null, 3); g.strokeStyle = '#e8506a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-19, -65); g.lineTo(-11, -66); g.moveTo(19, -63); g.lineTo(11, -65); g.stroke(); } }
      if (o.cry) return; if (creep) { path('M-19-37Q0-26 19-37 15-15 0-14-15-15-19-37Z', '#3a1140'); path('M-13-34-9-26-5-32 0-25 5-32 9-26 13-34', '#fff', 0); } else if (o.happy) path('M-13-38Q0-34 13-38 10-20 0-20-10-20-13-38Z', '#8c2448'); else if (stiff) path('M-9-33H9', null, 3); else if (o.gross || o.tired) path('M-9-28Q0-36 9-28', null, 3); else { path('M-9-35Q0-27 9-35', null, 3); path('M-5-32V-27H0V-31', '#fff', 2); }
      if (stiff && !o.night) path('M28-100Q21-90 28-87 35-90 28-100Z', '#8fe3ff', 2.2);
    },
    glint(T) { if (T % 4 > .13) { glow(0, 0, 34, '#ff9a2e', .7); g.globalAlpha = .9; oval(0, 0, 13, 13, '#ffb04a'); oval(0, 0, 3.5, 11, INK); } },
  },
  volt: {
    c: { body: '#a6e83a', limb: '#7cc122', belly: '#7cc122' }, eye: -49, s: .84, top: [0, -80], crown: -82, backTop: true, tint: '#a6e83a',
    eat: o => o.night && o.lit,
    extra(o) { const w = 54 + Math.sin(o.time * 2.5) * 5; limb([26, -10, 58, 6, w, -26], '#3c4762', 6); g.save(); g.translate(w, -30); round(-8, -10, 16, 13, 4, '#e6ecf8', INK, 3); limb([-4, -11, -4, -17], '#aab6d0', 2); limb([4, -11, 4, -17], '#aab6d0', 2); g.restore(); },
    move(o) { const eat = this.eat(o), big = 1 + Math.min(1, o.esc) * .28 + (eat ? Math.sin(o.time * 22) * .03 : 0), sq = 1 + Math.sin(o.time * (o.happy ? 11 : 3)) * (o.happy ? .08 : .03); g.scale(big * (2 - sq), big * sq); },
    topper(o) { const T = o.time, hot = this.eat(o) || o.happy; for (const s of [-1, 1]) { const lx = s * (25 + Math.sin(T * 4 + s) * 2); limb([s * 14, 10, s * 18, -10, lx, -16], '#6fae22', 5); dot(lx, -21, 9, hot ? '#fffbd0' : '#ffe26a', 3); if (hot || o.night) glow(lx, -21, 34, '#fff08a', this.eat(o) ? .9 : .5); } },
    body(o, c) { path('M-40-22C-46-60-28-82 0-82S46-60 40-22C38 2 24 1 14-3 6 2-6 2-14-3-24 1-38 2-40-22Z', c.body === this.c.body && (this.eat(o) || o.happy) ? '#d8ff5e' : c.body); g.globalAlpha = .4; oval(-17, -58, 8, 14, '#fff', 0, .4); g.globalAlpha = 1; for (const [x, y, r] of [[24, -30, 5], [28, -44, 3.5], [-28, -20, 4], ...(c.body === this.c.body ? [] : [[-31, -38, 5], [16, -14, 4], [-14, -12, 3.5]])]) dot(x, y, r, c.belly); },
    face(o) {
      const T = o.time, eat = this.eat(o), wild = eat || o.esc > .6; for (const s of [-1, 1]) { oval(s * 14, -49, 10.5, wild ? 13 : 11, '#fff', 3); if (o.night && !eat && !o.run && o.esc < .6) path(`M${s * 14 - 10}-48Q${s * 14}-41 ${s * 14 + 10}-48`, '#7cc122', 3); else { dot(s * 14 + (o.gross ? 0 : Math.sin(T * 1.3) * 3), -48, wild ? 3.5 : 5.5, INK); dot(s * 14 - 2, -52, 2, '#fff'); } }
      if (o.cry) return; if (eat || o.happy) { path('M-16-30Q0-24 16-30 14-10 0-9-14-10-16-30Z', '#1f5c2e'); path('M-13-28-8-21-3-26 2-20 7-26 12-28', '#fff', 0); } else if (o.gross) path('M-11-18Q0-28 11-18', null, 3); else path('M-12-25-7-20-2-25 3-20 8-25 12-22', null, 3);
    },
    sparks(o) { if (!(this.eat(o) || o.happy || o.run)) return; g.strokeStyle = '#fffbc0'; g.lineWidth = 2.5; for (let i = 0; i < 4; i++) { const a = i * 1.7 + Math.floor(o.time * 14) * 1.3, x = Math.cos(a) * 50, y = -42 + Math.sin(a) * 46; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 7, y - 7); g.lineTo(x + 5, y + 2); g.lineTo(x + 14, y - 5); g.stroke(); } },
  },
  copy: {
    c: { body: '#ff62b0', limb: '#e8489a', belly: '#ffb0d8' }, eye: -66, s: .74, top: [0, -92], crown: -118, tint: '#ff62b0',
    move(o) { g.translate(0, o.happy ? -Math.abs(Math.sin(o.time * 8)) * 12 : 0); },
    extra(o) { tail(24, -8, o.time, 1.35); },
    back(o, c) { const w = Math.sin(o.time * 2.4) * 4; for (const s of [-1, 1]) limb([s * 28, -46, s * 50, -40 + w * s, s * 44, o.happy ? -76 : -20], c.limb, 9); },
    body(o, c) { const w = Math.sin(o.time * 2.4) * 4; path(`M-34 0C-40-30-34-60-22-82-16-98 ${12 + w}-104 20-84 34-62 40-30 34 0 24-6 20-6 12 0 4-6-4-6-12 0-20-6-24-6-34 0Z`, c.body); path('M-22-30C-24-50-16-66-12-74', null, 2.5); oval(4, -22, 16, 14, c.belly); },
    face(o) {
      const T = o.time; for (const s of [-1, 1]) { dot(s * 12, -66, 11, '#fff', 3); g.strokeStyle = '#7a2be0'; g.lineWidth = 2.6; g.beginPath(); for (let a = 0; a < 12; a += .4) { const r = a * .62, p = a + T * 2 * s; g.lineTo(s * 12 + Math.cos(p) * r, -66 + Math.sin(p) * r); } g.stroke(); }
      path('M0-52C-6-58-20-56-22-48-12-46-6-46 0-50 6-46 12-46 22-48 20-56 6-58 0-52Z', '#4a2a1c', 2.5); if (o.cry) return; if (o.happy) path('M-10-42Q0-40 10-42 8-30 0-30-8-30-10-42Z', '#8c2448'); else path(o.gross ? 'M-8-36Q0-43 8-36' : 'M-8-41Q0-34 8-41', null, 3);
    },
    topper(o) { g.translate(Math.sin(o.time * 2.4) * 3, 0); g.rotate(.08); round(-24, -3, 48, 7, 3, '#2b3350', INK, 3); round(-15, -26, 30, 24, 3, '#2b3350', INK, 3); fill('#ffd23f', -13.5, -10, 27, 5); },
    glint() { for (const d of [-1, 1]) dot(d * 12, 0, 6, 'rgba(255,120,200,.75)'); },
  },
  sing: {
    c: { body: '#fff1f6', limb: '#ffd3e6', belly: '#ffd3e6' }, eye: -58, s: .86, top: [0, -80], crown: -84, tint: '#ffb3d0',
    move(o) { const cry = o.cry > 0, puff = 1 + Math.sin(o.time * 2.5) * .02 + (cry ? Math.sin(o.time * 26) * .02 : 0); g.translate(0, o.happy ? -Math.abs(Math.sin(o.time * 7)) * 10 : 0); g.scale(puff, puff); },
    back(o, c) { const up = o.cry > 0 || o.happy; for (const s of [-1, 1]) { oval(s * 13, -3, 9, 5, '#ff9a4a', 3); path(`M${s * 34}-52Q${s * 62}${up ? -88 + Math.sin(o.time * 16) * 6 : -44} ${s * 58}-22 ${s * 44}-20 ${s * 34}-28Z`, c.limb); } },
    body(o, c) { fur(0, -46, 38, 38, 26, 7, c.body, o.time); if (c.body !== this.c.body || c.limb !== this.c.limb) oval(0, -24, 20, 13, c.belly); },
    face(o) {
      const cry = o.cry > 0, open = cry ? 1 : o.happy ? .75 : 0, sleepy = !cry && !o.happy && !o.need && !o.night; for (const s of [-1, 1]) oval(s * 25, -40, 7, 5, '#ffb3d0');
      for (const s of [-1, 1]) { if (cry) path(`M${s * 24}-66 ${s * 12}-59 ${s * 24}-54`, null, 3); else if (sleepy) path(`M${s * 17 - 8}-58Q${s * 17}-51 ${s * 17 + 8}-58`, null, 3); else { oval(s * 17, -58, 7, 9, INK); dot(s * 17 - 2, -61, 2.8, '#fff'); } }
      if (open) { oval(0, -30, 11 + open * 8, 6 + open * 13, '#8c2448', 3); oval(0, -22, 9, 6, '#ff7a9c'); } else path(o.gross ? 'M-7-34Q0-42 7-34' : 'M-6-40H6L0-31Z', '#ffb03a', 2.6);
    },
    topper() { g.translate(16, -6); g.rotate(.25); path('M0 0-15-10V10Z', '#ff4f7d'); path('M0 0 15-10V10Z', '#ff4f7d'); dot(0, 0, 4.5, '#ffd23f', 2.5); },
    glint() { for (const d of [-1, 1]) oval(d * 17, 0, 5, 6, 'rgba(255,215,235,.8)'); },
  },
  capy: {
    c: { body: '#b57a45', limb: '#8a5830', belly: '#d9a873' }, eye: -70, s: .95, top: [0, -93], crown: -112, tint: '#ff9f2e',
    move(o) { const b = Math.sin(o.time * 1.4) * .012; g.scale(1 + b, 1 - b); g.translate(0, o.happy ? -Math.abs(Math.sin(o.time * 4)) * 5 : 0); },
    back(o, c) { for (const s of [-1, 1]) { limb([s * 20, -14, s * 21, -3], c.limb, 14); dot(s * 27, -88, 8, c.limb, 3); } },
    body(o, c) { path('M-39-20C-45-52-38-84-24-91-10-97 10-97 24-91 38-84 45-52 39-20 32-3-32-3-39-20Z', c.body); oval(0, -19, 23, 12, c.belly); path('M-35-58-29-55M-37-48-31-46M35-58 29-55M37-48 31-46', null, 2.2); },
    face(o) {
      for (const s of [-1, 1]) { if (o.happy) path(`M${s * 21 - 8}-68Q${s * 21}-77 ${s * 21 + 8}-68`, null, 3.4); else { oval(s * 21, -68, 8, 7, '#fff', 2.6); g.save(); g.beginPath(); g.ellipse(s * 21, -68, 7, 6, 0, 0, 7); g.clip(); dot(s * 21, -66, 4.6, INK); fill('#9a6436', s * 21 - 10, -80, 20, 12); g.restore(); path(`M${s * 21 - 8.5}-68H${s * 21 + 8.5}`, null, 3); } }
      round(-22, -62, 44, 32, 14, '#d9a873', INK, 3); for (const s of [-1, 1]) oval(s * 8, -54, 3.2, 4.2, INK, 0, s * .4); if (o.cry) return; if (o.gross) path('M-8-36Q0-43 8-36', null, 3); else if (o.happy) path('M-10-44Q0-34 10-44', null, 3); else path('M0-49V-43M-8-41Q-4-38 0-43 4-38 8-41', null, 2.8);
    },
    topper(o) { if (o.fruit === false) return; g.translate(0, o.happy ? -4 - Math.abs(Math.sin(o.time * 4 + .6)) * 5 : 0); fruitShape(0, -7, 1); },
    glint() { for (const d of [-1, 1]) { g.beginPath(); g.arc(d * 21, 2, 6.5, 0, Math.PI); g.fillStyle = 'rgba(255,205,130,.85)'; g.fill(); } },
  },
  goose: {
    c: { body: '#f7f9ff', limb: '#cfd9ef', belly: '#dfe6f5' }, eye: -96, s: .6, self: .74, top: [0, -114], crown: -114, tint: '#dfe6f5',
    move(o) { const q = o.run || o.happy ? 1 : 0; g.translate(0, q ? -Math.abs(Math.sin(o.time * 12)) * 6 : 0); g.rotate(q ? Math.sin(o.time * 12) * .07 : Math.sin(o.time * 2) * .02); g.scale(.94, .92); },
    back(o, c) { const T = o.time, k = o.run ? Math.sin(T * 18) * 7 : 0; for (const s of [-1, 1]) { limb([s * 13, -14, s * 13 + k * s, -4], '#ff9a2e', 4); path(`M${s * 13 + k * s - 10} 0L${s * 13 + k * s}-8 ${s * 13 + k * s + 10} 0Z`, '#ff9a2e', 2.8); } path('M-34-34Q-52-46-50-30-46-18-32-20Z', c.body); },
    body(o, c) {
      path('M-37-27C-39-50-21-57-14-70-13-82-19-88-19-98-17-119 17-119 19-98 19-88 13-82 14-70 21-57 39-50 37-27 34-3-34-3-37-27Z', c.body); const w = o.happy || o.run || o.cry ? -24 + Math.sin(o.time * 20) * 8 : 0; for (const s of [-1, 1]) path(`M${s * 22}-46Q${s * 50} ${-50 + w} ${s * 47} ${-24 + w * .7}Q${s * 38}-14 ${s * 21}-20Z`, c.limb);
    },
    face(o) {
      const honk = o.happy || o.run || o.night && !o.lit && o.esc > .5; path('M-30-109Q0-117 30-109L31-88Q0-82-31-88Z', '#2b3350', 3); for (const s of [-1, 1]) { oval(s * 13, -97, 8.5, 9, '#fff', 2.4); dot(s * 12 + (honk ? 0 : Math.sin(o.time * 1.7) * 2.5), -96, 4, INK); path(`M${s * 24}-109 ${s * 4}-102`, null, 4.5); }
      if (o.cry) return; if (honk) { path('M-17-84Q0-94 17-84L6-70H-6Z', '#ff9a2e'); path('M-14-62Q0-48 14-62L6-70H-6Z', '#e67e12'); oval(0, -66, 6, 4, '#ff5d7a'); } else if (o.gross) { path('M-17-82Q0-92 17-82L0-66Z', '#ff9a2e'); path('M-9-76Q0-81 9-76', null, 2.4); } else { path('M-17-84Q0-92 17-84L0-62Z', '#ff9a2e'); path('M-11-77Q0-71 11-77', null, 2.4); }
    },
    topper() { path('M-7 5Q-17-10-7-18-5-10-1-24 6-13 12-18 14-6 7 5Z', '#fff', 2.8); },
    glint(T) { for (const d of [-1, 1]) { oval(d * 13, 0, 7, 7, 'rgba(255,255,255,.85)'); dot(d * 12 + Math.sin(T * 1.7) * 2.5, 1, 3, INK); path(`M${d * 24}-12 ${d * 4}-4`, null, 5); } },
  },
  loaf: {
    c: { body: '#e8a548', limb: '#c47f2c', belly: '#ffe3ae' }, eye: -58, s: .95, top: [0, -86], crown: -90, backTop: true, tint: '#e8a548',
    move(o) { const b = o.happy ? Math.sin(o.time * 10) * .05 : Math.sin(o.time * 2) * .012; g.scale(1 + b, 1 - b); },
    extra(o) { const w = Math.sin(o.time * 2) * 8; limb([34, -12, 60, -10, 52 + w, -46], '#d9923a', 9); },
    body(o, c) {
      path('M-41-16C-52-42-47-76-30-86-14-94 14-94 30-86 47-76 52-42 41-16 38-2-38-2-41-16Z', c.body); g.globalAlpha = .55; path('M-39-14Q0-30 39-14 34-5 0-5-34-5-39-14Z', c.belly, 0); g.globalAlpha = 1; for (const x of [-15, 3, 21]) path(`M${x - 7}-77Q${x + 3}-82 ${x + 5}-90`, null, 5.5), g.save(), g.strokeStyle = c.belly, g.lineWidth = 2.6, g.stroke(new Path2D(`M${x - 7}-77Q${x + 3}-82 ${x + 5}-90`)), g.restore();
      for (const s of [-1, 1]) { oval(s * 15, -6, 11, 7, c.belly, 3); path(`M${s * 15 - 3}-4V0M${s * 15 + 3}-4V0`, null, 2); } if (o.bitten) { path('M50-74C36-70 30-76 28-84 20-86 18-94 22-100L56-100Z', '#1b1430', 0); path('M46-66C38-64 32-70 30-78 22-80 18-86 19-91', null, 3); path('M43-64C35-60 27-66 26-74 18-76 15-82 15-90', null, 2); }
    },
    face(o) {
      for (const s of [-1, 1]) { oval(s * 17, -58, 10, 9, '#fff', 3); g.save(); g.beginPath(); g.ellipse(s * 17, -58, 9, 8, 0, 0, 7); g.clip(); dot(s * 17, -56, 5.5, o.night ? '#1f8f4a' : INK); dot(s * 17 - 2, -58, 1.8, '#fff'); fill('#d08a35', s * 17 - 12, -70, 24, 9); g.restore(); path(`M${s * 17 - 10}-61H${s * 17 + 10}`, null, 3.2); }
      path('M-5-47H5L0-41Z', '#ff8fa8', 2.4); path('M-42-46-28-44M-41-36-28-39M42-46 28-44M41-36 28-39', null, 2); if (o.cry) return; if (o.happy) path('M0-41V-37M-9-36Q-4-29 0-36 4-29 9-36', null, 2.8); else if (o.gross || o.bitten) path('M-8-31Q0-38 8-31', null, 3); else path('M0-41V-35M-8-34H8', null, 2.8);
    },
    topper(o) { for (const s of [-1, 1]) { path(`M${s * 12} 0 ${s * 27}-24 ${s * 36} 8Z`, this.c.body); path(`M${s * 19}-2 ${s * 26}-14 ${s * 30} 2Z`, '#ff9fb2', 0); } },
    glint() { for (const d of [-1, 1]) { oval(d * 17, 1, 7, 5, 'rgba(120,255,160,.85)'); oval(d * 17, 1, 1.8, 5, INK); } },
  },
};
function fruitShape(x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); dot(0, 0, 11, '#ff9f2e', 3); g.globalAlpha = .5; dot(-4, -4, 3, '#fff'); g.globalAlpha = 1; path('M0-10Q8-20 15-13 10-6 0-10Z', '#4fc46a', 2.4); g.restore(); }
function tail(x, y, T, s = 1) { g.save(); g.translate(x, y); g.scale(s, s); const w = Math.sin(T * 5) * 7; limb([0, 0, 18, 4, 19 + w * .5, -16], '#8a35e0', 7); path(`M${19 + w * .5}-18Q${11 + w}-28 ${22 + w}-33 ${32 + w}-24 ${24 + w * .5}-15Z`, '#ffd23f', 2.6); g.restore(); }
const kin = k => { const [a, b] = k.split('.'); return [BEAST[a], BEAST[b || a]]; };
// Слёзы для тех, у кого в родне Певунья, а лицо другое.
function tears(o, y) { const T = o.time; oval(0, y + 27, 13, 14, '#8c2448', 3); oval(0, y + 35, 8, 5, '#ff7a9c'); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const k = (T * 1.6 + i * .5) % 1; oval(s * (24 + k * 20), y + 4 + k * k * 50, 3.5, 5.5, '#7fdcff', 2); } }
function monster(k, x, y, s, o) {
  const [A, B] = kin(k), mix = A !== B, c = mix ? { body: A.c.body, limb: shade(B.tint, -.12), belly: B === BEAST.volt || B === BEAST.blink ? B.tint : B.c.belly } : A.c; o = { esc: 0, cry: 0, ...o };
  g.save(); g.translate(x, y); if (!o.noShadow) { g.fillStyle = 'rgba(8,8,30,.3)'; g.beginPath(); g.ellipse(0, 0, 42 * s, 9 * s, 0, 0, 7); g.fill(); } g.scale(s, s);
  if (o.fruit === false && k.includes('capy')) fruitShape(-46, -10, 1);
  if (A.move) A.move(o); if (A.extra) A.extra(o); if (mix && B.extra) { g.save(); g.scale(-1, 1); B.extra(o); g.restore(); } if (A.back) A.back(o, c);
  const top = () => { g.save(); g.translate(...A.top); const q = mix ? Math.min(1, A.s + .1) : 1; g.scale(q, q); B.topper(o, c); g.restore(); }, hs = mix ? A.s * (B.self ? 1.05 : 1) : A.self || 1;
  if (B.backTop) top(); A.body(o, c); g.save(); g.translate(0, A.eye); g.scale(hs, hs); g.translate(0, -B.eye); B.face(o); if (o.cry && B !== BEAST.sing) tears(o, B.eye); else if (o.cry) tears2(o); g.restore(); if (!B.backTop) top(); if (A.sparks) A.sparks(o); else if (B.sparks) B.sparks(o); g.restore();
}
function tears2(o) { for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const k = (o.time * 1.6 + i * .5) % 1; oval(s * (27 + k * 22), -56 + k * k * 50, 3.5, 5.5, '#7fdcff', 2); } }
// Глаза в темноте: по ним игрок узнаёт, кто где сидит.
function glint(k, x, y, s, T) { const [A, B] = kin(k); if (!B.glint) return; g.save(); g.translate(x, y); g.scale(s, s); g.translate(0, A.eye); const q = A === B ? A.self || 1 : A.s; g.scale(q, q); B.glint(T); g.restore(); g.globalAlpha = 1; }
const crownAt = k => kin(k)[0].crown - (k.includes('.') && !kin(k)[1].backTop ? 12 : 0);
// Кто спрятан: тень для дневника и лаборатории. Холст уже подготовлен, точка пола — (0, 0).
function silhouette(x, w, h, color) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over'; }

function pigeon(x, y, s, T, o) {
  g.save(); g.translate(x, y); g.scale(s * (o.flip ? -1 : 1), s); const fly = o.fly, peck = fly ? 0 : Math.max(0, Math.sin(T * 9 + x)) * .5; if (fly) g.translate(0, Math.sin(T * 20) * 3);
  if (!fly) path('M-3 10V16M4 10V16', null, 2.6); path('M-22 2-10-5-9 6Z', '#7d8aa8', 2.6); oval(0, 2, 13, 10, '#9fb0cf', 2.8); if (fly) path(`M-6 0Q-4 ${-20 + Math.sin(T * 24) * 14} 8 ${-16 + Math.sin(T * 24) * 14}L6 2Z`, '#c5d2ea', 2.6); else path('M-8-1Q0-6 7 1 0 9-8-1Z', '#7d8aa8', 2.4);
  g.save(); g.translate(9, -5); g.rotate(peck); dot(3, -6, 7, '#7f8fb5', 2.8); path('M9-7 17-4 9-2Z', '#ffb03a', 2.2); dot(4, -7, 2.6, '#ff7a3a'); dot(4, -7, 1.2, INK); g.restore(); g.restore();
}
function robot(x, y, s, T) {
  g.save(); g.translate(x, y); g.scale(s, s); const b = Math.sin(T * 3) * 2; for (const d of [-1, 1]) { dot(d * 13, -7, 8, '#2b3350', 3); dot(d * 13, -7, 3, '#8fa6d6'); } round(-20, -46 + b, 40, 34, 9, '#7fd0ff', INK, 3); round(-12, -36 + b, 24, 14, 4, '#2b3350'); path(`M-7 ${-29 + b}H-3L0 ${-33 + b} 3 ${-25 + b} 5 ${-29 + b}H8`, null, 0); g.strokeStyle = '#5dffa0'; g.lineWidth = 2.4; g.stroke(new Path2D(`M-8 ${-29 + b}H-3L0 ${-34 + b} 3 ${-24 + b} 5 ${-29 + b}H9`));
  limb([20, -32 + b, 34, -30, 36, -42 + b], '#5aa8dc', 5); g.save(); g.translate(40, -50 + b); g.rotate(.5); UPICON.lamp(); g.restore(); limb([-20, -32 + b, -30, -26 + b], '#5aa8dc', 5); round(-16, -74 + b, 32, 26, 9, '#bfe9ff', INK, 3); for (const d of [-1, 1]) dot(d * 7, -62 + b, 4.5, INK); for (const d of [-1, 1]) dot(d * 7 - 1.5, -63.5 + b, 1.5, '#fff'); path(`M-5 ${-54 + b}Q0 ${-51 + b} 5 ${-54 + b}`, null, 2.2); limb([0, -74 + b, 0, -82 + b], '#aab6d0', 3); dot(0, -86 + b, 5, Math.floor(T * 2) % 2 ? '#ff5060' : '#ffd23f', 2.6); g.restore();
}
