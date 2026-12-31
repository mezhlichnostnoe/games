'use strict'

function masked(s, a, b) {
  if (!s.clouds.length) return false
  let dx = b.x - a.x,
    dz = b.z - a.z,
    dd = dx * dx + dz * dz
  if (dd < 81) return false
  for (let c of s.clouds) {
    let k = clamp(((c.x - a.x) * dx + (c.z - a.z) * dz) / dd, 0, 1)
    if (sq(c.x - a.x - dx * k) + sq(c.z - a.z - dz * k) < c.r * c.r) return true
  }
  return false
}

// Slab intersection on a finite segment, in the hull or turret coordinate system.
function crossesBox(x,z,y,dx,dz,dy,c,s,width,front,back,low,high) {
  let lo = 0, hi = 1
  for (let axis = 0; axis < 3; axis++) {
    let p = axis === 0 ? x*c + z*s : axis === 1 ? x*s - z*c : y,
      dp = axis === 0 ? dx*c + dz*s : axis === 1 ? dx*s - dz*c : dy,
      left = axis === 0 ? -width : axis === 1 ? -back : low,
      right = axis === 0 ? width : axis === 1 ? front : high
    if (abs(dp) < 1e-9) {
      if (p < left || p > right) return false
    } else {
      let u = (left-p)/dp, v = (right-p)/dp
      lo = max(lo,min(u,v))
      hi = min(hi,max(u,v))
      if (lo > hi) return false
    }
  }
  return true
}

function cover(w, x, z, y, px=x, pz=z, py=y, shell=null) {
  if(w.river&&w.river.near[indexAt(x,z)]){
    const b=bridgeAt(w,x,z)
    if(b?.hp>0&&y<=b.y){
      if(shell){shell.block=b;shell.material='wood'}
      return true
    }
    if(y<=w.river.level&&depth(x,z)>0){
      if(shell)shell.material='water'
      return true
    }
  }
  if (y <= landHeight(x, z)) {
    if (shell) shell.material='soil'
    return true
  }
  let list = w.cells[bucket(z) * BN + bucket(x)]
  for (let b of list) {
    if (!b.shape) {
      if (abs(b.x-x) <= b.w && abs(b.z-z) <= b.l && y < b.y+b.h) {
        if (shell) {
          shell.material=b.kind==='park' ? 'metal' : 'stone'
          shell.block=b
        }
        return true
      }
      continue
    }
    if (abs(x-b.x)>7.1 || abs(z-b.z)>7.1 || min(y,py)>b.y+b.h) continue
    let {d,c,s,tc,ts} = b.shape, u=x-b.x, v=z-b.z, h=y-b.y
    if (crossesBox(u,v,h,px-x,pz-z,py-y,c,s,d[0],d[1],d[1],-3,d[2]) ||
        crossesBox(u,v,h,px-x,pz-z,py-y,tc,ts,d[3],d[4],d[5],d[2],d[6])) {
      if (shell) shell.material='metal'
      return true
    }
  }
  return false
}

function clearRay(w, a, b, h1 = 2.6, h2 = 2.1) {
  let n = ceil(dist(a, b) / 3.2),
    u = ground(a.x, a.z) + h1, v = ground(b.x, b.z) + h2,
    px=a.x, pz=a.z, py=u
  for (let i = 1; i <= n; i++) {
    let k = i / n, x=mix(a.x,b.x,k), z=mix(a.z,b.z,k), y=mix(u,v,k)
    if (cover(w,x,z,y,px,pz,py)) return false
    px=x; pz=z; py=y
  }
  return true
}

// Smoke drifts 12 m into the playable circle. It reduces the range of
// the sight line once, regardless of which end (or both) is in the smoke.
function inFireHaze(z,t){
  const d=d2(z,t)
  return z.r>0&&d<=z.r*z.r&&d>=sq(max(0,z.r-12))
}

