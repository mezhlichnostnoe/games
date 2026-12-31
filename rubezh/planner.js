'use strict'
// Tactical map keeps the simulation running. Route is guidance, not an autopilot.
let autoPath=null, waypoint = null,
  routeLine = [],
  mapHover = null,
  mapBounds = null,
  routeAge = -1

function pin(s, t, p) {
  waypoint = p;
  supplyPlan=null
  recoveryPlan=null
  routeLine = [];
  routeAge = -1
  if (!p) return
  if (!p.kind && obstruct(s.world, p.x, p.z, 3.6)) {
    for (let r = 6; r <= 36; r += 6) {
      for (let j = 0; j < 12; j++) {
        let q = point(p, TAU * j / 12, r)
        if (!obstruct(s.world, q.x, q.z, 4)) {
          waypoint = q;
          return
        }
      }
    }
  }
}

function siteLabel(p) {
  if (p.kind==='shop') return L.workshopLabel+p.name
  return siteName[p.kind] || L.pin
}
// The navigation grid snaps a tank beside a wreck to a free cell. The
// straight segment to the next corner can still cut through the wreck.
// Check the first hull-length at driving resolution and add a lateral exit.
function departureClear(w,t,p){
  const length=min(10,dist(t,p)),a=bearing(t,p)
  for(let i=1,n=ceil(length/.4);i<=n;i++){
    const q=point(t,a,length*i/n)
    if(obstruct(w,q.x,q.z,2.7))return false
  }
  return true
}
function departurePath(w,t,line){
  const p=line[0]
  if(!p||departureClear(w,t,p))return line
  const yaw=bearing(t,p)
  for(let i=1;i<=8;i++)for(const sign of [1,-1]){
    const q=point(t,yaw+sign*i*PI/8,9)
    if(departureClear(w,t,q)&&direct(w,q,p))return [q,...line]
  }
  return line
}
// A crate is solid. Aim at the usable side of its service ring so the
// driver can also leave for the workshop without crossing the crate.
function cargoEntry(s,t,p){
  if(p.kind!=='drop')return p
  let best=null,cost=Infinity
  const start=bearing(p,t)
  for(const i of [0,1,-1,2,-2,3,-3,4]){
    const q=point(p,start+i*PI/4,7.5)
    if(obstruct(s.world,q.x,q.z,3.4))continue
    const score=dist(t,q)+(direct(s.world,t,q)?0:18)
    if(score<cost){best=q;cost=score}
    if(!i&&score<dist(t,q)+1)break
  }
  return best||p
}
function cargoContested(s,t,p){
  return p.kind==='drop'&&s.tanks.some(u=>u!==t&&d2(p,u)<sq(34)&&visible(s,t,u))
}
function automaticRoute(s,t,p) {
  if (!autoPath || autoPath.p!==p || autoPath.until<=s.time || autoPath.count!==s.count) {
    const entry=cargoEntry(s,t,p)
    let line = direct(s.world,t,entry) ? [entry] : route(s.world,t,entry)
    autoPath={p,line:departurePath(s.world,t,line),until:s.time+.95,count:s.count}
  }
  let line=autoPath.line
  // Do not cut the next corner to save a few metres.
  while (line.length>1 && dist(t,line[0])<9 &&
      (dist(t,line[0])<3.5 || direct(s.world,t,line[1])) && departureClear(s.world,t,line[1])) line.shift()
  return line[0] || p
}

// Only the announced circle is known. Stop projecting when it finishes.
function travelSafe(s,p,seconds){
  const z=s.zone,d=dist(p,z)
  if(d>z.r)return false
  const wait=z.closing?0:z.until
  if(seconds<=wait)return true
  let span=z.until
  if(!z.closing){
    const i=rules.phases.findIndex(([at])=>at>s.time)
    if(i<0||!rules.phases[i+1])return true
    span=rules.phases[i+1][0]-rules.phases[i][0]
  }
  const f=clamp((seconds-wait)/max(.01,span),0,1)
  return mix(d,dist(p,z.next),f)<=mix(z.r,z.next.r,f)-2
}

