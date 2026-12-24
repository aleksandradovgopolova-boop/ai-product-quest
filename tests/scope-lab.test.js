import {test} from 'node:test';
import assert from 'node:assert/strict';
import {evaluateScope,renderScopeLab,SCOPE_CHOICES} from '../dist/scope-lab.js';

test('scope exercise is a three-choice original scenario with one smallest useful scope',()=>{
 assert.equal(SCOPE_CHOICES.length,3);
 const results=SCOPE_CHOICES.map(evaluateScope);
 assert.equal(results.filter(r=>r.appropriate).length,1);
 assert.equal(evaluateScope('preview').appropriate,true);
 assert.equal(evaluateScope('rebuild').appropriate,false);
 assert.equal(evaluateScope('copy').appropriate,false);
 assert.equal(new Set(results.map(r=>r.zoe.ru)).size,3);
 assert.equal(new Set(results.map(r=>r.zero.en)).size,3);
 assert.match(evaluateScope('preview').zoe.en,/don’t promise a conversion lift upfront/);
});
test('scope choices and feedback have fully localized labels and actionable state',()=>{
 for(const locale of ['ru','en']){
  const before=renderScopeLab({locale});
  assert.equal([...before.matchAll(/data-action="scopePick"/g)].length,3);
  assert.doesNotMatch(before,/class="feedback/);
  for(const choice of SCOPE_CHOICES){
   const after=renderScopeLab({locale,choice});
   assert.equal([...after.matchAll(/aria-pressed="true"/g)].length,1);
   assert.match(after,/role="status" aria-live="polite"/);
   assert.match(after,/data-action="scopeReset"/);
   assert.match(after,locale==='ru'?/>Зои<\//:/>Zoe<\//);
   assert.equal(after,renderScopeLab({locale,choice}));
  }
 }
 assert.notEqual(renderScopeLab({locale:'ru'}),renderScopeLab({locale:'en'}));
});
test('scope exercises ignore unknown or malicious values and reset cleanly',()=>{
 const fresh=renderScopeLab();
 for(const choice of [undefined,null,'__proto__','constructor','<img src=x onerror=alert(1)>',{},0]){
  assert.equal(evaluateScope(choice),null);
  assert.equal(renderScopeLab({choice}),fresh);
 }
 assert.equal(renderScopeLab({locale:'<script>'}),fresh);
});
