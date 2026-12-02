import test from 'node:test';import assert from 'node:assert/strict';
import {normalizeForm} from '../server.js';
const base={title:'Форма',questions:[{id:'a',text:'Выбери стиль',type:'single',options:[{id:'x',label:'Ретро'},{id:'y',label:'Минимализм'}]}]};
test('валидная форма',()=>{const f=normalizeForm(base);assert.equal(f.questions[0].required,false)});
test('повтор вопроса',()=>assert.throws(()=>normalizeForm({...base,questions:[...base.questions,...base.questions]}),/Повторяющийся/));
test('не меньше двух вариантов',()=>assert.throws(()=>normalizeForm({...base,questions:[{...base.questions[0],options:[]}]}),/минимум/));
test('у текста нет вариантов',()=>assert.throws(()=>normalizeForm({...base,questions:[{...base.questions[0],type:'text'}]}),/не должен/));
test('текстовый вопрос разрешён',()=>assert.equal(normalizeForm({title:'т',questions:[{id:'a',text:'Что думаешь?',type:'text'}]}).questions.length,1));

test('rejects unknown form, question and option properties',()=>{
 assert.throws(()=>normalizeForm({...base,extra:true}),/Invalid object fields/);
 assert.throws(()=>normalizeForm({...base,questions:[{...base.questions[0],extra:true}]}),/Invalid object fields/);
 assert.throws(()=>normalizeForm({...base,questions:[{...base.questions[0],options:[{...base.questions[0].options[0],extra:true},base.questions[0].options[1]]}]}),/Invalid object fields/);
});
test('rejects non-boolean required flags',()=>{
 for(const required of ['false',1,null])assert.throws(()=>normalizeForm({...base,questions:[{...base.questions[0],required}]}),/Invalid required flag/);
 assert.equal(normalizeForm({...base,questions:[{...base.questions[0],required:true}]}).questions[0].required,true);
});
test('rejects null options even for text questions',()=>{
 assert.throws(()=>normalizeForm({title:'Text',questions:[{id:'a',text:'Question',type:'text',options:null}]}));
});
test('HTTP JSON preserves UTF-8 across every possible byte split',async()=>{
 const {readJsonBody}=await import('../server.js');
 const input={title:'Привет 🌿',questions:[]};
 const bytes=Buffer.from(JSON.stringify(input));
 for(let i=1;i<bytes.length;i++){
  assert.deepEqual(await readJsonBody([bytes.subarray(0,i),bytes.subarray(i)]),input);
 }
});
test('HTTP JSON size limit counts bytes rather than characters',async()=>{
 const {readJsonBody}=await import('../server.js');
 const bytes=Buffer.from(JSON.stringify({title:'Привет'}));
 assert.deepEqual(await readJsonBody([bytes],bytes.length),{title:'Привет'});
 await assert.rejects(readJsonBody([bytes],bytes.length-1),/Слишком большой запрос/);
});
test('HTTP JSON rejects malformed bodies',async()=>{
 const {readJsonBody}=await import('../server.js');
 await assert.rejects(readJsonBody([Buffer.from('{')]),SyntaxError);
});
test('HTTP JSON rejects invalid UTF-8 rather than silently replacing bytes',async()=>{
 const {readJsonBody}=await import('../server.js');
 const bad=Buffer.concat([Buffer.from('{"title":"'),Buffer.from([0xc3,0x28]),Buffer.from('"}')]);
 await assert.rejects(readJsonBody([bad]),TypeError);
});