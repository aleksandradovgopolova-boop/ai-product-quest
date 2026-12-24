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
 quality:handoff(null,
  pair('Проверка завершена','Checks complete'),
  pair('Ты прошёл весь доступный маршрут: от идеи до проверенного изменения. Теперь можно применить этот подход к своему продукту.','You’ve completed the available route, from an idea to a verified change. Now you can apply that approach to your own product.'),
  pair('Кнопку запуска пока не трогаю. Зато твои заметки уже готовы к следующему шагу.','I’m leaving the launch button alone. Your notes are ready for whatever comes next.'))
});

export const chapterTransition=chapterId=>Object.hasOwn(chapterTransitions,chapterId)?chapterTransitions[chapterId]:null;

const escapeHtml=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
export function renderChapterTransition({chapterId,locale='ru'}={}){
 const beat=chapterTransition(chapterId);
 if(!beat)return '';
 const lang=locale==='en'?'en':'ru',t=lang==='en';
 return `<section class="chapter-transition" data-chapter="${escapeHtml(chapterId)}" aria-labelledby="chapter-transition-title">
  <h2 id="chapter-transition-title">${escapeHtml(beat.title[lang])}</h2>
  <div class="chapter-transition-lines">
   <p class="chapter-transition-line zoe"><b>${t?'Zoe':'Зои'}</b><span>${escapeHtml(beat.zoe[lang])}</span></p>
   <p class="chapter-transition-line zero"><b>${t?'Zero':'Зеро'}</b><span>${escapeHtml(beat.zero[lang])}</span></p>
  </div>
  <button class="primary" data-action="chapterContinue">${beat.nextChapter?(t?'Continue':'Продолжить'):(t?'Back to map':'На карту')}</button>
 </section>`;
}
