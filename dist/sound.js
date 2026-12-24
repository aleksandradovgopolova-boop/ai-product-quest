// Original assets; no fetch or playback until deliberate interaction.
const KEY='buildworld.audio.v1', CHANNEL_KEY='buildworld.audio.channels.v1';
const cues=new Set(['select','camera','zero','correct','retry','success','artifact','ring','glasses','headphones']);
const rewardCues=new Set(['success','artifact']);
export function parseSoundPrefs(master,raw){
 let music=true,effects=true;
 try{const p=JSON.parse(raw);if(typeof p?.music==='boolean')music=p.music;if(typeof p?.effects==='boolean')effects=p.effects}catch{}
 return {enabled:master!=='off',music,effects}
}
let prefs=parseSoundPrefs(null,null),unlocked=false,music=null,fx=null,fxName=null;
const pool=new Map();
try{prefs=parseSoundPrefs(localStorage.getItem(KEY),localStorage.getItem(CHANNEL_KEY))}catch{}
export const soundEnabled=()=>prefs.enabled;
export const soundPrefs=()=>({...prefs});
function persist(){try{localStorage.setItem(KEY,prefs.enabled?'on':'off');localStorage.setItem(CHANNEL_KEY,JSON.stringify({music:prefs.music,effects:prefs.effects}))}catch{}}
function ensureMusic(){if(!music){music=new Audio('assets/audio/blue-hour.mp3');music.volume=.20;music.loop=true;music.preload='none'}return music}
function playMusic(){if(!prefs.enabled||!prefs.music||!unlocked||document.hidden)return;try{const m=ensureMusic();if(m.paused)m.play().catch(()=>{})}catch{}}
export function unlockSound(){unlocked=true;playMusic()}
export function toggleSound(){prefs.enabled=!prefs.enabled;persist();if(!prefs.enabled){music?.pause();fx?.pause()}else unlockSound();return prefs.enabled}
export function toggleChannel(channel){if(!['music','effects'].includes(channel))return; prefs[channel]=!prefs[channel];persist();if(channel==='music'){if(prefs.music&&prefs.enabled)unlockSound();else music?.pause()}else if(!prefs.effects)fx?.pause()}
export function cue(name){
 if(!prefs.enabled||!prefs.effects||!unlocked||document.hidden||!cues.has(name))return;
 // Reward is not clipped by low-priority UI clicks. Never queue stale cues.
 if(fx&&!fx.paused&&!fx.ended&&rewardCues.has(fxName)&&!rewardCues.has(name))return;
 try{fx?.pause();if(!pool.has(name)){const a=new Audio('assets/audio/'+name+'.mp3');a.preload='none';pool.set(name,a)}
  fx=pool.get(name);fxName=name;fx.currentTime=0;fx.volume=name==='success'?.40:name==='artifact'?.35:name==='retry'?.24:.30;fx.play().catch(()=>{})
 }catch{}
}
if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{if(document.hidden){music?.pause();fx?.pause()}else playMusic()});
