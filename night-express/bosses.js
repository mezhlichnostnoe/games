 
 
 
window.Bosses = g => {
'use strict';
const { T, L, R, V, scene, train, clamp, lerp, ease, turn, play, voice, pop, big, puff, burst, boom, tracer, halo, tag, cars, CAR_X, SLOTS, ROOF, solidMat, glowMat } = g;
const { min, max, abs, sin, cos, hypot, atan2, PI } = Math, smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const S = () => g.S(), tall = () => innerWidth < innerHeight, near = () => (tall() ? 0.72 : 1), clock = () => g.clock();
 
const PAIN = [1, 1.2, 1.4, 1.55, 1.6, 1.6], pain = () => PAIN[Meta.index] * Math.pow(1.07, max(0, S().night - 4));
const hard = () => (S().hard ? 1 : 0), wind = t => t * (S().hard ? 0.93 : 1), rest = f => (f.torn ? 1.7 : 2.3) * (S().hard ? 0.9 : 1) * (f.risen ? 0.8 : 1);
const mid = i => cars.mid(i), last = () => S().cars.length - 1, hurt = (dmg, i) => g.hit(dmg * pain(), i), names = { big: '', small: '' };
const live = () => S().cars.map((c, i) => (c.loose ? -1 : i)).filter(i => i >= 0);
 
function goal(skip = []) { const all = live(), a = all.filter(i => !skip.includes(i)), from = a.length ? a : all; if (!from.length) return -1; const iron = from.find(i => S().cars[i].kind === 'iron'); return iron !== undefined && R() < 0.5 ? iron : from[Math.floor(R(from.length))]; }
 
const ringMat = () => new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { of: { value: 4 }, n: { value: 4 }, left: { value: 1 }, a: { value: 1 }, c: { value: new T.Color('#ffb04a') } },
vertexShader: 'varying vec2 p; void main(){ p = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
fragmentShader: 'uniform float of, n, left, a; uniform vec3 c; varying vec2 p; void main(){ float r = length(p), k = atan(p.x, p.y) / 6.2831853 + .5, s = k * of, f = fract(s), lit = step(floor(s) + .5, n); float ring = smoothstep(.68, .73, r) * (1. - smoothstep(.93, .98, r)) * smoothstep(.02, .06, f) * (1. - smoothstep(.94, .98, f)); vec3 col = mix(vec3(.3, 1., .72), c, lit); float al = ring * mix(.4, 1., lit), dark = smoothstep(.62, .66, r) * (1. - smoothstep(.98, 1., r)) * .45; float t = left * .62; al = max(al, step(.02, left) * smoothstep(t - .05, t - .02, r) * (1. - smoothstep(t + .02, t + .05, r)) * .9); if (max(al, dark) < .02) discard; gl_FragColor = vec4(mix(vec3(.03, .02, .06), col, step(dark, al)), max(al, dark) * a);\n#include <colorspace_fragment>\n}' });
const rings = Array.from({ length: 8 }, () => { const m = new T.Mesh(new T.PlaneGeometry(1, 1), ringMat()); m.visible = false; m.renderOrder = 9; m.frustumCulled = false; scene.add(m); return m; });
let marks = [];
 
function mark(o) { const m = { rx: 0, y: 0, z: 0, size: 3.4, left: 1, pop: 0, color: '#ffb04a', get x() { return this.wx === undefined ? train.x + this.rx : this.wx; }, ...o }; m.of = m.of || m.n; marks.push(m); return m; }
Object.defineProperty(mark, 'body', { get: () => marks.find(m => m.body && !m.gone) });
const wipe = test => { for (const m of marks) if (!test || test(m)) m.gone = true; marks = marks.filter(m => !m.gone); };
function drain(m, dmg) {
if (m.gone) return; m.pop = 1; if (m.full) { m.hp -= dmg; m.n = Math.ceil(max(0, m.hp) / m.full * m.of); } else m.n--;
if (m.hit) m.hit(m); if (m.n <= 0) { m.gone = true; m.done(m); }
}
 
function strike(m, dmg, from, color, width) {
const to = V(m.x + R(-0.4, 0.4), m.y + R(-0.4, 0.4), m.z + R(-0.4, 0.4)); tracer(from, to, color, width); boom(to.x, to.y, to.z, 60, color); play('shot', 'gun'); burst(to.x, to.y, to.z, 4, { spark: true, color: m.spark || '#ffe0a0', a: 0.35, b: 0.04, g: 6, vx: train.v }, 5);
if (m.body) g.hurtFoe(f, dmg, true); else drain(m, dmg);  
}
 
const struck = () => { const m = mark.body; if (m) drain(m, 0); };
 
function pick(x, y, toScreen, strict) {
let b = null, d = strict ? 0 : 56; for (const m of marks) { const p = toScreen(m.x, m.y, m.z), q = toScreen(m.x, m.y + m.size * 0.5, m.z), k = hypot(p.x - x, p.y - y) - max(24, min(90, abs(q.y - p.y))) - (strict ? 6 : 0); if (p.ok && k < d) { d = k; b = m; } } return b;
}
 
const plateMat = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 0 }, a: { value: 0 }, t: { value: 0 }, c: { value: new T.Color('#ff4326') } },
vertexShader: 'varying vec2 p; void main(){ p = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
fragmentShader: 'uniform float k, a, t; uniform vec3 c; varying vec2 p; void main(){ vec2 q = abs(p); float e = max(q.x, q.y), edge = max(smoothstep(.955, .97, q.x), smoothstep(.88, .92, q.y)), fill = step(e, k), stripe = step(.5, fract(p.x * 3.2 + p.y * .9 - t)); float al = max(edge * .95, fill * (.42 + .22 * stripe)) + .12; gl_FragColor = vec4(mix(c, vec3(1., .86, .5), edge * .5 + fill * k * .35), al * a);\n#include <colorspace_fragment>\n}' });
const plates = Array.from({ length: CAR_X.length + 1 }, (_, i) => { const m = new T.Mesh(new T.PlaneGeometry(7.3, 3.7).rotateX(-PI / 2), plateMat()); m.visible = false; m.renderOrder = 4; m.k = m.on = 0; m.position.y = i ? ROOF + 0.12 : 4.3; scene.add(m); return m; });
const warn = (i, k, color = '#ff4326') => { const p = plates[i + 1]; if (!p) return; p.k = p.on > 0.15 ? max(p.k, k) : k; p.on = 0.2; p.material.uniforms.c.value.set(color); };
 
let shots = [];
const kit = fn => { const s = window.Kit.make(), l = window.Kit.make(); fn(s, l); return { solid: s.parts.length ? s.build() : null, glow: l.parts.length ? l.build() : null }; }, defs = {}, def = (k, fn) => defs[k] || (defs[k] = kit(fn));
const LOOK = {
ice: { color: '#a8ecff', make: (s, l) => { s.rock(1.45, '#a4def6', {}).rock(1.05, '#e2f7ff', { x: 0.7, y: 0.5, z: 0.4 }).rock(0.9, '#8fd0f0', { x: -0.7, y: -0.4, z: -0.6 }); l.rock(0.7, '#7ff0ff', { x: 0.5, y: 0.3, z: 0.9 }); } },
fire: { color: '#ff8a3a', make: (s, l) => { l.rock(0.95, '#ff7a1e', {}).rock(0.66, '#ffd24a', { x: 0.3, y: 0.3 }); s.rock(0.7, '#3a2028', { x: -0.4, y: -0.4, z: 0.3 }); } },
dark: { color: '#c87aff', make: (s, l) => { l.rock(0.8, '#a84aff', {}).rock(0.5, '#ffc0ff', { x: 0.25, y: 0.25 }); for (let i = 0; i < 6; i++) s.cone(0.24, 1.5, 4, '#2c1f46', { x: cos(i * 1.05) * 0.8, z: sin(i * 1.05) * 0.8, rz: -cos(i * 1.05) * 1.3, rx: sin(i * 1.05) * 1.3 }); } },
};
LOOK.rock = { color: '#ffc06a', make: s => { s.rock(1.5, '#7c879c', { sy: 0.85 }).rock(1, '#9aa6bb', { x: 0.7, y: 0.6, z: 0.3 }).rock(0.95, '#667189', { x: -0.7, y: -0.3, z: -0.5 }).rock(0.6, '#b4bfd2', { x: -0.2, y: 0.9, z: -0.5 }); } };
 
function launch(kind, from, i, o = {}) {
const look = LOOK[kind], d = def(kind, look.make), obj = new T.Group(); if (d.solid) obj.add(new T.Mesh(d.solid, solidMat)); if (d.glow) obj.add(new T.Mesh(d.glow, glowMat)); const h = halo(look.color, 7, o.bare ? 0.25 : 0.75); obj.add(h); scene.add(obj); if (d.solid) obj.children[0].castShadow = true;
const s = { kind, i, k: 0, dur: wind(o.dur || 1.5), arc: o.arc === undefined ? 3 : o.arc, x0: from.x - train.x, y0: from.y, z0: from.z, dx: R(-1.6, 1.6), obj, land: o.land, path: o.path, spin: R(3, 6) }; obj.scale.setScalar(o.size || 1);
s.mark = mark({ rx: s.x0, y: s.y0, z: s.z0, n: (o.hits || 2) + hard(), size: 3.6 * (o.size || 1), color: look.color, spark: look.color, done: () => { s.dead = true; play('explode'); g.shake(0.2); boom(obj.position.x, obj.position.y, obj.position.z, 200, look.color); burst(obj.position.x, obj.position.y, obj.position.z, 18, { spark: true, color: look.color, a: 0.6, b: 0.05, g: 7, vx: train.v * 0.8 }, 9); if (o.shot) o.shot(); } });
shots.push(s); return s;
}
function moveShots(dt) {
for (const s of shots) {
s.k += dt / s.dur; const k = min(1, s.k), x = train.x + lerp(s.x0, mid(s.i) + s.dx, k), [y, z] = s.path ? s.path(k) : [lerp(s.y0, ROOF + 0.7, k) + sin(k * PI) * s.arc, lerp(s.z0, 0, k)];
s.obj.position.set(x, y, z); s.obj.rotation.x += dt * s.spin; s.obj.rotation.z += dt * s.spin * 0.7; Object.assign(s.mark, { rx: x - train.x, y, z, left: 1 - k }); warn(s.i, k * k, s.kind === 'ice' ? '#4ab8ff' : s.kind === 'dark' ? '#b04aff' : '#ff5a1e');
if (s.kind !== 'rock' && R() < dt * 45) puff(x + R(-0.4, 0.4), y + R(-0.4, 0.4), z + R(-0.4, 0.4), { spark: true, color: LOOK[s.kind].color, a: 0.6, b: 0.05, vy: R(0, 2), life: 0.45, vx: train.v * 0.7 });
if (k < 1 || s.dead) continue;
s.dead = s.mark.gone = true; g.shake(0.75); train.shake = 1.2; g.red(0.5); play('ram'); boom(x, y + 0.6, z, 420, LOOK[s.kind].color); burst(x, y, z, 26, { spark: true, color: LOOK[s.kind].color, a: 0.6, b: 0.05, g: 8, vx: train.v * 0.8 }, 9); burst(x, y, z, 8, { a: 0.7, b: 2, color: '#55627e', vx: train.v * 0.7 }, 4); s.land(s.i);
}
for (const s of shots) if (s.dead) scene.remove(s.obj); shots = shots.filter(s => !s.dead);
}
 
let walls = [];
const slab = side => def('wall' + side, (s, l) => {
const c = ['#a4def6', '#e2f7ff', '#7fc4ea', '#c4ecff'], z0 = side * 2.1; s.cone(1.15, side ? 4.6 : 6, 5, c[0], { y: side ? 2 : 2.7, z: z0, rx: side * 0.12 }).cone(0.85, side ? 3.4 : 4.4, 5, c[1], { x: -0.7, y: 1.6, z: z0 + 0.8, rx: side * 0.2 + 0.18, rz: 0.22 }).cone(0.8, side ? 3.2 : 4, 5, c[2], { x: -0.5, y: 1.5, z: z0 - 0.85, rx: side * 0.2 - 0.22, rz: 0.28 }).rock(1.05, c[3], { x: -0.9, y: 0.6, z: z0, sy: 0.8 }).rock(0.7, c[1], { x: -1.4, y: 0.35, z: z0 + 0.9 });
for (let i = 0; i < 3; i++) s.cone(0.3, 2.1, 4, c[1], { x: -1.4 + i * 0.3, y: 0.8, z: z0 - 1 + i, rz: 0.85 }); l.cone(0.42, side ? 2.4 : 3.6, 4, '#8ff4ff', { x: -0.62, y: 1.9, z: z0 + 0.1, rz: 0.1 });
});
function raise(x, k = 1) {
const o = new T.Group(), parts = [0, 1, -1].map(n => { const d = slab(n), p = new T.Group(); p.add(new T.Mesh(d.solid, solidMat), new T.Mesh(d.glow, glowMat)); p.children[0].castShadow = true; o.add(p); return p; }), h = halo('#7fe8ff', 13, 0.5); h.position.y = 2.4; o.add(h); o.scale.set(1.15, 1.45, 1.55); o.position.set(x, -9, 0); scene.add(o); voice('iceWall', 'ice');
const full = WALL[Meta.index] * (1 + 0.3 * (S().night - 1)) * k * (S().hard ? 1.3 : 1), w = { x, o, parts, t: 0, far: x - train.x };
w.mark = mark({ wx: x, y: 3.4, z: 0, hp: full, full, of: 6, n: 6, size: 5.6, color: '#7fe8ff', spark: '#c8f6ff', hit: m => { play('crack'); burst(x - 1.5, R(1, 4), R(-2, 2), 4, { color: '#bfeaff', a: 0.4, b: 0.06, g: 10 }, 5); for (const [i, at] of [[2, 4], [1, 2]]) if (m.n <= at && parts[i].visible) { parts[i].visible = false; chunks(x, 1.8, i === 2 ? -2.1 : 2.1, 5, 0); g.shake(0.2); } }, done: () => { w.dead = true; chunks(x, 2.4, 0, 10, 4); g.shake(0.5); play('explode'); pop(L('Разбита!', 'Shattered!'), x, 6, 0, '#9ff0ff'); S().scrap++; if (f) f.broke = (f.broke || 0) + 1; } });
walls.push(w); g.shake(0.6); play('ice'); play('ram'); burst(x, 0.5, 0, 24, { spark: true, color: '#c8f6ff', a: 0.4, b: 0.04, g: 8 }, 9); burst(x, 0.5, 0, 8, { a: 0.9, b: 2.8, color: '#a9c0dc' }, 5); return w;
}
const WALL = [20, 21, 25, 30, 36, 34];
function moveWalls(dt) {
for (const w of walls) {
w.t += dt; w.o.position.y = -9 * (1 - smooth(w.t / 0.3)); w.mark.left = clamp((w.x - train.x) / w.far, 0, 1);
if (w.dead || train.x + 0.8 < w.x) continue;
const k = max(0.4, w.mark.hp / w.mark.full); w.dead = w.mark.gone = true; chunks(w.x, 2.2, 0, 14, 16); hurt(24 * k, -1); g.shake(1.1); g.red(0.9); train.shake = 1.7; train.v = max(9, train.v - 5); play('ram'); play('hurt'); boom(w.x, 3, 2, 420, '#9fe8ff'); big(L('Стена устояла!', 'The wall held!'), '#ff8a7a');
}
for (const w of walls) if (w.dead) scene.remove(w.o); walls = walls.filter(w => !w.dead);
}
 
