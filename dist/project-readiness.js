// A launch review agenda, not a release gate or certification.
// The note registry supplies context; saved text is never treated as evidence.
import {canEdit} from './project.js';

const pair=(ru,en)=>Object.freeze({ru,en});
const group=(id,question,evidence,decision,ids)=>Object.freeze({id,question,evidence,decision,ids:Object.freeze(ids)});
const agenda=Object.freeze([
 group('demand',
  pair('Есть ли реальная потребность?','Is there a real need?'),
  pair('Найди наблюдения от целевых пользователей, исходные данные эксперимента и условие, при котором гипотеза не подтвердится. Отдели их от догадок.','Find observations from target users, the raw experiment results, and the condition that would disprove your hypothesis. Separate them from guesses.'),
  pair('Если доказательств нет — следующий шаг: проверить одну гипотезу, не расширять продукт.','If evidence is missing, test one hypothesis instead of expanding the product.'),
  ['discovery.problem-vs-solution','discovery.user-interview','discovery.hypothesis-test','launch.signal']),
 group('usable',
  pair('Может ли человек выполнить ключевую задачу?','Can someone complete the key task?'),
  pair('Проверь реальный сценарий от входа до результата, включая ошибки. Сверь с критериями приёмки, границами реализации и результатами независимого ревью.','Walk through the actual flow from entry to outcome, including errors. Check it against acceptance criteria, implementation boundaries and independent review results.'),
  pair('Если сценарий не работает — сузь задачу и исправь критический путь до пилота.','If the flow fails, narrow the scope and fix the critical path before the pilot.'),
  ['design.user-flow','design.prototype','design.acceptance','engineering.architecture','engineering.decomposition','engineering.review']),
 group('safe',
  pair('Что случится при сбое?','What happens when something breaks?'),
  pair('Проверь риски, регрессии и результаты тестов в нужном окружении. Покажи, кто увидит сигнал о сбое, как остановит выпуск и восстановит данные.','Check risks, regressions and test results in the right environment. Show who detects an incident, how they halt a release and how data is recovered.'),
  pair('Не открывай доступ при критическом риске без проверенного способа восстановления.','Do not open access with a critical unresolved risk and no tested recovery path.'),
  ['quality.risk','quality.reproduce','quality.gate','production.environments','production.observability','production.rollback']),
 group('pilot',
  pair('Как принять решение после пилота?','How will you decide after the pilot?'),
  pair('Назови ограниченную аудиторию, условие остановки и способ собрать реальные результаты. После пилота запиши, что подтвердилось, а что ещё неизвестно.','Define the limited audience, a stop condition and a way to collect real results. After the pilot, record what was supported and what remains unknown.'),
  pair('Выбери по фактам: ограниченный пилот, доработка или пауза. Черновики сами по себе не дают оснований для запуска.','Choose from the facts: limited pilot, another iteration, or pause. Drafts alone do not justify release.'),
  ['launch.pilot','launch.retro'])
]);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function projectReadinessState({p,missions,completed}){
 const active=new Set(missions.map(m=>m.id));
 return agenda.map(g=>{
  const materials=g.ids.filter(id=>active.has(id)).map(id=>{
   const saved=Object.hasOwn(p.notes,id)&&typeof p.notes[id]==='string'&&!!p.notes[id].trim();
   return {id,state:saved?'saved':canEdit(p,completed,id)?'available':'locked'};
  });
  // One suggested action per review question. Do not link to locked material.
  const next=materials.find(m=>m.state==='available')??materials.find(m=>m.state==='saved')??null;
  return {id:g.id,materials,next};
 });
}

export function renderProjectReadiness({p,missions,completed,locale}){
 const lang=locale==='en'?'en':'ru',L=(ru,en)=>lang==='ru'?ru:en;
 const rows=projectReadinessState({p,missions,completed});
 return `<details class="project-readiness"><summary>${L('Перед пилотом: разбор с Зои и Зеро','Before your pilot: review with Zoe and Zero')}</summary>
 <p class="muted">${L('Пройди эту проверку на реальном продукте. Даже заполненные черновики не подтверждают готовность.','Run this review against your real product. Even completed drafts do not establish readiness.')}</p>
 <ol class="readiness-agenda">${rows.map(row=>{
  const g=agenda.find(g=>g.id===row.id);
  const mission=missions.find(m=>m.id===row.next?.id);
  const label=row.next?.state==='available'?L('Заполнить черновик','Write draft'):L('Пересмотреть черновик','Review draft');
  return `<li class="readiness-check"><h3>${esc(g.question[lang])}</h3>
   <p>${esc(g.evidence[lang])}</p><p><strong>${L('Зеро:','Zero:')}</strong> ${esc(g.decision[lang])}</p>
   ${mission?`<div class="readiness-materials"><button type="button" class="textbtn readiness-material" data-action="projectEdit" data-value="${esc(mission.id)}">${esc(label)} · ${esc(mission[lang].card)}</button></div>`:''}
  </li>`;
 }).join('')}</ol>
 <p class="muted">${L('Это подсказки для разговора с командой, а не автоматическая оценка продукта.','These are prompts for discussion with your team, not an automatic product assessment.')}</p>
 </details>`;
}
