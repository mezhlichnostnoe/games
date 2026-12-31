'use strict'
// Декор собирается пакетами. Танки и снаряды останавливает только геометрия world.blocks.
const PLASTER=SURF.plaster,PLANK=SURF.planks,SHINGLE=SURF.shingle,SHEET=SURF.sheet,BARK=SURF.bark,BRICK=SURF.brick
const GLASS=.9
// ---------- Детали из Blender (art/tank.py → art.js) ----------
// art.js хранит модели сжатыми (art/pack.cjs). Распаковка сразу, без ожидания: работает и из file://
function inflate(s,size){
 let out=new Uint8Array(size),o=0,p=0,hold=0,have=0
 const bits=n=>{while(have<n){hold|=s[p++]<<have;have+=8}let v=hold&(1<<n)-1;hold>>>=n;have-=n;return v}
 // Таблица на 15 бит: символ и длина кода одним обращением
 const table=len=>{
  let max=0;for(let l of len)if(l>max)max=l
  let t=new Uint16Array(1<<max),code=0
  for(let l=1;l<=max;l++){for(let i=0;i<len.length;i++)if(len[i]===l){let r=0;for(let k=0;k<l;k++)r|=(code>>k&1)<<l-1-k;for(;r<1<<max;r+=1<<l)t[r]=i<<4|l;code++}code<<=1}
  return {t,max}
 }
 const sym=h=>{while(have<h.max&&p<s.length){hold|=s[p++]<<have;have+=8}let e=h.t[hold&(1<<h.max)-1],l=e&15;hold>>>=l;have-=l;return e>>4}
 const LB=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],LX=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0]
 const DB=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577]
 for(let last=0;!last;){
  last=bits(1);let type=bits(2)
  if(!type){p-=have>>3;hold=have=0;let n=s[p]|s[p+1]<<8;p+=4;out.set(s.subarray(p,p+n),o);o+=n;p+=n;continue}
  let L,D
  if(type===1){let a=new Uint8Array(288).fill(8);a.fill(9,144,256);a.fill(7,256,280);L=table(a);D=table(new Uint8Array(30).fill(5))}
  else{
   let nl=bits(5)+257,nd=bits(5)+1,nc=bits(4)+4,c=new Uint8Array(19),a=new Uint8Array(nl+nd);for(let i=0;i<nc;i++)c[[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15][i]]=bits(3)
   let h=table(c);for(let i=0;i<nl+nd;){let v=sym(h);if(v<16)a[i++]=v;else{let q=v===16?a[i-1]:0,n=v===16?3+bits(2):v===17?3+bits(3):11+bits(7);while(n--)a[i++]=q}}
   L=table(a.subarray(0,nl));D=table(a.subarray(nl))
  }
  for(let v;(v=sym(L))!==256;){
   if(v<256){out[o++]=v;continue}
   let n=LB[v-257]+bits(LX[v-257]),d=sym(D),b=DB[d]+bits(d<4?0:(d>>1)-1);for(;n--;o++)out[o]=out[o-b]
  }
 }
 return out
}
// Поверхность собрана обходом: новая грань приклеивается к краю готового куска, из файла идут только поправки к предсказанию. Те же шаги делает art/pack.cjs, сверяет их qa/unpack.cjs
// Потоки разворачиваются по шагу на каждый, между шагами меню успевает нарисоваться. Модели потом по одной, когда понадобятся: part
function* unpackArt(){
 const raw=new Uint8Array(ART_SIZE),planes=[];let V=0,I=0
 for(let i=0;i<ART_PLANES.length;i++){const t=atob(ART_DATA[i]),s=new Uint8Array(t.length);for(let k=0;k<t.length;k++)s[k]=t.charCodeAt(k);planes.push(inflate(s,ART_PLANES[i]));yield}
 const [acts,known,ref0,ref1,angle,deep,x0,x1,y0,y1,z0,z1,role,surf,nu,nv,wear,red,green,blue,shade]=planes
 for(const m of Object.values(ART_INDEX))for(const p of Object.values(m.parts)){V=max(V,p.v);I=max(I,p.i)}
 const ints=n=>new Int32Array(n),un=v=>v>>1^-(v&1)
 const X=ints(V),Y=ints(V),Z=ints(V),head=ints(V),link=ints(V),own=ints(V),U=new Int8Array(V),W=new Int8Array(V),rub=new Uint8Array(V),dim=new Uint8Array(V) // места и углы текущей части
 const A=ints(I+8),B=ints(I+8),C=ints(I+8),D=ints(I+8),O=ints(I+8),next=ints(I+8),prev=ints(I+8) // край куска: места концов A и B, их углы C и D, место напротив O
 // Все нормали, какие бывают, посчитаны заранее: таблица дешевле корня на каждый угол
 const balls=M=>{const t=new Int8Array((2*M+1)**2*3);for(let u=-M,i=0;u<=M;u++)for(let v=-M;v<=M;v++,i+=3){let x=u/M,y=v/M;const z=1-abs(x)-abs(y);if(z<0){const c=(1-abs(y))*(x<0?-1:1);y=(1-abs(x))*(y<0?-1:1);x=c}const k=127/sqrt(x*x+y*y+z*z);t[i]=round(x*k);t[i+1]=round(y*k);t[i+2]=round(z*k)}return t}
 const smooth=balls(127),plain=balls(63);let ball=plain
 let ra=0,rk=0,rr=0,rc=0,rd=0,rp=0,rw=0,np=0,nw=0,ne=0,fx=0,fy=0,fz=0,ou=0,ov=0,M=63,b8,n8,w16
 const place=(x,y,z)=>{X[np]=x+un(x0[rp]|x1[rp]<<8)<<16>>16;Y[np]=y+un(y0[rp]|y1[rp]<<8)<<16>>16;Z[np]=z+un(z0[rp]|z1[rp]<<8)<<16>>16;rp++;head[np]=-1;return np++}
 const refer=()=>{const d=ref0[rr]|ref1[rr]<<8;rr++;return np-1-d}
 const octa=(x,y,z)=>{const k=1/(abs(x)+abs(y)+abs(z)||1);let a=x*k,b=y*k;if(z<0){const c=(1-abs(b))*(a<0?-1:1);b=(1-abs(a))*(b<0?-1:1);a=c}ou=round(a*M);ov=round(b*M)}
 const flat=(a,b,c)=>{const x=X[b]-X[a],y=Y[b]-Y[a],z=Z[b]-Z[a],u=X[c]-X[a],v=Y[c]-Y[a],w=Z[c]-Z[a],i=y*w-z*v,j=z*u-x*w,k=x*v-y*u,l=127/(sqrt(i*i+j*j+k*k)||1);fx=i*l;fy=j*l;fz=k*l}
 // Нормаль на гладком месте: вдоль ребра одна и та же, значит плоскость или шаг цилиндра, иначе как у того конца, к которому ведёт образующая
 function guess(i,j,s){
  const a=i*16+8,b=j*16+8,x=n8[a],y=n8[a+1],z=n8[a+2],p=x-n8[b],q=y-n8[b+1],r=z-n8[b+2]
  if(abs(p)+abs(q)+abs(r)<4){
   if(abs(x-fx)+abs(y-fy)+abs(z-fz)<4){ou=U[i];ov=W[i];return}
   const k=2*(x*fx+y*fy+z*fz)/16129;return octa(k*fx-x,k*fy-y,k*fz-z)
  }
  const e=own[i],f=own[j],w=abs((X[s]-X[e])*p+(Y[s]-Y[e])*q+(Z[s]-Z[e])*r)<abs((X[s]-X[f])*p+(Y[s]-Y[f])*q+(Z[s]-Z[f])*r)?i:j;ou=U[w];ov=W[w]
 }
 // Новый угол на месте s. near: у кого взять свойства, by: откуда нормаль (0 соседи i и j, 1 грань, 2 угол j)
 function wedge(s,near,by,i,j){
  const w=nw++,b=w*16,q=near*16,on=near>=0;own[w]=s;link[w]=head[s];head[s]=w
  if(by===1)octa(fx,fy,fz);else if(by){ou=U[j];ov=W[j]}else guess(i,j,s)
  U[w]=ou+un(nu[rw]);W[w]=ov+un(nv[rw])
  const k=((U[w]+M)*(2*M+1)+W[w]+M)*3,d=red[rw]
  w16[w*8]=X[s];w16[w*8+1]=Y[s];w16[w*8+2]=Z[s];n8[b+8]=ball[k];n8[b+9]=ball[k+1];n8[b+10]=ball[k+2]
  b8[b+6]=role[rw]+(on?b8[q+6]:0);b8[b+7]=surf[rw]+(on?b8[q+7]:0);b8[b+12]=d+(on?b8[q+12]:0);b8[b+13]=green[rw]+d+(on?b8[q+13]:0);b8[b+14]=blue[rw]+d+(on?b8[q+14]:0)
  rub[w]=wear[rw]+(on?rub[near]:0);dim[w]=un(shade[rw])+(on?dim[near]:0);b8[b+11]=min(255,rub[w]*8);b8[b+15]=min(252,dim[w]*8);rw++;return w
 }
 const listed=s=>{let k=deep[rd++],w=head[s];while(k--)w=link[w];return w} // угол по списку на этом месте
 const edge=(a,b,c,d,o)=>{A[ne]=a;B[ne]=b;C[ne]=c;D[ne]=d;O[ne]=o;return ne++},tie=(x,y)=>{next[x]=y;prev[y]=x}
 function zip(x){ // встречные соседи на краю склеиваются сами
  for(;;){
   const y=next[x];if(y===x)return x
   if(A[x]===B[y]&&B[x]===A[y]){const l=prev[x],r=next[y];if(l===y)return -1;tie(l,r);x=l;continue}
   const w=prev[x];if(A[w]===B[x]&&B[w]===A[x]){const l=prev[w],r=next[x];if(l===x)return -1;tie(l,r);x=l;continue}
   return x
  }
 }
 function part({v,i:count,at,wide,fine,s:from}){
  [ra,rk,rr,rc,rd,rp,rw]=from;M=fine?127:63;ball=fine?smooth:plain;b8=raw.subarray(at,at+v*16);n8=new Int8Array(raw.buffer,at,v*16);w16=new Int16Array(raw.buffer,at,v*8);const N=new(wide?Uint32Array:Uint16Array)(raw.buffer,at+v*16,count)
  let g=-1,q=0,began=-1,bx=0,by=0,bz=0,hold=0,have=0;np=nw=ne=0
  while(q<count){
   if(!have){hold=acts[ra++];have=3}
   const act=hold%6;hold=hold/6|0;have--
   if(act===5){ // новый кусок: первая грань
    const old=known[rk++],a=old&1?refer():place(bx,by,bz);bx=X[a];by=Y[a];bz=Z[a]
    const b=old&2?refer():place(bx,by,bz),c=old&4?refer():place(X[b],Y[b],Z[b]),k=old?angle[rc++]:21;flat(a,b,c)
    const x=(k&3)===1?wedge(a,began,1,0,0):listed(a),y=(k>>2&3)===1?wedge(b,x,1,0,0):listed(b),w=(k>>4&3)===1?wedge(c,y,1,0,0):listed(c);began=x
    N[q++]=x;N[q++]=y;N[q++]=w;const e=edge(a,b,x,y,c),f=edge(b,c,y,w,a),d=edge(c,a,w,x,b);tie(e,f);tie(f,d);tie(d,e);g=e;continue
   }
   const f=next[g],d=prev[g];if(act===4){tie(d,f);g=zip(f);continue} // дальше этого ребра ничего нет
   const a=A[g],b=B[g],o=O[g],s=act===0?place(X[a]+X[b]-X[o],Y[a]+Y[b]-Y[o],Z[a]+Z[b]-Z[o]):act===1?B[f]:act===2?A[d]:refer()
   const k=angle[rc++],ka=k&3,kb=k>>2&3,ks=act?k>>4&3:1;if(ka===1||kb===1||ks===1)flat(b,a,s) // нормаль грани нужна только новым углам
   const x=ka===0?C[g]:ka===1?wedge(a,C[g],1,0,0):ka===2?D[d]:listed(a),y=kb===0?D[g]:kb===1?wedge(b,D[g],1,0,0):kb===2?C[f]:listed(b)
   const w=ks===1?wedge(s,y,ka===1||kb===1?2:0,x,y):ks===0?act===1?D[f]:C[d]:listed(s)
   N[q++]=y;N[q++]=x;N[q++]=w
   if(act===1){const e=edge(a,s,x,w,b),r=next[f];if(d===f)tie(e,e);else{tie(d,e);tie(e,r)}g=zip(e)}
   else if(act===2){const e=edge(s,b,w,y,a),l=prev[d];if(f===d)tie(e,e);else{tie(l,e);tie(e,f)}g=zip(e)}
   else{const e=edge(a,s,x,w,b),h=edge(s,b,w,y,a);tie(e,h);if(d===g)tie(h,e);else{tie(d,e);tie(h,f)}g=act?zip(h):h}
  }
 }
 return {raw,part}
}
const Art=(()=>{
 let art=null,work=null,cache={}
 const ready=new Set(),step=()=>{work??=unpackArt();const q=work.next();if(q.done){art=q.value;work=null}}
 function* open(){while(!art){step();yield}} // то же, что в bytes, но порциями
 const bytes=list=>{while(!art)step();for(const p of list)if(!ready.has(p)){ready.add(p);art.part(p)}return art.raw.buffer}
 // Чего ещё не видели, разворачиваем, пока игрок в меню. Подробные ступени в лёгком режиме не нужны
 function* rest(){for(const {parts} of Object.values(ART_INDEX))for(const k in parts)if(!ready.has(parts[k])&&(quality||k.includes('~')||!parts[k+'~'])){bytes([parts[k]]);yield}}
 // Несколько частей одной модели сливаются в одну геометрию и делятся между всеми машинами
 function geo(model,names){
  let M=ART_INDEX[model],list=names.filter(n=>M.parts[n]),key=model+':'+list.join()
  if(cache[key])return cache[key]
  let B=bytes(list.map(k=>M.parts[k])),n=0,m=0;for(let k of list){n+=M.parts[k].v;m+=M.parts[k].i}
  let P=new Float32Array(n*3),N=new Int8Array(n*4),C=new Uint8Array(n*4),D=new Uint8Array(n*4),I=n>65535?new Uint32Array(m):new Uint16Array(m),o=0,q=0
  for(let k of list){
   let {v,i,at,wide,scale}=M.parts[k],s16=new Int16Array(B,at,v*8),u=new Uint8Array(B,at,v*16),ib=wide?new Uint32Array(B,at+v*16,i):new Uint16Array(B,at+v*16,i)
   for(let j=0;j<v;j++){
    let a=(o+j)*4,b=j*16;for(let z=0;z<3;z++){P[(o+j)*3+z]=s16[j*8+z]/scale;N[a+z]=u[b+8+z];C[a+z]=u[b+12+z]}
    C[a+3]=255;D[a]=u[b+6];D[a+1]=u[b+7];D[a+2]=u[b+11];D[a+3]=max(2,u[b+15])
   }
   for(let j=0;j<i;j++)I[q+j]=ib[j]+o;o+=v;q+=i
  }
  let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,4,true));g.setAttribute('color',new T.BufferAttribute(C,4,true));g.setAttribute('aData',new T.BufferAttribute(D,4));g.setIndex(new T.BufferAttribute(I,1))
  if(list[0].startsWith('leaf')){ // листва: в цвете лежат координаты текстуры, в прозрачности затенение
   let U=new Float32Array(n*2),S=new Uint8Array(n);for(let j=0;j<n;j++){U[j*2]=C[j*4]/255;U[j*2+1]=C[j*4+1]/255;S[j]=D[j*4+3]}
   g.deleteAttribute('color');g.deleteAttribute('aData');g.setAttribute('uv',new T.BufferAttribute(U,2));g.setAttribute('aShade',new T.BufferAttribute(S,1,true))
  }
  g.userData.shared=true;return cache[key]=g
 }
 // Склейка готовых частей в одну геометрию: [[геометрия, матрица], …]. Вдали это один вызов отрисовки вместо семи
 function join(list){
  let n=0,m=0,o=0,q=0;for(let [g] of list){n+=g.attributes.position.count;m+=g.index.count}
  let P=new Float32Array(n*3),N=new Int8Array(n*4),C=new Uint8Array(n*4),D=new Uint8Array(n*4),I=n>65535?new Uint32Array(m):new Uint16Array(m)
  for(let [g,M] of list){
   let a=g.attributes,k=a.position.count,p=a.position.array,r=a.normal.array,e=M.elements,ib=g.index.array
   for(let j=0;j<k;j++){
    let x=p[j*3],y=p[j*3+1],z=p[j*3+2],u=r[j*4],v=r[j*4+1],w=r[j*4+2],A=e[0]*u+e[4]*v+e[8]*w,B=e[1]*u+e[5]*v+e[9]*w,F=e[2]*u+e[6]*v+e[10]*w,s=127/(hypot(A,B,F)||1),i=o+j
    for(let c=0;c<3;c++)P[i*3+c]=e[c]*x+e[4+c]*y+e[8+c]*z+e[12+c]
    N[i*4]=A*s;N[i*4+1]=B*s;N[i*4+2]=F*s
   }
   C.set(a.color.array,o*4);D.set(a.aData.array,o*4);for(let j=0;j<ib.length;j++)I[q+j]=ib[j]+o;o+=k;q+=ib.length
  }
  let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,4,true));g.setAttribute('color',new T.BufferAttribute(C,4,true));g.setAttribute('aData',new T.BufferAttribute(D,4));g.setIndex(new T.BufferAttribute(I,1));return g
 }
 return {open,rest,geo,join,meta:m=>ART_INDEX[m].meta}
})()
// ---------- Рощи и дома: рядом подробная модель, дальше упрощённая, у горизонта самая простая, за спиной ничего ----------
let flocks=[]
class Flock{
 // near/far/last: списки [часть модели или готовая геометрия, материал]; extra: имена дополнительных цветов на экземпляр. tall: примета места, видна издали и в лёгком режиме
 // range: докуда подробно, limit: дальше этой границы мелочь не рисуется. Без last у горизонта остаётся far
 constructor(model,near,far,range,extra=[],limit=1e4,last=null){Object.assign(this,{model,near,far,last,range,extra,limit,items:[],dirty:true});flocks.push(this)}
 add(x,z,r,mat,color,ex){let i={x,z,r,mat,cur:mat,color:new T.Color(color),ex,hidden:false,flock:this};this.items.push(i);return i}
 // Сетка ступени k. Подробной ступени в лёгком режиме не видно никогда (update), поэтому на её месте та же, что дальше: телефону втрое меньше памяти
 form(k,j,E){
  const name=[this.thin?this.far:this.near,this.far,this.last][k][j][0];let g=name.isBufferGeometry?name:Art.geo(this.model,name)
  if(E.length){let q=new T.BufferGeometry();q.index=g.index;Object.assign(q.attributes,g.attributes);E.forEach((e,i)=>q.setAttribute(this.extra[i],e));g=q}
  return g
 }
 fill(){ // качество подняли посреди игры
  if(!this.thin)return;this.thin=false;const l=this.levels[0];l.ms.forEach((m,j)=>{const old=m.geometry;m.geometry=this.form(0,j,l.E);if(l.E.length)old.dispose()});this.dirty=true
 }
 build(scene){
  this.thin=!quality&&!this.lite;let n=max(1,this.items.length);this.levels=[this.near,this.far,...this.last?[this.last]:[]].map((parts,far)=>{
   let M=new T.InstancedBufferAttribute(new Float32Array(n*16),16),C=new T.InstancedBufferAttribute(new Float32Array(n*3),3),E=this.extra.map(()=>new T.InstancedBufferAttribute(new Float32Array(n*4),4))
   for(let a of [M,C,...E])a.setUsage(T.DynamicDrawUsage)
   let ms=parts.map(([,mat],j)=>{
    let m=new T.InstancedMesh(this.form(far,j,E),mat,1);m.instanceMatrix=M;m.instanceColor=C;m.count=0;m.frustumCulled=false;m.castShadow=!far;m.receiveShadow=true;scene.add(m);return m
   })
   return {M,C,E,ms,n:0}
  })
 }
 update(px,pz,fx,fz,near,mid,far){
  let L=this.levels,n2=near*near,m2=L[2]?mid*mid:1e12,f2=this.tall?518400:min(far,this.limit*(quality?1:.62))**2;for(let l of L)l.n=0
  for(let i of this.items){
   if(i.hidden)continue
   let dx=i.x-px,dz=i.z-pz,d=dx*dx+dz*dz;if(d>f2)continue
   if(d>4900){let t=dx*fx+dz*fz;if(t<0||abs(dx*fz-dz*fx)>t*1.2+i.r+8)continue}
   let l=L[d<n2?0:d<m2?1:2],k=l.n++;i.cur.toArray(l.M.array,k*16);i.color.toArray(l.C.array,k*3)
   if(i.ex)for(let e=0;e<i.ex.length;e++)l.E[e].array.set(i.ex[e],k*4)
  }
  for(let l of L){for(let m of l.ms){m.count=l.n;m.visible=l.n>0}for(let q of [l.M,l.C,...l.E]){q.clearUpdateRanges();q.addUpdateRange(0,max(1,l.n)*q.itemSize);q.needsUpdate=true}}
  this.dirty=false
 }
}
let flockView=[1e9,0,0,0]
function updateFlocks(cam,yaw,zoom){
 let p=cam.position,v=flockView,moved=abs(p.x-v[0])+abs(p.z-v[1])>1.5||abs(wrap(yaw-v[2]))>.03||zoom!==v[3]
 if(!moved&&!flocks.some(f=>f.dirty))return
 // Мельница и флаги меняются каждый кадр: пересчитываем только их, остальное ждёт, пока сдвинется камера
 if(moved)flockView=[p.x,p.z,yaw,zoom]
 for(let f of flocks)if(moved||f.dirty)f.update(p.x,p.z,sin(yaw),-cos(yaw),quality?f.range*(zoom?2.1:1)*[.45,.7,1][tier-1]:f.lite||0,(quality?[130,170,220][tier-1]:90)*(zoom?2.1:1),quality?720:340)
}
const shapes={box:new T.BoxGeometry()}
const artMat=Gfx.surfaceMaterial({art:true}),leafy=Gfx.leafMaterial(0),needles=Gfx.leafMaterial(1)
const tmp=new T.Object3D(),paint=new T.Color()
let bushes
const thicket={set:new Set(),key:(x,z)=>floor((x+780)/3)*600+floor((z+780)/3),put(x,z){for(const a of [-1.4,1.4])for(const b of [-1.4,1.4])this.set.add(this.key(x+a,z+b))},at(x,z){return this.set.has(this.key(x,z))}} // где кусты и камыш: там шуршит под гусеницами
function bush(c,x,y,z,w,h,ry){thicket.put(x,z);tmp.position.set(x,y,z);tmp.scale.set(w,h,w);tmp.rotation.set(0,ry,0);tmp.updateMatrix();bushes.add(x,z,2,tmp.matrix.clone(),c)}
// Восемь культур; карта в интерфейсе берёт те же цвета.
const crops=[0x8a7a55,0x686346,0x53503a,0x776a4c,0x5a553f,0x877756,0x4c4035,0x625c45,0x56523c]
const cropTall=[1.55,.55,.9,.35,1.1,1.65,.18,1,.95]
function fieldColor(x,z){return crops[abs(floor((x+700)/84)*79+floor((z+700)/114)*7)%9]}
// Река (world.js, riverLayout): расстояние до оси в точках сетки, 1 м = 3,2 единицы, дальше 80 м всё равно. uLevel −99: карта без реки. uFord: броды, z=1 едут вдоль X
const riverTex=(()=>{let t=new T.DataTexture(new Uint8Array(N*N).fill(255),N,N,T.RedFormat);t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;return t})()
const riverU={uRiv:{value:riverTex},uLevel:{value:-99},uFord:{value:[0,1,2].map(()=>new T.Vector3(1e5,1e5,0))}}
const riverGLSL=`uniform sampler2D uRiv;uniform float uLevel;uniform vec3 uFord[3];
 float rivD(vec2 p){return uLevel<-50.?999.:texture2D(uRiv,(clamp(p,-720.,720.)+723.)/1446.).r*79.6875;}
 // Просёлок к броду: расстояние до его оси, у дальнего конца сходит на нет. vert: да, если он идёт вдоль Z, at: метров вбок от оси и вдоль неё
 float fordD(vec2 p,out bool vert,out vec2 at){float o=99.;vert=true;at=vec2(99.);for(int i=0;i<3;i++){vec2 q=abs(p-uFord[i].xy);if(uFord[i].z>.5)q=q.yx;float w=q.x+smoothstep(30.,62.,q.y)*7.+step(62.,q.y)*99.;if(w<o){o=w;at=q;vert=uFord[i].z<.5;}}return o;}
`
const landGLSL=(()=>{
 let c=new T.Color(),v=h=>{c.set(h);return Gfx.glsl(c)}
 return `uniform sampler2D uNoise;
 vec3 cropC(int i){vec3 a[9]=vec3[9](${crops.map(v).join()});return a[i];}
 float cropH(int i){float a[9]=float[9](${cropTall.map(n=>n.toFixed(2)).join()});return a[i];}
 int cropId(vec2 p){return abs(int(floor((p.x+700.)/84.))*79+int(floor((p.y+700.)/114.))*7)%9;}
 float hubD(vec2 p){return min(min(length(p),min(length(p-vec2(0.,348.)),length(p+vec2(0.,348.)))),min(length(p-vec2(348.,0.)),length(p+vec2(348.,0.))));}
 // Воронки: у каждой клетки 34 м своя (вектор от центра и радиус), примерно в 60% клеток
 vec3 crater(vec2 p){vec2 c=floor(p/34.),h=fract(sin(vec2(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3))))*43758.5453);return vec3(p-(c+.22+.56*h)*34.,step(.40,fract(h.y*9.3))*(1.6+2.6*fract(h.x*7.7)));}
 float roadD(vec2 p){vec2 a=abs(p),b=min(a,abs(a-348.));return min(b.x,b.y);}
 // Круги от капель на воде: два слоя клеток, в каждой капля падает в случайное место и время. Ответ: наклон воды
 vec2 rings(vec2 p,float t){vec2 s=vec2(0.);for(int k=0;k<2;k++){vec2 q=p*(k==0?2.1:2.9)+float(k)*vec2(5.3,2.7),c=floor(q),h=fract(sin(vec2(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3)))+float(k)*3.1)*43758.5453);
  float w=t*1.4+h.x*7.+h.y*3.,a=fract(w);vec2 d=fract(q)-.33-.34*fract(h.yx*vec2(17.3,11.9)+floor(w)*vec2(.37,.61));float l=length(d),r=a*.32;s+=d/max(l,.01)*sin((l-r)*52.)*smoothstep(.13,0.,abs(l-r))*(1.-a);}return s;}
 `
})()
// Высота земли в точке, как в сетке земли (клетка 6 м, два треугольника)
const heightGLSL=`uniform highp sampler2D uH;
 float gy(vec2 p){vec2 q=clamp((p+720.)/6.,vec2(0.),vec2(239.99));ivec2 i=ivec2(floor(q));vec2 f=fract(q);
  float a=texelFetch(uH,i,0).r,b=texelFetch(uH,i+ivec2(1,0),0).r,c=texelFetch(uH,i+ivec2(0,1),0).r,d=texelFetch(uH,i+ivec2(1,1),0).r;
  return f.x+f.y<=1.?a*(1.-f.x-f.y)+b*f.x+c*f.y:d*(f.x+f.y-1.)+b*(1.-f.y)+c*(1.-f.x);}
`
function groundMaterial(){
 let m=new T.MeshStandardMaterial({roughness:1,envMapIntensity:.5})
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,riverU);s.uniforms.uNoise={value:Gfx.noise};s.uniforms.uGravel={value:Gfx.gravel};s.uniforms.uGlint=Gfx.share.glint;s.uniforms.uWind=Gfx.share.wind;s.uniforms.uRain=Gfx.share.rain;s.uniforms.uSnow=Gfx.share.snow;s.uniforms.uZone=Gfx.share.zone;s.uniforms.uTime=Gfx.share.time
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vG;').replace('#include <begin_vertex>','#include <begin_vertex>\nvG=(modelMatrix*vec4(position,1.)).xyz;')
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vG;float gRough,gH,gWet,gPool,gOpen=1.;float gSnow=0.;vec2 gWave=vec2(0.);\n'+landGLSL+riverGLSL+'uniform sampler2D uGravel;uniform float uGlint,uTime,uWind,uRain,uSnow;uniform vec3 uZone;vec4 gG;float gK;vec2 gCr=vec2(0.);\n')
  .replace('#include <color_fragment>',`
   vec2 p=vG.xz;float far=length(vViewPosition),rv=rivD(p),wl=vG.y-uLevel; // rv: метров до оси реки, wl: высота над водой
   vec4 n1=texture2D(uNoise,p*.0063),n2=texture2D(uNoise,p*.047),n3=texture2D(uNoise,p*.31),n4=texture2D(uNoise,p*1.13);
   float near=smoothstep(95.,12.,far);
   vec2 pj=p+(n2.rg-.5)*7.;int id=cropId(pj);vec3 c=cropC(id);
   // Межа между полями
   vec2 cell=abs(fract(vec2((pj.x+700.)/84.,(pj.y+700.)/114.))-.5)*vec2(84.,114.);
   float edge=max(smoothstep(40.2,41.6,cell.x),smoothstep(55.2,56.6,cell.y));
   if(rv<62.)edge=max(edge,smoothstep(50.,36.,rv+(n2.r-.5)*16.)); // у реки луг, не пашня
   // Борозды тают, когда становятся уже трёх точек экрана: иначе пашня вдали заштрихована карандашом
   float rowP=(id%2==0?p.x:p.y)*(id==6?5.2:3.1)+n2.r*1.5,rows=sin(rowP),rowF=1.-smoothstep(.45,2.1,fwidth(rowP));
   float rowK=(id==6?.38:id==0||id==5||id==3?.2:.07)*smoothstep(170.,30.,far)*rowF;
   c*=1.+rows*rowK*(1.-edge);
   vec3 meadow=mix(vec3(.060,.060,.035),vec3(.135,.118,.066),n1.r*.65+n2.g*.45);
   c=mix(c,meadow,edge*.8);
   float hub=hubD(p);c=mix(c,meadow*.92,smoothstep(150.,104.,hub+(n1.g-.5)*46.));
   c*=.66+.38*n1.g+.34*n2.b;c*=mix(1.,.55+.9*n3.r,.3+.5*near);
   float bare=smoothstep(.54,.72,n2.r*.7+n3.g*.35);
   c=mix(c,vec3(.092,.071,.052)*(.6+.8*n3.r),bare*.8);
   gH=n3.r*.8+rows*rowK*.8;gRough=.98;
   gG=mix(texture2D(uGravel,p*.36),texture2D(uGravel,mat2(.8,.6,-.6,.8)*p*.13+.37),.42);gK=.45;c*=.62+.76*gG.a;
   // Дорога: полотно, две пары колей, травяная грива, рваная обочина
   float d=roadD(p);vec2 q=abs(p),b=min(q,abs(q-348.));bool vert=b.x<b.y,ford=false;float tail=1.;
   if(rv<78.){bool fv;vec2 fa;float fd=fordD(p,fv,fa);if(fd<d){d=fd;vert=fv;b=vec2(fa.x);tail=1.-smoothstep(32.,56.,fa.y);ford=true;}}
   float e=d+(n2.r-.5)*3.2+(n3.g-.5)*1.5;
   vec3 dirt=mix(vec3(.080,.061,.045),vec3(.165,.130,.098),n2.g*.6+n3.r*.5)*(.45+1.1*gG.a);
   float along=vert?p.y:p.x,wob=(texture2D(uNoise,vec2(along*.011,.37)).r-.5)*1.1,o=(vert?b.x:b.y);
   float rut=exp(-pow((abs(o-.1*wob)-1.85+wob*.35)*2.3,2.))+.55*exp(-pow((o-3.35+wob)*2.6,2.));rut*=tail;
   // Вода стоит в колее длинными полосами: узор вытянут вдоль дороги, у левой и правой колеи он свой
   vec4 pud=texture2D(uNoise,vec2(along*.0135,(vert?p.x:p.y)*.040+(vert?.13:.71)));
   float trough=rut*(.55+.8*pud.g);rut*=.55+.8*n2.b;
   dirt*=1.-.42*rut;
   float mane=exp(-pow(o*1.7,2.))*smoothstep(.38,.6,n2.r)*smoothstep(8.,20.,max(b.x,b.y));
   dirt=mix(dirt,meadow,mane*.75);
   float road=1.-smoothstep(4.3,5.9,e),verge=(1.-smoothstep(5.,10.,e))*(1.-road);
   if(rv<25.&&!ford){float up=smoothstep(1.5,2.1,wl);road*=up;verge*=up;rut*=up;trough*=up;} // под мостом дороги нет
   c=mix(c,dirt*.95,verge*(.35+.4*n3.r));c=mix(c,dirt,road);
   gH=mix(gH,gG.b*.5+n3.r*.5-rut*1.1,road);gK=mix(gK,1.,max(road,verge*.7));
   // Утоптанная площадь на перекрёстках деревень
   float yard=1.-smoothstep(13.,21.,hub+(n2.r-.5)*12.);c=mix(c,dirt*1.03,yard*.9);
   // Воронка: внутри вода, вокруг выброс земли лучами
   vec3 cw=crater(p);if(rv<23.)cw.z=0.;vec2 cp=cw.xy;float cy=step(.1,cw.z),cd=length(cp)*(1.+(n3.g-.5)*.35)/max(cw.z,.1),ray=.5+.5*sin(atan(cp.y,cp.x)*13.+n2.r*9.);
   float hole=cy*(1.-smoothstep(.55,1.05,cd)),ring=cy*smoothstep(.75,1.05,cd)*(1.-smoothstep(1.2,1.9+1.3*ray,cd));
   c=mix(c,vec3(.040,.033,.028)*(.6+gG.a),hole*.92);c=mix(c,vec3(.062,.050,.040)*(.5+gG.a),min(ring*.95*(.55+n3.r),1.));
   gCr=normalize(cp+vec2(.001))*cy*(smoothstep(.25,.75,cd)*(1.-smoothstep(.85,1.05,cd))*-1.05+smoothstep(1.,1.15,cd)*(1.-smoothstep(1.2,1.9,cd))*.55);
   // Вода: в колеях, на дне воронок и в низинах, на пашне тянется по бороздам. Вокруг тёмная сырая земля
   float level=smoothstep(.986,.998,dot(normalize(vNormal),(viewMatrix*vec4(0.,1.,0.,0.)).xyz)),bog=n2.b*.7+n1.g*.3-rows*rowK*.09-.05*(1.-level)-.032*(1.-uRain),damp=(1.-road)*(1.-uSnow)*smoothstep(.660,.750,bog);
   // Граница воды шириной не меньше пикселя: издали узор мельче пикселя, и колея рвалась на белые плитки, теперь там ровный влажный блеск
   float lane=pud.b*.52+n2.b*.11+trough*.34+n1.r*.12-.05*(1.-uRain),lw=min(fwidth(lane)*1.1,.30);
   float field=max(cy*(1.-smoothstep(.36,.46,cd)),(1.-road)*(.9-.9*uSnow)*smoothstep(.640,.700,textureLod(uNoise,p*.047,4.).b*.7+n1.g*.3-rows*rowK*.09-.05*(1.-level)-.032*(1.-uRain)+.02*(n3.g-.5))*smoothstep(75.,26.,far)),wet=max(road*(1.-.55*uSnow)*smoothstep(.52-lw,.66+lw,lane),field);c*=1.-.42*hole; // лужа в траве: крупная и цельная, издали её закрывает трава
   gRough=mix(.80,.62,road);c*=1.-.45*max(wet,damp*.62);// Берег лужи: сперва земля выравнивается, потом темнеет до зеркала. Иначе склон с глянцем ловит солнце и лужу обводит белый контур
   float fw=min(fwidth(field)*.8,.4);
   gPool=max(road*(1.-.55*uSnow)*smoothstep(.596-lw,.644+lw,lane)*smoothstep(.3,.7,max(trough,hole)),smoothstep(.55-fw,.95+fw,field)*max(hole,1.-road));
   // Низкий взгляд видит в воде не небо, а тёмный берег: в воронке край ямы, в колее её бок, если смотреть поперёк дороги
   {vec3 v=cameraPosition-vG;vec2 f=-v.xz/max(length(v.xz),.1);float tilt=v.y/max(length(v.xz),.1),b=dot(cp,f),r0=.42*cw.z,L=-b+sqrt(max(0.,b*b-dot(cp,cp)+r0*r0)),pit=.245*cw.z/(L+.54*cw.z+.01),side=.20*abs(vert?f.x:f.y);
    gOpen=mix(smoothstep(side*.5,side*1.5+.01,tilt),smoothstep(pit*.7,pit*1.4,tilt),step(.02,hole));}gRough=mix(gRough,.07+.13*smoothstep(10.,70.,far),gPool);gWet=smoothstep(0.,.55,wet);gK*=1.-gWet;
   // Берег: сверху глина с редкой травой, у воды тёмный ил, полосами видно, где вода стояла раньше
   if(rv<36.){
    float lip=wl+(n2.g-.5)*.8+(n3.r-.5)*.45,mud=smoothstep(33.,23.,rv+(n1.g-.5)*9.+(n2.b-.5)*7.)*smoothstep(2.1,1.0,lip),silt=smoothstep(.75,.10,lip),line=.5+.5*sin(wl*31.+n2.r*5.+n3.g*2.);
    vec3 clay=mix(vec3(.066,.054,.039),vec3(.112,.095,.070),n3.g*.55+n2.b*.45)*(.40+1.10*gG.a)*(.86+.14*line);
    c=mix(c,clay,mud*(1.-road*.6)*(.72+.28*n3.r));c=mix(c,vec3(.034,.030,.024)*(.55+.9*gG.a),silt*.88);
    gK=mix(gK,1.15,mud);gRough=mix(gRough,.46,silt*(1.-uSnow));gPool*=smoothstep(1.1,1.7,wl);gWet=max(gWet*smoothstep(1.1,1.7,wl),silt*.35);
   }
   if(gPool>.02&&far<80.&&uGlint>.15){
    float lod=max(0.,log2(far*.07)),t=uTime;vec2 a=p*.37+vec2(t*.045,t*.018),b=p*.23-vec2(t*.021,t*.037);
    gWave=(vec2(textureLod(uNoise,a,lod).b,textureLod(uNoise,a+.37,lod).b)+vec2(textureLod(uNoise,b,lod).b,textureLod(uNoise,b.yx+.61,lod).b)-1.)*.075*uWind*smoothstep(80.,16.,far);
    if(uRain>0.&&far<36.)gWave+=rings(p,t)*.30*uRain*smoothstep(36.,14.,far);
   }
   // Пожар: за границей круга всё выгорело, у кромки тлеет, рядом земля подсвечена огнём
   float zd=length(p-uZone.xy)-uZone.z;
   if(uSnow>0.){// Первый снег: на пашне лежит в бороздах, в колеях и у воронок грязь, возле огня растаял. Ветер кладёт его полосами
    vec4 w1=texture2D(uNoise,vec2(p.x*.021+p.y*.009,p.y*.083-p.x*.030));
    // Вокруг воронки по снегу лучами разбросана земля, вода внутри замёрзла и припорошена
    float fling=cy*smoothstep(.70,1.,cd)*(1.-smoothstep(1.02,1.20+1.7*ray*ray*ray*(.4+n3.r),cd)),ice=gPool*hole;
    // Пашня: снег то засыпал борозды целиком, то лежит только на дне, а земля между ними припорошена
    float till=(1.-edge)*(1.-road)*(1.-verge),plow=(id==6?1.:0.)*till*smoothstep(104.,150.,hub),
     lie=n2.r*.42+n3.g*.26+n1.b*.32+.20-rows*rowK*till*mix(.16,.58,smoothstep(.40,.60,n1.g*.6+n2.b*.4))*(.45+1.1*n3.r)-rut*(.34+.2*road)-road*(.13+.10*n2.g)+.17*road*exp(-pow(o*1.15,2.))-hole*(.34+.34*n3.g)-fling*(.34+.5*n3.r)-yard*.10-bare*.16,sn=uSnow*max(smoothstep(.38,.64,lie)*(1.-.16*plow*(1.-rowF)),plow*(.26+.30*n3.b))*(1.-smoothstep(-24.,-7.,zd+(n3.g-.5)*9.))*(1.-gPool+ice*smoothstep(.46,.58,n3.r*.6+n2.b*.4))*(rv<30.?smoothstep(.02,.15,wl+(n2.g-.5)*.26+(n3.g-.5)*.16):1.);
    c=mix(c,vec3(.070,.084,.096)*(.7+.6*n3.g),ice);gRough=mix(gRough,.26,ice);gWave*=1.-ice;
    vec3 cold=vec3(.45,.48,.53)*(.74+.30*w1.g+.18*n2.g)*(.88+.24*gG.a);c=mix(c*mix(1.,.72,uSnow),cold,sn);gRough=mix(gRough,.84,sn);gK*=1.-.72*sn;gWave+=(w1.rb-.5)*vec2(.20,.55)*sn;gSnow=sn;
   }
   if(zd>-34.){
    float ash=smoothstep(-1.5,3.5,zd+(n3.r-.5)*7.);vec4 n5=texture2D(uNoise,p*3.1);
    c=mix(c,vec3(.0165,.0150,.0140)*(.45+1.1*gG.a)*(.7+.7*n3.r)+vec3(.030,.029,.028)*smoothstep(.50,.80,n2.g)*gG.a,ash*.95);gRough=mix(gRough,.97,ash);gWet*=1.-ash;gPool*=1.-ash;
    float e=smoothstep(.60,.80,n5.g*.45+n4.r*.6)*smoothstep(.42,.66,n2.r*.6+n3.g*.45)*exp(-max(zd,0.)*.055)*ash;
    totalEmissiveRadiance+=vec3(2.6,.36,.03)*e*(.5+.5*sin(uTime*2.1+n2.r*70.));
    totalEmissiveRadiance+=(min(c,vec3(.12))+.010)*vec3(3.7,1.12,.20)*exp(-abs(zd)*.14)*(.82+.18*sin(uTime*11.+n1.g*50.)*sin(uTime*7.+p.x*.3));
   }
   diffuseColor.rgb*=c;`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=gRough;')
  // Прямой блик ограничен по погоде (под тучами солнца не видно), цвет при этом сохраняется. Без теней предел совсем низкий: солнце бликовало сквозь дома
  .replace('#include <lights_fragment_begin>','#include <lights_fragment_begin>\n{vec3 d=reflectedLight.directSpecular;float m=max(max(d.r,d.g),max(d.b,1e-4));reflectedLight.directSpecular=d*(uGlint*(1.-exp(-m/uGlint))/m)*(1.-3.6*gPool*(1.-gPool));if(gSnow>0.){vec3 q=reflectedLight.directDiffuse;float l=max(q.r,max(q.g,q.b));reflectedLight.directDiffuse=q/(1.+max(0.,l-.42)*1.6*gSnow);}}')
  .replace('#include <aomap_fragment>','reflectedLight.indirectSpecular*=mix(1.,3.4*(.16+.84*gOpen),gPool);')
  .replace('#include <normal_fragment_maps>',`{vec2 gn=(gG.xy*2.-1.)*gK*.95*smoothstep(90.,10.,length(vViewPosition))+gCr*(1.-gWet)+gWave*max(gPool,gSnow);normal=normalize(normal+(viewMatrix*vec4(gn.x,0.,gn.y,0.)).xyz);}`)
 }
 return m
}
const landMat=groundMaterial()
const heightTex=(()=>{let t=new T.DataTexture(heights,N,N,T.RedFormat,T.FloatType);t.needsUpdate=true;return t})()
// Рельефов девять: сухой и восемь с рекой. Сетка строится однажды, при смене рельефа обновляются только высоты
const TILES=4
let land=null,landOf=null,flowOf=null
const flood=(x,z,y)=>{ // река за краем карты течёт прямо, холмы перед ней расступаются
 for(const e of riverEnds){const v=e.dx?(x-e.x)*e.dx:(z-e.z)*e.dz,d=abs(e.dx?z-e.z:x-e.x);if(v>=0&&d<78){const k=clamp((d-24)/54,0,1);y=mix(d<12?riverU.uLevel.value-2.6*min(1,(12-d)/6):riverU.uLevel.value+2.25*min(1,(d-12)/12),y,k*k*(3-2*k))}}
 return y
}
let riverEnds=[]
// Постройку могут бросить на полпути (сменили карту), поэтому landOf ставится в самом конце
function* terrain(scene,w){
 let r=w.river,parts=land
 if(flowOf!==heights){
 flowOf=heights;riverU.uLevel.value=r?r.level:-99;riverEnds=r?[r.pts[0],r.pts[r.pts.length-1]].map(p=>({x:p.x,z:p.z,dx:abs(p.x)>719?Math.sign(p.x):0,dz:abs(p.x)>719?0:Math.sign(p.z)})):[]
 riverU.uFord.value.forEach((v,i)=>r?v.set(r.fords[i].x,r.fords[i].z,r.fords[i].yaw?1:0):v.set(1e5,1e5,0))
 heightTex.image.data=heights;heightTex.needsUpdate=true
 if(r){let D=riverTex.image.data;for(let i=0;i<N*N;i++)D[i]=r.grid[i]===dryHeights[i]&&!r.near[i]?255:min(255,round(riverDist(cellPos(i).x,cellPos(i).z,r)*3.2));riverTex.needsUpdate=true}}
 if(landOf===heights){scene.add(...land);return}
 landOf=null;yield
 if(!parts){
  parts=[];parts.sheet=new T.PlaneGeometry(1440,1440,N-1,N-1).rotateX(-PI/2)
  // Земля одним куском рисовалась вся, даже за спиной. Плитки делят одни и те же вершины, видеокарта получает только те, что в кадре
  for(let j=0;j<TILES;j++)for(let i=0;i<TILES;i++){
   yield;let n=(N-1)/TILES,I=[],g=new T.BufferGeometry();Object.assign(g.attributes,parts.sheet.attributes)
   for(let b=j*n;b<j*n+n;b++)for(let a=i*n;a<i*n+n;a++){let k=b*N+a;I.push(k,k+N,k+1,k+N,k+N+1,k+1)}
   g.setIndex(I);let s=1440/TILES;g.boundingSphere=new T.Sphere(new T.Vector3((i+.5)*s-720,0,(j+.5)*s-720),1)
   let m=new T.Mesh(g,landMat);m.receiveShadow=true;parts.push(m)
  }
  parts.push(new T.Mesh(new T.BufferGeometry(),landMat));yield
 }
 let p=parts.sheet.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,heights[i])
 parts.sheet.computeVertexNormals();p.needsUpdate=parts.sheet.attributes.normal.needsUpdate=true;yield
 for(let m of parts.slice(0,-1)){let lo=1e9,hi=-1e9;for(let k of m.geometry.index.array){let h=heights[k];if(h<lo)lo=h;if(h>hi)hi=h}let b=m.geometry.boundingSphere;b.center.y=(lo+hi)/2;b.radius=hypot(1440/TILES*.708,(hi-lo)/2)}
 // Продолжение полей за краем карты и пологие холмы на горизонте. У выхода реки линии сетки ложатся вдоль русла
 let line=Array.from({length:85},(_,i)=>i*30-1260),X=line.slice(),Z=line.slice()
 for(let e of riverEnds)for(let d of [0,6,12,18,24,36,50,64,78]){let c=e.dx?e.z:e.x,L=e.dx?Z:X;L.push(c-d,c+d)}
 X=[...new Set(X)].sort((a,b)=>a-b);Z=[...new Set(Z)].sort((a,b)=>a-b)
 let P=[],I=[]
 for(let z of Z)for(let x of X){
  let o=max(abs(x),abs(z))-720,k=clamp(o/210,0,1),hill=24+20*sin(x/143+1)*cos(z/171)+13*sin((x+z)/88)
  P.push(x,o<=1?ground(x,z)-.06:flood(x,z,mix(ground(x,z),hill,k*k*(3-2*k))),z)
 }
 for(let j=0,n=X.length;j<Z.length-1;j++)for(let i=0;i<n-1;i++)if(max(abs(X[i]+X[i+1]),abs(Z[j]+Z[j+1]))>1440){let k=j*n+i;I.push(k,k+n,k+1,k+n,k+n+1,k+1)}

 let far=parts[parts.length-1],g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();far.geometry.dispose();far.geometry=g;land=parts;landOf=heights;scene.add(...land)
}
// ---------- Дома ----------
const walls=[[0x9a9385,PLASTER],[0x63503e,PLANK],[0x5b6460,PLANK],[0x8a7a68,PLASTER],[0x694638,BRICK],[0x7d7b72,PLASTER]]
const roofs=[[0x573a31,SHINGLE],[0x4a5051,SHEET+.4],[0x4c3f38,SHINGLE],[0x525250,SHINGLE]]
const trims=[0x9d978a,0x4b5a64,0x8f897c,0x545f50]
const tone=([hex,s])=>{let c=new T.Color(hex);return [c.r,c.g,c.b,s]}
let mills=[],socks=[]
// Примета места: высокое здание, по которому ориентируются издали. Ответ: имя модели и значка на карте или undefined
function landmark(w,b){
 if(b.kind==='windmill')return 'windmill'
 if(b.kind==='tower')return b.z<0?'tower':'watch'
 if(b.kind==='silo')return b.x>0?'elevator':'works'
 return w.millers.includes(b)?'millhouse':undefined
}
// Здания из Blender (art/building.py). Стены, крыша и отделка красятся отдельно для каждого экземпляра
function structures(w){
 let R=rng(991),set={},paintable=['iWall','iRoof','iTrim'];mills=[];socks=[]
 let kind=(m,range=85,part='m',extra=paintable)=>set[m+part]??=new Flock(m,[[[part],artMat]],[[[part+'~'],artMat]],range,extra,1e4,[[[part+'~~'],artMat]])
 // Коробка для снарядов прежняя (world.js), верх выше неё только для вида
 let mark=m=>{let f=kind(m,130);f.tall=true;return f}
 // Дом со всеми стадиями: целый, полуразрушенный, завал. Показана одна, остальные спрятаны (demolish в scene.js)
 let stages=(b,yaw,q,models)=>{b.look={models,yaw,q,stage:null,hits:[],items:models.map((m,i)=>m&&put(kind(m),b,yaw,m==='fall'&&b.h>=8?1.12:1,q))};b.look.items.forEach((o,i)=>{if(o)o.hidden=i>0});w.homes.push(b)}
 w.homes=[]
 let put=(f,b,yaw,sy,ex,dy=0,dz=0)=>{tmp.position.set(b.x,b.y+dy,b.z+dz);tmp.rotation.set(0,yaw,0);tmp.scale.set(1,sy,1);tmp.updateMatrix();return f.add(b.x,b.z,16,tmp.matrix.clone(),0xffffff,ex)}
 for(let b of w.blocks){
  let {x,z,w:wid,l,h,color}=b,sign=landmark(w,b),none=[[1,1,1,0],[1,1,1,0],[1,1,1,0]]
  // Дверью к ближайшей поперечной дороге
  let near=[-348,0,348].reduce((p,q)=>abs(q-z)<abs(p-z)?q:p),yaw=near>z?0:PI
  if(b.kind==='home'){
   let pick=floor(R()*walls.length),q=[tone(walls[pick]),tone(roofs[color]),tone([trims[floor(R()*4)],PLANK])]
   let tall=(b.tall||h)>=8,wreck=tall?'ruin8':'ruin5',model=b.ruined?wreck:tall?'home8':R()<.55?'home5a':'home5b'
   if(sign)put(mark(sign),b,yaw,1,none);else stages(b,yaw,q,[model,b.ruined?null:wreck,'fall'])
  }else if(b.kind==='barn')stages(b,yaw,[tone([[0x553a30,PLANK],[0x5c5346,PLANK],[0x4d4238,PLANK]][floor(R()*3)]),tone([[0x474d4d,SHEET+.3],[0x573b31,SHEET+.2],[0x545552,SHEET+.3]][floor(R()*3)]),tone([0x8b8374,PLANK])],['barn',null,'fallbarn'])
  else if(b.kind==='hangar'){put(kind('hangar'),b,yaw,1,none);let k=yaw?-1:1,px=x-k*(wid-1),pz=z+k*(l-1);tmp.position.set(px,b.y+16.2,pz);tmp.rotation.set(0,0,0);tmp.scale.set(1,1,1);tmp.updateMatrix();socks.push((yardSet.sock??=new Flock('yard',[[['sock'],artMat]],[[['sock~'],artMat]],110)).add(px,pz,4,tmp.matrix.clone(),0xffffff))}
  else if(sign==='windmill'){put(mark(sign),b,0,h/18,none);mills.push(put(kind('windmill',140,'sail'),b,0,1,none,16.3*h/18,7))}
  else if(sign)put(mark(sign),b,0,sign==='tower'?h/22:1,none)
  else if(b.kind==='rocks'){
   // Скальный выход 15×13×5,6 м (art/rock.py) растянут точно под коробку для снарядов, вокруг осыпь
   let stone=(k,px,py,pz,sx,sy,sz,rx,ry,c)=>{let big=k[0]==='r',f=set[k]??=new Flock('rock',[[[k],artMat]],[[[k+'~'],artMat]],big?84:40,[],big?1e4:300,[[[k+'~~'],artMat]]);tmp.position.set(px,py,pz);tmp.scale.set(sx,sy,sz);tmp.rotation.set(rx,ry,0);tmp.updateMatrix();if(big)f.lite=42;f.add(px,pz,big?10:2,tmp.matrix.clone(),c)}
   let v=floor(R()*3),c=[0xe2e4e6,0xdad6ca,0xcfd4d8][floor(R()*3)]
   stone('rock'+v,x,b.y,z,wid/7.5,h/5.6,l/6.5,0,floor(R()*2)*PI,c)
   for(let i=0;i<13;i++){let a=R()*TAU,q=max(abs(cos(a)),abs(sin(a))),o=R()*R()*(i<3?.8:3.6),px=x+cos(a)/q*(wid+.2+o),pz=z+sin(a)/q*(l+.2+o),s=(i<3?1.5+R()*1.1:i<7?.8+R()*.6:.35+R()*.4);stone('stone'+i%3,px,ground(px,pz)+s*.12,pz,s,s*(.7+R()*.5),s,(R()-.5)*.9,R()*6,c)}
   for(let i=0;i<4;i++){let a=R()*TAU,px=x+cos(a)*(wid+1),pz=z+sin(a)*(l+1);bush(0x767a5e,px,ground(px,pz)-.1,pz,2.6,1.8,a)}
  }
 }
 // Запас обломков: спрятаны, пока не рухнет дом (demolish.scatter)
 w.bits=[];for(let i=0;i<126;i++){let k='bit'+i%3,f=set[k]??=new Flock('fall',[[[k],artMat]],[[[k+'~'],artMat]],30,[],240),o=f.add(0,0,2,new T.Matrix4(),0xffffff);o.hidden=true;w.bits.push(o)}
}
// ---------- Дворы и поле (art/yard.py). Танк всё это сминает, на бой оно не влияет ----------
// Вид: [подробно до, рисуем до, размер, смятие]. Смятие 0 валит набок, больше нуля плющит на эту долю высоты
const PROPS={fence0:[66,430,1.2,0],fence1:[66,430,1.2,0],rail0:[56,330,1.2,0],rail1:[56,330,1.2,0],pole0:[80,900,1,0],pole1:[80,900,1.4,0],well:[46,420,1.3,.60],
 hay:[60,560,2.4,.74],bale:[55,480,1.4,.66],logs:[42,300,1.6,.62],bench:[36,200,.9,.80],bed:[36,180,.8,.60],cart:[44,340,2.2,.72],bags:[48,340,1.8,.55],wire:[44,280,1.6,.86],crates:[38,260,1.3,.70],stump:[60,420,2.2,.60],stake:[50,420,.4,0,'bridge']}
