'use strict';
const KEY = 'anomaly.v1', $ = id => document.getElementById(id);
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* приватный режим */ } } };
const starSvg = on => `<svg viewBox="0 0 48 48"><path d="m24 4 6 13 14 2-10 10 3 14-13-7-13 7 3-14L4 19l14-2z" fill="${on ? '#ffc22e' : '#d9e0ef'}" stroke="#12172b" stroke-width="3" stroke-linejoin="round"/></svg>`;
const FILM = '<svg viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="4" fill="#fff" stroke="#12172b" stroke-width="2"/><path d="m10 8.500 6 3.500-6 3.500z" fill="#e0465e"/></svg>';
const urls = {}, pic = k => urls[k] = urls[k] || iconUrl(k), img = k => `<img alt="" src="${pic(k)}">`;
let zoo = Zoo.create(null), shownMoney = 0, tip = null, panelOpen = false, started = false, away = false, held = false, heldAt = 0, fresh = false, hintText = null, shopList = '', mouse = matchMedia('(hover:hover) and (pointer:fine)').matches;
// В облако пишем не чаще раза в 20 с и только если оно ответило при запуске: иначе новая игра затёрла бы старый прогресс.
let cloudOk = false, cloudAt = -1e9;
const save = force => { if (!started) return; const s = zoo.save(); store.set(KEY, JSON.stringify(s)); if (cloudOk && (force === true || performance.now() - cloudAt > 20000)) { cloudAt = performance.now(); notify(p => p.write(s)); } };
const blocked = () => !started || away || held || document.hidden || panelOpen || Ads.open;
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const soundOn = () => Sound.on && !(provider && provider.muted);

// ——— Интерфейс ———
const say = (s, ms = 2200) => { tip = { s, until: performance.now() + ms }; };
const put = (el, s) => { if (el.textContent !== s) el.textContent = s; }, putHtml = (el, s) => { if (el.dataset.s !== s) { el.dataset.s = s; el.innerHTML = s; } };
const cardName = k => k === 'egg' && !zoo.nextBase() ? 'mystery' : k === 'hall' ? zoo.building() || 'room' : k;
function shop() {
  const keys = ['egg', 'hall', 'lamp', 'door', 'ad'].filter(k => k === 'hall' || k === 'egg' ? zoo.price(k) !== null : true), list = keys.map(cardName).join() + lang; if (list === shopList) return; shopList = list; $('shop').style.setProperty('--n', keys.length);
  $('shop').innerHTML = keys.map(k => { const n = cardName(k); return `<button class="card" data-k="${k}">${img(n)}<span class="n">${t(n)}</span><small>${t(n + '.d')}</small><span class="p"></span></button>`; }).join('');
}
function buildUi() {
  $('money').firstElementChild.src = pic('coin'); $('langBtn').textContent = lang === 'ru' ? 'RU' : 'EN'; $('labBtn').innerHTML = img('lab'); $('planBtn').innerHTML = img('plan'); $('labBtn').ariaLabel = t('lab'); $('planBtn').ariaLabel = t('plan'); $('diaryBtn').ariaLabel = t('diary');
  $('soundBtn').innerHTML = `<svg viewBox="0 0 24 24" fill="#fff" stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M4 9h4l5-4v14l-5-4H4z" stroke-linejoin="round"/>${soundOn() ? '<path d="M17 9a4 4 0 0 1 0 6M19.5 6.5a8 8 0 0 1 0 11" fill="none"/>' : '<path d="m17 9 5 6m0-6-5 6"/>'}</svg>`;
  $('diaryBtn').innerHTML = '<svg viewBox="0 0 24 24" fill="#fff" stroke="#12172b" stroke-width="2" stroke-linejoin="round"><path d="M5 3h13a2 2 0 0 1 2 2v16H7a2 2 0 0 1-2-2z"/><path d="M9 8h7M9 12h7M9 16h4" stroke-linecap="round"/></svg>';
  if ($('start')) { const s = $('start').children; s[0].textContent = t('title'); s[1].textContent = t('sub'); s[2].textContent = t(zoo.day > 1 ? 'cont' : 'play'); }
  $('lamp').lastElementChild.textContent = t('watch'); hintText = null; shopList = ''; View.redraw(); ui();
}
function hint() {
  if (!started || panelOpen) return ''; const z = zoo, h = t('h'), night = z.phase === 'night';
  if (night && z.rooms > 1 && [0, 1, 2].some(r => r !== z.room && z.alarm(r))) return h.alarm; if (z.thief) return h.thief; if (tip && tip.until > performance.now()) return tip.s;
  if (z.phase === 'dusk') return z.guests.some(q => q.shown) ? '' : h.dusk; if (z.show) return t('showGo');
  if (night) { if (z.hidden && !z.knows('copy', 'thing')) return h.find; if (z.guide) return z.tour.wish ? h.night : ''; if (!z.knows('capy', 'fruit') && z.monsters.some(m => z.has(m, 'capy') && !m.fruit)) return h.fruit; }
  else if (z.day === 1) { if (z.menu >= 0) return h.menu; const b = z.get('blink'); if (b && !z.knows('blink', 'food') && b.need) return h.need; if (z.knows('blink', 'food') && z.left > 14 && z.stat.earn < 90) return h.free; } else if (!z.knows('loaf', 'birds') && z.monsters.some(m => m.birds.length)) return h.birds;
  const q = z.goal; return !q || z.phase === 'morning' ? '' : q.done ? `✔ ${t('goalDone')}` : `${t('goal')}: ${t('goals')[q.k]}${q.k === 'calm' ? '' : ` ${z.goalAt()}/${q.n}`}`;
}
function ui() {
  const z = zoo, b = document.body.classList, s = z.show; b.toggle('night', z.phase === 'night'); b.toggle('dusk', z.phase === 'dusk'); put($('money').lastElementChild, short(shownMoney)); shop();
  put($('clock').lastElementChild, z.phase === 'dusk' ? t('dusk') : `${t(z.phase === 'night' ? 'nightN' : 'dayN')} ${z.day}`); $('clock').firstElementChild.style.transform = `scaleX(${z.phase === 'morning' ? 0 : Math.max(0, z.left / z.length)})`;
  for (const el of $('shop').children) { const p = z.price(el.dataset.k); put(el.querySelector('.p'), p === null ? t('max') : short(p)); el.classList.toggle('can', p !== null && z.money >= p); }
  const full = z.cheer >= 100, cheer = $('cheer'); cheer.firstElementChild.style.transform = `scaleX(${s ? s.left / 13 : z.cheer / 100})`; put(cheer.lastElementChild, s ? `×${s.combo}  +${short(s.sum)}` : t(full ? 'show' : 'cheer')); cheer.classList.toggle('full', full && !z.closing);
  const lab = z.brew || z.hybrids || z.canBreedAny() || z.seen.includes('breed'); b.toggle('lab', !!lab); b.toggle('plan', z.all.length > 4 || z.rooms > 1); $('labBtn').classList.toggle('hot', !z.brew && z.canBreedAny() && z.money >= z.breedPrice()); $('planBtn').classList.toggle('hot', z.all.some(m => m.slot < 0) && z.all.filter(m => m.slot >= 0).length < z.rooms * 4);
  b.toggle('halls', z.rooms > 1); putHtml($('tabs'), z.rooms > 1 ? [...Array(z.rooms).keys()].map(r => `<button data-r="${r}"><i></i><b><em>${t('hallN')} </em>${r + 1}</b><small></small></button>`).join('') : ''); for (const el of $('tabs').children) { const r = +el.dataset.r, m = r !== z.room && z.alarm(r); el.classList.toggle('on', r === z.room); el.classList.toggle('alarm', !!m); el.firstElementChild.style.transform = `scaleX(${m ? Math.max(0, m.out.wait / 15) : 0})`; }
  const dead = z.dark > 0; $('lamp').classList.toggle('low', z.battery < 30 || dead || !!z.thief); const bar = $('lamp').firstElementChild; bar.firstElementChild.style.transform = `scaleX(${dead ? 0 : z.battery / 100})`; put(bar.lastElementChild, t(z.thief ? 'stolen' : dead ? 'off' : 'battery')); $('diaryBtn').classList.toggle('new', fresh);
  const h = hint(); if (h !== hintText) { hintText = h; $('hint').textContent = h; $('hint').classList.toggle('calm', !!z.goal && h.startsWith(t('goal')) || h.startsWith('✔')); $('hint').classList.toggle('red', h === t('h').alarm || h === t('h').thief); }
}
function hand() {
  const z = zoo, b = z.get('blink'); if (!started || panelOpen || !b) return null; if (z.phase === 'night' && z.guide && z.tour.wish && !b.lit) { const p = z.center(b); return [p[0], p[1] - 10]; }
  if (z.day > 1 || z.phase !== 'day') return null; if (b.need && !z.knows('blink', 'food') && z.menu < 0) { const p = View.cellTop(0); return [p[0], p[1] + 40]; } return null;
}