const BITS = 40, bitMat = solidMat.clone(), bitMesh = new T.InstancedMesh(window.Kit.make().rock(0.6, '#fff', { sx: 1.25, sy: 0.7 }).build(), bitMat, BITS); bitMat.emissive.set('#0a1620'); bitMesh.frustumCulled = false; bitMesh.castShadow = true; bitMesh.count = 0; scene.add(bitMesh);
const m4 = new T.Matrix4(), q4 = new T.Quaternion(), e4 = new T.Euler(), v4 = new T.Vector3(), s4 = new T.Vector3(), c4 = new T.Color(), UP = new T.Vector3(0, 1, 0); for (let i = 0; i < BITS; i++) bitMesh.setColorAt(i, c4.set('#fff'));
let bits = [];
function chunks(x, y, z, n, vx, color = ['#a4def6', '#e2f7ff', '#7fc4ea'], power = 7) { for (let i = 0; i < n; i++) bits.push({ x: x + R(-0.8, 0.8), y: y + R(-1, 1.6), z: z + R(-1.6, 1.6), vx: vx + R(-3, 5), vy: R(3, power + 2), vz: R(-power, power), s: R(0.6, 1.9), t: 0, life: R(1.1, 1.9), spin: R(4, 11), color: color[i % color.length] }); if (bits.length > BITS) bits.splice(0, bits.length - BITS); }
function moveBits(dt) {
for (const b of bits) { b.t += dt; b.vy -= 19 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < 0.3) { b.y = 0.3; b.vy *= -0.4; b.vx *= 0.7; b.vz *= 0.7; } } bits = bits.filter(b => b.t < b.life);
bits.forEach((b, i) => { const s = b.s * min(1, (b.life - b.t) * 3); bitMesh.setMatrixAt(i, m4.compose(v4.set(b.x, b.y, b.z), q4.setFromEuler(e4.set(b.t * b.spin, b.t * b.spin * 0.6, 0)), s4.set(s, s * 0.8, s))); bitMesh.setColorAt(i, c4.set(b.color)); }); bitMesh.count = bits.length; bitMesh.instanceMatrix.needsUpdate = bitMesh.instanceColor.needsUpdate = true;
}
 
let at = 0, f = null, rig = null, dim = 0, dimTo = 0; const rigs = [];
function next(act, soft = 1) { f.act = act; f.st = 0; f.soft = soft; wipe(m => m.body); }
 
const guard = (n, size, where, done) => { const m = mark({ n: n + hard(), size, body: true, done }); m.where = where; return m; };
function broke(str = L('Сбит!', 'Interrupted!')) { big(str, '#7fe0c0'); voice('broken', 'merge'); g.shake(0.5); S().scrap += 2; f.foiled = (f.foiled || 0) + 1; }
const kick = () => { f.move = KIT[at].moves(f)[f.turn++ % KIT[at].moves(f).length]; f.wind = 1.7; };
const glide = (key, to, rate, dt) => { f[key] = lerp(f[key], to, ease(rate, dt)); };
const q = (o, axis, to, rate, dt) => { o.rotation[axis] = lerp(o.rotation[axis], to, ease(rate, dt)); };
const guns = () => g.slots().map((m, i) => (m ? i : -1)).filter(i => i >= 0);
 
const alpha = {
cy: 3.3, size: 1, moves: f => (f.torn ? ['leap', 'ram', 'call', 'ram'] : ['ram', 'ram', 'call']),
enter() { Object.assign(f, { rx: -g.tail() - 26, z: -9, side: -1, off: 12 }); next('run'); },
step(dt) {
const far = near(), tail = g.tail(); let tx = -f.off, z = 8.5 * far, rate = 1.8, rot = 0, y = 0;
if (f.act === 'run' && f.st > rest(f) + 0.7) {
kick(); f.goal = f.move === 'leap' ? last() : goal(); if (f.move === 'leap' && f.goal < 0) f.move = 'ram'; f.off = clamp(-mid(f.goal) + R(-1, 1), 5, tail - 2); f.wind = wind(1.9); next('aim'); play('boss');
guard(4, 5.4, () => [f.rx, 3.3, f.z], () => { broke(); next('stun'); });
}
if (f.act === 'aim') {
z = 11 * far; rot = 0.7; f.flash = sin(clock() * 30) > 0.3 ? 0.05 : f.flash; const k = f.st / f.wind; mark.body && (mark.body.left = 1 - k); if (f.move !== 'call') warn(f.goal, k);
if (k >= 1) { if (f.move === 'call') { next('run'); voice('howl', 'boss'); big(L('Вожак зовёт стаю!', 'The Alpha calls the pack!'), '#ff8a7a'); for (let i = 0; i < 5 + 2 * hard(); i++) g.spawn('runner', train.x + f.rx - R(2, 9), f.z + R(-5, 5)); } else next(f.move === 'leap' ? 'jump' : 'ram'); f.x0 = f.rx; f.z0 = f.z; }
}
if (f.act === 'ram') {
z = 2.8; rate = 10; rot = 1.1; warn(f.goal, 1);
if (f.st > 0.36) { hurt(26, f.goal); g.shake(1.1); g.red(1); train.shake = 1.8; play('hurt'); play('ram'); burst(train.x + mid(f.goal), 2, f.side * 1.6, 26, { spark: true, color: '#ffb35c', a: 0.4, b: 0.04, g: 9, vx: train.v * 0.6 }, 9); if (R() < 0.4) { f.side *= -1; f.off = tail + 6; } next('run'); }
}
 
if (f.act === 'jump') {
const k = min(1, f.st / 0.55); f.rx = lerp(f.x0, mid(f.goal) - 0.6, k); f.z = lerp(f.z0, 0, k); f.y = lerp(0, ROOF, k) + sin(k * PI) * 4.2; f.rot = turn(f.rot, 0, ease(9, dt)); warn(f.goal, 1); f.x = train.x + train.v * dt + f.rx; f.ph += dt * 5;
if (k < 1) return; next('ride'); f.hop = 0; hurt(8, f.goal); g.shake(1.1); g.red(0.6); train.shake = 1.6; play('ram'); burst(train.x + f.rx, ROOF, 0, 20, { color: '#6f4a3b', a: 0.5, b: 0.08, g: 11, vx: train.v * 0.7 }, 7);
guard(8, 5.6, () => [f.rx, ROOF + 3.4, 0], () => { broke(L('Сброшен!', 'Thrown off!')); next('thrown'); f.x0 = f.rx; });
}
if (f.act === 'ride') {
const i = f.goal = min(f.goal, last()), m = mark.body; f.hop += dt; if (m) m.left = clamp(1 - (f.hop / 2.3), 0, 1); glide('rx', mid(i) - 0.4, 3.4, dt); f.y = ROOF + (abs(mid(i) - 0.4 - f.rx) > 0.5 ? abs(sin(f.ph)) * 0.5 : 0); f.z = 0; f.rot = turn(f.rot, 0, ease(9, dt)); f.ph += dt * (abs(mid(i) - f.rx) > 0.8 ? 11 : 4); f.x = train.x + train.v * dt + f.rx;
warn(i, clamp(f.hop / 2.3, 0, 1)); hurt(8 * dt, i); train.shake = max(train.shake, 0.5); for (const s of [2 * i, 2 * i + 1]) if (i >= 0 && g.slots()[s]) g.slots()[s].jam = max(g.slots()[s].jam || 0, 0.25);
if (R() < dt * 9) burst(f.x, ROOF, R(-1, 1), 2, { spark: true, color: '#ffb35c', a: 0.2, b: 0.03, g: 9, vx: train.v }, 4);
if (f.hop > 2.3) { f.hop = 0; if (i < 0) { next('thrown'); f.x0 = f.rx; hurt(14, -1); g.shake(1); g.red(1); play('hurt'); } else { f.goal--; play('ram'); g.shake(0.5); } }
return;
}
if (f.act === 'thrown') { const k = min(1, f.st / 0.8); f.rx = f.x0 - k * 9; f.z = f.side * k * 9 * far; f.y = ROOF * (1 - k) + sin(k * PI) * 3; f.rot = f.side * k * 5; f.x = train.x + train.v * dt + f.rx; f.ph += dt * 16; if (k < 1) return; f.y = 0; g.shake(0.8); play('crash'); burst(f.x, 0.4, f.z, 14, { a: 0.7, b: 2.2, color: '#55627e' }, 5); next('stun', 1.5); }
if (f.act === 'stun') { tx -= 14; z = 10 * far; if (f.soft < 1.4) f.soft = 1.4; if (f.st > 2.4) next('run'); }
f.rx += clamp((tx - f.rx) * 1.5, -9, 9) * dt; f.z = lerp(f.z, f.side * z, ease(rate, dt)); f.y = lerp(f.y, y, ease(8, dt)); f.x = train.x + train.v * dt + f.rx;
f.rot = turn(f.rot, f.side * rot, ease(8, dt)); f.ph += dt * (f.act === 'stun' ? 5 : 9);
const beat = Math.floor(f.ph / PI); if (beat !== f.beat) { f.beat = beat; g.shake(0.16); burst(f.x, 0.2, f.z, 2, { a: 0.6, b: 1.6, color: '#55627e' }, 2); }
},
hint: () => ({ aim: { ram: L('Вожак разгоняется! Попади в кольцо, пока он не ударил', 'The Alpha charges! Hit the ring before it rams'), call: L('Вожак зовёт стаю: собей вой выстрелами', 'The Alpha calls the pack: shoot to stop the howl'), leap: L('Он прыгнет на крышу! Стреляй в кольцо', 'It will leap on the roof! Shoot the ring') }[f.move], ride: L('Он на крыше и идёт к тебе! Сбрось его', 'It is on the roof and coming for you! Knock it off') })[f.act],
 
view(t, x, q) { const s = clamp(f.z / 8, 0, 1), m = 0.45 + 0.65 * q; return t ? [x + 6 - s, (21 + 2 * s) * m, 5.5 + 4.6 * s, x - 17 * q - s, 0.6 * s, -0.5 + 4.6 * s, 2.4] : [x + 3 - 4 * q, 17 * m, 21 * m, x - 17 * q, 1, -1, 1.8]; },
};
 
