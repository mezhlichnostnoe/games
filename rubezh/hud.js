'use strict'
// Приборы боя: рисуются на холсте #hud каждый кадр. Железо, барабаны и стрелки берутся из look.js.
const hud=document.querySelector('#hud');let ctx=hud.getContext('2d')
const gold='#e9b062',mint='#a9bd86',red='#e2654c',ice='#b3c5cb',white='#eee5cd',ink='rgba(12,13,11,.82)',dim='#b7ae96'
const say=(ru,en)=>language==='ru'?ru:en
let W,H,scale=1,dpr=1,unit=1,cacheMap=null

function resize(){
 dpr=clamp(devicePixelRatio||1,1,2);W=innerWidth;H=innerHeight;hud.width=round(W*dpr);hud.height=round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)
 camera.aspect=W/H;camera.updateProjectionMatrix();scale=clamp(min(W/1380,H/820),.76,1.45);Look.clear()
 if(scene)applyQuality()
}

// ---------- Простые фигуры ----------
const font=(size,heavy=true,head=false)=>(head?600:heavy?700:400)+' '+size+'px '+(head?Look.FONT.head:Look.FONT.text)
function textAt(str,x,y,size=14,c=white,align='left',heavy=true,head=false){
 size=max(size,11/unit);ctx.font=font(size,heavy,head);ctx.textAlign=align
 ctx.fillStyle='rgba(0,0,0,.72)';ctx.fillText(str,x+.6,y+1.3);ctx.fillStyle=c;ctx.fillText(str,x,y)
}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function path(points,c,width=1,fill=false){
 ctx.beginPath();ctx.moveTo(...points[0]);for(let p of points.slice(1))ctx.lineTo(...p)
 if(fill){ctx.closePath();ctx.fillStyle=c;ctx.fill()}else{ctx.lineWidth=width;ctx.strokeStyle=c;ctx.stroke()}
}
function circle(x,y,r,c,width=1,fill=false,a=0,b=TAU){
 ctx.beginPath();ctx.arc(x,y,max(r,.01),a,b)
 if(fill){ctx.fillStyle=c;ctx.fill()}else{ctx.strokeStyle=c;ctx.lineWidth=width;ctx.stroke()}
}
function project(x,y,z){let v=tmpVector.set(x,y,z).project(camera);if(v.z>1||v.z<-1)return null;return [(v.x+1)*W/2,(1-v.y)*H/2]}
// Надпись на закопчённой полоске. turn — угол стрелки перед текстом
const signs={'↑':0,'▶':PI/2,'↓':PI,'◀':-PI/2} // в шрифтах интерфейса стрелок нет, рисуем сами
function tag(str,x,y,c=white,size=15,turn=null){
 if(str[0] in signs){turn??=signs[str[0]];str=str.slice(1).trimStart()}else if(str[0]==='◆')str=str.slice(1).trimStart()
 size=max(size,11/unit);ctx.font=font(size);let w=ctx.measureText(str).width+(turn===null?34:34+size*1.5),h=size+13;x=clamp(x,w/2+3,W/unit-w/2-3)
 Look.strip(x-ceil(w/2),y-size-4.5,ceil(w),h);textAt(str,turn===null?x:x+size*.75,y,size,c,'center')
 if(turn!==null)arrow(x-w/2+17+size*.42,y-size*.36,size*.56,turn,c)
}
function arrow(x,y,r,a,c){ctx.save();ctx.translate(x,y);ctx.rotate(a);path([[0,-r],[r*.72,r*.78],[0,r*.36],[-r*.72,r*.78]],'rgba(0,0,0,.6)',1,true);path([[0,-r*.88],[r*.60,r*.62],[0,r*.26],[-r*.60,r*.62]],c,1,true);ctx.restore()}
function stamp(sec){return floor(sec/60)+':'+String(floor(sec%60)).padStart(2,'0')}

// ---------- Точки снабжения ----------
function siteColor(p){return p.kind==='shop'?ice:p.kind==='repair'?mint:p.kind==='drop'?flare:gold}
const flare='#ff8450' // ящик с самолёта: цвет дымовой шашки
const glyphs={ // шестерня, ключ, ящик, гайка, парашют — на поле 20×20
 drop:g=>{g.beginPath();g.arc(0,-.6,7,PI,TAU);for(let i=2;i>=0;i--)g.quadraticCurveTo(-7+(i+.5)*14/3,-2.9,-7+i*14/3,-.6);g.fill();g.lineWidth=1.1;g.beginPath();for(let x of [-6.4,0,6.4]){g.moveTo(x,-.8);g.lineTo(x*.25,4.4)}g.stroke();g.fillRect(-2.7,3.6,5.4,4)},
 shop:g=>{g.beginPath();for(let i=0;i<8;i++)for(let [k,r] of [[-.30,5.1],[-.20,7.6],[.20,7.6],[.30,5.1]]){let a=(i+k)*TAU/8;g.lineTo(cos(a)*r,sin(a)*r)}g.closePath();g.moveTo(2.5,0);g.arc(0,0,2.5,0,TAU,true);g.fill('evenodd')},
 repair:g=>{g.rotate(PI/4);g.beginPath();g.rect(-1.5,-2.8,3,10.2);g.fill();g.beginPath();g.arc(0,-5,3.9,-PI*.30,-PI*.70);g.lineTo(-1.4,-5);g.lineTo(-1.4,-3.8);g.lineTo(1.4,-3.8);g.lineTo(1.4,-5);g.closePath();g.fill()},
 depot:g=>{g.lineWidth=1.7;g.strokeRect(-6,-5,12,10);g.beginPath();g.moveTo(-6,-5);g.lineTo(6,5);g.moveTo(6,-5);g.lineTo(-6,5);g.stroke()},
 wreck:g=>{g.beginPath();for(let i=0;i<6;i++)g.lineTo(cos(i*TAU/6)*6.6,sin(i*TAU/6)*6.6);g.closePath();g.moveTo(2.9,0);g.arc(0,0,2.9,0,TAU,true);g.fill('evenodd')}}
function siteIcon(p,x,y,z,ready=true){
 let k=glyphs[p.kind]?p.kind:'wreck',c=ready?siteColor(p):'#77776a',s=24*z
 ctx.drawImage(Look.sprite('site'+k+c,s,s,g=>{g.scale(z,z);g.translate(12,12);g.fillStyle='rgba(0,0,0,.45)';g.beginPath();g.arc(0,.8,11,0,TAU);g.fill();g.fillStyle='#1a1c19';g.beginPath();g.arc(0,0,10,0,TAU);g.fill();g.lineWidth=1.1;g.strokeStyle=c;g.globalAlpha=.75;g.stroke();g.globalAlpha=1;g.fillStyle=g.strokeStyle=c;g.scale(.80,.80);glyphs[k](g)}),x-s/2,y-s/2,s,s)
}

