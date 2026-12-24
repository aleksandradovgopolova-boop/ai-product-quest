import {playRig,validateRig,validateClip} from './rig-engine.js';
const part=(sx,sy,sw,sh,dx,dy,dw,dh,flipX=false)=>({sx,sy,sw,sh,dx,dy,dw,dh,flipX});
const arm=part(511,94,176,68,-10,-10,53,20);
const fore=part(46,326,160,73,-10,-11,47,22);
const hand=part(299,303,123,119,-7,-13,27,26);
const bootL=part(36,511,174,170,-25,-8,50,49);
const bootR=part(513,273,172,170,-25,-8,50,49);
export const ZERO_RIG={width:360,height:350,joints:[
 {id:'root',parent:null,x:180,y:163},
 {id:'leftHip',parent:'root',x:-47,y:70,z:0,part:part(557,560,84,85,-12,-12,24,27)},
 {id:'rightHip',parent:'root',x:47,y:70,z:0,part:part(557,560,84,85,-12,-12,24,27)},
 {id:'leftFoot',parent:'leftHip',x:0,y:14,z:1,part:bootL},
 {id:'rightFoot',parent:'rightHip',x:0,y:14,z:1,part:bootR},
 {id:'body',parent:'root',x:0,y:0,angle:0,min:-12,max:12,z:5,part:part(23,50,210,173,-94,-78,188,155)},
 {id:'antenna',parent:'body',x:0,y:-75,min:-20,max:20,z:3,part:part(274,57,184,140,-13,-56,80,61)},
 {id:'leftShoulder',parent:'body',x:-86,y:27,angle:142,min:70,max:220,z:4,part:arm},
 {id:'leftElbow',parent:'leftShoulder',x:36,y:0,angle:-44,min:-115,max:30,z:6,part:fore},
 {id:'leftHand',parent:'leftElbow',x:30,y:0,z:7,part:hand},
 {id:'rightShoulder',parent:'body',x:86,y:27,angle:38,min:-100,max:110,z:4,part:arm},
 {id:'rightElbow',parent:'rightShoulder',x:36,y:0,angle:44,min:-100,max:108,z:6,part:fore},
 {id:'rightHand',parent:'rightElbow',x:30,y:0,z:7,part:hand}
]};
const f=(at,joints)=>({at,joints});
const p=(angle)=>({angle});
export const ZERO_CLIPS={
 idle:{durationMs:1,reducedAt:1,frames:[f(0,{}),f(1,{})]},
 wave:{durationMs:1250,reducedAt:.38,frames:[f(0,{}),f(.15,{body:p(-5),rightShoulder:p(-67),rightElbow:p(-82),antenna:p(7)}),f(.38,{rightShoulder:p(-72),rightElbow:p(-72),rightHand:p(-30)}),f(.52,{rightHand:p(35),rightElbow:p(-56)}),f(.66,{rightHand:p(-30),rightElbow:p(-72)}),f(.8,{rightHand:p(23)}),f(1,{body:p(0),rightShoulder:p(0),rightElbow:p(0),rightHand:p(0),antenna:p(0)})]},
 curious:{durationMs:950,reducedAt:.55,frames:[f(0,{}),f(.3,{body:p(9),antenna:p(-14),leftShoulder:p(24),leftElbow:p(-23)}),f(.68,{body:p(9),antenna:p(-9)}),f(1,{body:p(0),antenna:p(0),leftShoulder:p(0),leftElbow:p(0)})]},
 laugh:{durationMs:1200,reducedAt:.43,frames:[f(0,{}),f(.15,{body:p(-6),antenna:p(12),leftElbow:p(16),rightElbow:p(-16)}),f(.32,{body:p(5),antenna:p(-10)}),f(.49,{body:p(-5),antenna:p(10)}),f(.67,{body:p(4),antenna:p(-8)}),f(.82,{body:p(-2),antenna:p(4)}),f(1,{body:p(0),antenna:p(0),leftElbow:p(0),rightElbow:p(0)})]},
};
validateRig(ZERO_RIG);
for(const clip of Object.values(ZERO_CLIPS))if(!validateClip(ZERO_RIG,clip))throw Error('Invalid Zero clip');
const messages={
 idle:['Ну что, чем займёмся?','So, what are we up to?'],
 wave:['Хей! Ты меня видишь?','Hey! Can you see me?'],
 curious:['Хм. А если попробовать иначе?','Hmm. What if we try it differently?'],
 laugh:['Ха! Это было хорошо.','Ha! That was a good one.']
};
const labels={wave:['Помаши!','Wave!'],curious:['Есть идея','Got an idea'],laugh:['Рассмешить','Make him laugh']};
export function drawFace(ctx,world,action,progress){
 const b=world.body;const mood=progress>0.08&&progress<.94?action:'idle';
 ctx.save();ctx.translate(b.x,b.y);ctx.rotate(b.angle*Math.PI/180);ctx.fillStyle='#ffbf43';ctx.strokeStyle='#ffbf43';ctx.lineWidth=5;ctx.lineCap='round';ctx.lineJoin='round';
 const eye=(x,y,w,h)=>{ctx.beginPath();ctx.roundRect(x,y,w,h,Math.min(5,h/2));ctx.fill()};
 const curve=(x,y,w,h)=>{ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+w/2,y-h,x+w,y);ctx.stroke()};
 if(mood==='laugh'){curve(-53,-25,34,22);curve(19,-25,34,22);ctx.beginPath();ctx.roundRect(-20,-9,40,19,8);ctx.fill()}
 else if(mood==='curious'){eye(-49,-42,25,31);eye(23,-32,25,21);ctx.beginPath();ctx.arc(0,4,7,0,2*Math.PI);ctx.stroke()}
 else if(mood==='wave'){eye(-51,-40,27,28);curve(22,-23,28,18);ctx.beginPath();ctx.moveTo(-19,-4);ctx.quadraticCurveTo(1,17,20,-4);ctx.stroke()}
 else {ctx.beginPath();ctx.moveTo(-54,-33);ctx.lineTo(-17,-38);ctx.quadraticCurveTo(-19,-12,-39,-15);ctx.quadraticCurveTo(-51,-18,-54,-33);ctx.fill();ctx.beginPath();ctx.moveTo(16,-38);ctx.lineTo(53,-33);ctx.quadraticCurveTo(50,-12,30,-15);ctx.quadraticCurveTo(19,-18,16,-38);ctx.fill();ctx.beginPath();ctx.moveTo(-18,0);ctx.quadraticCurveTo(3,14,22,-3);ctx.stroke()}
 ctx.restore();
}
export function renderRigPlayground({locale='ru'}={}){
 const L=(ru,en)=>locale==='ru'?ru:en;
 return `<section class="rig-playground" data-rig-playground aria-label="${L('Поиграть с Зеро','Play with Zero')}"><div class="duet-heading"><h1>${L('Зеро, покажи класс!','Zero, show us what you’ve got!')}</h1><button type="button" class="secondary" data-action="rigClose">${L('На Базу','Back to the Base')}</button></div><div class="rig-stage"><img class="rig-fallback" src="assets/zero-body.webp" alt="" decoding="async"><canvas width="720" height="700" role="img" aria-label="${L('Зеро с жёлтым цифровым лицом','Zero with a yellow digital face')}"></canvas></div><div class="rig-dialogue"><b>${L('Зеро','Zero')}</b><p data-rig-status role="status">${messages.idle[locale==='ru'?0:1]}</p></div><div class="rig-actions" role="group" aria-label="${L('Взаимодействия','Interactions')}">${Object.entries(labels).map(([id,ls])=>`<button class="duet-action" type="button" data-rig-action="${id}" aria-pressed="false" disabled>${ls[locale==='ru'?0:1]}</button>`).join('')}</div></section>`;
}
export function mountRigPlayground(root,{locale='ru',reducedMotion=false,onAction}={}){
 if(!root)return ()=>{};
 const canvas=root.querySelector('canvas'),status=root.querySelector('[data-rig-status]'),buttons=[...root.querySelectorAll('[data-rig-action]')],atlas=new Image(),motion=matchMedia('(prefers-reduced-motion: reduce)');
 let closed=false,cancel=()=>{},action='idle';
 const staticMotion=()=>reducedMotion||motion.matches;
 const run=(id,forceStatic=false)=>{cancel();action=id;cancel=playRig(canvas,{rig:ZERO_RIG,atlas,clip:ZERO_CLIPS[id],reducedMotion:forceStatic||staticMotion(),drawExtras:(ctx,world,pose,t)=>drawFace(ctx,world,id,t)});};
 const changed=()=>{if(root.dataset.rigReady==='true')run(action,motion.matches)};
 const clicked=e=>{const b=e.target.closest('[data-rig-action]');if(!b||b.disabled||!root.contains(b))return;const id=b.dataset.rigAction;if(!Object.hasOwn(labels,id))return;buttons.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));status.textContent=messages[id][locale==='ru'?0:1];run(id);onAction?.()};
 atlas.onload=()=>{if(closed||!root.isConnected)return;if(!canvas.getContext('2d')){atlas.onerror();return}run('idle',true);root.dataset.rigReady='true';buttons.forEach(b=>b.disabled=false)};
 atlas.onerror=()=>{if(closed)return;status.textContent=locale==='ru'?'Зеро на связи. Движения пока не загрузились.':'Zero is here. His movements couldn’t load.'};
 atlas.src='assets/zero-rig.webp';
 root.addEventListener('click',clicked);motion.addEventListener?.('change',changed);
 return ()=>{closed=true;cancel();root.removeEventListener('click',clicked);motion.removeEventListener?.('change',changed);atlas.onload=null;atlas.onerror=null};
}
