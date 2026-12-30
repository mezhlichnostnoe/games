// Тексты кино, достижений, заказов дня и рекламы. Дописываются к общим текстам из locale.js. Порядок: русский, английский.
(function (root) {
  'use strict';
  const W = {
    skip: ['Пропустить', 'Skip'],
    film: {
      intro: [
        ['Три часа ночи. Город спит.', 'Three in the morning. The city sleeps.'],
        ['А у тебя смена только началась.', 'Your shift has just begun.'],
        ['Десять районов. В центре банк, который ещё никто не открыл.', 'Ten districts. And one bank nobody has ever opened.'],
        ['<b>Тихий час</b>Главное правило: никого не разбудить', '<b>Hush Hour</b>One rule: wake nobody up'],
      ],
      city: [
        ['Дома закончились. Дальше Город.', 'No more houses. This is the City.'],
        ['Лазеры, железные ставни и охрана, которая не спит.', 'Lasers, steel shutters and guards who never sleep.'],
        ['<b>Город</b>Здесь каждое дело на пять звёзд', '<b>The City</b>Every job here is a five-star job'],
      ],
      final: [
        ['Самая охраняемая копилка в мире.', 'The best guarded piggy bank in the world.'],
        ['Десять районов, один мешок и ни одного выстрела.', 'Ten districts, one bag and not a single shot.'],
        ['Сообщник доволен. Он всё это время не спал.', 'Your partner approves. He was awake the whole time.'],
        ['<b>Город проснулся</b>и так ничего и не понял', '<b>The city wakes up</b>and never finds out'],
      ],
      bust: [['Ой.', 'Oops.'], ['<b>Попался!</b>Вся добыча ночи осталась у полиции', '<b>Busted!</b>The police keep tonight\u2019s loot']],
      caught: [['<b>Попался!</b>', '<b>Busted!</b>']],
    },
    // Награды: название, условие
    feats: {
      title: ['Награды', 'Awards'], shelf: ['Полка трофеев', 'Trophy shelf'], way: ['Карьера', 'Career'], style: ['Стиль', 'Style'], fun: ['Забавное', 'Just for fun'], secret: ['Секрет', 'Secret'], hidden: ['Условие откроется вместе с наградой', 'You will find out when you do it'], got: ['Награда', 'Award'], many: ['Новые награды: {n}', 'New awards: {n}'], paint: ['Краска «{n}»', '{n} paint'], suit: ['Костюм «{n}»', '{n} costume'], where: ['Трофей лежит здесь: {n}', 'Find it here: {n}'],
      list: {
        first: [['Первая смена', 'Закончи ночь с выполненной целью'], ['First Shift', 'Finish a night with the goal met']],
        five: [['Свой на районе', 'Пройди 5 разных мест'], ['Local Regular', 'Beat 5 different places']],
        homes: [['Гроза пригорода', 'Пройди все 12 домов'], ['Terror of the Suburbs', 'Beat all 12 houses']],
        town: [['Здравствуй, Город', 'Пройди первое дело в Городе'], ['Hello, City', 'Beat your first City job']],
        bank: [['Главная копилка', 'Ограбь банк'], ['The Big Piggy Bank', 'Rob the bank']],
        all: [['Город мой', 'Пройди все 18 мест'], ['The City Is Mine', 'Beat all 18 places']],
        shelf: [['Музей на колёсах', 'Собери все 10 трофеев'], ['Museum on Wheels', 'Collect all 10 trophies']],
        pro: [['Мастер своего дела', 'Прокачай один инструмент до конца'], ['Tool Master', 'Fully upgrade one tool']],
        gear: [['Полный фургон', 'Прокачай до конца все инструменты'], ['Fully Loaded', 'Fully upgrade every tool']],
        rich: [['Первые сто тысяч', 'Заработай всего $100 000'], ['First Hundred Grand', 'Earn $100,000 in total']],
        tycoon: [['Полмиллиона под матрасом', 'Заработай всего $500 000'], ['Half a Million Under the Mattress', 'Earn $500,000 in total']],
        ghost: [['Призрак', 'Пройди место с 5 звёздами, чтобы тебя не заметили и никто не проснулся'], ['Ghost', 'Beat a 5-star place unseen, with nobody woken up']],
        unseen: [['Невидимка', 'Пройди все 12 домов так, чтобы никто не проснулся'], ['Never There', 'Beat all 12 houses with nobody woken up']],
        calm: [['Пацифист', 'Закончи 10 удачных ночей без единого нокаута'], ['Pacifist', 'Win 10 nights without a single knockout']],
        clean: [['Под чистую', 'Вынеси из одного места вообще всё'], ['Spotless', 'Take absolutely everything from one place']],
        close: [['Впритык', 'Уедь с добычей, когда полиции осталось не больше 3 секунд'], ['Too Close', 'Drive off with loot when police are 3 seconds away or less']],
        fast: [['Экспресс', 'Пройди место с 5 звёздами за 4 минуты'], ['Express', 'Beat a 5-star place in 4 minutes']],
        one: [['Одной ходкой', 'Выполни цель, сходив к фургону с добычей один раз'], ['One Trip', 'Meet the goal with a single trip to the van']],
        wish: [['Клиент доволен', 'Привези 10 особых заказов'], ['Happy Client', 'Deliver 10 special orders']],
        beams: [['Сквозь лучи', 'Закончи 5 удачных ночей в Городе, не задев ни одного лазера'], ['Beam Dancer', 'Win 5 City nights without touching a laser']],
        marks: [['Отличник', 'Собери все три отметки в 6 местах'], ['Top Marks', 'Earn all three marks in 6 places']],
        legend: [['Легенда Тихого часа', 'Собери все три отметки во всех 18 местах'], ['Hush Hour Legend', 'Earn all three marks in all 18 places']],
        ko: [['Сладких снов', 'Уложи поспать 20 человек'], ['Sweet Dreams', 'Put 20 people back to sleep']],
        dodge: [['Как в кино', 'Увернись в последний миг 10 раз'], ['Movie Moves', 'Dodge at the last moment 10 times']],
        ear: [['Абсолютный слух', 'Открой на слух 3 сейфа'], ['Perfect Pitch', 'Crack 3 safes by ear']],
        smash: [['Слон в посудной лавке', 'Разбей 5 витрин'], ['Bull in a China Shop', 'Smash 5 showcases']],
        bust: [['С кем не бывает', 'Попадись полиции 10 раз'], ['It Happens', 'Get busted 10 times']],
        cat: [['Мур', 'Погладь кота, который спал в ящике'], ['Purr', 'Pet the cat that was asleep in a crate']],
        purr: [['Кот одобряет', 'Почеши кота на фургоне 10 раз'], ['Cat Approved', 'Scratch the van cat 10 times']],
        three: [['Настоящий тихий час', 'Выйди на дело в три часа ночи по-настоящему'], ['The Real Hush Hour', 'Start a job at a real three in the morning']],
      },
    },
    suits: { night: ['Ночной', 'Night'], runaway: ['Беглец', 'Runaway'], ghost: ['Призрак', 'Ghost'], ninja: ['Ниндзя', 'Ninja'], gala: ['Смокинг', 'Tuxedo'], gold: ['Золотой', 'Golden'] },
    paints: { neon: ['Неон', 'Neon'], royal: ['Бархат', 'Velvet'], chrome: ['Хром', 'Chrome'], melon: ['Арбуз', 'Watermelon'] },
    // Реклама: только по желанию игрока, награда после досмотра
    ads: { twice: ['Удвоить: +{n}', 'Double it: +{n}'], save: ['Спасти часть мешка: +{n}', 'Save part of the bag: +{n}'], twiced: ['Добыча удвоена', 'Loot doubled'], saved: ['Часть мешка спасена', 'Part of the bag is saved'], hint: ['Узнать, где лежит особый заказ', 'Find out where the special order is'], hinted: ['Особый заказ отмечен на плане', 'The special order is marked on the plan'], fail: ['Ролик не досмотрен, награды нет', 'The video was not finished, no reward'], },
    net: ['Дом не загрузился. Проверь интернет и попробуй ещё раз', 'The house did not load. Check your connection and try again'], netAll: ['Игра не загрузилась. Проверь интернет и нажми сюда', 'The game did not load. Check your connection and tap here'],
    legend: { wish: ['Особый заказ', 'Special order'] },
    // Заказы дня: название, что меняется, что говорит вор в начале
    day: {
      title: ['Заказы дня', 'Daily Jobs'], need: ['Откроются после банка', 'Unlock after the bank'], fresh: ['Новые через {n}', 'New ones in {n}'], hours: ['{n} ч', '{n} h'], mins: ['{n} мин', '{n} min'], bonus: ['Премия', 'Bonus'], done: ['Выполнен', 'Done'], burnt: ['Тебя заметили, премия сгорела.', 'You were seen, so no bonus tonight.'], patrol: ['Патруль через', 'Patrol in'], hurry: ['Патруль уже близко!', 'The patrol is close!'],
      m3: ['3 минуты', '3 minutes'], m4: ['4 минуты', '4 minutes'], m5: ['5 минут', '5 minutes'], m6: ['6 минут', '6 minutes'], m7: ['7 минут', '7 minutes'],
      dark: { t: ['Без света', 'Blackout'], d: ['Во всём доме нет света. Камеры и датчики молчат, зато жильцы часто встают и ходят с фонариками', 'No power in the whole house. Cameras and sensors are dead, but people keep getting up with flashlights'], s: ['Света нет. Зато у всех фонарики', 'No lights. But everyone has a flashlight'] },
      guards: { t: ['Двойная охрана', 'Double Guard'], d: ['По залам ходит ещё один охранник. Цель чуть ниже', 'One more guard walks the halls. The goal is a bit lower'], s: ['Охраны сегодня больше', 'More guards than usual tonight'] },
      rush: { t: ['Успей за {n}', 'Beat It in {n}'], d: ['Потом к дому приедет патруль. Уезжай раньше', 'Then a patrol car arrives. Be gone by then'], s: ['Скоро патруль. Надо спешить!', 'A patrol is coming. Better hurry!'] },
      bare: { t: ['Без инструментов', 'Bare Hands'], d: ['Прокачка сегодня осталась дома. Только ты и мешок', 'Your upgrades stay home tonight. Just you and the bag'], s: ['Ну что, как в первый раз', 'Just like the first time'] },
      ears: { t: ['Гулкая ночь', 'Echoing Night'], d: ['Твои шаги и возню слышно дальше обычного', 'Your steps and tinkering carry further than usual'], s: ['Как же тут гулко', 'It really echoes in here'] },
      unseen: { t: ['Как тень', 'Like a Shadow'], d: ['Премию дадут, только если тебя ни разу не заметят', 'You only get the bonus if nobody notices you'], s: ['Сегодня меня никто не видел', 'Nobody saw me tonight'] },
    },
    look: { tools: ['Инструменты', 'Tools'], look: ['Внешний вид', 'Style'], paintT: ['Краска фургона', 'Van paint'], suitT: ['Костюм', 'Costume'], buy: ['Купить {n}', 'Buy {n}'], on: ['Выбрано', 'Selected'], trying: ['Примерка', 'Trying on'], lack: ['Не хватает {n}', '{n} short'], by: ['За награду «{n}»', 'For the {n} award'], tip: ['Нажми на краску или костюм, чтобы примерить', 'Tap a paint or a costume to try it on'] },
  };
  for (const k in W.feats.list) { const [r, e] = W.feats.list[k]; W.feats.list[k] = [[r[0], e[0]], [r[1], e[1]]]; } // из «русское, английское» в пары по строкам
  const lay = (v, i) => (Array.isArray(v) && v.length === 2 && typeof v[0] === 'string' ? v[i] : Array.isArray(v) ? v.map(o => lay(o, i)) : Object.fromEntries(Object.entries(v).map(([k, o]) => [k, lay(o, i)])));
  function add(T) { ['ru', 'en'].forEach((l, i) => { const o = lay(W, i); for (const k in o) T[l][k] = T[l][k] && typeof T[l][k] === 'object' && !Array.isArray(T[l][k]) ? Object.assign(T[l][k], o[k]) : o[k]; }); return T; }
  if (typeof module !== 'undefined') module.exports = add; else add(root.TEXT);
})(typeof window === 'undefined' ? globalThis : window);
