'use strict'
// Local post-match review. Only the controlled tank is sampled.
// Does not leak enemy positions to players who resume as spectators.
function initReview(s) {
  if (!s.human) return
  s.journal = {
    version: '0.3',
    level: s.level,
    seed: s.seed,
    southStart: s.south,
    points: [],
    events: [],
    next: 0,
    old: null
  }
  samplePlayer(s)
}

function samplePlayer(s, chosen) {
  let auto = s.selection?.automatic
  if (s.selection) {
    chosen = s.selection.k
    s.selection = null
  }
  let j = s.journal,
    t = s.tanks[0]
  if (!j || j.end) return
  let last = j.old
  let point = {
    time: round(s.time * 10) / 10,
    x: round(t.x),
    z: round(t.z),
    hp: ceil(t.hp),
    cap: t.cap,
    era: t.era,
    parts: t.parts,
    kills: t.kills
  }

  function log(type, caption) {
    j.events.push({
      ...point,
      type,
      caption
    })
  }
  if (last) {
    if (chosen !== undefined) log('gear', (auto ? 'Автовыбор • ' : 'Получено • ') + slotName(chosen))
    if (t.era > last.era) log('upgrade', 'Новый танк • ' + frames[t.era].name)
    if (t.kills > last.kills) log('kill', 'Подбито • ' + (s.feed.find(e => e.killer === 0)?.who || 'Цель'))
    if (t.hits > last.hits) {
      let h = t.lastHit
      log('hit', h.name + ' • ' + (h.dmg ? 'урон ' + h.dmg : 'без пробития') + ' • ' + ['лоб', 'борт', 'корма'][h.face])
    }
    if (t.hurt !== last.hurt && t.lastDamage) {
      let hit=t.lastDamage
      log('hurt',hit.name+' • −'+hit.amount+' • '+['лоб','борт','корма'][hit.face])
    }
    if(t.guarded>last.guarded) log('guard',t.bounced>last.bounced?'Рикошет от брони':'Броня выдержала')
    if (t.kits < last.kits) log('repair', 'Ремонт в поле')
    if (t.smokes < last.smokes) log('smoke', 'Дымовая завеса')
    if (t.hp > last.hp && t.era === last.era && chosen === undefined && t.kits >= last.kits) log('repair',
      'Ремонтный пост')
    if (!last.out && dist(t, s.zone) > s.zone.r) log('zone', 'Выезд за границу зоны')
  }
  if (s.time >= j.next || t.loss || s.finished || chosen !== undefined) {
    j.points.push(point);
    j.next = s.time + .5
  }
  j.old = {
    guarded:t.guarded, bounced:t.bounced,
    era: t.era,
    kills: t.kills,
    hits: t.hits,
    hurt: t.hurt,
    kits: t.kits,
    smokes: t.smokes,
    hp: t.hp,
    out: dist(t, s.zone) > s.zone.r
  }
  if (t.loss || s.finished) {
    log('end', t.loss ? 'Машина потеряна • ' + t.loss.by : 'Победа')
    j.end = {
      seconds: point.time,
      rank: t.loss?.rank || 1,
      shots: t.fired,
      penetrations:t.penetrations, guarded:t.guarded, bounced:t.bounced,
      front:t.frontHits, side:t.sideHits, rear:t.rearHits, zoneDamage:round(t.tookZone),
      era:t.era, parts:t.parts, kits:t.kits, smokes:t.smokes, special:t.special,
      cause:t.loss?.by || null,
      hits: t.hits,
      damage: t.dealt,
      modules: [...t.m],
      kills: t.kills,
      zone: {
        x: round(s.zone.x),
        z: round(s.zone.z),
        r: round(s.zone.r)
      }
    }
  }
}
const eventColor = {
  guard: ice, gear: gold,
  upgrade: ice,
  repair: mint,
  smoke: '#b2c7ca',
  zone: ice,
  hit: '#eadcaa',
  kill: '#ffb048',
  hurt: red,
  end: white
}

