import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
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

// Opaque calibration rectangles measured directly from the current decoded
// 800×600 WebP (all alpha >=179). This is a geometry regression fixture, not
// a decoder or visual QA. Asset identity is checked so a replacement atlas
// cannot silently inherit stale measurements.
const core={torsoTop:[50,4,35,17],torsoBottom:[20,175,95,11],pelvisTop:[35,12,115,20],neutralNeck:[95,177,35,13],joyNeck:[96,176,35,13]};
function opaqueRect(p,[x,y,w,h]){
 const dx=p.dx+x*p.dw/p.sw,dw=w*p.dw/p.sw;
 return {dx:p.flipX?-(dx+dw):dx,dy:p.dy+y*p.dh/p.sh,dw,dh:h*p.dh/p.sh};
}
function contains(world,rect,x,y){
 const r=world.angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r),dx=x-world.x,dy=y-world.y;
 const u=dx*c+dy*s,v=-dx*s+dy*c;
 return u>=rect.dx&&u<=rect.dx+rect.dw&&v>=rect.dy&&v<=rect.dy+rect.dh;
}
function bounds(world,p){
 const points=[[p.dx,p.dy],[p.dx+p.dw,p.dy],[p.dx,p.dy+p.dh],[p.dx+p.dw,p.dy+p.dh]].map(([x,y])=>endpoint(world,x,y));
 return [Math.min(...points.map(p=>p.x)),Math.min(...points.map(p=>p.y)),Math.max(...points.map(p=>p.x)),Math.max(...points.map(p=>p.y))];
}
function coreOverlap(a,ar,b,br){
 const [ax,ay,aX,aY]=bounds(a,ar),[bx,by,bX,bY]=bounds(b,br);
 let hits=0;
 for(let y=Math.ceil(Math.max(ay,by)*2)/2;y<=Math.min(aY,bY);y+=.5){
  for(let x=Math.ceil(Math.max(ax,bx)*2)/2;x<=Math.min(aX,bX);x+=.5){
   if(contains(a,ar,x,y)&&contains(b,br,x,y))hits++;
  }
 }
 return hits/4;
}
test('waistband and both neck variants keep real opaque cores overlapping',()=>{
 const hash=createHash('sha256').update(readFileSync(new URL('../art/rigs/zoe-rig.webp',import.meta.url))).digest('hex');
 assert.equal(hash,'a41ff32e6beb9bcbcd80807e3e1858d493e7a6060aa920d5e3b723d152258e67','atlas changed: repeat alpha calibration');
 const byId=Object.fromEntries(ZOE_RIG.joints.map(j=>[j.id,j]));
 const top=opaqueRect(byId.torso.part,core.torsoTop),bottom=opaqueRect(byId.torso.part,core.torsoBottom),waist=opaqueRect(byId.pelvis.part,core.pelvisTop);
 for(let i=0;i<=120;i++){
  const progress=i/120,pose=samplePose(ZOE_RIG,ZOE_IDEA_CLIP,ZOE_IDEA_CLIP.durationMs*progress),world=worldJoints(ZOE_RIG,pose);
  let head=null;
  const ctx={save(){},restore(){},translate(){},rotate(){},scale(){},drawImage(_atlas,sx,sy,sw,sh,dx,dy,dw,dh){head={sx,sy,sw,sh,dx,dy,dw,dh}}};
  drawZoeFace(ctx,world,pose,progress,{});
  assert.ok(head);
  const neck=opaqueRect(head,head.sy>=400?core.joyNeck:core.neutralNeck);
  assert.ok(coreOverlap(world.torso,bottom,world.pelvis,waist)>=1,'detached waistband at '+progress);
  assert.ok(coreOverlap(world.torso,top,world.neck,neck)>=1,'detached neck at '+progress);
 }
});

// Source alpha minima are 253 (pelvis) and 252 (shin) on these cores.
// Pin the same atlas fingerprint through the seam test above. Geometry and
// draw order are necessary, but not sufficient, for an approved garment.
test('full garment covers the thigh underlays and overlaps both shin cores',()=>{
 const byId=Object.fromEntries(ZOE_RIG.joints.map(j=>[j.id,j]));
 const pelvis=byId.pelvis;
 assert.ok(pelvis.part.sh>=170,'do not crop the continuous pocket panel back to a waistband');
 const lower=opaqueRect(pelvis.part,[20,147,149,15]);
 const rest=worldJoints(ZOE_RIG);
 assert.ok(rest.pelvis.x<rest.root.x,'weight shift over stance leg');
 assert.notEqual(rest.leftElbow.angle,-rest.rightElbow.angle,'avoid a symmetric puppet stance');
 for(const side of ['left','right']){
  const hip=byId[side+'Hip'],knee=byId[side+'Knee'],foot=byId[side+'Foot'];
  assert.ok(hip.z<knee.z&&knee.z<pelvis.z,'thighs underneath, never duplicate pocket details on top');
  assert.ok(foot.z>knee.z,'shoe silhouette reads in front of cuff');
  const shin=opaqueRect(knee.part,[20,8,88,22]);
  for(let i=0;i<=120;i++){
   const pose=samplePose(ZOE_RIG,ZOE_IDEA_CLIP,ZOE_IDEA_CLIP.durationMs*i/120),world=worldJoints(ZOE_RIG,pose);
   assert.ok(coreOverlap(world.pelvis,lower,world[knee.id],shin)>=1,'direct opaque garment/shin overlap at '+side+' '+i);
   assert.deepEqual(world[foot.id],rest[foot.id]);
  }
 }
});
