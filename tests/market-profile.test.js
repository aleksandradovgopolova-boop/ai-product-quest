import test from 'node:test';
import assert from 'node:assert/strict';
import {MARKET_PROFILE_ID,marketProfile,marketProfilePrompt,marketProfileTemplate,renderMarketProfileCard} from '../dist/market-profile.js';

test('market artifact identity and editable scaffold are bilingual and state no invented facts',()=>{
 assert.equal(marketProfile.id,MARKET_PROFILE_ID);
 assert.equal(MARKET_PROFILE_ID,'market.profile');
 assert.notEqual(marketProfile.ru.card,marketProfile.en.card);
 for(const locale of ['ru','en']){
  const template=marketProfileTemplate(locale);
  assert.ok(template.includes('B2C / B2B / B2G'));
  assert.equal(template.split('\n').length,7);
  assert.ok(template.split('\n').every(line=>line.endsWith(':')));
  assert.ok(marketProfilePrompt[locale].endsWith('?'));
  assert.ok(marketProfile[locale].card);
 }
 assert.match(marketProfileTemplate('ru'),/Что уже подтверждено.*\nКак проверю/);
 assert.match(marketProfileTemplate('en'),/Existing evidence.*\nHow I will test/);
});

test('optional market artifact is accessible in either locale, with a single project editor action',()=>{
 for(const locale of ['ru','en']){
  const markup=renderMarketProfileCard({p:{v:1,name:'',notes:{}},locale});
  assert.ok(markup.includes(marketProfile[locale].card));
  assert.equal((markup.match(/data-action=/g)||[]).length,1);
  assert.match(markup,/data-action="projectEdit" data-value="market.profile"/);
  assert.doesNotMatch(markup,/disabled|locked|XP/);
  assert.match(markup,locale==='ru'?/Черновик по желанию/:/Optional draft/);
 }
});

test('saved profile uses unverified label and safely bounded text preview without mutating notes',()=>{
 const raw='</p><script>alert(1)</script> & "q" '+ '🧪'.repeat(180);
 const p={v:1,name:'',notes:{[MARKET_PROFILE_ID]:raw}},before=JSON.stringify(p);
 for(const locale of ['ru','en']){
  const markup=renderMarketProfileCard({p,locale});
  assert.match(markup,/&lt;\/p&gt;&lt;script&gt;alert\(1\)&lt;\/script&gt; &amp; &quot;q&quot;/);
  assert.doesNotMatch(markup,/<script>/);
  assert.match(markup,locale==='ru'?/не проверено/:/unverified/);
  assert.match(markup,/…/);
  assert.ok(!markup.includes('🧪'.repeat(180)));
  assert.ok(!markup.includes('\uFFFD'));
 }
 assert.equal(JSON.stringify(p),before);
});

test('inherited and blank profile values do not masquerade as saved data',()=>{
 for(const notes of [Object.create({[MARKET_PROFILE_ID]:'inherited'}),{[MARKET_PROFILE_ID]:'  '},{[MARKET_PROFILE_ID]:42},null]){
  const markup=renderMarketProfileCard({p:{notes},locale:'en'});
  assert.match(markup,/Optional draft/);
  assert.doesNotMatch(markup,/unverified|inherited/);
 }
});
