// Stable IDs are never translated. Names are places in the story; phase is the learning purpose.
export const locations=[
 {id:'hub',x:17,y:72,icon:'⌂',ru:'База',en:'The Base',phase:{ru:'Команда и роли',en:'Team and roles'}},
 {id:'garden',x:19,y:43,icon:'✿',ru:'Оранжерея',en:'Greenhouse',phase:{ru:'Исследование продукта',en:'Product discovery'}},
 {id:'design',x:18,y:17,icon:'✧',ru:'Студия',en:'Studio',phase:{ru:'Проектирование',en:'Product design'}},
 {id:'engineering',x:52,y:16,icon:'⚙',ru:'Мастерская',en:'Workshop',phase:{ru:'Разработка',en:'Engineering'}},
 {id:'quality',x:85,y:16,icon:'◎',ru:'Обсерватория',en:'Observatory',phase:{ru:'Тестирование и качество',en:'Testing and quality'}},
 {id:'production',x:83,y:41,icon:'ϟ',ru:'Энергоблок',en:'Powerhouse',phase:{ru:'Эксплуатация продукта',en:'Production and operations'}},
 {id:'market',x:44,y:49,icon:'▤',ru:'Рынок',en:'Market',phase:{ru:'Рынки и продукты',en:'Markets and products'}},
 {id:'launch',x:82,y:67,icon:'◈',ru:'Причал',en:'The Dock',phase:{ru:'Запуск и развитие',en:'Launch and growth'}}
];
export const locationName=(id,locale)=>locations.find(l=>l.id===id)?.[locale];

// Each landmark promises a concrete story action, not another course label.
export const locationBriefs=Object.freeze({
 hub:{ru:'Здесь собираем команду, спорим о плане и решаем, что поручить агентам. А ещё можно просто поболтать с Зеро.',en:'We assemble the team, debate the plan and decide what agents can do. Or just hang out with Zero.'},
 garden:{ru:'Заказы исчезают на полпути. В оранжерее ищем следы, разговариваем с покупателями и проверяем версии.',en:'Orders disappear halfway through checkout. At the greenhouse, follow the clues, talk to shoppers and test theories.'},
 design:{ru:'Когда появится обоснованная версия причины, здесь соберём новый путь заказа. Сначала черновик — пусть покупатель сам его проверит.',en:'Once we have a plausible cause, we’ll draft a better checkout here and let a shopper try it.'},
 engineering:{ru:'В мастерской ждут репозиторий и агенты. Дадим им понятные задачи, соберём решение и проверим изменения.',en:'The repository and agents are waiting at the workshop. Set boundaries, build the solution and inspect the changes.'},
 quality:{ru:'В обсерватории будем искать сбои, даже если всё выглядит готовым. Зеро уже подозревает один неприятный баг.',en:'At the observatory we’ll hunt for failures, even when everything looks finished. Zero already suspects a nasty bug.'},
 production:{ru:'Энергоблок отвечает за то, чтобы версия пережила встречу с реальностью. Нужны наблюдение и путь назад при сбое.',en:'The powerhouse is where our version meets reality. We need monitoring and a way back if things go wrong.'},
 launch:{ru:'На причале устроим учебный пилот: первые заказы, честные результаты и решение, что улучшить дальше.',en:'At the dock we’ll run a simulated pilot: first orders, honest results and a decision about what to improve next.'},
 market:{ru:'На рынке посмотрим, кому нужен продукт, кто за него платит и какие варианты бизнеса есть у команды.',en:'At the market we’ll explore who needs the product, who pays and which business models are possible.'}
});
