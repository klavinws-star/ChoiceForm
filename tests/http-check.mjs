// Optional HTTP smoke-test: start server.js first, then run node tests/http-check.mjs.
import assert from 'node:assert/strict';
const url='http://localhost:8787/mcp';
async function rpc(id,method,params={}){
 const resp=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json, text/event-stream'},body:JSON.stringify({jsonrpc:'2.0',id,method,params})});
 assert.equal(resp.status,200);return await resp.json();
}
const init=await rpc(1,'initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'smoke',version:'0.1'}});
assert.equal(init.result.serverInfo.name,'choiceform');
const list=await rpc(2,'tools/list');assert.equal(list.result.tools[0].name,'show_choice_form');
const resource=await rpc(3,'resources/read',{uri:'ui://choiceform/v1.html'});
assert.match(resource.result.contents[0].text,/Отправить ответы/);
const called=await rpc(4,'tools/call',{name:'show_choice_form',arguments:{title:'Тест',questions:[{id:'a',text:'Стиль?',type:'single',options:[{id:'1',label:'Тёмный'},{id:'2',label:'Светлый'}]}]}});
assert.equal(called.result.structuredContent.form.title,'Тест');
console.log('HTTP MCP smoke test: OK');