// ---------- Карта: штабной лист, отмывка рельефа, горизонтали, карандаш ----------
let sheet=null,sheetOf=null // рельеф рисуем заново, только когда сменилась местность: у карт с рекой он другой
function mapBase(w){
 const n=480,at=i=>-720+i*3
 if(sheetOf!==heights){
  sheetOf=heights
  sheet=document.createElement('canvas');sheet.width=sheet.height=n;let c=sheet.getContext('2d'),im=c.createImageData(n,n),m=n+1,h=new Float32Array(m*m)
  for(let j=0;j<m;j++)for(let i=0;i<m;i++)h[j*m+i]=landHeight(min(719,at(i)),min(719,at(j)))
  for(let j=0,o=0;j<n;j++)for(let i=0;i<n;i++,o+=4){
   let a=h[j*m+i],b=h[j*m+i+1],d=h[(j+1)*m+i],s=clamp(1+(a-b)*.16+(a-d)*.16,.66,1.16),f=fieldColor(at(i),at(j)),l=((f>>16&255)+(f>>8&255)+(f&255))/765,k=floor(a/4),line=k!==floor(b/4)||k!==floor(d/4)?(k%4?.80:.62):1
   s*=line*(.90+l*.34);im.data[o]=196*s;im.data[o+1]=181*s*(line<1?.95:1);im.data[o+2]=145*s*(line<1?.86:1);im.data[o+3]=255
  }
  c.putImageData(im,0,0)
 }
 let cv=document.createElement('canvas');cv.width=cv.height=720;let c=cv.getContext('2d'),X=x=>(x+720)/2;c.imageSmoothingQuality='high';c.drawImage(sheet,0,0,720,720)
 if(w.river)inkRiver(c,w,X)
 c.fillStyle='rgba(66,74,44,.42)';for(let t of w.trees)c.fillRect(X(t.x)-1.6,X(t.z)-1.6,3.2,3.2)
 for(let [a,b] of [[5.2,'#6d5636'],[2.8,'#d8c79c']])for(let k of [186,360,534]){c.fillStyle=b;c.fillRect(k-a/2,0,a,720);c.fillRect(0,k-a/2,720,a)}
 for(let b of w.blocks){let r=b.kind==='rocks',x=X(b.x-b.w),y=X(b.z-b.l);c.fillStyle=r?'rgba(74,64,50,.62)':'#33291e';c.fillRect(x,y,b.w,b.l);if(!r){c.fillStyle='rgba(216,199,156,.30)';c.fillRect(x+.7,y+.7,b.w-1.4,b.l/2-.7)}}
 if(Look.ok('paper')){c.globalCompositeOperation='multiply';c.drawImage(Look.pic.paper,0,0,720,720);c.globalCompositeOperation='source-over'}
 return cv
}
// Река тушью: берег, вода, стрелки течения и название вдоль русла. Броды пунктиром. Мосты рисует crossMarks, потому что их ломают
function inkRiver(c,w,X){
 const p=w.river.pts.map(q=>[X(q.x),X(q.z)]),n=p.length;c.save();c.lineJoin='round'
 const trace=()=>{c.beginPath();c.moveTo(...p[0]);for(let i=1;i<n-1;i++){const [x,y]=p[i],a=p[i-1],b=p[i+1],e=.22;c.lineTo(mix(x,a[0],e),mix(y,a[1],e));c.quadraticCurveTo(x,y,mix(x,b[0],e),mix(y,b[1],e))}c.lineTo(...p[n-1]);c.stroke()}
 for(const [a,b] of [[22,'rgba(84,92,70,.20)'],[14.5,'#33464c'],[12,'#6f888f'],[7,'rgba(190,206,204,.22)'],[2.2,'rgba(206,218,214,.20)']]){c.lineWidth=a;c.strokeStyle=b;trace()}
 let name=0,long=0;for(let i=1;i<n;i++){const l=hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);if(l>long&&!w.crossings.some(q=>{const t=clamp(((X(q.x)-p[i-1][0])*(p[i][0]-p[i-1][0])+(X(q.z)-p[i-1][1])*(p[i][1]-p[i-1][1]))/(l*l),0,1);return hypot(X(q.x)-mix(p[i-1][0],p[i][0],t),X(q.z)-mix(p[i-1][1],p[i][1],t))<26&&t>.1&&t<.9})){long=l;name=i}}
 for(let i=1;i<n;i++){ // стрелка течения, на самом свободном отрезке название
  const [x0,y0]=p[i-1],[x1,y1]=p[i],a=atan2(y1-y0,x1-x0),l=hypot(x1-x0,y1-y0);c.save();c.translate((x0+x1)/2,(y0+y1)/2)
  if(i===name){c.rotate(abs(a)>PI/2?a+PI:a);c.font='italic 600 13px '+Look.FONT.head;c.textAlign='center';c.lineWidth=3;c.strokeStyle='rgba(205,188,146,.75)';c.strokeText(L.river,0,-10.5);c.fillStyle='#22363d';c.fillText(L.river,0,-10.5)}
  else if(l>50){c.rotate(a);c.strokeStyle=c.fillStyle='rgba(28,44,50,.75)';c.lineWidth=1.1;c.beginPath();c.moveTo(-8,0);c.lineTo(5,0);c.stroke();c.beginPath();c.moveTo(9,0);c.lineTo(3,-2.6);c.lineTo(3,2.6);c.fill()}
  c.restore()
 }
 c.restore()
}
// Мост: настил и две чёрные балки с раструбами. Рухнул: от него остались два берега и красный крест. Брод: пунктир поперёк воды. k: точек на метр
function crossMark(c,kind,x,y,turn,k,broken){
 c.save();c.translate(x,y);if(turn)c.rotate(PI/2);const l=max(8,24*k),w=max(2.6,4.6*k);c.lineCap='round'
 if(kind==='ford'){c.setLineDash([max(2.5,4.4*k),max(2.2,3.6*k)]);for(const [a,b] of [[max(2.6,3.4*k),'rgba(214,198,158,.85)'],[max(1.2,1.5*k),'#4b3417']]){c.lineWidth=a;c.strokeStyle=b;c.beginPath();for(const s of [-1,1]){c.moveTo(s*w,-l*.98);c.lineTo(s*w,l*.98)}c.stroke()}c.restore();return}
 const deck=(a,b)=>{c.fillStyle='#d8c79c';c.fillRect(-w,a,w*2,b-a)},rail=(a,b,f0,f1)=>{c.beginPath();for(const s of [-1,1]){c.moveTo(s*(w+(f0?w*.8:0)),a-(f0?w*.7:0));c.lineTo(s*w,a);c.lineTo(s*w,b);c.lineTo(s*(w+(f1?w*.8:0)),b+(f1?w*.7:0))}c.stroke()}
 c.strokeStyle='#1c120a';c.lineWidth=max(1.3,1.7*k)
 if(!broken){deck(-l,l);rail(-l,l,1,1)}else{deck(-l,-l*.55);deck(l*.55,l);rail(-l,-l*.55,1,0);rail(l*.55,l,0,1);c.strokeStyle='#a5301a';c.lineWidth=max(1.8,2.6*k);c.beginPath();const q=max(4,l*.34);c.moveTo(-q,-q);c.lineTo(q,q);c.moveTo(q,-q);c.lineTo(-q,q);c.stroke()}
 c.restore()
}
function crossMarks(c,w,X,Y,k,names){
 for(const f of w.fords){crossMark(c,'ford',X(f.x),Y(f.z),f.yaw,k);if(names){c.save();c.font='italic 600 '+names+'px '+Look.FONT.head;c.textAlign='left';c.lineWidth=3;c.lineJoin='round';c.strokeStyle='rgba(205,188,146,.80)';const a=X(f.x)+(f.yaw?-names*1.1:11*k+4),b=Y(f.z)+(f.yaw?-9*k-5:names*.35);c.strokeText(L.ford,a,b);c.fillStyle='#24180c';c.fillText(L.ford,a,b);c.restore()}}
 for(const b of w.bridges)crossMark(c,'bridge',X(b.x),Y(b.z),b.yaw,k,!(b.hp>0))
}
const hatch=(()=>{let p=null;return ()=>p??=(()=>{let c=document.createElement('canvas');c.width=c.height=12;let g=c.getContext('2d');g.fillStyle='rgba(28,36,48,.52)';g.fillRect(0,0,12,12);g.strokeStyle='rgba(146,170,188,.50)';g.lineWidth=1.5;for(let i=-1;i<2;i++){g.beginPath();g.moveTo(i*12,12);g.lineTo(i*12+12,0);g.stroke()}return ctx.createPattern(c,'repeat')})()})()
function inked(str,x,y,size){ctx.font=font(size,true,true);ctx.textAlign='center';ctx.lineWidth=4;ctx.lineJoin='round';ctx.strokeStyle='rgba(205,188,146,.80)';ctx.strokeText(str.toUpperCase(),x,y);ctx.fillStyle='#24180c';ctx.fillText(str.toUpperCase(),x,y)} // подпись чернилами по бумаге
// Приметы мест, нарисованные чернилами: низ рисунка стоит на своём месте. Поле 24×28, начало координат внизу посередине
const inkSigns=(()=>{
 let box=(g,...r)=>{for(let q of r)g.rect(...q)},poly=(g,...p)=>{g.moveTo(...p[0]);for(let q of p.slice(1))g.lineTo(...q);g.closePath()}
 // Крылья: четыре планки с решёткой вокруг точки (x,y), skip: оторванные
 let sails=(g,x,y,r,a,skip=[])=>{for(let i=0;i<4;i++){if(skip.includes(i))continue;g.save();g.translate(x,y);g.rotate(a+i*PI/2);g.rect(-.45,-r,.9,r);g.rect(.4,-r,2.1,r*.72);g.restore()}}
 return {
  elevator:[g=>{box(g,[-10.5,-15,13,15],[-11,-17,14,2],[2.5,-23,8,23],[4.2,-25,4,2])},g=>{box(g,[-7.4,-14,.7,14],[-3.2,-14,.7,14],[1,-14,.7,14]);for(let i=0;i<5;i++)box(g,[4.2,-21+i*4,1.5,1.9],[7.2,-21+i*4,1.5,1.9]);poly(g,[-6.4,-11],[-4,-11.6],[-3.4,-8.4],[-5.2,-7.4],[-6.8,-8.6])}],
  works:[g=>{poly(g,[-11,0],[-11,-8.4],[-7.4,-8],[-7.4,-12],[-1.4,-8.4],[-1.4,-12],[4.6,-8.4],[11,-8.4],[11,0]);poly(g,[5.2,-7],[5.8,-25],[6.8,-24],[7.7,-25.6],[8.4,-25],[9,-7])},g=>{box(g,...[-9,-5.4,-1.8,1.8,5.4].map(x=>[x,-5.6,1.8,3.6]))}],
  tower:[g=>{poly(g,[-6.4,-22],[0,-26],[6.4,-22]);box(g,[-5.6,-22,11.2,8.4]);for(let x of [-1,1]){poly(g,[x*4.8,-14],[x*3.6,-14],[x*5.6,0],[x*6.9,0])}box(g,[-.6,-14,1.2,14],[-5.4,-7,10.8,1])},g=>{box(g,[-5.6,-19.4,11.2,.8],[-5.6,-16.4,11.2,.8])}],
  watch:[g=>{box(g,[-7,-6,14,6]);poly(g,[-3.6,-6],[-2.8,-18],[2.8,-18],[3.6,-6]);box(g,[-4.8,-19.2,9.6,1.6],[-2.6,-22,5.2,3]);poly(g,[-3.8,-22],[0,-27],[3.8,-22])},g=>{box(g,[-5.4,-4,4.4,4],[1,-4,4.4,4],[-.7,-10,1.4,2.2],[-.7,-15,1.4,2.2])}],
  windmill:[g=>{poly(g,[-6,0],[-4,-14],[4,-14],[6,0]);g.moveTo(-4.4,-14);g.arc(0,-14,4.4,PI,TAU);g.closePath();sails(g,0,-15,11,.55)},g=>{box(g,[-1,-4,2,4],[-.8,-9.4,1.6,2])}],
  millhouse:[g=>{poly(g,[-9,0],[-9,-4.6],[9,-4.6],[9,0]);poly(g,[-4.6,-4],[-3.2,-14],[3.2,-14],[4.6,-4]);g.moveTo(-3.4,-14);g.arc(0,-14,3.4,PI,TAU);g.closePath();sails(g,0,-15,10,.45,[1,3])},g=>{box(g,[-1,-3.2,2,3.2],[-.7,-10,1.4,1.8])}]}
})()
function landmarkIcon(kind,x,y,z){
 let w=30*z,h=33*z,[body,holes]=inkSigns[kind]
 ctx.drawImage(Look.sprite('mark'+kind,w,h,g=>{g.scale(z,z);g.translate(15,30);g.lineJoin='round';g.beginPath();body(g);g.lineWidth=3;g.strokeStyle='rgba(214,198,158,.62)';g.stroke();g.fillStyle='#2b1d11';g.fill();g.beginPath();holes(g);g.fillStyle='#b9a679';g.fill()}),x-w/2,y-30*z,w,h)
}
function pencil(x,y,r,c,w){circle(x,y,r,c,w);ctx.globalAlpha=.45;circle(x+.7,y-.5,r+w*.8,c,w*.55);ctx.globalAlpha=1}
function mapView(s,t,yaw,contacts,big){
 const size=big?max(150,min(H-86,W-(W>740?430:356))):216*scale,ox=big?(W-size)/2:W-size-26*scale,oy=big?(H-size)/2:24*scale,rim=big?17:15*scale
 if(big)loot.classList.remove('tiles')
 if(big&&s.offer){let width=floor(ox-W*.012-7-rim);if(loot.style.maxWidth!==width+'px')loot.style.maxWidth=width+'px'}
 if(big)mapBounds={ox,oy,size}
 let span=big?1440:clamp(s.zone.r*1.6,345,1050),k=size/span,center=big?origin:{x:clamp(t.x,-720+span/2,720-span/2),z:clamp(t.z,-720+span/2,720-span/2)},X=x=>ox+size/2+(x-center.x)*k,Y=z=>oy+size/2+(z-center.z)*k,U=big?1:scale,tiny=big?clamp(size/560,.60,1):1 // на телефоне значки мельче, иначе за ними не видно карты
 if(big)rect(0,0,W,H,'rgba(8,9,8,.74)')
 ctx.save();ctx.beginPath();ctx.rect(ox,oy,size,size);ctx.clip();cacheMap??=mapBase(s.world);ctx.imageSmoothingQuality='high';ctx.drawImage(cacheMap,X(-720),Y(-720),1440*k,1440*k)
 for(let i=-720;i<720;i+=180){rect(X(i),oy,1,size,'rgba(52,40,24,.30)');rect(ox,Y(i),size,1,'rgba(52,40,24,.30)')}
 let z=s.zone;ctx.beginPath();ctx.rect(ox,oy,size,size);ctx.arc(X(z.x),Y(z.z),z.r*k,0,TAU,true);ctx.fillStyle=hatch();ctx.fill('evenodd');pencil(X(z.x),Y(z.z),z.r*k,'#c23c16',2.8*U)
 ctx.setLineDash([6,5]);circle(X(z.next.x),Y(z.next.z),z.next.r*k,'#24506b',2*U);ctx.setLineDash([])
 rect(ox,oy,size,size,big?'rgba(16,14,9,.13)':'rgba(14,14,10,.30)')
 for(let b of s.world.blocks)if(b.fallen!=null){let x=X(b.x-b.w),y=Y(b.z-b.l),a=b.w*2*k,c=b.l*2*k;rect(x,y,a,c,'rgba(186,170,132,.80)');if(a>5){ctx.strokeStyle='rgba(43,29,17,.75)';ctx.lineWidth=max(.8,a*.05);ctx.setLineDash([a*.16,a*.12]);ctx.strokeRect(x,y,a,c);ctx.setLineDash([])}} // дом рухнул: на карте остаётся пунктир
 if(s.world.river)crossMarks(ctx,s.world,X,Y,max(k*1.15,big?.34:.30*scale),big&&size>=420?13:0)
 for(let b of s.world.blocks){let m=landmark(s.world,b);if(m)landmarkIcon(m,X(b.x)-(m==='windmill'?(big?13:8*U):0),Y(b.z),big?(m==='millhouse'?.72:.96)*max(.72,tiny):(m==='millhouse'?.46:.60)*scale)}
 for(let p of s.world.sites){
  if(p.ready>s.time&&p.kind!=='shop'||p.kind==='scrap'&&dist(t,p)>t.spot)continue
  if(p.ready<=s.time&&(big||dist(t,p)<65))circle(X(p.x),Y(p.z),p.r*k,siteColor(p),1.2)
  siteIcon(p,X(p.x),Y(p.z),(big?.92*tiny:p.kind==='shop'||p.kind==='drop'?.72:.52)*(big?1:scale),p.ready<=s.time)
  if(big&&size>=525&&p.name)inked(p.name,X(p.x),Y(p.z)-19,16);if(big&&size<525&&p.name)textAt(String(1+villages.findIndex(v=>v.name===p.name)),X(p.x)+11,Y(p.z)-6,12,white)
 }
 for(let d of liveDrops(s)){ // ящик ещё спускается или ждёт: пульсирует, а за краем планшета прижат к рамке
  let m=big?0:14*U,x=clamp(X(d.x),ox+m,ox+size-m),y=clamp(Y(d.z),oy+m,oy+size-m),k=s.time*.8%1;circle(x,y,(9+13*k)*U,'rgba(205,58,20,'+(1-k).toFixed(2)+')',2.4*U)
  if(!d.site||x!==X(d.x)||y!==Y(d.z))siteIcon({kind:'drop'},x,y,(big?.92*max(.75,tiny):.66)*(big?1:scale))
 }
 if(!waypoint&&autoPath&&s.human&&t.id===0&&!s.offer&&t.hp>0){let points=[t,...autoPath.line].map(q=>[X(q.x),Y(q.z)]);ctx.setLineDash([5,4]);path(points,'#8e2c1c',2.2*U);ctx.setLineDash([]);pencil(X(autoPath.p.x),Y(autoPath.p.z),12*U,'#8e2c1c',1.7)}
 if(waypoint){let points=[t,...routeLine,waypoint].map(q=>[X(q.x),Y(q.z)]);path(points,'#8e2c1c',2.6*U);pencil(X(waypoint.x),Y(waypoint.z),11*U,'#8e2c1c',2.2)}
 for(let u of contacts){let a=X(u.x),b=Y(u.z),r=5*U;path([[a,b-r*1.2],[a+r*1.1,b+r],[a-r*1.1,b+r]],'#1b0d0a',1,true);path([[a,b-r*.72],[a+r*.68,b+r*.66],[a-r*.68,b+r*.66]],'#e2512f',1,true)}
 if(t.ai.sound?.until>s.time)pencil(X(t.ai.sound.x),Y(t.ai.sound.z),14*U,'#a5331f',1.6)
 if(t.threat&&s.time-t.threat.at<3){let a=t.threat.a-PI/2;circle(X(t.x),Y(t.z),24*U,t.threat.amount?red:gold,4*U,false,a-.46,a+.46)}
 ctx.translate(X(t.x),Y(t.z));ctx.rotate(yaw);ctx.scale(U,U);path([[0,0],[-24,-46],[24,-46]],'rgba(255,248,214,.26)',1,true);path([[0,-13],[9,9],[0,4.6],[-9,9]],'#14140f',1,true);path([[0,-10],[6.4,6.6],[0,3],[-6.4,6.6]],white,1,true);ctx.restore()
 if(!big||Look.ok('frame')){ // стекло планшета и рамка
  ctx.drawImage(Look.sprite('case'+big,size,size,(g,w)=>{let q=g.createLinearGradient(0,0,w,w);q.addColorStop(0,'rgba(226,236,240,.13)');q.addColorStop(.30,'rgba(226,236,240,.03)');q.addColorStop(.31,'rgba(226,236,240,0)');g.fillStyle=q;g.fillRect(0,0,w,w);g.shadowColor='rgba(0,0,0,.9)';g.shadowBlur=20*dpr;g.strokeStyle='#000';g.lineWidth=6;g.strokeRect(-3,-3,w+6,w+6);g.strokeRect(-3,-3,w+6,w+6)}),ox,oy,size,size)
  Look.frame(ox-rim,oy-rim,size+rim*2,size+rim*2,big?26:22*scale)
 }
 if(big){
  if(s.time-t.hurt<.7){ctx.strokeStyle=red;ctx.lineWidth=4;ctx.strokeRect(ox,oy,size,size)}
  tag(touchMode?L.touchMap:L.desktopMap,W/2,oy-20,white);
 }else{textAt(L.n,ox+8*scale,oy+18*scale,13*scale,white,'left',true,true);arrow(ox+25*scale,oy+13.5*scale,6*scale,0,white);if(!touchMode)tag(L.mapKey+'     '+L.pauseKey,ox+size/2,oy+size+rim+19*scale,dim,12*scale)}
}

