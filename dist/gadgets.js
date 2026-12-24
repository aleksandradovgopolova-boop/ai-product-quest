import {renderGearReaction} from './character-actions.js';
import {wearableContent,linkRoles,prismLayers} from './wearable-content.js';
import {canEdit} from './project.js';
const t=(locale,ru,en)=>locale==='en'?en:ru;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const gadgets=Object.freeze({
 ring:{ru:'Кольцо',en:'Ring'},
 glasses:{ru:'Очки',en:'Glasses'},
 headphones:{ru:'Наушники',en:'Headphones'}
});
export function gadgetContext({view,feedback,lastCompleted,completed,canEdit}){
 return Object.freeze({scan:view==='mission'&&!feedback,archive:view!=='mission',artifact:view==='receipt'&&lastCompleted&&completed.includes(lastCompleted)&&canEdit?lastCompleted:null});
}
export function gadgetArt(id,open=false,extra=''){
 return `<span class="gadget-art gadget-${id} ${open?'deployed':'folded'} ${extra}" aria-hidden="true"></span>`;
}
const descriptions={
 ring:{ru:'Позови агента и узнай, как он подошёл бы к задаче.',en:'Ask an agent how they would approach the task.'},
 glasses:{ru:'Отдели факты от предположений. Найди, что стоит проверить.',en:'Separate facts from assumptions. Spot what needs checking.'},
 headphones:{ru:'Сверься с Зои и Зеро: что уже сделано и что забрать в свой проект?',en:'Check in with Zoe and Zero: what is done and what can you take to your project?'}
};
export function wearableActions({locale,enabled,active}){
 return `<div class="wearable-actions">${['ring','glasses'].map(id=>`<button class="gadget-trigger" data-action="wearableOpen" data-value="${id}" ${enabled?'':'disabled'} aria-haspopup="dialog" aria-label="${gadgets[id][locale]}: ${descriptions[id][locale]}">${gadgetArt(id,id==='glasses'&&active)}<b>${gadgets[id][locale]}</b></button>`).join('')}</div>`;
}
export function headphonesButton({locale,id,saved}){
 return `<button class="gadget-trigger remix-trigger" data-action="projectEdit" data-value="${esc(id)}">${gadgetArt('headphones')}<span><b>${t(locale,'В мой проект','To my project')}</b><small>${saved?t(locale,'Открыть черновик','Open draft'):t(locale,'Записать идею','Record an idea')}</small></span></button>`;
}
export function wearableBrief(chapter,role,locale){return wearableContent[chapter]?.link?.[role]?.[locale]||'';}
export function renderGadgetBay({locale,context,view='overview',chapter,role,layer,chapters=[],missions=[],completed=[],project={notes:{}},echoChapter,copyStatus='',hint=false}){
 const L=(ru,en)=>t(locale,ru,en),{scan,archive,artifact}=context;
 const btn=(action,label,value='',disabled=false,pressed=null)=>`<button class="secondary gadget-use" data-action="${action}" ${value?'data-value="'+esc(value)+'"':''} ${disabled?'disabled':''} ${pressed===null?'':'aria-pressed="'+pressed+'"'}>${esc(label)}</button>`;
 const header=view==='overview'?L('Снаряжение','Gear'):gadgets[view][locale];
 const brief=wearableBrief(chapter,role,locale);
 const evidence=wearableContent[chapter]?.prism?.[layer]?.[locale];
 const earned=missions.filter(m=>canEdit(project,completed,m.id));
 const chosen=echoChapter||chapter;
 const selectedItems=earned.filter(m=>m.wearableChapter===chosen);
 const saved=earned.filter(m=>project.notes[m.id]).length;
 const overview=()=>Object.keys(gadgets).map(id=>`<article class="gadget-slot"><div class="gadget-showcase">${gadgetArt(id,true)}</div><div class="gadget-copy"><h3>${gadgets[id][locale]}</h3><p>${descriptions[id][locale]}</p>${btn('gearTab',id==='headphones'?L('Сверить итоги','Review progress'):scan?L('Использовать','Use'):L('Во время миссии','During a mission'),id,id!=='headphones'&&!scan)}</div></article>`).join('');
 const detail=()=>`<div class="wearable-detail"><div class="wearable-hero">${view==='ring'||view==='glasses'?'<span class="wearable-pose pose-'+view+''+((role||layer)?' pose-active':'')+'" aria-hidden="true"></span>':gadgetArt(view,true)}<p>${descriptions[view][locale]}</p></div>${renderGearReaction({view,locale,role,layer})}${view==='ring'?`<p class="muted">${L('Учебная симуляция · без подключения к ИИ','Training simulation · no live AI connection')}</p><div class="wearable-choices">${Object.entries(linkRoles).map(([id,label])=>btn('gearRole',label[locale],id,!scan,role===id)).join('')}</div><div class="wearable-response" aria-live="polite">${esc(brief||L('Кого позовём?','Who should we ask?'))}</div>${brief?btn('gearCopy',L('Скопировать задачу агенту','Copy agent brief')):''}<p class="muted" role="status">${esc(copyStatus)}</p>`:view==='glasses'?`<div class="wearable-choices">${Object.entries(prismLayers).map(([id,label])=>btn('gearLayer',label[locale],id,!scan,layer===id)).join('')}</div><div class="wearable-response" aria-live="polite">${esc(evidence||L('Выбери, что хочешь увидеть.','Choose what to look at.'))}</div>${btn('gearHint',hint?L('К подсказке','Back to clue'):L('Нужна ещё подсказка','Another clue'),'',!scan)}`:`<div class="wearable-response" aria-live="polite"><b>${L('Зои','Zoe')}</b> · ${L('У тебя уже','You have')} ${earned.length} ${L('из','of')} ${missions.length} ${L('материалов для проекта.','project artifacts available.')}<br><b>${L('Зеро','Zero')}</b> · ${saved?L('Сохранено черновиков: ','Drafts saved: ')+saved:L('Первый черновик ещё впереди.','Your first draft is still ahead.')}</div><div class="wearable-choices chapters">${chapters.map(c=>btn('gearEchoChapter',c[locale].title,c.id,false,chosen===c.id)).join('')}</div><div class="wearable-artifacts">${selectedItems.length?selectedItems.map(m=>`<div><span>${esc(m[locale].card)}<small>${project.notes[m.id]?L('Черновик сохранён','Draft saved'):L('Можно заполнить','Ready to write')}</small></span>${archive?btn('projectEdit',project.notes[m.id]?L('Открыть','Open'):L('Добавить','Add'),m.id):''}</div>`).join(''):`<p class="muted">${L('Пока ничего. Пройди миссию — и здесь появится материал.','Nothing yet. Complete a mission to unlock an artifact here.')}</p>`}</div>${btn('gearArchive',archive?L('Мой проект','My project'):L('Вернись после миссии','Return after the mission'),'',!archive)}`}</div>`;
 return `<div class="modalback" data-action="dismiss"><section class="modal gadget-bay" role="dialog" aria-modal="true" aria-labelledby="gadget-bay-title"><div class="modalhead"><h2 id="gadget-bay-title">${header}</h2><button class="iconbtn" data-action="dismiss" aria-label="${L('Закрыть','Close')}">×</button></div>${view==='overview'?overview():detail()+btn('gearTab',L('← Снаряжение','← Gear'),'overview')}</section></div>`;
}
