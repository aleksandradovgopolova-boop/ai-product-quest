import test from 'node:test';
import assert from 'node:assert/strict';
import {validateRig,validateClip,samplePose,worldJoints,endpoint,solveTwoBoneIK,drawRig,playRig} from '../dist/rig-engine.js';

const rig={width:100,height:100,joints:[
  {id:'body',parent:null,x:40,y:50,part:{sx:0,sy:0,sw:20,sh:20,dx:-10,dy:-10,dw:20,dh:20},z:2},
  {id:'shoulder',parent:'body',x:10,y:0,min:-90,max:90,part:{sx:20,sy:0,sw:10,sh:5,dx:0,dy:-2,dw:10,dh:5},z:1},
  {id:'elbow',parent:'shoulder',x:10,y:0,part:{sx:30,sy:0,sw:10,sh:5,dx:0,dy:-2,dw:10,dh:5},z:3},
  {id:'hand',parent:'elbow',x:10,y:0}
]};
const clip={durationMs:1000,reducedAt:.75,frames:[
  {at:0,joints:{body:{y:0},shoulder:{angle:0}}},
  {at:.25,joints:{elbow:{angle:40}}},
  {at:.5,joints:{body:{y:8},shoulder:{angle:160}}},
  {at:.75,joints:{elbow:{angle:0}}},
  {at:1,joints:{body:{y:0},shoulder:{angle:0}}}
]};
const near=(actual,expected,e=1e-7)=>assert.ok(Math.abs(actual-expected)<e,`${actual} ~= ${expected}`);

