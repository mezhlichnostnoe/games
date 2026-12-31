'use strict'
// Local post-match review. Only the controlled tank is sampled.
// Does not leak enemy positions to players who resume as spectators.
function initReview(s) {
  if (!s.human) return
  s.journal = {
    version: '0.4',
    level: s.level,
    seed: s.seed,
    southStart: s.south,
    points: [],
    events: [],
    next: 0,
    old: null
  }
  samplePlayer(s)
}

function samplePlayer(s, chosen) {
  let auto = s.selection?.automatic
  if (s.selection) {
    chosen = s.selection.k
    s.selection = null
  }
  let j = s.journal,
    t = s.tanks[0]
  if (!j || j.end) return
  let last = j.old
  let point = {
    time: round(s.time * 10) / 10,
    x: round(t.x),
    z: round(t.z),
    hp: ceil(t.hp),
    cap: t.cap,
    era: t.era,
    parts: t.parts,
    assists:t.assists,kills: t.kills
  }

  function log(type, caption) {
    j.events.push({
      ...point,
      type,
      caption
    })
  }
  if (last) {
    if (chosen !== undefined) log('gear', (auto ? L.autoPicked : L.picked) + slotName(chosen))
    if (t.era > last.era) log('upgrade', L.newTank + frames[t.era].name)
    if(t.assists>last.assists)for(const e of s.feed.filter(e=>e.type==='assist').slice(0,t.assists-last.assists))
      log('assist',L.assist+' · '+e.name)
    if (t.kills > last.kills) log('kill', L.kill + (s.feed.find(e => e.killer === 0)?.who || L.target))
    if (t.hits > last.hits) {
      let h = t.lastHit
      log('hit', h.name + ' • ' + (h.dmg ? L.dmg + h.dmg : L.noDamage) + ' • ' + [L.frontLower, L.sideLower, L.rearLower][h.face])
    }
    if (t.hurt !== last.hurt && t.lastDamage) {
      let hit=t.lastDamage
      log('hurt',hit.name+' • −'+hit.amount+' • '+[L.frontLower,L.sideLower,L.rearLower][hit.face])
    }
    if(t.guarded>last.guarded) log('guard',t.bounced>last.bounced?L.bounced:L.blocked)
    if (t.kits < last.kits) log('repair', L.fieldRepair)
    if (t.smokes < last.smokes) log('smoke', L.smokeScreen)
    if (t.hp > last.hp && t.era === last.era && chosen === undefined && t.kits >= last.kits) log('repair',
      L.repairPost)
    if (!last.out && dist(t, s.zone) > s.zone.r) log('zone', L.outsideEvent)
  }
  if (s.time >= j.next || t.loss || s.finished || chosen !== undefined) {
    j.points.push(point);
    j.next = s.time + .5
  }
  j.old = {
    guarded:t.guarded, bounced:t.bounced,
    era: t.era,
    assists:t.assists,kills: t.kills,
    hits: t.hits,
    hurt: t.hurt,
    kits: t.kits,
    smokes: t.smokes,
    hp: t.hp,
    out: dist(t, s.zone) > s.zone.r
  }
  if (t.loss || s.finished) {
    log('end', t.loss ? L.lost + t.loss.by : L.victory)
    j.end = {
      seconds: point.time,
      rank: t.loss?.rank || 1,
      shots: t.fired,
      penetrations:t.penetrations, guarded:t.guarded, bounced:t.bounced,
      front:t.frontHits, side:t.sideHits, rear:t.rearHits, zoneDamage:round(t.tookZone),
      era:t.era, parts:t.parts, kits:t.kits, smokes:t.smokes, special:t.special,
      cause:t.loss?.by || null,
      hits: t.hits,
      damage: t.dealt,
      modules: [...t.m],
      assists:t.assists,kills: t.kills,
      zone: {
        x: round(s.zone.x),
        z: round(s.zone.z),
        r: round(s.zone.r)
      }
    }
  }
}
const eventColor = {
  guard: ice, gear: gold,
  upgrade: ice,
  repair: mint,
  smoke: '#b2c7ca',
  zone: ice,
  hit: '#eadcaa',
  kill: '#ffb048',
  hurt: red,
  end: white
}

