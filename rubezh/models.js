'use strict'
// Три поколения машин из Blender. Вперёд смотрит −Z. Силуэты собирательные, без опознавательных знаков.
// Поражаемые размеры задаёт combat.js: корпус 4,7×6,8 м, верх корпуса 1,9 м, верх башни 3,08 м.
const ST=SURF.steel,PT=SURF.paint
const armorMat=()=>Gfx.surfaceMaterial({armor:true,tile:1.6}),tubeMat=()=>Gfx.surfaceMaterial({armor:true,tile:1.6,lift:2.4})
const eras=[
 {name:'старая',wheels:5,wr:.50,z0:-1.98,dz:.99,wy:.565,front:[-2.86,.84,.40],rear:[2.86,.80,.42],roll:0,track:.58,x:1.86},
 {name:'средняя',wheels:5,wr:.47,z0:-2.08,dz:.98,wy:.535,front:[-2.92,.80,.38],rear:[2.92,.78,.41],roll:0,track:.60,x:1.86},
 {name:'новая',wheels:6,wr:.40,z0:-2.14,dz:.86,wy:.465,front:[-2.94,.74,.36],rear:[2.94,.74,.38],roll:3,track:.64,x:1.84}
]
// Окраски игрока, номер лежит в t.paint. Только вид: на обнаружение не влияет. css — образец для меню, own — [краска, пятна] по эпохам,
// pat — узор из art/camo.py, тогда own остаётся на мелочах и до загрузки картинки
const tankPaints=[
 {ru:'Полевая',en:'Field',css:'#5b5a42',own:[[0x5b5a42,0x403e2e],[0x58573f,0x39372a],[0x56553f,0x31302a]]},
 {ru:'Уголь',en:'Charcoal',css:'#33363a',own:[[0x33363a,0x1f2123]]},
 {ru:'Глина',en:'Clay',css:'#69402f',own:[[0x69402f,0x35241d]]},
 {ru:'Изморозь',en:'Hoarfrost',css:'#8f918b',pat:'frost',own:[[0x8f918b,0x4f5350]]},
 {ru:'Тайга',en:'Taiga',css:'#4d4a35',pat:'taiga',own:[[0x6a6446,0x2b3526]]},
 {ru:'Сеть',en:'Netting',css:'#5b563f',pat:'net',own:[[0x6d674c,0x33382a]]},
 {ru:'Ржавчина',en:'Rust',css:'#5d3a28',pat:'rust',own:[[0x6d3522,0x4f5341]]},
 {ru:'Осколки',en:'Shards',css:'#575340',pat:'splinter',own:[[0x71705a,0x46503c]]},
 {ru:'Сухая глина',en:'Dry mud',css:'#716147',pat:'takyr',own:[[0x8a7355,0x474a37]]},
 {ru:'Камыш',en:'Reeds',css:'#615438',pat:'stripes',own:[[0x7c6b46,0x25251d]]},
 {ru:'Цифра',en:'Pixel',css:'#565a51',pat:'digit',own:[[0x7b7d72,0x3a4038]]},
 {ru:'Лоскуты',en:'Patchwork',css:'#585344',pat:'patch',own:[[0x5c5b43,0x6b4030]]},
 {ru:'Ломаная',en:'Dazzle',css:'#565958',pat:'dazzle',own:[[0x57646c,0x1d1f21]]},
 {ru:'Жар',en:'Embers',css:'#2e221c',pat:'ember',own:[[0x211f1e,0x4d2110]]}
]
const ownPaint=(n,era)=>{let o=(tankPaints[n]||tankPaints[0]).own;return o[era]||o[0]}
const paints={
 foe:[[0x766b52,0x4c4132],[0x62666a,0x3e4347],[0x6c5f47,0x434934],[0x6b523c,0x3f3228],[0x54625b,0x333f38]]}
