'use strict';
const KEY = 'club.v1', $ = id => document.getElementById(id);
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* приватный режим */ } } };
const S = p => `<svg class="pic" viewBox="0 0 48 48" fill="none" stroke="#17102b" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">${p}</svg>`;
const COIN = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11.5" fill="#17102b"/><circle cx="12" cy="12" r="9.8" fill="#ffb020"/><circle cx="11.4" cy="11.2" r="7.4" fill="#ffd95a"/><path d="M13.4 6 8.6 13h3.1L10.6 18l4.9-7h-3.2z" fill="#c77a08"/></svg>';
const FILM = '<svg viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="4" fill="#fff" stroke="#17102b" stroke-width="2"/><path d="m10 8.500 6 3.500-6 3.500z" fill="#e01e86"/></svg>';
const starSvg = on => `<svg viewBox="0 0 48 48"><path d="m24 4 6 13 14 2-10 10 3 14-13-7-13 7 3-14L4 19l14-2z" fill="${on ? '#ffc531' : '#ddd5f0'}" stroke="#17102b" stroke-width="3" stroke-linejoin="round"/></svg>`;
const MAN = (c, extra) => S(`<path d="M9 43c0-10 6-14 15-14s15 4 15 14z" fill="${c}"/><circle cx="24" cy="17" r="10" fill="#f3bd8f"/>${extra}`);
const PIC = {
  pc: S('<rect x="5" y="8" width="28" height="21" rx="3" fill="#8d7bd6"/><rect x="8.500" y="11.500" width="21" height="14" fill="#4de1ff"/><path d="M19 29v6M12 36h14"/><rect x="35" y="14" width="10" height="23" rx="2" fill="#ff8a3a"/><path d="M38 19h4"/>'),
  up: S('<path d="M24 5 41 23H31v19H17V23H7z" fill="#5dffa0"/><path d="M21 28h6M21 34h6" stroke-width="3"/>'),
  shoes: S('<path d="M7 15c5 4 9 2 11-2l12 13c4 3 11 2 13 8v4H7z" fill="#ff5d7a"/><path d="M7 33h36v5H7z" fill="#fff"/><path d="m20 22 4-3M25 27l4-3"/>'),
  sofa: S('<rect x="9" y="11" width="30" height="18" rx="6" fill="#ff7a92"/><path d="M4 21a5 5 0 0 1 9 0v5h22v-5a5 5 0 0 1 9 0v15H4z" fill="#ff5d7a"/><path d="M9 36v5M39 36v5"/>'),
  neon: S('<path d="M27 4 10 27h11l-3 17 20-25H26z" fill="#ff3da5" stroke="#ffd3ef"/>'),
  ac: S('<rect x="4" y="9" width="40" height="17" rx="4" fill="#f3f6ff"/><path d="M9 20h30M36 14h3"/><path d="M13 32c0 4-4 4-4 9M24 32c0 4-4 4-4 9M35 32c0 4-4 4-4 9" stroke="#4de1ff" stroke-width="3.500"/>'),
  tips: S('<path d="M24 41S6 31 6 18a9.500 9.500 0 0 1 18-4 9.500 9.500 0 0 1 18 4c0 13-18 23-18 23z" fill="#ff5d7a"/><path d="M14 18a4 4 0 0 1 4-4" stroke="#fff"/>'),
  admin: MAN('#2f7bff', '<path d="M13 17a11 11 0 0 1 22 0" stroke-width="3.500"/><rect x="10.500" y="15" width="5" height="9" rx="2" fill="#fff"/><rect x="32.500" y="15" width="5" height="9" rx="2" fill="#fff"/>'),
  tech: MAN('#35b566', '<path d="M13.500 15a10.500 10.500 0 0 1 21 0z" fill="#35b566"/><path d="M30 41l9-9m-2-3a5 5 0 1 1 5 5" stroke="#ffcf4a" stroke-width="3.500"/>'),
  bar: S('<path d="M12 12h24l-4 31H16z" fill="#ffcf4a"/><path d="M13.500 22h21L32 43H16z" fill="#ff7a3a"/><path d="m25 12 5-9h6" stroke-width="3"/>'),
  room: S('<rect x="9" y="5" width="30" height="38" rx="3" fill="#ffcf4a"/><rect x="14" y="10" width="20" height="33" fill="#7a4be0"/><circle cx="29.500" cy="27" r="2" fill="#fff"/>'),
  studio: S('<rect x="4" y="7" width="29" height="21" rx="3" fill="#7a4be0"/><rect x="7.500" y="10.500" width="22" height="14" fill="#ff8fd0"/><path d="m16 13.500 7 4-7 4z" fill="#fff"/><path d="M18 28v7M11 36h15"/><rect x="36" y="8" width="8" height="15" rx="4" fill="#ff4fae"/><path d="M33 19c0 9 14 9 14 0M40 26v10M35 36h10"/>'),
  day: S('<rect x="9" y="8" width="30" height="35" rx="4" fill="#fff"/><rect x="17" y="4" width="14" height="8" rx="3" fill="#ffcf4a"/><path d="m15 21 3 3 5-5M15 33l3 3 5-5" stroke="#1fa75a" stroke-width="3.500"/><path d="M28 22h6M28 34h6"/>'),
  album: S('<circle cx="17" cy="18" r="7.500" fill="#ffd7b0"/><circle cx="33" cy="20" r="6.500" fill="#d99a6a"/><path d="M4 41c0-9 5-13 13-13s13 4 13 13z" fill="#ff8a3a"/><path d="M31 41c0-6-1-9-2-10 8-2 15 1 15 10z" fill="#27c4c9"/>'),
  cup: S('<path d="M13 6h22c0 14-4 20-11 20S13 20 13 6z" fill="#ffd35c"/><path d="M13 10H5c0 8 4 11 10 11M35 10h8c0 8-4 11-10 11M24 26v9M15 42h18l-3-7H18z"/>'),
};
const ORDER = ['pc', 'up', 'room', 'admin', 'sofa', 'shoes', 'studio', 'neon', 'tech', 'bar', 'ac', 'tips'];

