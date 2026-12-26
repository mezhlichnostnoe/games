// Живой мир вокруг дороги: вороны на проводах и у обочины срываются, когда подходит поезд; жар внутри боссов переливается.
// window.Life({ T, scene, train, townX, landAt, U, R, voice, mode, loc }) → { paint(dt), lava(материал) }
window.Life = g => {
  'use strict';
  const { T, scene, train, landAt, U, R } = g, { sin, cos, abs, min, max, PI, floor, ceil } = Math;

  // ---------- Ворон: веретено тела, хвост и крылья из двух перьевых полос. fold: доля крыла от плеча до кончика ----------
  function shape() {
    const pos = [], fold = [], idx = [], ring = (x, r, y = 0) => { const at = pos.length / 3; for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; pos.push(x, y + cos(a) * r, sin(a) * r * 0.86); fold.push(0); } return at; };
    const spine = [[-0.24, 0.02, -0.02], [-0.12, 0.068, -0.01], [0.04, 0.088, 0.01], [0.15, 0.062, 0.045], [0.2, 0.05, 0.075], [0.26, 0.056, 0.09], [0.31, 0.034, 0.085], [0.42, 0.004, 0.07]].map(([x, r, y]) => ring(x, r, y));
    for (let s = 0; s < spine.length - 1; s++) for (let i = 0; i < 6; i++) { const a = spine[s] + i, b = spine[s] + (i + 1) % 6, c = spine[s + 1] + i, d = spine[s + 1] + (i + 1) % 6; idx.push(a, c, b, b, c, d); }
    let at = pos.length / 3; for (const [x, y, z] of [[-0.18, 0, 0.03], [-0.18, 0, -0.03], [-0.44, -0.03, 0.085], [-0.47, -0.03, 0], [-0.44, -0.03, -0.085]]) { pos.push(x, y, z); fold.push(0); } idx.push(at, at + 2, at + 3, at, at + 3, at + 1, at + 1, at + 3, at + 4);
    for (const s of [-1, 1]) { at = pos.length / 3; for (const [x0, x1, z, f] of [[0.12, -0.10, 0.05, 0.02], [0.15, -0.14, 0.24, 0.3], [0.13, -0.17, 0.42, 0.55], [0.06, -0.20, 0.60, 0.8], [-0.04, -0.17, 0.76, 1]]) { pos.push(x0, 0.045, z * s, x1, 0.03, z * s); fold.push(f * s, f * s); } for (let i = 0; i < 4; i++) { const a = at + i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('fold', new T.Float32BufferAttribute(fold, 1)); geo.setIndex(idx); geo.computeVertexNormals(); return geo;
  }
  const FLOCKS = 4, SIZE = 5, N = FLOCKS * SIZE, geo = shape(), state = new T.InstancedBufferAttribute(new Float32Array(N * 2), 2); geo.setAttribute('state', state); state.setUsage(T.DynamicDrawUsage); // state: насколько раскрыты крылья и фаза взмаха
  const mat = new T.MeshLambertMaterial({ color: '#12151d', side: T.DoubleSide }); mat.onBeforeCompile = s => { s.uniforms.uT = U.t; s.vertexShader = 'uniform float uT; attribute float fold; attribute vec2 state;\n' + s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position; if (fold != 0.) { float w = abs(fold), sd = sign(fold), beat = sin(uT * 15. + state.y), ang = beat * .75 + .18 + w * (.35 * cos(uT * 15. + state.y)); float len = abs(position.z);
      vec3 open = vec3(position.x, position.y + sin(ang) * len, cos(ang) * len * sd), shut = vec3(position.x * .8 - w * .26, .05 - w * .055, sd * (.075 - w * .03)); transformed = mix(shut, open, state.x); }`); };
  const flock = new T.InstancedMesh(geo, mat, N); flock.frustumCulled = false; flock.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(flock);
  const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s1 = new T.Vector3(), birds = Array.from({ length: N }, (_, i) => ({ g: floor(i / SIZE), ph: R(6.28), s: R(1.35, 1.75) })), groups = Array.from({ length: FLOCKS }, () => ({ x: -1e6, up: false }));
  // Куда садится стая: провод между столбами (столбы через 30 метров, z −6.7) или земля у канавы
  function settle(k, near) {
    const f = groups[k], span = near ? floor(train.x / 30) * 30 + 15 + k * 30 - 30 : ceil((train.x + R(55, 170)) / 30) * 30 + 15; f.up = false; f.called = false; f.wire = near || R() < 0.68; f.x = f.wire ? span + R(4, 11) : span + R(5, 24); if (abs(f.x - g.townX()) < 46) f.x += 105; f.scare = R(5, 17); const z = (R() < 0.6 ? -1 : 1) * R(6, 9.5);
    birds.forEach((b, i) => { if (b.g !== k) return; const j = i % SIZE; b.fly = 0; b.t = 0; b.wait = R(0, 0.55); b.hide = near ? j > 3 - k % 3 : R() < 0.2;
      if (f.wire) { b.x = f.x + j * R(0.62, 0.95); const u = (((b.x - 15) % 30) + 30) % 30 / 30; b.z = -5.67; b.y = 7.4 - 3 * u * (1 - u) * 1.206 + 0.1; b.turn = R(-0.3, 0.3) + (R() < 0.5 ? PI / 2 : -PI / 2); }
      else { b.x = f.x + R(-1.6, 1.6); b.z = z + R(-1.4, 1.4); b.y = landAt(b.x, b.z) + 0.12; b.turn = R(6.28); } });
  }
  let shown = -1e9;
  function paint(dt) {
    const mode = g.mode(), calm = mode === 'menu'; flock.visible = mode !== 'raid' && g.day() < 0.95;
    if (!flock.visible) return; if (abs(train.x - shown) > 400 || calm !== paint.calm) { groups.forEach((_, k) => settle(k, calm)); paint.calm = calm; } shown = train.x; if (!dt) return;
    groups.forEach((f, k) => { if (train.x - f.x > 85) settle(k); if (!f.up && !calm && train.v > 2 && train.x > f.x - f.scare) { f.up = true; if (!f.called && R() < 0.7) { f.called = true; g.voice('caw', 'click'); } } });
    birds.forEach((b, i) => {
      const f = groups[b.g];
      if (f.up && (b.wait -= dt) < 0) { if (!b.t) { b.vx = train.v * R(0.35, 0.75) + R(0, 3); b.vy = R(3.4, 5.6); b.vz = (b.z > 0 ? 1 : -1) * R(2.5, 6); } b.t += dt; b.fly = min(1, b.fly + dt * 5); b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.vy = max(0.6, b.vy - dt * 1.4); b.turn = Math.atan2(-b.vz, b.vx); }
      const hop = b.fly ? 0 : max(0, sin(U.t.value * 0.7 + b.ph * 9) - 0.985) * 6, look = b.fly ? 0 : sin(U.t.value * 0.45 + b.ph) * 0.5; // сидит: крутит головой и подпрыгивает
      m.compose(v.set(b.x, b.y + hop, b.z), q.setFromEuler(e.set(0, b.turn + look, b.fly ? 0.12 : -0.1 + 0.22 * max(0, sin(U.t.value * 1.3 + b.ph * 3)), 'YXZ')), s1.setScalar(b.hide || b.y > 34 ? 0 : b.s)); flock.setMatrixAt(i, m); state.setXY(i, b.fly, b.ph);
    });
    flock.instanceMatrix.needsUpdate = true; state.needsUpdate = true;
  }

  // ---------- Жар боссов: тёмная корка с раскалёнными жилами, медленно течёт ----------
  function lava(mat) {
    if (!mat || mat.isLava) return; mat.isLava = true; const was = mat.onBeforeCompile, key = mat.customProgramCacheKey;
    mat.onBeforeCompile = (s, r) => { was.call(mat, s, r); s.uniforms.uHeatT = U.t; s.uniforms.uHeatN = U.noise; s.vertexShader = 'varying vec3 vHeat;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvHeat = position;');
      s.fragmentShader = 'varying vec3 vHeat; uniform float uHeatT; uniform sampler2D uHeatN;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `{ vec2 a = vHeat.xy * .42 + vHeat.z * vec2(.31, .17), b = vHeat.zy * 1.1 + vHeat.x * vec2(.45, .3); float n1 = texture2D(uHeatN, a + vec2(uHeatT * .012, -uHeatT * .02)).r, n2 = texture2D(uHeatN, b - vec2(0., uHeatT * .03)).g; float crust = smoothstep(.42, .72, n1 * .5 + n2 * .5), vein = 1. - smoothstep(.0, .055, abs(n1 - n2 * .5 - .25));
          outgoingLight *= mix(vec3(.10, .05, .04), vec3(1.), min(1., crust + vein)) * (.75 + .7 * crust * vein + .35 * vein); }\n#include <opaque_fragment>`); };
    mat.customProgramCacheKey = () => key.call(mat) + 'lava'; mat.needsUpdate = true;
  }
  return { paint, lava, birds, groups };
};
