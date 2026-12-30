'use strict'
// Tactical map keeps the simulation running. Route is guidance, not an autopilot.
let autoPath=null, waypoint = null,
  routeLine = [],
  mapHover = null,
  mapBounds = null,
  routeAge = -1

function pin(s, t, p) {
  waypoint = p;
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
function automaticRoute(s,t,p) {
  if (!autoPath || autoPath.p!==p || autoPath.until<=s.time || autoPath.count!==s.count) {
    let line = direct(s.world,t,p) ? [p] : route(s.world,t,p)
    autoPath={p,line,until:s.time+.95,count:s.count}
  }
  let line=autoPath.line
  // Do not cut the next corner to save a few metres.
  while (line.length>1 && dist(t,line[0])<9 &&
      (dist(t,line[0])<3.5 || direct(s.world,t,line[1]))) line.shift()
  return line[0] || p
}

function guide(s, t) {
  if(!waypoint){
    // Prefer the first upgrade over a third pickup, respecting explicit pins.
    if(t.era||t.parts<2||s.offer)return null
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
    routeLine = direct(s.world, t, p) ? [p] : route(s.world, t, p)
  }
  while (routeLine.length > 1 && dist(t, routeLine[0]) < 8) routeLine.shift()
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
