const $=i=>document.getElementById(i);
const el=(t,x,c)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e};
let sortBy=localStorage.getItem('mbSort')||'name',limit=150,lastSig='',all=[],run=[],folder='*',tagSel=new Set(),sel=new Set(),view=localStorage.getItem('mbView')||'table',conf=null;
const PAL=['#ff7a59','#e5484d','#ff6b9a','#b58cff','#6a4c93','#4c8dff','#2ec4c4','#3ecf8e','#8ac926','#ffc247','#9aa5b8','#5b6478'];
const EMO=['💼','🛒','📣','🎮','🎬','📷','🧪','🔒','🏠','💬','📧','📱','💡','🚀','🌍','⭐','🔥','🎯','💰','🛠️','🎵','📚','🤖','🧿'];
function icon(p,big){const s=el('span',null,'ic'+(big?' big':'')),im=p.icon&&p.icon.startsWith('img:');
 s.style.background=im?'transparent':(p.color||'#8b93a5');
 if(im){const i=document.createElement('img');i.src=p.icon.slice(4);s.append(i)}
 else if(p.icon&&p.icon.startsWith('emoji:'))s.textContent=p.icon.slice(6);else s.textContent=(p.name||'?')[0].toUpperCase();return s}
const names=()=>[...new Set(all.map(p=>p.folder).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ru'));
const alltags=()=>{const m=new Map();for(const p of all)for(const t of p.tags||[])m.set(t,(m.get(t)||0)+1);return [...m.entries()].sort((a,b)=>a[0].localeCompare(b[0],'ru'))};
const flag=cc=>cc&&/^[A-Za-z]{2}$/.test(cc)?String.fromCodePoint(...[...cc.toUpperCase()].map(c=>127397+c.charCodeAt(0))):'';
const checkText=p=>{const c=p.lastCheck;if(!c)return '';return c.error?'⚠ '+c.error.slice(0,60):(flag(c.country)+' '+c.ip+' · '+c.ms+' мс').trim()};
const checkTitle=p=>{const c=p.lastCheck;return c?(c.error?c.error:[c.city,c.country].filter(Boolean).join(', ')+' · проверено '+new Date(c.t).toLocaleString('ru-RU')):''};
const sorted=l=>{const a=l.slice();if(sortBy==='recent')a.sort((x,y)=>(y.lastUsed||0)-(x.lastUsed||0)||x.name.localeCompare(y.name,'ru'));else if(sortBy==='new')a.sort((x,y)=>(y.created||0)-(x.created||0)||x.name.localeCompare(y.name,'ru'));else a.sort((x,y)=>x.name.localeCompare(y.name,'ru'));return a};
const visible=()=>{const q=$('q').value.trim().toLowerCase();
 return sorted(all).filter(p=>(folder==='*'||(p.folder||'')===folder)&&[...tagSel].every(t=>(p.tags||[]).includes(t))&&(!q||(p.name+' '+(p.folder||'')+' '+(p.tags||[]).join(' ')+' '+p.kind+' '+(p.note||'')+' '+checkText(p)).toLowerCase().includes(q)))};
function chips(box,p){if(p.folder)box.append(el('span','📁 '+p.folder,'chip'));for(const t of p.tags||[])box.append(el('span','#'+t,'chip'))}
function renameFolder(old,row){const i=el('input');i.value=old;row.replaceChildren(i);i.focus();i.select();let done=false;
 const fin=async ok=>{if(done)return;done=true;const v=i.value.trim();if(ok&&v&&v!==old){await api.profMeta({ids:all.filter(p=>p.folder===old).map(p=>p.id),folder:v});if(folder===old)folder=v}refresh()};
 i.onkeydown=e=>{if(e.key==='Enter')fin(true);else if(e.key==='Escape')fin(false)};i.onblur=()=>fin(true)}
function drawSide(){const F=$('folders');F.replaceChildren();
 const mk=(label,val,n,ed)=>{const row=el('div',null,'f'),b=el('button',null,'fb'+(folder===val?' on':''));b.append(el('span',label),el('span',String(n),'cnt'));b.onclick=()=>{folder=val;draw()};row.append(b);
  if(ed){const o2=el('button','↗','small');o2.title='Открыть все профили папки в этом окне';o2.onclick=()=>api.openProfiles({ids:all.filter(p=>p.folder===val).map(p=>p.id),newWindow:false});row.append(o2);
   const o=el('button','▶','small');o.title='Открыть все профили папки в новом окне';o.onclick=()=>api.openProfiles({ids:all.filter(p=>p.folder===val).map(p=>p.id),newWindow:true});
   const r=el('button','✎','small');r.title='Переименовать';r.onclick=()=>renameFolder(val,row);
   const d=el('button','✕','small');d.title='Удалить папку (профили останутся)';d.onclick=async()=>{if(await api.confirm('Удалить папку «'+val+'»? Профили останутся без папки.')){await api.profMeta({ids:all.filter(p=>p.folder===val).map(p=>p.id),folder:''});if(folder===val)folder='*';refresh()}};
   row.append(o,r,d)}F.append(row)};
 mk('Все профили','*',all.length);mk('Без папки','',all.filter(p=>!p.folder).length);for(const n of names())mk(n,n,all.filter(p=>p.folder===n).length,true);
 const T=$('tags');T.replaceChildren();for(const [t,n] of alltags()){const b=el('button',t+' '+n,'tagc'+(tagSel.has(t)?' on':''));b.onclick=()=>{tagSel.has(t)?tagSel.delete(t):tagSel.add(t);draw()};T.append(b)}
 const dl=$('fl');dl.replaceChildren();for(const n of names()){const o=document.createElement('option');o.value=n;dl.append(o)}}
function actions(p,on){const w=el('div',null,'acts'),sh=el('button','Открыть в оболочке','p'),go=el('button',on?'Закрыть':'Усиленный режим'),ck=el('button','Проверить'),st=el('button','Настройки'),rm=el('button','Удалить'),sd=el('button','Скрипты ▾');
 sh.onclick=()=>api.openInShell(p.id);
 go.onclick=async()=>{if(on)await api.stop(p.id);else{const e=await api.launch(p.id);if(e)await api.alert(e)}refresh()};
 ck.onclick=()=>runCheck(p);st.onclick=()=>editProfile(p.id);
 rm.onclick=async()=>{if(await api.confirm('Удалить профиль «'+p.name+'»?')){sel.delete(p.id);await api.remove(p.id);refresh()}};
 sd.onclick=e=>{e.stopPropagation();scriptMenu(p,sd)};w.append(sh,go,ck,st,rm,sd);return w}
function pick(cb,p){cb.type='checkbox';cb.checked=sel.has(p.id);cb.onchange=()=>{cb.checked?sel.add(p.id):sel.delete(p.id);draw()}}
function draw(){drawSide();const sig=folder+'|'+[...tagSel].join(',')+'|'+$('q').value;if(sig!==lastSig){lastSig=sig;limit=150}const full=visible(),list=full.slice(0,limit),C=$('content');C.replaceChildren();
 $('vt').classList.toggle('on',view==='table');$('vc').classList.toggle('on',view==='cards');
 $('none').hidden=full.length>0;$('none').textContent=all.length?'Ничего не найдено.':'Профилей пока нет. Нажми «+ Новый профиль» и создай первый.';
 $('sel').hidden=!sel.size;$('scnt').textContent=sel.size;
 if(view==='table'){const tb=document.createElement('table');tb.innerHTML='<thead><tr><th></th><th>ПРОФИЛЬ</th><th>ПОДКЛЮЧЕНИЕ</th><th>ПРОВЕРКА</th><th>СТАТУС</th><th></th></tr></thead>';const body=document.createElement('tbody');
  for(const p of list){const on=run.includes(p.id),tr=document.createElement('tr'),c0=document.createElement('td'),cb=el('input');pick(cb,p);c0.append(cb);
   const c1=document.createElement('td'),nm=el('div',null,'nm'),tx=el('div');tx.append(el('b',p.name));chips(tx,p);if(p.note){const nn=el('div',p.note.length>90?p.note.slice(0,90)+'…':p.note,'m');nn.title=p.note;nn.style.fontSize='12px';tx.append(nn)}nm.append(icon(p),tx);c1.append(nm);
   const c2=el('td',p.kind,'m'),cc=el('td',checkText(p),'m'),c3=el('td',on?'● Запущен':'○ Остановлен',on?'on2':'m'),c4=document.createElement('td');cc.title=checkTitle(p);c4.append(actions(p,on));tr.append(c0,c1,c2,cc,c3,c4);body.append(tr)}
  tb.append(body);C.append(tb)}
 else{const g=el('div',null,'cards');
  for(const p of list){const on=run.includes(p.id),c=el('div',null,'card'),top=el('div',null,'top'),cb=el('input');pick(cb,p);
   const nm=el('div',null,'nm2');nm.append(el('b',p.name),el('div',on?'● Запущен':'○ Остановлен',on?'on2':'m'));top.append(cb,icon(p,true),nm);
   const ch=el('div');chips(ch,p);const ck=el('div',checkText(p),'m');ck.title=checkTitle(p);c.append(top,ch,el('div',p.kind,'m'),ck);if(p.note){const nn=el('div',p.note.length>110?p.note.slice(0,110)+'…':p.note,'m');nn.title=p.note;c.append(nn)}c.append(actions(p,on));g.append(c)}C.append(g)}
 if(full.length>limit){const more=el('button','Показать ещё ('+(full.length-limit)+')');more.style.margin='12px 16px';more.onclick=()=>{limit+=150;draw()};C.append(more)}}
async function refresh(){const d=await api.list();all=d.profiles;run=d.running;const ids=new Set(all.map(p=>p.id));for(const i of [...sel])if(!ids.has(i))sel.delete(i);if(!all.length)$('form').hidden=false;draw();drawSets()}
// ---- наборы вкладок
async function drawSets(){const L=await api.setsList(),box=$('sets');$('setsh').hidden=!L.length;box.replaceChildren();
 for(const x of L){const row=el('div',null,'f'),b=el('button',null,'fb'),d=el('button','✕','small');b.append(el('span','▶ '+x.name),el('span',String(x.n),'cnt'));b.title='Открыть набор в новом окне';b.onclick=()=>api.setOpen(x.id);d.title='Удалить набор';d.onclick=async()=>{await api.setDelete(x.id);drawSets()};row.append(b,d);box.append(row)}}
// ---- поиск, вид, папки
$('q').oninput=draw;
$('sort').value=sortBy;$('sort').onchange=()=>{sortBy=$('sort').value;localStorage.setItem('mbSort',sortBy);draw()};
$('vt').onclick=()=>{view='table';localStorage.setItem('mbView',view);draw()};$('vc').onclick=()=>{view='cards';localStorage.setItem('mbView',view);draw()};
$('nfb').onclick=()=>{const v=$('nf').value.trim();if(!v)return;$('nfo').value=v;$('bf').value=v;$('nf').value='';$('form').hidden=false;$('edit').hidden=true;$('imp').hidden=true;$('n').focus()};
$('nf').onkeydown=e=>{if(e.key==='Enter')$('nfb').click()};
// ---- групповые действия
$('bfm').onclick=async()=>{await api.profMeta({ids:[...sel],folder:$('bf').value});$('bf').value='';refresh()};
$('bta').onclick=async()=>{const t=$('bt').value.trim();if(!t)return;await api.profMeta({ids:[...sel],addTags:[t]});$('bt').value='';refresh()};
$('btr').onclick=async()=>{const t=$('bt').value.trim();if(!t)return;await api.profMeta({ids:[...sel],removeTags:[t]});$('bt').value='';refresh()};
$('bo').onclick=()=>api.openProfiles({ids:[...sel]});$('bow').onclick=()=>api.openProfiles({ids:[...sel],newWindow:true});
$('bd').onclick=async()=>{if(await api.confirm('Удалить выбранные профили ('+sel.size+')?')){for(const id of [...sel])await api.remove(id);sel.clear();refresh()}};
$('bx').onclick=()=>{sel.clear();draw()};
$('bset').onclick=async()=>{await api.setFromProfiles([...sel]);drawSets()};
$('bpx').onclick=()=>{$('bpxbox').hidden=!$('bpxbox').hidden;$('bpxm').textContent=''};
$('bpxx').onclick=()=>{$('bpxbox').hidden=true};
$('bpxgo').onclick=async()=>{const r=await api.bulkProxy({ids:[...sel],text:$('bpxt').value,repeat:$('bpxr').checked});
 $('bpxm').textContent=r.error?r.error:'Назначено профилям: '+r.n+(r.bad?'; не распознано строк: '+r.bad:'')+(r.left?'; осталось прокси: '+r.left:'');if(!r.error)refresh()};
$('bchk').onclick=async()=>{const b=$('bchk'),n=sel.size;b.disabled=true;b.textContent='Проверяю ('+n+')…';try{const r=await api.checkMany([...sel])}finally{b.disabled=false;b.textContent='Проверить подключение';refresh()}};
$('bdup').onclick=async()=>{await api.profDuplicate([...sel]);sel.clear();refresh()};
// ---- новый профиль
$('mode').onchange=()=>{const m=$('mode').value;$('px').hidden=m!=='proxy';$('pick').hidden=m!=='vpn'};
$('pick').onclick=async()=>{const r=await api.pickConf();if(r){conf=r.text;$('cf').textContent=r.name}};
$('new').onclick=()=>{$('form').hidden=!$('form').hidden;$('edit').hidden=true;$('imp').hidden=true;$('nfo').value=folder!=='*'?folder:''};
$('cancel').onclick=()=>{$('form').hidden=true};
$('add').onclick=async()=>{const r=await api.add({name:$('n').value,folder:$('nfo').value,mode:$('mode').value,type:$('ty').value,host:$('h').value,port:$('po').value,user:$('us').value,pass:$('pw').value,confText:conf});
 if(r&&r.error){await api.alert(r.error);return}
 $('n').value='';$('us').value='';$('pw').value='';conf=null;$('cf').textContent='';$('form').hidden=true;refresh();if(r&&r.note)await api.alert(r.note)};
// ---- настройки профиля
let eid=null,ecConf=null,eColor='',eIcon='',eBase='#8b93a5';
function swatches(){const box=$('ecolors');box.replaceChildren();for(const c of PAL){const b=el('button',null,'sw'+(eColor===c?' on':''));b.style.background=c;b.title=c;b.onclick=()=>{eColor=c;$('ecustom').value=c;swatches();prev()};box.append(b)}}
function emojis(){const box=$('eemojis');box.replaceChildren();for(const e of EMO){const b=el('button',e,'em'+(eIcon==='emoji:'+e?' on':''));b.onclick=()=>{eIcon='emoji:'+e;emojis();prev()};box.append(b)}}
function prev(){$('eprev').replaceChildren(icon({name:$('en').value||'?',color:eColor||eBase,icon:eIcon},true))}
$('ecustom').oninput=()=>{eColor=$('ecustom').value;swatches();prev()};
$('ecauto').onclick=()=>{eColor='';swatches();prev()};
$('eiclear').onclick=()=>{eIcon='';emojis();prev()};
$('eimgb').onclick=()=>$('eimg').click();
$('eimg').onchange=()=>{const f=$('eimg').files[0];if(!f)return;const r=new FileReader();
 r.onload=()=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),s=Math.min(im.width,im.height);g.drawImage(im,(im.width-s)/2,(im.height-s)/2,s,s,0,0,64,64);eIcon='img:'+c.toDataURL('image/png');emojis();prev()};im.src=r.result};
 r.readAsDataURL(f);$('eimg').value=''};
