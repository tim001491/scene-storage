/* 實景收納 — 360° 房間實景
   在網頁裡用相機 + 陀螺儀轉一圈拍照，每張照片按拍的方向貼在一個球面上，就能轉著看整個房間。
   照片和標記存在這支手機的 IndexedDB（scene-pano）；收納資料只「讀」主程式的 scene-store。 */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js';

const $=s=>document.querySelector(s);
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const nm=it=>it&&typeof it==='object'?String(it.name||''):String(it);
const norm=s=>String(s).toLowerCase();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const D2R=Math.PI/180,DIST=10,FOVL=65; // FOVL：照片長邊的視角（一般手機主鏡頭大約 65°）

let PANOS=[],curId=null,adding=false,selMk=null,hits=new Set(),pendingPt=null;
let SCENES=[],IDX={},PAR={},DB=null;
const cur=()=>PANOS.find(p=>p.id===curId)||null;
const status=t=>{$('#status').textContent=t||(cur()?'實景照片和標記存在這支手機裡。':'')};

/* ---------- 資料庫 ---------- */
function openDB(){return new Promise((res,rej)=>{const r=indexedDB.open('scene-pano',1);
  r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains('kv'))d.createObjectStore('kv');if(!d.objectStoreNames.contains('shots'))d.createObjectStore('shots')};
  r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
function tx(store,mode,fn){return new Promise((res,rej)=>{const t=DB.transaction(store,mode),q=fn(t.objectStore(store));let out;if(q)q.onsuccess=()=>{out=q.result};t.oncomplete=()=>res(out);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})}
const saveList=()=>tx('kv','readwrite',s=>s.put(JSON.stringify(PANOS),'list')).catch(()=>status('儲存失敗，請再試一次。'));
const delShots=ids=>tx('shots','readwrite',s=>{ids.forEach(id=>s.delete(id))}).catch(()=>{});

function readMain(){return new Promise(res=>{let r;try{r=indexedDB.open('scene-store',1)}catch(_){return res(null)}
  r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains('kv'))d.createObjectStore('kv');if(!d.objectStoreNames.contains('photos'))d.createObjectStore('photos')};
  r.onerror=()=>res(null);
  r.onsuccess=()=>{const d=r.result;try{const q=d.transaction('kv','readonly').objectStore('kv').get('state');q.onsuccess=()=>{d.close();try{res(JSON.parse(q.result||'null'))}catch(_){res(null)}};q.onerror=()=>{d.close();res(null)}}catch(_){d.close();res(null)}}})}
function indexMain(){IDX={};PAR={};const w=(n,p)=>{if(!n||!n.id)return;IDX[n.id]=n;PAR[n.id]=p;if(!Array.isArray(n.kids))n.kids=[];if(!Array.isArray(n.items))n.items=[];n.kids.forEach(k=>w(k,n.id))};SCENES.forEach(n=>w(n,null))}
function pathName(id){const a=[];let k=id;while(k&&IDX[k]){a.unshift(IDX[k].name||'未命名');k=PAR[k]}return a.join(' › ')}
function allItems(n,out=[]){n.items.forEach(i=>out.push(nm(i)));n.kids.forEach(k=>allItems(k,out));return out}
const markLabel=m=>m.node&&IDX[m.node]?IDX[m.node].name:(m.label||'未命名');

/* ---------- 陀螺儀 → 方向 ---------- */
const zee=new THREE.Vector3(0,0,1),eul=new THREE.Euler(),q0=new THREE.Quaternion(),q1=new THREE.Quaternion(-Math.sqrt(.5),0,0,Math.sqrt(.5));
function oriQ(q,a,b,g){eul.set(b*D2R,a*D2R,-g*D2R,'YXZ');q.setFromEuler(eul);q.multiply(q1);
  const o=((screen.orientation&&screen.orientation.angle)||window.orientation||0)*D2R;q.multiply(q0.setFromAxisAngle(zee,-o));return q}
const ORI={q:new THREE.Quaternion(),ok:false,t:0,subs:new Set()};
function onOri(e){if(e.alpha==null&&e.beta==null)return;oriQ(ORI.q,e.alpha||0,e.beta||0,e.gamma||0);ORI.ok=true;ORI.t=performance.now();ORI.subs.forEach(f=>f())}
let oriOn=0;
function oriStart(){if(oriOn++)return;window.addEventListener('deviceorientation',onOri)}
function oriStop(){if(--oriOn>0)return;oriOn=0;window.removeEventListener('deviceorientation',onOri)}
// iPhone 要先問權限；Android 不用問。結果不擋路，沒有資料時另外會提示。
async function oriPermission(){const D=window.DeviceOrientationEvent;if(D&&typeof D.requestPermission==='function'&&/iPhone|iPad|Macintosh/.test(navigator.userAgent)){try{return(await D.requestPermission())==='granted'}catch(_){return false}}return true}
const fwdOf=q=>new THREE.Vector3(0,0,-1).applyQuaternion(q);
const yawOf=v=>Math.atan2(-v.x,-v.z);