let yardSet
// line: направление секции забора, тогда она падает поперёк себя. flat: лежит с начала боя. up: стоит отвесно
function prop(w,kind,x,z,yaw,{tone=0xffffff,lean=0,flat=false,up=false,line}={}){
 let [near,limit,,crush]=PROPS[kind],f=yardSet[kind]??=new Flock(PROPS[kind][4]||'yard',[[[kind],artMat]],[[[kind+'~'],artMat]],near,[],limit),c=cos(yaw)*1.5,n=sin(yaw)*1.5,h=ground(x,z)
 // Кладём по склону: ось X модели смотрит на (cos,-sin), ось Z на (sin,cos)
 let rx=up||line!==undefined?0:Math.atan2(ground(x-n,z-c)-ground(x+n,z+c),3),rz=up?0:Math.atan2(ground(x+c,z-n)-ground(x-c,z+n),3)
 tmp.position.set(x,h-.05,z);tmp.scale.set(1,1,1);tmp.rotation.set(rx+lean,yaw,rz,'YXZ');tmp.updateMatrix();tmp.rotation.order='XYZ'
 let o={x,z,kind,crush,line,down:0,yaw:0,pieces:[]};o.items=[f.add(x,z,3,tmp.matrix.clone(),tone)]
 if(flat){o.down=1;o.angle=-yaw+(wobble(x+z)>0?PI:0);tilt(o,h,.2,1.5)}
 else{w.decor.push(o);w.decorCells[bucket(z)*BN+bucket(x)].push(o)}
 return o
}
// Здесь можно ставить предметы: не в реке, не на берегу у воды и не на съезде к броду
const dryLand=(w,x,z,r=1)=>!w.river||riverDist(x,z,w.river)>17+r&&!w.fords.some(f=>abs(f.yaw?z-f.z:x-f.x)<6+r&&abs(f.yaw?x-f.x:z-f.z)<60)
function yards(w){
 let R=rng(417),near=(x,z)=>w.decorCells[bucket(z)*BN+bucket(x)]
 let clear=(x,z,r=1.2)=>roadDist(x,z)>7.2&&dryLand(w,x,z,r)&&!obstruct(w,x,z,r)&&!w.sites.some(p=>d2(p,{x,z})<sq(p.r+2)||p.park&&d2(p.park,{x,z})<60)&&!w.plantCells[bucket(z)*BN+bucket(x)].some(t=>d2(t,{x,z})<3)
 // Ставит предмет, если место свободно и рядом не стоит другой
 let put=(kind,x,z,yaw,r)=>{let q=PROPS[kind][2];return clear(x,z,r??q)&&!near(x,z).some(o=>d2(o,{x,z})<sq((q+PROPS[o.kind][2])*.8))&&prop(w,kind,x,z,yaw)}
 let any=(...a)=>a[floor(R()*a.length)],spin=()=>R()*TAU,flip=()=>R()<.5?-1:1
 for(let b of w.blocks){
  if(b.kind!=='home'&&b.kind!=='barn')continue
  // harm: насколько двор разбит. От него зависят дыры в заборе и военный хлам
  let {x,z,w:bw,l}=b,barn=b.kind==='barn',kind=R()<(barn?.75:.3)?'rail':'fence',harm=R(),tone=any(0xffffff,0xd9d3c8,0xc6cbc2,0xe2d6c4),ex=bw+6.5+R()*3,ez=l+6.5+R()*3,gate=floor(R()*4)
  let side=(x0,z0,x1,z1,k)=>{
   let n=floor(hypot(x1-x0,z1-z0)/3),ry=-atan2(z1-z0,x1-x0)
   for(let i=0;i<n;i++){
    let t=(i+.5)/n,px=mix(x0,x1,t),pz=mix(z0,z1,t),lost=R()<.10+.30*harm,flat=lost&&R()<.5
    if(k===gate&&abs(i-n/2)<1.6||lost&&!flat||!clear(px,pz,1.6))continue
    prop(w,kind+(R()<.12+.5*harm?1:0),px,pz,ry,{line:ry,tone,flat,lean:(R()<.22?.7:.12)*(R()-.5)})
   }
  }
  side(x-ex,z-ez,x+ex,z-ez,0);side(x+ex,z-ez,x+ex,z+ez,1);side(x+ex,z+ez,x-ex,z+ez,2);side(x-ex,z+ez,x-ex,z-ez,3)
  if(harm>.5){let k=flip(),q=flip();if(R()<.6)put('bags',x+k*bw*.5,z+q*(l+2.4),q>0?PI:0);if(R()<.55)put('crates',x-k*bw*.4,z+q*(l+1.9),spin())}
  if(barn){
   for(let i=0;i<2;i++)if(R()<.8)put('hay',x+(R()-.5)*1.6*ex,z+(l+3.6)*flip(),spin(),2)
   if(R()<.65){let k=flip();for(let i=0;i<3;i++)put('bale',x+k*(bw+3.1),z-2.7+i*2.6,(R()-.5)*.25,1.3)}
   if(R()<.55)put('cart',x+(R()-.5)*bw,z+(l+4.6)*flip(),spin())
   continue
  }
  if(R()<.7){let k=flip(),gz=z+(R()-.5)*l*.8,n=2+floor(R()*2);for(let i=0;i<n;i++)put('bed',x+k*(bw+3.4),gz+(i-(n-1)/2)*1.55,(R()-.5)*.06)}
  if(R()<.75){let k=flip();put('logs',x+k*(bw+.8),z-l*.35,k*PI/2,.5)}
  if(R()<.35)put('well',x+(bw*.45+R()*bw*.6)*flip(),z+(l+5.2)*flip(),spin())
  if(R()<.5)put('bench',x+bw*.55*flip(),z+l+.75,(R()-.5)*.2,.5)
  if(R()<.22)put('cart',x+(R()-.5)*bw,z+(l+4.6)*flip(),spin())
 }
 // Брошенные посты на выездах из деревень: мешки в сторону поля, проволока через обочину
 for(let v of villages)for(let k=0;k<4;k++){
  let dx=[1,0,-1,0][k],dz=[0,1,0,-1][k],d=92+R()*24,cx=v.x+dx*d,cz=v.z+dz*d,q=flip(),out=atan2(-dx,-dz)
  if(max(abs(cx),abs(cz))>690||R()<.2)continue
  let at=(kind,a,b,yaw)=>put(kind,cx+dx*a-dz*b,cz+dz*a+dx*b,yaw,1.4)
  at('bags',0,q*9.8,out+(R()-.5)*.3);at('bags',-1.8,q*14.6,out-q*.45);at('crates',-4.4,q*10.6,spin())
  for(let i=0;i<4;i++){at('wire',5.5+R()*1.6,-q*(9.4+i*3.6),out+(R()-.5)*.35);if(i<3)at('wire',8+R()*1.4,q*(9.6+i*3.6),out+(R()-.5)*.35)}
  if(R()<.6)at('bags',-.5,-q*10.2,out+(R()-.5)*.4);if(R()<.5)at('cart',-7,-q*11.5,spin())
 }
 // Старые линии проволоки в полях, за ними окопанные мешки
 for(let i=0;i<30;i++){
  let x=R()*1260-630,z=R()*1260-630,a=spin(),n=4+floor(R()*4),at=(kind,t,b,yaw)=>put(kind,x+cos(a)*t+sin(a)*b,z-sin(a)*t+cos(a)*b,yaw,2)
  if(roadDist(x,z)<24||villages.some(v=>dist(v,{x,z})<135))continue
  for(let j=0;j<n;j++)if(R()>.16)at('wire',(j-(n-1)/2)*3.5,(R()-.5)*1.5,a+(R()-.5)*.4)
  at('bags',(R()-.5)*3,8.5+R()*2,a+(R()-.5)*.3);if(R()<.6)at('bags',6.5,9.5,a-.4);if(R()<.7)at('crates',1+R()*2,12.5,spin());if(R()<.6)at('stump',-7-R()*3,4+R()*5,spin())
 }
 return clear
}
// Всё, что стоит на земле. Землю кладёт raise в scene.js. yield: здесь можно прерваться и дать меню нарисоваться
function* landscape(scene,w){
 let R=rng(88)
 flocks=[];flockView=[1e9,0,0,0]
 let grove=(m,mat)=>new Flock(m,[[['wood'],artMat],[['leaf'],mat]],[[['wood~'],artMat],[['leaf~'],mat]],62)
 bushes=new Flock('bush',[[['leaf'],leafy]],[[['leaf~'],leafy]],46)
 let kinds={oak:[grove('oak0',leafy),grove('oak1',leafy)],birch:[grove('birch0',leafy),grove('birch1',leafy)],fir:[grove('fir0',needles),grove('fir1',needles)]}
 let bare=[0,1,2].map(i=>new Flock('dead'+i,[[['wood'],artMat]],[[['wood~'],artMat]],70))
 yardSet={};thicket.set.clear();w.decor=[];w.decorCells=Array.from({length:BN*BN},()=>[]);w.falling=[];w.lying=[];w.crunch=[]
 structures(w);yield
 let clear=yards(w);yield;waterway.bridges(w);yield
 for(let tr of w.trees){
  if(!(tr.id%400))yield
  let {x,z,h}=tr,k=tr.kind<.34?'fir':tr.kind<.52?'birch':'oak',dry=k!=='fir'&&(tr.bare??(tr.id*7)%10<4),f=dry?bare[k==='birch'?2:tr.id%2]:kinds[k][tr.id%2],q=k==='fir'?1.12:k==='birch'?1.26:1.16,a=tr.id*2.4,lean=k==='fir'?.015:.05,wide=n=>k==='fir'?1:.88+.26*(tr.id*n%1) // одинаковых деревьев не бывает: своя ширина в каждую сторону и лёгкий наклон
  tmp.position.set(x,ground(x,z)-.12,z);tmp.rotation.set(lean*cos(a)*(.3+tr.id*.618%1),tr.kind*170,lean*sin(a)*(.3+tr.id*.618%1));tmp.scale.set(h*q*wide(.618),h*q*(.92+(tr.id%7)*.025),h*q*wide(.381));tmp.updateMatrix()
  let hue={fir:[0x74806f,0x687566,0x7d7f6c,0x6e7b6a,0x777c68,0xffffff],birch:[0x8f8a66,0x808666,0x967f56,0x788060,0x94764c],oak:[0x6f7659,0x787656,0x7e6d4f,0x667057,0x826848]}[k][tr.hue]
  tr.items=[f.add(x,z,h*.5,tmp.matrix.clone(),dry?0xffffff:hue)]
 }
 // Лес за границей поля боя: те же модели, четверть деревьев сухие
 yield
 for(let i=0,R=rng(4853);i<620;i++){
  let a=R()*TAU,o=(748+R()*R()*260)/max(abs(cos(a)),abs(sin(a))),x=cos(a)*o,z=sin(a)*o,v=R(),t=R(),h=11+R()*8,ry=R()*6
  if(roadDist(x,z)<12&&max(abs(x),abs(z))<900||riverEnds.some(e=>(e.dx?(x-e.x)*e.dx:(z-e.z)*e.dz)>=0&&abs(e.dx?z-e.z:x-e.x)<21))continue
  let e=max(abs(x),abs(z))-720,q=clamp(e/210,0,1),hill=24+20*sin(x/143+1)*cos(z/171)+13*sin((x+z)/88),y=flood(x,z,mix(ground(x,z),hill,q*q*(3-2*q))),dry=v>.75
  tmp.position.set(x,y-.6,z);tmp.rotation.set(0,ry,0);tmp.scale.set(h*1.15,h*1.12,h*1.15);tmp.updateMatrix()
  ;(dry?bare[i%3]:kinds[v<.5?'fir':'oak'][i%2]).add(x,z,h*.5,tmp.matrix.clone(),dry?0xffffff:v<.5?[0x687566,0x6e7b6a][i%2]:[0x6f7659,0x7e6d4f,0x667057][floor(t*3)])
 }
 for(let i=0;i<1950;i++){
  if(!(i%300))yield
  let x=R()*1400-700,z=R()*1400-700,q=1.5+R()*1.5
  if(i%18===0){if(crops.indexOf(fieldColor(x,z))!==6&&clear(x,z,3))prop(w,'bale',x,z,R()*3)}
  else if(i%18===9){if(R()<.6&&clear(x,z,4))prop(w,'stump',x,z,R()*TAU)}
  else if(i%3&&roadDist(x,z)>10&&!obstruct(w,x,z,3)&&dryLand(w,x,z,-1))bush([0x6f7459,0x666f55,0x7a704f][i%3],x,ground(x,z)-.15,z,q*1.25,q*(.8+R()*.4),R()*6)
 }
 // Столбы ломаются под танком, как заборы. Провода соседних пролётов при этом ложатся на землю
 w.poles=[]
 for(let j=-690,n=0;j<690;j+=42,n++){let i=j;if(w.river&&riverDist(7.5,i)<17){let k=[2,-2,4,-4,6,-6,8,-8,10,-10,12,-12,14,-14,16,-16,18,-18,20,-20,22,-22].find(k=>riverDist(7.5,j+k)>=17);if(k)i+=k}w.poles.push(Object.assign(prop(w,n%4===2?'pole1':'pole0',7.5,i,0,{up:true}),{rate:1.3,wires:[]}))}
 for(let f of flocks){yield;f.build(scene)}
}
const treeFall=new T.Matrix4(),treeLocal=new T.Matrix4(),treeAxis=new T.Vector3()
function tilt(o,h,f,angle){
 treeAxis.set(-cos(o.angle),0,-sin(o.angle))
 treeFall.makeTranslation(o.x,h-f*.2,o.z).multiply(treeLocal.makeRotationAxis(treeAxis,angle)).multiply(treeLocal.makeTranslation(-o.x,-h,-o.z))
 for(let i of o.items){i.cur=new T.Matrix4().multiplyMatrices(treeFall,i.mat);i.flock.dirty=true}
}
// Сбитое дерево ложится по склону. Проехали по нему, крона сминается: сжимаем её поперёк ствола, иначе ветки торчат сквозь корпус машины
function layTree(tr,f,flat){
 let h=ground(tr.x,tr.z),S=sin(tr.angle),C=-cos(tr.angle),L=tr.h,k=.74*flat
 tr.rest??=1.5+clamp(Math.atan2(h-ground(tr.x+S*L,tr.z+C*L),L),-.32,.32)
 treeAxis.set(C,0,-S)
 treeFall.makeTranslation(tr.x,h-f*.2,tr.z).multiply(treeLocal.makeRotationAxis(treeAxis,f*f*tr.rest)).multiply(treeLocal.set(1-k*S*S,0,-k*S*C,0, 0,1,0,0, -k*S*C,0,1-k*C*C,0, 0,0,0,1)).multiply(treeLocal.makeTranslation(-tr.x,-h,-tr.z))
 for(let i of tr.items){i.cur=new T.Matrix4().multiplyMatrices(treeFall,i.mat);i.flock.dirty=true}
}
// Стог, мешки, телега не падают набок, а плющатся и вдавливаются в грязь
function squash(o,h,f){
 treeAxis.set(-cos(o.angle),0,-sin(o.angle));let k=f*(2-f)
 treeFall.makeTranslation(o.x,h-k*.06,o.z).multiply(treeLocal.makeRotationAxis(treeAxis,k*.07)).multiply(treeLocal.makeScale(1+k*.16,1-k*o.crush,1+k*.16)).multiply(treeLocal.makeTranslation(-o.x,-h,-o.z))
 for(let i of o.items){i.cur=new T.Matrix4().multiplyMatrices(treeFall,i.mat);i.flock.dirty=true}
}
function dropWires(o){
 for(let q of o.wires)if(!q.down){
  q.down=1;tmp.position.set(q.x,ground(q.x,q.z)+.05,q.z);tmp.rotation.set(Math.atan((ground(q.x,q.z-3.5)-ground(q.x,q.z+3.5))/7),wobble(q.z)*.06,0);tmp.scale.set(WIRE,WIRE,(q.L||7)+.05);tmp.updateMatrix()
  q.mesh.setMatrixAt(q.i,tmp.matrix);q.mesh.instanceMatrix.needsUpdate=true
 }
 o.wires=null
}
const wobble=n=>sin(n*12.9898)
function animateNature(s,near=[]){
 let me=near[0]
 // Крылья мельниц и ветроуказатели над ангарами. Ветер тот же, что сносит дым
 let seen=i=>d2(i,me)<270400,T0=visualTime
 for(let i of mills)if(seen(i)){(i.cur=i.own??=new T.Matrix4()).copy(i.mat).multiply(treeLocal.makeRotationZ(T0*.35+.42));i.flock.dirty=true}
 for(let i of socks)if(seen(i)){(i.cur=i.own??=new T.Matrix4()).copy(i.mat).multiply(treeLocal.makeRotationY(.42+.13*sin(T0*.8+i.x)+.05*sin(T0*2.3+i.z))).multiply(treeLocal.makeRotationZ(-.05+.05*sin(T0*1.3+i.x)+.02*sin(T0*3.7)));i.flock.dirty=true}
 for(let tr of s.world.trees){
  if(!tr.down||tr.settled||!tr.items)continue
  // Чем быстрее танк, тем резче падает дерево: иначе машина успевает проехать под ним и ветки проходят сквозь башню
  if(!tr.rate){let v=0;for(let t of near)if(d2(tr,t)<36)v=max(v,abs(t.v));tr.rate=clamp(.75+v*.22,1.35,3.3)}
  let f=clamp((s.time-tr.at)*tr.rate,0,1);layTree(tr,f,0);tr.settled=f>=1;if(tr.settled)s.world.lying.push(tr)
 }
 for(let l=s.world.lying,k=l.length-1;k>=0;k--){
  let tr=l[k];if(tr.flatAt==null)for(let t of near)if(abs(t.v)>.4){let dx=t.x-tr.x,dz=t.z-tr.z,S=sin(tr.angle),C=-cos(tr.angle),u=dx*S+dz*C;if(u>-1.5&&u<tr.h+2.6&&abs(dx*C-dz*S)<3){tr.flatAt=s.time;break}}
  if(tr.flatAt==null)continue
  let f=clamp((s.time-tr.flatAt)*3.4,0,1);layTree(tr,1,f*(2-f));if(f>=1)l.splice(k,1)
 }
// Заборы и дворовая мелочь ломаются под танком. На бой это не влияет
 let w=s.world
 for(let t of near)if(abs(t.v)>.4)for(let j=bucket(t.z-4);j<=bucket(t.z+4);j++)for(let i=bucket(t.x-4);i<=bucket(t.x+4);i++)
  for(let o of w.decorCells[j*BN+i])if(!o.down&&d2(o,t)<9.6)knock(s,o,t.yaw+(t.v<0?PI:0),me)
 for(let k=w.falling.length-1;k>=0;k--){
  let o=w.falling[k],f=clamp((s.time-o.at)*(o.rate||4),0,1),h=ground(o.x,o.z)
  if(o.crush)squash(o,h,f);else tilt(o,h,f*.4,f*f*1.5)
  if(f>=1)w.falling.splice(k,1)
 }
}
function knock(s,o,angle,me){
 // Секция забора падает поперёк себя, с какой бы стороны ни ехал танк
 if(o.line!==undefined){let a=-o.line;if(cos(angle-a)<0)a+=PI;angle=a+wrap(angle-a)*.2}
 let w=s.world;Object.assign(o,{down:1,at:s.time,angle});for(let i of o.items)i.hidden=false
 w.falling.push(o);w.crunch.push(o);if(w.crunch.length>12)w.crunch.shift();if(o.wires)dropWires(o)
 if(me&&d2(o,me)<4900)Sound.crunch(o,me)
}
// Взрыв рядом сносит заборы и прочую мелочь в сторону от себя
function shatter(s,x,z,r,me){
 let w=s.world,p={x,z};for(let j=bucket(z-r);j<=bucket(z+r);j++)for(let i=bucket(x-r);i<=bucket(x+r);i++)
  for(let o of w.decorCells[j*BN+i])if(!o.down&&d2(o,p)<r*r)knock(s,o,bearing(p,o),me)
}
// ---------- Следы гусениц ----------
// Лента из четырёхугольников, у соседних края общие, поэтому стыков нет. Шейдер не красит, а умножает землю под собой: её свет, тени и отсвет ракеты остаются.
// Рисунок траков идёт по пройденному пути, рельеф считается от солнца. Та же колея приминает траву: мелкая карта trodTex едет вместе с камерой.
// Машину, которую не видно, выдаёт только старый след: он проявляется через пять секунд
const TROD=512,trodData=new Uint8Array(TROD*TROD),trodTex=new T.DataTexture(trodData,TROD,TROD,T.RedFormat);trodTex.wrapS=trodTex.wrapT=T.RepeatWrapping;trodTex.magFilter=trodTex.minFilter=T.LinearFilter
const trails=(()=>{
 const SEG=5200,FEW=2200,STEP=.62,HALF=.30,WIDE=1.5,SPAN=112,LATE=5
 const n=SEG*4,P=new Float32Array(n*3),D=new Float32Array(n*4),H=new Float32Array(n*2),I=new Uint16Array(SEG*6),g=new T.BufferGeometry()
 for(let i=0;i<SEG;i++)I.set([0,1,2,2,1,3].map(k=>i*4+k),i*6)
 const pos=new T.BufferAttribute(P,3),way=new T.BufferAttribute(D,4),turn=new T.BufferAttribute(H,2);g.setIndex(new T.BufferAttribute(I,1));g.setAttribute('position',pos);g.setAttribute('aT',way);g.setAttribute('aU',turn)
 const u={uNoise:{value:Gfx.noise},uHead:{value:0},uSize:{value:SEG},uNow:{value:0},uSun:{value:new T.Vector3(0,1,0)},uSky:Gfx.sky.uHaze,uSnow:Gfx.share.snow,uRain:Gfx.share.rain}
 const m=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.SrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
  vertexShader:`attribute vec4 aT;attribute vec2 aU;uniform float uHead,uSize,uNow;varying vec2 vT,vW,vDir;varying float vFade,vSmear;
  void main(){vT=aT.xy;vW=position.xz;vDir=vec2(sin(aU.x),-cos(aU.x));vSmear=aU.y;vec4 p=modelViewMatrix*vec4(position,1.);
   vFade=(1.-smoothstep(.84,1.,(uHead-aT.z)/uSize))*(1.-smoothstep(70.,150.,length(p.xyz)))*smoothstep(0.,2.5,uNow-aT.w+2.5);gl_Position=projectionMatrix*p;}`,
  fragmentShader:`uniform sampler2D uNoise;uniform float uSnow,uRain;uniform vec3 uSun,uSky;varying vec2 vT,vW,vDir;varying float vFade,vSmear;
  // Отпечаток трака: поперечный гребень, посередине разрыв от направляющих, по краям скошен
  float link(vec2 t){float q=abs(fract(t.y/.172+.10*abs(t.x))-.5)*2.;return smoothstep(.30,.62,q)*mix(.25,1.,smoothstep(.05,.13,abs(t.x)))*(1.-smoothstep(.80,.98,abs(t.x)));}
  void main(){
   if(vFade<.01)discard;
   vec4 a=texture2D(uNoise,vW*.31),b=texture2D(uNoise,vW*1.13),c=texture2D(uNoise,vW*.047);
   float w=abs(vT.x)+(b.r-.5)*.22+(a.g-.5)*.14,bed=1.-smoothstep(.88,1.06,w),berm=smoothstep(.94,1.10,w)*(1.-smoothstep(1.16,1.46,w));
   vec2 L=normalize(uSun.xz+1e-4),e=vec2(dot(L,vec2(-vDir.y,vDir.x))/.30,dot(L,vDir))*.030;
   // Стенки колеи: ближняя к солнцу в тени, дальняя освещена
   float wall=smoothstep(.86,1.08,abs(vT.x+e.x)+w-abs(vT.x))-(1.-bed);
   float fine=1.-smoothstep(.16,.42,fwidth(vT.y)/.172),keep=smoothstep(.20,.52,a.r*.55+b.g*.35+c.g*.25)*(1.-.85*vSmear);
   float k=link(vT),edge=(link(vT+e)-k)*fine*keep,mark=mix(.36,k,fine)*keep;
   // Там, где машина разворачивалась, вместо траков бороздки вдоль движения
   float drag=texture2D(uNoise,vec2(vT.x*.9+3.,vT.y*.035)).r;mark=mix(mark,smoothstep(.35,.7,drag),vSmear*.8);
   float firm=mix(.62,1.,smoothstep(.25,.6,c.r*.6+a.b*.5));
   // На снегу колея местами продавлена до грязи, местами это плотный серый снег
   float mud=smoothstep(.40,.56,a.g*.45+c.r*.35+b.b*.25+.16*vSmear);
   float dark=mix(mix(.44,.34,uRain),mix(.30,.70,mud),uSnow),deep=mix(.26,mix(.24,.17,mud),uSnow);
   float f=1.-firm*(bed*(dark+deep*mark)+berm*mix(.10-.20*(b.g-.35),.04+.55*mud*smoothstep(.45,.62,b.g),uSnow));
   f+=firm*(bed*edge*mix(.42,.55,uSnow)-wall*mix(.50,.85,uSnow)*smoothstep(150.,30.,fwidth(vT.x)*2e3)+berm*(b.r-.5)*mix(.35,.28,uSnow));
   // Дождь стоит в отпечатках: они ловят небо
   float wet=bed*uRain*(1.-uSnow)*smoothstep(.40,.62,a.b*.6+c.b*.5)*mix(.35,mark,fine);
   vec3 add=uSky*wet*.16+vec3(.020,.015,.011)*max(bed,berm*.5)*mud*uSnow*firm;
   #ifdef TONE_MAPPING
   f=pow(max(f,.02),.55);add=pow(add,vec3(.6))*.35;
   #endif
   gl_FragColor=vec4(add*vFade,mix(1.,max(f,0.),vFade));
  }`})
 const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=-.5
 let head=0,now=0,last=new Map(),dirty=false,at=[1e9,1e9],sent=-9,box=new Float32Array(SEG*5)
 // Примятая трава: клетки карты вдоль отрезка
 function tread(i){
  const x=box[i*5],z=box[i*5+1],X=box[i*5+2],Z=box[i*5+3];if(!box[i*5+4]||abs(x-at[0])>SPAN/2+1||abs(z-at[1])>SPAN/2+1)return
  const l=max(.01,hypot(X-x,Z-z)),nx=-(Z-z)/l,nz=(X-x)/l,K=TROD/SPAN,M=TROD-1
  for(let s=0;s<=l;s+=.17)for(let w=-.26;w<.3;w+=.17){const a=floor((x+(X-x)*s/l+nx*w)*K)&M,b=floor((z+(Z-z)*s/l+nz*w)*K)&M;trodData[b*TROD+a]=255}
  dirty=true
 }
 function edge(c,yaw,half,k,q){const rx=cos(yaw),rz=sin(yaw);for(let j=0;j<2;j++){const s=(j*2-1)*half*WIDE,x=c.x+rx*s,z=c.z+rz*s;q[k+j*3]=x;q[k+j*3+1]=ground(x,z)+.03;q[k+j*3+2]=z}}
 function move(t,late,w){ // каждый кадр для каждой живой машины рядом. На настиле следов нет, в воде след не виден, но камыш под гусеницей ложится
  const x=[1.86,1.86,1.84][t.era],half=[.29,.30,.32][t.era];let o=last.get(t)
  if(!o){o={c:[{},{}],way:[0,0],yaw:[t.yaw,t.yaw],e:[new Float32Array(6),new Float32Array(6)]};for(let k=0;k<2;k++){o.c[k]=point(t,t.yaw+PI/2,(k*2-1)*x);edge(o.c[k],t.yaw,half,0,o.e[k])}last.set(t,o);return}
  for(let k=0;k<2;k++){
   const c=point(t,t.yaw+PI/2,(k*2-1)*x),p=o.c[k],d=hypot(c.x-p.x,c.z-p.z);if(d<STEP)continue
   const on=d<5?waterway.under(w,c.x,c.z):1
   if(on!==1){
    const i=head%SEG,v=i*4,born=on?1e9:late?now+LATE:now-2.5,smear=clamp(abs(wrap(t.yaw-o.yaw[k]))/d*1.6-.25,0,1),q=o.e[k];P.set(q,v*3);edge(c,t.yaw,half,0,q);P.set(q,v*3+6)
    for(let j=0;j<4;j++){const s=o.way[k]+(j>1?d:0);D.set([(j%2*2-1)*WIDE,s,head,born],(v+j)*4);H.set([t.yaw,j>1?smear:o.smear?.[k]||0],(v+j)*2)}
    (o.smear??=[0,0])[k]=smear;o.way[k]+=d;if(o.way[k]>1720)o.way[k]-=1720
    for(const [a,s] of [[pos,3],[way,4],[turn,2]]){a.addUpdateRange(v*s,4*s);a.needsUpdate=true}
    box.set([p.x,p.z,c.x,c.z,1],i*5);if(!late)tread(i);head++;g.setDrawRange(0,min(head,SEG)*6)
   }else edge(c,t.yaw,half,0,o.e[k])
   o.c[k]=c;o.yaw[k]=t.yaw
  }
 }
 function tick(time,cx,cz,sun){
  now=time;u.uNow.value=time;u.uHead.value=head;u.uSize.value=quality?SEG:FEW;u.uSun.value.copy(sun);mesh.visible=head>0
  if(hypot(cx-at[0],cz-at[1])>6){at=[cx,cz];trodData.fill(0);dirty=true;for(let i=0,e=min(head,SEG);i<e;i++)tread(i)}
  if(dirty&&abs(time-sent)>.2){sent=time;dirty=false;trodTex.needsUpdate=true}
 }
 function reset(){head=0;last=new Map();at=[1e9,1e9];sent=-9;box.fill(0);trodData.fill(0);trodTex.needsUpdate=true;g.setDrawRange(0,0)}
 return {mesh,move,tick,reset,get head(){return head}}
})()
// ---------- Трава вокруг камеры, считается на видеокарте ----------
let grassMesh=null
const GRASS=56
function grassField(){
 // Пучок: три карточки разной длины треугольником (звездой сверху читались звёздочки), верх отклонён наружу. Былинки сняты в Blender (art/grass.py)
 let R=rng(61),P=[],C=[],M=[],I=[]
 for(let i=0;i<3;i++){
  let a=[.3,1.25,2.55][i],x=cos(a),z=sin(a),o=[.05,.21,-.24][i],w=[.66,.47,.40][i]
  for(let j=0;j<4;j++){let s=j%2*2-1,h=j>>1;P.push(x*s*w-z*(o+h*(o<0?-.15:.15)),h,z*s*w+x*(o+h*(o<0?-.15:.15)));C.push(.008+j%2*.984,h?.985:.004);M.push(0,1,0)}
  I.push(...[0,1,2,2,1,3].map(k=>i*4+k))
 }
 let g=new T.InstancedBufferGeometry();g.setIndex(I);g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(M,3));g.setAttribute('aLeaf',new T.Float32BufferAttribute(C,2))
 let count=20000,o=new Float32Array(count*4);for(let i=0;i<o.length;i++)o[i]=R()
 g.setAttribute('off',new T.InstancedBufferAttribute(o,4));g.instanceCount=count
 let m=new T.MeshLambertMaterial({side:T.DoubleSide,color:0xffffff,alphaTest:.4,alphaToCoverage:true})
 m.userData={cam:{value:new T.Vector2()},span:{value:GRASS*2},press:{value:Array.from({length:6},()=>new T.Vector3(1e5,1e5,0))}}
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,riverU,{uNoise:{value:Gfx.noise},uH:{value:heightTex},uCam:m.userData.cam,uSpan:m.userData.span,uPress:m.userData.press,uTrod:{value:trodTex},uTuft:{value:Gfx.tuft},uTime:Gfx.share.time,uZone:Gfx.share.zone,uSnow:Gfx.share.snow})
  s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
   attribute vec4 off;attribute vec2 aLeaf;varying vec2 vTu;uniform sampler2D uTrod;uniform vec2 uCam;uniform vec3 uPress[6],uZone;uniform float uTime,uSpan,uSnow;varying vec3 vGr;
   ${landGLSL}${riverGLSL}${heightGLSL}`)
  .replace('#include <begin_vertex>',`
   float S=uSpan;vec2 c=mod(off.xy*S-uCam,S)-S*.5+uCam;
   vec4 n1=texture2D(uNoise,c*.0063),n2=texture2D(uNoise,c*.047);
   int id=cropId(c+(n2.rg-.5)*7.);bool fv;vec2 fa;float rv=rivD(c),hub=max(smoothstep(150.,104.,hubD(c)+(n1.g-.5)*46.),smoothstep(50.,36.,rv));
   float k=mix(cropH(id),.8,hub);float rd=min(roadD(c)-1.8*smoothstep(34.,26.,rv),rv<78.?fordD(c,fv,fa):99.)+(n2.r-.5)*3.2; // у моста трава отступает, чтобы не торчать сквозь настил
   k*=mix(.25,1.,smoothstep(.3,.62,n2.g))*(.65+.7*off.z);
   k=mix(k,.75,smoothstep(5.4,6.4,rd)*(1.-smoothstep(7.,10.,rd)));k*=smoothstep(4.9,6.3,rd);
   if(rv<36.)k=mix(k,max(k,(.35+1.5*off.z*n2.g)*smoothstep(4.9,6.3,rd)),smoothstep(30.,18.,rv))*smoothstep(12.4,15.,rv+(n2.g-.5)*3.); // осока у воды выше, но не на съездах, в воде травы нет
   vec3 cw=crater(c);if(cw.z>.1&&rv>23.)k*=smoothstep(1.05,2.1,length(cw.xy)/cw.z);
   k*=1.-smoothstep(S*.36,S*.5,length(c-uCam));
   for(int i=0;i<6;i++)k*=mix(.16,1.,smoothstep(2.6,4.,length(c-uPress[i].xy)));
   k*=1.-.92*smoothstep(.25,.7,texture2D(uTrod,c/112.).r); // колея примята
   if(max(abs(c.x),abs(c.y))>718.)k=0.;k*=1.-smoothstep(-2.5,1.5,length(c-uZone.xy)-uZone.z);
   float a=off.w*6.283;mat2 rot=mat2(cos(a),-sin(a),sin(a),cos(a));
   vec3 transformed=vec3(rot*position.xz*(.17+.83*min(k*1.25,1.1)),position.y*(.09+k*.60)).xzy;
   float wv=sin(uTime*1.7+c.x*.16+c.y*.11)*.5+sin(uTime*3.1+c.x*.7)*.18;
   transformed.xz+=vec2(.11,.07)*wv*position.y*k;
   transformed+=vec3(c.x,gy(c)-.03,c.y);if(k<.21)transformed=vec3(c.x,-900.,c.y); // выродившиеся травинки мерцали точками
   // На лугу трава с бурьяном, на высоких хлебах метёлки, на низких полях стерня
   float pick=fract(off.w*7.31+off.z*3.7),tall=mix(cropH(id),.8,max(hub,1.-smoothstep(7.,11.,rd)));
   int sort=k<.42?(tall<.6&&pick<.7?2:0):tall>1.3?(pick<.60?1:0):tall<.6?(pick<.60?2:0):(pick<.12?3:pick<.24?1:0);
   vTu=(vec2(fract(off.w*13.7)<.5?aLeaf.x:1.-aLeaf.x,aLeaf.y)+vec2(sort&1,sort>>1))*.5;
   vec3 mead=mix(vec3(.060,.060,.035),vec3(.135,.118,.066),n1.r*.65+n2.g*.45);
   vGr=mix(cropC(id)*1.1,mead*1.12,max(hub,1.-smoothstep(7.,11.,rd)))*(.75+.55*off.z)*mix(.80,1.28,position.y);
   // Из-под снега торчит сухой бурый стебель, у земли он в снегу
   if(uSnow>0.)vGr=mix(vec3(.40,.42,.46),vec3(.150,.112,.070)*(.55+.8*off.z),smoothstep(-.05,.30,position.y));`)
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#undef OPAQUE\n#include <common>\nvarying vec3 vGr;varying vec2 vTu;uniform sampler2D uTuft;')
  // Рисунок делим на его средний цвет: тон задаёт поле. Дальние уровни текстуры теряют плотность, возвращаем её
  .replace('#include <color_fragment>','vec4 tf=texture2D(uTuft,vTu);float tl=dot(tf.rgb,vec3(.3,.6,.1))/.107;tl/=1.+max(0.,tl-1.3)*.55;diffuseColor.rgb*=vGr*mix(vec3(tl),tf.rgb/vec3(.133,.105,.041),.30);')
  .replace('#include <alphatest_fragment>',`vec2 mt=vTu*vec2(1024.,512.);float ml=max(0.,.5*log2(max(dot(dFdx(mt),dFdx(mt)),dot(dFdy(mt),dFdy(mt)))));
   vec3 fn=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));float ga=tf.a*(1.+ml*.34)*smoothstep(.06,.30,abs(dot(fn,normalize(vViewPosition))));
   diffuseColor.a=clamp((ga-.4)/max(fwidth(ga),.02)+.5,0.,1.);if(diffuseColor.a<.02)discard;`)
  .replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0','1.0'))
 }
 let mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.receiveShadow=true
 return mesh
}
function updateGrass(cam,t,near){
 if(!grassMesh)return
 let f=new T.Vector3(0,0,-1).applyQuaternion(cam.quaternion),u=grassMesh.material.userData,half=quality?GRASS:GRASS*.5,k=half*.62/max(.2,hypot(f.x,f.z));u.span.value=half*2
 u.cam.value.set(cam.position.x+f.x*k,cam.position.z+f.z*k)
 let l=[t,...near.filter(a=>a!==t)];for(let i=0;i<6;i++)l[i]?u.press.value[i].set(l[i].x,l[i].z,0):u.press.value[i].set(1e5,1e5,0)
}
// Провода. Вдали толщина не меньше пикселя, но провод бледнеет, иначе он рассыпается на штрихи. Камера висит на их высоте, поэтому вплотную к ней провод исчезает
const WIRE=.014,wireMat=new T.MeshBasicMaterial({color:0x0d0f11,transparent:true,depthWrite:false})
wireMat.onBeforeCompile=s=>{
 s.uniforms.uPx=Gfx.share.px
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uPx;varying vec3 vWire;')
 .replace('#include <begin_vertex>',`vec3 transformed=position;transformed.xy*=max(1.,length((modelViewMatrix*instanceMatrix*vec4(0.,0.,position.z,1.)).xyz)*uPx/${WIRE});`)
 .replace('#include <project_vertex>','#include <project_vertex>\nvWire=mvPosition.xyz;')
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uPx;varying vec3 vWire;')
 .replace('#include <color_fragment>','float wd=length(vWire);diffuseColor.a*=smoothstep(1.5,5.,wd)*clamp(.032/(wd*uPx),.22,1.);')
}
function addDetail(scene,w){
 let list=[]
 for(let n=0;n<w.poles.length-1;n++)for(let k of [-1,1])for(let j=0;j<6;j++){
  let z=w.poles[n].z,Z=w.poles[n+1].z,L=(Z-z)/6,u=j/6,v=(j+1)/6,y0=ground(7.5,z)+8.25,y1=ground(7.5,Z)+8.25,sag=1.3*sq((Z-z)/42),a=mix(y0,y1,u)-sin(u*PI)*sag,b=mix(y0,y1,v)-sin(v*PI)*sag,o={x:7.5+k,z:z+(j+.5)*L,i:list.length,L}
  tmp.position.set(o.x,(a+b)/2,o.z);tmp.rotation.set(Math.atan((a-b)/L),0,0);tmp.scale.set(WIRE,WIRE,hypot(L,a-b));tmp.updateMatrix();o.mat=tmp.matrix.clone();list.push(o)
  for(let q of [w.poles[n],w.poles[n+1]])q?.wires.push(o)
 }
 let m=new T.InstancedMesh(shapes.box,wireMat,list.length);for(let o of list){m.setMatrixAt(o.i,o.mat);o.mesh=m}
 m.renderOrder=-1;scene.add(m)
}
// ---------- Вороньё ----------
// Две стаи сидят на полях впереди и взлетают от машин и выстрелов, третья кружит в небе между машиной и серединой круга. На бой не влияет, ночью птиц нет
const crows=(()=>{
 const TRIS=11,FIELD=11,SKY=10,N=FIELD*2+SKY,pos=new Float32Array(N*TRIS*9),geo=new T.BufferGeometry(),attr=new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',attr);const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({color:0x08090b,side:T.DoubleSide}));mesh.frustumCulled=false
 let list=[],world=null,dice=0,cry=null
 const r=()=>wob(++dice*1.37+.21),rr=(a,b)=>a+(b-a)*r()
 // Птица: x вправо, y вверх, z назад. Плечо, локоть и конец крыла задаёт взмах; у сидящей крылья сложены вдоль спины
 // точки: 0 клюв, 1–2 бока, 3 спина, 4 брюхо, 5 огузок, 6–7 хвост, дальше крылья
 const w2=new Float32Array(18*3),tri=[[0,1,5],[0,5,2],[0,3,5],[0,5,4],[5,6,7],[8,9,10],[10,9,11],[9,12,11],[13,14,15],[15,14,16],[14,17,16]]
 function shape(sit,beat,sweep){ // beat: взмах −1…1
  const p=(i,x,y,z)=>{w2[i*3]=x;w2[i*3+1]=y;w2[i*3+2]=z},f=sit?1.5:1
  p(0,0,sit?.05:0,-.27);p(1,-.055*f,0,-.03);p(2,.055*f,0,-.03);p(3,0,.055*f,-.04);p(4,0,-.055*f,-.02);p(5,0,0,.15);p(6,sit?-.03:-.075,0,.31);p(7,sit?.03:.075,0,.31)
  for(const [k,b] of [[-1,8],[1,13]]){
   if(sit){p(b,k*.07,.07,-.10);p(b+1,k*.105,.01,.03);p(b+2,k*.07,-.05,.04);p(b+3,k*.06,-.02,.16);p(b+4,k*.03,.0,.33);continue}
   const e=.27*sin(beat*.95),t=e+.36*sin(beat*1.25-.1),c=1-.25*abs(beat)
   p(b,k*.045,.02,-.12);p(b+1,k*.29*c,e,-.15+sweep*.05);p(b+2,k*.045,.02,.08);p(b+3,k*.28*c,e-.01,.08);p(b+4,k*.64*c,t,.02+sweep*.16)
  }
 }
 let n=0
 function put(b,s){ // точки птицы в мир
  const cy=cos(b.yaw),sy=sin(b.yaw),cp=cos(b.pitch),sp=sin(b.pitch),cr=cos(b.roll),sr=sin(b.roll),z=b.size*s
  for(const f of tri)for(const i of f){
   let x=w2[i*3]*z,y=w2[i*3+1]*z,q=w2[i*3+2]*z,a=x*cr-y*sr,h=x*sr+y*cr;x=a;y=h*cp-q*sp;q=h*sp+q*cp // крен, потом тангаж
   pos[n++]=b.x+x*cy-q*sy;pos[n++]=b.y+y;pos[n++]=b.z+x*sy+q*cy
  }
 }
 function flock(sky){return {sky,mode:'none',at:0,cx:0,cz:0,H:sky?rr(17,24):rr(18,27),R:sky?rr(24,32):rr(14,22),spin:r()<.5?1:-1,birds:Array.from({length:sky?SKY:FIELD},()=>({x:0,y:0,z:0,vx:0,vy:0,vz:0,yaw:0,pitch:0,roll:0,size:rr(1.25,1.6),a:r(),b:r(),c:r(),sit:false,wait:0,beat:r()*9,peck:0}))}}
 const free=(w,x,z,q)=>abs(x)<650&&abs(z)<650&&!nearBlocks(w,x,z,q,()=>true)
 // Садимся на открытое место впереди игрока, где-нибудь за сотню метров: оттуда птицы ещё чёрные точки, и видно, как к ним подъезжаешь
 function place(f,s,t,yaw,near,far){
  for(let k=0;k<14;k++){
   const a=yaw+rr(-1.15,1.15),d=rr(near,far),x=t.x+sin(a)*d,z=t.z-cos(a)*d
   if(!free(s.world,x,z,14)||hypot(x-s.zone.x,z-s.zone.z)>s.zone.r-14||s.tanks.some(u=>u.hp>0&&hypot(u.x-x,u.z-z)<60))continue
   f.cx=x;f.cz=z;return true
  }
  return false
 }
 const spot=(f,b)=>{const a=b.a*TAU,d=1.5+b.b*7;return [f.cx+cos(a)*d,f.cz+sin(a)*d*.7]}
 function perch(f){for(const b of f.birds){const [x,z]=spot(f,b);Object.assign(b,{x,z,y:ground(x,z),vx:0,vy:0,vz:0,yaw:b.c*TAU,pitch:0,roll:0,sit:true})}f.mode='sit'}
 function hang(f){for(const b of f.birds){const a=b.a*TAU,d=f.R*(.55+.9*b.b);Object.assign(b,{x:f.cx+cos(a)*d,z:f.cz+sin(a)*d,vx:-sin(a)*8*f.spin,vz:cos(a)*8*f.spin,vy:0,sit:false,wait:-9,go:0});b.y=ground(f.cx,f.cz)+f.H*(.75+.5*b.c)}f.mode='air';f.until=1e9}
 function scare(f,from,now){
  const away=bearing(from,{x:f.cx,z:f.cz});f.mode='air';f.at=now;f.until=now+rr(17,27)
  for(const b of f.birds){const d=hypot(b.x-from.x,b.z-from.z),a=away+(b.a-.5)*1.7;b.wait=now+.05+b.b*.45+max(0,d-26)*.02;b.go=a}
  f.cx+=sin(away)*36;f.cz-=cos(away)*36;cry={x:from===f?f.cx:f.birds[0].x,z:f.birds[0].z,at:now}
 }
 function threat(f,s){
  const p={x:f.cx,z:f.cz};for(const u of s.tanks)if(u.hp>0){const d=dist(u,p);if(d<30+min(14,abs(u.v))||d<130&&s.time-u.shot<.15)return u}
  for(const e of s.fx)if((e.type==='blast'||e.type==='collapse')&&s.time-e.at<.2&&dist(e,p)<170)return e
 }
 function fly(f,b,now,dt){
  let tx,ty,tz,hard=1.5
  if(f.mode==='land'){
   const [hx,hz]=spot(f,b),dx=hx-b.x,dz=hz-b.z,d=hypot(dx,dz),low=ground(b.x,b.z),k=min(9,1+d*.55)
   if(d<.9&&b.y-low<.5){Object.assign(b,{y:ground(b.x,b.z),vx:0,vy:0,vz:0,pitch:0,roll:0,sit:true});return}
   tx=dx/(d||1)*k;tz=dz/(d||1)*k;ty=clamp((low+min(f.H,d*.42)+.1-b.y)*.9,-4.2,2.5);hard=2.4;b.brake=clamp(1-d/9,0,1)
  }else{
   const dx=b.x-f.cx,dz=b.z-f.cz,d=hypot(dx,dz)||1,R=f.R*(.55+.9*b.b),pull=clamp((R-d)*.09,-1.1,1.1),k=8.2+1.6*b.c
   tx=(-dz/d*f.spin+dx/d*pull)*k;tz=(dx/d*f.spin+dz/d*pull)*k
   const rise=now-b.wait;if(rise<2.2){const m=1-rise/2.2;tx=mix(tx,sin(b.go)*8,m);tz=mix(tz,-cos(b.go)*8,m)}
   ty=clamp((ground(b.x,b.z)+f.H*(.75+.5*b.c)+2.4*sin(now*.23+b.a*9)-b.y)*.45,-2.2,4.4);b.brake=0
  }
  const k=min(1,dt*hard);b.vx+=(tx-b.vx)*k;b.vy+=(ty-b.vy)*k;b.vz+=(tz-b.vz)*k;b.x+=b.vx*dt;b.y=max(ground(b.x,b.z)+.05,b.y+b.vy*dt);b.z+=b.vz*dt
  const flat=hypot(b.vx,b.vz),yaw=flat>.4?atan2(b.vx,-b.vz):b.yaw,turn=wrap(yaw-b.yaw);b.yaw=yaw;b.roll+=(clamp(turn/max(dt,.004)*.42,-.75,.75)-b.roll)*min(1,dt*4);b.pitch=clamp(Math.atan2(b.vy,flat+2)*.8+b.brake*.7,-.6,1)
  const work=clamp(.55+b.vy*.22+b.brake,.0,1),glide=b.vy<.8&&!b.brake&&sin(now*.42+b.a*TAU)>.35?0:1;b.lift=(b.lift??1)+(max(work,.35)*glide-(b.lift??1))*min(1,dt*3);b.beat+=dt*(17+15*work+5*b.c)
 }
 return {
  mesh,get cry(){return cry},
  reset(s){world=s.world;dice=(s.seed||1)%997*31;list=[flock(0),flock(0),flock(1)];mesh.visible=false;cry=null},
  update(s,t,yaw,menu,dt){
   if(world!==s.world)return
   n=0;const now=visualTime;dt=min(dt,.05)
   if(!Gfx.sky.now.night)for(const f of list){
    if(f.sky){
     const a=menu?yaw+.3:bearing(t,s.zone),q=menu?95:min(80,dist(t,s.zone)),x=t.x+sin(a)*q,z=t.z-cos(a)*q,d=hypot(x-f.cx,z-f.cz)
     if(f.mode==='none'||d>260){f.cx=x;f.cz=z;hang(f)}else if(d>1){const k=min(1,6*dt/d);f.cx+=(x-f.cx)*k;f.cz+=(z-f.cz)*k}
    }else{
     const d=hypot(f.cx-t.x,f.cz-t.z)
     if(f.mode==='none'||d>330){if(!(f.next>now)){f.next=now+1.5;if(place(f,s,t,yaw,f.mode==='none'?70:150,f.mode==='none'?190:240))perch(f)}if(f.mode==='none')continue}
     if(f.mode==='sit'){const u=threat(f,s);if(u)scare(f,u,now)}
     else if(f.mode==='air'&&now>f.until){f.until=now+3;const keep=[f.cx,f.cz];if(place(f,s,{x:f.cx,z:f.cz},rr(0,TAU),30,110)){f.mode='land'}else [f.cx,f.cz]=keep}
     else if(f.mode==='land'){const u=threat(f,s);if(u){for(const b of f.birds)b.sit=false;scare(f,u,now)}else if(f.birds.every(b=>b.sit))f.mode='sit'}
    }
    for(const b of f.birds){
     if(b.sit&&f.mode==='air'&&now>=b.wait){b.sit=false;b.vx=sin(b.go)*2;b.vz=-cos(b.go)*2;b.vy=3.2;b.yaw=b.go;b.lift=1}
     if(b.sit){ // клюёт, оглядывается, иногда поворачивается
      const k=sin(now*.7+b.a*40)*sin(now*.31+b.b*17),peck=k>.35?max(0,sin(now*7+b.c*9)):0;b.pitch+=((peck>.2?-.75:.42)-b.pitch)*min(1,dt*9);if(sin(now*.9+b.c*31)>.985)b.yaw+=dt*4
      shape(true,0,0);const y=b.y;b.y=y+.15*b.size;put(b,1);b.y=y
     }else{fly(f,b,now,dt);shape(false,sin(b.beat)*(b.lift??1)+.12,1-(b.lift??1));put(b,1)}
    }
   }
   mesh.visible=n>0;geo.setDrawRange(0,n/3);attr.needsUpdate=n>0
  }
 }
})()
