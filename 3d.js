/* 實景收納 — 3D 房間模型頁
   模型（.glb）和標記存在這支手機的 IndexedDB（scene-3d）。
   收納資料只「讀」主程式的 scene-store，不會改動它。 */
(()=>{
const $=s=>document.querySelector(s);
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const nm=it=>it&&typeof it==='object'?String(it.name||''):String(it);
const norm=s=>String(s).toLowerCase();
const mv=$('#mv');

let MODELS=[],curId=null,adding=false,selMk=null,hits=new Set(),urlNow=null,pendingPt=null;
let SCENES=[],IDX={},PAR={};
let DB3=null;

/* ---------- 3D 自己的資料庫 ---------- */
function open3(){return new Promise((res,rej)=>{const r=indexedDB.open('scene-3d',1);
  r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains('kv'))d.createObjectStore('kv');if(!d.objectStoreNames.contains('models'))d.createObjectStore('models')};
  r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
function t3(store,mode,fn){return new Promise((res,rej)=>{const t=DB3.transaction(store,mode),q=fn(t.objectStore(store));let out;if(q)q.onsuccess=()=>{out=q.result};t.oncomplete=()=>res(out);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})}
const saveList=()=>t3('kv','readwrite',s=>s.put(JSON.stringify(MODELS),'list')).catch(()=>status('儲存失敗，請再試一次。'));

/* ---------- 讀主程式的收納資料（只讀） ---------- */
function readMain(){return new Promise(res=>{let r;try{r=indexedDB.open('scene-store',1)}catch(_){return res(null)}
  r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains('kv'))d.createObjectStore('kv');if(!d.objectStoreNames.contains('photos'))d.createObjectStore('photos')};
  r.onerror=()=>res(null);
  r.onsuccess=()=>{const d=r.result;try{const q=d.transaction('kv','readonly').objectStore('kv').get('state');q.onsuccess=()=>{d.close();try{res(JSON.parse(q.result||'null'))}catch(_){res(null)}};q.onerror=()=>{d.close();res(null)}}catch(_){d.close();res(null)}}})}
function indexMain(){IDX={};PAR={};const w=(n,p)=>{if(!n||!n.id)return;IDX[n.id]=n;PAR[n.id]=p;if(!Array.isArray(n.kids))n.kids=[];if(!Array.isArray(n.items))n.items=[];n.kids.forEach(k=>w(k,n.id))};SCENES.forEach(n=>w(n,null))}
function pathName(id){const a=[];let k=id;while(k&&IDX[k]){a.unshift(IDX[k].name||'未命名');k=PAR[k]}return a.join(' › ')}
function allItems(n,out=[]){n.items.forEach(i=>out.push(nm(i)));n.kids.forEach(k=>allItems(k,out));return out}

/* ---------- 畫面 ---------- */
const cur=()=>MODELS.find(m=>m.id===curId)||null;
function status(t){$('#status').textContent=t||(cur()?'模型和標記存在這支手機裡。':'')}
function markLabel(m){return m.node&&IDX[m.node]?IDX[m.node].name:(m.label||'未命名')}

function renderTabs(){$('#mtabs').innerHTML=MODELS.length>1?MODELS.map(m=>`<button type="button" data-model="${esc(m.id)}" class="${m.id===curId?'on':''}">${esc(m.name)}</button>`).join(''):''}
function renderMarks(){
  mv.querySelectorAll('.mk').forEach(b=>b.remove());
  const m=cur();if(!m)return;
  m.marks.forEach(k=>{const b=document.createElement('button');b.type='button';b.slot='hotspot-'+k.id;b.className='mk'+(k.id===selMk?' sel':'')+(hits.has(k.id)?' hit':'');
    b.dataset.mk=k.id;b.dataset.position=k.p;b.dataset.normal=k.n;b.dataset.visibilityAttribute='visible';b.textContent=markLabel(k);mv.appendChild(b)});
  if(pendingPt){const b=document.createElement('button');b.type='button';b.slot='hotspot-new';b.className='mk new';b.dataset.position=pendingPt.p;b.dataset.normal=pendingPt.n;b.textContent='新標記';mv.appendChild(b)}
}
function renderInfo(){const m=cur(),k=m&&m.marks.find(x=>x.id===selMk);
  if(!k){$('#info').innerHTML='';return}
  const n=k.node&&IDX[k.node],t=terms();
  const items=n?allItems(n):[];
  $('#info').innerHTML=`<div class="panel focus"><p class="iname"><b>${esc(markLabel(k))}</b></p>
    <p class="ipath">${n?esc(pathName(k.node)):(k.node?'收納頁裡找不到這個框了（可能被刪掉）':'自己命名的標記')}</p>
    ${n?(items.length?`<ul class="ilist3">${items.map(i=>`<li class="${t.length&&t.every(w=>norm(i).includes(w))?'hit':''}">${esc(i)}</li>`).join('')}</ul>`:'<p class="tip">這裡還沒記東西，到收納頁幫它記。</p>'):''}
    <div class="row"><button type="button" data-act="fly">轉過去看</button><button type="button" data-act="relink">改成別的框</button><button type="button" class="danger" data-act="delmk">刪除標記</button></div></div>`}
function renderAll(){const m=cur();
  renderTabs();
  $('#empty').hidden=!!m;
  $('#delmodel').hidden=!m;
  $('#addmk').disabled=!m;$('#reset').disabled=!m;
  $('#addmk').classList.toggle('on',adding);$('#addmk').textContent=adding?'完成標記':'＋ 加標記';
  $('#addhint').hidden=!adding;$('#stage').classList.toggle('adding',adding);
  renderMarks();renderInfo();renderResults();status()}

/* ---------- 載入模型 ---------- */
async function showModel(id){
  curId=id;selMk=null;pendingPt=null;
  if(urlNow){URL.revokeObjectURL(urlNow);urlNow=null}
  const m=cur();
  if(!m){mv.removeAttribute('src');renderAll();return}
  $('#load').hidden=false;
  const blob=await t3('models','readonly',s=>s.get(m.id)).catch(()=>null);
  if(!blob){$('#load').hidden=true;status('找不到這個模型的檔案，請重新匯入。');renderAll();return}
  urlNow=URL.createObjectURL(blob);mv.src=urlNow;
  try{localStorage.setItem('scene3d-cur',m.id)}catch(_){}
  renderAll()}
mv.addEventListener('load',()=>{$('#load').hidden=true;resetView()});
mv.addEventListener('error',()=>{$('#load').hidden=true;status('這個檔案打不開。請確定是 KIRI Engine 匯出的 .glb 檔。')});

async function importFile(f){
  if(!f)return;
  if(!/\.glb$/i.test(f.name)){status('請選 .glb 檔（KIRI Engine 匯出時格式選 GLB）。');if(/\.(obj|fbx|stl|ply|usdz|gltf|zip)$/i.test(f.name))alert('這個網頁只能開 .glb 檔。\n請回到 KIRI Engine，匯出時格式選「GLB」再試一次。');return}
  const head=new Uint8Array(await f.slice(0,4).arrayBuffer());
  if(String.fromCharCode(...head)!=='glTF'){status('這個檔案不是正確的 .glb 模型檔。');return}
  status('正在存模型…');
  const id=nid(),name=f.name.replace(/\.glb$/i,'').slice(0,30)||'我的房間';
  try{await t3('models','readwrite',s=>s.put(f,id))}catch(_){status('手機空間不足，存不下這個模型。');return}
  MODELS.push({id,name,marks:[]});await saveList();
  if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
  showModel(id)}

/* ---------- 視角 ---------- */
function resetView(){mv.cameraTarget='auto auto auto';mv.cameraOrbit='30deg 65deg auto';mv.fieldOfView='auto'}
function fly(k){
  const p=k.p.split(/\s+/).map(parseFloat),n=k.n.split(/\s+/).map(parseFloat);
  if(p.some(isNaN))return;
  const d=mv.getDimensions?mv.getDimensions():{x:2,y:2,z:2};
  const size=Math.max(d.x||1,d.y||1,d.z||1);
  let theta=Math.atan2(n[0]||0,n[2]||1),phi=Math.acos(Math.max(-1,Math.min(1,n[1]||0)));
  phi=Math.max(0.35,Math.min(2.4,phi));
  if(Math.abs(n[1]||0)>0.85){const o=mv.getCameraOrbit();theta=o.theta}
  mv.cameraTarget=`${p[0]}m ${p[1]}m ${p[2]}m`;
  mv.cameraOrbit=`${theta}rad ${phi}rad ${Math.max(size*0.9,0.4)}m`;
  mv.fieldOfView='auto'}

/* ---------- 加標記 ---------- */
let down=null;
mv.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY,t:Date.now()}});
mv.addEventListener('pointerup',e=>{
  if(!down)return;const moved=Math.hypot(e.clientX-down.x,e.clientY-down.y),dt=Date.now()-down.t;down=null;
  if(!adding||moved>10||dt>600)return;
  if(e.target&&e.target.classList&&e.target.classList.contains('mk'))return;
  const hit=mv.positionAndNormalFromPoint(e.clientX,e.clientY);
  if(!hit){status('沒點到模型，再點一次箱子的位置。');return}
  pendingPt={p:hit.position.toString(),n:hit.normal.toString(),relink:null};
  renderMarks();openPick()});

