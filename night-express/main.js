// «Ночной экспресс» в 3D. Один непрерывный мир: дорога → город → погоня → рассвет.
(function () {
  'use strict';
  const T = window.THREE, M = window.Models, $ = id => document.getElementById(id);
  const { min, max, abs, sin, cos, hypot, atan2, PI } = Math;
  const clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, ease = (rate, dt) => 1 - Math.exp(-rate * dt);
  const R = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
  const query = new URLSearchParams(location.search);
  // Модели, которых может ещё не быть: skin, bossHurt, dress, gear (договор в TASK_ASTRA_8.md). Ошибка в новой модели не роняет игру.
  const ask = (fn, ...a) => { try { return M[fn] ? M[fn](...a) || null : null; } catch (e) { console.error('Models.' + fn, a, e); return null; } };
  const Meta = window.Meta, { EN, L, lv } = Meta;
  const NIGHTS = 4;
  let lvl = Meta.level; // текущий рейс из Meta.LEVELS
  const bossNight = n => n % NIGHTS === 0, finale = () => !lvl.endless && S.night === NIGHTS;
  const nightOf = n => (lvl.endless ? L(`Ночь ${n}`, `Night ${n}`) : L(`Ночь ${n} из ${NIGHTS}`, `Night ${n} of ${NIGHTS}`));

  // ---------- Сцена и свет ----------
  const renderer = (() => {
    try { return new T.WebGLRenderer({ antialias: !window.Look, powerPreference: 'high-performance' }); } catch (e) { // браузер без 3D: честная надпись вместо пустого экрана
      document.body.innerHTML = `<p id="no3d" style="position:fixed;inset:0;display:grid;place-items:center;margin:0;padding:28px;font-size:20px;line-height:1.4;text-align:center">${L('В этом браузере нет 3D-графики. Обнови его или открой игру в другом браузере.', 'This browser has no 3D graphics. Update it or open the game in another browser.')}</p>`; throw e;
    }
  })(); renderer.debug.checkShaderErrors = query.has('nopause'); // проверка шейдеров нужна только в тестах, игрока она заставляет ждать
  document.body.prepend(renderer.domElement);
  const canvas = renderer.domElement;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.55;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(50, 1, 0.5, 420);
  scene.fog = new T.FogExp2('#24365a', 0.0165);
  const tones = o => { for (const k in o) o[k] = new T.Color(o[k]); return o; };
  const DAWN = tones({ top: '#4a6fa8', low: '#ffb37a', fog: '#d98f78', moon: '#ffd0a0', hemi: '#ffc9ad', ridge: '#a8707c' });
  // Местности. foes: сколько тварей, scrap: деталей из лавки, forge: лишние обыски кузницы.
  const LOC = {
    forest: { name: L('Тихий лес', 'Quiet Forest'), note: L('спокойная ночь', 'a calm night'), mark: '#7fd39a', dense: 0.0165, foes: 1, scrap: 1, forge: 0, ground: new T.Color('#56606a'),
      c: tones({ top: '#0b1426', low: '#2c3b52', fog: '#253246', moon: '#a9c4ff', hemi: '#7f97c4', ridge: '#1b2536' }) },
    snow: { name: L('Снежный перевал', 'Snow Pass'), note: L('больше модулей, но метель', 'more modules, but a blizzard'), mark: '#9fdcff', dense: 0.021, foes: 1.05, scrap: 1, forge: 1, ground: new T.Color('#a9bbd6'),
      c: tones({ top: '#141f33', low: '#4a5f7c', fog: '#3c4f69', moon: '#bcd3ff', hemi: '#8fa6cc', ridge: '#2f4058' }) },
    burn: { name: L('Гарь', 'The Burn'), note: L('деталей вдвое, но тварей больше', 'double scrap, but more beasts'), mark: '#ff8a4a', dense: 0.017, foes: 1.25, scrap: 2, forge: 0, ground: new T.Color('#5a4644'),
      c: tones({ top: '#170d12', low: '#5a2c22', fog: '#382326', moon: '#ffb894', hemi: '#a07a78', ridge: '#24161a' }), air: { color: '#ff8a45', x: 1.5, y: 1.8, z: 0 } },
    swamp: { name: L('Топи', 'The Marsh'), note: L('больше угля, но туман', 'more coal, but thick fog'), mark: '#7dffb0', dense: 0.023, foes: 1.05, scrap: 1, forge: 0, coal: 1, ground: new T.Color('#46584a'),
      c: tones({ top: '#081512', low: '#2c4438', fog: '#1e352f', moon: '#b4e0c8', hemi: '#6f9a86', ridge: '#152621' }), air: { color: '#9dff8a', x: 0.4, y: 0.25, z: 0.3 } },
    dead: { name: L('Мёртвый край', 'Dead Lands'), note: L('модулей и деталей больше, тварей намного больше', 'more modules and scrap, far more beasts'), mark: '#d08aff', dense: 0.017, foes: 1.35, scrap: 2, forge: 1, ground: new T.Color('#4d4360'),
      c: tones({ top: '#110a1e', low: '#432b57', fog: '#2a1d3a', moon: '#cdb0ff', hemi: '#8872a8', ridge: '#1c1329' }), air: { color: '#c79aff', x: 2, y: -1.2, z: 1 } },
  };
  LOC.snow.air = { color: '#f2f8ff', x: 5, y: -5.5, z: 2.5 };
  const hemi = new T.HemisphereLight('#7f97c4', '#2a2730', 1.75);
  const moon = new T.DirectionalLight('#a9c4ff', 3.3);
  moon.castShadow = true;
  moon.shadow.mapSize.set(1536, 1536);
  Object.assign(moon.shadow.camera, { left: -34, right: 34, top: 30, bottom: -30, near: 1, far: 110 });
  moon.shadow.bias = -0.0012; moon.shadow.normalBias = 0.05;
  scene.add(hemi, moon, moon.target);

  const Arts = window.Arts, paper = Arts ? Arts.atlas : null; // общий лист краски: у старых моделей без развёртки берётся белый угол
  const solidMat = new T.MeshLambertMaterial({ vertexColors: true, map: paper });
  const glowMat = new T.MeshBasicMaterial({ vertexColors: true, fog: false, map: paper });
  if (Arts) { Arts.rich(solidMat); Arts.rich(glowMat, false); }
  if (Arts) { canvas.style.opacity = 0; canvas.style.transition = 'opacity .5s'; Arts.ready.then(() => { canvas.style.opacity = 1; }); }
  const trainGlow = glowMat.clone(); // окна поезда гаснут отдельно от городских
  const mesh = (geo, mat, shadow = true) => { const o = new T.Mesh(geo, mat); o.castShadow = shadow && mat === solidMat; o.receiveShadow = mat === solidMat; return o; };
  function model(def, shadow) {
    const g = new T.Group();
    g.add(mesh(def.solid, solidMat, shadow));
    if (def.glow) g.add(mesh(def.glow, glowMat));
    g.def = def;
    return g;
  }
  const haloTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    return new T.CanvasTexture(c);
  })();
  function halo(color, size, opacity = 0.6) {
    const s = new T.Sprite(new T.SpriteMaterial({ map: haloTex, color, transparent: true, opacity, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
    s.scale.setScalar(size);
    return s;
  }

  // Небо
  const scenery = window.Scenery(T, scene, haloTex), skyMat = scenery.skyMat;
  const sky = new T.Group();
  sky.add(new T.Mesh(new T.SphereGeometry(300, 20, 12), skyMat));
  const starGeo = new T.BufferGeometry();
  starGeo.setAttribute('position', new T.BufferAttribute(new Float32Array(Array.from({ length: 420 }, () => { const a = R(PI * 2), h = R(0.08, 1), r = Math.sqrt(1 - h * h); return [cos(a) * r * 280, h * 280, sin(a) * r * 280]; }).flat()), 3));
  const starMat = new T.PointsMaterial({ color: '#cfe0ff', size: 1.7, sizeAttenuation: false, transparent: true, fog: false });
  sky.add(new T.Points(starGeo, starMat));
  const moonDisc = halo('#dcebff', 78, 0.9), moonCore = new T.Mesh(new T.CircleGeometry(11, 28), new T.MeshBasicMaterial({ color: '#f2f7ff', fog: false }));
  moonDisc.position.set(-120, 92, -225); moonCore.position.copy(moonDisc.position).multiplyScalar(0.92); moonCore.lookAt(0, 0, 0); // ближе ореола: иначе плоскости пересекаются и поперёк луны идёт полоса
  sky.add(moonDisc, moonCore);
  // Горы на горизонте
  const ridgeMat = { color: new T.Color('#1b2536') }; sky.add(...scenery.sky);
  scene.add(sky);

  const ground = new T.Mesh(new T.PlaneGeometry(420, 420).rotateX(-PI / 2), scenery.ground);
  ground.receiveShadow = true;
  const bed = new T.Mesh(new T.BoxGeometry(420, 0.24, 3.6), scenery.bed);
  bed.receiveShadow = true;
  const railMat = new T.MeshLambertMaterial({ color: '#5c697c', emissive: '#0c121c' });
  const rails = [1.05, -1.05].map(z => { const r = new T.Mesh(new T.BoxGeometry(420, 0.14, 0.13), railMat); r.position.set(0, 0.24, z); return r; });
  scene.add(ground, bed, ...rails);

  // ---------- Бесконечный пейзаж: предметы переносятся вперёд, когда остаются позади ----------
  const TOWN_AT = 190;
  let townX = TOWN_AT;
  // Место, где дикой природы нет: город и развилка с порталами.
  const zone = {}; // сюда look.js кладёт свою проверку: где стоит большое здание местности
  const inTown = (x, z) => trip.zone(x, z) || yard.zone(x, z) || lurk.zone(x, z) || (abs(x - townX) < 33 && z < -1 && z > -31) || (fork && x > fork.x - 6 && x < fork.x + 95 && z < 14 && z > -27) || (hill.on && (hill.rotation.y ? hill.position.x - x : x - hill.position.x) > -1.5 && abs(x - hill.position.x) < 42 && abs(z + 5) < 44) || (zone.wild && zone.wild(x, z));
  const tmpM = new T.Matrix4(), tmpM2 = new T.Matrix4(), tmpQ = new T.Quaternion(), tmpV = new T.Vector3(), tmpS = new T.Vector3(), tmpE = new T.Euler(), tmpC = new T.Color();
  const put = (im, i, x, y, z, ry, sx, sy = sx, sz = sx) => { tmpM.compose(tmpV.set(x, y, z), tmpQ.setFromEuler(tmpE.set(0, ry, 0)), tmpS.set(sx, sy, sz)); im.setMatrixAt(i, tmpM); };
  const lens = new T.Frustum(), ball = new T.Sphere();
  class Belt {
    static keep = 1; static shade = true;
    constructor(def, count, len, place, shadow, loc) {
      this.len = len; this.loc = loc;
      this.items = Array.from({ length: count }, (_, i) => ({ ...place(i), at: NaN }));
      this.meshes = [[def.solid, def.mat || solidMat], [def.glow, glowMat]].filter(p => p[0]).map(([geo, mat]) => { const im = new T.InstancedMesh(geo, mat, count); im.castShadow = !!shadow && mat !== glowMat; im.receiveShadow = mat !== glowMat; im.frustumCulled = false; if (geo.light) im.both = [geo, geo.light]; scene.add(im); return im; });
      // Дикая природа: рисуем только то, что попадает в кадр, а тени только у ближних к поезду
      if (loc) { this.near = 0; for (const im of this.meshes) { let all = 0; im.instanceMatrix.setUsage(T.DynamicDrawUsage); im.onBeforeShadow = () => { all = im.count; im.count = this.near; }; im.onAfterShadow = () => { im.count = all; }; } }
    }
    cull(cx) {
      let n = 0; this.near = 0; const [first] = this.meshes, a = first.instanceMatrix.array, keep = this.items.length > 20 ? Belt.keep : 1; // на слабой графике часть кустов и деревьев не ставим
      for (let pass = 0; pass < 2; pass++) for (const o of this.items) {
        if (pass && o.shown !== 1) continue;
        if (keep < 1) { if (o.lot === undefined) o.lot = (this.items.indexOf(o) * 0.618) % 1; if (o.lot > keep) continue; }
        if (!pass) { const y = o.z < -34 || abs(o.at - cx) > 44; ball.center.set(o.at, 5 * o.s, o.z); ball.radius = 9 * o.s; o.shown = o.dead || !lens.intersectsSphere(ball) ? 2 : y ? 1 : 0; if (o.shown) continue; }
        a.set(o.m, n * 16); n++; if (!pass) this.near = n;
      }
      if (this.small && !Belt.shade) this.near = 0;
      if (first.both) first.geometry = first.both[Belt.shade ? 0 : 1];
      for (const im of this.meshes) { if (im !== first) im.instanceMatrix.array.set(a.subarray(0, n * 16)); im.count = n; im.instanceMatrix.needsUpdate = true; }
    }
    hide(yes) { this.off = yes; }
    update(cx, force) {
      const on = !this.off && (!this.loc || this.loc === S.loc);
      for (const im of this.meshes) im.visible = on;
      if (!on) return;
      let dirty = false;
      this.items.forEach((o, i) => {
        const x = o.x + Math.round((cx - o.x) / this.len) * this.len;
        if (x === o.at && !force) return;
        o.at = x; dirty = true;
        const s = (o.wild && inTown(x, o.z)) || (o.z ? trip.hole(x) : trip.gone(x)) ? 0.0001 : o.s;
        if (this.loc) { o.dead = s < 0.001; tmpM.compose(tmpV.set(x, o.y || 0, o.z), tmpQ.setFromEuler(tmpE.set(0, o.r || 0, 0)), tmpS.set(s, s * (o.h || 1), s)); (o.m = o.m || new Float32Array(16)).set(tmpM.elements); return; }
        for (const im of this.meshes) put(im, i, x, o.y || 0, o.z, o.r || 0, s, s * (o.h || 1), s);
      });
      if (this.loc) return this.cull(cx);
      if (dirty) for (const im of this.meshes) im.instanceMatrix.needsUpdate = true;
    }
  }
  // Со стороны камеры (z > 0) высокое стоит дальше, чтобы не загораживать поезд.
  const wildZ = (near, far, front = near) => { const k = Math.pow(R(), 1.5); return R() < 0.62 ? -(near + k * (far - near)) : front + k * max(4, far - front); };
  const sleeper = window.Kit.make().box(0.42, 0.16, 3, '#5d4438', {}).build();
  const grass = window.Kit.make().cone(0.09, 0.7, 3, '#5c8088', { rz: 0.25 }).cone(0.09, 0.9, 3, '#4b6d78', { x: 0.16, rz: -0.12 }).cone(0.08, 0.6, 3, '#6b929a', { z: 0.16, rx: 0.3 }).build();
  const eyes = window.Kit.make().box(0.05, 0.08, 0.13, '#ff9a2e', { z: 0.17, rx: 0.35 }).box(0.05, 0.08, 0.13, '#ff9a2e', { z: -0.17, rx: -0.35 }).build();
  const belts = [
    new Belt(Arts && Arts.has('sleeper') ? Arts.still('sleeper') : { solid: sleeper }, 160, 160, i => ({ x: i, y: 0.13, z: 0, s: 1 })),
    ...Object.keys(LOC).flatMap(loc => {
      const n = loc === 'forest' ? { tree: M.prop('pine'), snag: M.prop('dead'), rock: M.prop('rock') } : ['snow', 'burn'].includes(loc) ? M.nature(loc) : M.wilds(loc), nature = Arts ? Arts.wood(loc, n) : n;
      return [
        ...(nature.trees || [{ ...nature.tree, share: 1 }]).map(t => new Belt(t, Math.round((['forest', 'snow'].includes(loc) ? 230 : 170) * t.share), 190, () => ({ x: R(190), z: wildZ(9, 72, 30), s: R(0.8, 1.7), h: R(0.9, 1.25), r: R(6), wild: 1 }), true, loc)),
        ...(nature.snags || [{ ...nature.snag, share: 1 }]).map(t => new Belt(t, Math.round(46 * t.share), 190, () => ({ x: R(190), z: wildZ(6, 34, 27), s: R(0.8, 1.4), r: R(6), wild: 1 }), true, loc)),
        new Belt(nature.rock, 60, 190, () => ({ x: R(190), z: wildZ(4.6, 46), s: R(0.4, 1.4), r: R(6), wild: 1 }), true, loc),
      ];
    }),
    new Belt({ solid: grass }, 420, 130, () => ({ x: R(130), z: wildZ(2.6, 26), s: R(0.7, 1.5), r: R(6) })),
    new Belt(M.prop('lamp'), 6, 180, i => ({ x: i * 30, z: 3.4, s: 1, r: PI / 2, wild: 0 }), true),
    new Belt({ solid: grass, glow: eyes }, 26, 190, () => ({ x: R(190), y: R(0.7, 1.3), z: -R(11, 34), s: R(0.8, 1.3), r: R(-0.6, 0.6) - PI / 2, wild: 1 })),
  ];

  // Снег на перевале, искры на гари
  const AIR = 520, airBase = Array.from({ length: AIR }, () => [R(80), R(30), R(70), R(0.6, 1.4)]), airGeo = new T.BufferGeometry();
  airGeo.setAttribute('position', new T.BufferAttribute(new Float32Array(AIR * 3), 3));
  const airMat = new T.PointsMaterial({ map: haloTex, size: 0.42, transparent: true, opacity: 0.85, depthWrite: false, fog: false }), air = new T.Points(airGeo, airMat);
  air.frustumCulled = false; scene.add(air);
  function drawAir() {
    const w = LOC[S.loc].air;
    air.visible = !!w && dawn < 0.9 && S.twist !== 'storm';
    if (!air.visible) return;
    const a = airGeo.attributes.position.array, wrap = (v, c, w) => c + ((((v - c) % w) + w * 1.5) % w) - w / 2;
    airMat.color.set(w.color); airMat.opacity = 0.85 * (1 - dawn);
    airBase.forEach(([x, y, z, k], i) => {
      const t = clock * k;
      a[i * 3] = wrap(x - t * w.x, camera.position.x + 6, 80);
      a[i * 3 + 1] = (((y + t * w.y) % 30) + 30) % 30;
      a[i * 3 + 2] = wrap(z + t * w.z + sin(t * 2 + i) * 0.7, camera.position.z - 14, 70);
    });
    airGeo.attributes.position.needsUpdate = true;
  }

  // ---------- Поезд ----------
  const LEN = 7.6, CARS = 4;
  const train = { x: 0, v: 14, group: new T.Group(), cars: [], wheels: [], shake: 0, slide: Array(CARS).fill(0) };
  scene.add(train.group);
  const wheelGeo = new Map();
  // o.car: номер вагона (у паровоза нет). По нему вагон прячется, пока не куплен, и подкатывает при покупке.
  function addCar(def, x, idx) {
    const car = model(def); for (const o of car.children) if (o.material === glowMat) o.material = trainGlow; car.position.x = x; car.car = idx; train.group.add(car); train.cars.push(car);
    for (const w of def.wheels) {
      if (!wheelGeo.has(w.r)) wheelGeo.set(w.r, M.wheel(w.r));
      const o = mesh(wheelGeo.get(w.r), solidMat); o.position.set(x + w.x, w.y + 0.3, w.z); o.r = w.r; o.car = idx; train.group.add(o); train.wheels.push(o);
    }
    car.position.y = 0.3;
    return car;
  }
  const loco = addCar(M.loco(), 0);
  // Тяги колёс появятся, когда loco() вернёт rod (геометрия), rods (точки) и crank (радиус кривошипа).
  const rods = (loco.def.rods || []).map(p => { const o = mesh(loco.def.rod, solidMat); o.position.set(p.x, p.y + 0.3, p.z); o.base = p; train.group.add(o); return o; });
  const CAR_X = Array.from({ length: CARS }, (_, i) => -10.8 - LEN * i);
  const wagons = CAR_X.map((x, i) => addCar(M.wagon(i % 3), x, i));
  const tail = () => 14.8 + LEN * (S.wagons - 1), room = () => S.wagons * 2; // S.wagons: сколько вагонов сейчас, сами вагоны в S.cars (cars.js)
  // Броня: до третьей ступени листы на вагонах меняются, дальше золотая отделка. Паровоз одевается вместе с вагонами.
  const armorCache = {}, armorDef = n => armorCache[n] || (armorCache[n] = M.upgrade('armor', n));
  function showArmor(lvl) {
    const n = min(3, lvl), own = M.workshop, extra = (key, make) => armorCache[key] || (armorCache[key] = make());
    for (const w of wagons) {
      for (const k of ['armor', 'trim']) { if (w[k]) w.remove(w[k]); w[k] = null; }
      if (lvl) w.add(w.armor = model(armorDef(n))); if (lvl > 3) w.add(w.trim = model(extra('trim' + min(7, lvl), () => own.wagonTrim(min(7, lvl)))));
    }
    if (loco.armor) loco.remove(loco.armor); loco.armor = null; if (lvl) loco.add(loco.armor = model(extra('loco' + min(4, lvl), () => own.locoArmor(min(4, lvl)))));
  }
  // Покупки из депо видно на поезде и машинисте: начало, середина, максимум
  const GEAR = { hull: () => [loco], tender: () => [loco], quiet: () => [loco], stash: () => wagons, rifle: () => [hero.obj.children[0]], hands: () => [hero.obj.children[0]] }, gearDefs = {}, worn = {};
  function wearGear() {
    for (const u of Meta.UPS) {
      const on = GEAR[u.id], tier = Math.ceil(lv(u.id) / u.max * 3); if (!on || (worn[u.id] && worn[u.id].tier === tier)) continue;
      if (worn[u.id]) for (const o of worn[u.id].list) o.parent.remove(o);
      const key = u.id + tier, def = tier ? gearDefs[key] || (gearDefs[key] = ask('gear', u.id, tier)) : null;
      worn[u.id] = { tier, list: def ? on().map(to => { const o = model(def); for (const c of o.children) if (c.material === glowMat) c.material = trainGlow; to.add(o); return o; }) : [] };
    }
  }
  const ROOF = wagons[0].def.roof + 0.3;
  // Трофеи на перилах кабины: по маске за каждого побеждённого сильного босса
  const prizes = {};
  function hangTrophies() {
    Meta.save.hard.slice(0, 5).forEach((won, i) => { if (!won || prizes[i]) return; const d = ask('trophy', i); if (!d) return; const o = prizes[i] = model(d); if (Arts && Arts.has('trophy0')) { o.position.set(-7.0 + i * 0.56, 2.25, 1.52); o.scale.setScalar(0.78); } else o.position.set(-7.05 + i * 0.63, 4.28, 1.38); loco.add(o); });
  }
  // Побитый паровоз: ниже половины из-под кабины валит дым, ниже четверти пламя. Вагоны показывают свои раны сами (cars.js).
  function wear(dt) {
    const k = S.hull / S.max; if (!dt || k > 0.5 || mode === 'menu' || mode === 'end') return;
    const wind = mode === 'chase' ? -9 : 0, x = train.x + R(-7, -4.6), z = track(x);
    if (R() < dt * (k < 0.25 ? 7 : 4)) puff(x, 3.2, z - 0.9, { vx: train.v * 0.4, vy: R(1.6, 2.8), vz: wind + R(-0.5, 0.5), a: 0.35, b: 1.7, life: 1.2, color: '#38343f' });
    if (k < 0.25 && R() < dt * 11) puff(x, R(1.6, 2.6), z + 1.5, { spark: true, color: R() < 0.5 ? '#ff8a3a' : '#ffc45a', a: 0.5, b: 0.06, life: 0.5, vx: train.v * 0.8, vy: R(1.8, 3.2) });
  }
  const stackGlow = halo('#ff6a20', 5, 0); stackGlow.position.set(loco.def.chimney[0], loco.def.chimney[1] + 0.7, 0); train.group.add(stackGlow);
  const lampPos = loco.def.lamp;
  const head = new T.SpotLight('#ffe2a8', 900, 70, 0.42, 0.7, 1.6);
  head.position.set(lampPos[0] + 0.3, lampPos[1] + 0.3, 0); head.target.position.set(30, 0.5, 0);
  const lampHalo = halo('#ffdf9e', 5.4, 0.85), lampAt = lampHalo.position.set(lampPos[0] + 0.3, lampPos[1] + 0.3, 0).clone();
  /* Ореол плоский. Спереди подвигаем его к камере, иначе морда паровоза режет его пополам: часть светлая, часть чёрная */
  const aimHalo = () => { train.group.updateWorldMatrix(true, false); train.group.worldToLocal(tmpV.copy(camera.position)).sub(lampAt); const far = tmpV.length(), off = min(far * 0.5, 2.8 * clamp(tmpV.x / far * 2 + 0.6, 0, 1)); lampHalo.position.copy(lampAt).addScaledVector(tmpV, off / far); lampHalo.scale.setScalar(5.4 * (far - off) / far); };
  const beam = new T.Mesh(new T.ConeGeometry(5.4, 26, 20, 1, true).rotateZ(PI / 2).translate(13, 0, 0), new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { k: { value: 0.2 } },
    vertexShader: 'varying float d, e; void main(){ d = position.x / 26.; vec4 v = modelViewMatrix * vec4(position,1.); e = abs(dot(normalize(normalMatrix * normal), normalize(v.xyz))); gl_Position = projectionMatrix * v; }',
    fragmentShader: 'uniform float k; varying float d, e; void main(){ gl_FragColor = vec4(1., .82, .5, k * 1.5 * pow(e, 1.6) * pow(1. - d, 1.7) * smoothstep(0., .03, d)); }',
  }));
  beam.position.set(lampPos[0] - 0.3, lampPos[1] + 0.3, 0); beam.rotation.z = -0.07;
  const warm = [new T.PointLight('#ff9d4a', 60, 17, 1.7), new T.PointLight('#ff9d4a', 60, 17, 1.7)];
  warm[0].position.set(-9, 3, 4.2); warm[1].position.set(-21, 3, -4.2);
  train.group.add(head, head.target, lampHalo, beam, ...warm);

  // ---------- Модули на крышах ----------
  const SLOTS = CAR_X.flatMap(x => [x + 1.7, x - 1.7]);
  const MODS = { gun: { dmg: 0.8, rate: 0.3 }, mortar: { dmg: 3.2, rate: 1.5 }, tesla: { dmg: 1.1, rate: 0.85 } };
  const NAMES = { gun: L('Пулемёт', 'Gatling'), mortar: L('Мортира', 'Mortar'), tesla: L('Разряд', 'Tesla') };
  let slots = Array(SLOTS.length).fill(null);
  const vacant = firm => slots.findIndex((s, i) => !s && i < room() && !(firm && S.cars[i >> 1].loose)), freeSlot = () => { const i = vacant(true); return i < 0 ? vacant() : i; }, armed = () => slots.filter(Boolean).length;
  const pads = SLOTS.map(x => { const p = new T.Mesh(new T.RingGeometry(0.72, 0.86, 24).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: '#ffd483', transparent: true, opacity: 0.35, depthWrite: false })); p.position.set(x, ROOF + 0.04, 0); train.group.add(p); return p; });
  const modCache = {};
  function setModule(i, type, lvl) {
    if (slots[i]) train.group.remove(slots[i].obj);
    slots[i] = null;
    if (!type) return;
    const def = modCache[type + lvl] || (modCache[type + lvl] = M.module(type, lvl));
    const obj = model(def); obj.isModule = true; obj.position.set(SLOTS[i], ROOF, 0); obj.rotation.y = PI; train.group.add(obj);
    slots[i] = { type, lvl, obj, side: i % 2 ? -1.7 : 1.7, cd: R(0.5), kick: 0, grow: 0 };
  }
  // Пушка переезжает на другое место вместе со льдом и поломкой
  function moveModule(from, to) {
    const a = slots[from], b = slots[to]; slots[to] = a; slots[from] = b;
    for (const [m, i] of [[a, to], [b, from]]) if (m) { m.obj.position.set(SLOTS[i], ROOF, 0); m.side = i % 2 ? -1.7 : 1.7; }
  }
  // Вагон i выпал из состава: его пушки забирает cars.js, остальные сдвигаются вперёд
  function dropSlots(i) { const gone = slots.splice(2 * i, 2); slots.push(null, null); return gone; }
  function shifted(i) {
    const at = k => (k === undefined || k < 2 * i ? k : k < 2 * i + 2 ? undefined : k - 2);
    drag = null; lords.shift(i); nights.shift(i); for (const b of S.bolts) if (b.slot !== undefined) { const to = at(b.slot); if (to === undefined) { b.k = 1; b.slot = 99; } else b.slot = to; }
    for (const f of foes) { if (f.perch !== undefined) { f.perch = at(f.perch); if (f.perch === undefined) f.on = false; } if (f.plot === 'cable') { const to = at(f.slot); if (to === undefined) f.hp = 0; else f.slot = to; } }
  }

  // ---------- Город ----------
  const town = new T.Group(); scene.add(town);
  // icon: что лежит внутри, крутится над дверью.
  const HOUSES = [
    { id: 'coal', left: 3, icon: 'coal' }, { id: 'shop', left: 2, icon: 'scrap' }, { id: 'forge', left: 2, icon: 'crate' }, { id: 'depot', left: 2, icon: 'crate' },
  ];
  // Четыре планировки: каждую ночь дома стоят по-другому
  const LAYOUTS = [[[-17, -13], [-5.5, -20], [7, -19.5], [18, -12.5]], [[-19, -19.5], [-7.5, -15], [6.5, -21], [18.5, -16]], [[-18.5, -12.5], [-9, -23], [8.5, -23], [19, -13]], [[-16, -21.5], [-4.6, -14.5], [10, -15.5], [21, -21.5]]], PLANS = [[0, 1, 2, 3], [3, 2, 1, 0], [0, 2, 1, 3], [3, 1, 2, 0]]; // какой дом на каком месте
  const lootDef = { coal: M.loot('coal'), scrap: M.loot('scrap'), crate: M.loot('crate') };
  const ringMat = new T.MeshBasicMaterial({ color: '#ffc46b', transparent: true, opacity: 0.8, depthWrite: false, side: T.DoubleSide });
  for (const h of HOUSES) {
    h.obj = model(M.building(h.id));
    h.glowMesh = h.obj.children[1]; h.glowMesh.material = glowMat.clone();
    h.mark = model(lootDef[h.icon], false); h.mark.scale.setScalar(1.7);
    h.markHalo = halo('#ffd08a', 3.2, 0.55); h.halo = halo('#ffa850', 8, 0.5);
    town.add(h.obj, h.mark, h.markHalo, h.halo);
  }
  function layTown(plan) {
    PLANS[plan % PLANS.length].forEach((who, i) => {
      const h = HOUSES[who]; [h.x, h.z] = LAYOUTS[plan % LAYOUTS.length][i];
      h.dx = h.x; h.dz = h.z + h.obj.def.door;
      h.obj.position.set(h.x, 0, h.z); h.mark.position.set(h.dx, 4, h.dz - 0.4); h.halo.position.set(h.dx, 1.8, h.dz - 1);
    });
  }
  // Дом присыпан тем, что вокруг: снег, копоть, мох, лиловый налёт. Объёмную накладку даёт Models.dress.
  function dressTown(loc) {
    for (const h of HOUSES) {
      h.looks = h.looks || {}; const def = h.obj.def;
      const look = h.looks[loc] || (h.looks[loc] = Arts && Arts.weather && def.footprint ? { solid: Arts.weather(def.solid, loc), over: null } : { solid: loc === 'forest' ? def.solid : (ask('weather', def, loc) || def).solid, over: loc === 'forest' ? null : ask('dress', h.id, loc) });
      if (look.over && !look.obj) look.obj = model(look.over);
      h.obj.children[0].geometry = look.solid; if (h.over) h.obj.remove(h.over); h.over = look.obj || null; if (h.over) h.obj.add(h.over);
    }
  }
  const townLights = [[-11, -9], [1, -13], [12, -9]].map(([x, z]) => { const l = new T.PointLight('#ffab5c', 85, 20, 1.6); l.position.set(x, 4.2, z); town.add(l); const p = model(M.prop('lamp')); p.position.set(x - 0.7, 0, z); const s = halo('#ffc77d', 5, 0.7); s.position.set(x, 3, z); town.add(p, s); return l; });
  const fences = [];
  for (const [x, z, r] of [[-25, -9, 0.3], [-26, -16, 1.4], [-12, -25, 0], [0.5, -26, 0], [13, -25, 0.1], [26, -17, 1.6], [25, -8, -0.3], [-10.5, -14, 0.9], [12.3, -14.5, -0.8]]) { const f = model(M.prop('fence')); f.position.set(x, 0, z); f.rotation.y = r; town.add(f); fences.push(f); }
  if (Arts && Arts.has('platform')) for (let i = 0; i < 5; i++) { const p = model(Arts.still('platform')); p.position.set(-14 + i * 6, 0, -3.1); p.scale.z = 0.65; if (i % 2) p.rotation.y = PI; town.add(p); }
  else { const platform = mesh(window.Kit.make().box(30, 0.3, 2.2, '#6b5148', { y: 0.15 }).box(30.1, 0.1, 0.2, '#d8814a', { y: 0.32, z: 1.05 }).build(), solidMat); platform.position.set(-2, 0, -3.1); town.add(platform); }
  const barrels = [[-11.6, -11], [-0.4, -10.6], [5, -11], [15, -17.5], [-13, -18.5], [23.5, -7], [-23.5, -7]].map(([x, z]) => { const obj = model(M.prop('barrel')); obj.position.set(x, 0, z); town.add(obj); return { x, z, obj, whole: true }; });
  // Утварь по краям города: колодец, телега, дрова, ящики, указатель; на болоте и в мёртвом краю ещё и могилы. Обойти можно, пройти сквозь нельзя
  const clutter = !Arts ? [] : [['well', -27.5, -20, 0.4, 2, 2], ['cart_small', -28, -5.4, 0.5, 2.6, 1.8], ['woodpile', 27.6, -20.5, 1.4, 1.2, 2.2], ['crates', 28.2, -5.6, 0.3, 1.8, 1.4], ['sign', 27, -10.6, -0.7, 0.6, 0.6], ['crates', -27.4, -12.8, 1.9, 1.4, 1.8], ...[[-24, -29.2], [-20.8, -28.6], [-15.4, -29.4], [21.4, -29], [24.6, -28.4]].map(([x, z], i) => ['grave', x, z, -PI / 2 + (i % 3 - 1) * 0.25, 1.2, 0.8])]
    .filter(c => Arts.has(c[0])).map(([n, x, z, r, w, d]) => { const obj = model(Arts.still(n)); obj.position.set(x, 0, z); obj.rotation.y = r; town.add(obj); return { n, x, z, w, d, obj }; });
  const cabRing = new T.Mesh(new T.RingGeometry(1.25, 1.5, 32).rotateX(-PI / 2), ringMat.clone()); cabRing.position.set(7.2, 0.4, -3.3); town.add(cabRing);
  // Вход в кабину: ступени, два фонаря, раскрытая дверь, кочегар машет. Свет загорается, когда угля хватает
  const porch = Arts && Arts.has('cabporch') ? model(Arts.still('cabporch')) : null, porchPool = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: haloTex, color: '#ffa64a', transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, fog: false })), porchMan = porch && Arts.has('p_stoker') ? Arts.person('p_stoker') : null, porchHalos = [];
  if (porch) {
    porch.position.set(7.2, 0, -3.3); porch.children[1].material = new T.MeshBasicMaterial({ color: '#000', vertexColors: true, map: solidMat.map, fog: false }); porchPool.position.set(7.2, 0.36, -3.9); porchPool.scale.set(7.5, 1, 6.5); town.add(porch, porchPool);
    for (const k of [-1, 1]) { const h = halo('#ffb45a', 2.6, 0); h.position.set(7.2 + k * 1.12, 2.2, -3.4); porchHalos.push(h); town.add(h); }
    if (porchMan) { porchMan.position.set(9.5, 0.3, -3.1); porchMan.rotation.y = PI / 2 + 0.35; town.add(porchMan); }
  }
  let porchOn = 0;
  function lightPorch(on, dt, near) {
    if (!porch) return false; porchOn = lerp(porchOn, on ? 1 : 0, ease(3, dt)); const k = porchOn, beat = 0.5 + 0.5 * sin(clock * 3.2);
    porch.children[1].material.color.setScalar(0.1 + 1.0 * k); porchPool.material.opacity = k * (0.42 + beat * 0.2 + (near ? 0.15 : 0)); porchPool.scale.set(7.5 + beat * 0.5, 1, 6.5 + beat * 0.5); for (const h of porchHalos) h.material.opacity = k * (0.5 + beat * 0.15);
    if (porchMan) { porchMan.clip = on ? 'wave' : 'idle'; porchMan.rotation.y = PI / 2 + (on ? 0.25 : 0.7); } if (on && Math.random() < dt * 4) puff(townX + 7.2 + (Math.random() < 0.5 ? -0.8 : 0.8), 0.5, -2, { a: 0.2, b: 0.9, life: 0.8, vy: 0.5, vz: -0.8, color: '#c8b8a4' }); return true;
  }
  const STOP = 13; // нос поезда относительно центра города

  // ---------- Герой ----------
  function puppet(def) {
    if (def.live) return Arts.person(def.live);
    const g = model(def); g.limbs = def.limbs.map(l => { const o = mesh(def.limb, solidMat); o.position.set(l.x, l.y, l.z); g.add(o); return { o, l }; });
    return g;
  }
  // Машинист мастерской: движения вместо качания ног; children[0] держит то, что у него в руках
  function driver() {
    const g = new T.Group(), hands = new T.Group(), p = new Arts.Pack('driver', 1); g.add(hands, p.o); p.show(1); g.limbs = []; g.live = p; g.hands = hands; hands.matrixAutoUpdate = false; return g;
  }
  const hero = { obj: Arts && Arts.has('driver') ? driver() : puppet(M.hero()), x: 0, z: 0, vx: 0, vz: 0, rot: PI / 2, hp: 5, cd: 0, walk: 0, safe: 0, pack: [] };
  scene.add(hero.obj);
  const heroLight = new T.PointLight('#ffcf8a', 26, 12, 1.5); scene.add(heroLight);
  const progress = new T.Mesh(new T.RingGeometry(0.95, 1.2, 48).rotateX(-PI / 2), ringMat); scene.add(progress);
  const aimRing = new T.Mesh(new T.RingGeometry(0.8, 0.95, 24).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: '#ff6a5c', transparent: true, opacity: 0.9, depthTest: false })); scene.add(aimRing);

  // ---------- Твари: части рисуются пачками ----------
  const FOE = {
    walker: { hp: 2.9, run: 3.5, rel: 4.2, dmg: 1.6, r: 0.6, step: 8, h: 1.3 },
    runner: { hp: 1.9, run: 5.5, rel: 8, dmg: 1.2, r: 0.7, step: 13, h: 0.9 },
    brute: { hp: 21, run: 2.8, rel: 3.2, dmg: 5, r: 1.2, step: 5, h: 2.4 },
    // Особые твари рейсов 2-5: плевун морозит модули, подрывник взрывается, летун садится на модуль, шаман прикрывает стаю.
    spitter: { hp: 4.6, run: 3.3, rel: 5.5, dmg: 0, r: 0.7, step: 8, h: 1.4 },
    bomber: { hp: 3.4, run: 4.6, rel: 8.5, dmg: 0, r: 0.75, step: 13, h: 1 },
    flyer: { hp: 2.3, run: 5.2, rel: 9.5, dmg: 1, r: 0.6, step: 12, h: 0.3 },
    shaman: { hp: 9, run: 2.6, rel: 5, dmg: 0, r: 0.7, step: 5, h: 1.8 },
    boss: { hp: 1600, run: 0, rel: 9, dmg: 0, r: 2.6, step: 4.4, h: 3.8 },
  };
  const TYPES = Object.keys(FOE);
  const TOUGH = [1, 2.2, 3.15, 5.4], WARM = 1.6, DUEL = { calm: 2.6, wave: 0.55 }; // DUEL: в ночь вожака толпа реже и слабее
  // Запас здоровья тварей: ночь × рейс. WARM: первая ночь со второго рейса, поезд уже прокачан. В бесконечном рейсе после 4-й ночи растёт на 36% за ночь.
  const tough = n => (n === 1 && Meta.index ? WARM : TOUGH[min(n, NIGHTS) - 1]) * lvl.power * Math.pow(1.36, max(0, n - NIGHTS));
  const bossHp = n => lvl.bossHp * Math.pow(1.36, max(0, n - NIGHTS)) * (S.hard ? lvl.strong || 2 : 1);
  const bossPay = hard => (lvl.endless ? 60 : 110) * (hard ? 2 : 1), bossSize = f => (S.hard ? 1.2 : 1), lord = () => Meta.LEVELS[lordAt].boss, bossName = () => lord().name + (S.hard ? ' ×2' : '');
  // Последний босс умирает дважды: lie, сколько лежит, up, за сколько встаёт; hp, доля здоровья второй жизни у обычного и сильного; mend, до какой прочности команда подлатает побитый поезд, пока он лежит (не больше +20%).
  const RISE = { lie: 3.1, up: 0.75, hp: [0.6, 0.45], mend: 0.5 };
  const CAP = 64;
  const drawnBy = ({ def, body, eyes, limb }) => ({ def, body, eyes, limb });
  function drawKit(def, CAP) {
    const f = { def }, inst = (geo, mat, n) => { const im = new T.InstancedMesh(geo, mat, n); im.frustumCulled = false; im.castShadow = mat === solidMat; im.instanceMatrix.setUsage(T.DynamicDrawUsage); im.count = 0; scene.add(im); return im; };
    f.def.cap = CAP; f.body = inst(f.def.solid, solidMat, CAP); f.eyes = inst(f.def.glow, glowMat, CAP); f.limb = inst(f.def.limb, solidMat, CAP * f.def.limbs.length);
    for (let i = 0; i < CAP; i++) f.body.setColorAt(i, tmpC.set('#fff'));
    for (let i = 0; i < CAP * f.def.limbs.length; i++) f.limb.setColorAt(i, tmpC);
    return f;
  }
  for (const [type, f] of Object.entries(FOE)) if (type !== 'boss') Object.assign(f, drawKit(['walker', 'runner', 'brute'].includes(type) ? M.foe(type) : M.beast(type), CAP));
  // У каждого рейса своя шкура стаи, если Models.skin её дал. В бесконечном шкура по местности. Перекраска рейса к новой шкуре не применяется.
  const plain = Object.fromEntries(TYPES.filter(t => t !== 'boss').map(t => [t, { ...drawnBy(FOE[t]), own: false }])), COATS = ['forest', 'snow', 'burn', 'swamp', 'dead'], coats = [plain];
  const hide = k => { if (k) k.body.count = k.eyes.count = k.limb.count = 0; };
  // Живые модели мастерской (arts.js): одна порода на все рейсы, оттенок шкуры и цвет глаз меняются по рейсу
  const LIVE = { walker: 'stray', runner: 'runner', brute: 'brute', spitter: 'spitter', bomber: 'bomber', flyer: 'flyer', shaman: 'shaman' };
  const PELT = [[2.1, 2, 2.05], [2.1, 2.6, 3.2], [2.8, 1.7, 1.45], [1.6, 2.4, 1.6], [2.3, 1.7, 3]], EYES = ['#ff8a1c', '#8fe6ff', '#ff4a1c', '#a8ff5a', '#d27aff'];
  const herd = (n, cap) => { const p = new Arts.Pack(n, cap); p.def = { cap, limbs: [] }; scene.add(p.o); return p; };
  if (Arts) for (const [t, n] of Object.entries(LIVE)) if (Arts.has(n)) { const p = herd(n, CAP); FOE[t].live = p; if (['walker', 'runner', 'brute'].includes(t)) p.eyes.material = p.look = p.glare(new T.MeshBasicMaterial({ fog: false })); }
  let coat = 0;
  function wearSkins() {
    const r = lvl.endless ? COATS.indexOf(S.loc) : Meta.index; for (const t in LIVE) { const p = FOE[t].live; if (p) { FOE[t].pelt = PELT[r]; if (p.look) p.look.color.set(EYES[r]); } }
    if (r === coat) return; coat = r;
    if (!coats[r]) coats[r] = Object.fromEntries(Object.keys(plain).map(t => { const def = FOE[t].live ? null : ask('skin', r, t); return [t, def ? { ...drawKit(def, CAP), own: true } : plain[t]]; }));
    for (const t in plain) { hide(FOE[t]); Object.assign(FOE[t], coats[r][t]); }
  }
  // У каждого рейса свой босс (bosses.js), в бесконечном они сменяются по кругу. Вожак рисуется вместе со стаей, wolf[1]: он же после половины здоровья.
  const wolf = [drawKit(M.boss(0), 2)]; Object.assign(FOE.boss, wolf[0]); if (Arts && Arts.has('boss1')) { FOE.boss.live = herd('boss1', 2); FOE.boss.pelt = [1.25, 1.2, 1.2]; }
  let lordAt = 0;
  const LAIR = ['forest', 'snow', 'burn', 'swamp', 'dead']; // чья земля: в ночь босса тоннель выводит сюда
  function castBoss(night) {
    lords.cast(lordAt = lvl.endless ? (Math.ceil(night / NIGHTS) - 1) % 5 : Meta.index);
    if (wolf[1] === undefined) { const def = ask('bossHurt', 0); wolf[1] = def ? drawKit(def, 2) : null; }
    for (const k of wolf) hide(k); Object.assign(FOE.boss, wolf[0]);
  }
  let foes = [];
  const GOLD = [17, 10, 1.2], goldHalo = halo('#ffb52e', 9, 1); goldHalo.material.depthTest = false; scene.add(goldHalo);
  const PLOT = { brake: [6, 1.1, 0.7], cable: [0.6, 3.2, 6.5] }, tailLamp = halo('#ff3b2e', 10, 1), plotHalo = { brake: halo('#ff6a3a', 7, 1), cable: halo('#4ad8ff', 7, 1) }; scene.add(tailLamp); for (const h of Object.values(plotHalo)) { h.material.depthTest = false; scene.add(h); }
  function spawn(type, x, z) {
    if (foes.length >= CAP) return null;
    const f = { type, x, z, y: 0, hp: type === 'boss' ? bossHp(S.night) : FOE[type].hp * tough(S.night), ph: R(6), rot: 0, flash: 0, slow: 0, born: 0, cling: 0, off: cars.aim(), side: z < 0 ? -1 : 1, v: R(0.85, 1.15) * nights.run };
    foes.push(f);
    return f;
  }
  const sizeOf = f => (f.type === 'boss' ? bossSize(f) : f.gold ? 1.7 : f.big || 1), tintOf = f => (f.type === 'boss' ? [1, 1, 1] : f.gold ? GOLD : f.plot ? PLOT[f.plot] : FOE[f.type].live ? FOE[f.type].pelt || PELT[0] : FOE[f.type].own ? [1, 1, 1] : lvl.tint);

  // ---------- Гибель: тело кувыркается, остаётся позади поезда и рассыпается дымом. На бой не влияет. ----------
  let fallen = [], impact = null; // impact: взрыв, который сейчас раскидывает стаю
  function knock(f) {
    const d = FOE[f.type], huge = f.type === 'boss', s = sizeOf(f), heavy = f.type === 'brute', raid = mode === 'raid', from = impact || (raid ? hero : { x: f.x + 0.6, z: 0 });
    const dx = f.x - from.x, dz = f.z - from.z, k = hypot(dx, dz) || 1, power = (impact ? 7 : raid ? 5 : 3) * (heavy ? 0.5 : 1);
    if (fallen.length > 25) fallen.splice(max(0, fallen.findIndex(b => !b.huge)), 1); // тело босса не вытесняем: он может встать
    fallen.push({ type: f.type, torn: f.torn, huge, heavy, rise: f.rise, s, mid: d.h * 0.7, x: f.x, y: f.y + d.h * 0.7 * s, z: f.z, floor: d.r * 0.55 * s, rot: f.rot, tilt: 0, roll: 0, ph: f.ph, t: 0, tint: tintOf(f), side: f.z < 0 ? -1 : 1,
      life: f.rise ? 99 : huge ? 3.1 : heavy ? 1.35 : R(0.95, 1.25), vx: dx / k * power + (raid ? 0 : train.v * R(0.5, 0.72)), vz: dz / k * power * R(0.6, 1.2), vy: huge ? 0 : (impact ? R(7, 10) : R(3, 5.5)) * (heavy ? 0.55 : 1), spin: (raid ? 1 : -1) * R(5, 10) * (heavy ? 0.45 : 1), flat: raid && !impact, landed: false }); if (look) look.fell(fallen[fallen.length - 1]);
  }
  function moveFallen(dt) {
    for (const b of fallen) {
      b.t += dt; if (b.huge) { toppleBoss(b, dt); continue; } if (look && look.fall(b, dt)) continue;
      b.vy -= 21 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.tilt += b.spin * dt; if (b.flat) b.tilt = min(b.tilt, 1.65);
      if (b.y < b.floor) {
        b.y = b.floor; const slow = ease(3.4, dt); b.vx = lerp(b.vx, 0, slow); b.vz = lerp(b.vz, 0, slow); b.spin = lerp(b.spin, 0, slow);
        if (!b.landed) { burst(b.x, 0.2, b.z, b.heavy ? 6 : 2, { a: b.heavy ? 0.6 : 0.3, b: b.heavy ? 1.9 : 0.9, color: '#55627e', vx: b.vx * 0.5 }, 2); if (b.heavy) { shake = max(shake, 0.25); play('crash'); } }
        b.landed = true; b.vy = b.vy < -4 ? -b.vy * 0.36 : 0;
      }
      if (!b.gone && b.life - b.t < 0.35) { b.gone = true; burst(b.x, b.y, b.z, b.heavy ? 9 : 4, { color: '#4a3c6e', a: 0.55 * b.s, b: 0.1, g: -2, vx: b.vx }, 2); burst(b.x, b.y, b.z, 3, { spark: true, color: '#ff6a7c', a: 0.16, b: 0.03, g: -3, vx: b.vx }, 2); }
    }
    fallen = fallen.filter(b => { if (b.t < b.life) return true; if (b.huge) lords.over(); return false; });
  }
  // Босс падает не сразу: отстаёт, шатается, по телу идут взрывы, потом валится на рельсы за хвостом. Поезд уходит.
  function toppleBoss(b, dt) {
    const up = b.rise ? clamp((b.t - RISE.lie) / RISE.up, 0, 1) : 0; if (lords.topple(b, dt, up * up * (3 - 2 * up))) { if (b.rise) wake(b, dt, up); return; }
    const fall = clamp((b.t - 1.05) / 0.5, 0, 1), down = fall * fall * (1 - up * up * (3 - 2 * up)); b.vx = b.landed ? lerp(b.vx, up ? train.v : 7, ease(1.6, dt)) : lerp(b.vx, clamp(train.v + (train.x - tail() - 7 - b.x) * 2.2, 1, 24), ease(6, dt)); b.x += b.vx * dt; b.z = lerp(b.z, b.side * 1.6, ease(2.4, dt));
    b.tilt = sin(b.t * 13) * 0.12 * (1 - fall) + (b.landed && b.rise ? sin(b.t * 47) * 0.05 * clamp((b.t - RISE.lie + 0.7) / 0.7, 0, 1) : 0); b.roll = b.side * down * 1.45; b.y = lerp(b.mid * b.s, b.floor * 1.5, down);
    if ((b.next = (b.next || 0) - dt) <= 0 && b.t < (b.rise ? 1.9 : 2.5)) {
      b.next = R(0.16, 0.3); const x = b.x + R(-2.6, 2.6) * b.s, y = b.y + R(-1, 1.6) * b.s, z = b.z + R(-1.3, 1.3); boom(x, y + 1, z, 330, '#ff9a5a'); play('explode'); shake = max(shake, 0.42);
      burst(x, y, z, 7, { spark: true, color: '#ff9a4a', a: 0.6, b: 0.06, g: 6, vx: b.vx }, 7); burst(x, y, z, 3, { color: '#4a3c6e', a: 0.8, b: 1.7, vx: b.vx * 0.7 }, 3);
    }
    if (fall === 1 && !b.landed) { b.landed = true; shake = 1.2; play('ram'); burst(b.x, 0.3, b.z, 22, { a: 0.9, b: 3, color: '#55627e', life: 1.1, vx: b.vx * 0.6 }, 9); }
    if (b.rise) wake(b, dt, up); else if (b.landed && R() < dt * 30) puff(b.x + R(-2, 2), 0.3, b.z + R(-1, 1), { a: 0.5, b: 1.9, color: '#55627e', vx: b.vx * 0.5 });
    if (!b.gone && b.life - b.t < 0.5) { b.gone = true; shake = 1; play('explode'); boom(b.x, 4, b.z, 620, '#ff6a7c'); burst(b.x, 2, b.z, 34, { color: '#4a3c6e', a: 1.8, b: 0.1, g: -1, vx: b.vx }, 8); burst(b.x, 2, b.z, 44, { spark: true, color: '#ff8a5c', a: 0.5, b: 0.05, g: 5, vx: b.vx }, 12); }
  }
  // Перед тем как встать: глаза моргают, мгла стекается в тело, полоска здоровья наполняется.
  function wake(b, dt, up) {
    const k = clamp((b.t - RISE.lie + 1) / 1, 0, 1); b.eyes = up || (k && sin(b.t * 23) + sin(b.t * 37) > 0.9 - k); b.glow = k; if (!k) return;
    for (let i = R() < dt * 90 * k ? 2 : 0; i--;) { const a = R(6.28), r = R(5, 9), life = R(0.4, 0.6); puff(b.x + cos(a) * r, b.y + R(-1, 4), b.z + sin(a) * r, { vx: b.vx - cos(a) * r / life, vz: -sin(a) * r / life, vy: R(-1, 1), life, ...(R() < 0.4 ? { spark: true, color: '#ff3f6e', a: 0.3, b: 0.08 } : { color: '#2a2148', a: 1.5, b: 0.3 }) }); }
    if (!b.woke) { b.woke = true; voice('bossWake', 'gnaw'); } shake = max(shake, 0.12 + 0.3 * up);
    if (up && !b.stood) { b.stood = true; $('noise').style.opacity = 1; play('ram'); } S.refill = up;
  }
  // Половина здоровья позади: рёв, искры, дым из ран, и модель сменяется на битую.
  function tear(f) {
    f.torn = true; if (!lordAt && wolf[1]) { hide(FOE.boss); Object.assign(FOE.boss, wolf[1]); } lords.tear();
    voice('bossHurt', 'boss'); shake = max(shake, 0.9); slowmo = min(slowmo, 0.4); boom(f.x, 5, f.z, 420, '#ff7a4a'); big(L(`${lord().name} ранен!`, `${lord().name} is wounded!`), '#ffc46b');
    burst(f.x, 4, f.z, 26, { spark: true, color: '#ff9a4a', a: 0.45, b: 0.05, g: 8, vx: train.v * 0.8 }, 9); burst(f.x, 4, f.z, 8, { color: '#4a3c6e', a: 0.8, b: 2, vx: train.v * 0.6 }, 4);
  }
  const lordHalo = halo('#ff2456', 17, 0); lordHalo.renderOrder = 5; scene.add(lordHalo);
  function drawFoes() {
    const lord = S.boss && S.boss.risen && S.boss.hp > 0 ? S.boss : fallen.find(b => b.glow); lordHalo.visible = !!lord; if (lord) { lordHalo.position.set(lord.x - 1, 4, lord.z); lordHalo.material.opacity = lord.rise ? lord.glow * (0.6 + sin(clock * 21) * 0.25) : 0.42 + sin(clock * 9) * 0.1; }
    const gold = foes.find(f => f.gold && f.hp > 0), tail2 = foes.find(f => f.plot && f.hp > 0); if (tail2) { tailLamp.position.set(train.x - tail() - 0.4, 3.2, 0); tailLamp.material.opacity = sin(clock * 11) > 0 ? 1 : 0.15; } tailLamp.visible = !!tail2; for (const [plot, h] of Object.entries(plotHalo)) { const f = foes.find(f => f.plot === plot && f.hp > 0); h.visible = !!f; if (f) h.position.set(f.x, f.y + 1.4, f.z); } goldHalo.visible = !!gold; if (gold) goldHalo.position.set(gold.x, 1.6, gold.z);
    const n = Object.fromEntries(TYPES.map(t => [t, 0])); let c1 = 1;
    const limbs = (d, i, ph, amp) => d.def.limbs.forEach((l, k) => {
      const turnBy = (l.rest || 0) + sin(ph + l.ph) * l.amp * amp;
      (l.axis === 'x' ? tmpM2.makeRotationX(turnBy) : tmpM2.makeRotationZ(turnBy)).setPosition(l.x, l.y, l.z).premultiply(tmpM);
      const j = i * d.def.limbs.length + k; d.limb.setMatrixAt(j, tmpM2); d.limb.setColorAt(j, tmpC);
    });
    for (const f of foes) {
      const huge = f.type === 'boss', d = FOE[f.type], i = n[f.type]; if (i >= d.def.cap || (huge && lords.rig)) continue; n[f.type]++;
      const s = min(1, f.born * 2.2) * sizeOf(f), [tr, tg, tb] = tintOf(f), hit = (f.hit || 0) * (huge ? 0.25 : 1);
      const lean = (f.cling > 0 ? 0.5 : 0) + hit * 0.34;
      if (d.live) {
        const L = d.live, hurt = huge && f.torn ? 'T' : ''; if (huge && f.act !== f.wasAct) { f.wasAct = f.act; if (f.act === 'aim') f.actAt = clock; }
        const roars = huge && clock - (f.actAt || -9) < L.clips.roar[1] / 20, act = roars ? 'roar' + hurt : !huge && f.cling > 0 ? 'hit' : 'run' + hurt, len = L.clips[act][1] / 20, turnOf = roars ? clock - f.actAt : act === 'hit' ? (f.ph / 14 % 1) * len : f.ph / (PI * 2) * len;
        tmpM.compose(tmpV.set(f.x, f.y, f.z), tmpQ.setFromEuler(tmpE.set(0, f.rot, hit * 0.4, 'YXZ')), tmpS.set(s * (1 - hit * 0.14), s * (1 + hit * 0.12), s));
        const c = f.flash > 0 ? 7 : 1; tmpC.setRGB(c * tr, c * tg, (f.slow > 0 ? c * 3 : c) * tb); L.set(i, tmpM, act, turnOf, tmpC); continue;
      }
      tmpM.compose(tmpV.set(f.x, f.y + abs(sin(f.ph)) * 0.12, f.z), tmpQ.setFromEuler(tmpE.set(0, f.rot, lean + sin(f.ph) * 0.06, 'YXZ')), tmpS.set(s * (1 - hit * 0.14), s * (1 + hit * 0.12), s));
      d.body.setMatrixAt(i, tmpM); d.eyes.setMatrixAt(i, tmpM);
      const c = f.flash > 0 ? 9 : 1.9; // светлее окраски модели, чтобы твари не терялись под деревьями
      tmpC.setRGB(c * tr, c * tg, (f.slow > 0 ? c * 3 : c) * tb); d.body.setColorAt(i, tmpC);
      limbs(d, i, f.ph, 1);
    }
    for (const b of fallen) {
      const d = FOE[b.type], i = n[b.type]; if (i >= d.def.cap || (b.huge && lords.rig)) continue; n[b.type]++; if (look && d.live && look.corpse(b, d.live, i)) continue;
      const left = clamp((b.life - b.t) / (b.huge ? 0.5 : 0.35), 0, 1), [tr, tg, tb] = b.tint, c = b.t < 0.06 ? 9 : b.rise && b.landed ? lerp(0.6, 1.9, b.glow || 0) : lerp(0.7, 1.7, left);
      tmpM.compose(tmpV.set(b.x, b.y, b.z), tmpQ.setFromEuler(tmpE.set(b.roll, b.rot, b.tilt, 'YXZ')), tmpS.setScalar(b.s * (0.15 + 0.85 * left))).multiply(tmpM2.makeTranslation(0, -b.mid, 0));
      if (!d.live) { d.body.setMatrixAt(i, tmpM); tmpC.setRGB(c * tr, c * tg, c * tb); d.body.setColorAt(i, tmpC); }
      if (!d.live) limbs(d, i, b.ph + b.t * (b.huge ? 7 : 22), b.landed && b.rise ? (b.glow || 0) * 0.5 : max(0.2, 1 - b.t));
      if (d.live) {
        const L = d.live, len = L.clips.run[1] / 20, shut = b.rise ? b.landed && !b.eyes : !b.huge && b.t > 0.12; c1 = b.t < 0.06 ? 7 : b.rise && b.landed ? lerp(0.35, 1, b.glow || 0) : lerp(0.3, 0.9, left);
        L.set(i, tmpM, b.huge && b.torn && L.clips.runT ? 'runT' : 'run', (b.ph + min(b.t, b.huge ? 3 : 0.5) * (b.huge ? 7 : 22)) / (PI * 2) * len, tmpC.setRGB(c1 * tr, c1 * tg, c1 * tb), shut ? tmpM2.makeScale(0, 0, 0) : tmpM); continue;
      }
      if (b.rise ? b.landed && !b.eyes : !b.huge && b.t > 0.12) tmpM.makeScale(0, 0, 0); d.eyes.setMatrixAt(i, tmpM); // глаза гаснут
    }
    for (const [type, d] of Object.entries(FOE)) {
      if (d.live) { d.live.show(n[type]); d.body.count = d.eyes.count = d.limb.count = 0; continue; }
      d.body.count = d.eyes.count = n[type]; d.limb.count = n[type] * d.def.limbs.length;
      for (const im of [d.body, d.eyes, d.limb]) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
    }
  }

  // ---------- Частицы ----------
  const puffs = [], smokeTint = new T.Color(0.6, 0.6, 0.6);
  function puff(x, y, z, o = {}) { if (puffs.length < 400) puffs.push({ x, y, z, vx: 0, vy: 1, vz: 0, t: 0, life: 1, a: 0.3, b: 1.4, color: '#8d9ab3', spark: false, g: 0, r: R(6.28), tone: R(0.86, 1.16), ...o }); }
  function burst(x, y, z, n, o, force = 3) { for (let i = 0; i < n; i++) { const a = R(6.28); puff(x, y, z, { vx: cos(a) * R(force), vz: sin(a) * R(force), vy: R(0.3, force), life: R(0.35, 0.8), ...o }); } }
  function drawPuffs(dt) {
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i]; p.t += dt;
      if (p.t > p.life) { puffs.splice(i, 1); continue; }
      p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.y < 0.05 && p.g) { p.y = 0.05; p.vy *= -0.4; }
    }
    scenery.drawPuffs(puffs, smokeTint);
  }
  const tracers = Array.from({ length: 48 }, () => { const o = new T.Mesh(new T.BoxGeometry(1, 0.07, 0.07), new T.MeshBasicMaterial({ transparent: true, fog: false, blending: T.AdditiveBlending, depthWrite: false })); o.visible = false; o.t = 0; scene.add(o); return o; });
  let tracerAt = 0;
  function tracer(a, b, color, width = 1, life = 0.09) {
    const o = tracers[tracerAt++ % tracers.length];
    tmpV.subVectors(b, a); const d = tmpV.length();
    o.position.addVectors(a, b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), tmpV.normalize()); o.scale.set(d, width, width);
    o.material.color.set(color); o.t = o.life = life; o.visible = true;
  }
  const flash = new T.PointLight('#ffb060', 0, 16, 1.5); scene.add(flash);
  const boom = (x, y, z, power, color) => { flash.position.set(x, y, z); flash.color.set(color); flash.intensity = power; };
  let shells = [];
  const shellGeo = new T.SphereGeometry(0.24, 10, 8), shellMat = new T.MeshLambertMaterial({ color: '#2c2624', emissive: '#7a2c08' });

  // ---------- Добыча ----------
  let items = [];
  function dropLoot(kind, x, z) {
    const obj = model(lootDef[kind]); scene.add(obj);
    const a = R(-0.6, PI + 0.6);
    items.push({ kind, obj, state: 'pop', x, y: 1.2, z, vx: cos(a) * R(1.5, 3), vy: R(4, 6), vz: sin(a) * R(1.5, 3), t: 0 });
  }

  // ---------- Состояние ----------
  let S = null, mode = 'menu', modeT = 0, clock = 0, shake = 0, redness = 0, dawn = 0, paused = false, slowmo = 1, muted = false;
  const snd = (fn, ...a) => { try { if (window.Sound && window.Sound[fn]) window.Sound[fn](...a); } catch (e) { console.warn('Sound', e); } };
  const play = (n, d) => snd('play', n, d), voice = (n, spare, d) => (window.Sound && window.Sound.knows && window.Sound.knows(n) ? play(n) : play(spare, d)); // voice: новый звук, а пока его нет в sound.js, похожий старый
  let asked = null; const tune = (name, spare) => { asked = [name, spare]; snd('scene', window.Sound && (window.Sound.scenes || []).includes(name) ? name : spare); }; // музыка, которой ещё может не быть
  /* Записи тяжёлые, поэтому приезжают после первого кадра (tracks.js). Приехали в бою: доигрывает прежняя музыка, новая начнётся со следующей сцены */
  function loadTracks() { const me = document.querySelector('script[src*="main.js"]'), s = document.createElement('script'); s.async = true; s.src = 'tracks.js' + (me && me.src.includes('?') ? '?' + me.src.split('?')[1] : ''); s.onload = () => { if (mode === 'chase' || mode === 'dawn' || !asked) return; if (mode === 'menu') score('stop', 1.2); tune(...asked); }; document.body.append(s); }
  // Музыка боссов и рассвета (score.js). Дорожка босса готовится, пока поезд едет к его ночи. Не успела: играет прежняя, а когда новая пошла, от прежней остаётся только ветер
  const TUNES = ['alpha', 'giant', 'wyrm', 'mire', 'dark'], score = (fn, ...a) => { try { if (window.Score) window.Score[fn](...a); } catch (e) { console.warn('Score', e); } };
  const bossTune = o => { tune('boss' + (lordAt + 1), 'boss'); score('play', TUNES[lordAt], { ...o, start: () => snd('scene', 'drive') }); };
  function hint(str) { if (S.hint !== str) { S.hint = str; $('hint').textContent = str; } }
  let bigT = 0;
  function big(str, color = '#f3efe6', rule = '') { const b = $('big'); b.textContent = str; if (rule) b.append(Object.assign(document.createElement('small'), { textContent: rule })); b.classList.toggle('rule', !!rule); b.style.color = color; bigT = rule ? 3.6 : 2; }
  function pop(str, x, y, z, color) {
    const d = document.createElement('div'); d.className = 'ui pop'; d.textContent = str; document.body.append(d);
    // Несколько надписей сразу встают лесенкой, а не друг на друга
    const q = toScreen(x, y, z), half = str.length * 5.4; let up = 0;
    for (let i = 0; i < pops.length; i++) { const p = pops[i], s = toScreen(p.x, p.y + p.t * 1.6, p.z); if (p.t < 1 && abs(s.x - q.x) < half + p.half && abs(s.y - p.up - (q.y - up)) < 26) { up = q.y - (s.y - p.up) + 28; i = -1; if (up > 160) break; } }
    const p = { d, x, y, z, half, up, color, t: 0 }; pops.push(p); return p;
  }
  let pops = [];
  const film = on => document.body.classList.toggle('film', on);

  function reset() {
    if (rescue) rescue.reset();
    for (const i of items) scene.remove(i.obj);
    for (const s of shells) scene.remove(s.obj);
    if (S) for (const b of S.bolts) scene.remove(b.obj);
    trip.reset(); finds.clear(); clearRoad(); lords.clear();
    items = []; foes = []; fallen = []; shells = []; puffs.length = 0; for (const p of pops) p.d.remove(); pops = [];
    lvl = Meta.level;
    S = { night: 1, grit: Meta.hullGrit, gunGrit: Meta.gunGrit, loc: lvl.home, earned: 0, hurtBoss: 0, hurtFoes: 0, why: {}, skip: false, skipT: 0, bolts: [], hard: false, riders: [], trips: null, finds: null, findNight: 0, fresh: Meta.index === 0 && !(Meta.save.best[0] > 1), cars: [], up: { wagon: 0, armor: 0, rifle: 0 }, paid: {}, hull: 1, max: 1, coal: 2 + lv('tender'), scrap: lv('stash') * 6, need: coalNeed(1), noise: 0, horde: false, spawnT: 5, kills: 0, search: null, hint: '', chase: 0, delivered: 0, boss: null };
    Object.defineProperty(S, 'wagons', { get() { return this.cars.length; }, set(n) { while (this.cars.length < n) if (cars.add('plain', 1, 0) < 0) break; this.cars.length = min(this.cars.length, n); } });
    cars.reset(); shop.reset(); nights.reset(); dawn = 0; train.x = 0; train.v = 14; train.slide.fill(0); yard.reset();
    placeTown(TOWN_AT); showArmor(0);
    for (let i = 0; i < SLOTS.length; i++) setModule(i);
    const arms = lv('arsenal');
    setModule(0, 'gun', arms > 2 ? 2 : 1); setModule(3, 'mortar', arms > 2 ? 2 : 1); if (arms > 0) setModule(1, 'tesla', 1); if (arms > 1) setModule(2, 'gun', 1);
    Object.assign(hero, { hp: 5, pack: [], safe: 0, vx: 0, vz: 0 });
    for (const b of belts) b.update(train.x - 10, true);
    wearSkins(); wearGear(); hangTrophies(); hint('');
  }
  function placeTown(x) {
    townX = x; town.position.x = x; layTown(S.night - 1); dressTown(S.loc);
    for (const h of HOUSES) { h.n = h.left + (h.id === 'forge' ? LOC[S.loc].forge : h.id === 'coal' ? LOC[S.loc].coal || 0 : 0); h.glowMesh.material.color.set('#fff'); h.halo.visible = h.mark.visible = h.markHalo.visible = true; }
    finds.plan();
    // Заборы и бочки, попавшие в дом или под находку, убираем
    const clear = (x, z, r) => !finds.near(x, z, r + 2.6) && HOUSES.every(h => abs(h.x - x) > 4 + r || abs(h.z - z) > 3 + r);
    for (const f of fences) f.visible = clear(f.position.x, f.position.z, 1.6);
    for (const b of barrels) b.obj.visible = b.whole = clear(b.x, b.z, 0.8);
    for (const c of clutter) c.obj.visible = clear(c.x, c.z, 1.2) && (c.n !== 'grave' || ['swamp', 'dead'].includes(S.loc));
  }
  // Сколько угля нужно на ночь. В городе его всегда 16 (угольный дом 6, магазин 4, депо 4, кузница 2) и ещё 2 в поезде: хватает на любую ночь.
  const STOKE = { max: 8, sec: 1.5, rest: 0.05 }; // лишний уголь: сколько влезает в топку, на сколько секунд ближе рассвет за каждый, насколько реже приходят твари в ночь босса
  const extra = () => clamp(S.coal - S.need, 0, STOKE.max), secs = n => (n * STOKE.sec).toFixed(1).replace('.0', '').replace('.', L(',', '.'));
  const coalNeed = n => min(13, 7 + n + (Meta.index ? 1 : 0));
  // Рассвет прошёл: уголь сгорел, впереди следующая ночь.
  function nextNight() {
    S.coal = 2 + lv('tender') + S.riders.filter(r => r.role === 'stoker').length + (cars.has('coal') ? 3 : 0); S.hard = false; S.night++; S.need = coalNeed(S.night); nights.plan();
    cars.heal(0.06);
    S.skip = false; S.boss = null; S.bossDead = S.rising = 0; $('noise').style.opacity = 0;
    go('drive');
  }
  // Монеты начисляются сразу за каждый рассвет, чтобы закрытая вкладка не съела награду.
  function earn(n) { n = Math.round(n * lvl.coin); if (n > 0) { Meta.earn(n); S.earned += n; } return n; }
  const nightPay = n => (finale() ? 0 : min(120, 10 + n * 10)) + (bossNight(n) ? bossPay(S.hard) : 0) + S.riders.length * 5 + cars.dawnPay();
  // Отчего поезд терял прочность: каждая причина отдельно, твари вместе
  const CAUSE = { boss: L('босс', 'boss'), pack: L('стая', 'pack'), fire: L('огонь', 'fire'), wall: L('завалы', 'barricades'), rocks: L('камнепад', 'rockfall'), bridge: L('мост', 'bridge'), rival: L('бронепоезд', 'armoured train'), storm: L('молнии', 'lightning'), town: L('бегство из города', 'late escape from town'), road: L('дорога', 'road') };
  const ADVICE = {
    boss: L('стреляй по кольцам на боссе, пока они не закрылись', 'shoot the rings on the boss before they close'), pack: L('поставь пушки на все крыши и соединяй одинаковые', 'put guns on every roof and merge matching ones'),
    fire: L('держи палец на горящем вагоне, пар собьёт огонь', 'hold on a burning wagon: steam puts the fire out'), wall: L('стреляй по завалу сразу, как увидишь его', 'shoot a barricade as soon as you see it'), rocks: L('разбивай камни в воздухе, целься в кольца', 'break the rocks in the air: aim at the rings'),
    bridge: L('держи стрелку манометра в зелёном', 'keep the pressure gauge in the green'), rival: L('сбивай снаряды бронепоезда, целься в кольца', 'shoot down the armoured train\'s shells: aim at the rings'), storm: L('в грозу держи палец на кольце над вагоном', 'in a thunderstorm, hold on the ring above the wagon'), town: L('уезжай из города, пока шум не дошёл до края', 'leave town before the noise bar fills up'),
  };
  const PAINT = { boss: '#c06bff', pack: '#74c96a', fire: '#ff8a3a', wall: '#c9925a', rocks: '#a9b8cc', bridge: '#ffd24a', rival: '#ff5f57', storm: '#7fe6ff', town: '#62c8ff', road: '#8b93a8', rest: '#5a657a' };
  const WAGON_PAY = 10; // монет за каждый вагон, доехавший до победы
  // [[причина, процент], …] по убыванию, в сумме 100
  function toll() {
    const sum = {}; let all = 0; for (const [k, v] of Object.entries(S.why)) { const id = CAUSE[k] ? k : 'pack'; sum[id] = (sum[id] || 0) + v; all += v; } if (!(all > 0)) return [];
    const list = Object.entries(sum).map(([k, v]) => [k, Math.round(v / all * 100)]).filter(p => p[1] > 0).sort((a, b) => b[1] - a[1]); if (list.length) list[0][1] += 100 - list.reduce((a, p) => a + p[1], 0); return list;
  }
  function finish(won) {
    const trophy = won && S.hard && !Meta.save.hard[Meta.index] && Meta.index < 5, better = Meta.reached(S.night), nights = S.earned, extra = earn(S.kills / 25 + max(0, S.scrap - lv('stash') * 6) / 5), saved = won ? earn(S.cars.length * WAGON_PAY) : 0, wins = won ? Meta.win(S.hard) : 0, first = wins > 1, prize = wins ? earn(100) : 0;
    if (window.Host) Host.tell('score', Meta.save.sum);
    const why = toll(), grit = won ? null : Meta.lost();
    $('pTitle').textContent = won ? L('Экспресс прорвался!', 'The Express made it!') : L('Мгла догнала поезд', 'Darkness caught up with you');
    const twice = S.boss && S.boss.risen;
    const lines = [won ? (twice ? L(`${bossName()} повержен дважды, впереди солнце.`, `${bossName()} is down for good. Dawn is here!`) : L(`${bossName()} повержен, впереди солнце.`, `${bossName()} has fallen. Dawn is here!`)) : nightOf(S.night) + '.' + (better && S.night > 1 ? L(' Новый рекорд!', ' New record!') : '')];
    const more = [], tip = (name, text, kind = '') => more.push(`<div class="tip ${kind}"><b>${name}</b> ${text}</div>`);
    if (!won && S.boss) { const left = Math.max(1, Math.ceil(S.boss.hp / S.boss.full * 100)); more.push(`<div class="meter foe"><i style="width:${left}%"></i><span>${twice ? L(`${lord().name}, вторая жизнь: ${left}%`, `${lord().name}, second life: ${left}%`) : `${lord().name}: ${left}%`}</span></div>`); }
    if (!won && why.length) {
      const top = why.slice(0, 3), rest = 100 - top.reduce((a, p) => a + p[1], 0); if (rest > 0) top.push(['rest', rest]);
      more.push(`<div class="meter"><span>${L('Урон поезду', 'Damage taken')}</span>${top.map(([k, v]) => `<i style="width:${v}%;background:${PAINT[k]}"></i>`).join('')}</div><div class="legend">${top.map(([k, v]) => `<span><i style="background:${PAINT[k]}"></i>${CAUSE[k] || L('прочее', 'other')} ${v}%</span>`).join('')}</div>`);
      if (ADVICE[why[0][0]]) tip(L('Совет:', 'Tip:'), ADVICE[why[0][0]]);
    }
    if (grit) tip(L('Опыт команды:', 'Crew experience:'), L(`поезд на этом рейсе крепче на ${grit[0]}%, пушки сильнее на ${grit[1]}%`, `on this route the train is ${grit[0]}% tougher, guns hit ${grit[1]}% harder`), 'good');
    S.opened = first && Meta.index < Meta.LEVELS.length - 1;
    const homes = won ? yard.settle(S.riders) : [];
    if (won) {
      const pay = [[L('Ночи и босс', 'Nights and boss'), nights], [L('Твари и детали', 'Beasts and scrap'), extra], [L(`Целые вагоны: ${S.cars.length}`, `Wagons saved: ${S.cars.length}`), saved], [first ? L('Первая победа', 'First clear') : L('Первая победа над сильным боссом', 'Stronger boss beaten'), prize]].filter(p => p[1] > 0);
      more.push(`<div class="pay">${pay.map(([name, n], i) => `<div style="--i:${i}"><span>${name}</span><b>+${n}</b></div>`).join('')}</div>`);
      if (S.opened) tip(L('Открыт рейс:', 'New route:'), Meta.LEVELS[Meta.index + 1].name, 'good');
      if (homes.length) tip(L('Новый дом в депо:', 'New home at the depot:'), homes.map(role => trip.ROLES[role].name.toLowerCase()).join(', '), 'good');
      if (trophy) { hangTrophies(); tip(L('Трофей на паровоз:', 'Trophy for the engine:'), L('маска босса', 'the boss mask'), 'good'); }
      if (!homes.length && !S.hard && !Meta.save.hard[Meta.index]) tip(L('Сильный босс:', 'Stronger boss:'), L('на стрелке есть путь к нему, монет вдвое больше', 'take the other track at the switch for double coins'));
    }
    $('pText').textContent = lines.join('\n'); $('pMore').innerHTML = more.join('');
    $('pCoins').innerHTML = S.earned ? '+' + Meta.coin(S.earned) : '';
    // Есть на что потратить: главная кнопка ведёт в депо.
    const depot = [L('В депо', 'To the depot'), () => toMenu(true)], again = [L('Ещё раз', 'Try again'), restart], onward = [L('Следующий рейс', 'Next route'), () => { Meta.pick(Meta.index + 1); toMenu(false); }];
    const next = won && Meta.index < Meta.LEVELS.length - 1;
    panelButtons(...(next ? [onward, depot] : Meta.affordable() ? [depot, again] : [again, depot]));
  }
  function panelButtons(a, b) { let used = false; const extra = $('pSet'); if (extra) extra.remove(); [['pBtn', a], ['pBtn2', b]].forEach(([id, def]) => { $(id).textContent = def[0]; $(id).onclick = () => { if (used) return; used = true; play('click'); def[1](); }; }); }
  function fade(fn) { $('black').style.opacity = 1; setTimeout(() => { fn(); cam.snap = true; $('black').style.opacity = 0; }, 380); }
  // Поезд трогается от депо с места
  function depart() { reset(); train.v = 0; go('drive'); play('horn'); if (held) away(); }
  const brew = () => { if (look && window.Wild) Wild.brew(() => mode === 'menu', t => renderer.initTexture(t)); }; /* листы веток остальных местностей рисуем понемногу, пока открыто меню */
  const restart = () => fade(depart);
  const toMenu = depot => fade(() => { paused = false; syncSound(); reset(); go('menu'); Meta.openDepot(depot); brew(); });
  function go(next) {
    mode = next; modeT = 0; if (next !== 'drive') lurk.unwatch();
    document.body.classList.toggle('menu', next === 'menu'); document.body.classList.toggle('town', next === 'raid'); document.body.classList.toggle('over', next === 'end' || next === 'lost'); document.body.classList.toggle('lost', next === 'lost');
    $('panel').classList.remove('on'); document.body.classList.remove('duel');
    film(['arrive', 'dawn'].includes(next));
    $('noise').style.opacity = next === 'raid' || (next === 'chase' && !bossNight(S.night)) ? 1 : 0; // в погоне та же полоса показывает, сколько до рассвета
    if (next === 'menu') tune('menu', 'drive'); else if (next === 'drive' || next === 'arrive') tune('road', 'drive'); else if (next === 'dawn') tune('dawn', 'none'); else if (next !== 'end' || !window.Sound || !(window.Sound.scenes || []).includes('dawn')) tune({ raid: 'town', chase: 'night', end: 'none', lost: 'none' }[next], { raid: 'town', chase: 'night', end: 'none', lost: 'none' }[next]);
    if (next === 'drive') { setupRoad(); if (bossNight(S.night)) { score('prepare', TUNES[lordAt]); score('prepare', 'win'); } else score('prepare', 'dawn'); }
    if (next === 'dawn') score('play', bossNight(S.night) ? 'win' : 'dawn'); else if (next === 'menu') score('play', 'menu'); else if (next === 'drive' || next === 'end') score('settle'); else score('stop', next === 'lost' ? 1.5 : 0.6); // рассвет доигрывает уже в дороге
    if (next === 'arrive' || next === 'dawn') melt();
    if (next === 'arrive') { cars.calm(); finds.open(); clearRoad(); for (const f of foes) hurtFoe(f, 1e9); play('horn'); play('brake'); nights.omen(); }
    if (next === 'raid') {
      // away: герой появляется у кабины, поэтому уехать можно, только если он от неё отходил.
      Object.assign(S, { noise: 0, horde: false, spawnT: 5, delivered: 0, search: null, board: 0, away: false });
      Object.assign(hero, { x: townX + 7.2, z: -4.6, rot: PI / 2, hp: 5, vx: 0, vz: 0, safe: 0, cold: 0 });
      hint(L('Собери уголь: без него поезд не тронется', 'Gather coal: the train won\'t move without it')); play('arrive'); shop.arrive();
    }
    if (next === 'chase') {
      castBoss(S.night); S.left = finds.leave(); shop.leave();
      play('horn'); shake = 0.6; if (S.left) big(L('Спутник остался в городе', 'Your companion was left behind'), '#ff8a7a'); else big(L('Полный вперёд!', 'Full steam ahead!'), '#ffc46b'); S.chase = S.bar = S.heat = S.fire = S.rush = 0; S.stoke = extra(); S.stokeT = 1.1; S.met = {}; S.golden = false; S.plot = S.foiled = S.brake = 0; S.spawnT = 2;
      nights.begin();
      // Орда вываливается следом, даже если в городе было тихо.
      for (let i = foes.length; i < 11; i++) spawn(i % 4 === 3 ? 'runner' : 'walker', train.x - tail() - R(4, 20), -R(2, 16));
      for (const f of foes) { f.side = R() < 0.6 ? -1 : 1; f.off = cars.aim(); }
      hint(S.night === 1 ? L('Держи палец на твари, машинист будет стрелять', 'Press and hold a beast to fire') : L('Держись до рассвета', 'Hold out until dawn'));
    }
    if (next === 'dawn') {
      play('dawn'); hint(''); for (const p of pops) p.d.remove(); pops = [];
      for (const b of S.bolts) scene.remove(b.obj); S.bolts = [];
      nights.stop(); lords.clear(); const pay = earn(nightPay(S.night) * nights.pay);
      big(L(`Рассвет! +${pay} монет`, `Dawn! +${pay} coins`), '#fff3d6', nights.pay > 1 ? L('Кровавая луна: вдвое больше', 'Blood Moon: double pay') : ''); cars.hold();
    }
    if (next === 'end' || next === 'lost') {
      hint(''); bigT = 0; $('noise').style.opacity = 0; if (next === 'lost') { nights.stop(); lords.fell(); play('brake'); voice('blackout'); touch = drag = null; } finish(next === 'end');
      $('panel').classList.add('on'); play(next === 'end' ? 'won' : 'lost'); if (S.opened) setTimeout(() => { if (mode === 'end') play('unlock'); }, 1100);
    }
  }

  function hurtFoe(f, dmg, byHero) {
    if (f.take) return f.take(dmg); // башня бронепоезда
    if (f.plot && !byHero && dmg < 1e8) { dmg = min(dmg * PLOT_GUNS, max(0, f.full * PLOT_GUNS - (f.gunned || 0))); if (!dmg) return; f.gunned = (f.gunned || 0) + dmg; } // пушки снимают не больше трети здоровья: диверсанта добивает машинист
    if (f.hp <= 0 || (f.gold && !byHero && dmg < 1e8)) return; // золотую тварь берёт только машинист
    // Щит шамана: стая рядом с ним получает треть урона.
    if (dmg < 1e8 && f.type !== 'shaman' && f.type !== 'boss' && foes.some(s => s.type === 'shaman' && s.hp > 0 && hypot(s.x - f.x, s.z - f.z) < 9)) { dmg *= 0.35; if (R() < 0.3) puff(f.x, FOE[f.type].h + f.y, f.z, { spark: true, color: '#d06aff', a: 0.7, b: 0.1, life: 0.2, vy: 0 }); }
    if (f.type === 'boss' && dmg < 1e8) dmg *= f.soft || 1; // оглушён: урон больше
    f.hp -= dmg; if (f.hp < 1e-6) f.hp = 0; f.flash = 0.07; f.hit = min(1, (f.hit || 0) + (byHero ? 1 : 0.4));
    if (f.hp > 0) { if (f.type === 'boss') { if (byHero && dmg) lords.struck(); if (!f.torn && f.hp < f.full / 2) tear(f); } return; }
    const rise = f.type === 'boss' && lord().lives > 1 && !f.risen && mode === 'chase'; if (rise) { f.rise = true; S.rising = 0.01; S.refill = 0; S.mended = cars.whole().k < RISE.mend; if (S.mended) cars.heal(0.2); }
    const body = dmg < 1e8 && f.type !== 'bomber' && mode !== 'dawn'; if (body) knock(f);
    if (f.type === 'bomber' && dmg < 1e8) blast(f, false);
    const huge = f.type === 'boss', y = FOE[f.type].h * 0.7 + f.y;
    S.kills++; play('kill');
    if (f.plot && dmg < 1e8) { S.foiled = (S.foiled || 0) + 1; S.scrap += 3; pop('+3 ⚙', f.x, 3, f.z); play('merge'); if (S.foiled === 2) { S.scrap += 4; cars.heal(0.12); big(L('Оба отбиты!', 'Both stopped!'), '#7fe0c0'); } }
    if (f.gold && byHero) { const n = earn(min(20, 6 + S.night * 2)); play('coins'); play('merge'); pop(L(`+${n} монет`, `+${n} coins`), f.x, 3, f.z); burst(f.x, 1.5, f.z, 26, { spark: true, color: '#ffd070', a: 0.45, b: 0.05, g: 8 }, 8); }
    burst(f.x, y, f.z, huge ? 14 : body ? 2 : f.type === 'brute' ? 16 : 7, { color: '#4a3c6e', a: huge ? 1.4 : body ? 0.45 : 0.7, b: 0.1, g: -1 }, huge ? 7 : 3);
    burst(f.x, y, f.z, huge ? 40 : body ? 6 : 4, { spark: true, color: '#ff6a7c', a: huge ? 0.5 : 0.22, b: 0.05, g: 6, ...(body && !huge && mode !== 'raid' && { vx: train.v * 0.6 }) }, huge ? 11 : 5);
    if (huge) { score('stop', rise ? 1 : 0.8, true); lords.fell(); cars.hold(); $('noise').style.opacity = 0; S.scrap += 20; if (!rise) S.bossDead = 0.01; slowmo = 0.2; shake = 1.2; boom(f.x, 4, f.z, 500, '#ff6a7c'); voice('bossDie', 'explode'); big(f.risen ? L(`${lord().name} повержен навсегда!`, `${lord().name} is gone for good!`) : L(`${lord().name} повержен!`, `${lord().name} is down!`), '#ffc46b'); }
    else if (mode === 'chase' && R() < (f.type === 'brute' ? 1 : 0.22)) { S.scrap++; pop('+1', f.x, 2, f.z); }
  }
  // Взрыв подрывника. Убитый издали ранит своих, добежавший бьёт по поезду или герою.
  function blast(f, atGoal) {
    if (f.blown) return; f.blown = true;
    play('explode'); shake = max(shake, atGoal ? 0.6 : 0.2); boom(f.x, 1.5, f.z, 160, '#ff8a3a');
    burst(f.x, 1, f.z, 12, { spark: true, color: '#ff9a4a', a: 0.8, b: 0.08, g: 4 }, 7);
    if (!atGoal) { const was = impact; impact = { x: f.x, z: f.z }; for (const o of foes) if (o !== f && o.hp > 0 && o.type !== 'boss' && hypot(o.x - f.x, o.z - f.z) < 4) hurtFoe(o, 5 * tough(S.night)); impact = was; }
  }
  // car: номер вагона, по которому пришёлся удар, -1 паровоз. В дороге ничего не ломается до конца: прочность не ниже floor.
  function hitTrain(dmg, byBoss, why = byBoss ? 'boss' : 'road', car = -1, floor = mode === 'chase' ? 0 : 0.06) {
    if (S.rising || S.bossDead) return 0; if (byBoss && S.hard) dmg *= 1.15; // босс повержен: победу стая уже не отнимет
    const took = cars.hit(car, dmg, floor); S.why[why] = (S.why[why] || 0) + took; S[byBoss ? 'hurtBoss' : 'hurtFoes'] += took; return took;
  }
  const addNoise = n => { S.noise = min(100, S.noise + n * (1 - 0.09 * lv('quiet'))); };
  // Ледяной сгусток: летит в модуль или в героя
  const iceMat = new T.MeshBasicMaterial({ color: '#a8ecff', fog: false }), iceGeo = new T.OctahedronGeometry(0.34), blockGeo = new T.IcosahedronGeometry(1.05, 0), blockMat = new T.MeshBasicMaterial({ color: '#a8ecff', transparent: true, opacity: 0.5, depthWrite: false }), gooMat = new T.MeshBasicMaterial({ color: '#b4f04a', fog: false }), slimeMat = new T.MeshBasicMaterial({ color: '#8fd03a', transparent: true, opacity: 0.62, depthWrite: false });
  // kind 'goo': тина Болотника. Работает как лёд, но зелёная
  function spit(f, slot, kind) {
    const obj = new T.Mesh(iceGeo, kind ? gooMat : iceMat); if (kind) obj.scale.setScalar(1.7); scene.add(obj);
    S.bolts.push({ obj, k: 0, slot, kind, x: f.x, y: f.y + FOE[f.type].h, z: f.z, tx: hero.x, tz: hero.z });
  }
  function freeze(i, sec, kind) {
    const m = slots[i]; if (!m || m.warm > 0) return;
    m.ice = max(m.ice || 0, sec); m.goo = !!kind; play(kind ? 'crack' : 'ice'); burst(train.x + SLOTS[i], ROOF + 1, 0, 8, { spark: true, color: kind ? '#c8ff5a' : '#c8f6ff', a: 0.25, b: 0.04, g: 7 }, 4);
    if (!m.block) { m.block = new T.Mesh(blockGeo, blockMat); m.block.position.y = 0.8; m.obj.add(m.block); } m.block.material = kind ? slimeMat : blockMat;
  }
  // Рассвет и станция: лёд и слизь сходят с пушек сразу, глыба под солнцем не стоит
  function melt() { slots.forEach((m, i) => { if (!m) return; m.jam = 0; if (m.ice > 0) { m.ice = 0; burst(train.x + SLOTS[i], ROOF + 1, track(train.x + SLOTS[i]), 9, { spark: true, color: m.goo ? '#c8ff5a' : '#c8f6ff', a: 0.28, b: 0.04, g: 8, vx: train.v }, 4); } if (m.block) { m.obj.remove(m.block); m.block = null; } }); }
  function moveBolts(dt) {
    for (const b of S.bolts) {
      b.k += dt / 0.8; const k = min(1, b.k), train3 = b.slot !== undefined, tx = train3 ? train.x + SLOTS[b.slot] : b.tx, ty = train3 ? ROOF + 0.8 : 0.6, tz = train3 ? 0 : b.tz;
      if (train3) b.x += train.v * dt;
      b.obj.position.set(lerp(b.x, tx, k), lerp(b.y, ty, k) + sin(k * PI) * 2.5, lerp(b.z, tz, k)); b.obj.rotation.y += dt * 9;
      if (k < 1) continue;
      scene.remove(b.obj);
      if (train3) freeze(b.slot, 3.5, b.kind);
      else { burst(tx, 0.4, tz, 8, { spark: true, color: '#c8f6ff', a: 0.25, b: 0.04, g: 7 }, 4); if (hypot(hero.x - tx, hero.z - tz) < 1.1 && mode === 'raid') { hero.cold = 1.6; hurtHero(0, 0); } }
    }
    S.bolts = S.bolts.filter(b => b.k < 1);
  }
  function hurtHero(kx, kz) {
    if (hero.safe > 0) return;
    hero.safe = 1; hero.hp--; redness = 1; shake = 0.5; play('hurt'); hero.vx += kx * 12; hero.vz += kz * 12;
    if (hero.pack.length) { const it = hero.pack.pop(); Object.assign(it, { state: 'pop', t: 0, x: hero.x, y: 1.6, z: hero.z, vx: R(-4, 4), vy: 5, vz: R(-4, 4) }); }
  }
  const nearest = (x, z, range) => { let b = null, d = range; for (const f of foes) { if (f.gold || f.ride || f.veil) continue; const k = hypot(f.x - x, f.z - z) * (f.near || 1); if (f.hp > 0 && f.born > 0.25 && k < d) { d = k; b = f; } } return b; };
  const V = (x, y, z) => new T.Vector3(x, y, z);

  // ---------- Дорога между городами: мешки, завалы, засада, стрелка, туннель ----------
  const GAP = 11, BEND = 34, PORTAL = 40, smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  const roadDef = { post: M.road('post'), bag: M.road('bag'), wall: M.road('barricade') };
  // Завал: на первом рейсе лёгкий, дальше куча в три слоя, и она крепче от рейса к рейсу. Хорошая винтовка успевает её разбить, слабая нет.
  // hp: здоровье в первую ночь по рейсам, share: какую долю прочности поезда снимает целая куча, least: меньше какой части удара не бывает, sight: с какого расстояния по ней стреляют
  const HEAP = { hp: [7, 23, 27, 30, 32, 32], share: 0.24, least: 0.4, sight: 80 }, heapDefs = {}, sight = r => (r.heap ? HEAP.sight : 62);
  let road = [], fork = null, wreck = [];
  // Смещение пути вбок: ветка уходит влево от главной.
  const track = x => (fork && fork.pick === 1 ? -GAP * smooth((x - fork.x) / BEND) : 0);
  const branch = (() => {
    const b = window.Kit.make(), n = 20, dx = PORTAL / n, zAt = x => -GAP * smooth(x / BEND);
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * dx, z = zAt(x), a = -atan2(zAt(x + 0.1) - zAt(x - 0.1), 0.2), o = { x, ry: a, vary: 0 };
      b.box(dx * 1.12, 0.2, 3.4, '#2b3446', { ...o, y: 0, z });
      for (const s of [-1.05, 1.05]) b.box(dx * 1.1, 0.14, 0.13, '#9fb4d0', { ...o, y: 0.24, x: x + sin(a) * s, z: z + cos(a) * s });
      for (const k of [-0.5, 0.5]) b.box(0.42, 0.16, 3, '#5d4438', { ...o, y: 0.12, x: x + k, z: zAt(x + k) });
    }
    const o = mesh(b.build(), solidMat); o.visible = false; scene.add(o); return o;
  })();
  const tunnelDef = M.road('tunnel');
  // portals[0] главный путь, [1] ветка, [2] выход из туннеля
  // Далёкая гора проступает из тумана целиком, мелким зерном, которое меняется каждый кадр. veil: 1 ещё не видно, 0 видно всю
  const veil = { value: 0 }, veiled = mat => { const m = mat.clone(), was = m.onBeforeCompile, key = m.customProgramCacheKey; m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.uniforms.uVeil = veil; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uVeil;\nvoid main() {\nif (uVeil > 0. && fract(sin(dot(gl_FragCoord.xy + uVeil * 917., vec2(12.9898, 78.233))) * 43758.5453) < uVeil) discard;'); }; m.customProgramCacheKey = () => key.call(m) + 'veil'; return m; }, hillMat = veiled(solidMat);
  const portals = [0, 1, 2].map(() => { const g = model(tunnelDef); g.traverse(o => { if (o.material === solidMat) o.material = hillMat; }); g.halo = halo('#fff', 15, 0.5); g.halo.position.set(-1.2, 4.2, 0); g.add(g.halo); g.visible = false; scene.add(g); return g; });
  // Гора над туннелем: одна на развилку и на выход, порода своя в каждой местности
  const hill = new T.Mesh(new T.BufferGeometry(), hillMat); hill.receiveShadow = true; hill.frustumCulled = hill.visible = false; scene.add(hill);
  const raise = (x, holes, tall, back) => { hill.geometry = window.Gorge.mount(S.loc, holes, tall); hill.position.set(x, 0, 0); hill.rotation.y = back ? PI : 0; hill.on = true; };
  function clearRoad() {
    for (const r of road) scene.remove(r.obj); for (const w of wreck) scene.remove(w.o);
    road = []; wreck = []; if (fork) { fork = null; for (const b of belts) b.update(train.x, true); }
    trip.end(); branch.visible = hill.visible = hill.on = false; for (const p of portals) p.visible = false;
    $('fork').classList.remove('on');
  }
  function addRoad(kind, x, side = 0) {
    const obj = new T.Group(), z = side * 3.7, big = kind === 'wall' && Meta.index > 0; let heap = null;
    if (kind === 'mail') {
      const post = model(roadDef.post); post.rotation.y = side < 0 ? PI : 0; obj.add(post);
      obj.bag = model(roadDef.bag); obj.bag.position.set(0, 2.75, -side * 0.95); obj.bag.add(halo('#ffd08a', 4.5, 0.7)); obj.add(obj.bag);
    } else {
      const sign = model(roadDef.wall); obj.add(sign); if (big) sign.position.x = -1.7;
      for (const k of [-1.75, 1.75]) { const h = halo('#ff4e3a', big ? 5.4 : 4, 0.8); h.position.set(big ? -2 : 0, big ? 3 : 2.4, k); obj.add(h); }
      if (big) heap = (heapDefs[S.loc] || (heapDefs[S.loc] = ask('heap', S.loc)) || [roadDef.wall]).map(d => { const o = model(d); obj.add(o); return o; });
    }
    obj.position.set(x, 0, z); scene.add(obj); const hp = HEAP.hp[Meta.index] * (1 + 0.25 * (S.night - 1));
    road.push({ kind, x, z: kind === 'mail' ? z - side * 0.95 : 0, y: kind === 'mail' ? 2.75 : big ? 2 : 1.1, obj, heap, full: hp, hp, gives: road.length % 2 ? 'scrap' : 'coal' });
  }
  function setupRoad() {
    castBoss(S.night); clearRoad(); const x = train.x, k = S.night % 2 ? 1 : -1;
    S.ambush = 0; S.exit = 0;
    for (const i of items) if (!i.ride) scene.remove(i.obj);
    items = items.filter(i => i.ride);
    if (S.night === 1) {
      addRoad('mail', x + 78, -1); const at = x + 90 + trip.plan(x + 90) + (Meta.index ? 22 : 0); // большой завал виден издалека, и событие к этому времени уже позади
      addRoad('wall', at + 38); addRoad('mail', at + 62, 1); placeTown(at + 150);
      for (const b of belts) b.update(train.x, true); return;
    }
    townX = x - 1000;
    // Большой завал виден за 80 м, поэтому засада раньше: сначала твари, потом куча на рельсах
    const far = Meta.index ? 16 : 0; addRoad('mail', x + 75, k); S.ambush = x + (far ? 50 : 85); addRoad('wall', x + 150 + far); addRoad('mail', x + 178 + far, -k);
    // Перед боссом стрелка решает, с кем драться: обычный или вдвое крепче и дороже. Оба пути ведут в его логово, поэтому раньше его землю не предлагаем.
    const den = LAIR[lordAt], boss = bossNight(S.night);
    fork = { x: x + 235 + far, ways: boss ? [den, den] : lvl.locs.filter(id => id !== S.loc && id !== den).sort(() => R() - 0.5).slice(0, 2), boss, pick: 0, set: false, dark: 0 };
    const card = i => (fork.boss ? { mark: i ? '#ff5a4a' : '#9fdcff', name: i ? L('Сильный босс', 'Strong boss') : L('Обычный босс', 'Regular boss'), note: (i ? L('здоровья вдвое, бьёт сильнее', 'twice the health, hits harder') : lord().name) + L(`, за него ${Math.round(bossPay(i) * lvl.coin)}`, `, pays ${Math.round(bossPay(i) * lvl.coin)}`), coin: 1 } : LOC[fork.ways[i]]);
    branch.visible = true; branch.position.x = fork.x; raise(fork.x + PORTAL, [0, -GAP], 21);
    portals.forEach((p, i) => {
      p.visible = i < 2; if (i > 1) return;
      p.position.set(fork.x + PORTAL, 0, i ? -GAP : 0); p.rotation.y = 0; const b = $('way' + i), l = card(i); p.halo.material.color.set(l.mark); b.style.borderColor = l.mark; b.innerHTML = ''; b.append(Object.assign(document.createElement('b'), { textContent: l.name }), Object.assign(document.createElement('small'), { textContent: l.note }));
      if (l.coin) b.lastChild.append(Object.assign(document.createElement('i'), { className: 'coin' }));
    });
  }
  const choosing = () => !!fork && !fork.set && train.x > fork.x - 46;
  function pickFork(i) {
    if (!choosing() || mode !== 'drive' || paused || adOn) return;
    fork.pick = i; fork.set = true; S.hard = fork.boss && i === 1; if (S.skip) startSkip(); play('switch'); shake = max(shake, 0.12);
    burst(fork.x, 0.5, 0, 12, { spark: true, color: LOC[fork.ways[i]].mark, a: 0.3, b: 0.04, g: 8 }, 5);
    $('fork').classList.remove('on'); hint('');
  }
  // Пока экран тёмный, меняем местность и ставим поезд у выхода.
  function leaveTunnel() {
    S.loc = fork.ways[fork.pick]; clearRoad(); dawn = 0; foes = []; fallen = []; wearSkins(); puffs.length = 0; S.ambush = 0;
    for (const s of shells) scene.remove(s.obj); shells = [];
    S.exit = train.x + 5;
    const p = portals[2]; p.visible = true; p.position.set(S.exit, 0, 0); p.rotation.y = PI; raise(S.exit, [0], 13, true); p.halo.material.color.set(LOC[S.loc].mark); const den = bossNight(S.night) ? 18 : 0; if (den) lurk.watch(lordAt, S.exit, S.hard); // в логове камера дольше смотрит на портал, поэтому дорога начинается дальше
    addRoad('mail', S.exit + 72 + den, 1); const at = S.exit + 80 + den + trip.plan(S.exit + 80 + den);
    addRoad('mail', at + 24, -1); placeTown(at + 110);
    for (const b of belts) b.update(train.x, true);
    cam.snap = true; $('black').style.opacity = 0; if (bossNight(S.night)) big(L('Логово', 'The lair'), '#ff7a6a', lord().name); else big(LOC[S.loc].name, LOC[S.loc].mark); play('horn');
  }
  // Пропуск дороги за рекламу. Один ролик действует на всю дорогу: до стрелки, а после выбора пути сразу к городу.
  let adOn = false, held = false; // held: паузу попросила площадка
  async function skipRoad() {
    if (mode !== 'drive' || paused || adOn || S.skip || !window.Ads.ready()) return;
    const run = S; adOn = true; stick = touch = drag = null; syncSound(); let ok = false;
    try { ok = await window.Ads.reward('skip'); } catch (e) { console.warn('Ads', e); }
    adOn = false; syncSound();
    if (S !== run || mode !== 'drive') return;
    if (ok) { S.skip = true; if (!choosing()) startSkip(); }
    window.focus(); if (document.hidden || !document.hasFocus()) away(); // ушёл из игры, пока шёл ролик
  }
  function startSkip() { S.skipT = 0.36; $('black').style.opacity = 1; }
  function finishSkip() {
    $('black').style.opacity = 0; bigT = 0;
    const from = train.x;
    if (fork && !fork.set) train.x = max(train.x, fork.x - 45); else { if (fork) leaveTunnel(); train.x = max(train.x, townX - 61); }
    for (const f of [...foes, ...fallen]) f.x += train.x - from;
    S.ambush = 0; puffs.length = 0; dawn = 0; cam.snap = true; trip.end();
    for (const r of road) scene.remove(r.obj); road = [];
    for (const b of belts) b.update(train.x, true);
  }
  function grab(r) {
    r.done = true; play('hook'); const bag = r.obj.bag; r.obj.remove(bag);
    tracer(V(hero.x, hero.obj.position.y + 1.2, hero.z), V(r.x, r.y, r.z), '#e8c38a', 1.2, 0.25);
    scene.add(bag);
    items.push({ kind: r.gives, n: r.gives === 'scrap' ? 3 : 1, obj: bag, state: 'fly', ride: true, t: 0, from: V(r.x - train.x, r.y, r.z), to: V(-5.8, 4.4, 0) });
  }
  // Слой завала слетает набок
  function topple(r, o) {
    const y = r.heap.length * 1.6 + 0.8, side = R() < 0.5 ? 1 : -1, tint = LOC[S.loc].mark;
    r.obj.remove(o); o.position.copy(r.obj.position); scene.add(o); wreck.push({ o, vx: train.v * 0.35 + R(2, 5), vy: R(4, 7), vz: side * R(5, 8), spin: side * R(1.2, 2.4), t: 0 });
    burst(r.x - 0.5, y, 0, 12, { color: '#6f5a52', a: 0.5, b: 0.1, g: 12 }, 7); burst(r.x - 0.5, y, 0, 8, { spark: true, color: tint, a: 0.34, b: 0.04, g: 8 }, 7); burst(r.x, y, 0, 4, { a: 0.5, b: 2.4, life: 0.9, color: '#8a8496' }, 3);
  }
  function moveWreck(dt) {
    for (const w of wreck) { w.t += dt; w.vy -= 19 * dt; w.o.position.x += w.vx * dt; w.o.position.y += w.vy * dt; w.o.position.z += w.vz * dt; w.o.rotation.x += w.spin * dt; if (w.t > 1.5) scene.remove(w.o); }
    wreck = wreck.filter(w => w.t <= 1.5);
  }
  // Попадание по завалу или сундуку
  function chip(r, dmg) {
    r.hp -= dmg; if (r.hp <= 0) return smash(r);
    while (r.heap && r.heap.length > 1 && r.hp <= r.full * (r.heap.length - 1) / 3) { topple(r, r.heap.pop()); voice('rubble', S.loc === 'snow' ? 'crack' : 'crash'); shake = max(shake, 0.2); }
  }
  function smash(r, hit) {
    if (r.breaks) return r.breaks();
    if (r.heap) while (r.heap.length) topple(r, r.heap.pop());
    r.done = true; scene.remove(r.obj); play('explode'); shake = max(shake, hit ? 0.8 : 0.35); boom(r.x, 1.5, 0, r.heap ? 260 : 140, '#ff9a4a');
    burst(r.x, 1, 0, 18, { color: '#6f4a3b', a: 0.6, b: 0.12, g: 9, vx: train.v * 0.5 }, 7); burst(r.x, 1, 0, 10, { spark: true, color: '#ffb35c', a: 0.3, b: 0.04, g: 8 }, 7);
    if (hit) {
      // Чем меньше осталось от кучи, тем слабее удар: стрелять стоит до последнего
      const part = r.heap ? HEAP.share * max(HEAP.least, r.hp / r.full) : 0.12, was = cars.whole();
      hitTrain(S.max * part, false, 'wall'); S.cars.forEach((c, i) => hitTrain(c.max * part * 0.55, false, 'wall', i)); redness = 1; train.shake = r.heap ? 2 : 1.4; train.v = r.heap ? 5 : 8; play('hurt');
      if (r.heap) { voice('dent', 'ram'); shake = 1.1; S.dent = 5; pop('−' + max(1, Math.round((was.hp - cars.whole().hp) / was.max * 100)) + '%', train.x - 1, 6, 0, '#ff7a6a'); }
    } else { const n = r.heap ? 3 : 1; S.scrap += n; pop(r.heap ? '+3 ⚙' : '+1', r.x, 2.5, 0); }
  }
  function pickRoad(x, y) {
    let b = null, d = 85;
    for (const r of road) { if ((r.done && r.kind !== 'ware') || r.x < train.x - 9 || r.x > train.x + sight(r)) continue; const p = toScreen(r.x, r.y, r.z), k = hypot(p.x - x, p.y - y); if (p.ok && k < d) { d = k; b = r; } }
    return b && b.done ? null : b;
  }
  // Палец прямо на человеке у путей или на брошенном вагоне: забираем, даже если рядом тварь.
  function onRider(x, y) {
    const r = road.find(r => (r.kind === 'rider' || r.kind === 'stray') && !r.done && r.x < train.x + 32 && r.x > train.x - 7); if (!r) return null;
    if (r.kind === 'stray') { const box = [[-3.4, 0.4], [-3.4, 3.7], [3.4, 0.4], [3.4, 3.7]].map(([dx, h]) => toScreen(r.x + dx, h, r.z)), xs = box.map(p => p.x), ys = box.map(p => p.y); return box.every(p => p.ok) && x > min(...xs) - 12 && x < max(...xs) + 12 && y > min(...ys) - 16 && y < max(...ys) + 10 ? r : null; }
    const a = toScreen(r.x, r.y - 1.1, r.z), b = toScreen(r.x, r.y + 0.9, r.z); return a.ok && abs(x - a.x) < 30 && y > b.y - 18 && y < a.y + 18 ? r : null; }
  function drive(dt) {
    if (S.skipT > 0) { S.skipT -= dt; if (S.skipT <= 0) return finishSkip(); }
    const pace = trip.speed(dt); train.v = pace === null ? lerp(train.v, 17, ease(1.1, dt)) : pace; dawn = max(0, dawn - dt * 0.11);
    for (const r of road) if (!r.done && r.kind === 'wall' && train.x + (r.heap ? 2.6 : 0.6) > r.x) smash(r, true);
    if (S.ambush && train.x > S.ambush) {
      S.ambush = 0; big(L('Засада!', 'Ambush!'), '#ff6a5c'); play('ambush');
      for (let i = 0; i < min(12, 2 + S.night); i++) spawn(i % 3 ? 'runner' : waveType(0), train.x - tail() - R(6, 14), (i % 2 ? 1 : -1) * R(2, 9));
    }
    trainFoes(dt); fireAll(dt); playerFire(dt);
    const near = road.find(r => !r.done && r.x > train.x + 1 && r.x < train.x + (r.kind === 'wall' ? sight(r) : 45) && (r.kind === 'wall' || r.kind === 'mail')), tale = trip.step(dt); S.dent = max(0, (S.dent || 0) - dt);
    if (fork) {
      if (choosing()) { $('fork').classList.add('on'); hint(fork.boss ? L('Впереди босс. Выбери, с каким драться', 'A boss lies ahead. Choose your fight') : L('Выбери путь', 'Choose your track')); if (train.x > fork.x - 3) pickFork(0); return; }
      if (train.x > fork.x + PORTAL + 6) { if (!fork.dark) $('black').style.opacity = 1; fork.dark += dt; if (fork.dark > 0.5) return leaveTunnel(); }
    } else if (train.x > townX - 60) return go('arrive');
    const care = cars.hint(); hint(care ? care : tale ? tale : cars.burning() >= 0 ? cars.hint('fire') : S.dent > 0 ? L('Не успел разбить! Выручат винтовка посильнее и починка в городе', 'Too slow! A stronger rifle and repairs in town will help') : !near || cars.wrecks.some(w => w.how === 'pit' && w.t < 2.4) ? (S.fresh && S.night === 1 && modeT < 7 ? L('Впереди четыре ночи и Вожак. Довези поезд до рассвета!', 'Four nights and the Alpha lie ahead. Get the train through the night!') : '') : near.kind === 'wall' ? L('Завал на рельсах! Держи палец на нём', 'Blocked tracks! Hold to shoot the barricade') : L('Коснись мешка, чтобы сорвать его крюком', 'Tap the bag to hook it'));
  }

  // ---------- События в пути: trip.js ----------
  const tripWorld = {
    glow(x, y, z) { if (x === undefined) warm[0].position.set(-9, 3, 4.2); else warm[0].position.set(x - train.x, y, z - track(x)); }, // тёплый фонарь поезда на время переходит к торговцу
    T, M, L, R, V, scene, train, clamp, lerp, ease, play, voice, pop, big, puff, burst, boom, model, mesh, puppet, halo, tag, solidMat, CAR_X, ROOF, spawn, nearest, shoot, tail, track: x => track(x),
    groundMat: ground.material, bedMat: bed.material, railMat,
    S: () => S, mode: () => mode, clock: () => clock, road: () => road, loot: k => lootDef[k], power: () => heroPower(), fare: () => Math.round(5 * lvl.coin),
    first: () => Meta.index === 0 && !(Meta.save.best[0] > 1) && S.night === 1,
    shake: k => { shake = max(shake, k); }, slow: k => { slowmo = k; }, sleepers: () => belts[0].update(cam.l.x, true),
    rope: (x, y, z) => tracer(V(hero.x, hero.obj.position.y + 1.2, hero.z), V(x, y, z), '#e8c38a', 1.4, 0.35),
    hurt(part, why = 'road') { hitTrain(S.max * part, false, why); S.cars.forEach((c, i) => hitTrain(c.max * part, false, why, i)); redness = 1; shake = 0.9; train.shake = 1.6; play('hurt'); },
    cars: () => cars, lords: () => lords, glowMat, ask, wheelGeo: r => wheelGeo.get(r), locoWheels: loco.def.wheels, earn: n => earn(n), debut: () => !(Meta.save.best[Meta.index] > 1), holding: () => !!touch && !drag || !!keys.Space,
    harm: (dmg, i, why, floor) => hitTrain(dmg, false, why, i, floor),
    sooner(from, keep = 0) {
      const d = min(from - train.x - 105, from - keep); if (d < 6 || fork) return 0;
      for (const r of road) if (!r.done && r.x > from - 1) { r.x -= d; r.obj.position.x -= d; }
      townX -= d; town.position.x = townX; for (const b of belts) b.update(train.x, true); return d;
    },
    fly(kind, n, x, y, z) {
      for (let i = 0; i < n; i++) { const obj = model(lootDef[kind]); scene.add(obj); items.push({ kind, n: 1, obj, state: 'fly', ride: true, quiet: true, t: 0, from: V(x - train.x + R(-0.8, 0.8), y + R(0.6), z), to: V(-5.8, 4.4, track(train.x - 5.8)) }); }
      if (kind !== 'crate') pop(kind === 'coal' ? L(`+${n} угля`, `+${n} coal`) : `+${n} ⚙`, train.x - 5.8, 6.4, 0);
    },
  }, trip = window.Trip(tripWorld);
  const cars = window.Cars({
    T, M, L, R, V, lv, scene, train, clamp, lerp, ease, play, voice, pop, big, puff, burst, boom, tracer, model, halo, tag, ask, hero, CAR_X, ROOF, LEN, SLOTS, track, trip, places: wagons, solidMat, tail,
    wheelGeo: r => wheelGeo.get(r), S: () => S, mode: () => mode, clock: () => clock, foes: () => foes, slots: () => slots, dropSlots, shifted, hurtFoe,
    shake: k => { shake = max(shake, k); }, slow: k => { slowmo = min(slowmo, k); }, harm: (dmg, i, why) => hitTrain(dmg, false, why, i),
  });

  // ---------- Боссы: bosses.js ----------
  const lords = window.Bosses({
    T, L, R, V, scene, train, clamp, lerp, ease, turn: (a, b, k) => turn(a, b, k), play, voice, pop, big, puff, burst, boom, tracer, halo, tag, cars, CAR_X, SLOTS, ROOF, solidMat, glowMat, tail, spawn, spit, freeze, hurtFoe,
    S: () => S, clock: () => clock, slots: () => slots, hit: (dmg, i) => hitTrain(dmg, true, 'boss', i), shake: k => { shake = max(shake, k); }, slow: k => { slowmo = min(slowmo, k); }, red: k => { redness = max(redness, k); },
    // Змей снял пушку с крыши и, если повезёт, вернул
    take(i) { const m = slots[i]; if (!m) return null; if (drag && drag.i === i) drag = null; slots[i] = null; train.group.remove(m.obj); m.obj.rotation.set(0, 0, 0); return { type: m.type, lvl: m.lvl, obj: m.obj }; },
    give(u, i) { if (slots[i] || i >= room()) i = freeSlot(); if (i < 0) return; setModule(i, u.type, u.lvl); play('place'); boom(train.x + SLOTS[i], ROOF + 1.5, 0, 260, '#9fffd0'); burst(train.x + SLOTS[i], ROOF + 1, 0, 18, { spark: true, color: '#9fffd0', a: 0.35, b: 0.04, g: 6, vx: train.v }, 6); },
  });

  // ---------- Особые ночи: nights.js ----------
  const nights = window.Nights({
    T, L, R, V, scene, sky, train, clamp, lerp, ease, play, voice, pop, big, puff, burst, boom, tracer, halo, tag, cars, lords, ROOF, SLOTS, glowMat, tail, hurtFoe, bossNight, toScreen, CHASE: 42, fly: tripWorld.fly, debut: tripWorld.debut,
    S: () => S, mode: () => mode, clock: () => clock, foes: () => foes, slots: () => slots, tough: () => tough(S.night), look: () => cam.l, shake: k => { shake = max(shake, k); }, slow: k => { slowmo = min(slowmo, k); }, red: k => { redness = max(redness, k); },
    harm: (dmg, i, why) => hitTrain(dmg, false, why, i), blow(x, z, fn) { impact = { x, z }; fn(); impact = null; },
    light: { moon, hemi, moonCore, moonDisc, stars: starMat, top: skyMat.uniforms.top.value, low: skyMat.uniforms.low.value, fog: scene.fog.color, ridge: ridgeMat.color },
  });

  const shop = window.Shop({
    T, L, R, V, scene, train, hero, town, clamp, lerp, ease, play, voice, pop, big, puff, burst, boom, model, halo, haloTex, tag, cars, CAR_X, STOP, places: wagons, wheels: wagons[0].def.wheels, solidMat, tail, armorDef, wheelGeo: r => wheelGeo.get(r),
    S: () => S, mode: () => mode, clock: () => clock, townX: () => townX, shake: k => { shake = max(shake, k); }, upgrade: id => upgrade(id),
  }), SHOP = shop.LIST, priceOf = shop.priceOf;

  // Подпись, которая у края экрана остаётся видна и показывает, куда смотреть
  function edge(id, str, x, y, z, color) {
    const p = toScreen(x, y, z), top = innerHeight < 500 ? 76 : 128, low = innerHeight - 130, side = p.x < 0 ? '◀ ' : p.x > innerWidth ? ' ▶' : '', off = side || p.y < top || p.y > low;
    tag(id, side === '◀ ' ? side + str : str + (side || (p.y < top - 60 ? ' ▲' : p.y > low ? ' ▼' : '')), x, y, z, color, off && { x: clamp(p.x, 0, innerWidth), y: clamp(p.y, top, low) });
  }

  // ---------- Город: находки (town.js) ----------
  const finds = window.Finds({
    T, M, L, R, V, town, hero, train, lerp, clamp, ease, play, pop, big, puff, burst, boom, model, puppet, halo, tag, trip, lv, tail, spawn, hurtFoe, dropLoot, addNoise, earn, pushOut, around, houses: HOUSES,
    S: () => S, clock: () => clock, townX: () => townX, foes: () => foes, shake: k => { shake = max(shake, k); }, slow: k => { slowmo = k; },
    lay(kind, n, x, z) { const obj = model(lootDef[kind]); scene.add(obj); const it = { kind, n, obj, state: 'pop', x, y: 0.4, z, vx: 0, vy: 0, vz: 0, t: 0, shy: true }; items.push(it); return it; },
    progress(k) { S.busy = k; },
    edge,
  });

  // ---------- Депо: дома спасённых (yard.js) ----------
  const yard = window.Yard({ M, L, R, V, scene, train, play, big, pop, puff, burst, boom, model, puppet, halo, tag, trip, fly: tripWorld.fly, night: () => S.night });
  const lurk = window.Lurk({ M, L, R, scene, train, halo, voice, tag, toScreen, solidMat, glowMat, clamp, lerp, ease, shake: v => { shake = max(shake, v); } });

  // ---------- Город: вылазка ----------
  // Мастера у поезда берут детали сами (shop.js), здесь только то, что покупка меняет в поезде
  function upgrade(id) {
    S.up[id]++; play('merge'); shake = max(shake, 0.3);
    if (id === 'wagon') {
      const kind = S.offer || 'plain', sale = shop.sale, n = S.wagons, what = cars.KINDS[kind];
      if (n >= CARS) cars.refit(S.cars.findIndex(c => c.kind === 'plain' && !c.loose), kind); else { cars.add(kind, 1, sale && sale.obj ? max(2, CAR_X[n] + STOP - sale.x) : 34); play('train'); }
      big(what.name + '!', '#7fe0c0');
    }
    if (id === 'armor') { showArmor(S.up.armor); cars.rescale(); }
    shop.done(id);
  }
  const heroPower = () => (1 + 0.6 * S.up.rifle) * (1 + 0.15 * lv('rifle')), HERO_SHOT = ['#ffffff', '#bff4ff', '#8fffd8', '#ffb8ff', '#ffe28a', '#ffb0a0', '#f4fbff'], shotColor = () => HERO_SHOT[min(S.up.rifle, 6)];
  // Чем тяжелее добыча, тем медленнее бег: ящик весит как два с лишним угля. «Крепкая спина» облегчает ношу
  const WEIGHT = { coal: 1, scrap: 0.7, crate: 2.2 }, burden = () => min(0.4, hero.pack.reduce((a, it) => a + (WEIGHT[it.kind] || 1), 0) * 0.034 * (1 - 0.14 * lv('back')));
  function raid(dt) {
    if (rescue && rescue.on()) { shop.step(dt); lightPorch(true, dt); progress.visible = false; return rescue.step(dt); }
    shop.step(dt);
    // Движение героя
    let ix = 0, iz = 0;
    if (stick) { ix = stick.dx; iz = stick.dy; }
    if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1;
    if (keys.KeyW || keys.ArrowUp) iz -= 1; if (keys.KeyS || keys.ArrowDown) iz += 1;
    const l = hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; }
    hero.cold = max(0, (hero.cold || 0) - dt);
    const load = burden(), speed = 7 * (1 + 0.05 * lv('legs')) * (1 - load) * (hero.cold > 0 ? 0.55 : 1);
    hero.vx = lerp(hero.vx, ix * speed, ease(14, dt)); hero.vz = lerp(hero.vz, iz * speed, ease(14, dt));
    hero.x += hero.vx * dt; hero.z += hero.vz * dt;
    hero.x = clamp(hero.x, townX - 28, townX + 28); hero.z = clamp(hero.z, -29, -2.5);
    for (const h of HOUSES) pushOut(hero, townX + h.x, h.z, h.obj.def.size, 0.45); for (const b of shop.BLOCKS) pushOut(hero, townX + b.x, b.z, b.obj.def.size, 0.2);
    S.busy = 0; const tale = finds.step(dt);
    hero.safe = max(0, hero.safe - dt);
    const v = hypot(hero.vx, hero.vz);
    if (v > 1 && R() < dt * 7) puff(hero.x, 0.1, hero.z, { a: 0.15, b: 0.5, life: 0.5, vy: 0.5, color: '#66748f' });

    // Бочки
    for (const c of clutter) if (c.obj.visible) pushOut(hero, townX + c.x, c.z, [c.w, c.d], 0.35);
    for (const b of barrels) if (b.whole && hypot(townX + b.x - hero.x, b.z - hero.z) < 1.15) {
      b.whole = false; b.obj.visible = false; shake = max(shake, 0.12); play('grab');
      burst(townX + b.x, 0.6, b.z, 9, { color: '#8a5f45', a: 0.35, b: 0.08, g: 9 }, 4);
      dropLoot(R() < 0.5 ? 'coal' : 'scrap', townX + b.x, b.z); addNoise(4);
    }
    // Обыск домов
    let at = null;
    for (const h of HOUSES) if (h.n > 0 && hypot(townX + h.dx - hero.x, h.dz - hero.z) < 1.9) at = h;
    if (at && v < 6.9) {
      if (S.search !== at) { S.search = at; S.searchT = 0; play('door'); play('search'); }
      S.searchT += (dt / 1.25) * (1 + 0.15 * lv('hands'));
      if (R() < dt * 14) puff(townX + at.dx + R(-0.6, 0.6), R(0.4, 2), at.dz - 1.2, { a: 0.1, b: 0.5, life: 0.6, color: '#c99a6a' });
      if (S.searchT >= 1) {
        S.searchT = 0; at.n--; addNoise(12); play('loot'); shake = max(shake, 0.18);
        const gives = { coal: ['coal', 'coal'], shop: ['scrap', 'scrap', 'scrap', 'coal', 'coal'], forge: ['crate', 'scrap', 'coal'], depot: ['crate', 'coal', 'coal', 'scrap'] }[at.id];
        if (at.id === 'shop' && LOC[S.loc].scrap > 1) gives.push('scrap', 'scrap', 'scrap');
        for (const k of gives) dropLoot(k, townX + at.dx, at.dz - 0.4);
        if (!at.n) { at.glowMesh.material.color.set('#20283c'); at.halo.visible = at.mark.visible = at.markHalo.visible = false; }
      }
    } else S.search = null;
    progress.visible = !!S.search || S.busy > 0;
    if (progress.visible) { progress.position.set(hero.x, 0.12, hero.z); progress.geometry.setDrawRange(0, Math.floor(min(1, S.search ? S.searchT : S.busy) * 48) * 6); }

    // Разгрузка у поезда
    if (hero.z > -4.9 && hero.x > train.x - tail() && hero.x < train.x + 1) {
      S.unload = (S.unload || 0) - dt;
      if (hero.pack.length && S.unload <= 0) {
        S.unload = 0.09;
        const it = hero.pack.pop(); it.state = 'fly'; it.t = 0; it.from = it.obj.position.clone();
        it.to = it.kind === 'crate' ? V(train.x + SLOTS[max(0, freeSlot())], ROOF + 0.5, 0) : V(train.x - 5.8, 3, 0);
      }
    }
    if (extra() && R() < dt * (4 + extra() * 3)) flame(0.34, 0.45 + extra() * 0.05);
    // Шум, орда
    addNoise(dt * 0.7);
    if (S.noise >= 100 && !S.horde) {
      S.horde = true; big(L('ОРДА!', 'THE HORDE!'), '#ff6a5c'); play('ambush'); shake = 0.8; slowmo = 0.35;
      for (let i = 0; i < 16; i++) edgeSpawn(i % 5 === 4 ? 'brute' : i % 2 ? 'runner' : 'walker');
    }
    S.spawnT -= dt;
    if (S.spawnT <= 0) { S.spawnT = (S.horde ? 0.8 : lerp(5.5, 1.5, S.noise / 100) * R(0.7, 1.3)) / LOC[S.loc].foes; edgeSpawn(special(0.7) || (R() < 0.25 + S.noise / 250 ? 'runner' : 'walker')); }

    // Стрельба героя
    hero.cd -= dt;
    const t = nearest(hero.x, hero.z, 9.5);
    if (t) {
      hero.aim = atan2(-(t.z - hero.z), t.x - hero.x);
      if (hero.cd <= 0 && !S.search) {
        hero.cd = 0.42; addNoise(0.5); hero.kick = 0.1;
        shoot(V(hero.x + cos(hero.aim) * 1.3, 1.2, hero.z - sin(hero.aim) * 1.3), t, (1 + 0.25 * (S.night - 1)) * heroPower(), S.up.rifle ? shotColor() : '#ffe08a', 1 + min(6, S.up.rifle) * 0.3);
      }
    } else hero.aim = null;

    // Твари гонятся за героем
    for (const f of foes) {
      const d = FOE[f.type], lure = finds.lure(f), aim = lure || hero, dx = aim.x - f.x, dz = aim.z - f.z, k = hypot(dx, dz) || 1, keep = lure ? 2.6 : f.type === 'spitter' ? 7 : f.type === 'shaman' ? 6 : d.r + 0.55 + (f.big ? 0.8 : 0);
      if (f.type === 'flyer') f.y = 1.3 + sin(f.ph * 0.4) * 0.25;
      if (f.type === 'spitter' && !lure) { f.cd = (f.cd === undefined ? 1.5 : f.cd) - dt; if (k < 9 && f.cd <= 0) { f.cd = 3; spit(f); } }
      if (k > keep) move(f, dx / k, dz / k, d.run * f.v * (f.slow > 0 ? 0.5 : 1), dt);
      else if (lure) f.ph += dt * 9;
      else if (f.type === 'bomber') { blast(f, true); hurtHero(dx / k, dz / k); hurtFoe(f, 1e9); }
      else if (keep < 3) hurtHero(dx / k, dz / k);
      if (hero.hp <= 0) {
        for (const it of hero.pack) Object.assign(it, { state: 'lost', t: 0, vx: R(-5, 5), vy: R(3, 7), vz: R(-5, 5), x: hero.x, y: 1.5, z: hero.z }); hero.pack = [];
        return rescue ? rescue.start() : wounded();
      }
      if (f.z > -2.4) f.z = -2.4;
      if (f.type !== 'flyer') around(f, aim, d.run * f.v * dt, d.r);
    }
    moveBolts(dt);

    // Отправление
    const ready = S.coal >= S.need, fromCab = hypot(townX + cabRing.position.x - hero.x, cabRing.position.z - hero.z), atCab = fromCab < 1.7 && S.away;
    if (fromCab > 2.6) S.away = true;
    cabRing.visible = !lightPorch(ready, dt, fromCab < 5) && ready; cabRing.scale.setScalar(1 + sin(clock * 5) * 0.06);
    if (ready && atCab && !hero.pack.length) { S.board = (S.board || 0) + dt; if (finds.lonely()) tag('lonely', L('Без спутника? ', 'Leave them behind? ') + Math.ceil(3 - S.board), hero.x, 3.6, hero.z, '#ff8a7a'); if (S.board > (finds.lonely() ? 3 : 0.55)) return go('chase'); } else S.board = 0; // спутника ждём: можно сойти с круга и вернуться за ним
    const carry = hero.pack.length;
    const buy = !S.horde && !shop.near && SHOP.some(p => p.id !== 'fix' && priceOf(p) && S.scrap >= priceOf(p) - (S.paid[p.id] || 0)), craft = shop.hint();
    hint(S.horde && !ready ? L('Орда рядом! Неси уголь к поезду', 'The horde is close! Bring coal to the train')
      : tale ? tale
      : carry > 3 || (ready && carry) ? L('Отнеси добычу к вагонам', 'Carry the loot to the wagons')
      : craft ? craft
      : buy ? L('Деталей хватает: подойди к мастеру у поезда', 'Enough scrap: visit a craftsman by the train')
      : ready && !S.horde && armed() < 3 ? L('Угля хватит, но оружия мало: обыщи дом с ящиком', 'Enough coal, but few weapons: search a house with a crate')
      : ready ? (S.horde ? L('Беги в кабину!', 'Run to the cab!') : extra() >= STOKE.max ? L('Топка полна. Пора ехать!', 'The furnace is full. Time to go!') : bossNight(S.night) ? L('Угля хватит. С лишним углём стая отстанет. Уезжай или рискни ещё', 'Enough coal. Extra coal leaves the pack behind. Go or risk more') : extra() ? L(`Рассвет ближе на ${secs(extra())} с. Уезжай или рискни ещё`, `Dawn is ${secs(extra())}s closer. Leave or risk more`) : L('Угля хватит. Лишний уголь приблизит рассвет', 'Enough coal. Extra coal brings dawn closer'))
      : S.delivered ? HOUSES.some(h => h.id === 'coal' && h.n) ? L(`Нужно угля: ${S.need - S.coal}`, `Coal needed: ${S.need - S.coal}`) : L(`Нужно угля: ${S.need - S.coal}. Он есть и в других домах`, `Coal needed: ${S.need - S.coal}. Other houses have some too`) : S.search ? L('Обыскиваю…', 'Searching…') : L(`Нужно угля: ${S.need - S.coal}. Подойди к светящейся двери`, `Coal needed: ${S.need - S.coal}. Go to a glowing door`));
  }
  // Раненого втащили в кабину: поезд уходит, рюкзак потерян, вагон помят
  function wounded() {
    const short = max(0, S.need - S.coal), last = S.cars.length - 1, size = last < 0 ? S.max : S.cars[last].max; hitTrain(size * (0.3 + short * 0.05), false, 'town', last); S.coal = max(S.coal, S.need); go('chase'); big(S.left ? L('Тебя втащили в кабину, спутник остался', 'Dragged aboard. Your companion was left behind') : short ? L('Тебя втащили! Угля мало, топим досками вагона', 'Dragged aboard! Short on coal, burning wagon planks') : L('Тебя втащили в кабину, рюкзак потерян', 'Dragged aboard. The backpack is lost'), '#ff6a5c');
  }
  const rescue = Arts && Arts.has('p_stoker') && Arts.has('driver') ? window.Rescue({ V, R, L, hero, scene, train, lerp, clamp, ease, play, puff, burst, boom, tracer, big, hurtFoe, ROOF, person: r => Arts.person('p_' + r), foes: () => foes, slow: k => { slowmo = k; }, shake: k => { shake = max(shake, k); }, leave: () => wounded() }) : null;
  function edgeSpawn(type) {
    const k = R(), f = k < 0.36 ? [townX + R(-28, 28), -31] : k < 0.68 ? [townX - 33, R(-28, -5)] : [townX + 33, R(-28, -5)];
    const e = spawn(type, f[0], f[1]); if (e) burst(f[0], 0.6, f[1], 4, { color: '#3a3358', a: 0.9, b: 0.2 }, 1.5);
  }
  function pushOut(o, cx, cz, [w, d], r) {
    const px = w / 2 + 0.2 + r - abs(o.x - cx), pz = d / 2 + 0.2 + r - abs(o.z - cz);
    if (px <= 0 || pz <= 0) return;
    if (px < pz) o.x += px * (o.x < cx ? -1 : 1); else o.z += pz * (o.z < cz ? -1 : 1);
  }
  // Обойти дом: упёрся в стену, скользи вдоль неё к тому углу, через который до цели ближе.
  function around(o, goal, step, r) {
    let hit = false;
    for (const h of [...HOUSES, ...shop.BLOCKS]) {
      const x = o.x, z = o.z, cx = townX + h.x, [w, d] = h.obj.def.size; pushOut(o, cx, h.z, h.obj.def.size, r);
      const ax = o.x !== x ? 'z' : o.z !== z ? 'x' : null; if (!ax) continue; hit = true;
      const c = ax === 'z' ? h.z : cx, half = (ax === 'z' ? d : w) / 2 + 0.4 + r, way = k => abs(c + k * half - o[ax]) + abs(c + k * half - goal[ax]);
      // Цель по ту же сторону стены: обычное движение уже ведёт куда надо
      const past = ax === 'z' ? (goal.x - cx) * (o.x - cx) > 0 && abs(goal.x - cx) > w / 2 : (goal.z - h.z) * (o.z - h.z) > 0 && abs(goal.z - h.z) > d / 2; if (past) continue;
      if (!o.turn) o.turn = way(1) <= way(-1) ? 1 : -1; o[ax] += o.turn * step;
    }
    if (!hit) o.turn = 0;
  }
  function move(f, dx, dz, v, dt) { f.x += dx * v * dt; f.z += dz * v * dt; f.rot = turn(f.rot, atan2(-dz, dx), ease(9, dt)); f.ph += dt * FOE[f.type].step * f.v; }
  const turn = (a, b, k) => a + (((((b - a) % (2 * PI)) + 3 * PI) % (2 * PI)) - PI) * k;
  function shoot(from, f, dmg, color, width, byHero) {
    const to = f.type === 'boss' ? lords.point(f) : f.take ? V(f.x, f.y, f.z) : V(f.x, f.y + FOE[f.type].h, f.z);
    tracer(from, to, color, width); boom(from.x, from.y, from.z, 30, color); play('shot', byHero ? 'rifle' : 'gun');
    puff(to.x, to.y, to.z, { spark: true, a: 0.4, b: 0.05, life: 0.14, vy: 0, color: '#fff0c0' });
    hurtFoe(f, dmg, byHero);
  }

  // ---------- Погоня ----------
  const CHASE = 42, GOLD_AT = 15, GOLD_RUN = 9;
  // Новая тварь в этой погоне: пять секунд объясняем, что с ней делать.
  const TIPS = {
    shaman: L('Шаман прикрывает стаю щитом. Сначала бей его!', 'The shaman shields the pack. Shoot it first!'),
    flyer: L('Летун сел на модуль, и тот молчит. Сбей его!', 'A flyer jammed a module. Shoot it off!'),
    bomber: L('Подрывник! Взорви его, пока он далеко', 'A bomber! Blow it up while it is far away'),
    spitter: L('Плевун морозит модули. Лёд сбивай касаниями', 'Spitters freeze modules. Tap the ice to break it'),
  };
  function tip() {
    for (const f of foes) if (TIPS[f.type] && f.hp > 0 && S.met[f.type] === undefined && f.born > 0.8 && (f.type !== 'flyer' || f.on)) S.met[f.type] = S.chase;
    const now = Object.keys(S.met).find(t => S.chase - S.met[t] < 5 && foes.some(f => f.type === t && f.hp > 0));
    return now ? TIPS[now] : '';
  }
  // Особая тварь рейса или ничего. Доли заданы в Meta.LEVELS.
  function special(k = 1) { let r = R() / k; for (const [type, part] of Object.entries(lvl.special)) { if (r < part) return type; r -= part; } return null; }
  const waveType = wave => special() || (R() < 0.05 + wave * 0.1 ? 'brute' : R() < 0.42 ? 'runner' : 'walker');
  // ---------- Диверсанты: во второй половине погони один лезет к тормозу, другой к кабелю лучшего модуля. Одному машинисту обоих не успеть. ----------
  const PLOT_AT = 28.5, PLOT_WORK = 5, PLOT_GUNS = 0.35;
  function sabotage(dt) {
    if (S.meet > 0) { S.meet -= dt; slowmo = 0.32; } // первая встреча: время замирает, камера показывает обоих
    if (S.brake > 0) { S.brake -= dt; train.v = max(8, train.v - dt * 9); if (R() < dt * 30) for (const w of train.wheels.filter(w => w.car === S.wagons - 1).slice(-4)) puff(train.x + w.position.x, 0.4, w.position.z * 1.2, { spark: true, color: '#ffb35c', a: 0.22, b: 0.03, life: 0.4, vx: train.v * 0.7, vy: R(1, 3), g: 9 }); }
    if (S.plot || S.chase < PLOT_AT || nights.on === 'storm' || bossNight(S.night) || S.night < (Meta.index < 2 ? 3 : 2) || foes.some(f => f.gold && f.hp > 0)) return;
    S.plot = 1; const best = slots.map((m, i) => [m ? m.lvl : 0, i]).filter(p => p[0]).sort((a, b) => b[0] - a[0])[0], side = R() < 0.5 ? 1 : -1;
    while (foes.length > CAP - 2) foes.shift();
    const add = (plot, x, z, side) => { const f = spawn('runner', x, z); if (f) Object.assign(f, { plot, side, big: 1.5, work: 0, hp: 14 * 1.3 * heroPower(), full: 14 * 1.3 * heroPower() }); return f; };
    add('brake', train.x - tail() - 15, side * 5, side); if (best) { const f = add('cable', train.x + SLOTS[best[1]] - 17, -side * 15, -side); if (f) f.slot = best[1]; }
    play('alarm'); play('ambush');
  }
  const plotAt = f => f.plot === 'brake' ? [train.x - tail() - 1.6, f.side * 0.9] : [train.x + SLOTS[f.slot], f.side * 1.9];
  function movePlot(f, dt) {
    const [x, z] = plotAt(f), near = hypot(x - f.x, z - f.z) < 0.8 || f.work > 0;
    if (!near) { f.x += (train.v + clamp((x - f.x) * 1.6, -11, 11)) * dt; f.z += clamp(z - f.z, -7, 7) * dt; f.rot = turn(f.rot, 0, ease(6, dt)); f.ph += dt * 15; return; }
    f.x = x; f.z = z; f.y = lerp(f.y, f.plot === 'brake' ? 0.5 : 1.1, ease(6, dt)); f.rot = f.plot === 'brake' ? 0 : f.side * PI / 2; f.ph += dt * 13; if (S.meet === undefined) S.meet = Meta.first('plot') ? 1.3 : 0; if (!(S.meet > 0)) f.work += dt / PLOT_WORK;
    if (f.plot === 'cable' && !slots[f.slot]) { f.work = min(f.work, 0.99); if ((f.idle = (f.idle || 0) + dt) > 1.5) return hurtFoe(f, 1e9); } // модуль переставили: резать нечего
    if ((f.link = (f.link || 0) - dt) <= 0) {
      f.link = 0.07;
      if (f.plot === 'brake') { let p = V(f.x + 0.4, 1.7, f.z); for (let i = 1; i <= 3; i++) { const q = V(lerp(f.x, train.x - tail() + 2.5, i / 3), lerp(1.7, 1.2, i / 3) + (i < 3 ? R(-0.25, 0.1) : 0), lerp(f.z, 0, i / 3)); tracer(p, q, '#ffb35c', 2.2, 0.1); p = q; } }
      else { const a = V(f.x, 2.2, f.z), b = V(x, ROOF + 0.4, f.side * 0.6), m = a.clone().lerp(b, 0.5).add(V(R(-0.6, 0.6), R(-0.2, 0.5), 0)); tracer(a, m, '#7fe6ff', 2, 0.1); tracer(m, b, '#7fe6ff', 2, 0.1); }
      puff(f.plot === 'brake' ? x + 2.5 : x, f.plot === 'brake' ? 1.2 : 2.8, f.z * 0.6, { spark: true, color: f.plot === 'brake' ? '#ffb35c' : '#7fe6ff', a: 0.25, b: 0.04, g: 8, vx: train.v * 0.8, vy: R(1, 4), life: 0.5 });
    }
    if (f.work < 1) return;
    hurtFoe(f, 1e9); shake = max(shake, 0.7);
    if (f.plot === 'brake') { S.brake = 3; S.chase = max(PLOT_AT - 1, S.chase - 4); play('brake'); big(L('Поезд тормозит! Рассвет дальше', 'Brakes locked! 4 more seconds until dawn'), '#ff6a5c'); for (let i = 0; i < 2; i++) spawn(i % 2 ? 'runner' : 'walker', train.x - tail() - R(8, 16), (i % 2 ? 1 : -1) * R(2, 8)); }
    else if (slots[f.slot]) { slots[f.slot].jam = 9; play('snap'); play('hurt'); big(L(`${NAMES[slots[f.slot].type]} молчит 9 секунд!`, `${NAMES[slots[f.slot].type]} is out for 9 seconds!`), '#ff6a5c'); boom(train.x + SLOTS[f.slot], ROOF + 1, 0, 160, '#7fe6ff'); }
  }
  const flame = (life, k = 1) => puff(train.x + loco.def.chimney[0] + R(-0.12, 0.12), loco.def.chimney[1] + 0.1, track(train.x + loco.def.chimney[0]) + R(-0.14, 0.14), { spark: true, color: ['#6e1802', '#7a2a06', '#8a4410'][Math.floor(R(3))], a: (life > 0.5 ? 0.17 : 0.46) * k, b: 0.04, vx: train.v * (life > 0.5 ? 0.6 : 0.93), vy: R(4, 8) * k, vz: R(-0.5, 0.5), life });
  // Лишний уголь летит в топку в начале погони. Обычная ночь: рассвет ближе. Ночь босса: поезд отрывается, твари приходят реже.
  function stoke(dt) {
    S.fire = max(0, S.fire - dt * 0.8);
    if (S.rush > 0) { S.rush -= dt; for (const f of foes) if (!f.cling && f.type !== 'boss' && !f.gold && !f.plot) f.x -= dt * 8; }
    if (S.fire > 0.15) for (let i = R() < dt * 13 * S.fire ? 2 : 0; i--;) flame(i ? 0.3 : 0.62);
    if (!(S.stoke > 0) || (S.stokeT -= dt) > 0) return;
    S.stoke--; S.stokeT = 0.3; const obj = model(lootDef.coal); obj.scale.setScalar(1.5); scene.add(obj);
    items.push({ kind: 'heat', n: 1, obj, state: 'fly', ride: true, quiet: true, t: 0, from: V(-8.2, 4, R(-0.4, 0.4)), to: V(-2.7, 3, 0), last: !S.stoke });
  }
  function burn(it) {
    const boss = bossNight(S.night); S.heat++; S.fire = min(1.6, S.fire + 0.45); if (!boss) S.chase += STOKE.sec;
    voice('furnace', 'steam'); shake = max(shake, 0.16); boom(train.x - 2.7, 3.4, 1.6, 150, '#ff9a4a'); burst(train.x - 0.95, 4.7, 0, 5, { spark: true, color: '#ffb04a', a: 0.4, b: 0.05, g: 5, vx: train.v }, 4);
    if (it.last) { S.rush = 2; shake = max(shake, 0.45); voice('boost', 'horn'); big(boss ? L('Жарче! Стая отстаёт', 'Full heat! The pack falls behind') : L(`Жарче! Рассвет ближе на ${secs(S.heat)} с`, `Full steam! Dawn is ${secs(S.heat)}s closer`), '#ffb35c'); }
  }
  function chase(dt) {
    S.chase += dt; stoke(dt);
    train.v = min(17 + S.fire * 3, train.v + dt * (train.v < 5 ? 1.7 : S.fire > 0.3 ? 7 : 3));
    const last = bossNight(S.night), wave = min(last ? DUEL.wave : 1, S.chase / CHASE);
    S.spawnT -= dt;
    if (S.spawnT <= 0 && (last ? !S.bossDead && !S.rising : S.chase < CHASE)) {
      S.spawnT = lerp(0.85, 0.3, wave) * (last ? DUEL.calm * (lvl.calm || 1) * (S.hard ? 0.9 : 1) * (1 + STOKE.rest * S.heat) : 1) * (sin(S.chase * 0.55) > 0.55 ? 0.45 : 1.1) * R(0.6, 1.4) / (last ? 1.12 : LOC[S.loc].foes) / nights.foes / (1 + 0.1 * (min(S.night, 6) - 1)); // волны с передышками
      const type = waveType(wave), side = R() < 0.5 ? -1 : 1;
      if (R() < 0.75) spawn(type, train.x - tail() - R(20, 28), side * R(1, 13)); else spawn(type, train.x - R(4, tail() - 4), side * R(20, 25));
    }
    if (last && !S.boss && S.chase > 7) {
      S.boss = spawn('boss', train.x - tail() - 26, -9) || foes.pop() && spawn('boss', train.x - tail() - 26, -9);
      document.body.classList.add('duel'); lords.enter(S.boss); big(bossName().toUpperCase(), '#ff6a5c'); play('boss'); bossTune(); shake = 1; slowmo = 0.4; $('noise').style.opacity = 1;
    }
    trainFoes(dt); fireAll(dt); playerFire(dt); moveBolts(dt); nights.step(dt);
    if (S.hull <= 0) { S.hull = 0; shake = 1; go('lost'); return; }
    // Раз за ночь мимо проносится золотая тварь: занятие для машиниста в середине погони.
    if (!last && !S.golden && S.chase > GOLD_AT) { S.golden = true; const f = spawn('runner', train.x - tail() - 14, 7); if (f) { f.gold = 0.01; f.hp = 9 * 1.3 * heroPower(); play('golden'); } }
    sabotage(dt);
    const gold = foes.some(f => f.gold && f.hp > 0), note = tip(), duo = foes.filter(f => f.plot && f.hp > 0), plot = duo.length;
    const care = cars.hint(), told = lords.hint() || nights.hint();
    if (S.rising) hint(S.rising > RISE.lie - 0.9 ? L('Это ещё не конец…', 'It is not over yet…') : S.mended ? L('Команда латает поезд', 'The crew patches up the train') : '');
    else if (care) hint(care);
    else if (told) hint(told);
    else if (cars.burning() >= 0) hint(cars.hint('fire'));
    else if (gold) hint(L('Стреляй в золотую сам: модули её не видят', 'Shoot the golden beast yourself. Your guns ignore it.'));
    else if (plot) hint(S.meet > 0 ? L('Они ломают поезд! Держи палец на одном, потом на другом', 'Saboteurs! Press and hold each one to shoot') : duo.length > 1 ? L('Двое ломают поезд: решай, кого бить первым', 'Two are wrecking the train: decide who to stop first') : duo[0].plot === 'brake' ? L('Остался один: спаси тормоз!', 'One left! Save the brakes!') : L('Остался один: спаси провод!', 'One left! Protect the cable!'));
    else if (note) hint(note);
    else if (S.boss && S.boss.risen && S.boss.born < 5) hint(L('Он злее прежнего: бей, пока замахивается', 'It is angrier now: hit it while it winds up'));
    else if (S.chase > 7) hint(slots.some((a, i) => a && slots.some((b, j) => j > i && b && a.type === b.type && a.lvl === b.lvl && a.lvl < 5)) ? L('Есть два одинаковых модуля: соедини их', 'Two matching modules: drag them together') : '');
    if (S.boss && S.boss.hp > 0) { const hot = max(S.boss.risen ? 0.5 : 0, clamp((0.62 - S.boss.hp / (S.boss.full || bossHp(S.night))) / 0.36, 0, 1)); score('heat', hot); snd('heat', hot); } // чем ближе победа, тем злее музыка
    if (S.bossDead) S.bossDead += dt; if (S.rising) rising(dt);
    if (!last) dawn = clamp((S.chase - CHASE + 10) / 10, 0, 1) * 0.24; // к концу погони небо светлеет
    if (last ? S.bossDead > 3.4 : S.chase > CHASE) go('dawn');
  }
  // Пока он лежит, стая отстаёт, а поезд не получает урона: это передышка. Без тела (снесён отладкой) встаёт сразу.
  function rising(dt) {
    S.rising += dt; for (const f of foes) if (!f.cling) f.x -= dt * 7;
    const b = fallen.find(b => b.rise); if (b && b.t < RISE.lie + RISE.up) return;
    fallen = fallen.filter(o => o !== b); S.rising = 0; if (foes.length >= CAP) foes.pop();
    const f = S.boss = spawn('boss', b ? b.x : train.x - tail() - 14, b ? b.z : 2); f.full = f.hp *= RISE.hp[+S.hard];
    f.born = 1; lords.enter(f, true);
    big(L(`${lord().name.toUpperCase()} ВОССТАЛ!`, `${lord().name.toUpperCase()} RISES!`), '#ff4f74'); voice('bossRise', 'boss'); bossTune({ rate: 1.0595, heat: 0.5 }); shake = 1.3; redness = 0.6; slowmo = 0.3; $('noise').style.opacity = 1; boom(f.x + 2, 6, f.z + 3, 700, '#ff2f5e');
    for (let i = 0; i < 40; i++) { const a = i / 40 * 2 * PI; puff(f.x, 0.6, f.z, { vx: train.v * 0.8 + cos(a) * 17, vz: sin(a) * 17, vy: R(0.5, 2), a: 0.7, b: 2.4, life: 0.8, color: '#4a2448' }); }
    burst(f.x, 5, f.z, 40, { spark: true, color: '#ff3f6e', a: 0.6, b: 0.06, g: 5, vx: train.v * 0.7 }, 13);
  }
  // Особые твари у поезда. true: тварь обработана здесь.
  function moveSpecial(f, dt) {
    if (f.plot) { movePlot(f, dt); return true; }
    if (f.gold) {
      // Обгоняет поезд от хвоста к носу и убегает вперёд. Модули её не видят, попасть может только машинист.
      f.gold += dt; const k = f.gold / GOLD_RUN, x = train.x + lerp(-tail() - 6, 5, k) + (k > 1 ? (k - 1) * 90 : 0);
      f.x = lerp(f.x + train.v * dt, x, ease(4, dt)); f.z = lerp(f.z, f.side * (innerWidth < innerHeight ? 4 : 6.5) * (1 + sin(f.gold * 1.7) * 0.2), ease(3, dt)); f.rot = turn(f.rot, 0, ease(6, dt)); f.ph += dt * 17;
      if (R() < dt * 14) puff(f.x - 0.5, R(0.4, 1.8), f.z, { spark: true, color: '#ffd070', a: 0.3, b: 0.05, life: 0.7, vy: R(1, 2) });
      if (k > 1.35) hurtFoe(f, 1e9);
      return true;
    }
    const d = FOE[f.type], v = d.rel * f.v * (f.slow > 0 ? 0.4 : 1), to = (x, side, near) => { const dx = x - f.x, dz = side + track(x) - f.z; f.x += (train.v + clamp(dx * 1.5, -v, v)) * dt; f.z += clamp(dz, -v * 0.5, v * 0.5) * dt; f.rot = turn(f.rot, atan2(-clamp(dz, -3, 3), 9), ease(6, dt)); f.ph += dt * d.step * 1.4; return hypot(dx, dz) < near; };
    if (f.type === 'spitter') {
      f.off = clamp(f.off, 6, tail()); to(train.x - f.off, f.side * 7.5, 1); f.cd = (f.cd === undefined ? R(1, 2.5) : f.cd) - dt;
      if (f.cd <= 0 && abs(train.x - f.off - f.x) < 6) { f.cd = 4.2; const live = slots.map((m, i) => (m && !(m.ice > 0) ? i : -1)).filter(i => i >= 0); if (live.length) spit(f, live[Math.floor(R(live.length))]); else hitTrain(3 * bite(), false, 'spitter', cars.at(f.x)); }
      return true;
    }
    if (f.type === 'shaman') { to(train.x - tail() * 0.6, f.side * 10, 1); if (R() < dt * 6) puff(f.x + R(-1, 1), 2.4, f.z + R(-1, 1), { spark: true, color: '#d06aff', a: 0.3, b: 0.05, life: 0.5 }); f.link = (f.link || 0) - dt; if (f.link <= 0) { f.link = 0.07; foes.filter(o => o !== f && o.hp > 0 && !o.gold && o.type !== 'shaman' && o.type !== 'boss' && hypot(o.x - f.x, o.z - f.z) < 9).slice(0, 4).forEach(o => tracer(V(f.x, 2.8, f.z), V(o.x, o.y + FOE[o.type].h, o.z), '#b04aff', 1.3, 0.09)); } return true; }
    if (f.type === 'bomber') { if (to(train.x - f.off, f.side * 1.75, 0.9)) { blast(f, true); hitTrain(9 * bite(), false, 'bomber', cars.at(f.x)); redness = 0.6; train.shake = 1.2; hurtFoe(f, 1e9); } return true; }
    if (f.type === 'flyer') {
      // Выбирает модуль и садится на него: модуль молчит, пока летун жив.
      if (f.perch === undefined || !slots[f.perch]) { const live = slots.map((m, i) => (m ? i : -1)).filter(i => i >= 0); f.perch = live.length ? live[Math.floor(R(live.length))] : undefined; }
      const at = to(train.x + (f.perch === undefined ? -8 : SLOTS[f.perch]), 0, 0.8);
      if (at && !f.on) play('flap'); f.y = lerp(f.y, at ? ROOF + 1.6 : ROOF + 3.2, ease(3, dt)); f.on = at;
      if (at) { hitTrain(d.dmg * bite() * dt, false, f.type, f.perch === undefined ? cars.at(f.x) : f.perch >> 1); if (f.perch !== undefined && slots[f.perch]) slots[f.perch].jam = 0.2; }
      return true;
    }
    return false;
  }
  // Укус стаи тяжелеет от рейса к рейсу, как и сама стая
  const BITE = [1, 1.25, 1.45, 1.7, 1.9, 1.8], bite = () => BITE[Meta.index] * Math.pow(1.12, max(0, S.night - NIGHTS));
  function trainFoes(dt) {
    for (const f of foes) {
      if (f.hp <= 0) continue;
      if (f.ride) continue; // его унёс оторвавшийся вагон
      if (f.type === 'boss') { lords.step(dt); continue; }
      if (f.wait) { if (train.x > f.wait) { f.wait = 0; f.off = R(5, tail() - 1); } const a = clock * 1.3 + f.home[0]; f.x = f.home[0] + sin(a) * 1.3; f.z = f.home[1] + cos(a) * 0.8; f.rot = -a; f.ph += dt * 9; continue; }
      if (moveSpecial(f, dt)) continue;
      const d = FOE[f.type], tx = train.x - f.off, tz = track(tx) + f.side * 1.75, dx = tx - f.x, dz = tz - f.z, k = hypot(dx, dz);
      if (f.cling > 0 || k < 0.7) {
        // Запрыгнул на вагон
        if (!f.cling) voice('gnaw'); f.cling += dt; f.x = tx; f.z = tz; f.y = min(1.1, f.cling * 5); f.rot = f.side * PI / 2; f.ph += dt * 10;
        hitTrain(d.dmg * bite() * dt, false, f.type, cars.at(f.x)); train.shake = max(train.shake, 0.3);
        if (R() < dt * 5) burst(f.x, 2, f.z - f.side * 0.35, 2, { spark: true, color: '#ffb35c', a: 0.16, b: 0.03, g: 9 }, 4);
      } else {
        const v = d.rel * f.v * (f.slow > 0 ? 0.35 : 1);
        f.x += (train.v + clamp(dx * 1.5, -v, v)) * dt; f.z += clamp(dz, -v * 0.45, v * 0.45) * dt * (abs(dx) < 12 ? 1 : 0.35);
        f.rot = turn(f.rot, atan2(-clamp(dz, -3, 3), 9), ease(6, dt)); f.ph += dt * d.step * 1.5;
        if (R() < dt * 2) puff(f.x, 0.15, f.z, { a: 0.2, b: 0.7, life: 0.5, color: '#55627e' });
      }
    }
  }
  // Проигрыш: огни гаснут, стая облепляет вставший поезд, следом наползает мгла.
  const mist = Array.from({ length: 18 }, (_, i) => { const o = halo('#141a36', 13 + i % 4 * 3, 0); o.material.blending = T.NormalBlending; o.material.depthTest = false; o.visible = false; scene.add(o); return o; });
  const dusk = () => mode === 'lost' ? clamp((modeT - 0.3) / 1.9, 0, 1) : S.rising ? 0.8 * clamp((S.rising - 1.5) / 0.9, 0, 1) : 0; // встаёт последний босс: свет в поезде гаснет, пока он не поднимется
  function swarm(dt) {
    for (const f of foes) {
      if (f.hp <= 0) continue;
      const huge = f.type === 'boss', fly = f.type === 'flyer';
      if (huge && lords.rig) { lords.lost(dt); continue; }
      if (!f.seat) f.seat = { x: huge ? -tail() * 0.5 : R(-tail() - 1, 1), z: huge ? 6 : R() < 0.5 ? 1.75 : R(2.6, 6), y: fly ? ROOF + R(1.5, 3) : 0 };
      const s = f.seat, dx = train.x + s.x - f.x, dz = f.side * s.z - f.z, k = hypot(dx, dz), v = min(huge ? 10 : 13, k * 3);
      f.wait = f.slow = 0; f.y = lerp(f.y, k < 0.8 && s.z < 2 && !fly && !huge ? 1.1 : s.y, ease(4, dt));
      if (k > 0.3) { f.x += (dx / k * v + train.v * 0.9) * dt; f.z += dz / k * v * dt; }
      const there = k < 1.2; f.cling = there && s.z < 2 && !huge ? 1 : 0; f.rot = turn(f.rot, there ? f.side * PI / 2 : atan2(-dz, dx + 4), ease(6, dt)); f.ph += dt * (there ? 4 : 13);
      if (f.cling && !S.eaten) { S.eaten = true; voice('swarm'); }
      if (f.cling && R() < dt * 1.5) { train.shake = max(train.shake, 0.35); burst(f.x, 2, f.z * 0.8, 2, { spark: true, color: '#ffb35c', a: 0.14, b: 0.03, g: 9 }, 4); }
    }
  }
  function fireAll(dt) { slots.forEach((m, i) => { if (m && !(drag && drag.i === i && drag.moved)) fire(m, i, dt); }); }
  // Выстрел игрока: твари, а в дороге ещё мешки и завалы
  function playerFire(dt) {
    hero.cd -= dt;
    const man = touch && !drag && mode === 'drive' ? onRider(touch.x, touch.y) : null; if (man) return man.tap();
    const spot = touch && !drag ? lords.pick(touch.x, touch.y, toScreen) : null; // кольцо босса важнее всего остального
    if (spot) { aimRing.visible = false; hero.aim = atan2(-(spot.z - hero.z), spot.x - hero.x); if (hero.cd > 0) return; hero.cd = 0.2; hero.kick = 0.1; return lords.strike(spot, 1.3 * heroPower(), V(hero.x, hero.obj.position.y + 1.2, hero.z), shotColor(), 1.4 + min(6, S.up.rifle) * 0.5); }
    const hot = touch && !(drag && drag.moved) ? cars.pickFire(touch.x, touch.y, toScreen) : -1; if (hot >= 0) { const near = pickFoe(touch.x, touch.y, 30); if (!near) { aimRing.visible = false; hero.aim = PI; return cars.douse(hot, dt); } }
    const f = touch && !drag ? pickFoe(touch.x, touch.y) : null, r = touch && !drag && !f && mode === 'drive' ? pickRoad(touch.x, touch.y) : null, t = f || r;
    aimRing.visible = !!t;
    if (!t) return;
    aimRing.position.set(t.x, 0.15, t.z); hero.aim = atan2(-(t.z - hero.z), t.x - hero.x);
    if (r && r.kind === 'mail') { if (r.x < train.x + 45) grab(r); return; }
    if (r && r.tap) { if (r.kind === 'rider' || r.kind === 'stray') r.tap(); return; } // товар покупают только новым касанием
    if (hero.cd > 0) return;
    hero.cd = 0.2; hero.kick = 0.1;
    const from = V(hero.x, hero.obj.position.y + 1.2, hero.z), dmg = 1.3 * heroPower(), color = shotColor(), width = 1.4 + min(6, S.up.rifle) * 0.5;
    if (f) return shoot(from, f, dmg, color, width, true);
    const to = r.kind === 'wall' ? V(r.x - (r.heap ? 1.2 : 0.6), R(0.6, r.heap ? 0.6 + r.heap.length * 1.4 : 1.8), R(-1.5, 1.5)) : V(r.x + R(-0.5, 0.5), r.y + R(-0.4, 0.4), r.z); tracer(from, to, color, width); play('shot', 'rifle'); boom(to.x, to.y, to.z, 40, '#ffb060');
    burst(to.x, to.y, to.z, 3, { color: '#6f4a3b', a: 0.3, b: 0.06, g: 9 }, 4); r.obj.rotation.z = R(-0.04, 0.04); chip(r, dmg);
  }
  function thaw(m, i) { m.ice = 0; m.warm = 2; play('crack'); boom(train.x + SLOTS[i], ROOF + 1.4, 1, 170, '#ffc46b'); pop(L('Стреляет!', 'Back online!'), train.x + SLOTS[i], ROOF + 2.6, 0); if (m.block) { m.obj.remove(m.block); m.block = null; } burst(train.x + SLOTS[i], ROOF + 1, 0, 10, { spark: true, color: '#c8f6ff', a: 0.3, b: 0.04, g: 8 }, 5); }
  function fire(m, i, dt) {
    m.jam = max(0, (m.jam || 0) - dt); m.warm = max(0, (m.warm || 0) - dt);
    if (m.ice > 0) { m.ice -= dt; if (m.ice <= 0) thaw(m, i); return; }
    if (m.jam > 0) return;
    m.cd -= dt * cars.rate(i) * nights.rate;
    const x = train.x + SLOTS[i], z = track(x), t = nearest(x, z, 25) || (mode === 'drive' && trip.prey(x));
    if (!t) return;
    m.obj.rotation.y = turn(m.obj.rotation.y, atan2(z - t.z, t.x - x), ease(12, dt));
    if (m.cd > 0) return;
    const d = MODS[m.type], dmg = d.dmg * Math.pow(2.25, m.lvl - 1) * (1 + 0.12 * lv('guns')) * S.gunGrit, from = V(x, ROOF + 0.8, z);
    m.cd = d.rate * R(0.9, 1.1); m.kick = 1;
    if (m.type === 'gun') { from.x += cos(m.obj.rotation.y) * 1.4; from.z -= sin(m.obj.rotation.y) * 1.4; shoot(from, t, dmg, nights.shot || '#ffd070', 1 + m.lvl * 0.3 + lv('guns') * 0.07); }
    if (m.type === 'mortar') { const obj = new T.Mesh(shellGeo, shellMat); obj.scale.setScalar(1 + m.lvl * 0.2); obj.add(halo('#ff7a2a', 1.5, 0.75)); scene.add(obj); shells.push({ obj, from, t, dmg, k: 0, r: 3 + m.lvl * 0.4 }); play('shot', 'mortar'); burst(from.x, from.y + 0.6, z, 3, { a: 0.3, b: 0.9 }, 2); }
    if (m.type === 'tesla') {
      play('shot', 'tesla'); let p = V(x, ROOF + 1.6, z), cur = t; const hit = new Set();
      for (let n = 0; n < 2 + m.lvl && cur; n++) {
        const to = cur.type === 'boss' ? lords.point(cur) : cur.take ? V(cur.x, cur.y, cur.z) : V(cur.x, cur.y + FOE[cur.type].h, cur.z);
        for (let s = 0, a = p; s < 4; s++) { const b = p.clone().lerp(to, (s + 1) / 4); if (s < 3) b.add(V(R(-0.6, 0.6), R(-0.6, 0.6), R(-0.6, 0.6))); tracer(a, b, '#7fe6ff', 1.6, 0.13); a = b; }
        boom(to.x, to.y, to.z, 50, '#7fe6ff'); hit.add(cur); cur.slow = 1.2; hurtFoe(cur, dmg); p = to;
        cur = foes.find(f => f.hp > 0 && !hit.has(f) && hypot(f.x - to.x, f.z - to.z) < 5);
      }
    }
  }
  function moveShells(dt) {
    for (const s of shells) {
      s.k += dt / 0.55;
      const to = V(s.t.x, s.t.type === 'boss' ? s.t.y + 1.5 : s.t.take ? s.t.y : 0.4, s.t.z); if (s.t.take && s.k >= 1) s.t.take(s.dmg);
      s.obj.position.copy(s.from.clone().lerp(to, min(1, s.k))); s.obj.position.y += sin(min(1, s.k) * PI) * 6;
      if (s.k < 1) continue;
      scene.remove(s.obj); shake = max(shake, 0.22); boom(to.x, 1.5, to.z, 160, '#ff9a4a'); play('explode');
      burst(to.x, 0.6, to.z, 12, { color: '#ff9a4a', a: 1.1, b: 0.1, spark: true }, 7); burst(to.x, 0.6, to.z, 8, { color: '#5c5a70', a: 0.7, b: 1.9, vx: train.v * 0.2 }, 4);
      impact = { x: to.x, z: to.z }; for (const f of foes) if (hypot(f.x - to.x, f.z - to.z) < s.r) hurtFoe(f, s.dmg); impact = null;
    }
    shells = shells.filter(s => s.k < 1);
  }

  // ---------- Добыча в воздухе и в рюкзаке ----------
  function moveItems(dt) {
    for (const it of items) {
      it.t += dt;
      const o = it.obj;
      if (it.state === 'pop') {
        it.vy -= 16 * dt; it.x += it.vx * dt; it.y += it.vy * dt; it.z += it.vz * dt;
        if (it.y < 0.35) { it.y = 0.35; it.vy *= -0.45; it.vx *= 0.6; it.vz *= 0.6; }
        o.position.set(it.x, it.y, it.z); o.rotation.y += dt * 4;
        if (it.t > 0.45 && mode === 'raid') {
          const d = hypot(hero.x - it.x, hero.z - it.z);
          if (d < (it.shy ? 1.7 : 4.2)) { it.x += ((hero.x - it.x) / d) * dt * 13; it.z += ((hero.z - it.z) / d) * dt * 13; }
          if (d < 0.8) { it.state = 'carry'; hero.pack.push(it); play('grab'); }
        }
      } else if (it.state === 'lost') {
        it.vy -= 16 * dt; it.x += it.vx * dt; it.y = max(0.3, it.y + it.vy * dt); it.z += it.vz * dt; if (it.y <= 0.3) { it.vx *= 0.8; it.vz *= 0.8; } o.position.set(it.x, it.y, it.z); o.rotation.x += dt * 5; o.scale.setScalar(clamp(2 - it.t, 0.01, 1)); if (it.t > 2) { it.done = true; scene.remove(o); }
      } else if (it.state === 'carry') {
        const i = hero.pack.indexOf(it), a = hero.obj.rotation.y, sway = sin(clock * 9 + i * 0.5) * 0.02 * i;
        tmpV.set(hero.x - cos(a) * 0.62 + sway, 1.5 + i * 0.44, hero.z + sin(a) * 0.62 + sway);
        o.position.lerp(tmpV, ease(26, dt)); o.rotation.y = a;
      } else {
        const k = min(1, it.t / 0.4);
        o.position.lerpVectors(it.from, it.to, k); o.position.y += sin(k * PI) * (it.ride ? 1.5 : 3); o.rotation.y += dt * 12; if (it.ride) o.position.x += train.x;
        if (k >= 1) deliver(it);
      }
    }
    items = items.filter(i => !i.done);
  }
  function deliver(it) {
    it.done = true; scene.remove(it.obj); S.delivered++;
    if (it.kind === 'heat') return burn(it);
    if (it.kind === 'coal') { S.coal++; if (mode === 'raid' && S.coal > S.need && S.coal <= S.need + STOKE.max) { S.glowT = 0.5; if (!it.ride) { const str = bossNight(S.night) ? L(`лишний уголь: ${extra()}`, `extra coal: ${extra()}`) : L(`рассвет ближе на ${secs(extra())} с`, `dawn ${secs(extra())}s closer`), p = S.heatPop; if (p && pops.includes(p)) { p.d.textContent = str; p.t = min(p.t, 0.2); } else S.heatPop = pop(str, train.x - 2.7, 5, 0, '#ffb35c'); } } play('grab'); burst(train.x - 5.8, 3, 0, 3, { spark: true, color: '#ff9a4a', a: 0.2, b: 0.04, g: 5 }); }
    if (it.kind === 'scrap') { S.scrap += it.n || 1; play('grab'); }
    if (it.ride && !it.quiet) pop(it.kind === 'coal' ? L('+1 уголь', '+1 coal') : `+${it.n}`, train.x - 5.8, 6.4, 0);
    if (it.kind === 'crate') {
      const type = Object.keys(MODS)[Math.floor(R(3))], free = freeSlot();
      if (free < 0) {
        // Мест нет: ящик усиливает самый слабый модуль, а если все предельные, превращается в детали.
        const worth = i => (slots[i] && S.cars[i >> 1] ? slots[i].lvl + (S.cars[i >> 1].loose ? 9 : 0) : 99), w = slots.reduce((a, s, i) => (worth(i) < worth(a) ? i : a), 0), s = worth(w) < 99 ? slots[w] : null; // вагонов может не остаться совсем, а оторванный усиливать незачем
        if (s && s.lvl < 5) { setModule(w, s.type, s.lvl + 1); pop(L(`Мест нет: ${NAMES[s.type]} ${s.lvl + 1}`, `No room: ${NAMES[s.type]} ${s.lvl + 1}`), train.x + SLOTS[w], ROOF + 2.2, 0); } else { S.scrap += 5; pop('+5 ⚙', train.x + SLOTS[w], ROOF + 2.2, 0); }
      }
      else { setModule(free, type, 1); pop(NAMES[type], train.x + SLOTS[free], ROOF + 2.2, 0); }
      play('place');
    }
  }

  // ---------- Управление ----------
  const keys = {};
  let stick = null, touch = null, drag = null;
  const ray = new T.Raycaster();
  function toScreen(x, y, z) { tmpV.set(x, y, z).project(camera); return { x: (tmpV.x + 1) / 2 * innerWidth, y: (1 - tmpV.y) / 2 * innerHeight, ok: tmpV.z < 1 }; }
  function pickFoe(x, y, d = 62) {
    let b = null;
    for (const f of foes) {
      if (f.hp <= 0 || f.ride || f.veil) continue; const huge = f.type === 'boss', up = huge ? (lords.at === 2 ? 0 : f.cy) : 1, p = toScreen(f.x, f.y + up, f.z); let k = hypot(p.x - x, p.y - y) - (f.plot || f.gold ? 40 : 0);
      if (huge) k = max(14, k - abs(toScreen(f.x, f.y + up + 2.8, f.z).y - p.y)); // босс большой: попасть можно в любую часть тела, но тварь прямо под пальцем важнее
      if (p.ok && k < d) { d = k; b = f; }
    }
    return b;
  }
  function pickSlot(x, y, r = 40) { let b = -1, d = r; SLOTS.forEach((sx, i) => { if (i >= room()) return; const p = toScreen(train.x + sx, ROOF + 0.7, track(train.x + sx)), k = hypot(p.x - x, p.y - y); if (k < d) { d = k; b = i; } }); return b; }
  canvas.addEventListener('pointerdown', e => {
    snd('unlock');
    if (still() || touch || stick) return;
    if (mode === 'menu') { if (!Meta.depot && !lurk.touch(e.clientX, e.clientY) && Meta.save.best.some(b => b > 0)) yard.touch(e.clientX, e.clientY, toScreen); return; }
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* уже отпущен */ }
    if (mode === 'raid' && rescue && rescue.on()) return rescue.skip();
    if (mode === 'raid') { stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; const s = $('stick'); s.style.cssText = `display:block;left:${e.clientX}px;top:${e.clientY}px`; s.firstChild.style.transform = ''; return; }
    if (mode !== 'chase' && mode !== 'drive') return;
    touch = { id: e.pointerId, x: e.clientX, y: e.clientY };
    // Мешок ловим сразу по нажатию: короткое касание может закончиться между кадрами.
    const bag = mode !== 'drive' ? null : onRider(e.clientX, e.clientY) || (pickFoe(e.clientX, e.clientY) ? null : pickRoad(e.clientX, e.clientY));
    if (bag && bag.kind === 'mail' && bag.x < train.x + 45) { grab(bag); return; }
    if (bag && bag.tap) { bag.tap(); return; }
    if (mode === 'drive' && trip.press()) return;
    if (lords.pick(e.clientX, e.clientY, toScreen, true)) return; // кольцо босса прямо под пальцем
    const prey = pickFoe(e.clientX, e.clientY); if (prey && (prey.plot || prey.gold)) return; // диверсант над модулем: стреляем, а не тащим модуль
    const i = pickSlot(e.clientX, e.clientY, 34);
    if (i >= 0 && slots[i] && slots[i].ice > 0) { slots[i].ice -= 1.3; play('tap'); if (slots[i].ice <= 0) thaw(slots[i], i); return; } // лёд разбивают касаниями
    if (i >= 0 && slots[i]) drag = { i, x: e.clientX, y: e.clientY, moved: false, far: S.cars[i >> 1] && S.cars[i >> 1].fire > 0 ? 28 : 9 }; // на горящем вагоне палец обычно тушит, поэтому пушку сдвигает только явное движение
  });
  canvas.addEventListener('pointermove', e => {
    if (stick && e.pointerId === stick.id) {
      const dx = e.clientX - stick.x, dy = e.clientY - stick.y, l = hypot(dx, dy) || 1, k = min(1, l / 48);
      stick.dx = l < 6 ? 0 : (dx / l) * k; stick.dy = l < 6 ? 0 : (dy / l) * k;
      $('stick').firstChild.style.transform = `translate(${(dx / l) * k * 40}px,${(dy / l) * k * 40}px)`;
    }
    if (touch && e.pointerId === touch.id) { touch.x = e.clientX; touch.y = e.clientY; if (drag && hypot(touch.x - drag.x, touch.y - drag.y) > drag.far) drag.moved = true; }
  });
  function up(e) {
    if (stick && e.pointerId === stick.id) { stick = null; $('stick').style.display = 'none'; }
    if (!touch || e.pointerId !== touch.id) return;
    const d = drag; touch = null; drag = null;
    if (!d || !slots[d.i]) return;
    const to = d.moved && e.type === 'pointerup' ? pickSlot(e.clientX, e.clientY, 60) : -1, a = slots[d.i], b = slots[to];
    a.obj.position.set(SLOTS[d.i], ROOF, 0);
    if (to < 0 || to === d.i) return;
    if (b && b.type === a.type && b.lvl === a.lvl && a.lvl < 5) {
      setModule(d.i); setModule(to, a.type, a.lvl + 1); play('merge'); shake = max(shake, 0.2);
      boom(train.x + SLOTS[to], ROOF + 1.5, 0, 120, '#ffd483'); burst(train.x + SLOTS[to], ROOF + 1, 0, 16, { spark: true, color: '#ffd483', a: 0.3, b: 0.04, vx: train.v }, 5);
      pop(`${NAMES[a.type]} ${a.lvl + 1}`, train.x + SLOTS[to], ROOF + 2.4, 0);
    } else { moveModule(d.i, to); play('place'); }
  }
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('keydown', e => { keys[e.code] = true; if (e.code === 'Escape' && playing()) setPause(!paused); if (paused || adOn) return; if (e.code === 'Space' && !e.repeat && mode === 'drive') trip.press(); if (['KeyA', 'ArrowLeft'].includes(e.code)) pickFork(1); if (['KeyD', 'ArrowRight'].includes(e.code)) pickFork(0); });
  addEventListener('keyup', e => { keys[e.code] = false; });
  const playing = () => !['menu', 'end', 'lost'].includes(mode);
  const Guide = window.Guide || { on: false, open(p, o) { if (o && o.done) o.done(); } };
  const still = () => paused || adOn || held || Guide.on || !!(window.Host && Host.open);
  let told = false;
  // Площадке сообщаем, когда игра идёт, а когда стоит
  function tellHost() { if (!window.Host || !Host.booted) return; const on = playing() && !still() && !document.hidden; if (on !== told) { told = on; Host.tell('playing', on); } }
  let blurred = false; const tuning = () => Setup.on && paused && !blurred && !adOn && !held && !(window.Host && Host.open); // в настройках музыка слышна и на паузе: иначе громкость не подобрать
  function syncSound() { snd(document.hidden || still() && !tuning() ? 'pause' : 'resume'); tellHost(); }
  function setPause(on) {
    if (on && (!playing() || adOn)) return; // на итогах и в меню паузы нет
    paused = on; syncSound();
    if (on) { $('pTitle').textContent = L('Пауза', 'Paused'); Meta.reached(S.night); $('pText').textContent = nightOf(S.night) + (nights.name ? ': ' + nights.name : '') + (S.earned ? L('. Монеты за ночи уже твои', '. Coins for past nights are yours') : ''); $('pMore').innerHTML = $('pCoins').textContent = ''; panelButtons([L('Продолжить', 'Continue'), () => setPause(false)], [L('Закончить рейс', 'End run'), () => toMenu(true)]); const b = document.createElement('button'); b.id = 'pSet'; b.className = 'alt'; b.textContent = L('Настройки', 'Settings'); b.onclick = () => { play('click'); $('panel').classList.remove('on'); Setup.open(true, () => { if (paused) $('panel').classList.add('on'); }); }; $('pBtn2').before(b); }
    else Setup.open(false);
    $('panel').classList.toggle('on', on && !Setup.on);
    stick = touch = drag = null; $('stick').style.display = 'none';
    for (const k in keys) keys[k] = false;
  }
  function away() { if (Guide.on) return syncSound(); if (playing() && !query.has('nopause')) setPause(true); else syncSound(); }
  addEventListener('blur', () => { blurred = true; away(); }); addEventListener('focus', () => { blurred = false; if (Setup.on) syncSound(); }); canvas.addEventListener('webglcontextlost', away); // видеокарта отобрала картинку: ждём игрока на паузе
  document.addEventListener('visibilitychange', () => (document.hidden ? away() : syncSound()));
  const rookie = () => !Meta.save.best.some(b => b > 0); // ещё ни одного рейса
  $('go').onclick = () => { snd('unlock'); play('click'); if (mode !== 'menu') return; if (!query.has('nopause') && rookie() && Meta.first('guide')) Guide.open(0, { start: true, done: depart }); else depart(); };
  // Гайд открывается на странице про то, что происходит сейчас; после закрытия время разгоняется плавно
  $('help').classList.toggle('new', !Meta.save.seen.guide);
  $('help').onclick = () => { if (adOn || held || ['end', 'lost'].includes(mode)) return; snd('unlock'); play('click'); Meta.first('guide'); Guide.open(['drive', 'chase'].includes(mode) && (cars.burning() >= 0 || S.cars.some(c => c.loose > 0)) ? 4 : { drive: 1, arrive: 2, raid: shop.near ? 3 : 2, chase: S.boss ? 6 : 5 }[mode] || 0); };
  Guide.change = open => {
    $('help').classList.remove('new'); stick = touch = drag = null; $('stick').style.display = 'none'; for (const k in keys) keys[k] = false;
    if (!open && playing()) slowmo = min(slowmo, 0.3); syncSound();
  };
  Meta.init({
    click: () => { snd('unlock'); play('click'); },
    level: () => { snd('unlock'); play('click'); fade(() => { if (mode === 'menu') { reset(); go('menu'); } }); },
    buy(u) {
      const keep = S.loc; reset(); S.loc = keep; go('menu'); play('buy'); shake = 0.25;
      const at = { wheels: [-3, 1, 1.5], wagon: [-11, 2.5, 1.5], cab: [-5.8, 3, 1.5], loco: [-2.5, 3, 1.2], hero: [-5.8, 5, 0.5], roof: [-9, ROOF + 1, 0] }[u.spot];
      burst(train.x + at[0], at[1], at[2], 26, { spark: true, color: '#ffd483', a: 0.35, b: 0.04, g: 7, vx: train.v }, 6); boom(train.x + at[0], at[1] + 1, at[2] + 1, 200, '#ffd483');
    },
  });
  $('skip').onclick = skipRoad; $('way0').onclick = () => pickFork(0); $('way1').onclick = () => pickFork(1);
  // Подписи страницы на языке игрока
  document.documentElement.lang = EN ? 'en' : 'ru'; document.title = L('Ночной экспресс', 'Night Express');
  $('title').innerHTML = L('<h1>НОЧНОЙ<span>ЭКСПРЕСС</span></h1>', '<h1>NIGHT<span>EXPRESS</span></h1>');
  for (const [id, str] of [['go', L('В путь', 'All aboard')], ['skip', L('Пропустить за рекламу', 'Watch an ad to skip')], ['tHull', L('Поезд', 'Train')], ['tCoal', L('Уголь', 'Coal')], ['tScrap', L('Детали', 'Scrap')], ['tNight', L('Ночь', 'Night')]]) $(id).textContent = str;
  $('pause').onclick = () => setPause(true);
  const setMuted = off => { muted = off; snd('setMuted', off); $('mute').classList.toggle('off', off); };
  $('mute').onclick = () => { snd('unlock'); setMuted(!muted); Meta.mute(muted); if (window.Host) Host.tell('mute', muted); };
  if (window.Host) { Host.hold = on => { held = on; if (on) away(); syncSound(); }; Host.change = syncSound; Host.sound = () => setMuted(Host.muted); Host.merged = Meta.adopt; if (Host.held) Host.hold(true); }
  setMuted(!!Meta.save.mute || !!(window.Host && Host.muted));
  // Настройки: из меню шестерёнкой, в игре через паузу
  { const loud = () => snd('volume', Setup.loud(Setup.o.music), Setup.loud(Setup.o.sound)); loud();
    Setup.init({ now: () => quality, click: k => { snd('unlock'); if (k !== 'music') play('click'); }, change: k => { if (k === 'open') syncSound(); if (k === 'gfx') setQuality(Setup.start()); if (k === 'music' || k === 'sound') { if (Setup.o[k] && muted) { setMuted(false); Meta.mute(false); if (window.Host) Host.tell('mute', false); } loud(); } } });
    $('gear').setAttribute('aria-label', L('Настройки', 'Settings')); $('gear').onclick = () => { snd('unlock'); play('click'); Setup.open(true); }; }

  // ---------- Камера ----------
  const cam = { p: V(0, 0, 0), l: V(0, 0, 0), snap: true, pan: 0 }, panV = V(0, 0, 0);
  // Отправление: камера стоит у депо, поезд уходит из кадра
  const leaving = () => mode === 'drive' && S.night === 1 && !S.exit && modeT < 2.5 && train.x < 40;
  const atExit = () => mode === 'drive' && S.exit && train.x < S.exit + (bossNight(S.night) ? 42 : 30);
  function view() {
    const tall = innerWidth < innerHeight, low = !tall && innerHeight < 500, x = train.x, k = tall ? 1.18 : 1, q = tail() / 30; // low: телефон боком, итоги справа, поезд слева
    switch (mode) {
      case 'menu': {
        if (Meta.depot) {
          // Депо: камера показывает ту часть поезда, которую улучшают. Список закрывает низ экрана, поэтому смотрим ниже поезда.
          const [ax, ay, r] = { wheels: [-3, 1.5, 8], wagon: [-11.5, 2.4, 10], cab: [-5.4, 2.6, 9], loco: [-2.6, 2.5, 10.5], hero: [-5.8, 4.9, 6.5], roof: [-10.5, 4, 9.5] }[Meta.focus] || [-5.4, 2.6, 13.5], sway = sin(clock * 0.25) * 0.7, low = innerHeight < 520;
          // Снизу значки улучшений: поезд держим в верхней половине. На узком экране смотрим наискось, чтобы паровоз влез
          if (tall) return [x + ax + r * 0.95 + sway, ay + 2.2, r * 1.45, x + ax, ay - r * 0.3, 0, 3]; return [x + ax + 1.6 + sway, ay + 1.1, r * 1.02 + 2.4, x + ax, ay - r * (low ? 0.24 : 0.15), 0, 3];
        }
        // Поезд стоит у депо, за ним дома спасённых
        const sway = sin(clock * 0.13) * 2;
        return tall ? [x + 3 + sway, 11, 22, x - 11, 2.4, -5, 2] : [x + 5 + sway, 10, 19, x - 5, 3.4, -6, 2];
      }
      case 'drive': {
        if (atExit() && bossNight(S.night)) { // логово: на высоком экране босс встаёт над горой, на широком за поездом. Чем уже экран, тем сильнее камера повёрнута к боссу
          if (tall) return [S.exit + 25, 3.2, 14, S.exit - 2, 8.6, -2, 9]; const a = innerWidth / innerHeight, w = clamp((2.4 - a) / 1.07, 0, 1), far = clamp((1.33 - a) * 12, 0, 4);
          return [S.exit + 22 + far, 3.2, 12 + far, S.exit - 3 + w * 4.3, 6.2, -5 - w * 4.7, 9];
        }
        if (atExit()) return [S.exit + 21 * k, 4.4, 11 * k, S.exit - 1, 3.6, 0, 9];
        if (leaving()) return tall ? [4, 10, 21, max(-10 + x * 0.35, x - tail() * 0.45 - 2), 2.4, -5, 2.4] : // в узком экране камера провожает последний вагон взглядом
           [6, 9, 18, -6 + x * 0.4, 2.8, -5, 2];
        if (modeT < 2.2 && !S.exit && S.night > 1) return [x + 12 * k, 4.5, 12 * k, x - 5, 2.6, 0, 1.6];
        const z = track(x + 8), scenic = trip.view(tall, k); if (scenic) return scenic;
        if (road.some(r => r.heap && !r.done && r.x < x + HEAP.sight + 8)) return tall ? [x - 24, 17, 4, x + 17, 0, -1.2, 1.5] : [x - 20, 11.5, 8.5, x + 17, 1.5, -0.5, 1.5]; // взгляд вперёд, на завал
        if (choosing() || (fork && fork.set)) return tall ? [x - 21, 15, 4 + z, x + 24, 0, -4 + z * 0.4, 1.6] : [x - 19, 11.5, 8 + z, x + 26, 1, -4 + z * 0.4, 1.6];
        return tall ? [x - 23, 15, 4.5, x + 13, 0, 0, 1.7] : [x - 21, 11.5, 9, x + 13, 1, -0.5, 1.7];
      }
      case 'arrive': return tall ? [townX + 24, 9, 13, townX - 6, 1.5 + nights.lift, -4, 1.4] : [townX + 17, 9, 20, townX + 1, 1.5 + nights.lift * 0.6, -5, 1.4];
      case 'raid': if (rescue && rescue.on()) return [lerp(hero.x, train.x - 5.8, 0.4) + 5, 8.5 * k, hero.z + 10 * k, lerp(hero.x, train.x - 5.8, 0.3), 1, hero.z - 0.5 + 1, 4];
        return S.pose > 0 && !foes.some(f => f.hp > 0 && hypot(f.x - hero.x, f.z - hero.z) < 9) ? [hero.x + 1.5, 6 * k, hero.z + 7.5 * k, hero.x, 1.3, hero.z - 0.6, 5] : [hero.x, 17.5 * k, hero.z + 13.5 * k, hero.x, 0.6, hero.z - 1.5, 4]; // с новой винтовкой камера на миг подходит ближе
      case 'chase': {
        const lord = fallen.find(b => b.huge), end = lord && lords.last(lord, tall), duel = lords.view(tall, x, q); if (end) return end;
        if (lord && lord.rise) return tall ? [lord.x + 15, 13, 19, lord.x - 0.5, 3.4, 0, 3] : lord.t > 2 ? [lord.x + 11, 4.6, 14, lord.x + 1.5, 4.4, 0, 1.6] : [lord.x + 10, 6.5, 14, lord.x + 1.5, 4.2, 0, 4]; // встаёт: снизу, чтобы вырос над камерой
        if (lord) return tall ? [lord.x + 12, 12, 13, lord.x + 1.5, 4.4, 0, 4] : [lord.x + 10, 6.5, 14, lord.x + 1.5, 4.2, 0, 4]; // гибель босса крупно
        const duo = S.meet > 0 ? foes.filter(f => f.plot && f.hp > 0) : [];
        if (duo.length) { const mx = duo.reduce((a, f) => a + f.x, 0) / duo.length; return tall ? [mx + 9, 14, 8, mx - 1, 1.2, 0, 7] : [mx + 7, 9, 13, mx, 1.2, 0, 7]; }
        if (duel) return duel; const omen = nights.view(tall, x); if (omen) return omen;
        const far = tall ? q : max(q, nights.on === 'storm' ? 0.85 : 0.62), m = 0.35 + 0.65 * far + (S.boss ? 0.1 : 0); return tall ? [x + 6, 21 * m, 5.5, x - 17 * q, 0, -0.5, 1.8] : [x + 3 - 4 * q, 17 * m, 21 * m, x - 17 * q, 0, -1, 1.8]; }
      case 'dawn': return [x + 15 * k, 4.5, 13 * k, x - 7, 3.2, 0, 0.9];
      case 'end': return tall ? [x + 19, 7.5, 17, x - 7, -6.2, 0, 1.4] : low ? [x + 17, 6, 14, x + 1.5, 1.6, 0, 1.4] : [x + 15, 5.5, 13, x - 7, -0.6, 0, 0.9]; // поезд выше текста итогов
      default: return tall ? [x + 5, 15, 22, x - 11, -6.5, 0, 1.2] : low ? [x + 7, 11, 16, x - 3, 1, 0, 1.2] : [x + 5, 12, 17, x - 12, -2.6, 0, 1.2];
    }
  }
  let aimed = [0, 10, 20, 0, 0, 0, 1];
  function moveCamera(dt) {
    const seen = view(); if (seen.every(isFinite)) aimed = seen; const [px, py, pz, lx, ly, lz, rate] = aimed; // сломанную точку камера не принимает: экран не чернеет
    // Поезд едет, поэтому камера сглаживает отставание относительно него.
    const carried = mode === 'raid' || atExit() || leaving() ? 0 : train.v * dt;
    cam.p.x += carried; cam.l.x += carried;
    const k = cam.snap ? 1 : ease(rate, dt); cam.snap = false;
    cam.p.lerp(tmpV.set(px, py, pz), k); cam.l.lerp(tmpV.set(lx, ly, lz), k);
    camera.position.copy(cam.p);
    const s = (shake * shake * 0.9 + (mode === 'chase' ? 0.012 : 0)) * Setup.o.shake / 2;
    camera.position.x += sin(clock * 61) * s; camera.position.y += sin(clock * 73) * s; camera.position.z += cos(clock * 67) * s;
    camera.lookAt(cam.l); camera.updateMatrixWorld(); // надписи и прицел считаются по камере этого же кадра
    // Кольцо босса не должно уходить за край узкого экрана: камера сдвигается вбок ровно настолько, чтобы оно влезло
    const right = panV.setFromMatrixColumn(camera.matrixWorld, 0), tan = Math.tan(camera.fov * PI / 360) * camera.aspect; let lo = -1e9, hi = 1e9;
    for (const m of lords.marks) { const at = m.where ? m.where() : null; tmpV.set(at ? train.x + at[0] : m.x, at ? at[1] : m.y, at ? at[2] : m.z).applyMatrix4(camera.matrixWorldInverse); const w = -tmpV.z * tan * 0.95 - m.size * 0.55; lo = max(lo, tmpV.x - w); hi = min(hi, tmpV.x + w); }
    const pan = mode === 'chase' || mode === 'drive' ? clamp(lo > hi ? (lo + hi) / 2 : clamp(0, lo, hi), -8, 8) : 0; cam.pan = lerp(cam.pan, pan, ease(pan ? 4.5 : 2.2, dt));
    if (abs(cam.pan) > 0.01) { camera.position.addScaledVector(right, cam.pan); camera.updateMatrixWorld(); }
  }

  // ---------- Шаг ----------
  function step(dt) {
    clock += dt; modeT += dt;
    if (mode === 'menu') { train.v = 0; townX = train.x + 400; }
    if (mode === 'menu' || mode === 'drive') { yard.step(dt, mode, modeT, clock); lurk.step(dt, mode, modeT, clock); } else if (!lurk.post) lurk.rest();
    if (mode === 'drive') drive(dt);
    if (mode === 'arrive') {
      const left = townX + STOP - train.x; dawn = max(0, dawn - dt * 0.4);
      train.v = S.night > 1 ? clamp(left * 1.7, 1.2, 19) : clamp(left * 1.05, 0.7, 17); // первый город показываем не спеша
      if (train.v > 1.5) for (const w of train.wheels) if (R() < dt * 7) puff(train.x + w.position.x, 0.4, w.position.z * 1.2, { spark: true, color: '#ffb35c', a: 0.2, b: 0.03, life: 0.4, vx: train.v * 0.7, vy: R(1, 3), vz: w.position.z * R(2), g: 9 });
      if (left < 0.06) { train.x = townX + STOP; train.v = 0; burst(train.x - 1, 0.8, -1.5, 14, { color: '#c6d2e6', a: 0.5, b: 2.2, life: 1.4 }, 4); go('raid'); }
    }
    if (mode === 'raid') raid(dt);
    if (mode === 'chase') chase(dt);
    if (mode === 'dawn') {
      dawn = min(1, dawn + dt * 0.3);
      for (const f of foes) { f.cling = 0; f.x += (train.v - 5) * dt; f.ph += dt * 9; f.y = max(0, f.y - dt * 5); if (R() < dt * (dawn > 0.35 ? 3.5 : 0.4)) hurtFoe(f, 99); }
      if (modeT > (finale() ? 5.5 : 4.2)) { if (finale()) go('end'); else nextNight(); }
    }
    if (mode === 'lost') { train.v = max(0, train.v - dt * 7); swarm(dt); }
    if (mode === 'end') dawn = 1;

    train.x += train.v * dt;
    for (const w of train.wheels) w.rotation.z -= (train.v * dt) / w.r;
    train.group.position.x = train.x;
    train.shake = max(0, train.shake - dt * 2);
    train.cars.forEach((c, i) => { c.position.y = 0.3 + sin(clock * 11 + i * 1.7) * 0.02 * min(1, train.v / 8); c.rotation.x = sin(clock * 5 + i) * 0.006 * min(1, train.v / 8) + sin(clock * 40 + i) * 0.012 * train.shake; });
    // Вагоны следуют изгибу пути; купленный вагон подкатывает сзади.
    train.slide.forEach((s, i) => { if (s > 0) { train.slide[i] = max(0, s - dt * max(1.5, s * 2.2)); if (!train.slide[i] && i < S.wagons) { play('place'); shake = max(shake, 0.35); train.shake = 1; burst(train.x + CAR_X[i] + 3.8, 1, 0, 8, { spark: true, color: '#ffd483', a: 0.3, b: 0.04, g: 8, vx: train.v }, 4); } } });
    for (const o of train.group.children) {
      if (o.isModule) continue;
      if (o.bx === undefined) { o.bx = o.position.x; o.bz = o.position.z; }
      if (o.car !== undefined) o.visible = o.car < S.wagons;
      const x = o.bx - (train.slide[o.car] || 0), z = track(train.x + x);
      o.position.x = x; o.position.z = o.bz + z;
      if (o.def || o.r || o.base) o.rotation.y = fork ? atan2(z - track(train.x + x + 1), 1) : 0;
    }
    cars.step(dt); shop.animate(dt); if (S.pose > 0) S.pose = max(0, S.pose - dt);
    for (const o of rods) { const a = train.x / 0.72 + (o.base.z < 0 ? PI / 2 : 0); o.position.x += cos(a) * loco.def.crank; o.position.y = o.base.y + 0.3 - sin(a) * loco.def.crank; }
    trip.animate(dt);
    const ch = loco.def.chimney;
    S.smoke = (S.smoke || 0) + dt * (3 + train.v * 0.9);
    const gale = mode === 'chase', bend = !!fork && train.x > fork.x - 70, thin = mode === 'raid' || mode === 'drive' && (trip.aside || bend); // thin: слева от пути что-то происходит или впереди стрелка, дым не должен это закрывать. В городе камера сверху, и дым летит прямо на неё. На ходу лёгкий ветер относит его за машиниста, в погоне сносит вбок, чтобы не закрывать машиниста и модули
    while (S.smoke > 1) { S.smoke--; const sx = train.x + ch[0], sz = track(sx); puff(sx, ch[1] + 0.3, sz + R(-0.1, 0.1), { vx: train.v * R(0.31, 0.39), vy: R(2.3, 3.8), vz: gale ? R(-9.8, -7.2) : (bend ? 0 : -2.4 * min(1, train.v / 7)) + R(-0.6, 0.6), a: R(0.36, 0.6), b: gale ? R(1.2, 2.2) : thin ? R(0.6, 1.5) : R(1.7, 3), life: gale ? 1.2 : thin ? R(0.6, 0.95) : R(1.6, 2.1), color: S.hull < S.max * 0.35 ? '#4a4452' : '#9aa7c0' }); if (train.v > 6 && R() < 0.3) puff(sx, ch[1], sz, { spark: true, color: '#ffa04a', a: 0.14, b: 0.02, vx: train.v * 0.5, vy: 4, vz: R(-1, 1), life: 0.9 }); }

    if (dt > 0) {
      foes = foes.filter(f => f.hp > 0 && f.x > train.x - 95);
      for (const f of foes) { f.born += dt; f.flash = max(0, f.flash - dt); f.slow = max(0, f.slow - dt); f.hit = max(0, (f.hit || 0) - dt * 7); }
      moveFallen(dt);
    }
    lords.animate(dt); moveShells(dt); moveItems(dt); wear(dt); if (wreck.length) moveWreck(dt);
    slots.forEach((m, i) => {
      if (!m) return;
      m.kick = max(0, m.kick - dt * 8); m.grow = min(1, m.grow + dt * 4);
      const held = drag && drag.moved && drag.i === i, mate = drag && drag.moved && !held && slots[drag.i] && slots[drag.i].type === m.type && slots[drag.i].lvl === m.lvl;
      m.obj.scale.setScalar((0.4 + 0.6 * sin(m.grow * PI * 0.62) / sin(PI * 0.62)) * (mate ? 1.15 + sin(clock * 12) * 0.08 : 1.12 + 0.012 * lv('guns')) * (1 - m.kick * 0.09));
      if (!held) { const x = SLOTS[i] - train.slide[i >> 1]; m.obj.position.set(x, ROOF, track(train.x + x)); }
      if (held) { ray.setFromCamera(tmpV2.set((touch.x / innerWidth) * 2 - 1, 1 - (touch.y / innerHeight) * 2), camera); const p = ray.ray.intersectPlane(new T.Plane(V(0, 1, 0), -(ROOF + 1)), V(0, 0, 0)); if (p) m.obj.position.set(p.x - train.x, ROOF + 0.9, p.z); }
    });
    pads.forEach((p, i) => { p.visible = i < room() && !train.slide[i >> 1] && ['chase', 'raid', 'drive'].includes(mode); p.material.opacity = slots[i] ? 0.18 : 0.5; });

    // Герой: в городе бегает, в пути стоит на крыше кабины
    if (mode === 'raid') { hero.obj.visible = true; hero.obj.position.set(hero.x, hero.z > -4.3 && abs(hero.x - townX + 2) < 15 ? 0.3 : 0, hero.z); }
    else { hero.x = train.x - 5.8; hero.z = track(hero.x); hero.vx = hero.vz = 0; hero.obj.position.set(hero.x, 4.05, hero.z); if (!foes.length && !(touch && mode === 'drive')) hero.aim = mode === 'chase' ? PI : null; }
    const hv = hypot(hero.vx, hero.vz);
    const face = hero.aim != null && (mode === 'chase' || hv < 6.9 || true) ? hero.aim : hv > 0.5 ? atan2(-hero.vz, hero.vx) : mode === 'raid' ? hero.rot : 0;
    hero.rot = turn(hero.rot, face, ease(14, dt)); hero.obj.rotation.y = hero.rot;
    const foot = Math.floor(hero.walk / PI); hero.walk += hv * dt * 2.1; if (hv > 1 && Math.floor(hero.walk / PI) !== foot) snd('step');
    hero.kick = max(0, (hero.kick || 0) - dt);
    for (const { o, l } of hero.obj.limbs) o.rotation.z = sin(hero.walk + l.ph) * l.amp * min(1, hv / 4);
    const lying = mode !== 'menu' && rescue && (rescue.on() || (mode !== 'raid' && rescue.rise(dt))); if (!lying && !(rescue && rescue.on())) hero.down = null;
    if (Arts) Arts.live(dt, clock);
    if (lying && hero.down) {
      const p = hero.obj.live; hero.obj.rotation.y = hero.rot = mode === 'raid' ? hero.lie || 0 : PI; hero.obj.position.y = mode === 'raid' ? (hero.z > -2.6 ? 1.1 : hero.z > -4.3 ? 0.3 : 0) : 4.05;
      p.row(hero.down, hero.down === 'fall' || hero.down === 'rise' ? max(0, hero.downT) : clock); p.show(1); hero.aim = null; hero.cd = 0.2; hero.obj.hands.visible = hero.down === 'rise' && hero.downT > 1.1;
    } else if (hero.obj.live) { hero.obj.hands.visible = true;
      const p = hero.obj.live, go = min(1, hv / 4), len = p.clips.run[1] / 20; if (hero.kick > (hero.was || 0)) hero.fired = 0; hero.was = hero.kick; hero.fired = (hero.fired === undefined ? 9 : hero.fired) + dt;
      if (hero.fired < 0.35 && go < 0.3) p.row('shoot', hero.fired); else p.blend('idle', clock, 'run', hero.walk / (PI * 2) * len, go); p.show(1); p.bone('foreR', hero.obj.hands.matrix); hero.obj.hands.matrixWorldNeedsUpdate = true;
    } else { hero.obj.children[0].position.y = abs(sin(hero.walk)) * 0.07 * min(1, hv / 4); hero.obj.children[0].rotation.z = -hero.kick * 1.5; }
    if (mode !== 'raid') hero.safe = 0; // укусили перед самой посадкой: на крыше уже не мигает
    hero.obj.visible = !!hero.down || hero.safe <= 0 || sin(clock * 40) > -0.3;
    heroLight.position.set(hero.x, hero.obj.position.y + 2.6, hero.z + 0.6);
    if (mode !== 'raid') { progress.visible = false; cabRing.visible = false; }
    if (mode !== 'chase' && mode !== 'drive') aimRing.visible = false;
  }
  const tmpV2 = new T.Vector2();

  // Подписи, привязанные к точкам мира
  const tags = {}, rows = [];
  function tag(id, str, x, y, z, color = '#fff', at) {
    const t = tags[id] || (tags[id] = { el: document.body.appendChild(Object.assign(document.createElement('div'), { className: 'ui tag' })) });
    const p = at ? { ...at, ok: true } : toScreen(x, y, z);
    if (t.str !== str) { t.el.textContent = t.str = str; t.half = max(...str.split('\n').map(s => s.length)) * 4.2 + 6; }
    // У края экрана подпись прижимается внутрь, над строкой подсказки прячется.
    t.on = p.ok && p.x > -20 && p.x < innerWidth + 20 && p.y > 8 && p.y < innerHeight - (innerHeight < 500 ? 62 : 92);
    p.x = clamp(p.x, t.half, innerWidth - t.half);
    if (mode === 'raid') { const low = innerHeight < 520; if (at) { if (p.x - t.half < 190 && p.y < (low ? 122 : 146)) p.y = low ? 122 : 146; } else if (p.y < 48 || (p.y < (low ? 104 : 128) && p.x - t.half < (low ? 190 : innerWidth < 500 ? 172 : 250)) || (p.y < (low ? 76 : 122) && abs(p.x - innerWidth / 2) < 160 + t.half)) t.on = false; } // не лезет под портрет, шум и строку сверху
    // Двухстрочные подписи (название и цена) не наслаиваются: следующая поднимается над соседней.
    if (t.on && str.includes('\n')) { for (let i = 0; i < rows.length; i++) { const r = rows[i]; if (abs(r.x - p.x) < r.half + t.half - 8 && abs(r.y - p.y) < 36) { p.y = r.y - 37; i = -1; } } rows.push({ x: p.x, y: p.y, half: t.half }); }
    t.el.style.cssText = `left:${p.x}px;top:${p.y}px;color:${color}`;
  }
  const INSIDE = { coal: L('Уголь', 'Coal'), shop: L('Детали', 'Scrap'), forge: L('Оружие', 'Weapons'), depot: L('Оружие', 'Weapons') }; // что в доме, словом
  // Портрет машиниста: здоровье и тяжесть ноши. Виден в городе
  const me = $('me'), meBits = [...me.querySelectorAll('.life i')], meLoad = me.querySelector('.load span i'), pics = (window.ART && window.ART.ui) || {}; let meWas = '';
  for (const [id, pic] of [['coal', 'ic_coal'], ['scrap', 'ic_scrap'], ['night', 'ic_night']]) if (pics[pic]) { const box = $(id).parentNode; box.style.setProperty('--pic', `url(${pics[pic]})`); box.classList.add('pic'); }
  if (pics.portrait) me.querySelector('.face').style.backgroundImage = `url(${pics.portrait})`; if (pics.portrait_hurt) me.querySelector('.face u').style.backgroundImage = `url(${pics.portrait_hurt})`; if (pics.up_back) me.querySelector('.load em').style.backgroundImage = `url(${pics.up_back})`; if (pics.coin) document.documentElement.style.setProperty('--coin', `url(${pics.coin})`);
  function showMe() {
    const on = mode === 'raid', hp = max(0, hero.hp), load = on ? burden() : 0, key = on + '|' + hp + '|' + Math.round(load * 100); if (key === meWas) return;
    const old = +meWas.split('|')[1]; meWas = key; me.classList.toggle('on', on); me.classList.toggle('bad', hp < 3); meBits.forEach((b, i) => b.classList.toggle('off', i >= hp)); meLoad.parentNode.style.opacity = load > 0.01 ? 1 : 0; meLoad.style.width = load * 200 + '%'; meLoad.style.background = load > 0.3 ? '#e0663a' : '#c99a4a';
    if (on && hp < old) { me.classList.remove('hit'); void me.offsetWidth; me.classList.add('hit'); }
  }
  function drawTags(dt) {
    if (mode === 'raid') {
      shop.tags(dt);
      for (const h of HOUSES) if (h.n) tag(h.id, (Meta.save.won[0] ? '' : INSIDE[h.id] + ' ') + '×' + h.n, townX + h.dx, 5.3, h.dz - 0.4, '#ffd48a');
    }
    if (mode === 'chase') for (const f of foes) if (f.hp > 0 && (f.gold || f.plot)) {
      const left = 5 - min(5, Math.floor((f.work || 0) * 5)), bar = '▮'.repeat(left) + '▯'.repeat(5 - left);
      if (f.gold) edge('gold', '★ ' + Math.round(min(20, 6 + S.night * 2) * lvl.coin), f.x, 4, f.z, '#ffd070');
      else edge(f.plot, (f.plot === 'brake' ? L('Ломает тормоз!', 'Sabotaging the brakes!') : L('Режет провод!', 'Cutting the cable!')) + '\n' + bar, f.x, 4.6, f.z, f.plot === 'brake' ? '#ff8a6a' : '#8fe6ff');
    }
    if (mode === 'chase') slots.forEach((m, i) => { if (m && m.ice > 0) tag('ice' + i, L('касайся', 'tap'), train.x + SLOTS[i], ROOF + 2.3, 0, '#c8f6ff'); else if (m && m.jam > 0 && !(S.boss && S.boss.act === 'ride')) tag('jam' + i, L('молчит', 'jammed'), train.x + SLOTS[i], ROOF + 3.4, 0, '#ff8a7a'); });
    if (mode === 'drive') for (const [i, r] of road.entries()) if (!r.done && r.kind === 'wall' && r.x < train.x + sight(r)) { const n = r.heap ? max(1, Math.ceil(r.hp / r.full * 6)) : 0; tag('r' + i, n ? '▮'.repeat(n) + '▯'.repeat(6 - n) : '!', r.x, r.heap ? 6.3 : 3.9, 0, '#ff7a6a'); }
    for (const t of Object.values(tags)) { t.el.style.display = t.on ? 'block' : 'none'; t.on = false; }
  }

  // Ангар депо: кирпичная стена с окнами за поездом, мокрый пол, лампы на балках. Пока открыто депо, природа вокруг спрятана
  let hangar = null;
  function raiseHangar() {
      hangar = new T.Group(); hangar.visible = false; const load = (name, rx, ry, color) => { const t = pics[name] ? new T.TextureLoader().load(pics[name], q => renderer.initTexture(q)) : null, m = new T.MeshLambertMaterial({ map: t, color }); if (t) { t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.MirroredRepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; } return m; };
      const wall = new T.Mesh(new T.PlaneGeometry(90, 15), pics.hangar ? new T.MeshBasicMaterial({ map: load('hangar', 3, 1, '#fff').map, color: '#b9b2ac', fog: false }) : load('', 1, 1, '#2b2524')); wall.position.set(-9, 7.2, -5.2);
      const floor = new T.Mesh(new T.PlaneGeometry(90, 40).rotateX(-PI / 2), load('hangar_floor', 18, 8, pics.hangar_floor ? '#b8b4b8' : '#26211f')); floor.position.set(-9, 0.06, 14); floor.receiveShadow = true; hangar.add(wall, floor);
      for (const x of [-25, -13, -1, 10]) { const h = halo('#ffb45a', 3.4, 0.75); h.name = 'hangar'; const c = mesh(window.Kit.make().cyl(0.03, 0.03, 5, 5, '#15110f', { y: 2.9 }).cone(0.75, 0.42, 10, '#2a2320', { y: 0.25 }).build(), solidMat, false); h.position.set(x, 7.2, 1.5); c.position.set(x, 7.2, 1.5); hangar.add(h, c); }
      for (const [x, z, k] of [[-16, 4.5, 150], [-3, 5.5, 190], [6, 4, 110]]) { const l = new T.PointLight('#ffd2a0', k * 0.62, 24, 1.6); l.position.set(x, 6.6, z); hangar.add(l); } scene.add(hangar);
      if (Arts && Arts.has('p_fixer')) { const f = Arts.person('p_fixer'); f.position.set(-7.6, 0.1, 3.1); f.rotation.y = PI / 2 + 0.7; f.clip = 'work'; hangar.add(f); }
  }
  function drawHangar() {
    const on = mode === 'menu' && Meta.depot; if (!on) { if (hangar && hangar.visible) { hangar.visible = false; belts.forEach(b => b.hide(false)); } return; }
    if (!hangar) raiseHangar();
    hangar.visible = true; hangar.position.x = train.x; belts.forEach((b, i) => b.hide(i > 0));
  }
  function paint(dt, dry) { // dry: расставить свет и видимое без самого кадра
    town.visible = abs(townX - train.x) < 150;
    town.position.x = townX;
    for (const h of HOUSES) { h.mark.position.y = 4.1 + sin(clock * 3 + h.x) * 0.2; h.mark.rotation.y = clock * 2; h.markHalo.position.copy(h.mark.position); h.halo.material.opacity = 0.42 + sin(clock * 7 + h.x) * 0.06; }
    townLights.forEach((l, i) => { l.intensity = 85 + sin(clock * 9 + i * 2) * 8; });
    const dark = dusk(), down = S.rising && fallen.find(b => b.rise); mist.forEach((o, i) => { o.visible = dark > 0; if (!dark) return; const k = i / 17, on = clamp(dark * 2.2 - k * 1.2, 0, 1); o.material.opacity = on * (down ? 0.17 : 0.34); o.position.set((down ? down.x - 13 + k * 26 : train.x - tail() - 6 + k * (tail() + 14)) - (1 - on) * 12 + sin(clock * 0.5 + i) * 1.5, 1.2 + i % 3 * 0.7, (i % 2 ? 1 : -1) * (5 + i % 5 * 1.7)); });
    const blaze = mode === 'raid' ? extra() / STOKE.max * 0.5 : mode === 'chase' ? min(1, S.fire || 0) : 0; stackGlow.visible = blaze > 0.02; stackGlow.material.opacity = blaze * (0.8 + sin(clock * 31) * 0.15); stackGlow.scale.setScalar(3.5 + blaze * 3.5);
    const gloom = max(dark, lords.dim), lamp = gloom ? max(0, 1 - gloom) * (0.7 + 0.3 * sin(clock * 14)) : 1; trainGlow.color.setScalar(0.04 + 0.96 * lamp); lampHalo.material.opacity = 0.6 * lamp; aimHalo();
    for (const w of warm) w.intensity = (60 * (1 - dawn * 0.8) + sin(clock * 13) * 4) * lamp;
    head.intensity = (S.loc === 'snow' ? 480 : 900) * (1 - dawn * 0.7) * lamp; beam.material.uniforms.k.value = 0.2 * (1 - dawn) * lamp;
    flash.intensity *= Math.exp(-dt * 16);
    for (const o of tracers) if (o.visible) { o.t -= dt; o.material.opacity = max(0, o.t / o.life); if (o.t <= 0) o.visible = false; }
    const k = dawn * dawn * (3 - 2 * dawn), mix = (a, b) => tmpC.copy(a).lerp(b, k);
    const loc = LOC[S.loc], C = loc.c;
    skyMat.uniforms.top.value.copy(mix(C.top, DAWN.top)); skyMat.uniforms.low.value.copy(mix(C.low, DAWN.low));
    scene.fog.color.copy(mix(C.fog, DAWN.fog)); moon.color.copy(mix(C.moon, DAWN.moon)); hemi.color.copy(mix(C.hemi, DAWN.hemi));
    ridgeMat.color.copy(mix(C.ridge, DAWN.ridge)); renderer.toneMappingExposure = lerp(1.55, 1.25, k);
    // У стрелки туман редеет, чтобы были видны оба портала.
    scene.fog.density = lerp(scene.fog.density, fork && train.x > fork.x - 70 ? 0.008 : mode === 'drive' && road.some(r => r.heap && !r.done && r.x < train.x + 115) ? 0.0095 : mode === 'chase' && lords.fog() ? lords.fog() : loc.dense * (1 + gloom * 0.3), ease(1.5, dt)); moon.intensity = lerp(3.3, 4, k) * (1 - dark * 0.15 - lords.dim * 0.62); hemi.intensity = lerp(1.75, 1.5, k) * (1 - lords.dim * 0.6); starMat.opacity = 1 - k; moonCore.material.color.set('#f2f7ff').lerp(tmpC.set('#ffe9c0'), k); nights.paint(dt, k);
    moveCamera(dt);
    const cx = mode === 'raid' ? hero.x : cam.l.x, cz = mode === 'raid' ? hero.z : 0;
    moon.target.position.set(cx, 0, cz); moon.position.set(cx - 26, 46, cz - 30 + 52 * (mode === 'raid' ? 0 : 0.35));
    sky.position.set(camera.position.x, 0, camera.position.z);
    ground.position.x = Math.round(cx); bed.position.set(cx, 0.02, 0); for (const r of rails) r.position.x = cx;
    camera.updateMatrixWorld(); lens.setFromProjectionMatrix(tmpM2.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); for (const b of belts) b.update(cx);
    if (hill.on) { const seen = clamp((165 - abs(hill.position.x - camera.position.x)) / 45, 0, 1); veil.value = 1 - seen * seen * (3 - 2 * seen); hill.visible = seen > 0; for (const p of portals) p.halo.material.opacity = 0.5 * seen; }
    drawHangar();
    scenery.paint(S.loc, scene.fog.color, ridgeMat.color, moon.color, clock, cx, townX, k, quality > 1); smokeTint.copy(moon.color).lerp(tmpC.set('#d8cfc6'), 0.6).multiplyScalar(0.62 + 0.3 * k);
    drawFoes(); lords.paint(dt, camera); drawPuffs(dt); drawAir();
    if (quality === 2) { renderer.shadowMap.autoUpdate = false; if ((shadeTick ^= 1)) renderer.shadowMap.needsUpdate = true; } // слабое устройство: тени через кадр
    if (look) look.paint(dt); if (dry) return; if (!look || !look.render()) renderer.render(scene, camera);

    cars.paint(dt, camera);
    const town1 = mode === 'raid' || mode === 'drive' || mode === 'arrive', more = mode === 'chase' ? S.stoke : town1 ? extra() : 0;
    // Угля хватило: счётчик показывает, сколько лишнего полетит в топку
    $('coal').textContent = more ? '+' + more : town1 ? `${S.coal}/${S.need}` : '–'; $('tCoal').textContent = more ? L('В топку', 'To burn') : L('Уголь', 'Coal');
    $('coal').style.color = more ? '#ff9a45' : !town1 ? '' : S.coal < S.need ? '#ffb04a' : '#9fffc4'; $('coal').style.transform = (S.glowT = max(0, (S.glowT || 0) - dt)) ? `scale(${1 + S.glowT * 0.7})` : ''; $('scrap').textContent = S.scrap; $('night').textContent = lvl.endless ? S.night : `${S.night}/${NIGHTS}`; $('night').style.color = mode === 'raid' || mode === 'chase' ? nights.color : '';
    const boss = S.boss, sun = mode === 'dawn' || (mode === 'chase' && !bossNight(S.night)), bar = S.rising ? S.refill * 100 : boss ? max(0, S.boss.hp / (boss.full || bossHp(S.night)) * 100) : sun ? (S.bar = lerp(S.bar, min(100, S.chase / CHASE * 100), ease(7, dt))) : S.noise;
    $('noiseBar').style.width = bar + '%'; $('noiseBar').style.background = sun ? 'linear-gradient(90deg, #7d6bb5, #ff9a6b 70%, #ffe0a0)' : S.rising || boss && boss.risen ? '#ff2f6e' : boss || bar > 70 ? '#ff6a5c' : '#ffc46b'; $('noiseBar').style.boxShadow = sun && S.fire > 0.1 ? `0 0 ${Math.round(S.fire * 14)}px #ffb35c` : '';
    $('noiseText').textContent = boss ? bossName() + (boss.risen ? L(': вторая жизнь', ': second life') : '') : sun ? L('Рассвет', 'Dawn') : S.horde ? L('Орда здесь', 'The horde is here') : L('Шум', 'Noise');
    $('skip').style.display = mode === 'drive' && !choosing() && !paused && !adOn && !S.skip && window.Ads.ready() && modeT > 0.8 && !(fork && fork.set) && !atExit() ? 'block' : 'none';
    showMe();
    $('hint').style.visibility = paused ? 'hidden' : '';
    rows.length = 0; yard.names(dt, mode !== 'menu' || bigT > 0 || !Meta.save.best.some(b => b > 0)); // до первого рейса дома остаются загадкой
    lurk.names(mode !== 'menu' || bigT > 0);
    drawTags(dt);
    redness = max(0, redness - dt * 2); $('red').style.opacity = redness;
    bigT = max(0, bigT - dt); $('big').style.opacity = min(1, bigT * 1.5);
    for (const p of pops) { p.t += dt; const q = toScreen(p.x, p.y + p.t * 1.6, p.z); p.d.style.cssText = `left:${clamp(q.x, p.half + 8, max(p.half + 8, innerWidth - p.half - 8))}px;top:${q.y - p.up}px;opacity:${min(1, (1.2 - p.t) * 2)}${p.color ? ';color:' + p.color : ''}`; if (p.t > 1.2) p.d.remove(); }
    pops = pops.filter(p => p.t <= 1.2);
    shake = max(0, shake - dt * 1.7);
  }

  // Если устройство не тянет, по очереди снижаем чёткость и отключаем тени.
  const HAND = matchMedia('(pointer: coarse)').matches && min(screen.width, screen.height) < 560;
  let quality = Setup.start(), slow = 0, shadeTick = 0, turns = 0, holding = 0;
  function watchSpeed(raw) {
    slow = clamp(slow + (raw > 0.026 ? raw : -raw * 0.7), 0, 4);
    if (slow < 2.5 || quality >= 3 || document.hidden || Setup.o.gfx) return; // игрок выбрал сам: не вмешиваемся
    slow = 0; setQuality(quality + 1); Setup.lower(quality);
  }
  // 0 высокая, 1 средняя, 2 низкая, 3 самая слабая, без теней: до неё доходит только «Авто»
  function setQuality(q) {
    quality = q; const shade = q < 3, short = q > 1; renderer.shadowMap.autoUpdate = true; Belt.keep = [1, 0.85, 0.55, 0.4][q]; Belt.shade = !short;
    if (Arts) Arts.fit(q > 1 || HAND && Setup.o.gfx !== 3); // телефону хватает листов краски вполовину: экран маленький, а память не резиновая
    if (renderer.shadowMap.enabled === shade && (!Arts || Arts.mode() === short)) return resize();
    renderer.shadowMap.enabled = moon.castShadow = shade; if (Arts) Arts.mode(short); scene.traverse(o => { for (const m of [].concat(o.material || [])) m.needsUpdate = true; });
    if (!look || !canvas.classList.contains('lit')) return resize();
    // Материалы собираются заново: пока видеокарта готовит их, на экране стоит последний кадр, время в игре тоже стоит
    const mine = holding = ++turns, free = () => { if (mine !== holding) return; holding = 0; resize(); setTimeout(() => look.prepareLamps(town).catch(() => {}), 200); };
    look.prepare().then(free, free); setTimeout(free, 4000);
  }
  function resize() {
    renderer.setPixelRatio(min(devicePixelRatio || 1, [1.75, 1.25, 0.9, 0.8][quality]));
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1 ? 58 : 44; camera.updateProjectionMatrix(); if (look) look.resize();
  }
  addEventListener('resize', resize);

  let last = 0;
  function frame(now) {
    const raw = min(0.1, (now - last) / 1000); last = now;
    if (holding) return void requestAnimationFrame(frame); if (!query.has('nopause')) watchSpeed(raw); Setup.tick(now);
    const dt = still() ? 0 : min(0.05, raw) * slowmo; tellHost();
    slowmo = mode === 'drive' && choosing() ? max(0.28, slowmo - raw * 2) : min(1, slowmo + raw * 0.55);
    requestAnimationFrame(frame); // сначала следующий кадр: одна ошибка не должна остановить картинку навсегда
    if (dt) { step(dt); snd('engine', train.v); }
    paint(dt);
  }
  // Новый вид: отдельный файл look.js, пока только в образце. Без него всё рисуется как раньше
  const look = window.Look ? window.Look({ T, scene, camera, renderer, train, wagons, belts, Belt, scenery, ground, bed, rails, moon, hemi, warm, beam, FOE, LOC, CAR_X, LEN, ROOF, cars, puff, burst, play, track, haloTex, trainGlow, glowMat, solidMat, zone, voice, mode: () => mode, rain: () => nights.rain, R, shake: k => { shake = max(shake, k); }, S: () => S, clock: () => clock, quality: () => quality, dawn: () => dawn, townX: () => townX, foes: () => foes, still: () => still(), inside: () => !!(hangar && hangar.visible) }) : null;
  // Образцы того, что появится только в игре: снаряд, призрак, река под мостом, цепь Болотника, депо, карточки пути. Лежат невидимыми, чтобы видеокарта подготовила всё при загрузке, а не посреди боя
  if (look) {
    const spare = new T.Group(), chain = glowMat.clone(); look.life.lava(chain); spare.visible = false; scene.add(spare);
    spare.add(new T.Mesh(shellGeo, shellMat), new T.Mesh(tunnelDef.solid, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false })), new T.InstancedMesh(tunnelDef.glow, chain, 1), ...window.Gorge.rivers(trip.HOLE)); raiseHangar();
    for (const id of ['way0', 'way1']) $(id).innerHTML = `<b>${L('Снежный перевал', 'Snowy pass')}</b><small>${L('больше угля, но туман', 'more coal, but fog')}</small>`; for (const id of ['fork', 'depot']) $(id).classList.add('warm');
  }
  setQuality(quality); reset(); if (look) look.set(true); go('menu');
  // Первый кадр после подготовки материалов, но не позже чем через 9 секунд
  { let gone = false; const begin = () => { if (gone) return; gone = true; requestAnimationFrame(t => { last = t; canvas.classList.add('lit'); for (const id of ['fork', 'depot']) $(id).classList.remove('warm'); frame(t); if (window.Host && Host.lit) Host.lit(); loadTracks(); if (look) setTimeout(() => look.prepareLamps(town).then(() => look.heat(hangar)).then(() => look.heat(town)).then(brew).catch(() => {}), 60); }); }; setTimeout(begin, 9000);
    try { paint(0.001, true); (look ? look.prepare() : Promise.resolve()).then(begin, e => { console.warn('подготовка: ' + e.message); begin(); }); } catch (e) { console.warn('подготовка: ' + e.message); begin(); } }

  // Для проверок из qa/
  window.__n = { scene, camera, look, lurk, puffs, track, get fallen() { return fallen; }, worn, wearSkins, get S() { return S; }, get mode() { return mode; }, get foes() { return foes; }, get slots() { return slots; }, get quality() { return quality; }, get road() { return road; }, get fork() { return fork; }, FOE, TOUGH, DUEL, RISE, spawn, freeze, get paused() { return paused; }, get adOn() { return adOn; }, get lvl() { return lvl; }, hero, train, HOUSES, SHOP, info: () => renderer.info.render, programs: () => renderer.info.programs.length, programKeys: () => renderer.info.programs.map(p => p.name + '|' + p.cacheKey.slice(-420)), toScreen, SLOTS, ROOF, room, priceOf, townX: () => townX, step, setModule, pop, glow: () => trainGlow.color.r, hurtFoe, yard, depart, get slowmo() { return slowmo; }, grab, smash, chip, HEAP, cars, shop, lords, nights, castBoss, moveModule, trophies: () => Object.keys(prizes).length, choosing, pickFork, skipRoad, upgrade, leaveTunnel, trip, finds, dropLoot, tail, bossHp, start(m, night = 1, twist = '') { reset(); S.night = night; S.twist = twist; S.need = coalNeed(night); townX = train.x - 500; go(m); }, advance(dt) { step(dt); moveCamera(dt); bigT = max(0, bigT - dt); } };
})();