function visible(s, a, b) {
  const flare=b.lastPower&&s.time-b.shot<3
  if (a===b||b.hp<=0||d2(a,b)>(flare?max(250,a.spot+35):a.spot+35)**2)return false
  let range = a.spot + (s.time - b.shot < 3 ? 35 : 0) - (abs(b.v) < 1 && s.time - b.shot > 4 ? 28 : 0) - (camouflaged(s,
    b) ? 42 : 0)
  // The first identification on the training road is at medium range.
  // After contact normal optics apply to every subsequent sighting.
  if(s.seed===3084&&s.human&&a.id===0&&!s.openingContact)range=min(range,115)
  if(flare)range=max(range,mix(range,250,b.lastPower))
  if(inFireHaze(s.zone,a)||inFireHaze(s.zone,b))range*=.5
  return d2(a, b) <= range * range && !masked(s, a, b) && clearRay(s.world, a, b)
}

function velocity(power=0){return rules.shotSpeed*(1+.30*power)}
function intercept(t, u) {
  const speed=velocity(t.charge)
  let flight = dist(t, u) / speed
  flight = hypot(u.x+u.vx*flight-t.x,u.z+u.vz*flight-t.z)/speed
  return {
    x: u.x + u.vx * flight,
    z: u.z + u.vz * flight
  }
}
// Assist only in elevation. The player still has to lead horizontally.
function targetAt(s, t, a, contacts) {
  let best = null,
    delta = Infinity
  for (let u of contacts || s.tanks) {
    if (!contacts && !visible(s, t, u)) continue
    let d = dist(t, u),
      e = abs(wrap(bearing(t, u) - a)) * d
    if (e < max(5, 1 + d * .09) && e < delta) {
      best = u;
      delta = e
    }
  }
  return best
}
const aimZones = localized(()=>[L.hull, L.turret, L.runningGear])
const aimOffsets = [1.48, 2.42, 1.03]
const drop = 9.81 / (2 * rules.shotSpeed ** 2)
const gravityDrop=power=>power?drop/(1+.30*power)**2:drop

function solution(t, target, height = t.aimHeight) {
  // Aiming at the centre of an empty bridge lowers the gun onto the
  // deck. The live shell and the player preview share this solution.
  if(!target&&activeTerrain?.river&&height!==1){
    for(const b of activeTerrain.bridges){
      const d=dist(t,b)
      if(!b.hp||d<14||d>165||bridgeAt(activeTerrain,t.x,t.z)===b)continue
      const error=abs(wrap(bearing(t,b)-t.gun))
      if(error*d>3)continue
      const y=ground(t.x,t.z)+2.32
      return {y,slope:clamp((b.y-y)/d+gravityDrop(t.charge)*d,-.45,.45)}
    }
  }
  let p = target ? intercept(t, target) : point(t, t.gun, 165)
  let d = max(6, dist(t, p)),
    y = ground(t.x, t.z) + 2.32
  let slope = clamp((ground(p.x, p.z) + aimOffsets[height] - y) / d + gravityDrop(t.charge) * d, -.45, .45)
  return {
    y,
    slope
  }
}

function dispersion(t, zoom) {
  return (.0019 + abs(t.v) * .00035) * .77 ** t.m[4] * (zoom ? .66 : 1)
}

function shoot(s, t, c) {
  const power=t.charge||0
  let target = c.auto ? c.lock : targetAt(s, t, t.gun)
  let special = t.special > 0 && (c.auto ? c.special : t.useSpecial)
  if (special) {
    s.metrics.special++;
    t.special--;
    if (!t.special) t.useSpecial = false
  }
  let {
    y,
    slope
  } = solution(t, target, c.auto ? c.aimHeight : t.aimHeight)
  let spread = dispersion(t,c.zoom)
  let a = t.gun + (s.R() + s.R() - 1) * spread
  s.shells.push({
    x: t.x,
    z: t.z,
    y,
    startY: y,
    a,
    t,
    special,
    power,
    speed:velocity(power),
    fall:gravityDrop(power),
    pen: t.pen * (special ? 1.34 : 1)*(1+.25*power),
    damage: t.damage * (special ? .81 : 1)*(1+.35*power),
    dx: sin(a),
    dz: -cos(a),
    slope: clamp(slope, -.45, .45),
    travel: 0
  })
  t.fired++;
  t.shot = s.time;
  t.lastPower=power
  t.cd = t.reload * (t.breech > 0 ? 1.65 : 1)*(1+.45*power)
  if(power>0)s.metrics.charged=(s.metrics.charged||0)+1
  effect(s, 'muzzle', point(t, t.gun, 5 + t.era), y, .18, power)
  // Nearby opponents get an imprecise sound contact, never a tracked target.
  for (let u of s.tanks)
    if (u !== t && u.hp > 0 && d2(t, u) < rules.noise ** 2 && !u.ai.target) {
      u.ai.sound = {
        x: t.x + 50 * (s.R() - .5),
        z: t.z + 50 * (s.R() - .5),
        until: s.time + 5
      }
    }
}

