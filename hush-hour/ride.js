// Экран загрузки ночи: фургон едет к дому по ночной улице. Фургон и фонарь сняты с моделей игры, город и луна те же, что в меню.
// Всё движение — на transform: браузер ведёт его сам, даже когда игра занята постройкой дома.
(function () {
  'use strict';
  const T = window.THREE, $ = id => document.getElementById(id), VAN = [-3.35, 3.45, 0, 3.25], POST = [-1.1, 1.1, 0, 4.9], PX = 150, ROWS = { far: [0.66, 0.5, 0.72], mid: [0.56, 0.47, 0.72], near: [0.66, 0.6, 0.8] };
  let sig = '', town = false, shown = 0, turn = -1, beat = 0;
  const put = (cv, src, sx = 0, sy = 0, w = src.width, h = src.height) => { cv.width = w; cv.height = h; cv.getContext('2d').drawImage(src, sx, sy, w, h, 0, 0, w, h); };
  // Ряд домов: картинка и её зеркало рядом, чтобы шва не было. Краски приглушены так же, как в меню.
  function row(k, im) {
    const cv = $('r_' + k), h = Math.min(320, im.naturalHeight), w = Math.round(im.naturalWidth * h / im.naturalHeight), g = cv.getContext('2d', { willReadFrequently: true }); cv.width = w * 2; cv.height = h; g.drawImage(im, 0, 0, w, h); g.translate(w * 2, 0); g.scale(-1, 1); g.drawImage(im, 0, 0, w, h);
    const D = g.getImageData(0, 0, w * 2, h), P = D.data, c = ROWS[k]; for (let i = 0; i < P.length; i += 4) { const l = Math.max(P[i], P[i + 1], P[i + 2]) / 255, v = Math.min(1, Math.max(0, (l - 0.26) / 0.36)); for (let j = 0; j < 3; j++) P[i + j] = P[i + j] * (c[j] * (1 - v) + [1.3, 1.12, 0.8][j] * v); } g.putImageData(D, 0, 0);
  }
  // Снимки готовятся в меню заранее. Новая краска фургона — новый снимок.
  function shoot(view) {
    if (!town) { const P = view.base.pics; if (!Object.values(P).every(im => im.complete && im.naturalWidth)) return false; town = true; for (const k in ROWS) row(k, P[k]); const m = P.moon; put($('r_moon'), m, 0, 0, m.naturalWidth, m.naturalHeight); const R = window.Rich; if (R.has('streetlamp')) { const o = new T.Mesh(R.merge([{ k: 'streetlamp', x: 0, z: 0 }]), R.mat({}, { side: T.DoubleSide })); put($('r_post'), view.photo(o, POST, 110)); o.geometry.dispose(); o.material.dispose(); } }
    const s = view.gear.paint; if (s === sig) return true; sig = s; const v = view.van(false), cv = view.photo(v, VAN, PX); v.traverse(o => o.material && o.material.dispose()); put($('r_van'), cv); put($('r_wet'), cv);
    for (const [id, x] of [['r_w1', -1.88], ['r_w2', 1.78]]) { const r = Math.round(0.385 * PX), q = $(id); put(q, cv, Math.round((x - VAN[0]) * PX) - r, Math.round((VAN[3] - 0.4) * PX) - r, r * 2, r * 2); } return true;
  }
  // Браузер тоже готовит эффекты для надписей, и первая реплика или метка над жильцом тормозила кадр. Здесь они заранее рисуются почти прозрачными. Копии живут только вместе с экраном.
  function rehearse() {
    const k = $('rideX'); k.innerHTML = '<div class="mark on"><div class="q" style="--c:#ff5a4a;--p:60%"><span>!</span></div><div class="hp"><i style="width:60%"></i></div><div class="z">z z z</div></div><div class="mark on"><div class="q" style="--c:#7fb2ff;--p:30%"><span>☎</span></div></div><div class="say">?!…</div><div class="say me">?!…</div><div class="say bad">!</div><div class="pay">+$100</div><div id="hp"><i></i><i class="no"></i></div><div id="slots"><span class="on w2"></span><span></span></div>';
    for (const [id, c] of [['prompt', 'on'], ['prompt', 'on crack hot'], ['cop', 'on'], ['way', 'on'], ['teach', 'on'], ['toast', 'on'], ['goal', 'hot'], ['near', 'hot lit']]) { const o = $(id); if (!o) continue; const q = o.cloneNode(true); q.className = (o.classList.contains('glass') ? 'ui glass ' : 'ui ') + c; q.removeAttribute('style'); if (id === 'prompt') { q.style.setProperty('--p', '40%'); q.querySelector('#pText').textContent = $('rideT').textContent; q.querySelector('#pSub').textContent = '$820 · 2'; } k.append(q); }
    [...k.children].forEach((e, i) => { if (!['cop', 'teach', 'toast', 'goal', 'near', 'hp', 'slots'].includes(e.id)) e.style.transform = `translate(${(innerWidth * 0.3 + i * 21.3).toFixed(1)}px,${(innerHeight * 0.4 + i * 9.7).toFixed(1)}px) translate(-50%,-100%)`; }); // дробные места, как у меток в игре: для них браузер рисует текст иначе
    let n = 9; clearInterval(beat); beat = setInterval(() => { n = n ? n - 1 : 9; for (const e of k.querySelectorAll('.q span,#pKey,#copN,.pay')) e.textContent = n; }, 90); // таймеры и счётчики меняются на ходу: перерисовка куска надписи — отдельный эффект
  }
  function show(name, stars, tips, L) { turn = turn < 0 ? Math.floor(Math.random() * tips.length) : (turn + 1) % tips.length; $('rideS').innerHTML = stars; $('rideK').textContent = L.ride; $('rideT').textContent = name; $('rideD').textContent = tips[turn]; set(0, 0); $('ride').classList.add('on'); shown = performance.now(); rehearse(); }
  function set(k, s = 0.3) { const b = $('rideB').firstChild; b.style.transition = `transform ${s}s ease-out`; b.style.transform = `scaleX(${k})`; $('rideB').setAttribute('aria-valuenow', Math.round(k * 100)); }
  function hide() { $('ride').classList.remove('on'); clearInterval(beat); $('rideX').textContent = ''; shown = 0; }
  window.Ride = { shoot, show, set, hide, get on() { return shown > 0; }, get age() { return shown ? (performance.now() - shown) / 1000 : 0; } };
})();
