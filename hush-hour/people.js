// Персонажи: вор, здоровяк, худой, хозяин гаража в майке, рокер, лунатик, полуночник, его брат-геймер. Лица с веками, бровями и ртом, кисти с пальцами, одежда с деталями.
(function () {
  'use strict';
  const T = window.THREE, M = window.Models, make = window.Kit.make, PI = Math.PI;
  const SKIN = 0xeeb088, BLUSH = 0xe08f74;
  const LOOK = {
    thief: { hip: 0.6, w: 1, tall: 1, skin: SKIN, lid: 0x232738, brow: 0x4a2e1e, eye: [0.088, 0.236, 0.17, 0.07], sh: 0.176, splay: 0.05, sleeve: 0x3f465b, cuff: 0xf08a2c, hand: 0x23273a, leg: 0x2b3144 },
    burly: { hip: 0.58, w: 1.36, tall: 1.12, skin: SKIN, lid: 0xe39f78, brow: 0x4b2d1d, eye: [0.088, 0.242, 0.168, 0.066], sh: 0.25, splay: 0.24, sleeve: 0x4a80ba, cuff: 0xd4deea, hand: SKIN, leg: 0x4a80ba },
    thin: { hip: 0.72, w: 0.86, tall: 1.16, skin: 0xecb48c, lid: 0xe2a883, brow: 0xa9501c, eye: [0.085, 0.222, 0.178, 0.064], sh: 0.182, splay: 0.07, sleeve: 0x8f2f49, cuff: 0xf0dfbd, hand: 0xecb48c, leg: 0x7c88ad, robe: [0x6f2038, 0x9c3852], hair: [0xc9662a, 0xd97c36, 0xb0531f], aw: 0.062, lw: 0.074 },
    vest: { hip: 0.58, w: 1.34, tall: 1.12, skin: 0xe6a57c, lid: 0xd89368, brow: 0x241a18, eye: [0.088, 0.242, 0.168, 0.064], sh: 0.252, splay: 0.26, sleeve: 0xe6a57c, cuff: 0xe9ab3a, hand: 0xe6a57c, leg: 0x3f6f9a, aw: 0.085, lw: 0.118 },
    rocker: { hip: 0.7, w: 0.9, tall: 1.18, skin: 0xecb890, lid: 0xd99a78, brow: 0x9a7434, eye: [0.085, 0.222, 0.178, 0.064], sh: 0.186, splay: 0.09, sleeve: 0x5a2f7a, cuff: 0xe5c063, hand: 0xecb890, leg: 0x22222c, robe: [0x3a1c54, 0x7c4aa6], aw: 0.064, lw: 0.078 },
    dreamer: { hip: 0.64, w: 0.9, tall: 1.12, skin: 0xf0bd98, lid: 0xe3a786, brow: 0x3d2a22, eye: [0.085, 0.222, 0.178, 0.062], sh: 0.176, splay: 0.06, sleeve: 0x8fb8de, cuff: 0xf4f1ea, hand: 0xf0bd98, leg: 0xf0bd98, hair: [0x4a3428, 0x5c4232, 0x3a281f], aw: 0.06, lw: 0.07 },
    gamer: { hip: 0.6, w: 1.3, tall: 1.14, skin: 0xe9b48e, lid: 0xd49a78, brow: 0x2a2630, eye: [0.088, 0.242, 0.168, 0.066], sh: 0.25, splay: 0.22, sleeve: 0x2f8f7c, cuff: 0x1f5f57, hand: 0xe9b48e, leg: 0x3b3f52, hair: [0x2b2733, 0x3d3846, 0x211e28], aw: 0.088, lw: 0.118 },
    owl: { hip: 0.7, w: 0.92, tall: 1.16, skin: 0xe9b48e, lid: 0xd49a78, brow: 0x2a2630, eye: [0.087, 0.222, 0.178, 0.068], sh: 0.19, splay: 0.09, sleeve: 0x27406e, cuff: 0xe2a63a, hand: 0xe9b48e, leg: 0x8a3b3f, robe: [0x1f3359, 0x33528a], hair: [0x2b2733, 0x3d3846, 0x211e28], aw: 0.066, lw: 0.078 },
  };
  const prof = a => a.map(p => new T.Vector2(p[0], p[1]));
  const stripes = (n, every, a, b) => (x, y, z) => (Math.floor((Math.atan2(x, z) / PI / 2 + 0.5) * n + 1e-4) % every === 0 ? b : a);
  const hemi = r => new T.SphereGeometry(r, 18, 9, 0, PI * 2, 0, PI / 2);

  function hand(b, P, y, side, k) { // ладонь, три пальца, большой палец
    b.orb(0.058 * k, P.hand, { y: y - 0.02, sy: 1.12, sz: 0.78 });
    for (let i = -1; i < 2; i++) b.pill(0.021 * k, 0.034 * k, P.hand, { x: i * 0.034 * k, y: y - 0.085 * k, z: 0.014, rx: -0.55 }).orb(0.021 * k, P.hand, { x: i * 0.034 * k, y: y - 0.112 * k, z: 0.045 * k });
    b.pill(0.022 * k, 0.03 * k, P.hand, { x: -side * 0.055 * k, y: y - 0.035, z: 0.035 * k, rx: -0.7, rz: -side * 0.5 });
  }

  function person(kind, mat) {
    const P = LOOK[kind], thief = kind === 'thief', thin = kind === 'thin' || kind === 'rocker' || kind === 'dreamer' || kind === 'owl', owl = kind === 'owl', rocker = kind === 'rocker', dreamer = kind === 'dreamer', vest = kind === 'vest', gamer = kind === 'gamer', g = new T.Group(), J = { root: g, face: {} };
    const mesh = (b, par, cast = true) => { const o = new T.Mesh(b.build(), mat); o.castShadow = cast; par.add(o); return o; };
    const joint = (par, x, y, z) => { const j = new T.Group(); j.position.set(x, y, z); j.rotation.order = 'YXZ'; par.add(j); return j; };
    const L = 0.5 * P.tall, w = P.w; J.hips = joint(g, 0, P.hip, 0); J.body = joint(J.hips, 0, 0, 0);

    // ---------- корпус ----------
    let b = make();
    if (thief) {
      b.lathe(prof([[0, -0.03], [0.14, -0.03], [0.178, 0], [0.186, 0.06], [0.196, 0.17], [0.196, 0.2], [0.196, 0.265], [0.192, 0.3], [0.172, 0.38], [0.125, 0.445], [0.08, 0.475], [0, 0.48]]), 30, P.sleeve, { sz: 0.84, tint: (x, y) => (y > 0.2 && y < 0.265 ? P.cuff : y < 0.055 ? 0x2c3143 : P.sleeve) });
      b.box(0.21, 0.1, 0.035, 0x353b4e, { y: 0.128, z: 0.152, r: 0.017 }).box(0.012, 0.1, 0.012, 0x1f2333, { x: 0.1, y: 0.128, z: 0.168, rz: 0.12, r: 0.004 }).box(0.012, 0.1, 0.012, 0x1f2333, { x: -0.1, y: 0.128, z: 0.168, rz: -0.12, r: 0.004 }); // карман
      b.orb(0.15, 0x343a4e, { y: 0.425, z: -0.105, sy: 0.62, sz: 0.72 }).ring(0.118, 0.043, 0x3a4157, { y: 0.455, z: -0.008, rx: PI / 2 + 0.12, sz: 1.1 }); // капюшон
      for (const x of [-1, 1]) b.cyl(0.0075, 0.0075, 0.12, 6, 0xe9e2d0, { x: x * 0.048, y: 0.37, z: 0.158, rx: -0.2 }).orb(0.014, P.cuff, { x: x * 0.048, y: 0.31, z: 0.172 });
    } else if (dreamer) { // ночная рубашка до колен
      b.lathe(prof([[0, -0.27], [0.235, -0.27], [0.238, -0.24], [0.212, -0.1], [0.18, 0.04], [0.166, 0.18], [0.174, 0.32], [0.172, 0.42], [0.155, 0.48], [0.12, 0.525], [0.08, 0.55], [0, 0.56]]), 36, P.sleeve, { sz: 0.88, tint: stripes(36, 3, P.sleeve, 0xdcebf8) }).cyl(0.239, 0.239, 0.03, 36, P.cuff, { y: -0.25, sz: 0.88 }).box(0.05, 0.36, 0.016, P.cuff, { y: 0.32, z: 0.146, rx: 0.02, r: 0.006 });
      for (let i = 0; i < 4; i++) b.cyl(0.013, 0.013, 0.012, 10, 0xe9ab3a, { y: 0.46 - i * 0.085, z: 0.157, rx: PI / 2 }); for (const x of [-1, 1]) b.box(0.095, 0.04, 0.06, P.cuff, { x: x * 0.055, y: 0.535, z: 0.075, rz: x * 0.5, rx: 0.6, r: 0.014 }); b.cyl(0.066, 0.075, 0.1, 14, P.skin, { y: 0.56 });
      for (const [x, y] of [[-0.1, 0.2], [0.11, 0.06], [-0.07, -0.04], [0.12, 0.3]]) b.add(M.shapes.crescent(0.026, 0.01), 0xf6d568, { x, y, z: 0.155 - Math.abs(x) * 0.35 + (y < 0 ? 0.03 : 0), ry: x * 3 });
    } else if (vest) { // майка-алкоголичка, цепочка, трусы в полоску
      b.lathe(prof([[0, -0.05], [0.17, -0.05], [0.245, -0.01], [0.285, 0.06], [0.302, 0.14], [0.3, 0.22], [0.275, 0.31], [0.238, 0.39], [0.2, 0.455], [0.14, 0.51], [0.09, 0.54], [0, 0.55]]), 36, P.skin, { z: 0.015, sz: 0.94 });
      b.lathe(prof([[0.262, 0.012], [0.293, 0.06], [0.31, 0.14], [0.308, 0.22], [0.283, 0.31], [0.262, 0.352], [0.25, 0.352]]), 40, 0xf1eee4, { z: 0.015, sz: 0.94, tint: stripes(40, 2, 0xf4f1e8, 0xdad6c8) }); for (const x of [-1, 1]) b.tube([[x * 0.13, 0.335, 0.215], [x * 0.128, 0.43, 0.165], [x * 0.125, 0.5, 0.05], [x * 0.125, 0.44, -0.13], [x * 0.12, 0.335, -0.2]], 0.027, 0xf1eee4);
      b.cyl(0.264, 0.236, 0.075, 34, P.leg, { y: -0.018, z: 0.015, sz: 0.94, tint: stripes(34, 4, P.leg, 0xf1eee4) }).cyl(0.268, 0.266, 0.026, 34, 0xd9483c, { y: 0.022, z: 0.015, sz: 0.94 }).add(new T.TorusGeometry(0.115, 0.009, 7, 30), 0xe5c063, { y: 0.47, z: 0.085, rx: 1.05, glow: 0.1 }).orb(0.022, 0xe5c063, { y: 0.415, z: 0.185, sz: 0.5, glow: 0.1 }); b.cyl(0.09, 0.1, 0.09, 16, P.skin, { y: 0.55 });
    } else if (gamer) { // толстовка с пиксельным сердцем, капюшон на спине
      b.lathe(prof([[0, -0.07], [0.2, -0.07], [0.258, -0.05], [0.268, 0], [0.292, 0.07], [0.304, 0.14], [0.3, 0.22], [0.278, 0.31], [0.242, 0.39], [0.204, 0.455], [0.146, 0.51], [0.09, 0.54], [0, 0.55]]), 40, P.sleeve, { z: 0.015, sz: 0.94, tint: (x, y) => (y < -0.02 ? P.cuff : y > 0.4 ? 0x37a48f : P.sleeve) });
      b.box(0.27, 0.11, 0.05, 0x297f6e, { y: 0.075, z: 0.272, rx: 0.04, r: 0.024 }).orb(0.17, P.cuff, { y: 0.475, z: -0.15, sx: 1.15, sy: 0.62, sz: 0.72 }).ring(0.135, 0.046, 0x37a48f, { y: 0.52, z: -0.005, rx: PI / 2 + 0.14, sz: 1.1 });
      ['.x.x.', 'xxxxx', 'xxxxx', '.xxx.', '..x..'].forEach((row, j) => [...row].forEach((c, i) => { if (c === 'x') b.box(0.026, 0.026, 0.02, j === 1 && i === 1 ? 0xffd0d8 : 0xff5f7e, { x: (i - 2) * 0.027, y: 0.325 - j * 0.027, z: 0.281 + j * 0.004 - Math.abs(i - 2) * 0.004, rx: -0.2, r: 0.003, glow: 0.18 }); }));
      for (const x of [-1, 1]) b.cyl(0.008, 0.008, 0.11, 6, 0xf1eee4, { x: x * 0.085, y: 0.41, z: 0.222, rx: -0.5 }).orb(0.014, 0xf1eee4, { x: x * 0.085, y: 0.36, z: 0.25 }); b.cyl(0.09, 0.1, 0.09, 16, P.skin, { y: 0.55 });
    } else if (owl) { // вязаный свитер со звёздами, полосатый шарф
      const pr = [[0, -0.09], [0.176, -0.09], [0.19, -0.07], [0.186, -0.03], [0.176, 0.0], [0.178, 0.06], [0.18, 0.13], [0.184, 0.19], [0.188, 0.24], [0.19, 0.29], [0.191, 0.34], [0.189, 0.39], [0.18, 0.44], [0.158, 0.49], [0.12, 0.53], [0.08, 0.555], [0, 0.56]];
      b.lathe(prof(pr), 40, P.sleeve, { sz: 0.86, tint: (x, y, z) => { const u = Math.floor((Math.atan2(x, z) / PI / 2 + 0.5) * 40 + 1e-4); return y < -0.03 ? (u % 2 ? P.robe[0] : P.robe[1]) : y > 0.4 ? P.robe[1] : y > 0.355 && y < 0.4 ? (u % 2 ? 0xf1e9d6 : P.sleeve) : y > 0.0 && y < 0.065 ? (u % 4 < 2 ? 0xf1e9d6 : P.sleeve) : P.sleeve; } });
      for (const [a, y, r] of [[0, 0.225, 0.052], [0.62, 0.3, 0.026], [-0.66, 0.29, 0.03], [0.7, 0.14, 0.03], [-0.6, 0.15, 0.024], [2.2, 0.25, 0.034], [-2.2, 0.2, 0.034], [3.14, 0.27, 0.046]]) b.add(M.shapes.star(r, 0.008), 0xf6d568, { x: Math.sin(a) * 0.19, y, z: Math.cos(a) * 0.164, ry: a, rz: a * 0.7, glow: 0.12 });
      b.add(new T.TorusGeometry(0.108, 0.045, 10, 30), P.cuff, { y: 0.525, z: 0.004, rx: PI / 2 + 0.12, sz: 1.1, tint: (x, y) => (Math.floor((Math.atan2(x, y) + 4) * 3.2) % 2 ? 0xe2a63a : 0x8a3b3f) }).orb(0.045, 0xe2a63a, { x: 0.06, y: 0.495, z: 0.118, sz: 0.8 }); for (let i = 0; i < 5; i++) b.box(0.074, 0.046, 0.026, i % 2 ? 0xe2a63a : 0x8a3b3f, { x: 0.072 + i * 0.006, y: 0.455 - i * 0.044, z: 0.158 + i * 0.007, rz: 0.12, rx: -0.12, r: 0.01 }); for (let i = -2; i < 3; i++) b.cyl(0.005, 0.005, 0.036, 5, 0xe2a63a, { x: 0.102 + i * 0.015, y: 0.236, z: 0.186, rz: 0.1 }); // шарф с бахромой
      b.cyl(0.066, 0.075, 0.1, 14, P.skin, { y: 0.56 });
    } else if (thin) { // стёганый халат, воротник шалью, пояс с узлом
      const pr = [[0, -0.05], [0.15, -0.05], [0.166, -0.02], [0.164, 0.03], [0.157, 0.08], [0.158, 0.13], [0.163, 0.18], [0.169, 0.23], [0.175, 0.28], [0.18, 0.33], [0.181, 0.38], [0.174, 0.43], [0.155, 0.48], [0.12, 0.525], [0.08, 0.55], [0, 0.56]], at = y => { for (let i = 1; i < pr.length; i++) if (pr[i][1] >= y && y > 0) { const a = pr[i - 1], c = pr[i], k = (y - a[1]) / (c[1] - a[1] || 1); return a[0] + (c[0] - a[0]) * k; } return 0.1; }, on = (x, y, up = 0.006) => [x, y, 0.84 * Math.sqrt(Math.max(0, at(y) ** 2 - x * x)) + up];
      b.lathe(prof(pr), 36, P.sleeve, { sz: 0.84, tint: (x, y, z) => { const u = Math.floor((Math.atan2(x, z) / PI / 2 + 0.5) * 36 + 1e-4), v = pr.findIndex(q => q[1] >= y); return u % 6 === 0 || v % 4 === 0 ? P.robe[0] : (Math.floor(u / 6) + Math.floor(v / 4)) % 2 ? P.robe[1] : P.sleeve; } });
      if (rocker) b.orb(0.105, 0x1d1e26, { y: 0.4, z: 0.078, sx: 0.72, sy: 1.25, sz: 0.72 }).box(0.022, 0.06, 0.02, 0xffd45e, { x: 0.008, y: 0.4, z: 0.15, rz: -0.35, r: 0.004, glow: 0.3 }).box(0.022, 0.06, 0.02, 0xffd45e, { x: -0.006, y: 0.355, z: 0.154, rz: -0.35, r: 0.004, glow: 0.3 }).add(new T.TorusGeometry(0.085, 0.007, 6, 26), 0xd9dfe4, { y: 0.49, z: 0.075, rx: 0.95 }); // футболка с молнией
      else b.orb(0.105, 0xf1f1ee, { y: 0.4, z: 0.078, sx: 0.72, sy: 1.25, sz: 0.72 }).box(0.07, 0.016, 0.02, 0x4a93b8, { y: 0.37, z: 0.152, r: 0.006 }).box(0.05, 0.016, 0.02, 0xe0a531, { y: 0.345, z: 0.155, r: 0.006 }); // футболка
      for (const x of [-1, 1]) b.tube([[x * 0.02, 0.545, -0.095], [x * 0.095, 0.545, -0.03], on(x * 0.098, 0.5, 0.012), on(x * 0.082, 0.42, 0.012), on(x * 0.052, 0.31, 0.012), on(x * 0.012, 0.18, 0.012), on(x * -0.004, 0.1, 0.01)], 0.026, P.cuff, { sx: 1.02 });
      b.cyl(0.169, 0.169, 0.05, 28, P.cuff, { y: 0.085, sz: 0.86 }).orb(0.032, P.cuff, { x: 0.035, y: 0.085, z: 0.145, sz: 0.8 }).box(0.034, 0.17, 0.014, P.cuff, { x: 0.058, y: 0.005, z: 0.152, rz: 0.2, r: 0.006 }).box(0.034, 0.14, 0.014, 0xe0cda6, { x: 0.018, y: 0.015, z: 0.154, rz: -0.12, r: 0.006 });
      if (!rocker) b.box(0.085, 0.075, 0.018, 0x7d2740, { x: -0.1, y: 0.2, z: 0.118, ry: -0.62, r: 0.008 }).box(0.09, 0.018, 0.022, P.cuff, { x: -0.1, y: 0.238, z: 0.12, ry: -0.62, r: 0.006 }).box(0.03, 0.09, 0.016, 0x23252b, { x: -0.105, y: 0.262, z: 0.121, ry: -0.62, rz: 0.12, r: 0.006 }).orb(0.007, 0xff5a4a, { x: -0.112, y: 0.294, z: 0.129, glow: 0.8 }); // карман с пультом
      b.cyl(0.066, 0.075, 0.1, 14, P.skin, { y: 0.56 });
    } else {
      b.lathe(prof([[0, -0.05], [0.17, -0.05], [0.245, -0.01], [0.285, 0.06], [0.302, 0.14], [0.3, 0.22], [0.275, 0.31], [0.238, 0.39], [0.2, 0.455], [0.14, 0.51], [0.09, 0.54], [0, 0.55]]), 36, P.sleeve, { z: 0.015, sz: 0.94, tint: stripes(36, 3, P.sleeve, P.cuff) });
      for (let i = 0; i < 4; i++) { const y = 0.06 + i * 0.105, r = [0.285, 0.302, 0.283, 0.243][i] * 0.94 + 0.02; b.cyl(0.02, 0.02, 0.012, 12, 0xf3d98a, { y, z: r, rx: PI / 2 }); }
      for (const x of [-1, 1]) b.box(0.12, 0.05, 0.075, P.cuff, { x: x * 0.075, y: 0.515, z: 0.105, rz: x * 0.5, rx: 0.65, ry: x * 0.25, r: 0.018 }); // воротник
      b.box(0.1, 0.09, 0.02, 0x3d6fa6, { x: 0.125, y: 0.345, z: 0.232, ry: 0.5, rx: -0.33, r: 0.01 }).box(0.104, 0.02, 0.024, P.cuff, { x: 0.122, y: 0.387, z: 0.222, ry: 0.5, rx: -0.33, r: 0.008 });
      b.cyl(0.09, 0.1, 0.09, 16, P.skin, { y: 0.55 });
    }
    mesh(b, J.body);

    // ---------- голова ----------
    J.head = joint(J.body, 0, L + 0.02, 0); b = make(); const wide = thief ? 0.98 : thin ? 0.91 : 1.1;
    b.orb(0.235, P.skin, { y: 0.2, sx: wide, sy: thin ? 1.06 : 1 }); if (thin) b.orb(0.17, P.skin, { y: 0.085, z: 0.03, sx: 0.97, sy: 0.96 }); else b.orb(0.17, thief ? P.skin : 0xe2a27c, { y: 0.095, z: 0.035, sx: thief ? 1.02 : 1.24, sy: 0.72 }); if (vest) b.orb(0.182, 0x33241f, { y: 0.072, z: 0.022, sx: 1.17, sy: 0.72 }).orb(0.07, 0xd89368, { y: 0.09, z: 0.178, sx: 1.25, sy: 0.6, sz: 0.55 }); // борода
    for (const x of [-1, 1]) b.orb(0.05, P.skin, { x: x * 0.232 * wide, y: 0.19, sx: 0.45, sz: 0.85 }).orb(0.028, BLUSH, { x: x * 0.243 * wide, y: 0.19, z: 0.008, sx: 0.3 }).orb(0.045, BLUSH, { x: x * 0.142 * wide, y: 0.137, z: 0.172, sx: 0.8, sy: 0.6, sz: 0.3, ry: x * 0.6 });
    if (thin) b.orb(0.04, 0xe8916c, { y: 0.158, z: 0.252, sx: 0.95, sy: 1.05, sz: 1.35 }); else b.orb(thief ? 0.041 : 0.06, thief ? 0xe79a74 : 0xe08a68, { y: 0.172, z: thief ? 0.24 : 0.25, sx: 1.05 });
    if (thief) {
      b.add(new T.SphereGeometry(0.2435, 32, 7, 0, PI * 2, 1.06, 0.74), 0x1c2030, { y: 0.2, sx: wide }); // маска
      b.orb(0.2, 0x4a2e1e, { y: 0.215, z: -0.055, sx: 1.12, sy: 0.9 }); for (let i = -2; i < 3; i++) b.orb(0.034, 0x4a2e1e, { x: i * 0.055, y: 0.075 - Math.abs(i) * -0.012, z: -0.2 + Math.abs(i) * 0.018, sy: 1.5 }); // волосы на затылке
      b.add(hemi(0.222), 0x2f354a, { y: 0.318, z: -0.012, sy: 1.02, sx: 1.03, rx: -0.1 }).cyl(0.23, 0.236, 0.082, 40, P.cuff, { y: 0.335, z: -0.012, rx: -0.1, sx: 1.01, tint: stripes(40, 2, 0xf08a2c, 0xd9741d) }).orb(0.03, 0x262b3d, { y: 0.545, z: -0.035, sy: 0.5 });
    } else if (rocker) { // длинные волосы, бандана
      const H = [0xe6c873, 0xf2da92, 0xc9a24e], fall = (ph, r, len, c, out, y0) => b.horn(r, len, 0.05, H[c % 3], { x: Math.sin(ph) * 0.2, y: y0, z: -0.03 + Math.cos(ph) * 0.2, ry: ph, rx: PI - out });
      b.orb(0.238, H[2], { y: 0.25, z: -0.04, sx: 0.97, sy: 1 }); for (let i = 0; i < 15; i++) { const ph = 1.02 + i * (PI * 2 - 2.04) / 14; fall(ph, 0.066, 0.52 + (i % 3) * 0.05, i, 0.1 + (i % 2) * 0.05, 0.3); } for (let i = 0; i < 10; i++) { const ph = 1.25 + i * (PI * 2 - 2.5) / 9; fall(ph, 0.075, 0.4 + (i % 2) * 0.05, i + 1, 0.22, 0.33); }
      for (let i = 0; i < 8; i++) b.horn(0.09, 0.2, -0.03, H[i % 3], { x: Math.sin(i * PI / 4) * 0.03, y: 0.43, z: -0.04 + Math.cos(i * PI / 4) * 0.03, ry: i * PI / 4, rx: 1.75 + (i % 2) * 0.12 }); b.add(new T.TorusGeometry(0.214, 0.036, 10, 40), 0xc4302b, { y: 0.315, z: -0.014, rx: PI / 2 - 0.12, sx: 1.03, sz: 1.35, tint: (x, y) => (Math.floor((Math.atan2(x, y) + 4) * 5) % 3 ? 0xc4302b : 0xf1e9d6) }).orb(0.045, 0xa82620, { y: 0.29, z: -0.25, sz: 0.7 });
      b.orb(0.04, H[2], { y: 0.0, z: 0.178, sy: 1.25, sz: 0.6 }); for (const x of [-1, 1]) b.pill(0.013, 0.07, H[2], { x: x * 0.05, y: 0.106, z: 0.214, rz: PI / 2 + x * 0.55, ry: x * 0.4 }).ring(0.02, 0.005, 0xe5c063, { x: x * 0.222, y: 0.135, z: 0.03, ry: 0.4 });
    } else if (thin) { // копна прядей: закрывает макушку, виски и затылок со всех сторон
      const H = P.hair, lock = (th, ph, r, len, bend, tilt, c, tw = 0) => b.horn(r, len, bend, H[c % 3], { x: Math.sin(ph) * Math.sin(th) * 0.212, y: 0.262 + Math.cos(th) * 0.2, z: -0.034 + Math.cos(ph) * Math.sin(th) * 0.212, ry: ph + tw, rx: tilt });
      b.orb(0.236, H[2], { y: 0.258, z: -0.036, sx: 0.965, sy: 0.985 }); for (const x of [-1, 1]) b.box(0.03, 0.09, 0.05, H[2], { x: x * 0.207, y: 0.2, z: 0.07, r: 0.012 });
      for (let i = 0; i < 9; i++) { const ph = 1.5 + i * (PI * 2 - 3) / 8; lock(1.6, ph, 0.082, 0.16, -0.012, 2.86, i + 2, 0.12); } // затылок
      for (let i = 0; i < 12; i++) { const ph = 0.78 + i * (PI * 2 - 1.56) / 11; lock(1.1, ph, 0.092, 0.2, -0.03, 2.46 + (i % 2) * 0.1, i, 0.22); }
      for (let i = 0; i < 10; i++) lock(0.62, i * PI / 5 + 0.2, 0.1, 0.2, -0.035, 2.02 + (i % 2) * 0.1, i + 1, 0.35);
      for (let i = 0; i < 6; i++) lock(0.16, i * PI / 3, 0.09, 0.18, -0.03, 1.6 + (i % 2) * 0.08, i, 0.5); // макушка
      for (let i = 0; i < 5; i++) lock(0.92, -0.62 + i * 0.3, 0.062, 0.17, -0.045, 1.98 + (i % 2) * 0.08, i + 1, 0.8); // чёлка набок
      if (dreamer) { b.add(new T.TorusGeometry(0.226, 0.013, 8, 40), 0x3a2f5a, { y: 0.325, z: -0.02, rx: PI / 2 - 0.16, sx: 0.98 }); for (const x of [-1, 1]) b.orb(0.075, 0x5a4a8a, { x: x * 0.068, y: 0.34, z: 0.178, sy: 0.72, sz: 0.4, rx: -0.4 }).add(new T.TorusGeometry(0.034, 0.006, 6, 16, PI), 0xf4e9c8, { x: x * 0.068, y: 0.338, z: 0.212, rx: -0.4, rz: PI }); } // маска для сна на лбу
      else if (owl) { // большие круглые очки, седые виски, короткая борода, фонарик на лбу
        for (const x of [-1, 1]) b.add(new T.TorusGeometry(0.09, 0.013, 8, 30), 0xe0a93a, { x: x * 0.093, y: 0.222, z: 0.238, ry: x * 0.17, glow: 0.12 }).box(0.012, 0.014, 0.2, 0xe0a93a, { x: x * 0.202, y: 0.232, z: 0.13, ry: x * -0.24, r: 0.004 }).box(0.034, 0.13, 0.09, 0x9a97a6, { x: x * 0.21, y: 0.17, z: 0.05, r: 0.014 });
        b.orb(0.16, 0x3a3542, { y: 0.062, z: 0.05, sx: 0.98, sy: 0.7, sz: 0.98 }).orb(0.075, P.skin, { y: 0.083, z: 0.166, sx: 1.05, sy: 0.55, sz: 0.55 }); for (const x of [-1, 1]) b.pill(0.02, 0.055, 0x3a3542, { x: x * 0.04, y: 0.112, z: 0.226, rz: PI / 2 + x * 0.35, ry: x * 0.35 }).orb(0.045, 0x9a97a6, { x: x * 0.105, y: 0.03, z: 0.13, sy: 1.1, sz: 0.7 });
      } else for (const x of [-1, 1]) { b.add(new T.TorusGeometry(0.079, 0.0125, 8, 28), 0x20242f, { x: x * 0.087, y: 0.222, z: 0.236, ry: x * 0.16 }).box(0.012, 0.016, 0.2, 0x20242f, { x: x * 0.196, y: 0.232, z: 0.13, ry: x * -0.24, r: 0.004 }); for (const [u, v] of [[0.03, 0], [0.052, 0.014], [0.05, -0.016]]) b.orb(0.0065, 0xcf7c4e, { x: x * (0.09 + u), y: 0.125 + v, z: 0.207 - u * 0.55 }); } if (!dreamer) b.box(0.034, 0.012, 0.014, owl ? 0xe0a93a : 0x20242f, { y: 0.232, z: 0.25, r: 0.004 }); // очки, веснушки
      if (!dreamer && !owl) b.horn(0.034, 0.075, 0.012, 0xb0531f, { y: 0.012, z: 0.172, rx: PI - 0.15 }).orb(0.03, 0xb0531f, { y: 0.004, z: 0.176, sy: 0.7, sz: 0.6 });
    } else if (gamer) { // лохматый ёжик, борода как у брата, гарнитура с микрофоном
      const H = P.hair; b.orb(0.24, H[2], { y: 0.262, z: -0.04, sx: 1.09, sy: 0.96 }); for (let r = 0; r < 3; r++) for (let i = 0; i < 9 - r * 2; i++) { const n = 9 - r * 2, ph = r ? i * PI * 2 / n + r * 0.4 : 1.1 + i * (PI * 2 - 2.2) / (n - 1), th = [1.15, 0.72, 0.25][r]; b.horn(0.075, 0.13, -0.02, H[(i + r) % 3], { x: Math.sin(ph) * Math.sin(th) * 0.225, y: 0.27 + Math.cos(th) * 0.19, z: -0.035 + Math.cos(ph) * Math.sin(th) * 0.205, ry: ph + 0.3, rx: [2.1, 1.35, 0.6][r] }); }
      for (let i = 0; i < 5; i++) b.horn(0.05, 0.12, -0.03, H[i % 3], { x: -0.12 + i * 0.06, y: 0.4, z: 0.13, ry: -0.5 + i * 0.25, rx: 1.75 + (i % 2) * 0.12 }); b.orb(0.18, 0x3a3542, { y: 0.07, z: 0.024, sx: 1.17, sy: 0.7 }).orb(0.07, P.skin, { y: 0.09, z: 0.178, sx: 1.25, sy: 0.55, sz: 0.55 }); for (const x of [-1, 1]) b.pill(0.024, 0.065, 0x3a3542, { x: x * 0.048, y: 0.12, z: 0.243, rz: PI / 2 + x * 0.35, ry: x * 0.35 });
      b.add(new T.TorusGeometry(0.284, 0.026, 9, 32, PI), 0x23262f, { y: 0.2, z: -0.015 }).add(new T.TorusGeometry(0.28, 0.014, 8, 26, PI * 0.5), 0x3fe0ff, { y: 0.226, z: -0.015, rz: PI * 0.25, glow: 0.7 }); for (const x of [-1, 1]) b.cyl(0.088, 0.094, 0.066, 22, 0x23262f, { x: x * 0.284, y: 0.19, z: -0.01, rz: PI / 2 }).cyl(0.058, 0.058, 0.074, 20, 0x3fe0ff, { x: x * 0.286, y: 0.19, z: -0.01, rz: PI / 2, glow: 0.8 }); b.tube([[0.29, 0.15, 0.03], [0.27, 0.07, 0.14], [0.17, 0.045, 0.235]], 0.009, 0x23262f).orb(0.024, 0x23262f, { x: 0.16, y: 0.045, z: 0.24 });
    } else if (vest) { // лысина, кудри по бокам
      const H = [0x33241f, 0x443029]; for (const x of [-1, 1]) for (let i = 0; i < 5; i++) b.orb(0.052, H[i % 2], { x: x * (0.232 - i * 0.012), y: 0.215 + Math.sin(i * 1.4) * 0.035, z: 0.02 - i * 0.052, sx: 0.7 }); for (let i = -2; i < 3; i++) b.orb(0.056, H[(i + 2) % 2], { x: i * 0.075, y: 0.2 + Math.abs(i) * 0.012, z: -0.225 + Math.abs(i) * 0.018, sz: 0.75 }); b.orb(0.05, 0xf4c8a4, { x: 0.075, y: 0.4, z: 0.075, sy: 0.35, sz: 0.6, rz: -0.35, rx: 0.5, glow: 0.12 });
      for (let i = 0; i < 4; i++) b.tube([[-0.13, 0.36, -0.03 - i * 0.022], [0, 0.445, -0.03 - i * 0.022], [0.13, 0.36, -0.03 - i * 0.022]], 0.0055, H[0]); // зачёс
      for (const x of [-1, 1]) b.pill(0.03, 0.07, 0x2b1d19, { x: x * 0.05, y: 0.12, z: 0.243, rz: PI / 2 + x * 0.4, ry: x * 0.35 });
    } else {
      b.add(hemi(0.236), 0xc4443c, { y: 0.29, sx: 1.08, sy: 0.72, rx: -0.12 });
      b.add(new T.TorusGeometry(0.214, 0.044, 12, 40), 0xddd6c8, { y: 0.318, z: -0.008, rx: PI / 2 - 0.1, sx: 1.07, sz: 0.95 }); // опушка колпака
      for (const x of [-1, 1]) { b.pill(0.034, 0.075, 0x553220, { x: x * 0.055, y: 0.118, z: 0.243, rz: PI / 2 + x * 0.32, ry: x * 0.35 }).orb(0.027, 0x553220, { x: x * 0.112, y: 0.096, z: 0.213 }).orb(0.018, 0x553220, { x: x * 0.133, y: 0.108, z: 0.2 }); } // усы
      for (const x of [-1, 1]) b.orb(0.06, 0x553220, { x: x * 0.225, y: 0.235, z: -0.06, sx: 0.5, sy: 1.1 });
    }
    mesh(b, J.head);
    const F = J.face, [ex, ey, ez, er] = P.eye;
    for (const [n, x] of [['L', 1], ['R', -1]]) {
      const e = F['eye' + n] = joint(J.head, x * ex, ey, ez); b = make().orb(er, 0xf7f7f4, { glow: thief ? 0.05 : 0.02 }).orb(er * 0.48, 0x1a1210, { x: -x * 0.01, z: er * 0.66, sz: 0.75 }).orb(er * 0.15, 0xffffff, { x: 0.016, y: 0.018, z: er * 1.0, glow: 0.08 }); mesh(b, e, false);
      const l = F['lid' + n] = joint(J.head, x * ex, ey, ez); mesh(make().add(hemi(er * 1.09), P.lid), l, false);
      const q = F['brow' + n] = joint(J.head, x * ex, ey + 0.092, thief ? 0.226 : 0.222); mesh(make().pill(thief ? 0.013 : 0.02, thief ? 0.07 : 0.082, P.brow, { rz: PI / 2, ry: x * 0.35 }), q, false);
    }
    F.mouth = joint(J.head, 0, thief ? 0.088 : thin ? 0.066 : 0.066, thief ? 0.196 : thin ? 0.186 : 0.226); mesh(make().orb(0.042, 0x5a1f22, { sz: 0.45 }).orb(0.026, 0xd46a68, { y: -0.018, z: 0.008, sz: 0.45, sy: 0.6 }), F.mouth, false);
    // то, что болтается на ходу: концы повязки или кисточка колпака
    if (thief) { J.tail = joint(J.head, 0, 0.25, -0.235); b = make().orb(0.034, P.cuff, { sz: 0.8 }); for (const x of [-1, 1]) b.box(0.056, 0.2, 0.018, x > 0 ? 0xf08a2c : 0xd9741d, { x: x * 0.045, y: -0.1, z: -0.02, rz: x * 0.32, r: 0.008 }); mesh(b, J.tail); }
    else if (rocker) { J.tail = joint(J.head, 0, 0.28, -0.26); b = make(); for (const x of [-1, 1]) b.box(0.06, 0.24, 0.016, x > 0 ? 0xc4302b : 0xa82620, { x: x * 0.05, y: -0.11, z: -0.02, rz: x * 0.3, r: 0.008 }); mesh(b, J.tail); }
    else if (thin) { J.tail = joint(J.head, 0, 0.46, -0.05); b = make().horn(0.045, 0.19, 0.09, P.hair[1], { ry: 0.5, rx: 0.75 }).horn(0.036, 0.15, 0.08, P.hair[0], { ry: -1.3, rx: 0.9 }); mesh(b, J.tail); }
    else if (!vest && !gamer) { J.tail = joint(J.head, 0.02, 0.44, -0.02); b = make(); for (let i = 0; i < 15; i++) { const u = i / 14; b.orb(0.15 - u * 0.108, i % 5 === 2 ? 0xb23a34 : 0xc4443c, { x: 0.02 + 0.25 * Math.sin(u * 1.55), y: 0.03 + 0.1 * Math.sin(u * 2.9) - 0.13 * u * u, z: -0.03 * u }); } b.orb(0.056, 0xddd6c8, { x: 0.285, y: -0.125, z: -0.03 }); mesh(b, J.tail); }

    // ---------- руки и ноги ----------
    const armLen = thin ? 0.262 : 0.23, leg = P.hip / 2, aw = P.aw || (thief ? 0.06 : 0.082), band = (n, every) => (thief || vest || gamer ? undefined : stripes(n, every, P.sleeve, dreamer ? 0xdcebf8 : thin ? P.robe[0] : P.cuff)), legs = thief || rocker || dreamer || gamer ? undefined : owl ? (x, y, z) => { const u = Math.floor((Math.atan2(x, z) / PI / 2 + 0.5) * 14 + 1e-4); return u % 4 === 0 ? 0xe2a63a : u % 4 === 2 ? 0x6d2c33 : P.leg; } : stripes(14, thin ? 3 : 4, P.leg, thin ? 0xb9c2dc : vest ? 0xf1eee4 : P.cuff);
    for (const [n, x] of [['L', 1], ['R', -1]]) {
      const s = J['arm' + n] = joint(J.body, x * P.sh, L * (thief ? 0.79 : 0.76), 0); b = make().orb(aw * 1.16, P.sleeve, { y: -0.005 }).cyl(aw * 1.12, aw, armLen, 14, P.sleeve, { y: -armLen / 2, tint: band(14, 4) }).orb(aw * 1.0, P.sleeve, { y: -armLen });
      mesh(b, s);
      const f = J['fore' + n] = joint(s, 0, -armLen, 0); b = make();
      if (thief) b.cyl(aw, aw * 0.86, armLen * 0.72, 14, P.sleeve, { y: -armLen * 0.36 }).cyl(aw * 0.98, aw * 1.0, 0.046, 16, P.cuff, { y: -armLen * 0.76, tint: stripes(16, 2, 0xf08a2c, 0xd9741d) });
      else if (dreamer) { b.cyl(aw * 1.02, aw * 1.3, armLen * 0.78, 16, P.sleeve, { y: -armLen * 0.39, tint: band(16, 4) }).cyl(aw * 1.34, aw * 1.34, 0.03, 18, P.cuff, { y: -armLen * 0.79 }).cyl(aw * 0.6, aw * 0.56, armLen * 0.3, 12, P.skin, { y: -armLen * 0.86 }); if (x > 0) { const y = -armLen - 0.1; b.orb(0.062, 0xb07a48, { y: y - 0.09, sy: 1.15, sz: 0.85 }).orb(0.054, 0xb98650, { y: y + 0.002 }).orb(0.026, 0xe0b982, { y: y - 0.008, z: 0.045 }).orb(0.009, 0x1a1210, { y, z: 0.069 }).orb(0.034, 0xe0b982, { y: y - 0.09, z: 0.036, sz: 0.5 }); for (const e of [-1, 1]) b.orb(0.022, 0xb07a48, { x: e * 0.042, y: y + 0.045, sz: 0.6 }).orb(0.008, 0x1a1210, { x: e * 0.022, y: y + 0.016, z: 0.047 }).orb(0.026, 0xa56f40, { x: e * 0.066, y: y - 0.06, sy: 1.5 }).orb(0.03, 0xa56f40, { x: e * 0.036, y: y - 0.165, sy: 1.3 }); } } // плюшевый медведь в левой руке
      else if (vest) b.cyl(aw * 0.92, aw * 0.72, armLen * 0.92, 14, P.skin, { y: -armLen * 0.45 }).cyl(aw * 0.86, aw * 0.84, 0.055, 16, 0xf1eee4, { y: -armLen * 0.78 }).cyl(aw * 0.87, aw * 0.86, 0.014, 16, 0xd9483c, { y: -armLen * 0.78 });
      else if (gamer) { b.cyl(aw, aw * 0.88, armLen * 0.74, 16, P.sleeve, { y: -armLen * 0.37 }).cyl(aw * 0.96, aw * 0.92, 0.05, 18, P.cuff, { y: -armLen * 0.78, tint: stripes(18, 2, P.cuff, 0x297f6e) }); if (x < 0) b.cyl(aw * 0.72, aw * 0.72, 0.03, 16, 0x1d1f28, { y: -armLen * 0.94 }).box(0.05, 0.045, 0.02, 0x3fe0ff, { y: -armLen * 0.94, z: aw * 0.74, r: 0.006, glow: 0.5 }); }
      else if (owl) { b.cyl(aw * 1.02, aw * 0.94, armLen * 0.76, 16, P.sleeve, { y: -armLen * 0.38, tint: band(16, 4) }).cyl(aw * 1.06, aw * 1.0, 0.055, 18, P.robe[1], { y: -armLen * 0.8, tint: stripes(18, 2, P.robe[0], P.robe[1]) }).add(new T.TorusGeometry(aw * 0.98, 0.012, 6, 20), 0xf1e9d6, { y: -armLen * 0.3, rx: PI / 2 }); }
      else if (thin) b.cyl(aw * 1.02, aw * 1.42, armLen * 0.66, 16, P.sleeve, { y: -armLen * 0.33, tint: band(16, 4) }).cyl(aw * 1.46, aw * 1.5, 0.05, 18, P.cuff, { y: -armLen * 0.7 }).cyl(aw * 0.62, aw * 0.56, armLen * 0.4, 12, P.skin, { y: -armLen * 0.82 });
      else b.cyl(aw * 1.16, aw * 1.2, 0.075, 16, P.cuff, { y: -0.03 }).cyl(aw * 0.9, aw * 0.7, armLen * 0.9, 14, P.skin, { y: -armLen * 0.45 });
      hand(b, P, -armLen, x, thief ? 1 : thin ? 1.08 : 1.42); mesh(b, f);
      const h = J['leg' + n] = joint(J.hips, x * 0.1 * w, 0, 0), lw = P.lw || (thief ? 0.084 : 0.118); b = make().orb(lw * 1.1, P.leg, { y: -0.01 }).cyl(lw * 1.08, lw * 0.92, leg, 14, P.leg, { y: -leg / 2, tint: legs }).orb(lw * 0.93, P.leg, { y: -leg });
      if (thin && !dreamer && !owl) b.cyl(0.098, 0.132, 0.23, 20, P.sleeve, { x: x * -0.012, y: -0.085, sz: 1.12, tint: band(20, 5) }).cyl(0.134, 0.136, 0.022, 20, P.robe[0], { x: x * -0.012, y: -0.2, sz: 1.12 }); // пола халата идёт за ногой
      if (thief) b.box(0.035, 0.1, 0.1, 0x353c52, { x: x * 0.082, y: -leg * 0.62, r: 0.014 }).box(0.04, 0.026, 0.106, 0x20253a, { x: x * 0.084, y: -leg * 0.46, r: 0.01 }); mesh(b, h);
      const k = J['shin' + n] = joint(h, 0, -leg, 0), sw = lw * 0.86; b = make().cyl(sw, sw * (thief || vest || dreamer ? 0.8 : 1.06), leg - 0.09, 14, vest ? P.skin : P.leg, { y: -(leg - 0.09) / 2, tint: vest ? undefined : legs });
      if (thief) { // кеды
        b.cyl(sw * 0.92, sw * 0.92, 0.04, 14, 0x1f2437, { y: -leg + 0.115 }).box(0.128, 0.035, 0.27, 0xf0ece0, { y: -leg + 0.018, z: 0.045, r: 0.016 }).orb(0.064, P.cuff, { y: -leg + 0.055, z: -0.012, sy: 0.95, sz: 1.15 }).orb(0.062, P.cuff, { y: -leg + 0.048, z: 0.085, sy: 0.72, sz: 1.35 }).orb(0.053, 0xf0ece0, { y: -leg + 0.04, z: 0.137, sy: 0.65, sz: 0.85 });
        for (let i = 0; i < 3; i++) b.box(0.06, 0.012, 0.014, 0xf0ece0, { y: -leg + 0.108 - i * 0.012, z: 0.045 + i * 0.03, rx: 0.4, r: 0.004 });
      } else if (rocker) { // казаки
        b.cyl(sw * 1.12, sw * 1.0, 0.16, 16, 0x6a2f2a, { y: -leg + 0.14 }).cyl(sw * 1.16, sw * 1.16, 0.02, 16, 0xe5c063, { y: -leg + 0.215 }).orb(0.07, 0x6a2f2a, { y: -leg + 0.055, z: 0.005, sy: 0.95, sz: 1.2 }).orb(0.058, 0x7a3a33, { y: -leg + 0.045, z: 0.1, sy: 0.7, sz: 1.6 }).orb(0.034, 0xe5c063, { y: -leg + 0.036, z: 0.172, sy: 0.7, sz: 1.2 }).box(0.125, 0.022, 0.26, 0x2a1512, { y: -leg + 0.013, z: 0.06, r: 0.01 }).box(0.09, 0.04, 0.07, 0x2a1512, { y: -leg + 0.02, z: -0.045, r: 0.01 }); for (let i = 0; i < 3; i++) b.box(0.014, 0.05, 0.008, 0xe5c063, { x: (i - 1) * 0.03, y: -leg + 0.15, z: sw * 1.08, rz: (i - 1) * 0.5, r: 0.003 });
      } else if (dreamer || vest || gamer) { // носки
        const c = dreamer ? 0xe98aa6 : gamer ? 0xffb23e : 0xf1eee4, c2 = dreamer ? 0xf6d0dc : gamer ? 0xf08a2c : 0xd9483c, k2 = vest || gamer ? 1.2 : 1, sock = (u, v) => (Math.floor(v * 60 + 40) % 2 ? c : c2); b.cyl(sw * 0.94, sw * 0.88, 0.15, 16, c, { y: -leg + 0.13, tint: sock }).cyl(sw * 1.02, sw * 1.02, 0.026, 16, c, { y: -leg + 0.2 }).orb(0.064 * k2, c, { y: -leg + 0.055, z: 0.0, sz: 1.15 }).orb(0.06 * k2, c, { y: -leg + 0.046, z: 0.085, sy: 0.72, sz: 1.5 }).orb(0.045 * k2, c2, { y: -leg + 0.04, z: 0.15, sy: 0.7, sz: 0.9 });
        if (vest || gamer) b.box(0.15, 0.026, 0.3, gamer ? 0x1d1f28 : 0x2f5f8a, { y: -leg + 0.012, z: 0.05, r: 0.011 }).box(0.156, 0.05, 0.075, gamer ? 0x2b2f3c : 0x3f7fb4, { y: -leg + 0.085, z: 0.085, rx: 0.2, r: 0.02 }); // шлёпанцы
      } else if (owl) { // тапки-совы
        b.cyl(sw * 1.18, sw * 1.18, 0.035, 14, 0xe2a63a, { y: -leg + 0.11 }).cyl(sw * 0.66, sw * 0.62, 0.06, 12, P.skin, { y: -leg + 0.08 }).orb(0.084, 0x8a6a4a, { y: -leg + 0.054, z: 0.068, sy: 0.76, sz: 1.5 }).box(0.146, 0.024, 0.29, 0x5a412c, { y: -leg + 0.012, z: 0.05, r: 0.011 }).orb(0.05, 0xe6d3ac, { y: -leg + 0.05, z: 0.135, sy: 0.8, sz: 0.9 }).horn(0.016, 0.035, 0, 0xe2a63a, { y: -leg + 0.075, z: 0.182, rx: 1.9 });
        for (const e of [-1, 1]) b.orb(0.027, 0xf6f6f0, { x: e * 0.03, y: -leg + 0.1, z: 0.142, sz: 0.7 }).orb(0.013, 0x1a1210, { x: e * 0.03, y: -leg + 0.103, z: 0.159 }).horn(0.02, 0.055, 0.0, 0x6d5136, { x: e * 0.05, y: -leg + 0.105, z: 0.09, rz: -e * 0.35 });
      } else if (thin) { // тапки-динозавры
        b.cyl(sw * 1.2, sw * 1.2, 0.035, 14, 0xb9c2dc, { y: -leg + 0.11 }).cyl(sw * 0.66, sw * 0.62, 0.06, 12, P.skin, { y: -leg + 0.08 }).orb(0.08, 0x4f9a5c, { y: -leg + 0.052, z: 0.068, sy: 0.74, sz: 1.52 }).box(0.142, 0.024, 0.29, 0x2f6a42, { y: -leg + 0.012, z: 0.05, r: 0.011 });
        for (let i = -1; i < 2; i++) b.horn(0.018, 0.04, 0, 0xf6efdc, { x: i * 0.042, y: -leg + 0.026, z: 0.172 - Math.abs(i) * 0.014, rx: 1.45 }); for (let i = 0; i < 3; i++) b.horn(0.022, 0.05, -0.012, 0xe9b949, { y: -leg + 0.1 - i * 0.008, z: 0.03 + i * 0.045, rx: 0.15 }); for (const e of [-1, 1]) b.orb(0.018, 0xf6f6f0, { x: e * 0.036, y: -leg + 0.098, z: 0.12 }).orb(0.009, 0x1a1210, { x: e * 0.038, y: -leg + 0.104, z: 0.134 });
      } else { // тапки-зайцы
        b.cyl(sw * 1.14, sw * 1.14, 0.04, 14, P.cuff, { y: -leg + 0.1 }).cyl(sw * 0.62, sw * 0.6, 0.06, 12, P.skin, { y: -leg + 0.075 }).orb(0.088, 0xd98a9c, { y: -leg + 0.055, z: 0.07, sy: 0.72, sz: 1.42 }).box(0.16, 0.026, 0.3, 0x9c5a6c, { y: -leg + 0.013, z: 0.045, r: 0.012 }).orb(0.017, 0xf4d9df, { y: -leg + 0.07, z: 0.19 });
        for (const e of [-1, 1]) b.pill(0.02, 0.07, 0xe9a5b4, { x: e * 0.036, y: -leg + 0.125, z: 0.065, rx: -0.75, rz: -e * 0.25 }).orb(0.011, 0x2a1a1e, { x: e * 0.035, y: -leg + 0.095, z: 0.165 });
      }
      mesh(b, k);
    }
    if (thief) { // мешок за спиной растёт вместе с добычей
      J.bag = joint(J.body, 0, L * 0.55, -0.2); b = make().orb(0.24, 0xb98d52, { z: -0.12, sy: 1.12 }).orb(0.13, 0xb08449, { x: 0.13, y: -0.1, z: -0.13 }).orb(0.12, 0xb08449, { x: -0.14, y: -0.06, z: -0.16 }).cyl(0.045, 0.12, 0.13, 14, 0xa67c45, { y: 0.27, z: -0.065, rx: 0.3 }).ring(0.056, 0.02, 0xe9e2d0, { y: 0.285, z: -0.06, rx: PI / 2 + 0.3 }).cyl(0.075, 0.045, 0.05, 12, 0xb98d52, { y: 0.335, z: -0.045, rx: 0.3 });
      b.box(0.16, 0.14, 0.02, 0x8f6a38, { y: 0.02, z: -0.355, rx: 0.1, r: 0.012 }); for (const [x, y] of [[-0.06, 0.07], [0.06, 0.07], [-0.06, -0.03], [0.06, -0.03]]) b.box(0.03, 0.01, 0.012, 0xe9e2d0, { x, y, z: -0.367, rz: 0.7, r: 0.003 }); mesh(b, J.bag);
      b = make().box(0.05, L * 0.95, 0.024, 0x6b4a26, { x: 0.02, y: 0.02, z: 0.368, rz: 0.75 }); const strap = mesh(b, J.body); J.bag.userData.strap = strap; strap.position.set(0, L * 0.45, -0.19);
    }
    if (rocker) { // наушники, пока сводит трек
      J.prop = joint(J.head, 0, 0.2, 0); b = make().add(new T.TorusGeometry(0.262, 0.022, 9, 30, PI), 0x23262f, { y: 0.03, z: -0.01 }); for (const x of [-1, 1]) b.cyl(0.082, 0.088, 0.06, 20, 0x23262f, { x: x * 0.262, y: 0.01, z: -0.01, rz: PI / 2 }).cyl(0.055, 0.055, 0.066, 18, 0xff5fae, { x: x * 0.264, y: 0.01, z: -0.01, rz: PI / 2, glow: 0.9 }); mesh(b, J.prop); J.prop.visible = false;
    } else if (kind === 'thin') { // миска попкорна на коленях, пока смотрит телевизор
      J.prop = joint(J.hips, 0, 0.135, 0.27); b = make().lathe(prof([[0, -0.06], [0.07, -0.06], [0.1, -0.02], [0.122, 0.04], [0.128, 0.045], [0.118, 0.045], [0.1, 0.01], [0, 0]]), 24, 0xd9483c, { tint: stripes(24, 2, 0xd9483c, 0xf4ecda) }); for (let i = 0; i < 17; i++) { const a = i * 2.4, r = 0.024 * Math.sqrt(i); b.orb(0.023 + (i % 3) * 0.003, i % 4 ? 0xfaf0cf : 0xf0d27c, { x: Math.sin(a) * r, y: 0.045 + 0.03 * (1 - r / 0.1) + (i % 2) * 0.006, z: Math.cos(a) * r }); } mesh(b, J.prop); J.prop.visible = false;
    }
    if (gamer) { // геймпад, пока играет
      J.prop = joint(J.hips, 0, 0.27, 0.45); J.prop.rotation.x = 0.45; b = make().box(0.2, 0.05, 0.11, 0xf1eee4, { r: 0.022 }).box(0.07, 0.012, 0.05, 0x23262f, { y: 0.024, r: 0.005 }); for (const x of [-1, 1]) b.pill(0.032, 0.06, 0xf1eee4, { x: x * 0.1, y: -0.004, z: 0.045, rx: PI / 2 - 0.2, rz: x * 0.25 }).cyl(0.018, 0.02, 0.03, 12, 0x23262f, { x: x * 0.045, y: 0.03, z: 0.032 }); for (let i = 0; i < 4; i++) b.orb(0.01, [0xff5f7e, 0x3fe0ff, 0xffd36b, 0x7fe08a][i], { x: 0.075 + Math.sin(i * PI / 2) * 0.02, y: 0.027, z: -0.015 + Math.cos(i * PI / 2) * 0.02, glow: 0.7 }); mesh(b, J.prop); J.prop.visible = false;
    }
    if (owl) { // кружка кофе в руке, пока он спокойно ходит по дому
      J.mug = joint(J.foreL, 0, -armLen - 0.03, 0.09); J.mug.rotation.x = 1.25; b = make().lathe(prof([[0, 0], [0.05, 0], [0.054, 0.012], [0.054, 0.12], [0.047, 0.12], [0.046, 0.02], [0, 0.02]]), 20, 0xe2a63a, { tint: (x, y) => (y > 0.045 && y < 0.075 ? 0xf1e9d6 : 0xe2a63a) }).cyl(0.045, 0.045, 0.006, 18, 0x4a2a1a, { y: 0.104 }).add(new T.TorusGeometry(0.032, 0.009, 7, 16), 0xe2a63a, { x: 0.06, y: 0.062 }); mesh(b, J.mug);
    }
    J.P = P; J.armLen = armLen; return J;
  }

  // Мимика: [веки 0 закрыты…1 открыты, наклон бровей (+ злость), подъём бровей, рот открыт, рот шире]
  const MOODS = { calm: [0.82, 0, 0, 0.12, 1], sleep: [0, -0.15, -0.1, 0.34, 0.7], angry: [0.66, 0.42, -0.35, 0.42, 1.25], shout: [1, 0.35, 0.5, 1.5, 1.2], swing: [0.55, 0.55, -0.6, 0.75, 1.4], hurt: [0.12, -0.45, 0.4, 0.95, 1.2], ko: [0.05, -0.35, 0.3, 0.7, 0.9], wary: [0.95, -0.12, 0.65, 0.22, 0.75], focus: [0.62, 0.2, -0.15, 0.12, 0.95], run: [0.92, 0.15, 0.2, 0.4, 1], happy: [0.5, -0.2, 0.55, 0.75, 1.35], smug: [0.88, 0.14, 0.35, 0.42, 1.35] };
  function face(A, mood, dt, look = 0) {
    const F = A.J.face; if (!F) return; const S = A.mood || (A.mood = MOODS.calm.slice()), G = MOODS[mood] || MOODS.calm, k = 1 - Math.exp(-16 * dt); for (let i = 0; i < 5; i++) S[i] += (G[i] - S[i]) * k;
    A.blink = (A.blink === undefined ? 1 + Math.random() * 3 : A.blink) - dt; if (A.blink < 0) A.blink = 2 + Math.random() * 3; const open = A.blink < 0.12 && mood !== 'sleep' ? 0 : S[0], breath = mood === 'sleep' ? 0.5 + 0.5 * Math.sin(performance.now() / 435) : 1;
    for (const [n, x] of [['L', 1], ['R', -1]]) { F['lid' + n].rotation.x = 1.5 - 2.2 * open; F['eye' + n].rotation.set(0.02, Math.max(-0.45, Math.min(0.45, look)), 0); const b = F['brow' + n]; b.rotation.z = x * S[1]; b.position.y = A.J.P.eye[1] + 0.092 + S[2] * 0.022 - S[1] * 0.012; }
    F.mouth.scale.set(S[4], Math.max(0.1, S[3] * breath), 1);
  }
  M.person = person; M.face = face; M.cushion = window.Kit.cushion;
})();
