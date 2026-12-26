import {renderSeasonFinale} from '../dist/season-finale.js';
import {missions} from '../dist/missions.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {chapters} from '../dist/chapters.js';
import {chapterTransitions,chapterHighFives,chapterTransition,renderChapterTransition} from '../dist/chapter-transition.js';

test('every implemented chapter has an ordered story handoff, with no future chapter beyond launch',()=>{
 assert.deepEqual(Object.keys(chapterTransitions),chapters.map(c=>c.id));
 chapters.forEach((c,i)=>assert.equal(chapterTransition(c.id).nextChapter,chapters[i+1]?.id??null));
 for(const id of ['hub','pier','toString','__proto__',null,undefined])assert.equal(chapterTransition(id),null);
});

test('every handoff has original localized title and one line per character, without progress mutation',()=>{
 for(const chapter of chapters){
  const data=chapterTransition(chapter.id);
  for(const field of ['title','zoe','zero']){
   assert.ok(data[field].ru.trim()&&data[field].en.trim());
   assert.match(data[field].ru,/[А-Яа-яЁё]/);
   assert.match(data[field].en,/[A-Za-z]/);
  }
  assert.ok(Object.isFrozen(data));
  assert.equal(Object.hasOwn(data,'xp'),false);
 }
});

test('handoff renders one immediate, non-gated continue action with localized character names',()=>{
 for(const chapter of chapters)for(const locale of ['ru','en']){
  const html=renderChapterTransition({chapterId:chapter.id,locale});
  assert.match(html,/aria-labelledby="chapter-transition-title"/);
  assert.equal((html.match(/data-action="chapterContinue"/g)||[]).length,1);
  assert.equal((html.match(/class="chapter-transition-line /g)||[]).length,2);
  assert.doesNotMatch(html,/\bdisabled\b|localStorage|setTimeout|\bXP\b/);
  assert.match(html,locale==='ru'?/<b>Зои<\/b>.*<span>/s:/<b>Zoe<\/b>.*<span>/s);
  assert.match(html,locale==='ru'?/<b>Зеро<\/b>.*<span>/s:/<b>Zero<\/b>.*<span>/s);
  if(chapter.id==='launch')assert.ok(html.includes(locale==='ru'?'Финал':'Finale'));
 }
 assert.equal(renderChapterTransition({chapterId:'hub',locale:'ru'}),'');
 const ids=missions.map(m=>m.id),project={notes:{[ids[0]]:'Draft','market.profile':'Optional','archived.id':'Old'}};
 assert.equal(renderSeasonFinale({missions,state:{completedIds:ids.slice(1)},project}),'');
 for(const locale of ['ru','en']){
  const finale=renderSeasonFinale({missions,state:{completedIds:ids,masteredIds:[ids[0],ids[1],ids[1],'retired.id']},project,locale});
  assert.match(finale,/data-action="finaleProject"/);assert.match(finale,/<strong>1\/18<\/strong>/);
  assert.match(finale,/<strong>18\/18<\/strong>/);assert.match(finale,/<strong>2\/18<\/strong>/);assert.match(finale,/data-action="practice"/);
  const allRecalled=renderSeasonFinale({missions,state:{completedIds:ids,masteredIds:ids},project,locale});assert.doesNotMatch(allRecalled,/data-action="practice"/);assert.doesNotMatch(finale,/XP/);
 }
});


test('optional high-five is a distinct localized joint celebration for every completed chapter',()=>{
 assert.deepEqual(Object.keys(chapterHighFives),chapters.map(c=>c.id));
 assert.ok(Object.isFrozen(chapterHighFives));
 for(const chapter of chapters){
  const bonus=chapterHighFives[chapter.id];
  assert.ok(Object.isFrozen(bonus));
  for(const locale of ['ru','en']){
   const initial=renderChapterTransition({chapterId:chapter.id,locale});
   const celebrated=renderChapterTransition({chapterId:chapter.id,locale,celebrated:true});
   for(const actor of ['zoe','zero']){
    assert.notEqual(bonus[actor][locale],chapterTransition(chapter.id)[actor][locale]);
    assert.match(bonus[actor][locale],locale==='ru'?/[А-Яа-яЁё]/:/[A-Za-z]/);
    assert.ok(Object.isFrozen(bonus[actor]));
   }
   assert.equal((initial.match(/data-action="chapterCelebrate"/g)||[]).length,1);
   assert.match(initial,locale==='ru'?/Дай пять!<\/button>/:/High five!<\/button>/);
   assert.doesNotMatch(celebrated,/data-action="chapterCelebrate"/);
   assert.match(celebrated,/tabindex="-1" data-chapter-highfive-result role="group"/);
   assert.equal((celebrated.match(/class="chapter-transition-line /g)||[]).length,2);
   for(const html of [initial,celebrated]){
    assert.equal((html.match(/data-action="chapterContinue"/g)||[]).length,1);
    assert.doesNotMatch(html,/\bdisabled\b|localStorage|setTimeout|\bXP\b/);
   }
   // No hidden module state: re-rendering an uncelebrated visit offers the same action.
   assert.equal(renderChapterTransition({chapterId:chapter.id,locale}),initial);
  }
 }
 assert.equal(renderChapterTransition({chapterId:'__proto__',celebrated:true}),'');
});