const giant = {
cy: 5.6, size: 1.22, near: 0.55, moves: f => (f.torn ? ['wall', 'throw', 'wall', 'throw'] : ['throw', 'wall']),
enter() { Object.assign(f, { rx: 21, y: 34, z: 0, rot: PI }); next('enter'); },
step(dt) {
const run = 11 + sin(clock() * 0.9) * 1.2;
if (f.act === 'enter') { f.y = max(0, 34 - 38 * f.st * f.st); if (!f.y && !f.down) { f.down = true; g.shake(1.4); play('ram'); play('ice'); g.red(0.3); chunks(train.x + f.rx, 0.6, 0, 14, 12); burst(train.x + f.rx, 0.5, 0, 26, { a: 1, b: 3, color: '#a9c0dc', vx: train.v }, 9); } if (f.st > 2.3) next('run'); }
if (f.act === 'run') { glide('rx', run, 1.7, dt); glide('z', sin(clock() * 0.8) * 0.5, 2, dt); if (f.st > rest(f)) { kick(); next(f.move === 'wall' ? 'dash' : 'pick'); play('boss'); if (f.move === 'throw') f.boulders = f.torn ? 2 + hard() : 1 + hard(); } }
 
if (f.act === 'pick') { glide('rx', run + 2, 2, dt); if (f.st > wind(1)) { next('toss'); f.tossed = 0; f.aimed = []; } }
if (f.act === 'toss' && f.tossed < f.boulders && f.st > f.tossed * 0.5) {
const i = goal(f.aimed); f.aimed.push(i); f.tossed++; g.shake(0.3); play('shot', 'mortar');
launch('ice', V(train.x + f.rx - 1.5, 9.5, 1), i, { dur: 1.75, hits: 3, arc: 5, size: 1.15, land: i => { hurt(17, i); for (const s of [2 * i, 2 * i + 1]) if (i >= 0 && g.slots()[s]) g.freeze(s, 4.5); chunks(train.x + mid(i), ROOF + 0.8, 0, 7, train.v * 0.8); } });
}
if (f.act === 'toss' && f.st > f.boulders * 0.5 + 0.5) next('run');
 
if (f.act === 'dash') { glide('rx', 37, 2.1, dt); if (f.st > 1.1) { f.wind = wind(1.6); next('aim'); guard(4, 6, () => [f.rx - 1, 5.6, f.z], () => { broke(L('Поскользнулся!', 'He slips!')); next('slip', 1.6); }); } }
if (f.act === 'aim') { glide('rx', 39, 2, dt); mark.body && (mark.body.left = 1 - f.st / f.wind); if (f.st > f.wind) { next('slam'); f.walls = 0; } }
if (f.act === 'slam') { const n = f.torn ? 2 : 1; if (f.walls < n && f.st > 0.22 + f.walls * 0.45) { raise(train.x + 35 + f.walls * 25, f.walls ? 0.8 : 1); f.walls++; } glide('rx', walls.length ? 46 + (f.torn ? 22 : 0) : 30, 2.4, dt); if (f.walls >= n && f.st > 1 && !walls.length) next('run'); }
if (walls.length) train.v = max(13.5, train.v - dt * 9);  
 
if (f.act === 'slip') { f.rx -= dt * 17; if (f.rx < 4.4) { next('fly'); g.hurtFoe(f, f.full * 0.045); if (f.hp <= 0) return; big(L('ТАРАН!', 'RAMMED!'), '#ffd070'); play('horn'); play('ram'); g.shake(1.4); g.slow(0.35); boom(train.x + 3, 3, 1, 600, '#c8f6ff'); chunks(train.x + 4, 3, 0, 14, 20); burst(train.x + 3, 3, 0, 30, { spark: true, color: '#c8f6ff', a: 0.6, b: 0.05, g: 8, vx: train.v }, 11); } }
if (f.act === 'fly') { const k = min(1, f.st / 1); f.rx = lerp(4.4, 22, k); f.y = sin(k * PI) * 7; if (k === 1) { f.y = 0; g.shake(0.9); play('crash'); chunks(train.x + f.rx, 0.4, 0, 8, 12); next('run'); } }
f.x = train.x + train.v * dt + f.rx; f.rot = PI; f.ph += dt * 5;
if (f.y < 0.2 && f.act !== 'fly') for (const s of [-1.2, 1.2]) if (R() < dt * 26) puff(f.x + R(0, 1), 0.3, f.z + s, { spark: R() < 0.6, color: '#c8f0ff', a: 0.4, b: 0.05, vx: train.v * 0.45, vy: R(1, 4), g: 6, life: 0.6 });
if (R() < dt * 8) puff(f.x + R(-2, 2), R(3, 8), R(-2, 2), { a: 0.6, b: 2.4, life: 1, color: '#c4dcf4', vx: train.v * 0.4, vy: -0.6 });
},
pose(dt, act = f.act, st = f.st) {
const t = clock(), r = rig, up = act === 'aim', down = act === 'slam' && st < 0.8, lie = act === 'slip', fly = act === 'fly', roar = act === 'enter' && f.down && st > 1.15, one = act === 'pick';
r.arms.forEach((a, i) => { const s = i ? -1 : 1, thr = (one && !i) || (act === 'toss' && !i && st < 0.25); q(a, 'z', up ? 2.75 + sin(t * 40) * 0.05 : down ? 0.75 : lie ? 1.7 + sin(t * 17 + i) * 0.5 : fly ? 2 + sin(t * 20 + i) * 0.7 : roar ? 0.5 : thr ? 2.9 : act === 'toss' && !i ? 0.5 : 0.45 + sin(t * 2.4 + i * 2.4) * 0.3, down || act === 'toss' ? 22 : 8, dt); q(a, 'x', -s * (up ? 0.2 : down ? 0.1 : roar ? 1.35 : lie || fly ? 1 : 0.42), 8, dt); q(a.fore, 'z', up ? 0.25 : down ? 0.1 : roar ? 0.2 : thr ? 0.1 : 0.75 + sin(t * 2.4 + i) * 0.2, 9, dt); });
r.legs.forEach((l, i) => q(l, 'z', lie ? 1.5 - i * 0.2 : fly ? sin(t * 15 + i * 3) * 0.6 : (i ? -0.42 : 0.36) + sin(t * 1.7) * 0.06, 8, dt));
q(r.body, 'z', lie ? 1.2 : 0, lie ? 5 : 8, dt); r.body.position.y = lerp(r.body.position.y, lie ? 1.5 : 2.8 + sin(t * 3.4) * 0.12, ease(8, dt)); q(r.torso, 'z', up ? 0.24 : down ? -0.75 : roar ? 0.3 : -0.12 + sin(t * 1.9) * 0.05, down ? 20 : 7, dt); q(r.torso, 'x', sin(t * 1.7) * 0.07, 6, dt); q(r.head, 'z', roar ? 0.45 : up ? 0.2 : -0.1, 7, dt); q(r.head, 'y', sin(t * 0.9) * 0.22, 4, dt);
r.o.rotation.z = fly ? -st * 7 : 0; r.boulder.visible = one; if (one) { r.boulder.position.set(0.2, 10.4, 2.6); r.boulder.scale.setScalar(clamp(st * 1.5, 0.1, 1)); r.boulder.rotation.y += dt * 2; }
if (roar && !f.roared) { f.roared = true; voice('giantRoar', 'boss'); g.shake(0.9); }
},
hint: () => ({ pick: L('Великан выламывает глыбу! Сбей её на лету', 'The giant tears out a boulder! Shoot it in the air'), toss: L('Сбей глыбу, пока не упала на вагон!', 'Shoot the boulder before it hits the wagon!'), dash: L('Он готовит ледяную стену! Целься в грудь', 'He readies an ice wall! Aim for the chest'), aim: L('Попади в кольцо, и он упадёт под паровоз!', 'Hit the ring and he falls under the engine!'), slam: walls.length ? L('Стена на рельсах! Ломай её скорее', 'A wall on the tracks! Break it fast') : '', slip: L('Сейчас протараним!', 'Brace for ramming!') })[f.act],
view(t, x, q) { const ahead = walls.length || ['dash', 'aim', 'slip', 'fly', 'slam', 'enter'].includes(f.act); return ahead ? (t ? [x - 20, 17.5, 4.5, x + 20, 0, -0.4, 2] : [x - 17, 11.5, 10, x + 19, 2, -0.5, 2]) : t ? [x - 16 - 24 * q, 17 + 9 * q, 5, x + 6 - 3 * q, 0, -0.8, 1.7] : [x - 9 - 20 * q, 10 + 6 * q, 11, x + 9 - 4 * q, 1.5 + max(0, 1.1 - q) * 3, -0.5, 1.7]; },
fog: 0.0085,
 
topple(b, dt) {
if (!b.r0) { b.r0 = b.x - train.x; b.r1 = min(b.r0, 16); } const k = clamp((b.t - 0.45) / 1.05, 0, 1); b.x = train.x + train.v * dt + (b.t < 0.45 ? lerp(b.r0, b.r1, b.t / 0.45) : lerp(b.r1, 3.6, k * k)); b.vx = train.v; b.z = lerp(b.z, 0, ease(4, dt)); b.y = 0; rig.skin.color.setRGB(2 + k, 2.5 + k, 3 + k);
if (R() < dt * 26 && b.t < 1.5) { chunks(b.x, R(3, 8), 0, 1, train.v * 0.8); play('crack'); g.shake(0.25); }
if (k === 1 && !b.gone) { b.gone = true; rig.o.visible = false; play('ram'); play('explode'); play('ice'); g.shake(1.5); g.slow(0.3); boom(b.x, 5, 2, 900, '#c8f6ff'); for (const y of [2, 5, 8]) chunks(b.x, y, 0, 13, train.v + 7, undefined, 11); burst(b.x, 5, 0, 60, { spark: true, color: '#dff8ff', a: 0.7, b: 0.05, g: 7, vx: train.v }, 15); burst(b.x, 3, 0, 16, { a: 1.3, b: 3.6, color: '#c4dcf4', vx: train.v }, 7); big(L('Вдребезги!', 'Smashed to pieces!'), '#9ff0ff'); }
return true;
},
last: (b, t) => (t ? [b.x + 15, 11, 14, b.x - 3, 4.2, 0, 4] : [b.x + 13, 6, 14, b.x - 2, 4.6, 0, 4]),
};
 
