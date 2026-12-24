// Authored adviser and evidence simulations, keyed by the stable chapter IDs.
// No live agent call; no graded-answer state or personal data is used here.
const pair=(ru,en)=>Object.freeze({ru,en});
const chapter=(link,prism)=>Object.freeze({link:Object.freeze(link),prism:Object.freeze(prism)});

export const linkRoles=Object.freeze({
 researcher:pair('Исследователь','Researcher'),
 engineer:pair('Инженер','Engineer'),
 critic:pair('Критик','Critic')
});

export const prismLayers=Object.freeze({
 observation:pair('Наблюдение','Observation'),
 assumption:pair('Допущение','Assumption'),
 check:pair('Проверка','Check')
});

export const wearableContent=Object.freeze({
 garden:chapter({
  researcher:pair(
   'Бриф: изучи обезличенную воронку по шагам и проведи интервью о последнем незавершённом заказе. Верни наблюдения, цитаты и открытые вопросы; не обобщай один случай на всех.',
   'Brief: inspect the anonymized funnel by step and interview a shopper about their last abandoned order. Return observations, quotes, and open questions; do not generalize from one case.'),
  engineer:pair(
   'Бриф: уточни, какие события уже записываются в воронке заказа. Предложи минимальный способ измерить эффект изменения, не меняя форму заказа и правила оплаты сейчас.',
   'Brief: identify which checkout events are already recorded. Propose a minimal way to measure the impact of a change without modifying checkout or payment rules yet.'),
  critic:pair(
   'Бриф: перечисли альтернативные причины отказа — цена, срок, зона доставки или ошибка. Для каждой укажи, каких данных не хватает, чтобы отличить её от остальных.',
   'Brief: list alternative reasons for abandonment — price, delivery time, service area, or an error. For each, identify missing evidence that would distinguish it from the others.')
 },{
  observation:pair(
   'Учебная воронка: покупатели прекращают заказ на шаге доставки. Это наблюдаемое поведение. Оно ещё ничего не говорит о причине.',
   'Training funnel: shoppers abandon checkout at the delivery step. This is observed behavior. It does not establish the cause.'),
  assumption:pair(
   'Возможные причины: неожиданная стоимость, неудобный срок, недоступный адрес. Одна история покупателя не показывает, насколько часто встречается каждая из причин.',
   'Possible causes: unexpected charges, an inconvenient time slot, or an unserviceable address. One shopper’s story does not establish how common any cause is.'),
  check:pair(
   'Учебный пилот: A — 10 завершённых заказов из 20; B — 12 из 20. Здесь не хватает данных о разбросе и отменах. Не путай видимую разницу с доказанным эффектом.',
   'Training pilot: A — 10 completed orders out of 20; B — 12 out of 20. Variability and cancellations are unknown. Do not confuse a visible difference with a proven effect.')
 }),
 design:chapter({
  researcher:pair(
   'Бриф: попроси участника пройти путь от выбора букета до оплаты. Запиши, где он сомневался, что ожидал увидеть и где остановился. Не подсказывай, какой экран лучше.',
   'Brief: ask a participant to go from selecting a bouquet to checkout. Record hesitation, expectations, and where they stopped. Do not suggest which screen is better.'),
  engineer:pair(
   'Бриф: уточни состояния адреса — пустой, валидный, вне зоны, запрос тарифа, ошибка сети. Для каждого опиши реакцию интерфейса, сохранив правила расчёта доставки.',
   'Brief: define address states — empty, valid, outside the delivery area, fetching a quote, and a network error. Describe the UI response for each while preserving delivery rules.'),
  critic:pair(
   'Бриф: сравни два прототипа при одинаковом букете, адресе и тарифе. Отметь, что изменилось, что осталось прежним и какие наблюдения могли бы опровергнуть нашу идею.',
   'Brief: compare two prototypes using the same bouquet, address, and delivery quote. Note what changed, what stayed the same, and what observations could disprove our idea.')
 },{
  observation:pair(
   'Учебный путь: товар → корзина → адрес → стоимость доставки → оплата. Успех заканчивается оформленным заказом, а не красивым экраном.',
   'Training flow: product → cart → address → delivery cost → payment. Success ends with a completed order, not a beautiful screen.'),
  assumption:pair(
   'Мы предполагаем, что более раннее отображение тарифа поможет покупателю понять итоговую сумму. Это пока не результат теста.',
   'We assume earlier disclosure of the delivery quote helps shoppers understand the total. This is not yet a test result.'),
  check:pair(
   'Сравни A и B при одинаковых товаре, адресе и тарифе. Проверь также адрес вне зоны: сможет ли человек понять ограничение и выбрать следующий шаг?',
   'Compare A and B with the same product, address, and quote. Also test an outside-zone address: can the shopper understand the restriction and choose a next step?')
 }),
 engineering:chapter({
  researcher:pair(
   'Бриф: прочитай README и файлы, связанные с корзиной, тарифом и оплатой. Верни карту зависимостей и три открытых вопроса перед изменением, ничего не редактируя.',
   'Brief: read the README and files related to cart, delivery quote, and payment. Return a dependency map and three open questions before editing anything.'),
  engineer:pair(
   'Бриф: предложи небольшой дифф для раннего отображения тарифа доставки. Зафиксируй входы, выходы и обработку ошибок; сохрани стабильное поведение оплаты и согласуй новые зависимости отдельно.',
   'Brief: propose a small diff for earlier delivery quote display. Specify inputs, outputs, and error handling; preserve stable payment behavior and agree on new dependencies separately.'),
  critic:pair(
   'Бриф: ревьюй предложенный дифф независимо от автора. Проверь ненужные изменения, крайние случаи, результаты четырёх учебных проверок и недостающие доказательства.',
   'Brief: review the proposed diff independently of its author. Check unnecessary changes, edge cases, the four training checks, and missing evidence.')
 },{
  observation:pair(
   'Учебный магазин — одно развёртываемое приложение; в нём разные обязанности у корзины, доставки и оплаты. Связь модулей не означает, что их нужно переписать вместе.',
   'The training shop is deployed as a single application; cart, delivery, and payment have distinct responsibilities. Connected modules need not be rewritten together.'),
  assumption:pair(
   'Малое изменение в подходящем модуле может оказаться достаточным. Проверить это нужно по контракту и реальным зависимостям, а не по уверенности агента.',
   'A small change in the appropriate module may be sufficient. Verify this against the contract and actual dependencies, not the agent’s confidence.'),
  check:pair(
   'Учебные fixture-проверки дают evidence для известных входов. Отдельно проверь связь с интерфейсом и оплатой; зелёные локальные проверки не гарантируют устойчивость всей системы.',
   'Training fixture checks provide evidence for known inputs. Separately verify the connection with UI and payment; passing local checks do not establish reliability of the whole system.')
 }),
 quality:chapter({
  researcher:pair(
   'Бриф: воспроизведи проблему на конкретных действиях, сохрани ожидаемый и фактический результат, время событий и условия. Отдели наблюдение от предположения о причине.',
   'Brief: reproduce the issue with specific actions; capture expected and actual results, event timing, and conditions. Separate observations from suspected causes.'),
  engineer:pair(
   'Бриф: сравни два сценария смены адреса: ответы тарифа приходят по порядку и с задержкой. Зафиксируй, какие данные интерфейс принимает, а какие игнорирует; не трогай несвязанные части оплаты.',
   'Brief: compare two address-change scenarios: delivery quote responses arriving in order and with a delay. Document which data the UI accepts or ignores; do not change unrelated payment code.'),
  critic:pair(
   'Бриф: оцени риски по влиянию на заказ. Приложи результаты обязательных проверок, известные ограничения, состояние интеграции и план отката; отдельно отметь непроверенное.',
   'Brief: assess risks by their impact on checkout. Include required check results, known limitations, integration status, and a rollback plan; explicitly mark unverified claims.')
 },{
  observation:pair(
   'В учебной симуляции после смены адреса позже приходит тариф для предыдущего адреса. Это наблюдаемая последовательность событий; определить источник нужно по журналу.',
   'In the training simulation, a quote for the previous address arrives after the address changes. That is an observed sequence; use the event log to locate its source.'),
  assumption:pair(
   'Возможное объяснение: более старый ответ перезаписывает новые данные. Проверь, не мешают ли также кэш, повторный запрос или состояние интерфейса.',
   'One possible explanation: an older response overwrites newer data. Check whether cache, retry behavior, or UI state also affects the outcome.'),
  check:pair(
   'Проверки компонента, взаимодействия и полного пути дают разные доказательства. Если сценарий целого заказа красный, зелёные unit-проверки не объясняют, что в нём сломалось.',
   'Component, interaction, and end-to-end checks provide different evidence. If the entire checkout scenario fails, passing unit checks do not explain what broke.')
 })
});
