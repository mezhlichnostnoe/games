// Тела боссов рейсов 2-5: ледяной великан, пепельный змей, болотник, Хозяин Мглы. Вожак первого рейса лежит в models.js.
// Lords.build(i, solidMat, glowMat) собирает куклу: o: группа, остальное шарниры, которыми шевелит bosses.js. Все смотрят вдоль +x, стоят на y = 0.
(function () {
  'use strict';
  const T = window.THREE, K = () => window.Kit.make(), PI = Math.PI, { sin, cos, abs, max, min } = Math;
  const both = fn => { fn(1); fn(-1); }, build = fn => { const s = K(), g = K(); fn(s, g); return { solid: s.parts.length ? s.build() : null, glow: g.parts.length ? g.build() : null }; };
  // Треугольник, видимый с двух сторон: перепонки, лохмотья плаща
  function tri(b, color, p, q, r, o) { const n = new T.BufferGeometry(); n.setAttribute('position', new T.BufferAttribute(new Float32Array([...p, ...q, ...r, ...p, ...r, ...q]), 3)); b.add(n, color, o); }

  // Готовая модель из мастерской art/, если её нет, старая заготовка из простых тел
  const art = (name, plain) => { const A = window.Arts; return A && A.has(name) ? A.still(name) : plain(); };

  function rigging(solidMat, glowMat) {
    const o = new T.Group(), skin = solidMat.clone(), fire = glowMat.clone(); skin.emissive = new T.Color('#000');
    // Шарнир: группа в точке (x, y, z) родителя, к ней прикреплено тело
    function joint(def, parent, x = 0, y = 0, z = 0) {
      const j = new T.Group(); j.position.set(x, y, z); (parent || o).add(j);
      if (def) for (const [geo, mat] of [[def.solid, skin], [def.glow, fire]]) if (geo) { const m = new T.Mesh(geo, mat); m.castShadow = mat === skin; m.receiveShadow = false; j.add(m); }
      return j;
    }
    return { o, skin, fire, joint };
  }

  // ---------- Ледяной великан: сгорбленный, с кулаками-глыбами, сердце во льду на груди ----------
  function giant(rig) {
    const { joint, o } = rig, fur = '#7f9cc4', deep = '#46618a', night = '#2f4468', ice = '#a4def6', pale = '#e2f7ff', cold = '#7ff0ff';
    rig.body = joint(null, o, 0, 3, 0);
    rig.torso = joint(art('b2_torso', () => build((s, g) => {
      s.rock(1.75, deep, { y: .1, sx: .84, sy: .86, sz: 1.06 }).ball(2.15, fur, { x: -.1, y: 1.85, sx: .88, sz: 1.14 }).rock(1.7, deep, { x: -1.05, y: 2.75, sy: .86, sz: 1.42 }).rock(1.2, fur, { x: .72, y: 2.45, sy: .62, sz: 1.5 });
      s.cyl(1.52, 1.72, .5, 9, night, { y: -.56, sx: .84 }); for (let i = 0; i < 11; i++) { const a = i / 11 * PI * 2; s.cone(.52, 1.5 + (i % 3) * .24, 4, i % 2 ? deep : fur, { x: cos(a) * 1.2, y: -1.1, z: sin(a) * 1.5, rx: PI }); }
      s.box(.16, .5, .9, '#d8a45a', { x: 1.42, y: -.5 });
      both(k => { s.rock(1.2, ice, { x: -.1, y: 2.95, z: k * 2.05, sy: .74 }); for (let i = 0; i < 4; i++) s.cone(.36 - i * .03, 1.9 - i * .24, 5, i % 2 ? ice : pale, { x: -.62 + i * .42, y: 3.9 - i * .1, z: k * (1.75 + i * .24), rx: k * (.32 + i * .12), rz: .16 }); });
      for (let i = -2; i <= 2; i++) { g.cone(.36, 2.5 - abs(i) * .5, 5, cold, { x: -2.1, y: 3.3 - abs(i) * .34, z: i * .74, rz: .95 }); s.cone(.44, 1.3, 5, ice, { x: -1.7, y: 2.1 - abs(i) * .2, z: i * .8, rz: 1.25 }); }
      // Сердце под ледяной решёткой
      g.rock(.74, cold, { x: 1.62, y: 1.6, sx: .56 }).rock(.42, '#f2ffff', { x: 1.9, y: 1.6, sx: .5 }); s.ring(.92, .17, pale, { x: 1.62, y: 1.6, ry: PI / 2 }); for (let i = 0; i < 6; i++) { const a = i * PI / 3 + .3; s.cone(.17, .72, 4, ice, { x: 1.74, y: 1.6 + sin(a) * 1.08, z: cos(a) * 1.08, rx: PI / 2 - a }); }
    })), rig.body);
    rig.head = joint(art('b2_head', () => build((s, g) => {
      s.rock(1, fur, { x: .16, y: .25 }).box(.62, .34, 1.5, night, { x: .82, y: .5, rz: -.12 }).rock(.62, deep, { x: .72, y: -.24, sz: 1.35, sy: .8 }).box(.5, .26, .98, night, { x: .98, y: -.46 }).rock(.24, pale, { x: 1.24, y: .1 });
      both(k => {
        g.rock(.23, '#eaffff', { x: 1.1, y: .24, z: k * .42, sz: 1.35, sy: .7 }); for (const z of [.18, .4]) s.cone(.09, .34, 4, pale, { x: 1.22, y: -.2, z: k * z });
        s.cyl(.24, .4, 1.15, 6, pale, { x: -.04, y: .8, z: k * 1.12, rx: k * 1.05 }).cyl(.16, .25, 1, 6, ice, { x: .1, y: 1.56, z: k * 1.66, rx: k * .28, rz: -.12 }).cone(.17, .86, 6, pale, { x: .26, y: 2.36, z: k * 1.74, rx: -k * .12, rz: -.24 });
      });
      for (let i = -3; i <= 3; i++) s.cone(.19, 1.5 - abs(i) * .26, 4, i % 2 ? pale : ice, { x: .92, y: -1.2 + abs(i) * .12, z: i * .21, rx: PI, rz: .1 }); for (let i = -1; i <= 1; i++) g.cone(.16, .9 - abs(i) * .3, 4, cold, { x: .5, y: 1.34 - abs(i) * .1, z: i * .4 });
    })), rig.torso, 1.05, 3.1, 0);
    const upper = art('b2_upper', () => build(s => s.rock(.86, fur, { y: -.1 }).cyl(.66, .52, 1.9, 7, fur, { y: -1 }).rock(.6, deep, { y: -2 }))), fore = art('b2_fore', () => build((s, g) => {
      s.cyl(.52, .72, 1.6, 7, deep, { y: -.85 }).cyl(.8, .8, .24, 7, ice, { y: -.7 }).cyl(.9, .9, .26, 7, pale, { y: -1.3 }).rock(1.22, ice, { y: -2.4, sy: .96 }).rock(.8, pale, { x: .5, y: -2.75 });
      for (let i = 0; i < 5; i++) s.cone(.26, .8, 4, i % 2 ? pale : ice, { x: cos(i * 1.256) * .95, y: -2.85, z: sin(i * 1.256) * .95, rx: PI - sin(i * 1.256) * .7, rz: cos(i * 1.256) * .7 }); both(k => g.box(.14, 1.1, .14, cold, { x: .72, y: -2.3, z: k * .74, rz: .5 }));
    }));
    rig.arms = [1, -1].map(k => { const a = joint(upper, rig.torso, .1, 2.6, k * 2.35); a.fore = joint(fore, a, 0, -2, 0); return a; });
    const leg = art('b2_leg', () => build(s => { s.cyl(.8, .62, 1.6, 7, deep, { y: -.7 }).cyl(.6, .82, 1.3, 7, fur, { y: -1.9 }).box(1.7, .56, 1.3, ice, { x: .36, y: -2.7 }); for (const z of [-.42, 0, .42]) s.cone(.2, .5, 4, pale, { x: 1.36, y: -2.76, z, rz: -PI / 2 }); }));
    rig.legs = [1, -1].map(k => joint(leg, o, 0, 3, k * 1.02));
    rig.wounds = joint(art('b2_wounds', () => build((s, g) => { both(k => { g.box(.1, 1.9, .16, '#ffffff', { x: 1.6, y: 2.2, z: k * .95, rx: k * .5 }).box(.1, 1.2, .14, cold, { x: 1.55, y: .7, z: k * 1.1, rx: -k * .7 }).box(.1, .8, .12, '#ffffff', { x: 1.3, y: 2.9, z: k * 1.5, rx: k * 1.1 }); }); })), rig.torso);
    // Глыба для броска, спрятана до замаха
    rig.boulder = joint(art('b2_boulder', () => build((s, g) => { s.rock(1.5, ice, {}).rock(1.1, pale, { x: .7, y: .5, z: .4 }).rock(.9, ice, { x: -.7, y: -.4, z: -.6 }); g.rock(.7, cold, { x: .6, y: .2, z: 1.05 }); })), o, 0, 9, 0); rig.boulder.visible = false;
    rig.cy = 4.7; rig.height = 8.4;
  }

  // ---------- Пепельный змей: голова с рогами, хребет из звеньев, два крыла из двух частей ----------
  const COILS = 9;
  function wyrm(rig) {
    const { joint, o } = rig, coal = '#54404a', soot = '#38293a', ash = '#8a6a68', bone = '#f0c896', hot = '#ff6a1e', gold = '#ffc84a', red = '#c8321e';
    rig.coils = Array.from({ length: COILS }, (_, i) => {
      const k = i / (COILS - 1), r = 1.12 * (i < 2 ? .82 + i * .16 : 1 - (k - .12) * .92), c = joint(art(i === COILS - 1 ? 'b3_tail' : 'b3_coil', () => build((s, g) => {
        s.rock(r, i % 2 ? coal : soot, { sx: 1.5, sy: .98 }).rock(r * .8, ash, { y: r * .4, sx: 1.4, sy: .7 }); g.rock(r * .66, i < 4 ? gold : hot, { y: -r * .52, sx: 1.5, sy: .6 });
        s.cone(r * .42, r * 1.7, 4, bone, { x: -r * .4, y: r * 1.18, rz: .7 }); both(q => { g.box(r * 1.1, r * .16, r * .1, hot, { y: r * .12, z: q * r * .92, rz: .5 }); s.cone(r * .26, r * .9, 4, soot, { x: -r * .3, y: r * .3, z: q * r * .95, rx: q * 1.2, rz: .5 }); });
        if (i === COILS - 1) { s.cone(.5, 2, 4, coal, { x: -1.1, rz: PI / 2 }); both(q => { tri(s, red, [-1.2, 0, 0], [-2.9, .1, q * 1.4], [-2.2, 0, 0]); tri(s, hot, [-1.4, 0, 0], [-2.2, .1, q * 1.5], [-1.9, 0, 0]); }); }
      })), o); if (window.Arts && window.Arts.has('b3_coil')) c.children.forEach(m => m.scale.setScalar(r / 0.86 * 1.08)); c.r = r; return c;
    });
    rig.head = joint(art('b3_head', () => build((s, g) => {
      s.rock(.98, coal, { x: .2, y: .1, sx: 1.25, sy: .9 }).box(1.5, .56, .92, soot, { x: 1.35, y: .16, rz: -.08 }).box(.5, .42, .74, ash, { x: 2.1, y: .2 }).rock(.5, ash, { x: .8, y: .62, sx: 1.6, sy: .6, sz: 1.3 });
      both(k => {
        g.rock(.24, '#fff2a0', { x: 1.02, y: .5, z: k * .52, sx: 1.4, sy: .62 }).rock(.1, gold, { x: 2.32, y: .3, z: k * .24 }); s.box(.8, .16, .2, bone, { x: 1.02, y: .74, z: k * .5, rz: -.22 });
        s.cyl(.2, .34, 1.2, 6, bone, { x: -.36, y: .82, z: k * .62, rz: 1.02, rx: k * .3 }).cone(.21, 1.5, 6, '#fff0c8', { x: -1.36, y: 1.5, z: k * .86, rz: .82, rx: k * .14 }).cone(.16, .8, 5, bone, { x: -.3, y: .2, z: k * .95, rz: 1.3, rx: k * .6 });
        for (let i = 0; i < 4; i++) s.cone(.08, .34, 4, '#fff0c8', { x: 1.1 + i * .32, y: -.2, z: k * .38, rx: PI });
        for (let i = 0; i < 3; i++) g.cone(.2 - i * .03, 1.1, 4, i % 2 ? gold : hot, { x: -.7 - i * .28, y: .5 - i * .24, z: k * (.5 + i * .14), rz: 1.3, rx: k * .3 });
      });
    })), o);
    rig.jaw = joint(art('b3_jaw', () => build((s, g) => { s.box(1.5, .24, .76, soot, { x: .7, y: -.06 }).box(.4, .3, .6, ash, { x: 1.36, y: -.1 }); g.box(1.2, .1, .5, gold, { x: .72, y: .1 }); both(k => { for (let i = 0; i < 3; i++) s.cone(.075, .3, 4, '#fff0c8', { x: .6 + i * .36, y: .2, z: k * .32 }); }); })), rig.head, .62, -.26, 0);
    // Крыло: k = сторона. Внутренняя часть до кисти, внешняя с тремя пальцами
    const inner = k => art(k > 0 ? 'b3_wingL' : 'b3_wingR', () => build((s, g) => { s.cyl(.17, .27, 3.1, 6, coal, { x: .1, y: .1, z: k * 1.55, rx: k * PI / 2 }).rock(.34, bone, { x: .1, y: .1, z: k * 3.1 }).cone(.13, .8, 4, bone, { x: .7, y: .1, z: k * 3.2, rz: -PI / 2 }); const A = [.1, .05, k * .3], B = [.1, .05, k * 3.1], C = [-2.6, -.1, k * 2.8], D = [-2.9, -.1, k * .2]; tri(s, '#8a2a20', A, B, C); tri(s, '#a8381e', A, C, D); g.box(.08, .06, 2.9, hot, { x: -1.3, y: .02, z: k * 1.5, ry: -k * .06 }); }));
    const outer = k => art(k > 0 ? 'b3_tipL' : 'b3_tipR', () => build((s, g) => {
      const tip = [-1.4, .1, k * 4.3], F = [[-3.7, -.1, k * 3], [-4.1, -.1, k * 1.4], [-2.7, -.1, -k * .3]]; s.cyl(.09, .18, 4.4, 5, coal, { x: -.65, y: .1, z: k * 2.1, rx: k * PI / 2, ry: 0, rz: 0 });
      tri(s, '#a8381e', [0, .05, 0], tip, F[0]); tri(s, '#c24a22', [0, .05, 0], F[0], F[1]); tri(s, '#8a2a20', [0, .05, 0], F[1], F[2]); F.slice(0, 2).forEach(p => g.box(Math.hypot(p[0], p[2]) * .96, .06, .09, hot, { x: p[0] / 2, y: .06, z: p[2] / 2, ry: -Math.atan2(p[2], p[0]) })); s.cone(.14, .9, 4, bone, { x: tip[0] - .2, y: .1, z: tip[2] + k * .3, rx: k * PI / 2 });
    }));
    rig.wings = [1, -1].map(k => { const w = joint(inner(k), rig.coils[2], .2, .5, k * .7); w.tip = joint(outer(k), w, .1, .05, k * 3.1); return w; });
    const paw = art('b3_paw', () => build(s => { s.cyl(.16, .24, 1.1, 5, coal, { y: -.5 }).rock(.28, ash, { y: -1.05 }); for (const [x, z] of [[.3, .18], [.3, -.18], [-.28, 0]]) s.cone(.1, .62, 4, '#fff0c8', { x, y: -1.4, z, rx: PI - z, rz: x > 0 ? .3 : -.3 }); }));
    rig.paws = [1, -1].map(k => joint(paw, rig.coils[3], .3, -.5, k * .55));
    rig.wounds = joint(art('b3_wounds', () => build((s, g) => both(k => { g.box(1.5, .2, .14, '#fff2a0', { x: 0, y: .5, z: k * .98, rz: .7 }).box(.9, .16, .14, gold, { x: .5, y: -.1, z: k * 1.02, rz: -.6 }); }))), rig.coils[2]);
    rig.cy = 0; rig.height = 3;
  }

  // ---------- Болотник: холм из тины с пастью, глазами на стеблях и рогами-корягами ----------
  function mire(rig) {
    const { joint, o } = rig, moss = '#6a8f4c', deep = '#3c5638', mud = '#5a4a38', dark = '#2c3428', lime = '#c8ff5a', bone = '#efe6b0', wood = '#7a6048', gum = '#a8324a';
    rig.body = joint(art('b4_body', () => build((s, g) => {
      s.ball(3.1, deep, { x: -1.4, y: 1.5, sx: 1.12, sy: .82, sz: 1.2 }).rock(2.4, moss, { x: -2.2, y: 2.7, sx: 1.2, sy: .8, sz: 1.3 }).rock(1.7, mud, { x: -4, y: 1.3, sz: 1.4 });
      for (let i = 0; i < 13; i++) { const a = i / 13 * PI * 2, x = -1.2 + cos(a) * 3.7, z = sin(a) * 3.9; s.rock(.95 + (i % 3) * .24, i % 2 ? mud : dark, { x, y: .3, z, sy: .7 }); }
      both(k => { for (let i = 0; i < 6; i++) s.cone(.42, 1.7 + (i % 3) * .5, 4, i % 2 ? moss : deep, { x: .8 - i * .85, y: 2.2 - i * .06, z: k * (2.9 + (i % 2) * .3), rx: PI - k * .1 }); for (const [x, z, h] of [[-2, 2, 1.2], [-3.2, 1.2, .9], [-1.2, 2.5, .8]]) { s.cyl(.09, .14, h, 5, bone, { x, y: 3.4 + h / 2, z: k * z }); g.cone(.46, .34, 7, '#7fffa8', { x, y: 3.5 + h, z: k * z }); } });
      for (let i = 0; i < 6; i++) s.cyl(.04, .07, 2.4 + (i % 3) * .5, 4, '#8aa850', { x: -3.6 + (i % 3) * .7, y: 3.9, z: (i - 2.5) * .8, rz: .2, rx: (i - 2.5) * .08 }).cyl(.13, .13, .6, 5, mud, { x: -3.9 + (i % 3) * .7, y: 5 + (i % 3) * .3, z: (i - 2.5) * .9 });
    })), o);
    rig.upper = joint(art('b4_upper', () => build((s, g) => { // верхняя челюсть
      s.rock(2.35, moss, { x: 1, y: .62, sx: 1.28, sy: .6, sz: 1.32 }).rock(1.5, deep, { x: 2.5, y: .4, sy: .55, sz: 1.5 }).box(3.4, .34, 4, gum, { x: 1.6, y: -.12 });
      for (let i = -4; i <= 4; i++) { const a = i / 4 * 1.35; s.cone(.27, 1.15 - (i % 2 ? .3 : 0), 5, bone, { x: 1.5 + cos(a) * 1.95, y: -.62, z: sin(a) * 2.15, rx: PI }); }
      // Коряги-рога и глаза на стеблях
      both(k => {
        s.cyl(.2, .4, 2.3, 6, wood, { x: -.3, y: 2, z: k * 1.5, rx: k * .55, rz: .25 }).cyl(.13, .22, 1.8, 5, wood, { x: -.9, y: 3.6, z: k * 2.1, rx: k * .1, rz: .5 }).cone(.13, 1.3, 5, wood, { x: .3, y: 3.3, z: k * 2.4, rx: k * .7, rz: -.4 }).cone(.11, 1.1, 5, wood, { x: -.5, y: 3, z: k * 1.4, rx: -k * .5, rz: .1 }).cone(.12, 1.2, 5, wood, { x: -1.5, y: 4.8, z: k * 2.2, rx: k * .2, rz: .7 });
        for (const [x, y, z, r] of [[2.4, 1.45, .7, .46], [1.6, 1.95, 1.5, .36], [3.1, 1, 1.5, .28]]) { s.cyl(.16, .24, .7, 5, deep, { x, y: y - .35, z: k * z }).ball(r * 1.15, bone, { x, y, z: k * z }); g.ball(r * .82, lime, { x: x + r * .52, y: y + .04, z: k * z }); s.ball(r * .36, dark, { x: x + r * 1.16, y: y + .04, z: k * z }); }
      }); g.ball(.34, '#ffe95a', { x: 3.1, y: 1.5 }); s.rock(.16, dark, { x: 3.42, y: 1.52 });
    })), o, .6, 2.6, 0);
    rig.lower = joint(art('b4_lower', () => build((s, g) => { s.rock(2.1, deep, { x: 1.2, y: -.62, sx: 1.4, sy: .5, sz: 1.36 }).box(3.3, .3, 3.7, gum, { x: 1.6, y: -.14 }); for (let i = -4; i <= 4; i++) { const a = i / 4 * 1.3; s.cone(.24, .98 - (i % 2 ? .24 : 0), 5, bone, { x: 1.7 + cos(a) * 1.8, y: .34, z: sin(a) * 1.96 }); } g.box(2.2, .14, 2, '#8aff5a', { x: .6, y: .06 }); s.rock(.8, '#d8506a', { x: 2, y: .2, sx: 1.7, sy: .34, sz: .9 }); both(k => s.cone(.4, 1.6, 4, moss, { x: 1.6, y: -1.4, z: k * 1.5, rx: PI })); })), o, .6, 1.7, 0);
    rig.wounds = joint(art('b4_wounds', () => build((s, g) => both(k => { g.box(2, .2, .2, lime, { x: -.4, y: 1.3, z: k * 2.4, rz: .4 }).rock(.42, '#ffe95a', { x: -.9, y: .9, z: k * 2.7 }); s.cyl(.3, .36, .2, 6, '#efe6b0', { x: -.3, y: 2.9, z: k * 1.95, rx: k * .55 }); }))), rig.upper);
    // Щупальца: звенья одной заготовкой, гибкость считает bosses.js
    rig.links = 11; rig.tent = 3; const link = art('b4_link', () => build((s, g) => { s.cyl(.46, .52, 1.04, 7, '#8fc25c', {}).cyl(.56, .56, .2, 7, '#4f7a3c', { y: .3 }); for (const a of [0, 1.6, 3.2, 4.8]) s.rock(.2, '#f0a8b4', { x: cos(a) * .47, y: -.14, z: sin(a) * .47, sy: .8 }); g.rock(.13, '#e8ff9a', { x: cos(.8) * .5, y: .1, z: sin(.8) * .5 }).rock(.13, '#e8ff9a', { x: cos(3.9) * .5, y: .1, z: sin(3.9) * .5 }); }));
    rig.chain = [[link.solid, rig.skin], [link.glow, rig.fire]].map(([geo, mat]) => { const m = new T.InstancedMesh(geo, mat, rig.links * rig.tent); m.frustumCulled = false; m.castShadow = mat === rig.skin; m.count = 0; return m; }); // звенья в координатах мира, их добавляет в сцену bosses.js
    rig.cy = 3; rig.height = 6.4;
  }

  // ---------- Хозяин Мглы: плащ без ног, маска под короной, две отдельные руки ----------
  function dark(rig) {
    const { joint, o } = rig, cloth = '#4a3568', deep = '#2c1f46', edge = '#6d4a96', bone = '#e8dcc8', gold = '#e0a84a', eye = '#ff4a7a', soul = '#c87aff';
    rig.body = joint(art('b5_body', () => build((s, g) => {
      s.cyl(1, 2.1, 3.4, 9, cloth, { y: 3.1, sx: .86 }).cyl(1.75, 2.4, 1.6, 9, deep, { y: 1.3, sx: .9 }).cyl(1.36, 1.1, 1.3, 9, deep, { y: 5.2, sx: .8, sz: 1.24 });
      for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2, r = 2.1; s.cone(.62, 2.6 + (i % 3) * .7, 4, i % 2 ? cloth : deep, { x: cos(a) * r * .9, y: .2 - (i % 3) * .2, z: sin(a) * r, rx: PI + sin(a) * .16, rz: -cos(a) * .16 }); }
      both(k => { s.rock(1.02, deep, { x: -.1, y: 5.9, z: k * 1.55, sy: .68, sz: 1.2 }).rock(.7, edge, { x: 0, y: 6.2, z: k * 1.7, sy: .5, sz: 1.3 }); for (let i = 0; i < 3; i++) s.cone(.25, 1.6 - i * .28, 5, i % 2 ? gold : edge, { x: -.3 + i * .32, y: 6.9 - i * .14, z: k * (1.8 + i * .32), rx: k * (.42 + i * .2) }); s.box(.2, 3.4, .16, gold, { x: 1.42, y: 3, z: k * .62, rz: .28 }); });
      // Рёбра с тлеющей душой, высокий ворот
      for (let i = 0; i < 4; i++) both(k => s.box(.18, .2, 1.05, bone, { x: 1.06 + i * .07, y: 5.2 - i * .46, z: k * .52, rx: k * .34 })); g.rock(.56, soul, { x: .86, y: 4.6, sy: 1.5 }).rock(.3, '#ffd8ff', { x: 1.1, y: 4.6, sy: 1.5 });
      for (let i = -3; i <= 3; i++) s.cone(.44, 2.3 - abs(i) * .2, 4, i % 2 ? edge : deep, { x: -.95 + abs(i) * .24, y: 6.9 - abs(i) * .2, z: i * .5, rz: .3 });
    })), o);
    rig.head = joint(art('b5_head', () => build((s, g) => {
      s.rock(.92, deep, { x: -.2, y: .3, sy: 1.15 }).rock(.8, bone, { x: .34, y: .24, sy: 1.35, sz: .92 }).cone(.5, 1.2, 5, bone, { x: .44, y: -.95, rx: PI, sz: .8 }).box(.3, .5, .16, '#c8b89c', { x: 1.02, y: .02 });
      both(k => { s.rock(.36, '#1c1230', { x: .84, y: .4, z: k * .36, sx: .7, sy: .8 }); g.rock(.25, eye, { x: 1.02, y: .4, z: k * .36, sy: .62, sz: 1.2 }).box(.08, .7, .08, eye, { x: 1, y: -.2, z: k * .42, rx: k * .1 }); s.box(.3, .18, .62, '#b8a684', { x: 1, y: .74, z: k * .38, rx: k * .34 }); });
      for (let i = -2; i <= 2; i++) s.box(.1, .34, .07, '#1c1230', { x: .98, y: -.58, z: i * .13 });
      s.cyl(.98, .86, .42, 9, gold, { x: 0, y: 1.16, sx: 1.05 }); for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2, h = 1.5 + max(0, cos(a)) * 1.1; s.cone(.22, h, 4, gold, { x: cos(a) * .98, y: 1.3 + h / 2, z: sin(a) * .92, rx: sin(a) * .22, rz: -cos(a) * .22 }); if (i % 2 === 0) g.rock(.15, soul, { x: cos(a) * 1.06, y: 1.18, z: sin(a) * 1 }); } g.rock(.24, eye, { x: 1.06, y: 1.22, sy: 1.5 });
    })), rig.body, .5, 7, 0);
    const palm = art('b5_palm', () => build((s, g) => { s.rock(1.16, cloth, { sy: .52, sz: 1.06 }).rock(.8, edge, { x: -.3, y: .3, sy: .5 }).cyl(.5, .82, 1.1, 7, deep, { x: -1.4, rz: PI / 2 }); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; s.cone(.3, 1.3, 4, i % 2 ? cloth : deep, { x: -2.3, y: sin(a) * .6, z: cos(a) * .6, rz: PI / 2 }); } g.rock(.4, soul, { x: 0, y: -.5, sy: .4 }); }));
    const f1 = art('b5_f1', () => build(s => s.cyl(.19, .27, 1.15, 6, bone, { x: .58, rz: -PI / 2 }).rock(.27, edge, { x: 0 }))), f2 = art('b5_f2', () => build((s, g) => { s.cyl(.12, .2, .95, 6, bone, { x: .45, rz: -PI / 2 }).rock(.22, bone, {}); s.cone(.15, .8, 5, '#fff0dc', { x: 1.2, rz: -PI / 2 }); g.rock(.07, eye, { x: 1.5 }); }));
    rig.hands = [1, -1].map(k => { const h = joint(palm, o, 0, 0, 0); h.fingers = [-.78, -.28, .26, .76].map(z => { const a = joint(f1, h, .86, 0, z); a.end = joint(f2, a, 1.15, 0, 0); return a; }); const t = joint(f1, h, -.1, -.1, -k * 1); t.rotation.y = k * 1.05; t.end = joint(f2, t, 1.15, 0, 0); h.thumb = t; return h; });
    rig.wounds = joint(art('b5_wounds', () => build((s, g) => { g.box(.1, 1.3, .1, '#ffd8ff', { x: 1.12, y: .3, z: .1, rx: .5 }).box(.1, .8, .09, eye, { x: 1.1, y: .7, z: -.3, rx: -.8 }).box(.1, .5, .08, '#ffd8ff', { x: 1.1, y: -.2, z: .34, rx: 1 }); })), rig.head);
    rig.cy = 4.8; rig.height = 9.6;
  }

  const MAKE = [null, giant, wyrm, mire, dark];
  window.Lords = {
    COILS,
    build(i, solidMat, glowMat) { if (!MAKE[i]) return null; const rig = rigging(solidMat, glowMat); MAKE[i](rig); rig.wounds.visible = false; return rig; },
  };
})();
