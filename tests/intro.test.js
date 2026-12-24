import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {renderIntroVisual} from '../dist/intro.js';
import {dialogueKey} from '../dist/dialogue.js';
const event=(key,extra={})=>({key,...extra});
test('dialogue keyboard mappings respect focused controls and key repeats',()=>{
 assert.equal(dialogueKey(event('Enter')),'next');assert.equal(dialogueKey(event(' ')),'next');assert.equal(dialogueKey(event('ArrowRight')),'next');assert.equal(dialogueKey(event('ArrowLeft')),'back');
 assert.equal(dialogueKey(event('Enter',{repeat:true})),null);assert.equal(dialogueKey(event('Enter',{ctrlKey:true})),null);
 assert.equal(dialogueKey(event(' ',{target:{closest:()=>({matches:()=>false})}})),null);
});
test('intro has two independent moving actors and deterministic animation modes',()=>{
 const html=renderIntroVisual({step:0});assert.match(html,/intro-zoe/);assert.match(html,/intro-zero/);assert.match(html,/data-intro-play="true"/);
 assert.match(renderIntroVisual({step:0,reducedMotion:true}),/data-intro-play="false"/);
 assert.match(renderIntroVisual({step:0,playOpening:false}),/data-intro-play="false"/);
 const css=readFileSync(new URL('../dist/intro.css',import.meta.url),'utf8');assert.match(css,/intro-zoe-opening-poses/);assert.match(css,/intro-zero-photobomb/);
});
test('cover and intro media meet release byte budgets',()=>{
 const size=name=>statSync(new URL('../dist/assets/'+name,import.meta.url)).size;
 assert.ok(size('cover.webp')<350_000);
 assert.ok(['intro-room.webp','zoe-walk.webp','zero-walk.webp'].reduce((n,f)=>n+size(f),0)<800_000);
});
