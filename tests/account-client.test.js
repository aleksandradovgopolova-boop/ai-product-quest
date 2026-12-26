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

function oauthFixture(f,start='https://game.example.org/quest/?utm_source=pilot#play'){
 const pending=new Map(),page={href:start},historyCalls=[];
 const sessionStorage={getItem:k=>pending.get(k)??null,setItem:(k,v)=>pending.set(k,v),removeItem:k=>pending.delete(k)};
 const history={state:{preserved:true},replaceState(state,_title,url){historyCalls.push({state,url});page.href=url}};
 const create=(options={})=>f.create({sessionStorage,location:page,history,...options});
 return {pending,page,historyCalls,create,sessionStorage,history};
}
test('Google and GitHub start S256 PKCE with same-origin redirect, no tokens or verifier in URL',async()=>{
 for(const provider of ['google','github']){
  const f=fixture(),o=oauthFixture(f),a=o.create();
  assert.equal(a.canOAuth,true);assert.equal((await a.beginOAuth('facebook')).status,'invalid');
  const r=await a.beginOAuth(provider,{remember:true});
  assert.equal(r.ok,true);const url=new URL(r.data.url),attempt=JSON.parse([...o.pending.values()][0]);
  assert.equal(url.origin,config.url);assert.equal(url.pathname,'/auth/v1/authorize');
  assert.equal(url.searchParams.get('provider'),provider);assert.equal(url.searchParams.get('redirect_to'),'https://game.example.org/quest/');
  assert.equal(url.searchParams.get('code_challenge_method'),'s256');assert.match(attempt.verifier,/^[-_A-Za-z0-9]{43}$/);
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(attempt.verifier));
  assert.equal(url.searchParams.get('code_challenge'),Buffer.from(hash).toString('base64url'));
  assert.equal(url.href.includes(attempt.verifier),false);assert.equal(f.values.size,0);assert.equal(f.calls.length,0);
  assert.equal(attempt.remember,true);
 }
});
test('OAuth callback sanitizes URL before exchange, consumes attempt once and uses existing persistent session rules',async()=>{
 const f=fixture(),o=oauthFixture(f),a=o.create();await a.beginOAuth('google',{remember:true});
 const attempt=JSON.parse([...o.pending.values()][0]);
 o.page.href='https://game.example.org/quest/?utm_source=pilot&code=oauth-code#play';
 const b=o.create();f.handlers.push(call=>{
  assert.equal(o.page.href,'https://game.example.org/quest/?utm_source=pilot#play');assert.equal(o.pending.size,0);
  assert.equal(call.url,config.url+'/auth/v1/token?grant_type=pkce');
  assert.deepEqual(call.body,{auth_code:'oauth-code',code_verifier:attempt.verifier});
  return json({...session(),provider_token:'provider-secret'});
 });
 const r=await b.completeOAuth();assert.equal(r.handled,true);assert.deepEqual(r.data,{user,persistent:true});
 assert.equal(JSON.stringify(r).includes('secret'),false);assert.equal(JSON.stringify(r).includes(attempt.verifier),false);
 assert.equal(JSON.stringify([...f.values]).includes('provider-secret'),false);
 assert.deepEqual(await b.completeOAuth(),{ok:true,status:'ok',data:null,handled:false});
 o.page.href='https://game.example.org/quest/?code=replay';assert.equal((await o.create().completeOAuth()).status,'invalid');
 assert.equal(f.calls.length,1);assert.equal(o.pending.size,0);assert.equal(o.historyCalls[0].state.preserved,true);
});
test('OAuth defaults to ephemeral and preserves unrelated remembered sessions',async()=>{
 const f=fixture(),o=oauthFixture(f),a=o.create();
 const prior=f.create();f.respond(session());await prior.verifyOtp(user.email,'123456',{remember:true});
 const saved=JSON.stringify([...f.values]);await a.beginOAuth('github',{remember:true});
 o.page.href='https://game.example.org/quest/?code=valid';f.respond(session(2,{id:'user-b',email:'b@example.org'}));
 const r=await o.create().completeOAuth();assert.equal(r.ok,true);assert.equal(r.data.persistent,false);assert.equal(r.warning,'persistence_unavailable');assert.equal(JSON.stringify([...f.values]),saved);
 const b=o.create();await b.beginOAuth('github');o.page.href='https://game.example.org/quest/?code=valid-again';f.respond(session(3));assert.equal((await o.create().completeOAuth()).data.persistent,false);
});
test('missing, malformed, expired, mismatched or duplicate callback fails without network; implicit fragments are not accepted',async()=>{
 for(const [kind,callback] of [
  ['missing','https://game.example.org/quest/?code=x'],
  ['expired','https://game.example.org/quest/?code=x'],
  ['mismatch','https://game.example.org/other/?code=x'],
  ['duplicate','https://game.example.org/quest/?code=x&code=y'],
  ['implicit','https://game.example.org/quest/#access_token=secret&refresh_token=secret'],
  ['mixed','https://game.example.org/quest/?code=x&access_token=secret'],
  ['malformed','https://game.example.org/quest/?code=x'],
  ['other-origin','https://other.example.org/quest/?code=x']
 ]){
  const f=fixture(),o=oauthFixture(f),a=o.create();
  if(kind!=='missing')await a.beginOAuth('google');
  if(kind==='expired')f.setTime(31*60*1000);
  if(kind==='malformed')o.pending.set([...o.pending.keys()][0],'{"v":1,"verifier":"broken"}');
  o.page.href=callback;
  const r=await o.create().completeOAuth();assert.equal(r.handled,true,kind);assert.equal(r.ok,false,kind);
  assert.equal(f.calls.length,0,kind);assert.equal(o.pending.size,0,kind);assert.equal(o.page.href.includes('secret'),false,kind);
 }
});
test('OAuth callback cancellation, transient network failure, and unavailable storage do not silently replay',async()=>{
 const f=fixture(),o=oauthFixture(f),a=o.create();await a.beginOAuth('github');
 o.page.href='https://game.example.org/quest/#error=access_denied&error_description=private';let r=await o.create().completeOAuth();
 assert.equal(r.status,'oauth_cancelled');assert.equal(o.page.href,'https://game.example.org/quest/');assert.equal(o.pending.size,0);
 await a.beginOAuth('github');o.page.href='https://game.example.org/quest/?code=valid';
 f.handlers.push(()=>{throw new Error('offline')});r=await o.create().completeOAuth();assert.equal(r.status,'network');assert.equal(o.pending.size,0);
 assert.equal((await o.create().completeOAuth()).handled,false);
 const b=o.create({sessionStorage:{...o.sessionStorage,setItem(){throw new Error('blocked')}}});
 assert.equal((await b.beginOAuth('google')).status,'oauth_unavailable');
 const insecure=oauthFixture(f,'http://game.example.org/quest/').create();
 assert.equal(insecure.canOAuth,false);assert.equal((await insecure.beginOAuth('google')).status,'oauth_unavailable');
 assert.equal(f.calls.length,1);
});
test('OAuth attempt cannot survive OTP sign in; callback failure to remove verifier or clean URL sends no request',async()=>{
 const f=fixture(),o=oauthFixture(f),a=o.create();await a.beginOAuth('google');
 f.respond(session());await a.verifyOtp(user.email,'123456');assert.equal(o.pending.size,0);
 const fresh=o.create();await fresh.beginOAuth('github');o.page.href='https://game.example.org/quest/?code=x';
 const stuck=o.create({sessionStorage:{...o.sessionStorage,removeItem(){}}});
 assert.equal((await stuck.completeOAuth()).status,'oauth_unavailable');assert.equal(f.calls.length,1);
 o.page.href='https://game.example.org/quest/?code=x';
 const unclean=o.create({history:{replaceState(){throw new Error('blocked')}}});
 assert.equal((await unclean.completeOAuth()).status,'oauth_unavailable');assert.equal(f.calls.length,1);
});