let club = Club.create(null), shownMoney = 0, tip = null, hintText = '', panelOpen = false, away = false, cardList = '';
// Студия называется по следующей покупке: ПК, микрофон, камера.
const cardName = k => k === 'studio' ? t(k)[Math.min(2, club.studio)] : t(k), cardNote = k => k === 'studio' ? t('studio.d')[Math.min(2, club.studio)] : t(k + '.d');
// В облако пишем не чаще раза в 20 с и только если оно ответило при запуске: иначе новая игра затёрла бы старый прогресс.
let cloudOk = false, cloudAt = -1e9;
const save = force => { const s = club.save(); store.set(KEY, JSON.stringify(s)); if (cloudOk && (force === true || performance.now() - cloudAt > 20000)) { cloudAt = performance.now(); notify(p => p.write(s)); } };
let held = false, heldAt = 0; // пауза по команде площадки
const blocked = () => away || held || document.hidden || club.over || panelOpen || Ads.open;

// ——— Интерфейс ———
const put = (el, html) => { if (el.dataset.s !== html) { el.dataset.s = html; el.innerHTML = html; return true; } return false; };
function layout() {
  const w = innerWidth, h = innerHeight; let cols = 5, count = 5;
  if (w > h) { cols = 1; count = Math.max(4, Math.min(8, Math.floor((h - 16) / (h >= 620 ? 93 : 57)))); } else if (h >= 760) { cols = 4; count = 8; }
  $('shop').style.setProperty('--cols', cols); return count;
}
function cards() {
  const keys = ORDER.filter(k => club.price(k) !== null).slice(0, layout()), list = keys.join() + lang + club.studio; if (list === cardList) return; cardList = list;
  $('shop').innerHTML = keys.map(k => `<button class="card" data-k="${k}">${PIC[k]}<span class="n">${cardName(k)}</span><span class="p"><i></i>${COIN}<span></span></span><span class="d">${cardNote(k)}</span></button>`).join('');
  View.resize();
}
function buildUi() {
  $('money').innerHTML = COIN + '<span></span>'; $('stream').textContent = t('stream'); $('langBtn').textContent = lang === 'ru' ? 'RU' : 'EN';
  $('soundBtn').innerHTML = `<svg viewBox="0 0 24 24" fill="#fff" stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M4 9h4l5-4v14l-5-4H4z" stroke-linejoin="round"/>${soundOn() ? '<path d="M17 9a4 4 0 0 1 0 6M19.500 6.500a8 8 0 0 1 0 11" fill="none"/>' : '<path d="m17 9 5 6m0-6-5 6"/>'}</svg>`;
  cardList = ''; cards(); View.redraw(); ui();
}
function hint() {
  if (tip && tip.until > performance.now()) return tip.s;
  const c = club;
  if (c.tut === 0) return t(c.guests.some(q => q.spot < 0) ? 'tut0' : 'tut0b');
  if (c.tut < 4) return t('tut' + c.tut);
  if (c.tut === 4) return t(c.guests.some(q => q.trouble) ? 'tut4b' : 'tut4');
  if (c.hype >= 100 && !c.streamLeft) return t('hypeFull');
  if (c.tut === 5 && c.stat.stream === 0) return t('tut5');
  return '';
}
function say(s, ms = 1500, soft = false) { if (soft && tip && tip.until > performance.now()) return; tip = { s, until: performance.now() + ms }; }
function ui() {
  const c = club, goal = c.goal(); cards();
  const money = $('money').lastChild, m = short(shownMoney); if (money.textContent !== m) money.textContent = m;
  const left = Math.ceil(c.left);
  put($('clock'), c.streamLeft > 0 ? `<b style="color:#ff7ac6">● ${t('live')} ${Math.ceil(c.streamLeft)}</b>` : `${t('shift')} ${c.shift} <b>${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}</b>`);
  put($('goal'), `${t('goal.' + goal.k)} <b>${c.stat.done ? '✓' : short(Math.min(goal.n, c.stat[goal.k])) + '/' + short(goal.n)}</b>`); $('goal').classList.toggle('done', c.stat.done);
  $('hype').firstElementChild.style.transform = `scaleX(${c.hype / 100})`; const ht = $('hype').lastElementChild; if (ht.textContent !== t('hype')) ht.textContent = t('hype');
  document.body.classList.toggle('late', c.tut >= 6); document.body.classList.toggle('hyped', c.hype >= 100 && c.streamLeft <= 0 && !c.over);
  for (const el of $('shop').children) {
    const k = el.dataset.k, price = c.price(k), need = c.needStars(k), can = price !== null && !need && c.money >= price, p = el.querySelector('.p');
    el.classList.toggle('can', can); el.classList.toggle('star', !!need); el.classList.toggle('hot', k === 'pc' && c.tut === 2 || k === 'room' && can);
    const str = need ? `★ ${c.stars}/${need}` : short(price); if (p.lastElementChild.textContent !== str) p.lastElementChild.textContent = str;
    p.firstElementChild.style.transform = `scaleX(${need ? c.stars / need : Math.min(1, c.money / price)})`;
  }
  // боковые кнопки: появляются, когда нужны
  const later = c.tut >= 6, claims = c.claims();
  put($('left'), later ? `<button class="tool" data-do="day" aria-label="${t('day')}">${PIC.day}${claims ? `<em>${claims}</em>` : ''}</button><button class="tool" data-do="album" aria-label="${t('album')}">${PIC.album}</button>` : '');
  put($('right'), (c.rooms.length > 1 ? `<button class="tool ${c.canTour() ? '' : 'off'}" data-do="cup" aria-label="${t('cup')}">${PIC.cup}${c.canTour() ? '<em>!</em>' : ''}</button>` : '')
    + (Ads.can('rewarded') ? c.canBoost() ? `<button class="tool ad" data-do="boost">${FILM}${t('boostAd')}</button>` : c.canStreamAd() ? `<button class="tool ad" data-do="streamAd">${FILM}${t('streamAd')}</button>` : '' : ''));
  if (c.rooms.length > 1) { const rate = c.idle() * 60; put($('rooms'), `<button data-go="-1" ${c.cur ? '' : 'disabled'}>‹</button><span>${t('rooms')[c.cur]}${rate ? `<small>+${short(rate)}${t('perMin')}</small>` : ''}</span><button data-go="1" ${c.cur < c.rooms.length - 1 ? '' : 'disabled'}>›</button>`); } else put($('rooms'), '');
  const h = c.over ? '' : hint(); if (h !== hintText) { hintText = h; $('hint').textContent = h; }
}
function hand() {
  const c = club; if (c.over || panelOpen) return null;
  if (c.tut === 0) { const q = c.guests.find(o => o.spot < 0 && o.state !== 'leave'); if (q) { const [x, y] = iso(q.x, q.y); return [x, y - 40]; } }
  const cash = c.spots.findIndex(s => s.cash); if (c.tut === 1 && cash >= 0) return View.cashPoint(cash);
  if (c.tut === 2) return View.spotPoint(c.levels.findIndex(l => !l), .4);
  const b = c.spots.findIndex(s => s.build >= 0); if (c.tut === 3 && b >= 0) return View.spotPoint(b, .7);
  if (c.tut === 4) { const q = c.guests.find(o => o.trouble && !c.queued('help', o.id)); if (q) return View.spotPoint(q.spot, .9); const w = c.guests.find(o => o.state === 'wait' && o.spot < 0); if (w && c.bestSpot(w.type) >= 0) { const [x, y] = iso(w.x, w.y); return [x, y - 40]; } }
  return null;
}
function bump() { const m = $('money'); m.classList.remove('bump'); void m.offsetWidth; m.classList.add('bump'); }

