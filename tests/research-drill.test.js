import test from 'node:test';
import assert from 'node:assert/strict';
import {initialResearchDrill,chooseResearchAnswer,nextResearchQuestion,renderResearchDrill} from '../dist/research-drill.js';
test('three discovery cases advance only after correct answer, with no XP and no state mutation',()=>{
 const start=initialResearchDrill();
 let s=start;
 for(const answer of [1,2,0]){
  const wrong=chooseResearchAnswer(s,(answer+1)%3);
  assert.notStrictEqual(wrong,s);
  assert.strictEqual(nextResearchQuestion(wrong),wrong);
  const correct=chooseResearchAnswer(wrong,answer);
  assert.strictEqual(chooseResearchAnswer(correct,(answer+1)%3),correct);
  s=nextResearchQuestion(correct);
 }
 assert.deepEqual(start,{step:0,selected:null,complete:false});
 assert.deepEqual(s,{step:2,selected:0,complete:true});
 assert.strictEqual(nextResearchQuestion(s),s);
 assert.strictEqual(chooseResearchAnswer(s,1),s);
});
test('invalid actions and malformed state cannot advance or inject HTML',()=>{
 const s=initialResearchDrill();
 for(const index of [-1,3,1.5,'1',NaN,null])assert.strictEqual(chooseResearchAnswer(s,index),s);
 for(const bad of [null,{}, {step:0,selected:'<script>',complete:false},{step:0,selected:1,complete:true},{step:2,selected:2,complete:true}]){
  assert.strictEqual(nextResearchQuestion(bad),bad);
  assert.match(renderResearchDrill({state:bad}),/data-action="researchAnswer"/);
  assert.doesNotMatch(renderResearchDrill({state:bad}),/<script>/);
 }
});
test('both locales render accessible controls, distinct hints, feedback, replay and completion',()=>{
 for(const locale of ['ru','en']){
  let s=initialResearchDrill();
  assert.match(renderResearchDrill({state:s,locale}),locale==='ru'?/По следам покупателя/:/Follow the shopper/);
  for(const answer of [1,2,0]){
   const first=renderResearchDrill({state:s,locale});
   assert.equal((first.match(/data-action="researchAnswer"/g)||[]).length,3);
   assert.doesNotMatch(first,/data-action="researchNext"/);
   const wrongA=renderResearchDrill({state:chooseResearchAnswer(s,(answer+1)%3),locale});
   const wrongB=renderResearchDrill({state:chooseResearchAnswer(s,(answer+2)%3),locale});
   assert.notEqual(wrongA.match(/<div class="feedback bad.*?<\/div>/s)?.[0],wrongB.match(/<div class="feedback bad.*?<\/div>/s)?.[0]);
   assert.match(wrongA,/feedback bad.*role="status"/);
   assert.doesNotMatch(wrongA,/data-action="researchNext"/);
   const correct=chooseResearchAnswer(s,answer),right=renderResearchDrill({state:correct,locale});
   assert.match(right,/feedback good.*role="status"/);
   assert.match(right,/data-action="researchNext"/);
   assert.equal((right.match(/aria-pressed="(?:true|false)" disabled/g)||[]).length,3);
   s=nextResearchQuestion(correct);
  }
  const end=renderResearchDrill({state:s,locale});
  assert.match(end,/data-action="researchReset"/);
  assert.doesNotMatch(end,/data-action="researchAnswer"/);
  assert.match(end,locale==='ru'?/Детектор фактов/:/Evidence detector/);
 }
});
