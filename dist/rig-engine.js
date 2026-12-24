/**
 * Small 2D cutout rig runtime. Angle units: degrees, position units: rig pixels.
 * A joint's x/y are relative to its parent; angles and x/y in animation frames
 * are additive offsets from the authored rest transform. Atlas pieces use local
 * draw rectangles, with the joint origin as their pivot. No DOM/game dependencies.
 */
const finite = Number.isFinite;
const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
const n = (v,d=0) => finite(v) ? v : d;
const rad = d => d*Math.PI/180;
const deg = r => r*180/Math.PI;
const safeId = id => typeof id==='string' && /^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/.test(id) && !['constructor','prototype'].includes(id);
const optionalFinite = v => v===undefined || finite(v);
const own = (o,k) => Object.hasOwn(o??{},k);

export function validateRig(rig) {
  if (!rig || !finite(rig.width) || !finite(rig.height) || rig.width<=0 || rig.height<=0 || rig.width>4096 || rig.height>4096 || !Array.isArray(rig.joints) || !rig.joints.length || rig.joints.length>64) throw new TypeError('Invalid rig dimensions or joints');
  const ids = new Set(); let roots=0;
  for (const j of rig.joints) {
    if (!j || !safeId(j.id) || ids.has(j.id) || !finite(j.x) || !finite(j.y) || ![j.angle,j.min,j.max,j.z].every(optionalFinite) || (j.min??-Infinity)>(j.max??Infinity)) throw new TypeError('Invalid joint: '+String(j?.id));
    if (j.parent==null) roots++;
    else if (!ids.has(j.parent)) throw new TypeError('Parent must precede child: '+j.id);
    if (j.part!==undefined) {
      const p=j.part;
      if (!p || ![p.sx,p.sy,p.sw,p.sh,p.dx,p.dy,p.dw,p.dh].every(finite) || p.sx<0 || p.sy<0 || Math.min(p.sw,p.sh,p.dw,p.dh)<=0 || (p.flipX!==undefined && typeof p.flipX!=='boolean')) throw new TypeError('Invalid atlas part: '+j.id);
    }
    ids.add(j.id);
  }
  if (roots!==1) throw new TypeError('Rig must have exactly one root');
  return true;
}

export function validateClip(rig,clip) {
  validateRig(rig);
  if (!clip || !finite(clip.durationMs) || clip.durationMs<=0 || clip.durationMs>60000 || !Array.isArray(clip.frames) || !clip.frames.length || clip.frames.length>128 || (clip.reducedAt!==undefined && (!finite(clip.reducedAt)||clip.reducedAt<0||clip.reducedAt>1))) return false;
  const ids=new Set(rig.joints.map(j=>j.id)); let prev=-1;
  for (const f of clip.frames) {
    if (!f || !finite(f.at) || f.at<0 || f.at>1 || f.at<=prev || !f.joints || typeof f.joints!=='object' || Array.isArray(f.joints)) return false;
    for (const [k,v] of Object.entries(f.joints)) {
      if (!ids.has(k) || !v || typeof v!=='object' || Array.isArray(v) || !Object.keys(v).every(p=>['angle','x','y'].includes(p)&&finite(v[p]))) return false;
    }
    prev=f.at;
  }
  return true;
}

// Sparse tracks: omitted keys at intermediate frames do not reset other tracks.
// A track starts at rest if there is no authored frame at zero, and holds its last value.
const properties=['x','y','angle'];
function atTrack(track,t) {
  if (t<=track[0].at) return track[0].value;
  for (let i=1;i<track.length;i++) {
    const a=track[i-1], b=track[i];
    if(t<=b.at) return a.value+(b.value-a.value)*(t-a.at)/(b.at-a.at);
  }
  return track.at(-1).value;
}
export function samplePose(rig,clip,timeMs,{reducedMotion=false}={}) {
  validateRig(rig);
  const valid=validateClip(rig,clip);
  const t=valid ? reducedMotion ? (clip.reducedAt??1) : clamp(n(timeMs)/clip.durationMs,0,1) : 0;
  const result=Object.create(null);
  for(const j of rig.joints) {
    const p={x:0,y:0,angle:0};
    for(const key of properties) {
      if(!valid) continue;
      const track=clip.frames.filter(f=>own(f.joints[j.id],key)).map(f=>({at:f.at,value:f.joints[j.id][key]}));
      if(!track.length) continue;
      if(track[0].at!==0) track.unshift({at:0,value:0});
      p[key]=atTrack(track,t);
    }
    p.angle=clamp(n(j.angle)+p.angle,j.min??-Infinity,j.max??Infinity)-n(j.angle);
    result[j.id]=p;
  }
  return result;
}

/** World origins and absolute angles. Offsets are transformed by their parent. */
export function worldJoints(rig,pose={}) {
  validateRig(rig);
  const result=Object.create(null);
  for(const j of rig.joints) {
    const local=own(pose,j.id)?pose[j.id]:{};
    const x=j.x+n(local?.x), y=j.y+n(local?.y);
    const a=clamp(n(j.angle)+n(local?.angle),j.min??-Infinity,j.max??Infinity);
    const parent=j.parent==null?null:result[j.parent];
    if(!parent) result[j.id]={x,y,angle:a};
    else {
      const c=Math.cos(rad(parent.angle)),s=Math.sin(rad(parent.angle));
      result[j.id]={x:parent.x+x*c-y*s,y:parent.y+x*s+y*c,angle:parent.angle+a};
    }
  }
  return result;
}

