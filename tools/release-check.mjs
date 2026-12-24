// Read-only shipping boundary. The asset gate owns hashes/format/byte budgets;
// this gate refuses QA files, non-regular entries and unreferenced runtime code.
import {lstat,readdir,readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here=fileURLToPath(new URL('../',import.meta.url));
const reserved=/^(?:qa|candidate|draft|source|reference|master)(?:-|$)|(?:^|[-.])(?:candidate|draft|master)(?:[-.]|$)/i;
const safe=/^[a-z0-9]+(?:-[a-z0-9]+)*(?:\.[a-z0-9]+)?$/;
const runtime=/\.(?:js|css)$/;
const asset=/\.(?:webp|mp3)$/;

function references(file,source){
 const refs=[];
 if(file==='index.html'){
  for(const m of source.matchAll(/\b(?:href|src)\s*=\s*["']([^"']+\.(?:js|css))["']/g))refs.push(m[1]);
 }else if(file.endsWith('.js')){
  for(const m of source.matchAll(/^\s*(?:import|export)\s+(?:[^;'"]*?\s+from\s*)?["']([^"']+)["']/gm))refs.push(m[1]);
  for(const m of source.matchAll(/\bimport\(\s*["']([^"']+)["']\s*\)/g))refs.push(m[1]);
 }else{
  for(const m of source.matchAll(/@import\s+(?:url\(\s*)?["']([^"']+)["']/g))refs.push(m[1]);
 }
 return refs;
}

export async function validateRelease({projectRoot=here}={}){
 const errors=[],root=path.join(projectRoot,'dist'),files=new Set(),code=new Map();
 let stat;
 try{stat=await lstat(root)}catch(e){return {errors:['Missing release directory: dist'],count:0}}
 if(!stat.isDirectory()||stat.isSymbolicLink())return {errors:['dist must be a regular directory, not a symlink'],count:0};
 async function walk(dir,prefix=''){
  for(const entry of await readdir(dir,{withFileTypes:true})){
   const rel=prefix+entry.name,full=path.join(dir,entry.name);
   if(!safe.test(entry.name)||reserved.test(entry.name)||entry.name.startsWith('__')){
    errors.push('Forbidden release entry: '+rel);continue;
   }
   if(entry.isSymbolicLink()||(!entry.isDirectory()&&!entry.isFile())){
    errors.push('Non-regular release entry: '+rel);continue;
   }
   if(entry.isDirectory()){await walk(full,rel+'/');continue}
   files.add(rel);
   if(rel.startsWith('assets/')){
    if(!asset.test(rel))errors.push('Unexpected release asset: '+rel);
   }else if(rel==='index.html'||runtime.test(rel)){
    code.set(rel,await readFile(full,'utf8'));
   }else errors.push('Unexpected release file: '+rel);
  }
 }
 await walk(root);
 if(!code.has('index.html'))errors.push('Missing release entry: index.html');
 if(!code.has('app.js'))errors.push('Missing release entry: app.js');
 if(![...files].some(f=>f.startsWith('assets/')))errors.push('Missing release assets');
 // A fresh file is shipping code only when connected to the actual entry.
 // An accidental atlas source/candidate or development script cannot ride along
 // as a freestanding .js/.css file. Literal imports are the runtime contract.
 const visited=new Set();
 function visit(file){
  if(visited.has(file))return;
  visited.add(file);
  const source=code.get(file);
  if(source===undefined)return;
  for(const spec of references(file,source)){
   if(file.endsWith('.js')&&!spec.startsWith('./')&&!spec.startsWith('../')){
    errors.push(file+': unsupported runtime import '+spec);continue;
   }
   if(spec.startsWith('/')||/^[a-z]+:/i.test(spec)){
    errors.push(file+': non-local runtime reference '+spec);continue;
   }
   const target=path.posix.normalize(path.posix.join(path.posix.dirname(file),spec));
   if(!code.has(target)){errors.push(file+': missing runtime reference '+spec);continue}
   visit(target);
  }
 }
 visit('index.html');
 for(const file of code.keys())if(!visited.has(file))errors.push('Unreferenced release source: '+file);
 return {errors:[...new Set(errors)],count:files.size};
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  const result=await validateRelease();
  for(const e of result.errors)console.error('FAIL '+e);
  console.log(`${result.errors.length?'FAIL':'PASS'}: ${result.count} regular release files`);
  if(result.errors.length)process.exitCode=1;
 }catch(e){console.error('FAIL '+e.message);process.exitCode=1}
}