const wyrm = {
jet: Array.from({ length: 7 }, () => { const h = halo('#ff7a1e', 4, 0); h.visible = false; h.renderOrder = 3; scene.add(h); return h; }),
cy: 0, get size() { return tall() ? 0.86 : 1.08; }, moves: f => (f.torn ? ['steal', 'rain', 'breath', 'call'] : ['rain', 'breath', 'rain', 'call']),
enter() { Object.assign(f, { rx: -g.tail() - 34, y: 21, z: -3, a: PI, side: 1, dir: 1 }); next('enter'); },
 
fly(x, y, z, rate, dt, look) { const ox = f.rx, oy = f.y, oz = f.z; glide('rx', x, rate, dt); glide('y', y, rate, dt); glide('z', z, rate, dt); const dx = f.rx - ox + dt * 5, dz = f.z - oz, dy = f.y - oy; f.rot = turn(f.rot, look === undefined ? atan2(-dz, dx) : look, ease(6, dt)); f.pitch = lerp(f.pitch || 0, look === undefined ? clamp(atan2(dy, hypot(dx, dz)), -0.8, 0.8) : f.look || 0, ease(5, dt)); },
step(dt) {
const far = near(), tail = g.tail(), flap = act => ['aim', 'hover', 'stoop'].includes(act);
f.ph += dt * (flap(f.act) ? 13 : f.act === 'down' ? 4 : 7.5);
if (f.act === 'enter') { const k = smooth(f.st / 2.2); f.rx = lerp(-tail - 34, tall() ? 4 : 11, k); f.y = 21 - sin(k * PI) * 12 + k * -11; f.z = lerp(-3, 5 * far, k); f.rot = turn(f.rot, -0.2, ease(5, dt)); f.pitch = cos(k * PI) * -0.45; if (f.st > 0.9 && !f.down) { f.down = true; voice('wyrmRoar', 'boss'); g.shake(1); train.shake = 1.4; for (let i = 0; i < 24; i++) puff(train.x - R(tail), ROOF + 1, R(-2, 2), { vx: 4, vy: -1, vz: R(-6, 6), a: 0.6, b: 2, color: '#6a5a62' }); } if (f.st > 2.2) { next('run'); f.a = 0; } }
if (f.act === 'run') { f.a += dt * 0.95 * f.dir; this.fly(-tail * 0.62 + cos(f.a) * (tail * 0.36 + 3), 7.2 + sin(f.a * 2) * 1.1, sin(f.a) * 8.4 * far, 3, dt); if (f.st > rest(f) + 0.3) { kick(); if (f.move === 'steal' && !guns().length) f.move = 'rain'; this.start(); } }
 
if (f.act === 'line') { this.fly(-tail - 9, 10.5, f.side * 2.6 * far, 2.6, dt); if (f.st > 1.05) { next('pass'); f.x0 = f.rx; f.drops = []; let n = (f.torn ? 3 : 2) + hard(); const used = []; while (n--) { const i = goal(used); used.push(i); f.drops.push(i); } f.drops.sort((a, b) => b - a); } }
if (f.act === 'pass') { const k = f.st / 1.9; f.rot = turn(f.rot, 0, ease(6, dt)); f.pitch = 0; f.rx = lerp(f.x0, 12, k); const off = smooth((k - 0.55) / 0.45); f.y = 10.5 + sin(k * 9) * 0.5 - off * 3; glide('z', f.side * (2.6 + off * 15) * far, 3 + off * 3, dt); f.rot = turn(f.rot, -f.side * off * 0.9, ease(5, dt)); while (f.drops.length && f.rx > mid(f.drops[0]) - 3) { const i = f.drops.shift(); play('fire'); launch('fire', V(train.x + f.rx + 1, f.y - 1.6, f.z), i, { dur: 1.7, hits: 2, arc: 0.6, size: 1.1, land: i => { hurt(11, i); if (i >= 0) cars.ignite(i, 1); } }); } if (k >= 1 && !f.drops.length) { next('run'); f.a = f.side * 0.6; f.side *= -1; } }
 
if (f.act === 'hover') { this.fly(mid(f.goal) + 5.5, 7.2, f.side * 8.6 * far, 3.2, dt, f.side * 2.5); f.look = -0.4; if (f.st > 0.85) { next('aim'); f.wind = wind(2); guard(5, 5, () => [f.rx + cos(f.rot) * 0.6, f.y - 0.2, f.z - sin(f.rot) * 0.6], () => { broke(L('Подавился огнём!', 'It chokes on its fire!')); next('drop', 1.6); f.v = 0; boom(f.x, f.y, f.z, 500, '#ff9a4a'); play('explode'); burst(f.x, f.y, f.z, 26, { spark: true, color: '#ff9a4a', a: 0.7, b: 0.05, g: 6, vx: train.v }, 10); }); } }
if (f.act === 'aim') {
const k = f.st / f.wind; mark.body && (mark.body.left = 1 - k);
if (f.move === 'breath') { this.fly(mid(f.goal) + 5.5, 7.2 + k * 0.8, f.side * 8.6 * far, 3, dt, f.side * 2.5); warn(f.goal, k); for (let i = R() < dt * 70 ? 2 : 0; i--;) { const a = R(6.28), r = R(2, 4); puff(f.x + 1 + cos(a) * r, f.y + sin(a) * r, f.z, { vx: train.v - cos(a) * r * 3, vy: -sin(a) * r * 3, life: 0.33, spark: true, color: '#ffb04a', a: 0.35, b: 0.08 }); } if (k >= 1) { next('blow'); voice('breath', 'fire'); } }
else { this.fly(SLOTS[f.slot] - 0.4, 10.2 - k * 1.6, 0, 4, dt, 0); f.look = -0.5; const m = g.slots()[f.slot]; if (!m) return next('run'); if (k >= 1) { next('snatch'); f.y0 = f.y; } }
}
if (f.act === 'blow') {
this.fly(mid(f.goal) + 5, 6.8, f.side * 8.2 * far, 3, dt, f.side * 2.5); warn(f.goal, 1); hurt(20 * dt / 1.2, f.goal); g.shake(0.35); train.shake = max(train.shake, 0.7); g.red(0.3);
for (let i = 0; i < 4; i++) { const k = R(), ex = train.x + mid(f.goal) + R(-2.5, 2.5) - f.x - 1; puff(f.x + 1, f.y - 0.6, f.z, { spark: true, color: ['#ff4a12', '#ff8a24', '#ffc04a'][Math.floor(R(3))], a: 0.5, b: 1.3, life: 0.42, vx: train.v + ex / 0.42, vy: (ROOF - 0.6 - f.y + R(-0.6, 0.8)) / 0.42, vz: -f.z / 0.42 * (0.8 + k * 0.3) }); }
if (f.st > 1.2) { if (f.goal >= 0) cars.ignite(f.goal, 1); next('run'); f.a = atan2(f.z, f.rx + tail * 0.62); }
}
 
if (f.act === 'drop') { f.v += 26 * dt; f.y = max(0.9, f.y - f.v * dt); f.pitch = lerp(f.pitch, -0.7, ease(4, dt)); glide('z', f.side * 8 * far, 3, dt); glide('rx', -tail * 0.5, 1.5, dt); if (f.y <= 0.9) { next('down', 1.6); g.shake(1.1); play('ram'); burst(f.x, 0.4, f.z, 24, { a: 0.9, b: 2.8, color: '#6a5a62' }, 8); } }
if (f.act === 'down') { f.y = 0.9 + abs(sin(f.st * 6)) * 0.15; f.pitch = lerp(f.pitch, 0, ease(5, dt)); f.rot = turn(f.rot, sin(f.st * 5) * 0.4, ease(5, dt)); glide('z', f.side * 7.4 * far, 3, dt); glide('rx', -tail * 0.55, 1.2, dt); if (R() < dt * 30) puff(f.x - R(0, 9), 0.3, f.z + R(-1, 1), { a: 0.5, b: 1.9, color: '#6a5a62', vx: train.v * 0.3 }); if (f.st > 2.7) { next('run'); f.a = f.side * PI / 2; play('flap'); } }
 
if (f.act === 'stoop') { const m = g.slots()[f.slot]; if (!m) return next('run'); this.fly(SLOTS[f.slot] - 1, 11, 0, 3.4, dt); if (f.st > 0.8) { f.wind = wind(1.7); next('aim'); guard(4, 5, () => [f.rx, f.y - 0.2, f.z], () => { broke(L('Отогнан!', 'Driven off!')); next('run'); f.a = 1; }); } }
if (f.act === 'snatch') { const k = min(1, f.st / 0.28); f.y = lerp(f.y0, ROOF + 2.6, sin(k * PI / 2)); if (k === 1) { f.gun = g.take(f.slot); if (!f.gun) return next('run'); next('carry'); f.wind = 6.5; rig.head.add(f.gun.obj); f.gun.obj.position.set(2.5, -1.2, 0); f.gun.obj.scale.setScalar(1.5); g.shake(0.8); play('snap'); play('hurt'); big(L('Змей украл пушку!', 'The wyrm stole a gun!'), '#ff6a5c'); boom(f.x, ROOF + 1, 0, 300, '#ffb35c'); burst(f.x, ROOF + 0.4, 0, 20, { spark: true, color: '#ffb35c', a: 0.4, b: 0.04, g: 9, vx: train.v }, 7); guard(7, 5.2, () => [f.rx, f.y - 0.4, f.z], () => this.giveBack()); } }
if (f.act === 'carry') { const k = f.st / f.wind; mark.body && (mark.body.left = 1 - k); f.a = f.st * 1.5; this.fly(-tail * 0.6 + cos(f.a) * 8, 7.6 + k * 1.5, sin(f.a) * 7.8 * far, 2.6, dt); if (k >= 1) { pop(L('Пушка потеряна', 'Gun lost'), f.x, f.y, f.z, '#ff8a7a'); play('snap'); if (f.gun) rig.head.remove(f.gun.obj); f.gun = null; next('run'); } }
if (f.act === 'roar') { this.fly(-tail * 0.4, 9.5, 5 * far * f.side, 2.4, dt, 0.4); f.look = 0.5; if (f.st > 1 && !f.called) { f.called = true; play('boss'); g.shake(0.6); for (let i = 0; i < 3 + hard(); i++) g.spawn('bomber', train.x - tail - R(8, 16), (i % 2 ? 1 : -1) * R(3, 9)); } if (f.st > 1.5) { next('run'); f.a = f.side; } }
f.x = train.x + train.v * dt + f.rx;
if (R() < dt * (f.torn ? 24 : 9)) puff(f.x - R(0, 8), f.y + R(-0.6, 0.6), f.z + R(-0.6, 0.6), { spark: true, color: R() < 0.6 ? '#ff7a2e' : '#ffc04a', a: 0.35, b: 0.04, vx: train.v * 0.6, vy: R(-1, 1.5), life: 0.8 });
},
start() {
play('boss'); if (f.move === 'rain') return next('line'); if (f.move === 'call') { f.called = false; return next('roar'); }
if (f.move === 'breath') { f.goal = goal(); f.side = tall() || f.z < 0 ? -1 : 1; return next('hover'); }
f.slot = guns().sort((a, b) => g.slots()[b].lvl - g.slots()[a].lvl)[0]; next('stoop');  
},
giveBack() { const u = f.gun; f.gun = null; if (u) { rig.head.remove(u.obj); g.give(u, f.slot); } broke(L('Пушка спасена!', 'Gun saved!')); next('run'); f.a = 2; },
pose(dt, act = f.act) {
const r = rig, z = this.size, t = clock(); r.o.position.set(train.x, 0, 0); r.o.rotation.set(0, 0, 0); r.o.scale.setScalar(1); r.head.position.set(f.rx, f.y, f.z); r.head.scale.setScalar(z * 1.12); r.head.rotation.set(0, f.rot, (f.pitch || 0) + sin(t * 2.3) * 0.05, 'YZX'); q(r.jaw, 'z', act === 'blow' ? -0.75 : act === 'aim' ? -0.2 - f.st * 0.2 : act === 'enter' || act === 'roar' ? -0.6 : act === 'drop' ? -0.5 : -0.12 - max(0, sin(t * 1.7)) * 0.12, 9, dt);
if (!r.co) r.co = r.coils.map((_, i) => ({ x: f.rx - 1.3 * (i + 1), y: f.y, z: f.z }));
let px = f.rx - cos(f.rot) * 0.5, py = f.y, pz = f.z + sin(f.rot) * 0.5; const low = act === 'down' || act === 'drop' || act === 'dead';
r.co.forEach((c, i) => {
c.x -= dt * 7; c.y += (low ? -9 : sin(t * 3.1 - i * 0.75) * 1.7) * dt; c.z += cos(t * 2.3 - i * 0.6) * 0.8 * dt; if (low) c.y = max(c.y, 0.75); const gap = (i ? 1.28 : 1.5) * z * (1 - i * 0.035); let dx = c.x - px, dy = c.y - py, dz = c.z - pz, d = hypot(dx, dy, dz) || 1; c.x = px + dx / d * gap; c.y = py + dy / d * gap; c.z = pz + dz / d * gap; dx = px - c.x; dy = py - c.y; dz = pz - c.z;
const o = r.coils[i]; o.position.set(c.x, c.y, c.z); o.rotation.set(0, atan2(-dz, dx), atan2(dy, hypot(dx, dz)), 'YZX'); o.scale.setScalar(z); px = c.x; py = c.y; pz = c.z;
});
this.jet.forEach((h, i) => { const on = act === 'blow', k = (i + 0.6) / 7; h.visible = on; if (!on) return; h.position.set(train.x + lerp(f.rx + cos(f.rot) * 1.8, mid(f.goal), k), lerp(f.y - 0.5, ROOF, k), lerp(f.z - sin(f.rot) * 1.8, 0.4, k)); h.material.color.set(i < 2 ? '#fff0a0' : i < 5 ? '#ff9a2e' : '#ff5a14'); h.material.opacity = 0.85 * min(1, f.st * 6) * (0.8 + sin(t * 40 + i) * 0.2); h.scale.setScalar(2.6 + k * 6 + sin(t * 31 + i * 2) * 0.5); });
const beat = sin(f.ph), fold = low ? 1 : 0; r.fold = lerp(r.fold || 0, fold, ease(6, dt)); r.wings.forEach((w, i) => { const s = i ? -1 : 1; w.rotation.x = -s * lerp(0.2 + beat * 0.62, -0.25, r.fold); w.tip.rotation.x = s * lerp(0.25 - sin(f.ph - 0.9) * 0.55, 0.15, r.fold); w.rotation.y = s * r.fold * 0.7; }); if (beat > 0.97 && !r.beat && !low) { r.beat = 1; play('flap'); } if (beat < 0) r.beat = 0;
r.paws.forEach((p, i) => { p.rotation.z = act === 'carry' ? 0.1 : -0.5 + sin(t * 2 + i) * 0.1; });
},
hint: () => ({ line: L('Змей заходит на поезд! Сбивай огонь в воздухе', 'The wyrm lines up! Shoot the fire out of the air'), pass: L('Сбивай огонь, пока не упал на вагоны!', 'Shoot the fire before it lands!'), hover: L('Он набирает огонь: целься в голову', 'It draws in fire: aim for the head'), aim: f.move === 'steal' ? L('Змей хочет украсть пушку! Стреляй в кольцо', 'The wyrm wants your gun! Shoot the ring') : L('Попади в кольцо, и он подавится огнём!', 'Hit the ring and it chokes on its fire!'), stoop: L('Змей выбрал пушку на крыше! Отгони его', 'The wyrm picked a gun! Drive it off'), carry: L('Он уносит пушку! Стреляй, чтобы выронил', 'It has your gun! Shoot until it drops it'), drop: L('Падает!', 'It falls!'), down: L('Он на земле! Бей, сейчас урон больше', 'It is down! Strike now for extra damage') })[f.act],
view(t, x, q) { const m = 0.42 + 0.6 * q; return f.act === 'enter' ? (t ? [x + 13, 9, 13, x - 11, 8, -1, 2.2] : [x + 14, 7, 15, x - 8, 8, -2, 2.2]) : t ? [x + 8, 23 * m, 7, x - 16 * q, 2.6, -0.5, 1.7] : [x + 4 - 4 * q, 15 * m, 24 * m, x - 16 * q, 3.2, -1, 1.7]; },
lost(dt) { this.pose(dt); f.a = (f.a || 0) + dt * 0.8; this.fly(-9 + cos(f.a) * 12, 9, sin(f.a) * 9, 2, dt); f.ph += dt * 7; f.x = train.x + f.rx; },
 
topple(b, dt) {
if (!b.fell) { if (f.gun) this.giveBack(); b.y = f.y; b.fell = true; b.r0 = b.x - train.x; b.vy = 3; b.pz = f.z; } b.vy -= 13 * dt; b.y = max(0.9, b.y + b.vy * dt); const rel = lerp(b.x - train.x, -g.tail() - 5, ease(b.landed ? 1.5 : 0.8, dt)); b.x = train.x + train.v * dt + rel; b.vx = train.v; b.z = lerp(b.z, (f.z < 0 ? -1 : 1) * 3.4, ease(1.6, dt)); Object.assign(f, { rx: rel, y: b.y, z: b.z, pitch: b.landed ? 0.1 : -0.7, rot: f.rot + (b.landed ? sin(b.t * 9) * dt : dt * 3) });
for (let i = 0; i < 2; i++) if (b.t < 2.7 && R() < dt * 50) { const c = rig.co ? rig.co[Math.floor(R(rig.co.length))] : { x: rel, y: b.y, z: b.z }; puff(train.x + c.x, c.y, c.z, { spark: true, color: R() < 0.5 ? '#ff5a14' : '#ffb04a', a: 1, b: 0.08, vx: train.v * 0.7, vy: R(2, 6), life: 0.6 }); if (R() < 0.3) puff(train.x + c.x, c.y + 1, c.z, { a: 0.8, b: 3, color: '#2a262f', vy: 3, vx: train.v * 0.5, life: 1.2 }); }
if (b.y <= 0.9 && !b.landed) { b.landed = true; g.shake(1.4); play('ram'); boom(b.x, 2, b.z, 700, '#ff9a4a'); burst(b.x, 0.5, b.z, 34, { a: 1, b: 3.4, color: '#6a5a62', vx: train.v * 0.5 }, 11); } if (b.landed && R() < dt * 40) puff(b.x - R(6), 0.3, b.z + R(-1, 1), { a: 0.6, b: 2.4, color: '#6a5a62', vx: train.v * 0.4 });
this.pose(dt, 'dead'); const k = clamp((b.t - 2.3) / 0.7, 0, 1); if (k) { rig.skin.color.setScalar(1.6 * (1 - k * 0.8)); rig.coils.forEach((c, i) => { const n = clamp(k * 3 - (COILS() - i) * 0.2, 0, 1); if (n > 0 && c.scale.x > 0.05) { c.scale.setScalar(this.size * (1 - n)); if (R() < dt * 30) puff(train.x + c.position.x, c.position.y, c.position.z, { a: 0.9, b: 2.6, color: '#4a4048', vx: train.v * 0.4, vy: 2 }); } }); if (k > 0.85) rig.head.scale.setScalar(this.size * (1 - k) * 6); }
return true;
},
last: (b, t) => (t ? [b.x + 13, 11, 14, b.x - 2, 2.6, 0, 3.2] : [b.x + 11, 6.5, 15, b.x - 1, 3, 0, 3.2]),
};
const COILS = () => window.Lords.COILS;
 
