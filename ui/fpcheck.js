const $=i=>document.getElementById(i);
const rows=[];let warns=0,bads=0;
const add=(label,value,st,note)=>{rows.push({label,value:String(value),st:st||'',note:note||''});if(st==='warn')warns++;if(st==='bad')bads++};
const el=(t,x,c)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e};
const sha=async s=>{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,16)};
const LANG={RU:['ru'],UA:['uk','ru'],BY:['ru','be'],KZ:['ru','kk'],US:['en'],GB:['en'],CA:['en','fr'],AU:['en'],DE:['de'],AT:['de'],CH:['de','fr','it'],FR:['fr'],ES:['es'],IT:['it'],PL:['pl'],TR:['tr'],BR:['pt'],PT:['pt'],NL:['nl'],JP:['ja'],KR:['ko'],CN:['zh'],IN:['en','hi']};
const SV=[['https://ipwho.is/',j=>j.success===false?null:{ip:j.ip,cc:j.country_code,city:j.city,tz:j.timezone&&j.timezone.id,org:j.connection&&(j.connection.isp||j.connection.org)}],['https://api.ip.sb/geoip',j=>({ip:j.ip,cc:j.country_code,city:j.city,tz:j.timezone,org:j.organization||j.isp})],['https://ipinfo.io/json',j=>({ip:j.ip,cc:j.country,city:j.city,tz:j.timezone,org:j.org})]];
async function ipinfo(){for(const [u,m] of SV){try{const r=await fetch(u,{signal:AbortSignal.timeout(9000)});if(!r.ok)continue;const x=m(await r.json());if(x&&x.ip)return x}catch{}}return null}
function canvasData(){try{const c=document.createElement('canvas');c.width=240;c.height=60;const x=c.getContext('2d');x.textBaseline='top';x.font='16px Arial';x.fillStyle='#f60';x.fillRect(10,10,100,30);x.fillStyle='#069';x.fillText('Привет, MultiBrowser 123',12,14);x.strokeStyle='rgba(102,204,0,.7)';x.beginPath();x.arc(150,30,20,0,6.28);x.stroke();return c.toDataURL()}catch{return null}}
function webgl(){try{const c=document.createElement('canvas'),g=c.getContext('webgl')||c.getContext('experimental-webgl');if(!g)return null;const e=g.getExtension('WEBGL_debug_renderer_info');return{vendor:e?g.getParameter(e.UNMASKED_VENDOR_WEBGL):g.getParameter(g.VENDOR),renderer:e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER)}}catch{return null}}
async function audio(){try{const C=window.OfflineAudioContext;if(!C)return null;const ctx=new C(1,4410,44100),o=ctx.createOscillator();o.type='triangle';o.frequency.value=10000;const k=ctx.createDynamicsCompressor();o.connect(k);k.connect(ctx.destination);o.start(0);const b=await ctx.startRendering(),d=b.getChannelData(0);let s=0;for(let i=0;i<d.length;i+=50)s+=Math.abs(d[i]);return String(s)}catch{return null}}
function rtc(){return new Promise(res=>{const host=new Set(),pub=new Set();let pc;try{pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]})}catch{res(null);return}
 const fin=v=>{try{pc.close()}catch{}res(v)};const tm=setTimeout(()=>fin({host:[...host],pub:[...pub],timeout:true}),4000);
 pc.createDataChannel('x');pc.onicecandidate=e=>{if(!e.candidate){clearTimeout(tm);fin({host:[...host],pub:[...pub]});return}const m=/candidate:\S+ \d+ \S+ \d+ (\S+) \d+ typ (\S+)/.exec(e.candidate.candidate);if(m){(m[2]==='srflx'?pub:host).add(m[1])}};
 pc.createOffer().then(o=>pc.setLocalDescription(o)).catch(()=>{clearTimeout(tm);res(null)})})}
