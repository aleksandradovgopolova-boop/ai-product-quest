import {game} from './game-config.js';
import {story} from './story.js';
import {missions} from './missions.js';
export {missions};
export const KEY=game.progressKey;
const views=['world','mission','receipt','codex','practice','briefing','prologue','duet','cover','project'];
export const initial=()=>({v:2,locale:'ru',step:0,completedIds:[],masteredIds:[],xp:0,attempts:0,started:false,selected:null,feedback:null,view:'cover',storySeen:false,storyStep:0,mapList:false,nomotion:false,lastCompleted:null});
export const nextIndex=s=>missions.findIndex(m=>!s.completedIds.includes(m.id));
export const activeMission=s=>missions[nextIndex(s)]??null;
export const finished=s=>nextIndex(s)===-1;
export const rewardTotal=ids=>missions.filter(m=>ids.includes(m.id)).reduce((n,m)=>n+m.xp,0);
const idsFrom=x=>Array.isArray(x)?missions.filter(m=>x.includes(m.id)).map(m=>m.id):[];
export function load(raw){
 try{const o=JSON.parse(raw);if(!o||![1,2].includes(o.v))return initial();
 let s={...initial(),locale:o.locale==='en'?'en':'ru',mapList:!!o.mapList,nomotion:!!o.nomotion,attempts:Number.isInteger(o.attempts)&&o.attempts>=0?o.attempts:0};
 let ids=o.v===1?(o.completed?[missions[0].id]:[]):idsFrom(o.completedIds);
 // Sequential campaign: only contiguous completed prefix is valid.
 let count=missions.findIndex(m=>!ids.includes(m.id));if(count===-1)count=missions.length;
 s.completedIds=missions.slice(0,count).map(m=>m.id);s.masteredIds=(o.v===1?(o.recallPassed?[missions[0].id]:[]):idsFrom(o.masteredIds)).filter(id=>s.completedIds.includes(id));s.xp=rewardTotal(s.completedIds);
 const migratedCompletion=o.v===1&&o.completed;
 s.lastCompleted=s.completedIds.includes(o.lastCompleted)?o.lastCompleted:(s.completedIds.at(-1)??null);
 const m=activeMission(s);
 if(m&&!migratedCompletion){s.step=Number.isInteger(o.step)&&o.step>=0&&o.step<m.questions.length?o.step:0;s.started=!!o.started;s.selected=Number.isInteger(o.selected)&&o.selected>=0&&o.selected<m.questions[s.step].ru.options.length?o.selected:null;s.feedback=s.selected!==null&&['correct','wrong'].includes(o.feedback)?(s.selected===m.questions[s.step].correct?'correct':'wrong'):null}
 s.storySeen=typeof o.storySeen==='boolean'?o.storySeen:true;s.storyStep=Number.isInteger(o.storyStep)&&o.storyStep>=0&&o.storyStep<story.length?o.storyStep:0;s.view=views.includes(o.view)?o.view:'world';if(migratedCompletion&&['mission','receipt'].includes(s.view))s.view='world';if(s.view==='mission'&&!m)s.view='world';if(s.view==='receipt'&&!s.lastCompleted)s.view='world';return s;
 }catch{return initial()}
}
export function start(s){return finished(s)?{...s,view:'codex'}:{...s,storySeen:true,storyStep:0,started:true,view:'mission'}}
export function select(s,i){const m=activeMission(s);if(!m||s.feedback||!Number.isInteger(i)||i<0||i>=m.questions[s.step].ru.options.length)return s;return {...s,selected:i}}
export function submit(s,i=s.selected){const m=activeMission(s);if(!m||s.view!=='mission'||s.feedback||!Number.isInteger(i)||i<0||i>=m.questions[s.step].ru.options.length)return s;return {...s,selected:i,attempts:s.attempts+1,started:true,feedback:i===m.questions[s.step].correct?'correct':'wrong'}}
export function retry(s){return s.feedback==='wrong'?{...s,selected:null,feedback:null}:s}
export function advance(s){const m=activeMission(s);if(!m||s.view!=='mission'||s.feedback!=='correct')return s;if(s.step<m.questions.length-1)return {...s,step:s.step+1,selected:null,feedback:null};const ids=[...s.completedIds,m.id];return {...s,completedIds:ids,xp:rewardTotal(ids),lastCompleted:m.id,step:0,selected:null,feedback:null,started:false,view:'receipt'}}
export function recall(s,id,correct){return correct&&s.completedIds.includes(id)&&!s.masteredIds.includes(id)?{...s,masteredIds:[...s.masteredIds,id]}:s}