/** World point in a joint's local coordinates (e.g. hand or toe target). */
export function endpoint(joint,x=0,y=0) {
  if(!joint||![joint.x,joint.y,joint.angle,x,y].every(finite))return null;
  const c=Math.cos(rad(joint.angle)),s=Math.sin(rad(joint.angle));
  return {x:joint.x+x*c-y*s,y:joint.y+x*s+y*c};
}

/** Two-bone planar IK along local +X. Angles relative to a supplied origin.
 * For unreachable targets, clamp to the reachable annulus and return error.
 * bend=-1/1 chooses the two possible elbow orientations. */
export function solveTwoBoneIK({origin={x:0,y:0},target,first,second,bend=1}={}) {
  if(!target||![origin?.x,origin?.y,target.x,target.y,first,second].every(finite)||first<=0||second<=0)return null;
  const x=target.x-origin.x, y=target.y-origin.y, distance=Math.hypot(x,y);
  const reach=clamp(distance,Math.abs(first-second),first+second);
  const theta=Math.atan2(y,x), cosElbow=clamp((reach*reach-first*first-second*second)/(2*first*second),-1,1);
  const elbow=(bend<0?-1:1)*Math.acos(cosElbow);
  const shoulder=theta-Math.atan2(second*Math.sin(elbow),first+second*Math.cos(elbow));
  const hinge={x:origin.x+first*Math.cos(shoulder),y:origin.y+first*Math.sin(shoulder)};
  const end={x:hinge.x+second*Math.cos(shoulder+elbow),y:hinge.y+second*Math.sin(shoulder+elbow)};
  return {shoulder:deg(shoulder),elbow:deg(elbow),hinge,end,error:Math.hypot(end.x-target.x,end.y-target.y),reachable:Math.abs(distance-reach)<1e-8};
}

/** Draw atlas cuts in z order; transforms are restored even if a hook throws. */
export function drawRig(ctx,atlas,rig,pose={}, {drawExtras,progress=0}={}) {
  const world=worldJoints(rig,pose);
  const parts=rig.joints.filter(j=>j.part).sort((a,b)=>n(a.z)-n(b.z));
  const aw=atlas?.naturalWidth??atlas?.width, ah=atlas?.naturalHeight??atlas?.height;
  ctx.save();
  try {
    // caller may scale the context; clear in rig-local coordinates.
    ctx.clearRect(0,0,rig.width,rig.height);
    if(atlas && aw>0 && ah>0) for(const j of parts) {
      const p=j.part,w=world[j.id];
      if(p.sx+p.sw>aw||p.sy+p.sh>ah) continue;
      ctx.save();
      try {
        ctx.translate(w.x,w.y);ctx.rotate(rad(w.angle));
        if(p.flipX)ctx.scale(-1,1);
        ctx.drawImage(atlas,p.sx,p.sy,p.sw,p.sh,p.dx,p.dy,p.dw,p.dh);
      } finally {ctx.restore();}
    }
    drawExtras?.(ctx,world,pose,progress);
  } finally {ctx.restore();}
  return world;
}

// One finite animation per canvas, cancel on replacement or explicit teardown.
const running=new WeakMap();
export function playRig(canvas,{rig,atlas,clip,reducedMotion=false,drawExtras,onFrame}={}) {
  validateRig(rig);
  const ctx=canvas?.getContext?.('2d');
  if(!ctx)return ()=>{};
  running.get(canvas)?.();
  let token=0,stopped=false,start=null;
  const cancel=()=>{stopped=true;if(token)cancelAnimationFrame(token);if(running.get(canvas)===cancel)running.delete(canvas);};
  running.set(canvas,cancel);
  const valid=validateClip(rig,clip),duration=valid?clip.durationMs:0;
  const paint=t=>{
    if(stopped)return;
    const pose=samplePose(rig,clip,t,{reducedMotion});
    const progress=duration?reducedMotion?(clip.reducedAt??1):clamp(t/duration,0,1):1;
    // Device pixel ratio can be expressed by sizing canvas larger than rig pixels.
    ctx.save();
    try {ctx.setTransform(canvas.width/rig.width,0,0,canvas.height/rig.height,0,0);const world=drawRig(ctx,atlas,rig,pose,{drawExtras,progress});onFrame?.({pose,world,progress});}
    finally {ctx.restore();}
  };
  if(reducedMotion||!duration||typeof requestAnimationFrame!=='function'){
    paint(duration);cancel();return cancel;
  }
  const step=now=>{
    if(stopped||canvas.isConnected===false){cancel();return;}
    if(start===null)start=now;
    const elapsed=Math.min(now-start,duration);paint(elapsed);
    if(!stopped&&elapsed<duration)token=requestAnimationFrame(step);else cancel();
  };
  paint(0);if(!stopped)token=requestAnimationFrame(step);
  return cancel;
}
