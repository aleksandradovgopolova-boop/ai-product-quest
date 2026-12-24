// Shared metadata for the current atlas-based actor renderer.
// Coordinates are zero-based; no timeline controls dialogue or persistence.
const freeze=Object.freeze;
const pair=(ru,en)=>freeze({ru,en});
const atlas=(asset,width,height,ground,stageHeight,stageX,origin,labels)=>freeze({
 asset,width,height,columns:4,rows:2,cellWidth:width/4,cellHeight:height/2,
 aspectRatio:width/4/(height/2),ground,stageHeight,stageX,origin,labels
});
export const MOTION_ACTORS=freeze({
 // Artwork occupies ~94% of the walk cell and ~97% of the gesture cell.
 zoe:atlas('assets/zoe-walk.webp',1536,1024,5,78,-90,97,pair('Зои','Zoe')),
 // Legacy sheet has half-pixel logical cells; current CSS percentage sampling
 // handles it. Do not pretend it is an integer-pixel export grid.
 zero:atlas('assets/zero-walk.webp',1774,887,5.2,36,-5,94,pair('Зеро','Zero'))
});
const cell=(col,row)=>freeze({col,row});
export const MOTION_POSES=freeze({
 walk1:cell(0,0),walk2:cell(1,0),walk3:cell(2,0),walk4:cell(3,0),
 idle:cell(0,1),gesture:cell(1,1),laugh:cell(2,1),palm:cell(3,1)
});
const beat=(at,pose)=>freeze({at,pose});
const frames=(list)=>freeze(list.map(([at,pose])=>beat(at,pose)));
const clip=(durationMs,staticPose,keyframes,animation,track)=>freeze({
 durationMs,staticPose,keyframes,animation,track
});
export const MOTION_CLIPS=freeze({
 idle:clip(0,'idle',frames([[0,'idle'],[100,'idle']]),null,null),
 // Existing three four-frame cycles, ~100 ms/cell, then both feet at rest.
 walk:clip(1200,'idle',frames([
  [0,'walk1'],[8.3333,'walk2'],[16.6667,'walk3'],[25,'walk4'],
  [33.3333,'walk1'],[41.6667,'walk2'],[50,'walk3'],[58.3333,'walk4'],
  [66.6667,'walk1'],[75,'walk2'],[83.3333,'walk3'],[91.6667,'walk4'],[100,'idle']
 ]),'duet-walk-frames',freeze({zoe:'duet-zoe-enter',zero:'duet-zero-enter'})),
 wave:clip(900,'gesture',frames([
  [0,'idle'],[18,'gesture'],[33,'palm'],[46,'gesture'],[63,'palm'],[79,'gesture'],[100,'gesture']
 ]),'duet-wave-frames',freeze({zoe:'duet-wave',zero:'duet-wave'})),
 laugh:clip(850,'laugh',frames([[0,'idle'],[18,'laugh'],[100,'laugh']]),'duet-laugh-frames',freeze({zoe:'duet-laugh',zero:'duet-laugh'})),
 highfive:clip(1040,'palm',frames([
  [0,'idle'],[19,'gesture'],[35,'palm'],[62,'palm'],[80,'laugh'],[100,'palm']
 ]),'duet-five-frames',freeze({zoe:'duet-five-zoe',zero:'duet-five-zero'}))
});
const valid=(dictionary,id)=>typeof id==='string'&&Object.hasOwn(dictionary,id);
const percent=n=>Number(n.toFixed(6))+'%';
export function posePosition(pose,actor='zoe'){
 if(!valid(MOTION_ACTORS,actor)||!valid(MOTION_POSES,pose))return null;
 const a=MOTION_ACTORS[actor],{col,row}=MOTION_POSES[pose];
 return percent(col/(a.columns-1)*100)+' '+percent(row/(a.rows-1)*100);
}
/** Unknown actor returns null; unknown clip falls safely back to idle. */
export function motionSpec(actor,motion,{reducedMotion=false}={}){
 if(!valid(MOTION_ACTORS,actor))return null;
 const id=valid(MOTION_CLIPS,motion)?motion:'idle',a=MOTION_ACTORS[actor],c=MOTION_CLIPS[id];
 return freeze({
  actor,motion:id,asset:a.asset,actorMeta:a,clip:c,
  durationMs:reducedMotion?0:c.durationMs,
  frames:reducedMotion?frames([[0,c.staticPose],[100,c.staticPose]]):c.keyframes,
  reducedMotion:!!reducedMotion,
  staticPosition:posePosition(c.staticPose,actor)
 });
}
/** Drop-in replacement for Base actor nodes; current stage styles still apply. */
export function renderMotionActor({actor,motion,locale='ru',reducedMotion=false}={}){
 const s=motionSpec(actor,motion,{reducedMotion});if(!s)return '';
 const name=s.actorMeta.labels[locale==='en'?'en':'ru'];
 return `<div class="duet-actor ${s.actor}-actor" data-motion="${s.motion}" data-motion-duration="${s.durationMs}" data-motion-reduced="${s.reducedMotion}" role="img" aria-label="${name}"></div>`;
}
/** Generates ONLY atlas keyframes, sprite metadata, duration and static fallbacks.
 * Travel, foot compensation, contact shadows and acting transforms remain in duet.css.
 * To adopt, emit the CSS as a static stylesheet loaded after current duet.css.
 */
export function motionCatalogCSS(){
 const rules=[];
 for(const [id,a] of Object.entries(MOTION_ACTORS)){
  const actor='.duet-actor.'+id+'-actor';
  rules.push(`${actor}{background-image:url("${a.asset}");background-size:${a.columns*100}% ${a.rows*100}%;background-repeat:no-repeat;}`);
  // Scope layout geometry to the Base. Existing scene-specific choreography stays private.
  rules.push(`.duet-stage ${actor}{aspect-ratio:${a.cellWidth}/${a.cellHeight};height:${a.stageHeight}%;bottom:${a.ground}%;--duet-rest-x:${a.stageX}%;transform-origin:50% ${a.origin}%;}`);
 }
 for(const [id,c] of Object.entries(MOTION_CLIPS)){
  if(c.animation)rules.push(`@keyframes ${c.animation}{${c.keyframes.map(f=>`${f.at}%{background-position:${posePosition(f.pose)}}`).join('')}}`);
  rules.push(`.duet-actor[data-motion="${id}"]{background-position:${posePosition(c.staticPose)}}`);
  for(const actor of Object.keys(MOTION_ACTORS)){
   const selector=`.duet-actor.${actor}-actor[data-motion="${id}"]`;
   const reduced=`${selector}[data-motion-reduced="true"]`;
   if(c.animation){
    // Walk compensates 3% for the legacy Zoe contact/passing cell floor.
    const tracks=[`${c.animation} ${c.durationMs}ms steps(1,end) both`,`${c.track[actor]} ${c.durationMs}ms ${id==='walk'?'linear':'ease-in-out'} both`];
    if(id==='walk'&&actor==='zoe')tracks.push('duet-zoe-floor 1200ms steps(1,end) both');
    rules.push(`${selector}{animation:${tracks.join(',')};}`);
   }
   const fallback=`animation:none!important;background-position:${posePosition(c.staticPose,actor)};translate:var(--duet-rest-x) 0!important;transform:none!important;rotate:0deg!important;scale:1!important`;
   rules.push(`${reduced},body.nomotion ${selector}{${fallback}}`);
   rules.push(`@media(prefers-reduced-motion:reduce){${selector}{${fallback}}}`);
  }
 }
 return rules.join('\n')+'\n';
}
