// A continuous, separate digital face track. Eye format:
// [centerX, topY, width, edgeDepth, slope, topBend, bottomBend].
// Mouth: [centerX, y, width, depth, leftSlope, bend].
const neutral=[[-35.5,-35.5,37,5,2.5,0,32],[34.5,-35.5,37,5,-2.5,0,32],[2,-2,40,10,1.5,21]];
const curious=[[-38,-42,31,20,0,0,15],[30,-33,27,4,-2,0,13],[-4,-1,12,18,0,-5]];
const blink=[[-38,-27,31,3,0,0,1],[30,-27,27,3,0,0,1],[-4,-1,12,18,0,-5]];
const anticipation=[[-35.5,-38,30,9,2,0,20],[34.5,-38,30,9,-2,0,20],[0,-2,20,10,0,9]];
const joy=[[-35,-23,34,5,0,-24,-24],[35,-23,34,5,0,-24,-24],[0,-6,40,23,0,12]];
const smile=[[-35,-31,36,5,2,0,25],[35,-31,36,5,-2,0,25],[0,-3,44,12,0,20]];
const mix=(a,b,t)=>a.map((n,i)=>n+(b[i]-n)*t);
const clamp01=n=>Math.max(0,Math.min(1,Number.isFinite(n)?n:0));
export function sampleFaceTrack(keys,progress){
 const t=clamp01(progress);
 const i=keys.findIndex(([at])=>at>=t);
 const [end,b]=keys[i<0?keys.length-1:i];
 if(i<=0)return b.map(v=>v.slice());
 const [start,a]=keys[i-1], fraction=(t-start)/(end-start),k=fraction*fraction*(3-2*fraction);
 return a.map((v,i)=>mix(v,b[i],k));
}

/** drawRig drawExtras callback; facial shapes stay in the body-local screen. */
export function drawDigitalFace(ctx,world,face){
 const body=world?.body;if(!body)return;
 const [left,right,mouth]=face;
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

const wink=[[-35,-37,28,24,0,0,6],[35,-23,28,4,0,-18,-18],[1,-5,41,8,0,22]];
const focused=[[-35,-38,34,9,2,0,25],[35,-38,34,9,-2,0,25],[0,-2,24,7,0,10]];
const eyeBlink=[[-35,-28,32,3,0,0,1],[35,-28,32,3,0,0,1],[2,-2,40,10,1.5,21]];
export const FACE_POSES=Object.freeze({neutral,curious,blink,anticipation,joy,smile,wink,focused,eyeBlink});
const TRACKS={
 idle:[[0,neutral],[1,neutral]],
 wave:[[0,neutral],[.13,smile],[.30,wink],[.45,smile],[.64,wink],[.83,smile],[1,neutral]],
 curious:[[0,neutral],[.19,curious],[.36,curious],[.42,blink],[.49,curious],[.72,curious],[1,neutral]],
 laugh:[[0,neutral],[.13,anticipation],[.27,joy],[.42,joy],[.57,smile],[.68,joy],[.86,smile],[1,neutral]],
 walk:[[0,neutral],[.16,focused],[.36,smile],[.52,focused],[.70,smile],[.84,eyeBlink],[.90,smile],[1,neutral]]
};
export function sampleZeroFace(action,progress){return sampleFaceTrack(Object.hasOwn(TRACKS,action)?TRACKS[action]:TRACKS.idle,progress)}
export function drawZeroFace(ctx,world,action,progress){drawDigitalFace(ctx,world,sampleZeroFace(action,progress))}
