// Optional, fictional customer discovery exercise. No saved state, XP, telemetry or claims about real users.
const pair=(ru,en)=>Object.freeze({ru,en});
const choice=(text,feedback)=>Object.freeze({text,feedback});
const questions=Object.freeze([
 {
  title:pair('Что спросить у покупателя?','What do you ask a shopper?'),
  scene:pair(
   'В учебной оранжерее люди кладут растения в корзину, но не всегда оформляют заказ. Зои приглашает покупателя поговорить об этом.',
   'In our fictional greenhouse, shoppers add plants to their cart but don’t always place an order. Zoe invites a shopper to talk about it.'
  ),
  correct:1,
  choices:[
   choice(pair('Тебе тоже мешает поздняя цена доставки?','Does the late delivery price bother you too?'),pair('Это наводящий вопрос: мы уже предложили причину. Покупатель может просто согласиться.','That is a leading question: we suggested the cause. The shopper may simply agree.')),
   choice(pair('Расскажи про последний раз, когда ты хотела заказать растение. Что делала дальше?','Tell me about the last time you wanted to order a plant. What did you do next?'),pair('Именно! Реальный эпизод помогает узнать последовательность действий и причины без подсказки желаемого ответа.','Exactly! A specific past event reveals actions and reasons without suggesting the answer we want.')),
   choice(pair('Если мы обновим корзину, ты будешь покупать чаще?','If we update the cart, will you shop more often?'),pair('Это обещание о будущем поведении. Лучше узнать, что человек уже делал, и почему.','That asks for a promise about future behavior. Start with what actually happened and why.'))
  ]
 },
 {
  title:pair('Где факт, а где гипотеза?','What is an observation and what is a hypothesis?'),
  scene:pair(
   'Учебный лог показывает 20 незавершённых корзин из 50. Один собеседник сказал: «Я увидела доставку только перед оплатой». Что мы теперь знаем?',
   'A fictional log shows 20 unfinished carts out of 50. One interviewee said, “I only saw delivery fees just before paying.” What do we know now?'
  ),
  correct:2,
  choices:[
   choice(pair('40% покупателей ушли именно из-за доставки.','40% of shoppers left because of delivery fees.'),pair('40% — доля незавершённых корзин в учебном логе. Причина ухода всех этих покупателей неизвестна.','40% is the share of unfinished carts in the fictional log. We don’t know why all those shoppers left.')),
   choice(pair('Нужно сразу отменить платную доставку.','We need to make shipping free immediately.'),pair('Это решение, ещё и довольно дорогое! Данные пока не говорят, что бесплатная доставка нужна людям.','That is a solution—and an expensive one! The evidence does not yet indicate that shoppers need free shipping.')),
   choice(pair('Лог и реплика — наблюдения. Поздняя цена доставки как причина ухода — гипотеза.','The log and quote are observations. Late fee visibility as the cause of abandonment is a hypothesis.'),pair('Вот и граница между тем, что произошло, и объяснением. Одна реплика — сигнал, а не доказательство общей причины.','That separates what happened from our explanation. One quote is a signal, not proof of a general cause.'))
  ]
 },
 {
  title:pair('Как проверить гипотезу?','How do you test the hypothesis?'),
  scene:pair(
   'Зеро предлагает показать текущую цену доставки в корзине раньше. Нужно узнать, помогает ли это перейти к оформлению, не переделывая весь продукт.',
   'Zero suggests showing the existing delivery fee earlier in the cart. We need to learn whether that helps shoppers reach checkout, without rebuilding the product.'
  ),
  correct:0,
  choices:[
   choice(pair('Показать два варианта корзины сопоставимым тестовым группам. Заранее выбрать долю переходов к оформлению и проверить корректность суммы.','Show two cart variants to comparable test groups. Choose checkout progression as the outcome in advance, and verify that totals remain correct.'),pair('Отлично! Одно контролируемое изменение, измеримая цель и проверка целостности суммы. На маленькой выборке не объявляем победу раньше времени.','Great! One controlled change, a measurable outcome and a correctness check. With a small sample, don’t declare victory too early.')),
   choice(pair('Поменять корзину, цены, доставку и рекламу сразу.','Change the cart, pricing, delivery and advertising at once.'),pair('Если метрика изменится, мы не поймём, какой фактор помог. Лучше проверить одно узкое изменение.','If the metric changes, we won’t know what helped. Test one narrow change.')),
   choice(pair('Спросить агента, насколько вырастет конверсия, и считать прогноз результатом.','Ask an agent how much conversion will increase and count its forecast as the result.'),pair('Прогноз агента — предположение, не данные реальных покупателей. Проверяем поведение, а не уверенность модели.','An agent’s forecast is an assumption, not customer evidence. Test behavior, not model confidence.'))
  ]
 }
].map(q=>Object.freeze({...q,choices:Object.freeze(q.choices)})));
export const initialResearchDrill=()=>({step:0,selected:null,complete:false});
const valid=s=>s&&Number.isInteger(s.step)&&s.step>=0&&s.step<questions.length
 &&(s.selected===null||Number.isInteger(s.selected)&&s.selected>=0&&s.selected<3)
 &&typeof s.complete==='boolean'
 &&(!s.complete||s.step===questions.length-1&&s.selected===questions[s.step].correct);
