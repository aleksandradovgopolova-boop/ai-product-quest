import {playRig,drawRig,samplePose} from './rig-engine.js';
import {ZERO_RIG} from './zero-rig.js';
import {ZERO_DUO_CLIP,drawZeroDuoFace} from './zero-duo-motion.js';
import {FACE_POSES,sampleFaceTrack,drawDigitalFace} from './zero-face.js';

// Plan B: a peer suggests one reversible experiment, not a new grading task.
// Copy is immediately available regardless of the animation or asset loader.
const pair=(ru,en)=>Object.freeze({ru,en});
export const DUET_DEBUG_LABEL=pair('План Б','Plan B');
export const DUET_DEBUG_BEAT=Object.freeze({
 title:pair('Проверим гипотезу','Let’s test that assumption'),
 zoe:pair('Не сработало? Давай проверим одну гипотезу, а не будем переделывать всё с нуля.','Didn’t work? Let’s test one assumption instead of rebuilding everything.'),
 zero:pair('Один тест. «Переписать всё» отправляю в папку с плохими идеями.','One test. “Rewrite everything” goes in the bad-ideas folder.'),
 motion:'idea',zoeMotion:'idle',zeroMotion:'idle'
});
const frame=(at,angles)=>({at,joints:Object.fromEntries(Object.entries(angles).map(([id,angle])=>[id,{angle}]))});
const reset={body:0,antenna:0,leftShoulder:0,leftElbow:0,leftHand:0,rightShoulder:0,rightElbow:0,rightHand:0};
// A short, contact-free acting exercise: puzzled pause, listening tilt,
// deliberate hand gesture, a wink and a quiet settle. Both feet stay planted.
export const ZERO_DEBUG_CLIP={durationMs:2800,reducedAt:.76,frames:[
 frame(0,{}),
 frame(.12,{body:-6,antenna:9,leftShoulder:9,leftElbow:8}),
 frame(.23,{body:-9,antenna:2,leftShoulder:26,leftElbow:24,leftHand:-8}),
 frame(.46,{body:-7,antenna:-8,leftShoulder:22,leftElbow:19,leftHand:2}),
 frame(.54,{body:2,antenna:-3,leftShoulder:6,leftElbow:6,leftHand:0,rightShoulder:-18,rightElbow:-28}),
 frame(.64,{body:4,antenna:11,leftShoulder:2,leftElbow:0,rightShoulder:-57,rightElbow:-54,rightHand:-8}),
 frame(.72,{body:-1,antenna:15,rightShoulder:-65,rightElbow:-64,rightHand:15}),
 frame(.79,{body:2,antenna:3,rightShoulder:-51,rightElbow:-50,rightHand:-5}),
 frame(.89,{body:-2,antenna:-8,rightShoulder:-17,rightElbow:-19,rightHand:0}),
 frame(.96,{body:0,antenna:3,rightShoulder:0,rightElbow:0}),
 frame(1,reset)
]};
const {neutral,curious,focused,eyeBlink,smile,wink,joy}=FACE_POSES;
const debugFaceKeys=[[0,neutral],[.1,curious],[.23,focused],[.37,focused],[.40,eyeBlink],[.43,focused],[.54,smile],[.65,smile],[.74,wink],[.80,joy],[.89,smile],[1,neutral]];
export function debugFace(progress){return sampleFaceTrack(debugFaceKeys,progress)}
export function debugPose(progress){return progress<.16?'idle':progress<.58?'gesture':progress<.7?'idle':progress<.89?'laugh':'idle'}
// Advisory stage cue for visual highlighting only; both lines remain readable.
export function debugSpeaker(progress){return progress<.16||progress>=.94?'none':progress<.58?'zoe':'zero'}


export function ideaPose(progress){return progress<.09?'idle':progress<.66?'gesture':progress<.84?'laugh':'gesture'}

/** Optional Base beats have no access to missions, XP, storage or audio. */
export function mountDuetActing(stage,{reducedMotion=false,candidate=null}={}){
 if(!stage)return ()=>{};
 const debug=stage.dataset.beat==='debug';
 // Candidate human cutout currently implements only the original idea clip.
 if(debug)candidate=null;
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
  cancel=playRig(canvas,{rig:ZERO_RIG,atlas,clip:debug?ZERO_DEBUG_CLIP:ZERO_DUO_CLIP,reducedMotion:reducedMotion||media.matches,drawExtras:debug?(ctx,world,_pose,progress)=>drawDigitalFace(ctx,world,debugFace(progress)):drawZeroDuoFace,onFrame:({progress})=>{
   const pose=debug?debugPose(progress):ideaPose(progress);if(stage.dataset.ideaPose!==pose)stage.dataset.ideaPose=pose;
   if(debug){const speaker=debugSpeaker(progress);if(stage.dataset.duetSpeaker!==speaker)stage.dataset.duetSpeaker=speaker;}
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
