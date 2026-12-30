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
// Окраски игрока, номер лежит в t.paint. Только вид: на обнаружение не влияет. css — образец для меню, own — [краска, пятна] по эпохам
const tankPaints=[
 {ru:'Полевая',en:'Field',css:'#5b5a42',own:[[0x5b5a42,0x403e2e],[0x58573f,0x39372a],[0x56553f,0x31302a]]},
 {ru:'Уголь',en:'Charcoal',css:'#33363a',own:[[0x33363a,0x1f2123]]},
 {ru:'Глина',en:'Clay',css:'#69402f',own:[[0x69402f,0x35241d]]},
 {ru:'Изморозь',en:'Hoarfrost',css:'#8f918b',own:[[0x8f918b,0x4f5350]]}
]
const ownPaint=(n,era)=>{let o=(tankPaints[n]||tankPaints[0]).own;return o[era]||o[0]}
const paints={
 foe:[[0x766b52,0x4c4132],[0x62666a,0x3e4347],[0x6c5f47,0x434934],[0x6b523c,0x3f3228],[0x54625b,0x333f38]]}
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
// Контракт: {g,body,tower,barrel,run,roll,muzzle,mat,key,detail(ступень),tint(paint)}
const vehicleKey=t=>t.era+':'+t.m.join(),GEAR=['wheel','idler','sprocket','link'],farGear=[]
// still: машина брошена и не двигается, вдали она склеена целиком
function vehicle(t,own,burnt=0,open=false,still=false){
 let era=t.era,e=eras[era],m=t.m,M='tank'+era,g=new T.Group(),body=new T.Group(),tower=new T.Group(),barrel=new T.Group()
 let [col,camo]=own?ownPaint(t.paint,era):paints.foe[t.id%5]
 let up=(p,k)=>{let l=[];for(let i=1;i<=min(3,m[k]);i++)l.push(p+k+'_'+i);return l}
 let sets={hull:['hull',...up('h',1),...up('h',2),...up('h',5)],turret:['turret',...up('t',1),...up('t',3),...up('t',4)],gun:['gun'+min(3,m[0])],wheel:['wheel'],idler:['idler'],sprocket:['sprocket'],link:['link']}
 // Корпус и башня склеены под набор модулей. Считаем, сколько машин держат склейку: у ненужной освобождаем память видеокарты
 let held=new Set(),geo=(k,far)=>{
  let q=Art.geo(M,sets[k].map(n=>n+['','~','~~'][far]))
  if((k==='hull'||k==='turret')&&!held.has(q)){held.add(q);q.userData.refs=(q.userData.refs||0)+1}
  return q
 }
 let mat=armorPool.pop()||armorMat(),tm=tubePool.pop()||tubeMat()
 g.userData.release=()=>{for(let q of held)if(!--q.userData.refs)q.dispose();held.clear();armorPool.push(mat);tubePool.push(tm);g.userData.release=null}
 for(let q of [mat,tm]){q.userData.camo.value.set(camo);q.userData.base.value.set(col);q.userData.burn.value=burnt;q.userData.mark.value.set(own?0xf2b23c:[0xd9cfae,0xb9c7cf,0xc8b46a,0xd08a62,0x9fc7b2][t.id%5])}
 let mesh=(k,q,p)=>{let o=new T.Mesh(geo(k,0),q);o.castShadow=o.receiveShadow=true;p.add(o);return o}
 let parts={hull:mesh('hull',mat,body)};if(!open){parts.turret=mesh('turret',mat,tower);parts.gun=mesh('gun',tm,barrel)}
 barrel.position.y=2.4;tower.add(barrel);body.add(tower);g.add(body)
 // Катки и звенья остаются на земле, корпус качается над ними
 let inst=(k,n)=>{let o=new T.InstancedMesh(geo(k,0),mat,n);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;g.add(o);return o}
 let P=trackPath[era],run={wheel:inst('wheel',e.wheels*2),idler:inst('idler',2),sprocket:inst('sprocket',2),link:inst('link',P.n*2),at:[NaN,NaN],odo:[t.id*.37,t.id*.21]}
 let wide=e.track+m[5]*.035,shownFar=0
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
 function tint(n){if(!own||n===shown)return;shown=n;let [a,b]=ownPaint(n,era);for(let q of [mat,tm]){q.userData.base.value.set(a);q.userData.camo.value.set(b)}}
 roll()
 return {g,body,tower,barrel,run,roll,detail,tint,muzzle:Art.meta(M).muzzle[min(3,m[0])],mat,key:vehicleKey(t)}
}
function freeInstances(g){
 g.traverse(m=>{
  if(m.isInstancedMesh)m.dispose()
  if(m.userData.own)m.geometry.dispose()
  m.userData.release?.()
 })
 g.removeFromParent()
}
// ---------- Объекты на карте ----------
function siteModel(p){
 let g=new T.Group(),R=rng(p.id*71+9)
 if(p.kind==='shop'||p.kind==='repair'||p.kind==='depot'){
  let o=new T.Mesh(Art.geo('site',[p.kind]),artMat),shown=0;o.castShadow=o.receiveShadow=true;g.add(o)
  g.userData.detail=n=>{if(n!==shown){shown=n;o.geometry=Art.geo('site',[p.kind+['','~','~~'][n]])}}
 }else{
  // Брошенная или подбитая машина той же эпохи, что и погибшая
  let era=max(0,frames.findIndex(f=>f.name===p.model)),scrap=p.kind==='scrap'
  let v=vehicle({era,id:p.id,m:[0,scrap?1:0,0,0,0,0],parts:0},false,scrap?1:.62,false,true)
  // Углы приходят из правил: башня стоит ровно там, где её объём в физике (chat/003-dims.md)
  let yaw=p.yaw||0;v.body.rotation.set(0,0,(R()-.5)*.02);v.tower.rotation.set(0,yaw-(p.gun??yaw),0);v.barrel.rotation.x=-.05-R()*.04
  v.run.odo=[p.id,p.id*.6];v.roll();g.add(v.g);g.userData.fire=scrap;g.userData.detail=v.detail
 }
 let park=p.park||p
 g.position.set(park.x-(p.kind==='repair'||p.kind==='depot'?3*cos(p.yaw||0):0),ground(park.x,park.z),park.z)
 g.rotation.y=-(p.yaw||0)
 return g
}
