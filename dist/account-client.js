import {accountConfig} from './account-config.js';

// Browser-only Supabase port. Access tokens live only in memory. A refresh token
// is stored only after explicit opt-in; localStorage is NOT an XSS boundary.
// Keep a strict CSP, no untrusted scripts or raw HTML. A future server/BFF can
// replace this port with HttpOnly cookies. No tokens are returned to callers.
const good=(data=null,extra={})=>({ok:true,status:'ok',data,...extra});
const fail=(status,extra={})=>({ok:false,status,data:null,...extra});
const emailValue=email=>typeof email==='string'?email.trim():'';
const validEmail=e=>e.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
function configOf(config){
 try{
  const u=new URL(config.url);
  if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash||!['','/'].includes(u.pathname)||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(config.publishableKey))return null;
  return {url:u.origin,key:config.publishableKey};
 }catch{return null}
}
// Supabase-hosted social sign-in via /authorize and /token?grant_type=pkce.
// The Auth server validates provider OAuth state; S256 binds the returned
// authorization code to this initiating tab. Do not accept implicit tokens.
const OAUTH_PROVIDERS=new Set(['google','github']);
const OAUTH_ATTEMPT_TTL_MS=30*60*1000;
const AUTH_URL_KEYS=['code','sb_flow_id','state','error','error_code','error_description','access_token','refresh_token','provider_token','provider_refresh_token','expires_in','expires_at','token_type','type'];
const AUTH_MARKERS=['code','sb_flow_id','error','error_code','error_description','access_token','refresh_token','provider_token','provider_refresh_token'];
const base64url=bytes=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
function pageUrl(value){
 try{
  const url=new URL(typeof value==='string'?value:value?.href);
  const local=['localhost','127.0.0.1','[::1]'].includes(url.hostname);
  if(url.username||url.password||!(url.protocol==='https:'||url.protocol==='http:'&&local))return null;
  return url;
 }catch{return null}
}
const cleanPage=url=>url.origin+url.pathname;
function oauthCallback(url){
 const query=url.searchParams,fragment=new URLSearchParams(url.hash.slice(1));
 const has=params=>AUTH_MARKERS.some(key=>params.has(key));
 if(!has(query)&&!has(fragment))return null;
 const clean=new URL(url.href);
 for(const key of AUTH_URL_KEYS)clean.searchParams.delete(key);
 if(has(fragment))clean.hash='';
 const tokens=AUTH_URL_KEYS.filter(key=>key.endsWith('token'));
 const invalid=has(fragment)||tokens.some(key=>query.has(key))||query.getAll('code').length!==1||query.has('error')||query.has('error_code')||query.has('error_description');
 const code=invalid?null:query.get('code');
 return {clean:clean.href,code:typeof code==='string'&&code.length>0&&code.length<=2048?code:null,cancelled:query.has('error')||fragment.has('error')};
}
const isRecord=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const userOf=u=>isRecord(u)&&typeof u.id==='string'&&u.id?{id:u.id,email:typeof u.email==='string'?u.email:''}:null;
const storageRecord=raw=>{
 if(raw===null)return null;
 try{const r=JSON.parse(raw);if(r.v===1&&typeof r.owner==='string'&&r.owner&&typeof r.refresh_token==='string'&&r.refresh_token)return r;}catch{}
 return undefined; // corrupted storage: don't replace implicitly
};
function parsedSession(value,now){
 const user=userOf(value?.user),expires=Number(value?.expires_at)*1000||now()+Number(value?.expires_in)*1000;
 if(!user||typeof value.access_token!=='string'||!value.access_token||typeof value.refresh_token!=='string'||!value.refresh_token||!Number.isFinite(expires)||expires<=now())return null;
 return {user,access:value.access_token,refresh:value.refresh_token,expires,owner:null,persistent:false};
}
function rowOf(data){
 if(Array.isArray(data))return data.length===0?null:data.length===1&&isRecord(data[0])?data[0]:undefined;
 return isRecord(data)?data:undefined;
}

