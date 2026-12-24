// Two optional story tools. No extra economy, unlock state or stored progress.
const t=(locale,ru,en)=>locale==='en'?en:ru;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const gadgets=Object.freeze({
 pulse:{ru:'Пульс',en:'Pulse'},
 remix:{ru:'Ремикс',en:'Remix'}
});
export function gadgetContext({view,feedback,lastCompleted,completed,canEdit}){
 return Object.freeze({
  scan:view==='mission'&&!feedback,
  archive:view!=='mission',
  artifact:view==='receipt'&&lastCompleted&&completed.includes(lastCompleted)&&canEdit?lastCompleted:null
 });
}
export function gadgetArt(id,open=false,extra=''){
 return `<span class="gadget-art gadget-${id} ${open?'deployed':'folded'} ${extra}" aria-hidden="true"></span>`;
}
export function pulseButton({locale,enabled,active}){
 return `<button class="gadget-trigger pulse-trigger" data-action="hint" aria-pressed="${active}" ${enabled?'':'disabled'} aria-label="${t(locale,'Пульс — подсказка Зеро','Pulse — Zero’s hint')}">${gadgetArt('pulse',active)}<span><b>${gadgets.pulse[locale]}</b><small>${active?t(locale,'Скрыть подсказку','Hide hint'):t(locale,'Подсказка Зеро','Zero’s hint')}</small></span></button>`;
}
export function remixButton({locale,id,saved}){
 return `<button class="gadget-trigger remix-trigger" data-action="projectEdit" data-value="${esc(id)}">${gadgetArt('remix')}<span><b>${gadgets.remix[locale]}</b><small>${saved?t(locale,'Открыть черновик','Open draft'):t(locale,'В мой проект','To my project')}</small></span></button>`;
}
export function renderGadgetBay({locale,context,notes,hint}){
 const L=(ru,en)=>t(locale,ru,en),{scan,archive,artifact}=context;
 return `<div class="modalback" data-action="dismiss"><section class="modal gadget-bay" role="dialog" aria-modal="true" aria-labelledby="gadget-bay-title"><div class="modalhead"><h2 id="gadget-bay-title">${L('Снаряжение','Gear')}</h2><button class="iconbtn" data-action="dismiss" aria-label="${L('Закрыть','Close')}">×</button></div>
 <article class="gadget-slot"><div class="gadget-showcase">${gadgetArt('pulse',true)}</div><div class="gadget-copy"><small class="gadget-owner zero">${L('Изобретение Зеро','Zero’s invention')}</small><h3>${gadgets.pulse[locale]}</h3><p>${L('Антенна разворачивается в проектор. Показывает наводку, а не готовый ответ.','His antenna unfolds into a projector. Reveals a clue, not the answer.')}</p><button class="secondary gadget-use" data-action="gearHint" ${scan?'':'disabled'}>${scan?(hint?L('Показать наводку','View clue'):L('Включить Пульс','Activate Pulse')):L('Доступен во время задания','Available during a task')}</button></div></article>
 <article class="gadget-slot"><div class="gadget-showcase">${gadgetArt('remix',true)}</div><div class="gadget-copy"><small class="gadget-owner zoe">${L('Изобретение Зои','Zoe’s invention')}</small><h3>${gadgets.remix[locale]}</h3><p>${L('Кассета-брелок раскрывается в мини-архив. Собирай в него решения для своего продукта.','A cassette charm unfolds into a mini archive. Collect decisions for your own product.')}</p><div class="gadget-meta">${L('Черновики','Drafts')}: ${notes}</div>${artifact?`<button class="secondary gadget-use" data-action="projectEdit" data-value="${esc(artifact)}">${L('Записать находку','Record a finding')}</button>`:`<button class="secondary gadget-use" data-action="gearArchive" ${archive?'':'disabled'}>${archive?L('Открыть мой проект','Open my project'):L('После миссии','After this mission')}</button>`}</div></article></section></div>`;
}