// ——— Окна ———
// actions: селектор → обработчик. Окно закрывается, если обработчик не вернул true. Главная кнопка включается через hold мс после последнего клика по инерции.
function panel(html, actions = {}, { wide = false, hold = 500, keep = false } = {}) {
  const box = $('panel'), top = box.scrollTop; box.className = wide ? 'wide' : ''; box.innerHTML = html; box.scrollTop = keep ? top : 0; if (keep) box.style.animation = 'none'; else box.style.animation = ''; $('veil').classList.add('on'); panelOpen = true;
  const ad = box.querySelector('.adbtn'); if (ad) { const row = document.createElement('div'), main = box.querySelector('.big'); row.className = 'acts'; ad.before(row); row.append(ad, main); } // на низком экране кнопки стоят рядом
  const big = [...box.querySelectorAll('.big,.adbtn')].filter(b => !b.disabled); if (!keep) { big.forEach(b => { b.disabled = true; }); let lock = setTimeout(free, hold); function free() { big.forEach(b => { b.disabled = false; }); } $('veil').onpointerdown = () => { if (big.some(b => b.isConnected && b.disabled)) { clearTimeout(lock); lock = setTimeout(free, 600); } }; } else $('veil').onpointerdown = null;
  for (const [sel, fn] of Object.entries({ '.big': () => {}, ...actions })) for (const el of box.querySelectorAll(sel)) el.onclick = () => { Sound.start(); Sound.play('tap'); if (fn(el) !== true) close(); };
}
function close() { $('veil').classList.remove('on'); panelOpen = false; }
const adButton = text => `<button class="adbtn">${FILM}<span>${text}</span></button>`;
function paint(el, k, o = {}) { const x = el.getContext('2d'), w = el.width, h = el.height, s = w / 140 * (o.zoom || 1); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); if (!k) return; setCtx(x); x.setTransform(s, 0, 0, s, w / 2, h * .92); monster(k, 0, 0, 1, { time: 1.2, noShadow: true, ...o }); if (o.dark) silhouette(x, w, h, o.dark); }
const paintAll = (o = {}) => { for (const el of $('panel').querySelectorAll('canvas[data-m]')) paint(el, el.dataset.m, { ...o, dark: el.dataset.dark || null }); };
const traitRow = k => Zoo.parents(k).map(p => `<div class="trait">${img('t.' + p)}<span>${t('traits')[p]}</span></div>`).join('');

