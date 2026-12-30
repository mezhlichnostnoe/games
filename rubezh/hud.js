'use strict'
const hud = document.querySelector('#hud'),
  ctx = hud.getContext('2d')
const gold = '#ffc465',
  mint = '#89e2bb',
  red = '#ff8970',
  ice = '#93deff',
  white = '#fffdf3',
  ink = 'rgba(10,22,25,.86)'
let W, H, scale = 1,
  cacheMap = null

function resize() {
  W = hud.width = innerWidth;
  H = hud.height = innerHeight
  camera.aspect = W / H;
  camera.updateProjectionMatrix()
  scale = clamp(min(W / 1380, H / 820), .76, 1.45)
  if (scene) applyQuality()
}

function textAt(str, x, y, size = 14, c = white, align = 'left', heavy = true) {
  size=max(size,11/ctx.getTransform().a)
  ctx.font = (heavy ? 'bold ' : '') + size + 'px "Segoe UI", Arial'
  ctx.textAlign = align;
  ctx.fillStyle = c;
  ctx.fillText(str, x, y)
}

function rect(x, y, w, h, c) {
  ctx.fillStyle = c;
  ctx.fillRect(x, y, w, h)
}

function path(points, c, width = 1, fill = false) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (let p of points.slice(1)) ctx.lineTo(...p)
  if (fill) {
    ctx.closePath();
    ctx.fillStyle = c;
    ctx.fill()
  } else {
    ctx.lineWidth = width;
    ctx.strokeStyle = c;
    ctx.stroke()
  }
}

function circle(x, y, r, c, width = 1, fill = false, a = 0, b = TAU) {
  ctx.beginPath();
  ctx.arc(x, y, max(r, .01), a, b)
  if (fill) {
    ctx.fillStyle = c;
    ctx.fill()
  } else {
    ctx.strokeStyle = c;
    ctx.lineWidth = width;
    ctx.stroke()
  }
}

function project(x, y, z) {
  let v = tmpVector.set(x, y, z).project(camera)
  if (v.z > 1 || v.z < -1) return null
  return [(v.x + 1) * W / 2, (1 - v.y) * H / 2]
}

function tag(str, x, y, c = white, size = 15) {
  size=max(size,11/ctx.getTransform().a)
  ctx.font = 'bold ' + size + 'px "Segoe UI",Arial'
  let w = ctx.measureText(str).width + 24
  x=clamp(x,w/2+3,W/ctx.getTransform().a-w/2-3)
  rect(x - w / 2, y - size - 6, w, size + 14, ink);
  textAt(str, x, y, size, c, 'center')
}

function stamp(sec) {
  return floor(sec / 60) + ':' + String(floor(sec % 60)).padStart(2, '0')
}

function siteColor(p) {
  return p.kind === 'shop' ? ice : p.kind === 'repair' ? mint : gold
}

function siteIcon(p, x, y, z, ready = true) {
  let c = ready ? siteColor(p) : '#73817c'
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(z, z)
  circle(0, 0, 7, '#152223', 1, true)
  if (p.kind === 'shop') {
    path([
      [-5, 5],
      [-5, -2],
      [0, -6],
      [5, -2],
      [5, 5],
      [-5, 5]
    ], c, 1.8)
    rect(-2, 0, 4, 5, c)
  } else if (p.kind === 'repair') {
    rect(-5, -1.5, 10, 3, c);
    rect(-1.5, -5, 3, 10, c)
  } else if (p.kind === 'depot') {
    rect(-4, -4, 8, 8, c);
    rect(-2, -2, 4, 4, '#173034')
  } else path([
    [0, -5],
    [5, 0],
    [0, 5],
    [-5, 0]
  ], c, 1, true)
  ctx.restore()
}

