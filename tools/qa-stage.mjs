import {copyFileSync,existsSync,readFileSync,unlinkSync,constants} from 'node:fs';
const entries=[['pilot-browser.html','__qa.html'],['asset-studio.html','__asset-studio.html']].map(([src,dst])=>[new URL('../qa/'+src,import.meta.url),new URL('../dist/'+dst,import.meta.url)]);
entries.push([new URL('../art/rigs/zoe-rig.js',import.meta.url),new URL('../dist/__zoe-rig.js',import.meta.url)],[new URL('../art/rigs/zoe-rig.webp',import.meta.url),new URL('../dist/__zoe-rig.webp',import.meta.url)]);
const clean=process.argv.includes('--clean');
for(const [src,dst] of entries){
 if(existsSync(dst)&&!readFileSync(dst).equals(readFileSync(src))){
  console.error('Refusing to overwrite or remove modified QA file: '+dst.pathname);process.exit(1);
 }
}
for(const [src,dst] of entries){
 if(clean){if(existsSync(dst))unlinkSync(dst)}
 else if(!existsSync(dst))copyFileSync(src,dst,constants.COPYFILE_EXCL);
}
console.log(clean?'Development QA pages removed.':'Development QA pages staged; run the normal local preview.');
