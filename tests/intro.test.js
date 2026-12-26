import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {renderIntroVisual,createIntroAssetLoader,createIntroVisualMount} from '../dist/intro.js';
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
test('intro normalizes unsafe and fractional beats without rendering undefined visual states',()=>{
 for(const [step,expected] of [[1.7,1],[-3,0],[7,4],[Infinity,0],[NaN,0],['3',0],[{},0],[null,0]]) {
  assert.match(renderIntroVisual({step}),new RegExp('data-intro-step="'+expected+'"'));
 }
});
test('motion uses multiple discrete atlas poses and preserves reduced-motion modes',()=>{
 const intro=readFileSync(new URL('../dist/intro.css',import.meta.url),'utf8');
 const duet=readFileSync(new URL('../dist/duet.css',import.meta.url),'utf8');
 assert.match(intro,/intro-zoe-opening-poses[\s\S]*?33\.333333% 100%[\s\S]*?100% 100%/);
 assert.match(duet,/@keyframes duet-wave-frames[\s\S]*?33\.333333% 100%[\s\S]*?100% 100%/);
 assert.match(intro,/prefers-reduced-motion:reduce/);
 assert.match(duet,/prefers-reduced-motion:reduce/);
});

test('intro decode shares in-flight work, retries a failed attempt, and caches a successful attempt',async()=>{
 const paths=[];let fail=true;
 const loader=createIntroAssetLoader(src=>{paths.push(src);if(fail&&src.endsWith('zero-walk.webp'))throw Error('transient decode failure');return Promise.resolve()});
 const first=loader.warm();assert.equal(loader.warm(),first);
 assert.equal(await first,false);assert.equal(loader.ready,false);
 fail=false;const second=loader.warm();assert.notEqual(second,first);assert.equal(loader.warm(),second);
 assert.equal(await second,true);assert.equal(loader.ready,true);assert.equal(loader.warm(),second);
 assert.deepEqual(paths,['assets/intro-room.webp','assets/zoe-walk.webp','assets/zero-walk.webp','assets/intro-room.webp','assets/zoe-walk.webp','assets/zero-walk.webp']);
});

test('a reconnect before pending decode rejection is consumed once for the current online intro',async()=>{
 for(const outcome of ['success','retry-fails','offline','replaced']){
  const paths=[];let rejectFirst,rejectRetry,online=true;
  const firstDecode=new Promise((_,reject)=>{rejectFirst=reject});
  const retryDecode=outcome==='retry-fails'?new Promise((_,reject)=>{rejectRetry=reject}):null;
  const loader=createIntroAssetLoader(src=>{
   paths.push(src);
   if(paths.length===3)return firstDecode;
   if(paths.length===6&&retryDecode)return retryDecode;
   return Promise.resolve();
  });
  const original={isConnected:true,dataset:{}};
  let stage=original;
  const visual=createIntroVisualMount({loader,getStage:()=>stage,isOnline:()=>online});
  const initial=visual.mount();
  await Promise.resolve();
  assert.equal(paths.length,3);
  assert.equal(original.dataset.introReady,'false');
  visual.reconnect();visual.reconnect();visual.mount();
  assert.equal(paths.length,3);
  if(outcome==='offline')online=false;
  if(outcome==='replaced')stage={isConnected:true,dataset:{}};
  rejectFirst(Error('transient decode failure'));
  if(outcome==='retry-fails'){
   // Let the first rejection settle and the deferred attempt start.
   await new Promise(resolve=>setImmediate(resolve));
   assert.equal(paths.length,6);
   visual.reconnect();
   rejectRetry(Error('retry failed'));
  }
  assert.equal(await initial,outcome==='success');
  assert.equal(paths.length,['success','retry-fails'].includes(outcome)?6:3);
  assert.equal(original.dataset.introReady,outcome==='success'?'true':outcome==='replaced'?'false':'failed');
  if(outcome==='replaced')assert.equal(stage.dataset.introReady,undefined);
 }
});
