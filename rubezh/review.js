'use strict'
// Local post-match review. Only the controlled tank is sampled.
// Does not leak enemy positions to players who resume as spectators.
function initReview(s) {
  if (!s.human) return
  s.journal = {
    version: '0.4',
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
    assists:t.assists,kills: t.kills
  }

  function log(type, caption) {
    j.events.push({
      ...point,
      type,
      caption
    })
  }
  if (last) {
    if (chosen !== undefined) log('gear', (auto ? L.autoPicked : L.picked) + slotName(chosen))
    if (t.era > last.era) log('upgrade', L.newTank + frames[t.era].name)
    if(t.assists>last.assists)for(const e of s.feed.filter(e=>e.type==='assist').slice(0,t.assists-last.assists))
      log('assist',L.assist+' · '+e.name)
    if (t.kills > last.kills) log('kill', L.kill + (s.feed.find(e => e.killer === 0)?.who || L.target))
    if (t.hits > last.hits) {
      let h = t.lastHit
      log('hit', h.name + ' • ' + (h.dmg ? L.dmg + h.dmg : L.noDamage) + ' • ' + [L.frontLower, L.sideLower, L.rearLower][h.face])
    }
    if (t.hurt !== last.hurt && t.lastDamage) {
      let hit=t.lastDamage
      log('hurt',hit.name+' • −'+hit.amount+' • '+[L.frontLower,L.sideLower,L.rearLower][hit.face])
    }
    if(t.guarded>last.guarded) log('guard',t.bounced>last.bounced?L.bounced:L.blocked)
    if (t.kits < last.kits) log('repair', L.fieldRepair)
    if (t.smokes < last.smokes) log('smoke', L.smokeScreen)
    if (t.hp > last.hp && t.era === last.era && chosen === undefined && t.kits >= last.kits) log('repair',
      L.repairPost)
    if (!last.out && dist(t, s.zone) > s.zone.r) log('zone', L.outsideEvent)
  }
  if (s.time >= j.next || t.loss || s.finished || chosen !== undefined) {
    j.points.push(point);
    j.next = s.time + .5
  }
  j.old = {
    guarded:t.guarded, bounced:t.bounced,
    era: t.era,
    assists:t.assists,kills: t.kills,
    hits: t.hits,
    hurt: t.hurt,
    kits: t.kits,
    smokes: t.smokes,
    hp: t.hp,
    out: dist(t, s.zone) > s.zone.r
  }
  if (t.loss || s.finished) {
    log('end', t.loss ? L.lost + t.loss.by : L.victory)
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
      assists:t.assists,kills: t.kills,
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
  if (!cause) return L.wonTip
  if (cause===L.zone || zoneDamage>80) return L.zoneTook+zoneDamage+L.zoneTip
  if (!parts) return L.firstTip
  if (era<2 && parts>=(era?5:2)) return era ?
    L.thirdTip :
    L.secondTip
  if (hits>=3 && penetrations/hits<.6 && special) return L.armorTip
  if (side+rear>front && side+rear>=2) return L.sideCount+(side+rear)+L.reverseTip
  if (shots>=4 && hits/shots<.5) return L.leadTip
  if (smokes) return L.smokeTip
  if (kits) return L.kitTip
  return L.routeTip
}
function reportHTML(s) {
  let j = s.journal,
    last = j.end
  return '<div class="eyebrow">' + L.valleySeed + j.seed + '</div><h2>' + L.battleReview + '</h2>' +
    '<div class="report"><canvas id="route" width="640" height="640"></canvas><div class="log">' +
    '<div class="numbers">' + L.shots + last.shots + L.hits + last.hits + L.pens + last.penetrations +
    '<br>' + L.absorbed+last.guarded+L.bounces+last.bounced+
    '</div>' +
    '<div class="entries">' + j.events.map((e, i) => '<div data-entry="' + i + '"><b style="color:' + eventColor[e
      .type] + '">' + stamp(e.time) + '</b> ' + e.caption + '</div>').join('') + '</div>' +
    '<p>' + L.pickEvent + '</p></div></div>' +
    button(L.back, 'return') + button(L.export, 'export', true)
}

// Лист из планшета: путь красным карандашом, круг синим, события отметками
function drawReview(s, index = -1) {
  const c = document.querySelector('#route').getContext('2d'), j = s.journal, pixel = a => 320 + a / 2.25
  cacheMap ??= mapBase(s.world)
  c.imageSmoothingQuality = 'high'
  c.drawImage(cacheMap, 0, 0, 640, 640)
  const pencil = (col, width, trace) => {
    for (const [shift, w, alpha] of [[0, width, .92], [1.3, width * .5, .4]]) {
      c.save(); c.translate(shift, -shift * .7); c.globalAlpha = alpha; c.strokeStyle = col; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'
      c.beginPath(); trace(); c.stroke(); c.restore()
    }
  }
  const ring = (p, r) => c.arc(pixel(p.x), pixel(p.z), r, 0, TAU)
  const dot = (p, r, col) => {c.beginPath(); ring(p, r); c.fillStyle = col; c.fill(); c.strokeStyle = '#1c140a'; c.lineWidth = 2.5; c.stroke()}
  pencil('#31566e', 3.4, () => ring(j.end.zone, j.end.zone.r / 2.25))
  pencil('#9c2f1c', 4.2, () => {for (let p of j.points) c.lineTo(pixel(p.x), pixel(p.z))})
  dot(j.points[0], 8, mint)
  for (let e of j.events) if (!['hit', 'hurt'].includes(e.type)) dot(e, 6.5, eventColor[e.type])
  if (index >= 0) {
    let e = j.events[index]
    dot(e, 9, eventColor[e.type])
    pencil('#9c2f1c', 4, () => ring(e, 24))
    c.fillStyle = 'rgba(12,13,11,.86)'
    c.fillRect(0, 588, 640, 52)
    c.fillStyle = white
    c.font = '700 22px ' + Look.FONT.text
    c.textAlign = 'center'
    c.fillText(stamp(e.time) + '   •   ' + frames[e.era].name + '   •   ' + e.hp + '/' + e.cap + L.hpParts + e.parts, 320, 621)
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
