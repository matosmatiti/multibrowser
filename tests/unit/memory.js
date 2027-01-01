// Освобождение памяти: что выгружается, что остаётся, и отчёт о памяти
const H=require('./harness.js');const path=require('path'),fs=require('fs');
const main=path.resolve(__dirname,'../../main.js');
const shells=()=>H.wins.filter(w=>w.o&&w.o.titleBarStyle==='hidden'&&!w._d);
const lastTabs=w=>{const m=[...w.webContents.sent].reverse().find(x=>x[0]==='tabs');return m&&m[1]};
const out=(...a)=>{console.log(...a);if(a.some(v=>v===false))H.errors.push('проверка не прошла: '+a[0])};
setTimeout(()=>{console.log('TIMEOUT');process.exit(2)},60000);
(async()=>{try{
 const call=async(ch,...a)=>{const f=H.ipc.get(ch);if(!f){H.errors.push('нет '+ch);return}return f({sender:shells()[0].webContents},...a)};
 require(main);await H.wait(300);
 const P=H.wins[0].webContents.constructor.prototype;P.executeJavaScript=async function(){return !!this._dirty};P.isCurrentlyAudible=function(){return !!this._loud};
 await call('add',{name:'А',mode:'none'});const pid=(await call('list')).profiles[0].id;const W=shells()[0];
 const views=()=>W.contentView.children.filter(v=>v.webContents);
 const open=async host=>{await call('newTab',pid);await H.wait(80);await call('navigate','https://'+host+'.example/');await H.wait(60);return{id:lastTabs(W).active,wc:views().map(v=>v.webContents).find(c=>c._u==='https://'+host+'.example/')}};
 const plain=await open('plain'),pinned=await open('pinned'),dirty=await open('dirty'),loud=await open('loud'),notify=await open('notify'),current=await open('current');
 await call('tabsAction',{ids:[pinned.id],action:'pin'});dirty.wc._dirty=true;loud.wc._loud=true;
 const pf=path.join(H.tmp,'profiles.json'),all=JSON.parse(fs.readFileSync(pf,'utf8'));all[0].notifyPerms={'https://notify.example':true};fs.writeFileSync(pf,JSON.stringify(all));
 const asleep=()=>Object.fromEntries(lastTabs(W).tabs.map(t=>[t.id,!!t.sleep]));
 await call('setSettings',{sleepAfter:45});out('unknown interval is treated as "never":',(await call('getSettings')).sleepAfter===0);
 await call('setSettings',{sleepAfter:'30'});out('30 minutes accepted:',(await call('getSettings')).sleepAfter===30);await call('setSettings',{sleepAfter:0});
 let n=await call('freeMemory');let a=asleep();
 out('button unloads idle tabs:',n,'| plain:',a[plain.id]===true,'| the tab on screen stays:',a[current.id]===false,'| pinned stays:',a[pinned.id]===false,'| typed text stays:',a[dirty.id]===false,'| playing sound stays:',a[loud.id]===false,'| manual button may unload a notifying site:',a[notify.id]===true);
 out('the page really was replaced:',plain.wc._u==='about:blank');
 await call('activate',plain.id);await H.wait(100);out('it loads again when opened:',plain.wc._u==='https://plain.example/'&&asleep()[plain.id]===false);
 // отчёт о памяти
 H.metrics=[{pid:1,type:'Browser',memory:{workingSetSize:100000,privateBytes:120000}},{pid:2,type:'GPU',memory:{workingSetSize:50000}}];
 const r=await call('diagReport');out('report has a memory section:',r.includes('--- память ---')&&/Browser: 117 МБ \(1\)/.test(r)&&/выгружена/.test(r));
}catch(e){H.errors.push('test: '+(e&&e.stack||e))}
 console.log(H.errors.length?'ERRORS:\n'+H.errors.join('\n'):'NO ERRORS');process.exit(H.errors.length?1:0);
})();
