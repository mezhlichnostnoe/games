'use strict';
/* Правила зоопарка без отрисовки. Смена: day → dusk (если в зале есть притворщик) → night → morning.
   Вид монстра — строка: 'volt' или гибрид 'volt.blink' (тело Вольта, лицо Моргуна). Гибрид наследует привычки обоих (tr).
   all — все монстры игрока, monsters — те, кто стоит в зале room, где сейчас игрок. slot = зал * 4 + вольер, −1 — в питомнике.
   Коридор между двумя рядами вольеров: u — место вдоль 0..1, lane — поперёк 0..1. Размеры в точках задаёт size(). */
const Zoo = (() => {
  const KIND = {
    blink: { food: 'fish', pay: 6 },
    volt: { food: 'battery', pay: 7 },
    copy: { food: 'sock', pay: 10, price: 320 },
    sing: { food: 'cake', pay: 14, price: 1100 },
    capy: { food: 'melon', pay: 12, rare: true },
    goose: { food: 'corn', pay: 13, rare: true },
    loaf: { food: 'milk', pay: 5, rare: true }, // гости платят за него втрое
  };
  const BASE = ['blink', 'volt', 'copy', 'sing'], RARE = ['capy', 'goose', 'loaf'], PURE = [...BASE, ...RARE], HOME = { blink: 0, volt: 3, copy: 1, sing: 2 };
  const PAIRS = PURE.flatMap((a, i) => PURE.slice(i + 1).map(b => a + '+' + b));
  const FOODS = ['fish', 'battery', 'sock', 'cake', 'melon', 'corn', 'milk'];
  const MENU = { capy: ['fish', 'melon', 'corn', 'milk'], goose: ['cake', 'sock', 'corn', 'melon'], loaf: ['fish', 'corn', 'battery', 'milk'] };
  const CLUES = { blink: ['food', 'stare', 'light'], volt: ['food', 'light', 'lure'], copy: ['food', 'guest', 'thing'], sing: ['food', 'cry', 'wake'], capy: ['food', 'calm', 'fruit'], goose: ['food', 'steal', 'back'], loaf: ['food', 'triple', 'birds'] };
  const UP = { lamp: { base: 140, k: 2.3, max: 4 }, door: { base: 160, k: 2.3, max: 4 }, ad: { base: 110, k: 2.1, max: 5 } };
  // Одна карточка магазина по очереди открывает залы и улучшает роботов, которые их сторожат.
  const BUILD = [['room', 2400], ['bot', 1800], ['bot', 5000], ['room', 16000], ['bot', 12000], ['bot', 30000]];
  const LEVELS = [0, 8, 28, 70, 140]; // очки дружбы для уровней 1–5
  const LOVE = 3; // с какого уровня дружбы монстра можно скрещивать
  const LUCK = [.35, .7, 1]; // шанс редкого монстра в очередном яйце, если прошлые были пустыми
  const SPOTS = [.24, .5, .77], PROPS = [{ k: 'plant', u: .06 }, { k: 'bin', u: .37 }, { k: 'plant', u: .64 }, { k: 'bin', u: .93 }];
  const num = (v, d, a, b) => Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d, rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  const parents = k => String(k).split('.'), valid = k => { const [a, b, c] = parents(k); return !!KIND[a] && c === undefined && (b === undefined || !!KIND[b] && a !== b); };
  const pair = k => { const p = parents(k); return p.length < 2 ? k : p.sort((a, b) => PURE.indexOf(a) - PURE.indexOf(b)).join('+'); };
  const face = k => parents(k).at(-1), hybrid = k => k.includes('.');

  class Game {
    constructor(s) {
      s = s && typeof s === 'object' ? s : {};
      this.money = num(s.money, 0, 0, 1e12); this.total = num(s.total, 0, 0, 1e12); this.day = Math.floor(num(s.day, 1, 1, 1e5));
      this.up = {}; for (const k in UP) this.up[k] = Math.floor(num(s.up && s.up[k], 0, 0, UP[k].max));
      this.diary = {}; for (const k of PURE) this.diary[k] = CLUES[k].filter(c => s.diary && Array.isArray(s.diary[k]) && s.diary[k].includes(c));
      this.seen = Array.isArray(s.seen) ? s.seen.filter(q => typeof q === 'string') : [];
      this.step = Math.floor(num(s.step, 0, 0, BUILD.length)); this.eggs = Math.floor(num(s.eggs, 0, 0, 1e4)); this.luck = Math.floor(num(s.luck, 0, 0, LUCK.length - 1));
      this.stars = Math.floor(num(s.stars, 0, 0, 1e6)); this.gift = { date: s.gift && typeof s.gift.date === 'string' ? s.gift.date : '', streak: Math.floor(num(s.gift && s.gift.streak, 0, 0, 7)) }; this.seenAt = num(s.at, 0, 0, 1e15);
      // Первая проба хранила список own и постоянные места.
      const old = Array.isArray(s.own) ? s.own.filter(k => BASE.includes(k)).map(k => ({ k, slot: HOME[k] })) : [], list = Array.isArray(s.units) ? s.units : old, used = new Set(), kinds = new Set();
      this.all = []; for (const q of [...list, { k: 'blink', slot: 0 }, { k: 'volt', slot: 3 }]) { if (!q || typeof q.k !== 'string' || !valid(q.k) || kinds.has(pair(q.k))) continue; kinds.add(pair(q.k)); let slot = Math.floor(num(q.slot, -1, -1, this.rooms * 4 - 1)); if (slot >= 0 && used.has(slot)) slot = -1; used.add(slot); this.all.push(this.make(q.k, slot)); }
      if (!this.all.some(m => m.slot >= 0 && m.slot < 4)) this.all[0].slot = 0;
      this.xp = {}; for (const m of this.all) this.xp[m.k] = Math.floor(num(s.xp && s.xp[m.k], 0, 0, 1e6));
      const b = s.brew; this.brew = b && typeof b.k === 'string' && valid(b.k) && hybrid(b.k) && !this.ownPair(b.k) ? { k: b.k, day: Math.floor(num(b.day, this.day, 1, 1e5)) } : null;
      this.wrong = {}; this.events = []; this.t = 0; this.id = 1; this.room = 0; this.monsters = []; this.size(400, 620);
      this.light = { x: 200, y: 310 }; this.battery = 100; this.dark = 0; this.refresh(); this.startDay();
    }
    save() { return { v: 2, money: this.money, total: this.total, day: this.day + (this.phase === 'morning' ? 1 : 0), up: { ...this.up }, diary: this.diary, units: this.all.map(m => ({ k: m.k, slot: m.slot })), xp: { ...this.xp }, seen: [...this.seen], step: this.step, eggs: this.eggs, luck: this.luck, stars: this.stars, brew: this.brew && { ...this.brew }, gift: { ...this.gift }, at: Date.now() }; }
    get rooms() { return 1 + BUILD.slice(0, this.step).filter(q => q[0] === 'room').length; }
    get bot() { return BUILD.slice(0, this.step).filter(q => q[0] === 'bot').length; }
    emit(k, o) { this.events.push({ k, ...o }); }
    explain(id) { if (!this.seen.includes(id)) { this.seen.push(id); this.emit('card', { id }); } } // карточка с новым правилом, один раз за игру

    // ——— Монстры ———
    make(k, slot = -1) { return Object.assign({ k, slot }, this.fresh(k, slot)); }
    fresh(k, slot) {
      return { tr: parents(k), cell: slot < 0 ? -1 : slot % 4, need: false, needIn: rnd(3, 7), hungry: 0, happy: 0, gross: 0, curtain: 0, stress: 0, esc: 0, pet: 0, cry: 0, cryIn: rnd(5, 8), hits: 0, out: null, lit: false, litFor: 0, away: false, watched: false,
        fruit: true, fruitIn: rnd(9, 14), heist: null, heistIn: rnd(9, 14), birds: [], birdIn: rnd(9, 14), pecked: 0, bitten: 0 };
    }
    refresh() { this.monsters = this.all.filter(m => m.slot >= 0 && Math.floor(m.slot / 4) === this.room); }
    get(k) { return this.monsters.find(m => m.k === k); }
    owned(k) { return this.all.find(m => m.k === k); }
    ownPair(k) { const id = k.includes('+') ? k : pair(k); return this.all.find(m => pair(m.k) === id); }
    has(m, trait) { return m.tr.includes(trait); }
    mode(m) { return m.tr[0] === 'blink' || m.tr[0] === 'volt' ? m.tr[0] : this.has(m, 'blink') ? 'blink' : 'volt'; } // как ведёт себя беглец
    level(k) { return LEVELS.filter(n => (this.xp[k] || 0) >= n).length; }
    progress(k) { const l = this.level(k); return l >= 5 ? 1 : (this.xp[k] - LEVELS[l - 1]) / (LEVELS[l] - LEVELS[l - 1]); }
    worth(k) { return 1 + (this.level(k) - 1) * .25; }
    pay(m) { return m.tr.reduce((n, k) => n + KIND[k].pay, 0) * this.worth(m.k) * (1 + this.up.ad * .2) * (this.has(m, 'loaf') ? 3 : 1); }
    befriend(k, n) { const l = this.level(k), m = this.owned(k); this.xp[k] = (this.xp[k] || 0) + n; if (this.level(k) > l) { this.emit('level', { kind: k, cell: m && this.monsters.includes(m) ? m.cell : undefined, lv: l + 1 }); if (this.canBreedAny()) this.explain('breed'); } }
    food(k) { return KIND[face(k)].food; }
    menuOf(k) { return MENU[face(k)] || FOODS.slice(0, 4); }
    knows(k, clue) { return this.diary[k] ? this.diary[k].includes(clue) : false; }
    knowsFood(k) { return this.knows(face(k), 'food'); }
    learn(k, clue) { if (this.diary[k].includes(clue)) return; this.diary[k].push(clue); const n = 15 + this.day * 5; this.gain(n); this.emit('clue', { kind: k, clue, n }); }
    // Новый монстр занимает свободный вольер, иначе ждёт в питомнике.
    add(k) {
      const taken = new Set(this.all.map(m => m.slot)), order = HOME[k] !== undefined && !taken.has(HOME[k]) ? HOME[k] : [...Array(this.rooms * 4).keys()].find(i => !taken.has(i)), slot = order === undefined ? -1 : order;
      const m = this.make(k, slot); this.all.push(m); this.xp[k] = this.xp[k] || 0; this.refresh(); this.emit('born', { kind: k, slot, cell: this.monsters.includes(m) ? m.cell : undefined }); if (slot < 0) this.explain('plan'); if (this.canBreedAny()) this.explain('breed'); return m;
    }
    // Поменять местами два вольера или монстра из питомника с вольером. В каждом месте может быть пусто.
    swap(a, b) { // {slot} или {k}
      if (this.phase !== 'day' && this.phase !== 'morning' || this.show) return false; const who = q => q.k ? this.owned(q.k) : this.all.find(m => m.slot === q.slot), A = who(a), B = who(b), sa = A ? A.slot : a.slot, sb = B ? B.slot : b.slot;
      if (A === B || sa === sb || sa === undefined || sb === undefined) return false; const left = this.all.filter(m => m !== A && m !== B && m.slot >= 0 && m.slot < 4).length + (A && sb >= 0 && sb < 4 ? 1 : 0) + (B && sa >= 0 && sa < 4 ? 1 : 0); if (!left) return false; // главный зал не пустует
      if (A) Object.assign(A, this.make(A.k, sb)); if (B) Object.assign(B, this.make(B.k, sa)); this.menu = -1; this.refresh(); this.guests = this.guests.filter(g => this.monsters.some(m => m.cell === g.cell) || g.state === 'leave'); this.emit('moved'); return true;
    }

    // ——— Скрещивание ———
    lovers() { return this.all.filter(m => !hybrid(m.k) && this.level(m.k) >= LOVE); }
    canBreedAny() { const l = this.lovers(); return l.some(a => l.some(b => a !== b && !this.ownPair(a.k + '.' + b.k))); }
    get hybrids() { return this.all.filter(m => hybrid(m.k)).length; }
    breedPrice() { return Math.round(700 * 1.3 ** this.hybrids / 50) * 50; }
    breedState(a, b) { if (this.brew) return 'busy'; if (!a || !b || a === b) return 'pick'; if (!this.owned(a) || !this.owned(b) || this.level(a) < LOVE || this.level(b) < LOVE) return 'love'; if (this.ownPair(a + '.' + b)) return 'have'; return this.money < this.breedPrice() ? 'poor' : 'ok'; }
    breed(a, b) { if (this.breedState(a, b) !== 'ok') return false; this.money -= this.breedPrice(); this.brew = { k: a + '.' + b, day: this.day + 1 }; this.emit('brew'); return true; }
    hatchNow() { if (!this.brew) return false; const k = this.brew.k; this.brew = null; this.add(k); return true; }

    // ——— Геометрия ———
    size(W, H) {
      this.W = W; this.H = H; const c = this.hall = { h: Math.round(H * .25) }; c.y = Math.round((H - c.h) / 2); const w = W / 2;
      this.cells = [0, 1, 2, 3].map(i => ({ x: (i % 2) * w, y: i < 2 ? 0 : c.y + c.h, w, h: c.y }));
    }
    at(u, lane) { return [u * this.W, this.hall.y + lane * this.hall.h]; }
    center(m) { const o = m.out || m.heist; if (o) return [o.x, o.y - 28]; const c = this.cells[m.cell]; return [c.x + c.w / 2, c.y + c.h * .6]; }
    radius() { return Math.min(this.cells[0].h, 235) * .37 + this.up.lamp * 11; }
    menuSpots(i) { const c = this.cells[i], gap = Math.min(54, (c.w - 56) / 3); return [0, 1, 2, 3].map(k => [c.x + c.w / 2 + (k - 1.5) * gap, c.y + c.h * .3]); }
    birdSpot(m, i) { const c = this.cells[m.cell], b = m.birds[i], q = Math.min(1, b.t / 1.1), side = [-1, 1, 0][i], x = c.x + c.w / 2 + side * Math.min(58, c.w * .29), y = c.y + c.h * [.62, .5, .3][i]; return [x + side * (1 - q) * c.w * .3, y - (1 - q) * c.h * .4]; }

    // ——— Числа ———
    strength(day = this.day) { return 1 + Math.min(3.2, (day - 1) * .45) + Math.max(0, Math.min(1.6, (day - 9) * .05)); } // во сколько раз быстрее монстры ломают замки
    danger(day) { return Math.min(5, 1 + Math.round((this.strength(day) - 1) / 3.2 * 4)); } // то же для игрока: 1–5
    hold() { return 1.9 - this.up.lamp * .25; } // сколько секунд держать луч, чтобы гости рассмотрели монстра
    fine() { return 15 + this.day * 10; }
    nextBase() { return BASE.find(q => !this.owned(q)); }
    rareLeft() { return RARE.filter(k => !this.owned(k)); }
    chance(boost) { return Math.min(1, LUCK[this.luck] + (boost ? .3 : 0)); }
    price(k) {
      if (k === 'egg') { const n = this.nextBase(); return n ? KIND[n].price : this.rareLeft().length ? Math.round(1500 * 1.35 ** this.eggs / 50) * 50 : null; }
      if (k === 'hall') return this.nextBase() || this.step >= BUILD.length ? null : BUILD[this.step][1];
      return this.up[k] >= UP[k].max ? null : Math.round(UP[k].base * UP[k].k ** this.up[k] / 5) * 5;
    }
    building() { return this.step < BUILD.length ? BUILD[this.step][0] : null; }
    gain(n) { n = Math.round(n); this.money += n; this.total += n; this.stat.earn += n; }
    // Доход зала, за которым присматривает робот, монет в секунду.
    idle(room) { let n = 0; for (const m of this.all) if (m.slot >= 0 && (room === undefined || Math.floor(m.slot / 4) === room)) n += this.pay(m); return n * .055 * (1 + this.bot * .25); }
    // Пока игры нет, зоопарк с роботами приносит деньги: до двух часов.
    offline(now = Date.now()) { const sec = Math.min(7200, (now - this.seenAt) / 1000); return !this.seenAt || this.rooms < 2 || sec < 300 ? 0 : Math.round(this.idle() * sec * .12); }
    // Подарок за вход раз в календарный день; на 3-й и 7-й день подряд больше.
    giftReady(today) { return this.day > 1 && this.gift.date !== today; }
    giftPrize(streak) { return Math.round((60 + this.day * 35) * (1 + streak * .25) * (streak === 3 ? 2 : streak === 7 ? 4 : 1) / 10) * 10; }
    nextStreak(today) { const gap = (Date.parse(today) - Date.parse(this.gift.date)) / 864e5; return gap === 1 ? this.gift.streak % 7 + 1 : 1; }
    takeGift(today) { if (!this.giftReady(today)) return 0; const s = this.nextStreak(today), n = this.giftPrize(s); this.gift = { date: today, streak: s }; this.gain(n); return n; }

    // ——— Цель дня ———
    newGoal() { if (this.day < 2) return null; const d = this.day, list = [['shown', Math.min(9, 3 + Math.floor(d / 2))], ['fed', Math.min(9, 5 + Math.floor(d / 4))], ['combo', 5], ['pets', 8], ['calm', 1]], [k, n] = list[(d - 2) % list.length]; return { k, n, done: false, prize: this.fine() * 2 }; }
    goalAt() { const g = this.goal; return g ? Math.min(g.n, g.k === 'calm' ? (this.phase === 'morning' && !this.stat.fled ? 1 : 0) : this.stat[g.k]) : 0; }
    checkGoal() { const g = this.goal; if (g && !g.done && this.goalAt() >= g.n) { g.done = true; this.gain(g.prize); this.emit('goal', { n: g.prize }); } }

    // ——— Смена фаз ———
    startDay() {
      this.phase = 'day'; this.left = this.length = this.day === 1 ? 38 : 48; this.guests = []; this.cheer = 0; this.show = null; this.tour = null; this.spawnIn = .4; this.closing = false; this.menu = -1; this.idleSum = [0, 0, 0]; this.idleIn = 3;
      this.stat = { earn: 0, guests: 0, lost: 0, fled: 0, shown: 0, show: 0, fed: 0, pets: 0, combo: 0 }; this.hidden = null; this.guide = false; this.caughtCopy = false; this.thief = null; this.battery = 100; this.dark = 0; this.goal = this.newGoal();
      for (const m of this.all) Object.assign(m, this.fresh(m.k, m.slot)); if (this.day === 1) this.all[0].needIn = 2;
      this.emit('day'); if (this.brew && this.brew.day <= this.day) this.hatchNow(); if (this.canBreedAny()) this.explain('breed');
    }
    startDusk() {
      this.phase = 'dusk'; this.left = this.length = 10; this.menu = -1; const seeds = []; while (seeds.length < 5) { const s = Math.floor(Math.random() * 1e6); if (!seeds.some(q => q % 6 === s % 6)) seeds.push(s); }
      const fake = Math.floor(Math.random() * 5); this.guests = seeds.map((seed, i) => ({ id: this.id++, seed, u: .13 + i * .185, lane: .8, state: 'line', mimic: i === fake, face: 1, t: 0 }));
      this.decoy = pick(this.monsters.filter(m => this.has(m, 'copy'))); this.decoy.curtain = 0; this.decoy.away = true; this.decoy.birds = []; this.emit('dusk', { kind: this.decoy.k });
    }
    newTour(wait) { return { u: -.12, to: .5, wish: null, last: null, t: 0, len: 1, show: 0, combo: 0, wait, seeds: [0, 1, 2, 3].map(() => Math.floor(Math.random() * 1e6)) }; }
    startNight() {
      this.phase = 'night'; this.left = this.length = Math.min(52, 32 + this.day * 3); this.guests = []; this.menu = -1; this.show = null; this.tour = this.newTour(1.6); this.light = { x: this.W / 2, y: this.H / 2 };
      for (const m of this.all) { m.esc = Math.min(.5, m.esc + (m.need ? .2 : 0)); m.need = false; m.happy = m.gross = m.curtain = m.stress = m.bitten = 0; m.birds = []; m.away = false; }
      this.hideIn = this.caughtCopy ? this.length * .5 : this.monsters.some(m => this.has(m, 'copy')) ? .1 : rnd(6, 10); this.alarmIn = rnd(8, 13); this.guide = !this.seen.includes('sneak'); this.emit('night'); this.explain('night'); if (this.day >= 3) this.explain('strong');
    }
    endNight() {
      if (this.hidden) { this.lose(this.hidden.m); this.hidden = null; } this.thief = null;
      this.phase = 'morning'; const s = this.stat; s.stars = s.lost ? 1 : s.fled ? 2 : 3; s.bonus = s.stars * (15 + this.day * 10); this.stars += s.stars; this.gain(s.bonus); for (const m of this.monsters) if (this.has(m, 'capy')) this.learn('capy', 'calm'); for (const m of this.all) if (m.slot >= 0 && !this.monsters.includes(m)) this.befriend(m.k, 4 + this.bot); /* робот тоже ухаживает */ this.checkGoal(); this.emit('morning');
    }
    next() { if (this.phase !== 'morning') return; this.day++; this.startDay(); }
    doubleShift() { const n = this.stat.earn; if (this.phase !== 'morning' || this.stat.doubled) return 0; this.stat.doubled = true; this.money += n; this.total += n; return n; }
    lose(m) { const n = Math.min(this.money, this.fine()); this.money -= n; this.stat.lost++; m.out = null; m.esc = 0; this.emit('lost', { kind: m.k, n }); }
    // Перейти в другой зал. Там игрока встречают гости, а прежний зал берёт под присмотр робот.
    enter(r) {
      if (r === this.room || r < 0 || r >= this.rooms || this.phase !== 'day' && this.phase !== 'night' || this.phase === 'day' && this.closing || this.show || this.guide) return false;
      for (const m of this.monsters) { m.lit = false; m.litFor = 0; m.cry = 0; m.hits = 0; m.birds = []; m.heist = null; if (m.out) m.out.wait = 15; } if (this.thief) { this.thief = null; this.battery = Math.max(20, this.battery - 25); }
      this.room = r; this.menu = -1; this.hidden = null; this.guests = []; this.refresh();
      if (this.phase === 'day') { this.spawnIn = .3; for (const m of this.monsters) { const off = pick([-.155, 0, .155]); this.guests.push(this.guest(m, off, m.cell % 2 ? .75 + off : .25 + off, 'watch')); } }
      else { this.tour = this.newTour(1.4); this.hideIn = rnd(5, 9); for (const m of this.monsters) { m.cryIn = rnd(4, 8); m.heistIn = rnd(6, 10); m.fruitIn = rnd(6, 12); } }
      this.emit('enter', { room: r }); return true;
    }
    alarm(room) { return this.all.find(m => m.out && Math.floor(m.slot / 4) === room); }

    // ——— Покупки и уход ———
    buy(k) {
      if (this.phase !== 'day' || this.show) return false; const p = this.price(k); if (p === null) return false; if (this.money < p) { this.emit('poor'); return false; } if (k === 'egg' && !this.nextBase()) return this.crack(false);
      this.money -= p; if (k === 'egg') this.add(this.nextBase()); else if (k === 'hall') { const what = this.building(); this.step++; if (what === 'room') this.settle(); this.emit('build', { what }); if (what === 'room') this.explain('hall'); } else { this.up[k]++; this.emit('buy', { key: k }); } return true;
    }
    settle() { for (const m of this.all) if (m.slot < 0) { const taken = new Set(this.all.map(q => q.slot)), i = [...Array(this.rooms * 4).keys()].find(n => !taken.has(n)); if (i === undefined) return; m.slot = i; m.cell = i % 4; } this.refresh(); }
    // Таинственное яйцо: редкий монстр или, если не повезло, подарок другу и больше шанс в следующий раз.
    crack(boost) {
      const left = this.rareLeft(), p = this.price('egg'); if (!left.length || this.nextBase() || this.phase !== 'day' && this.phase !== 'morning') return false; if (this.money < p) { this.emit('poor'); return false; }
      this.money -= p; this.eggs++; if (Math.random() < this.chance(boost)) { this.luck = 0; this.add(pick(left)); return true; }
      this.luck = Math.min(LUCK.length - 1, this.luck + 1); const m = [...this.all].sort((a, b) => this.xp[a.k] - this.xp[b.k])[0]; this.emit('dud', { kind: m.k }); this.befriend(m.k, 14); return true;
    }
    feed(m, food) {
      this.menu = -1; if (!m.need || m.gross > 0) return;
      if (food === this.food(m.k)) {
        m.need = false; m.hungry = 0; m.needIn = rnd(11, 16) * (this.calm() ? 1.35 : 1); m.happy = 7; const fans = this.watchers(m.cell); let n = 0; for (const g of fans) { n += Math.round(this.pay(m) * .7); g.joy = 1.5; } if (n) this.gain(n); this.applaud(17); this.stat.fed++;
        this.emit('fed', { kind: m.k, cell: m.cell, n, food }); this.learn(face(m.k), 'food'); this.befriend(m.k, 3); this.checkGoal();
      } else { m.gross = 1.6; const f = face(m.k); (this.wrong[f] = this.wrong[f] || {})[food] = 1; this.emit('gross', { kind: m.k, cell: m.cell, food }); }
    }
    calm() { return this.monsters.some(m => this.has(m, 'capy') && m.fruit); }
    applaud(n) { const was = this.cheer; this.cheer = Math.min(100, this.cheer + n); if (was < 100 && this.cheer >= 100) this.emit('ready'); }

    // Шоу: прожектор прыгает по вольерам, нужно успеть нажать на артиста.
    startShow() { if (this.phase !== 'day' || this.closing || this.show || this.cheer < 100 || !this.monsters.length) return false; this.cheer = 0; this.menu = -1; for (const m of this.monsters) m.birds = []; this.show = { left: 13, k: null, t: 0, len: 1, gap: 1, combo: 0, sum: 0, last: null }; this.stat.show++; this.emit('show'); this.explain('show'); return true; }
    showTick(dt) {
      const s = this.show; s.left -= dt; for (const g of this.guests) g.joy = .3;
      if (s.k) { s.t -= dt; if (s.t <= 0) { s.combo = 0; s.last = s.k; s.k = null; s.gap = .3; this.emit('showMiss'); } }
      else if (s.left <= 0) { this.show = null; this.emit('showEnd', { n: s.sum }); }
      else if ((s.gap -= dt) <= 0) { const list = this.monsters.filter(m => m.k !== s.last || Math.random() < .25); s.k = pick(list.length ? list : this.monsters).k; s.len = s.t = Math.max(1.35, 2.2 - s.combo * .06); this.emit('spot'); }
    }
    watchers(cell) { return this.guests.filter(g => g.cell === cell && g.state === 'watch'); }

    // ——— Нажатие в точках поля. pad — допуск для пальца ———
    tap(x, y, pad = 30) {
      const near = (p, r = pad) => Math.hypot(p[0] - x, p[1] - y) < r; if (this.phase === 'dusk') return this.tapDusk(x, y); if (this.phase === 'day') return this.tapDay(x, y, near); if (this.phase === 'night') this.tapNight(x, y, near);
    }
    tapDusk(x, y) {
      const g = this.guests.filter(q => q.state === 'line').map(q => [q, Math.hypot(q.u * this.W - x, this.at(0, q.lane)[1] - 30 - y)]).sort((a, b) => a[1] - b[1])[0]; if (!g || g[1] > 46) return;
      this.guests.forEach(q => { q.state = 'leave'; }); g[0].tapped = true; const f = this.guests.find(q => q.mimic); f.shown = true; f.state = 'shown'; this.left = Math.min(this.left, 1.8);
      if (g[0].mimic) { this.caughtCopy = true; const n = 20 + this.day * 6; this.gain(n); this.emit('unmask', { n, u: f.u }); this.learn('copy', 'guest'); } else this.emit('mistake', { u: g[0].u });
    }
    tapDay(x, y, near) {
      const s = this.show; if (s) {
        const m = s.k && this.get(s.k), c = m && this.cells[m.cell]; if (!m || x < c.x || x >= c.x + c.w || y < c.y || y >= c.y + c.h) return; s.combo++; this.stat.combo = Math.max(this.stat.combo, s.combo);
        const n = Math.round((3 + this.day) * this.worth(s.k) * (hybrid(s.k) ? 1.5 : 1) * (1 + Math.min(8, s.combo - 1) * .12)); s.sum += n; this.gain(n); m.happy = 1; this.befriend(s.k, 1); this.emit('trick', { cell: m.cell, n, combo: s.combo }); s.last = s.k; s.k = null; s.gap = .3; this.checkGoal(); return;
      }
      for (const m of this.monsters) { let best = -1, d = 40; m.birds.forEach((b, i) => { if (b.gone) return; const p = this.birdSpot(m, i), q = Math.hypot(p[0] - x, p[1] - y); if (q < d) { d = q; best = i; } }); if (best >= 0) { m.birds[best].gone = .01; const p = this.birdSpot(m, best); this.emit('coo', { x: p[0], y: p[1] }); if (m.birds.every(b => b.gone)) { m.pecked = 0; this.applaud(6); this.learn('loaf', 'birds'); } return; } }
      for (const g of this.guests) if (g.photo && (near([g.u * this.W, this.at(0, g.lane)[1] - 30]) || near([g.u * this.W, this.at(0, g.lane)[1] - 90]))) { g.photo = false; this.emit('shoo', { id: g.id }); return; }
      const i = this.cells.findIndex(c => x >= c.x && x < c.x + c.w && y >= c.y && y < c.y + c.h), m = this.monsters.find(q => q.cell === i); if (!m) { this.menu = -1; if (i >= 0) this.emit('empty', { cell: i }); return; }
      if (this.menu === i) { const far = this.menuSpots(i).map(p => Math.hypot(p[0] - x, p[1] - y)), f = far.indexOf(Math.min(...far)); if (far[f] < 30) this.feed(m, this.menuOf(m.k)[f]); else this.menu = -1; return; }
      if (this.has(m, 'blink') && m.stress >= 1) { m.stress = 0; m.curtain = 5; this.emit('curtain', { cell: i }); this.learn('blink', 'stare'); return; }
      if (m.need && m.gross <= 0) { if (this.knowsFood(m.k)) this.feed(m, this.food(m.k)); else { this.menu = i; this.emit('menu'); } return; }
      if (m.pet <= 0) { m.pet = 5; m.happy = Math.max(m.happy, .8); this.stat.pets++; this.applaud(3); this.befriend(m.k, 1); this.emit('pet', { kind: m.k, cell: i }); this.checkGoal(); } else this.emit('menu');
    }
    tapNight(x, y, near) {
      if (this.thief) { const h = this.thief.heist; if (near([h.x, h.y - 30], 62)) { const m = this.thief, n = 15 + this.day * 6; m.heist = null; m.heistIn = rnd(15, 22); this.thief = null; this.light = { x, y }; this.battery = Math.min(100, this.battery + 20); this.gain(n); this.befriend(m.k, 2); this.emit('returned', { kind: m.k, x: h.x, y: h.y, n }); this.learn('goose', 'back'); } return; }
      this.light = { x, y };
      for (const m of this.monsters) if (m.out && near([m.out.x, m.out.y - 28], 48)) { if (this.mode(m) === 'blink') { m.out = null; m.esc = .15; this.emit('caught', { kind: m.k, x, y }); } else { this.battery = Math.max(0, this.battery - 22); this.emit('shock', { x, y }); } return; }
      if (this.hidden) { const p = this.at(this.hidden.u, .5); if (near([p[0], p[1] - 24], 42)) { const m = this.hidden.m; this.hidden = null; this.hideIn = rnd(11, 16); const n = 15 + this.day * 6; this.gain(n); this.emit('foundCopy', { x: p[0], y: p[1], n }); this.learn('copy', 'thing'); if (this.tour.wish === m.k) this.shown(m); return; } }
      for (const m of this.monsters) if (!m.out && !m.heist && near(this.center(m), 75)) {
        if (m.cry > 0) { m.hits++; this.emit('hush', { x, y }); if (m.hits >= 3) { m.cry = 0; m.hits = 0; m.cryIn = rnd(7, 11); this.emit('calm', { cell: m.cell }); this.learn('sing', 'cry'); } return; }
        if (this.has(m, 'capy') && !m.fruit) { m.fruit = true; m.fruitIn = rnd(13, 19); this.befriend(m.k, 1); this.emit('fruitOn', { cell: m.cell }); this.learn('capy', 'fruit'); return; }
      }
      for (const p of PROPS) { const q = this.at(p.u, .5); if (near([q[0], q[1] - 24], 34)) { this.emit('knock', { x: q[0], y: q[1] - 30 }); return; } }
    }
    aim(x, y) { if (this.phase === 'night' && !this.thief) this.light = { x, y }; }

    // ——— Время ———
    update(dt) { this.t += dt; if (this.phase !== 'morning') this[this.phase + 'Tick'](dt); }
    guest(m, off, u, state) { return { id: this.id++, seed: Math.floor(Math.random() * 1e6), u, lane: state === 'watch' ? m.cell < 2 ? .34 : .98 : rnd(.42, .62), walk: rnd(.42, .62), cell: m.cell, off, to: (m.cell % 2 ? .75 : .25) + off, state, t: rnd(2, 5), joy: 0, photo: false, flash: 3.5 }; }
    dayTick(dt) {
      if (this.show) return this.showTick(dt);
      this.left -= dt; if (this.left <= 0 && !this.closing) { this.closing = true; this.menu = -1; this.emit('closing'); for (const g of this.guests) g.state = 'leave'; }
      if (this.closing && !this.guests.length) { if (this.monsters.some(m => this.has(m, 'copy'))) this.startDusk(); else this.startNight(); return; }
      if (this.rooms > 1 && !this.closing) { for (let r = 0; r < this.rooms; r++) if (r !== this.room) this.idleSum[r] += this.idle(r) * dt; if ((this.idleIn -= dt) <= 0) { this.idleIn = 3; this.idleSum = this.idleSum.map((v, room) => { const n = Math.floor(v); if (n) { this.gain(n); this.emit('idle', { n, room }); } return v - n; }); } }
      if (!this.closing && (this.spawnIn -= dt) <= 0) {
        this.spawnIn = rnd(1.5, 2.1); const inside = this.guests.filter(g => g.state !== 'leave'), free = this.monsters.map(q => [q, [-.155, 0, .155].filter(o => !inside.some(g => g.cell === q.cell && g.off === o))]).filter(q => q[1].length);
        if (inside.length < Math.min(7, 3 + this.monsters.length) && free.length) { const [m, offs] = pick(free), g = this.guest(m, pick(offs), -.05, 'walk'); g.photo = this.day > 1 && this.has(m, 'volt') && !this.guests.some(q => q.photo) && Math.random() < .4; this.guests.push(g); this.stat.guests++; }
      }
      for (const g of this.guests) {
        g.joy = Math.max(0, (g.joy || 0) - dt); const speed = this.closing ? .42 : g.state === 'leave' ? .26 : .19, m = this.monsters.find(q => q.cell === g.cell), side = g.cell < 2 ? .34 : .98; if (!m && g.state !== 'leave') g.state = 'leave';
        if (g.state === 'walk') { g.u = Math.min(g.to, g.u + speed * dt); if (g.u >= g.to) { g.lane += Math.sign(side - g.lane) * Math.min(Math.abs(side - g.lane), dt * .9); if (g.lane === side) { g.state = 'watch'; g.t = rnd(4.5, 6.5) + (g.photo ? 3 : 0); if (g.photo) this.explain('photo'); } } }
        else if (g.state === 'watch') {
          g.t -= dt; if (g.photo && (g.flash -= dt) <= 0) { g.flash = 2.4; m.esc = Math.min(.5, m.esc + .1); this.emit('flash', { id: g.id, cell: g.cell }); this.learn('volt', 'light'); }
          if (g.t <= 0) { const sad = m.curtain > 0 || m.stress >= 1 || m.hungry > 9 || m.bitten > 0 || m.pecked > 0, n = Math.round(this.pay(m) * (m.happy > 0 ? 2 : sad ? .4 : 1)); this.gain(n); g.state = 'leave'; g.sad = sad && m.happy <= 0; if (!g.sad && this.has(m, 'loaf')) this.learn('loaf', 'triple'); this.emit('pay', { u: g.u, lane: g.lane, n, happy: m.happy > 0 }); }
        } else { g.lane += Math.sign(g.walk - g.lane) * Math.min(Math.abs(g.walk - g.lane), dt * .9); g.u += speed * dt; }
      }
      this.guests = this.guests.filter(g => g.u < 1.06); const calm = this.calm();
      for (const m of this.monsters) {
        for (const k of ['happy', 'gross', 'curtain', 'pet', 'bitten']) m[k] = Math.max(0, m[k] - dt);
        if (m.need) m.hungry += dt; else if (!this.closing && (m.needIn -= dt) <= 0) { m.need = true; m.hungry = 0; this.emit('need', { kind: m.k, cell: m.cell }); }
        const eyes = this.watchers(m.cell).length; m.watched = eyes > 0; if (this.has(m, 'blink') && m.curtain <= 0 && !m.need) { const was = m.stress; m.stress = Math.min(1, m.stress + eyes * dt * (calm ? .025 : .04)); if (was < 1 && m.stress === 1) { this.emit('tired', { cell: m.cell }); this.explain('tired'); } }
        if (this.has(m, 'loaf')) this.birdTick(m, dt);
      }
    }
    // Голуби слетаются на сдобу. Прогнал — гости снова платят втрое, прозевал — откусят кусок.
    birdTick(m, dt) {
      for (const b of m.birds) { b.t += dt; if (b.gone) b.gone += dt; } m.birds = m.birds.every(b => b.gone > .6) ? [] : m.birds; const here = m.birds.filter(b => !b.gone && b.t > 1.1).length;
      if (here) { m.pecked += dt * here / 2; if (m.pecked > 5) { m.pecked = 0; m.bitten = 9; m.happy = 0; for (const b of m.birds) if (!b.gone) b.gone = .01; this.emit('bite', { cell: m.cell }); } } else if (!m.birds.length && !this.closing && m.curtain <= 0 && (m.birdIn -= dt) <= 0) { m.birdIn = rnd(15, 21); m.birds = [0, 1, 2].slice(0, this.day > 8 ? 3 : 2).map(i => ({ t: -i * .5, gone: 0 })); this.emit('birds', { cell: m.cell }); }
      if (this.closing) m.birds = [];
    }
    duskTick(dt) {
      this.left -= dt; for (const g of this.guests) if (g.state === 'leave') g.u += .3 * dt;
      if (this.left <= 0) { if (!this.guests.some(g => g.shown)) this.emit('mistake', { u: .5 }); this.startNight(); }
    }
    nightTick(dt) {
      if (!this.guide) this.left = Math.max(0, this.left - dt); const R = this.radius(), hard = this.strength(), door = 1 / (1 + this.up.door * .3), noisy = this.monsters.some(m => m.cry > 0), over = this.left <= 0, calm = this.calm() ? .6 : 1;
      if (this.dark > 0) { this.dark -= dt; if (this.dark <= 0) { this.battery = 45; this.emit('lampOn'); } } const on = this.dark <= 0; let eaten = false;
      if (this.thief) this.heistTick(dt, over);
      for (const m of this.monsters) {
        const p = this.center(m), d = Math.hypot(p[0] - this.light.x, p[1] - this.light.y), gone = this.hidden && this.hidden.m === m || m.heist; m.lit = on && !gone && d < R + (m.out ? 0 : 12); m.litFor = m.lit ? m.litFor + dt : 0; if (gone) continue;
        const blink = this.has(m, 'blink'), volt = this.has(m, 'volt'); if (volt && m.lit) eaten = true;
        if (m.out) { this.outTick(m, dt, on); continue; }
        const soft = hybrid(m.k) ? .6 : 1; // у гибрида каждая дурная привычка слабее
        if (blink) { m.esc += m.lit ? -.24 * dt : over || this.guide ? 0 : .1 * hard * door * calm * soft * (noisy ? 1.7 : 1) * dt; if (m.litFor > 1.2) this.learn('blink', 'light'); }
        if (volt) { if (!blink) m.esc += (m.lit ? .27 * door * calm * soft : -.05) * dt; /* с Моргуном в родне свет его держит, но съедает заряд */ if (m.litFor > .8) this.learn('volt', 'light'); }
        if (this.has(m, 'sing') && !over) {
          if (m.cry > 0) { m.cry += dt; if (m.cry > 6) { m.cry = 0; m.hits = 0; m.cryIn = rnd(7, 11); for (const q of this.monsters) if (!q.out && (q !== m || blink || volt)) q.esc = Math.min(.95, q.esc + .3); this.emit('shatter', { cell: m.cell }); this.learn('sing', 'wake'); } }
          else if (!noisy && (m.cryIn -= dt) <= 0) { m.cry = .01; m.hits = 0; this.emit('cry', { cell: m.cell, kind: m.k }); }
        }
        if (this.has(m, 'capy') && m.fruit && !over && (m.fruitIn -= dt) <= 0) { m.fruit = false; this.emit('fruitOff', { cell: m.cell, kind: m.k }); }
        if (this.has(m, 'goose') && !over && !this.guide && on && !this.thief && this.left > 10 && !noisy && !this.monsters.some(q => q.out) && (m.heistIn -= dt) <= 0) this.steal(m);
        if (!blink && !volt) { m.esc = 0; continue; } // остальные из вольера не бегут
        m.esc = Math.max(0, Math.min(this.guide ? .5 : 9, m.esc)); if (m.esc >= 1) { this.flee(m); this.stat.fled++; this.emit('escape', { kind: m.k, cell: m.cell, mode: this.mode(m) }); }
      }
      if (on && !this.thief) { this.battery = Math.max(0, Math.min(100, this.battery + (eaten ? -26 + this.up.lamp * 3 : 7) * dt)); if (this.battery <= 0) { this.dark = 3; this.emit('lampOff'); } }
      if (!over && (this.hideIn -= dt) <= 0 && !this.hidden && this.left > 9) { const list = this.monsters.filter(m => this.has(m, 'copy') && !m.out && !m.heist && !(m.cry > 0)); this.hideIn = 1; if (list.length) { this.hidden = { m: pick(list), u: pick(SPOTS), k: pick(['plant', 'bin']), t: 0 }; this.hideIn = 1e9; this.emit('hide', { kind: this.hidden.m.k }); } }
      if (this.hidden) { const h = this.hidden, p = this.at(h.u, .5); h.lit = on && Math.hypot(p[0] - this.light.x, p[1] - 24 - this.light.y) < R; h.t += dt; if (h.t > 8 && !h.lit) { h.t = 0; h.u = pick(SPOTS.filter(u => u !== h.u)); } }
      this.guardTick(dt, over); this.tourTick(dt, over);
      if (over && !this.all.some(m => m.out)) this.endNight();
    }
    flee(m) { const c = this.cells[m.cell]; m.esc = 1; m.cry = 0; m.out = { x: c.x + c.w / 2, y: this.hall.y + (m.cell < 2 ? .45 : .85) * this.hall.h, t: 0, wait: 15 }; }
    outTick(m, dt, on) {
      const o = m.out; if (this.mode(m) === 'blink') { if (!m.lit) o.x += this.W * .15 * dt; if (o.x > this.W * 1.04) this.lose(m); return; }
      const home = this.cells[m.cell], hx = home.x + home.w / 2, hy = this.hall.y + (m.cell < 2 ? .3 : .95) * this.hall.h; o.t += dt;
      if (on) { const dx = this.light.x - o.x, dy = this.light.y + 28 - o.y, l = Math.hypot(dx, dy); if (l > 4) { const v = Math.min(l, this.W * .3 * dt); o.x += dx / l * v; o.y += dy / l * v; } } o.y = Math.max(this.hall.y + this.hall.h * .3, Math.min(this.hall.y + this.hall.h * .98, o.y));
      // домой пускаем только если его привели: фонарь у вольера, а сам он успел отойти от двери
      if (!o.free && (Math.abs(o.x - hx) > this.W * .16 || o.t > 3)) o.free = true;
      if (o.free && Math.hypot(o.x - hx, o.y - hy) < 34) { m.out = null; m.esc = .1; this.emit('caught', { kind: m.k, x: o.x, y: o.y }); this.learn('volt', 'lure'); } else if (o.t > 13) this.lose(m);
    }
    // Гусь уносит фонарь: луч теперь там, где вор. Не поймал — сам бросит, но заряд потеряется.
    steal(m) { const c = this.cells[m.cell]; m.heist = { x: c.x + c.w / 2, y: this.hall.y + .72 * this.hall.h, dir: m.cell % 2 ? -1 : 1, t: 0 }; this.thief = m; this.emit('steal', { kind: m.k }); this.learn('goose', 'steal'); this.explain('steal'); }
    heistTick(dt, over) { const m = this.thief, h = m.heist; h.t += dt; h.x += h.dir * this.W * .34 * dt; if (h.x > this.W * .92) h.dir = -1; if (h.x < this.W * .08) h.dir = 1; h.y = this.hall.y + (.72 + Math.sin(h.t * 2.2) * .16) * this.hall.h; this.light = { x: h.x + h.dir * 26, y: h.y - 34 }; if (h.t > 10 || over) { m.heist = null; m.heistIn = rnd(14, 20); this.thief = null; this.battery = Math.max(15, this.battery - 35); this.emit('dropped', { x: h.x, y: h.y }); } }
    // Залы без игрока: роботы сдерживают монстров, но иногда зовут на помощь.
    guardTick(dt, over) {
      for (const m of this.all) if (m.out && !this.monsters.includes(m) && (m.out.wait -= dt) <= 0) this.lose(m); if (this.rooms < 2 || over || this.guide || this.left < 7) return;
      if (this.all.some(m => m.out) || this.thief || (this.alarmIn -= dt) > 0) return; const list = this.all.filter(m => m.slot >= 0 && !this.monsters.includes(m) && (this.has(m, 'blink') || this.has(m, 'volt'))); this.alarmIn = rnd(12, 18) * (1 + this.bot * .3); if (!list.length) return;
      const m = pick(list); this.flee(m); this.emit('alarm', { kind: m.k, room: Math.floor(m.slot / 4) }); this.explain('alarm');
    }
    // Ночная экскурсия: гости просят показать аномалию, её нужно подержать на свету.
    tourTick(dt, over) {
      const q = this.tour; q.scared = this.monsters.some(m => m.out); if (!q.scared) q.u += Math.sign(q.to - q.u) * Math.min(Math.abs(q.to - q.u), dt * .3); if (over) { q.wish = null; return; } if (q.scared || this.thief) return;
      if (!q.wish) {
        if ((q.wait -= dt) > 0 || !this.monsters.length) return; const list = this.monsters.filter(m => m.k !== q.last), m = this.guide ? this.get('blink') || this.monsters[0] : pick(list.length ? list.flatMap(o => this.has(o, 'loaf') ? [o, o] : [o]) : this.monsters);
        q.wish = m.k; q.show = 0; q.t = q.len = this.hidden && this.hidden.m === m ? 15 : 11; q.to = m.cell % 2 ? .7 : .3; this.emit('wish', { kind: q.wish }); return;
      }
      const m = this.get(q.wish); if (!m) { q.wish = null; return; } const ok = m.lit && !(m.cry > 0); if (!this.guide) q.t -= dt; q.show = ok ? q.show + dt / this.hold() : Math.max(0, q.show - dt * .5);
      if (q.show >= 1) this.shown(m); else if (q.t <= 0) { q.last = q.wish; q.wish = null; q.combo = 0; q.wait = 1; this.emit('bored'); }
    }
    shown(m) {
      const q = this.tour, p = this.center(m); if (this.guide) { this.guide = false; this.explain('sneak'); } q.combo++; const n = Math.round((8 + this.day * 3) * this.worth(m.k) * (hybrid(m.k) ? 1.6 : 1) * (this.has(m, 'loaf') ? 2 : 1) * (1 + Math.min(6, q.combo - 1) * .25)); this.gain(n); this.stat.shown++; this.befriend(m.k, 2);
      q.last = m.k; q.wish = null; q.show = 0; q.wait = 1.3; this.emit('shown', { x: p[0], y: p[1], n, combo: q.combo }); this.checkGoal();
    }
  }
  return { create: s => new Game(s), KIND, BASE, RARE, PURE, PAIRS, FOODS, CLUES, UP, PROPS, LEVELS, LOVE, BUILD, parents, pair, face, hybrid };
})();
if (typeof module !== 'undefined') module.exports = Zoo;
