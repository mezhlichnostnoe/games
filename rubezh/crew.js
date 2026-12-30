'use strict'
// Progress is local and visual only. No permanent changes to combat stats.
const ranks = ['Новобранец','Водитель','Командир','Мастер']
const paintXP = [0,100,350,800]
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
  s.reward={...points,total,unlocked:tankPaints.slice(before+1,crewRank(profile.xp)+1).map(p=>p.ru)}
  if (s.journal) s.journal.reward=s.reward
}
function rewardHTML(reward) {
  if (!reward) return ''
  let {battle,supply,survival,total,unlocked}=reward
  return '<div class="earned"><b>+'+total+' опыта</b> · Бой '+battle+' · Снабжение '+supply+
    ' · Место '+survival+(unlocked.length ? '<br>Новая окраска · '+unlocked.join(', ') : '')+'</div>'
}
function crewHTML() {
  let rank=crewRank(profile.xp), next=paintXP[rank+1], vehicle=frames[previewEra]
  let part=next ? (profile.xp-paintXP[rank])/(next-paintXP[rank]) : 1
  let accessible=rank>=previewPaint
  return '<div class="eyebrow"><i class="insignia"></i>Экипаж · '+ranks[rank]+'</div>'+
    '<h2>'+vehicle.name+'</h2>'+
    '<div class="levels">'+frames.map((f,i)=>'<button data-action="era'+i+
      '" aria-pressed="'+(i===previewEra)+'">'+f.name+'</button>').join('')+'</div>'+
    '<div class="specs">'+vehicle.gun+' мм · '+vehicle.hp+' прочности · '+vehicle.reload.toLocaleString('ru')+' с зарядки</div>'+
    '<div class="paints">'+tankPaints.map((p,i)=>'<button data-action="paint'+i+'" aria-pressed="'+
      (i===previewPaint)+'"><i style="background:'+p.css+'"></i>'+p.ru+'<small>'+
      (profile.paint===i?'Выбрано':rank>=i?'Доступно':paintXP[i]+' опыта')+'</small></button>').join('')+
    '</div><div class="experience">'+profile.xp+' опыта'+(next?' · До следующей окраски ещё '+(next-profile.xp):' · Все окраски доступны')+
    '<div><i style="width:'+round(part*100)+'%"></i></div></div>'+
    '<p>Опыт за урон, сбор деталей и место в бою открывает окраски. Все начинают бой на равных.</p>'+
    (accessible && profile.paint!==previewPaint ? button('Применить','equip') : '')+
    button('В меню','front',true)
}
function crewAction(action) {
  if (action==='crew' && mode==='front') {
    previewPaint=profile.paint
    previewEra=0
  } else if (mode!=='crew') return false
  else if (action==='front') {
    panel('front')
    return true
  } else if (/^paint[0-3]$/.test(action)) previewPaint=+action.at(-1)
  else if (/^era[0-2]$/.test(action)) previewEra=+action.at(-1)
  else if (action==='equip' && previewPaint<=crewRank(profile.xp)) {
    profile.paint=previewPaint
    state.tanks[0].paint=previewPaint
    save()
  } else return false
  panel('crew')
  return true
}
