'use strict'
const frames = localized(()=>[{
  name: L.badger,
  hp: 216,
  gun: 76,
  pen: 92,
  damage: 43,
  reload: 5.15,
  speed: 19,
  armor: [77, 45, 32],
  turn: 1.08,
  slew: 1.48
}, {
  name: L.boar,
  hp: 288,
  gun: 100,
  pen: 102,
  damage: 47,
  reload: 5.1,
  speed: 22,
  armor: [84, 50, 36],
  turn: 1.14,
  slew: 1.58
}, {
  name: L.rhino,
  hp: 303,
  gun: 125,
  pen: 110,
  damage: 48,
  reload: 5.0,
  speed: 19.5,
  armor: [92, 58, 40],
  turn: 1.01,
  slew: 1.77
}])
const modulesList = localized(()=>[
  [L.gun, L.gunDesc, L.gunCode],
  [L.plates, L.platesDesc, L.platesCode],
  [L.engine, L.engineDesc, L.engineCode],
  [L.drives, L.drivesDesc, L.drivesCode],
  [L.optics, L.opticsDesc, L.opticsCode],
  [L.tracks, L.tracksDesc, L.tracksCode]
])
const siteName = localized(()=>({
  wreck: L.abandoned,
  depot: L.depot,
  repair: L.repairPost,
  shop: L.workshop,
  scrap: L.salvage,
  drop: L.airdrop
}))
const callsigns = localized(()=>L.callsigns.split(' '))
const styles = localized(()=>[{
  name: L.sniper,
  wants: [4, 0, 3],
  range: 155,
  greed: .75,
  risk: .65
}, {
  name: L.assault,
  wants: [1, 3, 0],
  range: 53,
  greed: .48,
  risk: 1.15
}, {
  name: L.mechanic,
  wants: [1, 2, 0],
  range: 100,
  greed: 1.22,
  risk: .91
}, {
  name: L.flanker,
  wants: [2, 0, 3],
  range: 87,
  greed: 1,
  risk: 1
}])

function stats(t) {
  let f = frames[t.era],
    m = t.m
  t.cap = f.hp + 18 * m[1];
  t.damage = round(f.damage * (1 + .085 * m[0]));
  t.pen = f.pen + 8 * m[0]
  t.reload = f.reload * .9 ** m[3];
  t.top = f.speed * (1 + .12 * m[2]);
  t.turn = f.turn * (1 + .16 * m[5])
  t.spot = rules.spot + 27 * m[4];
  t.armor = f.armor.map((n, i) => n + m[1] * (i ? 3 : 6))
}

function tankState(p, i, R) {
  let t = {
    ...p,
    id: i,
    name: callsigns[i],
    yaw: p.a,
    gun: p.a,
    v: 0,
    vx: 0,
    vz: 0,
    era: 0,
    m: [0, 0, 0, 0, 0, 0],
    kits: 2,
    smokes: 2,
    special: 4,
    useSpecial: false,
    safeUntil: 0,
    aimHeight: 0,
    engine: 0,
    track: 0,
    breech: 0,
    smokeCd: 0,
    repairCd: 0,
    cd: 0,
    hurt: -50,
    shot: -50,
    service: null,
    progress: 0,
    parts: 0,
    kills: 0, assists: 0,
    hits: 0,
    penetrations: 0,
    guarded: 0,
    bounced: 0,
    frontHits: 0,
    sideHits: 0,
    rearHits: 0,
    tookZone: 0,
    fired: 0,
    charge: 0,
    chargeTime: 0,
    lastPower: 0,
    triggerLocked: false,
    dealt: 0,
    loss: null,
    ai: {
      patience: R(),
      risk: .83 + R() * .34,
      preference: floor(R() * 6),
      type: i % styles.length,
      skill: .29 + R() * .65,
      side: R() < .5 ? -1 : 1,
      react: R() * .5,
      route: [],
      plan: 0,
      target: null,
      memory: null,
      focus: 0,
      stuck: 0,
      escape: 0,
      drift: 0,
      nextFire: 0,
      task: L.march,
      lastSeen: -30
    }
  }
  stats(t);
  t.hp = t.cap;
  return t
}
const difficultyNames = localized(()=>[L.training, L.standard, L.veterans])

function skillMode(s, level) {
  s.level = level
  for (let t of s.tanks) {
    const a = t.ai
    a.natural ??= a.skill
    a.skill = level === 0 ? a.natural * .71 : level === 2 ? min(.98, a.natural + .17) : a.natural
  }
}

