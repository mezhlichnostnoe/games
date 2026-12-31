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

let profile={},trialPaint=null,rewardFailed=false
function loadProfile(remote) {
  function local(key) {
    try {return JSON.parse(localStorage.getItem(key))||{}} catch {return {}}
  }
  const saved=local(Platform.key), device=local('rubezh.device')
  profile=Platform.select(saved,remote)
  profile.honors??={}
  for(let key of deviceKeys)profile[key]=device[key]??saved[key]
  for(let key of ['matches','best','wins'])profile[key]??=0
  if (![0, 1, 2].includes(profile.level)) profile.level = 1
  if (![.5, .75, 1, 1.25, 1.5].includes(profile.sensitivity)) profile.sensitivity = 1
  normalizeCrew(profile)
  muted = !!profile.muted
  quiet = !!profile.quiet
  quality = profile.quality === 0 || touchMode && profile.quality !== 1 ? 0 : 1
  try {
    const trial=JSON.parse(sessionStorage.getItem(Platform.key+'.trial'))
    if(Number.isInteger(trial)&&trial>crewRank(profile.xp)&&trial<paintXP.length)trialPaint=trial
  }catch{}
  if(remote||profile.matches)save()
}

function save() {
  try {
    const device={}
    for(let key of deviceKeys)device[key]=profile[key]
    localStorage.setItem(Platform.key,JSON.stringify(Platform.progress(profile)))
    localStorage.setItem('rubezh.device',JSON.stringify(device))
  }catch{}
  Platform.save(profile)
}

function trial(value) {
  trialPaint=value
  try{sessionStorage.setItem(Platform.key+'.trial',JSON.stringify(value))}catch{}
}
async function video(action) {
  const current=state, page=mode, paint=previewPaint, r=state.reward
  const bonus=action==='double' && page==='end' && r && !r.doubled && !state.demo
  const demo=action==='trial' && page==='crew' && paint>crewRank(profile.xp) && trialPaint===null
  if((!bonus&&!demo)||!Platform.available())return
  const success=await Platform.reward()
  if(current!==state||page!==mode)return
  rewardFailed=!success
  if(success&&bonus&&!r.doubled){
    const before=crewRank(profile.xp)
    profile.xp+=r.total
    r.total*=2
    r.doubled=true
    r.unlocked.push(...tankPaints.slice(before+1,crewRank(profile.xp)+1).map(p=>p[language]))
    save()
  }else if(success&&demo){
    trial(paint)
    state.tanks[0].paint=paint
  }
  panel(page)
}

// Fixed first road only. Replays keep their seed, later starts rotate normally.
function nextSeed(){
  return profile.matches ? 1+floor(Math.random()*999999) : 3084
}

function newBattle(n, observe = false, south = !profile.matches) {
  savedResult=null
  seed = n;
  state = battle(seed, !observe, south, profile.level);
  state.south = south;
  state.demo = observe;
  if (!observe) Object.assign(state.tanks[0],{name:L.you,paint:trialPaint??profile.paint})
  initReview(state)
  watch = 0;
  cacheMap = null // рисует raise в scene.js вместе с миром, меню её не ждёт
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
// Host adapters receive screen transitions, never the simulation objects.
let notifiedLive = false

function gameEvent(name, detail) {
  window.dispatchEvent(new CustomEvent('rubezh:' + name, {
    detail
  }))
}

function record() {
  let t = state.tanks[0]
  if (state.recorded || state.demo || state.drill) return
  if(state.winner===t&&t.hp<t.cap*.15)earnHonor(state,t,'honorLast')
  if(!t.usedKit&&(state.winner===t||t.loss?.rank<6))earnHonor(state,t,'honorNoKit') // ранняя гибель без ремонта заслугой не считается
  profile.honors??={}
  for(const {id} of state.honors)profile.honors[id]=(profile.honors[id]||0)+1
  state.recorded = true
  rewardCrew(state,t,profile)
  // Account for half of each 15 XP kill, rounding the total once per battle.
  const bonus=round(7.5*t.assists),rank=crewRank(profile.xp)
  profile.xp+=bonus
  state.reward.battle+=bonus
  state.reward.total+=bonus
  state.reward.assistXP=bonus
  state.reward.orders=closeOrders(state,profile)
  state.reward.unlocked.push(...tankPaints.slice(rank+1,crewRank(profile.xp)+1).map(p=>p[language]))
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
    kills: t.kills, assists:t.assists,
    damage: t.dealt,
    parts: t.parts,
    era: t.era
  })
}

