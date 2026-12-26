import test from 'node:test';
import assert from 'node:assert/strict';
import {initialTeamDrill,chooseTeamAnswer,nextTeamQuestion,renderTeamDrill} from '../dist/team-drill.js';
test('wrong choices allow retry and cannot advance; right choices lock until next',()=>{
 const start=initialTeamDrill(),wrong=chooseTeamAnswer(start,0);
 assert.deepEqual(start,{step:0,selected:null,complete:false});
 assert.equal(wrong.selected,0);
 assert.strictEqual(nextTeamQuestion(wrong),wrong);
 const right=chooseTeamAnswer(wrong,1);
 assert.strictEqual(chooseTeamAnswer(right,2),right);
 assert.deepEqual(nextTeamQuestion(right),{step:1,selected:null,complete:false});
 for(const invalid of [-1,3,1.5,'1',NaN,null])assert.strictEqual(chooseTeamAnswer(start,invalid),start);
});
test('three canonical answers complete drill without mutating input or storing rewards',()=>{
 let state=initialTeamDrill();
 for(const index of [1,2,0])state=nextTeamQuestion(chooseTeamAnswer(state,index));
 assert.deepEqual(state,{step:2,selected:0,complete:true});
 assert.strictEqual(chooseTeamAnswer(state,1),state);
 assert.strictEqual(nextTeamQuestion(state),state);
 assert.deepEqual(initialTeamDrill(),{step:0,selected:null,complete:false});
});
test('both locales expose native answer, next and reset controls with live feedback',()=>{
 for(const locale of ['ru','en']){
  const start=initialTeamDrill(),wrong=chooseTeamAnswer(start,0),correct=chooseTeamAnswer(wrong,1);
  const first=renderTeamDrill({locale,state:start}),retry=renderTeamDrill({locale,state:wrong}),right=renderTeamDrill({locale,state:correct});
  assert.equal((first.match(/data-action="teamAnswer"/g)||[]).length,3);
  assert.doesNotMatch(first,/data-action="teamNext"/);
  assert.match(retry,/feedback bad.*role="status"/);
  assert.doesNotMatch(retry,/data-action="teamNext"/);
  assert.match(right,/feedback good.*role="status"/);
  assert.match(right,/data-action="teamNext"/);
  let end=start;for(const a of [1,2,0])end=nextTeamQuestion(chooseTeamAnswer(end,a));
  assert.match(renderTeamDrill({locale,state:end}),/data-action="teamReset"/);
 }
 assert.match(renderTeamDrill({locale:'ru'}),/Собери свою команду/);
 assert.match(renderTeamDrill({locale:'en'}),/Assemble your team/);
});
