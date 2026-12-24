'use strict';
/* Связь с площадкой. Сборка добавит yandex.js или gamepush.js, который заполнит provider:
   connect() → Promise                    вход, язык, сохранения
   language, ready(), playing(on)         состояние игры для площадки
   showAd(kind, {opened, earned})         kind: 'rewarded' | 'fullscreen' | 'preloader'; Promise завершается при закрытии ролика
   rewarded, fullscreen, preloader        можно ли сейчас предлагать рекламу
   load(), write(save), score(n)          облако и таблица рекордов
   hold(on), sound()                      игра подставляет сюда свою паузу; muted — звук выключен площадкой, mute(off) — игрок нажал кнопку звука
   Без площадки provider = null: игра работает локально и рекламу не предлагает. */
let provider = null;
const Ads = {
  open: false, last: -1e9, onChange() {},
  can(kind) { return !!(provider && provider[kind] && !this.open); },
  // grant вызывается ровно один раз и только после подтверждения площадки.
  show(kind, grant) {
    if (!this.can(kind)) return Promise.resolve(false);
    this.open = true; this.onChange();
    return new Promise(resolve => {
      let ended = false, earned = false, given = false, timer = 0;
      const give = () => { if (earned && !given) { given = true; if (grant) grant(); } };
      const end = () => { if (ended) return; ended = true; clearTimeout(timer); this.open = false; this.last = performance.now(); this.onChange(); give(); resolve(earned); };
      timer = setTimeout(end, 12000); // ролик так и не открылся — игра не должна зависнуть
      const hooks = {
        opened: () => { clearTimeout(timer); if (ended) { this.open = true; this.onChange(); return; } timer = setTimeout(end, kind === 'preloader' ? 45000 : 120000); },
        earned: () => { earned = true; if (ended) give(); },
      };
      let job; try { job = provider.showAd(kind, hooks); } catch { job = null; }
      Promise.resolve(job).catch(() => {}).then(() => { if (ended && this.open) { this.open = false; this.last = performance.now(); this.onChange(); } end(); });
    });
  },
};
function notify(fn) { try { const r = provider && fn(provider); if (r && r.catch) r.catch(() => {}); } catch { /* сбой площадки не должен ломать игру */ } }
