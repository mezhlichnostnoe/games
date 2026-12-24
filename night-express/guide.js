// Гайд: пять коротких страниц «что делать». Открывается кнопкой «?» в любой момент, на первом запуске сам. Картинки: guide-pics.js.
// main.js зовёт Guide.open(страница, { done, start }) и смотрит Guide.on: пока гайд открыт, игра стоит.
window.Guide = (() => {
  'use strict';
  const EN = !/^(ru|be|kk|uk|uz)/i.test(new URLSearchParams(location.search).get('lang') || window.LANG || navigator.language || 'ru'), L = (ru, en) => (EN ? en : ru);
  const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches; // на компьютере палец заменяет мышь
  // marks: метка пальца на картинке, место берётся из guide-pics.js по имени key. hold держать, tap коснуться, drag вести, merge перетащить к to.
  const PAGES = [
    { title: L('Довези поезд до рассвета', 'Bring the train to dawn'),
      steps: [L('Дорога', 'Road'), L('Город', 'Town'), L('Погоня', 'Chase'), L('Рассвет', 'Dawn')],
      intro: L('Ты ведёшь поезд через ночь. За ним гонятся твари, и остановит их только солнце.', 'You drive a train through the night. Beasts hunt it, and only the sun can stop them.'),
      text: [L('В городе набираешь уголь, в погоне отбиваешься. Ночей четыре, в последнюю ждёт <b>босс</b>.', 'Gather coal in town, fight back in the chase. There are four nights, and the last one brings a <b>boss</b>.')], marks: [] },
    { title: L('Дорога', 'The road'), marks: [{ key: 'wall', kind: 'hold', name: L('завал', 'barricade') }, { key: 'bag', kind: 'tap', name: L('мешок', 'bag') }],
      text: [mouse ? L('<b>Завал.</b> Держи на нём кнопку мыши, пока не рассыплется. Не успеешь, он ударит по поезду.', '<b>Barricade.</b> Hold the mouse button on it until it falls apart. Too slow, and it hits the train.') : L('<b>Завал.</b> Держи на нём палец, пока не рассыплется. Не успеешь, он ударит по поезду.', '<b>Barricade.</b> Hold your finger on it until it falls apart. Too slow, and it hits the train.'),
        L('<b>Мешок.</b> Коснись, внутри уголь или детали.', '<b>Bag.</b> Tap it for coal or scrap.'), L('<b>Горящий мост.</b> Жми часто, чтобы разогнать поезд.', '<b>Burning bridge.</b> Tap fast to speed the train up.')] },
    { title: L('Город', 'The town'), marks: [{ key: 'hero', kind: 'drag' }],
      text: [mouse ? L('<b>Иди:</b> веди мышью с зажатой кнопкой или жми WASD. Постой у дома, потом отнеси добычу к поезду.', '<b>Move:</b> drag with the mouse or use WASD. Stand by a house, then carry the loot to the train.') : L('<b>Веди пальцем</b> по экрану. Постой у дома, потом отнеси добычу к поезду.', '<b>Drag your finger</b> to move. Stand by a house, then carry the loot to the train.'),
        L('<b>Угля хватает?</b> Встань в круг у паровоза и уезжай. Лишний уголь приблизит рассвет.', '<b>Enough coal?</b> Step into the ring by the engine to leave. Extra coal brings dawn closer.'), L('<b>За детали</b> здесь чинят поезд и усиливают винтовку. Но шум растёт, и на него придёт орда.', '<b>Scrap</b> buys repairs and a better rifle here. But noise grows and calls the horde.')] },
    { title: L('Погоня', 'The chase'), marks: [{ key: 'foe', kind: 'hold' }, { key: 'gunB', to: 'gunA', kind: 'merge' }],
      text: [mouse ? L('<b>Держи кнопку мыши</b> на тварях, машинист стреляет туда.', '<b>Hold the mouse button</b> on beasts and the driver shoots there.') : L('<b>Держи палец</b> на тварях, машинист стреляет туда.', '<b>Hold your finger</b> on beasts and the driver shoots there.'),
        L('<b>Пушки на крышах</b> бьют сами. Две одинаковые соедини в одну посильнее.', '<b>Roof guns</b> fire on their own. Drag two of a kind together to make a stronger one.'), L('Продержись, пока полоска сверху не дойдёт до рассвета.', 'Hold on until the bar at the top reaches dawn.')] },
    { title: L('Между рейсами', 'Between runs'), marks: [],
      text: [L('<b>Монеты остаются</b>, даже если поезд не доехал.', '<b>You keep your coins</b> even if the train never made it.'), L('<b>В депо</b> на них улучшают корпус, винтовку и пушки. Чем дальше рейс, тем это нужнее.', '<b>The depot</b> turns them into a tougher hull, a stronger rifle and better guns. Later routes demand it.'), L('<b>Сильный босс</b> даёт вдвое больше монет и трофей на паровоз.', '<b>Strong bosses</b> pay double and leave a trophy on your engine.')] },
  ];
  const css = `
  #guide { position: fixed; inset: 0; z-index: 5; display: none; align-items: center; justify-content: center; padding: 10px; background: #060a14d9; touch-action: pan-y; }
  #guide.on { display: flex; }
  #guide .card { position: relative; display: flex; flex-direction: column; width: min(430px, 100%); max-height: 100%; overflow: hidden; border-radius: 18px; background: #111b2f; box-shadow: 0 18px 60px #000b; }
  #guide .pic { position: relative; flex: none; width: 100%; aspect-ratio: 8 / 5; overflow: hidden; background: #1c2a45; }
  #guide .pic img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; animation: gIn .35s both; }
  @keyframes gIn { from { opacity: 0; transform: scale(1.05); } to { opacity: 1; transform: none; } }
  #guide .body { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 14px 18px 4px; }
  #guide h3 { margin: 0 0 8px; font-size: 23px; line-height: 1.15; font-weight: 800; color: var(--gold); }
  #guide p { margin: 0 0 8px; font-size: 15px; line-height: 1.38; font-weight: 500; color: #d5deec; }
  #guide p b { color: #fff; font-weight: 700; }
  #guide .steps { display: flex; gap: 14px; margin: 2px 0 11px; }
  #guide .steps span { position: relative; flex: 1 1 auto; padding: 7px 2px; border-radius: 9px; background: #22345a; text-align: center; font-size: 13.5px; font-weight: 700; }
  #guide .steps span:last-child { background: #a65a2c; }
  #guide .steps span + span::before { content: '›'; position: absolute; left: -11px; top: 3px; font-size: 18px; color: #8ea2c6; }
  #guide .nav { flex: none; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 8px 14px 14px; }
  #guide button { font: inherit; color: inherit; border: 0; cursor: pointer; }
  #guide .nav button { min-width: 112px; height: 48px; padding: 0 14px; border-radius: 13px; font-size: 16px; font-weight: 700; }
  #guide .back { background: #22304c; } #guide .next { background: #b5562f; }
  #guide .dots { display: flex; gap: 7px; } #guide .dots i { width: 8px; height: 8px; border-radius: 50%; background: #ffffff38; } #guide .dots i.at { background: var(--gold); }
  #guide .close { position: absolute; right: 8px; top: 8px; z-index: 2; width: 42px; height: 42px; border-radius: 50%; background: #0b1220c9; font-size: 19px; }
  #guide .mark { position: absolute; width: 0; height: 0; }
  #guide .mark svg { position: absolute; left: -17px; top: -2px; width: 40px; filter: drop-shadow(0 3px 5px #000a); }
  #guide .mark i { position: absolute; left: -23px; top: -23px; width: 46px; height: 46px; border-radius: 50%; border: 3px solid #fff; box-shadow: 0 0 10px #000a; }
  #guide .mark em { position: absolute; left: 0; bottom: 27px; transform: translateX(-50%); padding: 2px 9px; border-radius: 8px; background: #0b1220d9; font-style: normal; font-size: 13px; font-weight: 700; white-space: nowrap; }
  #guide .hold i { animation: gHold 1.1s infinite; } @keyframes gHold { from { transform: scale(.45); opacity: 1; } to { transform: scale(1.15); opacity: 0; } }
  #guide .tap svg { animation: gTap 1.4s infinite; } @keyframes gTap { 0%, 55%, 100% { transform: translate(7px, 9px); } 25% { transform: none; } }
  #guide .tap i { animation: gRing 1.4s infinite; } @keyframes gRing { 0%, 22% { transform: scale(.3); opacity: 0; } 30% { opacity: 1; } 70%, 100% { transform: scale(1.1); opacity: 0; } }
  #guide .drag { animation: gDrag 2.6s ease-in-out infinite; } @keyframes gDrag { 0%, 100% { transform: translate(-44px, 10px); } 50% { transform: translate(46px, -12px); } }
  #guide .drag i, #guide .merge i { transform: scale(.8); background: #ffffff2e; }
  #guide .merge { animation: gMerge 2.2s ease-in-out infinite; } @keyframes gMerge { 0%, 12% { transform: none; } 60%, 88% { transform: translate(var(--dx), var(--dy)); } 100% { transform: none; } }
  #guide .side { display: flex; flex-direction: column; min-height: 0; } #guide .pic .in { position: absolute; inset: 0; container-type: inline-size; }
  @media (orientation: landscape) and (max-height: 560px) {
    #guide .card { flex-direction: row; flex-wrap: nowrap; width: min(820px, 100%); height: min(350px, 100%); }
    #guide .pic { width: 50%; aspect-ratio: auto; background: none; } #guide .pic .in { inset: auto 0 auto 12px; top: 50%; aspect-ratio: 8 / 5; transform: translateY(-50%); overflow: hidden; border-radius: 12px; }
    #guide .side { flex: 1; min-width: 0; } #guide h3 { padding-right: 44px; } #guide p { font-size: 14px; margin-bottom: 6px; } #guide .nav button { height: 44px; min-width: 96px; }
  }
  @media (max-height: 660px) and (orientation: portrait) { #guide .pic { aspect-ratio: 2 / 1; } #guide .pic .in { inset: auto 0; top: 50%; aspect-ratio: 8 / 5; transform: translateY(-50%); } #guide p { font-size: 14px; } }
  @media (prefers-reduced-motion: reduce) { #guide * { animation: none !important; } }`;
  const HAND = '<svg viewBox="0 0 48 60" aria-hidden="true"><path d="M15 9a5.5 5.5 0 0 1 11 0v17l12.500 3.200a7 7 0 0 1 5.200 8l-2.200 11.800a10 10 0 0 1-9.800 8H22a11 11 0 0 1-9-4.700L4 39.500a5 5 0 0 1 7.700-6.300L15 36z" fill="#fff" stroke="#1b2130" stroke-width="2.600" stroke-linejoin="round"/></svg>';
  let root = null, at = 0, opt = {}, on = false, swipe = null;
  const $ = s => root.querySelector(s);
  function build() {
    document.head.append(Object.assign(document.createElement('style'), { textContent: css }));
    root = Object.assign(document.createElement('div'), { id: 'guide' }); root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
    root.innerHTML = '<div class="card"><button class="close"></button><div class="pic"><div class="in"></div></div><div class="side"><div class="body"></div><div class="nav"><button class="back"></button><div class="dots"></div><button class="next"></button></div></div></div>';
    document.body.append(root); $('.close').textContent = '✕'; $('.close').setAttribute('aria-label', L('Закрыть', 'Close')); $('.dots').innerHTML = PAGES.map(() => '<i></i>').join('');
    $('.close').onclick = close; $('.back').onclick = () => (at ? show(at - 1) : close()); $('.next').onclick = () => (at < PAGES.length - 1 ? show(at + 1) : close());
    // Листать можно и пальцем
    root.addEventListener('pointerdown', e => { swipe = { x: e.clientX, y: e.clientY }; });
    root.addEventListener('pointerup', e => { if (!swipe) return; const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y; swipe = null; if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.6) { const to = at + (dx < 0 ? 1 : -1); if (PAGES[to]) show(to); } });
    root.addEventListener('pointercancel', () => { swipe = null; });
  }
  function show(i) {
    at = i; const p = PAGES[i], last = i === PAGES.length - 1;
    const pic = (window.GuidePics || [])[i] || { at: {} };
    $('.in').innerHTML = (pic.src ? `<img alt="" src="${pic.src}">` : '') + p.marks.filter(m => pic.at[m.key]).map(m => {
      const [x, y] = pic.at[m.key], to = m.to && pic.at[m.to], go = to ? `;--dx:${to[0] - x}cqw;--dy:${(to[1] - y) * 5 / 8}cqw` : '';
      return `<div class="mark ${m.kind}" style="left:${x}%;top:${y}%${go}"><i></i>${HAND}${m.name ? `<em>${m.name}</em>` : ''}</div>`;
    }).join('');
    $('.body').innerHTML = `<h3>${p.title}</h3>` + (p.intro ? `<p>${p.intro}</p>` : '') + (p.steps ? `<div class="steps">${p.steps.map(s => `<span>${s}</span>`).join('')}</div>` : '') + p.text.map(t => `<p>${t}</p>`).join(''); $('.body').scrollTop = 0;
    $('.back').textContent = i ? L('Назад', 'Back') : opt.start ? L('Пропустить', 'Skip') : L('Закрыть', 'Close');
    $('.next').textContent = last ? (opt.start ? L('В путь', 'All aboard') : L('Понятно', 'Got it')) : L('Дальше', 'Next');
    root.querySelectorAll('.dots i').forEach((d, k) => d.classList.toggle('at', k === i));
  }
  function open(page = 0, o = {}) { if (on) return; if (!root) build(); opt = o; on = true; swipe = null; show(Math.max(0, Math.min(PAGES.length - 1, page))); root.classList.add('on'); if (Guide.change) Guide.change(true); }
  function close() { if (!on) return; on = false; root.classList.remove('on'); $('.in').innerHTML = ''; const done = opt.done; opt = {}; if (Guide.change) Guide.change(false); if (done) done(); }
  // Пока гайд открыт, клавиши до игры не доходят
  addEventListener('keydown', e => {
    if (!on) return; e.stopImmediatePropagation(); if (e.repeat) return;
    if (e.code === 'Escape') close(); else if (e.code === 'ArrowLeft') { if (at) show(at - 1); } else if (['ArrowRight', 'Space', 'Enter'].includes(e.code)) { e.preventDefault(); if (at < PAGES.length - 1) show(at + 1); else if (e.code !== 'ArrowRight') close(); }
  }, true);
  const Guide = { open, close, change: null, get on() { return on; }, get page() { return at; }, pages: PAGES.length };
  return Guide;
})();