function morning() {
  const z = zoo, s = z.stat, egg = z.nextBase() && z.price('egg');
  const go = async () => { close(); if (z.day >= 3 && performance.now() - Ads.last >= 240000 && Ads.can('fullscreen')) await Ads.show('fullscreen'); z.next(); save(true); };
  panel(`<h2>${t('morning')}</h2><div class="stars">${[1, 2, 3].map(n => starSvg(n <= s.stars)).join('')}</div><div class="note" style="margin-top:0">${t(s.lost ? 'okay' : s.fled ? 'saved' : 'perfect')}${s.fled && z.price('door') !== null ? `<br><b style="color:#c2410c">${t('tipDoor')}</b>` : s.shown < 5 && z.day > 1 && z.price('lamp') !== null ? `<br><b style="color:#c2410c">${t('tipLamp')}</b>` : ''}</div>
    <div class="line sum"><span>${t('earned')}</span><b>+${short(s.earn * (s.doubled ? 2 : 1))}</b></div><div class="line"><span>${t('guests')}</span><b>${s.guests}</b></div><div class="line"><span>${t('shown')}</span><b>${s.shown}</b></div><div class="line"><span>${t('escaped')}</span><b>${s.fled || t('nobody')}</b></div><div class="line"><span>${t('bonus')}</span><b>+${short(s.bonus)}</b></div><div class="line"><span>${t('danger')}</span><span class="pips">${[1, 2, 3, 4, 5].map(n => `<i class="${n <= z.danger(z.day + 1) ? 'on' : ''}"></i>`).join('')}</span></div>${egg ? `<div class="eggbar"><i style="transform:scaleX(${Math.min(1, z.money / egg)})"></i><span>${t('nextEgg')}: ${short(Math.min(z.money, egg))} / ${short(egg)}</span></div>` : ''}
    <div style="height:10px"></div>${s.earn && !s.doubled && Ads.can('rewarded') ? adButton(t('double')) : ''}<button class="big">${t('next')}</button>`,
  { '.big': () => { go(); return true; }, '.adbtn': () => { Ads.show('rewarded', () => { zoo.doubleShift(); Sound.play('morning'); bump(); save(true); }).then(morning); return true; } });
}

