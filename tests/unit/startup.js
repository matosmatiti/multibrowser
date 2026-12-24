const sc=process.argv[2]||'lazy';
const H=require('./harness.js');const path=require('path'),fs=require('fs');
const main=path.resolve(require('path').resolve(__dirname,'../../main.js'));
const shells=()=>H.wins.filter(w=>w.o&&w.o.titleBarStyle==='hidden'&&!w._d);
const lastTabs=w=>{const m=[...w.webContents.sent].reverse().find(x=>x[0]==='tabs');return m&&m[1]};
const P1='11111111-1111-1111-1111-111111111111',P2='22222222-2222-2222-2222-222222222222';
const W=(f,o)=>fs.writeFileSync(path.join(H.tmp,f),JSON.stringify(o));
W('profiles.json',[{id:P1,name:'Магазин',seed:5},{id:P2,name:'Почта',seed:9}]);
const tab=(pid,title,url,pinned)=>({pid,pinned:!!pinned,kind:'',title,url});
if(sc!=='fresh')W('session.json',{enhanced:[],windows:[{uid:'w1',mode:'top',active:1,bounds:{x:100,y:50,width:1000,height:700},max:sc==='max',tabs:[tab(P1,'Первая','https://a.example/'),tab(P1,'Вторая (активная)','https://b.example/'),tab(P2,'Почта','https://mail.example/',true),tab(P2,'Фоновая','https://c.example/')]}]});
setTimeout(()=>{console.log('TIMEOUT');process.exit(2)},50000);
(async()=>{try{
 require(main);await H.wait(1800);const w0=shells()[0];
 const urls=w0.contentView.children.map(v=>v.webContents?String(v.webContents._u||''):'');const loaded=u=>urls.some(x=>x.includes(u));
 if(sc==='lazy'){console.log('lazy: a',loaded('a.example'),'| b (active)',loaded('b.example'),'| mail (pinned)',loaded('mail.example'),'| c',loaded('c.example'),'| titles:',JSON.stringify(lastTabs(w0).tabs.map(x=>x.title)));
  await H.ipc.get('activate')({sender:w0.webContents},lastTabs(w0).tabs[0].id);await H.wait(100);console.log('loads when shown:',w0.contentView.children.some(v=>v.webContents&&String(v.webContents._u||'').includes('a.example')),'| bounds:',JSON.stringify({x:w0._b.x,w:w0._b.width}),'| max:',!!w0._max)}
 else console.log(sc+': maximized =',!!w0._max,'| x =',w0._b&&w0._b.x);
 const need=(c,m)=>{if(!c)H.errors.push('проверка не прошла: '+m)};
 if(sc==='lazy'){need(!loaded('a.example')&&!loaded('c.example')&&loaded('b.example')&&loaded('mail.example'),'ленивая загрузка');need(w0.contentView.children.some(v=>v.webContents&&String(v.webContents._u||'').includes('a.example')),'загрузка при открытии');need(w0._b.x===100&&!w0._max,'положение окна')}else need(!!w0._max,'окно на весь экран');
 console.log(H.errors.length?'ERRORS:\n'+H.errors.join('\n'):'NO ERRORS');process.exit(H.errors.length?1:0);
}catch(e){console.log('test error',e.stack);process.exit(1)}})();
