// Заказы: какие дома на каком уровне и что открывает следующий уровень.
(function (root) {
  'use strict';
  const HOUSES = typeof module !== 'undefined' ? { pond: require('./houses/pond.js'), garage: require('./houses/garage.js'), rock: require('./houses/rock.js'), owl: require('./houses/owl.js'), keeper: require('./houses/keeper.js'), chef: require('./houses/chef.js'), coach: require('./houses/coach.js'), prepper: require('./houses/prepper.js'), streamer: require('./houses/streamer.js'), clocker: require('./houses/clocker.js'), magician: require('./houses/magician.js'), mansion: require('./houses/mansion.js') } : root.HOUSES, unfold = typeof module !== 'undefined' ? require('./floors.js') : root.unfold;
  for (const k in HOUSES) unfold(HOUSES[k]);
  // need: сколько заказов прошлого уровня надо пройти. Пустой список — дома ещё не построены.
  const LEVELS = [{ need: 0, ids: ['pond', 'garage', 'rock'] }, { need: 1, ids: ['keeper', 'owl', 'chef'] }, { need: 2, ids: ['coach', 'prepper', 'streamer'] }, { need: 2, ids: ['clocker', 'magician', 'mansion'] }];
  const passed = (done, i) => LEVELS[i].ids.filter(id => done[id] && done[id].win).length;
  const isOpen = (done, i) => i === 0 || (LEVELS[i].ids.length > 0 && passed(done, i - 1) >= LEVELS[i].need);
  root.ORDERS = { houses: HOUSES, levels: LEVELS, passed, isOpen, ids: LEVELS.flatMap(l => l.ids) };
  if (typeof module !== 'undefined') module.exports = root.ORDERS;
})(typeof window === 'undefined' ? globalThis : window);
