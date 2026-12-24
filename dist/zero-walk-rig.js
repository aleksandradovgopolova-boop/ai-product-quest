// Motion-only extension of the existing 360×350 Zero cutout.
// The frontal model takes two playful steps in place, not a lateral glide.
// Hip translations compensate root motion on the supporting side; the swing
// side lifts at the existing joint, with a small arc and ankle articulation.
// No new atlas, rig, runtime dependencies or navigation/learning state.
const limb=(x,y,{lift=0,reach=0,hip=0,boot=0}={})=>({
 hip:{x:-x+reach,y:-y-lift,angle:hip},
 foot:{angle:boot-hip},
});
function frame(at,{x=0,y=0,body=0,antenna=0,left={},right={},ls=0,le=0,rs=0,re=0}={}){
 const L=limb(x,y,left),R=limb(x,y,right);
 return {at,joints:{
  root:{x,y},leftHip:L.hip,leftFoot:L.foot,rightHip:R.hip,rightFoot:R.foot,
  body:{angle:body},antenna:{angle:antenna},
  leftShoulder:{angle:ls},leftElbow:{angle:le},rightShoulder:{angle:rs},rightElbow:{angle:re},
 }};
}
export const ZERO_WALK_TRAVEL=0;
export const ZERO_WALK_CLIP={
 durationMs:1450,
 reducedAt:1,
 frames:[
  frame(0),
  // Prepare over the left boot, without moving either sole.
  frame(.08,{x:-5,y:2,body:-2,antenna:3,ls:4,le:-5,rs:3,re:2}),
  frame(.16,{x:-8,y:0,body:-4,antenna:7,right:{lift:5,reach:1,hip:-3,boot:-3},ls:8,le:-13,rs:7,re:5}),
  // Passing pose: left boot fixed; right boot clearly off the floor.
  frame(.28,{x:-10,y:-3,body:-5,antenna:1,right:{lift:20,reach:5,hip:-8,boot:-8},ls:12,le:-22,rs:11,re:9}),
  frame(.39,{x:-4,y:-1,body:-1,antenna:-9,right:{lift:5,reach:1,hip:5,boot:5},ls:7,le:-10,rs:5,re:4}),
  // First contact and weight transfer; both boots hold their original anchors.
  frame(.46,{y:2,body:2,antenna:-7}),
  frame(.54,{x:5,y:1,body:2,antenna:-3,rs:-4,re:5,ls:-3,le:-2}),
  frame(.61,{x:8,y:0,body:4,antenna:-7,left:{lift:5,reach:-1,hip:3,boot:3},rs:-8,re:13,ls:-7,le:-5}),
  // Mirrored passing pose: right boot now supports the body.
  frame(.72,{x:10,y:-3,body:5,antenna:-1,left:{lift:20,reach:-5,hip:8,boot:8},rs:-12,re:22,ls:-11,le:-9}),
  frame(.82,{x:4,y:-1,body:1,antenna:9,left:{lift:5,reach:-1,hip:-5,boot:-5},rs:-7,re:10,ls:-5,le:-4}),
  frame(.89,{y:2,body:-2,antenna:7}),
  // Tiny follow-through on the springy antenna, not another hop.
  frame(.96,{antenna:-3}),
  frame(1),
 ],
};
