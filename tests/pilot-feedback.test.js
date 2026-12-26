import test from 'node:test';
import assert from 'node:assert/strict';
import {initialPilotFeedback,updatePilotFeedback,createPilotReport,renderPilotFeedback,pilotDiagnostics,PILOT_NOTE_LIMIT} from '../dist/pilot-feedback.js';
const context={
 version:'0.7.0',locale:'ru',view:'mission',missionCount:9,completedCount:4,masteredCount:1,reducedMotion:true,storageAvailable:true,soundEnabled:false,
 name:'SECRET NAME',email:'secret@example.test',userAgent:'SECRET UA',url:'https://secret.example.test',ip:'secretIP',rawSave:'SECRET STORAGE',completedIds:['discovery.secret']
};
const fill=(values={})=>Object.entries(values).reduce((d,[field,value])=>updatePilotFeedback(d,field,value),initialPilotFeedback());

test('feedback export requires explicit consent; no report from an empty draft',()=>{
 assert.equal(createPilotReport(initialPilotFeedback(),context),null);
 assert.equal(createPilotReport(fill({consent:true}),context),null);
 assert.equal(createPilotReport(fill({note:'Looks great',includeContext:true}),context),null);
 assert.equal(createPilotReport(fill({consent:'true',note:'Looks great'}),context),null);
 assert.ok(createPilotReport(fill({consent:true,note:'Looks great'}),context).includes('Looks great'));
});

test('default diagnostics off; only responses chosen by user are included',()=>{
 const report=createPilotReport(fill({consent:true,clarity:'4',note:'Понравилось'}),context);
 assert.match(report,/4\/5|4\/5/);
 assert.match(report,/Понравилось/);
 assert.doesNotMatch(report,/0\.7\.0|Локальный технический контекст|SECRET|secret@example|Миссий завершено/);
 assert.doesNotMatch(report,/Насколько хотелось играть/);
});

test('opt-in diagnostics are strictly limited; unknown and personal fields cannot leak',()=>{
 const report=createPilotReport(fill({consent:true,includeContext:true,engagement:5}),context);
 assert.match(report,/Версия: 0\.7\.0/);
 assert.match(report,/Всего миссий: 9/);
 assert.match(report,/Миссий завершено: 4/);
 assert.match(report,/Уменьшенная анимация: да/);
 assert.doesNotMatch(report,/SECRET|secret|https:|example|discovery\./);
 assert.deepEqual(Object.keys(pilotDiagnostics(context)).sort(),['version','locale','view','missionCount','completedCount','masteredCount','reducedMotion','storageAvailable','soundEnabled'].sort());
 assert.deepEqual(pilotDiagnostics({version:'0.7.0@secret',locale:'secret',view:'https://example.test',missionCount:9,completedCount:20,masteredCount:1,reducedMotion:'true'}),{missionCount:9});
});

test('only known draft fields can change; notes are bounded, invalid selections are dropped',()=>{
 const initial=initialPilotFeedback();
 const changed=fill({clarity:8,engagement:'5',blocker:'not-valid',note:'a'.repeat(PILOT_NOTE_LIMIT+40),consent:true,newField:'danger'});
 assert.equal(changed.clarity,null);
 assert.equal(changed.engagement,5);
 assert.equal(changed.blocker,'');
 assert.equal(changed.note.length,PILOT_NOTE_LIMIT);
 assert.equal(changed.newField,undefined);
 assert.deepEqual(initial,initialPilotFeedback());
 assert.match(createPilotReport(changed,{},'en'),/5\/5/);
});

test('UI is bilingual, escaped, accessible and has no network or direct-send action',()=>{
 const note='</textarea><img src=x onerror=alert(1)> & "';
 const ru=renderPilotFeedback({locale:'ru',draft:fill({note}),context,status:'<script>alert(1)</script>'});
 assert.match(ru,/Отзыв о пилоте/);
 assert.match(ru,/&lt;\/textarea&gt;&lt;img/);
 assert.doesNotMatch(ru,/<img src=x|<script>alert/);
 assert.match(ru,/data-action="pilotCopy" data-pilot-export disabled/);
 assert.match(ru,/data-action="pilotDownload" data-pilot-export disabled/);
 assert.match(ru,/data-pilot-field="consent">/);
 assert.doesNotMatch(ru,/data-action="pilotSend"|<form|mailto:|https?:/);
 const en=renderPilotFeedback({locale:'en',draft:fill({consent:true,includeContext:true,note:'Fun'}),context,status:'copied'});
 assert.match(en,/Pilot feedback/);
 assert.match(en,/Report copied/);
 assert.match(en,/data-action="pilotCopy" data-pilot-export>/);
 assert.match(en,/Version: 0\.7\.0/);
});

test('consent can be withdrawn and diagnostics are separately reversible',()=>{
 let d=fill({consent:true,includeContext:true,note:'ok'});
 assert.match(createPilotReport(d,context),/Версия/);
 d=updatePilotFeedback(d,'includeContext',false);
 assert.doesNotMatch(createPilotReport(d,context),/Версия/);
 d=updatePilotFeedback(d,'consent',false);
 assert.equal(createPilotReport(d,context),null);
});

test('current pilot surfaces can be reported in both locales without collecting account data',()=>{
 const marketContext={...context,view:'market',storageAvailable:undefined,accountId:'private-account',accessToken:'private-token'};
 assert.equal(pilotDiagnostics(marketContext).view,'market');
 assert.equal(Object.hasOwn(pilotDiagnostics(marketContext),'storageAvailable'),false);
 for(const [locale,expected] of [['ru',['Рынок и мини-игры','Мой проект и артефакты','Вход в аккаунт']],['en',['Market and mini-games','My project and artifacts','Account sign-in']]]){
  const c={...marketContext,locale};
  for(const [i,blocker] of ['market','project','account'].entries()){
   const draft=fill({blocker,consent:true,includeContext:true});
   const report=createPilotReport(draft,c);
   assert.ok(report.includes(expected[i]));assert.match(report,/market/);
   assert.doesNotMatch(report,/private-account|private-token|SECRET|secret@example/);
   assert.ok(renderPilotFeedback({locale,draft,context:c}).includes('value="'+blocker+'" selected'));
  }
  const withoutContext=createPilotReport(fill({blocker:'account',consent:true}),c);
  assert.ok(!withoutContext.includes('market')&&!withoutContext.includes('0.7.0'));
 }
});
