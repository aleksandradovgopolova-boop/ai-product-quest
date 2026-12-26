const pair=(ru,en)=>({ru,en});
export const story=[
 {speaker:'zoe',line:pair('Привет, меня зовут Зои!','Hi, I’m Zoe!')},
 {speaker:'zero',line:pair('А я Зеро. Вообще-то я тут главная звезда.','And I’m Zero. Technically, the star of this show.')},
 {speaker:'zoe',line:pair('Да-да, суперзвезда. Мы с Зеро пообещали цветочной лавке новый сайт. Через 21 день на набережной открываются магазины. А у нас пока пропадают заказы.','Sure, superstar. Zero and I promised a flower shop a new site. The waterfront shops open in 21 days, and we’re still losing orders.')},
 {speaker:'zero',line:pair('Я всё проверил! Ну… почти. Люди кладут букеты в корзину, а потом исчезают. Посмотри.','I checked everything! Well… almost. People add bouquets to their cart, then disappear. Take a look.'),inspect:true},
 {speaker:'zoe',line:pair('Хм. Цена меняется в самом конце. Но это пока только улика. Поможешь выяснить, что пошло не так?','Hmm. The price changes at the very end. But that’s just a clue. Help us figure out what went wrong?')},
];
export const beginStory=s=>s.view==='cover'?{...s,view:'prologue',storyStep:0}:s;
export function previousStory(s){return s.view==='prologue'&&s.storyStep>0?{...s,storyStep:s.storyStep-1}:s}
export const endStory=s=>({...s,storySeen:true,storyStep:0,view:'world'});
export const replayStory=s=>({...s,storyStep:0,view:'prologue'});
export function nextStory(s){return s.view==='prologue'&&s.storyStep<story.length-1?{...s,storyStep:s.storyStep+1}:s}
export const zeroWelcome=pair('Семнадцать логотипов. Ни одного заказа. У нас есть над чем работать.','Seventeen logos. Zero orders. Looks like we have work to do.');
export const zeroDone=pair('Записал! В этот раз не на салфетке.','Saved it! Not on a napkin this time.');
export const zeroHint=pair('Пип! Лови зацепку.','Beep! Here’s a clue.');
