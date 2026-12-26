// Optional, unscored market artifact. Storage remains the existing v1 notes map.
// This module is independent of campaign and persistence; profile text is learner
// authored and represents hypotheses, never verified market evidence.
export const MARKET_PROFILE_ID='market.profile';
const pair=(ru,en)=>Object.freeze({ru,en});
const title=pair('Профиль рынка','Market profile');
export const marketProfile=Object.freeze({
 id:MARKET_PROFILE_ID,
 ru:Object.freeze({card:title.ru}),
 en:Object.freeze({card:title.en})
});
export const marketProfilePrompt=pair(
 'Кто платит и кто пользуется? Какая ниша и какие альтернативы уже есть? Что предложишь и как это будет приносить доход? Выдели главное предположение и способ его проверить: кого спросишь, что измеришь?',
 'Who pays and who uses it? What is the niche and which alternatives already exist? What will you offer and how might it earn revenue? Identify the key assumption and how to test it: who will you ask, what will you measure?'
);
const scaffold=pair(
 'Покупатель (B2C / B2B / B2G):\nПользователь и его задача:\nНиша, охват и альтернативы:\nПродукт и формат предложения:\nПредполагаемый источник дохода:\nЧто уже подтверждено (если есть):\nКак проверю главное предположение:',
 'Buyer (B2C / B2B / B2G):\nUser and their job:\nNiche, scope and alternatives:\nProduct and offering format:\nProposed revenue source:\nExisting evidence (if any):\nHow I will test the key assumption:'
);
const language=locale=>locale==='en'?'en':'ru';
export const marketProfileTemplate=locale=>scaffold[language(locale)];
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function excerpt(text){
 const chars=Array.from(text.replace(/\s+/g,' ').trim());
 return chars.length>160?chars.slice(0,157).join('')+'…':chars.join('');
}
export function renderMarketProfileCard({p,locale='ru'}={}){
 const lang=language(locale),L=(ru,en)=>lang==='ru'?ru:en;
 const saved=p?.notes&&Object.hasOwn(p.notes,MARKET_PROFILE_ID)&&typeof p.notes[MARKET_PROFILE_ID]==='string'?p.notes[MARKET_PROFILE_ID]:'';
 const hasDraft=!!saved.trim();
 const description=hasDraft?excerpt(saved):L('Опиши клиента, нишу, предложение и доход. Выбери, что проверишь первым.','Sketch the customer, niche, offer and revenue. Choose what to validate first.');
 return `<article class="project-item market-profile-card"><div class="project-item-icon" aria-hidden="true">${hasDraft?'✓':'▤'}</div><div class="project-item-content"><span class="project-item-state${hasDraft?' saved':''}">${hasDraft?L('Черновик · не проверено','Draft · unverified'):L('Черновик по желанию','Optional draft')}</span><h3>${title[lang]}</h3><p>${esc(description)}</p></div><button type="button" class="${hasDraft?'secondary':'primary'}" data-action="projectEdit" data-value="${MARKET_PROFILE_ID}">${hasDraft?L('Открыть','Open'):L('Собрать','Draft')}</button></article>`;
}
