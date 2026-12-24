import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DUET_DEBUG_BEAT,DUET_DEBUG_LABEL,ZERO_DEBUG_CLIP,debugFace,debugPose,debugSpeaker,mountDuetActing} from '../dist/duet-acting.js';
import {ZERO_RIG} from '../dist/zero-rig.js';
import {samplePose,worldJoints,validateClip,endpoint} from '../dist/rig-engine.js';

test('Plan B copy and stage cues are bilingual, deliberate, and finish without gating the player',()=>{
 for(const lang of ['ru','en'])for(const text of [DUET_DEBUG_LABEL[lang],DUET_DEBUG_BEAT.title[lang],DUET_DEBUG_BEAT.zoe[lang],DUET_DEBUG_BEAT.zero[lang]])assert.ok(typeof text==='string'&&text.length>0);
 assert.deepEqual([0,.16,.57,.58,.74,.89,1].map(debugPose),['idle','gesture','gesture','idle','laugh','idle','idle']);
 assert.deepEqual([0,.16,.57,.58,.94,1].map(debugSpeaker),['none','zoe','zoe','zero','none','none']);
 assert.equal(debugPose(ZERO_DEBUG_CLIP.reducedAt),'laugh');
 assert.match(DUET_DEBUG_BEAT.zoe.ru,/одну гипотезу/);assert.match(DUET_DEBUG_BEAT.zoe.en,/one assumption/);
});
test('Plan B clip keeps both soles at rest, fits canvas, and returns exactly to neutral',()=>{
 const c=ZERO_DEBUG_CLIP,rest=worldJoints(ZERO_RIG);
 assert.equal(validateClip(ZERO_RIG,c),true);
 for(let i=0;i<=180;i++){
  const t=c.durationMs*i/180,pose=samplePose(ZERO_RIG,c,t),world=worldJoints(ZERO_RIG,pose);
  for(const foot of ['leftFoot','rightFoot'])assert.deepEqual(world[foot],rest[foot]);
  for(const j of ZERO_RIG.joints){
   if(!j.part)continue;
   const {dx,dy,dw,dh}=j.part;
   for(const [x,y] of [[dx,dy],[dx+dw,dy],[dx,dy+dh],[dx+dw,dy+dh]]){
    const k=endpoint(world[j.id],x,y);assert.ok(k.x>=-1&&k.x<=ZERO_RIG.width+1&&k.y>=-1&&k.y<=ZERO_RIG.height+1,`${j.id} at t=${t}: ${JSON.stringify(k)}`);
   }
  }
 }
 assert.deepEqual(worldJoints(ZERO_RIG,samplePose(ZERO_RIG,c,c.durationMs)),rest);
 assert.deepEqual(samplePose(ZERO_RIG,c,0,{reducedMotion:true}),samplePose(ZERO_RIG,c,c.durationMs*c.reducedAt));
 const reduced=worldJoints(ZERO_RIG,samplePose(ZERO_RIG,c,0,{reducedMotion:true}));
 assert.deepEqual(reduced.leftFoot,rest.leftFoot);assert.deepEqual(reduced.rightFoot,rest.rightFoot);
});
test('Plan B facial transitions are smooth and all three shapes settle to neutral',()=>{
 const idle=debugFace(0);assert.deepEqual(debugFace(1),idle);
 assert.notDeepEqual(debugFace(.1),idle);assert.notDeepEqual(debugFace(.74),idle);
 assert.ok(debugFace(.74)[1][3]<debugFace(.74)[0][3]);
 for(let i=0;i<=1000;i++){
  const t=i/1000,a=debugFace(t).flat(),b=debugFace(Math.min(t+.000001,1)).flat();
  assert.ok(a.every((v,j)=>Number.isFinite(v)&&Math.abs(v-b[j])<.01));
 }
});
test('Plan B mounts the correct reduced pose without loading the QA-only Zoe candidate',()=>{
 const oldImage=globalThis.Image,oldMatch=globalThis.matchMedia;
 const images=[],listeners=new Set();
 class FakeImage{constructor(){images.push(this);this.width=720;this.height=720}set src(value){this.url=value}}
 globalThis.Image=FakeImage;globalThis.matchMedia=()=>({matches:false,addEventListener:(_,f)=>listeners.add(f),removeEventListener:(_,f)=>listeners.delete(f)});
 const ctx={};for(const method of ['save','restore','setTransform','clearRect','translate','rotate','scale','drawImage','beginPath','moveTo','quadraticCurveTo','lineTo','closePath','fill'])ctx[method]=()=>{};
 const canvas={width:720,height:700,isConnected:true,getContext:()=>ctx};
 const stage={dataset:{beat:'debug'},isConnected:true,querySelector:()=>canvas};
 try{
  const cleanup=mountDuetActing(stage,{reducedMotion:true,candidate:{atlasSrc:'not-for-production.webp'}});
  assert.deepEqual(images.map(i=>i.url),['assets/zero-rig.webp']);
  images[0].onload();assert.equal(stage.dataset.zeroActingReady,'true');
  assert.equal(stage.dataset.ideaPose,'laugh');assert.equal(stage.dataset.duetSpeaker,'zero');
  cleanup();assert.equal(listeners.size,0);assert.equal(images[0].onload,null);
 }finally{globalThis.Image=oldImage;globalThis.matchMedia=oldMatch}
});
