/* Versión del móvil: hace el papel de Claude con el almacén del propio teléfono (IndexedDB).
   La app (index.html) es la misma en los dos sitios; aquí solo cambia dónde se guarda. */
(()=>{
const DB='diario-gimnasio',T='docs';let abierta=null;
const abrir=()=>abierta??=new Promise((ok,no)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(T);r.onerror=()=>{abierta=null;no(r.error)};
 r.onsuccess=()=>{const d=r.result;d.onclose=()=>abierta=null;d.onversionchange=()=>{d.close();abierta=null};ok(d)}});
const mal=e=>Object.assign(new Error(e?.message||'almacén'),{code:e?.name==='QuotaExceededError'?'quota_exceeded':'unavailable'});
/* el sistema puede cerrar el almacén mientras la app está en segundo plano: se vuelve a abrir una vez */
async function con(modo,fn,otra=true){let d;try{d=await abrir();return await new Promise((ok,no)=>{const t=d.transaction(T,modo),r=fn(t.objectStore(T));t.oncomplete=()=>ok(r?.result);t.onabort=t.onerror=()=>no(t.error)})}
 catch(e){if(otra&&e?.name!=='QuotaExceededError'){try{d?.close()}catch{}abierta=null;return con(modo,fn,false)}throw mal(e)}}
const copia=v=>JSON.parse(JSON.stringify(v));
const coleccion=c=>({doc:id=>({set:v=>con('readwrite',s=>void s.put(copia(v),c+'/'+id)),delete:()=>con('readwrite',s=>void s.delete(c+'/'+id))}),
 onSnapshot(fn,mal){const r=IDBKeyRange.bound(c+'/',c+'/\uffff');let q;con('readonly',s=>{q=s.getAllKeys(r);return s.getAll(r)}).then(v=>fn({docs:v.map((x,i)=>({id:q.result[i].slice(c.length+1),data:()=>x})),metadata:{fromCache:false}})).catch(e=>mal?.(e));return()=>{}}});
const db={doc:()=>({collection:coleccion})};
/* en el iPhone abre la hoja de compartir, con «Guardar en Archivos»; en otros navegadores, descarga */
const downloads={async save({filename,data}){const f=new File([data],filename,{type:'application/json'});
 if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});return{status:'saved'}}catch(e){throw Object.assign(new Error(e.message),{code:e.name==='AbortError'?'declined':'unavailable'})}}
 const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);return{status:'saved'}}};
/* si el iPhone cierra la app en segundo plano, al volver sigue por la misma pantalla y con el mismo descanso */
const K='gym-pantalla';let antes;try{const s=JSON.parse(localStorage.getItem(K));if(s&&Date.now()-s.t<18e5)antes=s}catch{}
const hot={data:antes,snapshot(fn){const g=()=>{try{const{ui,restEnd}=fn();localStorage.setItem(K,JSON.stringify({ui,restEnd,t:Date.now()}))}catch{}};addEventListener('pagehide',g);document.addEventListener('visibilitychange',()=>{if(document.hidden)g()})}};
window.claude={hot,use:async n=>n==='db'?db:n==='user'?{id:async()=>'movil'}:n==='downloads'?downloads:null};
navigator.storage?.persist?.().catch(()=>{});
if('serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
/* En el iPhone, Safari y la app instalada guardan los datos por separado: primero se instala y después se usa. */
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),app=navigator.standalone||matchMedia('(display-mode:standalone)').matches;
if(ios&&!app)addEventListener('DOMContentLoaded',()=>{const d=document.createElement('div');d.id='instalar';d.innerHTML=`<style>#instalar{position:fixed;inset:0;z-index:99;overflow:auto;background:var(--bg);padding:max(40px,env(safe-area-inset-top)) 24px 40px;display:flex;flex-direction:column;align-items:center;gap:18px}#instalar>*{width:100%;max-width:440px}#instalar img{width:96px;height:96px;border-radius:22px}#instalar ol{margin:0;padding:18px 18px 18px 40px;background:var(--card);border-radius:16px;display:grid;gap:14px}#instalar svg{width:20px;height:20px;vertical-align:-3px;color:var(--blue)}</style><img src="iconos/icono-180.png" alt=""><h1>Instala tu diario</h1><p>Así se abre con su icono, a pantalla completa y sin cobertura.</p><ol><li>Toca <b>Compartir</b> <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2"/></svg> en Safari. Si no lo ves, está dentro del botón <b>···</b></li><li>Elige <b>Añadir a pantalla de inicio</b>.</li><li>Toca <b>Añadir</b> y abre la app desde su icono.</li></ol><p class="soft">Lo que apuntes en Safari no pasa a la app instalada, así que empieza siempre desde el icono.</p>`;document.body.append(d);document.querySelector('#main').inert=document.querySelector('#dock').inert=true});
})();
