'use strict'
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
renderer.domElement.id='game'
document.body.prepend(renderer.domElement)
renderer.capabilities.getMaxAnisotropy() // спросить сейчас: позже ответа пришлось бы ждать, пока видеопроцесс занят шейдерами
const camera=new T.PerspectiveCamera(55,1,.25,1300)
const tmpVector=new T.Vector3(),look=new T.Vector3(),smokeColor=new T.Color(.118,.086,.062)
renderer.toneMapping=T.CustomToneMapping;renderer.toneMappingExposure=Gfx.exposure;renderer.info.autoReset=false
renderer.shadowMap.type=T.PCFShadowMap
// Граница круга это степной пожар: по земле языки пламени, над ними стена дыма. Кольцо строит видеокарта по высотам земли,
// вторая стена стоит на девять метров дальше и даёт глубину (в лёгком режиме её нет)
const FRONT=240,FRONT_ROWS=[0,.05,.12,.24,.42,.68,1]
// Сначала рисуется половина кольца, дальняя от камеры (угол 0), потом ближняя: иначе снаружи дальний дым ложится поверх ближнего.
// Порядок двух стен зависит от того, с какой стороны смотрим: изнутри, снаружи; третий набор для лёгкого режима, там стена одна
const zoneGeo=(()=>{
 let P=[],n=FRONT_ROWS.length,half=FRONT/2
 for(let k of [1,0])for(let i=0;i<=FRONT;i++)for(let r of FRONT_ROWS)P.push(i/FRONT*TAU,r,k)
 let pos=new T.Float32BufferAttribute(P,3)
 return [[[1,0],[1,0]],[[1,0],[0,1]],[[0],[0]]].map(order=>{
  let I=[],g=new T.BufferGeometry()
  order.forEach((walls,near)=>{for(let k of walls)for(let s=near*half;s<half+near*half;s++)for(let i=s&1?FRONT-1-(s>>1):s>>1,j=0;j<n-1;j++){let a=((1-k)*(FRONT+1)+i)*n+j;I.push(a,a+n,a+1,a+1,a+n,a+n+1)}})
  g.setAttribute('position',pos);g.setIndex(I);return g
 })
})()
const zoneMat=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
 uniforms:{uTime:Gfx.share.time,uZone:Gfx.share.zone,uNoise:{value:Gfx.noise},uH:{value:heightTex},uSmoke:Gfx.share.smoke,uHaze:Gfx.sky.uHaze,uEmber:Gfx.sky.uEmber,uThick:{value:.0027},uTurn:{value:0},...Gfx.night},
 vertexShader:`uniform vec3 uZone;uniform float uTurn;varying vec3 vW;varying float vH,vL,vD,vA;${heightGLSL}
  void main(){float an=position.x+uTurn;vec2 d=vec2(cos(an),sin(an)),p=uZone.xy+d*(uZone.z+position.z*9.*min(1.,uZone.z/22.));float g=gy(p),h=position.y*position.y*position.y*92.+position.y*18.-1.5;
  p+=d*h*.10+vec2(.10,-.05)*h;vW=vec3(p.x,g+h+modelMatrix[3].y,p.y);vH=h;vL=position.z;vA=an/6.2831853;vec4 m=viewMatrix*vec4(vW,1.);vD=length(m.xyz);gl_Position=projectionMatrix*m;}`,
 fragmentShader:`uniform vec3 uZone,uHaze;uniform float uTime,uSmoke,uThick,uEmber;uniform sampler2D uNoise;varying vec3 vW;varying float vH,vL,vD,vA;${heightGLSL}${Gfx.flareGLSL}
  void main(){
  if(vD>1240.)discard;
  // У самой камеры стена прозрачна (свой танк виден всегда), а там, где кольцо загибается за край, тает: иначе у маленького круга резкая кромка
  float edge=smoothstep(0.,mix(.55,.08,smoothstep(20.,200.,uZone.z)),abs(dot(normalize(vW.xz-uZone.xy),normalize(vW.xz-cameraPosition.xz))))*smoothstep(3.,15.,vD)*smoothstep(.5,8.,uZone.z);
  float hg=vH<14.?mix(vW.y-gy(vW.xz),vH,smoothstep(7.,14.,vH)):vH,t=uTime;
  // Дым ползёт вверх. Узор намотан на кольцо целое число раз (nk), а когда круг сжимается, плавно переходит на вдвое меньшее число
  float lg=log2(max(uZone.z,16.)/700.),k0=exp2(floor(lg)),mk=lg-floor(lg);vec4 nk=max(vec4(1.),floor(vec4(9.,18.,31.,62.)*k0+.5));
  vec2 u1=vec2(vL*.37+t*.0011,hg*.0052-t*.0105),u2=vec2(vL*.71-t*.0020,hg*.0140-t*.0330);
  float big=mix(texture2D(uNoise,vec2(vA*nk.x,0.)+u1).r,texture2D(uNoise,vec2(vA*nk.y,0.)+u1).r,mk),mid=mix(texture2D(uNoise,vec2(vA*nk.z,0.)+u2).g,texture2D(uNoise,vec2(vA*nk.w,0.)+u2).g,mk);
  float fine=texture2D(uNoise,vec2(vA*nk.w*2.+mid*.10+vL*.13,hg*.031-t*.083)).r;
  float n=big*.46+mid*.34+fine*.20,top=40.+52.*texture2D(uNoise,vec2(vA*5.+vL*.5,t*.0021)).g;
  float smoke=(1.-smoothstep(top*.30,top,hg+(n-.5)*70.))*smoothstep(.20,.52,n+.16*exp(-max(hg,0.)*.03));
  float bil=.30+1.45*clamp(mid*.55+fine*.55-.06,0.,1.);
  float glow=exp(-max(hg,0.)*.13)*(.25+1.5*mid*fine)*(.86+.14*sin(t*8.+big*60.));
  vec3 col=mix(vec3(.026,.023,.022),vec3(.078,.079,.082),smoothstep(4.,75.,hg))*bil+vec3(.80,.165,.018)*glow;
  // Туман берёт дым слабее, чем землю: иначе с середины круга границу не видно
  float fk=(1.-exp(-pow(vD*mix(uThick,.0072,uSmoke),1.35)))*mix(.80,1.,uSmoke);vec3 haze=uHaze*mix(vec3(1.),mix(vec3(2.03,1.71,1.40),vec3(3.4,1.45,.80),uEmber),pow(max(dot(normalize(vW-cameraPosition),vec3(-.7100,.4666,.5274)),0.),5.)*.45); // дымка к солнцу светлее, как у всей земли
  col=mix(col,mix(haze,vec3(.105,.078,.058),uSmoke),fk);if(fogFlare.w>0.)col+=flareHaze(normalize(vW-cameraPosition),vD);
  float al=smoke*mix(mix(.50,.90,uSmoke),.94,smoothstep(20.,120.,vD))*(1.-smoothstep(900.,1230.,vD))*smoothstep(5.,17.,uZone.z); // у совсем малого круга дым уже повсюду, столб не нужен
  // Пламя: языки вытянуты вверх и бегут вверх, высота у каждого места своя
  float fl=0.;vec3 fire=vec3(0.);
  if(hg<19.&&hg>-1.4){
   float far=1.+clamp((vD-110.)/210.,0.,1.7),N=exp2(floor(log2(max(uZone.z,8.))+.5)),H=(1.9+5.4*pow(texture2D(uNoise,vec2(vA*floor(N*.11+1.)+vL*.6,t*.017)).r,1.6))*far,bend=(texture2D(uNoise,vec2(vA*floor(N*.30+1.),hg*.05-t*.31+vL*.2)).g-.5)*.09;
   float q=texture2D(uNoise,vec2(vA*floor(N*.62+1.)+bend+vL*.3,hg*.030/far-t*.46)).g,r=texture2D(uNoise,vec2(vA*floor(N*1.45+1.)+bend*2.+vL*.7,hg*.075/far-t*.98)).g;
   float e=(q*.62+r*.46)*1.62-max(hg,0.)/H-.36;fl=smoothstep(.0,.26,e)*smoothstep(-1.4,-.3,hg);
   fire=mix(mix(vec3(.85,.085,.008),vec3(3.0,.80,.085),smoothstep(.04,.42,e)),vec3(5.6,2.7,.55),smoothstep(.46,.98,e))*mix(.62,1.,smoothstep(15.,140.,vD))*exp(-vD*.0011);
  }
  fl*=.94;al=max(al,fl)*edge;gl_FragColor=vec4(mix(col,fire,fl),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor=vec4(gl_FragColor.rgb*al,al);
 }`})
const post=new Gfx.Post(renderer),puffs=new Gfx.Puffs(heightGLSL,heightTex),airs=[]
const skyDome=new T.Mesh(new T.SphereGeometry(1100,32,20),Gfx.skyMaterial())
const tracerMat=new T.MeshBasicMaterial({color:new T.Color(14,6.5,2),toneMapped:true,fog:false}),flashLight=new T.PointLight(0xffa049,0,70,1.7)
// Один материал на всю игру: если пересоздавать его в каждом бою, шейдер собирается заново
let hiddenCrowns,tracers=[],visualTime=0
let scene,wall,sun,fill,actors,props,quality=1,focus=0
// Погоду выбирает номер карты. Учебная карта всегда под дождём. Для проверок: pickSky=1 ставит грозу, 2 туман, 3 закат, 4 снег, 5 ночь, 0 дождь
let pickSky=null
const rnd=(a,b)=>a+Math.random()*(b-a),skyOf=n=>pickSky??(n===3084?0:[0,1,4,2,3,5,1,0,3,4,2,5][(((n*2654435761)>>>0)>>>8)%12])
const bolt={at:-9,next:9,far:0}
// Гроза: двойная вспышка раз в 8–22 секунды, гром приходит позже. Зарницы далёкого боя зажигает звук канонады
function lightning(){
 let w=Gfx.sky.now,f=Gfx.sky.uFlash.value,a=visualTime-bolt.at
 if(w.storm&&visualTime>bolt.next){a=0;bolt.at=visualTime;bolt.next=visualTime+rnd(8,22);bolt.far=Math.random();let q=rnd(0,TAU);f.set(cos(q),sin(q),0,bolt.far<.55?rnd(.1,1):0);if(typeof Sound!=='undefined')Sound.thunder?.(q,bolt.far)}
 f.z=a>.9?0:(a<.05?1:a<.12?.22:a<.18?.8:.8*Math.exp(-(a-.18)*6.5))*(1-bolt.far*.55);fill.intensity=w.fill*(1+f.z*1.15+Gfx.share.flare[3]*.55)*flares.lift
 let e=visualTime-farGlow.at;Gfx.sky.uFar.value.set(cos(farGlow.dir),sin(farGlow.dir),e<0||e>1.6?0:farGlow.power*max(Math.exp(-e*9),.8*Math.exp(-abs(e-.34)*13),.6*Math.exp(-abs(e-.71)*11)))
}
const farGlow={at:-9,dir:0,power:0}
// Осветительные ракеты: ночью взлетают по очереди, горят на парашюте и медленно опускаются. Пока ракета горит, тени отбрасывает она и они ползут по полю,
// между ракетами остаётся слабая луна. Свет считает gfx.js (fogFlare)
const flares=(()=>{
 const RISE=1.9,BURN=19 // подъём и горение, секунд. Высота у каждой своя: в бою 118 → 34 м, в меню 60 → 24, чтобы огонь стоял в кадре
 let f=null,next=0,moon=1
 const level=k=>k<0||k>1?0:min(1,k*BURN/.35)*(1-max(0,k-.90)/.10) // разгорелась сразу, гаснет за две секунды
 function place(a){ // где ракета через a секунд после пуска
  let k=(a-RISE)/BURN,h=a<RISE?f.top*sin(a/RISE*PI/2):mix(f.top,f.low,k),t=max(0,a-RISE)
  return {x:f.x+f.dx*t+sin(t*.9+f.id)*.8,y:f.y+h,z:f.z+f.dz*t+cos(t*.8+f.id)*.8,k}
 }
 return {
  lift:1, // в меню ночь светлее: поверх неё лежит затемнение
  reset(menu){f=null;moon=1;next=visualTime+(menu?1.2:rnd(2.5,5));Gfx.share.flare.fill(0);Gfx.share.lamp.fill(0)},
  // Возвращает направление на источник света и его силу
  update(t,yaw,menu,delta){
   const w=Gfx.sky.now,out=Gfx.share.flare;if(!w.night){this.lift=1;sun.color.setHex(w.sun);sun.intensity=w.power;return Gfx.sunDir}
   this.lift=menu?1.5:1
   if(!f&&visualTime>next){ // впереди и сбоку от взгляда, чтобы тени тянулись к игроку
    let a=menu?yaw-rnd(.16,.27):yaw+(Math.random()<.5?-1:1)*rnd(.25,.95),d=menu?rnd(125,150):rnd(75,140),p=point(t,a,d),v=menu?.35:1;f={at:visualTime,x:p.x,z:p.z,y:ground(p.x,p.z),dx:v*rnd(.8,2.2),dz:v*rnd(-1.4,.3),top:menu?60:118,low:menu?24:34,id:floor(Math.random()*999)}
    if(typeof Sound!=='undefined')Sound.flare?.(bearing(t,p),d)
   }
   let a=f?visualTime-f.at:0,p=f&&place(a),k=f?level(p.k):0
   if(f&&p.k>1){f=null;next=visualTime+(menu?rnd(2,4):rnd(4,8));k=0}
   if(k>0)k*=.90+.06*sin(visualTime*23)+.04*sin(visualTime*51+2)
   moon=clamp(moon+(f&&a>RISE*.55?-delta/.7:delta/1.6),0,1);out[3]=k;this.p=f?p:null;this.k=k
   if(k<=0){sun.color.setHex(w.sun);sun.intensity=w.power*moon*this.lift;return Gfx.sunDir}
   out[0]=p.x;out[1]=p.y;out[2]=p.z;sun.color.setRGB(1,.90,.74);sun.intensity=4.6*k
   return tmpVector.set(p.x-sun.target.position.x,max(p.y-sun.target.position.y,22),p.z-sun.target.position.z).normalize()
  },
  draw(P){
   if(!f)return
   let a=visualTime-f.at,p=place(a),k=this.k,far=hypot(p.x-camera.position.x,p.z-camera.position.z),big=clamp(far/90,.8,2.2)
   if(a<RISE){let v=f.top*PI/2/RISE*cos(a/RISE*PI/2);for(let i=0;i<9;i++){let q=place(max(0,a-i*.05));P.add(q.x,q.y,q.z,.30+i*.10,.30,.29,.28,.34*(1-i/9),i)}P.add(p.x,p.y,p.z,.7*big,20*core(.6),13*core(.6),5*core(.5),1,0,1,1,1);streak(P,p.x,p.y,p.z,0,v,0,3,.10,16,8,2,.9);return}
   P.add(p.x,p.y,p.z,.62*big*(.85+.15*sin(visualTime*37)),70*core(.25),62*core(.25),46*core(.24),min(1,k*1.2),0,1,1,1);P.add(p.x,p.y,p.z,2.6*big,2.6*core(.45),2.2*core(.45),1.6*core(.45),.30*k,0,1,1,1)
   for(let i=0,n=quality?26:14,s=quality?.5:.9;i<n;i++){ // дым остаётся там, где ракета горела раньше, поэтому за ней тянется вверх длинный хвост
    let b=a-RISE-i*s;if(b<0)break;let q=place(a-i*s),r=wob(floor((a-RISE)/s-i)*3.7+f.id),up=i*s
    P.add(q.x+up*1.1+sin(up*.8+f.id)*.35*i*.3,q.y+up*.5+1.1,q.z-up*.45,.75+i*.30+r*.5,.24,.24,.25,.44*(1-i/n)*min(1,i*.6+.35)*(.3+.7*k),r*6+i*.4,0,.75+r*.6)
   }
   for(let i=0;i<7;i++){let w=visualTime*(.8+wob(i+f.id)*.5)+i/7,v=w%1,r=wob(floor(w)*3.3+i),q=wob(floor(w)*5.9+i*2);P.add(p.x+(r-.5)*6*v,p.y-v*v*20-v*2,p.z+(q-.5)*6*v,.15*big,22*core(.5),10*core(.5),2.6*core(.5),(1-v)*k,0,1,1.6,1)} // капают горящие капли
  }}
})()
// Фонари на столбах мастерских и крутящиеся маячки на крышах летучек. Погас, значит точка пока пуста. Ночью ближайшая площадка ещё и освещает всё вокруг
function lanterns(P,s,t){
 let night=Gfx.sky.now.night,yard=Gfx.share.yard,turn=Gfx.share.turn,near=75;yard[3]=0
 for(let p of s.world.sites){
  if(p.kind!=='shop'&&p.kind!=='repair'||p.ready>s.time)continue
  let g=props.get(p);if(!g||!g.visible)continue
  let o=g.position,c=cos(p.yaw||0),n=sin(p.yaw||0),at=(x,y,z)=>[o.x+x*c-z*n,o.y+y,o.z+x*n+z*c],d=dist(t,p),shop=p.kind==='shop',far=hypot(o.x-camera.position.x,o.z-camera.position.z),big=clamp(far/60,1,3),a=visualTime*4.3+p.id*1.7,bx=sin(a),bz=-cos(a)
  if(shop)for(let i of [-10,10])for(let j of [-10,10]){let q=at(i,3.24,j);P.add(...q,(night?.40:.30)*big,(night?20:6)*core(.4),(night?13.5:4.4)*core(.38),(night?6.4:2.4)*core(.34),night?1:.6,0,1,1,1);if(night)P.add(...q,2.6*big,2.0*core(.5),1.25*core(.5),.5*core(.5),.26,0,1,1,1)}
  else{let q=at(3,3.02,-1.5),x=camera.position.x-q[0],z=camera.position.z-q[2],l=hypot(x,z)||1,f=max(0,(x*bx+z*bz)/l)**14;P.add(...q,.34*big,9*core(.5),3.2*core(.4),.4,night?.8:.5,0,1,1,1);if(f>.02){P.add(...q,(.5+.9*f)*big,34*core(.4),14*core(.3),2*core(.3),f,0,1,1,1);if(night)P.add(...q,(2+5*f)*big,2.2*core(.5),.85*core(.5),.12,.42*f,0,1,1,1)}}
  if(night&&d<near){near=d;let q=shop?at(0,3.24,0):at(3,3.02,-1.5);yard.set([q[0],q[1],q[2],smooth(d,75,50)]);turn.set(shop?[c,n,10,0]:[bx,bz,0,0])}
 }
 if(night)for(let d of s.drops||[])if(d.site&&d.site.takenAt==null&&s.time-d.land<120){let q=dist(t,d);if(q<near){near=q;yard.set([d.x,ground(d.x,d.z)+2.2,d.z,smooth(q,75,50)*(.8+.2*sin(s.time*43)*sin(s.time*29+1))]);turn.set([1,0,-1,0])}}
}
// Фары: светят ночью. Луч из мягких пятен виден в дымке, у встречной машины слепит. Землю и стены освещает только фара своей машины
const LAMPS=[[1.32,1.84,-2.60],[1.32,1.73,-2.78],[1.32,1.67,-2.78]] // art/tank.py, lamp
function headlights(P,s,t,menu){
 let own=Gfx.share.lamp;own[3]=0;if(!Gfx.sky.now.night)return
 for(let [u,m] of actors){
  if(!m.g.visible)continue
  let mine=menu||u===t,[x,y,z]=LAMPS[u.era]||LAMPS[0];m.body.updateWorldMatrix(true,false);let M=m.body.matrixWorld,d=tmpVector.set(0,-.075,-1).transformDirection(M),dx=d.x,dy=d.y,dz=d.z
  for(let k of [-1,1]){
   let q=new T.Vector3(k*x,y,z).applyMatrix4(M),cx=camera.position.x-q.x,cy=camera.position.y-q.y,cz=camera.position.z-q.z,l=hypot(cx,cy,cz),face=(cx*dx+cy*dy+cz*dz)/l,glare=smooth(face,-.05,.9)
   for(let i=0,n=quality?16:9,e=16/n;i<n;i++){let j=i*e,g=.25+j*(.30+j*.062);P.add(q.x+dx*g,q.y+dy*g,q.z+dz*g,.42+g*.30,1.,.80,.50,(mine&&!menu?.055:.075)*e/(1+j*.22)*(1-i/n)*(quality?1:.4),0,1,1,1)}
   // Вблизи светится стекло фары, издали тот же свет слепит и кажется больше самой фары
   if(glare>0){P.add(q.x+dx*.1,q.y,q.z+dz*.1,.24+glare*.52*clamp(l/38,.06,1.1),15*core(.28),12*core(.27),7*core(.25),glare,0,1,1,1);P.add(q.x+dx*.2,q.y,q.z+dz*.2,(1.6+3*glare)*clamp(l/26,.30,2.4),1.,.80,.50,(quality?.34:.24)*glare*glare,0,1,1,1)}
  }
  if(mine){let q=new T.Vector3(0,y+.1,z-.2).applyMatrix4(M);own.set([q.x,q.y,q.z,menu?.8:1]);Gfx.share.beam.set([dx,dy,dz,0])}
 }
}
const smooth=(v,a,b)=>{let k=clamp((v-a)/(b-a),0,1);return k*k*(3-2*k)}
function disposeScene(){
 if(!scene)return
 sun.shadow.dispose()
 for(let m of [...actors.values(),...props.values()])freeInstances(m.g||m)
 for(let f of flocks)if(f.extra.length)for(let l of f.levels||[])for(let m of l.ms)m.geometry.dispose()
 scene.remove(crows.mesh,skyDome,puffs.mesh,flashLight,rain,serviceRing.mesh,strikes.mesh,blobs.mesh,...demolish.meshes)
 scene.traverse(o=>{if(o.isInstancedMesh)o.dispose()})
}
// Пока мира нет, за меню стоит то же небо и та же земля, только пустые: цвета кадра сверху вниз для каждой погоды. Снимает их qa/tools/backdrop.cjs
const BACK=['5c6064767a7e4a4d4e4143453739353e3e382a2a27','464c545b636b3b414635393e2f3433353836222424','7a7d7f83868862676a6065685055544344402c2c29','433f423f393d3c34353b3130372e2a42353029211f','7f83868a8d916b707653575d5a6068555b63434950','191e271a2029171c25171c231f26292d33371d2126']
 .map(s=>'linear-gradient('+[0,18,34,42,50,70,100].map((y,i)=>'#'+s.substr(i*6,6)+' '+y+'%')+') fixed #0b0c0a')
