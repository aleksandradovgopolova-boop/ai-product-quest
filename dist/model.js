import {game} from './game-config.js';
import {story} from './story.js';
import {missions} from './missions.js';
import {LEGACY_V1_MISSION_ID,LEGACY_V2_CAMPAIGN} from './campaign-content.js';
import {runCandidate} from './code-lab.js';
import {runRaceSuite} from './quality-lab.js';
import {isSimulation,simulationReady} from './simulation-evidence.js';
export {missions};
export const KEY=game.progressKey;
export const SAVE_VERSION=3;
const views=['world','mission','receipt','codex','practice','briefing','prologue','duet','cover','project','market'];
const record=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
const id=x=>typeof x==='string'&&x.length>0;
const nn=x=>Number.isSafeInteger(x)&&x>=0;
const ids=x=>Array.isArray(x)&&x.every(id);
const nullableId=x=>x===null||id(x);
const bool=x=>typeof x==='boolean';
const optional=(o,k,fn)=>!Object.hasOwn(o,k)||fn(o[k]);

// Admission checks are deliberately independent of the live content catalog.
// Invalid/future saves must not be overwritten by the persistence adapter.
export function validateCampaignRecord(o){
 if(!record(o)||![1,2,SAVE_VERSION].includes(o.v))return false;
 if(!['completedIds','masteredIds'].every(k=>optional(o,k,ids))
  ||!['step','attempts','storyStep','xp'].every(k=>optional(o,k,nn))
  ||!['started','storySeen','nomotion','completed','recallPassed'].every(k=>optional(o,k,bool))
  ||!['locale','view'].every(k=>optional(o,k,x=>typeof x==='string'))
  ||!optional(o,'selected',x=>x===null||nn(x))
  ||!optional(o,'feedback',x=>x===null||['correct','wrong'].includes(x))
  ||!optional(o,'lastCompleted',nullableId))return false;
 if(o.v!==SAVE_VERSION)return true;
 return Array.isArray(o.earned)&&o.earned.every(e=>record(e)&&id(e.missionId)&&nn(e.xp)&&bool(e.mastered))
  &&new Set(o.earned.map(e=>e.missionId)).size===o.earned.length
  &&nn(o.earned.reduce((sum,e)=>sum+e.xp,0))
  &&ids(o.answeredQuestionIds)
  &&['activeMissionId','questionId','selectedOptionId'].every(k=>Object.hasOwn(o,k)&&nullableId(o[k]));
}

export const nextIndex=(s,catalog=missions)=>catalog.findIndex(m=>!s.completedIds.includes(m.id));
export const activeMission=(s,catalog=missions)=>catalog[nextIndex(s,catalog)]??null;
export const finished=(s,catalog=missions)=>nextIndex(s,catalog)===-1;
export const rewardTotal=(ids,catalog=missions)=>catalog.filter(m=>ids.includes(m.id)).reduce((n,m)=>n+m.xp,0);

// Project the historical ledger onto the current mission catalog. Retired IDs
// still retain their earned XP and mastery if a future release restores them.
function projectEarned(s,catalog){
 const earned=new Map(s.earned.map(e=>[e.missionId,e]));
 return {...s,completedIds:catalog.filter(m=>earned.has(m.id)).map(m=>m.id),
  masteredIds:catalog.filter(m=>earned.get(m.id)?.mastered).map(m=>m.id),
  xp:s.earned.reduce((sum,e)=>sum+e.xp,0)};
}
function checkpoint(s,m,step=0,selected=null,feedback=null){
 const question=m?.questions[step];
 return {...s,activeMissionId:m?.id??null,questionId:question?.id??null,
  selectedOptionId:question?.optionIds[selected]??null,step,selected,feedback};
}
export const initial=(catalog=missions)=>checkpoint({v:SAVE_VERSION,locale:'ru',completedIds:[],masteredIds:[],earned:[],answeredQuestionIds:[],xp:0,attempts:0,started:false,view:'cover',storySeen:false,storyStep:0,nomotion:false,lastCompleted:null},catalog[0]??null);

