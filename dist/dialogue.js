// Single cancellable reveal controller. Screen readers receive the full line separately.
export function createDialoguePlayer(){
 let frame=null,target=null,full='',active=false;
 const cancel=()=>{if(frame!==null)cancelAnimationFrame(frame);frame=null;target=null;full='';active=false};
 const complete=()=>{if(!active)return false;if(frame!==null)cancelAnimationFrame(frame);frame=null;if(target?.isConnected)target.textContent=full;active=false;return true};
 function start(node,{instant=false}={}){cancel();if(!node)return;target=node;full=node.textContent;const chars=Array.from(full);if(instant||chars.length<12)return;active=true;node.textContent=chars.slice(0,5).join('');const began=performance.now(),duration=Math.min(1450,chars.length*25);const tick=now=>{if(!target?.isConnected){cancel();return}const count=Math.min(chars.length,5+Math.floor((chars.length-5)*(now-began)/duration));target.textContent=chars.slice(0,count).join('');if(count>=chars.length){active=false;frame=null;return}frame=requestAnimationFrame(tick)};frame=requestAnimationFrame(tick)}
 return {start,cancel,complete};
}
export function dialogueKey(e){
 if(e.defaultPrevented||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return null;
 const t=e.target,control=t?.closest?.('button,a,input,select,textarea,[contenteditable="true"]');
 if(control&&!control.matches('[data-action="storyNext"],[data-action="storyInspect"],[data-action="storyFinish"],[data-action="coverPlay"]'))return null;
 if(e.key==='Enter'||e.key===' '||e.key==='ArrowRight')return 'next';
 if(e.key==='ArrowLeft')return 'back';
 return null;
}
