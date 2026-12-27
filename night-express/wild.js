 
 
(function () {
'use strict';
const Arts = window.Arts, T = window.THREE; if (!Arts || !Arts.rich) return;
const { sin, cos, PI, max, min, abs, floor, pow } = Math, U = Arts.U; U.t = U.t || { value: 0 }; U.wind = { value: 1 };
let seed = 11; const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const k = seed / 2147483647; return b === undefined ? k * a : a + k * (b - a); };
const Leaf = window.Leaf;  
 
function leafMat(map, thick = 1.5) {
const mat = new T.MeshLambertMaterial({ map, vertexColors: true, side: T.DoubleSide, alphaTest: 0.34, alphaToCoverage: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.ZeroFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor });
mat.onBeforeCompile = s => {
Object.assign(s.uniforms, { uT: U.t, uWind: U.wind, uMoonC: U.moonCol, uMoonAt: U.moonAt, uLeaf: U.leaf });
s.vertexShader = 'uniform float uT, uWind; varying float vLeaf;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vLeaf = step(uv.y, .64); float ph = instanceMatrix[3].x * .37 + instanceMatrix[3].z * .23, tall = position.y * position.y * .0022, out1 = length(position.xz) * vLeaf, gust = .6 + .4 * sin(uT * .6 + instanceMatrix[3].x * .05);
        transformed.x -= uWind * gust * (tall * (1.1 + sin(uT * 1.1 + ph)) + out1 * .035 * sin(uT * 2.9 + ph + position.y * 1.7)); transformed.y += uWind * gust * out1 * .05 * sin(uT * 2.3 + ph + position.x * 2. + position.y);`);
s.fragmentShader = 'uniform float uLeaf; uniform vec3 uMoonC, uMoonAt; varying float vLeaf; float leafMip = 0.;\n#define THICK ' + thick.toFixed(2) + '\n' + s.fragmentShader
.replace('#include <map_fragment>', `#include <map_fragment>\n{ vec2 px = vMapUv * vec2(textureSize(map, 0)); leafMip = max(0., .5 * log2(max(dot(dFdx(px), dFdx(px)), dot(dFdy(px), dFdy(px))))); }`)
.replace('#include <alphatest_fragment>', `{ // вблизи чёткий край, вдали доля пикселя: ветка редеет, а не слипается в сплошной лист
          float a = diffuseColor.a, sharp = smoothstep(alphaTest, alphaTest + max(fwidth(a), .02), a), thin = clamp(a * THICK + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) * .24, 0., 1.);
          diffuseColor.a = mix(sharp, thin, smoothstep(.6, 2.2, leafMip) * vLeaf); if (THICK < 1.) diffuseColor.rgb *= mix(1., .55, vLeaf * smoothstep(.4, 2., leafMip)); if (diffuseColor.a < uLeaf) discard; }`)
.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal), nonPerturbedNormal = normal;')
.replace('#include <opaque_fragment>', `{ vec3 md = normalize((viewMatrix * vec4(uMoonAt, 0.)).xyz); outgoingLight += diffuseColor.rgb * uMoonC * vLeaf * (.05 + .30 * pow(max(dot(normalize(-vViewPosition), md), 0.), 3.)); }\n#include <opaque_fragment>`);
};
mat.customProgramCacheKey = () => 'leaf' + thick; return mat;
}
 