// Поля вокруг большой карты: слева своя машина и круг, справа условные знаки
function mapNotes(s,t){
 const b=mapBounds,rim=17,z=s.zone,bad=t.hp<t.cap*.35,out=dist(t,z)>z.r,room=b.ox-rim,y=b.oy-rim,wet=s.world.river?52:0,signs4=[['wreck',L.partsLoot],['depot',L.depot],['repair',L.repairPost],['shop',L.workshop],['drop',L.airdrop],...wet?[['bridge',L.bridgeKey],['ford',L.fordKey]]:[]]
 const sign=(kind,x,y,k)=>kind==='bridge'||kind==='ford'?crossMark(ctx,kind,x,y,1,.42*k,false):siteIcon({kind},x,y,k)
 if(!touchMode&&room>=214){
  const w=min(262,room-26),x=room-w-12,X=W-room+12
  Look.plate(x,y,w,146);textAt(frames[t.era].name,x+20,y+35,21,white,'left',true,true);textAt(ceil(t.hp)+' / '+t.cap,x+w-20,y+34,15,bad?red:white,'right');Look.bar(x+20,y+45,w-40,14,t.hp/t.cap,bad?'#c4482f':t.hp/t.cap<.62?'#c08a3a':'#8d9d62',12);textAt(upgradeLabel(t),x+20,y+81,13,gold)
  Look.lamp(x+31,y+112,26,z.closing?'#ff5a34':'#ffa63d',z.closing||z.until<12?.55+.45*sin(s.time*6):.12);textAt((z.closing?L.closing:L.nextClose)+'  '+stamp(ceil(z.until)),x+50,y+118,15,z.closing?red:white);if(out)tag(L.outsideCaps,x+w/2,y+176,red,15)
  Look.plate(X,y,w,262+wet);textAt(L.route,X+20,y+34,17,gold,'left',true,true)
  signs4.forEach(([kind,name],i)=>{sign(kind,X+33,y+60+i*26,1);textAt(name,X+54,y+65+i*26,14)})
  ctx.setLineDash([6,5]);path([[X+21,y+wet+190],[X+45,y+wet+190]],'#6f9fbd',2.6);ctx.setLineDash([]);textAt(L.nextCircle,X+54,y+wet+195,14);textAt(L.removePin,X+20,y+wet+224,13,dim);textAt(L.returnMap,X+20,y+wet+244,13,dim);return
 }
 const left=max(66,b.ox/2),top=touchMode?31:46,x=b.ox+b.size+rim+12
 tag(ceil(t.hp)+' / '+t.cap,left,top,bad?red:mint,14);tag((z.closing?L.shrinking:L.circle)+stamp(ceil(z.until)),left,top+29,z.closing?red:white,13);if(out)tag(L.outsideCaps,left,top+58,red,13)
 if(!mapHover){ctx.font=font(12);let all=signs4.map(([k,n])=>[k,n,ctx.measureText(n).width+38]),wide=()=>all.reduce((a,v)=>a+v[2],0);while(wide()/2>W/2-88)all.pop();let q=W/2-wide()/2;for(let [kind,n,w] of all){sign(kind,q+9,H-13,.78);textAt(n,q+22,H-9,12);q+=w}}
 if(b.size<525&&W-x>110)villages.forEach((v,i)=>textAt((i+1)+'  '+v.name,x,b.oy+70+23*i,12,ice))
}

