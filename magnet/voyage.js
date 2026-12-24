'use strict';
// Depth is measured in metres. Only the last stretch of a dive is magnetic.
const depths=[30,60,100,150,230,320,420,500];
const hulls=['Шлюпка','Моторка','Катер','Буксир','Спасатель','Плавкран','Ледокол','Батискаф'];
const giants=['Ретроавто','Броневик','Вертолёт','Батискаф','Золотой идол','Галеон','Лунный зонд','Станция «Эхо»','Сердце моря'];
const tonnes=[80,180,360,750,1500,3000,6000,12000,15000];
const prizes=[470,950,1900,4500,9000,16000,35000,65000,95000];
const loads=[25,80,180,360,750,1500,3000,6000,12000,15000];
const grades=['Обычный','Необычный','Редкий','Эпический','Легендарный','Мифический'];
const tint=['#edfaff','#65ffac','#61c7ff','#d29cff','#ffb946','#ff617d'];
const valuation=[1,1.3,1.8,2.7,5,10];
const eventNames=['Золотая лихорадка','Груз за бортом','Акулья бухта','Сигнал со дна','Звездопад','Скупщик техники'];
const eventTips=['Больше сияющих находок','Контейнеры стоят втрое дороже','Обойди акулу • цена ×2','Найди маяк • цена ×5','Осколки метеоритов • цена ×4','Техника стоит втрое дороже'];
const isTech=id=>[1,2,7,8,11].includes(id%12);
const extra=()=>({
  cable:0,power:0,light:0,band:0,deepMode:false,cooling:0,lastDive:0,rescued:[],pages:[],secret:false,exhibits:[],stock:[],
  best:0,deepest:0,combo:0,escapes:0,lastVisit:0,visits:0,dives:0,curated:0,storyRead:0,
  clock:0,nextEvent:55,festival:-1,expires:0,eventCount:0,rareCount:0
});
let lost=null,sonar=[],pings=0;
let deep=false,limit=30,giant=-1,hooked=false,strain=0,heavy=false,manual=false,
  risk=0,slowUntil=0,threats=[],skips=0,shock=0,drag=0,shield=0,cut=false,
  depthReached=0,scroll=0,priorInput=false,latest='',specialHold=0,zoom=0;