// Здесь только то, что нужно сразу: погода, свет, небо. Остальное строит raise
function initScene(s){
 disposeScene();useTerrain(s.world)
 scene=new T.Scene()
 let kind=skyOf(s.seed),w=Gfx.setWeather(kind),air=(w.haze[0]+w.haze[1]+w.haze[2])/3;document.body.style.background=BACK[kind];puffs.mesh.material.uniforms.uAir.value.set(...w.haze.map(v=>v/air*(w.night?.20:.40+.60*air/.243)));flares.reset(mode!=='play');Gfx.share.smoke.value=0;bolt.at=-9;bolt.next=visualTime+rnd(5,14)
 scene.fog=new T.FogExp2(0,w.thick+w.ember);scene.fog.color.copy(Gfx.sky.uHaze.value);scene.environment=airs[kind]||hollow
 fill=new T.HemisphereLight(w.top,w.under,w.fill);scene.add(fill);zoneMat.uniforms.uThick.value=w.thick;glintNow()
 sun=new T.DirectionalLight(w.sun,w.power);scene.add(sun,sun.target);rain.material.uniforms.uGust.value=w.gust
 sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;sun.shadow.normalBias=.05
 Object.assign(sun.shadow.camera,{left:-68,right:68,top:68,bottom:-68,near:4,far:330})
 sun.shadow.camera.updateProjectionMatrix()
 scene.add(crows.mesh,skyDome,puffs.mesh,flashLight,rain,serviceRing.mesh,strikes.mesh,blobs.mesh,...demolish.meshes);flashLight.intensity=0;serviceRing.reset();plume=[];strikes.reset();crash.reset();crows.reset(s)
 wall=new T.Mesh(zoneGeo[0],zoneMat);wall.frustumCulled=false;wall.renderOrder=2;trails.reset();scene.add(wall,trails.mesh,grassMesh??=grassField())
 actors=new Map();props=new Map();hiddenCrowns=new Set()
 tracers=Array.from({length:12},()=>{let o=new T.Mesh(shapes.box,tracerMat);o.visible=false;scene.add(o);return o})
 applyQuality();raising=raise(s,kind);if(begun&&Gfx.artHere())raiseFor(1e9);begun=true
}
// ---------- Мир порциями ----------
// Первый мир строится за спиной меню, по 26 мс на кадр: сначала шейдеры и фактуры, потом земля, а модели, когда приедет art.js.
// Следующие миры строятся сразу. Если бой начат раньше срока, доделываем не отвлекаясь. 'wait': делать пока нечего, ждём файл или драйвер
let raising=null,parts=null,spare=null,hurry=false,begun=false,sketched=false,sized=false
const hollow=Object.assign(new T.Texture(),{mapping:T.CubeUVReflectionMapping,image:{width:768,height:1024}}) // место для отражений: по нему шейдеры узнают размер
const brewed=()=>!renderer.info.programs.some(p=>!p.isReady())
function run(work,ms){ // закончена ли работа
 const end=performance.now()+ms;for(;;){const q=work.next();if(q.done)return true;if(q.value==='wait'||performance.now()>end)return false}
}
function raiseFor(ms){hurry=ms>1e3;if(raising&&run(raising,ms))raising=null;return !raising}
function* raise(s,kind){
 const w=s.world,from=performance.now()
 yield* Gfx.bake();yield* terrain(scene,w);waterway.build(scene,w);yield
 if(!sketched){yield* settled();sized=true;fitCanvas();yield;yield* sketch(w);sketched=true} // меню рисуется тем же видеопроцессом: сначала пусть закончит его
 while(!Gfx.artHere()){calm();yield 'wait'}
 yield* Art.open()
 dressFoes(s.seed,kind,s.tanks[0].paint);yield* landscape(scene,w);yield;addDetail(scene,w);yield;cacheMap??=mapBase(w);yield
 while(!hurry&&performance.now()-from<20000&&(Gfx.coming()||chores)){calm();yield 'wait'}
 scene.environment=airs[kind]??=Gfx.environment(renderer);spare??=later()
}
// Дела на время ожидания. Репетиция прицела и карточек (hud.js) занимает видеопроцесс на четверть секунды: пусть это будет, когда шейдеры почти собраны.
// Список входов каждого шейдера спрашиваем до выгрузки моделей и когда видеопроцесс свободен: ответа ждут за всей его очередью
let chores=(function*(){
 while(renderer.info.programs.filter(p=>!p.isReady()).length>3)yield 'wait'
 rehearse();for(let i=0;i<4;i++)yield 'wait'
 while(!brewed())yield 'wait'
 yield* settled();for(const p of renderer.info.programs){p.getUniforms();p.getAttributes();yield}
})()
const calm=()=>{if(sketched&&chores&&run(chores,14))chores=null}
// Мир показан, игрок в меню. Понемногу готовим то, что понадобится в бою: остальные модели и шейдеры воды, если первая карта без реки
function* later(){yield* Art.rest();for(const m of waterway.cloth()){brew(swatch(m,m.isMeshLambertMaterial,1));yield}}
// Заготовка: пустая сетка с нужным материалом, по ней драйвер соберёт тот же шейдер, что у модели
const swatch=(()=>{
 const g=new T.BufferGeometry();for(const [k,n] of [['position',3],['normal',3],['color',4],['uv',2]])g.setAttribute(k,new T.BufferAttribute(new Float32Array(n*3),n))
 return (m,many,tint)=>{const o=many?new T.InstancedMesh(g,m,1):new T.Mesh(g,m);if(many&&tint)o.instanceColor=new T.InstancedBufferAttribute(new Float32Array(3),3);return o}
})()
// Холст для сборки подставной: настоящий требует ответа видеопроцесса, а тот ещё занят меню, и страница стояла бы четверть секунды
function brew(o,bare){
 const f=scene.fog,real=renderer.getRenderTarget;if(bare)scene.fog=null;renderer.getRenderTarget=()=>quality?hollow:null
 try{renderer.compile(o,camera,scene)}finally{renderer.getRenderTarget=real;scene.fog=f}
}
// Сборка шейдеров занимает у драйвера секунду-две, а на слабой машине и больше. Начинаем сразу, по пустым сеткам с теми же материалами, пока модели ещё едут.
// Тяжёлые первыми. Полон ли набор, проверяет qa/tools/brew.cjs: при показе мира новых программ появляться не должно
function* sketch(w){
 yield
 const one=m=>swatch(m),many=(m,tint)=>swatch(m,1,tint),armor=armorPool[0]||armorMat(),tube=tubePool[0]||tubeMat();if(!armorPool.length){armorPool.push(armor);tubePool.push(tube)}
 for(const o of [one(armor),many(armor),one(tube),one(landMat),many(artMat,1),one(artMat),many(leafy,1),many(needles,1),...demolish.meshes,grassMesh,...w.river?waterway.cloth().map(m=>m.isMeshLambertMaterial?many(m,1):one(m)):[],many(wireMat),...scene.children.filter(o=>o.isMesh)]){brew(o);yield}
 if(quality)post.warm();Gfx.inhale(renderer);yield
 if(renderer.shadowMap.enabled)for(const [o,side,map] of [[one(),T.BackSide],[many(),T.BackSide],[many(null,1),T.BackSide],[many(null,1),T.DoubleSide,Gfx.cards()[0]]]){ // тень: те же настройки, что выбирает библиотека
  o.material=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side,...map&&{map,alphaTest:.4}});brew(o,true);yield
 }
}
// Видеокарта догнала страницу. Без этого главный поток убегает вперёд, а потом стоит и ждёт её всю сразу
function* settled(){
 const gl=renderer.getContext(),f=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();while(!hurry&&gl.getSyncParameter(f,gl.SYNC_STATUS)!==gl.SIGNALED)yield 'wait';gl.deleteSync(f)
}
// Первая отрисовка отправляет в видеокарту 25 МБ. Делаем это частями, холст пока прозрачен
function* unveil(){
 for(const t of [Gfx.surf,Gfx.noise,Gfx.gravel,...Gfx.cards(),heightTex,riverTex,trodTex])renderer.initTexture(t)
 yield* settled()
 const all=[],PART=36;scene.traverse(o=>{if(o.isMesh&&o.visible)all.push([o,o.layers.mask])})
 for(let i=0;i<all.length;i+=PART){
  all.forEach(([o],k)=>{if(k<i||k>=i+PART)o.layers.mask=0});renderer.setRenderTarget(quality?post.main:null);renderer.render(scene,camera);renderer.setRenderTarget(null)
  for(const [o,m] of all)o.layers.mask=m;yield* settled()
 }
}
// Все шейдеры сцены собираем разом перед первым кадром: драйвер делает это параллельно, загрузка короче.
// Скрытое (трассер, след попадания, граница зоны) тоже входит, иначе первый выстрел замирал на 150 мс.
// Одной сборки мало: видеодрайвер доделывает программу при первой отрисовке. Поэтому рисуем их разок глубоко под землёй.
let cold=true,undo=null,brewing=0,worldShown=false
// Меню мира не ждёт: оно уже на экране, а мир проступает за ним из темноты, когда всё готово.
// В бою пустой кадр хуже остановки, поэтому там рисуем сразу, и ждёт уже драйвер
function curtain(menu){ // поднят ли занавес
 let look=renderer.domElement.style
 if(cold){undo?.();undo=warmUp();brewing=performance.now();parts=menu&&!worldShown?unveil():null}
 if(menu&&undo&&(performance.now()-brewing<15000&&!brewed()||parts&&!run(parts,20))){look.transition='none';look.opacity=0;return false}
 parts=null;if(look.opacity==='0'){look.transition=menu?'opacity 1.1s ease-out':'none';look.opacity=1}
 if(!worldShown){worldShown=true;window.dispatchEvent(new Event('rubezh:world'))}
 return true
}
function warmUp(){
 cold=false
 if(quality)post.warm()
 renderer.setRenderTarget(quality?post.main:null);renderer.compile(scene,camera)
 let back=[]
 for(let o of [strikes.mesh,serviceRing.mesh,tracers[0],wall,rain,...demolish.warm()])if(!o.visible){
  let y=o.position.y,cull=o.frustumCulled;back.push(()=>{o.visible=false;o.position.y=y;o.frustumCulled=cull})
  o.visible=true;o.frustumCulled=false;o.position.y=-900
 }
 return ()=>back.forEach(f=>f())
}
// Ступени внутри высокого качества: 3 полная, 2 экономная, 1 без сглаживания и теней. Игра сама спускается, если кадры идут дольше 22 мс
let tier=3,pace={at:0,sum:0,n:0,skip:60,calm:0,trial:false}
// Лёгкий режим (телефоны) подбирает ширину картинки сам: 720, 960, 1280, 1600 точек. Вверх только пробует: стало хуже — вернётся и до следующего запуска не полезет
const LITE=[720,960,1280,1600]
let lite=3,liteTop=4
try{tier=clamp(+localStorage.getItem('rubezh.tier')||3,1,3);lite=clamp(+localStorage.getItem('rubezh.lite')||3,1,4);liteTop=min(4,lite+1)}catch(e){}
function watchPace(){
 let now=performance.now(),d=now-pace.at;pace.at=now
 if(document.hidden||d>400){pace.skip=60;pace.sum=pace.n=0;return}
 if(pace.skip-->0)return
 pace.sum+=d;if(++pace.n<80)return
 let mean=pace.sum/pace.n;pace.sum=pace.n=0
 if(quality){if(mean>22&&tier>1){tier--;pace.skip=60;try{localStorage.setItem('rubezh.tier',tier)}catch(e){}applyQuality()}return}
 let was=lite
 if(mean>(pace.trial?19.5:24)&&lite>1){liteTop=--lite;pace.calm=0}else if(mean<17.6&&lite<liteTop){if(++pace.calm>3){lite++;pace.calm=0}}else pace.calm=0
 pace.trial=lite>was;if(lite!==was){pace.skip=30;try{localStorage.setItem('rubezh.lite',lite)}catch(e){}fitCanvas()}
}
function fitCanvas(){
 if(!sized)return // размер холста видеопроцесс меняет сразу, а он сначала должен нарисовать меню: см. raise
 renderer.setPixelRatio(quality?min([.8,1,1.35][tier-1],devicePixelRatio,[1100,1600,1920][tier-1]/innerWidth):min(devicePixelRatio,LITE[lite-1]/innerWidth))
 renderer.setSize(innerWidth,innerHeight)
}
const glintNow=()=>{Gfx.share.glint.value=quality&&tier>1?Gfx.sky.now.glint:.10} // самый яркий блик на мокрой земле
function applyQuality(){
 let shadows=!!quality&&tier>1;renderer.shadowMap.enabled=shadows;sun.castShadow=shadows;glintNow();Gfx.share.edge.value=quality?.42:.20
 let size=tier>2?2048:1024;if(sun.shadow.mapSize.x!==size){sun.shadow.mapSize.set(size,size);sun.shadow.map?.dispose();sun.shadow.map=null}
 if(quality)for(const f of flocks)if(f.levels)f.fill()
 post.samples=[0,2,4][tier-1];flockView[0]=1e9
 renderer.toneMappingExposure=Gfx.exposure*(quality?1:1.15) // в лёгком режиме нет ореолов, без прибавки тени на телефоне глухие
 fitCanvas();cold=true
}
// Ступень подробности по расстоянию. В лёгком режиме самой подробной нет, а простая начинается ближе
function farness(d,zoom,near,mid){let k=zoom?2.7:1;return quality&&d<(near*k)**2?0:d<(mid*k*(quality?1:.5))**2?1:2}
// Камера на пружинах. Отъезд от стен, высота, склон и прицел меняются с плавным разгоном, скачок бывает только при смене машины или боя
const rig={key:null,world:null,x:0,z:0,back:0,base:0,y:0,scope:0,reach:64}
function spring(k,to,time,dt){ // скорость непрерывна, перелёта нет
 let w=2/time,x=w*dt,e=1/(1+x+.48*x*x+.235*x*x*x),c=rig[k]-to,v=rig['~'+k]||0,q=(v+w*c)*dt;rig['~'+k]=(v-w*q)*e;return rig[k]=to+(c+q)*e
}
// Чем ближе камера, тем она ниже: своя машина остаётся в нижней части кадра, а не уходит под него
const rise=(height,d)=>min(height,3.1+d*.25)
function boomRoom(w,t,yaw,base,top,back){ // сколько места за машиной до первой преграды, с точностью до сантиметров
 // Через грузовик и ящики (ниже 3,6 м) камера смотрит сверху: она сама всегда выше их крыши. К дому не приближается
 const blocked=d=>{let p=point(t,yaw,-d),h=ground(p.x,p.z)+1.1;nearBlocks(w,p.x,p.z,1,b=>{if(abs(b.x-p.x)<b.w+1&&abs(b.z-p.z)<b.l+1&&(t.hp>0||hypot(b.x-t.x,b.z-t.z)>3.5))h=max(h,b.y+b.h+(b.h<3.6?-.9:3.3))});return mix(base+2.8,top,d/back)<h}
 let clear=0;for(let i=1;i<=14;i++){let d=back*i/14;if(blocked(d)){let hi=d;for(let k=0;k<6;k++){let m=(clear+hi)/2;if(blocked(m))hi=m;else clear=m}return max(1.7,clear-.35)}clear=d}
 return back
}
// Высота крыши над точкой: конёк идёт вдоль длинной стороны
const roofTop=(b,p)=>b.y+b.h+(b.fallen!=null?1:/home|barn/.test(b.kind)?3.5*(1-min(1,b.w>=b.l?abs(p.z-b.z)/b.l:abs(p.x-b.x)/b.w)):b.kind==='hangar'?1.8:b.h<3.6?0:.6)
// Твёрдый предел: на этом расстоянии камера уже внутри стены или крыши. При резком развороте пружина не успевает, и без предела экран чернеет
function wallRoom(w,t,yaw,base,height,back){
 const inside=d=>{let p=point(t,yaw,-d),y=base+rise(height,d);return nearBlocks(w,p.x,p.z,.5,b=>!b.shape&&abs(b.x-p.x)<b.w+.45&&abs(b.z-p.z)<b.l+.45&&(t.hp>0||hypot(b.x-t.x,b.z-t.z)>3.5)&&y<roofTop(b,p)+.35)}
 for(let d=1;d<back;d+=.6)if(inside(d)){let lo=max(0,d-.6),hi=d;for(let k=0;k<4;k++){let m=(lo+hi)/2;if(inside(m))hi=m;else lo=m}return max(1.6,lo)}
 return back
}
function updateScene(s,t,yaw,zoom,pitch,menu,delta){
 if(raising&&!raiseFor(menu?26:1e9)){renderer.domElement.style.opacity=0;return {contacts:[],lock:null}}
 if(spare&&worldShown&&run(spare,menu?6:1e9))spare=null
 let w=s.world;let base=ground(t.x,t.z)
 demolish.update(s,t);if(!menu){watchPace();crash.update(s,t)}visualTime+=delta;Gfx.share.time.value=visualTime
 let x=sin(yaw),z=-cos(yaw),key=menu?'menu':t.id,vx=t.x-rig.x,vz=t.z-rig.z,snap=rig.key!==key||rig.world!==w||hypot(vx,vz)>8,to=(k,v,time)=>snap?(rig['~'+k]=0,rig[k]=v):spring(k,v,time,delta)
 let turn=snap||menu||delta<=0?0:clamp(wrap(yaw-(rig.yaw??yaw))/delta,-14,14);rig.turn=snap?0:mix(rig.turn||0,turn,.5) // как быстро крутят взгляд
 Object.assign(rig,{key,world:w,x:t.x,z:t.z,yaw})
 let aimed=zoom&&!menu?1:0;to('scope',aimed,.10);to('strain',menu?0:t.charge||0,.14); // сильный выстрел: взгляд сжимается, на упоре машину трясёт
 if(abs(rig.scope-aimed)<.003)rig.scope=aimed
 let scope=rig.scope,away=s.after>0&&!menu?1-s.after/2.8:0;away*=away*(3-2*away);yaw+=away*.22;if(away){x=sin(yaw);z=-cos(yaw)} // после гибели камера отходит и ведёт вокруг
 let height=menu?6.0:mix(6.9,3.5,scope)+away*2.6,full=menu?17.6:mix(17.2,4.2,scope)+away*6
 if(menu)pitch=-.067
 let sinceShot=s.time-t.shot,force=1+1.5*(t.lastPower||0),shake=force*(sinceShot<.035?max(0,sinceShot/.035):max(0,1-(sinceShot-.035)*3.6)**1.5)
 let focusDist=mix(64,138,scope)
 let contacts=s.tanks.filter(u=>visible(s,t,u)||t.hp<=0&&s.after>0&&u.hp>0&&d2(t,u)<22500&&!masked(s,t,u)) // свой остов закрывает обзор, но убийцу видно до конца
 let lock=targetAt(s,t,yaw,contacts)
 to('reach',lock?dist(t,lock):focusDist,.55);to('base',base,.16)
 let dest=point(t,yaw,rig.reach)
 let groundTarget=menu?base+1.86:ground(dest.x,dest.z)+1.86
 to('focus',clamp((groundTarget-rig.base-1.86)/max(12,rig.reach),-.24,.24),.40);focus=rig.focus
 let targetY=rig.base+1.98+focus*focusDist+pitch*focusDist
 // Дом за спиной замечаем заранее: по соседним направлениям и по месту, где машина будет через треть секунды
 let far=point(t,yaw,-full),top=max(base+height,ground(far.x,far.z)+2.7),room=boomRoom(w,t,yaw,base,top,full)
 if(!menu){
  for(let [a,g] of [[.10,.75],[-.10,.75],[.24,.42],[-.24,.42]])room=min(room,mix(full,boomRoom(w,t,yaw+a,base,top,full),g))
  if(abs(rig.turn)>.8)for(let q of [.05,.10,.17])room=min(room,boomRoom(w,t,yaw+rig.turn*q,base,top,full)) // куда взгляд придёт через миг
  let k=snap||delta<=0?0:min(20,.34/delta);if(k&&hypot(vx,vz)*k>1.5)room=min(room,mix(full,boomRoom(w,{x:t.x+vx*k,z:t.z+vz*k},yaw,base,top,full),.9))
 }
 to('back',room,room<rig.back?.17/(1+min(9,abs(rig.turn))*.22):.55)
 if(!menu){let hard=wallRoom(w,t,yaw,rig.base,height,rig.back);if(hard<rig.back){rig.back=hard;rig['~back']=min(0,rig['~back']||0)}}
 let back=rig.back,eye=point(t,yaw,-back),lift=max(rig.base+rise(height,back),ground(eye.x,eye.z)+(scope>.5?1.5:2.4))
 to('y',lift,.17);let eyeY=max(rig.y,ground(eye.x,eye.z)+1.1)
 let near=0,since=0;if(!menu)for(let f of s.fx)if(f.type==='blast'){let g=s.time-f.at,d=dist(f,t),q=d<90?max(0,1-g*1.9)*(1-d/90)**1.6:0;if(q>near){near=q;since=g}}
 if(!menu)for(let [p,g] of props)if(g.userData.toss){let q=s.time-p.at-g.userData.toss.T,d=dist(p,t),e=q>0&&q<.5&&d<45?.62*max(0,1-q*2.6)*(1-d/45):0;if(e>near){near=e;since=q}} // сорванная башня рухнула рядом
 if(!menu)for(let [e,q] of [crash.jolt(s,t),demolish.jolt(s,t),waterway.jolt(s,t)])if(e>near){near=e;since=q} // упёрлись с ходу, рядом рухнул дом
 let jolt=menu?0:max(0,1-(s.time-t.hurt)*4) // толчок при пробитии: в лёгком режиме красной виньетки нет
 // Начало боя: камера плавно спускается к машине сверху, и видно, куда попал. Ехать и целиться можно сразу
 let fall=menu||!s.human||s.time>2.7||t.hp<=0?0:1-s.time/2.7;fall*=fall*(3-2*fall)
 camera.position.set(eye.x-x*23*fall+near*near*.30*sin(since*53),eyeY+23*fall+shake*.2+jolt*jolt*.30*sin((s.time-t.hurt)*48)+near*near*.42*sin(since*41)+rig.strain**3*.022*sin(visualTime*71),eye.z-z*23*fall) // тряска начинается с нуля, а не рывком
 clearSightline(w,t,eye,s.time);animateNature(s,[t,...contacts]);crows.update(s,t,yaw,menu,delta)
 waterway.update(s,t,contacts);updateFlocks(camera,yaw,!!zoom) // пролёты моста двигаются до выгрузки копий, иначе картинка отстаёт на кадр
 camera.fov=menu?44:mix(53,23,scope)*(1-.085*rig.strain)+shake
 camera.setViewOffset(innerWidth,innerHeight,menu?-innerWidth*.188:0,0,innerWidth,innerHeight);camera.lookAt(t.x+x*focusDist,targetY,t.z+z*focusDist);camera.updateProjectionMatrix();camera.updateMatrixWorld()
 Gfx.share.now.value=s.time;Gfx.share.px.value=2*Math.tan(camera.fov*PI/360)/max(1,renderer.domElement.height)
 skyDome.position.copy(camera.position)
 sun.target.position.set(round((t.x+x*(zoom?0:22))/2)*2,base,round((t.z+z*(zoom?0:22))/2)*2);sun.position.copy(sun.target.position).add(tmpVector.copy(flares.update(t,yaw,menu,delta)).multiplyScalar(165))
 wall.visible=!menu;wall.position.set(0,0,0);Gfx.share.zone.value.set(s.zone.x,s.zone.z,menu?1e5:max(.1,s.zone.r))
 zoneMat.uniforms.uTurn.value=(round(atan2(camera.position.z-s.zone.z,camera.position.x-s.zone.x)/TAU*FRONT)/FRONT+.5)*TAU
 { // за огнём дым со всех сторон: туман гуще и темнее, неба почти не видно. То же самое, когда круг вот-вот сомкнётся
  let off=dist(camera.position,s.zone)-s.zone.r,out=menu?0:clamp(max((off+4)/34,(28-s.zone.r)/22),0,1);wall.geometry=zoneGeo[quality?+(off>4.5):2];out*=out*(3-2*out);Gfx.share.smoke.value=out;scene.fog.density=mix(Gfx.sky.now.thick,.0072,out)+Gfx.sky.now.ember;scene.fog.color.copy(Gfx.sky.uHaze.value).lerp(smokeColor,out*.92);lightning()
 }
 rain.visible=!zoom&&(!quality||tier>1);rain.geometry.instanceCount=round((quality?4200:1100)*(Gfx.sky.now.rain||(Gfx.sky.now.snow||0)*.8));blobs.begin(!quality||tier<2)
 if(grassMesh){grassMesh.visible=(!!quality||lite>1)&&!zoom;grassMesh.geometry.instanceCount=quality?[5000,10500,20000][tier-1]:[0,1800,3400,4800][lite-1]}
 for(let original of s.tanks){
  let u=menu&&original.id===0?t:original
  let m=actors.get(original)
  let show=menu?u.id===0:u.hp>0&&(u===t?(!zoom&&back>1.5):contacts.includes(u))
  if(!menu&&u.hp>0&&d2(u,t)<260)trails.move(u,!show&&u!==t,s.world)
  if(!show){if(m)m.g.visible=false;continue}
  if(!m||m.key!==vehicleKey(u)){
   // Новая модель берёт общие детали раньше, чем старая их отпустит
   let old=m;m=vehicle(u,s.human&&u.id===0);if(old){m.run.odo=old.run.odo;freeInstances(old.g)}
   scene.add(m.g);actors.set(original,m)
  }
  m.tint(u.paint);m.rings(u.kills)
  m.g.visible=true;m.detail(u===t?quality?0:1:farness(d2(u,t),zoom,42,120))
  m.g.position.set(u.x,ground(u.x,u.z),u.z)
  let a=point(u,u.yaw,2),b=point(u,u.yaw,-2),c=point(u,u.yaw+PI/2,2),d=point(u,u.yaw-PI/2,2)
  // На мосту гусеница может свисать за настил: дно реки ей не опора, иначе машину кренит на 40 градусов (нашёл Codex)
  const deck=w.river&&bridgeAt(w,u.x,u.z),rest=deck?.hp>0?p=>abs(deck.yaw?p.x-deck.x:p.z-deck.z)<=deck.l?deck.y:landHeight(p.x,p.z):p=>ground(p.x,p.z)
  m.g.rotation.set(Math.atan((rest(a)-rest(b))/4),-u.yaw,Math.atan((rest(c)-rest(d))/4),'YXZ')
  m.tower.rotation.y=u.yaw-u.gun
  // Гусеницы крутятся по реальной скорости бортов, корпус клюёт при разгоне и выстреле
  let dt=min(delta,.1),spin=dt>0?wrap(u.yaw-(m.yaw??u.yaw))/dt:0,v0=m.v??u.v;m.v=mix(v0,u.v,1-Math.exp(-dt*14));m.yaw=u.yaw;m.spin=mix(m.spin||0,spin,1-Math.exp(-dt*10))
  let acc=dt>0?(m.v-v0)/dt:0
  if(dt>0){m.run.odo[0]+=(u.v+spin*1.86)*dt;m.run.odo[1]+=(u.v-spin*1.86)*dt;m.roll()}
  let hard=1+.8*(u.lastPower||0),kick=hard*max(0,1-(s.time-u.shot)*2.4/hard),rel=u.gun-u.yaw,rough=min(1,abs(u.v)/16)*.011
  let wantX=clamp(acc*.0045,-.05,.05)+kick*kick*.034*cos(rel)+rough*sin(visualTime*9+u.id),wantZ=clamp(spin*u.v*.0022,-.04,.04)+kick*kick*.03*sin(rel)+rough*.6*cos(visualTime*7.3+u.id)
  m.px=mix(m.px||0,wantX,1-Math.exp(-dt*9));m.pz=mix(m.pz||0,wantZ,1-Math.exp(-dt*9))
  let [hitX,hitZ]=menu?[0,0]:crash.rock(s,u),tiltX=m.px+hitX,tiltZ=m.pz+hitZ
  m.body.rotation.set(tiltX,0,tiltZ);blobs.add(m.g)
  // Ствол держит угол, как бы ни стоял и ни качался корпус
  m.barrel.rotation.x=Math.atan(solution(u,u===t?targetAt(s,u,u.gun,contacts):u.ai.target).slope)-(tiltX+m.g.rotation.x)*cos(rel)-(tiltZ+m.g.rotation.z)*sin(rel)
  m.barrel.position.z=.47*max(0,1-(s.time-u.shot)*3.1)*min(1.4,hard)-.10*(u.charge||0)
 }
 blobs.end()
 for(let p of w.sites){
  if(p.kind==='drop')continue // ящик с самолёта рисует drop.js: он виден ещё в воздухе
  if(d2(p,t)>420**2){let m=props.get(p);if(m)m.visible=false;continue}
  if(!props.has(p)){let u=p.kind==='scrap'&&s.tanks.find(u=>u.name===p.owner);if(u&&!scars.has(p))scars.set(p,Object.assign(scarsOf(u),{gun:u.m[0],plates:u.m[1]>0}));let g=siteModel(p);g.userData.born=s.time;scene.add(g);props.set(p,g)}
  let m=props.get(p);m.visible=true;m.userData.toss?.update(s.time-p.at);m.userData.detail?.(farness(d2(p,t),zoom,34,95))
 }
 airlift.update(s,t,menu,delta);serviceRing.update(s,t,yaw,menu,delta)
 effects(s,t,contacts,menu);updateGrass(camera,t,contacts);trails.tick(visualTime,camera.position.x,camera.position.z,tmpVector.subVectors(sun.position,sun.target.position))
 let hurt=menu?0:clamp(1-(s.time-t.hurt)*1.6,0,.75)
 renderer.info.reset();if(!curtain(menu))return {contacts,lock}
 if(quality)post.render(scene,camera,hurt,visualTime)
 else{renderer.setRenderTarget(null);renderer.render(scene,camera)}
 undo?.();undo=null
 return {contacts,lock}
}
// Дым, огонь, искры и пыль. Всё одним вызовом отрисовки.
const wob=n=>{let v=sin(n*91.7+13.3)*4371.13;return v-floor(v)}
// Пламя: языки стоят на месте и дышат, клочья отрываются и гаснут, выше летят искры
// В лёгком режиме каждый язык проходит тонмаппинг отдельно, и слои складываются в белую бумагу. Поэтому там они втрое тусклее, а зелёного впятеро меньше: иначе края лимонные
const flameHeat=()=>quality?1:.55,flameGold=()=>quality?1:.55
function flame(P,x,y,z,s,e,id){
 // Костёр из трёх полотнищ на разной глубине: каждое живёт само, вместе дают объём. В лёгком режиме слои складываются уже после тонмаппинга, поэтому их два и жёлтого меньше
 for(let k=0;k<(quality?3:2);k++){let r=wob(id+k*3),q=wob(id+k*7),w=s*[2.3,1.55,1.3][k]*(.92+.08*sin(visualTime*3.1+k*2)),h=[1.42,1.55,1.3][k];P.add(x+(r-.5)*s*[.1,1.1,1.5][k],y-s*.12+w*h*.5,z+(q-.5)*s*[.1,.9,1.4][k],w,[1.12,.98,.92][k]*(quality?1:.9),quality?1:.80,wob(id+k*11)+k,e,0,1,h,4)}
 for(let k=0;k<7;k++){let r=wob(id+k*5),v=(visualTime*(.35+r*.35)+k/7)%1;P.add(x+(r-.5)*s+sin(v*7+k*3)*.35+v*v*2.2,y+s*1.1+v*(3.2+r*3),z+(wob(id+k*11)-.5)*s-v*v*1.0,.085,14,5.5,1.2,(1-v)*e,0,1,1,1)}
}
// Искра-штрих: мягкая точка, вытянутая вдоль скорости так, как её видит камера
const viewRight=new T.Vector3(),viewUp=new T.Vector3()
const core=(soft=.22)=>quality?1:soft // в лёгком режиме нет свечения вокруг яркого, сверхбелое ядро даёт диск с резким краем
function streak(P,x,y,z,vx,vy,vz,len,w,r,g,b,a){
 let sx=vx*viewRight.x+vy*viewRight.y+vz*viewRight.z,sy=vx*viewUp.x+vy*viewUp.y+vz*viewUp.z,l=hypot(sx,sy)
 // Тонкая, но не тоньше пикселя с четвертью: широкая и яркая похожа на палочку, слишком тонкая вдали мерцает
 w=max(w*.55,Gfx.share.px.value*1.25*hypot(x-camera.position.x,y-camera.position.y,z-camera.position.z))
 const h=quality?1:.17;P.add(x,y,z,w,r*.62*h,g*.58*h*(quality?1:.8),b*.5*h,a,atan2(-sx,sy),1,max(1,len*1.25*l/max(.01,hypot(vx,vy,vz))/w),1) // без свечения сверхбелая искра в лёгком режиме становилась лимонной палочкой
}
// Язык пламени из точки в сторону v: широкое основание у точки, рваное остриё впереди
function jet(P,x,y,z,vx,vy,vz,len,w,heat,a){
 let sx=vx*viewRight.x+vy*viewRight.y+vz*viewRight.z,sy=vx*viewUp.x+vy*viewUp.y+vz*viewUp.z,l=hypot(sx,sy),m=len*.44
 P.add(x+vx*m,y+vy*m,z+vz*m,w,heat,heat*.44,heat*.10,a,atan2(-sx,sy),1,max(1.05,len*l/w),2)
}
// Рваный огонь из точки: языки разной длины расходятся конусом вокруг оси (ax,ay,az), длинных мало. wide: 0 узкий пучок, 1 полусфера
function burst(P,x,y,z,ax,ay,az,wide,n,len,w,heat,a,id){
 let l=hypot(ax,ay,az)||1,bx=-az,bz=ax,b=hypot(bx,bz);ax/=l;ay/=l;az/=l;if(b<.01){bx=1;bz=0;b=1}bx/=b;bz/=b
 let cx=ay*bz,cy=az*bx-ax*bz,cz=-ay*bx
 for(let i=0;i<n;i++){let r=wob(id+i*3.1),q=wob(id+i*5.3),h=wob(id+i*7.7),f=(i+q*.8)/n*TAU+id,o=wide*PI/2*Math.sqrt(.12+.88*r),c=cos(o),k=sin(o),u=cos(f)*k,v=sin(f)*k;jet(P,x,y,z,ax*c+bx*u+cx*v,ay*c+cy*v,az*c+bz*u+cz*v,len*(.42+h*h*.75),w*(.7+q*.8),heat,a)}
}
// Выстрел: раскалённая точка у среза, языки вперёд по стволу и вбок через окна тормоза, рваный клуб газов остывает в дым. Возвращает силу света
function muzzleBlast(P,f,age,id,dx,dz,own,era){
 let {x,y,z}=f,v=age/f.span,e=1-v,aim=own&&camera.fov<30,hard=f.power||0,size=([1,1.18,1.42][era]||1)*(aim?.42:1)*(1+.55*hard),few=quality?1:.6,go=1-Math.exp(-age*30)
 if(aim)y-=.75 // в прицеле вспышка маленькая и ниже перекрестия, иначе она закрывает цель
 let far=clamp((hypot(x-camera.position.x,z-camera.position.z)-60)/200,0,1)*(aim?0:1),q=1-age/.085
 if(q>0){
  P.add(x+dx*.5,y,z+dz*.5,(1.0+age*8+far*3.4)*size,(15+9*far)*core(),(8+5*far)*core(),3*core(),q*q,0,1,1,1)
  // Со спины огонь виден вдоль ствола, поэтому языки короче, шире и гаснут раньше клуба: длинные торчали из него рогами
  let l=own&&!aim?.50:1;burst(P,x+dx*.1,y,z+dz*.1,dx,.04,dz,own?.52:.36,quality?own?12:8:5,3.9*(.45+.55*go)*size*(1+far)*l,.95*size*(1+far)*(l<1?1.30:1),(5+5*q)*(1+far)*core(.45),min(1,l<1?q*q*1.5:q*1.7),id)
  for(let s of [-1,1])for(let i=0;i<(era||hard>.2?2:1);i++){let r=wob(id+i*13+s),c=.22+r*.35,g=cos(c),b=-.35+i*.45;jet(P,x-dx*.35,y,z-dz*.35,(dx*sin(b)-dz*s*cos(b))*g,sin(c)*.6,(dz*sin(b)+dx*s*cos(b))*g,(1.0+r*1.5+hard*1.3)*(.4+.6*go)*size,(.5+r*.3)*size,(10+6*q)*core(.45),min(1,q*1.5))}
 }
 for(let i=0,n=round(14*few);i<n;i++){ // клуб раскалённых газов: у среза жарче, края темнеют первыми
  let r=wob(id+i),q=wob(id*3+i),h=wob(id+i*17),d=(.25+i/n*4.6)*go*size,side=(r-.5)*(1.2+i/n*2.0)*go*size
  P.add(x+dx*d-dz*side,y+(q-.40)*(.8+i/n*1.2)*go*size+v*.35,z+dz*d+dx*side,(.50+go*(.65+r*.85)+v*.75)*size,clamp(1.10-v*(1.05+q*.75)-i/n*.30-h*.12,0,1),.095+.045*h,0,.96*min(1,e*3.2),r*6+age*(q-.5)*9,0,.75+h*.6,3)
 }
 if(hard>.2&&!aim)for(let side of [-1,1])for(let i=0;i<5;i++){ // сильный выстрел: газы бьют и через окна дульного тормоза
  let r=wob(id+i*13+side),d=(.5+i*.75)*go*hard*size;P.add(x-dx*.5-dz*side*d,y+(r-.4)*.6*go,z-dz*.5+dx*side*d,(.55+go*(.6+r*.6)+v*.5)*size,clamp(1.05-v*(1.1+r*.6)-i*.09,0,1),.18,0,.9*min(1,e*2.6),r*6,0,1,3)}
 for(let i=0,n=12+round(10*hard);i<n;i++){let r=wob(id+i*7),q=wob(id+i*11),w=26+q*30,vx=dx*w-dz*(r-.5)*22,vy=(q-.4)*13,vz=dz*w+dx*(r-.5)*22;streak(P,x+vx*age,y+vy*age,z+vz*age,vx,vy,vz,.9+q,.09,18,9,2.6,e)}
 return e*e*(era===2?1.35:1.1)*(1+.6*hard) // свет гаснет вместе с огнём, а не после него
}
// Пороховой дым и сбитая со скоса грязь живут дольше самой вспышки. Свой дым бледнее и быстрее уходит вбок, чтобы не закрывать прицел
function muzzleSmoke(P,u,y,since,own){
 let m=point(u,u.shotGun??u.gun,5.4+u.era),a=u.shotGun??u.gun,dx=sin(a),dz=-cos(a),id=u.shot*7+u.id*3,hard=u.lastPower||0,span=(own?1.35:2.5)*(1+.35*hard),k=since/span,size=[1,1.18,1.4][u.era]*(1+.5*hard),n=quality?9:6
 if(k<1&&since>.05)for(let i=0;i<n;i++){
  let r=wob(id+i),q=wob(id+i*5),h=wob(id+i*11),go=1-Math.exp(-since*(2.4+h*2.2)),d=(i/n*5.4+.3)*go*size*(own?.8:1),side=(r-.5)*(2.2+i/n*3.4+since*1.1)*go*size,c=.165+q*.065
  P.add(m.x+dx*d-dz*side+since*since*.45+since*(.3+h*.7),y+2.3+(q-.4)*(1.5+since*.9)*go+since*(.25+h*.5),m.z+dz*d+dx*side-since*(.2+q*.5),(.8+go*(1.3+r*1.9)+since*(.5+h*.6))*size,c,c*.985,c*.96,(own?.26+.10*hard:.54)*(.55+h*.45)*(1-k)*(1-k)*min(1,since*14),r*6+since*(q-.5)*1.1,0,.72+h*.6)
 }
 if(since<1.1)for(let i=0,l=quality?10:5;i<l;i++){ // воздух бьёт в землю под дульным срезом
  let r=wob(id+i*7),go=1-Math.exp(-since*6),b=(i/l-.5)*3.6,w=(1.2+r*3.4)*go*size*(1+.6*hard),px=m.x+sin(a+b)*w,pz=m.z-cos(a+b)*w,v=since/1.1
  P.add(px,ground(px,pz)+.35+since*.7*r,pz,.8+go*2.1+r*.7,.150,.130,.106,(own?.42:.60)*(1-v)*(1-v)*min(1,since*20),r*6+since*.6)
 }
}
// Гибель машины: вспышка, рваный огненный клуб остывает в чёрный дым, по земле бежит пыль, обломки тянут за собой хвосты. Возвращает силу света
function boom(P,f,age,id,far,toss){ // toss: рванула боеукладка, столб выше и горит дольше, копоти меньше, чтобы было видно летящую башню
 let {x,y,z}=f,few=quality?1:.6,big=1+clamp((far-70)/180,0,1)*.5,go=1-Math.exp(-age*5.5)
 if(age<.13){ // вспышка: ядро и рваные языки, а не звезда из лучей
  let e=1-age/.13,ex=camera.position.x-x,ez=camera.position.z-z,l=max(1,hypot(ex,ez)),near=min(3.6,l*.3)/l;P.add(x+ex*near,y+1.4,z+ez*near,(4.4+age*44)*big,22*core(),13*core(),5.4*core(),e*e,0,1,1,1) // ближе к глазу, чем броня: иначе внутри вспышки торчит тёмный корпус
  burst(P,x,y+1.1,z,0,1,0,.96,quality?12:7,(6.4+age*44)*big,2.3*big,(4+5*e)*core(.45),min(1,e*1.7),id)
 }
 // Пыль, сорванная ударом с земли
 for(let i=0,n=round(20*few);i<n;i++){
  let r=wob(id+i*7),a=(i+r*.7)/n*TAU,w=1.6+(1-Math.exp(-age*4.2))*(7.5+r*4),v=clamp(age/(1.25+r*.6),0,1),px=x+cos(a)*w,pz=z+sin(a)*w
  P.add(px,ground(px,pz)+.7+age*.8*(.5+r),pz,2.0+go*3.4+r,.155,.133,.107,.86*(1-v)*(1-v)*min(1,age*22),r*6+age*.7)
 }
 // Клубы: каждый со своим жаром. Верхние горячее и живут дольше, нижние сразу уходят в копоть
 for(let i=0,n=round(30*few);i<n;i++){
  let r=wob(id+i),q=wob(id*3+i),a=i*2.4+r,top=i/n,cap=sin(PI*min(1,top*.94+.05)),w=go*(.35+q*3.1)*(.38+.98*cap)*(1+age*.22*cap),up=(.4+top*(toss?8.6:5.6)*go*(.86+.28*r))+age*(1.5+top*4.3)*(1-age*.17),heat=clamp(1.02-age*(.62+q*1.25-top*.22)*(toss?.72:1),0,1),v=clamp((age-(toss?.45:.85))/1.15,0,1)
  P.add(x+cos(a)*w+age*age*.55,y+up-.4,z+sin(a)*w-age*age*.28,(1.6+go*(2.1+r*2.5)+age*1.6)*(.62+.52*cap)*big,heat,.040+q*.022,0,.97*(1-v)*min(1,age*40+.3),r*6+age*(q-.5)*1.6,0,1,3)
 }
 // Огненные струи из люков
 if(age<.95)for(let i=0;i<5;i++){let r=wob(id+i*13),e=clamp(1.15-age*1.3,0,1);P.add(x+(r-.5)*2.6,y+1.6+e*2.6,z+(wob(id+i*17)-.5)*2.2,(1.5+r)*(.5+e*.7),12*flameHeat(),4.2*flameGold(),.8*flameGold(),e,(r-.5)*.7,1,2.6+r,2)}
 // Куски железа с дымными хвостами и искры
 for(let i=0,n=round(13*few);i<n;i++){
  let r=wob(id+i*5),q=wob(id+i*9),a=r*TAU,w=4+q*9,at=b=>[x+cos(a)*w*b,y+1+(7.5+q*8)*b-9.8*b*b*.5,z+sin(a)*w*b],[px,py,pz]=at(age);if(py<ground(px,pz)-.1)continue
  P.add(px,py,pz,(.30+r*.36)*big,.03,.028,.026,1,age*(6+q*9),0,1.5,1)
  if(i%2)for(let k=1;k<6;k++){let b=age-k*.055;if(b<0)break;let [u,h,g]=at(b);P.add(u,h+k*.05,g,.38+k*.17,clamp(.75-age*.8-k*.06,0,1),.07,0,.62-k*.10,k+r*6,0,1,3)}
 }
 for(let i=0;i<24;i++){let r=wob(id+i*5+2),q=wob(id+i*9+4),a=r*TAU,v=5+q*13,e=clamp(1.15-age*.85,0,1),b=y+1+(5+q*10)*age-9.8*age*age*.5;if(b>y-1.2)streak(P,x+cos(a)*v*age,b,z+sin(a)*v*age,cos(a)*v,5+q*10-9.8*age,sin(a)*v,.35+q*.55,(.09+q*.08)*big,18,8,2,e)}
 return age<.13?1.8-age*4:max(0,1.45-age*1.35)*(1+.12*sin(age*61))
}
// Башню сорвало: из погона бьёт факел, за башней тянется горящий хвост, там, куда она упала, летит земля. Возвращает силу света
const flew=new T.Vector3()
function tossFire(P,age,o,x,y,z,id){
 let few=quality?1:.55,e=clamp(1.10-age/3.4,0,1),hot=flameHeat(),gold=flameGold()
 if(e>0){ // порох горит струёй и свистит, потом огонь садится
  let beat=.84+.16*sin(visualTime*23)*sin(visualTime*37+1)
  for(let k=0;k<(quality?3:2);k++){let w=(1.7+1.9*e)*[1,.74,.62][k],h=(1.75+1.15*e)*beat;P.add(x+(k&1?.5:-.35)*(k?1:0),y+1.5+w*h*.5,z+(k>1?-.5:k*.3),w,(1.5-.18*k)*(quality?1:.9),quality?1.15:.85,wob(id+k*5)+k*1.7,min(1,e*1.5),0,1,h,4)} // столб огня из погона
  for(let i=0,n=round(5*few);i<n;i++){let w=visualTime*(2.5+wob(i)*.9)+i/n,v=w%1,r=wob(floor(w)*3.7+i),q=wob(floor(w)*5.1+i*7);P.add(x+(r-.5)*.8+v*v*1.1,y+1.9+v*(1.6+6.6*e)*beat,z+(q-.5)*.8-v*v*.5,(.8+v*1.1)*(.55+.5*e),(7-3*v)*hot,(2.2-1.2*v)*gold,.4*gold,(1-v)*e*min(1,v*8+.35)*.8,(r-.5)*.36,1,2.0+e*.9,2)}
  for(let i=0,n=round(9*few);i<n;i++){let w=visualTime*.62+i/n,v=w%1,r=wob(floor(w)*3.3+i*5);P.add(x+(r-.5)*1.2+v*v*6,y+4+e*4+v*9,z+(wob(i*9+floor(w))-.5)*1.2-v*v*3,1.6+v*4.6,clamp(.62-v*1.5,0,1)*e,.045,0,.86*min(1,e*2)*(1-v)*min(1,v*7),k2(i,v),0,1,3)}
  for(let i=0,n=round(12*few);i<n;i++){let w=visualTime*(1.1+wob(i*3)*.6)+i/n,v=w%1,r=wob(floor(w)*7.1+i),q=wob(floor(w)*2.9+i),a=r*TAU,b=v*1.1,s=1+q*3.4,u=8+q*7;streak(P,x+cos(a)*s*b,y+2+u*b-4.9*b*b,z+sin(a)*s*b,cos(a)*s,u-9.8*b,sin(a)*s,.3+q*.3,.05,12,5,1,e*(1-v))}
 }
 if(age<o.T+.35)for(let k=0,n=quality?15:8,h=quality?.042:.08;k<n;k++){let b=age-k*h;if(b<0)break;if(b>o.T)continue;o.world(b,flew);let r=wob(id+floor(b/h)),j=k/n;P.add(flew.x+(r-.5)*.7,flew.y+j*.5,flew.z+(wob(id+k*3)-.5)*.7,1.0+j*1.7,clamp(1.0-j*1.1-age*.16,0,1),.05,0,.82*(1-j),r*6+j*2,0,1,3)}
 let f=age-o.T
 if(f>0&&f<1.5){
  o.world(o.T,flew);let X=flew.x,Z=flew.z,go=1-Math.exp(-f*5),v=f/1.5
  for(let i=0,n=round(15*few);i<n;i++){let r=wob(id+i*7),a=(i+r*.7)/n*TAU,w=.8+go*(2.4+r*2),px=X+cos(a)*w,pz=Z+sin(a)*w;P.add(px,ground(px,pz)+.45+f*.6*r,pz,1.1+go*1.9+r*.6,.150,.128,.102,.80*(1-v)*(1-v)*min(1,f*24),r*6+f)}
  if(f<.9)for(let i=0,n=round(14*few);i<n;i++){let r=wob(id+i*3),q=wob(id+i*5),a=r*TAU,w=1.6+q*3.6,h=ground(X,Z)+.3+(2.6+q*4.6)*f-9.8*f*f*.5;if(h>ground(X,Z)-.1)P.add(X+cos(a)*(1+w*f),h,Z+sin(a)*(1+w*f),.16+q*.22,.060,.050,.038,.95,r*6+f*8,0,1,1)}
  if(f<.45)for(let i=0;i<12;i++){let r=wob(id+i*9),q=wob(id+i*4),a=r*TAU,w=3+q*6,h=ground(X,Z)+.3+(1+q*4)*f-4.9*f*f;streak(P,X+cos(a)*w*f,h,Z+sin(a)*w*f,cos(a)*w,1+q*4-9.8*f,sin(a)*w,.3+q*.3,.045,12,5.2,1.2,1-f/.45)}
 }
 return age<4?.62*e*(1+.18*sin(visualTime*31)):0
}
const k2=(i,v)=>i*1.7+v*1.2
// Из-под гусениц: клубы остаются там, где машина прошла, поэтому за ней тянется шлейф. Мокрая земля даёт низкую бурую взвесь, брызги и комья,
// первый снег белую пыль столбом, сухая погода серую. Разворот на месте сгребает грязь вбок. В лёгком режиме только своя машина
let plume=[],plumeAt=0,plumeN=0
function trackSpray(P,s,t,see){
 const now=visualTime,dt=clamp(now-plumeAt,0,.1),w=Gfx.sky.now,snow=w.snow||0,wet=snow?0:min(1,(w.rain||0)*1.6),ex=camera.position.x,ey=camera.position.y,ez=camera.position.z;plumeAt=now
 for(const u of s.tanks){
  const m=actors.get(u),far=d2(u,t);if(!m||u.hp<=0||!see(u)||u!==t&&(!quality||far>32400||plume.length>240))continue
  const spin=clamp(m.spin||0,-1.6,1.6),scrape=clamp(abs(spin)-.35,0,1)*max(0,1-abs(u.v)/9)
  for(let i=0;i<2;i++){
   const side=i*2-1,run=u.v-side*spin*1.86,speed=max(abs(run),scrape*3.4);if(speed<1.7)continue
   m.mud??=[0,0];m.mud[i]+=speed*dt;const gap=(quality?1.05:2.3)*(far>8100?1.7:1);let guard=4
   while(m.mud[i]>gap&&guard--){
    m.mud[i]-=gap;const n=++plumeN,r=wob(n*1.31),q=wob(n*2.17),h=wob(n*3.7),back=-Math.sign(run||1),along=scrape>.2?(r-.5)*5.4:back*(2.7+r*.5),p=point(point(u,u.yaw+PI/2,side*(1.85+scrape*.5)),u.yaw,along),out=u.yaw+PI/2*side,push=scrape*2.6+(q-.5)*1.3,f=max(min(1,abs(run)/13),scrape*.55),drag=run*.16
    if(waterway.under(s.world,p.x,p.z))continue // на досках и в воде грязи нет
    const born=now-r*dt,base={x:p.x,z:p.z,y:ground(p.x,p.z),vx:sin(u.yaw)*drag+sin(out)*push,vz:-cos(u.yaw)*drag-cos(out)*push,born,f,r,q,h,own:u===t}
    plume.push({...base,life:(snow?1.55:wet>.3?.95:1.3)*(.8+.5*h),ash:dist(p,s.zone)>s.zone.r-3,road:roadDist(p.x,p.z)<5})
    if(quality&&far<8100)for(let c=0;c<(h>.5?2:1);c++){const v=(1.6+abs(run)*.30)*(c?.6:1);plume.push({...base,clod:1,vx:sin(u.yaw)*back*v*(.5+q)+sin(out)*(push+(r-.5)*2.4),vz:-cos(u.yaw)*back*v*(.5+q)-cos(out)*(push+(r-.5)*2.4),vy:(2.2+(c?q:h)*3.6)*(.45+.55*f),r:c?h:r,q:c?r:q,life:1.1})}
   }
  }
 }
 plume=plume.filter(e=>now-e.born<e.life&&now>=e.born-.2)
 for(const e of plume){
  const a=max(0,now-e.born),v=a/e.life
  if(e.clod){ // комок по дуге: зимой половина из снега, в дождь рядом с ним летят капли
   const y=e.y+.35+e.vy*a-6.5*a*a;if(y<e.y)continue;const white=snow&&e.q>.68,c=white?[.42,.45,.50]:snow?[.050,.041,.032]:wet?[.034,.027,.021]:[.052,.042,.032]
   P.add(e.x+e.vx*a,y,e.z+e.vz*a,.30+e.r*.46,...c,1,e.q*6+a*9,0,1+e.h*.8,1)
   if(wet)P.add(e.x+e.vx*a*1.25+(e.r-.5)*.8*a,y+.25+(e.h-.4)*a,e.z+e.vz*a*1.25+(e.q-.5)*.8*a,.11+e.h*.07,.30,.31,.32,.65*(1-v),0,0,2.4,1);continue
  }
  const go=(1-Math.exp(-a*2.6))/2.6,x=e.x+e.vx*go+a*a*.35,z=e.z+e.vz*go-a*a*.15,rise=snow?1.15:wet>.3?.50:.85,size=(.85+(snow?3.3:wet>.3?2.0:2.8)*Math.sqrt(v)*(.75+e.r*.5))*(.55+.45*e.f)
  const c=e.ash?[.058,.055,.052]:snow?[.47,.495,.54]:wet>.3?[.172,.154,.130]:[.215,.190,.158],near=clamp((hypot(x-ex,e.y+1-ey,z-ez)-4)/7,0,1)
  P.add(x,e.y+.25+size*.22+rise*v*(.6+e.h),z,size,c[0],c[1],c[2],(snow?.58:wet>.3?.60:.50)*(e.road&&!snow?1.25:1)*(.25+.75*e.f)*(1-v)*(1-v)*min(1,a*11)*near*(e.own?.62:1),e.q*6+a*(e.h-.5)*1.2,0,.78+e.q*.3)
 }
}
function effects(s,t,contacts,menu){
 let P=puffs,light=0,lp=null;P.begin();viewRight.setFromMatrixColumn(camera.matrixWorld,0);viewUp.setFromMatrixColumn(camera.matrixWorld,1)
 let see=u=>u===t||contacts.includes(u)
 for(let f of s.fx){
  let age=f.span-f.life,k=1-f.life/f.span,id=(f.x*7.3+f.z*3.1+f.at*11)
  if(f.type==='muzzle'){
   // Направление в событии не хранится, берём у выстрелившего танка
   let u=s.tanks.find(u=>u.shot===f.at&&d2(u,f)<100),a=f.a??=u?.gun??0;if(u)u.shotGun=a
   let e=muzzleBlast(P,f,age,id,sin(a),-cos(a),u===t,u?.era??0);if(e>light){light=e;lp=[f.x+sin(a),f.y+.7,f.z-cos(a),300]}
  }else if(f.type==='blast'){
   if(age<.3)shatter(s,f.x,f.z,6.5,t)
   let e=boom(P,f,age,id,dist(f,t),f.toss??=s.world.sites.some(p=>p.toss&&p.at===f.at&&d2(p,f)<60));if(e>light){light=e;lp=[f.x,f.y+2.6+age*4,f.z,900]}
  }else if(f.type==='hit'||f.type==='spark'||f.type==='dust'||f.type==='upgrade'||f.type==='tree')strikes.take(s,f,t) // рисует strikes, дольше самого события
  else if(f.type==='collapse'||f.type==='bridgeFall')continue // рисуют demolish и waterway
  else if(f.type==='splash')waterway.take(s,f)
  else if(f.type==='ram'){let e=max(0,1-age/.13);if(e*e*(.4+f.power)*.55>light){light=e*e*(.4+f.power)*.55;lp=[f.x,f.y+1.6,f.z,420]}} // искры рисует crash
  else for(let i=0;i<6;i++){let r=wob(id+i),a=r*TAU;P.add(f.x+cos(a)*k*1.7,f.y+k*(1.5+r*2),f.z+sin(a)*k*1.7,.9+k*3.2,.40,.31,.20,(1-k)*.62,r*6+k)}
 }
 crash.draw(s,t,P);demolish.draw(s,t,P);waterway.draw(P,s,t,contacts);airlift.draw(P,s);flares.draw(P);headlights(P,s,t,menu);lanterns(P,s,t)
 {let e=strikes.draw(s,t,P);if(e&&(!lp||e[0]*e[1][3]>light*lp[3])){light=e[0];lp=e[1]}}
 // Щепки, солома и пыль от того, что смяли гусеницы или снесло взрывом
 for(let o of s.world.crunch){
  let age=s.time-o.at,far=d2(o,t);if(age<0||age>1.2||far>19600)continue
  let id=o.x*3.7+o.z*5.1,y=ground(o.x,o.z),soft=/hay|bale|bags|bed/.test(o.kind),c=o.kind==='hay'||o.kind==='bale'?[.24,.20,.125]:soft?[.17,.145,.11]:[.12,.105,.085],v=age/1.2,dx=sin(o.angle),dz=-cos(o.angle)
  for(let i=0;i<4;i++){let q=wob(id+i*3),a=i*1.6+q*2,g=1-Math.exp(-age*4);P.add(o.x+cos(a)*(.6+g*1.5)+dx*g,y+.4+q*.6+g*.8,o.z+sin(a)*(.6+g*1.5)+dz*g,1.0+g*2.3+q*.7,c[0],c[1],c[2],(soft?.55:.34)*(1-v)*(1-v)*min(1,age*18+.3),q*6+age)}
  if(far<6400)for(let i=0;i<(soft?7:12);i++){let q=wob(id+i*7),e=wob(id+i*11),a=e*TAU,h=y+.6+(2.2+q*3.4)*age-6.5*age*age;if(h>y)P.add(o.x+(e-.5)*2.4+(cos(a)*1.8+dx*3.2)*age,h,o.z+(q-.5)*2.4+(sin(a)*1.8+dz*3.2)*age,.10+q*.11,c[0]*.75,c[1]*.75,c[2]*.75,.95,a+age*(7+q*9),0,3.6,1)}
 }
 if(!menu)trackSpray(P,s,t,see)
 let n=0
 for(let q of s.shells){let o=tracers[n++];if(!o)break;o.visible=true;o.position.set(q.x,q.y,q.z);o.rotation.set(0,-q.a,0);let hot=1+.9*(q.power||0);o.scale.set(.10*hot,.10*hot,4.6*hot)
  P.add(q.x,q.y,q.z,.9*hot,10*hot,4.6*hot,1.4*hot,.8,0,1,1,1)
  for(let i=1;i<6;i++)P.add(q.x-q.dx*i*2.6,q.y,q.z-q.dz*i*2.6,.35+i*.09,.55,.53,.5,.20-i*.03,i)}
 while(n<tracers.length)tracers[n++].visible=false
 for(let u of s.tanks)if(u.hp>0&&see(u)){
  let y=ground(u.x,u.z),since=s.time-u.shot
  if(since<3.4)muzzleSmoke(P,u,y,since,u===t)
  if(u.charge>.05&&!(u===t&&camera.fov<30)){ // ствол раскалён: видно и свой заряд, и того, кто целится в тебя
   let c=u.charge,m=point(u,u.gun,4.7+u.era),h=y+2.4,beat=c<1?1:1+.22*sin(visualTime*31);P.add(m.x,h,m.z,(.30+.22*c)*beat,2.6*c*c*core(.5),.55*c*c*core(.5),.09*c*c*core(.5),.85*c,0,1,1,1)
   for(let i=0;i<4;i++){let v=(visualTime*(1.1+i*.13)+i/4)%1,r=wob(floor(visualTime*(1.1+i*.13)+i/4)*3+i);P.add(m.x+(r-.5)*.4+v*.5,h+.1+v*1.5,m.z+(r-.5)*.4-v*.2,.16+v*.7,.34,.33,.32,.30*c*(1-v)*min(1,v*6),r*6+v)}
  }
  // Выхлоп
  {let q=point(u,u.yaw,-3.3);for(let k=0;k<3;k++){let v=(visualTime*(.9+abs(u.v)*.05)+k/3)%1;P.add(q.x-sin(u.yaw)*v*1.3,y+1.35+v*1.2,q.z+cos(u.yaw)*v*1.3,.28+v*1.0,.16,.155,.15,.26*(1-v),k+v*2)}}
  let ratio=u.hp/u.cap
  if(ratio<.55||u.engine>0){let q=point(u,u.yaw,-2),heavy=ratio<.33||u.engine>0;for(let k=0;k<6;k++){let v=(visualTime*.42+k/6)%1;P.add(q.x+v*2.4,y+1.9+v*5.5,q.z-v*1.1,.8+v*3.1,heavy?.055:.30,heavy?.05:.29,heavy?.045:.28,(heavy?.72:.34)*(1-v)*min(1,v*7),k*2+v)}
   if(ratio<.33)flame(P,q.x,y+1.70,q.z,.58,.95,u.id*5)}
 }
 // Подбитые машины догорают
 for(let [p,g] of props)if(g.userData.fire&&g.visible){
  let age=s.time-g.userData.born,h=clamp(1.2-age/38,.12,1),y=g.position.y,x=g.position.x,z=g.position.z
  // Жирный чёрный дым: снизу в нём ещё светится огонь, выше чистая копоть. Обычный клуб здесь не годится: лампа пожара красит его в цвет неба, и столба не видно
  for(let k=0,n=quality?11:7;k<n;k++){let c=visualTime*.21+k/n,v=c%1,r=wob(floor(c)*3.1+k*7+x);P.add(x+v*v*7+(r-.5)*(.6+v*2.2),y+3.1+v*14.5,z-v*v*3.4+(wob(k*5+floor(c)+z)-.5)*(.6+v*2),2.3+v*(5.0+r*2.2),clamp(.46-v*2.3,0,1)*max(0,1-age/30),.020+r*.012,0,min(1,1.25*h)*(1-v*v)*(1-v*.25)*min(1,v*11),k*2+r*3+v*1.3,0,1,3)}
  if(g.userData.toss&&s.time-p.at<6){let e=tossFire(P,s.time-p.at,g.userData.toss,x,y,z,x*3.1+z*7.7);if(e*900>light*(lp?lp[3]:0)){light=e;lp=[x,y+4.4,z,900]}}
  if(age<30){let e=1-age/30,burst=Math.exp(-age*.75),ex=camera.position.x-x,ez=camera.position.z-z,l=max(1,hypot(ex,ez)),near=min(3.2,l*.3)*burst/l;flame(P,x+ex*near,y+1.65-.25*burst,z+ez*near,2.25*(.40+e*.60)*(1+.65*burst),min(1,e*1.6)*clamp((age-.12)*6,0,1),x*3.1+z); // первые секунды пламя пробивается сквозь клуб взрыва
   if(!light&&d2(p,t)<(Gfx.sky.now.night?8100:3600)){light=(Gfx.sky.now.night?.26:.10)*e*(1+.25*sin(visualTime*17));lp=[x,y+3.2,z,900]}}
 }
 if(quality)horizonSmoke(P,1-Gfx.share.smoke.value) // из-за кромки пожара дальних дымов не видно
 {let e=frontSparks(P,s);if(e&&e[0]>light){light=e[0];lp=e[1]}}
 // Дымовая завеса. У самой камеры и между камерой и своим танком она редеет: игрок всегда видит машину и землю вокруг, а дальше стоит стена
 let ex=camera.position.x,ez=camera.position.z,vx=t.x-ex,vz=t.z-ez,vv=max(1,vx*vx+vz*vz),clear=(x,z,size)=>{let q=((x-ex)*vx+(z-ez)*vz)/vv,k=clamp(q,0,1),d=clamp((hypot(x-ex-vx*k,z-ez-vz*k)-size*.25-2.5)/(q>1?4:7.5),0,1);return .10+.90*d*d*(3-2*d)}
 for(let c of s.clouds){
  if(dist(t,c)>360)continue
  // Куча: в середине высокая и светлая сверху, к краям ниже и темнее, понизу во все стороны стелются языки. Танк (3 м) закрыт везде
  let age=10-c.life,e=min(1,c.life*.7,age*1.3),near=sq(c.x-ex)+sq(c.z-ez)<sq(c.r+26),seen=(x,z,size)=>near?clear(x,z,size):1
  for(let k=0;k<28;k++){
   let a=k*2.4,o=Math.sqrt(k/28),r=o*c.r*.90,x=c.x+sin(a)*r,z=c.z+cos(a)*r,top=1-o*o,h=1.1+top*(1.4+wob(k)*3.4)+wob(k*5)*1.0,q=.066+h*.021+wob(k*7)*.034,size=(6.4+wob(k*3)*3.6)*max(.2,e)
   P.add(x+h*.22,ground(x,z)+h,z-h*.10,size,q,q*1.01,q*1.03,.88*e*seen(x,z,size),k+visualTime*.06*(k%2?1:-1))
  }
  for(let k=0;k<16;k++){
   let a=k*TAU/16+wob(k*5)*.5+age*.012,r=c.r*(.74+wob(k*7)*.30)*min(1,.45+e*.6),x=c.x+sin(a)*r,z=c.z+cos(a)*r,size=(4.2+wob(k*9)*3.4)*max(.3,e),q=.085+wob(k*11)*.035
   P.add(x,ground(x,z)+.55+wob(k*3)*.7,z,size,q,q*1.01,q*1.03,.62*e*seen(x,z,size),(wob(k*13)-.5)*.5,0,.42+wob(k*17)*.25)
  }
 }
 flashLight.intensity=lp?light*lp[3]:0;if(lp)flashLight.position.set(lp[0],lp[1],lp[2]);flashLight.color.setHex(lp&&lp[4]?0x9cc2ff:0xffa049);puffs.mesh.material.uniforms.uTint.value.set(...(lp&&lp[4]?[.62,.82,1.2]:[1,.36,.08])) // дуга сварки голубая, огонь рыжий
 puffs.mesh.material.uniforms.uLamp.value.set(flashLight.position.x,flashLight.position.y,flashLight.position.z,flashLight.intensity*.12)
 P.end(camera,!quality)
}

