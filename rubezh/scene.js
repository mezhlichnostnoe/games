'use strict'
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
renderer.domElement.id='game'
document.body.prepend(renderer.domElement)
const camera=new T.PerspectiveCamera(55,1,.25,1300)
const tmpVector=new T.Vector3(),look=new T.Vector3()
const zoneGeo=new T.CylinderGeometry(1,1,93,144,1,true)
renderer.toneMapping=T.CustomToneMapping;renderer.toneMappingExposure=Gfx.exposure;renderer.info.autoReset=false
renderer.shadowMap.type=T.PCFShadowMap
// Граница зоны: бегущие полосы, ярче у земли
const zoneMat=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,uniforms:{uTime:Gfx.share.time,uR:{value:1}},
 vertexShader:'varying vec2 u;varying float h,vD;void main(){u=uv;h=position.y;vec4 m=modelViewMatrix*vec4(position,1.);vD=length(m.xyz);gl_Position=projectionMatrix*m;}',
 fragmentShader:`varying vec2 u;varying float h,vD;uniform float uTime,uR;void main(){
  float k=exp(-max(h+6.,0.)*.055),nr=smoothstep(330.,90.,vD),s=.5+.5*sin(u.x*floor(uR*.9+8.)*6.2832+h*.35-uTime*1.4),l=smoothstep(.92,1.,sin(h*1.1-uTime*2.2))*nr;
  gl_FragColor=vec4(mix(vec3(.20,.25,.28),vec3(.16,.50,.92),smoothstep(420.,140.,vD))*(1.+.8*l),(.10+.34*k*(.55+.45*s)+.10*l*k)*mix(.45,1.,smoothstep(420.,140.,vD))*(1.-smoothstep(30.,46.,h)));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`})
