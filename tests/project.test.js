import test from 'node:test';
import assert from 'node:assert/strict';
import {initialProject,loadProject,validateProjectRecord,exportAgentBrief,setNote,setProjectName,removeNote,noteCount,availableNotes,exportProject,canEdit,prompts,PROJECT_KEY,MAX_NOTE} from '../dist/project.js';
import {missions,initial,load,KEY} from '../dist/model.js';
import {chapters,chapterFor} from '../dist/chapters.js';
import {renderProject,renderProjectEditor} from '../dist/project-ui.js';
import {unlockedMoments,moments,planCards,addPlan,planResult,momentReaction} from '../dist/moments.js';
import {parseSoundPrefs} from '../dist/sound.js';
const ids=missions.map(m=>m.id),id=ids[0];
test('all 18 mission IDs have original bilingual project prompts',()=>{assert.deepEqual(Object.keys(prompts).sort(),ids.sort());for(const m of missions)assert.ok(prompts[m.id].ru&&prompts[m.id].en)});
test('no blank or unearned notes, no XP/state mutation; project namespace separate',()=>{
 const p=initialProject();assert.notEqual(PROJECT_KEY,KEY);assert.equal(setNote(p,[],id,'not yet'),p);assert.equal(setNote(p,[id],id,'  '),p);
 const state={...initial(),completedIds:[id],xp:10};const next=setNote(p,state.completedIds,id,'A real observation');
 assert.equal(next.notes[id],'A real observation');assert.equal(noteCount(next),1);assert.equal(state.xp,10);assert.equal(noteCount(p),0)
});
test('edit, persist, sanitize, keep notes after learning reset',()=>{
 const p=setNote(initialProject(),[id],id,'Русский текст');assert.deepEqual(loadProject(JSON.stringify(p)),p);
 const next=setNote(p,[],id,'Edited');assert.equal(noteCount(next),1);assert.equal(next.notes[id],'Edited');assert.ok(canEdit(next,[],id));assert.equal(availableNotes(next,[],missions).length,1);
 assert.equal(noteCount(removeNote(next,id)),0);assert.equal(noteCount(next),1);assert.equal(loadProject('broken').v,1);
 const corrupt=loadProject(JSON.stringify({v:1,notes:{[id]:'a'.repeat(MAX_NOTE+99),unknown:'x'},name:' A\nB '}));assert.equal(corrupt.notes[id].length,MAX_NOTE);assert.equal(corrupt.name,'A B');assert.equal(noteCount(corrupt),2);assert.equal(corrupt.notes.unknown,'x')
});
test('Markdown exports only authored notes, protects fence and does not leak campaign context',()=>{
 const p=setProjectName(setNote(initialProject(),[id],id,'<script>alert(1)</script>\n````'), 'My secret-free project');
 const md=exportProject(p,missions,'en');assert.match(md,/working draft/);assert.match(md,/`````text/);assert.match(md,/My secret-free project/);assert.doesNotMatch(md,/XP|completedIds|feedback/);assert.equal(exportProject(initialProject(),missions,'ru'),'');
});
test('project surfaces escape markup, support both languages and editable saved notes',()=>{
 const m=missions[0],p=setNote(initialProject(),[m.id],m.id,'<img src=x onerror=alert(1)>');
 for(const locale of ['ru','en']){
 const page=renderProject({p,missions,completed:[m.id],locale,chapters,chapterFor});const editor=renderProjectEditor({p,mission:m,draft:'</textarea><script>x</script>',locale});
 assert.ok(page.includes('&lt;img'));assert.ok(!page.includes('<img src=x'));assert.ok(editor.includes('&lt;/textarea&gt;'));assert.ok(!editor.includes('<script>x</script>'));assert.match(editor,/aria-modal="true"/)
 }
 assert.equal(load(JSON.stringify({...initial(),view:'project'})).view,'project')
});
test('story moments unlock only on completed chapters, no XP or random currency',()=>{
 const ordered=missions.map(m=>m.id);assert.deepEqual(unlockedMoments(missions,ordered.slice(0,2),chapters),[]);assert.deepEqual(unlockedMoments(missions,ordered.slice(0,3),chapters),['garden']);assert.deepEqual(unlockedMoments(missions,ordered,chapters),Object.keys(moments));
 for(const c of chapters){assert.ok(moments[c.id].zoe.ru&&moments[c.id].zero.en);assert.ok(momentReaction(c.id,0).line.ru)}
});
test('optional ordering puzzle permits mistakes, retry, no duplicates',()=>{
 let a=addPlan([],'verify');assert.equal(addPlan(a,'verify'),a);assert.equal(addPlan(a,'unknown'),a);a=addPlan(addPlan(a,'scope'),'change');assert.equal(planResult(a),false);assert.equal(planResult([]),null);assert.equal(planResult(planCards.reduce((x,c)=>addPlan(x,c.id),[])),true)
});
test('legacy sound mute remains muted and separate channels restore safely',()=>{
 assert.deepEqual(parseSoundPrefs('off',null),{enabled:false,music:true,effects:true});assert.deepEqual(parseSoundPrefs('on','{"music":false,"effects":true}'),{enabled:true,music:false,effects:true});assert.deepEqual(parseSoundPrefs(null,'broken'),{enabled:true,music:true,effects:true})
});

test('historical and prototype-named notes remain data, read-only and exportable',()=>{
 const historical=JSON.parse('{"v":1,"name":"","notes":{"retired.mission":" Old draft ","__proto__":"Archived prototype key"}}');
 assert.equal(validateProjectRecord(historical),true);
 const p=loadProject(JSON.stringify(historical));
 assert.deepEqual(p,historical);assert.equal(Object.getPrototypeOf(p.notes),Object.prototype);assert.equal(Object.hasOwn(p.notes,'__proto__'),true);
 assert.equal(canEdit(p,['retired.mission'],'retired.mission'),false);assert.equal(removeNote(p,'retired.mission'),p);
 const next=setNote(p,[id],id,'New draft');assert.equal(next.notes['retired.mission'],' Old draft ');
 for(const md of [exportProject(next,missions,'en'),exportAgentBrief(next,missions,'ru')]){assert.match(md,/retired\.mission/);assert.match(md,/ Old draft /);assert.match(md,/Archived prototype key/)}
});
test('strict validation rejects formats the legacy loader would otherwise lose',()=>{
 assert.equal(validateProjectRecord(initialProject()),true);
 assert.equal(validateProjectRecord({v:1,name:'ok',notes:{[id]:'a'.repeat(MAX_NOTE+1)}}),false);
 assert.equal(validateProjectRecord({v:1,name:' A ',notes:{}}),false);
 assert.equal(validateProjectRecord({v:1,name:'ok',notes:{unknown:{draft:'body'}}}),false);
 assert.equal(validateProjectRecord({v:1,name:'ok',notes:{},extra:'metadata'}),false);
 assert.equal(validateProjectRecord({v:1,name:'ok',notes:[]}),false);
});

test('Market artifact is independently editable, bounded on new writes, same v1 key and no mission reward',async()=>{
 const {MARKET_PROFILE_ID:id,marketProfile}=await import('../dist/market-profile.js');
 const {renderMarketScene}=await import('../dist/market-scene.js');
 const p=initialProject(),state=initial(),before=JSON.stringify(state);
 const text='Buyer: clinics\nEvidence: unknown\n````';
 assert.ok(canEdit(p,[],id));assert.equal(setNote(p,[],id,'  '),p);
 const next=setNote(p,[],id,text);
 assert.equal(next.v,1);assert.equal(next.notes[id],text);assert.equal(noteCount(next),1);
 assert.equal(availableNotes(next,[],missions).length,0);assert.equal(JSON.stringify(state),before);
 assert.ok(validateProjectRecord(next));assert.deepEqual(loadProject(JSON.stringify(next)),next);
 assert.equal(setNote(p,[],id,'x'.repeat(MAX_NOTE+1)).notes[id].length,MAX_NOTE);
 assert.deepEqual(removeNote(next,id),p);
 for(const locale of ['ru','en']){
  const page=renderProject({p:next,missions,completed:[],locale,chapters,chapterFor});
  const scene=renderMarketScene({locale,project:next});
  const editor=renderProjectEditor({p:next,mission:marketProfile,draft:text,locale});
  for(const html of [page,scene])assert.match(html,/data-action="projectEdit" data-value="market.profile"/);
  assert.match(editor,/Buyer: clinics/);assert.match(editor,/placeholder="/);
  for(const report of [exportProject(next,missions,locale),exportAgentBrief(next,missions,locale)]){
   assert.ok(report.includes(marketProfile[locale].card));assert.match(report,/`````text/);assert.doesNotMatch(report,/Archived artifacts|Архив материалов/);
  }
 }
});
test('historical market.profile text stays lossless until explicitly edited',()=>{
 const p={v:1,name:'',notes:{'market.profile':' '+ 'x'.repeat(MAX_NOTE+10)+' '}};
 assert.ok(validateProjectRecord(p));assert.deepEqual(loadProject(JSON.stringify(p)),p);
});

