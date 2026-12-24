// A deterministic, synthetic pilot comparison. No telemetry or market claims.
// Each fixture row describes a number of unique scripted participants who
// followed the same path during one observation window. Orders are test-only.
const text=(ru,en)=>Object.freeze({ru,en});
export const launchVariants=Object.freeze(['baseline','candidate']);
const group=(count,started,ordered,error=false,cancelled=false)=>Object.freeze({count,started,ordered,error,cancelled});
const cohorts=Object.freeze({
 baseline:Object.freeze([
  group(8,false,false),group(2,true,false),group(1,true,false,true),group(9,true,true),
 ]),
 candidate:Object.freeze([
  group(6,false,false),group(2,true,false,true),group(9,true,true),group(1,true,true,true),group(1,true,true,false,true),group(1,true,true,true,true),
 ]),
});
export const launchFixture=Object.freeze({
 id:'pilot-funnel',
 title:text('Учебный пилот: посчитай воронку','Training pilot: calculate the funnel'),
 explanation:text('Две небольшие вымышленные группы за одинаковое окно наблюдения. Не сравнение реального продукта и не рандомизированный эксперимент.','Two small fictional groups in the same observation window. Not a real product comparison or a randomized experiment.'),
 observationWindow:text('Один тестовый сеанс на участника','One test session per participant'),
 goal:text('Целевая метрика: доля тестовых заказов среди начавших оформление.','Target metric: share of test orders among checkout starters.'),
 guardrails:text('Допустимо: не более 10% начавших с ошибкой и не более 10% завершивших с отменой. Это условные пороги упражнения.','At most 10% of starters encounter an error and at most 10% of completed orders are cancelled. These thresholds are illustrative.'),
 errorLimitPct:10,cancelLimitPct:10,
 labels:Object.freeze({
 baseline:text('Пилот A','Pilot A'),candidate:text('Вариант B','Variant B'),
 visits:text('Участники','Participants'),starts:text('Начали оформление','Started checkout'),orders:text('Тестовые заказы','Test orders'),
 startedPct:text('Начало / участники','Starts / participants'),checkoutPct:text('Заказы / начавшие','Orders / starters'),visitPct:text('Заказы / участники','Orders / participants'),
 errors:text('Участники с ошибкой','Participants with an error'),errorPct:text('Ошибки / начавшие','Errors / starters'),
 cancellations:text('Отменённые заказы','Cancelled orders'),cancelPct:text('Отмены / заказы','Cancellations / orders'),
 }),
 decisionLabels:Object.freeze({
 reference:text('Есть исходный сигнал. Нужно больше сопоставимых наблюдений.','Initial signal only. More comparable observations needed.'),
 hold:text('Не расширяем пилот: защитные метрики ухудшились.','Hold pilot expansion: guardrails deteriorated.'),
 }),
});
// Keep the ratio and the threshold evaluation separate. Rounded display
// numbers must not be used to decide whether a guardrail passes.
const percent=(n,d)=>d?Math.round(n/d*1000)/10:null;
const within=(n,d,limit)=>d>0&&n*100<=d*limit;
function analyze(groups){
 let visits=0,starts=0,orders=0,errors=0,cancellations=0;
 for(const row of groups){
  visits+=row.count;
  if(row.started)starts+=row.count;
  if(row.ordered)orders+=row.count;
  if(row.error)errors+=row.count;
  if(row.cancelled)cancellations+=row.count;
 }
 const guardrailPass=within(errors,starts,launchFixture.errorLimitPct)&&within(cancellations,orders,launchFixture.cancelLimitPct);
 return {id:launchFixture.id,visits,starts,orders,errors,cancellations,
  startedPct:percent(starts,visits),checkoutPct:percent(orders,starts),visitPct:percent(orders,visits),
  errorPct:percent(errors,starts),cancelPct:percent(cancellations,orders),
  guardrailPass,decision:guardrailPass?'reference':'hold'};
}
export function runLaunchSuite(variant){
 if(!launchVariants.includes(variant))return [];
 return [analyze(cohorts[variant])];
}
export function launchLabReady(runs){
 // Deterministic evidence of both runs, not an external attestation.
 return launchVariants.every(id=>Array.isArray(runs?.[id])&&JSON.stringify(runs[id])===JSON.stringify(runLaunchSuite(id)));
}
