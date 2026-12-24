import {readFileSync,writeFileSync} from 'node:fs';
import {motionCatalogCSS} from '../dist/motion-catalog.js';
const file=new URL('../dist/motion-catalog.css',import.meta.url);
const css='/* Generated from motion-catalog.js. Run npm run motion:build; do not edit. */\n'+motionCatalogCSS();
if(process.argv.includes('--check')){
 if(readFileSync(file,'utf8')!==css){console.error('Motion CSS is stale. Run npm run motion:build.');process.exitCode=1}
 else console.log('Motion CSS matches catalog.');
}else{writeFileSync(file,css);console.log('Motion CSS generated.')}
