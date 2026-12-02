// Local snapshot library. Saved forms are independent from the working draft.
const LIBRARY_KEY='choiceform-studio-library-v1';
const MAX_SAVED=40;
const cloneDraft=d=>JSON.parse(JSON.stringify(d));
function readLibrary(storage){const raw=storage.getItem(LIBRARY_KEY);if(!raw)return [];const data=JSON.parse(raw);if(!Array.isArray(data)||data.length>MAX_SAVED||data.some(x=>!x||typeof x.id!=='string'||!x.id.trim()||!Number.isFinite(x.updated)||Math.abs(x.updated)>8640000000000000||!validDraft(x.draft)))throw Error('Повреждённая библиотека');if(new Set(data.map(x=>x.id)).size!==data.length)throw Error('Повторяющиеся ID');return data}
function writeLibrary(storage,items){if(items.length>MAX_SAVED)throw Error('Лимит: 40 сохранённых анкет.');storage.setItem(LIBRARY_KEY,JSON.stringify(items));return items}
function addSnapshot(items,draft,id,now){if(typeof id!=='string'||!id.trim()||!Number.isFinite(now)||Math.abs(now)>8640000000000000)throw Error('Invalid snapshot metadata');if(!validDraft(draft)||!draft.title.trim())throw Error('Укажите название анкеты.');if(items.some(x=>x.id===id))throw Error('Повтор ID');return [{id,updated:now,draft:cloneDraft(draft)},...items]}
function copySnapshot(items,id,newId,now){const src=items.find(x=>x.id===id);if(!src)throw Error('Анкета не найдена');const draft=cloneDraft(src.draft);draft.title=draft.title.slice(0,151)+' — копия';return addSnapshot(items,draft,newId,now)}
function findSnapshots(items,query){const q=query.trim().toLocaleLowerCase();return items.filter(x=>!q||x.draft.title.toLocaleLowerCase().includes(q)||x.draft.questions.some(v=>v.text.toLocaleLowerCase().includes(q))).sort((a,b)=>b.updated-a.updated)}
function removeSnapshot(items,id){return items.filter(x=>x.id!==id)}
// UI
let savedForms=[],libraryReady=true;
const newId=()=>crypto.randomUUID();
const notifyLibrary=message=>$('library-status').textContent=message;
try{savedForms=readLibrary(localStorage)}catch(e){libraryReady=false;notifyLibrary('Не удалось прочитать библиотеку. Сохранение отключено.')}
function updateLibrary(next,message){try{if(!libraryReady)throw Error('Библиотека недоступна');savedForms=writeLibrary(localStorage,next);drawLibrary();notifyLibrary(message)}catch(e){notifyLibrary('Ошибка: '+e.message)}}
function drawLibrary(){const list=$('saved-list');list.replaceChildren();$('saved-count').textContent=savedForms.length+' / '+MAX_SAVED;$('save-form').disabled=!libraryReady||savedForms.length>=MAX_SAVED;const filtered=findSnapshots(savedForms,$('saved-search').value);if(!filtered.length){list.append(el('p','saved-empty',savedForms.length?'Ничего не найдено.':'Пока нет сохранённых анкет. Добавьте текущую форму в библиотеку.'));return}for(const item of filtered){const card=el('article','saved-card');const title=el('h3','',item.draft.title);const meta=el('p','',item.draft.questions.length+' вопр. · '+new Date(item.updated).toLocaleDateString('ru-RU'));const actions=el('div','saved-actions');const open=button('Открыть','Открыть '+item.draft.title,()=>{if(allowReplace()){replaceDraft(cloneDraft(item.draft),'Анкета открыта.');notifyLibrary('Загружена: '+item.draft.title)}});const copy=button('Копия','Дублировать '+item.draft.title,()=>{try{updateLibrary(copySnapshot(savedForms,item.id,newId(),Date.now()),'Копия сохранена.')}catch(e){notifyLibrary(e.message)}},savedForms.length>=MAX_SAVED);const del=button('Удалить','Удалить '+item.draft.title,()=>{if(confirm('Удалить сохранённую анкету «'+item.draft.title+'»?'))updateLibrary(removeSnapshot(savedForms,item.id),'Анкета удалена.')});del.classList.add('remove');actions.append(open,copy,del);card.append(title,meta,actions);list.append(card)}}
$('saved-search').addEventListener('input',drawLibrary);
$('save-form').addEventListener('click',()=>{try{updateLibrary(addSnapshot(savedForms,currentDraft(),newId(),Date.now()),'Новая копия анкеты сохранена.')}catch(e){notifyLibrary(e.message)}});
window.addEventListener('storage',e=>{if(e.key===LIBRARY_KEY){try{savedForms=readLibrary(localStorage);drawLibrary()}catch{notifyLibrary('Не удалось обновить библиотеку.')}}});
drawLibrary();
