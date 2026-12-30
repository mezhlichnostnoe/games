// Обстановка домов третьего и четвёртого уровней: что висит на стенах и лежит на полу. Список на комнату задан руками, место игра находит сама: мимо окон, дверей, высокой мебели, камер и добычи.
(function () {
  'use strict';
  const PI = Math.PI, OUT = {};
  // Краски для картинок: фон и круг.
  const ART = [[0xd98a72, 0xfff0c4], [0x5f94a6, 0xffd772], [0x86a86f, 0xffd772], [0xd9a05a, 0xfff0c4], [0x7f8fc0, 0xf3b6a0], [0xc98a6a, 0xfff0c4], [0x4f7f9a, 0xffd772], [0xc9a0c8, 0xfff0c4]];
  // На стене: ширина места, высота центра, описание для Props. i — порядковый номер вещи в доме.
  const WALL = {
    p: [0.62, 1.62, i => ['pic', 0.44 + (i % 3) * 0.04, 0.5 - (i % 2) * 0.08, ...ART[i % 8]]], P: [0.95, 1.66, i => ['pic', 0.8, 0.56, ...ART[(i + 3) % 8]]], m: [0.75, 1.58, () => ['mirror']], h: [0.8, 1.62, () => ['hooks']], c: [0.5, 1.7, i => ['clock', [0xd2463a, 0x3f7f94, 0xe2a63a][i % 3]]], b: [1.15, 1.6, () => ['board']], g: [2.1, 1.56, () => ['pegs', 1.9]], l: [0.55, 1.56, () => ['plates']], f: [0.6, 1.62, () => ['foam']], s: [1.3, 1.7, () => ['chart']],
    t: [0.66, 1.52, i => ['poster', ...[[0x23324a, 0xf2b23e, 'car'], [0xc4302b, 0xf4e9c8, 'star'], [0x23262f, 0xffd45e, 'bolt'], [0x3f2f5a, 0x6ff0ff, 'star'], [0xe9ab3a, 0x23262f, 'car']][i % 5]]], n: [0.75, 1.66, i => ['neon', ...[[0xff5f9a, 'moon'], [0x6fffb0, 'star'], [0xffb347, 'bolt'], [0x5fc8ff, 'star']][i % 4]]], B: [0.6, 1.58, i => ['banner', ...[[0xc4302b, 0xf4e9c8], [0x2f5f86, 0xffd45e], [0x2f6a52, 0xf4e9c8]][i % 3]]], w: [0.66, 1.4, i => ['wclock', i % 3]], F: [2.35, 1.56, () => ['frieze']], G: [2.05, 1.52, i => ['bigpic' + i % 4]], O: [2.75, 1.42, () => ['oscreen']], N: [3.2, 1.36, () => ['skywall']], M: [2.35, 1.5, () => ['flightmap']], V: [2.55, 1.42, () => ['plantwall']], C: [1.7, 1.7, () => ['clocks3']],
    T: [2.5, 1.75, () => ['wall3', 'bidboard']], U: [2.75, 1.3, () => ['wall3', 'curt9']], x: [1, 1.55, i => ['wall3', 'dposter' + i % 2]], W: [2.3, 1.7, () => ['wall3', 'clocks9']], H: [1.95, 1.6, () => ['wall3', 'hooks9']], e: [0.5, 1.5, () => ['wall3', 'extin']], I: [1.45, 1.9, () => ['wall3', 'bclockw', 1.12]],
  };
  // На полу: буква → вещь и её краски.
  const FLOOR = { s: ['shoes'], S: ['shoes', 0x3f6f78], b: ['boots'], u: ['umbrella'], l: ['laundry'], c: ['clothes'], p: ['paper'], k: ['cushions'], K: ['cushions', 0x5a3a7a, 0xe5c063], g: ['games'], v: ['vinyl'], o: ['soda'], z: ['pizza'], d: ['dumbbell'], a: ['ball'], t: ['towel'], T: ['towel', 0x3f8f8a], e: ['can'], n: ['cone'], w: ['bowl'], y: ['palm'], x: ['clothes'] };
  // Комната → [стена, пол]. Вещи берутся по порядку, сколько влезет.
  const ROOMS = {
    coach: { kitchen: ['cplp', 'ow'], back: ['hp', 'be'], bed1: ['tpt', 'sSc'], bath: ['mp', 'lt'], trophy: ['BpBp', 'a'], living: ['PBpcp', 'dkgo'], hall: ['hpmp', 'usS'], gym: ['BtntBt', 'ddTaol'] },
    prepper: { kitchen: ['cpl', 'pw'], back: ['bgh', 'eb'], living: ['pPpc', 'kpv'], foyer: ['hpm', 'bu'], master: ['psp', 'cs'], bath: ['mp', 'l'], radio: ['sbtp', 'pge'], store: ['bg', 'ee'], gen: ['gl', 'en'], lobby: ['hp', 'b'], bunker: ['cbs', 'po'], bunk: ['tptptp', 'kKsgo'] },
    streamer: { kitchen: ['cPp', 'wo'], back: ['hp', 'u'], living: ['nPtPn', 'kgo'], foyer: ['PpmPp', 'sy'], games: ['ntntt', 'gzoKo'], gallery: ['PtPt', 'yv'], bath2: ['mp', 'lt'], dress: ['mhp', 'sSc'], landing: ['PpP', 'y'], studio: ['ftnfnf', 'ozgp'], master: ['PnPp', 'cSk'], office: ['Pp', 'p'], lobby: ['nt', 'y'], cinema: ['tntnt', 'zoK'], gym: ['BtnBt', 'dTda'], server: ['tlt', 'on'] },
    clocker: { clockwork: ['wwgww', 'pe'], clocks: ['wwwwwww', 'p'], kitchen: ['cPp', 'w'], foyer: ['whmw', 'us'], living: ['PwPwpw', 'kvp'], master: ['pwpw', 'sc'], bath: ['mp', 'l'] },
    magician: { kitchen: ['cPlp', 'wo'], stage: ['BtBtB', 'k'], back: ['hpt', 'ub'], foyer: ['PmtP', 'uy'], props: ['tgtp', 'aKpn'], living: ['PtPmP', 'Kv'], office: ['ps', 'p'], bath2: ['mp', 'lt'], landing: ['PtpP', 'y'], master: ['mPp', 'cs'], study: ['sp', 'pg'], store: ['bt', 'en'], lobby: ['tp', 'e'], work: ['gb', 'pe'], oldstage: ['BtBtBtB', 'kaKv'] },
    tech: { shop: ['', ''], arena: ['nntn', ''], repair: ['gbtc', 'po'], back: ['hbt', 'o'], stock: ['bltc', 'n'], post: ['cbst', 'zp'], audio: ['PtPt', ''], cinema: ['tPt', 'oz'], landing: ['PnPm', ''], future: ['nnn', ''], boss: ['PsP', 'p'] },
    museum: { dino: ['GG', ''], knights: ['PBGB', ''], gems: ['', ''], restore: ['gbp', 'p'], back: ['hbt', 'o'], post: ['cbst', 'zp'], store: ['bl', 'n'], landing: ['GPG', ''], egypt: ['FFFF', ''], tomb: ['FF', ''], stars: ['s', ''], gallery: ['GGG', ''], boss: ['PsP', 'p'] },
    jewel: { salon: ['mPm', ''], viproom: ['PP', ''], jworks: ['clp', 'p'], back: ['bhl', 'o'], duty: ['ctbt', 'zp'], boss: ['PsP', 'p'], lobby: ['PmP', ''], depot: ['bl', ''], watchroom: ['bcst', 'zp'], gemvault: ['', ''] },
    office: { lobby: ['VC', ''], open: ['CtP', 'p'], meet: ['O', ''], server: ['', ''], back: ['hbt', 'o'], post: ['cbst', 'zp'], lab: ['M', ''], landing: ['MC', ''], lounge: ['nVt', ''], acct: ['Cc', 'p'], boss: ['NP', ''], coll: ['MM', ''] },
    depot: { hall9: ['eH', ''], pack: ['He', 'p'], reg: ['xx', ''], cage: ['', ''], post: ['cbst', 'zp'], auction: ['UTU', ''], art9: ['H', 'p'], landing: ['xGx', ''], aucboss: ['W', ''], vip: ['GxG', ''] },
    bank: { hall10: ['IPmP', ''], boss10: ['PsP', 'p'], vip10: ['VPmP', 'p'], serv10: ['hbe', 'zo'], post: ['cbst', 'zp'], land10: ['eI', ''], count10: ['cPb', 'p'], beam10: ['PPPP', ''], cells10: ['', ''], vault10: ['', ''] },
    mansion: { dining: ['PpP', 'y'], ballroom: ['PmP', 'y'], foyer: ['PPPP', ''], kitchen: ['cPlp', 'w'], gallery: ['PpPpP', 'y'], master: ['PmP', 'sc'], bath2: ['mpm', 'tl'], dress: ['mpP', 'Ssb'], landing: ['PpPpP', 'y'], study: ['PsP', 'p'], museum: ['PPPP', ''], cellar: ['lP', ''], lobby: ['PpP', 'y'], guardroom: ['bcltp', 'zosp'], vault: ['', ''], gym: ['BtmBt', 'dTa'] },
  };
  const hit = (a, x0, z0, x1, z1) => a[0] < x1 && a[2] > x0 && a[1] < z1 && a[3] > z0;
  function make(h, Q) {
    const R = ROOMS[h.id], wall = [], floor = []; let i = h.id.length * 3 + (Q.id || '').length; if (!R) return null;
    const loot = [...h.big, ...(h.jewel || []), ...(h.small || [])], doors = []; for (const w of Q.walls) for (const o of w.open) if (o.t !== 'win') doors.push(w.dir === 'h' ? [o.from - 0.25, w.at - 0.9, o.to + 0.25, w.at + 1.1] : [w.at - 0.9, o.from - 0.25, w.at + 1.1, o.to + 0.25]);
    const stairs = h.stairs.map(s => s.r), things = Q.things.map(t => [...t.r, t.h || 1]), spots = Object.values(h.spots).map(s => [s.x - 0.55, s.z - 0.55, s.x + 0.55, s.z + 0.55]), outs = Object.values(h.beds || {}).filter(b => b.out).map(b => [b.out.x - 0.4, b.out.z - 0.4, b.out.x + 0.4, b.out.z + 0.4]);
    for (const r of Q.rooms) {
      const T = R[r.id]; if (!T) continue; const [x0, z0, x1, z1] = r.r, busy = [];
      // Северная стена видна целиком, вешаем на неё.
      for (const w of Q.walls) if (w.dir === 'h' && Math.abs(w.at + 0.2 - z0) < 0.05) for (const o of w.open) busy.push([o.from - (o.t === 'win' ? 0.46 : 0.2), o.to + (o.t === 'win' ? 0.46 : 0.2)]);
      for (const t of things) if (hit(t, x0, z0 - 0.1, x1, z0 + 0.7) && t[4] > 1.2) busy.push([t[0] - 0.08, t[2] + 0.08]); for (const s of stairs) if (hit(s, x0, z0 - 0.1, x1, z0 + 1.2)) busy.push([s[0] - 0.1, s[2] + 0.1]);
      for (const c of [...(h.cams || []), ...(h.motions || [])]) if (c.x > x0 - 0.3 && c.x < x1 + 0.3 && Math.abs(c.z - z0) < 0.6) busy.push([c.x - 0.4, c.x + 0.4]); for (const l of loot) if (l.x > x0 && l.x < x1 && l.z > z0 - 0.1 && l.z < z0 + 0.4 && l.y > 0.45) busy.push([l.x - (/pic|paint|tv/i.test(l.k) ? 0.75 : 0.34), l.x + (/pic|paint|tv/i.test(l.k) ? 0.75 : 0.34)]);
      busy.sort((a, b) => a[0] - b[0]); const free = []; let at = x0 + 0.2; for (const [a, b] of [...busy, [x1 - 0.2, 99]]) { if (a - at > 0.55) free.push([at, Math.min(a, x1 - 0.2)]); at = Math.max(at, b); }
      let k = 0; for (const [a, b] of free) { const pick = []; let sum = 0; while (k < T[0].length) { const q = WALL[T[0][k]]; if (sum + q[0] > b - a) { if (!pick.length && k + 1 < T[0].length && q[0] > 0.8) { k++; continue; } break; } if (pick.length > 2 && b - a - sum < 1.6) break; pick.push(q); sum += q[0]; k++; if (pick.length > (b - a) / 1.15) break; }
        const gap = (b - a - sum) / (pick.length + 1); let x = a + gap; for (const [w, y, f] of pick) { const [kind, ...o] = f(i++); wall.push([kind, +(x + w / 2 - Q.dx).toFixed(2), y, z0, ...o]); x += w + gap; } }
      // Мелочи вдоль стен: по порядку в разных углах, не на проходе.
      const cand = []; for (let x = x0 + 0.42; x < x1 - 0.3; x += 0.28) cand.push([x, z0 + 0.42], [x, z1 - 0.38]); for (let z = z0 + 0.7; z < z1 - 0.5; z += 0.28) cand.push([x0 + 0.4, z], [x1 - 0.4, z]); const put = [];
      const ok = ([x, z]) => { const m = 0.3, e = [x - m, z - m, x + m, z + m]; for (const L of [things, stairs, doors, spots, outs, h.creaks]) for (const q of L) if (hit(q, ...e)) return false; for (const l of loot) if (Math.hypot(l.x - x, l.z - z) < 0.6 && l.y < 0.3) return false; return true; };
      const good = cand.filter(ok); for (const c of T[1]) { if (!good.length) break; let best = null, bd = -1; for (const g of good) { const d = put.length ? Math.min(...put.map(p => Math.hypot(p[0] - g[0], p[1] - g[1]))) : 3 + Math.sin(g[0] * 7.3 + g[1] * 3.1 + i); if (d > bd) { bd = d; best = g; } } if (put.length && bd < 0.9) break; put.push(best); const [kind, ...o] = FLOOR[c]; floor.push([kind, +(best[0] - Q.dx).toFixed(2), +best[1].toFixed(2), kind === 'shoes' || kind === 'boots' ? (best[1] < z0 + 0.6 ? PI / 2 : best[1] > z1 - 0.6 ? -PI / 2 : 0) : Math.sin(i++ * 5) * 0.4, ...o]); }
    }
    return [wall, floor];
  }
  window.Decor = (h, Q) => { const k = h.id + ':' + Q.id; return OUT[k] || (OUT[k] = make(h, Q) || [[], []]); };
})();