const mire = {
cy: 3.6, size: 1.12, moves: f => (f.torn ? ['dive', 'grip', 'goo', 'grip'] : ['goo', 'grip', 'dive', 'grip']), arms: [],
enter() { Object.assign(f, { rx: -g.tail() - 26, y: -7, z: 0, open: 0 }); this.arms = [0, 1, 2].map(i => ({ i, k: 0, cut: 0 })); next('enter'); },
home: () => -g.tail() - 8.4,
step(dt) {
const tail = g.tail(), far = near(), spot = this.home();
if (f.act === 'enter') { glide('rx', spot, 1.7, dt); f.y = -7 * (1 - smooth((f.st - 0.5) / 0.7)); if (f.st > 0.5 && !f.down) { f.down = true; g.shake(1.2); play('ram'); voice('mireRoar', 'boss'); this.splash(26, 10); } f.open = f.st > 0.9 ? 1 : 0; if (f.st > 2.2) next('run'); }
if (f.act === 'run') { glide('rx', spot, 2.2, dt); glide('y', 0, 4, dt); glide('z', sin(clock() * 0.7) * 1.3, 2, dt); f.open = 0.12 + max(0, sin(clock() * 2.2)) * 0.16; f.rot = turn(f.rot, 0, ease(5, dt)); if (f.st > rest(f)) { kick(); if (f.move === 'grip' && last() < 0) f.move = 'dive'; play('boss'); if (f.move === 'grip') { next('reach'); for (const a of this.arms) a.k = a.cut = 0; } else if (f.move === 'dive') next('sink'); else { f.wind = wind(1.7); next('aim'); guard(4, 5.4, () => [f.rx + 2.6, f.y + 3, f.z], () => { broke(); next('stun', 1.4); }); } } }
 
if (f.act === 'aim' && f.move === 'goo') { const k = f.st / f.wind; f.open = 0.35 + k * 0.6; mark.body && (mark.body.left = 1 - k); if (R() < dt * 40) puff(f.x + 3, f.y + 3 + R(-1, 1), f.z + R(-1, 1), { spark: true, color: '#c8ff5a', a: 0.4, b: 0.06, vx: train.v, vy: R(1, 3) }); if (k >= 1) { next('run'); play('boss'); g.shake(0.5); guns().sort(() => R() - 0.5).slice(0, 3 + hard() + (f.torn ? 1 : 0)).forEach(i => g.spit(f, i, 'goo')); } }
 
if (f.act === 'reach') { f.open = 0.5; glide('rx', spot + 0.6, 2, dt); for (const a of this.arms) a.k = smooth((f.st - a.i * 0.12) / 0.55); warn(last(), 0.05); if (f.st > 0.95) { next('grip'); f.strain = 0; g.shake(0.8); voice('grip', 'snap'); play('crash'); train.shake = 1.4; for (const a of this.arms) { a.mark = mark({ n: 4 + hard(), size: 3.3, color: '#d8ff6a', spark: '#c8ff5a', done: () => { a.cut = 0.01; play('snap'); g.shake(0.4); const [x, y, z] = a.at || [mid(last()), 2, 0]; boom(train.x + x, y, z, 260, '#c8ff5a'); burst(train.x + x, y, z, 24, { color: '#5f8a3a', a: 0.6, b: 0.08, g: 11, vx: train.v }, 7); } }); a.mark.rx = mid(last()); } } }
if (f.act === 'grip') {
const left = this.arms.filter(a => !a.cut).length, i = last(), car = S().cars[i]; if (i < 0 || (car && car.loose)) { this.letGo(); return next('run'); }
f.strain += dt / wind(6.4) * (0.5 + left / 3 * 0.5); f.open = 0.35 + f.strain * 0.6 + sin(clock() * 14) * 0.06; glide('rx', spot + 0.6 - f.strain * 1.2 + sin(clock() * 11) * 0.25, 5, dt); warn(i, f.strain); cars.tug(i, 0.25 + f.strain * 0.75); train.shake = max(train.shake, 0.35 + f.strain * 0.7); g.shake(0.12 + f.strain * 0.16); hurt(2.2 * dt, i); for (const a of this.arms) if (a.mark) a.mark.left = 1 - f.strain;
if (R() < dt * (10 + f.strain * 50)) puff(train.x + mid(i) + 3.8, R(0.7, 1.4), R(-0.4, 0.4), { spark: true, color: '#ffb35c', a: 0.3, b: 0.04, vx: train.v * 0.6, vy: R(1, 5), g: 9, life: 0.6 });
if (!left) { broke(L('Все щупальца отбиты!', 'All tentacles cut!')); next('stun', 1.6); }
else if (f.strain >= 1) { this.letGo(); const w = cars.drop(i, 'prey'); if (!w) return next('run'); w.to = () => [f.x + 3.4, f.y + 2.6, f.z]; f.prey = w; next('eat'); g.shake(1.3); g.red(1); g.slow(0.4); play('hurt'); big(L('Болотник оторвал вагон!', 'The Mire Lord tore off a wagon!'), '#ff6a5c'); }
}
if (f.act === 'eat') { glide('rx', spot - 1, 2, dt); f.open = f.st < 1.15 ? 1.15 : 0.25 + abs(sin(f.st * 11)) * 0.5; if (f.prey && f.st > 1.2) { f.prey.eaten = true; f.prey = null; play('crash'); g.shake(0.9); f.hp = min(f.full, f.hp + f.full * 0.06); pop('+6%', f.x, 8, f.z, '#c8ff5a'); burst(f.x + 3, 3, f.z, 30, { color: '#6f4a3b', a: 0.6, b: 0.08, g: 11, vx: train.v }, 9); } if (R() < dt * 20 && f.st > 1.2) burst(f.x + 3, 3, f.z, 2, { color: '#6f4a3b', a: 0.4, b: 0.08, g: 11, vx: train.v }, 6); if (f.st > 2.3) next('run'); }
 
if (f.act === 'sink') { f.y = -8 * smooth(f.st / 0.6); f.open = 0.1; if (f.st > 0.6) { next('under'); f.goal = goal(); f.side = tall() || S().cars.length < 2 || R() < 0.5 ? -1 : 1; this.splash(18, 8); } }
if (f.act === 'under') { f.y = -8; glide('rx', mid(f.goal), 3.4, dt); glide('z', f.side * 7 * far, 4, dt); warn(f.goal, 0.05); if (R() < dt * 60) puff(f.x + R(-2, 2), 0.3, f.z + R(-1.4, 1.4), { a: 0.9, b: 2.2, color: R() < 0.5 ? '#3f5a34' : '#5a4a38', vx: train.v * 0.7, vy: R(1, 4), g: 6 }); if (f.st > 1) { next('aim'); f.wind = wind(1.9); f.rot = f.side * PI / 2; this.splash(24, 9); g.shake(0.8); play('ram'); guard(5, 5.6, () => [f.rx, f.y + 3.4, f.z - f.side * 1.6], () => { broke(); next('back', 1.5); }); } }
if (f.act === 'aim' && f.move === 'dive') { const k = f.st / f.wind; f.y = -7 * (1 - smooth(f.st / 0.35)); f.open = 0.25 + k * 0.85; glide('rx', mid(f.goal), 4, dt); f.z = f.side * (7 - k * 0.6) * far; mark.body && (mark.body.left = 1 - k); warn(f.goal, k); if (k >= 1) next('bite'); }
if (f.act === 'bite') { const k = f.st / 0.22; f.z = f.side * lerp(6.4 * far, 3.4, min(1, k)); f.open = k < 1 ? 1.2 : 0; if (k >= 1) { hurt(25, f.goal); g.shake(1.2); g.red(1); train.shake = 1.8; play('ram'); play('hurt'); burst(train.x + mid(f.goal), 2.4, f.side * 1.5, 30, { color: '#6f4a3b', a: 0.5, b: 0.08, g: 11, vx: train.v }, 9); for (const s of [2 * f.goal, 2 * f.goal + 1]) if (f.goal >= 0 && g.slots()[s]) g.freeze(s, 4, 'goo'); next('back'); } }
if (f.act === 'back') { f.open = 0.3; if (f.soft > 1 ? f.st > 1.5 : f.st > 0.35) { f.y -= dt * 14; if (f.y < -8) { this.splash(16, 7); next('rise'); f.rx = spot; f.z = 0; f.rot = 0; } } }
if (f.act === 'rise') { f.rx = spot; f.y = -8 * (1 - smooth(f.st / 0.6)); if (f.st > 0.6) next('run'); }
if (f.act === 'stun') { f.open = 1 + sin(clock() * 9) * 0.1; glide('rx', spot - 3.5, 2, dt); if (f.st > 2.6) next('run'); }
for (const a of this.arms) { if (a.cut) a.cut = min(1, a.cut + dt * 2.2); if (!['reach', 'grip'].includes(f.act)) a.k = max(0, a.k - dt * 2.4); }
f.x = train.x + train.v * dt + f.rx; f.ph += dt * 6; if (f.y > -5) for (const s of [-1, 1]) if (R() < dt * 34) puff(f.x + R(-3, 3.4), 0.4, f.z + s * R(2.6, 4.2), { a: 0.7, b: 2, color: R() < 0.6 ? '#3f5a34' : '#6a5a42', vx: train.v * 0.5, vy: R(1.5, 4), vz: s * R(1, 4), g: 7, life: 0.8 });
},
letGo() { for (const a of this.arms) if (a.mark) { a.mark.gone = true; a.mark = null; } },
splash(n, p) { burst(train.x + f.rx, 0.6, f.z, n, { a: 0.8, b: 2.4, color: '#4a6a3a', g: 8, vx: train.v * 0.8, life: 1 }, p); burst(train.x + f.rx, 0.8, f.z, n, { spark: true, a: 0.45, b: 0.05, color: '#c8ff5a', g: 9, vx: train.v * 0.8 }, p + 3); },
pose(dt) {
const r = rig, t = clock(), o = f.open || 0; r.o.position.set(train.x + f.rx, f.y + sin(t * 5) * 0.14, f.z); r.o.rotation.set(sin(t * 3.1) * 0.04, f.rot, sin(t * 5.6) * 0.035); r.o.scale.setScalar(this.size); q(r.upper, 'z', o * 0.72, 16, dt); q(r.lower, 'z', -o * 0.4, 16, dt); this.tentacles();
},
 
tentacles() {
const r = rig, t = clock(), i = max(0, last()), end = mid(i), bx = f.rx + 0.5, n = r.links; let c = 0;
for (const a of this.arms) {
const s = a.i === 0 ? 1 : a.i === 1 ? -1 : 0, k = a.k * (a.cut ? 1 - a.cut : 1); if (k < 0.02) continue;
const A = [bx - (s ? 0 : 1.6), 0.3 + f.y * 0.4, f.z + s * 3.1], C = [lerp(A[0] + 2, end + (s ? -1.4 : -3.2), k), lerp(5 + 3 * k, s ? 2.5 : ROOF + 0.3, k), lerp(s * 5, s * 1.55, k)], B = [lerp(A[0], C[0], 0.45), (s ? 5.6 : 8.6) * k, s * (4.4 - k)], P = u => { const v = 1 - u, w = sin(t * 7 + u * 6 + a.i * 2) * 0.32 * sin(u * PI); return [v * v * A[0] + 2 * v * u * B[0] + u * u * C[0], v * v * A[1] + 2 * v * u * B[1] + u * u * C[1] + w, v * v * A[2] + 2 * v * u * B[2] + u * u * C[2] + w * (s || 1)]; };
a.at = P(0.52); if (a.mark) Object.assign(a.mark, { rx: a.at[0], y: a.at[1], z: a.at[2] });
for (let j = 0; j < n; j++, c++) { const p = P((j + 0.5) / n), e = P((j + 1) / n), b = P(j / n); v4.set(e[0] - b[0], e[1] - b[1], e[2] - b[2]); const len = v4.length(); q4.setFromUnitVectors(UP, v4.normalize()); const w = lerp(1.7, 0.72, j / n) * (a.mark && a.mark.pop > 0.5 ? 1.25 : 1) * (1 + sin(t * 9 - j) * 0.05); m4.compose(v4.set(train.x + p[0], p[1], p[2]), q4, s4.set(w, len * 1.12, w)); for (const m of r.chain) m.setMatrixAt(c, m4); }
}
for (const m of r.chain) { m.count = c; m.instanceMatrix.needsUpdate = true; }
},
hint: () => ({ aim: f.move === 'goo' ? L('Он плюнет тиной в пушки! Стреляй в пасть', 'It will spit slime on the guns! Shoot the maw') : L('Вынырнул сбоку! Бей в кольцо, пока не укусил', 'It surfaced! Hit the ring before it bites'), reach: L('Щупальца тянутся к вагону!', 'Tentacles reach for a wagon!'), grip: L('Отстрели все щупальца, иначе вагон оторвёт!', 'Shoot off every tentacle or the wagon is gone!'), under: L('Он нырнул! Смотри, какой вагон под ударом', 'It dived! Watch which wagon is in danger'), stun: L('Он оглушён! Бей, сейчас урон больше', 'It is stunned! Strike now for extra damage') })[f.act],
view(t, x, q) { return t ? [x + 9 - 2 * q, 14 + 9 * q, 8, x - 15 * q - 4, 1, -0.5, 1.7] : [x + 3 - 8 * q, 9 + 6 * q, 14 + 9 * q, x - 17 * q - 5, 1.5, -1, 1.7]; },
lost(dt) { f.open = 0.6 + sin(clock() * 3) * 0.4; glide('rx', this.home() + 2, 1, dt); glide('y', 0, 3, dt); f.x = train.x + f.rx; this.pose(dt); },
 
topple(b, dt) {
if (!b.fell) { b.fell = true; b.rel = b.x - train.x; this.letGo(); spill(); } b.rel = lerp(b.rel, -g.tail() - 9, ease(1.5, dt)); b.x = train.x + train.v * dt + b.rel; b.vx = train.v; b.z = lerp(b.z, 0, ease(2, dt)); const k = clamp((b.t - 1.5) / 1.4, 0, 1); Object.assign(f, { rx: b.rel, z: b.z, y: -9 * k * k, open: 1.25 + sin(b.t * 15) * 0.15 });
for (const a of this.arms) { a.k = max(a.k, min(0.62, b.t)) * (1 - k); a.cut = 0; } this.pose(dt); rig.o.scale.setScalar(this.size * (1 + min(b.t, 1.4) * 0.09 + sin(b.t * 30) * 0.02)); rig.o.rotation.z = 0.22 * min(1, b.t) + k * 0.5;
if ((b.next = (b.next || 0) - dt) <= 0 && b.t < 2.7) { b.next = R(0.13, 0.24); const x = b.x + R(-3, 3), y = max(0.5, f.y + R(1, 5)), z = b.z + R(-3, 3); boom(x, y, z, 320, '#c8ff5a'); play(R() < 0.5 ? 'explode' : 'crash'); g.shake(0.45); burst(x, y, z, 12, { color: '#5f8a3a', a: 0.8, b: 0.1, g: 9, vx: train.v }, 8); burst(x, y, z, 6, { spark: true, color: '#e0ff8a', a: 0.6, b: 0.05, g: 6, vx: train.v }, 9); }
if (k > 0.55 && !b.pop) { b.pop = true; g.shake(1.4); play('ram'); play('explode'); boom(b.x, 3, b.z, 800, '#c8ff5a'); this.splash(44, 15); chunks(b.x, 2, 0, 18, train.v * 0.8, ['#5f8a3a', '#5a4a38', '#8aa850'], 10); }
return true;
},
last: (b, t) => (t ? [b.x + 15, 11, 12, b.x, 2.4, 0, 3.4] : [b.x + 13, 6.5, 15, b.x + 1, 2.8, 0, 3.4]),
};
 
 
 
