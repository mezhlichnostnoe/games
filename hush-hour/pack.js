// Пачки моделей и картинок (mesh/): меню берёт свои сразу, каждое место — перед ночью. С диска пачка приходит скриптом, с сайта — файлом: сборка для площадок ставит window.PACKBIN.
(function () {
  'use strict';
  const D = window.MESH, got = {}, jobs = {}, urls = {}, idle = [], calls = {};
  window.PACK = (f, s) => { calls[f] = s; };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  function script(f) { return new Promise((yes, no) => { const e = document.createElement('script'); e.src = `mesh/${f}.js`; e.onload = () => { e.remove(); const s = atob(calls[f]), n = s.length, b = new Uint8Array(n); delete calls[f]; for (let i = 0; i < n; i++) b[i] = s.charCodeAt(i); yes(b); }; e.onerror = () => { e.remove(); no(Error('нет ' + f)); }; document.head.append(e); }); }
  // Файл читается кусками, чтобы полоса загрузки двигалась. Если площадка сжала его, размер берём из списка.
  async function file(f, j) {
    const r = await fetch(`mesh/${f}.bin`); if (!r.ok) throw Error('нет ' + f + ' ' + r.status); const z = D.packs[f], b = new Uint8Array(z); let n = 0;
    if (!r.body) { const a = new Uint8Array(await r.arrayBuffer()); if (a.length !== z) throw Error('обрыв ' + f); return a; }
    for (const q = r.body.getReader(); ;) { const { done, value } = await q.read(); if (done) break; if (n + value.length > z) throw Error('лишнее в ' + f); b.set(value, n); n += value.length; j.k = n / z; } if (n !== z) throw Error('обрыв ' + f); return b;
  }
  function load(f) {
    if (jobs[f]) return jobs[f]; const j = jobs[f] = { f, z: D.packs[f], k: 0, bad: false };
    j.p = (async () => { for (let i = 0; ; i++) try { got[f] = await (window.PACKBIN ? file(f, j) : script(f)); j.k = 1; for (const q of idle.splice(0)) if (!q()) idle.push(q); return; } catch (e) { j.k = 0; if (i > 2) { j.bad = true; delete jobs[f]; throw e; } await wait(600 * (i + 1)); } })(); j.p.catch(() => {}); return j;
  }
  // Загрузка набора: k — доля готового, ok — всё пришло, bad — не вышло даже с повторами.
  function need(id, more = []) { const L = [...new Set([...(D.need[id] || []), ...more])].filter(f => !got[f]).map(load), all = L.reduce((s, j) => s + j.z, 0), p = Promise.all(L.map(j => j.p)); p.catch(() => {}); return { get ok() { return L.every(j => got[j.f]); }, get bad() { return L.some(j => j.bad); }, get k() { return all ? L.reduce((s, j) => s + j.z * j.k, 0) / all : 1; }, p }; }
  const whole = p => p.every(f => got[f]), after = (p, f) => { const q = () => whole(p) && (f(), true); if (!q()) idle.push(q); };
  // Картинка из пачки. Именно data-адрес: с blob-адресами Chrome при перезагрузке страницы с диска терял хранилище, а с ним и сохранение (проверка qa/helpers/reload.cjs).
  function url(k) { if (urls[k]) return urls[k]; const q = D.img[k]; if (!q || !got[q.f]) return ''; const b = got[q.f], end = q.o + q.z, part = []; for (let i = q.o; i < end; i += 8190) part.push(btoa(String.fromCharCode.apply(null, b.subarray(i, Math.min(end, i + 8190))))); const s = 'data:image/webp;base64,' + part.join(''); if (q.z < 40000) urls[k] = s; return s; }
  window.Pack = { need, load, after, url, has: f => !!got[f], bytes: f => got[f], ready: id => whole(D.need[id] || []), names: Object.keys(D.packs) };
})();
