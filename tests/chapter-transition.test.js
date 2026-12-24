import test from 'node:test';
import assert from 'node:assert/strict';
import {chapters} from '../dist/chapters.js';
import {chapterTransitions,chapterTransition,renderChapterTransition} from '../dist/chapter-transition.js';

test('every implemented chapter has an ordered story handoff, with no future chapter beyond quality',()=>{
 assert.deepEqual(Object.keys(chapterTransitions),chapters.map(c=>c.id));
 chapters.forEach((c,i)=>assert.equal(chapterTransition(c.id).nextChapter,chapters[i+1]?.id??null));
 for(const id of ['hub','production','pier','toString','__proto__',null,undefined])assert.equal(chapterTransition(id),null);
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
  if(chapter.id==='quality')assert.ok(html.includes(locale==='ru'?'На карту':'Back to map'));
 }
 assert.equal(renderChapterTransition({chapterId:'production',locale:'ru'}),'');
});