/* ---------- 照片的大小（依視角） ---------- */
function shotSize(sh,s){const long=Math.max(sh.w,sh.h),short=Math.min(sh.w,sh.h);
  const tL=Math.tan(clamp((sh.fovL||FOVL)*s,20,150)*D2R/2),tS=tL*short/long;
  return sh.w>=sh.h?[2*DIST*tL,2*DIST*tS]:[2*DIST*tS,2*DIST*tL]}

/* ---------- 3D 檢視器 ---------- */
const stage=$('#stage'),glBox=$('#gl');
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setClearColor(0x14171d);
glBox.appendChild(renderer.domElement);
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(70,1,0.1,100);
const plane=new THREE.PlaneGeometry(1,1);
const feather=(()=>{const N=128,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),im=g.createImageData(N,N);
  const ss=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const e=Math.min(x,y,N-1-x,N-1-y)/(N-1);const a=Math.round(255*ss(e/0.12));const i=(y*N+x)*4;im.data[i]=im.data[i+1]=im.data[i+2]=a;im.data[i+3]=255}
  g.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);return t})();
let meshes=[],urls=[];
const view={yaw:0,pitch:0,fov:75},gyro={on:false,off:new THREE.Quaternion()};
let dirty=true,anim=null;

function applyCam(){
  if(gyro.on&&ORI.ok)camera.quaternion.copy(gyro.off).multiply(ORI.q);
  else camera.quaternion.setFromEuler(new THREE.Euler(view.pitch,view.yaw,0,'YXZ'));
  camera.fov=view.fov;camera.updateProjectionMatrix()}
function resize(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();dirty=true}
new ResizeObserver(resize).observe(stage);resize();

function loop(t){requestAnimationFrame(loop);
  if(anim){const k=clamp((t-anim.t0)/anim.ms,0,1),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
    view.yaw=anim.y0+(anim.y1-anim.y0)*e;view.pitch=anim.p0+(anim.p1-anim.p0)*e;view.fov=anim.f0+(anim.f1-anim.f0)*e;if(k>=1)anim=null;dirty=true}
  if(!(dirty||gyro.on)||$('#cap').hidden===false)return;dirty=false;
  applyCam();renderer.render(scene,camera);placeLabels()}
requestAnimationFrame(loop);

function clearScene(){meshes.forEach(m=>{scene.remove(m);m.material.map&&m.material.map.dispose();m.material.dispose()});meshes=[];urls.forEach(u=>URL.revokeObjectURL(u));urls=[]}
async function buildScene(p){clearScene();if(!p)return;
  const s=p.fovS||1;
  const jobs=p.shots.map(async(sh,i)=>{const b=await tx('shots','readonly',st=>st.get(sh.id)).catch(()=>null);if(!b)return;
    const u=URL.createObjectURL(b);urls.push(u);const img=new Image();img.src=u;try{await img.decode()}catch(_){return}
    const tex=new THREE.Texture(img);tex.colorSpace=THREE.SRGBColorSpace;tex.needsUpdate=true;
    // 底層：不透明，確保沒有黑洞；上層：邊緣漸淡，讓接縫比較自然
    [[false,0],[true,10000]].forEach(([soft,base])=>{
      const m=new THREE.Mesh(plane,new THREE.MeshBasicMaterial({map:tex,alphaMap:soft?feather:null,transparent:soft,depthWrite:false,depthTest:false,side:THREE.DoubleSide}));
      m.userData.sh=sh;m.renderOrder=base+(sh.r||1)*1000+i;m.quaternion.fromArray(sh.q);
      m.position.set(0,0,-DIST).applyQuaternion(m.quaternion);const[w,h]=shotSize(sh,s);m.scale.set(w,h,1);
      scene.add(m);meshes.push(m)});dirty=true});
  await Promise.all(jobs)}
function rescale(){const p=cur();if(!p)return;meshes.forEach(m=>{const[w,h]=shotSize(m.userData.sh,p.fovS||1);m.scale.set(w,h,1)});dirty=true}

