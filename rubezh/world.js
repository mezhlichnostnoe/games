'use strict'
// North is -Z. Angles clockwise. Distances in world metres, time in seconds.
const {
  sin,
  cos,
  atan2,
  sqrt,
  abs,
  min,
  max,
  floor,
  round,
  PI,
  ceil,
  hypot
} = Math
const clamp = (x, a, b) => max(a, min(b, x)),
  mix = (a, b, t) => a + (b - a) * t
const sq = n => n * n,
  d2 = (a, b) => sq(a.x - b.x) + sq(a.z - b.z),
  dist = (a, b) => sqrt(d2(a, b))
const bearing = (a, b) => atan2(b.x - a.x, a.z - b.z),
  wrap = a => atan2(sin(a), cos(a))
const point = (p, a, d) => ({
  x: p.x + sin(a) * d,
  z: p.z - cos(a) * d
})
const origin = {
    x: 0,
    z: 0
  },
  TAU = PI * 2

function rng(seed) {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296
  }
}
const rules = {
  players: 16,
  edge: 720,
  step: 1 / 30,
  spot: 154,
  noise: 340,
  shotSpeed: 245,
  range: 425,
  phases: [
    [0, 716],
    [62, 716],
    [158, 482],
    [180, 482],
    [282, 280],
    [296, 280],
    [355, 130],
    [367, 130],
    [404, 42],
    [425, 0]
  ]
}
const villages = localized(()=>[{
  x: 0,
  z: 0,
  name: L.crossroads
}, {
  x: 0,
  z: 348,
  name: L.oaks
}, {
  x: 348,
  z: 0,
  name: L.silo
}, {
  x: 0,
  z: -348,
  name: L.north
}, {
  x: -348,
  z: 0,
  name: L.mills
}])
const GRID = 6,
  N = 241,
  EDGE = 720,
  BUCKET = 48,
  BN = 31
const indexAt = (x, z) => round((clamp(z, -EDGE, EDGE) + EDGE) / GRID) * N + round((clamp(x, -EDGE, EDGE) + EDGE) /
  GRID)
const cellPos = i => ({
  x: (i % N) * GRID - EDGE,
  z: floor(i / N) * GRID - EDGE
})
const bucket = n => clamp(floor((n + EDGE) / BUCKET), 0, BN - 1)

function roadDist(x, z) {
  return min(abs(x), abs(z), abs(abs(x) - 348), abs(abs(z) - 348))
}

