// Мастерские у поезда: оружейник собирает винтовку, кузнец куёт броню, механик чинит вагоны, стрелочник подаёт новый вагон.
// main.js создаёт Shop(g) и зовёт arrive, step, animate, tags, dress. Подошёл к мастеру и встал: детали летят ему в руки, вещь собирается на глазах.
(function () {
  'use strict';
  const M = window.Models, K = () => window.Kit.make(), PI = Math.PI;
  const art = n => (window.Arts && window.Arts.has(n) ? window.Arts.still(n) : null);
  const DARK = '#1e2633', IRON = '#3a4658', STEEL = '#5e6877', PALE = '#7f8b98', COPPER = '#7a4a30', WOOD = '#46332a', OAK = '#5a4232', DEEP = '#2e2020', AMBER = '#ffc46b', BRASS = '#8a6a3a', RED = '#6e2822', TEAL = '#24423f';
  const out = (s, g) => ({ solid: s.build(), glow: g.parts.length ? g.build() : null }), both = fn => { fn(1); fn(-1); };
  const build = fn => { const s = K(), g = K(); fn(s, g); return out(s, g); };

  // ---------- Винтовка: шесть частей вдоль +x, рукоять в нуле. Каждая ступень выглядит по-своему ----------
  const GLOW = ['#7fe6ff', '#7fffc8', '#ff8aff', '#ffd84a', '#ff7a5c', '#e8f6ff'];
  function rifle(lvl) {
    const n = Math.min(3, lvl), c = GLOW[(lvl - 1) % GLOW.length], metal = ['#f2b56a', '#c3d2e4', '#ffcf5a'][n - 1], wood = ['#93573a', '#36517a', '#6a3570'][n - 1], w = n > 2 ? .09 : 0;
    return [
      (s, g) => { s.box(.52, .2, .14, wood, { x: -.36, y: -.06, rz: .13 }).box(.1, .32, .16, metal, { x: -.63, y: -.1, rz: .13 }); if (n > 1) g.box(.34, .045, .16, c, { x: -.36, y: -.03, rz: .13 }); },
      (s, g) => { s.box(.5, .25, .2, metal, { x: .08, y: .02 }).box(.34, .1, .23, DARK, { x: .08, y: .02 }).box(.11, .24, .12, wood, { x: -.08, y: -.19, rz: -.32 }); g.box(.24, .055, .24, c, { x: .08, y: .03 }); },
      s => { for (const z of w ? [-w, w] : [0]) s.cyl(w ? .066 : .08, w ? .075 : .096, .98 + n * .1, 8, '#8fa3bb', { x: .78 + n * .05, y: .04, z, rz: PI / 2 }); s.box(.52, .12, .17 + w, wood, { x: .54, y: -.05 }); },
      (s, g) => { const r = .15 + n * .025; s.cyl(r, r, .2 + n * .03, 10, DARK, { x: .24, y: -.18, rx: PI / 2 }).cyl(r * .55, r * .55, .24 + n * .03, 8, metal, { x: .24, y: -.18, rx: PI / 2 }); if (n > 1) g.cyl(r * .8, r * .8, .215 + n * .03, 10, c, { x: .24, y: -.18, rx: PI / 2 }); },
      (s, g) => { s.cyl(.075, .075, .48 + n * .06, 8, DARK, { x: .12, y: .25, rz: PI / 2 }).cyl(.1, .1, .08, 8, metal, { x: .36 + n * .03, y: .25, rz: PI / 2 }).box(.06, .12, .06, metal, { x: 0, y: .16 }).box(.06, .12, .06, metal, { x: .24, y: .16 }); g.cyl(.082, .082, .04, 8, c, { x: .41 + n * .03, y: .25, rz: PI / 2 }); },
      (s, g) => { for (let i = 0; i <= n; i++) g.cyl(.12 + w * .8, .12 + w * .8, .06, 8, c, { x: .74 + i * .19, y: .04, rz: PI / 2 }); s.cyl(.15 + w * .7, .12 + w * .7, .2, 8, metal, { x: 1.32 + n * .1, y: .04, rz: PI / 2 }); g.cyl(.08 + w * .5, .08 + w * .5, .03, 8, c, { x: 1.43 + n * .1, y: .04, rz: PI / 2 }); if (n > 2) both(k => s.prism(.5, .2, .03, metal, { x: .75, y: .02, z: k * .16, rx: k * 1.2 })); },
    ].map(build);
  }
  const RIFLE_AT = [.42, 1.2, .335]; // где она в руках у машиниста

  // ---------- Броня паровоза и особая отделка вагонов с четвёртой ступени ----------
  const steelOf = n => ['#4a6578', '#607e91', '#9fb7c7'][Math.min(3, n) - 1];
  const locoArmor = n => build((s, g) => {
    const c = steelOf(n);
    both(k => {
      for (let i = 0; i < 4; i++) { const x = -1 - i * 1.16; s.box(1.08, .44, .12, i % 2 ? c : IRON, { x, y: 1.44, z: k * 1.42, rx: -k * .1 }); for (const a of [-.4, .4]) s.box(.1, .1, .08, COPPER, { x: x + a, y: 1.48, z: k * 1.5 }); }
      s.box(4.7, .08, .16, DARK, { x: -2.74, y: 1.7, z: k * 1.4 }); g.box(4.5, .045, .06, n > 3 ? '#ffd84a' : '#ffb050', { x: -2.74, y: 1.7, z: k * 1.49 });
      if (n > 1) { s.box(1.5, .72, .14, c, { x: .72, y: .62, z: k * .5, ry: k * .72 }).box(1.4, .12, .18, COPPER, { x: .76, y: .98, z: k * .5, ry: k * .72 }); }
      if (n > 2) for (let i = 0; i < 3; i++) s.cone(.13, .62, 5, PALE, { x: 1.35 - i * .38, y: .62, z: k * (.18 + i * .36), rz: -PI / 2, ry: k * .6 });
    });
    if (n > 1) g.box(.1, .1, .5, '#ff8a4a', { x: 1.2, y: 1.02 });
  });
  const wagonTrim = n => build((s, g) => both(k => { // золото и шипы четвёртой ступени и выше
    const c = GLOW[(n + 1) % GLOW.length]; s.box(6.7, .12, .2, '#6f5630', { y: 1.2, z: k * 1.66 }).box(6.7, .12, .2, '#6f5630', { y: 3.22, z: k * 1.6 }); g.box(6.4, .035, .05, c, { y: 2.62, z: k * 1.62 });
    for (let i = -2; i <= 2; i++) s.cone(.2, .7 + Math.min(4, n - 3) * .12, 5, '#4a4d54', { x: i * 1.28, y: 2.05, z: k * 1.95, rx: k * PI / 2 });
  }));
  const plateDef = n => build(s => { s.box(1.16, .66, .16, steelOf(n)).box(1.2, .1, .2, COPPER, { y: .3 }); for (const x of [-.44, .44]) for (const y of [-.2, .14]) s.box(.11, .11, .1, BRASS, { x, y, z: .1 }); });

  // ---------- Люди: туловище, две руки на плечах, ноги. Смотрят вдоль +x ----------
  function folk(o) {
    const w = o.wide || 1, body = build((s, g) => {
      s.cyl(.36, .33, .76, 8, o.coat, { y: 1.05, sz: 1.16 * w, sx: w }).cyl(.36, .37, .12, 8, DEEP, { y: .8, sz: 1.14 * w, sx: w }).box(.07, .13, .18, BRASS, { x: .35 * w, y: .8 });
      if (o.apron) s.box(.08, .72, .5 * w, o.apron, { x: .33 * w, y: .98, rz: .06 }).box(.07, .1, .56 * w, BRASS, { x: .36 * w, y: 1.28 });
      s.cyl(.3, .36, .14, 8, o.scarf || BRASS, { y: 1.44, sz: w }); s.rock(.34, o.skin || '#ffbb83', { x: .04, y: 1.72 }).box(.1, .1, .11, o.skin || '#ffbb83', { x: .37, y: 1.7 });
      s.rock(.355, o.hair, { x: -.09, y: 1.75, sy: 1.04 }); both(k => s.box(.05, .075, .05, DARK, { x: .34, y: 1.78, z: k * .12 }));
      if (o.dress) o.dress(s, g);
    });
    const arm = tool => build((s, g) => { s.rock(.15 * w, o.coat).cyl(.1 * w, .13 * w, .5, 6, o.sleeve || o.coat, { y: -.26 }).rock(.12 * w, o.glove || DEEP, { y: -.53 }); if (tool) tool(s, g); });
    return { body, arms: [arm(o.right), arm(o.left)], leg: build(s => s.cyl(.15, .125, .5, 6, o.legs || IRON, { y: -.25 }).box(.36, .2, .26, DEEP, { x: .05, y: -.58 })), wide: w };
  }
  const beard = (c, z = .3) => s => s.rock(.3, c, { x: .16, y: 1.55, sy: 1.1, sz: 1.1 }).cone(.2, .42, 6, c, { x: .24, y: 1.36, rx: PI });
  const PEOPLE = {
    // Оружейник: седые усы, лупа на лбу, зелёный фартук
    rifle: () => folk({ coat: '#4d6f58', apron: '#b98a4e', hair: '#dcd8d0', scarf: '#ffcf5a', glove: '#ffbb83', legs: '#3a3446', dress(s, g) {
      both(k => s.rock(.12, '#dcd8d0', { x: .35, y: 1.62, z: k * .12, sy: .6, sz: 1.6, rx: -k * .3 })); s.cyl(.37, .37, .08, 9, DEEP, { y: 1.9 }).cyl(.13, .13, .14, 8, BRASS, { x: .36, y: 1.96, rz: PI / 2 }); g.cyl(.09, .09, .05, 8, '#a8f4ff', { x: .44, y: 1.96, rz: PI / 2 }); s.box(.3, .3, .12, DEEP, { x: 0, y: .8, z: .44 });
    }, right: s => s.box(.36, .07, .07, STEEL, { x: .16, y: -.56 }).box(.1, .16, .1, RED, { x: .02, y: -.56 }) }),
    // Кузнец: широкий, рыжая борода, молот
    armor: () => folk({ wide: 1.32, coat: '#8a3b2a', sleeve: '#e0a070', skin: '#e39a68', apron: '#3a2a2c', hair: '#5a2c1e', scarf: '#ff8a4a', glove: '#3a2a2c', legs: '#2c2834', dress(s) {
      beard('#c8561e')(s); s.cyl(.38, .4, .1, 8, '#3a2a2c', { y: 1.92 });
    }, right: s => s.cyl(.05, .05, .9, 6, OAK, { x: .3, y: -.56, rz: PI / 2 }).box(.3, .34, .5, IRON, { x: .74, y: -.56 }).box(.1, .38, .54, STEEL, { x: .92, y: -.56 }) }),
    // Механик: комбинезон, очки, большой ключ
    fix: () => folk({ coat: '#258e85', apron: '#1c5f66', hair: '#944129', scarf: '#ffcd63', glove: '#ffbb83', legs: '#1c5f66', dress(s, g) {
      s.rock(.4, '#ffaf26', { x: -.02, y: 1.9, sy: .7 }).cyl(.4, .42, .06, 8, BRASS, { x: .05, y: 1.86 }).box(.1, .17, .46, DARK, { x: .36, y: 1.94 }); both(k => g.cyl(.085, .085, .06, 7, '#c8fff4', { x: .42, y: 1.94, z: k * .12, rz: PI / 2 }));
    }, right: s => { s.box(.78, .1, .1, PALE, { x: .3, y: -.56 }).box(.18, .16, .3, PALE, { x: .68, y: -.56 }); both(k => s.box(.2, .12, .1, PALE, { x: .82, y: -.56, z: k * .13 })); } }),
    // Стрелочник: длинная шинель, фуражка, фонарь
    wagon: () => folk({ coat: '#2f4a8a', hair: '#583236', scarf: '#ffcd63', legs: '#26305a', glove: '#f4e6cc', dress(s, g) {
      s.cyl(.36, .46, .5, 8, '#2f4a8a', { y: .62, sz: 1.2 }); for (let i = 0; i < 3; i++) both(k => g.box(.05, .07, .07, '#ffd84a', { x: .36, y: 1.28 - i * .17, z: k * .12 }));
      s.cyl(.42, .36, .16, 9, '#26305a', { y: 1.98 }).cyl(.37, .37, .08, 9, RED, { y: 1.89 }).cyl(.3, .3, .05, 9, DARK, { x: .24, y: 1.85, sx: .8 }); g.box(.05, .1, .12, '#ffd84a', { x: .4, y: 1.97 });
    }, right: (s, g) => { s.cyl(.03, .03, .2, 5, DARK, { y: -.66 }).cyl(.14, .16, .07, 7, DARK, { y: -.76 }).cyl(.16, .16, .07, 7, DARK, { y: -1.06 }); g.cyl(.12, .12, .25, 7, '#8fffc8', { y: -.91 }); } }),
  };

  // ---------- Рабочие места. Покупатель стоит в нуле, мастер за прилавком, вывеска наклонена к камере ----------
  const sign = (s, g, icon, c) => { both(k => s.box(.13, 2.75, .13, DEEP, { x: k * 1.42, y: 1.37, z: -2.75 })); s.box(3.1, .14, .16, WOOD, { y: 2.72, z: -2.75 }); s.box(1.5, .84, .1, DARK, { y: 2.7, z: -2.66, rx: -.5 }).box(1.62, .1, .13, BRASS, { y: 3.08, z: -2.88, rx: -.5 }).box(1.62, .1, .13, BRASS, { y: 2.32, z: -2.44, rx: -.5 }); icon((w, h, o = {}) => g.box(w, h, .06, o.c || c, { x: o.x || 0, y: 2.72 + (o.y || 0) * .88, z: -2.6 - (o.y || 0) * .48, rx: -.5, rz: o.rz || 0 })); };
  const lantern = (s, g, x, y, z, c = '#ffd07a') => { s.box(.24, .06, .24, DARK, { x, y: y + .2, z }).box(.24, .06, .24, DARK, { x, y: y - .2, z }); g.box(.17, .34, .17, c, { x, y, z }); };
  const PLACES = {
    rifle: () => build((s, g) => {
      sign(s, g, b => { b(.62, .12, { x: -.02 }); b(.34, .2, { x: -.42, y: -.06, rz: .25 }); b(.5, .07, { x: .4, y: .03 }); b(.1, .22, { x: -.08, y: -.14 }); }, '#7fe6ff');
      s.box(2.9, .16, 1.05, OAK, { y: 1.02, z: -1.25 }).box(2.94, .08, .1, BRASS, { y: 1.03, z: -.7 }); both(k => s.box(.16, .96, .9, DEEP, { x: k * 1.3, y: .48, z: -1.25 })); s.box(2.5, .1, .8, WOOD, { y: .36, z: -1.25 });
      for (let i = 0; i < 3; i++) s.box(.62, .34, .5, i % 2 ? '#7a6a3a' : '#5f7048', { x: -.85 + i * .8, y: .58, z: -1.2, ry: i * .1 }).box(.64, .07, .52, BRASS, { x: -.85 + i * .8, y: .6, z: -1.2, ry: i * .1 });
      s.box(.34, .2, .34, IRON, { x: 1.12, y: 1.2, z: -1 }).box(.1, .3, .4, STEEL, { x: 1.02, y: 1.34, z: -1 }).box(.1, .3, .4, STEEL, { x: 1.24, y: 1.34, z: -1 }); // тиски
      for (let i = 0; i < 5; i++) { s.cyl(.05, .05, .2, 6, BRASS, { x: -1.24 + i * .13, y: 1.2, z: -1.45 }); s.cone(.05, .1, 6, COPPER, { x: -1.24 + i * .13, y: 1.35, z: -1.45 }); }
      s.box(2.6, .1, .1, WOOD, { y: 1.75, z: -2.72 }); for (let i = 0; i < 3; i++) { const x = -.95 + i * .95; s.box(.62, .13, .08, WOOD, { x: x - .2, y: 1.95, z: -2.66, rz: .9 }).cyl(.05, .05, .8, 6, STEEL, { x: x + .16, y: 2.18, z: -2.66, rz: -.67 }); }
      lantern(s, g, -1.42, 2.1, -2.5); lantern(s, g, 1.42, 2.1, -2.5);
    }),
    armor: () => build((s, g) => {
      sign(s, g, b => { b(.42, .3, { y: .08 }); b(.3, .22, { y: -.14 }); b(.14, .14, { y: -.28, rz: PI / 4 }); b(.06, .5, { c: '#fff0c0' }); }, '#ffb35c');
      // Горн с трубой
      s.box(1.5, 1.3, 1.25, '#7a4a42', { x: -1.15, y: .65, z: -2.05 }).box(1.66, .18, 1.4, '#5a3a3a', { x: -1.15, y: 1.34, z: -2.05 }).cyl(.34, .5, 1.6, 7, '#5a3a3a', { x: -1.15, y: 2.2, z: -2.25 }).cyl(.42, .42, .16, 7, IRON, { x: -1.15, y: 3, z: -2.25 });
      for (let i = 0; i < 6; i++) s.box(.4, .2, .06, i % 2 ? '#94564a' : '#6a3e38', { x: -1.65 + (i % 3) * .5, y: .24 + Math.floor(i / 3) * .9, z: -1.41 });
      g.box(.78, .5, .1, '#ff9a3a', { x: -1.15, y: .72, z: -1.41 }).box(.5, .26, .12, '#ffe08a', { x: -1.15, y: .64, z: -1.39 }); s.box(.96, .12, .16, IRON, { x: -1.15, y: 1.02, z: -1.36 });
      // Наковальня на пне
      s.cyl(.4, .46, .56, 8, DEEP, { x: .3, y: .28, z: -.95 }).cyl(.42, .42, .08, 8, IRON, { x: .3, y: .5, z: -.95 }).box(.42, .22, .32, IRON, { x: .3, y: .67, z: -.95 }).box(.94, .2, .44, STEEL, { x: .3, y: .87, z: -.95 }).cone(.2, .5, 5, STEEL, { x: -.38, y: .87, z: -.95, rz: PI / 2 });
      // Готовые листы стопкой и бочка с водой
      for (let i = 0; i < 5; i++) s.box(1, .1, .74, i % 2 ? '#607e91' : '#86a0b4', { x: 1.55, y: .1 + i * .12, z: -1.5, ry: i * .12 - .2 }); s.cyl(.42, .36, .8, 9, OAK, { x: 1.5, y: .4, z: -2.4 }).cyl(.44, .44, .08, 9, IRON, { x: 1.5, y: .6, z: -2.4 }); g.cyl(.36, .36, .04, 9, '#6fb8d8', { x: 1.5, y: .8, z: -2.4 });
      lantern(s, g, 1.42, 2.1, -2.5, '#ff9a4a');
    }),
    fix: () => build((s, g) => {
      sign(s, g, b => { b(.7, .13, { rz: .7 }); b(.26, .26, { x: .3, y: .24, rz: .7 }); b(.26, .26, { x: -.3, y: -.24, rz: .7 }); }, '#9fffd0');
      // Тележка с инструментом
      s.box(2.5, .14, 1, TEAL, { y: .82, z: -1.3 }).box(2.5, .1, .1, BRASS, { y: .94, z: -.82 }).box(2.3, .1, .9, IRON, { y: .34, z: -1.3 }); both(k => { both(m => { s.box(.1, .7, .1, IRON, { x: k * 1.12, y: .55, z: -1.3 + m * .42 }); s.cyl(.17, .17, .1, 8, DARK, { x: k * .92, y: .17, z: -1.3 + m * .44, rx: PI / 2 }); }); });
      s.box(.8, .34, .5, RED, { x: -.7, y: 1.06, z: -1.35 }).box(.84, .1, .54, '#e85a44', { x: -.7, y: 1.24, z: -1.6, rx: -1.1 }).box(.5, .08, .08, PALE, { x: -.7, y: 1.3, z: -1.3, rz: .5 }).box(.4, .08, .08, BRASS, { x: -.6, y: 1.32, z: -1.4, rz: -.6 });
      s.cyl(.2, .24, .34, 8, BRASS, { x: .2, y: 1.06, z: -1.4 }).cone(.08, .4, 6, BRASS, { x: .46, y: 1.26, z: -1.4, rz: -1 }); s.box(.5, .16, .4, IRON, { x: .9, y: .98, z: -1.3 }).cyl(.06, .06, .42, 6, STEEL, { x: .9, y: 1.24, z: -1.3 }).box(.3, .08, .3, STEEL, { x: .9, y: 1.46, z: -1.3 }); // маслёнка и домкрат
      s.box(1, .3, .6, WOOD, { x: -.4, y: .54, z: -1.3 });
      s.cyl(.62, .62, .14, 12, IRON, { x: 1.75, y: .62, z: -1.9, rx: PI / 2, rz: 0 }).cyl(.42, .42, .16, 12, RED, { x: 1.75, y: .62, z: -1.89, rx: PI / 2 }).cyl(.16, .16, .22, 8, BRASS, { x: 1.75, y: .62, z: -1.88, rx: PI / 2 }); // запасное колесо
      lantern(s, g, -1.42, 2.1, -2.5, '#8fffd8');
    }),
    // Стрелка у путей: рычаг отдельно, здесь стойка, табличка и ящик
    wagon: () => build((s, g) => {
      s.box(1.1, .2, .8, IRON, { x: 0, y: .1, z: .62 }).cyl(.12, .16, 1.1, 7, DARK, { x: 0, y: .7, z: .62 }).cyl(.3, .3, .1, 9, COPPER, { x: 0, y: 1.2, z: .62 });
      s.box(.14, 3, .14, DEEP, { x: -1.35, y: 1.5, z: .75 }).box(1.5, .84, .1, DARK, { x: -1.35, y: 2.8, z: .86, rx: -.5 }).box(1.62, .1, .13, BRASS, { x: -1.35, y: 3.18, z: .64, rx: -.5 }).box(1.62, .1, .13, BRASS, { x: -1.35, y: 2.42, z: 1.08, rx: -.5 });
      const b = (w, h, x, y) => g.box(w, h, .06, '#ffd483', { x: -1.35 + x, y: 2.82 + y * .88, z: .93 - y * .48, rx: -.5 }); b(.9, .34, 0, .06); b(.16, .16, -.26, -.2); b(.16, .16, .26, -.2); b(1.05, .06, 0, .28);
      lantern(s, g, -.62, 2.5, .8, '#8fffc8'); s.box(.8, .06, .06, DEEP, { x: -1, y: 2.75, z: .8 });
    }),
  };
  const leverDef = () => build((s, g) => { s.cyl(.055, .07, 1.5, 6, PALE, { y: .75 }).rock(.15, RED, { y: 1.52 }); g.cyl(.24, .24, .06, 10, '#8fffc8', { y: 1.1, z: .1, rx: PI / 2 }); });

  M.workshop = M.workshop || { rifle, locoArmor, wagonTrim };

  window.Shop = g => {
    const { T, L, R, V, scene, train, hero, town, clamp, lerp, ease, play, voice, pop, big, puff, burst, boom, model, halo, tag, cars, CAR_X } = g;
    const { min, max, sin, cos, abs, hypot, atan2 } = Math, S = () => g.S();
    const WAGON = [5, 9, 15, 30], REFIT = 24; // цена вагона зависит от того, сколько их сейчас
    const LIST = [
      { id: 'wagon', x: -13, z: -5.6, name: L('Новый вагон', 'New wagon') },
      { id: 'armor', x: -8.6, z: -6, cost: [10, 20, 32], name: L('Броня', 'Armour') },
      { id: 'rifle', x: -3.2, z: -6, cost: [8, 17, 28], name: L('Винтовка', 'Rifle') },
      { id: 'fix', x: 2.2, z: -6, name: L('Ремонт', 'Repair') },
    ], at = Object.fromEntries(LIST.map(p => [p.id, p]));
    const WORDS = { // приветствие, пока мастер свободен, и слова после покупки
      rifle: [L('Соберу новую!', 'I can build better!'), L('Бери и пали!', 'Take it and fire!')], armor: [L('Обошью сталью!', 'Steel for your train!'), L('Теперь не прокусят!', 'Let them bite that!')],
      fix: [L('Подлатаем?', 'Patch it up?'), L('Как новенький!', 'Good as new!')], wagon: [L('Вагон ждёт!', 'A wagon awaits!'), L('Принимай вагон!', 'She is all yours!')],
    };
    // Дальше третьей ступени цена растёт в полтора раза: деталям всегда есть куда уйти
    const stepCost = (p, n) => (n < p.cost.length ? p.cost[n] : Math.round(p.cost[2] * Math.pow(1.5, n - 2)));
    const plainAt = () => S().cars.findIndex(c => c.kind === 'plain' && !c.loose);
    const priceOf = p => { const s = S(); if (p.id === 'fix') return cars.whole().k < 0.995 ? 1 : 0; if (p.id === 'wagon') return !sale ? 0 : s.wagons < CAR_X.length ? WAGON[s.wagons] : plainAt() >= 0 ? REFIT : 0; return stepCost(p, s.up[p.id]); };

    // ---------- Постановка ----------
    const ghostMat = new T.MeshBasicMaterial({ color: '#c98a3c', transparent: true, opacity: 0.26, depthWrite: false, fog: false });
    const poolMat = () => new T.MeshBasicMaterial({ map: g.haloTex, color: '#ffb45a', transparent: true, opacity: 0.3, blending: T.AdditiveBlending, depthWrite: false, fog: false });
    for (const p of LIST) {
      p.node = new T.Group(); p.node.position.set(p.x, 0, p.z); town.add(p.node); p.node.add(p.place = model(art('st_' + p.id) || PLACES[p.id]()));
      p.pool = new T.Mesh(new T.PlaneGeometry(5.4, 4.4).rotateX(-PI / 2), poolMat()); p.pool.position.set(0, 0.08, p.id === 'wagon' ? -0.1 : -0.1); p.pool.renderOrder = 1; p.node.add(p.pool);
      const role = { rifle: 'p_gunsmith', armor: 'p_smith', fix: 'p_fixer', wagon: 'p_switchman' }[p.id], real = window.Arts && window.Arts.has(role) ? window.Arts.person(role) : null, d = real ? { body: null, arms: [], wide: 1 } : PEOPLE[p.id](), who = p.who = { o: new T.Group(), walk: 0, k: 0 }; if (real) { who.o.add(real); who.real = real; } else who.o.add(model(d.body)); who.legs = (real ? [] : [1, -1]).map(k => { const l = model(d.leg); l.position.set(0, 0.68, k * 0.17 * d.wide); who.o.add(l); return l; });
      who.arms = d.arms.map((a, i) => { const m = model(a); m.position.set(0.02, 1.36, (i ? -0.44 : 0.44) * d.wide); who.o.add(m); return m; }); if (real) who.arms = [{ rotation: { z: 0 } }, { rotation: { z: 0 } }];
      who.home = p.id === 'wagon' ? [0.85, 1.55] : p.id === 'armor' ? [0.95, -1.75] : [0, -2.05]; who.o.position.set(who.home[0], 0, who.home[1]); who.o.rotation.y = -PI / 2; p.node.add(who.o);
      p.lamp = halo('#ffc77d', 4.2, 0.5); p.lamp.position.set(p.id === 'wagon' ? -0.62 : -1.42, p.id === 'wagon' ? 2.5 : 2.1, p.id === 'wagon' ? 0.9 : -2.4); p.node.add(p.lamp);
    }
    at.armor.who.o.scale.setScalar(1.12);
    // Прилавки твёрдые: сквозь них не ходят ни машинист, ни твари
    const BLOCKS = [{ p: at.armor, size: [3.4, 1.9], dz: -1.7 }, { p: at.rifle, size: [3, 1.8], dz: -1.7 }, { p: at.fix, size: [3, 1.8], dz: -1.7 }].map(b => ({ x: b.p.x, z: b.p.z + b.dz, obj: { def: { size: b.size } } }));
    const fire = halo('#ff8a3a', 5, 0.6); fire.position.set(-1.15, 0.8, -1.2); at.armor.node.add(fire);
    const lever = model(art('st_lever') || leverDef()); lever.position.set(0, 1.15, 0.62); at.wagon.node.add(lever);

    // Винтовка над верстаком: готовые части настоящие, остальные голубым чертежом
    const gunNode = new T.Group(); gunNode.position.set(0, 1.95, -1.25); gunNode.scale.setScalar(1.5); at.rifle.node.add(gunNode);
    const gunHalo = halo('#7fe6ff', 3.4, 0.25); gunHalo.position.set(0, 1.95, -1.3); at.rifle.node.add(gunHalo);
    let flagsDef = null; const defs = {}, partsOf = lvl => defs[lvl] || (defs[lvl] = rifle(lvl));
    let gun = null; // { lvl, parts: [{ real, ghost, grow }] }
    function layGun(lvl) {
      if (gun && gun.lvl === lvl) return; if (gun) for (const p of gun.parts) gunNode.remove(p.real, p.ghost);
      gun = { lvl, parts: partsOf(lvl).map(d => { const real = model(d), ghost = new T.Mesh(d.solid, ghostMat); real.visible = false; gunNode.add(real, ghost); real.position.x = ghost.position.x = -0.35; return { real, ghost, grow: 0 }; }) };
    }
    const wholeRifle = lvl => { const o = new T.Group(); for (const d of partsOf(lvl)) o.add(model(d)); return o; };
    // Что машинист держит в руках
    let held = null, heldLvl = 0;
    function dress() {
      const lvl = S().up.rifle; if (lvl === heldLvl) return; if (held) held.parent.remove(held); held = null; heldLvl = lvl; if (!lvl) return;
      const add = window.Arts && hero.obj.live && window.Arts.has('forge_rifle1') ? 'forge_rifle' + min(3, lvl) : ''; held = add ? model(window.Arts.still(add)) : wholeRifle(lvl); if (!add) { held.position.set(...RIFLE_AT); held.scale.setScalar(1 + 0.05 * min(lvl, 6)); } hero.obj.children[0].add(held);
    }

    // Лист на наковальне и чертёж будущей брони на вагонах
    const hot = { mat: new T.MeshBasicMaterial({ color: '#ff9a3a', fog: false }) }; hot.o = new T.Mesh(new T.BoxGeometry(0.74, 0.1, 0.42), hot.mat); hot.o.position.set(0.3, 1.02, -0.95); at.armor.node.add(hot.o); const hotHalo = halo('#ff8a3a', 2.2, 0.6); hotHalo.position.set(0.3, 1.1, -0.8); at.armor.node.add(hotHalo);
    let plan = [], planLvl = 0, plates = []; const plateDefs = {};
    function blueprint(on) {
      const lvl = on ? min(3, S().up.armor + 1) : 0; if (lvl === planLvl && (!lvl || plan.length === S().wagons)) return; for (const o of plan) o.parent && o.parent.remove(o); plan = []; planLvl = lvl; if (!lvl) return;
      const d = g.armorDef(lvl); for (let i = 0; i < S().wagons; i++) { const o = new T.Mesh(d.solid, ghostMat); o.scale.setScalar(1.015); g.places[i].add(o); plan.push(o); }
    }
    const clearPlates = () => { for (const o of plates) train.group.remove(o); plates = []; };

    // ---------- Вагон на продажу ----------
    let sale = null; // { kind, obj, gap }
    const flags = () => build((s, q) => { both(k => { for (let i = 0; i < 7; i++) q.box(0.16, 0.2, 0.06, ['#ffd070', '#8fffc8', '#ff8a7a'][i % 3], { x: -3 + i, y: 2.92 - abs(sin(i * 1.3)) * 0.14, z: k * 1.5 }); }); });
    function clearSale() { if (sale && sale.obj) town.remove(sale.obj); sale = null; }
    function layWagon() {
      clearSale(); const s = S(), n = s.wagons, full = n >= CAR_X.length; if (full && plainAt() < 0) return; s.offer = s.offer || cars.offer();
      at.wagon.x = full ? -13 : min(-13, g.STOP - g.tail() - 2.3); at.wagon.node.position.x = at.wagon.x;
      sale = { kind: s.offer, full, gap: full ? 0 : 40, obj: null, x: at.wagon.x - 4.9 }; if (full) return;
      const o = sale.obj = new T.Group(); o.add(model(cars.body(s.offer)), model(flagsDef || (flagsDef = flags()))); for (const w of g.wheels) { const q = new T.Mesh(g.wheelGeo(w.r), g.solidMat); q.position.set(w.x, w.y, w.z); q.r = w.r; q.castShadow = true; o.add(q); }
      o.position.set(sale.x - sale.gap, 0.3, 0); town.add(o);
    }
    // Поезд встал: мастера на местах, вагон выкатывают
    function arrive() { const s = S(); s.bought = null; s.met2 = {}; layWagon(); at.wagon.node.visible = !!sale; clearPlates(); layGun(s.up.rifle + 1); for (const p of LIST) { p.said = 0; p.who.go = null; p.who.o.position.set(p.who.home[0], 0, p.who.home[1]); } if (sale && !sale.full) play('train'); }
    function leave() { blueprint(false); clearPlates(); }
    function reset() { clearSale(); leave(); at.wagon.x = -13; at.wagon.node.position.x = -13; at.wagon.node.visible = false; for (const f of flying) scene.remove(f.o); flying = []; dress(); layGun(1); }

    // ---------- Летящие предметы: деталь мастеру, лист на вагон, готовая винтовка в руки ----------
    let flying = []; const scrapDef = M.loot('scrap');
    const throwTo = (o, from, to, life, arc, done, spin = 9) => { o.position.copy(from); scene.add(o); flying.push({ o, from, to, life, arc, done, spin, t: 0 }); };
    function moveFlying(dt) {
      for (const f of flying) {
        f.t += dt; const k = min(1, f.t / f.life), to = typeof f.to === 'function' ? f.to() : f.to; f.o.position.lerpVectors(f.from, to, k); f.o.position.y += sin(k * PI) * f.arc; f.o.rotation.y += dt * f.spin; if (f.size) f.o.scale.setScalar(lerp(f.size[0], f.size[1], k));
        if (k >= 1) { f.gone = true; scene.remove(f.o); if (f.done) f.done(to); }
      }
      flying = flying.filter(f => !f.gone);
    }
    const world = (p, x, y, z) => V(g.townX() + p.x + x, y, p.z + z), TARGET = { rifle: [0, 1.95, -1.2], armor: [0.3, 1.1, -0.9], fix: [-0.6, 1.2, -1.3], wagon: [0, 1.3, 0.7] };

    // ---------- Шаг в городе: кто рядом, тому и платим ----------
    let near = null, work = {}; // work: сколько секунд мастер ещё работает после последней детали
    function closest() { let b = null, d = 2.25; for (const p of LIST) { if (p.id === 'wagon' && !sale) continue; const k = hypot(g.townX() + p.x - hero.x, (p.z - hero.z) * 0.9); if (k < d) { d = k; b = p; } } return b; }
    function step(dt) {
      const s = S(); s.payT = (s.payT || 0) - dt; const p = near = closest(); if (s.bought && (!p || p.id !== s.bought)) s.bought = null; // за следующую ступень платим, только если отошёл и вернулся
      blueprint(!!p && p.id === 'armor' && s.bought !== 'armor');
      if (!p) return; const price = priceOf(p); if (!price) return;
      if (!p.said && hypot(hero.vx, hero.vz) < 4) { p.said = 1; p.talk = [WORDS[p.id][0], 1.6]; play('tap'); }
      if (s.bought === p.id || s.scrap < 1 || s.payT > 0 || hypot(hero.vx, hero.vz) > 3 || (p.id === 'wagon' && sale.gap > 3)) return;
      // Дорогое отсчитывают горстями, чтобы не стоять дольше трёх секунд
      const pay = p.id === 'fix' ? 1 : min(s.scrap, price - (s.paid[p.id] || 0), max(1, Math.round(price / 36))); s.payT = 0.07; s.scrap -= pay; work[p.id] = 0.5; play('coins');
      const bit = model(scrapDef); bit.scale.setScalar(0.62); throwTo(bit, V(hero.x, 1.6, hero.z), world(p, ...TARGET[p.id]), 0.26, 1.1, q => burst(q.x, q.y, q.z, 2, { spark: true, color: '#ffd070', a: 0.18, b: 0.03, g: 6, life: 0.3 }, 2.5), 14);
      if (p.id === 'fix') { cars.mend(cars.whole().max * 0.025); if (cars.whole().k > 0.995) { p.talk = [WORDS.fix[1], 1.8]; play('merge'); } return; }
      const was = (s.paid[p.id] || 0) / price; s.paid[p.id] = (s.paid[p.id] || 0) + pay; const now = s.paid[p.id] / price;
      if (p.id === 'armor') { const a = Math.floor(was * 8), b = Math.floor(now * 8); for (let i = a; i < b; i++) forgePlate(i); }
      if (now >= 1) { s.paid[p.id] = 0; s.bought = p.id; g.upgrade(p.id); }
    }
    // Лист срывается с наковальни и с лязгом прилипает к вагону
    const plateSpot = i => { const n = max(1, S().wagons), car = i % n, x = (S().wagons ? CAR_X[car] : -3) + (((i * 3) % 5) - 2) * 1.28; return V(train.x + x, 1.56, 1.52); }; // на ту сторону, которую видно с камеры: лист перелетает через крышу
    function forgePlate(i) {
      const lvl = min(3, S().up.armor + 1), d = plateDefs[lvl] || (plateDefs[lvl] = plateDef(lvl)), to = plateSpot(i); play('place'); boom(g.townX() + at.armor.x + 0.3, 1.4, at.armor.z - 0.7, 90, '#ffb35c');
      throwTo(model(d), world(at.armor, 0.3, 1.2, -0.95), to, 0.5, 4.2, q => { play('hook'); burst(q.x, q.y, q.z + 0.2, 9, { spark: true, color: '#ffd483', a: 0.26, b: 0.03, g: 9 }, 5); g.shake(0.12); if (g.mode() !== 'raid') return; const o = model(d); o.position.set(q.x - train.x, q.y, q.z); train.group.add(o); plates.push(o); }, 15);
    }
    // Покупка состоялась: main.js уже поднял уровень
    function done(id) {
      const s = S(), p = at[id], X = g.townX(); p.talk = [WORDS[id][1], 2.2]; work[id] = 1.4;
      if (id === 'rifle') {
        for (const q of gun.parts) { q.real.visible = false; q.grow = 0; } const lvl = s.up.rifle, o = wholeRifle(lvl); play('merge'); boom(X + p.x, 2.4, p.z - 1, 260, GLOW[(lvl - 1) % GLOW.length]); burst(X + p.x, 2, p.z - 1.2, 18, { spark: true, color: GLOW[(lvl - 1) % GLOW.length], a: 0.3, b: 0.04 }, 6);
        throwTo(o, world(p, 0, 1.95, -1.25), () => V(hero.x, 2.1, hero.z), 0.6, 1.5, () => { dress(); play('place'); big(L('Винтовка мощнее!', 'Rifle upgraded!'), '#7fe0c0'); boom(hero.x, 2.2, hero.z + 0.6, 240, GLOW[(lvl - 1) % GLOW.length]); burst(hero.x, 1.5, hero.z, 26, { spark: true, color: GLOW[(lvl - 1) % GLOW.length], a: 0.34, b: 0.04 }, 7); g.shake(0.2); s.pose = 1.3; }, 7); flying[flying.length - 1].size = [1.5, 1];
        layGun(lvl + 1);
      }
      if (id === 'armor') { blueprint(false); clearPlates(); wave = { t: 0, i: -1 }; big(L('Броня!', 'Armour!'), '#7fe0c0'); }
      if (id === 'wagon') { lever.pull = 1; play('switch'); clearSale(); s.offer = null; }
    }
    let wave = null; // лязг бежит от паровоза к хвосту
    function runWave(dt) {
      if (!wave) return; wave.t += dt; const i = Math.floor(wave.t / 0.16) - 1; if (i === wave.i) return; wave.i = i; if (i >= S().wagons) { wave = null; return; }
      const x = train.x + (i < 0 ? -3.4 : CAR_X[i]); play(i % 2 ? 'hook' : 'place'); g.shake(0.22); boom(x, 2.6, -2, 170, '#ffd483'); for (const z of [-1.7, 1.7]) burst(x + R(-2, 2), 1.7, z, 9, { spark: true, color: '#ffd483', a: 0.28, b: 0.03, g: 8 }, 5);
    }

    // ---------- Каждый кадр: мастера живут своей жизнью ----------
    const face = (w, to, dt) => { w.o.rotation.y += ((((to - w.o.rotation.y) % (2 * PI)) + 3 * PI) % (2 * PI) - PI) * ease(9, dt); };
    function animate(dt) {
      moveFlying(dt); runWave(dt); if (abs(g.townX() - train.x) > 60 || !dt) return; const s = S(), clock = g.clock(), live = g.mode() === 'raid', X = g.townX(), panic = live && s.horde;
      for (const p of LIST) {
        const w = p.who, price = live ? priceOf(p) : 0, rich = price && s.scrap >= (p.id === 'fix' ? 1 : price - (s.paid[p.id] || 0)), on = near === p && live, busy = (work[p.id] = max(0, (work[p.id] || 0) - dt)) > 0;
        // Свет у прилавка: тёплый, а когда деталей хватает, зелёный и живой
        p.pool.material.color.set(rich ? '#5fe0b0' : '#ffb45a'); p.pool.material.opacity = lerp(p.pool.material.opacity, !price ? 0.05 : on ? 0.34 : rich ? 0.24 + sin(clock * 4) * 0.09 : 0.11, ease(6, dt)); p.pool.scale.setScalar(lerp(p.pool.scale.x, on ? 1.18 : 1, ease(8, dt))); p.lamp.material.opacity = 0.34 + sin(clock * 11 + p.x) * 0.04 + (on ? 0.12 : 0);
        w.act = { rifle: gunsmith, armor: smith, fix: mechanic, wagon: signalman }[p.id]; w.act(p, w, dt, { on, busy, rich, live, panic, clock, X, s });
        if (panic) { w.o.position.y -= 0.12 + abs(sin(clock * 19 + p.x)) * 0.05; for (const a of w.arms) a.rotation.z = lerp(a.rotation.z, 2.5, ease(9, dt)); }
        if (w.real) { const r = w.real, q = w.o.position, v = w.was ? hypot(q.x - w.was[0], q.z - w.was[1]) / dt : 0; w.was = [q.x, q.z]; r.at = undefined; r.clip = panic ? 'wave' : v > 0.8 ? 'run' : p.id === 'armor' ? 'work' : busy || (p.id === 'fix' && w.go) ? 'work' : p.id === 'wagon' && sale && sale.gap > 1 ? 'wave' : null; if (r.clip === 'work' && p.id === 'armor') r.at = (w.k / PI / 2 % 1) * r.live.clips.work[1] / 20; q.y = max(q.y, 0); }
      }
    }
    const look = (p, w, dt, o) => { const dx = o.X + p.x + w.o.position.x - hero.x, dz = p.z + w.o.position.z - hero.z; face(w, o.live && hypot(dx, dz) < 7 ? atan2(dz, -dx) : -PI / 2, dt); };
    const arms = (w, a, b, dt, rate = 12) => { w.arms[0].rotation.z = lerp(w.arms[0].rotation.z, a, ease(rate, dt)); w.arms[1].rotation.z = lerp(w.arms[1].rotation.z, b, ease(rate, dt)); };
    function gunsmith(p, w, dt, o) {
      w.o.position.y = sin(o.clock * 2.1) * 0.015; look(p, w, dt, o); const near2 = o.on || o.busy;
      arms(w, o.busy ? 1.5 + sin(o.clock * 21) * 0.5 : near2 ? 1.25 : 0.95 + sin(o.clock * 3) * 0.16, o.busy ? 1.5 + sin(o.clock * 17) * 0.4 : near2 ? 1.6 : 0.85, dt);
      const k = clamp((o.s.paid.rifle || 0) / (priceOf(p) || 1), 0, 1), have = Math.floor(k * 6 + 1e-6);
      gun.parts.forEach((q, i) => { const ok = i < have; if (ok && !q.real.visible) { q.real.visible = true; q.grow = 0; if (o.live) { play('place'); burst(o.X + p.x, 2, p.z - 1.2, 7, { spark: true, color: '#ffe0a0', a: 0.22, b: 0.03, g: 7 }, 4); } } else if (!ok) q.real.visible = false; q.grow = min(1, q.grow + dt * 5); q.real.scale.setScalar(ok ? 1 + (1 - q.grow) * 0.7 : 1); q.ghost.visible = !ok; });
      gunNode.rotation.y += dt * (o.busy ? 3.4 : o.on ? 1.4 : 0.7); gunNode.position.y = 1.95 + sin(o.clock * 2.4) * 0.06 + (o.on ? 0.14 : 0); gunHalo.material.opacity = 0.05 + k * 0.35;
    }
    function smith(p, w, dt, o) {
      // Бьёт молотом: замах, удар, искры. За работой бьёт чаще
      const rate = o.busy ? 9.5 : 3.1; w.k += dt * rate; const c = (w.k / PI) % 2, a = c < 1.35 ? lerp(0.2, 2.4, sin(min(1, c / 1.35) * PI / 2)) : lerp(2.4, 0.2, (c - 1.35) / 0.65);
      const beat = Math.floor(w.k / PI / 2); if (beat !== w.beat) { w.beat = beat; if (o.live && (o.busy || abs(hero.x - o.X - p.x) < 9)) { play(o.busy ? 'hook' : 'lock'); burst(o.X + p.x + 0.3, 1.15, p.z - 0.9, o.busy ? 9 : 4, { spark: true, color: '#ffc45a', a: 0.2, b: 0.03, g: 9, life: 0.4 }, o.busy ? 5 : 3); w.jolt = 1; } }
      w.jolt = max(0, (w.jolt || 0) - dt * 6); w.arms[0].rotation.z = a; w.arms[1].rotation.z = lerp(w.arms[1].rotation.z, 0.9, ease(8, dt)); w.o.position.y = -w.jolt * 0.05; face(w, o.on && !o.busy ? atan2(p.z + w.home[1] - hero.z, -(o.X + p.x + w.home[0] - hero.x)) : -2.25, dt);
      const heat = o.busy ? 1 : 0.55 + sin(o.clock * 5) * 0.12; hot.mat.color.setRGB(1, 0.35 + heat * 0.4, 0.1 + heat * 0.25); hotHalo.material.opacity = heat * 0.6 + w.jolt * 0.4; fire.material.opacity = 0.5 + sin(o.clock * 17) * 0.1 + (o.busy ? 0.3 : 0); fire.scale.setScalar(4.6 + sin(o.clock * 13) * 0.4 + (o.busy ? 1.4 : 0));
      if (R() < dt * (o.busy ? 12 : 3.5)) puff(o.X + p.x - 1.15, 3.1, p.z - 2.25, { a: 0.24, b: 1.2, life: 1.5, vy: 1.6, vx: 0.5, color: '#4a4452' }); if (R() < dt * (o.busy ? 14 : 3)) puff(o.X + p.x - 1.15 + R(-0.3, 0.3), 0.9, p.z - 1.3, { spark: true, color: '#ff9a3a', a: 0.14, b: 0.02, life: 0.6, vy: R(1, 2.4), vz: R(0.2, 1.2) });
    }
    function mechanic(p, w, dt, o) {
      // Чинит: бежит по платформе к самому побитому вагону и варит. Нечего чинить: возвращается к тележке
      const s = o.s, hurt = [{ i: -1, k: s.hull / s.max }, ...s.cars.map((c, i) => ({ i, k: c.loose ? 1 : c.hp / c.max }))].sort((a, b) => a.k - b.k)[0];
      if (o.busy && o.live) w.go = w.go && w.stay > 0 ? w.go : [clamp(train.x + cars.mid(hurt.i) + R(-1.5, 1.5), o.X - 25, o.X + 8) - o.X - p.x, -2.55 - p.z]; else if (w.go && !(work.fix > 0)) { w.wait = (w.wait || 0) + dt; if (w.wait > 0.7) { w.go = null; w.wait = 0; } }
      const goal = w.go || w.home, q = w.o.position, dx = goal[0] - q.x, dz = goal[1] - q.z, d = hypot(dx, dz), away = !!w.go; w.stay = max(0, (w.stay || 0) - dt);
      if (d > 0.15) { const v = min(9.5, d * 9) * dt / d; // обходит тележку сбоку
        const side = q.z < -0.2 && goal[1] > 0 || q.z > 0 && goal[1] < -0.2, around = side && abs(q.x) < 2.1 && q.z < 0.4; if (around) q.x += (q.x >= 0 ? 1 : -1) * 8 * dt; else { q.x += dx * v; q.z += dz * v; } w.walk += dt * 15; face(w, atan2(-dz, dx), dt); arms(w, sin(w.walk) * 0.9, -sin(w.walk) * 0.9, dt, 30); }
      else if (away) { face(w, -PI / 2, dt); arms(w, 1.5 + sin(o.clock * 26) * 0.35, 1.2, dt, 20); w.stay = 0.6; if (R() < dt * 34) puff(o.X + p.x + q.x + R(-0.5, 0.5), R(1.3, 2.1), p.z + q.z + 0.9, { spark: true, color: R() < 0.6 ? '#a8fff0' : '#fff6c8', a: 0.24, b: 0.03, g: 8, vx: R(-3, 3), vy: R(0, 3), vz: R(-3, 0), life: 0.45 }); if (R() < dt * 6) { boom(o.X + p.x + q.x, 2, p.z + q.z + 0.5, 120, '#9ffff0'); play('lock'); } }
      else { look(p, w, dt, o); w.walk = 0; arms(w, 0.7 + sin(o.clock * 2.2) * 0.5, o.on ? 1.4 : 0.3, dt); }
      const run = d > 0.15 ? 1 : 0; w.legs.forEach((l, i) => { l.rotation.z = sin(w.walk + i * PI) * 0.8 * run; }); q.y = (p.z + q.z > -4.3 ? 0.3 : 0) + abs(sin(w.walk)) * 0.08 * run;
    }
    function signalman(p, w, dt, o) {
      const come = sale && sale.gap > 1; look(p, w, dt, o); w.o.position.y = p.z + w.home[1] > -4.3 && p.x > -17 ? 0.3 : 0; lever.pull = max(0, (lever.pull || 0) - dt * 0.8); lever.rotation.z = lerp(lever.rotation.z, lever.pull > 0 ? 0.75 : -0.55, ease(9, dt));
      arms(w, come ? 2.3 + sin(o.clock * 9) * 0.5 : lever.pull > 0 ? 1.6 : o.on ? 1.7 + sin(o.clock * 5) * 0.3 : 0.5 + sin(o.clock * 2) * 0.1, lever.pull > 0 ? 1.7 : 0.1, dt);
      if (sale && sale.obj) { const was = sale.gap; sale.gap = max(0, sale.gap - dt * max(0.6, sale.gap * 1.5)); const x = sale.x - sale.gap; sale.obj.position.x = x; for (const q of sale.obj.children) if (q.r) q.rotation.z -= (was - sale.gap) / q.r; if (was > 0.4 && sale.gap <= 0.4 && o.live) { play('brake'); burst(o.X + x + 3.6, 0.8, 0, 8, { color: '#c6d2e6', a: 0.4, b: 1.6, life: 1 }, 3); } }
    }

    // ---------- Подписи: издалека название и цена, рядом что это даст ----------
    const pct = (a, b) => Math.round((b / a - 1) * 100);
    function gain(id) {
      const s = S();
      if (id === 'rifle') return L(`урон +${pct(1 + 0.6 * s.up.rifle, 1.6 + 0.6 * s.up.rifle)}%`, `damage +${pct(1 + 0.6 * s.up.rifle, 1.6 + 0.6 * s.up.rifle)}%`);
      if (id === 'armor') return L(`весь поезд крепче на ${pct(1 + 0.25 * s.up.armor, 1.25 + 0.25 * s.up.armor)}%`, `whole train ${pct(1 + 0.25 * s.up.armor, 1.25 + 0.25 * s.up.armor)}% tougher`);
      if (id === 'fix') return L('чинит паровоз и вагоны', 'repairs engine and wagons');
      return sale ? cars.KINDS[sale.kind].what : '';
    }
    function tags(dt) {
      const s = S(), loud = LIST.filter(p => p.talk).sort((a, b) => hypot(hero.x - g.townX() - a.x, hero.z - a.z) - hypot(hero.x - g.townX() - b.x, hero.z - b.z))[0]; // говорит только ближний мастер
      for (const p of LIST) {
        const c = priceOf(p); if (p.talk && (p.talk[1] -= dt) <= 0) p.talk = null; const X = g.townX() + p.x, low = innerHeight < 520 && p.id !== 'wagon', y = low ? 0 : 4.5, z = low ? p.z + 1.2 : p.z - (p.id === 'wagon' ? -0.4 : 2.2); // на низком экране сверху портрет и шум, цена стоит перед верстаком
        if (p.talk && p !== loud) continue;
        if (p.talk) { tag(p.id, p.talk[0], g.townX() + p.x + (p.id === 'fix' ? p.who.o.position.x : p.who.home[0]), 2.9, p.z + p.who.o.position.z, '#fff3d6'); continue; }
        if (!c || (p.id === 'wagon' && !sale)) continue;
        const left = c - (s.paid[p.id] || 0), cost = p.id === 'fix' ? `${Math.round(cars.whole().k * 100)}%` : `${left} ⚙`, name = p.id === 'wagon' ? (sale.full ? L('Переделать в: ', 'Rebuild as: ') : '') + cars.KINDS[sale.kind].name : p.name;
        tag(p.id, (near === p ? `${name}\n${gain(p.id)}\n${cost}` : `${name}\n${cost}`), X, y, z, s.scrap >= left || p.id === 'fix' ? '#9fffdc' : '#c9d3e6');
      }
    }
    return {
      LIST, BLOCKS, priceOf, arrive, leave, reset, step, animate, tags, done, dress, locoArmor, wagonTrim, get near() { return near; }, get sale() { return sale; }, get flying() { return flying; }, get plates() { return plates; }, gun: () => gun,
      hint: () => (near && S().bought === near.id && priceOf(near) ? L('Готово! Отойди и вернись, если нужно ещё', 'Done! Step away and return for more') : ''),
    };
  };
})();
