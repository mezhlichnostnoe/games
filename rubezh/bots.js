'use strict'

function direct(w, t, p) {
  let n = ceil(dist(t, p) / 5)
  for (let i = 1; i <= n; i++)
    if (obstruct(w, mix(t.x, p.x, i / n), mix(t.z, p.z, i / n), 3.4)) return false
  return true
}

function pathTo(s, t, p, label) {
  let a = t.ai
  if (a.task !== label || !a.goal || dist(a.goal, p) > 10 || !a.route.length || a.replan < s.time) {
    a.route = direct(s.world, t, p) ? [{
      x: p.x,
      z: p.z
    }] : route(s.world, t, p)
    a.replan = s.time + 3;
    a.goal = {
      x: p.x,
      z: p.z
    }
  }
  a.task = label
}

// The global kill feed identifies the owner. Only a visible opponent can contest salvage.
function disputed(s,t,p) {
  if (p.kind !== 'scrap' || p.killer == null || p.killer === t.id ||
      s.time-p.at > 36 || !clearRay(s.world,t,p,2.6,3.1) || masked(s,t,p)) return false
  return s.tanks.some(u => u!==t && d2(u,p)<78*78 && visible(s,t,u))
}

function bestSite(s, t, style) {
  let best = null,
    score = -Infinity,
    z = s.zone
  for (let p of s.world.sites) {
    if (!siteAvailable(t, p, s.time) || p.kind === 'scrap' && dist(t, p) > t.spot) continue
    let d = dist(t, p),
      edge = dist(z, p) - z.r
    if (edge > 0 && d > p.r) continue
    let value = p.kind === 'shop' ? 442 : p.kind === 'drop' ? 316 + (t.parts < 5 ? 40 : 0) - (t.hp < t.cap * .4 ? 130 : 0) : p.kind === 'repair' ?
      (1 - t.hp / t.cap) * 340 + (!t.kits ? 95 : 0) + (!t.smokes ? 60 : 0) - 120 :
      112 + (t.parts < 2 ? 135 : 0) + (stock(p).some(k => style.wants.includes(k) && t.m[k] < 3) ? 42 : 0) - min(t
        .parts * 8, 75)
    // A crew that can retreat has a reason to break off instead of trading to the death.
    if (p.kind === 'repair' && t.hp < t.cap*.58) value += 125
    let v = value - d - max(0, edge + 24) * 1.4 - max(0, dist(z.next, p) - z.next.r) * (z.closing ? .48 : .11)
    if (p.kind === 'scrap' && d>14 && (masked(s,t,p) || !clearRay(s.world,t,p,2.6,3.1))) continue
    if (p.kind === 'scrap') {
      v += 45*t.ai.risk
      if (style.greed*t.ai.risk > .75 && t.hp > .36*t.cap && disputed(s,t,p)) v += 225
    }
    if (p.kind === 'shop' && t.era === 1) {
      // A healthy flanker with an upgraded engine can keep its faster chassis.
      let keepSpeed = t.ai.type === 3 && t.m[2] && t.hp > t.cap*.5 && t.m[0]+t.m[3]>=1
      if (keepSpeed && d>p.r) continue
      v += 65
      // Avoid crossing the closing ring for a workshop when a nearer repair will do.
      if (z.closing && d>90 && dist(p,z.next)>z.next.r-10) v-=320
      if (t.ai.type===0 && t.m[4] && t.hp>t.cap*.68 && d>155 && z.r<310) v-=210
    }
    if (t.era === 1 && t.parts < 5 && p.kind !== 'repair') v += 100
    if (p.kind === 'shop' && t.ai.type === 3 && !t.era) v += 78
    if (p.kind === 'shop' && s.level === 2) v += 80
    if (p.kind==='shop' && t.ai.type===1 && d<185) v+=75
    if (p.kind === 'shop' && d > 180 && t.hp < t.cap * .46) v -= 170
    if (p.kind === 'drop') v += 110 * (t.ai.risk - 1)
    else if (p.kind !== 'shop' && p.kind !== 'repair' && stock(p).includes(t.ai.preference)) v += 29
    if (d < p.r) v += 78
    if (v > score) {
      score = v;
      best = p
    }
  }
  return score > -95 ? best : null
}

