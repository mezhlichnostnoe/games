// Гайд: короткие страницы «что делать». Открывается кнопкой «?» в любой момент сразу на нужной странице. На первом запуске показывает только первую. Картинки: guide-pics.js.
// main.js зовёт Guide.open(страница, { done, start }) и смотрит Guide.on: пока гайд открыт, игра стоит.
window.Guide = (() => {
  'use strict';
  const EN = !/^(ru|be|kk|uk|uz)/i.test(new URLSearchParams(location.search).get('lang') || window.LANG || navigator.language || 'ru'), L = (ru, en) => (EN ? en : ru);
  const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches; // на компьютере палец заменяет мышь
  // marks: метка пальца на картинке, место берётся из guide-pics.js по имени key. hold держать, tap коснуться, drag вести, merge перетащить к to, spot просто подпись.
  const PAGES = [
    { title: L('Довези поезд до рассвета', 'Get the train through the night'),
      steps: [L('Дорога', 'Road'), L('Город', 'Town'), L('Погоня', 'Chase'), L('Рассвет', 'Dawn')],
      intro: L('Ты ведёшь поезд через ночь. За ним гонятся твари, и остановит их только солнце.', 'You drive a train through the night. Beasts hunt it, and only the sun can stop them.'),
      text: [mouse ? L('<b>Держи кнопку мыши на цели</b>, и машинист будет стрелять туда. Остальное игра подскажет по пути.', '<b>Hold the mouse button on a target</b> and the driver will shoot it. The game explains the rest along the way.') : L('<b>Держи палец на цели</b>, и машинист будет стрелять туда. Остальное игра подскажет по пути.', '<b>Press and hold a target</b> and the driver will shoot it. The game explains the rest along the way.')],
      note: L('Подробный гайд всегда под кнопкой «?».', 'The full guide is always behind the “?” button.'), marks: [] },
    { title: L('Дорога', 'The road'), marks: [{ key: 'wall', kind: 'hold', name: L('завал', 'barricade') }, { key: 'bag', kind: 'tap', name: L('мешок', 'bag') }],
      text: [L('<b>Завалы и камни.</b> Держи на них палец, пока не рассыплются, иначе они ударят по поезду.', '<b>Barricades and rocks.</b> Press and hold until they break, or they will hit the train.'), L('<b>Мешки и люди у путей.</b> Коснись, чтобы подобрать.', '<b>Bags and people by the track.</b> Tap to pick them up.'),
        L('<b>Горящий мост.</b> Держишь палец, давление растёт, отпускаешь, падает. Чем дольше стрелка в зелёном, тем больше вагонов проскочит.', '<b>Burning bridge.</b> Hold to raise the pressure, let go to lower it. The longer the needle stays in the green, the more wagons make it across.')] },
    { title: L('Город', 'The town'), marks: [{ key: 'hero', kind: 'drag' }],
      text: [mouse ? L('<b>Иди:</b> веди мышью с зажатой кнопкой или жми WASD. Постой у освещённого дома, потом отнеси добычу к поезду.', '<b>Move:</b> drag with the mouse or use WASD. Stand by a lit doorway, then carry the loot to the train.') : L('<b>Веди пальцем</b> по экрану, чтобы идти. Постой у освещённого дома, потом отнеси добычу к поезду.', '<b>Drag your finger</b> to walk. Stand by a lit doorway, then carry the loot to the train.'),
        L('<b>Тяжёлый мешок</b> замедляет: много не набирай, если рядом твари. <b>Хватает угля?</b> Иди к светящейся двери кабины. Лишний уголь приблизит рассвет.', '<b>A heavy load</b> slows you down, so travel light near beasts. <b>Enough coal?</b> Go to the lit cab door. Extra coal brings dawn closer.'), L('<b>Шум растёт.</b> Когда полоска сверху заполнится, придёт орда.', '<b>Too much noise</b> attracts the horde. Watch the bar at the top.')] },
    { title: L('Мастерская', 'The workshop'), marks: [{ key: 'wagon', kind: 'spot', name: L('вагон', 'wagon') }, { key: 'armor', kind: 'spot', name: L('броня', 'armour') }, { key: 'rifle', kind: 'spot', name: L('винтовка', 'rifle') }, { key: 'fix', kind: 'spot', name: L('починка', 'repairs') }],
      text: [L('<b>Детали тратят здесь.</b> Подойди к мастеру и постой рядом, остальное он сделает сам.', '<b>Spend scrap here.</b> Walk up to a worker and stand still. They do the rest.'), L('<b>Новый вагон</b> даёт место для двух пушек и принимает удары на себя. У особых вагонов есть свои умения.', '<b>A new wagon</b> holds two more guns and soaks up damage. Special wagons have powers of their own.')] },
    { title: L('Вагоны', 'The wagons'), marks: [{ key: 'gunB', to: 'gunA', kind: 'merge' }, { key: 'fire', kind: 'hold', name: L('огонь', 'fire') }],
      text: [L('<b>У каждого вагона своя прочность.</b> Когда она кончится, вагон оторвётся вместе с пушками.', '<b>Each wagon has its own health.</b> At zero it breaks off, guns and all.'), L('<b>Перетащи пушки</b> на другие крыши, пока он держится. На огонь нажми и держи, пар его собьёт.', '<b>Drag the guns</b> to other roofs before it goes. Press and hold a fire to put it out with steam.'),
        L('<b>Целые вагоны</b> в конце рейса приносят монеты.', '<b>Wagons that reach the end</b> of the route earn you coins.')] },
    { title: L('Погоня', 'The chase'), marks: [{ key: 'foe', kind: 'hold' }, { key: 'gunB', to: 'gunA', kind: 'merge' }],
      text: [mouse ? L('<b>Держи кнопку мыши</b> на тварях, машинист стреляет туда.', '<b>Hold the mouse button</b> on beasts and the driver shoots them.') : L('<b>Держи палец</b> на тварях, машинист стреляет туда.', '<b>Press and hold</b> beasts and the driver shoots them.'),
        L('<b>Пушки на крышах</b> бьют сами. Две одинаковые соедини в одну посильнее.', '<b>Roof guns</b> fire on their own. Drag two of a kind together to make a stronger one.'), L('Продержись, пока полоска сверху не дойдёт до рассвета.', 'Hold on until the bar at the top reaches dawn.'),
        L('<b>Особые ночи.</b> Звёзды и молнии сбивай так же: держи палец на кольце.', '<b>Special nights.</b> Shoot falling stars and catch lightning the same way: press and hold the ring.')] },
    { title: L('Босс', 'The boss'), marks: [{ key: 'ring', kind: 'hold', name: L('сбивай удар', 'break the attack') }],
      text: [L('<b>Кольцо</b> показывает, где босс готовит удар. Держи на нём палец, пока кольцо не закрылось.', '<b>A ring</b> shows where the boss is about to strike. Press and hold it before it closes.'), L('<b>Удар сорван?</b> Босс оглушён и получает больше урона.', '<b>Attack broken?</b> The boss is stunned and takes extra damage.'),
        L('<b>На каждом рейсе свой босс.</b> Сильный даёт вдвое больше монет и трофей на паровоз.', '<b>Every route has its own boss.</b> The stronger version pays double and leaves a trophy on your engine.')] },
    { title: L('Между рейсами', 'Between runs'), marks: [],
      text: [L('<b>Монеты остаются</b>, даже если поезд не доехал. В депо на них улучшают поезд, винтовку и пушки.', '<b>You keep your coins</b> even if the train doesn\'t make it. Spend them at the depot on the train, the rifle and the guns.'), L('<b>Поражение не зря.</b> Команда набирается опыта: на этом рейсе поезд станет крепче, а пушки сильнее.', '<b>A loss still counts.</b> The crew learns: on that route your train gets tougher and your guns hit harder.'),
        L('<b>Спасённые люди</b> после победы поселятся в депо и будут помогать с самого старта.', '<b>People you rescue</b> settle at the depot after a win and help from the very start.')] },
  ];
  const css = `
  #guide { position: fixed; inset: 0; z-index: 5; display: none; align-items: center; justify-content: center; padding: 10px; background: #080706d9; touch-action: pan-y; }
  #guide.on { display: flex; }
  #guide .card { position: relative; display: flex; flex-direction: column; width: min(430px, 100%); max-height: 100%; overflow: hidden; border-radius: 9px; background: var(--rivets), var(--plate); box-shadow: inset 0 0 0 2px var(--brass), 0 18px 60px #000b; }
  #guide .pic { position: relative; flex: none; width: 100%; aspect-ratio: 8 / 5; overflow: hidden; background: #1a1614; }
  #guide .pic img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; animation: gIn .35s both; }
  @keyframes gIn { from { opacity: 0; transform: scale(1.05); } to { opacity: 1; transform: none; } }
  #guide .body { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 14px 18px 4px; }
  #guide h3 { margin: 0 0 8px; font-size: 23px; line-height: 1.15; font-weight: 400; font-family: var(--cap); color: var(--gold); }
  #guide p { margin: 0 0 8px; font-size: 15px; line-height: 1.38; font-weight: 500; color: #dcd3c4; }
  #guide p b { color: #fff; font-weight: 700; }
  #guide .steps { display: flex; gap: 14px; margin: 2px 0 11px; }
  #guide .steps span { position: relative; flex: 1 1 auto; padding: 7px 2px; border-radius: 5px; background: #100d0c; box-shadow: inset 0 0 0 1px #6b5230; text-align: center; font-size: 13.5px; font-weight: 700; }
  #guide .steps span:last-child { background: #7a2a20; }
  #guide .steps span + span::before { content: '›'; position: absolute; left: -11px; top: 3px; font-size: 18px; color: #a98f64; }
  #guide .nav { flex: none; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 8px 14px 14px; }
  #guide button { font: inherit; color: inherit; border: 0; cursor: pointer; }
  #guide .nav button { flex: 1 1 0; min-width: 0; max-width: 140px; height: 48px; padding: 0 6px; white-space: nowrap; border-radius: 7px; font-size: 16px; font-weight: 700; }
  #guide .back { background: linear-gradient(#3a322d, #1d1816); box-shadow: inset 0 0 0 2px #6b5230; } #guide .next { background: linear-gradient(#e0b266, #a8702c); color: #23170c; box-shadow: inset 0 0 0 2px #f3d08c88; }
  #guide .dots { flex: none; display: flex; gap: 6px; } #guide .dots i { width: 7px; height: 7px; border-radius: 50%; background: #ffffff38; } #guide .dots i.at { background: var(--gold); }
  #guide .close { position: absolute; right: 8px; top: 8px; z-index: 2; width: 42px; height: 42px; border-radius: 50%; background: #120e0cd0; font-size: 19px; }
  #guide .mark { position: absolute; width: 0; height: 0; }
  #guide .mark svg { position: absolute; left: -17px; top: -2px; width: 40px; filter: drop-shadow(0 3px 5px #000a); }
  #guide .mark i { position: absolute; left: -23px; top: -23px; width: 46px; height: 46px; border-radius: 50%; border: 3px solid #fff; box-shadow: 0 0 10px #000a; }
  #guide .mark em { position: absolute; left: 0; bottom: 27px; transform: translateX(-50%); padding: 2px 9px; border-radius: 8px; background: #120e0cd9; font-style: normal; font-size: 13px; font-weight: 700; white-space: nowrap; }
  #guide .hold i { animation: gHold 1.1s infinite; } @keyframes gHold { from { transform: scale(.45); opacity: 1; } to { transform: scale(1.15); opacity: 0; } }
  #guide .tap svg { animation: gTap 1.4s infinite; } @keyframes gTap { 0%, 55%, 100% { transform: translate(7px, 9px); } 25% { transform: none; } }
  #guide .tap i { animation: gRing 1.4s infinite; } @keyframes gRing { 0%, 22% { transform: scale(.3); opacity: 0; } 30% { opacity: 1; } 70%, 100% { transform: scale(1.1); opacity: 0; } }
  #guide .drag { animation: gDrag 2.6s ease-in-out infinite; } @keyframes gDrag { 0%, 100% { transform: translate(-44px, 10px); } 50% { transform: translate(46px, -12px); } }
  #guide .drag i, #guide .merge i { transform: scale(.8); background: #ffffff2e; }
  #guide .merge { animation: gMerge 2.2s ease-in-out infinite; } @keyframes gMerge { 0%, 12% { transform: none; } 60%, 88% { transform: translate(var(--dx), var(--dy)); } 100% { transform: none; } }
  #guide .spot { width: 0; height: 0; } #guide .spot i { width: 14px; height: 14px; left: -7px; top: -7px; background: var(--gold); border: 2px solid #1a1411; } #guide .spot em { bottom: auto; top: 11px; } #guide .low em { bottom: auto; top: 50px; }
  #guide .note { color: #b3a68f; font-size: 13.5px; } #guide .solo .dots { display: none; } #guide .solo .nav button { max-width: none; } #guide .solo .next { flex-grow: 1.5; }
  #guide .side { display: flex; flex-direction: column; min-height: 0; } #guide .pic .in { position: absolute; inset: 0; container-type: inline-size; }
  @media (orientation: landscape) and (max-height: 560px) {
    #guide .card { flex-direction: row; flex-wrap: nowrap; width: min(820px, 100%); height: min(350px, 100%); }
    #guide .pic { width: 50%; aspect-ratio: auto; background: none; } #guide .pic .in { inset: auto 0 auto 12px; top: 50%; aspect-ratio: 8 / 5; transform: translateY(-50%); overflow: hidden; border-radius: 12px; }
    #guide .side { flex: 1; min-width: 0; } #guide h3 { padding-right: 44px; } #guide p { font-size: 14px; margin-bottom: 6px; } #guide .nav button { height: 44px; }
  }
  @media (max-height: 660px) and (orientation: portrait) { #guide .pic { aspect-ratio: 2 / 1; } #guide .pic .in { inset: auto 0; top: 50%; aspect-ratio: 8 / 5; transform: translateY(-50%); } #guide p { font-size: 14px; } }
  @media (prefers-reduced-motion: reduce) { #guide * { animation: none !important; } }`;
  const HAND = '<svg viewBox="0 0 48 60" aria-hidden="true"><path d="M15 9a5.5 5.5 0 0 1 11 0v17l12.500 3.200a7 7 0 0 1 5.200 8l-2.200 11.800a10 10 0 0 1-9.800 8H22a11 11 0 0 1-9-4.700L4 39.500a5 5 0 0 1 7.700-6.300L15 36z" fill="#fff" stroke="#1a1411" stroke-width="2.600" stroke-linejoin="round"/></svg>';
  let root = null, at = 0, opt = {}, on = false, swipe = null;
  const $ = s => root.querySelector(s);
  function build() {
    document.head.append(Object.assign(document.createElement('style'), { textContent: css }));
    root = Object.assign(document.createElement('div'), { id: 'guide' }); root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
    root.innerHTML = '<div class="card"><button class="close"></button><div class="pic"><div class="in"></div></div><div class="side"><div class="body"></div><div class="nav"><button class="back"></button><div class="dots"></div><button class="next"></button></div></div></div>';
    document.body.append(root); $('.close').textContent = '✕'; $('.close').setAttribute('aria-label', L('Закрыть', 'Close')); $('.dots').innerHTML = PAGES.map(() => '<i></i>').join('');
    $('.close').onclick = close; $('.back').onclick = () => (solo() ? show(1) : at ? show(at - 1) : close()); $('.next').onclick = () => (solo() || at === PAGES.length - 1 ? close() : show(at + 1));
    // Листать можно и пальцем
    root.addEventListener('pointerdown', e => { swipe = { x: e.clientX, y: e.clientY }; });
    root.addEventListener('pointerup', e => { if (!swipe) return; const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y; swipe = null; if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.6) { const to = at + (dx < 0 ? 1 : -1); if (PAGES[to]) show(to); } });
    root.addEventListener('pointercancel', () => { swipe = null; });
  }
  // Первый запуск: одна страница и две кнопки, «Подробнее» открывает остальные
  const solo = () => !!opt.start && !opt.more;
  function show(i) {
    if (i) opt.more = true; at = i; const p = PAGES[i], last = i === PAGES.length - 1; $('.card').classList.toggle('solo', solo());
    const pic = (window.GuidePics || [])[i] || { at: {} };
    $('.in').innerHTML = (pic.src ? `<img alt="" src="${pic.src}">` : '') + p.marks.filter(m => pic.at[m.key]).map(m => {
      const [x, y] = pic.at[m.key], to = m.to && pic.at[m.to], go = to ? `;--dx:${to[0] - x}cqw;--dy:${(to[1] - y) * 5 / 8}cqw` : '';
      return `<div class="mark ${m.kind}${y < 32 && m.kind !== 'spot' ? ' low' : ''}" style="left:${x}%;top:${y}%${go}"><i></i>${m.kind === 'spot' ? '' : HAND}${m.name ? `<em>${m.name}</em>` : ''}</div>`;
    }).join('');
    $('.body').innerHTML = `<h3>${p.title}</h3>` + (p.intro ? `<p>${p.intro}</p>` : '') + (p.steps ? `<div class="steps">${p.steps.map(s => `<span>${s}</span>`).join('')}</div>` : '') + p.text.map(t => `<p>${t}</p>`).join('') + (p.note && solo() ? `<p class="note">${p.note}</p>` : ''); $('.body').scrollTop = 0;
    $('.back').textContent = solo() ? L('Подробнее', 'More') : i ? L('Назад', 'Back') : L('Закрыть', 'Close');
    $('.next').textContent = last || solo() ? (opt.start ? L('В путь', 'All aboard') : L('Понятно', 'Got it')) : L('Дальше', 'Next');
    root.querySelectorAll('.dots i').forEach((d, k) => d.classList.toggle('at', k === i));
  }
  function open(page = 0, o = {}) { if (on) return; if (!root) build(); opt = { ...o }; on = true; swipe = null; show(Math.max(0, Math.min(PAGES.length - 1, page))); root.classList.add('on'); if (Guide.change) Guide.change(true); }
  function close() { if (!on) return; on = false; root.classList.remove('on'); $('.in').innerHTML = ''; const done = opt.done; opt = {}; if (Guide.change) Guide.change(false); if (done) done(); }
  // Пока гайд открыт, клавиши до игры не доходят
  addEventListener('keydown', e => {
    if (!on) return; e.stopImmediatePropagation(); if (e.repeat) return;
    if (e.code === 'Escape') close(); else if (e.code === 'ArrowLeft') { if (at) show(at - 1); } else if (['ArrowRight', 'Space', 'Enter'].includes(e.code)) { e.preventDefault(); if (solo() && e.code !== 'ArrowRight') close(); else if (at < PAGES.length - 1) show(at + 1); else if (e.code !== 'ArrowRight') close(); }
  }, true);
  const Guide = { open, close, change: null, get on() { return on; }, get page() { return at; }, pages: PAGES.length };
  return Guide;
})();