(async()=>{
 const ip=await ipinfo();
 if(ip)add('IP-адрес',ip.ip+' · '+(ip.cc||'?')+(ip.city?', '+ip.city:'')+(ip.org?' · '+ip.org:''),'ok','Так сайты видят адрес выхода профиля');else add('IP-адрес','не удалось определить','warn','Сервисы определения IP не ответили: проверь подключение профиля');
 const tz=Intl.DateTimeFormat().resolvedOptions().timeZone;
 if(ip&&ip.tz)add('Часовой пояс',tz+' (смещение '+(-new Date().getTimezoneOffset()/60)+' ч)',tz===ip.tz?'ok':'warn',tz===ip.tz?'Совпадает с часовым поясом IP':'IP находится в поясе '+ip.tz+': у профиля он другой (можно подобрать кнопкой «Применить» после проверки)');else add('Часовой пояс',tz,'','');
 const langs=(navigator.languages||[navigator.language]).join(', ');const exp=ip&&LANG[ip.cc],pl=String(navigator.language||'').slice(0,2).toLowerCase();
 add('Язык',langs,exp&&!exp.includes(pl)?'warn':'ok',exp&&!exp.includes(pl)?'Для страны '+ip.cc+' обычно язык: '+exp.join(', '):'');
 add('User-Agent',navigator.userAgent,'','');
 const uad=navigator.userAgentData;add('Платформа',navigator.platform+(uad?' · '+uad.platform+' · '+uad.brands.map(b=>b.brand+' '+b.version).join(', '):''),/Win/.test(navigator.platform)&&/Windows/.test(navigator.userAgent)?'ok':'warn','Платформа и User-Agent должны совпадать');
 const sw=screen.width,sh=screen.height;add('Экран',sw+'×'+sh+' · окно '+innerWidth+'×'+innerHeight+' · DPR '+devicePixelRatio,sw>=innerWidth&&sh>=innerHeight?'ok':'bad',sw>=innerWidth?'':'Экран меньше окна: подмену видно');
 add('Процессор / память',(navigator.hardwareConcurrency||'?')+' ядер · '+(navigator.deviceMemory||'?')+' ГБ','','');
 const gl=webgl();add('Видеокарта (WebGL)',gl?gl.vendor+' / '+gl.renderer:'недоступно',gl?'ok':'warn','');
 const c1=canvasData(),c2=canvasData();add('Canvas',c1?await sha(c1):'недоступно',c1&&c1===c2?'ok':'warn',c1===c2?'Отпечаток стабилен между вызовами':'Отпечаток меняется при каждом вызове: подозрительно');
 const au=await audio();add('Аудио',au?au.slice(0,18):'недоступно','','');
 add('Признаки автоматизации','webdriver = '+navigator.webdriver+' · плагинов '+(navigator.plugins?navigator.plugins.length:'?'),navigator.webdriver?'bad':'ok',navigator.webdriver?'Сайты увидят автоматизацию':'');
 try{if(navigator.getBattery){const b=await navigator.getBattery();add('Батарея',(b.charging?'заряжается':'от батареи')+' · '+Math.round(b.level*100)+' %',b.level===1&&b.charging?'ok':'warn',b.level===1&&b.charging?'Состояние батареи не выдаёт реальный компьютер':'Реальное состояние батареи может отличать этот компьютер')}else add('Батарея','недоступно','','')}catch{add('Батарея','недоступно','','')}
 {const c=navigator.connection;add('Сеть',c?(c.effectiveType+' · задержка '+c.rtt+' мс · '+c.downlink+' Мбит/с'):'недоступно','','')}
 {const fonts=['Segoe UI','Calibri','Consolas','Cambria','Candara','Corbel','Ebrima','Gabriola','Javanese Text','Leelawadee UI','Malgun Gothic','Microsoft YaHei','MS Gothic','Segoe Print','Sylfaen','Yu Gothic','Nirmala UI','Arial','Times New Roman','Courier New','Verdana','Tahoma','Georgia','Impact','Comic Sans MS','Trebuchet MS','Lucida Console','Palatino Linotype'],cv=document.createElement('canvas').getContext('2d'),base='monospace',txt='mmmmmmmmmmlli',w0=(cv.font='72px '+base,cv.measureText(txt).width),found=fonts.filter(n=>{cv.font='72px "'+n+'",'+base;return cv.measureText(txt).width!==w0});add('Шрифты (из '+fonts.length+' проверенных)',found.length+': '+found.join(', '),'','Список шрифтов Windows у профилей одинаков; в обычном режиме он не подменяется')}
 try{const v=window.speechSynthesis?speechSynthesis.getVoices():[];const ru=v.some(x=>/^ru/i.test(x.lang));add('Голоса речи',v.length?v.length+' · '+[...new Set(v.map(x=>x.lang))].slice(0,6).join(', '):'нет',ru&&!/^ru/i.test(navigator.language)?'warn':'','Языки голосов могут выдать язык системы'+(ru&&!/^ru/i.test(navigator.language)?': есть русские голоса при другом языке профиля':''))}catch{}
 try{const d=await navigator.mediaDevices.enumerateDevices(),n=k=>d.filter(x=>x.kind===k).length;add('Устройства',n('videoinput')+' камер · '+n('audioinput')+' микрофонов · '+n('audiooutput')+' выходов','','Настоящее число устройств компьютера')}catch{}
 add('Дата и язык интерфейса',new Date().toString()+' · '+Intl.DateTimeFormat().resolvedOptions().locale,'','Должны соответствовать часовому поясу и языку профиля');
 const rt=await rtc();
 if(!rt)add('WebRTC','недоступно','','');
 else{const leak=ip&&rt.pub.length&&!rt.pub.includes(ip.ip);add('WebRTC','публичные: '+(rt.pub.join(', ')||'нет')+' · локальные: '+(rt.host.join(', ')||'скрыты'),leak?'bad':'ok',leak?'Публичный адрес из WebRTC отличается от IP выхода: утечка. Выбери в настройках профиля WebRTC «только через прокси».':(rt.pub.length?'Совпадает с IP выхода':'Публичный адрес не раскрывается'))}
 const tb=$('tb');for(const r of rows){const tr=el('tr');tr.append(el('td',r.label),(()=>{const t=el('td',r.value);if(r.note){t.append(el('div',r.note,'m'))}return t})(),el('td',r.st==='ok'?'✓':r.st==='warn'?'⚠':r.st==='bad'?'✕':'•','st '+r.st));tb.append(tr)}
 // колонка статуса идёт первой в виде значка: переставим
 for(const tr of tb.children){tr.insertBefore(tr.lastChild,tr.firstChild)}
 $('sum').textContent=bads?'Есть проблемы: '+bads+(warns?', предупреждений: '+warns:'')+'.':warns?'Предупреждений: '+warns+'. Загляни в строки с ⚠.':'Всё согласовано: явных расхождений не видно.';
})();
$('geo').onclick=()=>{$('geor').textContent='Запрашиваю…';navigator.geolocation.getCurrentPosition(p=>{$('geor').textContent='Сайты получат: '+p.coords.latitude.toFixed(4)+', '+p.coords.longitude.toFixed(4)+' (точность '+Math.round(p.coords.accuracy)+' м)'},e=>{$('geor').textContent='Не получено: '+e.message},{timeout:8000})};
