import {locationName} from './locations.js';
const chapter=(id,prefix,ru,en)=>({id,prefix,ru:{title:locationName(id,'ru'),...ru},en:{title:locationName(id,'en'),...en}});
export const chapters=[
 chapter('garden','discovery.',{complete:'Оранжерея ожила',description:'От проблемы до проверяемой гипотезы.'},{complete:'The greenhouse is back',description:'From problem to a testable hypothesis.'}),
 chapter('design','design.',{complete:'Студия в деле',description:'От пользовательского маршрута до спецификации.'},{complete:'Studio ready',description:'From user journey to an actionable specification.'}),
 chapter('engineering','engineering.',{complete:'Мастерская в деле',description:'От архитектуры до проверенного изменения в коде.'},{complete:'Workshop online',description:'From architecture to a verified code change.'}),
 chapter('quality','quality.',{complete:'Обсерватория в деле',description:'От рисков до проверяемого решения о поставке.'},{complete:'Observatory online',description:'From risks to an evidence-based delivery decision.'}),
 chapter('production','production.',{complete:'Энергоблок в деле',description:'От безопасной поставки до восстановления.'},{complete:'Powerhouse online',description:'From safe deployment to recovery.'}),
 chapter('launch','launch.',{complete:'Причал открыт',description:'От пилота к следующему улучшению.'},{complete:'The Dock is open',description:'From pilot launch to the next improvement.'})
];
export const chapterFor=m=>chapters.find(c=>m?.id.startsWith(c.prefix));
export const chapterMissions=(missions,c)=>missions.filter(m=>m.id.startsWith(c.prefix));
export const chapterStatus=(missions,s,id)=>{
 const c=chapters.find(c=>c.id===id);if(!c)return id==='hub'?'done':id==='market'?'open':'locked';
 const group=chapterMissions(missions,c);
 if(group.length&&group.every(m=>s.completedIds.includes(m.id)))return 'done';
 return chapters.slice(0,chapters.indexOf(c)).every(prev=>chapterMissions(missions,prev).every(m=>s.completedIds.includes(m.id)))?'open':'locked';
};
export const activeChapter=(missions,s)=>chapters.find(c=>chapterStatus(missions,s,c.id)==='open')??chapters.at(-1);
