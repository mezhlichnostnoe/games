// Прогресс между рейсами: уровни (рейсы), монеты, депо и сохранение. Сама поездка в main.js.
window.Meta = (() => {
  'use strict';
  const $ = id => document.getElementById(id), query = new URLSearchParams(location.search);
  const EN = !/^(ru|be|kk|uk|uz)/i.test(query.get('lang') || window.LANG || navigator.language || 'ru'), // LANG: язык, который сообщила площадка
    L = (ru, en) => (EN ? en : ru);
  document.documentElement.lang = EN ? 'en' : 'ru';

  // power: здоровье тварей, bossHp: здоровье босса, calm: во сколько раз реже стая лезет в ночь босса, strong: во сколько раз живучее сильный босс (обычно вдвое), coin: множитель монет, special: доли особых тварей в волне.
  // boss: кто ждёт в последнюю ночь. Его приёмы и тело в bosses.js и lords.js, lives: сколько раз его надо победить. В бесконечном боссы сменяются по кругу.
  const LEVELS = [
    { name: L('Тихая ветка', 'Quiet Line'), home: 'forest', locs: ['forest', 'snow', 'burn', 'swamp'], power: 1, bossHp: 1800, coin: 1, special: {}, tint: [1, 1, 1],
      boss: { name: L('Вожак', 'The Alpha') }, foes: L('бродяги, бегуны, громилы', 'Walkers, runners and brutes') },
    { name: L('Ледяной перегон', 'Frozen Stretch'), home: 'snow', locs: ['snow', 'forest', 'burn', 'swamp'], power: 1.45, bossHp: 2200, coin: 1.5, special: { spitter: 0.11 }, tint: [0.8, 1.05, 1.35],
      boss: { name: L('Ледяной великан', 'The Frost Giant') }, foes: L('новые: ледяные плевуны, замораживают модули', 'New: frost spitters that freeze modules') },
    { name: L('Горелая линия', 'Scorched Line'), home: 'burn', locs: ['burn', 'snow', 'swamp', 'dead'], power: 2.15, strong: 1.6, bossHp: 3200, coin: 2.1, special: { bomber: 0.16, spitter: 0.06 }, tint: [1.35, 0.9, 0.8],
      boss: { name: L('Пепельный змей', 'The Ash Wyrm') }, foes: L('новые: подрывники, взрываются у вагонов', 'New: bombers that explode on contact') },
    { name: L('Гиблые топи', 'Drowned Marsh'), home: 'swamp', locs: ['swamp', 'burn', 'dead', 'snow'], power: 3.8, calm: 0.87, bossHp: 4300, coin: 2.9, special: { flyer: 0.18, bomber: 0.07 }, tint: [0.85, 1.25, 0.9],
      boss: { name: L('Болотник', 'The Mire Lord') }, foes: L('новые: летуны, садятся на модули', 'New: flyers that perch on modules') },
    { name: L('Мёртвый край', 'Dead Lands'), home: 'dead', locs: ['dead', 'swamp', 'snow', 'burn'], power: 3.2, calm: 1.6, strong: 1, bossHp: 4400, coin: 4, special: { shaman: 0.07, bomber: 0.07, flyer: 0.07, spitter: 0.06 }, tint: [1.15, 0.85, 1.4],
      boss: { name: L('Хозяин Мглы', 'Lord of the Dark'), lives: 2 }, foes: L('новые: шаманы, прикрывают стаю щитом', 'New: shamans that shield the pack') },
    { name: L('Бесконечный путь', 'Endless Track'), endless: true, home: 'forest', locs: ['forest', 'snow', 'burn', 'swamp', 'dead'], power: 2, bossHp: 3700, coin: 2.5, special: { shaman: 0.05, bomber: 0.06, flyer: 0.06, spitter: 0.06 }, tint: [1, 1, 1.1],
      boss: { name: L('Вожак', 'The Alpha') }, foes: L('все твари, каждая ночь труднее прошлой', 'Every beast, each night harder than the last') },
  ];
  // spot: на что в поезде смотрит камера депо. fx(n): что даёт n-я ступень.
  const UPS = [
    { id: 'quiet', max: 5, base: 45, spot: 'wheels', name: L('Тихий ход', 'Silent Run'), what: L('шум в городе', 'town noise'), fx: n => `−${n * 9}%` },
    { id: 'stash', max: 5, base: 35, spot: 'wagon', name: L('Заначка', 'Stash'), what: L('деталей на старте', 'starting scrap'), fx: n => `${n * 6}` },
    { id: 'tender', max: 3, base: 50, spot: 'cab', name: L('Полный тендер', 'Full Tender'), what: L('угля каждую ночь', 'coal every night'), fx: n => `+${n}` },
    { id: 'hull', max: 12, base: 40, spot: 'loco', name: L('Крепкий корпус', 'Reinforced Hull'), what: L('прочность паровоза и вагонов', 'engine and wagon health'), fx: n => `+${n * 15}%` },
    { id: 'train', max: 2, base: 120, spot: 'wagon', name: L('Длинный состав', 'Longer Train'), what: L('вагонов на старте', 'starting wagons'), fx: n => `${n + 2}` },
    { id: 'rifle', max: 12, base: 40, spot: 'hero', name: L('Меткий машинист', 'Sharpshooter'), what: L('урон винтовки', 'rifle damage'), fx: n => `+${n * 15}%` },
    { id: 'guns', max: 12, base: 55, spot: 'roof', name: L('Калибр', 'Heavy Calibre'), what: L('урон модулей', 'module damage'), fx: n => `+${n * 12}%` },
    { id: 'arsenal', max: 3, base: 100, spot: 'roof', name: L('Арсенал', 'Arsenal'), what: L('модули на старте', 'starting modules'), fx: n => ['2', '3', '4', L('4, два из них 2 ур.', '4, two at lvl 2')][n] },
    { id: 'hands', max: 4, base: 35, spot: 'hero', name: L('Ловкие руки', 'Quick Hands'), what: L('скорость обыска', 'search speed'), fx: n => `+${n * 15}%` },
    { id: 'legs', max: 5, base: 40, spot: 'hero', name: L('Быстрые ноги', 'Swift Boots'), what: L('скорость бега в городе', 'running speed in town'), fx: n => `+${n * 5}%` },
    { id: 'back', max: 5, base: 35, spot: 'hero', name: L('Крепкая спина', 'Strong Back'), what: L('добыча замедляет меньше', 'loot slows you less'), fx: n => `−${n * 14}%` },
  ];
  // Опыт команды: за каждое поражение на рейсе поезд на нём крепче, а пушки сильнее. Победа обнуляет. В бесконечном не копится.
  const GRIT = { max: 12, hull: 0.06, guns: 0.04 };
  const KEY = 'night-express.save', SEEN = ['plot', 'guide', 'loose', 'fire', 'boss1', 'boss2', 'boss3', 'boss4', 'boss5', 'gauge', 'storm']; // что уже объяснили один раз
  const cost = (u, n) => Math.round(u.base * Math.pow(1.6, n) / 5) * 5, spent = () => UPS.reduce((a, u) => { for (let n = 0; n < (save.up[u.id] || 0); n++) a += cost(u, n); return a; }, 0);
  const price = u => { const n = lv(u.id); return n >= u.max ? 0 : cost(u, n); };

  const save = { v: 1, sum: 0, at: 0, mute: 0, coins: 0, up: {}, open: 1, level: 0, won: [], hard: [], best: [], grit: [], home: {}, seen: {} }; // home: кто живёт в депо, seen: что уже объяснили, sum: заработано за всё время
  function store() { save.at = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* хранилище закрыто */ } if (window.Host) window.Host.save({ ...save }); }
  // first: хранилище браузера закрыто, но облако площадки ответило
  function load(first) {
    try {
      let raw = null; try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { /* закрыто или повреждено */ }
      if (!raw && first && window.Host) raw = window.Host.cloud;
      if (raw && raw.v === 1) return take(raw);
      // До появления монет хранилась только лучшая ночь: засчитать её.
      const old = Math.min(5, +localStorage.getItem('night-express.best') || 0);
      if (old > 1) { save.coins = [0, 0, 30, 60, 100, 250][old]; save.best[0] = Math.min(4, old); if (old > 4) { save.won[0] = true; save.open = 2; } store(); }
    } catch (e) { /* повреждённое сохранение: начинаем заново */ }
  }
  // Прочитать сохранение: чужие и испорченные значения приводим к допустимым
  function take(raw) {
    const int = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.floor(+v) || 0));
    save.coins = int(raw.coins, 0, 1e9); save.open = int(raw.open, 1, LEVELS.length); save.level = int(raw.level, 0, save.open - 1);
    for (const u of UPS) save.up[u.id] = int(raw.up && raw.up[u.id], 0, u.max);
    for (const r of ['fixer', 'stoker', 'gunner']) save.home[r] = raw.home && raw.home[r] ? 1 : 0;
    save.mute = raw.mute ? 1 : 0; save.at = int(raw.at, 0, 1e15); save.sum = Math.max(int(raw.sum, 0, 1e9), save.coins + spent());
    for (const k of SEEN) save.seen[k] = raw.seen && raw.seen[k] ? 1 : 0;
    LEVELS.forEach((_, i) => { save.won[i] = !!(raw.won && raw.won[i]); save.hard[i] = !!(raw.hard && raw.hard[i]); save.best[i] = int(raw.best && raw.best[i], 0, 1e6); save.grit[i] = int(raw.grit && raw.grit[i], 0, GRIT.max); });
  }
  load(true);
  // Игра может быть открыта в двух вкладках: перед каждой записью берём свежий прогресс, выбранный рейс у каждой вкладки свой.
  function sync() { const level = save.level; load(); save.level = level; }
  const lv = id => save.up[id] || 0, grit = () => (LEVELS[save.level].endless ? 0 : save.grit[save.level] || 0), tougher = () => Math.round(grit() * GRIT.hull * 100);

  let on = {}, focus = null, depot = false, chosen = UPS.find(u => u.id === 'hull');
  const coin = n => `<i class="coin"></i>${n}`;
  const affordable = () => UPS.some(u => price(u) && price(u) <= save.coins);
  function refresh() {
    const i = save.level, lvl = LEVELS[i], locked = i >= save.open;
    $('lvNum').textContent = lvl.endless ? '∞' : L(`Рейс ${i + 1} из 5`, `Route ${i + 1} of 5`);
    $('lvName').textContent = lvl.name;
    $('lvInfo').textContent = locked ? L(`Откроется после рейса ${i}`, `Beat route ${i} to unlock`) : lvl.foes;
    $('lvBest').textContent = locked ? '' : save.won[i] ? (save.hard[i] ? L('★★ сильный босс побеждён', '★★ strong boss beaten') : L('★☆ остался сильный босс', '★☆ strong boss awaits')) : save.best[i] ? L(`Лучшая ночь: ${save.best[i]}`, `Best night: ${save.best[i]}`) + (grit() ? L(` · опыт команды +${tougher()}%`, ` · crew experience +${tougher()}%`) : '') : ' ';
    $('go').disabled = locked; $('lvPrev').disabled = i === 0; $('lvNext').disabled = i === LEVELS.length - 1;
    $('toDepot').innerHTML = `${L('Депо', 'Depot')} ${coin(save.coins)}`; $('toDepot').classList.toggle('hot', affordable());
    $('dCoins').innerHTML = coin(save.coins);
    document.body.classList.toggle('locked', locked);
    for (const u of UPS) {
      const el = $('up-' + u.id), n = lv(u.id), c = price(u);
      el.querySelector('.pips').innerHTML = u.max > 5 ? `<b style="width:${n / u.max * 100}%"></b>` : Array.from({ length: u.max }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('');
      el.classList.toggle('can', !!c && c <= save.coins); el.classList.toggle('full', !c); el.classList.toggle('sel', u === chosen);
    }
    const u = chosen, n = lv(u.id), c = price(u), b = $('dBuy');
    $('dName').textContent = u.name; $('dStep').textContent = `${n}/${u.max}`;
    $('dWhat').textContent = `${u.what}: ${n >= u.max ? u.fx(n) : n || ['arsenal', 'train'].includes(u.id) ? `${u.fx(n)} → ${u.fx(n + 1)}` : u.fx(1)}`;
    b.innerHTML = c ? `${L('Купить', 'Buy')} ${coin(c)}` : L('Готово, максимум', 'Fully upgraded'); b.disabled = !c || c > save.coins;
  }
  function pick(i) { sync(); save.level = Math.max(0, Math.min(LEVELS.length - 1, i)); if (save.level < save.open) store(); refresh(); on.level(); }
  function openDepot(yes) { depot = yes; focus = null; if (yes) chosen = UPS.filter(u => price(u) && price(u) <= save.coins).sort((a, b) => price(a) - price(b))[0] || chosen; document.body.classList.toggle('depot', yes); refresh(); }
  function buy(u) {
    const seen = price(u); sync(); const c = price(u);
    if (!c || c > save.coins || c !== seen) { refresh(); return false; } // цена изменилась в другой вкладке: сначала показать новую
    save.coins -= c; save.up[u.id] = lv(u.id) + 1; store(); focus = u.spot; refresh(); on.buy(u);
    return true;
  }
  function init(handlers) {
    on = handlers; let bought = 0;
    addEventListener('storage', e => { if (e.key === KEY) { sync(); refresh(); } });
    $('dTitle').textContent = L('Депо', 'Depot'); $('dBack').textContent = L('Готово', 'Done');
    const art = (window.ART && window.ART.ui) || {};
    for (const u of UPS) {
      const el = document.createElement('button'); el.id = 'up-' + u.id; el.className = 'up'; el.setAttribute('aria-label', u.name);
      el.innerHTML = '<em></em><span class="pips"></span>'; if (art['up_' + u.id]) el.firstChild.style.backgroundImage = `url(${art['up_' + u.id]})`; else el.firstChild.textContent = u.name.slice(0, 2);
      el.onclick = () => { if (chosen !== u) on.click(); chosen = u; focus = u.spot; refresh(); };
      $('ups').append(el);
    }
    $('dBuy').onclick = () => { if (performance.now() - bought > 350 && buy(chosen)) bought = performance.now(); }; // двойной щелчок не покупает следующую ступень вслепую
    $('lvPrev').onclick = () => pick(save.level - 1); $('lvNext').onclick = () => pick(save.level + 1);
    $('toDepot').onclick = () => { on.click(); openDepot(true); }; $('dBack').onclick = () => { on.click(); openDepot(false); };
    // Недоступный рейс не остаётся выбранным после перезагрузки.
    if (save.level >= save.open) save.level = save.open - 1;
    refresh();
  }
  return {
    EN, L, LEVELS, UPS, save, lv, init, refresh, choose(id) { chosen = UPS.find(u => u.id === id) || chosen; focus = chosen.spot; refresh(); }, pick, buy, openDepot, affordable, coin, price,
    get level() { return LEVELS[save.level]; }, get index() { return save.level; }, get depot() { return depot; }, get focus() { return focus; },
    earn(n) { sync(); save.coins += n; save.sum += n; store(); },
    // Облако ответило позже, чем началась игра: берём объединённый прогресс, выбранный рейс не трогаем
    adopt(raw) { const level = save.level; try { localStorage.setItem(KEY, JSON.stringify(raw)); } catch (e) { /* хранилище закрыто */ } take(raw); save.level = Math.min(level, save.open - 1); refresh(); },
    mute(off) { sync(); save.mute = off ? 1 : 0; store(); },
    // Спасённые поселились в депо. Ответ: только новые жильцы.
    settle(roles) { sync(); const list = roles.filter((r, i) => !save.home[r] && roles.indexOf(r) === i); for (const r of list) save.home[r] = 1; if (list.length) store(); return list; },
    // Объяснить один раз за всё время. true: ещё не объясняли.
    first(key) { sync(); if (save.seen[key]) return false; save.seen[key] = 1; store(); return true; },
    reached(night) { sync(); const i = save.level, better = night > (save.best[i] || 0); if (better) { save.best[i] = night; store(); } return better; },
    // Поражение: команда набирается опыта. Ответ: насколько поезд и пушки теперь сильнее на этом рейсе, в процентах.
    lost() { sync(); if (LEVELS[save.level].endless) return null; const i = save.level; save.grit[i] = Math.min(GRIT.max, (save.grit[i] || 0) + 1); store(); return [tougher(), Math.round(grit() * GRIT.guns * 100)]; },
    get hullGrit() { return 1 + grit() * GRIT.hull; }, get gunGrit() { return 1 + grit() * GRIT.guns; },
    // Победа открывает следующий рейс. Ответ: 2 первая победа, 1 первая над сильным боссом, 0 повтор.
    win(hard) { sync(); const i = save.level, first = !save.won[i] ? 2 : hard && !save.hard[i] ? 1 : 0; save.won[i] = true; save.grit[i] = 0; if (hard) save.hard[i] = true; save.open = Math.max(save.open, Math.min(LEVELS.length, i + 2)); store(); return first; },
  };
})();
