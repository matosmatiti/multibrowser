// Самопроверка настоящего приложения (только из исходников: GitHub Actions на Windows).
// Проверяет то, чего не может эмулятор: настоящий Chromium, окна, подмены до загрузки страницы, прокси, страницы программы.
const http=require('http'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
module.exports=async api=>{
 const {app,webContents}=api,OUT=process.env.MB_SMOKE_OUT||path.join(process.cwd(),'smoke-out');
 fs.mkdirSync(OUT,{recursive:true});
 const results=[],notes=[],uiErrors=[],crashes=[],seen=[];
 const check=(name,ok,info)=>{results.push({name,ok:!!ok,info:info===undefined?'':String(info).slice(0,300)});console.log((ok?'OK   ':'FAIL ')+name+(info===undefined?'':' — '+info))};
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 let done=false;
 const finish=()=>{if(done)return;done=true;
  const bad=results.filter(r=>!r.ok).length;
  const md=['## Самопроверка на Windows: '+(bad?'есть замечания ('+bad+')':'всё прошло'),'','| | Проверка | Подробности |','|-|-|-|',
   ...results.map(r=>'| '+(r.ok?'✅':'❌')+' | '+r.name+' | '+r.info.replace(/\|/g,'/').replace(/\r?\n/g,' ')+' |'),'',...notes,
   uiErrors.length?'\n**Ошибки страниц программы:**\n'+uiErrors.slice(0,20).map(x=>'- '+x).join('\n'):'',crashes.length?'\n**Сбои:**\n'+crashes.slice(0,10).map(x=>'- '+x).join('\n'):''].join('\n');
  fs.writeFileSync(path.join(OUT,'summary.md'),md);fs.writeFileSync(path.join(OUT,'report.json'),JSON.stringify({results,uiErrors,crashes,notes},null,1));
  app.exit(bad?1:0);
 };
 const guard=setTimeout(()=>{check('проверка уложилась во время',false,'остановлено по таймауту');finish()},150000);
 process.on('uncaughtException',e=>crashes.push('uncaught: '+((e&&e.stack)||e)));
 process.on('unhandledRejection',e=>crashes.push('rejection: '+((e&&e.stack)||e)));
 app.on('render-process-gone',(e,wc,d)=>crashes.push('render gone: '+(d&&d.reason)));
 const watch=wc=>wc.on('console-message',(...a)=>{const e=a[0]||{},level=e.level!==undefined?e.level:a[1],msg=e.message!==undefined?e.message:a[2];let url='';try{url=wc.getURL()}catch{}
  if((level==='error'||level===3)&&/^file:/.test(url))uiErrors.push(path.basename(url.split('?')[0])+': '+msg)});
 webContents.getAllWebContents().forEach(watch);app.on('web-contents-created',(e,wc)=>watch(wc));
 // страница, которая запоминает, что она увидела самым первым своим скриптом
 const page="<!doctype html><html><head><meta charset=\"utf-8\"><title>smoke</title><script>window.__early=(()=>{let gpu='';try{const g=document.createElement('canvas').getContext('webgl'),x=g&&g.getExtension('WEBGL_debug_renderer_info');gpu=x?g.getParameter(x.UNMASKED_RENDERER_WEBGL):''}catch(e){}return{cores:navigator.hardwareConcurrency,mem:navigator.deviceMemory,tz:Intl.DateTimeFormat().resolvedOptions().timeZone,lang:navigator.language,sw:screen.width,ow:outerWidth,ua:navigator.userAgent,gpu}})()</script></head><body><h1>MultiBrowser smoke</h1></body></html>";
 const serve=(q,s)=>{s.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store'});s.end(page)};
 const proxy=http.createServer((q,s)=>{seen.push(q.url);if(/\/drop/.test(q.url)){q.socket.destroy();return}serve(q,s)});
 proxy.on('connect',(q,sock)=>{sock.on('error',()=>{});sock.end('HTTP/1.1 502 Bad Gateway\r\n\r\n')});
 const local=http.createServer(serve);
 const listen=srv=>new Promise(r=>srv.listen(0,'127.0.0.1',()=>r(srv.address().port)));
 const loaded=async wc=>{await sleep(300);for(let i=0;i<100&&(wc.isLoading()||!wc.getURL());i++)await sleep(100);await sleep(300)};
 const shot=async(wc,n)=>{try{const img=await wc.capturePage();fs.writeFileSync(path.join(OUT,n+'.png'),img.toPNG())}catch(e){notes.push('Снимок '+n+' не сделан: '+e.message)}};
 const early=wc=>wc.executeJavaScript('window.__early').catch(()=>null);
 try{
  const proxyPort=await listen(proxy),localPort=await listen(local);
  await sleep(4000);
  const W1=api.windows().find(w=>!w.dead);
  check('окно программы открылось',W1&&!W1.win.isDestroyed()&&W1.win.isVisible());
  api.cfg().autoGeo=false;
  const made=api.addProfile({name:'Самопроверка',mode:'proxy',type:'http',host:'127.0.0.1',port:String(proxyPort)});
  const list=api.load(),prof=list.find(x=>x.id===made.id);
  Object.assign(prof,{fp:{cores:6,mem:4,sw:1366,sh:768,gpu:3},tz:'America/Edmonton',lang:'en-CA',seed:4242});api.save(list);
  api.useW(W1);const t=await api.newTab(made.id,'http://smoke.test/index.html');const wc=t.view.webContents;
  await loaded(wc);const e1=await early(wc);
  check('запросы идут через прокси профиля',seen.some(u=>/smoke\.test\/index/.test(u)),seen[0]||'прокси не получил ни одного запроса');
  check('процессор подменён до первого скрипта страницы',e1&&e1.cores===6,e1&&e1.cores);
  check('часовой пояс подменён',e1&&e1.tz==='America/Edmonton',e1&&e1.tz);
  check('язык подменён',e1&&e1.lang==='en-CA',e1&&e1.lang);
  check('экран не меньше заданного',e1&&e1.sw>=1366,e1&&(e1.sw+' (окно '+e1.ow+')'));
  check('User-Agent без признаков Electron',e1&&/Chrome\//.test(e1.ua)&&!/Electron|multibrowser/i.test(e1.ua),e1&&e1.ua);
  if(e1&&e1.gpu)check('видеокарта подменена',/UHD Graphics 630/.test(e1.gpu),e1.gpu);else notes.push('WebGL на машине GitHub недоступен: подмена видеокарты не проверялась.');
  await shot(W1.win.webContents,'1-window');await shot(wc,'2-page');
  await wc.loadURL('http://127.0.0.1:'+localPort+'/').catch(()=>{});await loaded(wc);const e2=await early(wc);
  check('память подменена (защищённая страница)',e2&&e2.mem===4,e2&&e2.mem);
  check('подмены держатся после перехода',e2&&e2.cores===6&&e2.tz==='America/Edmonton',e2&&(e2.cores+', '+e2.tz));
  await wc.loadURL('http://smoke.test/drop').catch(()=>{});await sleep(3000);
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
  const m=app.getAppMetrics();notes.push('\nПамять всего: '+Math.round(m.reduce((a,x)=>a+x.memory.workingSetSize,0)/1024)+' МБ, процессов: '+m.length+'.');
 }catch(e){check('проверка дошла до конца',false,(e&&e.stack)||e)}
 check('без сбоев во время проверки',!crashes.length,crashes[0]);
 check('без ошибок на страницах программы',!uiErrors.length,uiErrors[0]);
 clearTimeout(guard);finish();
};
