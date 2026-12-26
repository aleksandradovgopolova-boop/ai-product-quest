import {renderMarketProfileCard} from './market-profile.js';
// Optional, self-contained Market primer. No timers, XP, account or save writes.
const pair=(ru,en)=>Object.freeze({ru,en});
const stall=(id,title,scene,question,options,correct,zoe,zero,hint)=>Object.freeze({
 id,title,scene,question,options:Object.freeze(options),correct,zoe,zero,hint
});
export const MARKET_STALLS=Object.freeze([
 stall('buyer',
  pair('Кто на рынке?','Who buys?'),
  pair('На трёх прилавках — планер для частных лиц, программа для кафе и система записи для городской администрации.','Three stalls sell a personal planner, scheduling software for cafés, and an appointment system for city hall.'),
  pair('Как назвать эти рынки по очереди?','How would you classify these markets in order?'),
  [
   pair('B2B → B2C → B2G','B2B → B2C → B2G'),
   pair('B2C → B2G → B2B','B2C → B2G → B2B'),
   pair('B2C → B2B → B2G','B2C → B2B → B2G')
  ],2,
  pair('Так и есть! Смотрим, кто покупает: человек, компания или государственная организация.','Exactly! Look at who buys: an individual, a business or a government organization.'),
  pair('Один продукт может работать на нескольких рынках. А вот продажи — по разным правилам.','A product can serve several markets. The sales process, though, may be quite different.'),
  pair('Буквы после B2 обозначают покупателя. Кто платит за планер, программу и городскую систему?','The letters after B2 identify the buyer. Who pays for each of these three offers?')
 ),
 stall('user-buyer',
  pair('Кто платит, кто пользуется?','Payer or user?'),
  pair('Владелец клиники выбирает приложение для записи пациентов. Его каждый день открывают администраторы, а пациенты получают уведомления.','A clinic owner chooses an appointment app. Receptionists use it daily, and patients receive notifications.'),
  pair('С кем стоит поговорить до разработки?','Who should you speak with before building?'),
  [
   pair('Только с владельцем: он покупатель','Only the owner, because they buy it'),
   pair('С владельцем, администраторами и пациентами — у них разные задачи','With the owner, receptionists and patients: their needs differ'),
   pair('Только с пациентами: им приходит результат','Only patients, because they receive the result')
  ],1,
  pair('Покупатель решает, за что платить. Пользователь должен удобно выполнить свою задачу. Иногда это один человек, иногда — разные.','The buyer decides what to pay for. Users need to complete their tasks comfortably. Sometimes they are the same person, sometimes not.'),
  pair('Проверяем ценность для покупателя и удобство для пользователя отдельно. Два разных вопроса — один продукт.','Check buyer value and user experience separately. Two different questions, one product.'),
  pair('Представь, что покупатель доволен ценой, а администратор теряет время. Достаточно ли этого для успеха?','Imagine the buyer likes the price, but the receptionist loses time. Is that enough for success?')
 ),
 stall('segment',
  pair('Узкий или широкий рынок?','Narrow or broad market?'),
  pair('Один сервис управляет задачами в разных отраслях. Другой учитывает кресла, расписание мастеров и расходники в салонах красоты.','One service manages tasks across industries. Another tracks chairs, stylist schedules and supplies for beauty salons.'),
  pair('Как различить их по охвату отраслей?','How do they differ by industry scope?'),
  [
   pair('Первый горизонтальный, второй вертикальный','The first is horizontal, the second vertical'),
   pair('Первый вертикальный, второй горизонтальный','The first is vertical, the second horizontal'),
   pair('Оба горизонтальные, потому что это программы','Both are horizontal, because they are software')
  ],0,
  pair('Горизонтальный продукт подходит разным отраслям. Вертикальный решает задачи конкретной отрасли. Это не то же самое, что B2B или B2C.','A horizontal product serves multiple industries. A vertical product addresses a specific industry. This is distinct from B2B or B2C.'),
  pair('Сервис для салонов — одновременно B2B и вертикальный. Никакой битвы букв!','Salon software is both B2B and vertical. No battle of the labels!'),
  pair('Смотри, насколько специализированы рабочие задачи, а не на то, цифровой ли продукт.','Look at how specialized the workflows are, not whether the product is digital.')
 ),
 stall('revenue',
  pair('Что продаём и как зарабатываем?','What do we sell and how do we earn?'),
  pair('Сервис для салонов даёт бесплатный календарь, предлагает платный месячный тариф с аналитикой и берёт комиссию за проведённые через него платежи.','A salon tool offers a free calendar, a paid monthly analytics plan and a fee on payments processed through it.'),
  pair('Как точнее описать его предложение и доход?','Which description best captures its offer and revenue?'),
  [
   pair('Только маркетплейс, потому что есть комиссия','Only a marketplace, because there is a fee'),
   pair('Только подписка, потому что есть платный тариф','Only a subscription, because there is a paid plan'),
   pair('Цифровой инструмент: freemium, подписка и транзакционная комиссия','A digital tool: freemium, subscription and transaction fees')
  ],2,
  pair('Отлично. Freemium — бесплатная базовая версия с платным расширением; доход здесь дают подписка и комиссия. Модели можно сочетать.','Great. Freemium means a free basic version with paid upgrades; revenue here comes from subscriptions and fees. Models can coexist.'),
  pair('Комиссия ещё не делает продукт маркетплейсом. И подписка не превращает всё подряд в SaaS.','A transaction fee alone does not make a marketplace. And not every subscription is SaaS.'),
  pair('Раздели вид предложения, доступ и источники выручки: у каждого свой вопрос.','Separate the kind of offer, access model and sources of revenue: each answers a different question.')
 )
]);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const initialMarketScene=()=>({step:0,selected:null,complete:false});
function valid(state){
 return state&&Number.isInteger(state.step)&&state.step>=0&&state.step<MARKET_STALLS.length
  &&(state.selected===null||(Number.isInteger(state.selected)&&state.selected>=0&&state.selected<3))
  &&typeof state.complete==='boolean'
  &&(!state.complete||(state.step===MARKET_STALLS.length-1&&state.selected===MARKET_STALLS.at(-1).correct));
}
export function chooseMarketAnswer(state,index){
 if(!valid(state)||state.complete||state.selected===MARKET_STALLS[state.step].correct)return state;
 if(typeof index==='string'&&/^[012]$/.test(index))index=Number(index);
 if(!Number.isInteger(index)||index<0||index>=MARKET_STALLS[state.step].options.length||index===state.selected)return state;
 return {...state,selected:index};
}
export function nextMarketQuestion(state){
 if(!valid(state)||state.complete||state.selected!==MARKET_STALLS[state.step].correct)return state;
 return state.step===MARKET_STALLS.length-1?{...state,complete:true}:{step:state.step+1,selected:null,complete:false};
}
const guide=Object.freeze([
 [pair('1. Кто покупает и кто пользуется','1. Buyer and user'),
  pair('B2C — частные покупатели; B2B — компании; B2G — государственные организации. Покупатель, пользователь и получатель пользы могут различаться.','B2C serves individual buyers; B2B serves businesses; B2G serves government organizations. Buyers, users and beneficiaries can differ.')],
 [pair('2. Где находится ниша','2. Market scope'),
  pair('Горизонтальный продукт решает общую задачу для разных отраслей; вертикальный — отраслевую. Например, общий таск-трекер и CRM для стоматологий. Размер рынка и реальный спрос нужно проверять отдельно.','A horizontal product solves a common task across industries; a vertical product targets an industry, like a general task tracker vs. a dental CRM. Market size and actual demand require separate evidence.')],
 [pair('3. Что ты предлагаешь','3. What you offer'),
  pair('Физический товар, цифровой инструмент, контент, услуга или платформа. Маркетплейс соединяет две или больше сторон сделки. SaaS — программный продукт, доступный как сервис; эти формы могут сочетаться.','A physical good, digital tool, content, service or platform. A marketplace connects two or more sides of a transaction. SaaS is software delivered as a service; these forms can overlap.')],
 [pair('4. Как получаешь доход','4. How you earn'),
  pair('Разовая покупка, подписка, транзакционная комиссия, реклама, оплата за использование — возможны комбинации. Freemium — модель доступа с бесплатной основой и платными возможностями; сама бесплатная версия ещё не доход.','One-time purchase, subscription, transaction fees, ads and usage-based pricing can be combined. Freemium is an access model with a free base and paid features; the free tier itself is not revenue.')]
]);
function fieldGuide(lang){
 const L=(ru,en)=>lang==='ru'?ru:en;
 return `<details class="market-guide tile"><summary>${L('Полевой справочник · 4 вопроса к продукту','Field guide · 4 questions about your product')}</summary><dl>${guide.map(([title,body])=>`<dt><b>${esc(title[lang])}</b></dt><dd>${esc(body[lang])}</dd>`).join('')}</dl><p>${L('Собери профиль своей идеи: покупатель / пользователь / ниша / предложение / доход. Запиши, какие предположения ещё предстоит проверить.','Sketch your idea: buyer / user / niche / offer / revenue. Note which assumptions still need checking.')}</p></details>`;
}
export function renderMarketScene({locale='ru',state=initialMarketScene(),project=null,projectStatus=''}={}){
 const profileCard=project?renderMarketProfileCard({p:project,locale}):'';
 const lang=locale==='en'?'en':'ru',L=(ru,en)=>lang==='ru'?ru:en;
 if(!valid(state))state=initialMarketScene();
 const item=MARKET_STALLS[state.step],answered=state.selected!==null,good=state.selected===item.correct;
 const content=state.complete
 ?`<article class="market-finale tile"><h2>${L('Четыре прилавка пройдены!','Four stalls explored!')}</h2><p><b>${L('Зои','Zoe')}</b> ${L('Теперь мы не просто выбираем идею. Мы знаем, для кого она и что ещё нужно узнать.','Now we’re not just picking an idea. We know who it is for and what remains to learn.')}</p><p><b>${L('Зеро','Zero')}</b> ${L('Пять характеристик в кармане. А размер рынка всё ещё не гадаем на ценниках.','Five characteristics in the bag. We still don’t guess market size from price tags.')}</p></article>`
 :`<article class="market-stall plan-game" aria-labelledby="market-stall-title">
  <p class="eyebrow">${L('Прилавок','Stall')} ${state.step+1} / ${MARKET_STALLS.length}</p><h2 id="market-stall-title" tabindex="-1">${esc(item.title[lang])}</h2>
  <p class="market-situation">${esc(item.scene[lang])}</p>
  <h3 id="market-question">${esc(item.question[lang])}</h3>
  <div class="market-options plan-options" role="group" aria-labelledby="market-question">${item.options.map((option,index)=>`<button type="button" class="secondary market-option" data-action="marketAnswer" data-value="${index}" aria-pressed="${state.selected===index}"${good?' disabled':''}>${esc(option[lang])}</button>`).join('')}</div>
  ${answered?`<div class="feedback market-feedback ${good?'good':'bad'}" role="status" aria-live="polite">${good?`<p><b>${L('Зои','Zoe')}</b> ${esc(item.zoe[lang])}</p><p><b>${L('Зеро','Zero')}</b> ${esc(item.zero[lang])}</p>`:`<p><b>${L('Зои','Zoe')}</b> ${esc(item.hint[lang])} ${L('Попробуй ещё.','Try again.')}</p>`}</div>`:''}
  ${good?`<button type="button" class="primary" data-action="marketNext">${state.step===MARKET_STALLS.length-1?L('Завершить прогулку','Finish the visit'):L('Следующий прилавок','Next stall')}</button>`:''}
 </article>`;
 return `<section class="market-scene" aria-labelledby="market-title"><div class="topline"><div><p class="eyebrow">${L('Рынок · Свободный визит','Market · Optional visit')}</p><h1 id="market-title">${L('Что ты собираешь?','What are you building?')}</h1><p class="sub">${L('Прогуляйся с Зои и Зеро по четырём прилавкам и собери профиль своего рынка.','Visit four stalls with Zoe and Zero to sketch your market profile.')}</p></div><button type="button" class="secondary" data-action="world">${L('На карту','Back to map')}</button></div>
  <div class="market-stage"><img class="market-environment" src="assets/market-scene.webp" alt="" width="960" height="540" decoding="async"><div class="market-challenge">${content}</div></div><section class="founder-practice market-sizing-entry"><div><b>${L('Сколько покупателей?','How many buyers?')}</b><p>${L('Прикинь размер рынка и реальный масштаб первого запуска.','Estimate your market and realistic first-launch capacity.')}</p></div><button type="button" class="secondary" data-action="marketSizingOpen">${L('Посчитать','Estimate')}</button></section>${fieldGuide(lang)}${profileCard?'<section aria-label="'+L('Твой продукт','Your product')+'">'+profileCard+(projectStatus?'<p role="status" class="muted">'+esc(projectStatus)+'</p>':'')+'</section>':''}<footer class="market-footer"><span class="muted">${L('Без XP, таймера и штрафов','No XP, timer or penalties')}</span>${answered||state.step>0?`<button type="button" class="textbtn" data-action="marketReset">${L('Начать заново','Replay')}</button>`:''}</footer></section>`;
}
