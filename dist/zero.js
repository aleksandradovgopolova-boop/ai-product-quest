/** Zero's digital face and non-graded companion interaction. */
export const expressions=['idle','smirk','laugh','focus','calm'];
const pair=(ru,en)=>({ru,en});
export const reactions=[
 {face:'smirk',line:pair('У меня есть план. Это не значит, что он хороший.','I have a plan. No promises it’s a good one.')},
 {face:'laugh',line:pair('Ха! Зои говорит, что мне нельзя трогать кнопку запуска.','Ha! Zoe says I’m not allowed near the launch button.')},
 {face:'idle',line:pair('Ладно, ладно. Серьёзный режим. Почти.','Fine, fine. Serious mode. Almost.')},
];
export const gentle=pair('Не спеши. Давай посмотрим ещё раз.','No rush. Let’s take another look.');
export const faceFor=(mood,hint=false)=>mood==='celebrate'?'laugh':mood==='think'?'calm':hint?'focus':'idle';
export const reactionFor=(index,care=false)=>care?{face:'calm',line:gentle}:reactions[index%reactions.length];
