import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ideaPose,mountDuetActing} from '../dist/duet-acting.js';
import {initialDuet,advanceDuet,renderDuet} from '../dist/duet.js';
test('shared reaction timeline leads with gesture, follows with laugh and settles',()=>{
 assert.deepEqual([0,.09,.55,.66,.8,.84,1].map(ideaPose),['idle','gesture','gesture','laugh','laugh','gesture','gesture']);
});
test('duo beat is bilingual and always retains both actor fallbacks',()=>{
 const state=advanceDuet(initialDuet(),'idea');
 for(const locale of ['ru','en']){
  const html=renderDuet({locale,sceneState:state});
  assert.match(html,/duet-beat-idea/);assert.match(html,/idea-zero-rig/);
  assert.match(html,/duet-actor zoe-actor/);assert.match(html,/duet-actor zero-actor/);
  assert.match(html,/aria-live="polite"/);
 }
 assert.equal(typeof mountDuetActing(null),'function');
});

test('optional acting loader preserves fallback, cancels detached callbacks and never loads Zoe by default',()=>{
 const oldImage=globalThis.Image,oldMatch=globalThis.matchMedia;
 const images=[],listeners=new Set(),calls=[];
 class FakeImage{constructor(){images.push(this);this.width=720;this.height=720}set src(value){this.url=value}}
 const fakeMedia={matches:false,addEventListener:(_,f)=>listeners.add(f),removeEventListener:(_,f)=>listeners.delete(f)};
 globalThis.Image=FakeImage;globalThis.matchMedia=()=>fakeMedia;
 const ctx={};for(const method of ['save','restore','setTransform','clearRect','translate','rotate','scale','drawImage','beginPath','moveTo','quadraticCurveTo','lineTo','closePath','fill'])ctx[method]=()=>calls.push(method);
 const canvas={width:720,height:700,isConnected:true,getContext:()=>ctx};
 const stage={dataset:{},isConnected:true,querySelector:s=>s==='.idea-zero-rig'?canvas:null};
 try{
  const cleanup=mountDuetActing(stage,{reducedMotion:true});
  assert.deepEqual(images.map(x=>x.url),['assets/zero-rig.webp']);assert.equal(stage.dataset.zeroActingReady,undefined);
  images[0].onload();assert.equal(stage.dataset.zeroActingReady,'true');assert.equal(stage.dataset.ideaPose,'laugh');assert.ok(calls.includes('drawImage'));
  const oldCallback=images[0].onload;cleanup();const count=calls.length;oldCallback();assert.equal(calls.length,count);assert.equal(listeners.size,0);
  delete stage.dataset.zeroActingReady;
  const second=mountDuetActing(stage,{reducedMotion:true});images[1].onerror();assert.equal(stage.dataset.zeroActingReady,'false');second();
 }finally{globalThis.Image=oldImage;globalThis.matchMedia=oldMatch}
});
