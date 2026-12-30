// Звук. Записи, музыка и фон мест лежат в audio/ (собирает foley/pack.cjs), громкости и приглушение музыки считает mixer.js. Шаги прежние: записи из foley.js и свой подбор по покрытию.
(function () {
  'use strict';
  const RATE = 32000, data = {}, bufs = {}, busy = {}, pages = {}; let M = null; // M — карта звуков, data — записи строками, bufs — раскодированные
  window.AUDIO = (files, map) => { Object.assign(data, files); if (map) M = map; };
  let ac = null, mix = null, tune, tread, nb, on = true, held = false, mood = 0, stems = null, room = null, place = null, siren = null, vm = 1, vf = 1; // vm и vf — громкость музыки и всего остального, 1 как задумано
  const now = () => ac.currentTime, rnd = (a, b) => a + Math.random() * (b - a), quiet = () => { /* без записи играем дальше */ };
  // Раскодировать можно до первого нажатия: для этого есть отдельный контекст, он ничего не играет.
  let lab = null; const decode = s => new Promise((yes, no) => { const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, bin = typeof s !== 'string', q = bin ? '' : atob(s), u = bin ? new Uint8Array(s.slice(0)) : new Uint8Array(q.length); for (let i = 0; i < q.length; i++) u[i] = q.charCodeAt(i); lab = lab || new O(2, 1, RATE); const p = lab.decodeAudioData(u.buffer, yes, no); if (p && p.catch) p.catch(no); });
  // С диска файл из audio/ подключается тегом, на площадке это обычный mp3.
  const file = f => fetch('audio/' + f).then(r => { if (!r.ok) throw Error('нет ' + f); return r.arrayBuffer(); }).then(b => { data[f] = b; }).catch(e => { delete pages[f]; throw e; });
  const page = f => pages[f] || (pages[f] = window.PACKBIN ? file(f) : new Promise((yes, no) => { const e = document.createElement('script'); e.src = 'audio/' + f.replace('.mp3', '.js'); e.onload = () => { e.remove(); yes(); }; e.onerror = () => { e.remove(); delete pages[f]; no(Error('нет ' + e.src)); }; document.head.append(e); }));
  // loop — у музыки, фона и сирены: край петли сглаживается один раз, сразу после раскодирования.
  const take = (f, loop) => (bufs[f] ? Promise.resolve(bufs[f]) : busy[f] || (busy[f] = (data[f] ? Promise.resolve() : page(f)).then(() => decode(data[f])).then(b => (bufs[f] = loop ? window.HushMix.join(b, loop, M.mix.fadeLoop) : b)).finally(() => { delete busy[f]; })));
  // Шаги: начало записи находится по первому заметному звуку (mp3 добавляет в начало тишину).
  const clips = {}, was = {}; let ready = null;
  const load = () => ready || (ready = Promise.all([...Object.entries(window.FOLEY || {}).flatMap(([k, a]) => { clips[k] = []; return a.map(async q => { try { const b = await decode(q), d = b.getChannelData(0); let m = 0, i = 0; for (const v of d) m = Math.max(m, Math.abs(v)); while (i < d.length && Math.abs(d[i]) < m * 0.05) i++; clips[k].push({ b, at: Math.max(0, i / b.sampleRate - 0.003) }); } catch { /* шаг останется немым */ } }); }), ...(M ? Object.keys(data).filter(f => M.trims[f]).map(f => take(f, M.sounds.siren.files.includes(f) ? M.sounds.siren : null).catch(quiet)) : [])]).then(() => { for (const f of Object.keys(bufs)) if (!/^room-/.test(f)) delete data[f]; }));
  // Музыка едет следом за меню: первая загрузка из-за неё не длиннее.
  let songs = null; const tunes = () => songs || (songs = Promise.all(M.music.files.map(f => take(f, M.music))).then(a => { for (const f of M.music.files) delete data[f]; return a; }, e => { songs = null; throw e; }));

  function boot() {
    if (ac) { if (ac.state !== 'running' && !held) ac.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A || !M) return; let c; try { c = new A({ sampleRate: RATE }); } catch { try { c = new A(); } catch { return; } }
    build(c); if (held) c.suspend(); play3(); seat();
  }
  function build(c) {
    load(); ac = c; stems = room = siren = null; mix = window.HushMix.create(c, M); mix.master.gain.value = on ? M.mix.master : 0; mix.fx.gain.value = mix.amb.gain.value = vf;
    tune = c.createGain(); tune.gain.value = vm; tune.connect(mix.score); // ползунок музыки стоит до приглушения и не мешает ему
    // Шаги идут своим путём с прежним ограничителем: громкость та же, что в одобренной сцене.
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -7; lim.knee.value = 8; lim.ratio.value = 14; lim.attack.value = 0.002; lim.release.value = 0.14; lim.connect(mix.master); tread = c.createGain(); tread.gain.value = STEP * vf; tread.connect(lim);
  }
  const STEP = 1.0125;
  function clip(name, o = {}) {
    const a = clips[name]; if (!ac || !a || !a.length) return false; let i = Math.floor(Math.random() * a.length); if (i === was[name]) i = (i + 1) % a.length; was[name] = i;
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = a[i].b; s.playbackRate.value = (o.rate || 1) * rnd(0.95, 1.06); g.gain.value = (o.vol || 0.2) * rnd(0.88, 1.1); let n = s; const add = q => { n.connect(q); n = q; };
    if (o.cut) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.5; f.frequency.value = o.cut; add(f); } if (o.pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = o.pan; add(p); }
    n.connect(g).connect(tread); s.start(now(), a[i].at); return true;
  }
  // Глухой удар подошвы под шагом бегущего и жильца.
  function thump(f, len, to, vol) { const t = now(), q = ac.createOscillator(), g = ac.createGain(); q.frequency.setValueAtTime(f, t); q.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.005); g.gain.setTargetAtTime(0, t + 0.005, len / 3.6); q.connect(g).connect(tread); q.start(t); q.stop(t + len * 1.6 + 0.03); }
  // Покрытие → запись, громкость и насколько глухо. Вор в кедах, жильцы тяжелее и ниже.
  const FLOOR = { wood: ['wood', 1, 1], dark: ['wood', 1, 0.8], deck: ['wood', 1.1, 1.15], rug: ['carpet', 0.65, 1], carpet: ['carpet', 0.65, 1], tile: ['tile', 1.05, 1], check: ['tile', 1.05, 1], bath: ['tile', 1.1, 1.15], stone: ['stone', 1, 1], concrete: ['stone', 1, 0.9], herr: ['wood', 1, 0.8], pine: ['wood', 1, 1], terra: ['tile', 1.05, 1], ivory: ['tile', 1.05, 1], nero: ['tile', 1.05, 1], mint: ['tile', 1.05, 1], moro: ['tile', 1.05, 1], mats: ['stone', 1, 0.9], bay: ['stone', 1, 0.9], grid: ['stone', 1, 0.9], marble: ['tile', 1.05, 1], museum: ['tile', 1.05, 1], orbit: ['tile', 1.05, 1], labw: ['tile', 1.05, 1], show: ['tile', 1.05, 1], granite: ['stone', 1, 1], sandst: ['stone', 1, 1], neon: ['stone', 1, 0.9], rubber: ['stone', 1, 0.9], office: ['carpet', 0.65, 1], dock: ['stone', 1, 0.9], parq: ['wood', 1, 1], bank: ['tile', 1, 1], safe: ['stone', 1, 1.1], grass: ['grass', 0.9, 1] };
  function step(v, o) {
    const [name, vol, open] = FLOOR[o.floor] || FLOOR.wood, soft = o.soft === undefined ? 1 : o.soft, me = o.me !== false && !o.f, p = o.pace || 0;
    const ok = clip(name, me ? { vol: [0.11, 0.28, 0.37][p] * vol * v * (0.35 + 0.65 * soft), cut: [1100, 3600, 6500][p] * open * (0.45 + 0.55 * soft), rate: [0.94, 1, 1.05][p] } : { vol: [0.2, 0.28, 0.42][p] * vol * v, cut: 2600 * open, rate: 0.8, pan: o.pan });
    if (ok && (p === 2 || !me)) thump(me ? 86 : 68, 0.09, 42, (p === 2 ? 0.13 : 0.08) * v); if (ok) mix.duckMusic(now(), M.mix.stepDuck.duration, M.mix.stepDuck.amount * Math.min(v, 1)); return ok;
  }
  // Напольная глушилка звучит по-старому, без записи: владельцу новая запись била по ушам (30.12.2026). Три звука: поставили, гудит раз в секунду, выключилась. Идут путём шагов, там прежняя громкость.
  function tone(f, len, o) { const t = now() + (o.wait || 0), a = o.att || 0.005, q = ac.createOscillator(), g = ac.createGain(); let n = q; q.type = o.type || 'sine'; q.frequency.setValueAtTime(f, t); if (o.to) q.frequency.exponentialRampToValueAtTime(o.to, t + len); if (o.cut) { n = ac.createBiquadFilter(); n.type = 'lowpass'; n.frequency.value = o.cut; q.connect(n); } g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.vol, t + a); g.gain.setTargetAtTime(0, t + a, len / 3.6); n.connect(g).connect(tread); q.start(t); q.stop(t + len * 1.6 + 0.03); }
  function hiss(len, o) { if (!nb || nb.sampleRate !== ac.sampleRate) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const t = now() + o.wait, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; s.loop = true; f.type = 'bandpass'; f.frequency.value = o.f; f.Q.value = o.q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.vol, t + 0.004); g.gain.setTargetAtTime(0, t + 0.004, len / 3.6); s.connect(f).connect(g).connect(tread); s.start(t, Math.random() * 0.8); s.stop(t + len * 1.6 + 0.03); }
  const OLD = {
    humon() { for (let i = 0; i < 5; i++) hiss(0.05, { f: rnd(1800, 5200), q: 5, vol: 0.26, wait: i * 0.055 }); tone(1700, 0.35, { type: 'square', to: 180, vol: 0.05, wait: 0.12, cut: 2600 }); },
    hum() { tone(96, 0.9, { type: 'triangle', vol: 0.07, att: 0.2 }); tone(193, 0.9, { vol: 0.03, att: 0.2 }); },
    humoff() { tone(1400, 0.22, { type: 'triangle', to: 420, vol: 0.14 }); },
  };
  // Вариант частого звука: любой, кроме прошлого.
  const turn = {};
  function pick(id, o) { const a = window.HushMix.choose(M, id, o, 0), n = a.count; if (n < 2) return a; let i = Math.floor(Math.random() * n); if (i === turn[a.file]) i = (i + 1) % n; turn[a.file] = i; return window.HushMix.choose(M, id, o, i); }
  const ALT = { pry: 'cutter', crate: 'shutclang', junk: 'nokey', rare: 'goal', scan: 'spot', boxopen: 'safeopen', wheel: 'dialtick', vault: 'safeopen', curtain: 'camsee', achieve: 'goal', stamp: 'key', finale: 'goal' }; // пока записи нет, звучит похожая
  function play(id, v = 1, o = {}) {
    if (!ac || !on || held || !(v > 0.02)) return; if (id === 'step') { step(v, o); return; } if (OLD[id]) { OLD[id](); return; } if (!M.sounds[id]) id = ALT[id]; if (!M.sounds[id]) return;
    const c = pick(id, o), b = bufs[c.file]; if (b) mix.play(id, b, c, v);
  }
  // Музыка: три слоя одной длины идут вместе с первой секунды, настроение меняет только их громкость. 0 тихо, 1 подозрение, 2 погоня.
  function loop(b, it, to, t) { const src = ac.createBufferSource(), gain = ac.createGain(); src.buffer = b; src.loop = true; src.loopStart = it.loopStart; src.loopEnd = it.loopEnd; gain.gain.value = 0; src.connect(gain).connect(to); src.start(t, it.loopStart); return { src, gain }; }
  const ramp = (p, v, sec) => { const t = now(); window.HushMix.hold(p, t); p.linearRampToValueAtTime(v, t + sec); };
  const levels = sec => { if (stems) stems.forEach((s, i) => ramp(s.gain.gain, M.music.levels[mood][i], sec)); };
  function play3() { const c = ac; return tunes().then(a => { if (ac !== c || stems) return; const t = now() + 0.035; stems = a.map(b => loop(b, M.music, tune, t)); levels(0.112); }, quiet); }
  // Фон места: одновременно играет один, при переходе старый уходит, новый приходит.
  function seat() {
    const k = place, c = ac; if (!ac || !M || room && room.k === k) return; const it = M.ambience[k] || M.ambience[{ depot: 'store', bank: 'museum' }[k]], swap = b => { if (ac !== c || k !== place || room && room.k === k) return; if (room) { const old = room; ramp(old.gain.gain, 0, it ? it.fade : 0.3); old.src.stop(now() + 0.7); room = null; } if (b) { room = loop(b, it, mix.amb, now() + 0.01); room.k = k; ramp(room.gain.gain, it.volume, it.fade); } };
    if (it) take(it.files[0], it).then(swap, quiet); else swap(null);
  }
  // Дом и улица одного заказа держатся наготове, остальные места освобождают память.
  function near(list) { if (!M) return; for (const k in M.ambience) { const f = M.ambience[k].files[0]; if (list.includes(k)) take(f, M.ambience[k]).catch(quiet); else if (!(room && room.k === k)) delete bufs[f]; } }
  function wail(v) {
    if (!ac || !M) return; const it = M.sounds.siren, b = bufs[it.files[0]]; if (v <= 0) { if (siren) { const s = siren; siren = null; ramp(s.e.gain.gain, 0, it.fade); s.e.src.stop(now() + it.fade + 0.05); } return; }
    if (!siren) { if (!b) return; const c = window.HushMix.choose(M, 'siren'), e = mix.play('siren', b, c, 1); siren = { e, top: c.gain, v: 0 }; e.gain.gain.value = 0; }
    if (Math.abs(v - siren.v) > 0.01) { siren.v = v; ramp(siren.e.gain.gain, siren.top * v, it.fade); }
  }
  window.Sound = {
    boot, play, siren: wail, near, mood(m) { if (m === mood) return; mood = m; levels(M ? M.music.fade : 0); }, place(k) { if (k === place) return; place = k; seat(); },
    set(v) { on = v; if (ac) mix.master.gain.setTargetAtTime(v ? M.mix.master : 0, now(), 0.03); }, get on() { return on; },
    vol(m, f) { vm = m; vf = f; if (!ac) return; const t = now(); tune.gain.setTargetAtTime(m, t, 0.03); for (const g of [mix.fx, mix.amb]) g.gain.setTargetAtTime(f, t, 0.03); tread.gain.setTargetAtTime(STEP * f, t, 0.03); },
    hold(v) { held = v; if (!ac) return; if (v) ac.suspend(); else ac.resume(); },
    // Ночь кончилась или началась новая: старые звуки не тянутся следом.
    stop() { if (!ac) return; siren = null; mix.stopFX(); },
    get names() { return ['step', ...Object.keys(OLD).filter(k => !M || !M.sounds[k]), ...Object.keys(M ? M.sounds : {})]; }, _build: build, _ready: () => load(), _tunes: tunes, _play3: play3, _seat: seat, _step: step, _get: () => ({ ac, mix, stems, room, siren, tune, tread, mood, place, bufs, data, M }),
  };
  // Записи раскодируются сразу после загрузки страницы, музыка подключается, когда меню уже на экране.
  addEventListener('load', () => setTimeout(() => { load(); if (M) tunes().then(() => { if (ac) play3(); }, quiet); }, 300));
})();