const post=new Gfx.Post(renderer),puffs=new Gfx.Puffs(),envMap=Gfx.environment(renderer)
const skyDome=new T.Mesh(new T.SphereGeometry(1100,32,20),Gfx.skyMaterial())
const tracerMat=new T.MeshBasicMaterial({color:new T.Color(14,6.5,2),toneMapped:true,fog:false}),flashLight=new T.PointLight(0xffa049,0,70,1.7)
// Один материал на всю игру: если пересоздавать его в каждом бою, шейдер собирается заново
const trackMat=new T.MeshLambertMaterial({color:0x2e261b,transparent:true,opacity:.46,depthWrite:false})
let tracks,trackCursor,trailLast,hiddenCrowns,tracers=[],visualTime=0
let scene,wall,sun,actors,props,quality=1,focus=0
function disposeScene(){
 if(!scene)return
 sun.shadow.dispose()
 for(let m of [...actors.values(),...props.values()])freeInstances(m.g||m)
 for(let f of flocks)if(f.extra.length)for(let l of f.levels)for(let m of l.ms)m.geometry.dispose()
 scene.remove(skyDome,puffs.mesh,flashLight,rain,serviceRing.mesh,strikes.mesh,blobs.mesh)
 scene.traverse(o=>{if(o.isInstancedMesh)o.dispose()})
}
function initScene(s){
 disposeScene()
 scene=new T.Scene()
 scene.fog=new T.FogExp2(Gfx.fogColor,.0027);scene.environment=envMap
 scene.add(new T.HemisphereLight(0xb4bcc2,0x5a5246,2.1))
 sun=new T.DirectionalLight(0xd9d0c0,1.7);scene.add(sun,sun.target)
 sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;sun.shadow.normalBias=.05
 Object.assign(sun.shadow.camera,{left:-68,right:68,top:68,bottom:-68,near:4,far:330})
 sun.shadow.camera.updateProjectionMatrix()
 scene.add(skyDome,puffs.mesh,flashLight,rain,serviceRing.mesh,strikes.mesh,blobs.mesh);flashLight.intensity=0;serviceRing.reset();strikes.reset()
 landscape(scene,s.world);addDetail(scene,s.world);wall=new T.Mesh(zoneGeo,zoneMat);scene.add(wall)
 actors=new Map();props=new Map()
 tracks=new T.InstancedMesh(shapes.box,trackMat,900)
 tracks.receiveShadow=true;tracks.setMatrixAt(0,new T.Matrix4().makeScale(0,0,0));tracks.count=1;tracks.frustumCulled=false;trackCursor=0;trailLast=new Map();hiddenCrowns=new Set()
 scene.add(tracks)
 tracers=Array.from({length:12},()=>{let o=new T.Mesh(shapes.box,tracerMat);o.visible=false;scene.add(o);return o})
 applyQuality()
}
// Все шейдеры сцены собираем разом перед первым кадром: драйвер делает это параллельно, загрузка короче.
// Скрытое (трассер, след попадания, граница зоны) тоже входит, иначе первый выстрел замирал на 150 мс.
// Одной сборки мало: видеодрайвер доделывает программу при первой отрисовке. Поэтому рисуем их разок глубоко под землёй.
let cold=true
function warmUp(){
 cold=false
 if(quality)post.warm()
 renderer.setRenderTarget(quality?post.main:null);renderer.compile(scene,camera)
 let back=[]
 for(let o of [strikes.mesh,serviceRing.mesh,tracers[0],wall,rain])if(!o.visible){
  let y=o.position.y,cull=o.frustumCulled;back.push(()=>{o.visible=false;o.position.y=y;o.frustumCulled=cull})
  o.visible=true;o.frustumCulled=false;o.position.y=-900
 }
 return ()=>back.forEach(f=>f())
}
// Ступени внутри высокого качества: 3 полная, 2 экономная, 1 без сглаживания и теней. Игра сама спускается, если кадры идут дольше 22 мс
let tier=3,pace={at:0,sum:0,n:0,skip:60}
try{tier=clamp(+localStorage.getItem('rubezh.tier')||3,1,3)}catch(e){}
function watchPace(){
 let now=performance.now(),d=now-pace.at;pace.at=now
 if(!quality||document.hidden||d>400){pace.skip=60;pace.sum=pace.n=0;return}
 if(pace.skip-->0)return
 pace.sum+=d;if(++pace.n<80)return
 let mean=pace.sum/pace.n;pace.sum=pace.n=0
 if(mean>22&&tier>1){tier--;pace.skip=60;try{localStorage.setItem('rubezh.tier',tier)}catch(e){}applyQuality()}
}
function applyQuality(){
 let shadows=!!quality&&tier>1;renderer.shadowMap.enabled=shadows;sun.castShadow=shadows;Gfx.share.glint.value=shadows?1e3:.10
 let size=tier>2?2048:1024;if(sun.shadow.mapSize.x!==size){sun.shadow.mapSize.set(size,size);sun.shadow.map?.dispose();sun.shadow.map=null}
 renderer.setPixelRatio(quality?min([.8,1,1.35][tier-1],devicePixelRatio,[1100,1600,1920][tier-1]/innerWidth):min(1,960/innerWidth))
 post.samples=[0,2,4][tier-1];flockView[0]=1e9
 renderer.setSize(innerWidth,innerHeight);cold=true
}
// Ступень подробности по расстоянию. В лёгком режиме самой подробной нет, а простая начинается ближе
function farness(d,zoom,near,mid){let k=zoom?2.7:1;return quality&&d<(near*k)**2?0:d<(mid*k*(quality?1:.5))**2?1:2}
// Камера на пружинах. Отъезд от стен, высота, склон и прицел меняются с плавным разгоном, скачок бывает только при смене машины или боя
const rig={key:null,world:null,x:0,z:0,back:0,base:0,y:0,scope:0,reach:64}
function spring(k,to,time,dt){ // скорость непрерывна, перелёта нет
 let w=2/time,x=w*dt,e=1/(1+x+.48*x*x+.235*x*x*x),c=rig[k]-to,v=rig['~'+k]||0,q=(v+w*c)*dt;rig['~'+k]=(v-w*q)*e;return rig[k]=to+(c+q)*e
}
function boomRoom(w,t,yaw,base,top,back){ // сколько места за машиной до первой преграды, с точностью до сантиметров
 const blocked=d=>{let p=point(t,yaw,-d),h=ground(p.x,p.z)+1.1;nearBlocks(w,p.x,p.z,1,b=>{if(abs(b.x-p.x)<b.w+1&&abs(b.z-p.z)<b.l+1)h=max(h,b.y+b.h+3.3)});return mix(base+2.8,top,d/back)<h}
 let clear=0;for(let i=1;i<=14;i++){let d=back*i/14;if(blocked(d)){let hi=d;for(let k=0;k<6;k++){let m=(clear+hi)/2;if(blocked(m))hi=m;else clear=m}return max(1.7,clear-.35)}clear=d}
 return back
}
function updateScene(s,t,yaw,zoom,pitch,menu,delta){
 let w=s.world;let base=ground(t.x,t.z)
 if(!menu)watchPace();visualTime+=delta;Gfx.share.time.value=visualTime
 let x=sin(yaw),z=-cos(yaw),key=menu?'menu':t.id,vx=t.x-rig.x,vz=t.z-rig.z,snap=rig.key!==key||rig.world!==w||hypot(vx,vz)>8,to=(k,v,time)=>snap?(rig['~'+k]=0,rig[k]=v):spring(k,v,time,delta)
 Object.assign(rig,{key,world:w,x:t.x,z:t.z})
 let aimed=zoom&&!menu?1:0;to('scope',aimed,.10);to('strain',menu?0:t.charge||0,.14); // сильный выстрел: взгляд сжимается, на упоре машину трясёт
 if(abs(rig.scope-aimed)<.003)rig.scope=aimed
 let scope=rig.scope,height=menu?6.0:mix(6.9,3.5,scope),full=menu?17.6:mix(17.2,4.2,scope)
 if(menu)pitch=-.067
 let sinceShot=s.time-t.shot,force=1+1.5*(t.lastPower||0),shake=force*(sinceShot<.035?max(0,sinceShot/.035):max(0,1-(sinceShot-.035)*3.6)**1.5)
 let focusDist=mix(64,138,scope)
 let contacts=s.tanks.filter(u=>visible(s,t,u))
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
  let k=snap||delta<=0?0:min(20,.34/delta);if(k&&hypot(vx,vz)*k>1.5)room=min(room,mix(full,boomRoom(w,{x:t.x+vx*k,z:t.z+vz*k},yaw,base,top,full),.9))
 }
 to('back',room,room<rig.back?.17:.55)
 let back=rig.back,eye=point(t,yaw,-back),lift=max(rig.base+min(height,3.9+back*.38),ground(eye.x,eye.z)+(scope>.5?1.5:2.4))
 to('y',lift,.17);let eyeY=max(rig.y,ground(eye.x,eye.z)+1.1)
 let near=0,since=0;if(!menu)for(let f of s.fx)if(f.type==='blast'){let g=s.time-f.at,d=dist(f,t),q=d<90?max(0,1-g*1.9)*(1-d/90)**1.6:0;if(q>near){near=q;since=g}}
 let jolt=menu?0:max(0,1-(s.time-t.hurt)*4) // толчок при пробитии: в лёгком режиме красной виньетки нет
 camera.position.set(eye.x+near*near*.30*sin(since*53),eyeY+shake*.2+jolt*jolt*.30*sin((s.time-t.hurt)*48)+near*near*.42*sin(since*41)+rig.strain**3*.022*sin(visualTime*71),eye.z) // тряска начинается с нуля, а не рывком
 clearSightline(w,t,eye);animateNature(s,[t,...contacts]);updateFlocks(camera,yaw,!!zoom)
 camera.fov=menu?44:mix(53,23,scope)*(1-.085*rig.strain)+shake
 camera.setViewOffset(innerWidth,innerHeight,menu?-innerWidth*.188:0,0,innerWidth,innerHeight);camera.lookAt(t.x+x*focusDist,targetY,t.z+z*focusDist);camera.updateProjectionMatrix();camera.updateMatrixWorld()
 Gfx.share.px.value=2*Math.tan(camera.fov*PI/360)/max(1,renderer.domElement.height)
 skyDome.position.copy(camera.position)
 sun.target.position.set(round((t.x+x*(zoom?0:22))/2)*2,base,round((t.z+z*(zoom?0:22))/2)*2);sun.position.copy(sun.target.position).add(tmpVector.copy(Gfx.sunDir).multiplyScalar(165))
 wall.visible=!menu;wall.position.set(s.zone.x,0,s.zone.z);wall.scale.set(max(.1,s.zone.r),1,max(.1,s.zone.r));zoneMat.uniforms.uR.value=s.zone.r
 rain.visible=!zoom&&(!quality||tier>1);rain.geometry.instanceCount=quality?4200:1100;blobs.begin(!quality||tier<2)
 if(grassMesh){grassMesh.visible=!!quality&&!zoom;grassMesh.geometry.instanceCount=[4500,8500,15000][tier-1]}
 for(let original of s.tanks){
  let u=menu&&original.id===0?t:original
  let m=actors.get(original)
  let show=menu?u.id===0:u.hp>0&&(u===t?(!zoom&&back>4):contacts.includes(u))
  if(!show){if(m)m.g.visible=false;continue}
  if(!m||m.key!==vehicleKey(u)){
   // Новая модель берёт общие детали раньше, чем старая их отпустит
   let old=m;m=vehicle(u,s.human&&u.id===0);if(old){m.run.odo=old.run.odo;freeInstances(old.g)}
   scene.add(m.g);actors.set(original,m)
  }
  m.tint(u.paint)
  m.g.visible=true;m.detail(u===t?quality?0:1:farness(d2(u,t),zoom,42,120))
  m.g.position.set(u.x,ground(u.x,u.z),u.z)
  if(!menu&&quality&&abs(u.v)>.7){
   let old=trailLast.get(u)
   if(!old||d2(u,old)>1.35){
    for(let side of [-1,1]){
     let pos=point(u,u.yaw+PI/2,side*1.87),p=point(pos,u.yaw,1),q=point(pos,u.yaw,-1)
     tmp.position.set(pos.x,ground(pos.x,pos.z)+.035,pos.z)
     tmp.rotation.set(Math.atan((ground(p.x,p.z)-ground(q.x,q.z))*.5),-u.yaw,0,'YXZ')
     tmp.scale.set(.60,.012,1.2);tmp.updateMatrix();tmp.rotation.order='XYZ';tracks.setMatrixAt(trackCursor,tmp.matrix)
     trackCursor=(trackCursor+1)%900;tracks.count=min(900,tracks.count+1)
    }
    tracks.instanceMatrix.needsUpdate=true;trailLast.set(u,{x:u.x,z:u.z})
   }
  }
  let a=point(u,u.yaw,2),b=point(u,u.yaw,-2),c=point(u,u.yaw+PI/2,2),d=point(u,u.yaw-PI/2,2)
  m.g.rotation.set(Math.atan((ground(a.x,a.z)-ground(b.x,b.z))/4),-u.yaw,Math.atan((ground(c.x,c.z)-ground(d.x,d.z))/4),'YXZ')
  m.tower.rotation.y=u.yaw-u.gun
  // Гусеницы крутятся по реальной скорости бортов, корпус клюёт при разгоне и выстреле
  let dt=min(delta,.1),spin=dt>0?wrap(u.yaw-(m.yaw??u.yaw))/dt:0,v0=m.v??u.v;m.v=mix(v0,u.v,1-Math.exp(-dt*14));m.yaw=u.yaw
  let acc=dt>0?(m.v-v0)/dt:0
  if(dt>0){m.run.odo[0]+=(u.v+spin*1.86)*dt;m.run.odo[1]+=(u.v-spin*1.86)*dt;m.roll()}
  let hard=1+.8*(u.lastPower||0),kick=hard*max(0,1-(s.time-u.shot)*2.4/hard),rel=u.gun-u.yaw,rough=min(1,abs(u.v)/16)*.011
  let wantX=clamp(acc*.0045,-.05,.05)+kick*kick*.034*cos(rel)+rough*sin(visualTime*9+u.id),wantZ=clamp(spin*u.v*.0022,-.04,.04)-kick*kick*.03*sin(rel)+rough*.6*cos(visualTime*7.3+u.id)
  m.px=mix(m.px||0,wantX,1-Math.exp(-dt*9));m.pz=mix(m.pz||0,wantZ,1-Math.exp(-dt*9))
  m.body.rotation.set(m.px,0,m.pz);blobs.add(m.g)
  m.barrel.rotation.x=-m.px*cos(rel)+Math.atan(solution(u,u===t?targetAt(s,u,u.gun,contacts):u.ai.target).slope)-m.g.rotation.x*cos(u.gun-u.yaw)
  m.barrel.position.z=.47*max(0,1-(s.time-u.shot)*3.1)*min(1.4,hard)-.10*(u.charge||0)
 }
 blobs.end()
 for(let p of w.sites){
  if(d2(p,t)>420**2){let m=props.get(p);if(m)m.visible=false;continue}
  if(!props.has(p)){let g=siteModel(p);g.userData.born=s.time;scene.add(g);props.set(p,g)}
  let m=props.get(p);m.visible=true;m.userData.detail?.(farness(d2(p,t),zoom,34,95))
 }
 serviceRing.update(s,t,yaw,menu,delta)
 effects(s,t,contacts);updateGrass(camera,t,contacts)
 let hurt=menu?0:clamp(1-(s.time-t.hurt)*1.6,0,.75)
 renderer.info.reset();let undo=cold&&warmUp()
 if(quality)post.render(scene,camera,hurt,visualTime)
 else{renderer.setRenderTarget(null);renderer.render(scene,camera)}
 if(undo)undo()
 return {contacts,lock}
}
// Дым, огонь, искры и пыль. Всё одним вызовом отрисовки.
const wob=n=>{let v=sin(n*91.7+13.3)*4371.13;return v-floor(v)}
// Пламя: языки стоят на месте и дышат, клочья отрываются и гаснут, выше летят искры
function flame(P,x,y,z,s,e,id){
 for(let k=0;k<9;k++){let r=wob(id+k),q=wob(id+k+9),big=k<4?1:.62,p=visualTime*(5+r*5)+k*2.1,w=s*big*(.60+r*.5)*(1+.13*sin(p)),h=1.65+.45*sin(p*.7+k)+.20*sin(p*1.9)
  P.add(x+(r-.5)*s*(k<4?1.0:1.8),y+w*h*.43,z+(q-.5)*s*(k<4?1.0:1.8),w,9,3.4,.7,e*(.62+.26*sin(p*1.7)),.08*sin(p*.6)+(r-.5)*.30,1,h,2)}
 for(let k=0;k<3;k++){let r=wob(id+k*3),v=(visualTime*(1.2+r*.6)+k/3)%1;P.add(x+(r-.5)*s*.8+v*v*.4,y+s*(1.0+v*1.0),z+(wob(id+k*7)-.5)*s*.8,s*(.52-v*.22),9,2.8,.5,(1-v)*(1-v)*min(1,v*6)*.7*e,sin(k*5+v*5)*.6,1,2.1,2)}
 for(let k=0;k<7;k++){let r=wob(id+k*5),v=(visualTime*(.35+r*.35)+k/7)%1;P.add(x+(r-.5)*s+sin(v*7+k*3)*.35+v*v*2.2,y+s*1.1+v*(3.2+r*3),z+(wob(id+k*11)-.5)*s-v*v*1.0,.085,14,5.5,1.2,(1-v)*e,0,1,1,1)}
}
// Искра-штрих: мягкая точка, вытянутая вдоль скорости так, как её видит камера
const viewRight=new T.Vector3(),viewUp=new T.Vector3()
const core=(soft=.22)=>quality?1:soft // в лёгком режиме нет свечения вокруг яркого, сверхбелое ядро даёт диск с резким краем
function streak(P,x,y,z,vx,vy,vz,len,w,r,g,b,a){
 let sx=vx*viewRight.x+vy*viewRight.y+vz*viewRight.z,sy=vx*viewUp.x+vy*viewUp.y+vz*viewUp.z,l=hypot(sx,sy)
 P.add(x,y,z,w,r,g,b,a,atan2(-sx,sy),1,max(1,len*l/max(.01,hypot(vx,vy,vz))/w),1)
}
// Выстрел: газы рвутся вперёд по стволу и в стороны, под стволом вздрагивает грязь. Возвращает силу света
function muzzleBlast(P,f,age,id,dx,dz,own,era){
 let {x,y,z}=f,v=age/f.span,e=1-v,aim=own&&camera.fov<30,hard=f.power||0,size=([1,1.18,1.42][era]||1)*(aim?.42:1)*(1+.55*hard),few=quality?1:.6,go=1-Math.exp(-age*26)
 if(aim)y-=.75 // в прицеле вспышка маленькая и ниже перекрестия, иначе она закрывает цель
 if(age<.09){let q=1-age/.09;P.add(x+dx*.7,y,z+dz*.7,(3.2+age*26)*size,40*core(),25*core(),11*core(),q*q,0,1,1,1);for(let i=0;i<7;i++){let r=wob(id+i*3),k=wob(id+i*5);P.add(x+dx*(.4+r),y+(k-.5)*.4,z+dz*(.4+r),(.42+r*.35)*size,32*core(.3),15*core(.3),4.5*core(.3),q,(i/7+r*.09)*TAU,1,4+k*5,1)}}
 for(let i=0,n=round(11*few);i<n;i++){ // язык раскалённых газов
  let r=wob(id+i),q=wob(id*3+i),d=(.3+i/n*5.2)*go*size,side=(r-.5)*(1.1+i/n*1.7)*go*size
  P.add(x+dx*d-dz*side,y+(q-.42)*(.7+i/n*.9)*go*size,z+dz*d+dx*side,(.75+go*(.9+r*.8)+v*.7)*size,clamp(1.12-v*(.75+q*.7)-i/n*.18,0,1),.20,0,.95*min(1,e*2.4),r*6+age*4,0,1,3)
 }
 if(hard>.2&&!aim)for(let side of [-1,1])for(let i=0;i<5;i++){ // сильный выстрел: пламя бьёт и через окна дульного тормоза
  let r=wob(id+i*13+side),d=(.5+i*.75)*go*hard*size;P.add(x-dx*.5-dz*side*d,y+(r-.4)*.6*go,z-dz*.5+dx*side*d,(.55+go*(.6+r*.6)+v*.5)*size,clamp(1.05-v*(.9+r*.6)-i*.09,0,1),.20,0,.9*min(1,e*2.2),r*6,0,1,3)}
 for(let i=0,n=12+round(10*hard);i<n;i++){let r=wob(id+i*7),q=wob(id+i*11),w=26+q*30,vx=dx*w-dz*(r-.5)*22,vy=(q-.4)*13,vz=dz*w+dx*(r-.5)*22;streak(P,x+vx*age,y+vy*age,z+vz*age,vx,vy,vz,.9+q,.09,18,9,2.6,e)}
 return e*(era===2?1.9:1.5)*(1+.6*hard)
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
function boom(P,f,age,id,far){
 let {x,y,z}=f,few=quality?1:.6,big=1+clamp((far-70)/180,0,1)*.5,go=1-Math.exp(-age*5.5)
 if(age<.13){ // вспышка: белое ядро и лучи
  let e=1-age/.13;P.add(x,y+1.4,z,(7+age*60)*big,44*core(),30*core(),15*core(),e*e,0,1,1,1)
  for(let i=0;i<9;i++){let r=wob(id+i*3),q=wob(id+i*5);P.add(x+(r-.5)*2,y+1.5+q*1.2,z+(q-.5)*2,(1.0+r*.9)*big,34*core(.3),17*core(.3),5*core(.3),e,(i/9+r*.05)*TAU,1,4.5+q*4+age*30,1)}
 }
 // Пыль, сорванная ударом с земли
 for(let i=0,n=round(20*few);i<n;i++){
  let r=wob(id+i*7),a=(i+r*.7)/n*TAU,w=1.6+(1-Math.exp(-age*4.2))*(7.5+r*4),v=clamp(age/(1.25+r*.6),0,1),px=x+cos(a)*w,pz=z+sin(a)*w
  P.add(px,ground(px,pz)+.7+age*.8*(.5+r),pz,2.0+go*3.4+r,.155,.133,.107,.86*(1-v)*(1-v)*min(1,age*22),r*6+age*.7)
 }
 // Клубы: каждый со своим жаром. Верхние горячее и живут дольше, нижние сразу уходят в копоть
 for(let i=0,n=round(30*few);i<n;i++){
  let r=wob(id+i),q=wob(id*3+i),a=i*2.4+r,top=i/n,w=go*(1.1+q*3.4)*(1-top*.42),up=(.5+top*5.2*go)+age*(1.9+top*3.8)*(1-age*.17),heat=clamp(1.02-age*(.62+q*1.25-top*.22),0,1),v=clamp((age-.85)/1.15,0,1)
  P.add(x+cos(a)*w+age*age*.55,y+up-.4,z+sin(a)*w-age*age*.28,(1.6+go*(2.3+r*2.2)+age*1.6)*big,heat,.040+q*.022,0,.97*(1-v)*min(1,age*40+.3),r*6+age*(q-.5)*1.6,0,1,3)
 }
 // Огненные струи из люков
 if(age<.95)for(let i=0;i<5;i++){let r=wob(id+i*13),e=clamp(1.15-age*1.3,0,1);P.add(x+(r-.5)*2.6,y+1.6+e*2.6,z+(wob(id+i*17)-.5)*2.2,(1.5+r)*(.5+e*.7),12,4.2,.8,e,(r-.5)*.7,1,2.6+r,2)}
 // Куски железа с дымными хвостами и искры
 for(let i=0,n=round(13*few);i<n;i++){
  let r=wob(id+i*5),q=wob(id+i*9),a=r*TAU,w=4+q*9,at=b=>[x+cos(a)*w*b,y+1+(7.5+q*8)*b-9.8*b*b*.5,z+sin(a)*w*b],[px,py,pz]=at(age);if(py<ground(px,pz)-.1)continue
  P.add(px,py,pz,(.30+r*.36)*big,.03,.028,.026,1,age*(6+q*9),0,1.5,1)
  if(i%2)for(let k=1;k<6;k++){let b=age-k*.055;if(b<0)break;let [u,h,g]=at(b);P.add(u,h+k*.05,g,.38+k*.17,clamp(.75-age*.8-k*.06,0,1),.07,0,.62-k*.10,k+r*6,0,1,3)}
 }
 for(let i=0;i<24;i++){let r=wob(id+i*5+2),q=wob(id+i*9+4),a=r*TAU,v=5+q*13,e=clamp(1.15-age*.85,0,1),b=y+1+(5+q*10)*age-9.8*age*age*.5;if(b>y-1.2)streak(P,x+cos(a)*v*age,b,z+sin(a)*v*age,cos(a)*v,5+q*10-9.8*age,sin(a)*v,.35+q*.55,(.09+q*.08)*big,18,8,2,e)}
 return age<.13?2.2-age*6:max(0,1.45-age*1.35)*(1+.12*sin(age*61))
}
function effects(s,t,contacts){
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
   let e=boom(P,f,age,id,dist(f,t));if(e>light){light=e;lp=[f.x,f.y+2.6+age*4,f.z,900]}
  }else if(f.type==='hit'||f.type==='spark'||f.type==='dust'||f.type==='upgrade')strikes.take(s,f,t) // рисует strikes, дольше самого события
  else for(let i=0;i<6;i++){let r=wob(id+i),a=r*TAU;P.add(f.x+cos(a)*k*1.7,f.y+k*(1.5+r*2),f.z+sin(a)*k*1.7,.9+k*3.2,.40,.31,.20,(1-k)*.62,r*6+k)}
 }
 strikes.draw(s,t,P)
 // Щепки, солома и пыль от того, что смяли гусеницы или снесло взрывом
 for(let o of s.world.crunch){
  let age=s.time-o.at,far=d2(o,t);if(age<0||age>1.2||far>19600)continue
  let id=o.x*3.7+o.z*5.1,y=ground(o.x,o.z),soft=/hay|bale|bags|bed/.test(o.kind),c=o.kind==='hay'||o.kind==='bale'?[.24,.20,.125]:soft?[.17,.145,.11]:[.12,.105,.085],v=age/1.2,dx=sin(o.angle),dz=-cos(o.angle)
  for(let i=0;i<4;i++){let q=wob(id+i*3),a=i*1.6+q*2,g=1-Math.exp(-age*4);P.add(o.x+cos(a)*(.6+g*1.5)+dx*g,y+.4+q*.6+g*.8,o.z+sin(a)*(.6+g*1.5)+dz*g,1.0+g*2.3+q*.7,c[0],c[1],c[2],(soft?.55:.34)*(1-v)*(1-v)*min(1,age*18+.3),q*6+age)}
  if(far<6400)for(let i=0;i<(soft?7:12);i++){let q=wob(id+i*7),e=wob(id+i*11),a=e*TAU,h=y+.6+(2.2+q*3.4)*age-6.5*age*age;if(h>y)P.add(o.x+(e-.5)*2.4+(cos(a)*1.8+dx*3.2)*age,h,o.z+(q-.5)*2.4+(sin(a)*1.8+dz*3.2)*age,.10+q*.11,c[0]*.75,c[1]*.75,c[2]*.75,.95,a+age*(7+q*9),0,3.6,1)}
 }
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
  // Земля мокрая: из-под гусениц низкая грязная взвесь и комья, сухой пыли нет
  if(quality&&abs(u.v)>3){let f=min(1,abs(u.v)/16),dir=-Math.sign(u.v),near=d2(u,t)<8100;for(let side of [-1,1]){
   let rear=point(point(u,u.yaw+PI/2,side*1.9),u.yaw,dir*3)
   for(let k=0;k<4;k++){let v=(visualTime*1.15+k*.25+side*.07)%1,p=point(rear,u.yaw,dir*abs(u.v)*.34*v)
    P.add(p.x+sin(k*5+u.id)*v*.8,y+.35+v*.9,p.z+cos(k*5)*v*.8,1.1+v*3.0,.235,.210,.178,f*.44*(1-v)*min(1,v*6),k*2+v)}
   if(near)for(let k=0;k<6;k++){let w=visualTime*1.7+k/6+side*.11,v=w%1,r=wob(floor(w)*3.1+k*7+side),q=wob(floor(w)*5.3+k*11+side),a=v*.62,p=point(point(rear,u.yaw+PI/2,(r-.5)*3.2*a),u.yaw,dir*(1.5+abs(u.v)*.30)*a)
    P.add(p.x,y+.3+(2.6+q*3.2)*f*a-6.5*a*a,p.z,.20+q*.26,.085,.070,.052,v<.92?1:0,0,0,1,1)}
  }}
  // Выхлоп
  {let q=point(u,u.yaw,-3.3);for(let k=0;k<3;k++){let v=(visualTime*(.9+abs(u.v)*.05)+k/3)%1;P.add(q.x-sin(u.yaw)*v*1.3,y+1.35+v*1.2,q.z+cos(u.yaw)*v*1.3,.28+v*1.0,.16,.155,.15,.26*(1-v),k+v*2)}}
  let ratio=u.hp/u.cap
  if(ratio<.55||u.engine>0){let q=point(u,u.yaw,-2),heavy=ratio<.33||u.engine>0;for(let k=0;k<6;k++){let v=(visualTime*.42+k/6)%1;P.add(q.x+v*2.4,y+1.9+v*5.5,q.z-v*1.1,.8+v*3.1,heavy?.055:.30,heavy?.05:.29,heavy?.045:.28,(heavy?.72:.34)*(1-v)*min(1,v*7),k*2+v)}
   if(ratio<.33)flame(P,q.x,y+1.75,q.z,.72,.95,u.id*5)}
 }
 // Подбитые машины догорают
 for(let [p,g] of props)if(g.userData.fire&&g.visible){
  let age=s.time-g.userData.born,h=clamp(1.2-age/38,.12,1),y=g.position.y,x=g.position.x,z=g.position.z
  for(let k=0;k<9;k++){let v=(visualTime*.24+k/9)%1;P.add(x+v*v*6+sin(k*3)*.3,y+1.9+v*13,z-v*v*3+cos(k*3)*.3,1.2+v*5.6,.045,.042,.04,.80*h*(1-v)*min(1,v*8),k*2+v)}
  if(age<30){let e=1-age/30;flame(P,x,y+1.65,z,2.25*(.40+e*.60),min(1,e*1.6),x*3.1+z);if(!light&&d2(p,t)<3600){light=.10*e*(1+.25*sin(visualTime*17));lp=[x,y+3.2,z,900]}}
 }
 if(quality)horizonSmoke(P)
 for(let c of s.clouds){
  if(dist(t,c)>360)continue
  let gy=ground(c.x,c.z),e=min(1,c.life*.7,(10-c.life)*1.3)
  for(let k=0;k<26;k++){let a=k*2.4,r=Math.sqrt(k/26)*c.r*.82;let h=wob(k)*3.6,q=.105+h*.050+wob(k*7)*.045;P.add(c.x+sin(a)*r,gy+1.5+h,c.z+cos(a)*r,(7+wob(k*3)*3.4)*max(.2,e),q,q*1.01,q*1.03,.88*e,k+visualTime*.06*(k%2?1:-1))}
  for(let k=0;k<9;k++){let a=k*.7+visualTime*.05,r=c.r*(.80+wob(k*5)*.22);P.add(c.x+sin(a)*r,gy+2.6+wob(k*2)*3.6,c.z+cos(a)*r,6+wob(k*9)*4,.27,.275,.285,.34*e,k*2-visualTime*.05)}
 }
 flashLight.intensity=lp?light*lp[3]:0;if(lp)flashLight.position.set(lp[0],lp[1],lp[2])
 P.end(camera)
}

