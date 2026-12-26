import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,start,select,submit,advance,retry,load,recall,missions,activeMission,finished} from '../dist/model.js';
import {runRaceSuite} from '../dist/quality-lab.js';
import {runSimulation} from '../dist/simulation-evidence.js';
const EVIDENCE={code:{A:runCandidate('A'),B:runCandidate('B')},qualityRace:{old:runRaceSuite('old'),fixed:runRaceSuite('fixed')},production:{unsafe:runSimulation('production','unsafe'),safe:runSimulation('production','safe')},launch:{baseline:runSimulation('launch','baseline'),candidate:runSimulation('launch','candidate')}};
const complete=s=>{s=start(s);for(const q of activeMission(s).questions){s=submit(s,q.correct,EVIDENCE);assert.equal(s.feedback,'correct');s=advance(s)}return s};
test('eighteen sequential missions, fifty-four decisions and exactly 180 XP',()=>{let s=initial();for(const [i,m] of missions.entries()){assert.equal(activeMission(s).id,m.id);s=complete(s);assert.equal(s.xp,(i+1)*10);assert.equal(s.view,'receipt');assert.equal(s.attempts,(i+1)*3);assert.deepEqual(advance(s),s);assert.deepEqual(submit(s,0),s);s=load(JSON.stringify(s))}assert.equal(finished(s),true);assert.equal(s.xp,180);assert.equal(s.attempts,54);assert.equal(start(s).view,'codex')});
test('wrong answers and retry never penalize XP or advance',()=>{let s=start(initial());const wrong=(activeMission(s).questions[0].correct+1)%3;s=submit(s,wrong);assert.equal(s.feedback,'wrong');assert.equal(s.xp,0);assert.deepEqual(advance(s),s);assert.deepEqual(submit(s,wrong),s);s=retry(s);assert.equal(s.selected,null);assert.equal(s.feedback,null);assert.equal(s.attempts,1);s=complete(s);assert.equal(s.xp,10)});
test('restore in-progress locale, selected choice and feedback',()=>{let s=start(initial());s={...s,locale:'en'};s=select(s,1);assert.deepEqual(load(JSON.stringify(s)),s);s=submit(s);assert.deepEqual(load(JSON.stringify(s)),s);assert.equal(load('broken').v,3)});
test('migrate completed v1 session and recall without duplicate XP',()=>{const s=load(JSON.stringify({v:1,completed:true,recallPassed:true,xp:10,view:'receipt',locale:'en',attempts:4}));assert.deepEqual(s.completedIds,[missions[0].id]);assert.deepEqual(s.masteredIds,[missions[0].id]);assert.equal(s.xp,10);assert.equal(s.locale,'en');assert.equal(s.view,'world');assert.equal(activeMission(s).id,missions[1].id)});
test('migrate unfinished v1 session',()=>{const s=load(JSON.stringify({v:1,completed:false,view:'mission',step:1,selected:0,started:true}));assert.equal(s.step,1);assert.equal(s.selected,0);assert.equal(s.view,'mission');assert.equal(s.xp,0)});
test('recall only completed skill, correct response, no XP',()=>{let s=initial();assert.deepEqual(recall(s,missions[0].id,true),s);s=complete(s);assert.deepEqual(recall(s,missions[0].id,false),s);s=recall(s,missions[0].id,true);assert.equal(s.xp,10);assert.deepEqual(s.masteredIds,[missions[0].id]);assert.deepEqual(recall(s,missions[0].id,true),s)});
test('invalid data is rejected or sanitized',()=>{let s=start(initial());assert.deepEqual(select(s,-1),s);assert.deepEqual(submit(s,99),s);assert.deepEqual(submit(s,null),s);s=load(JSON.stringify({...s,completedIds:[missions[2].id],xp:999,step:99,selected:999}));assert.equal(s.xp,0);assert.equal(s.step,0);assert.equal(s.selected,null);assert.deepEqual(s.completedIds,[])});
test('all choice and recall questions have bilingual valid answer and feedback',()=>{for(const m of missions){assert.equal(m.questions.length,3);for(const q of [...m.questions,m.recall]){assert.equal(q.ru.options.length,q.en.options.length);for(const lang of ['ru','en'])for(const field of ['scene','question','hint','good','bad'])assert.ok(q[lang][field],m.id+' '+lang+' '+field);assert.ok(q.ru.options[q.correct]);assert.ok(q.en.options[q.correct])}}});

