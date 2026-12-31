'use strict'
// Страницы меню: железная доска, клавиши, лампы, барабанные счётчики. Разметку зовёт panel() из game.js, облик лежит в index.html и skin.js.
const bare=s=>s.replace(/^[\s·•/]+|[\s·•/↗]+$/g,'')
const key=(label,action,cl='alt',extra='')=>'<button data-action="'+action+'" class="'+cl+'"'+extra+'><span>'+label+'</span></button>'
const lampHTML=(on,cl='')=>'<i class="lamp'+(on?' on ':' ')+cl+'"></i>'
const drumHTML=(v,n=1)=>'<b class="drums">'+String(v).padStart(n,'0').split('').map((d,i)=>/\d/.test(d)?'<i style="--n:'+d+';--i:'+i+'"><u>'+d+'</u></i>':'<s>'+d+'</s>').join('')+'</b>'
const plateHead=(text,lamp='')=>'<div class="eyebrow">'+lampHTML(1,lamp)+'<span>'+text+'</span></div>'
const partIcons=['gun','plates','engine','drives','optics','tracks','kit']
const partIcon=k=>'<i class="icon" style="background-image:var(--i_'+partIcons[k]+')"></i>'
const marks=(n,all=3)=>'<span class="marks">'+Array.from({length:max(all,n)},(_,i)=>'<i'+(i<n?' class="on"':'')+'></i>').join('')+'</span>'
const topView=(era,cl='')=>'<i class="above '+cl+'" style="background-image:var(--gun'+era+'),var(--hull'+era+')"></i>'
// Две половины подписи вида «Звук • громкий»
const split=(s,by=/[•×]/)=>{let k=s.search(by);return k<0?s:'<span>'+s.slice(0,k).trim()+'</span><em>'+(s[k]==='×'?s.slice(k):s.slice(k+1)).trim()+'</em>'}
const toggle=(text,action)=>'<button data-action="'+action+'" class="alt set">'+split(text)+'</button>'

// Жетоны за поступки: ряд на итогах и коллекция у экипажа. Рисунок h_* из art/ui.py, табличку в бою рисует hud.js. Секунды те же, что у звона в audio.js
const honorList=['honorFirst','honorDrop','honorFar','honorTriple','honorRam','honorNoKit','honorLast'],honorStamp=.55,honorGap=.24
const honorArt=id=>'<i style="background-image:var(--'+honorPic(id)+')"></i>'
const honorRow=s=>s.honors?.length?'<div class="honors">'+s.honors.map(({id},i)=>{let n=profile.honors?.[id]||1;return '<span style="--i:'+i+'">'+honorArt(id)+'<span><b>'+L[id]+'</b>'+(n>1?'<em>×'+n+'</em>':'<em class="fresh">'+L.honorNew+'</em>')+'</span></span>'}).join('')+'</div>':''
const honorWord=id=>'<b>'+L[id]+'</b> '+L[id+'How']+(profile.honors?.[id]>1?'<em>×'+profile.honors[id]+'</em>':'')
function honorShelf(){
 let have=honorList.filter(id=>profile.honors?.[id]),aim=honorList.find(id=>!have.includes(id))||honorList[0]
 return '<div class="shelf" aria-label="'+L.honorsHave+' '+have.length+' / '+honorList.length+'">'+honorList.map(id=>'<span tabindex="0" data-honor="'+id+'" class="'+(have.includes(id)?'':'shut')+(id===aim?' picked':'')+'" title="'+L[id]+'">'+honorArt(id)+'</span>').join('')+'</div><p class="how">'+honorWord(aim)+'</p>'
}
for(const e of ['pointerover','click','focusin'])document.addEventListener(e,v=>{
 const b=v.target.closest?.('[data-honor]'),p=b?.parentNode;if(!b||b.classList.contains('picked'))return
 p.querySelector('.picked')?.classList.remove('picked');b.classList.add('picked');p.nextElementSibling.innerHTML=honorWord(b.dataset.honor)
})

