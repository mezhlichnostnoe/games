'use strict'
const overlay = document.querySelector('#overlay')
let state, mode = 'front',
  keys = {},
  shooting = false,
  zoom = false,
  yaw = 0,
  pitch = 0,
  watch = 0,
  last = performance.now(),
  acc = 0,
  backMode = 'play',
  lockActive = false,
  helpPage = 0
let actions = {},
  tracked = null,
  seed = 0,
  frameHandle = 0

// Успехи могут переезжать между устройствами игрока, поэтому графика, звук и мышь лежат отдельно и остаются на месте
const deviceKeys = ['quality', 'muted', 'quiet', 'sensitivity']

function loadProfile() {
  try {
    let saved = JSON.parse(localStorage.getItem('rubezh.v2') || '{}') || {},
      device = JSON.parse(localStorage.getItem('rubezh.device') || 'null')
    if (device) for (let key of deviceKeys) delete saved[key]
    return {...saved, ...device}
  } catch {
    return {}
  }
}
let profile = loadProfile()
if (!profile || typeof profile !== 'object' || Array.isArray(profile)) profile = {}
for (let key of ['matches', 'best', 'wins'])
  if (!Number.isSafeInteger(profile[key])) profile[key] = 0
if (![0, 1, 2].includes(profile.level)) profile.level = 1
if (![.5, .75, 1, 1.25, 1.5].includes(profile.sensitivity)) profile.sensitivity = 1
normalizeCrew(profile)
muted = !!profile.muted;
quiet = !!profile.quiet;
quality = profile.quality === 0 || touchMode && profile.quality !== 1 ? 0 : 1

function save() {
  try {
    let saved = {...profile}, device = {}
    for (let key of deviceKeys) {
      device[key] = saved[key];
      delete saved[key]
    }
    localStorage.setItem('rubezh.v2', JSON.stringify(saved))
    localStorage.setItem('rubezh.device', JSON.stringify(device))
  } catch {}
}

function newBattle(n, observe = false, south = !profile.matches) {
  seed = n;
  state = battle(seed, !observe, south, profile.level);
  state.south = south;
  state.demo = observe;
  if (!observe) Object.assign(state.tanks[0],{name:'Вы',paint:profile.paint})
  initReview(state)
  watch = 0;
  cacheMap = null;
  focus = 0;
  pin(state, state.tanks[0], null);
  mapHover = null
  autoPath = null
  yaw = state.tanks[0].yaw;
  pitch = 0;
  zoom = false;
  acc = 0
  initScene(state);
  resize()
}
// Local events are the single seam for a future hosting-platform adapter.
// No network requests, keys or platform-specific side effects.
let notifiedLive = false

function gameEvent(name, detail) {
  window.dispatchEvent(new CustomEvent('rubezh:' + name, {
    detail
  }))
}

function record() {
  let t = state.tanks[0]
  if (state.recorded || state.demo) return
  state.recorded = true
  rewardCrew(state,t,profile)
  profile.matches = (profile.matches || 0) + 1
  profile.best = max(profile.best || 0, t.kills)
  profile.wins = (profile.wins || 0) + +(state.winner === t)
  save()
  gameEvent('result', {
    seed,
    level: state.level,
    seconds: round(t.loss?.at ?? state.time),
    rank: t.loss?.rank ?? 1,
    xp: state.reward.total,
    kills: t.kills,
    damage: t.dealt,
    parts: t.parts,
    era: t.era
  })
}

function button(label, action, alt = false) {
  return '<button data-action="' + action + '" class="' + (alt ? 'alt' : '') + '">' + label + '</button>'
}

function resume() {
  unlockAudio()
  cursorFreed=false
  if (touchMode) return
  let el = renderer.domElement
  if (!document.pointerLockElement) {
    try {
      el.requestPointerLock()?.catch(() => {})
    } catch {}
  }
}

const loot = document.querySelector('#loot')
let shownOffer = null, cursorFreed=false
const inBattle = page => page === 'play' || page === 'map'

