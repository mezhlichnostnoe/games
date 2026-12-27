 
 
(root => {
'use strict';
const BITS = 12, SIZE = 1 << BITS, LOW = 1 << 23, STREAMS = 20;
function table(freq) { const cum = new Uint16Array(256), sym = new Uint8Array(SIZE); let c = 0; for (let s = 0; s < 256; s++) { cum[s] = c; if (freq[s]) sym.fill(s, c, c + freq[s]); c += freq[s]; } return { freq, cum, sym }; }
 
const fold = (x, y, z) => { const k = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; let u = x / k, v = y / k; if (z < 0) { const p = u; u = (1 - Math.abs(v)) * (p < 0 ? -1 : 1); v = (1 - Math.abs(p)) * (v < 0 ? -1 : 1); } return [Math.round((u + 1) * 127), Math.round((v + 1) * 127)]; };
function unfold(a, b, out, o) { let x = a / 127 - 1, y = b / 127 - 1; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const p = x; x = (1 - Math.abs(y)) * (p < 0 ? -1 : 1); y = (1 - Math.abs(p)) * (y < 0 ? -1 : 1); } const k = 1 / Math.sqrt(x * x + y * y + z * z); out[o] = x * k; out[o + 1] = y * k; out[o + 2] = z * k; }
const flat = (P, a, b, c) => { const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2], ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az, vx = P[c * 3] - ax, vy = P[c * 3 + 1] - ay, vz = P[c * 3 + 2] - az; return fold(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx); };
 
