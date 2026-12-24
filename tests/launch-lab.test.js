import test from 'node:test';
import assert from 'node:assert/strict';
import {launchFixture,launchVariants,runLaunchSuite,launchLabReady} from '../dist/launch-lab.js';

test('baseline pilot calculates the same original funnel with the right denominators',()=>{
 const [a]=runLaunchSuite('baseline');
 assert.deepEqual(a,{id:'pilot-funnel',visits:20,starts:12,orders:9,errors:1,cancellations:0,startedPct:60,checkoutPct:75,visitPct:45,errorPct:8.3,cancelPct:0,guardrailPass:true,decision:'reference'});
});
test('candidate looks stronger on completion but exceeds both guardrail thresholds',()=>{
 const [a]=runLaunchSuite('baseline'),[b]=runLaunchSuite('candidate');
 assert.deepEqual(b,{id:'pilot-funnel',visits:20,starts:14,orders:12,errors:4,cancellations:2,startedPct:70,checkoutPct:85.7,visitPct:60,errorPct:28.6,cancelPct:16.7,guardrailPass:false,decision:'hold'});
 assert.ok(b.checkoutPct>a.checkoutPct&&b.visitPct>a.visitPct);
 assert.ok(b.errorPct>launchFixture.errorLimitPct&&b.cancelPct>launchFixture.cancelLimitPct);
});
test('evidence requires the original deterministic reports from both variants',()=>{
 const baseline=runLaunchSuite('baseline'),candidate=runLaunchSuite('candidate');
 assert.deepEqual(launchVariants,['baseline','candidate']);
 assert.equal(launchLabReady(),false);
 assert.equal(launchLabReady({baseline}),false);
 assert.equal(launchLabReady({baseline,candidate}),true);
 assert.equal(launchLabReady({baseline,candidate:[{...candidate[0],guardrailPass:true}]}),false);
 assert.equal(launchLabReady({baseline:candidate,candidate}),false);
 assert.deepEqual(runLaunchSuite('constructor'),[]);
 assert.deepEqual(runLaunchSuite({}),[]);
 candidate[0].orders=99;
 assert.equal(runLaunchSuite('candidate')[0].orders,12);
});
test('synthetic fixture has complete bilingual labels and safe decision copy',()=>{
 for(const item of [launchFixture.title,launchFixture.explanation,launchFixture.observationWindow,launchFixture.goal,launchFixture.guardrails,...Object.values(launchFixture.labels),...Object.values(launchFixture.decisionLabels)]){
  assert.equal(typeof item.ru,'string');assert.equal(typeof item.en,'string');
  assert.ok(item.ru.length>0&&item.en.length>0);
 }
 assert.match(launchFixture.explanation.en,/fictional/);
 assert.match(launchFixture.explanation.en,/Not a real product/);
 assert.match(launchFixture.decisionLabels.reference.en,/More comparable observations needed/);
});
