#!/usr/bin/env node
// Read-only asset gate. Uses only Node's built-in modules; no network and no writes.
import {promises as fs} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';

const root=fileURLToPath(new URL('../',import.meta.url));
const requiredRoles=['cover','world','introRoom','baseRoom','zoePortrait','zeroPortrait','zoeWalk','zeroWalk','wearables','dock','music'];
const validPath=s=>typeof s==='string'&&/^(?:[a-z0-9]+(?:-[a-z0-9]+)*\/)*[a-z0-9]+(?:-[a-z0-9]+)*\.(?:webp|mp3)$/.test(s);
const uint=n=>Number.isSafeInteger(n)&&n>0;

// WebP container dimensions, independent of the host's installed codecs.
// Supports lossy, lossless, and extended WebP headers. Validates RIFF/chunk bounds.
export function webpInfo(buf){
 if(buf.length<20||buf.toString('ascii',0,4)!=='RIFF'||buf.toString('ascii',8,12)!=='WEBP'||buf.readUInt32LE(4)+8!==buf.length)throw Error('invalid WebP RIFF length/signature');
 let extended=null,frame=null;
 for(let i=12;i<buf.length;){
  if(i+8>buf.length)throw Error('truncated WebP chunk header');
  const kind=buf.toString('ascii',i,i+4),size=buf.readUInt32LE(i+4),o=i+8,end=o+size,advance=end+(size%2);
  if(advance>buf.length)throw Error('truncated WebP chunk body');
  if(kind==='VP8X'){
   if(size!==10)throw Error('invalid VP8X chunk length');
   extended={width:buf.readUIntLE(o+4,3)+1,height:buf.readUIntLE(o+7,3)+1,alpha:!!(buf[o]&16),animated:!!(buf[o]&2)};
  }
  if(kind==='VP8 '){
   if(size<10||buf[o+3]!==0x9d||buf[o+4]!==1||buf[o+5]!==0x2a)throw Error('invalid VP8 frame signature');
   frame={width:buf.readUInt16LE(o+6)&0x3fff,height:buf.readUInt16LE(o+8)&0x3fff,alpha:false,animated:false};
  }
  if(kind==='VP8L'){
   if(size<5||buf[o]!==0x2f)throw Error('invalid VP8L frame signature');
   const bits=buf.readUInt32LE(o+1);
   frame={width:(bits&0x3fff)+1,height:((bits>>>14)&0x3fff)+1,alpha:!!(bits&(1<<28)),animated:false};
  }
  i=advance;
 }
 const result=extended??frame;
 if(!result||!uint(result.width)||!uint(result.height))throw Error('WebP image dimensions missing');
 if(!result.animated&&!frame)throw Error('WebP image frame missing');
 if(extended&&frame&&(extended.width!==frame.width||extended.height!==frame.height))throw Error('WebP canvas / frame dimensions differ');
 return result;
}

// The deliverable is an MPEG layer III stream; verify an ID3v2 start (if any)
// followed by a plausible layer III frame. This is not audio-quality analysis.
export function mp3Info(buf){
 let o=0;
 if(buf.toString('ascii',0,3)==='ID3'){
  if(buf.length<10||[...buf.subarray(6,10)].some(n=>n&0x80))throw Error('invalid ID3 header');
  o=10+[...buf.subarray(6,10)].reduce((sum,n)=>sum*128+n,0)+(buf[5]&0x10?10:0);
 }
 if(o+4>buf.length||buf[o]!==0xff||(buf[o+1]&0xe0)!==0xe0||((buf[o+1]>>3)&3)===1||((buf[o+1]>>1)&3)!==1||[0,15].includes(buf[o+2]>>4)||((buf[o+2]>>2)&3)===3)throw Error('MPEG layer III frame missing or invalid');
 return {format:'mp3'};
}
export async function inspectAsset(file){
 const data=await fs.readFile(file),common={bytes:data.length,sha256:createHash('sha256').update(data).digest('hex')};
 if(file.endsWith('.webp'))return {...common,...webpInfo(data)};
 if(file.endsWith('.mp3'))return {...common,...mp3Info(data)};
 throw Error('unsupported asset format');
}

async function filesBelow(dir,prefix=''){
 const files=[];
 for(const item of await fs.readdir(dir,{withFileTypes:true})){
  const rel=prefix+item.name;
  if(item.isDirectory())files.push(...await filesBelow(path.join(dir,item.name),rel+'/'));
  else files.push({rel,regular:item.isFile()});
 }
 return files;
}

