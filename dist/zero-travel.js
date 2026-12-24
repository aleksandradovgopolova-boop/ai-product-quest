// Four grounded side-steps for the existing frontal 360×350 Zero rig.
// Travel is in scene-local coordinates; this does not move/scale the canvas.
// Each step has explicit world-space sole anchors. Only the lifted boot can
// travel horizontally, and the supported boot remains in exactly one place.
// Lean and shuffling use the existing short articulated hips, no stretched
// bone lengths or new atlas. We return to the original pose for safe replays.
export const ZERO_TRAVEL_DISTANCE=36;
const D=ZERO_TRAVEL_DISTANCE;
const phase=(at,move,lift,weight,bob,tilt,antenna,arm)=>({at,move,lift,weight,bob,tilt,antenna,arm});
const phases=[
 phase(0,0,0,0,0,0,0,0),
 phase(.12,0,0,4,2,1,2,2),       // weight shift before a boot leaves floor
 phase(.24,0,9,7,-1,3,5,7),       // swing toe clears carpet before travel
 phase(.40,.30,17,5,-3,4,2,13),
 phase(.56,.72,19,2,-4,2,-5,15),  // passing pose
 phase(.72,1,8,1,-1,-1,-8,10),    // finish horizontal reach while airborne
 phase(.86,1,0,0,2,-2,-4,4),      // plant, then settle
 phase(1,1,0,0,0,0,0,0),
];
const limb=(root,x,y)=>({hip:{x:x-root.x,y:y-root.y}});
function frame(at,left,right,leftLift,rightLift,root,b,antenna,arm){
 const L=limb(root,left,-leftLift),R=limb(root,right,-rightLift);
 return {at,joints:{
  root,body:{angle:b},antenna:{angle:antenna},
  leftHip:L.hip,rightHip:R.hip,
  leftFoot:{angle:0},rightFoot:{angle:0},
  leftShoulder:{angle:arm},leftElbow:{angle:-arm*.72},
  rightShoulder:{angle:arm},rightElbow:{angle:arm*.72},
 }};
}
// Alternate support across out-and-back. The four moves are left, right,
// right, left: changing direction needs no illegal foot crossing/360° turn.
const moves=[
 {side:'left',from:0,to:-D,other:0},
 {side:'right',from:0,to:-D,other:-D},
 {side:'right',from:-D,to:0,other:-D},
 {side:'left',from:-D,to:0,other:0},
];
const frames=[];
for(const [i,m] of moves.entries()){
 const sign=m.side==='left'?-1:1;
 for(const p of phases){
  if(i>0&&p.at===0)continue;
  const swing=m.from+(m.to-m.from)*p.move;
  const left=m.side==='left'?swing:m.other,right=m.side==='right'?swing:m.other;
  const ll=m.side==='left'?p.lift:0,rl=m.side==='right'?p.lift:0;
  const root={x:(left+right)/2-sign*p.weight,y:p.bob};
  // Arm motion opposes the swing. Use slightly folded arms to keep the
  // original outer silhouette inside the canvas at the leftmost position.
  const arm=sign*p.arm*.68;
  frames.push(frame((i+p.at)/moves.length,left,right,ll,rl,root,-sign*p.tilt,-sign*p.antenna,arm));
 }
}
export const ZERO_TRAVEL_CLIP={durationMs:2720,reducedAt:1,frames};
