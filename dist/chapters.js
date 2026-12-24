export const chapters=[
 {id:'garden',prefix:'discovery.',ru:{title:'Discovery Garden',complete:'Сад восстановлен',description:'От проблемы до проверяемой гипотезы.'},en:{title:'Discovery Garden',complete:'Garden restored',description:'From problem to a testable hypothesis.'}},
 {id:'design',prefix:'design.',ru:{title:'Дизайн-студия',complete:'Студия открыта',description:'От пользовательского маршрута до спецификации.'},en:{title:'Design Studio',complete:'Studio opened',description:'From user journey to an actionable specification.'}}
];
export const chapterFor=m=>chapters.find(c=>m?.id.startsWith(c.prefix));
export const chapterMissions=(missions,c)=>missions.filter(m=>m.id.startsWith(c.prefix));
export const chapterStatus=(missions,s,id)=>{
 const c=chapters.find(c=>c.id===id);if(!c)return id==='hub'?'done':'locked';
 const group=chapterMissions(missions,c);
 if(group.every(m=>s.completedIds.includes(m.id)))return 'done';
 return chapters.slice(0,chapters.indexOf(c)).every(prev=>chapterMissions(missions,prev).every(m=>s.completedIds.includes(m.id)))?'open':'locked';
};
export const activeChapter=(missions,s)=>chapters.find(c=>chapterStatus(missions,s,c.id)==='open')??chapters.at(-1);