$('en').oninput=prev;
function showConn(){const m=$('ecm').value;$('epx').hidden=m!=='proxy';$('evp').hidden=m!=='vpn';$('ecomp').hidden=m!=='vpn'}
async function editProfile(id){const d=await api.getProfile(id);if(!d)return;eid=id;ecConf=null;
 const base=all.find(p=>p.id===id);eBase=(base&&base.color)||'#8b93a5';eColor=d.color||'';eIcon=d.icon||'';
 $('en').value=d.name;$('efo').value=d.folder||'';$('etg').value=(d.tags||[]).join(', ');$('est').value=d.start||'';$('esturl').value=d.startUrl||'';$('esturl').hidden=d.start!=='custom';$('ecustom').value=eColor||eBase;swatches();emojis();prev();
 $('ed').value=d.downloadDir||'';$('ed').placeholder='По умолчанию: '+d.effective;
 const c=d.conn||{mode:'none'};$('ecm').value=c.mode;$('ect').value=c.type||'socks5';$('ech').value=c.host||'';$('ecp').value=c.port||'';$('ecu').value=c.user||'';$('ecw').value='';$('ecw').placeholder=c.hasPass?'пароль (пусто = не менять)':'пароль';
 $('ecf').textContent=c.hasVpn?'Текущий конфиг загружен'+(c.vpnNote?' (AmneziaWG→WireGuard)':'')+'. Выбери файл, чтобы заменить.':'Файл не выбран';showConn();
 $('eac').checked=!!(d.autoclick&&d.autoclick.on);$('eacr').value=(d.autoclick&&d.autoclick.rules)||'';$('ent').checked=d.notify!==false;
 const lib=await api.scList(),L=$('esl');L.replaceChildren();if(!lib.length)L.append(el('span','Скриптов пока нет.','m'));
 for(const s of lib){const lb=el('label'),cb=el('input');cb.type='checkbox';cb.value=s.id;cb.checked=(d.scripts||[]).includes(s.id);lb.append(cb,s.name);L.append(lb)}
 await fillFp(d);loadPerms(id);$('enote').value=d.note||'';$('ecompat').checked=!!d.vpnCompat;
 $('edit').hidden=false;$('form').hidden=true;$('imp').hidden=true;$('edit').scrollIntoView({block:'nearest'})}