// Estimate travel through the actual navigation grid, including braking and
// changing direction after a stop. The planner never writes simulation state.
function travelLeg(s,t,from,to,heading,elapsed){
  const end=cargoEntry(s,from,to)
  const line=direct(s.world,from,end)?[end]:route(s.world,from,end)
  if(!line.length)return null
  let last=from,metres=0,turn=0,first=true
  const speed=max(8,t.top*.68)
  for(const q of line){
    const length=dist(last,q)
    if(length>2){
      const next=bearing(last,q)
      turn+=abs(wrap(next-heading))*(first?1:.23)/max(.4,t.turn)
      heading=next
      first=false
    }
    metres+=length
    if(!travelSafe(s,q,elapsed+turn+metres/speed))return null
    last=q
  }
  const time=elapsed+turn+max(0,metres-(end===to?to.r:0))/speed+siteDuration(to)
  return travelSafe(s,end,time)?{time,heading,metres,end}:null
}
let supplyPlan=null
function secondPart(s,t){
  const valid=p=>p&&siteAvailable(t,p,s.time)&&dist(p,s.zone)<=s.zone.r&&
    (p.kind!=='scrap'||dist(p,t)<=t.spot)&&!cargoContested(s,t,p)
  // Keep the timed first encounter only on the signposted southern start.
  // Skipping that wreck or taking a different starting road uses the normal plan.
  if(s.seed===3084&&s.south!==false&&!s.openingContact&&s.time<40&&
      s.world.sites.some(p=>p.kind==='wreck'&&abs(p.x)<1&&p.z>550&&p.ready===Infinity))return null
  if(t.service&&valid(t.service))return t.service
  const prev=supplyPlan
  if(prev?.state===s&&prev.until>s.time&&prev.count===s.count&&!prev.site)return null
  if(prev?.state===s&&prev.until>s.time&&prev.count===s.count&&valid(prev.site)&&
      prev.shop.ready<=s.time&&dist(prev.shop,s.zone)<=s.zone.r)return prev.site
  const shops=s.world.sites.filter(p=>p.kind==='shop'&&p.ready<=s.time&&dist(p,s.zone)<=s.zone.r)
  if(!shops.length)return null
  const options=[]
  for(const site of s.world.sites){
    if(!['wreck','depot','scrap','drop'].includes(site.kind)||!valid(site))continue
    const d=dist(t,site)
    if(d>440)continue
    if(d<site.r)return site
    for(const shop of shops){
      const lower=d+dist(site,shop)
      options.push({site,shop,lower})
    }
  }
  options.sort((a,b)=>a.lower-b.lower)
  const legs=new Map()
  let score=Infinity,pair=null
  for(const candidate of options.slice(0,10)){
    const {site,shop,lower}=candidate
    if((lower-site.r-shop.r)/max(8,t.top*.68)+6.6>score+2)break
    if(!legs.has(site))legs.set(site,travelLeg(s,t,t,site,t.yaw,0))
    const leg=legs.get(site)
    if(!leg)continue
    const finish=travelLeg(s,t,leg.end,shop,leg.heading,leg.time)
    if(!finish)continue
    // Avoid flickering directions and needless U-turns for a marginal gain.
    const keep=prev?.state===s&&prev.site===site?1.5:0
    // Reversing the direction of travel requires braking and another run-up.
    const reverse=abs(wrap(bearing(t,site)-t.yaw))>PI/2?t.top/8.8:0
    // A detour back toward the fire spends some of the escape margin.
    // Prefer the inward route if it costs only a few more seconds.
    const outward=max(0,dist(site,s.zone.next)-dist(t,s.zone.next))
    const retreat=min(6,.65*outward/max(8,t.top*.68))
    const cost=finish.time+reverse+retreat-keep-(site.kind==='scrap'?1:site.kind==='drop'?2:0)
    if(cost<score){pair=candidate;score=cost}
  }
  supplyPlan={...pair,state:s,until:s.time+(pair?1.2:.5),count:s.count}
  return pair?.site
}
function siteGoal(s,t,p){
  return {p,name:siteLabel(p),next:automaticRoute(s,t,p),c:siteColor(p)}
}

