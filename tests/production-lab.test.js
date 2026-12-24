import test from 'node:test';
import assert from 'node:assert/strict';
import {
 productionScenarios,productionRules,productionActionLabels,productionOutcomeLabels,
 productionPhaseLabels,productionPolicyLabels,simulateProduction,runProductionSuite,productionLabReady
} from '../dist/production-lab.js';

test('healthy fixture requires verification before widening candidate traffic',()=>{
 const [old]=runProductionSuite('unsafe'),[safe]=runProductionSuite('safe');
 assert.equal(old.actual.exposure,100);
 assert.equal(old.actual.verified,false);
 assert.equal(old.pass,false);
 assert.deepEqual(safe.trace.map(({phase,traffic})=>[phase,traffic]),[
  ['deploy',productionRules.canaryTraffic],['observe',productionRules.canaryTraffic],['verify',productionRules.canaryTraffic],['deploy',100]
 ]);
 assert.ok(safe.pass);
 assert.deepEqual(safe.actual,{exposure:100,peakError:1,outcome:'promoted',recordsSafe:true,verified:true});
});

test('regression stops candidate traffic and verifies recovery only with compatible rollback',()=>{
 const [,old]=runProductionSuite('unsafe'),[,safe]=runProductionSuite('safe');
 assert.equal(old.actual.exposure,100);
 assert.equal(old.actual.verified,false);
 assert.equal(safe.actual.exposure,productionRules.canaryTraffic);
 assert.equal(safe.actual.outcome,'rolled-back');
 assert.equal(safe.actual.verified,true);
 assert.equal(safe.trace.at(-1).action,'recovery-check');
 assert.equal(safe.trace.at(-1).traffic,0);
 assert.ok(safe.pass);
 assert.equal(old.pass,false);
});

test('unknown database compatibility contains impact without pretending to recover',()=>{
 const [, ,old]=runProductionSuite('unsafe'),[, ,safe]=runProductionSuite('safe');
 assert.equal(old.actual.outcome,'unsafe-rollback');
 assert.equal(old.actual.recordsSafe,false);
 assert.equal(safe.actual.outcome,'held');
 assert.equal(safe.actual.recordsSafe,true);
 assert.equal(safe.actual.verified,false);
 assert.equal(safe.trace.at(-1).action,'restore-unconfirmed');
 assert.ok(!safe.trace.some(s=>s.phase==='verify'));
 assert.ok(safe.pass);
 assert.equal(old.pass,false);
});

test('all safe fixtures pass; all unsafe fixtures fail; report comparison requires both immutable canonical runs',()=>{
 const unsafe=runProductionSuite('unsafe'),safe=runProductionSuite('safe');
 assert.equal(unsafe.length,productionScenarios.length);
 assert.ok(unsafe.every(r=>!r.pass));
 assert.ok(safe.every(r=>r.pass));
 assert.equal(productionLabReady({unsafe}),false);
 assert.equal(productionLabReady({unsafe,safe}),true);
 safe[0].trace[0].traffic=100;
 assert.equal(productionLabReady({unsafe,safe}),false);
 assert.equal(runProductionSuite('safe')[0].trace[0].traffic,10);
 assert.deepEqual(runProductionSuite('invalid'),[]);
 assert.equal(simulateProduction({...productionScenarios[0]},'safe'),null);
});

test('every rendered policy, phase, action and outcome is localized',()=>{
 for(const policy of Object.keys(productionPolicyLabels)){
  assert.ok(productionPolicyLabels[policy].ru&&productionPolicyLabels[policy].en);
  for(const report of runProductionSuite(policy)){
   assert.ok(productionOutcomeLabels[report.actual.outcome]?.ru&&productionOutcomeLabels[report.actual.outcome]?.en);
   for(const step of report.trace){
    assert.ok(productionPhaseLabels[step.phase]?.ru&&productionPhaseLabels[step.phase]?.en);
    assert.ok(productionActionLabels[step.action]?.ru&&productionActionLabels[step.action]?.en);
   }
  }
 }
 assert.ok(productionScenarios.every(s=>s.ru&&s.en));
});
