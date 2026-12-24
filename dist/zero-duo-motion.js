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

// A continuous, separate digital face track. Eye format:
// [centerX, topY, width, edgeDepth, slope, topBend, bottomBend].
// Mouth: [centerX, y, width, depth, leftSlope, bend].
const neutral=[[-35.5,-35.5,37,5,2.5,0,32],[34.5,-35.5,37,5,-2.5,0,32],[2,-2,40,10,1.5,21]];
const curious=[[-38,-42,31,20,0,0,15],[30,-33,27,4,-2,0,13],[-4,-1,12,18,0,-5]];
const blink=[[-38,-27,31,3,0,0,1],[30,-27,27,3,0,0,1],[-4,-1,12,18,0,-5]];
const anticipation=[[-35.5,-38,30,9,2,0,20],[34.5,-38,30,9,-2,0,20],[0,-2,20,10,0,9]];
const joy=[[-35,-23,34,5,0,-24,-24],[35,-23,34,5,0,-24,-24],[0,-6,40,23,0,12]];
const smile=[[-35,-31,36,5,2,0,25],[35,-31,36,5,-2,0,25],[0,-3,44,12,0,20]];
const keys=[[0,neutral],[.08,curious],[.19,curious],[.21,blink],[.235,curious],[.4,curious],[.48,anticipation],[.56,joy],[.70,joy],[.85,smile],[1,neutral]];
const mix=(a,b,t)=>a.map((n,i)=>n+(b[i]-n)*t);
const clamp01=n=>Math.max(0,Math.min(1,Number.isFinite(n)?n:0));
export function sampleZeroDuoFace(progress){
 const t=clamp01(progress);
 const i=keys.findIndex(([at])=>at>=t);
 const [end,b]=keys[i<0?keys.length-1:i];
 if(i<=0)return b.map(v=>v.slice());
 const [start,a]=keys[i-1], fraction=(t-start)/(end-start),k=fraction*fraction*(3-2*fraction);
 return a.map((v,i)=>mix(v,b[i],k));
}

/** drawRig drawExtras callback; facial shapes stay in the body-local screen. */
export function drawZeroDuoFace(ctx,world,_pose,progress=0){
 const body=world?.body;if(!body)return;
 const [left,right,mouth]=sampleZeroDuoFace(progress);
 const drawEye=([x,y,w,h,tilt,top,bottom])=>{
  ctx.beginPath();
  ctx.moveTo(x-w/2,y+tilt);
  ctx.quadraticCurveTo(x,y+top,x+w/2,y-tilt);
  ctx.lineTo(x+w/2,y-tilt+h);
  ctx.quadraticCurveTo(x,y+h+bottom,x-w/2,y+tilt+h);
  ctx.closePath();ctx.fill();
 };
 const drawMouth=([x,y,w,h,tilt,bend])=>{
  ctx.beginPath();
  ctx.moveTo(x-w/2,y+tilt);
  ctx.quadraticCurveTo(x,y+bend,x+w/2,y-tilt);
  ctx.quadraticCurveTo(x,y+bend+h,x-w/2,y+tilt);
  ctx.closePath();ctx.fill();
 };
 ctx.save();
 try{
  ctx.translate(body.x,body.y);ctx.rotate(body.angle*Math.PI/180);
  ctx.fillStyle='#ffbf43';
  drawEye(left);drawEye(right);drawMouth(mouth);
 }finally{ctx.restore();}
}
