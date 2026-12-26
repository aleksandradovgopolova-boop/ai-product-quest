import {test} from 'node:test';
import assert from 'node:assert/strict';
import {missions,initial} from '../dist/model.js';
import {courseDayAction,currentCourseWeek,renderCourseRoute} from '../dist/course-route.js';

const stateWith=(n,locale='ru')=>({...initial(),locale,completedIds:missions.slice(0,n).map(m=>m.id)});
const go=(day,n=0)=>courseDayAction({missions,state:stateWith(n),day});

test('canonical mission order is scheduled exactly once across 21 days',()=>{
 assert.equal(missions.length,18);
 const ids=Array.from({length:21},(_,i)=>go(i+1,18)).filter(a=>a?.action==='practiceCard').map(a=>a.value);
 assert.deepEqual(ids,missions.map(m=>m.id));
});
test('optional days are never gates and do not claim completion',()=>{
 for(const n of [0,6,12,18]){
  assert.deepEqual(go(1,n),{action:'briefing'});
  assert.deepEqual(go(14,n),{action:'practice'});
  assert.deepEqual(go(21,n),{action:'project'});
 }
});
test('current can be started, completed can be reviewed, and later are locked',()=>{
 assert.deepEqual(go('2'),{action:'start'});
 assert.deepEqual(go(2,1),{action:'practiceCard',value:missions[0].id});
 assert.deepEqual(go(8,6),{action:'start'});
 assert.deepEqual(go(15,12),{action:'start'});
 assert.deepEqual(go(20,17),{action:'start'});
 assert.equal(go(3),null);
 for(const d of [null,undefined,0,22,-1,2.5,'1e1','02','',true,{},[]])assert.equal(go(d),null);
 const state={...initial(),completedIds:[missions[1].id]};
 assert.deepEqual(courseDayAction({missions,state,day:3}),{action:'practiceCard',value:missions[1].id});
 assert.equal(courseDayAction({missions,state,day:4}),null);
});
test('week defaults to current mission rather than enforcing a calendar',()=>{
 for(const [n,w] of [[0,1],[5,1],[6,2],[11,2],[12,3],[17,3],[18,3]]){
  assert.equal(currentCourseWeek({missions,state:stateWith(n)}),w);
 }
});
test('modal displays just one week, localized and accessible',()=>{
 for(const locale of ['ru','en']){
  const state=stateWith(0,locale),before=JSON.stringify(state);
  const html=renderCourseRoute({missions,state,week:1});
  assert.match(html,/role="dialog" aria-modal="true" aria-labelledby="course-title"/);
  assert.equal((html.match(/data-action="courseGo"/g)||[]).length,7);
  assert.equal((html.match(/aria-pressed="true"/g)||[]).length,1);
  assert.match(html,/data-action="courseMarket"/);
  assert.match(html,/data-value="2" data-state="current" aria-current="step"/);
  assert.match(html,/data-value="3" data-state="locked" disabled/);
  assert.ok(html.includes(missions[0][locale].title));
  assert.ok(html.includes(locale==='ru'?'Без дедлайнов'.toLowerCase():'no deadlines'));
  assert.equal(JSON.stringify(state),before);
 }
 const html=renderCourseRoute({missions,state:stateWith(8),week:2});
 assert.match(html,/data-value="8" data-state="done"/);
 assert.match(html,/data-value="14" data-state="flex"/);
 assert.doesNotMatch(html,/data-action="courseMarket"/);
});
test('route titles are escaped and absent missions have disabled rows',()=>{
 const catalog=[{id:'unsafe',ru:{title:'A <script>&"'},en:{title:'A <script>&"'}}];
 const html=renderCourseRoute({missions:catalog,state:stateWith(0),week:1});
 assert.match(html,/A &lt;script&gt;&amp;&quot;/);
 assert.doesNotMatch(html,/<script>/);
 assert.match(html,/data-value="3" data-state="missing" disabled/);
 assert.equal(courseDayAction({missions:catalog,state:stateWith(0),day:3}),null);
});

test('route distinguishes completed lessons still due for recall from recalled lessons',()=>{
 for(const locale of ['ru','en']){
  const state={...stateWith(2,locale),masteredIds:[missions[0].id,missions[4].id]};
  const before=JSON.stringify(state);
  const html=renderCourseRoute({missions,state,week:1});
  assert.match(html,/data-value="2" data-state="mastered"/);
  assert.match(html,/data-value="3" data-state="done"/);
  assert.match(html,/data-value="6" data-state="locked" disabled/);
  assert.ok(html.includes(locale==='ru'?'Повторено: 1/2':'Recalled: 1/2'));
  assert.deepEqual(courseDayAction({missions,state,day:2}),{action:'practiceCard',value:missions[0].id});
  assert.deepEqual(courseDayAction({missions,state,day:3}),{action:'practiceCard',value:missions[1].id});
  assert.equal(JSON.stringify(state),before);
 }
});