const RITE = { hits: [18, 21], time: [22, 17.5], every: [2.5, 1.9], pack: [10, 14], floor: 0.6, slam: 1.7, open: 2.7 };
const veilMat = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { t: { value: 0 }, k: { value: 0 }, hit: { value: 0 } },
vertexShader: 'varying vec2 p; void main(){ p = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
fragmentShader: 'uniform float t, k, hit; varying vec2 p; void main(){ vec2 q = p * vec2(1.05, 1.); float r = length(q), a = atan(q.y, q.x), s = a * 3. + r * 9. - t * 3.4, w = sin(s) * .5 + sin(a * 5. - r * 14. - t * 5.) * .3 + sin(a * 2. + t * 1.7 + r * 4.) * .3; float edge = k * (.94 + .05 * sin(a * 7. + t * 6.)); float in1 = 1. - smoothstep(edge - .07, edge, r); if (in1 < .02) discard; float rim = smoothstep(edge - .34, edge - .04, r), core = 1. - smoothstep(0., .55, r); vec3 c = mix(vec3(.05, .01, .10), vec3(.42, .10, .66), clamp(.42 + w * .5, 0., 1.) * (1. - core * .7)); c += vec3(1., .22, .55) * rim * (.7 + .4 * w) + vec3(1., .75, .95) * hit * .5; gl_FragColor = vec4(c, in1 * .95);\n#include <colorspace_fragment>\n}' });
const gates = Array.from({ length: 3 }, (_, i) => {
const o = new T.Group(), art = n => window.Arts && window.Arts.has(n) && window.Arts.still(n), d = art('portal') || def('gate', (s, l) => {
for (const k of [-1, 1]) { s.box(0.42, 3.6, 0.5, '#3b2f3d', { y: 1.5, z: k * 2.25, rx: k * 0.1 }).box(0.3, 2.6, 0.36, '#57454a', { y: 3.9, z: k * 1.75, rx: -k * 0.42, x: 0.1 }).box(0.22, 4.4, 0.2, '#7c5a4a', { y: 1.9, z: k * 2.62, rx: k * 0.17, x: -0.16 }); for (let j = 0; j < 4; j++) s.cone(0.2, 1.1 + j % 2 * 0.5, 5, '#2a2130', { y: 0.7 + j * 1.15, z: k * (2.75 - j * 0.12), rx: k * 1.25 }); s.rock(0.9, '#2b2433', { y: -0.1, z: k * 2.2, sy: 0.7 }); }
s.box(0.4, 0.42, 3.1, '#4a3a42', { y: 5.1, rx: 0.07 }).cone(0.3, 1.3, 5, '#2a2130', { y: 5.8 }); l.rock(0.24, '#ff3a7a', { y: 5.12, x: 0.28 }).rock(0.15, '#ff3a7a', { y: 3.4, z: 1.98, x: 0.26 }).rock(0.15, '#ff3a7a', { y: 3.4, z: -1.98, x: 0.26 });
}), body = new T.Group(), veil = new T.Mesh(new T.PlaneGeometry(3.7, 4.5).rotateY(PI / 2), veilMat()), light = halo('#b04aff', 11, 0.5);
if (d.isObject3D) body.add(d); else { if (d.solid) { const m = new T.Mesh(d.solid, solidMat); m.castShadow = true; body.add(m); } if (d.glow) body.add(new T.Mesh(d.glow, glowMat)); }
veil.position.y = 2.6; light.position.y = 2.6; o.add(body, veil, light); o.visible = false; scene.add(o);
const rubble = art('portal_broken'), ruin = rubble ? new T.Group() : null; if (ruin) { for (const [geo, mat] of [[rubble.solid, solidMat], [rubble.glow, glowMat]]) if (geo) { const m = new T.Mesh(geo, rubble.mat && mat === solidMat ? rubble.mat : mat); m.castShadow = mat === solidMat; ruin.add(m); } ruin.visible = false; scene.add(ruin); }
return { i, o, body, veil, light, ruin, state: 0, t: 0, pop: 0, lean: 0 };
});
 