function openPick(){$('#pkq').value='';$('#pkname').value='';drawPick();$('#pick').hidden=false}
function closePick(){$('#pick').hidden=true;pendingPt=null;renderMarks()}
function drawPick(){const q=norm($('#pkq').value.trim());
  const rows=Object.keys(IDX).map(id=>({id,path:pathName(id),name:IDX[id].name||'未命名',n:allItems(IDX[id]).length}))
    .filter(r=>!q||norm(r.path).includes(q));
  $('#pklist').innerHTML=rows.length?rows.map(r=>`<button type="button" data-node="${esc(r.id)}">${esc(r.name)}<small>${esc(r.path)}・${r.n} 樣東西</small></button>`).join('')
    :(SCENES.length?'<p>找不到這個名稱</p>':'<p>收納頁還沒有任何框，可以直接在下面打名字。</p>')}
function commitPick(node,label){
  const m=cur();if(!m||!pendingPt)return closePick();
  if(pendingPt.relink){const k=m.marks.find(x=>x.id===pendingPt.relink);if(k){k.node=node;k.label=label}}
  else{const k={id:nid(),p:pendingPt.p,n:pendingPt.n,node,label};m.marks.push(k);selMk=k.id}
  pendingPt=null;$('#pick').hidden=true;saveList();renderAll()}

