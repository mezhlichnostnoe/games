'use strict'
// Local Web Audio effects only. Master gain follows pause and mute.
let sound = null,
  muted = false

function unlockAudio() {
  if (sound) {
    if (sound.ctx.state === 'suspended') sound.ctx.resume();
    return
  }
  if (!window.AudioContext) return
  const ctx = new AudioContext(),
    master = ctx.createGain(),
    limiter = ctx.createDynamicsCompressor()
  master.gain.value = 0;
  master.connect(limiter);
  limiter.connect(ctx.destination)
  let noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  let data = noise.getChannelData(0),
    r = rng(400)
  for (let i = 0; i < data.length; i++) data[i] = 2 * r() - 1
  let engine = ctx.createOscillator(),
    gain = ctx.createGain(),
    filter = ctx.createBiquadFilter()
  engine.type = 'sawtooth';
  engine.frequency.value = 34;
  filter.frequency.value = 125
  gain.gain.value = .04;
  engine.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  engine.start()
  sound = {
    ctx,
    master,
    engine,
    gain,
    noise,
    lastSeen: new WeakSet()
  }
}

function burst(hz, length, volume, pan = 0, noise = true) {
  if (!sound || muted) return
  let {
    ctx,
    master
  } = sound, n = ctx.currentTime
  let src = noise ? ctx.createBufferSource() : ctx.createOscillator()
  if (noise) src.buffer = sound.noise
  else {
    src.type = 'sine';
    src.frequency.setValueAtTime(hz, n);
    src.frequency.exponentialRampToValueAtTime(hz * .39, n + length)
  }
  let g = ctx.createGain(),
    f = ctx.createBiquadFilter(),
    p = ctx.createStereoPanner()
  p.pan.value = pan;
  f.frequency.setValueAtTime(hz * 2, n);
  f.frequency.exponentialRampToValueAtTime(hz * .45, n + length)
  g.gain.setValueAtTime(.001, n);
  g.gain.linearRampToValueAtTime(volume, n + .008);
  g.gain.exponentialRampToValueAtTime(.001, n + length)
  src.connect(f);
  f.connect(g);
  g.connect(p);
  p.connect(master);
  src.start(n);
  src.stop(n + length)
}

function soundFrame(s, t, yaw, playing) {
  if (!sound) return
  let {
    ctx,
    master,
    engine,
    gain,
    lastSeen
  } = sound
  master.gain.setTargetAtTime(playing && !muted ? .49 : 0, ctx.currentTime, .035)
  if (!playing || muted) return
  if (sound.tank === t && sound.cd > 0 && t.cd <= 0) {
    burst(1600, .085, .09);
    burst(505, .08, .064, .16, false)
  }
  sound.tank = t;
  sound.cd = t.cd
  engine.frequency.setTargetAtTime(30 + abs(t.v) * 2.32, ctx.currentTime, .08)
  gain.gain.setTargetAtTime(.045 + abs(t.v) * .003, ctx.currentTime, .12)
  for (let f of s.fx) {
    if (lastSeen.has(f)) continue
    lastSeen.add(f)
    let d = dist(f, t),
      v = 1 / (1 + d / 42),
      a = sin(bearing(t, f) - yaw)
    if (d > 340) continue
    if (f.type === 'muzzle' || f.type === 'blast') {
      burst(112, .62, .85 * v, a, false);
      burst(560, .5, 1.3 * v, a);
      burst(120, 1.15, 1.55 * v, a)
    } else if (f.type === 'hit' || f.type === 'spark') {
      burst(2400, .21, .5 * v, a);
      burst(305, .29, .3 * v, a, false)
    } else if (f.type === 'dust' && d<70) {
      burst(420,.22,.45*v,a)
      burst(135,.16,.21*v,a,false)
    } else if (f.type === 'upgrade') burst(900, .32, .36)
  }
}
