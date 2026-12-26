import test from 'node:test';
import assert from 'node:assert/strict';
import {createCloudSave} from '../dist/cloud-save.js';
import {createAccountDraftStore} from '../dist/account-drafts.js';
const gameId='product-engineering';
const campaign=n=>({v:3,n}),project=n=>({v:2,n});
const row=(revision,n,user_id='user-a')=>({game_id:gameId,revision,campaign:campaign(n),project:project(n),user_id});
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject}};
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function setup(){
 const calls=[],events=[];
 const client={saveGame(input){const d=deferred();calls.push({...d,input});return d.promise}};
 const cloud=createCloudSave({client,gameId,validate:s=>s.campaign.v===3&&s.project.v===2,decode:s=>s,onStatus:s=>events.push(s)});
 return {cloud,calls,events};
}
const success=(call,revision=call.input.expectedRevision+1,user='user-a')=>call.resolve({ok:true,status:200,data:{game_id:gameId,revision,user_id:user,campaign:call.input.campaign,project:call.input.project}});
test('coalesces rapid edits into serialized atomic writes, with current revision and dirty state',async()=>{
 const {cloud,calls}=setup();assert.equal(cloud.attach(null),null);assert.equal(cloud.status,'clean');
 assert.equal(calls.length,0);
 cloud.enqueue(campaign(1),project(1));cloud.enqueue(campaign(2),project(2));
 await tick();assert.equal(calls.length,1);assert.equal(calls[0].input.campaign.n,2);assert.equal(calls[0].input.project.n,2);assert.equal(calls[0].input.expectedRevision,0);
 cloud.enqueue(campaign(3),project(3));cloud.enqueue(campaign(4),project(4));
 assert.equal(cloud.dirty,true);assert.equal(calls.length,1);
 success(calls[0]);await tick();assert.equal(calls.length,2);assert.equal(calls[1].input.expectedRevision,1);assert.equal(calls[1].input.campaign.n,4);
 success(calls[1]);await tick();assert.equal(cloud.status,'clean');assert.equal(cloud.revision,2);assert.equal(cloud.dirty,false);
});
test('conflict latches, preserves pending and never overwrites even on explicit flush',async()=>{
 const {cloud,calls}=setup();cloud.attach(row(4,1));cloud.enqueue(campaign(2),project(2));await tick();
 calls[0].resolve({ok:false,status:409,data:{code:'40001'}});await tick();
 assert.equal(cloud.status,'conflict');assert.equal(cloud.dirty,true);assert.equal(cloud.revision,4);
 cloud.enqueue(campaign(3),project(3));assert.equal(await cloud.flush(),false);assert.equal(calls.length,1);
});
test('network error requires explicit flush and retries latest snapshot with same expected revision',async()=>{
 const {cloud,calls}=setup();cloud.attach(row(5,1));cloud.enqueue(campaign(2),project(2));await tick();
 calls[0].reject(Error('offline'));await tick();assert.equal(cloud.status,'error');assert.equal(cloud.dirty,true);
 cloud.enqueue(campaign(3),project(3));await tick();assert.equal(calls.length,1);
 const retry=cloud.flush();await tick();assert.equal(calls.length,2);assert.equal(calls[1].input.campaign.n,3);assert.equal(calls[1].input.expectedRevision,5);
 success(calls[1]);assert.equal(await retry,true);assert.equal(cloud.status,'clean');assert.equal(cloud.revision,6);
});
test('detached old session response cannot affect a newly attached different account',async()=>{
 const {cloud,calls}=setup();cloud.attach(row(1,1));cloud.enqueue(campaign(2),project(2));await tick();
 cloud.detach();assert.equal(cloud.status,'detached');assert.equal(cloud.dirty,false);
 cloud.attach(row(9,9,'user-b'));cloud.enqueue(campaign(10),project(10));await tick();assert.equal(calls.length,2);
 success(calls[0]);await tick();assert.equal(cloud.status,'saving');assert.equal(cloud.revision,9);assert.equal(cloud.dirty,true);
 success(calls[1],10,'user-b');await tick();assert.equal(cloud.status,'clean');assert.equal(cloud.revision,10);
});
test('no-op snapshot is skipped, including equivalent reordered property keys; status is async',async()=>{
 const {cloud,calls,events}=setup();const baseline=cloud.attach(row(1,1));assert.deepEqual(baseline,{campaign:campaign(1),project:project(1)});
 cloud.enqueue({n:1,v:3},{n:1,v:2});assert.equal(events.length,0);
 await tick();assert.equal(calls.length,0);assert.equal(cloud.dirty,false);assert.equal(events.at(-1).status,'clean');
});
test('a revert during a write must be committed after the in-flight newer revision',async()=>{
 const {cloud,calls}=setup();cloud.attach(row(7,1));cloud.enqueue(campaign(2),project(2));await tick();
 cloud.enqueue(campaign(1),project(1));success(calls[0]);await tick();
 assert.equal(calls.length,2);assert.equal(calls[1].input.campaign.n,1);assert.equal(calls[1].input.expectedRevision,8);
 success(calls[1]);await tick();assert.equal(cloud.revision,9);assert.equal(cloud.dirty,false);
});
test('invalid/future row and malformed response are not adopted or overwritten',async()=>{
 const {cloud,calls}=setup();assert.equal(cloud.attach({...row(1,1),campaign:{v:99}}),null);assert.equal(cloud.status,'invalid');
 assert.equal(cloud.enqueue(campaign(1),project(1)),false);assert.equal(await cloud.flush(),false);assert.equal(calls.length,0);
 cloud.attach(null);assert.equal(cloud.enqueue({v:99},project(1)),false);
 cloud.enqueue(campaign(1),project(1));await tick();calls[0].resolve({ok:true,status:200,data:row(7,1)});await tick();
 assert.equal(cloud.status,'invalid');assert.equal(cloud.revision,0);assert.equal(cloud.dirty,true);assert.equal(await cloud.flush(),false);
});
test('attachment detaches queued write before a request starts',async()=>{
 const {cloud,calls}=setup();cloud.attach(null);cloud.enqueue(campaign(1),project(1));cloud.detach();await tick();assert.equal(calls.length,0);
});
test('network timeout may have committed: reverting to old baseline still requires a CAS retry',async()=>{
 const {cloud,calls}=setup();cloud.attach(row(1,1));cloud.enqueue(campaign(2),project(2));await tick();
 calls[0].reject(Error('timeout'));await tick();cloud.enqueue(campaign(1),project(1));
 assert.equal(cloud.status,'error');assert.equal(cloud.dirty,true);
 const retry=cloud.flush();await tick();assert.equal(calls.length,2);assert.equal(calls[1].input.expectedRevision,1);assert.equal(calls[1].input.campaign.n,1);
 calls[1].resolve({ok:false,status:'conflict',code:'40001'});assert.equal(await retry,false);assert.equal(cloud.status,'conflict');
});

