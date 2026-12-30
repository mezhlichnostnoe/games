// Дом на сетке 0.2 м: что закрывает обзор и свет, где можно пройти, поиск пути. Без картинки, работает и в node.
(function (root) {
  'use strict';
  const C = 0.2, FLOOR = 2.6, HALF = 0.6; // FLOOR: сколько метров звука съедает перекрытие; HALF: насколько ступени каждого этажа заходят за середину лестницы
  const unfold = typeof module !== 'undefined' ? require('./floors.js') : root.unfold;
  const ROUND = new Set(['bcol', 'bpigped', 'fountain', 'column', 'plant', 'tree', 'streetlamp', 'tyres', 'gnome', 'stool', 'deskchair', 'sidetable', 'hottub', 'firepit', 'punchbag', 'barrel', 'ringlamp', 'magictable', 'topiary', 'pedestal', 'beanbag', 'vrpod', 'dronestand', 'pouf6', 'halolamp', 'torchere', 'maskped', 'orrery', 'brazier', 'mcol', 'rocketbig', 'engine', 'capsule', 'oglobe', 'rocketped', 'ochair', 'bosschair', 'ofern', 'apalm', 'aucchair', 'statwrap']); // круглые вещи: обходим по кругу, без невидимых углов
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  class Plan {
    constructor(h) {
      this.house = unfold(h); this.regs = h.levels; this.stairs = h.stairs;
      const nx = this.nx = Math.round(h.GW / C), nz = this.nz = Math.round(h.D / C), n = this.n = nx * nz;
      this.wall = new Uint8Array(n); // 1 стена, 2 окно, 3 дверь, 4 арка
      this.high = new Uint8Array(n); // высота преграды в дециметрах
      this.room = new Uint8Array(n); // номер комнаты + 1, 0 улица
      this.part = new Int8Array(n).fill(-1); // номер двери
      this.rug = new Uint8Array(n);
      this.in = new Uint8Array(n); // 1 — внутри дома вместе со стенами
      this.walk = new Uint8Array(n); // 1 — персонаж проходит
      this.solids = [];
      this.doors = [];
      this.windows = [];
      this.stamp = 1; // растёт, когда дверь открылась или закрылась

      this.col = new Uint8Array(nx); for (const q of this.regs) for (let x = Math.round(q.x0 / C); x < Math.round(q.x1 / C); x++) this.col[x] = q.i; // какой этаж в этом столбце сетки
      h.rooms.forEach((r, i) => this.fill(r.r, k => { this.room[k] = i + 1; this.in[k] = 1; }));
      for (const r of h.rugs) this.fill(r, k => { this.rug[k] = 1; });
      for (const w of h.walls) this.addWall(w);
      for (const t of h.things) {
        this.fill(t.r, k => { if (!this.wall[k]) this.high[k] = Math.max(this.high[k], Math.min(27, Math.round(t.h * 10))); });
        const o = { x0: t.r[0], z0: t.r[1], x1: t.r[2], z1: t.r[3], h: t.h }; if (ROUND.has(t.k) && Math.abs(o.x1 - o.x0 - o.z1 + o.z0) < 0.06) { o.rad = (o.x1 - o.x0) / 2; o.cx = (o.x0 + o.x1) / 2; o.cz = (o.z0 + o.z1) / 2; } this.solids.push(o);
      }
      for (const f of h.fence) this.solids.push({ x0: Math.min(f[0], f[2]) - 0.05, z0: Math.min(f[1], f[3]) - 0.05, x1: Math.max(f[0], f[2]) + 0.05, z1: Math.max(f[1], f[3]) + 0.05, h: 0.9 });
      for (const q of this.regs) if (q.i) this.fill([q.x0, 0, q.x0 + C, h.D], k => { this.high[k] = 255; }); // между участками этажей не видно и не слышно
      this.link = this.stairs.length ? new Int32Array(n).fill(-1) : null; for (const s of this.stairs) this.addStairs(s);
      this.makeWalk(); this.reachable();
      this.g = new Float32Array(n); this.f = new Float32Array(n); this.from = new Int32Array(n); this.mark = new Int32Array(n); this.run = 0;
    }
    fill(r, fn) {
      const x0 = Math.round(r[0] / C), x1 = Math.round(r[2] / C), z0 = Math.round(r[1] / C), z1 = Math.round(r[3] / C);
      for (let z = Math.max(0, z0); z < Math.min(this.nz, z1); z++) for (let x = Math.max(0, x0); x < Math.min(this.nx, x1); x++) fn(z * this.nx + x);
    }
    addWall(w) {
      const horiz = w.dir === 'h', band = (a, b) => (horiz ? [a, w.at, b, w.at + C] : [w.at, a, w.at + C, b]);
      this.fill(band(w.from, w.to), k => { this.wall[k] = 1; this.high[k] = 27; this.room[k] = 0; this.in[k] = 1; });
      const cuts = [];
      for (const o of w.open) {
        const r = band(o.from, o.to), mid = (o.from + o.to) / 2;
        const item = { id: o.id, dir: w.dir, from: o.from, to: o.to, at: w.at, r, x: horiz ? mid : w.at + C / 2, z: horiz ? w.at + C / 2 : mid };
        if (o.t === 'win') {
          this.windows.push(Object.assign(item, { small: !!o.small, up: this.col[Math.round(item.x / C)] > 0, open: false, alarm: !!o.alarm }));
          item.lo = o.tall ? 2 : 9; this.fill(r, k => { this.wall[k] = 2; this.high[k] = item.lo; }); // окно в пол: через него видно и присевшего
        } else {
          cuts.push(o);
          if (o.t === 'door') {
            const i = this.doors.length;
            this.doors.push(Object.assign(item, { i, lock: !!o.lock || !!o.round, round: !!o.round, outer: !!o.lock && !o.room, inner: o.room || null, card: o.card || null, open: 0, want: 0, speed: 2, side: 1 }));
            this.fill(r, k => { this.wall[k] = 3; this.high[k] = 21; this.part[k] = i; });
          } else this.fill(r, k => { this.wall[k] = 4; this.high[k] = 0; });
        }
      }
      let at = w.from;
      for (const o of cuts.concat({ from: w.to, to: w.to })) {
        if (o.from > at + 0.01) { const r = band(at, o.from); this.solids.push({ x0: r[0], z0: r[1], x1: r[2], z1: r[3], h: 2.7, wall: true }); }
        at = o.to;
      }
    }
    // Лестница: внизу проходима нижняя половина, наверху верхняя, каждая с запасом HALF. Остальное внизу глухой бок, наверху проём с перилами.
    addStairs(s) {
      const [x0, z0, x1, z1] = s.r, A = this.regs[s.lo], B = this.regs[s.hi], add = (L, a, b, c, d, h) => this.solids.push({ x0: a + L.dx, z0: b, x1: c + L.dx, z1: d, h });
      add(A, x0, z0, x1, s.mid - HALF, 2.7); this.fill([x0 + A.dx, z0, x1 + A.dx, s.mid - HALF], k => { this.high[k] = 27; }); add(B, x0, s.mid + HALF, x1, z1, 0); add(B, x0 - 0.1, z1, x1 + 0.1, z1 + 0.1, 1);
      for (const L of [A, B]) for (const x of [x0 - 0.1, x1]) add(L, x, z0, x + 0.1, z1, 1);
      const z = Math.round(s.mid / C); for (let x = Math.round(x0 / C); x < Math.round(x1 / C); x++) { const a = z * this.nx + x + Math.round(A.dx / C), b = z * this.nx + x + Math.round(B.dx / C); this.link[a] = b; this.link[b] = a; }
    }
    regOf(x) { return this.col[clamp(Math.floor(x / C), 0, this.nx - 1)]; }
    // Лестница, на которой стоит точка.
    onStairs(x, z) { if (!this.stairs.length) return null; const r = this.regOf(x), X = x - this.regs[r].dx; for (const s of this.stairs) if ((r === s.lo || r === s.hi) && X > s.r[0] - 0.05 && X < s.r[2] + 0.05 && z > s.r[1] && z < s.r[3]) return s; return null; }
    // Высота над полом своего этажа: не ноль только на ступенях.
    lift(x, z) { const s = this.onStairs(x, z); if (!s) return 0; const t = (s.r[3] - z) / (s.r[3] - s.r[1]); return this.regOf(x) === s.lo ? t * s.rise : (t - 1) * s.rise; }
    // Настоящее место точки: x без сдвига участка и высота от земли.
    phys(x, y, z) { const L = this.regs[this.regOf(x)]; return { x: x - L.dx, y: y + L.y + this.lift(x, z), z }; }
    // Прошёл середину лестницы: перенести на участок другого этажа. Возвращает сдвиг.
    cross(o) { const s = this.onStairs(o.x, o.z); if (!s) return 0; const r = this.regOf(o.x), to = r === s.lo && o.z < s.mid - 0.3 ? s.hi : r === s.hi && o.z > s.mid + 0.3 ? s.lo : -1; if (to < 0) return 0; const d = this.regs[to].dx - this.regs[r].dx; o.x += d; return d; }
    // Две точки в общих координатах. С разных этажей видят друг друга, только если кто-то из двоих на лестнице между ними. Иначе null.
    pair(ax, az, bx, bz) {
      const a = this.regOf(ax), b = this.regOf(bx); if (a === b) return [ax, az, bx, bz]; const near = (s, z) => clamp(z, s.mid - 0.5, s.mid + 0.5), d = this.regs[b].dx - this.regs[a].dx;
      let s = this.onStairs(bx, bz); if (s && (s.lo === a || s.hi === a)) return [ax, az, bx - d, near(s, bz)]; s = this.onStairs(ax, az); if (s && (s.lo === b || s.hi === b)) return [ax + d, near(s, az), bx, bz]; return null;
    }
    // Видно ли друг друга: один этаж, или житель f на лестнице между ними. Кого не видит вор, тот не видит и его.
    level(p, f) { return this.regOf(p.x) === this.regOf(f.x) || !!this.onStairs(f.x, f.z); }
    // Расстояние для звука: сквозь перекрытие с потерей или в обход по лестнице, что короче.
    dist(ax, az, bx, bz) {
      const a = this.regOf(ax), b = this.regOf(bx); if (a === b) return Math.hypot(ax - bx, az - bz); const A = this.regs[a], B = this.regs[b], X = ax - A.dx, Z = bx - B.dx; let d = Math.hypot(X - Z, az - bz) + FLOOR * Math.max(1, Math.round(Math.abs(A.y - B.y) / 2.8));
      for (const s of this.stairs) if ((s.lo === a && s.hi === b) || (s.lo === b && s.hi === a)) { const m = (s.r[0] + s.r[2]) / 2; d = Math.min(d, Math.hypot(X - m, az - s.mid) + Math.hypot(Z - m, bz - s.mid)); } return d;
    }
    makeWalk() {
      const R = 0.25;
      this.walk.fill(1);
      for (let z = 0; z < this.nz; z++) for (let x = 0; x < this.nx; x++) {
        const cx = (x + 0.5) * C, cz = (z + 0.5) * C, k = z * this.nx + x;
        if (this.col[x] ? !this.in[k] : cx < 0.8 || cz < 0.8 || cx > this.house.W - 0.8 || cz > this.house.D - 0.8) { this.walk[k] = 0; continue; }
        for (const s of this.solids) if (cx > s.x0 - R && cx < s.x1 + R && cz > s.z0 - R && cz < s.z1 + R && (!s.rad || Math.hypot(cx - s.cx, cz - s.cz) < s.rad + R)) { this.walk[k] = 0; break; }
      }
    }
    // Клетки, куда нельзя дойти от грузовика, проходимыми не считаются.
    reachable() {
      const s = this.house.truck.start, on = new Uint8Array(this.n), q = [this.cell(s.x, s.z)]; on[q[0]] = 1;
      while (q.length) { const k = q.pop(); for (const d of [1, -1, this.nx, -this.nx]) if (this.walk[k + d] && !on[k + d]) { on[k + d] = 1; q.push(k + d); } const j = this.link ? this.link[k] : -1; if (j >= 0 && this.walk[j] && !on[j]) { on[j] = 1; q.push(j); } }
      this.walk = on;
    }
    // Резкий сдвиг короткими шагами, чтобы удар или рывок не пронёс сквозь мебель и стены.
    shove(o, dx, dz, R, doors) { const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.1)); for (let i = 0; i < n; i++) { o.x += dx / n; o.z += dz / n; this.push(o, R, doors); } }
    cell(x, z) { return clamp(Math.floor(z / C), 0, this.nz - 1) * this.nx + clamp(Math.floor(x / C), 0, this.nx - 1); }
    roomAt(x, z) { return this.room[this.cell(x, z)]; }
    // Комната с учётом проёмов: в дверях остаётся прежняя.
    inside(x, z) { return this.in[this.cell(x, z)] === 1; }
    // С какой стороны от окна или наружной двери улица: 1 — дальше по оси, −1 — ближе к нулю.
    out(o) { const a = o.dir === 'h' ? this.in[this.cell(o.x, o.z + 0.3)] : this.in[this.cell(o.x + 0.3, o.z)]; return a ? -1 : 1; }

    // Свободна ли прямая между точками на высотах h0 → h1 (м). Клетки самих точек не мешают.
    clear(x0, z0, x1, z1, h0, h1) {
      const nx = this.nx, high = this.high;
      let cx = Math.floor(x0 / C), cz = Math.floor(z0 / C);
      const ex = Math.floor(x1 / C), ez = Math.floor(z1 / C), dx = (x1 - x0) / C, dz = (z1 - z0) / C;
      const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, tx = dx ? Math.abs(1 / dx) : 1e9, tz = dz ? Math.abs(1 / dz) : 1e9;
      let mx = dx ? ((sx > 0 ? cx + 1 : cx) - x0 / C) / dx : 1e9, mz = dz ? ((sz > 0 ? cz + 1 : cz) - z0 / C) / dz : 1e9;
      const a = h0 * 10, b = (h1 - h0) * 10;
      for (let i = 0; i < 400; i++) {
        let t;
        if (mx < mz) { t = mx; cx += sx; mx += tx; } else { t = mz; cz += sz; mz += tz; }
        if (t >= 1 || (cx === ex && cz === ez)) return true;
        if (cx < 0 || cz < 0 || cx >= nx || cz >= this.nz) return true;
        if (high[cz * nx + cx] > a + b * t) return false;
      }
      return true;
    }
    // Длина луча до преграды выше h.
    reach(x, z, a, max, h) {
      const dx = Math.sin(a), dz = Math.cos(a), lim = h * 10;
      for (let d = 0.1; d < max; d += 0.1) {
        const cx = Math.floor((x + dx * d) / C), cz = Math.floor((z + dz * d) / C);
        if (cx < 0 || cz < 0 || cx >= this.nx || cz >= this.nz) return d;
        const k = cz * this.nx + cx; if (this.high[k] > lim || this.col[cx] && !this.in[k]) return d;
      }
      return max;
    }
    // Что видно из точки: out[клетка] = 255.
    view(x, z, max, out) {
      out.fill(0);
      const rays = 520, nx = this.nx, nz = this.nz, lim = 16.5, fx = x / C, fz = z / C, steps = max / C;
      for (let i = 0; i < rays; i++) {
        const a = i / rays * Math.PI * 2, dx = Math.sin(a), dz = Math.cos(a), sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, tx = Math.abs(1 / (dx || 1e-9)), tz = Math.abs(1 / (dz || 1e-9));
        let cx = Math.floor(fx), cz = Math.floor(fz), mx = ((sx > 0 ? cx + 1 : cx) - fx) / (dx || 1e-9), mz = ((sz > 0 ? cz + 1 : cz) - fz) / (dz || 1e-9);
        out[cz * nx + cx] = 255;
        for (;;) {
          let t;
          if (mx < mz) { t = mx; cx += sx; mx += tx; } else { t = mz; cz += sz; mz += tz; }
          if (t > steps || cx < 0 || cz < 0 || cx >= nx || cz >= nz) break;
          const k = cz * nx + cx; out[k] = 255;
          if (this.high[k] > lim) break;
        }
      }
    }
    // Рольставня опустилась или поднялась: опущенная не пускает ни человека, ни взгляд, ни свет.
    bar(o, on) {
      if (!!o.bar === on) return; o.bar = on; if (o.want === undefined) { this.fill(o.r, k => { this.high[k] = on ? 27 : o.lo; }); this.stamp++; } else { o.shut = undefined; this.setDoor(o); }
    }
    setDoor(d) { // после движения двери обновить преграду
      const shut = d.open < 0.5 || !!d.bar;
      if (d.shut === shut) return;
      d.shut = shut; this.stamp++;
      this.fill(d.r, k => { this.high[k] = shut ? 21 : 0; });
    }
    free(x, z) { // ближайшая проходимая клетка
      const cx = clamp(Math.floor(x / C), 0, this.nx - 1), cz = clamp(Math.floor(z / C), 0, this.nz - 1), home = this.room[cz * this.nx + cx], reg = this.col[cx];
      let best = -1, bd = 1e9;
      for (let r = 0; r < 14; r++) {
        for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          const X = cx + dx, Z = cz + dz; if (X < 0 || Z < 0 || X >= this.nx || Z >= this.nz || this.col[X] !== reg) continue;
          const k = Z * this.nx + X; if (!this.walk[k]) continue;
          const d = dx * dx + dz * dz + (home && this.room[k] !== home ? 60 : 0); if (d < bd) { bd = d; best = k; }
        }
        if (best >= 0 && bd <= r * r) break;
      }
      return best;
    }
    // Путь по сетке, затем выпрямление. locked: можно ли через запертые двери. fear: надбавка за опасные клетки, ею пользуется бот в проверках.
    path(x0, z0, x1, z1, opt) {
      const s = this.free(x0, z0), e = this.free(x1, z1), nx = this.nx, no = opt && opt.locked === false, fear = opt && opt.fear;
      if (s < 0 || e < 0) return null;
      const run = ++this.run, { g, f, from, mark, walk } = this, ex = e % nx, ez = (e / nx) | 0, heap = [];
      const far = (dx, dz) => (dx > dz ? dx + 0.414 * dz : dz + 0.414 * dx), gate = this.link ? this.gates(ex, ez, far) : null, link = this.link;
      const H = k => { const x = k % nx, z = (k / nx) | 0, q = gate && gate[this.col[x]]; return q ? far(Math.abs(x - q.x), Math.abs(z - q.z)) + q.add : far(Math.abs(x - ex), Math.abs(z - ez)); };
      const push = k => { let i = heap.length; heap.push(k); while (i) { const p = (i - 1) >> 1; if (f[heap[p]] <= f[k]) break; heap[i] = heap[p]; i = p; } heap[i] = k; };
      const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && f[heap[c + 1]] < f[heap[c]]) c++; if (f[heap[c]] >= f[last]) break; heap[i] = heap[c]; i = c; } heap[i] = last; } return top; };
      const done = this.done || (this.done = new Int32Array(this.n));
      mark[s] = run; g[s] = 0; f[s] = H(s); from[s] = -1; push(s);
      while (heap.length) {
        const k = pop(); if (done[k] === run) continue; done[k] = run;
        if (k === e) break;
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dz) continue;
          const q = k + dz * nx + dx; if (q < 0 || q >= this.n || !walk[q] || done[q] === run) continue;
          if (dx && dz && (!walk[k + dx] || !walk[k + dz * nx])) continue;
          const d = this.part[q]; if (no && d >= 0 && (this.doors[d].lock || this.doors[d].bar)) continue;
          const c = g[k] + (dx && dz ? 1.414 : 1) + (d >= 0 && this.doors[d].open < 0.5 ? 0.6 : 0) + (fear ? fear[q] : 0);
          if (mark[q] !== run || c < g[q]) { mark[q] = run; g[q] = c; f[q] = c + H(q); from[q] = k; push(q); }
        }
        const j = link ? link[k] : -1; if (j >= 0 && walk[j] && done[j] !== run) { const c = g[k] + 0.01; if (mark[j] !== run || c < g[j]) { mark[j] = run; g[j] = c; f[j] = c + H(j); from[j] = k; push(j); } }
      }
      if (mark[e] !== run) return null;
      const raw = []; for (let k = e; k >= 0; k = from[k]) raw.push(k);
      raw.reverse();
      const pt = k => ({ x: (k % nx + 0.5) * C, z: (((k / nx) | 0) + 0.5) * C }), out = [];
      let i = 0;
      while (i < raw.length - 1) {
        let j = Math.min(raw.length - 1, i + 60);
        while (j > i + 1 && !this.straight(pt(raw[i]), pt(raw[j]), fear)) j--;
        out.push(pt(raw[j])); i = j;
      }
      if (!out.length) out.push(pt(e));
      return out;
    }
    // Для каждого чужого этажа: к какой лестнице идти и сколько останется за ней.
    gates(ex, ez, far) {
      const out = [], re = this.col[ex], q = [[re, ex, ez, 0]], seen = new Set([re]); while (q.length) { const [r, x, z, add] = q.shift(); for (const s of this.stairs) { const o = s.lo === r ? s.hi : s.hi === r ? s.lo : -1; if (o < 0 || seen.has(o)) continue; seen.add(o); const m = (s.r[0] + s.r[2]) / 2, at = i => Math.floor((m + this.regs[i].dx) / C), sz = Math.round(s.mid / C), left = Math.max(0, add + far(Math.abs(at(r) - x), Math.abs(sz - z)) - 6); out[o] = { x: at(o), z: sz, add: left }; q.push([o, at(o), sz, left]); } } return out;
    }
    straight(a, b, fear) {
      const dx = b.x - a.x, dz = b.z - a.z, n = Math.ceil(Math.hypot(dx, dz) / 0.08);
      let door = false;
      for (let i = 0; i <= n; i++) { const k = this.cell(a.x + dx * i / n, a.z + dz * i / n); if (!this.walk[k] || (fear && fear[k] > 3)) return false; if (this.part[k] >= 0) door = true; }
      // через дверь идём прямо, чтобы не цеплять косяк
      return !door || Math.abs(dx) < 0.25 || Math.abs(dz) < 0.25;
    }
    // Вытолкнуть круг из преград.
    push(o, R, doors) {
      const L = this.regs[this.regOf(o.x)];
      const fix = s => {
        if (s.rad) { const dx = o.x - s.cx, dz = o.z - s.cz, d = Math.hypot(dx, dz), M = s.rad + R; if (d < M) { if (d > 1e-4) { o.x = s.cx + dx / d * M; o.z = s.cz + dz / d * M; } else o.z = s.cz + M; } return; }
        const nx = clamp(o.x, s.x0, s.x1), nz = clamp(o.z, s.z0, s.z1); let dx = o.x - nx, dz = o.z - nz; const d2 = dx * dx + dz * dz;
        if (d2 >= R * R) return;
        if (d2 > 1e-8) { const d = Math.sqrt(d2); o.x = nx + dx / d * R; o.z = nz + dz / d * R; return; }
        const l = o.x - s.x0, r = s.x1 - o.x, u = o.z - s.z0, b = s.z1 - o.z, m = Math.min(l, r, u, b);
        if (m === l) o.x = s.x0 - R; else if (m === r) o.x = s.x1 + R; else if (m === u) o.z = s.z0 - R; else o.z = s.z1 + R;
      };
      for (let i = 0; i < 2; i++) {
        for (const s of this.solids) if (o.x > s.x0 - R && o.x < s.x1 + R && o.z > s.z0 - R && o.z < s.z1 + R) fix(s);
        if (doors) for (const d of this.doors) if (d.open < 0.55 || d.bar) { const s = { x0: d.r[0], z0: d.r[1], x1: d.r[2], z1: d.r[3] }; if (o.x > s.x0 - R && o.x < s.x1 + R && o.z > s.z0 - R && o.z < s.z1 + R) fix(s); }
      }
      o.x = clamp(o.x, L.x0 + 1, L.x1 - 1); o.z = clamp(o.z, 1.3, this.house.D - 1);
    }
  }

  // Свет ламп на той же сетке: стены и закрытые двери его держат, окна пропускают часть.
  class Light {
    constructor(plan) {
      this.plan = plan; this.lamps = plan.house.lamps.map(l => ({ ...l, on: !!l.city || !!l.fire, map: null, stamp: 0 }));
      this.total = new Float32Array(plan.n * 3); this.stamp = 0; this.dirty = true; this.ver = 0; // ver растёт при каждой смене света, по нему картинка узнаёт о ней
    }
    get(id) { return this.lamps.find(l => l.id === id); }
    lit(id) { const l = this.get(id); return !!(l && l.on); }
    set(id, on) { const l = this.get(id); if (l && l.on !== on) { l.on = on; this.dirty = true; return true; } return false; }
    bake(l) {
      const p = this.plan, r = Math.ceil(l.R / C), cx = Math.floor(l.x / C), cz = Math.floor(l.z / C), size = 2 * r + 1, m = new Float32Array(size * size);
      const src = [[-0.13, -0.09], [0.12, -0.13], [0.1, 0.13], [-0.11, 0.1]], own = p.high[cz * p.nx + cx]; // лампа стоит на мебели: своя тумбочка не мешает
      for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
        const X = cx + dx, Z = cz + dz; if (X < 0 || Z < 0 || X >= p.nx || Z >= p.nz) continue;
        const x = (X + 0.5) * C, z = (Z + 0.5) * C, d = Math.hypot(x - l.x, z - l.z); if (d > l.R) continue;
        let n = 0; for (const s of src) if (p.clear(l.x + s[0], l.z + s[1], x, z, 1.65, 1.65)) n++;
        if (!n) continue;
        const q = 1 - (d / l.R) * (d / l.R); m[(dz + r) * size + dx + r] = l.k * n / 4 * q * q / (1 + 0.16 * d * d);
      }
      void own; l.map = m; l.r = r; l.cx = cx; l.cz = cz; l.size = size;
    }
    update() {
      const p = this.plan;
      if (this.stamp !== p.stamp) { this.stamp = p.stamp; this.dirty = true; for (const l of this.lamps) if (!l.city) l.map = null; }
      if (!this.dirty) return false;
      this.dirty = false; const T = this.total; T.fill(0);
      for (const l of this.lamps) {
        if (!l.on) continue; if (!l.map) this.bake(l);
        for (let dz = -l.r; dz <= l.r; dz++) { const Z = l.cz + dz; if (Z < 0 || Z >= p.nz) continue;
          for (let dx = -l.r; dx <= l.r; dx++) { const X = l.cx + dx; if (X < 0 || X >= p.nx) continue; const v = l.map[(dz + l.r) * l.size + dx + l.r]; if (!v) continue; const k = (Z * p.nx + X) * 3; T[k] += v * l.color[0]; T[k + 1] += v * l.color[1]; T[k + 2] += v * l.color[2]; } }
      }
      this.ver++; return true;
    }
    at(x, z) { const k = this.plan.cell(x, z) * 3, T = this.total; return Math.max(T[k], T[k + 1], T[k + 2]); }
  }

  root.Plan = Plan; root.Light = Light; Plan.C = C;
  if (typeof module !== 'undefined') module.exports = { Plan, Light };
})(typeof window === 'undefined' ? globalThis : window);