// Карточки и окна, которые ждут своей очереди: новое правило, новый монстр, подарок.
const cards = [];
function nextCard() {
  if (!started || panelOpen || Ads.open || !cards.length) return; const c = cards.shift(); if (c.born) return bornPanel(c.born); if (c.dud) return dudPanel(c.dud); if (c.offline) return offlinePanel(c.offline); if (c.gift) return giftPanel(); if (c.all) return allPanel(); rulePanel(c.id);
}
function rulePanel(id) {
  const [title, text] = t('cards')[id]; panel(`<h2>${title}</h2><canvas class="pic" width="380" height="300"></canvas><div class="note" style="font-size:16px;color:#1d2540">${text}</div><button class="big">${t('ok')}</button>`, {}, { hold: 1000 });
  const x = $('panel').querySelector('canvas').getContext('2d'), dark = () => fill('#0b0d22', -95, -138, 190, 150), N = { time: 1, night: true, noShadow: true }; setCtx(x); x.setTransform(2, 0, 0, 2, 190, 276);
  const P = {
    night() { dark(); glow(38, -70, 95, '#ffdf8a', .75); monster('blink', 40, -4, .95, { ...N, lit: true }); guest(-60, 2, .95, 9, { time: 1, joy: true }); bubble(-58, -98, .8, 'm:blink', 0, false); },
    sneak() { dark(); glow(-52, -120, 55, '#ff3040', 1); dot(-52, -112, 10, '#ff5060', 3); monster('blink', 0, -2, 1, { ...N, esc: .6 }); glow(0, -70, 60, '#ff9a2e', .4); },
    strong() { dark(); glow(-30, -60, 90, '#ff3040', .5); monster('blink', -34, -2, 1.05, { ...N, esc: .8 }); g.save(); g.translate(56, -52); g.scale(1.9, 1.9); UPICON.door(); g.restore(); path('M44-62 56-50 48-40 62-28', null, 3); },
    show() { fill('#1a1d3d', -95, -138, 190, 150); glow(0, -55, 115, '#ffdf8a', .7); monster('sing', 0, -8, .95, { time: 1, happy: true, noShadow: true }); g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 13; g.beginPath(); g.arc(0, -60, 62, 0, 7); g.stroke(); g.strokeStyle = '#ffd23f'; g.lineWidth = 8; g.beginPath(); g.arc(0, -60, 62, -1.57, 3.2); g.stroke(); drawHand(18, -40, 0); },
    photo() { monster('volt', 42, -4, .9, { time: 1, night: true, lit: true, esc: .3 }); guest(-52, 2, 1.1, 14, { time: 1, photo: true }); bubble(-52, -105, -1, 'camera', 0, false); },
    tired() { monster('blink', -30, -4, .95, { time: 1, tired: true }); bubble(50, -85, -1, 'curtain', 0, false); },
    breed() { monster('volt', -62, -46, .5, { time: 1 }); monster('blink', 62, -46, .5, { time: 1 }); label('+', 0, -80, 34, '#ffd23f'); monster('volt.blink', 0, 0, .72, { time: 1, happy: true }); },
    hall() { fill('#cfe3ea', -95, -30, 190, 42); fill('#2f7fb8', -95, -14, 190, 14); robot(-6, -2, 1.15, .6); guest(-66, 4, .8, 8, { time: 1, joy: true }); guest(66, 4, .8, 15, { time: 1, joy: true }); },
    alarm() { dark(); glow(0, -112, 90, '#ff3040', 1); round(-62, -132, 58, 30, 9, '#34406a', INK, 3); label('1', -33, -117, 18, '#fff'); round(4, -132, 58, 30, 9, '#ff4d5e', INK, 3); label('2', 33, -117, 18, '#fff'); drawHand(40, -108, 0); robot(-50, 0, .75, .6); monster('blink', 34, 0, .68, { ...N, run: true }); },
    steal() { dark(); glow(50, -50, 90, '#ffdf8a', .9); monster('goose', -10, -2, .95, { time: 1.1, night: true, lit: true, run: true, noShadow: true }); g.save(); g.translate(40, -46); g.scale(1.8, 1.8); g.rotate(.5); UPICON.lamp(); g.restore(); },
    plan() { for (const [a, b, k] of [[-56, -74, 'blink'], [0, -74, 'copy'], [-56, -14, 'volt'], [0, -14, 'sing']]) { round(a - 26, b - 52, 52, 56, 8, '#4a5a86', INK, 3); monster(k, a, b, .4, { time: 1, noShadow: true }); } round(40, -70, 52, 56, 8, '#ffd23f', INK, 3); monster('volt.blink', 66, -18, .4, { time: 1, noShadow: true }); path('M34-42H26M30-47 25-42 30-37', null, 3); },
  }; P[id]();
}
function bornPanel(k) {
  const m = zoo.owned(k), mixed = Zoo.hybrid(k), rare = Zoo.RARE.includes(k), room = m.slot < 0 ? -1 : Math.floor(m.slot / 4), txt = !mixed && t('hatch')[k]; Sound.play('born');
  panel(`<h2>${t(mixed ? 'bornHybrid' : rare ? 'bornRare' : 'born')}</h2><div class="born ${mixed ? 'mix' : rare ? 'rare' : ''}"><i></i><canvas width="360" height="330" data-m="${k}"></canvas></div><h3>${nameOf(k)}</h3>${mixed ? traitRow(k) : `<div class="note" style="font-size:15.5px;color:#1d2540;margin:4px 0 8px">${txt || ''}</div>`}<div class="note" style="margin:6px 0 10px">${room < 0 ? t('waits') : `${t('livesIn')} ${t('hallN')} ${room + 1}`}</div><button class="big">${t('ok')}</button>`, {}, { hold: 1000 });
  const el = $('panel').querySelector('canvas'), from = performance.now(); (function dance() { if (!el.isConnected || !panelOpen) return; const T = (performance.now() - from) / 1000, k2 = Math.min(1, T * 3); paint(el, k, { time: T + 1, happy: T > .4 && T % 3 < 1.6, zoom: .72 + .16 * k2 }); requestAnimationFrame(dance); })();
}
function dudPanel(k) { panel(`<h2>${t('eggTitle')}</h2><canvas class="face" width="220" height="220" data-m="${k}"></canvas><div class="note" style="font-size:16px;color:#1d2540">${t('dud')} <b>${nameOf(k)}</b><br>${zoo.rareLeft().length ? t('dudNext') : ''}</div><button class="big">${t('ok')}</button>`); paint($('panel').querySelector('canvas'), k, { happy: true }); }
function allPanel() { Sound.play('born'); panel(`<h2>${t('all')}</h2><div class="stars">${starSvg(1)}${starSvg(1)}${starSvg(1)}</div><button class="big">${t('ok')}</button>`); }
function eggPanel() {
  const z = zoo, p = z.price('egg'), ch = Math.round(z.chance(false) * 100), open = boost => { const ok = z.crack(boost); if (ok) { shopList = ''; save(true); } };
  panel(`<h2>${t('eggTitle')}</h2><div class="eggs">${Zoo.RARE.map(k => `<canvas width="170" height="170" data-m="${k}" ${z.owned(k) ? '' : 'data-dark="#8d9abf"'}></canvas>`).join('')}</div><div class="note" style="font-size:15px;color:#1d2540">${t('eggText')}</div><div class="line sum"><span>${t('eggChance')}</span><b>${ch}%</b></div><div style="height:10px"></div>
    ${ch < 100 && z.money >= p && Ads.can('rewarded') ? adButton(t('eggAd')) : ''}<button class="big" ${z.money >= p ? '' : 'disabled'}>${t('open')} · ${short(p)}</button><button class="flat">${t('close')}</button>`,
  { '.big': () => open(false), '.flat': () => {}, '.adbtn': () => { let ok = false; Ads.show('rewarded', () => { ok = true; }).then(() => { if (ok) { close(); open(true); } }); return true; } }); paintAll();
}

