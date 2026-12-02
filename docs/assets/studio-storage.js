// Local-only Studio draft and template tools.
const DRAFT_KEY='choiceform-studio-draft-v1';
const question=(text,type,labels=[],required=false)=>({text,type,options:labels.join('\n'),required});
const templates={
 design:initial,
 planning:()=>({title:'Планирование проекта',common_note_label:'Дополнительные ограничения',questions:[question('Что важнее на первом этапе?','single',['Прототип','Дизайн','Релиз'],true),question('Какие этапы включить?','multi',['Исследование','Разработка','Тестирование','Документация']),question('Сроки и пожелания','text')]}),
 feedback:()=>({title:'Обратная связь',common_note_label:'Другие замечания',questions:[question('Как оцениваете результат?','single',['Отлично','Хорошо','Нужны исправления'],true),question('Что стоит улучшить?','multi',['Дизайн','Функциональность','Скорость','Удобство']),question('Ваши предложения','text')]}),
 brief:()=>({title:'Бриф для нового проекта',common_note_label:'Дополнительная информация',questions:[question('Какой результат нужен?','single',['Сайт','Приложение','Дизайн','Другое'],true),question('Какие требования важны?','multi',['Адаптивность','Доступность','Интеграции']),question('Расскажите о задаче','text',[],true)]}),
 blank:()=>({title:'Новая форма',common_note_label:'',questions:[question('','single',['Вариант 1','Вариант 2'])]})
};
function validDraft(d){return d&&typeof d.title==='string'&&d.title.length<=160&&typeof d.common_note_label==='string'&&d.common_note_label.length<=150&&Array.isArray(d.questions)&&d.questions.length>=1&&d.questions.length<=10&&d.questions.every(q=>q&&typeof q.text==='string'&&q.text.length<=350&&['single','multi','text'].includes(q.type)&&typeof q.options==='string'&&q.options.length<=20000&&typeof q.required==='boolean')}
function currentDraft(){return{title:$('title').value,common_note_label:$('common').value,questions:state.questions}}
function saveDraft(){try{localStorage.setItem(DRAFT_KEY,JSON.stringify(currentDraft()));$('draft-state').textContent='Черновик сохранён'}catch{$('draft-state').textContent='Хранилище недоступно'}}
function restoreDraft(){try{const raw=localStorage.getItem(DRAFT_KEY);if(raw){const d=JSON.parse(raw);if(validDraft(d)){state=d;init();if(loaded)apply();$('draft-state').textContent='Черновик восстановлен';return true}}}catch{}return false}
function decodeImport(data){const str=(v,min,max)=>typeof v==='string'&&v.trim().length>=min&&v.length<=max;if(!data||!str(data.title,1,160)||!Array.isArray(data.questions)||data.questions.length<1||data.questions.length>10||!(data.common_note_label===undefined||str(data.common_note_label,0,150)))throw Error('Некорректный формат анкеты.');const ids=new Set();const questions=data.questions.map(q=>{if(!q||!str(q.id,1,32)||ids.has(q.id)||!str(q.text,1,350)||!['single','multi','text'].includes(q.type)||!(q.required===undefined||typeof q.required==='boolean'))throw Error('Некорректный вопрос.');ids.add(q.id);const opts=q.options===undefined?[]:q.options;if(!Array.isArray(opts)||opts.length>8||(q.type==='text'?opts.length!==0:opts.length<2))throw Error('Неверное количество вариантов.');const seen=new Set(),labels=new Set();for(const o of opts){if(!o||!str(o.id,1,32)||seen.has(o.id)||!str(o.label,1,160)||labels.has(o.label.trim())||/[\r\n]/.test(o.label))throw Error('Некорректные варианты.');seen.add(o.id);labels.add(o.label.trim())}return question(q.text,q.type,opts.map(o=>o.label),q.required===true)});return{title:data.title,common_note_label:data.common_note_label??'',questions}}
function replaceDraft(d,message){state=d;init();apply();saveDraft();$('status').textContent=message}
function allowReplace(){return confirm('Заменить текущий черновик? При необходимости сначала скачайте JSON.')}
const oldChanged=changed;changed=function(){oldChanged();saveDraft()};
$('reset').addEventListener('click',saveDraft);
$('template-load').addEventListener('click',()=>{if(allowReplace())replaceDraft(templates[$('template').value](),'Шаблон загружен.')});
$('import').addEventListener('click',()=>$('import-file').click());
$('import-file').addEventListener('change',async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;try{if(file.size>150000)throw Error('Файл слишком большой.');const d=decodeImport(JSON.parse(await file.text()));if(allowReplace())replaceDraft(d,'Анкета импортирована.')}catch(err){$('status').textContent='Импорт: '+err.message}});
$('copy-json').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(JSON.stringify(read(),null,2));$('status').textContent='JSON скопирован.'}catch(e){$('status').textContent='Не удалось скопировать: '+e.message}});
restoreDraft();