test('session editor buffers are distinguished from saved artifacts without mutation',async()=>{
 const {pendingProjectEdits}=await import('../dist/project.js');
 const p={v:1,name:'Saved',notes:{'market.profile':'Research'}};
 const cache=new Map([['market.profile','Research'],['design.prototype','  ']]);
 assert.deepEqual(pendingProjectEdits(p,'Saved',cache),{name:false,notes:[],any:false});
 cache.set('market.profile','');cache.set('design.prototype','New idea');
 assert.deepEqual(pendingProjectEdits(p,'New name',cache),{name:true,notes:['market.profile','design.prototype'],any:true});
 assert.equal(p.notes['market.profile'],'Research');assert.equal(cache.size,2);
});

test('project renders only pending editor links in both languages without including unsaved text in exports',()=>{
 const p=setNote(initialProject(),[id],id,'Persisted draft');
 for(const locale of ['ru','en']){
  const common={p,missions,completed:[id],locale,chapters,chapterFor};
  assert.doesNotMatch(renderProject(common),/project-pending-row/);
  const page=renderProject({...common,pending:{name:true,notes:[id,'market.profile']}});
  assert.match(page,/project-pending-row/);
  assert.match(page,new RegExp('data-action="projectDiscardEdit" data-value="'+id+'"'));
  assert.match(page,/data-action="projectDiscardEdit" data-value="market.profile"/);
  assert.match(page,/data-action="projectDiscardName"/);
 }
});
