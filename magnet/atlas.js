'use strict';
// Each offshore chart has two survey sites, its own pair of relics and a field assignment.
const charts=[
  ['Атолл',650,850,'Колокол','Фрегат','Ракушка',0,'#2ba5c4','#fff4ba','#19d5bc','#0d506e',3],
  ['Кальдера',1050,1300,'Бур','Реактор','Обсидиан',1,'#812f59','#ff934b','#dc643c','#4f1b3c',0],
  ['Фьорд',1600,2000,'Гироскоп','Ледокол','Руна',2,'#4167ae','#b9ffef','#4ed0f0','#182754',1],
  ['Мираж',2400,2900,'Амфора','Саркофаг','Скарабей',3,'#e07174','#ffe693','#18988f','#282554',2],
  ['Шторм',3400,4000,'Турбина','Дирижабль','Искра',4,'#293764','#9dabbf','#4590ac','#131535',3],
  ['Лагуна',4600,5300,'Лира','Храм','Жемчуг',5,'#b65595','#ffd9b1','#3fd1ba','#4b2853',0],
  ['Разлом',6000,6700,'Модуль','Ретроробот','Плазма',6,'#221e53','#a087fe','#865efa','#1b1345',1],
  ['Полюс',7500,8400,'Спутник','Обсерватория','Призма',7,'#102450','#52e2b4','#319ab2','#131b4d',2],
  ['Хадал',9600,11000,'Маяк','Ковчег','Сингулярность',8,'#180d45','#d05292','#7455bc','#170b32',3]
];
const chart=z=>charts[z-3];
const lastBand=z=>z<3?[2,4,7][z]:9+2*(z-3);
const siteOf=n=>n===8?7:n>8?n-1:n;
const firstSite=z=>lastBand(z)-1;
const priceFactor=[1,3,10,17,22,28,35,43,52,62,74,90];
const passage=[0,4900,114000,160000,285000,370000,490000,620000,820000,1060000,1390000,1750000];
for(let i=0;i<charts.length;i++){
  const a=charts[i];
  depths.push(a[1],a[2]);giants.push(a[3],a[4]);
  tonnes.push(18000+i*6000,21000+i*6000);
  prizes.push(38000+i*9000,50000+i*10000)
}
function profile(){
  return {charted:Array(12).fill(0),laps:0,lapScore:0,xp:0,surveys:Array(12).fill(0),surge:Array(12).fill(0),lab:0,logDay:0,dayProgress:0,dayTaken:false}
}
const levelStart=n=>50*n+5*n*n;
const captainLevel=()=>1+Math.floor((Math.sqrt(2500+20*save.xp)-50)/10);
const researchCost=()=>Math.min(1e9,Math.round(10000*(1+save.lab)**1.4));
const researchBonus=()=>save.lab/(24+save.lab)*.5;
const taskNames=['Подними технику','Собери светящиеся вещи','Пройди золотые кольца','Обойди опасности'];
const surveyNeed=z=>[30,22,19,25][chart(z)[11]]+2*(z-3);
const labPrice=z=>Math.round(passage[z]*.72);
const secondGoal=z=>10+z;
const specialist=z=>[L('Глубокие уловы с золотым кольцом'),L('Глубокие уловы без столкновений'),L('Глубокие уловы с двумя находками')][(z-3)%3];
function surveyDone(z){
  return save.surveys[z]>=surveyNeed(z)&&save.charted[z]>=secondGoal(z)&&save.rescued.includes(lastBand(z)+1)
}
function permit(i){
  if(i<3)return '';
  if(i===3)return save.total>=1000000?'':L('Заработай миллион за всё время');
  return surveyDone(i-1)?'':L('Заверши экспедицию «')+zones[i-1]+'»'
}
function resetDay(){
  if(save.logDay!==day()){save.logDay=day();save.dayProgress=0;save.dayTaken=false}
}
function nextRun(){
  const z=3+(save.laps*5+2)%9,i=save.laps%4,goal=24+Math.min(50,save.laps*2);
  return {z,i,goal}
}
function longVoyage(){
  if(!surveyDone(11))return '';
  const {z,i,goal}=nextRun();
  return L('<div class="note"><b>Океанская лига • рейс ')+(save.laps+1)+'</b><p>'+zones[z]+' • '+taskNames[i]+' '+save.lapScore+'/'+goal+'</p>'+
    (save.lapScore>=goal?btn('lapReward',L('Забрать кейс и 500 опыта'),true):
    save.zone!==z?btn('zone'+z,L('Отплыть'),true,!!save.race||mode!=='aim'):L('<small>Награда — легендарный кейс и 500 опыта.</small>'))+'</div>'
}
function logHaul(num,tech,rare){
  const before=captainLevel(),z=save.zone;
  const results=[tech,rare,pings,skips];
  const gained=4+num*2+rare*3+skips+pings*2+(hooked?20:0)+(deep?4:0);
  save.xp+=gained;
  const lap=nextRun();
  if(z===lap.z&&surveyDone(11))save.lapScore=Math.min(lap.goal,save.lapScore+results[lap.i]);
  if(z>=3&&!save.secret){
    save.surveys[z]+=results[chart(z)[11]];
    if(deep&&[pings>=1,threats.every(o=>!o.hit),num>=2][(z-3)%3])save.charted[z]++
  }
  resetDay();
  save.dayProgress+=results[day()%2];
  return captainLevel()>before?L('Капитан • ур. ')+captainLevel()+'!':'+'+gained+L(' опыта')
}
function captainHUD(){
  const n=captainLevel(),z=save.zone;
  const lap=nextRun(),ready=surveyDone(11)?save.lapScore>=lap.goal:z>=3&&surveyDone(z)&&z===save.open;
  $('rankText').textContent=L('★ Ур. ')+n+(ready?' ✓':'');
  $('rank').classList.toggle('ready',ready);
  const trail=$('trail');
  trail.hidden=z<3;
  if(z>=3){
    const first=save.surveys[z],second=save.charted[z];
    trail.textContent=surveyDone(11)?L('Лига • ')+zones[lap.z]+' '+save.lapScore+'/'+lap.goal:
      first<surveyNeed(z)?taskNames[chart(z)[11]]+' '+first+'/'+surveyNeed(z):
      second<secondGoal(z)?[L('Кольцо'),L('Без удара'),L('Две находки')][(z-3)%3]+' • '+second+'/'+secondGoal(z):
      !surveyDone(z)?giants[lastBand(z)+1]+' • '+fmt(depths[lastBand(z)])+L(' м'):L('Экспедиция пройдена ✓')
  }
  $('rankBar').style.width=((save.xp-levelStart(n-1))/(levelStart(n)-levelStart(n-1))*100)+'%';
  $('rank').title=z<3?L('Капитан и экспедиции'):taskNames[chart(z)[11]]+' • '+save.surveys[z]+'/'+surveyNeed(z)
}
function currentMission(z){
  const w=lastBand(z)+1;
  return '<div class="note"><b>'+zones[z]+L(' • Экспедиция</b><p>')+taskNames[chart(z)[11]]+' • '+Math.min(save.surveys[z],surveyNeed(z))+'/'+surveyNeed(z)+'<br>'+specialist(z)+' • '+Math.min(save.charted[z],secondGoal(z))+'/'+secondGoal(z)+'<br>'+giants[w]+' • '+(save.rescued.includes(w)?L('поднят'):wreckDepth(w)+L(' м'))+'</p>'+
    (surveyDone(z)?(z===zones.length-1?L('Все маршруты пройдены. Уровень капитана и исследования продолжаются.'):L('Путь дальше открыт!')):!save.surge[z]?L('Открой вторую точку в мастерской.'):L('Выбери ')+depths[lastBand(z)]+L(' м у якоря для поиска груза.'))+'</div>'
}
function captainMenu(){
  resetDay();const n=captainLevel(),z=save.zone,cost=researchCost();
  let next=save.open+1;
  const top=next===zones.length?L('Атлас открыт полностью'):zones[next]+' • '+(permit(next)||coin(fee[next]));
  dialog(L('Капитан • уровень ')+n,
    L('<p>Опыт ')+fmt(save.xp)+' / '+fmt(levelStart(n))+L(' • опыт за каждый успешный улов</p>')+
    '<div class="sub">'+btn('map',L('Карта мира'),true)+btn('shop',L('Мастерская'))+'</div>'+
    longVoyage()+(z>=3?currentMission(z):L('<p class="note">Заработано ')+coin(save.total)+L('<br>Первый миллион открывает путь в океан.</p>'))+
    L('<p>Дальше • ')+top+'</p>'+
    L('<div class="card"><div>Задание дня<br><small>')+taskNames[day()%2]+' • '+Math.min(12,save.dayProgress)+L('/12<br>Награда — 2 редких кейса</small></div>')+btn('dayClaim',save.dayTaken?L('Готово'):L('Забрать'),true,save.dayTaken||save.dayProgress<12)+'</div>'+
    L('<div class="card"><div>Лаборатория • ')+save.lab+L('<br><small>Цена находок +')+(researchBonus()*100).toFixed(1)+L('%<br>Следующий проект с ур. ')+(save.lab+2)+'</small></div>'+btn('research',coin(cost),true,n<save.lab+2||save.money<cost)+'</div>'+
    L('<p>За каждый уровень можно оплатить одно исследование. Опыт и исследования не сбрасываются.</p>'))
}
function atlasAction(a){
  const z=save.zone;
  if(a==='lapReward'){
    if(surveyDone(11)&&save.lapScore>=nextRun().goal){
      save.laps++;save.lapScore=0;save.xp+=500;save.safes[2]++;chime()
    }
  }else if(a==='dayClaim'){
    resetDay();if(!save.dayTaken&&save.dayProgress>=12){save.dayTaken=true;save.safes[1]+=2;chime()}
  }else if(a==='research'){
    if(captainLevel()>=save.lab+2&&save.money>=researchCost()){save.money-=researchCost();save.lab++;chime()}
  }else if(a==='surveyKit'){
    if(kitReady()){
      save.money-=labPrice(z);save.surge[z]=1;save.band=lastBand(z);refill();persist();hud();chime();shop()
    }
    return true
  }else if(a!=='captain')return false;
  persist();hud();captainMenu();return true
}
function oceanKit(){
  const z=save.zone;
  if(z<3)return '';
  return L('<div class="card"><div>Океанский модуль<br><small>')+depths[maxBand()]+L(' м • ')+fmt(force())+L(' кг')+(save.surge[z]?'':L('<br>Дальше • ')+depths[lastBand(z)]+L(' м'))+'</small></div>'+btn('surveyKit',save.surge[z]?L('Макс.'):coin(labPrice(z)),true,save.surge[z]||save.money<labPrice(z)||mode!=='aim')+'</div>'
}
function chartRow(name,i){
  const open=save.open>=i,here=!save.secret&&save.zone===i,lock=open?'':permit(i);
  const desc=lock||(L('До ')+fmt(depths[lastBand(i)])+L(' м • ')+save.seen.slice(i*12,i*12+12).filter(Boolean).length+'/12');
  return '<div class="card"><div>'+name+'<br><small>'+desc+(!open&&!lock&&i===save.open+1&&allowBreak()?L('<br>Реклама при переходе'):'')+'</small></div>'+
    btn('zone'+i,here?L('Ты здесь'):open?L('Отплыть'):coin(fee[i]),!here,here||!!save.race||mode!=='aim'||!open&&(!!lock||i!==save.open+1||save.money<fee[i]))+'</div>'
}
function changeZone(i){
  if(mode!=='aim'||save.race||i>save.open+1||!zones[i])return;
  const showBreak=i>save.open&&allowBreak();
  if(i>save.open){if(save.money<fee[i]||permit(i))return;save.money-=fee[i];save.open=i;track('area_unlocked',i+1)}
  save.secret=false;save.zone=i;
  if(i>=3){save.band=maxBand();save.deepMode=true}
  else save.band=Math.min(save.band,maxBand())||Math.min(1,maxBand());
  checkPages();persist();background();refill(true);
  function arrive(){
    if(i>=3){hud();captainMenu()}else closeMenu();
    message(zones[i]+L(' • цена ×')+multiplier[i]);chime()
  }
  if(showBreak)showAd('fullscreen',arrive);else arrive()
}