function mapBase(w) {
  let cv = document.createElement('canvas');
  cv.width = cv.height = 720;
  let c = cv.getContext('2d')
  for (let i = 0; i < N * N; i++) {
    let p = cellPos(i)
    c.fillStyle = fieldColor(p.x, p.z).toString(16).padStart(6, '0').replace(/^/, '#')
    c.fillRect((p.x + 720) / 2, (p.z + 720) / 2, 3, 3)
    c.fillStyle = 'rgba(3,28,27,' + (.6 - heights[i] * .013) + ')'
    c.fillRect((p.x + 720) / 2, (p.z + 720) / 2, 3, 3)
  }
  for (let k of [186, 360, 534]) {
    c.fillStyle = '#ac9d74';
    c.fillRect(k - 2, 0, 4, 720);
    c.fillRect(0, k - 2, 720, 4)
  }
  for (let b of w.blocks) {
    c.fillStyle = b.kind === 'rocks' ? '#54554b' : '#dac698'
    c.fillRect((b.x - b.w + 720) / 2, (b.z - b.l + 720) / 2, b.w, b.l)
  }
  return cv
}

function mapView(s, t, yaw, contacts, big) {
  const size = big ? max(150,min(H - 86, W - (W>740 ? 430 : 356))) : 222 * scale,
    ox = big ? (W - size) / 2 : W - size - 22,
    oy = big ? (H - size) / 2 : 22
  if (big && s.offer) {
    let width=floor(ox-W*.012-7)
    if (loot.style.maxWidth!==width+'px') loot.style.maxWidth=width+'px'
  }
  if (big) mapBounds = {
    ox,
    oy,
    size
  }
  let span = big ? 1440 : clamp(s.zone.r * 1.6, 345, 1050)
  let k = size / span,
    center = big ? origin : {
      x: clamp(t.x, -720 + span / 2, 720 - span / 2),
      z: clamp(t.z, -720 + span / 2, 720 - span / 2)
    }
  let X = x => ox + size / 2 + (x - center.x) * k,
    Y = z => oy + size / 2 + (z - center.z) * k
  if (big) rect(0, 0, W, H, '#0610159e')
  rect(ox - 3, oy - 3, size + 6, size + 6, ink)
  ctx.save();
  ctx.beginPath();
  ctx.rect(ox, oy, size, size);
  ctx.clip()
  cacheMap ??= mapBase(s.world)
  ctx.drawImage(cacheMap, X(-720), Y(-720), 1440 * k, 1440 * k)
  for (let i = -720; i < 720; i += 180) {
    rect(X(i), oy, 1, size, '#ffffff20');
    rect(ox, Y(i), size, 1, '#ffffff20')
  }
  let z = s.zone
  ctx.beginPath();
  ctx.rect(ox, oy, size, size);
  ctx.arc(X(z.x), Y(z.z), z.r * k, 0, TAU, true)
  ctx.fillStyle = '#3877be8f';
  ctx.fill('evenodd')
  circle(X(z.x), Y(z.z), z.r * k, ice, 2)
  ctx.setLineDash([5, 4]);
  circle(X(z.next.x), Y(z.next.z), z.next.r * k, '#e3f4f3cc', 1.4);
  ctx.setLineDash([])
  for (let p of s.world.sites) {
    if (p.ready > s.time && p.kind !== 'shop') continue
    if (p.kind === 'scrap' && dist(t, p) > t.spot) continue
    if (p.ready<=s.time && (big || dist(t,p)<65)) circle(X(p.x),Y(p.z),p.r*k,siteColor(p),1)
    siteIcon(p, X(p.x), Y(p.z), big ? 1.24 : p.kind === 'shop' ? 1 : .65, p.ready <= s.time)
    if (big && size>=525 && p.name) tag(p.name, X(p.x), Y(p.z) - 22, ice, 12)
    if (big && size<525 && p.name) textAt(String(1+villages.findIndex(v=>v.name===p.name)),X(p.x)+10,Y(p.z)-6,12,white)
  }
  if (!waypoint && autoPath && s.human && t.id===0 && !s.offer && t.hp>0) {
    let points=[t,...autoPath.line].map(q=>[X(q.x),Y(q.z)])
    ctx.setLineDash([4,4])
    path(points,'#ffce57cc',1.7)
    ctx.setLineDash([])
    circle(X(autoPath.p.x),Y(autoPath.p.z),11,gold,1.5)
  }
  if (waypoint) {
    let points = [t, ...routeLine, waypoint].map(q => [X(q.x), Y(q.z)])
    path(points, '#ffce57', 2)
    circle(X(waypoint.x), Y(waypoint.z), 10, gold, 2)
  }
  for (let u of contacts) {
    circle(X(u.x), Y(u.z), 5, '#482a24', 1, true);
    circle(X(u.x), Y(u.z), 3.5, red, 1, true)
  }
  if (t.ai.sound?.until > s.time) circle(X(t.ai.sound.x), Y(t.ai.sound.z), 14, gold, 1.6)
  if (t.threat && s.time-t.threat.at<3) {
    let a=t.threat.a-PI/2
    circle(X(t.x),Y(t.z),24,t.threat.amount?red:gold,4,false,a-.46,a+.46)
  }
  ctx.translate(X(t.x), Y(t.z));
  ctx.rotate(yaw)
  path([
    [0, 0],
    [-24, -45],
    [24, -45]
  ], '#fff7c838', 1, true)
  path([
    [0, -12],
    [8, 8],
    [0, 4],
    [-8, 8]
  ], white, 1, true);
  ctx.restore()
  if (big) {
    if (s.time-t.hurt<.7) {
      ctx.strokeStyle=red
      ctx.lineWidth=4
      ctx.strokeRect(ox,oy,size,size)
    }
    tag(touchMode ? 'Бой идёт · Без огня · Коснитесь цели' :
      'Бой идёт · Огонь отключён    /    ЛКМ маршрут    ·    M закрыть', W / 2, oy - 18, white)
    if (!mapHover && !touchMode && size>=525) tag('◆  Детали       +  Ремонт       ⌂  Мастерская       •  Противник в поле зрения',
      W / 2, oy + size + 26, white, 13)
  } else {
    rect(ox, oy + size, size, 25, ink)
    textAt('С ↑', ox + 9, oy + size + 17, 12)
    textAt('M  •  Карта', ox + size - 8, oy + size + 17, 12, white, 'right')
  }
}

