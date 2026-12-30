const $=i=>document.getElementById(i);
const el=(t,x,c)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e};
let msgT=null;const msg=(t,err)=>{const m=$('msg');m.textContent=t;m.className=err?'err':'';clearTimeout(msgT);if(t)msgT=setTimeout(()=>{m.textContent=''},5000)};
async function load(){const d=await api.extList(),L=$('list');L.replaceChildren();$('none').hidden=d.exts.length>0;
 for(const x of d.exts){const c=el('div',null,'ex'),h=el('div',null,'eh'),n=el('div',null,'');
  n.append(el('span',x.name,'nm'),el('span','MV'+(x.mv||'?')+(x.version?' · '+x.version:''),'badge'));
  if(x.dev)n.append(el('span','своя папка','badge'));
  const del=el('button',x.dev?'Убрать':'Удалить');del.onclick=async()=>{if(await api.confirm(x.dev?'Убрать «'+x.name+'» из браузера? Файлы в твоей папке останутся.':'Удалить расширение «'+x.name+'»?')){await api.extRemove(x.id);load()}};
  const btns=el('div',null,'');
  if(x.dev){const rl=el('button','Перезагрузить');rl.onclick=async()=>{rl.disabled=true;const r=await api.extReload(x.id);rl.disabled=false;if(r.error)msg(r.error,true);else{msg('Перезагружено: вкладки профилей обновлены');load()}};btns.append(rl,' ')}
  btns.append(del);h.append(n,btns);c.append(h);
  if(x.dev)c.append(el('div',x.dir,'m'));
  if(x.error)c.append(el('div',x.error,'m'));
  {const al=el('label',null,'cb2'),ac=el('input');ac.type='checkbox';ac.checked=(d.all||[]).includes(x.id);ac.onchange=async()=>{await api.extAll({id:x.id,on:ac.checked});msg(ac.checked?'Включено для всех профилей, включая новые':'Новые профили больше не получат это расширение сами');load()};al.append(ac,'Для всех профилей, включая новые');c.append(al)}
  const pr=el('div',null,'pr');
  if(!d.profiles.length)pr.append(el('span','Профилей пока нет.','m'));
  for(const p of d.profiles){const lb=el('label'),cb=el('input');cb.type='checkbox';cb.checked=p.enabled.includes(x.id);
   cb.onchange=async()=>{await api.extToggle({id:x.id,pid:p.id,on:cb.checked});msg('Готово: страницы профиля «'+p.name+'» обновлены')};
   lb.append(cb,p.name);pr.append(lb)}
  c.append(pr);L.append(c)}}
$('folder').onclick=async()=>{const r=await api.extAddFolder();if(!r||r.canceled)return;if(r.error)msg(r.error,true);else{msg('Загружено: «'+r.name+'», включено для всех профилей');load()}};
$('inst').onclick=async()=>{const v=$('src').value.trim();if(!v){msg('Вставь ссылку или идентификатор',true);return}
 $('inst').disabled=true;$('inst').textContent='Скачиваю…';const r=await api.extInstall(v);$('inst').disabled=false;$('inst').textContent='Установить';
 if(r.error)msg(r.error,true);else{msg('Установлено. Включи расширение у нужных профилей.');$('src').value='';load()}};
$('src').addEventListener('keydown',e=>{if(e.key==='Enter')$('inst').click()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()});
load();

$('upd').onclick=async()=>{$('upd').disabled=true;$('upd').textContent='Проверяю…';const r=await api.extUpdate();$('upd').disabled=false;$('upd').textContent='Проверить обновления';
 msg(r&&r.length?'Обновлено: '+r.map(x=>x.name+' '+x.from+' → '+x.to).join(', '):'Все расширения последней версии');load()};
