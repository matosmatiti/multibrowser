// Фоновые потоки, чужие кадры и наборы вкладок
const H=require('./harness.js');const path=require('path'),fs=require('fs'),vm=require('vm');
const main=path.resolve(__dirname,'../../main.js');
const shells=()=>H.wins.filter(w=>w.o&&w.o.titleBarStyle==='hidden'&&!w._d);
const lastTabs=w=>{const m=[...w.webContents.sent].reverse().find(x=>x[0]==='tabs');return m&&m[1]};
const out=(...a)=>{console.log(...a);if(a.some(v=>v===false))H.errors.push('проверка не прошла: '+a[0])};
setTimeout(()=>{console.log('TIMEOUT');process.exit(2)},60000);
(async()=>{try{
 const call=async(ch,...a)=>{const f=H.ipc.get(ch);if(!f){H.errors.push('нет '+ch);return}return f({sender:shells()[0].webContents},...a)};
 require(main);await H.wait(300);
 await call('add',{name:'А',mode:'none'});await call('add',{name:'Б',mode:'none'});const ps=(await call('list')).profiles;const W=shells()[0];
 await call('updateProfile',{id:ps[0].id,fp:{cores:'12'},tz:'America/Edmonton',lang:'en-CA'});
 await call('newTab',ps[0].id);await H.wait(200);
 const view=W.contentView.children.filter(v=>v.webContents&&!String(v.webContents._u||'').startsWith('file:')).slice(-1)[0],dbg=view.webContents.debugger;
 out('auto-attach requested for workers and frames without pausing them (pausing froze cross-site frames):',(H.cdp||[]).some(c=>c[0]==='Target.setAutoAttach'&&c[1].autoAttach===true&&c[1].waitForDebuggerOnStart===false));
 const child=async(type,sid)=>{H.cdp=[];dbg.emit('message',{},'Target.attachedToTarget',{sessionId:sid,targetInfo:{type}},'');await H.wait(40);return H.cdp.filter(c=>c[2]===sid)};
 let c=await child('worker','s-w');const names=c.map(x=>x[0]);
 out('worker: script first, then resume:',names.join(',')==='Runtime.evaluate,Runtime.runIfWaitingForDebugger');
 // сам скрипт потока
 class WorkerNavigator{};for(const k of ['hardwareConcurrency','deviceMemory','language','languages'])Object.defineProperty(WorkerNavigator.prototype,k,{get(){return 'real'},configurable:true});
 class GL{getParameter(){return 'real'}}
 const self={WorkerNavigator,WebGLRenderingContext:GL,Function,WeakMap,Proxy,Reflect,Object,Math,JSON};self.self=self;vm.createContext(self);vm.runInContext(c[0][1].expression,self);
 const n=new WorkerNavigator(),g=new GL();
 out('inside the worker: cores',n.hardwareConcurrency,n.hardwareConcurrency===12,'| language',n.language,n.language==='en-CA','| languages',n.languages.join(),n.languages.join()==='en-CA,en','| GPU spoofed:',/ANGLE/.test(g.getParameter(37446)));
 c=await child('iframe','s-f');const nm=c.map(x=>x[0]);
 out('cross-site frame gets timezone, language, fingerprint script, then resumes:',nm.includes('Emulation.setTimezoneOverride')&&nm.includes('Emulation.setLocaleOverride')&&c.some(x=>x[0]==='Page.addScriptToEvaluateOnNewDocument'&&x[1].source.includes('__mbFP'))&&nm[nm.length-1]==='Runtime.runIfWaitingForDebugger');
 c=await child('service_worker','s-s');out('any other target is only resumed (never left hanging):',c.map(x=>x[0]).join()==='Runtime.runIfWaitingForDebugger');
 // ---------- предзагрузочный скрипт ----------
 const ask=sender=>{const e={sender,returnValue:undefined};H.ipcOn.get('mb-fp')(e);return e.returnValue};
 out('preload gets the profile script for a tab:',String(ask(view.webContents)).includes('__mbFP'),'| and an empty answer (never nothing) for anything else:',ask({id:-1})==='');
 // ---------- расширение из своей папки ----------
 const dir=path.join(H.tmp,'my-ext');fs.mkdirSync(dir,{recursive:true});
 H.importFile=dir;let r=await call('extAddFolder');out('folder without manifest is rejected:',/manifest/.test(r.error||''));
 fs.writeFileSync(path.join(dir,'manifest.json'),'\uFEFF// comment\n{"manifest_version":3,"name":"Mine","version":"2.0"}');
 r=await call('extAddFolder');let E=await call('extList');const mine=E.exts.find(x=>x.dev);
 out('own folder added (BOM and comment allowed):',r.ok===true&&!!mine&&mine.name==='Mine'&&mine.version==='2.0'&&mine.dir===dir);
 out('enabled for every profile:',E.profiles.every(q=>q.enabled.includes(mine.id)),'| reload works:',(await call('extReload',mine.id)).ok===true);
 await call('extRemove',mine.id);E=await call('extList');out('removing keeps the files in the folder:',!E.exts.some(x=>x.dev)&&fs.existsSync(path.join(dir,'manifest.json')));
 H.importFile=null;out('cancel adds nothing:',(await call('extAddFolder')).canceled===true);
 // ---------- наборы вкладок ----------
 await call('newTab',ps[1].id);await H.wait(150);
 const pr=call('setFromProfiles',[ps[0].id,ps[1].id]);await H.wait(150);
 const answer=async(text,i=0)=>{for(let k=0;k<30;k++){const d=[...H.wins].reverse().find(w=>!w._d&&w.webContents._q&&!w.webContents._ans);if(d){d.webContents._ans=1;await H.ipc.get('dlgResult')({sender:d.webContents},{id:+d.webContents._q.id,i,text});return true}await H.wait(40)}return false};
 await answer('Соцсети');out('set saved from selected profiles:',await pr===true);
 let L=await call('setsList');out('list:',JSON.stringify(L.map(x=>[x.name,x.n])),L.length===1&&L[0].n===2);
 const nw=shells().length;await call('setOpen',L[0].id);await H.wait(300);
 const W2=shells()[shells().length-1],tb=lastTabs(W2);out('opens in a new window with both tabs:',shells().length===nw+1&&tb.tabs.length===2,'| second one waits:',tb.tabs[1].sleep===true);
 const pr2=call('setFromProfiles',[ps[0].id]);await H.wait(150);await answer('Соцсети');await pr2;L=await call('setsList');out('saving under the same name replaces it:',L.length===1&&L[0].n===1);
 const pr3=call('setFromProfiles',[ps[0].id]);await H.wait(150);await answer('x',1);out('cancel saves nothing:',await pr3===false&&(await call('setsList')).length===1);
 await call('setDelete',L[0].id);out('deleted:',(await call('setsList')).length===0);
}catch(e){H.errors.push('test: '+(e&&e.stack||e))}
 console.log(H.errors.length?'ERRORS:\n'+H.errors.join('\n'):'NO ERRORS');process.exit(H.errors.length?1:0);
})();