function makeLand() {
  const heights = new Float32Array(N * N)
  for (let i = 0; i < N * N; i++) {
    let {
      x,
      z
    } = cellPos(i)
    let roll = 9 * sin(x / 96) * cos(z / 87) + 5 * sin(x / 72 + z / 61) + 2.5 * cos(z / 41 - x / 37) + 1.7 * sin(z /
      23) * cos(x / 30)
    let scale = min(1, roadDist(x, z) / 45 + .2)
    for (let v of villages) scale = min(scale, clamp((hypot(x - v.x, z - v.z) - 102) / 65, 0, 1))
    heights[i] = roll * scale
  }
  return heights
}
// Terrain is immutable for each of the eight layouts. Deck damage belongs
// to the battle, never to the shared height grid.
const dryHeights=makeLand(),riverLayouts=new Map()
let heights=dryHeights,activeTerrain=null
function useTerrain(w){
  activeTerrain=w
  heights=w?.river?.grid||dryHeights
}
function riverDist(x,z,river=activeTerrain?.river){
  if(!river)return Infinity
  let best=Infinity
  for(const seg of river.lines){
    const dx=x-seg.x,dz=z-seg.z
    const k=clamp((dx*seg.dx+dz*seg.dz)*seg.inv,0,1)
    best=min(best,sq(dx-k*seg.dx)+sq(dz-k*seg.dz))
  }
  return Math.sqrt(best)
}
function riverLayout(id){
  if(riverLayouts.has(id))return riverLayouts.get(id)
  function turn(x,z){
    if(id&4)x=-x
    for(let k=0;k<(id&3);k++)[x,z]=[-z,x]
    return {x,z}
  }
  // Straight reaches at the four road crossings. Both ramps end on grid lines.
  const pts=[[-720,190],[-560,150],[-510,174],[-470,174],[-390,168],[-306,168],
    [-230,207],[-192,192],[-150,192],[-42,174],[42,174],[110,150],[174,60],
    [174,-42],[190,-90],[250,-168],[306,-174],[390,-174],[450,-150],
    [492,-150],[560,-190],[720,-170]].map(p=>turn(...p))
  const lines=pts.slice(1).map((b,i)=>{
    const {x,z}=pts[i],dx=b.x-x,dz=b.z-z
    return {x,z,dx,dz,inv:1/(dx*dx+dz*dz)}
  })
  const level=-3.5,half=12,grid=dryHeights.slice(),near=new Uint8Array(N*N)
  const fords=[[-492,174],[-174,192],[468,-150]].map(([x,z])=>({...turn(x,z),yaw:id%2?PI/2:0,w:9,l:18}))
  const roads=[[-348,168],[0,174],[174,0],[348,-174]].map(([x,z],k)=>{
    const horizontal=(k===2)!==!!(id%2)
    return {...turn(x,z),kind:'bridge',yaw:horizontal?PI/2:0,w:3.75,l:24,y:-1.25,
      hp:350,full:350,fallen:null}
  })
  const r={id,pts,lines,level,half,fords,roads,grid,near}
  for(let i=0;i<N*N;i++){
    const {x,z}=cellPos(i),d=riverDist(x,z,r)
    if(d>78)continue
    if(d<=38)near[i]=d<=18?2:1
    let bottom=2.6
    // Broad shallow submerged foundations let a destroyed bridge remain
    // passable. Changing the deck never requires rebuilding the ground mesh.
    if(d<12){
      for(const p of fords)if(d2(p,{x,z})<=sq(20)){
        const across=abs(p.yaw?z-p.z:x-p.x)
        bottom=min(bottom,mix(.82,2.6,clamp((across-9.5)/6,0,1)))
      }
      for(const p of roads)if(d2(p,{x,z})<=sq(18)){
        const across=abs(p.yaw?z-p.z:x-p.x)
        bottom=min(bottom,mix(1.05,2.6,clamp((across-6)/6,0,1)))
      }
    }
    const k=clamp((d-24)/54,0,1)
    grid[i]=d<12?level-bottom*min(1,(12-d)/6):
      mix(level+2.25*min(1,(d-12)/12),grid[i],k*k*(3-2*k))
  }
  riverLayouts.set(id,r)
  return r
}
function initRiver(w,seed,south){
  const number=(seed>>>0)%16
  w.river=!south&&seed!==3084&&number%2===1?riverLayout(number>>1):null
  w.bridges=w.river?w.river.roads.map(b=>({...b})):[]
  w.fords=w.river?w.river.fords:[]
  w.crossings=[...w.bridges,...w.fords]
  useTerrain(w)
}
function bridgeAt(w,x,z){
  if(!w?.river||!w.river.near[indexAt(x,z)])return null
  for(const b of w.bridges){
    const dx=abs(x-b.x),dz=abs(z-b.z)
    if((b.yaw?dz:dx)<=b.w&&(b.yaw?dx:dz)<=b.l)return b
  }
  return null
}
function depth(x,z,w=activeTerrain){
  const r=w?.river
  return r&&r.near[indexAt(x,z)]===2?max(0,r.level-landHeight(x,z,r.grid)):0
}
function ground(x,z){
  const b=activeTerrain?.river&&bridgeAt(activeTerrain,x,z)
  return b?.hp>0?b.y:landHeight(x,z)
}
function waterBlocked(w,x,z,r){
  if(!w.river.near[indexAt(x,z)])return false
  if(r>=5)return riverDist(x,z,w.river)<w.river.half+r
  const b=bridgeAt(w,x,z)
  if(b&&b.hp>0){
    const side=abs(b.yaw?z-b.z:x-b.x),along=abs(b.yaw?x-b.x:z-b.z)
    return along<14&&side>2.35
  }
  const d=depth(x,z,w)
  if(d>1.1)return true
  // Prevent climbing onto the deck from the side at midspan.
  for(const p of w.bridges){
    if(p.hp>0&&abs(p.yaw?z-p.z:x-p.x)<7&&abs(p.yaw?x-p.x:z-p.z)<14)return true
  }
  return false
}
function riverWreck(s,t){
  const w=s.world
  if(!w.river||riverDist(t.x,t.z)>25)return null
  // Clear the narrow lane and lay the wreck on the closest bank.
  for(let radius=4;radius<=80;radius+=2)for(let i=0;i<24;i++){
    const p=point(t,i*TAU/24,radius)
    if(riverDist(p.x,p.z)<20||obstruct(w,p.x,p.z,4)||roadDist(p.x,p.z)<8||
      s.tanks.some(u=>u.hp>0&&d2(u,p)<49)||w.sites.some(u=>d2(u,p)<64))continue
    return {...p,era:t.era,yaw:t.yaw,gun:t.gun,toss:t.toss}
  }
  return null
}


