const $=i=>document.getElementById(i);
let S={mode:'top',tabs:[],profiles:[]},BM={list:[],bar:false},seen=new Set(),finding=false,lastA=null,suppress=false,dragging=false,lastKey='',lastBm='',selected=new Set(),lastSel=null;
const el=(t,x,c)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e};
const XI='<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17"/></svg>',PI='<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>';
const anchor=(e,right)=>{const r=e.currentTarget.getBoundingClientRect();return{x:right?r.right:r.left,y:r.bottom+6,align:right?'right':'left'}};
const TMAX=220,TMIN=40,SPK='<svg viewBox="0 0 24 24"><path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>',MUT='<svg viewBox="0 0 24 24"><path d="M11 5L6 9H3v6h3l5 4z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>';
// ширина вкладок одинаковая: до 220px, уменьшается, когда места не хватает
function tabW(){if(S.mode==='side')return 0;const np=S.tabs.filter(t=>t.pinned).length,n=Math.max(S.tabs.length-np,1),avail=window.innerWidth-8-150-76-np*45-8;return Math.max(TMIN,Math.min(TMAX,Math.floor(avail/n)))}
let FAVD={};api.onFavData(m=>{Object.assign(FAVD,m);lastKey='';render()});
function startDrag(e,t,d){
 if(e.button!==0||S.mode!=='top'||e.target.closest('.x')||e.target.closest('.au'))return;
 const group=selected.has(t.id)&&selected.size>1?[...selected]:null,moving=group||[t.id];
 const sx=e.clientX,sy=e.clientY,strip=$('tabs'),rect=d.getBoundingClientRect(),gx=8+(sx-rect.left),gy=sy;
 const els=[...strip.querySelectorAll('.tab')],ids=S.tabs.map(x=>x.id);if(els.length!==ids.length)return;
 const orig=els.map(x=>x.getBoundingClientRect()),gap=els.length>1?Math.max(0,orig[1].left-orig[0].right):0;
 const di=ids.indexOf(t.id),isMov=i=>moving.includes(ids[i]);
 const oth=[];els.forEach((el,i)=>{if(!isMov(i))oth.push({el,w:orig[i].width,left:orig[i].left})});
 const left0=orig[0].left;let pos=left0;for(const o of oth){o.pc=pos;pos+=o.w+gap}      // положения остальных вкладок, когда выбранные убраны
 const gw=moving.reduce((s,id)=>s+orig[ids.indexOf(id)].width+gap,0);                   // ширина «окна», которое освобождается под выбранные
 const oi=ids.slice(0,di).filter(x=>!moving.includes(x)).length;
 let on=false,idx=oi,detached=false;
 const calc=x=>{let n=0;for(const o of oth)if(x>o.pc+o.w/2)n++;return n};
 const place=()=>{oth.forEach((o,j)=>{const target=j<idx?o.pc:o.pc+gw;o.el.style.transform='translateX('+(target-o.left)+'px)'})};
 const reset=(animate)=>{for(const o of oth){if(!animate)o.el.style.transition='none';o.el.style.transform=''}els.forEach((x,i)=>{x.classList.remove('drag','mem');x.style.transform='';x.style.display='';x.removeAttribute('data-n')});strip.classList.remove('dragging');if(!animate){void strip.offsetWidth;for(const o of oth)o.el.style.transition=''}};
 const off=()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',up)};
 function move(ev){
  if(detached){api.dragMove({x:ev.screenX,y:ev.screenY});return}
  if(!on){if(Math.hypot(ev.clientX-sx,ev.clientY-sy)<7)return;on=true;dragging=true;strip.classList.add('dragging');d.classList.add('drag');
   if(group){d.setAttribute('data-n',String(moving.length));els.forEach((x,i)=>{if(isMov(i)&&x!==d)x.classList.add('mem')})}
   place();try{document.body.setPointerCapture(e.pointerId)}catch{}}
  // потянули за пределы строки вкладок: окно отделяется сразу и идёт за курсором
  if(ev.clientY>62||ev.clientY<-26||ev.clientX<-10||ev.clientX>window.innerWidth+10){
   detached=true;els.forEach((x,i)=>{if(isMov(i))x.style.display='none'});for(const o of oth){o.el.style.transition='none';o.el.style.transform=''}strip.classList.remove('dragging');
   api.dragStart({id:t.id,ids:group,x:ev.screenX,y:ev.screenY,gx,gy});return}
  d.style.transform='translate('+(ev.clientX-sx)+'px,'+Math.max(-6,Math.min(ev.clientY-sy,70))+'px)';
  const n=calc(rect.left+rect.width/2+(ev.clientX-sx));if(n!==idx){idx=n;place()}}
 function up(ev){
  off();try{document.body.releasePointerCapture(e.pointerId)}catch{}
  if(detached){dragging=false;api.dragEnd({x:ev.screenX,y:ev.screenY});suppress=true;setTimeout(()=>{suppress=false},0);reset(false);lastKey='';render();return}   // вкладки, скрытые на время переноса, снова рисуются
  if(!on){dragging=false;return}
  suppress=true;setTimeout(()=>{suppress=false},0);
  // плавно «садим» вкладку на место, затем сообщаем окну
  const slot=idx<oth.length?oth[idx].pc:(oth.length?oth[oth.length-1].pc+oth[oth.length-1].w+gap:left0);
  d.style.transition='transform .15s cubic-bezier(.2,.8,.2,1)';d.style.transform='translate('+(slot-orig[di].left)+'px,0)';
  const changed=group?true:idx!==oi;
  setTimeout(()=>{dragging=false;if(changed){if(group)api.moveTabs({ids:moving,to:idx});else api.moveTab({id:t.id,to:idx})}reset(false);lastKey='';render()},160)}
 window.addEventListener('pointermove',move);window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);
}
function setDot(d,icon,fb){if(icon&&icon.startsWith('img:')){d.textContent='';d.style.background='transparent';const im=document.createElement('img');im.src=icon.slice(4);d.append(im)}else if(icon&&icon.startsWith('emoji:'))d.textContent=icon.slice(6);else d.textContent=icon||fb}
function tab(t,w){const cmp=w&&w<110&&!t.pinned;
 const d=el('div',null,'tab'+(t.id===S.active?' act':'')+(cmp?' cmp':'')+(t.pinned?' pin':'')+(selected.has(t.id)?' sel':'')+(t.sleep?' zz':'')+((t.audible&&!t.muted)?' aud':'')+(seen.has(t.id)?'':' new'));d.style.setProperty('--c',t.color);d.title=t.title;
 let lead=el('span',null,'dot');setDot(lead,t.kindIcon||(S.icons&&S.icons[t.pid]),t.letter);if(t.loading){lead=el('span',null,'spin');lead.style.setProperty('--c',t.color)}d.append(lead);{const fi=t.fav&&FAVD[t.fav];if(fi){const im=document.createElement('img');im.className='fav';im.src=fi;im.alt='';im.draggable=false;d.append(im)}}d.append(el('span',t.title,'ttl'));
 if(t.audible||t.muted){const a=el('button',null,'au');a.innerHTML=t.muted?MUT:SPK;a.title=t.muted?'Включить звук':'Отключить звук';a.onclick=e=>{e.stopPropagation();api.muteTab(t.id)};a.onpointerdown=e=>e.stopPropagation();d.append(a)}
 const x=el('button',null,'x');x.innerHTML=XI;x.title='Закрыть (Ctrl+W)';x.onclick=e=>{e.stopPropagation();api.closeTab(t.id)};d.append(x);
 d.onclick=e=>{if(suppress)return;
  if(e.ctrlKey||e.metaKey){if(selected.has(t.id))selected.delete(t.id);else{if(!selected.size&&S.active!=null)selected.add(S.active);selected.add(t.id)}lastSel=t.id;lastKey='';render();return}
  if(e.shiftKey&&lastSel!=null){const ids=S.tabs.map(x=>x.id),a=ids.indexOf(lastSel),b=ids.indexOf(t.id);if(a>=0&&b>=0)selected=new Set(ids.slice(Math.min(a,b),Math.max(a,b)+1));lastKey='';render();return}
  if(selected.size){selected.clear();lastKey='';render()}lastSel=t.id;api.activate(t.id)};d.onauxclick=e=>{if(e.button===1)api.closeTab(t.id)};
 d.onpointerdown=e=>startDrag(e,t,d);
 d.oncontextmenu=e=>{e.preventDefault();api.tabMenu({id:t.id,anchor:{x:e.clientX,y:e.clientY,align:'left'},ids:selected.has(t.id)?[...selected]:[]})};return d}
