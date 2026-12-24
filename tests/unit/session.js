const H=require('./harness.js');const path=require('path'),fs=require('fs');
const main=path.resolve(process.argv[2]||require('path').resolve(__dirname,'../../main.js'));
const shells=()=>H.wins.filter(w=>w.o&&w.o.titleBarStyle==='hidden');
const lastTabs=w=>{const m=[...w.webContents.sent].reverse().find(x=>x[0]==='tabs');return m&&m[1]};
(async()=>{
 const call=async(ch,sender,...a)=>{const f=H.ipc.get(ch);if(!f){H.errors.push('нет обработчика '+ch);return}try{return await f({sender:sender||shells()[0].webContents},...a)}catch(e){H.errors.push('IPC '+ch+': '+(e.stack||e))}};
 require(main);await H.wait(200);
 const A=await call('add',null,{name:'A',mode:'none'}),B=await call('add',null,{name:'B',mode:'none'});
 const ps=(await call('list')).profiles;
 await call('newTab',null,ps[0].id);await call('newTab',null,ps[1].id);await call('newTab',null,ps[0].id);await H.wait(150);
 let t=lastTabs(shells()[0]);console.log('tabs in W1:',t.tabs.length);
 await call('moveTab',null,{id:t.tabs[2].id,to:0});t=lastTabs(shells()[0]);console.log('after move first:',t.tabs[0].id===3?'moved':'NOT moved');
 await call('detachTab',null,{id:t.tabs[1].id,x:500,y:300});await H.wait(200);
 console.log('shell windows:',shells().length);
 const w2=shells()[1];const t2=lastTabs(w2),t1=lastTabs(shells()[0]);console.log('W1 tabs',t1.tabs.length,'W2 tabs',t2&&t2.tabs.length);
 await call('newTab',w2.webContents,ps[1].id);await H.wait(150);console.log('W2 after newTab from W2:',lastTabs(w2).tabs.length,'W1:',lastTabs(shells()[0]).tabs.length);
 await call('tabMenu',w2.webContents,{id:lastTabs(w2).tabs[0].id,anchor:{x:5,y:5,align:'left'}});await call('menuPick',null,'a0');await H.wait(50);
 // горячие клавиши в кириллической раскладке
 const hk=(wc,i)=>wc.emit('before-input-event',{preventDefault(){}},{type:'keyDown',control:true,shift:false,alt:false,key:'е',code:'KeyT',...i});
 hk(w2.webContents,{});await H.wait(50);
 for(const k of [{key:'в',code:'KeyD'},{key:'р',code:'KeyH'},{key:'о',code:'KeyJ'},{key:'+',code:'Equal'},{key:'ц',code:'KeyW'}])hk(shells()[0].webContents,k);
 await H.wait(100);
 // блокировка рекламы
 const ses=[...H.sessions.values()][0];const tab=shells()[0].contentView.children.find(v=>v.webContents&&v.webContents.id)||null;
 let res=null;if(ses.ad){const wcId=(shells()[0].contentView.children.filter(v=>v!==undefined)[1]||{webContents:{}}).webContents.id;ses.ad({url:'https://doubleclick.net/x.js',resourceType:'script',webContentsId:wcId},r=>{res=r});ses.ad({url:'https://example.com/',resourceType:'mainFrame'},r=>{});}
 console.log('adblock result:',JSON.stringify(res));
 console.log('adInfo:',JSON.stringify(await call('adInfo')));
 // подключения
 console.log('add awg(ok):',JSON.stringify(await call('add',null,{name:'W',mode:'vpn',confText:'[Interface]\nPrivateKey = aaa=\nAddress = 10.0.0.2/32\nDNS = 1.1.1.1\nJc = 3\nJmin = 1\nJmax = 3\nS1 = 0\nS2 = 0\nH1 = 1\nH2 = 2\nH3 = 3\nH4 = 4\nId = x.ru\n\n[Peer]\nPublicKey = bbb=\nAllowedIPs = 0.0.0.0/0\nEndpoint = 1.2.3.4:51820\n'})));
 console.log('add awg(bad):',JSON.stringify(await call('add',null,{name:'W2',mode:'vpn',confText:'[Interface]\nPrivateKey = aaa=\nAddress = 10.0.0.2/32\nS1 = 55\nH1 = 123456\n\n[Peer]\nPublicKey = bbb=\nEndpoint = 1.2.3.4:51820\n'})));
 const pr=await call('getProfile',null,ps[0].id);console.log('conn before:',JSON.stringify(pr.conn));
 console.log('update->proxy:',JSON.stringify(await call('updateProfile',null,{id:ps[0].id,name:'A',conn:{mode:'proxy',type:'http',host:'9.9.9.9',port:'8080',user:'',pass:''}})));
 console.log('conn after:',JSON.stringify((await call('getProfile',null,ps[0].id)).conn));
 const cp=call('uiConfirm',null,'ok?');await H.wait(50);const dw=H.wins[H.wins.length-1];const q=dw.webContents._q;await call('dlgResult',dw.webContents,{id:+q.id,i:0});console.log('confirm ->',await cp);
 await call('setSettings',null,{siteDark:'auto',adblock:false});await call('setMode',null,'side');
 shells()[1].close();await H.wait(100);
 shells()[0].close();await H.wait(200);
 const sess=JSON.parse(fs.readFileSync(path.join(H.tmp,'session.json'),'utf8'));console.log('session windows:',(sess.windows||[]).length,'app.quit:',!!H.app.quitCalled);
 console.log(H.errors.length?'ERRORS:\n'+H.errors.join('\n'):'NO ERRORS');process.exit(H.errors.length?1:0);
})();