function moveGates(dt) {
const t = clock(); for (const p of gates) {
 
if (p.ruin && p.ruin.visible) { const q = p.ruin.position; p.left += dt; q.x += train.v * dt * max(0, 1 - p.left * 1.5); q.y = max(0, 0.5 - p.left * p.left * 3) + (p.left > 0.4 && p.left < 0.62 ? sin((p.left - 0.4) / 0.22 * PI) * 0.16 : 0); if (p.left < 0.7 && R() < dt * 40) puff(q.x + R(-1.5, 1.5), R(0.2, 1.4), q.z + R(-2, 2), { a: 0.8, b: 2.4, color: '#2a1f48', vy: R(0, 1.4), life: 0.8 }); if (q.x < train.x - 80 || q.x > train.x + 40) p.ruin.visible = false; }
p.o.visible = p.state > 0; if (!p.state) continue; p.t += dt; p.pop = max(0, p.pop - dt * 5);
const k = p.state === 3 ? 1 : smooth(p.t / 0.8), fall = p.state === 3 ? clamp(p.t / 0.9, 0, 1) : 0, z = p.z * (tall() ? 0.86 : 1);
p.o.position.set(train.x + p.rx, 0.45 + sin(t * 1.6 + p.i * 2) * 0.18 - (1 - k) * 6 - fall * fall * 5.5, z); p.o.rotation.set(sin(t * 1.1 + p.i) * 0.03 + fall * p.lean, p.yaw + sin(t * 0.7 + p.i) * 0.05, fall * 0.5); p.body.position.x = p.pop ? sin(t * 90) * 0.07 * p.pop : 0;
const open = p.state === 3 ? max(0, 1 - p.t * 3.4) : smooth((p.t - 0.45) / 0.6), u = p.veil.material.uniforms; u.t.value = t + p.i * 7; u.k.value = open; u.hit.value = p.pop; p.veil.visible = open > 0.01; p.light.material.opacity = open * (0.42 + sin(t * 7 + p.i) * 0.08 + p.pop * 0.3); if (p.ruin && p.ruin.visible) p.body.visible = false; if (fall === 1) { p.state = 0; p.o.visible = false; }
if (alive() && R() < dt * 14) puff(train.x + p.rx + R(-1, 1), R(0.1, 0.9), z + R(-2.4, 2.4), { a: 0.9, b: 2.3, color: R() < 0.3 ? '#4a1f5c' : '#2a1f48', vx: train.v * 0.72, vy: R(0, 1), life: 0.9 });
}
}
const alive = () => f && f.hp > 0;
function shutGate(p, quiet) { if (p.state !== 1 && p.state !== 2) return; p.state = 3; p.t = 0; p.lean = p.z < 0 ? -0.9 : 0.9; if (p.ruin) { p.left = 0; p.ruin.visible = p.o.visible; p.ruin.position.set(train.x + p.rx, 0.5, p.z * (tall() ? 0.86 : 1)); p.ruin.rotation.y = p.yaw; } if (p.mark) p.mark.gone = true; p.mark = null; const x = train.x + p.rx; boom(x, 3, p.z, 420, '#c86aff'); burst(x, 3, p.z, quiet ? 12 : 26, { spark: true, color: '#ff8ad8', a: 0.6, b: 0.05, g: 7, vx: train.v * 0.85 }, 10); burst(x, 2, p.z, 10, { a: 1, b: 3, color: '#2a1f48', vx: train.v * 0.8, life: 1 }, 5); if (!quiet) { voice('portalClose', 'explode'); g.shake(0.7); } }
const dark = {
cy: 5.4, size: 1.12,
moves: f => (f.risen ? ['rain', 'slam', 'dark', 'pull', 'slam', 'call'] : f.torn ? ['dark', 'slam', 'pull', 'slam', 'call'] : ['slam', 'dark', 'slam', 'pull']), eyes: [],
enter() { Object.assign(f, { rx: this.home(), y: 1.4, z: 0, veil: true }); dimTo = 1; next('enter'); this.hands(); },
home: () => -g.tail() - 8.6,
hands() { f.h = [1, -1].map(k => ({ k, x: this.home() + 5, y: 3, z: k * 5, curl: 0.4, yaw: 0, tilt: 0 })); },
 
seen: Array.from({ length: 4 }, () => { const o = new T.Group(), mats = []; for (const k of [-1, 1]) { const h = halo('#ff3a6a', 2.6, 1), e = new T.Mesh(new T.OctahedronGeometry(0.34), glowMat.clone()); e.material.vertexColors = false; h.position.z = e.position.z = k * 0.62; e.scale.set(0.6, 0.55, 1.35); e.rotation.x = k * 0.35; o.add(h, e); mats.push(h.material, e.material); } const c = def('crown', (s, l) => { for (let i = -3; i <= 3; i++) l.cone(0.13, 1.2 - abs(i) * 0.1 + (i % 2 ? 0 : 0.5), 4, '#ffc45a', { y: 1.5 + (i % 2 ? 0 : 0.2), z: i * 0.27 }); l.box(0.12, 0.16, 1.9, '#ffc45a', { y: 0.92 }); }); const crown = new T.Mesh(c.glow, glowMat); o.add(crown); o.visible = false; scene.add(o); return Object.assign(o, { mats, crown }); }),
step(dt) {
const spot = this.home(), far = near(), t = clock();
if (!['slam'].includes(f.act)) for (const h of f.h) if (!h.busy) { h.x = lerp(h.x, f.rx + 5.5 + sin(t * 1.3 + h.k) * 0.7, ease(3, dt)); h.y = lerp(h.y, 3.4 + sin(t * 1.7 + h.k * 2) * 0.8, ease(3, dt)); h.z = lerp(h.z, h.k * 5.6 * (0.6 + 0.4 * far), ease(3, dt)); h.curl = lerp(h.curl, 0.35, ease(4, dt)); }
if (f.act === 'enter') { if (f.st > 1.5 && f.veil) { f.veil = false; dimTo = 0; g.shake(1.2); voice('lordRise', 'boss'); boom(f.x + 3, 7, 0, 800, '#c86aff'); this.smoke(40, 11); } if (f.st > 2.7) next('run'); }
if (f.act === 'run') { glide('rx', spot, 2, dt); glide('z', sin(t * 0.8) * 1.6, 2, dt); glide('y', 1.4, 2, dt); if (f.st > rest(f)) { kick(); if (f.move === 'pull' && last() < 0) f.move = 'slam'; this.start(); } }
 
if (f.act === 'slam') {
const n = f.torn ? 2 : 1; f.h.forEach((h, j) => {
const go = n > 1 || j === f.first, late = n > 1 ? j * 0.5 : 0, s = f.st - late; if (!go || s < 0) return; h.busy = true; if (h.i === undefined) { h.i = goal(f.h.map(o => o.i).filter(i => i !== undefined)); h.wind = wind(f.risen ? 1.75 : 2); h.mark = mark({ n: 4 + hard(), size: 4.6, color: '#ff7ac8', spark: '#ffb0f0', done: () => { h.off = 0.01; big(L('Рука отбита!', 'Hand beaten back!'), '#7fe0c0'); play('merge'); g.shake(0.5); g.hurtFoe(f, f.full * 0.012); f.beaten = (f.beaten || 0) + 1; } }); }
if (h.off) { h.off += dt; h.x = lerp(h.x, f.rx - 3, ease(5, dt)); h.y = lerp(h.y, 11, ease(5, dt)); h.z = lerp(h.z, h.k * 8, ease(4, dt)); h.curl = 1; if (h.off > 0.7) h.end = true; return; }
const k = s / h.wind, x = mid(h.i) - 1.2; if (h.mark) Object.assign(h.mark, { rx: h.x + 0.6, y: h.y, z: h.z, left: 1 - k });
if (k < 1) { h.x = lerp(h.x, x, ease(5, dt)); h.y = lerp(h.y, 9.6 + sin(t * 24) * 0.12 * k, ease(4, dt)); h.z = lerp(h.z, 0, ease(5, dt)); h.curl = lerp(h.curl, -0.25, ease(6, dt)); warn(h.i, k, '#ff3a8a'); return; }
if (!h.hit) { h.y -= dt * 46; if (h.y < ROOF + 0.9) { h.y = ROOF + 0.9; h.hit = 0.01; h.mark.gone = true; hurt(26, h.i); for (const s of [2 * h.i, 2 * h.i + 1]) if (h.i >= 0 && g.slots()[s]) g.slots()[s].jam = max(g.slots()[s].jam || 0, 2.5); g.shake(1.3); g.red(1); train.shake = 2; play('ram'); play('hurt'); boom(train.x + h.x, ROOF + 1, 0, 460, '#ff5aa8'); burst(train.x + h.x, ROOF + 0.4, 0, 30, { spark: true, color: '#ff8ac8', a: 0.5, b: 0.05, g: 8, vx: train.v }, 10); burst(train.x + h.x, ROOF, 0, 10, { a: 0.8, b: 2.4, color: '#3a2a5a', vx: train.v }, 6); } }
else { h.hit += dt; h.curl = lerp(h.curl, 0.8, ease(8, dt)); if (h.hit > 0.45) h.end = true; }
});
const used = f.h.filter((h, j) => n > 1 || j === f.first); if (used.every(h => h.end)) { const both = used.every(h => h.off); this.free(); if (both && n > 1) { broke(L('Обе руки отбиты!', 'Both hands beaten!')); next('stun', 1.6); } else next('run'); }
}
 
if (f.act === 'dark') {
dimTo = 1; f.veil = f.st > 0.35; const total = wind(7), k = f.st / total; if (f.st > 0.8 && !this.eyes.length) this.scatter();
for (const e of this.eyes) { e.t += dt; e.y = e.y0 + sin(e.t * 1.6 + e.x0) * 0.6; e.x = e.x0 + sin(e.t * 0.9 + e.y0) * 1.2; if (e.mark) Object.assign(e.mark, { rx: e.x, y: e.y, z: e.z, left: 1 - k }); }
if (k >= 1) { this.close(); g.shake(1.2); g.red(1); play('hurt'); play('ram'); big(L('Когти из темноты!', 'Claws from the dark!'), '#ff6a9a'); live().forEach(i => { hurt(9, i); burst(train.x + mid(i), 2.6, 1.5, 12, { spark: true, color: '#ff5aa8', a: 0.5, b: 0.04, g: 8, vx: train.v }, 7); }); if (last() < 1) hurt(9, -1); next('run'); }
}
 
if (f.act === 'pull') {
const i = last(), left = f.h.filter(h => !h.off).length, back = mid(i) - 3.4; if (i < 0 || (S().cars[i].loose && !f.prey)) { this.free(); return next('run'); }
for (const h of f.h) { h.busy = true; if (h.off) { h.off += dt; h.x = lerp(h.x, f.rx - 2, ease(5, dt)); h.y = lerp(h.y, 9, ease(5, dt)); h.z = lerp(h.z, h.k * 8, ease(4, dt)); h.curl = 1; continue; } h.x = lerp(h.x, back - f.strain * 0.8 + sin(t * 17 + h.k) * 0.12, ease(6, dt)); h.y = lerp(h.y, 2.7, ease(6, dt)); h.z = lerp(h.z, h.k * 1.95, ease(6, dt)); h.curl = lerp(h.curl, 0.95, ease(4, dt)); if (h.mark) Object.assign(h.mark, { rx: h.x, y: h.y + 0.6, z: h.z + h.k * 0.6, left: 1 - f.strain }); }
glide('rx', spot + 1.4 - f.strain, 3, dt); if (f.st < 0.6) return void (f.x = train.x + train.v * dt + f.rx); if (!f.held) { f.held = true; voice('grip', 'snap'); play('crash'); g.shake(0.9); train.shake = 1.5; for (const h of f.h) h.mark = mark({ n: 6 + hard(), size: 3.8, color: '#ff7ac8', spark: '#ffb0f0', rx: h.x, y: h.y, z: h.z, done: () => { h.off = 0.01; play('merge'); g.shake(0.5); boom(train.x + h.x, h.y, h.z, 300, '#ff8ad8'); } }); }
f.strain += dt / wind(5.8) * (left > 1 ? 1 : 0.6); warn(i, f.strain, '#ff3a8a'); cars.tug(i, 0.25 + f.strain * 0.75); train.shake = max(train.shake, 0.35 + f.strain * 0.7); g.shake(0.12 + f.strain * 0.16); hurt(2.2 * dt, i); if (R() < dt * (10 + f.strain * 50)) puff(train.x + mid(i) + 3.8, R(0.7, 1.4), R(-0.4, 0.4), { spark: true, color: '#ffb35c', a: 0.3, b: 0.04, vx: train.v * 0.6, vy: R(1, 5), g: 9, life: 0.6 });
if (!left) { this.free(); broke(L('Вагон отбит!', 'Wagon saved!')); next('stun', 1.6); }
else if (f.strain >= 1) { this.free(); const w = cars.drop(i, 'prey'); if (!w) return next('run'); w.to = () => [f.x + 1.5, f.y + 4.4, f.z]; f.prey = w; next('crush'); g.shake(1.3); g.red(1); g.slow(0.4); play('hurt'); big(L('Хозяин Мглы забрал вагон!', 'The Lord took a wagon!'), '#ff6a5c'); }
}
if (f.act === 'crush') { glide('rx', spot - 1, 2, dt); for (const h of f.h) { h.busy = true; h.x = lerp(h.x, f.rx + 2.4, ease(6, dt)); h.y = lerp(h.y, 6, ease(6, dt)); h.z = lerp(h.z, h.k * (f.st < 1 ? 2.6 : 0.9), ease(7, dt)); h.curl = 0.9; } if (f.prey && f.st > 1.15) { f.prey.eaten = true; f.prey = null; play('explode'); g.shake(1); boom(f.x + 2, 6, 0, 500, '#c86aff'); burst(f.x + 2, 6, 0, 34, { color: '#6f4a3b', a: 0.6, b: 0.08, g: 11, vx: train.v }, 10); f.hp = min(f.full, f.hp + f.full * 0.05); pop('+5%', f.x, 11, f.z, '#e0a0ff'); } if (f.st > 2) { this.free(); next('run'); } }
 
if (f.act === 'rain') { glide('y', 3.4, 2, dt); for (const h of f.h) { h.busy = true; h.x = lerp(h.x, f.rx + 1, ease(4, dt)); h.y = lerp(h.y, 11, ease(4, dt)); h.z = lerp(h.z, h.k * 5, ease(4, dt)); h.curl = lerp(h.curl, -0.2, ease(4, dt)); } if (f.st > 0.9 + f.fell * 0.62 && f.fell < 3 + hard()) { f.fell++; const i = goal(f.aimed); f.aimed.push(i); if (f.aimed.length > 2) f.aimed.shift(); play('shot', 'tesla'); launch('dark', V(train.x + mid(i) - R(3, 9), tall() ? 15 : 13, R(-4, 4)), i, { dur: 1.9, hits: 2, arc: 0, size: 1.15, land: i => { hurt(12, i); if (i >= 0) cars.ignite(i, 0.8); } }); } if (f.fell >= 3 + hard() && f.st > 3.2) { this.free(); next('run'); } }
if (f.act === 'roar') { if (f.st > 0.9 && !f.called) { f.called = true; play('boss'); g.shake(0.7); g.spawn('shaman', train.x - g.tail() - 12, 9); for (let i = 0; i < 4 + hard(); i++) g.spawn(i % 2 ? 'runner' : 'flyer', train.x - g.tail() - R(6, 14), (i % 2 ? 1 : -1) * R(3, 9)); } if (f.st > 1.5) next('run'); }
if (f.act === 'rite') this.rite(dt);
if (f.act === 'stun') { glide('rx', spot - 2.5, 2, dt); glide('y', -0.4, 3, dt); if (f.st > 2.8) next('run'); }
f.x = train.x + train.v * dt + f.rx; f.ph += dt * 4; if (!f.veil && R() < dt * (f.risen ? 46 : 26)) puff(f.x + R(-2, 1), f.y + R(-1, 2), f.z + R(-2, 2), { a: 1, b: 2.8, color: f.risen && R() < 0.4 ? '#5a1838' : '#2a1f48', vx: train.v * 0.5, vy: R(-1, 1), life: 1 });
},
 
rite(dt) {
const r = f.r, h = hard(), far = this.home() - (tall() ? 13 : 19), T0 = RITE.open, live = gates.filter(p => p.state === 1 || p.state === 2); r.t += dt; f.y = lerp(f.y, r.back ? 1.4 : 2.6, ease(2, dt)); glide('z', 0, 2, dt);
glide('rx', r.back ? this.home() : far, r.back ? 2.6 : 1.9, dt);
const up = clamp(r.t / 1.3, 0, 1), down = r.t > RITE.slam; for (const o of f.h) { o.busy = true; const heal = r.t > T0 && !r.back; o.x = lerp(o.x, f.rx + (down ? heal ? 6 : 5 : 2), ease(down ? 16 : 5, dt)); o.y = lerp(o.y, down ? heal ? 5 + sin(clock() * 2 + o.k) * 0.6 : 0.8 : 5 + 9 * up, ease(down && !heal ? 22 : 5, dt)); o.z = lerp(o.z, o.k * (heal ? 6.5 : 3.6), ease(5, dt)); o.curl = lerp(o.curl, heal ? -0.15 : down ? 0.1 : 0.5, ease(6, dt)); }
if (down && !r.hit) { r.hit = true; voice('lordSlam', 'ram'); play('explode'); g.shake(1.4); g.slow(0.35); const x = train.x + f.rx + 5; boom(x, 1, 0, 1000, '#c86aff'); for (let i = 0; i < 44; i++) { const a = i / 44 * 2 * PI; puff(x, 0.5, 0, { vx: train.v * 0.85 + cos(a) * 19, vz: sin(a) * 19, vy: R(0.4, 2), a: 0.8, b: 2.8, life: 0.9, color: i % 3 ? '#2a1f48' : '#5a1f6c' }); } chunks(x, 0.8, 0, 14, train.v * 0.8, ['#3a3040', '#57454a', '#2a2130'], 11); g.riteTune(); }
 
for (const p of gates) if (!r.made[p.i] && r.t > RITE.slam + 0.25 + p.i * 0.4) { r.made[p.i] = true; p.body.visible = true; const L0 = g.tail(), at = [[-L0 * 0.42 - 1, 8.6, -0.5], [-L0 * 0.62 - 3, -9.4, -0.75], [-L0 - 9, 1.2, -0.35]][p.i]; Object.assign(p, { rx: at[0], z: at[1], yaw: at[2], state: 1, t: 0, pop: 0, lean: 0, next: 1.1 + p.i * 0.5 }); voice('portalOpen', 'rockfall'); g.shake(0.6); burst(train.x + p.rx, 0.5, p.z, 20, { a: 1, b: 2.6, color: '#2a1f48', vx: train.v * 0.8 }, 7);
p.mark = mark({ n: RITE.hits[h], size: 3.4, color: '#ff7ac8', spark: '#ffb0f0', where: () => [p.rx, 3.1, p.z * (tall() ? 0.86 : 1)], hit: m => { p.pop = 1; if (m.n % 3 === 0) voice('portalHit', 'step'); }, done: () => { r.shut++; shutGate(p); S().scrap += 2; big(r.shut === 3 ? L('Все врата закрыты!', 'All gates closed!') : L('Врата закрыты! Он теряет силу', 'Gate closed! He is losing strength'), '#7fe0c0'); } }); }
if (r.t > T0 && !r.back) {
 
r.cap = lerp(r.cap, 1 - (1 - RITE.floor) * r.shut / 3, ease(2, dt)); r.k = min(1, r.k + dt / (r.shut === 3 ? 1.6 : RITE.time[h])); f.hp = f.full * max(0.01, r.cap * r.k); f.glow = r.k;
for (const p of live) { if (p.mark) p.mark.left = 1 - r.k; if (p.state === 1 && p.t > 1) p.state = 2; if (R() < dt * 22) { const x = train.x + p.rx, life = R(0.5, 0.8), tx = train.x + f.rx, ty = f.y + 6; puff(x, 3, p.z, { spark: true, color: R() < 0.5 ? '#ff5aa0' : '#c86aff', a: 0.36, b: 0.08, vx: train.v + (tx - x) / life, vy: (ty - 3) / life, vz: (f.z - p.z) / life, life }); }
if ((p.next -= dt) <= 0 && r.k < 0.9) { p.next = RITE.every[h] * R(0.75, 1.25); if (g.rifts() < RITE.pack[h]) { const k = R(), o = g.spawn(k < 0.45 ? 'runner' : k < 0.75 ? 'walker' : k < 0.93 ? 'flyer' : 'brute', train.x + p.rx + 1, p.z + R(-0.8, 0.8)); if (o) { o.rift = true; burst(o.x, 1.6, o.z, 7, { a: 0.6, b: 1.8, color: '#5a1f6c', vx: train.v }, 4); } } } }
if ((r.hum -= dt) <= 0) { r.hum = 2.9; voice('lordHeal', 'ghost'); }
if (r.k >= 1) { r.back = true; r.t = 0; for (const p of live) shutGate(p, true); voice('portalClose', 'explode'); g.shake(1); g.recall(gates.map(p => p.rx !== undefined ? [p.rx, p.z] : null).filter(Boolean)); }
}
if (r.back && r.t > 1.7) { f.hp = f.full * r.cap; f.torn = f.risen = true; f.r = null; f.away = false; this.free(); f.turn = 1; f.born = 1; next('run'); g.returned(f); }
},
start() { play('boss'); f.first = f.turn % 2; f.held = false; f.strain = 0; f.called = false; f.fell = 0; f.aimed = []; next({ slam: 'slam', dark: 'dark', pull: 'pull', rain: 'rain', call: 'roar' }[f.move]); if (f.move === 'dark') { voice('blackout', 'boss'); g.shake(0.6); } },
free() { for (const h of f.h) { if (h.mark) h.mark.gone = true; Object.assign(h, { busy: false, mark: null, i: undefined, off: 0, hit: 0, end: false }); } },
smoke(n, p) { burst(train.x + f.rx, 4, f.z, n, { a: 1.2, b: 3.4, color: '#2a1f48', vx: train.v * 0.8, life: 1.1 }, p); burst(train.x + f.rx, 5, f.z, n, { spark: true, a: 0.6, b: 0.05, color: '#c86aff', vx: train.v * 0.8 }, p + 3); },
scatter() {
voice('eyes', 'ghost');
const tail = g.tail(), far = tall() ? 0.64 : 1, n = f.torn ? 4 : 3, at = (tall() ? [[-4.5, 5.6, 7.4], [-13.5, 5.4, -8.4], [-tail * 0.62, 5.6, 7.6], [-tail - 6, 6.4, 0.5], [-tail - 1, 5.8, -8.4]] : [[-6, 5.6, 7.4], [-tail * 0.45, 5.4, -8.6], [-tail * 0.62, 5.6, 8], [-tail - 6, 6.4, 0.5], [-5, 6, -8]]).sort(() => R() - 0.5).slice(0, n), real = Math.floor(R(n));
this.eyes = at.map(([x, y, z], i) => { const e = { x, y, z: z * far, x0: x, y0: y, t: R(6), real: i === real }; e.mark = mark({ rx: x, y, z: e.z, n: e.real ? 5 + hard() : 3, size: 4.2, color: '#ff6a9a', spark: '#ffb0f0', done: () => { if (e.real) { this.close(); f.veil = false; boom(train.x + e.x, e.y, e.z, 900, '#ffe0a0'); broke(L('Нашёл его!', 'Found him!')); next('stun', 1.6); this.smoke(30, 9); } else { e.gone = true; play('ghost'); pop(L('Обман!', 'A trick!'), train.x + e.x, e.y + 1.4, e.z, '#c8a0ff'); burst(train.x + e.x, e.y, e.z, 14, { a: 0.9, b: 2.4, color: '#2a1f48', vx: train.v }, 5); f.st += 0.7; } this.eyes = this.eyes.filter(o => !o.gone); } }); return e; });
},
close() { for (const e of this.eyes) e.mark.gone = true; this.eyes = []; dimTo = 0; f.veil = false; },
pose(dt, act = f.act) {
const r = rig, t = clock(), z = this.size * (f.risen ? 1.1 : 1), stun = act === 'stun'; r.o.visible = !f.veil; r.o.position.set(train.x + f.rx, f.y + sin(t * 1.9) * 0.3, f.z); r.o.scale.setScalar(z); r.o.rotation.set(sin(t * 1.3) * 0.05, 0, stun ? 0.2 + sin(t * 8) * 0.08 : act === 'pull' ? 0.16 : -0.05 + sin(t * 1.6) * 0.03); q(r.head, 'z', stun ? -0.6 : act === 'roar' || act === 'enter' ? 0.4 : -0.08, 7, dt); q(r.head, 'y', sin(t * 0.9) * 0.25, 4, dt); q(r.head, 'x', stun ? sin(t * 6) * 0.25 : 0, 6, dt);
r.far.position.set(train.x, 0, 0); r.far.visible = !f.veil; r.hands.forEach((o, i) => { const h = f.h[i], c = h.curl; o.position.set(h.x, h.y, h.z); o.scale.setScalar(z * 1.12); o.rotation.set(0, lerp(0, -h.k * 0.25, clamp(c, 0, 1)), act === 'slam' && h.busy ? -0.06 : -0.25 - c * 0.3); for (const n of [...o.fingers, o.thumb]) { n.rotation.z = -0.18 - c * 0.75; n.end.rotation.z = -0.3 - c * 0.9; } });
this.seen.forEach((o, i) => { const e = this.eyes[i]; o.visible = !!e; if (!e) return; const blink = sin(e.t * (e.real ? 2.1 : 5.3)) > (e.real ? -0.96 : -0.72) ? 1 : 0.08, c = e.real ? '#ff2f62' : '#a45aff'; o.position.set(train.x + e.x, e.y, e.z); o.rotation.y = atan2(-(e.z > 3 ? 12 : 16), 9) * -0.55; o.scale.set(1, blink, 1).multiplyScalar(e.real ? 1.7 : 1.5); o.crown.visible = e.real; for (const m of o.mats) m.color.set(c); });
},
hint: () => ({ slam: f.torn ? L('Две руки над поездом! Отбей обе', 'Two hands above the train! Beat both back') : L('Рука над вагоном! Стреляй по ней, пока не упала', 'A hand above the wagon! Shoot it before it falls'), dark: L('Он погасил свет. Стреляй в глаза под короной!', 'He put out the lights. Shoot the eyes under the crown!'), pull: L('Он отрывает вагон! Бей по обеим рукам', 'He is tearing off a wagon! Shoot both hands'), rain: L('Чёрный дождь! Сбивай, пока не упал на вагоны', 'Dark rain! Shoot it before it lands'), rite: f.r && f.r.back ? L('Он возвращается!', 'He is coming back!') : f.r && f.r.shut === 3 ? L('Врата закрыты, он сейчас вернётся', 'The gates are shut, he is coming back') : f.r && f.r.t > RITE.open - 0.6 ? L('Он лечится от врат! Стреляй в кольца, закрывай их', 'The gates are healing him! Shoot the rings to close them') : L('Он отступает…', 'He is falling back…'), stun: L('Он открыт! Бей, сейчас урон больше', 'He is exposed! Strike now for extra damage') })[f.act],
view(t, x, q) { if (f.act === 'rite') return t ? [x + 10 - 2 * q, 19 + 8 * q, 10, x - 16 * q - 6, 2.4, -0.4, 1.5] : [x + 6 - 7 * q, 11 + 7 * q, 17 + 11 * q, x - 19 * q - 6, 3.2, -1, 1.5]; return f.act === 'dark' ? (t ? [x + 9, 18 + 7 * q, 8.4, x - 15 * q, 2.5, 1, 1.6] : [x + 2 - 4 * q, 10 + 5 * q, 17 + 9 * q, x - 15 * q, 3, -1, 1.6]) : t ? [x + 9 - 2 * q, 15 + 7.5 * q, 8.5, x - 15 * q - 5, 2.4, -0.5, 1.7] : [x + 3 - 8 * q, 8.5 + 6 * q, 15 + 9 * q, x - 17 * q - 5, 3.4, -1, 1.7]; },
lost(dt) { f.veil = false; dimTo = 0; this.close(); for (const h of f.h) { h.x = lerp(h.x, -9 - h.k * 4, ease(1.6, dt)); h.y = lerp(h.y, 5, ease(1.6, dt)); h.z = lerp(h.z, h.k * 3, ease(1.6, dt)); h.curl = 0.8; } glide('rx', this.home() + 5, 1, dt); f.x = train.x + f.rx; this.pose(dt); },
 
topple(b, dt) {
const rel = b.rel = lerp(b.rel === undefined ? b.x - train.x : b.rel, -g.tail() - 7.5, ease(1.2, dt)); b.x = train.x + train.v * dt + rel; b.vx = train.v; b.z = lerp(b.z, 0, ease(2, dt)); const fall = smooth((b.t - 0.9) / 0.7), down = fall, end = clamp((b.t - 1.7) / 1.1, 0, 1); f.veil = false; f.rx = rel; f.z = b.z; f.y = 1.4 - 5.2 * down;
if (!b.fell) { b.fell = true; this.close(); this.free(); spill(); } for (const h of f.h) { h.busy = true; h.x = lerp(h.x, rel + (down ? 4 : 1), ease(3, dt)); h.y = lerp(h.y, down ? 0.7 : 9, ease(3, dt)); h.z = lerp(h.z, h.k * (down ? 3.4 : 4), ease(3, dt)); h.curl = down ? 0.9 : 0.2; }
this.pose(dt, 'stun'); rig.o.rotation.z = -0.55 * down; rig.head.rotation.z = -0.7 * down;
if ((b.next = (b.next || 0) - dt) <= 0 && b.t < 2.6) { b.next = R(0.15, 0.28); const x = b.x + R(-2.4, 2.4), y = f.y + R(2, 8), z = b.z + R(-2, 2); boom(x, y, z, 360, '#d07aff'); play('explode'); g.shake(0.45); burst(x, y, z, 9, { spark: true, color: '#e09aff', a: 0.6, b: 0.05, g: 5, vx: train.v }, 8); burst(x, y, z, 4, { a: 0.9, b: 2.2, color: '#2a1f48', vx: train.v * 0.8 }, 4); }
if (fall === 1 && !b.landed) { b.landed = true; g.shake(1.2); play('ram'); burst(b.x, 0.4, b.z, 24, { a: 1, b: 3, color: '#2a1f48', vx: train.v * 0.7 }, 10); }
if (end) { rig.body.children.forEach(c => { if (c !== rig.head) c.scale.setScalar(max(0.01, 1 - end)); }); for (const h of rig.hands) h.scale.setScalar(max(0.01, 1 - end)); if (R() < dt * 60) puff(b.x + R(-2.5, 2.5), R(0, 5), b.z + R(-2.5, 2.5), { a: 1.4, b: 0.1, color: '#2a1f48', vx: train.v * 0.6, vy: R(2, 7), life: 0.9 }); if (end === 1 && !b.gone) { b.gone = true; g.shake(1); play('explode'); boom(b.x, 4, 0, 900, '#ffd0a0'); this.smoke(40, 13); } }
return true;
},
last: (b, t) => (t ? [b.x + 15, 11, 14, b.x + 0.5, 4, 0, 3.6] : [b.x + 11, 6.5, 15, b.x + 1.5, 4.4, 0, 3.6]),
};
const KIT = [alpha, giant, wyrm, mire, dark];
 
