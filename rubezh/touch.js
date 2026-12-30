'use strict'
// Optional landscape layout. A touch pointer and a mouse never share a trigger.
const touchMode = matchMedia('(pointer:coarse)').matches && navigator.maxTouchPoints > 0
const pads = document.querySelector('#pads')
const stick = {
  drive: 0,
  turn: 0,
  x: 95,
  y: 0,
  id: null,
  lookId: null, lookReleasedAt: 0
}
let softLock = false

function setPads(page, moving=false) {
  if (!touchMode) return
  if (!moving) {
    stick.drive = stick.turn = 0
    stick.id = null
  }
  if(stick.lookId!==null)stick.lookReleasedAt=state.time
  stick.lookId=null
  softLock = false
  pads.dataset.page = page
  pads.hidden = !['map', 'play', 'watch'].includes(page)
  if (pads.hidden) return
  const control = (id, title, cl = '') => '<button data-pad="' + id + '" class="' + cl + '">' + title + '</button>'
  let top = control('pause', 'Ⅱ', 'tpause')
  if (page === 'map') pads.innerHTML = top + control('close', L.back, 'closemap') + control('unpin', L.clear, 'clearmap')
  else if (page === 'watch') pads.innerHTML = top + control('cycle', L.cycle, 'cycle') + control('faster', '×4',
    'fast')
  else pads.innerHTML = top + control('map', L.map, 'tmap') + control('lock', L.target, 'tlock') +
    control('zoom', L.zoom, 'tzoom') + control('fire', L.fire, 'tfire') +
    control('smoke', L.smoke, 'tsmoke') + control('kit', L.repair, 'tkit') +
    control('shell', L.apShort, 'tshell') + control('height', L.hull, 'theight') + control('center', L.course, 'tcenter')
  if(page==='play'){
    const quick=document.createElement('button')
    quick.dataset.pad='take'
    quick.textContent=L.takeFirst
    quick.hidden=!state.offer
    // Reserve the space above Zoom / Lock. Never overlay Fire or the stick.
    Object.assign(quick.style,{right:'16px',bottom:'180px',width:'124px',color:'var(--gold)'})
    pads.appendChild(quick)
  }
}

function touchHelp() {
  return '<div class="eyebrow">' + L.touchControls + '</div><h2>' + L.battle + '</h2>' +
    '<p>' + L.driveTouch + '</p>' +
    '<p>' + L.aimTouch + '</p>' +
    '<p>' + L.partsTouch + '</p>' +
    button(L.back, 'back')
}

function touchLabel(id, value, on = false) {
  let b = pads.querySelector('[data-pad="' + id + '"]')
  if (!b) return
  if (b.textContent !== value) b.textContent = value
  b.classList.toggle('active', on)
}

