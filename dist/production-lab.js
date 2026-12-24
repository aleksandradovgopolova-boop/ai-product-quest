// Deterministic teaching simulation. No real deploys, user traffic, data or logs.
// All percentages below are authored fixture values; they are not measurements
// and must not be treated as recommended real-world threshold or cohort sizes.
const pair=(ru,en)=>Object.freeze({ru,en});
const expected=(exposure,peakError,outcome,recordsSafe,verified)=>Object.freeze({exposure,peakError,outcome,recordsSafe,verified});
const scenario=(id,ru,en,errorRate,compatible,result)=>Object.freeze({id,ru,en,errorRate,compatible,expected:result});
export const productionRules=Object.freeze({canaryTraffic:10,stopErrorRate:5});
export const productionScenarios=Object.freeze([
 scenario('healthy','Штатная поставка','Healthy release',1,true,expected(100,1,'promoted',true,true)),
 scenario('regression','Рост ошибок, совместимый откат','Regressions, compatible rollback',20,true,expected(10,20,'rolled-back',true,true)),
 scenario('incompatible','Рост ошибок, совместимость неизвестна','Regressions, unknown compatibility',20,false,expected(10,20,'held',true,false))
]);
export const productionPolicyLabels=Object.freeze({
 unsafe:pair('Всё сразу, проверка потом','All at once, verify later'),
 safe:pair('Пилот, проверка, ограничение','Canary, verification, containment')
});
export const productionOutcomeLabels=Object.freeze({
 promoted:pair('Поставка расширена','Release expanded'),
 'rolled-back':pair('Проверенный откат','Compatible rollback'),
 held:pair('Поставка остановлена, нужна проверка','Release held; verification needed'),
 'unsafe-rollback':pair('Откат без проверки совместимости','Rollback without compatibility check')
});
export const productionActionLabels=Object.freeze({
 'full-release':pair('Весь поток направлен на новую сборку','All traffic sent to candidate'),
 canary:pair('Ограничен поток на новую сборку','Candidate traffic limited'),
 'inspect-candidate':pair('Проверена доля ошибок новой сборки','Candidate error rate inspected'),
 'candidate-check':pair('Проверен учебный заказ на новой сборке','Synthetic order checked on candidate'),
 'expand-release':pair('Разрешено расширение поставки','Release expansion allowed'),
 'stop-candidate':pair('Ограничено воздействие новой сборки','Candidate exposure stopped'),
 'compatibility-not-checked':pair('Старый маршрут включён без проверки','Old route restored without compatibility check'),
 'restore-compatible':pair('Совместимость подтверждена в сценарии; старый маршрут восстановлен','Scenario compatibility confirmed; old route restored'),
 'restore-unconfirmed':pair('Не подтверждено безопасное восстановление; новые заказы приостановлены','Safe recovery unconfirmed; new orders paused'),
 'recovery-check':pair('Проверен учебный заказ и сигнал восстановления','Synthetic order and recovery signal checked'),
 'green-only':pair('Зелёный индикатор сервера принят за результат','Green server status treated as recovery')
});
export const productionPhaseLabels=Object.freeze({
 deploy:pair('Поставка','Deploy'),
 observe:pair('Наблюдение','Observe'),
 contain:pair('Ограничение воздействия','Contain'),
 recover:pair('Восстановление','Recover'),
 verify:pair('Проверка','Verify')
});

export function simulateProduction(scenario,policy){
 if(!productionScenarios.includes(scenario)||!Object.hasOwn(productionPolicyLabels,policy))return null;
 let traffic=0,verified=false,recordsSafe=true,outcome='held';
 const trace=[];
 // `traffic` refers only to the candidate share. Zero candidate traffic is
 // not evidence that checkout still works, nor does it imply a successful rollback.
 const add=(phase,action,errorRate=null)=>trace.push({phase,traffic,errorRate,action});
 traffic=policy==='safe'?productionRules.canaryTraffic:100;
 const initialTraffic=traffic;
 add('deploy',policy==='safe'?'canary':'full-release');
 add('observe','inspect-candidate',scenario.errorRate);
 if(scenario.errorRate<productionRules.stopErrorRate){
  if(policy==='safe'){
   // In this authored fixture, a synthetic candidate order succeeds when the
   // candidate metric is healthy. Both observations are required before expansion.
   add('verify','candidate-check',scenario.errorRate);
   verified=true;
   traffic=100;
   add('deploy','expand-release');
  }else add('verify','green-only');
  outcome='promoted';
 }else{
  traffic=0;
  add('contain','stop-candidate');
  if(policy==='unsafe'){
   // This is a risk indicator, not a claim that records actually disappear.
   // The policy tries the old route regardless of fixture compatibility.
   add('recover','compatibility-not-checked');
   add('verify','green-only');
   recordsSafe=scenario.compatible;
   outcome=scenario.compatible?'rolled-back':'unsafe-rollback';
  }else if(scenario.compatible){
   add('recover','restore-compatible');
   // This fixture explicitly assumes the old route passes a synthetic order
   // and a zero-error recovery observation; never infer this from traffic=0.
   add('verify','recovery-check',0);
   outcome='rolled-back';
   verified=true;
  }else{
   // No destructive schema rollback or claimed recovery. Containment is a
   // correct outcome until a compatible rollback or tested fix is available.
   add('recover','restore-unconfirmed');
   outcome='held';
  }
 }
 const actual={exposure:Math.max(initialTraffic,traffic),peakError:scenario.errorRate,outcome,recordsSafe,verified};
 const exp={...scenario.expected};
 return {id:scenario.id,actual,expected:exp,trace,pass:Object.keys(exp).every(k=>actual[k]===exp[k])};
}
export function runProductionSuite(policy){
 return productionScenarios.map(s=>simulateProduction(s,policy)).filter(Boolean);
}
export function productionLabReady(runs){
 return ['unsafe','safe'].every(policy=>{
  const report=runs?.[policy];
  return Array.isArray(report)&&JSON.stringify(report)===JSON.stringify(runProductionSuite(policy));
 });
}