/* ---------- 搜尋 ---------- */
const terms=()=>norm($('#q').value).split(/[\s,，、]+/).filter(Boolean);
const hitTxt=(s,t)=>t.length>0&&t.every(w=>norm(s).includes(w));
function renderResults(){const t=terms(),box=$('#res3');hits=new Set();
  if(!t.length){box.innerHTML='';mv.querySelectorAll('.mk.hit').forEach(b=>b.classList.remove('hit'));return}
  const m=cur(),out=[],covered=new Set();
  if(m)m.marks.forEach(k=>{const n=k.node&&IDX[k.node];
    const found=n?allItems(n).filter(i=>hitTxt(i,t)):[];
    const nameHit=hitTxt(markLabel(k),t);
    if(found.length||nameHit){hits.add(k.id);out.push({k,found});if(n){const w=x=>{covered.add(x.id);x.kids.forEach(w)};w(n)}}});
  const miss=[];Object.keys(IDX).forEach(id=>{if(covered.has(id))return;const n=IDX[id];if(n.items.some(i=>hitTxt(nm(i),t)))miss.push(id)});
  box.innerHTML=out.map(o=>`<button type="button" data-goto="${esc(o.k.id)}">📍 ${esc(markLabel(o.k))}<small>${o.found.length?esc(o.found.slice(0,4).join('、')):'名稱符合'}</small></button>`).join('')
    +(miss.length?`<p>還沒在 3D 標記的：${miss.slice(0,4).map(id=>esc(pathName(id))).join('；')}</p>`:'')
    +(!out.length&&!miss.length?'<p>找不到這樣東西。</p>':'');
  mv.querySelectorAll('.mk').forEach(b=>b.classList.toggle('hit',hits.has(b.dataset.mk)))}
