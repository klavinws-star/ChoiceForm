// Browser layout and interaction checks using Chrome DevTools Protocol.
// Node.js 22+; set CHROME_PATH when Chrome is installed elsewhere.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';
import { createServer } from 'node:http';
const root=resolve(import.meta.dirname,'..');
const http=createServer(async(req,res)=>{try{const file=resolve(root,'docs','.'+new URL(req.url,'http://localhost').pathname);if(!file.startsWith(join(root,'docs')+sep))throw Error('invalid path');const body=await readFile(file);res.setHeader('Content-Type',file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.js')?'text/javascript; charset=utf-8':file.endsWith('.css')?'text/css; charset=utf-8':file.endsWith('.svg')?'image/svg+xml':'application/octet-stream');res.end(body)}catch{res.statusCode=404;res.end()}});await new Promise(r=>http.listen(0,'127.0.0.1',r));const site='http://127.0.0.1:'+http.address().port; const temp=await mkdtemp(join(root,'.browser-test-'));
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
 const send=(method,params={})=>new Promise((ok,fail)=>{const n=++id;const timeout=setTimeout(()=>{pending.delete(n);fail(Error(method+' timed out'))},8000);pending.set(n,{ok:v=>{clearTimeout(timeout);ok(v)},fail:e=>{clearTimeout(timeout);fail(e)}});socket.send(JSON.stringify({id:n,method,params}))});
 const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 await send('Page.enable');
 async function load(file,width,height,mobile=false){
   await send('Page.navigate',{url:'about:blank'});
   await sleep(120);
   await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile,screenWidth:width,screenHeight:height});
   await send('Page.navigate',{url:site+'/'+file});
   for(let i=0;i<40;i++){if(await evaluate("document.readyState==='complete' && location.pathname.endsWith('/"+file+"')"))break;await sleep(100)}
   await sleep(250);
   const size=await evaluate('({viewport:innerWidth,content:document.documentElement.scrollWidth})');
   assert.equal(size.viewport,width);assert.ok(size.content<=width,JSON.stringify(size));
 }
 async function shot(name){if(process.argv.includes('--no-screenshots'))return;const {data}=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await writeFile(join(root,'docs','assets',name+'.png'),Buffer.from(data,'base64'))}
 if(!process.argv.includes('--builder-only')){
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
 }
 if(!process.argv.includes('--showcase-only')){
 console.log('Studio: desktop');
 if(process.argv.includes('--mobile-only'))await load('builder.html',390,844,true);else await load('builder.html',1440,1000);
 assert.equal(await evaluate("document.querySelector('#frame').contentDocument.querySelector('#title').textContent"),'Согласуем проект?');
 await shot('builder');
 console.log('Studio: preview loaded');
 await evaluate("window.confirm=()=>true");
 assert.equal(await evaluate("document.querySelector('.fold').click();getComputedStyle(document.querySelector('#question-0')).display"),'none');
 assert.equal(await evaluate("document.querySelector('.fold').click();document.querySelector('#question-0').hidden"),false);
 assert.equal(await evaluate("document.querySelector('button[aria-label=\"Дублировать вопрос\"]').click();document.querySelector('#questions').children.length"),3);
 assert.equal(await evaluate("document.querySelectorAll('button[aria-label=\"Удалить вопрос\"]')[1].click();document.querySelector('#questions').children.length"),2);
 assert.equal(await evaluate("document.querySelector('#title').value='Проект сайта';document.querySelector('#title').dispatchEvent(new Event('input'));JSON.parse(localStorage.getItem('choiceform-studio-draft-v1')).title"),'Проект сайта');
 assert.equal(await evaluate("document.querySelector('#save-form').click();document.querySelectorAll('.saved-card').length"),1);
 assert.equal(await evaluate("document.querySelector('.saved-card button:nth-child(2)').click();document.querySelectorAll('.saved-card').length"),2);
 await evaluate("document.querySelector('#apply').click();window.scrollTo(0,0)");
 await sleep(250);
 await shot('studio-library');
 assert.equal(await evaluate("document.querySelector('#saved-search').value='not found';document.querySelector('#saved-search').dispatchEvent(new Event('input'));document.querySelectorAll('.saved-card').length"),0);
 assert.equal(await evaluate("document.querySelector('#saved-search').value='Проект сайта';document.querySelector('#saved-search').dispatchEvent(new Event('input'));document.querySelectorAll('.saved-card').length"),2);
 assert.equal(await evaluate("document.querySelector('.saved-card button').click();document.querySelector('#title').value.startsWith('Проект сайта')"),true);
 assert.equal(await evaluate("document.querySelector('.saved-card button:nth-child(3)').click();document.querySelectorAll('.saved-card').length"),1);
 await evaluate("document.querySelector('.saved-card button:nth-child(3)').click();document.querySelector('#saved-search').value='';document.querySelector('#saved-search').dispatchEvent(new Event('input'));document.querySelector('#reset').click()");
 console.log('Studio: fold, duplicate, autosave and library UI passed');

 if(!process.argv.includes('--polish-only')){
 assert.equal(await evaluate("document.querySelector('#title').value='Test form';document.querySelector('#apply').click();document.querySelector('#frame').contentDocument.querySelector('#title').textContent"),'Test form');
 assert.equal(await evaluate("document.querySelector('#add').click();document.querySelector('#questions').children.length"),3);
 await evaluate("document.querySelector('#question-2').value='New question';document.querySelector('#question-2').dispatchEvent(new Event('input'));document.querySelector('#apply').click()");
 assert.equal(await evaluate("document.querySelector('#frame').contentDocument.querySelectorAll('.question').length"),3);
 assert.equal(await evaluate("localStorage.getItem('choiceform-studio-draft-v1')!==null"),true);
 const imported=await evaluate("decodeImport({title:'Imported',questions:[{id:'a',text:'Question?',type:'single',options:[{id:'1',label:'Yes'},{id:'2',label:'No'}],required:true}]}).questions[0].options");
 assert.equal(imported,'Yes\nNo');
 assert.equal(await evaluate("(()=>{try{decodeImport({title:'Invalid',questions:[]});return false}catch{return true}})()"),true);
 await evaluate("window.confirm=()=>true;document.querySelector('#template').value='planning';document.querySelector('#template-load').click()");
 assert.equal(await evaluate("document.querySelector('#questions').children.length"),3);
 const saved=await evaluate("document.querySelector('#title').value");
 await load('builder.html',1440,1000);
 assert.equal(await evaluate("document.querySelector('#title').value"),saved);
 await shot('builder');
 console.log('Studio: draft restore, templates and JSON validation passed');
 console.log('Studio: editing passed');
 await send('Page.navigate',{url:'about:blank'});
 await sleep(350);
 await load('builder.html',390,844,true);
 assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth'));
 }
 }
 console.log('Browser checks: OK');
}finally{socket?.close();socket?.unref?.();proc.kill();http.closeAllConnections();http.close();await sleep(600);await rm(temp,{recursive:true,force:true,maxRetries:5,retryDelay:200}).catch(()=>{})}