// Лаборатория: первый выбранный даёт тело, второй — лицо. Готовый гибрид до рождения виден только силуэтом.
let mixA = null, mixB = null;
function labPanel(keep) {
  const z = zoo, state = z.breedState(mixA, mixB), key = mixA && mixB ? mixA + '.' + mixB : '', dark = '#5b6794'; fresh = fresh && true;
  if (z.brew) return panel(`<h2>${t('lab')}</h2><div class="born mix"><i></i><canvas width="360" height="330" data-m="${z.brew.k}" data-dark="${dark}"></canvas></div><div class="note" style="font-size:16px;color:#1d2540">${t('brewing')}<br>${t('labBusy')}</div>${Ads.can('rewarded') ? adButton(t('labNow')) : ''}<button class="big">${t('ok')}</button>`, { '.adbtn': () => { let ok = false; Ads.show('rewarded', () => { ok = true; }).then(() => { if (ok) { close(); zoo.hatchNow(); save(true); } }); return true; } }), paintAll({ zoom: .82 });
  const slot = (k, name) => `<div class="slot ${k ? 'on' : ''}"><canvas width="170" height="170" data-m="${k || ''}"></canvas><span>${t(name)}</span></div>`;
  panel(`<h2>${t('lab')}</h2><div class="note" style="margin:0 0 8px">${t('labText')}</div><div class="mix">${slot(mixA, 'body')}<button class="swap" aria-label="⇄">⇄</button>${slot(mixB, 'face')}<div class="slot res"><canvas width="170" height="170" data-m="${key}" data-dark="${state === 'have' ? '' : dark}"></canvas><span>${state === 'have' ? nameOf(z.ownPair(key).k) : key ? '???' : '='}</span></div></div>
    <div class="pick">${Zoo.PURE.map(k => { const m = z.owned(k), l = m ? z.level(k) : 0; return `<button data-p="${k}" class="${k === mixA || k === mixB ? 'sel' : ''}" ${m && l >= Zoo.LOVE ? '' : 'disabled'}><canvas width="120" height="120" data-m="${k}" ${m ? '' : `data-dark="${dark}"`}></canvas><small>${m ? `<u>♥</u> ${Math.min(l, Zoo.LOVE)}/${Zoo.LOVE}` : '???'}</small></button>`; }).join('')}</div>
    <div class="note" style="margin:8px 0">${t(state === 'have' ? 'labHave' : state === 'pick' ? z.canBreedAny() ? 'labPick' : 'labLove' : state === 'poor' ? 'poor' : 'labBusy')} · ${t('hybrids')}: ${z.hybrids}/${Zoo.PAIRS.length}</div><button class="big" ${state === 'ok' ? '' : 'disabled'}>${t('mix')} · ${short(z.breedPrice())}</button><button class="flat">${t('close')}</button>`,
  { '.big': () => { if (z.breed(mixA, mixB)) { mixA = mixB = null; save(true); labPanel(); return true; } return true; }, '.flat': () => {}, '.swap': () => { [mixA, mixB] = [mixB, mixA]; labPanel(true); return true; }, '[data-p]': el => { const k = el.dataset.p; if (k === mixA) mixA = null; else if (k === mixB) mixB = null; else if (!mixA) mixA = k; else mixB = k; labPanel(true); return true; } }, { wide: true, keep }); paintAll();
}

// План: нажал на одного, потом на другого — поменялись местами.
let held1 = null;
function planPanel(keep) {
  const z = zoo, same = (a, b) => a && b && (a.k ? a.k === b.k : a.slot === b.slot), who = q => q && (q.k ? z.owned(q.k) : z.all.find(m => m.slot === q.slot)), sel = who(held1);
  const tile = (m, slot) => `<button class="tile ${same(held1, m ? { k: m.k } : { slot }) ? 'sel' : ''}" data-q="${m ? m.k : ''}" data-slot="${slot}"><canvas width="140" height="140" data-m="${m ? m.k : ''}"></canvas><span>${m ? Zoo.parents(m.k).map(p => img('t.' + p)).join('') : '+'}</span></button>`;
  const spare = z.all.filter(m => m.slot < 0), can = z.phase === 'day' && !z.show || z.phase === 'morning';
  panel(`<h2>${t('plan')}</h2><div class="info">${sel ? `<b>${nameOf(sel.k)}</b> <u>♥</u>${z.level(sel.k)}${traitRow(sel.k)}` : `<div class="note" style="margin:0">${t('planText')}${z.rooms > 1 ? `<br>${t('planHint')}` : ''}</div>`}</div>
    ${[...Array(z.rooms).keys()].map(r => `<div class="hall h${r}"><b>${t('hallN')} ${r + 1}</b><div>${[0, 1, 2, 3].map(i => tile(z.all.find(m => m.slot === r * 4 + i), r * 4 + i)).join('')}</div></div>`).join('')}${spare.length ? `<div class="hall"><b>${t('reserve')}</b><div>${spare.map(m => tile(m, -1)).join('')}</div></div>` : ''}<button class="big">${t('close')}</button>`,
  { '.big': () => { held1 = null; }, '.tile': el => { if (!can) return true; const q = el.dataset.q ? { k: el.dataset.q } : { slot: +el.dataset.slot }; if (!held1) held1 = q; else if (same(held1, q)) held1 = null; else { const a = held1; held1 = null; if (z.swap(a, q)) { Sound.play('hatch'); save(true); } else Sound.play('poor'); } planPanel(true); return true; } }, { wide: true, keep }); paintAll();
}
function diary() {
  fresh = false; const z = zoo, dark = '#8d9abf';
  panel(`<h2>${t('diary')}</h2><div class="note" style="margin:0">${t('diaryText')}<br><b>${t('found')}: ${z.all.length}/${Zoo.PURE.length + Zoo.PAIRS.length}</b></div><div class="zoo">${Zoo.PURE.map(k => { const has = z.owned(k); return `<div class="rec"><canvas width="168" height="168" data-m="${k}" ${has ? '' : `data-dark="${dark}"`}></canvas><b>${has ? nameOf(k) : '???'}</b><ul>${!has && Zoo.RARE.includes(k) ? `<li class="no">${t('rares')}</li>` : Zoo.CLUES[k].map(c => z.knows(k, c) ? `<li>✔ ${t('clues')[k][c]}</li>` : `<li class="no">? ${t('unknown')}</li>`).join('')}</ul></div>`; }).join('')}</div>
    <h3>${t('hybrids')} ${z.hybrids}/${Zoo.PAIRS.length}</h3><div class="grid">${Zoo.PAIRS.map(q => { const m = z.ownPair(q); return `<div><canvas width="140" height="140" data-m="${m ? m.k : q.replace('+', '.')}" ${m ? '' : `data-dark="${dark}"`}></canvas><small>${m ? nameOf(m.k) : '???'}</small></div>`; }).join('')}</div><button class="big">${t('close')}</button>`, {}, { wide: true }); paintAll();
}
function giftPanel() {
  const z = zoo, d = today(); if (!z.giftReady(d)) return; const s = z.nextStreak(d); panel(`<h2>${t('gift')}</h2><div class="week">${[1, 2, 3, 4, 5, 6, 7].map(n => `<div class="${n < s ? 'was' : n === s ? 'now' : ''}">${img(n === 3 || n === 7 ? 'gift' : 'coin')}<b>${n < s ? '✔' : short(z.giftPrize(n))}</b></div>`).join('')}</div><div class="note">${t('giftText')}</div><button class="big">${t('take')} +${short(z.giftPrize(s))}</button>`, { '.big': () => { const n = z.takeGift(d); if (n) reward(n); } });
}
function offlinePanel(n) {
  const give = k => { zoo.gain(n * k); reward(n * k); }; panel(`<h2>${t('offline')}</h2><div class="note">${t('offlineText')}</div><div class="line sum"><span>${t('earned')}</span><b>+${short(n)}</b></div><div style="height:12px"></div>${Ads.can('rewarded') ? adButton(t('double')) : ''}<button class="big">${t('take')}</button>`,
    { '.big': () => give(1), '.adbtn': () => { let ok = false; Ads.show('rewarded', () => { ok = true; give(2); }).then(() => { if (ok) close(); }); return true; } });
}
function reward(n) { Sound.play('morning'); const x = zoo.W / 2, y = zoo.H / 2 - 30; View.float(x, y, '+' + short(n), '#ffd23f', 32); View.burst(x, y, 60, View.PARTY, 1.6); bump(); save(true); }