function showOffer() {
  let offer = inBattle(mode) && state.offer
  loot.hidden = !offer
  if (!offer) {
    shownOffer = null
    return
  }
  if (shownOffer !== offer) {
    shownOffer = offer
    let {p,choices} = offer, t = state.tanks[0]
    let title = p.kind === 'scrap' ? p.model + ' · ' + p.owner : siteName[p.kind]
    let damage=p.lost?.length && !touchMode ? '<small>Разбито · '+p.lost.map(slotName).join(', ')+'</small>' : ''
    loot.innerHTML = '<header>' + title + ' <b></b>'+damage+'</header><div></div>' +
      choices.map((k,i) => {
        let desc = k === 6 ? '+38 прочности, ремкомплект и БП' : modulesList[k][1]
        let brief=['Урон и пробитие','Прочность и лоб','Скорость и разгон','Перезарядка','Обзор и точность','Поворот и ремонт','Ремонт и боезапас'][k]
        let rank = k === 6 ? '' : ' · ' + (t.m[k]+1)
        return '<button data-choice="' + i + '"><strong>' + (i+1) + '</strong>' +
          slotName(k) + rank + (i ? '' : '<em>АВТО</em>') + '<small>' + desc + '</small><small class="brief">' + brief + '</small></button>'
      }).join('') + (touchMode ? '' : '<footer>1–3 выбрать · Alt курсор</footer>')
  }
  let left = max(0, offer.expires - state.time)
  loot.querySelector('b').textContent = ceil(left) + ' с'
  loot.querySelector('div').style.transform = 'scaleX(' + left/6 + ')'
}
function selectLoot(i) {
  if (!state.offer || !inBattle(mode)) return
  choosePart(state, i)
  samplePlayer(state)
  showOffer()
  if (!state.offer && mode === 'play' && !document.pointerLockElement) resume()
}
loot.onmousedown = e => e.stopPropagation()
loot.onclick = e => {
  let b = e.target.closest('[data-choice]')
  if (b && shownOffer === state.offer) selectLoot(+b.dataset.choice)
}
function panel(next) {
  let moving = inBattle(next) && inBattle(mode)
  mode = next
  if (mode!=='map') loot.style.maxWidth=''
  showOffer()
  if (!moving) keys = {}
  else keys.Space = keys.KeyC = 0
  tracked = null;
  shooting = false;
  zoom = false;
  actions = {};
  if (!moving) acc = 0
  setPads(next,moving)
  if (notifiedLive !== inBattle(next)) {
    notifiedLive = inBattle(next)
    gameEvent('playstate', {
      playing: notifiedLive,
      screen: next
    })
  }
  overlay.className = next === 'front' || next === 'crew' ? 'front' : ''
  overlay.hidden = next === 'play' || next === 'watch'
  if (overlay.hidden) {
    resume();
    return
  }
  lockActive = false
  if (document.pointerLockElement) document.exitPointerLock()
  if (mode === 'map') {
    overlay.hidden = true;
    mapHover = null;
    planner(state, state.tanks[0]);
    return
  }
  let t = state.tanks[watch],
    content = ''
  let badge = s => '<div class="eyebrow"><i class="insignia"></i>' + s + '</div>'
  if (mode === 'crew') content=crewHTML()
  if (mode === 'front') {
    content = badge('Долина   /   16 машин') + '<h1>РУБЕЖ</h1><h3>Танковая королевская битва</h3>' +
      '<p>Ваша первая машина — «' + frames[0].name + '». Найдите запчасти, смените машину в мастерской и останьтесь последним в сужающемся круге.</p>' +
      '<div class="levels" aria-label="Уровень ботов">' + difficultyNames.map((name, k) =>
        '<button data-action="level' + k + '" aria-pressed="' + (profile.level === k) + '">' + name + '</button>').join(
        '') + '</div>' +
      button('В бой   ↗', 'go') + button('Как играть', 'help', true) + button('Автобой', 'demo', true) +
      '<div><button class="garage" data-action="crew">Экипаж и окраски  ·  '+profile.xp+' опыта  ↗</button></div>'+
      '<aside>Одна жизнь   ·   15 ботов   ·   Долина<br>Боёв ' + (profile.matches || 0) + '   /   Побед ' + (
        profile.wins || 0) + '   /   Рекорд по уничтожениям ' + (profile.best || 0) + '</aside>'
  } else if (mode === 'pause') {
    content = badge('Пауза  /  ' + difficultyNames[state.level]) + '<h2>' + frames[t.era].name + '   /   ' + stamp(state
        .time) + '</h2>' +
      '<p>Урон ' + t.damage + '   ·   Пробитие ' + t.pen + '   ·   Зарядка ' + t.reload.toFixed(1) + ' с   ·   Обзор ' +
      t.spot + ' м<br>Броня ' + t.armor.join(' / ') + '   ·   Детали ' + t.parts + '   ·   Карта № ' + seed + '</p>' +
      button('Продолжить', 'resume') + button('Управление', 'help', true) + button('Звук • ' + (muted ? 'выключен' : quiet ?
        'тихий' : 'громкий'), 'sound', true) +
      button('Мышь ×' + (profile.sensitivity || 1), 'sens', true) + button(quality ? 'Графика • высокая' :
        'Графика • лёгкая', 'quality', true) + button('Выйти из боя', 'quit', true)
  } else if (mode === 'help') {
    content = badge('Памятка экипажа') + '<h2>Управление</h2><div class="keys">' + [
        ['W S', 'Газ и задний ход'],
        ['A D', 'Поворот корпуса'],
        ['Мышь', 'Обзор и башня'],
        ['ЛКМ / Пробел', 'Огонь'],
        ['ПКМ', 'Приближение'],
        ['← →', 'Поворот без мыши'],
        ['C', 'Удержать цель в центре'],
        ['Z', 'Взгляд вдоль корпуса'],
        ['X', 'Корпус / башня / ходовая'],
        ['Shift', 'Свободный обзор'],
        ['E', 'Быстрое торможение'],
        ['F', 'Сменить снаряд'],
        ['Q', 'Поставить дым'],
        ['R', 'Ремкомплект'],
        ['M', 'Маршрут без паузы'],
        ['1–3 / Alt', 'Деталь / курсор'],
        ['P / Esc', 'Пауза и настройки']
      ].map(([k, v]) => '<div><strong>' + k + '</strong>' + v + '</div>').join('') +
      '</div><p>Уровень ботов меняет меткость и реакцию. У всех одинаковые правила урона, брони и снабжения.</p><p>Остановитесь у жёлтой отметки для получения детали. Зелёный крест — ремонт. Выберите деталь за 6 с, иначе установится первая. Установка модуля также восстанавливает до 12 прочности. Мастерские меняют машину за 2 и 5 собранных деталей. Второй раз нужна другая мастерская.</p>' +
      '<p>Кольцо показывает расчётную точку попадания. Ромб подсказывает упреждение. Отпустите C и наведите кольцо на ромб. Подкалиберный снаряд пробивает лучше, но наносит меньше урона.</p>' +
      button('Назад', 'back')
  } else if (mode === 'quit') {
    content = badge('Выход') + '<h2>Покинуть бой?</h2><p>Текущая сборка будет потеряна.</p>' + button('Продолжить',
      'resume') + button('В меню', 'home', true)
  } else if (mode === 'end') {
    t = state.tanks[0];
    record()
    let win = state.winner === t
    content = badge(win ? 'Зона удержана' : 'Итоги боя') + '<h2>' + (win ? 'Победа' : ('Место № ' + t.loss.rank +
        ' из 16')) + '</h2>' +
      '<div class="stats">' + [
        [state.journal?.end?.kills??t.kills, 'Уничтожено'],
        [state.journal?.end?.damage??t.dealt, 'Урон'],
        [t.parts, 'Детали'],
        [frames[t.era].name, 'Машина'],
        [stamp(t.loss?.at || state.time), 'Время']
      ].map(([v, k]) => '<span><b>' + v + '</b>' + k + '</span>').join('') + '</div>' +
      '<p>' + (t.loss ? 'Причина потери машины · ' + t.loss.by + '. ' : '') + (state.winner && !win ? 'Победитель — ' + state
        .winner.name : '') + '</p>' +
      (state.demo?'':'<p class="lesson">'+lesson(state)+'</p>')+
      rewardHTML(state.reward) + button('Новый бой', 'new') + button('Разбор', 'review', true) + (!state.finished ? button('Наблюдать', 'watch',
        true) : '') + button('Повторить карту', 'again', true) + button('В меню', 'home', true)
  }
  if (touchMode && mode === 'help') content = touchHelp()
  if (mode === 'review') content = reportHTML(state)
  if (mode === 'end' && state.demo) {
    let w = state.winner
    content = badge('Автобой   /   ' + stamp(state.time)) + '<h2>Победитель — ' + w.name + '</h2><p>' + styles[w.ai
        .type].name + '  ·  ' + frames[w.era].name + '  ·  Подбито ' + w.kills + '  ·  Урон ' + w.dealt + '</p>' +
      button('Сыграть на этой карте', 'again') + button('В меню', 'home', true)
  }
  overlay.innerHTML = '<main class="' + mode + '">' + content + '</main>'
  if (mode === 'review') {
    drawReview(state)
    overlay.querySelectorAll('[data-entry]').forEach(el => {
      el.onmouseenter=el.onclick=()=>{
        overlay.querySelector('.picked')?.classList.remove('picked')
        el.classList.add('picked')
        drawReview(state,+el.dataset.entry)
      }
    })
  }
}

