import test from 'node:test';
import assert from 'node:assert/strict';
import {createAccountDraftStore} from '../dist/account-drafts.js';
import {initial,validateCampaignRecord} from '../dist/model.js';
import {initialProject,validateProjectRecord} from '../dist/project.js';

const gameId='product-engineering';
const owner='user-a';
const validate=s=>s.campaign.v===3&&s.project.v===2;
const pending=(n=1,baseRevision=2)=>({baseRevision,campaign:{v:3,n},project:{v:2,n}});
function fixture(){
 const values=new Map();let denied=false,quota=false,removeDenied=false,writes=0,clears=0;
 const storage={
  getItem(key){if(denied)throw Error('access');return values.get(key)??null},
  setItem(key,value){if(quota){const e=Error('full');e.name='QuotaExceededError';throw e}writes++;values.set(key,value)},
  removeItem(key){if(removeDenied)throw Error('access');clears++;values.delete(key)}
 };
 const store=options=>createAccountDraftStore({storage,gameId,validate,...options});
 return {values,store,key:()=>[...values.keys()][0],deny:v=>{denied=v},quota:v=>{quota=v},denyRemove:v=>{removeDenied=v},writes:()=>writes,clears:()=>clears};
}

test('explicit read enables durable, versioned account snapshots; successful writes never retain top-level credentials',()=>{
 const f=fixture(),draft=f.store().open(owner),value=pending();
 assert.equal(draft.save(value).status,'blocked');
 assert.equal(draft.clear().status,'blocked');
 assert.deepEqual(draft.read(),{ok:true,status:'missing',value:null,canWrite:true});
 assert.equal(draft.save({...value,refresh_token:'secret',access_token:'secret'}).status,'saved');
 assert.equal(f.values.size,1);
 assert.doesNotMatch([...f.values.values()][0],/secret|token/);
 value.campaign.n=99;
 const recovered=f.store().open(owner).read();
 assert.deepEqual(recovered.value,pending());
 assert.equal(draft.save(pending()).status,'unchanged');
 assert.equal(f.writes(),1);
 assert.equal(draft.clear().status,'cleared');
 assert.equal(f.store().open(owner).read().status,'missing');
 assert.equal(draft.clear().status,'unchanged');
 assert.equal(f.clears(),1);
});

test('owner, game and backend namespace scopes remain independent; guest keys never touched',()=>{
 const f=fixture(),a=f.store().open(owner);
 f.values.set('guest-progress','guest');
 a.read();a.save(pending());
 for(const other of [f.store().open('user-b'),f.store({gameId:'dex'}).open(owner),f.store({namespace:'another-backend'}).open(owner)]){
  assert.equal(other.read().status,'missing');
  assert.equal(other.save(pending(9)).status,'saved');
 }
 assert.deepEqual(a.read().value,pending());
 assert.equal(a.clear().status,'cleared');
 assert.equal(f.values.get('guest-progress'),'guest');
 assert.equal(f.values.size,4);
});

test('different tabs cannot update or delete newer drafts after reading a stale snapshot',()=>{
 const f=fixture(),a=f.store().open(owner),b=f.store().open(owner);
 a.read();a.save(pending());
 b.read();a.save(pending(2));
 assert.equal(b.clear().status,'conflict');
 assert.equal(b.save(pending(3)).status,'conflict');
 assert.deepEqual(f.store().open(owner).read().value,pending(2));
 assert.equal(b.read().status,'ok'); // caller's explicit reconciliation
 assert.equal(b.save(pending(3,3)).status,'saved');
 assert.equal(a.save(pending(2)).status,'conflict'); // compare before noop
 assert.equal(b.clear().status,'cleared');
 assert.equal(a.clear().status,'conflict');
});

test('missing baseline compares even before a no-op; external deletion is a conflict',()=>{
 const f=fixture(),a=f.store().open(owner),b=f.store().open(owner);
 a.read();b.read();
 b.save(pending());
 assert.equal(a.clear().status,'conflict');
 a.read();
 b.clear();
 assert.equal(a.save(pending()).status,'conflict');
 assert.equal(f.values.size,0);
});