const TZS=['Europe/Moscow','Europe/Kyiv','Europe/Minsk','Europe/London','Europe/Berlin','Europe/Paris','Europe/Madrid','Europe/Rome','Europe/Warsaw','Europe/Istanbul','Asia/Dubai','Asia/Tbilisi','Asia/Yerevan','Asia/Almaty','Asia/Tashkent','Asia/Bangkok','Asia/Singapore','Asia/Shanghai','Asia/Tokyo','Asia/Seoul','Asia/Kolkata','Australia/Sydney','America/New_York','America/Chicago','America/Denver','America/Los_Angeles','America/Toronto','America/Sao_Paulo','America/Mexico_City','Africa/Cairo','UTC'];
const LANGS_UI=[['','Язык: по IP профиля (авто)'],['ru-RU','ru-RU русский'],['en-US','en-US английский (США)'],['en-GB','en-GB английский (Великобритания)'],['de-DE','de-DE немецкий'],['fr-FR','fr-FR французский'],['es-ES','es-ES испанский'],['it-IT','it-IT итальянский'],['pt-BR','pt-BR португальский (Бразилия)'],['pl-PL','pl-PL польский'],['uk-UA','uk-UA украинский'],['tr-TR','tr-TR турецкий'],['ja-JP','ja-JP японский'],['ko-KR','ko-KR корейский'],['zh-CN','zh-CN китайский'],['ar-SA','ar-SA арабский']];
function fillSel(sel,opts,cur){sel.replaceChildren();for(const [v,l] of opts){const o=document.createElement('option');o.value=String(v);o.textContent=l;sel.append(o)}sel.value=cur==null?'':String(cur)}
async function fillFp(d){const o=await api.fpOptions(),f=d.fp||{},a=d.fpEff.auto;
 $('fpseed').value=d.seed;
 fillSel($('fpcores'),[['','Ядер: авто ('+a.cores+')'],...o.cores.map(n=>[n,n+' ядер'])],f.cores);
 fillSel($('fpmem'),[['','Память: авто ('+a.mem+' ГБ)'],...o.mem.map(n=>[n,n+' ГБ'])],f.mem);
 fillSel($('fpscr'),[['','Экран: авто ('+a.screen+')'],...o.screens.map(x=>[x,x.replace('x','×')])],f.sw&&f.sh?f.sw+'x'+f.sh:'');
 fillSel($('fpgpu'),[['','Видеокарта: авто ('+a.gpu+')'],...o.gpus.map((g,i)=>[i,g])],f.gpu);
 $('fpcv').checked=f.canvas!==false;$('fpau').checked=f.audio!==false;$('fprtc').value=f.webrtc||'';
 const dl=$('tzl');dl.replaceChildren();for(const z of TZS){const x=document.createElement('option');x.value=z;dl.append(x)}
 $('etz').value=d.tz||'';$('geomode').value=d.geoMode||'';$('geolat').value=d.geoLat;$('geolon').value=d.geoLon;$('geoxy').hidden=d.geoMode!=='manual';fillSel($('elang'),LANGS_UI,d.lang||'')}