// Узоры противников: по три на погоду, две машины из пяти остаются в ровной краске. «Ломаная» и «Жар» бывают только у игрока
const foeSets=[[4,5,11],[7,6,10],[4,8,5],[9,8,11],[3,7,10],[10,5,6]]
let foeSet=[],foeShift=0
const foeWear=id=>foeSet[(id*7+foeShift)%5]
function dressFoes(seed,kind,own){foeSet=foeSets[kind]||[];foeShift=seed%5;let l=[...foeSet,own].map(n=>tankPaints[n]?.pat).filter(Boolean);Gfx.undress(l);l.forEach(Gfx.pattern)}
// Контур ленты: выпуклая оболочка катков, ведущего и направляющего колёс
const trackPath=eras.map(e=>{
 let pts=[],circ=([z,y,r])=>{for(let i=0;i<40;i++)pts.push([z+cos(i/40*TAU)*r,y+sin(i/40*TAU)*r])}
 circ([e.front[0],e.front[1],e.front[2]+.05]);circ([e.rear[0],e.rear[1],e.rear[2]+.05]);circ([e.z0,e.wy,e.wr+.04]);circ([e.z0+e.dz*(e.wheels-1),e.wy,e.wr+.04])
 pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
 let half=l=>{let h=[];for(let p of l){while(h.length>1&&(h.at(-1)[0]-h.at(-2)[0])*(p[1]-h.at(-2)[1])-(h.at(-1)[1]-h.at(-2)[1])*(p[0]-h.at(-2)[0])<=0)h.pop();h.push(p)}h.pop();return h}
 let hull=[...half(pts),...half([...pts].reverse())],len=0,seg=hull.map((p,i)=>{let q=hull[(i+1)%hull.length],l=hypot(q[0]-p[0],q[1]-p[1]);len+=l;return {p,q,l,at:len-l}})
 let n=round(len/.176),table=[]
 // Предрасчёт положений: 8 фаз на шаг звена
 for(let i=0;i<n*8;i++){
  let s=i/(n*8)*len,k=seg.find(a=>s<a.at+a.l)||seg.at(-1),t=(s-k.at)/k.l,z=mix(k.p[0],k.q[0],t),y=mix(k.p[1],k.q[1],t)
  if(y>.9&&abs(z)<2.6)y-=.075*sin((z+2.6)/5.2*PI*2.99)**2
  table.push([z,y,-atan2(k.q[1]-k.p[1],k.q[0]-k.p[0])])
 }
 return {n,len,table}
})
// Материалы убранных машин ждут следующую: иначе при замене модуля шейдер мог собираться заново
const armorPool=[],tubePool=[]
// Следы попаданий рисует gfx.js. У машины два списка, для корпуса и для башни, до восьми на каждый.
// Замена детали их сохраняет, новая машина чистая, остов получает следы погибшего
const scars=new WeakMap()
function scarsOf(u){
 let l=scars.get(u)
 if(!l||l.era!==u.era)scars.set(u,l={era:u.era,hull:[],turret:[],on:new Set(),bounced:l?l.bounced:0})
 return l
}
function wearScars(l){
 for(let v of l.on)for(let [k,q] of [['hull',v.mat],['turret',v.top]]){
  let d=q.userData;d.hitN.value=l[k].length
  l[k].forEach((o,i)=>{d.hit.value[i].copy(o.p);d.hitDir.value[i].copy(o.d)})
 }
}
// Контракт: {g,body,tower,barrel,run,roll,muzzle,mat,key,detail(ступень),tint(paint)}
const vehicleKey=t=>t.era+':'+t.m.join(),GEAR=['wheel','idler','sprocket','link'],farGear=[]
// still: машина брошена и не двигается, вдали она склеена целиком
function vehicle(t,own,burnt=0,open=false,still=false){
 let first=quality?0:1,era=t.era,e=eras[era],m=t.m,M='tank'+era,g=new T.Group(),body=new T.Group(),tower=new T.Group(),barrel=new T.Group()
 let wear=own?t.paint||0:still?undefined:foeWear(t.id),[col,camo]=wear===undefined?paints.foe[t.id%5]:ownPaint(wear,era)
 let up=(p,k)=>{let l=[];for(let i=1;i<=min(3,m[k]);i++)l.push(p+k+'_'+i);return l}
 let sets={hull:['hull',...up('h',1),...up('h',2),...up('h',5)],turret:['turret',...up('t',1),...up('t',3),...up('t',4)],gun:['gun'+min(3,m[0])],wheel:['wheel'],idler:['idler'],sprocket:['sprocket'],link:['link']}
 // Корпус и башня склеены под набор модулей. Считаем, сколько машин держат склейку: у ненужной освобождаем память видеокарты
 let held=new Set(),geo=(k,far)=>{
  let q=Art.geo(sets[k][0]==='pit'||sets[k][0]==='under'?'tank0':M,sets[k].map(n=>n+['','~','~~'][far]))
  if((k==='hull'||k==='turret')&&!held.has(q)){held.add(q);q.userData.refs=(q.userData.refs||0)+1}
  return q
 }
 let mat=armorPool.pop()||armorMat(),top=armorPool.pop()||armorMat(),tm=tubePool.pop()||tubeMat(),marked=t.scars||scarsOf(t),self
 g.userData.release=()=>{for(let q of [mat,top,tm])Gfx.dress(q);for(let q of held)if(!--q.userData.refs)q.dispose();held.clear();marked.on.delete(self);armorPool.push(mat,top);tubePool.push(tm);g.userData.release=null}
 tm.userData.hitN.value=0;tm.userData.ring.value.set(0,Art.meta(M).muzzle[min(3,m[0])])
 for(let q of [mat,top,tm]){Gfx.dress(q,tankPaints[wear]?.pat);q.userData.camo.value.set(camo);q.userData.base.value.set(col);q.userData.burn.value=burnt;q.userData.mark.value.set(own?0xf2b23c:[0xd9cfae,0xb9c7cf,0xc8b46a,0xd08a62,0x9fc7b2][t.id%5])}
 let mesh=(k,q,p)=>{let o=new T.Mesh(geo(k,first),q);o.castShadow=o.receiveShadow=true;p.add(o);return o}
 let parts={hull:mesh('hull',mat,body)};if(!open){parts.turret=mesh('turret',top,tower);parts.gun=mesh('gun',tm,barrel)}
 // Сорванная башня: на корпусе пустой погон, у башни видно днище. Модель одна на все эпохи, высота и ширина подгоняются
 if(t.toss)for(let [n,p] of [['pit',body],['under',tower]]){sets[n]=[n];let o=parts[n]=mesh(n,p===body?mat:top,p);o.scale.set(era===2?1.10:1,1,era===2?1.10:1);o.position.y=[0,-.12,-.23][era]}
 barrel.position.y=2.4;tower.add(barrel);body.add(tower);g.add(body)
 // Катки и звенья остаются на земле, корпус качается над ними
 let inst=(k,n)=>{let o=new T.InstancedMesh(geo(k,first),mat,n);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;g.add(o);return o}
 let P=trackPath[era],run={wheel:inst('wheel',e.wheels*2),idler:inst('idler',2),sprocket:inst('sprocket',2),link:inst('link',P.n*2),at:[NaN,NaN],odo:[t.id*.37,t.id*.21]}
 let wide=e.track+m[5]*.035,shownFar=first // в лёгком режиме подробной ступени нет
 function roll(){
  if(shownFar===2)return
  let dirty=false
  for(let s=0;s<2;s++){
   let o=run.odo[s],k=round(o/P.len*P.n*8);if(run.at[s]===k)continue;run.at[s]=k;dirty=true
   let x=(s?1:-1)*e.x,face=s?0:PI
   for(let i=0;i<e.wheels;i++)put(run.wheel,s*e.wheels+i,x,e.wy,e.z0+i*e.dz,o/e.wr,face)
   put(run.idler,s,x,e.front[1],e.front[0],o/e.front[2],face);put(run.sprocket,s,x,e.rear[1],e.rear[0],o/e.rear[2],face)
   let N8=P.table.length
   for(let i=0;i<P.n;i++){
    let [z,y,a]=P.table[(((i*8+k)%N8)+N8)%N8]
    tmp.position.set(x,y,z);tmp.rotation.set(a,0,0);tmp.scale.set(wide,1,1);tmp.updateMatrix();run.link.setMatrixAt(s*P.n+i,tmp.matrix)
   }
  }
  if(dirty)for(let k of GEAR)run[k].instanceMatrix.needsUpdate=true
 }
 function put(q,i,x,y,z,a,face){tmp.position.set(x,y,z);tmp.rotation.set(face?a:-a,face,0,'YXZ');tmp.scale.set(1,1,1);tmp.updateMatrix();tmp.rotation.order='XYZ';q.setMatrixAt(i,tmp.matrix)}
 // Ступень подробности: 0 рядом, 1 дальше, 2 у горизонта. На последней катки и ленты стоят и склеены: вращения там не видно
 let lump=null
 function gear(){let l=[];for(let k of GEAR)for(let i=0;i<run[k].count;i++){let q=new T.Matrix4();run[k].getMatrixAt(i,q);l.push([geo(k,2),q])}return l}
 function whole(){g.updateMatrixWorld(true);let back=g.matrixWorld.clone().invert();return Art.join([...Object.keys(parts).map(k=>[geo(k,2),back.clone().multiply(parts[k].matrixWorld)]),...gear()])}
 function detail(far){
  if(far===shownFar)return
  let low=far===2;shownFar=far
  if(low&&!lump){lump=new T.Mesh(still?whole():farGear[era]??=Art.join(gear()),mat);lump.castShadow=lump.receiveShadow=true;lump.userData.own=still;g.add(lump)}
  if(lump)lump.visible=low
  if(still)body.visible=!low
  for(let k of GEAR){run[k].visible=!low;if(!low)run[k].geometry=geo(k,far)}
  if(!low||!still)for(let k in parts)parts[k].geometry=geo(k,far)
 }
 // Перекраска меняет только два цвета в материале, модель не пересобирается
 let shown=t.paint
 function tint(n){if(!own||n===shown)return;shown=n;let [a,b]=ownPaint(n,era);for(let q of [mat,top,tm]){Gfx.dress(q,tankPaints[n]?.pat);q.userData.base.value.set(a);q.userData.camo.value.set(b)}}
 roll()
 self={g,body,tower,barrel,run,roll,detail,tint,rings:n=>{tm.userData.ring.value.x=min(12,n||0)},muzzle:Art.meta(M).muzzle[min(3,m[0])],mat,top,key:vehicleKey(t)}
 marked.on.add(self);wearScars(marked)
 return self
}
function freeInstances(g){
 g.traverse(m=>{
  if(m.isInstancedMesh)m.dispose()
  if(m.userData.own)m.geometry.dispose()
  m.userData.release?.()
 })
 g.removeFromParent()
}
// Сорванная башня: взлетает, кувыркается вокруг ствола, падает скулой на землю сбоку от корпуса и раз подпрыгивает.
// Всё считается от момента гибели, поэтому подъехавший позже видит уже лежащую
const tossUp=new T.Vector3(0,1,0)
function tossTurret(g,p,v,era,R){
 let a=(p.yaw||0)-(p.gun??p.yaw??0),b=new T.Vector3(-sin(a),0,-cos(a)),h=[2.28,2.15,2.05][era],C=new T.Vector3(0,h,0)
 // Падает туда, куда смотрит ствол, чтобы он не прошёл сквозь корпус
 let side=abs(b.x)>.12?Math.sign(b.x):R()<.5?-1:1,roll=side*(cos(a)<0?-1:1),lay=2.23+R()*.22,X=side*(2.15+.66*abs(b.z)+1.42*abs(b.x)),Z=(R()-.5)*1.7
 let cy=cos(p.yaw||0),sy=sin(p.yaw||0),wx=(x,z)=>p.x+x*cy-z*sy,wz=(x,z)=>p.z+x*sy+z*cy,base=ground(p.x,p.z)
 let land=ground(wx(X,Z),wz(X,Z))-base,muzzle=ground(wx(X+b.x*5.5,Z+b.z*5.5),wz(X+b.x*5.5,Z+b.z*5.5))-base,nose=atan2(muzzle-land,5.5)-.03
 let own=new T.Quaternion().setFromAxisAngle(tossUp,a),across=new T.Vector3().crossVectors(b,tossUp).normalize(),q=new T.Quaternion(),k=new T.Quaternion(),c=new T.Vector3()
 let turn=(roll1,lift)=>q.setFromAxisAngle(across,lift).multiply(k.setFromAxisAngle(b,roll1)).multiply(own)
 // Насколько центр башни выше земли, когда она лежит: по самой нижней точке модели
 let low=0,P=Art.geo('tank'+era,['turret~~']).attributes.position;turn(roll*lay,nose);for(let i=0;i<P.count;i++){c.fromBufferAttribute(P,i).sub(C).applyQuaternion(q);if(c.y<low)low=c.y}
 let y1=land-low-.05,up=13.2+R()*2.4,T1=(up+Math.sqrt(up*up+19.6*max(.1,h-y1)))/9.8,done=false
 function pose(age,out){ // место центра башни относительно остова и её поворот
  let u=clamp(age/T1,0,1),f=max(0,age-T1),hop=f<.46?1.7*f/.46*(1-f/.46)*.62:f<.68?.34*(f-.46)/.22*(1-(f-.46)/.22)*.5:0,slide=1-Math.exp(-f*6)
  turn(roll*(lay+TAU)*u+(f<.46?roll*.20*sin(f/.46*PI):0),nose*u+.8*sin(u*PI)*(1-u*.4))
  return out.set(X*u+side*.34*slide,f?y1+hop:h+up*age-4.9*age*age,Z*u)
 }
 let at=new T.Vector3(),back=v.g.quaternion.clone().invert() // остов наклонён по склону, полёт башни считается без наклона
 g.userData.toss={T:T1,at:wx,pose,world:(age,o)=>{pose(age,o);let x=wx(o.x,o.z),z=wz(o.x,o.z);return o.set(x,base+o.y,z)},
  update(age){if(done)return;pose(age,at);v.tower.quaternion.copy(q);v.tower.position.copy(at).sub(c.copy(C).applyQuaternion(q));v.tower.quaternion.premultiply(back);v.tower.position.applyQuaternion(back);done=age>T1+1.6}}
 g.userData.detail=n=>v.detail(n===2&&!done?1:n)
}
// ---------- Объекты на карте ----------
// Наклон по склону, как у живой машины: [тангаж, крен]. l и w: сколько метров от центра до опоры вдоль и поперёк
function lieOn(p,yaw,l=2,w=2){let h=(a,d)=>{let q=point(p,a,d);return ground(q.x,q.z)};return [Math.atan((h(yaw,l)-h(yaw,-l))/l/2),Math.atan((h(yaw+PI/2,w)-h(yaw-PI/2,w))/w/2)]}
function siteModel(p){
 let g=new T.Group(),R=rng(p.id*71+9),park=p.park||p,up=0
 if(p.kind==='shop'||p.kind==='repair'||p.kind==='depot'){
  let shown=quality?0:1,o=new T.Mesh(Art.geo('site',[p.kind+['','~'][shown]]),artMat);o.castShadow=o.receiveShadow=true;g.add(o)
  if(p.kind==='depot'){ // грузовик стоит на колёсах, а не висит над склоном. Его середина в трёх метрах от начала модели
   let yaw=p.yaw||0,[a,b]=lieOn(park,yaw,3,1.2),c=new T.Vector3(3,0,0),f=point(park,yaw,3),e=point(park,yaw,-3);o.rotation.set(a,0,b);o.position.copy(c).sub(tmpVector.copy(c).applyEuler(o.rotation));up=(ground(f.x,f.z)+ground(e.x,e.z))/2-ground(park.x,park.z)
  }
  g.userData.detail=n=>{if(n!==shown){shown=n;o.geometry=Art.geo('site',[p.kind+['','~','~~'][n]])}}
 }else{
  // Брошенная или подбитая машина той же эпохи, что и погибшая
  let era=max(0,frames.findIndex(f=>f.name===p.model)),scrap=p.kind==='scrap'
  // Ствол и экраны как у погибшего. Остальное упрощено, чтобы остовы делили одну модель
  let l=scarsOf(p),v=vehicle({era,id:p.id,m:[l.gun||0,l.plates?1:0,0,0,0,0],parts:0,toss:p.toss,scars:l},false,scrap?1:.62,false,true)
  // Углы приходят из правил: башня стоит ровно там, где её объём в физике (chat/003-dims.md)
  let yaw=p.yaw||0;v.body.rotation.set(0,0,(R()-.5)*.02);v.tower.rotation.set(0,yaw-(p.gun??yaw),0);v.barrel.rotation.x=-.05-R()*.04
  v.run.odo=[p.id,p.id*.6];v.roll();{let [a,b]=lieOn(park,yaw);v.g.rotation.set(a,0,b)}g.add(v.g);g.userData.fire=scrap;g.userData.detail=v.detail
  if(p.toss)tossTurret(g,p,v,era,R)
 }
 g.position.set(park.x-(p.kind==='repair'||p.kind==='depot'?3*cos(p.yaw||0):0),ground(park.x,park.z)+up,park.z)
 g.rotation.y=-(p.yaw||0)
 return g
}
