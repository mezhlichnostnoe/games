'use strict'
const frames = [{
  name: 'Барсук',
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
  name: 'Секач',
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
  name: 'Носорог',
  hp: 303,
  gun: 125,
  pen: 110,
  damage: 48,
  reload: 5.0,
  speed: 19.5,
  armor: [92, 58, 40],
  turn: 1.01,
  slew: 1.77
}]
const modulesList = [
  ['Ствол', '+8,5% урона · +8 пробития', 'ОГН'],
  ['Бронелисты', '+18 прочности · +6 лобовой брони', 'БРН'],
  ['Двигатель', '+12% скорости и разгона', 'ДВГ'],
  ['Приводы', '−10% времени зарядки', 'ЗАР'],
  ['Оптика', '+27 м обзора · меньше разброс', 'ОПТ'],
  ['Гусеницы', '+16% поворота · быстрее ремонт', 'ХОД']
]
const siteName = {
  wreck: 'Брошенная машина',
  depot: 'Склад запчастей',
  repair: 'Ремонтный пост',
  shop: 'Мастерская',
  scrap: 'Трофей'
}
const callsigns = 'Барс Иней Вектор Грач Шмель Зенит Пилот Атлас Ворон Кедр Оникс Сокол Дым Марс Маяк Буря'.split(' ')
const styles = [{
  name: 'Стрелок',
  wants: [4, 0, 3],
  range: 155,
  greed: .75,
  risk: .65
}, {
  name: 'Штурмовик',
  wants: [1, 3, 0],
  range: 53,
  greed: .48,
  risk: 1.15
}, {
  name: 'Механик',
  wants: [1, 2, 0],
  range: 100,
  greed: 1.22,
  risk: .91
}, {
  name: 'Фланкер',
  wants: [2, 0, 3],
  range: 87,
  greed: 1,
  risk: 1
}]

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
    kills: 0,
    hits: 0,
    penetrations: 0,
    guarded: 0,
    bounced: 0,
    frontHits: 0,
    sideHits: 0,
    rearHits: 0,
    tookZone: 0,
    fired: 0,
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
      task: 'Марш',
      lastSeen: -30
    }
  }
  stats(t);
  t.hp = t.cap;
  return t
}
const difficultyNames = ['Обучение', 'Стандарт', 'Ветераны']

function skillMode(s, level) {
  s.level = level
  for (let t of s.tanks) {
    const a = t.ai
    a.natural ??= a.skill
    a.skill = level === 0 ? a.natural * .71 : level === 2 ? min(.98, a.natural + .17) : a.natural
  }
}

