'use strict';
const zones=['Тихая бухта','Старый порт','Бездна',...charts.map(c=>c[0])];
const names=['Шестерня','Батарея','Смартфон','Ключ','Сундук','Корона','Якорь','Радио','Камера','Кейс','Часы','Робот'];
const specials={16:'Груз',17:'Кубок',22:'Компас',23:'Дрон',28:'Кристалл',29:'Трезубец',34:'Медальон',35:'Капсула'};
const itemName=id=>id>=36&&id%12===5?chart(Math.floor(id/12))[5]:specials[id]||names[id%12];
const prices=[14,23,37,48,105,240,18,30,42,65,125,170];
const multiplier=priceFactor, fee=passage;
const price=id=>prices[id%12]*multiplier[Math.floor(id/12)];
const fmt=n=>n.toLocaleString(numberLocale), coin=n=>'● '+fmt(n);
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const fresh=()=>({...extra(),...profile(),brake:0,guide:0,plating:0,motor:0,assay:0,money:0,total:0,zone:0,open:0,levels:[0,0,0,0],seen:Array(12*zones.length).fill(0),race:null,records:[0,0,0],paint:0,
  jobs:0,progress:0,casts:0,boost:0,mute:false,music:true,stamp:0,bank:0,bankTime:Date.now(),win:false,safes:[0,0,0]});
