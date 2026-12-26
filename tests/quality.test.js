import {runCandidate} from '../dist/code-lab.js';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {raceScenarios,simulateRace,runRaceSuite,qualityLabReady} from '../dist/quality-lab.js';
import {KEY,initial,missions,load,start,submit,advance,activeMission,finished} from '../dist/model.js';
import {chapterStatus,activeChapter} from '../dist/chapters.js';
import {game} from '../dist/game-config.js';

test('before fix: late and unavailable scenarios fail; after fix all pass',()=>{
 const old=runRaceSuite('old'),fixed=runRaceSuite('fixed');
 assert.deepEqual(old.filter(x=>!x.pass).map(x=>x.id),['late','unavailable']);
 assert.equal(fixed.length,3);assert.ok(fixed.every(x=>x.pass));
 assert.deepEqual(fixed[1].actual,{address:'B',rate:500,canPay:true});
 assert.deepEqual(fixed[2].actual,{address:'B',rate:null,canPay:false});
 assert.equal(fixed[2].trace.at(-1).ignored,true);
 assert.equal(old[2].trace.at(-1).ignored,false);
 assert.equal(old[2].actual.canPay,true);
});
test('loading or comparing one version cannot satisfy the lab gate',()=>{
 assert.equal(qualityLabReady({}),false);
 assert.equal(qualityLabReady({old:runRaceSuite('old')}),false);
 assert.equal(qualityLabReady({old:runRaceSuite('old'),fixed:runRaceSuite('fixed')}),true);
 assert.equal(simulateRace(raceScenarios[0],'invalid'),null);
 assert.deepEqual(runRaceSuite('invalid'),[]);
});
test('v0.7.1 finished player resumes next chapter with prior XP and mastery unchanged',()=>{
 const ids=missions.slice(0,9).map(m=>m.id);
 const old={...initial(),v:2,completedIds:ids,masteredIds:[ids[0],ids[8]],xp:90,view:'receipt',lastCompleted:ids[8],storySeen:true,locale:'en',nomotion:true};
 const s=load(JSON.stringify(old));
 assert.deepEqual(s.completedIds,ids);assert.deepEqual(s.masteredIds,old.masteredIds);
 assert.equal(s.xp,90);assert.equal(s.view,'receipt');assert.equal(s.locale,'en');
 assert.equal(activeMission(s).id,'quality.risk');
 assert.equal(activeChapter(missions,s).id,'quality');
 assert.equal(chapterStatus(missions,s,'quality'),'open');assert.equal(finished(s),false);
 assert.equal(start(s).view,'mission');
});
test('quality locked until the original nine missions complete; mission receipt and recall data survive',()=>{
 let s=initial();
 for(let i=0;i<8;i++){s=start(s);for(const q of activeMission(s).questions)s=advance(submit(s,q.correct,{code:{A:runCandidate('A'),B:runCandidate('B')}}))}
 assert.equal(chapterStatus(missions,s,'quality'),'locked');
 s=start(s);for(const q of activeMission(s).questions)s=advance(submit(s,q.correct,{code:{A:runCandidate('A'),B:runCandidate('B')}}));
 assert.equal(chapterStatus(missions,s,'quality'),'open');
 assert.equal(activeMission(s).id,'quality.risk');
});
test('working title is not the persistent game identity; existing namespace preserved',()=>{
 assert.equal(game.id,'product-engineering');
 assert.equal(KEY,'buildworld.first-playable.v1');
 assert.match(game.version,/^\d+\.\d+\.\d+$/);
 assert.equal(game.version,JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version);
});