function battle(seed = 1, human = true, southStart = false, level = 1) {
  let world = makeWorld(seed),
    R = rng(seed + 512)
  // Each match rotates the starting lineup. The first outing can use the south road.
  if (!southStart) world.spawns.push(...world.spawns.splice(0, seed % rules.players))
  let s = {
    world,
    R,
    seed,
    human,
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
      kits: 0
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
  return s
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

function effect(s, type, p, y, life = .5) {
  if (!s.human && !s.demo) return
  s.fx.push({
    type,
    dx:p.dx, dz:p.dz, material:p.material,
    x: p.x,
    z: p.z,
    y,
    life,
    span: life,
    at: s.time
  })
}

function repair(s, t) {
  if (t.kits <= 0 || t.repairCd > 0 || (!t.track && !t.engine && !t.breech && t.hp >= t.cap)) return
  t.kits--;
  t.repairCd = 13;
  t.safeUntil = s.time + 6;
  t.track = t.engine = t.breech = 0;
  t.hp = min(t.cap, t.hp + 54)
  s.metrics.kits++;
  tell(s, t, 'Ремкомплект использован', 'good')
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
  tell(s, t, 'Дымовая завеса • 9 с')
}

function siteAvailable(t, p, now) {
  if (p.ready > now) return false
  if (p.kind === 'shop') return t.lastShop !== p.id && t.era < 2 && t.parts >= (t.era ? 5 : 2)
  if (p.kind === 'repair') return t.hp < t.cap - 1 || t.kits < 2 || t.smokes < 2 || t.special < 4 || t.track + t
    .breech + t.engine > 0
  return true
}

function siteDuration(p) {
  return p.kind === 'shop' ? 5 : p.kind === 'repair' ? 3 : 1.6
}

function siteHint(t, p, now) {
  if (p.ready > now) return p.ready === Infinity ? 'Разобрано' : 'Через ' + ceil(p.ready - now) + ' с'
  if (p.kind === 'shop') return t.lastShop === p.id ? 'Нужна другая мастерская' : t.era === 2 ? 'Максимальная эпоха' :
    frames[t.era + 1].name + '  •  ' + t.parts + '/' + (t.era ? 5 : 2) + ' деталей'
  if (p.kind === 'repair') return siteAvailable(t,p,now) ? 'Ремонт • дым • боезапас' : 'Запасы полны'
  return stock(p).map(slotName).join(' / ') || 'Запасной комплект'
}

function slotName(k) {
  return k === 6 ? 'Ремкомплект' : modulesList[k][0]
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
  let result = stock(p).filter(n => t.m[n] < 3)
  result.push(6);
  return result
}

function fit(s, t, k) {
  if (k === 6) {
    t.hp = min(t.cap, t.hp + 38);
    t.kits = min(3, t.kits + 1);
    t.special = min(4, t.special + 1)
  } else {
    let hp = t.cap;
    t.m[k]++;
    stats(t);
    t.hp = min(t.cap, t.hp + t.cap - hp + 12)
  }
  t.parts++;
  s.metrics.parts++
  tell(s, t, k === 6 ? 'Запасы пополнены' : modulesList[k][0] + ' • ур. ' + t.m[k], 'good')
  if (t.id === 0 && s.human) s.offer = null
}

function choosePart(s, index, automatic = false) {
  if (!s.offer || !s.human || s.finished || s.tanks[0].hp <= 0) return
  let k = s.offer.choices[index]
  if (k === undefined) return
  fit(s, s.tanks[0], k)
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
  let status=!ready ? '' : gap>=0 ? 'Ещё '+max(1,ceil(gap))+' м до границы' :
    abs(t.v)>3 ? 'Тормозите' : wait>0 ? 'Под огнём · '+wait.toFixed(1)+' с' :
    'До готовности '+max(0,siteDuration(p)-progress).toFixed(1)+' с'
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
    tell(s, t, 'Машина заменена • ' + frames[t.era].name, 'good', 4)
    effect(s, 'upgrade', t, ground(t.x, t.z) + 3)
  } else if (p.kind === 'repair') {
    t.hp = min(t.cap, t.hp + 134);
    t.kits = min(3, t.kits + 1);
    t.smokes = 2;
    t.special = 4;
    t.breech = t.track = t.engine = 0
    p.ready = s.time + 32;
    tell(s, t, 'Ремонт завершён', 'good')
  } else {
    p.ready = p.kind === 'depot' ? s.time + 65 : Infinity
    if (p.kind === 'scrap' && t.ai.raid === p.id && p.killer !== t.id) {
      s.metrics.steals++
      if (p.killer===0 && visible(s,s.tanks[0],t)) tell(s,s.tanks[0],t.name+' забрал ваш трофей')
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
    fit(s, t, pick)
  }
  t.ai.plan = 0
}

function destroy(s, t, by) {
  if (t.loss) return
  t.hp = 0;
  t.v = 0;
  t.loss = {
    rank: s.count--,
    at: s.time,
    by: by ? by.name : 'Зона'
  }
  if (by) by.kills++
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
    yaw: t.yaw, gun: t.gun, era: t.era, killer: by?.id, at: s.time
  })
  s.feed.unshift({
    at: s.time,
    by: by ? by.name : 'Зона',
    who: t.name,
    victim: t.id,
    killer: by?.id
  })
  effect(s, 'blast', t, ground(t.x, t.z) + 1, 2)
  if (t.id === 0) s.offer = null
  if (s.count === 1) {
    s.offer = null
    s.finished = true;
    s.winner = s.tanks.find(v => v.hp > 0)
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
  let rate = (abs(goal) < abs(t.v) || goal * t.v < 0 ? 17 : 8.8) * (1 + t.m[2] * .12)
  t.v += clamp(goal - t.v, -dt * rate, dt * rate)
  let x = t.x + dx * t.v * dt,
    z = t.z + dz * t.v * dt

  function free(x, z) {
    if (obstruct(s.world, x, z, 2.7)) return false
    for (let u of s.tanks)
      if (u !== t && u.hp > 0 && sq(u.x - x) + sq(u.z - z) < 25) return false
    return true
  }
  if (free(x, z)) {
    t.x = x;
    t.z = z
  } else if (free(x, t.z) && abs(dx) > .15) t.x = x
  else if (free(t.x, z) && abs(dz) > .15) t.z = z
  else t.v = 0
  fellTrees(s, t)
  t.vx = (t.x - oldX) / dt;
  t.vz = (t.z - oldZ) / dt
}

function step(s, input = {}) {
  if (s.finished) return
  let dt = rules.step
  s.time += dt;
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
    let c = t.id === 0 && s.human ? input : pilot(s, t, dt)
    if (c.height) {
      t.aimHeight = (t.aimHeight + 1) % 3
      tell(s, t, 'Точка прицеливания • ' + ['корпус', 'башня', 'ходовая'][t.aimHeight])
    }
    if (c.switchAmmo) {
      t.useSpecial = !t.useSpecial && t.special > 0
      tell(s, t, t.useSpecial ? 'Подкалиберный • меньше урон' : 'Бронебойный снаряд')
    }
    if (c.brake) t.v *= .55
    if (c.kit) repair(s, t)
    if (c.smoke) smoke(s, t)
    drive(s, t, c.brake ? 0 : c.drive || 0, c.turn || 0, dt)
    let limit = frames[t.era].slew * dt
    t.gun = wrap(t.gun + clamp(wrap((c.aim ?? t.gun) - t.gun), -limit, limit))
    if (c.fire && t.cd <= 0 && s.time > 8) {
      if (c.auto) {
        t.aimHeight = c.aimHeight;
        t.useSpecial = !!c.special && t.special > 0
      }
      shoot(s, t, c)
    }
    service(s, t, dt)
  }
  fly(s, dt)
  if (s.offer && s.time + 1e-8 >= s.offer.expires) choosePart(s, 0, true)
}