test('explicit recovery removes only the failed remembered sign-in, including corrupt storage, without a network request',async()=>{
 for(const corrupt of [true,false]){
  const f=fixture(),key='buildworld.auth.refresh.v1.'+config.url;
  f.values.set(key,corrupt?'broken':JSON.stringify({v:1,owner:'old',refresh_token:'test-refresh'}));
  f.values.set('guest-progress','keep');f.values.set('account-draft','keep');
  const a=f.create();
  assert.equal(a.canForgetRestore,false);assert.equal((await a.forgetFailedRestore()).status,'invalid');
  if(!corrupt)f.handlers.push(()=>{throw Error('offline')});
  assert.equal((await a.restore()).ok,false);assert.equal(a.canForgetRestore,true);
  const calls=f.calls.length;
  assert.equal((await a.forgetFailedRestore()).ok,true);assert.equal(f.calls.length,calls);
  assert.equal(f.values.has(key),false);assert.equal(f.values.get('guest-progress'),'keep');assert.equal(f.values.get('account-draft'),'keep');
  assert.equal(a.canForgetRestore,false);assert.equal(a.session(),null);assert.equal((await a.restore()).data,null);
 }
});
test('failed restore recovery refuses a changed record and failed local removal',async()=>{
 const f=fixture(),key='buildworld.auth.refresh.v1.'+config.url,a=f.create();
 f.values.set(key,'broken');assert.equal((await a.restore()).ok,false);
 f.values.set(key,JSON.stringify({v:1,owner:'new',refresh_token:'new-test'}));
 assert.equal((await a.forgetFailedRestore()).status,'conflict');assert.ok(f.values.has(key));assert.equal(a.canForgetRestore,false);
 const blocked=f.create({storage:{...f.storage,removeItem(){}}});
 f.values.set(key,'broken again');await blocked.restore();
 assert.equal((await blocked.forgetFailedRestore()).ok,false);assert.equal(f.values.get(key),'broken again');assert.equal(f.calls.length,0);
});