// Приказ на день: лист на главной и полоски на итогах. Задания и счёт в crew.js, табличку в бою рисует hud.js
const paintLook=p=>p.pat?'--camo:var(--camo_'+p.pat+')':'background-color:'+p.css
Gfx.whenArt(()=>{for(const p of tankPaints)if(p.pat)document.documentElement.style.setProperty('--camo_'+p.pat,'url("'+Look.link(ART_IMAGES['camo_'+p.pat])+'")')})
function ordersPaper(){
 const list=dailyOrders(),all=list.every(o=>o.done)
 return '<section class="orders"><h4>'+L.ordersTitle+'</h4>'+list.map(o=>'<div class="'+(o.done?'done':'')+'"><i></i><span>'+L['order_'+o.id]+'<u><s style="width:'+round(o.have/o.need*100)+'%"></s></u></span><b>'+(o.done?'':o.have+'/'+o.need)+'<em>+'+o.xp+'</em></b></div>').join('')+'<p>'+(all?L.ordersAll:L.ordersNote)+'</p></section>'
}
const orderRow=s=>{const l=(s.orders||[]).filter(o=>o.have>o.was);return l.length?'<div class="slips">'+l.map((o,i)=>'<span class="'+(o.fresh?'fresh':'')+'" style="--i:'+i+'"><i></i>'+L['order_'+o.id]+'<b>'+(o.fresh?'+'+o.xp+L.xp:o.have+'/'+o.need)+'</b></span>').join('')+'</div>':''}

// Мир ещё строится (scene.js, raise): кнопка запоминает нажатие и сама начинает бой, когда всё готово. Второе нажатие отменяет
let awaited=null
const waits=a=>awaited===a?' wait':''
function standBy(action){
 if(worldShown||action!=='go'&&action!=='demo')return false
 awaited=awaited===action?null:action;panel('front');return true
}
// Сначала репетиция прицела и карточек (hud.js), потом бой, иначе она придётся на его первые секунды
window.addEventListener('rubezh:world',()=>setTimeout(()=>{const a=awaited;awaited=null;if(a&&mode==='front')act(a)},260),{once:true})

