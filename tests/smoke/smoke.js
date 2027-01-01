// Самопроверка настоящего приложения (только из исходников: GitHub Actions на Windows).
// Проверяет то, чего не может эмулятор: настоящий Chromium, окна, подмены до загрузки страницы, прокси, страницы программы.
const http=require('http'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
module.exports=async api=>{
 const {app,webContents}=api,OUT=process.env.MB_SMOKE_OUT||path.join(process.cwd(),'smoke-out');
 fs.mkdirSync(OUT,{recursive:true});
 const results=[],notes=[],uiErrors=[],crashes=[],seen=[];
 const check=(name,ok,info)=>{results.push({name,ok:!!ok,info:info===undefined?'':String(info).slice(0,300)});console.log((ok?'OK   ':'FAIL ')+name+(info===undefined?'':' — '+info))};
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 const within=(p,ms,v)=>Promise.race([Promise.resolve(p).catch(()=>v),sleep(ms).then(()=>v)]);
 const js=(wc,code)=>within(wc.executeJavaScript(code,true),9000,null),go=(wc,url)=>within(wc.loadURL(url),12000,null);
 let done=false;
 const finish=()=>{if(done)return;done=true;
  const bad=results.filter(r=>!r.ok).length;
  const md=['## Самопроверка на Windows: '+(bad?'есть замечания ('+bad+')':'всё прошло'),'','| | Проверка | Подробности |','|-|-|-|',
   ...results.map(r=>'| '+(r.ok?'✅':'❌')+' | '+r.name+' | '+r.info.replace(/\|/g,'/').replace(/\r?\n/g,' ')+' |'),'',...notes,
   uiErrors.length?'\n**Ошибки страниц программы:**\n'+uiErrors.slice(0,20).map(x=>'- '+x).join('\n'):'',crashes.length?'\n**Сбои:**\n'+crashes.slice(0,10).map(x=>'- '+x).join('\n'):''].join('\n');
  fs.writeFileSync(path.join(OUT,'summary.md'),md);fs.writeFileSync(path.join(OUT,'report.json'),JSON.stringify({results,uiErrors,crashes,notes},null,1));
  app.exit(bad?1:0);
 };
 const guard=setTimeout(()=>{check('проверка уложилась во время',false,'остановлено по таймауту');finish()},230000);
 process.on('uncaughtException',e=>crashes.push('uncaught: '+((e&&e.stack)||e)));
 process.on('unhandledRejection',e=>crashes.push('rejection: '+((e&&e.stack)||e)));
 app.on('render-process-gone',(e,wc,d)=>crashes.push('render gone: '+(d&&d.reason)));
 const watch=wc=>wc.on('console-message',(...a)=>{const e=a[0]||{},level=e.level!==undefined?e.level:a[1],msg=e.message!==undefined?e.message:a[2];let url='';try{url=wc.getURL()}catch{}
  if((level==='error'||level===3)&&/^file:/.test(url))uiErrors.push(path.basename(url.split('?')[0])+': '+msg)});
 webContents.getAllWebContents().forEach(watch);app.on('web-contents-created',(e,wc)=>watch(wc));
 // страница, которая запоминает, что она увидела самым первым своим скриптом
 const page="<!doctype html><html><head><meta charset=\"utf-8\"><title>smoke</title><script>window.__early=(()=>{let gpu='';try{const g=document.createElement('canvas').getContext('webgl'),x=g&&g.getExtension('WEBGL_debug_renderer_info');gpu=x?g.getParameter(x.UNMASKED_RENDERER_WEBGL):''}catch(e){}return{cores:navigator.hardwareConcurrency,mem:navigator.deviceMemory,tz:Intl.DateTimeFormat().resolvedOptions().timeZone,lang:navigator.language,langs:navigator.languages.join(),sw:screen.width,ow:outerWidth,ua:navigator.userAgent,gpu}})()</script></head><body><h1>MultiBrowser smoke</h1></body></html>";
 // измерение (пока без оценки): что видят фоновый поток и кадр с другого сайта
 const seenBy="({cores:navigator.hardwareConcurrency,lang:navigator.language,tz:Intl.DateTimeFormat().resolvedOptions().timeZone})";
 const deep="<!doctype html><meta charset=\"utf-8\"><body><script>window.__deep=new Promise(res=>{const out={};let n=2;const one=()=>{if(--n===0)res(out)};try{const w=new Worker(URL.createObjectURL(new Blob(['postMessage("+seenBy+")'],{type:'text/javascript'})));w.onmessage=e=>{out.worker=e.data;one()};w.onerror=one}catch(e){one()}addEventListener('message',e=>{if(e.data&&e.data.frame){out.frame=e.data.frame;one()}});const f=document.createElement('iframe');f.src='http://other.test/frame';document.body.appendChild(f);setTimeout(()=>res(out),5000)})</script>";
 const frame="<!doctype html><script>parent.postMessage({frame:"+seenBy+"},'*')</script>";
 // подделка под чат claude.ai: для проверки скрипта «продолжить после лимита»
 const chat="<!doctype html><meta charset=\"utf-8\"><body><div data-testid=\"user-message\">скрипт для «Остановлено из-за лимита использования. Теперь можно попробовать снова.» и «Повторить попытку»</div><div><p>Ответ с цитатой: «Остановлено из-за лимита использования. Теперь можно попробовать снова.» "+"и ещё длинный текст ответа помощника. ".repeat(30)+"</p><button aria-label=\"Повторить\">↻</button></div><div id=\"slot\"></div><fieldset><div data-testid=\"chat-input\" class=\"ProseMirror\" contenteditable=\"true\" style=\"min-height:30px;width:400px;border:1px solid\"><p data-placeholder=\"Ответить Claude\"><br></p></div><button aria-label=\"Отправить отзыв\">o</button><button aria-label=\"Отправить сообщение\">↑</button></fieldset><script>window.sent=[];window.wrong=0;const ed=document.querySelector('[data-testid=chat-input]'),slot=document.getElementById('slot'),empty=ed.innerHTML;window.clearBox=()=>{ed.innerHTML=empty};document.querySelector('[aria-label=\"Отправить отзыв\"]').onclick=()=>{wrong++};document.querySelector('[aria-label=\"Отправить сообщение\"]').onclick=()=>{const v=ed.textContent.trim();if(v){sent.push(v);clearBox();slot.innerHTML=''}};window.limit=()=>{slot.innerHTML='<div><div><div><span><svg width=\"16\" height=\"16\"><title>info</title></svg></span><div><span>Остановлено из-за лимита использования.</span><span>Теперь можно попробовать снова.</span></div></div><div><div><button type=\"button\"><span>Повторить</span> <span>попытку</span></button></div></div></div></div>'}</script>";
 const serve=(q,s)=>{s.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store'});s.end(/\/deep/.test(q.url)?deep:/\/frame/.test(q.url)?frame:/\/chat/.test(q.url)?chat:page)};
 const proxy=http.createServer((q,s)=>{if(/\/drop/.test(q.url)){seen.push(q.url);q.socket.destroy();return}if(q.method==='POST'){let b='';q.on('data',d=>b+=d);q.on('end',()=>{seen.push('POST '+q.url+' '+b);serve(q,s)});return}seen.push(q.url);serve(q,s)});
 proxy.on('connect',(q,sock)=>{sock.on('error',()=>{});sock.end('HTTP/1.1 502 Bad Gateway\r\n\r\n')});
 const local=http.createServer(serve);
 const listen=srv=>new Promise(r=>srv.listen(0,'127.0.0.1',()=>r(srv.address().port)));
 const loaded=async wc=>{await sleep(300);for(let i=0;i<100&&(wc.isLoading()||!wc.getURL());i++)await sleep(100);await sleep(300)};
 const shot=async(wc,n)=>{try{const img=await wc.capturePage();fs.writeFileSync(path.join(OUT,n+'.png'),img.toPNG())}catch(e){notes.push('Снимок '+n+' не сделан: '+e.message)}};
 const early=wc=>js(wc,'window.__early');
 try{
  const proxyPort=await listen(proxy),localPort=await listen(local);
  await sleep(4000);
  const W1=api.windows().find(w=>!w.dead);
  check('окно программы открылось',W1&&!W1.win.isDestroyed()&&W1.win.isVisible());
  api.cfg().autoGeo=false;
  const made=api.addProfile({name:'Самопроверка',mode:'proxy',type:'http',host:'127.0.0.1',port:String(proxyPort)});
  const list=api.load(),prof=list.find(x=>x.id===made.id);
  Object.assign(prof,{fp:{cores:6,mem:4,sw:1366,sh:768,gpu:3},tz:'America/Edmonton',lang:'en-CA',seed:4242});api.save(list);
  api.useW(W1);const t0=Date.now();const t=await api.newTab(made.id,'http://smoke.test/index.html');const wc=t.view.webContents;
  notes.push('Первая вкладка подготовлена за '+(Date.now()-t0)+' мс.');
  await loaded(wc);const e1=await early(wc);
  check('запросы идут через прокси профиля',seen.some(u=>/smoke\.test\/index/.test(u)),seen[0]||'прокси не получил ни одного запроса');
  check('процессор подменён до первого скрипта страницы',e1&&e1.cores===6,e1&&e1.cores);
  check('часовой пояс подменён',e1&&e1.tz==='America/Edmonton',e1&&e1.tz);
  check('язык подменён',e1&&e1.lang==='en-CA',e1&&e1.lang);
  check('список языков как у обычного Chrome',e1&&e1.langs==='en-CA,en',e1&&e1.langs);
  check('экран не меньше заданного',e1&&e1.sw>=1366,e1&&(e1.sw+' (окно '+e1.ow+')'));
  check('User-Agent без признаков Electron',e1&&/Chrome\//.test(e1.ua)&&!/Electron|multibrowser/i.test(e1.ua),e1&&e1.ua);
  if(e1&&e1.gpu)check('видеокарта подменена',/UHD Graphics 630/.test(e1.gpu),e1.gpu);else notes.push('WebGL на машине GitHub недоступен: подмена видеокарты не проверялась.');
  await shot(W1.win.webContents,'1-window');await shot(wc,'2-page');
  check('пустая служебная страница не осталась в истории «назад»',!(wc.navigationHistory?wc.navigationHistory.canGoBack():wc.canGoBack()));
  const same=e=>e&&e.cores===6&&e.tz==='America/Edmonton'&&e.lang==='en-CA',brief=e=>e?e.cores+', '+e.tz+', '+e.lang:'нет данных';
  // ссылка, открытая сайтом в новой вкладке
  const n0=W1.tabs.length;await js(wc,"window.open('http://smoke.test/popup','_blank');0");
  for(let i=0;i<80&&W1.tabs.length===n0;i++)await sleep(100);
  const pt=W1.tabs.find(x=>x!==t&&x.pid===made.id);
  if(pt){await sleep(1500);await loaded(pt.view.webContents);const ep=await early(pt.view.webContents);check('подмены в новой вкладке, открытой ссылкой',same(ep),brief(ep))}else check('подмены в новой вкладке, открытой ссылкой',false,'вкладка не открылась');
  // вкладка, восстановленная «лениво» (так открываются вкладки после перезапуска)
  api.useW(W1);const lz=await api.newTab(made.id,'http://smoke.test/lazy',true,undefined,true);
  const notYet=!seen.some(u=>/smoke\.test\/lazy/.test(u));api.useW(W1);api.activate(lz.id);await sleep(1500);await loaded(lz.view.webContents);
  const el1=await early(lz.view.webContents);check('ленивая вкладка не грузится заранее',notYet);check('подмены в ленивой вкладке при первом открытии',same(el1),brief(el1));
  await go(wc,'http://127.0.0.1:'+localPort+'/');await loaded(wc);const e2=await early(wc);
  check('память подменена (защищённая страница)',e2&&e2.mem===4,e2&&e2.mem);
  check('подмены держатся после перехода',e2&&e2.cores===6&&e2.tz==='America/Edmonton',e2&&(e2.cores+', '+e2.tz));
  await go(wc,'http://smoke.test/deep');await loaded(wc);const dp=await js(wc,'window.__deep');
  check('страница с кадром другого сайта загружается, а не зависает',!wc.isLoading()&&!!dp,wc.isLoading()?'всё ещё грузится':'');
  const show=v=>v?v.cores+' ядер, '+v.lang+', '+v.tz:'не ответил';
  check('фоновый поток (Web Worker) видит настройки профиля',dp&&dp.worker&&dp.worker.cores===6&&dp.worker.lang==='en-CA'&&dp.worker.tz==='America/Edmonton',show(dp&&dp.worker));
  check('встроенный кадр с другого сайта видит настройки профиля',dp&&dp.frame&&dp.frame.cores===6&&dp.frame.lang==='en-CA'&&dp.frame.tz==='America/Edmonton',show(dp&&dp.frame));
  await go(wc,'http://smoke.test/drop');await sleep(3000);
  check('вместо пустого окна показана страница ошибки',/error\.html/.test(wc.getURL()),wc.getURL().split('?')[0]);
  await shot(wc,'3-error');
  api.useW(W1);const f=await api.newTab(made.id,pathToFileURL(path.join(app.getAppPath(),'ui','fpcheck.html')).href);await sleep(10000);
  const rows=await f.view.webContents.executeJavaScript("[...document.querySelectorAll('#tb tr')].map(r=>r.innerText.replace(/\\s+/g,' '))").catch(()=>[]);
  check('страница «Что видят сайты» построилась',rows.length>=12,rows.length+' строк');
  notes.push('\n<details><summary>Что видят сайты (тестовый профиль)</summary>\n\n```\n'+rows.join('\n')+'\n```\n</details>');
  await shot(f.view.webContents,'4-fingerprint');
  for(const kind of Object.keys(api.PAGES)){
   const before=uiErrors.length;let tab=null;
   try{api.useW(W1);tab=api.openPage(kind)}catch(e){check('страница «'+kind+'» открывается',false,e.message);continue}
   await sleep(1000);check('страница «'+(api.PAGES[kind].title||kind)+'» без ошибок',uiErrors.length===before,uiErrors.slice(before).join('; '));
   if(tab&&['manager','settings','stats'].includes(kind))await shot(tab.view.webContents,'5-'+kind);
  }
  try{api.useW(W1);const W2=api.createWindow({});await sleep(2000);api.useW(W1);api.moveTabToWindow(f,W1,W2,0);await sleep(1000);
   check('вкладка переносится в другое окно',W2.tabs.includes(f)&&!W1.tabs.includes(f));await shot(W2.win.webContents,'6-second-window');
  }catch(e){check('вкладка переносится в другое окно',false,e.message)}
  // наборы вкладок: сохранить вкладки окна и открыть их снова в новом окне
  try{api.useW(W1);const tabs=api.windowSetTabs(W1);const saved=api.storeSet('Самопроверка',tabs);
   const set=JSON.parse(fs.readFileSync(path.join(app.getPath('userData'),'sets.json'),'utf8'))[0];const nw=api.windows().filter(w=>!w.dead).length;
   await api.openSet(set.id);await sleep(1500);const all=api.windows().filter(w=>!w.dead),W3=all[all.length-1];
   check('набор вкладок сохраняется и открывается в новом окне',saved&&all.length===nw+1&&W3.tabs.length===tabs.length,'вкладок в наборе '+tabs.length+', открыто '+(W3&&W3.tabs.length));
   const second=W3.tabs[1];if(second){check('в открытом наборе остальные вкладки ждут своей очереди',!!second.deferred);api.useW(W3);api.activate(second.id);await sleep(1500);await loaded(second.view.webContents);
    check('вкладка из набора загружается при переключении',!second.deferred&&/^http/.test(second.view.webContents.getURL()),second.view.webContents.getURL())}
  }catch(e){check('набор вкладок сохраняется и открывается в новом окне',false,e.message)}
  // своё расширение из папки
  try{const dir=path.join(app.getPath('userData'),'my-extension');fs.mkdirSync(dir,{recursive:true});
   fs.writeFileSync(path.join(dir,'manifest.json'),'\uFEFF// комментарий, как допускает Chrome\n'+JSON.stringify({manifest_version:3,name:'Проверочное',version:'1.0',content_scripts:[{matches:['http://smoke.test/*'],js:['c.js'],run_at:'document_end'}]}));
   const mark=v=>fs.writeFileSync(path.join(dir,'c.js'),"document.documentElement.setAttribute('data-mbx','"+v+"')");mark('v1');
   const r=await api.addExtFolder(dir);check('своя папка расширения принимается',r&&r.ok,r&&(r.error||r.name));
   api.useW(W1);const x=await api.newTab(made.id,'http://smoke.test/ext');const xw=x.view.webContents;await loaded(xw);await sleep(500);
   const g1=await js(xw,"document.documentElement.getAttribute('data-mbx')");check('расширение из своей папки работает на странице',g1==='v1',g1);
   mark('v2');await api.extUnload(r.id);await api.applyExts([made.id]);await sleep(2500);await loaded(xw);await sleep(500);
   const g2=await js(xw,"document.documentElement.getAttribute('data-mbx')");check('после правки файлов и «Перезагрузить» действует новая версия',g2==='v2',g2);
   await api.extUnload(r.id);
  }catch(e){check('своя папка расширения',false,e.message)}
  // скрипт «продолжить после лимита» в фоновой вкладке
  try{api.useW(W1);const c=await api.newTab(made.id,'http://smoke.test/chat');const cw=c.view.webContents;await loaded(cw);
   await js(cw,api.builtinCode('b-claude-limit',{cooldown:30})+';0');
   api.useW(W1);api.activate(t.id);
   await sleep(6000);const s0=await js(cw,'JSON.stringify(sent)');
   await js(cw,"document.querySelector('.ProseMirror').textContent='мой черновик';limit();0");await sleep(9000);
   const s1=await js(cw,"JSON.stringify([sent,document.querySelector('.ProseMirror').textContent])");
   await js(cw,"clearBox();0");await sleep(16000);const s2=await js(cw,'JSON.stringify(sent)'),wr=await js(cw,'wrong');
   check('скрипт лимита: слова в переписке его не запускают',s0==='[]',s0);
   check('скрипт лимита: черновик в поле не трогает',s1==='[[],"мой черновик"]',s1);
   check('скрипт лимита: после плашки сам пишет «продолжить» и отправляет один раз (вкладка в фоне)',s2==='["продолжить"]',s2);
   check('скрипт лимита: не нажимает посторонние кнопки',wr===0,wr);
  }catch(e){check('скрипт лимита',false,e.message)}
  // освобождение памяти
  try{const openAt=async n=>{api.useW(W1);const x=await api.newTab(made.id,'http://smoke.test/mem'+n);await loaded(x.view.webContents);return x};
   const a1=await openAt(1),a2=await openAt(2),a3=await openAt(3);
   await js(a2.view.webContents,"document.body.insertAdjacentHTML('beforeend','<textarea></textarea>');document.querySelector('textarea').value='черновик';0");
   await sleep(1500);const freed=await within(api.freeTabs({}),30000,-1);await sleep(2500);
   const url=x=>x.view.webContents.getURL();
   check('«Освободить память» выгружает неактивную вкладку',freed>0&&!!a1.deferred&&url(a1)==='about:blank',freed+' вкл.');
   check('открытая вкладка и вкладка с набранным текстом не выгружаются',!a3.deferred&&!a2.deferred&&/mem2/.test(url(a2))&&/mem3/.test(url(a3)));
   api.useW(W1);api.activate(a1.id);await sleep(1200);await loaded(a1.view.webContents);const em=await early(a1.view.webContents);
   check('выгруженная вкладка загружается снова с подменами',/mem1/.test(url(a1))&&em&&em.cores===6&&em.tz==='America/Edmonton',url(a1));
  }catch(e){check('освобождение памяти',false,e.message)}
  // всплывающие окна входа: связь с открывшей страницей, подмены, формы
  try{api.useW(W1);const o=await api.newTab(made.id,'http://smoke.test/opener');const ow=o.view.webContents;await loaded(ow);
   const nextTab=async n=>{for(let i=0;i<60&&W1.tabs.length===n;i++)await sleep(100);const x=W1.tabs.find(y=>y.opener===o.id||W1.tabs.indexOf(y)===W1.tabs.indexOf(o)+1);await sleep(1200);if(x)await loaded(x.view.webContents);return x};
   const probe=x=>js(x.view.webContents,'JSON.stringify({opener:!!window.opener,e:window.__early&&[__early.cores,__early.tz]})');
   let n=W1.tabs.length;await js(ow,"window.addEventListener('message',e=>window.back=e.data);window.open('http://id.other.test/login','login','width=500,height=600');0");
   let p1=await nextTab(n);const r1=p1&&await probe(p1);
   check('окно входа сохраняет связь со страницей и получает подмены',r1==='{"opener":true,"e":[6,"America/Edmonton"]}',r1||'окно не открылось');
   if(p1){await js(p1.view.webContents,"window.opener.postMessage('ok','*');0");await sleep(500);check('окно входа передаёт ответ открывшей странице',await js(ow,'window.back')==='ok');
    const k=W1.tabs.length;await js(p1.view.webContents,'window.close();0');await sleep(1200);api.useW(W1);
    check('после window.close окно убирается и открывшая вкладка снова на экране',W1.tabs.length===k-1&&W1.active===o.id,k+' → '+W1.tabs.length)}
   api.useW(W1);api.activate(o.id);await sleep(300);n=W1.tabs.length;
   await js(ow,"const a=document.createElement('a');a.href='http://id.other.test/link';a.target='_blank';document.body.appendChild(a);a.click();0");
   const p2=await nextTab(n);const r2=p2&&await probe(p2);check('ссылка «в новой вкладке» получает подмены',r2==='{"opener":false,"e":[6,"America/Edmonton"]}',r2||'не открылась');
   api.useW(W1);api.activate(o.id);await sleep(300);n=W1.tabs.length;const posts=seen.length;
   await js(ow,"const f=document.createElement('form');f.method='post';f.target='_blank';f.action='http://id.other.test/form';f.innerHTML='<input name=q value=1>';document.body.appendChild(f);f.submit();0");
   const p3=await nextTab(n);const r3=p3&&await probe(p3),sent=seen.slice(posts).filter(u=>/\/form/.test(u));
   check('форма в новой вкладке отправляется один раз и с данными',sent.length===1&&/^POST .*q=1/.test(sent[0]),sent.join(' | '));
   check('страница из формы получает подмены',r3==='{"opener":false,"e":[6,"America/Edmonton"]}',r3||'не открылась');
  }catch(e){check('всплывающие окна',false,e.message)}
  const m=app.getAppMetrics();notes.push('\nПамять всего: '+Math.round(m.reduce((a,x)=>a+x.memory.workingSetSize,0)/1024)+' МБ, процессов: '+m.length+'.');
 }catch(e){check('проверка дошла до конца',false,(e&&e.stack)||e)}
 check('без сбоев во время проверки',!crashes.length,crashes[0]);
 check('без ошибок на страницах программы',!uiErrors.length,uiErrors[0]);
 clearTimeout(guard);finish();
};
