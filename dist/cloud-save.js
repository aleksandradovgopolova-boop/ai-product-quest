// Account cloud sync: a single compare-and-swap write queue per attachment.
// Campaign and project always travel together; guest persistence is independent.
const record=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
const fingerprint=value=>JSON.stringify(value,(_key,v)=>record(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const clone=value=>JSON.parse(JSON.stringify(value));
const validRevision=value=>Number.isSafeInteger(value)&&value>=0;
const isConflict=result=>result?.status===409||result?.status==='conflict'||result?.code==='40001'||result?.data?.code==='40001'||result?.error?.code==='40001';

export function createCloudSave({client,gameId,validate=()=>true,decode=value=>value,onStatus=()=>{}}){
 if(!client||typeof client.saveGame!=='function'||typeof gameId!=='string'||!gameId)throw new TypeError('Cloud save requires a client and game ID');
 let owned=null,noticeQueued=false,lastNotice='';
 const status=()=>owned?.status??'detached';
 const dirty=()=>!!owned?.pending;
 const revision=()=>owned?.revision??null;
 function notify(){
  if(noticeQueued)return;
  noticeQueued=true;
  queueMicrotask(()=>{
   noticeQueued=false;
   const current={status:status(),dirty:dirty(),revision:revision()};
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
 function attach(row=null){
  const session={status:'clean',revision:0,baseline:null,userId:null,pending:null,inflight:null,scheduled:false};
  owned=session;
  if(row!==null){
   const parsed=parseRow(row);
   if(!parsed){setStatus(session,'invalid');return null}
   session.revision=parsed.revision;session.baseline=parsed.key;session.userId=parsed.userId;
   notify();
   return clone(parsed.data);
  }
  notify();return null;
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
   session.pending=null;
   if(!['error','conflict'].includes(session.status))setStatus(session,'clean');
   notify();
   return true;
  }
  if(session.pending?.key===next.key)return true;
  session.pending=next;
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
 return {attach,detach,enqueue,flush,get status(){return status()},get dirty(){return dirty()},get revision(){return revision()}};
}
