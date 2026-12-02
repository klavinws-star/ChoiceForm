// Browser layout and interaction checks using Chrome DevTools Protocol.
// Node.js 22+; set CHROME_PATH when Chrome is installed elsewhere.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const root=resolve(import.meta.dirname,'..');
const temp=await mkdtemp(join(root,'.browser-test-'));
const chrome=process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const proc=spawn(chrome,['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=0','--user-data-dir='+temp,'about:blank'],{stdio:'ignore',windowsHide:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let socket;
try{
 let port;
 for(let i=0;i<60&&!port;i++){try{port=(await readFile(join(temp,'DevToolsActivePort'),'utf8')).split('\n')[0]}catch{await sleep(100)}}
 assert.ok(port,'Chrome debugging port');
 const pages=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 socket=new WebSocket(pages.find(x=>x.type==='page').webSocketDebuggerUrl);
 await new Promise((ok,fail)=>{socket.addEventListener('open',ok,{once:true});socket.addEventListener('error',fail,{once:true})});
 let id=0; const pending=new Map();
 socket.addEventListener('message',e=>{const m=JSON.parse(e.data);if(pending.has(m.id)){const {ok,fail}=pending.get(m.id);pending.delete(m.id);m.error?fail(Error(m.error.message)):ok(m.result)}});
 const send=(method,params={})=>new Promise((ok,fail)=>{const n=++id;pending.set(n,{ok,fail});socket.send(JSON.stringify({id:n,method,params}))});
 const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 await send('Page.enable');
 async function load(file,width,height,mobile=false){
   await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile,screenWidth:width,screenHeight:height});
   await send('Page.navigate',{url:pathToFileURL(join(root,'docs',file)).href});
   for(let i=0;i<40;i++){if(await evaluate("document.readyState==='complete' && location.pathname.endsWith('/"+file+"')"))break;await sleep(100)}
   await sleep(250);
   const size=await evaluate('({viewport:innerWidth,content:document.documentElement.scrollWidth})');
   assert.equal(size.viewport,width);assert.ok(size.content<=width,JSON.stringify(size));
 }
 async function shot(name){const {data}=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await writeFile(join(root,'docs','assets',name+'.png'),Buffer.from(data,'base64'))}
 await load('index.html',1440,900);
 await shot('preview');
 assert.match(await evaluate("document.querySelector('#sample button').click();document.querySelector('#sampleout').textContent"),/Минимализм/);
 await load('index.html',390,844,true);
 await shot('mobile');
 assert.match(await evaluate("document.querySelector('#sample input[value=Ретро]').click();document.querySelector('#sample button').click();document.querySelector('#sampleout').textContent"),/Ретро/);
 await load('demo.html',800,1750);
 await shot('form');
 const result=await evaluate("document.querySelector('.opt input').click();document.querySelector('.details').value='Проверка';document.querySelector('#submit').click();document.querySelector('#result').textContent");
 assert.match(result,/Проверка/);assert.match(result,/Снежная ночь/);
 await load('demo.html',390,844,true);
 assert.match(await evaluate("document.querySelector('.skip').click();document.querySelector('#submit').click();document.querySelector('#result').textContent"),/Пропущено/);
 await load('demo.html',800,1850);
 assert.equal(await evaluate("document.querySelector('#scenario').value='design';document.querySelector('#scenario').dispatchEvent(new Event('change'));document.querySelector('#title').textContent"),'Согласуем дизайн сайта?');
 await evaluate("document.querySelector('#demo-theme').click()");
 assert.equal(await evaluate('document.documentElement.dataset.theme'),'light');
 await sleep(350);
 assert.equal(await evaluate("getComputedStyle(document.querySelector('.opt')).backgroundColor"),'rgb(251, 250, 252)');
 await shot('light');
 assert.equal(await evaluate("document.querySelector('#submit').click();document.querySelector('#status').classList.contains('error')"),true);
 assert.match(await evaluate("document.querySelector('.opt input').click();document.querySelector('#submit').click();document.querySelector('#result').textContent"),/Минимализм/);
 await load('demo.html',390,844,true);
 assert.equal(await evaluate("document.querySelector('#scenario').value='planning';document.querySelector('#scenario').dispatchEvent(new Event('change'));document.querySelector('#title').textContent"),'Спланируем запуск проекта?');
 await evaluate("document.querySelector('#demo-theme').click()");
 assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth'));
 console.log('Browser checks: desktop/mobile width, selection, submission, skip — OK');
}finally{socket?.close();proc.kill();await sleep(600);await rm(temp,{recursive:true,force:true,maxRetries:5,retryDelay:200}).catch(()=>{})}