function button(label, action, alt = false) {
  return '<button data-action="' + action + '" class="' + (alt ? 'alt' : '') + '"><span>' + label + '</span></button>'
}

let freeLook=false, centering=null, yawStep=0
let skipMove=false, pendingMove=null, moveSize=0
function abortFire(){
  if(mode!=='play')return
  const t=state.tanks[0]
  if(!shooting&&!keys.Space&&!t.chargeTime)return
  abortCharge(t)
  shooting=false
  actions.tap=false
}
function cancelTrigger(){
  if(state?.human&&state.tanks[0].hp>0){
    clearCharge(state.tanks[0])
    state.tanks[0].triggerLocked=false
  }
  shooting=false
  keys.Space=0
  actions.tap=false
}
function resetControl(){
  cancelTrigger()
  keys={}
  shooting=zoom=freeLook=softLock=false
  actions={}
  releaseLock()
  centering=pendingMove=null
  yawStep=moveSize=0
  stick.drive=stick.turn=0
  if(stick.lookId!==null)stick.lookReleasedAt=state?.time??0
  stick.id=stick.lookId=null
}
// A lost contact leaves only its id. No coordinates, velocity or aiming
// updates survive a broken line of sight. Releasing lock opts out immediately.
let lostLockId=null, nextLockAt=0
function releaseLock(){
  tracked=null
  lostLockId=null
  nextLockAt=0
}
function checkLock(s,t){
  if(!tracked||visible(s,t,tracked))return
  lostLockId=tracked.id
  nextLockAt=s.time+.55
  tracked=null
}
function followLock(s,t){
  checkLock(s,t)
  if(!tracked){
    let error=.31
    for(const u of s.tanks){
      if(s.time<nextLockAt&&u.id!==lostLockId)continue
      if(!visible(s,t,u))continue
      const delta=abs(wrap(bearing(t,u)-yaw))
      if(delta<error){tracked=u;error=delta}
    }
  }
  if(tracked){
    const target=touchMode?intercept(t,tracked):tracked
    yaw=wrap(yaw+clamp(wrap(bearing(t,target)-yaw),-.075,.075))
  }
}
function centerView(){
  keys.KeyC=0
  softLock=freeLook=false
  releaseLock()
  centering={from:yaw,pitch,time:0}
}
function moveView(x,y){
  if(x||y)centering=null
  if(!tracked)yaw=wrap(yaw+x*(zoom?.00125:.0033)*profile.sensitivity)
  pitch=clamp(pitch-y*(zoom?.00026:.00065),-.19,.17)
}
function mouseMotion(x,y){
  if(skipMove){skipMove=false;return}
  const size=max(abs(x),abs(y))
  // One-event lookahead only for suspect jumps. Two fast samples form a real swipe.
  if(pendingMove){
    if(size*6>=pendingMove.size)moveView(pendingMove.x,pendingMove.y)
    pendingMove=null
  }
  if(size>180&&size>moveSize*6)pendingMove={x,y,size}
  else moveView(x,y)
  moveSize=size
}
function resume() {
  unlockAudio()
  cursorFreed=false
  if (touchMode) return
  let el = renderer.domElement
  if (!document.pointerLockElement) {
    const fallback=()=>{
      if(Platform.blocked()||!['play','watch'].includes(mode)||document.pointerLockElement)return
      try{el.requestPointerLock()?.catch(()=>{})}catch{}
    }
    try{el.requestPointerLock({unadjustedMovement:true})?.catch(fallback)}catch{fallback()}
  }
}