/* ---------- 標記文字 ---------- */
const v3=new THREE.Vector3();
function placeLabels(){const W=stage.clientWidth,H=stage.clientHeight;
  $('#labels').querySelectorAll('.mk').forEach(el=>{const d=el._d;if(!d)return;v3.set(d[0],d[1],d[2]).multiplyScalar(DIST*0.9).project(camera);
    const vis=v3.z<1&&Math.abs(v3.x)<1.15&&Math.abs(v3.y)<1.15;el.hidden=!vis;if(vis){el.style.left=((v3.x+1)/2*W)+'px';el.style.top=((1-v3.y)/2*H)+'px'}if(el.dataset.mk===litMk){const s=$('#pdim').style;s.setProperty('--x',((v3.x+1)/2*W)+'px');s.setProperty('--y',((1-v3.y)/2*H)+'px')}})}
/* 找到東西：畫面轉過去後，周圍變暗、那個標記發光；碰一下畫面就恢復 */
let litMk=null,litT=0;
function light(id){clearTimeout(litT);litMk=id;litT=setTimeout(()=>{if(litMk!==id)return;$('#pdim').classList.add('on');renderMarks();if(window.FX)window.FX.play('found')},720)}
function unlight(){clearTimeout(litT);if(!litMk)return;litMk=null;$('#pdim').classList.remove('on');$('#labels').querySelectorAll('.mk.mkon').forEach(b=>b.classList.remove('mkon'))}
function renderMarks(){const box=$('#labels');box.innerHTML='';const p=cur();if(!p)return;
  const add=(d,txt,cls,id)=>{const b=document.createElement('button');b.type='button';b.className='mk '+cls;b.textContent=txt;b._d=d;if(id)b.dataset.mk=id;box.appendChild(b)};
  p.marks.forEach(k=>add(k.d,markLabel(k),(k.id===selMk?'sel ':'')+(hits.has(k.id)?'hit':'')+(litMk===k.id&&$('#pdim').classList.contains('on')?' mkon':''),k.id));
  if(pendingPt)add(pendingPt.d,'新標記','new');
  dirty=true}

/* ---------- 手指操作 ---------- */
const P=new Map();let g0=null,tap=null;
stage.addEventListener('pointerdown',e=>{unlight();if(e.target.closest('.mk'))return;stage.setPointerCapture(e.pointerId);P.set(e.pointerId,{x:e.clientX,y:e.clientY});anim=null;
  if(P.size===1){tap={x:e.clientX,y:e.clientY,t:performance.now()};g0={yaw:view.yaw,pitch:view.pitch,x:e.clientX,y:e.clientY}}
  if(P.size===2){tap=null;const[a,b]=[...P.values()];g0={dist:Math.hypot(a.x-b.x,a.y-b.y),fov:view.fov}}});
stage.addEventListener('pointermove',e=>{if(!P.has(e.pointerId))return;P.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(P.size===2&&g0&&g0.dist){const[a,b]=[...P.values()];view.fov=clamp(g0.fov*g0.dist/Math.max(20,Math.hypot(a.x-b.x,a.y-b.y)),30,100);dirty=true;return}
  if(P.size===1&&g0&&g0.yaw!=null&&!gyro.on){const k=view.fov*D2R/stage.clientHeight;view.yaw=g0.yaw+(e.clientX-g0.x)*k;view.pitch=clamp(g0.pitch+(e.clientY-g0.y)*k,-1.5,1.5);dirty=true}});
const up=e=>{if(!P.has(e.pointerId))return;P.delete(e.pointerId);
  if(tap&&P.size===0&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<10&&performance.now()-tap.t<600)onTap(e.clientX,e.clientY);
  if(P.size===0){tap=null;g0=null}else if(P.size===1){const[a]=[...P.values()];g0={yaw:view.yaw,pitch:view.pitch,x:a.x,y:a.y}}};
stage.addEventListener('pointerup',up);stage.addEventListener('pointercancel',up);
stage.addEventListener('wheel',e=>{e.preventDefault();view.fov=clamp(view.fov*(e.deltaY>0?1.08:0.92),30,100);dirty=true},{passive:false});
function onTap(x,y){if(!adding||!cur())return;const r=stage.getBoundingClientRect();
  applyCam();const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2((x-r.left)/r.width*2-1,-((y-r.top)/r.height*2-1)),camera);
  const d=ray.ray.direction.clone().normalize();pendingPt={d:[d.x,d.y,d.z].map(v=>+v.toFixed(5)),relink:null};renderMarks();openPick()}

