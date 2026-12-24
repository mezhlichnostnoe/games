'use strict';
// Весь звук синтезируется на лету: файлов нет. Днём бодрый мотив, ночью тихий тревожный, сердцебиение растёт с опасностью.
const Sound = (() => {
  let ac, master, bus, noise, on = true, quiet = false, step = 0, nextAt = 0, night = false, danger = 0;
  function start() {
    if (ac) { if (ac.state !== 'running') apply(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A(); master = ac.createGain(); const comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination); bus = ac.createGain(); bus.gain.value = .3; bus.connect(master);
    noise = ac.createBuffer(1, ac.sampleRate * .4, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; nextAt = ac.currentTime + .1; apply();
  }
  function apply() { if (!ac) return; const go = on && !quiet; master.gain.value = go ? .8 : 0; if (go && ac.state !== 'running') ac.resume().catch(() => {}); if (!go && ac.state === 'running') ac.suspend().catch(() => {}); }
  function tone(f, at, len, type = 'square', vol = .1, to = f, out = master) { const o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, at + len); v.gain.setValueAtTime(vol, at); v.gain.exponentialRampToValueAtTime(.0008, at + len); o.connect(v); v.connect(out); o.start(at); o.stop(at + len + .02); }
  function hiss(at, len, vol, hz, type = 'highpass', out = master) { const s = ac.createBufferSource(), v = ac.createGain(), q = ac.createBiquadFilter(); s.buffer = noise; q.type = type; q.frequency.value = hz; v.gain.setValueAtTime(vol, at); v.gain.exponentialRampToValueAtTime(.0008, at + len); s.connect(q); q.connect(v); v.connect(out); s.start(at); s.stop(at + len); }
  const up = (a, list, gap, len, type, vol) => list.forEach((f, i) => tone(f, a + i * gap, len, type, vol));
  const FX = {
    tap: a => tone(520, a, .06, 'triangle', .14, 700), pay: a => { tone(988, a, .07, 'square', .045); tone(1319, a + .06, .16, 'square', .045); }, need: a => { tone(420, a, .1, 'triangle', .16, 560); tone(420, a + .14, .14, 'triangle', .16, 640); },
    fed: a => { hiss(a, .08, .3, 1500); hiss(a + .13, .08, .3, 1500); up(a + .25, [523, 659, 784, 1047], .06, .2, 'triangle', .16); }, gross: a => { tone(240, a, .35, 'sawtooth', .1, 90); hiss(a + .1, .25, .25, 700, 'lowpass'); }, clue: a => up(a, [784, 988, 1175, 1568], .07, .3, 'triangle', .14),
    buy: a => { tone(392, a, .1, 'triangle', .2); tone(784, a + .08, .2, 'triangle', .18); }, hatch: a => { hiss(a, .06, .4, 2000); up(a + .15, [523, 659, 784, 1047, 1319], .08, .3, 'square', .06); }, poor: a => tone(170, a, .14, 'square', .07, 130), flash: a => hiss(a, .18, .35, 3000),
    curtain: a => hiss(a, .3, .25, 1200), dusk: a => up(a, [659, 523, 440], .16, .4, 'triangle', .15), nightfall: a => { tone(220, a, 1.2, 'sine', .25, 82); tone(233, a, 1.2, 'triangle', .08, 87); }, loot: a => { tone(1319, a, .07, 'square', .06); tone(1760, a + .05, .18, 'square', .055); },
    escape: a => { hiss(a, .4, .6, 2500); for (let i = 0; i < 3; i++) { tone(740, a + .15 + i * .24, .12, 'square', .08); tone(554, a + .27 + i * .24, .12, 'square', .08); } }, caught: a => { hiss(a, .08, .4, 500, 'lowpass'); up(a + .06, [659, 784, 1047], .06, .22, 'square', .07); }, shock: a => { tone(90, a, .3, 'sawtooth', .2, 60); hiss(a, .3, .3, 4000); },
    lampOff: a => tone(600, a, .5, 'sawtooth', .1, 50), lampOn: a => tone(300, a, .1, 'triangle', .2, 900), cry: a => { tone(700, a, .4, 'sine', .2, 1100); tone(1100, a + .4, .5, 'sine', .2, 600); }, hush: a => tone(880, a, .09, 'sine', .2, 660), calm: a => up(a, [784, 659, 523], .1, .3, 'sine', .16), shatter: a => { hiss(a, .4, .7, 3000); tone(1500, a, .5, 'sawtooth', .09, 700); },
    knock: a => { tone(200, a, .06, 'triangle', .3, 120); tone(200, a + .11, .06, 'triangle', .3, 120); }, lost: a => up(a, [392, 330, 262], .16, .3, 'sawtooth', .07), morning: a => up(a, [523, 659, 784, 1047, 784, 1047], .11, .3, 'triangle', .15), hide: a => { tone(300, a, .12, 'sine', .15, 500); hiss(a + .1, .1, .12, 1500); },
    honk: a => { tone(330, a, .16, 'sawtooth', .16, 250); tone(415, a, .16, 'square', .07, 300); tone(330, a + .2, .24, 'sawtooth', .16, 220); tone(415, a + .2, .24, 'square', .07, 280); }, coo: a => { hiss(a, .16, .25, 2500); tone(520, a + .04, .14, 'sine', .15, 380); }, birds: a => { for (let i = 0; i < 4; i++) hiss(a + i * .09, .06, .16, 1800); tone(430, a + .1, .16, 'sine', .14, 360); tone(430, a + .3, .22, 'sine', .14, 340); },
    alarm: a => { for (let i = 0; i < 3; i++) { tone(880, a + i * .3, .14, 'square', .08); tone(660, a + .15 + i * .3, .14, 'square', .08); } }, enter: a => { tone(330, a, .12, 'triangle', .2, 440); tone(440, a + .1, .16, 'triangle', .18, 660); }, zen: a => { tone(523, a, 1.1, 'sine', .2); tone(1568, a, .7, 'sine', .05); }, plop: a => tone(500, a, .16, 'sine', .25, 140), brew: a => { for (let i = 0; i < 6; i++) tone(260 + i * 70, a + i * .07, .1, 'sine', .16, 420 + i * 90); hiss(a + .4, .3, .18, 1200); },
    born: a => { hiss(a, .08, .45, 1800); up(a + .12, [392, 523, 659, 784, 1047], .09, .34, 'square', .06); up(a + .62, [1319, 1568, 2093], .07, .5, 'triangle', .1); },
  };
  const DAY = [0, 4, 7, 9, 7, 4, 2, 4, 0, 4, 9, 12, 9, 7, 4, 2], BASS = [130.8, 98, 110, 87.3], CREEP = [0, -1, 3, -1, 6, -1, 5, -1, 0, -1, 3, -1, 8, 7, -1, -1];
  function tick() {
    if (!ac || ac.state !== 'running') return; const len = night ? .25 : .155; if (nextAt < ac.currentTime) nextAt = ac.currentTime + .03;
    while (nextAt < ac.currentTime + .16) {
      const s = step % 16, bar = Math.floor(step / 16) % 4, a = nextAt;
      if (night) { if (s === 0) tone(55, a, 3.6, 'sine', .5, 55, bus); if (danger > .5 ? s % 4 === 0 : s % 8 === 0) { tone(62, a, .14, 'sine', .5 + danger * .9, 38, bus); tone(62, a + .16, .14, 'sine', .3 + danger * .6, 38, bus); } const n = CREEP[(s + bar * 2) % 16]; if (n >= 0) tone(440 * 2 ** (n / 12), a, .5, 'sine', .11, 440 * 2 ** (n / 12), bus); if (s % 4 === 2) hiss(a, .04, .05, 7000, 'highpass', bus); }
      else { const r = BASS[bar]; if (s % 4 === 0) tone(r, a, .2, 'triangle', .5, r, bus); if (s % 4 === 2) { hiss(a, .05, .12, 5000, 'highpass', bus); for (const c of [4, 7]) tone(r * 2 * 2 ** (c / 12), a, .1, 'triangle', .13, r * 2 * 2 ** (c / 12), bus); } if ((s * 5 + bar) % 3 !== 0) { const f = 523 * 2 ** ((DAY[(s + bar * 3) % 16] + [0, -5, -3, -7][bar]) / 12); tone(f, a, .13, 'square', .045, f, bus); } }
      step++; nextAt += len;
    }
  }
  return { start, tick, play(k) { if (ac && ac.state === 'running' && FX[k]) FX[k](ac.currentTime + .005); }, set on(v) { on = v; apply(); }, get on() { return on; }, set quiet(v) { if (quiet !== v) { quiet = v; apply(); } }, set night(v) { night = v; }, set danger(v) { danger = v; }, get state() { return ac ? ac.state : 'none'; } };
})();