function localHit(t, x, z, y) {
  let dx = x - t.x,
    dz = z - t.z,
    c = cos(t.yaw),
    b = sin(t.yaw)
  let lateral = dx * c + dz * b,
    forward = dx * b - dz * c,
    h = y - ground(t.x, t.z)
  if (h < .15 || h > 3.08) return null
  if (h > 1.89) {
    if (lateral * lateral + forward * forward > 3.55) return null
    return {
      turret: true,
      lateral,
      forward,
      h
    }
  }
  if (abs(lateral) > 2.36 || abs(forward) > 3.38) return null
  return {
    turret: false,
    lateral,
    forward,
    h
  }
}

function protection(t, a, turret, hit = null) {
  let angle = wrap(a - (turret ? t.gun : t.yaw) - PI),
    f = cos(angle)
  let side = hit && !turret ? abs(hit.lateral) / 2.36 > abs(hit.forward) / 3.38 : abs(f) < .68,
    face = side ? 1 : f > 0 ? 0 : 2
  let incidence = side ? abs(sin(angle)) : abs(f)
  let thickness = (t.armor[face] + (turret ? 9 : 0)) / max(.2, incidence)
  return {
    face,
    incidence,
    thickness
  }
}

function effectivePen(pen, range) {
  return pen * (1 - .00054 * range)
}
function penetrationEstimate(t, q) {
  let armor = protection(q.target, q.a, q.hit.turret, q.hit)
  let pen = effectivePen(t.pen*(1+.25*(q.power??t.charge??0))*(t.useSpecial && t.special ? 1.34 : 1), q.travel)
  let glancing = armor.incidence < .79
  let threshold = armor.thickness * (glancing ? 1.06 : 1)
  return { face:armor.face, glancing, chance:clamp((1.06-threshold/pen)/.12,0,1) }
}