// ——— События правил: звук и эффекты ———
const PLAIN = { pay: 'pay', need: 'need', fed: 'fed', gross: 'gross', poor: 'poor', flash: 'flash', curtain: 'curtain', dusk: 'dusk', escape: 'escape', caught: 'caught', shock: 'shock', lampOff: 'lampOff', lampOn: 'lampOn', cry: 'cry', hush: 'hush', calm: 'calm', shatter: 'shatter', knock: 'knock', lost: 'lost', morning: 'morning', buy: 'buy', hide: 'hide', tired: 'need', shoo: 'tap', pet: 'hush', menu: 'tap', unmask: 'caught', mistake: 'gross', night: 'nightfall', shown: 'fed', wish: 'need', bored: 'gross', level: 'hatch', ready: 'clue', show: 'hatch', spot: 'tap', showMiss: 'poor', showEnd: 'morning', foundCopy: 'caught', clue: 'clue', birds: 'birds', coo: 'coo', bite: 'gross', steal: 'honk', returned: 'caught', dropped: 'honk', fruitOff: 'plop', fruitOn: 'zen', alarm: 'alarm', enter: 'enter', brew: 'brew', build: 'born', goal: 'morning' };
function bump() { const m = $('money'); m.classList.remove('bump'); void m.offsetWidth; m.classList.add('bump'); }
function react() {
  for (const e of zoo.events.splice(0)) {
    if (PLAIN[e.k]) Sound.play(PLAIN[e.k]); const c = e.cell !== undefined ? View.cellTop(e.cell) : null, mid = [zoo.W / 2, zoo.H / 2 - 30];
    switch (e.k) {
      case 'day': save(); Sound.night = false; View.redraw(); View.clear(); break;
      case 'pay': { const p = zoo.at(e.u, e.lane); View.float(p[0], p[1] - 66, '+' + short(e.n), e.happy ? '#ffd23f' : '#fff3cc', e.happy ? 22 : 18); if (e.happy) View.burst(p[0], p[1] - 50, 8, ['#ffd23f', '#fff']); bump(); break; }
      case 'idle': { const el = $('tabs').children[e.room]; if (el) { const s = el.querySelector('small'); s.textContent = '+' + short(e.n); s.classList.remove('up'); void s.offsetWidth; s.classList.add('up'); } break; }
      case 'fed': View.float(c[0], c[1], t('yum') + (e.n ? ' +' + short(e.n) : ''), '#8dff9e', 26); View.burst(c[0], c[1] + 40, 30, View.PARTY, 1.1); bump(); break;
      case 'gross': View.float(c[0], c[1], t('yuck'), '#ff7b88', 26); View.shake(.12); break;
      case 'clue': fresh = true; say(`${t('newClue')}: ${t('clues')[e.kind][e.clue]}`, 3600); View.float(mid[0], mid[1], '+' + short(e.n), '#ffd23f', 24); bump(); break;
      case 'flash': View.flash(); break;
      case 'shoo': { const q = zoo.guests.find(o => o.id === e.id), p = zoo.at(q.u, q.lane); View.float(p[0], p[1] - 70, t('shoo'), '#fff', 18); break; }
      case 'pet': View.float(c[0], c[1] + 20, '♥', '#ff6f8e', 34); View.burst(c[0], c[1] + 50, 6, ['#ff6f8e', '#ffd3e6'], .7); break;
      case 'empty': if (zoo.all.some(m => m.slot < 0) || zoo.rooms > 1) { held1 = { slot: zoo.room * 4 + e.cell }; planPanel(); } break;
      case 'poor': say(t('poor'), 1200); break;
      case 'buy': say(t(e.key + '.got'), 3000); View.float(mid[0], mid[1], t('bought'), '#8dff9e', 26); View.burst(mid[0], mid[1], 30); save(); break;
      case 'build': shopList = ''; View.burst(mid[0], mid[1], 80, View.PARTY, 1.8); if (e.what === 'bot') { View.float(mid[0], mid[1], t('bought'), '#8dff9e', 26); say(t('bot.got'), 4000); } setTimeout(() => View.resize(), 0); save(); break;
      case 'born': View.redraw(); shopList = ''; fresh = true; cards.unshift({ born: e.kind }); if (zoo.all.length === Zoo.PURE.length + Zoo.PAIRS.length) cards.push({ all: true }); if (c) { View.burst(c[0], c[1] + 50, 70, View.PARTY, 1.6); View.shake(.2); } save(); break;
      case 'dud': cards.unshift({ dud: e.kind }); break;
      case 'moved': View.redraw(); break;
      case 'closing': say(t('closing'), 1800); break;
      case 'unmask': { const p = zoo.at(e.u, .5); View.float(p[0], p[1] - 60, `${t('unmask')} +${short(e.n)}`, '#8dff9e', 26); View.burst(p[0], p[1], 40); break; }
      case 'mistake': { const p = zoo.at(e.u, .5); View.float(p[0], p[1] - 60, t('mistake'), '#ff7b88', 26); break; }
      case 'night': Sound.night = true; tip = null; break;
      case 'enter': View.slide(); View.clear(); tip = null; break;
      case 'shown': View.flash(); zoo.tour.cheer = zoo.t + 1; View.float(e.x, e.y - 40, (e.combo > 1 ? `×${e.combo}  ` : '') + '+' + short(e.n), '#ffd23f', 28); View.burst(e.x, e.y - 20, 34); bump(); break;
      case 'bored': { const p = zoo.at(zoo.tour.u, .8); View.float(p[0], p[1] - 80, t('bored'), '#ff9aa4', 19); break; }
      case 'card': cards.push({ id: e.id }); break;
      case 'level': if (c) { View.float(c[0], c[1] + 30, `${t('level')} ${e.lv}!`, '#ff9ad6', 30); View.burst(c[0], c[1] + 60, 60, ['#ff4d6e', '#ff9ad6', '#ffd23f', '#fff'], 1.5); View.shake(.15); } break;
      case 'goal': View.float(mid[0], mid[1] - 20, `${t('goalDone')} +${short(e.n)}`, '#8dff9e', 28); View.burst(mid[0], mid[1], 50, View.PARTY, 1.5); bump(); break;
      case 'show': View.shake(.2); break;
      case 'trick': Sound.play(e.combo % 4 ? 'pay' : 'fed'); View.float(c[0], c[1], `×${e.combo} +${short(e.n)}`, '#ffd23f', 24 + Math.min(10, e.combo)); View.burst(c[0], c[1] + 50, 26, View.PARTY, 1.2); bump(); break;
      case 'showEnd': View.float(mid[0], mid[1], `${t('showSum')}: +${short(e.n)}`, '#8dff9e', 30); View.burst(mid[0], mid[1], 90, View.PARTY, 1.9); bump(); break;
      case 'escape': View.shake(.4); View.burst(c[0], c[1] + 60, 40, ['#dff6ff', '#9fdcf5', '#fff'], 1.4); say(`${nameOf(e.kind)} ${t(e.mode === 'blink' ? 'escBlink' : 'escVolt')}`, 5000); break;
      case 'alarm': View.shake(.25); break;
      case 'caught': tip = null; View.float(e.x, e.y - 40, t('caught'), '#8dff9e', 28); View.burst(e.x, e.y, 40); break;
      case 'foundCopy': View.float(e.x, e.y - 60, `${t('unmask')} +${short(e.n)}`, '#8dff9e', 26); View.burst(e.x, e.y - 20, 40); bump(); break;
      case 'shock': View.float(e.x, e.y - 40, t('shock'), '#d8ff5e', 26); View.shake(.25); break;
      case 'lampOff': say(t('off'), 2500); View.shake(.15); break;
      case 'steal': View.shake(.35); View.float(mid[0], mid[1], t('honk'), '#ff9a2e', 38); break;
      case 'returned': View.float(e.x, e.y - 60, `${t('returned')} +${short(e.n)}`, '#8dff9e', 28); View.burst(e.x, e.y - 30, 50, ['#fff', '#dfe6f5', '#ff9a2e'], 1.3); bump(); break;
      case 'dropped': View.float(e.x, e.y - 50, t('dropped'), '#ff9aa4', 20); break;
      case 'fruitOff': View.float(c[0], c[1] + 20, '…', '#ff9f2e', 34); break;
      case 'fruitOn': View.float(c[0], c[1] + 10, t('zen'), '#ffc27a', 26); View.burst(c[0], c[1] + 20, 14, ['#ff9f2e', '#4fc46a', '#fff'], .8); break;
      case 'coo': View.float(e.x, e.y - 14, t('coo'), '#fff', 20); View.burst(e.x, e.y, 10, ['#9fb0cf', '#c5d2ea', '#fff'], .8); break;
      case 'bite': View.float(c[0], c[1] + 10, t('bite'), '#ff7b88', 26); View.burst(c[0], c[1] + 50, 30, ['#e8a548', '#ffe3ae', '#fff'], 1); View.shake(.2); break;
      case 'cry': if (!zoo.knows('sing', 'cry')) say(t('cry'), 5000); break;
      case 'calm': View.burst(c[0], c[1] + 40, 24, ['#ff8fc4', '#fff']); if (tip && tip.s === t('cry')) tip = null; break;
      case 'shatter': View.shake(.4); View.flash(); say(t('shatter'), 3000); break;
      case 'knock': View.float(e.x, e.y - 14, t('knock'), '#cdd7f2', 16); break;
      case 'lost': View.float(mid[0] + 60, mid[1], `${nameOf(e.kind)} ${t('lost')}${e.n ? ' −' + short(e.n) : ''}`, '#ff7b88', 20); tip = null; break;
      case 'morning': Sound.night = false; tip = null; save(true); notify(p => p.score && p.score(Math.floor(zoo.total))); setTimeout(morning, 700); break;
    }
  }
}