function landHeight(x, z, grid=heights) {
  let u = clamp((x + EDGE) / GRID, 0, N - 1.0001),
    v = clamp((z + EDGE) / GRID, 0, N - 1.0001)
  let i = floor(u),
    j = floor(v),
    n = j * N + i
  u -= i;
  v -= j
  return u + v <= 1 ? grid[n] * (1 - u - v) + grid[n + 1] * u + grid[n + N] * v :
    grid[n + N + 1] * (u + v - 1) + grid[n + 1] * (1 - v) + grid[n + N] * (1 - u)
}

function nearBlocks(w, x, z, r, cb) {
  let left = bucket(x - r),
    right = bucket(x + r),
    end = bucket(z + r)
  for (let j = bucket(z - r); j <= end; j++)
    for (let i = left; i <= right; i++) {
      let list = w.cells[j * BN + i]
      for (let k = 0; k < list.length; k++)
        if (cb(list[k])) return true
    }
  return false
}

function obstruct(w, x, z, r) {
  if (abs(x) > EDGE - r || abs(z) > EDGE - r) return true
  if(w.river&&waterBlocked(w,x,z,r))return true
  return nearBlocks(w, x, z, r, b => b.roundHull ? sq(x - b.x) + sq(z - b.z) < sq(b.w + r) : abs(x - b.x) < b.w + r &&
    abs(z - b.z) < b.l + r)
}

// Footprints for driving stay small. The shell and sight volumes follow the model.
// Half width, half length, hull roof, turret half width, front, back and roof.
const wreckDims = [
  [2.10,3.20,1.80,1.30,1.45,1.45,2.75],
  [2.10,3.20,1.70,1.30,1.50,1.50,2.55],
  [2.10,3.20,1.62,1.50,1.75,1.50,2.45]
]
function wreckShape(t) {
  let d = wreckDims[t.era ?? 0]
  if (t.toss) d = [d[0], d[1], d[2], 0, 0, 0, d[2]]
  return { d, c: cos(t.yaw), s: sin(t.yaw), tc: cos(t.gun), ts: sin(t.gun) }
}

function putBlock(w, b) {
  w.blocks.push(b)
  // Include both ends of any sight segment up to 3.2 m long.
  let l = b.shape ? 7.1 : b.l, width = b.shape ? 7.1 : b.w
  for (let j = bucket(b.z - l); j <= bucket(b.z + l); j++)
    for (let i = bucket(b.x - width); i <= bucket(b.x + width); i++) w.cells[j * BN + i].push(b)
}

