// Durable pending account snapshots; no credentials, guest writes or cloud
// rebasing. Open only after authentication, for the verified owner/game.
// Browser storage is not an authorization boundary or an atomic CAS: the
// raw compare protects observed concurrent changes; the server still owns CAS.
const record=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
const validId=value=>typeof value==='string'&&value.length>0&&value.length<=256&&!/[\u0000-\u001f\u007f]/.test(value);
const validGame=value=>typeof value==='string'&&/^[a-z0-9][a-z0-9-]{0,63}$/.test(value);
const validRevision=value=>Number.isSafeInteger(value)&&value>=0&&value<2147483647;
const envelopeKeys=['v','ownerId','gameId','namespace','baseRevision','campaign','project'];

export function createAccountDraftStore({storage=()=>globalThis.localStorage,gameId,validate,namespace='personal'}={}){
 if(!validGame(gameId)||!validId(namespace)||typeof validate!=='function')throw new TypeError('Account drafts require a game ID, namespace and validator');
 function open(ownerId){
  if(!validId(ownerId))throw new TypeError('Account drafts require an authenticated owner ID');
  const key='buildworld.account-draft.v1:'+JSON.stringify([namespace,ownerId,gameId]);
  const getStorage=()=>typeof storage==='function'?storage():storage;
  const archiveKey=key+':quarantine';
  let baseline,ready=false,conflicted=false,unreadable;
  const result=(ok,status,value=null,extra={})=>({ok,status,value,canWrite:ready&&!conflicted,...extra});
  const unavailable=err=>result(false,'unavailable',null,{reason:err?.name==='QuotaExceededError'?'quota':'storage'});
  function inspect(raw){
   try{
    const data=JSON.parse(raw);
    // A record with explicit metadata belonging to another scope must
    // never be exported from this owner's handle, even if malformed.
    const foreign=record(data)&&[['ownerId',ownerId],['gameId',gameId],['namespace',namespace]].some(([key,value])=>Object.hasOwn(data,key)&&data[key]!==value);
    if(!record(data)||!Number.isInteger(data.v))return {status:'invalid',foreign};
    if(data.v!==1)return {status:'unsupported',foreign};
    if(Object.keys(data).length!==envelopeKeys.length||!envelopeKeys.every(k=>Object.hasOwn(data,k))||
       data.ownerId!==ownerId||data.gameId!==gameId||data.namespace!==namespace||!validRevision(data.baseRevision)||
       !record(data.campaign)||!record(data.project)||validate({campaign:data.campaign,project:data.project})!==true)return {status:'invalid',foreign};
    return {status:'ok',value:{baseRevision:data.baseRevision,campaign:data.campaign,project:data.project}};
   }catch{return {status:'invalid'}}
  }
  // Explicit read/reconciliation only. Never call read-and-save blindly after
  // a conflict: the caller must present and resolve the newly observed draft.
  function read(){
   ready=false;conflicted=false;baseline=undefined;unreadable=undefined;
   let raw;
   try{raw=getStorage().getItem(key)}catch(err){return unavailable(err)}
   if(raw===null){baseline=null;ready=true;return result(true,'missing')}
   const checked=inspect(raw);
   if(checked.status!=='ok'){
    // Read-only recovery: the caller can explicitly download the exact
    // stored string without unblocking this handle or changing any data.
    if(typeof raw==='string'&&!checked.foreign)unreadable=raw;
    return result(false,checked.status,null,unreadable!==undefined?{raw}:{});
   }
   baseline=raw;ready=true;return result(true,'ok',checked.value);
  }
  function change(raw){
   if(conflicted)return result(false,'conflict');
   if(!ready)return result(false,'blocked');
   try{
    const target=getStorage(),current=target.getItem(key);
    if(current!==baseline){conflicted=true;return result(false,'conflict')}
    if(current===raw)return result(true,'unchanged');
    if(raw===null)target.removeItem(key);
    else target.setItem(key,raw);
    baseline=raw;
    return result(true,raw===null?'cleared':'saved');
   }catch(err){return unavailable(err)}
  }
  function save(value){
   if(conflicted)return result(false,'conflict');
   if(!ready)return result(false,'blocked');
   let raw;
   try{
    if(!record(value))return result(false,'invalid');
    // Allowlist the envelope; callers cannot accidentally persist auth tokens.
    raw=JSON.stringify({v:1,ownerId,gameId,namespace,baseRevision:value.baseRevision,campaign:value.campaign,project:value.project});
   }catch{return result(false,'invalid')}
   if(inspect(raw).status!=='ok')return result(false,'invalid');
   return change(raw);
  }
  function clear(){return change(null)}
  // Explicit recovery only: copy the exact observed unreadable record to a
  // separate owner/game/backend key before releasing the pending slot. No
  // archive overwrite, no valid/foreign draft removal, no cloud write.
  // As with normal draft CAS, localStorage has no cross-tab transaction.
  function quarantine(){
   if(unreadable===undefined||ready||conflicted)return result(false,'blocked');
   const raw=unreadable;
   try{
    const target=getStorage(),checked=inspect(raw);
    if(checked.status==='ok'||checked.foreign)return result(false,'blocked');
    if(target.getItem(key)!==raw)return result(false,'conflict');
    const prior=target.getItem(archiveKey);
    if(prior!==null&&prior!==raw)return result(false,'archive_exists');
    if(prior===null)target.setItem(archiveKey,raw);
    if(target.getItem(archiveKey)!==raw)return result(false,'unavailable');
    if(target.getItem(key)!==raw)return result(false,'conflict');
    target.removeItem(key);
    if(target.getItem(key)!==null)return result(false,'conflict');
    unreadable=undefined;
    return result(true,'archived');
   }catch(err){return unavailable(err)}
  }
  function readArchive(){
   try{
    const raw=getStorage().getItem(archiveKey);
    if(raw===null)return result(true,'missing');
    if(typeof raw!=='string'||inspect(raw).foreign)return result(false,'invalid');
    return result(true,'archived',null,{raw});
   }catch(err){return unavailable(err)}
  }
  return {read,save,clear,quarantine,readArchive};
 }
 return {open};
}