function camToView(){const f=fwdOf(camera.quaternion);view.yaw=yawOf(f);view.pitch=Math.asin(clamp(f.y,-1,1))}
function setGyro(on){if(on===gyro.on)return;
  if(on){oriPermission().then(ok=>{if(!ok){status('沒有權限使用陀螺儀。');return}oriStart();let n=0;
      const first=()=>{ORI.subs.delete(first);const f=fwdOf(ORI.q);gyro.off.setFromAxisAngle(new THREE.Vector3(0,1,0),view.yaw-yawOf(f));gyro.on=true;renderBtns()};
      ORI.subs.add(first);setTimeout(()=>{if(!gyro.on){ORI.subs.delete(first);oriStop();status('這支手機沒有提供陀螺儀資料，請用手指滑動看。')}},1500)})}
  else{applyCam();camToView();gyro.on=false;oriStop();dirty=true;renderBtns()}}
function fly(k){if(gyro.on)setGyro(false);const d=k.d;let y1=Math.atan2(-d[0],-d[2]);const p1=Math.asin(clamp(d[1],-1,1));
  while(y1-view.yaw>Math.PI)y1-=2*Math.PI;while(y1-view.yaw<-Math.PI)y1+=2*Math.PI;
  anim={t0:performance.now(),ms:700,y0:view.yaw,y1,p0:view.pitch,p1:clamp(p1,-1.4,1.4),f0:view.fov,f1:55}}

/* ---------- 畫面 ---------- */
const pAt=p=>p.at||parseInt(String(p.id).slice(0,8),36)||0;
function pWhen(p){const t=pAt(p);if(!t)return'';const d=new Date(t),z=n=>String(n).padStart(2,'0');return `${d.getFullYear()}/${d.getMonth()+1}/${d.getDate()} ${z(d.getHours())}:${z(d.getMinutes())}`}
const placeName=p=>p.place&&IDX[p.place]?IDX[p.place].name:'';
function renderTabs(){if(!PANOS.length){$('#mtabs').innerHTML='';return}
  // 同一個地方的放在一起，新的在前面
  const order=[...PANOS].sort((a,b)=>(placeName(a)||'~').localeCompare(placeName(b)||'~','zh-Hant')||pAt(b)-pAt(a));
  $('#mtabs').innerHTML=order.map(p=>`<button type="button" data-pano="${esc(p.id)}" class="pcard ${p.id===curId?'on':''}"><b>${esc(p.name)}</b><small>${placeName(p)&&placeName(p)!==p.name?esc(placeName(p))+'・':''}${esc(pWhen(p))}・${p.marks.length} 個標記</small></button>`).join('')
    +`<button type="button" class="pcard pnew" data-act="newpano">＋ 拍新的實景</button>`}
function renderPlaces(){const sel=$('#pplace'),p=cur();if(!p)return;
  sel.innerHTML='<option value="">（不指定）</option>'+SCENES.map(n=>`<option value="${esc(n.id)}">${esc(n.name||'未命名')}</option>`).join('');
  sel.value=p.place&&IDX[p.place]?p.place:'';$('#pwhen').textContent='拍攝時間：'+pWhen(p)+`（${p.shots.length} 張照片）`}
function renderBtns(){const p=cur();
  $('#addmk').disabled=!p;$('#gyro').disabled=!p;
  $('#addmk').classList.toggle('on',adding);$('#addmk').textContent=adding?'完成':'＋ 標記';
  $('#gyro').classList.toggle('on',gyro.on);$('#gyro').textContent=gyro.on?'✋ 用手指':'📱 轉手機';
  $('#addhint').hidden=!adding;stage.classList.toggle('adding',adding)}
function renderInfo(){const p=cur(),k=p&&p.marks.find(x=>x.id===selMk);
  if(!k){$('#info').innerHTML='';return}
  const n=k.node&&IDX[k.node],t=terms(),items=n?allItems(n):[];
  $('#info').innerHTML=`<div class="panel focus"><p class="iname"><b>${esc(markLabel(k))}</b></p>
    <p class="ipath">${n?esc(pathName(k.node)):(k.node?'收納頁裡找不到這個框了（可能被刪掉）':'自己命名的標記')}</p>
    ${n?(items.length?`<ul class="ilist3">${items.map(i=>`<li class="${t.length&&t.every(w=>norm(i).includes(w))?'hit':''}">${esc(i)}</li>`).join('')}</ul>`:'<p class="tip">這裡還沒記東西，到收納頁幫它記。</p>'):''}
    <div class="row">${n?`<a class="btnlink pri" href="./?open=${encodeURIComponent(k.node)}">📷 看照片和框框</a>`:''}<button type="button" data-act="fly">轉過去看</button><button type="button" data-act="relink">改成別的框</button><button type="button" class="danger" data-act="delmk">刪除標記</button></div></div>`}