// ——— Ввод и пауза ———
const canvas = $('scene'); let down = false;
canvas.addEventListener('pointerdown', e => { e.preventDefault(); Sound.start(); mouse = e.pointerType === 'mouse'; if (blocked()) return; down = true; const p = View.toWorld(e.clientX, e.clientY); zoo.tap(p[0], p[1], mouse ? 26 : 34); });
canvas.addEventListener('pointermove', e => { if (blocked() || !(down || e.pointerType === 'mouse')) return; const p = View.toWorld(e.clientX, e.clientY); zoo.aim(p[0], p[1]); });
addEventListener('pointerup', () => { down = false; Sound.start(); }, true); addEventListener('pointercancel', () => { down = false; });
const click = (id, fn) => { $(id).onclick = e => { if (blocked()) return; Sound.start(); Sound.play('tap'); fn(e); }; };
$('shop').addEventListener('click', e => { const el = e.target.closest('.card'); if (!el || blocked()) return; Sound.start(); if (el.dataset.k === 'egg' && !zoo.nextBase()) { if (zoo.phase === 'day' && !zoo.show) { Sound.play('tap'); eggPanel(); } } else zoo.buy(el.dataset.k); });
$('tabs').addEventListener('click', e => { const el = e.target.closest('button'); if (!el || blocked()) return; Sound.start(); zoo.enter(+el.dataset.r); });
$('cheer').onclick = () => { if (blocked()) return; Sound.start(); zoo.startShow(); };
click('diaryBtn', diary); click('labBtn', () => { if (zoo.phase === 'day' && !zoo.show) labPanel(); }); click('planBtn', () => { if (zoo.phase === 'day' && !zoo.show) { held1 = null; planPanel(); } });
$('soundBtn').onclick = () => { Sound.on = !soundOn(); notify(p => p.mute && p.mute(!Sound.on)); focus(); Sound.start(); store.set(KEY + '.sound', Sound.on ? '1' : '0'); buildUi(); };
$('langBtn').onclick = () => { setLang(lang === 'ru' ? 'en' : 'ru'); store.set(KEY + '.lang', lang); buildUi(); };
$('start').lastElementChild.onclick = () => { if (Ads.open) return; $('start').remove(); started = true; Sound.start(); Sound.play('morning'); const n = zoo.offline(); if (n > 0) cards.push({ offline: n }); if (zoo.giftReady(today())) cards.push({ gift: true }); };
let wasPlaying = null, wasHidden = false, last = 0, saveIn = 5;
function focus() { Sound.quiet = away || held || document.hidden || Ads.open || !!(provider && provider.muted); if (document.hidden && !wasHidden) save(true); wasHidden = document.hidden; }
Ads.onChange = () => { if (!Ads.open) away = false; focus(); }; // после ролика фокус мог остаться в его окне
function hold(on) { held = on; heldAt = performance.now(); focus(); }
addEventListener('blur', () => { away = true; down = false; focus(); }); addEventListener('focus', () => { away = false; focus(); });
addEventListener('pointerdown', () => { if (held && !Ads.open && performance.now() - heldAt > 1500) held = false; away = false; focus(); }, true); // касание игры снимает и забытую площадкой паузу
document.addEventListener('visibilitychange', focus); addEventListener('pagehide', () => save(true)); addEventListener('contextmenu', e => e.preventDefault());