function proPosition(s, t, target) {
  // Prefer a position that still sees the target but breaks the sight line of
  // another gun. Use only enemies visible to this crew at decision time.
  let z = s.zone,
    seen = s.tanks.filter(u => u !== target && visible(s, t, u))
  let angle = bearing(t, target),
    pick = null,
    best = -Infinity,
    d = dist(t, target)
  for (let turn of [0, 1, -1, 1.57, -1.57, 2.3, -2.3]) {
    let q = point(t, angle + turn, turn === 0 ? 14 : 26)
    if (obstruct(s.world, q.x, q.z, 4) || dist(q, z) > z.r - 10 || !clearRay(s.world, q, target)) continue
    let a = bearing(q, target),
      face = protection(target, a, false)
    let score = 0
    if (face.face === 2) score += 44
    if (face.face === 1) score += 21
    if (face.thickness > t.pen) score -= 13
    if (ground(q.x, q.z) > ground(t.x, t.z)) score += 4
    if (direct(s.world, t, q)) score += 16
    if (d < 45 && dist(q, target) < 32) score -= 40
    if (d > 110 && dist(q, target) > d) score -= 15
    for (let other of seen)
      if (clearRay(s.world, q, other)) score -= 39
    if (score > best) {
      best = score;
      pick = q
    }
  }
  return pick
}

// The house between a crew and the place where its rival was last seen.
function shelter(w, t, p) {
  let d = dist(t, p), a = bearing(t, p), shell = {},
    from = ground(t.x, t.z) + 2.32, to = ground(p.x, p.z) + aimOffsets[0]
  if (d > 140) return null
  for (let k = 5; k < d; k += 1.5) {
    let q = point(t, a, k)
    if (cover(w, q.x, q.z, mix(from, to, k / d), q.x, q.z, undefined, shell))
      return shell.block?.hp > 0 && dist(shell.block, p) < 26 ? shell.block : null
  }
  return null
}

// With two or three survivors, crews without visual contact search
// the last fight, then cross the announced safe area on offset routes.
// No reads of the other tanks, their health, or the hidden final centre.
function lateSearch(s,t){
  const a=t.ai,z=s.zone
  const at=a.lastSeen
  let clue=null,label=L.search
  if(a.memory&&s.time-at<11&&dist(a.memory,z)<z.r-8)clue=a.memory
  if(a.sound&&s.time<a.sound.until+4&&(!clue||a.sound.until-5>at)&&dist(a.sound,z)<z.r-8){
    clue=a.sound;label=L.heard
  }
  if(clue&&dist(t,clue)>24&&!obstruct(s.world,clue.x,clue.z,3.4)){
    pathTo(s,t,clue,label)
    return
  }
  const center=z.next.r>12?z.next:z
  const span=min(s.count===2?27:44,center.r*.43)
  if(!a.sweep||dist(a.sweep,t)<12||dist(a.sweep,center)>span+10||
     a.sweep.until<=s.time||obstruct(s.world,a.sweep.x,a.sweep.z,3.4)){
    const angle=bearing(t,center)+a.side*(.34+.65*a.patience)
    a.sweep=null
    for(const delta of [0,.7,-.7,1.4,-1.4,2.1,-2.1,PI]){
      const q=point(center,angle+delta,span)
      if(dist(t,q)<10||obstruct(s.world,q.x,q.z,4))continue
      a.sweep={...q,until:s.time+max(6,dist(t,q)/10+3)}
      break
    }
  }
  if(a.sweep)pathTo(s,t,a.sweep,L.patrol)
  else pathTo(s,t,center,L.toCircle)
}

