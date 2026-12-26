import test from 'node:test';
import assert from 'node:assert/strict';
import {projectReadinessState,renderProjectReadiness} from '../dist/project-readiness.js';
import {initialProject,setNote,removeNote} from '../dist/project.js';
import {missions} from '../dist/model.js';

const ids=missions.map(m=>m.id);
const input=(p=initialProject(),completed=[])=>({p,missions,completed});
test('review covers all original 18 mission notes, each once, without adding any score',()=>{
 const rows=projectReadinessState(input());
 assert.deepEqual(rows.map(r=>r.id),['demand','usable','safe','pilot']);
 assert.deepEqual(rows.flatMap(r=>r.materials.map(m=>m.id)).sort(),[...ids].sort());
 assert.equal(rows.every(r=>r.next===null&&r.materials.every(m=>m.state==='locked')),true);
});
test('learning completion unlocks a draft but is not evidence',()=>{
 const rows=projectReadinessState(input(initialProject(),ids));
 assert.equal(rows.every(r=>r.materials.every(m=>m.state==='available')),true);
 assert.equal(rows.every(r=>r.next.state==='available'),true);
});
test('one link per gate prefers editable missing draft then existing note after reset',()=>{
 const p=setNote(initialProject(),ids,'discovery.problem-vs-solution','example hypothesis');
 let rows=projectReadinessState(input(p,ids));
 assert.equal(rows[0].next.id,'discovery.user-interview');
 assert.equal(rows[0].materials[0].state,'saved');
 rows=projectReadinessState(input(p,[]));
 assert.deepEqual(rows[0].next,{id:'discovery.problem-vs-solution',state:'saved'});
 assert.equal(rows.slice(1).every(r=>r.next===null),true);
 assert.equal(projectReadinessState(input(removeNote(p,'discovery.problem-vs-solution'),[]))[0].next,null);
});
test('full set of drafts never establishes readiness or triggers any release action',()=>{
 const p=ids.reduce((s,id)=>setNote(s,ids,id,'<script>unverified draft</script>'),initialProject());
 const snapshot=JSON.stringify(p);
 for(const locale of ['ru','en']){
  const html=renderProjectReadiness({...input(p,ids),locale});
  assert.match(html,locale==='ru'?/не подтверждают готовность/:/do not establish readiness/);
  assert.equal((html.match(/<button type="button"/g)||[]).length,4);
  assert.equal((html.match(/data-action="projectEdit"/g)||[]).length,4);
  assert.doesNotMatch(html,/<script>|data-action="(release|publish|deploy)"/);
 }
 assert.equal(JSON.stringify(p),snapshot);
});
test('locked items never render editor controls; all links have canonical mission ids and localized escaped titles',()=>{
 const bare=renderProjectReadiness({...input(),locale:'ru'});
 assert.doesNotMatch(bare,/data-action="projectEdit"/);
 const only=missions[0];
 const modified=missions.map(m=>m===only?{...m,ru:{...m.ru,card:'<img onerror=x>'},en:{...m.en,card:'<script>evil</script>'}}:m);
 for(const locale of ['ru','en']){
  const html=renderProjectReadiness({...input(initialProject(),[only.id]),missions:modified,locale});
  assert.equal((html.match(/data-action="projectEdit"/g)||[]).length,1);
  assert.match(html,new RegExp('data-value="'+only.id+'"'));
  assert.match(html,/&lt;/);
  assert.doesNotMatch(html,/<img|<script>/);
 }
});
test('retired missions never appear as actionable links',()=>{
 const id=ids[0],p=setNote(initialProject(),ids,id,'retired note');
 const filtered=missions.filter(m=>m.id!==id);
 const html=renderProjectReadiness({...input(p,[]),missions:filtered,locale:'ru'});
 assert.doesNotMatch(html,/data-action="projectEdit"/);
});
