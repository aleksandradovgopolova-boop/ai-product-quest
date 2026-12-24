import {playRig,drawRig,samplePose} from './rig-engine.js';
import {ZERO_RIG} from './zero-rig.js';
import {ZERO_DUO_CLIP,drawZeroDuoFace} from './zero-duo-motion.js';

export function ideaPose(progress){return progress<.09?'idle':progress<.66?'gesture':progress<.84?'laugh':'gesture'}

/** The optional idea beat has no access to missions, XP, storage or audio. */
export function mountDuetActing(stage,{reducedMotion=false,candidate=null}={}){
 if(!stage)return ()=>{};
 const canvas=stage.querySelector('.idea-zero-rig'),zoeCanvas=stage.querySelector('.idea-zoe-rig');
 if(!canvas||!canvas.getContext('2d'))return ()=>{};
 const zoeCtx=candidate?zoeCanvas?.getContext('2d'):null;
 const media=matchMedia('(prefers-reduced-motion: reduce)'),atlas=new Image(),zoeAtlas=zoeCtx?new Image():null;
 let closed=false,loaded=false,zoeLoaded=false,zoeSettled=!zoeAtlas,cancel=()=>{};
 function paintZoe(progress){
  if(!zoeLoaded||!zoeCtx)return;
  zoeCtx.save();
  try{
   zoeCtx.setTransform(zoeCanvas.width/candidate.rig.width,0,0,zoeCanvas.height/candidate.rig.height,0,0);
   const {rig,clip,drawExtras}=candidate;
   const pose=samplePose(rig,clip,progress*clip.durationMs);
   drawRig(zoeCtx,zoeAtlas,rig,pose,{progress,drawExtras:(...args)=>drawExtras(...args,zoeAtlas)});
   stage.dataset.zoeActingReady='true';
  }finally{zoeCtx.restore()}
 }
 function run(){
  if(closed||!loaded||!zoeSettled||!stage.isConnected)return;
  cancel();
  cancel=playRig(canvas,{rig:ZERO_RIG,atlas,clip:ZERO_DUO_CLIP,reducedMotion:reducedMotion||media.matches,drawExtras:drawZeroDuoFace,onFrame:({progress})=>{
   const pose=ideaPose(progress);if(stage.dataset.ideaPose!==pose)stage.dataset.ideaPose=pose;
   paintZoe(progress);
  }});
  stage.dataset.zeroActingReady='true';
 }
 atlas.onload=()=>{if(closed)return;loaded=true;run()};
 atlas.onerror=()=>{if(!closed)stage.dataset.zeroActingReady='false'};
 if(zoeAtlas){zoeAtlas.onload=()=>{if(closed)return;zoeLoaded=zoeSettled=true;run()};zoeAtlas.onerror=()=>{if(closed)return;zoeSettled=true;stage.dataset.zoeActingReady='false';run()};zoeAtlas.src=candidate.atlasSrc;}
 media.addEventListener?.('change',run);
 atlas.src='assets/zero-rig.webp';
 return ()=>{closed=true;cancel();atlas.onload=null;atlas.onerror=null;if(zoeAtlas){zoeAtlas.onload=null;zoeAtlas.onerror=null}media.removeEventListener?.('change',run)};
}
