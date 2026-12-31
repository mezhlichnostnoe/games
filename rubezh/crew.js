'use strict'
// Progress is cosmetic only. No permanent changes to combat stats.
const ranks = localized(()=>L.ranks.split(', '))
// Одна окраска на звание. Первая открывается после первого же боя, дальше шаг растёт. Обычный бой даёт около 90, задания дня вместе 135
const paintXP = [0,50,180,380,650,1000,1400,1850,2350,2950,3650,4450,5400,6600]
const crewRank = xp => paintXP.reduce((best,cost,i)=>xp>=cost?i:best,0)
let previewPaint=0, previewEra=0

function normalizeCrew(profile) {
  if (!Number.isSafeInteger(profile.xp) || profile.xp<0) profile.xp=0
  if (!Number.isInteger(profile.paint) || profile.paint<0 || profile.paint>crewRank(profile.xp))
    profile.paint=0
}
function rewardCrew(s,t,profile) {
  let rank=t.loss?.rank??1
  let before=crewRank(profile.xp)
  let points={
    battle:min(50,floor(t.dealt/15))+min(45,15*t.kills),
    supply:min(30,t.parts*5)+t.era*10,
    survival:rank===1?60:rank<=3?35:rank<=8?20:5
  }
  let total=points.battle+points.supply+points.survival
  profile.xp+=total
  s.reward={...points,total,unlocked:tankPaints.slice(before+1,crewRank(profile.xp)+1).map(p=>p[language])}
  if (s.journal) s.journal.reward=s.reward
}
// Задания дня: лёгкое, среднее и трудное. Зависят только от даты, поэтому у всех игроков одинаковые и не повторяются два дня подряд
const orderPool=[
  [['play',3],['parts',12],['trees',25],['upgrade',2]],
  [['damage',1200],['house',2],['pens',12],['track',3],['power',3]],
  [['kills',5],['flank',6],['drop',1],['top',2],['far',3],['ram',2],['assists',3]]
], orderXP=[30,45,60]
const today=(at=new Date())=>floor((at-at.getTimezoneOffset()*6e4)/864e5)
function dailyOrders(p=profile,day=today()){
  const have=p.daily?.day===day?p.daily.have:[]
  return orderPool.map((list,i)=>{
    const [id,need]=list[(day+i)%list.length], now=min(need,have[i]||0)
    return {id,need,have:now,done:now>=need,xp:orderXP[i]}
  })
}
// Сколько сделано за этот бой. Место и сам бой считаются только по его окончании
function deeds(s,over){
  const t=s.tanks[0],k=s.tally||{}
  return {trees:0,house:0,track:0,power:0,flank:0,drop:0,far:0,ram:0,...k,
    parts:t.parts,upgrade:t.era,damage:t.dealt,pens:t.penetrations,kills:t.kills,assists:t.assists,
    play:+over,top:+(over&&(t.loss?.rank??1)<=5)}
}
function closeOrders(s,p){ // зачесть бой: награда за задание приходит один раз, когда оно закрылось
  const d=deeds(s,true),list=dailyOrders(p)
  s.orders=list.map(o=>{
    const have=min(o.need,o.have+floor(d[o.id]))
    return {...o,was:o.have,have,done:have>=o.need,fresh:!o.done&&have>=o.need}
  })
  p.daily={day:today(),have:s.orders.map(o=>o.have)}
  const xp=s.orders.reduce((n,o)=>n+(o.fresh?o.xp:0),0)
  p.xp+=xp
  return xp
}
function crewAction(action) {
  if (action==='wear' && mode==='end') { // с итогов сразу к новой окраске: она уже на машине
    trial(null)
    profile.paint=previewPaint=crewRank(profile.xp)
    previewEra=0
    save()
    newBattle(nextSeed())
    panel('front')
  } else if (action==='crew' && mode==='front') {
    previewPaint=trialPaint??profile.paint
    previewEra=0
  } else if (mode!=='crew') return false
  else if (action==='front') {
    panel('front')
    return true
  } else if (/^paint\d+$/.test(action) && +action.slice(5)<tankPaints.length) previewPaint=+action.slice(5)
  else if (/^era[0-2]$/.test(action)) previewEra=+action.at(-1)
  else if (action==='equip' && previewPaint<=crewRank(profile.xp)) {
    trial(null)
    profile.paint=previewPaint
    state.tanks[0].paint=previewPaint
    save()
  } else return false
  panel('crew')
  return true
}
