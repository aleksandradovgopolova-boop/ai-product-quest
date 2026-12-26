// Small contextual companion reactions, using the existing approved portraits.
// These are authored lines, not live agent replies or a source of graded answers.
const line=(speaker,face,ru,en)=>Object.freeze({speaker,face,ru,en});
const reactions=Object.freeze({
 ring:Object.freeze({
  intro:line('zoe','think','Агент не читает мысли. Зато с хорошим брифом — другое дело.','Agents can’t read minds. A good brief changes everything.'),
  researcher:line('zoe','think','Отлично. Сначала улики, потом красивые теории.','Nice. Evidence first, elegant theories later.'),
  engineer:line('zoe','think','Давай узнаем, что реально можно собрать.','Let’s see what we can actually build.'),
  critic:line('zero','smirk','Наконец-то легальный повод придираться.','Finally, a legitimate excuse to nitpick.')
 }),
 glasses:Object.freeze({
  intro:line('zero','focus','Спойлер: не всё, что звучит убедительно, — факт.','Plot twist: sounding convincing doesn’t make it a fact.'),
  observation:line('zero','calm','Только то, что видим. Без спецэффектов.','Just what we can see. No special effects.'),
  assumption:line('zero','smirk','Звучит правдоподобно. Это ещё не улика.','Sounds plausible. Not evidence yet.'),
  check:line('zero','focus','Подозрение есть. Теперь нужна проверка.','We have a theory. Time to put it to the test.')
 }),
 headphones:Object.freeze({
  intro:line('zoe','idle','Вот что мне нравится: после миссий остаётся не только опыт, но и кое-что для твоего продукта.','My favorite part: missions leave you with more than experience. You get something for your own product, too.')
 })
});
const zoeArt=Object.freeze({idle:'assets/zoe.webp',think:'assets/zoe-think.webp'});

function avatar({speaker,face}){
 if(speaker==='zero')return `<span class="gear-reaction-avatar gear-reaction-zero" aria-hidden="true"><span class="zero-pet" data-face="${face}"><img class="zero-body" src="assets/zero-body.webp" alt="" decoding="async"><span class="zero-display"><i class="zero-eye left"></i><i class="zero-eye right"></i><i class="zero-mouth"></i></span></span></span>`;
 return `<span class="gear-reaction-avatar gear-reaction-zoe" aria-hidden="true"><img src="${zoeArt[face]||zoeArt.idle}" alt="" decoding="async"></span>`;
}

/** Pure renderer; unsupported views do not display a reaction. */
export function renderGearReaction({view,locale,role,layer}={}){
 if(!Object.hasOwn(reactions,view))return '';
 const variants=reactions[view];
 const selection=view==='ring'?role:view==='glasses'?layer:'intro';
 const reaction=Object.hasOwn(variants,selection)?variants[selection]:variants.intro;
 const lang=locale==='en'?'en':'ru';
 const name=reaction.speaker==='zero'?(lang==='en'?'Zero':'Зеро'):(lang==='en'?'Zoe':'Зои');
 return `<aside class="gear-reaction" aria-live="polite" aria-atomic="true" data-speaker="${reaction.speaker}">${avatar(reaction)}<div class="gear-reaction-copy"><b>${name}</b><p>${reaction[lang]}</p></div></aside>`;
}
