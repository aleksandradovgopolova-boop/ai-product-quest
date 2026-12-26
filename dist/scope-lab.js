// Standalone practice scene. No timers, XP, account state or persistence.
const pair=(ru,en)=>Object.freeze({ru,en});
const choices=Object.freeze({
 rebuild:{
  label:pair('Пересобрать всё оформление заказа','Rebuild the entire checkout'),
  task:pair('Отдать агентам новый каталог, корзину, оформление и дизайн.','Assign agents a new catalog, cart, checkout and design.'),
  outcome:pair('Слишком много за раз','Too much at once'),
  zoe:pair('Пока агенты переделывают всё подряд, мы не узнаем, помогло ли раннее отображение стоимости.','While agents rebuild everything, we won’t learn whether showing the fee earlier helped.'),
  zero:pair('И что мы будем проверять? Всё сразу? Мои тесты уже паникуют.','What do we verify? Everything? My tests are already panicking.')
 },
 copy:{
  label:pair('Добавить обещание прозрачных цен','Add a promise of transparent pricing'),
  task:pair('Поставить над формой «Никаких сюрпризов» и выпустить.','Put “No surprises” above the form and ship it.'),
  outcome:pair('Маленький объём, но не тот результат','Small scope, wrong outcome'),
  zoe:pair('Обещание ничего не меняет: точную стоимость по-прежнему видно слишком поздно.','The promise changes nothing: the exact fee still appears too late.'),
  zero:pair('Тест текста пройдёт. А покупатель всё равно не увидит цену.','The text test passes. The shopper still can’t see the fee.')
 },
 preview:{
  label:pair('Показать уже известную стоимость раньше','Show the existing delivery fee earlier'),
  task:pair('Использовать текущий расчёт в корзине. Проверить сумму, отсутствие адреса и наблюдать, проходят ли покупатели к оформлению.','Reuse the existing calculation in the cart. Check totals and missing addresses, then observe whether shoppers proceed to checkout.'),
  outcome:pair('Вот это рабочий срез','That’s a shippable slice'),
  zoe:pair('Да! Один понятный результат, прежний расчёт и проверка ошибок. Наблюдение покажет, верна ли гипотеза; мы не обещаем рост конверсии заранее.','Yes! One clear outcome, the existing calculation and error checks. Observation will test the hypothesis; we don’t promise a conversion lift upfront.'),
  zero:pair('Задача агенту понятна. Второму — независимо проверить сумму и состояние без адреса. А каталог оставляем в покое!','The builder has a clear task. The reviewer independently checks the total and the no-address state. And we leave the catalog alone!')
 }
});
export const SCOPE_CHOICES=Object.freeze(['rebuild','preview','copy']);
export function evaluateScope(choice){
 if(typeof choice!=='string'||!Object.hasOwn(choices,choice))return null;
 return {id:choice,appropriate:choice==='preview',...choices[choice]};
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function renderScopeLab({locale='ru',choice=null}={}){
 const lang=locale==='en'?'en':'ru',L=(ru,en)=>lang==='ru'?ru:en;
 const result=evaluateScope(choice);
 const options=SCOPE_CHOICES.map(id=>{
  const c=choices[id];
  return `<button type="button" class="secondary scope-option" data-action="scopePick" data-value="${id}" aria-pressed="${result?.id===id}"><b>${esc(c.label[lang])}</b><span>${esc(c.task[lang])}</span></button>`;
 }).join('');
 return `<section class="scope-lab plan-game" aria-labelledby="scope-lab-title">
  <div class="scope-lab-scene"><img class="scope-art" src="assets/founder-workshop.webp" alt="" width="960" height="540" decoding="async"><div class="scope-lab-intro"><p class="eyebrow">${L('Практика · Решение основателя','Practice · Founder decision')}</p><h3 id="scope-lab-title">${L('Два часа до показа','Two hours until the demo')}</h3><p>${L('Учебная ситуация. Доставка уже рассчитывается, но покупатели узнают её стоимость слишком поздно. У тебя есть два часа работы с агентами, чтобы проверить гипотезу.','Training scenario. Delivery fees are already calculated, but shoppers learn them too late. You have two hours with your agents to test the hypothesis.')}</p></div></div>
  <div class="scope-lab-options" role="group" aria-label="${L('Какой объём работы выберешь?','Which scope will you choose?')}">${options}</div>
  ${result?`<div class="feedback ${result.appropriate?'good':'bad'} scope-result" role="status" aria-live="polite"><h4>${esc(result.outcome[lang])}</h4><p><b>${L('Зои','Zoe')}</b> ${esc(result.zoe[lang])}</p><p><b>${L('Зеро','Zero')}</b> ${esc(result.zero[lang])}</p></div>`:''}
  <div class="scope-lab-footer"><span class="muted">${L('Без таймера, штрафов и очков','No timer, penalties or points')}</span>${result?`<button type="button" class="textbtn" data-action="scopeReset">${L('Начать заново','Replay')}</button>`:''}</div>
 </section>`;
}
