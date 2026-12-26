// Optional, transient training: roles are responsibilities; no XP, timers or persistence.
const pair=(ru,en)=>Object.freeze({ru,en});
const questions=Object.freeze([
 {title:pair('Кого позвать первым?','Who do you call first?'),scene:pair('Покупатели бросают корзину, но причина пока не ясна. Есть два агента и час на работу.','Shoppers abandon checkout, but the cause is unclear. Two agents and an hour are available.'),correct:1,choices:[
  pair('Инженеру — сразу переделать корзину. Второму агенту — ускорить разработку.','Ask the engineer to rebuild the cart. Ask another agent to speed up development.'),
  pair('Исследователю — найти свидетельства, продакту — сформулировать гипотезу и критерий проверки.','Ask a researcher for evidence and a product owner to frame a hypothesis and verification criterion.'),
  pair('Дизайнеру — придумать новую тему, потом посмотрим на метрики.','Ask a designer for a new theme, then look at metrics.')
 ],good:pair('Зои: Вот и команда! Сначала выясняем, что мешает покупателю. Роль — это ответственность за результат, а не просто название.','Zoe: That’s a team! Find the customer’s obstacle first. A role means accountability for an outcome, not just a title.'),bad:pair('Зеро: Подожди, а зачем менять экран, если мы ещё не знаем причину? Попробуй распределить роли вокруг свидетельств.','Zero: Wait, why change the screen if we don’t know the cause? Try assigning roles around evidence.')},
 {title:pair('Как работать параллельно?','How do you work in parallel?'),scene:pair('Гипотеза ясна: показать стоимость доставки раньше. Нужно сделать изменение и проверить, что итоговая сумма не сломалась.','The hypothesis is clear: display delivery fees earlier. You need to implement the change and check that the total still works.'),correct:2,choices:[
  pair('Два агента одновременно меняют одну и ту же форму, потом соединяем всё.','Have both agents edit the same form, then combine their work.'),
  pair('Один агент пишет код, сам себя проверяет, а второй уже публикует.','One agent writes and reviews its own code; the other publishes immediately.'),
  pair('Инженеру — узкий объём и контракт; проверяющему — независимые проверки. Я объединяю изменения и смотрю на доказательства.','Give the builder a narrow scope and contract, and the reviewer independent checks. I integrate the changes and inspect the evidence.')
 ],good:pair('Зеро: Разные обязанности, ясные границы и отдельное ревью. Мои тесты выдохнули!','Zero: Separate responsibilities, clear boundaries and independent review. My tests can finally breathe!'),bad:pair('Зои: Без границ и независимой проверки легко затереть работу друг друга или пропустить ошибку. Есть вариант надёжнее.','Zoe: Without boundaries and independent verification, agents can overwrite one another or miss defects. There’s a safer option.')},
 {title:pair('Кто принимает решение о запуске?','Who approves the launch?'),scene:pair('Изменение прошло проверки. Следующий шаг — включить реальные платежи и открыть продукт для новых пользователей.','The change passed checks. The next step is enabling real payments and opening the product to new users.'),correct:0,choices:[
  pair('Я проверяю доказательства, риски, лимиты и план отката, затем явно разрешаю запуск. Агенты выполняют согласованный план.','I review evidence, risks, limits and rollback, then explicitly authorize launch. Agents execute the agreed plan.'),
  pair('Агент сам решает, когда включить платежи и открыть продукт.','An agent decides when to enable payments and open the product.'),
  pair('Успех тестов автоматически означает разрешение публиковать любые изменения.','Passing tests automatically authorizes publishing any change.')
 ],good:pair('Зои: Именно. Агенты помогают быстрее строить и проверять, а ответственность за последствия остаётся у тебя.','Zoe: Exactly. Agents help you build and verify faster, while accountability for the consequences stays with you.'),bad:pair('Зеро: Зелёная галочка — это доказательство проверки, а не разрешение тратить деньги или расширять аудиторию.','Zero: A green check is evidence of verification, not permission to spend money or expand the audience.')}
]);
export const initialTeamDrill=()=>({step:0,selected:null,complete:false});
const valid=s=>s&&Number.isInteger(s.step)&&s.step>=0&&s.step<questions.length&&(s.selected===null||Number.isInteger(s.selected)&&s.selected>=0&&s.selected<3)&&typeof s.complete==='boolean';
export function chooseTeamAnswer(state,index){
 if(!valid(state)||state.complete||state.selected===questions[state.step].correct||!Number.isInteger(index)||index<0||index>=3)return state;
 return {...state,selected:index};
}
export function nextTeamQuestion(state){
 if(!valid(state)||state.complete||state.selected!==questions[state.step].correct)return state;
 return state.step===questions.length-1?{...state,complete:true}:{step:state.step+1,selected:null,complete:false};
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function renderTeamDrill({locale='ru',state=initialTeamDrill()}={}){
 const lang=locale==='en'?'en':'ru',L=(ru,en)=>lang==='ru'?ru:en;
 const s=valid(state)?state:initialTeamDrill(),q=questions[s.step],answered=s.selected!==null,correct=s.selected===q.correct;
 return `<section class="plan-game scope-lab team-drill" aria-labelledby="team-drill-title">
 <p class="eyebrow">${L('Практика первого дня','Day 1 practice')}</p>
 <h2 id="team-drill-title">${L('Собери свою команду','Assemble your team')}</h2>
 ${s.complete?`<div class="feedback good" role="status"><p>${L('Зеро: Команда укомплектована! Не обязательно нанимать шестерых людей — важно закрывать нужные роли, делегировать с границами и оставаться ответственным за решения.','Zero: Team assembled! You don’t need to hire six people. Cover the responsibilities, delegate within clear boundaries, and stay accountable for decisions.')}</p></div><button type="button" class="secondary" data-action="teamReset">${L('Пройти снова','Replay')}</button>`:`<p class="muted">${L('Ситуация','Scenario')} ${s.step+1}/${questions.length}</p>
 <h3>${esc(q.title[lang])}</h3><p>${esc(q.scene[lang])}</p>
 <div class="scope-lab-options" role="group" aria-label="${esc(q.title[lang])}">${q.choices.map((c,i)=>`<button type="button" class="secondary scope-option" data-action="teamAnswer" data-value="${i}" aria-pressed="${s.selected===i}"${correct?' disabled':''}>${esc(c[lang])}</button>`).join('')}</div>
 ${answered?`<div class="feedback ${correct?'good':'bad'}" role="status" aria-live="polite">${esc((correct?q.good:q.bad)[lang])}</div>`:''}
 ${correct?`<button type="button" class="primary" data-action="teamNext">${s.step===questions.length-1?L('Завершить','Finish'):L('Дальше','Continue')}</button>`:''}`}
 <p class="muted">${L('Без таймера, штрафов и очков.','No timer, penalties or points.')}</p>
 </section>`;
}