function lesson(s) {
  let result=s.journal?.end
  if (!result) return ''
  let {cause,era,parts,kits,smokes,special,zoneDamage,shots,hits,penetrations,front,side,rear}=result
  if (!cause) return L.wonTip
  if (cause===L.zone || zoneDamage>80) return L.zoneTook+zoneDamage+L.zoneTip
  if (!parts) return L.firstTip
  if (era<2 && parts>=(era?5:2)) return era ?
    L.thirdTip :
    L.secondTip
  if (hits>=3 && penetrations/hits<.6 && special) return L.armorTip
  if (side+rear>front && side+rear>=2) return L.sideCount+(side+rear)+L.reverseTip
  if (shots>=4 && hits/shots<.5) return L.leadTip
  if (smokes) return L.smokeTip
  if (kits) return L.kitTip
  return L.routeTip
}
function reportHTML(s) {
  let j = s.journal,
    last = j.end
  return '<div class="eyebrow">' + (s.world.river ? L.crossingSeed : L.valleySeed) + j.seed + '</div><h2>' + L.battleReview + '</h2>' +
    '<div class="report"><canvas id="route" width="640" height="640"></canvas><div class="log">' +
    '<div class="numbers">' + L.shots + last.shots + L.hits + last.hits + L.pens + last.penetrations +
    '<br>' + L.absorbed+last.guarded+L.bounces+last.bounced+
    '</div>' +
    '<div class="entries">' + j.events.map((e, i) => '<div data-entry="' + i + '"><b style="color:' + eventColor[e
      .type] + '">' + stamp(e.time) + '</b> ' + e.caption + '</div>').join('') + '</div>' +
    '<p>' + L.pickEvent + '</p></div></div>' +
    button(L.back, 'return') + button(L.export, 'export', true)
}

// Лист из планшета: путь красным карандашом, круг синим, события отметками
function drawReview(s, index = -1) {
  const c = document.querySelector('#route').getContext('2d'), j = s.journal, pixel = a => 320 + a / 2.25
  cacheMap ??= mapBase(s.world)
  c.imageSmoothingQuality = 'high'
  c.drawImage(cacheMap, 0, 0, 640, 640)
  if (s.world.river) crossMarks(c, s.world, pixel, pixel, 1 / 2.25, 12)
  const pencil = (col, width, trace) => {
    for (const [shift, w, alpha] of [[0, width, .92], [1.3, width * .5, .4]]) {
      c.save(); c.translate(shift, -shift * .7); c.globalAlpha = alpha; c.strokeStyle = col; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'
      c.beginPath(); trace(); c.stroke(); c.restore()
    }
  }
  const ring = (p, r) => c.arc(pixel(p.x), pixel(p.z), r, 0, TAU)
  const dot = (p, r, col) => {c.beginPath(); ring(p, r); c.fillStyle = col; c.fill(); c.strokeStyle = '#1c140a'; c.lineWidth = 2.5; c.stroke()}
  pencil('#c23c16', 3.4, () => ring(j.end.zone, j.end.zone.r / 2.25))
  pencil('#9c2f1c', 4.2, () => {for (let p of j.points) c.lineTo(pixel(p.x), pixel(p.z))})
  dot(j.points[0], 8, mint)
  for (let e of j.events) if (!['hit', 'hurt'].includes(e.type)) dot(e, 6.5, eventColor[e.type])
  if (index >= 0) {
    let e = j.events[index]
    dot(e, 9, eventColor[e.type])
    pencil('#9c2f1c', 4, () => ring(e, 24))
    c.fillStyle = 'rgba(12,13,11,.86)'
    c.fillRect(0, 588, 640, 52)
    c.fillStyle = white
    c.font = '700 22px ' + Look.FONT.text
    c.textAlign = 'center'
    c.fillText(stamp(e.time) + '   •   ' + frames[e.era].name + '   •   ' + e.hp + '/' + e.cap + L.hpParts + e.parts, 320, 621)
  }
}

function exportReview(s) {
  let {
    old,
    next,
    ...out
  } = s.journal
  let link = document.createElement('a')
  let blob = new Blob([JSON.stringify(out, null, 2)], {
    type: 'application/json'
  })
  link.href = URL.createObjectURL(blob);
  link.download = 'Rubezh-' + s.seed + '.json'
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 2500)
}

