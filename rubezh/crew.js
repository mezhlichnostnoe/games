'use strict'
// Progress is cosmetic only. No permanent changes to combat stats.
const ranks = localized(()=>[L.recruit,L.driver,L.commander,L.master])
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
  s.reward={...points,total,unlocked:tankPaints.slice(before+1,crewRank(profile.xp)+1).map(p=>p[language])}
  if (s.journal) s.journal.reward=s.reward
}
function crewAction(action) {
  if (action==='crew' && mode==='front') {
    previewPaint=trialPaint??profile.paint
    previewEra=0
  } else if (mode!=='crew') return false
  else if (action==='front') {
    panel('front')
    return true
  } else if (/^paint[0-3]$/.test(action)) previewPaint=+action.at(-1)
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
