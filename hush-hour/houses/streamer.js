// 3 уровень, 5★: дом стримера. Современный дом с плоской крышей, большими окнами и бассейном. Три этажа, четыре жильца. Новое: датчики движения.
// Хозяин ведёт эфир наверху в наушниках и стережёт золотой микрофон. Друг играет в гостиной, внизу кинозал, спортзал и кабинет с сейфом под датчиком.
(function (root) {
  'use strict';
  const LAY = typeof module !== 'undefined' ? require('./lay.js') : root.LAY;
  const H = LAY.house({
    id: 'streamer', level: 3, stars: 5, lockup: 'shut', box: [5.6, 3.4, 28.4, 14.8], target: 8000, price: 0.66, jewelCost: 980, mid: { x: 17.7, z: 10 },
    style: { out: 0xeef0f2, pat: 0, trim: 0x2e333d, shutter: [0x2e333d, 0x434a57], roof: 0x3a4049, door: 0x8a5a38, fence: [0xdfe3e6, 0x3a4049], gable: 0xeef0f2, stair: 0xb98a5a, runner: 0x3a4a6a, modern: true },
    roofs: [[5.6, 3.4, 12.4, 14.8, 0.3, 'flat']], chimney: null,
    rooms: [
      { id: 'kitchen', r: [5.8, 3.6, 12.2, 8.4], floor: 'tile', paint: 0xaeb9c2, pat: 3, rich: true, cur: [0xf4f4f2, 0x5a6a7a] },
      { id: 'back', r: [12.4, 3.6, 15.4, 8.4], floor: 'tile', paint: 0x9aa4a8, pat: 1 },
      { id: 'living', r: [5.8, 8.6, 15.4, 14.6], floor: 'wood', paint: 0x5a7f96, pat: 1, rich: true, cur: [0xf4f4f2, 0x3a5a8a] },
      { id: 'foyer', r: [15.6, 3.6, 19.8, 14.6], floor: 'tile', paint: 0xc4bba8, pat: 1, rich: true },
      { id: 'games', r: [20, 3.6, 28.2, 8.8], floor: 'carpet', paint: 0x5a4a86, pat: 4, cur: [0x3a2f5a, 0x9a7fe0] },
      { id: 'gallery', r: [20, 9, 28.2, 14.6], floor: 'dark', paint: 0x8a9aa0, pat: 1, rich: true, cur: [0xf4f4f2, 0x2e333d] },
    ],
    walls: `h 3.4 5.6 28.4: win wKitchen 6.6 9 tall; door back 13.4 14.4 lock; win wGames 22.2 24.4
      h 14.6 5.6 28.4: win wLiving 7 10 tall alarm; win wLiving2 11 14 tall; door front 16.4 17.4 lock; win wGal 21.4 24 tall alarm; win wGal2 25 27.4 tall alarm
      v 5.6 3.4 14.8: win wLivingW 10 12.4 tall
      v 28.2 3.4 14.8: win wGalE 10.4 12.6 tall alarm
      h 8.4 5.8 15.4: arch aKitchen 7.6 10.4; door dBack 13.6 14.6
      v 12.2 3.6 8.4: door dKitchen 4.6 5.6
      v 15.4 3.6 14.6: door dBackF 3.6 4.6; arch aLiving 10.4 13
      v 19.8 3.6 14.6: door dGames 3.6 4.6; arch aGal 10.4 13
      h 8.8 20 28.2: door dGamGal 23 24`,
    stairs: [{ r: [18.6, 5, 19.8, 8.6], hi: 'up' }, { r: [15.6, 5, 16.8, 8.6], lo: 'down' }],
    things: `counter:white 9.2,3.6 1.9; fridge2 11.15,3.6; island 7.4,5.8; stool 7.8,6.85,2; stool 8.9,6.85,2; plant 5.9,7.6
      closet:black 12.4,6.6,1; washer 12.4,3.6
      tvstand:white 10.9,8.6 2.6; coffeetable 11.5,10.4; modsofa 10.9,11.8,2; aquarium 5.8,12.9,1; armchair:teal 8.6,10.6,1; sidetable 13.4,12; plant 14.7,13.9
      phonetable 15.6,9.5,1; closet:black 15.6,13.2,1; plant 19.1,13.9; plant 17.4,3.7
      arcade 21.3,3.6; arcade 24.6,3.6; arcade 25.4,3.6; jukebox 26.5,3.6; pooltable 22.4,5.9; vitrine:dark 27.7,5.4,3; stool 21.4,8.2; plant 20.1,7.4
      vitrine 20.8,9; vitrine 24.2,9; pedestal 23.6,11.4; vitrine:dark 27.7,12.7,3 1.8; armchair:leather 21,11.2,1; plant 20.1,13.9
      swim 6.6,16.7; sunbed 13.2,16.9; sunbed 14.2,16.9; grill 9.4,1.9; bin 11.2,2; car 26.4,16.5 2x4; hoop 30.4,16.4; gardenset 20.4,17.2`,
    trees: [[4, 5.6, 0.9], [30, 5.4, 1], [19, 19, 0.8], [24.2, 18.6, 0.85], [16.8, 1.6, 0.95], [25.8, 1.6, 1.1]],
    bushes: [[18.6, 15.7, 0.7], [20.6, 15.7, 0.7], [24.5, 15.7, 0.7], [29.4, 8, 0.75], [29.4, 13.6, 0.75], [4.6, 8.6, 0.75], [20.6, 2.6, 0.7], [27.4, 2.6, 0.75]],
    gates: [[15.5, 17.5], [25.6, 29.2]], mail: 18,
    paths: [[16.1, 14.8, 17.7, 21.4, 'stone'], [25.8, 16.1, 29, 21.4, 'drive'], [13.1, 1.4, 14.7, 3.4, 'stone'], [5.4, 15.6, 15.4, 20.2, 'deck'], [8.6, 1.4, 12, 2.8, 'stone']],
    rugs: [[10.6, 9.9, 13.7, 11.6, 0x3a5a8a, 'shag'], [22, 5.5, 25.4, 7.7, 0x4a3a7a, 'shag'], [22.9, 10.7, 25.1, 12.9, 0x2e333d]],
    creaks: [[16.9, 9, 17.8, 9.7], [13.6, 8.8, 14.5, 9.5], [16.3, 12.1, 17.2, 12.8], [8.6, 8.9, 9.5, 9.6], [20.3, 9.9, 21.1, 10.6], [23, 7.8, 23.9, 8.5]],
    lamps: `kitchen 8.5,6.2 up white 7.6 1.4; back 13.9,6 up soft 5.4 1.2; living 13.68,12.27 side amber 8.4 1.4; foyer 17.7,9.6 up white 8 1.35; games 23.6,6.6 up violet 7.6 1.45; gallery 24,11.8 up white 7.6 1.5`,
    burn: ['srv'], glows: [{ id: 'tv', room: null, x: 12.2, z: 9.9, color: [0.55, 0.7, 1], R: 6.6, k: 1.2, tv: true }],
    floods: 'flS S 15.4 5 14.4,13.8; flN N 19.6 4.6 17.6,4.2; flE E 8.8 4.4 26.8,10', wire: 'W 9', power: 'E 6.4', pot: [15, 2.9],
    giftWins: ['wKitchen', 'wGames'], ajar: ['dKitchen', 'dBack', 'dBackF', 'dGames', 'dGamGal'],
    cams: 'camFoyer 19.65,3.75,3.5 arc=0.7 r=5.6 T=9; camGames 20.15,8.65,1.5 arc=0.65 r=6 T=9 ph=4',
    motions: 'motGal 28.05,11.6,3 r=5.2 half=0.8',
    beds: { sofa: { x: 12.1, z: 12.25, a: 2, y: 0.42, use: ['bigtv', 'console'], glow: 'tv', ear: 0.7, stroll: ['kitchen', 'games', 'foyer'], out: { x: 12.1, z: 11.4 } } },
    folk: [{ kind: 'streamer', at: 'stream', nap: [75, 105], naps: [95, 130] }, { kind: 'gamer', at: 'sofa', nap: [55, 80], naps: [65, 90] }, { kind: 'burly', at: 'master', nap: [140, 200], naps: [130, 180] }, { kind: 'thin', at: 'cinema', nap: [85, 120], naps: [95, 130] }],
    spots: 'kitchen 11,5.1,2; games 25,5.2,2; gallery 22,10.4,2; foyer 17.7,11,0; living 9.6,12.4,0',
    big: `bigtv 12.2,8.82,0.5 $1300 s4 t2.2 glow=tv; console 10.95,8.85,0.5 $380 t0.5; vr 12,10.7,0.4 $420 t0.4; coffee 9.7,3.9,0.92 $360 s2 t0.9; mixer 10.6,3.9,0.92 $280 s2 t0.9
      sneakers 21.3,9.27,0.98 $520 t0.4; sneakers 22.3,9.27,0.98 $520 t0.4; robot 24.8,9.27,0.98 $560 t0.8; camera 25.7,9.27,0.98 $620 t0.6; vase 24,11.8,0.5 $2100 s2 t0.9; painting 27.2,9.06,1.25 $1500 s2 t1.2; cup3 27.93,13.6,0.98,3 $560 t0.6
      boombox 27.93,6.4,0.98,3 $320 s2 t0.7; painting 17.7,3.66,1.3 $1400 s2 t1.2`,
    jewel: '', small: 'watch 620; silver 420; wallet 300; phones 460; cup 420; tablet 620; camera 520; perfume 300; drone 640; sneakers 420; pig 280',
    places: '8,6.25,0.92,0; 9.2,6.25,0.92,0; 12.6,10.7,0.4,0; 13.68,12.05,0.52,0; 15.8,9.8,0.78,1; 23.6,6.4,0.85,0; 27.93,7,0.98,3; 9.4,3.9,0.92,0',
    notes: '15.8,10,0.78,1; 13.68,12.4,0.52,0; 8.6,6.35,0.92,0',
    floors: [{
      id: 'up', y: 2.95, box: [12.4, 3.4, 28.4, 14.8], style: { out: 0xb98a5e, pat: 6, trim: 0x2e333d, modern: true }, roofs: [[12.4, 3.4, 28.4, 14.8, 0.3, 'flat']],
      rooms: [
        { id: 'bath2', r: [12.6, 3.6, 15.4, 8.4], floor: 'bath', paint: 0x8fb0bc },
        { id: 'dress', r: [12.6, 8.6, 15.4, 14.6], floor: 'wood', paint: 0xb09a8a, pat: 1, cur: [0xf4f4f2, 0x5a6a7a] },
        { id: 'landing', r: [15.6, 3.6, 19.8, 14.6], floor: 'wood', paint: 0xc4bba8, pat: 1, rich: true, cur: [0xf4f4f2, 0x3a5a8a] },
        { id: 'studio', r: [20, 3.6, 28.2, 9], floor: 'carpet', tone: 0x3a3a5a, paint: 0x6a4a8a, pat: 6, cur: [0x2a2440, 0x9a7fe0] },
        { id: 'master', r: [20, 9.2, 28.2, 14.6], floor: 'dark', paint: 0x5f7488, pat: 4, rich: true, cur: [0xf4f4f2, 0x3a5a8a] },
      ],
      walls: `h 3.4 12.4 28.4: win uBathW 13.6 14.4 small; win uStudioW 21 22.4
        h 14.6 12.4 28.4: win uLandW 16.6 18.8 tall; win uMasterW 22 25 tall
        v 12.4 3.4 14.8: win uDressW 10.6 12.2
        v 28.2 3.4 14.8: win uMasterE 10.8 12.8 tall
        h 8.4 12.6 15.4
        v 15.4 3.6 14.6: door uBath 5.4 6.4; door uDress 10.8 11.8
        v 19.8 3.6 14.6: door uStudio 3.6 4.6; door uMaster 10.8 11.8
        h 9 20 28.2: door uStuMas 26.2 27.2`,
      things: `tub 12.6,3.8,1; sink:black 12.6,5.9,1; toilet 14.75,4.3,3; shower:mint 13.3,7.55,2
        rack 12.6,8.8,1; wardrobe:oak 13.6,8.6; lowshelf:bare 12.6,12.3,1; dresser 13.6,14.1,2
        lowshelf 15.6,12.4,1; plant 19.1,13.9; plant 17.4,3.7
        streamdesk 23.4,3.6; gamechair 24.05,4.6,2; greenwall 23.4,7.3; ringlamp 22.6,3.8; speaker 25.6,3.6; bookcase 26.3,3.6; lowshelf:bare 27.8,5.2,3; sofa:teal 20.4,7.9,2; closet:black 27.55,7.3,3
        bed:teal 23.4,9.2; nightstand 22.9,9.2; nightstand 25.45,9.2; dresser 20.4,9.2; wardrobe 20,12.8,1; plant 27.5,13.9; armchair:teal 25.9,12.6,3`,
      rugs: [[16.4, 10.2, 19, 13, 0x3a5a8a], [22.9, 4.4, 25.9, 6.6, 0x4a3a7a, 'shag'], [22.6, 11.7, 26, 13.2, 0x5a7f96, 'shag']],
      creaks: [[17, 9, 17.9, 9.7], [16.2, 6.9, 17.1, 7.6], [20.8, 5.2, 21.7, 5.9], [21.4, 11, 22.2, 11.7], [13.4, 11.2, 14.2, 11.9]],
      lamps: `bath2 14,5.8 up cold 5.4 1.3; dress 14,11.4 up soft 5.6 1.3; landing 17.7,10.6 up soft 7.6 1.3; studio 21.6,6.2 up violet 6.6 1.1; master 23.15,9.45 night amber 7.4 1.35`,
      glows: [{ id: 'cast', room: null, x: 24.4, z: 4.9, color: [1, 0.5, 0.9], R: 5.6, k: 1.25, gloss: 0.3 }],
      cams: 'camLand 15.75,14.45,1.5 arc=0.7 r=6.6 T=8.5 ph=2',
      beds: {
        stream: { x: 24.4, z: 5, a: 2, y: 0.46, fwd: 0.09, use: 'goldmic', glow: 'cast', ear: 0.3, pose: 'stream', stroll: ['dress', 'bath2'], out: { x: 23.2, z: 5.6 } },
        master: { x: 24.4, z: 10.4, a: 0, y: 0.62, out: { x: 22.6, z: 10.6 }, lie: true, yawn: ['bath2', 'landing'] },
      },
      spots: 'dress 14.4,12,1; landing 17.4,12.4,0; bath2 13.8,6.4,3',
      big: `goldmic 24.95,3.95,0.76 $3000 s2 t1.1 trophy dear; laptop 23.8,3.95,0.76 $760 s2 t0.6; phones 28,5.7,0.85,3 $480 t0.4; drone 28,6.4,0.85,3 $680 t0.6; sneakers 12.8,12.8,0.85,1 $480 t0.4; sneakers 12.8,13.5,0.85,1 $480 t0.4; perfume 14.4,14.35,0.9,2 $320 t0.4`,
      jewel: '21,9.45,0.9,0; 25.7,9.45,0.55,0', places: '15.8,12.8,0.85,1; 15.8,13.7,0.85,1; 21.6,9.45,0.9,0; 12.88,6.2,0.85,1', notes: '15.8,13.2,0.85,1; 21.3,9.5,0.9,0', ajar: ['uBath', 'uDress', 'uMaster', 'uStuMas'],
    }, {
      id: 'down', y: -2.95, box: [9, 3.4, 25.2, 14.8], style: { out: 0x9aa0a6, pat: 6 },
      rooms: [
        { id: 'office', r: [9.2, 3.6, 14.2, 10], floor: 'dark', paint: 0x3f566a, pat: 1, rich: true },
        { id: 'lobby', r: [14.4, 3.6, 18.4, 10], floor: 'tile', paint: 0xa8b0b4, pat: 6 },
        { id: 'cinema', r: [18.6, 3.6, 25, 10], floor: 'carpet', paint: 0x4a3a5a, pat: 4 },
        { id: 'gym', r: [9.2, 10.2, 17, 14.6], floor: 'concrete', tone: 0x8f98a6, paint: 0x5a7a8a, pat: 6 },
        { id: 'server', r: [17.2, 10.2, 25, 14.6], floor: 'concrete', paint: 0x4a6a72, pat: 6 },
      ],
      walls: `h 3.4 9 25.2
        h 14.6 9 25.2
        v 9 3.4 14.8
        v 25 3.4 14.8
        v 14.2 3.6 10: door bOffice 8.8 9.8 room=office
        v 18.4 3.6 10: door bCinema 8.8 9.8
        h 10 9.2 25: arch bGym 14.8 16.4; door bCinSrv 22.6 23.6
        v 17 10.2 14.6: door bSrv 12 13`,
      things: `safe 12.9,3.6; desk 10.6,3.6; deskchair 11.1,4.45,2; vitrine:dark 9.2,5.2,1; closet:black 9.2,8.2,1; armchair:leather 12.9,5.4,3
        plant 17.7,4.5; lowshelf:bare 18,5.6,3
        tvstand:black 20.4,3.6 2.8; coffeetable 21.1,5.4; sofa:wine 20.7,6.9,2; sidetable 23,7.1; armchair:rust 19,6.2,1; closet:black 24.35,5.2,3; plant 24.3,9.3
        treadmill 9.6,12.2; dumbrack 9.4,10.2; gymbench 11.4,12.6; punchbag 13.6,10.6; locker:dark 16.35,13.2,3
        srvrack 17.45,10.2; srvrack 18.25,10.2; srvrack 19.05,10.2; srvrack 20.6,10.2; srvrack 21.4,10.2; generator 23.9,13.8,2; crates 17.3,13.8; desk 20.2,13.9,2`,
      rugs: [[20.2, 4.9, 23.4, 6.6, 0x5a3a6a], [10.4, 5.4, 12.6, 7.4, 0x3a4a6a]],
      lamps: `office 11,3.8 desk green 6.4 1.3; lobby 17.2,7.6 up cold 6.4 1.25; cinema 23.28,7.37 side rose 7 1.2; gym 12.6,12 up cold 7 1.25; server 21,12.2 up teal 7 1.35`,
      glows: [{ id: 'srv', room: null, x: 20, z: 11.9, color: [0.4, 0.72, 1], R: 5, k: 1.1 }, { id: 'film', room: null, x: 21.8, z: 4.6, color: [0.5, 0.62, 1], R: 6.2, k: 1.1, tv: true }],
      cams: 'camLobby 18.25,3.75,3.5 arc=0.7 r=6.8 T=8 ph=6', motions: 'motOffice 9.35,9.85,1.5 r=5.6 half=0.85 ph=1',
      beds: { cinema: { x: 21.8, z: 7.35, a: 2, y: 0.42, use: 'bigtv', glow: 'film', ear: 0.7, stroll: ['gym', 'server', 'lobby'], out: { x: 21.8, z: 6.5 } } },
      spots: 'gym 11.6,11.6,2; server 20.6,11.6,2; lobby 17.2,9.2,0; office 11.6,5.4,2',
      big: `bigtv 21.8,3.82,0.5 $1150 s4 t2.2 glow=film; console 20.6,3.85,0.5 $380 t0.5; laptop 20.9,14.25,0.76,2 $760 s2 t0.6; watch 9.47,5.9,0.98,1 $720 t0.5; camera 9.47,6.7,0.98,1 $560 t0.6; boombox 18.2,6.4,0.85,3 $320 s2 t0.7; tablet 21.7,5.7,0.4 $460 t0.4`,
      places: '11.2,4.1,0.76,0; 23.28,7.55,0.52,0; 22.1,5.7,0.4,0; 17.9,14.15,0.9,2', notes: '18.2,5.9,0.85,3; 18.2,7,0.85,3; 21.3,14.25,0.76,2',
      safe: { x: 13.3, z: 3.9, a: 0, loot: 'gold 13.15,3.9,0.12 $2100 s2 t0.8; cash 13.42,3.92,0.44 $1700 t0.5; watch 13.15,3.92,0.44 $950 t0.5' },
      roomKeys: { bOffice: '23.28,7.3,0.52,0; 18.2,6.9,0.85,3; 21.2,14.1,0.76,2' }, ajar: ['bCinema', 'bCinSrv', 'bSrv'],
    }],
  });
  (root.HOUSES = root.HOUSES || {}).streamer = H; if (typeof module !== 'undefined') module.exports = H;
})(typeof window === 'undefined' ? globalThis : window);