// Test a local pocket only when a destroyed hull could seal a living vehicle in.
// Short straight exit first, bounded flood fill for streets and corners.
function canLeave(w, tank, extra) {
  function open(x,z) {
    return (!extra || sq(x-extra.x)+sq(z-extra.z)>=sq(4.88)) && !obstruct(w,x,z,2.7)
  }
  for (let i=0;i<12;i++) {
    let angle=i*TAU/12
    for (let d=.5;d<=12;d+=.5) {
      if (!open(tank.x+sin(angle)*d,tank.z-cos(angle)*d)) break
      if (d===12) return true
    }
  }
  let queue=[312], marks=new Uint8Array(625)
  marks[312]=1
  for (let i=0;i<queue.length;i++) {
    let id=queue[i], x=id%25-12, z=floor(id/25)-12
    if (abs(x)>=12 || abs(z)>=12) return true
    for (let offset of [1,-1,25,-25]) {
      let k=id+offset
      if (marks[k]) continue
      marks[k]=1
      let dx=k%25-12, dz=floor(k/25)-12
      if (open(tank.x+dx,tank.z+dz) && open(tank.x+(x+dx)/2,tank.z+(z+dz)/2)) queue.push(k)
    }
  }
  return false
}
function settleWreck(s,t) {
  let w=s.world, nearby=s.tanks.filter(u=>u.hp>0 && d2(u,t)<17*17)
  const ashore=riverWreck(s,t)
  if(ashore)return ashore
  let trapped=nearby.find(u=>!canLeave(w,u,t) && canLeave(w,u,null))
  if (!trapped) return t
  // A short displacement under the explosion is preferable to trapping the survivor.
  let away=bearing(trapped,t)
  for (let r=1;r<=6;r++) for(let i=0;i<16;i++) {
    let angle=away+(i%2?-1:1)*ceil(i/2)*TAU/16
    let q=point(t,angle,r)
    if (obstruct(w,q.x,q.z,2.18) || nearby.some(u=>d2(u,q)<25)) continue
    let mid=point(t,angle,r*.5)
    if (obstruct(w,mid.x,mid.z,2.18)) continue
    if (nearby.every(u=>canLeave(w,u,q))) {
      s.metrics.settled++
      return {...q,era:t.era,yaw:t.yaw,gun:t.gun,toss:t.toss}
    }
  }
  return t
}

// Ящик с самолёта: низкое укрытие, мимо которого можно протиснуться
function crateCover(w, p) {
  putBlock(w, { kind: 'crate', roundHull: true, x: p.x, z: p.z, w: 1.25, l: 1.25, h: 1.7, y: ground(p.x, p.z) })
  let i = indexAt(p.x, p.z)
  for (let row = -1; row <= 1; row++)
    for (let col = -1; col <= 1; col++) {
      let k = i + N * row + col
      if (k < 0 || k >= N * N) continue
      let q = cellPos(k)
      if (abs(q.x - p.x) < 5.6 && abs(q.z - p.z) < 5.6) w.blocked[k] = 1
    }
}

function wreckCover(w, t) {
  // A destroyed hull becomes low cover even after it has been looted.
  let b = {
    kind: 'park',
    roundHull: true,
    x: t.x,
    z: t.z,
    w: 2.18,
    l: 2.18,
    shape: wreckShape(t),
    h: wreckDims[t.era][t.toss ? 2 : 6],
    y: ground(t.x, t.z)
  }
  putBlock(w, b)
  let i = indexAt(b.x, b.z)
  for (let row = -2; row <= 2; row++)
    for (let col = -2; col <= 2; col++) {
      let k = i + N * row + col
      if (k < 0 || k >= N * N) continue
      let p = cellPos(k)
      if (abs(p.x - b.x) < 6.7 && abs(p.z - b.z) < 6.7) w.blocked[k] = 1
    }
}