function battle(seed = 1, human = true, southStart = false, level = 1) {
  let world = makeWorld(seed,southStart),
    R = rng(seed + 512)
  // Each match rotates the starting lineup. The first outing can use the south road.
  if (!southStart) world.spawns.push(...world.spawns.splice(0, seed % rules.players))
  let s = {
    world,
    R,
    seed,
    human, honors:[],
    tanks: world.spawns.map((p, i) => tankState(p, i, R)),
    time: 0,
    count: rules.players,
    shells: [],
    clouds: [],
    feed: [],
    offer: null,
    notices: [],
    zone: {
      x: 0,
      z: 0,
      r: 716
    },
    centers: [origin],
    fx: [],
    winner: null,
    finished: false,
    metrics: {
      first: 0,
      settled: 0, raids: 0, steals: 0, chases: 0, slips: 0,
      upgrades: 0,
      parts: 0,
      damage: [0, 0, 0],
      modules: [0, 0, 0],
      special: 0,
      ricochet: 0,
      stops: 0,
      smoke: 0,
      kits: 0,
      drops: 0
    }
  }
  // Future discs are contained in the previous disc. Last centre stays in open terrain.
  let dest = villages[1 + floor(R() * 4)]
  let final = seed % 3 === 0 ? {
    x: dest.x,
    z: dest.z
  } : point(origin, R() * TAU, 120 + R() * 301)
  if (obstruct(world, final.x, final.z, 17)) final = {
    x: dest.x,
    z: dest.z
  }
  if(world.river&&riverDist(final.x,final.z)<95){
    // Keep the last circle and the sweep of its centre on the same bank.
    final={x:dest.x,z:dest.z}
  }
  s.final = final
  for (let i = 1; i < rules.phases.length; i++) {
    let k = 1 - rules.phases[i][1] / 716
    s.centers.push({
      x: k * final.x,
      z: k * final.z
    })
  }
  for (let i = s.tanks.length - 1; i > 0; i--) {
    let j = floor(R() * (i + 1)),
      a = s.tanks[i].ai,
      b = s.tanks[j].ai;
    [a.type, b.type] = [b.type, a.type]
  }
  for (let i = 1; i < s.tanks.length; i++) {
    let j = 1 + floor(R() * i),
      a = s.tanks[i],
      b = s.tanks[j];
    [a.name, b.name] = [b.name, a.name]
  }
  skillMode(s, level)
  updateZone(s)
  s.drops = planDrops(s)
  return s
}

// ---------- Сброс с самолёта ----------
// Дважды за бой транспортник проходит над картой и бросает ящик на парашюте. Видят все, забирает один.
// Место лежит внутри одного из следующих кругов. Случайность своя, от зерна: остальной бой от неё не сдвигается.
const dropRules = {
  calls: [[78, 4, .80], [156, 6, .95]], // секунда вызова, номер круга, какая доля его радиуса
  lead: 9, // столько самолёт летит до точки
  fall: 12, // столько спускается ящик
  work: 4,
  heal: 60
}

function planDrops(s) {
  let R = rng(s.seed * 31 + 9137), w = s.world
  return dropRules.calls.map(([at, phase, share], i) => {
    let c = s.centers[phase], r = rules.phases[phase][1] * share, best = null, score = -Infinity
    for (let n = 0; n < 90; n++) {
      let p = point(c, R() * TAU, r * Math.sqrt(R()))
      if (obstruct(w, p.x, p.z, 8) || w.sites.some(q => d2(p, q) < sq(q.r + 16))) continue
      let slope = abs(ground(p.x + 4, p.z) - ground(p.x - 4, p.z)) + abs(ground(p.x, p.z + 4) - ground(p.x, p.z - 4))
      // Открытая ровная площадка, а поодаль стены: есть откуда стеречь и за чем подъехать
      let cover = 0
      nearBlocks(w, p.x, p.z, 55, b => { if (dist(b, p) < 60) cover++; return false })
      let v = min(cover, 5) * 2 - slope * 4 + R()
      if (v > score) {
        score = v
        best = p
      }
    }
    best ??= c
    return { i, at, drop: at + dropRules.lead, land: at + dropRules.lead + dropRules.fall, x: best.x, z: best.z, a: R() * TAU, yaw: R() * TAU, called: false, site: null, solid: false }
  })
}