function horizon(z,rand){
  const n=z-3;
  for(let k=0;k<4;k++)at([.1,.24,.81,.94][k]*W,Y,S*(.45+rand()*.45),0,()=>{
    const rock='#173152',shade='#27536a';
    if(n===0||n===5){
      oval(0,0,66,15,shade);
      line([-7,-9,7,-66],rock,6);
      for(let j=0;j<7;j++)at(7,-66,1,j*.85,()=>poly([0,0,15,-9,39,-5,18,-2],rock));
      if(n===5)for(let i=0;i<5;i++)oval(12*i,-14,2,2,gold)
    }else if(n===1){
      poly([-90,0,-12,-75,14,-75,80,0],rock);line([-12,-74,14,-74,0,-61,18,-34],red,6);
      for(let j=0;j<8;j++)oval(rand()*24-12,-85-j*7,9+j,10,'#602a4d66')
    }else if(n===2||n===7){
      poly([-72,0,0,-103,62,0],shade);poly([-38,-51,0,-103,31,-50,0,-69,-14,-48],'#ddfaff');
      if(n===7)for(let j=0;j<14;j++)line([-80+j*9,-96+sin(j)*12,-51+j*9,-160],'#56ffd436',10)
    }else if(n===3){
      poly([-70,0,0,-82,70,0],'#733c52');poly([-37,0,0,-82,70,0],'#e09a47')
    }else if(n===4){
      line([0,0,0,-80],rock,6);
      for(let j=0;j<3;j++)at(0,-80,1,j*TAU/3+.4,()=>poly([0,0,14,-5,50,0],cream))
    }else{
      for(let i=0;i<6;i++){
        const h=35+rand()*75;
        poly([-50+i*15,0,-40+i*15,-h,-31+i*15,0],rock);
        oval(-40+i*15,-h+6,2,2,n===6?aqua:'#ff6eab')
      }
    }
  })
}
function oceanRelic(n){
  const a=chart(Math.floor(n/12)),color=a[9];
  oval(0,0,18,18,ink,gold,2);
  if(a[6]===0||a[6]===5){for(let j=-3;j<=3;j++)line([0,11,13*sin(j*.46),-14*cos(j*.46)],cream,3);oval(0,2,6,6,aqua)}
  else if(a[6]===4||a[6]===2)poly([5,-15,-9,2,0,2,-5,15,10,-4,2,-4],gold,cream);
  else if(a[6]===3){oval(0,0,7,12,color,gold);line([0,-11,0,11],ink);line([-13,-8,13,-8],gold)}
  else if(a[6]===7||a[6]===1)poly([0,-14,10,0,0,14,-10,0],color,cream);
  else{oval(0,0,10,10,color,aqua);oval(0,0,6,6,ink);oval(0,0,16,3,'#ffffff44',cream)}
}
function oceanWreck(n){
  const i=n-9,hue=charts[Math.floor(i/2)][9];
  switch(i){
    case 0:case 6:case 16:
      oval(0,0,22,25,hue,ink,3);box(-12,-34,24,12,4,gold,ink);
      box(-29,13,58,9,3,gold,ink);line([-20,-6,20,-6],cream,4);
      if(!i)oval(0,23,7,7,iron,ink);
      if(i===6)for(let s of [-1,1])oval(22*s,-6,9,13,'#fff2bf88',gold,4);
      if(i===16)box(-15,-29,30,17,2,cream,red,4);break;
    case 1:case 5:case 17:
      poly([-52,-7,54,-7,29,20,-34,20],hue,ink,3);
      box(-27,-24,52,16,3,cream,ink);line([-5,-24,-5,-43],iron,4);
      for(let j=-2;j<=2;j++)oval(j*12,4,4,4,ink,gold);
      if(i===1)poly([0,-42,27,-26,0,-26],cream);
      if(i===17)oval(0,-25,17,12,aqua,ink);break;
    case 2:case 3:case 12:
      box(-25,-26,50,45,6,hue,ink,4);for(let j=-1;j<2;j++)box(j*16-4,-20,8,36,3,ink);
      if(i===2)poly([-20,17,18,17,0,37],iron,ink);
      else oval(0,0,13,13,i===3?red:aqua,cream,4);break;
    case 4:case 8:case 10:
      oval(0,0,29,29,ink,gold,5);
      if(i===10){for(let j=-2;j<=2;j++)line([j*8,-20,j*8,20],gold,2);break}
      for(let j=0;j<6;j++){c.rotate(TAU/6);poly([0,0,8,-24,0,-27],hue)}
      oval(0,0,8,8,iron,cream);break;
    case 7:case 11:case 15:
      for(let j=-1;j<=1;j++)box(j*22-6,-15,12,35,3,cream,ink);
      box(-38,16,76,8,2,gold,ink);
      if(i===15)oval(0,-18,28,21,hue,ink,4);
      else poly([-40,-13,0,-37,40,-13],hue,ink,4);
      oval(0,-21,6,6,aqua,ink);break;
    case 9:oval(0,-7,48,21,hue,ink,3);box(-16,14,32,12,3,iron,ink);line([-38,-7,38,-7],cream,3);break;
    case 13:item(11,0,0,1.9);break;
    case 14:for(let s of [-1,1])box(s*33-16,-11,32,22,3,'#3977bd',cream);box(-14,-18,28,36,4,iron,ink);oval(0,-9,8,8,aqua,ink)
  }
}