// ——— Окна ———
// actions: селектор → обработчик; окно закрывается, если обработчик не вернул true.
function panel(html, actions, wide) {
  const box = $('panel'); box.className = wide ? 'wide' : ''; box.innerHTML = html; box.scrollTop = 0; $('veil').classList.add('on'); panelOpen = true;
  for (const [sel, fn] of Object.entries(actions)) for (const el of box.querySelectorAll(sel)) el.onclick = () => { Sound.start(); Sound.play('tap'); if (fn(el) !== true) close(); };
}
function close() { $('veil').classList.remove('on'); panelOpen = false; }
function reward(n, big) { if (!n) return; Sound.play(big ? 'goal' : 'cash'); View.burst(0, 90, 50, View.PARTY, 1.6); View.float(0, 60, '+' + short(n), '#ffe066', 32, true); bump(); save(); }
const adButton = text => `<button class="adbtn">${FILM}${text}</button>`;

function summary() {
  const c = club, s = c.stat, goal = c.goal(), need = c.rooms.length < 5 ? Club.STARS[c.rooms.length] : 0;
  const go = async () => {
    close();
    if (c.shift >= 2 && performance.now() - Ads.last >= 240000 && Ads.can('fullscreen')) await Ads.show('fullscreen');
    c.next(); save();
  };
  panel(`<h2>${t('over')}</h2><div class="stars">${[1, 2, 3].map(n => starSvg(n <= s.stars)).join('')}</div>
    <div class="line sum"><span>${t('earned')}</span><b>+${short(s.earn * (s.doubled ? 2 : 1))}</b></div><div class="line"><span>${t('served')}</span><b>${s.serve}</b></div>
    <div class="line"><span>${t('helped')}</span><b>${s.fix}</b></div><div class="line"><span>${t('lost')}</span><b>${s.lost}</b></div>
    <div class="note">${t(s.done ? 'goalDone' : 'goalMiss')}: ${t('goal.' + goal.k)} ${short(Math.min(goal.n, s[goal.k]))}/${short(goal.n)}${need > c.stars ? `<br>${t('starsLeft')}: ★ ${c.stars}/${need}` : ''}</div>
    ${s.earn && !s.doubled && Ads.can('rewarded') ? adButton(t('double')) : ''}<button class="big">${t('next')}</button>`,
  { '.big': () => { go(); return true; }, '.adbtn': () => { Ads.show('rewarded', () => reward(c.doubleShift(), true)).then(summary); return true; } });
}
function offlinePanel(n) {
  const take = k => { club.gain(n * k); reward(n * k, true); };
  panel(`<h2>${t('offline')}</h2><div class="note">${t('offlineText')}</div><div class="line sum"><span>${t('earned')}</span><b>+${short(n)}</b></div><div style="height:12px"></div>
    ${Ads.can('rewarded') ? adButton(t('double2')) : ''}<button class="big">${t('take')}</button>`,
  { '.big': () => take(1), '.adbtn': () => { let ok = false; Ads.show('rewarded', () => { ok = true; take(2); }).then(() => { if (ok) close(); }); return true; } });
}
function dayPanel() {
  club.checkDay(); const c = club, d = c.day, gift = c.giftPrize(), prize = c.questPrize();
  const btn = (attr, on, done, n) => `<button ${attr} ${on ? '' : 'disabled'}>${done ? '✓' : COIN + short(n)}</button>`;
  panel(`<h2>${t('day')}</h2><div class="task"><span>${t('dayGift')}</span><small>${t('dayN')} ${d.streak}</small>${btn('data-gift', !d.gift, d.gift, gift)}</div>
    ${d.quests.map((q, i) => `<div class="task"><span>${t('q.' + q.k)} ${q.got}/${q.n}</span><div class="bar"><i style="width:${100 * q.got / q.n}%"></i></div>${btn(`data-q="${i}"`, q.got >= q.n && !q.done, q.done, prize)}</div>`).join('')}<button class="big">${t('close')}</button>`,
  { '.big': () => {}, '[data-gift]': () => { reward(c.takeGift(), true); dayPanel(); return true; }, '[data-q]': el => { reward(c.takeQuest(+el.dataset.q), true); dayPanel(); return true; } });
}
function albumPanel() {
  const c = club;
  panel(`<h2>${t('album')}</h2><div class="note" style="margin:0">${t('albumText')}</div><div class="regs">${Club.REGULARS.map(r => { const n = c.album[r.id] || 0; return `<div class="reg ${n ? '' : 'no'}"><canvas width="124" height="132"></canvas>${n ? t('regs')[r.id][0] : '???'}<p>${n ? `«${t('regs')[r.id][1]}»` : ''}</p><div class="pips">${Club.VISITS.map(v => `<i class="${n >= v ? 'on' : ''}"></i>`).join('')}</div></div>`; }).join('')}</div><button class="big">${t('close')}</button>`, { '.big': () => {} }, true);
  [...$('panel').querySelectorAll('canvas')].forEach((el, i) => {
    const r = Club.REGULARS[i], x = el.getContext('2d'); setCtx(x); x.setTransform(1.72, 0, 0, 1.72, 62, 124); person(0, 0, 0, guestLook(r), { time: 1, mood: 1 });
    if (!c.album[r.id]) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#6d5fa0'; x.fillRect(0, 0, 124, 132); }
  });
}
function cupPanel() {
  const c = club; if (!c.canTour()) { say(t('cupWait'), 2200); return; }
  const rival = t('teams')[(c.shift + c.cups) % t('teams').length], width = c.tourWidth(), marks = []; let at = 0, zone = 0, started = 0, live = false, seq = 0;
  const dots = () => `<div class="rounds">${[0, 1, 2].map(i => `<i class="${marks[i] === undefined ? '' : marks[i] ? 'w' : 'l'}"></i>`).join('')}</div>`;
  panel(`<h2>${t('cup')}</h2><div class="note" style="margin:0">${t('versus')}: <b>${rival}</b><br>${t('cupText')}</div><div id="dots">${dots()}</div><div id="gauge"><b></b><i></i></div><div class="note" style="margin:0 0 12px">${t('cupTip')}</div><button class="big">${t('cupStart')}</button>`, {
    '.big': () => { if (!live) begin(); else hit(); return true; },
  });
  const btn = $('panel').querySelector('.big'), bar = $('gauge').firstElementChild, pin = $('gauge').lastElementChild;
  function begin() { zone = .1 + Math.random() * (.8 - width); bar.style.left = zone * 100 + '%'; bar.style.width = width * 100 + '%'; started = performance.now(); live = true; btn.textContent = t('cupHit'); const mine = ++seq; requestAnimationFrame(function run(now) { if (!live || mine !== seq) return; const k = Math.max(0, now - started) / (1150 - marks.length * 170 - Math.min(250, c.cups * 25)) % 2; at = k > 1 ? 2 - k : k; pin.style.left = at * 100 + '%'; requestAnimationFrame(run); }); }
  function hit() {
    live = false; const ok = at >= zone && at <= zone + width; marks.push(ok); Sound.play(ok ? 'ready' : 'angry'); $('dots').innerHTML = dots(); btn.disabled = true;
    const wins = marks.filter(Boolean).length, over = wins === 2 || marks.length - wins === 2;
    setTimeout(() => {
      btn.disabled = false; if (!over) { btn.textContent = `${t('round')} ${marks.length + 1}`; return; }
      const win = wins === 2, n = c.tourEnd(win); View.redraw(); reward(n, win);
      panel(`<h2>${t(win ? 'win' : 'lose')}</h2><div class="stars">${PIC.cup.replace('class="pic"', win ? '' : 'style="opacity:.3"')}</div>${dots()}<div class="line sum"><span>${t('earned')}</span><b>+${short(n)}</b></div><div style="height:12px"></div><button class="big">${t('close')}</button>`, { '.big': () => {} });
    }, 650);
  }
}