function upgradeLabel(t){
 if(t.era===2)return L.finalTank
 let need=t.era?5:2;if(t.parts>=need)return t.era?L.otherWorkshop:L.toWorkshop
 return t.parts+'/'+need+' · '+frames[t.era+1].name
}

function suggestion(s, t) {
  let z = s.zone
  if (dist(t, z) > z.r - 6) return escapeFireGoal(s, t)
  if (s.offer) { autoPath=null; return null }
  let routeGoal = guide(s, t)
  if (routeGoal) return routeGoal
  let best = null,
    score = Infinity
  for (let p of s.world.sites) {
    if (!siteAvailable(t, p, s.time) || dist(p, z) > z.r || p.kind === 'scrap' && dist(t, p) > t.spot) continue
    let d = dist(t, p),
      n = d
    // Avoid recommending supplies which will be outside the circle on arrival.
    let exposure=max(0,dist(p,z.next)-z.next.r)
    let eta=d/max(8,t.top*.64)+siteDuration(p)
    if (z.closing && z.until<eta && exposure>8) continue
    n+=exposure*(z.closing ? .98 : .14)
    if (p.kind === 'shop') n-= t.hp<t.cap*.33 ? 150 : 340
    if (p.kind === 'repair') n += t.hp < t.cap * .6 ? -90 : 190
    if (p.kind === 'scrap') n -= 45
    if (p.kind === 'drop') n -= t.hp < t.cap * .4 ? 0 : 230
    if (d < p.r) n -= 800
    if (n < score) {
      score = n;
      best = p
    }
  }
  if (!best || score > 440) {autoPath=null; return null}
  return {
    p: best,
    name: siteLabel(best),
    next: automaticRoute(s,t,best),
    c: siteColor(best)
  }
}

