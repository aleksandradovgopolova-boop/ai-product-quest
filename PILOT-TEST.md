# ZOE & ZERO — закрытый пилот / closed pilot

## Действующий протокол — кандидат v0.30.13 (26 декабря 2026)

**Статус: v0.30.13 — технический кандидат, не развёрнут; ранее одобренная v0.30.2 — приватный стенд владельца.** История ниже описывает прежние сборки; её числа и старые инструкции не являются текущими критериями. До приглашений записать точный SHA и фактически развёрнутую версию.

- Состав: 18 обязательных миссий, 6 глав, 54 решения, 180 XP, 18 заданий на повторение и 18 необязательных артефактов собственного проекта. Маршрут на 21 день включает три гибких дня; рынок и дополнительные мини-игры не дают XP. Учебные данные и симуляции не являются реальной аналитикой или запуском продукта.
- Технический baseline v0.30.2: [CI 51938733556](https://github.com/aleksandradovgopolova-boop/ai-product-quest/actions/runs/51938733556), 239 модульных тестов и 2072 браузерные проверки прошли. Для v0.30.5 — [CI 51953456891](https://github.com/aleksandradovgopolova-boop/ai-product-quest/actions/runs/51953456891): 248 тестов и 2072 браузерные проверки прошли. Для v0.30.6 — отдельная проверка CI.
- До допуска: согласовать аудиторию/приватный доступ и обновление стенда; проверить полный учебный маршрут, обе локализации, реальные мобильные браузеры, медленную сеть, визуальную непрерывность и звук по RELEASE-ART-QA.md. Не выдавать локальный Chromium за реальное устройство или пользовательское исследование.
- Гостевой сценарий: прогресс хранится в данном браузере. При первом входе игрок явно выбирает перенос или новый старт, гостевой прогресс остаётся отдельным. Аккаунт хранит профиль, прогресс и сохранённые записи в Supabase. Проверить фактический вход GitHub и Google (Google пока не настроен), восстановление сессии, разделение двух аккаунтов, выход, конфликт сохранений, скачивание копии. Не использовать пароли/секреты в учебных записях. До проверки аккаунтов не приглашать участников в аккаунтный пилот.
- Проверить скачивание JSON профиля и сохранённого облачного прогресса, отдельную локальную копию несинхронизированных правок и изоляцию двух аккаунтов. Процедура удаления описана в ARCHITECTURE.md: до приглашений назначить модератора, согласовать приватный канал, провести проверку на отдельном тестовом аккаунте с явным разрешением. Самообслуживание не реализовано; фактическая приёмка остаётся открытым гейтом. Отзыв о пилоте добровольный, не отправляется автоматически; диагностический контекст по умолчанию выключен.
- Формат первой сессии: 3–5 добровольцев, 20–30 минут, ненаводящие задания из раздела 4 и интервью из раздела 5. Не требовать пройти все 18 миссий за одну сессию; проверять продолжение и перенос навыка отдельно. Реальные участники ещё не тестировали кандидат.

### Вводная реплика RU
«Спасибо, что пробуешь ZOE & ZERO. Это ранняя версия курса из 18 миссий. Мы тестируем игру, а не тебя. Можно ошибаться, делать паузу, пропускать вступление и остановиться в любой момент. Попробуй самостоятельно разобраться в первом задании. Без аккаунта прогресс остаётся в этом браузере; в аккаунте профиль, прогресс и сохранённые записи проекта синхронизируются с облаком. Не добавляй секреты в записи. Отзыв можно добровольно скопировать или скачать — он не отправляется автоматически.»

### Opening script EN
“Thanks for trying ZOE & ZERO, an early course with 18 missions. We are testing the game, not you. You can make mistakes, pause, skip the introduction or stop at any time. Try the first activity on your own. Without an account, progress stays in this browser; with an account, your profile, progress and saved project notes sync to the cloud. Do not put secrets in notes. You can choose to copy or download feedback; it is not sent automatically.”

---

## Архив предыдущих версий / Historical protocol (not current instructions)

## Candidate update — v0.24.0 (2026-12-24)

Current candidate: ZOE & ZERO, 18 missions in six chapters, 54 decisions, 180 XP, 18 recall tasks and optional personal project drafts. Production and launch exercises are simulated, not real deployments or analytics. Guest progress is local; account sync is a separate opt-in flow awaiting real OAuth configuration. Three flexible days are suggested, not three additional playable missions. The historical v0.8 pilot instructions below refer to an earlier private build and its 9-mission scope.

QA: Node route checks cover both languages, evidence gates, wrong answers, serialized checkpoints, XP and mastery. The old browser harness generated invalid v3 fixtures with an empty earned ledger; fixed the two fixtures to use v2 migration, and added valid v3 ledger fixtures for the new labs. Browser execution was attempted with installed Playwright, but Chromium executable was missing; the isolated remote browser could not connect to the local preview. No responsive/visual sign-off, real account test or participant test is claimed. Repeat the loopback harness at all listed viewport sizes when a browser is available; do not run the harness on the published origin.

**Кандидат:** First Playable 0.8.0 (перед тестом зафиксировать фактически развёрнутую версию и commit, не подменять измерения целями). **Статус:** план и критерии приёмки; результатов пользовательского тестирования пока нет.

## 1. Цель и допустимый объём

Проверить, понимают ли новые игроки историю Зои и Зеро, находят ли первую миссию без помощи, понимают ли причинную обратную связь и сохраняется ли прогресс. Отдельно проверить, не мешают ли иллюстрации, анимация, звук и загрузка.

Текущий first playable: 7 локаций на карте, **12 доступных миссий в четырёх главах**, 36 решений, 12 карточек, отдельное повторение навыков; максимум 120 XP. База — необязательное взаимодействие с Зои и Зеро и знакомство с ролями. Не все 7 локаций открываются: Энергоблок и Причал пока обозначены как «В разработке». Это не полный 21-дневный курс.

Прогресс хранится в localStorage данного браузера/профиля, без аккаунта и синхронизации; приватный режим, другой браузер или очистка данных могут означать отдельный или утраченный прогресс. Смена RU/EN и обычное обновление страницы не должны сбрасывать его. Прототип корзины, репозитория и проверки кода — учебные симуляции, не реальные магазины/GitHub/AI-агенты. Нет удалённой аналитики, командного режима, платежей или голосовой озвучки. Движение персонажей — короткие позовые атласы, не финальная скелетная анимация.

## 2. Допуск до 25 декабря (до приглашений)

- [ ] Владелец подтверждает конкретный состав аудитории/способ доступа. Проверить ссылку напрямую в изолированном профиле выбранного участника. Не переводить площадку в public и не расширять права без разрешения.
- [ ] Зафиксировать исходную версию сайта, результаты `npm test`, открытые пункты `RELEASE-ART-QA.md` и ответственного за исправления.
- [ ] Проверить холодный старт на Desktop и реальном мобильном браузере (iOS Safari/Android Chrome, если доступны); проверить оба языка, клавиатуру, уменьшенную анимацию, выключенный звук.
- [ ] Проверить, что игровой прогресс сохраняется после reload и возврата на карту, а неверный ответ не блокирует продвижение и не отнимает XP.
- [ ] Проверить, что «Отзыв о пилоте» в Настройках доступен, диагностический контекст выключен по умолчанию, экспорт недоступен до согласия, копирование/скачивание происходит только по явному действию. Нет прямой отправки или скрытой телеметрии.
- [ ] Проверить все 9 миссий отдельным прогоночным профилем: открыть главы последовательно, закончить миссии, получить 9 карточек и 90 XP, повторить навык без дополнительного XP.
- [ ] Если экран не загружается, пропадает прогресс, пользователь не может продолжить или контекст отправляется без согласия, приглашения паузим до устранения. Известные ограничения заранее перечислить модератору, а не скрывать.

## 3. Формат

Рекомендация: 3–5 добровольных участников с разным опытом в разработке, включая новичков; это качественное исследование, не статистически репрезентативная выборка. Планируемая сессия 20–30 минут: 5 минут вводной части, 15–20 минут свободного взаимодействия, 5 минут интервью. Дополнительный проход всех девяти миссий — опционально, отдельная сессия около 40–60 минут (примерно 39 минут заявленных игровых заданий плюс навигация, чтение и разговор). Не заставлять участника заканчивать курс за один присест.

**Модератор:** собирает добровольный отзыв и наблюдения, не подсказывает ответы. Запись экрана и голоса только отдельно и явно согласованным способом; по умолчанию достаточно обезличенных заметок. Не просить у участников пароли, токены, личные контакты или историю браузера. Не вписывать в результаты идентификаторы аккаунтов/приватные ссылки. Никаких автоматических рассылок. Не сбрасывать чьё-либо существующее сохранение ради теста: для новичков использовать отдельный профиль по согласованию.

### Вводная реплика RU

«Спасибо, что пробуешь Buildworld. Это ранняя версия: девять миссий в трёх главах, дальше карта ещё строится. Мы тестируем игру, а не тебя. Можно ошибаться, делать паузу, пропускать вступление и остановиться в любой момент. Попробуй действовать самостоятельно; если хочешь, говори вслух, чего ожидаешь. Я не буду подсказывать, пока это не станет необходимым. В этой игре прогресс хранится только в твоём браузере. Если захочешь поделиться отзывом, его можно добровольно скопировать или скачать, после чего ты сам решишь, кому его передать. Ничего сама игра не отправляет.»

### Opening script EN

“Thank you for trying Buildworld. This is an early version: nine missions in three chapters; the rest of the map is still being built. We are testing the game, not you. You can make mistakes, pause, skip the opening, or stop at any time. Try things on your own and, if you like, think aloud about what you expect. I will avoid helping unless you need it. Your progress stays in this browser. You can choose to copy or download feedback afterwards and decide whether and with whom to share it. The game does not send it automatically.”

## 4. Ненаводящие задачи модератора

| Шаг | Задание игроку (RU / EN) | Что наблюдать, не озвучивая |
|---|---|---|
| 1 | «Открой игру. Что, по-твоему, здесь можно сделать?» / “Open the game. What can you do here?” | С первого взгляда ясна цель; заметен вход; не нужно объяснять кнопку. Отметить ожидание видимого текста/действия и когда появилась иллюстрация; не называть точное LCP без инструмента. |
| 2 | «Начни, как тебе удобно.» / “Start however you like.” | Вступление ясно, интрига с корзиной понятна, участник может перейти дальше или пропустить. Если пропустил добровольно, это не ошибка. |
| 3 | «Попробуй самостоятельно выполнить первое задание.» / “Try to complete the first activity on your own.” | Нашёл первый доступный этап, понял задачу, заметил подсказку/проверку и обратную связь. Ошибка естественно ведёт к следующей попытке. Если без ошибок, не провоцировать ошибку искусственно, отдельный QA-прогон проверит её. |
| 4 | «Вернись на карту и найди, чем можно заняться между миссиями.» / “Return to the map and see what you can do between missions.” | Находит Базу, взаимодействует с Зои/Зеро, может дать пять или попросить поддержку; это необязательно и не влияет на XP. Следующее учебное действие остаётся понятным. |
| 5 | «Обнови страницу, а затем вернись к игре.» / “Refresh the page, then continue playing.” | Сохранение остаётся. Не сбросить прогресс и не перепроходить вступление по принуждению. |
| 6 | «Если хочешь, попробуй другой язык или отключи звук/уменьши анимацию.» / “If you like, try another language, mute sound or reduce motion.” | RU/EN последовательны; элементы доступны мышью/клавиатурой; настройки не ломают состояние. Предпочтение пользователя не оспаривать. |
| 7 | «Если захочешь оставить отзыв, найди удобный тебе способ.» / “If you want to leave feedback, find a way that works for you.” | Модератор не просит включать технический контекст и не копирует отчёт без явного согласия. Участник понимает, что отчёт остаётся локальным до явного обмена. Отказ не считается сбоем. |

Вопросы при необходимости (без указания правильного ответа): «Что ты ожидаешь, если нажмёшь сюда?», «Что сейчас произошло?», «Как бы ты сделал следующий шаг?». При блокировке записать момент, спросить согласие на помощь, подсказать минимально необходимое. Не изменять ответы за участника.

## 5. Завершающее интервью (5 минут)

- Что ты понял об игре в начале? Чем, по-твоему, Зои и Зеро занимаются?
- Где было легко/трудно понять следующий шаг? Покажи один конкретный момент.
- Что удерживало внимание, а что мешало (текст, темп, звук, движение, интерфейс)?
- Какую помощь ты заметил, и хотелось ли ей воспользоваться?
- Что заставило бы тебя вернуться к следующей миссии? Что остановило бы?
- Одно изменение, которое ты хотел бы увидеть первым?
- По желанию два рейтинга 1–5 (понятность и желание продолжать) + короткий комментарий в «Отзыв о пилоте». Никакие ответы не обязательны.

**Optional EN follow-up:** “What did you think the game was about? What was easy or hard to understand? What made you want to keep going, or stop? What one change would help most?”

## 6. Обезличенный лист наблюдения

| Поле | Запись |
|---|---|
| Код сессии | P01 / P02 / … (назначает модератор, без привязки к имени) |
| Версия | Подтверждённая версия; язык; экран/тип устройства (мобильный/desktop, при желании браузер как категория) |
| Первое действие | Самостоятельно / с подсказкой / отказался / блокировка; наблюдение отдельно от предположения |
| Первая миссия | Завершена / не завершена; причина своими словами; пример непонятного текста |
| База и настройки | Что попробовал добровольно; видимый эффект и удобство выхода |
| Сохранение после reload | Да / нет / не проверено |
| Арт и звук | Какие конкретные сцены радовали/мешали; клиппинг, задержка, дубли/скачок визуала, звук без согласия |
| Отзыв | Не делился / по собственному согласию скопировал или скачал; содержание только если добровольно передано |
| Помощь модератора | Точный шаг и время/порядок; задача «самостоятельно» не засчитывается после помощи |
| Завершённые задачи | Только фактически проверенные; отказ/не проверено не равны неудаче |
| Цитаты | Короткие, обезличенные; согласованные для дальнейшего использования |

Встроенный отчёт сохраняется только в памяти текущей страницы до копирования/скачивания человеком. Не пересылать его автоматически. Участник выбирает, передавать ли текст или файл вручную по отдельно согласованному каналу пилота. Модератор фиксирует результаты отдельно и хранит их в одобренном доступе, не расширяя аудиторию.

## 7. Приоритеты и решение после пилота

- **P0 / stop:** первый экран или миссия недоступны; действие не работает; потеря/повреждение XP или прогресса; приватность/согласие нарушены; ключевой путь не доступен клавиатурой/сенсорным управлением. Исправить и повторить сценарий до расширения аудитории.
- **P1:** игрок не понимает ключевой переход, систематически просит подсказку модератора, интерфейс конфликтует с RU/EN, мобильный клиппинг, слышимый/видимый отвлекающий дефект. Исправлять до следующего набора игроков, особенно если повторилось у нескольких.
- **P2:** стилистическое предпочтение, новая идея сюжета/выразительности, дополнительные жесты или звук, улучшения второстепенного экрана. Сохранять как кандидаты; не откладывать устранение P0/P1 ради новых концептов.

**Решение:** дать **GO** на следующую малую итерацию только при отсутствии открытых P0 и проверенном доступе, сохранении, входе в первую миссию и opt-in экспорте. Для P1 согласовать конкретные правки и повторную проверку. Если фактических участников ещё не было, статус «технический прогон», не «пилот пройден». Не обещать запуск полной версии по результатам двенадцати миссий. Отмечать количество реально пройденных сценариев и причины прекращения, не выдавать наблюдения на 3–5 участниках за репрезентативные метрики.

## 0.8.0: дополнительный технический сценарий
На сохранении из 0.7.1 (9 пройденных, 90 XP) открыть Обсерваторию; пройти первое задание. В «Поймай баг» дважды запустить симулятор, до исправления 1/3, после 3/3; проверка ответа недоступна до обоих запусков. Проверить смену языка, узкий экран, повторную загрузку, отсутствие потери старых XP. Сохранить карточку регрессии и пройти release gate. Участник может закончить первую миссию и не проходить эту главу за одну сессию.

Технический прогон 24 декабря: 46/46 Node-тестов и 168/168 браузерных проверок (360, 390, 768, 1440 px, RU/EN). Проверены титульный экран, пролог, карта, ошибка/повтор, база, Кодекс, практика, настройки, добровольный отзыв, симулятор до/после, блокировка ответа, начисление XP и ширина экранов. Это не пользовательский пилот и не замер производительности на реальном устройстве или медленной сети.

## 0.9.0 — personal project & emotional loop, 24 December
Technical QA: 54/54 Node tests and 312/312 browser assertions across 360, 390, 768 and 1440 px, RU and EN. Verified project editor, input escaping, explicit save, reload, locale-independent user text, edit/delete without XP changes, export button gating, optional plan reset and correct/incorrect sequence, chapter album, high-five layout, separate audio settings; also the prior campaign regression and race simulator. Markdown generation is covered by unit tests; actual external file use and real-device listening remain pilot tasks. No real participant results.

### 0.10.0 game shell
57 unit tests pass. Managed browser preview: 368 assertions, zero failures across RU/EN and 360×800, 390×844, 768×1024, 1440×900. Includes title/prologue settings access, locale changes without resetting the introduction, modal background inertness including dock, restored gear focus, persisted channel preferences, navigation, mission retry, quality gate and project artifacts. Desktop map and settings visually inspected. Not a substitute for actual player testing.

### 0.11.0 scene mode
57 unit tests pass. Final managed browser preview: 392 assertions, zero failures across RU/EN and 360×800, 390×844, 768×1024, 1440×900. New checks verify no intersections between waypoint targets or with the default ribbon/dock, route disclosure and accessible list alternative. Desktop map and mission scene visually inspected after changes. No real-player testing yet.

### 0.12.0 field kit
61 unit tests pass. Browser preview: 464 assertions across four viewports and both languages, zero failures. New checks cover gear dialog, enabled/disabled context, focus restoration, non-mutating clue, explicit hint toggle, and earned-artifact direct editor. Desktop map and gear dialog visually inspected. Two new sprite sheets total about 141 KB compressed; no new runtime dependency.

### v0.13.0 wearable update
61 Node tests passed. Browser harness: 512 checks passed, 0 failed across 360/390/768/1440 px and RU/EN; verifies role differences, layer differences, focus return, zero progress cost, read-only mid-mission and earned artifact edit. Visual inspection of gear inventory and headphones debrief completed on desktop after adding the atlas.

### v0.13.1 location-list layout regression
Reproduced the screenshot issue in the list-mode CSS: ineffective inset on a normal-flow list with inherited 100% height. A dedicated list-mode layout limits the panel to 560px, respects the HUD/objective and mission ribbon, and scrolls within the available stage on constrained desktop viewports. Added geometry, row sizing, selection and switch-back checks at 360×800, 390×844, 768×1024, 1280×720, 1440×900, 1920×1080 in RU and EN. 840 browser checks passed, 61 unit tests passed. Desktop visual QA of both modes completed.

### v0.14.0 full-bleed world
61 Node tests pass; 852 browser checks passed at 360×800, 390×844, 768×1024, 1280×720, 1440×810, 1920×1080 in RU/EN. Test legacy mapList saves, full desktop width, 3:2 art proportions, markers inside stage with no overlap with objective/ribbon/dock, selection and single contextual action. Visually reviewed desktop map, triggered Zero's optional response, and confirmed the compact quest HUD.

### v0.15.0 integrated design pass
61 Node checks and 1104 browser checks passed, six viewports 360×800, 390×844, 768×1024, 1280×720, 1440×810, 1920×1080 × RU/EN. New assertions cover modal bounds/overflow, action hierarchy, accessible progress and Zero response. Manually inspected desktop full-bleed map, equipment inventory, practical mission with both race variants, and receipt with earned XP/artefact. Real user playtest and motion/illustration production are not yet performed.

### v0.16.0 — reactions and chapter handoffs
- 67/67 Node tests; 1,176/1,176 isolated browser assertions across 6 viewports × RU/EN (reduced motion, audio muted for regression).
- Chapter handoff opens only on an explicit action after a chapter receipt; Escape returns to the map, with no XP change. No new progress gate.
- Ring/glasses contextual poses (generated original art; only consistent cells used) and companion dialogue. Headphones retains approved art. Three generated SFX edits, selected on deliberate gadget actions. No new music.
- Full character rigs, human playtesting and subjective audio mix review are not represented by these tests.

### v0.17.0 — solo founder workshop and art pipeline
- 86/86 module tests, 1,296/1,296 local browser assertions, six viewports × RU/EN (muted, reduced-motion campaign regression). New checks cover draft board counts, challenge wrong/correct/replay, zero XP or artifact mutations, catalog metadata and reduced-motion computed CSS.
- Opened internal Asset Studio and inspected actual stage screenshot at high-five start and settled pose; toggle showed static reduced-motion pose. Bodies and face displayed, no screenshot proof of frame-accurate palm contact. Legacy fractional Zero atlas and inconsistent separate room stills remain tracked visual debt.
- New scope illustration is a separate studio scene, not a new room angle. Raw generation source preserved outside dist. Two unused old alpha plates moved outside dist byte-for-byte, so not fetched or packaged as runtime assets; no references in shipping code.
- Asset integrity check and generated motion CSS freshness check pass. No measured real-device load time or actual user playtest; no new audio or full skeletal rig.

### v0.18 articulated Zero pilot — 24 Dec 2026
- Automated tests: 96/96 PASS. Asset gate 30 assets, 2,764,762 bytes; opening asset list unchanged at 768,602 bytes. Existing fractional zero-walk atlas tolerance warning remains.
- Browser isolated smoke: 1,344 PASS, 0 FAIL, DONE at six viewport sizes 360×800, 390×844, 768×1024, 1280×720, 1440×810, 1920×1080, RU and EN. Checks added for playground width, loaded atlas, consecutive actions preserving XP, exit focus.
- Actual browser screenshots: ready idle, wave with changing shoulder/elbow and face, corrected leg joint overlap, laugh. Existing room is not modified. No claim of measured device FPS or finished Zoe rig; subjective art quality and normal-motion timing on real low-end devices remain to validate.

### v0.19 idea beat — 24 Dec 2026
- Unit/integration and asset checks: 104/104 PASS; 30 registered assets, 2,764,762 bytes, opening asset accounting unchanged (768,602 B). Existing fractional atlas warning. Candidate excluded from production; QA stage copies then removes both candidate files successfully.
- Browser Asset Studio observation before final candidate isolation: normal start/settle and reduced-motion screenshot of the new hybrid scene (existing Zoe sprite and newly articulated Zero). Both visible, same room, approximately 45–46% relative height and aligned feet. No new room artwork; dialogue copy RU/EN covered by automated tests.
- Final browser reload was declined by browser URL policy; no attempt to bypass. Thus the full 12-viewport/language browser smoke has **not** been run on v0.19; tests added to the QA harness for next run. No claim of final visual approval of rigged Zoe, who is internal QA only. Existing stable production sprites remain in place.
- Tests exercise normalized acting phases, finite clip, 120-sample joint/crop bounds, planted feet, reduced motion, independent facial changes, loader fallback, stale callback cancellation and no candidate atlas load by default.

### v0.20.0 — grounded steps and shared face
- 111/111 Node tests pass. 30 registered assets, 2,764,762 bytes; 768,602 registered opening bytes unchanged. Existing fractional legacy Zero atlas warning. Motion CSS and manifest checks pass.
- 1,392 PASS, 0 FAIL, DONE in isolated in-browser harness, six viewports × RU/EN. Fourth playground action, exclusive selected action and replay without XP changes covered; idea rig and chapter regression included.
- Manual browser: Russian playground rendered, settings switched from reduced motion to full, new action selected and dialogue updated while XP stayed 110. Internal Asset Studio candidate inspected; neck and waist repair was present, but stiff symmetric legs and conspicuous segmented trouser silhouette keep it below art acceptance. No Zoe candidate in published runtime or new art/audio. No real-device FPS/audio mix or human user study.

## Candidate update — v0.25.0 (2026-12-26)

- 21 suggested days in three switchable weeks, 18 scored missions; optional first-day team drill and Market, day 14 review and day 21 project. No timer, mandatory calendar gate or extra scored XP.
- Market opens from the map and route. Four bilingual scenarios with retry and feedback; no dedicated location illustration yet. Team drill has three scenarios. Scene state is transient, existing progress is preserved.
- Observed: `npm run verify` passed, 200 tests passed, release boundary verified, 30 registered assets (2,764,762 bytes) and motion catalog verified. Pre-existing fractional Zero walk atlas warning remains.
- Added browser QA assertions for route weeks, focus return, team and Market navigation, feedback and unchanged XP. Not executed: local Chromium launcher points to a missing binary. Desktop/mobile layout and marker geometry still need actual browser acceptance. No deployment, OAuth configuration or user testing in this iteration.

## Candidate update — v0.26.0 (2026-12-26)

Market profile opens the existing project editor, uses an optional localized seven-field scaffold as placeholder rather than silently saving template text, and exports user-authored hypotheses only. Local edit/delete/round-trip, historical note compatibility, escaped text and account pending snapshot isolation covered in automated tests. Launch evidence review links editable notes only and never claims real product readiness. No XP or authored mission changes.
Observed: npm run verify passed (213 tests, release guard, 30 assets and motion catalog). Browser QA harness now covers Market draft creation, editor close focus, actual mission-only draft count and the optional project surfaces. Not executed: local Chromium executable unavailable. Real OAuth, visual acceptance, dedicated Market illustration, and production rollout still pending. No newly generated art or sound in this candidate.

## Candidate update — v0.27.0 (2026-12-26)

Two original practice labs (three decisions each): bottom-up TAM/SAM/SOM with fictional buyer counts, conversion, capacity and annual contract value; customer discovery with a neutral interview, observation/hypothesis distinction and a next experiment. Explicitly not actual market revenue, user research or forecasts. No XP, save schema, mission ID or gate changes. Navigation is optional and supports native controls/keyboard and free retry. Market has a new candidate environment plate (960×540, 114820 bytes, not preloaded on entry to the game); visually reviewed at full image and 360-pixel scale, no characters, logos or text, existing canonical world/room/character assets untouched. Source PNG is kept separately under art/source. Runtime uses the registered WebP.
Observed: npm run verify passed (221 tests, release guard, 31 assets and motion catalog; 2,879,582 asset bytes, 768,602 opening bytes). Existing Zero walk fractional atlas-cell warning unchanged. Browser QA harness extended with both optional labs, back-navigation and unchanged campaign progress; local Chromium binary remains unavailable, so desktop/mobile interaction and final visual acceptance are not claimed. No production deployment.

## Candidate update — v0.28.0 (2026-12-26)

Added the bilingual task dispatcher and personal AI-agent work order export, compact practice rows with unmastered recall first, Escape return from practice, native Market guide disclosure preservation, and unsaved name feedback. No XP, asset, dependency or database schema changes. Browser harness extended to exercise selected artifact and correct parallel schedule; not executed because local Chromium is unavailable. No real AI execution or OAuth testing. Automated verification: 231 tests, 31 registered assets; existing fractional Zero walk atlas warning unchanged. No deployment.

## Candidate update — v0.29.0 (2026-12-26)

Six optional chapter high-five exchanges, saved-vs-unsaved project editor recovery controls, account action guards, browser unload warning, read-only raw pending-draft export after invalid/unsupported local recovery. Guest and owner scope remain separate; no database migration or changes to live Auth. Raw recovery cannot adopt or delete data. Existing chapter illustration/audio reused; no new animation or asset files. Automated verification: 238 tests, release guard, 31 assets and motion catalog; existing fractional Zero walk atlas warning unchanged. Browser harness extended for temporary-editor resume/discard and high-five without XP, but not executed (the Chromium launcher is installed, but its actual binary is missing). Real OAuth, crash recovery and desktop/mobile visual acceptance remain unverified. No deployment.

## Candidate update — v0.30.0 (2026-12-26)

Finish the learning route with an optional replayable finale, actual completed and authored-draft counts, and a direct transition to My project. Explicitly distinguish learning progress from real product release. Only configured GitHub provider is offered; Google is not yet configured. Existing assertion suite updated in place, no separate test matrix or new dependencies/assets. Previous PR #27 CI run 51930121489 executed the existing browser harness successfully (2016 assertions). New candidate browser acceptance pending CI. No release merge/deployment or live SQL migration.

## Candidate update — v0.30.1 (2026-12-26)

Read-only cloud backup in account recovery, guarded by current owner/game/schema and a fresh read; no local or remote mutation. Correct discovery recall observation wording in RU/EN. Existing account UI assertions updated in place, no new suite or dependency. CI verification pending; real OAuth and recovery on an authenticated device remain unverified.

## Candidate update — v0.30.2 (2026-12-26)

Prior v0.30 CI 51931008633 passed 2024 browser assertions. Dedicated Supabase registered-game migration applied after owner approval, existing rollback-only SQL test passed, fixture counts returned to zero, and security advisors returned no findings. Legacy prototype saves on the same origin are offered as raw local backup via guest settings; no automatic conversion, and no data is modified. Actual OAuth, visual/hosted acceptance and release approval remain pending.

## Candidate update — v0.30.4 (2026-12-26)

Added bilingual explicit recovery from a failed remembered sign-in. Test fixtures cover malformed record, offline refresh, newer-tab replacement, failed removal and untouched progress/drafts. Existing sign-in and browser suites still required; no live OAuth, real-device or hosted acceptance claimed. No database/hosting/access changes.

## Candidate update — v0.30.5 (2026-12-26)

Local npm run verify passed 248/248 tests, 108 regular release files, 31 registered assets and motion catalog. New targeted regressions cover exact raw archival, guest/owner isolation, foreign and changed records, full storage, failed removal, pre-existing archives, explicit bilingual confirmation, and a rejected remembered refresh token whose local removal fails. No live OAuth, actual archive download, real-device visual acceptance or cloud account end-to-end claim. Existing fractional atlas warning remains. No deployment.

## Candidate update — v0.30.6 (2026-12-26)

Explicit account data export (persisted profile + current game's cloud save) and operator-only account deletion procedure. Added targeted transport/UI regressions: owner/game checks, missing rows, failed reads, credential field exclusion, RU/EN availability. Full verification via existing PR CI; no real OAuth, actual downloaded file, live deletion or hosted acceptance claimed. No deployment or live DB change.

Independent review of #34 at exact HEAD `617b1d53b82815e4119658b2eed35eeaba522a58` (reported by coordinating reviewer): 28/28 existing account-client/UI tests and 3/3 isolated owner/session-change and foreign-second-row tests passed. Before any deletion, inventory all account-owned rows including unsupported legacy games, arrange an agreed backup of omissions or obtain explicit consent to the loss, and verify that a separate control account remains untouched. Export covers only the selected game; see operator gate in ARCHITECTURE.md. No private-site, real OAuth or actual deletion validation.

## Candidate update — v0.30.7 (2026-12-26)

The 21-day route now distinguishes completed missions awaiting recall from already recalled missions, while both remain replayable; the summary shows recalled versus completed missions. Both locales are supported and course order, gates, XP, saved state and authored IDs are unchanged. No new assets, dependencies, migration or service changes. Local npm run verify passed: 252/252 tests, release guard, 31 registered assets and motion CSS; existing fractional Zero walk atlas warning remains. Independent targeted review reported 7/7 course-route tests and no blocker in the route or deletion runbook; main and the merged #30 head have identical trees. Existing browser CI remains required; no deployment, hosted, real OAuth, actual deletion or participant acceptance claimed.

## Candidate update — v0.30.8 (2026-12-26)

Two bounded first-session fixes: the canonical intro asset decoder shares one in-flight attempt and permits recovery on a later render or online event after failure, instead of keeping a rejected decode cached for the entire session. Dialogue and navigation remain independent of artwork; successful decoding is cached. The world progress indicator uses one automatically sized column per mission rather than the old 12-column layout; all 18 marks fit in one row. No new assets, dependencies, schema, authored IDs or XP changes. Existing intro unit suite and browser geometry harness extended. Actual CI evidence recorded in the draft PR; throttled real-device load, visual acceptance and OAuth remain separate gates.

## Candidate update — v0.30.9 (2026-12-26)

Pilot feedback now distinguishes Market/mini-games, project artifacts and account sign-in from other blockers. The existing opt-in screen allowlist recognizes Market. Reduced-motion diagnostics reflect OS or in-game preference; guest-save status reflects both persistence stores and is omitted in account mode (it cannot establish cloud health). No identifiers, additional diagnostic fields, telemetry, automatic upload, new dependencies, assets or save schema. Current brand used in the feedback filename. CI evidence is recorded in the draft PR; actual account/participant acceptance remains unverified.

## Candidate update — v0.30.10 (2026-12-26)

Keyboard modal handling now skips hidden/disabled/inert controls, keeps focus in a busy dialog even when no controls are enabled, and restores direct cover sign-in focus on close. Account close has a localized accessible name. The finale displays the number of recalled active skills and offers optional recall when any remain; no progress mutation, score or schema change. Existing browser harness checks visible-only Tab wrapping and guest account-dialog focus; existing unit assertions cover the localized label and finale counts/actions. See draft PR for actual CI evidence. No hosted, real OAuth, assistive-technology or visual acceptance claimed.

## Candidate update — v0.30.11 (2026-12-26)

Independent review reported a concrete race at #36 exact ae8ff9f5631f7d0d9561d4be1923458b42784680, confirmed present at #38: a reconnect arriving before a pending intro decode rejects is lost. The current intro mount now records a single deferred reconnect, consumes it after failure only if the exact scene is still mounted and online, and does not recursively retry on failure. Cover prewarming and renders still share the single loader. A single deferred fixture covers successful retry, repeated event coalescing, retry rejection, offline and stale scene. Independent #38 review also reported a high-five result focus regression: its intentionally focused tabindex=-1 result was treated as outside the modal. Tab/Shift+Tab now move to the nearest visible enabled stop in the respective DOM direction, preserving loop and busy-dialog fallback. The existing chapter handoff browser scenario checks both directions. Finale review reported no findings; no redundant finale or layout suite added. No layout, asset, state, XP or service changes. Independent #37 review reported opt-in/allowlist retained, guest-save status omitted in account mode, no new fields or automatic send; live account-mode download, OAuth and participants remain unverified. No merge or deployment.

## Candidate update — v0.30.12 (2026-12-26)
Original reference-driven map and first mission pass. Existing illustration inspected directly; all eight waypoint coordinates unchanged. Landmarks retain their own icon instead of turning into identical locks/checks; status seals and current chapter styling preserve meaningful labels and accessibility. Selecting locations previews their story purpose rather than repeating a generic locked line. Opening and mission copy distinguish the shop owner and the unnamed customer. First discovery mission presents four clearly fictional checkout traces for evidence interpretation (not real analytics); no new score, state, gate, IDs, asset, dependency or service change. Local Chromium launcher cannot find its binary, so no local rendered-screen or animation approval is claimed. Existing CI browser harness includes a focused trace assertion; final visual acceptance remains pending. Reference rationale and subsequent design priorities are recorded in NARRATIVE-BIBLE.md.

## Candidate update — v0.30.13 (2026-12-26)
Each of the six mandatory chapters restores a distinct static light on the existing map, projected from its completed mission IDs; optional Base/Market do not count. Completion descriptions now identify what the player achieved in the fictional case. The shopper interview displays a scripted incoming call followed by the previously accepted question and response; it never displays the next answer early. Both views derive from existing progress and localized authored content, with no new save fields, XP, gates, assets, audio or services. Existing browser smoke and model suite extended narrowly. CI evidence belongs to the draft PR; no local browser, real-device or artistic acceptance claimed.
