import test from 'node:test';
import assert from 'node:assert/strict';
import {MARKET_SIZING_FIXTURE,MARKET_SIZING_STEPS,estimateMarketSize,initialMarketSizing,chooseMarketSizingAnswer,nextMarketSizingQuestion,renderMarketSizing} from '../dist/market-sizing.js';

test('bottom-up TAM/SAM/SOM uses annual units and a constrained customer count',()=>{
 assert.deepEqual(estimateMarketSize(MARKET_SIZING_FIXTURE),{
  totalBuyers:1000,serviceableBuyers:300,convertedBuyers:15,obtainableBuyers:12,
  tam:120000,sam:36000,som:1440
 });
 assert.equal(estimateMarketSize({...MARKET_SIZING_FIXTURE,onboardingCapacity:20}).som,1800);
 assert.equal(estimateMarketSize({...MARKET_SIZING_FIXTURE,qualifiedLeads:0}).som,0);
 assert.equal(estimateMarketSize({...MARKET_SIZING_FIXTURE,qualifiedLeads:3,closeRatePercent:25}).som,0);
});
test('invalid, incoherent or overflowing market assumptions are not calculated',()=>{
 for(const invalid of [null,{}, {...MARKET_SIZING_FIXTURE,totalBuyers:299},{...MARKET_SIZING_FIXTURE,qualifiedLeads:301},{...MARKET_SIZING_FIXTURE,closeRatePercent:101},{...MARKET_SIZING_FIXTURE,closeRatePercent:-1},{...MARKET_SIZING_FIXTURE,annualPrice:Number.MAX_SAFE_INTEGER},{...MARKET_SIZING_FIXTURE,annualPrice:'120'},{...MARKET_SIZING_FIXTURE,onboardingCapacity:NaN}])assert.equal(estimateMarketSize(invalid),null);
});
test('answer retries are free, correctness locks choice until explicit advance, finish is stable',()=>{
 let s=initialMarketSizing();
 assert.equal(nextMarketSizingQuestion(s),s);
 for(const step of MARKET_SIZING_STEPS){
  const original=s;
  s=chooseMarketSizingAnswer(s,(step.correct+1)%3);
  assert.equal(s.step,original.step);assert.equal(nextMarketSizingQuestion(s),s);
  s=chooseMarketSizingAnswer(s,String(step.correct));
  assert.equal(s.selected,step.correct);
  assert.equal(chooseMarketSizingAnswer(s,(step.correct+1)%3),s);
  s=nextMarketSizingQuestion(s);
 }
 assert.deepEqual(s,{step:2,selected:0,complete:true});
 assert.equal(nextMarketSizingQuestion(s),s);assert.equal(chooseMarketSizingAnswer(s,0),s);
 assert.deepEqual(initialMarketSizing(),{step:0,selected:null,complete:false});
});
test('malformed decisions and state do not progress or inject markup',()=>{
 const s=initialMarketSizing();
 for(const index of [null,undefined,NaN,-1,3,'01','0x1','<script>',{},true])assert.equal(chooseMarketSizingAnswer(s,index),s);
 for(const bad of [null,{}, {step:99,selected:'<script>',complete:true},{step:0,selected:null,complete:true}]){
  assert.equal(nextMarketSizingQuestion(bad),bad);
  assert.match(renderMarketSizing({state:bad}),/data-action="marketSizingAnswer"/);
  assert.doesNotMatch(renderMarketSizing({state:bad}),/<script>/);
 }
});
test('RU/EN rendering shows native choices, feedback, formulas and an honest completion',()=>{
 for(const locale of ['ru','en']){
  let s=initialMarketSizing();
  for(const step of MARKET_SIZING_STEPS){
   const start=renderMarketSizing({locale,state:s});
   assert.equal((start.match(/data-action="marketSizingAnswer"/g)??[]).length,3);
   assert.doesNotMatch(start,/data-action="marketSizingNext"/);
   s=chooseMarketSizingAnswer(s,(step.correct+1)%3);
   assert.match(renderMarketSizing({locale,state:s}),/feedback bad/);
   s=chooseMarketSizingAnswer(s,step.correct);
   const correct=renderMarketSizing({locale,state:s});
   assert.match(correct,/feedback good/);assert.match(correct,/data-action="marketSizingNext"/);
   assert.match(correct,/aria-pressed="true" disabled/);
   s=nextMarketSizingQuestion(s);
  }
  const done=renderMarketSizing({locale,state:s});
  for(const term of ['TAM','SAM','SOM'])assert.match(done,new RegExp(term));
  assert.match(done,/data-action="marketSizingReset"/);
  assert.doesNotMatch(done,/data-action="marketSizingAnswer"/);
  assert.match(done,locale==='ru'?/не фактическая выручка/:/not actual revenue/);
 }
});