function render(){
 const side=S.mode==='side',R=document.documentElement.style,w=tabW();document.body.className=S.mode+(S.incognito?' inc':'');
 R.setProperty('--ox',side?'240px':'0px');R.setProperty('--by',(side?42:82)+'px');R.setProperty('--oy',((side?42:82)+(BM.bar?30:0))+'px');R.setProperty('--tw',(w||TMAX)+'px');
 const a=$('addr');if(document.activeElement!==a)a.value=S.url||'';
 $('star').classList.toggle('on',!!S.starred);$('back').disabled=!S.canBack;$('fwd').disabled=!S.canFwd;$('incb').hidden=!S.incognito;
 $('shc').textContent=S.blocked>0?(S.blocked>99?'99+':String(S.blocked)):'';$('shield').classList.toggle('off',!S.adOn);
 $('shield').title=S.adOn?'Блокировка рекламы и трекеров включена. Заблокировано на странице: '+(S.blocked||0):'Блокировка выключена (нажми, чтобы включить)';
 $('empty').classList.toggle('on',!S.tabs.length&&!S.busy);$('pht').textContent=S.busy||'Открываю страницу…';$('ph').classList.toggle('on',!!S.waiting);$('lbar').classList.toggle('on',!!S.loading);
 // панель закладок и вкладки перестраиваются только при изменении данных (иначе клики теряются при частых обновлениях)
 const bk=JSON.stringify([BM,S.mode,S.favs,S.apid]);
 if(bk!==lastBm){lastBm=bk;const B=$('bmbar');B.hidden=!BM.bar;B.replaceChildren();
  if(BM.bar){
   if(BM.chips){const folders=[...new Set(BM.list.map(b=>b.folder).filter(Boolean))];
    for(const b of BM.list.filter(b=>!b.folder)){const x=el('button',b.title||b.url,'bm');x.title=b.url;x.onclick=()=>api.bmOpenBar({url:b.url});
     x.onauxclick=e=>{if(e.button===1){e.preventDefault();api.bmOpenBar({url:b.url,newTab:true})}};
     x.oncontextmenu=e=>{e.preventDefault();api.bmChipMenu({id:b.id,anchor:{x:e.clientX,y:e.clientY,align:'left'}})};B.append(x)}
    for(const f of folders){const x=el('button','▾ '+f,'bm fd');x.onclick=e=>{const r=e.currentTarget.getBoundingClientRect();api.bmFolderMenu({name:f,anchor:{x:r.left,y:r.bottom+4,align:'left'}})};B.append(x)}
    if(!BM.list.length)B.append(el('span','Закладок пока нет: нажми ☆ в адресной строке','m'))}
   B.append(el('span',null,'bsp'));
   for(const f of S.favs||[]){const x=el('button',(f.on?'● ':'○ ')+f.name,'fv'+(f.on?' on':''));x.disabled=!S.apid;
    x.title=(f.on?'Скрипт включён: нажми, чтобы выключить':'Скрипт выключен: нажми, чтобы включить')+' для этого профиля (его страницы обновятся)';
    x.onclick=()=>api.scToggle({sid:f.id,pid:S.apid,on:!f.on});B.append(x)}}}
 for(const id of [...selected])if(!S.tabs.some(x=>x.id===id))selected.delete(id);
 const ik=Object.keys(S.icons||{}).map(k=>k+':'+(S.icons[k]||'').length).join();
 const key=JSON.stringify([ik,[...selected],S.mode,S.active,w,S.tabs.map(t=>[t.id,t.title,t.color,t.letter,t.audible,t.muted,t.pinned,t.loading,t.fav,t.sleep]),side?S.profiles:0]);
 if(key===lastKey||dragging)return;lastKey=key;
 const T=$('tabs'),G=$('groups');T.replaceChildren();G.replaceChildren();
 if(!side){for(const t of S.tabs)T.append(tab(t,w));const act=T.querySelector('.act');if(act)act.scrollIntoView({block:'nearest',inline:'nearest'})}
 else{for(const p of S.profiles){const h=el('div',null,'gh'),d=el('span',null,'dot');d.style.setProperty('--c',p.color);setDot(d,p.icon,p.name[0].toUpperCase());h.append(d,el('span',p.name));
   if(p.id[0]!=='_'){const b=el('button',null,'ib sm');b.innerHTML=PI;b.title='Новая вкладка в этом аккаунте';b.onclick=()=>api.newTab(p.id);h.append(b)}
   G.append(h);for(const t of S.tabs.filter(x=>x.pid===p.id))G.append(tab(t,0))}
  const n=el('button','+ Новая вкладка…','nb');n.onclick=e=>api.newTabMenu(anchor(e,false));G.append(n)}
 for(const t of S.tabs)seen.add(t.id)}