const pages={
 front(){
  // карта и погода за меню это уже следующий бой, поэтому доска называет их
  let crowd=bare(L.valley16.split('/')[1]),fresh=!profile.matches,sky=L['sky_'+Gfx.sky.now?.name]
  return key(L.switchTo,'language','locale alt',' aria-label="'+L.lang+'"')+'<h1>'+L.title+'</h1><h3>'+L.subtitle+'</h3><div class="board">'+
   '<div class="crowd">'+lampHTML(1)+'<span>'+(state.world.river?L.crossing:L.valley)+(sky?'<em>'+sky+'</em>':'')+'</span>'+drumHTML(parseInt(crowd),2)+'<span>'+crowd.replace(/^\d+\s*/,'')+'</span></div>'+
   key(awaited==='go'?L.preparing:bare(L.play),'go','big'+waits('go'))+
   '<div class="levels" aria-label="'+L.level+'">'+difficultyNames.map((name,k)=>'<button data-action="level'+k+'" aria-pressed="'+(profile.level===k)+'">'+lampHTML(profile.level===k)+'<span>'+name+'</span></button>').join('')+'</div>'+
   '<div class="pair">'+key(L.how,'help')+key(L.demo,'demo','alt'+waits('demo'))+'</div>'+
   '<button class="alt garage" data-action="crew"><span>'+bare(L.garage)+'</span><em>'+ranks[crewRank(profile.xp)]+'</em></button>'+
   (fresh?'<p>'+L.startWith+frames[0].name+L.findParts+'</p>':'<aside>'+[[L.battles,profile.matches],[L.wins,profile.wins],[L.record,profile.best]].map(([k,v])=>'<span>'+bare(k)+drumHTML(v||0,2)+'</span>').join('')+'</aside>')+'</div>'+(fresh?'':ordersPaper())
 },
 crew(){
  let rank=crewRank(profile.xp),next=paintXP[rank+1],f=frames[previewEra],part=next?(profile.xp-paintXP[rank])/(next-paintXP[rank]):1,open=rank>=previewPaint,p=tankPaints[previewPaint]
  let wear=trialPaint===previewPaint?L.nextMatch:profile.paint===previewPaint?L.equipped:open?L.unlocked:L.opensAt+paintXP[previewPaint]+L.xp
  return '<div class="board">'+plateHead(L.crew+ranks[rank]+'<em>'+(rank+1)+' / '+paintXP.length+'</em>')+'<h2>'+f.name+'</h2>'+
   '<div class="levels tanks">'+frames.map((f,i)=>'<button data-action="era'+i+'" aria-pressed="'+(i===previewEra)+'">'+topView(i)+'<span>'+f.name+'</span></button>').join('')+'</div>'+
   '<div class="specs">'+[[f.gun,bare(L.mm)],[f.hp,bare(L.hp)],[f.reload.toLocaleString(language),bare(L.secondsReload)]].map(([v,k])=>'<span><b>'+v+'</b>'+k+'</span>').join('')+'</div>'+
   '<div class="paints">'+tankPaints.map((p,i)=>'<button data-action="paint'+i+'" aria-pressed="'+(i===previewPaint)+'" aria-label="'+p[language]+'"'+(rank>=i?(trialPaint??profile.paint)===i?' class="worn"':'':' class="shut"')+'><i style="'+paintLook(p)+'"></i></button>').join('')+'</div><p class="tone"><b>'+p[language]+'</b> '+wear+'</p>'+
   '<div class="experience">'+profile.xp+L.xp+(next?L.untilPaint+(next-profile.xp):L.allPaint)+'<div><i style="width:'+round(part*100)+'%"></i></div></div><p class="rules">'+L.experience+'</p>'+honorShelf()+
   '<nav>'+(!open&&trialPaint===null&&Platform.available()?key(L.tryPaint,'trial'):'')+(open&&(profile.paint!==previewPaint||trialPaint!==null)?key(L.apply,'equip',''):'')+key(L.home,'front')+'</nav></div>'
 },
 pause(){
  let t=state.tanks[watch],word=s=>bare(s.split('·').pop())
  return plateHead(bare(L.pauseTitle)+'<em>'+difficultyNames[state.level]+'</em>')+'<h2>'+frames[t.era].name+'<em>'+stamp(state.time)+'</em></h2>'+
   '<div class="build">'+topView(t.era)+'<div class="mods">'+t.m.map((n,k)=>'<span'+(n?'':' class="none"')+' title="'+slotName(k)+'">'+partIcon(k)+marks(n)+'</span>').join('')+'</div>'+
   '<dl>'+[[word(L.damage),t.damage],[word(L.penetration),t.pen],[word(L.reloadTime),t.reload.toFixed(1)+L.seconds],[word(L.vision),t.spot+L.meters],[word(L.armor),t.armor.join(' / ')],[word(L.partsStat),t.parts],[word(L.seed),seed]].map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl></div>'+
   '<nav>'+key(L.resume,'resume','wide')+key(L.controls,'help')+toggle(L.volume+(muted?L.off:quiet?L.quiet:L.loud),'sound')+toggle((touchMode?say('Обзор ×','Look ×'):L.mouseSpeed)+(profile.sensitivity||1),'sens')+toggle(quality?L.high:L.low,'quality')+key(L.leave,'quit')+'</nav>'
 },
 help(){
  if(touchMode)return touchHelp()
  return plateHead(L.manual)+'<h2>'+L.controls+'</h2><div class="keys">'+[['W S',L.gas],['A D',L.steer],[L.mouse,L.look],[L.trigger,L.fire],['V',L.cancelFire],[L.rmb,L.zoomIn],['← →',L.turn],['C',L.lock],['Z',L.center],['X',L.aimZones],[L.middle,L.freeLook],['E',L.stop],['F',L.ammo],['Q',L.deploy],['R',L.repairKit],['M',L.liveMap],['1–3 / Alt',L.select],['P / Esc',L.settings]]
   .map(([k,v])=>'<div><strong>'+k.split(/ (?!\/)(?<!\/ )/).map(c=>'<kbd>'+c.replace('←','<i class="tri"></i>').replace('→','<i class="tri r"></i>')+'</kbd>').join('')+'</strong>'+v+'</div>').join('')+'</div><p>'+L.difficulty+'</p><p>'+L.supplyHelp+'</p><p>'+L.aimHelp+'</p><nav>'+key(L.back,'back','')+'</nav>'
 },
 quit(){return plateHead(L.exit,'red')+'<h2>'+L.confirm+'</h2><p>'+L.lossWarning+'</p><nav>'+key(L.resume,'resume','')+key(L.home,'home')+'</nav>'},
 end(){
  if(state.demo){let w=state.winner||state.tanks[watch];return plateHead(bare(L.demoEnd)+'<em>'+stamp(state.time)+'</em>')+'<h2>'+L.winner+w.name+'</h2><p>'+styles[w.ai.type].name+'  ·  '+frames[w.era].name+L.killCount+w.kills+L.damageCount+w.dealt+'</p><nav>'+key(L.playHere,'again','')+key(L.home,'home')+'</nav>'}
  let t=state.tanks[0],win=state.winner===t,e=state.journal?.end,rows=[[e?.kills??t.kills,L.elims,2],[e?.damage??t.dealt,L.damageStat,4],[t.parts,L.parts,2],[stamp(t.loss?.at||state.time),L.time,5]],helped=e?.assists??t.assists
  if(helped)rows.splice(1,0,[helped,L.assist,2])
  return plateHead(win?L.held:L.results,win?'':'red')+'<h2>'+(win?L.victory:L.rank+t.loss.rank+L.outOf)+'</h2><div class="stats">'+rows.map(([v,k,n])=>'<span>'+drumHTML(v,n)+k+'</span>').join('')+'<span class="ride">'+topView(t.era)+frames[t.era].name+'</span></div>'+
   ((t.loss||state.winner&&!win)?'<p class="cause">'+(t.loss?L.cause+t.loss.by+'. ':'')+(state.winner&&!win?L.winner+state.winner.name:'')+'</p>':'')+honorRow(state)+(lesson(state)?'<p class="lesson">'+lesson(state)+'</p>':'')+rewardHTML(state.reward)+(state.coach?'':orderRow(state))+
   '<nav>'+key(state.coach?L.playMore:L.newGame,'new','big')+(state.reward?.unlocked.length&&profile.paint!==crewRank(profile.xp)?key(L.wearNew+tankPaints[crewRank(profile.xp)][language]+L.wearEnd,'wear'):'')+(state.reward&&!state.reward.doubled&&Platform.available()?key(L.doubleXP,'double'):'')+key(L.review,'review')+(!state.finished?key(L.watch,'watch'):'')+key(L.again,'again')+key(L.home,'home')+'</nav>'
 },
 review(){return reportHTML(state)}
}
const menuPage=mode=>(pages[mode]?.()||'')+(rewardFailed?'<p role="status">'+L.noReward+'</p>':'')