function lesson(s) {
  let result=s.journal?.end
  if (!result) return ''
  let {cause,era,parts,kits,smokes,special,zoneDamage,shots,hits,penetrations,front,side,rear}=result
  if (!cause) return 'Вы удержали круг. Повторите карту на более высокой сложности или попробуйте другую сборку.'
  if (cause==='Зона' || zoneDamage>80) return 'Зона сняла '+zoneDamage+' прочности. Ориентируйтесь на пунктир следующего круга и выезжайте до сжатия.'
  if (!parts) return 'Остановитесь внутри белого кольца у брошенной машины. Заберите первую деталь и двигайтесь к складу.'
  if (era<2 && parts>=(era?5:2)) return era ?
    'Деталей хватало для третьей машины. Выберите другую мастерскую на карте и прикройте остановку дымом.' :
    'Двух деталей хватало для смены машины. Ищите голубой значок мастерской и остановитесь там на 5 секунд.'
  if (hits>=3 && penetrations/hits<.6 && special) return 'Часть попаданий остановила броня. Попробуйте подкалиберный снаряд или зайдите в борт.'
  if (side+rear>front && side+rear>=2) return 'В борт и корму пришлось '+(side+rear)+' пробитий. При отходе сдавайте назад, удерживая лоб к противнику.'
  if (shots>=4 && hits/shots<.5) return 'Стреляйте с короткой остановки. По движущейся цели совмещайте кольцо с ромбом упреждения.'
  if (smokes) return 'У вас оставался дым. Завеса скрывает на 9 секунд. Сразу после постановки смените позицию.'
  if (kits) return 'Остался ремкомплект. Используйте его под прикрытием сразу после повреждения ходовой или двигателя.'
  return 'Проверьте маршрут в разборе боя. Ремонтные посты пополняют дым и подкалиберные снаряды.'
}
function reportHTML(s) {
  let j = s.journal,
    last = j.end
  return '<div class="eyebrow">Долина  /  Карта № ' + j.seed + '</div><h2>Разбор боя</h2>' +
    '<div class="report"><canvas id="route" width="640" height="640"></canvas><div class="log">' +
    '<div class="numbers">Выстрелы ' + last.shots + '   ·   Попадания ' + last.hits + '   ·   Пробития ' + last.penetrations +
    '<br>Броня выдержала '+last.guarded+' · Из них рикошетов '+last.bounced+
    '</div>' +
    '<div class="entries">' + j.events.map((e, i) => '<div data-entry="' + i + '"><b style="color:' + eventColor[e
      .type] + '">' + stamp(e.time) + '</b> ' + e.caption + '</div>').join('') + '</div>' +
    '<p>Выберите событие, чтобы найти его на карте.</p></div></div>' +
    button('Назад', 'return') + button('Сохранить JSON', 'export', true)
}

function drawReview(s, index = -1) {
  let c = document.querySelector('#route').getContext('2d'),
    j = s.journal
  cacheMap ??= mapBase(s.world)
  c.drawImage(cacheMap, 0, 0, 640, 640)
  const pixel = a => 320 + a / 2.25

  function dot(p, r, col) {
    c.fillStyle = col;
    c.beginPath();
    c.arc(pixel(p.x), pixel(p.z), r, 0, TAU);
    c.fill();
    c.strokeStyle = '#141718';
    c.lineWidth = 2;
    c.stroke()
  }
  let z = j.end.zone
  c.beginPath();
  c.arc(pixel(z.x), pixel(z.z), z.r / 2.25, 0, TAU);
  c.strokeStyle = ice;
  c.lineWidth = 2;
  c.stroke()
  c.strokeStyle = white;
  c.beginPath()
  for (let p of j.points) c.lineTo(pixel(p.x), pixel(p.z))
  c.lineWidth = 4;
  c.stroke()
  dot(j.points[0], 8, mint)
  for (let e of j.events)
    if (!['hit', 'hurt'].includes(e.type)) dot(e, 6, eventColor[e.type])
  if (index >= 0) {
    let e = j.events[index];
    dot(e, 12, eventColor[e.type])
    c.fillStyle = ink;
    c.fillRect(8, 581, 624, 51)
    c.fillStyle = white;
    c.font = 'bold 21px Arial';
    c.fillText(stamp(e.time) + '   •   ' + frames[e.era].name + '   •   ' + e.hp + '/' + e.cap + ' HP   •   Детали ' + e
      .parts, 25, 615)
  }
}

function exportReview(s) {
  let {
    old,
    next,
    ...out
  } = s.journal
  let link = document.createElement('a')
  let blob = new Blob([JSON.stringify(out, null, 2)], {
    type: 'application/json'
  })
  link.href = URL.createObjectURL(blob);
  link.download = 'Rubezh-' + s.seed + '.json'
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 2500)
}