let st=0;
$('#q').addEventListener('input',()=>{clearTimeout(st);st=setTimeout(()=>{renderResults();renderInfo()},200)});
$('#q').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();const b=$('#res3 [data-goto]');if(b)b.click();$('#q').blur()}});

/* ---------- 按鈕 ---------- */
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const m=cur();
  if(b.id==='imp')return $('#gfile').click();
  if(b.id==='addmk'){adding=!adding;renderAll();return}
  if(b.id==='reset'){selMk=null;resetView();renderAll();return}
  if(b.id==='delmodel'){if(!m||!confirm(`刪除「${m.name}」這個模型和它的標記？\n（收納頁的資料不會受影響）`))return;
    t3('models','readwrite',s=>s.delete(m.id)).catch(()=>{});MODELS=MODELS.filter(x=>x.id!==m.id);saveList();adding=false;showModel(MODELS[0]?MODELS[0].id:null);return}
  if(b.dataset.model){adding=false;showModel(b.dataset.model);return}
  if(b.dataset.mk&&b.classList.contains('mk')){e.stopPropagation();selMk=b.dataset.mk;renderMarks();renderInfo();return}
  if(b.dataset.goto){const k=m&&m.marks.find(x=>x.id===b.dataset.goto);if(k){selMk=k.id;fly(k);renderMarks();renderInfo();$('#stage').scrollIntoView({behavior:'smooth',block:'center'})}return}
  if(b.dataset.node){commitPick(b.dataset.node,'');return}
  if(b.id==='pkok'){const v=$('#pkname').value.trim();if(!v){$('#pkname').focus();return}commitPick(null,v.slice(0,30));return}
  if(b.id==='pkno'){closePick();return}
  const k=m&&m.marks.find(x=>x.id===selMk);
  if(b.dataset.act==='fly'&&k){fly(k);return}
  if(b.dataset.act==='relink'&&k){pendingPt={p:k.p,n:k.n,relink:k.id};openPick();return}
  if(b.dataset.act==='delmk'&&k){if(!confirm(`刪除「${markLabel(k)}」這個標記？`))return;m.marks=m.marks.filter(x=>x.id!==k.id);selMk=null;saveList();renderAll();return}
});
$('#pick').addEventListener('click',e=>{if(e.target.id==='pick')closePick()});
$('#pkq').addEventListener('input',drawPick);
$('#gfile').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';importFile(f)});

/* ---------- 開始 ---------- */
(async()=>{
  try{DB3=await open3();const s=await t3('kv','readonly',s=>s.get('list'));const a=JSON.parse(s||'[]');if(Array.isArray(a))MODELS=a.filter(m=>m&&m.id).map(m=>({...m,marks:Array.isArray(m.marks)?m.marks:[]}))}
  catch(_){status('這個瀏覽器不能存資料，請用 Chrome 開。')}
  const st=await readMain();SCENES=st&&Array.isArray(st.scenes)?st.scenes:[];indexMain();
  let want=null;try{want=localStorage.getItem('scene3d-cur')}catch(_){}
  showModel(MODELS.some(m=>m.id===want)?want:(MODELS[0]?MODELS[0].id:null));
  const q=new URLSearchParams(location.search).get('q');if(q){$('#q').value=q;renderResults()}
})();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
