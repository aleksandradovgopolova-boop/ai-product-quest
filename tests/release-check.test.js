import test from 'node:test';
import assert from 'node:assert/strict';
import {cp,mkdir,mkdtemp,readFile,rm,symlink,writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {validateRelease} from '../tools/release-check.mjs';

const root=fileURLToPath(new URL('../',import.meta.url)),exec=promisify(execFile);
async function tmp(t){
 const dir=await mkdtemp(path.join(os.tmpdir(),'buildworld-release-'));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 return dir;
}

test('clean release accepts committed game and actual QA staging is denied in temporary checkout',async t=>{
 const dir=await tmp(t);
 for(const folder of ['dist','qa','art','tools'])await cp(path.join(root,folder),path.join(dir,folder),{recursive:true});
 assert.deepEqual((await validateRelease({projectRoot:dir})).errors,[]);
 await exec(process.execPath,[path.join(dir,'tools/qa-stage.mjs')]);
 const staged=await validateRelease({projectRoot:dir});
 for(const name of ['__qa.html','__asset-studio.html','__zoe-rig.js','__zoe-rig.webp']){
  assert.ok(staged.errors.some(e=>e.includes(name)),name);
 }
 await exec(process.execPath,[path.join(dir,'tools/qa-stage.mjs'),'--clean']);
 assert.deepEqual((await validateRelease({projectRoot:dir})).errors,[]);
});

test('shipping tree rejects candidate/orphan source, stale test HTML and symlinks',async t=>{
 const dir=await tmp(t),dist=path.join(dir,'dist');
 await mkdir(path.join(dist,'assets'),{recursive:true});
 await writeFile(path.join(dist,'index.html'),'<link rel="stylesheet" href="style.css"><script type="module" src="app.js"></script>');
 await writeFile(path.join(dist,'app.js'),"import './scene.js';");
 await writeFile(path.join(dist,'scene.js'),'export const scene=true;');
 await writeFile(path.join(dist,'style.css'),'body{}');
 await writeFile(path.join(dist,'assets','cover.webp'),'asset gate validates exact contents separately');
 assert.deepEqual((await validateRelease({projectRoot:dir})).errors,[]);
 await writeFile(path.join(dist,'zoe-rig.js'),'export const unapproved=true;');
 await writeFile(path.join(dist,'zoe-rig-candidate.js'),'export const candidate=true;');
 await writeFile(path.join(dist,'debug.html'),'<html>unapproved page</html>');
 await writeFile(path.join(dir,'private.txt'),'must not enter release');
 await symlink(path.join(dir,'private.txt'),path.join(dist,'assets','private.webp'));
 await symlink(dir,path.join(dist,'loop'));
 const {errors}=await validateRelease({projectRoot:dir});
 assert.ok(errors.some(e=>e.includes('Unreferenced release source: zoe-rig.js')));
 assert.ok(errors.some(e=>e.includes('Forbidden release entry: zoe-rig-candidate.js')));
 assert.ok(errors.some(e=>e.includes('Unexpected release file: debug.html')));
 assert.ok(errors.some(e=>e.includes('Non-regular release entry: assets/private.webp')));
 assert.ok(errors.some(e=>e.includes('Non-regular release entry: loop')));
});

test('a leaked QA page cannot read or change production storage even if clicked programmatically',async()=>{
 const html=await readFile(path.join(root,'qa/pilot-browser.html'),'utf8');
 const script=html.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
 for(const url of ['https://example.test/__qa.html','https://localhost:4173/__qa.html','http://localhost/__qa.html']){
  const run={disabled:false},out={textContent:''},frame={};
  const context={location:new URL(url),document:{querySelector:s=>({'#run':run,'#result':out,'#frame':frame})[s]}};
  Object.defineProperty(context,'localStorage',{get(){throw Error('QA touched storage outside loopback port')}});
  vm.runInNewContext(script,context);
  assert.equal(run.disabled,true,url);
  assert.match(out.textContent,/Production progress is untouched/);
  await run.onclick();
 }
});