$('est').onchange=()=>{$('esturl').hidden=$('est').value!=='custom'};
$('fpview').onclick=()=>api.openFpCheck(eid);
$('geomode').onchange=()=>{$('geoxy').hidden=$('geomode').value!=='manual'};
const PN={media:'камера и микрофон',geolocation:'геолокация',notifications:'уведомления','clipboard-read':'чтение буфера обмена','display-capture':'запись экрана',midi:'MIDI',openExternal:'открытие программ'};
async function loadPerms(id){const box=$('eperms');box.replaceChildren();const L=await api.permList(id);
 if(!L.length){box.append(el('span','Запомненных разрешений нет.','m'));return}
 for(const x of L){const row=el('div',null,'row2'),tx=el('span',x.origin.replace('https://','').replace('http://','')+' · '+(PN[x.perm]||x.perm)+' · '+(x.allow?'разрешено':'запрещено'));
  const b=el('button','✕','small');b.title='Забыть решение';b.onclick=async()=>{await api.permRemove({id,kind:x.kind,key:x.key});loadPerms(id)};row.append(tx,b);box.append(row)}}
$('fpnew').onclick=()=>{$('fpseed').value=1+Math.floor(Math.random()*2147483000)};
$('ecm').onchange=showConn;
$('ecpick').onclick=async()=>{const r=await api.pickConf();if(r){ecConf=r.text;$('ecf').textContent=r.name}};
$('epick').onclick=async()=>{const f=await api.pickFolder();if(f)$('ed').value=f};
$('ereset').onclick=()=>{$('ed').value=''};
$('ecancel').onclick=()=>{$('edit').hidden=true};
$('esm').onclick=()=>api.openScripts();
$('erp').onclick=async()=>{await api.resetPerms(eid);await api.alert('Запомненные разрешения сайтов сброшены.')};
$('esave').onclick=async()=>{const r=await api.updateProfile({id:eid,name:$('en').value,downloadDir:$('ed').value,color:eColor,icon:eIcon,folder:$('efo').value,tags:$('etg').value.split(',').map(s=>s.trim()).filter(Boolean),start:$('est').value,startUrl:$('esturl').value,
 conn:{mode:$('ecm').value,type:$('ect').value,host:$('ech').value,port:$('ecp').value,user:$('ecu').value,pass:$('ecw').value,confText:ecConf},
 geoMode:$('geomode').value,geoLat:$('geolat').value,geoLon:$('geolon').value,note:$('enote').value,vpnCompat:$('ecompat').checked,seed:parseInt($('fpseed').value)||undefined,tz:$('etz').value.trim(),lang:$('elang').value,
 fp:{cores:$('fpcores').value,mem:$('fpmem').value,sw:($('fpscr').value.split('x')[0]||''),sh:($('fpscr').value.split('x')[1]||''),gpu:$('fpgpu').value,canvas:$('fpcv').checked,audio:$('fpau').checked,webrtc:$('fprtc').value},
 autoclick:{on:$('eac').checked,rules:$('eacr').value},notify:$('ent').checked,scripts:[...$('esl').querySelectorAll('input:checked')].map(x=>x.value)});
 if(r&&r.error){await api.alert(r.error);return}$('edit').hidden=true;refresh();if(r&&r.note)await api.alert(r.note)};
