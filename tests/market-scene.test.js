import test from 'node:test';
import assert from 'node:assert/strict';
import {MARKET_STALLS,initialMarketScene,chooseMarketAnswer,nextMarketQuestion,renderMarketScene} from '../dist/market-scene.js';

test('market has four unique bilingual stalls, three plausible options each, valid answers',()=>{
 assert.equal(MARKET_STALLS.length,4);
 assert.equal(new Set(MARKET_STALLS.map(s=>s.id)).size,4);
 for(const stall of MARKET_STALLS){
  assert.equal(stall.options.length,3);
  assert.ok(Number.isInteger(stall.correct)&&stall.correct>=0&&stall.correct<3);
  for(const field of [stall.title,stall.scene,stall.question,stall.zoe,stall.zero,stall.hint,...stall.options])
   assert.ok(field.ru.trim()&&field.en.trim());
 }
});
test('wrong answer retry is free, correct answer requires explicit advance, completion stable',()=>{
 let s=initialMarketScene();
 assert.equal(nextMarketQuestion(s),s);
 for(const stall of MARKET_STALLS){
  const wrong=(stall.correct+1)%3,previous=s;
  s=chooseMarketAnswer(s,wrong);
  assert.equal(s.step,previous.step);assert.equal(s.selected,wrong);
  assert.equal(nextMarketQuestion(s),s);
  s=chooseMarketAnswer(s,String(stall.correct));
  assert.equal(s.selected,stall.correct);
  assert.equal(chooseMarketAnswer(s,wrong),s);
  s=nextMarketQuestion(s);
  assert.deepEqual(Object.keys(s).sort(),['complete','selected','step']);
 }
 assert.equal(s.complete,true);assert.equal(nextMarketQuestion(s),s);assert.equal(chooseMarketAnswer(s,0),s);
 assert.deepEqual(initialMarketScene(),{step:0,selected:null,complete:false});
});
test('invalid answers and malformed state cannot advance or inject arbitrary markup',()=>{
 const s=initialMarketScene();
 for(const x of [null,undefined,NaN,-1,3,'01','0x1','<script>',{},true])assert.equal(chooseMarketAnswer(s,x),s);
 for(const bad of [null,{}, {step:99,selected:'<script>',complete:true},{step:0,selected:null,complete:true}]){
  assert.equal(nextMarketQuestion(bad),bad);
  const html=renderMarketScene({state:bad});
  assert.match(html,/data-action="marketAnswer"/);
  assert.doesNotMatch(html,/<script>/);
 }
});
test('bilingual interface renders native choices, feedback, next, replay and field guide',()=>{
 for(const locale of ['ru','en']){
  let s=initialMarketScene();
  const baseline=renderMarketScene({locale,state:s});
  assert.equal((baseline.match(/data-action="marketAnswer"/g)??[]).length,3);
  assert.match(baseline,/data-action="world"/);assert.match(baseline,/<details/);
  for(const word of ['B2C','B2B','B2G','SaaS','Freemium'])assert.match(baseline,new RegExp(word,'i'));
  assert.doesNotMatch(baseline,/data-action="marketNext"/);
  s=chooseMarketAnswer(s,0);assert.match(renderMarketScene({locale,state:s}),/feedback market-feedback bad/);
  assert.doesNotMatch(renderMarketScene({locale,state:s}),/data-action="marketNext"/);
  for(let i=0;i<MARKET_STALLS.length;i++){
   s=chooseMarketAnswer(s,MARKET_STALLS[i].correct);
   const html=renderMarketScene({locale,state:s});
   assert.match(html,/feedback market-feedback good/);assert.match(html,/data-action="marketNext"/);
   assert.match(html,/aria-pressed="true" disabled/);
   s=nextMarketQuestion(s);
  }
  const done=renderMarketScene({locale,state:s});
  assert.doesNotMatch(done,/data-action="marketAnswer"/);assert.match(done,/data-action="marketReset"/);
  assert.match(done,locale==='ru'?/Профиль рынка собран/:/Market profile assembled/);
 }
});
