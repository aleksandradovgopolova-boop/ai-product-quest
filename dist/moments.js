const pair=(ru,en)=>({ru,en});
const card=(title,zoe,zero)=>({title,zoe,zero});
export const moments={
 garden:card(pair('Вот оно!','There it is!'),pair('Мы чуть не начали чинить не ту проблему. Хорошо, что мы остановились и посмотрели.','We nearly fixed the wrong problem. Good thing we stopped and looked.'),pair('Удаляю папку «Гениальные догадки». Ой. Она была огромная.','Deleting my “Brilliant Guesses” folder. Oof. It was huge.')),
 design:card(pair('На одной волне','On the same page'),pair('Теперь понятно, что строим и как поймём, что получилось. Держи пять!','Now we know what to build and how we’ll tell it works. High five!'),pair('Кнопку «сделай всё красиво» официально убираем.','The “make everything pretty” button is officially retired.')),
 engineering:card(pair('Первый рабочий ритм','Our first working rhythm'),pair('Смотри: не обещание, а проверенное изменение. Это твоя работа.','Look: not a promise, but a verified change. You made that happen.'),pair('Ставлю пластинку «Не сломали main». Мой любимый хит.','Putting on “We Didn’t Break Main.” My favorite record.')),
 quality:card(pair('Дело раскрыто','Case closed'),pair('Мы поймали то, что могло испортить заказ. Вот ради чего мы проверяем.','You caught something that could have ruined an order. That’s why we test.'),pair('Моя кнопка запуска всё ещё под охраной. И это, оказывается, хорошо.','My launch button is still under guard. Turns out that’s a good thing.')),
 production:card(pair('Всё под контролем','Under control'),pair('Как здорово не только построить что-то, но и знать, как это сохранить, если пойдёт не так.','It feels good to build something and know how to keep it safe when things go sideways.'),pair('Кнопка отката наконец-то полезнее кнопки паники. Никогда в ней не сомневался!','The rollback button is officially more useful than the panic button. Never doubted it!')),
 launch:card(pair('Открываем двери!','Doors open!'),pair('Помнишь, мы начинали с одного сбоя в заказах? Теперь у нас есть целый маршрут от идеи до запуска. Это мы с тобой сделали.','Remember how we started with one broken checkout? Now we have a whole route from idea to launch. We did that together.'),pair('Торжественно открываю… список того, что узнаем на следующей неделе. Ну и виртуальный конфетти-пульт, конечно.','I hereby unveil… next week’s learning list. And the virtual confetti remote, obviously.'))
};
export const unlockedMoments=(missions,completed,chapters)=>chapters.filter(c=>Object.hasOwn(moments,c.id)&&missions.some(m=>m.id.startsWith(c.prefix))&&missions.filter(m=>m.id.startsWith(c.prefix)).every(m=>completed.includes(m.id))).map(c=>c.id);
export const recoveryLine=pair('Патч на понимание установлен. Вот это полезнее, чем просто угадать.','Understanding patch installed. That’s worth more than just guessing.');
export const projectLine=pair('О! Это уже не учебный пример. Это твой продукт.','Oh! This isn’t just a training example. It’s your product.');
const context={
 garden:[pair('Догадки — на стикеры, доказательства — в дело.','Guesses on sticky notes, evidence on the desk.'),pair('Я хотел опросить свою антенну. Зои сказала, что выборка маловата.','I wanted to interview my antenna. Zoe said the sample was too small.')],
 design:[pair('А если кнопку сделать размером с мою голову? Ладно, сначала проверим.','What if the button was the size of my head? Fine, test first.'),pair('Красиво — это приятно. Понятно — ещё лучше.','Pretty is nice. Clear is even better.')],
 engineering:[pair('Режим «не трогать main» активирован.','“Don’t touch main” mode activated.'),pair('Один агент пишет, другой проверяет. Я наблюдаю. Очень ответственно.','One agent builds, another checks. I supervise. Very responsibly.')],
 quality:[pair('Мой любимый баг — тот, который мы поймали до релиза.','My favorite bug is one we catch before release.'),pair('Воспроизведение: я сделал странность. Теперь сделаю её ещё раз.','Reproduction: I did something weird. Now I’ll do it again.')],
 production:[pair('Мой план А — наблюдение. План Б — откат. План В — попроситься на ручки.','Plan A: monitoring. Plan B: rollback. Plan C: ask for a hug.'),pair('Зелёная лампочка не всё рассказывает. Поверь, я сам из лампочек.','A green light doesn’t tell the whole story. Trust me, I’m practically made of lights.')],
 launch:[pair('Я готов встречать первых гостей. Даже отрепетировал: привет! Привет! Так, перебор.','I’m ready for our first visitors. Practiced it too: hi! Hi! Okay, that’s enough.'),pair('Успешный запуск — это когда нам есть чему учиться завтра. И сегодня есть что праздновать.','A good launch means we have something to learn tomorrow, and something to celebrate today.')]
};
export function momentReaction(id,index){const lines=context[id];return lines?{face:index%2?'laugh':'smirk',line:lines[index%lines.length]}:null}
export const planCards=[
 {id:'scope',label:pair('Определить объём','Define scope')},
 {id:'change',label:pair('Внести изменение','Make change')},
 {id:'verify',label:pair('Проверить результат','Verify result')}
];
export function addPlan(order,id){return planCards.some(c=>c.id===id)&&!order.includes(id)?[...order,id]:order}
export const planResult=order=>order.length===3?order.every((id,i)=>id===planCards[i].id):null;
