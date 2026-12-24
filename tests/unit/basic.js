const H=require('./harness.js');const path=require('path');
const main=path.resolve(process.argv[2]||require('path').resolve(__dirname,'../../main.js'));
(async()=>{
 const call=async(ch,...a)=>{const f=H.ipc.get(ch);if(!f){H.errors.push('нет обработчика '+ch);return}try{return await f(H.ev(),...a)}catch(e){H.errors.push('IPC '+ch+': '+(e.stack||e))}};
 require(main);await H.wait(100);
 const W=()=>H.wins[0];
 await H.wait(300);
 const r=await call('add',{name:'A',mode:'proxy',type:'socks5',host:'1.2.3.4',port:'1080',user:'u',pass:'p'});
 await call('add',{name:'B',mode:'none'});
 const list=(await call('list')).profiles;console.log('profiles',list.length);
 const [a,b]=list;
 await call('newTab',a.id);await call('newTab',b.id);await H.wait(150);
 await call('openManager');await call('openSettings');await call('openScripts');await H.wait(100);
 const hk=(wc,i)=>wc.emit('before-input-event',{preventDefault(){}},{type:'keyDown',control:true,shift:false,alt:false,key:'t',code:'KeyT',...i});
 for(const k of [{key:'d',code:'KeyD'},{key:'h',code:'KeyH'},{key:'j',code:'KeyJ'},{key:'F12',code:'F12',control:false},{key:'Tab',code:'Tab'},{key:'1',code:'Digit1'},{key:'f',code:'KeyF'},{key:'+',code:'Equal'},{key:'t',code:'KeyT',shift:true},{key:'w',code:'KeyW'}])hk(W().webContents,k);
 await H.wait(100);
 await call('showMenu',{x:10,y:10,align:'right'});await call('newTabMenu',{x:10,y:10,align:'left'});await call('menuGet');await call('menuPick','a0');await H.wait(50);
 await call('bmToggle');await call('bmList');await call('histList',{q:''});await call('scSave',{name:'t',code:'1',match:'*',runAt:'load'});await call('scList');
 await call('importProfiles','X | socks5://a:b@1.1.1.1:1\nY');await call('checkConn',a.id);await call('getProfile',a.id);await call('updateProfile',{id:a.id,name:'A2',downloadDir:''});
 await call('setSettings',{theme:'dark',bmBar:true});await call('getSettings');await call('toggleDownloads');await call('dlList');await call('setMode','side');await call('activate',1);await call('closeTab',1);
 await call('closeTab',2);await H.wait(100);
 for(const ex of (process.argv[3]||'').split(',').filter(Boolean)){const [ch,arg]=ex.split(':');await call(ch,arg?JSON.parse(arg):undefined)}
 W().close();await H.wait(100);
 console.log(H.errors.length?'ERRORS:\n'+H.errors.join('\n'):'NO ERRORS');process.exit(H.errors.length?1:0);
})();
