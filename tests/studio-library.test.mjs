import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const storageSource=readFileSync(new URL('../docs/assets/studio-storage.js',import.meta.url),'utf8');
const lib=readFileSync(new URL('../docs/assets/studio-library.js',import.meta.url),'utf8');
const sandbox={initial:()=>null};
runInNewContext(storageSource.slice(0,storageSource.indexOf('const oldChanged=changed;'))+lib.slice(0,lib.indexOf('// UI'))+'\nthis.api={addSnapshot,copySnapshot,findSnapshots,removeSnapshot,readLibrary,writeLibrary};',sandbox);
const {addSnapshot,copySnapshot,findSnapshots,removeSnapshot,readLibrary,writeLibrary}=sandbox.api;
const draft=()=>({title:'Дизайн сайта',common_note_label:'',questions:[{text:'Цветовая палитра',type:'text',required:false,options:''}]});
const store=()=>{let value=null;return{getItem:()=>value,setItem:(k,v)=>{value=v}}};
test('snapshot independent from current draft',()=>{const d=draft();const items=addSnapshot([],d,'a',1);d.title='Other';assert.equal(items[0].draft.title,'Дизайн сайта')});
test('copy and search by title and question',()=>{const items=copySnapshot(addSnapshot([],draft(),'a',1),'a','b',2);assert.equal(items.length,2);assert.equal(findSnapshots(items,'ПАЛИТРА').length,2);assert.equal(findSnapshots(items,'копия')[0].id,'b');assert.equal(findSnapshots(items,'none').length,0)});
test('persistence and deletion',()=>{const s=store();const items=addSnapshot([],draft(),'a',1);writeLibrary(s,items);assert.equal(readLibrary(s)[0].id,'a');writeLibrary(s,removeSnapshot(items,'a'));assert.equal(readLibrary(s).length,0)});
test('reject invalid and oversized library',()=>{assert.throws(()=>addSnapshot([],{title:''},'a',1));assert.throws(()=>writeLibrary(store(),Array(41).fill({})));const s=store();s.setItem('x','invalid');assert.throws(()=>readLibrary(s))});

test('rejects unusable snapshot IDs and timestamps',()=>{
 for(const [id,now] of [['',1],[' ',1],['a',NaN],['a',9e15]]){
  assert.throws(()=>addSnapshot([],draft(),id,now));
 }
 const s=store();
 s.setItem('x',JSON.stringify([{id:'',updated:1,draft:draft()}]));
 assert.throws(()=>readLibrary(s));
 s.setItem('x',JSON.stringify([{id:'a',updated:9e15,draft:draft()}]));
 assert.throws(()=>readLibrary(s));
});