function airdrop(s) {
  for (let d of s.drops) {
    if (!d.called && s.time >= d.at) {
      d.called = true
      // Самолёт проходит над игроком и сам показывает, куда ехать
      let me = s.tanks[0]
      if (s.human && me.hp > 0 && dist(me, d) > 50) d.a = bearing(me, d) + (d.i ? .05 : -.05)
      tell(s, s.tanks[0], L.dropCall, 'info', 5)
    }
    if (!d.site && s.time >= d.land) {
      d.site = { kind: 'drop', id: s.world.sites.length, r: 11, x: d.x, z: d.z, name: '', slot: 0, ready: 0, at: s.time, yaw: d.yaw, drop: d }
      s.world.sites.push(d.site)
      tell(s, s.tanks[0], L.dropLanded, 'good', 4)
    }
    // Ящик становится преградой, как только под ним никто не стоит
    if (d.site && !d.solid && !s.tanks.some(t => t.hp > 0 && d2(t, d) < sq(4.2))) {
      d.solid = true
      crateCover(s.world, d)
    }
  }
}

// Три детали, которым ещё есть куда расти, сначала самые отстающие
function dropParts(t, p) {
  let l = [0, 1, 2, 3, 4, 5].filter(k => t.m[k] < 3).sort((a, b) => t.m[a] - t.m[b] || (a * 5 + p.id) % 6 - (b * 5 + p.id) % 6)
  return l.length ? l.slice(0, 3) : [6]
}

function updateZone(s) {
  let p = rules.phases,
    i = 1
  while (i < p.length - 1 && s.time >= p[i][0]) i++
  let f = clamp((s.time - p[i - 1][0]) / (p[i][0] - p[i - 1][0]), 0, 1)
  let a = s.centers[i - 1],
    b = s.centers[i],
    z = s.zone
  z.x = mix(a.x, b.x, f);
  z.z = mix(a.z, b.z, f);
  z.r = mix(p[i - 1][1], p[i][1], f)
  z.closing = p[i][1] !== p[i - 1][1];
  z.until = max(0, p[i][0] - s.time)
  let j = z.closing ? i : min(i + 1, p.length - 1)
  z.next = {
    ...s.centers[j],
    r: p[j][1]
  }
}

function tell(s, t, msg, kind = 'info', seconds = 2.8) {
  if (t.id !== 0 || !s.human) return
  s.notices.unshift({
    msg,
    kind,
    end: s.time + seconds
  });
  s.notices.length = min(5, s.notices.length)
}

function effect(s, type, p, y, life = .5, power=0) {
  if (!s.human && !s.demo) return
  s.fx.push({
    type, power,
    dx:p.dx, dz:p.dz, material:p.material,
    x: p.x,
    z: p.z,
    y,
    life,
    span: life,
    at: s.time
  })
}

function earnHonor(s,t,id){
  if(!s.human||s.demo||s.drill||s.recorded||t?.id!==0||s.honors.length>=3||s.honors.some(h=>h.id===id))return
  s.honors.push({id,at:s.time})
}
// Поступки игрока за бой для заданий дня (crew.js). На ход боя не влияют
function tally(s,t,id){
  if(s.human&&!s.demo&&!s.drill&&t?.id===0)(s.tally??={})[id]=(s.tally[id]||0)+1
}
function repair(s, t) {
  if (t.kits <= 0 || t.repairCd > 0 || (!t.track && !t.engine && !t.breech && t.hp >= t.cap)) return
  t.kits--;t.usedKit=true
  t.repairCd = 13;
  t.safeUntil = s.time + 6;
  t.track = t.engine = t.breech = 0;
  t.hp = min(t.cap, t.hp + 54)
  s.metrics.kits++;
  tell(s, t, L.kitUsed, 'good')
}

function smoke(s, t) {
  if (t.smokes <= 0 || t.smokeCd > 0) return
  t.smokes--;
  t.smokeCd = 20
  let p = point(t, t.gun, 6)
  s.clouds.push({
    ...p,
    life: 9,
    r: 13
  })
  s.metrics.smoke++;
  tell(s, t, L.smoke9)
}

function siteAvailable(t, p, now) {
  if (p.ready > now) return false
  if (p.kind === 'shop') return t.lastShop !== p.id && t.era < 2 && t.parts >= (t.era ? 5 : 2)
  if (p.kind === 'drop') return true
  if (p.kind === 'repair') return t.hp < t.cap - 1 || t.kits < 2 || t.smokes < 2 || t.special < 4 || t.track + t
    .breech + t.engine > 0
  return true
}

function siteDuration(p) {
  return p.kind === 'shop' ? 5 : p.kind === 'drop' ? dropRules.work : p.kind === 'repair' ? 3 : 1.6
}