function sense(s, t) {
  let a = t.ai,
    style = styles[a.type],
    z = s.zone,
    R = s.R
  let target = null,
    best = -1
  for (let u of s.tanks) {
    if (!visible(s, t, u)) continue
    let d = dist(t, u)
    // Long-range crews avoid announcing a position while still looking for parts.
    if (u !== a.target && t.parts < 3 && d > max(74, 78 * style.risk * a.risk) &&
        s.time - t.hurt > 5 && s.time - u.shot > 3 && z.r > 330) continue
    let score = 315 - d + (u === a.target ? 58 : 0) + (1 - u.hp / u.cap) * 80
    if (a.rival === u.id && s.time < a.grudgeUntil)
      score += 42 + (1-a.patience) * 104 * style.risk
    if (s.time - u.shot < 1.6) score += 15
    if (s.level === 2) {
      if (u.hp < t.damage) score += 95
      if (abs(wrap(u.gun - bearing(u, t))) < .21) score += 45
      if (u.track > 0 || u.engine > 0) score += 21
    }
    // Tanks outside the crew's scan sector require a second look.
    if (u !== a.target && d > 85 && abs(wrap(bearing(t, u) - t.gun)) > 1.83 && s.time - u.shot > 3 && s.time - t.hurt >
      3) {
      a.scan ??= {}
      if (!a.scan[u.id] || s.time > a.scan[u.id] + 4) a.scan[u.id] = s.time + 1.2 - .62 * a.skill
      if (s.time < a.scan[u.id]) continue
    }
    if (score > best) {
      best = score;
      target = u
    }
  }
  if (target && a.target !== target) {
    a.focus = s.time + 2.2 - clamp(a.skill,0,1)
    a.aimUntil = 0;
    a.plan = 0
  }
  a.target = target
  if (target) {
    a.memory = {
      x: target.x,
      z: target.z
    };
    a.lastSeen = s.time
    a.memoryId = target.id
    if (!a.aimUntil || s.time > a.aimUntil) {
      // Hold the same estimate through the trigger squeeze. A bad lead can miss.
      a.aimUntil = s.time + .38 + R() * .55
      a.drift = (R() + R() - 1) * (.123 - .069 * a.skill) * (1 + .46 * abs(t.v) / t.top) * .84 ** t.m[4] * (s.level === 0 ? 1.35 : s.level === 2 ?
        .75 : 1)
      a.lead = s.level === 2 ? .87 + .2 * (R() - .5) : (.25 + .6 * a.skill) + .48 * (R() - .5)
      a.vx = target.vx;
      a.vz = target.vz
    }
  }
  // Risk-tolerant crews finish a repair or a favourable duel near the edge.
  let gamble = t.hp > t.cap * .59 && a.risk > 1 && z.r > 58 &&
    (t.progress > 0 || target && target.hp < t.damage * 1.36 && t.cd < 2.7)
  let danger = dist(t, z) > z.r - (gamble ? -15 : max(8, z.r * (.03 + .08 * a.patience)))
  // A claimed crate is public news. Release a guard immediately when
  // sight is lost. A hidden tank must never keep the crew on sentry duty.
  const stale=a.supply?.takenAt || (a.guard && (!target || d2(target,a.guard)>sq(32)))
  if (!danger && !stale && s.time < a.plan) return
  a.plan = s.time + .6 + R() * .65
  let p = bestSite(s, t, style)
  let steal = p && p.kind === 'scrap' && style.greed*a.risk > .75 &&
    t.hp > .36*t.cap && !danger && dist(t,p)<92 && disputed(s,t,p)
  if(s.count<=3&&!danger&&z.r>18&&!t.progress){
    // Keep nearby service stops, valuable cargo and urgent repairs.
    // Skip the long supply runs that separate the last crews.
    const radius=s.count===2?70:100
    const near=p&&dist(t,p)<p.r+8
    const useful=p&&dist(t,p)<radius&&
      (p.kind==='shop'||p.kind==='drop'||p.kind==='repair'&&t.hp<t.cap*.45)
    if(!near&&!useful&&!steal)p=null
  }
  let d = target ? dist(t, target) : Infinity
  a.guard=null
  a.supply=p?.kind==='drop'?p:null
  a.stop = false;
  a.reverse = false
  // Only hold a lane when a visible rival is actually approaching the
  // prize. Reloading or taking damage sends the crew back to manoeuvring.
  if (!danger && a.supply && target && d2(target,p)<sq(32) &&
      (a.type===0 || a.patience>.68) && t.cd<1.35 && t.hp>t.cap*.45 &&
      s.time-t.hurt>2 && d>38 && dist(t,p)>32 && dist(t,p)<130) {
    a.guard=p
    a.stop=true
    pathTo(s,t,target,L.aim)
  } else if (steal && dist(t,p)>p.r) {
    if (a.raid !== p.id) {
      a.raid = p.id
      s.metrics.raids++
    }
    pathTo(s,t,p,L.raid)
  } else if (p && t.era === 1 && t.parts < 5 && (!target || d>60) && !danger && dist(t,p) > p.r && dist(t,p)<130 && p.kind!=='repair') {
    pathTo(s,t,p,L.assembly)
  } else if (danger) {
    let dest = point(z.next, bearing(z.next, t), z.next.r * .52)
    if (obstruct(s.world, dest.x, dest.z, 4)) dest = z.next
    pathTo(s, t, dest, L.toCircle)
  } else if (p && dist(t, p) < p.r && (!target || d > 80 || t.progress > 1 || steal) && s.time - t.hurt > 1.6) {
    a.stop = true;
    pathTo(s, t, p, L.install)
  } else if (p && p.kind==='repair' && t.hp < t.cap*.56 && dist(t,p)<175 && (!target || d>45 || t.cd>1)) {
    pathTo(s,t,p,L.repairRoute)
  } else if (p && p.kind==='drop' && dist(t,p) > p.r && dist(t,p) < 150 && (!target || d > 44) && t.hp > t.cap*.45) {
    pathTo(s,t,p,L.dropRoute)
  } else if (p && p.kind==='shop' && dist(t,p) < 96 && (!target || d > 32) && t.hp > t.cap*.38) {
    pathTo(s,t,p,L.breakthrough)
  } else if (target && (d < 88 * style.risk * a.risk || s.time - t.hurt < 4 || !p || dist(t, p) > 110 * style.greed)) {
    let angle = bearing(t, target)
    let weak = t.hp < t.cap * .36
    if ((weak || t.cd > 1.8) && d < min(115, style.range + 26) && z.r > 52) {
      // Search actual line-of-sight breaks behind nearby hard cover.
      let refuge = null,
        score = 1e5
      for (let b of s.world.blocks) {
        if (d2(b, t) > 3600) continue
        let q = point(b, bearing(target, b), max(b.w, b.l) + 7)
        if (obstruct(s.world, q.x, q.z, 4) || dist(q, z) > z.r - 8 || clearRay(s.world, q, target)) continue
        let v = dist(q, t);
        if (v < score) {
          score = v;
          refuge = q
        }
      }
      if (refuge) {
        pathTo(s, t, refuge, L.cover);
        return
      }
      if (abs(wrap(angle - t.yaw)) < .8 && d < 46) {
        a.reverse = true;
        pathTo(s, t, target, L.retreat);
        return
      }
    }
    if ((s.level === 2 || a.type===1 && a.skill>.5) && t.cd > 1.6 && d < 136 && z.r > 55 && t.hp > t.cap * .35) {
      let q = proPosition(s, t, target)
      if (q) {
        pathTo(s, t, q, L.maneuver);
        return
      }
    }
    if (d > style.range + 24) {
      let q = point(target, angle + PI, style.range * .7)
      pathTo(s, t, obstruct(s.world, q.x, q.z, 4) ? target : q, L.approach)
    } else if (t.cd < 1.2 && a.type !== 3) {
      a.stop = true;
      pathTo(s, t, target, L.aim)
    } else {
      let side = a.side
      if (a.type === 3) {
        // Flankers prefer the side closer to the enemy rear.
        let left = point(t, angle - 1.23, 38),
          right = point(t, angle + 1.23, 38)
        let rear = point(target, target.yaw, -20)
        side = dist(left, rear) < dist(right, rear) ? -1 : 1
      }
      let q = point(t, angle + side * (d < style.range * .6 ? 2 : 1.27), 34)
      if (dist(q, z) > z.r - 6 || obstruct(s.world, q.x, q.z, 4)) {
        a.side = -side;
        q = point(t, angle + a.side * 1.3, 27)
      }
      pathTo(s, t, q, L.flank)
    }
  } else if (!target && a.memory && a.memoryId === a.rival && a.rival != null &&
      s.time < a.grudgeUntil && s.time-a.lastSeen < 6 && style.risk*a.risk>.88 &&
      t.hp>t.cap*.44 && dist(a.memory,z)<z.r-16 && dist(t,a.memory)>17) {
    if (a.pursuitUntil !== a.grudgeUntil) { s.metrics.chases++; a.pursuitUntil=a.grudgeUntil }
    pathTo(s,t,a.memory,L.chase)
  } else if (s.count<=3&&!target&&!p&&z.r>18&&!t.progress) {
    lateSearch(s,t)
  } else if (!target && a.memory && s.time - a.lastSeen < 3.7 && style.risk > .92 && t.hp > t.cap * .56 && (t.era || t
      .parts < 2) && dist(a.memory, t) > 16) {
    pathTo(s, t, a.memory, L.search)
  } else if (!target && t.parts > 4 && a.sound && a.sound.until > s.time && a.type !== 2 && t.hp > t.cap * .74 &&
    dist(a.sound, z) < z.r && (!p || dist(t, p) > 82) && dist(a.sound, t) < 227) {
    pathTo(s, t, a.sound, L.heard)
  } else if (p) pathTo(s, t, p, L.stock)
  else if (a.memory && s.time - a.lastSeen < 5) pathTo(s, t, a.memory, L.search)
  else if (a.sound && a.sound.until > s.time) pathTo(s, t, a.sound, L.heard)
  else {
    if (!a.patrol || dist(a.patrol, t) < 15 || dist(a.patrol, z) > z.r)
      a.patrol = point(z.next, R() * TAU, z.next.r * (.16 + .62 * R()))
    pathTo(s, t, a.patrol, L.patrol)
  }
}
// Probe corridors around the hull. A simple reverse manoeuvre is not
// sufficient if a new wreck has closed the road behind this tank.
function escapeHeading(s, t, goal, failed=null) {
  let best = -Infinity,
    heading = t.yaw + PI
  for (let i = 0; i < 24; i++) {
    let a = TAU * i / 24,
      dx = sin(a),
      dz = -cos(a),
      free = 0
    for (let k = .35; k <= 12; k += .65) {
      let x = t.x + dx * k,
        z = t.z + dz * k
      if (obstruct(s.world, x, z, 2.72)) break
      if (s.tanks.some(u => u !== t && u.hp > 0 && sq(x - u.x) + sq(z - u.z) < 25)) break
      free = k
    }
    let v = free + cos(a - goal) * min(free * .3, 2) + abs(cos(a - t.yaw)) * .6
    // On a retry, avoid the failed corridor even if the moving hull
    // has just cleared the first sample. Favour separation over facing.
    if(failed!==null && free>0){
      v-=5*max(0,cos(a-failed))
      for(const u of s.tanks)if(u!==t&&u.hp>0&&d2(t,u)<sq(6))
        v-=2*cos(a-bearing(t,u))
    }
    if (v > best) {
      best = v;
      heading = a
    }
  }
  // Two hulls less than a centimetre from contact can leave a slot
  // narrower than our 15 degree scan. Try the bisector pointing out of
  // the pinch. Check the actual first centimetre, not just the far end.
  if(best<=.61){
    const close=s.tanks.filter(u=>u!==t&&u.hp>0&&d2(u,t)<sq(5.36))
    // A wreck and a tank can pinch the hull in exactly the same way.
    nearBlocks(s.world,t.x,t.z,6,b=>{
      if(b.roundHull&&d2(t,b)<sq(b.w+3.06))close.push(b)
      return false
    })
    for(let i=0;i<close.length;i++)for(let j=i+1;j<close.length;j++){
      const first=bearing(t,close[i]),second=bearing(t,close[j])
      const out=first+wrap(second-first)*.5+PI
      for(const a of [out,out+PI]){
        let free=true
        for(const k of [.01,.1,.35,.7,1.5,2,3,4,5]){
          const q=point(t,a,k)
          if(obstruct(s.world,q.x,q.z,2.7)||s.tanks.some(u=>u!==t&&u.hp>0&&d2(q,u)<25)){
            free=false;break
          }
        }
        if(free)return a
      }
    }
  }
  return heading
}