// ---------- Прицел ----------
function scopeView(){ // труба прицела, пыль на линзе, марка с подсветкой
 let x=W/2,y=H/2,R=min(H*.60,W*.47)
 ctx.drawImage(Look.sprite('tube',W,H,(g,w,h)=>{
  let q=g.createRadialGradient(x,y,R*.80,x,y,R*1.30);q.addColorStop(0,'rgba(5,6,5,0)');q.addColorStop(.24,'rgba(5,6,5,.20)');q.addColorStop(.42,'rgba(5,6,5,.86)');q.addColorStop(.60,'rgba(4,5,4,.985)');q.addColorStop(1,'rgba(4,5,4,.985)');g.fillStyle=q;g.fillRect(0,0,w,h)
  g.lineWidth=R*.012;g.strokeStyle='rgba(150,170,160,.10)';g.beginPath();g.arc(x,y,R*.955,PI*1.05,PI*1.62);g.stroke();g.strokeStyle='rgba(214,150,90,.07)';g.beginPath();g.arc(x,y,R*.94,PI*.1,PI*.55);g.stroke()
  if(Look.ok('glass')){g.save();g.beginPath();g.arc(x,y,R*1.02,0,TAU);g.clip();g.globalAlpha=.42;g.imageSmoothingQuality='high';g.drawImage(Look.pic.glass,x-R*1.05,y-R*1.05,R*2.1,R*2.1);g.restore()}
  let c='rgba(255,172,96,.62)',m=R*.085;g.shadowColor='rgba(0,0,0,.85)';g.shadowBlur=2*dpr;g.strokeStyle=g.fillStyle=c;g.lineWidth=1.25
  for(let j=-6;j<=6;j++)if(abs(j)>1){let a=x+j*m,l=j%2?R*.018:R*.036;g.beginPath();g.moveTo(a,y+l);g.lineTo(a,y);g.stroke();if(!(j%2)){g.font=font(max(10,R*.034),false);g.textAlign='center';g.fillText(abs(j)*2,a,y+l+R*.045)}}
  g.beginPath();g.moveTo(x-6.3*m,y);g.lineTo(x-1.6*m,y);g.moveTo(x+1.6*m,y);g.lineTo(x+6.3*m,y);g.stroke();for(let j=1;j<=5;j++){let l=R*(.050-.007*j);g.beginPath();g.moveTo(x-l,y+j*m*.72+m*.55);g.lineTo(x+l,y+j*m*.72+m*.55);g.stroke()}
 }),0,0,W,H)
}
function sights(s,t,yaw,view,zoom){
 const {contacts,lock}=view,x=W/2,y=H/2
 if(zoom)scopeView()
 let occupied=[],labels=contacts.slice().sort((a,b)=>d2(t,a)-d2(t,b))
 for(let u of labels){
  let p=project(u.x,ground(u.x,u.z)+4.5,u.z);if(!p)continue
  let [a,b]=p,w=84*scale,charging=u.charge>.05,c=u===tracked?gold:white;if(a<6||a>W-6||b<20||b>H-40)continue
  let title=u.name+'   '+(zoom?frames[u.era].name+'   ':'')+round(dist(t,u))+L.meters;ctx.font=font(13)
  let half=max(w/2,ctx.measureText(title).width/2)+5,offset=b,xx=clamp(a,half+4,W-half-4);while(occupied.some(v=>abs(xx-v.x)<half+v.half&&abs(v.y-offset)<28))offset-=29
  let mark=()=>{path([[a-5,b-8],[a+5,b-8],[a,b]],'#160907',1,true);path([[a-3.4,b-7],[a+3.4,b-7],[a,b-1.6]],red,1,true)}
  if(offset<max(45,H*.155)||b-offset>100){mark();continue}
  if(offset!==b)path([[xx,offset-8],[a,b-4]],'rgba(226,150,120,.5)',1)
  occupied.push({x:xx,y:offset,half});if(u===tracked)for(let q of [-1,1])path([[xx+q*(half-5),offset-33],[xx+q*half,offset-33],[xx+q*half,offset-13],[xx+q*(half-5),offset-13]],gold,1.6)
  textAt(title,xx,offset-20,13,c,'center');rect(xx-w/2-1,offset-15,w+2,5.5,'rgba(6,6,5,.85)');rect(xx-w/2,offset-14,w*u.hp/u.cap,3.5,red);mark()
  if(charging)Look.lamp(xx+half+10,offset-23,22,'#ff7a35',.55+.45*sin(s.time*(8+u.charge*16)))
 }
 let gunLock=targetAt(s,t,t.gun,contacts),shot=traceShot(s,t,contacts,gunLock),p=project(shot.x,shot.y,shot.z)
 if(p&&abs(wrap(t.gun-yaw))<1.42){
  let [a,b]=p,r=(zoom?21:15)*scale,gap=Math.tan(dispersion(t,zoom))*H/(2*Math.tan(camera.fov*PI/360)),c=t.cd?gold:white
  if(gap>r*.55)for(let q of [-1,1]){path([[a+q*gap,b-4],[a+q*gap,b+4]],'rgba(0,0,0,.6)',3);path([[a+q*gap,b-3],[a+q*gap,b+3]],white,1.3)}
  circle(a,b,r,'rgba(0,0,0,.50)',4);circle(a,b,r,'rgba(238,229,205,.20)',1.6);circle(a,b,r,c,2.2,false,-PI/2,TAU*max(.002,1-t.cd/t.reload)-PI/2);circle(a,b,3,'rgba(0,0,0,.6)',1,true);circle(a,b,1.9,c,1,true);if(touchMode&&t.cd>.05&&s.time>8)textAt(t.cd.toFixed(1),a+r+9,b+5,14,gold,'left',true,true)
  if(t.charge>0){ // сильный выстрел: дуга наливается жаром
   let k=t.charge,hot=k>=1?'#fff0c8':k>.6?'#ffb04a':'#e98a3c',R=r+8*scale,beat=k>=1?1+.10*sin(s.time*26):1;circle(a,b,R*beat,'rgba(0,0,0,.55)',7*scale);circle(a,b,R*beat,hot,4.2*scale,false,-PI/2,-PI/2+TAU*k);tag(k>=1?L.releasePower:L.charging+round(k*100)+'%',a,b+R+27*scale,hot,13)
  }
  if(t.feedback&&s.time-t.feedback.at<.6){let c=t.feedback.dmg?red:gold,k=clamp((s.time-t.feedback.at)*9,0,1),g=mix(4,9,k);for(let i of [-1,1])for(let j of [-1,1]){path([[a+g*i,b+g*j],[a+(g+8)*i,b+(g+8)*j]],'rgba(0,0,0,.6)',4.6);path([[a+g*i,b+g*j],[a+(g+7)*i,b+(g+7)*j]],c,2.4)}}
  // A confirmed hit takes priority over the next shot prediction.
  let busy=t.charge>0||s.notices.some(o=>o.end-s.time>1.5&&shotNote(o))||touchMode&&(t.service||a<min(224,W*.32)||a>W-min(240,W*.34)||b+r+21>H-103)
  if(!busy&&shot.kind==='tank'){
   let {face,chance,glancing}=penetrationEstimate(t,shot),status=chance===1?L.willPen:chance===0?(glancing?L.ricochet:L.noPen):L.chance+clamp(round(chance*100),1,99)+'%'
   tag([L.front,L.side,L.rear][face]+' · '+status,a,b+r+23,chance===1?mint:gold,13)
  }else if(!busy&&shot.kind==='cover'&&gunLock&&shot.travel<dist(t,gunLock)-3){tag(L.obstacle+round(shot.travel)+L.meters,a,b+r+22,red,13);path([[a-6,b-6],[a+6,b+6]],red,2.4);path([[a-6,b+6],[a+6,b-6]],red,2.4)}
 }else textAt(L.aligning,x,y+44,13,gold,'center')
 for(let [c,w] of [['rgba(0,0,0,.55)',3.6],[white,1.5]]){path([[x-19,y],[x-8,y]],c,w);path([[x+8,y],[x+19,y]],c,w);path([[x,y-15],[x,y-8]],c,w)}
 if(zoom&&!touchMode)tag('X   '+aimZones[t.aimHeight],x,y+H*.31,gold,13)
 if(lock){
  let lead=intercept(t,lock),height=aimOffsets[t.aimHeight],hint=project(lead.x,ground(lead.x,lead.z)+height,lead.z),now=project(lock.x,ground(lock.x,lock.z)+height,lock.z)
  if(hint&&now&&dist(lead,lock)>1.5){let [u,v]=hint,d=[[u-6,v],[u,v-6],[u+6,v],[u,v+6],[u-6,v]];path([now,hint],'rgba(238,229,205,.45)',1);path(d,'rgba(0,0,0,.7)',4);path(d,white,1.5)}
 }
 hitMarks(s,t,occupied)
 if(t.threat&&s.time-t.threat.at<3){ // откуда прилетело: рваный клин по краю круга
  let a=t.threat.a-yaw-PI/2,k=1-(s.time-t.threat.at)/3,c=t.threat.amount?'226,80,52':'233,176,98';let R=140*scale;ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.globalAlpha=k;ctx.drawImage(Look.sprite('wound'+c,R,R,g=>{for(let i=-24;i<=24;i++){let v=i/24,q=g.createLinearGradient(0,0,R,0),e=(1-v*v)**2*(.62+.38*cos(i*2.4)**2);q.addColorStop(.62,'rgba('+c+',0)');q.addColorStop(.68,'rgba('+c+','+e+')');q.addColorStop(.74+.20*e,'rgba('+c+',0)');g.save();g.translate(0,R/2);g.rotate(v*.36);g.fillStyle=q;g.fillRect(0,-R*.0085,R,R*.017);g.restore()}}),0,-R/2,R,R);ctx.restore();ctx.globalAlpha=1
 }
}
// Итог выстрела всплывает у самой цели: урон или отказ, ниже куда попали, сила снаряда и толщина брони
const hitHold=2.4;let hitLog={list:[],at:[]},rowsEnd=0 // до какой высоты сверху заняты строки состояния
const underRows=(x,y)=>abs(x-W/2)<(touchMode?130:165*scale)&&y-24<rowsEnd
function outlined(str,x,y,size,c,align='left',head=true){
 size=max(size,11/unit);ctx.font=font(size,true,head);ctx.textAlign=align;ctx.lineJoin='round';ctx.lineWidth=size*.17+1.8;ctx.strokeStyle='rgba(8,7,5,.80)';ctx.strokeText(str,x,y);ctx.fillStyle=c;ctx.fillText(str,x,y)
}
function hitMarks(s,t,labels){
 if(hitLog.s!==s||hitLog.t!==t)hitLog={s,t,last:t.lastHit,list:[],at:[]}
 if(t.lastHit&&t.lastHit!==hitLog.last){let h=hitLog.last=t.lastHit,u=s.tanks.find(v=>v.name===h.name);hitLog.at=[h.at,...hitLog.at].slice(0,6);if(u)hitLog.list.push({h,x:u.x,y:ground(u.x,u.z)+1.9,z:u.z})}
 hitLog.list=hitLog.list.filter(e=>s.time-e.h.at<hitHold)
 const K=touchMode?.80:scale,side=new THREE.Vector3(3.7,0,0).applyQuaternion(camera.quaternion);let top=1e9
 for(const e of [...hitLog.list].reverse()){
  const h=e.h,k=max(0,s.time-h.at),rise=1-(1-min(1,k/.9))**3,pop=1+.55*(1-min(1,k/.13))**2,v=project(e.x,e.y,e.z),p=v&&v[0]>20&&v[0]<W-20&&(v[0]<W*.80||v[1]<H*.52)?v:null,q=p&&project(e.x+side.x,e.y+side.y,e.z+side.z)
  // Правее машины на её полдлины, чтобы не закрыть ни её, ни прицел. Вторая подряд встаёт выше первой
  let x=p?p[0]+clamp(q?q[0]-p[0]:0,46*K,W*.2)+9*K:W/2+58*K,y=min(clamp((p?p[1]:H/2-20)-24*K*rise,H*.2,H*.72),top-46*K);top=y
  for(const o of labels)if(x<o.x+o.half+8&&x+95*K>o.x-o.half&&y-32*K<o.y-6&&y+20*K>o.y-36)x=o.x+o.half+11*K // не на подпись цели
  x=clamp(x,16,W-170*K)
  ctx.globalAlpha=clamp((hitHold-k)/.5,0,1);ctx.save();ctx.translate(x,y);ctx.save();ctx.scale(pop,pop)
  outlined(h.dmg?'−'+h.dmg:h.bounce?L.ricochet:L.blocked,0,0,(h.dmg?31:20)*K,h.dmg?(h.part?'#ffb866':'#ffe6bd'):'#c3c9c4');ctx.restore()
  outlined([L.front,L.side,L.rear][h.face]+'  '+h.pen+(h.dmg?' › ':' ‹ ')+h.armor+(h.part?'   '+h.part:''),1,17*K,12.5*K,h.dmg?'#efe6cf':gold,'left',false);ctx.restore()
 }
 ctx.globalAlpha=1
}
// Свой урон виден у прочности. Сообщение о собственном выстреле в строки не идёт: оно уже стоит у цели
const ownLoss=t=>t.lastDamage?.amount&&state.time-t.lastDamage.at<1.7?{n:'−'+t.lastDamage.amount,k:state.time-t.lastDamage.at}:null
const shotNote=o=>o.msg===L.ricochet||o.msg===L.blocked||o.msg.startsWith(L.penetrated)
const notice=(s,t)=>s.notices.find(o=>o.end>s.time&&!(shotNote(o)&&hitLog.at.some(a=>abs(o.end-2.8-a)<.02)))
function nearbyDanger(s,t){return !!t.service||s.time-t.hurt<1.5}

