'use strict';
function salvage(n,x,y,s){
  at(x,y,s,-.08,()=>{
    if(n>=9){oceanWreck(n);return}
    if(n===0||n===1){
      poly([-47,10,-43,-6,-23,-10,-11,-25,19,-25,34,-8,47,-4,49,10],n?'#83aa6d':'#fa7543',ink,3);
      poly([-16,-10,-8,-21,14,-21,24,-10],'#87e6ef',ink);
      line([4,-21,4,-10],ink,3);
      box(-44,1,89,6,2,n?iron:gold);box(38,-5,9,7,2,cream,ink);
      for(const i of [-28,28]){oval(i,9,11,11,ink);oval(i,9,5,5,iron)}
      if(n){box(-17,-34,30,10,2,iron,ink);line([9,-30,42,-30],ink,6)}
    }else if(n===2||n===3){
      oval(5,0,35,17,n===2?gold:'#38beba',ink,3);
      poly([-26,5,-58,-5,-63,-23,-53,-23,-44,-10,-16,-7],iron,ink);
      oval(22,-2,12,10,'#336383',cream,2);
      line([-15,21,30,21],ink,4);line([0,5,0,21],ink,4);
      line([0,-16,0,-29],iron,5);line([-40,-29,40,-29],ink,4)
    }else if(n===5){
      poly([-55,-5,55,-5,33,22,-36,22],'#ad592a',ink,4);
      line([0,-5,0,-44],gold,4);poly([4,-44,38,-11,4,-11],cream,ink);
      for(let i=-27;i<=27;i+=18)oval(i,5,4,4,ink,gold)
    }else if(n===4){
      box(-24,-31,48,55,14,gold,ink,3);box(-33,-39,66,12,3,cream,ink);
      for(let i of [-11,11])oval(i,-10,7,6,ink,aqua);
      box(-12,7,24,7,3,ink)
    }else{
      oval(0,-6,25,24,aqua,ink,4);oval(0,5,52,15,'#655694',ink,4);
      for(let j=-2;j<=2;j++)oval(j*17,6,4,4,n===8?gold:aqua);
      if(n===8)item(28,0,-22,1.3);
      if(n===7)for(let i of [-1,1])box(i*45-13,-34,26,47,5,iron,ink)
    }
  })
}
function hazard(o){
  let x=threatX(o)*W,y=screenY(o.m);
  if(o.done||y<-40||y>H+30)return;
  at(x,y,S,0,()=>{
    oval(0,0,33+sin(t*6)*2,26,'#ff432336','#ff896e',1.5);
    switch(o.type){
      case 0:
        poly([-19,0,-34,-15,-30,1,-35,15],iron,ink);
        poly([-9,-7,-13,-24,8,-9],iron,ink);
        oval(1,0,27,12,iron,ink,3);oval(4,5,21,6,cream);
        poly([8,3,26,1,16,8],red,ink);oval(14,-4,3,3,ink);break;
      case 1:
        for(let i=-2;i<=2;i++)line([i*5,1,i*9,13,i*10+4*sin(t*5+i),19], '#ef668f',5);
        oval(0,-7,15,16,'#e34f89',ink,2);for(let i of [-6,6])oval(i,-5,3,4,cream,ink);break;
      case 2:
        poly([-25,-7,0,-15,25,-7,0,13],'#5949b3',aqua,3);line([5,-15,-5,0,4,0,-6,15],gold,4);break;
      case 3:
        for(let i=0;i<8;i++){c.rotate(pi/4);line([0,-14,0,-23],ink,6)}
        oval(0,0,17,17,'#405267',ink,3);oval(0,-4,6,6,red,cream);break;
      case 4:for(let i of [-9,0,9])line([-17,i,17,i,11,i-5],cream,3);break;
      case 5:for(let i=-2;i<3;i++)line([i*5,15,i*8,0,i*8+5*sin(t*4+i),-17],'#54dc92',6);break;
      case 6:for(let i of [-1,1]){line([0,0,i*21,-10],red,5);oval(i*22,-12,7,7,red,ink)}
        oval(0,1,16,12,red,ink);for(let i of [-5,5])oval(i,-4,3,4,cream,ink)
    }
  });
  label(hazardNames[o.type],x,y-31*S,12,'#ffc7ad')
}
function scenery(){
  const sea=screenY(0);
  c.drawImage(sky,0,sea-Y,W,H);
  if(scroll>0){
    let edge=Math.max(0,H+sea-Y-1);
    box(0,edge,W,H-edge,0,'#031d35');
    box(0,0,W,H,0,'rgba(2,12,39,'+Math.min(.83,scroll/70)+')');
    const r=(.32+save.light*.085)*Math.min(W,H);
    let g=c.createRadialGradient(mx*W,screenY(my),5,mx*W,screenY(my),r);
    g.addColorStop(0,save.secret?'#ad52db88':'#18e4e67d');g.addColorStop(1,'#1178c000');
    box(0,0,W,H,0,g);
    for(let i=Math.floor(scroll/5)-6;i<scroll/5+12;i++){
      const y=screenY(i*5);
      if(y<sea)continue;
      for(let side of [0,1])at(side*W,y,S,0,()=>{
        c.scale(side?-1:1,1);
        let wide=20+22*sin(i+side);
        poly([0,-57,wide,-16,wide+6,21,0,68],'#13395d91');
        oval(wide,3,3,3,i%3?'#3ae7dc88':'#aa7bff')
      });
      if(i>0&&i%2===0&&y>(H<440?88:132)&&y<H-10&&i*5<=limit)label(i*5+L(' м'),W<500?34:39,y,12,'#9cc9e2')
    }
    // A chain of glowing vents and rock shelves sweeps past in the deep.
    if(scroll>35)for(let i=Math.floor(scroll/7)-4;i<=scroll/7+5;i++){
      const side=i%2===0;
      at(side?0:W,screenY(i*7),S,0,()=>{
        c.scale(side?1:-1,1);
        let width=(36+26*cos(i*3))*Math.min(2,W/(450*S));
        poly([0,-51,width,-12,width+12,1,7,37,0,82],'#143457');
        poly([0,-7,width,-12,width+12,1,0,6],'#245777');
        for(let k=0;k<4;k++){
          let x=width*(k+.5)/4,tip=-15-12*(1+sin(k*3+i));
          line([x,-6,x+5,tip],'#39709e',2);
          oval(x+5,tip,3,4,i%3?'#3ce1d7':'#ce81fa')
        }
      })
    }
    if(deep&&scroll>limit-38){
      const base=screenY(limit+3);
      if(base<H+30){
        const ridge=x=>base+(sin(x*.024)*6+cos(x*.052)*3)*S;
        let floor=[-20,H+55];
        for(let x=-20;x<=W+32;x+=16)floor.push(x,ridge(x));
        poly([...floor,W+32,H+55],grad(base,Math.max(1,H-base),'#13607a','#082e4f','#031426'));
        for(let j=15;j<W;j+=44*S){
          const y=ridge(j);
          oval(j,y+13*S,12*S,3*S,'#022840aa');
          if(cos(j)<0)at(j,y,S*.7,0,()=>{
            for(let k=-1;k<=1;k++){
              const u=k*9,v=-11-10*cos(j+k);
              line([0,2,u,v],'#2ba6ac',2.4);oval(u,v,2,2,k?aqua:'#ffb86d')
            }
          })
        }
      }
    }
  }
  for(let i=0;i<38;i++){let x=(i*157.15+sin(t+i)*9)%W,y=H-((t*18+i*127.8+scroll*9)%H);
    if(y>sea)oval(x,y,1+i%3,1+i%3,'#cfffff19','#cdffff66',1)}
  for(let i=0;i<6;i++)at(((t*(12+i)+i*233)%(W+80))-40,Math.max(0,sea)+(H-Math.max(0,sea))*(.16+.124*i)+sin(i+t)*7,S*.78,sin(t+i)*.1,()=>{
    poly([-10,0,-22,-9,-21,8],'#04365070');oval(0,0,14,6,'#04365070');oval(8,-1,1,1,'#91fff5')});
  if(sea>-1){
    const x=mx*W;
    // Moving sun glitter and distant gulls stay behind the crane.
    for(let i=0;i<17;i++){
      const u=W*.72+sin(i*17+t*.6)*(10+i*2.7)*S,v=sea+6+i*2*S;
      const len=(3+3*cos(i+t*2))*S;
      line([u-len,v,u+len,v],'#fffbb870',1.6)
    }
    for(let i=0;i<3;i++){
      const u=(t*12+W*.34+i*22*S)%(W+80)-40,v=sea-Y*.55+sin(t*.72+i)*7*S;
      const flap=sin(t*3+i*.7)*3*S;
      line([u-7*S,v-flap,u-3*S,v-2*S,u,v,u+3*S,v-2*S,u+7*S,v-flap],'#174662bb',1.5*S)
    }
    if(mode==='move'||mode==='down'){
      for(let i=0;i<12;i++){
        let f=(t*1.6+i*.37)%1;
        const u=x+(i%2?1:-1)*S*(7+f*(18+i));
        oval(u,sea-S*4*f*(1-f)*(5+i),S*(2-f),S*(2-f),'#eafffadd')
      }
    }
    at(x,sea+sin(t*2.7)*S*2,1,0,()=>{c.scale(x<130*S?-1:1,1);boat(-24*S,0)});
    for(let i=0;i<2;i++){let a=[];for(let u=0;u<=W+5;u+=4)a.push(u,sea+i*4+sin(u*.05+t*2+i)*2);line(a,i?'#b4fffbb0':cream,2.4)}
  }
}
function draw(){
  c.save();
  let x=mx*W,y=screenY(my);
  if(zoom>0){let factor=1+sin(zoom*pi/.75)*.14;c.translate(x,y);c.scale(factor,factor);c.translate(-x,-y)}
  scenery();
  const b=shownBand(),w=wreckAt(b);
  const objectY=mode==='aim'?previewY:screenY;
  const scanning=mode==='aim'&&b>0;
  if(scanning)sonarPanel(b,w);
  if(mode==='down'){
    let next=sonar.find(r=>!r.done);
    if(next){
      const py=clamp(screenY(next.m),y+5,H-45);
      oval(next.x*W,py,W*ringWidth(),15*S,'#ffb93144',gold,3);
      label('+15%',next.x*W,py+5,13,cream)
    }
  }
  for(let o of loot){
    let X=o.x*W,Z=objectY(depth(o));
    if(Z<-40||Z>H+40||o.b!==b)continue;
    if(giant>=0)c.globalAlpha=.35;
    if(scanning){oval(X,Z,21*S,21*S,'#30fbe812','#56fde377',1);c.globalAlpha=.8}
    let color=tint[o.grade];
    if(o.grade>=2||o.kind){
      let g=c.createRadialGradient(X,Z,1,X,Z,39*S);
      g.addColorStop(0,color+'c4');g.addColorStop(1,color+'00');oval(X,Z,39*S,39*S,g);
      label('✦',X+18*S,Z-14*S,13+4*sin(t*4),color)
    }
    if(o===focus&&mode!=='aim')oval(X,Z,25*S,25*S,'#ffffff12',cream,2);
    if(o.hidden&&!(save.light>=2&&Math.abs(mx-o.x)*W<110*S&&Math.abs(o.y-my)<9)){
      oval(X,Z,18*S,18*S,'#102d48',color,2);label('?',X,Z+7*S,21*S,color)
    }else item(o.id,X,Z,S*o.size,o.a+sin(t+o.x)*.06);
    if(o.kind)label(o.kind,X,Z-21*S,12,gold);c.globalAlpha=1
  }
  if(!save.rescued.includes(w)&&!hooked){
    let wx=wreckX(w)*W,wy=objectY(wreckDepth(w));
    if(scanning)sonarEcho(w,wx,wy);
    else if(wy<H+60){
      if(canLatch(w)){
        const near=mode==='down'&&Math.abs(wx-x)<=reach(w);
        oval(wx,wy,49*S,25*S,near?'#50fac642':'#f9d87418',near?aqua:'#ffde6e99',2)
      }
      salvage(w,wx,wy,S*.84);
      label(tonnes[w]+L(' кг'),wx,mode==='aim'&&wy+29*S>H-62?wy-24*S:wy+29*S,13,tonnes[w]>force()?'#ffd9b6':gold)
    }
  }
  if(mode==='aim'||mode==='move'){
    let tx=mode==='aim'?aim:target;
    c.setLineDash([5,8]);line([tx*W,Y+18,tx*W,H-76],'#f4fff88c',2);c.setLineDash([])
  }
  if(mode==='down')for(let o of threats)hazard(o);
  if(deep&&mode==='down'&&screenY(0)<0){
    const y0=H<440?65:105;
    line([18,y0,W-18,y0],'#062d47ca',9);
    line([18,y0,W-18,y0],'#77d7ed',1.5);
    if(!save.rescued.includes(w))oval(wreckX(w)*W,y0,5,5,gold);
    const bx=clamp(mx*W,17,W-17);
    poly([bx-13,y0-4,bx+13,y0-4,bx+7,y0+4,bx-7,y0+4],red,ink);
    box(bx-6,y0-11,12,7,2,cream,ink)
  }
  if(scanning)y=Y;
  line([x,screenY(0)-68*S,x,y],ink,S*(3.4+save.cable*.45));
  line([x,screenY(0)-68*S,x,y],strain>.74?red:cream,S*(1.3+save.cable*.25));
  if(mode==='down'){
    let r=radius();oval(x,y,r,r,shock>0?'#ff365050':'#60fff52a','#8fffffc4',1.5);
    for(let j=0;j<4;j++)at(x,y,1,t*1.7+j*pi/2,()=>{
      c.beginPath();c.arc(0,0,r,-.12,.12);stroke(shock>0?red:cream,2.4)
    })
  }
  if(hooked)salvage(giant,x,y+34*S,S*.8);
  caught.forEach((v,i)=>item(v.id,x+(i-(caught.length-1)/2)*21*S,y+25*S,.72*S,.22*sin(t*6+i)));
  if(!scanning)at(x,y,S*(1+save.power*.055),0,horseshoe);
  for(let p of particles){c.globalAlpha=Math.min(1,p.life*2);oval(p.x,p.y,p.r,p.r,p.color)}c.globalAlpha=1;
  if(mode==='down'||mode==='up')label(mass()+L(' кг'),clamp(x,30,W-30),y-23*S,15,'#ffe276');
  for(let p of flash){c.globalAlpha=Math.min(1,p.life*4);label('+'+p.price,clamp(p.x,32,W-32),p.y-76*(.65-p.life),18,'#ffe276')}c.globalAlpha=1;
  c.restore()
}

