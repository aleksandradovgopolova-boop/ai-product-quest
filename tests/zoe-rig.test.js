import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ZOE_RIG,ZOE_IDEA_CLIP,drawZoeFace} from '../art/rigs/zoe-rig.js';
import {validateRig,validateClip,samplePose,worldJoints,endpoint} from '../dist/rig-engine.js';

function assertPartBounds(rig,j,part,w){
 const {sx,sy,sw,sh,dx,dy,dw,dh,flipX}=part;
 assert.ok(sx>=0&&sy>=0&&sx+sw<=800&&sy+sh<=600,`atlas: ${j}`);
 for(const [x,y] of [[dx,dy],[dx+dw,dy],[dx,dy+dh],[dx+dw,dy+dh]]){
  const p=endpoint(w,flipX?-x:x,y);
  assert.ok(p.x>=-1&&p.x<=rig.width+1&&p.y>=-1&&p.y<=rig.height+1,`stage: ${j} ${JSON.stringify(p)}`);
 }
}
test('Zoe invitation uses a valid graph with both feet planted and a finite neutral reset',()=>{
 assert.ok(validateRig(ZOE_RIG));assert.ok(validateClip(ZOE_RIG,ZOE_IDEA_CLIP));
 const rest=worldJoints(ZOE_RIG);
 for(let i=0;i<=120;i++){
  const progress=i/120,pose=samplePose(ZOE_RIG,ZOE_IDEA_CLIP,ZOE_IDEA_CLIP.durationMs*progress),world=worldJoints(ZOE_RIG,pose);
  for(const foot of ['leftFoot','rightFoot']) assert.deepEqual(world[foot],rest[foot]);
  for(const j of ZOE_RIG.joints)if(j.part)assertPartBounds(ZOE_RIG,j.id,j.part,world[j.id]);
  // Capture extras into the same geometric check, including flipped hand.
  const stack=[],state={x:0,y:0,angle:0,flipX:false};
  const context={
   save(){stack.push({...state})},restore(){Object.assign(state,stack.pop())},translate(x,y){Object.assign(state,{x,y})},
   rotate(a){state.angle=a*180/Math.PI},scale(x){state.flipX=x<0},
   drawImage(_a,sx,sy,sw,sh,dx,dy,dw,dh){assertPartBounds(ZOE_RIG,'extra',{sx,sy,sw,sh,dx,dy,dw,dh,flipX:state.flipX},state)}
  };
  drawZoeFace(context,world,pose,progress,{});assert.equal(stack.length,0);
 }
 assert.deepEqual(worldJoints(ZOE_RIG,samplePose(ZOE_RIG,ZOE_IDEA_CLIP,ZOE_IDEA_CLIP.durationMs)),rest);
 const staticPose=samplePose(ZOE_RIG,ZOE_IDEA_CLIP,0,{reducedMotion:true});
 assert.notDeepEqual(staticPose,samplePose(ZOE_RIG,ZOE_IDEA_CLIP,0));
 assert.deepEqual(staticPose,samplePose(ZOE_RIG,ZOE_IDEA_CLIP,ZOE_IDEA_CLIP.durationMs*ZOE_IDEA_CLIP.reducedAt));
});
test('bracketed face/hand swaps preserve independent head joint, never duplicate the atlas part',()=>{
 const world=worldJoints(ZOE_RIG),parts=[];
 const ctx={save(){},restore(){},translate(){},rotate(){},scale(){},drawImage(_atlas,...coords){parts.push(coords)}};
 drawZoeFace(ctx,world,{},0,{});assert.equal(parts.length,3);const idle=parts.splice(0);
 drawZoeFace(ctx,world,{},.68,{});assert.equal(parts.length,3);const joy=parts.splice(0);
 assert.deepEqual(idle[0],joy[0]);assert.notDeepEqual(idle[1],joy[1]);assert.notDeepEqual(idle[2],joy[2]);
 assert.equal(ZOE_RIG.joints.some(j=>['neck','leftHand','rightHand'].includes(j.id)&&j.part),false);
});
