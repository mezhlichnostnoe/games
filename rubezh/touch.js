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
  lookId: null
}
let softLock = false

function setPads(page, moving=false) {
  if (!touchMode) return
  if (!moving) {
    stick.drive = stick.turn = 0
    stick.id = null
  }
  stick.lookId=null
  softLock = false
  pads.dataset.page = page
  pads.hidden = !['map', 'play', 'watch'].includes(page)
  if (pads.hidden) return
  const control = (id, title, cl = '') => '<button data-pad="' + id + '" class="' + cl + '">' + title + '</button>'
  let top = control('pause', 'Ⅱ', 'tpause')
  if (page === 'map') pads.innerHTML = top + control('close', 'Назад', 'closemap') + control('unpin', 'Сбросить', 'clearmap')
  else if (page === 'watch') pads.innerHTML = top + control('cycle', 'Сменить', 'cycle') + control('faster', '×4',
    'fast')
  else pads.innerHTML = top + control('map', 'Карта', 'tmap') + control('lock', 'Цель', 'tlock') +
    control('zoom', 'Зум', 'tzoom') + control('fire', 'Огонь', 'tfire') +
    control('smoke', 'Дым', 'tsmoke') + control('kit', 'Ремонт', 'tkit') +
    control('shell', 'ББ', 'tshell') + control('height', 'Корпус', 'theight') + control('center', 'Курс', 'tcenter')
}

function touchHelp() {
  return '<div class="eyebrow">Сенсорное управление</div><h2>В бой</h2>' +
    '<p>Слева потяните джойстик вверх для движения вперёд, в стороны для поворота. Вблизи отметки отпустите джойстик для торможения. Проведите пальцем по правой части экрана, чтобы развернуть башню.</p>' +
    '<p>«Курс» возвращает взгляд вперёд. «Цель» удерживает танк рядом с прицелом. «Зум» приближает. Удерживайте «Огонь» для повторной стрельбы. Кнопки «ББ» и «Корпус» переключают снаряд и высоту точки прицеливания.</p>' +
    '<p>Ищите жёлтые отметки. Выберите деталь за 6 с, иначе сработает автовыбор. Установка модуля восстанавливает до 12 прочности. Мастерские меняют машину после сбора 2 и 5 деталей. Посетите две разные мастерские. Зелёный крест означает ремонт.</p>' +
    button('Назад', 'back')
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
  textAt('В бою '+s.count,17,58,11)
  textAt(upgradeLabel(t),178,58,11,gold,'right')
  tag(stamp(s.time)+' · '+(s.zone.closing ? 'Сжатие ' : 'Круг ')+stamp(ceil(s.zone.until)),x,25,ice,12)
  if (goal && (!goal.p.kind || dist(t,goal.p)>goal.p.r+12)) {
    let a = wrap(bearing(t, goal.next || goal.p) - yaw)
    tag((abs(a) < .13 ? '↑' : a < 0 ? '◀' : '▶') + '  ' + goal.name + '  ' + ceil(dist(t,goal.p)-(goal.p.r||0)) + ' м', x, 54, goal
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
    let status=near.status==='Тормозите'?'Отпустите джойстик':near.status
    tag(status || siteHint(t,near.p,s.time),x,y-84,siteColor(near.p),12)
    if (near.portion>0) {
      rect(x-75,y-72,150,5,ink)
      rect(x-75,y-72,150*near.portion,5,mint)
    }
  }
  let note = s.notices.find(v => v.end > s.time)
  if (note) tag(note.msg, x, H * .65, note.kind === 'bad' ? red : mint, 12)
  if (dist(t, s.zone) > s.zone.r) tag('ВНЕ ЗОНЫ', x, 85, red, 12)
  tag(s.time < 8 ? 'Огонь через ' + ceil(8 - s.time) : t.cd ? 'Зарядка  ' + t.cd.toFixed(1) : 'Готово', x, y - 44, t
    .cd ? gold : mint, 12)
  touchLabel('shell', t.useSpecial ? 'БП ' + t.special : 'ББ', t.useSpecial)
  touchLabel('smoke', t.smokeCd ? 'Дым ' + ceil(t.smokeCd) + 'с' : 'Дым ' + t.smokes)
  touchLabel('kit', t.repairCd ? 'Рем. ' + ceil(t.repairCd) + 'с' : 'Рем. ' + t.kits)
  touchLabel('lock', tracked ? 'Захват' : 'Цель', softLock)
  touchLabel('zoom', 'Зум', zoom)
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
      if (!softLock) tracked = null
    }
    if (id === 'center') yaw = state.tanks[0].yaw
    if (id === 'zoom') zoom = !zoom
    if (id === 'height') actions.height = true
    if (id === 'shell') actions.switchAmmo = true
    if (id === 'kit') actions.kit = true
    if (id === 'smoke') actions.smoke = true
    if (id === 'cycle') cycle()
    if (id === 'faster') keys.KeyG = 1
    if (id === 'fire') {
      shooting = true;
      actions.tap = true
    }
  })
  for (let ev of ['pointerup', 'pointercancel', 'lostpointercapture']) pads.addEventListener(ev, e => {
    let id = e.target.dataset.pad
    if (id === 'fire') shooting = false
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
    if (stick.lookId === e.pointerId) stick.lookId = null
  })
}
