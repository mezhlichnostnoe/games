// Временные модели Claude. Если в models.js появляется функция с тем же именем, берётся она. Договор: TASK_ASTRA_3.md.
(function () {
  'use strict';
  const M = window.Models, K = () => window.Kit.make(), PI = Math.PI;
  const IRON = '#3a4658', DARK = '#1e2633', STEEL = '#7d8da3', COPPER = '#d8814a', WOOD = '#6f4a3b', AMBER = '#ffc46b';
  const out = (s, g) => ({ solid: s.build(), glow: g.parts.length ? g.build() : null });

  // Перекраска готовой модели: fn(цвет, нормаль вверх 0..1)
  function recolor(def, fn) {
    const geo = def.solid.clone(), c = geo.attributes.color, n = geo.attributes.normal, col = new window.THREE.Color();
    for (let i = 0; i < c.count; i++) { col.fromBufferAttribute(c, i); fn(col, Math.max(0, n.getY(i))); c.setXYZ(i, col.r, col.g, col.b); }
    return { solid: geo, glow: def.glow };
  }
  const white = new window.THREE.Color('#e8f1ff'), soot = new window.THREE.Color('#2a2226'), moss = new window.THREE.Color('#5c8a4a'), haze = new window.THREE.Color('#5a4386');

  const own = {
    // Вожак: высота около 7, смотрит вдоль +x, поля как у foe()
    boss() {
      const d = M.foe('brute'), k = 1.95, big = g => g.clone().scale(k, k, k);
      return { solid: big(d.solid), glow: big(d.glow), limb: big(d.limb), limbs: d.limbs.map(l => ({ ...l, x: l.x * k, y: l.y * k, z: l.z * k })) };
    },
    road(kind) {
      const s = K(), g = K();
      if (kind === 'post') { s.cyl(0.09, 0.14, 3.5, 6, WOOD, { y: 1.75 }); s.box(0.1, 0.1, 1.3, WOOD, { y: 3.4, z: -0.55 }); s.box(0.08, 0.8, 0.08, WOOD, { y: 3.05, z: -0.3, rx: 0.75 }); s.cyl(0.4, 0.5, 0.25, 7, '#43516b', { y: 0.12 }); }
      if (kind === 'bag') { s.rock(0.42, '#a8683a', { sy: 1.2 }); s.cyl(0.14, 0.2, 0.25, 6, WOOD, { y: 0.5 }); g.box(0.88, 0.14, 0.88, AMBER, { y: 0.05 }); }
      if (kind === 'barricade') {
        for (let i = 0; i < 5; i++) s.cyl(0.2, 0.24, 4, 6, i % 2 ? WOOD : '#4a2f2c', { x: (i % 2) * 0.5 - 0.25, y: 0.35 + i * 0.32, rx: PI / 2 + (i % 2 ? 0.14 : -0.14) });
        for (const k of [-1, 1]) { s.cone(0.16, 1.3, 5, STEEL, { x: -0.7, y: 1, z: k * 1.1, rz: 1.1 }); s.box(0.2, 2.3, 0.2, DARK, { x: 0.1, y: 1.15, z: k * 1.75 }); g.box(0.3, 0.3, 0.3, '#ff4e3a', { x: 0.1, y: 2.4, z: k * 1.75 }); }
      }
      if (kind === 'tunnel') {
        const stone = '#59667f', hill = '#3d4a61';
        for (const k of [-1, 1]) { for (let i = 0; i < 4; i++) s.box(1.5, 1.5, 1.5, stone, { x: 0.5, y: 0.75 + i * 1.5, z: k * 3 }); s.box(1.7, 0.4, 1.9, IRON, { x: 0.5, y: 0.2, z: k * 3 }); s.box(0.5, 0.12, 0.12, DARK, { x: -0.4, y: 4.4, z: k * 3 }); g.box(0.36, 0.5, 0.36, AMBER, { x: -0.65, y: 4.1, z: k * 3 }); }
        for (let i = -2; i <= 2; i++) s.box(1.6, 1.5, 1.6, i ? stone : COPPER, { x: 0.45, y: 6.7 - Math.abs(i) * 0.28, z: i * 1.5, rx: i * 0.12 });
        s.box(0.1, 6, 4.8, '#04060b', { x: 0.6, y: 3, vary: 0 });
        s.box(45, 7.2, 9, hill, { x: 23.6, y: 3.6 });
        for (let i = 0; i < 9; i++) for (const k of [-1, 1]) s.rock(4.2 + (i * 7 % 3), i % 2 ? hill : '#465570', { x: 6.5 + i * 4.8, y: 1.6 + (i % 3), z: k * 4.2, ry: i, sx: 1.2 });
        for (let i = 0; i < 6; i++) s.cone(7 + i % 3, 9 + (i * 5) % 6, 6, i % 2 ? '#465570' : hill, { x: 9 + i * 7, y: 10, z: (i % 2 ? 1 : -1) * 0.8, ry: i });
      }
      return out(s, g);
    },
    // Броня надевается на вагон: те же координаты, что у wagon()
    upgrade(kind, lvl) {
      const s = K(), g = K();
      for (const k of [-1, 1]) {
        for (let i = -1; i <= 1; i++) s.box(2.05, 0.75 + lvl * 0.12, 0.14, lvl > 2 ? '#8fa0b8' : IRON, { x: i * 2.2, y: 1.5, z: k * 1.45, rx: k * 0.06 });
        if (lvl > 1) for (let i = -2; i <= 2; i++) s.box(0.3, 1.9, 0.16, STEEL, { x: i * 1.55, y: 2.1, z: k * 1.47 });
        if (lvl > 2) for (let i = -3; i <= 3; i++) s.cone(0.16, 0.75, 5, COPPER, { x: i * 1, y: 1.6, z: k * 1.85, rx: k * PI / 2 });
        g.box(5.8, 0.06, 0.05, '#ffb35c', { y: 1.98 + lvl * 0.05, z: k * 1.54 });
      }
      return out(s, g);
    },
    // Деревья, коряги и камни местности. snow: перевал, burn: гарь
    nature(loc) {
      const pine = M.prop('pine'), dead = M.prop('dead'), rock = M.prop('rock');
      if (loc === 'snow') { const f = (c, up) => c.lerp(white, 0.12 + up * 0.75); return { tree: recolor(pine, f), snag: recolor(dead, f), rock: recolor(rock, f) }; }
      const f = c => c.lerp(soot, 0.62), g = K();
      g.box(0.14, 0.5, 0.14, '#ff7a35', { x: 0.1, y: 0.7, z: 0.16 }).box(0.1, 0.34, 0.1, '#ff9a4a', { x: -0.16, y: 1.5, z: 0.1 });
      const burnt = recolor(dead, f); burnt.glow = g.build();
      return { tree: burnt, snag: recolor(pine, f), rock: recolor(rock, f) };
    },
    // Твари рейсов 2-5. Поля как у foe(). У крыльев axis: 'x', они машут вокруг оси x.
    beast(kind) {
      const s = K(), g = K(), l = K(), limbs = [], fur = '#201b36', shell = '#483862', horn = '#9986b4', mask = '#100e21';
      if (kind === 'spitter') {
        // Сутулый, с ледяным мешком на горле и кристаллами на спине
        s.rock(0.62, shell, { y: 1.05, sx: 1.2 }); s.rock(0.42, mask, { x: 0.6, y: 1.5 }); s.cone(0.22, 0.7, 5, horn, { x: 1, y: 1.45, rz: -PI / 2 });
        g.ball(0.34, '#8fe6ff', { x: 0.55, y: 1.02 }); for (const k of [-1, 1]) g.rock(0.09, '#c8f6ff', { x: 0.88, y: 1.66, z: k * 0.17 });
        for (let i = 0; i < 4; i++) s.cone(0.2, 1 - i * 0.12, 4, '#a9dcf2', { x: -0.1 - i * 0.22, y: 1.75 - i * 0.12, z: (i % 2 ? 1 : -1) * 0.18, rz: 0.5 });
        for (const k of [-1, 1]) limbs.push({ x: 0.1, y: 0.75, z: k * 0.32, ph: k > 0 ? 0 : PI, amp: 0.6 });
        l.cyl(0.16, 0.1, 0.7, 5, fur, { y: -0.32 }); l.cone(0.12, 0.3, 4, horn, { x: 0.12, y: -0.66, rz: -1.6 });
      } else if (kind === 'bomber') {
        // Раздутый, с раскалёнными трещинами
        s.ball(0.72, '#3a2230', { y: 0.95 }); for (let i = 0; i < 6; i++) g.box(0.12, 0.62, 0.1, '#ff7a2e', { x: Math.cos(i * 1.05) * 0.66, y: 0.98, z: Math.sin(i * 1.05) * 0.66, ry: -i * 1.05, rz: 0.4 });
        g.cone(0.2, 0.6, 5, '#ffcf5a', { y: 1.85 }); s.cyl(0.2, 0.3, 0.25, 6, mask, { y: 1.62 }); for (const k of [-1, 1]) g.rock(0.11, '#ffe08a', { x: 0.68, y: 1.12, z: k * 0.2 });
        for (const k of [-1, 1]) limbs.push({ x: 0, y: 0.5, z: k * 0.3, ph: k > 0 ? 0 : PI, amp: 0.9 });
        l.cyl(0.14, 0.12, 0.5, 5, mask, { y: -0.22 });
      } else if (kind === 'flyer') {
        s.rock(0.45, fur, { sx: 1.6 }); s.rock(0.28, mask, { x: 0.7, y: 0.12 }); s.cone(0.12, 0.45, 4, horn, { x: 1.05, y: 0.06, rz: -1.7 }); s.cone(0.16, 1, 4, shell, { x: -1, rz: 1.5 });
        for (const k of [-1, 1]) { g.rock(0.09, '#b8ff6a', { x: 0.88, y: 0.24, z: k * 0.13 }); limbs.push({ x: 0, y: 0.1, z: k * 0.25, ph: k > 0 ? 0 : PI, amp: 0.75, rest: k > 0 ? -PI / 2 : PI / 2, axis: 'x' }); }
        l.box(0.75, 1.5, 0.06, shell, { y: -0.72 }); l.cone(0.35, 0.7, 3, '#6a4f8a', { x: -0.1, y: -1.6, rz: PI });
      } else {
        // Шаман: высокий, в рогатой маске, с парящими камнями
        s.cone(0.75, 1.9, 7, '#3b2458', { y: 0.95 }); s.rock(0.5, shell, { y: 1.95 }); s.box(0.16, 0.85, 0.62, '#e3d2ae', { x: 0.42, y: 2.25 });
        for (const k of [-1, 1]) { s.cone(0.13, 1.2, 5, horn, { y: 2.95, z: k * 0.42, rx: k * 0.5 }); g.box(0.06, 0.12, 0.18, '#d06aff', { x: 0.52, y: 2.36, z: k * 0.16 }); }
        for (let i = 0; i < 5; i++) g.rock(0.15, '#d06aff', { x: Math.cos(i * 1.26) * 1.05, y: 1.7 + (i % 2) * 0.4, z: Math.sin(i * 1.26) * 1.05 });
        for (const k of [-1, 1]) limbs.push({ x: 0.15, y: 1.85, z: k * 0.5, ph: k > 0 ? 0 : 1, amp: 0.3, rest: 1.5 });
        l.cyl(0.13, 0.09, 0.9, 5, fur, { y: -0.42 }); l.rock(0.15, horn, { y: -0.9 });
      }
      return { solid: s.build(), glow: g.build(), limb: l.build(), limbs };
    },
    // Природа рейсов 4 и 5. swamp: топи, dead: мёртвый край
    wilds(loc) {
      const pine = M.prop('pine'), dead = M.prop('dead'), rock = M.prop('rock'), tint = (hex, k) => { const t = new window.THREE.Color(hex); return c => c.lerp(t, k); };
      if (loc === 'swamp') {
        const g = K(), tree = recolor(dead, tint('#2f4a38', 0.6));
        for (let i = 0; i < 4; i++) g.cone(0.17, 0.12, 6, '#8dffb0', { x: Math.cos(i * 1.7) * 0.3, y: 0.5 + i * 0.42, z: Math.sin(i * 1.7) * 0.3 });
        tree.glow = g.build();
        return { tree, snag: recolor(pine, tint('#1f4a40', 0.55)), rock: recolor(rock, (c, up) => c.lerp(new window.THREE.Color('#4f7a48'), up * 0.8)) };
      }
      const s = K(), g = K();
      s.cone(0.8, 5.2, 5, '#3a2a58', { y: 2.6, rz: 0.08 }).cone(0.5, 3.2, 5, '#4a3570', { x: 0.7, y: 1.6, rz: -0.35 }).cone(0.42, 2.4, 5, '#2c2146', { x: -0.5, y: 1.2, z: 0.4, rz: 0.4 });
      g.cone(0.17, 1.4, 4, '#c06aff', { x: -0.1, y: 4.7, rz: 0.08 }).cone(0.12, 0.9, 4, '#c06aff', { x: 1.2, y: 2.9, rz: -0.35 });
      return { tree: { solid: s.build(), glow: g.build() }, snag: recolor(dead, tint('#1d1430', 0.75)), rock: recolor(rock, tint('#3b2c56', 0.7)) };
    },
  };
  // Дом под погоду местности: сверху снег или мох, на гари всё в копоти
  own.weather = (def, loc) => recolor(def, { snow: (c, up) => c.lerp(white, 0.08 + up * 0.8), burn: (c, up) => c.lerp(soot, 0.36 + up * 0.3), swamp: (c, up) => c.lerp(moss, 0.14 + up * 0.62), dead: (c, up) => c.lerp(haze, 0.3 + up * 0.22) }[loc]);
  // Покупки из депо на поезде и машинисте. tier 1-3. Координаты: hull, tender, quiet как у loco(), stash как у wagon(0), rifle и hands как у hero().
  own.gear = (id, tier) => {
    const s = K(), g = K(), both = fn => { fn(1); fn(-1); };
    if (id === 'hull') both(k => {
      s.box(2.1, 0.8, 0.12, tier > 2 ? '#8fa0b8' : STEEL, { x: -5.8, y: 1.72, z: k * 1.38 }); for (const x of [-6.6, -5.8, -5]) for (const y of [1.46, 1.98]) s.box(0.12, 0.12, 0.08, COPPER, { x, y, z: k * 1.47 });
      if (tier > 1) for (const x of [-4.1, -3, -1.9]) s.box(0.98, 0.95, 0.12, tier > 2 ? '#8fa0b8' : STEEL, { x, y: 2.72, z: k * 0.98, rx: -k * 0.55 });
      if (tier > 2) { s.box(1.5, 0.85, 0.16, IRON, { x: 0.45, y: 0.85, z: k * 0.62, ry: k * 0.75 }); for (let i = 0; i < 3; i++) s.cone(0.13, 0.7, 5, COPPER, { x: 0.35 + i * 0.32, y: 0.85, z: k * (1.05 - i * 0.36), rz: -PI / 2, ry: k * 0.5 }); }
    });
    if (id === 'tender') both(k => { for (let i = 0; i < tier; i++) { const x = -4.05 + i * 1.08; s.box(0.95, 0.4, 0.42, WOOD, { x, y: 1.76, z: k * 1.28 }).box(1, 0.08, 0.47, COPPER, { x, y: 1.94, z: k * 1.28 }); for (let j = 0; j < 4; j++) s.rock(0.2, '#171c28', { x: x - 0.3 + j * 0.2, y: 2.04 + (j % 2) * 0.08, z: k * 1.28 }); } });
    if (id === 'quiet') {
      both(k => { for (const x of [-5.6, -3.95, -2.35].slice(0, tier + 1)) s.box(1.4, 0.36, 0.1, '#33485a', { x, y: 1.28, z: k * 1.36 }).box(1.4, 0.07, 0.14, '#7fe0c0', { x, y: 1.12, z: k * 1.37 }); });
      if (tier > 1) s.cyl(0.62, 0.62, 0.62, 10, '#33485a', { x: -0.95, y: 3.72 }).cyl(0.66, 0.66, 0.08, 10, '#7fe0c0', { x: -0.95, y: 3.52 });
      if (tier > 2) { s.cyl(0.66, 0.66, 0.08, 10, '#7fe0c0', { x: -0.95, y: 3.92 }); g.cyl(0.64, 0.64, 0.06, 10, '#7fffd8', { x: -0.95, y: 3.72 }); }
    }
    if (id === 'stash') { // между кругами модулей и по краям крыши
      s.box(0.95, 0.5, 1.7, '#b98a4e', { y: 3.68 }); for (const z of [-0.5, 0.5]) s.box(1, 0.55, 0.12, '#6f4a3b', { y: 3.68, z });
      if (tier > 1) for (const x of [-3.05, 3.05]) s.box(0.6, 0.42, 1.5, WOOD, { x, y: 3.63 }).box(0.66, 0.1, 1.56, COPPER, { x, y: 3.7 });
      if (tier > 2) { s.box(0.7, 0.4, 0.8, '#c8653a', { y: 4.1, z: 0.3, ry: 0.2 }).cyl(0.34, 0.34, 0.12, 8, STEEL, { y: 4.05, z: -0.45, rx: 0.5 }); g.box(0.3, 0.12, 0.3, '#ffd070', { y: 4.34, z: 0.3 }); }
    }
    if (id === 'rifle') {
      s.cyl(0.07, 0.07, 0.42, 8, DARK, { x: 0.62, y: 1.4, z: 0.335, rz: PI / 2 }); g.cyl(0.075, 0.075, 0.05, 8, '#7fe6ff', { x: 0.84, y: 1.4, z: 0.335, rz: PI / 2 });
      if (tier > 1) s.cyl(0.085, 0.085, 0.62, 8, STEEL, { x: 1.55, y: 1.21, z: 0.335, rz: PI / 2 }).cyl(0.13, 0.13, 0.16, 8, COPPER, { x: 1.86, y: 1.21, z: 0.335, rz: PI / 2 });
      if (tier > 2) for (const x of [1.05, 1.3, 1.55]) g.cyl(0.13, 0.13, 0.07, 8, '#7fffe0', { x, y: 1.21, z: 0.335, rz: PI / 2 });
    }
    if (id === 'hands') {
      both(k => { s.rock(0.17, '#ffb02e', { x: 0.49, y: 1.11, z: k * 0.31 }); });
      if (tier > 1) s.box(0.34, 0.36, 0.2, '#8a5f45', { x: -0.05, y: 0.82, z: 0.5 }).box(0.36, 0.08, 0.22, COPPER, { x: -0.05, y: 0.94, z: 0.5 });
      if (tier > 2) { s.box(0.12, 0.5, 0.12, STEEL, { x: -0.2, y: 0.9, z: 0.62, rz: 0.3 }); g.box(0.16, 0.12, 0.05, '#ffd070', { x: -0.05, y: 0.8, z: 0.62 }); }
    }
    return out(s, g);
  };
  // Пробоины вагона, n 1-2. Те же координаты, что у wagon()
  own.scars = n => {
    const s = K(), g = K(), hole = '#120d10', char = '#2a2226';
    for (const [x, y, k, w] of n > 1 ? [[-1.9, 2.45, 1, 1.3], [1.7, 2.7, 1, 1.1], [0.4, 2.35, -1, 1.4], [-2.4, 2.7, -1, 1]] : [[-1.9, 2.45, 1, 1.1], [1.2, 2.5, -1, 1.2]]) {
      s.box(w, 0.7, 0.1, hole, { x, y, z: k * 1.44, rz: 0.2, vary: 0 }).box(w * 0.6, 0.95, 0.09, hole, { x: x + 0.15, y: y - 0.05, z: k * 1.44, rz: -0.35, vary: 0 });
      for (let i = 0; i < 4; i++) s.box(0.14, 0.7, 0.07, i % 2 ? WOOD : char, { x: x - w * 0.5 + i * w * 0.33, y: y + (i % 2 ? 0.35 : -0.35), z: k * (1.54 + (i % 3) * 0.05), rz: (i - 1.5) * 0.45, rx: k * 0.25 });
      g.box(w * 0.5, 0.07, 0.06, '#ff7a2e', { x: x + 0.05, y: y - 0.3, z: k * 1.5, rz: 0.2 });
    }
    if (n > 1) for (const [x, z] of [[-0.3, -0.7], [2.9, 0.6]]) { s.box(1, 0.09, 0.8, hole, { x, y: 3.46, z, ry: 0.4, vary: 0 }); for (let i = 0; i < 3; i++) s.box(0.16, 0.5, 0.07, i % 2 ? WOOD : char, { x: x - 0.35 + i * 0.35, y: 3.6, z: z + (i - 1) * 0.25, rx: 0.5 * (i - 1), rz: 0.4 }); }
    return out(s, g);
  };
  // Трофей за сильного босса рейса i (0-4): рогатая маска на перилах кабины, центр в нуле, смотрит вдоль +z
  own.trophy = i => {
    const s = K(), g = K(), [mask, horn, eye] = [['#6d6480', '#b7a8c8', '#ffd070'], ['#7fb2d4', '#e6f6ff', '#c8f6ff'], ['#7a3a2c', '#e0a070', '#ff8a3a'], ['#3f7a4e', '#b6c98a', '#b6ff8a'], ['#5b3a86', '#d8b8ff', '#e08aff']][i] || ['#6d6480', '#b7a8c8', '#ffd070'];
    s.rock(0.3, mask, { sz: 0.7, sy: 1.15 }).cone(0.15, 0.34, 5, mask, { y: -0.34, rx: PI }).box(0.08, 0.5, 0.08, DARK, { y: -0.3, z: -0.16 });
    for (const k of [-1, 1]) { s.cone(0.1, 0.62, 5, horn, { x: k * 0.27, y: 0.38, rz: -k * 0.5 }); g.box(0.12, 0.07, 0.06, eye, { x: k * 0.11, y: 0.02, z: 0.22, rz: k * 0.3 }); }
    return out(s, g);
  };
  // Люди: рост и ноги как у hero(), стоят лицом к +x
  own.rider = role => {
    const s = K(), g = K(), l = K(), skin = '#ffb781', boot = '#4a2f2c';
    const coat = { gunner: '#b8862f', fixer: '#2f8f7a', stoker: '#a8452c', trader: '#7a3f8f' }[role], hat = { gunner: '#6f4a3b', fixer: '#d8a13a', stoker: '#2a3142', trader: '#3b2458' }[role], wide = role === 'stoker' ? 1.3 : role === 'trader' ? 1.2 : 1;
    s.cyl(0.33, 0.38, 0.8, 8, coat, { y: 1.05, sx: wide, sz: wide * 1.12 }).cyl(0.39, 0.39, 0.12, 8, boot, { y: 0.78, sx: wide, sz: wide * 1.12 }).ball(0.31, skin, { y: 1.7, x: 0.04 });
    for (const k of [-1, 1]) { s.box(0.05, 0.08, 0.06, DARK, { x: 0.33, y: 1.76, z: k * 0.12 }); s.cyl(0.12, 0.1, 0.6, 6, coat, { x: 0.22, y: 1.15, z: k * 0.42 * wide, rz: 1 }); s.rock(0.12, skin, { x: 0.5, y: 1.02, z: k * 0.38 * wide }); }
    if (role === 'gunner') { s.cyl(0.62, 0.62, 0.06, 10, hat, { y: 1.93 }).cyl(0.27, 0.34, 0.34, 8, hat, { y: 2.1 }).box(1.5, 0.11, 0.1, STEEL, { x: 0.95, y: 1.12, z: 0.3 }).box(0.5, 0.2, 0.12, WOOD, { x: 0.3, y: 1.08, z: 0.3 }).cyl(0.35, 0.3, 0.16, 8, '#e0453a', { y: 1.43 }); }
    if (role === 'fixer') { s.ball(0.34, hat, { y: 1.86, sy: 0.75 }).cyl(0.4, 0.4, 0.05, 8, hat, { x: 0.12, y: 1.84 }).box(0.1, 0.9, 0.14, STEEL, { x: 0.6, y: 1.35, z: 0.42 }).box(0.3, 0.2, 0.16, STEEL, { x: 0.62, y: 1.85, z: 0.42 }); g.cyl(0.11, 0.11, 0.06, 8, '#d9fff2', { x: 0.36, y: 1.95, rz: PI / 2 }); }
    if (role === 'stoker') { s.cyl(0.35, 0.33, 0.2, 8, hat, { y: 1.95 }).rock(0.27, '#3a2a28', { x: 0.17, y: 1.52 }).cyl(0.05, 0.05, 1.6, 6, WOOD, { x: 0.6, y: 1.2, z: 0.5 }).box(0.08, 0.5, 0.42, STEEL, { x: 0.6, y: 2.1, z: 0.5 }); }
    if (role === 'trader') { s.cyl(0.5, 0.5, 0.06, 10, hat, { y: 1.95 }).cyl(0.3, 0.27, 0.62, 8, hat, { y: 2.27 }).cyl(0.31, 0.31, 0.1, 8, COPPER, { y: 2.06 }).cone(0.24, 0.6, 6, '#e8dcc8', { x: 0.2, y: 1.38, rz: PI }).box(0.5, 0.8, 0.8, WOOD, { x: -0.5, y: 1.2 }); g.box(0.2, 0.26, 0.2, AMBER, { x: 0.55, y: 0.85, z: 0.46 }); }
    l.cyl(0.15, 0.12, 0.5, 6, '#33405a', { y: -0.25 }).box(0.36, 0.16, 0.24, boot, { x: 0.06, y: -0.58 });
    return { solid: s.build(), glow: (g.parts.length ? g : g.box(0.02, 0.02, 0.02, AMBER, { y: 1 })).build(), limb: l.build(), limbs: [{ x: 0, y: 0.68, z: 0.17, ph: 0, amp: 0.85 }, { x: 0, y: 0.68, z: -0.17, ph: PI, amp: 0.85 }] };
  };
  // Завал рейсов 2-5: три слоя снизу вверх, верхние слетают по мере стрельбы. Рельсы вдоль x, поезд подъезжает со стороны -x. До 6 в ширину (z), до 5 в высоту.
  own.heap = loc => {
    const layer = fn => { const s = K(), g = K(); fn(s, g); return out(s, g); }, dark = '#4a2f2c';
    const log = (s, x, y, len, r, c, lift = 0, yaw = 0, z = 0) => s.cyl(r * 0.84, r, len, 7, c, { x, y, z, rx: PI / 2 + lift, rz: yaw });
    if (loc === 'snow') { // глыбы льда с вмёрзшими брёвнами
      const ice = ['#8fc4e0', '#b9e2f4', '#7fb2d4'], block = (s, i, x, y, z, k) => s.box(k, k * 0.95, k * 1.05, ice[i % 3], { x, y, z, ry: i * 0.5, rx: (i % 3 - 1) * 0.12 }).box(k * 0.96, k * 0.16, k * 0.98, '#f2f9ff', { x, y: y + k * 0.5, z, ry: i * 0.5 });
      return [
        layer((s, g) => { [-2.1, -0.7, 0.7, 2.1].forEach((z, i) => block(s, i, (i % 2) * 0.3, 0.75, z, 1.55)); log(s, -0.7, 1.2, 5.4, 0.24, dark, 0.1); for (const z of [-1.4, 1.4]) g.box(0.3, 0.7, 0.2, '#8fe6ff', { x: -0.75, y: 0.8, z }); }),
        layer((s, g) => { [-1.4, 0.05, 1.45].forEach((z, i) => block(s, i + 1, 0.1, 2.25, z, 1.45)); g.box(0.3, 0.8, 0.2, '#8fe6ff', { x: -0.62, y: 2.3, z: 0.75 }); }),
        layer((s, g) => { [[-0.8, 2.3, 0.35], [0.1, 3, -0.05], [0.9, 2, -0.4]].forEach(([z, h, r], i) => s.cone(0.72, h, 5, ice[i], { y: 2.8 + h / 2, z, rx: -r, ry: i })); g.cone(0.3, 1.5, 5, '#c8f6ff', { x: -0.5, y: 3.7, z: 0.1 }); }),
      ];
    }
    if (loc === 'burn') { // остов сгоревшего вагона
      const iron = '#4a4148', rust = '#8a4a35', coal = '#2a2226';
      return [
        layer((s, g) => { s.box(1.7, 0.5, 5.8, iron, { y: 0.95, rx: 0.05 }); for (const z of [-2, -0.8, 0.9, 2.1]) s.cyl(0.55, 0.55, 0.24, 10, coal, { x: -0.8, y: 0.55, z, rz: PI / 2 }); log(s, 0.7, 0.4, 5.6, 0.3, coal, 0.06); for (const z of [-1.5, 0.2, 1.7]) g.rock(0.24, '#ff7a2e', { x: -0.7, y: 1.28, z }); }),
        layer((s, g) => { s.box(1.5, 1.7, 0.2, rust, { y: 2.05, z: -2.3, rx: 0.12 }).box(1.5, 1.7, 0.2, rust, { y: 2, z: 2.2, rx: -0.2 }).box(0.18, 0.45, 4.6, rust, { x: -0.7, y: 1.45 }).box(0.18, 0.4, 4.6, iron, { x: -0.7, y: 2.75, rx: 0.04 }); for (const z of [-1.4, 0, 1.4]) { s.box(0.2, 1.2, 0.24, iron, { x: -0.7, y: 2.05, z }); g.box(0.1, 0.72, 0.9, '#ff8a3a', { x: -0.52, y: 2.08, z: z + 0.7 }); } }),
        layer((s, g) => { s.box(1.9, 0.18, 4.4, iron, { y: 3.35, rx: 0.24 }).box(1.6, 0.16, 2.6, rust, { x: 0.1, y: 3.9, z: 0.9, rx: -0.42 }); for (const z of [-1.5, 0.3, 1.6]) s.cyl(0.09, 0.09, 2, 5, coal, { x: -0.3, y: 3.9, z, rx: z * 0.3 }); g.cone(0.4, 1.1, 5, '#ff9a3a', { x: -0.4, y: 3.75, z: -0.5 }).cone(0.24, 0.8, 5, '#ffd070', { x: -0.5, y: 3.8, z: 0.7 }); }),
      ];
    }
    if (loc === 'swamp') { // корни, ил и светящиеся грибы
      const root = '#4c4a34', slime = '#3f6a4a';
      return [
        layer((s, g) => { for (const [z, r] of [[-2, 1], [-0.6, 1.2], [0.9, 1.1], [2.2, 0.9]]) s.rock(r, slime, { y: 0.4, z, sy: 0.75 }); log(s, -0.6, 0.8, 5.8, 0.36, root, 0.1); log(s, 0.5, 1, 5.4, 0.32, dark, -0.12); for (const z of [-1.7, 1.3]) g.cone(0.34, 0.24, 7, '#8dffb0', { x: -1, y: 1.05, z }); }),
        layer((s, g) => { for (let i = 0; i < 6; i++) s.cyl(0.15, 0.3, 3, 6, i % 2 ? root : dark, { x: (i % 3 - 1) * 0.4, y: 2, z: -2 + i * 0.8, rx: (i % 2 ? 1 : -1) * 0.7, rz: 0.15 }); s.rock(0.95, slime, { y: 2.1, sy: 0.7 }); for (const z of [-0.9, 0.8]) g.cone(0.38, 0.28, 7, '#8dffb0', { x: -0.8, y: 2.6, z }); }),
        layer((s, g) => { s.cyl(0.34, 0.75, 1.5, 7, root, { y: 3.4 }); for (let i = 0; i < 7; i++) s.cone(0.18, 1.7, 5, i % 2 ? root : dark, { x: Math.cos(i * 0.9) * 0.7, y: 4.2, z: Math.sin(i * 0.9) * 0.9, rx: Math.sin(i * 0.9) * 0.9, rz: -Math.cos(i * 0.9) * 0.9 }); g.cone(0.6, 0.4, 8, '#b6ff8a', { x: -0.45, y: 4.1, z: 0.2 }).cone(0.36, 0.26, 7, '#8dffb0', { x: -0.7, y: 3.3, z: -0.7 }); }),
      ];
    }
    if (loc === 'dead') { // каменный остов древней твари
      const bone = '#b7a8c8', slab = '#4b3a6a';
      return [
        layer((s, g) => { for (const [z, k] of [[-2.1, 1.5], [-0.6, 1.8], [1, 1.7], [2.3, 1.3]]) s.box(1.5, k, 1.35, slab, { y: k / 2, z, rx: (z > 0 ? 1 : -1) * 0.1, ry: z * 0.2 }); for (const z of [-1.3, 0.2, 1.7]) g.box(0.14, 0.9, 0.14, '#c06aff', { x: -0.8, y: 0.8, z }); }),
        layer((s, g) => { log(s, 0.2, 2.1, 5, 0.3, bone, 0.05); for (let i = 0; i < 5; i++) for (const k of [-1, 1]) s.cone(0.17, 2.1, 5, bone, { x: k * 0.65 - 0.1, y: 2.5, z: -1.9 + i * 0.95, rz: k * 0.5 }); g.rock(0.4, '#c06aff', { y: 2.7 }); }),
        layer((s, g) => { s.rock(0.95, bone, { x: -0.2, y: 3.9, sx: 1.2, sy: 0.85 }).box(0.8, 0.35, 0.9, bone, { x: -1, y: 3.45 }); for (const k of [-1, 1]) { s.cone(0.24, 2, 5, '#8d7ba8', { y: 4.4, z: k * 1.2, rx: k * 1.05 }); g.rock(0.22, '#e08aff', { x: -1.05, y: 4.1, z: k * 0.36 }); } }),
      ];
    }
    return [ // лес: поваленные деревья с корнями
      layer((s, g) => { log(s, -0.6, 0.5, 5.8, 0.46, WOOD, 0.04, 0.08); log(s, 0.5, 0.5, 5.6, 0.48, dark, -0.05, -0.1); log(s, -0.05, 1.25, 5.6, 0.44, WOOD, 0.05, 0.05); for (const z of [-2.2, 2.2]) s.rock(0.7, '#5c6a72', { x: -0.4, y: 0.4, z }); g.cone(0.22, 0.16, 6, '#ffc46b', { x: -0.9, y: 0.95, z: 1.2 }); }),
      layer((s, g) => { log(s, 0.2, 2.1, 5.2, 0.42, dark, 0.16, 0.12); log(s, -0.3, 2.55, 4.8, 0.36, WOOD, -0.18, -0.1); for (const [z, r] of [[-1.6, 0.5], [0.2, -0.3], [1.7, 0.6]]) s.cone(0.75, 1.9, 6, '#3f6652', { x: -0.4, y: 2.9, z, rx: r, rz: 0.5 }); g.cone(0.2, 0.15, 6, '#ffc46b', { x: -0.7, y: 2.75, z: -0.6 }); }),
      layer((s, g) => { s.cyl(0.6, 0.8, 1.2, 8, WOOD, { y: 3.55 }); for (let i = 0; i < 8; i++) s.cone(0.2, 1.8, 5, i % 2 ? WOOD : dark, { x: Math.cos(i * 0.785) * 0.8, y: 4.3, z: Math.sin(i * 0.785) * 1, rx: Math.sin(i * 0.785) * 0.95, rz: -Math.cos(i * 0.785) * 0.95 }); g.rock(0.2, '#ffc46b', { x: -0.7, y: 3.7, z: 0.3 }); }),
    ];
  };
  // Предметы событий в пути (trip.js)
  own.event = kind => {
    const s = K(), g = K();
    if (kind === 'stand') { // помост с фонарём, пол на высоте 1.1
      s.box(2.6, 0.2, 2.2, WOOD, { y: 1 }).cyl(0.08, 0.1, 3.6, 6, DARK, { x: -1, y: 1.8, z: -0.8 }).box(0.7, 0.1, 0.1, DARK, { x: -0.7, y: 3.5, z: -0.8 }); g.box(0.3, 0.42, 0.3, AMBER, { x: -0.4, y: 3.2, z: -0.8 });
      for (const x of [-1.1, 1.1]) for (const z of [-0.9, 0.9]) s.box(0.2, 1, 0.2, DARK, { x, y: 0.5, z }); s.box(2.8, 0.12, 0.12, COPPER, { y: 1.1, z: 1.1 });
    }
    if (kind === 'ravine') { // пропасть от x = 0 до 36, края на высоте земли
      const rock = '#4a5268', dark = '#2c3348';
      for (const [x, k] of [[-0.6, 1], [36.6, -1]]) { s.box(1.2, 28, 420, dark, { x, y: -14.03 }); for (let i = 0; i < 46; i++) s.rock(4 + (i * 7) % 4, i % 3 ? rock : dark, { x: x + k * 0.6, y: -6.2 - (i * 5) % 9, z: -200 + i * 9, ry: i, sx: 0.55 }); }
      s.box(38, 1, 420, '#161d30', { x: 18, y: -27 }).box(13, 0.4, 420, '#3f7ea8', { x: 18, y: -26.3 });
    }
    if (kind === 'bridge') { // один пролёт длиной 4.5, рельсы лежат на y = 0.2
      for (const z of [-1.3, 1.3]) s.box(4.6, 0.5, 0.3, '#4a2f2c', { y: -0.2, z }); for (const z of [-2.2, 2.2]) { s.box(4.5, 0.14, 0.14, WOOD, { y: 1.1, z }); for (const x of [-1.5, 1.5]) s.box(0.16, 1.4, 0.16, WOOD, { x, y: 0.5, z }); }
      for (let i = 0; i < 4; i++) s.box(0.7, 0.14, 4.8, i % 2 ? WOOD : '#4a2f2c', { x: -1.7 + i * 1.13, y: 0.02 });
      for (const z of [-1.7, 1.7]) s.box(0.34, 27, 0.34, '#4a2f2c', { y: -13.5, z, rx: z > 0 ? -0.05 : 0.05 }); for (let i = 0; i < 4; i++) s.box(0.2, 0.2, 5, WOOD, { y: -3 - i * 6, rx: i % 2 ? 0.5 : -0.5 });
      g.box(0.5, 0.2, 0.3, '#ff7a2e', { x: -1, y: 0.12, z: 2.1 }).box(0.4, 0.2, 0.3, '#ffb04a', { x: 1.2, y: 0.12, z: -2.1 });
    }
    if (kind === 'cart') { // дрезина торговца длиной 15, настил на y = 1.15
      s.box(15, 0.26, 2.5, WOOD, { y: 1 }).box(15.2, 0.14, 0.14, COPPER, { y: 1.12, z: 1.25 }).box(15.2, 0.14, 0.14, COPPER, { y: 1.12, z: -1.25 }).box(17, 0.12, 3, '#2b3446', { y: 0.06 });
      for (const x of [-5.6, -2, 2, 5.6]) for (const z of [-1, 1]) s.cyl(0.45, 0.45, 0.16, 10, IRON, { x, y: 0.5, z, rx: PI / 2 });
      for (let i = 0; i < 3; i++) s.box(1.5, 0.75, 1.5, '#8a5f45', { x: -2.1 + i * 3.4, y: 1.5 });
      for (const z of [-1.1, 1.1]) for (const x of [-7, 7]) s.box(0.14, 3.6, 0.14, DARK, { x, y: 2.9, z }); for (let i = 0; i < 10; i++) s.box(1.45, 0.12, 2.9, i % 2 ? '#e8dcc8' : '#c8432f', { x: -6.5 + i * 1.45, y: 4.75 });
      for (let i = 0; i < 6; i++) g.box(0.2, 0.28, 0.2, i % 2 ? '#ffc46b' : '#7fe6ff', { x: -6 + i * 2.4, y: 4.45, z: 1.35 });
    }
    if (kind === 'kit') { s.box(0.6, 0.42, 0.36, '#c8432f', {}).box(0.3, 0.08, 0.08, STEEL, { y: 0.3 }); g.box(0.24, 0.08, 0.38, '#ffffff', {}).box(0.08, 0.24, 0.38, '#ffffff', {}); }
    return out(s, g);
  };
  // Находки в городе (town.js), стоят лицом к +z
  own.find = kind => {
    const s = K(), g = K();
    if (kind === 'belfry') { // колокольня без колокола: проём на высоте 5.6
      for (const x of [-1.1, 1.1]) for (const z of [-1.1, 1.1]) s.box(0.3, 7, 0.3, WOOD, { x, y: 3.5, z, rx: -z * 0.03, rz: x * 0.03 });
      for (const y of [1.2, 3.4]) for (const k of [-1, 1]) { s.box(2.6, 0.16, 0.16, '#4a2f2c', { y, z: k * 1.12, rz: k * 0.35 }); s.box(0.16, 0.16, 2.6, '#4a2f2c', { y, x: k * 1.12, rx: k * 0.35 }); }
      s.box(2.8, 0.2, 0.24, DARK, { y: 6.7 }).prism(3.6, 1.7, 3.6, '#8c3b34', { y: 7 }).box(2.9, 0.2, 2.9, WOOD, { y: 7 }); g.box(0.26, 0.36, 0.26, AMBER, { x: 1.1, y: 3, z: 1.4 });
    }
    if (kind === 'bell') { s.cyl(0.42, 0.75, 0.9, 10, '#c98a3a', { y: 0.25 }).cyl(0.88, 0.95, 0.2, 10, COPPER, { y: -0.28 }).ball(0.42, '#c98a3a', { y: 0.7, sy: 0.6 }).cyl(0.08, 0.08, 0.4, 6, DARK, { y: 1 }).ball(0.2, DARK, { y: -0.5 }); }
    if (kind === 'safe') { s.box(2.1, 2.3, 1.4, IRON, { y: 1.25 }).box(2.3, 0.2, 1.6, DARK, { y: 0.1 }).box(1.7, 1.8, 0.06, '#10151f', { y: 1.25, z: 0.69 }); for (const x of [-1, 1]) for (const y of [0.3, 2.2]) s.rock(0.12, COPPER, { x, y, z: 0.72 }); g.box(1.1, 0.24, 0.05, '#ffd070', { y: 0.75, z: 0.72 }).box(0.8, 0.2, 0.05, '#ffe9a8', { x: 0.1, y: 1.5, z: 0.72 }); }
    if (kind === 'door') { s.box(1.7, 1.8, 0.2, STEEL, { x: 0.85, y: 1.25 }).cyl(0.36, 0.36, 0.14, 12, COPPER, { x: 0.95, y: 1.25, z: 0.16, rx: PI / 2 }); for (let i = 0; i < 3; i++) s.box(1, 0.09, 0.09, AMBER, { x: 0.95, y: 1.25, z: 0.26, rz: i * PI / 3 }); }
    return out(s, g);
  };
  // Дома спасённых у депо (yard.js): до 7 × 5 × 7, лицом к +z. lit: в доме живут.
  own.yard = (role, lit) => {
    const s = K(), g = K(), wall = lit ? '#8a5a40' : '#3c4358', roof = lit ? '#a8483a' : '#2b3247', trim = lit ? '#d9a066' : '#4a5168';
    const pane = (x, y, z, w = 1, h = 1.1) => { s.box(w + 0.3, h + 0.3, 0.12, trim, { x, y, z }); if (lit) g.box(w, h, 0.1, '#ffd483', { x, y, z: z + 0.05 }); else { s.box(w, h, 0.1, '#141a28', { x, y, z: z + 0.05 }); for (const k of [-1, 1]) s.box(w + 0.5, 0.2, 0.08, WOOD, { x, y: y + k * 0.2, z: z + 0.12, rz: k * 0.5 }); } };
    if (role === 'fixer') { // мастерская: широкие ворота, ключ над ними, дрезина
      s.box(6.4, 3.6, 4, wall, { y: 1.8, z: -0.4 }).prism(7, 1.9, 4.8, roof, { y: 3.6, z: -0.4 }).box(2.6, 2.6, 0.14, lit ? '#241a1c' : '#1b2130', { x: -1.2, y: 1.3, z: 1.6 });
      if (lit) { g.box(2.3, 2.2, 0.1, '#ffb45a', { x: -1.2, y: 1.2, z: 1.66 }); s.box(1.3, 2.6, 0.12, trim, { x: -3, y: 1.3, z: 2.1, ry: 0.9 }); } else for (const k of [-1, 1]) s.box(3.2, 0.26, 0.1, WOOD, { x: -1.2, y: 1.4, z: 1.72, rz: k * 0.6 });
      pane(1.9, 1.9, 1.62); s.box(1.9, 0.3, 0.2, STEEL, { x: -1.2, y: 4.35, z: 2.1, rz: 0.5 }); for (const k of [-1, 1]) s.cyl(0.36, 0.36, 0.22, 6, STEEL, { x: -1.2 + k * 0.9, y: 4.35 + k * 0.48, z: 2.1, rx: PI / 2 });
    }
    if (role === 'stoker') { // котельная: высокая труба, топка, куча угля
      s.box(4.6, 3.4, 4, wall, { x: -0.6, y: 1.7, z: -0.4 }).box(5.2, 0.35, 4.6, roof, { x: -0.6, y: 3.55, z: -0.4 }).cyl(0.5, 0.75, 6.2, 8, lit ? '#a35a46' : '#39415a', { x: 2, y: 3.1, z: -0.6 }).cyl(0.68, 0.68, 0.3, 8, DARK, { x: 2, y: 6.2, z: -0.6 });
      for (let i = 0; i < 7; i++) s.rock(0.45 + (i % 3) * 0.12, '#151a24', { x: 2 + (i % 3) * 0.55 - 0.5, y: 0.3 + (i > 4 ? 0.5 : 0), z: 1.7 + (i % 2) * 0.5 });
      s.cyl(0.85, 0.85, 0.2, 10, IRON, { x: -1.6, y: 1.25, z: 1.65, rx: PI / 2 }); if (lit) g.cyl(0.6, 0.6, 0.1, 10, '#ff8a3a', { x: -1.6, y: 1.25, z: 1.76, rx: PI / 2 }); pane(0.4, 2.1, 1.62, 0.9, 0.9);
    }
    if (role === 'gunner') { // вышка: будка на столбах, лестница, мишень
      for (const x of [-1.2, 1.2]) for (const z of [-1.2, 1.2]) s.box(0.26, 4, 0.26, lit ? WOOD : '#39415a', { x, y: 2, z });
      for (const k of [-1, 1]) s.box(3.3, 0.16, 0.14, WOOD, { y: 1.9, z: 1.25, rz: k * 0.75 });
      s.box(3.4, 0.24, 3.4, trim, { y: 4 }).box(2.7, 1.9, 2.7, wall, { y: 5.05 }).cone(2.5, 1.3, 4, roof, { y: 6.6, ry: PI / 4 }); pane(0, 5.1, 1.4, 1.3, 0.8);
      for (let i = 0; i < 8; i++) s.box(0.8, 0.1, 0.1, trim, { x: -2.1, y: 0.4 + i * 0.5, z: 0.9 }); for (const k of [-1, 1]) s.box(0.1, 4.1, 0.1, trim, { x: -2.1 + k * 0.42, y: 2.05, z: 0.9 });
      s.box(0.16, 1.5, 0.16, WOOD, { x: 2.7, y: 0.75, z: 1 }); [[0.75, '#e8e0d0'], [0.5, '#c8443a'], [0.22, '#e8e0d0']].forEach(([r, c], i) => s.cyl(r, r, 0.1, 12, lit ? c : ['#596079', '#434a62', '#596079'][i], { x: 2.7, y: 1.7, z: 1.1 + i * 0.06, rx: PI / 2 }));
    }
    if (lit) g.box(0.28, 0.4, 0.28, AMBER, { x: role === 'gunner' ? 1.5 : 3, y: role === 'gunner' ? 4.4 : 2.6, z: 1.9 });
    return out(s, g);
  };
  for (const k in own) if (!M[k]) M[k] = own[k];
})();
