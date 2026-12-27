 
(() => {
'use strict';
let ctx, master, bus, tune, fx, level1=[1,1], noise, muted=false, paused=false, requested='none', active, wind;
let previous=0, distance=0, axle=0;
const last=new Map();
const quiet=()=>!ctx||muted||paused;
const scenes={drive:[330,950,.066],town:[610,1800,.038],night:[210,690,.086],boss:[150,470,.113]};
function gate(){
if(!master)return;
master.gain.value=paused||muted?0:.76;
if(paused)ctx.suspend().then(()=>{if(!paused)return ctx.resume()}).catch(()=>{});
else if(ctx.state!=='closed')ctx.resume().catch(()=>{});
previous=ctx.currentTime;
}
function unlock(){
if(ctx){
if(!paused&&ctx.state==='suspended')ctx.resume().catch(()=>{});
return;
}
const Audio=window.AudioContext||window.webkitAudioContext;
if(!Audio)return;
try{
ctx=new Audio();
master=ctx.createGain();
bus=ctx.createDynamicsCompressor();
bus.threshold.value=-15;bus.knee.value=10;bus.ratio.value=6;
bus.attack.value=.003;bus.release.value=.16;
bus.connect(master).connect(ctx.destination);
tune=ctx.createGain();fx=ctx.createGain();  
tune.gain.value=level1[0];fx.gain.value=level1[1];tune.connect(bus);fx.connect(bus);
noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
const a=noise.getChannelData(0);
for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
gate();arrived();scene(requested);
}catch{ctx?.close().catch(()=>{});ctx=master=null}
}
 
const keys=['menu','road','town','night','dawn','boss1','boss2','boss3','boss4','boss5'];
const backing={menu:'town',road:'drive',dawn:'town',night:'night',town:'town'};
const gains={menu:.28,road:.365,town:.36,night:.247,dawn:.37};
let declared=[],music,version=0,wait,bank,intensity=0,duckUntil=0;
const cache=new Map(),variant=new Map();
const counts={"menu":2,"road":2,"town":1,"night":2,"boss1":2,"boss2":2,"boss3":2,"boss4":2,"dawn":1,"boss5":2,"bank":2};
function files(k){const name=k==='bank'?'sound-bank':'track-'+k;return Array.from({length:counts[k]||0},(_,i)=>name+(i?'-'+(i+1):'')+'.js')}
async function decode(data){
try{return await decodeOnce(data)}catch(e){console.warn("Audio decode: retry",e)}
try{return await decodeOnce(data)}catch(e){console.warn("Audio decode failed",e);throw e}
}
function decodeOnce(data){
const str=atob(data),a=new Uint8Array(str.length);
for(let i=0;i<a.length;i++)a[i]=str.charCodeAt(i);
return new Promise((resolve,reject)=>ctx.decodeAudioData(a.buffer,resolve,reject));
}
function heat(k){
intensity=Math.min(1,Math.max(0,Number(k)||0));
if(!music)return;
const t=ctx.currentTime;
music.bright.frequency.setTargetAtTime(6700+intensity*10900,t,.47);
music.level.gain.setTargetAtTime((gains[music.key]||.397)*(1+.27*intensity),t,.31);
}
function score(key){
clearTimeout(wait);
const rev=++version;pending=null;
if(music?.key===key)return;
if(music?.key==='dawn'&&key==='road')return;  
if(music){
const t=ctx.currentTime;
music.level.gain.setTargetAtTime(0,t,.13);
music.src.stop(t+.83);music=null;
}
if(!keys.includes(key))return;
if(!window.Tracks?.[key]){pending=key;
return;
}
if(!cache.has(key)){
cache.set(key,decode(window.Tracks[key]).then(b=>{
const n=Math.round(.003*b.sampleRate);
for(let c=0;c<b.numberOfChannels;c++){
const a=b.getChannelData(c);
for(let j=0;j<n;j++){const k=.5-.5*Math.cos(Math.PI*j/n);a[j]*=k;a[a.length-1-j]*=k}
}
return b
}));
if(cache.size>3)cache.delete(cache.keys().next().value);
}
cache.get(key).then(buffer=>{
if(rev!==version)return;
const src=ctx.createBufferSource(),level=ctx.createGain(),bright=ctx.createBiquadFilter();
src.buffer=buffer;src.loop=key!=='dawn';level.gain.value=0;
bright.type='lowpass';bright.Q.value=-3;bright.frequency.value=6700;
src.connect(bright).connect(level).connect(tune);
music={key,src,level,bright};heat(intensity);
src.onended=()=>{if(music?.src!==src)return;music=null;if(requested==='road')score('road')};
src.start();
}).catch(()=>cache.delete(key));
}
function scene(name){
requested=keys.includes(name)||name==='drive'||name==='boss'?name:'none';
if(!ctx||active===requested)return;
active=requested;intensity=0;score(active);
const t=ctx.currentTime;
if(wind){
wind.level.gain.setTargetAtTime(0,t,.135);
for(const n of wind.sources)n.stop(t+.85);
wind=null;
}
if(active==='none')return;
const [low,high,volume]=scenes[backing[active]||active]||scenes.boss;
const level=ctx.createGain();
level.gain.value=0;level.gain.setTargetAtTime(volume,t,.32);level.connect(fx);
wind={level,sources:[]};
for(const freq of [low,high]){
const air=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
air.buffer=noise;air.loop=true;air.playbackRate.value=freq===high?.78:1.07;
filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=freq===low?.47:1.7;
const drift=ctx.createOscillator(),depth=ctx.createGain();
drift.frequency.value=freq===low?.137:.253;depth.gain.value=freq*.38;
drift.connect(depth).connect(filter.frequency);drift.start();
air.connect(filter).connect(level);air.start(t,Math.random()*2);
wind.sources.push(air,drift);
}
}
function pulse(from,to,len,vol,wave='noise',delay=0,longTail=false){
const t=ctx.currentTime+delay, end=t+len, env=ctx.createGain();
const hiss=wave==='noise',src=hiss?ctx.createBufferSource():ctx.createOscillator();
let tone=src;
if(hiss){
src.buffer=noise;tone=ctx.createBiquadFilter();tone.type='bandpass';
tone.Q.value=.76;src.connect(tone);
}else src.type=wave;
tone.frequency.setValueAtTime(from,t);tone.frequency.exponentialRampToValueAtTime(to,end);
env.gain.setValueAtTime(.00001,t);
env.gain.linearRampToValueAtTime(vol,t+Math.min(.032,len*.065));
if(longTail)env.gain.exponentialRampToValueAtTime(.002,end-.06);
env.gain.exponentialRampToValueAtTime(.00001,end);
tone.connect(env).connect(fx);
if(hiss)src.start(t,Math.random()*.72);else src.start(t);
src.stop(end+.01);
}
 
const weights={blizzard:.078,snuff:.165,gun5:.122,mortar5:.192,tesla5:.15,pair:.29,rope:.42,strap:.45,lantern:.09,turn:.29,page:.38,hornHome:.6,specsDrop:.45,stepWood:.45,lastSteam:.48,lordSlam:.55,portalOpen:.42,portalHit:.275,portalClose:.46,lordHeal:.17,points:.35,rifle:.305,gun:.158,mortar:.246,tesla:.218,step:.096,kill:.112,hurt:.259,
bossHurt:.26,bossDie:.63,explode:.41,crash:.33,thunder:.39,howl:.33,coins:.18,
loot:.23,buy:.22,merge:.29,horn:.275,brake:.248,rail:.099,chuff:.065};
const shouts=new Set(['lordSlam','portalOpen','boss','giantRoar','wyrmRoar','mireRoar','lordRise','bossDie']);
const gaps={blizzard:6.06,gun5:.12,mortar5:.25,tesla5:.18,pair:.45,lantern:.52,portalHit:.088,lordHeal:2.82,lordSlam:1,portalOpen:.3,portalClose:.21,rifle:.086,gun:.067,tesla:.095,mortar:.125,step:.135,bossHurt:.37,bossDie:1.5,rockfall:.51,thunder:.65};
const combat=new Set(["gun5","mortar5","tesla5","gun","rifle","tesla","mortar","kill","hurt","crash","explode","bossHurt"]);
let crowd=0,impactAt=-10;
let volley=0,lastShot=-10;
function sample(k,gain=1,delay=0,speed=1){
const buffer=bank;
if(!buffer||!Object.hasOwn(clips,k))return false;
const t=ctx.currentTime+delay,options=clips[k],n=options.length;
let i=n===1?0:Math.floor(Math.random()*n);
if(n>1&&variant.get(k)===i)i=(i+1)%n;
variant.set(k,i);
const [start,duration]=options[i],s=ctx.createBufferSource(),g=ctx.createGain();
s.buffer=buffer;
const speed1=(k==='lordHeal'||k==='blizzard')?1:speed*(1+(Math.random()-.5)*(n>1?.12:.048));
s.playbackRate.value=speed1;
if(k==='rifle'||k==='gun'){
volley=t-lastShot<.285?Math.min(3,volley+1):0;
lastShot=t; gain*=.75**volley;
}
 
if(combat.has(k)&&(active==='boss'||/^boss[1-5]$/.test(active))){
crowd*=Math.exp(-Math.max(0,t-impactAt)/.21);
impactAt=t;
const important=k==='rifle'||k==='hurt';
gain*=Math.max(important?.68:.34,1/(1+crowd*(important?.21:.49)));
crowd=Math.min(5,crowd+1);
}
const roar=shouts.has(k);
if(roar||k==='lordSlam')duckUntil=t+duration/speed1;
g.gain.value=(weights[k]??(roar?.56:.31))*gain*(t<duckUntil&&!roar&&k!=='lordSlam'?.48:1);
s.connect(g).connect(fx);s.start(t,start,duration);
return true;
}
function engine(speed){
if(quiet())return;
const t=ctx.currentTime,v=Math.min(28,Math.max(0,Number(speed)||0));
const dt=Math.min(.09,t-previous);previous=t;
if(v<.18){distance=0;return}
distance+=v*dt;
if(distance<2.35)return;
distance%=2.35;
const f=Math.min(1,v/21),gain=.37+.63*f;
sample('chuff',(axle%2?.62:1)*gain,0,.81+.34*f);
if(axle++%2===0){
const level=(active==='night'||active.startsWith('boss')?.67:1)*gain;
sample('rail',level,.014);
if(Math.random()>.22)sample('rail',level*.65,.135-.073*f+Math.random()*.012,.91);
}
}
function step(){if(!quiet()&&allowed('step',gaps.step))sample('step')}
function allowed(id,interval){
const now=ctx.currentTime;
if(now-(last.get(id)??-10)<interval)return false;
last.set(id,now);return true;
}
const hits={
bell:[2670,360,.094,.154],snore:[237,486,.67,.077],wake:[361,68,.68,.287],
lock:[3200,540,.064,.126],safe:[463,83,.37,.264],alarm:[1540,830,.163,.178],
snap:[5860,610,.119,.33],home:[1240,260,.108,.117],
ghost:[1580,225,1.67,.273],fire:[685,139,1.42,.284],
crash:[181,37,.65,.181,'triangle'],save:[4190,643,.162,.134],
golden:[2840,2791,.638,.068,'sine'],steam:[3840,920,.104,.117],
ice:[690,5910,.49,.19],crack:[4360,930,.116,.313],
flap:[780,117,.258,.247],buy:[1790,702,.077,.168],unlock:[464,106,.234,.225],
train:[336,69,.54,.32],hook:[4170,795,.143,.135],
switch:[1740,235,.15,.192],ram:[108,26,.78,.34,'sine'],
coins:[3480,2160,.059,.042],
click:[1380,390,.051,.073,'triangle'], tap:[1450,135,.16,.207],
grab:[740,1280,.096,.077,'triangle'],place:[235,57,.23,.21,'triangle'],
merge:[466,3500,.49,.24],kill:[946,140,.325,.123],
search:[770,2900,.58,.21],loot:[2980,2200,.22,.079,'sine'],
ambush:[2490,103,.95,.38],arrive:[4600,770,1.23,.204],
night:[901,140,1.68,.33],boss:[134,33,1.41,.177,'sawtooth'],
dawn:[510,3680,1.78,.183],starved:[250,33,.57,.166,'triangle'],
won:[470,4600,1.29,.291],lost:[940,70,1.73,.37],
brake:[5500,671,1.85,.244],hurt:[158,37,.35,.245,'triangle'],
door:[718,190,.38,.21],explode:[1150,64,.93,.41],horn:[212,181,1.63,.155,'sawtooth']
};
const limits={bell:.8,snore:1.04,wake:.73,lock:.095,safe:.65,alarm:1.2,snap:.21,home:1.35,ghost:1.4,fire:1.2,crash:.127,save:.39,golden:.79,steam:.073,ice:.19,crack:.106,flap:.14,buy:.08,unlock:.64,train:.35,hook:.11,switch:.26,ram:.37,coins:.055,horn:.85,brake:.78,kill:.118,grab:.074,explode:.16,hurt:.18};
function play(name,detail){
if(quiet())return;
const key=name==='shot'?(['gun','tesla','mortar','rifle'].includes(detail)?detail:'rifle'):name;
if(Object.hasOwn(clips,key)){
if(allowed(key,gaps[key]||limits[key]||(shouts.has(key)?.7:.08))){
if(!sample(key)&&Object.hasOwn(hits,key))pulse(...hits[key]);
if(key==='tesla')pulse(1820,102,.178,.037,'sawtooth');
}
return;
}
if(!Object.hasOwn(hits,name)||!allowed(name,limits[name]||.056))return;
pulse(...hits[name]);
switch(name){
case 'bell':
 
for(const [hz,len,v] of [[253,1.54,.111],[504,1.28,.082],[508,1.17,.05],[613,.91,.044],[1367,.52,.045],[2135,.28,.027]])
pulse(hz*1.006,hz,len,v,'sine',.008,true);
break;
case 'snore':
for(let i=0;i<12;i++){
const t=i/12;
pulse(68+t*49,52+t*23,.135,.031*Math.sin(t*Math.PI),'triangle',t*.54);
}
pulse(536,153,.52,.052,'noise',.58);break;
case 'wake':
pulse(57,116,.37,.154,'triangle');
pulse(123,39,.94,.17,'triangle',.19,true);
for(let i=0;i<14;i++){
const t=i/14;
pulse(685-t*410,193-t*103,.26,.15*(1-t*t),'noise',i*.047);
pulse(142-t*66,65,.14,.054*(1-t),'sawtooth',i*.047+.015);
}break;
case 'lock':
pulse(752,281,.046,.084,'triangle');
pulse(4600,947,.03,.091,'noise',.047);break;
case 'safe':
pulse(211,49,.23,.156,'triangle');
pulse(1770,237,.21,.171,'noise',.13);
for(let i=0;i<5;i++)pulse(2490+i*237,2010+i*270,.29,.037,'sine',.25+i*.072);
break;
case 'alarm':
for(const at of [0,.29]){
pulse(538,948,.23,.083,'square',at);
pulse(816,1410,.2,.041,'sine',at);
}break;
case 'snap':
pulse(1220,73,.235,.117,'sawtooth');
pulse(4310,357,.157,.245,'noise',.066);
pulse(208,42,.3,.134,'triangle',.059);break;
case 'home':
 
pulse(294,123,.158,.12,'triangle',.049);
pulse(384,127,1.34,.17,'noise',.114);
pulse(678,675,1.59,.066,'sine',.136,true);
pulse(682,679,1.46,.051,'sine',.137,true);
pulse(1823,1817,.85,.028,'sine',.139);break;
case 'ghost':
 
pulse(376,255,1.86,.079,'sine',.065);
pulse(381,247,1.68,.058,'sine',.107);
pulse(928,217,1.43,.152,'noise',.313);
pulse(326,235,1.24,.036,'sine',.568);break;
case 'fire':
pulse(1800,396,1.32,.168,'noise',.133);
for(let i=0;i<9;i++){
const at=i*.113+Math.random()*.081;
pulse(2710+Math.random()*2940,470,.048+Math.random()*.108,.16-i*.009,'noise',at);
if(i%3===0)pulse(430,134,.142,.059,'triangle',at);
}break;
case 'crash':
 
pulse(1880,117,.271,.216);
pulse(3239,516,.162,.143,'noise',.042);
pulse(96,32,.462,.127,'sine',.082);
pulse(809,126,.377,.131,'noise',.147);break;
case 'save':
pulse(224,65,.204,.141,'triangle',.042);
pulse(599,2490,.309,.158,'noise',.072);
pulse(2189,459,.084,.195,'noise',.298);
pulse(1475,1321,.296,.048,'sine',.309);break;
case 'golden':
 
pulse(1690,1680,.74,.053,'sine');
pulse(4657,4567,.346,.035,'sine',.006);
pulse(6094,2288,.176,.111,'noise',.009);
pulse(2802,2745,.482,.025,'sine',.085);break;
case 'steam':
pulse(911,331,.091,.067,'noise',.009);
pulse(194,81,.061,.038,'triangle');break;
case 'ice':
 
pulse(1726,2271,.282,.043,'sine',.047);
pulse(3479,3614,.197,.025,'sine',.111);
pulse(6820,2950,.085,.164,'noise',.172);break;
case 'crack':
pulse(460,86,.111,.139,'triangle');
for(let i=0;i<4;i++){
const t=.027+i*i*.012;
pulse(6120-i*520,1350,.094,.147-i*.021,'noise',t);
pulse(3162+i*421,2780+i*368,.106,.031-i*.005,'sine',t);
}break;
case 'flap':
 
pulse(1040,168,.214,.195,'noise',.109);
pulse(228,57,.174,.162,'triangle',.165);
pulse(2836,510,.105,.154,'noise',.181);break;
case 'buy':
pulse(2645,2590,.175,.045,'sine',.012);
pulse(3921,3840,.108,.024,'sine',.014);
pulse(710,186,.102,.161,'noise',.081);
pulse(257,94,.095,.101,'triangle',.091);break;
case 'unlock':
 
pulse(3264,573,.129,.219,'noise',.082);
pulse(1041,3760,.714,.19,'noise',.134);
pulse(747,90,.267,.28,'noise',.36);
pulse(187,44,.341,.163,'triangle',.371);
pulse(1525,1428,.44,.039,'sine',.39);break;
case 'train':
pulse(124,39,.46,.213,'triangle');
pulse(1540,186,.35,.181,'noise',.099);
pulse(413,333,.34,.052,'sine',.111);break;
case 'hook':
pulse(1686,891,.111,.067,'triangle');
pulse(945,337,.238,.158,'noise',.072);break;
case 'switch':
pulse(381,93,.14,.104,'triangle',.026);
pulse(2194,525,.118,.136,'noise',.149);break;
case 'ram':
pulse(1420,64,.534,.447);
pulse(217,33,.325,.173,'triangle',.042);
pulse(2518,173,.642,.174,'noise',.097);break;
case 'coins':
pulse(2400+Math.random()*410,1570,.046,.018,'sine',.006);break;
case 'horn':pulse(1200,372,1.81,.221);break;
case 'brake':pulse(1975,740,1.42,.044,'triangle',.11);break;
case 'door':pulse(180,55,.22,.22,'triangle',.21);break;
case 'hurt':pulse(2560,167,.219,.199);break;
case 'explode':pulse(124,29,.89,.33,'sine');pulse(3920,580,.44,.167,'noise',.08);break;
case 'place':case 'search':pulse(3100,682,.16,.118,'noise',.095);break;
case 'merge':case 'lost':case 'won':case 'ambush':case 'boss':pulse(122,34,.69,.18,'sine');break;
}
}
function wants(){
const k=requested==='drive'?'road':requested==='boss'?'night':requested;
const next={menu:'road',road:'town',town:'night',night:'dawn',dawn:'road'};
return keys.includes(k)?[k,next[k]||'dawn']:[];
}
function arrived(){
const pack=window.SoundBank;
if(pack)Object.assign(clips,pack.clips);
if(!ctx)return;
if(pack&&!bank&&!loading){
loading=true;
decode(pack.data).then(b=>{bank=b}).catch(()=>{}).finally(()=>{loading=false});
}
if(pending===active&&active===requested&&!music&&window.Tracks?.[active])score(active);
}
window.Sound={files,wants,arrived,unlock,scene,play,step,engine,heat,
get scenes(){return keys.slice()},
set scenes(names){declared=Array.isArray(names)?names.slice():[]},
knows:k=>k==='shot'||Object.hasOwn(clips,k)||Object.hasOwn(hits,k),
volume(m,s){level1=[m,s];if(ctx){tune.gain.value=m;fx.gain.value=s}},
setMuted(v){muted=!!v;gate()},pause(){paused=true;gate()},resume(){paused=false;gate()}};
const clips=Object.create(null);let loading=false,pending;
})();
