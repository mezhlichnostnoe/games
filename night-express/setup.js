// Настройки: графика, громкость, тряска, счётчик кадров. Хранятся на самом устройстве, отдельно от прогресса: у телефона и компьютера они свои.
// Setup.o: значения, Setup.open(on): показать или спрятать, Setup.init({ change, now }): change(ключ) сообщает о правке, now() отдаёт текущую ступень графики
window.Setup = (() => {
  'use strict';
  const KEY = 'night-express.setup', EN = document.documentElement.lang === 'en', L = (ru, en) => (EN ? en : ru);
  // gfx: 0 авто, 1 низкая, 2 средняя, 3 высокая. auto: до какой ступени авто дошло в прошлый раз. music, sound: 0–10, семёрка — громкость, на которую сведён звук. shake: 0–2
  const LIMIT = { gfx: 3, auto: 3, music: 10, sound: 10, shake: 2, fps: 1 }, o = { gfx: 0, auto: 0, music: 7, sound: 7, shake: 2, fps: 0 };
  try { const raw = JSON.parse(localStorage.getItem(KEY) || 'null') || {}; for (const k in LIMIT) if (Number.isInteger(raw[k]) && raw[k] >= 0 && raw[k] <= LIMIT[k]) o[k] = raw[k]; } catch (e) { /* закрыто или повреждено */ }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* хранилище закрыто */ } };
  let box = null, on = false, hook = { change() {}, now: () => 0 }, shut = null;
  const GFX = [L('Авто', 'Auto'), L('Низкая', 'Low'), L('Средняя', 'Medium'), L('Высокая', 'High')], STEP = [3, 2, 1, 1];
  const about = () => [
    L('Игра сама держит плавность. Сейчас: ', 'The game keeps itself smooth. Now: ') + GFX[STEP[hook.now()]].toLowerCase(),
    L('Для слабых устройств: самая быстрая', 'For weak devices: the fastest'),
    L('Мокрый блеск и свечение, без густого тумана', 'Wet shine and glow, no thick fog'),
    L('Всё включено: туман, тени в углах, полная чёткость', 'Everything on: fog, soft shadows, full sharpness'),
  ][o.gfx];
  const ROWS = [['gfx', L('Графика', 'Graphics'), GFX], ['music', L('Музыка', 'Music')], ['sound', L('Звуки', 'Sounds')], ['shake', L('Тряска экрана', 'Screen shake'), [L('Нет', 'Off'), L('Слабая', 'Light'), L('Полная', 'Full')]], ['fps', L('Кадры в секунду', 'Frame rate'), [L('Скрыть', 'Hide'), L('Показать', 'Show')]]];
  function set(k, v) { if (o[k] === v) return; o[k] = v; if (k === 'gfx') o.auto = 0; store(); hook.change(k); draw(); }
  function draw() {
    if (!box) return;
    for (const [k, , names] of ROWS) if (names) box.querySelectorAll(`[data-k=${k}] button`).forEach((b, i) => { b.classList.toggle('on', o[k] === i); b.setAttribute('aria-pressed', o[k] === i); });
      else { const r = box.querySelector(`[data-k=${k}] input`); if (+r.value !== o[k]) r.value = o[k]; r.style.setProperty('--v', o[k] * 10 + '%'); }
    box.querySelector('small').textContent = about();
  }
  function build() {
    box = document.createElement('div'); box.id = 'setup'; box.className = 'ui'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', L('Настройки', 'Settings'));
    box.innerHTML = `<div><h2>${L('Настройки', 'Settings')}</h2>${ROWS.map(([k, name, names]) => `<div class="row" data-k="${k}"><span>${name}</span>${names ? `<div class="seg">${names.map(n => `<button>${n}</button>`).join('')}</div>` : `<input type="range" min="0" max="10" step="1" aria-label="${name}">`}</div>${k === 'gfx' ? '<small></small>' : ''}`).join('')}<div class="buttons"><button class="main">${L('Готово', 'Done')}</button></div></div>`;
    for (const [k, , names] of ROWS) if (names) box.querySelectorAll(`[data-k=${k}] button`).forEach((b, i) => { b.onclick = () => { hook.click(); set(k, i); }; });
      else { const r = box.querySelector(`[data-k=${k}] input`); r.oninput = () => set(k, +r.value); r.onchange = () => hook.click(k); }
    box.querySelector('.main').onclick = () => { hook.click(); open(false); }; document.body.append(box);
    addEventListener('keydown', e => { if (on && e.code === 'Escape') { e.stopImmediatePropagation(); open(false); } }, true);
  }
  function open(yes, done) {
    if (yes === on) return; if (!box) build(); on = yes; box.classList.toggle('on', on); document.body.classList.toggle('tuning', on); draw();
    hook.change('open'); if (on) shut = done; else { const f = shut; shut = null; if (f) f(); }
  }
  // Счётчик кадров: считает настоящие кадры, обновляется дважды в секунду
  let meter = null, count = 0, from = 0;
  function tick(now) {
    if (!o.fps) { if (meter) { meter.remove(); meter = null; } return; }
    if (!meter) { meter = document.createElement('div'); meter.id = 'fps'; meter.className = 'ui'; document.body.append(meter); count = 0; from = now; }
    count++; if (now - from > 500) { meter.textContent = Math.round(count * 1000 / (now - from)) + L(' к/с', ' fps'); count = 0; from = now; }
  }
  // Авто запоминает, до чего дошло, и в следующий раз пробует на ступень лучше
  return { o, open, draw, tick, get on() { return on; }, init(h) { hook = { ...hook, click() {}, ...h }; }, lower(n) { o.auto = n; store(); draw(); }, start: () => (o.gfx ? 3 - o.gfx : Math.max(0, o.auto - 1)), loud: v => Math.pow(v / 7, 1.6) };
})();