function lay(P, U, wa, wb, wc, va, vb, side, out) {
const abx = P[wb * 3] - P[wa * 3], aby = P[wb * 3 + 1] - P[wa * 3 + 1], abz = P[wb * 3 + 2] - P[wa * 3 + 2], acx = P[wc * 3] - P[wa * 3], acy = P[wc * 3 + 1] - P[wa * 3 + 1], acz = P[wc * 3 + 2] - P[wa * 3 + 2];
const l = abx * abx + aby * aby + abz * abz; if (!l) { out[0] = U[va * 2]; out[1] = U[va * 2 + 1]; return; }
const t = (abx * acx + aby * acy + abz * acz) / l, h = Math.sqrt(Math.max(0, (acx * acx + acy * acy + acz * acz) / l - t * t)) * side, du = U[vb * 2] - U[va * 2], dv = U[vb * 2 + 1] - U[va * 2 + 1];
out[0] = Math.round(U[va * 2] + t * du - h * dv); out[1] = Math.round(U[va * 2 + 1] + t * dv + h * du);
}
const reader = (u8, from) => { const r = { at: from, vary() { let v = 0, s = 0, b; do { b = u8[r.at++]; v += (b & 127) * 2 ** s; s += 7; } while (b > 127); return v; }, freq() { const f = new Uint16Array(256); let s = -1; for (let k = r.vary(); k; k--) { s += r.vary() + 1; f[s] = r.vary(); } return f; } }; return r; };
const bytes = s => { const a = atob(s), u8 = new Uint8Array(a.length); for (let i = 0; i < a.length; i++) u8[i] = a.charCodeAt(i); return u8; };
function Unpack(u8, d, common) {
const R = reader(u8, 0), vary = R.vary; let at = 0;
const S = [], N = vary(), W = vary(), side = u8[R.at++] - 1;
for (let i = 0; i < STREAMS; i++) {
const n = vary(); if (!n) { S.push(null); continue; } const kind = u8[R.at++];
if (kind === 255) { S.push(u8.subarray(R.at, R.at + n)); R.at += n; continue; }  
const T = kind ? common[i * 4 + kind - 1] : table(R.freq()), len = vary(); at = R.at; const out = new Uint8Array(n), F = T.freq, C = T.cum, Y = T.sym; let p = at, x = u8[p] << 24 | u8[p + 1] << 16 | u8[p + 2] << 8 | u8[p + 3]; p += 4;
for (let k = 0; k < n; k++) { const m = x & SIZE - 1, s = Y[m]; out[k] = s; x = F[s] * (x >>> BITS) + m - C[s]; while (x < LOW) x = x << 8 | u8[p++]; }
R.at += len; S.push(out);
}
const [ops, code, far, pl, ph, ql, qh, vari, flag, norm, ul, uh, vl, vh, kin, bon, wei, pol, poh, tip] = S; let io = 0, ic = 0, ifar = 0, ip = 0, iq = 0, iv = 0, ifl = 0, inn = 0, iu = 0, iw = 0, ik = 0, ib = 0;
const un = z => z >>> 1 ^ -(z & 1), tris = (d.solid + d.glow) / 3, rig = !!d.bones, idx = new (N > 65535 ? Uint32Array : Uint16Array)(tris * 3);
const P = new Int32Array(W * 3), last = new Int32Array(W).fill(-1), prev = new Int32Array(N), own = new Int32Array(N), M = new Uint8Array(N * 2), U = new Int32Array(N * 2), K = d.kinds ? new Uint8Array(N) : null, WB = rig ? new Uint8Array(W * 4) : null, WW = rig ? new Uint8Array(W * 4) : null;
let nw = 0, nv = 0, lx = 0, ly = 0, lz = 0, lu = 0, lt = 0, lk = 0, o = 0; const near = new Int32Array(32), two = [0, 0]; near.fill(-1);
const touch = w => { let i = 0; while (i < 31 && near[i] !== w) i++; for (; i; i--) near[i] = near[i - 1]; near[0] = w; };
const skin = (w, from) => { if (!rig) return; for (let j = 0; j < 4; j++) { WB[w * 4 + j] = bon[ib] + (from < 0 ? 0 : WB[from * 4 + j]); WW[w * 4 + j] = wei[ib++] + (from < 0 ? 0 : WW[from * 4 + j]); } };
 
const point = (a, b, c) => {
const k = code[ic++]; let w;
if (!k) { w = nw++; if (a >= 0) { for (let j = 0; j < 3; j++) { P[w * 3 + j] = P[a * 3 + j] + P[b * 3 + j] - P[c * 3 + j] + un(pl[ip] | ph[ip] << 8); ip++; } skin(w, a); } else { for (let j = 0; j < 3; j++) { P[w * 3 + j] = (nw > 1 ? P[(w - 1) * 3 + j] : 0) + un(ql[iq] | qh[iq] << 8); iq++; } skin(w, w - 1); } }
else if (k < 33) w = near[k - 1]; else { let v = 0, s = 0, q; do { q = far[ifar++]; v |= (q & 127) << s; s += 7; } while (q > 127); w = nw - 1 - v; }
touch(w); return w;
};
 
const corner = (w, ref, wa, wb, wc, va, vb) => {
const k = vari[iv++]; if (!k) return ref >= 0 ? ref : last[w]; if (k > 1) { let v = last[w]; for (let i = k - 2; i; i--) v = prev[v]; return v; }
const v = nv++, f = flag[ifl++], from = ref >= 0 ? ref : last[w]; own[v] = w; prev[v] = last[w]; last[w] = v;
if (f & 1) { M[v * 2] = M[from * 2]; M[v * 2 + 1] = M[from * 2 + 1]; } else { const q = flat(P, wa, wb, wc); M[v * 2] = q[0] + norm[inn++]; M[v * 2 + 1] = q[1] + norm[inn++]; }
if (f & 2) { U[v * 2] = U[from * 2]; U[v * 2 + 1] = U[from * 2 + 1]; }
else if (vb >= 0) { lay(P, U, wa, wb, wc, va, vb, side, two); U[v * 2] = two[0] + un(ul[iu] | uh[iu] << 8); iu++; U[v * 2 + 1] = two[1] + un(ul[iu] | uh[iu] << 8); iu++; }
else { U[v * 2] = lu + un(vl[iw] | vh[iw] << 8); iw++; U[v * 2 + 1] = lt + un(vl[iw] | vh[iw] << 8); iw++; }
lu = U[v * 2]; lt = U[v * 2 + 1]; if (K) { if (!(f & 4)) lk = kin[ik++]; else if (f & 8) lk = K[from]; K[v] = lk; } return v;
};
const st = []; let left = d.solid / 3;  
for (let t = 0; t < tris; t++) {
if (t === left) st.length = 0;
let wa, wb, wc, ra = -1, rb = -1, far3 = -1, hit = false;
if (st.length) { let k; do { k = ops[io++]; st.length -= k * 6; } while (k === 255); if (st.length) { hit = true; const e = st.length - 6; wa = st[e + 1]; wb = st[e]; far3 = st[e + 2]; ra = st[e + 4]; rb = st[e + 3]; st.length = e; } }
if (hit) wc = point(wa, wb, far3); else { wa = point(-1); wb = point(-1); wc = point(-1); }
const va = corner(wa, ra, wa, wb, wc, -1, -1), vb = corner(wb, rb, wa, wb, wc, -1, -1), vc = corner(wc, -1, wa, wb, wc, va, vb);
idx[o++] = va; idx[o++] = vb; idx[o++] = vc;
if (!hit) st.push(wa, wb, wc, va, vb, vc); st.push(wc, wa, wb, vc, va, vb, wb, wc, wa, vb, vc, va);
}
const pos = new Float32Array(N * 3), nor = new Int8Array(N * 4), two3 = [0, 0, 0], r = { n: N, pos, nor, tex: U, idx, kinds: K, oct: M }, [x0, y0, z0] = d.lo, q = d.step;
for (let v = 0; v < N; v++) { const w = own[v] * 3; pos[v * 3] = x0 + P[w] * q; pos[v * 3 + 1] = y0 + P[w + 1] * q; pos[v * 3 + 2] = z0 + P[w + 2] * q; unfold(M[v * 2], M[v * 2 + 1], two3, 0); nor[v * 4] = Math.round(two3[0] * 127); nor[v * 4 + 1] = Math.round(two3[1] * 127); nor[v * 4 + 2] = Math.round(two3[2] * 127); }
if (rig) {
r.si = new Uint8Array(N * 4); r.sw = new Uint8Array(N * 4); for (let v = 0; v < N; v++) for (let j = 0; j < 4; j++) { r.si[v * 4 + j] = WB[own[v] * 4 + j]; r.sw[v * 4 + j] = WW[own[v] * 4 + j]; }
const wide = d.bones.length * 12, p = r.poses = new Uint16Array(d.rows * wide); let k = 0; for (let c = 0; c < wide; c++) for (let y = 0, was = 0; y < d.rows; y++) { was = was + un(pol[k] | poh[k] << 8 | (tip ? tip[k] : 0) << 16) & 65535; p[y * wide + c] = was; k++; }
}
return r;
}
Unpack.tables = list => list.map(s => (s ? table(reader(bytes(s), 0).freq()) : null)); Unpack.bytes = bytes;
Object.assign(Unpack, { table, fold, unfold, flat, lay, BITS, SIZE, LOW, STREAMS });
root.Unpack = Unpack; if (typeof module !== 'undefined') module.exports = Unpack;
})(typeof window !== 'undefined' ? window : globalThis);
