import test from 'node:test';import assert from 'node:assert/strict';
import {normalizeForm} from '../server.js';
const base={title:'Форма',questions:[{id:'a',text:'Выбери стиль',type:'single',options:[{id:'x',label:'Ретро'},{id:'y',label:'Минимализм'}]}]};
test('валидная форма',()=>{const f=normalizeForm(base);assert.equal(f.questions[0].required,false)});
test('повтор вопроса',()=>assert.throws(()=>normalizeForm({...base,questions:[...base.questions,...base.questions]}),/Повторяющийся/));
test('не меньше двух вариантов',()=>assert.throws(()=>normalizeForm({...base,questions:[{...base.questions[0],options:[]}]}),/минимум/));
test('у текста нет вариантов',()=>assert.throws(()=>normalizeForm({...base,questions:[{...base.questions[0],type:'text'}]}),/не должен/));
test('текстовый вопрос разрешён',()=>assert.equal(normalizeForm({title:'т',questions:[{id:'a',text:'Что думаешь?',type:'text'}]}).questions.length,1));