function upgradeLabel(t) {
  if (t.era===2) return 'Высшая эпоха'
  let need=t.era?5:2
  if (t.parts>=need) return t.era?'Другая мастерская':'В мастерскую'
  return t.parts+'/'+need+' · '+frames[t.era+1].name
}

function suggestion(s, t) {
  let z = s.zone
  if (dist(t, z) > z.r - 6) {
    autoPath=null
    let edge = point(z, bearing(z, t), max(0, z.r - 8))
    return {
      p: edge,
      name: 'В безопасную зону',
      c: ice
    }
  }
  if (s.offer) { autoPath=null; return null }
  let routeGoal = guide(s, t)
  if (routeGoal) return routeGoal
  let best = null,
    score = Infinity
  for (let p of s.world.sites) {
    if (!siteAvailable(t, p, s.time) || dist(p, z) > z.r || p.kind === 'scrap' && dist(t, p) > t.spot) continue
    let d = dist(t, p),
      n = d
    // Avoid recommending supplies which will be outside the circle on arrival.
    let exposure=max(0,dist(p,z.next)-z.next.r)
    let eta=d/max(8,t.top*.64)+siteDuration(p)
    if (z.closing && z.until<eta && exposure>8) continue
    n+=exposure*(z.closing ? .98 : .14)
    if (p.kind === 'shop') n-= t.hp<t.cap*.33 ? 150 : 340
    if (p.kind === 'repair') n += t.hp < t.cap * .6 ? -90 : 190
    if (p.kind === 'scrap') n -= 45
    if (d < p.r) n -= 800
    if (n < score) {
      score = n;
      best = p
    }
  }
  if (!best || score > 440) {autoPath=null; return null}
  return {
    p: best,
    name: siteLabel(best),
    next: automaticRoute(s,t,best),
    c: siteColor(best)
  }
}

