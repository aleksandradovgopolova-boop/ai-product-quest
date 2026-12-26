import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sampleZeroFace,drawZeroFace,FACE_POSES} from '../dist/zero-face.js';
test('all expressions interpolate continuously and reset to identical neutral face',()=>{
 const neutral=sampleZeroFace('idle',0);
 for(const action of ['idle','wave','curious','laugh','walk','unknown']){
  assert.deepEqual(sampleZeroFace(action,0),neutral);
  assert.deepEqual(sampleZeroFace(action,1),neutral);
  let prev=neutral.flat();
  for(let i=1;i<=1000;i++){const v=sampleZeroFace(action,i/1000).flat();assert.ok(v.every(Number.isFinite));assert.ok(v.every((n,j)=>Math.abs(n-prev[j])<3),action);prev=v}
 }
 assert.notDeepEqual(sampleZeroFace('wave',.3),neutral);
 assert.notDeepEqual(sampleZeroFace('curious',.55),neutral);
 assert.notDeepEqual(sampleZeroFace('walk',.36),neutral);
 assert.deepEqual(sampleZeroFace('laugh',.27),FACE_POSES.joy);
});
test('digital face remains registered to the shell body independently of motion',()=>{
 const calls=[];const ctx=new Proxy({},{get:(_,k)=>(...a)=>calls.push([k,...a]),set:()=>true});
 drawZeroFace(ctx,{body:{x:12,y:34,angle:8}},'wave',.3);
 assert.deepEqual(calls.slice(0,3),[['save'],['translate',12,34],['rotate',8*Math.PI/180]]);
 assert.equal(calls.filter(x=>x[0]==='fill').length,3);
 assert.deepEqual(calls.at(-1),['restore']);
});
test('screen-local shape control points never leave the visible face region',()=>{
 for(const action of ['idle','wave','curious','laugh','walk'])for(let i=0;i<=100;i++){
  const [left,right,mouth]=sampleZeroFace(action,i/100);
  for(const [x,y,w,h,tilt,top,bottom] of [left,right]) {
   assert.ok(x-w/2>=-70&&x+w/2<=70);
   for(const p of [y+tilt,y-tilt,y+top,y-tilt+h,y+h+bottom,y+tilt+h])assert.ok(p>=-65&&p<=35,`eye ${action}: ${p}`);
  }
  const [x,y,w,h,tilt,bend]=mouth;
  assert.ok(x-w/2>=-70&&x+w/2<=70);
  for(const p of [y+tilt,y-tilt,y+bend,y+bend+h])assert.ok(p>=-65&&p<=35,`mouth ${action}: ${p}`);
 }
});
