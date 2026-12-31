'use strict'
// Сброс с самолёта: пролёт, купол, ящик, красный дым. Когда и куда, решают правила (sim.js, planDrops).
// Вид считается только от времени боя, поэтому пауза, карта и наблюдение ничего не сбивают.
const airlift=(()=>{
 const V=66,INERTIA=46,SINK=3.7,EARLY=9,HANG=3.07 // скорость самолёта, снос ящика по инерции, скорость спуска, запас высоты до раскрытия, от строп до дна ящика
 let team=null,home=null,sets=new Map(),flat=new WeakMap()
 const ease=x=>x*x*(3-2*x),wind=[.91,-.41]
 const fresh=Gfx.surfaceMaterial({art:true,snow:false}) // то, что только что из самолёта, снегом не засыпано
 const mesh=(part,shadow=true)=>{let now=!quality&&ART_INDEX.air.parts[part+'~']?part+'~':part,m=new T.Mesh(Art.geo('air',[now]),fresh);m.castShadow=m.receiveShadow=shadow;Object.assign(m.userData,{part,now});return m}
 const level=(m,far)=>{let n=m.userData.part+(far?'~':'');if(m.userData.now!==n&&ART_INDEX.air.parts[n]){m.userData.now=n;m.geometry=Art.geo('air',[n])}}
 function plane(){
  let g=new T.Group(),body=mesh('plane',false),props=[-1,1].map(k=>{let p=mesh('prop',false);p.position.set(k*2.95,-.62,-5.18);g.add(p);return p});g.add(body);g.rotation.order='YXZ';return {g,body,props}
 }
 // Груз: купол качается и дышит, ящик висит под ним. После посадки купол ложится по ветру
 function cargo(){
  let hang=new T.Group(),low=new T.Group(),chute=mesh('chute'),box=mesh('box'),land=new T.Group(),open=mesh('open'),silk=mesh('silk')
  low.position.y=-8;box.position.y=-HANG;low.add(chute,box);hang.add(low);hang.rotation.order='YXZ';land.add(open);return {hang,low,chute,box,land,open,silk,all:[hang,land,silk]}
 }
 // Самолёт идёт по прямой. k — сколько метров до точки сброса (с минусом) или после неё
 function flight(d,time,o={}){
  let k=(time-d.drop)*V-INERTIA,h=SINK*dropRules.fall+EARLY+2.2,p=point(d,d.a,k),up=max(0,k+INERTIA)
  o.x=p.x;o.z=p.z;o.k=k;o.y=ground(d.x,d.z)+h+up*up*.00007+1.1*sin(time*.9);o.roll=.035*sin(time*.8+d.i)+.16*ease(clamp(up/420,0,1));o.pitch=.012*sin(time*1.1)+.05*ease(clamp(up/260,0,1));return o
 }
 const seen=(d,time)=>time>d.at-.5&&time<d.drop+11
 // Где ящик: age секунд после сброса, y дно ящика над землёй точки
 function fall(d,age,o={}){
  let f=dropRules.fall,left=f-age,p=point(d,d.a,-INERTIA*Math.exp(-age/.85)*(1-clamp((age-f+1.2)/1.2,0,1)))
  o.x=p.x-wind[0]*left*.75;o.z=p.z-wind[1]*left*.75;o.y=ground(d.x,d.z)+max(0,SINK*left+EARLY*Math.exp(-sq(age/1.35)));o.open=clamp((age-.5)/1.15,0,1);return o
 }
 // Куда ляжет купол: по ветру, а если там стена, то в ближайшую свободную сторону
 function lay(d){
  let l=flat.get(d);if(l)return l
  let a0=atan2(wind[0],-wind[1]),a=a0
  for(let i=0;i<16;i++){let q=a0+(i%2?-1:1)*ceil(i/2)*TAU/16;if([4,7,10].every(r=>{let p=point(d,q,r);return !obstruct(state.world,p.x,p.z,2.2)})){a=q;break}}
  let slope=(x,z,q)=>{let p=point({x,z},q,3.5),n=point({x,z},q,-3.5);return Math.atan2(ground(p.x,p.z)-ground(n.x,n.z),7)},c=point(d,a,5.6)
  l={a,along:slope(c.x,c.z,a),across:slope(c.x,c.z,a+PI/2),nx:slope(d.x,d.z,PI/2),nz:slope(d.x,d.z,PI)};flat.set(d,l);return l
 }
 const at={},pos={}
 function update(s,t,menu,delta){
  if(home!==scene){home=scene;team=plane();sets=new Map();scene.add(team.g);team.g.visible=false}
  let active=menu?null:s.drops?.find(d=>seen(d,s.time));team.g.visible=!!active
  if(active){
   flight(active,s.time,at);team.g.position.set(at.x,at.y,at.z);team.g.rotation.set(at.pitch,-active.a,-at.roll)
   level(team.body,!quality||d2(at,camera.position)>220*220);for(let [i,p] of team.props.entries())p.rotation.z=s.time*(31+i*.7)
  }
  for(let d of s.drops||[]){
   let c=sets.get(d),age=s.time-d.drop,on=!menu&&age>=0&&d2(d,camera.position)<520**2
   if(!on){if(c)for(let o of c.all)o.visible=false;continue}
   if(!c){c=cargo();sets.set(d,c);scene.add(...c.all)}
   let down=age-dropRules.fall,taken=d.site?.takenAt!=null&&s.time>=d.site.takenAt,far=!quality||d2(d,camera.position)>70*70
   for(let m of [c.box,c.open])level(m,far);level(c.chute,!quality||d2(d,camera.position)>130*130)
   fall(d,min(age,dropRules.fall),pos)
   let fold=clamp(down/2.6,0,1),l=down>=0?lay(d):null
   c.hang.visible=fold<1;c.box.visible=!taken;c.land.visible=down>=0&&(taken||fold>=1);c.open.visible=taken;c.silk.visible=fold>.72
   // Ящик в воздухе едет вместе с куполом, на земле живёт отдельно
   if(down<0){
    let swing=(.30*Math.exp(-age*.22)+.05)*clamp(-down/1.6,0,1),k=ease(pos.open),puff=1+.035*sin(age*3.1)*k+.10*sin(clamp((age-1.35)/.7,0,1)*PI)
    if(c.box.parent!==c.low){c.low.add(c.box);c.box.position.set(0,-HANG,0);c.box.rotation.set(0,0,0)}
    c.hang.position.set(pos.x,pos.y+HANG+8,pos.z);c.hang.rotation.set(swing*sin(age*1.7+1),-(d.yaw+(dropRules.fall-age)*.22),swing*cos(age*1.55))
    c.chute.visible=age>.42;c.chute.scale.set(mix(.08,1,k)*puff,mix(1.22,1,k)/Math.sqrt(puff),mix(.08,1,k)*puff);c.chute.rotation.set(0,0,0);c.chute.position.set(0,0,0)
   }else{
    if(c.box.parent!==c.land)c.land.add(c.box)
    c.box.position.set(0,0,0);c.land.visible=true;c.land.position.set(d.x,ground(d.x,d.z)-.02,d.z);c.land.rotation.set(-l.nz*.8,-d.yaw,l.nx*.8,'YXZ')
    // Стропы провисли: купол оседает, валится по ветру и сдувается
    let e=ease(fold),p=point(d,l.a,e*6.4),sag=1-.80*e;c.hang.position.set(p.x,mix(ground(d.x,d.z)+HANG+8,ground(p.x,p.z)+2.2,e*e*(1.6-.6*e)),p.z);c.hang.rotation.set(0,-l.a,0);c.chute.rotation.set(1.05*e,0,0);c.chute.scale.set(mix(1,.86,e),sag,mix(1,.80,e));c.chute.position.set(0,2.4*e,0);c.chute.visible=fold<.97
    if(fold>.72){let q=ease(clamp((fold-.72)/.28,0,1));c.silk.position.set(d.x,ground(d.x,d.z)+(ground(...Object.values(point(d,l.a,5.6)))-ground(d.x,d.z))*.0-.02,d.z);c.silk.rotation.set(0,PI/2-l.a,l.along,'YXZ');c.silk.scale.set(1,mix(2.6,1,q),mix(.55,1,q))}
   }
  }
 }
 // Красный дым: шашка на ящике горит с самого сброса, след висит в воздухе, на земле встаёт столб
 const tint=[.30,.033,.025]
 // Густой дым не просвечивает: у клуба со стороны неба край светлый, с другой стороны тёмный. ox, oz: где клуб внутри столба, от −.5 до .5
 const lit=(ox,oz,r)=>max(.30,.78+.95*(oz*.60-ox*.80)+.55*(r-.5))
 function draw(P,s){
  let night=Gfx.sky.now.night
  for(let d of s.drops||[]){
   if(seen(d,s.time)&&team?.g.visible){ // выхлоп и огни на концах крыльев
    flight(d,s.time,at);let c=cos(d.a),n=sin(d.a),near=d2(at,camera.position)<420*420
    if(near)for(let k of [-1,1]){
     for(let i=0;i<(quality?6:3);i++){let v=(s.time*1.7+i/6)%1,b=3+v*30;P.add(at.x+c*k*3.7-n*b,at.y-1.1-v*.6,at.z+n*k*3.7+c*b,.7+v*3.4,.09,.09,.09,.30*(1-v)*min(1,v*8),i*2+v*2)}
     let lx=at.x+c*k*14.4,ly=at.y+.1-k*at.roll*14,lz=at.z+n*k*14.4;P.add(lx,ly,lz,night?.9:.55,...(k<0?[9,1.2,.5]:[.7,6,1.6]),.9,0,1,1,1);if(night)P.add(lx,ly,lz,5.5,...(k<0?[1.5,.12,.05]:[.09,.95,.24]),.42,0,1,1,1)
    }
    if(near&&night&&s.time%1.1<.12)P.add(at.x-n*-7.5,at.y+1.6,at.z+c*7.5,3.2,9*core(.3),9*core(.3),10*core(.3),.9,0,1,1,1) // проблесковый огонь на хвосте
   }
   let age=s.time-d.drop;if(age<.2||d2(d,camera.position)>520**2)continue
   let F=dropRules.fall,taken=d.site?.takenAt,quit=taken!=null?s.time-taken:0,burn=min(1,age*2)*clamp(1-quit/1.2,0,1),top=1.95,air=min(age,F),far=clamp((dist(d,camera.position)-70)/190,0,1),big=1+far*.8,clear=Math.exp(-Math.pow(dist(d,camera.position)*Gfx.sky.now.thick,1.35)),dye=tint.map((k,i)=>i?k*clear:k/Math.pow(max(.22,clear),.85)) // издали столб выше, толще и краснее ровно настолько, насколько его съедает дымка
   if(d.site&&taken==null&&s.time-d.land>120)burn*=.45
   // След спуска
   if(age<F+7){let step=quality?.32:.6;for(let i=0,n=quality?26:13;i<n;i++){
     let b=floor(age/step)*step-i*step;if(b<.25||b>F)continue
     let q=fall(d,b),old=age-b,v=old/(n*step),r=wob(b*7.7+d.x),h=wob(b*3.1+d.z);if(v>=1)continue
     P.add(q.x+wind[0]*old*1.5+(r-.5)*old*.35,q.y+top+old*.25,q.z+wind[1]*old*1.5+(h-.5)*old*.35,(quality?1:1.35)*(.9+old*.8+r*.9)*big,...dye.map(k=>k*lit(r-.5,h-.5,wob(b*5.3))),.86*(1-v)*(1-v*.6)*min(1,old*6+.2),r*6+old*(h-.5)*.6)}}
   // Столб на земле
   if(age>F){let g=ground(d.x,d.z)+top,life=11,n=quality?far>.4?30:50:far>.4?14:22;for(let i=0;i<n;i++){
     let c=s.time/life+i/n,v=c%1,old=v*life;if(old>age-F+1||old<quit)continue
     let r=wob(floor(c)*3.7+i*5+d.x),h=wob(floor(c)*1.9+i*9+d.z),up=(4.5*old-2.9*(1-Math.exp(-old)))*(1-v*.26)*(1+far*.55),drift=old*old*.12+old*.5
     P.add(d.x+wind[0]*drift+(r-.5)*(.4+old*.75),g+up,d.z+wind[1]*drift+(h-.5)*(.4+old*.75),(quality?1:1.25)*(.9+old*(.55+wob(i*3+floor(c))*.62)*(1-far*.35))*big,...dye.map(k=>k*lit(r-.5,h-.5,wob(i*7.3+floor(c)))*(night?.75+2.6*burn*Math.exp(-up*.20):1)),.92*(1-v*v)*(1-v*.45)*min(1,old*5+.1)*min(1,(1-v)*4)*(d.site&&s.time-d.land>120?.5:1),r*6+old*(h-.5)*.5)}
    // Удар о землю
    let f=age-F;if(f<1.5)for(let i=0,n=quality?16:9;i<n;i++){let r=wob(d.x+i*7),a=(i+r*.7)/n*TAU,go=1-Math.exp(-f*5),w=1+go*(2.2+r*1.8),x=d.x+cos(a)*w,z=d.z+sin(a)*w,v=f/1.5;P.add(x,ground(x,z)+.4+f*.6*r,z,.9+go*1.7+r*.6,.150,.128,.102,.70*(1-v)*(1-v)*min(1,f*20),r*6+f)}
   }
   if(burn>.02){let q=fall(d,air),y=(age<F?q.y:ground(d.x,d.z))+top,k=burn*(.75+.25*sin(s.time*43)*sin(s.time*29+1)),c=core(.4);P.add(q.x,y,q.z,.34,26*c,5*c,2.4*c,k,0,1,1,1);P.add(q.x,y+.1,q.z,(night?5.2:2.6)*(1+far*.9)+(age<F?1.4:0),1.5*c,.16*c,.07*c,.55*k,0,1,1,1)}
   // Ящик вскрыли: щепки, солома, пыль
   if(taken!=null&&quit<1.1){let y=ground(d.x,d.z)+1,v=quit/1.1;for(let i=0;i<5;i++){let r=wob(d.x+i*3),a=i*1.3+r,g=1-Math.exp(-quit*5);P.add(d.x+cos(a)*(.5+g*1.6),y+.3*r+g*.6,d.z+sin(a)*(.5+g*1.6),.8+g*1.7,.21,.18,.13,.5*(1-v)*(1-v)*min(1,quit*20),r*6+quit)}
    for(let i=0;i<(quality?16:9);i++){let r=wob(d.x+i*7),q=wob(d.z+i*11),a=r*TAU,h=y+(2+q*3)*quit-6.5*quit*quit;if(h>y-1)P.add(d.x+cos(a)*(.6+2.6*q*quit),h,d.z+sin(a)*(.6+2.6*q*quit),.09+q*.10,.23,.18,.10,.95,a+quit*(6+q*9),0,3.4,1)}}
  }
 }
 // Для звука и приборов: где сейчас самолёт и сколько его слышно
 const flying=s=>{let d=s.drops?.find(d=>s.time>d.at-1.5&&s.time<d.drop+14);return d?flight(d,s.time,{d}):null}
 return {update,draw,flying,flight,fall}
})()
