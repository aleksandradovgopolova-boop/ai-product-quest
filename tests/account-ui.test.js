import test from 'node:test';
import assert from 'node:assert/strict';
import {renderAccount} from '../dist/account-ui.js';
test('MVP account sign-in UI exposes only Google and GitHub in both languages',()=>{
 for(const locale of ['ru','en']){
  const html=renderAccount({locale,configured:true,phase:'email',canOAuth:true,canRemember:true});
  assert.match(html,/data-action="accountGoogle"/);assert.match(html,/data-action="accountGithub"/);assert.match(html,locale==='ru'?/aria-label="Закрыть"/:/aria-label="Close"/);
  assert.doesNotMatch(html,/accountSend|accountVerify|account-email|account-code/);
  assert.match(html,/data-account-field="remember"/);
  assert.match(html,/Supabase/);assert.match(html,locale==='ru'?/Можно играть без аккаунта/:/You can play without an account/);
  const live=renderAccount({locale,configured:true,phase:'email',canOAuth:true,enabledProviders:['github']});
  assert.doesNotMatch(live,/data-action="accountGoogle"/);
  assert.match(live,/data-action="accountGithub"/);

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

test('unsaved editor changes block destructive or redirect actions but allow project return and backup',()=>{
 for(const locale of ['ru','en']){
  const signed=renderAccount({locale,configured:true,session:{user:{email:'me@example.com'}},phase:'active',unsavedEdits:true,dirty:true,durable:true,conflict:true,cloudChoice:true,discard:true});
  for(const action of ['accountLogout','accountLeavePending','accountDiscardConfirm','accountUseCloudAsk','accountUseCloudConfirm'])assert.match(signed,new RegExp('data-action="'+action+'" disabled'));
  assert.match(signed,/data-action="accountReturnProject"\s*>/);assert.match(signed,/data-action="storageBackup"\s*>/);
  const guest=renderAccount({locale,configured:true,phase:'email',canOAuth:true,unsavedEdits:true});
  assert.match(guest,/data-action="accountGoogle" disabled/);assert.match(guest,/data-action="accountGithub" disabled/);
  const choose=renderAccount({locale,configured:true,phase:'choose',unsavedEdits:true});
  assert.doesNotMatch(choose,/data-action="accountLogout" disabled/);
 }
});
test('unreadable account draft export appears only on explicit availability',()=>{
 const args={locale:'en',configured:true,session:{user:{email:'me@example.com'}},phase:'error'};
 assert.doesNotMatch(renderAccount(args),/accountRawBackup/);
 assert.match(renderAccount({...args,recoveryRaw:true}),/data-action="accountRawBackup"/);
 for(const locale of ['ru','en']){
  assert.doesNotMatch(renderAccount({...args,locale}),/data-action="accountCloudBackup"/);
  assert.match(renderAccount({...args,locale,cloudRecovery:true}),/data-action="accountCloudBackup"/);
  assert.doesNotMatch(renderAccount({...args,locale,session:null,cloudRecovery:true}),/data-action="accountCloudBackup"/);
  assert.match(renderAccount({...args,locale,cloudRecovery:true,busy:true}),/data-action="accountCloudBackup" disabled/);
 }
});

test('failed remembered sign-in has an explicit localized local-only recovery action',()=>{
 for(const locale of ['ru','en']){
  const args={locale,configured:true,phase:'restore-error'};
  assert.doesNotMatch(renderAccount(args),/accountForgetRestore/);
  const html=renderAccount({...args,canForgetRestore:true});
  assert.match(html,/data-action="accountForgetRestore"\s*>/);
  assert.match(html,locale==='ru'?/Серверная сессия не будет отозвана/:/server session will not be revoked/);
  assert.match(renderAccount({...args,canForgetRestore:true,busy:true}),/data-action="accountForgetRestore" disabled/);
  assert.doesNotMatch(renderAccount({...args,canForgetRestore:true,session:{user:{}}}),/accountForgetRestore/);
 }
});

test('archive recovery requires both a readable cloud version and unreadable local draft; confirmation is explicit',()=>{
 for(const locale of ['ru','en']){
  const args={locale,configured:true,session:{user:{email:'me@example.com'}},phase:'error'};
  assert.doesNotMatch(renderAccount({...args,recoveryRaw:true,canArchiveDraft:true}),/accountArchiveAsk/);
  const both={...args,recoveryRaw:true,cloudRecovery:true,canArchiveDraft:true};
  assert.match(renderAccount(both),/accountArchiveAsk/);assert.doesNotMatch(renderAccount(both),/accountArchiveConfirm/);
  assert.match(renderAccount({...both,recoveryChoice:true}),/accountArchiveConfirm/);
  assert.match(renderAccount({...both,recoveryChoice:true,unsavedEdits:true}),/accountArchiveConfirm" disabled/);
  assert.doesNotMatch(renderAccount({...both,session:null,recoveryChoice:true}),/accountArchiveAsk|accountArchiveConfirm/);
  assert.match(renderAccount({...args,phase:'active',archivedDraft:true}),/accountArchivedBackup/);
 }
});

test('account export and pilot deletion guidance are localized, require live account, and never imply automatic deletion',()=>{
 for(const locale of ['ru','en']){
  const args={locale,configured:true,session:{user:{email:'me@example.com'}},phase:'active'};
  assert.match(renderAccount(args),/data-action="accountDataExport"\s*>/);
  assert.match(renderAccount({...args,phase:'error'}),/data-action="accountDataExport"\s*>/);
  assert.match(renderAccount({...args,busy:true}),/data-action="accountDataExport" disabled/);
  for(const patch of [{session:null},{expired:true},{configured:false},{phase:'choose'}])assert.doesNotMatch(renderAccount({...args,...patch}),/accountDataExport/);
  assert.match(renderAccount(args),locale==='ru'?/пригласившему тебя модератору/:/moderator who invited you/);
  assert.doesNotMatch(renderAccount(args),/data-action="accountDelete"/);
 }
});
