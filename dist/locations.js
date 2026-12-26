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
