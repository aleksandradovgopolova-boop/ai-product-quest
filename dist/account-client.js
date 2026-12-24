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

export function createAccountClient({config=accountConfig,fetchImpl=globalThis.fetch?.bind(globalThis),storage=()=>globalThis.localStorage,locks=globalThis.navigator?.locks,now=()=>Date.now(),idFactory=()=>globalThis.crypto.randomUUID()}={}){
 const settings=configOf(config),configured=!!settings&&typeof fetchImpl==='function';
 const storageKey=settings?'buildworld.auth.refresh.v1.'+settings.url:'';
 let current=null,pending=Promise.resolve(),restoreBlocked=false;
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
 return {
  configured,get canRemember(){return canRemember()},session:publicSession,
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
   const next=parsedSession(result.data,now);if(!next)return fail('error');
   current=next;restoreBlocked=false;
   if(remember&&canRemember()){
    try{return await withLock(()=>{
     // Do not overwrite a session belonging to an unrelated existing tab.
     if(readRecord()!==null)return good(publicSession(),{warning:'persistence_unavailable'});
     next.owner=idFactory();persist(next);next.persistent=true;return good(publicSession());
    })}catch{discardIfOwned(next.owner);next.owner=null;next.persistent=false;return good(publicSession(),{warning:'persistence_unavailable'})}
   }
   return good(publicSession(),remember?{warning:'persistence_unavailable'}:{});
  })},
  restore(){return sequential(async()=>{
   if(!configured)return fail('not_configured');if(current)return ensure();if(restoreBlocked||!canRemember())return good(null);
   try{return await withLock(async()=>{const stored=readRecord();if(stored===undefined)return fail('error');if(!stored)return good(null);return rotate(stored.refresh_token,{owner:stored.owner})})}catch{return fail('error')}
  })},
  signOut(){return sequential(async()=>{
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
  saveGame({gameId,expectedRevision,campaign,project}={}){return sequential(async()=>{
   if(!validGameId(gameId)||!(Number.isSafeInteger(expectedRevision)&&expectedRevision>=0&&expectedRevision<2147483647)||!isRecord(campaign)||!isRecord(project))return fail('invalid');
   const ready=await ensure();if(!ready.ok)return ready;
   const result=gameResult(await authorized('/rest/v1/rpc/save_game',{method:'POST',body:{p_game_id:gameId,p_expected_revision:expectedRevision,p_campaign:campaign,p_project:project}}),gameId);
   return result.ok&&result.data===null?fail('error'):result;
  })}
 };
}
