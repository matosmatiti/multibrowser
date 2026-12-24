const H=require('./harness.js');const path=require('path'),fs=require('fs');
const main=path.resolve(process.argv[2]||require('path').resolve(__dirname,'../../main.js'));
const shells=()=>H.wins.filter(w=>w.o&&w.o.titleBarStyle==='hidden');
const lastTabs=w=>{const m=[...w.webContents.sent].reverse().find(x=>x[0]==='tabs');return m&&m[1]};
(async()=>{
 const call=async(ch,sender,...a)=>{const f=H.ipc.get(ch);if(!f){H.errors.push('нет обработчика '+ch);return}try{return await f({sender:sender||shells()[0].webContents},...a)}catch(e){H.errors.push('IPC '+ch+': '+(e.stack||e))}};
 require(main);await H.wait(200);
 await call('add',null,{name:'A',mode:'none'});await call('add',null,{name:'B',mode:'none'});
 const ps=(await call('list')).profiles;
 // пресеты + автоклик на claude.ai
 await call('updateProfile',null,{id:ps[0].id,name:'A',presets:['claude-continue'],notify:false,conn:{mode:'none'}});
 await call('newTab',null,ps[0].id);await H.wait(100);
 const W=shells()[0];const tabView=()=>W.contentView.children.filter(v=>v.webContents&&v.webContents._u&&!String(v.webContents._u).startsWith('file:'));
 // загрузим claude.ai во вкладке
 const tv=tabView()[0];tv.webContents.loadURL('https://claude.ai/chat/1');await H.wait(100);
 const code=(tv.webContents.js||[]).join('\n');console.log('autoclick injected:',code.includes('MB.autoclick')&&code.includes('Продолжить'));
 // контекстное меню
 tv.webContents.emit('context-menu',{},{x:10,y:10,selectionText:'привет',linkURL:'https://a.b/',mediaType:'image',srcURL:'https://a.b/i.png',isEditable:false,editFlags:{}});await H.wait(50);
 const pay=await call('menuGet');console.log('ctx menu items:',pay.items.filter(i=>i.label).map(i=>i.label).join(' | '));
 const tr=pay.items.find(i=>i.label&&i.label.startsWith('Перевести'));console.log('translate item:',!!tr);
 await call('menuPick',null,tr.id);await H.wait(200);
 console.log('translate js calls:',(tv.webContents.js||[]).filter(x=>x.includes('__mbTr')).length);
 // правая кнопка по пустому месту
 tv.webContents.emit('context-menu',{},{x:10,y:10,selectionText:'',linkURL:'',mediaType:'none',isEditable:false,editFlags:{}});await H.wait(30);
 console.log('plain menu:',(await call('menuGet')).items.filter(i=>i.label).map(i=>i.label).join(' | '));
 // разрешения
 const ses=[...H.sessions.values()][0];
 let a=null;ses.permReq({getURL:()=>'https://x.com/'},'notifications',v=>{a=v},{});console.log('notifications (notify=false):',a);
 let b=null;ses.permReq({getURL:()=>'https://x.com/'},'fullscreen',v=>{b=v},{});console.log('fullscreen:',b);
 let c=null;ses.permReq({getURL:()=>'https://x.com/'},'media',v=>{c=v},{requestingUrl:'https://x.com/p'});await H.wait(50);
 const dw=H.wins[H.wins.length-1];await call('dlgResult',dw.webContents,{id:+dw.webContents._q.id,i:0});await H.wait(30);console.log('media allowed:',c);
 let d=null;ses.permReq({getURL:()=>'https://x.com/'},'media',v=>{d=v},{requestingUrl:'https://x.com/p'});console.log('media remembered:',d);
 // перетаскивание: 3 вкладки -> отделить -> вернуть в первое окно
 await call('newTab',null,ps[1].id);await call('newTab',null,ps[1].id);await H.wait(100);
 const before=lastTabs(W).tabs.length;const id=lastTabs(W).tabs[1].id;
 await call('dragStart',null,{id,x:600,y:300,gx:100,gy:20});await H.wait(100);
 console.log('windows after dragStart:',shells().length,'W1 tabs',lastTabs(W).tabs.length,'(было',before+')');
 const W2=shells()[1];const mv=H.ipc;
 // ipcMain.on('dragMove') — вызов напрямую не зарегистрирован в ipc map, проверим через dragEnd поверх W1
 await call('dragEnd',null,{x:W.getBounds().x+50,y:W.getBounds().y+10});await H.wait(150);
 console.log('after drop on W1 strip: W1 tabs',lastTabs(W).tabs.length,'W2 closed:',W2._d);
 // AWG-конфиг -> sing-box-lx
 const src=fs.readFileSync(main,'utf8');const a1=src.indexOf('function parseWg');const a2=src.indexOf('async function makeTunnel');
 const sandbox={};new Function('sandbox','dec','RES','path',src.slice(a1,a2)+';sandbox.parseWg=parseWg;sandbox.singConfig=singConfig;')(sandbox,s=>s,'R',path);
 const conf='[Interface]\nPrivateKey = KEYKEY=\nAddress = 10.2.0.2/32, 2a07:b944::2:2/128\nDNS = 10.2.0.1\nMTU = 1420\nS1 = 0\nS2 = 0\nS3 = 0\nS4 = 0\nJc = 3\nJmin = 1\nJmax = 3\nH1 = 1\nH2 = 2\nH3 = 3\nH4 = 4\nId = apteka.ru\nIp = quic\nIb = curl\n\n[Peer]\nPublicKey = PUB=\nAllowedIPs = 0.0.0.0/0, ::/0\nEndpoint = 95.173.205.163:88\n';
 const w=sandbox.parseWg(conf);const cfg=sandbox.singConfig({vpn:conf},1080,w,true);
 console.log('lx endpoint:',JSON.stringify(cfg.endpoints[0]));
 W.close();await H.wait(150);
 console.log(H.errors.length?'ERRORS:\n'+H.errors.join('\n'):'NO ERRORS');process.exit(H.errors.length?1:0);
})();