function showOpening(total,count,low,high,tier){
  const color=cases[tier].color;
  // The roll is saved before the animation. Replaying a frame cannot pay twice.
  dialog(count===1?cases[tier].name+L(' кейс'):L('Открываем кейсы ×')+count,
    '<div class="opening" style="--shine:'+color+'"><div class="rays"></div><div class="lockbox"><i></i><b>★</b></div>'+
    '<div class="coinRain">'+Array.from({length:15},(_,i)=>'<i style="--a:'+(i*24)+'deg;--r:'+(60+i%5*13)+'px"></i>').join('')+'</div></div>'+
    L('<div class="center"><small>Возможная сумма • ')+fmt(low)+' – '+fmt(high)+'</small><h2 id="rolling" aria-live="polite">?</h2>'+
    '<div class="odds"><i id="pin"></i></div>'+btn('skipRoll',L('Показать сразу'))+'</div>');
  const pin=$('pin'),number=$('rolling'),skip=$('panel').querySelector('[data-action="skipRoll"]');
  let elapsed=0,previous=performance.now(),done=false,lastTone=-1;
  function show(){
    if(done||!pin.isConnected)return;
    done=true;pin.style.left=100*(total-low)/(high-low)+'%';number.textContent='+'+coin(total);
    $('panel').querySelector('.opening').classList.add('paid');
    skip.textContent=L('К кейсам');skip.onclick=()=>caseMenu(L('Открыто: ')+count+' • +'+coin(total));chime()
  }
  skip.onclick=show;
  function animate(now){
    if(done||!pin.isConnected)return;
    if(!blurred&&!platformPause&&!document.hidden)elapsed+=Math.min(80,now-previous);
    previous=now;
    let u=Math.min(1,elapsed/1750);
    if(u===1){show();return}
    const wave=.5-.5*Math.cos((1-(1-u)**1.6)*Math.PI*5);
    const blend=Math.max(0,(u-.72)/.28);
    let pos=wave*(1-blend)+blend*(total-low)/(high-low);
    pin.style.left=(pos*100)+'%';
    number.textContent=coin(Math.round(low+pos*(high-low)));
    if(Math.floor(u*9)!==lastTone){lastTone=Math.floor(u*9);sound(270+lastTone*46,.065,'triangle')}
    requestAnimationFrame(animate)
  }
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)show();else requestAnimationFrame(animate)
}