let save=fresh(),sdk,player,cloudTimer,ctx,ad=false,platformPause=false,active=false,started=false;
let blurred=false,lastAdTime=0;
let t=0,mx=.53,my=2,aim=.53,target=.53,mode='aim',loot=[],caught=[],particles=[],pointer=null;
let notice='',until=0,last=0,streak=0,holding=false,keys=new Set(),focus=null,flash=[];
const localKey='magnet.bay.v1'+(provider?.namespace||'');
let key=localKey;
function readLocal(){
  try{read(JSON.parse(localStorage.getItem(key)))}catch{}
}
function chooseProfile(current){
  const id=current.id;
  if(!id)return;
  key=localKey+'.'+id;
  save=fresh();
  readLocal();
  // Only the first profile can inherit a legacy, unscoped browser save.
  try{
    if(!localStorage.getItem(localKey+'.owner'))localStorage.setItem(localKey+'.owner',id);
    if(localStorage.getItem(localKey+'.owner')===id)read(JSON.parse(localStorage.getItem(localKey)))
  }catch{}
}
function read(data){
  if(!Number.isFinite(data?.stamp)||data.stamp<=save.stamp||!Array.isArray(data.seen)||
     ![36,12*zones.length].includes(data.seen.length)||!Array.isArray(data.levels)||data.levels.length!==4)return;
  const defaults=fresh(),candidate={...defaults,music:!data.mute,...data};
  if(!zones[candidate.zone]||!zones[candidate.open]||!Number.isInteger(candidate.zone)||!Number.isInteger(candidate.open))return;
  for(const [name,value] of Object.entries(defaults)){
    const field=candidate[name];
    if(Array.isArray(value)&&(!Array.isArray(field)||(name!=='seen'&&value.length&&value.length!==field.length)))candidate[name]=value;
    if(typeof value==='number'&&!Number.isFinite(field))candidate[name]=value
  }
  if(candidate.seen.length===36){candidate.seen=candidate.seen.concat(Array(108).fill(0));candidate.xp=Math.max(candidate.xp,candidate.casts*9)}
  save=candidate
}
function cloud(){
  clearTimeout(cloudTimer);cloudTimer=null;
  if(player)notifyPlatform(()=>player.write(JSON.parse(JSON.stringify(save))))
}
function persist(){
  save.stamp=Date.now();
  try{localStorage.setItem(key,JSON.stringify(save))}catch{}
  if(player&&!cloudTimer)cloudTimer=setTimeout(cloud,4000)
}
function sync(){
  const playing=started&&!blurred&&!document.hidden&&!platformPause&&!ad&&$('veil').hidden;
  if(playing!==active){
    active=playing;
    notifyPlatform(()=>sdk?.playing(active));
    if(!active){pointer=null;holding=false;keys.clear()}
  }
  if(ctx){
    mixScore();
    if(blurred||document.hidden||platformPause||ad||(save.mute&&!save.music)||$('panel').querySelector('[data-action="music"]')&&!$('veil').hidden)ctx.suspend().catch(()=>{});
    else if(ctx.state!=='running')ctx.resume().catch(()=>{})
  }
}
function audio(){
  const Audio=window.AudioContext||window.webkitAudioContext;
  if((!save.mute||save.music)&&!ctx&&Audio){
    try{ctx=new Audio();startScore();sync()}catch{ctx=null}
  }else if(ctx&&ctx.state!=='running')sync()
}
function sound(freq,dur=.1,type='sine',delay=0,to=freq){
  if(!ctx||blurred||save.mute||sdk?.muteEffects||ad||platformPause||document.hidden)return;
  const start=ctx.currentTime+delay,osc=ctx.createOscillator(),gain=ctx.createGain();
  osc.type=type;osc.frequency.setValueAtTime(freq,start);osc.frequency.exponentialRampToValueAtTime(to,start+dur);
  gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(type==='square'||type==='sawtooth'?.032:.078,start+.009);
  gain.gain.exponentialRampToValueAtTime(.0001,start+dur);
  osc.connect(gain);gain.connect(ctx.destination);osc.start(start);osc.stop(start+dur)
}
function chime(){[523,659,784,1046].forEach((f,i)=>sound(f,.24,'sine',i*.066))}
const capacity=()=>2+save.levels[0];
const radius=()=>Math.max(19,S*(26+save.levels[1]*5));
const speed=()=>1+save.levels[2]*.15;
function burst(x,y,color,n=12){
  for(let i=0;i<n;i++)particles.push({x,y,vx:Math.random()*180-90,vy:-Math.random()*190,r:Math.random()*3+1,life:.45+Math.random()*.25,color})
}
function message(text,seconds=2){
  notice=text;until=t+seconds;hint()
}
function hint(){
  const info=heavy||mode!=='aim'&&!cut?'':t<until?notice:mode==='aim'&&!save.secret?(save.casts===0?L('Нажми на добычу, чтобы забросить магнит'):save.casts===1?L('Веди магнит в стороны при спуске'):save.casts===2?L('Нажми на авто и узнай, как его поднять'):''):'';
  if($('hint').textContent!==info){$('hint').textContent=info;$('hint').hidden=!info}
}
function job(){
  let i=save.jobs%4,goal=[5,3,2,4][i]+Math.min(8,Math.floor(save.jobs/4));
  return {i,goal,desc:[L('Подними предметы'),L('Продай полные уловы'),L('Найди редкие вещи'),L('Подними технику')][i],
    pay:Math.floor([95,170,260,215][i]*(1+Math.floor(save.jobs/4)*.3))*multiplier[save.open]}
}
function credit(n){save.money+=n;save.total+=n}
function checkWin(){
  if(save.total>=1000000&&!save.win&&$('veil').hidden){
    save.win=true;track('first_million');persist();dialog(L('Открыт путь в океан'),'<div class="center">'+icon(5,84)+L('<h2>Первый миллион!</h2><p>Дальше — девять новых акваторий. Первая экспедиция ведёт на Атолл к затонувшему фрегату. Для выхода нужна открытая Бездна и ')+coin(fee[3])+'.</p>'+btn('map',L('Открыть карту'),true)+btn('close',L('К рыбалке'))+'</div>')
  }
}
function frame(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(active){tick(dt);playScore();draw()}
  requestAnimationFrame(frame)
}
function hud(){
  updatePort();captainHUD();
  const cash=$('cash'),compact=W<500&&save.money>=1000000;
  cash.textContent=compact?'● '+(save.money/1e6).toLocaleString(numberLocale,{maximumFractionDigits:2})+L(' млн'):coin(save.money);
  cash.title=coin(save.money);
  $('place').textContent=(save.secret?L('Тайник'):zones[save.zone])+' ▾';
  $('base').textContent=L('База')+(save.progress>=job().goal||save.safes.some(Boolean)||save.stock.length?' ●':'');
  $('shop').textContent=L('Улучшения')+(readyIn(standard)||readyIn(advanced)||kitReady()?' ↑':'');
  const race=save.race;
  $('task').textContent=race?raceText[race.z]+' '+race.score+'/'+goals[race.z]+' • '+race.left+L(' забр.'):job().desc+'   '+save.progress+'/'+job().goal;
  $('task').classList.toggle('ready',!!race||save.progress>=job().goal)
}
const paints=['#f45233','#17c897','#fa4ea8','#ffce32'];
const paintNames=['Коралл','Мята','Фуксия','Золото'];
const goals=[10,4,3],raceText=['Предметы','Техника','Сияющие'];
function raceMenu(){
  const z=save.zone%3,r=save.race;
  const rules=[L('Подними 10 любых предметов.'),L('Собери 4 единицы техники. Ищи батареи, смартфоны, радио, камеры и дроны.'),L('Поймай 3 сияющих предмета. Ищи золотое свечение.')];
  let html='<div class="center"><h3>'+zones[save.zone]+L(' • 6 забросов</h3><p>')+rules[z]+L('</p><p>Личный рекорд: ')+save.records[z]+L('<br>Приз — цвет катера «')+paintNames[z+1]+'»</p>'+
    (r?L('<h3>Счёт ')+r.score+'/'+goals[z]+L(' • осталось ')+r.left+'</h3>'+btn('close',L('Продолжить'),true)+btn('cancel',L('Завершить')):btn('race',L('Начать рейс'),true,mode!=='aim'))+
    L('<h3>Покраска катера</h3><small>Побеждай в рейсах на каждой локации</small><br>');
  for(let i=0;i<4;i++)html+=btn('paint'+i,'<span style="color:'+paints[i]+'">●</span> '+paintNames[i]+(save.paint===i?' ✓':''),false,i>0&&save.records[i-1]<goals[i-1]);
  dialog(L('Испытания'),html+'</div>')
}
function scoreRace(count,tech,rare){
  const r=save.race;if(!r)return;
  r.score+=[count,tech,rare][r.z];
  if(--r.left>0)return;
  const won=r.score>=goals[r.z],first=won&&save.records[r.z]<goals[r.z];
  save.records[r.z]=Math.max(r.score,save.records[r.z]);save.race=null;
  if(first)save.paint=r.z+1;
  dialog(won?L('Рейс удался!'):L('Рейс окончен'),'<div class="center"><h2>'+raceText[r.z]+': '+r.score+' / '+goals[r.z]+'</h2><p>'+(first?L('Открыта покраска «')+paintNames[save.paint]+'»':L('Личный рекорд: ')+save.records[r.z])+'</p>'+btn('race',L('Ещё рейс'),true)+btn('close',L('К рыбалке'))+'</div>')
}
const rate=()=>museumRate()+processingRate(save.levels[3]);
function accrue(){
  let now=Date.now();
  save.bank=Math.min(rate()*60,save.bank+rate()*clamp(now-save.bankTime,0,3600000)/60000);
  save.bankTime=now
}
function btn(action,title,primary=false,disabled=false){
  return '<button data-action="'+action+'" '+(primary?'class="primary" ':'')+(disabled?'disabled':'')+'>'+title+'</button>'
}
function dialog(title,html,close=true){
  
  $('panel').innerHTML='<header><h2>'+title+'</h2>'+(close?btn('close','✕'):'')+'</header>'+html;
  $('ui').inert=true;$('veil').hidden=false;$('panel').scrollTop=0;sync()
}
function closeMenu(){
  $('ui').inert=false;$('veil').hidden=true;hud();sync();checkWin()
}
function mapMenu(){
  dialog(L('Карта • ')+coin(save.money),diveMenu()+zones.map(chartRow).join('')+(save.race?L('<p>Сначала заверши рейс.</p>'):mode!=='aim'?L('<p>Заверши заброс перед отплытием.</p>'):'')+L('<div class="card"><div>Испытания<br><small>Новые цвета катера за 6 забросов</small></div>')+btn('trials',L('Рейсы'),true)+'</div>')
}
function book(z=save.zone){
  dialog(L('Коллекция • ')+save.seen.filter(Boolean).length+'/144','<div class="row">'+btn('book'+((z+zones.length-1)%zones.length),'◀')+'<b>'+zones[z]+'</b>'+btn('book'+((z+1)%zones.length),'▶')+L('</div><p>Указаны базовые цены до поправок на глубину и редкость.</p><div class="grid center">')+names.map((name,i)=>{
    const id=z*12+i,n=save.seen[id];
    return '<div>'+(n?icon(id,46)+itemName(id)+' ×'+n+'<br><b>'+coin(price(id))+'</b>':L('<h2 style="opacity:.45">?</h2><small>Не найдено</small>'))+'</div>'
  }).join('')+'</div>')
}
function base(info=''){
  accrue();
  const j=job(),r=rate(),ready=save.progress>=j.goal;
  dialog(L('База • ')+coin(save.money),caseCard()+portLinks()+L('<small>Заработано за всё время</small><h2>')+coin(save.total)+'</h2>'+btn('captain',L('Капитан • ур. ')+captainLevel(),true)+
    L('<div class="card"><div>Заказ №')+(save.jobs+1)+'<br><small>'+j.desc+' '+save.progress+'/'+j.goal+(j.i===3?L('<br>Батареи, телефоны, радио, камеры и роботы'):'')+'</small></div>'+btn('job','+'+coin(j.pay),ready,!ready)+'</div>'+
    L('<div class="card"><div>Доход базы<br><small>')+(r?'+'+r+L(' в минуту • склад на час'):L('Открой в мастерской'))+'</small></div>'+(r?btn('bank','+'+coin(Math.floor(save.bank)),save.bank>=1,save.bank<1):btn('shop',L('Улучшить')))+'</div>'+
    (save.boost?L('<p>Двойная цена • осталось уловов: ')+save.boost+'</p>':sdk?.rewarded?L('<div class="card"><div>Удвой цену трёх уловов<br><small>За просмотр рекламы</small></div>')+btn('ad',L('▶ Смотреть'),true)+'</div>':'')+
    (info?'<p>'+info+'</p>':'')+L('<div class="card"><div>Испытания<br><small>Выиграй покраску катера</small></div>')+btn('trials',L('Рейсы'))+L('</div><p>Полный трос даёт +10% за каждый успешный заброс подряд, до +50%.</p>'))
}
const cases=[
  {name:'Обычный',color:'#70ddff',low:250,high:500},
  {name:'Редкий',color:'#cd9cff',low:900,high:1900},
  {name:'Легендарный',color:'#ffd35e',low:3600,high:8500}
];
function caseTier(){
  const r=Math.random();
  return r<[.01,.07,.45][Math.min(2,save.zone)]?2:r<[.16,.65,.95][Math.min(2,save.zone)]?1:0
}
function caseCard(){
  const count=save.safes.reduce((a,b)=>a+b,0);
  return count?'<div class="card">'+icon(9,43)+L('<div>Кейсы ×')+count+L('<br><small>Монеты внутри</small></div>')+btn('cases',L('К кейсам'),true)+'</div>':''
}
function caseMenu(result=''){
  const count=save.safes.reduce((a,b)=>a+b,0);
  dialog(L('Кейсы • ')+coin(save.money),'<div class="center">'+(result?'<div class="payout">'+result+'</div>':L('<p>Нажми на кейс, чтобы получить монеты.</p>'))+'</div>'+
    cases.map(({name,color,low,high},i)=>'<button class="chest" data-action="unbox'+i+'" style="--tier:'+color+'" '+(save.safes[i]?'':'disabled')+'>'+
    icon(9+i*12,43)+'<span>'+name+'<br><small>'+fmt(low)+'–'+fmt(high)+L(' монет</small></span><b>×')+save.safes[i]+'</b></button>').join('')+
    '<div class="sub">'+btn('base',L('На базу'))+btn('unboxAll',L('Открыть все (')+count+')',true,!count)+'</div>')
}
function openCases(which){
  let total=0,num=0,min=0,max=0,tier=0;
  cases.forEach(({low,high},i)=>{
    const amount=which==='All'?save.safes[i]:Number(which)===i&&save.safes[i]?1:0;
    for(let k=0;k<amount;k++)total+=low+Math.floor(Math.random()*(high-low+1));
    if(amount)tier=i;min+=amount*low;max+=amount*high;
    num+=amount;save.safes[i]-=amount
  });
  if(!num)return;
  credit(total);persist();showOpening(total,num,min,max,tier)
}
function allowBreak(){
  return !!sdk?.fullscreen&&!ad&&t-lastAdTime>=240
}
function showAd(kind,end,grant){
  ad=true;lastAdTime=t;$('panel').inert=true;sync();
  let done=false,earned=false;
  function finish(){
    if(done)return;
    done=true;ad=false;$('panel').inert=false;lastAdTime=t;
    end(earned);sync()
  }
  const award=()=>{
    if(!earned&&!done){earned=true;grant();persist();track('reward_earned')}
  };
  try{sdk.showAd(kind,award).then(finish,finish)}catch{finish()}
}
function reward(rescue=false){
  if(!sdk?.rewarded||ad||(rescue?!lost:save.boost))return;
  showAd('rewarded',earned=>{
    hud();
    if(rescue){
      if(earned){lost=null;closeMenu();message(L('Улов спасён!'));chime()}
      else rescueMenu(true)
    }else base(earned?L('Бонус активирован!'):L('Видео не просмотрено. Попробуй позже.'))
  },()=>{
    if(rescue){credit(lost.value);if(lost.w>=0)save.rescued.push(lost.w);checkPages()}
    else save.boost=3
  })
}
function pause(){
  dialog(L('Пауза'),'<div class="center">'+btn('close',L('Продолжить'),true)+'</div><div class="sub">'+
    btn('sound',L('Эффекты ')+(save.mute?L('выкл.'):L('вкл.')))+btn('music',L('Музыка ')+(save.music?L('вкл.'):L('выкл.')))+'</div>'+
    L('<h3>Как ловить</h3><p>Нажми на находку и веди магнит в стороны. Коснись троса, чтобы начать подъём. С тяжёлым грузом тяни короткими нажатиями. Отпусти, когда шкала покраснеет, и снова тяни, когда натяжение спадёт.</p>')+
    L('<p>На клавиатуре управляй стрелками ← →. Пробел отвечает за заброс и подъём. Esc открывает паузу.</p>')+
    L('<h3>Куда дальше</h3><p>Усиль магнит до 80 кг и достань машину в бухте. Заглядывай в журнал с флажком. Стрелка у якоря выбирает глубину, якорь переключает режим.</p>')+
    L('<p>Нажми на название акватории для перехода. После миллиона и Бездны откроется путь к девяти экспедициям. Задания и награды ищи под звездой капитана.</p>'))
}
function act(action){
  if(ad||platformPause||action==='skipRoll')return;
  if(workshopAction(action)||atlasAction(action)||portAction(action))return;
  let i=Number(action.match(/\d+$/)?.[0]);
  if(action.startsWith('zone'))changeZone(i);
  else if(action.startsWith('book'))book(i);
  else if(action==='job'&&save.progress>=job().goal){
    credit(job().pay);save.jobs++;save.progress=0;checkPages();persist();hud();chime();base()
  }else if(action==='bank'){
    accrue();let n=Math.floor(save.bank);credit(n);save.bank-=n;persist();hud();if(n)chime();base()
  }else if(action==='sound'||action==='music'){
    if(action==='sound')save.mute=!save.mute;else save.music=!save.music;
    audio();persist();pause()
  }else if(action==='trials')raceMenu();
  else if(action==='race'&&mode==='aim'){
    save.race={z:save.zone%3,left:6,score:0};persist();closeMenu();message(raceText[save.zone%3]+L(' • цель ')+goals[save.zone%3])
  }else if(action==='cancel'){save.race=null;persist();closeMenu()}
  else if(action.startsWith('paint')){save.paint=i;persist();raceMenu()}
  else if(action==='cases')caseMenu();
  else if(action.startsWith('unbox'))openCases(action.slice(5));
  else if(action==='base')base();
  else if(action==='ad')reward();
  else if(action==='close')closeMenu();
  else if(action==='shop')shop()
}
function bind(){
  bindPort();$('trail').onclick=$('rank').onclick=()=>{if(active)captainMenu()};
  document.addEventListener('contextmenu',e=>e.preventDefault());
  document.addEventListener('pointerdown',()=>{if(blurred){blurred=false;sync()}audio()},{capture:true,passive:true});
  for(let [id,fn] of Object.entries({book,base,shop,task:()=>save.race?raceMenu():base(),place:mapMenu,pause})){
    $(id).onclick=()=>{if(active){sound(390,.065);fn()}}
  }
  $('panel').onclick=e=>{let b=e.target.closest('button');if(b&&!b.disabled)act(b.dataset.action)};
  $('veil').onpointerdown=e=>{if(e.target===$('veil')&&!ad)closeMenu()};
  canvas.onpointerdown=e=>{
    if(!active||pointer!==null||e.button!==0)return;
    pointer=e.pointerId;canvas.setPointerCapture(pointer);
    holding=true;priorInput=false;
    if(mode==='aim')cast((e.clientX-stageX)/W,e.clientY-stageY);
    else if(mode==='down'){aim=clamp((e.clientX-stageX)/W,.035,.965);priorInput=Math.abs(aim-mx)<.07;specialHold=t}
  };
  canvas.onpointermove=e=>{
    if(!active)return;
    if(pointer===e.pointerId&&Math.abs((e.clientX-stageX)/W-mx)>.035)priorInput=false;
    if(pointer===e.pointerId||(mode==='aim'||mode==='down')&&e.pointerType==='mouse')aim=clamp((e.clientX-stageX)/W,.035,.965)
  };
  canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>{
    if(e.pointerId===pointer){
      if(e.type==='pointerup'&&priorInput&&mode==='down'&&t-specialHold<.22)lift();
      pointer=null;holding=false;priorInput=false
    }
  };
  window.onkeydown=e=>{
    if(blurred||platformPause||document.hidden)return;
    if(e.key==='Escape'&&!ad&&!e.repeat){if(active)pause();else closeMenu();return}
    if(!active||!['ArrowLeft','ArrowRight',' '].includes(e.key))return;
    audio();e.preventDefault();keys.add(e.key);
    if(e.key===' '&&!e.repeat){if(mode==='aim')cast(aim);else if(mode==='down')lift()}
  };
  window.onkeyup=e=>keys.delete(e.key);
  window.onblur=()=>{blurred=true;sync()};
  window.onfocus=()=>{blurred=false;sync()};
  window.onresize=()=>{
    resize();
    if(mode==='aim')refill();
    
    draw()
  };
  document.addEventListener('visibilitychange',()=>{sync();if(document.hidden&&cloudTimer)cloud()});
  window.addEventListener('pagehide',()=>{if(cloudTimer)cloud()})
}
async function boot(){
  readLocal();
  let language=provider?.namespace?(/^ru\b/i.test(navigator.language)?'ru':'en'):new URLSearchParams(location.search).get('lang');
  if((language||navigator.language).toLowerCase().startsWith('en')){
    const loading=$('loading');
    loading.firstElementChild.textContent=english[loading.firstElementChild.textContent];
    loading.lastChild.data=english[loading.lastChild.data]
  }
  if(provider){
    try{
      sdk=await provider.connect();
      language=sdk.language;
      sdk.listen(paused=>{platformPause=paused;sync()},sync);
      const current=await sdk.profile();
      chooseProfile(current);
      const remote=await deadline(current.load(),3500);
      read(remote);player=current;
      if(save.stamp){
        try{localStorage.setItem(key,JSON.stringify(save))}catch{}
        if(save.stamp>(remote?.stamp||0))cloud()
      }
    }catch(err){console.warn('Using local save',err)}
  }
  localize(language);
  resize();checkPages();refill();hud();hint();draw();bind();
  $('loading').hidden=true;started=true;notifyPlatform(()=>sdk?.ready());sync();requestAnimationFrame(frame)
}
boot()
