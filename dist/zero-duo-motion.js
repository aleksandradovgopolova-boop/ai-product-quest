import {FACE_POSES,sampleFaceTrack,drawDigitalFace} from './zero-face.js';
// Contact-free duet acting: Zoe addresses Zero (screen left), then they share
// a tiny "got it!" moment. All offsets use the original rig's local joints.
const frame=(at,angles)=>({at,joints:Object.fromEntries(Object.entries(angles).map(([id,angle])=>[id,{angle}]))});
const reset={body:0,antenna:0,leftShoulder:0,leftElbow:0,leftHand:0,rightShoulder:0,rightElbow:0,rightHand:0};
export const ZERO_DUO_CLIP={
 durationMs:2400,
 reducedAt:.68,
 frames:[
  frame(0,{}),
  // Listen: face leads the shell, then the antenna overshoots.
  frame(.12,{body:-4,leftShoulder:12,leftElbow:6}),
  frame(.24,{body:-8,antenna:11,leftShoulder:25,leftElbow:28,leftHand:-8}),
  frame(.38,{body:-7,antenna:1,leftShoulder:32,leftElbow:32,leftHand:12}),
  // Anticipation: hands draw closer before the happy reveal.
  frame(.47,{body:3,antenna:-9,leftShoulder:8,leftElbow:-12,leftHand:0,rightShoulder:-10,rightElbow:-18}),
  // Both hands lift, each with its own slightly delayed articulation.
  frame(.57,{body:-3,antenna:4,leftShoulder:48,leftElbow:56,leftHand:-18,rightShoulder:-70,rightElbow:-78,rightHand:15}),
  frame(.63,{body:2,antenna:16,leftShoulder:37,leftElbow:48,leftHand:5,rightShoulder:-75,rightElbow:-81,rightHand:-12}),
  frame(.68,{body:0,antenna:4,leftShoulder:42,leftElbow:49,leftHand:3,rightShoulder:-67,rightElbow:-76,rightHand:5}),
  // Release with antenna lag; end exactly in original standing pose.
  frame(.80,{body:-3,antenna:-8,leftShoulder:16,leftElbow:14,leftHand:-5,rightShoulder:-30,rightElbow:-31,rightHand:-4}),
  frame(.91,{body:1,antenna:6,leftShoulder:2,leftElbow:2,leftHand:0,rightShoulder:3,rightElbow:1,rightHand:0}),
  frame(1,reset)
 ]
};

const {neutral,curious,blink,anticipation,joy,smile}=FACE_POSES;
const keys=[[0,neutral],[.08,curious],[.19,curious],[.21,blink],[.235,curious],[.4,curious],[.48,anticipation],[.56,joy],[.70,joy],[.85,smile],[1,neutral]];
export function sampleZeroDuoFace(progress){return sampleFaceTrack(keys,progress)}
export function drawZeroDuoFace(ctx,world,_pose,progress=0){drawDigitalFace(ctx,world,sampleZeroDuoFace(progress))}