function maker() {
const pos = [], nor = [], uv = [], col = [], idx = [], few = [];  
const v = (p, n, u, c) => { pos.push(...p); const l = Math.hypot(...n) || 1; nor.push(n[0] / l, n[1] / l, n[2] / l); uv.push(...u); col.push(c, c, c); return pos.length / 3 - 1; };
return {
 
bough(h, a, len, wide, lift, drop, kind, dark = 1, bend = 0) {
const dx = cos(a), dz = sin(a), S = 3, rows = []; for (let j = 0; j <= S; j++) { const k = j / S, r = len * k, y = h + lift * len * k - drop * len * k * k, w = wide * (0.72 + 0.28 * k), sag = wide * 0.34 * (0.5 + 0.5 * k), t = bend * k * k, cx = dx * r - dz * t, cz = dz * r + dx * t, c = dark * (0.42 + 0.58 * k);
rows.push([-1, 0, 1].map(s => v([cx - dz * w * s, y - sag * abs(s), cz + dx * w * s], [dx * 0.75 - dz * s * 0.5, 0.75, dz * 0.75 + dx * s * 0.5], [(kind + 0.5 + s * 0.485) / 4, 0.62 - 0.6 * k], c * (s ? 1 : 0.86)))); }
for (let j = 0; j < S; j++) for (let i = 0; i < 2; i++) { const p = rows[j][i], q = rows[j][i + 1], r = rows[j + 1][i], t = rows[j + 1][i + 1]; idx.push(p, r, q, q, r, t); }
for (let i = 0; i < 2; i++) few.push(rows[0][i], rows[S][i], rows[0][i + 1], rows[0][i + 1], rows[S][i], rows[S][i + 1]);
},
 
hang(x, y, z, a, wide, len) { const dx = cos(a), dz = sin(a), ids = []; for (const [s, k] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) ids.push(v([x + dx * wide * s, y - len * k, z + dz * wide * s], [dx * 0.2, 0.6, dz + 0.4], [(3.5 + s * 0.48) / 4, 0.01 + 0.62 * k], 0.75 + 0.25 * k)); for (const to of [idx, few]) to.push(ids[0], ids[2], ids[1], ids[1], ids[2], ids[3]); },
 
limb(Q, seg = 6, dark = 1, turn = 3) {
const P = []; Q.forEach((a, i) => { const b = Q[i + 1]; if (!b) return P.push(a); const n = max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.9)); for (let j = 0; j < n; j++) P.push(a.map((v0, c) => v0 + (b[c] - v0) * j / n)); });
const rows = P.map(([x, y, z, r], j) => { const p0 = P[max(0, j - 1)], p1 = P[min(P.length - 1, j + 1)], d = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], l = Math.hypot(...d) || 1, [dx, dy, dz] = d.map(q => q / l), up = abs(dy) > 0.9 ? [1, 0, 0] : [0, 1, 0];
let sx = up[1] * dz - up[2] * dy, sy = up[2] * dx - up[0] * dz, sz = up[0] * dy - up[1] * dx; const sl = Math.hypot(sx, sy, sz); sx /= sl; sy /= sl; sz /= sl; const tx = dy * sz - dz * sy, ty = dz * sx - dx * sz, tz = dx * sy - dy * sx, row = [];
for (let i = 0; i <= seg; i++) { const q = i / seg * PI * 2, c = cos(q), k = sin(q), nx = sx * c + tx * k, ny = sy * c + ty * k, nz = sz * c + tz * k; row.push(v([x + nx * r, y + ny * r, z + nz * r], [nx, ny + 0.12, nz], [i / seg * turn / 4, j % 2 ? 0.67 : 0.99], dark * (0.6 + 0.4 * min(1, y / 2.5)))); } return row; });
for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < seg; i++) { const p = rows[j][i], q = rows[j][i + 1], r = rows[j + 1][i], t = rows[j + 1][i + 1]; idx.push(p, q, r, q, t, r); }
for (let j = 0; j < rows.length - 1; j += 2) { const a = rows[j], b = rows[min(j + 2, rows.length - 1)]; for (let i = 0; i < seg; i++) few.push(a[i], a[i + 1], b[i], a[i + 1], b[i + 1], b[i]); }
},
 