import {chapterFor,chapterMissions,chapterStatus,activeChapter,chapters,renderLandmarkLights,chapterOutcomes} from '../dist/chapters.js';
test('chapter unlocking and v0.2 completed progress preserved',()=>{let s=initial();assert.equal(chapterStatus(missions,s,'garden'),'open');assert.equal(chapterStatus(missions,s,'design'),'locked');for(let i=0;i<3;i++)s=complete(s);s=load(JSON.stringify(s));assert.equal(s.xp,30);assert.equal(chapterStatus(missions,s,'garden'),'done');assert.equal(chapterStatus(missions,s,'design'),'open');assert.equal(activeChapter(missions,s).id,'design');assert.equal(activeMission(s).id,'design.user-flow');assert.equal(finished(s),false);for(let i=0;i<3;i++)s=complete(s);assert.equal(chapterStatus(missions,s,'design'),'done');assert.equal(s.xp,60)});
test('each stable mission belongs to exactly one chapter',()=>{assert.equal(new Set(missions.map(m=>m.id)).size,18);for(const m of missions)assert.ok(chapterFor(m));for(const c of chapters)assert.equal(chapterMissions(missions,c).length,3)});

import {locations,locationName,locationBriefs} from '../dist/locations.js';
import {runCandidate,fixtures,candidateB} from '../dist/code-lab.js';
test('all eight map labels are localized and chapter titles use the same source',()=>{assert.equal(locations.length,8);assert.equal(new Set(locations.map(l=>l.id)).size,8);for(const l of locations){assert.match(l.ru,/[А-Яа-яЁё]/);assert.doesNotMatch(l.ru,/[A-Za-z]/);assert.match(l.en,/[A-Za-z]/);assert.doesNotMatch(l.en,/[А-Яа-яЁё]/);assert.equal(locationName(l.id,'ru'),l.ru)}for(const c of chapters)for(const lang of ['ru','en'])assert.equal(c[lang].title,locationName(c.id,lang))});
test('v0.3 completion unlocks engineering without resetting XP or mastery',()=>{let s=initial();for(let i=0;i<6;i++)s=complete(s);s=recall(s,missions[0].id,true);s=load(JSON.stringify(s));assert.equal(s.xp,60);assert.equal(s.completedIds.length,6);assert.deepEqual(s.masteredIds,[missions[0].id]);assert.equal(chapterStatus(missions,s,'engineering'),'open');assert.equal(activeMission(s).id,'engineering.architecture');assert.equal(activeChapter(missions,s).id,'engineering');assert.equal(finished(s),false)});
test('engineering is inaccessible before completion of design',()=>{let s=initial();for(let i=0;i<5;i++)s=complete(s);assert.equal(chapterStatus(missions,s,'engineering'),'locked');assert.equal(activeMission(s).id,'design.acceptance')});
test('code lab executes four fixtures: A fails rate error, B passes all',()=>{const a=runCandidate('A'),b=runCandidate('B');assert.equal(a.length,fixtures.length);assert.equal(b.length,4);assert.deepEqual(a.filter(r=>!r.pass).map(r=>r.id),['error']);assert.equal(b.every(r=>r.pass),true);assert.deepEqual(runCandidate('unknown'),[]);assert.deepEqual(runCandidate('toString'),[]);assert.deepEqual(candidateB(2400,-1),{total:null,canPay:false});assert.deepEqual(candidateB(2400,NaN),{total:null,canPay:false})});

import {voice, generalVoice, missionVoice} from '../dist/zoe-voice.js';
test('every mission has distinct step-specific companion lines and bilingual feedback/reward',()=>{assert.deepEqual(Object.keys(voice).sort(),missions.map(m=>m.id).sort());for(const m of missions){const v=voice[m.id];assert.equal(v.prompts.length,m.questions.length);for(const lang of ['ru','en']){const prompts=m.questions.map((_,i)=>missionVoice(m.id,i,null)[lang]);const wins=m.questions.map((_,i)=>missionVoice(m.id,i,'correct')[lang]);assert.equal(new Set(prompts).size,3);assert.equal(new Set(wins).size,3);assert.ok(v.done[lang]);assert.ok(v.retry[lang]);assert.ok(prompts.every(Boolean));assert.ok(wins.every(Boolean))}}for(const v of Object.values(generalVoice))assert.ok(v.ru&&v.en)});
test('location phases retain educational meaning in both languages',()=>{for(const l of locations){assert.ok(l.phase.ru&&l.phase.en);assert.match(l.phase.ru,/[А-Яа-яЁё]/);assert.match(l.phase.en,/[A-Za-z]/);assert.ok(locationBriefs[l.id]?.ru&&locationBriefs[l.id]?.en)}});

import {story,beginStory,previousStory,nextStory,replayStory,endStory} from '../dist/story.js';
test('new session starts title screen; all prologue beats survive reload and are bilingual',()=>{let s=load(null);assert.equal(s.view,'cover');assert.deepEqual(load(JSON.stringify(s)),s);s=beginStory(s);assert.equal(s.view,'prologue');for(let i=0;i<story.length;i++){assert.equal(s.storyStep,i);assert.ok(story[i].line.ru&&story[i].line.en);assert.deepEqual(load(JSON.stringify(s)),s);s=nextStory(s)}assert.equal(s.storyStep,story.length-1);s=endStory(s);assert.equal(s.storySeen,true);assert.equal(s.view,'world');assert.equal(s.xp,0)});
test('replay and skip preserve completed, mastery, attempts and XP including legacy state',()=>{let s=complete(initial());s=recall(s,missions[0].id,true);delete s.storySeen;delete s.storyStep;s=load(JSON.stringify(s));assert.equal(s.storySeen,true);assert.equal(s.view,'receipt');const saved=s;s=endStory(nextStory(replayStory(s)));for(const k of ['completedIds','masteredIds','xp','attempts','step','selected','feedback'])assert.deepEqual(s[k],saved[k]);assert.equal(s.view,'world')});

