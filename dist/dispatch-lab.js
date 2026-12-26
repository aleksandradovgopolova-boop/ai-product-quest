// Optional, original scheduling exercise. A fictional four-task change with
// real dependencies, no AI execution, release, XP or saved-state changes.
const pair=(ru,en)=>Object.freeze({ru,en});
const task=(id,title,body)=>Object.freeze({id,title,body});
const tasks=Object.freeze([
 task('review',pair('Независимое ревью','Independent review'),pair(
  'Проверяющий, не автор UI, запускает тесты и сравнивает результат с контрактом.',
  'A reviewer other than the UI author runs the tests and compares the result with the contract.')),
 task('fixtures',pair('Подготовить проверки','Prepare test cases'),pair(
  'Отдельный агент готовит случаи: адрес есть, адреса нет, итог не изменился.',
  'A separate agent prepares cases: address known, address missing, total unchanged.')),
 task('contract',pair('Согласовать контракт','Agree the contract'),pair(
  'Зафиксировать: показываем известную цену; без адреса не выдаём неизвестную цену за ноль. Расчёт прежний.',
  'Agree: show the known fee; without an address, don’t present an unknown fee as zero. Keep the existing calculation.')),
 task('ui',pair('Сделать UI корзины','Build the cart UI'),pair(
  'Показать уже рассчитанную стоимость доставки раньше, не меняя каталог и ценообразование.',
  'Show the already calculated delivery fee earlier, leaving the catalog and pricing unchanged.'))
]);
const slots=Object.freeze([
 Object.freeze({id:'start',label:pair('Сначала · общий вход','First · shared input')}),
 Object.freeze({id:'lane-a',label:pair('Агент A','Agent A')}),
 Object.freeze({id:'lane-b',label:pair('Агент B','Agent B')}),
 Object.freeze({id:'gate',label:pair('После обоих · проверяющий','After both · reviewer')})
]);
const ids=tasks.map(t=>t.id),slotIds=slots.map(s=>s.id);
const lookup=id=>tasks.find(t=>t.id===id);
const plain=x=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
const own=(obj,key)=>Object.hasOwn(obj,key);
export const initialDispatchLab=()=>({
 selected:null,slots:Object.fromEntries(slotIds.map(id=>[id,null])),checked:false
});
function validState(s){
 if(!plain(s)||!plain(s.slots)||typeof s.checked!=='boolean'||(s.selected!==null&&!ids.includes(s.selected)))return false;
 const entries=Object.keys(s.slots);
 if(entries.length!==slotIds.length||!slotIds.every(id=>own(s.slots,id)))return false;
 const assigned=slotIds.map(id=>s.slots[id]).filter(id=>id!==null);
 if(!assigned.every(id=>ids.includes(id))||new Set(assigned).size!==assigned.length)return false;
 return !s.checked||assigned.length===slotIds.length;
}
export function selectDispatchTask(state,id){
 if(!validState(state)||!ids.includes(id))return state;
 return {...state,selected:state.selected===id?null:id};
}
export function placeDispatchTask(state,slot){
 if(!validState(state)||!slotIds.includes(slot)||state.selected===null)return state;
 const source=slotIds.find(id=>state.slots[id]===state.selected);
 if(source===slot)return {...state,selected:null};
 // Selecting an occupied card and placing it swaps positions; an unplaced
 // card replaces an occupied one, which becomes available again.
 const next={...state.slots};
 if(source!==undefined)next[source]=next[slot];
 next[slot]=state.selected;
 return {...state,slots:next,selected:null,checked:false};
}
export function evaluateDispatch(state){
 if(!validState(state))return {complete:false,valid:false,issues:['invalid']};
 const {slots:s}=state;
 if(!slotIds.every(slot=>s[slot]!==null))return {complete:false,valid:false,issues:['incomplete']};
 const issues=[];
 if(s.start!=='contract')issues.push('contract-first');
 if(![s['lane-a'],s['lane-b']].includes('ui')||![s['lane-a'],s['lane-b']].includes('fixtures'))issues.push('parallel');
 if(s.gate!=='review')issues.push('review-last');
 return {complete:true,valid:issues.length===0,issues};
}
export function checkDispatchSchedule(state){
 if(!validState(state)||!evaluateDispatch(state).complete)return state;
 return {...state,selected:null,checked:true};
}
const issueCopy=Object.freeze({
 'contract-first':pair(
  'Сначала нужен согласованный контракт: иначе UI и проверки могут опираться на разные ожидания.',
  'Agree the contract first: otherwise the UI and test cases may rely on different expectations.'),
 'parallel':pair(
  'UI и подготовка проверок не зависят друг от друга, когда контракт согласован. Их можно поручить разным агентам одновременно.',
  'Once the contract is agreed, UI work and test preparation do not depend on each other. Separate agents can work on them at the same time.'),
 'review-last':pair(
  'Проверяющий должен видеть готовый UI и подготовленные тесты. Не поручай ему приёмку до их завершения.',
  'The reviewer needs both the finished UI and prepared tests. Do not ask for acceptance before they are ready.')
});
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function renderDispatchLab({locale='ru',state=initialDispatchLab()}={}){
 const lang=locale==='en'?'en':'ru',L=(ru,en)=>lang==='ru'?ru:en;
 const s=validState(state)?state:initialDispatchLab(),result=evaluateDispatch(s);
 const slotFor=id=>slotIds.find(slot=>s.slots[slot]===id),slotInfo=id=>slots.find(slot=>slot.id===id);
 const taskButtons=tasks.map(t=>{
  const placed=slotFor(t.id);
  return `<button type="button" class="secondary scope-option dispatch-task" data-action="dispatchSelect" data-value="${t.id}" aria-pressed="${s.selected===t.id}"><b>${esc(t.title[lang])}</b><span>${esc(t.body[lang])}</span>${placed?`<small>${L('В плане:','In plan:')} ${esc(slotInfo(placed).label[lang])}</small>`:''}</button>`
 }).join('');
 const slotButton=id=>{
  const slot=slotInfo(id),placed=lookup(s.slots[id]);
  return `<button type="button" class="secondary dispatch-slot" data-action="dispatchPlace" data-value="${id}" ${s.selected?'':'disabled'}><small>${esc(slot.label[lang])}</small><b>${placed?esc(placed.title[lang]):L('Свободный слот','Empty slot')}</b></button>`
 };
 const selected=lookup(s.selected);
 return `<section class="scope-lab plan-game dispatch-lab" aria-labelledby="dispatch-title">
 <div class="scope-lab-intro"><p class="eyebrow">${L('Практика · Delivery','Practice · Delivery')}</p><h3 id="dispatch-title">${L('Диспетчер задач','Task dispatcher')}</h3><p>${L('В учебной оранжерее покупатель видит доставку слишком поздно. Распредели задачи между агентами так, чтобы они работали параллельно, когда это возможно, и не проверяли незавершённый результат.','In our fictional greenhouse, shoppers see delivery fees too late. Schedule agent tasks in parallel where possible without reviewing unfinished work.')}</p></div>
 <p class="muted" id="dispatch-instructions">${L('Выбери карточку, затем слот. Чтобы перенести карточку, выбери её снова. Если оба слота заняты, карточки поменяются местами.','Choose a card, then a slot. Choose the card again to move it. If both slots are occupied, the cards swap places.')}</p>
 <div class="scope-lab-options dispatch-tasks" role="group" aria-label="${L('Карточки задач','Task cards')}" aria-describedby="dispatch-instructions">${taskButtons}</div>
 <p role="status" aria-live="polite" class="muted">${selected?L('Выбрано:','Selected:')+' '+esc(selected.title[lang]):L('Выбери задачу и поставь её в план.','Select a task and place it in the plan.')}</p>
 <ol class="dispatch-waves" aria-label="${L('Три этапа плана','Three stages of the plan')}">
 <li class="dispatch-wave">${slotButton('start')}</li>
 <li class="dispatch-wave"><div class="dispatch-lanes" role="group" aria-label="${L('Одновременная работа двух агентов','Two agents working simultaneously')}"><small>${L('Параллельно','In parallel')}</small>${slotButton('lane-a')}${slotButton('lane-b')}</div></li>
 <li class="dispatch-wave">${slotButton('gate')}</li></ol>
 ${s.checked?(result.valid?`<div class="feedback good scope-result" role="status" aria-live="polite"><p><b>${L('Зои','Zoe')}</b> ${L('Вот хороший план! Общий контракт снижает риск расхождений; два агента могут работать независимо, а проверка начинается только после обоих.','That is a good plan! A shared contract reduces mismatches; two agents can work independently, and review starts only after both are ready.')}</p><p><b>${L('Зеро','Zero')}</b> ${L('Не очередь на одну кнопку. Проверка плана пройдена — а код ещё предстоит проверить!','No queue for one button. The plan is sound—but the code still needs actual verification!')}</p></div>`:`<div class="feedback bad scope-result" role="status" aria-live="polite"><p><b>${L('Зеро','Zero')}</b> ${L('Давай перестроим план.','Let’s rearrange the plan.')}</p><ul>${result.issues.map(id=>`<li>${esc(issueCopy[id][lang])}</li>`).join('')}</ul></div>`):''}
 <div class="scope-lab-footer"><span class="muted">${L('Без таймера, штрафов и очков','No timer, penalties or points')}</span><button type="button" class="primary" data-action="dispatchCheck" ${result.complete?'':'disabled'}>${L('Проверить план','Check the plan')}</button><button type="button" class="textbtn" data-action="dispatchReset">${L('Начать заново','Reset')}</button></div>
 </section>`;
}
