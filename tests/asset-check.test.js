import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {inspectAsset,validateAssets,webpInfo,mp3Info} from '../tools/asset-check.mjs';
const base=fileURLToPath(new URL('../',import.meta.url));
const manifest=JSON.parse(await readFile(new URL('../assets-manifest.json',import.meta.url),'utf8'));

test('all committed build assets pass the read-only gate',async()=>{
 const result=await validateAssets({projectRoot:base});
 assert.deepEqual(result.errors,[]);
 assert.equal(result.count,manifest.assets.length);
 assert.ok(result.openingBytes<=manifest.budgets.openingBytes);
 assert.ok(result.totalBytes<=manifest.budgets.totalBytes);
});
test('detect real transparent WebP dimensions and malformed headers',async()=>{
 const actual=await inspectAsset(new URL('../dist/assets/zero-walk.webp',import.meta.url).pathname);
 assert.equal(actual.width,1774);assert.equal(actual.height,887);assert.equal(actual.alpha,true);
 assert.throws(()=>webpInfo(Buffer.alloc(50)),/WebP RIFF/);
 assert.throws(()=>mp3Info(Buffer.alloc(100)),/layer III/);
});
test('reject changed hash, dimensions, budget and atlas metadata without modifying files',async()=>{
 const m=structuredClone(manifest);
 const cover=m.assets.find(a=>a.path==='cover.webp');
 cover.maxBytes=1;cover.width++;cover.sha256='0'.repeat(64);
 const atlas=m.assets.find(a=>a.path==='zero-walk.webp');atlas.grid.edgeTolerancePixels=0;
 const result=await validateAssets({projectRoot:base,manifest:m});
 assert.ok(result.errors.some(e=>e.includes('byte hash changed')));
 assert.ok(result.errors.some(e=>e.includes('expected 1673x941')));
 assert.ok(result.errors.some(e=>e.includes('> 1 bytes')));
 assert.ok(result.errors.some(e=>e.includes('unequal atlas cell')));
});
test('reject unregistered file, missing canonical role and dynamic audio cue',async()=>{
 const m=structuredClone(manifest);
 m.assets=m.assets.filter(a=>!['intro-room.webp','audio/retry.mp3'].includes(a.path));
 const result=await validateAssets({projectRoot:base,manifest:m});
 assert.ok(result.errors.some(e=>e.includes('Unregistered deploy asset: intro-room.webp')));
 assert.ok(result.errors.some(e=>e.includes('Missing canonical asset role: introRoom')));
 assert.ok(result.errors.some(e=>e.includes('Missing dynamic audio cue: audio/retry.mp3')));
});
