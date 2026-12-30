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
  if (p.kind==='shop') return 'Мастерская · '+p.name
  return siteName[p.kind] || 'Отметка'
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
  if (!waypoint) return null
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
  let b = mapBounds,
    x = b.ox + b.size + 20,
    y = b.oy + 38
  let left=max(66,b.ox/2),top=touchMode?31:46
  tag(ceil(t.hp)+' / '+t.cap,left,top,t.hp<t.cap*.35?red:mint,14)
  tag((s.zone.closing?'Сжатие ':'Круг ')+stamp(ceil(s.zone.until)),left,top+29,ice,13)
  if (dist(t,s.zone)>s.zone.r) tag('ВНЕ ЗОНЫ',left,top+58,red,13)
  if (b.size<525) {
    if (!mapHover) tag('◆ Деталь    □ Склад    + Ремонт    ⌂ Смена машины',W/2,H-14,white,12)
    if (W-x>126) villages.forEach((v,i)=>textAt((i+1)+'  '+v.name,x,b.oy+70+23*i,12,ice))
  } else if (x + 165 < W && !touchMode) {
    textAt('МАРШРУТ', x, y, 15, gold)
    for (let [i, k] of ['wreck', 'depot', 'repair', 'shop'].entries()) {
      siteIcon({
        kind: k
      }, x + 10, y + 36 + i * 33, 1.05)
      textAt(k === 'wreck' ? 'Детали и трофеи' : siteName[k], x + 25, y + 40 + i * 33, 13)
    }
    textAt('Белый пунктир', x, y + 193, 13)
    textAt('Следующий круг', x, y + 212, 13, ice)
    textAt('ПКМ  Убрать метку', x, y + 255, 13)
    textAt('M  Вернуться', x, y + 279, 13)
  }
  if (mapHover) {
    let p = mapHover,
      title = siteLabel(p)
    let label = title + '  ·  ' + round(dist(t, p)) + ' м'
    if (p.kind) label += '    /    ' + siteHint(t, p, s.time)
    if (dist(p, s.zone.next) > s.zone.next.r) label += '   /   Вне следующего круга'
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