// ——— События правил: звук и эффекты ———
const LOUD = ['tap', 'build', 'ready', 'buy', 'fixed', 'trouble', 'angry', 'poor', 'enter', 'stream', 'over', 'goal', 'gift', 'cash'];
function react() {
  for (const e of club.events.splice(0)) {
    const q = e.id && club.guests.find(o => o.id === e.id), at = e.spot !== undefined ? View.spotPoint(e.spot, .9) : q ? View.guestTop(q) : [0, 100];
    if (LOUD.includes(e.k)) Sound.play(e.k);
    switch (e.k) {
      case 'cash': { const p = View.cashPoint(e.spot); View.float(p[0], p[1] - 24, '+' + short(e.n), '#ffe066', 23, true); View.burst(p[0], p[1] - 10, 12, ['#ffd95a', '#ffb020', '#fff2b0']); bump(); break; }
      case 'gift': { const p = iso(e.x, e.y, e.z); View.float(p[0], p[1] - 10, '+' + short(e.n), '#ff9ad6', 23, true); View.burst(p[0], p[1], 14, View.PARTY); bump(); break; }
      case 'build': View.burst(at[0], at[1] + 20, 12, ['#d9a05a', '#fff', '#ffcf4a'], .8); break;
      case 'ready': View.flash(e.spot); View.burst(at[0], at[1], 40, View.PARTY, 1.3); View.float(at[0], at[1] - 20, t('done'), '#7dffae', 24); View.shake(.15); break;
      case 'buy':
        if (e.key === 'up') { View.flash(e.spot); View.burst(at[0], at[1], 36, View.PARTY, 1.2); View.float(at[0], at[1] - 24, `${t('lvl')} ${club.levels[e.spot]}`, '#7dffae', 24); }
        else if (e.key !== 'pc') { const p = iso(club.owner.x, club.owner.y, 1); View.burst(p[0], p[1], 30, View.PARTY, 1.2); View.float(p[0], p[1] - 40, e.key === 'studio' ? t('studio')[club.studio - 1] : t(e.key), '#7dffae', 21); View.redraw(); if (e.key === 'studio') { const q = iso(Club.HALL.studio.x + .5, Club.HALL.studio.y + .5, .8); View.burst(q[0], q[1], 60, View.PARTY, 1.5); Sound.play('ready'); say(t('studio.got')[club.studio - 1], 4500); } if (e.key === 'admin' && club.cur === club.rooms.length - 1 && club.price('room') !== null) say(t('adminHired'), 5000); }
        save(); break;
      case 'fixed': View.float(at[0], at[1] - 6, '+' + short(e.n), '#7dffae', 19, true); View.burst(at[0], at[1] + 24, 10, ['#5dff9b', '#fff']); break;
      case 'angry': View.float(at[0], at[1], '#@!%', '#ff5d6c', 20); View.shake(.12); break;
      case 'goal': View.float(0, 60, `${t('goalFloat')} +${short(e.n)}`, '#7dffae', 30); View.burst(0, 90, 50, View.PARTY, 1.6); break;
      case 'full': say(t('full')); break;
      case 'poor': say(t('poor')); break;
      case 'needStars': Sound.play('poor'); say(t('needStars') + e.n); break;
      case 'newType': say(t('new.' + e.type), 5500); break;
      case 'trouble': if (e.what === 'mom') say(t('mom'), 2500, true); break;
      case 'kick': Sound.play('fixed'); View.float(at[0], at[1], t('kicked'), '#7dffae', 21); View.burst(at[0], at[1] + 20, 24, View.PARTY); break;
      case 'cheated': View.float(at[0], at[1] - 40, t('cheated'), '#ff9ad6', 16); break;
      case 'starSit': View.burst(at[0], at[1], 40, View.PARTY, 1.4); Sound.play('ready'); break;
      case 'boost': say(t('boosted'), 3000); Sound.play('ready'); View.burst(0, 90, 60, View.PARTY, 1.6); break;
      case 'album': { const name = t('regs')[e.reg][0]; Sound.play('goal'); say(e.step === 1 ? `${t('met')}: ${name} +${short(e.n)}` : `${name} ${t(e.step === 2 ? 'friend' : 'legend')}! +${short(e.n)}`, 3200, true); View.burst(at[0], at[1], 24, View.PARTY); break; }
      case 'quest': Sound.play('goal'); say(t('questReady'), 2600, true); break;
      case 'room': Sound.play('stream'); say(`${t('roomOpen')} ${t('roomNote')}`, 6000); setTimeout(() => View.burst(0, 90, 90, View.PARTY, 2), 60); save(); break;
      case 'enterRoom': View.redraw(); View.clear(); cardList = ''; break;
      case 'stream': say(`${t('streamer')}: ${t('helloStream')}`, 3500); View.burst(0, 90, 70, View.PARTY, 1.8); View.shake(.3); View.say(t('chat')[0]); Sound.live = true; break;
      case 'chat': { const m = t('chat'); View.say(m[Math.floor(Math.random() * m.length)]); break; }
      case 'streamEnd': Sound.live = false; break;
      case 'over': Sound.live = false; save(true); notify(p => p.score && p.score(Math.floor(club.total))); setTimeout(summary, 350); break;
    }
  }
}

