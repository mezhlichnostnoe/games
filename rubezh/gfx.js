'use strict'
// Графическое ядро «Рубежа»: процедурные текстуры, материалы, туман, небо, постобработка.
// Внешних файлов нет, поэтому игра открывается и по file://.
const T=THREE
const SURF={paint:0,plaster:1,planks:2,shingle:3,sheet:4,bark:5,brick:6,steel:7}
const Gfx=(()=>{
 const sunDir=new T.Vector3(-.70,.46,.52).normalize()
 const share={time:{value:0},wind:{value:1},glint:{value:1e3},rain:{value:0},snow:{value:0},px:{value:.0013},zone:{value:new T.Vector3(0,0,1e5)},smoke:{value:0},edge:{value:.42},now:{value:0},yard:new Float32Array(4),turn:new Float32Array(4),flare:new Float32Array(4),lamp:new Float32Array(4),beam:new Float32Array(4)}
 // ---------- Дела, которые меню не ждёт ----------
 // Меню появляется сразу, а мир готовится за ним порциями (raise в scene.js). bake: фактуры, которые считает сама страница.
 // whenArt: дела, которым нужен файл моделей art.js, он едет отдельно от остального кода
 const oven=[],queue=[],artHere=()=>typeof ART_DATA!=='undefined',whenArt=f=>{if(artHere())f();else queue.push(f)}
 function openArt(){while(queue.length)queue.shift()()}
 addEventListener('rubezh:art',openArt)
 function* bake(){while(oven.length){yield;if(oven[0].next().done)oven.shift()}} // начатое доделает следующий мир, если этот бросили
 // Пустая текстура с повтором, точки в неё кладёт отложенная работа
 const blank=(d,S)=>{const t=new T.DataTexture(d,S,S);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;return t}
 // ---------- Шум с бесшовным повтором ----------
 function tileNoise(size,cells,seed){
  let R=rng(seed),g=new Float32Array(cells*cells),out=new Float32Array(size*size)
  for(let i=0;i<g.length;i++)g[i]=R()
  let s=t=>t*t*(3-2*t)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   let u=x/size*cells,v=y/size*cells,i=floor(u),j=floor(v),a=s(u-i),b=s(v-j),i1=(i+1)%cells,j1=(j+1)%cells
   out[y*size+x]=(g[j*cells+i]*(1-a)+g[j*cells+i1]*a)*(1-b)+(g[j1*cells+i]*(1-a)+g[j1*cells+i1]*a)*b
  }
  return out
 }
 function fbm(size,cells,seed,oct=4){
  let out=new Float32Array(size*size),amp=.5,sum=0
  for(let o=0;o<oct&&cells<=size;o++,cells*=2,amp*=.5){
   let n=tileNoise(size,cells,seed+o*17);sum+=amp
   for(let i=0;i<out.length;i++)out[i]+=n[i]*amp
  }
  for(let i=0;i<out.length;i++)out[i]/=sum
  return out
 }
 // R — яркость (0,5 нейтрально), G — высота для рельефа, B — шероховатость, A — потёртость
 function* surfaces(tex){
  const S=256,L=9,data=tex.image.data
  let soft=fbm(S,4,11),fine=fbm(S,32,23,3),grain=fbm(S,8,37,5),spots=fbm(S,12,71,3)
  let stretched=(x,y,kx,ky,src)=>src[((y*ky)%S)*S+((x*kx)%S)]
  let hash=n=>{let v=sin(n*127.1+31.7)*43758.5453;return v-floor(v)}
  for(let l=0;l<L;l++){yield;for(let y=0;y<S;y++)for(let x=0;x<S;x++){
   let i=y*S+x,c=.5,h=.5,r=.8,w=0,s=soft[i]-.5,f=fine[i]-.5
   if(l===0){c+=s*.14+f*.06;h+=f*.1;r=.62+s*.2;w=spots[i]}
   if(l===1){
    c+=s*.24+f*.16;h=.5+f*.6;r=.95
    if(abs(grain[i]-.5)<.006&&soft[i]>.52){c-=.16;h-=.3}
    w=spots[i]
   }
   if(l===2){ // вертикальные доски
    let b=floor(x/32),e=x%32,k=stretched(x,y,4,1,grain)-.5
    c+=(hash(b+2)-.5)*.2+k*.36+s*.14;h=.62+k*.3
    let end=(y+floor(hash(b)*S))%S
    if(e<2||e>30){c*=.5;h=.05}else if(end<2){c*=.6;h=.2}
    r=.9;w=spots[i]
   }
   if(l===3){ // черепица: восемь рядов
    let row=floor(y/32),e=y%32,xx=(x+(row%2)*16)%S,k=floor(xx/32),q=xx%32
    c+=(hash(row*19+k*7)-.5)*.3+f*.2+s*.2
    h=.2+.65*(1-e/32)+.12*sin(q/32*PI)
    if(q<2){c*=.62;h-=.25} if(e>28)c*=.6
    r=.86;w=spots[i]
   }
   if(l===4){ // профлист и ржавчина
    h=.5+.45*sin(x/S*TAU*8);c+=(h-.5)*.2+s*.2+f*.08
    let rust=clamp((soft[i]+stretched(x,y,2,1,grain)*.5-.80)*5,0,1)
    r=.45+rust*.5;w=rust
   }
   if(l===5){let k=stretched(x,y,4,1,grain)-.5;c+=k*.8+f*.2;h=.5+k*1.5;r=.97}
   if(l===6){
    let row=floor(y/32),e=y%32,xx=(x+(row%2)*32)%S,q=xx%64,k=floor(xx/64)
    c+=(hash(row*13+k*5)-.5)*.34+f*.24;h=.75+f*.3
    if(e<3||q<3){c=.60+f*.14;h=.15} r=.93
   }
   if(l===7){ // броня: литьё, сколы, подтёки
    c+=s*.12+f*.13;h=.5+f*.42+s*.1;r=.6+f*.22+s*.16
    w=clamp((spots[i]*.6+fine[i]*.55-.66)*9,0,1)
    let drip=stretched(x,y,4,1,soft);if(drip>.62)c-=(drip-.62)*.5
   }
   if(l===8){ // камень: слои и лишайник
    let k=stretched(x,y,1,3,grain)-.5;c+=s*.30+k*.26+f*.16;h=.5+k*1.1+f*.5+s*.5;r=.93;w=clamp((spots[i]-.60)*6,0,1);if(w>.1)c+=w*.10
   }
   let o=(l*S*S+i)*4
   data[o]=clamp(c,0,1)*255;data[o+1]=clamp(h,0,1)*255;data[o+2]=clamp(r,0,1)*255;data[o+3]=clamp(w,0,1)*255
  }}
  tex.needsUpdate=true
 }
 function* noiseMap(t){
  const S=256,d=t.image.data,a=fbm(S,4,5,6),b=fbm(S,8,91,5),c=fbm(S,32,131,3),e=fbm(S,4,211,3)
  let st=n=>clamp((n-.5)*1.7+.5,0,1)*255
  for(let i=0;i<S*S;i++){d[i*4]=st(a[i]);d[i*4+1]=st(b[i]);d[i*4+2]=st(c[i]);d[i*4+3]=st(e[i])}
  t.needsUpdate=true
 }
 const surf=new T.DataArrayTexture(new Uint8Array(256*256*4*9),256,256,9),noise=blank(new Uint8Array(256*256*4),256)
 surf.wrapS=surf.wrapT=T.RepeatWrapping;surf.minFilter=T.LinearMipmapLinearFilter;surf.magFilter=T.LinearFilter;surf.generateMipmaps=true;surf.anisotropy=8
 oven.push(noiseMap(noise),surfaces(surf))

 // ---------- Туман: расстояние, высота, подсветка у солнца ----------
 const haze=new T.Color(.232,.246,.250)
 // Погода: у каждой карты своя и вся мрачная. Цвета линейные: haze даль, lit и dark светлые и тёмные места туч, disc просвет у солнца.
 // ember 1: туман у солнца горит рыжим (число едет в целой части плотности тумана, чтобы не заводить ещё одну настройку во всех материалах)
 const weathers=[
  {name:'rain',haze:[.232,.246,.250],lit:[.330,.350,.365],dark:[.060,.068,.082],disc:[.62,.50,.34],low:.46,thick:.0027,veil:.20,ember:0,sun:0xd9d0c0,power:1.7,top:0xb4bcc2,under:0x5a5246,fill:2.1,rain:.72,gust:0,wind:1,storm:0,glint:.60},
  {name:'storm',haze:[.150,.166,.180],lit:[.215,.236,.262],dark:[.026,.031,.043],disc:[.14,.14,.14],low:.46,thick:.0034,veil:.20,ember:0,sun:0xb4c2d0,power:1.35,top:0xa9b6c6,under:0x54514a,fill:2.25,rain:1,gust:1,wind:2.1,storm:1,glint:.24},
  {name:'fog',haze:[.205,.214,.214],lit:[.262,.272,.272],dark:[.150,.160,.165],disc:[.20,.185,.15],low:.40,thick:.0078,veil:.85,ember:0,sun:0xcfcabf,power:1.0,top:0xb9bfc0,under:0x5c564a,fill:2.25,rain:0,gust:0,wind:.45,storm:0,glint:.22},
  {name:'dusk',haze:[.150,.136,.138],lit:[.205,.172,.168],dark:[.030,.032,.043],disc:[1.15,.27,.045],low:.09,thick:.0027,veil:.09,ember:1,sun:0xff9258,power:3.1,top:0xa0a8ba,under:0x5c483a,fill:2.6,rain:0,gust:0,wind:1.2,storm:0,glint:2.4},
  // Первый снег: поле белое, пашня полосами, дороги и воронки чёрные, у огня снег тает
  {name:'snow',haze:[.225,.240,.258],lit:[.335,.352,.372],dark:[.118,.132,.154],disc:[.34,.30,.24],low:.42,thick:.0040,veil:.42,ember:0,sun:0xd6dae0,power:1.15,top:0xaebaca,under:0x7e858c,fill:1.75,rain:0,gust:.15,wind:1.25,storm:0,glint:.16,snow:1},
  // Ночь: слабая луна за тучами, по очереди взлетают осветительные ракеты (scene.js, flares), горят фары
  {name:'night',haze:[.036,.045,.061],lit:[.058,.072,.097],dark:[.009,.012,.018],disc:[.20,.25,.34],low:.42,thick:.0031,veil:.16,ember:0,sun:0x9fb8dc,power:1.75,top:0x8ea6cc,under:0x353a45,fill:1.6,rain:0,gust:0,wind:.8,storm:0,glint:1.6,night:1}
 ]
 const sky={uSun:{value:sunDir.clone()},uHaze:{value:haze.clone()},uLit:{value:new T.Color()},uDark:{value:new T.Color()},uDisc:{value:new T.Color()},uEmber:{value:0},uVeil:{value:.2},uFlash:{value:new T.Vector4(1,0,0,0)},uFar:{value:new T.Vector3(1,0,0)},now:weathers[0]}
 function setWeather(i){
  let w=sky.now=weathers[i];sunDir.set(-.70,max(.30,w.low),.52).normalize();sky.uSun.value.set(-.70,w.low,.52).normalize()
  for(let [u,k] of [['uHaze','haze'],['uLit','lit'],['uDark','dark'],['uDisc','disc']])sky[u].value.setRGB(...w[k]);sky.uEmber.value=w.ember;sky.uVeil.value=w.veil;sky.uFlash.value.z=sky.uFar.value.z=0;share.wind.value=w.wind;share.rain.value=w.rain;share.snow.value=w.snow||0
  return w
 }
 // Ночной свет для всех материалов сразу. fogFlare: место ракеты и сила; fogLamp: фара своей машины и сила; fogBeam: куда она светит. fogYard: фонари ближайшей мастерской или маячок летучки и сила; fogTurn: как площадка повёрнута и далеко ли столбы, у маячка куда смотрит луч, −1 это красный огонь на ящике
 // three.js копирует настройки шейдера каждому материалу, но массив чисел передаёт по ссылке. Поэтому хватает заготовок, а менять можно в одном месте
 const night={fogFlare:{value:share.flare},fogLamp:{value:share.lamp},fogBeam:{value:share.beam},fogYard:{value:share.yard},fogTurn:{value:share.turn}}
 for(let s of [...Object.values(T.ShaderLib).map(s=>s.uniforms),T.UniformsLib.fog])if(s.fogColor)Object.assign(s,night)
 // Сияние ракеты в дымке: сколько света рассеялось на пути взгляда v длиной d
 const flareGLSL=`uniform vec4 fogFlare;const vec3 flareC=vec3(1.,.90,.72);
 vec3 flareHaze(vec3 v,float d){vec3 o=cameraPosition-fogFlare.xyz;float b=dot(o,v),h=sqrt(max(dot(o,o)-b*b,6.));return flareC*fogFlare.w*.62*(atan((d+b)/h)-atan(b/h))/h;}`
 { // Ракета светит точкой, а не как солнце: рядом ярко, за триста метров темно. Тени от неё считает та же карта, что и солнечные
  let k='lights_fragment_begin',o='getDirectionalLightInfo( directionalLight, directLight );';if(!T.ShaderChunk[k].includes(o))throw Error('нет '+o)
  T.ShaderChunk[k]=T.ShaderChunk[k].replace(o,o+`
  #ifdef USE_FOG
  if(fogFlare.w>0.){vec3 fl=fogFlare.xyz-cameraPosition-vFogP;float f2=dot(fl,fl);directLight.direction=normalize((viewMatrix*vec4(fl,0.)).xyz);directLight.color*=min(1.8,1.3e4/(f2+3.4e3));}
  #endif`)+`
  #if defined(USE_FOG)&&defined(RE_Direct)
  if(fogLamp.w>0.){vec3 lv=fogLamp.xyz-cameraPosition-vFogP;float l2=dot(lv,lv);vec3 ln=lv*inversesqrt(l2);float co=smoothstep(.74,.97,-dot(ln,fogBeam.xyz));
   if(co>0.){directLight.direction=normalize((viewMatrix*vec4(ln,0.)).xyz);directLight.color=vec3(1.,.82,.54)*(fogLamp.w*co*co*1500./(l2+130.));directLight.visible=true;RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);}}
  if(fogFlare.w>0.)reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(.7)); // иначе крыша под нужным углом горит белым листом
  if(fogYard.w>0.){vec3 yp=cameraPosition+vFogP-fogYard.xyz,yl=-yp;float yk=1.;
   if(fogTurn.z>0.){vec2 q=vec2(yp.x*fogTurn.x+yp.z*fogTurn.y,yp.z*fogTurn.x-yp.x*fogTurn.y),n=vec2(q.x<0.?-1.:1.,q.y<0.?-1.:1.)*fogTurn.z-q;yl.xz=vec2(n.x*fogTurn.x-n.y*fogTurn.y,n.x*fogTurn.y+n.y*fogTurn.x);}
   else if(fogTurn.z>-.5)yk=.10+pow(max(dot(yp.xz,fogTurn.xy)/max(length(yp.xz),.01),0.),22.)*2.6;
   float y2=dot(yl,yl),yf=max(0.,1.-y2/1300.);
   if(yf>0.){directLight.direction=normalize((viewMatrix*vec4(yl,0.)).xyz);directLight.color=(fogTurn.z>0.?vec3(1.,.70,.36)*210./(y2+12.):fogTurn.z<-.5?vec3(1.,.055,.02)*330./(y2+16.):vec3(1.,.40,.06)*380./(y2+30.))*(yk*yf*yf*fogYard.w);directLight.visible=true;RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);}}
  #endif`
 }
 const V=v=>'vec3('+[v.x??v.r,v.y??v.g,v.z??v.b].map(n=>n.toFixed(4)).join()+')'
 T.ShaderChunk.fog_pars_vertex='#ifdef USE_FOG\n varying vec3 vFogP;\n#endif'
 T.ShaderChunk.fog_vertex='#ifdef USE_FOG\n vFogP=transpose(mat3(viewMatrix))*mvPosition.xyz;\n#endif'
 T.ShaderChunk.fog_pars_fragment='#ifdef USE_FOG\n uniform vec3 fogColor;uniform float fogDensity;varying vec3 vFogP;uniform vec4 fogLamp,fogBeam,fogYard,fogTurn;'+flareGLSL+'\n#endif'
 T.ShaderChunk.fog_fragment=`#ifdef USE_FOG
  float fogD=length(vFogP);vec3 fogV=vFogP/max(fogD,.01);
  float fogY=cameraPosition.y+vFogP.y;
  float fogE=floor(fogDensity+.0001),fogK=1.-exp(-pow(fogD*(fogDensity-fogE),1.35));
  float low=exp(-max(fogY+3.,0.)*.16)*smoothstep(60.,360.,fogD)*.55;
  fogK=clamp(fogK+low*(1.-fogK),0.,1.);
  float fogS=pow(max(dot(fogV,${V(sunDir)}),0.),5.);
  gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor*mix(vec3(1.),mix(vec3(2.03,1.71,1.40),vec3(3.4,1.45,.80),fogE),fogS*.45),fogK);
  if(fogFlare.w>0.)gl_FragColor.rgb+=flareHaze(fogV,fogD);
 #endif`

 // ---------- Единый материал поверхностей ----------
 // aSurf: целая часть — слой текстуры, дробная — глянец.
 // Следы попаданий. Каждый задан точкой и направлением снаряда в осях корпуса или башни, поэтому ложится на любую поверхность,
 // повёрнутую к стрелку, и на наклонном листе вытягивается сам. uHit: точка и время, uHitDir: направление и вид (0 пробоина, 1 рикошет, 2 вмятина)
 const HITS=8,scarHead=`uniform vec4 uHit[${HITS}],uHitDir[${HITS}];uniform int uHitN;uniform float uNow;uniform mat3 normalMatrix;varying float vHit;vec3 hitBump=vec3(0.);float hitGlow=0.;`,scarBody=`
    if(uHitN>0&&vHit>.5){vec3 N=normalize(vLN);for(int i=0;i<${HITS};i++){
     if(i>=uHitN)break;
     vec3 c=uHit[i].xyz,d=uHitDir[i].xyz,v=vLP-c;float al=dot(v,d),face=-dot(N,d);if(abs(al)>1.7||face<.10)continue;
     vec3 q=v-al*d;float r=length(q);if(r>.8)continue;
     float kind=uHitDir[i].w,hot=max(0.,exp(-max(0.,uNow-uHit[i].w)*1.1)-.02),seen=smoothstep(.10,.32,face);
     vec3 hu=normalize(vec3(d.z,0.,-d.x)),hw=cross(hu,d);vec2 p=vec2(dot(q,hu),dot(q,hw)),dp=p/max(r,.001),sd=c.xz*.71+c.y;
     float n1=texture2D(uNoise,p*1.7+sd).r,n2=texture2D(uNoise,dp*.19+sd.yx).g,n3=texture2D(uNoise,p*5.3+sd).b;
     if(kind>.5&&kind<1.5){ // борозда от болванки: блестящий металл с содранной по краям краской
      vec3 g=v-d*(dot(v,N)/min(-.05,-face)),t=d+face*N;t=length(t)<.1?hu:normalize(t);vec3 b3=cross(N,t);float a=dot(g,t),b=dot(g,b3);
      b+=(texture2D(uNoise,vec2(a*.9,.3)+sd).g-.5)*.05;float len=(.34+.46*(1.-face))*(.8+.4*n2),w=.056*smoothstep(-.09,.09,a)*(1.-.82*clamp(a/len,0.,1.))*(.6+.8*n1)+.004,on=seen*smoothstep(-.08,-.02,a)*smoothstep(len,len*.55,a+(n3-.5)*.10);
      float gouge=smoothstep(w,w*.55,abs(b))*on,chip=smoothstep(w*2.9,w*1.5,abs(b)+n1*.05)*smoothstep(-.14,-.04,a)*smoothstep(len*1.35,len*.8,a+n2*.12)*seen;
      float line=smoothstep(.56,.70,texture2D(uNoise,vec2(b*3.1,a*.10)+sd).b)*smoothstep(.17,.05,abs(b))*smoothstep(-.05,.05,a)*smoothstep(1.05,.25,a)*seen;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.026,.023,.021),.62*seen*smoothstep(.34,.04,length(vec2(a*.55-.05,b*1.5)))*n1*1.6);
      float bare=max(chip*.8,line*.7);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.32,.30)*(.7+.6*n3),bare);sMetal=max(sMetal,bare*.7);sRough=mix(sRough,.40,bare);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.64,.60)*(.7+.5*n3),gouge);sMetal=mix(sMetal,.55,gouge);sRough=mix(sRough,.30,gouge);
      hitBump+=b3*clamp(b/w,-1.,1.)*.85*gouge;hitGlow+=hot*hot*gouge*.75*smoothstep(len*.8,0.,a)*(.4+n3);
     }else if(kind<.5){ // пробоина: чёрное отверстие, рваный светлый край, сбитая краска и нагар лучами
      float R=.072*(.86+.36*n2),hole=smoothstep(R,R*.74,r)*seen,rim=smoothstep(R*2.15,R*1.25,r)*(1.-hole)*seen,chip=smoothstep(0.,.045,.115+.17*n2+.07*(n1-.5)-r)*seen;
      float soot=smoothstep(.72,.05,r)*(.30+1.15*n2)*(.55+.7*n1)*seen;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.255,.235)*(.6+.8*n3),chip*.85);sMetal=mix(sMetal,.6,chip);sRough=mix(sRough,.46,chip);
      soot=clamp(soot,0.,.93)*(1.-rim*.8);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.017,.015,.014),soot);sMetal*=1.-soot*.8;sRough=mix(sRough,.86,soot);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.47,.44)*(.55+.9*n3),rim);sMetal=mix(sMetal,.88,rim);sRough=mix(sRough,.34,rim);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.003),hole);sMetal*=1.-hole;sRough=mix(sRough,1.,hole);sAO*=1.-hole*.96;
      float s=(r-R*1.4)/(R*.5);hitBump-=q/max(r,.001)*s*exp(-s*s)*1.25*(1.-hole);hitGlow+=hot*(smoothstep(R*1.75,R*1.05,r)*(.25+.9*n3)*seen*(1.-hole*.6)+hole*.35*hot);
     }else{ // броня выдержала: вмятина до металла, скол краски
      float R=.094*(.9+.25*n2),bowl=smoothstep(R,R*.35,r)*seen,chip=smoothstep(0.,.035,.105+.115*n2+.06*(n1-.5)-r)*seen;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.024,.021,.019),smoothstep(.46,.05,r)*.62*(.4+n2)*n1*1.5*seen);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.29,.27)*(.65+.7*n3),chip*.9);sMetal=mix(sMetal,.66,chip);sRough=mix(sRough,.42,chip);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.46,.445,.42),bowl*.75);sMetal=mix(sMetal,.85,bowl);sRough=mix(sRough,.33,bowl);
      hitBump+=q/max(r,.001)*(r/R)*smoothstep(R*1.15,R*.85,r)*.62;hitGlow+=hot*hot*bowl*.4;
     }}}`
 // Узоры камуфляжа (art/camo.py): плитка 5,2×5,2 м. Картинка раскрывается в стороне от игры и сразу уходит в видеокарту, иначе первый
 // встречный в новом узоре стоил бы 12 мс посреди боя. Пока её нет, машина в ровной краске
 const patterns=new Map(),plain=new T.Texture()
 function pattern(name){
  let t=patterns.get(name),i;if(t)return t
  t=new T.Texture();t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.wait=new Set();patterns.set(name,t)
  const u=ART_IMAGES['camo_'+name],n=quality?1024:512 // телефону хватит четверти: 1,4 МБ вместо 5,6
  const on=q=>{t.image=q;t.needsUpdate=true;if(patterns.get(name)===t)renderer.initTexture(t);t.wait.forEach(d=>{if(d.pat.value===t)d.patOn.value=1});t.wait.clear()}
  const plan=()=>{i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=c.height=n;c.getContext('2d').drawImage(i,0,0,n,n);on(c)};i.src=u} // старый браузер
  if(window.createImageBitmap)createImageBitmap(new Blob([Look.bytes(u)],{type:'image/webp'}),{resizeWidth:n,resizeHeight:n,resizeQuality:'medium'}).then(on,plan);else plan()
  return t
 }
 function dress(q,name){ // надеть узор на материал брони, без имени снять
  const d=q.userData;if(!name){d.pat.value=plain;d.patOn.value=0;return}
  let t=pattern(name);d.pat.value=t;d.patOn.value=+(t.version>0);if(!t.version)t.wait.add(d)
 }
 const undress=keep=>{for(let [n,t] of patterns)if(!keep.includes(n)){t.dispose();patterns.delete(n)}} // память видеокарты: чужие узоры прошлого боя
 function surfaceMaterial({armor=false,art=false,lift=0,tile=2,metal=0,snow=true}={}){
  let m=new T.MeshStandardMaterial({roughness:1,metalness:0,envMapIntensity:.75,vertexColors:armor||art})
  m.userData.camo={value:new T.Color(0x3c452e)};m.userData.burn={value:0};m.userData.base={value:new T.Color(0x5d6b3e)};m.userData.mark={value:new T.Color(0xf2b23c)}
  if(armor){m.userData.pat={value:plain};m.userData.patOn={value:0};m.userData.ring={value:new T.Vector2()}}
  if(armor)Object.assign(m.userData,{hitN:{value:0},hit:{value:Array.from({length:HITS},()=>new T.Vector4())},hitDir:{value:Array.from({length:HITS},()=>new T.Vector4(0,0,-1,0))}})
  m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{uSurf:{value:surf},uNoise:{value:noise},uZone:share.zone,uEdge:share.edge,uSnow:snow?share.snow:{value:0},uCamo:m.userData.camo,uBurn:m.userData.burn,uBase:m.userData.base,uMark:m.userData.mark},armor&&{uHit:m.userData.hit,uHitDir:m.userData.hitDir,uHitN:m.userData.hitN,uNow:share.now,uPat:m.userData.pat,uPatOn:m.userData.patOn,uRing:m.userData.ring})
   s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
    #ifdef USE_COLOR
    attribute float aSurf;attribute vec4 aData;uniform vec3 uBase,uMark;varying vec3 vArt;${art?'attribute vec4 iWall,iRoof,iTrim;':''}
    #endif
    varying float vSurf;varying vec3 vLP,vLN,vWP;${armor?'varying float vHit,vTone;':''}`)
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    vSurf=0.;${armor?'vTone=0.;':''}
    #ifdef USE_COLOR
     // aData: роль цвета, поверхность×10+глянец, кромка, затенение. У деталей из кода его нет, приходит (0,0,0,1)
     // Волокна дерева: +90 вдоль X, +180 вдоль Z, без прибавки вверх (art/kit.py, grain_of)
     vSurf=aSurf;vArt=vec3(aData.z/255.,1.,0.);
     if(aData.w>1.5){vArt.y=aData.w/255.;vArt.z=floor((aData.y+.5)/90.);float sk=aData.y-vArt.z*90.;vSurf=floor(sk*.1+.01)+mod(sk,10.)*.1;
      vColor.rgb=aData.x<.5?pow(color.rgb,vec3(2.2)):aData.x<1.5?uBase:aData.x<2.5?uBase*.58:uMark;${armor?'vTone=aData.x<.5||aData.x>2.5?0.:aData.x<1.5?1.:.58;':''}
      ${art?'if(aData.x>3.5){vec4 q=aData.x<4.5?iWall:aData.x<5.5?iRoof:iTrim;vColor.rgb=q.rgb*pow(color.rgb,vec3(2.2));vSurf=q.w;}':''}}
    #endif
    vLP=position;vLN=normal;${armor?'vHit=1.;':''}
    #ifdef USE_INSTANCING
     ${armor?'vHit=0.;':''}
     mat3 sim=mat3(instanceMatrix);vec3 sc=vec3(length(sim[0]),length(sim[1]),length(sim[2]));
     vLP=position*sc+fract(instanceMatrix[3].xyz*.137)*2.;vLN=normal/max(sc,vec3(.001));
    #endif
    vec4 swp=vec4(position,1.);
    #ifdef USE_INSTANCING
     swp=instanceMatrix*swp;
    #endif
    vWP=(modelMatrix*swp).xyz;
    #ifdef USE_INSTANCING_COLOR
     ${art?'if(abs(vSurf-5.)>.5)vColor.rgb*=instanceColor.rgb;/* кора своего цвета, иначе цвет листвы чернит ствол */':`float pk=floor(instanceColor.r*.5);vSurf=pk*.1;vColor.xyz=vec3(instanceColor.r-2.*pk,instanceColor.gb);`}
    #endif`)
   s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
    precision highp sampler2DArray;
    uniform sampler2DArray uSurf;uniform sampler2D uNoise;uniform vec3 uCamo,uZone;uniform float uBurn,uEdge,uSnow;
    varying float vSurf;varying vec3 vLP,vLN,vWP;float sGloss,sMetal,sRough,sAO=1.;${armor?scarHead+'uniform sampler2D uPat;uniform float uPatOn;uniform vec2 uRing;varying float vTone;':''}
    #ifdef USE_COLOR
    varying vec3 vArt;
    #endif`)
   .replace('#include <color_fragment>',`#include <color_fragment>
    float layer=floor(vSurf+.02);sGloss=fract(vSurf+.02);
    vec3 an=abs(vLN);
    vec2 suv=an.x>an.y&&an.x>an.z?vLP.zy:an.y>an.z?vLP.xz:vLP.xy;
    ${armor||art?'if(vArt.z>.5&&(vArt.z<1.5?an.x<max(an.y,an.z):an.x>max(an.y,an.z)))suv=suv.yx;':''}
    vec4 st=texture(uSurf,vec3(suv/${tile.toFixed(2)},layer));
    diffuseColor.rgb*=st.r*2.;
    sRough=mix(st.b,.16,sGloss);sMetal=${metal.toFixed(2)};
    vec4 wn=texture2D(uNoise,vWP.xz*.031+vWP.y*.043);
    `+(armor?`
    vec3 lp=vLP+vec3(0.,${lift.toFixed(2)},0.);
    if(layer>6.5){
     float cn=texture2D(uNoise,lp.xz*.085+lp.yx*vec2(.11,.07)).r;
     // Узор кладётся одной наклонной проекцией: вдоль борта ровно, на крыше чуть скошен, зато нигде нет шва
     vec3 pc=texture2D(uPat,vec2(lp.z+lp.x*.6,lp.y-abs(lp.x)*.8)/5.2).rgb*vTone;
     diffuseColor.rgb=mix(mix(diffuseColor.rgb,uCamo*st.r*2.,smoothstep(.52,.56,cn)*.85),pc*st.r*2.,uPatOn*step(.3,vTone));
     ${lift?`{ // белые кольца на стволе по числу подбитых, первое ближе к дулу. uRing: сколько и где срез ствола
      float rq=(vLP.z+uRing.y-1.1)/.21,ri=floor(rq);if(ri>=0.&&ri<uRing.x)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.56,.54,.47)*st.r*2.,smoothstep(.29,.21,abs(fract(rq)-.5))*.92);}`:''}
     float worn=st.a*smoothstep(.35,.7,texture2D(uNoise,lp.zx*.21+lp.y*.13).g);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.32,.29),worn*.45);sMetal=worn*.6;sRough=mix(sRough,.42,worn);
    }
    sAO=vArt.y;
    {// Краска светлеет и стирается на кромках, в щелях копится грязь
     float en=texture2D(uNoise,suv*.9).b*.6+texture2D(uNoise,suv*.23).g*.4,ed=smoothstep(.35,.95,vArt.x);
     diffuseColor.rgb*=1.+ed*.42;float bare=ed*smoothstep(.56,.70,en)*step(6.5,layer);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.41,.38),bare*.75);sMetal=max(sMetal,bare*.7);sRough=mix(sRough,.36,bare);
     diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.50,.44,.36),smoothstep(.75,.25,sAO)*.8);
    }
    float dust=smoothstep(.1,.95,lp.y<1.75?1.-lp.y*.62+(texture2D(uNoise,lp.zy*.3+lp.x*.2).g-.5)*1.1:0.);
    dust=max(dust,smoothstep(.72,1.,normalize(vLN).y)*.24*texture2D(uNoise,lp.xz*.33).g);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.112,.088,.064)*(.5+st.r),dust*.80);sRough=mix(sRough*.78,.70,dust);
    float soot=uBurn*(.62+.6*texture2D(uNoise,lp.zy*.17+lp.x*.1).r);
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.028,.024,.022),vec3(.20,.085,.035),smoothstep(.5,.72,texture2D(uNoise,lp.xz*.23+lp.y*.2).g)),clamp(soot,0.,.97));
    sRough=mix(sRough,.97,uBurn);sMetal*=1.-uBurn;
    if(uSnow>0.){float sn=uSnow*(1.-uBurn)*smoothstep(.70,.96,normalize(vLN).y)*smoothstep(.47,.66,texture2D(uNoise,lp.xz*.47+lp.y*.31).g*.7+texture2D(uNoise,lp.xz*1.9).b*.3)*smoothstep(.35,.8,sAO);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.44,.47,.51),sn*.88);sRough=mix(sRough,.85,sn);sMetal*=1.-sn;}`+scarBody:`
    ${art?`sAO=vArt.y;diffuseColor.rgb*=1.+smoothstep(.45,1.,vArt.x)*.22;
    // Подтёки под крышей и сырость у земли там, куда не достаёт свет
    diffuseColor.rgb*=mix(vec3(.60,.56,.50),vec3(1.),smoothstep(.25,.85,sAO));`:''}
    diffuseColor.rgb*=.80+.36*wn.r;
    {float zd=length(vWP.xz-uZone.xy)-uZone.z;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.026,.023,.021)*(.5+st.r),.86*smoothstep(-2.,26.,zd+(wn.g-.5)*16.));}
    {// Мокрые потёки и сажа на стенах
     float wall=1.-abs(normalize(vLN).y),drip=texture2D(uNoise,vec2((vWP.x+vWP.z)*.31,vWP.y*.035)).g*.6+texture2D(uNoise,vec2((vWP.x-vWP.z)*.93,vWP.y*.06)).b*.4;
     diffuseColor.rgb*=1.-wall*(layer>7.5?.16:.55)*smoothstep(.42,.70,drip);diffuseColor.rgb*=mix(.74,1.,smoothstep(.3,.6,wn.g));sRough*=.80;}
    if(layer>3.5&&layer<4.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.11,.05)*st.r*2.,st.a*.7);
    if(layer>7.5){// Камень: слои породы на боках, тонкие трещины, светлый лишайник, мох сверху
     float up=normalize(vLN).y;vec4 k1=texture2D(uNoise,vLP.xz*.083+vLP.y*vec2(.061,.047)),k2=texture2D(uNoise,suv*vec2(.055,.31)+.37),k3=texture2D(uNoise,suv*.29+k1.rg*.10);
     diffuseColor.rgb*=1.-.42*(1.-abs(up))*smoothstep(.50,.66,k2.g);
     diffuseColor.rgb*=1.-.50*(1.-smoothstep(.0,.028,abs(k3.g-.52)))*smoothstep(.40,.60,k1.r);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.185,.190,.150)*(.45+st.r),smoothstep(.52,.76,k3.g*.5+k1.g*.5)*.58*smoothstep(-.35,.35,up));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.076,.045)*st.r*2.,smoothstep(.55,.95,up)*smoothstep(.40,.62,wn.g)*.75);}
    if(layer>.5&&layer<3.5)diffuseColor.rgb*=1.-.22*smoothstep(.45,.8,st.a);
    if(uSnow>0.){// Снег лежит на том, что смотрит вверх. Возле пожара он тает
     vec4 s1=texture2D(uNoise,vWP.xz*.43+vWP.y*.11);float melt=1.-smoothstep(-24.,-6.,length(vWP.xz-uZone.xy)-uZone.z+(wn.g-.5)*10.);
     float sn=uSnow*melt*smoothstep(.40,.70,normalize(vLN).y+(s1.r-.5)*.44+(wn.b-.5)*.22)*smoothstep(.05,.40,sAO);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.47,.50,.55)*(.84+.32*s1.g),sn);sRough=mix(sRough,.86,sn);sMetal*=1.-sn;}`))
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(sRough,.08,1.);')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=sMetal;')
   .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=mix(.12,1.,sAO);reflectedLight.indirectSpecular*=sAO*sAO;reflectedLight.directDiffuse*=mix(.55,1.,sAO);reflectedLight.directSpecular*=sAO;'+(art?'reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(.45));/* мокрый лист на просвет не искрит точками */':'')+(armor?`
    // Мокрая броня на просвет ловит небо: светлая кромка отделяет машину от тёмной земли
    {float rim=1.-saturate(dot(normal,normalize(vViewPosition)));rim*=rim;reflectedLight.indirectSpecular+=fogColor*(1.-uBurn)*sAO*uEdge*rim*rim*smoothstep(-.35,.55,normalize(vLN).y)*smoothstep(.35,1.1,lp.y);}`:''))
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    {vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);vec2 sx=dFdx(suv),sy=dFdy(suv);
     // Рельеф по соседним выборкам, а не по квадратам 2×2, иначе видна сетка пикселей
     float fl=1.-step(.35,max(max(abs(sx.x),abs(sx.y)),max(abs(sy.x),abs(sy.y))));
     vec2 dh=fl*vec2(texture(uSurf,vec3((suv+sx)/${tile.toFixed(2)},layer)).g-st.g,texture(uSurf,vec3((suv+sy)/${tile.toFixed(2)},layer)).g-st.g)*${armor?'.010':'.04'}*smoothstep(130.,20.,length(vViewPosition));
     vec3 r1=cross(py,normal),r2=cross(normal,px);float det=dot(px,r1)*faceDirection;
     vec3 gr=sign(det)*(dh.x*r1+dh.y*r2);normal=normalize(abs(det)*normal-gr);${armor?'if(uHitN>0)normal=normalize(normal-normalMatrix*hitBump);':''}}`)
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>'+(armor?'\ntotalEmissiveRadiance+=hitGlow*vec3(5.2,1.15,.16);':''))
  }
  m.customProgramCacheKey=()=>['surf',armor,art,lift,tile,metal].join()
  return m
 }

 // ---------- Листва ----------
 // Картинки листвы, травы и камыша запечены под видеокарту (art/cards.py): уже перевёрнуты, у прозрачных точек цвет листа, поэтому по краю нет каймы.
 // Разворачивает их браузер в стороне от игры. coming: сколько ещё в пути, без них мир не показываем
 let coming=0
 function card(name){
  const t=new T.Texture();t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.flipY=false;coming++
  whenArt(()=>{
   const on=i=>{t.image=i;t.needsUpdate=true;coming--},u=ART_IMAGES[name],plan=()=>{const i=new Image();i.onload=()=>on(i);i.onerror=()=>coming--;i.src=u} // старый браузер
   if(window.createImageBitmap)createImageBitmap(new Blob([Look.bytes(u)],{type:'image/webp'}),{premultiplyAlpha:'none',colorSpaceConversion:'none'}).then(on,plan);else plan()
  });return t
 }
 const atlas=card('leaves'),tuft=card('grass'),reeds=card('reeds')
 function leafMaterial(fir){
  let m=new T.MeshStandardMaterial({map:atlas,alphaTest:.4,alphaToCoverage:true,side:T.DoubleSide,roughness:.86,envMapIntensity:.6})
  m.onBeforeCompile=s=>{
   s.uniforms.uTime=share.time;s.uniforms.uZone=share.zone;s.uniforms.uSnow=share.snow;s.uniforms.uNoise={value:noise}
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aShade;uniform float uTime;uniform vec3 uZone;varying float vShade,vBurnt;')
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    vShade=aShade;vBurnt=0.;
    #ifdef USE_INSTANCING
     vBurnt=smoothstep(-3.,30.,length(instanceMatrix[3].xz-uZone.xy)-uZone.z+4.*sin(instanceMatrix[3].x*1.7));
     float ph=instanceMatrix[3].x*.31+instanceMatrix[3].z*.23;
     transformed.xz+=vec2(sin(uTime*1.3+ph)+.5*sin(uTime*3.1+position.x*19.+ph),cos(uTime*1.1+ph)+.5*sin(uTime*2.7+position.z*17.+ph))*${fir?'.004':'.007'}*position.y;
    #endif`)
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#undef OPAQUE\n#include <common>\nvarying float vShade,vBurnt;uniform float uSnow;uniform sampler2D uNoise;')
   // Дальние уровни текстуры теряют плотность, возвращаем её
   .replace('#include <alphatest_fragment>',`vec2 mt=vMapUv*1024.;float ml=max(0.,.5*log2(max(dot(dFdx(mt),dFdx(mt)),dot(dFdy(mt),dFdy(mt)))));
    // Карточка, повёрнутая ребром, исчезает, иначе она тянется полосой
    vec3 fn=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));diffuseColor.a*=smoothstep(.16,.46,abs(dot(fn,normalize(vViewPosition))));
    diffuseColor.a=clamp((diffuseColor.a*(1.+ml*.32)-.4)/max(fwidth(diffuseColor.a),.02)+.5,0.,1.);if(vBurnt>.01){vec2 k=floor(vMapUv*15.);diffuseColor.a*=step(vBurnt*1.06,.12+fract(sin(dot(k,vec2(12.9898,78.233)))*43758.5453));}if(diffuseColor.a<.02)discard;`)
   .replace('#include <color_fragment>',`#include <color_fragment>
 diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1))),diffuseColor.rgb,.62)*mix(${fir?'.62,4.15':'.42,1.95'},vShade);${fir?'':'diffuseColor.rgb=mix(diffuseColor.rgb,dot(diffuseColor.rgb,vec3(.3,.6,.1))*vec3(1.42,.96,.60),uSnow*.85);'}diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.022,.018,.015),min(1.,vBurnt*2.));`)
   .replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0','1.0'))
   // Снег на лапах и ветвях, обращённых вверх. Обгоревшее дерево без снега
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    if(uSnow>0.){vec4 sw=texture2D(uNoise,vMapUv*vec2(1.3,1.1)+vShade*3.1);float up=dot(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz),sn=uSnow*(1.-min(1.,vBurnt*7.))*(.35+.65*vShade)*${fir?'smoothstep(.62,.12,abs(fract(vMapUv.x*2.)-.5)*3.1+(sw.g-.5)*1.3+(sw.b-.5)*.5)*smoothstep(.0,.55,up)':'smoothstep(.30,.80,up*.62+(sw.g-.5)*.8+(sw.b-.5)*.5+.12)'};diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.44,.47,.52),sn*${fir?'.84':'.74'});}`)
   .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=.40+.85*vShade;reflectedLight.indirectSpecular*=vShade*.6;')
   // Просвет листьев против солнца
   .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    // Вспышка рядом красит листву, но не заливает её сплошным оранжевым
    {float lm=max(reflectedLight.directDiffuse.r,max(reflectedLight.directDiffuse.g,reflectedLight.directDiffuse.b));reflectedLight.directDiffuse*=1./(1.+max(0.,lm-.05)*5.);}
    float back=pow(max(dot(normalize(-vViewPosition),normalize((viewMatrix*vec4(${V(sunDir)},0.)).xyz)),0.),3.);
    reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.8,.8,.55)*back*${fir?'.05':'.12'}*vShade*vShade;`)
  }
  m.customProgramCacheKey=()=>'leaf'+fir
  return m
 }

 // Гравий и земля: нормаль (RG), высота, яркость. Камни штампуются один раз при запуске
 function* gravelMap(t){
  const S=512,h=new Float32Array(S*S),c=new Float32Array(S*S),d=t.image.data,n=fbm(S,8,401,5);yield;const q=fbm(S,32,433,3),R=rng(77);yield
  for(let i=0;i<h.length;i++){h[i]=n[i]*2.4+q[i]*1.3;c[i]=.5+(n[i]-.5)*.5+(q[i]-.5)*.35}
  for(let k=0;k<2300;k++){
   let x=R()*S,y=R()*S,r=2.2+Math.pow(R(),3)*9,a=R()*PI,e=.6+R()*.4,t=(R()-.5)*.42+.04,b=h[(y|0)*S+(x|0)]
   for(let j=-ceil(r);j<=r;j++)for(let i=-ceil(r);i<=r;i++){
    let u=(i*cos(a)+j*sin(a))/r,v=(j*cos(a)-i*sin(a))/r/e,w=1-u*u-v*v;if(w<=0)continue
    let o=((y+j+S|0)%S)*S+((x+i+S|0)%S),z=b-.25+Math.sqrt(w)*r*.34;if(z>h[o]){h[o]=z;c[o]=.5+t+w*.06}else c[o]-=.03
   }
  }
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){
   let o=y*S+x,dx=h[y*S+(x+1)%S]-h[y*S+(x+S-1)%S],dy=h[((y+1)%S)*S+x]-h[((y+S-1)%S)*S+x],l=1/Math.sqrt(dx*dx+dy*dy+1.4)
   d[o*4]=(-dx*l*.5+.5)*255;d[o*4+1]=(-dy*l*.5+.5)*255;d[o*4+2]=clamp(h[o]/6,0,1)*255;d[o*4+3]=clamp(c[o],0,1)*255
  }
  t.needsUpdate=true
 }
 const gravel=blank(new Uint8Array(512*512*4),512);oven.push(gravelMap(gravel))

 // ---------- Небо ----------
 function skyMaterial(){
  return new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{uTime:share.time,uNoise:{value:noise},uSmoke:share.smoke,uSun:sky.uSun,uHaze:sky.uHaze,uLit:sky.uLit,uDark:sky.uDark,uDisc:sky.uDisc,uEmber:sky.uEmber,uVeil:sky.uVeil,uFlash:sky.uFlash,uFar:sky.uFar,...night},
   vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec3 v;uniform float uTime,uSmoke,uEmber,uVeil;uniform vec3 uSun,uHaze,uLit,uDark,uDisc,uFar;uniform vec4 uFlash;uniform sampler2D uNoise;${flareGLSL}
   vec4 nz(vec2 p){p=p*256.-.5;vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture2D(uNoise,(i+f+.5)/256.,-1.);}
   float dens(vec2 p){return nz(p*.5).r*.52+nz(p*1.3+.3).g*.26+nz(p*1.9+.1).b*.13+nz(p*6.3).b*.06+nz(p*17.).b*.03;}
   void main(){vec3 d=normalize(v),S=uSun;float h=max(d.y,0.),sd=max(dot(d,S),0.);
    // Низкая сплошная облачность: рваное брюхо туч, редкий бледный просвет там, где солнце
    vec2 uv=d.xz/(d.y+.20)*.085+vec2(uTime*.0011,uTime*.0003);
    float a=dens(uv),b=dens(uv+S.xz*.03),big=nz(uv*.21+.4).a;
    float t=smoothstep(.36,.66,a*.75+big*.28),edge=clamp((a-b)*4.5+.45,0.,1.);
    vec3 c=mix(uLit,uDark,t);c*=.70+.60*edge;c*=mix(.92,.44,smoothstep(.05,.75,h));
    c+=uDisc*(pow(sd,7.)*(1.-t*.85)*.55+pow(sd,60.)*(1.-t)*.9)*(1.-.84*uEmber);
    // Закат: под тучами у горизонта тлеет рыжая полоса, край туч подсвечен снизу
    if(uEmber>0.){float side=smoothstep(-.35,.95,dot(normalize(d.xz+vec2(1e-4)),normalize(S.xz)));c+=uDisc*uEmber*side*side*(exp(-h*17.)*.62*(.35+.9*(1.-t))+edge*edge*(1.-t*.7)*exp(-h*4.2)*.30);}
    vec3 fogc=uHaze*mix(vec3(1.),mix(vec3(2.03,1.71,1.40),vec3(3.4,1.45,.80),uEmber),pow(sd,5.)*.45);
    // Полоса дымки у горизонта выше дальних крыш и крон: иначе они, растворяясь, выходят светлее неба и светятся призраками
    float rise=.045*(1.-uEmber);c=mix(fogc,c,smoothstep(rise-.01,uVeil+rise,d.y));
    // Ракета освещает брюхо туч над собой и сияет в дымке
    if(fogFlare.w>0.){float q=max(dot(d,normalize(fogFlare.xyz+vec3(0.,60.,0.)-cameraPosition)),0.);c+=flareC*fogFlare.w*(.012*q*q+.085*pow(q,7.))*(.35+.9*edge)*(1.-.45*t)+flareHaze(d,900.);}
    // Зарница далёкого боя у горизонта
    vec2 dh=normalize(d.xz+vec2(1e-4));if(uFar.z>0.)c+=vec3(1.3,.55,.17)*uFar.z*exp(-h*17.)*pow(max(dot(dh,uFar.xy),0.),70.);
    // Молния: тучи вспыхивают изнутри, иногда виден сам разряд (w — его номер)
    if(uFlash.z>0.){
     float near=max(dot(dh,uFlash.xy),0.);c+=vec3(.50,.58,.76)*uFlash.z*(.07+.42*near*near*near)*(.10+1.1*(1.-t)*edge+.30*edge)*exp(-h*1.4);
     if(uFlash.w>0.&&near>.5){float lx=dh.x*uFlash.y-dh.y*uFlash.x,q=uFlash.w*7.31,px=(nz(vec2(h*.012+q,q)).r-.5)*.34+(nz(vec2(h*.055+q,q+.3)).g-.5)*.10+(nz(vec2(h*.23,q+.6)).b-.5)*.035,
      px2=px+(h-.16)*(.55+.5*sin(q*9.))+(nz(vec2(h*.09+q,q+.8)).r-.5)*.10;
      float up=smoothstep(.52,.30,h+t*.10);c+=vec3(5.,6.2,8.)*uFlash.z*up*(exp(-abs(lx-px)*520.)+exp(-abs(lx-px)*60.)*.10+step(h,.16)*exp(-abs(lx-px2)*700.)*.45);}
    }
    if(uSmoke>0.)c=mix(c,vec3(.118,.086,.062)*(.45+1.1*a)*(1.1-.5*h),uSmoke*.94);
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`})
 }
 // Отражения и рассеянный свет снимаются с неба текущей погоды. Сцена и шейдер живут всю игру: повторная съёмка занимает миллисекунды
 let studio=null
 function room(renderer){
  if(!studio){
   let s=new T.Scene(),earth=new T.Mesh(new T.CircleGeometry(49,32).rotateX(-PI/2),new T.MeshBasicMaterial({color:0x2e2a22}));earth.position.y=-2
   s.add(new T.Mesh(new T.SphereGeometry(50,32,20),skyMaterial()),earth);studio={s,earth,g:new T.PMREMGenerator(renderer)}
  }
  return studio
 }
 // Шейдеры для съёмки неба драйвер собирает заранее и в стороне. Фон библиотека каждый раз создаёт и выбрасывает, поэтому держим его двойника: программа не умирает
 function inhale(renderer){
  const {s,g}=room(renderer),cam=new T.PerspectiveCamera(),tm=renderer.toneMapping;g._setSize(256);const t=g._allocateTargets()
  renderer.toneMapping=T.NoToneMapping;renderer.setRenderTarget(t);renderer.compile(s,cam);renderer.compile(studio.back=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({name:'PMREM.Background',side:T.BackSide,depthWrite:false,depthTest:false})),cam);g._compileMaterial(g._blurMaterial)
  renderer.setRenderTarget(null);t.dispose();renderer.toneMapping=tm
 }
 function environment(renderer){
  room(renderer)
  let tm=renderer.toneMapping;renderer.toneMapping=T.NoToneMapping;studio.earth.material.color.setHex(sky.now.snow?0x868b92:0x2e2a22)
  let rt=studio.g.fromScene(studio.s,.02);renderer.toneMapping=tm
  return rt.texture
 }

 // ---------- Частицы: один вызов отрисовки ----------
 function* puffTexture(t){
  const S=128,d=t.image.data,n=fbm(S,4,301,5)
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){
   let u=x/S*2-1,v=y/S*2-1,r=hypot(u,v),i=y*S+x
   let a=clamp((1-r)*1.7+(n[i]-.5)*1.5-.12,0,1)*clamp((1-r)*5,0,1)
   // Язык пламени: внизу широкий и плотный, кверху сужается, изгибается и рвётся
   let h=y/S,bend=(n[(y>>1)*S+17]-.5)*1.1*h,w=.62*Math.sqrt(min(1,h/.16))*Math.pow(1-h,.75)*(1+.25*h),f=clamp((w-abs(u+bend))*(3.4-h*1.2)-(n[i]-.36)*h*2.1,0,1)*clamp((1-abs(u))*7,0,1)*clamp((1-h)*9,0,1)
   d[i*4]=clamp(.55+(n[i]-.5)*.9-v*.22,0,1)*255;d[i*4+1]=Math.pow(clamp(1-r,0,1),2.2)*255;d[i*4+2]=f*255;d[i*4+3]=a*255
  }
  t.needsUpdate=true
 }
 const MAX=1000
 class Puffs{
  constructor(heightGLSL,heightTex){ // высоты земли нужны, чтобы дым мягко сходил на нет у самой земли, а не обрезался по линии
   let q=new T.PlaneGeometry(1,1),g=new T.InstancedBufferGeometry();g.index=q.index;g.attributes.position=q.attributes.position;g.attributes.uv=q.attributes.uv
   this.a=new T.InstancedBufferAttribute(new Float32Array(MAX*4),4);this.b=new T.InstancedBufferAttribute(new Float32Array(MAX*4),4);this.c=new T.InstancedBufferAttribute(new Float32Array(MAX*4),4)
   g.setAttribute('iPos',this.a);g.setAttribute('iCol',this.b);g.setAttribute('iVar',this.c)
   this.mesh=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,fog:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{map:{value:null},uLamp:{value:new T.Vector4()},uTint:{value:new T.Vector3(1,.36,.08)},uAir:{value:new T.Vector3(1,1,1)}}]),
    // iPos: место и размер; iCol: цвет и непрозрачность; iVar: поворот, свечение, вытянутость, форма (0 клуб, 1 мягкая точка, 2 язык пламени, 3 раскалённый клуб: в красном канале жар, в зелёном цвет дыма, 4 костёр: жар, доля жёлтого, номер)
    vertexShader:`attribute vec4 iPos,iCol,iVar;uniform vec4 uLamp;uniform vec3 uTint,uAir;varying vec4 vC,vV;varying vec2 vU;varying float vS;uniform vec4 fogFlare;${heightGLSL}
     #include <fog_pars_vertex>
     void main(){vU=uv;vC=iCol;vV=iVar;vec4 mvPosition=viewMatrix*vec4(iPos.xyz,1.);
     // Вспышка и пожар освещают дым и пыль вокруг себя (uLamp: место и сила)
     // Дым и пыль берут цвет погоды (uAir): в грозу темнее, на закате темнее и теплее
     if(iVar.w>2.5&&iVar.w<3.5)vC.g*=uAir.g;else vC.rgb*=mix(uAir,vec3(1.),iVar.y);
     vec3 dl=iPos.xyz-uLamp.xyz;float lamp=uLamp.w/pow(dot(dl,dl)+1.5,.85);if(iVar.w>2.5&&iVar.w<3.5)vC.b=min(lamp*.15,.36);else vC.rgb*=1.+min(lamp,4.)*(1.-iVar.y)*uTint;
     if(fogFlare.w>0.){vec3 fl=iPos.xyz-fogFlare.xyz;float k=1.+(1.-iVar.y)*fogFlare.w*min(9.,3.6e4/(dot(fl,fl)+1.5e3));if(iVar.w>2.5&&iVar.w<3.5)vC.g*=k;else vC.rgb*=k;}
     vC.rgb*=mix(1.,clamp(.30*length(mvPosition.xyz)/iPos.w,.10,1.),step(.5,iVar.y)*step(iVar.w,2.5)); // огонь в упор не заливает весь экран белым
     vec2 p=position.xy*vec2(1.,iVar.z);float s=sin(iVar.x),c=cos(iVar.x);
     vec2 o=mat2(c,s,-s,c)*p*iPos.w;mvPosition.xy+=o;gl_Position=projectionMatrix*mvPosition;
     // Насколько этот край клуба выше земли, в долях мягкой полосы. Огню, искрам и комьям это не нужно
     vS=9.;if(iVar.y<.5&&(iVar.w<.5||iVar.w>2.5)){vec3 w=iPos.xyz+vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*o.x+vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])*o.y;vS=(w.y-gy(w.xz))/clamp(iPos.w*.24,.12,1.7);}
     #include <fog_vertex>
     }`,
    fragmentShader:`uniform sampler2D map,uNoise;uniform float uT;uniform vec3 uTint;varying vec4 vC,vV;varying vec2 vU;varying float vS;
     #include <common>
     #include <fog_pars_fragment>
     // Костёр: столб пламени, который рвут слои шума, бегущие вверх с разной скоростью. Чем выше, тем сильнее гнётся и рвётся. Возвращает жар
     float blaze(float s){
      float y=vU.y;vec2 m=vec2(vU.x*2.-1.,y*vV.z*2.);
      vec2 a=texture2D(uNoise,m*vec2(.15,.09)+vec2(s,s*.37-uT*.24)).rg-.5,b=texture2D(uNoise,m*vec2(.34,.20)+vec2(s*1.9,s-uT*.58)).gr-.5;
      float x=m.x+(a.x*1.0+b.x*.55)*min(1.,y*1.7),v=m.y+b.y*.5;
      float k=(texture2D(uNoise,vec2(x*.29,v*.090)+vec2(s*2.7,-uT*.30)).r-.5)*.90+(texture2D(uNoise,vec2(x*.36,v*.105)+vec2(s*3.3,-uT*.52)).g-.5)*.95;
      float w=.74*(1.-.62*y)*smoothstep(-.35,.10,y);
      return (1.-sqrt(x*x+.025)/w)*.80+k*(.55+1.15*y)-y*.44-y*y*y*.85+.22+(vC.r-1.)*.55; // корень скругляет хребет: без него от языка остаётся тонкая игла
     }
     void main(){bool camp=vV.w>3.5,boil=vV.w>2.5&&!camp,fire=vV.w>1.5&&vV.w<2.5;vec2 q=vU;if(fire)q.x+=(sin(q.y*6.-uT*11.+vV.x*40.)*.08+sin(q.y*13.-uT*17.+vV.x*70.)*.035)*q.y;vec4 t=texture2D(map,q);float a=(fire?t.b:boil?t.a:mix(t.a,t.g,vV.w))*vC.a*smoothstep(0.,1.,vS);
     if(fire){ // край языка рвёт шум, чем дальше от корня, тем сильнее: гладкий язык похож на осколок стекла
      float n=texture2D(uNoise,vec2(vU.x*.42+vV.x*3.1,vU.y*.10*vV.z-uT*1.1)).g*.65+texture2D(uNoise,vec2(vU.x*.95+vV.x*5.3,vU.y*.24*vV.z-uT*1.9)).r*.45;a*=smoothstep(.30,.62,n+.42*(1.-vU.y)*(1.-vU.y)+t.b*.10);
      a*=a*(1.-.55*vU.y);} // жар в десятки раз ярче белого, и без квадрата мягкий край снова становится остриём
     vec3 c=vC.rgb*(fire?mix(vec3(1.2,1.1,1.),vec3(.8,.46,.24),vU.y):vec3(mix(.45+t.r*1.05,1.,vV.w)));
     if(boil){ // остывает пятнами: в трещинах дыма ещё виден жар, цвет идёт от белого через жёлтый и рыжий к багровому.
      // Рыжий тут нарочно неяркий: ярче 1,5 тонмаппинг выбеливает его в розовый. Где горячо, копоть темнее, иначе серый с красным дают тот же розовый
      float n=t.r*1.35-.22+(texture2D(map,q*vec2(.47,.53)+vec2(.21,.13)).r-.5)*.9,h=max(vC.r*1.34*(n*.75+t.g*.75)-(1.-vC.r)*.42,0.),w=smoothstep(.62,1.2,h);
      c=vC.g*(1.+vC.b*uTint)*(.35+t.r*1.1)*(1.-.88*smoothstep(0.,.26,h))+vec3(2.4*pow(h,1.42)+7.*w,1.22*pow(h,2.12)+6.*w,.05*h*h*h+3.4*smoothstep(.8,1.35,h));
     }
     if(camp){float h=max(blaze(vC.b),0.),w=smoothstep(.62,1.2,h);a=smoothstep(0.,.22,h)*smoothstep(1.,.80,abs(vU.x*2.-1.))*smoothstep(1.,.86,vU.y)*smoothstep(0.,.07,vU.y)*vC.a;
      c=vec3(2.1*pow(h+.08,1.15)+5.5*w,(.80*pow(h+.03,2.1)+3.7*w)*vC.g,(.04*h*h+1.6*smoothstep(.85,1.4,h))*vC.g);}
     gl_FragColor=vec4(c,1.);
     #include <fog_fragment>
     // Дым умножаем на непрозрачность в самом конце, иначе в лёгком режиме его слои складываются в белое пятно.
     // Огонь, наоборот, до тонмаппинга: тогда середина белая, а края рыжие
     gl_FragColor.rgb*=mix(1.,a,vV.y);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
     // У пустого края карточки свет должен дойти до нуля, иначе у яркого огня видны прямые углы
     gl_FragColor=vec4(gl_FragColor.rgb*mix(a,max(smoothstep(0.,.14,a),vV.y*20.-19.),vV.y),a*(1.-vV.y));
     #ifdef TONE_MAPPING
      // Лёгкий режим складывает уже готовые цвета, и слои огня давали белую бумагу. Поэтому жёлтая середина там перекрывает то, что за ней, а рыжий край прибавляется
      gl_FragColor.a=max(gl_FragColor.a,vV.y*(camp?.92:fire?.40:0.)*smoothstep(.22,.80,gl_FragColor.g));
     #endif
     }`}))
   this.mesh.material.uniforms.uH={value:heightTex};const puff=blank(new Uint8Array(128*128*4),128);puff.wrapS=puff.wrapT=T.ClampToEdgeWrapping;puff.anisotropy=1;oven.push(puffTexture(puff));this.mesh.material.uniforms.map.value=puff;this.mesh.material.uniforms.uNoise={value:noise};this.mesh.material.uniforms.uT=share.time;this.mesh.frustumCulled=false;this.mesh.renderOrder=5;this.list=[]
  }
  begin(){this.n=0}
  add(x,y,z,size,r,g,b,a,rot=0,glow=0,stretch=1,dot=0){
   if(!dot&&!glow&&share.snow.value&&r>b*1.18&&g>r*.6&&r>.09&&r<.3){let k=(r+g+b)/.42;r=.250*k;g=.268*k;b=.292*k} // бурая пыль на снегу становится снежной
   if(a<=.004||this.n>=MAX)return
   let o=this.list[this.n]??=new Float32Array(13);this.n++
   o[0]=x;o[1]=y;o[2]=z;o[3]=size;o[4]=r;o[5]=g;o[6]=b;o[7]=a;o[8]=rot;o[9]=glow;o[10]=stretch;o[11]=dot
  }
  end(cam,flat){
   let p=cam.position,l=this.list.slice(0,this.n)
   // В лёгком режиме дым поверх огня делает его серым, а не тусклым: огонь рисуем после дыма, который висит рядом
   for(let o of l){o[12]=sq(o[0]-p.x)+sq(o[1]-p.y)+sq(o[2]-p.z);if(flat&&o[9]>.5)o[12]=sq(max(0,Math.sqrt(o[12])-8))}
   l.sort((a,b)=>b[12]-a[12])
   l.forEach((o,i)=>{for(let k=0;k<4;k++){this.a.array[i*4+k]=o[k];this.b.array[i*4+k]=o[4+k];this.c.array[i*4+k]=o[8+k]}})
   for(let k of [this.a,this.b,this.c])k.needsUpdate=true
   this.mesh.geometry.instanceCount=l.length;this.mesh.visible=l.length>0
  }
 }

 // ---------- Постобработка: bloom, тонмаппинг, цвет ----------
 // Одна и та же мрачная цветокоррекция: в высоком качестве в конце кадра, в лёгком сразу в материалах
 const grade=`vec3 gfxGrade(vec3 c){c/=.6;
  const mat3 A=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
  c=A*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);c=clamp(B*c,0.,1.);
  float l=dot(c,vec3(.2126,.7152,.0722));
  // Мир выцветший, но огонь остаётся живым
  c=mix(vec3(l),c,mix(.66,1.08,smoothstep(.22,.55,c.r-c.b)));
  c*=mix(vec3(.90,.99,1.10),vec3(1.03,1.0,.94),smoothstep(.04,.60,l));
  return mix(c,c*c*(3.-2.*c),.34);}`
 {let k='tonemapping_pars_fragment',o='vec3 CustomToneMapping( vec3 color ) { return color; }';if(!T.ShaderChunk[k].includes(o))throw Error('нет CustomToneMapping')
  T.ShaderChunk[k]=T.ShaderChunk[k].replace(o,grade+'\nvec3 CustomToneMapping(vec3 c){return gfxGrade(c*toneMappingExposure);}')}
 const exposure=1.22
 class Post{
  constructor(renderer){
   this.r=renderer;this.cam=new T.OrthographicCamera(-1,1,1,-1,0,1);this.scene=new T.Scene()
   this.quad=new T.Mesh(new T.PlaneGeometry(2,2));this.quad.frustumCulled=false;this.scene.add(this.quad)
   let vs='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}'
   let mk=(fs,un)=>new T.ShaderMaterial({vertexShader:vs,fragmentShader:'varying vec2 u;\n'+fs,uniforms:un,depthTest:false,depthWrite:false,toneMapped:false})
   this.down=mk(`uniform sampler2D t;uniform vec2 px;uniform float first;
    vec3 g(vec2 o){vec3 c=min(texture2D(t,u+o*px).rgb,vec3(30.));if(first>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(1.0,2.6,l);}return c;}
    void main(){gl_FragColor=vec4((g(vec2(0.))*4.+g(vec2(1.))+g(vec2(-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.)))/8.,1.);}`,{t:{value:null},px:{value:new T.Vector2()},first:{value:0}})
   this.up=mk(`uniform sampler2D t,b;uniform vec2 px;
    vec3 g(vec2 o){return texture2D(t,u+o*px).rgb;}
    void main(){vec3 c=g(vec2(1.))+g(vec2(-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+2.*(g(vec2(1.4,0.))+g(vec2(-1.4,0.))+g(vec2(0.,1.4))+g(vec2(0.,-1.4)));
    gl_FragColor=vec4(texture2D(b,u).rgb+c/12.,1.);}`,{t:{value:null},b:{value:null},px:{value:new T.Vector2()}})
   this.out=mk(`${grade}
    uniform sampler2D t,b;uniform vec2 px;uniform float hurt,time;
    void main(){vec3 c=texture2D(t,u).rgb;
    vec3 n=texture2D(t,u+vec2(px.x,0.)).rgb+texture2D(t,u-vec2(px.x,0.)).rgb+texture2D(t,u+vec2(0.,px.y)).rgb+texture2D(t,u-vec2(0.,px.y)).rgb;
    c=max(c+(c-n*.25)*.22,0.);
    c+=texture2D(b,u).rgb*.16;c=gfxGrade(c*${exposure.toFixed(3)});float l=dot(c,vec3(.2126,.7152,.0722));
    vec2 q=u-.5;float v=dot(q,q);c*=1.-v*.72;
    c=mix(c,c*vec3(.26,.13,.10)+vec3(.026,.005,.002),hurt*smoothstep(.05,.44,v));
    c=mix(c*12.92,1.055*pow(max(c,vec3(.0001)),vec3(1./2.4))-.055,step(.0031308,c));
    float d=fract(sin(dot(gl_FragCoord.xy+time,vec2(12.9898,78.233)))*43758.5453);
    gl_FragColor=vec4(c+(d-.5)*(.030-.018*l),1.);}`,{t:{value:null},b:{value:null},px:{value:new T.Vector2()},hurt:{value:0},time:{value:0}})
   this.size=new T.Vector2();this.levels=[];this.samples=4
  }
  resize(){
   let s=this.r.getDrawingBufferSize(new T.Vector2())
   if(s.equals(this.size)&&this.main.samples===this.samples)return
   this.size.copy(s);this.main?.dispose();this.levels.forEach(l=>{l.a.dispose();l.b.dispose()});this.levels=[]
   let o={type:T.HalfFloatType,depthBuffer:false}
   this.main=new T.WebGLRenderTarget(s.x,s.y,{type:T.HalfFloatType,samples:this.samples})
   for(let i=1;i<=5;i++){let w=max(2,s.x>>i),h=max(2,s.y>>i);this.levels.push({a:new T.WebGLRenderTarget(w,h,o),b:new T.WebGLRenderTarget(w,h,o)})}
  }
  // Заранее собирает три шейдера постобработки
  warm(){
   this.resize();let r=this.r
   for(let [m,to] of [[this.down,this.levels[0].a],[this.up,this.levels[0].b],[this.out,null]]){this.quad.material=m;r.setRenderTarget(to);r.compile(this.scene,this.cam)}
  }
  pass(mat,to){this.quad.material=mat;this.r.setRenderTarget(to);this.r.render(this.scene,this.cam)}
  render(scene,camera,hurt,time){
   this.resize();let r=this.r
   r.setRenderTarget(this.main);r.render(scene,camera)
   let shadow=r.shadowMap.autoUpdate;r.shadowMap.autoUpdate=false
   let src=this.main
   this.levels.forEach((l,i)=>{let u=this.down.uniforms;u.t.value=src.texture;u.px.value.set(1/src.width,1/src.height);u.first.value=i?0:1;this.pass(this.down,l.a);src=l.a})
   for(let i=this.levels.length-2;i>=0;i--){let u=this.up.uniforms;u.t.value=src.texture;u.b.value=this.levels[i].a.texture;u.px.value.set(1/src.width,1/src.height);this.pass(this.up,this.levels[i].b);src=this.levels[i].b}
   let u=this.out.uniforms;u.t.value=this.main.texture;u.b.value=src.texture;u.px.value.set(1/this.size.x,1/this.size.y);u.hurt.value=hurt;u.time.value=time%10
   this.pass(this.out,null);r.shadowMap.autoUpdate=shadow
  }
 }

 // ---------- Сборка геометрии ----------
 // Набор деталей сливается в одну геометрию с цветом и типом поверхности в вершинах.
 class Kit{
  constructor(){this.parts=[];this.count=0}
  add(geo,color,surf,x=0,y=0,z=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,order='XYZ'){
   let m=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,order)),new T.Vector3(sx,sy,sz))
   this.parts.push({g:geo.index?(geo.userData.flat??=geo.toNonIndexed()):geo,m,c:new T.Color(color),s:surf});return this
  }
  build(color=true){
   let n=0;for(let p of this.parts)n+=p.g.attributes.position.count
   let P=new Float32Array(n*3),M=new Float32Array(n*3),C=new Float32Array(n*3),S=new Float32Array(n),U=new Float32Array(n*2),o=0,v=new T.Vector3(),nm=new T.Matrix3()
   for(let {g,m,c,s} of this.parts){
    let a=g.attributes.position,b=g.attributes.normal,uv=g.attributes.uv;nm.getNormalMatrix(m)
    for(let i=0;i<a.count;i++,o++){
     v.fromBufferAttribute(a,i).applyMatrix4(m).toArray(P,o*3);v.fromBufferAttribute(b,i).applyMatrix3(nm).normalize().toArray(M,o*3)
     C[o*3]=c.r;C[o*3+1]=c.g;C[o*3+2]=c.b;S[o]=s;if(uv){U[o*2]=uv.getX(i);U[o*2+1]=uv.getY(i)}
    }
   }
   let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(M,3));g.setAttribute('aSurf',new T.BufferAttribute(S,1));g.setAttribute('uv',new T.BufferAttribute(U,2))
   if(color)g.setAttribute('color',new T.BufferAttribute(C,3))
   return g
  }
 }
 // Боковой профиль [z,y], вытянутый по X на ширину w; taper сужает верх
 function profile(points,w,bevel=.05,taper=0,y0=0,y1=1){
  let s=new T.Shape();points.forEach(([z,y],i)=>i?s.lineTo(z,y):s.moveTo(z,y))
  let g=new T.ExtrudeGeometry(s,{depth:w-bevel*2,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelOffset:-bevel,bevelSegments:1})
  g.translate(0,0,-(w-bevel*2)/2).rotateY(-PI/2)
  if(taper){let p=g.attributes.position;for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)*(1-taper*clamp((p.getY(i)-y0)/(y1-y0),0,1)));g.computeVertexNormals()}
  return g
 }
 // Кольца контура на разных высотах: башни, баки, тенты. levels: [y, масштаб x, масштаб z, сдвиг z]
 function loft(outline,levels,smooth=true){
  let n=outline.length,P=[],I=[]
  for(let [y,sx,sz,dz=0] of levels)for(let [x,z] of outline)P.push(x*sx,y,z*sz+dz)
  for(let l=0;l<levels.length-1;l++)for(let i=0;i<n;i++){let a=l*n+i,b=l*n+(i+1)%n;I.push(a,a+n,b,b,a+n,b+n)}
  let top=levels[levels.length-1],c=P.length/3;P.push(0,top[0],top[3]||0)
  for(let i=0;i<n;i++)I.push((levels.length-1)*n+i,c,(levels.length-1)*n+(i+1)%n)
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I)
  if(!smooth)g=g.toNonIndexed()
  g.computeVertexNormals();let nn=g.attributes.normal,flip=0
  for(let i=0;i<nn.count;i++)flip+=nn.getX(i)*g.attributes.position.getX(i)+nn.getZ(i)*g.attributes.position.getZ(i)
  if(flip<0){
   if(g.index){let a=g.index.array;for(let i=0;i<a.length;i+=3)[a[i],a[i+1]]=[a[i+1],a[i]]}
   else{let a=g.attributes.position.array;for(let i=0;i<a.length;i+=9)for(let k=0;k<3;k++)[a[i+k],a[i+3+k]]=[a[i+3+k],a[i+k]]}
   g.computeVertexNormals()
  }
  return g
 }
 function rounded(points,r,seg=4){
  let out=[],n=points.length
  points.forEach((p,i)=>{
   let a=points[(i+n-1)%n],b=points[(i+1)%n],la=hypot(a[0]-p[0],a[1]-p[1]),lb=hypot(b[0]-p[0],b[1]-p[1]),k=min(r,la*.48,lb*.48)
   let s=[p[0]+(a[0]-p[0])*k/la,p[1]+(a[1]-p[1])*k/la],e=[p[0]+(b[0]-p[0])*k/lb,p[1]+(b[1]-p[1])*k/lb]
   for(let j=0;j<=seg;j++){let t=j/seg;out.push([0,1].map(q=>mix(mix(s[q],p[q],t),mix(p[q],e[q],t),t)))}
  })
  return out
 }
 setWeather(0)
 return {bake,artHere,whenArt,coming:()=>coming,cards:()=>[atlas,tuft,reeds],inhale,sunDir,share,tuft,reeds,flareGLSL,night,surf,noise,gravel,surfaceMaterial,pattern,dress,undress,leafMaterial,skyMaterial,environment,Puffs,Post,Kit,profile,loft,rounded,exposure,sky,weathers,setWeather,glsl:V}
})()
