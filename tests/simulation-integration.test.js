import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,load,missions,start,submit,advance,recall,exerciseReady} from '../dist/model.js';
import {runCandidate} from '../dist/code-lab.js';
import {runRaceSuite} from '../dist/quality-lab.js';
import {simulationVariants,runSimulation,simulationReady} from '../dist/simulation-evidence.js';
import {renderSimulation} from '../dist/simulation-ui.js';
const report=id=>Object.fromEntries(simulationVariants(id).map(v=>[v,runSimulation(id,v)]));
const all={code:{A:runCandidate('A'),B:runCandidate('B')},qualityRace:{old:runRaceSuite('old'),fixed:runRaceSuite('fixed')},production:report('production'),launch:report('launch')};
const checkpoint=(index,locale='ru')=>load(JSON.stringify({...initial(),locale,view:'mission',started:true,storySeen:true,earned:missions.slice(0,index).map(m=>({missionId:m.id,xp:m.xp,mastered:false})),activeMissionId:missions[index].id,questionId:missions[index].questions[0].id}));
test('new simulation evidence cannot be skipped or substituted; no changes to stable checkpoint or reward',()=>{
 for(const [i,id] of [[14,'production'],[16,'launch']]){
  const q=missions[i].questions[0],s=checkpoint(i);assert.equal(q.demo,id);
  const runs=report(id),variants=simulationVariants(id);
  assert.deepEqual(submit(s,q.correct),s);
  assert.deepEqual(submit(s,q.correct,{[id]:{[variants[0]]:runs[variants[0]]}}),s);
  assert.deepEqual(submit(s,q.correct,{[id]:{...runs,[variants[0]]:[]}}),s);
  const altered=structuredClone(runs);altered[variants[0]][0].id='fake';
  assert.deepEqual(submit(s,q.correct,{[id]:altered}),s);
  const next=submit(s,q.correct,{[id]:runs});
  assert.equal(next.feedback,'correct');assert.equal(next.xp,i*10);assert.equal(next.attempts,s.attempts+1);
  assert.deepEqual(load(JSON.stringify(next)),next);
  assert.equal(advance(next).step,1);
 }
});
test('all 18 missions and 54 accepted decisions still work in both languages including gated labs and recall',()=>{
 for(const locale of ['ru','en']){
  let s={...initial(),locale};
  for(const m of missions){s=start(s);for(const q of m.questions){const wrong=(q.correct+1)%3;const rejected=submit(s,wrong,all);assert.equal(rejected.feedback,'wrong');assert.equal(rejected.xp,s.xp);s=submit(s,q.correct,all);assert.equal(s.feedback,'correct');s=load(JSON.stringify(s));s=advance(s)}s=recall(s,m.id,true);s=load(JSON.stringify(s))}
  assert.equal(s.completedIds.length,18);assert.equal(s.masteredIds.length,18);assert.equal(s.xp,180);assert.equal(s.attempts,54);
 }
});
test('bilingual lab renders real result values, explicit synthetic rules and keyboard-native controls',()=>{
 for(const locale of ['ru','en'])for(const id of ['production','launch']){
  const variants=simulationVariants(id),runs=report(id);
  for(const v of variants){
   const initialHtml=renderSimulation({id,locale,variant:v});
   assert.match(initialHtml,/data-action="simulationRun"/);assert.doesNotMatch(initialHtml,/simulation-results/);
   const html=renderSimulation({id,locale,variant:v,runs});
   assert.match(html,/simulation-results/);assert.match(html,/aria-pressed="true"/);assert.match(html,/2\/2/);
   if(id==='production'){assert.match(html,/20%/);assert.match(html,/5%/)}
   else {assert.match(html,v==='baseline'?/75%/:/85\.7%/);assert.match(html,/10%/)}
   assert.match(renderSimulation({id,locale,variant:v,runs,locked:true}),/data-action="simulationRun" disabled/);
  }
 }
 assert.equal(simulationReady('unknown',{}),false);assert.deepEqual(runSimulation('unknown','x'),[]);assert.deepEqual(runSimulation('launch','toString'),[]);
});