// ——— Ввод и пауза ———
$('scene').addEventListener('pointerdown', e => {
  e.preventDefault(); Sound.start(); if (blocked()) return;
  const hit = View.pick(club, e.clientX, e.clientY); if (!hit) return;
  if (hit.k === 'gift') club.tapGift(hit.id); else if (hit.k === 'guest') club.tapGuest(hit.id); else club.tapSpot(hit.i);
});
$('shop').addEventListener('click', e => { const el = e.target.closest('.card'); if (!el || blocked()) return; Sound.start(); club.buy(el.dataset.k); });
$('stage').addEventListener('click', e => {
  const el = e.target.closest('button'); if (!el || blocked()) return; Sound.start(); Sound.play('tap');
  if (el.dataset.go) { const from = club.cur; if (club.enter(from + +el.dataset.go) && !club.rooms[from].admin) say(t('noAdmin'), 3000); return; }
  ({ day: dayPanel, album: albumPanel, cup: cupPanel, boost: () => Ads.show('rewarded', () => club.startBoost()), streamAd: () => Ads.show('rewarded', () => club.streamAd()) })[el.dataset.do]();
});
$('stream').onclick = () => { Sound.start(); if (!blocked()) club.stream(); };
$('soundBtn').onclick = () => { Sound.on = !soundOn(); notify(p => p.mute && p.mute(!Sound.on)); focus(); Sound.start(); store.set(KEY + '.sound', Sound.on ? '1' : '0'); buildUi(); };
$('langBtn').onclick = () => { setLang(lang === 'ru' ? 'en' : 'ru'); store.set(KEY + '.lang', lang); buildUi(); };
function soundOn() { return Sound.on && !(provider && provider.muted); }
let wasPlaying = null;
let wasHidden = false;
function focus() { Sound.quiet = away || held || document.hidden || Ads.open || !!(provider && provider.muted); if (document.hidden && !wasHidden) save(true); wasHidden = document.hidden; }
Ads.onChange = () => { if (!Ads.open) away = false; focus(); }; // после ролика фокус мог остаться в его окне
function hold(on) { held = on; heldAt = performance.now(); focus(); }
addEventListener('blur', () => { away = true; focus(); }); addEventListener('focus', () => { away = false; focus(); });
addEventListener('pointerup', () => Sound.start(), true); // касание разрешает звук только при отпускании
addEventListener('pointerdown', () => { if (held && !Ads.open && performance.now() - heldAt > 1500) held = false; away = false; focus(); }, true); // касание игры снимает и забытую площадкой паузу
document.addEventListener('visibilitychange', focus); addEventListener('pagehide', () => save(true));
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('resize', () => View.resize());

