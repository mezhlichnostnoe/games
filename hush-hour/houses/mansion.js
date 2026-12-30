// 4 уровень, 5★: особняк. Последний заказ игры: колонны, мрамор, люстра и фонтан. Три этажа, охранник с фонариком на обходе, второй у мониторов внизу, дворецкий и хозяин наверху.
// Всё знакомое сразу: датчики на окнах, лампы двора, камеры, датчики движения, запертые двери, сейф, рольставни. Главный трофей — золотой череп динозавра в музее наверху.
(function (root) {
  'use strict';
  const LAY = typeof module !== 'undefined' ? require('./lay.js') : root.LAY;
  const H = LAY.house({
    id: 'mansion', level: 4, stars: 5, lockup: 'shut', siren: 'police', price: 0.42, box: [4.6, 3.2, 29.4, 14.6], target: 15500, jewelCost: 2400, mid: { x: 17, z: 9.6 },
    style: { out: 0xf1e9d8, pat: 0, trim: 0xffffff, shutter: [0x2f4a5e, 0x41637c], roof: 0x3f5a6a, door: 0x5a2f26, fence: [0x23262f, 0x1a1c24], gable: 0xf1e9d8, stair: 0xe9e2d2, runner: 0x8e1f34, grand: true },
    roofs: [], chimney: [8.4, 9.4, 7],
    rooms: [
      { id: 'dining', r: [4.8, 3.4, 12.8, 8.6], floor: 'dark', paint: 0x7a2f3a, pat: 1, rich: true, cur: [0x8e1f34, 0xe5c063] },
      { id: 'ballroom', r: [4.8, 8.8, 12.8, 14.4], floor: 'marble', paint: 0x3f6a7f, pat: 1, rich: true, cur: [0x2f4a7a, 0xe5c063] },
      { id: 'foyer', r: [13, 3.4, 21, 14.4], floor: 'marble', paint: 0xd9c08a, pat: 1, rich: true },
      { id: 'kitchen', r: [21.2, 3.4, 29.2, 8.2], floor: 'check', paint: 0x8aa3a0, pat: 3, rich: true, cur: [0xf4efe2, 0x2f4a5e] },
      { id: 'gallery', r: [21.2, 8.4, 29.2, 14.4], floor: 'dark', paint: 0x4a6a4f, pat: 1, rich: true, cur: [0x2f5a3f, 0xe5c063] },
    ],
    walls: `h 3.2 4.6 29.4: win wDining 6 8.4 alarm; door back 16.4 17.4 lock; win wKitchen 24.2 25.8
      h 14.4 4.6 29.4: win wBall 6 8.4 alarm; win wBall2 9.6 12 alarm; door front 16.4 17.4 lock; win wGal 22.2 24.6 alarm; win wGal2 25.8 28.2 alarm
      v 4.6 3.2 14.6: win wBallW 10.4 12.4 alarm
      v 29.2 3.2 14.6: win wKitchenE 5.2 6.6
      v 12.8 3.4 14.4: door dDining 3.4 4.4; arch aBall 10 12.6
      v 21 3.4 14.4: door dKitchen 3.4 4.4; arch aGal 10 12.6
      h 8.6 4.8 12.8: arch aDinBall 7.6 10
      h 8.2 21.2 29.2: door dKitGal 26.6 27.6`,
    stairs: [{ r: [19.8, 4.8, 21, 8.4], hi: 'up' }, { r: [13, 4.8, 14.2, 8.4], lo: 'down' }],
    things: `banquet 6.8,5.3; throne 7.2,4.65; throne 8.8,4.65; throne 7.2,6.45,2; throne 8.8,6.45,2; dresser:dark 9.6,3.4; vitrine:dark 4.8,4.6,1; plant 12.1,7.9; clock 11.5,3.45
      piano 5.2,9.2,1; fireplace 10.4,8.8; sofa:wine 9.6,12.6,2; bust 4.9,13.2; bust 12.2,13.8; plant 4.9,12.2
      column 15,9.4; column 18.4,9.4; column 15,12.2; column 18.4,12.2; phonetable 20.6,13.1,3; bust 13.1,9.3; bust 20.4,9.3; knight 13.1,13.5; closet:black 14.9,3.4; plant 18.3,3.5
      counter:navy 26,3.4 2.1; fridge2 28.15,3.4; island 23.6,5.4 2.4; stool 24,6.45,2; stool 25,6.45,2; lowshelf:plain 21.2,5.4,1; closet:black 28.55,6.75,3
      knight 21.4,13.6; knight 28.4,13.6; pedestal 23.2,10.6; pedestal 26.2,10.6; rope 22.4,9; vitrine 28.7,9.4,3; sofa:leather 24.4,12.4,0
      column 13.1,14.95; column 15,14.95; column 18.4,14.95; column 20.3,14.95; fountain 15.4,16.6; lion 14.3,19.4; lion 19.2,19.4; topiary 13.2,15.6; topiary 20,15.6; topiary 11.4,17.8; topiary 21.8,17.8; bin 11.8,1.9; car:black 26.4,16.2 2x4.2; gardenset 6.4,17`,
    trees: [[3.6, 15.6, 1.1], [30, 1.8, 1.1], [4.4, 19.4, 1.1], [23.6, 19.2, 0.9], [9.2, 1.4, 1], [21.6, 1.3, 1]],
    bushes: [[5.4, 15.4, 0.8], [9, 15.4, 0.8], [21.4, 15.3, 0.75], [25.2, 15.3, 0.75], [28.9, 15.3, 0.75], [3.8, 5, 0.75], [3.8, 9, 0.75], [10.4, 2.5, 0.7], [22.8, 2.5, 0.75], [30.2, 9, 0.75], [30.2, 12.6, 0.75]],
    flowers: [[6, 8.4, 14.9], [9.6, 12, 14.9], [22.2, 24.6, 14.9], [25.8, 28.2, 14.9]], gates: [[15.6, 18.4], [25.4, 29.2]], mail: 20.6, lot: [2.8, 1, 31.4],
    paths: [[13.6, 14.6, 20.4, 16.4, 'stone'], [13.6, 16.4, 15.2, 20.8, 'stone'], [18.8, 16.4, 20.4, 20.8, 'stone'], [15.2, 19.9, 18.8, 21.4, 'stone'], [15.2, 16.4, 18.8, 19.9, 'stone'], [25.8, 15.8, 29, 21.4, 'drive'], [16.1, 1.2, 17.7, 3.2, 'stone']],
    rugs: [[16, 5, 17.8, 14, 0x8e1f34], [6.2, 4.4, 10.4, 7.2, 0x7a2f3a], [9.2, 10.2, 12.2, 12.2, 0x2f4a7a], [23, 10.2, 27.4, 11.8, 0x2f5a3f]],
    creaks: [],
    lamps: `dining 8.3,5.9 up amber 8 1.45; ballroom 8.6,11.4 up white 8 1.5; foyer 17,8.6 up white 10 1.3; kitchen 24.8,6 up white 7.4 1.4; gallery 25,10.4 up amber 8 1.5`,
    glows: [{ id: 'fire', room: null, x: 11.3, z: 9.7, color: [1, 0.5, 0.2], R: 5.2, k: 1.1, fire: true, gloss: 0.6 }], bulbs: [['fire', 11.3, 0.2, 9.02, 0.09, 0xff7a2a]],
    floods: 'flS S 13 5 12,13.6; flS2 S 21 5 22.2,13.2; flN N 13.6 4.8 15.6,4.8; flE E 8.4 4.6 28.2,9; flW W 7.4 4.6 5.6,10', wire: 'W 9.4', power: 'E 11.6', pot: [15.9, 2.7],
    giftWins: ['wKitchen', 'wKitchenE'], ajar: ['dDining', 'dKitchen', 'dKitGal'], exit: { x: 30.8, z: 21.8 },
    cams: 'camFoyer 13.15,3.55,0.5 arc=0.65 r=5.4 T=9; camBall 4.95,8.95,0.5 arc=0.65 r=7 T=9 ph=3', motions: 'motGal 29.05,12.8,3.1 r=6 half=0.7',
    beds: { hall: { x: 17, z: 12.6, a: 0, y: 0, stand: true, brisk: true, pose: 'guard', trip: ['round1', 'round3', 'coffee', 'yardN', 'yardW'], out: { x: 17, z: 12.6 } }, },
    folk: [{ kind: 'guard', at: 'hall', nap: [28, 40], naps: [28, 42] }, { kind: 'guard', at: 'desk', nap: [60, 85], naps: [70, 100] }, { kind: 'butler', at: 'duster', nap: [50, 70], naps: [55, 80] }, { kind: 'tycoon', at: 'master', nap: [150, 220], naps: [150, 210] }],
    spots: 'round1 7.4,7.8,2; round3 17,4.4,2; yardW 3.7,11,3 yard; yardN 19,2.2,2 yard; coffee 27.2,4.6,2 long; dining 10.4,4.7,2',
    big: `silver 24.3,5.8,0.92 $900 t0.6; coffee 26.5,3.7,0.92 $620 s2 t0.9; mixer 27.5,3.7,0.92 $460 s2 t0.9; silver 8.3,5.8,0.76 $820 t0.6; vase 10.4,3.65,0.9 $1700 s2 t0.9; gold 5.07,5.2,0.98,1 $1900 s2 t0.8; silver 5.07,6,0.98,1 $820 t0.6
      gpic0 23,8.46,1.05 $2600 s3 t1.4; gpic3 24.9,8.46,1.05 $2900 s3 t1.4; vase 23.6,11,0.5 $2300 s2 t0.9; bustg 26.6,11,0.5 $2200 s2 t1; watch 28.93,10,0.98,3 $1500 t0.5; pocket 28.93,10.8,0.98,3 $1600 t0.6;`,
    jewel: '', small: 'watch 980; silver 760; wallet 620; cup 720; tablet 860; camera 860; perfume 620; phones 620; pig 560; pocket 1300; bell 900',
    places: '25.3,5.8,0.92,0; 24.8,6.05,0.92,0; 21.4,6,0.85,1; 21.4,6.8,0.85,1; 7.6,5.9,0.76,0; 9.1,5.9,0.76,0; 9.9,3.65,0.9,0; 20.8,13.3,0.78,3; 20.8,13.7,0.78,3',
    notes: '20.8,13.5,0.78,3; 21.4,6.4,0.85,1; 10.9,3.65,0.9,0', roomKeys: {},
    floors: [{
      id: 'up', y: 2.95, box: [4.6, 3.2, 29.4, 14.6], style: { out: 0xf1e9d8, pat: 0, grand: true }, roofs: [[4.6, 3.2, 29.4, 14.6, 2.4, 'x'], [13, 8.9, 21, 15.4, 2.2, 'z']],
      rooms: [
        { id: 'master', r: [4.8, 3.4, 12.8, 9], floor: 'carpet', tone: 0x8a3f5a, paint: 0x6a3f5f, pat: 4, rich: true, cur: [0x8e1f34, 0xe5c063] },
        { id: 'bath2', r: [4.8, 9.2, 8.6, 14.4], floor: 'marble', paint: 0x9ab8b8 },
        { id: 'dress', r: [8.8, 9.2, 12.8, 14.4], floor: 'dark', paint: 0xa8885a, pat: 1, rich: true, cur: [0x8e1f34, 0xe5c063] },
        { id: 'landing', r: [13, 3.4, 21, 9], floor: 'marble', paint: 0xd9c08a, pat: 1, rich: true },
        { id: 'study', r: [13, 9.2, 21, 14.4], floor: 'dark', paint: 0x3f5f56, pat: 1, rich: true, cur: [0x2f5a3f, 0xe5c063] },
        { id: 'museum', r: [21.2, 3.4, 29.2, 14.4], floor: 'marble', paint: 0x3f4f6f, pat: 1, rich: true, cur: [0x2f4a7a, 0xe5c063] },
      ],
      walls: `h 3.2 4.6 29.4: win uMasterN 9.4 11.6; win uLandN 16 18; win uMusN 24 26.4
        h 14.4 4.6 29.4: win uBathS 6.2 7 small; win uDressS 10 11.6; win uStudyS 14.4 16.4; win uStudyS2 17.6 19.6; win uMusS 24 26.4
        v 4.6 3.2 14.6: win uMasterW 5 7
        v 29.2 3.2 14.6: win uMusE 7.6 10
        v 12.8 3.4 14.4: door uMasterD 5.4 6.4; door uDressD 11.4 12.4
        v 8.6 9.2 14.4: door uBathDress 11.4 12.4
        h 9 4.8 21: door uMasBath 6.2 7.2; door uStudyD 16.4 17.4
        v 21 3.4 14.4: door uMuseum 3.5 4.5; door uMusStudy 11.4 12.4 room=museum`,
      things: `bed:gold 7.4,3.4 2.2x2.4; nightstand 6.8,3.4; nightstand 9.7,3.4; dresser:dark 4.8,7.4,1 1.4; wardrobe:wine 8.4,8.3,2; armchair:leather 10.6,6.6,3; vitrine:dark 10.8,3.4 1.6; bust 12.2,8.4
        tub 4.8,11,1; toilet 4.8,13.4,1; sink:black 8.05,9.6,3; shower:mint 7.45,13.55,2; plant 4.9,9.3
        wardrobe:oak 9,9.2; wardrobe:oak 10.5,9.2; costumes 8.8,13.6,1 0.8; lowshelf:bare 12.4,9.4,3; dresser:dark 10.4,13.9,2
        lowshelf 13,6.7,1; bust 13.1,3.6; column 15.6,7.6; column 18,7.6; plant 18.6,3.5
        desk 18.4,10.6,2; bookcase:plain 13.4,9.2; bookcase 14.8,9.2; bookcase 18.2,9.2; bookcase:plain 19.6,9.2; armchair:leather 14.4,12.8,0; armchair:leather 19,12.8,0; coffeetable 16.4,12.6; vitrine:dark 13,12.5,1 1.8
        pedestal 24.8,8.8 1x1; rope 24.7,8; vitrine 21.4,9.4,1; vitrine 28.7,5,3; vitrine 28.7,10.8,3; vitrine:dark 22.4,3.4 1.4; knight 21.4,13.6; knight 28.4,13.6; column 22.6,6.6; column 27.4,6.6; column 22.6,12; column 27.4,12`,
      rugs: [[23.4, 7.4, 27.2, 10.6, 0x2f4a7a], [15.2, 11.6, 18.8, 13.8, 0x2f5a3f], [6.4, 6.1, 10.6, 7.7, 0x8e1f34], [15.4, 4.6, 18.6, 7.2, 0x8e1f34]],
      lamps: `master 7.05,3.65 night amber 8 1.35; bath2 6.8,11.8 up cold 6 1.35; dress 10.8,11.6 up soft 6 1.35; landing 16.8,5.6 up white 8 1.4; study 16.95,10.1 desk green 7.6 1.35; museum 25.3,9.3 up white 10 1.5`,
      cams: 'camLand 13.15,8.85,1.5 arc=0.7 r=7.4 T=8.5 ph=5; camMus 29.05,3.55,3.5 arc=0.7 r=8.4 T=9 ph=1', motions: 'motMus 21.35,14.25,1.35 r=7.6 half=0.75',
      beds: { master: { x: 8.5, z: 4.6, a: 0, y: 0.62, use: 'crown', out: { x: 6.6, z: 5.2 }, lie: true, yawn: ['bath2', 'study'] }, duster: { x: 25.3, z: 10.2, a: 2, y: 0, stand: true, ear: 0.9, pose: 'polish', use: 'skull', stroll: ['dress', 'studyR', 'landing', 'bath2'], out: { x: 25.3, z: 10.2 } } },
      spots: 'bath2 7.2,11,1; study 16.9,11.2,2; studyR 15,10.6,2; landing 16.8,6.6,0; dress 10.6,11.6,2',
      big: `skull 25.3,9.3,0.5 $12000 s4 t2.4 trophy dear; gpic1 22.9,3.46,1.05 $3000 s3 t1.4; gpic2 27.6,3.46,1.05 $3000 s3 t1.4; orb 21.67,10.2,0.98,1 $2100 s2 t0.8; pocket 21.67,11,0.98,1 $1700 t0.6; bustg 28.93,5.7,0.98,3 $2100 s2 t1; watch 28.93,6.5,0.98,3 $1600 t0.5; vase 28.93,11.5,0.98,3 $2300 s2 t0.9; goldrec 28.93,12.3,0.98,3 $1500 s2 t1.2
        laptop 18.8,10.95,0.76,2 $1200 s2 t0.6; crown 11.6,3.67,0.98 $3800 s2 t0.9; perfume 5.05,8.4,0.9,1 $620 t0.4; sneakers 12.6,9.9,0.85,3 $620 t0.4; bell 13.27,13.3,0.98,1 $1100 t0.5; telescope 20,10.6,0 $1500 s3 t1.2`,
      jewel: '5.05,7.8,0.9,1; 10.6,14.15,0.9,2; 9.95,3.65,0.55,0', places: '13.2,7,0.85,1; 13.2,7.7,0.85,1; 17.2,12.9,0.4,0; 12.6,10.6,0.85,3; 11,14.15,0.9,2', notes: '19.6,11,0.76,2; 13.2,7.4,0.85,1; 16.8,12.9,0.4,0', ajar: ['uMasterD', 'uDressD', 'uMasBath', 'uBathDress', 'uStudyD', 'uMuseum'],
      roomKeys: { bVault: '19.55,10.8,0.76,2; 13.2,8.2,0.85,1' },
    }, {
      id: 'down', y: -2.95, box: [7, 3.2, 26, 14.6], style: { out: 0x9a958a, pat: 6 },
      rooms: [
        { id: 'cellar', r: [7.2, 3.4, 12.8, 9.4], floor: 'stone', paint: 0x7a5a4a, pat: 6 },
        { id: 'lobby', r: [13, 3.4, 17, 9.4], floor: 'marble', paint: 0xb0a890, pat: 6 },
        { id: 'guardroom', r: [17.2, 3.4, 25.8, 9.4], floor: 'tile', paint: 0x4a5f78, pat: 6 },
        { id: 'vault', r: [17.2, 9.6, 25.8, 14.4], floor: 'marble', paint: 0x5f6a78, pat: 6 },
        { id: 'gym', r: [7.2, 9.6, 17, 14.4], floor: 'dark', paint: 0x5a7a6a, pat: 6 },
      ],
      walls: `h 3.2 7 26
        h 14.4 7 26
        v 7 3.2 14.6
        v 25.8 3.2 14.6
        v 12.8 3.4 9.4: door bCellar 3.4 4.4
        v 17 3.4 14.4: door bGuard 7.6 8.6; door bVault 11.4 12.4 room=vault
        h 9.4 7.2 25.8: door bCelGym 9 10; arch bGym 14.4 16.4`,
      things: `winerack 7.8,3.4; winerack 9.3,3.4; winerack 10.8,3.4; winerack 7.2,4.4,1; winerack 7.2,5.9,1; bench 9.6,6; crates 11.5,8.7; barrel 7.3,8.7; barrel 8,8.7
        boiler 15.6,3.4; plant 16.3,8.7
        spydesk 20.4,3.4; deskchair 21.15,4.45,2; locker:dark 25.15,4.4,3; counter:navy 22.8,3.4 1.6; table 18.6,6.6 1.5x0.9; chair:teal 18.1,6.8,1; chair:teal 20.15,6.8,3; lowshelf:bare 25.4,6.6,3; armchair:leather 22,8.3,2; filecab 18.4,3.4
        safe 20.8,9.6; vitrine:dark 25.3,11,3; vitrine:dark 18,9.6; crates 23.8,13.7; pedestal 21.4,12
        treadmill 7.6,12.2; dumbrack 7.4,9.6; pooltable 10.6,11.8; punchbag 14.2,13.3; vitrine 16.5,12.8,3 1.4; jukebox 12,9.6`,
      rugs: [[20, 4.6, 22.8, 6.2, 0x2f4a7a], [9.9, 11.2, 13.7, 13.8, 0x2f5a3f]],
      lamps: `cellar 10,6.8 up amber 6.6 1.25; lobby 15.4,6.8 up white 6 1.25; guardroom 22.6,7 up cold 7.4 1.2; vault 21.6,12 up white 7 1.4; gym 11.8,12.4 up green 8 1.35`,
      glows: [{ id: 'spy', room: null, x: 21.4, z: 4.6, color: [0.45, 0.85, 1], R: 5.6, k: 1.15, gloss: 0.3 }],
      cams: 'camLobby 16.85,3.55,3.5 arc=0.7 r=6.8 T=8 ph=6', motions: 'motVault 17.35,14.25,1.3 r=7 half=0.8 ph=2',
      beds: { desk: { x: 21.4, z: 4.75, a: 2, y: 0.46, fwd: 0.17, ear: 0.9, glow: 'spy', pose: 'watch', trip: ['gymR', 'cellarR', 'lobbyR'], out: { x: 22, z: 5.4 } } },
      spots: 'gymR 12.4,10.8,0; cellarR 10.4,7.6,2; lobbyR 15.4,8.6,0',
      big: `ingot 18.6,9.87,0.98 $2300 s2 t0.8; ingot 19.4,9.87,0.98 $2300 s2 t0.8; ingot 21.8,12.4,0.5 $2300 s2 t0.8; crown 25.53,11.8,0.98,3 $3600 s2 t0.9; cup3 16.77,13.5,0.98,3 $900 t0.6; belt 25.6,7.4,0.85,3 $900 s2 t0.9; caviar 10.1,6.3,0.9 $700 t0.6; cheese 10.9,6.35,0.9 $620 s2 t0.8; laptop 19.2,7,0.76 $1100 s2 t0.6; radio 25.6,8,0.85,3 $700 s2 t0.9`,
      places: '10.5,6.6,0.9,0; 19.8,7.1,0.76,0; 25.6,7,0.85,3; 23.4,3.7,0.92,0', notes: '19.6,7.2,0.76,0; 12.2,9,0.9,2; 25.6,6.8,0.85,3',
      safe: { x: 21.2, z: 9.9, a: 0, loot: 'gold 21.05,9.9,0.12 $3200 s2 t0.8; cash 21.32,9.92,0.44 $2800 t0.5; jewel 21.05,9.92,0.44 $3000 t0.5' }, roomKeys: { bVault: '23.6,3.7,0.92,0' }, ajar: ['bCellar', 'bCelGym', 'bGuard'],
    }],
  });
  (root.HOUSES = root.HOUSES || {}).mansion = H; if (typeof module !== 'undefined') module.exports = H;
})(typeof window === 'undefined' ? globalThis : window);