export async function validateAssets({projectRoot=root,manifest}={}){
 manifest??=JSON.parse(await fs.readFile(path.join(projectRoot,'assets-manifest.json'),'utf8'));
 const errors=[],warnings=[],assetsDir=path.join(projectRoot,'dist','assets'),dist=path.join(projectRoot,'dist');
 if(manifest.schema!==1||!Array.isArray(manifest.assets))throw Error('unsupported asset manifest schema');
 const files=new Map((await filesBelow(assetsDir)).map(f=>[f.rel,f]));
 const registry=new Map(),sizes=new Map();
 for(const entry of manifest.assets){
  if(!validPath(entry.path)){errors.push('Unsafe/unrecognized asset path: '+entry.path);continue}
  if(registry.has(entry.path)){errors.push('Duplicate manifest path: '+entry.path);continue}
  registry.set(entry.path,entry);
  if(!files.get(entry.path)?.regular){errors.push('Missing or non-regular asset: '+entry.path);continue}
  if(!uint(entry.maxBytes)||!/^[a-f0-9]{64}$/.test(entry.sha256??'')){errors.push('Invalid byte budget/hash: '+entry.path);continue}
  try{
   const actual=await inspectAsset(path.join(assetsDir,entry.path));sizes.set(entry.path,actual.bytes);
   if(actual.bytes>entry.maxBytes)errors.push(`${entry.path}: ${actual.bytes} > ${entry.maxBytes} bytes`);
   if(actual.sha256!==entry.sha256)errors.push(`${entry.path}: byte hash changed; review and register the replacement`);
   if(entry.path.endsWith('.webp')){
    if(!uint(entry.width)||!uint(entry.height)||entry.width!==actual.width||entry.height!==actual.height)errors.push(`${entry.path}: expected ${entry.width}x${entry.height}, got ${actual.width}x${actual.height}`);
    if(typeof entry.alpha!=='boolean'||actual.alpha!==entry.alpha)errors.push(`${entry.path}: alpha changed or missing from manifest`);
    if(actual.animated)errors.push(`${entry.path}: unexpected animated WebP; use shared plate and sprite controls`);
   }else if(!['effect','music'].includes(entry.kind))errors.push(entry.path+': audio kind must be effect or music');
   if(entry.kind==='atlas'&&(!entry.grid||actual.alpha!==true))errors.push(entry.path+': atlas requires grid metadata and transparent artwork');
   if(entry.grid){
    const {columns,rows,edgeTolerancePixels=0,frames}=entry.grid;
    if(!entry.path.endsWith('.webp')||!uint(columns)||!uint(rows)||!Number.isFinite(edgeTolerancePixels)||edgeTolerancePixels<0||edgeTolerancePixels>0.5||!Array.isArray(frames)||frames.length!==columns*rows||frames.some(f=>typeof f!=='string'||!f.trim()))errors.push(entry.path+': invalid atlas metadata');
    else if(actual.width/columns-Math.floor(actual.width/columns)>edgeTolerancePixels||actual.height/rows-Math.floor(actual.height/rows)>edgeTolerancePixels)errors.push(entry.path+': unequal atlas cell dimensions exceed documented tolerance');
    else if(actual.width%columns||actual.height%rows)warnings.push(entry.path+': fractional atlas cell(s), existing tolerance; inspect seams before replacing');
   }
  }catch(e){errors.push(entry.path+': '+e.message)}
 }
 for(const [rel] of files)if(!registry.has(rel))errors.push('Unregistered deploy asset: '+rel);
 for(const role of requiredRoles){
  const target=manifest.canonical?.[role];if(!registry.has(target)||!sizes.has(target))errors.push('Missing canonical asset role: '+role);
 }
 // Verify literal relative asset references in shipping source. Dynamic cue
 // names must be declared below since concatenations are not literal references.
 const literalRefs=new Set();
 for(const {rel,regular} of await filesBelow(dist)){
  if(!regular||rel.startsWith('assets/')||! /\.(?:js|mjs|css|html)$/.test(rel))continue;
  const source=await fs.readFile(path.join(dist,rel),'utf8');
  for(const match of source.matchAll(/(?:^|[^a-zA-Z0-9_\/-])assets\/([a-z0-9_./-]+\.(?:webp|mp3|png|jpg|jpeg|gif|svg|ogg|wav))/gi)){
   literalRefs.add(match[1]);
   if(!registry.has(match[1]))errors.push(`${rel}: unregistered literal asset ${match[1]}`);
  }
 }
 // Dynamic audio cue registry is the source of truth in sound.js; no executing code.
 const soundSource=await fs.readFile(path.join(dist,'sound.js'),'utf8');
 const cueDeclaration=soundSource.match(/const\s+cues\s*=\s*new Set\(\[([^\]]*)\]\)/);
 if(!cueDeclaration)errors.push('Cannot discover sound.js cue registry: update asset checker for new registry format');
 else for(const [,cue] of cueDeclaration[1].matchAll(/['"]([a-z0-9-]+)['"]/g)){
  const rel='audio/'+cue+'.mp3';literalRefs.add(rel);if(!registry.has(rel)||!sizes.has(rel))errors.push('Missing dynamic audio cue: '+rel);
 }
 for(const entry of manifest.assets)if(!literalRefs.has(entry.path))warnings.push('No direct shipping reference: '+entry.path+' (keep only if intentional)');
 let totalBytes=0;for(const size of sizes.values())totalBytes+=size;
 if(!uint(manifest.budgets?.totalBytes)||totalBytes>manifest.budgets.totalBytes)errors.push('Total asset bytes exceeds budget: '+totalBytes);
 const opening=manifest.budgets?.openingAssets;
 let openingBytes=0;
 if(!Array.isArray(opening)||!opening.length||new Set(opening).size!==opening.length)errors.push('Opening asset list missing or duplicate');
 else for(const key of opening){
  if(!sizes.has(key))errors.push('Opening asset missing: '+key);
  openingBytes+=sizes.get(key)??0;
 }
 if(!uint(manifest.budgets?.openingBytes)||openingBytes>manifest.budgets.openingBytes)errors.push('Registered opening assets exceed budget: '+openingBytes);
 return {errors:[...new Set(errors)],warnings,count:sizes.size,totalBytes,openingBytes};
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  if(process.argv[2]==='--inspect'){
   if(!process.argv[3]||process.argv.length!==4)throw Error('Usage: node tools/asset-check.mjs --inspect dist/assets/<file>');
   console.log(JSON.stringify(await inspectAsset(path.resolve(process.argv[3])),null,2));
  }else{
   const r=await validateAssets();
   for(const w of r.warnings)console.warn('WARN '+w);
   for(const e of r.errors)console.error('FAIL '+e);
   console.log(`${r.errors.length?'FAIL':'PASS'}: ${r.count} registered assets · ${r.totalBytes} bytes · ${r.openingBytes} registered opening bytes`);
   if(r.errors.length)process.exitCode=1;
  }
 }catch(e){console.error('FAIL '+e.message);process.exitCode=1}
}
