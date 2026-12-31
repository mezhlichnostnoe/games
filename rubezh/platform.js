'use strict'
// The embedding page owns SDK loading and credentials. No host is inferred from a URL.
const Platform=(()=>{
  const config=window.RubezhConfig||{}, provider=config.provider
  const hosted=provider==='gamepush'||provider==='yandex'
  const holds=new Set()
  let api=null, storageKey=hosted?'rubezh.v2.'+provider+'.offline':'rubezh.v2'
  let pending=null, writing=false, committed='', started=false, status=hosted?'loading':'local'
  const blocked=()=>holds.size>0
  function safe(fn){
    try { Promise.resolve(fn()).catch(()=>{}) } catch {}
  }
  function soundGate(){
    if(typeof Sound==='undefined'||!Sound.ctx)return
    safe(()=>blocked()?Sound.ctx.suspend():Sound.ctx.resume())
  }
  function hold(reason,active){
    if(active)holds.add(reason)
    else holds.delete(reason)
    if(!started)return
    if(blocked())pause()
    overlay.inert=blocked()
    soundGate()
  }
  window.addEventListener('blur',()=>hold('blur',true))
  window.addEventListener('focus',()=>hold('blur',false))
  // Run after the mixer's visibility listener as well.
  document.addEventListener('visibilitychange',()=>{
    hold('hidden',document.hidden)
    if(blocked())queueMicrotask(soundGate)
  })
  for(const name of ['pointerdown','pointerup','touchend','click','keydown'])
    window.addEventListener(name,e=>{
      if(blocked() && (e.target===window || e.target===document || e.target.closest?.('#overlay,#loot,#pads,canvas')))
        e.stopImmediatePropagation()
    },true)
  function deadline(p,ms){
    let timer
    return Promise.race([p,new Promise((_,fail)=>{timer=setTimeout(()=>fail(Error('timeout')),ms)})])
      .finally(()=>clearTimeout(timer))
  }
  function progress(input){
    const data={}
    for(const k of ['matches','best','wins','xp','paint','level']){
      const v=input?.[k]
      if(Number.isSafeInteger(v)&&v>=0)data[k]=v
    }
    for(const id of ['honorFirst','honorFar','honorRam','honorDrop','honorLast','honorNoKit','honorTriple']){
      const n=input?.honors?.[id]
      if(Number.isSafeInteger(n)&&n>0)(data.honors??={})[id]=n
    }
    const d=input?.daily,count=n=>Number.isSafeInteger(n)&&n>=0
    if(d&&count(d.day)&&Array.isArray(d.have)&&d.have.length<=3&&d.have.every(count))data.daily={day:d.day,have:[...d.have]}
    return data
  }
  // Match count and cumulative XP only grow. Never add two copies of the same match.
  function select(local,remote){
    const a=progress(local),b=progress(remote)
    const delta=(a.matches||0)-(b.matches||0)||(a.xp||0)-(b.xp||0)
    return delta>0?a:{...a,...b}
  }
  async function flush(){
    if(writing||!api?.write)return
    writing=true
    try{
      while(pending!==null){
        const item=pending
        pending=null
        if(item!==committed){
          await api.write(JSON.parse(item))
          committed=item
        }
        status='online'
      }
    }catch{
      status='unsynced' // device copy remains authoritative until next successful write
    }finally{writing=false}
  }
  function save(profile){
    if(!api?.write)return
    pending=JSON.stringify(progress(profile))
    flush()
  }
  async function yandex(){
    const ya=await(config.sdk||window.YaGames.init())
    return {
      bind(){
        ya.on?.('game_api_pause',()=>hold('sdk',true))
        ya.on?.('game_api_resume',()=>hold('sdk',false))
      },
      ready:()=>ya.features?.LoadingAPI?.ready(),
      play:on=>on?ya.features?.GameplayAPI?.start():ya.features?.GameplayAPI?.stop(),
      async connect(){
        const user=await ya.getPlayer()
        return {
          id:user.getUniqueID(),
          read:async()=>(await user.getData(['rubezh']))?.rubezh,
          write:data=>user.setData({rubezh:data},true)
        }
      },
      available:()=>!!ya.adv?.showRewardedVideo,
      reward:()=>new Promise(resolve=>{
        let earned=false, closed=false
        ya.adv.showRewardedVideo({callbacks:{
          onRewarded:()=>{if(!closed)earned=true},
          onClose:()=>{closed=true;resolve(earned)},
          onError:()=>{closed=true;resolve(false)}
        }})
      })
    }
  }
  async function gamepush(){
    const gp=await(config.sdk||window.gp)
    if(!gp?.player)throw Error('SDK')
    const field=config.field||'rubezhProgress'
    return {
      bind(){
        gp.on('pause',()=>hold('sdk',true))
        gp.on('resume',()=>hold('sdk',false))
        if(gp.isPaused)hold('sdk',true)
      },
      ready:()=>gp.gameStart(),
      play:on=>on?gp.gameplayStart():gp.gameplayStop(),
      async connect(){
        const user=gp.player
        await user.ready
        const id=user.id
        return { id, read(){
          const data=user.get(field)
          return typeof data==='string'&&data?JSON.parse(data):data||null
        }, async write(data){
          if(user.id!==id)throw Error('account')
          user.set(field,JSON.stringify(data))
          if(await user.sync()===false)throw Error('sync')
        }}
      },
      available:()=>!!gp.ads?.isRewardedAvailable,
      reward:()=>gp.ads.showRewardedVideo()
    }
  }
  async function load(){
    const until=performance.now()+4500
    const wait=p=>deadline(p,Math.max(1,until-performance.now()))
    try{
      api=await wait(provider==='gamepush'?gamepush():yandex())
      api.bind()
      const user=await wait(api.connect())
      if(!user.id)throw Error('identity')
      storageKey='rubezh.v2.'+provider+'.'+encodeURIComponent(user.id)
      const remote=await wait(user.read())
      if(remote!=null&&(typeof remote!=='object'||Array.isArray(remote)||
        Object.keys(remote).some(k=>!(k in progress(remote)))))throw Error('invalid')
      committed=JSON.stringify(progress(remote))
      api.write=user.write
      status='online'
      return remote
    }catch{
      status='offline'
      return null // Never write a blank profile over a failed or timed-out read.
    }
  }
  function start(callback){
    const launch=data=>{
      callback(data)
      started=true
      hold('hidden',document.hidden)
      safe(()=>api?.ready())
    }
    if(hosted)load().then(launch)
    else launch(null)
  }
  window.addEventListener('rubezh:playstate',e=>safe(()=>api?.play(e.detail.playing)))
  function available(){
    try{return config.rewarded===true&&!!api?.available()}catch{return false}
  }
  async function reward(){
    if(blocked()||!available())return false
    hold('reward',true)
    try{return await deadline(api.reward(),180000)===true}
    catch{return false}
    finally{hold('reward',false)}
  }
  return {start,select,save,progress,blocked,available,reward,
    get key(){return storageKey},get status(){return status}}
})()
