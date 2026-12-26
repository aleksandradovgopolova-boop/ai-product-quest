import test from 'node:test';
import assert from 'node:assert/strict';
import {initialDispatchLab,selectDispatchTask,placeDispatchTask,checkDispatchSchedule,evaluateDispatch,renderDispatchLab} from '../dist/dispatch-lab.js';

function plan(assignments,state=initialDispatchLab()){
 for(const [task,slot] of assignments)state=placeDispatchTask(selectDispatchTask(state,task),slot);
 return state;
}
const fixed=[['contract','start'],['review','gate']];
test('both independent agent schedules are valid; only check gives feedback',()=>{
 for(const [a,b] of [['ui','fixtures'],['fixtures','ui']]){
  let s=plan([...fixed,[a,'lane-a'],[b,'lane-b']]);
  assert.deepEqual(evaluateDispatch(s),{complete:true,valid:true,issues:[]});
  assert.equal(s.checked,false);
  s=checkDispatchSchedule(s);
  assert.equal(s.checked,true);
  assert.match(renderDispatchLab({locale:'ru',state:s}),/feedback good scope-result/);
  assert.match(renderDispatchLab({locale:'en',state:s}),/the code still needs actual verification/);
  assert.deepEqual(Object.keys(s).sort(),['checked','selected','slots']);
 }
});
test('dependency violations are explicit, correctable and unscored',()=>{
 const s=plan([['review','start'],['contract','lane-a'],['fixtures','lane-b'],['ui','gate']]);
 assert.deepEqual(evaluateDispatch(s),{complete:true,valid:false,issues:['contract-first','parallel','review-last']});
 const checked=checkDispatchSchedule(s);
 assert.match(renderDispatchLab({locale:'en',state:checked}),/Agree the contract first/);
 assert.match(renderDispatchLab({locale:'ru',state:checked}),/Проверяющий должен видеть готовый UI/);
 const fixedState=plan([['contract','start'],['ui','lane-a'],['review','gate']],checked);
 assert.equal(fixedState.checked,false);assert.equal(evaluateDispatch(fixedState).valid,true);
 assert.equal(evaluateDispatch(s).valid,false);
});
test('placing unassigned cards displaces occupied cards; moving assigned cards swaps slots without duplicates',()=>{
 const first=plan([['ui','start']]);
 const replaced=plan([['contract','start']],first);
 assert.equal(replaced.slots.start,'contract');assert.equal(first.slots.start,'ui');
 const next=plan([['ui','lane-a']],replaced);
 const swap=plan([['ui','start']],next);
 assert.equal(swap.slots.start,'ui');assert.equal(swap.slots['lane-a'],'contract');
 assert.equal(new Set(Object.values(swap.slots).filter(x=>x!==null)).size,2);
});
test('invalid actions do not change state or generate arbitrary markup',()=>{
 const empty=initialDispatchLab();
 assert.equal(selectDispatchTask(empty,'__proto__'),empty);
 assert.equal(placeDispatchTask(empty,'gate'),empty);
 assert.equal(checkDispatchSchedule(empty),empty);
 const bad={selected:'<script>',slots:{start:'<script>'},checked:true};
 assert.equal(selectDispatchTask(bad,'contract'),bad);
 assert.equal(evaluateDispatch(bad).valid,false);
 assert.doesNotMatch(renderDispatchLab({state:bad}),/<script>/);
 const duplicate={...empty,slots:{...empty.slots,start:'ui','lane-a':'ui'}};
 assert.equal(evaluateDispatch(duplicate).valid,false);
});
test('bilingual native controls, select/slot states and no mandatory progress',()=>{
 for(const locale of ['ru','en']){
  const empty=renderDispatchLab({locale});
  assert.equal((empty.match(/data-action="dispatchSelect"/g)||[]).length,4);
  assert.equal((empty.match(/data-action="dispatchPlace"/g)||[]).length,4);
  assert.match(empty,/aria-pressed="false"/);
  assert.match(empty,/data-action="dispatchCheck" disabled/);
  const selected=renderDispatchLab({locale,state:selectDispatchTask(initialDispatchLab(),'contract')});
  assert.match(selected,/data-value="contract" aria-pressed="true"/);
  assert.doesNotMatch(selected,/data-action="dispatchPlace"[^>]*disabled/);
  assert.match(selected,/data-action="dispatchReset"/);
  assert.match(selected,locale==='ru'?/Без таймера, штрафов и очков/:/No timer, penalties or points/);
 }
});