function siteHint(t, p, now) {
  if (p.ready > now) return p.ready === Infinity ? L.taken : L.readyIn + ceil(p.ready - now) + L.seconds
  if (p.kind === 'shop') return t.lastShop === p.id ? L.needOther : t.era === 2 ? L.maxEra :
    frames[t.era + 1].name + '  •  ' + t.parts + '/' + (t.era ? 5 : 2) + L.partsLower
  if (p.kind === 'repair') return siteAvailable(t,p,now) ? L.supplies : L.fullyStocked
  if (p.kind === 'drop') return L.dropHint
  return stock(p).map(slotName).join(' / ') || L.spares
}

function slotName(k) {
  return k === 6 ? L.repairKit : modulesList[k][0]
}

function donor(t, by) {
  let lost = []
  if (t.engine > 0) lost.push(2)
  if (t.track > 0) lost.push(5)
  if (t.breech > 0) lost.push(3)
  if (by && by.lastImpact?.victim === t.id) {
    if (by.lastImpact.turret) lost.push(0)
    else if (by.lastImpact.face === 2) lost.push(2)
    else if (by.lastImpact.face === 0) lost.push(1)
  }
  let wanted = [0, 1, 2, 3, 4, 5].filter(k => !lost.includes(k))
  // Salvaged upgrades take precedence over factory spares.
  wanted.sort((a, b) => t.m[b] - t.m[a] || ((a + t.id) % 6) - ((b + t.id) % 6))
  return {
    pool: wanted.slice(0, 2),
    lost: [...new Set(lost)],
    owner: t.name,
    model: frames[t.era].name
  }
}

function stock(p) {
  if (p.pool) return p.pool
  let kits = [
    [0, 4],
    [1, 5],
    [2, 3],
    [3, 0],
    [4, 1],
    [5, 2]
  ]
  return kits[p.slot]
}

function options(t, p) {
  if (p.kind === 'drop') return dropParts(t, p)
  let result = stock(p).filter(n => t.m[n] < 3)
  result.push(6);
  return result
}

// n: сколько уровней даёт деталь, из ящика с самолёта сразу два
function fit(s, t, k, n = 1) {
  if (k === 6) {
    t.hp = min(t.cap, t.hp + 38);
    t.kits = min(3, t.kits + 1);
    t.special = min(4, t.special + 1)
  } else {
    let hp = t.cap;
    t.m[k] = min(3, t.m[k] + n);
    stats(t);
    t.hp = min(t.cap, t.hp + t.cap - hp + 12)
  }
  t.parts += n;
  s.metrics.parts += n
  tell(s, t, k === 6 ? L.restocked : modulesList[k][0] + L.lvl + t.m[k], 'good')
  if (t.id === 0 && s.human) s.offer = null
}

function choosePart(s, index, automatic = false) {
  if (!s.offer || !s.human || s.finished || s.tanks[0].hp <= 0) return
  let k = s.offer.choices[index]
  if (k === undefined) return
  fit(s, s.tanks[0], k, s.offer.p.kind === 'drop' ? 2 : 1)
  s.selection = { k, automatic }
}

function closestService(s,t,margin=0) {
  let p=null, best=Infinity
  for (let b of s.world.sites) {
    let d=d2(t,b)
    if (d<sq(b.r+margin) && d<best && siteAvailable(t,b,s.time)) {
      best=d
      p=b
    }
  }
  return p
}
function serviceInfo(s,t) {
  if (s.offer) return null
  let p=closestService(s,t) || closestService(s,t,12)
  if (!p) {
    let nearest=Infinity
    for (let site of s.world.sites) {
      let d=dist(t,site)
      if (site.ready!==Infinity && d<site.r+7 && d<nearest) {
        p=site
        nearest=d
      }
    }
  }
  if (!p) return null
  let gap=dist(t,p)-p.r, wait=1.5-(s.time-t.hurt)
  let ready=siteAvailable(t,p,s.time)
  let progress=t.service===p?t.progress:0
  let status=!ready ? '' : gap>=0 ? L.another+max(1,ceil(gap))+L.toEdge :
    abs(t.v)>3 ? L.brake : wait>0 ? L.underFire+wait.toFixed(1)+L.seconds :
    L.workLeft+max(0,siteDuration(p)-progress).toFixed(1)+L.seconds
  return {p,status,gap,ready,portion:progress/siteDuration(p)}
}

