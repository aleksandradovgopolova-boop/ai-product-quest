import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gadgetContext,renderGadgetBay,wearableActions,headphonesButton,wearableBrief,gadgets} from '../dist/gadgets.js';
import {wearableContent,linkRoles,prismLayers} from '../dist/wearable-content.js';
import {chapters} from '../dist/chapters.js';
import {gameDock} from '../dist/game-shell.js';
test('gear is separate from five-slot navigation',()=>{
 const dock=gameDock({locale:'ru',view:'mission'});
 assert.equal((dock.match(/class="dock-item/g)||[]).length,5);
 assert.match(dock,/data-action="gearOpen"[^>]+aria-haspopup="dialog"/);
});
test('tools are available during unanswered missions only; headphones read-only in mission',()=>{
 const base={view:'mission',feedback:null,completed:[]};
 assert.equal(gadgetContext(base).scan,true);
 assert.equal(gadgetContext({...base,feedback:'wrong'}).scan,false);
 assert.equal(gadgetContext({...base,view:'world'}).scan,false);
 assert.equal(gadgetContext(base).archive,false);
});
test('all three devices ordinary localized names and no artificial economy',()=>{
 assert.deepEqual(Object.values(gadgets).map(x=>x.ru),['Кольцо','Очки','Наушники']);
 for(const locale of ['ru','en']){
  const context=gadgetContext({view:'world',completed:[]});
  const html=renderGadgetBay({locale,context});
  assert.match(html,/data-value="ring" disabled/);
  assert.match(html,/data-value="glasses" disabled/);
  assert.match(html,/data-value="headphones"/);
  assert.match(html,/aria-labelledby="gadget-bay-title"/);
  assert.match(wearableActions({locale,enabled:true,active:true}),/data-value="ring"/);
  assert.match(headphonesButton({locale,id:'discovery.user-interview',saved:false}),/data-value="discovery.user-interview"/);
 }
});
test('four chapter-specific sets of authored agent briefs and evidence layers, RU/EN',()=>{
 for(const c of chapters)for(const locale of ['ru','en']){
  const roles=Object.keys(linkRoles).map(r=>wearableBrief(c.id,r,locale));
  assert.equal(new Set(roles).size,3);assert.ok(roles.every(Boolean));
  const layers=Object.keys(prismLayers).map(k=>wearableContent[c.id].prism[k][locale]);
  assert.equal(new Set(layers).size,3);assert.ok(layers.every(Boolean));
 }
});
