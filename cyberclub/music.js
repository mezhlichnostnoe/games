'use strict';
// Весь звук синтезируется на лету: файлов нет.
const Sound = (() => {
  let ac, master, musicBus, on = true, quiet = false, step = 0, nextAt = 0, live = false, noise;
  function start() {
    if (ac) { if (ac.state !== 'running') apply(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A(); master = ac.createGain(); const comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination);
    musicBus = ac.createGain(); musicBus.gain.value = .3; musicBus.connect(master);
    noise = ac.createBuffer(1, ac.sampleRate * .3, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    nextAt = ac.currentTime + .1; apply();
  }
  function apply() {
    if (!ac) return; const go = on && !quiet; master.gain.value = go ? .8 : 0;
    if (go && ac.state !== 'running') ac.resume().catch(() => {}); if (!go && ac.state === 'running') ac.suspend().catch(() => {});
  }
  function tone(f, at, len, type = 'square', vol = .1, to = f, bus = master) {
    const o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, at + len);
    v.gain.setValueAtTime(vol, at); v.gain.exponentialRampToValueAtTime(.0008, at + len); o.connect(v); v.connect(bus); o.start(at); o.stop(at + len + .02);
  }
  function hiss(at, len, vol, hz, bus = master) {
    const s = ac.createBufferSource(), v = ac.createGain(), q = ac.createBiquadFilter(); s.buffer = noise; q.type = 'highpass'; q.frequency.value = hz;
    v.gain.setValueAtTime(vol, at); v.gain.exponentialRampToValueAtTime(.0008, at + len); s.connect(q); q.connect(v); v.connect(bus); s.start(at); s.stop(at + len);
  }
  const FX = {
    tap: a => tone(520, a, .06, 'triangle', .14, 700), cash: a => { tone(988, a, .08, 'square', .07); tone(1319, a + .07, .2, 'square', .07); },
    gift: a => { tone(1319, a, .07, 'square', .07); tone(1760, a + .05, .16, 'square', .06); }, build: a => { hiss(a, .06, .3, 1200); tone(180, a, .1, 'triangle', .35, 90); },
    ready: a => [523, 659, 784, 1047].forEach((f, i) => tone(f, a + i * .07, .22, 'triangle', .16)), buy: a => { tone(392, a, .1, 'triangle', .2); tone(784, a + .08, .2, 'triangle', .18); },
    fixed: a => { tone(660, a, .08, 'triangle', .18); tone(990, a + .08, .16, 'triangle', .18); }, trouble: a => { tone(330, a, .12, 'sawtooth', .07); tone(262, a + .13, .2, 'sawtooth', .07); },
    angry: a => tone(220, a, .4, 'sawtooth', .11, 80), poor: a => tone(170, a, .14, 'square', .07, 130), enter: a => { tone(1568, a, .1, 'sine', .07); tone(1175, a + .1, .22, 'sine', .07); },
    stream: a => { tone(200, a, .6, 'sawtooth', .1, 1200); [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, a + .45 + i * .06, .35, 'square', .06)); },
    over: a => [784, 659, 784, 1047].forEach((f, i) => tone(f, a + i * .13, .3, 'triangle', .17)), goal: a => [659, 784, 988, 1319].forEach((f, i) => tone(f, a + i * .08, .25, 'square', .06)),
  };
  // Мягкий бит: четыре аккорда, на стриме быстрее и плотнее.
  const ROOT = [110, 87.31, 130.81, 98], CHORD = [[0, 3, 7, 10], [0, 4, 7, 11], [0, 4, 7, 9], [0, 4, 7, 10]], MEL = [0, -1, 2, -1, 1, -1, 3, 2, -1, 1, -1, 0, 2, -1, 1, -1];
  function tick() {
    if (!ac || ac.state !== 'running') return; const len = live ? .115 : .165; if (nextAt < ac.currentTime) nextAt = ac.currentTime + .03;
    while (nextAt < ac.currentTime + .16) {
      const s = step % 16, bar = Math.floor(step / 16) % 4, r = ROOT[bar], ch = CHORD[bar], n = k => r * 2 ** (ch[k] / 12), a = nextAt;
      if (s % 8 === 0 || live && s % 4 === 0) tone(130, a, .16, 'sine', .6, 45, musicBus); if (s % 8 === 4) hiss(a, .12, .22, 1500, musicBus); if (s % 2 === 0) hiss(a, .035, live ? .14 : .07, 7000, musicBus);
      if ([0, 3, 6, 10, 13].includes(s)) tone(r, a, .2, 'triangle', .42, r, musicBus); if (s === 0) for (let k = 0; k < 4; k++) tone(n(k) * 2, a, len * 13, 'sine', .07, n(k) * 2, musicBus);
      const m = MEL[(step * 3 + bar) % 16]; if (m >= 0 && (live || Math.floor(step / 64) % 2)) tone(n(m) * 4, a, .18, live ? 'square' : 'triangle', live ? .05 : .09, n(m) * 4, musicBus);
      step++; nextAt += len;
    }
  }
  return { start, tick, play(k) { if (ac && ac.state === 'running' && FX[k]) FX[k](ac.currentTime + .005); }, set on(v) { on = v; apply(); }, get on() { return on; }, set quiet(v) { if (quiet !== v) { quiet = v; apply(); } }, set live(v) { live = v; }, get state() { return ac ? ac.state : 'none'; } };
})();