function service(s,t,dt) {
  if (s.human && t.id===0 && s.offer) return
  let p=closestService(s,t)
  if (t.service !== p) {
    t.progress = 0;
    t.service = p
  }
  if (!p || abs(t.v) > 3 || s.time - t.hurt < 1.5) {
    t.progress = 0;
    return
  }
  t.progress += dt
  if (t.progress < siteDuration(p)) return
  t.progress = 0;
  t.service = null
  if (p.kind === 'shop') {
    t.lastShop = p.id;
    t.era++;
    t.special = 4;
    t.kits = min(3,t.kits + 1)
    stats(t);
    t.hp = min(t.cap, t.hp + (t.era === 1 ? 168 : 56));
    t.breech = t.engine = t.track = 0
    p.ready = s.time + 7;
    s.metrics.upgrades++
    tell(s, t, L.newVehicle + frames[t.era].name, 'good', 4)
    effect(s, 'upgrade', t, ground(t.x, t.z) + 3)
  } else if (p.kind === 'repair') {
    t.hp = min(t.cap, t.hp + 134);
    t.kits = min(3, t.kits + 1);
    t.smokes = 2;
    t.special = 4;
    t.breech = t.track = t.engine = 0
    p.ready = s.time + 32;
    tell(s, t, L.repaired, 'good')
  } else {
    p.ready = p.kind === 'depot' ? s.time + 65 : Infinity
    if (p.kind === 'drop') {
      // Сначала полное снабжение, потом деталь на выбор
      p.by = t.id
      p.takenAt = s.time
      t.hp = min(t.cap, t.hp + dropRules.heal);
      t.kits = 3;
      t.smokes = 2;
      t.special = 4;
      t.breech = t.track = t.engine = 0
      earnHonor(s,t,'honorDrop');tally(s,t,'drop')
      s.metrics.drops++
      if (s.human) s.feed.unshift({ type: 'drop', at: s.time, by: t.name, name: t.name, who: L.airdrop, killer: t.id })
      if (t.id) tell(s, s.tanks[0], t.name + L.dropTaken)
    }
    if (p.kind === 'scrap' && t.ai.raid === p.id && p.killer !== t.id) {
      s.metrics.steals++
      if (p.killer===0 && visible(s,s.tanks[0],t)) tell(s,s.tanks[0],t.name+L.stole)
    }
    let choices = options(t, p)
    if (s.human && t.id === 0) {
      s.offer = {
        p,
        choices, expires: s.time + 6
      };
      return
    }
    let wants = [t.ai.preference, ...styles[t.ai.type].wants]
    if (s.level === 2) {
      if (!t.m[1]) wants.unshift(1)
      if (!t.m[0]) wants.unshift(0)
      if (t.m[0] && t.m[1] && !t.m[3]) wants.unshift(3)
    }
    let pick = t.hp < t.cap * .38 && t.kits === 0 ? 6 : wants.find(k => choices.includes(k)) ?? choices[0]
    fit(s, t, pick, p.kind === 'drop' ? 2 : 1)
  }
  t.ai.plan = 0
}

function destroy(s, t, by, power = 0, cause = L.zone) {
  if (t.loss) return
  // Сильный выстрел срывает башню, обычный в каждом четвёртом случае. Остов без башни ниже: укрытие из него хуже
  t.toss = !!by && (power >= .6 || (t.id * 7 + s.count) % 4 === 0)
  t.hp = 0;
  t.v = 0;
  t.loss = {
    rank: s.count--,
    at: s.time,
    by: by ? by.name : cause
  }
  if (by) by.kills++
  if(s.human&&!s.drill){
    s.streak=by?.id===0?(s.streak||0)+1:0
    if(s.streak===3)earnHonor(s,by,'honorTriple')
  }
  for(const id of t.contributors||[]){
    const helper=s.tanks[id]
    if(!helper||helper===by||helper===t||helper.hp<=0)continue
    helper.assists++
    if(s.human&&id===0){
      s.feed.unshift({type:'assist',name:t.name,at:s.time,by:L.assist,who:t.name})
      tell(s,helper,L.assist+' · '+t.name,'good')
    }
  }
  let gear = donor(t, by)
  let wreck=settleWreck(s,t)
  wreckCover(s.world, wreck)
  s.world.sites.push({
    kind: 'scrap',
    id: s.world.sites.length,
    r: 10,
    x: wreck.x,
    z: wreck.z,
    slot: gear.pool[0],
    ...gear,
    ready: 0,
    yaw: t.yaw, gun: t.gun, era: t.era, toss: t.toss, killer: by?.id, at: s.time
  })
  s.feed.unshift({
    at: s.time,
    by: by ? by.name : cause,
    name: t.name,
    who: t.toss && power>=.6 ? t.name+' · '+L.turretOff : t.name,
    turretOff: t.toss && power>=.6,
    victim: t.id,
    killer: by?.id
  })
  effect(s, 'blast', t, ground(t.x, t.z) + 1, 2)
  // Exploding ammunition shakes the walls next to it. They come down on the
  // next flight step, so a kill in progress is always recorded first.
  nearBlocks(s.world, t.x, t.z, 8, b => {
    if (b.hp>0 && hypot(max(0,abs(t.x-b.x)-b.w),max(0,abs(t.z-b.z)-b.l))<7 &&
        !(s.shaken??=[]).some(q => q[0]===b)) s.shaken.push([b,by])
    return false
  })
  if (t.id === 0) s.offer = null
  if (s.count === 1) {
    s.offer = null
    s.finished = true;
    s.winner = s.tanks.find(v => v.hp > 0)
  }
}

