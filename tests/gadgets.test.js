import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gadgetContext,renderGadgetBay,pulseButton,remixButton} from '../dist/gadgets.js';
import {gameDock} from '../dist/game-shell.js';
test('gear is a separate action, not a selected view',()=>{
 const dock=gameDock({locale:'ru',view:'mission'});
 assert.equal((dock.match(/class="dock-item/g)||[]).length,5);
 assert.match(dock,/data-action="gearOpen"[^>]+aria-haspopup="dialog"/);
 assert.equal((dock.match(/aria-current="page"/g)||[]).length,1);
});
test('Pulse available only for an unanswered live mission, no extra economy',()=>{
 const base={view:'mission',feedback:null,completed:[]};
 assert.equal(gadgetContext(base).scan,true);
 assert.equal(gadgetContext({...base,feedback:'wrong'}).scan,false);
 assert.equal(gadgetContext({...base,view:'world'}).scan,false);
 assert.equal(gadgetContext(base).archive,false);
});
test('Remix opens a valid earned artifact and never creates one automatically',()=>{
 const data={view:'receipt',feedback:null,completed:['a'],lastCompleted:'a',canEdit:true};
 assert.equal(gadgetContext(data).artifact,'a');
 assert.equal(gadgetContext({...data,completed:[]}).artifact,null);
 assert.equal(gadgetContext({...data,canEdit:false}).artifact,null);
 assert.equal(gadgetContext({...data,view:'mission'}).artifact,null);
});
test('both localized gadgets have functional actions, with clear unavailable states',()=>{
 for(const locale of ['ru','en']){
  const context=gadgetContext({view:'world',completed:[]});
  const html=renderGadgetBay({locale,context,notes:0,hint:false});
  assert.match(html,/data-action="gearHint" disabled/);
  assert.match(html,/data-action="gearArchive"\s*>/);
  assert.match(html,/aria-labelledby="gadget-bay-title"/);
  assert.match(pulseButton({locale,enabled:true,active:true}),/aria-pressed="true"/);
  assert.match(remixButton({locale,id:'discovery.user-interview',saved:false}),/data-value="discovery.user-interview"/);
 }
});
