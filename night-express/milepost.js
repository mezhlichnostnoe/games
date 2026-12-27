 
 
window.Milepost = g => {
'use strict';
const { T, M, Arts, L, R, scene, train, halo, model, voice, big, puff } = g;
let post = null, lamp = null, face = null, tex = null, at = null, out = 0;
function build() {
post = new T.Group(); const k = window.Kit.make();  
k.cyl(0.11, 0.14, 3.1, 7, '#4a3a30', { y: 1.55 }).box(1.9, 1.05, 0.12, '#5c4436', { y: 2.15, z: 0.12 }).box(2.02, 0.1, 0.18, '#a8763c', { y: 2.7, z: 0.12 }).box(2.02, 0.1, 0.18, '#a8763c', { y: 1.6, z: 0.12 }); for (const x of [-0.82, 0.82]) for (const y of [1.78, 2.52]) k.ball(0.045, '#d9a25a', { x, y, z: 0.2 });
post.add(model({ solid: k.build() })); const c = document.createElement('canvas'); c.width = 256; c.height = 136; tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
face = new T.Mesh(new T.PlaneGeometry(1.78, 0.94), new T.MeshLambertMaterial({ map: tex, transparent: true, emissive: '#6a5030', emissiveMap: tex })); face.position.set(0, 2.15, 0.19); post.add(face);
lamp = halo('#ffc46b', 4.4, 0.9); lamp.position.set(0, 3.25, 0.1); const bulb = window.Kit.make().ball(0.15, '#ffe0a0', { y: 3.22 }).build(); post.bulb = new T.Mesh(bulb, new T.MeshBasicMaterial({ color: '#ffd890', fog: false })); post.add(post.bulb, lamp); post.visible = false; scene.add(post);
}
function write(n) {
const c = tex.image, x = c.getContext('2d'); x.clearRect(0, 0, 256, 136); x.textAlign = 'center'; x.fillStyle = '#ffe6b8'; x.shadowColor = '#000'; x.shadowBlur = 6; x.font = "700 30px 'Segoe UI', Arial, sans-serif"; x.fillText(L('РЕКОРД', 'RECORD'), 128, 42); x.font = "700 60px Georgia, 'Times New Roman', serif"; x.fillText(L('ночь ', 'night ') + n, 128, 106, 240); tex.needsUpdate = true;
}
 
function plant(night, best) { if (best < 2 || night !== best + 1) return clear(); if (!post) build(); write(best); at = train.x + 122; out = 0; post.position.set(at, 0, -4.1); post.rotation.y = -Math.PI / 2 + 0.3; post.scale.setScalar(1.35);  
post.visible = true; lamp.material.opacity = 0.9; post.bulb.material.color.set('#ffd890'); }
function step(dt) {
if (at === null) return; if (train.x > at + 160) return clear(); if (!out && train.x < at + 3) return;
if (!out) { voice('snuff', 'steam'); big(L('Дальше ты ещё не был', 'You have never been this far'), '#ffd48a'); for (let i = 0; i < 9; i++) puff(at + R(-0.2, 0.2), 4.4, -4.2, { a: 0.25, b: 1, life: 1.2, color: '#8a8496', vy: R(0.6, 1.6), vx: R(-0.5, 0.5) }); }
out = Math.min(1, out + dt * 1.6); const k = out < 0.5 ? (Math.sin(out * 40) > 0 ? 1 : 0.35) : 1 - (out - 0.5) * 2; lamp.material.opacity = 0.9 * Math.max(0, k); post.bulb.material.color.setScalar(0.12 + 0.88 * Math.max(0, k));
}
const clear = () => { at = null; if (post) post.visible = false; };
return { plant, step, clear, get at() { return at; } };
};
