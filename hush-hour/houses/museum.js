// 7 уровень «Город», 5★: музей. Новое здесь: жёлтые лучи у самого пола, они ездят. Под ними не проползти, только пройти, пока луч далеко.
// Египетский зал поделён на две дорожки, лучи на них ходят навстречу. В гробнице луч кружит вокруг алтаря с маской, от него спасают колонны.
(function (root) {
  'use strict';
  const LAY = typeof module !== 'undefined' ? require('./lay.js') : root.LAY;
  const H = LAY.house({
    id: 'museum', level: 7, stars: 5, lockup: 'shut', siren: 'police', price: 0.68, box: [4.8, 3.2, 29.6, 15.2], target: 38000, jewelCost: 1700, mid: { x: 17, z: 8 },
    city: { sign: ['c_mfront', 0, 17.1, 0, 1], tops: { 0: [['c_mban0', 10.6, 15.22, 0, 1, 0.2], ['c_mban2', 23.9, 15.22, 0, 1, 0.2]], 1: [['c_mban1', 9.1, 15.22, 0, 1, 0.1], ['c_dome', 9.1, 9.4, 0], ['c_dome', 24.6, 9.4, 0, 0.8], ['c_ac', 17.4, 5, 0], ['c_ac', 19.4, 5, 0], ['c_light', 14.4, 13.4, 0], ['c_light', 20, 13.4, 0], ['c_light', 5.8, 13.6, 0], ['c_light', 28.4, 13.6, 0]] } },
    style: { out: 0xeadfc9, pat: 12, trim: 0x8a7a5c, shutter: [0x3a5a50, 0x4d7466], roof: 0x55706c, door: 0x6b3d22, fence: [0x2c3344, 0x232938], gable: 0xeadfc9, stair: 0xf0e6d2, runner: 0x8a2f3a, leaf: 'doorm', modern: true, canopy: 0x55706c, bare: true },
    roofs: [],
    rooms: [
      { id: 'dino', r: [11.6, 7.8, 22.6, 15], floor: 'museum', paint: 0x5f9a90, pat: 1, rich: true, cur: [0x24504a, 0xe5c063] },
      { id: 'knights', r: [5, 8.6, 11.4, 15], floor: 'herr', paint: 0xa84a44, pat: 1, rich: true, cur: [0x5a1f2a, 0xe5c063] },
      { id: 'gems', r: [22.8, 8.6, 29.4, 15], floor: 'granite', paint: 0x4a5aa8, pat: 5, cur: [0x24305e, 0x9ac8ff] },
      { id: 'restore', r: [5, 3.4, 11.4, 8.4], floor: 'pine', paint: 0x7fae8a, pat: 6, cur: [0xf4efe2, 0x5a8a6a] },
      { id: 'back', r: [11.6, 3.4, 16.8, 7.6], floor: 'rubber', paint: 0x8fa0b8, pat: 6 },
      { id: 'post', r: [17, 3.4, 22.6, 7.6], floor: 'pine', paint: 0x4f8a86, pat: 3, cur: [0xd9a24a, 0x7d4a2c] },
      { id: 'store', r: [22.8, 3.4, 29.4, 8.4], floor: 'concrete', paint: 0xb09a7c, pat: 6 },
    ],
    walls: `h 3.2 4.8 29.6: win wRest 7.6 9.2; door back 13.4 14.4 lock; win wPost 18.8 20.4 small; door load 25.4 26.6 lock
      h 15 4.8 29.6: win wKnights 6 9.2 alarm tall; door front 16.6 17.6 lock; win wGems 25.4 28.4 alarm tall
      v 4.8 3.2 15.2: win wWest 10.8 12.2 alarm; win wWest2 5.2 6.4
      v 29.4 3.2 15.2: win wEast 10.8 12.2 alarm; win wEast2 5 6.2
      h 8.4 5 11.6: door dRest 9.2 10.2
      h 7.6 11.6 22.8: door dBack 14.4 15.4; door dPost 18.6 19.6
      v 11.4 3.4 15: door dRestB 5.6 6.6; arch aKnights 11.8 14.2
      v 22.6 3.4 15: door dStore 5.4 6.4; arch aGems 12.2 14.4
      v 16.8 3.4 7.6: door dGuard 5.4 6.4
      h 8.4 22.8 29.4: door dGems 25.8 26.8`,
    stairs: [{ r: [21.4, 8.2, 22.6, 11.8], hi: 'up' }],
    things: `dino 14.3,9.7; trice 12.3,7.85; giftrack 16.2,7.8; closet:walnut 19.9,7.85; ticket 18.6,12.55; mstatue 15.3,14.15; mstatue 18.2,14.15; rope 14.5,12; rope 16,12; info 13.4,11.9; mbench 12.4,14.35; plant 11.7,14.35; plant 21.95,14.35
      knight 5.1,8.7; knight 6.4,8.7; knight 7.7,8.7; knight 10.6,8.75,3; knight 10.6,10.3,3; mcounter 6.8,11.1; mtower 9.4,11.9; throne 5.1,13.1,1; rope 5.9,13,1; costumes 9.9,14.35,2; bust 5.1,9.55; info 8.95,10.4
      minerals 23.3,8.65; minerals 27.3,8.65; mcounter 23.8,10.1; mcounter 26.6,10.1; geode 27.95,13.9; mtower 28.5,12.2; mbench 23,14.35; info 22.95,10.9
      restbench 5.1,3.5; bonetable 7.5,5.6; easelm 10.3,7.6,3; archive 9.35,3.45; mcrate 5.1,6.55; stool 6.2,4.7; stool 8.3,6.8; lowshelf:plain 6.7,7.95,2
      phonetable 11.65,3.9,1; locker 15.35,3.5; mcrate 11.7,6.75; c_cartons 15.5,6.75; filecab 12.35,3.5
      spydesk 18.6,3.45; deskchair 19.35,4.5,2; fridge 17.05,3.45; counter:navy 17.1,6.95,2 1.4; locker:dark 21.95,3.5,3; table 20.2,6.75 1x0.8; jcooler 22.1,4.95,3
      archive 22.85,3.45; archive 27.3,3.45; mcrate 27,5.4; mcrate 28.2,7.5; mcrate 23,7.55; mcrate 24.3,7.55; palletlow 25,5.4; c_cartons 26.9,7.5
      c_board 14.4,16.3; topiary 13.9,15.5; topiary 19.5,15.5; gbench 8.6,17.2; gbench 25.6,17.2; c_clock 23.4,17.6; c_news 22.9,19.4; c_bollard 9,19.6; c_bollard 11,19.6; c_bollard 13,19.6; c_bollard 20.6,19.6; c_bollard 24.6,19.6; c_bollard 27,19.6; c_hydrant 4.2,19.8; car:navy 25,23,1; c_dump 16.6,1.5; c_cartons 19.4,1.6; c_cartons 22,1.6; bin 10.2,1.5`,
    trees: [[4.4, 17.6, 0.8], [12.4, 18.6, 0.6], [21.4, 18.6, 0.6], [29.6, 17.6, 0.8]], bushes: [], flowers: [], gates: [[3.2, 31.2]], mail: 23.2, lot: [3.2, 1, 31.2], paths: [[14.6, 15.2, 19.6, 21.2, 'stone']], creaks: [],
    rugs: [[16.2, 13.3, 18, 15, 0x8a2f3a, 'rugking'], [5.8, 10.3, 10.4, 13.4, 0x6a2430, 'rugking']],
    lamps: `dino 17,11.6 up white 10.6 1.3; knights 8.2,11.6 up amber 7 1.35; gems 26,11.8 up cold 7 1.2; restore 8.2,5.8 up warm 6.4 1.3; back 14.2,5.6 up soft 5 1.25; post 19.8,5.6 up amber 6 1.3; store 26,5.8 up soft 6.6 1.2`,
    floods: 'flN N 11.4 4.8 11,5; flE E 9.6 4.6 28.2,6',
    glows: [{ id: 'doorB', room: null, x: 13.9, z: 4.5, color: [1, 0.8, 0.5], R: 4, k: 1 }, { id: 'doorL', room: null, x: 26, z: 4.8, color: [1, 0.8, 0.5], R: 4.4, k: 1.05 }, { id: 'spy', room: null, x: 19.6, z: 4.7, color: [0.45, 0.85, 1], R: 5, k: 1.15, gloss: 0.3 }, { id: 'rex', room: null, x: 16.8, z: 10.8, color: [1, 0.86, 0.6], R: 4.4, k: 0.95 }, { id: 'gemA', room: null, x: 24, z: 9.6, color: [0.6, 0.8, 1], R: 4, k: 0.85 }, { id: 'gemB', room: null, x: 28.3, z: 9.6, color: [0.75, 0.6, 1], R: 4, k: 0.85 }, { id: 'geo', room: null, x: 28.4, z: 13.8, color: [0.8, 0.45, 1], R: 3.6, k: 0.9 }, { id: 'arms', room: null, x: 7.6, z: 9.8, color: [1, 0.8, 0.5], R: 4, k: 0.7 },
      { id: 'cityA', room: null, x: 4, z: 12, color: [1, 0.74, 0.44], R: 6.4, k: 1.15, city: true }, { id: 'cityB', room: null, x: 30.4, z: 9.6, color: [1, 0.74, 0.44], R: 6.4, k: 1.15, city: true }, { id: 'cityC', room: null, x: 16.6, z: 1.6, color: [1, 0.76, 0.5], R: 7, k: 1.1, city: true }, { id: 'cityD', room: null, x: 5.6, z: 1.8, color: [0.8, 0.86, 1], R: 5.6, k: 0.9, city: true }, { id: 'sign', room: null, x: 17.1, z: 16.8, color: [1, 0.84, 0.56], R: 6.4, k: 1.15, city: true }, { id: 'banW', room: null, x: 9.6, z: 16.4, color: [1, 0.82, 0.58], R: 5, k: 0.95, city: true }, { id: 'banE', room: null, x: 25, z: 16.4, color: [0.86, 0.82, 1], R: 5, k: 0.95, city: true }],
    burn: ['doorB', 'doorL', 'picsA', 'picsB', 'tor', 'rex', 'gemA', 'gemB', 'geo', 'arms', 'fireA', 'fireB', 'fireC', 'fireD', 'altar', 'sun'], wire: 'W 8.2', power: 'E 8', pot: [12.6, 2.5],
    giftWins: ['wRest', 'wEast2'], ajar: ['dRest', 'dBack', 'dPost', 'dStore'], exit: { x: 30.4, z: 21.8 },
    cams: 'camDino 11.75,8.0,0.8 arc=0.6 r=8 T=9; camGems 22.95,8.75,0.8 arc=0.5 r=6.4 T=7 ph=2', motions: '',
    lasers: 'glT 23.9,11.4 23.9,14.2 go=3.4 T=11',
    beds: {
      hall: { x: 20, z: 11.7, a: 3, y: 0, stand: true, brisk: true, pose: 'guard', trip: ['land1', 'egy1', 'land2', 'gal1', 'dino1', 'kni1', 'rest1', 'dino2', 'gem1', 'store1'], out: { x: 20, z: 11.7 } },
      nap: { x: 13.25, z: 14.6, a: 2, y: 0.42, ear: 0.5, doze: true, pose: 'doze', trip: ['kni1', 'dino1', 'yardN'], out: { x: 13.25, z: 13.9 } },
      desk: { x: 19.6, z: 4.8, a: 2, y: 0.46, fwd: 0.17, ear: 0.9, glow: 'spy', pose: 'watch', trip: ['coffee', 'store1', 'gem1'], out: { x: 19.6, z: 5.4 } },
    },
    folk: [{ kind: 'guard', at: 'hall', nap: [24, 34], naps: [24, 36] }, { kind: 'guard', at: 'nap', nap: [180, 240], naps: [150, 210] }, { kind: 'guard', at: 'desk', nap: [90, 130], naps: [90, 130] }],
    spots: 'dino1 13.4,12.9,1; dino2 16.8,8.9,2; kni1 8.4,13.6,2; gem1 25.2,12.4,2; rest1 10.4,7.4,2; store1 26,6.7,2; coffee 18,6.4,0 long; yardN 12.4,2.3,2 yard',
    big: `dinoegg 21,13,1.02 $2600 s2 t0.8; cash 19.1,12.9,1.02 $1300 t0.5; ammonite 16.5,8,1.02 $1300 t0.5; ammonite 12.9,8.72,0.64 $1400 t0.5
      helmet 7.3,11.5,0.66 $2500 s2 t0.8; chalice 8.2,11.5,0.66 $2800 t0.6; helmet 9.8,12.3,0.91 $3000 s2 t0.8; vase 5.35,9.8,1.52 $1500 s2 t0.9
      amethyst 24.3,10.5,0.66 $2500 s2 t0.8; moongem 25.2,10.5,0.66 $3300 t0.6; rings 27.1,10.5,0.66 $2900 t0.5; ammonite 28.1,10.5,0.66 $1900 t0.5; meteorite 28.9,12.6,0.91 $4600 s3 t1.2
      amphora 9.1,6.05,0.86 $2700 s3 t1.2; papyrus 6.7,4.05,0.87 $1900 t0.6; bustg 10.9,6.9,0.02,3 $1900 s2 t1
      gpic1 23.6,8.1,0.62 $3400 s3 t1.4; amphora 25.5,5.9,0.13 $2800 s3 t1.2; catstat 27.5,5.8,0.62 $2500 s2 t0.8; helmet 28.7,7.9,0.62 $2300 s2 t0.8
      coffee 17.8,7.25,0.92,2 $700 s2 t0.9; radio 20.7,7.15,0.76 $800 s2 t0.9`,
    jewel: '7.2,8.15,0.85,2; 20.5,7.05,0.76,0', small: 'watch 950; pocket 1150; wallet 660; cash 1300; pocket 1050; papyrus 1200; scarab 1400; ammonite 900; cash 1100; watch 1000',
    places: '7.6,8.15,0.85,2; 21,7.25,0.76,0; 11.85,4.15,0.78,1; 8,5.95,0.86,0; 18.2,7.2,0.92,2; 6.9,3.95,0.87,0; 19.7,13.1,1.02,0; 12.7,3.8,1,0; 19.9,4.05,0.76,0',
    notes: '8.1,8.15,0.85,2; 20.4,7.3,0.76,0; 19.4,13.05,1.02,0', roomKeys: { dBoss: '11.85,4.5,0.78,1; 20.9,6.95,0.76,0; 6.2,3.95,0.87,0', dTomb: '7.85,8.15,0.85,2; 19.1,4.05,0.76,0' },
    floors: [{
      id: 'up', y: 2.95, box: [4.8, 3.2, 29.6, 15.2], style: { out: 0xeadfc9, pat: 12 }, roofs: [[4.8, 3.2, 29.6, 15.2, 0.6, 'flat']],
      rooms: [
        { id: 'egypt', r: [5, 3.4, 17.2, 9.2], floor: 'sandst', paint: 0xd9a860, pat: 5, cur: [0x24406a, 0xe5c063] },
        { id: 'tomb', r: [5, 9.4, 13.2, 15], floor: 'sandst', paint: 0x3f6aa0, pat: 5, cur: [0x24406a, 0xe5c063] },
        { id: 'stars', r: [13.4, 9.4, 17.2, 15], floor: 'granite', paint: 0x3a4aa0, pat: 5, cur: [0x24305e, 0x9ac8ff] },
        { id: 'landing', r: [17.4, 3.4, 22.6, 15], floor: 'museum', paint: 0x5f9a90, pat: 1, rich: true, cur: [0x24504a, 0xe5c063] },
        { id: 'gallery', r: [22.8, 8.4, 29.4, 15], floor: 'herr', paint: 0x8a4a78, pat: 1, rich: true, cur: [0x5a2438, 0xe5c063] },
        { id: 'boss', r: [22.8, 3.4, 29.4, 8.2], floor: 'herr', paint: 0x37587a, pat: 1, rich: true, cur: [0x24405e, 0xe5c063] },
      ],
      walls: `h 3.2 4.8 29.6: win uLand 19 20.8; win uBoss 25.2 27
        h 15 4.8 29.6: win uGal 25 28
        v 4.8 3.2 15.2
        v 29.4 3.2 15.2: win uEast 10.8 12.6; win uEast2 5.2 6.6
        v 17.2 3.4 15: arch uEgypt 5.2 7.2; door dStars 12.6 13.6
        h 9.2 5 17.4: arch uTomb 5.2 6.8
        v 13.2 9.4 15: door dTomb 13.4 14.4 room=tomb
        v 22.6 3.4 15: arch uGal 12 14; door dBoss 5.8 6.8 room=boss
        h 8.2 22.8 29.4`,
      things: `pyra 15.6,3.5; sarcoup 5.1,3.45; urns 9,3.45; sarcoup 11.9,3.45; obelisk 13.9,3.5; sphinx 12,5.75; mcounter 7.9,5.85; brazier 7.3,8.55; mtower 9,8.35; brazier 11.2,8.55; mtower 12.8,8.35; brazier 15,8.55; info 16.65,8.5,3
        maskped 8.35,11.45; mcol 6.4,10.4; mcol 11,10.4; mcol 6.4,13; mcol 11,13; sarcoflat 7.95,9.45; sarcoup 12.25,9.5; brazier 12.55,14.35; brazier 5.05,14.35; brazier 5.05,11.9; trunk:gold 8.5,14.25,2
        orrery 14.45,10.9; mbench 13.5,14.35; meteor 16,9.5; minerals 13.5,9.45
        closet:walnut 17.45,3.6,1; mbench 19.2,7.4; bust 17.45,8.2; bust 17.5,10.6; mstatue 21.7,14.1; plant 17.5,14.35; info 21.9,7; sofa:green 18.6,14,2
        mstatue 28.5,14.1; mbench 23.1,10.9; mbench 26.3,11.2; mtower 26.7,13.3; rope 25.7,9.35; rope 27.6,9.35; plant 22.9,14.35; closet:walnut 28.65,10.5,3
        desk 25.8,5.6 1.8; armchair:leather 26.2,4.3; bookcase 23,3.45; bookcase:plain 29,3.5,3; safe 28.5,7.55,2; filecab 24.5,3.5; plant 27.6,3.45; wing:royal 23,7.1; aquarium 26.2,7.65,2; torchere 28.2,5.1`,
      rugs: [[24.6, 4.9, 28.4, 7.4, 0x2f4a7a, 'rugking'], [18.4, 9, 20.6, 13.4, 0x8a2f3a, 'rugking'], [24, 10.6, 28.6, 13, 0x5a2438, 'rugking']], creaks: [],
      lamps: `egypt 11,6.2 up amber 9.6 1.35; tomb 9.1,12.2 up amber 6.6 1.05; stars 15.3,12.2 up blue 5.6 1.3; landing 19.8,8.6 up white 8.6 1.3; gallery 26.1,11.6 up warm 7 1.35; boss 26.4,5.8 up amber 6.2 1.35`,
      glows: [{ id: 'picsA', room: null, x: 24.6, z: 9.4, color: [1, 0.86, 0.62], R: 3.8, k: 1 }, { id: 'picsB', room: null, x: 27.6, z: 9.4, color: [1, 0.86, 0.62], R: 3.8, k: 1 }, { id: 'tor', room: null, x: 27.6, z: 5.6, color: [1, 0.82, 0.54], R: 4.6, k: 1.15 }, { id: 'fireA', room: null, x: 7.6, z: 8.5, color: [1, 0.55, 0.2], R: 4, k: 1 }, { id: 'fireB', room: null, x: 15.2, z: 8.5, color: [1, 0.55, 0.2], R: 4, k: 1 }, { id: 'fireC', room: null, x: 5.5, z: 13, color: [1, 0.5, 0.18], R: 4.2, k: 1.1 }, { id: 'fireD', room: null, x: 12.7, z: 14.2, color: [1, 0.5, 0.18], R: 4.2, k: 1.1 }, { id: 'altar', room: null, x: 9.1, z: 12.2, color: [1, 0.82, 0.4], R: 3.4, k: 1.1 }, { id: 'sun', room: null, x: 15.3, z: 11.8, color: [1, 0.8, 0.45], R: 3.6, k: 0.95 }],
      cams: 'camUp 22.45,3.6,-1.05 arc=0.5 r=7.6 T=8 ph=4', motions: '',
      lasers: 'glA 7,4.35 7,5.62 go=8.3 T=17; glB 7,6.95 7,8.25 go=8.3 T=17 ph=0.5; spT 9.1,12.2 9.1,13.2 spin=0.8 T=10; lzG 24.8,8.4 24.8,15; lzB 24.9,3.4 24.9,8.2',
      beds: {}, spots: 'land1 19.6,12.6,2; land2 20.4,5,1; egy1 16.4,6.2,3; gal1 24.4,13,1',
      big: `mask 9.1,12.2,0.95 $20000 s3 t2 trophy dear; scarab 16.7,4.15,0.69 $3000 t0.6; ankh 8.3,6.25,0.66 $3400 t0.6; papyrus 9.4,6.25,0.66 $2500 t0.5; catstat 9.4,8.75,0.91 $3600 s2 t0.8; scarab 13.2,8.75,0.91 $4000 t0.6
        amphora 7.8,14.65,0.02,2 $3200 s3 t1.2; ankh 9.1,14.6,0.76,2 $3500 t0.6; chalice 10.5,14.65,0.02,2 $2600 t0.6
        meteorite 14.1,14.6,0.47 $3300 s3 t1.2; ammonite 16.9,11.4,0.02,3 $1600 t0.5
        gpic0 23.8,8.42,1.05 $4600 s3 t1.4; gpic2 28.3,8.42,1.05 $5400 s3 t1.4; chalice 27.1,13.7,0.91 $4300 t0.6; gpic3 21.8,3.42,1.05 $4400 s3 t1.4
        bustg 17.75,8.45,1.52 $1900 s2 t1; vase 17.75,10.85,1.52 $1800 s2 t0.9
        papyrus 26.3,6,0.76 $1700 t0.5; pocket 27.2,6,0.76 $1500 t0.5; orb 24.85,3.85,1 $1700 s2 t0.8`,
      places: '27,5.85,0.76,0; 26.7,6.05,0.76,0; 24.85,3.7,1,0', notes: '27.35,5.8,0.76,0', jewel: '26,5.9,0.76,0',
      safe: { x: 28.9, z: 7.85, a: 2, loot: 'cash 28.75,7.88,0.44 $2600 t0.5; scarab 29.05,7.88,0.44 $2900 t0.5; moongem 28.9,7.88,0.12 $3300 t0.5' }, ajar: ['dStars'],
    }],
  });
  (root.HOUSES = root.HOUSES || {}).museum = H; if (typeof module !== 'undefined') module.exports = H;
})(typeof window === 'undefined' ? globalThis : window);