// ---- импорт списком
$('bulk').onclick=()=>{$('imp').hidden=!$('imp').hidden;$('form').hidden=true;$('edit').hidden=true;$('impm').textContent=''};
$('impx').onclick=()=>{$('imp').hidden=true};
$('impgo').onclick=async()=>{const r=await api.importProfiles($('impt').value);$('impm').textContent='Создано профилей: '+r.n+(r.bad.length?'. Не распознано строк: '+r.bad.length:'');if(r.n){$('impt').value='';refresh()}};
// ---- проверка подключения
let cres=null;
async function runCheck(p){const box=$('chk');box.hidden=false;$('cgeo').hidden=true;$('cgeo').disabled=false;$('ct').textContent='Проверяю подключение профиля «'+p.name+'»…';
 const r=await api.checkConn(p.id);
 if(r.error){$('ct').textContent='Профиль «'+p.name+'»: не удалось проверить. '+r.error;return}
 let cn=r.country||'?';try{cn=new Intl.DisplayNames(['ru'],{type:'region'}).of(r.country)}catch{}
 cres={id:p.id,tz:r.tz,lang:r.lang};
 $('ct').textContent='Профиль «'+p.name+'»: IP '+r.ip+' · '+cn+(r.city?', '+r.city:'')+' · '+(r.tz||'?')+' · '+r.ms+' мс'+(r.org?' · '+r.org:'');
 if(r.tz){$('cgeo').hidden=false;$('cgeo').textContent='Применить часовой пояс и язык ('+r.tz+', '+r.lang+')'}}