// Health guidance is advisory. Manual destinations, active choices and a
// circle emergency always have priority. Do not spend a player's kit here.
// Reuse an escape target for a short interval. Near a building the point
// directly toward safety may be inside it. Test alternate points on the arc.
let escapePlan=null
function escapeFireGoal(s,t){
  const z=s.zone
  const disc=z.closing?z.next:z
  const radius=max(0,disc.r-18)
  if(escapePlan?.state!==s||escapePlan.count!==s.count||escapePlan.until<=s.time||
     dist(escapePlan.p,disc)>disc.r){
    let p=null,best=Infinity
    const a=bearing(disc,t)
    for(const offset of [0,18,-18,36,-36,54,-54,78,-78]){
      const q=point(disc,a+offset/max(radius,24),radius)
      if(obstruct(s.world,q.x,q.z,3.6))continue
      const d=dist(t,q)+(direct(s.world,t,q)?0:20)
      if(d<best){p=q;best=d}
      if(!offset&&best===dist(t,q))break
    }
    p??={x:disc.x,z:disc.z}
    escapePlan={state:s,p,until:s.time+.8,count:s.count}
  }
  const p=escapePlan.p
  return {p,name:L.toSafety,next:automaticRoute(s,t,p),c:ice}
}
let recoveryPlan=null
function needsRecovery(t){
  return t.hp>0&&t.hp<=t.cap*.35
}
function recoveryGoal(s,t){
  const z=s.zone
  const prev=recoveryPlan
  if(prev?.state===s&&prev.until>s.time&&prev.count===s.count&&prev.parts===t.parts&&
      (!prev.site||siteAvailable(t,prev.site,s.time)&&!cargoContested(s,t,prev.site)&&travelSafe(s,prev.site,prev.eta))){
    if(prev.site)return siteGoal(s,t,prev.site)
  }else{
    let site=null,eta=Infinity,score=Infinity
    for(const p of s.world.sites){
      if(!['repair','shop','drop'].includes(p.kind)||!siteAvailable(t,p,s.time)||cargoContested(s,t,p))continue
      if(dist(t,p)>min(320,z.r+45))continue
      const leg=travelLeg(s,t,t,p,t.yaw,0)
      if(!leg)continue
      // Include the time to drive back into the upcoming safe area.
      const retreat=max(0,dist(p,z.next)-z.next.r+10)
      const cost=leg.time+retreat/max(8,t.top*.6)+(p.kind==='shop'&&t.era?4:p.kind==='drop'?6:0)
      if(cost>=score||cost>33||!travelSafe(s,p,leg.time+2))continue
      site=p;score=cost;eta=leg.time+2
    }
    recoveryPlan={state:s,site,eta,count:s.count,until:s.time+.8,parts:t.parts}
    if(site)return siteGoal(s,t,site)
  }
  // Do not direct a damaged tank to a supply point threatened by the fire.
  if((z.closing||z.until<8)&&dist(t,z.next)>max(6,z.next.r-12)){
    if(z.closing)return escapeFireGoal(s,t)
    recoveryPlan.retreat??=point(z.next,bearing(z.next,t),max(0,z.next.r-18))
    const p=recoveryPlan.retreat
    return {p,name:L.toSafety,next:automaticRoute(s,t,p),c:ice}
  }
  return null
}

