import test from 'node:test';
import assert from 'node:assert/strict';
import {founderBoardState,renderFounderBoard} from '../dist/founder-board.js';
import {initialProject,setNote,removeNote,loadProject} from '../dist/project.js';
import {missions} from '../dist/model.js';
import {chapters,chapterFor} from '../dist/chapters.js';

const initial=(p=initialProject(),completed=[])=>({p,completed,missions,chapters,chapterFor});
const ids=missions.map(m=>m.id);
test('founder board uses the canonical six-stage artifact registry',()=>{
 const result=founderBoardState(initial());
 assert.deepEqual(result.rows.map(r=>r.id),chapters.map(c=>c.id));
 assert.equal(result.total,missions.length);
 assert.equal(result.saved,0);
 assert.deepEqual(result.rows.flatMap(r=>r.artifacts).map(a=>a.id),ids);
 assert.equal(result.rows.every(r=>r.artifacts.every(a=>a.state==='locked')),true);
 assert.deepEqual(result.next,{action:'world',id:ids[0]});
});
test('learning completion unlocks a draft but does not save or validate it',()=>{
 const result=founderBoardState(initial(initialProject(),ids.slice(0,4)));
 assert.equal(result.saved,0);
 assert.equal(result.rows[0].artifacts[0].state,'available');
 assert.deepEqual(result.next,{action:'projectEdit',id:ids[0]});
});
test('saved note counts reflect actual persisted drafts and survive campaign reset',()=>{
 const p=setNote(initialProject(),ids.slice(0,4),ids[3],'first design note');
 const next=setNote(p,ids.slice(0,4),ids[0],'a research observation');
 const reloaded=loadProject(JSON.stringify(next));
 const state=founderBoardState(initial(reloaded,[]));
 assert.equal(state.saved,2);
 assert.deepEqual(state.rows.map(r=>r.saved),[1,1,0,0,0,0]);
 assert.equal(state.rows[0].artifacts[0].state,'saved');
 assert.equal(state.rows[1].artifacts[0].state,'saved');
 assert.deepEqual(state.next,{action:'world',id:ids[1]});
 assert.equal(founderBoardState(initial(removeNote(reloaded,ids[0]),[])).saved,1);
});
test('next recommendation prefers editable missing drafts, even when prior drafts are locked after reset',()=>{
 const p=setNote(initialProject(),[ids[0]],ids[0],'note');
 const result=founderBoardState(initial(p,[ids[2]]));
 assert.deepEqual(result.next,{action:'projectEdit',id:ids[2]});
});
test('finish remains collection of drafts not product validation',()=>{
 const p=ids.reduce((s,id)=>setNote(s,ids,id,'unverified text'),initialProject());
 const result=founderBoardState(initial(p,ids));
 assert.equal(result.saved,missions.length);
 assert.deepEqual(result.next,{action:'world',id:null});
 for(const locale of ['ru','en']){
  const html=renderFounderBoard({...initial(p,ids),locale});
  assert.equal((html.match(/<button /g)||[]).length,1);
  assert.match(html,locale==='ru'?/Проверь их в реальном продукте/:/Validate them in your real product/);
 }
});
test('localized board has a single actionable recommendation and escapes dynamic titles',()=>{
 const injected=missions.map((m,i)=>i?m:{...m,ru:{...m.ru,card:'<script>x</script>'},en:{...m.en,card:'<img src=x onerror=alert(1)>'}});
 for(const locale of ['ru','en']){
  const html=renderFounderBoard({...initial(initialProject(),[ids[0]]),missions:injected,locale});
  assert.match(html,/data-action="projectEdit"/);
  assert.equal((html.match(/<button /g)||[]).length,1);
  assert.equal((html.match(/<li class="founder-stage"/g)||[]).length,6);
  assert.doesNotMatch(html,/<script>|<img src=x/);
  assert.match(html,/&lt;/);
  assert.match(html,locale==='ru'?/Сборка продукта/:/Product workshop/);
 }
});
