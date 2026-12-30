// Заказы: какие дома на каком уровне и что открывает следующий уровень.
(function (root) {
  'use strict';
  const HOUSES = typeof module !== 'undefined' ? { pond: require('./houses/pond.js'), garage: require('./houses/garage.js'), rock: require('./houses/rock.js'), owl: require('./houses/owl.js'), keeper: require('./houses/keeper.js'), chef: require('./houses/chef.js'), coach: require('./houses/coach.js'), prepper: require('./houses/prepper.js'), streamer: require('./houses/streamer.js'), clocker: require('./houses/clocker.js'), magician: require('./houses/magician.js'), mansion: require('./houses/mansion.js'), jewel: require('./houses/jewel.js'), tech: require('./houses/tech.js'), museum: require('./houses/museum.js'), office: require('./houses/office.js'), depot: require('./houses/depot.js'), bank: require('./houses/bank.js') } : root.HOUSES, unfold = typeof module !== 'undefined' ? require('./floors.js') : root.unfold, yards = typeof module !== 'undefined' ? require('./yards.js') : root.Yards;
  for (const k in HOUSES) unfold(yards.dress(HOUSES[k]));
  // need: сколько заказов прошлого уровня надо пройти. Пустой список — дома ещё не построены.
  const LEVELS = [{ need: 0, ids: ['pond', 'garage', 'rock'] }, { need: 1, ids: ['keeper', 'owl', 'chef'] }, { need: 2, ids: ['coach', 'prepper', 'streamer'] }, { need: 2, ids: ['clocker', 'magician', 'mansion'] }, { need: 2, ids: ['jewel'] }, { need: 1, ids: ['tech'] }, { need: 1, ids: ['museum'] }, { need: 1, ids: ['office'] }, { need: 1, ids: ['depot'] }, { need: 1, ids: ['bank'] }];
  const passed = (done, i) => LEVELS[i].ids.filter(id => done[id] && done[id].win).length;
  const isOpen = (done, i) => i === 0 || (LEVELS[i].ids.length > 0 && passed(done, i - 1) >= LEVELS[i].need);
  root.ORDERS = { houses: HOUSES, levels: LEVELS, passed, isOpen, ids: LEVELS.flatMap(l => l.ids) };
  if (typeof module !== 'undefined') module.exports = root.ORDERS;
})(typeof window === 'undefined' ? globalThis : window);
