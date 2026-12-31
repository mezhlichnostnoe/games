'use strict'
// Облик интерфейса. Железо и шрифты лежат в skin.js (собирает art/skin.py). Меню берёт картинки через переменные CSS,
// приборы боя рисуют их на холсте ctx из hud.js. Без skin.js всё остаётся читаемым на тёмных плашках.
const Look=(()=>{
 const pic={},made=new Map(),kit=typeof SKIN==='undefined'?{}:SKIN
 const FONT={head:'Head,"Arial Narrow",Arial,sans-serif',text:'Text,"Arial Narrow",Arial,sans-serif'}
 const bytes=u=>{const s=atob(u.slice(u.indexOf(',')+1)),b=new Uint8Array(s.length);for(let i=0;i<b.length;i++)b[i]=s.charCodeAt(i);return b}
 const link=u=>URL.createObjectURL(new Blob([bytes(u)],{type:u.slice(5,u.indexOf(';'))}))
 for(const k in kit){
  if(k.startsWith('font_')){
   if(!window.FontFace)continue
   const f=new FontFace(k==='font_head'?'Head':'Text',bytes(kit[k]),{weight:k==='font_head'?'400 600':'400 700'});document.fonts.add(f);f.load().then(()=>made.clear()).catch(()=>{});continue
  }
  const url=link(kit[k]),im=new Image();im.onload=()=>made.clear();im.src=url;pic[k]=im
  document.documentElement.style.setProperty('--'+k,'url("'+url+'")')
 }
 if(kit.plate)document.documentElement.classList.add('skin')
 const ok=k=>pic[k]?.naturalWidth>0
 // Деталь нужного размера собирается один раз в точках экрана и дальше рисуется одним вызовом. Собирает её процессор (willReadFrequently):
 // на холсте видеокарты заливка узором ждала, пока та дорисует кадр боя, и каждая новая надпись или цифра стоила 20–30 мс
 function sprite(key,w,h,draw){
  const k=dpr*unit,W=max(1,ceil(w*k)),H=max(1,ceil(h*k)),id=key+'|'+W+'|'+H;let c=made.get(id)
  if(c)made.delete(id)
  else{c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.scale(W/w,H/h);draw(g,w,h);if(made.size>140)made.delete(made.keys().next().value)}
  made.set(id,c);return c
 }
 // Девять частей: углы целые, стороны тянутся. s — угол в картинке, d — на экране
 function nine(g,k,x,y,w,h,s,d,fill=true){
  const im=pic[k],a=im.naturalWidth,b=im.naturalHeight,X=[0,s,a-s,a],Y=[0,s,b-s,b],U=[x,x+d,x+w-d,x+w],V=[y,y+d,y+h-d,y+h]
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)if(fill||i!==1||j!==1)g.drawImage(im,X[i],Y[j],X[i+1]-X[i],Y[j+1]-Y[j],U[i],V[j],U[i+1]-U[i],V[j+1]-V[j])
 }
 const soft=(g,x,y,w,h,r)=>{r=min(r,w/2,h/2);g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
 function plate(x,y,w,h,a=.94){ // стальная табличка с тенью
  ctx.globalAlpha=a
  ctx.drawImage(sprite('plate',w+12,h+12,g=>{
   const c=min(9,h*.24),a=7,b=5+w,e=5+h;g.shadowColor='rgba(0,0,0,.75)';g.shadowBlur=7*dpr*unit;g.shadowOffsetY=2;g.fillStyle='#171916';g.beginPath();for(const [u,v] of [[a+c,a],[b-c,a],[b,a+c],[b,e-c],[b-c,e],[a+c,e],[a,e-c],[a,a+c]])g.lineTo(u,v);g.fill();g.shadowColor='transparent'
   if(ok('slim'))nine(g,'slim',6,6,w,h,34,min(15,h*.42));else{g.fillStyle='#1c1f1c';g.fillRect(6,6,w,h)}
  }),x-6,y-6,w+12,h+12);ctx.globalAlpha=1
 }
 // Полоска под надпись: закопчённая жесть, к краям сходит на нет. Длинная рисуется один раз на высоту, от неё берём левый край, середину
 // и правый край. Своя картинка на каждую ширину стоила 20–30 мс, и бой спотыкался всякий раз, когда менялась надпись
 function strip(x,y,w,h){
  const LONG=640,k=dpr*unit,s=sprite('strip',LONG,h,g=>{
   const w=LONG,q=g.createLinearGradient(0,0,w,0),e=16/w;q.addColorStop(0,'rgba(10,11,9,0)');q.addColorStop(e,'rgba(10,11,9,.80)');q.addColorStop(1-e,'rgba(10,11,9,.80)');q.addColorStop(1,'rgba(10,11,9,0)');g.fillStyle=q;g.fillRect(0,0,w,h)
   if(ok('tile')){g.globalCompositeOperation='source-atop';g.globalAlpha=.55;const p=g.createPattern(pic.tile,'repeat');p.setTransform?.(new DOMMatrix([.5,0,0,.5,0,0]));g.fillStyle=p;g.fillRect(0,0,w,h);g.globalAlpha=1;g.globalCompositeOperation='source-over'}
   g.globalCompositeOperation='source-atop';g.fillStyle='rgba(214,196,150,.16)';g.fillRect(0,0,w,1);g.fillStyle='rgba(0,0,0,.6)';g.fillRect(0,h-1,w,1)
  }),q=s.width/LONG,e=16*q,at=v=>round(v*k)/k,X=at(x),E=at(min(16,w*.18)),R=at(x+w),m=R-X-2*E
  ctx.drawImage(s,0,0,e,s.height,X,y,E,h);ctx.drawImage(s,e,0,min(m,LONG-32)*q,s.height,X+E,y,m,h);ctx.drawImage(s,s.width-e,0,e,s.height,R-E,y,E,h)
 }
 function frame(x,y,w,h,d=20){if(ok('frame'))ctx.drawImage(sprite('frame'+d,w,h,g=>nine(g,'frame',0,0,w,h,44,d,false)),x,y,w,h);else{ctx.strokeStyle='#3b3f3a';ctx.lineWidth=5;ctx.strokeRect(x+3,y+3,w-6,h-6)}}
 function icon(k,x,y,s,a=1){if(!ok(k))return false;ctx.globalAlpha=a;ctx.drawImage(sprite('i'+k,s,s,g=>{const im=pic[k],q=s/max(im.naturalWidth,im.naturalHeight),w=im.naturalWidth*q,h=im.naturalHeight*q;g.imageSmoothingQuality='high';g.shadowColor='rgba(0,0,0,.7)';g.shadowBlur=4;g.shadowOffsetY=2;g.drawImage(im,(s-w)/2+1,(s-h)/2+1,w-2,h-2)}),x,y,s,s);ctx.globalAlpha=1;return true}
 function lamp(x,y,s,c,on){ // колпачок светится сам и подсвечивает железо вокруг
  if(ok('lamp'))ctx.drawImage(sprite('lamp',s,s,g=>{g.imageSmoothingQuality='high';g.drawImage(pic.lamp,0,0,s,s)}),x-s/2,y-s/2,s,s);else{ctx.fillStyle='#24231f';ctx.beginPath();ctx.arc(x,y,s*.3,0,TAU);ctx.fill()}
  if(!on)return
  ctx.globalAlpha=on;ctx.globalCompositeOperation='lighter';ctx.drawImage(sprite('glow'+c,s*2.6,s*2.6,(g,w)=>{const m=w/2,q=g.createRadialGradient(m,m,0,m,m,m);q.addColorStop(0,'rgba(255,246,214,.95)');q.addColorStop(.10,c);q.addColorStop(.115,c+'aa');q.addColorStop(.24,c+'38');q.addColorStop(1,c+'00');g.fillStyle=q;g.fillRect(0,0,w,w)}),x-s*1.3,y-s*1.3,s*2.6,s*2.6);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1
 }
 // Утопленная шкала: тёмный паз, внутри полоса эмали со сколами
 function bar(x,y,w,h,f,c,cells=0){
  ctx.drawImage(sprite('groove'+cells,w,h,g=>{g.fillStyle='#0a0b09';soft(g,0,0,w,h,2);g.fill();g.fillStyle='rgba(255,240,205,.13)';g.fillRect(1,h-1,w-2,1);g.fillStyle='rgba(0,0,0,.9)';g.fillRect(0,0,w,2)}),x,y,w,h)
  f=clamp(f,0,1);const n=w-4;if(f>0){
   const s=sprite('enamel'+c,n,h-4,(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h);if(ok('worn')){g.globalCompositeOperation='destination-in';const p=g.createPattern(pic.worn,'repeat');p.setTransform?.(new DOMMatrix([.8,0,0,.6,0,0]));g.fillStyle=p;g.fillRect(0,0,w,h);g.globalCompositeOperation='source-over'}const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'rgba(255,250,225,.30)');q.addColorStop(.3,'rgba(255,250,225,.04)');q.addColorStop(1,'rgba(0,0,0,.42)');g.globalCompositeOperation='source-atop';g.fillStyle=q;g.fillRect(0,0,w,h)})
   ctx.drawImage(s,0,0,max(1,s.width*f),s.height,x+2,y+2,n*f,h-4)
  }
  if(cells){ctx.fillStyle='#0a0b09';for(let i=1;i<cells;i++)ctx.fillRect(x+2+n*i/cells-.75,y+1,1.5,h-2)}
 }
 // Барабанный счётчик: цифры прокручиваются, как на одометре
 const rolls=new Map()
 function drums(id,x,y,n,w,h,value,c='#eadfc2'){
  let r=rolls.get(id);if(!r||abs(value-r.v)>30)rolls.set(id,r={v:value,t:performance.now()});const now=performance.now(),dt=min(.1,(now-r.t)/1000);r.t=now
  r.v=abs(value-r.v)<.004?value:r.v+(value-r.v)*(1-Math.exp(-dt*7))
  for(let i=0;i<n;i++){
   const p=10**(n-1-i),whole=floor(r.v/p),low=(r.v/p-whole)*p,f=p===1?r.v-floor(r.v):max(0,low-(p-1)),X=x+i*(w+2),d=whole%10
   ctx.drawImage(sprite('drum',w,h,g=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#050505');q.addColorStop(.22,'#191a18');q.addColorStop(.5,'#2b2c28');q.addColorStop(.78,'#191a18');q.addColorStop(1,'#040404');g.fillStyle=q;soft(g,0,0,w,h,2);g.fill()}),X,y,w,h)
   ctx.save();ctx.beginPath();ctx.rect(X,y,w,h);ctx.clip()
   for(const [q,o] of [[d,-f],[(d+1)%10,1-f]])if(abs(o)<.98)ctx.drawImage(sprite('n'+q+c,w,h,g=>{g.font='600 '+h*.80+'px '+FONT.head;g.textAlign='center';g.textBaseline='middle';g.fillStyle=c;g.fillText(q,w/2,h*.535);if(ok('worn')){g.globalCompositeOperation='destination-in';g.translate(-q*23,-q*31);g.scale(.7,.7);g.fillStyle=g.createPattern(pic.worn,'repeat');g.fillRect(0,0,w*2+600,h*2+600)}}),X,y+o*h,w,h)
   ctx.restore()
   ctx.drawImage(sprite('shade',w,h,g=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'rgba(0,0,0,.80)');q.addColorStop(.28,'rgba(0,0,0,.08)');q.addColorStop(.5,'rgba(255,255,255,.05)');q.addColorStop(.72,'rgba(0,0,0,.08)');q.addColorStop(1,'rgba(0,0,0,.85)');g.fillStyle=q;g.fillRect(0,0,w,h);g.strokeStyle='rgba(0,0,0,.9)';g.strokeRect(.5,.5,w-1,h-1)}),X,y,w,h)
  }
 }
 // Стрелочный прибор: обод из Blender, шкала, стрелка, блик стекла
 function dial(x,y,r,value,top,step,unit){
  const A=-PI*1.25,B=PI*.25,at=v=>A+(B-A)*clamp(v/top,0,1)
  ctx.drawImage(sprite('dial'+top+unit,r*2,r*2,(g,w)=>{
   const m=w/2,k=w/320;if(ok('gauge')){g.imageSmoothingQuality='high';g.drawImage(pic.gauge,0,0,w,w)}else{g.fillStyle='#101110';g.beginPath();g.arc(m,m,m*.9,0,TAU);g.fill()}
   g.strokeStyle='#e4d8b6';g.fillStyle='#e4d8b6';g.textAlign='center';g.textBaseline='middle'
   for(let v=0;v<=top;v+=step/2){const a=at(v),big=v%step===0,q=108*k,l=(big?20:10)*k;g.lineWidth=(big?4.4:2.4)*k;g.beginPath();g.moveTo(m+cos(a)*q,m+sin(a)*q);g.lineTo(m+cos(a)*(q-l),m+sin(a)*(q-l));g.stroke();if(big){g.font='600 '+27*k+'px '+FONT.head;g.fillText(v,m+cos(a)*70*k,m+sin(a)*70*k)}}
   g.globalAlpha=.75;g.font='500 '+21*k+'px '+FONT.text;g.fillText(unit,m,m+76*k);g.globalAlpha=1
  }),x-r,y-r,r*2,r*2)
  const a=at(value),q=r*.66;ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.shadowColor='rgba(0,0,0,.8)';ctx.shadowBlur=4;ctx.shadowOffsetY=2;ctx.fillStyle='#d9643e';ctx.beginPath();ctx.moveTo(-r*.16,-r*.030);ctx.lineTo(q,-r*.010);ctx.lineTo(q,r*.010);ctx.lineTo(-r*.16,r*.030);ctx.fill();ctx.fillStyle='#1b1c1a';ctx.beginPath();ctx.arc(0,0,r*.10,0,TAU);ctx.fill();ctx.restore()
  ctx.drawImage(sprite('glint',r*2,r*2,(g,w)=>{const m=w/2;g.beginPath();g.arc(m,m,m*.74,0,TAU);g.clip();const q=g.createLinearGradient(m*.5,m*.2,m*1.2,m*1.6);q.addColorStop(0,'rgba(225,236,240,.20)');q.addColorStop(.36,'rgba(225,236,240,.045)');q.addColorStop(.37,'rgba(225,236,240,0)');g.fillStyle=q;g.fillRect(0,0,w,w)}),x-r,y-r,r*2,r*2)
 }
 return {pic,ok,bytes,link,FONT,sprite,nine,soft,plate,strip,frame,icon,lamp,bar,drums,dial,clear(){made.clear()}}
})()
