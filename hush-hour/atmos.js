// Воздух и глубина поверх готового кадра: тени в стыках вещей и стелющаяся дымка, которую подсвечивают лампы. Всё считается по глубине кадра, сцену менять не нужно.
(function () {
  'use strict';
  const T = window.THREE, U = window.Paint.U, V2 = () => new T.Vector2();
  const NOISE = window.Paint.nz.value, VS = 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', mat = (fs, un) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: un, depthTest: false, depthWrite: false, toneMapped: false });
  const POS = 'uniform sampler2D dep;uniform mat4 iv;vec3 at(vec2 p){vec4 q=iv*vec4(vec3(p,textureLod(dep,p,0.).r)*2.-1.,1.);return q.xyz/q.w;}';
  class Atmos {
    constructor(view) {
      this.view = view; this.iv = new T.Matrix4(); this.rts = []; const iv = { value: this.iv }, dep = { value: null };
      this.ao = mat(`varying vec2 u;uniform vec2 px;uniform float k;${POS}
        void main(){float z=texture2D(dep,u).r;if(z>.9999){gl_FragColor=vec4(1.);return;}vec3 P=at(u),l=at(u-vec2(px.x,0.))-P,r=at(u+vec2(px.x,0.))-P,d=at(u-vec2(0.,px.y))-P,t=at(u+vec2(0.,px.y))-P;vec3 dx=dot(l,l)<dot(r,r)?-l:r,dy=dot(d,d)<dot(t,t)?-d:t,n=normalize(cross(dx,dy));
        vec2 c=mod(floor(gl_FragCoord.xy),4.);float a0=(c.x*4.+c.y)*2.4+c.x*1.7,s=0.;float rad=k/max(.02,length(dx)/px.x);
        for(int i=0;i<8;i++){float f=(float(i)+.5)/8.,a=a0+float(i)*2.399;vec2 q=u+vec2(cos(a),sin(a)*px.y/px.x)*rad*f*f;vec3 v=at(q)-P;float w=dot(v,v);s+=max(0.,dot(v,n)-.012)/(w+.012)*smoothstep(k*k*1.6,k*k*.3,w)*(.35+f);}
        gl_FragColor=vec4(clamp(1.-s*.195,0.,1.));}`, { dep, iv, px: { value: V2() }, k: { value: 0.75 } });
      this.blur = mat(`varying vec2 u;uniform sampler2D a,dep;uniform vec2 px,nf;float lin(vec2 p){return nf.x*nf.y/(nf.y-textureLod(dep,p,0.).r*(nf.y-nf.x));}
        void main(){float z=lin(u),s=0.,w=0.;for(int i=-2;i<2;i++)for(int j=-2;j<2;j++){vec2 q=u+(vec2(i,j)+.5)*px;float k=max(.02,1.-abs(lin(q)-z)*5.);s+=texture2D(a,q).r*k;w+=k;}gl_FragColor=vec4(s/w);}`, { a: { value: null }, dep, px: { value: V2() }, nf: { value: this.nf = new T.Vector2(0.5, 160) } });
      const FOG = `varying vec2 u;uniform sampler2D nz,uLamp;uniform vec3 eye,me,moonC,skyC,pol;uniform vec2 uSize;uniform vec4 box,yard;uniform float uTime,mist,top,far;${POS}
        float dens(vec3 p){vec2 w=p.xz;float m=textureLod(nz,w*.021+vec2(uTime*.0042,uTime*.0016),0.).r,f=textureLod(nz,w*.071-vec2(uTime*.011,-uTime*.006)+p.y*.09,0.).r;float d=smoothstep(.47,.70,m*.66+f*.40);
          vec2 o=max(yard.xy-w,w-yard.zw);float out1=smoothstep(-1.5,9.,max(o.x,o.y));d=d*(1.25+.9*out1)+out1*.42;float h=p.y/top;d*=exp(-h*2.2)*(1.-h);d*=mix(.22,1.,smoothstep(1.2,5.5,distance(w,me.xz)));
          vec2 b=max(box.xy-w,w-box.zw);d*=smoothstep(-.1,.7,max(b.x,b.y))+step(max(b.x,b.y),-.1)*0.;return max(d,0.);}
        void main(){vec3 sum=vec3(0.);float tr=1.;vec3 P=at(u),d=P-eye;float L=length(d);d/=L;
          if(P.y<top&&d.y<-.001||eye.y<top){float t0=eye.y>top?(top-eye.y)/d.y:0.,t1=min(L,far);if(d.y<0.)t1=min(t1,-eye.y/d.y);float st=(t1-t0)/9.;if(st>0.){float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
            for(int i=0;i<9;i++){vec3 p=eye+d*(t0+st*(float(i)+.3+.4*j));float k=dens(p)*mist*st;vec2 q=p.xz/uSize;vec2 e=step(vec2(0.),q)*step(q,vec2(1.));vec3 lamp=textureLod(uLamp,q,0.).rgb*e.x*e.y;float a1=1.-exp(-k);sum+=tr*a1*(moonC+lamp*skyC+pol);tr*=1.-a1;}}}
          gl_FragColor=vec4(sum,tr);}`;
      // Туман размытый, поэтому считается в трети размера. При сборке кадра берутся соседи той же глубины, чтобы у вещей не было каймы.
      this.comp = mat(`varying vec2 u;uniform sampler2D a,ao,nz,fog;uniform vec3 eye;uniform vec2 fp,nf;uniform float uTime,mist,aoK,ssr,low;uniform mat4 vp;${POS}
        float lin(vec2 p){return nf.x*nf.y/(nf.y-textureLod(dep,p,0.).r*(nf.y-nf.x));}
        vec3 mirror(vec3 P,float k,vec3 c0){vec3 V=normalize(P-eye);vec2 rp=vec2(textureLod(nz,P.xz*.17+uTime*.009,1.).g,textureLod(nz,P.zx*.17-uTime*.008,1.).g)-.5;vec3 n=normalize(vec3(rp.x*.02,1.,rp.y*.02)),R=reflect(V,n);float t=.05,pt=0.,j=1.;vec2 h=vec2(-1.);
          for(int i=0;i<38;i++){vec3 p=P+R*t*j;vec4 q=vp*vec4(p,1.);vec2 s=q.xy/q.w*.5+.5;if(q.w<0.||s.x<0.||s.x>1.||s.y<0.||s.y>1.)break;float dq=distance(at(s),eye),dp=distance(p,eye);if(dp>dq+.03&&dp<dq+.22+t*.045){float lo=pt,hi=t;for(int m=0;m<4;m++){float md=(lo+hi)*.5;vec3 g=P+R*md*j;vec4 w=vp*vec4(g,1.);vec2 e=w.xy/w.w*.5+.5;if(distance(g,eye)>distance(at(e),eye)+.01){hi=md;h=e;}else lo=md;}if(h.x<0.)h=s;break;}pt=t;t*=1.145;}
          if(h.x<0.)return c0;k*=1.-smoothstep(low*.55,low,at(h).y-P.y);vec2 o=3./vec2(textureSize(dep,0)),ox=vec2(o.x,0.),oy=vec2(0.,o.y);k*=smoothstep(.55,.8,abs(dot(normalize(cross(at(h+ox)-at(h-ox),at(h+oy)-at(h-oy))),normalize(at(h)-eye))));vec2 e=smoothstep(vec2(0.),vec2(.06),h)*smoothstep(vec2(1.),vec2(.94),h);float f=.30+.70*pow(1.-max(dot(-V,n),0.),2.);vec3 r=min(textureLod(a,h,0.).rgb,vec3(1.7));return mix(c0,r+c0*.25,k*f*e.x*e.y);}
        void main(){vec4 c4=textureLod(a,u,0.);vec3 c=c4.rgb;float z=texture2D(dep,u).r,l=max(c.r,max(c.g,c.b));if(aoK>0.){float o=texture2D(ao,u).r;o=mix(1.,o,aoK*(1.-smoothstep(.55,2.2,l)));c*=mix(vec3(o),vec3(1.),vec3(.0,.03,.1)*(1.-o));}
        if(ssr>.5&&c4.a<-.15)c=mirror(at(u),min(1.,-c4.a*.1),c);
        if(mist>0.){vec2 g=u/fp-.5,b=floor(g),f=g-b;float z0=lin(u),w=1e-5;vec4 s=vec4(0.,0.,0.,1.)*1e-5;for(int i=0;i<4;i++){vec2 o=vec2(float(i-i/2*2),float(i/2)),q=(b+o+.5)*fp,m=mix(1.-f,f,o);float k=m.x*m.y/(.02+abs(lin(q)-z0));s+=textureLod(fog,q,0.)*k;w+=k;}s/=w;c=c*s.a+s.rgb;}
        gl_FragColor=vec4(c,1.);}`, { a: { value: null }, ao: { value: null }, fog: { value: null }, fp: { value: V2() }, nf: { value: this.nf }, nz: { value: NOISE }, dep, iv, uTime: U.uTime, eye: { value: this.eye = new T.Vector3() }, mist: { value: 0 }, aoK: { value: 1 }, vp: { value: this.vp = new T.Matrix4() }, ssr: { value: 1 }, low: { value: 99 } });
      this.fog = mat(FOG, { nz: { value: NOISE }, dep, iv, uLamp: U.uLamp, uSize: U.uSize, uTime: U.uTime, eye: { value: this.eye }, me: { value: new T.Vector3(1e4, 0, 0) }, moonC: { value: new T.Color(0.075, 0.1, 0.21) }, skyC: { value: new T.Color(0.42, 0.36, 0.3) }, box: { value: new T.Vector4(1e4, 1e4, 1e4, 1e4) }, yard: { value: new T.Vector4(0, 0, 34, 28) }, mist: { value: 0 }, top: { value: 1.3 }, far: { value: 90 }, pol: { value: new T.Vector3() } });
      this.dep = dep;
    }
    size(W, H, q) { for (const t of this.rts) t.dispose(); const rt = (a, b, o) => new T.WebGLRenderTarget(Math.max(2, a), Math.max(2, b), Object.assign({ depthBuffer: false }, o)); this.q = q; this.a = rt(W >> 1, H >> 1, { format: T.RedFormat }); this.b = rt(W >> 1, H >> 1, { format: T.RedFormat }); this.out = rt(W, H, { type: T.HalfFloatType }); this.f = rt(W / 3 | 0, H / 3 | 0, { type: T.HalfFloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter }); this.rts = [this.a, this.b, this.out, this.f]; }
    // main — кадр с глубиной, o — настройки места: дымка, её высота и цвет, где дом, где вор.
    run(main, cam, o) {
      if (!this.q) return main.texture; const V = this.view, c = this.comp.uniforms, F = this.fog.uniforms; this.dep.value = main.depthTexture; this.vp.copy(cam.projectionMatrix).multiply(cam.matrixWorldInverse); this.iv.copy(this.vp).invert(); const p = 1 / this.a.width, r = 1 / this.a.height;
      this.nf.set(cam.near, cam.far); this.ao.uniforms.px.value.set(p, r); V.pass(this.ao, this.a); this.blur.uniforms.a.value = this.a.texture; this.blur.uniforms.px.value.set(p, r); V.pass(this.blur, this.b);
      c.a.value = main.texture; c.ao.value = this.b.texture; this.eye.setFromMatrixPosition(cam.matrixWorld); c.mist.value = F.mist.value = this.off ? 0 : o.mist; c.low.value = o.low || 99; F.far.value = o.far || 90; c.aoK.value = this.off ? 0 : o.ao === undefined ? 1 : o.ao; F.top.value = o.top || 1.3; if (o.box) F.box.value.set(...o.box); else F.box.value.set(1e4, 1e4, -1e4, -1e4); if (o.yard) F.yard.value.set(...o.yard); if (o.me) F.me.value.copy(o.me); else F.me.value.set(1e4, 0, 0); F.moonC.value.setRGB(...(o.moon || [0.075, 0.1, 0.21])); F.skyC.value.setRGB(...(o.lamp || [0.42, 0.36, 0.3])); F.pol.value.set(U.uPolice.value.x * 0.25, 0, U.uPolice.value.y * 0.4);
      if (c.mist.value > 0) { V.pass(this.fog, this.f); c.fog.value = this.f.texture; c.fp.value.set(1 / this.f.width, 1 / this.f.height); }
      V.pass(this.comp, this.out); return this.out.texture;
    }
  }
  window.Atmos = Atmos; Atmos.NOISE = NOISE;
})();
