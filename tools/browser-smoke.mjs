// Real Chromium smoke of the existing isolated loopback-only harness.
// Native Node 22+ CDP WebSocket; no package installation, persistent profile,
// project build/deployment, OAuth, or external network access.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { access, lstat, mkdtemp, readFile, realpath, rm } from 'node:fs/promises';
import { constants, createReadStream } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as wait } from 'node:timers/promises';

const root=fileURLToPath(new URL('../',import.meta.url));
const dist=path.join(root,'dist'), qa=path.join(root,'qa','pilot-browser.html');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.mp3':'audio/mpeg'};
const browserCandidates=process.env.CHROME_BIN?[process.env.CHROME_BIN]:['google-chrome-stable','google-chrome','chromium','chromium-browser','chrome'];
const timeout=Number(process.env.BROWSER_SMOKE_TIMEOUT_MS||180000);
let server, browser, profile, cdp, interrupted=false;
const kill=()=>{interrupted=true;browser?.kill('SIGTERM');cdp?.close();server?.closeAllConnections();};
process.once('SIGINT',kill);
process.once('SIGTERM',kill);

async function findBrowser(){
 for(const name of browserCandidates){
  const candidates=path.isAbsolute(name)||name.includes(path.sep)?[path.resolve(name)]:String(process.env.PATH||'').split(path.delimiter).filter(Boolean).map(dir=>path.join(dir,name));
  for(const candidate of candidates){
   try{await access(candidate,constants.X_OK);return candidate}catch{}
  }
 }
 throw new Error('Chromium/Chrome executable unavailable. Set CHROME_BIN to an installed browser; no download attempted.');
}
async function serve(){
 const base=await realpath(dist), harness=await realpath(qa);
 server=createServer(async(req,res)=>{
  // External HTTP proxy requests arrive in absolute form. Reject them, never forward.
  const reject=(status)=>{res.writeHead(status,{'Content-Type':'text/plain','Cache-Control':'no-store'});res.end(String(status))};
  if(!['GET','HEAD'].includes(req.method)||!req.url?.startsWith('/')||req.url.startsWith('//'))return reject(403);
  try{
   const url=new URL(req.url,'http://127.0.0.1'),pathname=decodeURIComponent(url.pathname);
   const target=pathname==='/__qa.html'?harness:path.resolve(base,'.'+(pathname==='/'?'/index.html':pathname));
   const mime=types[path.extname(target)];
   if(!mime||target!==harness&&!target.startsWith(base+path.sep))return reject(404);
   const stat=await lstat(target);
   if(!stat.isFile()||stat.isSymbolicLink()||await realpath(target)!==target)return reject(404);
   res.writeHead(200,{'Content-Type':mime,'Content-Length':stat.size,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
   if(req.method==='HEAD')return res.end();
   const stream=createReadStream(target);stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);
  }catch{if(!res.headersSent)reject(404);else res.destroy()}
 });
 // Same loopback server is the browser's non-loopback proxy: never forward TLS tunnels.
 server.on('connect',(_req,socket)=>socket.destroy());
 server.on('upgrade',(_req,socket)=>socket.destroy());
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 return 'http://127.0.0.1:'+server.address().port;
}
function connection(url){
 const ws=new WebSocket(url),pending=new Map(),handlers=new Map();
 let next=0;
 const rejectAll=()=>{for(const p of pending.values()){clearTimeout(p.timer);p.reject(new Error('CDP closed'))}pending.clear()};
 ws.addEventListener('close',rejectAll);ws.addEventListener('error',rejectAll);
 ws.addEventListener('message',event=>{
  let message;try{message=JSON.parse(event.data)}catch{return}
  if(message.id){
   const p=pending.get(message.id);if(!p)return;
   clearTimeout(p.timer);pending.delete(message.id);
   if(message.error)p.reject(new Error(message.error.message));else p.resolve(message.result);
  }else if(message.method)for(const handler of handlers.get(message.method)||[])handler(message.params);
 });
 return {
  ready:new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(new Error('CDP WebSocket connect timed out')),5000);
   ws.addEventListener('open',()=>{clearTimeout(timer);resolve()},{once:true});
   ws.addEventListener('error',()=>{clearTimeout(timer);reject(new Error('CDP WebSocket failed to open'))},{once:true});
  }),
  send(method,params={}){
   return new Promise((resolve,reject)=>{
    if(ws.readyState!==WebSocket.OPEN)return reject(new Error('CDP is not open'));
    const id=++next,timer=setTimeout(()=>{pending.delete(id);reject(new Error('CDP command timed out: '+method))},10000);
    pending.set(id,{resolve,reject,timer});
    try{ws.send(JSON.stringify({id,method,params}))}catch(error){clearTimeout(timer);pending.delete(id);reject(error)}
   });
  },
  on(method,handler){if(!handlers.has(method))handlers.set(method,[]);handlers.get(method).push(handler)},
  close(){rejectAll();ws.close()}
 };
}
async function until(fn,deadline,description){
 let lastError;
 while(!interrupted&&Date.now()<deadline){
  try{const value=await fn();if(value)return value}catch(error){lastError=error}
  await wait(100);
 }
 throw new Error(description+(lastError?': '+lastError.message:'')+(interrupted?' (interrupted)':''));
}

