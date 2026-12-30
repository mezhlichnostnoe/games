// Копия qa/astra/sound/mixer.js, ставит foley/pack.cjs. Руками не править.
// Общий для стенда и будущего переноса микшер. Все времена в секундах AudioContext.
// Для игрового step оставить исходный обработчик. Для остальных play передавать id, o и v из Sound.play.
(function (root) {
 'use strict'
 function choose(map,id,o={},index=0){
   const item=map.sounds[id],rule=item.condition
   let list=item.files
   if(rule){
     const [field,op,n,variant]=rule,v=o[field]
     if(op==='<'?v<n:op==='>'?v>n:v===n)list=item[variant]
   }
   const file=list[index%list.length],r=item.rate
   const speed=r?2**(((o[r.field]||0)%r.modulo)*r.semitones/12):1
   return {item,file,count:list.length,speed,gain:item.volume*map.trims[file]}
 }
 function join(buffer,loop,seconds){
   const rate=buffer.sampleRate,end=Math.round(loop.loopEnd*rate)
   const start=Math.round(loop.loopStart*rate),w=Math.min(start,Math.round(seconds*rate))
   if(buffer.length<end)throw Error('Слишком короткий MP3')
   for(let c=0;c<buffer.numberOfChannels;c++){
     const a=buffer.getChannelData(c)
     for(let j=end-w;j<end;j++){
       const p=.5+.5*Math.cos(Math.PI*(end-j)/w)
       a[j]+=p*(a[start+j-end]-a[j])
     }
   }
   return buffer
 }
 function hold(param,t){
   if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(t)
   else{const v=param.value;param.cancelScheduledValues(t);param.setValueAtTime(v,t)}
 }
 function create(ac,map,output=ac.destination){
   const config=map.mix,duck=config.duck
   const limit=ac.createDynamicsCompressor()
   limit.threshold.value=config.outputCeiling;limit.knee.value=4
   limit.ratio.value=14;limit.attack.value=.002;limit.release.value=.15
   const master=ac.createGain();master.gain.value=config.master
   master.connect(limit).connect(output)
   const score=ac.createGain(),fx=ac.createGain(),amb=ac.createGain()
   for(const g of [score,fx,amb])g.connect(master)
   const last=new Map(),voices=new Set()
   let lowUntil=0,depth=0
   function duckMusic(at,duration,amount=1){
     if(amount<=.02)return
     if(at>=lowUntil)depth=0
     const p=score.gain
     // Повторы продлевают паузу в восстановлении. Ослабление в группе не складывается.
     depth=Math.max(depth,Math.min(amount,1))
     const value=10**(duck.db*depth/20)
     lowUntil=Math.max(lowUntil,at+Math.min(duration,1.3)+duck.hold)
     hold(p,at)
     p.linearRampToValueAtTime(value,at+duck.attack)
     p.setValueAtTime(value,lowUntil)
     p.linearRampToValueAtTime(1,lowUntil+duck.release)
   }
   function restore(){
     const p=score.gain,t=ac.currentTime
     lowUntil=depth=0;hold(p,t);p.linearRampToValueAtTime(1,t+.08)
   }
   function play(id,buffer,choice,v=1,at=ac.currentTime){
     const {item,file,speed,gain}=choice
     const src=ac.createBufferSource(),node=ac.createGain()
     const len=buffer.duration/speed
     src.buffer=buffer;src.playbackRate.value=speed
     if(item.loopEnd){src.loop=true;src.loopStart=item.loopStart;src.loopEnd=item.loopEnd}
     // Пачки продаж, повторяемые щелчки и несколько одновременно сработавших ставней.
     const previous=last.get(id),gap=previous===undefined?1:at-previous
     const scale=gap<.042?.35:gap<.15?.8:1
     last.set(id,at)
     node.gain.value=gain*v*scale
     src.connect(node).connect(fx)
     duckMusic(at,len,item.duck*Math.min(v,1))
     const event={src,gain:node,file,len,stop(t=ac.currentTime){
       node.gain.setTargetAtTime(0,t,.007);src.stop(t+.045)
     }}
     voices.add(event)
     src.onended=()=>voices.delete(event)
     src.start(at,item.loopStart||0)
     return event
   }
   function stopFX(){
     for(const event of voices)event.stop()
     last.clear();restore()
   }
   return {master,score,amb,fx,limit,play,duckMusic,restore,stopFX}
 }
 root.HushMix={choose,join,create,hold}
})(globalThis)