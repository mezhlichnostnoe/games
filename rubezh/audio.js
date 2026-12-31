'use strict'
// Звук «Рубежа». Записи собирает мастерская art/sound в файл bank.js, здесь они сводятся вместе.
// Слушатель сидит в машине t и смотрит по yaw. Дальнее тише, глуше и приходит позже вспышки, за домом глуше вдвойне.
// Без bank.js или без WebAudio игра просто молчит, всё остальное работает.
let muted=false,quiet=false
const Sound=(()=>{
 const bank={},rings=new Map(),heard=new WeakSet(),was=new WeakMap(),shells=new WeakMap(),last={}
 let ctx=null,vol,lim,ear,world,bed,air,ui,music,begun=false,ready=false,voices=0,tick=0,clock=0
 let S=null,me=null,look=0,screen='',car=null,next={},origin=''
 const soft=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},any=(a=0,b=1)=>a+Math.random()*(b-a)

 // ---------- Банк ----------
 async function decode(){
  begun=true
  const Off=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!Off)return
  try{
   let off;try{off=new Off(1,1,matchMedia('(pointer:coarse)').matches?32000:BANK.rate)}catch{off=new Off(1,1,BANK.rate)} // на телефоне память дороже верхов, которых в записи и так нет
   for(const set of BANK.set){
    const raw=atob(set.mp3),n=raw.length,bytes=new Uint8Array(n);set.mp3=''
    for(let i=0;i<n;){const e=min(n,i+60000);for(;i<e;i++)bytes[i]=raw.charCodeAt(i);await new Promise(r=>setTimeout(r,4))} // по кускам, чтобы меню не дёрнулось
    const all=await new Promise((ok,no)=>off.decodeAudioData(bytes.buffer,ok,no)?.catch?.(no)) // старый Safari знает только обратные вызовы
    // Каждый браузер сдвигает mp3 по-своему. В начале стоит щелчок на известном месте, по нему и ровняемся
    const d=all.getChannelData(0),r=all.sampleRate;let top=0,at=0
    for(let i=0;i<r*.25;i++){const v=abs(d[i]);if(v>top){top=v;at=i}}
    const shift=at/r-BANK.mark
    for(const k in set.at)bank[k]=set.at[k].map(([from,len])=>{const i=round((from+shift)*r),m=round(len*r),b=off.createBuffer(1,m,r);b.getChannelData(0).set(d.subarray(i,i+m));return b})
   }
   ready=true
  }catch(e){console.warn('Звук не раскрылся:',e&&e.message)}
 }

 // ---------- Пульт ----------
 class Knob{ // ручка, которую трогают, только когда значение правда изменилось
  constructor(p){this.p=p;this.v=p.value}
  to(v,tc=.05){if(abs(v-this.v)>abs(this.v)*.012+2e-4||(!v&&this.v)){this.v=v;this.p.setTargetAtTime(v,ctx.currentTime,tc)}}
 }
 function build(){
  const A=window.AudioContext||window.webkitAudioContext;if(!A)return
  try{ctx=new A({latencyHint:'interactive'})}catch{return}
  const gain=(to,v=1)=>{const g=ctx.createGain();g.gain.value=v;g.connect(to);return g},knob=n=>Object.assign(n,{knob:new Knob(n.gain)})
  lim=ctx.createDynamicsCompressor();lim.threshold.value=-11;lim.knee.value=8;lim.ratio.value=14;lim.attack.value=.002;lim.release.value=.17;lim.connect(ctx.destination)
  vol=knob(gain(lim,0));ear=ctx.createBiquadFilter();ear.type='lowpass';ear.frequency.value=20000;ear.Q.value=.3;ear.connect(vol) // «ухо»: глохнет от близкого разрыва
  world=knob(gain(ear,0));bed=gain(world);air=knob(gain(ear,0));ui=gain(vol);music=knob(gain(vol,0))
 }
 function unlock(){if(!ctx)build();if(ctx&&ctx.state!=='running'&&!document.hidden)ctx.resume()?.catch(()=>{})}
 for(const e of ['pointerdown','pointerup','touchend','click','keydown'])window.addEventListener(e,unlock,{capture:true,passive:true}) // звук разрешён только после касания
 document.addEventListener('visibilitychange',()=>{if(ctx)(document.hidden?ctx.suspend():ctx.resume())?.catch(()=>{})})

 // Один раз. o: pan, lp (срез, Гц), rate, wild (разброс высоты), wait и skip (секунды), bus
 function play(name,g=1,o={}){
  const list=bank[name];if(!list||!ctx||g<.006||voices>40)return
  let k=floor(any(0,list.length));if(list.length>1&&k===last[name])k=(k+1)%list.length;last[name]=k
  const s=ctx.createBufferSource(),v=ctx.createGain(),t=ctx.currentTime+(o.wait||0);s.buffer=list[k];s.playbackRate.value=(o.rate||1)*(1+(any()-.5)*(o.wild??.06));v.gain.value=g
  let n=s;const chain=[s,v],put=x=>{n.connect(x);n=x;chain.push(x)}
  if(o.lp&&o.lp<15000){const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=o.lp;f.Q.value=.2;put(f)}
  put(v);if(o.pan&&ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=clamp(o.pan,-1,1);put(p)}
  n.connect(o.bus||world);voices++;s.onended=()=>{voices--;for(const x of chain)x.disconnect()};s.start(t,o.skip||0);return v.gain
 }
 // Кольцо под ключом key: включается, когда нужно, и само засыпает, если в кадре о нём не вспомнили
 function ring(key,name,bus,g,rate=1,lp=20000,pan=0){
  let r=rings.get(key);if(g<.0012)return
  if(r&&r.name!==name){r.gain.to(0,.06);rings.delete(key);rings.set(key+'~'+tick,Object.assign(r,{till:ctx.currentTime+.5}));r=null}
  if(!r){
   if(!bank[name]||rings.size>30)return
   const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),v=ctx.createGain(),p=ctx.createStereoPanner?.();s.buffer=bank[name][0];s.loop=true;s.playbackRate.value=rate;f.type='lowpass';f.frequency.value=min(lp,20000);f.Q.value=.2;v.gain.value=0
   s.connect(f);f.connect(v);if(p){p.pan.value=pan;v.connect(p);p.connect(bus)}else v.connect(bus);s.start(0,name==='work'?0:any(0,s.buffer.duration))
   r={name,s,all:[s,f,v,p],gain:new Knob(v.gain),rate:new Knob(s.playbackRate),lp:new Knob(f.frequency),pan:p&&new Knob(p.pan)};rings.set(key,r)
  }
  r.tick=tick;r.till=0;r.gain.to(g,.07);r.rate.to(rate,.05);r.lp.to(min(lp,20000),.08);r.pan?.to(pan,.06)
 }
 function sweep(){
  for(const [k,r] of rings)if(r.tick!==tick){
   if(!r.till){r.gain.to(0,.10);r.till=ctx.currentTime+.8}
   else if(ctx.currentTime>r.till){r.s.stop();for(const x of r.all)x?.disconnect();rings.delete(k)}
  }
 }
 const hold=(p,v)=>{p.cancelScheduledValues(ctx.currentTime);p.setValueAtTime(v,ctx.currentTime)}
 function dip(to,time=.25){const p=bed.gain,t=ctx.currentTime;hold(p,p.value);p.setTargetAtTime(to,t,.008);p.setTargetAtTime(1,t+.12,time)} // грохот рядом прижимает мотор и фон
 function stun(k){const p=ear.frequency,t=ctx.currentTime;hold(p,max(200,p.value));p.exponentialRampToValueAtTime(mix(5200,520,k),t+.03);p.setValueAtTime(mix(5200,520,k),t+.10+.35*k);p.exponentialRampToValueAtTime(20000,t+.7+1.5*k)}
 // Каким слышен звук из точки p. reach — на скольких метрах он вдвое слабее
 function place(p,reach){
  const d=dist(p,me),a=bearing(me,p)-look,back=d>4&&cos(a)<-.2,hid=d>16&&!clearRay(S.world,me,p)
  return {d,g:(hid?.7:1)/(1+(d/reach)**1.35),pan:d<3?0:sin(a)*min(1,d/12)*.82,lp:max(380,17000/(1+(d/80)**1.25)*(back?.75:1)*(hid?.5:1)),wait:d/340}
 }

 // ---------- Своя машина ----------
 const GEAR=[0,4.4,8.2,12.4,17,30]
 function engine(s,t,dt,on){
  const c=car,k=1-Math.exp(-dt/.12),v=abs(t.v),era=t.era
  c.acc+=((v-c.v)/dt-c.acc)*k;c.w+=(clamp(wrap(t.yaw-c.yaw)/dt,-4,4)-c.w)*k;c.g+=(clamp(wrap(wrap(t.gun-c.gun)-wrap(t.yaw-c.yaw))/dt,-4,4)-c.g)*k;c.v=v;c.yaw=t.yaw;c.gun=t.gun
  // Коробка: обороты растут внутри передачи и проваливаются на переключении
  while(c.gear<5&&v>GEAR[c.gear]){c.gear++;c.shift=.26} while(c.gear>1&&v<GEAR[c.gear-1]*.84)c.gear--
  c.shift=max(0,c.shift-dt);const lo=GEAR[c.gear-1]*.7,hi=min(GEAR[c.gear],24),spin=min(1,abs(c.w)*1.1)
  c.load+=((c.shift?0:clamp(c.acc/6,0,1)*.75+clamp(v/t.top,0,1)*.35+spin*.4)-c.load)*(1-Math.exp(-dt/.09))
  let goal=v<.5?650+spin*750:mix(1080,2060,clamp((v-lo)/(hi-lo),0,1));if(c.shift)goal*=.72;if(t.engine>0)goal*=.80+.16*sin(clock*21)*sin(clock*7.3)
  c.rpm+=(goal-c.rpm)*(1-Math.exp(-dt/(goal>c.rpm?.20:.14)));const r=c.rpm,g=on*(.125+.115*min(1,c.load))*(t.engine>0?.72+.3*sin(clock*17):1),lp=(t.engine>0?1100:1500+5200*min(1,c.load))*(zoom?.8:1)
  ring('idle','idle'+era,bed,g*Math.sqrt(1-soft(760,1120,r)),clamp(r/650,.8,1.7),lp)
  ring('run','run'+era,bed,g*Math.sqrt(soft(740,1100,r)*(1-soft(1380,1820,r))),clamp(r/1250,.6,1.45),lp)
  ring('rev','rev'+era,bed,g*1.06*Math.sqrt(soft(1360,1800,r)),clamp(r/1950,.7,1.2),lp*1.15)
  // Ленты идут каждая со своей скоростью, поэтому в повороте звук расходится по сторонам
  const wet=c.under=waterway.under(s.world,t.x,t.z),hard=wet?wet===1?.62:.30:roadDist(t.x,t.z)<6?1:.72
  for(const side of [-1,1]){
   const x=abs(t.v-side*c.w*1.5),q=t.track>0&&side<0?.25:1,a=on*q*hard*.115*soft(.2,3.2,x)*(.7+.3*min(1,x/18)),b=soft(7,12.5,x)
   ring('tr0'+side,'track0',bed,a*Math.sqrt(1-b),clamp(Math.pow(x/5.6,.62),.5,1.6),2400+hard*3600,side*.34);ring('tr1'+side,'track1',bed,a*Math.sqrt(b),clamp(Math.pow(x/14,.7),.66,1.4),2600+hard*4600,side*.34)
  }
  if(wet===1)ring('deck','plank',bed,on*.38*soft(.15,3,v)*(.62+.38*min(1,v/13)),clamp(.66+.042*v,.66,1.22),2600+420*v) // под досками пусто, оттого гул
  if(wet===2)ring('wade','wade',bed,on*(.05*soft(.1,.5,abs(c.w))+.27*soft(.2,5.5,v)),.80+.026*min(14,v),1700+520*v)
  if(v>.6&&thicket.at(t.x,t.z))ring('brush','rustle',bed,on*.19*soft(.5,5,v),.82+.024*min(14,v),3200+500*v)
  if(wet===2&&c.was!==2&&v>2.5)play('splash',.34*min(1,v/9),{bus:bed,rate:1.3,lp:5200,skip:.03});c.was=wet // въехал в реку
  ring('squeal','squeal',bed,on*(wet===2?.5:1)*(.052*soft(.35,1.1,abs(c.w))*(.35+.65*min(1,v/8))+(t.track>0&&v>.5?.05:0)),.86+.2*min(1,v/14),5200)
  const q=abs(c.g);ring('turret','turret',bed,on*.050*soft(.05,.35,q),.72+.36*min(1,q/1.6),4200)
  if(q>.25)c.turn=min(1,c.turn+dt);else if(q<.04&&c.turn){if(c.turn>.35)play('stop',.10);c.turn=0}
  if(t.hp>0&&t.hp/t.cap<.33)ring('burn','fire',bed,.075,1.05,3000)
  // Сильный выстрел: насос поднимает тон вместе с силой, на упоре встаёт защёлка и всё дрожит
  const p=t.charge||0;if(p>0)ring('press','press',bed,.30*soft(0,.35,p)*(p<1?1:.86+.14*sin(clock*46)),.72+.86*p,1700+5200*p)
  if(p>=1&&c.power<1)play('latch',.52,{bus:bed,wild:.02});else if(!p&&c.power>.25&&t.shot===c.shot)play('stop',.30,{rate:.85});c.power=p;c.shot=t.shot
 }
 // Чужие моторы: трое ближайших. Спрятанный враг слышен глухо, но направление честное
 function others(s,t){
  const near=[];for(const u of s.tanks)if(u!==t&&u.hp>0){const d=dist(u,t);if(d<105)near.push([d,u])}
  near.sort((a,b)=>a[0]-b[0]);near.length=min(near.length,3)
  for(const [d,u] of near){
   const m=memo(u);if(!(tick%12)||m.open===undefined){m.open=clearRay(s.world,t,u);m.under=waterway.under(s.world,u.x,u.z)}
   const a=bearing(t,u)-look,v=abs(u.v),g=(m.open?1:.55)*soft(105,60,d)/(1+(d/17)**1.4),lp=max(420,(m.open?6500:1500)/(1+d/55)),pan=sin(a)*min(1,d/12)*.85
   if(u.charge>.05&&m.open)ring('p'+u.id,'press',world,.34*soft(.05,.4,u.charge)/(1+(d/46)**1.3),.72+.86*u.charge,max(900,5200/(1+d/70)),pan) // в кого-то копят сильный выстрел
   ring('e'+u.id,(v<.6?'idle':'run')+u.era,bed,g*.22,v<.6?1:.82+.5*min(1,v/20),lp,pan);ring('t'+u.id,m.under===2?'wade':m.under?'plank':'track0',bed,g*(m.under?.42:.20)*soft(.3,4,v),m.under?.72+.034*min(14,v):clamp(Math.pow(v/5.6,.62),.5,1.75),lp*1.3,pan)
  }
 }
 const memo=u=>{let m=was.get(u);if(!m)was.set(u,m={});return m}

 // ---------- События боя ----------
 function events(s,t){
  const nearest=(f,ok)=>{let b=null,q=1e9;for(const u of s.tanks)if(ok(u)){const d=d2(u,f);if(d<q){q=d;b=u}}return b}
  for(const f of s.fx){
   if(heard.has(f))continue;heard.add(f);if(s.time-f.at>.3)continue
   if(f.type==='muzzle'){
    const u=nearest(f,u=>u.shot===f.at)||t
    const hard=f.power||0;if(u===t){play('gun'+t.era,1,{wild:.03,rate:1-.13*hard});if(hard>.2){play('blast',.55*hard,{rate:1.32,lp:1500,wild:.03});stun(.30*hard)}dip(.22-.10*hard,.30+.25*hard);play('eject',.26,{wait:.48+.1*hard,bus:bed});continue}
    const p=place(f,58*(1+.5*hard)),near=soft(105,32,p.d),o={pan:p.pan,lp:p.lp,wait:p.wait,rate:1-.13*hard};if(p.d<45)dip(.45,.2)
    if(near>.02)play('gun'+u.era,p.g*.95*Math.sqrt(near),o);if(near<.98)play('far',p.g*1.5*Math.sqrt(1-near),{...o,rate:(1.06-.07*u.era)*(1-.13*hard),wild:.12})
   }else if(f.type==='blast'){
    const p=place(f,78);play('blast',min(1.15,p.g*1.3),{...p,bus:world,wild:.10});if(p.d<60)dip(.3,.4);if(p.d<30)stun(p.d<4?1:.55)
   }else if(f.type==='hit'||f.type==='spark'){
    const u=nearest(f,u=>d2(u,f)<60)||t,m=memo(u),skid=f.type==='spark'&&u.bounced>(m.bounced||0);m.bounced=u.bounced
    if(u===t){
     const side=sin(bearing(t,f)-look)*.4;dip(.35,.35)
     if(f.type==='hit'){play('pen',.95,{pan:side});stun(.75)}else if(skid){play('rico',.62,{pan:side});play('block',.45,{pan:side})}else play('block',.85,{pan:side})
    }else{
     const p=place(f,48),mine=t.feedback?.at===f.at,g=max(p.g,mine?.42:0),o={pan:p.pan,lp:mine?max(p.lp,3800):p.lp,wait:mine?min(p.wait,.3):p.wait}
     if(f.type==='hit')play('hit',g*.85,o);else if(skid)play('rico',g*.60,o);else play('block',g*.70,o)
    }
   }else if(f.type==='dust'){
    const p=place(f,26),k=f.material||'soil';if(k==='metal')play('hit',p.g*.55,{...p,rate:1.22});else play(k==='stone'?'brick':k==='wood'?'timber':'soil',p.g*.85,p);if(p.d<12)dip(.5)
   }else if(f.type==='splash'){const p=place(f,34),own=d2(f,t)<9;play('splash',own?.8:p.g*.95,p);if(p.d<14)dip(.45,.35)}
   else if(f.type==='bridgeFall'){const p=place(f,72);play('bridge',min(.95,p.g*1.2),{...p,wild:.05});if(p.d<80)dip(.35,.9);if(p.d<13)stun(.35)}
   else if(f.type==='tree'){const p=place(f,15);play('tree',p.g*.42,p)}
   else if(f.type==='upgrade'){const u=nearest(f,()=>true),p=place(f,16);play('fit',u===t?.6:p.g*.4,u===t?{}:p);if(u===t){play('start',.25,{wait:.55,bus:bed});car=fresh(t,1)}}
  }
  // Сорванная башня упала на землю. Когда именно, знает картинка: она считает дугу
  for(let i=s.world.sites.length-1;i>=0;i--){
   const p=s.world.sites[i];if(p.kind==='drop')continue;if(p.kind!=='scrap'||s.time-p.at>5)break
   const o=p.toss&&!heard.has(p)&&props.get(p)?.userData.toss;if(!o||s.time-p.at<o.T)continue
   heard.add(p);if(s.time-p.at<o.T+.4){const q=place(p,34);play('slam',min(1,q.g*1.15),q);if(q.d<40)dip(.25,.3)}
  }
  // Столкновения: удар и скрежет. Свой слышен изнутри, чужой по месту
  for(const o of crash.list()){
   if(heard.has(o))continue;heard.add(o);const own=o.u===t||o.who===t,k=clamp(o.power/11,.2,1)**.8,p=own?{g:1.5,pan:sin(bearing(t,o)-look)*.6}:place(o,13)
   play(o.kind==='metal'?'ram':'bump',min(.85,.42*p.g*k),{...p,rate:1.14-.2*k});if(own&&k>.45)dip(.55,.2)
   if(o.ram){play('slam',p.g*(.34+.4*o.ram),{...p,rate:1.22-.2*o.ram,wild:.05});if(own){play('block',.42+.4*o.ram,{pan:p.pan,rate:.82});dip(.22,.45);stun(.22+.5*o.ram)}} // таран с уроном
  }
  // Дом рушится. Счёт ведёт картинка (demolish), звук идёт с ней в ногу: отвалившийся угол короче и тише
  for(const o of demolish.list()){
   if(heard.has(o))continue;heard.add(o);if(s.time-o.at>.5)continue
   const whole=o.to===2,k=max(0,1-(o.b.w+2)/max(1,dist(me,o.b))),p=place({x:mix(me.x,o.b.x,k),z:mix(me.z,o.b.z,k)},whole?62:30)
   play(whole?o.b.kind==='barn'?'shed':'cave':'crumble',min(.92,p.g*(whole?1:.62)),{...p,bus:world,wild:.07});if(whole){if(p.d<70)dip(.4,.7);if(p.d<14)stun(.35)}
  }
  let rub=null;for(const o of crash.rubs()){const own=o.u===t||o.who===t,p=own?{g:1,d:0,lp:7000,pan:sin(bearing(t,o)-look)*.6}:place(o,10),g=p.g*(o.kind==='metal'?.24:.16)*min(1,o.v/7);if(!rub||g>rub[0])rub=[g,p,o]}
  if(rub)ring('rub','scrape',bed,rub[0],.82+.03*min(10,rub[2].v)-(rub[2].kind==='metal'?0:.18),rub[2].kind==='metal'?rub[1].lp:min(2400,rub[1].lp),rub[1].pan)
  // Снаряд прошёл рядом с головой
  for(const q of s.shells)if(q.t!==t){
   const r=(q.x-t.x)*q.dx+(q.z-t.z)*q.dz,b=shells.get(q);shells.set(q,r)
   if(b<0&&r>=0){const d=abs((q.x-t.x)*q.dz-(q.z-t.z)*q.dx);if(d<30)play('pass',.75/(1+(d/9)**1.3),{pan:sin(bearing(t,q)-look)*.8})}
  }
  for(const u of s.tanks){
   const m=memo(u),own=u===t,p=own||m.kits===undefined?null:(m.smokes>u.smokes||m.kits>u.kits)&&u.hp>0?place(u,15):null
   if(m.smokes>u.smokes&&(own||p))play('smoke',own?.5:p.g*.5,p||{})
   if(own&&m.kits!==undefined){
    if(m.kits>u.kits&&u.repairCd>0)play('kit',.42);else if((u.parts>m.parts||u.kits>m.kits)&&u.era===m.era&&(!s.offer||s.offer===next.offer))play('take',.42) // новую машину и карточки озвучат fit и offer
    if(m.sabot!==u.useSpecial||m.aim!==u.aimHeight)play('click',.32,{bus:ui,rate:.9})
    if(m.track===0&&u.track>0)play('stop',.7,{rate:.7})
    // Затвор закрывается ровно к концу зарядки: удар стоит на первой секунде записи
    if(m.cd>1&&u.cd<=1&&u.cd>.6)play('load',.36,{skip:1-u.cd,wild:0,bus:bed})
   }
   m.smokes=u.smokes;m.kits=u.kits;m.parts=u.parts;m.sabot=u.useSpecial;m.aim=u.aimHeight;m.track=u.track;m.cd=u.cd;m.era=u.era
  }
  const token=t===s.tanks[0]&&honorNow(s);if(token&&token.id!==next.token)play('token',.55,{bus:ui,wait:max(0,honorLand-token.k)});if(token)next.token=token.id
  if(s.offer&&s.offer!==next.offer)play('offer',s.offer.p.kind==='drop'?.26:.42,{bus:ui});next.offer=s.offer
  // Короткий подбор деталей — один ящик, в мастерской и на складе экипаж возится всё время. Уехал раньше — звук обрывается
  const job=t.service&&t.progress>.05?t.service:null
  if(job&&/shop|repair/.test(job.kind))ring('work','work',bed,.27)
  else if(job&&next.job!==job)next.haul=job.kind==='drop'?play('pry',.36,{bus:bed,wild:.03}):play('haul',.36,{bus:bed})
  if(!job&&next.haul){next.haul.setTargetAtTime(0,ctx.currentTime,.07);next.haul=null}
  next.job=job
 }

 // ---------- Долина ----------
 function valley(s,t,deep){
  const T0=clock,blow=.75+.25*sin(T0*.31)+.2*sin(T0*.113+1)
  const w=Gfx.sky.now,wet=.078*w.rain*(1+.35*w.gust),gale=.085*min(1.7,w.wind)
  ring('rainL','rain',air,wet,1,9000,-.75);ring('rainR','rain',air,wet,.93,9000,.75);ring('wind','wind',air,gale*blow,.9+.12*blow+.10*w.gust,1800+900*w.gust,.25*sin(T0*.07))
  if(T0>next.front){if(next.front){const q=any(0,TAU);Object.assign(farGlow,{at:visualTime,dir:q,power:any(.5,1)});play('front',any(.10,.24),{bus:air,pan:.8*sin(atan2(cos(q),-sin(q))-look),rate:any(.8,1.15),lp:900,wait:any(1.4,3)})}next.front=T0+any(13,38)} // сначала зарница, звук доходит позже
  if(typeof flares!=='undefined'&&flares.p&&flares.k>.05){const p=flares.p,d=dist(p,t);ring('sizzle','sizzle',air,.085*flares.k/(1+(d/85)**1.6),.94+.05*sin(T0*3.1),max(1500,8200/(1+d/70)),sin(bearing(t,p)-look)*min(1,d/40)*.8)} // горящая ракета над полем
  if(T0>next.crow){if(next.crow&&!deep)play('crow',any(.035,.08),{bus:air,pan:any(-.9,.9),rate:any(.92,1.06),lp:3200});next.crow=T0+any(28,80)}
 }
 function around(s,t){
  const fires=[];for(const u of s.tanks)if(u.loss&&s.time-u.loss.at<30){const d=dist(u,t);if(d<85)fires.push([d,u])}
  fires.sort((a,b)=>a[0]-b[0]);fires.length=min(fires.length,2)
  for(const [d,u] of fires){const p=place(u,13);ring('f'+u.id,'fire',world,p.g*.34*(1-(s.time-u.loss.at)/30),1,p.lp,p.pan)}
  if(clock>next.creak){next.creak=clock+any(9,24);const w=s.world.sites.find(p=>(p.kind==='scrap'||p.kind==='wreck')&&d2(p,t)<2200);if(w){const p=place(w,12);play('creak',p.g*.16,p)}}
  // Стая ворон сорвалась с поля: там кто-то едет или стреляет
  const c=crows.cry;if(c&&c!==next.cry){next.cry=c;const p=place(c,34);if(p.d<190)play('flock',min(.42,p.g*.46),{...p,bus:air})}
  // Кромка пожара: издали глухой гул с той стороны, вблизи рёв и треск, за кромкой или в последнем круге огонь со всех сторон
  const z=s.zone,gap=z.r-dist(t,z),far=max(0,gap),near=soft(170,0,far),lp=420+7600*soft(105,2,far),to=gap>0?sin(bearing(z,t)-look)*.7:0,wide=max(.2+.5*soft(50,0,far),.8*soft(90,30,z.r)),loud=.24*near*near
  ring('zoneL','zone',world,loud,1,lp,clamp(to-wide,-1,1));ring('zoneR','zone',world,loud,.93,lp,clamp(to+wide,-1,1))
  if(z.closing&&next.closing===false)play('radio',.20,{bus:ui,wild:0});next.closing=!!z.closing
  if(s.count<=4&&!s.finished&&t.hp>0)ring('tense','tense',music,.24)
 }
 // Река: вода слышна с той стороны, где ближе берег, над самой водой со всех сторон. На бродах и у свай шумит перекат: переправу слышно раньше, чем видно
 function stream(s,t){
  const w=s.world,r=w.river;if(!r)return
  let q=next.bank;if(!q||!(tick%6)){
   q=next.bank={b:1e12};for(let i=1;i<r.pts.length;i++){const a=r.pts[i-1],e=r.pts[i],dx=e.x-a.x,dz=e.z-a.z,k=clamp(((t.x-a.x)*dx+(t.z-a.z)*dz)/(dx*dx+dz*dz),0,1),x=a.x+dx*k,z=a.z+dz*k,d=sq(x-t.x)+sq(z-t.z);if(d<q.b)q={b:d,x,z}}
   let near=1e9;for(const p of [...w.bridges,...w.fords]){const d=dist(p,t);if(d<near){near=d;q.at=p}} next.bank=q
  }
  const gap=max(0,Math.sqrt(q.b)-r.half),ice=1-.45*Gfx.share.snow.value,g=.15*ice/(1+(gap/15)**1.5),side=sin(bearing(t,q)-look)*soft(0,22,gap)*.75,wide=.2+.55*soft(34,2,gap),lp=max(700,7200/(1+(gap/42)**1.4))
  if(gap<150){ring('riverL','river',air,g,1,lp,clamp(side-wide,-1,1));ring('riverR','river',air,g,.93,lp,clamp(side+wide,-1,1))}
  const d=dist(q.at,t);if(d<120)ring('rapid','rapid',air,.165*ice/(1+(d/20)**1.5),q.at.kind?.92:1,max(900,8500/(1+(d/48)**1.4)),sin(bearing(t,q.at)-look)*soft(3,26,d)*.8)
 }
 // Сброс с самолёта: моторы в небе, купол, удар ящика, шашка, лом и доски
 const hush=v=>v?.setTargetAtTime(0,ctx.currentTime,.07)
 function supply(s,t){
  const up=ground(t.x,t.z)+3,far=f=>Math.hypot(f.x-t.x,f.y-up,f.z-t.z)
  for(const d of s.drops||[]){
   const age=s.time-d.drop,m=memo(d);if(age<-9.2)continue
   if(!m.call){m.call=1;if(d.i&&age<-8)play('radio',.20,{bus:ui,wild:0})} // первый вызов совпадает с сигналом о сжатии
   if(age<14){ // звук отстаёт от самолёта, а подлёт выше тоном, чем уход
    const late=far(airlift.flight(d,s.time))/343,f=airlift.flight(d,s.time-late),r=far(f),v=(far(airlift.flight(d,s.time-late+.1))-r)/.1
    ring('plane'+d.i,'plane',bed,1.15/(1+(r/75)**1.35)*soft(-9.2,-7,age)*soft(14,10,age),1/(1+v/343),clamp(15000*Math.exp(-r/170),340,12000),sin(bearing(t,f)-look)*min(1,dist(t,f)/45)*.8)
   }
   if(age<0)continue
   const once=(name,at,where,reach,g,o)=>{const k=name+'!';if(m[k]||age<at)return;m[k]=1;if(age>at+.5)return;const p=place(where,reach);play(name,min(1,p.g*g),{...p,...o});return p}
   once('canopy',1.3,airlift.fall(d,1.3),60,.7);const hit=once('crate',dropRules.fall,d,44,1.15,{wild:.03});if(hit?.d<45)dip(.35,.3)
   if(!d.site)continue
   const p=place(d,9),gone=d.site.takenAt;if(gone==null){if(p.d<75)ring('flare'+d.i,'flare',world,.30*p.g*(p.d<4?.8:1),1,max(900,p.lp),p.pan)}
   else if(!m.split){m.split=1;if(s.time-gone<.5)play('split',d.site.by===t.id?.55:place(d,24).g*.75,d.site.by===t.id?{bus:bed}:place(d,24))}
   // Кто-то другой вскрывает ящик: слышно за полсотни метров
   const u=gone==null&&s.tanks.find(u=>u!==t&&u.hp>0&&u.service===d.site&&u.progress>.05);if(u!==m.thief){hush(m.noise);m.thief=u;m.noise=u&&p.d<120?play('pry',place(d,22).g*.55,{...place(d,22),bus:bed,wild:.03}):null}
  }
 }
 const fresh=(t,start)=>({v:abs(t.v),yaw:t.yaw,gun:t.gun,acc:0,w:0,g:0,gear:1,shift:0,load:0,rpm:650,turn:0,power:0,under:0,was:waterway.under(S.world,t.x,t.z),shot:t.shot,born:clock,start,tank:t})

 // Каждый кадр. live — бой идёт на экране (и под картой тоже)
 function frame(s,t,yaw,live){
  if(!begun&&typeof BANK!=='undefined')decode()
  if(!ctx||!ready||ctx.state!=='running')return
  const now=ctx.currentTime,dt=clamp(now-clock,1/240,.1);clock=now;tick++;me=t;look=yaw
  vol.knob.to(muted?0:quiet?.30:1,.03)
  if(S!==s){S=s;next={front:clock+any(6,16),crow:clock+any(9,30),creak:clock+8,closing:undefined,offer:null};car=null;for(const f of s.fx)heard.add(f)}
  const page=mode
  if(page!==screen){
   if(page==='end'){
    if(live===false&&origin!=='end')events(s,t) // последний взрыв ещё не прозвучал
    world.knob.to(0,1.1);const win=s.winner===s.tanks[0];if(!s.demo)play(win?'win':'lose',win?.40:.30,{bus:music,wait:win?.5:1.1,wild:0});music.knob.to(1,.05)
   }else if(page==='map'||screen==='map')play('page',.30,{bus:ui})
   screen=page
  }
  if(page==='end'&&!s.demo&&!(s.after>0)&&!next.stamped){next.stamped=1;(s.honors||[]).forEach((h,i)=>play('token',.42,{bus:ui,wait:honorStamp+i*honorGap,rate:1-.06*i,wild:.02}));(s.orders||[]).filter(o=>o.have>o.was).forEach((o,i)=>o.fresh&&play('token',.36,{bus:ui,wait:1.5+i*.16,rate:.86,wild:.02}))}
  const menu=page==='front'||page==='crew'||page==='help'&&helpPage==='front',over=page==='end'||page==='review'
  if(live)world.knob.to(1,.05);else if(!over)world.knob.to(0,.02)
  air.knob.to(live?1:menu?1.2:over?.8:0,live||menu?.2:.05);music.knob.to(live||menu||over?1:0,.06)
  if(menu)ring('drone','drone',music,.32,1);if(live||menu||over)valley(s,t,live&&s.time-t.hurt<6)
  if(live){
   if(!car||car.tank!==t)car=fresh(t,!car&&s.time<1&&!s.demo?(play('start',.21,{bus:bed,wild:.02}),1):0)
   const age=clock-car.born,on=t.hp<=0?0:car.start?max(soft(2.7,4.3,age),soft(1.5,5,abs(t.v))):soft(0,.4,age)
   events(s,t);engine(s,t,dt,on);others(s,t);supply(s,t);around(s,t);stream(s,t)
  }
  origin=page;sweep()
 }
 // Гром после молнии: q куда ударило, far 0 рядом … 1 за холмами. Зовёт scene.js
 function thunder(q,far){if(!ctx||!ready||ctx.state!=='running')return;const near=(1-far)**2;play('thunder',.13+.40*near,{bus:air,wait:.18+far*3.4,pan:.65*sin(atan2(cos(q),-sin(q))-look),lp:420+9500*near,rate:any(.88,1.06),wild:0})}
 // Осветительная ракета ушла вверх: q сторона, d метров до пуска. Щелчок зажигания уже в записи. Зовёт scene.js
 function flare(q,d){if(ctx&&ready&&ctx.state==='running')play('rocket',.62/(1+(d/95)**1.2),{bus:air,wait:d/340,pan:.75*sin(q-look),lp:max(1400,9500/(1+d/90)),wild:.05})}
 // Забор, стог или столб под гусеницей. Зовёт landscape.js. Когда ломается много подряд, каждый следующий тише и реже
 const rubble={n:0,at:0}
 function crunch(o,t){
  if(!ctx||!ready||!S)return;const now=ctx.currentTime,gap=now-rubble.at;rubble.n*=Math.exp(-gap/.8);if(gap<.13+.05*min(4,rubble.n))return
  me=t;const p=place(o,16),k=o.kind,g=p.g/(1+rubble.n*.45);rubble.n++;rubble.at=now
  if(/hay|bale|bags|bed/.test(k))play('soft',g*.50,p);else if(/pole/.test(k)){play('pole',p.g*.62,p);if(o.wires)play('wire',p.g*.30,{...p,wait:p.wait+.16})}
  else if(/drum|barrel|pump|tank|trough|can|plough|harrow|sign|boiler|pipe/.test(k))play('tin',g*.5,{...p,wild:.2});else play('wood',g*(/stump|bench/.test(k)?.34:.52),{...p,wild:.2})
 }
 window.addEventListener('click',e=>{if(e.target.closest?.('button,[data-entry]'))play('click',.34,{bus:ui})},true)
 return {unlock,frame,crunch,thunder,flare,play,bank,get ctx(){return ctx},get on(){return ready},get voices(){return voices},get rings(){return rings},get car(){return car},get last(){return lim}}
})()
function unlockAudio(){Sound.unlock()}
function soundFrame(s,t,yaw,playing){Sound.frame(s,t,yaw,playing)}
// Записи весят 2,5 МБ и нужны только после первого нажатия, поэтому едут последними: сначала меню, потом модели, потом звук. В index.html они помечены type="later"
window.addEventListener('rubezh:ready',()=>Gfx.whenArt(()=>{const q=document.querySelector('script[type=later]');if(q){const s=document.createElement('script');s.src=q.src;document.body.append(s)}}),{once:true})
