/**
 * Optional closed-pilot feedback. Pure rendering and report construction only:
 * no storage, network, clipboard reads, user IDs, or implicit export.
 * The app owns the in-memory draft and performs copy/download ONLY on a user click.
 */
const pair=(ru,en)=>Object.freeze({ru,en});
const labels=Object.freeze({
 title:pair('Отзыв о пилоте','Pilot feedback'),
 description:pair('Расскажи, что получилось хорошо и что мешало. Все поля необязательны. Отзыв остаётся на этой странице, пока ты не скопируешь или не скачаешь его.','Tell us what worked and what got in the way. All fields are optional. Your feedback stays on this page until you copy or download it.'),
 privacy:pair('Не указывай имена, контакты, пароли, токены или другие личные данные. Ничего не отправляется автоматически.','Do not include names, contact information, passwords, tokens, or other personal data. Nothing is sent automatically.'),
 clarity:pair('Насколько понятно было, что делать?','How clear was your next step?'),
 engagement:pair('Насколько хотелось играть дальше?','How much did you want to keep playing?'),
 blocker:pair('Где возникло затруднение?','Where did you get stuck?'),
 note:pair('Что понравилось или стоило бы изменить?','What did you like, or what should change?'),
 skip:pair('Не отвечать','Skip'),
 ratingLow:pair('совсем нет','not at all'),
 ratingHigh:pair('очень','very much'),
 includeContext:pair('Добавить обезличенный технический контекст из этой игры','Include anonymous local game diagnostics'),
 contextExplanation:pair('Только версия, язык, открытый экран, количество завершённых миссий и состояние настроек. Без истории браузера, адреса сайта, идентификаторов или исходного сохранения.','Only version, language, current screen, mission counts and settings. No browser history, site address, identifiers or raw saved progress.'),
 consent:pair('Я разрешаю подготовить указанные выше ответы для копирования или скачивания.','I consent to preparing the answers above for copying or download.'),
 copy:pair('Скопировать отчёт','Copy report'),
 download:pair('Скачать отчёт','Download report'),
 back:pair('Назад к настройкам','Back to settings'),
 copied:pair('Отчёт скопирован. Ты сам решаешь, кому его передать.','Report copied. You choose whether and with whom to share it.'),
 downloaded:pair('Отчёт подготовлен для скачивания. Ничего не отправлено.','Report prepared for download. Nothing was sent.'),
 copyError:pair('Не получилось скопировать автоматически. Попробуй скачать отчёт.','Could not copy automatically. Try downloading the report.'),
 downloadError:pair('Не получилось подготовить файл. Попробуй скопировать отчёт.','Could not prepare the file. Try copying the report.'),
 empty:pair('Добавь хотя бы один ответ или выбери технический контекст, затем подтверди согласие.','Add at least one answer or choose diagnostics, then confirm consent.')
});
const blockers=Object.freeze({
 intro:pair('Вступление','Introduction'),
 map:pair('Карта и навигация','Map and navigation'),
 duo:pair('Зои и Зеро','Zoe and Zero'),
 mission:pair('Задание в миссии','Mission activity'),
 market:pair('Рынок и мини-игры','Market and mini-games'),
 project:pair('Мой проект и артефакты','My project and artifacts'),
 account:pair('Вход в аккаунт','Account sign-in'),
 controls:pair('Управление','Controls'),
 audio:pair('Звук или анимация','Sound or motion'),
 progress:pair('Сохранение прогресса','Saved progress'),
 other:pair('Другое','Other'),
 none:pair('Затруднений не было','Nothing got in the way')
});
export const PILOT_NOTE_LIMIT=1000;
const validViews=new Set(['cover','prologue','world','duet','briefing','mission','receipt','codex','practice','project','market']);
const validRating=value=>Number.isInteger(value)&&value>=1&&value<=5;
const rating=value=>typeof value==='string'&&/^[1-5]$/.test(value)?Number(value):validRating(value)?value:null;
const validBlocker=value=>typeof value==='string'&&Object.hasOwn(blockers,value);
const cleanNote=value=>typeof value==='string'?value.replace(/\r\n?/g,'\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,'').slice(0,PILOT_NOTE_LIMIT):'';
export const initialPilotFeedback=()=>({clarity:null,engagement:null,blocker:'',note:'',includeContext:false,consent:false});
function normalizeDraft(draft){
 return {clarity:rating(draft?.clarity),engagement:rating(draft?.engagement),blocker:validBlocker(draft?.blocker)?draft.blocker:'',note:cleanNote(draft?.note),includeContext:draft?.includeContext===true,consent:draft?.consent===true};
}
export function updatePilotFeedback(draft,field,value){
 const current=normalizeDraft(draft);
 if(!Object.hasOwn(current,field))return current;
 return normalizeDraft({...current,[field]:value});
}
const count=value=>Number.isInteger(value)&&value>=0&&value<=1000?value:null;
const safeVersion=value=>typeof value==='string'&&/^\d{1,3}\.\d{1,3}\.\d{1,3}(?:-(?:pilot|alpha|beta|rc)(?:\.\d{1,3})?)?$/.test(value)?value:null;
/** Strict allowlist; never pass through unknown fields, arrays, raw storage, identifiers, or URLs. */
export function pilotDiagnostics(context={}){
 const result={};
 const build=safeVersion(context?.version);
 if(build)result.version=build;
 if(context?.locale==='ru'||context?.locale==='en')result.locale=context.locale;
 if(validViews.has(context?.view))result.view=context.view;
 const total=count(context?.missionCount),completed=count(context?.completedCount),mastered=count(context?.masteredCount);
 if(total!==null){
  result.missionCount=total;
  if(completed!==null&&completed<=total){
   result.completedCount=completed;
   if(mastered!==null&&mastered<=completed)result.masteredCount=mastered;
  }
 }
 // Include only booleans supplied by app, never platform/browser identifiers.
 for(const key of ['reducedMotion','storageAvailable','soundEnabled'])if(typeof context?.[key]==='boolean')result[key]=context[key];
 return result;
}
const fieldNames=Object.freeze({
 version:pair('Версия','Version'),locale:pair('Язык','Language'),view:pair('Экран','Screen'),missionCount:pair('Всего миссий','Total missions'),completedCount:pair('Миссий завершено','Completed missions'),masteredCount:pair('Миссий повторено','Missions recalled'),reducedMotion:pair('Уменьшенная анимация','Reduced motion'),storageAvailable:pair('Гостевое сохранение без ошибок','Guest saving without errors'),soundEnabled:pair('Звук включён','Sound enabled')
});
const localeOf=locale=>locale==='ru'?'ru':'en';
const flag=(value,lang)=>typeof value==='boolean'?(value?(lang==='ru'?'да':'yes'):(lang==='ru'?'нет':'no')):String(value);
const t=(pair,lang)=>pair[lang];
/** Explicit consent required. No payload is generated by rendering the page. */
export function createPilotReport(draft,context={},locale=context?.locale){
 const d=normalizeDraft(draft),lang=localeOf(locale),lines=[];
 if(!d.consent)return null;
 if(d.clarity!==null)lines.push(`${t(labels.clarity,lang)} ${d.clarity}/5`);
 if(d.engagement!==null)lines.push(`${t(labels.engagement,lang)} ${d.engagement}/5`);
 if(d.blocker)lines.push(`${t(labels.blocker,lang)} ${t(blockers[d.blocker],lang)}`);
 if(d.note.trim())lines.push(`${t(labels.note,lang)}\n${d.note.trim()}`);
 if(d.includeContext){
  const diagnostics=pilotDiagnostics(context);
  const entries=Object.entries(diagnostics).map(([key,value])=>`${t(fieldNames[key],lang)}: ${flag(value,lang)}`);
  if(entries.length)lines.push(`${lang==='ru'?'Локальный технический контекст':'Local diagnostics'}\n${entries.join('\n')}`);
 }
 if(!lines.length)return null;
 return `${lang==='ru'?'Зои и Зеро':'ZOE & ZERO'} — ${t(labels.title,lang)}\n\n${lines.join('\n\n')}\n`;
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const checked=flag=>flag?' checked':'';
const selected=flag=>flag?' selected':'';
function ratingField(field,draft,lang){
 return `<label for="pilot-${field}">${esc(t(labels[field],lang))}</label><select id="pilot-${field}" data-pilot-field="${field}"><option value="">${esc(t(labels.skip,lang))}</option>${[1,2,3,4,5].map(value=>`<option value="${value}"${selected(draft[field]===value)}>${value}${value===1?' — '+esc(t(labels.ratingLow,lang)):value===5?' — '+esc(t(labels.ratingHigh,lang)):''}</option>`).join('')}</select>`;
}
const statuses=new Set(['copied','downloaded','copyError','downloadError','empty']);
/** Markup fits inside the existing settings modal. Status strings are enum-only, never raw errors. */
export function renderPilotFeedback({locale='ru',draft,context={},status=''}={}){
 const lang=localeOf(locale),d=normalizeDraft(draft),canExport=Boolean(createPilotReport(d,context,lang));
 const L=key=>esc(t(labels[key],lang));
 const diagnostics=pilotDiagnostics(context);
 return `<div class="pilot-feedback" aria-labelledby="pilot-title">
  <h2 id="pilot-title">${L('title')}</h2>
  <p>${L('description')}</p>
  <p class="sub" id="pilot-privacy">${L('privacy')}</p>
  <div class="pilot-fields">
    ${ratingField('clarity',d,lang)}
    ${ratingField('engagement',d,lang)}
    <label for="pilot-blocker">${L('blocker')}</label>
    <select id="pilot-blocker" data-pilot-field="blocker"><option value="">${L('skip')}</option>${Object.entries(blockers).map(([key,label])=>`<option value="${key}"${selected(d.blocker===key)}>${esc(t(label,lang))}</option>`).join('')}</select>
    <label for="pilot-note">${L('note')}</label>
    <textarea id="pilot-note" data-pilot-field="note" maxlength="${PILOT_NOTE_LIMIT}" rows="4" aria-describedby="pilot-privacy">${esc(d.note)}</textarea>
    <label class="pilot-check"><input type="checkbox" data-pilot-field="includeContext"${checked(d.includeContext)} aria-describedby="pilot-context-info"> ${L('includeContext')}</label>
    <p id="pilot-context-info" class="sub">${L('contextExplanation')}</p>
    ${d.includeContext&&Object.keys(diagnostics).length?`<ul class="pilot-context-preview" aria-label="${L('includeContext')}">${Object.entries(diagnostics).map(([key,value])=>`<li>${esc(t(fieldNames[key],lang))}: ${esc(flag(value,lang))}</li>`).join('')}</ul>`:''}
    <label class="pilot-check"><input type="checkbox" data-pilot-field="consent"${checked(d.consent)}> ${L('consent')}</label>
  </div>
  <p class="sub" id="pilot-status" role="status">${statuses.has(status)?L(status):''}</p>
  <div class="pilot-actions">
    <button type="button" class="primary" data-action="pilotCopy" data-pilot-export${canExport?'':' disabled'}>${L('copy')}</button>
    <button type="button" class="secondary" data-action="pilotDownload" data-pilot-export${canExport?'':' disabled'}>${L('download')}</button>
    <button type="button" class="textbtn" data-action="pilotBack">${L('back')}</button>
  </div>
 </div>`;
}
