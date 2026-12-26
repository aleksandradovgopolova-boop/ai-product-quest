// Game shell is independent from the quest content and progress model.
const tr=(locale,ru,en)=>locale==='en'?en:ru;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const storyViews=['cover','prologue'];
const tabs=[
 ['world','Карта','Map','map'],['codex','Кодекс','Codex','codex'],
 ['gearOpen','Гаджеты','Gear','gear'],['practice','Практика','Practice','practice'],['project','Проект','Project','project']
];
export function gameHud({locale,view,title,xp,context}){
 const t=(ru,en)=>tr(locale,ru,en),story=storyViews.includes(view);
 return `<header class="header game-hud ${story?'story-header':''}"><div class="hud-identity">${story?`<div class="brand"><span class="brandmark" aria-hidden="true">✦</span><span>${esc(title)}</span></div>`:view==='world'?'':`<span class="hud-context">${esc(context)}</span>`}</div><div class="right hud-right">${story?'':`<div class="xp" title="${t('Опыт','Experience')}"><span class="xp-star" aria-hidden="true">✦</span><b>${xp}</b><span>XP</span></div>`}<button class="iconbtn hud-gear" data-action="settings" aria-label="${t('Настройки','Settings')}" title="${t('Настройки','Settings')}">⚙</button></div></header>`;
}
export function gameDock({locale,view}){
 if(storyViews.includes(view))return '';
 const active=['world','mission','receipt','duet','briefing','market'].includes(view)?'world':view;
 return `<nav class="nav game-dock inventory-dock" aria-label="${tr(locale,'Игровое меню','Game menu')}">${tabs.map(([id,ru,en,icon])=>`<button data-action="${id}" class="dock-item dock-${icon} ${id===active?'active':''}" ${id===active?'aria-current="page"':''} ${id==='gearOpen'?'aria-haspopup="dialog"':''} aria-label="${tr(locale,ru,en)}"><span class="dock-object" aria-hidden="true"></span><span class="dock-label">${tr(locale,ru,en)}</span></button>`).join('')}</nav>`;
}
export function gamePreferences({locale,sound,music,effects,nomotion}){
 const t=(ru,en)=>tr(locale,ru,en);
 const toggle=(action,label,on)=>`<button type="button" class="pref-toggle" data-action="${action}" aria-pressed="${on}"><span>${label}</span><span class="pref-state">${on?t('Вкл','On'):t('Выкл','Off')}</span><span class="pref-switch" aria-hidden="true"></span></button>`;
 return `<fieldset class="pref-group"><legend>${t('Язык','Language')}</legend><div class="pref-language">${[['ru','Русский'],['en','English']].map(([id,label])=>`<button data-action="locale" data-value="${id}" aria-pressed="${locale===id}">${label}</button>`).join('')}</div></fieldset><fieldset class="pref-group"><legend>${t('Звук','Sound')}</legend>${toggle('sound',t('Общий звук','Master sound'),sound)}${toggle('soundMusic',t('Музыка','Music'),music)}${toggle('soundEffects',t('Эффекты','Effects'),effects)}${sound?'':`<small class="muted">${t('Звук выключен. Настройки каналов сохранены.','Sound is muted. Channel preferences are saved.')}</small>`}</fieldset><fieldset class="pref-group"><legend>${t('Доступность','Accessibility')}</legend>${toggle('motion',t('Уменьшение движения','Reduce motion'),nomotion)}</fieldset>`;
}
