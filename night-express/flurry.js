 
(function () {
'use strict';
window.Flurry = function (T, scene) {
const MAX = 1000, R = Math.random, geo = new T.BufferGeometry(), spot = new Float32Array(MAX * 3), own = new Float32Array(MAX * 2);
for (let i = 0; i < MAX; i++) { spot[i * 3] = R() * 80; spot[i * 3 + 1] = R() * 26; spot[i * 3 + 2] = R() * 66; own[i * 2] = 0.6 + R() * 0.8; own[i * 2 + 1] = R(); }
geo.setAttribute('position', new T.BufferAttribute(spot, 3)); geo.setAttribute('own', new T.BufferAttribute(own, 2));
const V3 = (x, y, z) => new T.Vector3(x, y, z), u = { go: { value: V3(0, 0, 0) }, vel: { value: V3(0, 0, 0) }, mid: { value: V3(0, 0, 0) }, t: { value: 0 }, size: { value: 0.1 }, wide: { value: 400 }, c: { value: new T.Color() }, a: { value: 1 }, blink: { value: 0 }, sway: { value: 0.7 } };
const mat = new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, fog: false,
vertexShader: `attribute vec2 own; uniform vec3 go, vel, mid; uniform float t, size, wide, blink, sway; varying vec3 bar; varying float k;
        const vec3 BOX = vec3(80., 26., 66.);
        void main() {
          vec3 p = position + go * own.x + vec3(0., 0., sin(t * 1.7 * own.x + own.y * 40.) * sway), low = mid - BOX * .5;
          p = low + mod(p - low, BOX);
          vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v;
          float far = max(.5, -v.z), one = wide * projectionMatrix[1][1] / far, r = min(size * (.55 + own.y * .9) * one, wide * .0085);
          vec2 dash = (viewMatrix * vec4(vel * own.x, 0.)).xy * one * .5; float len = min(length(dash), wide * .034);
          float thick = max(r, 1.1);
          gl_PointSize = 2. * (thick + len) + 1.;
          bar = vec3(len > .01 ? normalize(dash) : vec2(1., 0.), len) ; bar.z = len / (thick + len);
          k = min(1., r / 1.1) * smoothstep(2.5, 8., far) * (1. - smoothstep(46., 74., far)) * mix(1., .72, bar.z) * (1. - blink * (.5 + .5 * sin(t * 2.6 * own.x + own.y * 90.)));
          if (k < .02) gl_Position = vec4(2., 2., 2., 1.);
        }`,
fragmentShader: `uniform vec3 c; uniform float a; varying vec3 bar; varying float k;
        void main() {
          vec2 q = gl_PointCoord * 2. - 1.; q.y = -q.y; float fat = 1. - bar.z, along = dot(q, bar.xy), side = dot(q, vec2(-bar.y, bar.x));
          float d = length(vec2(max(0., abs(along) - bar.z), side)) / fat, m = 1. - smoothstep(.25, 1., d);
          if (m < .01) discard;
          gl_FragColor = vec4(c, m * a * k);
          #include <colorspace_fragment>
        }` });
const dots = new T.Points(geo, mat); dots.frustumCulled = false; dots.renderOrder = 3; scene.add(dots);
 
const KIND = {
snow: { c: '#eef5ff', a: 0.95, size: 0.075, wind: [-4, -4.5, 2], n: [260, 560, 1000], hard: 2.3, shut: 0.022 },
burn: { c: '#ff8a3c', a: 1, size: 0.05, wind: [-1.5, 1.8, 0], n: [160, 300, 300], hard: 1, shut: 0.03, sway: 1.2, blink: 0.6, hot: 1 },
ash: { c: '#b9aca6', a: 0.8, size: 0.085, wind: [-3.5, -2.2, 0.8], n: [0, 0, 860], hard: 1, shut: 0.012, sway: 1.6 },
swamp: { c: '#a8ff8e', a: 0.95, size: 0.07, wind: [-0.4, 0.25, 0.3], n: [90, 170, 280], hard: 1, shut: 0, sway: 2.2, blink: 1, hot: 1 },
dead: { c: '#cfa6ff', a: 0.8, size: 0.06, wind: [-2, -1.1, 1], n: [180, 360, 760], hard: 2.2, shut: 0.02, sway: 1 },
};
let was = null, at = 0, lastX = null, speed = 0;
return {
dots, KIND,
hide() { dots.visible = false; lastX = null; },
 
step(loc, gust, calm, dawn, clock, camera, high) {
const heavy = gust > 1 && !calm, w = KIND[heavy && loc === 'burn' ? 'ash' : loc]; dots.visible = !!w && dawn < 0.9; if (!dots.visible) return void (lastX = null);
const dt = Math.min(0.1, Math.max(0, clock - at)), hard = heavy ? w.hard : 1, n = calm ? Math.min(w.n[1] || 300, 300) : heavy ? w.n[2] : w.n[gust < 1 ? 0 : 1]; at = clock;
if (was !== w) { was = w; u.c.value.set(w.c); if (w.hot) u.c.value.multiplyScalar(1.7); u.size.value = w.size; u.sway.value = w.sway || 0.6; u.blink.value = w.blink || 0; mat.blending = w.hot ? T.AdditiveBlending : T.NormalBlending; }
if (geo.drawRange.count !== n) geo.setDrawRange(0, n);
const [x, y, z] = w.wind, go = u.go.value; go.x += x * hard * dt; go.y += y * (heavy && hard > 1 ? 1.3 : 1) * dt; go.z += z * hard * dt;
 
if (lastX !== null && dt > 0) { const v = (camera.position.x - lastX) / dt; if (Math.abs(v) < 60) speed += (v - speed) * Math.min(1, dt * 6); } lastX = camera.position.x;
const s = w.shut * 2; u.vel.value.set((x * hard - speed) * s, y * hard * s, z * hard * s);
u.t.value = clock; u.a.value = w.a * (1 - dawn) * (calm ? 0.55 : 1); u.wide.value = high * 0.5;
u.mid.value.set(camera.position.x + 6, Math.max(12.5, camera.position.y - 4), camera.position.z - 27);
},
};
};
})();
