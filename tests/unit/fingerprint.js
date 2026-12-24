const H=require('./harness.js');const path=require('path'),fs=require('fs'),vm=require('vm');
const main=path.resolve(require('path').resolve(__dirname,'../../main.js'));
const shells=()=>H.wins.filter(w=>w.o&&w.o.titleBarStyle==='hidden'&&!w._d);
const out=(...a)=>{console.log(...a);if(a.some(v=>v===false))H.errors.push('проверка не прошла: '+a[0])};
setTimeout(()=>{console.log('TIMEOUT');process.exit(2)},40000);
(async()=>{try{
 const call=async(ch,...a)=>H.ipc.get(ch)({sender:shells()[0].webContents},...a);
 require(main);await H.wait(300);await call('add',{name:'A',mode:'none'});const ps=(await call('list')).profiles;
 await call('newTab',ps[0].id);await H.wait(200);
 const shim=(H.cdp||[]).filter(c=>c[0]==='Page.addScriptToEvaluateOnNewDocument').map(c=>String(c[1].source)).find(x=>x.includes('__mbFP'));
 class Navigator{getBattery(){return Promise.resolve({level:.42,charging:false})}}
 class NetInfo{get rtt(){return 300}get downlink(){return 1.2}get effectiveType(){return '3g'}get saveData(){return true}}
 class EventTarget{};class Screen{};class GL{getParameter(p){return 'real'}};class Ctx2{getImageData(){return{data:new Uint8ClampedArray(40)}}};class Canvas{toDataURL(){return 'x'}toBlob(){}};class Audio{getChannelData(){return new Float32Array(10)}}
 for(const k of ['hardwareConcurrency','deviceMemory'])Object.defineProperty(Navigator.prototype,k,{get(){return 99},configurable:true});
 for(const k of ['width','height','availWidth','availHeight','colorDepth','pixelDepth'])Object.defineProperty(Screen.prototype,k,{get(){return 1},configurable:true});
 const nav=new Navigator();nav.connection=new NetInfo();
 const w={Navigator,Screen,EventTarget,WebGLRenderingContext:GL,WebGL2RenderingContext:GL,CanvasRenderingContext2D:Ctx2,HTMLCanvasElement:Canvas,AudioBuffer:Audio,isSecureContext:true,outerWidth:1000,outerHeight:700,Proxy,Reflect,Object,Function,WeakMap,WeakSet,Math,Number,JSON,document:{createElement:()=>({getContext:()=>({}),width:0,height:0})},navigator:nav,screen:new Screen()};w.window=w;vm.createContext(w);
 try{vm.runInContext(shim,w);out('shim runs without errors')}catch(e){out('SHIM ERROR',e.message)}
 const b=await nav.getBattery();out('battery looks like an always-plugged desktop:',b.charging===true&&b.level===1);
 const c=nav.connection;out('connection values replaced:',c.effectiveType,c.rtt,c.downlink,'| saveData off:',c.saveData===false);
 out('native-looking:',w.Function.prototype.toString.call(Navigator.prototype.getBattery));
 // страница проверки с новыми строками
 class El{constructor(t){this.tag=t;this.children=[];this._t='';this.className=''}append(...c){for(const x of c)if(x&&typeof x==='object')this.children.push(x)}insertBefore(n,r){this.children.splice(this.children.indexOf(r),0,n)}get lastChild(){return this.children[this.children.length-1]}get firstChild(){return this.children[0]}set textContent(v){this._t=String(v)}get textContent(){return this._t+this.children.map(c=>c.textContent).join('')}}
 const els={};const ctx2={document:{getElementById:i=>els[i]||(els[i]=new El(i)),createElement:t=>{const e=new El(t);if(t==='canvas'){e.getContext=k=>k==='2d'?{fillRect(){},fillText(){},beginPath(){},arc(){},stroke(){},set font(v){this._f=v},get font(){return this._f},measureText:()=>({width:/Segoe UI|Arial/.test(String(this._f))?100:80})}:{getExtension:()=>({UNMASKED_VENDOR_WEBGL:1,UNMASKED_RENDERER_WEBGL:2}),getParameter:p=>p===1?'V':'R',VENDOR:3,RENDERER:4};e.toDataURL=()=>'data:x'}return e}},
  navigator:{languages:['en-CA','en'],language:'en-CA',userAgent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/152',platform:'Win32',hardwareConcurrency:8,deviceMemory:8,webdriver:false,plugins:{length:5},userAgentData:{platform:'Windows',brands:[{brand:'Chromium',version:'152'}]},getBattery:async()=>({level:1,charging:true}),connection:{effectiveType:'4g',rtt:50,downlink:10},mediaDevices:{enumerateDevices:async()=>[{kind:'videoinput'},{kind:'audioinput'},{kind:'audioinput'}]},geolocation:{}},
  speechSynthesis:{getVoices:()=>[{lang:'ru-RU'},{lang:'en-US'}]},window:{speechSynthesis:{getVoices:()=>[{lang:'ru-RU'},{lang:'en-US'}]},OfflineAudioContext:undefined},screen:{width:1920,height:1080},innerWidth:1200,innerHeight:800,devicePixelRatio:1,Intl:{DateTimeFormat:()=>({resolvedOptions:()=>({timeZone:'America/Edmonton',locale:'en-CA'})})},Date,crypto:{subtle:require('crypto').webcrypto.subtle},TextEncoder,Uint8Array,String,Number,Math,JSON,Set,Promise,setTimeout,clearTimeout,AbortSignal,fetch:async()=>({ok:false}),RTCPeerConnection:class{constructor(){}createDataChannel(){}async createOffer(){return{}}async setLocalDescription(){setTimeout(()=>this.onicecandidate({candidate:null}),5)}close(){}}};
 ctx2.window=ctx2.window;vm.createContext(ctx2);try{vm.runInContext(fs.readFileSync(require('path').resolve(__dirname,'../../ui/fpcheck.js'),'utf8'),ctx2)}catch(e){out('PAGE LOAD ERROR',e.message)}
 await new Promise(r=>setTimeout(r,800));const rows=els.tb.children.map(tr=>tr.children.map(c=>c.textContent));
 const labels=rows.map(r=>r.find(c=>c.length>3)||'');out('rows:',rows.length,'| new ones present:',['Батарея','Сеть','Голоса речи','Устройства','Дата и язык интерфейса'].every(l=>rows.some(r=>r.includes(l))),'| fonts row:',rows.some(r=>r.some(c=>/^Шрифты/.test(c))));
 const voice=rows.find(r=>r.includes('Голоса речи'));out('Russian voices with an English profile are flagged:',voice[0]);
}catch(e){H.errors.push('test: '+(e&&e.stack||e))}
 out(H.errors.length?'ERRORS:\n'+H.errors.join('\n'):'NO ERRORS');process.exit(H.errors.length?1:0);
})();