function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000 || 0), stop = blocked(); last = now;
  if (!stop) { zoo.update(dt); if ((saveIn -= dt) <= 0) { saveIn = 5; save(); } } if (stop === wasPlaying || wasPlaying === null) { wasPlaying = !stop; notify(p => p.playing && p.playing(!stop)); }
  react(); nextCard(); Sound.danger = zoo.phase === 'night' ? Math.max(0, ...zoo.monsters.map(m => m.out ? 1 : Math.min(1, m.esc))) : 0; Sound.tick();
  shownMoney += (zoo.money - shownMoney) * Math.min(1, dt * 12); if (Math.abs(zoo.money - shownMoney) < .6) shownMoney = zoo.money;
  ui(); if (!started) zoo.t += dt; View.draw(zoo, stop && started ? 0 : dt, { hand });
}
async function boot() {
  const limit = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Error('timeout')), ms))]);
  if (provider) try { provider.hold = hold; provider.sound = () => { focus(); buildUi(); }; await limit(provider.connect(), 10000); } catch { provider = null; held = false; }
  const q = provider ? new URLSearchParams() : new URLSearchParams(location.search); // ?new и ?lang — только для локального запуска
  setLang(q.get('lang') || store.get(KEY + '.lang') || (provider && provider.language) || navigator.language || 'en'); Sound.on = store.get(KEY + '.sound') !== '0'; if (!Sound.on) notify(p => p.mute && p.mute(true));
  let s = null; try { s = JSON.parse(store.get(KEY)); } catch { s = null; }
  if (provider && provider.load) try { const cloud = await limit(provider.load(), 6000); cloudOk = true; if (cloud && (!s || (cloud.total || 0) > (s.total || 0))) s = cloud; } catch { /* остаёмся на локальном сохранении */ }
  if (q.has('new')) s = null; zoo = Zoo.create(s); shownMoney = zoo.money; $('load').remove(); $('start').hidden = false; View.resize(zoo); buildUi(); focus(); new ResizeObserver(() => View.resize()).observe($('stage')); addEventListener('resize', () => View.resize()); requestAnimationFrame(loop);
  notify(p => p.ready && p.ready()); Ads.show('preloader'); // без площадки или без такого ролика ничего не делает
}
boot();
