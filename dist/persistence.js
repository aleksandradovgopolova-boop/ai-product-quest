// Local persistence port. A snapshot is an opaque version token; localStorage
// comparison is best effort (storage has no atomic compare-and-set primitive).
// A remote adapter must use atomic optimistic concurrency on the server.
export function createPersistence({storage,key,versions,validate,decode=(_raw,record)=>record}) {
 const accepted=new Set(versions);
 let snapshot,ready=false,conflicted=false;
 const getStorage=()=>typeof storage==='function'?storage():storage;
 const result=(ok,status,value=null,raw=null,extra={})=>({ok,status,value,raw,canWrite:ready&&!conflicted,...extra});
 function inspect(raw){
  if(typeof raw!=='string')return {status:'invalid'};
  try{
   const record=JSON.parse(raw);
   if(!record||typeof record!=='object'||Array.isArray(record)||!Number.isInteger(record.v))return {status:'invalid'};
   if(!accepted.has(record.v))return {status:'unsupported'};
   if(validate(record)!==true)return {status:'invalid'};
   return {status:'ok',record};
  }catch{return {status:'invalid'}}
 }
 function read(){
  // Explicit reload. Do not establish a writable baseline on a failed read.
  ready=false;conflicted=false;snapshot=undefined;
  let raw;
  try{raw=getStorage().getItem(key)}catch{return result(false,'unavailable')}
  if(raw===null){snapshot=null;ready=true;return result(true,'missing')}
  const checked=inspect(raw);
  if(checked.status!=='ok')return result(false,checked.status,null,raw);
  try{
   const value=decode(raw,checked.record);
   if(value===null||value===undefined)return result(false,'invalid',null,raw);
   snapshot=raw;ready=true;
   return result(true,'ok',value,raw);
  }catch{return result(false,'invalid',null,raw)}
 }
 function save(value){
  if(conflicted)return result(false,'conflict');
  if(!ready)return result(false,'blocked');
  let raw;
  try{raw=JSON.stringify(value)}catch{return result(false,'invalid')}
  if(inspect(raw).status!=='ok')return result(false,'invalid');
  try{
   const target=getStorage(),current=target.getItem(key);
   // Compare even before a no-op: another tab may have replaced/deleted data.
   if(current!==snapshot){conflicted=true;return result(false,'conflict',null,current)}
   if(current===raw)return result(true,'unchanged',null,raw);
   target.setItem(key,raw);
   snapshot=raw;
   return result(true,'saved',null,raw);
  }catch(error){
   // Keep established snapshot for explicit retry; a failed write must never
   // change it. Retry compares against live storage again before writing.
   return result(false,'unavailable',null,null,{reason:error?.name==='QuotaExceededError'?'quota':'storage'});
  }
 }
 return {read,save};
}

// Previous Next/YAML prototype used a different event-log schema. Read only
// these known campaign keys, without parsing or touching session/auth data.
// No automatic import: the old and new authored mission IDs are incompatible.
const legacyCampaignKeys=Object.freeze(['ai-product-quest-campaign-v1','ai-product-quest-flow-v1','ai-product-quest-mission-v2','ai-product-quest-progress']);
export function readLegacyCampaign(storage){
 try{
  const source=typeof storage==='function'?storage():storage;
  const records={};
  for(const key of legacyCampaignKeys){const raw=source.getItem(key);if(typeof raw==='string')records[key]=raw}
  return {status:Object.keys(records).length?'found':'missing',records};
 }catch{return {status:'unavailable',records:{}}}
}