function makeWorld(seed,south=false) {
  let R = rng(seed + 78),
    w = {
      blocks: [],
      sites: [],
      spawns: [],
      cells: Array.from({
        length: BN * BN
      }, () => []),
      blocked: new Uint8Array(N * N)
    }

  initRiver(w,seed,south)

  function block(kind, x, z, wid, len, h, shape) {
    // Leave a visible approach to the southern workshop on the opening map.
    if(seed===3084&&kind==='home'&&x>15&&x<40){
      if(z>360&&z<385)x+=1.6
    }
    let b = {
      kind,
      x,
      z,
      shape,
      w: wid / 2,
      l: len / 2,
      h,
      y: ground(x, z),
      color: floor(R() * 4)
    }
    if(w.river&&riverDist(x,z)<16+hypot(b.w,b.l))return
    putBlock(w, b)
  }

  function site(kind, x, z, slot, name = '') {
    w.sites.push({
      kind,
      x,
      z,
      slot,
      name,
      id: w.sites.length,
      ready: 0,
      r: kind === 'shop' ? 17 : 11
    })
  }
  for (let v of villages) {
    site('shop', v.x, v.z, -1, v.name)
    block('hangar', v.x + 26, v.z - 26, 19, 24, 8)
    for (let i of [-1, 1])
      for (let j of [-1, 1]) {
        for (let [a, b] of [
            [26, 26],
            [66, 25],
            [25, 68],
            [70, 73]
          ]) {
          if (i === 1 && j === -1 && a === 26 && b === 26) continue
          if (a === 70 && (R() < .45 || v.x !== 0)) continue
          if (v.z === -348 && j === -1 && a === 66) continue
          if (v.x === 348 && i === -1 && b === 68) continue
          let x = v.x + i * (a + R() * 9 - 4 + max(0, a - 45) * R() * .55),
            z = v.z + j * (b + R() * 10 - 5 + max(0, b - 45) * R() * .63)
          let barn = a > 50 && R() < (v.x === 348 ? .92 : .36)
          block(barn ? 'barn' : 'home', x, z, barn ? 22 : 15, barn ? 14 : 12, barn ? 6 : R() < .32 ? 8 : 5)
        }
      }
    site('repair', v.x - 48, v.z + 46, -1)
    site('depot', v.x + 48, v.z + 46, floor(R() * 6))
  }
  block('windmill', -411, 69, 11, 11, 18)
  block('tower', -30, -411, 8, 8, 22)
  block('silo', 280, -71, 23, 13, 15)
  block('tower', 67, 449, 8, 8, 18)
  block('silo', -108, -53, 22, 14, 12)
  for (let i = 0; i < rules.players; i++) {
    let a = i * TAU / rules.players,
      p = point(origin, a + PI, 612)
    w.spawns.push({
      ...p,
      a
    })
    let q = point(origin, a + PI, 553)
    site('wreck', q.x, q.z, (i + seed) % 6)
    let offset = .04 + R() * .19
    let m = point(origin, a + PI + offset, 451 + R() * 36)
    if (obstruct(w, m.x, m.z, 20)) m = point(origin, a + PI + .147, 487)
    if (i % 2 === 0) {
      let breakPoint = point(origin, a + PI + .201, 489)
      if (!obstruct(w, breakPoint.x, breakPoint.z, 21) && dist(m, breakPoint) > 36 && roadDist(breakPoint.x, breakPoint
          .z) > 20) {
        block('rocks', breakPoint.x, breakPoint.z, 24, 19, 7)
      }
    }
    site('depot', m.x, m.z, (i + 2 + seed) % 6)
  }
  for (let i = 0; i < 12; i++) {
    let p = point(origin, (i + .5) * TAU / 12, 222)
    site(i % 2 ? 'wreck' : 'depot', p.x, p.z, floor(R() * 6))
  }
  if(w.river){
    // Keep fixed service sites and spawns on dry terrain without touching the RNG.
    for(const p of [...w.spawns,...w.sites]){
      if(riverDist(p.x,p.z)>34)continue
      search:for(let radius=6;radius<=108;radius+=6)for(let i=0;i<24;i++){
        const q=point(p,i*TAU/24,radius)
        if(riverDist(q.x,q.z)<35||obstruct(w,q.x,q.z,16)||
           w.sites.some(v=>v!==p&&d2(v,q)<sq(31))||
           w.spawns.some(v=>v!==p&&d2(v,q)<sq(36)))continue
        Object.assign(p,q)
        break search
      }
    }
  }
  for (let i = 0; i < 180; i++) {
    let x = R() * 1320 - 660,
      z = R() * 1320 - 660
    if (roadDist(x, z) < 25 || villages.some(v => dist(v, {
        x,
        z
      }) < 128) || w.spawns.some(v => dist(v, {
        x,
        z
      }) < 84) ||
      w.sites.some(v => dist(v, {
        x,
        z
      }) < 28) || obstruct(w, x, z, 25)) continue
    block('rocks', x, z, 10 + R() * 11, 8 + R() * 9, 4 + R() * 4)
  }
  // Park off the road centre; the flat service area stays accessible.
  for (let p of w.sites) {
    if (p.kind === 'shop') continue
    let sign = p.x > 0 ? 1 : -1
    let options = [{
      x: 7 * sign,
      z: 0
    }, {
      x: -7 * sign,
      z: 0
    }, {
      x: 0,
      z: 7
    }, {
      x: 0,
      z: -7
    }]
    let offset = options.find(o => !obstruct(w, p.x + o.x, p.z + o.z, 5) && roadDist(p.x + o.x, p.z + o.z) > 5) ||
      options.find(o => !obstruct(w, p.x + o.x, p.z + o.z, 5)) || options[0]
    if (p.kind === "wreck" && dist(p, origin) > 540) offset = point(origin, bearing(origin, p) + PI / 2, 8.4)
    p.park = {
      x: p.x + offset.x,
      z: p.z + offset.z
    }
    let wreck = p.kind === 'wreck'
    if (wreck) {
      p.era = 0
      p.yaw = p.id % 2 ? PI : 0
      p.gun = p.yaw + sin(p.id * 2.5) * 1.2
    }
    block('park', p.park.x, p.park.z, 4, wreck ? 6 : 9, wreck ? wreckDims[0][6] : 3.15,
      wreck ? wreckShape(p) : null)
  }
  if(w.river)w.wading=new Uint8Array(N*N)
  for (let i = 0; i < N * N; i++) {
    let p = cellPos(i);
    if(w.river&&depth(p.x,p.z)>.15&&!bridgeAt(w,p.x,p.z))w.wading[i]=1
    w.blocked[i] = +obstruct(w, p.x, p.z, 4.5)
  }
  // Houses and barns give way to shells (batter in combat.js). The two homes
  // with windmills on the roof are landmarks, they stay.
  const mills = w.blocks.filter(b => b.kind==='home' && b.h<8 && abs(b.x+348)<140 && abs(b.z)<140).sort((a,b) => a.z-b.z)
  w.millers = [mills[0], mills[mills.length-1]]
  const luck = rng(seed*31+7)
  for (let b of w.blocks) if ((b.kind==='home' || b.kind==='barn') && !w.millers.includes(b)) {
    b.ruined = b.kind==='home' && luck()<.36
    b.full = b.hp = (b.h>=8 ? 170 : 110) * (b.ruined ? .6 : 1)
  }
  plants(w, seed)
  return w
}