// A short, unranked rematch. The original record, reward and journal stay
// on the suspended match so that returning is safe even after spectating.
let savedResult=null
function openDrill(){
  if(mode!=='end'||state.after>0)return
  const original=savedResult?.state||state
  const setup=original.tanks[0].drillSetup
  if(!setup||!original.recorded||original.demo)return
  const s=battle(original.seed,true,false,original.level)
  if(!prepareDrill(s,setup))return
  savedResult??={state:original,watch,yaw,pitch,cacheMap,waypoint,focus}
  state=s
  state.tanks[0].name=L.you
  state.tanks[0].paint=original.tanks[0].paint
  watch=focus=pitch=0
  yaw=state.tanks[0].gun
  waypoint=autoPath=null
  initScene(state)
  resize()
  panel('play')
}
function leaveDrill(){
  if(!savedResult)return
  const old=savedResult
  savedResult=null
  state=old.state
  watch=old.watch;yaw=old.yaw;pitch=old.pitch
  cacheMap=old.cacheMap;waypoint=old.waypoint;focus=old.focus
  initScene(state)
  resize()
  panel('end')
}
function drillResults(s){
  const t=s.tanks[0],d=s.drill,ok=t.penetrations>=d.goal
  const title=ok?L.drillClear:t.hp<=0?L.knockedOut:L.drillTimeout
  const note=ok?L.drillWin+(s.time-d.start).toFixed(1).replace('.',language==='ru'?',':'.')+L.seconds:
    !t.hits?L.drillAim:t.hits>t.penetrations?L.drillTry:L.drillTurn
  const rows=[[t.penetrations+'/'+d.goal,L.drillGoal],[t.fired,L.drillShots],
    [d.range,L.drillRange+' '+L.meters.trim()],[t.dealt,L.damageStat]]
  return plateHead(L.drillTitle,ok?'':'red')+'<h2>'+title+'</h2><div class="stats">'+
    rows.map(([v,k])=>'<span>'+drumHTML(v)+k+'</span>').join('')+'</div>'+
    '<p class="lesson">'+note+'</p><p>'+L.drillNoXP+'</p><nav>'+
    key(L.drillAgain,'practice','big')+key(L.drillBack,'battleResult')+'</nav>'
}
function drillPanel(){
  const nav=overlay.querySelector('nav')
  if(!nav)return
  if(state.drill&&mode==='pause'){
    const leave=nav.querySelector('[data-action="quit"]')
    if(leave)leave.outerHTML=key(L.drillBack,'battleResult')
    else nav.insertAdjacentHTML('beforeend',key(L.drillBack,'battleResult'))
  }else if(mode==='end'&&!state.drill&&!state.demo&&state.tanks[0].drillSetup){
    const review=nav.querySelector('[data-action="review"]')
    if(review)review.insertAdjacentHTML('beforebegin',key(L.drillButton,'practice'))
    else nav.insertAdjacentHTML('beforeend',key(L.drillButton,'practice'))
  }
}
function drillHUD(s,t,angle,view){
  unit=1
  ctx.setTransform(dpr,0,0,dpr,0,0)
  ctx.clearRect(0,0,W,H)
  sights(s,t,angle,view,zoom)
  const d=s.drill,x=W/2,small=touchMode||W<920
  const left=ceil(max(0,d.end-s.time))
  const ready=ceil(s.openingUntil-s.time)
  const size=small?13:16
  Look.plate(8,7,small?165:214,60)
  textAt(frames[t.era].name,18,28,size,white)
  textAt(ceil(t.hp)+' / '+t.cap,small?162:210,28,size,white,'right')
  Look.bar(18,36,small?144:192,14,t.hp/t.cap,t.hp<t.cap*.36?red:mint,10)
  tag(L.drillTitle+'  ·  '+stamp(left),x,22,left<=5?red:gold,size)
  tag(L.drillGoal+'  '+t.penetrations+' / '+d.goal,x,small?49:55,white,size)
  const note=notice(s,t) // итог своего выстрела стоит у цели (hud.js, hitMarks)
  if(note)tag(note.msg,x,small?76:90,note.kind==='bad'?red:mint,size)
  const status=t.cd?L.loading+t.cd.toFixed(1):L.ready
  const shell=t.useSpecial?L.special+t.special:L.apShort
  tag(status+(touchMode?'':'   ·   '+shell+'   ·   '+aimZones[t.aimHeight]),x,H-(touchMode?74:34),t.cd?gold:mint,size)
  if(ready>0)tag(L.drillWait+ready+L.seconds,x,H-(touchMode?101:68),white,size)
  if(touchMode){
    const cx=stick.id==null?87:stick.x,cy=stick.id==null?H-87:stick.y
    circle(cx,cy,56,'rgba(12,14,10,.52)',1,true)
    circle(cx,cy,56,'#afa891',2)
    const u=cx+stick.turn*38,v=cy-stick.drive*38
    if(!Look.icon('stick',u-31,v-31,62))circle(u,v,22,'#8a7a58',1,true)
    touchLabel('shell',shell,t.useSpecial)
    touchLabel('smoke',L.smokeLeft+(t.smokeCd?ceil(t.smokeCd)+L.sec:t.smokes))
    touchLabel('kit',L.kitLeft+(t.repairCd?ceil(t.repairCd)+L.sec:t.kits))
    touchLabel('lock',tracked?L.tracking:L.target,softLock)
    touchLabel('zoom',L.zoom,zoom)
    touchLabel('height',aimZones[t.aimHeight])
  }else{
    tag('P / Esc  ·  '+bare(L.pauseTitle),W-105,30,white,13)
  }
}
