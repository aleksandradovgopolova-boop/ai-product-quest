// Duet is an optional side scene; the learning engine must not be affected.
import test from 'node:test';
import assert from 'node:assert/strict';
import {initialDuet,advanceDuet,renderDuet} from '../dist/duet.js';
import {initial,load,start,select,submit,advance,activeMission} from '../dist/model.js';
const beats=['arrival','headphones','highfive','support','idea'];
const localized=(locale,sceneState)=>renderDuet({locale,sceneState});

test('duet starts with arrival, isolated state for every visitor',()=>{
  const first=initialDuet(), second=initialDuet();
  assert.deepEqual(first,{beat:'arrival',revision:0});
  assert.deepEqual(second,first);
  assert.notStrictEqual(first,second);
});

test('duet beats are selectable independently, repeatable, and immutable',()=>{
  let state=Object.freeze(initialDuet());
  for(const beat of [...beats,'highfive','highfive','arrival']){
    const before=JSON.stringify(state);
    const next=advanceDuet(state,beat);
    assert.equal(JSON.stringify(state),before);
    assert.equal(next.beat,beat);
    assert.equal(next.revision,state.revision+1);
    assert.notStrictEqual(next,state);
    state=Object.freeze(next);
  }
});

test('unknown or unsafe beat inputs leave current scene intact',()=>{
  const state=advanceDuet(initialDuet(),'headphones');
  for(const bad of [null,undefined,0,{},[],true,'unknown','__proto__','constructor','<img src=x onerror=alert(1)>']){
    assert.deepEqual(advanceDuet(state,bad),state);
  }
});

test('all five beats render full bilingual UI with actors, working navigation and scene controls',()=>{
  for(const beat of beats){
    const sceneState=advanceDuet(initialDuet(),beat);
    for(const locale of ['ru','en']){
      const html=localized(locale,sceneState);
      assert.equal(typeof html,'string');
      assert.ok(html.includes('duet-actor zoe-actor'),beat+' '+locale+' Zoe');
      assert.ok(html.includes('duet-actor zero-actor'),beat+' '+locale+' Zero');
      assert.match(html,/class="[^"]*duet-stage/);
      assert.match(html,/data-action="world"/);
      assert.match(html,/data-action="briefing"/);
      assert.match(html,/data-action="duetBeat"/);
      for(const action of beats)assert.match(html,new RegExp('data-value="'+action+'"'));
    }
    const ru=localized('ru',sceneState), en=localized('en',sceneState);
    assert.match(ru,/[А-Яа-яЁё]/,beat+' Russian dialogue');
    assert.doesNotMatch(en,/[А-Яа-яЁё]/,beat+' unlocalized English dialogue');
    assert.notEqual(ru,en);
  }
});

test('different beats produce distinct dialogue and preserve meaningful cinematic assets',()=>{
  for(const locale of ['ru','en']){
    const results=beats.map(beat=>localized(locale,advanceDuet(initialDuet(),beat)));
    assert.equal(new Set(results).size,beats.length);
    assert.match(results[1],/assets\/duet-headphones\.webp/);
    assert.match(results[2],/assets\/duet-highfive\.webp/);
    assert.match(results[3],/assets\/duet-support\.webp/);
  }
});

test('duet renderer handles untrusted scene values without injecting user data',()=>{
  const marker='<img src=x onerror=alert(123456789)>';
  const forged={beat:marker,revision:marker};
  const html=localized(marker,forged);
  assert.equal(typeof html,'string');
  assert.ok(!html.includes(marker));
  assert.doesNotMatch(html,/onerror=|alert\(123456789\)/);
  assert.match(html,/data-action="world"/);
});

test('replay and skip/leave links do not grant XP, alter attempts, or change completed/mastered IDs',()=>{
  let learning=start(initial());
  const mission=activeMission(learning);
  for(const q of mission.questions){
    learning=select(learning,q.correct);
    learning=submit(learning);
    learning=advance(learning);
  }
  assert.ok(learning.xp>0);
  const stored=JSON.stringify(learning), checkpoint=load(stored);
  let sceneState=initialDuet();
  for(const beat of [...beats,...beats]){
    sceneState=advanceDuet(sceneState,beat);
    const html=localized('ru',sceneState);
    assert.match(html,/data-action="world"/);
    assert.match(html,/data-action="briefing"/);
    assert.doesNotMatch(html,/data-action="(?:start|submit|advance|recallSubmit|reset|retry)"/);
  }
  assert.equal(JSON.stringify(learning),stored);
  assert.deepEqual(load(stored),checkpoint);
});

test('invalid persisted/ephemeral scene state falls back, revision stays safe through rollover',()=>{
  for(const bad of [null,'bad',{}, {beat:'unknown',revision:-2},{beat:'constructor',revision:NaN},{beat:'<script>',revision:Infinity}]){
    assert.deepEqual(advanceDuet(bad,'unknown'),initialDuet());
  }
  assert.deepEqual(advanceDuet({beat:'arrival',revision:Number.MAX_SAFE_INTEGER},'headphones'),{beat:'headphones',revision:0});
});

test('every beat has deterministic actor motion pair and exactly one pressed scene control',()=>{
  const poses={
    arrival:['walk','walk'],
    headphones:['laugh','wave'],
    highfive:['highfive','highfive'],
    support:['wave','idle'],idea:['wave','idle']
  };
  for(const beat of beats){
    const html=localized('en',advanceDuet(initialDuet(),beat));
    for(const [i,actor] of ['zoe','zero'].entries())assert.match(html,new RegExp('class="duet-actor '+actor+'-actor" data-motion="'+poses[beat][i]+'"'));
    assert.equal((html.match(/aria-pressed="true"/g)||[]).length,1);
    assert.match(html,new RegExp('data-value="'+beat+'" aria-pressed="true"'));
    assert.match(html,/aria-live="polite"/);
  }
});
