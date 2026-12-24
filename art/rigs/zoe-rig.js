// Candidate human cutout: same reference outfit and identity, articulated upper
// body with planted legs. Angles are additive degrees; source atlas 800×600.
const part=(sx,sy,sw,sh,dx,dy,dw,dh,flipX=false)=>({sx,sy,sw,sh,dx,dy,dw,dh,flipX});
const upper=part(438,7,121,185,-40,-14,79,121);
const lower=part(641,7,112,185,-34,-15,70,116);
// Keep the existing full, two-pocket garment silhouette across both hips.
// The narrow thighs are an underlay, not a second pair of visible pockets;
// the longer shin cuts overlap under the garment instead of butting at knees.
const thigh=part(435,202,125,194,-44,-8,88,157);
const shin=part(639,201,119,196,-44,-31,88,179);
const mirrored=p=>({...p,flipX:!p.flipX});
export const ZOE_RIG={width:430,height:720,joints:[
 {id:'root',parent:null,x:215,y:681},
 {id:'leftHip',parent:'root',x:-43,y:-320,z:1,part:mirrored(thigh)},
 {id:'leftKnee',parent:'leftHip',x:0,y:147,z:2,part:mirrored(shin)},
 {id:'leftFoot',parent:'leftKnee',x:-6,y:147,z:3,part:part(18,434,160,143,-45,-44,77,69)},
 {id:'rightHip',parent:'root',x:43,y:-320,z:1,part:thigh},
 {id:'rightKnee',parent:'rightHip',x:0,y:147,z:2,part:shin},
 {id:'rightFoot',parent:'rightKnee',x:6,y:147,z:3,part:part(219,434,165,143,-35,-44,79,69)},
 // The whole pelvis uses the actual painted two-pocket panel, with an
 // elongated knee underlap. Offset the torso over the left stance leg;
 // feet retain their original anchors and the torso turns back toward Zero.
 {id:'pelvis',parent:'root',x:-6,y:-331,z:4,part:part(405,415,189,173,-85,-10,170,156)},
 {id:'torso',parent:'pelvis',x:0,y:0,angle:1.5,z:6,part:part(229,4,142,192,-68,-177,136,184)},
 // Neutral/joy neck core must overlap the collar at every sampled angle.
 {id:'neck',parent:'torso',x:0,y:-160,angle:-2,min:-12,max:12,z:9},
 {id:'leftShoulder',parent:'torso',x:-54,y:-147,angle:12,min:-38,max:65,z:5,part:mirrored(upper)},
 {id:'leftElbow',parent:'leftShoulder',x:8,y:94,angle:-15,min:-58,max:50,z:7,part:mirrored(lower)},
 {id:'leftHand',parent:'leftElbow',x:0,y:91,z:8},
 {id:'rightShoulder',parent:'torso',x:54,y:-147,angle:-4,min:-85,max:35,z:5,part:upper},
 {id:'rightElbow',parent:'rightShoulder',x:-8,y:94,angle:15,min:-110,max:45,z:7,part:lower},
 {id:'rightHand',parent:'rightElbow',x:0,y:91,z:8}
]};
const f=(at,angles)=>({at,joints:Object.fromEntries(Object.entries(angles).map(([id,angle])=>[id,{angle}]))});
const reset={torso:0,neck:0,leftShoulder:0,leftElbow:0,leftHand:0,rightShoulder:0,rightElbow:0,rightHand:0};
export const ZOE_IDEA_CLIP={durationMs:2400,reducedAt:.68,frames:[
 f(0,{}),
 // Zoe notices an idea; eye/head lead the invitation.
 f(.12,{torso:2,neck:3,rightShoulder:-7,rightElbow:-8}),
 f(.24,{torso:3,neck:1,rightShoulder:-12,rightElbow:-50,rightHand:28}),
 f(.38,{torso:2,neck:-2,rightShoulder:-17,rightElbow:-64,rightHand:52,leftElbow:4}),
 f(.47,{torso:-1,neck:3,rightShoulder:-14,rightElbow:-66,rightHand:58}),
 // Zero reacts; Zoe holds her open palm, then softens in a delighted lean.
 f(.58,{torso:-2,neck:5,rightShoulder:-19,rightElbow:-64,rightHand:60,leftShoulder:4,leftElbow:6}),
 f(.68,{torso:1,neck:2,rightShoulder:-16,rightElbow:-62,rightHand:56,leftShoulder:0,leftElbow:2}),
 f(.80,{torso:1,neck:-1,rightShoulder:-6,rightElbow:-38,rightHand:24,leftElbow:0}),
 f(1,reset)
]};
const headNeutral=part(3,0,197,197,-71,-132,132,132);
const headJoy=part(602,400,198,200,-80,-134,132,134);
const hand=part(47,216,109,177,-16,-2,33,53);
const palm=part(230,210,149,188,-22,-53,45,56);
function drawPart(ctx,atlas,w,p){
 if(!w)return;ctx.save();
 try{ctx.translate(w.x,w.y);ctx.rotate(w.angle*Math.PI/180);if(p.flipX)ctx.scale(-1,1);ctx.drawImage(atlas,p.sx,p.sy,p.sw,p.sh,p.dx,p.dy,p.dw,p.dh)}
 finally{ctx.restore()}
}
/** Owns separate head and hands: choose deliberate alternate expression/gesture
 * only at the semantic beat. No cross-fade between incompatible facial anatomy.
 * Bind atlas as fifth argument when using drawRig's drawExtras callback. */
export function drawZoeFace(ctx,world,_pose,progress=0,atlas){
 if(!atlas)return;
 const joy=progress>=.49&&progress<=.85, invite=progress>=.30&&progress<=.78;
 drawPart(ctx,atlas,world.leftHand,mirrored(hand));
 drawPart(ctx,atlas,world.rightHand,invite?palm:hand);
 drawPart(ctx,atlas,world.neck,joy?headJoy:headNeutral);
}