test('corrupt, foreign and future-version records are never cleared or overwritten',()=>{
 const f=fixture(),seed=f.store().open(owner);seed.read();seed.save(pending());
 const key=f.key(),original=JSON.parse(f.values.get(key));
 for(const [raw,status] of [
  ['{','invalid'],['null','invalid'],[JSON.stringify({...original,v:2}),'unsupported'],
  [JSON.stringify({...original,ownerId:'user-b'}),'invalid'],
  [JSON.stringify({...original,gameId:'dex'}),'invalid'],
  [JSON.stringify({...original,namespace:'other'}),'invalid'],
  [JSON.stringify({...original,baseRevision:-1}),'invalid'],
  [JSON.stringify({...original,campaign:{v:99}}),'invalid'],
  [JSON.stringify({...original,extra:'unknown schema'}),'invalid']
 ]){
  f.values.set(key,raw);
  const d=f.store().open(owner);
  assert.equal(d.read().status,status);
  assert.equal(d.save(pending()).status,'blocked');
  assert.equal(d.clear().status,'blocked');
  assert.equal(f.values.get(key),raw);
 }
});

test('unavailable storage and failed writes/removal retain the original safe baseline',()=>{
 const f=fixture(),d=f.store().open(owner);
 f.deny(true);
 assert.equal(d.read().status,'unavailable');
 f.deny(false);
 assert.equal(d.save(pending()).status,'blocked');
 d.read();d.save(pending());
 f.quota(true);
 assert.equal(d.save(pending(2)).reason,'quota');
 assert.deepEqual(f.store().open(owner).read().value,pending());
 f.quota(false);assert.equal(d.save(pending(2)).status,'saved');
 f.denyRemove(true);assert.equal(d.clear().status,'unavailable');
 f.denyRemove(false);assert.equal(d.clear().status,'cleared');
});

test('rejects invalid input and revisions with no storage write, including thrown validators',()=>{
 const f=fixture(),d=f.store().open(owner);d.read();
 const cycle=pending();cycle.campaign.self=cycle;
 for(const bad of [undefined,null,{},pending(1,-1),pending(1,1.5),pending(1,2147483647),pending(1,NaN),{...pending(),campaign:{v:99}},cycle])
  assert.equal(d.save(bad).status,'invalid');
 assert.equal(f.writes(),0);
 const broken=f.store({validate:()=>{throw Error()}}).open(owner);broken.read();
 assert.equal(broken.save(pending()).status,'invalid');
 assert.throws(()=>f.store().open(''));
 assert.throws(()=>f.store({gameId:'bad/id'}));
});

test('actual campaign/project validators accept current snapshots and preserve both together',()=>{
 const f=fixture(),store=f.store({validate:s=>validateCampaignRecord(s.campaign)&&validateProjectRecord(s.project)}),d=store.open(owner);
 const value={baseRevision:0,campaign:initial(),project:initialProject()};
 d.read();
 assert.equal(d.save(value).status,'saved');
 assert.deepEqual(store.open(owner).read().value,value);
});

test('pending account snapshots retain optional market artifact under existing owner and revision',async()=>{
 const {setNote}=await import('../dist/project.js');
 const f=fixture(),store=f.store({validate:s=>validateCampaignRecord(s.campaign)&&validateProjectRecord(s.project)}),d=store.open(owner);
 const value={baseRevision:0,campaign:initial(),project:setNote(initialProject(),[],'market.profile','Market hypothesis')};
 d.read();assert.equal(d.save(value).ok,true);
 assert.deepEqual(store.open(owner).read().value,value);
 assert.notEqual(store.open('user-b').read().value?.project?.notes?.['market.profile'],'Market hypothesis');
});

