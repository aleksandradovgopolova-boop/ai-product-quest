const pair=(ru,en)=>({ru,en});
const card=(title,zoe,zero)=>({title,zoe,zero});
export const moments={
 garden:card(pair('Вот оно!','There it is!'),pair('Мы чуть не начали чинить не ту проблему. Хорошо, что мы остановились и посмотрели.','We nearly fixed the wrong problem. Good thing we stopped and looked.'),pair('Удаляю папку «Гениальные догадки». Ой. Она была огромная.','Deleting my “Brilliant Guesses” folder. Oof. It was huge.')),
 design:card(pair('На одной волне','On the same page'),pair('Теперь понятно, что строим и как поймём, что получилось. Держи пять!','Now we know what to build and how we’ll tell it works. High five!'),pair('Кнопку «сделай всё красиво» официально убираем.','The “make everything pretty” button is officially retired.')),
 engineering:card(pair('Первый рабочий ритм','Our first working rhythm'),pair('Смотри: не обещание, а проверенное изменение. Это твоя работа.','Look: not a promise, but a verified change. You made that happen.'),pair('Ставлю пластинку «Не сломали main». Мой любимый хит.','Putting on “We Didn’t Break Main.” My favorite record.')),
 quality:card(pair('Дело раскрыто','Case closed'),pair('Мы поймали то, что могло испортить заказ. Вот ради чего мы проверяем.','You caught something that could have ruined an order. That’s why we test.'),pair('Моя кнопка запуска всё ещё под охраной. И это, оказывается, хорошо.','My launch button is still under guard. Turns out that’s a good thing.'))
};
export const unlockedMoments=(missions,completed,chapters)=>chapters.filter(c=>Object.hasOwn(moments,c.id)&&missions.some(m=>m.id.startsWith(c.prefix))&&missions.filter(m=>m.id.startsWith(c.prefix)).every(m=>completed.includes(m.id))).map(c=>c.id);
export const recoveryLine=pair('Патч на понимание установлен. Вот это полезнее, чем просто угадать.','Understanding patch installed. That’s worth more than just guessing.');
export const projectLine=pair('О! Это уже не учебный пример. Это твой продукт.','Oh! This isn’t just a training example. It’s your product.');
const context={
 garden:[pair('Догадки — на стикеры, доказательства — в дело.','Guesses on sticky notes, evidence on the desk.'),pair('Я хотел опросить свою антенну. Зои сказала, что выборка маловата.','I wanted to interview my antenna. Zoe said the sample was too small.')],
 design:[pair('А если кнопку сделать размером с мою голову? Ладно, сначала проверим.','What if the button was the size of my head? Fine, test first.'),pair('Красиво — это приятно. Понятно — ещё лучше.','Pretty is nice. Clear is even better.')],
 engineering:[pair('Режим «не трогать main» активирован.','“Don’t touch main” mode activated.'),pair('Один агент пишет, другой проверяет. Я наблюдаю. Очень ответственно.','One agent builds, another checks. I supervise. Very responsibly.')],
 quality:[pair('Мой любимый баг — тот, который мы поймали до релиза.','My favorite bug is one we catch before release.'),pair('Воспроизведение: я сделал странность. Теперь сделаю её ещё раз.','Reproduction: I did something weird. Now I’ll do it again.')]
};
export function momentReaction(id,index){const lines=context[id];return lines?{face:index%2?'laugh':'smirk',line:lines[index%lines.length]}:null}
export const planCards=[
 {id:'scope',label:pair('Определить объём','Define scope')},
 {id:'change',label:pair('Внести изменение','Make change')},
 {id:'verify',label:pair('Проверить результат','Verify result')}
];
export function addPlan(order,id){return planCards.some(c=>c.id===id)&&!order.includes(id)?[...order,id]:order}
export const planResult=order=>order.length===3?order.every((id,i)=>id===planCards[i].id):null;