fan([x, y, z], [dx, dy, dz], len, wide, kind, c = 1) { const l = Math.hypot(dx, dz) || 1, sx = -dz / l, sz = dx / l, rows = []; for (let j = 0; j < 3; j++) { const k = j / 2, r = len * k; rows.push([-1, 1].map(s => v([x + dx * r + sx * wide * s, y + dy * r - 0.12 * len * k * k, z + dz * r + sz * wide * s], [dx * 0.6, 0.8, dz * 0.6], [(kind + 0.5 + s * 0.485) / 4, 0.62 - 0.6 * k], c))); } for (let j = 0; j < 2; j++) idx.push(rows[j][0], rows[j + 1][0], rows[j][1], rows[j][1], rows[j + 1][0], rows[j + 1][1]); few.push(rows[0][0], rows[2][0], rows[0][1], rows[0][1], rows[2][0], rows[2][1]); },
stick(a, h, len, r, up) { const dx = cos(a), dz = sin(a), n = 3, A = [], B = []; for (let i = 0; i < n; i++) { const q = i / n * PI * 2, ox = -dz * cos(q) * r, oy = sin(q) * r, oz = dx * cos(q) * r; A.push(v([ox, h + oy, oz], [ox, oy + 0.01, oz], [0.1 + i * 0.05, 0.7], 0.6)); B.push(v([dx * len + ox * 0.25, h + up * len + oy * 0.25, dz * len + oz * 0.25], [ox, oy + 0.01, oz], [0.1 + i * 0.05, 0.9], 0.8)); } for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(A[i], B[i], A[j], A[j], B[i], B[j]); } few.push(A[0], B[0], A[1]); },
build() { const g = new T.BufferGeometry(); for (const [k, a, n] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(k, new T.Float32BufferAttribute(a, n)); g.setIndex(idx); const l = g.light = new T.BufferGeometry(); for (const k in g.attributes) l.setAttribute(k, g.attributes[k]); l.setIndex(few); return g; },
};
}
 
function fir(H, wide, { bare = 0.10, droop = 0.40, step = 0.40, gaps = 0.04, lean = 0 } = {}) {
const m = maker(), n = floor(H * (1 - bare) / step); m.limb([[0, -0.2, 0, 0.27 * H / 8], [0, 0.35, 0, 0.16 * H / 8], [lean * 0.3, H * 0.45, 0, 0.095 * H / 8], [lean, H * 0.97, 0, 0.015]], 7);
for (let i = 0; i < 6; i++) m.stick(rnd(6.28), rnd(0.5, H * bare + 1.2), rnd(0.4, 0.95), 0.028, rnd(-0.25, 0.1));
for (let i = 0; i < n; i++) { const k = i / (n - 1), y = H * bare + 0.35 + k * (H * (1 - bare) - 0.6), L = wide * pow(1 - k, 0.82) * rnd(0.86, 1.1) + 0.26, c = max(4, Math.round(7.2 - k * 3.4)), a0 = rnd(6.28); for (let j = 0; j < c; j++) { if (rnd() < gaps) continue; m.bough(y + rnd(-0.12, 0.12), a0 + j / c * PI * 2 + rnd(-0.2, 0.2), L * rnd(0.74, 1.16), L * 0.46 + 0.10, 0.10, droop * (1 - k * 0.55) + rnd(0.1), rnd() < 0.62 ? 0 : rnd() < 0.6 ? 1 : 2, 0.62 + 0.38 * k + rnd(-0.12, 0.08), rnd(-0.12, 0.12)); } }
for (let j = 0; j < 5; j++) m.fan([lean, H * (0.86 + 0.02 * j), 0], [cos(j * 1.26) * 0.32, 1, sin(j * 1.26) * 0.32], 0.62, 0.15, 1, 1); return m.build();
}
 
function pine(H) {
const m = maker(), b1 = rnd(-0.35, 0.35); m.limb([[0, -0.2, 0, 0.34], [0, 0.4, 0, 0.23], [b1, H * 0.4, 0.1, 0.17], [b1 * 0.4, H * 0.72, 0, 0.12], [b1 * 1.2, H * 0.97, 0, 0.03]], 7, 1.25);
for (let i = 0; i < 9; i++) m.stick(rnd(6.28), H * rnd(0.22, 0.62), rnd(0.4, 1.3), 0.035, rnd(-0.1, 0.3));
for (let i = 0; i < 11; i++) { const k = i / 10, y = H * (0.56 + 0.41 * k), L = (2.2 - 1.2 * k) * rnd(0.75, 1.15), c = 6; for (let j = 0; j < c; j++) m.bough(y + rnd(-0.25, 0.25), rnd(6.28), L * rnd(0.7, 1.15), L * 0.50, rnd(0.2, 0.5), rnd(0.25, 0.55), rnd() < 0.4 ? 2 : rnd() < 0.5 ? 1 : 0, 0.6 + 0.4 * k, rnd(-0.3, 0.3)); } return m.build();
}
 
