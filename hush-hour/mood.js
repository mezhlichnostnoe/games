// Своя ночь у каждого дома: цвет луны и тумана, какие деревья, снег, что летит в воздухе. Дом рокера — образец, у него всё по умолчанию.
(function () {
  'use strict';
  const T = window.THREE, U = window.Paint.U;
  // Краски листвы — множители к зелёной картинке ветки. pines — доля ёлок, palm — пальмы вместо деревьев.
  const near = (a, b, r) => a + (b - a) * r();
  const M = {
    rock: {},
    pond: { fog: [0.06, 0.12, 0.19], mist: 0.66, leaf: r => [0.9 + r() * 0.5, 1, 0.75], air: ['fire', 90, [0.75, 1, 0.35]] },
    garage: { fog: [0.12, 0.09, 0.17], lamp: [0.55, 0.36, 0.2], moon: 0xb9c0f0, sky: 0x6a70a8, leaf: (r, h, i) => (i % 3 === 0 ? [near(8, 10.5, r), near(1.15, 1.45, r), 0.55] : i % 3 === 1 ? [near(7, 8.6, r), near(0.62, 0.85, r), 0.5] : [near(4.4, 6.2, r), near(1.2, 1.4, r), 0.6]), bush: r => [near(2.2, 4.2, r), near(0.95, 1.1, r), 0.6], grass: [1.75, 1, 0.62], ground: [1.22, 1, 0.78], litter: 3, air: ['leaf', 90, [0.95, 0.42, 0.1], [0.85, 0.2, 0.06]] },
    keeper: { fog: [0.10, 0.10, 0.20], lamp: [0.5, 0.4, 0.36], moon: 0xc4c6ff, leaf: (r, h, i) => (i % 3 === 2 ? [near(1, 1.4, r), 1.05, 0.8] : [near(8.8, 10.6, r), near(1.3, 1.75, r), near(6.2, 8.2, r)]), grass: [0.95, 1.08, 0.72], litter: 0.3, air: ['petal', 90, [1, 0.72, 0.84], [1, 0.9, 0.94]] },
    owl: { fog: [0.045, 0.1, 0.24], mist: 0.8, power: 2.3, moon: 0x9fbcff, sky: 0x4a6cc0, pines: 1, leaf: r => [0.7, 0.86 + r() * 0.12, 0.95], grass: [0.72, 0.95, 0.95], ground: [0.8, 0.96, 1.05], air: ['fire', 60, [0.4, 0.9, 1]] },
    chef: { fog: [0.13, 0.075, 0.14], lamp: [0.56, 0.36, 0.24], moon: 0xc6bdf0, sky: 0x6c66a4, leaf: (r, h, i) => (i % 7 === 5 ? [near(5, 7.6, r), near(0.7, 1, r), 0.5] : [near(6.4, 8.8, r), near(0.26, 0.42, r), near(0.55, 0.85, r)]), bush: r => [near(1, 2.4, r), 0.95, 0.65], grass: [1.2, 1, 0.66], ground: [1.1, 0.98, 0.86], litter: 2.4, air: ['leaf', 70, [0.85, 0.13, 0.07], [0.9, 0.34, 0.08]] },
    coach: { fog: [0.05, 0.14, 0.17], mist: 0.5, moon: 0xb4dcff, sky: 0x5c8cc0, leaf: r => [near(2, 2.9, r), near(1.2, 1.4, r), 0.55], grass: [0.9, 1.18, 0.7], ground: [0.95, 1.12, 0.9], air: ['fire', 50, [0.6, 1, 0.8]] },
    prepper: { fog: [0.075, 0.135, 0.105], mist: 0.9, power: 2.1, lamp: [0.5, 0.42, 0.24], moon: 0xb6d8c6, sky: 0x557f78, pines: 1, leaf: r => [0.85, 0.9 + r() * 0.12, 0.7], bush: r => [near(1, 1.8, r), 0.86, 0.6], grass: [1.1, 0.95, 0.6], ground: [1.02, 0.98, 0.78], air: ['fire', 40, [0.8, 1, 0.4]] },
    streamer: { fog: [0.17, 0.07, 0.24], mist: 0.56, lamp: [0.55, 0.34, 0.42], moon: 0xd0b8ff, sky: 0x7a62c4, palm: true, litter: 0.2, leaf: r => [1, 1.02, 0.85], bush: (r, h, i) => [near(1, 1.5, r), 1, 1], grass: [0.82, 1.06, 0.86], ground: [0.96, 1.02, 0.98], air: ['fire', 70, [1, 0.45, 0.95]] },
    clocker: { fog: [0.12, 0.155, 0.27], mist: 0.5, lamp: [0.5, 0.4, 0.3], moon: 0xc2d6ff, sky: 0x6a86c8, snow: 1, pines: 0.75, leaf: r => [near(1, 1.3, r), near(0.85, 1, r), near(1.2, 1.6, r)], bush: r => [near(1, 1.6, r), 0.95, 1.2], grass: [1.5, 1, 1.5], ivy: false, litter: 0, air: ['snow', 900, [0.8, 0.88, 1]] },
    magician: { fog: [0.14, 0.07, 0.27], mist: 0.72, lamp: [0.5, 0.36, 0.44], moon: 0xc4b0ff, sky: 0x6e58c0, leaf: (r, h, i) => (i % 3 === 0 ? [near(8.6, 10.5, r), near(0.6, 0.85, r), near(6.2, 8, r)] : i % 3 === 1 ? [near(6, 7.4, r), near(0.45, 0.65, r), near(8, 9.6, r)] : [near(4.2, 5.2, r), near(0.55, 0.7, r), near(7.4, 9, r)]), bush: r => [near(2, 4, r), 0.75, near(3, 6, r)], grass: [0.85, 0.92, 1.35], ground: [0.92, 0.94, 1.15], litter: 0.4, air: ['star', 120, [0.85, 0.6, 1], [0.5, 0.75, 1]] },
    mansion: { fog: [0.085, 0.115, 0.2], mist: 0.8, moon: 0xcddcff, sky: 0x6a80b8, pines: 0.35, leaf: r => [0.75, 0.92 + r() * 0.12, 0.8], bush: r => [0.8, 0.98, 0.78], grass: [0.76, 1.04, 0.74], ground: [0.88, 1.06, 0.92], air: ['fire', 40, [1, 0.85, 0.5]] },
    office: { fog: [0.09, 0.12, 0.27], mist: 0.5, lamp: [0.52, 0.52, 0.58], moon: 0xc4d6ff, sky: 0x5f7ac8, leaf: r => [near(0.8, 1.1, r), near(1, 1.2, r), 0.9], ground: [1, 1, 1.05], litter: 0, ivy: false },
    bank: { fog: [0.12, 0.12, 0.24], mist: 0.5, lamp: [0.6, 0.48, 0.34], moon: 0xcfd6ff, sky: 0x6f7cc4, leaf: r => [near(0.9, 1.2, r), near(1, 1.2, r), 0.8], ground: [1.04, 1.01, 0.97], litter: 0, ivy: false },
    depot: { fog: [0.13, 0.115, 0.22], mist: 0.5, lamp: [0.58, 0.44, 0.3], moon: 0xcfd2ff, sky: 0x747cc0, leaf: r => [near(4.4, 6.2, r), near(1.1, 1.35, r), 0.6], ground: [1.06, 1, 0.94], litter: 0, ivy: false },
    museum: { fog: [0.1, 0.12, 0.25], mist: 0.5, lamp: [0.56, 0.5, 0.52], moon: 0xc8d4ff, sky: 0x6a80c4, leaf: r => [near(0.85, 1.1, r), near(1, 1.2, r), 0.85], ground: [1, 1, 1.03], litter: 0, ivy: false },
    tech: { fog: [0.085, 0.12, 0.27], mist: 0.45, lamp: [0.42, 0.5, 0.62], moon: 0xc2d2ff, sky: 0x5f7cc8, leaf: r => [near(0.85, 1.1, r), near(1, 1.2, r), 0.85], ground: [0.96, 1, 1.08], litter: 0, ivy: false },
    jewel: { fog: [0.1, 0.115, 0.23], mist: 0.45, lamp: [0.55, 0.42, 0.28], moon: 0xc6cfff, sky: 0x6c7ac0, leaf: r => [near(1.2, 2, r), near(1, 1.15, r), 0.7], ground: [1.06, 1, 0.96], litter: 0, ivy: false },
  };
  const of = h => (h && M[h.id]) || M.rock;
  // Общие значения для материалов: снег и насколько листва держит свой цвет под луной.
  function bind(h) { const m = of(h); U.uSnow.value = m.snow || 0; U.uHue.value = m.leaf ? 1 : 0; }
  // То, что летит в воздухе. Точки живут в коробке вокруг камеры и переходят с края на край, поэтому их хватает на весь двор.
  function air(h, look) {
    const A = of(h).air; if (!A) return null; const [kind, n, c0, c1 = c0] = A, r = window.Flora.rand(41), p = new Float32Array(n * 3), s = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p.set([r(), r(), r()], i * 3); s.set([r(), r(), r()], i * 3); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('rnd', new T.BufferAttribute(s, 3)); const glow = kind === 'fire' || kind === 'star', K = { leaf: 0, petal: 1, snow: 2, fire: 3, star: 4 }[kind];
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: glow ? T.AdditiveBlending : T.NormalBlending, defines: { K }, uniforms: { uTime: U.uTime, uLamp: U.uLamp, uSize: U.uSize, uBox: U.uBox, uIn: { value: 0 }, look: { value: look }, c0: { value: new T.Vector3(...c0) }, c1: { value: new T.Vector3(...c1) }, px: { value: 720 } },
      vertexShader: `attribute vec3 rnd;uniform float uTime,px,uIn;uniform vec3 look;uniform vec4 uBox;uniform vec2 uSize;uniform sampler2D uLamp;varying vec3 vR;varying float a;varying vec3 vL;
        void main(){vec3 B=vec3(32.,K>2?2.4:9.,26.),v=K==2?vec3(.35,-1.05,.1):K==0?vec3(.55,-.72,.12):K==1?vec3(.4,-.5,.1):vec3(.06,.05,.03);v*=.7+.6*rnd.x;vec3 p=position*B+v*uTime;p.xz+=vec2(sin(uTime*(.6+rnd.y)+rnd.z*40.),cos(uTime*(.5+rnd.x*.8)+rnd.y*40.))*(K==2?.22:K>2?.8:.45);
          vec3 o=look-vec3(B.x*.5,0.,B.z*.62);p.xz=o.xz+mod(p.xz-o.xz,B.xz);p.y=mod(p.y,B.y)+(K>2?.15:0.);vec2 e=smoothstep(vec2(0.),vec2(2.5),p.xz-o.xz)*smoothstep(vec2(0.),vec2(2.5),o.xz+B.xz-p.xz);a=e.x*e.y*smoothstep(0.,.25,p.y)*smoothstep(B.y,B.y-.8,p.y);
          vec2 w=max(uBox.xy-p.xz,p.xz-uBox.zw);if(max(w.x,w.y)<.3)a*=K>2?0.:1.-uIn;vec3 gp=cameraPosition+(p-cameraPosition)*(cameraPosition.y/max(.5,cameraPosition.y-p.y));vec2 gw=max(uBox.xy-gp.xz,gp.xz-uBox.zw);if(max(gw.x,gw.y)<.2)a*=1.-uIn;if(K>2)a*=pow(.5+.5*sin(uTime*(.7+rnd.x)+rnd.y*30.),2.);vL=texture2D(uLamp,p.xz/uSize).rgb*step(0.,p.x)*step(0.,p.z);vR=vec3(rnd.y,rnd.z,uTime*(1.2+rnd.x*2.)+rnd.z*30.);
          vec4 q=viewMatrix*vec4(p,1.);gl_PointSize=(K==0?.20:K==1?.12:K==2?.075:K==4?.17:.16)*(.75+.5*rnd.z)*px*1.64/-q.z;gl_Position=projectionMatrix*q;}`,
      fragmentShader: `uniform vec3 c0,c1;varying vec3 vR;varying float a;varying vec3 vL;void main(){vec2 u=gl_PointCoord-.5;float k;vec3 c=mix(c0,c1,step(.5,vR.x));
          if(K<2){float t=vR.z,f=.35+.65*abs(cos(t*.7));u=mat2(cos(t),-sin(t),sin(t),cos(t))*u;u.x/=f;float w=K==0?.24*sin(3.14*clamp(u.y+.5,0.,1.)):.3*sin(3.14*clamp(u.y+.5,0.,1.));k=smoothstep(w,w-.06,abs(u.x))*step(abs(u.y),.48);c*=(.34+.3*f+.18*step(0.,u.x))*(K==0?vec3(1.):vec3(.72,.76,.95));c+=c*vL*.7;if(K==0)c*=1.-.35*smoothstep(.03,.0,abs(u.x));}
          else if(K==2){k=smoothstep(.5,.12,length(u))*.85;c=c*.72+c*vL*.5;}
          else if(K==3){float d=length(u);k=smoothstep(.5,.0,d)*.35+smoothstep(.14,.04,d);c*=1.5;}
          else{vec2 q=abs(u);k=smoothstep(.5,.0,length(u))*.22+smoothstep(.02,.0,min(q.x,q.y))*smoothstep(.45,.05,max(q.x,q.y))+smoothstep(.1,.03,length(u));c*=1.5;}
          k*=a;if(k<.01)discard;gl_FragColor=vec4(c,1.)*k;if(K<3)gl_FragColor=vec4(c,k);}` });
    const o = new T.Points(g, m); o.frustumCulled = false; o.renderOrder = 6; return o;
  }
  // Тёплое или цветное пятно на земле под светящейся вещью. Правила его не видят: это только картинка.
  const GLOW = { stonelamp: [0xffb060, 1.5], tiki: [0xff9040, 1.7], crystals: [0xa070ff, 1.5], pumpkins: [0xffa040, 0.9] };
  function pools(things) {
    const L = things.filter(t => GLOW[t.k] && t.yard); if (!L.length) return null; const P = [], C = [], V = [], I = []; L.forEach((t, i) => { const [h, R] = GLOW[t.k], c = new T.Color(h), x = (t.r[0] + t.r[2]) / 2, z = (t.r[1] + t.r[3]) / 2; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x + u * R, 0.05, z + v * R); C.push(c.r, c.g, c.b); V.push(u, v); } const o = i * 4; I.push(o, o + 2, o + 1, o, o + 3, o + 2); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(C), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(V), 2)); g.setIndex(I);
    const o = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uTime: U.uTime }, vertexShader: 'attribute vec3 color;varying vec3 c;varying vec2 u;varying float s;void main(){c=color;u=uv;s=position.x-uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 c;varying vec2 u;varying float s;uniform float uTime;void main(){float d=length(u);gl_FragColor=vec4(c*pow(max(0.,1.-d),2.)*(.34+.05*sin(uTime*7.+s*9.)+.04*sin(uTime*11.3+s*5.)),1.);}' })); o.renderOrder = 5; return o;
  }
  window.Mood = { of, bind, air, pools, all: M };
})();
