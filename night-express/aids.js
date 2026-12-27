 
window.Aids = g => {
'use strict';
const { T, V, R, L, scene, train, SLOTS, ROOF, tag, tracer, burst, halo, voice, pics } = g, { sin, min, max, PI } = Math;
 
const ORDER = [['crate', 'crate', L('ящик', 'crate')], ['coal', 'ic_coal', L('уголь', 'coal')], ['scrap', 'ic_scrap', L('детали', 'scrap')]];
function pack(hero) {
if (!hero.pack.length) return;
const n = {}; for (const it of hero.pack) n[it.kind] = (n[it.kind] || 0) + (it.kind === 'scrap' ? it.n || 1 : 1);
const list = ORDER.filter(o => n[o[0]]), key = list.map(o => o[0] + n[o[0]]).join(' ');
const html = list.map(([kind, pic, name]) => (pics[pic] ? `<i style="background-image:url(${pics[pic]})"></i>` : name + ' ') + `<b>${n[kind]}</b>`).join('');
tag('bale', key, hero.x, 3.1, hero.z, '#ffe2a8', null, { html, half: list.length * 23 + 6, name: 'bale' });
}
 
const ringMat = new T.MeshBasicMaterial({ color: '#ff9a4a', transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, side: T.DoubleSide, forceSinglePass: true });
const rings = [0, 1].map(() => { const m = new T.Mesh(new T.RingGeometry(0.98, 1.2, 40).rotateX(-PI / 2), ringMat); m.visible = false; m.renderOrder = 3; scene.add(m); return m; }), dot = halo('#ffd08a', 1.5, 0.9); dot.visible = false; scene.add(dot);
let t = 0, last = '';
const twins = slots => { for (let i = 0; i < slots.length; i++) for (let j = i + 1; j < slots.length; j++) { const a = slots[i], b = slots[j]; if (a && b && a.type === b.type && a.lvl === b.lvl && a.lvl < 5 && !(a.ice > 0) && !(b.ice > 0)) return [j, i]; } return null; };
function pair(dt, slots, on, dragging) {
const two = on ? twins(slots) : null, key = two ? two.join() : ''; if (key !== last) { last = key; t = 0; }
for (const m of rings) m.visible = !!two; dot.visible = !!two && !dragging; if (!two) return false;
const was = t; t += dt; const turn = t % 2.4, k = min(1, max(0, (turn - 0.5) / 1.2)), e = k * k * (3 - 2 * k), [from, to] = two.map(i => train.x + SLOTS[i]);
ringMat.opacity = 0.5 + sin(t * 6) * 0.22; rings.forEach((m, i) => { m.position.set(i ? to : from, ROOF + 0.14, 0); m.scale.setScalar(1 + sin(t * 6) * 0.05); });
dot.position.set(from + (to - from) * e, ROOF + 1.7 + sin(e * PI) * 1.3, 0.9); dot.material.opacity = turn < 0.3 ? turn / 0.3 : turn > 1.8 ? max(0, 1 - (turn - 1.8) / 0.3) : 0.9;
if (turn >= 1.7 && was % 2.4 < 1.7 && !dragging) {  
let a = V(from, ROOF + 1, 0); for (let s = 1; s <= 5; s++) { const b = V(from + (to - from) * s / 5, ROOF + 1 + (s < 5 ? R(-0.35, 0.5) : 0), s < 5 ? R(-0.4, 0.4) : 0); tracer(a, b, '#ffb45a', 1.7, 0.2); a = b; }
burst(to, ROOF + 1, 0, 7, { spark: true, color: '#ffc46b', a: 0.3, b: 0.04, vx: train.v }, 4); if (t < 6) voice('pair', 'tap');
}
return true;
}
 
const A = window.Arts, ROLE = 'p_guard'; const hand = new T.Matrix4(); let man = null, lamp = null, wick = null, took = 0, wave = 0;
function guard(dt, on, hero, tail) {
if (!A || !A.has(ROLE)) return; if (!man) { if (!on) return; man = A.person(ROLE); wick = A.still(ROLE).points.lantern; lamp = halo('#ffb45a', 2.6, 0.8); scene.add(man, lamp); man.position.set(hero.x, 0.3, -3.35); }
man.visible = lamp.visible = on; if (!on) { took = wave = 0; return; }
const lo = train.x - tail + 2.5, hi = train.x - 9, goal = max(lo, min(hi, hero.x)), dx = goal - man.position.x, load = hero.pack.length, near = Math.hypot(hero.x - man.position.x, hero.z + 3.35);
if (Math.abs(dx) > 40) man.position.x = goal; took = max(0, took - dt); wave = load && near > 3 ? min(1, wave + dt * 2) : 0;
const walk = Math.abs(dx) > 1.2 && !took; if (walk) man.position.x += Math.sign(dx) * min(Math.abs(dx), dt * (load ? 5.2 : 2.6));
man.clip = took ? 'grab' : walk ? 'run' : wave ? 'wave' : 'idle'; man.rotation.y = walk ? (dx > 0 ? 0 : PI) : Math.atan2(-(hero.z + 3.35), hero.x - man.position.x);
man.updateMatrix(); lamp.position.set(wick[2], wick[1], -wick[0]).applyMatrix4(man.live.bone('lantern', hand)).applyMatrix4(man.matrix);  
lamp.material.opacity = 0.65 + sin(g.clock() * 9) * 0.08 + wave * 0.25;
if (load > 1 && near > 9) g.edge('guard', L('Сюда!', 'Over here!'), man.position.x, 3.3, man.position.z, '#ffcf8a');
}
const handed = () => { took = 0.6; };
 
const straps = []; let laid = 0;
function snap(x, z) {
voice('strap', 'snap'); burst(x, 1.3, z, 7, { spark: true, color: '#d9b27a', a: 0.22, b: 0.05, g: 9 }, 4); if (!A || !A.has('strap')) return;
const o = straps[laid % 3] || (straps[laid % 3] = g.model(A.still('strap'))); laid++; if (!o.parent) scene.add(o); o.visible = true; o.position.set(x, 0.09, z); o.rotation.y = R(6.28); o.scale.setScalar(1.9);
}
const bare = () => { for (const o of straps) o.visible = false; };
return { pack, pair, guard, handed, snap, bare };
};