function renderAll(){const p=cur();renderTabs();renderBtns();
  $('#empty').hidden=!!p;$('#setp').hidden=!p;stage.classList.toggle('noimg',!p);dirty=true;
  if(p){$('#pname').value=p.name;$('#fovs').value=p.fovS||1;renderPlaces()}
  renderMarks();renderInfo();renderResults();status()}
async function showPano(id){unlight();curId=id;selMk=null;pendingPt=null;adding=false;const p=cur();
  try{if(p)localStorage.setItem('scene-pano-cur',p.id)}catch(_){}
  renderAll();$('#load').hidden=!p;
  if(p){const s0=p.shots[0];if(s0){const f=fwdOf(new THREE.Quaternion().fromArray(s0.q));view.yaw=yawOf(f);view.pitch=0;view.fov=75}}
  await buildScene(p);$('#load').hidden=true;dirty=true}

/* ---------- 搜尋 ---------- */
const terms=()=>norm($('#q').value).split(/[\s,，、]+/).filter(Boolean);
const hitTxt=(s,t)=>t.length>0&&t.every(w=>norm(s).includes(w));
function renderResults(){const t=terms(),box=$('#res3');hits=new Set();
  if(!t.length){box.innerHTML='';$('#labels').querySelectorAll('.mk.hit').forEach(b=>b.classList.remove('hit'));return}
  const p=cur(),out=[],covered=new Set();
  if(p)p.marks.forEach(k=>{const n=k.node&&IDX[k.node];const found=n?allItems(n).filter(i=>hitTxt(i,t)):[];
    if(found.length||hitTxt(markLabel(k),t)){hits.add(k.id);out.push({k,found});if(n){const w=x=>{covered.add(x.id);x.kids.forEach(w)};w(n)}}});
  const miss=[];Object.keys(IDX).forEach(id=>{if(!covered.has(id)&&IDX[id].items.some(i=>hitTxt(nm(i),t)))miss.push(id)});
  box.innerHTML=out.map(o=>`<button type="button" data-goto="${esc(o.k.id)}">📍 ${esc(markLabel(o.k))}<small>${o.found.length?esc(o.found.slice(0,4).join('、')):'名稱符合'}</small></button>`).join('')
    +(miss.length?`<p>還沒在實景上標記的（點一下看照片）：</p>${miss.slice(0,4).map(id=>`<a class="misslink" href="./?open=${encodeURIComponent(id)}">📷 ${esc(pathName(id))}</a>`).join('')}`:'')
    +(!out.length&&!miss.length?'<p>找不到這樣東西。</p>':'');
  $('#labels').querySelectorAll('.mk').forEach(b=>b.classList.toggle('hit',hits.has(b.dataset.mk)))}
let st=0;
$('#q').addEventListener('input',()=>{clearTimeout(st);st=setTimeout(()=>{renderResults();renderInfo()},200)});
$('#q').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();const b=$('#res3 [data-goto]');if(b)b.click();$('#q').blur()}});

/* ---------- 選框 ---------- */
function openPick(){$('#pkq').value='';$('#pkname').value='';drawPick();$('#pick').hidden=false}
function closePick(){$('#pick').hidden=true;pendingPt=null;renderMarks()}
function drawPick(){const q=norm($('#pkq').value.trim());
  const rows=Object.keys(IDX).map(id=>({id,path:pathName(id),name:IDX[id].name||'未命名',n:allItems(IDX[id]).length})).filter(r=>!q||norm(r.path).includes(q));
  $('#pklist').innerHTML=rows.length?rows.map(r=>`<button type="button" data-node="${esc(r.id)}">${esc(r.name)}<small>${esc(r.path)}・${r.n} 樣東西</small></button>`).join('')
    :(SCENES.length?'<p>找不到這個名稱</p>':'<p>收納頁還沒有任何框，可以直接在下面打名字。</p>')}
function commitPick(node,label){const p=cur();if(!p||!pendingPt)return closePick();
  if(pendingPt.relink){const k=p.marks.find(x=>x.id===pendingPt.relink);if(k){k.node=node;k.label=label}}
  else{const k={id:nid(),d:pendingPt.d,node,label};p.marks.push(k);selMk=k.id}
  pendingPt=null;$('#pick').hidden=true;saveList();renderAll()}

/* ---------- 新實景：先選地方 ---------- */
let NEWP={name:'',place:null};
function openNew(){NEWP={name:'',place:null};$('#npname').value='';
  $('#npplaces').innerHTML=SCENES.length?SCENES.map(n=>{const c=PANOS.filter(p=>p.place===n.id).length;return `<button type="button" data-np="${esc(n.id)}">${esc(n.name||'未命名')}${c?`<small>已有 ${c} 個</small>`:''}</button>`}).join(''):'<p class="tip" style="margin:0">收納頁還沒有地方，直接在下面打名稱就好。</p>';
  $('#newp').hidden=false}
