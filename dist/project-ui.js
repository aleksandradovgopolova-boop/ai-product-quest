import {renderAgentWorkOrder} from './agent-work-order.js';
import {MARKET_PROFILE_ID,marketProfilePrompt,marketProfileTemplate,renderMarketProfileCard} from './market-profile.js';
import {renderProjectReadiness} from './project-readiness.js';
import {renderFounderBoard} from './founder-board.js';
import {gadgetArt} from './gadgets.js';
import {prompts,availableNotes,noteCount,MAX_NAME,MAX_NOTE} from './project.js';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const btn=(a,l,k='secondary',v='',d=false)=>`<button class="${k}" data-action="${a}" data-value="${esc(v)}" ${d?'disabled':''}>${esc(l)}</button>`;
export function renderProject({p,missions,completed,locale,chapters,chapterFor,status,cloudActive=false,workOrderId=null,workOrderStatus='',savedProject=p}){
 const L=(ru,en)=>locale==='ru'?ru:en;
 const cards=availableNotes(p,completed,missions),count=noteCount(p);

 const groups=chapters.map(c=>({c,items:cards.filter(m=>chapterFor(m)?.id===c.id)})).filter(g=>g.items.length);
 return `<section class="project-page"><div class="topline"><div><h1>${L('Мой проект','My project')}</h1><p class="sub">${L('Твои рабочие материалы — от идеи до релиза.','Your own working materials, from idea to release.')}</p></div></div>
 <div class="project-head"><label for="project-name">${L('Название продукта','Product name')}</label><div class="project-name-row"><input id="project-name" data-project-name maxlength="${MAX_NAME}" value="${esc(p.name)}" placeholder="${L('Мой продукт','My product')}"><button class="secondary" data-action="projectName">${L('Сохранить','Save')}</button></div><p class="muted" data-project-name-dirty role="status" ${p.name===savedProject.name?'hidden':''}>${L('Название не сохранено. В экспорт попадёт сохранённая версия.','Name not saved. Exports use the saved version.')}</p><p class="muted">${cloudActive?L('Черновики синхронизируются с аккаунтом. Скачай их для работы вне игры.','Drafts sync with your account. Download them to work outside the game.'):L('Черновики остаются в этом браузере. Скачай их, чтобы работать с ними в Codex или другом редакторе.','Drafts stay in this browser. Download them to use in Codex or another editor.')}</p><div class="project-actions">${btn('projectExport',L('Скачать Markdown','Download Markdown'),'secondary','',!count)}${btn('projectBrief',L('Бриф для Codex','Codex brief'),'secondary','',!count)}</div><p class="project-status" role="status">${esc(status||'')}</p></div>
 ${renderMarketProfileCard({p,locale})}
 ${renderFounderBoard({p,missions,completed,locale,chapters,chapterFor})}
 ${renderAgentWorkOrder({p:savedProject,missions,locale,selectedId:workOrderId,status:workOrderStatus})}
 ${renderProjectReadiness({p,missions,completed,locale})}

 ${groups.length?groups.map(({c,items})=>`<section class="project-group"><h2>${esc(c[locale].title)}</h2><div class="project-list">${items.map(m=>{const note=p.notes[m.id];return `<article class="project-item"><div class="project-item-icon" aria-hidden="true">${note?'✓':'✦'}</div><div class="project-item-content"><span class="project-item-state ${note?'saved':''}">${note?L('Черновик','Draft'):L('Можно заполнить','Ready to write')}</span><h3>${esc(m[locale].card)}</h3><p>${esc(note||prompts[m.id][locale])}</p></div>${btn('projectEdit',note?L('Открыть','Open'):L('Добавить','Add'),note?'secondary':'primary',m.id)}</article>`}).join('')}</div></section>`).join(''):''}
 <p class="muted">${L('Заполнять всё необязательно. Это рабочие черновики, не проверенные факты.','Everything is optional. These are working drafts, not verified facts.')}</p></section>`
}
export function renderProjectEditor({mission,p,draft,locale,error,confirmDelete,plan}){
 const L=(ru,en)=>locale==='ru'?ru:en, id=mission.id;
 return `<div class="modalback" data-action="dismiss"><section class="modal project-editor" role="dialog" aria-modal="true" aria-labelledby="project-editor-title"><div class="modalhead"><div class="remix-editor-title">${gadgetArt('headphones',true)}<div><small class="gadget-owner zoe">${L('Зои · Мой проект','Zoe · My project')}</small><h2 id="project-editor-title">${esc(mission[locale].card)}</h2></div></div><button class="iconbtn" data-action="dismiss" aria-label="${L('Закрыть','Close')}">×</button></div><p class="project-prompt"><b>${L('Зои','Zoe')}</b> ${esc((id===MARKET_PROFILE_ID?marketProfilePrompt:prompts[id])[locale])}</p><label for="project-note">${L('Для твоего продукта','For your product')}</label><textarea id="project-note" data-project-note maxlength="${MAX_NOTE}" rows="6" ${id===MARKET_PROFILE_ID?'placeholder="'+esc(marketProfileTemplate(locale))+'"':'placeholder="'+L('Запиши свою мысль…','Write your idea…')+'"'}>${esc(draft)}</textarea><p class="muted">${L('Не нужно заполнять идеально. Сохрани черновик или вернись позже. Не добавляй секреты и личные данные.','It doesn’t need to be perfect. Save a draft or come back later. Avoid secrets and personal data.')}</p>${plan||''}
 <p class="project-error" role="status">${esc(error||'')}</p><div class="project-actions">${btn('projectSave',L('Сохранить черновик','Save draft'),'primary','',!draft.trim())}${btn('dismiss',L('Позже','Later'),'textbtn')}${p.notes[id]?btn('projectDeleteAsk',L('Удалить запись','Delete note'),'textbtn'):''}</div>
 ${confirmDelete?`<div class="project-delete"><p>${L('Удалить сохранённую запись? Учебный прогресс не изменится.','Delete this saved note? Learning progress won’t change.')}</p>${btn('projectDelete',L('Да, удалить','Delete note'),'secondary')}${btn('projectDeleteCancel',L('Отмена','Cancel'),'textbtn')}</div>`:''}</section></div>`
}
