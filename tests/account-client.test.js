import test from 'node:test';
import assert from 'node:assert/strict';
import {createAccountClient} from '../dist/account-client.js';
const config={url:'https://example.supabase.co',publishableKey:'sb_publishable_test'};
const user={id:'user-a',email:'a@example.org'};
const session=(n=1,u=user,expires=3600)=>({access_token:'access-'+n,refresh_token:'refresh-'+n,expires_in:expires,user:u});
const json=(body,status=200)=>new Response(body===null?null:JSON.stringify(body),{status});
function fixture(){
 const calls=[],handlers=[],values=new Map();let count=0,time=0;
 const storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
 let queue=Promise.resolve();
 const locks={request(_k,fn){const next=queue.then(fn);queue=next.catch(()=>{});return next}};
 const fetchImpl=async(url,options)=>{const call={url,options,body:options.body?JSON.parse(options.body):null};calls.push(call);const h=handlers.shift();assert.ok(h,'unexpected fetch: '+url);return h(call)};
 const create=(options={})=>createAccountClient({config,fetchImpl,storage,locks,now:()=>time,idFactory:()=>`owner-${++count}`,...options});
 const respond=(value,status=200)=>handlers.push(()=>json(value,status));
 return {calls,handlers,storage,values,create,respond,setTime:n=>time=n};
}
const row={user_id:user.id,game_id:'buildworld',revision:1,campaign:{v:1},project:{v:1}};
test('blank config or secret/admin credentials fail closed',async()=>{
 const f=fixture();for(const c of [{url:'',publishableKey:''},{...config,publishableKey:'sb_secret_bad'},{...config,publishableKey:'legacy-jwt'},{...config,url:'http://example.test'}]){const a=f.create({config:c});assert.equal(a.configured,false);assert.equal((await a.requestOtp(user.email)).status,'not_configured');assert.equal((await a.restore()).status,'not_configured')}assert.equal(f.calls.length,0);
});
test('numeric OTP request and verify keep tokens private, ephemeral by default',async()=>{
 const f=fixture(),a=f.create();f.respond(null,204);assert.equal((await a.requestOtp(user.email)).ok,true);
 assert.equal(f.calls[0].url,config.url+'/auth/v1/otp');assert.deepEqual(f.calls[0].body,{email:user.email,create_user:true});assert.equal(f.calls[0].options.headers.apikey,config.publishableKey);assert.equal(f.calls[0].options.redirect,'error');
 assert.equal((await a.verifyOtp(user.email,'not-code')).status,'invalid');f.respond(session());const r=await a.verifyOtp(user.email,'012345');assert.deepEqual(r.data,{user,persistent:false});assert.deepEqual(a.session(),r.data);assert.deepEqual(f.calls[1].body,{type:'email',email:user.email,token:'012345'});assert.equal(f.values.size,0);assert.equal(JSON.stringify(r).includes('refresh-'),false);
});
test('OTP failures and rate limiting have explicit outcomes',async()=>{
 const f=fixture(),a=f.create();f.respond({error_code:'over_email_send_rate_limit'},429);assert.equal((await a.requestOtp(user.email)).status,'rate_limited');
 f.respond({error_code:'otp_expired'},403);assert.equal((await a.verifyOtp(user.email,'123456')).status,'invalid');assert.equal(a.session(),null);
 f.handlers.push(()=>{throw new Error('offline')});assert.equal((await a.requestOtp(user.email)).status,'network');
});
test('remember opt-in rotates and persists only refresh token under lock; restored tab reads latest token',async()=>{
 const f=fixture(),a=f.create();f.respond(session(1));assert.equal((await a.verifyOtp(user.email,'123456',{remember:true})).data.persistent,true);
 const stored=()=>JSON.parse([...f.values.values()][0]);assert.equal(stored().refresh_token,'refresh-1');assert.equal(JSON.stringify(stored()).includes('access-'),false);assert.equal(JSON.stringify(stored()).includes(user.email),false);
 const b=f.create();f.respond(session(2));assert.equal((await b.restore()).data.persistent,true);assert.deepEqual(f.calls[1].body,{refresh_token:'refresh-1'});assert.equal(stored().refresh_token,'refresh-2');
 f.setTime(3_550_000);f.respond(session(3));f.respond([row]);assert.equal((await a.getGameSave('buildworld')).ok,true);assert.deepEqual(f.calls[2].body,{refresh_token:'refresh-2'});assert.equal(f.calls[3].options.headers.Authorization,'Bearer access-3');assert.equal(stored().refresh_token,'refresh-3');
});
test('without a browser lock a requested persistent session remains ephemeral',async()=>{
 const f=fixture(),a=f.create({locks:null});f.respond(session());assert.equal(a.canRemember,false);const r=await a.verifyOtp(user.email,'123456',{remember:true});assert.equal(r.data.persistent,false);assert.equal(r.warning,'persistence_unavailable');assert.equal(f.values.size,0);
});
test('profile and saves use authenticated filters, normalized rows, and optimistic conflict status',async()=>{
 const f=fixture(),a=f.create();f.respond(session());await a.verifyOtp(user.email,'123456');f.respond([]);assert.deepEqual(await a.getProfile(),{ok:true,status:'ok',data:null});assert.match(f.calls[1].url,/user_id=eq.user-a/);
 const profile={user_id:user.id,display_name:'Ada',locale:'en'};f.respond([profile]);assert.deepEqual((await a.saveProfile({display_name:'Ada',locale:'en'})).data,profile);assert.deepEqual(f.calls[2].body,profile);
 f.respond([row]);assert.deepEqual((await a.getGameSave('buildworld')).data,row);assert.match(f.calls[3].url,/game_id=eq.buildworld/);
 f.respond([row]);const input={gameId:'buildworld',expectedRevision:0,campaign:row.campaign,project:row.project};assert.deepEqual((await a.saveGame(input)).data,row);assert.deepEqual(f.calls[4].body,{p_game_id:'buildworld',p_expected_revision:0,p_campaign:row.campaign,p_project:row.project});
 f.respond({code:'40001'},400);const conflict=await a.saveGame(input);assert.equal(conflict.status,'conflict');assert.equal(conflict.code,'40001');
 assert.equal((await a.saveGame({...input,expectedRevision:null})).status,'invalid');
 f.respond([{...row,user_id:'other'}]);assert.equal((await a.getGameSave('buildworld')).status,'error');
});
test('expired access refreshes once, transient network errors retain token and never replay ambiguous writes',async()=>{
 const f=fixture(),a=f.create();f.respond(session());await a.verifyOtp(user.email,'123456');f.respond(null,401);f.respond(session(2));f.respond([row]);assert.equal((await a.getGameSave('buildworld')).ok,true);assert.equal(f.calls[2].body.refresh_token,'refresh-1');
 f.handlers.push(()=>{throw new Error('offline')});assert.equal((await a.saveGame({gameId:'buildworld',expectedRevision:1,campaign:row.campaign,project:row.project})).status,'network');assert.equal(f.handlers.length,0);assert.ok(a.session());
});
test('logout local scope clears shared persisted session, other tab cannot write after logout',async()=>{
 const f=fixture(),a=f.create();f.respond(session());await a.verifyOtp(user.email,'123456',{remember:true});const b=f.create();f.respond(session(2));await b.restore();f.respond(null,204);assert.equal((await a.signOut()).ok,true);assert.match(f.calls.at(-1).url,/logout\?scope=local$/);assert.equal(f.values.size,0);assert.equal(a.session(),null);assert.equal((await b.getGameSave('buildworld')).status,'auth_required');assert.equal(b.session(),null);
});
test('revocation network failure clears local session and reports failure; newer record not overwritten',async()=>{
 const f=fixture(),a=f.create();f.respond(session());await a.verifyOtp(user.email,'123456',{remember:true});f.handlers.push(()=>{throw new Error('offline')});assert.equal((await a.signOut()).status,'network');assert.equal(a.session(),null);assert.equal(f.values.size,0);
 const b=f.create();f.respond(session(2));await b.verifyOtp(user.email,'123456',{remember:true});const previous=[...f.values.values()][0],c=f.create();f.respond(session(3,{id:'user-b',email:'b@example.org'}));const verified=await c.verifyOtp('b@example.org','123456',{remember:true});assert.equal(verified.data.persistent,false);assert.equal([...f.values.values()][0],previous);
});