// Collision energy is measured along the line of contact. A fast pass
// alongside another hull, or two machines in convoy, costs no HP.
function ramMass(t){
  return [27,37,49][t.era]+1.5*t.m[1]
}
function ramLoss(t,other,face,closing){
  const share=2*ramMass(other)/(ramMass(t)+ramMass(other))
  const armor=[.60,1,1.12][face]*frames[t.era].armor[face]/t.armor[face]
  return min(floor(t.cap*.25),max(1,round((closing-6)*1.75*share*armor)))
}
function ram(s,t,u){
  const a=bearing(t,u)
  const toward=t.v*cos(t.yaw-a),against=-u.v*cos(u.yaw-a)
  const closing=toward+against
  if(closing<=6+1e-7 || t.hp<=0 || u.hp<=0)return
  // A continuous push is one hit. Re-arm only after physical separation.
  const key=min(t.id,u.id)*32+max(t.id,u.id)
  const pairs=s.ramPairs??=new Map()
  if(pairs.has(key))return
  pairs.set(key,[t,u])
  const frontT=protection(t,a+PI,false).face,frontU=protection(u,a,false).face
  let one=ramLoss(t,u,frontT,closing),two=ramLoss(u,t,frontU,closing)
  // In the last duel only, resolve a mutual knockout by remaining durability
  // relative to the hit, then momentum. Never finish with zero survivors.
  if(s.count===2 && t.hp<=one && u.hp<=two){
    const margin=t.hp*two-u.hp*one
    if(margin>0 || (margin===0 && toward*ramMass(t)>against*ramMass(u)))one=max(0,floor(t.hp-1))
    else two=max(0,floor(u.hp-1))
  }
  const m=s.metrics.ramming??={hits:0,kills:0,damage:0}
  m.hits++
  const mid={x:(t.x+u.x)/2,z:(t.z+u.z)/2}
  effect(s,'ram',mid,ground(mid.x,mid.z)+1.3,.48,clamp((closing-6)/22,.12,1))
  function damage(v,by,loss,face,dir){
    const amount=min(loss,ceil(v.hp))
    if(!amount)return 0
    v.hp-=amount
    v.hurt=s.time
    v.progress=0
    v.ai.plan=0
    v.threat={a:dir,at:s.time,amount,face}
    v.lastDamage={...v.threat,name:by.name,ram:true}
    ;(v.contributors??=new Set()).add(by.id)
    by.dealt+=amount
    tally(s,by,'ram')
    m.damage+=amount
    if(!s.metrics.first)s.metrics.first=s.time
    return amount
  }
  one=damage(t,u,one,frontT,a)
  two=damage(u,t,two,frontU,a+PI)
  for(const [v,by] of [[t,u],[u,t]]){
    if(v.hp<=0){
      earnHonor(s,by,'honorRam')
      destroy(s,v,by)
      v.loss.ram=true
      s.feed[0].who=v.name+' · '+L.ramHit
      s.feed[0].ram=true
      m.kills++
    }
  }
  if(s.human && (t.id===0||u.id===0)){
    const [own,hit]=t.id===0?[one,two]:[two,one]
    tell(s,s.tanks[0],L.ramHit+' · '+L.dmg+hit+' / −'+own,own>hit?'bad':'info')
  }
}

