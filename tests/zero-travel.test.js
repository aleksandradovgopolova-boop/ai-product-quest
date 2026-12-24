import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ZERO_RIG} from '../dist/zero-rig.js';
import {ZERO_TRAVEL_CLIP as clip,ZERO_TRAVEL_DISTANCE as distance} from '../dist/zero-travel.js';
import {samplePose,worldJoints,validateClip,endpoint} from '../dist/rig-engine.js';

const eps=1e-7;
const rest=worldJoints(ZERO_RIG);
const sample=(t,reducedMotion=false)=>worldJoints(ZERO_RIG,samplePose(ZERO_RIG,clip,t*clip.durationMs,{reducedMotion}));
const close=(a,b,label)=>assert.ok(Math.abs(a-b)<eps,`${label}: ${a} vs ${b}`);
const cornerPoints=(j,w)=>{
 const {dx,dy,dw,dh}=j.part;
 return [[dx,dy],[dx+dw,dy],[dx,dy+dh],[dx+dw,dy+dh]].map(([x,y])=>endpoint(w[j.id],x,y));
};
const footBottom=(w,side)=>Math.max(...cornerPoints(ZERO_RIG.joints.find(j=>j.id===side+'Foot'),w).map(p=>p.y));
const floor=footBottom(rest,'left');

test('short world-space approach and return moves both soles to a second location in four grounded steps',()=>{
 assert.ok(validateClip(ZERO_RIG,clip));
 assert.ok(distance>=32&&distance<=40);
 assert.equal(clip.durationMs,2720);
 const support=['right','left','left','right'];
 const footprint=[0,-distance,-distance,0];
 for(let i=0;i<=1000;i++){
  const t=i/1000,w=sample(t),phase=Math.min(3,Math.floor(t*4)),side=support[phase],foot=side+'Foot';
  const supportFoot=w[foot],fixed=rest[foot].x+footprint[phase];
  close(supportFoot.x,fixed,`stance x @ ${t}`);
  close(supportFoot.y,rest[foot].y,`stance y @ ${t}`);
  close(supportFoot.angle,0,`stance angle @ ${t}`);
  assert.ok(['left','right'].every(s=>footBottom(w,s)<=floor+eps),`floor penetration at ${t}`);
  close(footBottom(w,side),floor,`floor contact @ ${t}`);
  // Each swing foot must be completely stationary while touching the carpet.
  const next=sample(Math.min(1,t+.0005));
  for(const s of ['left','right'])if(Math.abs(footBottom(w,s)-floor)<eps&&Math.abs(footBottom(next,s)-floor)<eps){
   close(w[s+'Foot'].x,next[s+'Foot'].x,`ground slide: ${s} @ ${t}`);
  }
 }
 for(const i of [0,1,2,3]){
  const t=(i+.56)/4,side=support[i]==='left'?'right':'left',w=sample(t);
  assert.ok(floor-footBottom(w,side)>=18,`step ${i} visibly lifts`);
 }
 const destination=sample(.5);
 close(destination.root.x,rest.root.x-distance,'root travels to destination');
 for(const side of ['left','right']){
  close(destination[side+'Foot'].x,rest[side+'Foot'].x-distance,'both boot anchors travel');
  close(footBottom(destination,side),floor,'destination boot grounded');
 }
 assert.deepEqual(sample(0),rest);
 assert.deepEqual(sample(1),rest);
});

test('travel holds bone length, leaves clearance around all atlas quads and avoids crossing feet',()=>{
 for(let i=0;i<=400;i++){
  const t=i/400,w=sample(t);
  assert.ok(w.leftFoot.x+45<w.rightFoot.x,`feet cross at ${t}`);
  for(const side of ['left','right']){
   const hip=w[side+'Hip'],foot=w[side+'Foot'];
   close(Math.hypot(foot.x-hip.x,foot.y-hip.y),14,'leg bone length');
  }
  for(const j of ZERO_RIG.joints.filter(j=>j.part))for(const p of cornerPoints(j,w)){
   assert.ok(p.x>=2&&p.x<=ZERO_RIG.width-2&&p.y>=2&&p.y<=ZERO_RIG.height-2,`cropped ${j.id} @ ${t}`);
  }
 }
});

test('reduced motion and the full clip settle in exactly the original grounded pose',()=>{
 for(const t of [0,.12,.5,.86,1])assert.deepEqual(sample(t,true),rest);
 const a=sample(.14),b=sample(.51);
 assert.notEqual(a.root.x,b.root.x);
 assert.deepEqual(sample(1),sample(0));
});
