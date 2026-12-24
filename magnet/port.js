'use strict';

const missions=[
  ['Сделай первый заброс','Нашёл эту бутылку? Я капитан Левин. Мой корабль «Эхо» пропал с радаров. Ключ от журнала остался в красном авто.',()=>save.casts>0],
  ['Подними ретроавто на 28 м','Под водительским креслом — компас. Стрелка указывает прямо вниз.',()=>save.rescued.includes(0)],
  ['Опусти магнит до 55 м','Здесь я впервые услышал сигнал. Три коротких, один длинный. Кто-то ждал ответа.',()=>save.deepest>=55],
  ['Подними 10 редких вещей или лучше','На металле один и тот же знак. Я уже видел его на воротах порта.',()=>save.rareCount>=10],
  ['Открой Старый порт','В портовой книге моя подпись. Но дата стоит завтрашняя.',()=>save.open>=1],
  ['Сдай 3 заказа на базе','Портовый механик вспомнил, как ставил на «Эхо» необычный двигатель. Нужна схема из музея.',()=>save.jobs>=3],
  ['Помести находку в музей','Под светом витрины проступает чертёж. Двигатель работал на звуке.',()=>save.exhibits.length>0],
  ['Подними 4 крупных объекта','Четыре обломка образуют контур маяка. Его свет уходит в Бездну.',()=>save.rescued.length>=4],
  ['Достигни 315 м в Бездне','Сигнал громче. Это моё же сообщение, и оно идёт со станции на дне.',()=>save.deepest>=315],
  ['Подними станцию «Эхо» на 498 м','Последняя точка на карте. Под станцией есть проход в тайную бухту. Там бьётся Сердце моря.',()=>save.rescued.includes(7)]
];
function checkPages(){
  for(let i=0;i<missions.length;i++)if(!save.pages.includes(i)&&missions[i][2]())save.pages.push(i)
}
function journal(){
  checkPages();save.storyRead=save.pages.length;persist();hud();
  const next=missions.find((_,i)=>!save.pages.includes(i));
  let html=L('<div class="row"><b>Карта ')+save.pages.length+' / 10</b>'+btn('map',L('Карта глубин'))+'</div>';
  if(save.rescued.includes(8))html+=L('<p class="note">Сердце моря поднято. Левин ответил по радио. Маяк вывел «Эхо» из временной петли, а капитан вернулся домой.</p>');
  else if(!next)html+='<div class="center">'+btn('secret',L('Войти в тайник'),true,!!save.race||mode!=='aim')+'</div>';
  else html+=L('<p class="note">Следующий фрагмент<br><b>')+next[0]+'</b></p>';
  for(const i of [...save.pages].reverse())html+=L('<div class="card"><div><b>Лист ')+(i+1)+'</b><p>'+missions[i][1]+'</p></div></div>';
  dialog(L('Журнал Левина'),html)
}
function updatePort(){
  $('journal').textContent=(save.storyRead<save.pages.length?'✦ ':'⚑ ')+save.pages.length+'/10';
  refreshDepth();
  instruments()
}
let lastDepthState='';
function refreshDepth(){
  const wait=waitSeconds(),selected=band(),on=save.deepMode&&selected>0;
  const state=[wait,selected,on,mode,save.secret,save.boost,capacity()].join('-');
  if(state===lastDepthState)return;
  lastDepthState=state;
  const dive=$('dive');
  dive.setAttribute('aria-pressed',String(on));
  dive.title=on?L('Вернуться на 30 м'):L('Включить глубокие забросы');
  $('diveLabel').textContent=on?depths[selected]+L(' м'):L('30 м');
  $('diveTime').textContent=wait?wait+L(' с'):on?L('Вкл.'):selected?L('до ')+depths[selected]+L(' м'):L('Глубина');
  $('depthSwitch').classList.toggle('cooling',wait>0);
  $('depthSwitch').classList.toggle('enabled',on);
  if(mode==='aim')$('status').textContent=depths[selectedBand()]+L(' м • ×')+capacity()+(save.boost?L(' • Бонус ×2 (')+save.boost+')':'')
}
function instruments(){
  refreshDepth();
  const moving=mode!=='aim';
  $('ui').classList.toggle('descend',moving);
  const event=festival(),banner=$('festival');
  banner.hidden=event<0||moving;
  if(!banner.hidden)banner.textContent=eventNames[event]+' · '+Math.ceil(save.expires-save.clock)+L(' с');
  if(moving){
    const txt=Math.floor(my)+' / '+limit+L(' м')+(pings?' +'+15*pings+'%':'');
    if($('status').textContent!==txt)$('status').textContent=txt;
  }
  $('pull').hidden=!heavy;
  if(heavy){
    $('pull').querySelector('span').textContent=(strain>.73?L('ОТПУСТИ! '):manual?L('Натяжение '):L('Удерживай экран или пробел '))+Math.round(strain*100)+'%';
    $('pull').querySelector('i').style.left=strain*99+'%'
  }
}
function bindPort(){
  $('journal').onclick=()=>{if(active)journal()};
  $('chooseDepth').onclick=()=>{if(active&&mode==='aim')divePanel()};
  $('dive').onclick=()=>{
    if(!active||mode!=='aim')return;
    if(!maxBand())return divePanel();
    if(!band())save.band=maxBand();
    setBand(save.deepMode?0:band())
  }
}
function setBand(b){
  if(mode!=='aim'||!availableBand(b))return;
  save.deepMode=b>0;
  if(b)save.band=b;
  persist();closeMenu();sound(b?580:360);
  message(!b?L('Обычная рыбалка • 30 м'):waitSeconds()?L('Пока 30 м • через ')+waitSeconds()+L(' с — ')+depths[b]+L(' м'):L('Выбери добычу на ')+depths[b]+L(' м'),1.6)
}
function diveMenu(){
  return '<div class="sub">'+btn('divePanel',L('Поиск на глубине'),true,mode!=='aim')+btn('journal',L('Журнал'))+L('</div><p>12 акваторий • до 11 000 м. Первый модуль входит в цену перехода. Вне бухты у поверхности находки стоят 62% от базовой цены.</p>')
}
function divePanel(){
  const b=save.deepMode?band():0,n=wreckAt(b);
  let html=L('<p>Выбери глубину один раз, затем нажимай на добычу. Кнопка с якорем переключает выбранную глубину и 30 м.</p><div class="sub">');
  for(let i=0;i<=maxBand();i++)if(availableBand(i))html+=btn('band'+i,depths[i]+L(' м'),i===b);
  html+=L('</div><p>Перезарядка после спуска • ')+recharge[save.cooling]+L(' с. В это время доступно 30 м. Глубокий режим вернётся сам.</p>');
  if(!save.rescued.includes(n))html+='<div class="card"><div>'+giants[n]+'<br><small>'+tonnes[n]+L(' кг • ')+coin(prizes[n])+'</small></div>'+btn('wreck'+n,L('Осмотреть'))+'</div>';
  if(save.zone>=3&&!save.surge[save.zone])html+=L('<p>Вторая точка откроется после улучшения океанского модуля.</p>');else if(!save.secret&&maxBand()<7)html+='<p>'+(save.cable>maxBand()?L('Для дальнейшего спуска смени локацию.'):L('Улучши трос в мастерской, чтобы добраться до следующей глубины.'))+'</p>';
  dialog(L('Погружение'),html+'<div class="sub">'+btn('shop',L('Мастерская'))+btn('map',L('Локации'))+'</div>')
}
function wreckMenu(n){
  const can=force()>=tonnes[n];
  dialog(giants[n],'<div class="center"><h2>'+coin(prizes[n])+L('</h2><p>Глубина ')+wreckDepth(n)+L(' м • масса ')+tonnes[n]+L(' кг<br>Сила магнита ')+force()+L(' кг</p>')+
    (can?L('<p>Направь магнит на объект. При подъёме удерживай экран или пробел, отпускай до красной зоны.</p>')+btn('salvage'+n,L('Зацепить'),true):L('<p>Сначала улучши силу магнита до ')+tonnes[n]+L(' кг.</p>')+btn('shop',L('В мастерскую'),true))+'</div>')
}
function rescueMenu(error=false){
  dialog(L('Спасти улов?'), '<div class="center"><h2>'+coin(lost.value)+L('</h2><p>За просмотр рекламы получишь базовую стоимость груза без бонусов.')+(lost.w>=0?L(' Объект зачтётся как поднятый.'):'')+'</p>'+(error?L('<p>Видео недоступно или не досмотрено.</p>'):'')+btn('save-haul',L('▶ Смотреть рекламу'),true)+btn('close',L('Отказаться'))+'</div>')
}
function reveal(n,o,money){
  const title=n>=0?giants[n]:grades[o.grade]+L(' улов');
  dialog(title,'<div class="center">'+(n>=0?L('<h2>Груз поднят!</h2>'):icon(o.id,100)+'<h2 style="color:'+tint[o.grade]+'">'+itemName(o.id)+'</h2>')+
    (money?'<h2>+'+coin(money)+'</h2>':'')+(n<0&&save.stock.length?L('<p>Ценные находки ждут на базе. Выбери продажу, реставрацию или музей.</p>')+btn('museum',L('В музей'),true):'')+
    (n===8?L('<p>Левин вышел на связь! Последняя запись уже в журнале.</p>'):'')+btn('close',L('Дальше'))+'</div>')
}
const museumRate=()=>save.exhibits.reduce((n,x)=>n+x.rate,0);
function museum(note=''){
  const count=save.exhibits.length;
  const level=count>=10?L('Морской дворец'):count>=4?L('Галерея'):count?L('Выставочный зал'):L('Лодочный сарай');
  let html='<p>'+level+' • '+count+L(' эксп. • <b>+')+museumRate()+L(' в минуту</b></p>')+
    L('<small>Собирай доход на базе. Эпические и более редкие вещи попадают на склад. Если он полон, новые вещи продаются сразу.</small>');
  if(note)html+='<p class="note">'+note+'</p>';
  html+=L('<h3>Склад ')+save.stock.length+'/12</h3>';
  save.stock.forEach((v,i)=>{
    const fee=Math.ceil(v.value*.25),ready=v.ready&&Date.now()>=v.ready;
    html+='<div class="card">'+icon(v.id,45)+'<div><span style="color:'+tint[v.grade]+'">'+itemName(v.id)+' • '+grades[v.grade]+'</span><div class="sub">'+
      (v.ready?btn('sale-'+i,ready?L('Продать за ')+coin(v.value):L('Ремонт • ')+Math.ceil((v.ready-Date.now())/1000)+L(' с'),true,!ready):
      btn('sale-'+i,L('Продать за ')+coin(v.value))+btn('fix-'+i,L('Ремонт за ')+coin(fee),false,save.money<fee)+btn('show-'+i,L('В музей +')+Math.ceil(v.value/14)+L('/мин'),true,save.exhibits.some(e=>e.id===v.id)))+
      '</div></div></div>'
  });
  html+=L('<p>Ремонт занимает 30 секунд и удваивает цену. В музее можно выставить по одному экземпляру каждой вещи.</p><div class="grid center">');
  for(let v of save.exhibits)html+='<div>'+icon(v.id,52)+itemName(v.id)+'<br><b>+'+v.rate+L('/мин</b></div>');
  dialog(L('Музей • ')+coin(save.money),html+'</div><div class="sub">'+btn('museum',L('Обновить'))+btn('base',L('На базу'))+'</div>')
}
function dailyAmount(){return (100+50*Math.min(6,save.visits))*multiplier[save.open]}
const day=()=>Math.floor(Date.now()/86400000);
function portLinks(){
  return '<div class="sub">'+btn('museum',L('Музей (')+save.stock.length+')',!!save.stock.length)+btn('scores',L('Рекорды'))+btn('journal',L('Журнал'))+
    (save.lastVisit<day()?btn('daily',L('Подарок дня +')+coin(dailyAmount()),true):'')+'</div>'
}
let nextBoard=0,boardRows=null;
async function scores(send=false){
  dialog(L('Рекорды'),L('<div class="grid center"><div>Глубина<br><b>')+save.deepest+L(' м</b></div><div>Серия<br><b>×')+save.combo+L('</b></div><div>За улов<br><b>')+fmt(save.best)+L('</b></div></div><p>Опасностей пройдено: ')+save.escapes+L(' • крупных грузов: ')+save.rescued.length+L('/27</p><h3>Лучший улов</h3><div id="ranking"></div>'));
  const root=$('ranking');
  if(!sdk?.board){root.textContent=L('Общий рейтинг доступен на платформе при настроенной таблице.');return}
  root.textContent=L('Загрузка…');
  try{
    let can=await sdk.board.canSubmit();
    if(send&&can&&save.best){
      await sdk.board.submit(save.best);boardRows=null
    }
    if(!boardRows&&Date.now()>=nextBoard){
      nextBoard=Date.now()+16000;
      boardRows=await sdk.board.top()
    }
    root.textContent=send&&can?L('Результат отправлен. '):can?'':L('Отправка доступна авторизованным игрокам.');
    if(!boardRows)root.textContent+=L(' Обнови позже.');
    for(let row of boardRows||[]){
      const el=document.createElement('p');el.textContent=row.rank+'. '+(row.name||L('Игрок'))+' · '+fmt(row.score);root.append(el)
    }
    if(can&&!send&&save.best)root.insertAdjacentHTML('beforeend',btn('submit',L('Отправить рекорд'),true))
  }catch{root.textContent=L('Рейтинг сейчас недоступен. Личный рекорд сохранён.')}
}
function portAction(a){
  const n=Number(a.match(/\d+$/)?.[0]);
  if(a==='save-haul')reward(true);
  else if(a==='map')mapMenu();
  else if(a==='divePanel')divePanel();
  else if(a==='journal')journal();
  else if(a.startsWith('band'))setBand(n);
  else if(a.startsWith('wreck'))wreckMenu(n);
  else if(a.startsWith('salvage')&&force()>=tonnes[n]&&!save.rescued.includes(n)){
    closeMenu();startDrop(wreckX(n),undefined,siteOf(n),n)
  }
  else if(a==='secret'&&save.pages.length===10&&!save.race&&mode==='aim'){
    save.secret=true;save.deepMode=true;save.zone=2;save.band=7;refill(true);background();persist();closeMenu();divePanel()
  }else if(a==='museum')museum();
  else if(a==='daily'&&save.lastVisit<day()){
    credit(dailyAmount());save.lastVisit=day();save.visits++;persist();hud();chime();base(L('Подарок получен'))
  }else if(a==='scores'||a==='submit')scores(a==='submit');
  else if(/^(sale|fix|show)-/.test(a)){
    const i=Number(a.split('-')[1]),v=save.stock[i];
    if(!v)return true;
    if(a.startsWith('fix')){
      const fee=Math.ceil(v.value*.25);
      if(v.ready||save.money<fee)return true;
      save.money-=fee;v.value*=2;v.ready=Date.now()+30000
    }else{
      if(a.startsWith('show')){
        if(v.ready||save.exhibits.some(e=>e.id===v.id))return true;
        accrue();save.exhibits.push({id:v.id,rate:Math.ceil(v.value/14)})
      }else{
        if(v.ready>Date.now())return true;credit(v.value)
      }
      save.stock.splice(i,1)
    }
    checkPages();persist();hud();chime();museum()
  }else return false;
  return true
}