export function chooseResearchAnswer(state,index){
 if(!valid(state)||state.complete||state.selected===questions[state.step].correct||!Number.isInteger(index)||index<0||index>=3)return state;
 return {...state,selected:index};
}
export function nextResearchQuestion(state){
 if(!valid(state)||state.complete||state.selected!==questions[state.step].correct)return state;
 return state.step===questions.length-1?{...state,complete:true}:{step:state.step+1,selected:null,complete:false};
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function renderResearchDrill({locale='ru',state=initialResearchDrill()}={}){
 const lang=locale==='en'?'en':'ru',L=(ru,en)=>lang==='ru'?ru:en;
 const s=valid(state)?state:initialResearchDrill(),q=questions[s.step],answered=s.selected!==null,correct=s.selected===q.correct;
 return `<section class="scope-lab plan-game research-drill" aria-labelledby="research-drill-title">
  <p class="eyebrow">${L('Практика · Исследование','Practice · Discovery')}</p>
  <h3 id="research-drill-title">${L('По следам покупателя','Follow the shopper')}</h3>
  ${s.complete?`<div class="feedback good scope-result" role="status" aria-live="polite"><p><b>${L('Зои','Zoe')}</b> ${L('Теперь у нас есть три инструмента: нейтральный вопрос, отделение наблюдения от гипотезы и проверяемый эксперимент. Примени их к своему проекту!','Now we have three tools: a neutral question, separating observations from hypotheses, and a testable experiment. Try them on your own project!')}</p><p><b>${L('Зеро','Zero')}</b> ${L('Предсказатель будущего отключён. Детектор фактов включён!','Fortune teller off. Evidence detector on!')}</p></div>`:
   `<article class="scope-lab-intro"><p class="muted">${L('Случай','Case')} ${s.step+1} / ${questions.length} · ${L('Учебная ситуация','Fictional scenario')}</p><h4 id="research-question" tabindex="-1">${esc(q.title[lang])}</h4><p>${esc(q.scene[lang])}</p></article>
   <div class="scope-lab-options" role="group" aria-labelledby="research-question">${q.choices.map((c,i)=>`<button type="button" class="secondary scope-option" data-action="researchAnswer" data-value="${i}" aria-pressed="${s.selected===i}"${correct?' disabled':''}>${esc(c.text[lang])}</button>`).join('')}</div>
   ${answered?`<div class="feedback ${correct?'good':'bad'} scope-result" role="status" aria-live="polite"><p><b>${correct?L('Зои','Zoe'):L('Зеро','Zero')}</b> ${esc(q.choices[s.selected].feedback[lang])} ${correct?'':L('Попробуй ещё.','Try again.')}</p></div>`:''}
   ${correct?`<button type="button" class="primary" data-action="researchNext">${s.step===questions.length-1?L('Завершить расследование','Finish investigation'):L('Дальше','Next')}</button>`:''}`}
  <div class="scope-lab-footer"><span class="muted">${L('Без таймера, штрафов и очков','No timer, penalties or points')}</span>${answered||s.step>0?`<button type="button" class="textbtn" data-action="researchReset">${L('Начать заново','Replay')}</button>`:''}</div>
 </section>`;
}
