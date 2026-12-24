// Optional original sound assets. No requests before consent-by-interaction; no audio blocking UI.
const KEY='buildworld.audio.v1';
const cues=new Set(['select','camera','zero','correct','retry','success']);
let enabled=true,unlocked=false,music=null,fx=null;
try{enabled=localStorage.getItem(KEY)!=='off'}catch{}
export const soundEnabled=()=>enabled;
function ensureMusic(){if(!music){music=new Audio('assets/audio/blue-hour.mp3');music.volume=.28;music.loop=true;music.preload='none'}return music}
function playMusic(){if(!enabled||!unlocked||document.hidden)return;try{ensureMusic().play().catch(()=>{})}catch{}}
export function unlockSound(){unlocked=true;playMusic()}
export function toggleSound(){enabled=!enabled;try{localStorage.setItem(KEY,enabled?'on':'off')}catch{}if(!enabled){music?.pause();fx?.pause()}else unlockSound();return enabled}
export function cue(name){if(!enabled||!unlocked||document.hidden||!cues.has(name))return;try{fx?.pause();fx=new Audio('assets/audio/'+name+'.mp3');fx.volume=name==='success'?.46:.36;fx.play().catch(()=>{})}catch{}}
document.addEventListener('visibilitychange',()=>{if(document.hidden){music?.pause();fx?.pause()}else playMusic()});
