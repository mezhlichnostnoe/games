// Правила игры без картинки: вор, шум, мешок, жильцы, драка, телефон, полиция. Одинаково работает в браузере и в проверках node.
(function (root) {
  'use strict';
  const { Plan, Light } = typeof module !== 'undefined' ? require('./plan.js') : root, TOOLS = typeof module !== 'undefined' ? require('./tools.js') : root.TOOLS, Patrol = typeof module !== 'undefined' ? require('./patrol.js') : root.Patrol, Pass = typeof module !== 'undefined' ? require('./pass.js') : root.Pass, Crates = typeof module !== 'undefined' ? require('./crates.js') : root.Crates, Vault = typeof module !== 'undefined' ? require('./vault.js') : root.Vault;
  const TAU = Math.PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), hyp = Math.hypot;
  const turn = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
  const rng = seed => { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

  const RULES = {
    speed: [1.55, 2.95, 4.7], noise: [1.1, 3, 6.2], stride: [0.62, 0.8, 1.05], // присед, шаг, бег
    loadSlow: 0.22, loadLoud: 0.5, // размер мешка, здоровье и другие числа прокачки в tools.js
    ko: [32, 24, 16], police: 38, punch: 0.3, // сколько секунд лежит вырубленный на первом уровне: первый, второй, третий раз
    out: { weak: [20, 15, 10], strong: [15, 11, 8] }, // со второго уровня: хилые лежат дольше, крупные и спортивные встают быстрее
    dash: { len: 0.24, speed: 7.4, wait: 0.7, perfect: 0.32, counter: 5 }, // рывок: длится, скорость, пауза, окно точного уклонения, сила ответа
    quiet: 0.5, fee: 0.3, // надбавка за взятую цель, если никто не заметил; премия за взятую цель, доля от цели
    // Соседи: сколько добавляет каждый громкий звук (из 100), через сколько тишины и как быстро успокаиваются.
    near: { step: 0.75, slam: 5, hit: 1.7, shout: 13, ko: 5, calm: 4, drop: 1.3, warn: 60, howl: 5, hurry: 12 }, // hurry: на сколько секунд раньше приедет полиция, если к звонку жильца добавились соседи
    // Датчик на окне: wait секунд попискивает, потом howl секунд воет на весь дом.
    beep: { wait: 5, howl: 5, soft: 2.4, far: 15 }, spot: 6,
    touch: 0.68, // жилец видит только то, что в луче; мимо луча замечает, если в него почти врезались
    // Лампа с датчиком движения: hold горит после последнего движения, street добавка соседям, call с какого расстояния её замечает жилец, rest пауза между его проверками.
    flood: { hold: 5, street: 7, call: 13, rest: 22 },
    // Украли вещь, которой жилец занят: time секунд он обыскивает дом быстрым шагом (pace от обычного, но не быстрее max), look — сколько осматривается у пропажи.
    rush: { time: 45, pace: 1.6, max: 2.9, look: 1.5 },
    // Сейф: turn — цифр в секунду, пока держишь ручку; hot — сколько секунд после щелчка ещё можно отпустить; miss — шум промаха; code — открыть, когда код известен.
    // Полиция вызвана, и дом закрывается. hand: жилец обходит выходы сам спокойным шагом (pace от бега), work секунд у каждого.
    // shut: рольставни. warn воет сирена, fall падают, hold стоит поднятая, пока рядом никого, sink — как быстро сползает брошенная на полпути (долей в секунду), noise — шум подъёма.
    hand: { work: 1.1, pace: 0.5 }, shut: { warn: 3, fall: 0.8, hold: 6, sink: 0.1, noise: 3.2, near: 0.95 },
    safe: { turn: 3.1, hot: 0.65, miss: 2.6, work: 1.5, code: 1.1 },
    // Камера и датчик движения в комнате. charge — сколько секунд попадаться до тревоги, warn — отсчёт до сирены, lose — сколько не попадаться, чтобы тревога снялась, howl воет, rest молчит после сирены.
    // half — половина угла луча камеры, blind — мёртвая зона под ней, turn — как быстро она поворачивается за вором, low — во сколько раз труднее заметить вора вприсядку.
    cam: { charge: 1, warn: 5, lose: 1.2, howl: 5, rest: 8, far: 15, soft: 2.4, half: 0.36, blind: 0.9, turn: 1.1, low: 0.6 },
    motion: { on: 1.7, off: 2, charge: 0.22 }, // красный: стой, зелёный: иди
    chime: { every: 36, len: 7, mask: 0.4 }, // дом часовщика: пока часы бьют, шаги почти не слышны
    hum: { every: 1, noise: 2.3, call: 7.5, off: 0.95 }, // напольная глушилка: гудит на noise метров; охранник не дальше call метров идёт на звук и выключает её, подойдя на off
    toss: { base: 1.3, size: 0.9 }, // шум выложенной вещи: чем больше мест она занимала, тем громче
    // Витрина под стеклом: разбить кулаком слышно на smash метров, вырезать стеклорезом почти бесшумно. reach — откуда достаёт кулак.
    glass: { smash: 11, cut: 0.9, reach: 1.15, street: 16 },
    laser: { body: 0.2, rest: 6 }, // луч на высоте груди: сработал — молчит rest секунд
    half: 0.5, // цель заказа не набрана: скупщик платит такую долю
    radio: 4.2, // охранник зовёт полицию по рации прямо с места, столько секунд
  };
  // Удары жильцов: wind замах, reach дальность, arc половина угла, lunge шаг вперёд.
  const HITS = {
    hook: { wind: 0.78, reach: 1.75, arc: 1.15, lunge: 0.15, rest: 0.8 }, slam: { wind: 0.95, reach: 2.35, arc: 0.42, lunge: 0.55, rest: 1.05 },
    jab: { wind: 0.5, reach: 1.65, arc: 0.5, lunge: 0.3, rest: 0.6 }, pair: { wind: 0.55, reach: 1.7, arc: 0.5, lunge: 0.3, rest: 0.85, again: 0.42 },
  };
  const FOLK = {
    burly: { hp: 16, brave: true, speed: 3.45, walk: 1.7, hits: ['hook', 'hook', 'slam'], ko: 1, strong: true },
    thin: { hp: 11, brave: false, speed: 3.75, walk: 1.9, hits: ['jab', 'pair'], ko: 0.85 },
    vest: { hp: 15, brave: true, speed: 3.3, walk: 1.75, hits: ['hook', 'slam'], ko: 1, strong: true }, // сосед в майке: часто ходит к холодильнику
    rocker: { hp: 13, brave: true, speed: 3.7, walk: 1.9, hits: ['jab', 'hook', 'pair'], ko: 0.9 }, // сидит в наушниках и почти не слышит
    owl: { hp: 12, brave: false, speed: 3.6, walk: 1.7, hits: ['jab', 'pair'], ko: 0.9, dark: true }, // полуночник: не спит, ходит с этажа на этаж за кофе и не зажигает свет, чтобы глаза не отвыкли от звёзд
    gamer: { hp: 15, brave: true, speed: 3.4, walk: 1.8, hits: ['hook', 'pair', 'slam'], ko: 1, strong: true, own: true }, // брат полуночника: играет в приставку и то и дело встаёт размяться. own: замечает пропажу только своих вещей
    dreamer: { hp: 12, brave: false, speed: 3.5, walk: 1.6, hits: ['jab', 'hook'], ko: 0.9 }, // лунатик: бродит по дому с закрытыми глазами
    keeper: { hp: 14, brave: true, speed: 3.55, walk: 1.65, hits: ['jab', 'hook', 'slam'], ko: 0.95, locks: true }, // завхоз. locks: дёргает ручки запертых комнат, замечает открытый замок и запирает его снова
    chef: { hp: 16, brave: true, speed: 3.3, walk: 1.65, hits: ['hook', 'slam', 'hook'], ko: 1, strong: true, own: true }, // шеф-повар: ночью готовит у плиты, под шум вытяжки слышит хуже. own: замечает пропажу только своей сковороды
    coach: { hp: 16, brave: true, speed: 3.85, walk: 1.95, hits: ['jab', 'pair', 'hook'], ko: 1, strong: true, jog: 2.7 }, // тренер: бежит по дорожке, потом выбегает на круг вокруг дома и не запирает за собой. jog: скорость пробежки
    prepper: { hp: 12, brave: false, speed: 3.6, walk: 1.75, hits: ['jab', 'hook'], ko: 0.9 }, // параноик в шапочке из фольги: сидит у экранов, иногда ходит проверить запасы
    streamer: { hp: 11, brave: false, speed: 3.65, walk: 1.85, hits: ['jab', 'pair'], ko: 0.85, own: true }, // стример: в наушниках, слышит плохо. own: следит только за своим микрофоном
    clocker: { hp: 12, brave: false, speed: 3.4, walk: 1.55, hits: ['jab', 'hook'], ko: 0.9 }, // часовщик: сидит с лупой над часами
    magician: { hp: 13, brave: true, speed: 3.6, walk: 1.6, hits: ['jab', 'pair', 'hook'], ko: 0.95, dark: true, soft: true }, // фокусник: ходит в темноте и бесшумно. soft: кругов от его шагов не видно
    butler: { hp: 13, brave: false, speed: 3.5, walk: 1.6, hits: ['jab', 'hook'], ko: 0.95, pass: true }, // дворецкий. pass: проходит через запертые двери и запирает их за собой
    tycoon: { hp: 14, brave: false, speed: 3.2, walk: 1.5, hits: ['hook', 'slam'], ko: 1, strong: true }, // богач в шёлковом халате
    // Охранник: не спит, обходит дом и двор. torch: фонарик видит на столько метров даже в темноте, но луч уже. radio: зовёт полицию по рации, перерезанный телефон его не задержит.
    guard: { hp: 17, brave: true, speed: 3.55, walk: 1.75, hits: ['hook', 'jab', 'slam'], ko: 1, strong: true, own: true, pass: true, torch: 7.2, half: 0.5, radio: true },
  };

  const GLASS = { jcounter: 1, jtower: 1, tcounter: 1, ttower: 1, mcounter: 1, mtower: 1, ocounter: 1, otower: 1, dcounter: 1, dtower: 1 }; // мебель со стеклом
  class Sim {
    constructor(house, o = {}) {
      this.twist = o.twist && root.Daily && root.Daily.twists[o.twist] ? o.twist : null; const W = this.twist ? root.Daily.twists[this.twist] : {}; // условие заказа дня
      this.house = house; this.k = TOOLS.tune(W.up ? {} : o.up); this.target = o.goal ? Math.round(house.target * o.goal / 100) * 100 : house.target; this.seed = o.seed || 1; this.rnd = rng(this.seed * 7919 + house.stars); this.cast = o.folk || (W.cast ? W.cast(house, house.folk) : house.folk); this.known = new Set(o.known || []);
      this.plan = new Plan(house); this.light = new Light(this.plan);
      this.t = 0; this.phase = 'play'; this.events = []; this.police = null; this.power = true; this.wire = true;
      this.money = 0; this.cargo = []; this.stat = { noticed: 0, ko: 0, trips: 0, woke: 0, steps: 0 }; this.beep = null; this.jams = this.k.jam; this.hum = null; this.hums = this.k.humT > 0 ? 1 : 0;
      const s = house.truck.start;
      this.p = { x: s.x, z: s.z, a: Math.PI, vx: 0, vz: 0, pace: 0, crouch: false, moving: false, hp: this.k.hearts, heal: 0, bag: [], hidden: null, act: null, cd: 0, side: 1, combo: 0, swing: 0, stun: 0, down: 0, climb: null, walked: 0, loud: 0.5, burst: 0, room: 0, dash: null, dashCd: 0, power: 0, queue: false };
      this.alarm = 0; this.hush = 0; this.asked = false;
      for (const d of this.plan.doors) d.shut = undefined, d.auto = d.trace = false, this.plan.setDoor(d);
      this.setup(); this.limit = 0; if (W.start) W.start(this, (o.min || 4) * 60);
      this.light.update();
    }
    emit(type, d) { this.events.push(Object.assign({ type }, d)); }
    pick(a) { return a[Math.floor(this.rnd() * a.length)]; }
    // Двое в общих координатах: один может стоять внизу, другой уже на ступенях.
    pair(a, b) { return this.plan.pair(a.x, a.z, b.x, b.z); }
    gap(a, b) { return this.plan.dist(a.x, a.z, b.x, b.z); }
    weigh(l) { return l.size > 2 ? Math.max(2, l.size - this.k.strap) : l.size; } // грузовые ремни: крупная вещь занимает меньше мест
    get used() { return this.p.bag.reduce((s, l) => s + this.weigh(l), 0); }
    get load() { return this.used / this.k.bag; }

    setup() {
      const h = this.house;
      // добыча
      this.loot = []; let id = 0;
      const put = (o, x, z, y, a) => this.loot.push(Object.assign({ id: id++, size: 1, t: 0.35, taken: false }, o, { x, z, y, a, room: this.plan.roomAt(x, z) }));
      for (const b of h.big) put(Object.assign({ big: true, hx: b.x, hz: b.z }, b), b.x, b.z, b.y, b.a);
      // витрины: пока стекло цело, вещь видно, но не взять
      this.cases = h.things.filter(t => GLASS[t.k]).map((t, i) => ({ id: i, t, x: (t.r[0] + t.r[2]) / 2, z: (t.r[1] + t.r[3]) / 2, open: null })); this.caseOf = (x, z) => this.cases.find(c => x > c.t.r[0] && x < c.t.r[2] && z > c.t.r[1] && z < c.t.r[3]) || null;
      for (const l of this.loot) l.case = this.caseOf(l.x, l.z);
      const j = this.pick(h.jewel); put({ k: 'jewel', cost: h.jewelCost || 320, t: 0.5 }, j[0], j[1], j[2], j[3]);
      const free = h.places.slice(); for (const s of h.small) { const i = Math.floor(this.rnd() * free.length), p = free.splice(i, 1)[0]; put(s, p[0], p[1], p[2], p[3]); }
      // сейф: вещи внутри видны и доступны, только когда он открыт; записка с кодом лежит в одном из нескольких мест
      const V = h.safe; this.vault = null; this.code = false; if (V) { this.vault = { x: V.x, z: V.z, a: V.a, open: false, need: [0, 0, 0].map(() => Math.floor(this.rnd() * 10)), at: 0, pos: 0, hot: 0, tries: 0 }; for (const l of V.loot) put(Object.assign({ safe: true }, l), l.x, l.z, l.y, V.a); const n = this.pick(h.notes); put({ k: 'note', cost: 0, size: 0, t: 0.3, note: true }, n[0], n[1], n[2], n[3]); }
      Crates.fill(this, put); Vault.setup(this); this.total = this.loot.reduce((s, l) => s + l.cost, 0);
      this.wish = this.pick(this.loot.filter(l => l.cost >= (h.wishMin || 100) && !l.trophy && !l.safe && l.size < 4)); this.wishPay = Math.round(this.target * 0.02) * 10; // особый заказ: одна вещь на выбор заказчика
      for (const q of h.roomKeys || []) { const a = this.pick(q.at); put({ k: 'key', cost: 0, size: 0, t: 0.3, opens: q.door }, a[0], a[1], a[2], a[3]); }
      // подарок ночи: открытое окно, ключ или незапертая задняя дверь
      const gift = h.stars === 1 && this.seed % 5 !== 0 ? 'window' : this.pick(['window', 'window', 'key', 'back']);
      this.gift = gift; this.keys = h.keys.map(k => ({ ...k, has: false, seen: false })); this.key = false; this.ring = new Set(); this.pass = new Set();
      const wins = this.plan.windows.filter(w => !w.small && !w.up);
      if (gift === 'window') this.pick(wins.filter(w => !w.alarm && (!h.giftWins || h.giftWins.includes(w.id)))).open = true;
      for (const w of wins) w.own = w.open; // открыто хозяином, а не вором
      if (gift === 'key') this.pick(this.keys).has = true;
      if (gift === 'back') this.door('back').lock = false;
      for (const id of h.ajar || []) if (this.rnd() < 0.5) this.door(id).open = this.door(id).want = 1, this.plan.setDoor(this.door(id));
      // жильцы
      this.folk = [];
      for (const q of this.cast) {
        const kind = q.kind, f = FOLK[kind], b = q.bed || h.beds[q.at];
        this.folk.push({ id: this.folk.length, kind, f, x: b.x, z: b.z, a: b.a * Math.PI / 2, bed: b, state: b.lie ? 'sleep' : b.walk ? 'dream' : 'sofa', hp: f.hp, hear: 0, sus: 0, t: 0, nap: q.nap ? q.nap[0] + this.rnd() * (q.nap[1] - q.nap[0]) : 1e9, naps: q.naps || [70, 130], path: null, speed: 0, moving: false, ko: 0, lost: 0, last: null, room: 0, walked: 0, wary: 0, rush: 0, snore: 1, jobs: [], open: 0, hit: 0, combo: 0, cool: 0, repath: 0, stagger: 0, clues: 0, fixit: null, card: q.card || null, fuss: 0 });
        if (b.glow) this.light.set(b.glow, true);
      }
      // что можно найти на разведке: окна с датчиками, запертые комнаты, щиток, телефонная коробка
      const B = h.boxes; this.gear = [...this.plan.windows.filter(w => w.alarm).map(w => ({ id: 's:' + w.id, kind: 'sensor', x: w.x, z: w.z, w })), ...this.plan.doors.filter(d => d.inner).map(d => ({ id: 'k:' + d.id, kind: d.card ? 'card' : 'lock', x: d.x, z: d.z, d })), { id: 'power', kind: 'power', x: B.power.stand.x, z: B.power.stand.z }, { id: 'wire', kind: 'wire', x: B.wire.stand.x, z: B.wire.stand.z }];
      // лампы двора: nx, nz — куда светит, r — где ловит движение, look — из какого места дома на неё смотрят
      this.floods = (h.floods || []).map(q => ({ ...q, nx: [0, 1, 0, -1][q.a], nz: [1, 0, -1, 0][q.a], on: false, t: 0, rest: 0 })); for (const q of this.floods) this.gear.push({ id: 'f:' + q.id, kind: 'flood', x: q.x, z: q.z, q });
      // Камеры и датчики движения. a — куда смотрит (четверти оборота), arc — на сколько отворачивается в каждую сторону, r — дальность, T — время полного прохода.
      this.cams = [...(h.cams || []).map(q => ({ r: 5.4, arc: 0.75, T: 8, half: RULES.cam.half, ...q, type: 'cam' })), ...(h.motions || []).map(q => ({ r: 3.6, half: 0.95, ...q, type: 'motion' }))].map((q, i) => ({ ...q, base: q.a * Math.PI / 2, ang: q.a * Math.PI / 2, clock: q.ph === undefined ? i * 1.3 : q.ph, see: 0, warn: 0, howl: 0, rest: 0, gone: 0, next: 0, red: false, left: 0, jam: false }));
      this.lasers = (h.lasers || []).map(q => ({ ...q, low: !!q.T && !q.on, live: true, home: [q.x0, q.z0, q.x1, q.z1], x: (q.x0 + q.x1) / 2, z: (q.z0 + q.z1) / 2, rest: 0, hit: false })); for (const q of this.lasers) { this.gear.push({ id: 'z:' + q.id, kind: q.on ? 'curtain' : q.low ? 'glide' : 'laser', x: q.x + (q.go || 0) / 2, z: q.z + (q.goz || 0) / 2, q }); if (q.low) this.slide(q); }
      for (const q of this.cams) this.gear.push({ id: 'c:' + q.id, kind: q.type, x: q.x, z: q.z, q }); (h.bots || []).forEach((b, i) => { const q = Patrol.make(this, b, i); this.cams.push(q); this.gear.push({ id: 'c:' + q.id, kind: 'bot', get x() { return q.x; }, get z() { return q.z; }, q }); }); this.bong = h.chime ? { t: 14 + this.rnd() * 10, on: false } : null;
      if (this.vault) this.gear.push({ id: 'safe', kind: 'safe', x: this.vault.x, z: this.vault.z });
      // Выходы первого этажа. sh — рольставня: k от 0 (поднята) до 1 (опущена), want — куда едет.
      this.sealed = false; this.exits = [...this.plan.doors.filter(d => d.outer), ...this.plan.windows.filter(w => !w.up)]; this.shut = null;
      if (h.lockup === 'shut') { for (const o of this.exits) o.sh = { k: 0, want: 0, rest: 0, slow: false, help: 0 }; const d = this.door('front'), s = this.plan.out(d); this.gear.push({ id: 'shutter', kind: 'shutter', x: d.x + (d.dir === 'h' ? 0 : s * 0.4), z: d.z + (d.dir === 'h' ? s * 0.4 : 0) }); }
      this.light.set('porch', true); this.glow();
    }
    glow() { for (const id of this.house.burn || []) this.light.set(id, true); } // вывески и экраны горят всю ночь, пока есть ток
    door(id) { return this.plan.doors.find(d => d.id === id); }
    some(n) { const a = Object.keys(this.house.spots), out = []; while (out.length < n && a.length) out.push(a.splice(Math.floor(this.rnd() * a.length), 1)[0]); return out; }
    // Сколько секунд жилец пролежит после нокаута номер n, без перчаток.
    nap(f, n) { const i = Math.min(2, n - 1); return this.house.level >= 2 ? RULES.out[f.f.strong ? 'strong' : 'weak'][i] : RULES.ko[i] * f.f.ko; }
    ear(f) { return f.state === 'sofa' && f.bed.ear && (!f.bed.glow || this.light.lit(f.bed.glow)) ? f.bed.ear : 1; }

    // Всё, что попало в круг, это слышит. force: насколько громче обычного шага.
    noise(x, z, r, force = 1, by = null) {
      for (const f of this.folk) {
        if (f === by || f.state === 'ko') continue;
        const d = this.plan.dist(f.x, f.z, x, z), R = r * this.ear(f) * (force < 1.5 ? this.mask : 1);
        if (d > R) continue;
        const asleep = f.state === 'sleep' || f.state === 'dream', gain = (0.2 + 0.34 * (1 - d / R)) * force * (asleep ? 0.62 : 1) * (1 + f.wary * 0.35);
        f.hear = Math.min(1.2, f.hear + gain); f.heard = { x, z };
      }
    }
    // Скрип доски узнают сразу: кто не спит, идёт проверять; спящий на первый скрип ворочается, на второй подряд просыпается.
    squeak(x, z, r) {
      for (const f of this.folk) {
        if (f.state === 'ko' || this.plan.dist(f.x, f.z, x, z) > r * this.ear(f)) continue; f.heard = { x, z };
        if (f.state !== 'sleep' && f.state !== 'dream') { f.hear = Math.max(f.hear, 1); continue; }
        if (f.stir > 0) { f.hear = 1.2; f.stir = 0; } else { f.stir = 9; f.hear = Math.min(Math.max(f.hear, 0.45), 0.6); this.emit('stir', { f }); }
      }
    }
    get mask() { return this.bong && this.bong.on ? RULES.chime.mask : 1; } // бой часов прячет шаги вора
    loud(r) { this.p.burst = Math.max(this.p.burst, r * this.mask); }
    // Громкие звуки копятся у соседей. Полная шкала — они сами звонят в полицию.
    street(n) {
      if (this.police && this.police.near) return; const was = this.alarm, N = RULES.near; this.alarm = Math.min(100, was + n * this.k.near * (this.house.city ? 0.6 : 1)); this.hush = N.calm;
      if (was < N.warn && this.alarm >= N.warn && !this.asked) { this.asked = true; this.emit('neighbors'); }
      if (this.alarm >= 100 && this.police) { const P = this.police, t = Math.max(5, P.t - N.hurry); P.near = true; if (t < P.t) { P.t = t; this.emit('hurry'); } return; }
      if (this.alarm >= 100) { const t = RULES.police + this.k.police; this.police = { t, max: t, near: true }; this.emit('police', { near: true }); this.rouse(); }
    }

    update(dt, inp) {
      if (this.phase !== 'play') return;
      this.t += dt;
      this.moveDoors(dt); this.player(dt, inp); if (this.phase !== 'play') return; // уехал: в тот же миг его уже не поймать
      for (const f of this.folk) this.ai(f, dt); Pass.step(this);
      this.crowd(dt); Vault.swing(this, dt); if (this.plan.link) for (const o of [this.p, ...this.folk]) this.plan.cross(o); this.behind(); for (const b of this.beeps) this.sensor(dt, b); for (const q of this.floods) this.flood(dt, q); for (const q of this.cams) this.lens(dt, q); for (const q of this.lasers) { if (q.T) this.slide(q); if (q.on) Vault.pulse(this, q); this.beam(dt, q); } if (this.hum && this.hum.t > 0) this.buzz(dt); if (this.bong) this.chime(dt); if ((this.eyes = (this.eyes || 0) - dt) <= 0) { this.eyes = 0.3; this.scout(); Crates.scan(this, 0.3); }
      if (this.hush > 0) this.hush -= dt; else if (!this.police || !this.police.near) { this.alarm = Math.max(0, this.alarm - RULES.near.drop * dt); if (this.alarm < 30) this.asked = false; }
      this.lockdown(dt);
      if (this.limit > 0) { const was = this.limit; this.limit -= dt; if (was > 30 && this.limit <= 30) this.emit('patrol'); if (this.limit <= 0) { this.limit = 0; this.phase = 'busted'; this.emit('busted'); return; } } // заказ на скорость: патруль приезжает точно в срок
      if (this.police) {
        const was = this.police.t; this.police.t -= dt;
        if (was > 12 && this.police.t <= 12) this.emit('siren');
        if (this.police.t <= 0) { this.phase = 'busted'; this.emit('busted'); }
      }
      if (this.light.update()) this.emit('light');
    }

    // ---------- дом закрывается: 3★ после звонка в полицию, 5★ раньше — когда жилец очнулся или нашёл вырубленного ----------
    // Жилец знает о воре, полиция уже едет: 3★ — идёт запирать выходы сам, 5★ — включает рольставни. true, если он занялся выходами.
    trip() { if (this.house.lockup === 'shut' && !this.shut) this.shut = { t: RULES.shut.warn, on: false, down: false }; }
    secure(f) {
      const m = this.house.lockup; this.trip();
      if (m !== 'hand' || this.sealed || this.folk.some(q => q !== f && q.shuts && q.state !== 'ko')) return false; // обход выходов один на весь дом: закрывает кто-то один, остальные ищут вора
      const first = !f.shuts; f.shuts = []; let at = f; const left = this.exits.filter(o => this.loose(o));
      while (left.length) { left.sort((a, b) => this.gap(at, a) - this.gap(at, b)); f.shuts.push(at = left.shift()); }
      if (first && f.shuts.length) this.emit('lockup', { f }); return this.nextShut(f);
    }
    loose(o) { return o.want === undefined ? o.open && !o.small : !o.lock || !!o.want; } // открытое окно или незапертая дверь
    // Встать изнутри у следующего незакрытого выхода.
    nextShut(f) {
      const L = f.shuts || []; while (L.length && !this.loose(L[0])) L.shift(); if (!L.length) { if (f.shuts) { f.shuts = null; this.sealed = true; this.emit('sealed', { f }); } return false; }
      const o = L[0], s = -this.plan.out(o) * 0.6; f.state = 'shut'; f.t = 0; f.fixit = null; f.atk = null; this.go(f, o.x + (o.dir === 'h' ? 0 : s), o.z + (o.dir === 'h' ? s : 0), f.f.speed * RULES.hand.pace); return true;
    }
    lockExit(o, f) { if (o.want === undefined) { o.open = false; this.emit('window', { w: o, f }); } else this.relock(o); }
    // Опущена ли ставня настолько, что под ней не пройти.
    barred(o) { return !!o.sh && !!o.sh.want && o.sh.k > 0.12; }
    lockdown(dt) {
      const S = this.shut, R = RULES.shut, p = this.p; if (!S) return;
      if (!S.down) {
        if (!this.power) { if (S.on) { S.on = false; S.t = R.warn; this.emit('shutoff'); } return; } // без света ставни не упадут
        if (!S.on) { S.on = true; S.next = 0; this.emit('shutwarn'); } S.t -= dt; S.next -= dt; if (S.next <= 0) { S.next = 0.6; this.emit('shutsiren'); }
        if (S.t > 0) return; S.down = true; for (const o of this.exits) this.dropShut(o); this.emit('shutdown');
      }
      for (const o of this.exits) {
        const q = o.sh, held = p.act && p.act.goal.o === o, inway = p.climb && p.climb.o === o || [p, ...this.folk].some(b => this.at(b, o) < 0.45), busy = inway || this.at(p, o) < R.near;
        if (q.want) {
          if (held) { /* вор держит */ } else if ((q.help -= dt) > 0) { q.k -= dt / 1.2; if (q.k <= 0) this.liftShut(o); }
          else if (this.power) { if (inway && q.k < 0.12) q.k = 0; else { const was = q.k; q.k = Math.min(1, q.k + dt * (q.slow ? R.sink : 1 / R.fall)); if (was < 1 && q.k === 1) { q.slow = false; this.emit('shutclang', { o, x: o.x, z: o.z }); } } }
        } else if (this.power && !busy && (q.rest -= dt) <= 0) { this.dropShut(o); this.emit('shutfall', { o, x: o.x, z: o.z }); }
        this.plan.bar(o, this.barred(o));
      }
    }
    // Расстояние от человека до проёма.
    at(b, o) { return o.dir === 'h' ? hyp(b.x - clamp(b.x, o.from, o.to), b.z - o.z) : hyp(b.x - o.x, b.z - clamp(b.z, o.from, o.to)); }
    dropShut(o) { o.sh.want = 1; o.sh.slow = false; if (o.want) this.closeDoor(o, 5); }
    liftShut(o) { const q = o.sh; q.want = 0; q.k = 0; q.help = 0; q.slow = false; q.rest = RULES.shut.hold; this.plan.bar(o, false); this.emit('shutup', { o, x: o.x, z: o.z }); }

    // ---------- датчики на окнах ----------
    armed(w) { return w.alarm && !w.jam && this.power && !this.muffled(w.x, w.z); }
    // Отсчёт идёт у каждого открытого окна отдельно. beep — самое срочное из них: сперва те, что ещё можно успеть закрыть.
    get beep() { let r = null; for (const b of this.beeps) if (!r || (b.howl ? 100 : 0) + b.t < (r.howl ? 100 : 0) + r.t) r = b; return r; }
    set beep(v) { this.beeps = v ? [v] : []; }
    quiet(b) { this.beeps = this.beeps.filter(q => q !== b); }
    sensor(dt, b) {
      const w = b.w, B = RULES.beep; if (!this.power || !w.open || w.jam || this.muffled(w.x, w.z)) { this.quiet(b); this.emit('beepoff', { x: w.x, z: w.z, w }); return; }
      b.t -= dt; b.next -= dt;
      if (!b.howl) { if (b.next <= 0) { b.next = b.t < 2 ? 0.3 : 0.55; this.noise(w.x, w.z, B.soft, 0.7); this.emit('beep', { x: w.x, z: w.z, left: b.t }); } if (b.t <= 0) { b.howl = true; b.t = B.howl; b.next = 0; this.emit('howl', { x: w.x, z: w.z }); if (this.house.siren === 'police') this.wired(); } return; }
      if (b.next <= 0) { b.next = 0.6; this.noise(w.x, w.z, B.far, 1.5); this.street(RULES.near.howl); this.emit('howling', { x: w.x, z: w.z }); }
      if (b.t <= 0) { w.jam = true; this.quiet(b); this.emit('beepoff', { x: w.x, z: w.z, w }); }
    }
    // ---------- лампы двора с датчиком движения ----------
    // Ловит всех, кто идёт по двору в полный рост. Вприсядку вор проходит незаметно, без электричества лампа молчит.
    caught(q, o) { return (o.x - q.x) * q.nx + (o.z - q.z) * q.nz > 0 && hyp(o.x - q.x, o.z - q.z) < q.r && !this.plan.inside(o.x, o.z) && this.plan.clear(q.x, q.z, o.x, o.z, 2.3, 1.2); }
    flood(dt, q) {
      const p = this.p, F = RULES.flood, me = p.moving && !p.crouch && !p.hidden && !p.climb && p.down <= 0 && this.caught(q, p); q.rest = Math.max(0, q.rest - dt);
      if (this.power && (me || this.folk.some(f => f.moving && this.caught(q, f)))) { q.t = F.hold; if (!q.on) { q.on = true; this.light.set(q.id, true); this.emit('flood', { x: q.x, z: q.z, q, me }); if (me) { this.street(F.street); this.curious(q); } } return; }
      if (q.on && ((q.t -= dt) <= 0 || !this.power)) { q.on = false; this.light.set(q.id, false); this.emit('floodoff', { x: q.x, z: q.z, q }); }
    }
    // ---------- камеры и датчики движения в комнатах ----------
    live(q) { if (q.x0 !== undefined) return this.beamOn(q); if (q.type === 'bot') return !q.jam && !(q.nap > 0) && !this.muffled(q.x, q.z); return this.power && !q.jam && !this.muffled(q.x, q.z); }
    // ---------- напольная глушилка: на своём этаже гасит всю электронику вокруг, пока не сядет ----------
    muffled(x, z) { const H = this.hum; return !!H && H.t > 0 && this.plan.regOf(x) === H.reg && hyp(x - H.x, z - H.z) < H.r; }
    ahead(d, r, side = 0) { const p = this.p, o = { x: p.x + Math.sin(p.a + side) * d, z: p.z + Math.cos(p.a + side) * d }; this.plan.push(o, r, true); if (this.plan.inside(o.x, o.z) !== this.plan.inside(p.x, p.z) && this.plan.windows.some(w => (!w.open || w.bar) && (w.dir === 'h' ? (o.z - w.z) * (p.z - w.z) <= 0 && Math.abs((o.x + p.x) / 2 - w.x) < (w.to - w.from) / 2 + 0.3 : (o.x - w.x) * (p.x - w.x) <= 0 && Math.abs((o.z + p.z) / 2 - w.z) < (w.to - w.from) / 2 + 0.3))) return { x: p.x, z: p.z }; return this.plan.regOf(o.x) === this.plan.regOf(p.x) && hyp(o.x - p.x, o.z - p.z) < 1.2 && this.plan.clear(p.x, p.z, o.x, o.z, 0.4, 0.4) ? o : { x: p.x, z: p.z }; }
    free() { const p = this.p; return this.phase === 'play' && !p.hidden && !p.climb && !(p.down > 0) && !p.dash; } // руки свободны
    setHum() {
      if (!this.hums || !this.free()) return false; const p = this.p, o = this.ahead(0.5, 0.2); this.hums = 0; p.act = null; this.hum = { x: o.x, z: o.z, a: p.a, t: this.k.humT, max: this.k.humT, r: this.k.humR, reg: this.plan.regOf(o.x), next: 0.6, by: null };
      this.noise(o.x, o.z, 1.4); this.emit('humon', { x: o.x, z: o.z, r: this.k.humR }); return true;
    }
    buzz(dt) {
      const H = this.hum, R = RULES.hum; H.t -= dt; H.next -= dt; if (H.t <= 0) { H.t = 0; this.emit('humoff', { x: H.x, z: H.z }); return; } if (H.by && !['check', 'look'].includes(H.by.state)) H.by = null;
      if (H.by && hyp(H.by.x - H.x, H.by.z - H.z) < R.off) { H.t = 0; this.emit('humoff', { x: H.x, z: H.z, f: H.by }); return; }
      if (H.next > 0) return; H.next = R.every; this.noise(H.x, H.z, R.noise, 0.45); this.emit('hum', { x: H.x, z: H.z, r: H.r });
      if (!H.by) { const f = this.folk.filter(q => q.f.radio && ['sofa', 'walk', 'idle', 'home', 'look'].includes(q.state) && this.plan.regOf(q.x) === H.reg && this.gap(q, H) < R.call).sort((a, b) => this.gap(a, H) - this.gap(b, H))[0]; if (f) { if (f.state === 'sofa') { f.x = f.bed.out.x; f.z = f.bed.out.z; } this.investigate(f, H); H.by = f; } }
    }
    // Выложить вещь из мешка на пол: без номера — последнюю взятую. Лежит до конца ночи, можно забрать снова.
    toss(id) {
      const p = this.p, B = p.bag.filter(l => l.size), l = id === undefined ? B[B.length - 1] : B.find(q => q.id === id); if (!l || !this.free()) return false; const near = q => Math.min(9, ...this.loot.filter(o => o.floor && !o.taken && this.plan.regOf(o.x) === this.plan.regOf(q.x)).map(o => hyp(o.x - q.x, o.z - q.z))); let o = this.ahead(0.55, 0.15); if (near(o) < 0.45) o = [0.8, -0.8, 1.6, -1.6, 2.4, -2.4, 0].map((a, i) => this.ahead(i > 5 ? 1 : 0.65, 0.15, a)).reduce((b, q) => (near(b) < 0.45 && near(q) > near(b) ? q : b), o); const r = RULES.toss.base + RULES.toss.size * l.size;
      p.bag = p.bag.filter(q => q !== l); p.act = null; Object.assign(l, { taken: false, safe: false, t: 0.3, floor: true, tossed: true, x: o.x, z: o.z, y: 0.02 + this.plan.lift(o.x, o.z), a: p.a + 0.5 * (l.id % 3 - 1) }); this.noise(l.x, l.z, r); this.loud(r); this.emit('toss', { l }); return true;
    }
    // Попадает ли точка в луч камеры или в зону датчика. low — на какой высоте то, что ищем, wide — запас по углу.
    covers(q, x, z, low = 1.5, wide = 0) { if (this.plan.regOf(x) !== this.plan.regOf(q.x)) return false; const dx = x - q.x, dz = z - q.z, d = hyp(dx, dz); return d < q.r && (q.type !== 'cam' || d > RULES.cam.blind) && Math.abs(turn(Math.atan2(dx, dz), q.ang)) < q.half + wide && this.plan.clear(q.x, q.z, x, z, q.type === 'cam' ? 2.3 : q.type === 'bot' ? Patrol.BOT.eye : 1.3, low); }
    // Камера ведёт луч туда и обратно и задерживается по краям.
    aimOf(q) { const u = (q.clock % q.T) / q.T, tri = u < 0.5 ? u * 2 : 2 - u * 2, k = clamp((tri - 0.14) / 0.72, 0, 1), e = k * k * (3 - 2 * k); return q.base + q.arc * (e * 2 - 1); }
    lens(dt, q) {
      if (q.type === 'bot') { Patrol.step(this, dt, q); return; }
      const C = RULES.cam, p = this.p, cam = q.type === 'cam';
      if (!this.live(q)) { if (q.warn > 0 || q.howl > 0) this.emit('camoff', { x: q.x, z: q.z, q }); q.warn = q.howl = q.see = 0; q.red = false; return; }
      q.clock += dt; const busy = q.warn > 0 || q.howl > 0;
      if (cam) { const w = busy && q.last ? q.base + clamp(turn(Math.atan2(q.last.x - q.x, q.last.z - q.z), q.base), -q.arc - 0.35, q.arc + 0.35) : this.aimOf(q), d = turn(w, q.ang), v = C.turn * (busy ? 1 : 1.6) * dt; q.ang += clamp(d, -v, v); }
      else { const R = RULES.motion, T = R.on + R.off, u = q.clock % T; q.red = u < R.on; q.left = q.red ? R.on - u : T - u; }
      const hit = !p.hidden && p.down <= 0 && (cam || p.moving && (q.red || q.warn > 0)) && this.covers(q, p.x, p.z, p.crouch && !p.climb ? 0.75 : 1.5); if (hit) q.last = { x: p.x, z: p.z };
      if (q.howl > 0) {
        q.howl -= dt; q.next -= dt; if (q.next <= 0) { q.next = 0.6; this.noise(q.x, q.z, C.far, 1.5); this.street(RULES.near.howl); this.emit('howling', { x: q.x, z: q.z }); }
        if (q.howl <= 0) { q.rest = C.rest; this.emit('camoff', { x: q.x, z: q.z, q }); } return;
      }
      if (q.rest > 0) { q.rest -= dt; q.see = 0; return; }
      if (q.warn > 0) {
        q.gone = hit ? 0 : q.gone + dt; q.warn -= dt; q.next -= dt; if (q.next <= 0) { q.next = q.warn < 1.6 ? 0.3 : 0.55; this.noise(q.x, q.z, C.soft, 0.7); this.emit('beep', { x: q.x, z: q.z, left: q.warn, q }); }
        if (q.gone >= C.lose) { q.warn = q.see = 0; this.emit('camcalm', { x: q.x, z: q.z, q }); }
        else if (q.warn <= 0) { if (hit) { q.warn = 0; this.wail(q); } else q.warn = 0.001; } // ушёл из луча или замер до нуля — сирена завоет, только если попадёшься снова
        return;
      }
      const was = q.see; q.see = clamp(q.see + (hit ? dt / (cam ? C.charge : RULES.motion.charge) * (cam && p.crouch ? C.low : 1) : -dt * 0.7), 0, 1); if (hit && !was) this.emit('camsee', { x: q.x, z: q.z, q });
      if (q.see >= 1) { q.warn = C.warn; q.gone = 0; q.next = 0; this.emit('camwarn', { x: q.x, z: q.z, q }); }
    }
    // Лазер: свой аккумулятор, поэтому щиток и карманная глушилка его не берут, только напольная. Вприсядку луч проходит над головой.
    // Отсчёт кончился: сирена. Охранник слышит её по рации, где бы он ни был.
    // Звон витрины слышит вся охрана: двое ближних бегут смотреть, остальные настороже.
    crash(c) { this.folk.filter(f => f.f.radio && ['sofa', 'walk', 'idle', 'home', 'look'].includes(f.state)).map(f => [f, this.plan.dist(f.x, f.z, c.x, c.z)]).sort((a, b) => a[1] - b[1]).forEach(([f], i) => { if (i > 1) { f.wary = Math.min(2, f.wary + 0.5); f.heard = { x: c.x, z: c.z }; return; } if (f.state === 'sofa') { f.x = f.bed.out.x; f.z = f.bed.out.z; } this.investigate(f, { x: this.p.x, z: this.p.z }); }); }
    wail(q) { q.howl = RULES.cam.howl; q.next = 0; this.emit('howl', { x: q.x, z: q.z, q }); if (this.house.siren === 'police') this.wired(); const at = q.last || q; for (const f of this.folk) if (f.f.radio && ['sofa', 'walk', 'idle', 'home', 'look'].includes(f.state)) { if (f.state === 'sofa') { f.x = f.bed.out.x; f.z = f.bed.out.z; } this.investigate(f, at); } }
    far(q, x, z) { const dx = q.x1 - q.x0, dz = q.z1 - q.z0, k = clamp(((x - q.x0) * dx + (z - q.z0) * dz) / (dx * dx + dz * dz || 1), 0, 1); return hyp(x - q.x0 - dx * k, z - q.z0 - dz * k); }
    beamOn(q) { const H = this.hum; return !(H && H.t > 0 && this.plan.regOf(q.x) === H.reg && this.far(q, H.x, H.z) < H.r); }
    // Жёлтый луч у самого пола. Едет по рельсам туда и обратно с короткой остановкой на краях или кружит вокруг алтаря, упираясь в колонны и стены.
    slide(q, t = this.t) { const [x0, z0, x1, z1] = q.home; if (q.spin) { const a = (t / q.T + (q.ph || 0)) * 2 * Math.PI, s = Math.sin(a), c = Math.cos(a), r = this.reach(q, a); q.a = a; q.x0 = x0 + s * q.spin; q.z0 = z0 + c * q.spin; q.x1 = x0 + s * r; q.z1 = z0 + c * r; } else { const u = (((t / q.T + (q.ph || 0)) % 1) + 1) % 1, k = clamp(((u < 0.5 ? u * 2 : 2 - u * 2) - 0.05) / 0.9, 0, 1), dx = (q.go || 0) * k, dz = (q.goz || 0) * k; q.dir = k > 0 && k < 1 ? (u < 0.5 ? 1 : -1) : 0; q.x0 = x0 + dx; q.x1 = x1 + dx; q.z0 = z0 + dz; q.z1 = z1 + dz; } q.x = (q.x0 + q.x1) / 2; q.z = (q.z0 + q.z1) / 2; }
    reach(q, a) { const N = 240, [x, z] = q.home; if (!q.far) { q.far = []; for (let i = 0; i < N; i++) { const s = Math.sin(i / N * 2 * Math.PI), c = Math.cos(i / N * 2 * Math.PI); let r = q.spin + 0.1; while (r < (q.lim || 9) && this.plan.clear(x + s * q.spin, z + c * q.spin, x + s * (r + 0.1), z + c * (r + 0.1), 0.3, 0.3)) r += 0.1; q.far.push(r); } } return q.far[((Math.round(a / (2 * Math.PI) * N) % N) + N) % N]; }
    beam(dt, q) {
      if (q.rest > 0) q.rest -= dt; const p = this.p; q.hit = q.rest > 0; if (q.rest > 0 || !q.live || p.crouch && !q.low && !q.on && !p.climb && !p.dash || p.hidden || p.down > 0 || !this.beamOn(q) || this.plan.regOf(p.x) !== this.plan.regOf(q.x) || this.far(q, p.x, p.z) > RULES.laser.body) return;
      q.rest = RULES.laser.rest; q.hit = true; this.stat.laser = (this.stat.laser || 0) + 1; this.emit('laser', { x: p.x, z: p.z, q }); this.noise(p.x, p.z, RULES.cam.far, 1.5); this.street(RULES.near.howl); this.wired();
      for (const f of this.folk) if (f.f.radio && ['sofa', 'walk', 'idle', 'home', 'look'].includes(f.state)) { if (f.state === 'sofa') { f.x = f.bed.out.x; f.z = f.bed.out.z; } this.investigate(f, { x: p.x, z: p.z }); }
    }
    // Стекло витрины: how — cut или smash.
    crackCase(c, how) { c.open = how; if (how === 'smash') { this.noise(c.x, c.z, RULES.glass.smash, 1.6); this.loud(RULES.glass.smash); this.street(RULES.glass.street); this.crash(c); } this.emit('glass', { c, how, x: c.x, z: c.z }); }
    // Особняк и «Город»: сигнализация подключена к полиции. Сирена сразу вызывает её и роняет ставни.
    wired() { if (!this.police) { const t = RULES.police + this.k.police; this.police = { t, max: t, wired: true }; this.emit('police', { wired: true }); this.rouse(); } this.trip(); }
    // Самая срочная тревога: сколько осталось до сирены.
    get trap() { let r = null; for (const q of this.cams) if (q.warn > 0 && (!r || q.warn < r.warn)) r = q; return r; }
    // Бой часов в доме часовщика.
    chime(dt) { const B = this.bong, R = RULES.chime; B.t -= dt; if (B.t > 0) return; B.on = !B.on; B.t = B.on ? R.len : R.every - R.len; this.emit('chime', { on: B.on }); }
    // Ближний из тех, кто не спит, идёт к окну посмотреть, отчего зажглось.
    curious(q) {
      if (q.rest > 0 || this.police) return; const at = { x: q.look[0], z: q.look[1], yard: true }, f = this.folk.filter(o => ['sofa', 'walk', 'idle', 'home'].includes(o.state) && this.gap(o, at) < RULES.flood.call).sort((a, b) => this.gap(a, at) - this.gap(b, at))[0]; if (!f) return;
      for (const o of this.floods) o.rest = RULES.flood.rest; if (f.state === 'sofa') { f.state = 'wake'; f.t = 0.6; f.why = at; this.emit('huh', { f, yard: true }); } else this.investigate(f, at);
    }
    // Вор разглядел устройство: оно останется на плане.
    scout() { const p = this.p; if (p.hidden || p.climb) return; for (const q of this.lasers) if (!this.known.has('z:' + q.id) && this.far(q, p.x, p.z) < RULES.spot && this.plan.clear(p.x, p.z, q.x, q.z, 1.6, 2.2)) { this.known.add('z:' + q.id); this.emit('spot', { g: this.gear.find(g => g.q === q) }); return; } for (const l of this.loot) if (!l.spot && !l.taken && !l.safe && Math.abs(l.x - p.x) < 7 && hyp(l.x - p.x, l.z - p.z) < 6.5 && this.plan.clear(p.x, p.z, l.x, l.z, 1.6, 2)) l.spot = true; for (const g of this.gear) if (!this.known.has(g.id) && !(g.d && !g.d.lock) && hyp(g.x - p.x, g.z - p.z) < RULES.spot && this.plan.clear(p.x, p.z, g.x, g.z, 1.6, 2.2)) { this.known.add(g.id); this.emit('spot', { g }); return; } }

    moveDoors(dt) {
      for (const d of this.plan.doors) if (d.open !== d.want) {
        d.open = d.want > d.open ? Math.min(d.want, d.open + dt * d.speed) : Math.max(d.want, d.open - dt * d.speed);
        this.plan.setDoor(d); if (d.keep && !d.want && !d.open) this.turnKey(d);
      }
    }
    // Кто прошёл спокойно, прикрывает дверь за собой. Кто пробежал, оставляет её распахнутой.
    behind() {
      const p = this.p, by = [p, ...this.folk.filter(f => !['sleep', 'sofa'].includes(f.state))];
      for (const d of this.plan.doors) {
        if (d.want !== 1 || d.open < 1) continue; const mine = hyp(p.x - d.x, p.z - d.z);
        if (mine < 0.55 && !p.down) { if (p.pace === 2 && p.moving) { d.auto = false; d.trace = true; } else if (d.trace) { d.auto = true; d.trace = false; } }
        if (d.auto && by.every(o => hyp(o.x - d.x, o.z - d.z) > 1.05)) { d.auto = false; this.closeDoor(d, 1.7); if (mine < 2) { this.noise(d.x, d.z, 1.1); this.loud(1.1); } }
      }
    }
    // Завхоз запирает комнату. keep: дверь ещё закрывается, ключ повернётся, когда она встанет на место.
    turnKey(d) { d.keep = d.mine = false; if (d.lock) return; d.lock = true; this.emit('relock', { d, x: d.x, z: d.z }); }
    relock(d) { d.keep = true; if (d.want) this.closeDoor(d, 2.4); else if (!d.open) this.turnKey(d); }
    closeDoor(d, speed) { d.want = 0; d.speed = speed; d.trace = d.auto = false; this.emit('shut', { x: d.x, z: d.z }); }
    openDoor(d, speed, from) {
      if (d.want === 1) return; d.want = 1; const wild = speed > 4; d.auto = !wild; d.trace = wild && from === this.p; if (wild) this.street(RULES.near.slam); d.speed = speed;
      d.side = d.dir === 'h' ? (from.z > d.z ? -1 : 1) : (from.x > d.x ? -1 : 1);
      this.emit('door', { x: d.x, z: d.z, speed });
    }

    // ---------- вор ----------
    player(dt, inp) {
      const p = this.p, R = RULES;
      if (!inp.act) this.actHeld = false; // отпустил кнопку: это видно и в прыжке, и лёжа
      p.cd -= dt; p.dashCd -= dt; p.power = Math.max(0, p.power - dt); p.swing = Math.max(0, p.swing - dt * 4.5); p.burst = Math.max(0, p.burst - dt * 9);
      if (p.stun > 0) p.stun -= dt;
      if (p.down > 0) { p.down -= dt; p.moving = false; p.loud = 0.5; if (p.down <= 0) { p.down = 0; p.hp = 2; this.emit('up'); } return; }
      if (p.hp < this.k.hearts && !this.folk.some(f => f.state === 'chase')) { p.heal += dt; if (p.heal > 9) { p.heal = 0; p.hp++; this.emit('heal'); } }
      p.crouch = !!inp.crouch;
      if (p.climb) { this.climb(dt); return; }
      const mag = hyp(inp.x || 0, inp.z || 0);
      if (p.hidden) { p.moving = false; p.loud = 0.4; p.vx = p.vz = 0; if ((inp.act && !this.actHeld) || mag > 0.6) this.unhide(); this.actHeld = !!inp.act; return; }

      // рывок: только в драке, на мгновение делает неуязвимым
      if (inp.dash && !p.dash && p.dashCd <= 0) this.dash(inp, mag);
      if (p.dash) {
        const D = p.dash, ox = p.x, oz = p.z; if (inp.punch) p.queue = true; D.t -= dt; p.x += D.x * R.dash.speed * dt; p.z += D.z * R.dash.speed * dt; this.plan.push(p, 0.26, true); p.moving = hyp(p.x - ox, p.z - oz) > 0.01; p.act = null; p.vx = D.x * 2.5; p.vz = D.z * 2.5; p.loud += (4 - p.loud) * Math.min(1, dt * 12);
        if (D.t <= 0) { p.dash = null; p.dashCd = R.dash.wait; } return;
      }

      const near = this.near(), goal = near && !near.off ? near : null;
      // действие удержанием; если цель сменилась под рукой, новое действие ждёт нового нажатия
      if (p.act && inp.act && goal && p.act.id !== goal.id) { p.act = null; this.actHeld = true; }
      if (goal && inp.act && (mag < 0.3 || goal.kind === 'swipe') && p.stun <= 0) { // карточку тащат на ходу: кнопки движения не мешают
        if (!p.act || p.act.id !== goal.id) p.act = this.fresh(inp) ? { id: goal.id, t: goal.kind === 'lift' ? (1 - goal.o.sh.k) * goal.time : 0, goal, tick: 0 } : null;
        if (p.act) {
          const a = p.act; a.t += dt; a.tick -= dt; if (goal.kind === 'crack') this.dial(dt); else if (goal.kind === 'lift') { goal.o.sh.k = Math.max(0, 1 - a.t / goal.time); goal.o.sh.slow = true; } p.a += turn(Math.atan2(goal.x - p.x, goal.z - p.z), p.a) * Math.min(1, dt * 12);
          if (goal.noise && a.tick <= 0) { a.tick = 0.55; this.noise(p.x, p.z, goal.noise); this.loud(goal.noise); this.emit('work', { kind: goal.kind }); }
          if (a.t >= goal.time) { p.act = null; this.actHeld = true; this.perform(goal); }
        }
      } else { if (p.act && p.act.goal.kind === 'crack' && !inp.act) this.dialStop(p.act); p.act = null; if (this.vault) this.vault.hot = 0; }

      // удар
      if (inp.punch && p.cd > 0 && p.cd < 0.2) p.queue = true; // нажатие чуть раньше срока не теряется
      if ((inp.punch || p.queue) && p.cd <= 0 && p.stun <= 0) { p.queue = false; this.punch(inp); }

      // ход
      const pace = p.crouch ? 0 : clamp(inp.pace === undefined ? 1 : inp.pace, 0, 2), busy = p.stun > 0 || p.act;
      let v = busy ? 0 : R.speed[pace] * (p.crouch ? this.k.creep : 1) * (1 - R.loadSlow * this.load * this.k.haul) * (p.cd > 0 ? 0.55 : 1);
      const k = mag > 0.12 ? v / mag : 0, tx = (inp.x || 0) * k, tz = (inp.z || 0) * k, e = Math.min(1, dt * 11);
      p.vx += (tx - p.vx) * e; p.vz += (tz - p.vz) * e; p.pace = pace;
      const ox = p.x, oz = p.z; p.x += p.vx * dt; p.z += p.vz * dt;
      if (k) for (const d of this.plan.doors) {
        if (d.want || d.lock || d.bar) continue;
        const cx = clamp(p.x, d.r[0], d.r[2]), cz = clamp(p.z, d.r[1], d.r[3]);
        if (hyp(p.x - cx, p.z - cz) < 0.42 && (d.x - p.x) * tx + (d.z - p.z) * tz > 0) {
          this.openDoor(d, [0.95, 2, 6][pace], p); const r = [0.9, 2.6, 5.5][pace]; this.noise(d.x, d.z, r); this.loud(r);
        }
      }
      this.plan.push(p, 0.26, true); if (p.act && p.act.goal.kind === 'swipe') Pass.tail(this, dt, p.act.goal.f);
      const step = hyp(p.x - ox, p.z - oz); p.moving = step > dt * 0.35;
      if (mag > 0.12 && !busy && p.cd < -0.1) p.a += turn(Math.atan2(inp.x, inp.z), p.a) * Math.min(1, dt * 13);
      const c = this.plan.cell(p.x, p.z), room = this.plan.room[c]; if (room || !this.plan.inside(p.x, p.z)) { if (room && !p.room) this.emit('enter'); p.room = room; }

      // шаги
      const loudness = p.moving ? this.stepNoise(pace) : 0.5; p.loud += (loudness - p.loud) * Math.min(1, dt * 9);
      if (p.moving) {
        p.walked += step;
        if (p.walked > R.stride[pace]) {
          p.walked = 0; this.stat.steps++; let r = loudness; const board = this.creak(p.x, p.z);
          if (board !== this.board && board >= 0) { r = pace ? Math.max(4.8 * this.mask, r) : 1.2; this.loud(r / this.mask); this.emit('creak', { x: p.x, z: p.z, r }); this.creaked = (this.creaked || 0) + 1; if (pace) this.squeak(p.x, p.z, r); }
          this.board = board;
          this.noise(p.x, p.z, r); if (pace === 2) this.street(RULES.near.step); this.emit('step', { me: true, r, floor: this.floor(p.x, p.z), pace, soft: this.k.step });
        }
      }
      // выгрузка в грузовик
      const D = this.house.truck.drop;
      if (p.bag.length && hyp(p.x - D.x, p.z - D.z) < D.r) {
        this.drop = (this.drop || 0) - dt;
        if (this.drop <= 0) { this.drop = 0.2; const l = p.bag.pop(); this.cargo.push(l); this.money += l.cost; this.emit('sold', { l, last: !p.bag.length }); if (!p.bag.length) this.stat.trips++; }
      } else this.drop = 0.25;
    }
    fresh() { if (this.actHeld) return false; return true; }
    floor(x, z) {
      const c = this.plan.cell(x, z), r = this.plan.room[c]; if (this.plan.link && this.plan.onStairs(x, z)) return 'wood';
      if (r) { if (this.plan.rug[c]) return 'rug'; return this.house.rooms[r - 1].floor; }
      if (z > this.house.street.walk[1]) return 'stone';
      for (const p of this.house.paths) if (x > p[0] && x < p[2] && z > p[1] && z < p[3]) return p[4] === 'deck' ? 'deck' : 'stone';
      return this.house.city ? 'stone' : 'grass';
    }
    stepNoise(pace) {
      const k = { rug: 0.55, carpet: 0.55, wood: 1, dark: 1, deck: 1.05, concrete: 1.05, tile: 1.15, check: 1.15, bath: 1.15, stone: 1, grass: 0.75, terra: 1.15, mint: 1.15, moro: 1.15, mats: 1.05, bay: 1.05, grid: 1.05, dock: 1.05 }[this.floor(this.p.x, this.p.z)] || 1;
      return RULES.noise[pace] * k * this.k.step * (1 + RULES.loadLoud * this.load * this.k.haul) * this.mask;
    }
    creak(x, z) { return this.house.creaks.findIndex(c => x > c[0] && x < c[2] && z > c[1] && z < c[3]); }

    // Что можно сделать прямо здесь. Начатое действие держит свою цель: соседняя вещь его не перебивает.
    near() {
      const p = this.p, fx = Math.sin(p.a), fz = Math.cos(p.a); let best = null, bs = 1e9;
      const add = (id, kind, x, z, reach, time, extra) => {
        const dx = x - p.x, dz = z - p.z, d = hyp(dx, dz); if (d > reach) return;
        const s = d - (d > 0.05 ? (dx * fx + dz * fz) / d * 0.4 : 0.4) + ((extra && extra.bias) || 0) - (p.act && p.act.id === id ? 2 : 0); if (s < bs) { bs = s; best = Object.assign({ id, kind, x, z, time }, extra); }
      };
      const out = !this.plan.inside(p.x, p.z);
      for (const l of this.loot) {
        const box = l.crate && !l.floor ? l.crate : null, far = box ? 2 : 1.3; if (l.taken || l.safe || l.case && !l.case.open && !l.floor || Math.abs(l.x - p.x) > far || Math.abs(l.z - p.z) > far) continue;
        const [lx, lz] = box ? Crates.edge(p, box) : [l.x, l.z]; if (!this.plan.clear(p.x, p.z, lx, lz, 2, 2) || this.plan.inside(l.x, l.z) === out) continue; // сквозь закрытое окно не достать
        const full = this.used + this.weigh(l) > this.k.bag;
        add('l' + l.id, 'take', lx, lz, box ? Crates.CRATE.reach : 1.25, l.t, { l, y: l.y, off: full ? 'full' : null, noise: l.size > 1 ? 1.6 : 0, bias: (full ? 0.35 : 0) + (l.tossed ? 0.45 : 0) - (box && !full ? 0.25 : 0) });
      }
      for (const c of this.cases) if (!c.open && !out && Math.abs(c.x - p.x) < 2.4 && Math.abs(c.z - p.z) < 2.4) { const x = clamp(p.x, c.t.r[0] + 0.15, c.t.r[2] - 0.15), z = clamp(p.z, c.t.r[1] + 0.15, c.t.r[3] - 0.15); if (this.plan.clear(p.x, p.z, x, z, 2, 2)) add('g' + c.id, 'cut', x, z, 1, this.k.cut || 1, { c, y: 1, off: this.k.cut ? null : 'glass', noise: RULES.glass.cut * this.k.hush, bias: 0.05 }); }
      const V = this.vault; if (V && !V.open && this.plan.clear(p.x, p.z, V.x, V.z, 2, 2)) { if (this.code) add('safe', V.big ? 'vault' : 'safe', V.x, V.z, 1.2, V.big ? Vault.VAULT.code : RULES.safe.code, { y: V.big ? 1.1 : 0.7, noise: V.big ? 2 * this.k.hush : 0.9 }); else add('safe', 'crack', V.x, V.z, 1.2, 1e9, { y: 0.7, noise: RULES.safe.work * this.k.hush }); }
      Pass.near(this, add); Patrol.near(this, add); Crates.near(this, add, out); if (this.jams > 0) for (const q of this.cams) if (q.type !== 'bot' && this.live(q) && this.plan.clear(p.x, p.z, q.x, q.z, 2, 2.3)) add('j' + q.id, 'jam', q.x, q.z, 1.15, 1.3, { q, y: 1.7, bias: 0.2 });
      const raise = o => o.sh && o.sh.want && (o.sh.k > 0.12 || !!p.act && p.act.id === 's' + o.id);
      for (const w of this.plan.windows) {
        if (w.small || w.up) continue;
        const cx = w.dir === 'h' ? clamp(p.x, w.from + 0.35, w.to - 0.35) : w.x, cz = w.dir === 'v' ? clamp(p.z, w.from + 0.35, w.to - 0.35) : w.z;
        if (raise(w)) add('s' + w.id, 'lift', cx, cz, 0.85, this.k.lift, { o: w, y: 1, noise: RULES.shut.noise * this.k.hush });
        else if (w.open && this.beeps.some(b => b.w === w && !b.howl && b.out !== out)) add('b' + w.id, 'shutwin', cx, cz, 0.8, 0.25, { w, y: 1, bias: -0.5 });
        else if (w.open) add('w' + w.id, 'climb', cx, cz, 0.72, 0.12, { w, y: 1 });
        else if (this.armed(w) && this.jams > 0) add('j' + w.id, 'jam', cx, cz, 0.72, 1.3, { w, y: 1 });
        else add('w' + w.id, out ? 'pry' : 'unlatch', cx, cz, 0.72, out ? 4 * this.k.pick : 0.9, { w, y: 1, noise: out ? 2.4 * this.k.hush : 1, danger: this.armed(w) });
      }
      for (const d of this.plan.doors) if (raise(d)) add('s' + d.id, 'lift', d.x, d.z, 0.95, this.k.lift, { o: d, y: 1, noise: RULES.shut.noise * this.k.hush }); else if (d.lock && !d.want && !d.round) {
        const home = d.inner ? this.within(d) : !out;
        if (home) add('d' + d.id, 'unbolt', d.x, d.z, 0.95, 0.6, { d, y: 1, noise: 1.2 });
        else if (d.card) Pass.door(this, add, d);
        else if (d.inner) { if (this.ring.has(d.id)) add('d' + d.id, 'unlockroom', d.x, d.z, 0.95, 0.7, { d, y: 1, noise: 1 }); else add('d' + d.id, 'pick', d.x, d.z, 0.95, 7 * this.k.pick, { d, y: 1, noise: 1.5 * this.k.hush }); }
        else if (this.key) add('d' + d.id, 'unlock', d.x, d.z, 0.95, 0.7, { d, y: 1, noise: 1 });
        else add('d' + d.id, 'pick', d.x, d.z, 0.95, 6 * this.k.pick, { d, y: 1, noise: 1.3 * this.k.hush });
      }
      if (out) for (const k of this.keys) if (!k.seen) add('k' + k.id, k.id === 'mat' ? 'mat' : 'pot', k.x, k.z, 0.85, 0.5, { k, y: 0.2, bias: 0.1 });
      const b = this.house.boxes;
      if (this.wire && out) add('wire', 'wire', b.wire.x, b.wire.z, 0.9, 2.2, { y: 1.3, noise: 1.2 });
      if (this.power && out) add('power', 'power', b.power.x, b.power.z, 0.9, 1, { y: 1.3, noise: 1.6 });
      if (!this.seen()) for (const t of this.house.things) if (t.hide) add('h' + t.k, 'hide', t.hide.x, t.hide.z, 0.8, 0.25, { t, y: 1.2, bias: 0.15 });
      const c = this.house.truck.cab; add('cab', 'leave', c.x, c.z, 1.3, 0.9, { y: 1.4 });
      return best;
    }
    within(d) { const r = this.house.rooms[this.p.room - 1]; return !!r && r.id === d.inner; } // вор уже в той комнате, которую запирает дверь: изнутри она открывается без ключа
    seen() { return this.folk.some(f => f.state === 'chase' && f.lost < 0.6); }

    perform(g) {
      const p = this.p;
      if (g.l && g.l.note) { g.l.taken = true; this.code = true; this.emit('note', { l: g.l }); }
      else if (g.l && g.l.tells) { g.l.taken = true; Crates.book(this, g.l); }
      else if (g.cr) { if (g.kind === 'pet') Crates.pet(this, g.cr); else Crates.open(this, g.cr); }
      else if (g.kind === 'safe' || g.kind === 'vault') this.unseal();
      else if (g.kind === 'cut') this.crackCase(g.c, 'cut');
      else if (g.l && g.l.opens) { g.l.taken = true; this.ring.add(g.l.opens); this.emit('roomkey', { l: g.l }); }
      else if (g.l) { g.l.taken = true; g.l.tossed = false; p.bag.push(g.l); this.emit('take', { l: g.l }); if (g.l.glow) this.light.set(g.l.glow, false); }
      else if (g.kind === 'pry' || g.kind === 'unlatch') { g.w.open = true; this.emit('window', { w: g.w }); if (this.armed(g.w)) this.beeps = this.beeps.filter(b => b.w !== g.w).concat({ w: g.w, t: RULES.beep.wait, next: 0.15, howl: false, out: !this.plan.inside(p.x, p.z) }); } // out: открыто снаружи, закрывать надо изнутри
      else if (g.kind === 'shutwin') { g.w.open = false; this.emit('window', { w: g.w }); }
      else if (g.kind === 'lift') this.liftShut(g.o);
      else if (g.kind === 'switch') Patrol.off(this, g.q);
      else if (g.kind === 'swipe') Pass.take(this, g.f);
      else if (g.kind === 'jam') { const o = g.w || g.q; this.jams--; o.jam = true; this.emit('jam', { x: o.x, z: o.z, w: g.w, q: g.q }); }
      else if (g.kind === 'climb') {
        const w = g.w, h = w.dir === 'h', side = h ? Math.sign(p.z - w.z) : Math.sign(p.x - w.x), at = h ? clamp(p.x, w.from + 0.35, w.to - 0.35) : clamp(p.z, w.from + 0.35, w.to - 0.35);
        const A = h ? { x: at, z: w.z + side * 0.5 } : { x: w.x + side * 0.5, z: at }, B = h ? { x: at, z: w.z - side * 0.62 } : { x: w.x - side * 0.62, z: at };
        p.climb = { o: w, A, B, t: 0, len: 0.85 + this.load * 0.5 }; p.a = Math.atan2(B.x - A.x, B.z - A.z); this.noise(p.x, p.z, 1.8 + this.load); this.loud(1.8 + this.load); this.emit('climb');
      } else if (g.kind === 'pick' || g.kind === 'unlock' || g.kind === 'unlockroom' || g.kind === 'unbolt' || g.kind === 'badge' || g.kind === 'clone') { g.d.lock = false; g.d.mine = !!g.d.inner; g.d.keep = false; this.openDoor(g.d, 1.2, p); this.emit('unlock', { d: g.d, how: g.kind }); }
      else if (g.k) { g.k.seen = true; if (g.k.has) { this.key = true; this.emit('key'); } else this.emit('nokey'); }
      else if (g.kind === 'wire') { this.wire = false; this.emit('wire'); }
      else if (g.kind === 'power') { this.power = false; for (const l of this.light.lamps) if (!l.city && !l.fire) this.light.set(l.id, false); this.emit('power', { on: false }); const up = this.folk.filter(f => ['sofa', 'walk', 'idle', 'home', 'look', 'check', 'shut'].includes(f.state)).sort((a, c) => this.gap(a, p) - this.gap(c, p))[0]; if (up) up.dark = 1.2; } // чинить идёт ближайший, кто не спит
      else if (g.kind === 'hide') { p.hidden = g.t; p.x = g.t.hide.x; p.z = g.t.hide.z; p.vx = p.vz = 0; p.act = null; this.emit('hide', { on: true }); }
      else if (g.kind === 'leave') { this.phase = 'gone'; this.emit('leave'); }
    }
    // Подбор кода: пока держишь кнопку, ручка крутится. На нужной цифре щелчок, после него надо отпустить. Угаданные цифры остаются.
    dial(dt) {
      const V = this.vault, S = RULES.safe, was = V.pos, need = V.need[V.at]; V.pos = was + S.turn * dt; V.hot = Math.max(0, V.hot - dt); const a = Math.floor(was), b = Math.floor(V.pos);
      if (a !== b) { const hit = b % 10 === need; if (hit) { V.hot = S.hot * this.k.ear; V.seen = true; } this.emit('dialtick', { hit, n: b % 10 }); }
    }
    dialStop(a) {
      const V = this.vault, S = RULES.safe; if (a.t < 0.2) return; if (V.hot > 0) { V.pos = V.need[V.at]; V.at++; V.hot = 0; if (V.at >= V.need.length) { this.stat.ear = 1; this.unseal(); return; } this.emit('dialset', { at: V.at }); return; }
      V.tries++; this.noise(this.p.x, this.p.z, S.miss * this.k.hush); this.loud(S.miss * this.k.hush); this.emit('dialmiss');
    }
    unseal() { const V = this.vault; V.open = true; V.at = V.need.length; for (const l of this.loot) if (l.safe && !l.crate) { l.safe = false; l.spot = !V.big; } if (V.big) Vault.open(this); else this.emit('safeopen', { x: V.x, z: V.z }); }
    unhide() { const p = this.p; if (!p.hidden) return; p.hidden = null; this.emit('hide', { on: false }); }
    climb(dt) {
      const p = this.p, c = p.climb; c.t += dt / c.len; const k = clamp(c.t, 0, 1), e = k * k * (3 - 2 * k);
      p.x = c.A.x + (c.B.x - c.A.x) * e; p.z = c.A.z + (c.B.z - c.A.z) * e; p.moving = false;
      if (c.t >= 1) { p.climb = null; p.vx = p.vz = 0; p.room = this.plan.roomAt(p.x, p.z); this.noise(p.x, p.z, 1.6 + this.load); this.loud(1.6 + this.load); this.emit('land', { inside: this.plan.inside(p.x, p.z) }); if (p.room) this.emit('enter'); }
    }

    dash(inp, mag) {
      const p = this.p, foe = this.folk.filter(f => f.state === 'chase').sort((a, b) => this.gap(a, p) - this.gap(b, p))[0]; if (!foe) return;
      const q = this.pair(foe, p) || [p.x, p.z + 9, p.x, p.z], d = hyp(q[2] - q[0], q[3] - q[1]) || 1; let x = (q[2] - q[0]) / d, z = (q[3] - q[1]) / d; if (mag > 0.2) { x = inp.x / mag; z = inp.z / mag; }
      p.dash = { t: RULES.dash.len, x, z }; p.stun = 0; p.swing = 0; this.emit('dash', { x: p.x, z: p.z });
      const a = foe.atk; if (a && a.k === 'wind' && a.t <= RULES.dash.perfect && d < a.hit.reach + 0.4) { p.power = 2.2; a.dodged = true; this.emit('perfect', { f: foe }); }
    }
    // Витрина, до которой достаёт кулак: ближняя из тех, что перед вором.
    pane(a) { const p = this.p; let best = null, bd = RULES.glass.reach; if (!this.plan.inside(p.x, p.z)) return null; for (const c of this.cases) { if (c.open) continue; const cx = clamp(p.x, c.t.r[0] + 0.1, c.t.r[2] - 0.1), cz = clamp(p.z, c.t.r[1] + 0.1, c.t.r[3] - 0.1), d = hyp(cx - p.x, cz - p.z); if (d < bd && Math.abs(turn(Math.atan2(cx - p.x, cz - p.z), a)) < 1.1 && this.plan.clear(p.x, p.z, cx, cz, 2, 2)) { bd = d; best = { c, cx, cz }; } } return best; }
    punch(inp) {
      const p = this.p; let who = null, bd = p.power > 0 ? 3.4 : 1.55, wx = 0, wz = 0; // ответный удар достаёт издалека
      for (const f of this.folk) { if (f.state === 'ko' || f.state === 'sleep') continue; const q = this.pair(p, f); if (!q) continue; const d = hyp(q[2] - q[0], q[3] - q[1]); if (d < bd && this.plan.clear(q[0], q[1], q[2], q[3], 1.2, 1.2)) { bd = d; who = f; wx = q[2] - q[0]; wz = q[3] - q[1]; } }
      if (who && p.power > 0 && bd > 1.05) { const k = (bd - 0.95) / bd; this.plan.shove(p, wx * k, wz * k, 0.26, true); }
      p.cd = RULES.punch; p.swing = 1; p.side = -p.side; p.act = null;
      if (who) p.a = Math.atan2(wx, wz); else if (inp.aim !== undefined && inp.aim !== null) p.a = inp.aim;
      if (!who) { const c = this.pane(p.a); if (c) { p.a = Math.atan2(c.cx - p.x, c.cz - p.z); this.crackCase(c.c, 'smash'); } else if (!Patrol.clang(this)) this.emit('swish'); return; }
      const f = who, big = p.power > 0, open = f.open > 0 || big;
      f.hp -= big ? RULES.dash.counter : open ? 2 : 1; p.power = 0; this.street(RULES.near.hit); f.hit = 0.16; f.calm = 0; f.combo++;
      const dx = Math.sin(p.a), dz = Math.cos(p.a); f.x += dx * 0.07; f.z += dz * 0.07; this.plan.push(f, 0.26, true);
      this.noise(f.x, f.z, 5, 1, f); this.loud(5); this.emit('hit', { f, open, big, x: f.x, z: f.z });
      if (f.state !== 'chase') { this.notice(f, true); f.state = 'chase'; f.cool = 0.5; f.path = null; }
      f.last = { x: p.x, z: p.z }; f.lost = 0;
      if (big) { this.plan.shove(f, dx * 0.45, dz * 0.45, 0.26, true); } if (f.combo >= 6 || big) { f.combo = 0; f.stagger = big ? 0.9 : 0.55; f.atk = null; this.emit('stagger', { f }); }
      if (f.hp <= 0) {
        f.state = 'ko'; f.outs = (f.outs || 0) + 1; f.ko = f.koMax = this.nap(f, f.outs) * this.k.ko; f.atk = null; f.path = null; f.moving = false; f.sus = f.hear = 0; this.stat.ko++; this.street(RULES.near.ko);
        this.emit('ko', { f });
      }
    }

    // ---------- жильцы ----------
    go(f, x, z, speed) { f.path = this.plan.path(f.x, f.z, x, z); f.goal = { x, z }; f.speed = speed; f.stuck = 0; return !!f.path; }
    follow(f, dt) { // true, когда дошёл
      if (!f.path || !f.path.length) { f.moving = false; return true; }
      const q = f.path[0]; if (this.plan.link) { const P = this.plan, a = P.regOf(f.x), b = P.regOf(q.x); if (a !== b) { const s = P.onStairs(f.x, f.z); if (s && Math.abs(f.z - s.mid) < 0.6) f.x += P.regs[b].dx - P.regs[a].dx; else { if (!dt || !f.goal) return false; f.path = P.path(f.x, f.z, f.goal.x, f.goal.z); if (!f.path || P.regOf(f.path[0].x) !== a) { f.path = null; return false; } return this.follow(f, dt); } } } // середина лестницы: дальше путь идёт по другому этажу
      const dx = q.x - f.x, dz = q.z - f.z, d = hyp(dx, dz);
      if (d < 0.14) { f.path.shift(); return this.follow(f, 0); }
      if (!dt) return false;
      for (const w of this.plan.doors) if (w.open < 0.6 && hyp(w.x - f.x, w.z - f.z) < 1.0) {
        const ahead = (w.x - f.x) * dx + (w.z - f.z) * dz > 0, on = this.through(f, w);
        if (ahead && on) { if (w.bar) w.sh.help = 0.2; else if (!w.want) { if (w.lock) { w.lock = false; w.keep = !!(f.f.locks || f.f.pass); this.emit('unlock', { d: w, f, x: w.x, z: w.z }); } this.openDoor(w, f.speed > 3 ? 5 : 2.2, f); } f.moving = false; f.a += turn(Math.atan2(dx, dz), f.a) * Math.min(1, dt * 8); return false; }
      }
      const s = Math.min(d, f.speed * dt), a = Math.atan2(dx, dz), off = Math.abs(turn(a, f.a)), k = off > 1.2 ? 0.25 : 1, ox = f.x, oz = f.z;
      f.a += turn(a, f.a) * Math.min(1, dt * 9); f.x += dx / d * s * k; f.z += dz / d * s * k; this.plan.push(f, 0.22, false); f.moving = true;
      f.walked += hyp(f.x - ox, f.z - oz); if (f.walked > (f.speed > 3 ? 1 : 0.75)) { f.walked = 0; if (!f.f.soft || f.speed > 3) this.emit('step', { f, x: f.x, z: f.z, r: f.speed > 3 ? 2.6 : 1.7, floor: this.floor(f.x, f.z), pace: f.speed > 3 ? 2 : 1 }); }
      if (hyp(f.x - ox, f.z - oz) < s * 0.15) { f.stuck = (f.stuck || 0) + dt; if (f.stuck > 0.7 && f.goal) { f.stuck = 0; f.path = this.plan.path(f.x, f.z, f.goal.x, f.goal.z); } } else f.stuck = 0;
      const room = this.plan.roomAt(f.x, f.z); if (room && room !== f.room) { const was = f.room; f.room = room; this.lamp(f, room, true); if (was && ['walk', 'home'].includes(f.state)) this.lamp(f, was, false); }
      return false;
    }
    // Ведёт ли путь жильца сквозь этот проём. Дверь, мимо которой он просто идёт, трогать нельзя.
    through(f, w) {
      const v = w.dir === 'v', c = v ? w.x : w.z, lo = w.from - 0.1, hi = w.to + 0.1; let a = f;
      for (const q of f.path) { if (Math.abs(q.x - a.x) > 20 && this.plan.regOf(q.x) !== this.plan.regOf(a.x)) { a = q; continue; } const a0 = (v ? a.x : a.z) - c, b0 = (v ? q.x : q.z) - c, a1 = v ? a.z : a.x, b1 = v ? q.z : q.x; if (a0 * b0 <= 0 && a0 !== b0) { const y = a1 + (b1 - a1) * a0 / (a0 - b0); if (y > lo && y < hi) return true; } a = q; }
      return Math.abs((v ? a.x : a.z) - c) < 0.35 && (v ? a.z : a.x) > lo && (v ? a.z : a.x) < hi;
    }
    lamp(f, room, on) {
      if (!this.power || !room || f.state === 'dream') return; const id = this.house.rooms[room - 1].id;
      if (!on && this.folk.some(o => o !== f && o.room === room && !['sleep', 'ko', 'dream'].includes(o.state))) return;
      if (on && (f.state === 'sofa' || f.f.dark && ['walk', 'home', 'idle'].includes(f.state))) return;
      if (this.light.set(id, on)) this.emit('switch', { on, x: f.x, z: f.z });
    }

    range() { return 3.4 + 4.4 * clamp(this.light.at(this.p.x, this.p.z) * 1.25, 0, 1); } // насколько далеко сейчас видно вора
    eyeline(f) { return f.state === 'sofa' && !f.bed.stand ? 1.25 : 1.6; } // сидя видно ниже, повар у плиты стоит
    awake(f) { return !['sleep', 'ko', 'wake', 'rise'].includes(f.state); }
    see(f, dt) { if (f.state === 'sofa' && f.bed.doze) { f.eye = false; f.sus = Math.max(0, f.sus - dt * 0.4); return false; }
      const p = this.p, torch = f.f.torch && f.state !== 'sofa'; f.view = torch ? Math.max(f.f.torch, this.range()) : this.range(); f.half = torch ? f.f.half : 0.68;
      const q = this.pair(f, p), dx = q ? q[2] - q[0] : 99, dz = q ? q[3] - q[1] : 0, d = hyp(dx, dz); let k = 0;
      if (!p.hidden && p.down <= 0 && d < f.view && this.plan.level(p, f)) {
        const off = Math.abs(turn(Math.atan2(dx, dz), f.a)), low = p.crouch && !p.climb ? 0.75 : 1.5;
        if ((off < f.half || (d < RULES.touch && off < 1.9)) && this.plan.clear(q[0], q[1], q[2], q[3], this.eyeline(f), low)) k = d < 1.3 ? 4 : (2.1 * (1 - 0.72 * d / f.view)) * (p.crouch ? 0.65 : 1) * (p.pace === 2 && p.moving ? 1.35 : 1);
      }
      f.eye = k > 0; if (k) { f.sus += k * dt; f.last = { x: p.x, z: p.z }; } else f.sus = Math.max(0, f.sus - dt * 0.4);
      return k > 0;
    }
    notice(f, hit) {
      const first = f.state !== 'chase'; f.sus = 0; f.hear = 0; f.wary = Math.min(2, f.wary + 1); f.path = null; f.last = { x: this.p.x, z: this.p.z }; f.lost = 0; f.atk = null; f.fixit = null;
      if (!first) return; this.stat.noticed++; if (this.police && !f.f.brave) f.mute = 7;
      if (f.f.brave || hit) { f.state = 'chase'; f.cool = 0.35; } else this.toPhone(f);
      this.noise(f.x, f.z, 7, 2.2, f); this.street(RULES.near.shout); this.emit('notice', { f, x: f.x, z: f.z, brave: f.f.brave });
      if (f.room) this.lamp(f, f.room, true);
    }
    // Полиция уже едет: трусливый держится поодаль, зажигает свет и изредка зовёт на помощь.
    trail(f, dt) {
      const p = this.p, q = this.pair(f, p), d = q ? hyp(q[2] - q[0], q[3] - q[1]) : 99; f.state = 'check'; f.heard = f.last; f.repath -= dt;
      if (d < 2.4) { f.path = null; f.moving = false; f.a += turn(Math.atan2(q[2] - q[0], q[3] - q[1]), f.a) * Math.min(1, dt * 8); return; }
      if (f.repath <= 0 || !f.path) { f.repath = 0.5; this.go(f, p.x, p.z, f.f.walk * 1.3); } this.follow(f, dt);
    }
    toPhone(f) {
      if (this.police) { if (!this.secure(f)) this.sweep(f); return; }
      if (f.f.radio) { f.state = 'radio'; f.t = 0; f.atk = null; f.path = null; this.emit('radio', { f }); return; }
      f.state = 'call'; const s = this.house.phone.stand; f.atk = null; this.go(f, s.x, s.z, f.f.speed * 0.92); this.emit('tophone', { f });
    }
    // Обычный шаг с поправкой k. Пока обворованный ищет вора, он идёт заметно быстрее.
    gait(f, k = 1) { return f.rush > 0 ? Math.min(RULES.rush.max, f.f.walk * RULES.rush.pace) : f.f.walk * k; }
    investigate(f, at) { f.fixit = null; f.state = 'check'; f.hear = 0; f.t = 0; f.wary = Math.min(2, f.wary + 0.5); this.go(f, at.x, at.z, this.gait(f, 1.15)); this.emit('huh', { f, yard: at.yard }); }
    // Следы вора: распахнутая им дверь, открытое им окно, пропавшая крупная вещь.
    clue(f) {
      const sees = (x, z, y) => hyp(x - f.x, z - f.z) < 4.6 && Math.abs(turn(Math.atan2(x - f.x, z - f.z), f.a)) < 0.95 && this.plan.clear(f.x, f.z, x, z, 1.6, y);
      if (f.f.locks) for (const d of this.plan.doors) if (d.mine && !d.lock && d.open > 0.6 && sees(d.x, d.z, 2.2)) return { kind: 'lock', d, x: d.x, z: d.z };
      for (const d of this.plan.doors) if (d.trace && d.open === 1 && sees(d.x, d.z, 2.2)) return { kind: 'door', d, x: d.x, z: d.z };
      for (const w of this.plan.windows) if (w.open && !w.own && !w.small && sees(w.x, w.z, 2.2)) return { kind: 'window', w, x: w.x, z: w.z };
      for (const q of this.loot) if (q.big && q.taken && q.size > 1 && !q.missed && !(f.f.own && !(f.bed.use || []).includes(q.k)) && sees(q.hx, q.hz, 2)) return { kind: 'gone', l: q, x: q.hx, z: q.hz };
      for (const c of this.cases) if (c.open === 'smash' && !c.missed && sees(c.x, c.z, 1.6)) return { kind: 'glass', c, x: c.x, z: c.z };
      const cr = Crates.clue(this, sees); if (cr) return cr;
      const V = this.vault; if (V && V.open && !V.missed && sees(V.x, V.z, 1)) return { kind: 'safe', x: V.x, z: V.z };
      return null;
    }
    onClue(f, c) {
      f.clues++; f.wary = Math.min(2, f.wary + 0.5); f.hear = 0;
      const mine = !!c.l && c.l === this.lost(f), cop = c.kind === 'safe' || c.kind === 'glass' || mine && !!c.l.dear; if (c.c) for (const q of this.cases) if (q.open) q.missed = true; if (c.cr) Crates.miss(this, c.cr); if (mine) { f.robbed = true; f.rush = RULES.rush.time; c.kind = 'mine'; } if (c.kind === 'safe') this.vault.missed = true; // за вскрытый сейф и за самую дорогую вещь сразу звонят в полицию
      if (c.l) for (const q of this.loot) if (q.taken && q.room === c.l.room) q.missed = true;
      this.emit('clue', { f, kind: c.kind, l: c.l, cop: cop && !this.police, last: f.clues >= 3, warn: f.clues === 2 && !cop && !this.police });
      if ((f.clues >= 3 || cop) && !this.police) { f.last = { x: c.x, z: c.z }; this.toPhone(f); return; }
      const dx = f.x - c.x, dz = f.z - c.z, d = hyp(dx, dz) || 1; f.fixit = c; f.state = 'check'; f.t = 0; f.heard = null; f.jobs = mine ? this.round(f) : this.some(2); f.search = true;
      this.go(f, c.x + dx / d * 0.8, c.z + dz / d * 0.8, this.gait(f, 1.25));
    }
    // Завхоз подошёл к запертой комнате и дёргает ручку. Замок открыл не он — значит, в доме чужой.
    tryLock(f, d) { if (d.lock) this.emit('rattle', { f, x: d.x, z: d.z }); else if (d.mine) this.onClue(f, { kind: 'lock', d, x: d.x, z: d.z }); else this.relock(d); }
    // Пропало то, чем жилец был занят на своём месте (beds.use в house.js): к занятию он не вернётся, а будет обходить дом до конца ночи.
    lost(f) { const k = f.bed.use; return (k && this.loot.find(o => (Array.isArray(k) ? k.includes(o.k) : o.k === k) && (o.taken || o.floor))) || null; }
    // Кто хватится этой вещи, если взять её сейчас. Тот, кто лежит без сознания или уже обворован, не в счёт.
    claim(l) { return this.folk.find(f => !f.robbed && f.state !== 'ko' && f.bed.use && [].concat(f.bed.use).includes(l.k)) || null; }
    // Обход всего дома, начиная с ближних комнат: вор ещё где-то рядом.
    round(f) { const S = this.house.spots, left = Object.keys(S).filter(k => k !== f.spot || f.state !== 'idle'), out = []; let at = f; while (left.length) { let b = 0; left.forEach((k, i) => { if (this.gap(at, S[k]) < this.gap(at, S[left[b]])) b = i; }); at = S[left[b]]; out.push(left.splice(b, 1)[0]); } return out; }
    robbed(f) { const l = this.lost(f); this.onClue(f, { kind: 'mine', l, x: l.hx, z: l.hz }); }
    goHome(f) {
      if (f.shuts && this.nextShut(f)) return; // отвлёкся на шум, но выходы ещё не закрыты
      if (this.police) { this.hunt(f); return; } // полиция едет: спать никто не ложится
      if (f.robbed) { f.search = false; if (f.rush > 0) { f.jobs = this.round(f); this.nextJob(f); return; } f.jobs = Object.keys(this.house.spots).map(k => [k === f.spot ? 2 : this.rnd(), k]).sort((a, b) => a[0] - b[0]).map(o => o[1]); this.nextJob(f); return; }
      f.state = 'home'; f.jobs = []; this.go(f, f.bed.out.x, f.bed.out.z, f.f.walk);
    }

    ai(f, dt) {
      const p = this.p; f.hit = Math.max(0, f.hit - dt); f.open = Math.max(0, f.open - dt); f.calm = (f.calm || 0) + dt;
      f.hear = Math.max(0, f.hear - dt * (f.state === 'sleep' ? 0.07 : 0.13)); f.stir = Math.max(0, (f.stir || 0) - dt);
      if (f.state !== 'ko' && f.calm > 14 && f.hp < f.f.hp) f.hp = Math.min(f.f.hp, f.hp + dt * 2);
      if (f.stagger > 0) { f.stagger -= dt; f.moving = false; return; }
      const watch = ['sofa', 'walk', 'idle', 'home', 'check', 'look', 'fix', 'shut'].includes(f.state);
      if (watch) {
        f.rush = Math.max(0, f.rush - dt); this.see(f, dt); f.mute = Math.max(0, (f.mute || 0) - dt);
        if (f.sus >= 1) { if (!f.mute) { this.notice(f); return; } f.sus = 1; if (f.eye) { this.trail(f, dt); return; } }
        if (!f.fixit && !['sofa', 'fix', 'shut'].includes(f.state) && (f.peek = (f.peek || 0) - dt) <= 0) { f.peek = 0.2; const c = this.clue(f); if (c) { this.onClue(f, c); return; } }
        const mate = this.folk.find(o => o !== f && o.state === 'ko' && !o.found && hyp(o.x - f.x, o.z - f.z) < 5 && Math.abs(turn(Math.atan2(o.x - f.x, o.z - f.z), f.a)) < 0.8 && this.plan.clear(f.x, f.z, o.x, o.z, 1.6, 0.6));
        if (mate) { mate.found = true; f.wary = 2; this.emit('mate', { f }); this.trip(); this.toPhone(f); return; }
        if (f.dark !== undefined && f.dark !== null) { f.dark -= dt; if (f.dark <= 0) { f.dark = null; if (!this.power) { f.state = 'fix'; const s = this.house.boxes.power.stand; this.go(f, s.x, s.z, f.f.walk * 1.1); this.emit('dark', { f }); return; } } }
      } else f.eye = false;

      switch (f.state) {
        case 'sleep':
          f.snore -= dt; if (f.snore <= 0) { f.snore = 2.7; this.emit('snore', { f, x: f.x, z: f.z }); }
          f.nap -= dt;
          if (f.hear >= 1 - f.wary * 0.12) { f.state = 'wake'; f.t = 1.5; f.why = f.heard; this.stat.woke++; this.emit('wake', { f }); }
          else if (f.nap <= 0) { f.state = 'wake'; f.t = 2.2; f.why = null; const y = f.bed.yawn || ['kitchen', 'bath']; f.jobs = this.rnd() < 0.5 ? y.slice() : y.slice().reverse(); this.emit('yawn', { f }); }
          break;
        case 'sofa':
          f.a += turn(f.bed.a * Math.PI / 2, f.a) * Math.min(1, dt * 5); f.nap -= dt; if (f.bed.doze) { f.snore -= dt; if (f.snore <= 0) { f.snore = 3; this.emit('snore', { f, x: f.x, z: f.z }); } }
          if (f.hear >= 0.85) { f.state = 'wake'; f.t = 0.6; f.why = f.heard; this.emit('huh', { f }); }
          else if (this.power && this.lost(f)) { f.state = 'wake'; f.t = 0.6; f.why = null; }
          else if (f.nap <= 0) { f.state = 'wake'; f.t = 0.6; f.why = null; f.walks = (f.walks || 0) + 1; f.jobs = f.bed.stroll ? [f.last1 = this.pick(f.bed.stroll.filter(k => k !== f.last1 && !(k === f.bed.late && f.walks < 3)))] : f.bed.trip ? f.bed.trip.slice() : this.some(2); }
          break;
        case 'dream': { // лунатик: глаза закрыты, просыпается от громкого шума или если на него наткнуться
          f.snore -= dt; if (f.snore <= 0) { f.snore = 3.4; this.emit('snore', { f, x: f.x, z: f.z, soft: true }); } const near = !p.hidden && !p.climb && p.down <= 0 && hyp(p.x - f.x, p.z - f.z) < 0.74;
          if (near || f.hear >= 1 - f.wary * 0.12) { f.state = 'wake'; f.t = near ? 0.7 : 1.3; f.moving = false; f.why = near ? { x: p.x, z: p.z } : f.heard; this.stat.woke++; this.emit(near ? 'bump' : 'wake', { f }); break; }
          if (f.t > 0) { f.t -= dt; f.moving = false; break; }
          if (!f.path) { const R = this.house.route; f.leg = ((f.leg === undefined ? Math.floor(this.rnd() * R.length) : f.leg) + 1) % R.length; const s = R[f.leg]; if (!this.go(f, s[0], s[1], 0.95)) f.t = 1; }
          else if (this.follow(f, dt)) { f.path = null; f.t = 1.2 + this.rnd() * 1.8; }
          break;
        }
        case 'wake':
          f.t -= dt;
          if (f.t <= 0) {
            if (!f.bed.walk) { f.x = f.bed.out.x; f.z = f.bed.out.z; } f.room = this.plan.roomAt(f.x, f.z) || f.room; f.nap = f.naps[0] + this.rnd() * (f.naps[1] - f.naps[0]); f.state = 'walk'; f.path = null; this.lamp(f, f.room, true);
            if (f.why) this.investigate(f, f.why); else if (!f.robbed && this.lost(f)) this.robbed(f); else this.nextJob(f);
          }
          break;
        case 'walk': case 'idle': case 'home':
          if (f.hear >= 0.55) { this.investigate(f, f.heard); break; }
          if (f.state === 'idle') { f.t -= dt; if (f.face !== undefined) f.a += turn(f.face, f.a) * Math.min(1, dt * 6); if (f.t <= 0) this.nextJob(f); break; }
          if (this.follow(f, dt)) {
            if (f.state === 'home' && this.lost(f)) this.robbed(f);
            else if (f.state === 'home' && f.bed.walk) { f.state = 'dream'; f.path = null; f.t = 1; f.hear = f.sus = 0; if (f.room) this.lamp({ state: '' }, f.room, false); this.emit('bed', { f }); }
            else if (f.state === 'home') { f.x = f.bed.x; f.z = f.bed.z; f.a = f.bed.a * Math.PI / 2; f.state = f.bed.lie ? 'sleep' : 'sofa'; f.hear = 0; f.moving = false; if (f.bed.lie || this.light.lit(f.bed.glow)) this.lamp({ state: '' }, f.room, false); f.snore = 3; if (f.bed.lie) this.emit('bed', { f }); }
            else { f.state = 'idle'; const s = this.house.spots[f.spot]; f.t = f.rush > 0 ? 1 + this.rnd() * 0.8 : s && s.long ? 8 + this.rnd() * 4 : f.bed.brisk ? 1 + this.rnd() * 0.8 : 2.6 + this.rnd() * 2; if (this.police) { f.state = 'look'; f.t = f.gaze = 2.4; f.base = f.face; } if (s && s.lock && f.f.locks) this.tryLock(f, this.door(s.lock)); }
          }
          break;
        case 'check':
          if (f.hear >= 0.4 && f.heard && f.goal && hyp(f.heard.x - f.goal.x, f.heard.z - f.goal.z) > 1.2) { f.hear = 0; this.go(f, f.heard.x, f.heard.z, f.f.walk * 1.2); }
          if (!f.path && f.heard && !f.t) this.go(f, f.heard.x, f.heard.z, f.f.walk * 1.2);
          if (this.follow(f, dt)) {
            const c = f.fixit; f.fixit = null; if (c && c.d && [this.p, ...this.folk].every(o => hyp(o.x - c.d.x, o.z - c.d.z) > 0.6)) { if (c.kind === 'lock') this.relock(c.d); else if (c.d.want) this.closeDoor(c.d, 2.4); } if (c && c.w && c.w.open) { c.w.open = false; this.emit('window', { w: c.w, f }); }
            f.state = 'look'; f.t = f.gaze = f.rush > 0 ? RULES.rush.look : 4.2; f.base = f.a;
          }
          break;
        case 'look':
          f.t -= dt; f.moving = false; f.a = f.base + Math.sin((f.gaze - f.t) * (f.rush > 0 ? 3.6 : 1.7)) * 1.35;
          if (f.hear >= 0.45) this.investigate(f, f.heard); else if (f.t <= 0) { if (f.search && f.jobs.length) { if (f.rush > 0 && !f.hunted) { f.hunted = true; this.emit('hunt', { f }); } this.nextJob(f); } else { f.search = false; if (!f.robbed && !this.police) this.emit('calm', { f }); this.goHome(f); } }
          break;
        case 'fix':
          if (f.hear >= 0.7 && this.plan.inside(f.x, f.z)) { this.investigate(f, f.heard); f.dark = 6; break; }
          if (this.follow(f, dt)) { f.t += dt; f.a += turn(this.house.boxes.power.stand.a, f.a) * Math.min(1, dt * 6); if (f.t > 1.8) { f.t = 0; this.power = true; this.emit('power', { on: true }); this.light.set('porch', true); for (const o of this.folk) if (o.bed.glow && !this.lost(o)) this.light.set(o.bed.glow, true); this.glow(); this.goHome(f); } } else f.t = 0;
          break;
        case 'chase': this.chase(f, dt); break;
        case 'call':
          if (this.follow(f, dt)) {
            const s = this.house.phone.stand; f.a += turn(s.a * Math.PI / 2, f.a) * Math.min(1, dt * 8);
            f.t = 0; f.state = 'dial'; this.emit('dial', { f });
          }
          break;
        case 'dial':
          f.t += dt; f.moving = false;
          if (this.police) { this.toPhone(f); break; }
          if (!this.wire && f.t > 1.1) { f.state = 'neighbor'; f.t = 0; const e = this.house.exit; this.go(f, e.x, e.z, f.f.speed * 0.9); this.emit('nowire', { f }); }
          else if (f.t > 3.6) { this.call(f); }
          break;
        case 'radio': f.t += dt; f.moving = false; if (this.police) this.toPhone(f); else if (f.t > RULES.radio) this.call(f); break;
        case 'neighbor':
          if (this.follow(f, dt)) { f.t += dt; if (f.t > 2.5) { if (!this.police) this.call(f); else this.toPhone(f); } } else f.t = 0;
          break;
        case 'shut': { // запирает выходы один за другим
          if (f.hear >= 0.55) { this.investigate(f, f.heard); break; } const o = f.shuts[0]; if (!o || !this.loose(o)) { if (!this.nextShut(f)) this.sweep(f); break; }
          if (this.follow(f, dt)) { const s = this.plan.out(o); f.a += turn(o.dir === 'h' ? (s > 0 ? 0 : Math.PI) : s * Math.PI / 2, f.a) * Math.min(1, dt * 8); if ((f.t += dt) > RULES.hand.work && this.at(p, o) > 0.5) { f.shuts.shift(); this.lockExit(o, f); if (!this.nextShut(f)) this.sweep(f); } }
          break;
        }
        case 'ko':
          f.ko -= dt; f.moving = false;
          if (f.ko <= 0) { f.state = 'rise'; f.t = 1.1; f.found = false; f.hp = Math.round(f.f.hp * 0.75); this.emit('rise', { f }); this.trip(); }
          break;
        case 'rise': f.t -= dt; if (f.t <= 0) { f.wary = 2; f.last = null; this.toPhone(f); } break;
      }
    }
    nextJob(f) {
      const j = f.jobs.shift(); if (!j) { this.goHome(f); return; }
      const s = this.house.spots[j]; f.spot = j; f.state = 'walk'; f.face = s.a * Math.PI / 2; this.go(f, s.x, s.z, f.f.jog && s.yard ? f.f.jog : this.gait(f));
    }
    call(f) { const t = RULES.police + this.k.police; this.police = { t, max: t }; this.emit('police', { f }); this.rouse(f); if (!this.secure(f)) this.sweep(f); }
    // Полиция вызвана: весь дом на ногах до конца ночи. Спящие, сидящие и лунатики встают один за другим, гуляющие сразу начинают обход.
    rouse(by) {
      let n = 0; for (const f of this.folk) {
        if (f === by) continue;
        if (['sleep', 'sofa', 'dream'].includes(f.state)) { f.t = (f.state === 'sofa' ? 0.6 : 1.4) + 0.5 * n++; f.state = 'wake'; f.why = null; f.jobs = []; f.path = null; f.moving = false; this.emit('up', { f }); }
        else if (['walk', 'idle', 'home'].includes(f.state)) this.hunt(f);
      }
    }
    // Следующая комната обхода: поближе, давно не осмотренная и не та, куда уже идёт другой.
    hunt(f) {
      const S = this.house.spots, seen = this.swept || (this.swept = {}), far = k => this.gap(f, S[k]) + (seen[k] === undefined ? 0 : Math.max(0, 40 - (this.t - seen[k]))) + (k === f.spot ? 60 : 0) + (S[k].yard ? 8 : 0) + (this.folk.some(o => o !== f && o.state === 'walk' && o.spot === k) ? 30 : 0);
      let best = null, d = Infinity; for (const k in S) { const q = far(k); if (q < d) { d = q; best = k; } } if (!best) return; seen[best] = this.t; const s = S[best]; f.spot = best; f.jobs = []; f.search = false; f.state = 'walk'; f.face = s.a * Math.PI / 2; this.go(f, s.x, s.z, this.gait(f, 1.25));
    }
    sweep(f) { f.state = 'check'; f.heard = f.last || this.house.mid; f.path = null; f.t = 0; } // искать вора там, где его видели

    chase(f, dt) {
      const p = this.p, q = this.pair(f, p), dx = q ? q[2] - q[0] : 0, dz = q ? q[3] - q[1] : 99, d = hyp(dx, dz), los = !!q && !p.hidden && this.plan.clear(q[0], q[1], q[2], q[3], 1.6, 0.9);
      if (p.down > 0) { this.toPhone(f); return; }
      if (los && d < 11) { f.lost = 0; f.last = { x: p.x, z: p.z }; } else f.lost += dt;
      const face = () => { f.a += turn(Math.atan2(dx, dz), f.a) * Math.min(1, dt * 10); };
      if (f.atk) {
        const a = f.atk; a.t -= dt; f.moving = false;
        if (a.k === 'wind') { if (a.t > 0.2) face(); a.a = f.a; if (a.t <= 0) { // удар
          const H = a.hit, sx = Math.sin(f.a), sz = Math.cos(f.a); this.plan.shove(f, sx * H.lunge, sz * H.lunge, 0.26, true);
          const off = Math.abs(turn(Math.atan2(dx, dz), f.a)); f.atk = H.again && !a.two ? { k: 'wind', t: H.again, max: H.again, hit: H, kind: a.kind, two: true } : { k: 'rest', t: H.rest, hit: H, kind: a.kind }; this.emit('swing', { f, kind: a.kind });
          const free = p.dash || a.dodged || p.hidden || p.climb;
          if (!free && d < H.reach && off < H.arc && this.plan.clear(q[0], q[1], q[2], q[3], 1.2, 1.2)) this.hurt(f, dx / (d || 1), dz / (d || 1)); else { const wide = a.dodged ? 1.5 : 0.95; f.open = wide; f.atk = { k: 'rest', t: wide, hit: H, kind: a.kind }; this.emit('miss', { f }); }
        } } else if (a.t <= 0) { f.atk = null; f.cool = 0.25 + this.rnd() * 0.4; }
        return;
      }
      f.near = los && d < (f.near ? 2.9 : 2.3); if (los && d < 1.25) { f.moving = false; f.path = null; face(); f.cool -= dt; if (f.cool <= 0) { const kind = this.pick(f.f.hits), H = HITS[kind]; f.atk = { k: 'wind', kind, hit: H, t: H.wind, max: H.wind }; this.emit('wind', { f, kind }); } return; }
      f.repath -= dt;
      if (los && d < 3 && this.plan.straight(f, p)) { f.path = [{ x: p.x, z: p.z }]; f.goal = null; } else if (f.repath <= 0 && f.last) { f.repath = 0.35; this.go(f, f.last.x, f.last.z, f.f.speed); }
      f.speed = f.f.speed * (f.hit > 0 ? 0.4 : 1);
      const there = this.follow(f, dt);
      if (f.lost > 3.4 || (there && f.lost > 1.4)) { this.emit('lostyou', { f }); this.toPhone(f); }
    }
    hurt(f, dx, dz) {
      const p = this.p; p.hp--; p.heal = 0; p.stun = 0.32; p.act = null; this.plan.shove(p, dx * 0.45, dz * 0.45, 0.26, true); this.emit('ouch', { f });
      if (p.hp > 0) return;
      p.down = 3.6; p.vx = p.vz = 0; const n = p.bag.length;
      p.bag.forEach((l, i) => { const a = i / n * TAU + 0.4, o = { x: p.x, z: p.z }, was = this.plan.inside(p.x, p.z); for (const r of [0.65, 0.45, 0.25]) { const q = { x: p.x + Math.sin(a) * r, z: p.z + Math.cos(a) * r }; this.plan.push(q, 0.15, true); if (this.plan.inside(q.x, q.z) === was && this.plan.clear(p.x, p.z, q.x, q.z, 0.5, 0.3)) { o.x = q.x; o.z = q.z; break; } } l.taken = false; l.safe = false; l.t = 0.3; l.floor = true; l.x = o.x; l.z = o.z; l.y = 0.02 + this.plan.lift(o.x, o.z); l.a = a; });
      p.bag = []; this.emit('down', { n });
    }
    crowd(dt) { // не проходить сквозь друг друга. Встретились на лестнице или в дверях и упёрлись — через полсекунды протискиваются
      const p = this.p;
      for (const f of this.folk) {
        if (['sleep', 'sofa', 'ko', 'wake'].includes(f.state)) continue;
        const dx = p.x - f.x, dz = p.z - f.z, d = hyp(dx, dz); if (!p.hidden && !p.climb && d < 0.62 && d > 1e-3) { const k = (0.62 - d) / d; p.x += dx * k * 0.5; p.z += dz * k * 0.5; f.x -= dx * k * 0.5; f.z -= dz * k * 0.5; this.plan.push(p, 0.26, true); this.plan.push(f, 0.22, true); }
        f.rub = this.folk.some(o => o !== f && hyp(o.x - f.x, o.z - f.z) < 0.6) ? (f.rub || 0) + dt : 0;
        for (const o of this.folk) if (o.id > f.id && !(f.rub > 0.6 && f.state !== 'chase' && o.state !== 'chase' && (f.moving || o.moving)) && !['sleep', 'sofa', 'ko', 'wake'].includes(o.state)) { let ex = o.x - f.x, ez = o.z - f.z, e = hyp(ex, ez); if (e < 0.02) { ex = Math.sin(f.id * 2.1 + 0.7) * 0.02; ez = Math.cos(f.id * 2.1 + 0.7) * 0.02; e = 0.02; } if (e < 0.55) { const k = Math.min((0.55 - e) * 0.5, f.rub > 0.6 ? dt * 0.9 : 1) / e; o.x += ex * k; o.z += ez * k; f.x -= ex * k; f.z -= ez * k; this.plan.push(o, 0.22, true); this.plan.push(f, 0.22, true); } } // разошлись, но не в стену
      }
    }
    // Итог ночи. Поймали — вся добыча ночи пропадает вместе с трофеем, lost: сколько забрала полиция. Накопленные деньги не трогаем.
    result() {
      const away = this.phase === 'gone', win = away && this.money >= this.target, got = this.cargo.includes(this.wish), quiet = win && this.stat.noticed === 0 ? Math.round(this.money * RULES.quiet) : 0, wish = away && got ? (win ? this.wishPay : Math.round(this.wishPay * RULES.half / 10) * 10) : 0, fee = win ? Math.round(this.target * RULES.fee / 10) * 10 : 0, cut = away && !win ? this.money - Math.round(this.money * RULES.half / 10) * 10 : 0;
      return { win, away, money: this.money, quiet, wish, fee, cut, sum: away ? this.money - cut + quiet + wish + fee : 0, lost: away ? 0 : this.money, sold: this.cargo.length, stars: [win, away && got, win && this.stat.noticed === 0 && this.stat.woke === 0], trophy: away && this.cargo.find(l => l.trophy) || null, total: this.total, time: this.t };
    }
  }

  root.Sim = Sim; root.RULES = RULES; root.FOLK = FOLK; root.turnTo = turn;
  if (typeof module !== 'undefined') module.exports = { Sim, RULES, FOLK, turn };
})(typeof window === 'undefined' ? globalThis : window);
