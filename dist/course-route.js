// Read-only projection of the authored campaign. A "day" is a suggested
// session, not a calendar date, completion requirement or part of saved state.
const dayNumbers=Array.from({length:21},(_,i)=>i+1);
const missionDays=dayNumbers.filter(day=>![1,14,21].includes(day));
const flexDays={
 1:{action:'briefing',ru:'Команда и рынок',en:'Team & market'},
 14:{action:'practice',ru:'Повтори главное',en:'Review the essentials'},
 21:{action:'project',ru:'Собери свой проект',en:'Bring your project together'}
};
const tr=(locale,ru,en)=>locale==='en'?en:ru;
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dayIndex=day=>missionDays.indexOf(day);
function validDay(day){
 return (typeof day==='number'&&Number.isInteger(day)||typeof day==='string'&&/^(?:[1-9]|1[0-9]|2[01])$/.test(day))&&Number(day)>=1&&Number(day)<=21;
}
function missionStatus({missions,state,day}){
 const mission=missions[dayIndex(day)];
 if(!mission)return {status:'missing'};
 const completed=state.completedIds.includes(mission.id);
 if(completed)return {mission,status:state.masteredIds?.includes(mission.id)?'mastered':'done'};
 return {mission,status:missions.find(m=>!state.completedIds.includes(m.id))?.id===mission.id?'current':'locked'};
}
export function currentCourseWeek({missions,state}){
 const index=missions.findIndex(m=>!state.completedIds.includes(m.id));
 const day=missionDays[index]??21;
 return Math.ceil(day/7);
}
// Existing navigation/actions own all changes to game state. The route merely
// resolves valid selections, so it cannot unlock future missions or grant XP.
export function courseDayAction({missions,state,day}){
 if(!validDay(day))return null;
 const n=Number(day);
 if(flexDays[n])return {action:flexDays[n].action};
 const {mission,status}=missionStatus({missions,state,day:n});
 if(status==='done'||status==='mastered')return {action:'practiceCard',value:mission.id};
 if(status==='current')return {action:'start'};
 return null;
}
export function renderCourseRoute({missions,state,week}){
 const locale=state.locale==='en'?'en':'ru',t=(ru,en)=>tr(locale,ru,en);
 const activeWeek=[1,2,3].includes(Number(week))?Number(week):currentCourseWeek({missions,state});
 const days=dayNumbers.slice((activeWeek-1)*7,activeWeek*7);
 const statusLabels={
  current:t('Текущая миссия','Current mission'),
  done:t('Повторить','Recall'),
  mastered:t('Повторено','Recalled'),
  locked:t('Позже','Later'),
  missing:t('Пока недоступно','Not available yet'),
  flex:t('По желанию','Optional')
 };
 const completed=missions.filter(m=>state.completedIds.includes(m.id));
 const count=completed.length,mastered=completed.filter(m=>state.masteredIds?.includes(m.id)).length;
 const renderDay=day=>{
  const flex=flexDays[day];
  const {mission,status}=flex?{status:'flex'}:missionStatus({missions,state,day});
  const title=flex?flex[locale]:mission?.[locale]?.title??t('Миссия','Mission');
  const enabled=!!courseDayAction({missions,state,day});
  return `<li class="course-day-row"><button type="button" class="course-day" data-action="courseGo" data-value="${day}" data-state="${status}"${status==='current'?' aria-current="step"':''}${enabled?'':' disabled'}><span class="course-day-number">${t('День','Day')} ${day}</span><span class="course-day-copy">${esc(title)}</span><span class="course-day-status">${statusLabels[status]}</span></button>${day===1?`<button type="button" class="course-market-btn" data-action="courseMarket">${t('На Рынок','Visit the Market')}</button>`:''}</li>`;
 };
 const weekButtons=[1,2,3].map(n=>`<button type="button" class="course-week-btn" data-action="courseWeek" data-value="${n}" aria-pressed="${n===activeWeek}">${t('Неделя','Week')} ${n}</button>`).join('');
 return `<div class="modalback"><section class="modal course-modal" role="dialog" aria-modal="true" aria-labelledby="course-title"><h2 id="course-title">${t('Маршрут на 21 день','Your 21-day route')}</h2><p class="muted">${t('В своём темпе, без дедлайнов. Пройдено миссий','At your own pace, no deadlines. Missions completed')}: ${count}/${missions.length} · ${t('Повторено','Recalled')}: ${mastered}/${count}</p><nav class="course-weeks" aria-label="${t('Недели маршрута','Course weeks')}">${weekButtons}</nav><ol class="course-days" aria-label="${t('Дни недели','Days of the week')}">${days.map(renderDay).join('')}</ol><p class="muted">${t('Команда, повторение и свой проект не блокируют следующие миссии.','Team, review and project sessions never block your next mission.')}</p><button type="button" class="secondary" data-action="dismiss">${t('Закрыть','Close')}</button></section></div>`;
}