function openFind(){finding=true;$('aw').hidden=true;$('findbox').hidden=false;$('fq').focus();$('fq').select()}
function closeFind(){finding=false;$('findbox').hidden=true;$('aw').hidden=false;$('fc').textContent='';api.stopFind()}
api.onTabs(s=>{if(finding&&s.active!==lastA)closeFind();lastA=s.active;S=s;render()});
api.onBmState(s=>{BM=s;render()});
const dline=document.createElement('div');dline.id='dline';document.body.append(dline);
api.onDropHint(h=>{const on=!!h;$('top').classList.toggle('drop',on);$('side').classList.toggle('drop',on);
 if(h&&typeof h==='object'){const tp=S.mode==='top';dline.style.display='block';
  if(tp){dline.style.left=(h.line-1)+'px';dline.style.top='6px';dline.style.width='3px';dline.style.height='32px'}
  else{dline.style.top=(h.line-1)+'px';dline.style.left='6px';dline.style.height='3px';dline.style.width='228px'}}
 else dline.style.display='none'});
// положение вкладок сообщаем программе: так при перетаскивании из другого окна вкладка встаёт между нужными вкладками
let lastGeom='',geomT=0;
const reportGeom=()=>{geomT=0;const tp=S.mode==='top',g=[...document.querySelectorAll('.tab')].map(el=>{const r=el.getBoundingClientRect();return tp?[Math.round(r.left),Math.round(r.right)]:[Math.round(r.top),Math.round(r.bottom)]}),k=JSON.stringify(g);if(k!==lastGeom){lastGeom=k;api.stripGeom(g)}};
const schedGeom=()=>{if(!geomT)geomT=requestAnimationFrame(reportGeom)};
new MutationObserver(schedGeom).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['style','class']});window.addEventListener('resize',schedGeom);
api.onDlSummary(s=>{const b=$('dl');b.classList.toggle('act',s.active>0);$('dlb').style.transform='scaleX('+(s.active?Math.max(s.percent,4)/100:0)+')';b.title=s.active?'Загрузки: '+s.active+' ('+s.percent+'%)':'Загрузки (Ctrl+J)'});
api.onFocusAddr(()=>{const a=$('addr');a.focus();a.select()});
api.onShowFind(openFind);api.onFindResult(r=>{$('fc').textContent=r.total?r.n+'/'+r.total:'0'});
api.onUpdate(u=>{const T=$('updt'),B=$('updbar'),F=B.firstElementChild;
 if(u.state==='downloading'){T.hidden=B.hidden=false;T.textContent='Загрузка обновления '+u.percent+'%';F.style.width=u.percent+'%'}
 else if(u.state==='installing'){T.hidden=B.hidden=false;T.textContent='Устанавливаю обновление…';F.style.width='100%'}
 else T.hidden=B.hidden=true});
