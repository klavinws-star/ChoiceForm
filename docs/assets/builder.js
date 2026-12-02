const $=id=>document.getElementById(id);
const initial=()=>({title:'Согласуем проект?',common_note_label:'Другие пожелания к проекту.',questions:[{text:'Какой стиль вам ближе?',type:'single',required:true,options:'Минимализм\nСовременный\nРетро'},{text:'Что важно в результате?',type:'multi',required:false,options:'Адаптивность\nСкорость\nМикроанимации'}]});
let state=initial(),loaded=false;
const types={single:'Один вариант',multi:'Несколько вариантов',text:'Свободный ответ'};
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n}
function button(text,label,action,disabled=false){const n=el('button','iconbtn',text);n.type='button';n.setAttribute('aria-label',label);n.title=label;n.disabled=disabled;n.addEventListener('click',action);return n}
function field(parent,id,label,control){const l=el('label','',label);l.htmlFor=id;control.id=id;parent.append(l,control)}
function changed(){ $('status').textContent='Есть изменения. Обновите предпросмотр.' }
function draw(){const root=$('questions');root.replaceChildren();$('counter').textContent=state.questions.length+' / 10';$('add').disabled=state.questions.length>=10;state.questions.forEach((q,i)=>{
 const box=el('div','question'),top=el('div','qtop');top.append(el('strong','','ВОПРОС '+String(i+1).padStart(2,'0')));
 const move=(d)=>{[state.questions[i],state.questions[i+d]]=[state.questions[i+d],state.questions[i]];draw();changed()};
 const remove=button('×','Удалить вопрос',()=>{state.questions.splice(i,1);draw();changed()},state.questions.length===1);remove.classList.add('remove');
 top.append(button('↑','Выше',()=>move(-1),i===0),button('↓','Ниже',()=>move(1),i===state.questions.length-1),remove);box.append(top);
 const text=el('input');text.maxLength=350;text.value=q.text;text.addEventListener('input',()=>{q.text=text.value;changed()});field(box,'question-'+i,'Текст вопроса',text);
 const select=el('select');for(const [key,label] of Object.entries(types)){const opt=el('option','',label);opt.value=key;select.append(opt)}select.value=q.type;select.addEventListener('change',()=>{q.type=select.value;draw();changed()});field(box,'type-'+i,'Тип ответа',select);
 if(q.type!=='text'){const opts=el('textarea');opts.value=q.options;opts.placeholder='Один вариант на строку';opts.addEventListener('input',()=>{q.options=opts.value;changed()});field(box,'options-'+i,'Варианты (2–8, по одному на строку)',opts)}
 const req=el('label','required');const checkbox=el('input');checkbox.type='checkbox';checkbox.checked=q.required;checkbox.addEventListener('change',()=>{q.required=checkbox.checked;changed()});req.append(checkbox,document.createTextNode('Обязательный вопрос'));box.append(req);root.append(box)
})}
function read(){const title=$('title').value.trim();if(!title)throw Error('Введите название формы.');const questions=state.questions.map((q,i)=>{const text=q.text.trim();if(!text)throw Error('Заполните вопрос '+(i+1)+'.');const labels=q.type==='text'?[]:q.options.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);if(q.type!=='text'&&(labels.length<2||labels.length>8))throw Error('В вопросе '+(i+1)+' должно быть от 2 до 8 вариантов.');if(labels.some(x=>x.length>160))throw Error('Вариант слишком длинный (максимум 160 символов).');if(new Set(labels).size!==labels.length)throw Error('Уберите повторяющиеся варианты в вопросе '+(i+1)+'.');return{id:'q'+(i+1),text,type:q.type,required:q.required,options:labels.map((label,j)=>({id:'o'+(j+1),label}))}});return{title,common_note_label:$('common').value.trim(),questions}}
const frame=$('frame');
function apply(){try{const data=read();if(!loaded)throw Error('Предпросмотр ещё загружается.');frame.contentWindow.render(data);$('status').textContent='Предпросмотр обновлён.';return data}catch(e){$('status').textContent=e.message;return null}}
function init(){ $('title').value=state.title;$('common').value=state.common_note_label;draw() }
$('title').addEventListener('input',changed);$('common').addEventListener('input',changed);
$('add').addEventListener('click',()=>{if(state.questions.length>=10)return;state.questions.push({text:'',type:'single',required:false,options:'Вариант 1\nВариант 2'});draw();changed();$('question-'+(state.questions.length-1)).focus()});
$('apply').addEventListener('click',apply);$('reset').addEventListener('click',()=>{if(confirm('Сбросить текущий черновик?')){state=initial();init();apply()}});
$('export').addEventListener('click',()=>{try{const data=read();const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=el('a');a.href=url;a.download='choiceform.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);$('status').textContent='JSON подготовлен.'}catch(e){$('status').textContent=e.message}});
let observer;frame.addEventListener('load',()=>{try{loaded=true;const doc=frame.contentDocument;const fit=()=>{frame.style.height=Math.ceil(doc.getElementById('footer').getBoundingClientRect().bottom+24)+'px'};observer?.disconnect();observer=new ResizeObserver(fit);observer.observe(doc.querySelector('.wrap'));apply();fit()}catch(e){$('status').textContent='Не удалось загрузить предпросмотр.'}});
init();