export function createAccountClient({config=accountConfig,fetchImpl=globalThis.fetch?.bind(globalThis),storage=()=>globalThis.localStorage,locks=globalThis.navigator?.locks,now=()=>Date.now(),idFactory=()=>globalThis.crypto.randomUUID(),sessionStorage=()=>globalThis.sessionStorage,location=()=>globalThis.location,history=()=>globalThis.history,crypto=globalThis.crypto}={}){
 const settings=configOf(config),configured=!!settings&&typeof fetchImpl==='function';
 const enabledProviders=Object.freeze(Array.isArray(config?.enabledProviders)?[...new Set(config.enabledProviders.filter(p=>OAUTH_PROVIDERS.has(p)))]:[...OAUTH_PROVIDERS]);
 const storageKey=settings?'buildworld.auth.refresh.v1.'+settings.url:'';
 const attemptKey=settings?'buildworld.auth.oauth.v1.'+settings.url:'';
 let current=null,pending=Promise.resolve(),restoreBlocked=false,failedRestoreRaw=null;
 const getSessionStorage=()=>typeof sessionStorage==='function'?sessionStorage():sessionStorage;
 const getLocation=()=>typeof location==='function'?location():location;
 const getHistory=()=>typeof history==='function'?history():history;
 const canOAuth=()=>{
  try{return configured&&!!pageUrl(getLocation())&&typeof crypto?.getRandomValues==='function'&&typeof crypto?.subtle?.digest==='function'&&typeof getSessionStorage()?.getItem==='function'&&typeof getSessionStorage()?.setItem==='function'&&typeof getSessionStorage()?.removeItem==='function'&&typeof getHistory()?.replaceState==='function'}catch{return false}
 };
 const publicSession=()=>current?{user:{...current.user},persistent:current.persistent}:null;
 const getStorage=()=>typeof storage==='function'?storage():storage;
 const canRemember=()=>{
  if(!configured||typeof locks?.request!=='function')return false;
  try{return typeof getStorage()?.getItem==='function'&&typeof getStorage()?.setItem==='function'&&typeof getStorage()?.removeItem==='function'}catch{return false}
 };
 // One operation per client, plus a same-origin lock around every persistent
 // read/rotation/revocation. No unsafe fallback to cross-tab token races.
 const sequential=fn=>{const op=pending.then(fn);pending=op.catch(()=>{});return op};
 const withLock=fn=>canRemember()?locks.request(storageKey,fn):fn();
 const readRecord=()=>storageRecord(getStorage().getItem(storageKey));
 const canForgetRestore=()=>!current&&typeof failedRestoreRaw==='string'&&canRemember();
 const persist=s=>getStorage().setItem(storageKey,JSON.stringify({v:1,owner:s.owner,refresh_token:s.refresh}));
 function discardIfOwned(owner){try{if(owner&&readRecord()?.owner===owner)getStorage().removeItem(storageKey);return true}catch{return false}}
 async function request(path,{method='GET',body,token,headers={}}={}){
  if(!configured)return fail('not_configured');
  let response;
  try{
   response=await fetchImpl(settings.url+path,{method,headers:{apikey:settings.key,Accept:'application/json',...(body===undefined?{}:{'Content-Type':'application/json'}),...(token?{Authorization:'Bearer '+token}:{}),...headers},...(body===undefined?{}:{body:JSON.stringify(body)}),cache:'no-store',credentials:'omit',redirect:'error',...(typeof globalThis.AbortSignal?.timeout==='function'?{signal:globalThis.AbortSignal.timeout(15000)}:{})});
  }catch{return fail('network')}
  let data=null;try{const raw=await response.text();data=raw?JSON.parse(raw):null}catch{if(response.ok)return fail('error')}
  if(!response.ok){
   if(response.status===429)return fail('rate_limited');
   if(data?.code==='40001')return fail('conflict',{code:'40001',httpStatus:409});
   const code=data?.error_code;
   if(['over_email_send_rate_limit','over_request_rate_limit'].includes(code))return fail('rate_limited');
   if(['otp_expired','validation_failed','email_address_invalid'].includes(code))return fail('invalid');
   if(response.status===401)return fail('auth_required');
   return fail('error',{httpStatus:response.status});
  }
  return good(data);
 }
 async function rotate(token,{owner=null,expectedUser=null}={}){
  const result=await request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:token}});
  if(!result.ok){
   if(result.status==='auth_required'||result.httpStatus===400||result.httpStatus===403){discardIfOwned(owner);current=null;return fail('auth_required')}
   return result; // retry transient errors; never destroy a usable refresh token
  }
  const next=parsedSession(result.data,now);
  if(!next||expectedUser&&next.user.id!==expectedUser){current=null;discardIfOwned(owner);return fail('error')}
  next.owner=owner;next.persistent=!!owner;current=next;
  if(owner){try{persist(next)}catch{discardIfOwned(owner);next.owner=null;next.persistent=false;return good(publicSession(),{warning:'persistence_unavailable'})}}
  return good(publicSession());
 }
 async function ensure(force=false){
  if(!configured)return fail('not_configured');
  if(!current)return fail('auth_required');
  if(current.persistent){
   if(!canRemember()){current=null;return fail('auth_required')}
   try{return await withLock(async()=>{
    const stored=readRecord();
    if(!stored||stored.owner!==current.owner){current=null;return fail('auth_required')}
    // Another tab may have already rotated this session. Never reuse stale tokens.
    if(!force&&current.expires-now()>60_000){current.refresh=stored.refresh_token;return good(publicSession())}
    return rotate(stored.refresh_token,{owner:stored.owner,expectedUser:current.user.id});
   })}catch{return fail('error')}
  }
  return !force&&current.expires-now()>60_000?good(publicSession()):rotate(current.refresh,{expectedUser:current.user.id});
 }
 async function authorized(path,options={}){
  const ready=await ensure();if(!ready.ok)return ready;
  let result=await request(path,{...options,token:current.access});
  if(result.status==='auth_required'){
   const refreshed=await ensure(true);if(!refreshed.ok)return refreshed;
   result=await request(path,{...options,token:current.access});
  }
  return result;
 }
 const profilePath=()=>'/rest/v1/profiles?'+new URLSearchParams({select:'user_id,display_name,locale',user_id:'eq.'+current.user.id});
 const gamePath=id=>'/rest/v1/game_saves?'+new URLSearchParams({select:'user_id,game_id,revision,campaign,project',user_id:'eq.'+current.user.id,game_id:'eq.'+id});
 const validGameId=id=>typeof id==='string'&&/^[a-z0-9][a-z0-9-]{0,63}$/.test(id);
 const profileResult=result=>{
  if(!result.ok)return result;const row=rowOf(result.data);
  return row===null?good(null):row&&row.user_id===current?.user.id&&typeof row.display_name==='string'&&['ru','en'].includes(row.locale)?good(row):fail('error');
 };
 const gameResult=(result,id)=>{
  if(!result.ok)return result;const row=rowOf(result.data);
  return row===null?good(null):row&&row.user_id===current?.user.id&&row.game_id===id&&Number.isSafeInteger(row.revision)&&row.revision>0&&row.revision<=2147483647&&isRecord(row.campaign)&&isRecord(row.project)?good(row):fail('error');
 };
 async function adoptSession(value,remember){
   const next=parsedSession(value,now);if(!next)return fail('error');
   current=next;restoreBlocked=false;failedRestoreRaw=null;
   if(remember&&canRemember()){
    try{return await withLock(()=>{
     // Do not overwrite a session belonging to an unrelated existing tab.
     if(readRecord()!==null)return good(publicSession(),{warning:'persistence_unavailable'});
     next.owner=idFactory();persist(next);next.persistent=true;return good(publicSession());
    })}catch{discardIfOwned(next.owner);next.owner=null;next.persistent=false;return good(publicSession(),{warning:'persistence_unavailable'})}
   }
   return good(publicSession(),remember?{warning:'persistence_unavailable'}:{});
 }
 return {
  configured,enabledProviders,get canRemember(){return canRemember()},get canOAuth(){return canOAuth()},get canForgetRestore(){return canForgetRestore()},session:publicSession,
  beginOAuth(provider,{remember=false}={}){return sequential(async()=>{
   if(!configured)return fail('not_configured');
   if(!OAUTH_PROVIDERS.has(provider)||current)return fail('invalid');
   if(!enabledProviders.includes(provider))return fail('oauth_unavailable');
   if(!canOAuth())return fail('oauth_unavailable');
   try{
    const page=pageUrl(getLocation());
    const destination=cleanPage(page);
    const verifier=base64url(crypto.getRandomValues(new Uint8Array(32)));
    const challenge=base64url(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
    const attempt={v:1,provider,verifier,redirect:destination,created:now(),remember:remember===true};
    const storage=getSessionStorage();
    const raw=JSON.stringify(attempt);
    storage.setItem(attemptKey,raw);
    if(storage.getItem(attemptKey)!==raw)return fail('oauth_unavailable');
    const authorize=new URL(settings.url+'/auth/v1/authorize');
    authorize.search=new URLSearchParams({provider,redirect_to:destination,code_challenge:challenge,code_challenge_method:'s256'});
    return good({url:authorize.href});
   }catch{return fail('oauth_unavailable')}
  })},
  completeOAuth(){return sequential(async()=>{
   let page,callback;try{page=pageUrl(getLocation());callback=page&&oauthCallback(page)}catch{}
   if(!callback)return good(null,{handled:false});
   const done=result=>({...result,handled:true});
   // Strip auth data before any async exchange or UI error. If we cannot
   // safely clean the URL, refuse to complete the authorization.
   try{const h=getHistory();h.replaceState(h.state,'',callback.clean)}catch{return done(fail('oauth_unavailable'))}
   if(!configured)return done(fail('not_configured'));
   let attempt;
   try{
    const storage=getSessionStorage(),raw=storage.getItem(attemptKey);
    storage.removeItem(attemptKey);
    if(storage.getItem(attemptKey)!==null)return done(fail('oauth_unavailable'));
    attempt=JSON.parse(raw);
   }catch{return done(fail('oauth_unavailable'))}
   if(!isRecord(attempt)||attempt.v!==1||!OAUTH_PROVIDERS.has(attempt.provider)||typeof attempt.verifier!=='string'||!/^[-_A-Za-z0-9]{43}$/.test(attempt.verifier)||attempt.redirect!==cleanPage(page)||!Number.isFinite(attempt.created)||attempt.created>now()||now()-attempt.created>OAUTH_ATTEMPT_TTL_MS||typeof attempt.remember!=='boolean'||current)return done(fail('invalid'));
   if(!callback.code)return done(fail(callback.cancelled?'oauth_cancelled':'invalid'));
   const result=await request('/auth/v1/token?grant_type=pkce',{method:'POST',body:{auth_code:callback.code,code_verifier:attempt.verifier}});
   if(!result.ok)return done(result);
   return done(await adoptSession(result.data,attempt.remember));
  })},
  async requestOtp(email){
   const e=emailValue(email);if(!validEmail(e))return fail('invalid');
   const result=await request('/auth/v1/otp',{method:'POST',body:{email:e,create_user:true}});
   return result.ok?good():result;
  },
  verifyOtp(email,code,{remember=false}={}){return sequential(async()=>{
   const e=emailValue(email),token=typeof code==='string'?code.trim():'';
   if(!validEmail(e)||!/^\d{6,10}$/.test(token)||current)return fail('invalid');
   const result=await request('/auth/v1/verify',{method:'POST',body:{type:'email',email:e,token}});
   if(!result.ok)return result;
   try{getSessionStorage().removeItem(attemptKey)}catch{}
   return adoptSession(result.data,remember);
  })},
  restore(){return sequential(async()=>{
   if(!configured)return fail('not_configured');if(current)return ensure();if(restoreBlocked||!canRemember())return good(null);
   failedRestoreRaw=null;
   try{return await withLock(async()=>{
    const raw=getStorage().getItem(storageKey),stored=storageRecord(raw);
    if(stored===undefined){failedRestoreRaw=raw;return fail('error')}
    if(!stored)return good(null);
    const result=await rotate(stored.refresh_token,{owner:stored.owner});
    if(!result.ok&&!current){
     const retained=getStorage().getItem(storageKey);
     if(retained===raw)failedRestoreRaw=raw;
     // Rejected/expired token does not mean local removal succeeded.
     // Keep recovery UI reachable; never forget a different tab's record.
     if(result.status==='auth_required'&&retained!==null)return fail('error');
    }
    return result;
   })}catch{return fail('error')}
  })},
  // Explicit local-only recovery after a failed restore. Never remove a
  // newer tab's session, touch drafts, or claim server token revocation.
  forgetFailedRestore(){return sequential(async()=>{
   if(!canForgetRestore())return fail('invalid');
   const observed=failedRestoreRaw;
   try{return await locks.request(storageKey,()=>{
    if(current||failedRestoreRaw!==observed)return fail('invalid');
    const target=getStorage();
    if(target.getItem(storageKey)!==observed){failedRestoreRaw=null;return fail('conflict')}
    target.removeItem(storageKey);
    if(target.getItem(storageKey)!==null)return fail('error');
    failedRestoreRaw=null;restoreBlocked=true;return good();
   })}catch{return fail('error')}
  })},
  signOut(){return sequential(async()=>{
   try{getSessionStorage().removeItem(attemptKey)}catch{}
   if(!current)return good();
   const prior=current;restoreBlocked=true;
   // Server logout is local scope, not a global sign-out of all devices.
   let revocation=good();
   try{
    const ready=await ensure();
    if(ready.ok)revocation=await request('/auth/v1/logout?scope=local',{method:'POST',token:current.access});
    else if(ready.status!=='auth_required')revocation=ready;
   }finally{
    current=null;
    if(prior.owner){try{if(!await withLock(()=>discardIfOwned(prior.owner)))revocation=fail('error',{warning:'persistence_unavailable'})}catch{revocation=fail('error',{warning:'persistence_unavailable'})}}
   }
   return revocation.ok||revocation.status==='auth_required'?good():revocation;
  })},
  getProfile(){return sequential(async()=>{
   const ready=await ensure();if(!ready.ok)return ready;
   return profileResult(await authorized(profilePath()));
  })},
  saveProfile({display_name,locale}={}){return sequential(async()=>{
   if(typeof display_name!=='string'||Array.from(display_name).length>80||!['ru','en'].includes(locale))return fail('invalid');
   const ready=await ensure();if(!ready.ok)return ready;
   return profileResult(await authorized('/rest/v1/profiles?on_conflict=user_id&select=user_id,display_name,locale',{method:'POST',body:{user_id:current.user.id,display_name,locale},headers:{Prefer:'resolution=merge-duplicates,return=representation'}}));
  })},
  getGameSave(gameId){return sequential(async()=>{
   if(!validGameId(gameId))return fail('invalid');const ready=await ensure();if(!ready.ok)return ready;
   return gameResult(await authorized(gamePath(gameId)),gameId);
  })},
  // Explicit data portability: only the selected game's persisted server data.
  // Profile and save are separate reads, not a transactional snapshot.
  readAccountExport(gameId){return sequential(async()=>{
   if(!validGameId(gameId))return fail('invalid');
   const ready=await ensure();if(!ready.ok)return ready;
   const owner=current.user.id;
   const profile=profileResult(await authorized(profilePath()));
   if(!profile.ok)return profile;
   if(current?.user.id!==owner)return fail('auth_required');
   const save=gameResult(await authorized(gamePath(gameId)),gameId);
   if(!save.ok)return save;
   if(current?.user.id!==owner)return fail('auth_required');
   return good({format:'zoe-zero-account-export',version:1,account:{id:owner,email:current.user.email},gameId,
    profile:profile.data===null?null:{display_name:profile.data.display_name,locale:profile.data.locale},
    save:save.data===null?null:{revision:save.data.revision,campaign:save.data.campaign,project:save.data.project}});
  })},
  saveGame({gameId,expectedRevision,campaign,project}={}){return sequential(async()=>{
   if(!validGameId(gameId)||!(Number.isSafeInteger(expectedRevision)&&expectedRevision>=0&&expectedRevision<2147483647)||!isRecord(campaign)||!isRecord(project))return fail('invalid');
   const ready=await ensure();if(!ready.ok)return ready;
   const result=gameResult(await authorized('/rest/v1/rpc/save_game',{method:'POST',body:{p_game_id:gameId,p_expected_revision:expectedRevision,p_campaign:campaign,p_project:project}}),gameId);
   return result.ok&&result.data===null?fail('error'):result;
  })}
 };
}
