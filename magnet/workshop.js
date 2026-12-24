'use strict';
// Each entry pairs a price with the first chart that can supply this part.
// Existing levels are kept as purchased, including those from older builds.
const workshop={
 power:[L('Сила магнита'),[240,850,2800,8100,19500,42000,90000,170000,270000],[0,0,1,1,1,2,2,2,2],n=>fmt(loads[n])+L(' кг')],
 cable:[L('Трос и судно'),[320,1650,5200,15600,38000,89000,185000],[0,0,1,1,2,2,2],n=>depths[n]+L(' м')],
 cooling:[L('Перезарядка'),[400,2400,12500,46000,125000,390000,950000],[0,1,1,2,3,6,9],n=>recharge[n]+L(' с')],
 light:[L('Прожектор и защита'),[600,5500,27000],[0,1,2],n=>[L('Без защиты'),L('Щит от одного удара'),L('Распознаёт тайники'),L('Увеличенный луч')][n]],
 0:[L('Крепления'),[95,1400,17500,140000],[0,0,1,2],n=>(n+2)+L(' за раз')],
 1:[L('Радиус магнита'),[75,750,4500,21000,88000,240000],[0,0,1,2,2,4],n=>String(26+n*5)],
 2:[L('Лебёдка'),[120,950,6300,26000,112000,330000],[0,0,1,2,3,5],n=>(100+15*n)+'%'],
 3:[L('Переработка'),[350,2100,9800,32000,97000,310000,860000],[0,1,1,2,3,5,8],n=>fmt(processingRate(n))+L('/мин')],
 brake:[L('Тормоз барабана'),[8500,24000,68000,125000,220000,350000,580000,950000,1500000],[1,2,3,4,5,6,8,9,11],n=>'−'+n*4+'%',L('Натяжение растёт медленнее')],
 guide:[L('Наведение'),[10500,28000,64000,105000,175000,320000,560000,840000,1350000],[1,2,3,4,5,7,8,10,11],n=>'+'+n*8+'%',L('Ширина золотых колец')],
 plating:[L('Изоляция'),[18000,47000,87000,145000,230000,420000,690000,980000,1650000],[2,2,3,5,6,7,8,9,11],n=>'−'+n*6+'%',L('Длительность разряда и замедления')],
 motor:[L('Привод подъёма'),[21000,62000,118000,210000,340000,520000,830000,1280000,1900000],[2,3,4,5,6,7,8,10,11],n=>'+'+n*6+'%',L('Скорость автоматического подъёма')],
 assay:[L('Оценка редкостей'),[25000,66000,115000,185000,290000,480000,770000,1120000,1810000],[2,3,4,5,6,7,8,9,10],n=>'+'+n*5+'%',L('Цена редких и более ценных находок')]
};
const standard=['power','cable','cooling','light','0','1','2','3'];
const advanced=['brake','guide','plating','motor','assay'];
const processingRate=n=>n?Math.round(15*2.7**(n-1)):0;
const ringWidth=()=>.115*(1+.08*save.guide);
const interference=()=>1-.06*save.plating;
const priceAt=k=>workshop[k][1][partLevel(k)];
const partLevel=k=>Number.isInteger(+k)?save.levels[k]:save[k];
const rankGates=[1,4,8,13,18,23,28,34,40];
function partState(k){
  const [,prices,ports,,special]=workshop[k],n=partLevel(k),cost=prices[n],zone=ports[n];
  const rank=special?rankGates[n]:1;
  const hidden=save.zone>=3&&(k==='power'||k==='cable');
  const lock=[zone>save.open?L('Открой «')+zones[zone]+'»':'',cost&&rank>captainLevel()?L('Капитан • ур. ')+rank:''].filter(Boolean).join(' · ');
  return {n,cost,zone,rank,lock,hidden,can:!!cost&&!hidden&&!lock&&save.money>=cost&&mode==='aim'}
}
function buyPart(k){
  if(!Object.hasOwn(workshop,k))return false;
  const {cost,can}=partState(k);
  if(!can)return false;
  if(+k===3)accrue();
  save.money-=cost;
  if(Number.isInteger(+k))save.levels[k]++;else save[k]++;
  if(k==='cable'){if(!band())save.band=maxBand();refill()}
  return true
}
function partCard(k){
  const [name,prices,,stat,desc]=workshop[k];
  const {n,cost,hidden,can,lock}=partState(k);
  if(hidden)return '';
  const next=cost?(desc&&!n?'0%':stat(n))+' → '+stat(n+1):stat(n);
  const caption=k==='light'&&cost?stat(n+1):next;
  const action=Number.isInteger(+k)?'buy'+k:'gear-'+k;
  const extra=k==='cable'&&cost?hulls[n+1]:desc;
  return '<div class="card part '+(lock?'locked':'')+'"><div>'+name+' <b>'+n+'/'+prices.length+'</b>'+
    '<div class="ticks">'+prices.map((_,j)=>'<i class="'+(j<n?'filled':'')+'"></i>').join('')+'</div>'+
    (extra?'<small>'+extra+'<br></small>':'')+'<span>'+caption+'</span>'+
    (lock?'<small class="gate">'+lock+'</small>':'')+'</div>'+btn(action,cost?coin(cost):L('Макс.'),can,!can)+'</div>'
}
let workshopTab=0;
const readyIn=parts=>parts.some(k=>partState(k).can);
const kitReady=()=>save.zone>=3&&!save.surge[save.zone]&&save.money>=labPrice(save.zone)&&mode==='aim';
function shop(tab,keep=false){
  if(tab===undefined)tab=standard.every(k=>!partState(k).cost||partState(k).hidden)&&!kitReady()?1:0;
  const scrollY=keep?$('panel').scrollTop:0;
  workshopTab=tab;
  const parts=tab?advanced:standard;
  const label=(title,list,ready)=>title+(ready?' ↑':'')+'<br><small>'+list.reduce((sum,k)=>sum+partLevel(k),0)+' / '+list.reduce((sum,k)=>sum+workshop[k][1].length,0)+'</small>';
  const tabs='<div class="sub equipmentTabs">'+btn('parts0',label(L('Снаряжение'),standard,readyIn(standard)||kitReady()),!tab)+btn('parts1',label(L('Тюнинг'),advanced,readyIn(advanced)),!!tab)+'</div>';
  const header=tab?L('Капитан • ур. ')+captainLevel()+L(' · Тюнинг действует во всех акваториях'):
    (save.zone>=3?L('Океанское судно'):hulls[save.cable])+' • '+fmt(force())+L(' кг • трос ')+fmt(depths[save.zone>=3?maxBand():save.cable])+L(' м');
  dialog(L('Мастерская • ')+coin(save.money),tabs+'<small>'+header+'</small>'+
    (tab?'':oceanKit())+parts.map(partCard).join('')+
    '<div class="sub">'+btn('map',L('Карта мира'))+btn('captain',L('Капитан'))+'</div>');
  $('panel').scrollTop=scrollY
}
function workshopAction(a){
  if(a==='parts0'||a==='parts1'){shop(Number(a.slice(-1)));return true}
  if(!a.startsWith('gear-')&&!a.startsWith('buy'))return false;
  const k=a.startsWith('gear-')?a.slice(5):a.slice(3);
  if(buyPart(k)){persist();hud();chime();shop(workshopTab,true)}
  return true
}