// Далёкие пожары. Рисуются ближе и мельче, чем стоят, иначе дымка съест их целиком
const fires=[[-820,-240,1.1],[340,-930,1.3],[960,180,1],[-300,900,.9],[720,-700,.8],[-760,620,1.2]]
function horizonSmoke(P){
 let c=camera.position
 for(let [i,[x,z,k]] of fires.entries()){
  let dx=x-c.x,dz=z-c.z,d=hypot(dx,dz),q=230/d;if(d<330)continue
  for(let n=0;n<17;n++){
   let v=(n+visualTime*.05)%17/17,w=v*v*150*k,bx=c.x+(dx+w)*q,bz=c.z+(dz-w*.4)*q,y=(v*230*k-6)*q
   P.add(bx+sin(n*2.3+i)*4*v,y+1,bz,(16+v*78)*k*q,.030,.030,.032,.62*(1-v)*min(1,v*9+.25),n*1.7+visualTime*.015)
  }
  P.add(c.x+dx*q,2.5,c.z+dz*q,17*q*k,1.5,.42,.08,.30+.10*sin(visualTime*3+i),0,1,1,1)
 }
}
// Морось вокруг камеры: один вызов отрисовки, движение считает видеокарта
const rain=(()=>{
 let g=new T.InstancedBufferGeometry(),n=4200,o=new Float32Array(n*3),R=rng(19);for(let i=0;i<o.length;i++)o[i]=R()
 g.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('off',new T.InstancedBufferAttribute(o,3));g.instanceCount=n
 let m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{uTime:Gfx.share.time},
  vertexShader:`attribute vec3 off;uniform float uTime;varying float a;void main(){
   vec3 B=vec3(34.,18.,34.),w=vec3(1.6,-17.-off.x*5.,.7),p=mod(off*B+w*uTime-cameraPosition,B)-B*.5;
   vec3 dir=normalize(w),side=normalize(cross(dir,p+vec3(.001)));float d=length(p);
   p+=dir*position.y*.42+side*position.x*(.0012+d*.00050);a=smoothstep(3.,7.5,d)*smoothstep(17.,9.,d)*(1.-abs(position.y-.5)*.8);
   gl_Position=projectionMatrix*viewMatrix*vec4(p+cameraPosition,1.);}`,
  fragmentShader:'varying float a;void main(){gl_FragColor=vec4(vec3(.42,.45,.48),a*.15);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}))
 m.frustumCulled=false;m.renderOrder=6;return m
})()
// Где нет карты теней (лёгкий режим, нижняя ступень), под каждой машиной мягкое тёмное пятно, иначе она висит над землёй. Один вызов на всех
const blobs=(()=>{
 let m=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,
  vertexShader:'varying vec2 p;void main(){p=position.xz*2.;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 p;void main(){vec2 q=abs(p);gl_FragColor=vec4(0.,0.,0.,.70*smoothstep(1.,.42,q.x)*smoothstep(1.,.60,q.y));}'})
 let mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),m,16),size=new T.Vector3(6.6,1,9.4),k=new T.Matrix4(),on=false,n=0
 mesh.frustumCulled=false;mesh.renderOrder=-3;mesh.count=0
 return {mesh,begin(v){on=v;n=0},add(g){if(!on||n>15)return;g.updateMatrix();k.copy(g.matrix).scale(size);k.elements[13]+=.08;mesh.setMatrixAt(n++,k)},end(){mesh.visible=n>0;mesh.count=n;if(n)mesh.instanceMatrix.needsUpdate=true}}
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
 let u={uNoise:{value:Gfx.noise},uFade:{value:0},uDone:{value:0},uFrom:{value:0},uDash:{value:30},uBold:{value:0}}
 let m=new T.MeshLambertMaterial({color:0xffffff,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4})
 // Свой ключ программы. Значения лежат в общих объектах u, поэтому живут и после пересборки шейдера
 m.customProgramCacheKey=()=>'service-ring-2'
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,u)
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 aRing;varying vec2 vRing,vSoil;')
  .replace('#include <begin_vertex>','#include <begin_vertex>\nvRing=aRing;vSoil=(modelMatrix*vec4(position,1.)).xz;')
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vRing,vSoil;uniform sampler2D uNoise;uniform float uFade,uDone,uFrom,uDash,uBold;')
  .replace('#include <color_fragment>',`
   float worn=texture2D(uNoise,vSoil*.31).r,grain=texture2D(uNoise,vSoil*1.13).g;
   // Прогресс растёт в обе стороны от точки перед танком
   float away=abs(fract(vRing.x-uFrom+.5)-.5)*2.,done=step(away,uDone-.0001);
   float f=fract(vRing.x*uDash),dash=smoothstep(0.,.05,f)*(1.-smoothstep(.60,.67,f));
   // Снаружи известь, внутри тёмная борозда: контраст есть и на светлой дороге, и на чёрной земле
   float across=vRing.y+(grain-.5)*.3,lime=smoothstep(-.22,-.04,across)*(1.-smoothstep(.88,1.,across));
   float groove=smoothstep(-1.,-.72,across)*(1.-smoothstep(-.22,-.04,across));
   float cover=mix(mix(.70,.94,smoothstep(.32,.62,worn)),1.,max(uBold,done)*.75);
   diffuseColor.rgb=mix(vec3(.022,.018,.014),mix(${Gfx.glsl(new T.Color(0xd8d2c0))},${Gfx.glsl(new T.Color(0xdc9430))},done),lime);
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
 const MARKS=24,HOLD=14,SPAN={hit:1.5,spark:.9,metal:.8,stone:1.6,soil:1.8,upgrade:1.7}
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
 function take(s,f,t){
  if(seen.has(f))return
  seen.add(f)
  if(dist(f,t)>360)return // чужой бой на другом краю карты не вытесняет ближние попадания
  // Точную поверхность (soil, stone, metal) и направление сообщает физика. Без них определяем по месту и по снарядам прошлого кадра
  let kind=f.type==='dust'?f.material??surface(s,f):f.type;if(!kind)return // кончилась дальность: в воздухе рвать нечего
  // Снаряд остановился внутри брони или стены. Выносим вспышку навстречу выстрелу, иначе её закроет сам корпус
  let q=f.dx==null||f.dz==null?flying.find(q=>q.x===f.x&&q.z===f.z):f,dx=q?q.dx:0,dz=q?q.dz:0,out=kind==='soil'?.3:.9
  let x=f.x-dx*out,z=f.z-dz*out
  list.push({kind,x,z,y:max(f.y,ground(x,z)+.12),dx,dz,at:f.at,id:f.x*7.3+f.z*3.1+f.at*11})
  if(list.length>12)list.shift()
  if(kind==='soil')burn(f.x,f.z,1.25+wob(f.x+f.z)*.55,f.at)
  shatter(s,x,z,kind==='soil'?3:2.4,t)
 }
 function draw(s,t,P){
  flying=s.shells.slice()
  u.uNow.value=s.time;mesh.visible=s.time-last<HOLD
  list=list.filter(o=>s.time-o.at<SPAN[o.kind])
  for(let o of list){
   let d=dist(o,t);if(d>360)continue
   let {kind,x,y,z,id}=o,age=max(0,s.time-o.at),v=age/SPAN[kind],k=min(1,age/.42),e=1-k,far=1+clamp((d-60)/140,0,1)*.8
   if(kind==='upgrade'){ // новая машина выезжает из пара, по корпусу бьёт сварка
    for(let i=0;i<20;i++){let q=wob(id+i*5),a=i*2.4+q*.7,top=i%4===0,go=1-Math.exp(-age*(2.4+q)),w=(top?.6:1.7)+q*.6+go*(top?1.2:2.6),c=.20+q*.07+go*.05
     P.add(x+cos(a)*w,y-(top?1.1:2.5)+q*.7+go*(top?1.7:1.0),z+sin(a)*w,1.7+go*2.5+q*.8,c,c*1.01,c*1.04,.62*(1-v)*(1-v)*min(1,age*16+.5),q*6+age*.6)}
    for(let i=0;i<5;i++)if(age<1.3&&wob(floor(age*26)*1.7+i*5.1)>.45){let r=wob(id+i*9),a=i*1.3+r;P.add(x+cos(a)*1.9,y-1.9+r*1.4,z+sin(a)*1.9,.34+wob(floor(age*26)+i)*.45,22,28,36,1,0,1,1,1)}
    for(let i=0;i<26;i++){let r=wob(id+i*3),q=wob(id+i*7),b=age-q*.9;if(b<0||b>.6)continue;let a=r*TAU,h=y-1.6+(1.6+q*3)*b-6*b*b;if(h>y-2.9)P.add(x+cos(a)*(2+b*(1.5+q*3)),h,z+sin(a)*(2+b*(1.5+q*3)),.13+q*.07,16,8,2.4,1-b*1.5,0,1,1,1)}
    continue
   }
   let armor=kind==='hit'||kind==='spark'||kind==='metal',few=quality?1:.5
   if(armor&&e>0){
    let hit=kind==='hit',n=round((hit?26:20)*few),w0=hit?1:.72
    if(age<.12){let q=1-age/.12;P.add(x,y,z,(2.1+age*22)*w0*far,36*core(),22*core(),9*core(),q*q,0,1,1,1);for(let i=0;i<8;i++){let r=wob(id+i*3),p=wob(id+i*5);P.add(x,y,z,(.26+r*.2)*w0*far,34*core(.3),17*core(.3),6*core(.3),q,(i/8+r*.1)*TAU,1,5+p*7,1)}}
    if(hit)for(let i=0;i<8;i++){let r=wob(id+i*3+1),q=wob(id+i*7+1),a=r*TAU,go=1-Math.exp(-age*9),b=go*(.5+q*1.1);P.add(x+cos(a)*b-o.dx*go*1.2,y+(q-.3)*1.5*go+age,z+sin(a)*b-o.dz*go*1.2,(.7+go*(1.1+r*.8))*far,clamp(1.05-age*(2.6+q*1.6),0,1),.075,0,.92*min(1,e*2),r*6+age*2,0,1,3)}
    for(let i=0;i<n;i++){ // сноп раскалённой стружки назад, навстречу снаряду, и в стороны
     let r=wob(id+i*3),q=wob(id+i*7),p=wob(id+i),a=r*TAU,w=6+q*q*22,vx=cos(a)*w*.75-o.dx*(6+p*9),vy=(p-.22)*13-13*age,vz=sin(a)*w*.75-o.dz*(6+p*9),h=y+((p-.22)*13-6.5*age)*age
     if(h>ground(x,z)-.4&&age<.16+q*.30)streak(P,x+vx*age,h,z+vz*age,vx,vy,vz,.35+q*.75,(.055+q*.05)*far,20,10.5,3.2,e)
    }
    if(kind==='spark'&&age<.5){ // рикошет: болванка уходит в небо раскалённой чертой
     let a=(wob(id*1.7)-.5)*1.5,c=cos(a),b=sin(a),vx=(o.dx*c-o.dz*b)*95,vz=(o.dz*c+o.dx*b)*95,vy=16+wob(id*2.3)*34,k=1-age/.5
     streak(P,x+vx*age,y+vy*age,z+vz*age,vx,vy,vz,4.2,.17*far,22,9,2.4,k);for(let i=1;i<5;i++){let g=age-i*.035;if(g>0)P.add(x+vx*g,y+vy*g,z+vz*g,.35+i*.12,.5,.48,.46,.16*k,i)}
    }
   }
   if(!armor&&age<.8)for(let i=0,n=round((kind==='soil'?13:7)*few);i<n;i++){ // комья земли или осколки камня
    let r=wob(id+i*3),q=wob(id+i*7),a=r*TAU,w=1.5+q*3.5,h=y+(kind==='soil'?6+q*6:4+q*5)*age-9.8*age*age;if(h<y-.3)continue
    let c=kind==='soil'?.05:.26;P.add(x+(cos(a)*w-o.dx*2)*age,h,z+(sin(a)*w-o.dz*2)*age,(.2+q*.2)*far,c,c*.85,c*.7,.9,0,0,1,1)
   }
   let [n,size,c,al]={hit:[5,2.6,[.10,.095,.09],.72],spark:[2,1.5,[.34,.33,.31],.4],metal:[2,1.5,[.30,.27,.24],.45],stone:[6,3.2,[.32,.305,.285],.70],soil:[8,3.5,[.125,.102,.078],.80]}[kind]
   n=max(2,round(n*(quality?1:.67)))
   for(let i=0;i<n;i++){
    let r=wob(id+i),q=wob(id+i*5),a=r*TAU,go=1-Math.exp(-age*4),up=(kind==='soil'?.4+i*.52:.3+q*.9)*go+age*.5
    P.add(x+cos(a)*go*.9-o.dx*go*1.1+age*.5,y+up,z+sin(a)*go*.9-o.dz*go*1.1-age*.2,(.7+go*size*(.6+q*.5))*far,c[0],c[1],c[2],al*(1-v)*min(1,age*14+.35),r*6+age*.4)
   }
  }
 }
 function reset(){list=[];flying=[];last=-1e3;B.fill(-1e3);g.attributes.aBorn.needsUpdate=true;mesh.visible=false}
 return {mesh,take,draw,reset}
})()
// Temporarily suppress foliage crossing the third-person camera arm.
// This affects only rendering. Concealment uses the simulation's tree state.
function clearSightline(w,t,eye){
 let next=new Set(),dx=eye.x-t.x,dz=eye.z-t.z,dd=max(1,dx*dx+dz*dz)
 for(let j=bucket(t.z-30);j<=bucket(t.z+30);j++)
  for(let i=bucket(t.x-30);i<=bucket(t.x+30);i++)
   for(let tr of w.plantCells[j*BN+i]){
    if(tr.down)continue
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
