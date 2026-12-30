// Робот-патруль на экране: корпус катится и покачивается, голова ищет, лицо светится на козырьке, на полу лежит луч его взгляда.
(function () {
  'use strict';
  const T = window.THREE, PI = Math.PI, U = window.Paint.U, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), damp = (k, dt) => 1 - Math.exp(-k * dt), S = 1.22;
  // Лицо: два глаза. mood 0 спокоен, 1 тревога; see — насколько уже заметил; nap — спит; up — включается.
  const FACE = { vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 u;uniform float uTime,see,hot,nap,up,look,dim;float box(vec2 p,vec2 s,float r){vec2 d=abs(p)-s+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
      void main(){vec2 p=(u-.5)*vec2(2.6,1.);float t=uTime,bl=smoothstep(.06,.0,abs(fract(t*.23)-.5)*1.4),y=mix(1.,.08,bl*(1.-hot));vec3 c=mix(vec3(.25,1.05,1.35),vec3(1.5,1.,.18),smoothstep(.05,.6,see));c=mix(c,vec3(1.8,.14,.1),hot);float a=0.;
        for(int i=0;i<2;i++){float s=i==0?-1.:1.;vec2 q=p-vec2(s*.44+look*.16,.02);
          if(nap>.5)a=max(a,smoothstep(.03,.0,box(q-vec2(0.,-.08),vec2(.17,.035),.03))*.55);
          else if(up>.5){float r=length(q);a=max(a,smoothstep(.05,.0,abs(r-.17))*step(.35,fract(atan(q.x,q.y)/6.283+t*1.6)));}
          else{vec2 h=vec2(.15+.03*see,mix(.23,.27,see)*y);float e=box(q,h,.1*min(1.,h.y*6.));a=max(a,smoothstep(.035,-.01,e));if(hot>.5){float cut=q.y+s*q.x*.75-.1;a*=1.-step(.0,cut)*step(abs(q.x),.24);}else a*=1.-.55*smoothstep(.06,.03,length(q-vec2(-.05,.09*y)))*step(.2,y);}}
        if(nap<.5&&up<.5&&hot<.5&&see<.1){float m=abs(length((p-vec2(look*.16,-.14))*vec2(1.,1.1))-.15);a=max(a,smoothstep(.03,.0,m)*step(p.y,-.2)*.8);}
        a*=.86+.14*sin(u.y*150.);float glow=exp(-dot(p*vec2(.8,1.3),p*vec2(.8,1.3))*2.2)*.12*(1.-nap);gl_FragColor=vec4((c*(a*1.35+glow))*dim,1.);if(a+glow<.02)discard;}` };
  function build(V, L) {
    V.bots = V.bots || []; for (const q of V.house.bots || []) {
      const agv = V.house.id === 'depot', names = agv ? ['c_agv', 'c_agvh'] : ['r_body', 'r_head']; if (V.plan.regOf(q.route[0][0]) !== L.i || !window.Rich.has(names[0])) continue; const RR = window.Rich, g = new T.Group(), body = new T.Group(), head = new T.Group(), part = (k, to) => { const m = new T.Mesh(RR.geo(k), RR.mat()); m.castShadow = true; to.add(m); return m; };
      part(names[0], body); part(names[1], head); if (agv) head.position.set(0, 0.75, 0.24); else head.position.y = 0.72; const n = 14, P = [], uv = [], I = []; for (let j = 0; j <= 5; j++) for (let i = 0; i <= n; i++) { const a = (i / n - 0.5) * 1.86, v = j / 5, r = 0.262 - 0.05 * ((v - 0.45) * 2) ** 2 * 0.55 + 0.026; P.push(Math.sin(a) * r * 1.075, 0.1 + v * 0.17, Math.cos(a) * r); uv.push(i / n, v); if (i < n && j < 5) { const k = j * (n + 1) + i; I.push(k, k + 1, k + n + 2, k, k + n + 2, k + n + 1); } }
      const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); fg.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); fg.setIndex(I); const face = new T.Mesh(fg, new T.ShaderMaterial({ ...FACE, uniforms: { uTime: U.uTime, see: { value: 0 }, hot: { value: 0 }, nap: { value: 0 }, up: { value: 0 }, look: { value: 0 }, dim: { value: 1 } } })); head.add(face);
      const lamp = new T.Mesh(new T.LatheGeometry([[0.048, 0], [0.048, 0.045], [0.038, 0.08], [0.016, 0.098], [0, 0.1]].map(p => new T.Vector2(p[0], p[1])), 22), new T.MeshBasicMaterial({ color: 0x2a6a80 })); lamp.position.set(0, 0.46, -0.02); head.add(lamp); const btn = new T.Mesh(new T.CircleGeometry(0.075, 24), new T.MeshBasicMaterial({ color: new T.Color(1.4, 0.25, 0.18), transparent: true, opacity: 0, depthWrite: false })); btn.position.set(0, 0.42, -0.325); btn.rotation.y = PI; body.add(btn);
      body.add(head); body.scale.setScalar(S); g.add(body); V.into.add(g); const fan = window.Lux.fan(V, 0), pool = new T.Mesh(new T.PlaneGeometry(1.7, 1.7).rotateX(-PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Vector3() } }, vertexShader: 'varying vec2 u;void main(){u=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform vec3 c;void main(){float d=length(u)*2.;gl_FragColor=vec4(c*pow(max(0.,1.-d),2.),1.);}' })); pool.renderOrder = 3; V.into.add(pool);
      V.bots.push({ id: q.id, L, g, body, head, face, lamp, btn, fan, pool, k: 0, lean: 0, y: 0, dx: L.q.dx });
    }
  }
  function tick(V, dt) {
    const s = V.sim, t = V.t, P = s.plan; for (const B of V.bots || []) {
      const q = s.cams.find(o => o.id === B.id); if (!q) continue; const live = s.live(q) && !(q.boot > 0), hot = q.warn > 0 || q.howl > 0 ? 1 : 0, u = B.face.material.uniforms, vis = V.visF[P.cell(q.x, q.z)] / 255; B.g.position.set(q.x, 0, q.z); B.g.rotation.y = q.ang;
      const near = V.mode === 'play' ? 1 : 0, shown = vis > 0.12 || P.roomAt(q.x, q.z) === P.roomAt(s.p.x, s.p.z) || V.open === false; B.g.visible = V.mode === 'menu' ? true : shown || V.reveal < 0.2;
      B.lean += ((q.moving ? 0.07 : 0) - B.lean) * damp(5, dt); B.body.rotation.x = B.lean + (hot ? Math.sin(t * 34) * 0.012 : 0); B.y += ((live ? 0 : -0.02) - B.y) * damp(4, dt); B.body.position.y = B.y + (q.moving ? Math.abs(Math.sin(q.roll * 9)) * 0.008 : 0);
      const wob = live && !hot ? Math.sin(t * 0.9) * 0.16 : 0; B.head.rotation.y += (wob - B.head.rotation.y) * damp(6, dt); B.head.rotation.x += ((live ? hot ? -0.02 : -0.14 : 0.34) - B.head.rotation.x) * damp(5, dt); B.head.rotation.z = q.held ? Math.sin(t * 40) * 0.02 : 0;
      u.see.value += (clamp(q.see * 1.6, 0, 1) - u.see.value) * damp(12, dt); u.hot.value = hot; u.nap.value = !live && !(q.boot > 0) ? 1 : 0; u.up.value = q.boot > 0 ? 1 : 0; u.look.value = clamp(wob * 3, -1, 1); u.dim.value = 1; const e = u.see.value, on = Math.sin(t * 24) > 0, c = B.lamp.material.color; if (!live) c.setRGB(0.05, 0.07, 0.1); else if (hot) c.setRGB(on ? 4.5 : 0.3, 0.1, 0.08); else c.setRGB(0.1 + 2.6 * e, 0.8 + 0.9 * e, 1.5 - 1.3 * e);
      const w = B.pool.material.uniforms.c.value; B.pool.position.set(q.x + Math.sin(q.ang) * 0.25, 0.04, q.z + Math.cos(q.ang) * 0.25); B.pool.visible = B.g.visible; const k = live ? hot ? on ? 0.5 : 0.12 : 0.22 : 0.02; w.set(k * (hot ? 2 : 0.2 + e), k * (hot ? 0.15 : 0.9), k * (hot ? 0.1 : 1.2 * (1 - e)));
      const can = near && live && P.regOf(s.p.x) === B.L.i && Math.hypot(s.p.x - q.x, s.p.z - q.z) < 2.6 && Math.abs(window.turnTo(Math.atan2(s.p.x - q.x, s.p.z - q.z), q.ang)) > 1.5; B.btn.material.opacity += ((can ? 0.45 + 0.4 * Math.sin(t * 7) : 0) - B.btn.material.opacity) * damp(9, dt); B.btn.visible = B.btn.material.opacity > 0.02;
      const show = near && live && B.g.visible && B.L.i === V.act && B.L.rev > 0.3 ? 1 : 0; B.k += (show - B.k) * damp(8, dt); B.fan.visible = B.k > 0.01; if (!B.fan.visible) continue; const f = B.fan.material.uniforms; f.al.value = B.k; f.r.value = q.r; f.hot.value = hot || clamp(q.see * 0.8, 0, 0.8); const h = hot ? 1 : clamp(q.see * 1.5, 0, 1); f.col.value.set(0.35 + 1.5 * h, 1 - 0.65 * h, 1.2 - 1.05 * h); window.Lux.sweep(B.fan, P, q, 0.5, 0.9);
    }
  }
  window.Robot = { build, tick };
})();