test('malformed or future owner-scoped raw drafts can be exported byte-for-byte without unlocking writes',()=>{
 const f=fixture(),d=f.store().open(owner);d.read();d.save(pending());
 const key=f.key(),valid=JSON.parse(f.values.get(key)),writes=f.writes(),clears=f.clears();
 for(const [raw,status] of [
  ['  { malformed text\n','invalid'],
  [JSON.stringify({...valid,v:42},null,2),'unsupported'],
  [JSON.stringify({...valid,campaign:{v:99}}),'invalid']
 ]){
  f.values.set(key,raw);
  assert.deepEqual(d.read(),{ok:false,status,value:null,canWrite:false,raw});
  assert.equal(d.save(pending(8)).status,'blocked');
  assert.equal(d.clear().status,'blocked');
  assert.equal(f.values.get(key),raw);
  for(const other of [f.store().open('user-b'),f.store({gameId:'dex'}).open(owner),f.store({namespace:'another-backend'}).open(owner)]){
   const read=other.read();assert.equal(read.status,'missing');assert.equal(Object.hasOwn(read,'raw'),false);
  }
 }
 assert.equal(f.writes(),writes);assert.equal(f.clears(),clears);
});

test('recovery raw value is withheld for explicit foreign scope, unavailable storage, and non-string results',()=>{
 const f=fixture(),d=f.store().open(owner);d.read();d.save(pending());
 const key=f.key(),valid=JSON.parse(f.values.get(key));
 for(const raw of [JSON.stringify({...valid,ownerId:'other'}),JSON.stringify({...valid,gameId:'dex'}),JSON.stringify({...valid,v:2,namespace:'another-backend'}),JSON.stringify({...valid,v:null,ownerId:'other'}),{bad:true}]){
  f.values.set(key,raw);const read=d.read();
  assert.equal(read.ok,false);assert.equal(read.canWrite,false);assert.equal(Object.hasOwn(read,'raw'),false);
  assert.equal(d.clear().status,'blocked');assert.equal(f.values.get(key),raw);
 }
 f.deny(true);assert.equal(Object.hasOwn(d.read(),'raw'),false);
 f.deny(false);f.values.set(key,JSON.stringify(valid));assert.equal(Object.hasOwn(d.read(),'raw'),false);
});

test('explicit quarantine copies exact unreadable bytes before releasing the owner-scoped pending slot',()=>{
 const f=fixture(),d=f.store().open(owner);d.read();d.save(pending());
 const key=f.key(),archive=key+':quarantine',raw='  { malformed text\n';
 f.values.set(key,raw);f.values.set('guest-progress','keep');
 assert.equal(d.quarantine().status,'blocked');
 assert.equal(d.read().raw,raw);assert.equal(d.quarantine().status,'archived');
 assert.equal(f.values.has(key),false);assert.equal(f.values.get(archive),raw);assert.equal(f.values.get('guest-progress'),'keep');
 assert.equal(d.save(pending()).status,'blocked');assert.equal(d.readArchive().raw,raw);
 assert.equal(f.store().open('user-b').readArchive().status,'missing');
 assert.equal(d.read().status,'missing');assert.equal(d.save(pending(2)).ok,true);assert.equal(d.readArchive().raw,raw);
});
test('quarantine refuses foreign scope, changed raw data, quota failure, and a different existing archive',()=>{
 const f=fixture(),d=f.store().open(owner);d.read();d.save(pending());
 const key=f.key(),archive=key+':quarantine',valid=f.values.get(key);
 f.values.set(key,JSON.stringify({...JSON.parse(valid),ownerId:'other'}));d.read();assert.equal(d.quarantine().status,'blocked');assert.equal(f.values.has(archive),false);
 f.values.set(key,'broken');d.read();f.values.set(key,'different');assert.equal(d.quarantine().status,'conflict');assert.equal(f.values.get(key),'different');
 d.read();f.quota(true);assert.equal(d.quarantine().reason,'quota');assert.equal(f.values.get(key),'different');
 f.quota(false);f.values.set(archive,'prior');assert.equal(d.quarantine().status,'archive_exists');assert.equal(f.values.get(archive),'prior');assert.equal(f.values.get(key),'different');
 f.values.delete(archive);f.denyRemove(true);assert.equal(d.quarantine().status,'unavailable');assert.equal(f.values.get(archive),'different');assert.equal(f.values.get(key),'different');
 f.denyRemove(false);assert.equal(d.quarantine().status,'archived');assert.equal(f.values.has(key),false);
});