const maxBand=()=>save.zone>=3?firstSite(save.zone)+save.surge[save.zone]:Math.min(save.cable,lastBand(save.zone));
const availableBand=b=>b===0||(b>0&&b<=maxBand()&&(save.secret?b===7:save.zone<3||b>=firstSite(save.zone)));
const band=()=>save.secret?7:Math.min(save.band,maxBand());
const recharge=[25,21,17,13,10,7,5,3];
const waitSeconds=()=>Math.max(0,Math.ceil((save.lastDive+recharge[save.cooling]*1000-Date.now())/1000));
const selectedBand=()=>save.deepMode&&waitSeconds()===0?band():0;
const shownBand=()=>mode==='aim'?selectedBand():depths.indexOf(limit);
const previewY=m=>screenY(m-depths[selectedBand()]+30);
const force=()=>save.zone>=3?tonnes[maxBand()+1]:loads[save.power];
const wreckAt=b=>save.secret&&b===7?8:b>=8?b+1:b;
const canLatch=w=>w>=0&&!save.rescued.includes(w)&&force()>=tonnes[w];
const reach=w=>Math.max(24,radius()+(w===4?15:30)*S);
const wreckX=b=>[.73,.26,.68,.38,.72,.28,.66,.28,.51][b]??(.24+(b*37%52)/100);
const wreckDepth=b=>depths[siteOf(b)]-2;
const mass=()=>hooked?tonnes[giant]:caught.reduce((a,o)=>a+o.kg,0);
const screenY=m=>Y+(m-scroll)*(H-Y)/40;
const depth=o=>o.y+sin(t*.9+o.x*6)*.27;
const surface=()=>!deep||limit===30;
const festival=()=>save.clock<save.expires?save.festival:-1;
function makeLoot(slot,x,y,b){
  const r=Math.random(),ev=festival();
  let grade=r<.005?5:r<.03?4:r<.10?3:r<.25?2:r<.5?1:0;
  let kind='',bonus=1;
  if(ev===0&&Math.random()<.33)grade=Math.max(2,grade);
  let i=grade===0?[0,1,6,7]:grade===1?[2,3,8,9]:grade===2?[4,9,10]:grade===3?[4,10,11]:[5,11];
  let id=save.zone*12+i[Math.floor(Math.random()*i.length)];
  if(!save.casts&&slot===1){id=9;grade=1}
  if(!save.casts&&slot===2){id=4;grade=2}
  if(!save.casts&&slot===0){id=0;grade=0}
  if(!save.casts&&slot===10){id=10;grade=3}
  if(ev===1&&slot%5===1){kind=L('Груз');bonus=3}
  if(ev===3&&slot%100===2){kind=L('Маяк');bonus=5}
  if(ev===4&&slot%4===0){kind=L('Метеорит');bonus=4}
  if(ev===5&&isTech(id))bonus=3;
  const kg=Math.ceil((2+grade*3+Math.random()*4)*(1+b*.8));
  return {slot,id,x,y,grade,kg,kind,bonus,b,hidden:!kind&&slot!==1&&slot!==0&&(!save.casts&&slot===2||Math.random()<.18),
    a:(Math.random()-.5)*.62,size:.9+Math.random()*.18}
}
function refill(reset=false){
  if(reset)loot=[];
  const cols=clamp(Math.round(W/(99*S)),4,10);
  const old=loot;loot=[];
  for(let b=0;b<=maxBand();b++){
    if(!availableBand(b))continue;
    for(let j=0;j<3;j++)for(let i=0;i<cols;i++){
      const slot=b*100+j*10+i,x=(i+.5+(.5-Math.random())*.34)/cols,
        y=depths[b]-[17,10,2][j]+(Math.random()-.5)*1.5;
      if(j===2&&!save.rescued.includes(wreckAt(b))&&Math.abs(x-wreckX(wreckAt(b)))*W<80*S)continue;
      let o=old.find(o=>o.slot===slot);
      if(!o)o=makeLoot(slot,x,y,b);
      else{o.x=x;o.y=y}
      loot.push(o)
    }
  }
}
function beginEvent(){
  save.festival=save.eventCount++%eventNames.length;save.expires=save.clock+35;save.nextEvent=save.clock+126;
  refill(true);message(eventNames[festival()]+' • '+eventTips[festival()],3.5);chime();persist()
}
function startDrop(x,y,b=0,w=-1){
  if(mode!=='aim'||!availableBand(b))return;
  if(b>0&&waitSeconds()){message(L('Погружение через ')+waitSeconds()+L(' с'));return}
  if(w!==-1&&(w!==wreckAt(b)||!canLatch(w)))return;
  lost=null;pings=0;sonar=[];
  if(b>=2)for(let k=1;k<=Math.min(3,b-1);k++)sonar.push({m:(depths[b]-24)*k/(Math.min(3,b-1)+1),x:.18+Math.random()*.64,done:false});
  deep=b>0;limit=depths[b];giant=w;hooked=heavy=manual=cut=false;
  strain=risk=skips=shock=drag=shield=depthReached=0;threats=[];
  focus=loot.find(o=>o.b===b&&Math.hypot((o.x-x)*W,previewY(depth(o))-y)<Math.max(25,24*S));
  if(focus)x=focus.x;
  target=aim=clamp(x,.035,.965);mode='move';until=0;
  if(deep)save.dives++;
  if(save.casts>=4||deep||festival()===2){
    let k=festival()===2?0:[[5,4,6,1],[1,3,4,0,6],[0,2,3,1,5,4,6]][Math.min(2,save.zone)][(save.casts+save.zone)%[4,5,7][Math.min(2,save.zone)]];
    const add=(type,m)=>threats.push({type,m,x:.23+Math.random()*.54,phase:Math.random()*6,done:false});
    add(k,limit-13);
    if(b>=3)add((k+2)%7,limit-5);
    if(save.zone>=3&&deep)add(chart(save.zone)[6]%7,limit-21)
  }
  hint();sound(180,.2,'triangle',0,460)
}
function cast(x,y){
  const b=selectedBand(),w=wreckAt(b);
  const onWreck=!save.rescued.includes(w)&&Math.abs(x-wreckX(w))*W<Math.max(28,48*S)&&Math.abs(y-previewY(wreckDepth(w)))<Math.max(20,26*S);
  if(onWreck&&!canLatch(w)){wreckMenu(w);return}
  if(onWreck)startDrop(wreckX(w),undefined,b,w);
  else startDrop(x,y,b)
}
// A large load replaces small scrap rather than being blocked by it.
function tryLatch(){
  const w=wreckAt(depths.indexOf(limit));
  if(!canLatch(w)||shock>0||Math.abs(mx-wreckX(w))*W>reach(w))return false;
  const dy=Math.abs(wreckDepth(w)-my)*(H-Y)/40;
  if(dy>Math.min(radius()+14*S,(H-Y)*.065))return false;
  loot.push(...caught);caught=[];focus=null;flash=[];
  giant=w;hooked=true;mx=wreckX(w);aim=mx;
  burst(mx*W,screenY(my),gold,18);lift();return true
}
function threatX(o){return clamp(o.x+.18*sin(t*(1.35+Math.max(0,save.zone-2)*.07)+o.phase),.06,.94)}
const hazardNames=['Акула','Осьминог','Скат','Мина','Течение','Водоросли','Краб'];
function hazards(dt){
  for(const o of threats){
    if(o.done)continue;
    const dx=Math.abs(threatX(o)-mx)*W,dy=o.m-my;
    if(dy < -1.6){o.done=true;skips++;continue}
    if(dy>2||dx>Math.max(21,29*S))continue;
    o.done=true;o.hit=true;burst(mx*W,screenY(my),red);sound(145,.26,'sawtooth',0,63);
    switch(o.type){
      case 0:case 3:
        if(!save.light||shield){fail(o.type?L('Мина сбила магнит'):L('Акула перекусила трос'));return}
        shield=1;message(L('Защита приняла удар'));break;
      case 1:drag=1.6*interference();message(L('Осьминог держит магнит!'));break;
      case 2:shock=interference();message(L('Разряд! Магнит отключён'));break;
      case 4:mx=aim=clamp(mx+(mx>.5?-.23:.23),.05,.95);focus=null;message(L('Течение снесло магнит'));break;
      case 5:drag=1.2*interference();message(L('Трос запутался в траве'));break;
      case 6:if(caught.length){caught.pop();message(L('Краб утащил находку'))}else{shock=.8*interference();message(L('Краб мешает захвату'))}break
    }
  }
}
function lift(){
  mode='up';sound(145,.28,'triangle',0,265);
  heavy=hooked||mass()>=force()*.8||caught.some(o=>o.grade>=4);
  manual=false;holding=false;keys.delete(' ');until=0;
  if(heavy)sound(210,.25,'sine',0,550)
}
function fail(reason){
  if(sdk?.rewarded&&(caught.length||hooked))lost={w:hooked?giant:-1,value:hooked?prizes[giant]:caught.reduce((a,v)=>a+worth(v),0)};
  cut=true;hooked=heavy=false;caught=[];mode='up';strain=0;
  message(reason+L(' • улов потерян'),3);sound(250,.45,'sawtooth',0,45)
}
function descend(dt){
  const remaining=limit-my;
  my=Math.min(remaining>24?limit-24:limit,my+dt*(remaining>24?Math.min(3200,limit*.36+15):10*speed())*(drag>0?.17:1));
  depthReached=Math.max(depthReached,my);
  for(const ring of sonar)if(!ring.done&&my>=ring.m){
    ring.done=true;
    if(Math.abs(ring.x-mx)<ringWidth()){pings++;burst(mx*W,screenY(my),gold);sound(580+pings*135,.2)}
  }
  hazards(dt);if(cut)return;
  if(tryLatch())return;
  if(giant>=0){
    if(my>=limit){lift();message(shock>0?L('Магнит отключён разрядом'):L('Промах! Держи магнит над грузом'),4)}
    return
  }
  if(caught.length>=capacity()){if(my>=limit)lift();return}
  if(focus&&Math.abs(mx-focus.x)*W>radius()+12*S)focus=null;
  if(shock<=0)for(let i=loot.length-1;i>=0;i--){
    let o=loot[i],dx=(o.x-mx)*W,dy=(depth(o)-my)*(H-Y)/40;
    if(depths[o.b]!==limit||Math.hypot(dx,dy)>Math.min(radius()+10*S, .135*(H-Y)))continue;
    if(focus&&o!==focus&&caught.length===capacity()-1)continue;
    
    if(mass()+o.kg>force()){
      if(o===focus||!caught.length){latest=L('Нужен магнит на ')+o.kg+L(' кг');if(!caught.length)message(latest,3)}
      continue
    }
    caught.push(...loot.splice(i,1));burst(o.x*W,screenY(depth(o)),tint[o.grade]);
    if(o===focus)focus=null;
    flash.push({x:o.x*W,y:screenY(depth(o)),life:.65,price:worth(o)});
    sound(460+caught.length*90,.12,'triangle',0,820);
    if(o.grade>=4){zoom=.75;chime()}
    if(caught.length===capacity()){
      if(!canLatch(wreckAt(o.b)))lift();
      break
    }
  }
  if(my>=limit)lift()
}
function ascend(dt){
  let velocity=cut?Math.max(limit*.95,45):Math.max(19*speed(),limit*.38)*(1+.06*save.motor);
  if(heavy){
    const pull=holding||keys.has(' ');
    if(pull)manual=true;
    const previous=strain;
    strain=clamp(strain+dt*(pull?(.53+.36*mass()/force())*(1-.04*save.brake):-.97),0,1);
    risk=Math.max(risk,strain);
    if(strain>.73&&previous<=.73)sound(730,.14,'square');
    if(strain>=1){fail(L('Трос оборвался'));return}
    velocity=pull?Math.max(10,limit*.34)*speed()*.85:0
  }
  my-=dt*velocity;
  if(my<=2)collect()
}
function tick(dt){
  zoom=Math.max(0,zoom-dt);if(zoom>0)dt*=.36;
  t+=dt;save.clock+=dt;drag-=dt;shock-=dt;
  if(mode==='aim'){
    if(save.clock>=save.nextEvent)beginEvent();
    else if(save.festival>=0&&festival()<0){save.festival=-1;refill(true)}
  }
  const horizontal=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'));
  if(horizontal)aim=clamp(aim+horizontal*dt*.55,.035,.965);
  if(mode==='move'){
    mx+=clamp(target-mx,-dt*1.35,dt*1.35);
    if(Math.abs(target-mx)<.002){mode='down';burst(mx*W,Y,aqua);sound(430,.17,'sine',0,90)}
  }else if(mode==='down'){
    mx+=clamp(aim-mx,-dt*.68,dt*.68);
    target=mx;descend(dt)
  }else if(mode==='up')ascend(dt);
  scroll=Math.max(0,my-12);
  for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=380*dt;p.life-=dt}
  particles=particles.filter(p=>p.life>0);flash=flash.filter(p=>(p.life-=dt)>0);hint();instruments()
}
function worth(o){return Math.round(price(o.id)*(o.b===0&&save.zone>=1?.62:1)*valuation[o.grade]*(1+Math.min(7,o.b)*.17+(o.b>7?.45:0))*o.bonus*(1+researchBonus())*(o.grade>=2?1+.05*save.assay:1))}
function collect(){
  mode='aim';aim=target=mx;my=2;save.casts++;if(save.casts===1)track("first_cast");scroll=0;
  save.deepest=Math.max(save.deepest,Math.round(depthReached));
  if(!caught.length&&!hooked){
    streak=0;if(!cut&&t>=until)message(L('Пусто! Попробуй навести магнит на находку'));
    scoreRace(0,0,0);finishCast();if(lost&&$('veil').hidden)rescueMenu();return
  }
  const full=caught.length===capacity()||hooked;
  streak=full?Math.min(streak+1,5):0;
  save.combo=Math.max(save.combo,streak);save.escapes+=skips;
  const bonus=(1+pings*.15+streak*.1+(caught.length>=3?.15:0)+skips*.1+(risk>.82?.25:0))*(save.boost?2:1)*(festival()===2?2:1);
  let money=0,tech=0,rare=0,best=null,boxed=false,foundCase=false;
  if(hooked){save.rescued.push(giant);money=prizes[giant]}
  for(const o of caught){
    save.seen[o.id]++;if(isTech(o.id))tech++;
    if(o.grade>=2){rare++;save.rareCount++}
    if(o.id%12===9){save.safes[caseTier()]++;foundCase=true}
    if(!best||worth(o)>worth(best))best=o;
    if(o.grade>=3&&save.stock.length<12){
      save.stock.push({id:o.id,grade:o.grade,value:Math.round(worth(o)*bonus)});boxed=true
    }else money+=Math.round(worth(o)*bonus)
  }
  if(save.boost)save.boost--;
  if(hooked)money=Math.round(money*bonus);
  credit(money);save.best=Math.max(save.best,money);
  const j=job();save.progress=Math.min(j.goal,save.progress+[caught.length+Number(hooked),+full,rare,tech][j.i]);
  let title=hooked?giants[giant]:best.kind||itemName(best.id);
  if(best?.hidden)title=L('Тайник • ')+title;
  if(best?.grade>=2)title='✦ '+title;
  if(boxed)title=L('Редкость на базе');
  else if(foundCase)title=L('Кейс на базе');
  const label=title+(money?'  +'+coin(money):'')+(streak?L('  • серия ')+streak:'');
  const xpNote=logHaul(caught.length,tech,rare);
  message(label+' • '+xpNote,2.2);burst(mx*W,Y,gold,24);chime();
  scoreRace(caught.length,tech,rare);
  const prize=hooked?giant:-1;
  finishCast();
  if($('veil').hidden&&(prize>=0||best?.grade>=4))reveal(prize,best,money);
  else if($('veil').hidden&&save.pages.length===1&&!save.storyRead)journal();
  checkWin()
}
function finishCast(){
  if(deep)save.lastDive=Date.now();
  heavy=hooked=deep=holding=false;giant=-1;focus=null;limit=30;caught=[];threats=[];strain=0;
  checkPages();refill();persist();hud()
}
