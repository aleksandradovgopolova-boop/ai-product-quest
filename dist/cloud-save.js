// Account cloud sync: a single compare-and-swap write queue per attachment.
// Campaign and project always travel together; guest persistence is independent.
const record=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
const fingerprint=value=>JSON.stringify(value,(_key,v)=>record(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const clone=value=>JSON.parse(JSON.stringify(value));
const validRevision=value=>Number.isSafeInteger(value)&&value>=0&&value<=2147483647;
const isConflict=result=>result?.status===409||result?.status==='conflict'||result?.code==='40001'||result?.data?.code==='40001'||result?.error?.code==='40001';

export function createCloudSave({client,gameId,validate=()=>true,decode=value=>value,onStatus=()=>{}}){
 if(!client||typeof client.saveGame!=='function'||typeof gameId!=='string'||!gameId)throw new TypeError('Cloud save requires a client and game ID');
 let owned=null,noticeQueued=false,lastNotice='';
 const status=()=>owned?.status??'detached';
 const dirty=()=>!!owned?.pending;
 const revision=()=>owned?.revision??null;
 const localIssue=()=>owned?.localIssue??null;
 const durable=()=>!!owned?.pending&&owned.localSaved;
 function notify(){
  if(noticeQueued)return;
  noticeQueued=true;
  queueMicrotask(()=>{
   noticeQueued=false;
   const current={status:status(),dirty:dirty(),revision:revision(),localIssue:localIssue(),durable:durable()};
   const key=JSON.stringify(current);
   if(key!==lastNotice){lastNotice=key;onStatus(current)}
  });
 }
 function setStatus(session,status){
  if(owned!==session)return;
  session.status=status;
  notify();
 }
 function snapshot(value){
  try{
   if(!record(value)||!record(value.campaign)||!record(value.project))return null;
   // Validate the raw payload before decoding; a decoder must not convert
   // an unsupported future schema into an apparently clean initial state.
   const raw=clone({campaign:value.campaign,project:value.project});
   if(!validate(raw))return null;
   const decoded=decode(raw);
   if(!record(decoded)||!record(decoded.campaign)||!record(decoded.project))return null;
   const data=clone({campaign:decoded.campaign,project:decoded.project});
   return {data,key:fingerprint(data)};
  }catch{return null}
 }
 function parseRow(row,owner){
  if(!record(row)||row.game_id!==gameId||!validRevision(row.revision)||row.revision<1||typeof row.user_id!=='string'||!row.user_id)return null;
  if(owner&&row.user_id!==owner)return null;
  const parsed=snapshot(row);
  return parsed?{...parsed,revision:row.revision,userId:row.user_id??null}:null;
 }
 // The local-data handle is scoped to the verified owner; it is never used
 // for guest state. A pending revision is kept separate from a newer server
 // revision so reloading cannot silently turn a conflict into an overwrite.
 function saveLocal(session){
  if(!session.store){session.localSaved=false;return true}
  const result=session.pending?session.store.save({baseRevision:session.pendingBase,...session.pending.data}):session.store.clear();
  session.localSaved=!!session.pending&&result.ok;
  session.localIssue=result.ok?null:result.status;
  notify();
  return result.ok;
 }
 function attach(row=null,{ownerId=null,draftStore=null,remember=false}={}){
  const session={status:'clean',revision:0,baseline:null,userId:ownerId,pending:null,pendingBase:0,inflight:null,scheduled:false,store:null,localSaved:false,localIssue:null};
  owned=session;
  let remote=null;
  if(row!==null){
   const parsed=parseRow(row,ownerId);
   if(!parsed){setStatus(session,'invalid');return null}
   session.revision=parsed.revision;session.baseline=parsed.key;session.userId=parsed.userId;
   remote=parsed.data;
  }
  if(draftStore&&session.userId){
   const read=draftStore.read();
   if(!read.ok){session.localIssue=read.status;session.store=null;if(read.status!=='unavailable'){setStatus(session,'invalid');return null}}
   if(read.ok&&(remember||read.value))session.store=draftStore;
   if(read.value){
    const local=snapshot(read.value);
    if(!local||!validRevision(read.value.baseRevision)){setStatus(session,'invalid');return null}
    session.pending=local;session.pendingBase=read.value.baseRevision;session.localSaved=true;
    if(local.key===session.baseline){
     session.pending=null;
     if(!saveLocal(session)){setStatus(session,'conflict');return clone(remote)}
    }else{
     setStatus(session,session.pendingBase===session.revision?'pending':'conflict');
     if(session.status==='pending')schedule(session);
     return clone(local.data);
    }
   }
  }
  notify();return remote?clone(remote):null;
 }
 // Explicit user-selected recovery: caller must fetch the current cloud copy
 // first and ask for confirmation. Never discard while a write is in flight.
 function discardPending(){
  const session=owned;
  if(!session||session.inflight)return false;
  if(session.store){const r=session.store.clear();if(!r.ok){session.localIssue=r.status;notify();return false}}
  session.pending=null;session.localSaved=false;session.localIssue=null;
  notify();return true;
 }
 // Adopt the freshly fetched cloud version only after explicit confirmation.
 // Validate owner, game, revision and decoded payload before removing any draft.
 // Keep the same attachment and storage baseline: a second read could otherwise
 // silently pick up a different tab's draft after clearing our own.
 function adoptRemote(row,ownerId){
  const session=owned;
  if(!session||session.status!=='conflict'||session.inflight||!ownerId||ownerId!==session.userId)return null;
  const parsed=parseRow(row,ownerId);
  if(!parsed||parsed.revision<session.revision)return null;
  const data=clone(parsed.data);
  if(!discardPending())return null;
  session.revision=parsed.revision;session.baseline=parsed.key;session.pendingBase=parsed.revision;
  setStatus(session,'clean');return data;
 }
 function detach(){owned=null;notify()}
 function schedule(session){
  if(session.scheduled||session.inflight||owned!==session||['error','invalid','conflict'].includes(session.status))return;
  session.scheduled=true;
  queueMicrotask(()=>{
   session.scheduled=false;
   if(owned===session)void drain(session,false);
  });
 }
 function enqueue(campaign,project){
  const session=owned;
  if(!session||session.status==='invalid')return false;
  const next=snapshot({campaign,project});
  if(!next)return false;
  // Keep the latest intent during an in-flight write, including a revert
  // to the old baseline; the in-flight response may change that baseline.
  if(!session.inflight&&next.key===session.baseline&&!['error','conflict'].includes(session.status)){
   if(session.pending){session.pending=null;if(!saveLocal(session)&&session.localIssue==='conflict'){setStatus(session,'conflict');return false}}
   if(!['error','conflict'].includes(session.status))setStatus(session,'clean');
   notify();
   return true;
  }
  if(session.pending?.key===next.key)return true;
  if(!session.pending)session.pendingBase=session.revision;
  session.pending=next;
  if(!saveLocal(session)&&['conflict','blocked'].includes(session.localIssue)){setStatus(session,'conflict');return false}
  if(!session.inflight&&!['error','conflict'].includes(session.status))setStatus(session,'pending');
  notify();schedule(session);return true;
 }
 function drain(session,retry){
  if(owned!==session||['invalid','conflict'].includes(session.status))return Promise.resolve(false);
  if(session.inflight)return session.inflight;
  if(session.status==='error'&&!retry)return Promise.resolve(false);
  const write=session.pending;
  if(!write||(write.key===session.baseline&&session.status!=='error')){session.pending=null;setStatus(session,'clean');return Promise.resolve(true)}
  const expectedRevision=session.revision;
  setStatus(session,'saving');
  const task=Promise.resolve().then(async()=>{
   if(owned!==session)return false;
   let result;
   try{result=await client.saveGame({gameId,expectedRevision,campaign:clone(write.data.campaign),project:clone(write.data.project)})}
   catch{if(owned===session)setStatus(session,'error');return false}
   if(owned!==session)return false;
   if(isConflict(result)){setStatus(session,'conflict');return false}
   if(!result?.ok){setStatus(session,'error');return false}
   const row=parseRow(result.data,session.userId);
   // A successful compare-and-swap must return the exact committed
   // revision and payload. Ambiguous responses are never adopted.
   if(!row||row.revision!==expectedRevision+1||row.key!==write.key){
    setStatus(session,'invalid');return false;
   }
   session.revision=row.revision;session.baseline=row.key;session.userId=row.userId;
   if(session.pending?.key===session.baseline)session.pending=null;
   session.pendingBase=row.revision;
   if(!saveLocal(session)&&['conflict','blocked'].includes(session.localIssue)){setStatus(session,'conflict');return false}
   setStatus(session,session.pending?'pending':'clean');
   return true;
  }).finally(()=>{
   session.inflight=null;
   if(owned===session&&session.pending&&session.status==='pending')schedule(session);
  });
  session.inflight=task;
  return task;
 }
 async function flush(){
  const session=owned;
  if(!session)return false;
  let ok=await drain(session,true);
  while(ok&&owned===session&&session.pending&&session.status==='pending')ok=await drain(session,false);
  return ok&&owned===session&&!session.pending;
 }
 return {attach,detach,enqueue,flush,discardPending,adoptRemote,get localIssue(){return localIssue()},get durable(){return durable()},get status(){return status()},get dirty(){return dirty()},get revision(){return revision()}};
}