const loot = document.querySelector('#loot')
let shownOffer = null, cursorFreed=false
const inBattle = page => page === 'play' || page === 'map'

function showOffer() {
  let offer = inBattle(mode) && state.offer
  loot.hidden = !offer
  if(touchMode){
    const button=pads.querySelector('[data-pad=take]')
    if(button)button.hidden=!offer
  }
  if (!offer) {
    shownOffer = null
    return
  }
  if (shownOffer !== offer) {
    shownOffer = offer
    loot.innerHTML = offerHTML(offer)
  }
  // Picking up the parts starts a single live deadline. Driving away never
  // resets it, even across a map or pause transition.
  if(dist(state.tanks[0],offer.p)>offer.p.r){
    const header=loot.querySelector('header')
    if(!header.dataset.kept){
      header.dataset.kept='1'
      header.firstChild.textContent='✓ '+L.keepChoice+' '
    }
  }
  let left = max(0, offer.expires - state.time)
  loot.querySelector('b').textContent = ceil(left) + L.seconds
  loot.querySelector('div i').style.transform = 'scaleX(' + left/6 + ')'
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
  if(e.target.closest('header')&&shownOffer===state.offer)return selectLoot(0)
  let b = e.target.closest('[data-choice]')
  if (b && shownOffer === state.offer) selectLoot(+b.dataset.choice)
}
function panel(next) {
  if(state.drill&&next==='map')return
  if(state.drill&&next!=='play'){
    ctx.setTransform(dpr,0,0,dpr,0,0)
    ctx.clearRect(0,0,W,H)
  }
  if(next!==mode){rewardFailed=false;cancelTrigger()}
  if(next==='play'&&trialPaint!==null&&!state.demo&&state.time===0)trial(null)
  let moving = inBattle(next) && inBattle(mode)
  mode = next
  if(next==='play'&&!state.demo&&!state.time&&!profile.matches)state.coach??=firstDrive()
  if(next!=='play')coachHighlight(null)
  if (mode!=='map') loot.style.maxWidth=''
  showOffer()
  if (!moving) resetControl()
  else {keys.Space=keys.KeyC=0;freeLook=false;centering=null;yawStep=0}
  releaseLock()
  shooting = false;
  zoom = false;
  actions = {};
  if (!moving) acc = 0
  setPads(next,moving)
  if(state.drill&&touchMode&&next==='play'){
    const map=pads.querySelector('[data-pad="map"]')
    if(map)map.hidden=true
  }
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
  if (mode === 'end' && state.drill){
    overlay.innerHTML='<main class="end">'+drillResults(state)+'</main>'
    return
  }
  if (mode === 'end') record()
  overlay.innerHTML = '<main class="' + mode + '">' + menuPage(mode) + '</main>'
  if((mode==='end'&&state.tanks[0].drillSetup)||(mode==='pause'&&state.drill))drillPanel()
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
  if(Platform.blocked()||!state||standBy(action))return
  rewardFailed=false
  if(action==='practice')return openDrill()
  if(action==='battleResult'||(state.drill&&action==='quit'))return leaveDrill()
  if(state.drill&&['trial','double','review','export','watch','again','new','home'].includes(action))return
  if(action==='trial'||action==='double')return video(action)
  if (action==='language' && mode==='front') {
    setLanguage(language==='ru'?'en':'ru',true)
    newBattle(seed,false,state.south)
    panel('front')
    return
  }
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
    newBattle(action === 'again' ? seed : nextSeed(), false, action === 'again' ? state.south : !
      profile.matches)
    panel(action === 'home' ? 'front' : 'play')
  }
  if (action === 'watch') {
    cycle();
    panel('watch')
  }
  if (action === 'quit') panel('quit')

}
// Последняя сцена: свою гибель или последний взрыв досматриваем, бой за кадром ещё идёт, потом выходят итоги. Нажатие торопит
const epilogueTime = 2.8
function epilogue() {
  let t = state.tanks[0], win = state.winner === t, by = t.loss?.by
  state.after = epilogueTime
  overlay.classList.add('after')
  overlay.insertAdjacentHTML('afterbegin', '<div class="verdict' + (win ? ' win' : '') + '"><b>' + (state.demo ? L.demoEnd : win ? L.victory : by === L.zone ? L.burntOut : L.knockedOut) + '</b>' + (win || state.demo || !t.loss ? '' : '<span>' + L.rank + t.loss.rank + L.outOf + (by === L.zone ? '' : '  ·  ' + by) + '</span>') + '</div>')
}
function finishEpilogue() {
  if (!(state?.after > 0)) return false
  if (state.after > epilogueTime - .8) return true // в момент гибели игрок ещё жмёт на спуск
  state.after = 0
  overlay.classList.remove('after')
  overlay.querySelector('.verdict')?.remove()
  return true
}
function playEpilogue(dt) { // время чуть замедлено; если бой окончен, стоит всё, кроме взрывов
  let slow = dt * .62
  if ((state.after -= dt) <= 0) {
    state.after = .001;
    finishEpilogue();
    return
  }
  if (!state.finished) {
    acc += slow
    while (acc >= rules.step) {
      rememberPoses(state);
      step(state, {});
      acc -= rules.step
    }
  } else {
    state.tail = (state.tail || 0) + slow
    for (let list of [state.fx, state.clouds])
      for (let i = list.length - 1; i >= 0; i--)
        if ((list[i].life -= slow) <= 0) list.splice(i, 1)
  }
}
overlay.onclick = e => {
  if (finishEpilogue()) return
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
  if(!state||Platform.blocked())return
  if(mode==='end'&&!e.repeat&&finishEpilogue())return
  if ((inBattle(mode)||mode==='watch') && ['Space','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault()
  if (e.repeat) return
  if(e.code==='KeyV')abortFire()
  if (e.code === 'KeyP') {
    if (mode === 'pause') act('resume')
    else pause()
    return
  }
  if (inBattle(mode) && state.offer) {
    if(e.code==='Enter'||e.code==='NumpadEnter'){e.preventDefault();selectLoot(0);return}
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
    if (mode==='end'&&state.drill)leaveDrill()
    else if (mode === 'crew') panel('front')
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
  if(e.code==='KeyZ'&&mode==='play')centerView()
  if (e.code === 'KeyX') actions.height = true
  if (e.code === 'KeyF') actions.switchAmmo = true
  if (e.code === 'KeyR') actions.kit = true
  if (e.code === 'KeyQ') actions.smoke = true
})
window.addEventListener('keyup', e => {
  if(e.code==='Space'&&keys.Space&&mode==='play')actions.tap=true
  keys[e.code] = 0;
  if (e.code === 'KeyC') releaseLock()
})
window.addEventListener('mousemove', e => {
  if (mode !== 'play' && mode !== 'watch') return
  if (!document.pointerLockElement && e.buttons === 0) return
  mouseMotion(e.movementX,e.movementY)
})
renderer.domElement.onmousedown = e => {
  if (touchMode || mode !== 'play' && mode !== 'watch') return
  if (!document.pointerLockElement) {
    let onlyCapture=cursorFreed
    resume()
    if (onlyCapture) return
  }
  if (e.button === 0) {
    shooting = true
  }
  if(e.button===1){
    e.preventDefault()
    freeLook=true
    releaseLock()
    centering=null
    keys.KeyC=0
  }
  if (e.button === 2) zoom = true
}
window.onmouseup = e => {
  if (touchMode) return;
  if(e.button===0&&shooting){
    shooting=false
    if(mode==='play')actions.tap=true
  }
  if(e.button===1)freeLook=false
  if (e.button === 2) zoom = false
}
window.oncontextmenu = e => e.preventDefault()
window.addEventListener('blur',resetControl)
document.addEventListener('visibilitychange',resetControl)
document.onpointerlockchange=()=>{
  if(document.pointerLockElement){
    lockActive=true
    skipMove=true
    moveSize=0
    pendingMove=null
  }else{
    // Opening the live map deliberately releases the mouse. Preserve only
    // locomotion during that transition. Unexpected unlocks reset everything.
    const moving=!lockActive&&mode==='map'?keys:null
    resetControl()
    if(moving)for(const k of ['KeyW','KeyA','KeyS','KeyD','KeyE'])if(moving[k])keys[k]=1
    skipMove=false
    if(lockActive){lockActive=false;pause()}
  }
}
window.onresize = () => {
  if(!state)return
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

// Keep a stable mixer identity per battle, but give a destroyed vehicle
// its own identity. Its final supplies must not trigger live-use sounds
// when death and a smoke discharge occur between two rendered frames.
let audioView=null
function mixBattle(s,t,angle,playing) {
  if (!audioView || Object.getPrototypeOf(audioView)!==s) audioView=Object.create(s)
  if (audioView.lastCount!==s.count) {
    audioView.lastCount=s.count
    audioView.tanks=s.tanks.map(u=>u.loss ? (audioView.tanks[u.id]?.loss && audioView.tanks[u.id]!==u ?
      audioView.tanks[u.id] : Object.create(u)) : u)
  }
  soundFrame(audioView,audioView.tanks[t.id],angle,playing)
}

let repairReminder=null
function remindRepair(s,t){
  if(repairReminder?.state!==s)repairReminder={state:s,shown:false}
  const ready=needsRecovery(t)&&t.kits>0&&!t.repairCd
  if(!ready){
    if(repairReminder.note)repairReminder.note.end=s.time
    if(t.hp>t.cap*.45||t.repairCd>0||!t.kits)repairReminder.shown=false
    return
  }
  if(repairReminder.shown||s.offer||t.progress||s.time-t.hurt<.7||s.finished)return
  // Keep hit feedback visible before suggesting a repair.
  if(s.notices.some(n=>n.end>s.time))return
  tell(s,t,touchMode?L.kitNowTouch:L.kitNow,'info',3.2)
  repairReminder.shown=true
  repairReminder.note=s.notices[0]
}

function frame(now) {
  if(Platform.blocked()){
    last=now
    requestAnimationFrame(frame)
    return
  }
  let dt = clamp((now - last) * .001, 0, .2);
  last = now
  let live = inBattle(mode) || mode === 'watch'
  if (live) {
    if (mode === 'watch' && !freeLook) {
      let d = wrap(state.tanks[watch].gun - yaw);
      yaw = wrap(yaw + clamp(d, -dt * 2.6, dt * 2.6))
    }
    acc += dt * (mode === 'watch' && keys.KeyG ? 4 : 1)
    while (acc >= rules.step) {
      const oldYaw=yaw
      if(keys.ArrowLeft||keys.ArrowRight||keys.KeyC)centering=null
      if(centering&&mode==='play'){
        const u=min(1,(centering.time+=rules.step)/.25)
        yaw=wrap(centering.from+wrap(state.tanks[0].yaw-centering.from)*u*u*(3-2*u))
        pitch=centering.pitch*(1-u*u*(3-2*u))
        if(u===1)centering=null
      }
      if (mode !== 'map') yaw = wrap(yaw + ((keys.ArrowRight || 0) - (keys.ArrowLeft || 0)) * rules.step * (zoom ? .38 : 1.55))
      if(mode==='play'&&!freeLook&&keys.KeyC)followLock(state,state.tanks[0])
      yawStep=wrap(yaw-oldYaw)
      if(touchMode&&mode==='play'&&!centering&&stick.lookId===null&&
         state.time-stick.lookReleasedAt>=1){
        pitch*=.96
        if(abs(pitch)<.0001)pitch=0
      }
      rememberPoses(state)
      step(state, {
        drive: stick.drive || (keys.KeyW || 0) - .61 * (keys.KeyS || 0),
        turn: stick.turn || (keys.KeyD || 0) - (keys.KeyA || 0),
        aim: mode === 'map' || freeLook ? state.tanks[0].gun : yaw,
        height: actions.height,
        hold: mode==='play' && (shooting || keys.Space),
        fire: mode==='play' && actions.tap,
        zoom,
        brake: keys.KeyE || touchMode && !stick.drive && state.tanks[0].service,
        switchAmmo: actions.switchAmmo,
        kit: actions.kit,
        smoke: actions.smoke
      })
      if(mode==='play'&&tracked)checkLock(state,state.tanks[0])
      if(mode==='play')remindRepair(state,state.tanks[0])
      if(state.coach&&!state.coach.missed&&state.time<16&&!state.offer){
        const me=state.tanks[0]
        if(!me.parts&&abs(me.x)<10&&me.z<542&&me.v>3){
          state.coach.missed=true
          tell(state,me,touchMode?L.reverseTouch:L.reverseWreck)
        }
      }
      if(!state.drill)samplePlayer(state);
      actions = {};
      acc -= rules.step
      if(state.drill&&drillDone(state)){
        panel('end')
        break
      }
      if (state.finished || inBattle(mode) && state.tanks[0].hp <= 0) {
        let seen = mode !== 'map'
        panel('end');
        if (seen) epilogue()
        break
      }

      if (mode === 'watch' && state.tanks[watch].hp <= 0) cycle()
    }
  }
  live = inBattle(mode) || mode === 'watch'
  const after = mode === 'end' && state.after > 0
  if (after) playEpilogue(dt)
  let t = state.tanks[watch]
  if (mode === 'map') planner(state,t)
  if (state.offer || shownOffer) showOffer()
  let front = mode === 'front' || mode === 'crew' || mode === 'help' && helpPage === 'front'
  if ((mode !== 'map' || frameHandle%3===0) && (front || live || after || frameHandle < 2)) {
    let a = front ? -.72 + .055 * sin(now * .00017) : wrap(yaw-yawStep*(1-clamp(acc/rules.step,0,1)))
    let shot = front ? {
      ...t,
      paint:mode==='crew'?previewPaint:t.paint,
      kills:profile.best, // рекорд виден кольцами на стволе
      era:mode==='crew'?previewEra:t.era,
      x: -4,
      z: 444,
      yaw: mode==='crew' ? 1.06+sin(now*.00034)*.42 : 1.13,
      gun: .47
    } : t
    let render=()=>{
      let tail=state.tail||0;state.time+=tail
      let v=updateScene(state,shot,a,zoom,pitch,front,after?dt*.62:dt)
      state.time-=tail
      if(live&&state.drill)drillHUD(state,t,a,v)
      else if (live && mode!=='map') drawHUD(state,t,a,v,zoom,keys.KeyM && mode==='watch',mode==='watch')
      else if (mode!=='map') ctx.clearRect(0,0,W,H)
    }
    if (live || after) smoothFrame(state,clamp(acc/rules.step,0,1),render)
    else render()
  }
  mixBattle(state,t,yaw,live)
  frameHandle++
  requestAnimationFrame(frame)
}
window.addEventListener('rubezh:pause', pause)
Platform.start(remote=>{
  loadProfile(remote)
  newBattle(nextSeed())
  panel('front')
  requestAnimationFrame(frame)
  gameEvent('ready',{version:'0.4',platform:Platform.status})
})
