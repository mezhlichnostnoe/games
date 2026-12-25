// Аккаунт на сайте и прогресс в облаке. Подключается на главной, в админке и первым скриптом в каждой игре.
// Гость не отправляет ни одного запроса: без входа всё работает как раньше, прогресс лежит в браузере.
(() => {
  const URL_ = 'https://qomvrblmjnbiifglljgz.supabase.co', KEY = 'sb_publishable_anSZ2S95gSuMl2bxgoDA0A_H0DCc5_x'; // ключ публичный, данные защищает база
  const tag = document.currentScript, here = tag && tag.dataset.game ? JSON.parse(tag.dataset.game) : null;
  const get = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
  const rawSet = Storage.prototype.setItem, rawDel = Storage.prototype.removeItem;
  const put = (k, v) => { try { v === null ? rawDel.call(localStorage, k) : rawSet.call(localStorage, k, JSON.stringify(v)); } catch { /* хранилище закрыто */ } };

  // ---- вход ----
  class Fail extends Error { constructor(code, status) { super(code); this.code = code; this.status = status; } }
  async function ask(path, body, token, o = {}) {
    let r;
    try { r = await fetch(URL_ + path, { method: o.method || 'POST', headers: { apikey: KEY, 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body || {}), keepalive: !!o.keepalive, signal: o.keepalive ? undefined : AbortSignal.timeout(15000) }); }
    catch { throw new Fail('offline', 0); }
    const text = await r.text(); let j = null; try { j = text ? JSON.parse(text) : null; } catch { /* не JSON */ }
    if (!r.ok) throw new Fail(j && (j.error_code || j.message || j.msg || j.error) || 'http ' + r.status, r.status);
    return j;
  }
  const session = () => get('site.session');
  const keep = (j, old) => put('site.session', { access: j.access_token, refresh: j.refresh_token, exp: Date.now() + j.expires_in * 1000, id: j.user.id, nick: old ? old.nick : '', admin: old ? old.admin : false });
  const locked = fn => navigator.locks ? navigator.locks.request('site.refresh', fn) : fn();
  async function token() {
    const s = session(); if (!s) throw new Fail('login', 401);
    if (s.exp - 60000 > Date.now()) return s.access;
    return locked(async () => { // одна вкладка обновляет вход, остальные берут готовый
      const n = session(); if (!n) throw new Fail('login', 401); if (n.exp - 60000 > Date.now()) return n.access;
      try { const j = await ask('/auth/v1/token?grant_type=refresh_token', { refresh_token: n.refresh }); keep(j, n); return j.access_token; }
      catch (e) { if (e.status >= 400 && e.status < 500 && e.status !== 429) { put('site.session', null); throw new Fail(e.code === 'user_banned' ? 'banned' : 'login', 401); } throw e; }
    });
  }
  const rpc = async (name, args, o) => {
    try { return await ask('/rest/v1/rpc/' + name, args, o && o.guest && !session() ? null : await token(), o); }
    catch (e) { if (e.code === 'banned' || e.code === 'login') put('site.session', null); throw e; }
  };
  const NICK = /^(?:[A-Za-z0-9_-]{3,16}|[А-Яа-яЁё0-9_-]{3,16})$/;
  const email = nick => [...new TextEncoder().encode(nick.toLowerCase())].map(b => b.toString(16).padStart(2, '0')).join('') + '@mezhlichnostnoe.github.io';
  async function enter(j) {
    if (!j || !j.access_token) throw new Fail('email_not_confirmed', 400);
    const m = meta(); if (m.id && m.id !== j.user.id) { games.forEach(g => write(g, {})); m.games = {}; } // на устройстве остался прогресс другого аккаунта
    m.id = j.user.id; put('site.sync', m); keep(j); return refresh();
  }
  async function refresh() {
    if (!session()) return null;
    const me = await rpc('me'), s = session(); if (s) { s.nick = me.nick; s.admin = me.admin; put('site.session', s); } return s;
  }
  const login = async (nick, password) => { if (!NICK.test(nick)) throw new Fail('invalid_credentials', 400); return enter(await ask('/auth/v1/token?grant_type=password', { email: email(nick), password })); };
  const register = async (nick, password) => enter(await ask('/auth/v1/signup', { email: email(nick), password, data: { nick } }));
  const setPassword = async password => { await ask('/auth/v1/user', { password }, await token(), { method: 'PUT' }); };

  // ---- прогресс ----
  let games = here ? [here] : [];
  const meta = () => { const m = get('site.sync') || { games: {} }; if (!m.device) { m.device = Math.random().toString(36).slice(2) + Date.now().toString(36); put('site.sync', m); } return m; };
  const note = (g, rev, data) => { const m = meta(); m.games[g.id] = { rev, sum: sum(data) }; put('site.sync', m); };
  const mine = (g, k) => g.saves.some(s => k.startsWith(s));
  const read = g => { const o = {}; try { for (const k of Object.keys(localStorage).filter(k => mine(g, k))) o[k] = localStorage.getItem(k); } catch { /* хранилище закрыто */ } return o; };
  function write(g, data) { for (const k of Object.keys(read(g))) rawDel.call(localStorage, k); for (const [k, v] of Object.entries(data)) if (mine(g, k)) rawSet.call(localStorage, k, String(v)); }
  function sum(o) { const s = JSON.stringify(Object.entries(o).sort((a, b) => a[0] < b[0] ? -1 : 1)); let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } return (a >>> 0).toString(36) + (b >>> 0).toString(36) + s.length; }
  async function push(g, data, base, o) {
    const m = meta(), r = await rpc('put_save', { p_game: g.id, p_data: data, p_base: base === undefined ? (m.games[g.id] || {}).rev || 0 : base, p_device: m.device }, o);
    if (r.conflict) return false;
    note(g, r.rev, data); return true;
  }
  // Сводит прогресс устройства и аккаунта. true, если на устройстве он заменён на облачный.
  async function pull(g, local = read(g)) {
    const c = await rpc('get_save', { p_game: g.id }), m = meta(), k = m.games[g.id], has = Object.keys(local).length > 0;
    if (!c) { if (has) await push(g, local, 0); return false; }
    if (sum(c.data) === sum(local)) { note(g, c.rev, c.data); return false; }
    const take = () => { write(g, c.data); note(g, c.rev, c.data); return true; };
    if (k ? k.sum === sum(local) : !has) return take();
    if (k && (k.rev === c.rev || c.device === m.device)) { if (await push(g, local, c.rev)) return false; return pull(g, local); }
    if (!Object.keys(c.data).length) { await push(g, local, c.rev); return false; }
    if (await choose(g, c.at) === 'cloud') return take();
    await push(g, here ? read(g) : local, c.rev); return false;
  }
  async function pullAll() { for (const g of games) await pull(g); }
  async function reset(g) { write(g, {}); if (session()) await push(g, {}); }
  async function logout(force) {
    if (!force) await pullAll();
    const s = session(); put('site.session', null); games.forEach(g => write(g, {})); const m = meta(); put('site.sync', { device: m.device, games: {} });
    if (s) ask('/auth/v1/logout?scope=local', {}, s.access).catch(() => {});
  }

  // ---- окна поверх игры ----
  const box = () => {
    const h = document.createElement('div'), r = h.attachShadow({ mode: 'open' }); h.dataset.site = ''; h.style.cssText = 'position:fixed;inset:0;z-index:2147483647;pointer-events:none';
    for (const t of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click', 'keydown']) h.addEventListener(t, e => e.stopPropagation());
    r.innerHTML = `<style>*{box-sizing:border-box}.w{position:absolute;inset:0;display:grid;place-items:center;padding:16px;background:rgb(14 20 38/.72);pointer-events:auto}.b{max-width:440px;padding:24px;border-radius:22px;background:#2b3b61;color:#f6f1e4;font:17px/1.5 Onest,"Segoe UI",system-ui,sans-serif}h2{margin:0 0 8px;font-size:22px;line-height:1.2}p{margin:0 0 16px}button{display:block;width:100%;min-height:48px;margin-top:10px;border:1px solid #8293b8;border-radius:10px;background:none;color:inherit;font:600 17px "Segoe UI",system-ui,sans-serif;cursor:pointer}.m{border-color:#ffb655;background:#ffb655;color:#1a2138}:focus-visible{outline:3px solid #ffe39c;outline-offset:3px}.t{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);width:max-content;max-width:calc(100vw - 32px);padding:10px 16px;border-radius:10px;background:#f6f1e4;color:#1a2138;font:15px/1.4 "Segoe UI",system-ui,sans-serif}</style>`;
    (document.body || document.documentElement).append(h); return [h, r];
  };
  function choose(g, at) {
    return new Promise(done => {
      const [h, r] = box(), w = document.createElement('div'); w.className = 'w';
      w.innerHTML = '<div class="b" role="dialog" aria-modal="true" aria-labelledby="t"><h2 id="t"></h2><p></p><button class="m" data-v="cloud">Взять из аккаунта</button><button data-v="local">Оставить с этого устройства</button></div>';
      w.querySelector('h2').textContent = `«${g.title}»: какой прогресс оставить?`;
      w.querySelector('p').textContent = `В аккаунте уже есть прогресс, сохранённый ${new Date(at).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}. На этом устройстве он другой. Второй сотрётся.`;
      w.querySelectorAll('button').forEach(b => { b.onclick = () => { h.remove(); done(b.dataset.v); }; });
      r.append(w); w.querySelector('button').focus();
    });
  }
  function toast(text) { const [h, r] = box(), t = document.createElement('div'); t.className = 't'; t.setAttribute('role', 'status'); t.textContent = text; r.append(t); setTimeout(() => h.remove(), 7000); }

  window.SiteAccount = { session, refresh, login, register, setPassword, logout, rpc, pull, pullAll, reset, NICK, setGames: l => { games = l; } };
  // Скрытая игра по прямой ссылке открывается только админу. Это заслонка от случайных гостей, а не защита файлов.
  if (here && here.hidden && !(session() && session().admin)) { document.documentElement.hidden = true; location.replace('../index.html'); return; }
  if (!here || !session()) return;

  // ---- внутри игры ----
  const first = read(here); let ready = false, busy = false, stop = false; // снимок до запуска игры: потом она сама допишет время
  const lost = e => {
    if (e.code === 'login' || e.code === 'banned') { stop = true; toast(e.code === 'banned' ? 'Аккаунт заблокирован. Прогресс остаётся только на этом устройстве.' : 'Нужно войти заново на главной. Пока прогресс сохраняется только на этом устройстве.'); }
  };
  const save = async o => {
    if (!ready || stop || busy && !o) return; const d = read(here), k = meta().games[here.id]; if (k && k.sum === sum(d)) return;
    busy = true;
    try { if (!await push(here, d, undefined, o)) { stop = true; toast('В эту игру зашли с другого устройства. Обнови страницу, чтобы выбрать, какой прогресс оставить.'); } }
    catch (e) { lost(e); } finally { busy = false; }
  };
  const start = async () => {
    try {
      if (await pull(here, first)) { // игра уже запустилась со старым прогрессом: не даём ей его записать и открываем заново
        const free = k => !mine(here, String(k));
        Storage.prototype.setItem = function (k, v) { if (free(k)) rawSet.call(this, k, v); }; Storage.prototype.removeItem = function (k) { if (free(k)) rawDel.call(this, k); };
        stop = true; location.reload(); return;
      }
      ready = true;
    } catch (e) { lost(e); if (!stop) setTimeout(start, 30000); }
  };
  start();
  rpc('ping', { p_game: here.id, p_start: true }).catch(() => {});
  setInterval(() => { if (!document.hidden && session()) rpc('ping', { p_game: here.id, p_start: false }).catch(() => {}); }, 60000);
  setInterval(save, 30000);
  // Слушаем window: к этому моменту сама игра уже успела сохраниться.
  addEventListener('visibilitychange', () => { if (document.hidden) save({ keepalive: true }); });
  addEventListener('pagehide', () => save({ keepalive: true }));
})();
