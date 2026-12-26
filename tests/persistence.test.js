import test from 'node:test';
import assert from 'node:assert/strict';
import {createPersistence,readLegacyCampaign} from '../dist/persistence.js';
import {validateProjectRecord,loadProject} from '../dist/project.js';
const key='save',value={v:1,n:3};
const valid=record=>Number.isInteger(record.n);
function fixture(raw=null){
 let writes=0,fail=false;
 const values=new Map(raw===null?[]:[[key,raw]]);
 const storage={getItem:k=>values.get(k)??null,setItem(k,value){if(fail){const e=new Error('full');e.name='QuotaExceededError';throw e}writes++;values.set(k,value)}};
 const create=(config={})=>createPersistence({storage,key,versions:[1],validate:valid,...config});
 return {storage,values,create,writes:()=>writes,fail:x=>{fail=x}};
}
test('explicit read and unchanged writes',()=>{
 const f=fixture(),p=f.create();assert.equal(p.save(value).status,'blocked');
 assert.deepEqual(p.read(),{ok:true,status:'missing',value:null,raw:null,canWrite:true});
 assert.equal(p.save(value).status,'saved');assert.equal(p.save(value).status,'unchanged');assert.equal(f.writes(),1);
 const other=f.create();assert.deepEqual(other.read().value,value);
});
test('malformed and unsupported records remain untouched, including validator and decode failure',()=>{
 for(const [raw,status] of [['{','invalid'],['[]','invalid'],['null','invalid'],['{"n":3}','invalid'],['{"v":2,"n":3}','unsupported'],['{"v":1,"n":"3"}','invalid']]){
  const f=fixture(raw),p=f.create();const r=p.read();assert.equal(r.status,status);assert.equal(r.raw,raw);assert.equal(r.canWrite,false);assert.equal(p.save(value).status,'blocked');assert.equal(f.values.get(key),raw);assert.equal(f.writes(),0);
 }
 for(const config of [{validate:()=>{throw new Error()}},{decode:()=>{throw new Error()}}]){
  const raw=JSON.stringify(value),f=fixture(raw),p=f.create(config);assert.equal(p.read().status,'invalid');assert.equal(p.save(value).status,'blocked');assert.equal(f.values.get(key),raw);
 }
});
test('separate tabs refuse stale writes, including deletion; explicit reload is required',()=>{
 const initial=JSON.stringify(value),f=fixture(initial),a=f.create(),b=f.create();a.read();b.read();
 const next={v:1,n:4};assert.equal(a.save(next).status,'saved');assert.equal(b.save(value).status,'conflict');
 assert.equal(f.values.get(key),JSON.stringify(next));f.values.set(key,initial);assert.equal(b.save(next).status,'conflict');
 assert.deepEqual(b.read().value,value);assert.equal(b.save(next).status,'saved');f.values.delete(key);
 assert.equal(b.save(next).status,'conflict');assert.equal(f.values.has(key),false);assert.equal(b.read().status,'missing');assert.equal(b.save(next).status,'saved');
});
test('quota retry keeps baseline and rechecks concurrent changes',()=>{
 const f=fixture(JSON.stringify(value)),p=f.create();p.read();f.fail(true);
 const next={v:1,n:4},result=p.save(next);assert.equal(result.status,'unavailable');assert.equal(result.reason,'quota');assert.equal(result.canWrite,true);assert.equal(f.values.get(key),JSON.stringify(value));
 f.fail(false);assert.equal(p.save(next).status,'saved');f.fail(true);assert.equal(p.save(value).status,'unavailable');f.values.set(key,'changed');f.fail(false);assert.equal(p.save(value).status,'conflict');assert.equal(f.values.get(key),'changed');
});
test('inaccessible storage requires a successful explicit read, and transient errors during save are retryable',()=>{
 const f=fixture(),get=()=>{if(blocked)throw new Error('SecurityError');return f.storage};let blocked=true;
 const p=f.create({storage:get});assert.equal(p.read().status,'unavailable');assert.equal(p.save(value).status,'blocked');blocked=false;
 assert.equal(p.save(value).status,'blocked');assert.equal(p.read().status,'missing');blocked=true;assert.equal(p.save(value).status,'unavailable');blocked=false;assert.equal(p.save(value).status,'saved');
});
test('reject malformed outgoing data and unsupported versions without writing',()=>{
 const f=fixture(),p=f.create();p.read();const cycle={v:1,n:1};cycle.self=cycle;
 for(const bad of [undefined,null,{v:9,n:0},{v:1,n:'0'},cycle])assert.equal(p.save(bad).status,'invalid');assert.equal(f.writes(),0);
});
test('explicit migration with a lossless decode keeps original raw snapshot',()=>{
 const legacy={v:1,n:0},f=fixture(JSON.stringify(legacy)),p=f.create({versions:[1,2],decode:(_raw,r)=>({...r,v:2})});
 const loaded=p.read();assert.deepEqual(loaded.value,{v:2,n:0});assert.equal(loaded.raw,JSON.stringify(legacy));assert.equal(f.writes(),0);
 assert.equal(p.save(loaded.value).status,'saved');assert.equal(f.values.get(key),JSON.stringify({v:2,n:0}));
});
test('project adapter protects noncanonical data and preserves archived notes',()=>{
 const invalid={v:1,name:'name',notes:{old:{text:'cannot decode without loss'}}},f=fixture(JSON.stringify(invalid)),p=f.create({validate:validateProjectRecord,decode:loadProject});
 assert.equal(p.read().status,'invalid');assert.equal(p.save({v:1,name:'',notes:{}}).status,'blocked');assert.deepEqual(JSON.parse(f.values.get(key)),invalid);
 const project={v:1,name:'test',notes:{'retired.mission':' retained verbatim '}};f.values.set(key,JSON.stringify(project));const r=p.read();assert.deepEqual(r.value,project);assert.equal(p.save({...r.value,name:'changed'}).status,'saved');assert.equal(JSON.parse(f.values.get(key)).notes['retired.mission'],' retained verbatim ');
});

test('legacy event-log backup preserves exact strings and reads only fixed campaign keys',()=>{
 const originals={'ai-product-quest-campaign-v1':' {"eventLog":[]} ','ai-product-quest-flow-v1':'{bad','ai-product-quest-mission-v2':'','ai-product-quest-progress':'{"old":true}'};
 const f=fixture();for(const [k,v] of Object.entries(originals))f.values.set(k,v);
 f.values.set('buildworld.auth.refresh.v1.example','secret');f.values.set('buildworld.first-playable.v1','new');
 const reads=[];const result=readLegacyCampaign({getItem:k=>{reads.push(k);return f.storage.getItem(k)}});
 assert.deepEqual(result,{status:'found',records:originals});assert.deepEqual(reads,Object.keys(originals));assert.equal(f.writes(),0);
 assert.deepEqual(readLegacyCampaign(fixture().storage),{status:'missing',records:{}});
 assert.deepEqual(readLegacyCampaign({getItem(){throw Error('disabled')}}),{status:'unavailable',records:{}});
});
