'use strict';
// A 16-bar score. All note times use the audio clock, independent of display FPS.
let scoreBus,seaBus,barStep=0,nextNote=0;
function startScore(){
  scoreBus=ctx.createGain();seaBus=ctx.createGain();
  for(const bus of [scoreBus,seaBus]){bus.gain.value=0;bus.connect(ctx.destination)}
  const waves=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate);
  const channel=waves.getChannelData(0);
  for(let i=0;i<channel.length;i++)channel[i]=(Math.random()*2-1)*(.68+.32*Math.sin(i*2*Math.PI/channel.length));
  const wind=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
  wind.buffer=waves;wind.loop=true;filter.type='lowpass';filter.frequency.value=720;
  wind.connect(filter);filter.connect(seaBus);wind.start()
}
function mixScore(){
  const now=ctx.currentTime;
  scoreBus.gain.setTargetAtTime(active&&save.music&&!sdk?.muteMusic?1:0,now,.05);
  seaBus.gain.setTargetAtTime(active&&!save.mute&&!sdk?.muteEffects?.043:0,now,.07);
  if(!active||sdk?.muteMusic||!save.music)nextNote=0
}
function pluck(key,at,length,volume,type='sine'){
  const node=ctx.createOscillator(),env=ctx.createGain();
  node.type=type;node.frequency.value=440*2**((key-69)/12);
  env.gain.setValueAtTime(.00001,at);
  env.gain.linearRampToValueAtTime(volume,at+.022);
  env.gain.exponentialRampToValueAtTime(.00001,at+length);
  node.connect(env);env.connect(scoreBus);node.start(at);node.stop(at+length)
}
const harmony=[
  [38,57,61,66],[45,57,61,64],[47,59,62,66],[43,55,59,62],
  [38,57,62,66],[42,57,61,64],[43,59,62,66],[45,57,62,64],
  [47,59,62,66],[42,57,61,64],[43,59,62,66],[38,57,62,66],
  [40,55,59,64],[43,55,59,62],[45,57,61,64],[38,57,62,66]
];
function playScore(){
  if(!ctx||!active||sdk?.muteMusic||!save.music||ctx.state!=='running')return;
  const now=ctx.currentTime;
  if(nextNote<now)nextNote=now+.02;
  while(nextNote<now+.14){
    const bar=barStep>>3,i=barStep%8,notes=harmony[bar];
    if(!i||i===5)pluck(notes[0]+(i?12:0),nextNote,2.1,i?.023:.05);
    const k=[1,0,2,3,0,2,3,0][i];
    if(k&&!(bar%4===3&&i>=4))pluck(notes[k],nextNote,1.3,.019,'triangle');
    if(bar%4!==2&&(i===1||i===4||i===7&&bar%2)){
      const melody=notes[i===1?3:i===4?2:1]+(deep?0:12);
      pluck(melody,nextNote,1.8,.024);
      pluck(melody,nextNote+.34,1,.007)
    }
    nextNote+=.34;barStep=(barStep+1)%128
  }
}
