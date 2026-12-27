// 3 уровень, 1★: дом тренера. Один этаж, новый и крепкий. Знакомые замки и лампы двора, зато хозяин не спит: бегает на дорожке, а потом выбегает на круг вокруг дома.
// Пока его нет, спортзал и трофейная свободны, а двери за собой он не запирает. Но во дворе с добычей в руках на него лучше не попадаться.
(function (root) {
  'use strict';
  const LAY = typeof module !== 'undefined' ? require('./lay.js') : root.LAY;
  const H = LAY.house({
    id: 'coach', level: 3, stars: 1, box: [6.6, 4, 27, 14.8], target: 4600, jewelCost: 620, mid: { x: 16.6, z: 9.8 },
    style: { out: 0xdfe3e4, pat: 6, trim: 0xffffff, shutter: [0x2f5a48, 0x3f7360], roof: 0x41505a, door: 0xe08a2e, fence: [0xe8e6df, 0xd2cfc6], gable: 0xb9c6c4 },
    roofs: [[6.6, 4, 18.6, 14.8, 2.6, 'x'], [18.4, 4, 27, 14.8, 2, 'z']], chimney: [9.4, 7.6, 6.6],
    rooms: [
      { id: 'kitchen', r: [6.8, 4.2, 12.4, 8.6], floor: 'tile', paint: 0x8fb39a, pat: 3, cur: [0xf4efe2, 0x5f9a78] },
      { id: 'back', r: [12.6, 4.2, 15.2, 8.6], floor: 'tile', paint: 0xb8aa8c, pat: 1 },
      { id: 'bed1', r: [15.4, 4.2, 20.2, 8.6], floor: 'carpet', paint: 0x6f86a8, pat: 4, cur: [0x3f5f86, 0xe9e2c9] },
      { id: 'bath', r: [20.4, 4.2, 23.2, 8.6], floor: 'bath', paint: 0x86b6b8 },
      { id: 'trophy', r: [23.4, 4.2, 26.8, 8.6], floor: 'dark', paint: 0x8a4a3f, pat: 1, cur: [0xd9a441, 0x8e3b46] },
      { id: 'living', r: [6.8, 8.8, 15, 14.6], floor: 'wood', paint: 0xc99a62, pat: 1, cur: [0x2f6f5a, 0xf0e2b8] },
      { id: 'hall', r: [15.2, 8.8, 18.4, 14.6], floor: 'wood', paint: 0xa9b59a, pat: 1 },
      { id: 'gym', r: [18.6, 8.8, 26.8, 14.6], floor: 'concrete', tone: 0x8f98a6, paint: 0x5f7486, pat: 6, cur: [0xe08a2e, 0x2a3346] },
    ],
    walls: `h 4 6.6 27: win wKitchen 7.4 9; door back 13.4 14.4 lock; win wBed 15.8 17.2; win wBath 21.6 22.4 small; win wTrophy 24.2 25.6
      h 14.6 6.6 27: win wLiving 8.4 11; door front 16.2 17.2 lock; win wGym 19.6 22; win wGym2 23.2 25.2
      v 6.6 4 14.8: win wLivingW 10.4 12
      v 26.8 4 14.8: win wGymE 10.6 12.4
      h 8.6 6.8 26.8: arch aKitchen 8.4 10.2; door dBack 13.4 14.4; door dBed 16.2 17.2; door dBath 21 22; door dTrophy 24.6 25.6 room=trophy
      v 12.4 4.2 8.6: door dKitchen 5.4 6.4
      v 15.2 4.2 8.6: door dBedB 5 6
      v 20.2 4.2 8.6
      v 23.2 4.2 8.6
      v 15 8.8 14.6: arch aLiving 10.4 12.2
      v 18.4 8.8 14.6: door dGym 10.8 11.8`,
    things: `counter:white 9.1,4.2 2.4; fridge:steel 11.55,4.2; table 8.3,6 1.5x0.9; chair:teal 7.8,6.25,1; chair:teal 9.85,6.25,3; lowshelf:plain 6.8,6.7,1 1.6; plant 11.7,7.9
      washer 14.55,4.2; closet:black 12.6,7,1; lowshelf:bare 14.8,6.5,3 1.4
      nightstand 17.35,4.2; bed:teal 17.9,4.2; dresser:teal 15.4,6.6,1 1.4; wardrobe 18.2,7.9,2
      tub 20.4,4.2,1; toilet 22.55,4.6,3; sink:black 20.4,6.4,1; shower:mint 22.35,6.8,3
      cupshelf 23.4,5.3,1; cupshelf 23.4,6.6,1; vitrine:dark 26.3,5.4,3; dresser:dark 25.7,4.2 1.1
      tvstand:black 10.7,8.8; coffeetable 11.2,10.6; sofa:navy 10.8,11.9,2; sidetable 13.1,12.1; armchair:mustard 9.2,10.6,1; lowshelf 6.8,12.5,1; plant 14.3,13.9
      phonetable 15.2,13,1; closet:black 17.75,12.7,3; clock 15.3,8.85
      dumbrack 18.8,8.8; lowshelf:bare 22.4,8.8; treadmill 21.8,10.6,2; gymbench 18.7,12.3; punchbag 25.8,9.4; locker:dark 26.15,12.8,3
      gardenset 7.6,16.9; grill 9,2.2; bin 12,2.4; gnome 14.6,17.4; car 27,16.6 2x3.9; hoop 25.2,20.1`,
    trees: [[4.2, 11, 0.9], [29.8, 2.4, 1.1], [4.4, 18.2, 1.05], [19.2, 18.2, 0.8], [6.4, 1.8, 0.95]],
    bushes: [[7.6, 15.6, 0.75], [12.2, 15.7, 0.8], [18.6, 15.7, 0.75], [22.6, 15.6, 0.7], [26.4, 15.6, 0.7], [5.6, 5.4, 0.75], [5.6, 7.6, 0.7], [10.4, 3.2, 0.7], [18.4, 3.2, 0.7], [23.2, 3.2, 0.7], [28, 5.2, 0.75]],
    flowers: [[8.4, 11, 15.1], [19.6, 22, 15.1]], gates: [[15.5, 17.5], [26.2, 29.8]], mail: 18,
    paths: [[15.9, 14.8, 17.5, 21.4, 'stone'], [26.4, 16.2, 29.6, 21.4, 'drive'], [13.1, 1.4, 14.7, 4, 'stone'], [8, 1.6, 11, 3, 'stone']],
    rugs: [[10.4, 10.1, 13.4, 11.7, 0x2f6f5a], [15.9, 12.2, 17.5, 14.3, 0xb0622e], [17.2, 6.7, 20, 7.7, 0x3f5f86], [24.4, 5.3, 25.9, 7.8, 0x2f6f5a]],
    creaks: [[13.6, 9, 14.5, 9.7], [16.1, 9.1, 17, 9.8], [9.4, 9.2, 10.3, 9.9], [15.6, 11.2, 16.5, 11.9], [16.2, 7.4, 17, 8.1]],
    lamps: `kitchen 9.05,6.4 up warm 7.4 1.35; back 13.9,6.2 up soft 5.4 1.2; bed1 17.6,4.45 night amber 6.6 1.3; bath 21.9,6.2 up cold 5.4 1.3; trophy 25.1,6.4 up white 6 1.5; living 13.38,12.37 side amber 7.6 1.4; hall 16.8,11.6 up soft 6.4 1.3; gym 24.2,11.8 up cold 7.6 1.3`,
    burn: ['cups'], glows: [{ id: 'cups', room: null, x: 25.2, z: 6.1, color: [1, 0.84, 0.56], R: 3.4, k: 1 }, { id: 'mill', room: null, x: 22.2, z: 12.7, color: [0.45, 0.85, 1], R: 4.6, k: 1.05, gloss: 0.3 }],
    floods: 'flS S 13.4 4.8 12.4,13.8; flN N 19.4 4.6 14,5.4; flE E 13.4 4.4 25.4,11.6', wire: 'W 9.4', power: 'N 20.6', pot: [12.9, 3.5],
    giftWins: ['wKitchen', 'wLivingW', 'wBed'], ajar: ['dKitchen', 'dBack', 'dBedB', 'dBath', 'dGym'],
    beds: {
      mill: { x: 22.2, z: 11.5, a: 0, y: 0.18, stand: true, glow: 'mill', ear: 0.6, pose: 'run', trip: ['yardN', 'yardE', 'yardS', 'kitchen'], out: { x: 23.3, z: 11.5 } },
      bed1: { x: 18.9, z: 5.3, a: 0, y: 0.62, out: { x: 17.45, z: 5.7 }, lie: true, yawn: ['bath', 'kitchen'] },
    },
    folk: [{ kind: 'coach', at: 'mill', nap: [35, 50], naps: [42, 62] }, { kind: 'thin', at: 'bed1', nap: [150, 220], naps: [130, 190] }],
    spots: 'yardN 16.6,2.6,1 yard; yardE 28.8,9.4,0 yard; yardS 16.7,16.8,3 yard; kitchen 11,5.7,2; bath 21.6,6.8,3; living 11.9,10,2; hall 16.8,10,0',
    big: `bigtv 11.9,9.02,0.5 $980 s4 t2.2; console 10.95,9.05,0.5 $320 t0.5; belt 26.25,4.45,0.9 $1500 s2 t0.9; cup3 26.53,5.9,0.98,3 $480 t0.6; cup3 26.53,6.9,0.98,3 $480 t0.6; boombox 23.3,9,0.85 $280 s2 t0.7
      coffee 9.6,4.5,0.92 $280 s2 t0.9; mixer 10.9,4.5,0.92 $240 s2 t0.9; sneakers 15.65,7,0.9,1 $320 t0.4; painting 15.7,8.86,1.25 $700 s2 t1.2; tablet 7,7.4,0.85,1 $340 t0.4`,
    jewel: '15.65,7.6,0.9,1; 17.6,4.62,0.55,0', roomKeys: { dTrophy: '8.7,6.3,0.76,0; 15.4,13.1,0.78,1; 15,7.6,0.85,3; 7,13.8,0.85,1' },
    small: 'watch 380; silver 300; wallet 220; phones 260; cup 300; tablet 380; perfume 200; camera 340; drone 420; pig 210',
    places: '9.4,6.3,0.76,0; 7,7,0.85,1; 15,6.9,0.85,3; 11.5,10.8,0.4,0; 12.3,10.8,0.4,0; 7,13,0.85,1; 15.4,13.6,0.78,1; 22.7,9,0.85,0; 23.9,9,0.85,0; 20.68,6.75,0.85,1; 17.6,4.3,0.55,0; 13.2,12.6,0.52,0',
  });
  (root.HOUSES = root.HOUSES || {}).coach = H; if (typeof module !== 'undefined') module.exports = H;
})(typeof window === 'undefined' ? globalThis : window);
