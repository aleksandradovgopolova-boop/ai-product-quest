// Stable IDs are never translated. All visible location names live here.
export const locations=[
 {id:'hub',x:17,y:72,icon:'⌂',ru:'Штаб',en:'Hub'},
 {id:'garden',x:19,y:43,icon:'✿',ru:'Сад исследований',en:'Discovery Garden'},
 {id:'design',x:18,y:17,icon:'✧',ru:'Дизайн-студия',en:'Design Studio'},
 {id:'engineering',x:52,y:16,icon:'⚙',ru:'Инженерная лаборатория',en:'Engineering Lab'},
 {id:'quality',x:85,y:16,icon:'◎',ru:'Станция качества',en:'Quality Station'},
 {id:'production',x:83,y:41,icon:'ϟ',ru:'Станция эксплуатации',en:'Production Station'},
 {id:'launch',x:82,y:67,icon:'◈',ru:'Порт запуска',en:'Launch Port'}
];
export const locationName=(id,locale)=>locations.find(l=>l.id===id)?.[locale];