// ---------- Приборы ----------
function compass(X,yaw,goal,t){ // барабан курсоуказателя за стеклом
 const w=372,h=38,x=X-w/2,y=20;ctx.drawImage(Look.sprite('roll',w-22,h-12,(g,w,h)=>{let q=g.createLinearGradient(0,0,w,0);q.addColorStop(0,'#040404');q.addColorStop(.5,'#26271f');q.addColorStop(1,'#040404');g.fillStyle=q;g.fillRect(0,0,w,h)}),x+11,y+6,w-22,h-12)
 ctx.save();ctx.beginPath();ctx.rect(x+11,y+6,w-22,h-12);ctx.clip();const dirs=[L.n,L.ne,L.e,L.se,L.s,L.sw,L.w,L.nw]
 for(let n=0;n<72;n++){let a=wrap(n*PI/36-yaw);if(abs(a)>1.22)continue;let q=X+sin(a)*182,k=cos(a);ctx.globalAlpha=k;if(n%9===0)textAt(dirs[n/9],q,y+26,17,n%18?dim:white,'center',true,true);else if(n%3===0)textAt(String(n*5),q,y+24.5,11,dim,'center',false);else rect(q-.6,y+7,1.2,5,dim)}
 ctx.globalAlpha=1
 for(let d of liveDrops(state)){let a=wrap(bearing(t,d)-yaw),q=X+sin(clamp(a,-1.2,1.2))*182;path([[q,y+7],[q+5,y+12],[q,y+17],[q-5,y+12]],flare,1,true)}
 if(goal){let a=wrap(bearing(t,goal.next||goal.p)-yaw),q=X+sin(clamp(a,-1.2,1.2))*182;path([[q-5,y+31],[q+5,y+31],[q,y+23]],goal.c||gold,1,true)}
 ctx.restore();ctx.drawImage(Look.sprite('lens',w-22,h-12,(g,w,h)=>{let q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'rgba(0,0,0,.6)');q.addColorStop(.2,'rgba(236,244,246,.15)');q.addColorStop(.42,'rgba(236,244,246,.02)');q.addColorStop(1,'rgba(0,0,0,.45)');g.fillStyle=q;g.fillRect(0,0,w,h)}),x+11,y+6,w-22,h-12)
 Look.frame(x,y,w,h,14);path([[X-6,y+3],[X+6,y+3],[X,y+12]],'#e2654c',1,true)
}
function hull(x,y,s,t,yaw,time){ // указатель положения башни: корпус и башня поворачиваются отдельно, больные места горят
 const r=s/2,q=s*.405;ctx.drawImage(Look.sprite('ring',q*2,q*2,(g,w)=>{let m=w/2,k=w/320;if(Look.ok('gauge')){g.imageSmoothingQuality='high';g.drawImage(Look.pic.gauge,0,0,w,w)}else{g.fillStyle='rgba(12,13,11,.8)';g.beginPath();g.arc(m,m,m*.94,0,TAU);g.fill()}
  g.translate(m,m);for(let i=0;i<24;i++){let big=i%6===0;g.fillStyle=i?'rgba(228,216,182,'+(big?.8:.38)+')':'#e2654c';if(i)g.fillRect(-(big?2:1.2)*k,-115*k,(big?4:2.4)*k,(big?15:8)*k);else{g.beginPath();g.moveTo(0,-96*k);g.lineTo(11*k,-117*k);g.lineTo(-11*k,-117*k);g.fill()}g.rotate(TAU/24)}}),x-q,y-q,q*2,q*2)
 const part=(k,a)=>{ctx.save();ctx.translate(x,y);ctx.rotate(a);if(Look.ok(k+t.era))ctx.drawImage(Look.sprite(k+t.era,s,s,(g,w)=>{g.imageSmoothingQuality='high';g.shadowColor='rgba(0,0,0,.8)';g.shadowBlur=5*dpr;g.drawImage(Look.pic[k+t.era],0,0,w,w)}),-r,-r,s,s);else if(k==='hull')rect(-s*.13,-s*.23,s*.26,s*.46,'#565844');else{circle(0,0,s*.09,'#8d8c6c',1,true);rect(-1.5,-s*.4,3,s*.36,'#8d8c6c')}
  let beat=.45+.35*sin(time*9);if(k==='hull'){if(t.track>0)for(let q of [-1,1])rect(q*s*.145-s*.028,-s*.25,s*.056,s*.5,'rgba(255,70,34,'+beat+')');if(t.engine>0)rect(-s*.10,s*.10,s*.20,s*.13,'rgba(255,70,34,'+beat+')')}else if(t.breech>0)rect(-s*.07,-s*.15,s*.14,s*.14,'rgba(255,70,34,'+beat+')');ctx.restore()}
 part('hull',t.yaw-yaw);part('gun',t.gun-yaw)
 for(let [a,k] of crash.marks(state,t)){a+=-yaw-PI/2;ctx.globalAlpha=k;circle(x,y,q*.70,'rgba(0,0,0,.7)',7,false,a-.34,a+.34);circle(x,y,q*.70,gold,3.6,false,a-.32,a+.32)}ctx.globalAlpha=1 // чем и где упёрлись
}
function cell(x,y,w,h,k,key,count,name,on,wait){ // гнездо боеукладки
 Look.plate(x,y,w,h);Look.icon(k,x+w/2-27,y+13,54,wait||count===0?.38:1)
 rect(x+9,y+9,17,17,'rgba(8,8,7,.75)');ctx.strokeStyle='rgba(238,229,205,.42)';ctx.lineWidth=1;ctx.strokeRect(x+9.5,y+9.5,16,16);textAt(key,x+17.5,y+22,12.5,white,'center')
 textAt(count,x+w-11,y+h-23,19,count===0?red:white,'right',true,true);textAt(name,x+w/2,y+h-10,11,on?gold:dim,'center');if(on)Look.lamp(x+w-16,y+17,20,'#ffa63d',1)
 if(wait)textAt(ceil(wait),x+w/2,y+50,26,gold,'center',true,true)
}
// Ящик с самолёта. Пока висит на куполе и полминуты после посадки, метка видна с любого расстояния, потом только вблизи
const liveDrops=s=>(s.drops||[]).filter(d=>s.time>d.drop+.5&&d.site?.takenAt==null)
function dropMarks(s,t,view){
 for(let d of liveDrops(s)){
  let far=dist(t,d),age=s.time-d.drop,down=s.time-d.land;if(down>30&&far>270||far<d.site?.r)continue
  let p=airlift.fall(d,min(age,dropRules.fall)),q=project(p.x,p.y+(down>0?4:11.5),p.z);if(!q)continue
  // Знак висит над куполом и показывает на него уголком: сам груз и дым остаются видны
  let x=q[0],y=q[1]-27,aim=abs(x-W/2)<60&&abs(y-H/2)<60||underRows(x,y);ctx.globalAlpha=aim?.35:1
  if(!aim&&down<30)circle(x,y,15+9*(s.time*.8%1),'rgba(255,132,80,'+(.75*(1-s.time*.8%1)).toFixed(2)+')',2)
  ctx.fillStyle=flare;ctx.beginPath();ctx.moveTo(x-5,y+17);ctx.lineTo(x+5,y+17);ctx.lineTo(x,y+23);ctx.fill()
  siteIcon({kind:'drop'},x,y,1.25);if(!aim&&(touchMode||x<W-310*scale||y>345*scale))tag(round(max(0,far-(d.site?.r||0)))+L.meters,x,y-23,flare,12);ctx.globalAlpha=1
 }
}
function drawHUD(s,t,yaw,view,zoom,map,spectate){
 unit=1;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H)
 let goal=spectate?null:suggestion(s,t),z=s.zone,x=W/2
 dropMarks(s,t,view)
 for(let p of s.world.sites){
  if(p.kind==='drop')continue
  let d=dist(t,p);if((d>116&&goal?.p!==p)||d>270||p.ready>s.time||d<8)continue
  let q=project(p.x,ground(p.x,p.z)+4.75,p.z);if(!q||!clearRay(s.world,t,p,3,5))continue
  if(view.contacts.some(u=>abs(wrap(bearing(t,u)-bearing(t,p)))<.115)||abs(q[0]-x)<37&&abs(q[1]-H/2)<45||underRows(...q))continue
  siteIcon(p,q[0],q[1],1.25)
  if(d<65&&W>900&&!view.contacts.length&&goal?.p!==p&&!t.service&&abs(q[0]-x)>100)tag(siteLabel(p)+'  '+(d<=p.r?L.inRange:ceil(d-p.r)+L.meters),q[0],q[1]-24,siteColor(p),12)
 }
 sights(s,t,yaw,view,zoom)
 let cue=spectate?null:coaching(s,t,goal,view);const power=cue?.id==='power'?cue:null;if(power)cue=null // силу выстрела показывает сам прицел
 if(touchMode){touchHUD(s,t,cue?null:goal,spectate);if(power?.danger)tag(L.dangerShot,x,54,red,13,wrap(bearing(t,power.to)-yaw));if(cue)coachLabel(cue,t,x,54,12);coachHighlight(cue);return}
 ctx.save();ctx.scale(scale,scale);unit=scale;let X=x/scale,Y=H/scale
 // Счётчики: сколько машин осталось, сколько подбито, часы боя
 Look.plate(20,18,232,82);textAt(L.alive,38,41,12,dim);Look.drums('alive',38,49,2,24,36,s.count);textAt(L.kills,110,41,12,dim);Look.drums('kills'+t.id,110,49,2,24,36,t.kills);textAt(stamp(s.time),232,86,17,white,'right',true,true);textAt(say('ВРЕМЯ','TIME'),232,41,12,dim,'right')
 let near=z.closing||z.until<12;Look.plate(20,104,232,42);Look.lamp(41,125,26,z.closing?'#ff5a34':'#ffa63d',near?.55+.45*sin(s.time*6):.12);textAt((z.closing?L.closing:L.nextClose)+'  '+stamp(ceil(z.until)),60,131,15,z.closing?red:white);textAt(ceil(z.r)+L.meters,236,131,14,dim,'right')
 for(let i=0,y=170;i<4;i++){let e=s.feed[i];if(!e||s.time-e.at>7||s.offer)break;let mine=e.killer===t.id||e.type==='assist',text=e.type==='assist'?L.assist+'  '+e.name:e.by+'  ›  '+e.who;ctx.font=font(13);let w=ctx.measureText(text).width+34;tag(text,20+w/2,y+27*i,mine?gold:white,13)}
 compass(X,yaw,goal,t)
 // Состояние идёт строками сверху вниз под целью, как на телефоне: посреди экрана надписи ложились на свой танк и на врага
 let row=122;const line=(text,c,k=14,turn=null)=>{tag(text,X,row,c,k,turn);row+=k+21}
 if(cursorFreed&&!s.offer)line(L.recapture,gold,13)
 coachHighlight(cue)
 if(power?.danger)tag(L.dangerShot,X,86,red,16,wrap(bearing(t,power.to)-yaw))
 else if(cue)coachLabel(cue,t,X,86,15)
 else if(goal&&(!goal.p.kind||dist(t,goal.p)>goal.p.r+12)){
  let d=dist(t,goal.p),a=wrap(bearing(t,goal.next||goal.p)-yaw);tag(goal.name+'   '+(d<=goal.p.r?L.inRange:ceil(d-(goal.p.r||0))+L.meters),X,86,goal.c,15,a)
  if(!s.coach&&!spectate&&t.parts<2&&t.parts>0&&!t.service&&!view.contacts.length&&dist(t,z)<z.r-6&&goal.p.kind&&goal.p.kind!=='shop'){let diff=wrap(bearing(t,goal.next||goal.p)-t.yaw);line((abs(diff)<.11?L.straight:diff>0?L.right:L.left)+L.oneMore,gold,13)}
 }
 let bot=Y-20
 // Приборный щиток: скорость, прочность, путь к новой машине
 Look.plate(20,bot-124,356,124);Look.dial(84,bot-62,58,abs(t.v)*3.6,80,20,L.kmh.trim());let bad=t.hp/t.cap<.33,lx=152,rx=360
 textAt(frames[t.era].name,lx,bot-93,23,white,'left',true,true);textAt(ceil(t.hp),rx-38,bot-94,21,bad?red:white,'right',true,true);textAt('/ '+t.cap,rx,bot-94,13,dim,'right');let loss=ownLoss(t);if(loss){ctx.globalAlpha=clamp((1.7-loss.k)/.5,0,1);outlined(loss.n,rx,bot-130-9*min(1,loss.k*3),22,'#ff8468','right');ctx.globalAlpha=1}Look.bar(lx,bot-84,rx-lx,15,t.hp/t.cap,bad?'#c4482f':t.hp/t.cap<.62?'#c08a3a':'#8d9d62',12)
 if(t.era<2){let need=t.era?5:2;for(let i=0;i<need;i++){let q=lx+8+i*19,on=i<t.parts;ctx.drawImage(Look.sprite('nut'+on,18,18,g=>{g.translate(9,9);g.scale(1.15,1.15);g.fillStyle=on?gold:'rgba(238,229,205,.20)';glyphs.wreck(g)}),q-9,bot-60,18,18)}textAt(t.parts>=need?(t.era?L.otherWorkshop:L.toWorkshop):'› '+frames[t.era+1].name,lx+need*19+4,bot-46,13,gold)}else textAt(L.finalTank,lx,bot-46,13,gold)
 let mods=t.m.map((k,i)=>[k,i]).filter(q=>q[0]);if(!mods.length)textAt(L.basic,lx,bot-18,12,dim,'left',false)
 mods.forEach(([k,i],n)=>{let q=lx+n*35;Look.icon(['i_gun','i_plates','i_engine','i_drives','i_optics','i_tracks'][i],q-2,bot-39,28);for(let j=0;j<min(3,k);j++)rect(q+4+j*7,bot-12,5,2.4,gold)})
 if(camouflaged(s,t))tag(L.camo,198,bot-136,mint,12)
 // Боеукладка
 const w=82,h=96,ax=2*X-20-w*3-8;cell(ax,bot-h,w,h,t.useSpecial?'i_sabot':'i_ap','F',t.useSpecial?t.special:'∞',t.useSpecial?say('Подкалиб.','APCR'):L.ap,t.useSpecial,0);cell(ax+w+4,bot-h,w,h,'i_kit','R',t.kits,L.repair,false,t.repairCd);cell(ax+2*(w+4),bot-h,w,h,'i_smoke','Q',t.smokes,L.smoke,false,t.smokeCd)
 hull(2*X-150,bot-h-104,208,t,yaw,s.time);if(abs(wrap(t.yaw-yaw))>.7)textAt(L.forward,2*X-150,bot-h-10,12,white,'center')
 let hurtParts=['track','engine','breech'].map((k,i)=>t[k]>0?[L.track,L.engine,L.breech][i]+' '+ceil(t[k])+L.seconds:'').filter(Boolean);if(dist(t,z)>z.r)line(L.outside,red,16)
 if(hurtParts.length)line(hurtParts.join('   '),red,15)
 let nearby=serviceInfo(s,t)
 if(nearby&&!spectate){
  let {p,status,portion}=nearby;line(siteLabel(p)+'   '+siteHint(t,p,s.time),siteColor(p))
  if(status){line(status===L.brake?L.brakeKey:status,white,15);if(portion>0){Look.bar(X-120,row-25,240,12,portion,'#c08a3a',8);row+=15}}
 }else if(!s.coach&&!s.offer&&!spectate&&s.time<22&&!t.parts)line(L.driveKey,gold)
 let note=notice(s,t);if(note&&!spectate)line(note.msg,note.kind==='bad'?red:note.kind==='good'?mint:white,16)
 if(!s.coach&&!spectate&&view.contacts.length&&!nearbyDanger(s,t)&&!zoom&&s.time<75&&t.fired<4)line(tracked?L.locked:L.holdTarget,tracked?mint:white,13)
 rowsEnd=(row-14)*scale
 // Казённик: полоса заряжания или готовность
 if(spectate)tag(L.spectate+t.name+'   '+styles[t.ai.type].name+'   '+t.ai.task+L.switchKey,X,bot-45)
 else if(s.time<8)tag(L.ceasefire+ceil(8-s.time),X,bot-12,gold,14)
 else if(t.cd){Look.bar(X-92,bot-18,184,14,1-t.cd/(t.reload*(t.breech>0?1.65:1)*(1+.45*(t.lastPower||0))),'#c08a3a');textAt(L.reload.trim()+'  '+t.cd.toFixed(1),X,bot-25,13,gold,'center')}
 else tag(frames[t.era].gun+say(' мм   ',' mm   ')+aimZones[t.aimHeight],X,bot-12,mint,14)
 if(!spectate){honorPlate(s,2*X-19,312,270,58);placeTitle(s,X,max(236,Y*.31),1)}
 ctx.restore();unit=1;mapView(s,t,yaw,view.contacts,map)
}

