'use strict';
// Правила и экономика клуба. Без отрисовки: этот же файл гоняет qa/balance.cjs в Node.
const Club = (() => {
  // Комнаты 7×7. side — у какой стены стол, off — отступ от неё. aisle — проход, по которому обходят ряды столов.
  const LINE = [{ x: 6.25, y: 4.2 }, { x: 6.25, y: 5.1 }, { x: 6.25, y: 6 }, { x: 5.2, y: 6.3 }, { x: 4.2, y: 6.3 }];
  const walls = {
    w: 7, d: 7, door: { x: 6.3, y: .45 }, home: { x: 4.4, y: 4.4 }, star: { x: 2.9, y: 2.9 }, studio: { x: .5, y: .5 }, tech: { x: 3.3, y: 6 }, fridge: { x: 1.15, y: 6.3 }, queue: LINE,
    spots: [{ side: 'n', at: 2.5, off: 0 }, { side: 'w', at: 2.75, off: 0 }, { side: 'n', at: 4.65, off: 0 }, { side: 'w', at: 4.8, off: 0 }],
  };
  const rows = {
    ...walls, home: { x: 5.3, y: 5.1 }, star: { x: 3, y: 5.3 }, studio: { x: 3.1, y: 5.05 }, tech: { x: 5.6, y: 2.2 }, aisle: 5.45,
    spots: [{ side: 'n', at: 1.9, off: 0 }, { side: 'n', at: 4.1, off: 0 }, { side: 'n', at: 1.9, off: 2.6 }, { side: 'n', at: 4.1, off: 2.6 }],
  };
  const HALLS = [walls, rows, walls, rows, walls];

  // want — уровень ПК, на котором гость доволен. Недотянули — платит половину и не даёт хайпа.
  // from — с какой смены, room — с какой комнаты появляется.
  const TYPES = {
    kid:   { pay: 12, time: 11, wait: 26, want: 1, trouble: .3,  from: 1, room: 0, weight: 5 },
    loud:  { pay: 18, time: 12, wait: 18, want: 1, trouble: .8,  from: 1, room: 0, weight: 3 },
    sleep: { pay: 20, time: 14, wait: 34, want: 1, trouble: .75, from: 2, room: 0, weight: 2.5 },
    pro:   { pay: 38, time: 14, wait: 22, want: 2, trouble: .25, from: 2, room: 0, weight: 3 },
    cheat: { pay: 22, time: 13, wait: 24, want: 1, trouble: 1,   from: 3, room: 1, weight: 1.6 },
    rich:  { pay: 95, time: 15, wait: 14, want: 3, trouble: .4,  from: 4, room: 2, weight: 1.4 },
    star:  { pay: 30, time: 14, wait: 26, want: 2, trouble: .3,  from: 4, room: 2, weight: 1 },
  };
  // Постоянные гости: внешность задаётся числом seed, имена и реплики — в locale.js.
  const REGULARS = [['kid', 1301], ['kid', 2954], ['kid', 777], ['kid', 4242], ['loud', 91], ['loud', 1650], ['sleep', 512], ['sleep', 3071],
    ['pro', 8], ['pro', 2205], ['cheat', 66], ['cheat', 1999], ['rich', 100], ['rich', 2511], ['star', 345], ['star', 1212]].map(([type, seed], id) => ({ id, type, seed }));
  const VISITS = [1, 5, 15];

  const PAY = [1, 4, 14, 45, 140], COST = [1, 8, 45, 200, 800];
  const OPEN = [0, 3000, 30000, 170000, 850000], STARS = [0, 4, 14, 30, 50];
  const PRICE = { pc: [0, 40, 140, 420], up: [0, 0, 170, 500, 1400, 3600], sofa: [240], neon: [400], ac: [700], admin: [900], tech: [1100], bar: [1300] };
  const OWN = { shoes: [110, 900, 9000, 90000], tips: [350, 4000, 40000], studio: [6000, 60000, 500000] }; // studio: 1 — ПК с автосбором донатов, 2 — микрофон, 3 — камера и свет
  const MAX_LEVEL = 5, SHIFT = 180, STREAM = 40, BUILD = 3, TROUBLE_WAIT = 15, OFFLINE_MAX = 7200, STREAM_AD = 300, BOOST = 60;
  const QUESTS = { serve: 45, stream: 3, fix: 25, gift: 40, up: 5, goal: 3 };
  const FLAGS = ['sofa', 'neon', 'ac', 'admin', 'tech', 'bar'];
  const GOALS = [{ k: 'serve', n: 8 }, { k: 'stream', n: 1 }, { k: 'fix', n: 8 }, { k: 'earn', n: 0 }];
  const POST = { admin: { x: 5.3, y: 3.3 }, tech: { x: 3.3, y: 6 }, bar: { x: 1.2, y: 6.35 } }; // где ждут помощники

  const api = { HALL: HALLS[0], HALLS, TYPES, REGULARS, VISITS, SHIFT, STREAM, BUILD, TROUBLE_WAIT, MAX_LEVEL, STARS, OFFLINE_MAX };
  api.seat = i => { const s = api.HALL.spots[i]; return s.side === 'n' ? { x: s.at, y: s.off + 1.42 } : { x: s.off + 1.42, y: s.at }; };
  const stand = api.stand = i => { const s = api.HALL.spots[i]; return s.side === 'n' ? { x: s.at + .75, y: s.off + 1.85 } : { x: s.off + 1.85, y: s.at + .75 }; };
  const newRoom = () => ({ levels: [1, 0, 0, 0], sofa: 0, neon: 0, ac: 0, admin: 0, tech: 0, bar: 0 });
  const int = (v, max, def = 0) => Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : def;
  const dayOf = now => { const d = new Date(now); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

  api.create = (saved, rnd = Math.random, now = Date.now()) => {
    const c = { money: 20, total: 0, shift: 1, tut: 0, hype: 0, cur: 0, rooms: [newRoom()], shoes: 0, tips: 0, studio: 0, stars: 0, cups: 0, tourAt: 0, album: {}, seen: [], day: null, at: now };
    function load(s) {
      c.money = int(s.money, 1e15, 20); c.total = int(s.total, 1e15); c.shift = Math.max(1, int(s.shift, 1e6, 1)); c.tut = int(s.tut, 9); c.hype = int(s.hype, 100);
      const list = Array.isArray(s.rooms) ? s.rooms : Array.isArray(s.levels) ? [s] : []; // второй вариант — сохранение прототипа
      const rooms = list.slice(0, HALLS.length).map(r => {
        const n = newRoom(); if (!r || !Array.isArray(r.levels)) return n;
        n.levels = n.levels.map((v, i) => Math.max(i ? 0 : 1, int(r.levels[i], MAX_LEVEL)));
        for (const k of FLAGS) n[k] = int(r[k], 1);
        return n;
      });
      if (rooms.length) c.rooms = rooms;
      c.cur = int(s.cur, c.rooms.length - 1);
      c.shoes = int(s.shoes, OWN.shoes.length); c.tips = int(s.tips, OWN.tips.length); c.studio = int(s.studio, OWN.studio.length); c.stars = int(s.stars, 1e7); c.cups = int(s.cups, 1e6); c.tourAt = int(s.tourAt, c.shift + 2);
      for (const r of REGULARS) { const n = int(s.album && s.album[r.id], 1e6); if (n) c.album[r.id] = n; }
      if (Array.isArray(s.seen)) c.seen = s.seen.filter(k => TYPES[k]);
      const d = s.day;
      if (d && typeof d.date === 'string' && Array.isArray(d.quests)) c.day = {
        date: d.date, streak: int(d.streak, 1e5, 1), gift: !!d.gift,
        quests: d.quests.filter(q => q && QUESTS[q.k]).slice(0, 3).map(q => ({ k: q.k, n: QUESTS[q.k], got: int(q.got, QUESTS[q.k]), done: !!q.done })),
      };
      if (Number.isFinite(s.at)) c.at = s.at;
    }
    if (saved && typeof saved === 'object') load(saved);
    Object.defineProperty(c, 'room', { get: () => c.rooms[c.cur] });
    for (const k of ['levels', ...FLAGS]) Object.defineProperty(c, k, { get: () => c.room[k] });

    c.events = []; c.nextId = 1; c.t = 0; c.streamLeft = 0; c.streamLen = STREAM; c.giftIn = 0; c.boost = 0; c.streamAdAt = 0; c.gifts = [];
    const emit = (k, o) => c.events.push({ k, ...o });
    const guest = id => c.guests.find(q => q.id === id);
    const pcs = () => c.levels.filter(l => l > 0).length;
    const waiting = () => c.guests.filter(q => q.state === 'wait' || q.state === 'enter');
    const allJobs = () => [c.jobs, ...c.staff.map(w => w.jobs)];
    const taken = c.queued = (k, id) => allJobs().some(l => l.some(j => j.k === k && j.id === id));

    // ——— Доход и цены ———
    const gross = r => c.rooms[r].levels.reduce((s, l) => s + (l ? 19 * PAY[r] * (1 + .4 * (l - 1)) / 16 : 0), 0);
    c.passive = r => c.rooms[r].admin ? gross(r) * .3 * (1 + .2 * c.rooms[r].tech + .2 * c.rooms[r].bar) : 0; // монет в секунду без хозяина
    c.idle = () => c.rooms.reduce((s, _, r) => s + (r === c.cur ? 0 : c.passive(r)), 0);
    c.minutes = n => { // награда «на n минут дохода», округлённая до двух цифр
      const v = Math.max(40, 60 * (gross(c.cur) * .8 + c.idle())) * n, p = 10 ** Math.max(0, Math.floor(Math.log10(v)) - 1);
      return Math.round(v / p) * p;
    };
    c.price = key => {
      if (key === 'room') { const n = c.rooms.length; return n < HALLS.length && c.rooms[n - 1].admin ? OPEN[n] : null; }
      if (key === 'studio' && c.tut < 6) return null; // предлагаем после первой смены
      if (OWN[key]) return OWN[key][c[key]] ?? null;
      let base;
      if (key === 'pc') base = PRICE.pc[pcs() + c.spots.filter(s => s.build >= 0).length];
      else if (key === 'up') { const low = Math.min(...c.levels.filter(l => l > 0)); base = low < MAX_LEVEL ? PRICE.up[low + 1] : undefined; }
      else base = PRICE[key][c[key]];
      return base === undefined ? null : base * COST[c.cur];
    };
    c.needStars = key => key === 'room' && c.stars < STARS[c.rooms.length] ? STARS[c.rooms.length] : 0;

    c.goal = () => {
      const g = GOALS[(c.shift - 1) % GOALS.length], lap = Math.min(3, Math.floor((c.shift - 1) / GOALS.length));
      return { k: g.k, n: g.k === 'earn' ? c.earnGoal : g.k === 'stream' ? 1 : g.n + 3 * lap, prize: c.shift === 1 ? 40 : c.minutes(.6) };
    };
    c.startShift = () => {
      c.left = SHIFT; c.over = false; c.stat = { serve: 0, lost: 0, earn: 0, stream: 0, fix: 0, done: false, stars: 0, doubled: false };
      c.earnGoal = c.minutes(2); c.spawnIn = c.shift === 1 && !c.tut ? 0 : 1.5;
    };

    // ——— Комната ———
    const post = role => role === 'tech' ? api.HALL.tech : POST[role];
    function hire(role) { const p = post(role); c.staff.push({ role, x: p.x, y: p.y, vx: 0, vy: 0, work: 0, carry: false, idle: 0, jobs: [] }); }
    function setup() {
      const h = api.HALL = HALLS[c.cur];
      c.guests = []; c.jobs = []; c.gifts = []; c.spots = c.levels.map(() => ({ guest: null, cash: 0, build: -1 })); // build: -1 нет коробки, 0..2 идёт сборка
      c.owner = { x: h.home.x, y: h.home.y, vx: 0, vy: 0, work: 0, carry: false, idle: 9 };
      c.staff = []; for (const k of ['admin', 'tech', 'bar']) if (c[k]) hire(k);
    }
    c.enter = n => {
      if (n === c.cur || !c.rooms[n] || c.over) return false;
      c.spots.forEach((s, i) => { c.collect(i); if (s.build >= 0) c.levels[i] = 1; });
      c.cur = n; setup(); c.spawnIn = .6; emit('enterRoom', { n }); return true;
    };
    setup(); c.startShift();

    // Несобранный ПК и деньги на столах при перезагрузке не пропадают.
    c.save = (time = Date.now()) => {
      const cash = c.spots.reduce((s, o) => s + o.cash, 0), tut = c.tut === 1 && cash ? 2 : c.tut === 3 ? 4 : c.tut;
      return {
        v: 2, money: Math.floor(c.money + cash), total: Math.floor(c.total + cash), shift: c.shift + (c.over ? 1 : 0), tut, hype: Math.floor(c.streamLeft > 0 ? 0 : c.hype), cur: c.cur,
        rooms: c.rooms.map((r, n) => ({ ...r, levels: r.levels.map((l, i) => n === c.cur && c.spots[i].build >= 0 ? 1 : l) })),
        shoes: c.shoes, tips: c.tips, studio: c.studio, stars: c.stars, cups: c.cups, tourAt: c.tourAt, album: { ...c.album }, seen: [...c.seen], day: c.day, at: time,
      };
    };

    const gain = c.gain = n => { c.money += n; c.total += n; };
    function earn(n) { gain(n); c.stat.earn += n; }
    function count(k, n = 1) {
      const q = c.day && c.day.quests.find(o => o.k === k);
      if (q && q.got < q.n) { q.got = Math.min(q.n, q.got + n); if (q.got === q.n) emit('quest', { what: k }); }
    }
    function addHype(n) {
      if (c.streamLeft > 0) return;
      const was = c.hype; c.hype = Math.max(0, Math.min(100, c.hype + (n > 0 && c.neon ? n * 1.3 : n)));
      if (was < 100 && c.hype >= 100) emit('hype');
    }
    function checkGoal() {
      const goal = c.goal();
      if (!c.stat.done && c.stat[goal.k] >= goal.n) { c.stat.done = true; gain(goal.prize); count('goal'); emit('goal', { n: goal.prize }); }
    }

    // ——— Гости ———
    function spawn() {
      if (waiting().length >= api.HALL.queue.length) return;
      const first = c.tut === 0 && !c.guests.length, best = Math.max(...c.levels), top = c.rooms.length - 1;
      const pool = Object.keys(TYPES).filter(k => c.shift >= TYPES[k].from && top >= TYPES[k].room && best >= TYPES[k].want
        && !(k === 'star' && (c.streamLeft > 0 || c.guests.some(q => q.type === 'star'))));
      let r = rnd() * pool.reduce((s, k) => s + TYPES[k].weight, 0), type = pool[0];
      for (const k of pool) { r -= TYPES[k].weight; if (r <= 0) { type = k; break; } }
      if (c.tut < 4) type = 'kid';
      const T = TYPES[type], id = c.nextId++;
      const wait = first ? Infinity : T.wait * (c.sofa ? 1.5 : 1) * (c.tut < 6 ? 2 : 1) * (c.streamLeft > 0 ? 1.5 : 1);
      const free = REGULARS.filter(o => o.type === type && !c.guests.some(q => q.reg === o.id));
      const reg = c.tut >= 5 && free.length && rnd() < .35 ? free[Math.floor(rnd() * free.length)] : null;
      c.guests.push({
        id, type, x: api.HALL.door.x, y: api.HALL.door.y, vx: 0, vy: 0, state: 'enter', wait, maxWait: wait, age: 0, spot: -1,
        reg: reg ? reg.id : -1, seed: reg ? reg.seed : Math.floor(rnd() * 1e6), left: first ? 7 : T.time, time: first ? 7 : T.time,
        trouble: null, troubleAt: -1, troubleLeft: 0, tip: 0, mood: 0, first,
      });
      emit('enter', { id });
      if (!c.seen.includes(type)) { c.seen.push(type); if (type !== 'kid') emit('newType', { type }); }
    }

    // Прямая линия, а в комнатах с рядами — через проход.
    function walk(o, x, y, speed, dt) {
      const A = api.HALL.aisle; let tx = x, ty = y;
      if (A && Math.abs(o.y - y) > .5) {
        if (o.x < A + .3) { tx = A; if (Math.abs(o.x - A) > .06) ty = o.y; }
        else if (x < A) tx = Math.max(A, o.x - .2);
      }
      const dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy), step = speed * dt;
      if (d <= step || d < .02) {
        o.x = tx; o.y = ty;
        if (tx === x && ty === y) { o.vx = o.vy = 0; return true; }
        return false;
      }
      o.vx = dx / d; o.vy = dy / d; o.x += o.vx * step; o.y += o.vy * step; return false;
    }

    // Лучшее место: самое слабое из подходящих, чтобы мощные ПК остались требовательным гостям.
    c.bestSpot = type => {
      const free = c.levels.map((l, i) => i).filter(i => c.levels[i] > 0 && c.spots[i].guest === null);
      const ok = free.filter(i => c.levels[i] >= TYPES[type].want).sort((a, b) => c.levels[a] - c.levels[b]);
      return ok.length ? ok[0] : free.sort((a, b) => c.levels[b] - c.levels[a])[0] ?? -1;
    };
    function assign(q, spot, jobs) { q.spot = spot; c.spots[spot].guest = q.id; jobs.push({ k: 'seat', id: q.id }); }

    c.tapGuest = (id, spot = -1) => {
      const q = guest(id); if (!q || (q.state !== 'wait' && q.state !== 'enter') || q.spot >= 0) return false;
      if (spot < 0) spot = c.bestSpot(q.type);
      if (spot < 0) { emit('full', { id }); return false; }
      if (c.jobs.length >= 6) return false;
      assign(q, spot, c.jobs); emit('tap'); return true;
    };
    c.collect = i => {
      const s = c.spots[i]; if (!s.cash) return false;
      const n = s.cash; s.cash = 0; earn(n); emit('cash', { spot: i, n });
      if (c.tut === 1) c.tut = 2;
      checkGoal(); return true;
    };
    c.tapSpot = i => {
      const s = c.spots[i]; if (s.cash) return c.collect(i);
      if (!c.levels[i]) {
        if (s.build < 0) return c.buy('pc', i);
        if (s.build + c.jobs.filter(j => j.k === 'build' && j.id === i).length >= BUILD) return false;
        c.jobs.push({ k: 'build', id: i }); emit('tap'); return true;
      }
      const q = s.guest !== null && guest(s.guest);
      if (q && q.state === 'play' && q.trouble) {
        if (c.jobs.length >= 6 || taken('help', q.id)) return false;
        c.jobs.push({ k: 'help', id: q.id }); emit('tap'); return true;
      }
      if (!q) { const w = waiting().find(g => g.spot < 0); if (w) return c.tapGuest(w.id, i); }
      return false;
    };

    c.buy = (key, at = -1) => {
      const price = c.price(key); if (price === null || c.over) return false;
      if (c.needStars(key)) { emit('needStars', { n: c.needStars(key) }); return false; }
      if (c.money < price) { emit('poor', { key }); return false; }
      if (key === 'room') { c.money -= price; c.rooms.push(newRoom()); emit('room', { n: c.rooms.length - 1 }); c.enter(c.rooms.length - 1); return true; }
      if (key === 'pc') {
        const i = at >= 0 ? at : c.levels.findIndex((l, n) => !l && c.spots[n].build < 0);
        if (c.levels[i] || c.spots[i].build >= 0) return false;
        c.spots[i].build = 0; if (c.tut <= 2) c.tut = 3;
        c.money -= price; emit('buy', { key, spot: i }); return true;
      }
      c.money -= price;
      if (key === 'up') { const i = c.levels.indexOf(Math.min(...c.levels.filter(l => l > 0))); c.levels[i]++; count('up'); emit('buy', { key, spot: i }); return true; }
      if (OWN[key]) c[key]++; else { c.room[key]++; if (POST[key]) hire(key); }
      emit('buy', { key }); return true;
    };

    // ——— Стрим и бонусы ———
    c.stream = () => {
      if (c.hype < 100 || c.streamLeft > 0 || c.over) return false;
      c.streamLen = STREAM + (c.studio >= 3 ? 15 : 0); c.streamLeft = c.streamLen; c.giftIn = 1.5; c.spawnIn = 0; c.stat.stream++; count('stream'); emit('stream'); checkGoal(); return true;
    };
    c.canStreamAd = () => c.tut >= 6 && c.streamLeft <= 0 && c.hype < 70 && c.t >= c.streamAdAt && c.left > 20 && !c.over;
    c.streamAd = () => { c.streamAdAt = c.t + STREAM_AD; c.hype = 100; return c.stream(); };
    c.canBoost = () => c.tut >= 6 && c.boost <= 0 && !c.over && c.guests.filter(q => q.trouble && q.trouble !== 'cheat').length >= 2;
    c.startBoost = () => { c.boost = BOOST; for (const q of [...c.guests]) if (q.trouble && q.trouble !== 'cheat') solve(q); emit('boost'); };
    c.doubleShift = () => { if (!c.over || c.stat.doubled) return 0; c.stat.doubled = true; gain(c.stat.earn); return c.stat.earn; };
    // Донаты появляются по кругу в пяти местах, чтобы не накрывать друг друга.
    const giftPlace = () => { c.giftSlot = ((c.giftSlot || 0) + 1) % 5; const [x, y] = [[2, 5], [4.6, 2.6], [3.4, 5.4], [5, 4.4], [1.9, 3.8]][c.giftSlot]; return { x: x + rnd() * .5, y: y + rnd() * .5 }; };
    c.tapGift = (id, auto = false) => {
      const i = c.gifts.findIndex(d => d.id === id); if (i < 0) return false;
      const d = c.gifts.splice(i, 1)[0]; earn(d.n); count('gift'); emit('gift', { x: d.x, y: d.y, z: d.z, n: d.n, auto }); checkGoal(); return true;
    };

    function leave(q, happy) {
      if (q.spot >= 0 && c.spots[q.spot].guest === q.id) c.spots[q.spot].guest = null;
      for (const l of allJobs()) for (let i = l.length; i--;) if (l[i].k !== 'build' && l[i].id === q.id) l.splice(i, 1);
      q.state = 'leave'; q.mood = happy ? 1 : -1; q.trouble = null;
      if (!happy) { c.stat.lost++; addHype(-8); emit('angry', { id: q.id }); }
    }
    function visit(q) {
      if (q.reg < 0) return;
      const n = c.album[q.reg] = (c.album[q.reg] || 0) + 1, step = VISITS.indexOf(n);
      if (step >= 0) { const prize = c.minutes([.3, 1, 3][step]); gain(prize); emit('album', { id: q.id, reg: q.reg, step: step + 1, n: prize }); }
    }
    const basePay = q => { const T = TYPES[q.type], l = c.levels[q.spot]; return T.pay * PAY[c.cur] * (1 + .4 * (l - 1)) * (l >= T.want ? 1 : .5) * (c.bar ? 1.15 : 1); };
    function finish(q) {
      const fit = c.levels[q.spot] >= TYPES[q.type].want, caught = q.trouble === 'cheat', spot = q.spot;
      const n = q.first ? 20 : Math.round(basePay(q) * (caught ? 2 : 1) + q.tip);
      c.spots[spot].cash += n; c.stat.serve++; count('serve');
      if (c.tut === 0) c.tut = 1;
      if (caught) { addHype(-12); emit('cheated', { spot }); } else if (fit) addHype(8);
      visit(q); leave(q, true); if (!fit) q.mood = 0;
      emit('paid', { spot, n, fit }); checkGoal();
    }
    function solve(q) {
      c.stat.fix++; count('fix');
      if (q.trouble === 'cheat') { // выгнали: штраф в кассу и хайп
        c.spots[q.spot].cash += Math.round(basePay(q) * .5); addHype(12); emit('kick', { id: q.id }); leave(q, true); q.mood = -1; checkGoal(); return;
      }
      const tip = Math.round((4 + 6 * q.troubleLeft / TROUBLE_WAIT) * PAY[c.cur] * (1 + .5 * c.tips)); q.tip += tip; q.trouble = null; q.mood = 1;
      if (c.tut === 4) c.tut = 5;
      addHype(5); emit('fixed', { id: q.id, n: tip }); checkGoal();
    }

    // Хозяин и помощники выполняют поручения одинаково.
    function act(o, jobs, speed, dt) {
      const job = jobs[0]; o.idle = 0;
      if (job.k === 'build') {
        const p = stand(job.id); if (!walk(o, p.x, p.y, speed, dt)) return;
        o.work += dt; if (o.work < .18) return;
        o.work = 0; jobs.shift(); const s = c.spots[job.id]; s.build++; emit('build', { spot: job.id, n: s.build });
        if (s.build >= BUILD) { s.build = -1; c.levels[job.id] = 1; if (c.tut === 3) { c.tut = 4; c.spawnIn = 0; } emit('ready', { spot: job.id }); }
        return;
      }
      const q = guest(job.id);
      if (!q || (job.k === 'help' && !q.trouble)) { jobs.shift(); o.work = 0; o.carry = false; return; }
      if (job.k === 'seat') {
        const low = q.y > 6.1; if (!walk(o, low ? q.x : q.x - .8, low ? q.y - .8 : Math.max(q.y, 1.4), speed, dt)) return;
        jobs.shift(); q.state = 'go'; if (q.wait > q.maxWait * .5) q.tip += Math.round(3 * PAY[c.cur] * (1 + .5 * c.tips));
        emit('seat', { id: q.id }); return;
      }
      if (q.trouble === 'drink' && !o.carry) {
        if (!walk(o, c.bar && o.role !== 'bar' ? 2.4 : api.HALL.fridge.x, api.HALL.fridge.y, speed, dt)) return;
        o.work += dt; if (o.work > .25) { o.work = 0; o.carry = true; emit('fridge'); }
        return;
      }
      const p = stand(q.spot); if (!walk(o, p.x, p.y, speed, dt)) return;
      o.work += dt; if (o.work < (q.trouble === 'freeze' ? .7 : .3)) return;
      o.work = 0; o.carry = false; jobs.shift(); solve(q);
    }
    function rest(o, p, after, speed, dt) { o.work = 0; o.carry = false; o.idle += dt; if (o.idle > after) walk(o, p.x, p.y, speed, dt); else o.vx = o.vy = 0; }
    function updateStaff(dt) {
      const speed = 3.3 * (1 + .22 * c.shoes);
      if (c.jobs.length) act(c.owner, c.jobs, speed, dt); else rest(c.owner, api.HALL.home, .9, speed * .6, dt);
      for (const w of c.staff) {
        if (!w.jobs.length) {
          if (w.role === 'admin') { const q = waiting().find(g => g.spot < 0 && g.age > 1.6), i = q ? c.bestSpot(q.type) : -1; if (i >= 0) assign(q, i, w.jobs); }
          else {
            const mine = w.role === 'bar' ? ['drink'] : ['freeze', 'sleep', 'mom'], q = c.guests.find(g => mine.includes(g.trouble) && TROUBLE_WAIT - g.troubleLeft > 2 && !taken('help', g.id));
            if (q) w.jobs.push({ k: 'help', id: q.id });
          }
        }
        if (w.jobs.length) act(w, w.jobs, 2.9, dt); else rest(w, post(w.role), .5, 2, dt);
      }
    }

    function updateGuest(q, dt) {
      q.age += dt;
      if (q.state === 'enter' || q.state === 'wait') {
        const Q = api.HALL.queue, p = Q[Math.max(0, Math.min(waiting().indexOf(q), Q.length - 1))], d = Math.hypot(p.x - q.x, p.y - q.y), step = 2.6 * dt;
        if (d <= step) { q.x = p.x; q.y = p.y; q.vx = q.vy = 0; q.state = 'wait'; } else { q.vx = (p.x - q.x) / d; q.vy = (p.y - q.y) / d; q.x += q.vx * step; q.y += q.vy * step; q.state = 'enter'; }
        if (q.spot < 0 && (q.wait -= dt) <= 0) leave(q, false); // пока к гостю идут, терпение не тратится
      } else if (q.state === 'go') {
        const p = api.seat(q.spot);
        if (walk(q, p.x, p.y, 2.9, dt)) {
          q.state = 'play'; emit('sit', { id: q.id }); if (q.type === 'star') { addHype(30); emit('starSit', { id: q.id }); }
          const teach = c.tut === 4 && !c.guests.some(g => g.trouble || g.troubleAt >= 0);
          if (teach || c.tut > 4 && c.boost <= 0 && rnd() < TYPES[q.type].trouble * (c.ac && q.type !== 'cheat' ? .65 : 1)) q.troubleAt = q.time * (c.tut === 4 ? .75 : .35 + rnd() * .5);
        }
      } else if (q.state === 'play') {
        if (q.trouble && q.trouble !== 'cheat') { if ((q.troubleLeft -= dt * (c.tut === 4 ? .3 : 1)) <= 0) leave(q, false); return; }
        q.left -= dt * (c.boost > 0 ? 1.6 : 1);
        if (q.troubleAt >= 0 && q.left <= q.troubleAt) {
          q.troubleAt = -1; q.troubleLeft = TROUBLE_WAIT; const r = rnd();
          q.trouble = c.tut === 4 || q.type === 'loud' ? 'freeze' : q.type === 'sleep' ? 'sleep' : q.type === 'cheat' ? 'cheat' : q.type === 'kid' && c.rooms.length > 1 && r < .45 ? 'mom' : r < .7 ? 'drink' : 'freeze';
          emit('trouble', { id: q.id, what: q.trouble });
        } else if (q.left <= 0) finish(q);
      } else if (walk(q, api.HALL.door.x, api.HALL.door.y, 2.9, dt)) q.gone = true;
    }

    c.update = dt => {
      if (c.over) return;
      c.t += dt; c.boost = Math.max(0, c.boost - dt);
      const idle = c.idle(); if (idle) gain(idle * dt);
      updateStaff(dt); for (const q of [...c.guests]) updateGuest(q, dt);
      c.guests = c.guests.filter(q => !q.gone);
      const hold = c.tut < 4 && c.guests.length > 0, crowd = waiting().length; // в обучении — по одному; не успевает — гости идут реже, а не копятся злыми
      if (!hold && (c.spawnIn -= dt * (crowd >= 3 ? .25 : crowd === 2 ? .6 : 1)) <= 0) {
        spawn(); const base = 9.5 / Math.pow(pcs(), .75) / (c.neon ? 1.15 : 1) / (c.boost > 0 ? 1.5 : 1);
        c.spawnIn = Math.max(1.6, (c.streamLeft > 0 ? base / 2.6 : base) * (.75 + rnd() * .5));
      }
      if (c.streamLeft > 0) {
        c.streamLeft -= dt; c.hype = Math.max(0, 100 * c.streamLeft / c.streamLen);
        if ((c.giftIn -= dt) <= 0) {
          const avg = (3 + 1.2 * c.levels.reduce((a, b) => a + b, 0)) * PAY[c.cur] * (c.studio >= 2 ? 1.5 : 1);
          c.gifts.push({ id: c.nextId++, ...giftPlace(), z: .4, n: Math.max(1, Math.round(avg * (.7 + rnd() * .8))), life: 4.5, age: 0 });
          c.giftIn = 1.1 + rnd() * .9; emit('chat');
        }
        if (c.streamLeft <= 0) { c.streamLeft = 0; c.hype = 0; emit('streamEnd'); }
      }
      const at = api.HALL.studio;
      for (const d of [...c.gifts]) {
        d.life -= dt; d.age += dt; d.z += dt * .32;
        if (c.studio && d.age > .9) { // ПК стримера притягивает донат и засчитывает его сам
          const k = Math.min(1, dt * 6); d.x += (at.x + .5 - d.x) * k; d.y += (at.y + .5 - d.y) * k; d.z += (1 - d.z) * k;
          if (d.age > 1.5) c.tapGift(d.id, true);
        }
      }
      c.gifts = c.gifts.filter(d => d.life > 0);
      if (c.tut >= 4) c.left -= dt; // время смены идёт только после обучения
      if (c.left <= 0 && c.streamLeft <= 0) {
        c.left = 0; for (let i = 0; i < c.spots.length; i++) c.collect(i);
        const all = c.stat.serve + c.stat.lost, share = all ? c.stat.serve / all : 0;
        c.stat.stars = share >= .88 ? 3 : share >= .65 ? 2 : 1; c.stars += c.stat.stars; c.over = true; emit('over');
      }
    };
    c.next = () => { if (!c.over) return false; c.shift++; if (c.tut < 6) c.tut = 6; c.startShift(); return true; };

    // ——— Возвращение: офлайн-доход, день, турнир ———
    c.offline = (time = Date.now()) => {
      const away = Math.min(OFFLINE_MAX, Math.max(0, (time - c.at) / 1000)), rate = c.rooms.reduce((s, _, r) => s + c.passive(r), 0) * .5; c.at = time;
      return away >= 120 ? Math.floor(away * rate) : 0;
    };
    c.checkDay = (time = Date.now()) => {
      const date = dayOf(time); if (c.day && c.day.date === date) return false;
      const streak = c.day && c.day.date === dayOf(time - 864e5) ? c.day.streak + 1 : 1, pool = Object.keys(QUESTS), quests = [];
      while (quests.length < 3) { const k = pool.splice(Math.floor(rnd() * pool.length), 1)[0]; quests.push({ k, n: QUESTS[k], got: 0, done: false }); }
      c.day = { date, streak, gift: false, quests }; return true;
    };
    c.giftPrize = () => c.minutes(1 + .5 * Math.min(7, c.day.streak)); c.questPrize = () => c.minutes(2.5);
    c.takeGift = () => { if (!c.day || c.day.gift) return 0; const n = c.giftPrize(); c.day.gift = true; gain(n); return n; };
    c.takeQuest = i => { const q = c.day && c.day.quests[i]; if (!q || q.done || q.got < q.n) return 0; const n = c.questPrize(); q.done = true; gain(n); return n; };
    c.claims = () => c.day ? c.day.quests.filter(q => !q.done && q.got >= q.n).length + (c.day.gift ? 0 : 1) : 0;
    c.canTour = () => c.rooms.length >= 2 && c.shift >= c.tourAt && c.streamLeft <= 0 && !c.over;
    c.tourWidth = () => Math.max(.13, Math.min(.36, .24 + .02 * (c.levels.reduce((a, b) => a + b, 0) / 4 - 2) - .008 * c.cups)); // сильнее ПК — шире зелёная зона
    c.tourPrize = win => c.minutes(win ? 3 : .7);
    c.tourEnd = win => { if (!c.canTour()) return 0; const n = c.tourPrize(win); c.tourAt = c.shift + 2; if (win) c.cups++; gain(n); return n; };
    return c;
  };
  return api;
})();
if (typeof module !== 'undefined') module.exports = Club;
