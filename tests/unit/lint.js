const acorn=require('internal/deps/acorn/acorn/dist/acorn');const fs=require('fs');
const NODE=new Set(['process','require','module','exports','__dirname','__filename','console','Buffer','setTimeout','clearTimeout','setInterval','clearInterval','setImmediate','clearImmediate','global','globalThis','URL','URLSearchParams','AbortSignal','AbortController','fetch','TextEncoder','TextDecoder','queueMicrotask','structuredClone','Atomics','SharedArrayBuffer','WebAssembly']);
const JS=new Set(['Object','Array','String','Number','Boolean','Symbol','Math','JSON','Date','RegExp','Error','TypeError','RangeError','SyntaxError','ReferenceError','Promise','Map','Set','WeakMap','WeakSet','Proxy','Reflect','Intl','parseInt','parseFloat','isNaN','isFinite','encodeURIComponent','decodeURIComponent','encodeURI','decodeURI','escape','unescape','undefined','NaN','Infinity','Function','eval','Uint8Array','Uint8ClampedArray','Uint16Array','Uint32Array','Int8Array','Int16Array','Int32Array','Float32Array','Float64Array','ArrayBuffer','DataView','BigInt','arguments','Atomics']);
const BROWSER=new Set(['TextEncoder','TextDecoder','RTCPeerConnection','devicePixelRatio','OfflineAudioContext','AudioContext','setTimeout','clearTimeout','setInterval','clearInterval','URL','URLSearchParams','console','fetch','AbortSignal','NodeFilter','window','document','location','localStorage','sessionStorage','navigator','api','requestAnimationFrame','cancelAnimationFrame','MutationObserver','ResizeObserver','IntersectionObserver','Image','File','FileReader','Blob','HTMLElement','Event','KeyboardEvent','MouseEvent','getComputedStyle','alert','confirm','prompt','performance','atob','btoa','crypto','CSS','DOMParser','Node','Element','Navigator','Screen','HTMLCanvasElement','CanvasRenderingContext2D','WebGLRenderingContext','WebGL2RenderingContext','AudioBuffer','EventTarget','ClipboardEvent','DataTransfer','DOMException','ServiceWorkerRegistration','Notification','innerWidth','innerHeight','screen','history','matchMedia','self','top','HTMLInputElement','XMLHttpRequest','FormData','Headers','Request','Response','WeakRef','Audio','speechSynthesis','Option','CustomEvent','PointerEvent','requestIdleCallback','ClipboardItem']);
function lint(file,env){
 const code=fs.readFileSync(file,'utf8');let ast;
 try{ast=acorn.parse(code,{ecmaVersion:2023,sourceType:'script',allowReturnOutsideFunction:true,locations:true,allowAwaitOutsideFunction:true})}catch(e){return[{msg:'SYNTAX '+e.message,line:0}]}
 const globals=new Set([...JS,...(env==='node'?NODE:BROWSER)]);const out=[];
 const patNames=(p,acc)=>{if(!p)return acc;switch(p.type){case'Identifier':acc.push(p.name);break;case'ObjectPattern':for(const x of p.properties)patNames(x.type==='RestElement'?x.argument:x.value,acc);break;case'ArrayPattern':for(const x of p.elements)patNames(x,acc);break;case'AssignmentPattern':patNames(p.left,acc);break;case'RestElement':patNames(p.argument,acc);break}return acc};
 const hoistVars=(node,set)=>{const walk=n=>{if(!n||typeof n!=='object')return;if(Array.isArray(n)){n.forEach(walk);return}
   if(n.type==='VariableDeclaration'&&n.kind==='var')for(const d of n.declarations)patNames(d.id,[]).forEach(x=>set.add(x));
   if(n.type==='FunctionDeclaration'){set.add(n.id.name);return}
   if(/Function|Arrow/.test(n.type)||n.type==='ClassBody')return;
   for(const k of Object.keys(n)){if(k==='loc'||k==='type')continue;const v=n[k];if(v&&typeof v==='object')walk(v)}};walk(node)};
 const blockDecls=(stmts,set)=>{for(const s of stmts||[]){if(s.type==='VariableDeclaration'&&s.kind!=='var')for(const d of s.declarations)patNames(d.id,[]).forEach(x=>set.add(x));if(s.type==='ClassDeclaration')set.add(s.id.name);if(s.type==='FunctionDeclaration')set.add(s.id.name)}};
 function visit(n,scopes){
  if(!n||typeof n!=='object')return;
  if(Array.isArray(n)){for(const x of n)visit(x,scopes);return}
  switch(n.type){
   case'Identifier':ref(n,scopes);return;
   case'FunctionDeclaration':case'FunctionExpression':case'ArrowFunctionExpression':{
    const sc=new Set();if(n.type==='FunctionExpression'&&n.id)sc.add(n.id.name);for(const p of n.params)patNames(p,[]).forEach(x=>sc.add(x));
    if(n.body.type==='BlockStatement'){hoistVars(n.body,sc);blockDecls(n.body.body,sc)}
    const ns=[...scopes,sc];for(const p of n.params)visitPat(p,ns);
    if(n.body.type==='BlockStatement')for(const s of n.body.body)visit(s,ns);else visit(n.body,ns);return}
   case'ClassDeclaration':case'ClassExpression':{const sc=new Set();if(n.id)sc.add(n.id.name);const ns=[...scopes,sc];if(n.superClass)visit(n.superClass,ns);for(const m of n.body.body){if(m.computed)visit(m.key,ns);visit(m.value,ns);if(m.type==='StaticBlock')visit(m.body,ns)}return}
   case'BlockStatement':{const sc=new Set();blockDecls(n.body,sc);const ns=[...scopes,sc];for(const s of n.body)visit(s,ns);return}
   case'ForStatement':case'ForInStatement':case'ForOfStatement':{const sc=new Set();const init=n.init||n.left;if(init&&init.type==='VariableDeclaration'&&init.kind!=='var')for(const d of init.declarations)patNames(d.id,[]).forEach(x=>sc.add(x));const ns=[...scopes,sc];for(const k of ['init','test','update','left','right','body']){if(n[k])visit(n[k],ns)}return}
   case'CatchClause':{const sc=new Set();patNames(n.param,[]).forEach(x=>sc.add(x));visit(n.body,[...scopes,sc]);return}
   case'SwitchStatement':{visit(n.discriminant,scopes);const sc=new Set();for(const c of n.cases)blockDecls(c.consequent,sc);const ns=[...scopes,sc];for(const c of n.cases){visit(c.test,ns);for(const s of c.consequent)visit(s,ns)}return}
   case'VariableDeclaration':for(const d of n.declarations){visitPat(d.id,scopes);visit(d.init,scopes)}return;
   case'MemberExpression':visit(n.object,scopes);if(n.computed)visit(n.property,scopes);return;
   case'Property':if(n.computed)visit(n.key,scopes);visit(n.value,scopes);return;
   case'PropertyDefinition':case'MethodDefinition':if(n.computed)visit(n.key,scopes);visit(n.value,scopes);return;
   case'LabeledStatement':visit(n.body,scopes);return;case'BreakStatement':case'ContinueStatement':case'MetaProperty':return;
   case'TemplateLiteral':visit(n.expressions,scopes);return;
   default:for(const k of Object.keys(n)){if(k==='loc'||k==='type'||k==='start'||k==='end')continue;const v=n[k];if(v&&typeof v==='object')visit(v,scopes)}}
 }
 function visitPat(p,scopes){if(!p)return;switch(p.type){case'AssignmentPattern':visitPat(p.left,scopes);visit(p.right,scopes);break;case'ObjectPattern':for(const x of p.properties){if(x.type==='RestElement')visitPat(x.argument,scopes);else{if(x.computed)visit(x.key,scopes);visitPat(x.value,scopes)}}break;case'ArrayPattern':for(const x of p.elements)visitPat(x,scopes);break;case'RestElement':visitPat(p.argument,scopes);break;case'MemberExpression':visit(p,scopes);break}}
 function ref(id,scopes){const nm=id.name;for(let i=scopes.length-1;i>=0;i--)if(scopes[i].has(nm))return;if(globals.has(nm))return;out.push({msg:'не объявлено: '+nm,line:id.loc.start.line})}
 const seen=new Map();for(const st of ast.body){if(st.type==='FunctionDeclaration'){if(seen.has(st.id.name))out.push({msg:'функция объявлена дважды: '+st.id.name+' (первая на стр. '+seen.get(st.id.name)+')',line:st.loc.start.line});else seen.set(st.id.name,st.loc.start.line)}}
 const top=new Set();hoistVars(ast,top);blockDecls(ast.body,top);visit(ast.body,[top]);return out;
}
module.exports=lint;
if(require.main===module){let bad=0;const ROOT=require('path').resolve(__dirname,'../..').replace(/\\/g,'/')+'/';
 for(const [f,env] of [[ROOT+'main.js','node'],[ROOT+'preload.js','browser'],...fs.readdirSync(ROOT+'ui').filter(x=>x.endsWith('.js')).map(x=>[ROOT+'ui/'+x,'browser'])]){
  const r=lint(f,env);const uniq=[...new Map(r.map(x=>[x.msg+':'+x.line,x])).values()].filter(x=>!(f.endsWith('preload.js')&&/require/.test(x.msg)));
  if(uniq.length)console.log(f.replace(ROOT,''),'->',uniq.length,'замечаний');for(const x of uniq.slice(0,25)){console.log('   стр.'+x.line,x.msg);bad++}}
 console.log(bad?'ЕСТЬ ЗАМЕЧАНИЯ':'линтер: необъявленных переменных нет');if(bad)process.exit(1)}