function plants(w, seed) {
  let R = rng(8842),
    trees = [],
    cells = Array.from({
      length: BN * BN
    }, () => [])

  function tree(x, z, scale = 1) {
    if(w.river&&w.river.near[indexAt(x,z)]&&riverDist(x,z)<16)return
    if (roadDist(x, z) < 10 || obstruct(w, x, z, 3) || w.sites.some(p => d2(p, {
        x,
        z
      }) < 220)) return
    if (w.spawns.some(p => d2(p, {
        x,
        z
      }) < 580)) return
    if (abs(x) < 37 && z > 388 && z < 505) return
    let index = bucket(z) * BN + bucket(x)
    if (cells[index].some(p => d2(p, {
        x,
        z
      }) < 18)) return
    let tr = {
      x,
      z,
      h: (6 + R() * 6) * scale,
      kind: R(),
      hue: floor(R() * 5),
      id: trees.length,
      down: false
    }
    tr.bare = tr.kind >= .34 && (tr.id * 7) % 10 < 4
    cells[index].push(tr);
    trees.push(tr)
  }
  for (let i = 0; i < 145; i++) {
    let x = R() * 1400 - 700,
      z = R() * 1400 - 700
    for (let j = 0; j < 20; j++) tree(x + R() * 95 - 48, z + R() * 50 - 25)
  }
  for (let i = 0; i < 172; i++) tree(R() * 38 - 19, R() * 1380 - 690)
  for (let v of villages) {
    for (let i = -4; i <= 4; i++)
      for (let k of [-1, 1]) {
        tree(v.x + k * 12, v.z + i * 23 + R() * 3, .83)
        tree(v.x + i * 22 + R() * 5, v.z + k * 13, .9)
      }
  }
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 7; j++) tree(88 + i * 9, 285 + j * 11, .71)
  w.trees = trees;
  w.plantCells = cells
}