function sights(s, t, yaw, view, zoom) {
  const {
    contacts,
    lock
  } = view, x = W / 2, y = H / 2
  if (zoom) {
    let g = ctx.createRadialGradient(x, y, H * .28, x, y, H * .72);
    g.addColorStop(0, '#0000');
    g.addColorStop(1, '#050e15ca')
    rect(0, 0, W, H, g)
    for (let j = -8; j <= 8; j++)
      if (abs(j) > 1) rect(x + j * 17, y - 4, 1, j % 2 ? 8 : 14, '#0d1619d9')
  }
  ctx.shadowColor = '#07111ac9';
  ctx.shadowBlur = 3
  let occupied = []
  let labels = contacts.slice().sort((a, b) => d2(t, a) - d2(t, b))
  for (let u of labels) {
    let p = project(u.x, ground(u.x, u.z) + 4.5, u.z)
    if (!p) continue
    let [a, b] = p, w = 80 * scale
    if (a < 6 || a > W - 6 || b < 20 || b > H - 40) continue
    let title = (u === tracked ? '◎  ' : '') + u.name + '  ·  ' + (zoom ? frames[u.era].name + '  ·  ' : '') + round(
      dist(t, u)) + ' м'
    ctx.font = 'bold 13px "Segoe UI",Arial'
    let half = max(w / 2, ctx.measureText(title).width / 2) + 5
    let offset = b,
      xx = clamp(a, half + 4, W - half - 4)
    while (occupied.some(v => abs(xx - v.x) < half + v.half && abs(v.y - offset) < 28)) offset -= 29
    if (offset < max(45, H * .155) || b - offset > 100) {
      path([
        [a - 4, b - 6],
        [a + 4, b - 6],
        [a, b]
      ], red, 1, true);
      continue
    }
    if (offset !== b) path([
      [xx, offset - 8],
      [a, b - 4]
    ], '#fcb09e8c', 1)
    occupied.push({
      x: xx,
      y: offset,
      half
    })
    rect(xx - half, offset - 34, half * 2, 25, '#0c141795')
    textAt(title, xx, offset - 20, 13, u === tracked ? gold : white, 'center')
    rect(xx - w / 2, offset - 15, w, 4, ink);
    rect(xx - w / 2, offset - 15, w * u.hp / u.cap, 4, red)
    path([
      [a - 4, b - 6],
      [a + 4, b - 6],
      [a, b]
    ], red, 1, true)
  }
  let gunLock = targetAt(s,t,t.gun,contacts),
    shot = traceShot(s,t,contacts,gunLock),
    p = project(shot.x,shot.y,shot.z)
  if (p && abs(wrap(t.gun - yaw)) < 1.42) {
    let [a, b] = p, r = (zoom ? 21 : 15) * scale
    let gap = Math.tan(dispersion(t,zoom)) * H / (2*Math.tan(camera.fov*PI/360))
    if (gap>2) path([[a-gap,b-3],[a-gap,b+3],[a-gap,b],[a+gap,b],[a+gap,b+3],[a+gap,b-3]],white,1.1)
    circle(a, b, r, '#15333699', 3)
    circle(a, b, r, t.cd ? gold : mint, 2, false, -PI / 2, TAU * max(.002, 1 - t.cd / t.reload) - PI / 2)
    circle(a, b, 2, t.cd ? gold : white, 1, true)
    if (t.feedback && s.time - t.feedback.at < .6)
      for (let i of [-1, 1])
        for (let j of [-1, 1]) {
          path([
            [a + 8 * i, b + 8 * j],
            [a + 14 * i, b + 14 * j]
          ], t.feedback.dmg ? red : gold, 2.4)
        }
    if (shot.kind==='tank') {
      let {face,chance,glancing}=penetrationEstimate(t,shot)
      let status = chance===1 ? 'Пробитие' : chance===0 ? (glancing ? 'Рикошет' : 'Не пробить') :
        'Шанс '+clamp(round(chance*100),1,99)+'%'
      tag(['Лоб','Борт','Корма'][face]+' · '+status,a,b+r+21,chance===1?mint:gold,12)
    } else if (shot.kind==='cover' && gunLock && shot.travel<dist(t,gunLock)-3) {
      tag('Преграда · '+round(shot.travel)+' м',a,b+r+20,red,12)
      path([[a-6,b-6],[a+6,b+6]],red,2)
      path([[a-6,b+6],[a+6,b-6]],red,2)
    }
  } else textAt('Доворот башни', x, y + 44, 13, gold, 'center')
  path([
    [x - 18, y],
    [x - 7, y]
  ], white, 1.6);
  path([
    [x + 7, y],
    [x + 18, y]
  ], white, 1.6)
  path([
    [x, y - 14],
    [x, y - 7]
  ], white, 1.6)
  if (zoom && !touchMode) tag('X  •  '+aimZones[t.aimHeight],x,y+85,gold,13)
  if (lock) {
    let lead=intercept(t,lock), height=aimOffsets[t.aimHeight]
    let hint=project(lead.x,ground(lead.x,lead.z)+height,lead.z)
    let now=project(lock.x,ground(lock.x,lock.z)+height,lock.z)
    if (hint && now && dist(lead,lock)>1.5) {
      let [u,v]=hint, diamond=[[u-6,v],[u,v-6],[u+6,v],[u,v+6],[u-6,v]]
      path([now,hint],'#fff8',1)
      path(diamond,'#0a1b1f',4)
      path(diamond,white,1.5)
    }
  }
  if (t.threat && s.time - t.threat.at < 3) {
    let a = t.threat.a - yaw - PI / 2
    circle(x, y, 90, t.threat.amount?red:gold, 5, false, a - .29, a + .29)
  }
  ctx.shadowBlur = 0
}

