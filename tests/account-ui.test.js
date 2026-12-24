import test from 'node:test';
import assert from 'node:assert/strict';
import {renderAccount} from '../dist/account-ui.js';
test('MVP account sign-in UI exposes only Google and GitHub in both languages',()=>{
 for(const locale of ['ru','en']){
  const html=renderAccount({locale,configured:true,phase:'email',canOAuth:true,canRemember:true});
  assert.match(html,/data-action="accountGoogle"/);assert.match(html,/data-action="accountGithub"/);
  assert.doesNotMatch(html,/accountSend|accountVerify|account-email|account-code/);
  assert.match(html,/data-account-field="remember"/);
 }
});
test('unsupported browser has no ineffective sign-in controls',()=>{
 const html=renderAccount({locale:'en',configured:true,canOAuth:false,phase:'email'});
 assert.doesNotMatch(html,/accountGoogle|accountGithub/);
 assert.match(html,/unavailable/);
});
test('expired account avoids profile mutation and offers keeping durable pending data',()=>{
 const html=renderAccount({locale:'en',configured:true,session:{user:{email:'test@example.com'}},phase:'active',expired:true,dirty:true,durable:true});
 assert.doesNotMatch(html,/accountProfile|accountSync/);assert.match(html,/accountLeavePending/);
});
