// The founder board reflects saved drafts, never validated product milestones.
// A completed learning mission only unlocks its artifact editor.
import {canEdit} from './project.js';

const pair=(ru,en)=>Object.freeze({ru,en});
const stages=Object.freeze({
 garden:pair('Исследование','Discovery'),
 design:pair('Проектирование','Design'),
 engineering:pair('Разработка','Engineering'),
 quality:pair('Проверка релиза','Release checks'),
 production:pair('Эксплуатация','Production'),
 launch:pair('Запуск','Launch')
});
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hasDraft=(p,id)=>Object.hasOwn(p.notes,id)&&typeof p.notes[id]==='string'&&!!p.notes[id].trim();

export function founderBoardState({p,missions,completed,chapters,chapterFor}){
 const rows=chapters.map(chapter=>{
  const artifacts=missions.filter(m=>chapterFor(m)?.id===chapter.id).map(m=>({
   id:m.id,
   state:hasDraft(p,m.id)?'saved':canEdit(p,completed,m.id)?'available':'locked'
  }));
  return {id:chapter.id,artifacts,saved:artifacts.filter(a=>a.state==='saved').length,total:artifacts.length};
 });
 // Prefer a concrete editable task over sending the player back to learning.
 const ordered=rows.flatMap(r=>r.artifacts);
 const available=ordered.find(a=>a.state==='available'),locked=ordered.find(a=>a.state==='locked');
 return {rows,saved:rows.reduce((n,s)=>n+s.saved,0),total:rows.reduce((n,s)=>n+s.total,0),
  next:available?{action:'projectEdit',id:available.id}:locked?{action:'world',id:locked.id}:{action:'world',id:null}};
}

export function renderFounderBoard({p,missions,completed,locale,chapters,chapterFor}){
 const lang=locale==='en'?'en':'ru',L=(ru,en)=>lang==='ru'?ru:en;
 const {rows,next}=founderBoardState({p,missions,completed,chapters,chapterFor});
 const mission=missions.find(m=>m.id===next.id);
 const nextLabel=next.action==='projectEdit'?L('Следующий черновик','Next draft'):
  mission?L('Следующий материал','Next artifact'):L('Черновики собраны','Drafts collected');
 const nextTitle=mission?mission[lang].card:L('Проверь их в реальном продукте','Validate them in your real product');
 const nextCopy=next.action==='projectEdit'?'':mission?
  '<small>'+L('Откроется после соответствующей миссии.','Unlocks after the corresponding mission.')+'</small>':'';
 const cta=next.action==='projectEdit'?L('Заполнить','Write draft'):L('К карте','Back to map');
 return `<section class="founder-board" aria-labelledby="founder-board-title">
 <h2 id="founder-board-title">${L('Сборка продукта','Product workshop')}</h2>
 <ol class="founder-stages">${rows.map(row=>{
  const chapter=chapters.find(c=>c.id===row.id);
  const state=row.total&&row.saved===row.total?'saved':row.artifacts.some(a=>a.state==='available'||a.state==='saved')?'available':'locked';
  return `<li class="founder-stage" data-state="${state}" data-stage="${esc(row.id)}">
    <strong>${esc(stages[row.id]?.[lang]??chapter[lang].title)}</strong>
    <div class="founder-stage-meter" aria-hidden="true">${row.artifacts.map(a=>`<i data-artifact-state="${a.state}"></i>`).join('')}</div>
    <span class="founder-stage-count">${row.saved}/${row.total} ${L('черновиков','drafts')}</span>
  </li>`;
 }).join('')}</ol>
 <div class="founder-next"><div><span class="muted">${nextLabel}</span><strong>${esc(nextTitle)}</strong>${nextCopy}</div><button type="button" class="primary" data-action="${next.action}"${next.action==='projectEdit'?` data-value="${esc(next.id)}"`:''}>${cta}</button></div>
 </section>`;
}