// At point blank range the crew does not have to stay parked after
// firing. Allow a short reverse only toward a clear, safe patch. This is
// an ordinary driving order: no extra grip, speed, spotting or free turn.
function reverseLane(s,t){
  for(let i=1;i<=10;i++){
    const p=point(t,t.yaw,-i)
    if(dist(p,s.zone)>=s.zone.r-6 || obstruct(s.world,p.x,p.z,3.1) ||
       s.tanks.some(u=>u!==t&&u.hp>0&&d2(p,u)<25))return false
  }
  return true
}

// Steer onto the axis before entering a narrow crossing. A long straight
// stretch of road can be represented by only its far end in the A* route.
function crossingAim(w,t,p){
  if(!w.river.near[indexAt(t.x,t.z)])return null
  for(const lane of w.crossings){
    const side=lane.yaw?t.z-lane.z:t.x-lane.x
    const along=lane.yaw?t.x-lane.x:t.z-lane.z
    if(abs(side)>19||abs(along)>36)continue
    const end=lane.yaw?p.x-lane.x:p.z-lane.z
    const offset=lane.yaw?p.z-lane.z:p.x-lane.x
    if(abs(along)>12&&(along*end>0||abs(offset)>10))continue
    if(abs(along)<=12&&abs(side)>lane.w+1)continue
    const limit=lane.kind==='bridge'?1.45:4.8
    let goal
    if(abs(along)>=12&&abs(side)>limit){
      goal=Math.sign(along)*max(16,min(22,abs(along)-5))
    }else goal=(Math.sign(end)||-Math.sign(along)||1)*22
    return {x:lane.x+(lane.yaw?goal:0),z:lane.z+(lane.yaw?0:goal)}
  }
  return null
}

