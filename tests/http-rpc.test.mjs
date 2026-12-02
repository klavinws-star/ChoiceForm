import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createChoiceFormServer} from '../server.js';
let server,url;
before(async()=>{
 server=createChoiceFormServer().listen(0,'127.0.0.1');
 await once(server,'listening');
 url='http://127.0.0.1:'+server.address().port+'/mcp';
});
after(async()=>{if(server){server.closeAllConnections();await new Promise((resolve,reject)=>server.close(e=>e?reject(e):resolve()))}});
async function post(body){
 return fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body});
}
test('malformed JSON produces a parse error',async()=>{
 const r=await post('{');
 assert.equal(r.status,400);
 assert.equal((await r.json()).error.code,-32700);
});
test('invalid envelopes produce invalid request rather than parse error',async()=>{
 for(const data of [null,[],{}, {jsonrpc:'1.0',method:'ping'}, {jsonrpc:'2.0',method:'ping',id:{}},{jsonrpc:'2.0',method:'ping',params:42}]){
  const r=await post(JSON.stringify(data));
  assert.equal(r.status,400);
  const out=await r.json();
  assert.equal(out.error.code,-32600);
  assert.equal(out.id,null);
 }
});
test('valid notification has no response body',async()=>{
 const r=await post(JSON.stringify({jsonrpc:'2.0',method:'notifications/initialized'}));
 assert.equal(r.status,202);
 assert.equal(await r.text(),'');
});
test('valid IDs and unknown methods retain request ID',async()=>{
 for(const id of [0,'abc',null]){
  const r=await post(JSON.stringify({jsonrpc:'2.0',method:'ping',id}));
  assert.equal(r.status,200);
  assert.deepEqual(await r.json(),{jsonrpc:'2.0',id,result:{}});
 }
 const r=await post(JSON.stringify({jsonrpc:'2.0',method:'missing',id:'unknown'}));
 const out=await r.json();
 assert.equal(out.id,'unknown');
 assert.equal(out.error.code,-32601);
});