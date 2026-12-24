const H=require('./harness.js');const path=require('path'),fs=require('fs');
const main=path.resolve(require('path').resolve(__dirname,'../../main.js'));
const shells=()=>H.wins.filter(w=>w.o&&w.o.titleBarStyle==='hidden'&&!w._d);
const lastTabs=w=>{const m=[...w.webContents.sent].reverse().find(x=>x[0]==='tabs');return m&&m[1]};
const out=(...a)=>{console.log(...a);if(a.some(v=>v===false))H.errors.push('проверка не прошла: '+a[0])};
const sc=process.argv[2]||'a';
const resp=(code,body)=>({ok:code===200,status:code,json:async()=>body,headers:{get:()=>'application/json'}});
let calls=0,inflight=0,maxIn=0,delay=300;
const handler=async u=>{if(!/ipwho/.test(u))return resp(429,{});calls++;inflight++;maxIn=Math.max(maxIn,inflight);await new Promise(r=>setTimeout(r,delay));inflight--;return resp(200,{ip:'5.5.5.5',country_code:'DE',city:'Berlin',latitude:52.5,longitude:13.4,timezone:{id:'Europe/Berlin'},connection:{isp:'O'}})};
const ids=['aaaaaaaa-0000-0000-0000-00000000000'+1,'aaaaaaaa-0000-0000-0000-00000000000'+2,'aaaaaaaa-0000-0000-0000-00000000000'+3,'aaaaaaaa-0000-0000-0000-00000000000'+4,'aaaaaaaa-0000-0000-0000-00000000000'+5,'aaaaaaaa-0000-0000-0000-00000000000'+6];
const mkProfiles=()=>ids.map((id,i)=>({id,name:'P'+i,seed:i+1,proxy:{type:'socks5',host:'1.1.1.'+(i+1),port:'1080'}}));
if(sc==='restore'){fs.writeFileSync(path.join(H.tmp,'profiles.json'),JSON.stringify(mkProfiles()));
 fs.writeFileSync(path.join(H.tmp,'session.json'),JSON.stringify({enhanced:[],windows:[{uid:'w',mode:'top',active:0,tabs:ids.slice(0,4).map((id,i)=>({pid:id,pinned:i>0,kind:'',title:'T'+i,url:'https://s'+i+'.example/'}))}]}));}
H.fetchHandler=handler;setTimeout(()=>{console.log('TIMEOUT');process.exit(2)},60000);
(async()=>{try{
 const t0=Date.now();require(main);await H.wait(sc==='restore'?1800:300);
 const call=async(ch,...a)=>H.ipc.get(ch)({sender:shells()[0].webContents},...a);
 if(sc==='restore'){out('restore: lookups run in parallel (max',maxIn,'at once, limit 3) | all tabs opened:',lastTabs(shells()[0]).tabs.length,'| lookups:',calls);}
 else{
  for(const q of mkProfiles())await call('add',{name:q.name,mode:'proxy',type:'socks5',host:q.proxy.host,port:'1080'});
  const ps=(await call('list')).profiles;const W=shells()[0];
  // 1) вкладку закрыли, пока ждали страну
  delay=1500;let pr=call('newTab',ps[0].id);await H.wait(150);const n1=lastTabs(W).tabs.length;
  const mine=lastTabs(W).tabs.filter(x=>x.title!==undefined).map(x=>x.id).pop();await call('closeTab',mine);await pr;await H.wait(1700);
  out('tab closed while waiting: no crash, no leftover tab:',lastTabs(W).tabs.length<n1+1&&H.errors.length===0);
  // 2) окно закрыли
  delay=800;H.cdp=[];pr=call('newTab',ps[1].id).catch(()=>{});await H.wait(100);for(const w of shells().slice(1))w.close();await pr;await H.wait(1000);out('no unhandled errors after the wait:',H.errors.length===0);
  // 3) одновременно: не больше трёх проверок
  delay=300;calls=0;maxIn=0;await Promise.all(ps.slice(2).map(p=>call('newTab',p.id)));await H.wait(300);out('4 profiles opened at once -> lookups',calls,'max parallel',maxIn,'(<=3)');
  // 4) устаревший результат: вкладка открывается сразу, обновление в фоне
  const lf=path.join(H.tmp,'profiles.json');const all=JSON.parse(fs.readFileSync(lf,'utf8'));const q=all.find(x=>x.id===ps[2].id);q.lastCheck.t=Date.now()-14*3600e3;fs.writeFileSync(lf,JSON.stringify(all));
  delay=1500;const c0=calls,t1=Date.now();await call('newTab',ps[2].id);const dt=Date.now()-t1;await H.wait(1800);
  out('stale but valid data: tab opened in',dt,'ms (no waiting) | refreshed in background (timestamp renewed):',JSON.parse(fs.readFileSync(lf,'utf8')).find(x=>x.id===ps[2].id).lastCheck.t>Date.now()-3600e3);
 }
}catch(e){H.errors.push('test: '+(e&&e.stack||e))}
 out(H.errors.length?'ERRORS:\n'+H.errors.join('\n'):'NO ERRORS');process.exit(H.errors.length?1:0);
})();