test('expired remembered token with failed removal remains recoverable after storage recovers',async()=>{
 for(const removal of ['throw','noop']){
  const f=fixture(),key='buildworld.auth.refresh.v1.'+config.url,raw=JSON.stringify({v:1,owner:'old',refresh_token:'expired'});
  let blocked=true;
  const a=f.create({storage:{...f.storage,removeItem(k){if(blocked){if(removal==='throw')throw Error('denied');return}f.storage.removeItem(k)}}});
  f.values.set(key,raw);f.respond(null,401);
  assert.equal((await a.restore()).status,'error');assert.equal(a.canForgetRestore,true);assert.equal(f.values.get(key),raw);
  blocked=false;assert.equal((await a.forgetFailedRestore()).ok,true);assert.equal(f.values.has(key),false);assert.equal(f.calls.length,1);
 }
 const f=fixture(),key='buildworld.auth.refresh.v1.'+config.url,a=f.create();
 f.values.set(key,JSON.stringify({v:1,owner:'old',refresh_token:'expired'}));f.respond(null,401);
 assert.equal((await a.restore()).status,'auth_required');assert.equal(a.canForgetRestore,false);assert.equal(f.values.has(key),false);
});

test('explicit account export includes only owned persisted profile and selected game, with no token or extra row fields',async()=>{
 const f=fixture(),a=f.create();f.respond(session());await a.verifyOtp(user.email,'123456');
 f.respond([{user_id:user.id,display_name:'Ada',locale:'ru',provider_token:'not-exported'}]);
 f.respond([{...row,extra:'not-exported'}]);
 const result=await a.readAccountExport('buildworld');
 assert.deepEqual(result.data,{format:'zoe-zero-account-export',version:1,account:user,gameId:'buildworld',profile:{display_name:'Ada',locale:'ru'},save:{revision:1,campaign:row.campaign,project:row.project}});
 assert.equal(f.calls.length,3);assert.ok(f.calls.slice(1).every(c=>c.options.method==='GET'));assert.match(f.calls[2].url,/game_id=eq.buildworld/);
 assert.equal(f.values.size,0);
});
test('account export refuses wrong owner, wrong game, network failure and no session; missing rows are explicit',async()=>{
 const f=fixture(),a=f.create();assert.equal((await a.readAccountExport('buildworld')).status,'auth_required');assert.equal(f.calls.length,0);
 f.respond(session());await a.verifyOtp(user.email,'123456');
 f.respond([{user_id:'other',display_name:'Foreign',locale:'en'}]);assert.equal((await a.readAccountExport('buildworld')).ok,false);
 f.respond([]);f.respond([{...row,game_id:'other'}]);assert.equal((await a.readAccountExport('buildworld')).ok,false);
 f.respond([]);f.handlers.push(()=>{throw Error('offline')});assert.equal((await a.readAccountExport('buildworld')).data,null);
 f.respond([]);f.respond([]);const empty=await a.readAccountExport('buildworld');assert.equal(empty.ok,true);assert.equal(empty.data.profile,null);assert.equal(empty.data.save,null);
 assert.equal((await a.readAccountExport('BAD')).status,'invalid');
});
