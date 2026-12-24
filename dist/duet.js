import {renderMotionActor} from './motion-catalog.js';
// Optional, non-graded visit to the duo's Base. Never writes mission state or XP.
const pair=(ru,en)=>Object.freeze({ru,en});
const beats=Object.freeze({
 arrival:Object.freeze({
  title:pair('Вместе на Базе','Together at the Base'),
  zoe:pair('Хей! Заходи. Здесь мы собираем идеи, спорим и пробуем что-то новое.','Hey! Come on in. This is where we collect ideas, argue and try new things.'),
  zero:pair('А иногда даже работаем. Но это строго секретная информация.','We even do some work occasionally. Strictly classified, though.'),
  motion:'walk',zoeMotion:'walk',zeroMotion:'walk'
 }),
 headphones:Object.freeze({
  title:pair('У Зеро новый образ','Zero’s new look'),
  zoe:pair('Зеро, ты опять в моих наушниках?','Zero, are those my headphones again?'),
  zero:pair('Я не украл их. Я провожу A/B-тест своего образа. Как тебе вариант B?','I didn’t steal them. I’m A/B testing my look. How’s variant B?'),
  motion:'laugh',zoeMotion:'laugh',zeroMotion:'wave',
  art:'assets/duet-headphones.webp',
  artAlt:pair('Зои смеётся, а Зеро примеряет её наушники.','Zoe laughs as Zero tries on her headphones.')
 }),
 highfive:Object.freeze({
  title:pair('Маленькая победа','A little victory'),
  zoe:pair('Есть идея, есть план. Ну что, дай пять!','We’ve got an idea and a plan. High five?'),
  zero:pair('Патч «командная работа» успешно установлен!','Teamwork patch successfully installed!'),
  motion:'highfive',zoeMotion:'highfive',zeroMotion:'highfive',
  art:'assets/duet-highfive.webp',
  artAlt:pair('Зои и Зеро весело дают друг другу пять.','Zoe and Zero happily share a high five.')
 }),
 support:Object.freeze({
  title:pair('Передохнём','Let’s take a breath'),
  zoe:pair('Застрять — нормально. Давай разложим задачу и начнём с самого маленького шага.','Getting stuck is normal. Let’s break it down and start with the smallest step.'),
  zero:pair('А я пока не буду жать «Запуск». Это тоже прогресс.','And I won’t press Launch just yet. That’s progress too.'),
  motion:'idle',zoeMotion:'wave',zeroMotion:'idle',
  art:'assets/duet-support.webp',
  artAlt:pair('Зои и Зеро сидят на кремовом ковре и поддерживают друг друга.','Zoe and Zero sit on a cream rug and comfort each other.')
 }),
 idea:Object.freeze({
  title:pair('Есть идея!','I have an idea!'),
  zoe:pair('Зеро, а если сделать самую маленькую рабочую версию?','Zero, what if we build the smallest useful version?'),
  zero:pair('О! Меньше пафоса, больше дела. Я в деле!','Oh! Less hype, more doing. Count me in!'),
  motion:'idea',zoeMotion:'wave',zeroMotion:'idle'
 })
});
export const DUET_BEATS=Object.freeze(Object.keys(beats));
const actionLabels=Object.freeze({
 arrival:pair('Позвать Зои и Зеро','Call Zoe & Zero'),
 headphones:pair('Застукать Зеро','Catch Zero'),
 highfive:pair('Дать пять!','High five!'),
 support:pair('Нужна поддержка','I need a little support'),
 idea:pair('Подкинуть идею','Share an idea')
});
const hasBeat=beat=>typeof beat==='string'&&Object.hasOwn(beats,beat);
export const initialDuet=()=>({beat:'arrival',revision:0});
function normalizeDuet(sceneState){
 const beat=hasBeat(sceneState?.beat)?sceneState.beat:'arrival';
 const revision=Number.isSafeInteger(sceneState?.revision)&&sceneState.revision>=0?sceneState.revision:0;
 return {beat,revision};
}
export function advanceDuet(sceneState,beat){
 const current=normalizeDuet(sceneState);
 if(!hasBeat(beat))return current;
 return {beat,revision:current.revision===Number.MAX_SAFE_INTEGER?0:current.revision+1};
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function renderDuet({locale,sceneState}={}){
 const lang=locale==='ru'?'ru':'en';
 const L=(ru,en)=>lang==='ru'?ru:en;
 const current=normalizeDuet(sceneState);
 const beat=beats[current.beat];
 const actionMarkup=DUET_BEATS.map(id=>`
  <button type="button" class="duet-action ${current.beat===id?'active':''}" data-action="duetBeat" data-value="${id}" aria-pressed="${current.beat===id}">${esc(actionLabels[id][lang])}</button>`).join('');
 return `<section class="duet-scene" aria-label="${L('База: Зои и Зеро','The Base: Zoe & Zero')}">
  <div class="duet-heading">
    <div><h1>${L('База','The Base')}</h1><p class="sub">${L('Зои и Зеро','Zoe & Zero')}</p></div>
    <button type="button" class="secondary" data-action="world">${L('К карте','Back to map')}</button>
  </div>
  <div class="duet-visuals">
    <div class="duet-stage duet-beat-${current.beat}" data-beat="${current.beat}" data-motion="${beat.motion}" data-revision="${current.revision}" aria-label="${esc(beat.title[lang])}">
      ${renderMotionActor({actor:'zoe',motion:beat.zoeMotion,locale:lang})}
      ${renderMotionActor({actor:'zero',motion:beat.zeroMotion,locale:lang})}
      ${current.beat==='idea'?`<canvas class="idea-zero-rig" width="720" height="700" role="img" aria-label="${L('Зеро','Zero')}"></canvas>`:''}
    </div>
    ${beat.art?`<figure class="duet-interlude"><img src="${beat.art}" alt="${esc(beat.artAlt[lang])}" width="1600" height="900" loading="eager" decoding="async"></figure>`:''}
  </div>
  <div class="duet-dialogue" aria-live="polite" aria-atomic="true">
    <h2>${esc(beat.title[lang])}</h2>
    <p class="duet-line zoe-line"><b>${L('Зои','Zoe')}</b> <span>${esc(beat.zoe[lang])}</span></p>
    <p class="duet-line zero-line"><b>${L('Зеро','Zero')}</b> <span>${esc(beat.zero[lang])}</span></p>
  </div>
  <div class="duet-controls duet-actions" role="group" aria-label="${L('Проведи время с Зои и Зеро','Spend time with Zoe and Zero')}">
    ${actionMarkup}
    <button type="button" class="duet-action" data-action="rigOpen">${L('Поиграть с Зеро','Play with Zero')}</button>
    <button type="button" class="primary" data-action="briefing">${L('Познакомиться с ролями','Meet the team roles')}</button>
  </div>
 </section>`;
}