function impact(s, q, u, hit) {
  let t = q.t,
    {
      face,
      incidence,
      thickness
    } = protection(u, q.a, hit.turret, hit)
  let pen = effectivePen(q.pen,q.travel) * (.94 + .12 * s.R())
  let bounce = incidence < .79 && pen < thickness * 1.06
  let track = !hit.turret && abs(hit.lateral) > 1.78 && hit.h < 1.73
  let dmg = 0,
    part = ''
  t.hits++;
  if(!s.firstShellHit){s.firstShellHit=true;earnHonor(s,t,'honorFirst')}
  t.feedback = {
    at: s.time,
    dmg: 0
  }
  if (!bounce && pen >= thickness) {
    dmg = round(q.damage * (face === 2 ? 1.19 : face === 1 ? 1.07 : 1) * (.93 + s.R() * .14))
    if (s.time >= u.safeUntil) {
      if (track) {
        u.track = 4.4 / (1 + .25 * u.m[5]);
        part = L.track
        tally(s,t,'track')
      } else if (!hit.turret && (face === 2 || hit.forward < -1.45)) {
        u.engine = 7;
        part = L.engine
      } else if (hit.turret && s.R() < .5) {
        u.breech = 6;
        u.cd += .9;
        part = L.breech
      }
      if (part) {
        u.safeUntil = s.time + 8.5
        s.metrics.modules[part === L.track ? 0 : part === L.engine ? 1 : 2]++
      }
    }
    s.metrics.damage[face] += dmg
  } else if (bounce) s.metrics.ricochet++
  else s.metrics.stops++
  if (dmg) {
    t.penetrations++
    if(q.travel>=220)earnHonor(s,t,'honorFar')
    if(q.travel>150)tally(s,t,'far')
    if(face)tally(s,t,'flank')
    if(q.power>.5)tally(s,t,'power')
    u[['frontHits','sideHits','rearHits'][face]]++
  } else {
    u.guarded++
    if (bounce) u.bounced++
  }
  // A blocked shell still produces directional feedback. No unseen contact is revealed.
  u.threat={a:q.a+PI,at:s.time,amount:dmg,face}
  if (dmg) {
    if (!s.metrics.first) s.metrics.first = s.time
    ;(u.contributors??=new Set()).add(t.id)
    t.dealt += min(dmg, ceil(u.hp));
    u.hp -= dmg;
    u.hurt = s.time
    u.lastDamage={...u.threat,name:t.name}
    let identified=visible(s,u,t)
    if (identified) {
      u.ai.rival = t.id
      u.ai.grudgeUntil = s.time + 8 + 12 * u.ai.risk * (1-u.ai.patience)
    }
    // An unseen hit gives a rough direction, never a rangefinder.
    u.ai.memory = identified ? {x:t.x,z:t.z} :
      point(u,q.a+PI+(s.R()-.5)*.30,45+60*s.R())
    u.ai.memoryId = identified ? t.id : null
    u.ai.lastSeen = s.time
    u.ai.plan = 0
    t.lastImpact = {
      victim: u.id,
      face,
      turret: hit.turret
    }
    if (u.hp <= 0) {
      if(s.human&&u.id===0&&!s.drill)u.drillSetup=drillSetup(u,t,q)
      destroy(s, u, t, q.power)
    }
  }
  t.feedback.dmg = dmg
  let detail = part ? ' • ' + part : ''
  t.lastHit = {
    name: u.name,
    part,
    armor: round(thickness),
    pen: round(pen),
    dmg,
    face,
    bounce,
    at: s.time
  }
  const finish=u.toss&&q.power>=.6?L.turretOff+' · ':L.eliminated
  let msg=dmg?(u.hp<=0?finish+u.name:L.penetrated+dmg+detail):bounce?L.ricochet:L.blocked
  tell(s, t, msg, dmg ? 'good' : 'info')
  tell(s, u, dmg ? '−' + dmg + '  ' + t.name + detail : msg, dmg ? 'bad' : 'info')
  effect(s, dmg ? 'hit' : 'spark', q, q.y, .42)
}

