'use strict'
// Read-only cues based on the same route and contacts as the HUD. All timers
// use simulation time. No extra sensor, input injection or paused choices.
function firstDrive(){
  return {seen:new Set(),current:null,moved:false,stopped:false,contact:null,aimed:false}
}
function coaching(s,t,goal,view){
  // A visible gun winding up is a combat warning, also after the tutorial.
  const threat=view.contacts.find(u=>u.charge>.05&&abs(wrap(bearing(u,t)-u.gun))<.08)
  if(t.charge>0||threat){
    const pct=round(t.charge*100)
    const msg=t.charge>0?(pct===100?L.releasePower:L.charging+pct+'%'):''
    return {id:'power',msg:threat?L.dangerShot+(msg?' · '+pct+'%':''):msg,to:threat,danger:!!threat}
  }
  const c=s.coach
  if(!c||mode!=='play'||s.time>60||dist(t,s.zone)>s.zone.r-6)return null
  const now=s.time,old=c.current
  if(abs(t.v)>1||stick.drive||keys.KeyW||keys.KeyS)c.moved=true
  if(t.progress>0||t.parts)c.stopped=true
  const target=(view.contacts.includes(tracked)?tracked:null)||view.lock||view.contacts.reduce((u,v)=>!u||d2(t,v)<d2(t,u)?v:u,null)
  if(target)c.contact??=now
  else c.contact=null
  const point=goal?.next||goal?.p
  function cue(id,msg,pad,to,seconds=5){
    if(old?.id===id){
      if(now>=old.until)return null
      old.to=to
      return old
    }
    if(c.seen.has(id))return null
    c.seen.add(id)
    return {id,msg,pad,to,until:now+seconds,shots:t.fired}
  }
  function choose(){
    const n=t.hits-t.penetrations
    if(t.lastHit&&!t.lastHit.dmg&&now-t.lastHit.at<4.5){
      if(old&&['side','ammo'].includes(old.id)&&old.shots!==t.fired)return null
      if(n===1)return cue('side',L.coachSide,null,target)
      if(n>=2&&!t.useSpecial&&t.special>0)return cue('ammo',touchMode?L.coachShell:L.coachAmmo,'shell')
    }
    if(target&&now>=8&&!t.fired){
      if(now-c.contact<.35)return null
      const a=abs(wrap(bearing(t,target)-yaw))
      if(tracked||view.lock)c.aimed=true
      if(a>.3&&!c.aimed)return cue('aim',touchMode?L.coachSwipe:L.coachAim,null,target)
      if(!c.aimed&&!keys.KeyC&&a<=.3){
        const lock=cue('lock',touchMode?L.coachTouchLock:L.coachLock,'lock',target,2.8)
        if(lock)return lock
      }
      if(a<.31)return cue('fire',touchMode?L.coachTapFire:L.coachFire,'fire',target)
      return null
    }
    if(s.offer&&t.parts===0)return cue('pick',touchMode?L.coachTap:L.coachPick,'pick',null,6)
    if(!c.moved&&now>.85&&!t.parts&&!t.service&&goal?.p.kind==='wreck')return cue('drive',touchMode?L.coachStick:L.coachDrive,'stick',point,8)
    if(!c.stopped&&goal?.p.kind&&dist(t,goal.p)<goal.p.r+35&&abs(t.v)>3)
      return cue('stop',touchMode?L.coachRelease:L.coachStop,'stick',goal.p)
    if(!s.offer&&!t.progress&&!target&&point){
      if(t.parts===1&&!t.service)return cue('parts',L.coachParts,null,point)
      if(t.parts>=2&&!t.era&&goal.p.kind==='shop')return cue('shop',L.coachShop,null,point)
    }
    return null
  }
  c.current=choose()
  return c.current
}
function coachLabel(c,t,x,y,size){
  let dir=c.to?wrap(bearing(t,c.to)-yaw):0
  let arrow=c.id==='stop'?'↓':c.to?(abs(dir)<.13?'↑':dir<0?'◀':'▶'):
    c.pad==='pick'?'◀':c.pad==='shell'?'↓':c.pad?'▶':'◆'
  tag(arrow+'  '+c.msg,x,y,c.danger?red:gold,size)
}
function coachHighlight(c){
  const pad=c?.pad||''
  if(pads.dataset.hint!==pad)pads.dataset.hint=pad
  loot.classList.toggle('guided',pad==='pick')
  if(pad==='stick'&&touchMode){
    const x=stick.id==null?87:stick.x,y=stick.id==null?H-87:stick.y
    circle(x,y,60,gold,2)
    if(c.id==='drive')path([[x-8,y-36],[x,y-46],[x+8,y-36]],gold,3)
  }
}