// У кромки пожара искры поднимаются и уходят по ветру, снаружи они вокруг всей машины. Возвращает свет ближнего участка огня
function frontSparks(P,s){
 let z=s.zone,c=camera.position,d=hypot(c.x-z.x,c.z-z.z),gap=z.r-d;if(!wall.visible||gap>110)return null
 let a=atan2(c.z-z.z,c.x-z.x),near=clamp(1-max(gap,0)/110,0,1),n=quality?36:16
 for(let i=0;i<n;i++){
  let w=visualTime*(.20+wob(i)*.16)+wob(i*3),v=w%1,k=floor(w)*7.7+i*3.1,r=wob(k),q=wob(k+.5),x,y
  if(gap>-14){let b=a+(r-.5)*min(2.6,130/z.r),R=z.r+q*8;x=z.x+cos(b)*R;y=z.z+sin(b)*R}else{x=c.x+(r-.5)*70;y=c.z+(q-.5)*70}
  P.add(x+v*v*9+sin(v*9+i)*.9,ground(x,y)+.6+v*(8+r*13),y-v*v*4,.09+q*.10,13,4.2,.7,(1-v)*min(1,v*8)*near,0,1,1,1)
 }
 let e=gap>0?clamp(1-gap/46,0,1):clamp(1+gap/60,.25,1);if(e<=0)return null
 let x=z.x+cos(a)*(z.r+2),y=z.z+sin(a)*(z.r+2),room=clamp(z.r/14,.15,1);return [.30*e*e*room*(1+.16*sin(visualTime*17)*sin(visualTime*11)),[x,ground(x,y)+4+(1-room)*6,y,900]]
}
// Далёкие пожары. Рисуются ближе и мельче, чем стоят, иначе дымка съест их целиком
const fires=[[-820,-240,1.1],[340,-930,1.3],[960,180,1],[-300,900,.9],[720,-700,.8],[-760,620,1.2]]
function horizonSmoke(P,seen){
 if(seen<.05)return
 let c=camera.position
 for(let [i,[x,z,k]] of fires.entries()){
  let dx=x-c.x,dz=z-c.z,d=hypot(dx,dz),q=230/d;if(d<330)continue
  for(let n=0;n<17;n++){
   let v=(n+visualTime*.05)%17/17,w=v*v*150*k,bx=c.x+(dx+w)*q,bz=c.z+(dz-w*.4)*q,y=(v*230*k-6)*q
   P.add(bx+sin(n*2.3+i)*4*v,y+1,bz,(16+v*78)*k*q,.030,.030,.032,.62*seen*(1-v)*min(1,v*9+.25),n*1.7+visualTime*.015)
  }
  P.add(c.x+dx*q,2.5,c.z+dz*q,17*q*k,1.5,.42,.08,(.30+.10*sin(visualTime*3+i))*seen,0,1,1,1)
 }
}
// Морось вокруг камеры: один вызов отрисовки, движение считает видеокарта
const rain=(()=>{
 let g=new T.InstancedBufferGeometry(),n=4200,o=new Float32Array(n*3),R=rng(19);for(let i=0;i<o.length;i++)o[i]=R()
 g.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('off',new T.InstancedBufferAttribute(o,3));g.instanceCount=n
 let m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{uTime:Gfx.share.time,uSnow:Gfx.share.snow,uGust:{value:0}},
  vertexShader:`attribute vec3 off;uniform float uTime,uGust,uSnow;varying float a;varying vec2 q;void main(){q=vec2(position.x,position.y*2.-1.);
   // Хлопья: летят медленно, вразнобой покачиваясь
   if(uSnow>.5){vec3 B=vec3(30.,17.,30.),w=vec3(2.3+off.y*1.2,-1.25-off.x*1.1,1.2),p=mod(off*B+w*uTime+.30*vec3(sin(uTime*1.7+off.x*40.),0.,cos(uTime*1.4+off.z*50.))-cameraPosition,B)-B*.5;float d=length(p),s=.010+.012*off.z+d*.00075;
    a=smoothstep(1.6,4.,d)*smoothstep(15.,9.,d);vec4 v=viewMatrix*vec4(p+cameraPosition,1.);v.xy+=q*s;gl_Position=projectionMatrix*v;return;}
   vec3 B=vec3(34.,18.,34.),w=vec3(1.6+uGust*5.4,-17.-off.x*5.-uGust*3.,.7+uGust*1.2),p=mod(off*B+w*uTime-cameraPosition,B)-B*.5;
   vec3 dir=normalize(w),side=normalize(cross(dir,p+vec3(.001)));float d=length(p);
   p+=dir*position.y*.42+side*position.x*(.0012+d*.00050);a=smoothstep(3.,7.5,d)*smoothstep(17.,9.,d)*(1.-abs(position.y-.5)*.8);
   gl_Position=projectionMatrix*viewMatrix*vec4(p+cameraPosition,1.);}`,
  fragmentShader:'varying float a;varying vec2 q;uniform float uGust,uSnow;void main(){gl_FragColor=uSnow>.5?vec4(vec3(.62,.65,.70),a*.85*smoothstep(1.,.25,length(q))):vec4(vec3(.42,.45,.48),a*(.15+uGust*.09));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}))
 m.frustumCulled=false;m.renderOrder=6;return m
})()
// Где нет карты теней (лёгкий режим, нижняя ступень), под каждой машиной мягкое тёмное пятно, иначе она висит над землёй. Один вызов на всех
const blobs=(()=>{
 // Пятно ложится по земле: плоское на неровности наполовину уходило в грунт и обрывалось углом
 let m=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,uniforms:{uH:{value:heightTex}},
  vertexShader:heightGLSL+'varying vec2 p;void main(){p=position.xz*2.;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);w.y=gy(w.xz)+.05;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:'varying vec2 p;void main(){vec2 q=abs(p);gl_FragColor=vec4(0.,0.,0.,.70*smoothstep(1.,.42,q.x)*smoothstep(1.,.60,q.y));}'})
 let mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1,6,8).rotateX(-PI/2),m,16),size=new T.Vector3(6.6,1,9.4),k=new T.Matrix4(),on=false,n=0
 mesh.frustumCulled=false;mesh.renderOrder=-3;mesh.count=0
 return {mesh,begin(v){on=v;n=0},add(g){if(!on||n>15)return;g.updateMatrix();k.copy(g.matrix).scale(size);mesh.setMatrixAt(n++,k)},end(){mesh.visible=n>0;mesh.count=n;if(n)mesh.instanceMatrix.needsUpdate=true}}
})()
// Граница обслуживания: прерывистая полоса извести на земле, освещается и темнеет в тени вместе с ней.
// Внешний край лежит ровно на p.r, это же расстояние до центра танка проверяет service().
// Одна сетка на всю игру: при смене точки переписываются вершины, новых геометрий нет.
const serviceRing=(()=>{
 const SEG=192,WIDTH=1.2,LIFT=.07,REACH=62
 let g=new T.BufferGeometry(),P=new Float32Array((SEG+1)*6),V=new Float32Array((SEG+1)*6),A=new Float32Array((SEG+1)*4),I=[]
 for(let i=0;i<=SEG;i++){
  A.set([i/SEG,-1,i/SEG,1],i*4);if(i<SEG){let k=i*2;I.push(k,k+2,k+1,k+2,k+3,k+1)}
 }
 g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(V,3));g.setAttribute('aRing',new T.BufferAttribute(A,2));g.setIndex(I)
 let u={uNoise:{value:Gfx.noise},uFade:{value:0},uDone:{value:0},uFrom:{value:0},uDash:{value:30},uBold:{value:0},uSnow:Gfx.share.snow}
 let m=new T.MeshLambertMaterial({color:0xffffff,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4})
 // Свой ключ программы. Значения лежат в общих объектах u, поэтому живут и после пересборки шейдера
 m.customProgramCacheKey=()=>'service-ring-2'
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,u)
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 aRing;varying vec2 vRing,vSoil;')
  .replace('#include <begin_vertex>','#include <begin_vertex>\nvRing=aRing;vSoil=(modelMatrix*vec4(position,1.)).xz;')
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vRing,vSoil;uniform sampler2D uNoise;uniform float uFade,uDone,uFrom,uDash,uBold,uSnow;')
  .replace('#include <color_fragment>',`
   float worn=texture2D(uNoise,vSoil*.31).r,grain=texture2D(uNoise,vSoil*1.13).g;
   // Прогресс растёт в обе стороны от точки перед танком
   float away=abs(fract(vRing.x-uFrom+.5)-.5)*2.,done=step(away,uDone-.0001);
   float f=fract(vRing.x*uDash),dash=smoothstep(0.,.05,f)*(1.-smoothstep(.60,.67,f));
   // Снаружи известь, внутри тёмная борозда: контраст есть и на светлой дороге, и на чёрной земле
   float across=vRing.y+(grain-.5)*.3,lime=smoothstep(-.22,-.04,across)*(1.-smoothstep(.88,1.,across));
   float groove=smoothstep(-1.,-.72,across)*(1.-smoothstep(-.22,-.04,across));
   float cover=mix(mix(.70,.94,smoothstep(.32,.62,worn)),1.,max(uBold,done)*.75);
   // На снегу известь не видна: там полоса насыпана золой
   diffuseColor.rgb=mix(mix(vec3(.022,.018,.014),vec3(.42,.44,.48),uSnow),mix(mix(${Gfx.glsl(new T.Color(0xd8d2c0))},vec3(.020,.018,.017),uSnow),${Gfx.glsl(new T.Color(0xdc9430))},done),lime);
   diffuseColor.a=uFade*max(lime*cover,groove*.62)*max(dash,done);`)
 }
 // Раньше дыма и следов: дым закрывает полосу, гусеницы ложатся поверх
 let mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.renderOrder=-1;mesh.visible=false
 let site=null,fade=0,fresh=true
 function lay(p){
  let y0=ground(p.x,p.z);mesh.position.set(p.x,y0,p.z);u.uDash.value=round(TAU*p.r/2.4)
  for(let i=0;i<=SEG;i++)for(let k=0;k<2;k++){
   let a=i/SEG*TAU,r=p.r-(k?0:WIDTH),x=sin(a)*r,z=-cos(a)*r,wx=p.x+x,wz=p.z+z,j=(i*2+k)*3
   let nx=ground(wx-.5,wz)-ground(wx+.5,wz),nz=ground(wx,wz-.5)-ground(wx,wz+.5),l=hypot(nx,1,nz)
   P[j]=x;P[j+1]=ground(wx,wz)-y0+LIFT;P[j+2]=z;V[j]=nx/l;V[j+1]=1/l;V[j+2]=nz/l
  }
  g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true
 }
 function reset(){site=null;fade=0;fresh=true;u.uDone.value=0;mesh.visible=false}
 function update(s,t,yaw,menu,delta){
  if(menu||!s.human||t.id!==0||t.hp<=0){reset();return}
  let gap=p=>max(0,dist(t,p)-p.r),want=t.service||null
  if(!want){
   let best=REACH
   for(let p of s.world.sites){
    let d=gap(p)-(p===site?2:0) // текущая точка держится, чтобы круг не прыгал между соседними
    if(d<best&&siteAvailable(t,p,s.time)){best=d;want=p}
   }
  }
  if(site!==want&&fade<.03){site=want;fade=0;u.uDone.value=0;if(site)lay(site)}
  let goal=0
  if(site&&site===want){
   goal=clamp((REACH-gap(site))/12,0,1)
   let k=t.service===site?clamp(t.progress/siteDuration(site),0,1):0
   if(!k)u.uFrom.value=yaw/TAU
   u.uDone.value=k
  }
  // В первом кадре боя круг стоит сразу, дальше проявляется плавно
  fade=fresh?goal:mix(fade,goal,1-Math.exp(-min(delta,.1)*7));fresh=false;u.uFade.value=fade;u.uBold.value=quality?0:1;mesh.visible=!!site&&fade>.01
 }
 return {mesh,update,reset}
})()
// Попадания: броня пробита, броня выдержала, камень и стена, земля. У каждого свой вид, у земли ещё тёмный след на 14 с.
// Все следы в одной сетке: 24 места по 9 вершин, новый след занимает самое старое. Гаснут в шейдере, без работы каждый кадр.
const strikes=(()=>{
 const MARKS=24,HOLD=14,SPAN={hit:1.5,spark:.9,metal:.8,stone:1.6,soil:1.8,upgrade:2.3,tree:2.6}
 let g=new T.BufferGeometry(),n=MARKS*9,P=new Float32Array(n*3),V=new Float32Array(n*3),U=new Float32Array(n*2),B=new Float32Array(n).fill(-1e3),I=[]
 for(let k=0;k<MARKS;k++){
  for(let i=0;i<9;i++)U.set([i%3-1,floor(i/3)-1],(k*9+i)*2)
  for(let j=0;j<2;j++)for(let i=0;i<2;i++){let a=k*9+j*3+i;I.push(a,a+3,a+1,a+1,a+3,a+4)}
 }
 g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(V,3));g.setAttribute('aSpot',new T.BufferAttribute(U,2));g.setAttribute('aBorn',new T.BufferAttribute(B,1));g.setIndex(I)
 let u={uNoise:{value:Gfx.noise},uNow:{value:0}}
 let m=new T.MeshLambertMaterial({color:0xffffff,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
 m.customProgramCacheKey=()=>'shell-mark-1'
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,u)
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 aSpot;attribute float aBorn;uniform float uNow;varying vec2 vSpot,vSoil;varying float vAge;')
  .replace('#include <begin_vertex>','#include <begin_vertex>\nvSpot=aSpot;vSoil=position.xz;vAge=uNow-aBorn;')
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vSpot,vSoil;varying float vAge;uniform sampler2D uNoise;')
  .replace('#include <color_fragment>',`
   float rag=texture2D(uNoise,vSoil*.31).r,spot=length(vSpot)+(rag-.5)*.7;
   diffuseColor.rgb=mix(vec3(.010,.009,.008),vec3(.045,.034,.025),smoothstep(.15,.7,spot));
   diffuseColor.a=.82*(1.-smoothstep(.35,.92,spot))*(1.-smoothstep(.85,1.,length(vSpot)))*(1.-smoothstep(${(HOLD-5).toFixed(1)},${HOLD.toFixed(1)},vAge));`)
 }
 let mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.renderOrder=-2;mesh.visible=false
 let list=[],seen=new WeakSet(),flying=[],cursor=0,last=-1e3
 function burn(x,z,r,at){
  for(let i=0;i<9;i++){
   let v=cursor*9+i,wx=x+(i%3-1)*r,wz=z+(floor(i/3)-1)*r,nx=ground(wx-.5,wz)-ground(wx+.5,wz),nz=ground(wx,wz-.5)-ground(wx,wz+.5),l=hypot(nx,1,nz)
   P[v*3]=wx;P[v*3+1]=ground(wx,wz)+.05;P[v*3+2]=wz;V[v*3]=nx/l;V[v*3+1]=1/l;V[v*3+2]=nz/l;B[v]=at
  }
  cursor=(cursor+1)%MARKS;last=at
  for(let k of ['position','normal','aBorn'])g.attributes[k].needsUpdate=true
 }
 // Событие 'dust' одно на землю, стену и снаряд, улетевший за дальность. Различаем по месту
 function surface(s,f){
  if(f.y<=ground(f.x,f.z)+.02)return 'soil'
  let kind=null
  nearBlocks(s.world,f.x,f.z,.01,b=>{
   let inside=b.roundHull?sq(f.x-b.x)+sq(f.z-b.z)<=b.w*b.w+.01:abs(f.x-b.x)<=b.w+.01&&abs(f.z-b.z)<=b.l+.01
   if(inside&&f.y<b.y+b.h){kind=b.kind==='park'?'metal':'stone';return true}
  })
  return kind
 }
 // След на броне. Правила знают место удара с точностью до шага полёта, поэтому храним не точку, а прямую снаряда в осях корпуса или башни
 function scar(s,f){
  let u=f.dx!=null&&s.tanks.find(u=>u.threat?.at===f.at&&d2(u,f)<30);if(!u)return
  let l=scarsOf(u),h=f.y-ground(u.x,u.z),up=h>1.89,a=up?u.gun:u.yaw,C=cos(a),S=sin(a),X=f.x-u.x-f.dx*.4,Z=f.z-u.z-f.dz*.4
  let x=X*C+Z*S,z=Z*C-X*S,dx=f.dx*C+f.dz*S,dz=f.dz*C-f.dx*S,low=[0,.12,.23][u.era]||0
  // Поражаемый объём чуть шире настоящей брони: прямую сдвигаем внутрь силуэта
  let w=x*dz-z*dx,lim=up?1.08:1.78*abs(dz)+2.9*abs(dx),fix=clamp(w,-lim,lim)-w
  let q={p:new T.Vector4(x+dz*fix,up?clamp(h,2-low,2.5-low):clamp(h,.62,1.58),z-dx*fix,f.at),d:new T.Vector4(dx,-.05,dz,f.type==='hit'?0:(u.bounced||0)>l.bounced?1:2)}
  l.bounced=u.bounced||0;let k=up?'turret':'hull';l[k].push(q);if(l[k].length>8)l[k].shift();wearScars(l)
 }
 function take(s,f,t){
  if(seen.has(f))return
  seen.add(f)
  if(f.type==='hit'||f.type==='spark')scar(s,f)
  if(f.type==='tree'){if(dist(f,t)<170)list.push({kind:'tree',x:f.x,z:f.z,at:f.at,id:f.x*7.3+f.z*3.1,tree:s.world.trees.find(o=>o.at===f.at&&d2(o,f)<1)});return}
  if(dist(f,t)>360)return // чужой бой на другом краю карты не вытесняет ближние попадания
  // Точную поверхность (soil, stone, metal) и направление сообщает физика. Без них определяем по месту и по снарядам прошлого кадра
  let kind=f.type==='dust'?f.material??surface(s,f):f.type;if(!kind||kind==='water')return // кончилась дальность: в воздухе рвать нечего
  let deck=kind==='wood'&&waterway.hit(s,f);if(deck)kind='stone'
  // Снаряд остановился внутри брони или стены. Выносим вспышку навстречу выстрелу, иначе её закроет сам корпус
  let q=f.dx==null||f.dz==null?flying.find(q=>q.x===f.x&&q.z===f.z):f,dx=q?q.dx:0,dz=q?q.dz:0,out=kind==='soil'?.3:.9
  let x=f.x-dx*out,z=f.z-dz*out
  list.push({kind,x,z,y:max(f.y,ground(x,z)+.12),dx,dz,at:f.at,id:f.x*7.3+f.z*3.1+f.at*11,tint:deck||kind==='stone'&&demolish.tint(s,f),u:kind==='upgrade'?s.tanks.find(u=>u.hp>0&&d2(u,f)<4):null})
  if(list.length>12)list.shift()
  if(kind==='soil')burn(f.x,f.z,1.25+wob(f.x+f.z)*.55,f.at)
  shatter(s,x,z,kind==='soil'?3:2.4,t);if(kind==='stone')demolish.hit(s,f)
 }
 // Дерево рухнуло: с кроны сыплются листья и хвоя, зимой слетает снег, вдоль ствола по земле бежит пыль
 function timber(P,o,age){
  let tr=o.tree;if(!tr)return
  let H=tr.h*1.12,S=sin(tr.angle),C=-cos(tr.angle),id=o.id,few=quality?1:.5,R=tr.rate||1.35,T=1/R,g=ground(tr.x,tr.z),winter=Gfx.share.snow.value>0,fir=tr.kind<.34,bare=!fir&&(tr.bare??(tr.id*7)%10<4),c=bare?[.055,.045,.035]:fir?[.040,.054,.034]:tr.kind<.52?[.27,.20,.055]:[.150,.088,.040]
  let at=(u,side,b)=>{let f=clamp(b*R,0,1),q=f*f*(tr.rest||1.5);return [tr.x+S*sin(q)*H*u+C*side,g+cos(q)*H*u,tr.z+C*sin(q)*H*u-S*side]} // где эта ветка была через b секунд после удара
  if(winter)for(let i=0,n=round(24*few);i<n;i++){let r=wob(id+i),q=wob(id+i*5),h=wob(id+i*11),b=(.10+h*.95)*T,v=(age-b)/1.5;if(v<0||v>1)continue
   let u=.28+.72*r,[x,y,z]=at(u,(q-.5)*H*.42*(1.25-u),b),t=age-b;P.add(x+t*1.3,max(ground(x,z)+.5,y-t*2.2-t*t*2.4),z-t*.6,1.0+r*.9+t*2.6,.33,.35,.385,.46*(1-v)*(1-v)*min(1,t*14),r*6+t*.5,0,.8+h*.4)}
  for(let i=0,n=round((bare?12:30)*few);i<n;i++){let r=wob(id+i*3),q=wob(id+i*7),h=wob(id+i*13),b=(.05+h*1.1)*T,t=age-b,life=.8+q*.9;if(t<0||t>life)continue
   let u=.3+.7*r,[x,y,z]=at(u,(q-.5)*H*.40*(1.2-u),b),w=y-t*(1.6+r*1.3)-t*t*.7;x+=t*.9+sin(t*7+i)*.25;z+=-t*.4+cos(t*6+i*2)*.25;if(w<ground(x,z)+.06)w=ground(x,z)+.06
   P.add(x,w,z,.12+r*.12,c[0]*(.7+h*.6),c[1]*(.7+h*.6),c[2]*(.7+h*.6),min(1,(life-t)*4),t*(5+q*9)+i,0,1.7,1)}
  let f=age-T*.94;if(f>0&&f<1.4)for(let i=0,n=round(15*few);i<n;i++){let r=wob(id+i*9),u=.12+(i+r)/n*.95,go=1-Math.exp(-f*4.5),side=(i%2?1:-1)*(.4+go*(1.0+r*1.7)),v=f/1.4,x=tr.x+S*H*u+C*side,z=tr.z+C*H*u-S*side;P.add(x,ground(x,z)+.4+f*.5*r,z,1.0+go*1.7+r*.7,.150,.130,.106,.62*(1-v)*(1-v)*min(1,f*20),r*6+f*.5)}
 }
 // Новая машина: по швам корпуса бьёт сварка, из-под днища выходит пыль, мотор схватывает и бросает чёрный выхлоп.
 // Сварка, искры и выхлоп едут вместе с машиной. Возвращает свет дуги
 const SEAMS=[[-1.72,1.7,1.45],[1.72,-1.7,1.45],[-.98,-.35,2.15],[1.72,1.1,1.45],[-1.72,-1.2,1.45],[.98,.1,2.15],[.9,-3.05,1.55],[-.9,-3.05,1.55]]
 function refit(P,o,age,v){
  let {x,y,z,id,u}=o,X=u?u.x:x,Z=u?u.z:z,yaw=u?u.yaw:0,S=sin(yaw),C=cos(yaw),big=1+.07*(u?.era??0),base=y-3,few=quality?1:.55,arc=null
  let at=(side,go)=>[X+(C*side+S*go)*big,Z+(S*side-C*go)*big]
  let seam=(i,when)=>{let w=when*(1.9+i*.37)+i*.31,n=floor(w),k=w-n;return [SEAMS[abs(n*3+i*2+floor(id))%8],k<.62&&when<1.25,k]}
  // Пыль и пар прячут подмену машины, потом быстро тают. Сами тёмные, светлеют от дуги
  for(let i=0,n=round(20*few);i<n;i++){let q=wob(id+i*5),a=i*2.4+q*.7,top=i%4===0,go=1-Math.exp(-age*(2.4+q)),w=(top?.7:1.8)+q*.6+go*(top?1.0:2.9),c=.082+q*.034
   P.add(x+cos(a)*w,base+(top?1.9:.45)+q*.7+go*(top?1.5:.55),z+sin(a)*w,1.7+go*2.4+q*.8,c*1.12,c,c*.86,.66*Math.pow(1-v,2.4)*min(1,age*16+.5),q*6+age*.6)}
  for(let i=0;i<3;i++){
   let [[side,go,h],on,k]=seam(i,age);if(!on)continue
   let [a,b]=at(side*1.05,go+k*.5),g=y-3+h*big,beat=wob(floor(age*38)*1.7+i*5.1),e=(.55+.45*beat)*min(1,k*9)
   P.add(a,g,b,.20+beat*.10,30,36,44,e,0,1,1,1);P.add(a,g,b,2.3+beat*.7,.50*e,.72*e,1.15*e,.55,0,1,1,1)
   for(let n=0;n<5;n++){let r=wob(floor(age*38)*3.1+i*7+n*2.3);P.add(a,g,b,.026+r*.018,5.5,7,9.5,e,(n/5+r*.12)*PI,1,14+r*30,1)}
   P.add(a+k*.3,g+.5+k*1.1,b-k*.2,.5+k*1.2,.20,.21,.23,.34*(1-k),k*2+i)
   if(!arc||e>arc[0])arc=[e,[a+(a-X)*.35,g+.7,b+(b-Z)*.35,75,1]]
  }
  for(let i=0,n=round(54*few);i<n;i++){ // капли металла падают дугой и подпрыгивают на земле
   let r=wob(id+i*3),q=wob(id+i*7),p=wob(id+i*11),born=q*1.2,t=age-born;if(t<0||t>.55+r*.55)continue
   let [[side,go,h],on]=seam(i%3,born);if(!on)continue
   let sg=side<0?-1:1,vs=sg*(.6+p*3.4)*(abs(go)>3?(r-.5)*2:1),vf=(r-.5)*4.2-(abs(go)>3?1.6:0),vy=.6+p*3.6,h0=h*big,down=(vy+Math.sqrt(vy*vy+19.6*h0))/9.8,g=h0+vy*t-4.9*t*t,vv=vy-9.8*t,d=t
   if(t>down){let l=t-down,w=(9.8*down-vy)*.32;g=w*l-4.9*l*l;vv=w-9.8*l;d=down+l*.55;if(g<0)continue}
   let [a,b]=at(side+vs*d,go+vf*d),e=1-t/(.55+r*.55);streak(P,a,base+g+.04,b,C*vs+S*vf,vv,S*vs-C*vf,.16+.42*e,.020+.014*q,9+6*e,3.6+4*e,.5+1.6*e*e,min(1,e*2.4))
  }
  if(age>.5)for(let i=0,n=round(14*few);i<n;i++){ // мотор схватил: два выхлопа, второй сильнее
   let r=wob(id+i*3),q=wob(id+i*5),b=age-(i%2?.52:.80)-r*.12;if(b<0)continue
   let go=1-Math.exp(-b*3.4),[a,c]=at((i&2?1:-1)*(1.15+go*(.7+q*1.9)),-3.2-go*(.3+r*1.1)),k=b/1.5;if(k>1)continue
   P.add(a+b*.5,base+1.3+go*(.8+r*1.6)+b*.9,c-b*.2,.45+go*(1.0+r*1.3)+b*.5,.034,.031,.029,.80*(1-k)*(1-k)*min(1,b*16),r*6+b)}
  return arc
 }
 function draw(s,t,P){
  flying=s.shells.slice()
  u.uNow.value=s.time;mesh.visible=s.time-last<HOLD
  list=list.filter(o=>s.time-o.at<SPAN[o.kind]);let arc=null
  for(let o of list){
   let d=dist(o,t);if(d>360)continue
   let {kind,x,y,z,id}=o,age=max(0,s.time-o.at),v=age/SPAN[kind],k=min(1,age/.42),e=1-k,far=1+clamp((d-60)/140,0,1)*.8
   if(kind==='upgrade'){arc=refit(P,o,age,v)??arc;continue}
   if(kind==='tree'){timber(P,o,age);continue}
   let armor=kind==='hit'||kind==='spark'||kind==='metal',few=quality?1:.5
   if(armor&&e>0){
    let hit=kind==='hit',n=round((hit?26:20)*few),w0=hit?1:.72
    if(age<.12){let q=1-age/.12;P.add(x,y,z,(1.35+age*17)*w0*far,18*core(),10*core(),3.8*core(),q*q,0,1,1,1);burst(P,x,y,z,-o.dx,.30,-o.dz,.98,quality?11:6,2.7*(.5+age*6)*w0*far,.72*w0*far,(5+6*q)*core(.45),min(1,q*1.6),id)}
    if(hit)for(let i=0;i<8;i++){let r=wob(id+i*3+1),q=wob(id+i*7+1),a=r*TAU,go=1-Math.exp(-age*9),b=go*(.5+q*1.1);P.add(x+cos(a)*b-o.dx*go*1.2,y+(q-.3)*1.5*go+age,z+sin(a)*b-o.dz*go*1.2,(.7+go*(1.1+r*.8))*far,clamp(1.05-age*(2.6+q*1.6),0,1),.075,0,.92*min(1,e*2),r*6+age*2,0,1,3)}
    for(let i=0;i<n;i++){ // сноп раскалённой стружки назад, навстречу снаряду, и в стороны
     let r=wob(id+i*3),q=wob(id+i*7),p=wob(id+i),a=r*TAU,w=6+q*q*22,vx=cos(a)*w*.75-o.dx*(6+p*9),vy=(p-.22)*13-13*age,vz=sin(a)*w*.75-o.dz*(6+p*9),h=y+((p-.22)*13-6.5*age)*age
     if(h>ground(x,z)-.4&&age<.16+q*.30)streak(P,x+vx*age,h,z+vz*age,vx,vy,vz,.30+q*.70,(.030+q*.026)*far,22,11.5,3.4,e)
    }
    if(kind==='spark'&&age<.5){ // рикошет: болванка уходит в небо раскалённой чертой
     let a=(wob(id*1.7)-.5)*1.5,c=cos(a),b=sin(a),vx=(o.dx*c-o.dz*b)*95,vz=(o.dz*c+o.dx*b)*95,vy=16+wob(id*2.3)*34,k=1-age/.5
     streak(P,x+vx*age,y+vy*age,z+vz*age,vx,vy,vz,4.2,.17*far,22,9,2.4,k);for(let i=1;i<5;i++){let g=age-i*.035;if(g>0)P.add(x+vx*g,y+vy*g,z+vz*g,.35+i*.12,.5,.48,.46,.16*k,i)}
    }
   }
   if(!armor&&age<.8)for(let i=0,n=round((kind==='soil'?13:7)*few);i<n;i++){ // комья земли или осколки камня
    let r=wob(id+i*3),q=wob(id+i*7),a=r*TAU,w=1.5+q*3.5,h=y+(kind==='soil'?6+q*6:4+q*5)*age-9.8*age*age;if(h<y-.3)continue
    let c=kind==='soil'?.05:.20;P.add(x+(cos(a)*w-o.dx*2)*age,h,z+(sin(a)*w-o.dz*2)*age,(.2+q*.2)*far,c,c*.85,c*.7,.9,0,0,1,1)
   }
   let [n,size,c,al]={hit:[5,2.6,[.10,.095,.09],.72],spark:[2,1.5,[.34,.33,.31],.4],metal:[2,1.5,[.30,.27,.24],.45],stone:[6,3.2,o.tint||[.235,.220,.198],.70],soil:[8,3.5,[.125,.102,.078],.80]}[kind]
   n=max(2,round(n*(quality?1:.67)))
   for(let i=0;i<n;i++){
    let r=wob(id+i),q=wob(id+i*5),a=r*TAU,go=1-Math.exp(-age*4),up=(kind==='soil'?.4+i*.52:.3+q*.9)*go+age*.5
    P.add(x+cos(a)*go*.9-o.dx*go*1.1+age*.5,y+up,z+sin(a)*go*.9-o.dz*go*1.1-age*.2,(.7+go*size*(.6+q*.5))*far,c[0],c[1],c[2],al*(1-v)*min(1,age*14+.35),r*6+age*.4)
   }
  }
  return arc
 }
 function reset(){list=[];flying=[];last=-1e3;B.fill(-1e3);g.attributes.aBorn.needsUpdate=true;mesh.visible=false}
 return {mesh,take,draw,reset}
})()
// ---------- Столкновения ----------
// Правила при упоре обнуляют ход, а при касании вскользь двигают машину только вдоль одной оси. По этим двум признакам
// и узнаём удар и трение: торможение, подъём и упавшее дерево так не выглядят.
// Звук берёт audio.js, отметку на приборе рисует hud.js. На бой не влияет
const crash=(()=>{
 let list=[],rubs=[],was=new WeakMap(),taken=new WeakSet()
 // Докуда от середины машины достаёт её корпус в сторону a
 const reach=(u,a)=>min(3.2/max(.01,abs(cos(a-u.yaw))),2/max(.01,abs(sin(a-u.yaw))))
 // Во что упёрлась машина u, если ехала в сторону a: живая машина, остов или стена. Точка касания лежит между ними
 function against(s,u,a){
  let p=point(u,a,.9),hit=null
  for(let o of s.tanks)if(o!==u&&o.hp>0&&d2(p,o)<27){let b=bearing(u,o);return {...point(u,b,clamp((reach(u,b)+dist(u,o)-reach(o,b))/2,1.8,3.2)),kind:'metal',who:o}}
  nearBlocks(s.world,p.x,p.z,2.8,b=>{
   if(!(b.roundHull?sq(p.x-b.x)+sq(p.z-b.z)<sq(b.w+2.8):abs(p.x-b.x)<b.w+2.8&&abs(p.z-b.z)<b.l+2.8))return false
   let q=b.roundHull?point(b,bearing(b,u),b.w):{x:clamp(u.x,b.x-b.w,b.x+b.w),z:clamp(u.z,b.z-b.l,b.z+b.l)}
   hit={x:q.x,z:q.z,kind:b.shape||/park|silo|hangar/.test(b.kind)?'metal':'stone'};return true
  })
  return hit
 }
 function update(s,t){
  list=list.filter(o=>s.time-o.at<1.5&&s.time>=o.at);rubs=[]
  for(let u of s.tanks){
   if(u.hp<=0||d2(u,t)>8100){was.delete(u);continue}
   let m=was.get(u),v=hypot(u.vx||0,u.vz||0)
   if(!m||s.time<m.t||s.time-m.t>.4){was.set(u,{v,a:u.yaw,t:s.time,at:-9});continue}
   if(s.time===m.t){for(let o of m.rub||[])rubs.push(o);continue}
   let lost=m.v-v,slide=abs(u.v)>1.2&&(u.vx===0)!==(u.vz===0)&&abs(sin(2*u.yaw))>.05,hard=(slide||u.v===0&&v===0)&&lost>1.6&&s.time-m.at>.4;m.rub=null
   if(hard||slide){
    let a=slide?u.yaw+(u.v<0?PI:0):m.a,c=against(s,u,a)
    if(c&&hard){m.at=s.time;if(!list.some(o=>o.u===c.who&&o.who===u&&s.time-o.at<.3))list.push({...c,at:s.time,power:lost,u,a,id:u.id*7.1+s.time*3.3})} // лоб в лоб: один удар на двоих
    if(c&&slide)rubs.push(...m.rub=[{...c,u,v:v*clamp(.35+1.4*sqrt(max(0,1-sq(v/u.v))),0,1),a:atan2(u.vx,-u.vz)}]) // чем круче прижат, тем сильнее скребёт
   }
   m.v=v;m.t=s.time;if(v>.4)m.a=atan2(u.vx,-u.vz)
  }
  // Таран с уроном: о нём сообщают правила. Дополняет уже замеченный упор или заводит новый, на обеих машинах остаются борозды
  for(let f of s.fx)if(f.type==='ram'&&!taken.has(f)){
   taken.add(f);if(d2(f,t)>8100)continue
   let [u,w]=s.tanks.filter(q=>d2(q,f)<36).sort((p,q)=>d2(p,f)-d2(q,f));if(!w)continue
   let a=bearing(u,w),o=list.find(o=>s.time-o.at<.3&&(o.u===u&&o.who===w||o.u===w&&o.who===u))
   if(!o)list.push(o={x:f.x,z:f.z,kind:'metal',who:w,u,a,at:f.at,power:0,id:u.id*7.1+f.at*3.3})
   o.ram=f.power;o.power=max(o.power,7+f.power*18);scuff(u,a,f.at,o.id);scuff(w,a+PI,f.at,o.id+5)
  }
 }
 // Борозды и вмятина на том борту, которым машина u встретила соседа в стороне a
 function scuff(u,a,at,id){
  let l=scarsOf(u),q=a-u.yaw,x=sin(q),z=-cos(q)
  for(let i=0;i<3;i++){let r=wob(id+i*3)-.5,g=wob(id+i*7);l.hull.push({p:new T.Vector4(x*reach(u,a)-z*r*1.7,.80+g*.7,z*reach(u,a)+x*r*1.7,at),d:new T.Vector4(-x,-.05,-z,i?1:2)});if(l.hull.length>8)l.hull.shift()}
  wearScars(l)
 }
 // Толчок камеры от своих ударов: [сила, сколько прошло]
 function jolt(s,t){let k=0,since=0;for(let o of list)if(o.u===t||o.who===t){let q=s.time-o.at,e=min(1,o.power/12)*(.62+.5*(o.ram||0))*max(0,1-q*3);if(e>k){k=e;since=q}}return [k,since]}
 // Качка корпуса после удара: обе машины клюют в сторону касания и успокаиваются. Наклон вперёд и вбок
 function rock(s,u){
  let x=0,z=0;for(let o of list)if(o.u===u||o.who===u){let q=s.time-o.at,a=bearing(u,o)-u.yaw,k=.075*min(1,o.power/13)*Math.exp(-3.4*q)*sin(12.5*q);x-=k*cos(a);z-=k*sin(a)*.8}
  return [x,z]
 }
 // Где касаются своей машины: направления и сила для прибора
 function marks(s,t){
  let l=[];for(let o of list)if(o.u===t||o.who===t){let k=1-(s.time-o.at)/1.1;if(k>0)l.push([bearing(t,o),k])}
  for(let o of rubs)if(o.u===t||o.who===t)l.push([bearing(t,o),.7])
  return l
 }
 function draw(s,t,P){
  let few=quality?1:.5
  for(let o of list){
   let age=s.time-o.at,d=dist(o,t),far=1+clamp((d-60)/140,0,1)*.8,k=clamp(o.power/11,.25,1),g=ground(o.x,o.z),dx=sin(o.a),dz=-cos(o.a);if(d>90)continue
   if(o.kind==='metal'){
    if(o.ram){ // удар с уроном: короткая белая вспышка в щели, веер искр и куски, отлетевшие от экранов
     if(age<.10){let e=1-age/.10,w=(.7+1.5*o.ram)*far,h=g+1.35;P.add(o.x,h,o.z,(1.3+age*16)*w,34*core(),21*core(),9*core(),e*e,0,1,1,1);burst(P,o.x,h,o.z,0,1,0,.95,quality?11:6,2.5*w,.66*w,(5+6*e)*core(.45),min(1,e*1.6),o.id)}
     if(age<1.1)for(let i=0,n=round((34+46*o.ram)*few);i<n;i++){
      let r=wob(o.id+i*3+1),q=wob(o.id+i*7+1),p=wob(o.id+i*11+1),life=.40+q*.70;if(age>life)continue
      let A=r*TAU,w=2.5+q*q*13,vx=cos(A)*w,vz=sin(A)*w,up=3.2+p*9,h=g+1.3+up*age-4.9*age*age,e=1-age/life
      if(h>g)streak(P,o.x+vx*age,h,o.z+vz*age,vx,up-9.8*age,vz,.16+p*.75*e,(.030+q*.030)*far,21*e*e+.9,10*e*e*e+.16,2.6*e*e*e*e,min(1,e*2))
     }
     for(let i=0,n=quality?16:9;i<n;i++){ // грязь и пыль выбило из-под обеих машин
      let r=wob(o.id+i*7+3),q=wob(o.id+i*5+3),A=(i+r*.8)/n*TAU,v=age/1.5,w=1.8+(1-Math.exp(-age*3.6))*(3.2+q*2.6),px=o.x+cos(A)*w,pz=o.z+sin(A)*w;P.add(px,ground(px,pz)+.5+age*(.5+r*.9),pz,(1.2+age*2.4+q)*far,.150,.132,.106,(.34+.36*o.ram)*(1-v)*(1-v)*min(1,age*16),r*6+age*.5)}
     if(age<1.3)for(let i=0;i<7;i++){let r=wob(o.id+i*3+2),q=wob(o.id+i*7+2),A=r*TAU,w=2+q*4,up=3+r*4.5,h=g+1.5+up*age-4.9*age*age;if(h>g+.05)P.add(o.x+cos(A)*w*age,h,o.z+sin(A)*w*age,(.16+q*.20)*far,.055,.050,.044,1,age*(5+q*9),0,1.7,1)}
    }
    if(age<.8)for(let i=0,n=round((10+26*k)*few);i<n;i++){ // сноп из щели между бортами: в стороны и вверх
     let r=wob(o.id+i*3),q=wob(o.id+i*7),p=wob(o.id+i*11),life=.22+q*.55;if(age>life)continue
     let side=(r<.5?-1:1)*(2.5+q*10*k),back=-(1+p*3),up=1.2+p*6*(.5+.5*k),vx=-dz*side+dx*back,vz=dx*side+dz*back,h=g+1+r*.7+up*age-4.9*age*age,e=1-age/life
     if(h>g)streak(P,o.x+vx*age,h,o.z+vz*age,vx,up-9.8*age,vz,(.05+p*p*.55)*(.35+.65*e),(.020+q*.018)*far,15*e*e+.7,6.6*e*e*e+.12,1.8*e*e*e*e,min(1,e*2)) // остывает: светлая и длинная, потом красная и короткая
    }
    // С обеих машин осыпается засохшая грязь
    for(let m of [o.u,o.who])if(m&&age<1.1)for(let i=0,n=quality?9:5;i<n;i++){
     let r=wob(o.id+i*3+m.id),q=wob(o.id+i*7+m.id),v=age/1.1,e=(i%2?1:-1),p=point(point(m,m.yaw,(i/(n-1)-.5)*5.6),m.yaw+PI/2,e*(1.75+age*(.5+r))),y=ground(p.x,p.z)
     P.add(p.x,max(y+.2,y+.75+q*.5-age*(.5+r*.6)),p.z,(.42+age*(1.1+q*.8))*far,.155,.138,.112,.62*k*(1-v)*(1-v)*min(1,age*16+.2),r*6+age)
     let fall=y+.9+r*.7+(q-.3)*age-4.9*age*age;if(fall>y)P.add(p.x+(q-.5)*age,fall,p.z+(r-.5)*age,.07+q*.09,.040,.034,.027,.95,0,0,1+r*1.5,1) // комья
    }
   }else for(let i=0,n=round((9+15*k)*few);i<n&&age<1.2;i++){ // щепки и крошка: из стены и сверху, из-под крыши
    let r=wob(o.id+i*3),q=wob(o.id+i*7),a=r*TAU,w=.8+q*2.8,high=i%3?1.1+r*1.4:2.6+r*1.2,h=g+high+(i%3?1.2+q*2.6:.2)*age-4.9*age*age;if(h<g)continue
    P.add(o.x+(cos(a)*w-dx*1.4)*age,h,o.z+(sin(a)*w-dz*1.4)*age,(.07+q*.10)*far,.10,.082,.062,.95,0,0,1+q*2,1)
   }
// Пыль: у стены стоит полосой вдоль неё и не лезет внутрь, между машинами невысокая
   let wall=o.kind==='stone',n=round((wall?13:4)*(quality?1:.67)),v=age/1.5,b=o.out??=bearing(o,o.u),nx=sin(b),nz=-cos(b),go=1-Math.exp(-age*3)
   for(let i=0;i<n;i++){
    let r=wob(o.id+i),q=wob(o.id+i*5),e=wob(o.id+i*9),side=(r-.5)*(wall?1.6+go*4.4:1.2+go*2.4),off=wall?.45+e*.5+go*(.5+e*1.1):(e-.5)*go*2
    P.add(o.x-nz*side+nx*off+age*.4,g+.3+q*(wall?2.7:1.1)+go*(.3+e*.8),o.z+nx*side+nz*off,(.7+go*(1.1+q))*far,wall?.21:.165,wall?.195:.150,wall?.17:.128,(wall?.55:.46)*k*(1-v)*(1-v)*min(1,age*14+.3),r*6+age*.4)
   }
  }
  for(let o of rubs)for(let i=0,n=quality?7:4;i<n;i++){ // борт трётся: короткие искры о железо, пыль о стену
   let w=s.time*(o.kind==='metal'?5.2:1.6)+i/n,c=floor(w),k=w-c,r=wob(c*3.1+i*5),q=wob(c*1.7+i*9),g=ground(o.x,o.z),dx=sin(o.a),dz=-cos(o.a)
   if(o.kind==='metal'){let t=k*.22,vx=-dx*(2+q*5)+(r-.5)*3,vz=-dz*(2+q*5)+(q-.5)*3,vy=.6+r*2.4;streak(P,o.x+vx*t,g+.8+q*.8+vy*t-4.9*t*t,o.z+vz*t,vx,vy-9.8*t,vz,.12+q*.2,.02,12,5.6,1.6,(1-k)*min(1,o.v/6))}
   else P.add(o.x-dx*k*2+(r-.5),g+.5+q*1.2+k*.5,o.z-dz*k*2+(q-.5),.5+k*1.3,.165,.150,.128,.30*(1-k)*min(1,k*8)*min(1,o.v/6),r*6)
  }
 }
 return {update,draw,jolt,rock,marks,list:()=>list,rubs:()=>rubs,reset(){list=[];rubs=[];was=new WeakMap();taken=new WeakSet()}}
})()
// ---------- Дома рушатся ----------
// Прочность и падение считает combat.js (batter): b.hp, b.struck, b.fallen. Здесь только вид: пробоины, полдома, обвал в пыли, завал и обломки вокруг.
// Стадии дома лежат в b.look (landscape.js, structures): целый, полуразрушенный, завал. На экране всегда одна из них
const demolish=(()=>{
 const LIFE=8.5,HOLES=40,SLOTS=3,geos={},white=new T.InstancedBufferAttribute(new Float32Array([1,1,1]),3)
 const breach=[[[6,4.6,4.5,3.9],[-2.6,5.25,-6,2.9]],[[6,7.36,4.5,4.6],[-2.6,8.4,-6,2.9]]] // откуда выбиты углы у ruin5 и ruin8 (art/building.py)
 let falls=[],marks=[],cursor=0,litter=0,world=null
 // Куски. Мелкая деталь (рама, балка, ставня) летит целиком, стена делится на клетки со сдвигом рядов, как в кладке, кровля падает крупными пластами
 // Работа долгая (до 60 мс), поэтому идёт порциями в начале боя: prepare. Понадобилось раньше — доделывается сразу
 const jobs=new Map()
 function pieces(model,fine=true){
  let key=model+(fine&&quality>0?'':'~');if(geos[key])return geos[key]
  let it=jobs.get(key)||carve(key);while(!it.next().done);jobs.delete(key);return geos[key]
 }
 function prepare(ms){let end=performance.now()+ms;for(let [key,it] of jobs){while(performance.now()<end)if(it.next().done){jobs.delete(key);break}if(performance.now()>=end)return}}
 function* carve(key){
  let model=key.replace('~',''),src=Art.geo(model,[key===model?'m':'m~']),I=src.index.array,N=src.attributes.position.count,cap=N+50000,used=N,names=['position','normal','color','aData'],pool={}
  for(let k of names){let a=src.attributes[k],A=pool[k]=new a.array.constructor(cap*a.itemSize);A.set(a.array)}
  let p=pool.position,role=pool.aData,up=new Int32Array(N),seat=new Map(),top=0
  // Какие грани срослись в одну деталь: вершины с общим местом
  yield
  for(let i=0;i<N;i++){if(!(i%3000))yield;let k=(round(p[i*3]*200)+4096)*67108864+(round(p[i*3+1]*200)+4096)*8192+round(p[i*3+2]*200)+4096,j=seat.get(k);if(j==null)seat.set(k,j=i);up[i]=j;top=max(top,p[i*3+1])}
  let root=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i},lo=new Float32Array(N*3).fill(1e9),hi=new Float32Array(N*3).fill(-1e9),area=new Float32Array(N)
  yield
  for(let i=0;i<I.length;i+=3){if(!(i%12000))yield;let a=root(I[i]);up[root(I[i+1])]=a;up[root(I[i+2])]=a}
  for(let i=0;i<I.length;i+=3){
   if(!(i%9000))yield
   let a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,r=root(I[i]),ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2]
   area[r]+=hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)/2;for(let v of [a,b,c])for(let j=0;j<3;j++){let q=p[v+j],o=r*3+j;if(q<lo[o])lo[o]=q;if(q>hi[o])hi[o]=q}
  }
  let size=r=>hypot(hi[r*3]-lo[r*3],hi[r*3+1]-lo[r*3+1],hi[r*3+2]-lo[r*3+2]),J=[],owner=[]
  // Большие грани режем пополам, пока не станут меньше клетки: иначе торчат клиньями
  let gap=(a,b)=>sq(p[a*3]-p[b*3])+sq(p[a*3+1]-p[b*3+1])+sq(p[a*3+2]-p[b*3+2]),mid=(i,j)=>{for(let k of names){let A=pool[k],z=k==='position'?3:4;for(let c=0;c<z;c++)A[used*z+c]=(A[i*z+c]+A[j*z+c])/2}return used++}
  let split=(a,b,c,r,q)=>{
   let u=gap(a,b),v=gap(b,c),w=gap(c,a),m=max(u,v,w);if(m<q||used>=cap){J.push(a,b,c);owner.push(r);return}
   if(m===u){let k=mid(a,b);split(a,k,c,r,q);split(k,b,c,r,q)}else if(m===v){let k=mid(b,c);split(a,b,k,r,q);split(a,k,c,r,q)}else{let k=mid(c,a);split(a,b,k,r,q);split(k,b,c,r,q)}}
  for(let i=0;i<I.length;i+=3){if(!(i%6000))yield;let r=root(I[i]),z=size(r),thin=area[r]<z*2.2;split(I[i],I[i+1],I[i+2],r,!thin?3.4:z<7?1e9:14)}
  let n=J.length,g=new T.BufferGeometry(),C=new Float32Array(n*4)
  for(let k of names){let a=src.attributes[k],z=a.itemSize,A=pool[k],Q=new A.constructor(n*z);for(let i=0,o=0;i<n;i++){if(!(i%30000))yield;for(let c=0,j=J[i]*z;c<z;c++)Q[o++]=A[j+c]}g.setAttribute(k,new T.BufferAttribute(Q,z,a.normalized))}
  for(let i=0;i<n;i+=3){
   if(!(i%6000))yield
   let a=J[i]*3,b=J[i+1]*3,c=J[i+2]*3,r=owner[i/3],o=r*3,z0=size(r),whole=z0<7&&area[r]<z0*2.2
   let x=whole?(lo[o]+hi[o])/2:(p[a]+p[b]+p[c])/3,y=whole?(lo[o+1]+hi[o+1])/2:(p[a+1]+p[b+1]+p[c+1])/3,z=whole?(lo[o+2]+hi[o+2])/2:(p[a+2]+p[b+2]+p[c+2])/3
   let roof=role[J[i]*4]===5||y>top*.58,W=roof?2.7:1.45,H=roof?3.2:1.15,R=floor(y/H),e=(R&1)*.5,u=floor(x/W+e+.22*sin(z*1.7)),v=floor(z/W+e+.22*sin(x*1.7)),w=wob(u*3.1+v*7.7+R*13.3+(roof?5.1:0)),beam=whole&&z0>2.6
   if(beam)w=wob(r*.37);if(roof||beam)w=(floor(w*17)+.5+(wob(w*91)-.5)*.42)/17.31 // большие куски почти не кувыркаются
   for(let j=0;j<3;j++)C.set(beam?[x,y,z,w]:[(u+.5-e)*W,(R+.5)*H,(v+.5-e)*W,w],(i+j)*4)
  }
  g.setAttribute('aPiece',new T.BufferAttribute(C,4));geos[key]=g
 }
 // Три рассыпающихся дома сразу. Сетка постоянная, меняются только её части
 const slots=Array.from({length:SLOTS},()=>{
  let m=Gfx.surfaceMaterial({art:true}),base=m.onBeforeCompile,fall={value:0},blow={value:new T.Vector4()};m.side=T.DoubleSide;m.customProgramCacheKey=()=>'crumble-3'
  m.onBeforeCompile=s=>{
   base(s);s.uniforms.uFall=fall;s.uniforms.uBlow=blow
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aPiece;uniform float uFall;uniform vec4 uBlow;')
   .replace('#include <project_vertex>',`{
    vec3 pc=aPiece.xyz;float h1=aPiece.w,h2=fract(h1*17.31),h3=fract(h1*41.77),bd=length(pc-uBlow.xyz);
    float own=uBlow.w>0.?step(bd,uBlow.w*(.85+.3*h2)):1.; // у полуразрушенного отваливается только угол
    float ft=max(0.,uFall-.03-h1*.13-min(bd,12.)*.026),rest=.45+h2*.8,high=max(0.,pc.y-rest);
    float down=min(4.2*ft*ft,high),q=min(1.,ft/sqrt(max(.02,high)/4.2));
    vec2 away=normalize(pc.xz+vec2(.013))*(.10+h3*1.05)*down*.36;
    float an=(h2-.5)*3.*q,ax=h3*6.283;vec3 k=vec3(cos(ax),0.,sin(ax)),v=transformed-pc;
    v=v*cos(an)+cross(k,v)*sin(an)+k*dot(k,v)*(1.-cos(an));
    float left=1.-smoothstep(1.3+h3*.5,2.0+h3*.5,uFall);
    transformed=pc+v*left*own+vec3(away.x,-down-(1.-left)*.8,away.y);
   }
   #include <project_vertex>`)
  }
  let g=new T.BufferGeometry(),mesh=new T.InstancedMesh(g,m,1);g.setAttribute('color',new T.BufferAttribute(new Float32Array(12),4));mesh.instanceColor=white; // цвет с прозрачностью: иначе шейдер соберётся не тот
  mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.visible=false
  return {mesh,g,fall,blow,until:-1}
 })
 // Пробоины: тёмная дыра со свежим сколом, лежит на стене
 const hole=(()=>{
  let m=new T.MeshLambertMaterial({color:0xffffff,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),g=new T.PlaneGeometry(1,1)
  m.customProgramCacheKey=()=>'hole-1'
  m.onBeforeCompile=s=>{
   s.uniforms.uNoise={value:Gfx.noise}
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vH;varying float vSeed;').replace('#include <begin_vertex>','#include <begin_vertex>\nvH=position.xy*2.;vSeed=dot(instanceMatrix[3].xyz,vec3(.37,.71,.53));')
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vH;varying float vSeed;uniform sampler2D uNoise;')
   .replace('#include <color_fragment>',`
    float n1=texture2D(uNoise,vH*.11+vec2(vSeed,vSeed*1.7)).r-.5,n2=texture2D(uNoise,vH*.42+vec2(vSeed*2.3,vSeed)).g-.5,d=length(vH),r=d*(1.+n1*1.5+n2*.7);
    float gap=1.-smoothstep(.30,.35,r),chip=(1.-smoothstep(.46,.62,r+n2*.35))*(1.-gap),soot=1.-smoothstep(.40,1.05,r);
    vec3 raw=vColor.rgb*(.72+n2*1.1);
    diffuseColor.rgb=mix(mix(vec3(.030,.026,.022),raw,chip),vec3(.006,.005,.005),gap);
    diffuseColor.a=max(gap,max(chip*.92,soot*.55))*(1.-smoothstep(.86,1.,d));`)
  }
  let mesh=new T.InstancedMesh(g,m,HOLES);mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(HOLES*3).fill(1),3);mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.renderOrder=-1;mesh.visible=false;return mesh
 })()
 const zero=new T.Matrix4().makeScale(0,0,0)
 const meshes=[hole,...slots.map(o=>o.mesh)]
 const wood=b=>b.look.q[0][3]>1.5&&b.look.q[0][3]<5
 const raw=b=>wood(b)?b.look.q[0].slice(0,3).map((n,i)=>n*1.25+[.050,.036,.022][i]):b.look.q[0][3]>5?[.17,.070,.045]:[.16,.095,.070] // свежий скол: светлое дерево, кирпич под штукатуркой
 const DUST={wood:[.132,.112,.089],wall:[.172,.155,.131]},dust=b=>DUST[wood(b)?'wood':'wall']
 const stage=b=>b.fallen!=null?2:b.look.items[1]&&b.hp<=b.full*.5?1:0
 function show(b,n){b.look.items.forEach((i,k)=>{if(i&&i.hidden!==(k!==n)){i.hidden=k!==n;i.flock.dirty=true}})}
 // Точка дома в мире: x вправо, z к зрителю в осях модели
 const spot3=(b,x,z)=>{let c=cos(b.look.yaw),s=sin(b.look.yaw);return [b.x+c*x+s*z,b.z-s*x+c*z]}
 function wipe(b,test){marks.forEach((o,i)=>{if(o&&o.b===b&&test(o)){marks[i]=null;hole.setMatrixAt(i,zero);hole.instanceMatrix.needsUpdate=true}});hole.visible=marks.some(Boolean)}
 // Снаряд попал в стену. Точку входа берём по прямой полёта: правила останавливают снаряд уже внутри коробки
 function hit(s,f){
  if(f.dx==null)return
  let b=s.world.homes?.find(b=>abs(f.x-b.x)<=b.w+.05&&abs(f.z-b.z)<=b.l+.05);if(!b||b.fallen!=null)return
  let u=f.dx?(f.x-b.x+Math.sign(f.dx)*b.w)/f.dx:99,v=f.dz?(f.z-b.z+Math.sign(f.dz)*b.l)/f.dz:99,side=u<v,q=min(u,v),x=f.x-f.dx*q,z=f.z-f.dz*q,y=f.y-b.y
  let nx=side?-Math.sign(f.dx):0,nz=side?0:-Math.sign(f.dz),c=cos(b.look.yaw),o={b,x:c*(x-b.x)-sin(b.look.yaw)*(z-b.z),z:sin(b.look.yaw)*(x-b.x)+c*(z-b.z),y}
  b.look.blow=o;b.look.hits.push({x,y:f.y,z,nx,nz,at:f.at,id:f.x*7.3+f.z*3.1+f.at*11});pieces(b.look.models[max(0,b.look.stage)],near(s,b))
  if(y<.9||(b.look.stage===1||b.ruined)&&breach[+((b.tall||b.h)>=8)].some(k=>hypot(o.x-k[0],y-k[1],o.z-k[2])<k[3]+.5))return // там стены уже нет
  let i=cursor++%HOLES,w=1.75+wob(f.at*3.7+f.x)*.55;marks[i]=o
  tmp.position.set(x+nx*.045,min(f.y,b.y+b.h-.7),z+nz*.045);tmp.rotation.set(0,atan2(nx,nz),0);tmp.scale.set(w,w*.92,1);tmp.updateMatrix();hole.setMatrixAt(i,tmp.matrix)
  hole.setColorAt(i,paint.setRGB(...raw(b)));hole.instanceMatrix.needsUpdate=hole.instanceColor.needsUpdate=true;hole.visible=true
 }
 const near=(s,b)=>dist(b,s.tanks[0])<70
 function begin(s,b,to,t){
  let l=b.look,from=l.models[l.stage]??l.models[0],item=l.items[l.stage]||l.items[0],p=l.blow||{x:0,y:2,z:b.l},slot=slots.reduce((a,o)=>o.until<a.until?o:a)
  let part=to===1?breach[+(b.h>=8)].reduce((a,k)=>hypot(k[0]-p.x,k[2]-p.z)<hypot(a[0]-p.x,a[2]-p.z)?k:a):null
  let src=pieces(from,near(s,b));for(let k in src.attributes)slot.g.setAttribute(k,src.attributes[k])
  ;['iWall','iRoof','iTrim'].forEach((k,i)=>slot.g.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(item.ex[i]),4)))
  slot.mesh.setMatrixAt(0,item.mat);slot.mesh.instanceMatrix.needsUpdate=true;slot.mesh.visible=true;slot.until=s.time+2.7
  if(part)slot.blow.value.set(part[0],part[1],part[2],part[3]*1.05);else slot.blow.value.set(p.x,p.y,p.z,0)
  let o={b,at:s.time,to,slot,part,id:b.x*3.7+b.z*1.9,tall:b.tall||b.h,wood:wood(b)};slot.owner=o;falls.push(o);if(falls.length>6)falls.shift()
  if(to===1){show(b,1);wipe(b,m=>breach[+(b.h>=8)].some(k=>hypot(m.x-k[0],m.y-k[1],m.z-k[2])<k[3]+.5))}
  else{show(b,3);wipe(b,()=>true);if(t)for(let i=0;i<12;i++){let a=i/12*TAU,q=1/max(abs(cos(a))/(b.w+1.2),abs(sin(a))/(b.l+1.2));shatter(s,b.x+cos(a)*q,b.z+sin(a)*q,2.4,t)}}
 }
 // Обломки разлетелись и легли по земле: у каждого своя высота и наклон
 function scatter(s,b){
  let pool=s.world.bits;if(!pool?.length)return
  for(let i=0;i<16;i++){
   let r=wob(b.x+i*3.1),q=wob(b.z+i*7.7),a=(i+r*.8)/16*TAU,e=1/max(abs(cos(a))/b.w,abs(sin(a))/b.l)+.5+q*q*4.4,x=b.x+cos(a)*e,z=b.z+sin(a)*e;if(obstruct(s.world,x,z,.4))continue
   let o=pool[litter++%pool.length],h=ground(x,z);tmp.position.set(x,h-.03,z);tmp.scale.setScalar(.9+r*.6);tmp.rotation.set(Math.atan(ground(x,z+.7)-h),r*TAU,-Math.atan(ground(x+.7,z)-h),'XYZ');tmp.updateMatrix()
   Object.assign(o,{x,z,hidden:false});o.mat.copy(tmp.matrix);o.cur=o.mat;o.flock.dirty=true
  }
 }
 function update(s,t){
  if(world!==s.world){world=s.world;falls=[];marks=[];cursor=litter=0;hole.visible=false;for(let i=0;i<HOLES;i++)hole.setMatrixAt(i,zero);hole.instanceMatrix.needsUpdate=true;for(let o of slots){o.mesh.visible=false;o.until=-1}
   for(let b of world.homes||[])for(let m of b.look.models.slice(0,2))if(m)for(let key of quality?[m,m+'~']:[m+'~'])if(!geos[key]&&!jobs.has(key))jobs.set(key,carve(key))}
  if(jobs.size&&s.time>2)prepare(1.5)
  for(let b of s.world.homes||[]){
   let n=stage(b),l=b.look;if(n===l.stage)continue
   if(l.stage==null||n<l.stage||n===2&&s.time-b.fallen>2){show(b,n);if(n===2)scatter(s,b)}else begin(s,b,n,t)
   l.stage=n
  }
  for(let o of falls){
   let age=s.time-o.at
   if(o.slot.owner===o){o.slot.fall.value=age;if(age>2.6||age<0)o.slot.mesh.visible=false}
   if(o.to===2&&!o.laid&&age>.5){o.laid=true;show(o.b,2);scatter(s,o.b)}
  }
  falls=falls.filter(o=>s.time-o.at<LIFE&&s.time>=o.at)
 }
 // Земля вздрагивает, когда рухнуло рядом: [сила, секунд назад]
 function jolt(s,t){let best=[0,0];for(let o of falls){let a=s.time-o.at-(o.to===2?.62:.45),d=dist(o.b,t),e=a>0&&d<80?(o.to===2?.72:.34)*max(0,1-a*1.7)*(1-d/80):0;if(e>best[0])best=[e,a]}return best}
 function draw(s,t,P){
  let few=quality?1:.45,snow=Gfx.share.snow.value>0
  for(let b of s.world.homes||[])if(b.look.hits.length){ // от удара из-под крыши и со стены сыплется
   b.look.hits=b.look.hits.filter(h=>s.time-h.at<1.5);if(b.fallen!=null||dist(b,t)>300)continue
   let plank=wood(b),c=dust(b)
   for(let h of b.look.hits){
    let a=max(0,s.time-h.at),v=a/1.5,tx=-h.nz,tz=h.nx,far=1+clamp((dist(b,t)-60)/140,0,1)*.8
    for(let i=0,n=round(12*few);i<n;i++){let r=wob(h.id+i*3+2),q=wob(h.id+i*7+2),g=(r-.5)*7,y=b.y+b.h-.1-a*(.8+q*1.4)-a*a*.8;if(y<b.y+.2)continue;P.add(h.x+tx*g+h.nx*(.3+a*.5*q),y,h.z+tz*g+h.nz*(.3+a*.5*q),(.45+a*(1.0+q))*far,...(snow&&i%2?[.36,.38,.41]:c),.46*(1-v)*(1-v)*min(1,a*12),r*6+a)}
    for(let i=0,n=round(16*few);i<n;i++){ // щепа или кирпич из пробоины
     let r=wob(h.id+i*3),q=wob(h.id+i*7),e=wob(h.id+i*11),out=1.5+q*5,sd=(r-.5)*6,y=h.y+(1.2+e*4.6)*a-4.9*a*a,x=h.x+(h.nx*out+tx*sd)*a,z=h.z+(h.nz*out+tz*sd)*a;if(y<ground(x,z)+.03)continue
     P.add(x,y,z,(.09+q*.13)*far,...(plank?[.115,.088,.060]:i%2?[.155,.070,.048]:[.22,.20,.175]),1,a*(7+q*12)+r*6,0,plank?1.5+e*4.5:1+e,1)
    }
   }
  }
  for(let o of falls){
   let b=o.b,a=max(0,s.time-o.at),d=dist(b,t);if(d>430)continue
   let far=1+clamp((d-60)/140,0,1)*.7,id=o.id,g=b.y,c=dust(b),H=o.tall,full=o.to===2
   if(!full){ // отвалился угол: пыль валит из пролома и бежит по крыше
    let [cx,cz]=spot3(b,o.part[0]*1.05,o.part[2]*1.05),v=a/3.4;if(v>=1)continue
    for(let i=0,n=round(20*few);i<n;i++){let r=wob(id+i*3),q=wob(id+i*7),A=r*TAU,go=1-Math.exp(-a*2.6),dn=min(1,a*1.1),y=max(g+.6,g+o.part[1]*(1-dn*(.35+.65*q))+go*(.4+r)),w=go*(1.4+q*3.0);P.add(cx+cos(A)*w+a*.4,y,cz+sin(A)*w,(1.2+go*(2.0+q*2.0))*far,c[0]*(.9+r*.2),c[1]*(.9+r*.2),c[2]*(.9+r*.2),.74*(1-v)*(1-v)*min(1,a*10+.1),r*6+a*.3)}
    if(a<1.4)for(let i=0,n=round(12*few);i<n;i++){let r=wob(id+i*5),q=wob(id+i*9),[x,z]=spot3(b,(r-.5)*14,(q-.5)*9);P.add(x,g+H+1.4+q*1.2+a*.8,z,(1.0+a*2.4)*far,...(snow?[.36,.38,.41]:c),.40*(1-a/1.4)**2*min(1,a*10),r*6+a)}
    for(let i=0,n=round(26*few);i<n;i++){let r=wob(id+i*3+1),q=wob(id+i*7+1),e=wob(id+i*11+1),A=r*TAU,w=1+q*4.5,y=g+o.part[1]*(.75+.4*e)+(e*3.2)*a-4.9*a*a,x=cx+cos(A)*w*a,z=cz+sin(A)*w*a;if(y<ground(x,z)+.03||a>1.8)continue
     P.add(x,y,z,(.10+q*.17)*far,...(i%3?[.12,.092,.066]:o.wood?[.09,.07,.055]:[.17,.080,.056]),1,a*(5+q*10)+r*6,0,1+e*4,1)}
    continue
   }
   let v=a/LIFE,edge=A=>1/max(abs(cos(A))/b.w,abs(sin(A))/b.l)
   for(let i=0,n=round(30*few);i<n;i++){ // вал пыли бежит от стен во все стороны
    let r=wob(id+i),q=wob(id+i*5),A=(i+r*.8)/n*TAU,k=max(0,a-.16-q*.2),go=1-Math.exp(-k*1.9),e=edge(A)*(.72+.28*min(1,k*2.4))+go*(2.2+q*5.2),x=b.x+cos(A)*e+a*.35,z=b.z+sin(A)*e;if(!k)continue
    P.add(x,max(ground(x,z),g-1)+.75+go*(.35+r*1.9)+a*.10,z,(1.7+go*(2.7+r*2.0)+a*.20)*far,c[0]*(.84+q*.3),c[1]*(.84+q*.3),c[2]*(.84+q*.3),.78*(1-v)**2.3*min(1,k*8),r*6+a*.12)}
   for(let i=0,n=round(24*few);i<n;i++){ // над домом встаёт столб
    let r=wob(id+i*3+4),q=wob(id+i*7+4),k=max(0,a-r*.45),go=1-Math.exp(-k*1.25),[x,z]=spot3(b,(r-.5)*b.w*1.7,(q-.5)*b.l*1.7);if(!k)continue
    P.add(x+a*.45+go*(r-.5)*3,g+1.2+(1-min(1,k*1.3))*H*.7+go*(1.4+q*H*.85)+a*.16,z+go*(q-.5)*3,(2.1+go*(2.6+r*2.2)+a*.24)*far,...(snow&&i%3===0?[.35,.37,.40]:c.map(n=>n*(.86+q*.28))),.72*(1-v)**2.1*min(1,k*5),r*6+a*.10)}
   if(a<2.2)for(let i=0,n=round(54*few);i<n;i++){ // доски и кирпич разлетаются с верха стен
    let r=wob(id+i*3+9),q=wob(id+i*7+9),e=wob(id+i*11+9),A=(i+r)/n*TAU,k=a-.05-q*.40;if(k<0)continue
    let w=1.2+q*5.2,p=edge(A)*.92+w*k,y=g+H*(.45+.70*e)*(1-.0*k)+(e*3.4-.6)*k-4.9*k*k,x=b.x+cos(A)*p,z=b.z+sin(A)*p;if(y<ground(x,z)+.03)continue
    P.add(x,y,z,(.11+r*.18)*far,...(o.wood||i%2?[.110,.086,.062]:i%4===1?[.165,.076,.052]:[.26,.24,.21]),1,k*(4+q*10)+r*6,0,o.wood||i%2?1.8+e*4.6:1+e*.8,1)}
  }
 }
 // Для первой отрисовки под землёй нужна хоть какая-то сетка с такими же данными: берём обломок
 function warm(){
  if(!slots[0].g.attributes.aPiece){const src=Art.geo('fall',['bit0~']).attributes,piece=new T.BufferAttribute(new Float32Array(src.position.count*4),4);for(const {g} of slots){for(const k in src)g.setAttribute(k,src[k]);g.setAttribute('aPiece',piece);for(const k of ['iWall','iRoof','iTrim'])g.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(4),4))}}
  return [hole,slots[0].mesh]
 }
 // Цвет пыли от попадания в эту стену
 const tint=(s,f)=>{let b=s.world.homes?.find(b=>abs(f.x-b.x)<=b.w+.05&&abs(f.z-b.z)<=b.l+.05);return b&&dust(b)}
 return {meshes,update,draw,hit,tint,jolt,pieces,carve,warm,list:()=>falls}
})()
// Temporarily suppress foliage crossing the third-person camera arm.
// This affects only rendering. Concealment uses the simulation's tree state.
function clearSightline(w,t,eye,now){
 let next=new Set(),dx=eye.x-t.x,dz=eye.z-t.z,dd=max(1,dx*dx+dz*dz)
 for(let j=bucket(t.z-30);j<=bucket(t.z+30);j++)
  for(let i=bucket(t.x-30);i<=bucket(t.x+30);i++)
   for(let tr of w.plantCells[j*BN+i]){
    // Скрытое дерево, которое танк только что сбил, не выскакивает перед камерой: появляется, когда уже почти легло
    if(tr.down){if(!tr.settled&&hiddenCrowns.has(tr)&&now-tr.at<.84/(tr.rate||1.35))next.add(tr);continue}
    let u=clamp(((tr.x-t.x)*dx+(tr.z-t.z)*dz)/dd,-.25,1)
    if(sq(t.x+u*dx-tr.x)+sq(t.z+u*dz-tr.z)<sq(1.55+tr.h*.43))next.add(tr)
   }
 for(let o of w.poles||[])if(!o.down){
  let u=((o.x-t.x)*dx+(o.z-t.z)*dz)/dd,hide=u>.06&&u<1.05&&sq(t.x+u*dx-o.x)+sq(t.z+u*dz-o.z)<2.4
  if(hide!==!!o.hidden){o.hidden=hide;for(let i of o.items){i.hidden=hide;i.flock.dirty=true}}
 }
 for(let tr of hiddenCrowns)if(!next.has(tr))for(let i of tr.items){i.hidden=false;i.flock.dirty=true}
 for(let tr of next)if(!hiddenCrowns.has(tr))for(let i of tr.items){i.hidden=true;i.flock.dirty=true}
 hiddenCrowns=next
}
