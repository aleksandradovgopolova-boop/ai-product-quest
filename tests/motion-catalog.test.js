import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MOTION_ACTORS,MOTION_CLIPS,MOTION_POSES,motionSpec,motionCatalogCSS,posePosition,renderMotionActor} from '../dist/motion-catalog.js';

test('current asset dimensions, exact grid and allowed scale are registered',()=>{
 assert.equal(MOTION_ACTORS.zoe.cellWidth,384);
 assert.equal(MOTION_ACTORS.zoe.cellHeight,512);
 assert.equal(MOTION_ACTORS.zero.cellWidth,443.5);
 assert.equal(MOTION_ACTORS.zero.cellHeight,443.5);
 assert.equal(MOTION_ACTORS.zoe.aspectRatio,.75);
 assert.equal(MOTION_ACTORS.zero.aspectRatio,1);
 assert.ok(MOTION_ACTORS.zero.stageHeight/MOTION_ACTORS.zoe.stageHeight>=.44);
 assert.ok(MOTION_ACTORS.zero.stageHeight/MOTION_ACTORS.zoe.stageHeight<=.48);
 for(const a of Object.values(MOTION_ACTORS)){
  const bytes=readFileSync(new URL('../dist/'+a.asset,import.meta.url));
  assert.equal(bytes.toString('ascii',0,4),'RIFF');
  assert.equal(bytes.toString('ascii',8,12),'WEBP');
  // VP8X canvas dimensions (transparent atlas).
  assert.equal(bytes.toString('ascii',12,16),'VP8X');
  assert.equal(bytes.readUIntLE(24,3)+1,a.width);
  assert.equal(bytes.readUIntLE(27,3)+1,a.height);
 }
});
test('every clip is finite, deterministic, valid and has an accessible still fallback',()=>{
 assert.deepEqual(Object.keys(MOTION_CLIPS),['idle','walk','wave','laugh','highfive']);
 for(const actor of Object.keys(MOTION_ACTORS))for(const motion of Object.keys(MOTION_CLIPS)){
  const spec=motionSpec(actor,motion),reduced=motionSpec(actor,motion,{reducedMotion:true});
  assert.equal(spec.frames[0].at,0);
  assert.equal(spec.frames.at(-1).at,100);
  assert.equal(spec.frames.at(-1).pose,spec.clip.staticPose);
  assert.ok(spec.frames.every((f,i)=>Object.hasOwn(MOTION_POSES,f.pose)&&(!i||f.at>spec.frames[i-1].at)));
  assert.equal(reduced.durationMs,0);
  assert.ok(reduced.frames.every(f=>f.pose===spec.clip.staticPose));
  assert.equal(spec.staticPosition,reduced.staticPosition);
 }
 assert.equal(motionSpec('zoe','walk').durationMs,1200);
 assert.equal(motionSpec('zero','highfive').durationMs,1040);
});
test('atlas coordinates map to exact CSS percentages, no out-of-range cell',()=>{
 assert.equal(posePosition('walk1'),'0% 0%');
 assert.equal(posePosition('walk2'),'33.333333% 0%');
 assert.equal(posePosition('walk3'),'66.666667% 0%');
 assert.equal(posePosition('walk4'),'100% 0%');
 assert.equal(posePosition('idle'),'0% 100%');
 assert.equal(posePosition('palm'),'100% 100%');
 assert.equal(posePosition('missing'),null);
});
test('actor markup is localized, preserves existing class contract and sanitizes semantics',()=>{
 assert.match(renderMotionActor({actor:'zoe',motion:'walk',locale:'ru'}),/class="duet-actor zoe-actor" data-motion="walk".*aria-label="Зои"/);
 assert.match(renderMotionActor({actor:'zero',motion:'laugh',locale:'en',reducedMotion:true}),/data-motion-duration="0" data-motion-reduced="true".*aria-label="Zero"/);
 for(const invalid of [undefined,null,'constructor','__proto__','"><script>']){
  assert.equal(renderMotionActor({actor:invalid,motion:'walk'}),'');
  assert.equal(motionSpec('zero',invalid).motion,'idle');
 }
});
test('generated CSS retains current base choreographic tracks and both motion controls',()=>{
 const css=motionCatalogCSS();
 for(const name of ['duet-walk-frames','duet-wave-frames','duet-laugh-frames','duet-five-frames'])assert.equal(css.split('@keyframes '+name+'{').length,2);
 for(const expected of ['duet-zoe-floor 1200ms','duet-five-zero 1040ms','prefers-reduced-motion:reduce','body.nomotion','data-motion-reduced="true"','animation:none!important','background-position:100% 100%'])assert.ok(css.includes(expected),expected);
 assert.doesNotMatch(css,/infinite|animation-delay/);
 assert.equal(css,motionCatalogCSS());
});
