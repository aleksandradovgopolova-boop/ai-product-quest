import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderGearReaction} from '../dist/character-actions.js';

test('reaction appears for every individual gadget, never on the overview or unrelated view',()=>{
 for(const view of ['ring','glasses','headphones']){
  assert.match(renderGearReaction({view,locale:'ru'}),/class="gear-reaction"/);
  assert.match(renderGearReaction({view,locale:'en'}),/aria-live="polite"/);
 }
 for(const view of ['overview','mission','constructor','__proto__',undefined])assert.equal(renderGearReaction({view}), '');
});

test('all authored role and layer reactions are distinct, localized and deterministic',()=>{
 for(const locale of ['ru','en']){
  const roles=['researcher','engineer','critic'].map(role=>renderGearReaction({view:'ring',locale,role}));
  const layers=['observation','assumption','check'].map(layer=>renderGearReaction({view:'glasses',locale,layer}));
  assert.equal(new Set(roles).size,3);
  assert.equal(new Set(layers).size,3);
  assert.match(roles[0],locale==='ru'?/>Зои<\//:/>Zoe<\//);
  assert.match(roles[2],locale==='ru'?/>Зеро<\//:/>Zero<\//);
  assert.match(layers[0],/assets\/zero-body.webp/);
  assert.match(layers[0],/zero-eye left/);
  assert.match(layers[0],/data-face="calm"/);
  assert.equal(roles[2],renderGearReaction({view:'ring',locale,role:'critic'}));
 }
 assert.notEqual(renderGearReaction({view:'headphones',locale:'ru'}),renderGearReaction({view:'headphones',locale:'en'}));
});

test('unknown user input cannot enter the HTML and defaults are intact',()=>{
 const bad='\"><img src=x onerror=alert(1)>';
 assert.equal(renderGearReaction({view:'ring',locale:'en',role:bad}),renderGearReaction({view:'ring',locale:'en'}));
 assert.equal(renderGearReaction({view:'glasses',locale:'ru',layer:bad}),renderGearReaction({view:'glasses',locale:'ru'}));
 assert.equal(renderGearReaction({view:'headphones',locale:bad}),renderGearReaction({view:'headphones',locale:'ru'}));
});
