const pair=(ru,en)=>({ru,en});
export const story=[
 {speaker:'zoe',line:pair('Хей, я Зои! И мне нужна твоя помощь.','Hey, I’m Zoe! And I could use your help.')},
 {speaker:'zero',line:pair('А я Зеро. Уже сделал семнадцать логотипов. Продукт почти готов, да?','I’m Zero. Seventeen logos done. Basically ready to ship, right?')},
 {speaker:'zoe',line:pair('Зеро, отойди от кнопки «Запуск». Через 21 день открытие квартала. Я обещала Лине новый сайт предзаказа букетов. В этот раз хочу довести дело до конца.','Zero, step away from the launch button. Our neighborhood opens in 21 days. I promised Lina a new bouquet preorder site. This time, I want to finish what I started.')},
 {speaker:'zero',line:pair('В старой корзине есть что-то подозрительное. Я проверил её. Ну… почти. Твой ход.','Something smells funny in the old cart. I checked it. Well… mostly. Your move.'),inspect:true},
 {speaker:'zoe',line:pair('Вот и первая улика: цена меняется в конце. Почему покупатели уходят — пока не знаем. Давай разберёмся вместе.','Our first clue: the price changes at the end. We don’t know why shoppers leave yet. Let’s figure it out together.')},
];
export const endStory=s=>({...s,storySeen:true,storyStep:0,view:'world'});
export const replayStory=s=>({...s,storyStep:0,view:'prologue'});
export function nextStory(s){return s.view==='prologue'&&s.storyStep<story.length-1?{...s,storyStep:s.storyStep+1}:s}
export const zeroWelcome=pair('Семнадцать логотипов. Ни одного заказа. У нас есть над чем работать.','Seventeen logos. Zero orders. Looks like we have work to do.');
export const zeroDone=pair('Записал! В этот раз не на салфетке.','Saved it! Not on a napkin this time.');
export const zeroHint=pair('Так, включаю режим детектива.','Right, detective mode activated.');