test('validated hierarchy rejects duplicate, unknown and out-of-order parents or invalid atlas rectangles',()=>{
  assert.equal(validateRig(rig),true);
  assert.throws(()=>validateRig({...rig,joints:[...rig.joints,{...rig.joints[0]}]}));
  assert.throws(()=>validateRig({...rig,joints:[{...rig.joints[0],parent:'hand'},...rig.joints.slice(1)]}));
  assert.throws(()=>validateRig({...rig,joints:[{...rig.joints[0],part:{...rig.joints[0].part,sw:0}},...rig.joints.slice(1)]}));
  assert.throws(()=>validateRig({...rig,joints:[...rig.joints,{id:'root2',x:0,y:0,parent:null}]}));
});
test('sparse tracks interpolate independently, clamp authored limits, reduced motion is deterministic',()=>{
  assert.equal(validateClip(rig,clip),true);
  assert.equal(samplePose(rig,clip,250).body.y,4);
  assert.equal(samplePose(rig,clip,250).shoulder.angle,80);
  assert.equal(samplePose(rig,clip,500).shoulder.angle,90);
  assert.equal(samplePose(rig,clip,500).elbow.angle,20);
  assert.deepEqual(samplePose(rig,clip,100,{reducedMotion:true}),samplePose(rig,clip,750));
  assert.equal(samplePose(rig,clip,99999).body.y,0);
  assert.equal(samplePose(rig,clip,-1).shoulder.angle,0);
});
test('clip validation prevents unknown joints, unsafe duplicate frames, unbounded motion and NaN; invalid clips show rest',()=>{
  for(const bad of [null,{...clip,durationMs:NaN},{...clip,durationMs:-1},{...clip,frames:[{at:0,joints:{missing:{angle:1}}}]},{...clip,frames:[clip.frames[0],clip.frames[0]]},{...clip,frames:[{at:0,joints:{body:{x:Infinity}}}]}]){
    assert.equal(validateClip(rig,bad),false);
    assert.deepEqual(samplePose(rig,bad,100).body,{x:0,y:0,angle:0});
  }
});
test('forward kinematics rotates child offsets and preserves bone lengths',()=>{
  const p={body:{angle:90},shoulder:{angle:-90},elbow:{angle:90}};
  const w=worldJoints(rig,p);
  near(w.shoulder.x,40);near(w.shoulder.y,60);
  near(w.elbow.x,50);near(w.elbow.y,60);
  near(w.hand.x,50);near(w.hand.y,70);
  near(Math.hypot(w.hand.x-w.elbow.x,w.hand.y-w.elbow.y),10);
  assert.deepEqual(endpoint(w.elbow,0,0),{x:w.elbow.x,y:w.elbow.y});
  near(endpoint(w.elbow,10,0).y,w.hand.y);
});
test('two-bone solver reaches target for either bend and clamps unreachable targets without stretching',()=>{
  for(const bend of [-1,1]){
    const result=solveTwoBoneIK({origin:{x:4,y:5},target:{x:11,y:13},first:9,second:5,bend});
    assert.equal(result.reachable,true);near(result.error,0);
    near(Math.hypot(result.hinge.x-4,result.hinge.y-5),9);
    near(Math.hypot(result.end.x-result.hinge.x,result.end.y-result.hinge.y),5);
  }
  for(const target of [{x:100,y:0},{x:0,y:0}]){
    const r=solveTwoBoneIK({target,first:8,second:3});assert.equal(r.reachable,false);
    near(Math.hypot(r.hinge.x,r.hinge.y),8);near(Math.hypot(r.end.x-r.hinge.x,r.end.y-r.hinge.y),3);
    assert.ok(r.error>0);
  }
  assert.equal(solveTwoBoneIK({target:{x:0,y:0},first:0,second:4}),null);
});
function fakeContext(){
  const calls=[];const ctx={calls};for(const name of ['save','restore','clearRect','translate','rotate','scale','drawImage','setTransform'])ctx[name]=(...args)=>calls.push([name,...args]);return ctx;
}
test('canvas draws separate atlas cuts in z order and protects transforms; draw hooks see joints',()=>{
  const ctx=fakeContext(),atlas={width:40,height:20};let extra;
  drawRig(ctx,atlas,rig,{}, {drawExtras:(_ctx,world)=>extra=world});
  const cuts=ctx.calls.filter(c=>c[0]==='drawImage');assert.deepEqual(cuts.map(c=>c[2]),[20,0,30]);
  assert.equal(ctx.calls.filter(c=>c[0]==='save').length,ctx.calls.filter(c=>c[0]==='restore').length);
  assert.deepEqual(extra.hand,{x:70,y:50,angle:0});
  assert.throws(()=>drawRig(ctx,atlas,rig,{}, {drawExtras:()=>{throw new Error('hook')}}),/hook/);
  assert.equal(ctx.calls.filter(c=>c[0]==='save').length,ctx.calls.filter(c=>c[0]==='restore').length);
});
test('playback completes in finite frames, starts exactly once, cancels previous run and honors reduced motion',()=>{
  const originalRaf=globalThis.requestAnimationFrame,originalCancel=globalThis.cancelAnimationFrame;
  const q=new Map();let next=0;
  globalThis.requestAnimationFrame=f=>{q.set(++next,f);return next;};globalThis.cancelAnimationFrame=id=>q.delete(id);
  const canvas={width:200,height:100,isConnected:true,ctx:fakeContext(),getContext(){return this.ctx;}};
  const tick=time=>{const pending=[...q.values()];q.clear();pending.forEach(f=>f(time));};
  try {
    const values=[];
    playRig(canvas,{rig,clip,atlas:{width:40,height:20},onFrame:f=>values.push(f.progress)});
    tick(10);tick(510);tick(1010);
    assert.deepEqual(values,[0,0,.5,1]);assert.equal(q.size,0);
    playRig(canvas,{rig,clip});assert.equal(q.size,1);const cancel=playRig(canvas,{rig,clip});assert.equal(q.size,1);cancel();assert.equal(q.size,0);
    const reduced=[];playRig(canvas,{rig,clip,reducedMotion:true,onFrame:f=>reduced.push(f.progress)});assert.deepEqual(reduced,[.75]);assert.equal(q.size,0);
    playRig(canvas,{rig,clip});canvas.isConnected=false;tick(100);assert.equal(q.size,0);
  } finally{globalThis.requestAnimationFrame=originalRaf;globalThis.cancelAnimationFrame=originalCancel;}
});
