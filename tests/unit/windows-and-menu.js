const H=require('./harness.js');const path=require('path'),fs=require('fs');
const main=path.resolve(process.argv[2]||require('path').resolve(__dirname,'../../main.js'));
const shells=()=>H.wins.filter(w=>w.o&&w.o.titleBarStyle==='hidden');
const lastTabs=w=>{const m=[...w.webContents.sent].reverse().find(x=>x[0]==='tabs');return m&&m[1]};
(async()=>{
 const call=async(ch,sender,...a)=>{const f=H.ipc.get(ch);if(!f){H.errors.push('нет обработчика '+ch);return}try{return await f({sender:sender||shells()[0].webContents},...a)}catch(e){H.errors.push('IPC '+ch+': '+(e.stack||e))}};
 require(main);await H.wait(200);
 await call('add',null,{name:'A',mode:'none'});await call('add',null,{name:'B',mode:'none'});
 const ps=(await call('list')).profiles;const W=shells()[0];
 await call('newTab',null,ps[0].id);await H.wait(80);
 const views=()=>W.contentView.children.filter(v=>v.webContents&&!String(v.webContents._u||'').startsWith('file:'));
 // --- скрипты: библиотека
 const lib=await call('scList');console.log('library:',lib.length,'builtin:',lib.filter(x=>x.builtin).length);
 await call('scToggle',null,{sid:'b-claude-continue',pid:ps[0].id,on:true});await call('scToggle',null,{sid:'b-autoreload',pid:ps[0].id,on:true});
 await call('scCfg',null,{sid:'b-autoreload',pid:ps[0].id,cfg:{seconds:12}});
 const id=await call('scSave',null,{name:'мой',desc:'d',type:'js',match:'*',runAt:'dom-ready',code:"MB.log(MB.params.n)",params:[{key:'n',label:'N',type:'number',def:5}]});
 await call('scToggle',null,{sid:id,pid:ps[0].id,on:true});
 const tv=views()[0];tv.webContents.js=[];tv.webContents.loadURL('https://claude.ai/chat');await H.wait(120);
 const js=(tv.webContents.js||[]).join('\n');
 console.log('autoclick:',js.includes('MB.autoclick')&&js.includes('Продолжить'),'| autoreload param 12:',js.includes('"seconds":12'),'| custom param 5:',js.includes('"n":5'));
 console.log('profile toggles:',JSON.stringify((await call('scProfiles'))[0].enabled));
 // --- фоновая вкладка и вставка после текущей
 await call('newTab',null,ps[0].id);await H.wait(60);
 const cur=lastTabs(W).tabs;const activeId=lastTabs(W).active;
 const v2=views()[views().length-1];
 v2.webContents.woh({url:'https://x.com/a',disposition:'background-tab'});await H.wait(100);
 const t2=lastTabs(W);const ids=t2.tabs.map(t=>t.id);
 console.log('bg open: active unchanged:',t2.active===activeId,'| new tab right after current:',ids.indexOf(activeId)+1===ids.length-1?'(в конце)':ids.indexOf(activeId)+1<ids.length-1?'ok':'?');
 // --- подсказки адреса, поиск вкладок, история назад
 await call('suggest',null,{q:'goo',anchor:{x:100,y:40,align:'left',width:500}});console.log('suggest items:',(await call('menuGet')).items.length);
 await call('suggestMove',null,1);console.log('suggestPick:',await call('suggestPick'));
 await call('tabSearch',null,{x:10,y:10,align:'left'});await H.wait(30);const ts=await call('menuGet');console.log('tab search items:',ts.items.length,'placeholder:',ts.placeholder);
 await call('navMenu',null,{dir:'back',anchor:{x:5,y:5,align:'left'}});console.log('nav back items:',(await call('menuGet')).items.map(i=>i.label).join(','));
 // --- закрепление, звук, инкогнито, новое окно
 const tid=lastTabs(W).tabs[1].id;await call('tabMenu',null,{id:tid,anchor:{x:1,y:1,align:'left'}});console.log('tab menu:',(await call('menuGet')).items.filter(i=>i.label).map(i=>i.label).join(' | '));
 await call('muteTab',null,tid);
 const hk=(wc,i)=>wc.emit('before-input-event',{preventDefault(){}},{type:'keyDown',control:true,shift:false,alt:false,key:'т',code:'KeyN',...i});
 hk(W.webContents,{shift:true});await H.wait(150);
 console.log('shell windows after Ctrl+Shift+N:',shells().length,'incognito flag:',shells().some(w=>w.o.titleBarOverlay&&w.o.titleBarOverlay.color==='#2b2140'));
 hk(W.webContents,{});await H.wait(100);console.log('shell windows after Ctrl+N:',shells().length);
 hk(W.webContents,{shift:true,key:'ф',code:'KeyA'});await H.wait(40);
 // --- прочее
 await call('setSettings',null,{openBg:false});await call('adInfo');
 const tvv=views()[0];tvv.webContents.emit('context-menu',{},{x:5,y:5,selectionText:'x',misspelledWord:'helo',dictionarySuggestions:['hello'],linkURL:'',mediaType:'none',isEditable:false,editFlags:{}});await H.wait(30);
 console.log('ctx with spell:',(await call('menuGet')).items.filter(i=>i.label).slice(0,3).map(i=>i.label).join(' | '));
 for(const w of [...shells()])w.close();await H.wait(200);
 console.log(H.errors.length?'ERRORS:\n'+H.errors.join('\n'):'NO ERRORS');process.exit(H.errors.length?1:0);
})();