$('cgeo').onclick=async()=>{await api.applyGeo(cres);$('cgeo').disabled=true;$('cgeo').textContent='Применено (для новых вкладок и запусков)';refresh()};
$('cclose').onclick=()=>{$('chk').hidden=true};
// ---- быстрое включение скриптов у профиля
let SM=null;
async function scriptMenu(p,btn){
 if(SM){const same=SM.dataset.pid===p.id;SM.remove();SM=null;if(same)return}
 const lib=await api.scList(),m=el('div');m.id='smenu';m.dataset.pid=p.id;m.append(el('div','Скрипты профиля «'+p.name+'»','smh'));const note=el('div','','smn');
 for(const s of lib){const lb=el('label'),cb=el('input'),tx=el('span');cb.type='checkbox';cb.checked=(p.scripts||[]).includes(s.id);tx.append(el('b',s.name),el('small',s.desc||''));
  cb.onchange=async()=>{await api.scToggle({sid:s.id,pid:p.id,on:cb.checked});p.scripts=cb.checked?[...(p.scripts||[]),s.id]:(p.scripts||[]).filter(x=>x!==s.id);note.textContent='Страницы профиля обновлены'};
  lb.append(cb,tx);m.append(lb)}
 m.append(note);const r=btn.getBoundingClientRect();m.style.top=Math.max(8,Math.min(r.bottom+4,innerHeight-400))+'px';m.style.left=Math.max(8,Math.min(r.right-340,innerWidth-348))+'px';document.body.append(m);SM=m}
document.addEventListener('mousedown',e=>{if(SM&&!SM.contains(e.target)&&!(e.target.closest&&e.target.closest('button'))){SM.remove();SM=null}});
api.onState(refresh);refresh();
