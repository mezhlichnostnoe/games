'use strict'
// ---------- Река: вода, мосты, брызги. Правила боя лежат в world.js и combat.js, здесь только вид ----------
const waterway=(()=>{
 const RIPS=8,WADE=4
 const u={uTime:Gfx.share.time,uWind:Gfx.share.wind,uRain:Gfx.share.rain,uSnow:Gfx.share.snow,uGlint:Gfx.share.glint,uZone:Gfx.share.zone,uNoise:{value:Gfx.noise},uH:{value:heightTex},uFine:{value:1},uNow:{value:0},
  uRip:{value:Array.from({length:RIPS},()=>new T.Vector4(0,0,-99,0))}, // круги на воде: точка, время, сила
  uWade:{value:Array.from({length:WADE},()=>new T.Vector4(1e5,1e5,0,0))}, // машины в воде: точка, курс, скорость
  uPress:{value:Array.from({length:4},()=>new T.Vector2(1e5,1e5))}, // машины рядом: камыш под ними ложится
  uDeck:{value:Array.from({length:4},()=>new T.Vector4(1e5,1e5,0,0))}} // мосты: точка, 1 если вдоль X, цел ли
 let mesh=null,mat=null,rip=0
 // Что под гусеницами: 0 земля, 1 настил живого моста, 2 вода
 const under=(w,x,z)=>!w.river||riverDist(x,z,w.river)>27?0:bridgeAt(w,x,z)?.hp>0?1:depth(x,z,w)>.05?2:0
 // Течение: рисунок едет вдоль русла двумя сменяющимися слоями, поэтому не растягивается и не прыгает
 const glsl=`
  varying vec3 vG;varying vec2 vFlow,vRiver;uniform float uTime,uWind,uRain,uSnow,uGlint,uFine,uNow;uniform vec3 uZone;uniform vec4 uRip[${RIPS}],uWade[${WADE}],uDeck[4];
  float wDepth,wCover,wFoam,wRough,wOpen,wIce;vec3 wNormal;vec2 wDir;
  vec2 drift(vec2 q,float v,float t){ // уклон воды в осях реки: вдоль и поперёк
   vec2 s=vec2(0.);for(int k=0;k<2;k++){float a=fract(t*.23+float(k)*.5),w=1.-abs(2.*a-1.);vec2 r=vec2(q.x-v*(a-.5)*4.35,q.y)+float(k)*vec2(37.3,11.9);
    vec4 n=texture2D(uNoise,r*vec2(.083,.17));s+=w*(n.gb-.5)*vec2(.8,1.15);
    if(uFine>.5){vec4 m=texture2D(uNoise,r.yx*vec2(.52,.30)+.31);s+=w*(m.rg-.5)*.75;}}
   return s;}
  // Льдины: в клетке не больше одной, между кругом и многоугольником. Ответ: сколько до края внутрь льдины, в долях клетки
  float floe(vec2 q,float size,float many){
   vec2 c=floor(q/size),h=fract(sin(vec2(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3))))*43758.5453);if(h.x>many)return -1.;
   float r=.17+.28*h.y,w=h.x*97.;vec2 o=q/size-c-mix(vec2(r),vec2(1.-r),fract(h*vec2(17.3,23.9)));o=mat2(cos(w),-sin(w),sin(w),cos(w))*o;
   return r*.96-max(length(o*vec2(.92,1.1)),max(abs(o.x),abs(o.x)*.45+abs(o.y)*1.02));}
 `
 function material(){
  const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.1,envMapIntensity:1,transparent:true})
  m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,riverU,u)
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 aFlow,aRiver;varying vec3 vG;varying vec2 vFlow,vRiver;').replace('#include <begin_vertex>','#include <begin_vertex>\nvG=position;vFlow=aFlow;vRiver=aRiver;')
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uNoise;'+landGLSL.replace('uniform sampler2D uNoise;','')+heightGLSL+glsl)
   .replace('#include <color_fragment>',`
    vec2 p=vG.xz;float far=length(vViewPosition),t=uTime,d=vRiver.y,ad=abs(d);
    wDepth=max(abs(p.x),abs(p.y))>719.?clamp((12.-ad)*.43,-1.,2.6):vG.y-gy(p);if(wDepth<=0.)discard;
    vec2 fl=normalize(vFlow),cr=vec2(-fl.y,fl.x);wDir=fl;
    vec4 n1=texture2D(uNoise,p*.013),n2=texture2D(uNoise,p*.071);
    // Стрежень быстрее, у берега вода почти стоит, на мелком месте перекат с барашками
    float shoal=smoothstep(1.45,.95,wDepth)*smoothstep(12.5,8.5,ad),v=(.35+1.15*smoothstep(13.,4.,ad))*(1.+.9*shoal),near=smoothstep(130.,18.,far);
    vec2 sl=drift(vRiver,v,t)*(.075+.045*uWind+.16*shoal)*mix(.45,1.,smoothstep(.0,.6,wDepth));
    // Рябь от ветра идёт пятнами: где гладко, там отражается берег
    float gust=smoothstep(.42,.66,texture2D(uNoise,p*.009+vec2(t*.012,t*.007)).r);sl*=.55+.85*gust;
    if(far<70.){vec4 w1=texture2D(uNoise,p*.47+vec2(t*.10,t*.05));sl+=(w1.rg-.5)*(.045*uWind)*(.4+gust)*smoothstep(70.,14.,far);}
    if(uRain>0.&&far<44.)sl+=(cr*dot(rings(p,t),cr)+fl*dot(rings(p,t),fl))*.34*uRain*smoothstep(44.,12.,far);
    vec2 g=fl*sl.x+cr*sl.y;
    wFoam=0.;
    // Круги от снарядов и обломков
    for(int i=0;i<${RIPS};i++){float a=uNow-uRip[i].z;if(a>4.5||a<0.)continue;vec2 q=p-uRip[i].xy-fl*v*a*.8;float r=length(q),R=1.+a*4.2,k=uRip[i].w*exp(-a*.8)*smoothstep(2.2,.0,abs(r-R)*.8);if(r<R+3.){g+=q/max(r,.1)*sin((r-R)*3.6)*.42*k;wFoam=max(wFoam,smoothstep(1.5+a*1.2,.0,r)*uRip[i].w*exp(-a*.9)*(.5+n2.g));}}
    // Машина в броде: бурун у носа, усы и взбитая вода за кормой
    for(int i=0;i<${WADE};i++){vec2 q=p-uWade[i].xy;if(dot(q,q)>900.)continue;float yw=uWade[i].z,sp=uWade[i].w,as=min(1.,abs(sp)*.22);vec2 f=vec2(sin(yw),-cos(yw))*(sp<0.?-1.:1.);float al=dot(q,f),sd=abs(dot(q,vec2(-f.y,f.x))),nz=texture2D(uNoise,p*.33-f*t*.4).g*.6+texture2D(uNoise,p*.9+t*.07).b*.5;
     vec2 bx=vec2(max(abs(al)-3.0,0.),max(sd-1.75,0.));float o=length(bx),hull=smoothstep(.95,.05,o)*(.35+.65*as),wake=smoothstep(2.6+(-al)*.10,.6,sd)*smoothstep(1.,-3.,al)*exp(al*.13)*as,arm=smoothstep(1.1,.0,abs(sd-1.8-max(0.,2.8-al)*.34))*smoothstep(3.4,1.5,al)*exp(-max(0.,2.8-al)*.10)*as;
     wFoam=max(wFoam,smoothstep(.42,.80,nz+.55*max(hull,max(wake,arm*.8))-.12)*min(1.,1.6*max(hull,max(wake,arm))));g+=vec2(-f.y,f.x)*sign(dot(q,vec2(-f.y,f.x)))*arm*.30*sin((sd-t*2.)*4.);}
    // Пена: барашки на перекате, полоска у берега, хлопья по течению
    // Скорость слоёв одна на всю ширину: иначе узор со временем вытягивается в штриховку
    float fa=texture2D(uNoise,vec2(vRiver.x*.031-t*.033,d*.083+n1.g*.22)).r,fb=texture2D(uNoise,vec2(vRiver.x*.105-t*.142+.37,d*.23+n2.r*.14)).g,fc=texture2D(uNoise,vec2(vRiver.x*.47-t*.71,d*.83)).r,fk=fa*.46+fb*.34+fc*.20;
    wFoam=max(wFoam,shoal*smoothstep(.515,.66,fk)*.62*near);
    wFoam=max(wFoam,smoothstep(.11,.01,wDepth)*smoothstep(.47,.60,fk)*.38*near);
    // Сваи режут течение: за каждым рядом белый след
    float under=0.;
    for(int i=0;i<4;i++){vec2 q=p-uDeck[i].xy;if(dot(q,q)>1600.)continue;if(uDeck[i].z>.5)q=q.yx;float dn=q.x*sign(uDeck[i].z>.5?fl.y:fl.x),st=abs(fract(q.y/8.+.5)-.5)*8.,tail=smoothstep(.20+max(0.,dn+3.)*.045,.0,st)*step(-3.9,dn)*exp(-max(0.,dn+3.)*.16)*step(ad,12.);
     wFoam=max(wFoam,tail*smoothstep(.42,.60,fk)*.6*near);under=max(under,uDeck[i].w*smoothstep(4.4,3.2,abs(q.x))*step(abs(q.y),24.));}
    float slope=length(g);g*=min(1.,.42/max(slope,.001));
    wNormal=normalize(vec3(-g.x,1.,-g.y));
    // Мутная глинистая вода, у берега светлее от ила
    vec3 c=mix(vec3(.036,.036,.025),vec3(.070,.060,.040),smoothstep(1.4,.1,wDepth)*.8+.2*n1.r);c*=1.-.55*under;
    vec3 V=normalize(cameraPosition-vG);wCover=1.-exp(-wDepth*(1.5+1.7*(1.-V.y)));
    c=mix(c,vec3(.27,.275,.255)*(.55+.9*fb),wFoam);
    // Лёд у берегов и редкие льдины по течению
    wIce=0.;
    if(uSnow>0.){vec4 n3w=texture2D(uNoise,p*.23);float rim=texture2D(uNoise,vRiver*vec2(.021,.05)).g*3.6-1.,fy=texture2D(uNoise,vec2((vRiver.x-t*.55)*.011,d*.027)).b;
     // Припай у берега под снегом, к кромке голый тёмный лёд. По стрежню плывут льдины с белым ободком
     vec2 fq=vec2(vRiver.x-t*.55,d+40.)+(n3w.rg-.5)*.7;float band=smoothstep(.40,.62,fy),hold=(ad-(9.4-rim))*.5+(n3w.b-.5)*.9,big=floe(fq,5.6,.62*band)*5.6,small=floe(fq+31.7,1.9,.55*band)*1.9,raft=max(big,small);
     float shelf=smoothstep(.0,.10,hold),ice=max(shelf,smoothstep(.0,.07,raft))*(1.-shoal);wIce=uSnow*ice;
     float powder=max(shelf*smoothstep(.25,1.1,hold+(n2.r-.5)*1.2),smoothstep(.10,.55,raft+(n3w.r-.5)*.7)*(big>small?.85:.55)),rimmed=smoothstep(.20,.04,raft)*step(0.,raft)*(1.-shelf);
     c=mix(c,vec3(.018,.024,.027),uSnow*(1.-wFoam)*.75);c=mix(c,mix(vec3(.085,.105,.115),vec3(.44,.47,.515),max(powder,rimmed*.75))*(.82+.36*n3w.g),wIce);wFoam*=1.-wIce;}
    wRough=mix(.055+.05*uWind*.5+.10*smoothstep(20.,220.,far)+.10*uRain,.75,max(wFoam,wIce));wCover=max(wCover,max(wFoam*.9,wIce));
    if(wIce>.01)wNormal=normalize(mix(wNormal,vec3((n2.r-.5)*.12,1.,(n2.g-.5)*.12),wIce));
    // Что видит отражённый луч: небо, берег с кустами или мост. Поперечная часть луча говорит, далеко ли до берега
    vec3 R=reflect(-V,wNormal);R.y=max(abs(R.y),.004);float hl=max(length(R.xz),.001),tilt=R.y/hl;vec2 h=R.xz/hl;float ac=dot(h,cr),side=ac>0.?1.:-1.,L=min((21.-side*d)/max(abs(ac),.10),140.),hs=vRiver.x+dot(h,fl)*L;
    vec4 b1=texture2D(uNoise,vec2(hs*.013,.23+side*.31)),b2=texture2D(uNoise,vec2(hs*.067,.61+side*.17));
    float cane=smoothstep(-.05,.35,sin(hs*.043+side*1.9)+.7*sin(hs*.101+side*4.1)+.5*sin(hs*.237+side*2.3)-.30)*step(L,139.);
    float top=(1.7+2.4*b2.g+cane*(.5+1.2*b2.r)+7.5*smoothstep(.50,.66,b1.r)*(.55+.6*b2.r))/L;wOpen=smoothstep(top*.55,top*1.22+.012,tilt);
    for(int i=0;i<4;i++){vec2 q=p-uDeck[i].xy;if(uDeck[i].w<.5||dot(q,q)>3600.)continue;vec2 r=R.xz;if(uDeck[i].z>.5){q=q.yx;r=r.yx;}float rb=abs(r.x)<.001?.001:r.x,a=(-3.9-q.x)/rb,b=(3.9-q.x)/rb,t0=max(min(a,b),0.),t1=max(a,b);if(t1<0.)continue;
     float y0=R.y*t0,y1=R.y*t1,al=q.y+r.y*t0;if(abs(al)>24.)continue;float body=smoothstep(2.45,2.20,y0)*smoothstep(1.25,1.50,y1),rail=.40*smoothstep(3.30,3.1,y0)*smoothstep(2.3,2.5,y1);wOpen*=1.-max(body,rail)*.92;}
    diffuseColor.rgb=c;`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=wRough;')
   .replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(wNormal,0.)).xyz);')
   .replace('#include <lights_fragment_begin>','#include <lights_fragment_begin>\n{vec3 q=reflectedLight.directSpecular;float m=max(max(q.r,q.g),max(q.b,1e-4));reflectedLight.directSpecular=q*(uGlint*(1.-exp(-m/uGlint))/m)*mix(.25,1.,wOpen);}')
   .replace('#include <aomap_fragment>','reflectedLight.indirectSpecular*=mix(vec3(.17,.165,.13),vec3(1.),wOpen)*(1.-.75*wFoam);')
   // Вода прозрачна у берега: отражение ложится поверх, цвет дна проступает снизу
   .replace('#include <opaque_fragment>',`float wf=.03+.97*pow(1.-max(dot(wNormal,normalize(cameraPosition-vG)),0.),5.),wa=wCover+(1.-wCover)*wf;
    gl_FragColor=vec4((totalDiffuse*wCover+totalSpecular)/max(wa,.03),wa*smoothstep(0.,.05,wDepth));`)
  }
  return m
 }
 // Лента воды вдоль оси: шире русла, лишнее закрывает берег. За краем карты течёт прямо
 function ribbon(r){
  const pts=[...r.pts],a=riverEnds[0],b=riverEnds[1];pts.unshift({x:a.x+a.dx*540,z:a.z+a.dz*540});pts.push({x:b.x+b.dx*540,z:b.z+b.dz*540})
  const dir=pts.slice(1).map((q,i)=>{const l=dist(q,pts[i]);return {x:(q.x-pts[i].x)/l,z:(q.z-pts[i].z)/l,l}}),P=[],F=[],S=[],I=[];let s=0
  dir.forEach((d,i)=>{
   const n=max(2,ceil(d.l/9))
   for(let k=i?1:0;k<=n;k++){
    const t=k/n*d.l,o=t<15&&i?[dir[i-1],.5-t/30]:t>d.l-15&&dir[i+1]?[dir[i+1],.5-(d.l-t)/30]:[d,0],e=smooth(o[1]*2,0,1)*.5,fx=mix(d.x,o[0].x,e),fz=mix(d.z,o[0].z,e),l=hypot(fx,fz)
    for(const w of [-21,-7,7,21]){P.push(pts[i].x+d.x*t-fz/l*w,r.level,pts[i].z+d.z*t+fx/l*w);F.push(fx/l,fz/l);S.push(s+t,w)}
   }
   s+=d.l
  })
  for(let k=0,m=P.length/12-1;k<m;k++)for(let j=0;j<3;j++){const q=k*4+j;I.push(q,q+1,q+4,q+1,q+5,q+4)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(P.map((_,i)=>i%3===1?1:0),3));g.setAttribute('aFlow',new T.Float32BufferAttribute(F,2));g.setAttribute('aRiver',new T.Float32BufferAttribute(S,2));g.setIndex(I);return g
 }
 function build(scene,w){
  mesh?.geometry.dispose();mesh=null;rip=0;for(const v of u.uRip.value)v.set(0,0,-99,0)
  u.uDeck.value.forEach((v,i)=>{const b=w.bridges[i];b?v.set(b.x,b.z,b.yaw?1:0,+(b.hp>0)):v.set(1e5,1e5,0,0)})
  if(!w.river)return
  mesh=new T.Mesh(ribbon(w.river),mat??=material());mesh.receiveShadow=true;mesh.renderOrder=-2;scene.add(mesh)
 }
 function ripple(x,z,k,at){u.uRip.value[rip++%RIPS].set(x,z,at,k)}
 function update(s,t,contacts){
  if(!mesh||!s.world.river)return
  u.uNow.value=s.time;u.uFine.value=quality;let n=0
  for(const v of [t,...contacts])if(n<WADE&&v.hp>0&&depth(v.x,v.z,s.world)>.15&&!(bridgeAt(s.world,v.x,v.z)?.hp>0))u.uWade.value[n++].set(v.x,v.z,v.yaw,v.v)
  while(n<WADE)u.uWade.value[n++].set(1e5,1e5,0,0)
  {const l=[t,...contacts].filter(v=>v.hp>0&&riverDist(v.x,v.z,s.world.river)<30);for(let i=0;i<4;i++)l[i]?u.uPress.value[i].set(l[i].x,l[i].z):u.uPress.value[i].set(1e5,1e5)}
  s.world.bridges.forEach((b,i)=>u.uDeck.value[i].w=+(b.hp>0));tick(s)
 }
 // ---------- Мосты (art/bridge.py) ----------
 // Прочность и обвал считает combat.js (batter, collapseBridge): b.hp, b.fallen. Здесь шесть пролётов на сваях: от попаданий два из них разбиты, при обвале все по очереди ложатся в воду и на откосы
 const SPANS=[-20,-12,-4,4,12,20],BENTS=[-16,-8,0,8,16],TONES=[0xffffff,0xe6e0d6,0xd6d2ca,0xefe6d8],WOOD=[.132,.112,.089]
 const at=(b,x,z)=>b.yaw?{x:b.x-z,z:b.z+x}:{x:b.x+x,z:b.z+z} // точка в осях моста: x поперёк, z вдоль
 const m0=new T.Matrix4(),m1=new T.Matrix4(),lay=new T.Euler()
 let list=[],drops=[],seen=new WeakSet()
 function pose(b,x,y,z,pitch=0,yaw=0,roll=0,turn=0){const p=at(b,x,z);return m0.makeRotationFromEuler(lay.set(pitch,-b.yaw+yaw,roll,'YXZ')).setPosition(p.x,b.y+y,p.z).multiply(m1.makeRotationY(turn)).clone()}
 const show=(i,on)=>{if(i.hidden===on){i.hidden=!on;i.flock.dirty=true}},move=(i,m)=>{i.cur=m;i.flock.dirty=true}
 function bridges(w){
  list=[];drops=[];if(!w.river)return
  const set={},kind=(n,range)=>set[n]??=new Flock('bridge',[[[n],artMat]],[[[n+'~'],artMat]],range,[],1e4,n==='crib'?null:[[[n+'~~'],artMat]])
  w.bridges.forEach((b,k)=>{
   const put=(n,z,turn,off,range=80)=>{const p=at(b,0,z),i=kind(n,range).add(p.x,p.z,6,pose(b,0,0,z,0,0,0,turn),TONES[(k+(z>0))%4]);i.hidden=off;return i}
   const o={b,down:false,last:null,break:0,spans:SPANS.map((z,i)=>{const turn=(i+k)%2?PI:0;return {z,turn,whole:put('span',z,turn,false),torn:put('span1',z,turn,true),bad:false}}),bents:BENTS.map((z,i)=>{const turn=flow(b)>0?0:PI;return {z,turn,whole:put('bent',z,turn,false),torn:put('stump',z,turn,true)}})}
   put('crib',21.4,0,false,60);put('crib',-21.4,PI,false,60);list.push(o)
  })
  reeds(w)
  // Броды: вешки по краям съезда, выше и ниже по течению торчат валуны
  const stone=[0,1,2].map(i=>new Flock('rock',[[['stone'+i],artMat]],[[['stone'+i+'~'],artMat]],55,[],700)),R=rng(733)
  for(const f of w.fords){
   for(const s of [-1,1])for(const e of [-1,1])for(const d of [15.6,30]){const p=at(f,e*(5.6+R()*.5),s*(d+R()*1.5));prop(w,'stake',p.x,p.z,R()*TAU,{up:true,lean:(R()-.5)*.16})}
   for(let i=0;i<13;i++){const e=i%2?1:-1,p=at(f,e*(12.6+R()*R()*7),(R()-.5)*17),s=.55+R()*R()*1.25;if(riverDist(p.x,p.z)>12.5)continue;tmp.position.set(p.x,w.river.level-.18*s+R()*.12,p.z);tmp.rotation.set((R()-.5)*.6,R()*6,(R()-.5)*.6);tmp.scale.set(s,s*(.6+R()*.35),s*(.8+R()*.4));tmp.updateMatrix();stone[i%3].add(p.x,p.z,3,tmp.matrix.clone(),0x8d9088)}
  }
 }
 // ---------- Камыш (art/reed.py) ----------
 // Заросли тянутся по берегу полосами. Та же волна стоит в шейдере воды, поэтому они и отражаются. Всё клонится по ветру, под машиной ложится, за огнём сгорает
 const thick=(s,side)=>sin(s*.043+side*1.9)+.7*sin(s*.101+side*4.1)+.5*sin(s*.237+side*2.3)-.30
 let reedMat=null,reedGeo=null
 function reedMaterial(){
  const m=new T.MeshLambertMaterial({map:Gfx.reeds,side:T.DoubleSide,alphaTest:.4,alphaToCoverage:true})
  m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{uTime:u.uTime,uWind:u.uWind,uSnow:u.uSnow,uZone:u.uZone,uNoise:u.uNoise,uTrod:{value:trodTex},uPress:u.uPress})
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime,uWind;uniform vec3 uZone;uniform vec2 uPress[4];uniform sampler2D uTrod;varying float vTall,vBurnt,vHue;')
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    vTall=position.y;vBurnt=0.;vHue=0.;
    #ifdef USE_INSTANCING
     {mat3 im=mat3(instanceMatrix);vec2 b=instanceMatrix[3].xz+(im*vec3(position.x,0.,position.z)).xz*.8;float far=length(instanceMatrix[3].xz-cameraPosition.xz),lie=0.;vec2 away=vec2(0.);
      vHue=fract(instanceMatrix[3].x*.37+instanceMatrix[3].z*.61);vBurnt=smoothstep(-3.,26.,length(b-uZone.xy)-uZone.z+4.*sin(b.x*1.7));
      for(int i=0;i<4;i++){vec2 q=b-uPress[i];float l=length(q),k=1.-smoothstep(1.7,3.3,l);if(k>lie){lie=k;away=q/max(l,.1);}}
      if(far<50.)lie=max(lie,.9*smoothstep(.25,.7,max(max(texture2D(uTrod,(b+vec2(1.,.4))/112.).r,texture2D(uTrod,(b-vec2(1.,.4))/112.).r),max(texture2D(uTrod,(b+vec2(-.4,1.))/112.).r,texture2D(uTrod,(b-vec2(-.4,1.))/112.).r)))); // днище мнёт и то, что между гусеницами
      float ph=b.x*.21+b.y*.13,gust=.5+.5*sin(uTime*.55+b.x*.045-b.y*.03),y2=position.y*position.y;
      vec2 sway=vec2(1.,-.35)*(.035+.075*gust*uWind+.030*uWind*sin(uTime*2.1+ph)+.014*sin(uTime*4.3+ph*2.7+position.x*9.))*y2+away*lie*.55*position.y;
      transformed.y*=(1.-.80*lie)*(1.-smoothstep(228.,258.,far));transformed+=transpose(im)*vec3(sway.x,0.,sway.y)/dot(im[1],im[1])*length(im[1]);}
    #endif`)
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#undef OPAQUE\n#include <common>\nvarying float vTall,vBurnt,vHue;uniform float uSnow;uniform sampler2D uNoise;')
   .replace('#include <alphatest_fragment>',`vec2 mt=vMapUv*vec2(1024.,512.);float ml=max(0.,.5*log2(max(dot(dFdx(mt),dFdx(mt)),dot(dFdy(mt),dFdy(mt)))));
    vec3 fn=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));float ga=diffuseColor.a*(1.+ml*.30)*smoothstep(.08,.34,abs(dot(fn,normalize(vViewPosition))));
    ga*=smoothstep(1.1,2.6,length(vViewPosition));if(vBurnt>.01){vec2 k=floor(vMapUv*vec2(40.,14.));ga*=step(vBurnt*1.1,.10+fract(sin(dot(k,vec2(12.9898,78.233)))*43758.5453));}
    diffuseColor.a=clamp((ga-.4)/max(fwidth(ga),.02)+.5,0.,1.);if(diffuseColor.a<.02)discard;`)
   .replace('#include <color_fragment>',`#include <color_fragment>
    float lum=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=mix(lum*vec3(1.06,1.,.80),diffuseColor.rgb,.34)*mix(vec3(.60,.60,.55),vec3(.80,.77,.68),vHue)*mix(.36,1.08,smoothstep(0.,.80,vTall));
    if(uSnow>0.){vec4 sw=texture2D(uNoise,vMapUv*vec2(11.,8.)+vHue),sv=texture2D(uNoise,vMapUv*vec2(3.1,2.3)+vHue);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.45,.50)*(.85+.3*sv.r),uSnow*(1.-min(1.,vBurnt*6.))*smoothstep(.50,.62,sw.g*.45+sv.b*.32+.20*smoothstep(.35,.95,vTall))*.80);}
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.020,.017,.015),min(1.,vBurnt*2.5));`)
   .replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0','1.0'))
  }
  m.customProgramCacheKey=()=>'reed';return m
 }
 // Карточки: [x, z, угол к ветру, ячейка рисунка, высота]. rows: из скольких частей по высоте, чтобы стебли гнулись
 function sheaf(list,rows){
  const P=[],M=[],U=[],I=[]
  for(const [x,z,a,cell,h] of list){
   const c=cos(a),s=sin(a),o=P.length/3
   for(let j=0;j<=rows;j++)for(const i of [-.5,.5]){P.push(x+c*i,j/rows*h,z+s*i);M.push(-s*.45,.9,c*.45);U.push(cell*.5+(i+.5)*.496+.002,j/rows*.985+.004)}
   for(let j=0;j<rows;j++){const k=o+j*2;I.push(k,k+1,k+2,k+2,k+1,k+3)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(M,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.userData.shared=true;return g
 }
 function reeds(w){
  reedMat??=reedMaterial()
  reedGeo??=[[[0,-.20,.15,0,1],[.12,.22,-.35,0,.92],[-.16,.05,1.05,0,.96],[.10,-.02,-1.10,0,.88]],[[0,-.18,.10,1,1],[-.10,.22,-.45,0,.86],[.14,.04,1.0,1,.94],[-.08,0,-1.15,0,.80]]].map(l=>[sheaf(l,3),sheaf([l[0],[0,0,.95,l[2][3],.95]],1)])
  const kinds=reedGeo.map(([a,b])=>new Flock('reeds',[[a,reedMat]],[[b,reedMat]],46,[],262)),R=rng(2917),r=w.river,pts=r.pts;let s=0,n=0
  for(let i=0;i<pts.length-1;i++){
   const a=pts[i],b=pts[i+1],l=dist(a,b),fx=(b.x-a.x)/l,fz=(b.z-a.z)/l
   for(let t=0;t<l;t+=1.15)for(const side of [-1,1]){
    const q=thick(s+t,side);if(q<0||R()>.30+q*1.2)continue
    const d=side*(12.2+(R()+R()-1)*(1.3+1.6*min(1,q))),x=a.x+fx*(t+R()*.8)-fz*d,z=a.z+fz*(t+R()*.8)+fx*d,e=riverDist(x,z,r)
    if(e<9.9||e>15.4||max(abs(x),abs(z))>716||roadDist(x,z)<8.5||w.fords.some(f=>(f.yaw?abs(z-f.z):abs(x-f.x))<11&&dist(f,{x,z})<34))continue
    const tall=(1.55+R()*1.05)*(e>13.2?.72:1)*min(1.06,.62+q*.55);tmp.position.set(x,max(landHeight(x,z)-.12,r.level-.95),z);tmp.rotation.set(0,.30+(R()-.5)*.8,0);tmp.scale.set(2.1+R()*.6,tall,2.1+R()*.6);tmp.updateMatrix()
    thicket.put(x,z);kinds[+(R()<.34)].add(x,z,2,tmp.matrix.clone(),[0xffffff,0xf2ead9,0xe3e2d2,0xfff3dc][n++%4])
   }
   s+=l
  }
  return n
 }
 // Знак течения поперёк моста: косые сваи ледореза стоят против воды
 function flow(b){const p=mesh?.geometry.attributes;if(!p)return 1;let best=1e9,k=0;for(let i=0;i<p.position.count;i+=4){const d=sq(p.position.getX(i+1)+p.position.getX(i+2)-2*b.x)+sq(p.position.getZ(i+1)+p.position.getZ(i+2)-2*b.z);if(d<best){best=d;k=i}}return b.yaw?p.aFlow.getY(k):p.aFlow.getX(k)}
 // Куда ляжет пролёт: у берега на откос, посередине на дно с креном, перила торчат из воды
 function rest(o,s,i){
  const b=o.b,a=at(b,0,s.z-4),c=at(b,0,s.z+4),y1=landHeight(a.x,a.z)-b.y,y2=landHeight(c.x,c.z)-b.y,mid=abs(s.z)<15,r=wob(b.x+i*3.1),q=wob(b.z+i*7.7)
  return {x:mid?(q-.3)*1.1:0,y:(y1+y2)/2+(mid?.10:.05),pitch:Math.atan2(y1-y2,8)+(mid?(q-.5)*.10:0),roll:mid?(r<.5?-1:1)*(.10+.17*q):(r-.5)*.03,yaw:mid?(r-.5)*.20:(q-.5)*.02}
 }
 const near=(o,z)=>o.spans.reduce((a,s,i)=>abs(s.z-z)<abs(o.spans[a].z-z)?i:a,0)
 // Снаряд попал в мост. Ответ: цвет пыли
 function hit(s,f){
  const o=list.find(o=>abs(o.b.yaw?f.z-o.b.z:f.x-o.b.x)<6&&abs(o.b.yaw?f.x-o.b.x:f.z-o.b.z)<27);if(o)o.last=o.b.yaw?o.b.x-f.x:f.z-o.b.z
  return WOOD
 }
 function splash(x,z,k,when,many=1){drops.push({x,z,k,many,at:when,id:x*7.3+z*3.1+when*11});if(drops.length>14)drops.shift();ripple(x,z,min(1.4,k),when)}
 function take(s,f){
  if(seen.has(f))return;seen.add(f)
  if(f.type==='splash')splash(f.x,f.z,s.tanks.some(u=>u.hurt===f.at&&d2(u,f)<4)?1.7:1,f.at)
 }
 function wreck(s,o){
  const b=o.b,age=s.time-b.fallen,old=age>3.2
  if(!o.down){
   o.down=true;o.done=false;o.break=near(o,o.last??(wob(b.x+b.z)-.5)*20)
   o.spans.forEach((p,i)=>{p.at=b.fallen+.04+abs(i-o.break)*.15+wob(b.x+i*5)*.05;p.end=rest(o,p,i);p.wet=old;if(abs(i-o.break)<2&&abs(p.z)<15)p.bad=true;show(p.whole,!p.bad);show(p.torn,p.bad)})
  }
  if(o.done)return
  for(const p of o.spans){
   const t=max(0,s.time-p.at),e=p.end,W=2.0,deep=-e.y>W,T1=Math.sqrt(W/4.4);let y=deep?t<T1?-4.4*t*t:-W-(-e.y-W)*(1-Math.exp(-(t-T1)*3.4)):max(e.y,-4.4*t*t);if(old)y=e.y
   const k=clamp(y/e.y,0,1),m=pose(b,e.x*k,y,p.z,e.pitch*k,e.yaw*k,e.roll*k,p.turn);move(p.bad?p.torn:p.whole,m)
   if(!p.wet&&t>T1*.96&&abs(p.z)<15){p.wet=true;p.wetAt=s.time;for(const x of [-2.9,2.9]){const q=at(b,x,p.z+(x>0?1.7:-1.7));ripple(q.x,q.z,1+.4*wob(b.x+p.z+x),s.time)}}
  }
  for(const p of o.bents){
   const t=max(0,s.time-b.fallen-.22-abs(p.z)*.02),k=min(1,t/.65);move(p.whole,pose(b,k*k*.8,-3.6*k*k,p.z,(p.z>0?1:-1)*.45*k*k,0,.12*k,p.turn));show(p.whole,k<1);show(p.torn,t>0&&abs(p.z)<15)
  }
  if(age>3.2)o.done=true
 }
 function tick(s){
  for(const o of list){
   const b=o.b;if(b.fallen!=null){wreck(s,o);continue}
   const want=b.hp>b.full*.67?0:b.hp>b.full*.34?1:2;let n=o.spans.filter(p=>p.bad).length
   while(n<want){ // разбит тот пролёт, куда попали
    const z=o.last??0,p=o.spans.filter(p=>!p.bad&&abs(p.z)<21).sort((a,c)=>abs(a.z-z)-abs(c.z-z))[0];p.bad=true;p.hitAt=s.time;show(p.whole,false);show(p.torn,true);n++
   }
  }
 }
 // Земля вздрагивает, когда рядом рухнул мост: [сила, секунд назад]
 function jolt(s,t){let best=[0,0];for(const o of list)if(o.b.fallen!=null){const a=s.time-o.b.fallen-.35,d=dist(o.b,t),e=a>0&&d<80?.6*max(0,1-a*1.6)*(1-d/80):0;if(e>best[0])best=[e,a]}return best}
 // ---------- Брызги ----------
 const SPRAY=[.36,.375,.375]
 // Струя или капля: мягкая точка, вытянутая вдоль скорости
 function lash(P,x,y,z,vx,vy,vz,len,w,a){
  const sx=vx*viewRight.x+vy*viewRight.y+vz*viewRight.z,sy=vx*viewUp.x+vy*viewUp.y+vz*viewUp.z;w=max(w,Gfx.share.px.value*1.2*hypot(x-camera.position.x,y-camera.position.y,z-camera.position.z))
  P.add(x,y,z,w,...SPRAY,a,atan2(-sx,sy),0,max(1,len*hypot(sx,sy)/max(.01,hypot(vx,vy,vz))/w),1)
 }
 function column(P,o,age,d){ // столб воды от снаряда или рухнувшего пролёта: середина бьёт отвесно, края ложатся веером, потом всё падает обратно
  const {x,z,k,id}=o,y=riverU.uLevel.value,few=(quality?1:.5)*o.many,q0=Math.sqrt(k),far=1+clamp((d-60)/140,0,1)*.8,T=2.2*q0,v=age/T;if(v>1)return
  for(let i=0,n=round(60*few);i<n;i++){
   const r=wob(id+i*3.7),q=wob(id+i*7.3),e=wob(id+i*11.9),mid=i%5<3,lean=mid?.03+.17*q*q:.32+.55*q,a=e*TAU,v0=(mid?4.5+8.2*r:3.8+3.6*r)*q0,b=age-.05*q-(mid?.10*e:0);if(b<0)continue
   const vy=v0*cos(lean),vr=v0*sin(lean),h=vy*b-4.9*b*b;if(h<-.1)continue
   lash(P,x+cos(a)*(vr*b+.15)+b*b*.25,y+h,z+sin(a)*(vr*b+.15),cos(a)*vr,vy-9.8*b,sin(a)*vr,(mid?1.7:1.0)*(.45+.75*e)*q0+b*.5,(mid?.30:.18)*(.55+.9*q)*(1+b*.9)*(1-.62*v)*far,.62*(1-v)*min(1,b*20+.2))}
  for(let i=0,n=round(9*few);i<n;i++){ // рыхлая середина столба
   const r=wob(id+i*3),q=wob(id+i*5),u=i/n,vy=(2+6.4*u)*q0,h=vy*age-4.9*age*age;if(h<-.3)continue;P.add(x+(r-.5)*(.3+age*.9)+age*age*.2,y+h+.2,z+(q-.5)*(.3+age*.9),(.5+age*1.25+r*.3)*q0*far,...SPRAY,.40*(1-v)*min(1,age*22+.2),r*6+age*.6,0,1.35)}
  for(let i=0,n=round(8*few);i<n;i++){ // водяная пыль оседает кольцом
   const r=wob(id+i*13),a=(i+r*.7)/n*TAU,go=1-Math.exp(-age*3.4),w=(.4+go*(1.9+r))*q0;P.add(x+cos(a)*w+age*.4,y+.25+go*.35,z+sin(a)*w,(.7+go*1.5)*q0*far,...SPRAY,.24*(1-v)*(1-v)*min(1,age*9),r*6+age*.3)}
 }
 function sheet(P,b,p,age,d){ // пролёт лёг плашмя: вода вылетает из-под краёв низкой широкой стеной, сквозь щели настила бьют струйки
  const y=riverU.uLevel.value,few=quality?1:.5,v=age/1.7,far=1+clamp((d-60)/140,0,1)*.8,id=b.x+p.z*3.1;if(v>1)return
  for(let i=0,n=round(64*few);i<n;i++){
   const r=wob(id+i*3.7),q=wob(id+i*7.3),e=wob(id+i*11.9),gap=i%7===0,side=i%2?1:-1,lean=gap?(q-.5)*.3:.50+.62*q,v0=(gap?4.2:4.4)+5.6*r*r,a=age-.07*q;if(a<0)continue
   const vy=v0*cos(lean),vx=side*v0*sin(lean),vz=(q-.5)*1.8,h=vy*a-4.9*a*a;if(h<-.1)continue
   const c=at(b,(gap?(q-.5)*6.4:side*3.5)+vx*a,p.z+(e-.5)*8.6+vz*a);lash(P,c.x,y+h,c.z,b.yaw?-vz:vx,vy-9.8*a,b.yaw?vx:vz,(gap?.8:1.15)*(.5+.7*e)+a*.4,(gap?.11:.23)*(.6+.8*q)*(1+a*1.2)*far,.60*(1-v)*min(1,a*24+.2))}
  for(let i=0,n=round(18*few);i<n;i++){ // водяная пыль стелется в стороны
   const r=wob(id+i*13),q=wob(id+i*5),side=i%2?1:-1,go=1-Math.exp(-age*3.2),c=at(b,side*(3.2+go*(1.4+1.9*r)),p.z+(q-.5)*8.4);P.add(c.x+age*.4,y+.2+go*(.25+.55*r),c.z,(.7+go*1.5)*far,...SPRAY,.33*(1-v)*(1-v)*min(1,age*12),r*6+age*.3)}
 }
 function wade(P,s,u,own){ // вода от гусениц: брызги с боков и бурун перед лбом
  const sp=abs(u.v),deep=depth(u.x,u.z,s.world);if(sp<1||deep<.12)return
  const f=min(1,sp/7),y=riverU.uLevel.value,S=sin(u.yaw),C=cos(u.yaw),dir=Math.sign(u.v),n=round((own?26:18)*(quality?1:.5)),T0=s.time*2.1
  for(let i=0;i<n;i++){
   const w=T0+i/n,c=floor(w),k=w-c,r=wob(c*3.1+i*5.3+u.id),q=wob(c*1.7+i*9.1),e=wob(c*2.3+i*4.7),side=i%2?1:-1,nose=i%5===0,age=k*.48,along=nose?dir*(3.1+r*.3):(r-.5)*5.6,out=side*(nose?r*1.7:1.85+q*.25),vs=side*(.7+q*2.1)*f,vy=(1.6+e*2.6)*f*(nose?1.25:1),h=vy*age-4.9*age*age;if(h<-.05)continue
   const a=out+vs*age,b=along+(nose?dir*1.6*f*age:-u.v*.12*age),px=u.x+C*a+S*b,pz=u.z+S*a-C*b,drop=e>.45
   if(drop)lash(P,px,y+h+.05,pz,C*vs,vy-9.8*age,S*vs,.22+q*.30,.05+q*.06,.70*(1-k*.6));else P.add(px,y+h+.08,pz,.35+age*1.8*f+r*.25,...SPRAY,.30*f*(1-k)*min(1,k*9+.2),r*6+age)}
 }
 function draw(P,s,t,contacts){
  if(!mesh)return
  drops=drops.filter(o=>s.time-o.at<2.6&&s.time>=o.at)
  for(const o of drops){const d=dist(o,t);if(d<360)column(P,o,s.time-o.at,d)}
  for(const u of [t,...contacts])if(u.hp>0&&d2(u,t)<16900&&!(bridgeAt(s.world,u.x,u.z)?.hp>0))wade(P,s,u,u===t)
  for(const o of list)if(o.b.fallen!=null&&s.time-o.b.fallen<4)for(const p of o.spans)if(p.wetAt!=null&&s.time>=p.wetAt){const d=dist(o.b,t);if(d<360)sheet(P,o.b,p,s.time-p.wetAt,d)}
  for(const o of list){ // пыль и щепки обвала
   const b=o.b,few=quality?1:.5;if(b.fallen==null)continue;const age=s.time-b.fallen,d=dist(b,t);if(age<0||age>5||d>360)continue
   const far=1+clamp((d-60)/140,0,1)*.8
   for(let i=0,n=round(34*few);i<n;i++){const r=wob(b.x+i*3.3),q=wob(b.z+i*7.1),z=(i/n-.5)*46,p=o.spans[near(o,z)],a=age-(p.at-b.fallen)-.02-r*.1;if(a<0||a>3.4)continue;const v=a/3.4,go=1-Math.exp(-a*2.6),c=at(b,(q-.5)*7+(q-.5)*go*5,z);P.add(c.x+a*.5,b.y+.2-min(1.6,a*1.4)+go*(.6+r*1.8)+a*.25,c.z-a*.2,(1.0+go*(2.1+r*1.7))*far,...WOOD,(.50-.18*Gfx.share.rain.value)*(1-v)*(1-v)*min(1,a*10),r*6+a*.3)}
   if(d<130&&age<2.2)for(let i=0,n=round(44*few);i<n;i++){const r=wob(b.x+i*2.7),q=wob(b.z+i*5.9),e=wob(b.x+i*8.3),z=(r-.5)*46,p=o.spans[near(o,z)],a=age-(p.at-b.fallen)-.05;if(a<0)continue;const h=(1.5+e*5.2)*a-4.9*a*a;if(h<-2.2)continue;const c=at(b,(q-.5)*7*(1+a*.9),z+(e-.5)*3*a);P.add(c.x,b.y+.1+h,c.z,.12+q*.13,WOOD[0]*.8,WOOD[1]*.75,WOOD[2]*.7,.95,r*6+a*(7+e*9),0,4.6,1)}
  }
  for(const o of list)for(const p of o.spans)if(p.bad&&p.hitAt!=null&&s.time-p.hitAt<1.1){ // пролёт разбит: доски разлетаются
   const age=s.time-p.hitAt;for(let i=0;i<14;i++){const r=wob(p.z+i*3),q=wob(p.z+i*7),e=wob(p.hitAt+i*5),h=(2+e*4)*age-4.9*age*age,c=at(o.b,1.5+(q-.5)*4*(1+age*1.6),p.z+(r-.5)*3*(1+age*1.4));if(h<-2.2)continue;P.add(c.x,o.b.y+.1+h,c.z,.15+q*.16,.10,.082,.060,.95,r*6+age*(6+e*8),0,4.4,1)}}
 }
 const cloth=()=>[mat??=material(),reedMat??=reedMaterial()] // материалы воды и камыша: шейдеры собираются заранее
 return {cloth,build,update,under,ripple,bridges,take,hit,jolt,draw,get mesh(){return mesh},get list(){return list}}
})()
