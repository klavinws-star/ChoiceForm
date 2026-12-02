// Showcase-only controls. No data leaves this demo.
const pick=(id,text,type,labels,required=false)=>({id,text,type,required,options:labels.map((label,i)=>({id:String(i+1),label}))});
const scenarios={
  background:DEMO,
  design:{title:'Согласуем дизайн сайта?',common_note_label:'Расскажите о требованиях, которые не вошли в вопросы.',questions:[
    pick('style','Какое направление дизайна выбрать?','single',['Минимализм','Редакционный стиль','Ретро / Y2K'],true),
    pick('features','Что важно на главной странице?','multi',['Адаптивность','Микроанимации','Быстрая загрузка','Интерактивное портфолио']),
    pick('notes','Что должно отличать сайт от других?','text',[])
  ]},
  planning:{title:'Спланируем запуск проекта?',common_note_label:'Другие пожелания к запуску.',questions:[
    pick('priority','Какой результат важнее на первом этапе?','single',['Работающий прототип','Готовый дизайн','Публичный релиз'],true),
    pick('tasks','Какие задачи включить?','multi',['Исследование','Разработка','Тестирование','Документация']),
    pick('deadline','Уточните сроки или ограничения','text',[])
  ]},
  feedback:{title:'Расскажите о впечатлениях',common_note_label:'Любые дополнительные замечания.',questions:[
    pick('rating','Насколько удобно пользоваться формой?','single',['Очень удобно','В целом удобно','Есть трудности'],true),
    pick('improve','Что стоит улучшить?','multi',['Внешний вид','Понятность вопросов','Скорость работы','Доступность']),
    pick('comment','Что ещё вы хотели бы предложить?','text',[])
  ]}
};
const scenario=document.getElementById('scenario');
const theme=document.getElementById('demo-theme');
scenario.addEventListener('change',()=>{render(scenarios[scenario.value]);status.classList.remove('error')});
theme.addEventListener('click',()=>{const light=document.documentElement.dataset.theme!=='light';document.documentElement.dataset.theme=light?'light':'dark';theme.setAttribute('aria-pressed',String(light));theme.querySelector('span').textContent=light?'Светлая':'Тёмная'});

if(new URLSearchParams(location.search).has('builder')){document.querySelector('.demo-toolbar').style.display='none'}