function bare(H, { r = 0.24, gnarl = 0.35, spread = 0.75, rise = 0.35, kids = 3, depth = 3, twig = 1, moss = 0, lean = 0, roots = 4, snap = 0, seg = 7 } = {}) {
const m = maker(), put = (p, d, len, rad, lvl) => {
const n = lvl ? 3 : 4, P = [[...p, rad]]; let q = p, dir = d; for (let i = 1; i <= n; i++) { dir = [dir[0] + rnd(-gnarl, gnarl), dir[1] + rnd(-gnarl, gnarl) * 0.5 + (lvl ? rise * 0.22 : 0.05), dir[2] + rnd(-gnarl, gnarl)]; const l = Math.hypot(...dir); dir = dir.map(t => t / l); q = q.map((t, c) => t + dir[c] * len / n); P.push([...q, rad * (1 - 0.62 * i / n)]); }
m.limb(P, max(4, seg - lvl * 2), 1, lvl ? 1 : 2); const top = lvl >= depth - 1;
if (moss && lvl) for (let i = 0; i < moss; i++) { const t = P[1 + floor(rnd(n))]; m.hang(t[0], t[1], t[2], rnd(6.28), rnd(0.18, 0.42), rnd(0.7, 2.1)); }
if (top) { if (twig) for (let i = 0; i < 2; i++) m.fan(P[n - i].slice(0, 3), [dir[0] + rnd(-0.4, 0.4), dir[1] + rnd(-0.2, 0.4), dir[2] + rnd(-0.4, 0.4)], len * rnd(0.8, 1.3) * twig, len * 0.34 * twig, floor(rnd(3)), 0.9); return; }
if (!lvl && snap) return; const c = kids + (lvl ? 0 : 1); for (let i = 0; i < c; i++) { const at = P[max(1, n - floor(i * n / c * 0.8))], a = i / c * 6.28 + rnd(1), k = spread * rnd(0.7, 1.25); put(at.slice(0, 3), [dir[0] * 0.5 + cos(a) * k, rise + rnd(0.5), dir[2] * 0.5 + sin(a) * k], len * rnd(0.42, 0.66), at[3] * rnd(0.55, 0.75), lvl + 1); }
};
for (let i = 0; i < roots; i++) { const a = i / roots * 6.28 + rnd(0.5), l = r * rnd(2.6, 4.2); m.limb([[0, r * 1.6, 0, r * 0.62], [cos(a) * l * 0.45, r * 0.55, sin(a) * l * 0.45, r * 0.42], [cos(a) * l, -0.12, sin(a) * l, r * 0.12]], 5, 0.7, 1); }
put([0, -0.15, 0], [lean, 1, rnd(-0.1, 0.1)], H * 0.52, r, 0); if (snap) for (let i = 0; i < 5; i++) { const a = i * 1.26; m.stick(a, H * 0.5, rnd(0.1, 0.28), r * 0.22, rnd(1.5, 3)); } return m.build();
}
const mats = {}, matOf = loc => mats[loc] || (mats[loc] = leafMat(Leaf.map(loc), Leaf.LOOK[loc].bare ? 0.62 : 1.5)), { ready, brew } = Leaf;
 