$('plus').onclick=e=>api.newTabMenu(anchor(e,false));$('menu').onclick=e=>api.showMenu(anchor(e,true));
$('back').onclick=()=>api.nav('back');$('fwd').onclick=()=>api.nav('forward');$('rl').onclick=()=>api.nav('reload');
$('star').onclick=()=>api.bmToggle();$('dl').onclick=()=>api.toggleDownloads();$('shield').onclick=()=>api.adToggle();
$('mgr').onclick=()=>api.openManager();$('set').onclick=()=>api.openSettings();$('mode').onclick=()=>api.setMode(S.mode==='top'?'side':'top');
const addr=$('addr');let fresh=false,sugT=null;
addr.addEventListener('focus',()=>{fresh=true;addr.select()});                 // как в других браузерах: клик выделяет весь адрес
addr.addEventListener('mouseup',e=>{if(fresh){e.preventDefault();fresh=false}});
addr.addEventListener('blur',()=>{fresh=false;clearTimeout(sugT);setTimeout(()=>api.suggestHide(),150)});
addr.addEventListener('input',()=>{clearTimeout(sugT);sugT=setTimeout(()=>{const r=$('aw').getBoundingClientRect();api.suggest({q:addr.value,anchor:{x:r.left,y:r.bottom+4,align:'left',width:r.width}})},110)});
addr.addEventListener('keydown',async e=>{
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();api.suggestMove(e.key==='ArrowDown'?1:-1)}
 else if(e.key==='Enter'){e.preventDefault();const picked=await api.suggestPick();if(!picked)api.navigate(addr.value);addr.blur()}
 else if(e.key==='Escape'){api.suggestHide();addr.value=S.url||'';addr.blur()}});