function rewardHTML(reward){
 if(!reward)return ''
 let {battle,supply,survival,unlocked}=reward,total=reward.total+(reward.orders||0),rank=crewRank(profile.xp),next=paintXP[rank+1],from=paintXP[rank],part=next?(profile.xp-from)/(next-from):1,old=next?clamp((profile.xp-total-from)/(next-from),0,1):1
 return '<div class="earned"><b>+'+total+L.xp+(reward.doubled?L.rewarded:'')+'</b><span>'+bare(L.battlePoints)+' '+battle+L.gearPoints+supply+L.rankPoints+survival+(reward.orders?L.orderPoints+reward.orders:'')+'</span><div class="experience"><div><i style="width:'+round(part*100)+'%;--from:'+round(old*100)+'%"></i></div></div>'+(unlocked.length?'<strong>'+L.newRank+ranks[rank]+'<span>'+L.newPaint+unlocked.map(n=>'<i style="'+paintLook(tankPaints.find(p=>p[language]===n))+'"></i>'+n).join(', ')+'</span></strong>':'')+'</div>'
}

// Карточки деталей: стальные бирки со снимком детали
function offerHTML(offer){
 let {p,choices}=offer,t=state.tanks[0],title=p.kind==='scrap'?p.model+' · '+p.owner:siteName[p.kind],damage=p.lost?.length&&!touchMode?'<small>'+L.destroyed+p.lost.map(slotName).join(', ')+'</small>':''
 return '<header>'+title+' <b></b>'+damage+'</header><div><i></i></div>'+choices.map((k,i)=>'<button data-choice="'+i+'">'+partIcon(k)+'<strong>'+(i+1)+'</strong><span>'+slotName(k)+(i?'':'<em>'+L.auto+'</em>')+(k===6?'':marks(min(3,t.m[k]+(p.kind==='drop'?2:1))))+'</span><small>'+(k===6?L.kitDesc:modulesList[k][1])+'</small><small class="brief">'+[L.gunShort,L.armorShort,L.engineShort,L.reloadShort,L.opticsShort,L.trackShort,L.supplyShort][k]+'</small></button>').join('')+(touchMode?'':'<footer>'+L.chooseKeys+'</footer>')
}