function nearbyDanger(s, t) {
  return !!t.service || s.time - t.hurt < 1.5
}

function drawHUD(s, t, yaw, view, zoom, map, spectate) {
  ctx.clearRect(0, 0, W, H)
  let goal = spectate ? null : suggestion(s, t),
    z = s.zone,
    x = W / 2
  for (let p of s.world.sites) {
    let d = dist(t, p)
    if ((d > 116 && goal?.p !== p) || d > 270 || p.ready > s.time || d < 8) continue
    let q = project(p.x, ground(p.x, p.z) + 4.75, p.z)
    if (!q || !clearRay(s.world, t, p, 3, 5)) continue
    if (view.contacts.some(u => abs(wrap(bearing(t, u) - bearing(t, p))) < .115)) continue
    if (abs(q[0]-x)<37 && abs(q[1]-H/2)<45) continue
    siteIcon(p, q[0], q[1], 1.45)
    if (d<65 && W>900 && !view.contacts.length && goal?.p!==p && !t.service && abs(q[0]-x)>100) tag((siteLabel(p)) + ' • ' + (d<=p.r ? 'В зоне' : ceil(d-p.r)+' м'), q[0], q[1] - 22, siteColor(
      p), 12)
  }
  sights(s, t, yaw, view, zoom)
  if (touchMode) {
    drawTouch(s, t, goal, spectate);
    return
  }
  ctx.save();
  ctx.scale(scale, scale)
  let X = x / scale,
    Y = H / scale
  rect(22, 22, 256, 82, ink)
  rect(22, 22, 4, 82, gold)
  textAt('В БОЮ', 39, 47, 12, '#b5c7c8');
  textAt(s.count + ' / 16', 39, 83, 28)
  textAt('ПОДБИТО', 145, 47, 12, '#b5c7c8');
  textAt(t.kills, 145, 83, 28)
  textAt(stamp(s.time), 260, 80, 15, gold, 'right')
  rect(22, 109, 256, 34, ink);
  textAt((z.closing ? 'Сжатие' : 'До сжатия') + '   ' + stamp(ceil(z.until)) + '   /   ' + ceil(z.r) + ' м', 38, 132,
    15, ice)
  for (let i = 0; i < 4; i++) {
    let e = s.feed[i]
    if (!e || s.time - e.at > 7 || s.offer) break
    tag(e.by + '    ›    ' + e.who, 142, 168 + 29 * i, e.killer === t.id ? mint : white, 13)
  }
  rect(X - 175, 22, 350, 32, ink)
  let dirs = ['С', 'СВ', 'В', 'ЮВ', 'Ю', 'ЮЗ', 'З', 'СЗ']
  for (let n = 0; n < 24; n++) {
    let a = wrap(n * PI / 12 - yaw)
    if (abs(a) < 1.2) textAt(n % 3 ? String(n * 15) : dirs[n / 3], X + a * 136, 43, n % 3 ? 11 : 15, n % 3 ? '#b6c6ca' :
      white, 'center')
  }
  path([
    [X - 5, 22],
    [X + 5, 22],
    [X, 29]
  ], gold, 1, true)
  if (cursorFreed && !s.offer) tag('Щелчок вернёт управление мышью',X,110,gold,13)
  if (goal && (!goal.p.kind || dist(t,goal.p)>goal.p.r+12)) {
    let d = dist(t, goal.p),
      a = wrap(bearing(t, goal.next || goal.p) - yaw)
    let side = abs(a) < .13 ? '↑' : a < 0 ? '◀' : '▶'
    tag(side + '   ' + goal.name + '  ·  ' + (d<=goal.p.r ? 'В зоне' : ceil(d-(goal.p.r||0))+' м'), X, 78, goal.c, 14)
    if (!spectate && t.parts < 2 && t.parts > 0 && !t.service && !view.contacts.length && dist(t, z) < z.r - 6 && goal.p
      .kind && goal.p.kind !== 'shop') {
      let diff = wrap(bearing(t, goal.next || goal.p) - t.yaw)
      let key = abs(diff) < .11 ? 'W  Двигайтесь прямо' : diff > 0 ? 'D  Поверните вправо' : 'A  Поверните влево'
      tag(key + '    /    до смены танка нужна ещё 1 деталь', X, Y - 96, gold, 13)
    }
  }
  if (t.lastHit && !s.offer && s.time - t.lastHit.at < 3.1 && H > 460) {
    let h = t.lastHit
    tag(h.name + '  •  ' + ['Лоб', 'Борт', 'Корма'][h.face] + '   ' + h.pen + ' / ' + h.armor, 146, 292, h.dmg ? mint :
      gold, 13)
  }
  let bot = Y - 22
  // Hull relative to the camera. Gun follows its own slew rate.
  ctx.save();
  ctx.translate(2 * X - 77, bot - 190)
  circle(0, 0, 45, ink, 1, true)
  ctx.rotate(t.yaw - yaw)
  rect(-14, -22, 28, 44, '#738683')
  for (let k of [-1, 1]) rect(k * 16 - 3, -21, 6, 42, t.track ? red : '#c0c8bf')
  path([
    [-8, -23],
    [0, -31],
    [8, -23]
  ], mint, 1, true)
  ctx.rotate(t.gun - t.yaw)
  circle(0, 0, 10, gold, 1, true)
  rect(-2, -39, 4, 32, gold);
  ctx.restore()
  if (abs(wrap(t.yaw - yaw)) > .7) textAt('Z  •  Вперёд', 2 * X - 77, bot - 129, 13, white, 'center')
  if (!spectate && view.contacts.length && !nearbyDanger(s, t) && !zoom && s.time < 75 && t.fired < 4)
    tag(tracked ? 'Цель удерживается' : 'C   Удерживать цель', X, bot - 50, tracked ? mint : white, 13)
  rect(22, bot - 122, 294, 122, ink)
  textAt(frames[t.era].name, 38, bot - 89, 22)
  textAt(ceil(t.hp) + ' / ' + t.cap, 298, bot - 90, 17, white, 'right')
  rect(38, bot - 77, 260, 8, '#4b5754');
  rect(38, bot - 77, 260 * t.hp / t.cap, 8, t.hp / t.cap < .33 ? red : mint)
  textAt(round(abs(t.v) * 3.6) + ' км/ч', 38, bot - 45, 15)
  textAt(upgradeLabel(t),298,bot-45,14,gold,'right')
  let parts = t.m.map((k, i) => k ? modulesList[i][2] + k : '').filter(Boolean).join('  ')
  if (camouflaged(s, t)) tag('Маскировка', 158, bot - 136, mint, 12)
  textAt(parts || 'Базовая комплектация', 38, bot - 17, 13, '#c6d6d1')
  rect(2 * X - 265, bot - 118, 243, 118, ink)
  textAt('F   ' + (t.useSpecial ? 'Подкалиберный' : 'Бронебойный') + '   •   ' + (t.useSpecial ? t.special : '∞'), 2 *
    X - 248, bot - 91, 15, t.useSpecial ? gold : white)
  textAt('R   Ремонт  ×' + t.kits, 2 * X - 248, bot - 65, 15, mint)
  textAt('Q   Дым  ×' + t.smokes, 2 * X - 248, bot - 39, 15)
  textAt(t.repairCd ? ceil(t.repairCd) + ' с' : '', 2 * X - 38, bot - 65, 14, gold, 'right')
  textAt(t.smokeCd ? ceil(t.smokeCd) + ' с' : '', 2 * X - 38, bot - 39, 14, gold, 'right')
  textAt('P / Esc  •  Пауза', 2 * X - 248, bot - 14, 12, '#becacb')
  let mods = ['track', 'engine', 'breech'].map((k, i) => t[k] > 0 ? ['Гусеница', 'Двигатель', 'Казённик'][i] + ' ' +
    ceil(t[k]) + ' с' : '').filter(Boolean)
  if (mods.length) tag(mods.join('  /  '), X, bot - 142, red)
  if (dist(t, z) > z.r) tag('ВНЕ ЗОНЫ   •   Вернитесь в круг', X, 115, red)
  let nearby = serviceInfo(s,t)
  if (nearby && !spectate) {
    let {p,status,portion}=nearby
    tag((siteLabel(p))+'   /   '+siteHint(t,p,s.time),X,bot-100,siteColor(p),W<900?12:14)
    if (status) {
      tag(status==='Тормозите' ? 'E   Тормозите' : status,X,bot-69)
      if (portion>0) {
        rect(X-100,bot-55,200,5,ink)
        rect(X-100,bot-55,200*portion,5,gold)
      }
    }
  } else if (!s.offer && !spectate && s.time < 22 && !t.parts) tag('W   Вперёд   •   Зажмите E в 10 м от отметки', X, bot - 85,
    gold, 14)
  let notice = s.notices.find(o => o.end > s.time)
  if (notice && !spectate) tag(notice.msg, X, min(Y * .65, bot - 174), notice.kind === 'bad' ? red : notice.kind ===
    'good' ? mint : white)
  tag(s.time < 8 ? 'Огонь через ' + ceil(8 - s.time) : t.cd ? 'Зарядка   ' + t.cd.toFixed(1) + ' с' : frames[t.era]
    .gun + ' мм   •   ' + aimZones[t.aimHeight], X, bot - 13, t.cd ? gold : mint, 14)
  if (spectate) tag('Наблюдение • ' + t.name + '  /  ' + styles[t.ai.type].name + '  /  ' + t.ai.task +
    '  ·  Tab выбор   G ×4', X, bot - 45)
  ctx.restore()
  mapView(s, t, yaw, view.contacts, map)
}
