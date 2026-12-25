// Модели. Каждая функция возвращает геометрии: solid (обычный свет) и glow (светится само).
// Единица ≈ 1 метр, y вверх, земля y = 0, всё смотрит вдоль +x. Договор описан в TASK_ASTRA_2.md.
(function () {
  'use strict';
  const K = () => window.Kit.make(), PI = Math.PI;
  const IRON = '#3a4658', DARK = '#1e2633', STEEL = '#7d8da3', COPPER = '#d8814a', WOOD = '#6f4a3b', DEEP = '#4a2f2c', AMBER = '#ffc46b';

  function wheel(r) {
    const b=K();
    // Опорный диск на больших колёсах сохраняет контакт пальца при смене фазы после пропуска.
    if(r>.65)b.cyl(.481,.481,.182,12,IRON,{rx:PI/2});
    b.ring(.88*r,.12*r,STEEL);
    for(let i=0;i<5;i++)b.box(1.71*r,.12*r,.17*r,'#bc5034',{rz:i*PI/5});
    b.cyl(.28*r,.28*r,.19,8,COPPER,{rx:PI/2});
    b.cyl(.135*r,.135*r,.23,6,DARK,{rx:PI/2});
    return b.build();
  }

  // Одна сетка на материал. Рисунок и выступы готовятся только при смене местности.
  function include(b,mesh){
    if(mesh){const a=mesh.attributes;b.parts.push({pos:a.position.array,nor:a.normal.array,col:a.color.array})}
    return b;
  }
  function finish(s,g){return {solid:s.build(),glow:g.parts.length?g.build():null}}
  function flap(b,col,a,c,d){
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute([...a,...c,...d,...d,...c,...a],3));
    b.add(geo,col);
  }
  // Центр холки, масштаб наростов, половина ширины спины, центр одного глаза.
  const marks={
    walker:[-.14,1.54,.82,.41,.58,1.64,.17],runner:[-.11,1.01,.81,.32,.95,.99,.21],
    brute:[-.36,2.75,1.9,1.13,1.29,2.37,.31],spitter:[-.28,1.32,.95,.49,.965,1.53,.344],
    bomber:[-.12,1.59,.83,.52,.836,1,.185],flyer:[-.1,.17,.51,.22,.594,.121,.191],
    shaman:[-.12,2.46,1.05,.48,.609,2.116,.191]
  };
  const coats8=[null,
    ['#102339','#27517c','#438fb3','#a6e8ff','#efffff','#e0ffff'],
    ['#180f1a','#38232b','#573430','#923d25','#ff9529','#ff5918'],
    ['#10272c','#243631','#545d31','#899f37','#e9d899','#adff49'],
    ['#15111e','#302336','#7f2945','#c3a882','#ffedbd','#ff4361']
  ];
  function costume(route,type){
    const spec=marks[type],pal=coats8[route];if(!spec||!pal)return null;
    const d=['walker','runner','brute'].includes(type)?Models.foe(type):Models.beast(type);
    const [x,y,u,w,ex,ey,ez]=spec,[,base,mid,high,tip,fire]=pal;
    const colors=pal.map(c=>new THREE.Color(c));
    // Не трогаем цвет мешка плевуна, заряда подрывника и заклинаний шамана.
    for(const mesh of [d.solid,d.limb,d.glow]){
      const {color:c,position:p}=mesh.attributes;
      for(let i=0;i<c.count;i+=3){
        const a=(p.getX(i)+p.getX(i+1)+p.getX(i+2))/3,b=(p.getY(i)+p.getY(i+1)+p.getY(i+2))/3;
        const light=(c.getX(i)+c.getY(i)+c.getZ(i))/3;
        let ix=light<.011?0:light<.036?1:light<.12?2:light<.42?3:4;
        if(mesh===d.glow){
          if(Math.abs(a-ex)<.23*u&&Math.abs(b-ey)<.17*u)ix=route===4?0:5;
          else if(['walker','runner','brute'].includes(type))ix=5;else continue;
        }else if(mesh===d.solid){
          if(route===4&&a>ex-.52*u&&b>ey-.38*u)ix=4;
          else if(b>y+.11*u&&a<ex-.31*u)ix=Math.max(ix,3);
          else if(route===2&&ix===2&&b<y)ix=1;
        }
        const col=colors[ix],f=.85+.25*Math.abs(mesh.attributes.normal.getY(i));
        for(let j=i;j<i+3;j++)c.setXYZ(j,f*col.r,f*col.g,f*col.b);
      }
    }
    const s=include(K(),d.solid),g=include(K(),d.glow);
    const at=(a,b,c)=>[x+a*u,y+b*u,c*w];
    // Ледяной гребень: три разных скола и длинная светлая грань.
    if(route===1){
      for(let i=-1;i<=1;i++){
        const h=i===0?.81:.51;
        s.cone(.21*u,h*u,4,i?high:tip,{x:x-.14*u,y:y+(h*.5-.16)*u,z:i*w*.58,rz:.49,rx:i*.6,sz:.72});
        flap(g,fire,at(.02,-.05,i*.61),at(-.11,.04,i*.77),at(-.31,h-.24,i*.91));
      }
      for(const k of [-1,1])s.cone(.098*u,.44*u,3,high,{x,y:y-.27*u,z:k*w*.94,rx:PI+k*.28});
    }
        if(route===2){
      // Расщеплённые шлаковые плиты. Излом продолжается на боку.
      for(const k of [-1,1]){
        s.cone(.31*u,.68*u,4,base,{x:x-.07*u,y:y+.071*u,z:k*w*.6,rx:k*.66,rz:.72,sx:1.36});
        flap(g,fire,at(.18,.11,.13*k),at(-.11,.41,.67*k),at(-.29,.02,.61*k));
        flap(g,tip,at(.12,.02,.6*k),at(-.22,.26,.95*k),at(-.02,-.12,1.17*k));
        flap(g,fire,at(-.02,-.12,1.17*k),at(-.24,-.38,1.15*k),at(-.13,-.11,1.2*k));
        g.cone(.092*u,.42*u,3,fire,{x:x-.23*u,y:y+.29*u,z:k*w*.54,rz:.59,rx:k*.24});
      }
      flap(g,'#fff299',at(.01,.14,0),at(-.39,.46,.15),at(-.13,.56,-.08));
    }
        if(route===3){
      // Пара кривых сучьев с огоньками, ряска свисает с холки.
      for(const k of [-1,1]){
        s.cone(.154*u,.69*u,3,'#775539',{x:x-.13*u,y:y+.12*u,z:k*w*.61,rx:k*.69,rz:.49});
        s.cone(.096*u,.43*u,3,high,{x:x-.14*u,y:y+.32*u,z:k*w*.83,rz:-.42,rx:k*.28});
        g.cone(.11*u,.22*u,3,fire,{x:x-.042*u,y:y+.52*u,z:k*w*.93});
        flap(s,high,at(.19,.05,.55*k),at(-.31,.16,.62*k),at(-.32,-.56,1.18*k));
        flap(s,'#91b53c',at(.19,.05,.55*k),at(.13,-.38,1.24*k),at(-.21,.08,.78*k));
      }
      flap(s,mid,at(.18,0,-.64),at(.18,0,.64),at(-.83,.2,0));
    }
        if(route===4){
      // Лицо спрятано в костяной маске. Две прорези, бивни, разорванный вымпел.
      for(const k of [-1,1]){
        s.cone(.153*u,.48*u,3,tip,{x:ex-.105*u,y:ey-.21*u,z:k*ez,rx:PI+k*.36,rz:.21});
        s.cone(.11*u,.73*u,3,high,{x:x-.05*u,y:y+.16*u,z:k*w*.81,rx:k*.77,rz:.91});
        for(let i=0;i<2;i++)flap(s,i?'#bf384c':mid,at(.1,.06,.68*k),at(-.34,.21-i*.24,.58*k),at(-.78+i*.18,.39-i*.67,1.05*k));
        flap(s,tip,at(.04,.05,.83*k),at(-.11,-.56,1.05*k),at(-.15,.04,.94*k));
      }
      s.cone(.11*u,.7*u,3,tip,{x:x-.24*u,y:y+.12*u,rz:.92});
    }
    // Сжимаем только новые выступы, не смещая корпус, глаза и опоры.
    d.solid.computeBoundingBox();d.glow.computeBoundingBox();
    const bounds=d.solid.boundingBox.union(d.glow.boundingBox),top=bounds.max.y;
    let peak=y;
    for(const b of [s,g])for(const p of b.parts.slice(1))for(let i=1;i<p.pos.length;i+=3)peak=Math.max(peak,p.pos[i]);
    const scale=Math.min(1,(top-y)/(peak-y||1));
    for(const b of [s,g])for(const p of b.parts.slice(1))for(let i=0;i<p.pos.length;i+=3){
      if(p.pos[i+1]>y)p.pos[i+1]=y+(p.pos[i+1]-y)*scale;
      for(const j of [0,2]){const axis=j?'z':'x';p.pos[i+j]=Math.min(bounds.max[axis],Math.max(bounds.min[axis],p.pos[i+j]))}
    }
    const def=finish(s,g);
    def.solid.computeVertexNormals();def.glow.computeVertexNormals();
    return {...d,...def};
  }

  window.Models = {
    skin(route,type){return route<=4?costume(route,type):null},
    dress(id,loc){
      const s=K(),g=K(), spec={coal:[7.5,3.4,5.5,0],shop:[7,3.6,5,2.58],forge:[7.5,3.5,5.5,1.29],depot:[8,4,5.5,1.54]}[id];
      if(!spec||!['snow','burn','swamp','dead'].includes(loc))return null;
      const [w,h,d,r]=spec,coal=id==='coal',forge=id==='forge',z=d/2+(coal?.5:forge?.42:.63);
      const e=h+(coal?.162:forge?.37:.2),peak=forge?-1.45:0,L=forge?4.9:w+.79;
      if(loc==='snow'){
        if(coal)s.box(L,.2,2*z,'#dff6ff',{y:h+.61,rx:.121});
        else{
          for(const k of [-1,1])s.box(L,.2,Math.hypot(z,r)+.1,'#dff6ff',{x:peak,y:e+r/2+.12,z:k*z/2,rx:k*Math.atan2(r,z)});
          if(forge)s.box(3,.17,2*z-.15,'#c1deeb',{x:2.47,y:e+.05});
        }
        if(id==='depot')s.cone(2.06,1.49,4,'#e8faff',{y:7.19,z:1.79,ry:PI/4});
        for(let j=-6;j<=6;j++){
          if(Math.abs(j)<2)continue;
          const x=j*w/13,l=.23+.17*((j+6)*7%5);
          s.cone(.141,l,4,'#a8e2fd',{x,y:e-l/2+.07,z,rx:PI});
          s.rock(.33,'#f4fdff',{x,y:e+.091,z,sy:.58,sx:1.42});
        }
      }else if(loc==='burn'){
        for(let j=-4;j<=4;j++){
          const x=j*w*.109,y=e+.22+(j%3)*.11;
          s.box(.47,.32,1.57,'#261e24',{x,y,z:z-.47,rx:.35,ry:.12*j});
          if(j%2)g.box(.092,.08,1.3,'#ff661d',{x,y:y+.16,z:z-.44,rx:.35});
        }
        for(const k of [-1,1]){
          s.box(2.07,.27,.13,'#442926',{x:k*w*.327,y:1.92,z:d/2+.31,rz:k*.45});
          for(let i=0;i<3;i++)s.cone(.23,1.6+.28*i,4,'#342429',{x:k*(w/2-.36*i),y:e+.41,z:z-1.38,rz:k*(.43-.34*i)});
        }
      }else if(loc==='swamp'){
        for(let i=0;i<9;i++){
          const x=(i-4)*w*.11;
          s.rock(.56,i%2?'#526633':'#739033',{x,y:e+.16,z:z-.19,sx:1.47,sy:.66});
          if(i===4)continue;
          s.cone(.185,.86+(i%3)*.39,4,'#809734',{x,y:e-.42,z:z+.045,rx:PI,rz:.15*Math.sin(i)});
        }
        for(const k of [-1,1])for(let j=0;j<3;j++){
          const x=k*(w*.46-.16*(j%2)),y=e-.64-j*.87;
          s.box(.12,1.09,.12,'#44531f',{x,y,z:z-.22,rz:k*(j%2?.29:-.29)});
          flap(s,'#a4bd44',[x,y,z-.22],[x+.42*k,y+.12,z],[x+k*.28,y-.42,z+.17]);
          g.cone(.11,.23,4,'#d5ff71',{x,y:y-.41,z:z-.19});
        }
      }else{
        for(const k of [-1,1]){
          const x=k*w*.323;
          for(let i=0;i<3;i++)s.box(.36,1.51,.12,i%2?'#6d4850':'#422f42',{x:x+k*(i*.37-.18),y:1.93+.07*i,z:d/2+.31,rz:k*(i-1)*.15});
          s.box(1.63,.15,.11,WOOD,{x,y:1.87,z:d/2+.41,rz:k*.57});
          // Паутина под углами крыши.
          const a=w/2, thread=(x,y,len,ang)=>s.box(.034,len,.038,'#cbbad2',{x:k*(a-x),y:e-y,z:z+.04,rz:-k*ang});
          for(let i=0;i<4;i++){
            const t=i*PI/6;
            thread(.92*Math.sin(t),.92*Math.cos(t),1.84,t);
            if(i<3)for(const R of [.83,1.72])thread(.966*R*Math.sin(t+.262),.966*R*Math.cos(t+.262),.52*R,t+1.833);
          }
        }
      }
      return finish(s,g);
    },
    loco() {
      const s=K(),g=K(), wine='#922f2b', brass='#fab95d', enamel='#2c4251';
      const drum=(x,y,z,r,len,col,num=12,b=s)=>b.cyl(r,r,len,num,col,{x,y,z,rz:PI/2});
      // Рама, котёл и люк дымовой коробки с лучевым замком.
      s.box(7,.35,2.14,DARK,{x:-3.5,y:1.01});
      drum(-2.74,2.15,0,.986,4.23,enamel,16);
      drum(-.863,2.15,0,1.043,.73,DARK,16);
      for(const x of [-4.58,-3.76,-2.61,-1.49,-.55])drum(x,2.15,0,1.034,.093,COPPER,16);
      drum(-.476,2.15,0,.861,.181,IRON,16);
      drum(-.368,2.15,0,.695,.085,DARK,16);
      for(let j=0;j<8;j++){
        const a=j*PI/4;
        drum(-.371,2.15+.78*Math.sin(a),.78*Math.cos(a),.046,.086,brass,6);
        if(j<4)s.box(.079,1.11,.066,STEEL,{x:-.302,y:2.15,rx:a});
      }
      drum(-.272,2.15,0,.266,.132,COPPER,10);
      g.box(.079,.25,.25,AMBER,{x:-.19,y:2.15,rx:PI/4});
      // Раструб с латунной кромкой, паровой колпак и свистки.
      s.cyl(.279,.443,.87,10,DARK,{x:-.95,y:3.47});
      s.cyl(.563,.27,.51,10,IRON,{x:-.95,y:4.086});
      for(const [y,r] of [[3.3,.413],[3.875,.351],[4.34,.617]])s.cyl(r,r,.109,10,COPPER,{x:-.95,y});
      s.cyl(.509,.509,.04,10,'#0f1421',{x:-.95,y:4.405});
      for(const x of [-2.108,-3.42]){
        s.cyl(.335,.426,.46,10,IRON,{x,y:3.22});
        s.ball(.336,COPPER,{x,y:3.45,sy:.71});
        s.cyl(.433,.433,.09,10,brass,{x,y:3.132});
      }
      for(const k of [-1,1]){
        const z=k*.527;
        s.cyl(.079,.079,.78,7,COPPER,{x:-4.11,y:3.26,z});
        s.cyl(.132,.132,.135,7,brass,{x:-4.11,y:3.64,z});
      }
      drum(-.314,3.12,0,.392,.51,COPPER);
      drum(-.086,3.12,0,.344,.13,DARK);
      drum(-.027,3.12,0,.294,.051,'#fff2c7',12,g);
      // Кабина с верхней фрамугой. Плоскость под ногами машиниста на 3.75.
      s.box(2.28,1.13,2.46,wine,{x:-5.81,y:1.688});
      g.box(1.942,1.06,2.223,AMBER,{x:-5.8,y:2.852,vary:.025});
      s.box(2.394,.12,2.54,COPPER,{x:-5.802,y:2.27});
      s.box(2.5,.19,2.82,DARK,{x:-5.75,y:3.465});
      s.box(2.44,.069,2.77,COPPER,{x:-5.75,y:3.58});
      s.box(2.27,.136,2.41,DEEP,{x:-5.75,y:3.681});
      for(const k of [-1,1]){
        for(const x of [-6.84,-5.81,-4.78])s.box(.169,1.172,.182,wine,{x,y:2.83,z:k*1.144});
        s.box(2.15,.076,.123,WOOD,{x:-5.81,y:3.119,z:k*1.15});
        s.box(1.398,.416,.092,DEEP,{x:-5.8,y:1.79,z:k*1.241});
        for(const a of [-1,1])s.box(.679,.066,.071,brass,{x:-5.8+a*.286,y:1.788,z:k*1.308,rz:a*.22});
        s.box(.221,.221,.099,brass,{x:-5.8,y:1.79,z:k*1.334,rz:PI/4});
        // Боковой паропровод, поручни, цилиндр и тяга.
        s.box(4.37,.146,.426,wine,{x:-2.625,y:1.49,z:1.037*k});
        drum(-2.925,2.56,1.018*k,.049,3.867,brass,7);
        drum(-2.96,1.78,.997*k,.108,3.879,COPPER,8);
        for(const x of [-4.41,-3.08,-1.59])s.box(.081,.106,.359,STEEL,{x,y:2.56,z:.944*k});
        drum(-1.107,.99,1.045*k,.3,.986,IRON,10);
        for(const x of [-1.512,-.71])drum(x,.99,1.045*k,.322,.083,brass,10);
      }
      // Колёсные пальцы сзади доходят до плоскости спиц. Концы тяги
      // расположены точно над осями трёх больших колёс.
      const rod=K(),mid=(-5.6-2.35)/2;
      rod.box(3.25,.143,.081,STEEL);
      rod.box(2.944,.041,.093,IRON);
      for(const x of [-5.6,-3.95,-2.35]){
        rod.cyl(.148,.148,.129,8,IRON,{x:x-mid,rx:PI/2});
        rod.cyl(.091,.091,.456,8,COPPER,{x:x-mid,rx:PI/2});
      }
      return {
        rod:rod.build(),rods:[-1,1].map(k=>({x:mid,y:.72,z:k*1.184})),crank:.34,
        solid:s.build(),glow:g.build(),lamp:[0,3.12,0],chimney:[-.95,4.5,0],cab:[-5.8,1.75,0],
        wheels:[1,-1].flatMap(k=>[[-.85,.42],[-2.35,.72],[-3.95,.72],[-5.6,.72]].map(([x,r])=>({x,y:r,z:k*1.05,r})))
      };
    },
    wagon(n) {
      const s=K(),g=K(),paint=['#993c33','#246864','#455182'][n],gold='#f2b56a';
      s.box(7,.319,2.13,DARK,{y:.949});
      s.box(6.82,2.055,2.476,paint,{y:2.064});
      s.box(7,.2,2.835,DARK,{y:3.173});
      s.box(6.942,.151,2.441,'#344052',{y:3.3445});
      for(const k of [-1,1]){
        const z=k*1.27;
        s.box(6.83,.109,.144,COPPER,{y:1.206,z});
        s.box(6.96,.064,.104,gold,{y:3.078,z:k*1.363});
        s.box(6.85,.071,.121,COPPER,{y:1.924,z});
        s.box(6.93,.05,.091,COPPER,{y:3.394,z:k*1.144});
        for(const m of [-1,1]){
          s.box(.121,1.98,.13,DEEP,{x:m*3.298,y:2.092,z});
          s.box(.451,.239,.268,IRON,{x:m*2.157,y:.809,z:k*1.032});
          s.box(.124,.376,.186,COPPER,{x:3.35*m,y:2.675,z:k*1.347});
          g.box(.145,.22,.206,n===2&&m<0?'#ff4e32':'#ffcd7a',{x:3.35*m,y:2.675,z:k*1.357});
          s.box(.14,1.572,.118,STEEL,{x:3.475*m,y:1.86,z:k*.65});
          for(let j=0;j<4;j++)s.box(.135,.075,.645,STEEL,{x:3.481*m,y:1.16+j*.393,z:k*.848});
        }
        for(let i=-2;i<=2;i++){
          const x=i*1.264;
          if(n===2&&Math.abs(i)<=1)continue;
          s.box(1.149,1.016,.14,DEEP,{x,y:2.441,z});
          g.box(.976,.8,.079,n===1?'#ffe4a4':AMBER,{x,y:2.441,z:z+k*.069,vary:.02});
          s.box(.066,.83,.116,WOOD,{x,y:2.441,z:z+k*.101});
          s.box(1.028,.064,.116,WOOD,{x,y:2.61,z:z+k*.101});
          if(n===0){
            for(const m of [-1,1])s.box(.135,.739,.08,'#a74035',{x:x+m*.404,y:2.436,z:z+k*.127,rz:m*.072});
            s.box(1.089,.39,.065,DEEP,{x,y:1.553,z});
            s.box(.949,.292,.081,paint,{x,y:1.553,z});
          }
        }
        if(n===1){
          s.box(1.074,1.668,.17,'#f2dda5',{y:2.06,z:z+k*.174});
          for(const [w,h] of [[.781,.268],[.268,.781]])s.box(w,h,.073,'#228884',{y:2.137,z:z+k*.27});
        }
        if(n===2){
          for(let i=-4;i<=4;i++)s.box(.382,1.697,.172,i%2?WOOD:DEEP,{x:i*.4,y:2.145,z});
          for(const m of [-1,1])s.box(3.614,.119,.126,STEEL,{y:2.151,z:z+k*.129,rz:m*.383});
          s.box(.558,.558,.161,gold,{y:2.151,z:z+k*.208,rz:PI/4});
        }
      }
      for(let j=-4;j<=4;j++)s.box(.05,.024,2.16,IRON,{x:j*.755,y:3.404});
      for(const z of [-.42,.42])s.box(.495,.137,.272,COPPER,{x:3.61,y:.95,z});
      return {solid:s.build(),glow:g.build(),roof:3.42,wheels:[1,-1].flatMap(k=>[-2.7,-1.6,1.6,2.7].map(x=>({x,y:.48,z:k*1.05,r:.48})))};
    },
    wheel,
    // limbs: одинаковые конечности, качаются вокруг точки крепления. ph: фаза, amp: размах.
    // Городские находки. Оси качания и петля задаются в town.js.
    find(kind){
      const s=K(),g=K(),gold='#ffcb66',red='#a43932',mint='#579693';
      if(kind==='belfry'){
        for(const k of [-1,1]){
          for(const l of [-1,1]){
            const x=k*1.16,z=l*1.16;
            s.box(.29,6.84,.29,WOOD,{x,y:3.42,z});
            s.box(.44,.48,.44,IRON,{x,y:.24,z});
            for(const y of [.51,3.78,6.45])s.box(.36,.16,.36,COPPER,{x,y,z});
          }
          for(const y of [1.24,2.94]){
            s.box(2.84,.18,.14,'#aa6949',{z:1.24*k,y,rz:(y<2?-1:1)*k*.61});
            s.box(.14,.18,2.84,DEEP,{x:1.23*k,y,rx:k*.61});
          }
          s.box(2.66,.24,.24,WOOD,{y:3.92,z:1.16*k});
          s.box(.24,.24,2.66,WOOD,{y:3.92,x:1.16*k});
          s.box(1,.15,.19,gold,{x:k*.92,y:6.52,z:1.17,rz:k*-.78});
        }
        s.box(2.6,.18,.22,DARK,{y:6.74}).box(2.8,.22,2.8,DEEP,{y:6.95});
        s.cyl(.47,1.96,1.24,4,red,{y:7.68,ry:PI/4}).box(.74,.17,.74,COPPER,{y:8.37});
        s.cone(.24,.79,6,DARK,{y:8.82});
        s.box(.66,.66,.1,red,{y:3.95,z:1.31,rz:PI/4});
        g.box(.27,.27,.12,gold,{y:3.95,z:1.335,rz:PI/4});
        for(const x of [-1.15,1.15])g.box(.21,.38,.1,AMBER,{x,y:3.39,z:1.3});
      }else if(kind==='bell'){
        // Ступенчатый бронзовый раструб, тёмный низ и видимый язык.
        for(const [a,b,h,y,c] of [[.32,.55,.23,.635,'#e59842'],[.55,.62,.59,.225,'#bd7031'],[.62,.87,.32,-.23,'#d88a37'],[.87,.95,.12,-.45,gold],[.57,.57,.07,.46,gold],[.68,.7,.07,-.14,mint],[.84,.84,.035,-.52,DEEP]])
          s.cyl(a,b,h,10,c,{y});
        s.cyl(.1,.1,.38,6,IRON,{y:.94}).cyl(.065,.065,.28,5,DARK,{y:-.65}).rock(.2,COPPER,{y:-.86});
        for(const z of [-.6,.6])s.box(.24,.24,.065,gold,{z,y:.18,rz:PI/4});
      }else if(kind==='safe'){
        s.box(1.74,1.8,.12,'#101823',{y:1.25,z:-.64});
        for(const x of [-.95,.95]){
          s.box(.2,2.3,1.38,IRON,{x,y:1.15});
          for(const y of [.23,2.18])s.box(.13,.13,.04,COPPER,{x,y,z:.68,rz:PI/4});
        }
        s.box(1.7,.35,1.4,DARK,{y:.175}).box(1.7,.15,1.4,STEEL,{y:2.225});
        s.box(1.7,.1,1.18,IRON,{y:1.15}).box(1.69,.045,.05,COPPER,{y:1.16,z:.6});
        for(const y of [.47,1.32])for(let i=-1;i<=1;i++){
          const x=i*.49;
          s.box(.46,.24,.75,'#d28b24',{x,y,z:.18});
          g.box(.4,.155,.035,gold,{x,y,z:.565});
          if(i<1)g.box(.42,.19,.56,'#ffe595',{x:x+.23,y:y+.22,z:.21});
        }
      }else if(kind==='door'){
        const hub={x:.95,y:1.25,rx:PI/2};
        s.box(1.7,1.8,.18,STEEL,{x:.85,y:1.25}).box(1.46,1.57,.06,'#26434f',{x:.85,y:1.25,z:.11});
        for(const y of [.71,1.79])s.cyl(.105,.105,.34,6,COPPER,{y,z:.085});
        s.cyl(.55,.55,.08,10,DARK,{...hub,z:.18}).cyl(.46,.46,.09,10,COPPER,{...hub,z:.24});
        for(let i=0;i<3;i++)s.box(1.03,.09,.1,gold,{x:.95,y:1.25,z:.34,rz:i*PI/3});
        s.cyl(.19,.19,.12,8,IRON,{...hub,z:.41});
        g.box(.12,.12,.03,AMBER,{x:.95,y:1.25,z:.48,rz:PI/4});
        for(const x of [.24,1.46])for(const y of [.61,1.89])s.box(.09,.09,.09,STEEL,{x,y,z:.15});
      }
      return {solid:s.build(),glow:g.parts.length?g.build():null};
    },

    // Фасады смотрят на путь (+z). Погашенные окна не требуют второго материала.
    yard(role,lit=false){
      const s=K(),g=K(),paint=lit?'#ac5134':'#665354',roof=lit?'#325262':'#343e4d',
        cream='#e6c897',brick='#8c4538',oak='#b07b50',fire='#ff983a';
      const box=(x,y,z,w,h,d,c,rz=0,b=s)=>b.box(w,h,d,c,{x,y,z,rz});
      const pane=(x,y,z,w,h)=>{
        box(x,y,z,w+.25,h+.22,.14,DEEP);
        box(x,y,z+.081,w,h,.055,lit?'#ffdf8b':DARK,0,lit?g:s);
        box(x,y,z+.14,.09,h,.08,WOOD);
        box(x,y-.52*h,z+.14,w+.32,.12,.27,cream);
        if(lit)box(x,y+.1,z+.14,w,.08,.07,WOOD);
        else for(const k of [-1,1])box(x,y+.18*k,z+.19+.03*k,w+.27,.18,.09,k>0?oak:WOOD,.28*k);
      };
      const lamp=(x,y,z)=>{
        box(x,y,z,.37,.51,.37,lit?AMBER:DARK,0,lit?g:s);
        for(const k of [-1,1])box(x,y+.29*k,z,.48,.1,.48,DARK);
        s.cone(.38,.28,4,COPPER,{x,y:y+.47,z,ry:PI/4});
      };
      function hut(x,y,w,h,d,z,r){
        box(x,y+h/2,z,w,h,d,paint);
        for(const k of [-1,1]){
          box(x+k*(w/2-.07),y+h/2,z+d/2,.2,h,.2,DEEP);
          box(x,y+.18+(k+1)*(h-.36)/2,z,w+.19,.31,d+.19,WOOD);
        }
        box(x,y+h,z,w+.56,.21,d+.57,DARK);
        s.prism(w+.5,r,d+.52,roof,{x,y:y+h+.1,z});
        box(x,y+h+r+.1,z,w+.56,.17,.25,COPPER);
        for(const l of [-.43,-.22,0,.22,.43])
          s.box(.075,.09,Math.hypot(r,d/2+.26),IRON,{x:x+w*l,y:y+h+.135+r/2,z:z+d/4+.13,rx:Math.atan2(r,d/2+.26)});
      }
      if(role==='fixer'){
        hut(-.48,0,5.38,3.6,3.53,-.43,1.28);
        box(-1.46,1.51,1.38,2.94,3,.17,DARK);
        for(const k of [-1,1]){
          const x=-1.46+.69*k;
          box(x,1.48,1.49,1.34,2.81,.12,lit?'#346363':IRON);
          box(x,1.05,1.58,1.88,.14,.1,STEEL,.89*k);
          pane(x,2.41,1.59,.91,.56);
          box(-1.46+.17*k,1.52,1.63,.12,.36,.11,AMBER);
        }
        if(!lit)box(-1.46,1.44,1.77,3.06,.31,.12,oak,-.22);
        // Крупный рожковый ключ на фронтоне мастерской.
        box(1,2.39,1.43,1.68,1.72,.16,DARK);
        box(1,2.38,1.56,.24,1.38,.12,cream,-.64);
        box(1.28,2.73,1.56,.65,.21,.13,cream,-.64);
        for(const k of [-1,1])box(1.36+k*.2,2.86-k*.15,1.56,.19,.52,.13,cream,-.64);
        s.cyl(.25,.25,.16,8,cream,{x:.6,y:1.86,z:1.58,rx:PI/2});
        lamp(-.04,3.34,1.73);
        // Дрезина на обрезке рельсов.
        for(const z of [1.58,2.29]){
          box(2.05,.08,z,2.86,.16,.17,IRON);
          for(const x of [1.34,2.77]){
            s.cyl(.37,.37,.22,8,DARK,{x,y:.51,z,rx:PI/2});
            s.cyl(.16,.16,.26,6,COPPER,{x,y:.51,z,rx:PI/2});
          }
        }
        box(2.05,.8,1.94,2.31,.29,.97,'#d5722c');
        box(2.05,1.28,1.94,.23,.92,.24,STEEL);
        box(2.05,1.74,1.94,1.73,.15,.18,WOOD,-.23);
        for(const k of [-1,1])box(2.05+.83*k,1.74-.19*k,1.94,.18,.16,.89,DARK);
      }else if(role==='stoker'){
        hut(-.66,0,4.95,3.08,3.48,-.36,.96);
        for(const [y,a,b,h,c] of [[.65,.91,.91,1.3,IRON],[3.71,.56,.89,5.2,brick],[6.28,.67,.67,.36,DARK],[6.58,.61,.61,.24,brick],[6.71,.49,.49,.04,lit?fire:DARK]])
          s.cyl(a,b,h,10,c,{x:2.36,y,z:-.93});
        for(const y of [2.3,4.4,5.86])s.cyl(.98-.063*y,.99-.063*y,.19,10,y===4.4?cream:IRON,{x:2.36,y,z:-.93});
        pane(-2.17,2.02,1.43,1.1,1.13);
        box(.05,1.23,1.47,2.16,2.38,.43,DARK);
        box(.05,1.31,1.72,1.74,1.68,.16,IRON);
        box(.05,1.29,1.83,1.49,1.33,.1,lit?fire:DARK,0,lit?g:s);
        if(lit)for(const k of [-1,0,1])g.cone(.24,.86-.3*k*k,5,'#ffea77',{x:.05+k*.41,y:1.05,z:1.88,rz:-k*.21});
        for(let i=-2;i<=2;i++)box(.05+i*.31,1.28,2.03,.1,1.47,.14,DARK);
        if(!lit)box(.05,1.21,2.15,2.43,.28,.13,oak,.42);
        box(.05,.21,1.8,2.4,.42,1.13,IRON);
        for(let i=0;i<16;i++){
          const a=i*2.4,r=i<10?.68:.32;
          s.rock(.43,i%3?DARK:IRON,{x:2.29+r*Math.cos(a),y:i<10?.39:.91,z:1.33+r*Math.sin(a),sy:.84,ry:a});
        }
        box(2.58,1.68,1.29,.12,1.82,.13,oak,-.32);
        box(2.32,.96,1.29,.43,.58,.14,STEEL,-.32);
        box(2.86,2.51,1.29,.52,.14,.17,STEEL,-.32);
      }else if(role==='gunner'){
        for(const k of [-1,1])for(const l of [-1,1]){
          const x=k*1.44,z=l*1.17-.43;
          box(x,1.78,z,.33,3.56,.33,WOOD);
          box(x,.25,z,.56,.5,.55,IRON);
        }
        for(const k of [-1,1]){
          box(0,1.79,.77+.09*k,3.87,.22,.17,oak,k*.75);
          s.box(.19,.21,3.54,DEEP,{x:k*1.45,y:1.82,z:-.43,rx:.85*k});
        }
        box(0,3.48,-.21,5.6,.32,4.06,WOOD);
        hut(0,3.63,4.1,2.01,2.92,-.61,1.06);
        for(const x of [-.92,.92])pane(x,4.71,.91,1.42,1.05);
        for(const x of [-2.57,-.72,1.01,2.57])box(x,4,1.73,.15,.99,.15,DEEP);
        box(0,4.47,1.73,5.48,.13,.17,oak);
        for(const x of [-2.19,-1.36])box(x,1.89,1.98,.15,3.78,.19,oak);
        for(let i=0;i<9;i++)box(-1.775,.28+i*.41,2,.93,.11,.13,cream);
        box(.81,1.39,1.08,.22,2.78,.21,DEEP);
        for(let i=0;i<5;i++)s.cyl(1.06-i*.21,1.06-i*.21,.11,12,i%2?cream:'#c63a2d',{x:.81,y:1.92,z:1.24+i*.08,rx:PI/2});
        box(2.57,4.9,1.72,.14,1.58,.14,DARK);
        box(2.87,5.62,1.72,.83,.13,.19,IRON);
        lamp(3.1,5.02,1.72);
      }
      return {solid:s.build(),glow:g.parts.length?g.build():null};
    },

    rider(role){
      const s=K(),g=K(),l=K(),gun=role==='gunner',fix=role==='fixer',coal=role==='stoker';
      const coat={gunner:'#ce862c',fixer:'#258e85',stoker:'#b1432e',trader:'#824690'}[role];
      const skin=coal?'#c27a4b':'#ffbb83',hair=fix?'#944129':coal?'#3a2627':'#583236';
      const gold='#efac46',linen='#ffdfae',leather='#362435',wide=coal?1.19:gun||fix?1:1.1;
      // От плеча к кисти. Инструменты держатся на стороне +z.
      function shaft(a,b,r,color){
        const [x,y,z]=a,dx=b[0]-x,dy=b[1]-y,dz=b[2]-z;
        s.cyl(r*.84,r,Math.hypot(dx,dy,dz),6,color,{x:x+dx/2,y:y+dy/2,z:z+dz/2,rx:Math.atan2(dz,dy),rz:-Math.atan2(dx,Math.hypot(dy,dz))});
      }
      s.cyl(.365,.32,.812,8,coat,{y:1.029,sz:wide*1.12});
      s.cyl(.342,.35,.109,8,leather,{y:.797,sz:wide*1.13});
      s.box(.062,.127,.168,gold,{x:.342,y:.794});
      s.cyl(.32,.37,.136,8,gun?'#de4537':fix?'#92ebc2':linen,{y:1.422});
      s.rock(.353,skin,{x:.045,y:1.698,sz:1.03});
      s.rock(.362,hair,{x:-.092,y:1.717,sy:1.061});
      s.box(.103,.096,.106,skin,{x:.335,y:1.673});
      for(const k of [-1,1]){
        s.box(.061,.082,.053,DARK,{x:.327,y:1.756,z:k*.116});
        const hand=k>0?[gun?.41:.511,gun?1.137:1.044,gun?.307:.459]:gun?[.804,1.124,.181]:[.28,.91,-.459];
        shaft([.015,1.32,k*.35*wide],hand,.151,coat);
        s.rock(.132,gun||coal?leather:skin,{x:hand[0],y:hand[1],z:hand[2]});
      }
      l.cyl(.149,.123,.498,6,IRON,{y:-.249});
      l.box(.361,.2,.259,leather,{x:.054,y:-.58});
      if(gun){
        s.cyl(.577,.567,.069,10,'#63362c',{y:1.947,sx:1.11});
        s.cyl(.246,.369,.309,8,'#9f5431',{y:2.102,sz:.94});
        s.cyl(.351,.372,.08,8,leather,{y:2.006});
        g.rock(.069,gold,{x:.369,y:2.018});
        s.box(.21,.403,.074,'#de4537',{x:-.34,y:1.295,z:-.268,rz:-.49});
        // Приклад, латунная коробка и длинный ствол.
        s.box(.703,.17,.137,WOOD,{x:.366,y:1.212,z:.294,rz:.102});
        s.box(.38,.153,.166,COPPER,{x:.71,y:1.224,z:.294});
        shaft([.736,1.254,.294],[1.695,1.254,.294],.068,IRON);
        s.box(.102,.186,.161,DARK,{x:1.619,y:1.269,z:.294});
        shaft([.631,1.382,.294],[.988,1.382,.294],.072,leather);
        g.box(.031,.084,.085,'#99deff',{x:1.001,y:1.38,z:.294});
        for(const k of [-1,1])s.rock(.093,hair,{x:.317,y:1.6,z:k*.09,sy:.57,sz:1.43,rx:-k*.29});
      }else if(fix){
        s.rock(.413,'#ffaf26',{y:1.897,sy:.73});
        s.cyl(.394,.421,.068,8,gold,{x:.064,y:1.88});
        s.box(.11,.068,.688,'#ffcd63',{y:2.121,rx:.09,sz:.74});
        s.box(.114,.201,.233,DARK,{x:.37,y:1.975});
        g.cyl(.091,.091,.072,6,'#defff9',{x:.439,y:1.983,rz:PI/2});
        s.rock(.182,hair,{x:-.403,y:1.566,sy:1.66,rz:-.338});
        s.box(.11,.418,.368,'#154458',{x:.297,y:1.084});
        // Открытый зев ключа заметен сверху.
        s.box(.112,1.04,.117,STEEL,{x:.514,y:1.272,z:.526,rz:-.086,rx:.253});
        s.box(.128,.431,.141,DARK,{x:.477,y:.863,z:.46,rz:-.086});
        s.box(.164,.178,.347,'#d1dfeb',{x:.562,y:1.746,z:.65});
        for(const k of [-1,1])s.box(.152,.242,.106,'#c4d5ea',{x:.561,y:1.894,z:.65+k*.156,rx:k*.31});
        s.box(.4,.269,.54,WOOD,{x:-.281,y:.908});
      }else if(coal){
        s.cyl(.304,.379,.211,9,IRON,{y:1.988});
        s.box(.335,.062,.55,DARK,{x:.279,y:1.907,rz:-.154});
        s.rock(.294,hair,{x:.149,y:1.521,sy:.83});
        s.box(.136,.529,.483,DEEP,{x:.326,y:1.089});
        for(const k of [-1,1]){
          s.cyl(.102,.116,.097,6,COPPER,{x:.308,y:1.991,z:k*.139,rz:-PI/2});
          g.box(.044,.111,.124,'#ff9145',{x:.36,y:1.996,z:k*.139});
        }
        shaft([.376,.446,.173],[.688,1.805,.87],.055,WOOD);
        s.box(.105,.086,.314,COPPER,{x:.376,y:.452,z:.173,rx:.48});
        s.box(.108,.527,.417,IRON,{x:.729,y:1.954,z:.951,rz:-.224,rx:.468});
        for(const k of [-1,1])s.box(.159,.497,.058,STEEL,{x:.766,y:1.944-.091*k,z:.951+.184*k,rz:-.224,rx:.468});
        s.box(.117,.077,.459,STEEL,{x:.784,y:2.181,z:1.07,rz:-.224,rx:.468});
        s.box(.144,.355,.061,COPPER,{x:.779,y:1.881,z:.915,rz:-.224,rx:.468});
      }else{
        s.cyl(.499,.49,.07,10,leather,{y:1.955});
        s.cyl(.362,.299,.574,9,'#44274f',{y:2.257});
        s.cyl(.323,.327,.096,9,'#e48934',{y:2.083});
        s.box(.11,.17,.26,coat,{x:.335,y:1.438});
        s.cone(.219,.52,6,linen,{x:.258,y:1.354,rx:PI});
        s.box(.417,.688,.732,DEEP,{x:-.421,y:1.048});
        for(const k of [-1,1])s.box(.448,.699,.062,COPPER,{x:-.422,y:1.048,z:k*.226});
        s.box(.286,.086,.284,leather,{x:.51,y:.969,z:.452});
        g.box(.206,.241,.199,AMBER,{x:.51,y:.821,z:.452});
        s.box(.267,.069,.261,COPPER,{x:.51,y:.679,z:.452});
        for(const k of [-1,1])s.rock(.083,linen,{x:.332,y:1.613,z:k*.117,sy:.66,sz:1.75,rx:k*.39});
      }
      return {solid:s.build(),glow:g.build(),limb:l.build(),limbs:[-1,1].map(k=>({x:0,y:.68,z:.17*k,ph:k>0?0:PI,amp:.65}))};
    },
    event(kind){
      const s=K(),g=K(),oak='#986442',tar='#382a30',brass='#edaa50',red='#b23730',ivory='#ffdfac';
      if(kind==='stand'){
        for(let i=-2;i<=2;i++)s.box(2.61,.178,.426,i%2?oak:WOOD,{y:1.011,z:.44*i});
        for(const k of [-1,1]){
          for(const x of [-1.08,1.08])s.box(.207,1,.207,tar,{x,y:.491,z:.88*k});
          s.box(2.73,.184,.151,DEEP,{y:.875,z:1.021*k});
          s.box(1.315,.132,.131,oak,{x:.522*k,y:.507,z:.93,rz:k*.544});
          s.box(.15,.806,.15,tar,{x:1.14*k,y:1.442,z:-.913});
        }
        s.box(2.598,.115,.163,oak,{y:1.808,z:-.913});
        s.box(.132,3.684,.132,DARK,{x:-1,y:1.842,z:-.869});
        s.box(.934,.103,.138,COPPER,{x:-.687,y:3.568,z:-.869});
        s.box(.673,.094,.091,IRON,{x:-.799,y:3.322,z:-.869,rz:.795});
        s.box(.061,.259,.061,DARK,{x:-.354,y:3.418,z:-.869});
        s.cone(.396,.246,4,IRON,{x:-.354,y:3.246,z:-.869,ry:PI/4});
        g.box(.364,.51,.364,'#ffdf89',{x:-.354,y:2.889,z:-.869});
        s.box(.457,.094,.457,COPPER,{x:-.354,y:2.625,z:-.869});
        s.box(.476,.323,.054,red,{x:-1.159,y:2.534,z:-.785,rz:.183});
      }else if(kind==='ravine'){
        // Общие вершины соседних граней образуют сплошные берега и русло.
        // У самого моста сечение меняется чаще, вдали грани шире.
        const zList=Array.from({length:65},(_,i)=>{const t=(i-32)/32;return 210*t*(.21+.79*t*t)});
        function strip(a,b,color,flip=false){
          const xyz=[];
          for(let i=1;i<a.length;i++){
            const [u,v,w,q]=[a[i-1],a[i],b[i],b[i-1]];
            xyz.push(...u,...(flip?w:v),...(flip?v:w),...u,...(flip?q:w),...(flip?w:q));
          }
          const geo=new THREE.BufferGeometry();
          geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
          s.add(geo,color,{vary:.155});
        }
        const shores=[];
        for(const k of [1,-1]){
          const lip=k>0?0:36;
          let edge=zList.map(z=>[lip,0,z]);
          for(const [d,h,rough,c] of [[.9,-2,.73,'#635564'],[2,-8,1.22,'#514a65'],[3.8,-9.6,1.1,'#776679'],[5.2,-18,1.36,'#363957'],[8.2,-24.8,1.07,'#29344b'],[11.4,-26,.51,'#5a7188']]){
            const row=zList.map((z,i)=>[lip+k*(d+rough*Math.sin(i*5.73+k*h)) + d*.143*Math.sin(z*.139),h+(h===-26?0:Math.sin(i*7.83+d)*.69),z]);
            strip(edge,row,c,k<0);edge=row;
          }
          shores.push(edge);
          for(let i=0;i<15;i++){
            const z=i*4.43-31.4;
            s.rock(1.624+i%3*.584,i%2?'#50546e':'#40475e',{x:lip+k*(i%3===0?7:3.88),y:i%3===0?-23.73:-11.81-i%4,z,sy:1.7,ry:i});
          }
        }
        const [west,east]=shores;
        let prev=west;
        for(const [t,c] of [[.066,'#8ab4bd'],[.249,'#356e89'],[.708,'#1a506f'],[.944,'#337f92'],[1,'#93c7c8']]){
          const row=west.map(([x,y,z],i)=>[x+(east[i][0]-x)*t,y,z]);
          strip(prev,row,c);prev=row;
        }
        for(let i=0;i<28;i++){
          const z=(i-14)*3.85,x=17.8+Math.sin(z*.139)*1.66+Math.cos(i*9.075)*4.55;
          s.prism(1.61+i%4*.47,.053,.316,'#76b2bd',{x,y:-25.994,z,ry:PI/2+.23*Math.sin(i)});
        }
      }else if(kind==='bridge'){
        // Головки рельсов рисует игра. Здесь подошвы, верх на y = 0,2.
        for(let j=-2;j<=2;j++)s.box(.682,.178,4.73,j%2?WOOD:oak,{x:j*.89,y:.03});
        for(const k of [-1,1]){
          s.box(4.5,.087,.224,IRON,{y:.1565,z:k*1.05});
          s.box(4.5,.422,.309,tar,{y:-.239,z:k*1.345});
          s.box(4.5,.104,.336,COPPER,{y:-.418,z:k*1.345});
          for(const x of [-1.75,1.75])s.box(.15,1.237,.148,DEEP,{x,y:.552,z:k*2.178});
          s.box(4.5,.134,.14,oak,{y:1.128,z:k*2.178});
          s.box(4.024,.126,.118,WOOD,{y:.595,z:k*2.179,rz:k*.235});
          s.box(.377,26.36,.359,tar,{y:-13.32,z:k*2.063,rx:-k*.04});
          for(const j of [-1,1])s.box(2.535,.212,.201,WOOD,{x:j*.966,y:-1.251,z:k*1.56,rz:j*.642});
          for(let i=0;i<2;i++){
            const x=k*(.92-i*.51),y=i?.36:.57;
            g.cone(.285,y*2,4,i?'#ffce48':'#ff5f23',{x,y,z:k*2.096,rz:.24,sz:.66});
          }
        }
        for(let i=0;i<5;i++){
          const y=-.973-i*5.04,span=3.06+i*.414;
          s.box(.217,.199,Math.hypot(span,5.04),i%2?oak:WOOD,{y:y-2.32,rx:(i%2?1:-1)*Math.atan2(5.04,span)});
          s.box(.456,.286,span+.705,DEEP,{y:y+.232});
        }
      }else if(kind==='cart'){
        s.box(15,.261,2.54,oak,{y:1.0195});
        for(const x of [-4.08,4.08])s.box(4.15,.106,.057,STEEL,{x,y:.52,z:1.243});
        s.box(14.657,.334,2.13,tar,{y:.762});
        for(const k of [-1,1]){
          s.box(15,.141,.137,brass,{y:1.07,z:k*1.237});
          s.box(14.94,.209,.131,red,{y:.852,z:k*1.177});
          s.box(15,.11,.17,IRON,{y:.055,z:k*1.028});
          for(const x of [-5.91,-2.25,2.25,5.91]){
            s.cyl(.45,.45,.191,9,DARK,{x,y:.523,z:k*1.058,rx:PI/2});
            s.cyl(.267,.267,.079,7,COPPER,{x,y:.523,z:k*1.168,rx:PI/2});
          }
          for(const x of [-7.04,7.04]){
            s.box(.156,3.62,.156,tar,{x,y:2.92,z:k*1.103});
            s.box(.239,.338,.229,brass,{x,y:1.402,z:k*1.103});
            s.box(1.36,.125,.127,oak,{x:x-Math.sign(x)*.451,y:4.21,z:k*1.103,rz:Math.sign(x)*.733});
          }
          // Полог поднят над витриной. Стойки только по краям.
          s.box(14.866,.131,.172,DEEP,{y:4.67,z:k*1.299});
          for(let i=-5;i<=5;i++){
            const x=i*1.34,c=i%2?ivory:red;
            s.box(1.341,.113,1.64,c,{x,y:4.953,z:k*.767,rx:k*.283});
            if(k>0)s.box(1.34,.199,.075,c,{x,y:4.635,z:1.551});
          }
        }
        for(let i=0;i<3;i++){
          const x=-2.1+i*3.4;
          const top=[1.535,1.51,1.433][i];
          s.box(1.63,top-1.23,1.465,DEEP,{x,y:(top+1.07)/2});
          s.box(1.781,.08,1.552,oak,{x,y:top-.04});
          s.box(1.46,.178,.081,'#1e4950',{x,y:1.25,z:.744});
          s.box(.427,.063,.112,brass,{x,y:1.25,z:.799});
        }
        for(let i=-2;i<=2;i++){
          const x=i*3.12;
          g.box(.186,.264,.186,i%2?'#7ff2de':AMBER,{x,y:4.438,z:1.339});
          s.box(.248,.078,.248,DARK,{x,y:4.276,z:1.339});
        }
        for(let i=0;i<3;i++)s.box(1.142,.774,1.23,i===2?WOOD:DEEP,{x:i===1?-4.43:-5.74,y:i===2?2.311:1.537,ry:i*.084});
      }else if(kind==='kit'){
        s.box(.608,.352,.362,red,{y:-.029});
        s.box(.631,.098,.381,'#ed643c',{y:.168});
        for(const k of [-1,1])s.box(.05,.119,.081,DARK,{x:.128*k,y:.245});
        s.box(.302,.055,.083,STEEL,{y:.311});
        g.box(.262,.077,.383,ivory,{y:-.015});
        g.box(.081,.266,.387,ivory,{y:-.015});
        s.box(.615,.045,.37,DEEP,{y:-.202});
      }
      return {solid:s.build(),glow:g.parts.length?g.build():null};
    },
    hero() {
      const s=K(),g=K(),l=K(), jacket='#dc532c', leather='#59302b', skin='#ffb781', hat='#15465a';
      // Короткая куртка, сигнальный шарф и две лямки. На спине остаётся место под груз.
      s.cyl(.355,.32,.7,8,jacket,{y:1.06,sz:1.19});
      s.cyl(.36,.37,.14,8,leather,{y:.8,sz:1.13});
      s.box(.1,.14,.22,COPPER,{x:.35,y:.81});
      for(const k of [-1,1]){
        s.box(.6,.58,.079,leather,{y:1.15,z:.203*k,rx:-k*.15});
        s.box(.068,.11,.1,AMBER,{x:-.304,y:1.25,z:.19*k});
        s.rock(.207,jacket,{x:.075,y:1.26,z:k*.405,sy:1.26});
        s.cyl(.133,.109,.42,7,hat,{x:.29,y:1.14,z:.32*k,rz:1.32});
        s.rock(.121,leather,{x:.49,y:1.11,z:.31*k});
      }
      s.cyl(.39,.31,.14,9,'#ffac21',{y:1.44});
      s.box(.19,.5,.096,'#ff952a',{x:-.31,y:1.29,z:-.39,rx:.38,rz:-.36});
      s.ball(.316,skin,{y:1.697,x:.045,sy:1.04});
      s.rock(.313,leather,{x:.04,y:1.571,sy:.68});
      s.rock(.087,skin,{x:.346,y:1.684});
      for(const k of [-1,1]){
        s.rock(.097,leather,{x:.324,y:1.603,z:k*.092,sz:1.42,rx:-.35*k});
        s.box(.05,.067,.045,DARK,{x:.326,y:1.756,z:.117*k});
        s.cyl(.122,.122,.095,8,leather,{x:.015,y:1.738,z:.29*k,rx:PI/2});
        s.cyl(.078,.078,.1,8,COPPER,{x:.015,y:1.738,z:.31*k,rx:PI/2});
      }
      s.cyl(.389,.323,.215,10,hat,{y:1.966,rz:.09});
      s.cyl(.35,.343,.057,10,COPPER,{y:1.886});
      s.cyl(.33,.33,.05,10,DARK,{x:.252,y:1.841,sx:.78});
      s.cyl(.136,.136,.11,8,COPPER,{x:.343,y:1.992,rz:PI/2});
      g.cyl(.088,.088,.04,8,'#ffedb1',{x:.41,y:1.992,rz:PI/2});
      s.box(.736,.146,.119,WOOD,{x:.456,y:1.17,z:.335});
      s.cyl(.058,.058,.732,7,STEEL,{x:1.01,y:1.21,z:.335,rz:PI/2});
      for(const x of [.69,.82,1.321])s.cyl(.076,.076,.061,7,COPPER,{x,y:1.21,z:.335,rz:PI/2});
      s.box(.23,.074,.23,DARK,{x:.02,y:.961,z:-.472});
      g.box(.17,.233,.17,AMBER,{x:.02,y:.82,z:-.472});
      s.box(.23,.074,.23,COPPER,{x:.02,y:.68,z:-.472});
      l.cyl(.157,.117,.43,7,hat,{y:-.185});
      l.cyl(.144,.128,.255,7,leather,{y:-.46});
      l.box(.37,.175,.256,leather,{x:.057,y:-.566});
      l.box(.393,.052,.268,DARK,{x:.057,y:-.654});
      return {solid:s.build(),glow:g.build(),limb:l.build(),limbs:[{x:0,y:.68,z:.17,ph:0,amp:.85},{x:0,y:.68,z:-.17,ph:PI,amp:.85}]};
    },
    // Вожак — шестилапый зверь с маской из кости и короной раздвоенных рогов.
    beast(type){
      const s=K(),g=K(),l=K(),limbs=[],ink='#120f24',fur='#312647',slate='#53456c',ivory='#f3d4ab';
      // Тонкие пластины с обеими сторонами для перепонок и расколотого панциря.
      function plate(builder,color,a,b,c){
        const geo=new THREE.BufferGeometry();
        geo.setAttribute('position',new THREE.Float32BufferAttribute([...a,...b,...c,...c,...b,...a],3));
        builder.add(geo,color);
      }
      const pair=(x,y,z,amp,rest=0,ph=0)=>{
        for(const k of [-1,1])limbs.push({x,y,z:k*z,amp,rest,ph:ph+(k<0?PI:0)});
      };
      if(type==='spitter'){
        const ice='#91f5ff';
        s.rock(.65,fur,{x:-.23,y:.91,sx:1.43});
        s.rock(.54,slate,{x:.32,y:1.23,sx:1.12});
        s.rock(.46,ink,{x:.71,y:1.44,sx:1.22,sy:.8,sz:1.17});
        // Холодная железа под челюстью, тёмное сопло с ободком.
        g.ball(.44,ice,{x:.82,y:.94,sy:1.08,sz:1.13});
        s.cyl(.245,.34,.39,'#4684a0',{x:1.14,y:1.38,rz:-1.68});
        g.cyl(.21,.21,.06,ice,{x:1.34,y:1.36,rz:-1.68});
        s.cyl(.14,.14,.07,ink,{x:1.35,y:1.36,rz:-1.68});
        s.cone(.32,1.03,5,fur,{x:-1.23,y:.84,rz:1.31});
        for(const k of [-1,1]){
          g.rock(.11,'#f2ffff',{x:.965,y:1.53,z:.344*k,sy:.68,sx:1.47});
          for(let i=0;i<3;i++){
            const x=.02-i*.365,y=1.62-i*.153,z=.28*k;
            s.cyl(.124,.21,.64,4,'#518cb5',{x,y,z,rx:k*.36,rz:.53});
            g.cone(.136,.36,4,ice,{x:x-.245,y:y+.393,z:z+k*.143,rx:k*.36,rz:.53});
          }
        }
        l.box(.21,.56,.2,ink,{y:-.25,rz:-.27});
        l.rock(.17,'#608a9f',{y:-.52,sx:1.47,sy:.72});
        pair(.38,.64,.36,.61);pair(-.68,.64,.33,.55,0,PI);
      }else if(type==='bomber'){
        // Раскалённая сфера под коркой. Неровный зазор между островками лавы.
        const core='#ff4b12',gold='#ffdf55';
        g.ball(.681,core,{x:-.12,y:1,sz:1.06});
        const point=(a,b,r)=>[-.12+r*Math.cos(a)*Math.cos(b),1+r*Math.sin(b),1.06*r*Math.sin(a)*Math.cos(b)];
        for(let j=0;j<4;j++)for(let i=0;i<8;i++){
          const rim=(x,y)=>{
            const row=j+y,col=(i+x)%8;
            const twist=.29*Math.sin(3.7*row+2.3*col);
            const rise=row===0||row===4?0:.154*Math.cos(col*3.1+row*1.2);
            return point((col+twist)*PI/4,(row-2+rise)*PI/4,.818);
          };
          const a=rim(0,0),b=rim(1,0),c=rim(1,1),d=rim(0,1);
          const mid=a.map((v,k)=>(v+b[k]+c[k]+d[k])/4);
          const inset=v=>v.map((u,k)=>u*.84+mid[k]*.16);
          const color=(i+j)%3?'#392038':'#6b303b';
          if(j)plate(s,color,inset(a),inset(b),inset(c));
          if(j<3)plate(s,color,inset(c),inset(d),inset(a));
        }
        s.rock(.4,ink,{x:.56,y:.94,sy:.93,sz:1.1});
        for(const k of [-1,1]){
          g.rock(.118,gold,{x:.836,y:1,z:.185*k,sz:1.37,sy:.7,rx:k*.44});
          s.cone(.17,.44,5,fur,{x:.48,y:1.24,z:k*.29,rx:k*.56,rz:.75});
          s.cyl(.14,.2,.27,5,ink,{x:-.42,y:1.56,z:k*.26,rx:k*.53,rz:.41});
          g.cone(.13,.32,5,gold,{x:-.52,y:1.75,z:k*.38,rx:k*.53,rz:.41});
        }
        l.rock(.214,fur,{y:-.14,sy:1.23});
        l.box(.39,.17,.25,ink,{x:.08,y:-.367});
        pair(0,.456,.335,.85);
      }else if(type==='flyer'){
        s.rock(.353,fur,{sx:1.68,sy:.79});
        s.rock(.291,ink,{x:.427,y:.045,sz:1.16});
        s.cone(.164,.395,5,'#dcad77',{x:.718,y:-.05,rz:-1.91});
        for(const k of [-1,1]){
          g.rock(.103,'#cbff54',{x:.594,y:.121,z:.191*k,sy:.67,sx:1.29});
          s.cone(.126,.4,4,slate,{x:.277,y:.253,z:k*.224,rz:.7,rx:k*.69});
          s.cone(.152,.64,4,slate,{x:-.557,z:k*.147,rz:1.47,ry:k*.33});
          s.cone(.082,.26,4,ivory,{x:.062,y:-.262,z:k*.18,rz:-2.66});
          limbs.push({x:0,y:.08,z:k*.212,ph:k>0?0:PI,amp:.73,rest:-k*PI/2,axis:'x'});
        }
        // Сгиб крыла и три вытянутых пальца с фестонами между ними.
        const root=[.3,0,0],joint=[.59,-.72,.18],tip=[.08,-1.86,.03];
        const edge=[tip,[-.21,-1.29,-.05],[-.74,-1.4,0],[-.38,-.85,-.05],[-.88,-.65,0],[-.36,-.35,-.04],[-.23,0,0],root];
        for(let i=1;i<edge.length;i++)plate(l,i%2?'#784371':'#a05c87',joint,edge[i-1],edge[i]);
        for(const [i,v] of [root,tip,edge[2],edge[4]].entries()){
          const dx=v[0]-joint[0],dy=v[1]-joint[1],dz=v[2]-joint[2],h=Math.hypot(dx,dy,dz);
          l.cyl(i?.018:.082,.075,h,4,i?slate:ivory,{x:joint[0]+dx/2,y:joint[1]+dy/2,z:joint[2]+dz/2,rz:-Math.atan2(dx,Math.hypot(dy,dz)),rx:Math.atan2(dz,dy)});
        }
        l.cone(.093,.28,4,ivory,{x:.646,y:-.74,z:.185,rz:-1.68});
      }else{
        const halo='#dd78ff',star='#fff0cb';
        s.cyl(.278,.563,1.33,7,fur,{y:.965});
        s.cyl(.307,.717,.63,7,slate,{y:1.57});
        g.cyl(.426,.465,.089,7,halo,{y:1.656});
        s.rock(.52,ink,{x:.012,y:2.062,sy:1.14});
        s.rock(.389,ivory,{x:.304,y:2.055,sx:.65,sy:1.32,sz:1.11});
        s.cone(.214,.47,5,ivory,{x:.452,y:1.82,rz:-2.93});
        g.rock(.126,halo,{x:.56,y:2.312,sy:1.47,sz:.73});
        for(let i=0;i<7;i++){
          const a=i*PI*2/7;
          s.cone(.232,.737,4,i%2?ink:fur,{x:.396*Math.cos(a),z:.396*Math.sin(a),y:.47+.087*Math.cos(3*a),rx:PI});
        }
        for(const k of [-1,1]){
          s.rock(.148,ink,{x:.502,y:2.103,z:k*.183,sy:.76,sz:1.16,rx:k*.45});
          g.rock(.087,star,{x:.609,y:2.116,z:k*.191,sz:1.42,sy:.59,rx:k*.44});
          s.cyl(.115,.186,.622,6,'#927090',{y:2.454,z:k*.548,rx:k*.94});
          s.cone(.134,.718,6,ivory,{x:-.063,y:2.971,z:k*.737,rx:-k*.196,rz:.204});
          g.rock(.104,halo,{y:2.635,z:k*.801,sz:1.29});
          for(let i=0;i<2;i++){
            const x=i?-.177:.04,y=i?2.482:1.889,z=k*(i?1.071:1.243);
            s.rock(.163,slate,{x,y,z,sy:1.46,rz:.37});
            g.rock(.109,halo,{x:x+.079,y,z:z+k*.04,sz:1.18,sy:.88});
          }
        }
        l.cyl(.172,.244,.663,6,fur,{y:-.319});
        l.rock(.17,ivory,{y:-.701,sy:1.22});
        pair(0,1.551,.565,.21,1.134);
      }
      return {solid:s.build(),glow:g.build(),limb:l.build(),limbs};
    },
    bossHurt(n){return Models.boss(n,true)},
    boss(n=0,wounded=false) {
      const s=K(),g=K(),l=K(),limbs=[];
      const pelt='#21182f', mane='#473056', ash='#795677', bone='#e2bfa1', tip='#ffe0a2';
      const hot='#ff502d', eye='#fff067', black='#100e1e';
      s.ball(1.76,pelt,{x:-.64,y:3.06,sx:1.52,sy:.88,sz:.93});
      s.rock(2.02,mane,{x:.58,y:3.78,rz:-.18,sz:1.11});
      s.rock(1.37,black,{x:1.85,y:4.19,sy:1.13,sz:1.09});
      s.rock(.94,pelt,{x:2.96,y:3.72,sx:1.35,sz:1.18,sy:.86});
      s.rock(.61,black,{x:3.84,y:3.78,sz:1.26,sy:.76});
      s.rock(.86,black,{x:2.84,y:3.01,sy:.46,sx:1.38});
      g.rock(.91,hot,{x:3.02,y:3.235,sz:1.09,sy:.21,sx:1.23});
      // Гребень спускается от загривка к хвосту.
      for(let i=0;i<6;i++){
        const x=.56-i*.61,y=5.31-i*.285;
        s.cone(.492,1.92-i*.135,5,i%2?ash:mane,{x,y,rz:1.03,sz:.76});
        g.rock(.27,hot,{x:x-.48,y:y+.12,sx:1.6,sy:.47,rz:-.34});
      }
      s.cone(.71,3.1,6,pelt,{x:-3.1,y:3.04,rz:1.24});
      for(const k of [-1,1]){
        // Наклон глаз, клыки и светящиеся виски видны и сверху.
        s.rock(.68,bone,{x:2.73,y:4.92,z:k*.62,sx:1.22,sy:.48,sz:1.09,rx:-k*.46,rz:.31});
        g.rock(.54,hot,{x:2.94,y:4.51,z:k*.72,sx:.98,sy:.58,sz:1.23,rx:-k*.43});
        g.rock(.33,eye,{x:3.24,y:4.53,z:k*.72,sx:.83,sy:.65,sz:1.24,rx:-k*.43});
        s.cone(.234,1.16,6,bone,{x:3.49,y:3.04,z:k*.69,rz:PI-.24});
        s.cone(.16,.69,5,tip,{x:3.08,y:3.15,z:k*.88,rz:PI-.15});
        s.cone(.52,1.86,5,ash,{x:1.23,y:5.06,z:k*1.26,rx:k*.72,rz:.97});
        s.cyl(.28,.47,1.83,7,bone,{x:1.55,y:5.65,z:k*1.27,rx:k*.78,rz:.81});
        if(wounded&&k===(n%2?-1:1)){
          s.cyl(.29,.38,.51,6,'#563341',{x:.99,y:6.06,z:k*1.67,rz:.71,rx:k*.17});
          g.cyl(.23,.27,.1,6,'#fff2a5',{x:.84,y:6.25,z:k*1.71,rz:.71,rx:k*.17});
          for(let j=0;j<3;j++)s.cone(.108,.33+j*.12,4,bone,{x:.69+j*.13,y:6.31,z:k*(1.56+.12*j),rz:.84-j*.2});
        }else{
        s.cone(.319,1.82,6,tip,{x:.51,y:6.55,z:k*1.78,rx:k*.17,rz:.71});
        s.cone(.227,1.12,6,bone,{x:1.25,y:6.5,z:k*1.87,rx:k*.51,rz:-.21});
        }
        if(wounded){
          // Раскрытая пластина на плече и горячая сердцевина под ней.
          const color=['#ff8d38','#8dffff','#ffed63','#dbff6a','#ff76dd'][n];
          s.rock(.85,black,{x:.26,y:4.13,z:k*2.14,sy:1.2,sz:.32});
          g.rock(.52,color,{x:.27,y:4.17,z:k*2.39,sy:1.23,sz:.17,rz:-.56});
          for(let i=0;i<5;i++){
            const a=i*1.256+n*.32;
            const ray=(t,r)=>[.27+r*Math.cos(t),4.17+r*Math.sin(t),k*(2.52-r*.17)];
            flap(g,color,ray(a-.28,.4),ray(a+.28,.4),ray(a+.14,1.48));
            s.cone(.28,.97,4,i%2?ash:mane,{x:.27+.82*Math.cos(a),y:4.17+.85*Math.sin(a),z:k*2.27,rx:k*.38,rz:a-1.21});
          }
          g.box(1.62,.17,.15,color,{x:2.41,y:4.91,z:k*1.15,rz:-.89,ry:-k*.16});
          g.box(.79,.13,.14,color,{x:2.27,y:5.34,z:k*.83,rz:.23,ry:-k*.52});
        }
        for(let j=0;j<4;j++){
          if(wounded&&j===1)continue;
          const x=.52-.52*j,y=4.5-j*.44,z=k*(1.63-.062*j);
          s.rock(.82,j%2?mane:ash,{x,y,z,sx:1.59,sy:.48,sz:.72,rz:.32});
          g.rock(.45,hot,{x:x+.34,y:y-.09,z:z+k*.498,sx:1.54,sy:.18,sz:.18,rz:.42});
          s.cone(.402,1.97,5,mane,{x:x-.73,y:y+.22,z,rz:1.27});
        }
        s.rock(.85,pelt,{x:1.1,y:2.51,z:k*1.28});
        for(let j=0;j<3;j++)limbs.push({x:1.38-j*1.57,y:2.53,z:k*(1.37-.13*j),ph:(k<0?PI:0)+j*2.09,amp:j===0?.8:.63,rest:.22-j*.2});
      }
      s.rock(.49,bone,{x:2.51,y:5.14,sx:.98,sy:1.14,sz:.64});
      g.rock(.24,hot,{x:2.81,y:5.41,sz:.76,sy:1.54});
      // Силуэт рейса сохраняется и после окраски тела в main.js.
      if(n===1){
        for(const k of [-1,1])for(let j=0;j<5;j++){
          const x=.76-j*.627,y=5.32-j*.293,z=k*(1.037-j*.085),h=2.37-j*.258;
          const at=t=>({x:x-t*.566,y:y+t*.729,z:z+k*t*.397,rx:k*.5,rz:.602});
          s.cyl(.192,.421,h*.72,5,'#5caed4',at(0));
          g.cone(.205,h*.41,5,'#a1faff',at(h*.56));
          if(j<3)s.cone(.193,.97,5,'#b8e2f6',{x:3.12-j*.445,y:2.633,z:k*.789,rx:PI});
        }
      }else if(n===2){
        for(const k of [-1,1])for(let j=0;j<4;j++){
          const x=1-j*.876,y=5.181-j*.36,z=k*1.111;
          s.rock(.676,black,{x,y,z,sy:1.21});
          g.rock(.48,hot,{x,y:y+.425,z:z+k*.168,sy:.96});
          g.cone(.317,1.037,5,eye,{x:x-.278,y:y+.906,z,rz:.49});
          s.cone(.318,1.39,4,pelt,{x:x-.65,y:y+.84,z,rz:.759});
        }
      }else if(n===3){
        for(const k of [-1,1])for(let j=0;j<6;j++){
          const x=1.29-j*.602,y=4.967-j*.286,z=k*(1.831-.092*j);
          s.rock(.592,'#506f44',{x,y,z,sy:.73});
          s.cone(.247,1.37+(j%3)*.55,4,'#719353',{x,y:y-.709,z:z+k*.398,rx:PI-k*.114});
          if(j%2===0){
            s.cyl(.068,.113,.578,4,'#81ae56',{x,y:y+.421,z,rx:k*.4});
            g.cone(.346,.298,6,'#aaff97',{x,y:y+.806,z:z+k*.173});
          }
        }
      }else if(n===4){
        // Зубцы полукругом, центральный камень висит над лбом.
        for(let i=-3;i<=3;i++){
          const a=i*.429,x=1.157+1.128*Math.cos(a),z=1.51*Math.sin(a),h=2.281-.328*Math.abs(i);
          s.cyl(.163,.322,h,5,'#ac784d',{x,y:5.348+h*.45,z,rx:a*.29,rz:-.107});
          g.rock(.247,'#fb99ff',{x:x+.141,y:5.319+h*.926,z:z+Math.sin(a*.29)*h*.5,sy:1.62});
        }
        for(const k of [-1,1]){
          s.cyl(.157,.183,1.917,6,'#f2bc5e',{x:1.885,y:5.614,z:k*.834,rx:k*1.57,rz:.467});
          for(let i=0;i<3;i++)g.rock(.192,'#cb6aff',{x:1.638-i,y:4.288-i*.27,z:k*2.369,sy:1.69});
        }
      }
      l.cyl(.52,.31,1.52,7,pelt,{y:-.66,x:-.12,rz:-.22});
      l.rock(.59,mane,{y:-1.27,x:-.27});
      l.cyl(.345,.43,.92,6,ash,{y:-1.74,x:-.106,rz:.38});
      l.rock(.54,pelt,{y:-2.14,x:.19,sx:1.48,sy:.72,sz:1.18});
      for(const z of [-.33,0,.33])l.cone(.183,.78,5,bone,{x:.71,y:-2.29,z,rz:-2.08});
      return {solid:s.build(),glow:g.build(),limb:l.build(),limbs};
    },
    road(kind) {
      const s=K(),g=K(), brass='#efae58', red='#ff4635';
      if(kind==='post'){
        s.cyl(.103,.148,3.44,6,WOOD,{y:1.72});
        s.cyl(.29,.395,.39,7,IRON,{y:.195});
        s.box(.197,.18,1.32,WOOD,{y:3.39,z:-.5});
        s.box(.128,.99,.125,COPPER,{y:2.987,z:-.36,rx:-.81});
        s.box(.127,.49,.109,DARK,{y:3.178,z:-.955});
        for(const y of [.52,2.59,3.34])s.cyl(.178,.178,.153,6,COPPER,{y});
        g.box(.208,.187,.174,AMBER,{y:3.39,z:-1.02});
      }else if(kind==='bag'){
        s.rock(.421,'#dd863a',{y:-.062,sz:1.06,sx:.92});
        s.cyl(.135,.312,.229,7,'#ec9c46',{y:.203});
        s.cyl(.212,.104,.154,7,'#b1552c',{y:.373});
        s.cyl(.153,.154,.072,7,DEEP,{y:.297});
        g.cyl(.425,.421,.106,8,'#ffe88b',{y:-.068,sx:.92});
        g.box(.11,.321,.318,'#fff7ba',{x:-.358,y:-.048,rx:PI/4});
      }else if(kind==='barricade'){
        for(let i=0;i<4;i++){
          const x=(i%2?1:-1)*.167,y=.378+i*.4;
          s.cyl(.237,.249,3.71,7,i%2?WOOD:DEEP,{x,y,rx:PI/2+(i%2?.049:-.045)});
        }
        for(const k of [-1,1]){
          s.box(.268,2.09,.25,IRON,{x:-.46,z:k*1.59,y:1.047});
          s.box(.21,2.31,.187,WOOD,{x:.397,z:k*1.45,y:1.113,rz:.38});
          s.box(.435,.165,.422,DARK,{x:-.46,y:2.018,z:k*1.59});
          g.cyl(.152,.184,.307,8,red,{x:-.46,y:2.241,z:k*1.59});
          s.box(.146,2.253,.32,COPPER,{x:-.523,y:1.252,z:k*.891,rx:k*.81});
          g.box(.071,2.39,.223,red,{x:-.845,y:1.21,rx:k*.777});
          s.box(.145,2.56,.343,DARK,{x:-.752,y:1.21,rx:k*.777});
          for(let j=0;j<3;j++)s.rock(.302,IRON,{x:.6-j*.48,y:.261,z:k*(1.19+j*.108)});
        }
        g.box(.105,.42,.42,'#ffe5ad',{x:-.89,y:1.21,rx:PI/4});
      }else if(kind==='tunnel'){
        const brick=['#647284','#516073','#728190'], hill='#384557';
        // Каменные клинья в плоскости yz. Внутренняя дуга r=2.4 над опорами 3.6.
        const wedge=(a,b,r,R,x,depth,col)=>{
          const v=[];
          for(const X of [x,x+depth])for(const [angle,rad] of [[a,r],[a,R],[b,R],[b,r]]){
            v.push([X,3.6+rad*Math.sin(angle),rad*Math.cos(angle)]);
          }
          const faces=[0,1,2,0,2,3,4,6,5,4,7,6];
          for(let i=0;i<4;i++){const j=(i+1)%4;faces.push(i,i+4,j+4,i,j+4,j)}
          const geo=new window.THREE.BufferGeometry();
          geo.setAttribute('position',new window.THREE.BufferAttribute(new Float32Array(faces.flatMap(i=>v[i])),3));
          s.add(geo,col);
        };
        s.box(.042,6,4.8,'#02030a',{x:.621,y:3,vary:0});
        s.box(44.9,7.63,9.28,hill,{x:23.55,y:3.815});
        for(let i=0;i<15;i++){
          const a=i*PI/15,b=(i+1)*PI/15;
          wedge(a,b,2.4,3.68,i===7?-.73:-.49,1.95,i===7?COPPER:brick[i%3]);
          wedge(a,b,3.68,3.94,-.56,1.81,IRON);
          wedge(a,b,3.94,5.26,.072,1.21,hill);
        }
        for(const k of [-1,1]){
          for(let i=0;i<5;i++)s.box(1.79,.72,1.42,brick[i%3],{x:.42,y:.36+i*.72,z:k*3.11});
          for(const y of [.29,3.41])s.box(2.061,.379,1.676,IRON,{x:.349,y,z:k*3.241});
          s.box(1.62,3.63,1.568,hill,{x:.856,y:1.815,z:k*4.56});
          s.box(.91,.144,.15,DARK,{x:-.836,y:3.5,z:k*3.15});
          s.cone(.468,.34,6,COPPER,{x:-1.172,y:3.412,z:k*3.15});
          g.cyl(.251,.267,.696,6,'#ffe79e',{x:-1.173,y:2.931,z:k*3.15});
          s.cyl(.349,.233,.163,6,DARK,{x:-1.173,y:2.537,z:k*3.15});
          for(let i=0;i<4;i++)g.box(.112,.146,.83,AMBER,{x:-.51,y:.91+.48*i,z:k*3.13,rx:-k*.37});
          for(let i=0;i<10;i++){
            const r=3.5+(i*7%3)*.73;
            s.rock(r,i%2?hill:'#45566d',{x:5.2+i*3.96,y:1.41+i%4,z:k*5.291,ry:i,sx:.96,sy:1.44});
          }
        }
        for(let i=0;i<7;i++)s.rock(5.85,i%2?hill:'#435268',{x:6.19+i*5.49,y:7.2,z:Math.cos(i*7)*1.81,sy:1.2+(i%3)*.53,ry:i*.81});
        s.box(.18,1,1,COPPER,{x:-.749,y:6.776,rx:PI/4});
        g.box(.128,.557,.557,'#ffe088',{x:-.862,y:6.776,rx:PI/4});
      }
      return {solid:s.build(),glow:g.parts.length?g.build():null};
    },
    foe(type) {
      const s=K(),g=K(),l=K(),limbs=[];
      const fur='#201b36', shell='#483862', horn='#9986b4', mask='#100e21';
      const beast=type==='runner', giant=type==='brute';
      const eye=beast?'#ff9a41':giant?'#ff3945':'#ff557b';
      const add=(x,y,z,ph,amp,rest=0)=>limbs.push({x,y,z,ph,amp,rest});
      if(beast){
        // Длинный силуэт, лезвия гривы и хвост-перо.
        s.rock(.56,fur,{sx:1.7,sy:.61,sz:.67,y:.73});
        s.rock(.42,shell,{x:.35,y:.83,sz:1.14});
        s.rock(.34,mask,{x:.78,y:.88,sx:1.35,rz:-.23});
        s.cone(.17,1.08,5,shell,{x:-1,y:.89,rz:1.2});
        for(let i=0;i<4;i++)s.cone(.15,.47,4,shell,{x:.17-.23*i,y:1.13-.085*i,rz:.96});
        for(const k of [-1,1]){
          s.cone(.135,.58,5,horn,{x:.57,y:1.19,z:.22*k,rz:.89,rx:k*.47});
          g.rock(.108,eye,{x:.95,y:.99,z:.21*k,sx:1.75,sy:.6,rz:-.29});
          s.cone(.06,.2,4,horn,{x:1.01,y:.68,z:k*.12,rx:PI});
          add(.46,.72,k*.23,k>0?0:.77,1.02);
          add(-.47,.72,k*.23,PI+(k>0?0:.77),.96);
        }
        l.cyl(.145,.065,.62,5,fur,{x:-.04,y:-.29,rz:-.18});
        l.cone(.105,.31,4,horn,{x:.014,y:-.62,rz:-1.87});
      }else if(giant){
        // Таран с каменным панцирем, раздвоенными бивнями и раскалёнными швами.
        s.rock(1.14,fur,{x:-.12,y:1.77,sy:1.13,sz:1.22});
        s.rock(1.02,shell,{x:-.38,y:2.19,sz:1.26});
        s.rock(.77,mask,{x:.68,y:2.18,sy:1.12});
        for(const k of [-1,1]){
          s.rock(.73,shell,{y:2.09,z:1.04*k,sx:1.14});
          s.rock(.53,fur,{x:.15,y:2.26,z:1.19*k,sy:.81});
          for(let j=0;j<3;j++){
            s.cone(.23,.84,5,horn,{x:-.59+j*.36,y:2.74-j*.1,z:k*(.83+j*.23),rx:k*.61,rz:.48});
            g.box(.49,.078,.08,eye,{x:.08,y:2.4-j*.16,z:k*(1.51+j*.04),rz:-.45});
          }
          s.cyl(.17,.3,.82,6,horn,{x:.57,y:2.64,z:k*.77,rx:k*1.08});
          s.cone(.19,.86,6,'#e3c8ab',{x:.7,y:3.14,z:1.13*k,rz:-.4});
          g.rock(.21,eye,{x:1.29,y:2.37,z:k*.31,sz:1.48,sy:.54,rx:-k*.42});
          s.cone(.13,.48,5,horn,{x:1.2,y:1.93,z:k*.37,rz:-.34});
          add(-.18,1.28,k*.53,k>0?0:PI,.54);
          add(.23,2,k*1.16,k>0?PI:0,.42,.54);
        }
        g.rock(.22,eye,{x:.88,y:1.54,sy:1.58});
        l.cyl(.29,.39,1,6,fur,{y:-.49});
        l.rock(.42,shell,{y:-.88,sx:1.21});
        for(const z of [-.19,.19])l.cone(.145,.43,4,horn,{x:.22,y:-1.08,z,rz:-2.5});
      }else{
        s.cyl(.45,.29,.82,6,fur,{y:1.06,rz:-.22});
        s.rock(.47,shell,{x:.02,y:1.32,sz:1.38});
        s.rock(.41,mask,{x:.26,y:1.57,sy:1.05});
        for(let j=-2;j<=2;j++)s.cone(.17,.6-.07*Math.abs(j),4,shell,{x:-.31,y:.75,z:j*.165,rz:2.66});
        for(const k of [-1,1]){
          s.cone(.12,.7,5,horn,{x:.04,y:1.83,z:k*.27,rx:k*.42,rz:.56});
          g.rock(.109,eye,{x:.58,y:1.64,z:k*.17,sy:.61,sz:1.31,rx:-k*.42});
          s.cone(.13,.46,5,shell,{x:-.09,y:1.48,z:k*.53,rx:k*.8,rz:.71});
          add(0,.79,k*.19,k>0?0:PI,.74);
          add(.11,1.36,k*.51,k>0?PI:0,.43,1.05);
        }
        l.cyl(.135,.079,.62,5,fur,{y:-.29});
        for(const z of [-.058,.058])l.cone(.068,.29,4,horn,{x:.045,y:-.668,z,rz:-2.7});
      }
      return {solid:s.build(),glow:g.build(),limb:l.build(),limbs};
    },
    // Дверь смотрит на +z, стоит в x = 0. size: [ширина, глубина] для столкновений.
    building(id) {
      const s=K(),g=K();
      const [w,h,d,paint,roof]={
        coal:[7.5,3.4,5.5,'#556980','#253346'],shop:[7,3.6,5,'#9f5352','#513655'],
        forge:[7.5,3.5,5.5,'#954d37','#382e3b'],depot:[8,4,5.5,'#397378','#18394b']
      }[id];
      const z=d/2, front=z+.12, trim='#e6b881';
      s.box(w,h,d,paint,{y:h/2+.15});
      s.box(w+.22,.46,d+.22,IRON,{y:.23});
      for(const k of [-1,1]){
        for(const m of [-1,1])s.box(.24,h,.24,DEEP,{x:k*(w/2-.05),y:h/2+.21,z:m*(z-.05)});
        s.box(w,.18,.15,WOOD,{y:h-.09,z:k*front});
        s.box(.17,.16,d,WOOD,{x:k*w/2,y:h-.09});
        for(const a of [-1,1]){
          s.box(.12,1.56,1.22,DEEP,{x:k*w/2,y:1.96,z:a*1.19});
          g.box(.08,1.23,.95,AMBER,{x:k*(w/2+.05),y:1.96,z:a*1.19});
          s.box(.14,1.29,.095,DEEP,{x:k*(w/2+.06),y:1.96,z:a*1.19});
        }
        const x=k*w*.323;
        s.box(1.66,1.62,.2,DEEP,{x,y:1.94,z});
        g.box(1.39,1.32,.12,id==='forge'?'#ff8035':AMBER,{x,y:1.94,z:front});
        s.box(.1,1.4,.12,WOOD,{x,y:1.94,z:front+.07});
        s.box(1.5,.09,.12,WOOD,{x,y:2.1,z:front+.07});
        s.box(1.86,.127,.38,trim,{x,y:1.19,z:front});
        s.box(.17,2.74,.31,DEEP,{x:k*.891,y:1.54,z:front});
        s.box(.11,1.07,.13,COPPER,{x:k*1.14,y:2.54,z:front+.36,rx:-.8});
      }
      s.box(1.76,2.54,.23,DEEP,{y:1.47,z});
      g.box(1.43,2.27,.17,'#ffb34e',{y:1.41,z:front,vary:0});
      s.box(2.74,.18,1.19,roof,{y:2.87,z:z+.49,rx:.16});
      for(let i=0;i<3;i++)s.box(2.38,.29-.073*i,.47,WOOD,{y:.145-.0365*i,z:z+.26+.48*i});
      function crate(x,y,Z){
        s.box(.84,.78,.78,WOOD,{x,y,z:Z});
        for(const dy of [-.29,.29])s.box(.9,.124,.84,trim,{x,y:y+dy,z:Z});
        s.box(.94,.104,.086,trim,{x,y,z:Z+.4,rz:.68});
      }
      function stack(x,Z,Y,H,r){
        s.cyl(r*.72,r,H,8,DEEP,{x,y:Y+H/2,z:Z});
        for(const a of [.27,.68,.96])s.cyl(r*.92,r*.95,.19,8,IRON,{x,y:Y+a*H,z:Z});
        g.cyl(r*.59,r*.59,.06,8,'#ff7841',{x,y:Y+H,z:Z});
      }
      if(id==='coal'){
        // Погрузочный бункер и ребристая односкатная кровля.
        s.box(w+.79,.3,d+1,roof,{y:h+.35,rx:.121});
        for(let i=-4;i<=4;i++)s.box(.088,.137,d+1.08,STEEL,{x:i*.91,y:h+.53,rx:.121});
        for(const x of [-3.06,-1.07])for(const Z of [-.92,.92])s.box(.145,2.4,.145,IRON,{x,y:4.56,z:Z});
        s.cyl(1.77,.77,1.42,4,IRON,{x:-2.04,y:5.28,ry:PI/4});
        s.box(2.58,.23,2.58,COPPER,{x:-2.04,y:5.94});
        for(let j=0;j<13;j++)s.rock(.46,'#25293a',{x:-2.04+.87*Math.sin(j*2.4),y:6.02+j%3*.075,z:.88*Math.cos(j*2.4)});
        for(let j=0;j<9;j++)s.rock(.4,'#242538',{x:-3.24+(j%3)*.48,y:.32+Math.floor(j/3)*.21,z:z+1-Math.floor(j/3)*.32});
        crate(2.66,.39,z+.54);
      }else if(id==='forge'){
        s.box(w+.57,.37,d+.59,roof,{y:h+.18});
        s.prism(4.9,1.29,d+.84,roof,{x:-1.45,y:h+.33});
        stack(2.42,-.66,h+.24,3.85,.95);stack(1.17,.71,h+.24,2.77,.57);
        s.box(1.85,1.03,1.04,IRON,{x:-2.61,y:.515,z:z+.61});
        g.box(1.31,.51,1.06,'#ff6525',{x:-2.61,y:.564,z:z+.65});
        for(let i=0;i<5;i++)s.box(.071,.57,.084,DARK,{x:-3.11+i*.25,y:.55,z:z+1.19});
        s.cyl(.38,.53,.83,8,WOOD,{x:2.44,y:.42,z:z+.77});
        s.box(.55,.44,.51,DARK,{x:2.44,y:1,z:z+.77});
        s.box(1.15,.3,.51,STEEL,{x:2.35,y:1.27,z:z+.77});
        s.cone(.24,.71,6,STEEL,{x:3.18,y:1.26,z:z+.77,rz:-PI/2});
        for(const k of [-1,1]){
          s.box(.145,1.87,.16,trim,{x:0,y:3.74,z:z+.4,rz:k*.85});
          s.box(.77,.36,.34,STEEL,{x:-k*.62,y:4.28,z:z+.4,rz:k*.85});
        }
      }else{
        const rise=id==='shop'?2.58:1.54;
        s.prism(w+.8,rise,d+1.26,roof,{y:h+.16});
        s.box(w+.95,.19,.27,COPPER,{y:h+.16+rise});
        const slope=Math.atan2(rise,z+.63);
        for(const k of [-1,1]){
          for(let i=0;i<5;i++)s.box(w+.89,.09,.14,i===4?trim:paint,{y:h+.17+rise*(1-i*.25),z:k*(z+.63)*i*.25,rx:k*slope});
        }
        if(id==='shop'){
          for(let i=0;i<11;i++){
            const col=i%2?'#fdde9c':'#d73e35',x=(i-5)*.69;
            s.box(.69,.13,1.98,col,{x,y:3.31,z:z+.85,rx:.32});
            s.cyl(.338,.338,.16,8,col,{x,y:3.01,z:z+1.76,rx:PI/2});
          }
          for(const k of [-1,1]){
            s.box(.11,3,.11,WOOD,{x:3.44*k,y:1.5,z:z+1.64});
            crate(k*2.35,.42,z+.78);
            for(let j=0;j<6;j++)s.rock(.17,k>0?'#fab435':'#95a64a',{x:k*2.35+(j%3-1)*.24,y:.89,z:z+.64+.27*(j%2)});
          }
          s.box(2.39,1.05,.21,WOOD,{y:4.64,z:z-.04});
          g.cyl(.42,.42,.12,10,AMBER,{y:4.64,z:z+.119,rx:PI/2});
          s.box(.32,.32,.12,WOOD,{y:4.64,z:z+.2,rz:.785});
          for(const x of [-.91,.91])s.box(.077,1.89,.081,DEEP,{x,y:4.25,z:z-.05});
        }else{
          // Станционные часы на башне и семафор.
          s.box(2.32,2.36,2.31,paint,{y:5.23,z:1.79});
          s.cone(1.99,1.44,4,roof,{y:7.1,z:1.79,ry:PI/4});
          s.box(2.75,.18,2.73,trim,{y:6.34,z:1.79});
          s.cyl(.93,.93,.22,16,COPPER,{y:5.13,z:3,rx:PI/2});
          g.cyl(.817,.817,.16,16,'#ffe8aa',{y:5.13,z:3.09,rx:PI/2});
          for(let j=0;j<12;j++){
            const a=j*PI/6;
            s.box(.066,.144,.07,DARK,{x:.68*Math.sin(a),y:5.13+.68*Math.cos(a),z:3.18,rz:-a});
          }
          s.box(.086,.62,.09,DARK,{x:-.101,y:5.39,z:3.22,rz:.38});
          s.box(.48,.096,.094,DARK,{x:.17,y:5.21,z:3.22,rz:.48});
          s.box(.15,5.4,.15,DARK,{x:3.54,y:2.7,z:z+.61});
          s.box(1.75,.33,.19,'#bf3833',{x:3.03,y:4.66,z:z+.72,rz:.43});
          g.rock(.19,'#6bffe5',{x:3.51,y:4.91,z:z+.82});
          crate(-2.5,.39,z+.79);crate(-3.4,.39,z+.72);crate(-2.98,1.17,z+.79);
        }
      }
      return {solid:s.build(),glow:g.build(),size:[w,d],door:z+1.7};
    },
    // Основание на y = 0, ствол смотрит вдоль +x.
    module(type, lvl) {
      const s=K(), g=K(), n=lvl, r=.45+.085*n, y=.61+.088*n;
      const hot={gun:'#ffda63',mortar:'#ff6945',tesla:'#65faff'}[type];
      const enamel={gun:'#d98b2f',mortar:'#c43c29',tesla:'#147b92'}[type];
      // Поворотный погон, подсветка типа и отметки уровня на корме.
      s.cyl(r*.91,r,.19,10,DARK,{y:.095});
      g.cyl(r*.88,r*.88,.066,10,hot,{y:.22});
      s.cyl(r*.64,r*.93,.2,10,enamel,{y:.35});
      s.cyl(.27,.35,y-.35,8,IRON,{y:y/2+.15});
      for(let i=0;i<n;i++){
        const a=(i-(n-1)/2)*.34;
        g.box(.15,.055,.084,hot,{x:-r*.82*Math.cos(a),y:.337,z:r*.82*Math.sin(a),ry:a});
      }
      if(type==='gun'){
        const drum=.2+n*.045;
        const tube=(x,Y,z,R,h,col,b=s)=>b.cyl(R,R,h,8,col,{x,y:Y,z,rz:PI/2});
        tube(-.26,y,0,drum,.66,enamel);
        tube(-.55,y,0,drum*1.04,.13,DARK);
        tube(-.625,y,0,drum*.65,.04,hot,g);
        tube(.06,y,0,drum*1.09,.12,STEEL);
        for(let j=0;j<n;j++){
          const a=j*2*PI/n, d=n===1?0:.08+.032*n;
          const Y=y+d*Math.sin(a),z=d*Math.cos(a),R=n<3?.1:.075;
          tube(.45,Y,z,R,.76,IRON);
          tube(.82,Y,z,R*1.28,.17,COPPER);
          tube(.91,Y,z,R*.8,.025,'#110f1c');
        }
        if(n>=3)tube(.57,y,0,drum*.86,.09,DARK);
        for(const k of [-1,1]){
          s.box(.4,.28+.075*n,.11,enamel,{x:-.13,y:y-.1,z:k*(drum+.05),rz:.23});
          if(n>=4){
            tube(-.21,y+.13,k*.55,.165,.55,DARK);
            tube(-.5,y+.13,k*.55,.13,.06,hot,g);
          }
        }
        if(n===5)s.prism(.53,.23,.43,COPPER,{x:-.25,y:y+.37});
      }else if(type==='mortar'){
        const a=.54, R=.24+.047*n;
        const band=(d,h,rad,col,b=s)=>b.cyl(rad,rad,h,12,col,{x:-.225+d*Math.sin(a),y:y-.32+d*Math.cos(a),rz:-a});
        const len=.89+.105*n;
        band(len/2,len,R,enamel);band(.18,.25,R+.045,DARK);
        band(len-.08,.2,R+.055,COPPER);
        band(len+.03,.03,R*.88,'#210f23');
        band(len+.05,.02,R*.58,hot,g);
        for(let j=1;j<n;j++)band(.29+j*.17,.055,R+.025,IRON);
        for(const k of [-1,1]){
          const z=k*(R+.09);
          s.box(.51,y-.21,.14,IRON,{x:-.17,y:y*.5+.24,z,rz:.22});
          s.cyl(.18,.18,.19,8,COPPER,{x:-.1,y,z,rx:PI/2});
          if(n>=3)s.cone(.145,.49+.09*n,6,enamel,{x:-.5,y:y+.12,z,rz:.4});
          if(n===5)g.rock(.115,hot,{x:-.644,y:y+.54,z});
        }
      }else{
        const top=1.15+.215*n;
        g.cyl(.115,.16,top-.42,8,hot,{y:(top+.42)/2});
        for(let j=0;j<n+1;j++)s.cyl(.33+.025*n-.024*j,.31+.025*n-.024*j,.095,10,COPPER,{y:.54+j*.205});
        g.ball(.21+n*.036,hot,{y:top});
        for(let j=0;j<n;j++){
          const a=2*PI*j/n+PI/2, x=.57*Math.cos(a), z=.57*Math.sin(a);
          const h=.32+.196*n;
          s.cyl(.066,.11,h,6,enamel,{x,y:.38+h/2,z});
          s.cone(.12,.38,6,COPPER,{x,y:.42+h,z});
          g.rock(.105,hot,{x,y:.59+h,z});
          s.box(.39,.14,.13,IRON,{x:x*.7,y:.45,z:z*.7,ry:-a});
        }
      }
      return {solid:s.build(),glow:g.build()};
    },
    upgrade(kind,lvl){
      const s=K(),g=K(),steel=['#4a6578','#607e91','#9fb7c7'][lvl-1];
      for(const k of [-1,1]){
        for(let i=-2;i<=2;i++){
          const x=1.28*i;
          s.box(1.24,.647,.193,steel,{x,y:1.536,z:k*1.424,rx:-k*.125});
          s.box(1.067,.33,.077,IRON,{x,y:1.55,z:k*1.541});
          if(lvl>=2)for(const a of [-1,1])s.box(.442,.079,.077,COPPER,{x:x+.176*a,y:1.559,z:k*1.595,rz:a*.36});
          if(lvl===3)s.cone(.184,.441,5,STEEL,{x,y:1.53,z:k*1.755,rx:k*PI/2});
        }
        s.box(6.49,.11,.227,DARK,{y:1.173,z:k*1.449});
        g.box(6.39,.053,.065,'#ffb050',{y:1.855,z:k*1.514});
        if(lvl>=2)for(let j=0;j<6;j++){
          const x=(j-2.5)*1.264;
          s.box(.146,1.85,.15,steel,{x,y:2.138,z:k*1.492});
          s.box(.184,.244,.203,IRON,{x,y:2.988,z:k*1.479});
          if(lvl===3)s.box(.159,.153,.17,COPPER,{x,y:2.1,z:k*1.588,rz:PI/4});
        }
        if(lvl===3){
          s.box(6.615,.134,.338,steel,{y:3.152,z:k*1.444});
          for(let j=-1;j<=1;j++)g.box(.608,.051,.094,AMBER,{x:j*2.288,y:3.158,z:k*1.591});
        }
      }
      return {solid:s.build(),glow:g.build()};
    },
    wilds(loc){
      const wet=loc==='swamp',bark='#493948',moss='#487853',jade='#9bffb4',plum='#452b60',night='#19142b',lilac='#d478ff';
      function make(kind){
        const s=K(),g=K(),tree=kind==='tree';
        // Ветка с заданными концами, в том числе у наклонных стволов.
        function stem(a,b,r,t,n,col){
          const [x,y,z]=a,dx=b[0]-x,dy=b[1]-y,dz=b[2]-z;
          s.cyl(t,r,Math.hypot(dx,dy,dz),n,col,{x:x+dx/2,y:y+dy/2,z:z+dz/2,rx:Math.atan2(dz,dy),rz:-Math.atan2(dx,Math.hypot(dy,dz))});
        }
        function cap(x,y,z,r){
          s.cyl(.18*r,.27*r,r,3,'#74b183',{x,y:y+r*.5,z});
          g.cone(r,r*.85,4,jade,{x,y:y+r*1.3,z});
        }
        function spike(x,z,h,r,lean,twist){
          const pos=t=>({x:x-h*t*Math.sin(lean),y:h*t*Math.cos(lean)*Math.cos(twist),z:z+h*t*Math.cos(lean)*Math.sin(twist),rz:lean,rx:twist});
          s.cyl(.28*r,r,h*.72,4,night,pos(.36));
          g.cyl(.244*r,.28*r,h*.055,4,lilac,pos(.7475));
          s.cone(.246*r,h*.225,4,plum,pos(.8875));
        }
        if(kind==='rock'){
          s.rock(.79,wet?'#304443':night,{y:.16,sx:1.27,sy:.74});
          if(wet){
            s.rock(.638,moss,{y:.47,sx:1.25,sy:.44});
            cap(.28,.632,.32,.218);
          }else{
            s.cone(.38,1.15,5,plum,{x:.19,y:.63,rz:-.38});
            g.cone(.116,.56,4,lilac,{x:-.32,y:.767,rz:.16});
            g.cone(.09,.41,4,lilac,{y:.65,z:.35,rx:.54});
          }
        }else if(wet){
          const h=tree?4.48:2.23;
          stem([0,-.15,0],[.41,h,0],tree?.58:.48,.203,5,bark);
          for(const k of [-1,1]){
            const x=.34+k*(tree?1.38:1.1),y=h-(k>0?.18:.82),z=k*.45;
            stem([.25,y-1.02,0],[x,y,z],.206,.112,3,bark);
            if(tree)s.rock(.964,moss,{x,y,z,sx:1.43,sy:.643,rz:.13*k});
            else{
              s.cone(.142,1.19,4,bark,{x:x+k*.14,y:y+.41,z,rz:-k*.4});
              s.cone(.18,.97,4,moss,{x:x-k*.29,y:y-.17,z,rz:-k*.96});
            }
            for(let i=0;i<2;i++){
              const len=(tree?1.56:.85)-i*.33;
              s.cone(.18,len,3,i?'#477455':'#69985c',{x:x+i*.52-.2,y:y-len*.46,z:z+k*.26,rx:PI});
            }
          }
          cap(.34,.37,.439,.312);cap(-.287,.995,.185,.265);
        }else{
          spike(0,0,tree?5.94:3.68,.746,tree?.118:-.38,.047);
          spike(.56,.15,tree?3.88:2.26,.478,-.421,.14);
          spike(-.477,-.15,tree?3.05:2.79,.442,.46,-.32);
          s.cone(.386,2.33,4,night,{y:.859,z:.748,rx:.62});
          g.cone(.165,1.93,4,lilac,{y:1.28,z:.58,rx:.159});
          g.cone(.108,1.43,4,lilac,{y:.97,z:-.61,rx:-.22});
        }
        return {solid:s.build(),glow:g.build()};
      }
      return {tree:make('tree'),snag:make('snag'),rock:make('rock')};
    },
    nature(loc){
      const tree=K(),snag=K(),rock=K(),fire=K(),embers=K();
      const snow=loc==='snow',bark=snow?'#554555':'#2e242f';
      if(snow){
        tree.cyl(.175,.305,2.07,5,bark,{y:1.035});
        for(let i=0;i<4;i++){
          const y=2.13+i*1.327,r=1.997-i*.422,h=2.92-i*.351;
          tree.cone(r,h,8,'#294856',{y,ry:i*.48});
          tree.cone(r*.926,h*.93,8,i===3?'#f7fcff':'#d5e8fc',{y:y+.255,ry:i*.48,vary:.056});
        }
        rock.rock(1.08,'#627492',{y:.456,sy:.821});
        rock.rock(1.023,'#d9ebf8',{y:.772,sy:.529});
        rock.rock(.591,'#bfd2ef',{x:.848,y:.178,z:.28,sy:.64});
      }else{
        tree.cyl(.219,.529,5.31,6,bark,{y:2.647,rz:.058});
        tree.cone(.223,1.55,5,'#483342',{x:-.248,y:5.59,rz:-.128});
        for(let j=0;j<4;j++){
          const a=j*2.4;
          tree.cyl(.05,.179,2.42,5,j%2?'#413242':bark,{x:Math.cos(a)*.867-.091,y:1.99+j*.75,z:Math.sin(a)*.83,ry:-a,rz:-.824});
        }
        fire.box(.11,1.67,.095,'#fb6732',{x:.29,y:1.668,z:.219,rz:.18});
        fire.box(.104,1.21,.135,'#ffb34a',{x:-.435,y:2.871,z:-.093,rz:.09});
        for(const [x,y,z,r] of [[0,.475,0,1.18],[.943,.26,.39,.682],[-.799,.182,.599,.481]])
          rock.rock(r,'#3c3443',{x,y,z,sy:.686,vary:.24});
      }
      snag.cyl(.132,.358,3.69,6,bark,{y:1.826,rz:-.126});
      for(let i=0;i<3;i++){
        const k=i%2?-1:1,x=k*.702+.16,y=1.395+i*.886;
        snag.cyl(.059,.172,1.725,5,bark,{x,y,z:k*.14,rz:-k*.937});
        snag.cone(.106,.951,4,bark,{x:x+k*.538,y:y+.733,z:k*.19,rz:-k*.254});
        if(snow)snag.box(1.44,.166,.289,'#e3efff',{x,y:y+.142,z:k*.14,rz:k*.61});
        else embers.box(.084,.524,.083,'#fa743b',{x:.121*y,y,z:k*.229,rz:-.134});
      }
      const part=(s,g)=>({solid:s.build(),glow:g?.parts.length?g.build():null});
      return {tree:part(tree,fire),snag:part(snag,embers),rock:part(rock)};
    },
    // kind: pine, dead, rock, lamp, fence, barrel
    prop(kind) {
      const s = K(), g = K();
      if(kind==='pine'){
        s.cyl(.14,.275,2.52,5,'#422e34',{y:1.26});
        for(let j=0;j<5;j++){
          const r=1.899-j*.338,h=2.67-j*.296,y=2.11+j*.971;
          s.cone(r,h,7,['#162f39','#1e4147','#245558','#37696b','#578484'][j],{y,ry:.57*j,rz:.045*Math.sin(j),vary:.2});
          // Верхняя кромка повторяет наклон и грани ветвей.
          if(j>0){
            const a=.045*Math.sin(j),offset=h*.158;
            s.cone(r*.755,h*.702,7,'#73929f',{x:-Math.sin(a)*offset,y:y+Math.cos(a)*offset,ry:.57*j,rz:a});
          }
        }
      }
      if(kind==='dead'){
        s.cyl(.065,.302,4.37,5,'#483643',{y:2.185,rz:.1});
        for(let j=0;j<4;j++){
          const k=j%2?1:-1,y=1.76+j*.567;
          s.cyl(.047,.148,1.94,5,'#503945',{x:.634*k-.09*y,y,z:k*.22,rz:-k*.91,rx:k*.36});
          s.cone(.081,.922,4,'#745663',{x:.913*k-.09*y,y:y+.743,z:k*.31,rz:-.251*k});
        }
      }
      if(kind==='rock'){
        s.rock(1,'#43516b',{y:.376,sy:.79,rz:.24});
        s.rock(.574,'#607289',{x:.792,y:.244,z:.303,rz:-.56});
        s.rock(.437,'#354059',{x:-.433,y:.193,z:.67});
      }
      if (kind === 'lamp') { s.cyl(0.07, 0.12, 3.4, 6, DARK, { y: 1.7 }); s.box(0.9, 0.08, 0.08, DARK, { x: 0.35, y: 3.35 }); s.cone(0.32, 0.22, 6, COPPER, { x: 0.7, y: 3.25 }); g.box(0.26, 0.36, 0.26, '#ffd68a', { x: 0.7, y: 3.0 }); }
      if (kind === 'fence') { for (let i = 0; i < 4; i++) s.box(0.14, 1.1, 0.14, WOOD, { x: -1.5 + i, y: 0.55, rz: (i % 2 ? 1 : -1) * 0.05 }); s.box(3.3, 0.12, 0.08, WOOD, { y: 0.8, rz: 0.03 }); s.box(3.3, 0.12, 0.08, WOOD, { y: 0.42, rz: -0.03 }); }
      if(kind==='barrel'){
        s.cyl(.39,.43,.52,8,WOOD,{y:.766});
        s.cyl(.43,.39,.52,8,WOOD,{y:.248});
        for(const y of [.18,.82])s.cyl(.438,.438,.095,8,COPPER,{y});
        s.cyl(.072,.072,.049,6,DEEP,{x:.17,y:1.04});
      }
      return { solid: s.build(), glow: g.parts.length ? g.build() : null };
    },
    // kind: coal, scrap, crate. Около 0.5 м.
    loot(kind) {
      const s = K(), g = K();
      if (kind === 'coal') { s.rock(0.3, '#39435a', {}); g.rock(0.12, '#5fd0ff', { x: 0.12, y: 0.16, z: 0.12 }); }
      if (kind === 'scrap') { s.cyl(0.27, 0.27, 0.14, 8, '#f0b545', { rx: PI / 2 }); for (let i = 0; i < 4; i++) s.box(0.66, 0.13, 0.12, '#f0b545', { rz: (i * PI) / 4 }); }
      if(kind==='crate'){
        s.box(.55,.48,.54,WOOD);
        for(const x of [-.183,.183])s.box(.078,.52,.566,COPPER,{x});
        g.box(.194,.194,.579,'#ffd483',{rz:PI/4});
      }
      return { solid: s.build(), glow: g.parts.length ? g.build() : null };
    },
  };
})();