function cycle() {
  for (let i = 0; i < state.tanks.length; i++) {
    watch = (watch + 1) % state.tanks.length
    if (state.tanks[watch].hp > 0) {
      yaw = state.tanks[watch].gun;
      return
    }
  }
}

function act(action) {
  if (crewAction(action)) return
  if (action.startsWith('level')) {
    profile.level = +action.at(-1);
    skillMode(state, profile.level);
    state.journal.level = profile.level
    save();
    panel('front')
  }
  if (action === 'review') panel('review')
  if (action === 'return') panel('end')
  if (action === 'export') exportReview(state)
  if (action === 'go') panel('play')
  if (action === 'demo') {
    newBattle(seed, true, state.south);
    panel('watch')
  }
  if (action === 'help') {
    helpPage = mode;
    panel('help')
  }
  if (action === 'back') panel(helpPage)
  if (action === 'sens') {
    let a = [.5, .75, 1, 1.25, 1.5];
    profile.sensitivity = a[(a.indexOf(profile.sensitivity || 1) + 1) % a.length];
    save();
    panel('pause')
  }
  if (action === 'quality') {
    profile.quality = quality = 1 - quality;
    save();
    applyQuality();
    panel('pause')
  }
  if (action === 'sound') {
    // Громкий, тихий, выключен
    let step = muted ? 0 : quiet ? 2 : 1
    profile.muted = muted = step === 2
    profile.quiet = quiet = step === 1
    save();
    panel('pause')
  }
  if (action === 'resume') panel(backMode)
  if (action === 'new' || action === 'again' || action === 'home') {
    newBattle(action === 'again' ? seed : 1 + floor(Math.random() * 999999), false, action === 'again' ? state.south : !
      profile.matches)
    panel(action === 'home' ? 'front' : 'play')
  }
  if (action === 'watch') {
    cycle();
    panel('watch')
  }
  if (action === 'quit') panel('quit')

}
overlay.onclick = e => {
  let b = e.target.closest('button');
  if (b) act(b.dataset.action)
}