// Жетон за поступок: табличка выезжает справа под картой. Если заслужены сразу два, показываются по очереди. Звон даёт audio.js по тому же расчёту
const honorHold=3.8,honorLand=.42,honorPic=id=>id.startsWith('order')?'h_order':'h_'+id.slice(5).toLowerCase()
// Приказ закрыт прямо в бою: та же табличка. Сверяемся дважды в секунду, в состояние боя ничего не пишем
const orderLogs=new WeakMap()
function ordersClosed(s){
 let q=orderLogs.get(s);if(!s.human||s.demo||s.drill||s.recorded||!profile.matches)return q?.list
 if(!q)orderLogs.set(s,q={next:0,list:[],left:dailyOrders().filter(o=>!o.done)})
 if(s.time>=q.next){q.next=s.time+.5;const d=deeds(s,false);q.left=q.left.filter(o=>{if(o.have+floor(d[o.id])<o.need)return true;q.list.push({id:'order_'+o.id,at:s.time,xp:o.xp})})}
 return q.list
}
function honorNow(s){
 let from=-honorHold,l=ordersClosed(s);l=l?.length?[...s.honors||[],...l].sort((a,b)=>a.at-b.at):s.honors||[]
 for(const e of l){from=max(e.at,from+honorHold);const k=s.time-from;if(k>=0&&k<honorHold)return {id:e.id,k,xp:e.xp}}
}
function honorPlate(s,right,y,w,h){
 const e=honorNow(s);if(!e)return
 if(e.xp)w*=1.22
 const put=e.k<.26?1-(1-e.k/.26)**3:clamp((honorHold-e.k)/.28,0,1)**2,x=right-w+(1-put)*(w+34),d=h*1.12,X=x+h*.58,Y=y+h/2,hit=e.k-honorLand,fall=clamp(1+hit/.15,0,1),k=1+.8*(1-fall)**2
 Look.plate(x,y,w,h,.96)
 if(fall){ctx.save();ctx.translate(X,Y);ctx.scale(k,k);Look.icon(honorPic(e.id),-d/2,-d/2,d,fall);ctx.restore()} // жетон ложится на табличку с размаху
 if(hit>0&&hit<.45){ // отсвет удара
  const q=ctx.createRadialGradient(X,Y,0,X,Y,d*.8);q.addColorStop(0,'rgba(255,214,150,.55)');q.addColorStop(.45,'rgba(255,170,80,.18)');q.addColorStop(1,'rgba(255,150,60,0)')
  ctx.globalCompositeOperation='lighter';ctx.globalAlpha=(1-hit/.45)**2;ctx.fillStyle=q;ctx.fillRect(X-d,Y-d,d*2,d*2);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'
 }
 const room=w-h*1.34;let size=h*.29;ctx.font=font(size,true);size*=min(1,room/ctx.measureText(L[e.id]).width)
 textAt(e.xp?L.orderDone.toUpperCase()+'  +'+e.xp:say('ЖЕТОН','TOKEN'),x+h*1.18,Y-h*.13,h*.21,dim);textAt(L[e.id],x+h*1.18,Y+h*.26,size,gold)
}

// Начало боя: где дерёмся и какая погода. На карте с рекой ещё и главное про мосты и броды. В самом первом бою ведёт наставник, там надписи нет
const placeIn=1.1,placeHold=5.4
function placeTitle(s,x,y,k,show=s.human&&!s.demo&&!s.drill&&!s.recorded&&!s.coach&&profile.matches>0){
 const a=s.time-placeIn;if(!show||a<0||a>placeHold)return
 const river=!!s.world.river,o=min(smooth(a,0,.8),1-smooth(a,placeHold-1.1,placeHold)),sky=L['sky_'+Gfx.sky.now.name]||'',w=430*k,h=(river?150:122)*k
 ctx.save();ctx.globalAlpha=o
 ctx.drawImage(Look.sprite('hush',256,96,(g,W,H)=>{g.scale(1,96/256);const q=g.createRadialGradient(128,128,8,128,128,128);q.addColorStop(0,'rgba(9,10,9,.66)');q.addColorStop(.55,'rgba(9,10,9,.36)');q.addColorStop(1,'rgba(9,10,9,0)');g.fillStyle=q;g.fillRect(0,0,256,256)}),x-w*.72,y-h*.62,w*1.44,h*1.35)
 textAt((river?L.crossing:L.valley).toUpperCase(),x,y,46*k,white,'center',true,true)
 const l=(60+70*smooth(a,.1,1))*k;rect(x-l,y+11*k,l*2,max(1,1.6*k),gold) // черта вырастает из середины
 // на телефоне вторая строка легла бы на прицел: погоду и так видно, остаётся подсказка
 if(k<1)textAt(river?L.crossingHint:sky,x,y+33*k,17*k,river?dim:gold,'center')
 else{textAt(sky,x,y+33*k,17*k,gold,'center');if(river)textAt(L.crossingHint,x,y+56*k,13.5*k,dim,'center')}
 ctx.restore()
}