import {faceFor,reactionFor,expressions} from '../dist/zero.js';
test('Zero contextual face and playful interactions do not change learning state',()=>{assert.equal(faceFor('idle'),'idle');assert.equal(faceFor('celebrate'),'laugh');assert.equal(faceFor('think'),'calm');assert.equal(faceFor('idle',true),'focus');for(let i=0;i<12;i++){const r=reactionFor(i);assert.ok(expressions.includes(r.face));assert.ok(r.line.ru&&r.line.en);assert.equal(reactionFor(i,true).face,'calm')}});
test('camera prologue introduces Zoe first and keeps the interaction on the cart',()=>{assert.equal(story[0].line.ru,'Привет, меня зовут Зои!');assert.equal(story[0].line.en,'Hi, I’m Zoe!');assert.equal(story[1].speaker,'zero');assert.equal(story.filter(beat=>beat.inspect).length,1);assert.equal(story[3].inspect,true);assert.equal(story.length,5)});

test('title screen and previous dialogue are reversible without affecting learning',()=>{const initialCover=initial();let s=beginStory(initialCover);assert.equal(s.view,'prologue');assert.deepEqual(previousStory(s),s);s=nextStory(s);assert.equal(s.storyStep,1);assert.equal(previousStory(s).storyStep,0);assert.equal(s.xp,0);assert.deepEqual(beginStory(s),s)});

test('optional Market has a restorable view but never gates or awards campaign progress',()=>{const saved={...initial(),view:'market',storySeen:true};const restored=load(JSON.stringify(saved));assert.equal(restored.view,'market');assert.equal(restored.xp,0);assert.deepEqual(restored.completedIds,[]);assert.equal(chapterStatus(missions,restored,'market'),'open');assert.equal(activeChapter(missions,restored).id,'garden');assert.equal(missions.length,18)});

test('first mission checkout evidence is explicitly fictional and supports the unchanged observed-problem decision',async()=>{
 const {renderOrderTrace}=await import('../dist/first-questions.js');
 for(const locale of ['ru','en']){
  const html=renderOrderTrace(locale);
  assert.equal((html.match(/data-outcome="closed"/g)||[]).length,3);
  assert.equal((html.match(/data-outcome="confirmed"/g)||[]).length,1);
  assert.ok(html.includes(locale==='ru'?'Учебные данные':'Fictional data'));
 }
 assert.equal(missions[0].questions[0].id,'observe-problem');
 assert.equal(missions[0].questions[0].correct,1);
});

test('map restores only completed canonical chapter landmarks, without mutating progress',()=>{
 let s=initial();assert.equal(renderLandmarkLights(missions,s),'');
 for(let i=0;i<missions.length;i++){
  s=complete(s);const before=JSON.stringify(s),html=renderLandmarkLights(missions,s);
  assert.equal((html.match(/data-restored-landmark=/g)||[]).length,Math.floor((i+1)/3));
  for(const [index,c] of chapters.entries()){
   assert.equal(html.includes('data-restored-landmark="'+c.id+'"'),(index+1)*3<=i+1);
   assert.ok(chapterOutcomes[c.id].ru&&chapterOutcomes[c.id].en);
  }
  assert.equal(JSON.stringify(s),before);
 }
 assert.equal(s.xp,180);
 assert.equal(renderLandmarkLights(missions,initial()),'');
});
test('interview reveals only the previous accepted exchange in either language',async()=>{
 const {renderInterviewExchange}=await import('../dist/missions.js');
 const m=missions.find(m=>m.id==='discovery.user-interview');
 for(const lang of ['ru','en']){
  const first=renderInterviewExchange(0,lang),second=renderInterviewExchange(1,lang),third=renderInterviewExchange(2,lang);
  assert.ok(first.includes(lang==='ru'?'Учебная симуляция':'Scripted simulation'));
  assert.ok(!first.includes('interview-turn'));
  assert.ok(second.includes(m.questions[0][lang].options[m.questions[0].correct]));
  assert.ok(!second.includes(m.questions[1][lang].options[m.questions[1].correct]));
  assert.ok(third.includes(m.questions[1][lang].options[m.questions[1].correct]));
  assert.ok(third.includes(lang==='ru'?'заказала в другом месте':'ordered elsewhere'));
  assert.ok(!third.includes(m.questions[2][lang].options[m.questions[2].correct]));
 }
 assert.equal(renderInterviewExchange(-1),'');assert.equal(renderInterviewExchange(3),'');
});
