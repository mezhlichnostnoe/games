 
 
window.Journal = g => {
'use strict';
const { T, M, Arts, L, R, town, hero, S, townX, halo, model, tag, voice, play, big, burst, clock, houses } = g, { hypot, sin, min, max } = Math, $ = id => document.getElementById(id);
const ALL = 12, GATE = [2, 4, 6, 8, ALL, ALL], pages = () => window.PAGES || [], open = () => min(pages().length, GATE[Meta.save.open - 1] || ALL);  
let obj = null, glow = null, spot = null;
function build() {
obj = new T.Group(); let body;
if (Arts && Arts.has('page')) body = model(Arts.still('page')); else body = new T.Mesh(new T.PlaneGeometry(0.62, 0.8), new T.MeshLambertMaterial({ color: '#d8c39a', emissive: '#4a3a20', side: T.DoubleSide }));
obj.add(body); glow = halo('#ffe2a0', 2.4, 0.55); obj.add(glow); obj.visible = false; town.add(obj);
}
 
function plan(free) {
spot = null; if (obj) obj.visible = false; const s = S(); if (s.page || Meta.save.pages >= open() || s.night !== s.pageNight) return;
const far = houses.slice().sort((a, b) => hypot(b.x, b.z) - hypot(a.x, a.z));
for (const h of far) for (const side of h.x < 0 ? [-1, 1] : [1, -1]) { const x = h.x + side * (h.obj.def.size[0] / 2 + 1.7), z = min(-4, h.z + 0.6); if (Math.abs(x) < 26.5 && free(x, z)) { spot = { x, z }; if (!obj) build(); obj.position.set(x, 1.1, z); obj.visible = true; return; } }
}
function step(dt) {
if (!spot) return; const t = clock(), d = hypot(townX() + spot.x - hero.x, spot.z - hero.z);
obj.position.y = 1.1 + sin(t * 2.1) * 0.14; obj.rotation.y = t * 0.9; glow.material.opacity = 0.45 + sin(t * 3.3) * 0.14;
if (d < 13) tag('page', L('Страница дневника', 'Journal page'), townX() + spot.x, 2.7, spot.z, '#ffe9bd');
if (d > 1.35) return;
obj.visible = false; burst(townX() + spot.x, 1.2, spot.z, 14, { spark: true, color: '#ffe2a0', a: 0.28, b: 0.03, g: 3 }, 4); spot = null;
const n = Meta.page(); S().page = n; voice('page', 'loot'); big(L('Страница дневника', 'Journal page'), '#ffe2a0', L(`${n} из ${ALL}. Прочесть можно в депо`, `${n} of ${ALL}. Read it at the depot`));
}
const clear = () => { spot = null; if (obj) obj.visible = false; };
const roll = () => 1 + (Meta.save.best.some(b => b > 1) ? 0 : 1) + Math.floor(R(2.999));  
 
let at = 0;
function show(i) {
const n = Meta.save.pages, last = min(ALL - 1, n); at = max(0, min(last, i)); const p = at < n ? pages()[at] : null, box = $('bPage');
$('bPic').style.backgroundImage = p ? `url(${p.img})` : ''; $('bPic').classList.toggle('none', !p); $('bText').textContent = p ? L(p.ru, p.en) : n >= ALL ? '' : Meta.save.pages < open() ? L('Дальше вырвано. Следующая страница лежит в одном из городов, у дальнего дома.', 'The rest is torn out. The next page lies in one of the towns, by the farthest house.') : L(`Дальше вырвано. Следующие страницы остались на рейсе «${Meta.LEVELS[Meta.save.open].name}».`, `The rest is torn out. More pages were left on the ${Meta.LEVELS[Meta.save.open].name} route.`);
$('bNum').textContent = p ? `${at + 1} / ${ALL}` : `${n} / ${ALL}`; $('bPrev').disabled = at === 0; $('bNext').disabled = at === last; box.classList.remove('turn'); void box.offsetWidth; box.classList.add('turn');
if (Meta.save.read < min(n, at + 1)) Meta.readTo(at + 1); mark();
}
const shown = () => $('book').classList.contains('on');
function read(yes) { if (yes && !Meta.save.pages) return; $('book').classList.toggle('on', yes); if (yes) { show(Meta.save.read < Meta.save.pages ? Meta.save.read : Meta.save.pages - 1); voice('turn', 'click'); } }
function mark() { const b = $('dBook'), n = Meta.save.pages; b.style.display = n && pages().length ? '' : 'none'; b.classList.toggle('new', Meta.save.read < n); b.title = L('Дневник машиниста', "The driver's journal"); $('dBookN').textContent = n; }
const flip = k => { const was = at; show(at + k); if (at !== was) voice('turn', 'tap'); };
$('dBook').onclick = () => read(true); $('bShut').onclick = () => { play('click'); read(false); }; $('bPrev').onclick = () => flip(-1); $('bNext').onclick = () => flip(1); $('book').addEventListener('click', e => { if (e.target === $('book')) read(false); });
addEventListener('keydown', e => { if (!shown()) return; if (e.code === 'Escape') read(false); if (e.code === 'ArrowLeft') flip(-1); if (e.code === 'ArrowRight') flip(1); });
$('bShut').textContent = L('Закрыть', 'Close');
return { plan, step, clear, roll, mark, read, get spot() { return spot; } };
};
