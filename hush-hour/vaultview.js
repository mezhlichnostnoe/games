// Банк на экране: круглая дверь хранилища поворачивается на петле, фиолетовые завесы светятся и гаснут. Правила в vault.js.
(function () {
  'use strict';
  const T = window.THREE, PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), HINGE = [-1.05, 0.239], SWING = 2.72;
  function door(V, L) {
    const RR = window.Rich; if (!L.i) V.gates = []; if (!RR.has('bvring')) return; for (const d of V.plan.doors) if (d.round && V.plan.regOf(d.x) === L.i) {
      const g = new T.Group(), ring = new T.Mesh(RR.geo('bvring'), RR.mat()), arm = new T.Group(), leaf = new T.Mesh(RR.geo('bvleaf'), RR.mat({ HOT: 1 })); for (const m of [ring, leaf]) { m.castShadow = m.receiveShadow = true; } g.position.set(d.x, 0, d.z); arm.position.set(HINGE[0], 0, HINGE[1]); arm.add(leaf); g.add(ring, arm); V.into.add(g); V.gates.push({ d, L, g, arm, leaf, k: 0, said: false });
    }
  }
  const VEIL = { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
    vertexShader: 'attribute vec2 e;uniform vec3 a,b;uniform float flat_;varying vec2 u;varying vec3 w;varying float len;void main(){len=length(b-a);vec3 d=(b-a)/len,p=mix(a,b,e.x);u=e;if(flat_>.5)p+=vec3(-d.z,0.,d.x)*(e.y-.5)*.9;else p.y+=e.y*1.95;w=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
    fragmentShader: `varying vec2 u;varying vec3 w;varying float len;uniform float uTime,k,warn,hot,near,flat_;uniform sampler2D uVis;uniform vec2 uSize;
      void main(){float v=smoothstep(.1,.6,texture2D(uVis,w.xz/uSize).r),m=u.x*len,end=min(m,len-m),fl=1.+hot*sin(uTime*44.)*.5,c;vec3 q=vec3(1.15,.32,2.5),W=vec3(2.1,1.5,2.9),o;
        if(flat_>.5){float y=abs(u.y-.5)*2.,dash=smoothstep(.2,.32,abs(fract(m*1.3+uTime*.2)-.5));o=q*(smoothstep(.12,.05,y)*(.3*max(k,.35)+.5*dash*max(k,warn))+exp(-y*3.4)*.3*k*(1.+near)+smoothstep(.9,1.,y)*0.);}
        else{float y=u.y*1.95,r=0.,g=0.;for(int i=0;i<7;i++){float h=.16+float(i)*.27,d=abs(y-h);r+=exp(-d*d*5200.);g+=exp(-d*15.);}
          float wave=.5+.5*sin(y*9.-uTime*3.2+sin(m*3.+uTime)*.8),dust=.82+.18*sin(m*21.+uTime*2.3)*sin(m*6.-uTime*3.7),veil=(.1+.13*wave)*smoothstep(1.95,1.3,y)*(1.+.6*near),post=exp(-end*end*150.)*.9*smoothstep(1.9,1.6,y),up=smoothstep(warn*1.95-.25,warn*1.95,y);
          float on=k,pre=warn*(1.-up)*(.35+.35*sin(uTime*30.));o=(W*r*1.25*dust+q*(g*.2+veil+post))*on*fl+q*(r*.9+.1)*pre*(1.-k);}
        gl_FragColor=vec4(o*v,1.);}` };
  // posts — сюда складываются стойки, их рисует общий код лазеров.
  function veil(V, q, L, posts) {
    const U = window.Paint.U, l = Math.hypot(q.x1 - q.x0, q.z1 - q.z0), ry = Math.atan2((q.x1 - q.x0) / l, (q.z1 - q.z0) / l), geo = new T.BufferGeometry(); geo.setAttribute('e', new T.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]), 2)); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(18), 3));
    const mk = fl => { const m = new T.Mesh(geo, new T.ShaderMaterial({ ...VEIL, uniforms: { uTime: U.uTime, uVis: U.uVis, uSize: U.uSize, a: { value: new T.Vector3(q.x0, fl ? 0.05 : 0.03, q.z0) }, b: { value: new T.Vector3(q.x1, fl ? 0.05 : 0.03, q.z1) }, flat_: { value: fl }, k: { value: 0 }, warn: { value: 0 }, hot: { value: 0 }, near: { value: 0 } } })); m.frustumCulled = false; m.renderOrder = fl ? 3 : 6; m.visible = false; V.into.add(m); return m; };
    const D = { id: q.id, L, veil: true, sheet: mk(0), mark: mk(1), k: 0, hot: 0, heads: [] }; (V.veils = V.veils || []).push(D);
    if (q.T && window.Rich.has('beamhead')) { const head = () => { const m = new T.Mesh(window.Rich.geo('laserpost'), window.Rich.mat()); m.castShadow = true; m.frustumCulled = false; V.into.add(m); return m; }, go = Math.abs(q.go || q.goz) + 0.3; for (const [x, z] of [[q.x0, q.z0], [q.x1, q.z1]]) posts.push({ k: 'beamrail', x: x + (q.go || 0) / 2, z: z + (q.goz || 0) / 2, a: q.go ? 0 : 1, sx: go }); D.heads.push(head(), head()); D.heads[0].rotation.y = ry; D.heads[1].rotation.y = ry + PI; return; }
    posts.push({ k: 'laserpost', x: q.x0, z: q.z0, ry }, { k: 'laserpost', x: q.x1, z: q.z1, ry: ry + PI });
  }
  function tick(V, dt) {
    const s = V.sim, p = s.p, play = V.mode === 'play', e = r => 1 - Math.exp(-r * dt); for (const D of V.veils || []) {
      const q = s.lasers.find(o => o.id === D.id); if (!q) continue; const seen = D.L.i === V.act && D.L.rev > 0.25, pow = play && seen && s.beamOn(q) && !(q.rest > 0 && q.rest < 5); D.k += ((pow && q.live ? 1 : 0) - D.k) * e(q.live ? 16 : 10); D.hot += ((q.rest > 5 ? 1 : 0) - D.hot) * e(9); const near = clamp(1.6 - s.far(q, p.x, p.z), 0, 1);
      for (const m of [D.sheet, D.mark]) { m.visible = seen && (pow || D.k > 0.01); const u = m.material.uniforms; u.k.value = D.k; u.warn.value = pow ? q.rise : 0; u.hot.value = D.hot; u.near.value = near; if (q.T) { u.a.value.x = q.x0; u.a.value.z = q.z0; u.b.value.x = q.x1; u.b.value.z = q.z1; } } for (const [i, h] of D.heads.entries()) h.position.set(i ? q.x1 : q.x0, 0, i ? q.z1 : q.z0);
    }
    for (const G of V.gates || []) {
      const d = s.plan.doors.find(o => o.id === G.d.id); if (!d) continue; const k = clamp(d.open || 0, 0, 1), u = k * k * (3 - 2 * k); G.arm.rotation.y = -SWING * u; G.g.position.x = d.x + (k > 0 && k < 0.16 ? Math.sin(V.t * 70) * 0.006 : 0);
      const act = p.act && ['crack', 'vault'].includes(p.act.goal.kind); G.leaf.material.userData.u.uHot.value += ((V.vaultHot && !s.vault.open ? 0.1 + 0.06 * Math.sin(V.t * 5) : 0) - G.leaf.material.userData.u.uHot.value) * e(9); if (act && Math.random() < dt * 5) V.burst(d.x + (Math.random() - 0.5), 1.04 + (Math.random() - 0.5), d.z + 0.5, 1, 0xffe08a, 0.6, 0.02, 0.8, 0.4);
      if (k > 0.1 && k < 0.9 && Math.random() < dt * 22) V.burst(d.x + (Math.random() - 0.5) * 1.6, 0.4 + Math.random() * 1.3, d.z - 0.3, 1, 0xffc94a, 0.9, 0.035, 1.2, 0.9); // золотой свет из щели
    }
  }
  const reset = V => { for (const D of V.veils || []) { D.k = 0; D.hot = 0; } for (const G of V.gates || []) G.arm.rotation.y = 0; };
  window.VaultView = { door, veil, tick, reset };
})();
