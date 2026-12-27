// Дворы и обстановка: у каждого дома свои вещи, мебель, ковры и полы. Общий файл для игры и проверок: вещи стоят на сетке и мешают пройти, как любая мебель.
(function (root) {
  'use strict';
  // ширина вдоль лица, глубина, высота
  const SIZE = { pumpkins: [1.2, 0.8, 0.55], haystack: [1.6, 0.8, 0.7], scarecrow: [0.4, 0.4, 1.8], birdhouse: [0.2, 0.2, 2], beehive: [0.6, 0.6, 1.1], barrow: [0.8, 1.6, 0.9], toadstools: [0.6, 0.6, 0.45], stonelamp: [0.4, 0.4, 1.3], woodpile: [2, 0.6, 1], vegbed: [2, 1, 0.4], goal: [2, 0.8, 1.2], sandbags: [1.8, 0.4, 0.5], mast: [0.6, 0.6, 2.1], flamingo: [0.6, 0.4, 1.1], tiki: [0.2, 0.2, 1.9], surf: [1, 0.6, 1.9], snowman: [0.8, 0.8, 1.6], sled: [0.6, 1.4, 0.3], gifts: [1, 0.6, 0.45], sundial: [0.6, 0.6, 1.1], hare: [0.8, 0.8, 1.8], crystals: [0.6, 0.6, 0.7], urn: [0.6, 0.6, 1.3], birdbath: [0.8, 0.8, 1], gbench: [1.6, 0.6, 0.9], barrel: [0.6, 0.6, 0.9], tyrerack: [1.6, 0.5, 1.7], redchest: [1, 0.6, 1] };
  // drop — что убрать из общего набора, add: вид, середина x и z, поворот четвертями
  const YARDS = {
    pond: { drop: [], add: [['birdbath', 20.2, 18.6, 0], ['gbench', 12.2, 18.1, 0], ['barrow', 14.8, 18.2, 0], ['birdhouse', 10, 19.9, 0]] },
    garage: { drop: ['gardenset', 'gnome'], add: [['haystack', 12, 18.8, 0], ['vegbed', 8.4, 18.4, 0], ['scarecrow', 10.2, 17.6, 0], ['pumpkins', 18.6, 18.2, 0], ['pumpkins', 14, 17.4, 0]] },
    owl: { drop: ['gardenset'], add: [['stonelamp', 13.2, 17.4, 0], ['stonelamp', 16.2, 17.4, 0], ['toadstools', 8.6, 18.8, 0], ['toadstools', 22, 17.8, 0], ['gbench', 10.4, 17.4, 0], ['birdhouse', 20.4, 19.8, 0]] },
    keeper: { drop: ['gardenset', 'gnome'], add: [['barrow', 13.8, 18.6, 0], ['beehive', 9.6, 17.8, 0], ['beehive', 10.8, 18.4, 0], ['birdhouse', 20.6, 18.8, 0], ['birdbath', 19.6, 17.4, 0]] },
    chef: { drop: ['gardenset', 'gnome'], add: [['vegbed', 8.4, 17.6, 0], ['vegbed', 11.2, 17.6, 0], ['pumpkins', 13.8, 19, 0], ['gbench', 20.4, 17.4, 0], ['birdhouse', 7, 19.6, 0]] },
    coach: { drop: ['gardenset'], add: [['goal', 9.2, 18.4, 0], ['gbench', 12.4, 17.2, 0], ['birdbath', 22.4, 17.8, 0]] },
    prepper: { drop: ['gardenset', 'gnome'], add: [['mast', 14.4, 17.6, 0], ['sandbags', 13.8, 19.8, 0], ['sandbags', 19.6, 19.8, 0], ['woodpile', 8.8, 17.4, 0], ['barrel', 19, 17.4, 0], ['barrel', 19.8, 17.2, 0]] },
    streamer: { drop: [], add: [['flamingo', 20.4, 16.8, 0], ['flamingo', 21.6, 19.6, 0], ['tiki', 15.8, 16.6, 0], ['tiki', 18.2, 16.6, 0], ['tiki', 18.2, 18.6, 0], ['surf', 23.6, 17.2, 0]] },
    clocker: { drop: ['gardenset', 'gnome'], add: [['snowman', 12.4, 18.2, 0], ['sled', 9.8, 18.4, 0], ['sundial', 19.2, 17.8, 0], ['gifts', 14.2, 16.4, 0], ['stonelamp', 14.4, 19.6, 0]] },
    magician: { drop: ['gardenset', 'gnome'], add: [['hare', 14.4, 17.4, 0], ['hare', 18.2, 17.4, 0], ['crystals', 11.2, 18.6, 0], ['crystals', 8, 17.4, 0], ['crystals', 13.8, 19.6, 0], ['crystals', 24, 17.2, 0]] },
    mansion: { drop: ['gardenset'], add: [['urn', 12.4, 19.8, 0], ['urn', 21.8, 19.8, 0], ['urn', 9.6, 17, 0], ['gbench', 7.6, 17.2, 0], ['birdbath', 24.4, 17.2, 0]] },
  };
  // Внутри: этаж ('' — первый) → floor: пол комнаты, swap: чем заменить мебель (вид, краска; по очереди), rugs: узор ковра по номеру, add: добавить вещь.
  const INSIDE = {
    pond: { '': { floor: { bed: 'pine', kitchen: 'mint' }, swap: { armchair: [['rocker', 'mustard'], ['wing', 'rust']] }, rugs: { 0: 'rugfish' } } },
    garage: { '': { floor: { garage: 'bay', kitchen: 'terra', bed: 'pine' }, swap: { armchair: [['recliner', 'navy'], ['recliner', 'mustard']] }, rugs: { 0: 'rugrace' }, add: [['tyrerack', 27.7, 9.2, 3], ['redchest', 22.6, 14.4, 1]] } },
    keeper: { '': { floor: { kitchen: 'terra', bed: 'pine', living: 'pine' }, swap: { sofa: [['retro', 'forest']], armchair: [['rocker', 'mustard']] }, rugs: { 0: 'rugleaf' } } },
    owl: { '': { floor: { kitchen: 'moro', garden: 'terra', hall: 'herr' }, swap: { sofa: [['sofa', 'navy']], armchair: [['wing', 'navy']] } }, up: { floor: { obs: 'herr', landing: 'herr', bed2: 'pine' }, swap: { armchair: [['wing', 'rust']] }, rugs: { 0: 'rugstar' } } },
    chef: { '': { floor: { back: 'terra', dining: 'herr', foyer: 'herr' }, swap: { sofa: [['chester', 'wine']], armchair: [['wing', 'mustard']] } }, down: { floor: { lobby: 'terra', office: 'herr' }, swap: { sofa: [['sofa', 'wine']], armchair: [['wing', 'forest'], ['recliner', 'rust']] } } },
    coach: { '': { floor: { kitchen: 'mint', back: 'mint', gym: 'mats' }, swap: { sofa: [['cloud', 'navy']], armchair: [['recliner', 'mustard']] }, rugs: { 0: 'rugtrack' } } },
    prepper: { '': { floor: { living: 'pine', foyer: 'pine', back: 'terra' }, swap: { sofa: [['retro', 'rust']], armchair: [['rocker', 'forest']], coffeetable: [['cratetable']] }, rugs: { 0: 'rugplaid' } }, down: { floor: { lobby: 'grid', gen: 'grid' }, swap: { sofa: [['sofa', 'forest']] } } },
    streamer: { '': { floor: { kitchen: 'mint', foyer: 'moro', living: 'pine' }, swap: { armchair: [['beanbag', 'teal'], ['beanbag', 'violet']], coffeetable: [['glowtable']] }, rugs: { 0: 'rughex', 1: 'rughex' } }, up: { floor: { landing: 'pine' }, swap: { sofa: [['cloud', 'teal']], armchair: [['beanbag', 'rose']] }, rugs: { 0: 'rughex', 1: 'rugstar', 2: 'rughex' } }, down: { floor: { gym: 'mats', server: 'grid', lobby: 'grid' }, swap: { armchair: [['wing', 'teal'], ['beanbag', 'mint']], coffeetable: [['glowtable']], sofa: [['cloud', 'violet']] } } },
    clocker: { '': { floor: { foyer: 'herr', clocks: 'herr' }, swap: { sofa: [['chester', 'leather']], armchair: [['wing', 'leather'], ['wing', 'wine'], ['wing', 'wine']] }, rugs: { 0: 'rugclock' } } },
    magician: { '': { floor: { back: 'moro', living: 'herr' }, swap: { sofa: [['chester', 'violet']], armchair: [['wing', 'violet']], coffeetable: [['goldtable']] }, rugs: { 2: 'rugstar' } }, up: { swap: { armchair: [['wing', 'wine']] } }, down: { floor: { lobby: 'moro' }, swap: { sofa: [['chester', 'wine']] } } },
    mansion: { '': { floor: { dining: 'herr', gallery: 'herr' }, swap: { fireplace: [['marblefire']], sofa: [['chester', 'royal'], ['chester', 'leather']] }, rugs: { 2: 'rugking' } }, up: { floor: { study: 'herr', dress: 'herr' }, swap: { armchair: [['wing', 'royal'], ['wing', 'leather']], coffeetable: [['goldtable']] }, rugs: { 0: 'rugking' } }, down: { floor: { gym: 'mats' }, swap: { armchair: [['wing', 'leather']] } } },
  };
  function inside(h) {
    const I = INSIDE[h.id]; if (!I || h.inner) return; h.inner = true;
    for (const id in I) {
      const q = I[id], L = id ? (h.floors || []).find(f => f.id === id) : h; if (!L) throw new Error('нет этажа ' + h.id + ':' + id);
      for (const k in q.floor || {}) { const r = L.rooms.find(o => o.id === k); if (!r) throw new Error('нет комнаты ' + h.id + ':' + k); r.floor = q.floor[k]; delete r.tone; }
      for (const k in q.swap || {}) { let i = 0; for (const t of L.things) if (t.k === k) { const [to, s] = q.swap[k][Math.min(i++, q.swap[k].length - 1)]; t.k = to; if (s) t.s = s; else delete t.s; } }
      for (const i in q.rugs || {}) L.rugs[i][5] = q.rugs[i]; for (const o of q.add || []) L.things.push(place(o));
    }
  }
  const n = v => Math.round(v * 1e4) / 1e4, C = 0.2, snap = v => n(Math.round(v / C) * C);
  function place([k, x, z, a]) { const [w, d, H] = SIZE[k], X = a % 2 ? d : w, Z = a % 2 ? w : d, x0 = snap(x - X / 2), z0 = snap(z - Z / 2); return { k, r: [x0, z0, n(x0 + X), n(z0 + Z)], h: H, a }; }
  function dress(h) {
    inside(h);
    const Y = YARDS[h.id]; if (!Y || h.dressed) return h; h.dressed = true; const b = h.box, out = t => t.r[2] < b[0] || t.r[0] > b[2] || t.r[3] < b[1] || t.r[1] > b[3]; h.things = h.things.filter(t => !(Y.drop.includes(t.k) && out(t)));
    for (const o of Y.add) h.things.push({ ...place(o), yard: true }); return h;
  }
  root.Yards = { dress, YARDS, INSIDE, SIZE }; if (typeof module !== 'undefined') module.exports = root.Yards;
})(typeof window === 'undefined' ? globalThis : window);