async function main(){
 if(!Number.isFinite(timeout)||timeout<10000||timeout>600000)throw new Error('BROWSER_SMOKE_TIMEOUT_MS must be 10000 to 600000');
 const executable=await findBrowser(), origin=await serve();
 profile=await mkdtemp(path.join(tmpdir(),'quest-smoke-'));
 let stderr='',failure=null;
 const flags=['--headless=new','--remote-debugging-port=0','--remote-debugging-address=127.0.0.1','--user-data-dir='+profile,'--no-first-run','--no-default-browser-check','--disable-background-networking','--disable-component-update','--disable-sync','--disable-default-apps','--disable-extensions','--disable-dev-shm-usage','--window-size=2000,1200','--proxy-server='+origin,'--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'];
 // Opt in only on a disposable, isolated runner where Chromium sandboxing is unavailable.
 if(process.env.CHROME_NO_SANDBOX==='1')flags.push('--no-sandbox');
 browser=spawn(executable,[...flags,'about:blank'],{stdio:['ignore','ignore','pipe']});
 browser.stderr.on('data',chunk=>{stderr=(stderr+chunk.toString()).slice(-10000)});
 browser.once('error',error=>{failure=error.message});
 browser.once('exit',(code,signal)=>{failure='exit '+(code??signal)});
 const start=Date.now();
 let port;
 try{
  while(!interrupted&&Date.now()<start+15000){
   if(failure)throw new Error('Chromium could not launch: '+failure);
   try{const data=await readFile(path.join(profile,'DevToolsActivePort'),'utf8');const n=Number(data.split('\n')[0]);if(Number.isInteger(n)&&n>0&&n<=65535){port=n;break}}catch{}
   await wait(100);
  }
  if(!port)throw new Error('Chromium did not start');
 }catch(error){throw new Error(error.message+(stderr?'\n'+stderr.trim():'')+'\nSet CHROME_BIN to a working installed browser.')}
 const target=await until(async()=>{
  const response=await fetch('http://127.0.0.1:'+port+'/json/list',{signal:AbortSignal.timeout(2000)});
  if(!response.ok)return null;return (await response.json()).find(t=>t.type==='page'&&t.webSocketDebuggerUrl);
 },start+20000,'CDP page target unavailable');
 const endpoint=new URL(target.webSocketDebuggerUrl);
 if(endpoint.hostname!=='127.0.0.1'&&endpoint.hostname!=='localhost')throw new Error('Refusing non-loopback CDP');
 cdp=connection(endpoint.href);await cdp.ready;
 const exceptions=[];
 cdp.on('Runtime.exceptionThrown',({exceptionDetails})=>exceptions.push(exceptionDetails.exception?.description||exceptionDetails.text||'Page exception'));
 // Defense in depth: intercept all page requests. Only the exact local origin is served.
 cdp.on('Fetch.requestPaused',params=>{
  const allowed=params.request.url.startsWith(origin+'/');
  void cdp.send(allowed?'Fetch.continueRequest':'Fetch.failRequest',allowed?{requestId:params.requestId}:{requestId:params.requestId,errorReason:'BlockedByClient'}).catch(()=>{});
 });
 cdp.on('Page.javascriptDialogOpening',()=>{void cdp.send('Page.handleJavaScriptDialog',{accept:true}).catch(()=>{})});
 await cdp.send('Runtime.enable');await cdp.send('Page.enable');await cdp.send('Fetch.enable',{patterns:[{urlPattern:'*'}]});
 const evaluate=async expression=>{
  const result=await cdp.send('Runtime.evaluate',{expression,returnByValue:true});
  if(result.exceptionDetails)throw new Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);
  return result.result.value;
 };
 await cdp.send('Page.navigate',{url:origin+'/__qa.html'});
 await until(()=>evaluate("location.pathname==='/__qa.html' && typeof document.querySelector('#run')?.onclick==='function'"),Date.now()+10000,'Browser harness did not initialize');
 await evaluate("document.querySelector('#run').click(); true");
 let seen=0,lines=[];
 await until(async()=>{
  const status=await evaluate("({text:document.querySelector('#result')?.textContent||'',running:document.querySelector('#run')?.disabled})");
  lines=status.text.split('\n').filter(Boolean);
  for(const line of lines.slice(seen))console.log(line);
  seen=lines.length;
  return lines.includes('DONE')||(!status.running&&lines.some(line=>line.startsWith('FAIL ')));
 },Date.now()+timeout,'Browser smoke timed out');
 const passed=lines.filter(line=>line.startsWith('PASS ')).length,failed=lines.filter(line=>line.startsWith('FAIL ')).length;
 if(exceptions.length)console.error('Uncaught page exceptions:\n'+exceptions.slice(0,10).join('\n'));
 if(!lines.includes('DONE')||!passed||failed||exceptions.length)throw new Error('Browser smoke failed: '+passed+' passed, '+failed+' failed, '+exceptions.length+' page exceptions');
 console.log('Browser smoke PASS: '+passed+' assertions; all harness scenarios finished.');
}

try{await main()}catch(error){console.error('FAIL browser smoke: '+error.message);process.exitCode=1}finally{
 cdp?.close();
 if(browser&&browser.exitCode===null&&browser.signalCode===null){
  const exited=new Promise(resolve=>browser.once('exit',resolve));
  browser.kill('SIGTERM');await Promise.race([exited,wait(2000)]);
  if(browser.exitCode===null&&browser.signalCode===null){browser.kill('SIGKILL');await Promise.race([exited,wait(1000)])}
 }
 if(server){server.closeAllConnections();await new Promise(resolve=>server.close(resolve))}
 if(profile)await rm(profile,{recursive:true,force:true,maxRetries:3}).catch(error=>{console.error('Browser profile cleanup failed: '+error.message);process.exitCode=1});
}