function hide() { rigs.forEach(r => { if (!r) return; r.o.visible = false; if (r.far) r.far.visible = false; if (r.chain) for (const m of r.chain) m.count = 0; }); for (const o of dark.seen) o.visible = false; for (const p of gates) if (p.ruin && !alive()) p.ruin.visible = false; }
 
function cast(i) {
clear(); at = i; if (i && !rigs[i]) { const r = rigs[i] = window.Lords.build(i, solidMat, glowMat); scene.add(r.o); if (r.chain) scene.add(...r.chain); if (r.hands) { r.far = new T.Group(); r.far.add(...r.hands); scene.add(r.far); } hide(); } rig = rigs[i] || null;
}
const spill = () => { if (f && f.prey) cars.release(f.prey); if (f) f.prey = null; };
function clear() { spill(); wipe(); for (const s of shots) scene.remove(s.obj); for (const w of walls) scene.remove(w.o); shots = []; walls = []; bits = []; dark.eyes = []; mire.arms = []; for (const p of gates) { p.state = 0; p.mark = null; p.rx = undefined; p.o.visible = false; } if (f && f.gun && rig) rig.head.remove(f.gun.obj); for (const h of wyrm.jet) h.visible = false; f = null; dim = dimTo = 0; hide(); for (const p of plates) { p.on = 0; p.visible = false; } }
const TINT = [0, [1.2, 1.25, 1.35], [2.3, 2, 2], [1.9, 1.95, 1.8], [2.5, 2.3, 2.6]];
 
function enter(b) {
f = b; Object.assign(f, { st: 0, turn: 0, soft: 1, full: f.hp, cy: KIT[at].cy, near: KIT[at].near || 1, y: 0, side: 1, rot: 0 }); if (rig) { rig.wounds.visible = false; rig.co = null; rig.o.visible = true; if (rig.body) rig.body.children.forEach(c => c.scale.setScalar(1)); rig.o.rotation.set(0, 0, 0); }
KIT[at].enter();
}
 
function rite() { if (!f || at !== 4) return false; dark.close(); spill(); fell(); dark.free(); f.away = true; f.r = { t: 0, k: 0, cap: 1, shut: 0, made: [], hum: 0, hit: false, back: false }; next('rite'); return true; }
function step(dt) { if (!f) return; f.st += dt; f.age = (f.age || 0) + dt; KIT[at].step(dt); teach(dt); }
 
function teach(dt) {
if (!f || f.teach === 0) return; const m = marks.find(m => !m.gone && m.left > 0.2); if (!m) return;
if (f.teach === undefined) f.teach = f.age > 2.5 && Meta.first('boss' + (at + 1)) ? 0.6 : 0;
if (f.teach > 0) { f.teach = max(0, f.teach - dt); g.slow(0.3); tag('teach', L('Держи палец на кольце', 'Press and hold the ring'), m.x, m.y - m.size * 0.62, m.z, '#ffe08a'); }
}
 
const DEBUT = {
0: (t, e) => (t ? [e + 13, 6.5, 10, e - 7, 3.6, -5.5, 4] : [e + 14, 5, 12, e - 6, 3.4, -5, 4]),
3: (t, e) => (t ? [e + 13, 7.5, 9.5, e - 8, 3.6, -0.6, 4] : [e + 12, 5.5, 13, e - 6, 3, -1, 4]),
4: (t, e) => (t ? [e + 13, 5, 9, e - 8, 6.2, -0.4, 4] : [e + 13, 4, 12, e - 6, 5.6, -1, 4]),
};
 
function animate(dt) { if (shots.length) moveShots(dt); if (walls.length) moveWalls(dt); if (bits.length || bitMesh.count) moveBits(dt); moveGates(dt); dim = lerp(dim, dimTo, ease(dimTo > dim ? 5 : 3, dt)); if (dim < 0.01) dim = 0; }
 
function tear() { if (rig) { rig.wounds.visible = true; chunks(f.x, f.y + f.cy, f.z, 12, train.v * 0.8, { 1: undefined, 2: ['#54404a', '#ff6a1e', '#8a6a68'], 3: ['#6a8f4c', '#5a4a38', '#c8ff5a'], 4: ['#2c1f46', '#6d4a96', '#c87aff'] }[at]); } }
function paint(dt, camera) {
marks = marks.filter(m => !m.gone); if (f) for (const m of marks) if (m.where) { const [x, y, z] = m.where(); Object.assign(m, { rx: x, y, z }); }
rings.forEach((o, i) => { const m = marks[i]; o.visible = !!m; if (!m) return; m.pop = max(0, m.pop - dt * 6); const u = o.material.uniforms; u.of.value = m.of; u.n.value = m.n; u.left.value = m.left; u.c.value.set(m.left < 0.35 && sin(clock() * 26) > 0 ? '#ff3a2a' : m.color); o.position.set(m.x, m.y, m.z); o.quaternion.copy(camera.quaternion); o.scale.setScalar(m.size * (1 + m.pop * 0.16 + sin(clock() * 7) * 0.03)); });
plates.forEach((p, i) => { p.on = max(0, p.on - (dt || 0.016)); const u = p.material.uniforms, a = u.a.value = lerp(u.a.value, p.on > 0 ? 1 : 0, ease(14, dt || 0.016)); p.visible = a > 0.03 && i <= S().cars.length; if (!p.visible) return; u.k.value = p.k; u.t.value = clock() * 1.4; p.position.x = train.x + mid(i - 1); });
if (rig && f && !f.down2) { if (f.hp > 0 && !f.asleep) KIT[at].pose(dt); if (at === 1) { rig.o.position.set(train.x + f.rx, f.y, f.z); rig.o.rotation.y = f.rot; rig.o.scale.setScalar(giant.size * (S().hard ? 1.1 : 1)); } const [r, gg, b] = TINT[at], on = f.hp > 0; rig.skin.emissive.setScalar(on && f.flash > 0 ? 0.03 + (f.hit || 0) * 0.13 : 0); if (on) rig.skin.color.setRGB(r * (f.risen ? 1.35 : 1), gg * (f.risen ? 0.75 : 1), b); }
}
 
function topple(b, dt) { if (!rig || !f) return false; const r = KIT[at].topple(b, dt); if (at === 1 && rig.o.visible) { giant.pose(dt, 'aim', 0); rig.o.position.set(b.x, b.y, b.z); } return r; }
const over = () => { if (rig) hide(); };
 
function fell() {
wipe(); for (const p of plates) p.on = 0;
for (const s of shots) { const { x, y, z } = s.obj.position, color = LOOK[s.kind].color; scene.remove(s.obj); boom(x, y, z, 160, color); burst(x, y, z, 14, { spark: true, color, a: 0.5, b: 0.05, g: 7, vx: train.v * 0.8 }, 8); }
for (const w of walls) { scene.remove(w.o); chunks(w.x, 2.4, 0, 12, 4); play('ice'); }
shots = []; walls = []; dimTo = 0; for (const p of gates) shutGate(p, true);
}
const point = b => V(b.x + R(-0.9, 0.9), b.y + (at === 2 ? 0 : (b.cy || 3.6) * (at ? KIT[at].size : 1)) + R(-0.8, 0.8), b.z + R(-0.9, 0.9));
 
function shift(i) { const to = j => (j === undefined || j < i ? j : j === i ? min(i, last()) : j - 1); for (const s of shots) s.i = to(s.i); if (!f) return; f.goal = to(f.goal); if (f.h) for (const h of f.h) h.i = to(h.i); if (f.slot >= 2 * i + 2) f.slot -= 2; if (f.drops) f.drops = f.drops.map(to); }
return {
cast, enter, rite, RITE, gates, step, animate, paint, tear, fell, topple, over, clear, pick, strike, struck, point, shift, warn, launch, raise, mark, KIT,
get at() { return at; }, get rig() { return rig; }, get marks() { return marks.filter(m => !m.gone); }, get shots() { return shots; }, get walls() { return walls; }, get dim() { return dim; }, get foe() { return f; }, size: () => KIT[at].size,
lost(dt) { if (f && KIT[at].lost) KIT[at].lost(dt); else if (f && rig) { f.rx = lerp(f.rx, 13, ease(1, dt)); f.x = train.x + f.rx; giant.pose(dt, 'enter', 1.3); } },
 
hint: () => (f && f.hp > 0 && KIT[at].hint()) || '', fog: () => (f && KIT[at].fog) || 0, view: (t, x, q) => (!f || f.hp <= 0 ? null : (f.age || 0) < 2.5 && !f.risen && DEBUT[at] ? DEBUT[at](t, x - g.tail()) : KIT[at].view ? KIT[at].view(t, x, max(q, t ? 0.42 : 0.68)) : null), last: (b, t) => (rig && KIT[at].last ? KIT[at].last(b, t) : null),
bar() { const m = marks.filter(m => !m.gone && !m.wx); return m.length ? [m.reduce((a, m) => a + m.n, 0), m.reduce((a, m) => a + m.of, 0)] : null; },
};
};