function drive(s, t, throttle, turn, dt) {
  let oldX = t.x,
    oldZ = t.z,
    road = roadDist(t.x, t.z) < 6
  let factor = t.track > 0 ? .14 : t.engine > 0 ? .47 : 1
  t.yaw = wrap(t.yaw + dt * t.turn * turn * (1 - .36 * abs(t.v) / t.top) * (t.track > 0 ? .3 : 1) * (t.v < -.6 ? -1 :
    1))
  let dx = sin(t.yaw),
    dz = -cos(t.yaw),
    ahead = ground(t.x + dx * 4, t.z + dz * 4) - ground(t.x, t.z)
  let goal = throttle * t.top * (road ? 1.12 : 1) * factor * clamp(1 - ahead * .1 * Math.sign(throttle), .74, 1.12)
  if(t.charge>0)goal=clamp(goal,-.4*t.top,.4*t.top)
  if(s.world.river){
    const d=depth(t.x,t.z)
    if(d>0&&!(bridgeAt(s.world,t.x,t.z)?.hp>0)){
      goal*=clamp(1-.61*d,.33,1)
    }
  }
  let rate = (abs(goal) < abs(t.v) || goal * t.v < 0 ? 17 : 8.8) * (1 + t.m[2] * .12)
  t.v += clamp(goal - t.v, -dt * rate, dt * rate)
  let x = t.x + dx * t.v * dt,
    z = t.z + dz * t.v * dt

  let contact=null
  function free(x, z, probe=false) {
    if (obstruct(s.world, x, z, 2.7)) return false
    for (let u of s.tanks)
      if (u !== t && u.hp > 0 && sq(u.x - x) + sq(u.z - z) < 25) {
        if(probe)contact=u
        return false
      }
    return true
  }
  if (free(x, z,true)) {
    t.x = x;
    t.z = z
  } else {
    if(contact)ram(s,t,contact)
    if(t.hp<=0)return
    if (free(x, t.z) && abs(dx) > .15) t.x = x
    else if (free(t.x, z) && abs(dz) > .15) t.z = z
    else t.v = 0
  }
  fellTrees(s, t)
  t.vx = (t.x - oldX) / dt;
  t.vz = (t.z - oldZ) / dt
}

function clearCharge(t){
  t.charge=t.chargeTime=0
}
function abortCharge(t){
  clearCharge(t)
  t.rearm=.4
  t.triggerLocked=true
}
function trigger(s,t,c,dt){
  if(t.rearm>0){
    t.rearm=max(0,t.rearm-dt)
    t.triggerLocked=!!c.hold
    if(t.rearm>1e-8)return false
  }
  const locked=t.triggerLocked
  if(!c.hold)t.triggerLocked=false
  if(locked||t.cd>0||s.time<=8){clearCharge(t);return false}
  if(c.hold){
    t.chargeTime+=dt
    t.charge=clamp((t.chargeTime-.2)/1.1,0,1)
    if(t.chargeTime<3-1e-8)return false
    t.triggerLocked=true
    return true
  }
  if(c.fire||(!c.auto&&t.chargeTime>0))return true
  clearCharge(t)
  return false
}
// A private firing exercise reuses the normal guns, armour and driving.
// Only relative angles and loadouts survive the transition. The live
// positions and RNG of the original battle are never passed to the drill.
function drillSetup(victim,shooter,shot){
  const pack=(t,dir)=>({era:t.era,m:t.m.slice(),angle:wrap(t.yaw-dir)})
  return {distance:clamp(round(shot.travel||dist(victim,shooter)),32,150),
    player:pack(victim,shot.a+PI),opponent:pack(shooter,shot.a)}
}
function prepareDrill(s,setup){
  const [me,enemy]=s.tanks
  s.tanks=[me,enemy];s.count=2
  s.time=9 // training skips the opening ceasefire
  updateZone(s)
  s.openingContact={id:1,at:s.time}
  s.openingUntil=s.time+6
  s.drops=[]
  s.world.sites=[]
  for(const [t,p] of [[me,setup.player],[enemy,setup.opponent]]){
    t.era=p.era;t.m=p.m.slice()
    stats(t)
    t.hp=t.cap
    t.cd=0
  }
  enemy.name=L.drillRival
  // A long shot may have come through a temporary gap in cover. Use
  // a clear firing lane on a fresh copy of the map at the same range.
  const R=rng(s.seed*73+11)
  function place(range){
    for(let i=0;i<90;i++){
      const heading=R()*TAU
      const center=point({x:0,z:0},R()*TAU,40+R()*360)
      Object.assign(me,point(center,heading,-range/2))
      Object.assign(enemy,point(center,heading,range/2))
      if(obstruct(s.world,me.x,me.z,7)||obstruct(s.world,enemy.x,enemy.z,6))continue
      if(!visible(s,me,enemy)||!visible(s,enemy,me)||!clearRay(s.world,me,enemy,1.4,1.4))continue
      me.yaw=wrap(heading+setup.player.angle)
      enemy.yaw=wrap(heading+PI+setup.opponent.angle)
      me.gun=heading
      enemy.gun=wrap(heading+PI)
      // A clear sight line does not guarantee a clear shell trajectory:
      // hills, low walls and overhanging cover can catch the projectile.
      if(traceShot(s,me,[enemy],enemy).target!==enemy||
         traceShot(s,enemy,[me],me).target!==me)continue
      const charged={...me,charge:1}
      if(traceShot(s,charged,[enemy],enemy).target!==enemy)continue
      return true
    }
    return false
  }
  // Recreate the longest range both crews can see at rest. Firing
  // flashes and moving targets can be detected farther in a live round.
  const range=min(setup.distance,me.spot-29,enemy.spot-29)
  if(!place(range)&&!place(min(range,80))&&!place(40))return false
  s.drill={start:s.time,end:s.time+25,range:round(dist(me,enemy)),goal:2}
  return true
}
function drillOrder(s,t){
  const me=s.tanks[0]
  if(!visible(s,t,me))return {aim:t.gun}
  const aim=bearing(t,me)
  return {aim,auto:true,lock:me,aimHeight:0,fire:s.time>=s.openingUntil&&abs(wrap(aim-t.gun))<.04}
}
function drillDone(s){
  return s.finished||s.tanks[0].penetrations>=s.drill.goal||s.time>=s.drill.end-1e-8
}

