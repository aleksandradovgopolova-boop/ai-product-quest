import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gameHud,gameDock,gamePreferences} from '../dist/game-shell.js';
test('sound and locale are not global HUD actions; gear is everywhere',()=>{
 for(const view of ['cover','prologue','world','mission','receipt','project']){
  const markup=gameHud({locale:'ru',view,title:'Buildworld',xp:120,context:'Карта'});
  assert.match(markup,/data-action="settings"/);
  assert.doesNotMatch(markup,/data-action="(sound|locale)"/);
 }
});
test('dock is game-only and all tabs are localized',()=>{
 assert.equal(gameDock({locale:'en',view:'cover'}),'');
 assert.equal(gameDock({locale:'ru',view:'prologue'}),'');
 for(const [locale,label] of [['ru','Карта'],['en','Map']]){
  const markup=gameDock({locale,view:'mission'});
  assert.match(markup,new RegExp(label));
  assert.equal((markup.match(/aria-current="page"/g)||[]).length,1);
 }
});
test('muted master never erases channel settings; settings show locale',()=>{
 const markup=gamePreferences({locale:'en',sound:false,music:true,effects:false,nomotion:true});
 assert.match(markup,/data-action="sound" aria-pressed="false"/);
 assert.match(markup,/data-action="soundMusic" aria-pressed="true"/);
 assert.match(markup,/data-action="soundEffects" aria-pressed="false"/);
 assert.match(markup,/data-value="en" aria-pressed="true"/);
});