function guide(s, t) {
  if(!waypoint){
    // Start clearing a closing wall before the direct-to-edge emergency.
    if(s.zone.closing&&s.zone.r>40&&!travelSafe(s,t,6)&&
       dist(t,s.zone.next)>max(6,s.zone.next.r-10))return escapeFireGoal(s,t)
    if(!s.offer&&needsRecovery(t)){
      const recovery=recoveryGoal(s,t)
      if(recovery)return recovery
    }
    if(!s.offer&&!t.era&&t.parts===1){
      const site=secondPart(s,t)
      if(site)return siteGoal(s,t,site)
    }
    // Prefer the first upgrade over a third pickup, respecting explicit pins.
    if(t.era||t.parts<2||s.offer)return null
    const planned=supplyPlan?.state===s&&supplyPlan.site&&supplyPlan.shop
    if(planned&&!supplyPlan.accepted){
      if(dist(t,supplyPlan.site)<supplyPlan.site.r+18)supplyPlan.accepted=true
      else supplyPlan=null
    }
    if(supplyPlan?.accepted&&planned&&dist(t,planned)<440&&siteAvailable(t,planned,s.time)&&
       travelSafe(s,planned,dist(t,planned)/max(8,t.top*.64)+5))return siteGoal(s,t,planned)
    let best=null,distance=Infinity
    for(const shop of s.world.sites){
      if(shop.kind!=='shop'||!siteAvailable(t,shop,s.time))continue
      let d=dist(t,shop)
      if(d>=distance||d>440||dist(shop,s.zone)>s.zone.r)continue
      if(s.zone.closing&&s.zone.until<d/max(8,t.top*.64)+5&&dist(shop,s.zone.next)>s.zone.next.r)continue
      best=shop
      distance=d
    }
    return best?{p:best,name:siteLabel(best),next:automaticRoute(s,t,best),c:siteColor(best)}:null
  }
  let p = waypoint,
    d = dist(t, p)
  if (d < (p.r || 10) || p.ready > s.time) {
    pin(s, t, null);
    return null
  }
  if (s.time >= routeAge) {
    routeAge = s.time + 1.6
    const entry=cargoEntry(s,t,p)
    routeLine = departurePath(s.world,t,direct(s.world,t,entry)?[entry]:route(s.world,t,entry))
  }
  while (routeLine.length > 1 && dist(t, routeLine[0]) < 8 && departureClear(s.world,t,routeLine[1])) routeLine.shift()
  return {
    p,
    name: siteLabel(p),
    c: '#ffda7e',
    next: routeLine[0]
  }
}

function mapPosition(s, t, e) {
  if (!mapBounds) return null
  let {
    ox,
    oy,
    size
  } = mapBounds
  let q = {
    x: 1440 * (e.clientX - ox) / size - 720,
    z: 1440 * (e.clientY - oy) / size - 720
  }
  if (abs(q.x) > 720 || abs(q.z) > 720) return null
  let closest = q,
    d = 21 * 1440 / size
  for (let p of s.world.sites) {
    if (p.kind === 'scrap' && dist(p, t) > t.spot || p.ready > s.time && p.kind !== 'shop') continue
    let r = dist(q, p)
    if (r < d) {
      closest = p;
      d = r
    }
  }
  return closest
}

function planner(s, t) {
  suggestion(s,t)
  let contacts = s.tanks.filter(u => visible(s, t, u))
  ctx.clearRect(0, 0, W, H)
  mapView(s, t, yaw, contacts, true)
  mapNotes(s, t)
  if (mapHover) {
    let p = mapHover,
      title = siteLabel(p)
    let label = title + '  ·  ' + round(dist(t, p)) + L.meters
    if (p.kind) label += '    /    ' + siteHint(t, p, s.time)
    if (dist(p, s.zone.next) > s.zone.next.r) label += L.outsideNext
    tag(label, W / 2, H - 17, white, 13)
  }
}
document.addEventListener('mousemove', e => {
  if (mode === 'map') {
    mapHover = mapPosition(state, state.tanks[0], e);
    planner(state, state.tanks[0])
  }
})
document.addEventListener('mousedown', e => {
  if (touchMode || mode !== 'map' || e.target.closest('#loot')) return
  let t = state.tanks[0]
  if (e.button === 2) {
    pin(state, t, null);
    planner(state, t);
    return
  }
  let p = mapPosition(state, t, e)
  if (p && e.button === 0) {
    pin(state, t, p);
    panel('play')
  }
})
