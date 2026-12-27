 
 
window.Finale = g => {
'use strict';
const { T, M, Arts, L, scene, train, trip, belts, play, voice, puff, burst, halo, haloTex, model, mesh, solidMat, done, clear, clock } = g, { min, max, sin, cos, abs, PI } = Math, $ = id => document.getElementById(id);
const clamp = (v, a, b) => max(a, min(b, v)), soft = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, has = n => Arts && Arts.has(n), kit = () => window.Kit.make();
const thing = (name, make) => (has(name) ? model(Arts.still(name)) : model({ solid: make().build() }));
const R = Math.random, hand = new T.Matrix4();
let on = false, t = 0, at = -1, sets = null, P = 0, H = 0, asked = 0, told = {}, B = null;
const once = (key, when, fn) => { if (t >= when && !told[key]) { told[key] = true; fn(); } };
 
function build() {
const s = {}, add = o => { o.visible = false; scene.add(o); return o; };
s.specs = new T.Group(); s.specs.add(thing('specs', () => kit().ring(0.115, 0.014, '#8a7a5a', { x: -0.14, rx: PI / 2 }).ring(0.115, 0.014, '#8a7a5a', { x: 0.14, rx: PI / 2 }).box(0.06, 0.02, 0.02, '#8a7a5a').box(0.02, 0.02, 0.3, '#6a5a3a', { x: -0.25, z: -0.14 }).box(0.02, 0.02, 0.3, '#6a5a3a', { x: 0.25, z: -0.14 })));
s.glint = halo('#fff2cf', 0.5, 0); s.specs.add(s.glint); s.specs.visible = false; train.group.add(s.specs); s.specs.isModule = true;  
s.halt = add(new T.Group());
if (has('halt')) s.halt.add(model(Arts.still('halt')));
else { for (let i = 0; i < 3; i++) if (has('platform')) { const p = model(Arts.still('platform')); p.position.set(-6 + i * 6, 0, 0); if (i % 2) p.rotation.y = PI; s.halt.add(p); } for (const [n, x, z, r] of [['lamp', -8, 0.9, 0], ['crates', -5.4, 1.2, 0.4], ['barrel', 5.9, 1.1, 0]]) if (has(n)) { const p = model(Arts.still(n)); p.position.set(x, 0.3, z); p.rotation.y = r; s.halt.add(p); } }
s.folk = []; s.lamp = halo('#ffb45a', 2.4, 0.9);
s.house = add(new T.Group()); s.house.add(has('towel_house') ? model(Arts.still('towel_house')) : model(M.building('shop')));
s.towel = has('towel') ? model(Arts.still('towel')) : model({ solid: new T.PlaneGeometry(0.5, 0.75, 3, 5).translate(0, -0.37, 0).toNonIndexed() }); if (!has('towel')) { const q = s.towel.children[0].geometry, c = new Float32Array(q.attributes.position.count * 3).fill(0.92); q.setAttribute('color', new T.BufferAttribute(c, 3)); }
s.house.add(s.towel); s.eyes = [-0.075, 0.075].map(x => { const h = halo('#ffe9c0', 0.16, 0); s.house.add(h); h.dx = x; return h; });
s.step = new T.Group(); s.step.add(thing('doorstep', () => kit().box(0.72, 0.06, 0.34, '#6b5148'))); s.step.visible = false; s.step.isModule = true; train.group.add(s.step);
return s;
}
 
function gather() {
const s = sets, names = [...['fixer', 'stoker', 'gunner'].filter(r => Meta.save.home[r]).map(r => 'p_' + r), 'p_switchman', 'p_smith', 'p_trader', 'p_gunsmith'].filter(has).slice(0, 6);
for (const f of s.folk) s.halt.remove(f); s.folk = names.map((n, i) => { const who = Arts.person(n); who.position.set(-6.4 + i * 1.95 + (i % 2) * 0.3, 0.32, 0.15 + (i % 3) * 0.6); who.rotation.y = PI / 2 - 0.85 + (i % 2 ? 0.2 : -0.15); who.clip = 'idle'; s.halt.add(who); return who; });
const guard = s.guard || Arts.person(has('p_guard') ? 'p_guard' : 'p_switchman'); guard.position.set(...(tall() ? [2.5, 0.32, -0.35] : [5.2, 0.32, 1.5])); guard.rotation.y = PI / 2 - 0.5; guard.clip = 'idle'; s.halt.add(guard, s.lamp); s.folk.push(guard); s.guard = guard;
}
 
const tall = () => innerWidth < innerHeight, put = x => { train.x = x; for (const b of belts) b.update(x, true); };
 
const aim = (px, py, pz, lx, ly, lz, far = 1.45) => { const k = tall() ? far : 1; return [lx + (px - lx) * k, ly + (py - ly) * k, lz + (pz - lz) * k, lx, ly, lz, 1e4]; };
const SILL = [-5.75, 3.13, 1.5], STEP = [-6.93, 1.3, 1.5];
const SHOTS = [
{ len: 3,  
start() { train.v = 13; },
step(dt) {
const s = sets, k = t - 1.05, fall = 3.3; let y = 0, tilt = 0;  
if (k < 0.62) y = max(0, 1.9 - fall * 1.5 * k * k); else if (k < 0.98) { const q = (k - 0.62) / 0.36; y = 0.16 * 4 * q * (1 - q); }
tilt = k < 0.98 ? (0.98 - max(0, k)) * 1.6 : 0; s.specs.visible = k > 0; s.specs.position.set(SILL[0], SILL[1] + y, SILL[2]); s.specs.rotation.set(tilt * 0.8, 0.35 + tilt, tilt);
once('drop', 1.05 + 0.6, () => voice('specsDrop', 'click')); s.glint.position.set(-0.14, 0.05, 0.06); s.glint.material.opacity = max(0, 1 - abs(k - 1.25) * 3.2) * 0.95;
if (t < 0.55) puff(train.x + g.R(-9, -5), g.R(1.5, 4.5), g.R(1.4, 2), { a: 0.6, b: 1.8, life: 0.7, color: '#1a1226', vx: train.v + g.R(-10, -6), vy: g.R(0.5, 2.5) });
},
view: () => aim(train.x - 4.75 + t * 0.05, 3.72 + t * 0.03, 2.75, train.x - 5.85, 3.2, 1.35, 1.2) },
{ len: 4.2,  
start() { trip.end(); trip.plan(train.x, 'bridge'); B = trip.now; for (const p of B.parts) for (const c of p.children) if (c.isSprite || c !== p.children[0]) c.visible = false; put(B.a - 7); train.v = 15; },
step(dt) {
const toot = () => { for (let i = 0; i < 16; i++) puff(train.x - 3.4 + g.R(-0.2, 0.2), 4.9, g.R(-0.2, 0.2), { a: 0.4, b: 2, life: 1.1, color: '#ffffff', vx: train.v * 0.8, vy: g.R(4, 8) }); };
once('toot1', 0.7, () => { voice('hornHome', 'horn'); toot(); }); once('toot2', 1.45, () => { if (!g.knows('hornHome')) play('horn'); toot(); });
},
view: () => aim(B.a + 27 - t * 0.5, 5.5, 31, B.a + (tall() ? 9 + t * 3.4 : 17 + t * 0.6), 1.6, 0, 1.22) },
{ len: 4.4,  
start() { trip.end(); B = null; P = train.x + 40; H = P + 30; sets.halt.visible = true; sets.halt.position.set(P, 0, 4.1); g.floor(P); gather(); put(P - 9); train.v = 9; voice('bell', 'arrive'); },
step(dt) {
train.v = max(0, 9 * (1 - t / 3.3)); once('brake', 0.5, () => play('brake'));
sets.folk.forEach((f, i) => { if (f !== sets.guard) f.clip = t > 0.3 + i * 0.17 ? 'wave' : 'idle'; });
const k = soft((t - 1.5) / 1.4), q = sets.guard.position; if (has('p_guard')) { sets.guard.clip = t < 2 ? 'wave' : 'idle'; sets.guard.updateMatrix(); const w = sets.wick || (sets.wick = Arts.still('p_guard').points.lantern); sets.lamp.position.set(w[2], w[1], -w[0]).applyMatrix4(sets.guard.live.bone('lantern', hand)).applyMatrix4(sets.guard.matrix); } else sets.lamp.position.set(q.x + 0.45, 2.35 - k * 1.25, q.z - 0.35); sets.lamp.material.opacity = 0.95 - 0.6 * k; if (t > 2 && R() < dt * 14) puff(train.x + g.R(-6, 2), 0.7, 1.7, { a: 0.4, b: 1.8, life: 1.3, color: '#f4f0ea', vz: g.R(0.4, 1.4), vy: 0.6 });
},
view: () => (tall() ? aim(P + 6.9 - t * 0.25, 2.55, 2.75, P - 4, 1.75, 4, 1) : aim(P + 9.6 - t * 0.3, 2.3, 4.7, P - 2, 2.1, 2.3)) },
{ len: 3,  
start() { sets.halt.visible = false; g.floor(-1e6); sets.house.visible = true; sets.house.position.set(H, 0, -9); train.v = 0; put(P); },
step(dt) {
const s = sets, w = s.window; s.towel.position.set(w[0], w[1], w[2]); s.towel.rotation.set(0.25 + sin(t * 5.2) * 0.16, 0, sin(t * 5.2) * 0.62);
const k = soft((t - 1.1) / 0.6) * (1 - soft((t - 2.3) / 0.5)); for (const e of s.eyes) { e.position.set(w[0] - 0.55 + e.dx, w[1] + 0.12, w[2] - 0.12); e.material.opacity = k * 0.9; }
},
view() { const w = sets.window; return aim(H + w[0] + 1.9 - t * 0.12, w[1] - 0.35, -9 + w[2] + 5.4, H + w[0] - 0.15, w[1] - 0.1, -9 + w[2], 1.35); } },
{ len: 5,  
start() { sets.house.visible = false; sets.step.visible = true; put(P); train.v = 0; },
step(dt) {
sets.step.position.set(...STEP); once('step', 0.7, () => { voice('stepWood', 'tap'); burst(train.x + STEP[0], STEP[1] + 0.08, STEP[2], 9, { a: 0.1, b: 0.45, life: 0.9, color: '#cbbfae', g: -0.3 }, 0.7); });
once('sigh', 1.5, () => voice('lastSteam', 'steam')); if (t > 1.5 && t < 2.6) if (R() < dt * 22) puff(train.x + g.R(-6, -4.4), 0.45, 1.3, { a: 0.25, b: 1.2, life: 1.4, color: '#efeae2', vz: g.R(0.5, 1.6), vx: g.R(-0.6, 0.3), vy: g.R(0.2, 0.8) });
once('word', 2, () => { $('tale').textContent = L('На этот раз я сошёл.', 'This time I got off the train.'); $('tale').classList.add('on'); });
},
view: () => aim(train.x + STEP[0] + 1.35 - t * 0.04, 2.35, 3.55, train.x + STEP[0] + 0.05, STEP[1] + 0.12, 1.45, 1.15) },
];
function start() {
on = true; at = -1; t = 0; asked = 0; clear(); if (!sets) sets = build(); $('leave').textContent = L('Пропустить', 'Skip');
const box = sets.house.children[0].children[0].geometry; if (!box.boundingBox) box.computeBoundingBox(); sets.window = has('towel_house') ? Arts.still('towel_house').points.window : [0.9, 2.1, box.boundingBox.max.z + 0.05]; next();
}
function next() { at++; t = 0; told = {}; const s = SHOTS[at]; if (!s) return end(); $('black').style.opacity = 0; s.start(); g.cut(); }
function showSkip(visible) {
const button = $('leave');
if (button.disabled === !visible) return;
button.disabled = !visible;
button.classList.toggle('on', visible);
}
function step(dt) {
if (!on) return; t += dt; asked = max(0, asked - dt); showSkip(asked > 0); const s = SHOTS[at]; s.step(dt);
if (t > s.len - 0.32) $('black').style.opacity = 1; if (t > s.len) next();
}
function tidy() { on = false; g.floor(-1e6); if (sets) for (const k of ['halt', 'house', 'specs', 'step']) sets[k].visible = false; $('tale').classList.remove('on'); showSkip(false); }
function end() {
tidy(); trip.end(); B = null; $('black').style.opacity = 0; g.cut(); done();
}
 
const tap = () => { if (on) asked = 2.6; }; $('leave').onclick = () => { if (!on) return; play('click'); end(); };
addEventListener('keydown', e => { if (!on || g.still()) return; if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (e.repeat) return; if (asked > 0) end(); else tap(); } });
 
const reset = () => { if (on) tidy(); };
return { start, step, tap, reset, view: () => SHOTS[max(0, at)].view(), SHOTS, jump: i => { at = i - 1; next(); }, get on() { return on; }, get at() { return at; }, get P() { return P; }, get t() { return t; },
zone: (x, z) => on && (abs(x - P) < 16 && z > 1.5 && z < 22 || abs(x - H) < 11 && z < -1.5 && z > -18) };
};