function pickNewPlace(id){NEWP.place=id;$('#npplaces').querySelectorAll('[data-np]').forEach(b=>b.classList.toggle('on',b.dataset.np===id));
  const n=IDX[id];if(n){const c=PANOS.filter(p=>p.place===id).length;$('#npname').value=(n.name||'未命名')+(c?` ${c+1}`:'')}}
function goNew(){NEWP.name=$('#npname').value.trim().slice(0,30);$('#newp').hidden=true;openCap()}

/* ---------- 拍 360° ---------- */
const RINGS=[{p:0,n:12,r:4},{p:45,n:8,r:3},{p:-45,n:8,r:3},{p:85,n:1,r:2},{p:-85,n:1,r:2}];
const C={stream:null,targets:[],shots:[],busy:false,stable:0,ref:null,raf:0,cam:new THREE.PerspectiveCamera(60,1,0.1,100),fovL:FOVL};
function makeTargets(yaw0){const out=[];RINGS.forEach(R=>{for(let i=0;i<R.n;i++){const y=yaw0+i*2*Math.PI/R.n,p=R.p*D2R;
  out.push({d:new THREE.Vector3(-Math.sin(y)*Math.cos(p),Math.sin(p),-Math.cos(y)*Math.cos(p)),r:R.r,done:false,tol:(Math.abs(R.p)>60?7:4)*D2R})}});return out}
async function openCap(){
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){status('這個瀏覽器不能開相機，請用 Chrome 開。');return}
  if(!(await oriPermission())){status('沒有權限使用陀螺儀。');return}
  if(gyro.on)setGyro(false);
  try{C.stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}},audio:false})}
  catch(_){status('打不開相機。請在網址列左邊的設定裡，允許這個網站使用相機。');return}
  const v=$('#vid');v.srcObject=C.stream;try{await v.play()}catch(_){}
  C.shots=[];C.targets=[];C.busy=false;C.ref=null;
  $('#cap').hidden=false;document.body.style.overflow='hidden';$('#captip').textContent='準備中…';
  oriStart();ORI.ok=false;
  const t0=performance.now();
  const wait=()=>{if(!$('#cap').hidden&&!ORI.ok){if(performance.now()-t0>2000){$('#captip').textContent='這支手機沒有提供陀螺儀資料，無法拍 360° 實景。';return}requestAnimationFrame(wait);return}
    if($('#cap').hidden)return;C.targets=makeTargets(yawOf(fwdOf(ORI.q)));$('#captip').textContent='把圓圈對準白點，拿穩就會自動拍';ORI.subs.add(capTick);capTick()};
  wait();resizeOv()}
function closeCap(){ORI.subs.delete(capTick);oriStop();if(C.stream)C.stream.getTracks().forEach(t=>t.stop());C.stream=null;$('#vid').srcObject=null;
  $('#cap').hidden=true;document.body.style.overflow='';dirty=true}
function resizeOv(){const c=$('#ov');c.width=innerWidth*Math.min(devicePixelRatio||1,2);c.height=innerHeight*Math.min(devicePixelRatio||1,2)}
addEventListener('resize',()=>{if(!$('#cap').hidden)resizeOv()});
function dispFov(){const v=$('#vid'),vw=v.videoWidth||1080,vh=v.videoHeight||1920,W=innerWidth,H=innerHeight;
  const long=Math.max(vw,vh),short=Math.min(vw,vh),tL=Math.tan(C.fovL*D2R/2),tS=tL*short/long;
  const tV=vh>=vw?tL:tS,sc=Math.max(W/vw,H/vh),fh=H/(vh*sc);return 2*Math.atan(tV*fh)/D2R}