// The preview takes only spotted tanks. Neither hidden tanks nor the random
// spread of the next shot can be discovered by scanning with the reticle.
function advanceShell(w, q, length, units, predict=false) {
  let n = ceil(length/.8), step=length/n
  for (let i=0;i<n;i++) {
    let px=q.x, pz=q.z, py=q.y
    q.x += q.dx * step
    q.z += q.dz * step
    q.travel += step
    q.y = q.startY + q.travel * (q.slope - (q.fall??drop) * q.travel)
    if (q.travel > rules.range) return 'range'
    if (cover(w,q.x,q.z,q.y,px,pz,py,q)) return 'cover'
    let seconds = predict ? q.travel/(q.speed||rules.shotSpeed) : 0
    for (let u of units) {
      if (u === q.t || u.hp <= 0) continue
      let x = q.x - u.vx*seconds, z = q.z - u.vz*seconds
      if (abs(u.x-x)>4.3 || abs(u.z-z)>4.3) continue
      let y = predict ? q.y+ground(u.x,u.z)-ground(u.x+u.vx*seconds,u.z+u.vz*seconds) : q.y
      let hit = localHit(u,x,z,y)
      if (hit) {
        q.hit=hit
        q.target=u
        return 'tank'
      }
    }
  }
  return null
}
function traceShot(s,t,contacts,lock) {
  let {y,slope}=solution(t,lock)
  let q={t,power:t.charge||0,speed:velocity(t.charge),fall:gravityDrop(t.charge),x:t.x,z:t.z,y,startY:y,a:t.gun,dx:sin(t.gun),dz:-cos(t.gun),slope,travel:0}
  while (!q.kind) q.kind=advanceShell(s.world,q,rules.step*q.speed,contacts,true)
  return q
}
// A house survives several hits, then drops into a low heap. The heap still
// stops a tank and hides its hull, but turrets can see and fire over it.
function batter(s, b, force, by) {
  if (!(b.hp>0)) return
  b.hp-=force
  b.struck=s.time
  if (b.hp>0) return
  b.hp=0
  if(b.kind==='bridge'){
    collapseBridge(s,b,by)
    return
  }
  b.tall=b.h
  b.h=b.kind==='barn' ? 1.5 : b.h>=8 ? 1.9 : 1.7
  b.fallen=s.time
  s.metrics.houses=(s.metrics.houses||0)+1
  tally(s,by,'house')
  effect(s,'collapse',b,b.y+2,.6)
  // Hugging the wall costs a little when it comes down. The shooter survives
  // his own rubble, so the last duel always keeps a winner.
  for (let u of s.tanks) {
    if (u.hp<=0 || hypot(max(0,abs(u.x-b.x)-b.w),max(0,abs(u.z-b.z)-b.l))>4.6) continue
    let loss=min(round(u.cap*.1),ceil(u.hp)-(u===by ? 1 : 0))
    if (loss<=0) continue
    s.metrics.buried=(s.metrics.buried||0)+1
    u.hp-=loss
    u.hurt=s.time
    u.ai.plan=0
    u.threat={a:bearing(u,b),at:s.time,amount:loss,face:1}
    u.lastDamage={...u.threat,name:L.rubble}
    tell(s,u,'−'+loss+'  '+L.rubble,'bad')
    if (by && by!==u) {
      ;(u.contributors??=new Set()).add(by.id)
      by.dealt+=loss
      tell(s,by,L.rubble+'  −'+loss+' · '+u.name,'good')
    }
    if (u.hp<=0) destroy(s,u,by===u ? null : by,0,L.rubble)
    if (s.finished) return
  }
}
function collapseBridge(s,b,by){
  const w=s.world
  b.fallen=s.time
  s.metrics.bridges=(s.metrics.bridges||0)+1
  effect(s,'bridgeFall',b,b.y,1.2)
  // Reopen the submerged foundation and refresh only this crossing.
  for(let k=-30;k<=30;k+=GRID)for(let side=-12;side<=12;side+=GRID){
    const x=b.x+(b.yaw?k:side),z=b.z+(b.yaw?side:k),i=indexAt(x,z)
    w.blocked[i]=+obstruct(w,x,z,4.5)
    w.wading[i]=+(depth(x,z)>.15)
  }
  const reason=L.bridgeFall||(language==='ru'?'Обвал моста':'Bridge collapse')
  for(const u of s.tanks){
    if(u.hp<=0)continue
    u.ai.replan=0
    if(bridgeAt(w,u.x,u.z)!==b)continue
    u.v*=.25
    u.progress=0
    u.ai.plan=0
    u.hurt=s.time
    effect(s,'splash',u,w.river.level,.85)
    const loss=min(round(u.cap/3),u===by?max(0,u.hp-1):u.hp)
    if(!loss)continue
    u.hp-=loss
    u.threat={a:bearing(u,b),at:s.time,amount:loss,face:1}
    u.lastDamage={...u.threat,name:reason}
    tell(s,u,'−'+ceil(loss)+'  '+reason,'bad')
    if(by&&by!==u){
      ;(u.contributors??=new Set()).add(by.id)
      by.dealt+=loss
      tell(s,by,reason+'  −'+ceil(loss)+' · '+u.name,'good')
    }
    if(u.hp<=0)destroy(s,u,by,0,reason)
    if(s.finished)return
  }
}

function fly(s, dt) {
  for (let q of s.shaken?.splice(0)||[]) if (!s.finished) batter(s,q[0],70,q[1])
  if (s.finished) return
  for (let i=s.shells.length-1;i>=0;i--) {
    let q=s.shells[i], result=advanceShell(s.world,q,dt*(q.speed||rules.shotSpeed),s.tanks)
    if (!result) continue
    if (result==='tank') impact(s,q,q.target,q.hit)
    else if (result==='cover') {
      if(q.material==='water')effect(s,'splash',q,s.world.river.level,.6)
      else effect(s,'dust',q,q.y,.45)
      if (q.block) batter(s,q.block,q.damage,q.t)
    }
    s.shells.splice(i,1)
    if (s.finished) return
  }
}