function sonarPanel(b,w){
  const top=Y+6,h=H-top,x=wreckX(w)*W,y=previewY(wreckDepth(w)),has=!save.rescued.includes(w);
  c.save();
  c.beginPath();c.rect(0,top,W,h);c.clip();
  box(0,top,W,h,0,grad(top,h,'#052b3f','#042937','#021520'));
  const step=Math.max(26,Math.round(30*S));
  for(let i=0;i<W;i+=step)line([i,top,i,H],'#4de5d827',1);
  for(let i=top;i<H;i+=step)line([0,i,W,i],'#4de5d827',1);
  if(has){
    const R=Math.max(W,H);
    for(let i=1;i<12;i++){
      const radius=i*step*1.6;
      oval(x,y,radius,radius,'#ffffff00','#4ce3c831',1)
    }
    at(x,y,1,t*1.65,()=>{
      for(let j=0;j<20;j++){
        c.rotate(-.032);c.globalAlpha=(20-j)/90;
        poly([0,0,R,0,R,-R*.034],'#0defb5')
      }
    });
    const k=(t*.68)%1;
    c.globalAlpha=1-k;oval(x,y,38*S+k*80,38*S+k*80,'#00000000',aqua,2);c.globalAlpha=1
  }else{
    let sweep=t*.24%1*W;
    line([sweep,top,sweep,H],aqua,2)
  }
  c.restore();
  const cy=top+Math.min(31,h*.09);
  line([0,top,W,top],aqua,2);
  box(W/2-106,cy-14,212,28,12,'#03232c',aqua,1);
  label(L('◉  СОНАР   /   ')+fmt(depths[b])+L(' м'),W/2,cy+5,14,aqua)
}
function sonarEcho(w,x,y){
  const r=28*S;
  oval(x,y,r+5,r+5,'#052327',gold,2);
  c.save();c.globalAlpha=.77;
  salvage(w,x,y,.53*S);
  c.restore();
  for(let i=0;i<4;i++)at(x,y,1,i*pi/2,()=>line([r-7,r+6,r+6,r+6,r+6,r-7],gold,2.4));
  const short=H<490;
  const text=(short?'':giants[w]+'  •  ')+fmt(wreckDepth(w))+L(' м');
  c.font='bold 13px Arial';
  const width=Math.ceil(c.measureText(text).width)+19;
  const cx=clamp(x,10+width/2,W-10-width/2),cy=Math.min(H-75,y+r+18);
  box(cx-width/2,cy-10,width,21,6,'#ffd56e',ink,2);
  c.fillStyle=ink;c.textAlign='center';c.fillText(text,cx,cy+5)
}
