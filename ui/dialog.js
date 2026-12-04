const q=new URLSearchParams(location.search),id=+q.get('id');let P={};try{P=JSON.parse(q.get('p')||'{}')}catch{}
const ICON={error:'<svg viewBox="0 0 24 24"><path d="M12 7v6M12 17h.01"/><circle cx="12" cy="12" r="9"/></svg>',question:'<svg viewBox="0 0 24 24"><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01"/><circle cx="12" cy="12" r="9"/></svg>',info:'<svg viewBox="0 0 24 24"><path d="M12 11v6M12 7h.01"/><circle cx="12" cy="12" r="9"/></svg>'};
const $=i=>document.getElementById(i);
$('tt').textContent=P.title||'MultiBrowser';$('msg').textContent=P.message||'';$('det').textContent=P.detail||'';
const t=ICON[P.type]?P.type:'info';$('ic').className='ic '+t;$('ic').innerHTML=ICON[t];
const B=P.buttons||['OK'],def=P.defaultId||0,cancel=P.cancelId!=null?P.cancelId:B.length-1;
if(P.input){const i=document.createElement('input');i.type=P.input==='password'?'password':'text';i.id='inp';i.style.cssText='width:100%;margin-top:10px;padding:8px 11px;border-radius:8px;border:1px solid var(--b);background:var(--p);color:inherit;font:inherit;box-sizing:border-box;user-select:text;outline:none';document.querySelector('.tx').append(i);setTimeout(()=>i.focus(),60)}
let selId=null;const val=()=>{if(P.items)return selId;const i=$('inp');return i?i.value:undefined};
if(P.items&&api.onDlgItems){const g=document.createElement('div');g.id='grid';document.querySelector('.tx').append(g);
 api.onDlgItems(items=>{g.replaceChildren();items.forEach((it,k)=>{const d=document.createElement('div');d.className='it'+(k===0?' sel':'');if(k===0)selId=it.id;
  if(it.thumb){const im=document.createElement('img');im.src=it.thumb;d.append(im)}const sp=document.createElement('span');sp.textContent=it.name;sp.title=it.name;d.append(sp);
  d.onclick=()=>{selId=it.id;for(const x of g.children)x.classList.remove('sel');d.classList.add('sel')};d.ondblclick=()=>api.dlgResult({id,i:def,text:selId});g.append(d)});
  requestAnimationFrame(()=>api.dlgResize({id,h:document.documentElement.scrollHeight}))})}
B.forEach((txt,i)=>{const b=document.createElement('button');b.textContent=txt;if(i===def)b.className='d';b.onclick=()=>api.dlgResult({id,i,text:val()});$('ac').append(b)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')api.dlgResult({id,i:cancel});else if(e.key==='Enter')api.dlgResult({id,i:def,text:val()})});
requestAnimationFrame(()=>{api.dlgResize({id,h:document.documentElement.scrollHeight});const d=document.querySelector('button.d');if(d&&!P.input)d.focus()});