function pilot(s, t, dt) {
  let a = t.ai
  a.react -= dt
  if (a.react <= 0) {
    sense(s, t);
    a.react = .16 + s.R() * .15
  }
  while (a.route.length > 1 && dist(t, a.route[0]) < 5) a.route.shift()
  let p = a.route[0] || s.zone,
    lane = s.world.river&&crossingAim(s.world,t,p),
    angle = bearing(t, lane||p),
    d = dist(t, p)
  let delta = wrap(angle - t.yaw)
  let turn = clamp(delta * 2.3, -1, 1),
    drive = abs(delta) > 1.23 ? 0 : abs(delta) > .52 ? .48 : 1
  // Impatient drivers occasionally brake too late at a bend. Never override recovery.
  if (!lane && a.route.length>1 && d<12 && t.v>12 && !a.stop && !a.reverse && !a.escape &&
      a.task!==L.toCircle && s.time>(a.nextSlip||0) && abs(wrap(bearing(p,a.route[1])-t.yaw))>.52) {
    a.nextSlip=s.time+17
    if (s.R() < (.15 + .65*(1-a.skill))*(1-a.patience)) {
      a.lateUntil=s.time+.38
      s.metrics.slips++
    }
  }
  if (a.route.length > 1 && d < 11) drive = min(drive, .55)
  if (s.time<a.lateUntil && a.task!==L.toCircle) {
    turn*=.22
    drive=max(drive,.74)
  }
  if (a.route.length === 1 && d < 15) drive = min(drive, d < 5 ? 0 : .49)
  if(lane){
    const err=abs(delta)
    drive=err>.74?0:err>.28?.31:dist(t,lane)<10?.35:.77
    turn=clamp(delta*3.5,-1,1)
  }
  if (a.stop) {
    drive = 0;
    turn = 0
    if (a.target && a.task === L.aim && abs(t.v) < 2 && visible(s,t,a.target)) {
      let angle = wrap(bearing(t, a.target) - t.yaw + a.side * .32)
      turn = clamp(angle * 1.85, -1, 1)
    }
  }
  if (a.reverse) {
    drive = -.58;
    turn = -turn
  }
  if (abs(drive) > .3 && hypot(t.vx, t.vz) < .6 && !t.track) a.stuck += dt
  else a.stuck = max(0, a.stuck - 2 * dt)
  // Two drivers pressing into each other should disengage before the
  // normal wall timeout. Stagger their responses by temperament. Probe
  // the driven end only, without acquiring a target through smoke.
  let blockedByTank=false
  if(a.stuck>.28 && a.escape<=0 && abs(drive)>.3 && !t.track && hypot(t.vx,t.vz)<.6){
    const ahead=point(t,t.yaw,Math.sign(drive)*.35)
    blockedByTank=s.tanks.some(other=>other!==t&&other.hp>0&&d2(ahead,other)<25)
  }
  if (a.stuck > (blockedByTank ? .28+.16*a.patience : .68) && a.escape <= 0) {
    a.escape = 2.45;
    a.exitBlocked=0
    a.exitDrive=false
    a.retried=false
    a.exit = escapeHeading(s, t, angle);
    a.origin = {
      x: t.x,
      z: t.z
    };
    a.stuck = 0
    a.back = abs(wrap(a.exit - t.yaw)) > PI / 2
    a.side *= -1
  }
  if (a.escape > 0) {
    // Only count drive commands that actually failed. A turn in place,
    // a damaged track and normal acceleration are not a second jam.
    if(a.exitDrive&&!t.track&&hypot(t.vx,t.vz)<.6)a.exitBlocked+=dt
    else a.exitBlocked=0
    if(!a.retried && a.exitBlocked>.2){
      a.retried=true
      a.exit=escapeHeading(s,t,angle,a.exit)
      a.back=abs(wrap(a.exit-t.yaw))>PI/2
      a.exitBlocked=0
    }
    let error = wrap(a.exit + (a.back ? PI : 0) - t.yaw)
    drive = abs(error) < .16 ? (a.back ? -.59 : .71) : 0
    turn = clamp(error * 4, -1, 1) * (t.v < -.6 ? -1 : 1)
    a.exitDrive=drive!==0
    a.escape -= dt;
    a.stuck = 0
    if (dist(a.origin, t) > 7 || a.escape <= 0) {
      a.escape = 0;
      a.plan = 0;
      a.replan = 0
    }
  }
  // Brake on the near edge of the 11 m service ring. Driving right to
  // the marker means hitting the solid cargo before the next decision.
  const cargo=a.supply
  if(cargo && !cargo.takenAt && !a.escape && !a.reverse && a.goal &&
     d2(a.goal,cargo)<1 && a.task!==L.toCircle && !a.guard && t.v>=0 &&
     (s.time-t.hurt>=1.5 || !a.target)){
    const gap=dist(t,cargo)
    if(gap<9.7 && closestService(s,t)===cargo)drive=turn=0
    else if(gap<20 && drive>0)drive=min(drive,Math.sqrt(max(0,32*(gap-6)))/t.top)
  }
  // On the introductory road let the first crew finish its workshop stop.
  if(s.human&&s.seed===3084&&t.id===1&&t.era&&s.time<36&&
     s.time<(s.openingContact?.at??Infinity)+1){drive=turn=0}
  let u = a.target,
    aim = a.memory && s.time - a.lastSeen < 3 ? bearing(t, a.memory) : angle
  let fire = false, knock = false
  // A rival who slips behind a house is not safe there. Bold crews keep the
  // gun on the spot for a while and knock the house down.
  if (!u && a.memory && s.level > 0 && a.type > 0) {
    if (a.lostAt !== a.lastSeen) {
      a.lostAt = a.lastSeen
      a.knocks = 0
      a.wall = a.memoryId != null && shelter(s.world, t, a.memory)
    }
    if (a.wall?.hp > 0 && s.time - a.lastSeen < 14 && a.knocks < 6 && !t.progress && s.time - t.hurt > 1) {
      aim = bearing(t, a.memory)
      if (t.cd <= 0 && s.time > 14 && abs(wrap(aim - t.gun)) < .025 && shelter(s.world, t, a.memory) === a.wall) {
        knock = true
        a.knocks++
      }
    }
  }
  if (u && u.hp > 0 && visible(s, t, u)) {
    let flight = dist(t, u) / velocity(t.charge)
    let lead = {
      x: u.x + a.vx * flight * a.lead,
      z: u.z + a.vz * flight * a.lead
    }
    aim = bearing(t, lead) + a.drift
    let err = abs(wrap(aim - t.gun))
    fire = err < .031 && s.time > a.focus && t.cd <= 0 && s.time > 8 + .84 * (1 - a.skill) + a.patience * 2
  }
  let kit = t.hp < t.cap - 57 || t.track > 1 || t.engine > 3 || t.breech > 2
  let smoke = t.hp < t.cap * (.39 + .26 * a.patience) && s.time - t.hurt < 1.4 && t.cd > .25 && a.target
  if (a.task === L.raid && u && d2(t,a.goal)<32*32 && s.time-t.hurt<5) smoke=true
  if (a.task === L.repairRoute && u && s.time-t.hurt<2) smoke = true
  if ((s.level === 2 || a.type === 2 || a.type===1 || a.patience > .55) && t.service && t.service.kind === 'shop' && u && t.smokes > 0 && t.progress < .4) smoke = true
  let aimHeight = 0,
    special = false
  if(fire&&u.id===0&&s.human&&s.seed===3084&&s.time<(s.openingUntil??Infinity))fire=false
  if (fire && s.time < a.nextFire) fire = false
  // Commit to a long shot only from a stationary firing position.
  // Losing sight or switching targets cancels the charge, never fires blind.
  let hold=false
  if(t.chargeTime&&(!u||a.charging!==u.id||!fire)){
    clearCharge(t)
    a.charging=null
  }
  if(fire&&u&&s.level>0&&abs(t.v)<2&&dist(t,u)>120&&!a.escape&&
      (a.stop||abs(drive)<.1||t.chargeTime>0)&&t.charge<.999){
    a.charging=u.id
    drive=0
    hold=true
    fire=false
  }
  if(a.pullAway){
    const move=a.pullAway
    if(s.time>move.end||t.track||a.escape||t.progress>0||a.task===L.toCircle||
       dist(t,move)>5||!reverseLane(s,t)){
      a.pullAway=null
      a.plan=0
    }else if(s.time>=move.start){
      drive=-.5
      turn=0
    }
  }
  if (fire && u) {
    if(a.stop&&a.task===L.aim&&!t.track&&!a.escape&&t.progress===0&&d2(t,u)<sq(9)){
      // Let the current shot go first, then reconsider while reloading.
      a.plan=0
      if(abs(wrap(bearing(t,u)-t.yaw))<.85 && reverseLane(s,t)){
        const start=s.time+.12+.22*a.patience
        a.pullAway={x:t.x,z:t.z,start,end:start+1.1}
      }
    }
    a.nextFire = s.time + t.reload + (s.level === 0 ? 1.1 + 1.2 * a.patience : 0)
    let direction = bearing(t, u),
      armor = protection(u, direction, false).thickness
    let turret = protection(u, direction, true).thickness
    if (armor > turret + 10 && a.skill > .52) {
      aimHeight = 1;
      armor = turret
    } else if (s.level === 2) {
      if (armor > t.pen && turret < armor) {
        armor = turret;
        aimHeight = 1
      } else if (abs(u.v) > 9 && u.safeUntil < s.time) aimHeight = 2
    } else if (s.R() < .16) aimHeight = abs(u.v) > 4 ? 2 : 1
    // Only the turret shows over a collapsed house or a dead hull.
    if (aimHeight !== 1 && !clearRay(s.world, t, u, 2.32, aimOffsets[aimHeight])) {
      aimHeight = 1
      armor = turret
    }
    special = (s.level !== 0 || a.skill > .4) && armor > t.pen * (.98 - .00054 * dist(t, u))
  }
  return {
    aim,
    drive,
    turn,
    fire: fire || knock, hold,
    special,
    aimHeight,
    auto: true,
    lock: u,
    kit,
    smoke
  }
}
