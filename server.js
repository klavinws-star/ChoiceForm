// Minimal, dependency-free Streamable HTTP MCP server for a ChatGPT MCP Apps UI.
// This is a development prototype; no persistent storage or login.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const directory=dirname(fileURLToPath(import.meta.url));
const html=readFileSync(join(directory,'public','form.html'),'utf8');
const URI='ui://choiceform/v1.html';
const VERSION='2025-06-18';
const inputSchema={
 type:'object',additionalProperties:false,
 properties:{
  title:{type:'string',minLength:1,maxLength:160,description:'Заголовок анкеты'},
  common_note_label:{type:'string',maxLength:150,description:'Подсказка к общему полю Дополнительно'},
  questions:{type:'array',minItems:1,maxItems:10,items:{type:'object',additionalProperties:false,
   properties:{
    id:{type:'string',minLength:1,maxLength:32},
    text:{type:'string',minLength:1,maxLength:350},
    type:{type:'string',enum:['single','multi','text'],description:'single: один ответ; multi: несколько; text: свободный ответ'},
    options:{type:'array',maxItems:8,items:{type:'object',additionalProperties:false,
     properties:{id:{type:'string',minLength:1,maxLength:32},label:{type:'string',minLength:1,maxLength:160}},required:['id','label']}},
    required:{type:'boolean',description:'Если true, ответ должен быть заполнен'},
    details_label:{type:'string',maxLength:130}
   },required:['id','text','type']}}
 },required:['title','questions']
};
const tool={
 name:'show_choice_form',title:'Показать интерактивный выбор',
 description:'При необходимости задать пользователю вопросы с вариантами, вызывай эту настоящую интерактивную форму вместо текстовых списков. Поддерживает одиночный/множественный выбор, комментарий под каждым вопросом, общий комментарий и общую отправку. Не вызывай для риторических или несущественных уточнений.',
 inputSchema,annotations:{readOnlyHint:true,openWorldHint:false},
 _meta:{ui:{resourceUri:URI},'openai/outputTemplate':URI}
};
function assertShape(value,keys){if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(key=>!keys.includes(key)))throw Error('Invalid object fields')}
function isString(x,min,max){return typeof x==='string'&&x.length>=min&&x.length<=max}
export function normalizeForm(f){
 assertShape(f,['title','common_note_label','questions']);
 if(!f||typeof f!=='object'||!isString(f.title,1,160)||!Array.isArray(f.questions)||f.questions.length<1||f.questions.length>10)throw Error('Неверный заголовок или список вопросов');
 const ids=new Set();
 const questions=f.questions.map(q=>{
  assertShape(q,['id','text','type','options','required','details_label']);
  if(q.required!==undefined&&typeof q.required!=='boolean')throw Error('Invalid required flag');
  if(!q||!isString(q.id,1,32)||!isString(q.text,1,350)||!['single','multi','text'].includes(q.type))throw Error('Неверный вопрос');
  if(ids.has(q.id))throw Error('Повторяющийся ID вопроса: '+q.id);ids.add(q.id);
  const options=q.options===undefined?[]:q.options;if(!Array.isArray(options)||options.length>8)throw Error('Слишком много вариантов');
  if(q.type==='text'&&options.length)throw Error('Текстовый вопрос не должен иметь варианты');
  if(q.type!=='text'&&options.length<2)throw Error('Вопросу с выбором нужно минимум два варианта');
  const oids=new Set();for(const o of options){assertShape(o,["id","label"]);if(!o||!isString(o.id,1,32)||!isString(o.label,1,160)||oids.has(o.id))throw Error('Некорректные варианты');oids.add(o.id)}
  if(q.details_label!==undefined&&!isString(q.details_label,0,130))throw Error('Слишком длинная подпись');
  return {id:q.id,text:q.text,type:q.type,options,required:q.required===true,details_label:q.details_label||undefined};
 });
 if(f.common_note_label!==undefined&&!isString(f.common_note_label,0,150))throw Error('Неверная подсказка');
 return {title:f.title,common_note_label:f.common_note_label,questions};
}
function rpc(message){
 const id=message.id;const method=message.method;const ok=result=>({jsonrpc:'2.0',id,result});
 const fail=(code,message)=>({jsonrpc:'2.0',id,error:{code,message}});
 if(method==='initialize')return ok({protocolVersion:VERSION,capabilities:{tools:{listChanged:false},resources:{listChanged:false}},serverInfo:{name:'choiceform',version:'0.2.0'},instructions:'Use show_choice_form to render multi-question interactive forms when choice is needed.'});
 if(method==='ping')return ok({});
 if(method==='tools/list')return ok({tools:[tool]});
 if(method==='resources/list')return ok({resources:[{uri:URI,name:'ChoiceForm UI',mimeType:'text/html;profile=mcp-app'}]});
 if(method==='resources/read')return message.params?.uri===URI?ok({contents:[{uri:URI,mimeType:'text/html;profile=mcp-app',text:html}]}):fail(-32602,'Unknown resource');
 if(method==='tools/call'){
  if(message.params?.name!=='show_choice_form')return fail(-32602,'Unknown tool');
  try{const form=normalizeForm(message.params?.arguments);return ok({content:[{type:'text',text:'Открыта интерактивная анкета. Пользователь выбирает и отправляет ответы вместе.'}],structuredContent:{form}})}
  catch(e){return ok({isError:true,content:[{type:'text',text:'Ошибка данных формы: '+e.message}]})}
 }
 return fail(-32601,'Method not found');
}
class PayloadTooLargeError extends Error{
 constructor(){super('Слишком большой запрос');this.name='PayloadTooLargeError'}
}
export async function readJsonBody(stream,maxBytes=200000){
 const chunks=[];let size=0;
 // Do not destroy an HTTP request iterator before its error response can be sent.
 const input=typeof stream.iterator==='function'?stream.iterator({destroyOnReturn:false}):stream;
 for await(const chunk of input){
  const bytes=Buffer.isBuffer(chunk)?chunk:Buffer.from(chunk);
  size+=bytes.length;
  if(size>maxBytes)throw new PayloadTooLargeError();
  chunks.push(bytes);
 }
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks,size)));
}
function isRpcRequest(msg){
 if(!msg||typeof msg!=='object'||Array.isArray(msg)||msg.jsonrpc!=='2.0'||typeof msg.method!=='string')return false;
 if(msg.id!==undefined&&msg.id!==null&&typeof msg.id!=='string'&&!(typeof msg.id==='number'&&Number.isFinite(msg.id)))return false;
 if(msg.params!==undefined&&(!msg.params||typeof msg.params!=='object'))return false;
 return true;
}
function rpcHttpError(res,status,code,message){
 res.writeHead(status,{'content-type':'application/json; charset=utf-8','Cache-Control':'no-store'}).end(JSON.stringify({jsonrpc:'2.0',id:null,error:{code,message}}));
}
export function createChoiceFormServer(){
 return createServer(async(req,res)=>{
  let url;
  try{url=new URL(req.url||'/','http://localhost')}
  catch{return res.writeHead(400).end('Invalid request target')}
  res.setHeader('X-Content-Type-Options','nosniff');
  if(req.method==='GET'&&url.pathname==='/'){res.writeHead(200,{'content-type':'text/html; charset=utf-8','Cache-Control':'no-store'}).end(html);return}
  if(req.method==='GET'&&url.pathname==='/health'){res.writeHead(200,{'content-type':'application/json'}).end(JSON.stringify({ok:true}));return}
  if(url.pathname!=='/mcp'){res.writeHead(404).end('Not found');return}
  res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS');res.setHeader('Access-Control-Allow-Headers','content-type, mcp-session-id, mcp-protocol-version, authorization, accept');
  if(req.method==='OPTIONS'){res.writeHead(204).end();return}
  if(req.method==='GET'){res.writeHead(405,{'Allow':'POST, OPTIONS'}).end('SSE GET not supported');return}
  if(req.method!=='POST'){res.writeHead(405).end('Method not allowed');return}
  let msg;
  try{msg=await readJsonBody(req)}
  catch(e){
   if(e instanceof PayloadTooLargeError){
    res.setHeader('Connection','close');
    req.resume();
    return rpcHttpError(res,413,-32600,'Request body too large');
   }
   return rpcHttpError(res,400,-32700,'Parse error');
  }
  if(!isRpcRequest(msg))return rpcHttpError(res,400,-32600,'Invalid JSON-RPC request');
  if(msg.id===undefined){res.writeHead(202).end();return}
  let response;
  try{response=rpc(msg)}
  catch{return rpcHttpError(res,500,-32603,'Internal error')}
  res.writeHead(200,{'content-type':'application/json; charset=utf-8','Cache-Control':'no-store'}).end(JSON.stringify(response));
 });
}
const PORT=Number(process.env.PORT||8787);
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){
 createChoiceFormServer().listen(PORT,process.env.HOST||'127.0.0.1',()=>console.log(`ChoiceForm at http://localhost:${PORT} | MCP endpoint: /mcp`));
}