function pause() {
  if (inBattle(mode) || mode === 'watch') {
    backMode = mode;
    panel('pause')
  }
}
window.addEventListener('keydown', e => {
  if ((inBattle(mode)||mode==='watch') && ['Space','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault()
  if (e.repeat) return
  if (e.code === 'KeyP') {
    if (mode === 'pause') act('resume')
    else pause()
    return
  }
  if (inBattle(mode) && state.offer) {
    if (/^(Digit|Numpad)[123]$/.test(e.code)) {
      selectLoot(+e.code.at(-1)-1)
      return
    }
    if (e.key === 'Alt') {
      cursorFreed=cursorFreed || !!document.pointerLockElement
      e.preventDefault()
      lockActive = false
      if (document.pointerLockElement) document.exitPointerLock()
      return
    }
  }
  if ((e.code === 'KeyM' || e.code === 'Escape') && mode === 'map') {
    panel('play');
    return
  }
  if (e.code === 'KeyM' && mode === 'play') {
    panel('map');
    return
  }
  if (e.code === 'Escape') {
    if (mode === 'crew') panel('front')
    else if (mode === 'review') panel('end')
    else if (mode === 'help') act('back')
    else if (mode === 'quit') panel('pause')
    else pause()
    return
  }
  if (mode === 'watch' && e.code === 'Tab') {
    e.preventDefault();
    cycle()
  }
  keys[e.code] = 1
  if (e.code === 'KeyZ' && mode === 'play') yaw = state.tanks[0].yaw
  if (e.code === 'KeyX') actions.height = true
  if (e.code === 'KeyF') actions.switchAmmo = true
  if (e.code === 'KeyR') actions.kit = true
  if (e.code === 'KeyQ') actions.smoke = true
})
window.addEventListener('keyup', e => {
  keys[e.code] = 0;
  if (e.code === 'KeyC') tracked = null
})
window.addEventListener('mousemove', e => {
  if (mode !== 'play' && mode !== 'watch') return
  if (!document.pointerLockElement && e.buttons === 0) return
  if (!tracked) yaw = wrap(yaw + e.movementX * (zoom ? .00125 : .0033) * (profile.sensitivity || 1))
  pitch = clamp(pitch - e.movementY * (zoom ? .00026 : .00065), -.19, .17)
})
renderer.domElement.onmousedown = e => {
  if (touchMode || mode !== 'play' && mode !== 'watch') return
  if (!document.pointerLockElement) {
    let onlyCapture=cursorFreed
    resume()
    if (onlyCapture) return
  }
  if (e.button === 0) {
    shooting = true;
    actions.tap = true
  }
  if (e.button === 2) zoom = true
}
window.onmouseup = e => {
  if (touchMode) return;
  if (e.button === 0) shooting = false;
  if (e.button === 2) zoom = false
}
window.oncontextmenu = e => e.preventDefault()
window.onblur = pause
document.onvisibilitychange = () => {
  if (document.hidden) pause()
}
document.onpointerlockchange = () => {
  if (document.pointerLockElement) lockActive = true
  else if (lockActive) {
    lockActive = false;
    pause()
  }
}
window.onresize = () => {
  if (touchMode && innerHeight > innerWidth) pause();
  resize();
  if (mode === 'map') planner(state, state.tanks[0])
}

// Cache poses at simulation boundaries. Rendering reuses the objects keyed by
// the graphics engine. Restore exact state even when a WebGL exception occurs.
const poses=new WeakMap(), shifted=[]
function rememberPoses(s) {
  for (let list of [s.tanks,s.shells]) for(let u of list) {
    let pose=poses.get(u)
    if (!pose) {
      pose={}
      poses.set(u,pose)
    }
    pose.x=u.x; pose.z=u.z; pose.y=u.y; pose.yaw=u.yaw; pose.gun=u.gun
  }
}
function smoothFrame(s,k,render) {
  try {
    for (let list of [s.tanks,s.shells]) for(let u of list) {
      let pose=poses.get(u)
      if (!pose || u.hp<=0 || d2(pose,u)>100) continue
      shifted.push(u)
      pose.nowX=u.x; pose.nowZ=u.z
      u.x=mix(pose.x,u.x,k)
      u.z=mix(pose.z,u.z,k)
      if (u.yaw==null) {
        pose.nowY=u.y
        u.y=mix(pose.y,u.y,k)
      } else {
        pose.nowYaw=u.yaw; pose.nowGun=u.gun
        u.yaw=wrap(pose.yaw+wrap(u.yaw-pose.yaw)*k)
        u.gun=wrap(pose.gun+wrap(u.gun-pose.gun)*k)
      }
    }
    return render()
  } finally {
    for(let u of shifted) {
      let pose=poses.get(u)
      u.x=pose.nowX; u.z=pose.nowZ
      if (u.yaw==null) u.y=pose.nowY
      else {u.gun=pose.nowGun;u.yaw=pose.nowYaw}
    }
    shifted.length=0
  }
}

function frame(now) {
  let dt = clamp((now - last) * .001, 0, .2);
  last = now
  let live = inBattle(mode) || mode === 'watch'
  if (live) {
    if (mode === 'watch' && !keys.ShiftLeft) {
      let d = wrap(state.tanks[watch].gun - yaw);
      yaw = wrap(yaw + clamp(d, -dt * 2.6, dt * 2.6))
    }
    acc += dt * (mode === 'watch' && keys.KeyG ? 4 : 1)
    while (acc >= rules.step) {
      if (mode !== 'map') yaw = wrap(yaw + ((keys.ArrowRight || 0) - (keys.ArrowLeft || 0)) * rules.step * (zoom ? .38 : 1.55))
      if (mode === 'play' && keys.KeyC) {
        let me = state.tanks[0]
        if (tracked && !visible(state, me, tracked)) tracked = null
        if (!tracked) {
          let error = .31
          for (let u of state.tanks)
            if (visible(state, me, u)) {
              let a = abs(wrap(bearing(me, u) - yaw))
              if (a < error) {
                tracked = u;
                error = a
              }
            }
        }
        if (tracked) yaw = wrap(yaw + clamp(wrap(bearing(me, touchMode ? intercept(me,tracked) : tracked) - yaw), -.075, .075))
      }
      pitch *= .96
      rememberPoses(state)
      step(state, {
        drive: stick.drive || (keys.KeyW || 0) - .61 * (keys.KeyS || 0),
        turn: stick.turn || (keys.KeyD || 0) - (keys.KeyA || 0),
        aim: mode === 'map' || keys.ShiftLeft || keys.ShiftRight ? state.tanks[0].gun : yaw,
        height: actions.height,
        fire: mode === 'play' && (shooting || keys.Space || actions.tap),
        zoom,
        brake: keys.KeyE || touchMode && !stick.drive && state.tanks[0].service,
        switchAmmo: actions.switchAmmo,
        kit: actions.kit,
        smoke: actions.smoke
      })
      samplePlayer(state);
      actions = {};
      acc -= rules.step
      if (state.finished || inBattle(mode) && state.tanks[0].hp <= 0) {
        panel('end');
        break
      }

      if (mode === 'watch' && state.tanks[watch].hp <= 0) cycle()
    }
  }
  live = inBattle(mode) || mode === 'watch'
  let t = state.tanks[watch]
  if (mode === 'map') planner(state,t)
  if (state.offer || shownOffer) showOffer()
  let front = mode === 'front' || mode === 'crew' || mode === 'help' && helpPage === 'front'
  if ((mode !== 'map' || frameHandle%3===0) && (front || live || frameHandle < 2)) {
    let a = front ? -.72 + .055 * sin(now * .00017) : yaw
    let shot = front ? {
      ...t,
      paint:mode==='crew'?previewPaint:t.paint,
      era:mode==='crew'?previewEra:t.era,
      x: -4,
      z: 444,
      yaw: mode==='crew' ? 1.06+sin(now*.00034)*.42 : 1.13,
      gun: .47
    } : t
    let render=()=>{
      let v=updateScene(state,shot,a,zoom,pitch,front,dt)
      if (live && mode!=='map') drawHUD(state,t,a,v,zoom,keys.KeyM && mode==='watch',mode==='watch')
      else if (mode!=='map') ctx.clearRect(0,0,W,H)
    }
    if (live) smoothFrame(state,clamp(acc/rules.step,0,1),render)
    else render()
  }
  soundFrame(state, t, yaw, live)
  frameHandle++
  requestAnimationFrame(frame)
}
window.addEventListener('rubezh:pause', pause)
newBattle(1 + floor(Math.random() * 999999));
panel('front');
requestAnimationFrame(frame)
gameEvent('ready', {
  version: '0.3'
})