function step(s, input = {}) {
  if(activeTerrain!==s.world)useTerrain(s.world)
  if (s.finished) return
  let dt = rules.step
  if(s.ramPairs?.size)for(const [key,[t,u]] of s.ramPairs){
    if(t.hp<=0||u.hp<=0||d2(t,u)>sq(7))s.ramPairs.delete(key)
  }
  s.time += dt;
  if(s.human&&s.seed===3084&&s.openingUntil==null){
    const me=s.tanks[0]
    const contact=s.tanks.find(u=>visible(s,me,u))
    if(contact){
      s.openingUntil=s.time+6
      s.openingContact={id:contact.id,distance:dist(me,contact),at:s.time}
    }
  }
  updateZone(s)
  for (let list of [s.fx, s.clouds]) {
    for (let i = list.length - 1; i >= 0; i--)
      if ((list[i].life -= dt) <= 0) list.splice(i, 1)
  }
  for (let t of s.tanks) {
    if (t.hp <= 0) continue
    for (let k of ['cd', 'track', 'engine', 'breech', 'smokeCd', 'repairCd'])
      if (t[k] > 0) t[k] = max(0, t[k] - dt)
    let out = dist(t, s.zone) > s.zone.r || s.zone.r <= 0
    if (out) {
      let zoneDamage=dt * (s.zone.r === 0 ? 55 : s.zone.r < 80 ? 20 : s.zone.r < 300 ? 12 : 6)
      t.tookZone+=min(t.hp,zoneDamage)
      t.hp-=zoneDamage
      if (t.hp <= 0) {
        destroy(s, t, null);
        if (s.finished) return;
        continue
      }
    }
    let c = t.id === 0 && s.human ? input : s.drill ? drillOrder(s,t) : pilot(s, t, dt)
    if (c.height) {
      t.aimHeight = (t.aimHeight + 1) % 3
      tell(s, t, L.aimAt + [L.hullLower, L.turretLower, L.gearLower][t.aimHeight])
    }
    if (c.switchAmmo) {
      t.useSpecial = !t.useSpecial && t.special > 0
      tell(s, t, t.useSpecial ? L.sabotHint : L.apHint)
    }
    const discharge=trigger(s,t,c,dt)
    if (c.brake) t.v *= .55
    if (c.kit) repair(s, t)
    if (c.smoke) smoke(s, t)
    drive(s, t, c.brake ? 0 : c.drive || 0, c.turn || 0, dt)
    if(s.finished)return
    if(t.hp<=0)continue
    let limit = frames[t.era].slew * dt*(t.charge>0?.6:1)
    t.gun = wrap(t.gun + clamp(wrap((c.aim ?? t.gun) - t.gun), -limit, limit))
    if (discharge) {
      if (c.auto) {
        t.aimHeight = c.aimHeight;
        t.useSpecial = !!c.special && t.special > 0
      }
      shoot(s, t, c)
      clearCharge(t)
    }
    if(!s.drill)service(s, t, dt)
  }
  fly(s, dt)
  airdrop(s)
  if (s.offer && s.time + 1e-8 >= s.offer.expires) choosePart(s, 0, true)
}