// Каждый новый приём рисования видеодрайвер собирает при первой встрече, это 50–280 мс посреди боя: рана на краю прицела, отсвет
// жетона, повёрнутая башенка. Показываем их ему заранее, на отдельном холсте, пока открывается меню
// Зовёт scene.js, когда видеопроцесс свободен, а мира за меню ещё нет
let rehearsed=false
function rehearse(){
 if(rehearsed)return;rehearsed=true
 const main=ctx,c=document.createElement('canvas');c.width=c.height=360;ctx=c.getContext('2d')
 try{
  const g=ctx,part=Look.sprite('part',64,64,g=>{g.fillStyle='#777';g.fillRect(8,8,48,48)}),each=f=>{for(const o of [1,.5]){g.save();g.globalAlpha=o;f(o);g.restore()}}
  for(const a of [0,.4,PI/2,2])each(o=>{g.translate(80,80);g.rotate(a);g.scale(1+o*a/4,1+o*a/4);g.drawImage(part,-32,-32,64,64);rect(-9,-14,18,9,'rgba(255,70,34,.6)');path([[0,-9],[7,8],[0,4],[-7,8]],gold,1,true)})
  for(const cap of ['butt','round'])for(const join of ['miter','round'])each(()=>{
   g.lineCap=cap;g.lineJoin=join;for(const [r,w] of [[30,7],[30,2],[3,1.4],[90,3]]){circle(120,120,r,'rgba(0,0,0,.7)',w,false,.2,1.4);circle(120,120,r,gold,w)}
   circle(120,120,4,gold,1,true);circle(120,120,40,'rgba(0,0,0,.3)',1,true);path([[20,20],[60,44],[100,22]],'rgba(0,0,0,.6)',4.6);path([[20,20],[60,44],[100,22]],white,1.5);path([[20,60],[60,84],[100,62]],red,1,true);g.setLineDash([6,5]);path([[10,200],[200,220]],gold,2);circle(120,120,60,gold,2);g.setLineDash([])
   g.strokeStyle=gold;g.lineWidth=1;g.strokeRect(9.5,9.5,16,16)})
  for(const head of [true,false])each(o=>{g.translate(40,250);g.scale(1+o*.3,1+o*.3);outlined('−47',0,0,head?31:13,'#ffe6bd','left',head);textAt('16 : 0',90,0,17,white,'right',true,head)})
  for(const k of [.12,honorLand+.05,honorLand+.3])honorPlate({honors:[{id:'honorFirst',at:0}],time:k},350,280,220,60)
  for(const a of [.3,2])placeTitle({time:placeIn+a,world:{river:true}},180,200,.6,true)
  Look.lamp(300,60,22,'#ff7a35',.8);Look.strip(150,20,120,26);Look.bar(150,60,120,11,.5,red,4)
  g.beginPath();g.arc(120,120,70,0,TAU);g.clip();each(()=>{g.drawImage(part,60,60,120,120);circle(120,120,66,ice,2);path([[60,120],[180,130]],red,2);path([[90,90],[150,92],[120,150]],gold,1,true);textAt('N',120,120,12)})
 }finally{ctx=main}
 window.createImageBitmap?.(c).then(b=>b.close(),()=>{})
 // Карточки улучшений и пауза состоят из железных рамок, теней и подсветки, и первая карточка задерживала бой на 50–130 мс.
 // Их почти прозрачная копия секунду стоит под меню: глазом не видно, а видеокарта всё уже собрала
 const box=document.createElement('div'),cards=loot.cloneNode(),page=document.createElement('div')
 box.style.cssText='position:fixed;inset:0;opacity:.01;pointer-events:none';box.setAttribute('aria-hidden',true)
 cards.hidden=false;cards.classList.toggle('tiles',touchMode);cards.innerHTML=offerHTML({p:{kind:'scrap',model:'',owner:'',lost:[1]},choices:[0,1,6]});page.id='overlay';page.innerHTML='<main class="pause">'+menuPage('pause')+'</main>'
 for(const q of [cards,page])for(const e of q.querySelectorAll('[data-action],[data-choice]')){delete e.dataset.action;delete e.dataset.choice}
 box.inert=true // это только картинка: ни нажать, ни найти её нельзя
 box.append(cards,page);document.body.append(box);setTimeout(()=>box.remove(),1500)
 // Полоска времени убывает дробной шириной, её край видеокарта рисует отдельным приёмом: он и был главной заминкой
 const bar=cards.querySelector('div i'),shrink=n=>{bar.style.transform='scaleX('+(.993-n*.0171)+')';if(n<40)requestAnimationFrame(()=>shrink(n+1))};shrink(0)
}

// ---------- Телефон ----------
function touchHUD(s,t,goal,spectate){
 let x=W/2,y=H-18,bad=t.hp<t.cap*.34;loot.classList.add('tiles') // детали плитками: рычаг остаётся свободным
 Look.plate(7,6,190,68);textAt(frames[t.era].name,20,27,16,white,'left',true,true);textAt(ceil(t.hp)+' / '+t.cap,184,27,14,bad?red:white,'right');Look.bar(19,32,166,11,t.hp/t.cap,bad?'#c4482f':t.hp/t.cap<.62?'#c08a3a':'#8d9d62',10)
 textAt(L.aliveSmall+s.count,20,61,12,white);textAt(upgradeLabel(t),185,61,12,gold,'right');tag(stamp(s.time)+'   '+(s.zone.closing?L.shrinking:L.circle)+stamp(ceil(s.zone.until)),x,24,s.zone.closing?red:white,12)
 if(goal&&(!goal.p.kind||dist(t,goal.p)>goal.p.r+12))tag(goal.name+'  '+ceil(dist(t,goal.p)-(goal.p.r||0))+L.meters,x,54,goal.c,12,wrap(bearing(t,goal.next||goal.p)-yaw))
 if(spectate){tag(t.name+'   '+styles[t.ai.type].name+'   '+t.ai.task,x,y-60,white,12);return}
 for(let [a,k] of crash.marks(s,t)){ // прибора на телефоне нет, поэтому дуга лежит на земле с той стороны, где упёрлись
  let l=[];for(let i=-5;i<=5;i++){let p=point(t,a+i*.09,3.9),v=project(p.x,ground(p.x,p.z)+.35,p.z);if(v)l.push(v)}
  if(l.length>2)for(let [c,w] of [['rgba(0,0,0,.6)',6],[gold,3]]){ctx.globalAlpha=k*.9;ctx.lineCap='round';ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();l.forEach((v,i)=>i?ctx.lineTo(...v):ctx.moveTo(...v));ctx.stroke();ctx.lineCap='butt'}
 }
 ctx.globalAlpha=1
 let cx=stick.id==null?87:stick.x,cy=stick.id==null?H-87:stick.y
 ctx.drawImage(Look.sprite('gate',128,128,(g,w)=>{let m=w/2,q=g.createRadialGradient(m,m,10,m,m,m);q.addColorStop(0,'rgba(8,9,7,.62)');q.addColorStop(.86,'rgba(8,9,7,.34)');q.addColorStop(.90,'rgba(8,9,7,0)');g.fillStyle=q;g.fillRect(0,0,w,w);g.strokeStyle='rgba(190,184,164,.42)';g.lineWidth=2.4;g.beginPath();g.arc(m,m,57,0,TAU);g.stroke();g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=1.4;g.beginPath();g.arc(m,m,59,0,TAU);g.stroke();for(let i=0;i<4;i++){g.save();g.translate(m,m);g.rotate(i*PI/2);g.fillStyle='rgba(238,229,205,.50)';g.beginPath();g.moveTo(0,-51);g.lineTo(6,-43);g.lineTo(-6,-43);g.fill();g.restore()}}),cx-64,cy-64,128,128)
 let u=cx+stick.turn*38,v=cy-stick.drive*38;if(!Look.icon('stick',u-31,v-31,62))circle(u,v,22,'#8a7a58',1,true)
 let near=serviceInfo(s,t)
 // Строки состояния идут сверху вниз под целью: внизу они ложились на свой танк. Секунды перезарядки стоят у прицела
 let row=85;const line=(text,c,k=12)=>{tag(text,x,row,c,k);row+=29}
 if(dist(t,s.zone)>s.zone.r)line(L.outsideCaps,red,13)
 if(s.time<8)line(L.ceasefire+ceil(8-s.time),gold)
 if(near){let status=near.status===L.brake?L.release:near.status;line(status||siteHint(t,near.p,s.time),siteColor(near.p));if(near.portion>0){Look.bar(x-80,row-19,160,10,near.portion,'#c08a3a',8);row+=13}}
 honorPlate(s,W-7,56,186,42);placeTitle(s,x,max(126,H*.34),.58)
 let note=notice(s,t),loss=ownLoss(t);if(note)line(note.msg,note.kind==='bad'?red:note.kind==='good'?mint:white,13)
 rowsEnd=row-14
 if(loss){ctx.globalAlpha=clamp((1.7-loss.k)/.5,0,1);outlined(loss.n,203,30-6*min(1,loss.k*3),18,'#ff8468');ctx.globalAlpha=1}
 touchLabel('shell',t.useSpecial?L.special+t.special:L.apShort,t.useSpecial);touchLabel('smoke',t.smokeCd?L.smokeLeft+ceil(t.smokeCd)+L.sec:L.smokeLeft+t.smokes);touchLabel('kit',t.repairCd?L.kitLeft+ceil(t.repairCd)+L.sec:L.kitLeft+t.kits);touchLabel('lock',tracked?L.tracking:L.target,softLock);touchLabel('zoom',L.zoom,zoom);touchLabel('height',aimZones[t.aimHeight])
}
