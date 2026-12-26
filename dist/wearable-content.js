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
 }),
 production:chapter({
  researcher:pair(
   'Бриф: в учебном сценарии проследи путь заказа от первого действия до подтверждения. Укажи, где заметны сбои и по каким событиям их можно обнаружить без личных данных.',
   'Brief: in the training scenario, trace a checkout from the first action to confirmation. Identify where failures are visible and which events could reveal them without personal data.'),
  engineer:pair(
   'Бриф: составь учебный план безопасной поставки: отдельное тестовое окружение и данные, минимальные права, признаки успешного запуска, ответственный за остановку и проверенный план восстановления. Не трогай реальные системы.',
   'Brief: draft a training release plan with a separate test environment and data, least privilege, success signals, an owner for stopping the rollout, and a tested recovery plan. Do not touch real systems.'),
  critic:pair(
   'Бриф: по учебному журналу проверь, что новый релиз не нарушил ключевой сценарий, а откат не приведёт к потере заказов. Отметь, каких доказательств не хватает; не объявляй систему стабильной по одной метрике.',
   'Brief: inspect the training log for evidence that the release preserves the critical journey and rollback would not lose orders. Identify missing evidence; do not infer reliability from one metric.')
 },{
  observation:pair(
   'Учебный кейс: в тестовом окружении заказ проходит. После выпуска в отдельном потоке заказов появились ошибки. Первое — доказательство только для проверенного окружения, второе — повод разбираться.',
   'Training case: checkout passes in the test environment. After release, errors appear in a separate order stream. The first is evidence only for the tested environment; the second warrants investigation.'),
  assumption:pair(
   'Ошибка могла возникнуть из-за новой версии, конфигурации, нагрузки или внешней зависимости. Сначала локализуй изменение, не угадывай причину по совпадению во времени.',
   'The error could come from the new version, configuration, load, or an external dependency. Locate what changed; timing alone does not establish the cause.'),
  check:pair(
   'В учебной ситуации сравни показатели успешных заказов, ошибок и времени ответа до и после выпуска. Проверь сохранность данных при восстановлении и только потом оцени возможность повторной поставки.',
   'In the training scenario, compare checkout success, errors, and response times before and after release. Verify data integrity during recovery before considering another rollout.')
 }),
 launch:chapter({
  researcher:pair(
   'Бриф: подготовь учебный сценарий пилота. Кого пригласить, какую задачу попросить выполнить и какой результат записать? Не заменяй фактическое поведение обещаниями участников.',
   'Brief: prepare a training pilot plan. Who should be invited, what should they try, and which outcomes should be recorded? Do not substitute participant promises for observed behavior.'),
  engineer:pair(
   'Бриф: составь минимальный набор событий для учебной первой группы пользователей; обозначь окно наблюдения, контрольные точки и ограничение доступа. Не добавляй сбор секретов и лишних личных данных.',
   'Brief: define a minimal set of events for the first training cohort, with an observation window, checkpoints, and access limits. Do not collect secrets or unnecessary personal data.'),
  critic:pair(
   'Бриф: проанализируй учебный результат пилота. Отдели метрики, наблюдения и неизвестное, предложи одну следующую ставку и критерий проверки. Не выдавай малую выборку за доказательство эффекта.',
   'Brief: assess the training pilot results. Separate metrics, observations, and unknowns; propose one next bet and a validation criterion. Do not treat a small sample as proof of impact.')
 },{
  observation:pair(
   'Учебный пилот даёт события первых участников: кто начал и кто завершил заказ, где остановился. Само количество приглашённых пользователей не гарантирует, что они получили пользу.',
   'A training pilot provides events from early participants: which started or completed checkout, and where they stopped. Invitation count alone does not show that they received value.'),
  assumption:pair(
   'Если часть участников не вернулась, мы ещё не знаем, был ли это разовый сценарий, ошибка, проблема ценности или неудобный момент. Проверяй конкурирующие объяснения.',
   'If some participants do not return, we do not yet know whether it was a one-off journey, an error, a value problem, or bad timing. Test competing explanations.'),
  check:pair(
   'В учебном отчёте сопоставь цель пилота, измеренное поведение, риски и обратную связь. Выбери одно улучшение, договорись о проверке и не скрывай неизвестное.',
   'In the training report, compare the pilot goal, measured behavior, risks, and feedback. Choose one improvement, define the next check, and leave unknowns visible.')
 })
});
