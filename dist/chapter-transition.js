// Optional, transient story handoffs. Nothing here advances or awards progress.
const pair=(ru,en)=>Object.freeze({ru,en});
const handoff=(nextChapter,title,zoe,zero)=>Object.freeze({nextChapter,title,zoe,zero});

export const chapterTransitions=Object.freeze({
 garden:handoff('design',
  pair('Из оранжереи — в студию','From the Greenhouse to the Studio'),
  pair('Теперь мы знаем, что действительно нужно людям. Пойдём придумывать, как это должно работать.','Now we know what people actually need. Let’s figure out how it should work.'),
  pair('Забираю факты. Догадки пусть пока растут в горшке.','Taking the evidence. The guesses can stay in their flowerpot.')),
 design:handoff('engineering',
  pair('Из студии — в мастерскую','From the Studio to the Workshop'),
  pair('Маршрут есть, требования ясны. Теперь попробуем собрать работающий продукт.','We have a journey and clear requirements. Now let’s build something that works.'),
  pair('В мастерскую! Только обещай, что не скажешь «просто добавь кнопку».','To the Workshop! Just promise you won’t say “just add a button.”')),
 engineering:handoff('quality',
  pair('Из мастерской — в обсерваторию','From the Workshop to the Observatory'),
  pair('Изменение работает в нашем примере. Следующий шаг — проверить, где оно может нас подвести.','The change works in our example. Next, let’s find where it might fail us.'),
  pair('Беру лупу. Если баг спрятался, это его проблемы.','Grab the magnifier. If a bug is hiding, that’s its problem.')),
 quality:handoff('production',
  pair('Проверка завершена','Checks complete'),
  pair('Проверки пройдены. Пора разобраться, как выпускать изменения и восстанавливаться после сбоев.','Checks passed. Time to learn how to deploy changes and recover from failures.'),
  pair('Кнопку запуска пока не трогаю. Зато твои заметки уже готовы к следующему шагу.','I’m leaving the launch button alone. Your notes are ready for whatever comes next.')),
 production:handoff('launch',pair('Из энергоблока — к причалу','From the Powerhouse to the Dock'),pair('Теперь мы готовы к маленькому пилоту. Посмотрим, что скажут реальные пользователи.','Now we’re ready for a small pilot. Let’s see what real users say.'),pair('Жму не на кнопку «всем», а на кнопку «проверить».','Not pressing “everyone”. Pressing “verify”.')),
 launch:handoff(null,pair('Мы открылись!','We’re open!'),pair('Ты прошёл маршрут от идеи до запуска. Теперь твой продукт — главный герой.','You’ve completed the journey from idea to launch. Now your product is the main character.'),pair('Ура! А теперь — данные, выводы и пицца.','Hooray! Now data, lessons, and pizza.'))
});

// The second beat is a voluntary high-five, not a score, gate or saved award.
// Each exchange acknowledges a specific practiced skill rather than claiming
// that the learner has proven mastery or shipped a real product.
const highFive=(zoe,zero)=>Object.freeze({zoe,zero});
export const chapterHighFives=Object.freeze({
 garden:highFive(
  pair('Дай пять! Сегодня мы не строили наугад. Сначала разобрались, что происходит.','High five! No building on a hunch today. We figured out what was happening first.'),
  pair('Я собирался нарисовать семнадцатый логотип. Ладно, факты победили.','I was about to design logo number seventeen. Fine. Evidence wins.')),
 design:highFive(
  pair('Вот за что я люблю прототипы: передумать можно до того, как мы всё собрали.','That’s what I love about prototypes: we can change our minds before building it all.'),
  pair('Официально вычёркиваю «ну, сделай красиво» из технических заданий.','Officially crossing “just make it look nice” off my list of requirements.')),
 engineering:highFive(
  pair('И тебе пять! Я рада, что мы сначала договорились о границах, а потом позвали агентов.','High five! I’m glad we agreed on the boundaries before bringing in the agents.'),
  pair('Работа параллельно. Хаос последовательно отменён.','Parallel work. Chaos systematically cancelled.')),
 quality:highFive(
  pair('Пять! Мы не спрятали баг. Мы нашли способ его повторить и проверить исправление.','High five! We didn’t hide the bug. We found a way to reproduce it and check the fix.'),
  pair('Жаль, баг не может поставить нам лайк. Или хорошо, что не может.','Pity the bug can’t give us a like. Or maybe that’s for the best.')),
 production:highFive(
  pair('Дай пять! Хорошо, когда у запуска есть план, а у сбоя — путь назад.','High five! A launch needs a plan, and a failure needs a way back.'),
  pair('Кнопка «паника» остаётся декоративной.','The “panic” button stays decorative.')),
 launch:highFive(
  pair('Пять, партнёр! Главное — мы потренировались не только запускать, но и слушать людей после запуска.','High five, partner! We practiced not just launching, but listening to people afterwards.'),
  pair('Пиццу порежем на маленькие итерации. Я беру две.','We’ll cut the pizza into small iterations. I’ll take two.'))
});

export const chapterTransition=chapterId=>Object.hasOwn(chapterTransitions,chapterId)?chapterTransitions[chapterId]:null;

const escapeHtml=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
export function renderChapterTransition({chapterId,locale='ru',celebrated=false}={}){
 const beat=chapterTransition(chapterId);
 if(!beat)return '';
 const lang=locale==='en'?'en':'ru',t=lang==='en';
 const bonus=celebrated===true?chapterHighFives[chapterId]:null,lines=bonus??beat;
 return `<section class="chapter-transition" data-chapter="${escapeHtml(chapterId)}" aria-labelledby="chapter-transition-title">
  <h2 id="chapter-transition-title">${escapeHtml(beat.title[lang])}</h2>
  <div class="chapter-transition-lines"${bonus?' tabindex="-1" data-chapter-highfive-result role="group" aria-label="'+(t?'High five':'Дай пять')+'"':''}>
   <p class="chapter-transition-line zoe"><b>${t?'Zoe':'Зои'}</b><span>${escapeHtml(lines.zoe[lang])}</span></p>
   <p class="chapter-transition-line zero"><b>${t?'Zero':'Зеро'}</b><span>${escapeHtml(lines.zero[lang])}</span></p>
  </div>
  ${bonus?'':`<button type="button" class="secondary" data-action="chapterCelebrate">${t?'High five!':'Дай пять!'}</button>`}
  <button type="button" class="primary" data-action="chapterContinue">${beat.nextChapter?(t?'Continue':'Продолжить'):(t?'Back to map':'На карту')}</button>
 </section>`;
}