function localFixture(){
 const map=new Map();
 const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 const store=createAccountDraftStore({gameId,storage,validate:s=>s.campaign.v===3&&s.project.v===2});
 const attach=(cloud,remote,ownerId='user-a',remember=true)=>cloud.attach(remote,{ownerId,draftStore:store.open(ownerId),remember});
 return {store,attach};
}
test('durable queue survives reload, resumes same revision, and clears only after acknowledged save',async()=>{
 const {store,attach}=localFixture();
 let f=setup();attach(f.cloud,row(4,1));f.cloud.enqueue(campaign(2),project(2));
 assert.equal(f.cloud.durable,true);assert.equal(store.open('user-a').read().value.baseRevision,4);
 await tick();f.calls[0].reject(Error('offline'));await tick();
 f.cloud.detach();f=setup();assert.deepEqual(attach(f.cloud,row(4,1)),{campaign:campaign(2),project:project(2)});
 await tick();assert.equal(f.calls[0].input.expectedRevision,4);
 f.cloud.enqueue(campaign(3),project(3));success(f.calls[0]);await tick();
 assert.equal(store.open('user-a').read().value.baseRevision,5);assert.equal(f.calls[1].input.campaign.n,3);
 success(f.calls[1]);await tick();assert.equal(store.open('user-a').read().status,'missing');assert.equal(f.cloud.dirty,false);
});
test('recovery of stale local copy never writes; explicit discard clears only this owner',async()=>{
 const {store,attach}=localFixture();let f=setup();attach(f.cloud,row(4,1));f.cloud.enqueue(campaign(2),project(2));f.cloud.detach();
 f=setup();assert.deepEqual(attach(f.cloud,row(5,8)),{campaign:campaign(2),project:project(2)});
 assert.equal(f.cloud.status,'conflict');assert.equal(f.cloud.durable,true);assert.equal(await f.cloud.flush(),false);assert.equal(f.calls.length,0);
 f.cloud.enqueue(campaign(7),project(7));assert.equal(store.open('user-a').read().value.baseRevision,4);
 const other=setup();assert.deepEqual(attach(other.cloud,row(2,9,'user-b'),'user-b'),{campaign:campaign(9),project:project(9)});
 assert.equal(other.cloud.dirty,false);
 assert.equal(f.cloud.discardPending(),true);assert.equal(store.open('user-a').read().status,'missing');
});
test('ambiguous committed write is recognized without sending a duplicate revision',async()=>{
 const {store,attach}=localFixture();let f=setup();attach(f.cloud,row(4,1));f.cloud.enqueue(campaign(2),project(2));f.cloud.detach();
 f=setup();assert.deepEqual(attach(f.cloud,row(5,2)),{campaign:campaign(2),project:project(2)});
 await tick();assert.equal(f.calls.length,0);assert.equal(store.open('user-a').read().status,'missing');assert.equal(f.cloud.status,'clean');
});
test('simultaneous tab local draft cannot be overwritten or discarded by stale handle',async()=>{
 const {store,attach}=localFixture();const a=setup(),b=setup();attach(a.cloud,row(4,1));attach(b.cloud,row(4,1));
 a.cloud.enqueue(campaign(2),project(2));assert.equal(b.cloud.enqueue(campaign(3),project(3)),false);
 assert.equal(b.cloud.status,'conflict');assert.equal(b.cloud.discardPending(),false);assert.equal(store.open('user-a').read().value.campaign.n,2);
 await tick();assert.equal(b.calls.length,0);
});
test('non-remembered account keeps pending only in memory, first save is bound to authenticated owner',async()=>{
 const {store,attach}=localFixture();const f=setup();attach(f.cloud,null,'user-a',false);f.cloud.enqueue(campaign(1),project(1));assert.equal(f.cloud.durable,false);
 assert.equal(store.open('user-a').read().status,'missing');await tick();success(f.calls[0],1,'user-b');await tick();assert.equal(f.cloud.status,'invalid');
});

