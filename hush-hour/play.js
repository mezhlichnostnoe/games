// Ход игры: ввод, меню, заказы, разведка, прокачка, ночь, подсказки и итоги.
(function () {
  'use strict';
  const $ = id => document.getElementById(id), body = document.body, Q = new URLSearchParams(location.search), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), { ORDERS, TOOLS, Scout } = window;

  // ---------- сохранение ----------
  const KEY = 'hush.v2', texts2 = a => (Array.isArray(a) ? [...new Set(a.filter(s => typeof s === 'string'))] : []), sane = n => (Number.isFinite(n) && n > 0 ? Math.round(n) : 0);
  function restore() {
    const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, s = read(KEY), old = s && s.v === 2 ? s : null, b = { v: 2, seen: [], cash: 0, up: {}, paint: 'teal', paints: ['teal'], done: {}, trophies: [], known: {}, mute: false, lang: null, pending: null };
    const o = old || read('hush.v1'); if (!o || typeof o !== 'object') return b; b.seen = texts2(o.seen); b.mute = !!o.mute; if (['ru', 'en'].includes(o.lang)) b.lang = o.lang; if (!old) return b; // из образца переходят только настройки и просмотренные подсказки
    b.cash = sane(o.cash); for (const k of TOOLS.names) { const n = TOOLS.level(o.up, k); if (n) b.up[k] = n; } b.paints = [...new Set(['teal', ...texts2(o.paints).filter(id => TOOLS.paints.some(p => p.id === id))])]; if (b.paints.includes(o.paint)) b.paint = o.paint; b.trophies = texts2(o.trophies);
    for (const id of ORDERS.ids) { const d = o.done && o.done[id]; if (d && typeof d === 'object') b.done[id] = { win: !!d.win, best: sane(d.best), marks: [0, 1, 2].map(i => !!(d.marks && d.marks[i])) }; const k = texts2(o.known && o.known[id]); if (k.length) b.known[id] = k; }
    if (o.pending && sane(o.pending.money)) b.pending = { id: String(o.pending.id), money: sane(o.pending.money), trophies: texts2(o.pending.trophies) }; return b;
  }
  // Играет только одна вкладка: иначе старая сотрёт деньги, заработанные в новой.
  const TAB = 'hush.tab', ME = Date.now().toString(36) + Math.random().toString(36).slice(2); let claimed = false, asleep = false;
  function claim() { try { localStorage.setItem(TAB, ME); claimed = localStorage.getItem(TAB) === ME; } catch { claimed = false; } } claim();
  const mine = () => { if (!claimed) return true; try { const v = localStorage.getItem(TAB); return v === null || v === ME; } catch { return true; } };
  function doze() { if (asleep) return; asleep = true; clearInput(); window.Sound.hold(true); $('otherT').textContent = L.tab; $('otherD').textContent = L.tabNote; $('otherB').textContent = L.here; $('other').classList.add('on'); }
  $('otherB').addEventListener('click', () => { claim(); location.reload(); }); addEventListener('storage', e => { if (e.key === TAB && !mine()) doze(); });
  const save = restore(), store = () => { if (asleep || !mine()) { doze(); return; } try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* без сохранения тоже играем */ } };
  // Добыча, которая уже в фургоне, не пропадает, даже если игру закрыли посреди ночи. Но если полиция уже вызвана, её спасает только отъезд: иначе от поимки уходили бы через меню.
  function bank() { const p = save.pending; if (!p) return 0; save.pending = null; save.cash += p.money; for (const k of p.trophies || []) if (!save.trophies.includes(k)) save.trophies.push(k); store(); return p.money; }

  // ---------- язык и числа ----------
  let lang = Q.get('lang') || save.lang || (typeof provider === 'object' && provider && provider.language) || (/^(ru|be|uk|kk)/i.test(navigator.language || '') ? 'ru' : 'en'); lang = lang === 'ru' ? 'ru' : 'en'; let L = window.TEXT[lang];
  const fill = (s, n) => s.replace('{n}', n), money = n => '$' + Math.round(n).toLocaleString('en-US').replace(/,/g, '\u00a0'), num = n => money(n).slice(1), places = n => { const w = L.places; return `${n} ${lang !== 'ru' ? w[n === 1 ? 0 : 1] : n === 1 ? w[0] : n < 5 ? w[1] : w[2]}`; };

  let sim, view, mode = 'menu', page = 'title', from = 'title', level = 0, order = ORDERS.houses[Q.get('house')] ? Q.get('house') : 'pond', used = true, touch = matchMedia('(pointer: coarse)').matches, lesson = null, paused = false, chart = false, hidden = false, slow = 0, icons = {}, shownMoney = 0, goalDone = false, endT = 0, target = null, last = 0, fading = null, plan = null, map = null;

  // ---------- ввод ----------
  const keys = {}, inp = { x: 0, z: 0, pace: 1, crouch: false, act: false, punch: false, aim: null }; let low = false, tapHit = 0, tapDash = 0, mouse = { x: innerWidth / 2, y: innerHeight / 2, down: false }, stick = null, padAct = false, padHit = false, brawl = false;
  const MOVE = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
  addEventListener('keydown', e => {
    if (asleep) return;
    if (e.code === 'Space' || e.code.startsWith('Arrow') || e.code === 'Tab') e.preventDefault(); if (e.repeat) return; setTouch(false); window.Sound.boot(); keys[e.code] = true;
    if (lesson) { if ((e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') && performance.now() - lesson.at > 350) endLesson(); return; }
    if (mode === 'menu' && !fading) { if (e.code === 'Enter' || e.code === 'Space') { if (document.activeElement) document.activeElement.blur(); if (page === 'title') $('go').click(); else if (page === 'scout') $('start').click(); } else if (e.code === 'Escape' && page !== 'title') back(); return; }
    if (chart && ['ArrowUp', 'KeyW', 'ArrowDown', 'KeyS'].includes(e.code)) { map.step(['ArrowUp', 'KeyW'].includes(e.code) ? 1 : -1); return; }
    if (mode !== 'play') return; if (e.code === 'Tab' || e.code === 'KeyM') { chartOn(!chart); return; } if (e.code === 'Escape' || e.code === 'KeyP') { if (chart) chartOn(false); else pause(!paused); return; } if (e.code === 'KeyC' || e.code === 'ControlLeft') { low = !low; } if (e.code === 'KeyF') tapHit = 1; if (e.code === 'Space') tapDash = 1;
  });
  addEventListener('keyup', e => { keys[e.code] = false; });
  const cv = $('c'); cv.addEventListener('contextmenu', e => e.preventDefault());
  function setTouch(v) { if (touch === v && body.classList.contains('touch') === v) return; touch = v; body.classList.toggle('touch', v); keyHelp(); if (sim && mode === 'play') hud(true); }
  cv.addEventListener('pointerdown', e => {
    window.Sound.boot(); if (mode === 'menu' && view.base.hitCat(e.clientX, e.clientY)) window.Sound.play('meow');
    if (e.pointerType === 'mouse') { setTouch(false); mouse.x = e.clientX; mouse.y = e.clientY; if (e.button === 0) { mouse.down = true; tapHit = 1; } return; }
    setTouch(true); if (mode !== 'play' || stick) return; stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; const s = $('stick'); s.style.left = e.clientX - 58 + 'px'; s.style.top = e.clientY - 58 + 'px'; s.classList.add('on'); try { cv.setPointerCapture(e.pointerId); } catch { /* палец уже поднят */ }
  });
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mouse.x = e.clientX; mouse.y = e.clientY; return; } if (stick && e.pointerId === stick.id) { let dx = e.clientX - stick.x, dy = e.clientY - stick.y; const d = Math.hypot(dx, dy), m = 52; if (d > m) { dx *= m / d; dy *= m / d; } stick.dx = dx / m; stick.dy = dy / m; $('stick').firstElementChild.style.transform = `translate(${dx}px,${dy}px)`; } });
  const lift = e => { if (e.pointerType === 'mouse') { mouse.down = false; return; } if (stick && e.pointerId === stick.id) { stick = null; $('stick').classList.remove('on'); $('stick').firstElementChild.style.transform = ''; } }; addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
  const hold = (id, on, off) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); window.Sound.boot(); on(); b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch { /* без захвата */ } }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { if (off) { off(); b.classList.remove('on'); } }); };
  hold('bAct', () => { padAct = true; }, () => { padAct = false; }); hold('bHit', () => { padHit = true; tapHit = 1; }, () => { padHit = false; }); hold('bLow', () => { if (brawl) tapDash = 1; else low = !low; });
  function clearInput() { for (const k in keys) keys[k] = false; mouse.down = false; padAct = padHit = false; tapHit = tapDash = 0; stick = null; $('stick').classList.remove('on'); }
  function read() {
    let x = 0, z = 0; for (const k in MOVE) if (keys[k]) { x += MOVE[k][0]; z += MOVE[k][1]; } let run = keys.ShiftLeft || keys.ShiftRight; const d = Math.hypot(x, z); if (d) { x /= d; z /= d; }
    if (stick) { const m = Math.hypot(stick.dx, stick.dy); if (m > 0.18) { x = stick.dx / m; z = stick.dy / m; run = m > 0.93; } }
    if (run && (x || z)) low = false; inp.x = x; inp.z = z; inp.crouch = low; inp.pace = low ? 0 : run ? 2 : 1; inp.act = !!(keys.KeyE || keys.Enter || padAct); inp.punch = tapHit > 0 || mouse.down || padHit || !!keys.KeyF; inp.dash = tapDash > 0; inp.aim = touch || !view ? null : view.aim(mouse.x, mouse.y); $('bLow').classList.toggle('on', low); return inp;
  }

  // ---------- подсказки с остановкой ----------
  let rest = 0; // несрочные подсказки не идут одна за другой
  function teach(id, at, n) {
    if (save.seen.includes(id) || lesson || mode !== 'play' || Q.has('nohelp')) return false; const t = L.teach[id]; lesson = { id, at: performance.now(), pos: at }; save.seen.push(id); store(); clearInput();
    $('tT').textContent = t[0]; $('tD').textContent = id === 'dash' && touch ? L.teach.dashTouch : n === undefined ? t[1] : fill(t[1], n); $('near').classList.toggle('lit', id === 'loud'); $('teach').classList.toggle('low', id === 'loud'); $('tOk').innerHTML = `${L.ok}<small>${L.okKey}</small>`; $('teach').classList.add('on'); window.Sound.play('card'); return true;
  }
  // Очередь несрочных подсказок: между ними всегда есть время поиграть.
  const soft = [], later = (id, at, n) => { if (!save.seen.includes(id) && !soft.some(s => s.id === id)) soft.push({ id, at, n }); };
  // Какая карточка объясняет устройство. У двери без ключа своя: ключа в доме нет, но есть другой вход.
  const cardOf = g => g.q && ['cam', 'motion'].includes(g.kind) ? g.kind : g.kind === 'sensor' ? 'sensor' : g.kind === 'flood' ? 'flood' : g.kind === 'shutter' ? 'shutter' : g.kind === 'safe' ? 'safe' : g.kind !== 'lock' || sim.within(g.d) ? null : sim.loot.some(l => l.opens === g.d.id) ? 'lock' : 'other';
  const liftTime = () => String(Math.round(sim.k.lift * 10) / 10).replace('.', lang === 'ru' ? ',' : '.');
  const keyring = () => $('bag').classList.toggle('key', [...sim.ring].some(id => sim.door(id).lock) || sim.key && sim.plan.doors.some(d => d.outer && d.lock)); // ключ виден у мешка, пока есть что им открыть
  function endLesson() { if (!lesson) return; const id = lesson.id; lesson = null; rest = 4; $('near').classList.remove('lit'); $('teach').classList.remove('on'); $('halo').classList.remove('on'); window.Sound.play('ui'); clearInput(); if (id === 'dash') tapDash = 1; last = performance.now(); } // первый рывок получается сразу
  $('tOk').addEventListener('click', endLesson);
  // Подсказки про то, что игрок впервые увидел своими глазами.
  function notices(dt) {
    if (sim.alarm >= 14) later('loud'); if (rest > 0) { rest -= dt; return; } if (sim.beep || sim.trap || sim.folk.some(f => ['chase', 'call', 'dial', 'radio'].includes(f.state))) return; const near = k => sim.folk.findIndex((f, i) => k(f) && view.folk[i].shown && view.folk[i].fade > 0.8); let i;
    if (sim.wasIn && !save.seen.includes('cone')) { i = sim.folk.findIndex((f, k) => view.cones[k].visible && f.kind !== 'rocker' && f.kind !== 'streamer' && ['walk', 'home', 'sofa', 'check', 'look', 'idle'].includes(f.state) && view.folk[k].fade > 0.8); if (i >= 0) { const f = sim.folk[i]; teach('cone', { x: f.x, y: 1, z: f.z }); return; } }
    for (const [id, ...st] of [['dreamer', 'dream'], ['rocker', 'sofa'], ['chef', 'sofa'], ['coach', 'sofa'], ['streamer', 'sofa'], ['magician', 'walk', 'home', 'idle', 'sofa'], ['butler', 'walk', 'home', 'idle', 'sofa'], ['guard', 'walk', 'home', 'idle', 'sofa']]) if (!save.seen.includes(id)) { i = near(f => f.kind === id && st.includes(f.state)); if (i >= 0) { const f = sim.folk[i]; teach(id, { x: f.x, y: 1, z: f.z }); return; } }
    if (soft.length && soft[0].id === 'noise') { soft.shift(); teach('noise', { x: sim.p.x, y: 0, z: sim.p.z }); return; }
    const ins = sim.plan.inside(sim.p.x, sim.p.z); if (ins || view.reveal > 0.6) { let g = null, m = ins ? 4.5 : 2.1; for (const q of sim.gear) { if (['flood', 'shutter'].includes(q.kind)) continue; const id = cardOf(q), d = Math.hypot(q.x - sim.p.x, q.z - sim.p.z); if (id && d < m && sim.known.has(q.id) && !save.seen.includes(id) && (q.kind === 'safe' ? !sim.vault.open : q.d ? q.d.lock && !sim.ring.has(q.d.id) : q.q ? sim.live(q.q) : sim.armed(q.w) && !q.w.open) && sim.plan.clear(sim.p.x, sim.p.z, q.x, q.z, 1.6, 2.2)) { g = q; m = d; } } if (g && teach(cardOf(g), { x: g.x, y: 1.3, z: g.z }, g.w ? window.RULES.beep.wait : g.kind === 'cam' ? window.RULES.cam.warn : undefined)) return; }
    if (sim.wasIn && !save.seen.includes('stairs')) for (const s of sim.house.stairs) { const f = sim.plan.regOf(sim.p.x), x = (s.r[0] + s.r[2]) / 2 + sim.plan.regs[f].dx, z = f === s.lo ? s.r[3] + 0.3 : s.r[1] - 0.3; if ((f === s.lo || f === s.hi) && Math.hypot(x - sim.p.x, z - sim.p.z) < 4 && sim.plan.clear(sim.p.x, sim.p.z, x, z, 1.6, 1.6) && teach('stairs', { x, y: 0.9, z })) return; }
    if (!ins && sim.power && !save.seen.includes('flood')) for (const q of sim.floods) if (Math.hypot(q.x - sim.p.x, q.z - sim.p.z) < q.r + 1.5 && teach('flood', { x: q.x, y: 2.3, z: q.z })) return;
    if (!ins && sim.power && !sim.shut && !save.seen.includes('shutter')) { const q = sim.gear.find(g => g.kind === 'shutter'); if (q && Math.hypot(q.x - sim.p.x, q.z - sim.p.z) < 5 && teach('shutter', { x: q.x, y: 2.3, z: q.z }, liftTime())) return; }
    const w = sim.wish; if (w && w.seen && !w.taken && !save.seen.includes('wish')) { teach('wish', { x: w.x, y: w.y + 0.4, z: w.z }, num(sim.wishPay)); return; }
    const s = soft.shift(); if (s) teach(s.id, s.at === 'me' ? { x: sim.p.x, y: 0, z: sim.p.z } : s.at, s.n);
  }

  // ---------- метки в мире ----------
  const marks = $('marks'), pool = [], says = [], pays = [];
  const put = (el, p, dy = 0, ax = 50) => { el.style.transform = `translate(${p.x.toFixed(1)}px,${(p.y + dy).toFixed(1)}px) translate(-${ax}%,-100%)`; };
  function say(who, text, kind = '', len = 1.7, about = null) { for (const s of says.filter(s => s.who === who)) { s.el.remove(); says.splice(says.indexOf(s), 1); } const el = document.createElement('div'); el.className = 'say ' + kind; el.textContent = text; el.style.visibility = 'hidden'; marks.append(el); says.push({ who, el, t: len, about }); }
  function pay(text, pos) { for (const s of pays) if (Math.hypot(s.pos.x - pos.x, s.pos.z - pos.z) < 1.6) s.to += 25; const el = document.createElement('div'); el.className = 'pay'; el.textContent = text; marks.append(el); pays.push({ el, pos, t: 0, up: 0, to: 0 }); } // новая сумма поднимает прежние, чтобы не налезали
  function clearMarks() { marks.textContent = ''; pool.length = says.length = pays.length = 0; bell = null; }
  const cut = (v, max) => clamp(v, 60, max - 60); let bell = null, lay = { top: 120, zones: [], bars: [] }, laid = ''; let tip = null; // верх подсказки действия: реплика вора встаёт над ней
  function drawMarks(dt) {
    sim.folk.forEach((f, i) => {
      const m = pool[i] || (pool[i] = (() => { const el = document.createElement('div'); el.className = 'mark'; el.innerHTML = '<div class="q"><span></span></div><div class="hp"><i></i></div><div class="z">z z z</div>'; marks.append(el); return { el, q: el.children[0], n: el.children[0].firstChild, hp: el.children[1], z: el.children[2] }; })());
      const A = view.folk[i], h = A.head(), sleep = f.state === 'sleep' || f.state === 'dream', vis = A.shown && A.fade > 0.3, heard = sleep && f.hear > 0.12, fightHp = f.hp < f.f.hp && f.state !== 'ko'; let q = '', c = '#ffb547', p = 0;
      if (f.state === 'ko') { q = Math.ceil(f.ko); p = f.ko / f.koMax; c = '#7fb2ff'; } else if (f.state === 'chase') { q = '!'; p = 1; c = '#ff5a4a'; } else if (['call', 'dial', 'radio', 'neighbor'].includes(f.state)) { q = '☎'; p = f.state === 'dial' ? f.t / 3.6 : f.state === 'radio' ? f.t / window.RULES.radio : 1; c = '#ff5a4a'; } else if (f.sus > 0.05) { q = '!'; p = f.sus; c = f.sus > 0.6 ? '#ff5a4a' : '#ffb547'; } else if (['check', 'look', 'wake'].includes(f.state) && f.why !== null || heard) { q = '?'; p = sleep ? f.hear : 1; }
      const show = (vis || heard && view.reveal > 0.5) && (q !== '' || sleep || fightHp) && mode === 'play'; m.el.classList.toggle('on', show); m.at = null; if (!show) return;
      m.q.style.display = q !== '' ? '' : 'none'; if (m.last !== q) { m.n.textContent = q; m.last = q; } m.q.style.setProperty('--p', Math.round(p * 100) + '%'); m.q.style.setProperty('--c', c); m.z.style.display = sleep && q === '' ? '' : 'none'; m.hp.style.display = fightHp ? '' : 'none'; if (fightHp) m.hp.firstChild.style.width = clamp(f.hp / f.f.hp * 100, 0, 100) + '%';
      m.at = view.project(h.x, h.y + (f.state === 'ko' ? 0.75 : 0.38), h.z); put(m.el, m.at);
    });
    // отсчёт датчика висит прямо у окна и не занимает место отсчёта полиции
    const Z = !(sim.beep && !sim.beep.howl) && sim.trap, B = sim.beep && !sim.beep.howl ? sim.beep : Z ? { w: Z, t: Z.warn, all: window.RULES.cam.warn } : null; if (!B && bell) { bell.remove(); bell = null; } if (B) {
      if (!bell) { bell = document.createElement('div'); bell.className = 'mark on bell'; bell.innerHTML = '<div class="q"><span></span></div>'; marks.append(bell); } const q = view.project(B.w.x, 2.1, B.w.z), x0 = cut(q.x, innerWidth), y0 = clamp(q.y, lay.top, innerHeight - 20), box = [...lay.zones, ...lay.bars, ...(tip ? [{ left: tip.x - tip.w + 8, right: tip.x + tip.w - 8, top: tip.y, bottom: tip.b }] : []), ...pool.filter(m => m.at).map(m => ({ left: m.at.x - 22, right: m.at.x + 22, top: m.at.y - 44, bottom: m.at.y }))];
      // кольцо ищет свободное место: у окна, над подсказкой, сбоку от неё, ниже; прежнее место в приоритете, чтобы не прыгало
      const spots = [[x0, y0], ...(tip ? [[x0, tip.y - 4], [tip.x + tip.w + 26, tip.b], [tip.x - tip.w - 26, tip.b], [x0, tip.b + 66]] : [[x0, y0], [x0 + 84, y0], [x0 - 84, y0], [x0, y0 + 70]])], free = ([a, b]) => a > 32 && a < innerWidth - 32 && b > 62 && b < innerHeight - 6 && !box.some(z => a + 31 > z.left && a - 31 < z.right && b + 3 > z.top && b - 59 < z.bottom); if (!(spots[bell.at] && free(spots[bell.at]))) bell.at = Math.max(0, spots.findIndex(free)); const [x, y] = spots[bell.at]; if (tip && Math.abs(tip.x - x) < tip.w + 30 && y <= tip.y) tip.y = y - 54;
      bell.firstChild.style.setProperty('--p', Math.round(B.t / (B.all || window.RULES.beep.wait) * 100) + '%'); bell.firstChild.firstChild.textContent = Math.max(0, Math.ceil(B.t)); put(bell, { x, y });
    }
    for (let i = says.length - 1; i >= 0; i--) { const s = says[i]; s.t -= dt; const A = s.who === 'me' ? view.me : view.folk[s.who.id], o = A.head(), p = view.project(o.x, o.y + (s.who === 'me' ? 0.45 : 0.95), o.z); if (!s.w) { s.w = s.el.offsetWidth / 2 + 8; s.el.style.visibility = ''; } const x = clamp(p.x, s.w, innerWidth - s.w); put(s.el, { x, y: clamp(s.who === 'me' && tip && Math.abs(tip.x - x) < tip.w + s.w && p.y > tip.y - 6 && p.y < tip.b + 40 ? tip.y - 6 : p.y, lay.top - 16, innerHeight - 10) }); s.el.style.opacity = clamp(s.t * 4, 0, 1); if (s.t <= 0) { s.el.remove(); says.splice(i, 1); } }
    for (let i = pays.length - 1; i >= 0; i--) { const s = pays[i]; s.t += dt; s.up += (s.to - s.up) * Math.min(1, dt * 14); const q = view.project(s.pos.x, 2.4 + s.t * 1.1, s.pos.z); put(s.el, { x: cut(q.x, innerWidth), y: q.y - s.up }); s.el.style.opacity = clamp((1.1 - s.t) * 3, 0, 1); if (s.t > 1.1) { s.el.remove(); pays.splice(i, 1); } }
  }

  // ---------- панели ----------
  let sig = '', wsig = ''; const FLEE = ['lift', 'climb', 'shutwin', 'unlatch', 'unbolt', 'leave', 'hide'];
  // Где сейчас стоят панели: отсчёт полиции встаёт под целью, а подсказки и стрелка их обходят.
  function measure() { const g = $('goal'), c = $('cop'); g.style.maxWidth = innerWidth <= 760 && innerHeight > innerWidth ? innerWidth - $('cash').getBoundingClientRect().right - 20 + 'px' : ''; $('bag').style.top = touch ? $('cash').getBoundingClientRect().bottom + 8 + 'px' : ''; c.style.top = g.offsetTop + g.offsetHeight + 8 + 'px'; const b = (sim.police ? c : g).getBoundingClientRect().bottom; lay = { top: Math.max(120, b + 58), zones: ['cash', 'bag', ...(touch ? ['pad'] : [])].map(id => $(id).getBoundingClientRect()), bars: [g, ...(sim.police ? [c] : [])].map(q => q.getBoundingClientRect()) }; }
  function hud(force) {
    const p = sim.p, tgt = sim.target, K = sim.k; if (shownMoney !== sim.money) { shownMoney = Math.abs(sim.money - shownMoney) < 8 ? sim.money : shownMoney + (sim.money - shownMoney) * 0.22; $('money').textContent = money(shownMoney); $('cashBar').style.width = Math.min(100, shownMoney / tgt * 100) + '%'; }
    $('nearBar').style.width = sim.alarm.toFixed(0) + '%'; $('near').classList.toggle('hot', sim.alarm >= window.RULES.near.warn); $('near').classList.toggle('off', !!(sim.police && sim.police.near));
    const s = p.bag.map(l => l.id).join() + '|' + p.hp + '|' + sim.used; if (s !== sig || force) {
      sig = s; $('slots').innerHTML = p.bag.filter(l => l.size).map(l => `<span class="on w${l.size}"><img src="${icons[l.k] || ''}" alt=""></span>`).join('') + '<span></span>'.repeat(Math.max(0, K.bag - sim.used)); $('bagT').textContent = `${L.bag} ${sim.used}/${K.bag}`; $('bag').classList.toggle('full', sim.used >= K.bag);
      $('hp').innerHTML = Array.from({ length: K.hearts }, (_, i) => `<i class="${i < p.hp ? '' : 'no'}"></i>`).join(''); $('hp').classList.toggle('ok', p.hp >= K.hearts);
    }
    const w = sim.wish, got = w && sim.cargo.includes(w), ws = w ? w.id + (got ? 'ok' : '') : ''; if (ws !== wsig || force) { wsig = ws; $('want').style.display = w ? '' : 'none'; if (w) { $('want').classList.toggle('ok', got); $('wantI').src = icons[w.k] || ''; $('wantT').textContent = L.loot[w.k]; $('wantP').textContent = (got ? '✓ ' : '') + '+' + money(sim.wishPay); } }
    const foe = sim.folk.find(f => f.state === 'chase'), ring = sim.folk.find(f => ['call', 'dial', 'radio'].includes(f.state)), G = L.goals, B = sim.beep, Z = sim.trap; if (brawl !== !!foe || force) { brawl = !!foe; $('bLow').textContent = brawl ? L.btn.dash : L.btn.crouch; } let g, hot = false;
    if (p.hidden) g = G.hidden; else if (B) { g = B.howl ? G.howl : B.out !== sim.plan.inside(p.x, p.z) ? (B.out ? G.beepin : G.beepout) : G.beep; hot = true; } else if (Z && !foe) { g = Z.type === 'cam' ? G.cam : G.motion; hot = true; } else if (foe) { g = G.fight; hot = true; } else if (ring && !sim.police) { g = ring.state === 'radio' ? G.radio : G.flee; hot = true; } else if (sim.shut && sim.shut.down && sim.plan.inside(p.x, p.z) && sim.exits.every(o => o.small || sim.barred(o))) { g = G.lift; hot = true; } else if (sim.police) { g = G.run; hot = true; } else if (sim.used >= K.bag) g = G.full; else if (sim.money >= tgt && !p.bag.length) g = G.more; else if (!sim.wasIn) g = G.in; else if (p.bag.length > 1) g = G.carry; else g = G.loot;
    const el = $('goal'), cop = $('cop'), P = sim.police; if (el.textContent !== g) el.textContent = g; el.classList.toggle('hot', hot); cop.classList.toggle('on', !!P); cop.classList.toggle('near', !!P && P.t < 12); if (P) $('copN').textContent = Math.max(0, Math.ceil(P.t));
    const key = g + !!P + innerWidth + 'x' + innerHeight + touch + sig + wsig; if (key !== laid || force) { laid = key; measure(); }
    // подсказка действия
    tip = null; const pr = $('prompt'), t = target, can = t && !(p.down > 0) && !p.climb && !p.hidden && !lesson && (!foe || FLEE.includes(t.kind)); pr.classList.toggle('on', !!(can || p.hidden && !lesson)); if (can || p.hidden) {
      let a, b = '', off = false, hotly = false; if (p.hidden) a = L.out; else if (t.l && t.kind === 'take') { a = L.loot[t.l.k]; b = t.l.cost ? `${money(t.l.cost)} · ${places(t.l.size)}` : ''; if (!t.off && sim.claim(t.l)) { b += ' · ' + (t.l.dear && !sim.police ? L.dearCop : L.dear); hotly = !!t.l.dear && !sim.police; } if (t.off) { b = fill(L.full, places(t.l.size)); off = true; } } else { a = L.act[t.kind === 'climb' && sim.plan.inside(p.x, p.z) ? 'climbout' : t.kind === 'jam' && t.q && t.q.type === 'cam' ? 'jamcam' : t.kind]; if (t.l && t.off) { b = fill(L.full, places(t.l.size)); off = true; } else if (t.kind === 'safe') b = fill(L.code, sim.vault.need.join('-')); else if (t.kind === 'crack') b = sim.vault.hot > 0 ? L.dialNow : L.dial; else if (t.danger) b = L.danger; else if (t.kind === 'lift') b = fill(L.secs, Math.max(0, t.time * t.o.sh.k).toFixed(1).replace('.', lang === 'ru' ? ',' : '.')); else if (t.kind === 'jam') b = fill(L.jamsLeft, sim.jams); }
      if (pr.dataset.a !== a + b) { pr.dataset.a = a + b; $('pText').textContent = a; $('pSub').textContent = b; $('pSub').style.display = b ? '' : 'none'; } pr.classList.toggle('off', off); pr.classList.toggle('risk', !!(can && t.danger) || hotly); const crack = !!(can && t.kind === 'crack'); pr.classList.toggle('crack', crack); if (crack) { const V = sim.vault; pr.classList.toggle('hot', V.hot > 0); $('dialG').setAttribute('transform', `rotate(${(-V.pos * 36).toFixed(1)})`); [...$('dialN').children].forEach((e, i) => { const d = i < V.at ? String(V.need[i]) : ''; if (e.textContent !== d) e.textContent = d; e.className = i < V.at ? 'on' : i === V.at ? 'now' : ''; }); } $('pKey').textContent = touch ? '●' : 'E'; pr.style.setProperty('--p', p.act ? Math.round(p.act.t / p.act.goal.time * 100) + '%' : '0%');
      const q = p.hidden ? view.project(p.x, 2.3, p.z) : view.project(t.x, (t.y || 0.5) + 0.65, t.z), w2 = pr.offsetWidth / 2 + 8, px = clamp(q.x, w2, innerWidth - w2), py = clamp(q.y, lay.top, innerHeight - 12); tip = { x: px, y: py - 50, w: w2, b: py }; pr.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px) translate(-50%,-100%)`;
    }
    $('bAct').classList.toggle('can', !!(can && !t.off || p.hidden));
    // стрелка: с добычей к кузову, а когда пора уезжать — к кабине. Если место уже на экране, метка висит над ним
    const V = sim.house.truck, has = p.bag.length > 0, floor = sim.plan.regOf(p.x), st = floor && sim.house.stairs.find(s => s.lo === floor || s.hi === floor), D = st ? { x: (st.r[0] + st.r[2]) / 2 + sim.plan.regs[floor].dx, z: st.hi === floor ? st.r[1] - 0.3 : st.r[3] + 0.3 } : has ? V.drop : V.cab, q = view.project(D.x, st || has ? 1.1 : 2.2, D.z), off = q.x < 40 || q.x > innerWidth - 40 || q.y < 60 || q.y > innerHeight - 40, ready = P || sim.money >= tgt, y = $('way'), show = !lesson && !p.hidden && (off ? has || ready : st ? (has || ready) && (P || sim.stat.trips === 0) && !sim.plan.onStairs(p.x, p.z) : has ? sim.stat.trips === 0 : ready && !(target && target.kind === 'leave')); y.classList.toggle('on', !!show);
    if (show) {
      const text = st ? L.toStairs : off ? (has ? L.toTruck : L.toCab) : has ? L.unload : L.cab; if ($('wayT').textContent !== text) $('wayT').textContent = text; let X = q.x, Y = Math.max(q.y, lay.top - 20), turn = Math.PI;
      if (off) { const cx = innerWidth / 2, cy = innerHeight / 2, dx = q.x - cx, dy = q.y - cy, k = Math.min((cx - 74) / Math.abs(dx || 1), (cy - (touch ? 50 : 60)) / Math.abs(dy || 1)); X = cx + dx * k; Y = cy + dy * k; turn = Math.atan2(dx, -dy); for (const z of lay.zones) if (X > z.left - 66 && X < z.right + 66 && Y > z.top - 26 && Y < z.bottom + 26) Y = z.top + z.bottom > innerHeight ? z.top - 26 : z.bottom + 26; }
      y.style.transform = `translate(${X.toFixed(0)}px,${Y.toFixed(0)}px) translate(-50%,-50%)`; y.firstElementChild.style.transform = `rotate(${turn}rad)`;
    }
  }

  // ---------- события ночи ----------
  const near = e => clamp(1.15 - (e.x === undefined ? 0 : sim.plan.dist(e.x, e.z, sim.p.x, sim.p.z)) / 14, 0, 1); // с другого этажа слышно глуше
  function on(e) {
    const S = window.Sound, v = e.f && e.x === undefined ? near(e.f) : near(e), p = sim.p, V = view, f = e.f;
    switch (e.type) {
      case 'step': if (!e.me) e.pan = clamp((V.at3(e.x, 0, e.z).x - V.me.wx) / 9, -0.8, 0.8); S.play('step', e.me ? 1 : v * 0.8, e); if (!e.me) { const P = sim.plan, a = P.regOf(e.x), b = P.regOf(p.x); if (a === b) V.ring(e.x, e.z, e.r, 0xffc27a, 0.75, 0.75); else if (v > 0.3) V.ring(e.x - P.regs[a].dx + P.regs[b].dx, e.z, e.r * 0.8, 0x7fa8ff, 0.8, 0.8); if (f.f.locks && e.pace === 1 && (f.keys = (f.keys || 0) + 1) % 3 === 0) S.play('jingle', v); } else if (e.pace === 2) V.burst(p.x, 0.06, p.z, 2, 0x8894a8, 0.7, 0.05, 0.8, 0.35); break;
      case 'creak': S.play('creak'); if (sim.creaked === undefined || sim.creaked < 1) say('me', L.say.creak, 'me', 2.2); V.ring(p.x, p.z, 4.8, 0xff9a3c, 0.8, 1); V.burst(p.x, 0.1, p.z, 5, 0xd29a5c, 1, 0.05, 1.4, 0.4); break;
      case 'door': S.play('door', v, e); if (e.speed > 4) V.shake = Math.max(V.shake, 0.35); break;
      case 'shut': S.play('shut', v); break; case 'dash': S.play('dash'); V.burst(e.x, 0.1, e.z, 8, 0x9fe8dc, 1.6, 0.06, 1.2, 0.4); break;
      case 'perfect': S.play('perfect'); slow = 0.75; V.ring(p.x, p.z, 2.2, 0x4fd8c8, 0.5, 0.55); pay(L.say.perfect, { x: p.x, z: p.z }); break;
      case 'clue': say(f, e.cop ? L.say[e.kind === 'safe' ? 'safeCop' : e.l && COPS[e.l.k] || 'mineCop'] : e.last ? L.say.robbed : L.say[e.kind === 'mine' && MINE[e.l && e.l.k] || e.kind], '', e.cop ? 3 : 2.2); S.play('huh', Math.max(0.5, v)); V.ring(f.x, f.z, 1.6, 0xffb547, 0.8, 1); break; case 'neighbors': S.play('wake'); say('me', L.say.neighbors, 'me', 2.4); break;
      case 'enter': sim.wasIn = true; later('noise', 'me'); break;
      case 'take': S.play('take'); V.burst(e.l.x, e.l.y + 0.2, e.l.z, 8, 0xffd36b, 1.3, 0.05, 1.8, 0.5); if (e.l.trophy) say('me', L.say.trophy, 'me', 2.2); else if (e.l === sim.wish) say('me', L.say.wish, 'me', 2); if (sim.stat.trips === 0) later('bag', null, sim.k.bag); if (sim.used >= sim.k.bag) say('me', L.say.full, 'me'); break;
      case 'sold': if (!paid && !sim.police) { save.pending = { id: sim.house.id, money: sim.money, trophies: sim.cargo.filter(l => l.trophy).map(l => l.k) }; store(); } if (e.l === sim.wish) say('me', L.say.wishin, 'me', 2.6); V.fling(e.l, at => { S.play('sold', 1, { n: sim.cargo.length }); pay('+' + money(e.l.cost), at); V.burst(at.x, 1, at.z, 7, 0xffd36b, 1.6, 0.06, 2.2, 0.5); $('cash').classList.remove('pop'); void $('cash').offsetWidth; $('cash').classList.add('pop'); }); if (!goalDone && sim.money >= sim.target) { goalDone = true; $('cash').classList.add('done'); setTimeout(() => S.play('goal'), 420); } break;
      case 'unlock': case 'window': case 'climb': case 'land': case 'work': case 'swish': case 'nokey': case 'up': case 'heal': case 'hide': S.play(e.kind === 'lift' ? 'shutlift' : e.type, f ? v : 1); if (e.type === 'unlock') { if (!f && e.d.inner && sim.folk.some(o => o.f.locks && o.state !== 'ko')) later('keeper', { x: e.d.x, y: 1.2, z: e.d.z }); keyring(); for (const s of says) if (s.about && s.about === e.d) s.t = 0; } if (e.type === 'nokey') say('me', L.say.nokey, 'me', 1); if (e.type === 'climb') V.shake = 0; break;
      case 'rattle': S.play('rattle', v); if (view.folk[f.id].shown && (f.said = (f.said || 0) + 1) < 3) say(f, L.say.rattle, '', 1.8); if (v > 0.35) later('keeper', { x: e.x, y: 1.2, z: e.z }); break;
      case 'relock': S.play('relock', v); keyring(); if (sim.within(e.d)) say('me', L.say.relock, 'me', 2.6); break;
      case 'note': S.play('key'); say('me', fill(L.say.note, sim.vault.need.join('-')), 'me', 3.4); V.burst(e.l.x, e.l.y + 0.2, e.l.z, 10, 0xffe063, 1.4, 0.05, 2, 0.5); break;
      case 'dialtick': S.play(e.hit ? 'dialhit' : 'dialtick'); if (e.hit) V.burst(sim.vault.x, 0.8, sim.vault.z, 5, 0x5ff0b8, 1.1, 0.045, 1.6, 0.4); break; case 'dialset': S.play('dialset'); V.burst(sim.vault.x, 0.8, sim.vault.z, 10, 0x5ff0b8, 1.6, 0.05, 2, 0.5); break; case 'dialmiss': S.play('dialmiss'); V.ring(p.x, p.z, 2.6, 0xff9a3c, 0.6, 0.9); break;
      case 'safeopen': S.play('safeopen'); say('me', L.say.safeopen, 'me', 1.8); V.burst(e.x, 0.6, e.z, 22, 0xffd36b, 2.2, 0.06, 2.4, 0.7); break;
      case 'key': S.play('key'); keyring(); say('me', L.say.key, 'me', 2); break; case 'roomkey': S.play('key'); keyring(); say('me', fill(sim.door(e.l.opens).lock ? L.say.roomkey : L.say.keylate, L.rooms[sim.door(e.l.opens).inner]), 'me', 2.6); V.burst(e.l.x, e.l.y + 0.2, e.l.z, 10, 0xffd36b, 1.4, 0.05, 2, 0.5); break; case 'wire': S.play('wire'); say('me', L.say.wireok, 'me', 2); break; case 'power': S.play('power', 1, e); if (!e.on) { const B = sim.house.boxes.power, a = B.a * Math.PI / 2; V.burst(B.x + Math.sin(a) * 0.2, 1.4, B.z + Math.cos(a) * 0.2, 14, 0xfff08a, 2.4, 0.05, 2, 0.5); } break;
      case 'spot': { const g = e.g, card = cardOf(g); if (g.d && sim.ring.has(g.d.id)) { say('me', L.say.spotkey, 'me', 2, g.d); break; } if (g.d && sim.within(g.d)) { say('me', L.say.spotin, 'me', 2, g.d); break; } if (card && !save.seen.includes(card) && !Q.has('nohelp')) break; const n = sim.spots = sim.spots || {}; if (n[g.kind] || sim.beep || sim.trap || sim.police || sim.shut && sim.shut.on) break; n[g.kind] = 1; S.play('spot'); say('me', L.say['spot' + g.kind], 'me', 2, g.d); break; }
      case 'beep': if (e.q) { S.play(e.q.type === 'cam' ? 'cambeep' : 'motbeep', 1, e); V.ring(e.x, e.z, 1.7, 0xff5a4a, 0.4, 0.8); break; } S.play('beep', 1, e); V.ring(e.x, e.z, 2.4, 0xff5a4a, 0.45, 0.9); if (sim.beeping !== sim.beep) { sim.beeping = sim.beep; for (const s of says) if (s.who === 'me') s.t = 0; teach('beep', { x: e.x, y: 1.2, z: e.z }); } break;
      case 'camsee': S.play('camsee', 1, e); break; case 'camwarn': for (const s of says) if (s.who === 'me') s.t = 0; if (!teach(e.q.type, { x: e.x, y: 1.3, z: e.z }, e.q.type === 'cam' ? window.RULES.cam.warn : undefined)) say('me', L.say[e.q.type === 'cam' ? 'camwarn' : 'motwarn'], 'me', 2.2); redness = Math.max(redness, 0.25); break; case 'camcalm': S.play('beepoff', 0.7); say('me', L.say[e.q.type === 'cam' ? 'camcalm' : 'motcalm'], 'me', 1.6); break; case 'camoff': S.play('beepoff'); break;
      case 'chime': if (e.on) { S.play('chime'); if (sim.wasIn && !teach('chime', undefined, window.RULES.chime.len) && !(sim.bongs > 1)) say('me', L.say.chime, 'me', 2.4); sim.bongs = (sim.bongs || 0) + 1; } break; case 'radio': S.play('radio', Math.max(0.5, v)); say(f, L.say.radio, 'bad', 2.6); if (!save.seen.includes('guard')) say('me', L.say.radiocall, 'me', 2.6); break;
      case 'howl': say('me', L.say.howl, 'me', 2.4); V.shake = 0.7; break; case 'howling': S.play('howl'); V.ring(e.x, e.z, 13, 0xff3a3a, 0.7, 1.3); redness = Math.max(redness, 0.45); break; case 'beepoff': S.play('beepoff'); if (!sim.beep) say('me', L.say.beepoff, 'me', 1.6); break;
      case 'flood': S.play('switch', Math.max(0.6, v)); if (!e.me) break; S.play('spot'); if (!teach('flood', { x: e.x, y: 2.3, z: e.z })) say('me', L.say.flood, 'me', 1.8); break; case 'floodoff': S.play('switch', v * 0.6); break;
      case 'shutwarn': if (sim.police) S.play('police'); say('me', L.say.shutwarn, 'me', 2.2); V.shake = 0.4; { const d = sim.door('front'); if (!teach('shutter', { x: d.x, y: 2, z: d.z }, liftTime())) later('shutter', null, liftTime()); } break;
      case 'shutsiren': S.play('shutsiren'); redness = Math.max(redness, 0.3); break; case 'shutdown': S.play('shutfall', 1); if (sim.plan.inside(p.x, p.z)) say('me', L.say.shutdown, 'me', 2.4); break;
      case 'shutfall': S.play('shutfall', v); break; case 'shutclang': if (sim.t - (sim.clang || -1) > 0.1 || v > 0.7) { sim.clang = sim.t; S.play('shutclang', v); V.shake = Math.max(V.shake, 0.5 * v); } V.burst(e.x, 0.12, e.z, 6, 0xaab4c8, 1.3, 0.05, 1.2, 0.4); break;
      case 'shutup': S.play('shutclang', 0.6 * v); if (v > 0.7) say('me', L.say.shutup, 'me', 1.8); break;
      case 'lockup': say(f, L.say.lockup, '', 2.4); S.play('huh', Math.max(0.5, v)); if (!teach('lockup', view.folk[f.id].shown ? { x: f.x, y: 1, z: f.z } : undefined)) later('lockup'); break;
      case 'jam': S.play('jam'); say('me', e.q && e.q.type === 'cam' ? L.say.camjam : L.say.jam, 'me', 1.8); V.ring(e.x, e.z, 1.6, 0x5fe3c4, 0.7, 1); break;
      case 'switch': S.play('switch', v); break; case 'snore': S.play('snore', e.soft ? v * 0.5 : v); V.ring(f.x, f.z + (e.soft ? 0 : 0.2), 1.3, 0x7fa8ff, 1.5, e.soft ? 0.3 : 0.5); break;
      case 'yawn': S.play('yawn', v); say(f, L.say.yawn); V.ring(f.x, f.z, 2.4, 0x7fa8ff, 1.2, 0.8); break; case 'wake': S.play('wake'); say(f, L.say.huh); V.ring(f.x, f.z, 3, 0xffb547, 1, 1); teach('wake', { x: f.x, y: 0.6, z: f.z }); break;
      case 'bump': S.play('bump'); say(f, L.say.bump, 'bad', 1.6); V.shake = 0.5; V.ring(f.x, f.z, 3, 0xff5a4a, 0.9, 1.1); break;
      case 'hunt': say(f, L.say.hunt, '', 2.2); S.play('huh', Math.max(0.35, v)); break;
      case 'huh': S.play('huh', Math.max(0.35, v)); say(f, e.yard ? L.say.yard : L.say.huh); break; case 'calm': S.play('calm', v); say(f, L.say.calm); break; case 'dark': say(f, L.say.dark); S.play('huh', v); break; case 'mate': say(f, L.say.mate, '', 2.2); S.play('huh', v); break;
      case 'notice': S.play('notice'); for (const s of says) if (s.who === 'me') s.t = 0; say(f, L.say.notice, 'bad', 1.4); V.shake = 0.6; V.ring(e.x, e.z, 7, 0xff5a4a, 0.9, 1.2); slow = 0.45; if (!teach('fight', { x: f.x, y: 1, z: f.z })) save.seen.includes('cone') || save.seen.push('cone'); break;
      case 'wind': S.play('swing', v * 0.5); if (!save.seen.includes('dash') && !(p.down > 0) && sim.gap(f, p) < 1.9 && !Q.has('nohelp')) { f.atk.t = 0.2; teach('dash', { x: f.x, y: 1, z: f.z }); } break; case 'swing': S.play('swing', v); break; case 'miss': V.ring(f.x, f.z, 0.9, 0xffe08a, 0.5, 0.9); break;
      case 'hit': if (e.big) { S.play('bam'); slow = 0.28; V.shake = 1; V.ring(e.x, e.z, 1.8, 0xffd36b, 0.4, 0.9); V.burst(e.x, 1.1, e.z, 24, 0xffe14d, 4, 0.09, 3, 0.6); pay(L.say.bam, { x: e.x, z: e.z }); break; } S.play('hit', 1, e); V.shake = Math.max(V.shake, e.open ? 0.5 : 0.3); V.burst(e.x, 1.05, e.z, e.open ? 12 : 6, e.open ? 0xffe14d : 0xffffff, 2.6, 0.07, 2.4, 0.4); break; case 'stagger': S.play('stagger'); break;
      case 'ouch': S.play('ouch'); V.shake = 0.95; V.burst(p.x, 1, p.z, 10, 0xff6a5a, 2.4, 0.07, 2.4, 0.45); redness = 1; break; case 'down': S.play('down'); if (e.n) say('me', L.say.down, 'me', 2.4); break;
      case 'ko': S.play('ko'); V.shake = 0.8; slow = 0.5; V.burst(f.x, 0.9, f.z, 20, 0xffe14d, 3.2, 0.08, 3, 0.7); V.ring(f.x, f.z, 2.2, 0xffe14d, 0.6, 1.2); lateTeach = { t: 0.9, id: 'ko', f }; break;
      case 'lostyou': say(f, L.say.lost); S.play('huh', v); break; case 'dial': S.play('dial', Math.max(0.4, v)); say(f, L.say.dial, '', 2.4); break; case 'nowire': say(f, L.say.nowire, '', 2.2); break;
      case 'police': if (save.pending) { save.pending = null; store(); } S.play('police'); if (e.near) say('me', L.say.nearcall, 'me', 2.6); teach('police'); break; case 'hurry': S.play('police'); say('me', L.say.hurry, 'me', 2.6); redness = Math.max(redness, 0.4); break; case 'siren': S.siren(0.5); break;
      case 'busted': if (lesson) { save.seen.splice(save.seen.indexOf(lesson.id), 1); endLesson(); } settle(); S.siren(1); S.play('lose'); mode = V.mode = 'busted'; endT = 0; body.classList.remove('play'); break; case 'leave': settle(); setTimeout(() => S.play('door', 1, { speed: 5 }), 430); setTimeout(() => S.play('engine'), 620); mode = V.mode = 'gone'; endT = 0; body.classList.remove('play'); S.siren(0); break;
    }
  }
  let redness = 0, lateTeach = null; const MINE = { laptop: 'mineL', boombox: 'mineR', pan: 'minePan', console: 'mineC', goldmic: 'mineMic', pocket: 'mineP', cards: 'mineCards', crown: 'mineCrown', toolbox: 'mineTool', silver: 'mineS' }, COPS = { goldmic: 'mineMicCop', skull: 'mineSkullCop' }; // что кричит жилец, когда пропала вещь, за которой он сидел

  // ---------- ночь ----------
  const gear = () => ({ paint: save.paint, up: Object.assign({}, save.up), trophies: save.trophies.slice() }), seedOf = () => +Q.get('seed') || 1 + Math.floor(Math.random() * 1e6);
  // Ночь готовится на разведке: план показывает именно тот дом, в который поедем. Покупка в магазине ночь не меняет.
  function prep(id, seed = seedOf()) { order = id; sim = new window.Sim(ORDERS.houses[id], { seed, up: save.up, known: save.known[id] }); used = false; }
  const learn = () => { if (sim && sim.known.size) { save.known[sim.house.id] = [...sim.known]; store(); } };
  const dress = c => { body.className = c + (touch ? ' touch' : ''); };
  // Запуск без затемнения. Кнопки меню вызывают его через fade.
  function begin(id = order) {
    if (mode !== 'menu') { learn(); bank(); } paid = null; soft.length = 0; if (used || !sim || sim.house.id !== id) prep(id); used = true; const S = window.Sound; S.boot(); S.siren(0); S.hold(hidden);
    view.gear = gear(); view.load(sim.house); view.start(sim); view.show('house'); view.mode = 'play'; clearMarks(); sig = ''; shownMoney = -1; goalDone = low = chart = paused = false; rest = 0; keyring(); lesson = null; $('teach').classList.remove('on'); $('halo').classList.remove('on'); $('mapV').classList.remove('on'); $('cash').classList.remove('done'); $('veil').classList.remove('on');
    mode = 'play'; dress('play'); clearInput(); $('target').textContent = '/ ' + money(sim.target); hud(true); last = performance.now(); lateTeach = { t: 1.3, id: 'move', n: num(sim.target) }; if (typeof notify === 'function') notify(q => q.playing && q.playing(true));
  }
  // Адрес с ?open открывает все уровни для проверки. Перед сборкой для площадок убрать.
  function isOpen(done, i) { return Q.has('open') || ORDERS.isOpen(done, i); }
  // Уровень, на котором открываются заказы: последний открытый, где ещё есть непройденный дом.
  function advise() { const open = ORDERS.levels.map((l, i) => i).filter(i => isOpen(save.done, i)), rest = open.filter(i => ORDERS.passed(save.done, i) < ORDERS.levels[i].ids.length); return (rest.length ? rest : open).pop(); }
  // Любая страница меню: title, orders, scout, shop.
  function open(p, id) {
    if (mode !== 'menu') { if (mode === 'play') { learn(); bank(); } window.Sound.siren(0); window.Sound.mood(0); mode = 'menu'; view.mode = 'menu'; paused = chart = false; lesson = null; for (const k of ['veil', 'teach', 'mapV', 'halo']) $(k).classList.remove('on'); clearMarks(); window.Sound.hold(hidden); if (typeof notify === 'function') notify(q => q.playing && q.playing(false)); }
    if (p === 'orders' && page === 'title') level = advise(); page = p; view.gear = gear(); view.show('base'); view.base.page = p === 'scout' ? 'orders' : p; dress('menu ' + p); $('veil').classList.remove('on');
    if (p === 'scout') { id = id || order; if (used || !sim || sim.house.id !== id) prep(id); else prep(id, sim.seed); } PAGES[p](); cashes();
  }
  function back() { if (page === 'shop') open(from, from === 'scout' ? order : undefined); else open(page === 'scout' ? 'orders' : 'title'); }
  // Плавное затемнение, пока строится дом.
  function fade(fn) { if (fading) return; fading = { t: 0, fn }; body.classList.add('fading'); }
  function fades(raw) { if (!fading) return; const D = view.final.uniforms.dark, F = fading; F.t += raw; if (F.fn) { D.value = clamp(F.t / 0.24, 0, 1); if (F.t < 0.34) return; const fn = F.fn; F.fn = null; F.t = 0; fn(); body.classList.add('fading'); if (view.at === 'house') view.r.compile(view.scene, view.cam); } else { D.value = 1 - clamp((F.t - 0.08) / 0.4, 0, 1); if (F.t > 0.1) body.classList.remove('fading'); if (F.t >= 0.5) { D.value = 0; fading = null; if (dozed) { dozed = false; if (mode === 'play' && !lesson && !chart && !Q.has('nopause')) pause(true); } } } } let dozed = false; // игрок ушёл, пока экран был тёмным

  // ---------- страницы меню ----------
  const MARK = ['M12 2a10 10 0 100 20 10 10 0 000-20zm-1.200 14.700L6.300 12.200 8 10.500l2.800 2.800 5.200-5.200 1.700 1.700z', 'M12 1.500l3.200 6.900 7.500.900-5.500 5.200 1.400 7.400-6.600-3.700-6.600 3.700 1.400-7.400L1.300 9.300l7.500-.9z', 'M2 8.600C5 6.900 8.600 6.300 12 6.300s7 .600 10 2.300c.2 5.200-2.400 8.600-5.700 8.600-2.200 0-2.900-1.900-4.300-1.900s-2.100 1.900-4.300 1.900C4.400 17.200 1.800 13.800 2 8.600zm5.300 1.500c-1.300 0-2.400.6-3 1.500.7.900 1.800 1.500 3.100 1.500s2.300-.6 2.900-1.500c-.6-.9-1.700-1.500-3-1.500zm9.400 0c-1.300 0-2.400.6-3 1.500.6.900 1.600 1.500 2.900 1.500s2.400-.6 3.100-1.500c-.6-.9-1.700-1.500-3-1.500z'], svg = (d, c = '') => `<svg viewBox="0 0 24 24" class="${c}"><path fill-rule="evenodd" d="${d}"/></svg>`;
  const starsOf = n => [1, 2, 3, 4, 5].map(i => svg(MARK[1], i <= n ? 'on' : '')).join(''), marksOf = m => MARK.map((d, i) => svg(d, (m[i] ? 'on' : '') + ' m' + i)).join(''), RISK = { 1: '#5ff08f', 3: '#ffc857', 5: '#ff6a6a' };
  const devs = H => { const o = H.walls.flatMap(w => w.open), r = []; if (o.some(q => q.room)) r.push('lock'); if (o.some(q => q.alarm)) r.push('sensor'); if (H.floods) r.push('flood'); if (H.safe) r.push('safe'); if (H.lockup === 'shut') r.push('shutter'); for (const L of H.levels) for (const k of ['cam', 'motion']) if ((L[k + 's'] || H[k + 's'] || []).length && !r.includes(k)) r.push(k); if (H.chime) r.push('chime'); if (H.folk.some(f => f.kind === 'guard')) r.push('guard'); return r; }, face = k => `<img src="${icons['f_' + k]}" alt="">`;
  const canBuy = () => TOOLS.names.some(k => TOOLS.level(save.up, k) < 3 && TOOLS.price(save.up, k) <= save.cash);
  function cashes(pop) { for (const e of document.querySelectorAll('.top .cash')) { e.textContent = money(save.cash); if (pop) { e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); } } $('toShop').lastElementChild.textContent = money(save.cash); for (const id of ['toShop', 'scShop']) $(id).classList.toggle('hint', canBuy()); }
  const PAGES = {
    title() {},
    orders() {
      $('levels').innerHTML = ORDERS.levels.map((l, i) => { const ok = isOpen(save.done, i); return `<button class="${i === level ? 'on' : ''} ${ok ? '' : 'no'}" data-i="${i}">${fill(L.level, i + 1)}<small>${ok ? L.levels[i] : l.ids.length ? L.needs[i] : L.soon}</small></button>`; }).join('');
      $('cards').innerHTML = ORDERS.levels[level].ids.map(id => { const H = ORDERS.houses[id], d = save.done[id], n = L.houses[id]; return `<button class="ord s${H.stars}" data-id="${id}"><span class="th"><canvas></canvas><span class="diff">${starsOf(H.stars)}<small>${L.diff}</small></span>${d && d.win ? '' : `<span class="tag">${L.newOne}</span>`}</span><span class="bd"><b>${n[0]}</b><p>${n[1]}</p><span class="who">${H.folk.map(f => face(f.kind)).join('')}${devs(H).map(k => `<i>${Scout.svg(k)}</i>`).join('')}</span><span class="ft"><span>${d && d.best ? `${L.best} <strong>${money(d.best)}</strong>` : `${L.target} <strong>${money(H.target)}</strong>`}</span><span class="mk">${marksOf(d ? d.marks : [])}</span></span></span></button>`; }).join('');
      for (const b of $('cards').children) { const H = ORDERS.houses[b.dataset.id]; Scout.thumb(b.querySelector('canvas'), H, RISK[H.stars]); }
    },
    scout() {
      const H = sim.house, n = L.houses[H.id], d = save.done[H.id], w = sim.wish, D = devs(H).filter(k => k !== 'guard'); $('scT').textContent = n[0]; $('info').className = 'info s' + H.stars;
      $('infoS').innerHTML = `<div class="diff"><span>${L.diff}</span>${starsOf(H.stars)}</div><p>${n[1]}</p><div class="goalr"><span>${L.target}</span><b>${money(H.target)}</b></div>${d && d.best ? `<div class="goalr"><span>${L.best}</span><span>${money(d.best)}</span></div>` : ''}<h4>${L.wish}</h4><div class="li wish"><img src="${icons[w.k]}" alt=""><div><b>${L.loot[w.k]}</b>${fill(L.wishPay, num(sim.wishPay))}</div></div><h4>${L.people}</h4>${[...new Set(H.folk.map(f => f.kind))].map(k => { const c = H.folk.filter(f => f.kind === k).length; return `<div class="li">${face(k)}<div><b>${L.folk[k][0]}${c > 1 ? ' ×' + c : ''}</b>${L.folk[k][1]}</div></div>`; }).join('')}<h4>${L.devices}</h4>${D.length ? D.map(k => `<div class="li"><i>${Scout.svg(k)}</i><div><b>${L.dev[k][0]}</b>${L.dev[k][1]}</div></div>`).join('') : `<div class="li">${L.none}</div>`}`;
      $('infoS').scrollTop = 0; plan.set(sim, L.rooms, { floors: L.floors }); legend('planL', plan, true);
    },
    shop() {
      $('shopL').innerHTML = TOOLS.names.map(k => { const n = TOOLS.level(save.up, k), t = L.tools[k], c = TOOLS.price(save.up, k); return `<div class="tool" data-k="${k}"><img src="${icons['t_' + k]}" alt=""><div><b>${t[0]}<span class="pip">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span></b><p>${t[1]}<br><span>${t[2][n]}</span>${n < 3 ? ` → <span>${t[2][n + 1]}</span>` : ''}</p></div><button class="buy ${n >= 3 ? 'ok' : c > save.cash ? 'no' : ''}">${n >= 3 ? L.max : money(c)}</button></div>`; }).join('') + `<div id="paints"><span>${L.paintT}</span>${TOOLS.paints.map(p => { const own = save.paints.includes(p.id); return `<button data-p="${p.id}" class="${save.paint === p.id ? 'on' : ''} ${own || p.cost <= save.cash ? '' : 'no'}"><u style="--a:#${p.c[0].toString(16).padStart(6, '0')};--b:#${p.c[2].toString(16).padStart(6, '0')}"></u>${own ? L.paints[p.id] : money(p.cost)}</button>`; }).join('')}</div>`;
    },
  };
  function legend(id, s, hint) { const k = s.kinds(); $(id).innerHTML = (hint ? `<span>${sim.k.scope ? L.scoutHint2 : L.scoutHint}</span>` : '') + k.map(q => `<span>${Scout.svg(q)}${L.legend[q]}</span>`).join(''); s.size(); }
  function buy(k) { const n = TOOLS.level(save.up, k), c = TOOLS.price(save.up, k); if (n >= 3) return false; if (c > save.cash) { toast(fill(L.noCash, num(c - save.cash))); window.Sound.play('nokey'); return false; } save.cash -= c; save.up[k] = n + 1; store(); after(k); const row = document.querySelector(`.tool[data-k="${k}"]`); if (row) row.classList.add('got'); return true; }
  function paint(id) { const p = TOOLS.paints.find(q => q.id === id); if (!save.paints.includes(id)) { if (p.cost > save.cash) { toast(fill(L.noCash, num(p.cost - save.cash))); window.Sound.play('nokey'); return false; } save.cash -= p.cost; save.paints.push(id); } save.paint = id; store(); after(null); return true; }
  function after(k) { const s = $('shopL').scrollTop; window.Sound.play('buy'); view.gear = gear(); view.base.pop(k); PAGES.shop(); $('shopL').scrollTop = s; cashes(true); }
  let toastT = 0; function toast(t) { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 2200); }

  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (!b || b.closest('#pad') || b.closest('.fl') || b.closest('.tool') || b.closest('#paints') || b.id === 'tOk') return; window.Sound.boot(); window.Sound.play('ui'); }, true);
  $('go').addEventListener('click', () => open('orders')); $('toShop').addEventListener('click', () => { from = 'title'; open('shop'); }); $('scShop').addEventListener('click', () => { from = 'scout'; open('shop'); });
  $('levels').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i; if (!isOpen(save.done, i)) { toast(`${L.levels[i]}. ${ORDERS.levels[i].ids.length ? L.needs[i] : L.soon}`); return; } level = i; PAGES.orders(); });
  $('cards').addEventListener('click', e => { const b = e.target.closest('.ord'); if (b) open('scout', b.dataset.id); }); $('start').addEventListener('click', () => fade(() => begin())); for (const b of document.querySelectorAll('.back')) b.addEventListener('click', back);
  $('shopL').addEventListener('click', e => { const b = e.target.closest('.buy'), p = e.target.closest('[data-p]'); window.Sound.boot(); if (b) buy(b.closest('.tool').dataset.k); else if (p) paint(p.dataset.p); });

  // ---------- пауза, план, итоги ----------
  const card = (html, acts, cls2) => { $('card').className = cls2 || ''; $('card').innerHTML = html + '<div class="btns"></div>'; const b = $('card').lastElementChild; for (const [t, fn, cls] of acts) { const x = document.createElement('button'); x.className = cls || 'alt'; x.textContent = t; x.addEventListener('click', fn); b.append(x); } $('veil').classList.add('on'); $('card').scrollTop = 0; };
  function pause(v) { if (mode !== 'play' || v === paused || fading) return; paused = v; clearInput(); if (v) card(`<h2>${L.pause}</h2><div class="note${sim.police ? ' bad' : ''}">${sim.police ? L.leaveCop : L.leaveNote}</div>`, [[L.resume, () => pause(false), 'big'], [L.restart, () => fade(() => begin())], [L.menu, () => fade(() => open('orders'))]]); else { $('veil').classList.remove('on'); last = performance.now(); } window.Sound.hold(v || hidden); }
  function chartOn(v) { if (mode !== 'play' || paused || lesson || v === chart || fading) return; chart = v; clearInput(); window.Sound.play('map'); $('mapV').classList.toggle('on', v); if (v) { map.set(sim, L.rooms, { job: true, floors: L.floors }); legend('mapL', map, false); } last = performance.now(); }
  $('pause').addEventListener('click', () => { if (!lesson) { chartOn(false); pause(true); } }); $('mapB').addEventListener('click', () => chartOn(true)); $('mapX').addEventListener('click', () => chartOn(false)); $('mapV').addEventListener('click', e => { if (e.target.id === 'mapV') chartOn(false); });
  $('mute').addEventListener('click', () => { window.Sound.boot(); save.mute = !save.mute; store(); mute(); }); $('lang').addEventListener('click', () => { lang = lang === 'ru' ? 'en' : 'ru'; L = window.TEXT[lang]; save.lang = lang; store(); view.labels(L.rooms); texts(); });
  function mute() { window.Sound.set(!save.mute); $('wave').style.display = save.mute ? 'none' : ''; }
  // Награда записывается сразу, как грузовик тронулся: если закрыть игру на проезде, победа не пропадёт.
  let paid = null;
  function settle() {
    if (paid) return paid; const r = sim.result(), id = sim.house.id, was = ORDERS.levels.map((_, i) => isOpen(save.done, i)), d = save.done[id] || (save.done[id] = { win: false, best: 0, marks: [false, false, false] }), fresh = r.trophy && !save.trophies.includes(r.trophy.k);
    save.pending = null; save.cash += r.sum; learn(); if (r.away) d.best = Math.max(d.best, r.sum); if (r.win) d.win = true; r.stars.forEach((v, i) => { if (v) d.marks[i] = true; }); if (fresh) save.trophies.push(r.trophy.k); store(); return paid = { r, fresh, news: ORDERS.levels.some((_, i) => isOpen(save.done, i) && !was[i]) };
  }
  function finish() {
    const { r, fresh, news } = settle(); if (news) level = advise(); mode = 'end'; body.classList.remove('play'); clearMarks(); window.Sound.mood(0); window.Sound.siren(0);
    const parts = [[L.loot2, r.money], [L.fee, r.fee], [L.quiet, r.quiet], [L.wishR, r.wish]].filter((q, i) => !i || q[1]), names = [fill(L.marks[0], num(sim.target)), fill(L.marks[1], L.loot[sim.wish.k]), L.marks[2]], kinds = [...new Set(sim.cargo.map(l => l.k))].slice(0, 14), shop = canBuy() ? [[L.shop, () => fade(() => { from = 'orders'; open('shop'); }), 'alt hint']] : [], again = () => fade(() => begin()), out = () => fade(() => open('orders'));
    card(`<h2>${r.away ? (r.win ? L.win : L.lose) : L.busted}</h2>${r.away ? `<div class="sum">+${money(r.sum)}</div>` : r.lost ? `<div class="sum lost">${money(r.lost)}</div>` : ''}${parts.length > 1 ? `<div id="sum2">${parts.map(([t, n], i) => `<div class="${i ? 'plus' : ''}"><span>${t}</span><b>${money(n)}</b></div>`).join('')}</div>` : ''}${r.away ? '' : `<div class="note">${r.lost ? L.taken : L.empty}</div>`}<div id="haul"${r.away ? '' : ' class="lost"'}>${kinds.map(k => `<img src="${icons[k]}" alt="${L.loot[k]}">`).join('')}</div>${fresh ? `<div class="tro"><img src="${icons[r.trophy.k]}" alt="">${L.trophyR}</div>` : ''}<div id="stars">${names.map((n, i) => `<div class="m${i}">${svg(MARK[i])}<span>${n}</span></div>`).join('')}</div><div class="note">${news ? L.opened + ' ' : ''}${r.away ? fill(L.left, num(r.total - r.money)) : ''}</div>`,
      r.win ? [[L.next, out, 'big'], ...shop, [L.again, again]] : [[L.again, again, 'big'], ...shop, [L.orders, out]], 'res');
    window.Sound.play(r.win ? 'win' : 'lose'); r.stars.forEach((v, i) => { if (v) setTimeout(() => { const q = mode === 'end' && $('stars') && $('stars').children[i]; if (q) { q.classList.add('on'); window.Sound.play('star', 1, { n: i }); } }, 450 + i * 330); }); if (typeof notify === 'function') notify(q => q.playing && q.playing(false));
  }

  // ---------- кадр ----------
  const STEP = 1 / 60; let acc = 0, slowT = 0, frames = 0, fpsT = 0, still = 0;
  function frame(now) { requestAnimationFrame(frame); const gap = (now - last) / 1000 || 0; last = now; if (hidden || asleep) return; tick(Math.min(0.1, gap)); const stop = mode === 'play' && (paused || chart) && !fading; if (!stop) still = 0; else if (still++ > 2) return; view.render(); if (!stop) govern(gap); } // на паузе и под планом картинка стоит: видеокарта отдыхает
  function tick(raw) {
    fades(raw); if (mode === 'menu') { view.t += raw; view.base.update(raw, touch ? null : { x: mouse.x / innerWidth * 2 - 1, y: mouse.y / innerHeight * 2 - 1 }); if (page === 'scout') plan.draw(raw); return; }
    const stop = paused || chart; if (chart) map.draw(raw); let dt = stop ? 0 : raw; if (slow > 0) { slow -= raw; dt *= 0.32; }
    if (mode === 'play' && !lesson && !stop && !(fading && fading.fn)) {
      acc += dt; let n = 0; read(); while (acc >= STEP && n++ < 8) { acc -= STEP; sim.update(STEP, inp); tapHit = tapDash = 0; target = sim.near(); for (const e of sim.events.splice(0)) on(e); if (mode !== 'play' || lesson) { acc = 0; break; } }
      if (lateTeach && !lesson && (lateTeach.t -= dt) <= 0) { const l = lateTeach; lateTeach = null; const at = l.f ? view.folk[l.f.id].head() : null; teach(l.id, at, l.n); }
      if (!lesson && mode === 'play') notices(dt);
      const st = sim.folk.map(f => f.state); window.Sound.mood(st.includes('chase') || sim.police || sim.beep || sim.trap ? 2 : st.some(s => ['check', 'look', 'call', 'dial', 'radio', 'walk', 'home', 'wake', 'neighbor'].includes(s)) || sim.folk.some(f => f.sus > 0.1) ? 1 : 0);
      if (sim.police && sim.police.t < 12) window.Sound.siren(0.3 + 0.7 * (1 - sim.police.t / 12));
    }
    if (mode === 'gone' || mode === 'busted') { endT += raw; if (endT > (mode === 'gone' ? 3.1 : 2.5)) finish(); }
    if (!stop) { view.update(lesson ? raw * 0.12 : dt, { target: mode === 'play' && !lesson && !sim.p.hidden && target && !target.off ? target : null, focus: lesson && lesson.pos }); }
    redness = Math.max(0, redness - raw * 1.6); const hurt = mode === 'play' && sim.p.hp <= 1 ? 0.35 : 0; view.final.uniforms.red.value = Math.max(redness, hurt);
    if (mode === 'play') { hud(); drawMarks(dt); }
    if (lesson && lesson.pos) { const q = view.project(lesson.pos.x, lesson.pos.y, lesson.pos.z), h = $('halo'); h.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`; h.classList.add('on'); }
  }
  // Если устройство не успевает, картинка сама упрощается.
  function govern(raw) { if (Q.has('q') || raw <= 0 || raw > 0.6 || fading) return; frames++; fpsT += raw; if (fpsT < 2.5) return; const fps = frames / fpsT; frames = fpsT = 0; if (fps < 38 && ++slowT >= 2 && view.quality > 0) { slowT = 0; view.setQuality(view.quality - 1); } else if (fps >= 45) slowT = 0; }

  function keyHelp() { const k = touch ? L.keysTouch : L.keys; let s = ''; for (let i = 0; i < k.length; i += 2) s += `<span><kbd>${k[i]}</kbd>${k[i + 1]}</span>`; $('keys').innerHTML = s; }
  function texts() {
    const T = { sub: L.sub, go: L.play, cashT: L.truck, nearT: L.near, copT: L.police, bAct: L.btn.act, bHit: L.btn.hit, bLow: L.btn.crouch, ordT: L.orders, shT: L.shop, start: L.go, scShop: L.shop, mapX: L.close }; for (const k in T) $(k).textContent = T[k]; $('toShop').firstElementChild.textContent = L.shop;
    document.documentElement.lang = lang; document.title = L.title.map((w, i) => (i ? w.toLowerCase() : w[0] + w.slice(1).toLowerCase())).join(' '); $('title').innerHTML = `${L.title[0]} <span>${L.title[1]}</span>`; for (const [k, t] of [['mute', L.sound], ['lang', L.lang], ['pause', L.pause], ['mapB', L.map]]) $(k).setAttribute('aria-label', t); for (const b of document.querySelectorAll('.back')) b.setAttribute('aria-label', L.back); $('lRu').className = lang === 'ru' ? 'on' : ''; $('lEn').className = lang === 'ru' ? '' : 'on'; keyHelp();
  }
  function focus() { hidden = document.hidden; clearInput(); if (!mine()) doze(); if (asleep) return; if (hidden && mode === 'play' && !lesson && !chart && !Q.has('nopause')) pause(true); window.Sound.hold(hidden || paused); last = performance.now(); }
  document.addEventListener('visibilitychange', focus); addEventListener('focus', () => { dozed = false; if (!mine()) doze(); }); addEventListener('blur', () => { clearInput(); if (fading) dozed = true; if (mode === 'play' && !lesson && !chart && !Q.has('nopause')) pause(true); });
  addEventListener('resize', () => { still = 0; view.size(innerWidth, innerHeight); if (mode === 'menu' && page === 'scout') plan.size(); if (chart) map.size(); });

  $('dialG').innerHTML = Array.from({ length: 10 }, (_, i) => `<g transform="rotate(${i * 36})"><text y="-27">${i}</text><line y1="-46" y2="-40"/><line y1="-46" y2="-43" transform="rotate(18)"/></g>`).join('');
  function boot() {
    try { view = new window.View(cv); } catch (e) { $('load').textContent = 'WebGL?'; console.error(e); return; }
    if (Q.has('q')) view.quality = +Q.get('q'); else if (touch) view.quality = 1; view.gear = gear(); view.base = new window.Base(view); view.size(innerWidth, innerHeight); view.base.thin(view.quality); view.labels(L.rooms); icons = view.icons();
    plan = new Scout($('planC')); map = new Scout($('mapC')); map.onpick = plan.onpick = () => window.Sound.play('ui'); for (const k in icons) { const im = new Image(); im.src = icons[k]; plan.icons[k] = map.icons[k] = im; } texts(); mute(); const back = bank(); open('title'); if (back) setTimeout(() => toast(fill(L.saved, num(back))), 900);
    view.base.update(0.016, null); view.r.compile(view.base.scene, view.base.cam); view.render(); document.documentElement.classList.add('ready'); window.Rich.warm(view.r); last = performance.now(); requestAnimationFrame(frame); if (typeof notify === 'function') notify(q => q.ready && q.ready());
  }
  window.Game = { get sim() { return sim; }, get view() { return view; }, get mode() { return mode; }, get page() { return page; }, get lesson() { return lesson; }, get save() { return save; }, get fading() { return !!fading; }, plan: () => plan, begin, open, prep, tick, endLesson, finish, buy, paint, chart: chartOn, pause, icons: () => icons };
  boot();
})();
