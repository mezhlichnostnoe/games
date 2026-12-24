'use strict';
const $=id=>document.getElementById(id), canvas=$('sea'),pi=Math.PI, sin=Math.sin,cos=Math.cos,TAU=2*pi;
let c=canvas.getContext('2d'),W,H,S,Y,D,sky;
function fill(color){c.fillStyle=color;c.fill()}
function stroke(color,w=2){c.strokeStyle=color;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.stroke()}
function path(a){c.beginPath();for(let i=0;i<a.length;i+=2)c.lineTo(a[i],a[i+1])}
function poly(a,f,l,w){path(a);c.closePath();fill(f);if(l)stroke(l,w)}
function line(a,f,w){path(a);stroke(f,w)}
function oval(x,y,r,h,f,l,w){c.beginPath();c.ellipse(x,y,r,h,0,0,TAU);fill(f);if(l)stroke(l,w)}
function box(x,y,w,h,r,f,l,b){
  c.beginPath();
  if(!r)c.rect(x,y,w,h);
  else if(c.roundRect)c.roundRect(x,y,w,h,r);
  else{
    r=Math.min(r,w/2,h/2);c.moveTo(x+r,y);
    c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);
    c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()
  }
  fill(f);if(l)stroke(l,b)
}
function at(x,y,s,a,fn){c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);fn();c.restore()}
function grad(y,h,...colors){let g=c.createLinearGradient(0,y,0,y+h);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function label(t,x,y,size,color='#fff'){c.font='900 '+size+'px Arial';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#03233e';c.strokeText(t,x,y);c.fillStyle=color;c.fillText(t,x,y)}
const ink='#07263d',cream='#fff4c9',red='#f45233',gold='#ffbb28',aqua='#60f4f2',iron='#7996ac';
function cog(x,y,r){at(x,y,r/16,0,()=>{for(let i=0;i<8;i++){c.rotate(pi/4);box(-3,-17,6,9,1,iron,ink)}oval(0,0,13,13,iron,ink);oval(0,0,6,6,ink,'#c7e1ef')})}
function horseshoe(){
  box(-6,-19,12,12,5,grad(-19,12,'#ceeaf5',iron,'#325570'),ink,2.4);
  box(-16,-12,32,19,4,grad(-12,19,'#ffb35b','#ff4125','#a50d34'),ink,2.7);
  box(-16,1,32,7,2,grad(1,7,'#ffffff','#fff3bd','#f2a64b'),ink,2);
  line([-11,-8,3,-8],'#fff4d7',1.8);
  line([7,-8,9,-8],'#fff1c6',1.5);
}
function treasure(){
  box(-18,-14,36,28,5,grad(-14,28,'#fd9743','#bf4320','#702338'),ink,2.8);
  box(-16,-12,32,6,2,grad(-12,6,'#ffbc5c','#dd5225'));
  for(const y of [5,10])line([-15,y,15,y],'#742638',1);
  box(-18,-5,36,5,1,grad(-5,5,'#fff797',gold,'#f77a11'),ink,1.8);
  for(const x of [-14,9]){
    box(x,-14,5,28,1.4,grad(-14,28,'#fff889','#ffaf12','#ffce46','#ea6a10'),'#672830',.85);
    line([x+1,-11,x+1,-8],cream,1);
    for(const y of [-2.5,10])oval(x+2.5,y,1,1,'#9b4218')
  }
  box(-5,-6,10,11,2,grad(-6,11,'#fffead','#ffcd38','#ff881e'),ink,1.8);
  oval(0,-2,1.8,1.8,ink);poly([0,-3,-1.7,2,1.7,2],ink);
  line([-6,-11,2,-11],'#ffe995',1.3)
}
function item(n,x,y,s,a=0){at(x,y,s,a,()=>{
let f=[iron,'#eb7044','#26c3b4','#ad9cff',gold,red][n%6];
if(n>=36&&n%12===5){oceanRelic(n);return}
switch(specials[n]?n:n%12){
case 16:box(-19,-13,38,26,3,'#da571f',ink,3);for(let i=-14;i<17;i+=7)line([i,-10,i,10],'#ffb346',3);box(-5,-4,10,8,1,cream);break;
case 17:for(let i of [-10,10])oval(i,-6,8,8,ink,gold,4);box(-4,0,8,14,2,gold,ink);box(-12,10,24,7,2,iron,ink);box(-12,-16,24,21,9,gold,ink);line([-11,-14,11,-14],cream,4);label('★',0,0,12);break;
case 22:oval(0,0,17,17,gold,ink,3);oval(0,0,13,13,'#244366');poly([6,-12,4,3,-4,-3],red);poly([-6,12,4,3,-4,-3],cream);break;
case 23:line([-14,-10,-14,0,14,0,14,-10],iron,4);for(let i of [-14,14])line([i-7,-11,i+7,-11],gold,4);box(-10,-5,20,16,5,cream,ink);oval(0,4,5,5,ink,aqua);break;
case 28:poly([-18,-5,-9,-14,9,-14,18,-5,0,17],aqua,ink,3);poly([-18,-5,18,-5,0,17],'#2881d7');poly([-8,-5,0,17,8,-5],'#54d4ff');poly([-8,-5,0,-13,8,-5],cream);break;
case 29:line([-10,16,8,-12],ink,7);line([-10,16,8,-12],gold,4);line([-3,-17,-5,-6,7,2,16,-6],gold,5);oval(1,-2,4,4,aqua,ink);break;
case 34:oval(0,-11,6,6,ink,gold,4);poly([-14,0,0,-10,14,0,8,15,-8,15],gold,ink,3);oval(0,4,7,8,'#ce45ff',cream);break;
case 35:box(-11,-17,22,34,10,'#604791',ink,3);box(-7,-12,14,21,7,aqua);line([-10,10,10,10],gold,4);line([-2,-7,-2,-2],cream,3);break;
case 0:cog(0,0,18);break;
case 1:box(-12,-16,24,32,5,f,ink);box(-12,-7,24,14,1,cream);line([-11,-13,11,-13],iron,4);line([-11,13,11,13],iron,4);poly([-2,-6,-6,1,0,1,-1,6,6,-1,1,-1],red);break;
case 2:box(-11,-18,22,36,4,ink,iron);box(-8,-14,16,25,2,grad(-14,25,aqua,'#3673c0'));line([-3,-13,4,-5,0,0,7,6],cream,1);oval(0,14,2,2,iron);break;
case 3:oval(-7,-8,9,9,iron,ink,3);oval(-7,-8,4,4,ink);line([-5,-5,12,13,17,8,13,5,9,9],ink,8);line([-5,-5,12,13,17,8,13,5,9,9],gold,4);break;
case 4:treasure();break;
case 5:poly([-13,11,-18,-11,-7,-4,0,-16,8,-4,18,-11,13,11],gold,ink,3);box(-14,7,28,7,2,'#ffe76e',ink);oval(0,0,4,5,red,cream);break;
case 6:line([0,-10,0,14,-13,6,-15,1],ink,8);line([0,14,13,6,15,1],ink,8);line([0,-10,0,14,-13,6,-15,1],iron,5);line([0,14,13,6,15,1],iron,5);line([-9,-5,9,-5],iron,4);oval(0,-14,5,5,ink,iron,3);break;
case 7:box(-17,-11,34,25,4,red,ink);box(-13,-7,26,6,1,cream);line([-10,-11,4,-20],iron,3);for(let i of [-9,7])oval(i,6,5,5,ink,iron);break;
case 8:box(-9,-17,18,31,5,f,ink);box(-14,-7,28,22,5,'#45627c',ink,3);oval(0,4,9,9,ink,cream,3);oval(-2,1,3,3,aqua);break;
case 9:box(-17,-15,34,30,4,'#596c90',ink,3);box(-13,-11,26,22,3,'#354362',iron);oval(-3,0,7,7,iron,ink);line([-3,0,-3,-5],cream);line([6,-4,6,5],gold,3);break;
case 10:oval(0,1,16,16,gold,ink,3);oval(0,1,12,12,cream,'#ce781b');line([0,-7,0,1,7,4],ink,3);box(-4,-19,8,5,1,gold,ink);break;
case 11:box(-16,-11,32,23,5,'#ef6a35',ink,3);box(-12,-7,24,10,3,ink);for(let i of [-6,6])oval(i,-2,3,3,aqua);line([0,-11,0,-17],iron,3);oval(0,-18,3,3,gold);line([-6,7,6,7],cream,2)
}
if(n>=12){oval(12,10,7,7,n>23?'#dc5cde':'#50cbee',ink);label('★',12,13,9)}
})}
function icon(n,w=64){let old=c,el=document.createElement('canvas');el.width=el.height=144;c=el.getContext('2d');item(n,72,72,3);c=old;return '<img width="'+w+'" height="'+w+'" src="'+el.toDataURL()+'">'}
let stageX=0,stageY=0;
function resize(){
const rect=$('stage').getBoundingClientRect();
stageX=rect.left;stageY=rect.top;
W=Math.max(1,rect.width);H=Math.max(1,rect.height);D=Math.min(2,devicePixelRatio);S=Math.max(.25,Math.min(W/370,H/490,1.65));Y=Math.max(102,H*.317);
canvas.width=W*D;canvas.height=H*D;c.setTransform(D,0,0,D,0,0);background()
}
function background(){
let old=c;sky=document.createElement('canvas');sky.width=canvas.width;sky.height=canvas.height;c=sky.getContext('2d');c.scale(D,D);
let z=save.zone,r=731+z,rand=()=>((r=r*16807%2147483647)/2147483647);
box(0,0,W,Y+3,0,grad(0,Y,...(z>=3?chart(z).slice(7,9):[['#4ebbee','#ffe7ac'],['#9572d5','#ffae79'],['#182150','#3ea7c1']][z])));
for(let i=4;i>=0;i--)oval(.72*W,Y*.59,S*(27+i*10),S*(27+i*10),i?'#fff5b627':cream);
for(let i=0;i<18;i++)at(rand()*W,rand()*Y*.68,S*(.45+rand()),0,()=>{
if(z===2){oval(0,0,1,1,cream);return}
box(-34,0,75,5,3,'#fff9e898');oval(-6,0,16,8,'#fff9e898');oval(10,0,15,5,'#fff9e898')});
for(let j=0;j<3;j++){
let a=[-10,Y+1];for(let x=-10;x<W+50;x+=17*S)a.push(x,Y-(10+rand()*11+(18-j*5)*(1+sin(x*.018+j*8)))*S);
poly([...a,W+50,Y+1],['#798fba80','#527c9eb5','#245570'][j])}
if(z===0)at(.14*W,Y,S*.86,0,()=>{
poly([-100,0,-40,-18,5,-25,54,-7,80,0],'#14465c');
poly([-16,-17,-9,-75,9,-75,16,-17],cream,ink);poly([-13,-38,-11,-55,11,-55,13,-38],red);
box(-10,-90,20,16,2,gold,ink);box(-15,-76,30,5,2,ink);poly([-15,-90,0,-102,15,-90],red,ink);
box(-3,-65,6,8,2,ink);box(-4,-31,8,12,2,ink)
});
if(z===1)for(let k=0;k<3;k++)at([.12,.29,.88][k]*W,Y,S*(k===0?1:.7),0,()=>{
  line([-14,0,0,-94,15,0,-9,-38,8,-38,-14,0],'#253457',5);
  line([-28,-60,0,-87,64,-60,-28,-60],'#253457',4);
  line([52,-60,52,-30],'#253457');box(37,-34,30,15,1,'#a14940','#253457');
  for(let i=0;i<4;i++)box(-45+i*28,-11,28,12,1,['#324561','#cd6542'][i%2],ink)
});
if(z===2)for(let i=0;i<7;i++)at(rand()*W,Y,S*(.45+rand()*.7),0,()=>{
  poly([-64,0,-24,-48,0,-72,32,-32,45,0],'#739beb');poly([0,-72,-24,-48,-32,-10,5,-36,23,-25],'#d9faff');poly([0,-72,32,-32,45,0,8,-10],'#445fac')
});
if(z===0)for(let i=0;i<24;i++){let x=W*(.81+rand()*.21),h=(15+rand()*44)*S;poly([x-10*S,Y,x,Y-h,x+10*S,Y],'#123f54')}
if(z>=3)horizon(z,rand);
box(0,Y,W,H-Y,0,grad(Y,H-Y,...(z>=3?[chart(z)[9],chart(z)[10],'#031d35']:[['#36dece','#087fa3','#034162','#031d35'],['#50cca8','#197578','#16415a','#121c35'],['#4fc3ef','#354ba0','#272563','#0d1637']][z])));
for(let i=0;i<14;i++){let x=rand()*W;poly([x,Y,x+rand()*70*S,Y,x-H*.24,H,x-H*.25,H],grad(Y,H-Y,'#b4ffff24','#ffffff00'))}
for(let i=0;i<100;i++){let x=rand()*W,y=Y+rand()**3*60*S;line([x,y,x+rand()*50*S,y],'#ddffff4d',1+rand()*2)}
for(let j=0;j<3;j++)for(let x=-20;x<W+50;x+=20*S){let y=H-(42+(2-j)*24+sin(x*.016+j)*10)*S;
oval(x,y,45*S,24*S,['#125976','#073c59','#062b44'][j]);for(let k=0;k<4;k++){let h=rand()*48*S;poly([x,y,x+(rand()-.5)*36*S,y-h,x+7*S,y],['#156684','#08536b','#0e5960'][j])}}
at(W*.71,H-75*S,S,-.19,()=>{
  poly([-92,-39,77,-39,49,6,-74,6],'#00203980');
  box(-54,-61,56,22,3,'#00203980');
  for(let i=0;i<6;i++)oval(-69+i*21,-26,5,5,'#25728377');
  line([18,-39,23,-119,47,-39],'#0128408c',5);line([9,-91,48,-91],'#0128408c',4)
});
for(let i=0;i<60;i++)oval(rand()*W,H-rand()*62*S,(3+rand()*15)*S,rand()*7*S,'#031d35');
for(let i=0;i<10;i++)at(rand()*W,H-10*S,S*(.6+rand()*.65),0,()=>{
  for(let k=0;k<6;k++){
    let h=18+rand()*70,dx=rand()*50-25;
    c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-28,-26,dx+18,-h*.6,dx,-h);
    c.bezierCurveTo(dx+5,-h*.6,-12,-23,8,2);fill(['#12827c','#136b70','#166478'][k%3])
  }
  const coral=['#eb7256','#f5a751','#ac8fea'][z%3];
  for(let j=0;j<4;j++)at(-14+9*j,0,.4+rand()*.6,j*.3-.45,()=>{
    line([0,2,0,-32,-5,-37,-5,-48],coral,6);line([0,-19,10,-27,10,-36],coral,5)
  });
  oval(0,4,36,13,'#05243a')
});
c=old
}
function boat(x,y){
at(x,y,S,0,()=>{
const tier=save.zone>=3?7:save.cable;
if(tier<2){
  line([-62,-20,-62,-55,24,-55,24,-68],ink,6);
  line([-62,-20,-62,-55,24,-55,24,-68],gold,3);
  poly([-94,-21,6,-21,-8,0,-80,0],tier?'#e25137':grad(-21,21,'#ffca65','#d97b33','#8b4329'),ink,3);
  line([-83,-11,-4,-11],tier?cream:'#84472a',4);
  line([-91,-20,3,-20],cream,2);
  for(const u of [-78,-11])oval(u,-14,2,2,ink);
  line([-62,-55,-62,-68],ink,2.5);
  poly([-62,-68,-82,-62+sin(t*3)*2,-62,-58],red,ink,1.4);
  if(tier)box(-99,-33,17,29,5,ink);
  oval(-44,-36,10,10,'#ffc386',ink);
  box(-56,-50,24,10,4,red,ink);box(-56,-28,23,10,3,gold,ink);
  line([-48,-40,-27,-40],ink,2.4);oval(-48,-34,2,1.4,'#ed7951');
  oval(-39,-37,2,2,ink);oval(24,-68,6,6,gold,ink);return
}
if(tier>=3){
  box(-120,-32,45,28,5,paints[save.paint],ink,3);
  for(let i=0;i<tier-2;i++)box(-110+i*8,-37-i*3,6,23,1,gold,ink);
  if(tier>=4){box(-87,-70,43,20,3,cream,ink);box(-82,-66,32,8,2,'#299fc3',ink)}
  if(tier>=5){line([-113,-28,-72,-100,0,-28],gold,6);line([-120,-51,-20,-51],ink,3)}
  if(tier>=6){oval(-67,-79,19,15,aqua,cream,4);line([-67,-90,-67,-109],iron,4)}
  if(tier===7){box(-125,-20,130,19,9,'#744ece',aqua,3);oval(-110,-37,12,12,ink,aqua,4)}
}
line([-27,-21,17,-74,24,-74,24,-68],ink,10);line([-27,-21,17,-74,24,-74,24,-68],gold,5);
line([-64,-39,-64,-80],ink,3);poly([-64,-79,-90,-74,-64,-68],red);
box(-84,-57,12,34,2,ink);box(-88,-61,20,7,2,red,ink);
box(-72,-48,42,31,5,cream,ink,3);box(-77,-51,53,6,2,red,ink);
for(let i of [-65,-47])box(i,-41,13,13,2,'#2687a7',ink);
poly([-102,-24,8,-24,-8,2,-83,2],paints[save.paint],ink,3);
poly([-95,-13,1,-13,-8,2,-83,2],ink);line([-101,-24,8,-24],cream,4);
for(let i of [-75,-49,-23])oval(i,-18,8,8,ink,iron,3);
oval(-11,-33,10,10,gold,ink,3);oval(-11,-33,4,4,ink);oval(24,-71,5,5,iron,ink);
})
}