test('confirmed cloud adoption validates before clearing and keeps the same attachment',async()=>{
 const {store,attach}=localFixture();let f=setup();attach(f.cloud,row(4,1));f.cloud.enqueue(campaign(2),project(2));f.cloud.detach();
 f=setup();attach(f.cloud,row(5,8));assert.equal(f.cloud.status,'conflict');
 const original=store.open('user-a').read().value;
 for(const [bad,owner] of [[row(6,9,'user-b'),'user-a'],[row(6,9),'user-b'],[row(4,9),'user-a'],[{...row(6,9),game_id:'other'},'user-a'],[{...row(6,9),campaign:{v:99}},'user-a'],[row(2147483648,9),'user-a'],[null,'user-a']]){
  assert.equal(f.cloud.adoptRemote(bad,owner),null);
  assert.deepEqual(store.open('user-a').read().value,original);
  assert.equal(f.cloud.dirty,true);
 }
 const remote=row(6,9),snap=f.cloud.adoptRemote(remote,'user-a');
 assert.deepEqual(snap,{campaign:campaign(9),project:project(9)});
 assert.equal(f.cloud.status,'clean');assert.equal(f.cloud.revision,6);assert.equal(f.cloud.dirty,false);
 assert.equal(store.open('user-a').read().status,'missing');
 f.cloud.enqueue(snap.campaign,snap.project);await tick();assert.equal(f.calls.length,0);
 f.cloud.enqueue(campaign(10),project(10));await tick();assert.equal(f.calls[0].input.expectedRevision,6);
 success(f.calls[0]);await tick();assert.equal(f.cloud.revision,7);
});
test('confirmed cloud adoption refuses a changed local draft and does not adopt outside conflict',async()=>{
 const {store,attach}=localFixture();const a=setup();attach(a.cloud,row(4,1));
 assert.equal(a.cloud.adoptRemote(row(5,8),'user-a'),null);
 a.cloud.enqueue(campaign(2),project(2));a.cloud.detach();
 const b=setup();attach(b.cloud,row(5,8));
 const other=store.open('user-a');other.read();assert.equal(other.save({baseRevision:4,campaign:campaign(3),project:project(3)}).ok,true);
 assert.equal(b.cloud.adoptRemote(row(6,9),'user-a'),null);
 assert.equal(b.cloud.status,'conflict');assert.equal(b.cloud.dirty,true);
 assert.equal(store.open('user-a').read().value.campaign.n,3);
 await tick();assert.equal(b.calls.length,0);
});