function legacyEarned(o){
 const completed=new Set(o.v===1?(o.completed?[LEGACY_V1_MISSION_ID]:[]):(o.completedIds??[]));
 const mastered=new Set(o.v===1?(o.recallPassed?[LEGACY_V1_MISSION_ID]:[]):(o.masteredIds??[]));
 return LEGACY_V2_CAMPAIGN.filter(m=>completed.has(m.id)).map(m=>({missionId:m.id,xp:m.xp,mastered:mastered.has(m.id)}));
}
function savedCheckpoint(o,earned){
 if(o.v===SAVE_VERSION)return {missionId:o.activeMissionId,questionId:o.questionId,optionId:o.selectedOptionId,answered:o.answeredQuestionIds};
 const done=new Set(earned.map(e=>e.missionId));
 // Old clients applied positional indices to the first incomplete mission.
 // Use the old catalog, not the current catalog, to interpret those indices.
 const m=o.v===1?LEGACY_V2_CAMPAIGN.find(m=>m.id===LEGACY_V1_MISSION_ID):LEGACY_V2_CAMPAIGN.find(m=>!done.has(m.id));
 const q=m?.questions[o.step??0];
 return {missionId:m?.id,questionId:q?.id,optionId:q?.optionIds[o.selected],answered:q?m.questions.slice(0,o.step??0).map(q=>q.id):[]};
}
export function load(raw,catalog=missions){
 try{
  const o=JSON.parse(raw);
  if(!validateCampaignRecord(o))return initial(catalog);
  const earned=o.v===SAVE_VERSION?o.earned.map(e=>({...e})):legacyEarned(o);
  let s=projectEarned({...initial(catalog),earned,locale:o.locale==='en'?'en':'ru',nomotion:!!o.nomotion,attempts:o.attempts??0},catalog);
  const migratedCompletion=o.v===1&&o.completed;
  s.lastCompleted=s.completedIds.includes(o.lastCompleted)?o.lastCompleted:(s.earned.map(e=>e.missionId).filter(id=>s.completedIds.includes(id)).at(-1)??null);
  const m=activeMission(s,catalog);
  const prev=savedCheckpoint(o,earned);
  s=checkpoint(s,m);
  // A different mission or removed question is a safe restart, not a remap
  // of an old integer to unrelated content.
  if(m&&!migratedCompletion&&m.id===prev.missionId){
   const answeredQuestionIds=[...new Set(prev.answered)].filter(id=>m.questions.some(q=>q.id===id));
   s={...s,answeredQuestionIds};
   const step=m.questions.findIndex(q=>q.id===prev.questionId&&!answeredQuestionIds.includes(q.id));
   if(step>=0){
    const question=m.questions[step];
    const option=question.optionIds.indexOf(prev.optionId);
    const selected=option>=0?option:null;
    const expected=selected===null?null:(selected===question.correct?'correct':'wrong');
    s=checkpoint({...s,started:!!o.started},m,step,selected,o.feedback===expected?expected:null);
   }else{
    const next=m.questions.findIndex(q=>!answeredQuestionIds.includes(q.id));
    s=checkpoint(s,m,next>=0?next:0);
   }
  }
  s.storySeen=typeof o.storySeen==='boolean'?o.storySeen:true;
  s.storyStep=Number.isInteger(o.storyStep)&&o.storyStep>=0&&o.storyStep<story.length?o.storyStep:0;
  s.view=views.includes(o.view)?o.view:'world';
  if(migratedCompletion&&['mission','receipt'].includes(s.view))s.view='world';
  if(s.view==='mission'&&!m)s.view='world';
  if(s.view==='receipt'&&!s.lastCompleted)s.view='world';
  return s;
 }catch{return initial(catalog)}
}
export function start(s,catalog=missions){return finished(s,catalog)?{...s,view:'codex'}:{...s,storySeen:true,storyStep:0,started:true,view:'mission'}}
export function select(s,i,catalog=missions){
 const m=activeMission(s,catalog),q=m?.questions[s.step];
 if(!q||s.feedback||!Number.isInteger(i)||i<0||i>=q.optionIds.length)return s;
 return checkpoint(s,m,s.step,i);
}
const sameReport=(actual,expected)=>Array.isArray(actual)&&JSON.stringify(actual)===JSON.stringify(expected);
export function exerciseReady(demo,evidence={}){
 // These deterministic reports demonstrate local exercise execution, not
 // tamper-proof scoring. Server-backed assessment requires a separate trust boundary.
 if(demo==='code')return ['A','B'].every(id=>sameReport(evidence?.code?.[id],runCandidate(id)));
 if(isSimulation(demo))return simulationReady(demo,evidence?.[demo]);
 if(demo==='qualityRace')return ['old','fixed'].every(id=>sameReport(evidence?.qualityRace?.[id],runRaceSuite(id)));
 return true;
}
export function submit(s,i=s.selected,evidence={},catalog=missions){
 const m=activeMission(s,catalog),q=m?.questions[s.step];
 if(!q||s.view!=='mission'||s.feedback||!Number.isInteger(i)||i<0||i>=q.optionIds.length||!exerciseReady(q.demo,evidence))return s;
 return checkpoint({...s,attempts:s.attempts+1,started:true},m,s.step,i,i===q.correct?'correct':'wrong');
}
export function retry(s){return s.feedback==='wrong'?{...s,selected:null,selectedOptionId:null,feedback:null}:s}
export function advance(s,catalog=missions){
 const m=activeMission(s,catalog);
 if(!m||s.view!=='mission'||s.feedback!=='correct')return s;
 const answeredQuestionIds=[...new Set([...s.answeredQuestionIds,m.questions[s.step].id])];
 const nextStep=m.questions.findIndex(q=>!answeredQuestionIds.includes(q.id));
 if(nextStep>=0)return checkpoint({...s,answeredQuestionIds},m,nextStep);
 const earned=[...s.earned,{missionId:m.id,xp:m.xp,mastered:false}];
 const next=projectEarned({...s,earned,answeredQuestionIds:[],lastCompleted:m.id,started:false,view:'receipt'},catalog);
 return checkpoint(next,activeMission(next,catalog));
}
export function recall(s,id,correct,catalog=missions){
 if(!correct||!s.completedIds.includes(id)||s.masteredIds.includes(id))return s;
 return projectEarned({...s,earned:s.earned.map(e=>e.missionId===id?{...e,mastered:true}:e)},catalog);
}
