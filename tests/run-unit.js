// Запуск всех тестов на эмуляторе Electron: node tests/run-unit.js
const {spawnSync}=require('child_process'),path=require('path');
const T=[['lint.js',[],['--expose-internals']],['basic.js'],['session.js'],['tabs-and-vpn.js'],['windows-and-menu.js'],['startup.js',['lazy']],['startup.js',['fresh']],['startup.js',['max']],['geo.js'],['fingerprint.js'],['geo-startup.js',['a']],['geo-startup.js',['restore']],['features.js'],['memory.js']];
let failed=0;
for(const [file,args=[],flags=[]] of T){
 const r=spawnSync(process.execPath,[...flags,path.join(__dirname,'unit',file),...args],{encoding:'utf8',timeout:150000});
 const out=(r.stdout||'')+(r.stderr||''),ok=r.status===0&&!/ERRORS:|LOAD ERROR|SHIM ERROR|TIMEOUT/.test(out.replace(/NO ERRORS/g,''));
 console.log((ok?'✓ ':'✕ ')+file+' '+args.join(' '));
 if(!ok){failed++;console.log(out.slice(-2500))}
}
console.log(failed?'Не прошло проверок: '+failed:'Все проверки прошли');process.exit(failed?1:0);