function capTick(){cancelAnimationFrame(C.raf);C.raf=requestAnimationFrame(drawOv)}
function drawOv(){if($('#cap').hidden)return;const c=$('#ov'),g=c.getContext('2d'),W=c.width,H=c.height,k=W/innerWidth;g.clearRect(0,0,W,H);
  const cam=C.cam;cam.aspect=innerWidth/innerHeight;cam.fov=dispFov();cam.quaternion.copy(ORI.q);cam.updateProjectionMatrix();cam.updateMatrixWorld();
  const f=fwdOf(ORI.q),now=performance.now();
  if(!C.ref||f.angleTo(C.ref)>1.5*D2R){C.ref=f.clone();C.stable=now}
  let best=null,bestA=9;const left=C.targets.filter(t=>!t.done);
  left.forEach(t=>{const a=f.angleTo(t.d);const w=a-(t.r*0.02);if(w<bestA){bestA=w;best=t}});
  // 先拍平的一圈：還有較高優先的沒拍完時，只顯示那一圈
  const topR=left.length?Math.max(...left.map(t=>t.r)):0;
  C.targets.forEach(t=>{const p=t.d.clone().multiplyScalar(10).project(cam);if(p.z>1)return;
    const x=(p.x+1)/2*W,y=(1-p.y)/2*H;
    if(t.done){g.fillStyle='rgba(34,197,94,.85)';g.beginPath();g.arc(x,y,7*k,0,7);g.fill();return}
    const main=t.r===topR;g.fillStyle=main?'#fff':'rgba(255,255,255,.35)';g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=2*k;
    g.beginPath();g.arc(x,y,(t===best&&main?16:main?11:7)*k,0,7);g.fill();g.stroke()});
  const near=best&&best.r===topR&&f.angleTo(best.d)<best.tol;
  $('.cross').classList.toggle('near',!!near);
  const done=C.targets.filter(t=>t.done).length;$('#capn').textContent=`${done} / ${C.targets.length}`;
  if(left.length&&best){const p=best.d.clone().multiplyScalar(10).project(cam);const off=p.z>1||Math.abs(p.x)>1||Math.abs(p.y)>1;
    if(off){let dx=p.x,dy=-p.y;if(p.z>1){dx=-dx;dy=-dy}const L=Math.hypot(dx,dy)||1;dx/=L;dy/=L;
      const cx=W/2,cy=H/2,R=Math.min(W,H)*0.32,x=cx+dx*R,y=cy+dy*R,ang=Math.atan2(dy,dx);
      g.save();g.translate(x,y);g.rotate(ang);g.fillStyle='#fff';g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=2*k;g.beginPath();g.moveTo(22*k,0);g.lineTo(-12*k,-16*k);g.lineTo(-4*k,0);g.lineTo(-12*k,16*k);g.closePath();g.fill();g.stroke();g.restore()}}
  if(!left.length){$('#captip').textContent='全部拍好了！按右上角「完成」';return}
  if(near&&!C.busy&&now-C.stable>350)takeShot(best);
  else if(near)capTick()}
async function takeShot(t){C.busy=true;const v=$('#vid'),q=ORI.q.toArray();
  const vw=v.videoWidth,vh=v.videoHeight;if(!vw||!vh){C.busy=false;return}
  const s=Math.min(1,1600/Math.max(vw,vh)),c=document.createElement('canvas');c.width=Math.round(vw*s);c.height=Math.round(vh*s);
  c.getContext('2d').drawImage(v,0,0,c.width,c.height);
  const fl=$('#flash');fl.classList.add('on');requestAnimationFrame(()=>requestAnimationFrame(()=>fl.classList.remove('on')));
  try{navigator.vibrate&&navigator.vibrate(30)}catch(_){}
  t.done=true;
  const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',0.85));
  if(blob){const id=nid();try{await tx('shots','readwrite',st=>st.put(blob,id));C.shots.push({id,q:q.map(x=>+x.toFixed(6)),w:c.width,h:c.height,fovL:C.fovL,r:t.r})}catch(_){t.done=false;$('#captip').textContent='手機空間不足，存不下照片。'}}
  else t.done=false;
  C.busy=false;C.ref=null;capTick()}
async function finishCap(){const shots=C.shots.slice();closeCap();
  if(!shots.length){status('沒有拍到照片。');return}
  const p={id:nid(),name:NEWP.name||`實景 ${PANOS.length+1}`,place:NEWP.place&&IDX[NEWP.place]?NEWP.place:null,at:Date.now(),shots,fovS:1,marks:[]};NEWP={name:'',place:null};PANOS.push(p);await saveList();
  if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
  await showPano(p.id);status(`「${p.name}」拍好了 ${shots.length} 張。上面可以切換不同的實景。`)}
async function cancelCap(){if(C.shots.length&&!confirm(`已經拍了 ${C.shots.length} 張，要放棄嗎？`))return;const ids=C.shots.map(s=>s.id);closeCap();delShots(ids)}