let last = 0, saveIn = 5;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000 || 0), stop = blocked(); last = now;
  if (!stop) { club.update(dt); if ((saveIn -= dt) <= 0) { saveIn = 5; club.checkDay(); save(); } }
  if (stop === wasPlaying || wasPlaying === null) { wasPlaying = !stop; notify(p => p.playing && p.playing(!stop)); }
  react(); Sound.tick();
  shownMoney += (club.money - shownMoney) * Math.min(1, dt * 12); if (Math.abs(club.money - shownMoney) < .6) shownMoney = club.money;
  ui(); View.draw(club, stop ? 0 : dt, { hand });
}
async function boot() {
  const limit = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
  if (provider) try { provider.hold = hold; provider.sound = () => { focus(); if (club) buildUi(); }; await limit(provider.connect(), 10000); } catch { provider = null; held = false; }
  const query = provider ? new URLSearchParams() : new URLSearchParams(location.search); // ?new и ?lang — только для локального запуска
  setLang(query.get('lang') || store.get(KEY + '.lang') || (provider && provider.language) || navigator.language || 'en');
  Sound.on = store.get(KEY + '.sound') !== '0'; if (!Sound.on) notify(p => p.mute && p.mute(true));
  let saved = null; try { saved = JSON.parse(store.get(KEY)); } catch { saved = null; }
  if (provider && provider.load) try { const cloud = await limit(provider.load(), 6000); cloudOk = true; if (cloud && (!saved || (cloud.total || 0) > (saved.total || 0))) saved = cloud; } catch { /* остаёмся на локальном сохранении */ }
  if (query.has('new')) saved = null;
  club = Club.create(saved); shownMoney = club.money; club.checkDay();
  const idle = club.tut >= 6 ? club.offline() : 0;
  $('load').remove(); View.resize(); buildUi(); focus(); new ResizeObserver(() => View.resize()).observe($('stage')); requestAnimationFrame(frame);
  if (idle > 0) offlinePanel(idle); else if (club.tut >= 6 && !club.day.gift) dayPanel();
  notify(p => p.ready && p.ready());
  Ads.show('preloader'); // без площадки или без такого ролика ничего не делает
}
boot();
