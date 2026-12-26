/**
 * Visual-only intro. State, controls and dialogue belong to app.js.
 * Atlas geometry: 4 columns × 2 rows, walk / idle, gesture, laugh, high-five.
 * No timer or animation event controls progression.
 */
export function renderIntroVisual({step=0, locale='ru', reducedMotion=false,playOpening=true}={}) {
  const beat = typeof step === "number" && Number.isFinite(step) ? Math.min(4,Math.max(0,Math.trunc(step))) : 0;
  const animated = !reducedMotion && (beat !== 0 || playOpening);
  return `<div class="intro-visual" data-intro-visual data-intro-step="${beat}" data-intro-play="${animated?'true':'false'}" aria-hidden="true">
    <div class="intro-room-plate"></div>
    <div class="intro-actor intro-zoe"><span class="intro-contact-shadow"></span><div class="intro-sprite"></div></div>
    <div class="intro-actor intro-zero"><span class="intro-contact-shadow"></span><div class="intro-sprite"></div></div>
    ${beat===0?'<div class="intro-lens" aria-hidden="true"><i></i><i></i><i></i><i></i><span>REC</span></div>':''}
  </div>`;
}

// Share a single in-flight decode across cover prewarming and intro renders.
// A transient failure must not permanently disable the canonical scene.
const openingAssets=['assets/intro-room.webp','assets/zoe-walk.webp','assets/zero-walk.webp'];
export function createIntroAssetLoader(decode){
 let pending=null,ready=false;
 function warm(){
  if(!pending)pending=Promise.allSettled(openingAssets.map(src=>Promise.resolve().then(()=>decode(src)))).then(results=>{
   ready=results.every(result=>result.status==='fulfilled');
   if(!ready)pending=null;
   return ready;
  });
  return pending;
 }
 return {warm,get ready(){return ready}};
}