/* ---------- 按鈕 ---------- */
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const p=cur();
  if(b.id==='shoot'||b.dataset.act==='newpano')return openNew();
  if(b.dataset.np){pickNewPlace(b.dataset.np);return}
  if(b.id==='npgo')return goNew();
  if(b.id==='npno'){$('#newp').hidden=true;return}
  if(b.id==='capok')return finishCap();
  if(b.id==='capx')return cancelCap();
  if(b.id==='addmk'){adding=!adding;if(adding&&gyro.on)setGyro(false);renderBtns();return}
  if(b.id==='gyro'){setGyro(!gyro.on);return}
  if(b.id==='delpano'){if(!p||!confirm(`刪除「${p.name}」這個實景和它的標記？\n（收納頁的資料不會受影響）`))return;
    delShots(p.shots.map(s=>s.id));PANOS=PANOS.filter(x=>x.id!==p.id);saveList();showPano(PANOS[0]?PANOS[0].id:null);return}
  if(b.dataset.pano){showPano(b.dataset.pano);return}
  if(b.dataset.mk&&b.classList.contains('mk')){selMk=b.dataset.mk;renderMarks();renderInfo();return}
  if(b.dataset.goto){const k=p&&p.marks.find(x=>x.id===b.dataset.goto);if(k){selMk=k.id;fly(k);renderMarks();light(k.id);renderInfo();stage.scrollIntoView({behavior:'smooth',block:'center'})}return}
  if(b.dataset.node){commitPick(b.dataset.node,'');return}
  if(b.id==='pkok'){const v=$('#pkname').value.trim();if(!v){$('#pkname').focus();return}commitPick(null,v.slice(0,30));return}
  if(b.id==='pkno'){closePick();return}
  const k=p&&p.marks.find(x=>x.id===selMk);
  if(b.dataset.act==='fly'&&k){fly(k);return}
  if(b.dataset.act==='relink'&&k){pendingPt={d:k.d,relink:k.id};openPick();return}
  if(b.dataset.act==='delmk'&&k){if(!confirm(`刪除「${markLabel(k)}」這個標記？`))return;p.marks=p.marks.filter(x=>x.id!==k.id);selMk=null;saveList();renderAll();return}
});
$('#pick').addEventListener('click',e=>{if(e.target.id==='pick')closePick()});
$('#newp').addEventListener('click',e=>{if(e.target.id==='newp')$('#newp').hidden=true});
$('#pplace').addEventListener('change',()=>{const p=cur();if(!p)return;p.place=$('#pplace').value||null;saveList();renderTabs()});
$('#pkq').addEventListener('input',drawPick);
$('#pname').addEventListener('change',()=>{const p=cur();if(!p)return;p.name=$('#pname').value.trim().slice(0,30)||p.name;saveList();renderTabs()});
$('#fovs').addEventListener('input',()=>{const p=cur();if(!p)return;p.fovS=+$('#fovs').value;rescale()});
$('#fovs').addEventListener('change',saveList);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!$('#cap').hidden&&!C.shots.length)closeCap()});

/* ---------- 從收納頁跳過來：找最接近的標記 ---------- */
function isUnder(a,b){let k=a;while(k){if(k===b)return true;k=PAR[k]}return false}
function findMark(id){let best=null;
  PANOS.forEach(p=>p.marks.forEach(k=>{if(!k.node)return;let sc=null;
    if(k.node===id)sc=0;else if(isUnder(id,k.node))sc=1;else if(isUnder(k.node,id))sc=2;
    if(sc!=null&&(!best||sc<best.sc))best={p,k,sc}}));return best}
async function goNode(id){const f=findMark(id);if(!f){status('這個地方還沒在實景上標記。');return}
  if(f.p.id!==curId)await showPano(f.p.id);selMk=f.k.id;hits=new Set([f.k.id]);renderMarks();renderInfo();
  setTimeout(()=>{fly(f.k);light(f.k.id);stage.scrollIntoView({behavior:'smooth',block:'center'})},300)}

/* ---------- 開始 ---------- */
(async()=>{
  try{DB=await openDB();const s=await tx('kv','readonly',st=>st.get('list'));const a=JSON.parse(s||'[]');
    if(Array.isArray(a))PANOS=a.filter(p=>p&&p.id&&Array.isArray(p.shots)).map(p=>({...p,marks:Array.isArray(p.marks)?p.marks:[]}))}
  catch(_){status('這個瀏覽器不能存資料，請用 Chrome 開。')}
  const st=await readMain();SCENES=st&&Array.isArray(st.scenes)?st.scenes:[];indexMain();
  let want=null;try{want=localStorage.getItem('scene-pano-cur')}catch(_){}
  const U0=new URLSearchParams(location.search);if(U0.get('pano'))want=U0.get('pano');
  await showPano(PANOS.some(p=>p.id===want)?want:(PANOS[0]?PANOS[0].id:null));
  const U=new URLSearchParams(location.search),q=U.get('q');if(q){$('#q').value=q;renderResults()}
  const want2=U.get('node');if(want2)goNode(want2);
  if(U.get('new'))openNew();
  if(U.get('pano')||U.get('new'))history.replaceState(null,'',location.pathname);
})();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