function drawTouch(s, t, goal, spectate) {
  let x = W / 2,
    y = H - 18
  let health = ceil(t.hp) + ' / ' + t.cap
  rect(9, 8, 177, 63, ink)
  textAt(frames[t.era].name, 17, 27, 14);
  textAt(health, 174, 27, 13, mint, 'right')
  rect(17, 34, 155, 4, '#4b5754');
  rect(17, 34, 155 * t.hp / t.cap, 4, t.hp < t.cap * .34 ? red : mint)
  textAt(L.aliveSmall+s.count,17,58,11)
  textAt(upgradeLabel(t),178,58,11,gold,'right')
  tag(stamp(s.time)+' · '+(s.zone.closing ? L.shrinking : L.circle)+stamp(ceil(s.zone.until)),x,25,ice,12)
  if (goal && (!goal.p.kind || dist(t,goal.p)>goal.p.r+12)) {
    let a = wrap(bearing(t, goal.next || goal.p) - yaw)
    tag((abs(a) < .13 ? '↑' : a < 0 ? '◀' : '▶') + '  ' + goal.name + '  ' + ceil(dist(t,goal.p)-(goal.p.r||0)) + L.meters, x, 54, goal
      .c, 12)
  }
  if (spectate) {
    tag(t.name + '  /  ' + styles[t.ai.type].name + '  /  ' + t.ai.task, x, y - 60, white, 12);
    return
  }
  let cx = stick.id == null ? 87 : stick.x,
    cy = stick.id == null ? H - 87 : stick.y
  circle(cx, cy, 57, '#07171a77', 1, true)
  circle(cx, cy, 57, '#fff8', 1.5)
  circle(cx + stick.turn * 38, cy - stick.drive * 38, 22, '#ffbd5ac7', 1, true)
  let near=serviceInfo(s,t)
  if (near) {
    let status=near.status===L.brake?L.release:near.status
    tag(status || siteHint(t,near.p,s.time),x,y-84,siteColor(near.p),12)
    if (near.portion>0) {
      rect(x-75,y-72,150,5,ink)
      rect(x-75,y-72,150*near.portion,5,mint)
    }
  }
  let note = s.notices.find(v => v.end > s.time)
  if (note) tag(note.msg, x, near ? y-113 : min(H*.65,y-82), note.kind === 'bad' ? red : mint, 12)
  if (dist(t, s.zone) > s.zone.r) tag(L.outsideCaps, x, 85, red, 12)
  tag(s.time < 8 ? L.ceasefire + ceil(8 - s.time) : t.cd ? L.loading + t.cd.toFixed(1) : L.ready, x, y - 44, t
    .cd ? gold : mint, 12)
  touchLabel('shell', t.useSpecial ? L.special + t.special : L.apShort, t.useSpecial)
  touchLabel('smoke', t.smokeCd ? L.smokeLeft + ceil(t.smokeCd) + L.sec : L.smokeLeft + t.smokes)
  touchLabel('kit', t.repairCd ? L.kitLeft + ceil(t.repairCd) + L.sec : L.kitLeft + t.kits)
  touchLabel('lock', tracked ? L.tracking : L.target, softLock)
  touchLabel('zoom', L.zoom, zoom)
  touchLabel('height', aimZones[t.aimHeight])
}
if (touchMode) {
  document.body.classList.add('touch')
  pads.addEventListener('pointerdown', e => {
    let b = e.target.closest('button')
    if (!b) return
    e.preventDefault();
    e.stopPropagation();
    b.setPointerCapture(e.pointerId)
    let id = b.dataset.pad
    if(id==='take'){
      if(mode==='play'&&shownOffer&&shownOffer===state.offer)selectLoot(0)
      return
    }
    if (id === 'pause') pause()
    if (id === 'close') panel('play')
    if (id === 'unpin') {
      pin(state, state.tanks[0], null);
      planner(state, state.tanks[0])
    }
    if (id === 'map') panel('map')
    if (id === 'lock') {
      softLock = !softLock;
      keys.KeyC = +softLock;
      if (!softLock) releaseLock()
    }
    if (id === 'center') centerView()
    if (id === 'zoom') zoom = !zoom
    if (id === 'height') actions.height = true
    if (id === 'shell') actions.switchAmmo = true
    if (id === 'kit') actions.kit = true
    if (id === 'smoke') actions.smoke = true
    if (id === 'cycle') cycle()
    if (id === 'faster') keys.KeyG = 1
    if (id === 'fire') {
      shooting = true
    }
  })
  pads.addEventListener('pointermove',e=>{
    if(!shooting||e.target.dataset.pad!=='fire')return
    const r=e.target.getBoundingClientRect()
    if(hypot(e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2)>r.width/2)abortFire()
  })
  for (let ev of ['pointerup', 'pointercancel', 'lostpointercapture']) pads.addEventListener(ev, e => {
    let id = e.target.dataset.pad
    if(id==='fire'&&shooting){
      if(ev==='pointerup'){shooting=false;actions.tap=true}
      else cancelTrigger()
    }
    if (id === 'faster') keys.KeyG = 0
  })
  let surface = renderer.domElement,
    px = 0,
    py = 0
  surface.addEventListener('pointerdown', e => {
    e.preventDefault()
    if (mode === 'map') {
      let p = mapPosition(state, state.tanks[0], e)
      if (p) {
        pin(state, state.tanks[0], p);
        panel('play')
      }
      return
    }
    surface.setPointerCapture(e.pointerId)
    if (mode === 'play' && e.clientX < W * .36) {
      stick.id = e.pointerId;
      stick.x = e.clientX;
      stick.y = e.clientY
    } else {
      px = e.clientX;
      py = e.clientY;
      stick.lookId = e.pointerId
    }
  })
  surface.addEventListener('pointermove', e => {
    if (e.pointerId === stick.id) {
      let x = (e.clientX - stick.x) / 45,
        y = (stick.y - e.clientY) / 45
      stick.turn = abs(x) < .13 ? 0 : clamp(x, -1, 1);
      stick.drive = abs(y) < .13 ? 0 : clamp(y, -.61, 1)
    } else if (e.pointerId === stick.lookId) {
      centering=null
      yaw = wrap(yaw + (e.clientX - px) * (zoom ? .003 : .008) * (profile.sensitivity || 1))
      pitch = clamp(pitch - (e.clientY - py) * .0017, -.17, .15);
      px = e.clientX;
      py = e.clientY
    }
  })
  for (let event of ['pointerup', 'pointercancel', 'lostpointercapture']) surface.addEventListener(event, e => {
    if (stick.id === e.pointerId) {
      stick.drive = stick.turn = 0;
      stick.id = null
    }
    if (stick.lookId === e.pointerId) {
      stick.lookId=null
      stick.lookReleasedAt=state.time
    }
  })
}
