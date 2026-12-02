import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {normalizeForm} from '../server.js';
const source=readFileSync(new URL('../docs/assets/studio-storage.js',import.meta.url),'utf8');
const sandbox={initial:()=>null};
runInNewContext(source.slice(0,source.indexOf('const oldChanged=changed;'))+'\nthis.api={decodeImport,validDraft,templates};',sandbox);
const {decodeImport,validDraft,templates}=sandbox.api;
const form={title:'Test',questions:[{id:'a',text:'Question?',type:'single',required:true,options:[{id:'yes',label:'Yes'},{id:'no',label:'No'}]}]};
test('valid MCP input imports to editable draft',()=>{normalizeForm(form);const d=decodeImport(form);assert.ok(validDraft(d));assert.equal(d.questions[0].options,'Yes\nNo');assert.equal(d.questions[0].required,true)});
test('reject invalid forms and duplicate options',()=>{assert.throws(()=>decodeImport({title:'Invalid',questions:[]}));assert.throws(()=>decodeImport({title:'Test',questions:[{...form.questions[0],options:[{id:'1',label:'Yes'},{id:'2',label:'Yes'}]}]}))});
test('reject too many choices, invalid draft and wrong types',()=>{assert.throws(()=>decodeImport({title:'Test',questions:[{...form.questions[0],options:Array.from({length:9},(_,i)=>({id:String(i),label:String(i)}))}]}));assert.equal(!!validDraft({}),false);assert.throws(()=>decodeImport({title:'Test',questions:[{...form.questions[0],type:'bad'}]}))});
test('preset templates conform to MCP limits',()=>{for(const key of ['planning','feedback','brief']){const d=templates[key]();assert.ok(validDraft(d));const f={title:d.title,common_note_label:d.common_note_label,questions:d.questions.map((q,i)=>({id:'q'+i,text:q.text,type:q.type,required:q.required,options:q.type==='text'?[]:q.options.split('\n').map((label,j)=>({id:'o'+j,label}))}))};assert.equal(normalizeForm(f).questions.length,d.questions.length)}});

test('Studio rejects null options consistently with the MCP server',()=>{
 const input={title:'Test',questions:[{id:'a',text:'Question?',type:'text',options:null}]};
 assert.throws(()=>decodeImport(input));
 assert.throws(()=>normalizeForm(input));
 delete input.questions[0].options;
 assert.ok(validDraft(decodeImport(input)));
});