function fellTrees(s, t) {
  if (abs(t.v) < .4) return
  let w = s.world
  for (let j = bucket(t.z - 2.6); j <= bucket(t.z + 2.6); j++)
    for (let i = bucket(t.x - 2.6); i <= bucket(t.x + 2.6); i++) {
      let group = w.plantCells[j * BN + i]
      for (let k = 0; k < group.length; k++) {
        let p = group[k]
        if (!p.down && d2(p, t) < 6.65) {
          p.down = true;
          p.angle = t.yaw + (t.v < 0 ? PI : 0);
          p.at = s.time;
          t.v *= .83
          effect(s, 'tree', p, ground(p.x, p.z) + .6, .63)
          tally(s, t, 'trees')
        }
      }
    }
}

function camouflaged(s, t) {
  if (abs(t.v) > 2 || s.time - t.shot < 4) return false
  for (let j = bucket(t.z-9.22); j <= bucket(t.z+9.22); j++)
    for (let i = bucket(t.x-9.22); i <= bucket(t.x+9.22); i++)
      for (let tree of s.world.plantCells[j*BN+i])
        if (!tree.down && !tree.bare && d2(tree, t) < 85) return true
  return false
}
// Grid search only for long diversions. Reuse buffers between agents.
const cost = new Float32Array(N * N),
  parent = new Int32Array(N * N),
  mark = new Uint32Array(N * N),
  closed = new Uint32Array(N * N)
let serial = 0

function route(w, t, p) {
  function snap(a) {
    let k = indexAt(a.x, a.z)
    if (!w.blocked[k]) return k
    let best = -1,
      score = Infinity
    for (let dz = -3; dz <= 3; dz++)
      for (let dx = -3; dx <= 3; dx++) {
        let j = k + dz * N + dx
        if (j >= 0 && j < N * N && !w.blocked[j]) {
          let q = d2(a, cellPos(j));
          if (q < score) {
            score = q;
            best = j
          }
        }
      }
    return best
  }
  let start = snap(t),
    end = snap(p)
  if (start < 0 || end < 0) return []
  serial++
  let heap = []

  function push(i, f) {
    let n = heap.length
    while (n) {
      let j = (n - 1) >> 1;
      if (heap[j].f <= f) break;
      heap[n] = heap[j];
      n = j
    }
    heap[n] = {
      i,
      f
    }
  }

  function pop() {
    let top = heap[0].i,
      last = heap.pop()
    if (heap.length) {
      let n = 0
      while (n * 2 + 1 < heap.length) {
        let j = n * 2 + 1
        if (j + 1 < heap.length && heap[j + 1].f < heap[j].f) j++
        if (last.f <= heap[j].f) break
        heap[n] = heap[j];
        n = j
      }
      heap[n] = last
    }
    return top
  }
  mark[start] = serial;
  cost[start] = 0;
  push(start, 0)
  while (heap.length) {
    let i = pop()
    if (i === end) {
      let out = [{
          x: p.x,
          z: p.z
        }],
        prev = 0
      for (let k = i; k !== start; k = parent[k]) {
        if (prev !== k - parent[k]) out.push(cellPos(k))
        prev = k - parent[k]
      }
      return out.reverse()
    }
    if (closed[i] === serial) continue
    closed[i] = serial
    for (let j of [1, -1, N, -N, N + 1, N - 1, 1 - N, -N - 1]) {
      let u = i + j
      if (w.blocked[u] || closed[u] === serial) continue
      let diagonal = abs(j) !== 1 && abs(j) !== N
      if (diagonal && (w.blocked[i + Math.sign(j) * N] || w.blocked[i + j - Math.sign(j) * N])) continue
      let c = cost[i] + (diagonal ? 1.414 : 1) * (w.wading?.[u]?1.85:1)
      if (mark[u] !== serial || cost[u] > c) {
        parent[u] = i;
        cost[u] = c;
        mark[u] = serial
        let x = abs(u % N - end % N),
          z = abs(floor(u / N) - floor(end / N))
        push(u, c + 1.08 * (max(x, z) + .414 * min(x, z)))
      }
    }
  }
  return []
}
