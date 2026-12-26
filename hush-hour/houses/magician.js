// 4 уровень, 3★: дом фокусника. Три этажа. Хозяин ходит в темноте и бесшумно: кругов от его шагов не видно, выдаёт его только свеча. Внизу завхоз стережёт реквизит. Камеры, датчики движения и сейф наверху.
(function (root) {
  'use strict';
  const LAY = typeof module !== 'undefined' ? require('./lay.js') : root.LAY;
  const H = LAY.house({
    id: 'magician', level: 4, stars: 3, lockup: 'hand', box: [6, 3.6, 27.8, 14.8], target: 10000, price: 0.64, jewelCost: 1700, mid: { x: 16.2, z: 10.4 },
    style: { out: 0x5a4a78, pat: 6, trim: 0xf0dfae, shutter: [0x8a2f4a, 0xa8425f], roof: 0x2f3a5a, door: 0xc9a23a, fence: [0x3a3350, 0x2a253c], gable: 0x7a6a9a, stair: 0x5a3426, runner: 0x8a2f4a },
    roofs: [[6, 3.6, 9, 14.8, 1.3, 'z'], [24.2, 3.6, 27.8, 14.8, 1.3, 'z']], chimney: [22.9, 7.6, 6.6],
    rooms: [
      { id: 'kitchen', r: [6.2, 3.8, 13.2, 8.4], floor: 'check', paint: 0x6f8f9a, pat: 3, rich: true, cur: [0x8a2f4a, 0xf0dfae] },
      { id: 'stage', r: [6.2, 8.6, 13.2, 14.6], floor: 'dark', paint: 0x7a2f42, pat: 4, rich: true, cur: [0x8a1f34, 0xf0c95a] },
      { id: 'back', r: [13.4, 3.8, 19, 9.2], floor: 'tile', paint: 0x8f86a4, pat: 1 },
      { id: 'foyer', r: [13.4, 9.4, 19, 14.6], floor: 'check', paint: 0x6a5a8a, pat: 1, rich: true },
      { id: 'props', r: [19.2, 3.8, 27.6, 8.6], floor: 'wood', paint: 0x5f7a6a, pat: 1, cur: [0x2f3a5a, 0xf0dfae] },
      { id: 'living', r: [19.2, 8.8, 27.6, 14.6], floor: 'dark', paint: 0x3f5a7a, pat: 1, rich: true, cur: [0xc9a23a, 0xf4ecd4] },
    ],
    walls: `h 3.6 6 27.8: win wKitchen 6.8 8.4; door back 15.6 16.6 lock; win wProps 21 22.6 alarm
      h 14.6 6 27.8: win wStage 7.6 10.4 alarm; door front 15.8 16.8 lock; win wLiving 20.6 23; win wLiving2 24.4 26.6 alarm
      v 6 3.6 14.8: win wStageW 10.8 12.4
      v 27.6 3.6 14.8: win wLivingE 10.4 12.2 alarm
      h 8.4 6.2 13.2: door dKitSt 12 13
      v 13.2 3.8 14.6: door dKitchen 3.8 4.8; arch aStage 10.8 13
      v 19 3.8 14.6: door dProps 3.8 4.8 room=props; arch aLiving 10.8 13
      h 9.2 13.4 19: arch aBack 15.2 17.2
      h 8.6 19.2 27.6`,
    stairs: [{ r: [17.8, 4.8, 19, 8.4], hi: 'up' }, { r: [13.4, 4.8, 14.6, 8.4], lo: 'down' }],
    things: `counter:black 8.9,3.8 2.2; fridge:steel 11.15,3.8; table 8.4,6 1.6x0.9; chair:teal 7.9,6.25,1; chair:teal 10.05,6.25,3; plant 6.3,7.7
      magictable 9.2,9.2; sawbox 6.5,8.8; mirrorbox 10.7,8.6; chair:mustard 7.8,12,2; chair:mustard 8.7,12,2; chair:mustard 9.6,12,2; chair:mustard 10.5,12,2; trunk 12.4,13.4,3; plant 6.3,13.9
      phonetable 13.4,13.6,1; closet:black 18.35,13.2,3; plant 18.3,9.5; clock 13.6,9.45
      costumes 20,8,2; costumes 21.7,8,2; trunk 23.6,3.8; trunk 25,3.8; rabbits 26.7,3.8,0; vitrine:dark 27.1,5.4,3; bench 23.8,5.9; lowshelf:bare 23.6,8.2,2; crates 19.2,5.2,1
      fireplace 22,8.8; bookcase:plain 20.4,8.8; bookcase 24,8.8; sofa:teal 21.8,12,2; coffeetable 22.2,10.8; armchair:mustard 20,10.6,1; armchair:mustard 25,10.6,3; sidetable 24.1,12.2; vitrine:dark 27.1,12.6,3 1.8; plant 26.9,8.9
      gardenset 7.4,17.2; bin 12.4,2.2; gnome 14,17.6; gnome 18.8,17.4; hottub 20,17; car:black 26,16.5 2x4`,
    trees: [[4.2, 7.4, 1], [29.8, 3.4, 1.15], [4.4, 18.6, 1], [24.2, 18.8, 0.8], [9.4, 1.6, 1], [19.2, 1.6, 0.95], [26, 1.6, 1.05]],
    bushes: [[7, 15.7, 0.8], [11.6, 15.7, 0.8], [13.8, 15.7, 0.7], [18.6, 15.7, 0.75], [23.7, 15.7, 0.7], [27.2, 15.7, 0.75], [5, 5, 0.75], [5, 9.6, 0.75], [10.4, 2.8, 0.7], [24.4, 2.8, 0.75], [28.8, 9, 0.75], [28.8, 13.6, 0.75]],
    flowers: [[7.6, 10.4, 15.1], [20.6, 23, 15.1]], gates: [[15.4, 17.4], [25.4, 29]],
    paths: [[15.5, 14.8, 17.1, 21.4, 'stone'], [25.6, 16.1, 28.8, 21.4, 'drive'], [15.3, 1.4, 16.9, 3.6, 'stone'], [19.4, 16.4, 22.8, 19.8, 'deck']],
    rugs: [[7.2, 10.8, 11.4, 11.8, 0x8a1f34], [15.4, 10.6, 17.2, 14.2, 0x8a2f4a], [21.4, 10.3, 24.6, 11.9, 0xc9a23a], [23.4, 6.8, 26.2, 7.8, 0x2f3a5a]],
    creaks: [[15.9, 9.5, 16.8, 10.2], [12.1, 7.4, 13, 8.1], [12.2, 9, 13, 9.7], [19.4, 9.2, 20.2, 9.9], [14.8, 4, 15.5, 4.7], [19.5, 11.6, 20.3, 12.3]],
    lamps: `kitchen 9.2,6.4 up warm 7.6 1.4; stage 9.7,11 up rose 7.6 1.5; back 16.2,6.4 up violet 6.4 1.2; foyer 16.2,11.8 up violet 7 1.4; props 23.4,6.2 up amber 7.6 1.35; living 24.38,12.47 side amber 8 1.4`,
    glows: [{ id: 'fire', room: null, x: 22.9, z: 9.7, color: [0.5, 0.6, 1], R: 5.4, k: 1.1, fire: true, gloss: 0.6 }], bulbs: [['fire', 22.9, 0.2, 9.02, 0.09, 0x6f9fff]],
    floods: 'flS S 12.4 4.8 12,13.8; flN N 14 4.6 15.2,4.4; flE E 8.6 4.4 26.6,11.4; flW W 7 4.4 7,9.9', wire: 'W 9.8', power: 'N 18.4', pot: [17.4, 3.1],
    giftWins: ['wKitchen', 'wLiving', 'wStageW'], ajar: ['dKitSt', 'dKitchen'],
    cams: 'camFoyer 13.55,9.55,0.5 arc=0.7 r=6.4 T=8; camLiving 27.45,14.45,2.5 arc=0.65 r=7 T=9 ph=3', motions: 'motStage 13.05,14.4,2.7 r=5.4 half=0.75',
    beds: {},
    folk: [{ kind: 'magician', at: 'candle', nap: [70, 95], naps: [75, 105] }, { kind: 'keeper', at: 'post', nap: [70, 100], naps: [80, 110] }, { kind: 'burly', at: 'master', nap: [170, 240], naps: [160, 220] }],
    spots: 'kitchen 10,5.4,2; stage 9.7,10.6,2; living 22.9,10.2,2; foyer 16.2,11,0; props 24.6,7.4,2; lockProps 18.4,4.3,1 lock=dProps',
    big: `orb 9.7,9.65,0.8 $1700 s2 t0.8; silver 23.6,11.1,0.4 $620 t0.6; painting 26.1,8.86,1.3 $1800 s2 t1.2; goldrec 27.33,13.1,0.98,3 $950 s2 t1.2; vase 27.33,13.9,0.98,3 $1500 s2 t0.9; bustg 14.8,9.66,1.2 $900 s2 t1; coffee 9.5,4.1,0.92 $440 s2 t0.9; mixer 10.5,4.1,0.92 $320 s2 t0.9
      robot 27.33,5.9,0.98,3 $980 t0.8; orb 27.33,6.8,0.98,3 $1300 s2 t0.8; bell 24.3,6.2,0.9 $760 t0.5; globe 24.1,8.4,0.85,2 $680 s2 t0.7`,
    jewel: '', small: 'watch 720; silver 560; wallet 420; cup 520; tablet 680; camera 640; perfume 420; phones 460; pig 380; robot 720',
    places: '9,6.4,0.76,0; 9.7,6.3,0.76,0; 13.6,14.1,0.78,1; 22.5,11.1,0.4,0; 24.38,12.2,0.52,0; 24.9,6.2,0.9,0; 24.9,8.4,0.85,2; 10,4.1,0.92,0',
    notes: '13.6,13.8,0.78,1; 23.1,11.1,0.4,0; 9.3,6.5,0.76,0', roomKeys: { dProps: '13.6,14.2,0.78,1; 9.4,6.2,0.76,0; 24.38,12.6,0.52,0' },
    floors: [{
      id: 'up', y: 2.95, box: [9, 3.6, 24.2, 14.8], style: { out: 0x7a6a9a, pat: 6 }, roofs: [[9, 3.6, 24.2, 14.8, 3.2, 'x']],
      rooms: [
        { id: 'office', r: [9.2, 3.8, 13.2, 9.2], floor: 'dark', paint: 0x3f5f5a, pat: 1, rich: true, cur: [0x2f3a5a, 0xf0c95a] },
        { id: 'bath2', r: [9.2, 9.4, 13.2, 14.6], floor: 'bath', paint: 0x9a8fb8 },
        { id: 'landing', r: [13.4, 3.8, 19, 14.6], floor: 'wood', paint: 0x6a5a8a, pat: 1, rich: true, cur: [0x8a2f4a, 0xf0dfae] },
        { id: 'master', r: [19.2, 3.8, 24, 9.2], floor: 'carpet', paint: 0x7a5a6a, pat: 4, rich: true, cur: [0x8a2f4a, 0xf0dfae] },
        { id: 'study', r: [19.2, 9.4, 24, 14.6], floor: 'dark', paint: 0x4a3f6a, pat: 1, rich: true, cur: [0x2f3a5a, 0xf0c95a] },
      ],
      walls: `h 3.6 9 24.2: win uOffice 9.6 10.8; win uLandN 15 17; win uMaster 20 21.4
        h 14.6 9 24.2: win uBathS 10.8 11.6 small; win uLandS 15 17.4; win uStudyS 20.6 22.6
        v 9 3.6 14.8
        v 24 3.6 14.8: win uStudyE 11 12.6
        v 13.2 3.8 14.6: door uOfficeD 6.8 7.8 room=office; door uBath 11 12
        v 19 3.8 14.6: door uMasterD 3.8 4.8; door uStudyD 11 12
        h 9.2 9.2 13.2
        h 9.2 19.2 24`,
      things: `safe 12.2,3.8; desk 9.6,6.4 1.5; deskchair 10.1,7.25,2; bookcase:plain 11,3.8 1.1; vitrine:dark 12.7,5.3,3 1.4; plant 9.3,3.9
        tub 9.2,10,1; toilet 12.55,12.8,3; sink:black 9.2,12.4,1; shower:mint 11.6,9.4; washer 9.25,13.9
        lowshelf 13.4,9,1; costumes 14.8,14,2; trunk 17.8,13.9,2; plant 18.3,9.4; clock 13.5,3.85
        bed:wine 21.7,3.8; nightstand 21.2,3.8; wardrobe:wine 20.6,8.5,2; dresser:dark 23.5,6.6,3
        table 21,10 1.4x0.8; stool 21.5,10.95,2; mirrorbox 19.3,13.6,1; bookcase 22.6,9.4; trunk 22.7,13.9,2; armchair:mustard 22.8,11.4,3`,
      rugs: [[15, 9.6, 17.4, 12.8, 0x8a2f4a], [9.6, 5, 12, 7.9, 0x2f3a5a], [20.4, 10.4, 22.6, 12.8, 0x5a2f6a], [20.6, 6.6, 23, 7.8, 0x7a3f5a]],
      creaks: [[16.4, 8.8, 17.3, 9.5], [15.2, 6, 16.1, 6.7], [13.6, 11.2, 14.4, 11.9], [19.6, 11.2, 20.3, 11.9]],
      lamps: `office 9.95,6.6 desk green 6.4 1.3; bath2 11,11.6 up cold 6 1.3; landing 16.2,8 up violet 8 1.3; master 21.45,4.05 night amber 6.6 1.3; study 21.6,12.4 up violet 6.4 0.9`,
      glows: [{ id: 'candle', room: null, x: 21.7, z: 10.6, color: [1, 0.66, 0.3], R: 4.4, k: 1.15, fire: true, gloss: 0.3 }],
      cams: 'camLand 18.85,14.45,2.5 arc=0.7 r=7 T=8.5 ph=5', motions: 'motOffice 9.35,8.95,1.2 r=5 half=0.85 ph=1',
      beds: {
        candle: { x: 21.7, z: 11.15, a: 2, y: 0.5, use: 'cards', glow: 'candle', pose: 'cards', stroll: ['stage', 'landing', 'living', 'kitchen'], out: { x: 21, z: 11.8 } },
        master: { x: 22.7, z: 4.9, a: 0, y: 0.62, out: { x: 21.2, z: 5.4 }, lie: true, yawn: ['bath2', 'kitchen'] },
      },
      spots: 'landing 16.2,11,0; bath2 10.8,12.6,3; window2 16.2,13.6,0',
      big: `cards 21.4,10.35,0.76 $2400 t0.6; pocket 12.97,5.7,0.98,3 $1100 t0.6; gold 12.97,6.3,0.98,3 $1500 s2 t0.8; laptop 10.6,6.75,0.76 $900 s2 t0.6; telescope 17.4,12.9,0 $1200 s3 t1.2; painting 16.2,3.86,1.3 $1500 s2 t1.2`,
      jewel: '23.75,7.1,0.9,3; 21.45,4.22,0.55,0', places: '13.6,9.4,0.85,1; 13.6,10.2,0.85,1; 23.75,7.7,0.9,3; 9.48,12.75,0.85,1', notes: '22.1,10.4,0.76,0; 13.6,9.8,0.85,1',
      safe: { x: 12.6, z: 4.1, a: 0, loot: 'gold 12.45,4.1,0.12 $2600 s2 t0.8; secrets 12.72,4.12,0.44 $2200 t0.5; cash 12.45,4.12,0.44 $1700 t0.5' }, ajar: ['uBath', 'uMasterD', 'uStudyD'],
    }, {
      id: 'down', y: -2.95, box: [8, 3.6, 22, 14.8], style: { out: 0x6a6478, pat: 6 },
      rooms: [
        { id: 'store', r: [8.2, 3.8, 13.2, 10], floor: 'concrete', paint: 0x5f5a7a, pat: 6 },
        { id: 'lobby', r: [13.4, 3.8, 16.6, 10], floor: 'tile', paint: 0x8a84a0, pat: 6 },
        { id: 'work', r: [16.8, 3.8, 21.8, 10], floor: 'concrete', paint: 0x7a6a4a, pat: 6 },
        { id: 'oldstage', r: [8.2, 10.2, 21.8, 14.6], floor: 'dark', paint: 0x6a2f3f, pat: 4, rich: true },
      ],
      walls: `h 3.6 8 22
        h 14.6 8 22
        v 8 3.6 14.8
        v 21.8 3.6 14.8
        v 13.2 3.8 10: door bStore 8.8 9.8 room=store
        v 16.6 3.8 10: door bWork 8.8 9.8
        h 10 8.2 21.8: arch bArch 14 15.6; door bWorkSt 19.4 20.4`,
      things: `supplies 8.4,3.8; trunk 10.2,3.8; trunk 11.6,3.8; crates 8.2,5,1; sawbox 9.8,6; costumes 8.2,6.6,1; mirrorbox 8.2,8.8,1; vitrine:dark 12.7,5.4,3
        boiler 15.6,3.8; lowshelf:bare 16.2,5,3
        bench 18,3.8 3; rack 20.3,9.5,2; stool 18.8,4.65,2; crates 21.1,5.6,3; locker:dark 16.8,5.2,1; tyres 21.1,7.4
        magictable 11,10.8; mirrorbox 8.6,10.2; rabbits 13,10.2; costumes 16.4,10.2; trunk 18.2,10.2; piano 20,11.7,3; chair:mustard 10,13.4,2; chair:mustard 11,13.4,2; chair:mustard 12,13.4,2; chair:mustard 13,13.4,2; sofa:wine 15.4,13.4,2; plant 21.1,13.9`,
      rugs: [[9.8, 12.2, 13.6, 13.2, 0x8a1f34], [17.6, 5.3, 20.2, 7, 0x5a4a3a]],
      lamps: `store 11,8 up violet 6.6 1.2; lobby 15.4,7.4 up violet 5.6 1.2; work 19.4,7.2 up amber 6.6 1.2; oldstage 14.6,12.2 up rose 8.6 1.3`,
      glows: [{ id: 'radio', room: null, x: 19.2, z: 4.9, color: [1, 0.78, 0.44], R: 5, k: 1.15, gloss: 0.3 }], bulbs: [['radio', 20.4, 1.36, 4.05, 0.07, 0xffd08a]],
      cams: 'camLobby 13.55,3.95,0.5 arc=0.65 r=6.6 T=8 ph=6', motions: 'motStore 8.35,9.85,1.4 r=5.2 half=0.8 ph=2',
      beds: { post: { x: 19, z: 5, a: 2, y: 0.62, use: 'toolbox', glow: 'radio', ear: 0.75, pose: 'fix', trip: ['lockStore', 'oldstage', 'lockProps'], out: { x: 18.2, z: 5.4 } } },
      spots: 'lockStore 14,9.3,3 lock=bStore; oldstage 15.2,11.8,0',
      big: `toolbox 18.4,4.1,0.9 $560 s2 t0.7; drill 19.6,4.1,0.9 $420 t0.6; orb 11.5,11.3,0.8 $1300 s2 t0.8; bustg 12.97,5.9,0.98,3 $1300 s2 t1; vase 12.97,6.8,0.98,3 $2100 s2 t0.9; synth 16.4,5.9,0.85,3 $700 s3 t1.2`,
      places: '16.4,5.4,0.85,3; 20.4,4.2,0.9,0; 13.4,10.5,0.8,0', notes: '16.4,6.5,0.85,3; 18,4.2,0.9,0', roomKeys: { bStore: '20.7,4.2,0.9,0; 16.4,6.7,0.85,3', uOfficeD: '18.1,4.2,0.9,0; 13.2,10.5,0.8,0' }, ajar: ['bWork', 'bWorkSt'],
    }],
  });
  (root.HOUSES = root.HOUSES || {}).magician = H; if (typeof module !== 'undefined') module.exports = H;
})(typeof window === 'undefined' ? globalThis : window);