function pressMenu(btn,dir){let tm=null,fired=false;const an=()=>{const r=btn.getBoundingClientRect();return{x:r.left,y:r.bottom+6,align:'left'}};   // удержание: список страниц
 btn.addEventListener('pointerdown',e=>{if(e.button!==0)return;fired=false;tm=setTimeout(()=>{fired=true;api.navMenu({dir,anchor:an()})},450)});
 const clr=()=>clearTimeout(tm);btn.addEventListener('pointerup',clr);btn.addEventListener('pointerleave',clr);
 btn.addEventListener('click',e=>{if(fired){e.stopImmediatePropagation();e.preventDefault();fired=false}},true);
 btn.addEventListener('contextmenu',e=>{e.preventDefault();api.navMenu({dir,anchor:an()})})}
pressMenu($('back'),'back');pressMenu($('fwd'),'forward');
$('tsearch').onclick=e=>api.tabSearch(anchor(e,false));
api.onFindNext(fw=>{if(finding)api.find({text:$('fq').value,forward:fw,next:true})});
$('fq').oninput=()=>{const q=$('fq').value;if(q)api.find({text:q,forward:true,next:false});else{api.stopFind();$('fc').textContent=''}};
$('fq').onkeydown=e=>{if(e.key==='Enter')api.find({text:$('fq').value,forward:!e.shiftKey,next:true});else if(e.key==='Escape')closeFind()};
$('fn').onclick=()=>api.find({text:$('fq').value,forward:true,next:true});$('fp').onclick=()=>api.find({text:$('fq').value,forward:false,next:true});$('fx').onclick=closeFind;
$('tabs').addEventListener('wheel',e=>{$('tabs').scrollLeft+=e.deltaY});
let lastR='';const sendAnchor=()=>{const r=$('dl').getBoundingClientRect(),k=[r.left,r.right,r.top,r.bottom].join();if(k!==lastR){lastR=k;api.dlAnchor({left:r.left,right:r.right,top:r.top,bottom:r.bottom})}};
api.onDlHit(()=>{const b=$('dl');b.classList.remove('hit');void b.offsetWidth;b.classList.add('hit')});
window.addEventListener('resize',()=>{render();sendAnchor()});new MutationObserver(sendAnchor).observe(document.body,{attributes:true});
render();sendAnchor();

document.addEventListener('keydown',e=>{
 if(e.key==='Delete'&&selected.size&&(document.activeElement===document.body)){api.tabsAction({ids:[...selected],action:'close'});selected.clear();lastKey='';render()}
 else if(e.key==='Escape'&&selected.size&&document.activeElement===document.body){selected.clear();lastKey='';render()}});
