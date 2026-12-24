'use strict';
const TEXT = {
  ru: {
    title: 'Киберклуб с нуля', shift: 'Смена', stream: 'СТРИМ!', live: 'В ЭФИРЕ', hype: 'Хайп', lvl: 'УР.',
    'goal.serve': 'Обслужи гостей', 'goal.stream': 'Проведи стрим', 'goal.fix': 'Помоги гостям', 'goal.earn': 'Заработай',
    rooms: ['Подвал', 'Игровой зал', 'VIP-зал', 'Сцена', 'Киберарена'], perMin: '/мин',
    pc: 'Новый ПК', up: 'Апгрейд ПК', shoes: 'Кеды', tips: 'Обаяние', sofa: 'Диван', neon: 'Неон', ac: 'Кондей', admin: 'Админ', tech: 'Техник', bar: 'Бар', room: 'Новый зал', studio: ['Стрим-ПК', 'Микрофон', 'Камера'],
    'pc.d': 'Ещё одно место', 'up.d': 'Гости платят больше', 'shoes.d': 'Бегаешь быстрее', 'tips.d': 'Чаевые больше', 'sofa.d': 'Гости дольше ждут', 'neon.d': 'Больше хайпа и гостей', 'ac.d': 'Меньше поломок', 'admin.d': 'Сам сажает гостей', 'tech.d': 'Сам чинит и будит', 'bar.d': 'Носит напитки, +15%', 'room.d': 'Гости платят в разы больше', 'studio.d': ['Сам собирает донаты', 'Донаты больше на 50%', 'Стрим дольше на 15 с'], 'studio.got': ['Тоха больше не стримит с телефона! Донаты теперь собираются сами', 'Звук как в студии! Донаты больше на 50%', 'Картинка огонь! Стрим длится на 15 секунд дольше'],
    done: 'Готово!', over: 'Смена закрыта!', earned: 'Выручка', served: 'Обслужено', lost: 'Ушли злыми', helped: 'Помощь гостям', goalDone: 'Цель выполнена', goalMiss: 'Цель не выполнена', next: 'Следующая смена', starsLeft: 'До нового зала', double: 'Удвоить выручку', close: 'Закрыть',
    tut0: 'Гость пришёл! Нажми на него', tut0b: 'Отлично! Ждём, пока доиграет', tut1: 'Забирай деньги!', tut2: 'Купи второй компьютер', tut3: 'Собери его: нажми 3 раза', tut4: 'Сажай гостей и собирай деньги', tut4b: 'Игра зависла! Нажми на компьютер', tut5: 'Радуй гостей — копи хайп для стрима',
    full: 'Все места заняты', poor: 'Не хватает монет', needStars: 'Нужно звёзд: ', goalFloat: 'Цель!', club: 'КЛУБ', hypeFull: 'Хайп на максимуме! Запускай стрим',
    'new.loud': 'Крикун! Из-за него всё виснет — чини быстрее', 'new.sleep': 'Соня засыпает прямо за игрой. Буди его!', 'new.pro': 'Киберспортсмен! Ему нужен ПК от 2 уровня', 'new.cheat': 'Читер! Выгони — будет хайп. Оставишь — заплатит вдвое, но хайп упадёт', 'new.rich': 'Мажор платит много, но ждать не любит. Нужен ПК от 3 уровня', 'new.star': 'Знаменитость! Посади её скорее — хайп взлетит',
    mom: 'Мама пришла! Уговори её подождать', kicked: 'Читер выгнан!', cheated: 'Читер всех обыграл…', boosted: 'Мастер всё починил! 60 секунд скорости',
    adminHired: 'Админ сажает гостей сам. Теперь можно открыть новый зал!', roomOpen: 'Новый зал открыт!', roomNote: 'Старый зал теперь работает сам и приносит доход', noAdmin: 'Без админа зал не приносит доход, пока тебя в нём нет',
    streamer: 'Тоха Лаг', helloStream: 'Всем привет! Мы в эфире!', streamAd: 'Стрим сейчас', boostAd: 'Вызвать мастера',
    offline: 'С возвращением!', offlineText: 'Пока тебя не было, админы заработали', take: 'Забрать', double2: 'Забрать ×2',
    day: 'Задания дня', dayGift: 'Подарок за вход', dayN: 'День', claim: 'Забрать', questReady: 'Задание выполнено! Забери награду',
    'q.serve': 'Обслужи гостей', 'q.stream': 'Проведи стримы', 'q.fix': 'Помоги гостям', 'q.gift': 'Поймай донаты', 'q.up': 'Улучши ПК', 'q.goal': 'Выполни цели смен',
    album: 'Постоянные гости', albumText: 'Рады им — приходят снова. Награды за 1, 5 и 15 визитов', met: 'Новый постоянный гость', friend: 'стал другом клуба', legend: 'теперь легенда клуба',
    cup: 'Турнир', cupText: 'Нажимай, когда ползунок в зелёной зоне. Победи в двух раундах из трёх!', cupTip: 'Чем мощнее ПК, тем шире зона', cupStart: 'Начать', cupHit: 'ЖМИ!', round: 'Раунд', win: 'Победа!', lose: 'Почти получилось!', cupWait: 'Турнир снова откроется на следующих сменах', versus: 'Соперник',
    teams: ['Кривые Мышки', 'Лаги и Точка', 'Сонные Танки', 'Борщ Гейминг', 'Пять Минуток', 'Кибер Бабушки'],
    chat: ['ААА ЛУЧШИЙ КЛУБ', 'где это место??', 'лови донат!', 'я уже бегу к вам', 'комп огонь', 'передай привет маме', 'лагает у меня или у всех?', 'Тоха, не лагай', 'хочу так же', 'ставь неон!', 'сколько стоит час?', 'ору', '+++', 'админ красавчик', 'можно с собакой?'],
    regs: [['Тимка', 'Мам, ещё одну катку!'], ['Лёха Рюкзак', 'Уроки сделал. Почти'], ['Ника', 'Сегодня точно затащу'], ['Близнец Бо', 'Это был мой брат'], ['Гром', 'Это лаги, а не я!'], ['Кузя', 'Кто трогал мою мышку?!'], ['Соня Ночная', 'Я не сплю, я думаю'], ['Пельмень', 'Разбудите к обеду'],
      ['Клик', 'Триста нажатий в минуту'], ['Айрис', 'Разминка окончена'], ['Хитрый Жук', 'Это просто скилл'], ['Мистер Аим', 'Стены? Какие стены?'], ['Марк Золотой', 'Сдачи не надо'], ['Леди Кэш', 'Мне два часа и лимонад'], ['Лина Лайк', 'Снимаем, улыбаемся!'], ['Дед Подкаст', 'В моё время был модем']],
  },
  en: {
    title: 'Cyber Club Tycoon', shift: 'Shift', stream: 'STREAM!', live: 'LIVE', hype: 'Hype', lvl: 'LVL',
    'goal.serve': 'Serve guests', 'goal.stream': 'Run a stream', 'goal.fix': 'Help guests', 'goal.earn': 'Earn',
    rooms: ['Basement', 'Game Hall', 'VIP Room', 'The Stage', 'Cyber Arena'], perMin: '/min',
    pc: 'New PC', up: 'Upgrade PC', shoes: 'Sneakers', tips: 'Charm', sofa: 'Sofa', neon: 'Neon', ac: 'Cooling', admin: 'Admin', tech: 'Tech', bar: 'Bar', room: 'New room', studio: ['Stream PC', 'Mic', 'Camera'],
    'pc.d': 'One more seat', 'up.d': 'Guests pay more', 'shoes.d': 'Run faster', 'tips.d': 'Bigger tips', 'sofa.d': 'Guests wait longer', 'neon.d': 'More hype and guests', 'ac.d': 'Fewer breakdowns', 'admin.d': 'Seats guests for you', 'tech.d': 'Fixes and wakes up', 'bar.d': 'Serves drinks, +15%', 'room.d': 'Guests pay much more', 'studio.d': ['Collects donations', 'Donations +50%', 'Streams last +15 s'], 'studio.got': ['No more phone streams! Donations now collect themselves', 'Studio sound! Donations are 50% bigger', 'Crisp picture! Streams last 15 seconds longer'],
    done: 'Done!', over: 'Shift complete!', earned: 'Earned', served: 'Served', lost: 'Left angry', helped: 'Guests helped', goalDone: 'Goal reached', goalMiss: 'Goal missed', next: 'Next shift', starsLeft: 'To the next room', double: 'Double the earnings', close: 'Close',
    tut0: 'A guest is here! Tap them', tut0b: 'Great! Let them finish the game', tut1: 'Grab the money!', tut2: 'Buy a second PC', tut3: 'Build it: tap 3 times', tut4: 'Seat guests and collect money', tut4b: 'The game froze! Tap the PC', tut5: 'Keep guests happy to build up hype',
    full: 'All seats are taken', poor: 'Not enough coins', needStars: 'Stars needed: ', goalFloat: 'Goal!', club: 'CLUB', hypeFull: 'Hype is maxed! Start the stream',
    'new.loud': 'A screamer! PCs freeze around them, so fix fast', 'new.sleep': 'This one dozes off mid-game. Wake them up!', 'new.pro': 'A pro player! They need a level 2 PC or better', 'new.cheat': 'A cheater! Kick them out for hype, or let them pay double and lose hype', 'new.rich': 'A big spender who hates waiting. Needs a level 3 PC', 'new.star': 'A celebrity! Seat them fast and hype will soar',
    mom: 'Mom is here! Talk her into waiting', kicked: 'Cheater kicked out!', cheated: 'The cheater beat everyone…', boosted: 'All fixed! 60 seconds of speed',
    adminHired: 'The admin seats guests now. You can open a new room!', roomOpen: 'New room open!', roomNote: 'The old room now runs itself and earns money', noAdmin: 'Without an admin this room earns nothing while you are away',
    streamer: 'Laggy Tom', helloStream: 'Hi chat! We are live!', streamAd: 'Stream now', boostAd: 'Call a technician',
    offline: 'Welcome back!', offlineText: 'While you were away, your admins earned', take: 'Collect', double2: 'Collect ×2',
    day: 'Daily tasks', dayGift: 'Login gift', dayN: 'Day', claim: 'Claim', questReady: 'Task complete! Claim your reward',
    'q.serve': 'Serve guests', 'q.stream': 'Run streams', 'q.fix': 'Help guests', 'q.gift': 'Catch donations', 'q.up': 'Upgrade PCs', 'q.goal': 'Reach shift goals',
    album: 'Regulars', albumText: 'Treat them well and they return. Rewards at 1, 5 and 15 visits', met: 'New regular', friend: 'is now a friend of the club', legend: 'is now a club legend',
    cup: 'Tournament', cupText: 'Tap when the marker is in the green zone. Win two rounds out of three!', cupTip: 'Better PCs make the zone wider', cupStart: 'Start', cupHit: 'TAP!', round: 'Round', win: 'Victory!', lose: 'So close!', cupWait: 'The next tournament opens in a shift or two', versus: 'Rivals',
    teams: ['Crooked Mice', 'Lag Lords', 'Sleepy Tanks', 'Soup Gaming', 'Five More Minutes', 'Cyber Grannies'],
    chat: ['BEST CLUB EVER', 'where is this place??', 'take my coins!', 'on my way!', 'that PC is fire', 'say hi to my mom', 'is it lagging for you too?', 'Tom, stop lagging', 'I want one', 'get more neon!', 'how much per hour?', 'LOL', '+++', 'the admin is a legend', 'can I bring my dog?'],
    regs: [['Timmy', 'Mom, one more round!'], ['Backpack Leo', 'Homework is done. Almost'], ['Nika', 'Today I carry the team'], ['Bo the Twin', 'That was my brother'], ['Thunder', 'It was lag, not me!'], ['Gus', 'Who touched my mouse?!'], ['Night Owl', 'Not sleeping, just thinking'], ['Dumpling', 'Wake me up for lunch'],
      ['Click', 'Three hundred taps a minute'], ['Iris', 'Warm-up is over'], ['Sly Beetle', 'It is pure skill'], ['Mister Aim', 'Walls? What walls?'], ['Golden Mark', 'Keep the change'], ['Lady Cash', 'Two hours and a lemonade'], ['Lina Like', 'We are filming, smile!'], ['Grandpa Podcast', 'We had dial-up back then']],
  },
};
let lang = 'en';
const t = key => TEXT[lang][key] ?? key;
function setLang(code) { lang = ['ru', 'be', 'kk', 'uk', 'uz'].includes(String(code).slice(0, 2)) ? 'ru' : 'en'; document.documentElement.lang = lang; document.title = t('title'); }
// 950 → 950, 12 345 → 12.3K
function short(n) {
  n = Math.floor(n); if (n < 10000) return String(n);
  for (const [v, s] of [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']]) if (n >= v) { const k = n / v; return (k >= 100 ? Math.floor(k) : Math.floor(k * 10) / 10) + s; }
}
