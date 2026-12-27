 
 
 
 
(function () {
'use strict';
const T = window.THREE, base = T.Object3D.prototype, step = base.updateMatrixWorld, inst = T.InstancedMesh.prototype;
base.updateMatrixWorld = function (force) {
if (!this.visible) { if (force) this.stale = true; return; }
if (this.stale) { this.stale = false; force = true; }
step.call(this, force);
};
 
const twins = new Map(), shades = [];
function twin(mat, tint) {
const pair = twins.get(mat); if (pair[tint]) return pair[tint];
const own = new T.Material(), t = pair[tint] = Object.create(mat);
Object.defineProperties(t, { id: { value: own.id }, uuid: { value: own.uuid, writable: true }, version: { get: () => mat.version, set: v => { mat.version = v; } }, _listeners: { value: undefined, writable: true } });
return t;
}
const shade = tint => shades[tint] || (shades[tint] = new T.MeshDepthMaterial());
inst.updateMatrixWorld = function (force) {
if (this.count > 0) this.layers.mask |= 1; else this.layers.mask &= ~1;
const tint = this.instanceColor ? 1 : 0;
if (this.material !== this.dress || tint !== this.tint) {
const m = this.dress && this.material === this.dress ? this.plain : this.material; this.plain = m; this.tint = tint;
if (twins.has(m)) this.material = twin(m, tint);
if ((!this.customDepthMaterial || shades.includes(this.customDepthMaterial)) && !Array.isArray(m) && !(m.alphaTest > 0) && !m.alphaToCoverage) this.customDepthMaterial = shade(tint);
this.dress = this.material;
}
base.updateMatrixWorld.call(this, force);
};
window.Swift = { share: (...list) => { for (const m of list) if (!twins.has(m)) twins.set(m, []); } };
})();