const KINDS = {
forest: () => [[0.42, fir(7.6, 2.15)], [0.33, fir(6.2, 1.9, { bare: 0.05, step: 0.5 })], [0.25, pine(9.6)]],
snow: () => [[0.45, fir(7.2, 1.85, { droop: 0.7, step: 0.6, lean: -0.5 })], [0.35, fir(5.4, 1.6, { droop: 0.75, bare: 0.03 })], [0.20, pine(8.8)]],
burn: () => [[0.4, bare(7.4, { r: 0.26, kids: 2, spread: 0.6, depth: 3, twig: 0.7 })], [0.35, bare(9.2, { r: 0.22, kids: 3, spread: 0.45, depth: 2, twig: 0.9, gnarl: 0.16 })], [0.25, bare(6, { r: 0.3, snap: 1, gnarl: 0.14 })]],
swamp: () => [[0.4, bare(7.2, { r: 0.42, kids: 3, moss: 3, gnarl: 0.4, spread: 0.95, rise: 0.25, roots: 7, lean: 0.12 })], [0.35, bare(8.6, { r: 0.34, moss: 4, gnarl: 0.24, roots: 6, spread: 0.8 })], [0.25, bare(5.4, { r: 0.36, moss: 2, lean: 0.45, gnarl: 0.45, roots: 6 })]],
dead: () => [[0.4, bare(7, { r: 0.36, gnarl: 0.55, spread: 1.05, rise: 0.12, kids: 3 })], [0.35, bare(8.4, { r: 0.3, gnarl: 0.42, spread: 0.9, rise: 0.3, lean: -0.25 })], [0.25, bare(5.2, { r: 0.4, gnarl: 0.6, spread: 1.2, rise: 0, lean: 0.3 })]],
};
 
const SNAG = {
forest: ['dry', () => [[0.6, bare(5.2, { r: 0.22 })], [0.4, bare(5, { r: 0.3, snap: 1, gnarl: 0.12 })]]], snow: ['drysnow', () => [[0.6, bare(5, { r: 0.2, lean: -0.3 })], [0.4, bare(4.6, { r: 0.28, snap: 1, gnarl: 0.12 })]]],
burn: ['burn', () => [[1, bare(3.6, { r: 0.24, snap: 1, gnarl: 0.2, lean: 0.2 })]]], swamp: ['swamp', () => [[1, bare(4, { r: 0.3, moss: 2, gnarl: 0.5, lean: 0.4, roots: 6 })]]], dead: ['dead', () => [[1, bare(3.8, { r: 0.26, gnarl: 0.7, spread: 1.1, rise: 0.05 })]]],
};
const was = Arts.wood, kept = {}; Arts.wood = (loc, plain) => { if (!plain && kept[loc]) return kept[loc]; const o = kept[loc] = was(loc, plain); const make = (list, mat) => list.map(([share, solid]) => ({ share, solid, mat })); if (KINDS[loc]) o.trees = make(KINDS[loc](), matOf(loc)); if (SNAG[loc]) o.snags = make(SNAG[loc][1](), matOf(SNAG[loc][0])); return o; };
 
const bush = o => bare(1.7, { r: 0.045, kids: 5, depth: 2, spread: 1.1, rise: 0.5, gnarl: 0.3, roots: 0, twig: 1.5, seg: 5, ...o });
const YOUNG = {
forest: () => [fir(2.3, 0.95, { bare: 0.02, step: 0.24, droop: 0.3 }), fir(1.5, 0.75, { bare: 0, step: 0.2, droop: 0.25 })], snow: () => [fir(2.1, 0.8, { bare: 0.02, step: 0.26, droop: 0.65 }), fir(1.3, 0.62, { bare: 0, step: 0.2, droop: 0.6 })],
burn: () => [bush({ kids: 3, twig: 0.8 }), bare(2.2, { r: 0.11, snap: 1, gnarl: 0.2 })], swamp: () => [bush({ moss: 1 }), bare(2.4, { r: 0.12, moss: 2, gnarl: 0.5, lean: 0.4, roots: 5 })], dead: () => [bush({ gnarl: 0.6, rise: 0.2 }), bare(2.3, { r: 0.13, gnarl: 0.65, spread: 1.1, rise: 0.05 })],
}, young = {}; for (const loc in YOUNG) young[loc] = YOUNG[loc]().map(solid => ({ solid, mat: matOf(loc) }));
window.Wild = { ready, brew, young, maker, matOf, leafMat, rnd };
})();
