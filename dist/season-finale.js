// A read-only finale for the current campaign, never a product release verdict.
export function renderSeasonFinale({missions,state,project,locale=state?.locale}={}){
 const ids=Array.isArray(missions)?missions.map(m=>m?.id):[];
 const completed=new Set(Array.isArray(state?.completedIds)?state.completedIds:[]);
 if(!ids.length||ids.some(id=>typeof id!=='string'||!id||!completed.has(id)))return '';
 const activeIds=[...new Set(ids)];
 const notes=project?.notes??{};
 const saved=activeIds.filter(id=>Object.hasOwn(notes,id)&&typeof notes[id]==='string'&&notes[id].trim()).length;
 const total=activeIds.length;
 const recalled=new Set(Array.isArray(state?.masteredIds)?state.masteredIds:[]);
 const mastered=activeIds.filter(id=>recalled.has(id)).length;
 const en=locale==='en',L=(ru,english)=>en?english:ru;
 const next=saved===total
  ?L('Все черновики собраны. Теперь выбери одну гипотезу для проверки в реальном продукте.','All your drafts are collected. Now pick one hypothesis to validate in your real product.')
  :saved===0
   ?L('Начни со своего первого черновика. Всё остальное можно собрать постепенно.','Start with your first draft. You can build the rest a little at a time.')
   :L('Вернись к своим черновикам и выбери, что стоит проверить или дополнить следующим.','Revisit your drafts and choose what to validate or expand next.');
 return `<section class="chapter-transition season-finale" data-chapter="launch" aria-labelledby="season-finale-title">
 <h2 id="season-finale-title">${L('Маршрут пройден!','Your journey is complete!')}</h2>
 <div class="chapter-transition-lines">
   <p class="chapter-transition-line zoe"><b>${L('Зои','Zoe')}</b><span>${L('Смотри, сколько всего мы сделали вместе! Теперь попробуй этот маршрут на своём продукте. Я в тебя верю.','Look how far we’ve come together! Now try this journey with your own product. I believe in you.')}</span></p>
   <p class="chapter-transition-line zero"><b>${L('Зеро','Zero')}</b><span>${L('Фейерверк я заменил пиццей. А вот твои следующие эксперименты — строго по фактам!','I swapped the fireworks for pizza. But your next experiments? Evidence only!')}</span></p>
 </div>
 <p class="season-finale-progress"><strong>${total}/${total}</strong> ${L('миссий пройдено','missions completed')} · <strong>${saved}/${total}</strong> ${L('черновиков сохранено','drafts saved')} · <strong>${mastered}/${total}</strong> ${L('навыков повторено','skills recalled')}</p>
 <p class="muted season-finale-next">${next}</p>
 <button type="button" class="primary" data-action="finaleProject">${L('Продолжить свой проект','Continue my project')}</button>
 ${mastered<total?`<button type="button" class="textbtn" data-action="practice">${L('Повторить навыки','Review skills')}</button>`:''}
 <button type="button" class="secondary" data-action="chapterContinue">${L('На карту','Back to map')}</button>
 </section>`;
}
