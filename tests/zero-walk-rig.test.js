import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ZERO_RIG} from '../dist/zero-rig.js';
import {ZERO_WALK_CLIP,ZERO_WALK_TRAVEL} from '../dist/zero-walk-rig.js';
import {samplePose,worldJoints,validateClip,endpoint} from '../dist/rig-engine.js';

const rest=worldJoints(ZERO_RIG);
const sample=t=>worldJoints(ZERO_RIG,samplePose(ZERO_RIG,ZERO_WALK_CLIP,t*ZERO_WALK_CLIP.durationMs));
const same=(a,b)=>Object.keys(b).every(k=>Math.abs(a[k]-b[k])<1e-7);
const corners=(id,w)=>{
 const {dx,dy,dw,dh}=ZERO_RIG.joints.find(j=>j.id===id).part;
 return [[dx,dy],[dx+dw,dy],[dx,dy+dh],[dx+dw,dy+dh]].map(([x,y])=>endpoint(w[id],x,y));
};
const bottom=(id,w)=>Math.max(...corners(id,w).map(p=>p.y));
const floor=bottom('leftFoot',rest);

test('two finite in-place steps alternate stationary supports and never cross the ground plane',()=>{
 assert.ok(validateClip(ZERO_RIG,ZERO_WALK_CLIP));
 assert.equal(ZERO_WALK_TRAVEL,0);
 assert.equal(bottom('rightFoot',rest),floor);
 for(let i=0;i<=1000;i++){
  const t=i/1000,w=sample(t);
  const leftPlanted=!(t>.54&&t<.89),rightPlanted=!(t>.08&&t<.46);
  assert.ok(leftPlanted||rightPlanted);
  if(leftPlanted)assert.ok(same(w.leftFoot,rest.leftFoot),`left sole slides at ${t}`);
  if(rightPlanted)assert.ok(same(w.rightFoot,rest.rightFoot),`right sole slides at ${t}`);
  for(const foot of ['leftFoot','rightFoot']){
   const y=bottom(foot,w);
   assert.ok(y<=floor+1e-7,`${foot} sinks through floor at ${t}: ${y}`);
   assert.ok(Number.isFinite(y));
  }
 }
 // Clearly distinguish the swing from the stance in both passing poses.
 assert.ok(floor-bottom('rightFoot',sample(.28))>=15);
 assert.ok(floor-bottom('leftFoot',sample(.72))>=15);
 assert.deepEqual(sample(0),rest);
 assert.deepEqual(sample(1),rest);
});

test('walk keeps all parts inside canvas with modest hip/ankle travel and opposing arm gestures',()=>{
 for(let i=0;i<=140;i++){
  const t=i/140,w=sample(t);
  for(const j of ZERO_RIG.joints){
   assert.ok(Object.values(w[j.id]).every(Number.isFinite),j.id);
   if(!j.part)continue;
   for(const p of corners(j.id,w))assert.ok(p.x>=0&&p.x<=ZERO_RIG.width&&p.y>=0&&p.y<=ZERO_RIG.height,`${j.id} clips at ${t}: ${JSON.stringify(p)}`);
  }
  for(const side of ['left','right']){
   // Fixed hip-to-boot distance: this one-segment leg cannot stretch.
   const hip=w[side+'Hip'],foot=w[side+'Foot'];
   assert.ok(Math.abs(Math.hypot(foot.x-hip.x,foot.y-hip.y)-14)<1e-7);
  }
 }
 const a=sample(.28),b=sample(.72);
 // Body weight over alternating stance; each pair mirrors the previous one.
 assert.ok(a.root.x<rest.root.x&&b.root.x>rest.root.x);
 assert.ok(a.leftShoulder.angle>rest.leftShoulder.angle&&b.rightShoulder.angle<rest.rightShoulder.angle);
 assert.ok(a.leftElbow.angle<rest.leftElbow.angle&&b.rightElbow.angle>rest.rightElbow.angle);
 assert.notEqual(sample(.39).antenna.angle,sample(.28).antenna.angle);
});

test('reduced motion is an exact grounded standing pose at every time',()=>{
 for(const t of [0,250,725,1449,1450])assert.deepEqual(worldJoints(ZERO_RIG,samplePose(ZERO_RIG,ZERO_WALK_CLIP,t,{reducedMotion:true})),rest);
});
