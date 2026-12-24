import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {initial,load,select,submit,start,advance,recall,missions,activeMission,validateCampaignRecord} from '../dist/model.js';
import {LEGACY_V1_MISSION_ID,LEGACY_V2_CAMPAIGN} from '../dist/campaign-content.js';
import {runCandidate} from '../dist/code-lab.js';
import {runRaceSuite} from '../dist/quality-lab.js';
import {runSimulation} from '../dist/simulation-evidence.js';

const first=missions[0],second=missions[1],third=missions[2];
const inserted={...first,id:'discovery.new',xp:25};
const save=s=>JSON.stringify(s);
const evidence={code:{A:runCandidate('A'),B:runCandidate('B')},qualityRace:{old:runRaceSuite('old'),fixed:runRaceSuite('fixed')},production:{unsafe:runSimulation('production','unsafe'),safe:runSimulation('production','safe')},launch:{baseline:runSimulation('launch','baseline'),candidate:runSimulation('launch','candidate')}};
function finish(s,catalog=missions){
 s=start(s,catalog);
 while(s.view==='mission'){
  const q=activeMission(s,catalog).questions[s.step];
  s=submit(s,q.correct,evidence,catalog);
  assert.equal(s.feedback,'correct');
  s=advance(s,catalog);
 }
 return s;
}
function reorderOptions(q,order){
 return {...q,optionIds:order.map(i=>q.optionIds[i]),correct:order.indexOf(q.correct),
  ru:{...q.ru,options:order.map(i=>q.ru.options[i])},
  en:{...q.en,options:order.map(i=>q.en.options[i])}};
}
test('published v2 has explicit stable question and option IDs, unique within their scope',()=>{
 // Freeze the historical migration table, not the evolving runtime catalog.
 assert.equal(createHash('sha256').update(JSON.stringify(LEGACY_V2_CAMPAIGN)).digest('hex'),'1d5ba3512540b04a823e0d6d59f30fd9b410a79fbccbfad93c50b75c023acb30');
 assert.equal(LEGACY_V2_CAMPAIGN[0].id,LEGACY_V1_MISSION_ID);
 // Added/reordered content and changed rewards are fine. For intentional
 // retirement of a published ID, adjust this acceptance test explicitly.
 for(const historical of LEGACY_V2_CAMPAIGN){
  const active=missions.find(m=>m.id===historical.id);assert.ok(active,historical.id);
  for(const hq of historical.questions){
   const q=active.questions.find(q=>q.id===hq.id);assert.ok(q,hq.id);
   for(const optionId of hq.optionIds)assert.ok(q.optionIds.includes(optionId),optionId);
  }
 }
 for(const m of missions){
  const questions=[...m.questions,m.recall];
  assert.equal(new Set(questions.map(q=>q.id)).size,questions.length);
  for(const q of questions){
   assert.ok(q.id);
   assert.equal(q.optionIds.length,q.ru.options.length);
   assert.equal(q.optionIds.length,q.en.options.length);
   assert.equal(new Set(q.optionIds).size,q.optionIds.length);
   assert.ok(q.optionIds.every(id=>typeof id==='string'&&id.length>0));
  }
 }
});
test('v1 first completion is the frozen ID, even if another mission is inserted ahead',()=>{
 const s=load(save({v:1,completed:true,recallPassed:true}),[inserted,...missions]);
 assert.deepEqual(s.completedIds,[first.id]);assert.deepEqual(s.masteredIds,[first.id]);assert.equal(s.xp,10);
 assert.equal(activeMission(s,[inserted,...missions]).id,inserted.id);
});
test('v2 earns only published IDs, retains valid non-prefix IDs and old reward amounts after catalog change',()=>{
 const shuffled=[inserted,{...third,xp:99},{...first,xp:100},second,...missions.slice(3)];
 const s=load(save({v:2,completedIds:[third.id,first.id,'fake',third.id],masteredIds:[third.id,second.id],xp:999}),shuffled);
 assert.deepEqual(s.completedIds,[third.id,first.id]);assert.deepEqual(s.masteredIds,[third.id]);assert.equal(s.xp,20);
 assert.equal(activeMission(s,shuffled).id,inserted.id);
 const next=finish(s,shuffled);assert.equal(next.xp,45);assert.equal(activeMission(next,shuffled).id,second.id);
});
test('v3 retained reward ledger survives retired missions, reintroduction and changed reward',()=>{
 let s=finish(initial());
 s=recall(s,first.id,true);
 const removed=missions.slice(1);
 s=load(save(s),removed);
 assert.equal(s.xp,10);assert.deepEqual(s.completedIds,[]);assert.deepEqual(s.masteredIds,[]);
 assert.deepEqual(s.earned,[{missionId:first.id,xp:10,mastered:true}]);
 const returned=[{...first,xp:200},...removed];
 s=load(save(s),returned);
 assert.deepEqual(s.completedIds,[first.id]);assert.deepEqual(s.masteredIds,[first.id]);assert.equal(s.xp,10);
 assert.equal(activeMission(s,returned).id,second.id);
});
test('v2 option and question restore by frozen ID despite option reorder and locale switch',()=>{
 const q=reorderOptions(first.questions[1],[2,0,1]);
 const evolved=[{...first,questions:[q,first.questions[0],first.questions[2]]},...missions.slice(1)];
 const s=load(save({v:2,view:'mission',step:1,selected:2,feedback:'correct',started:true,locale:'en'}),evolved);
 assert.equal(s.questionId,q.id);assert.equal(s.step,0);assert.equal(s.selected,0);
 assert.equal(s.selectedOptionId,'opt-c');assert.equal(s.feedback,'correct');
 assert.deepEqual(s.answeredQuestionIds,[first.questions[0].id]);assert.equal(s.locale,'en');
 const next=advance(s,evolved);assert.equal(next.questionId,first.questions[2].id);assert.equal(next.step,2);
});
test('v3 resume preserves selected stable ID and never skips newly inserted/earlier unanswered questions',()=>{
 let s=start(initial());s=advance(submit(s,first.questions[0].correct));
 s=select(s,2);
 const q=reorderOptions(first.questions[1],[1,0,2]);
 const newQ={...first.questions[2],id:'new-test'};
 const catalog=[{...first,questions:[newQ,first.questions[2],first.questions[0],q]},...missions.slice(1)];
 s=load(save(s),catalog);
 assert.equal(s.questionId,q.id);assert.equal(s.step,3);assert.equal(s.selectedOptionId,'opt-c');
 s=advance(submit(s,s.selected,{},catalog),catalog);
 assert.equal(s.questionId,newQ.id);assert.equal(s.xp,0);
 s=finish(s,catalog);assert.equal(s.xp,10);assert.equal(s.lastCompleted,first.id);
});
test('changed active mission or removed question resets incompatible selection safely',()=>{
 let s=start(initial());s=advance(submit(s,first.questions[0].correct));s=select(s,1);
 const catalog=[inserted,...missions];
 let next=load(save(s),catalog);assert.equal(next.activeMissionId,inserted.id);assert.equal(next.step,0);assert.equal(next.selected,null);
 const removed=[{...first,questions:[first.questions[0],first.questions[2]]},...missions.slice(1)];
 next=load(save(s),removed);assert.equal(next.questionId,first.questions[2].id);assert.equal(next.selected,null);
 assert.deepEqual(next.answeredQuestionIds,[first.questions[0].id]);
});
test('model rejects correct lab answer until exact comparison exercise reports are present',()=>{
 let s=initial();for(let i=0;i<8;i++)s=finish(s);
 s=start(s);s=advance(submit(s,activeMission(s).questions[0].correct));
 assert.equal(activeMission(s).questions[s.step].demo,'code');
 const answer=activeMission(s).questions[s.step].correct;
 assert.deepEqual(submit(s,answer),s);
 assert.deepEqual(submit(s,answer,{code:{A:runCandidate('A'),B:Array(4).fill({pass:true})}}),s);
 assert.equal(submit(s,answer,evidence).feedback,'correct');
 s=finish(s);s=finish(s);s=start(s);s=advance(submit(s,activeMission(s).questions[0].correct));
 const q=activeMission(s).questions[s.step];assert.equal(q.demo,'qualityRace');
 assert.deepEqual(submit(s,q.correct),s);
 assert.deepEqual(submit(s,q.correct,{qualityRace:{old:runRaceSuite('old')}}),s);
 assert.equal(submit(s,q.correct,evidence).feedback,'correct');
});
test('storage admission rejects unknown schema and malformed fields, accepts legacy and current',()=>{
 assert.equal(validateCampaignRecord(initial()),true);
 assert.equal(validateCampaignRecord({v:1,completed:true}),true);
 assert.equal(validateCampaignRecord({v:2,completedIds:[first.id]}),true);
 for(const invalid of [null,[],{v:4},{v:2,completedIds:'oops'},{v:2,step:'1'},{v:3},{...initial(),earned:[{missionId:first.id,xp:-1,mastered:false}]}])assert.equal(validateCampaignRecord(invalid),false);
});

test('a completed legacy 12-mission campaign opens production, preserves mastery, and earns only new credit',()=>{
 const legacy=missions.slice(0,12);
 let s=initial();
 for(const m of legacy)s=finish(s,legacy);
 s=recall(s,legacy[0].id,true,legacy);
 s=load(save(s));
 assert.equal(s.xp,120);
 assert.ok(s.masteredIds.includes(legacy[0].id));
 assert.equal(activeMission(s).id,'production.environments');
 for(const m of missions.slice(12))s=finish(s);
 s=load(save(s));
 assert.equal(s.xp,180);
 assert.equal(s.completedIds.length,18);
 assert.equal(activeMission(s),null);
 assert.equal(s.masteredIds.includes(legacy[0].id),true);
});
