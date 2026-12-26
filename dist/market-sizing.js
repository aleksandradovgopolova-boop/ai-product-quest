// Optional, deterministic practice. Fictional market and price, never real
// market data, earned revenue, a forecast, or verified investment evidence.
const pair=(ru,en)=>Object.freeze({ru,en});
export const MARKET_SIZING_FIXTURE=Object.freeze({
 totalBuyers:1000,serviceableBuyers:300,qualifiedLeads:60,
 closeRatePercent:25,onboardingCapacity:12,annualPrice:120
});
const validCount=n=>Number.isSafeInteger(n)&&n>=0&&n<=1_000_000;
export function estimateMarketSize(inputs){
 if(!inputs||typeof inputs!=='object')return null;
 const {totalBuyers,serviceableBuyers,qualifiedLeads,closeRatePercent,onboardingCapacity,annualPrice}=inputs;
 if(![totalBuyers,serviceableBuyers,qualifiedLeads,onboardingCapacity,annualPrice].every(validCount)||
  !Number.isInteger(closeRatePercent)||closeRatePercent<0||closeRatePercent>100||
  serviceableBuyers>totalBuyers||qualifiedLeads>serviceableBuyers)return null;
 const convertedBuyers=Math.floor(qualifiedLeads*closeRatePercent/100);
 const obtainableBuyers=Math.min(serviceableBuyers,convertedBuyers,onboardingCapacity);
 return {totalBuyers,serviceableBuyers,convertedBuyers,obtainableBuyers,
  tam:totalBuyers*annualPrice,sam:serviceableBuyers*annualPrice,som:obtainableBuyers*annualPrice};
}
const model=MARKET_SIZING_FIXTURE,estimate=estimateMarketSize(model);
const number=(n,lang)=>new Intl.NumberFormat(lang==='ru'?'ru-RU':'en-US').format(n);
const amount=(n,lang)=>number(n,lang)+(lang==='ru'?' ед./год':' units/year');
function step(id,title,question,options,correct,feedback,hint){
 return Object.freeze({id,title,question,options:Object.freeze(options),correct,feedback,hint});
}
const amounts=(a,b)=>pair('TAM '+amount(a,'ru')+' · SAM '+amount(b,'ru'),'TAM '+amount(a,'en')+' · SAM '+amount(b,'en'));
const som=(buyers,value)=>pair(number(buyers,'ru')+' клиентов · '+amount(value,'ru'),number(buyers,'en')+' customers · '+amount(value,'en'));
export const MARKET_SIZING_STEPS=Object.freeze([
 step('market-scope',
  pair('Весь рынок или доступная часть?','The whole market or just the segment?'),
  pair('Как оценить потенциальную годовую стоимость подписок для TAM и SAM снизу вверх?','How would you estimate the potential annual subscription value of TAM and SAM from the bottom up?'),
  [amounts(estimate.sam,estimate.tam),amounts(estimate.tam,estimate.sam),amounts(estimate.tam,estimate.tam)],1,
  pair('TAM = все 1 000 потенциальных покупателей × 120 ед./год. SAM = 300 покупателей, которых мы можем обслуживать, × 120 ед./год. Это оценка возможности, а не полученные деньги.','TAM = all 1,000 potential buyers × 120 units/year. SAM = 300 buyers we could serve × 120 units/year. These estimate an opportunity, not money received.'),
  pair('Сначала считай всех покупателей, потом только тех, кому подходит нынешнее предложение. Цена одинакова, число покупателей — нет.','Count all potential buyers first, then only those your current offer can serve. Price stays the same; buyer count does not.')
 ),
 step('capacity',
  pair('Что реально можем охватить?','What can we realistically reach?'),
  pair('За первый условный год из 60 уникальных квалифицированных покупателей могут согласиться 25%. Команда успеет подключить только 12. Какой SOM получается в модели?','In the fictional first year, 25% of 60 unique qualified buyers may convert. The team can onboard only 12. What SOM does the model suggest?'),
  [som(estimate.convertedBuyers,estimate.convertedBuyers*model.annualPrice),som(model.serviceableBuyers,estimate.sam),som(estimate.obtainableBuyers,estimate.som)],2,
  pair('60 × 25% = 15 предполагаемых покупателей. Но подключить можно лишь 12. Минимум из 300 доступных, 15 предполагаемых и 12 по мощности команды — 12. SOM = 12 × 120 = 1 440 ед. условной годовой стоимости контрактов.','60 × 25% = 15 assumed conversions. But the team can onboard just 12. The minimum of 300 serviceable buyers, 15 expected conversions and 12 onboarding slots is 12. SOM = 12 × 120 = 1,440 units of hypothetical annual contract value.'),
  pair('Не умножай весь SAM и не забывай ограничение мощности: потенциальный спрос и возможность обслужить покупателей — разные вещи.','Do not multiply the whole SAM or forget capacity: potential demand and the ability to serve buyers are different.')
 ),
 step('evidence',
  pair('Что подтвердит модель?','What would validate the model?'),
  pair('Пока все числа условные. Что Зои стоит проверить до того, как использовать эту оценку для решений о продукте?','All numbers are fictional so far. What should Zoe verify before using this estimate for product decisions?'),
  [pair('Число подходящих покупателей, готовность платить, конверсию на пилоте и реальную мощность подключения','Eligible buyer count, willingness to pay, pilot conversion and actual onboarding capacity'),
   pair('Только размер крупнейшего мирового рынка','Only the size of the largest global market'),
   pair('Ничего: расчёт SOM уже означает полученную выручку','Nothing: calculating SOM already means revenue received')],0,
  pair('Отлично! Для модели нужны источники числа покупателей, доказательства готовности платить и данные пилота. Годовая стоимость контрактов — не полученная выручка: её определяют реальные сделки, сроки и платежи.','Exactly! The model needs sources for buyer counts, willingness-to-pay evidence and pilot data. Annual contract value is not realized revenue: actual deals, timing and payments matter.'),
  pair('Любая цифра модели — предположение до проверки. И размер возможности не означает, что кто-то уже купил продукт.','Every model input is an assumption until tested. Sizing an opportunity does not mean anyone has bought the product.')
 )
]);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const initialMarketSizing=()=>({step:0,selected:null,complete:false});
function validState(state){
 return !!state&&Number.isInteger(state.step)&&state.step>=0&&state.step<MARKET_SIZING_STEPS.length&&
  (state.selected===null||(Number.isInteger(state.selected)&&state.selected>=0&&state.selected<3))&&
  typeof state.complete==='boolean'&&(!state.complete||(state.step===MARKET_SIZING_STEPS.length-1&&state.selected===MARKET_SIZING_STEPS.at(-1).correct));
}
export function chooseMarketSizingAnswer(state,index){
 if(!validState(state)||state.complete||state.selected===MARKET_SIZING_STEPS[state.step].correct)return state;
 if(typeof index==='string'&&/^[012]$/.test(index))index=Number(index);
 if(!Number.isInteger(index)||index<0||index>=3||index===state.selected)return state;
 return {...state,selected:index};
}
export function nextMarketSizingQuestion(state){
 if(!validState(state)||state.complete||state.selected!==MARKET_SIZING_STEPS[state.step].correct)return state;
 return state.step===MARKET_SIZING_STEPS.length-1?{...state,complete:true}:{step:state.step+1,selected:null,complete:false};
}
export function renderMarketSizing({locale='ru',state=initialMarketSizing()}={}){
 if(!validState(state))state=initialMarketSizing();
 const lang=locale==='en'?'en':'ru',L=(ru,en)=>lang==='ru'?ru:en;
 const item=MARKET_SIZING_STEPS[state.step],good=state.selected===item.correct,answered=state.selected!==null;
 const result=state.complete?`<article class="market-sizing-result" role="status">
  <h3>${L('Оценка собрана!', 'Estimate assembled!')}</h3>
  <dl class="market-sizing-estimate"><dt>TAM · ${L('все потенциальные покупатели','all potential buyers')}</dt><dd>${esc(amount(estimate.tam,lang))}</dd><dt>SAM · ${L('доступная часть','serviceable market')}</dt><dd>${esc(amount(estimate.sam,lang))}</dd><dt>SOM · ${L('достижимая часть в модели первого года','obtainable market in the first-year model')}</dt><dd>${esc(amount(estimate.som,lang))}</dd></dl>
  <p><b>${L('Зеро','Zero')}</b> ${L('Цифры условные. Это стоимость возможных годовых контрактов, а не фактическая выручка. Проверь исходные данные и отдели их от предположений.','These numbers are fictional. This is the value of potential annual contracts, not actual revenue. Verify source data and distinguish it from assumptions.')}</p>
  <button type="button" class="textbtn" data-action="marketSizingReset">${L('Повторить расчёт','Replay the estimate')}</button>
 </article>`:`<article class="market-sizing-step" aria-labelledby="market-sizing-step-title">
  <p class="eyebrow">${L('Шаг','Step')} ${state.step+1} / ${MARKET_SIZING_STEPS.length}</p>
  <h3 id="market-sizing-step-title" tabindex="-1">${esc(item.title[lang])}</h3>
  <p id="market-sizing-question">${esc(item.question[lang])}</p>
  <div class="plan-options" role="group" aria-labelledby="market-sizing-question">${item.options.map((option,index)=>`<button class="secondary market-option" type="button" data-action="marketSizingAnswer" data-value="${index}" aria-pressed="${state.selected===index}"${good?' disabled':''}>${esc(option[lang])}</button>`).join('')}</div>
  ${answered?`<div class="feedback ${good?'good':'bad'}" role="status" aria-live="polite"><p><b>${good?L('Зеро','Zero'):L('Зои','Zoe')}</b> ${esc((good?item.feedback:item.hint)[lang])}${good?'':L(' Попробуй ещё.',' Try again.')}</p></div>`:''}
  ${good?`<button class="primary" type="button" data-action="marketSizingNext">${state.step===MARKET_SIZING_STEPS.length-1?L('Посмотреть итог','See the estimate'):L('Дальше','Next')}</button>`:''}
 </article>`;
 return `<section class="market-sizing tile plan-game" aria-labelledby="market-sizing-title"><p class="eyebrow">${L('Дополнительная практика · 2–3 минуты','Optional practice · 2–3 minutes')}</p><h2 id="market-sizing-title">${L('Размер рынка: посчитай, не угадывай','Market sizing: count, do not guess')}</h2>
 <p>${L('Условный сервис записи для салонов. В учебном регионе 1 000 потенциальных покупателей; для 300 из них подходит нынешнее предложение. Подписка стоит 120 условных единиц в год. TAM — весь потенциальный рынок, SAM — обслуживаемая часть, SOM — достижимая часть за выбранный период.','Fictional salon booking service. The training region has 1,000 potential buyers; 300 fit the current offer. An annual subscription costs 120 fictional units. TAM is the total addressable market, SAM is the serviceable segment, SOM is the obtainable part over the chosen period.')}</p>
 ${result}<p class="muted">${L('Без XP и штрафов. Все исходные числа придуманы для упражнения.','No XP or penalties. All inputs are fictional for this exercise.')}</p></section>`;
}
