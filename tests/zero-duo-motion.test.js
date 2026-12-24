import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ZERO_RIG} from '../dist/zero-rig.js';
import {ZERO_DUO_CLIP,sampleZeroDuoFace,drawZeroDuoFace} from '../dist/zero-duo-motion.js';
import {samplePose,worldJoints,validateClip,endpoint} from '../dist/rig-engine.js';

test('Zero duet clip has no contact/travel and settles into the exact rest pose',()=>{
 const clip=ZERO_DUO_CLIP,rest=worldJoints(ZERO_RIG);
 assert.ok(validateClip(ZERO_RIG,clip));
 for(let i=0;i<=120;i++){
  const t=clip.durationMs*i/120,pose=samplePose(ZERO_RIG,clip,t),world=worldJoints(ZERO_RIG,pose);
  for(const foot of ['leftFoot','rightFoot'])assert.deepEqual(world[foot],rest[foot]);
  for(const j of ZERO_RIG.joints){
   if(j.min!==undefined)assert.ok((j.angle??0)+pose[j.id].angle>=j.min,j.id);
   if(j.max!==undefined)assert.ok((j.angle??0)+pose[j.id].angle<=j.max,j.id);
   if(!j.part)continue;
   const {dx,dy,dw,dh}=j.part;
   for(const [x,y] of [[dx,dy],[dx+dw,dy],[dx,dy+dh],[dx+dw,dy+dh]]){
    const point=endpoint(world[j.id],x,y);
    assert.ok(point.x>=-1&&point.x<=ZERO_RIG.width+1&&point.y>=-1&&point.y<=ZERO_RIG.height+1,`${j.id} clipped at ${t}: ${JSON.stringify(point)}`);
   }
  }
 }
 assert.deepEqual(worldJoints(ZERO_RIG,samplePose(ZERO_RIG,clip,clip.durationMs)),rest);
 const staticPose=samplePose(ZERO_RIG,clip,0,{reducedMotion:true});
 assert.notDeepEqual(staticPose,samplePose(ZERO_RIG,clip,0));
 assert.deepEqual(staticPose,samplePose(ZERO_RIG,clip,clip.durationMs*.68));
});
test('independent facial track has intentional blink, joy and a seamless neutral reset',()=>{
 const idle=sampleZeroDuoFace(0),listen=sampleZeroDuoFace(.08),blink=sampleZeroDuoFace(.21),joy=sampleZeroDuoFace(.68);
 assert.deepEqual(sampleZeroDuoFace(1),idle);
 assert.notDeepEqual(listen,idle);
 assert.ok(blink[0][3]<listen[0][3]&&blink[1][3]<listen[1][3]);
 assert.ok(joy[2][3]>idle[2][3]);
 for(let i=0;i<=200;i++)assert.ok(sampleZeroDuoFace(i/200).flat().every(Number.isFinite));
 const before=sampleZeroDuoFace(.21-1e-8).flat(),after=sampleZeroDuoFace(.21+1e-8).flat();
 assert.ok(before.every((v,i)=>Math.abs(v-after[i])<1e-5));
});
test('face renderer is attached to the moving body, restores context and draws three shapes',()=>{
 const calls=[];
 const ctx=new Proxy({},{
  get:(_,key)=>(...args)=>calls.push([key,...args]),
  set:(_,key,val)=>{calls.push(['style',key,val]);return true}
 });
 const world={body:{x:171,y:163,angle:-7}};
 drawZeroDuoFace(ctx,world,{},.68);
 assert.deepEqual(calls.slice(0,3),[['save'],['translate',171,163],['rotate',-7*Math.PI/180]]);
 assert.equal(calls.filter(([key])=>key==='fill').length,3);
 assert.deepEqual(calls.at(-1),['restore']);
});
