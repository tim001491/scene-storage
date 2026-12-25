{
const $=s=>document.querySelector(s);
const APPV='58';
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let S={scenes:[]};
const okUrl=u=>typeof u==='string'&&(u.startsWith('idb:')||u.startsWith('data:image/'));
const URLS=new Map();const PU=u=>typeof u==='string'&&u.startsWith('idb:')?(URLS.get(u.slice(4))||''):u;
const isData=u=>typeof u==='string'&&u.startsWith('data:image/');
const nm=it=>it&&typeof it==='object'?String(it.name||''):String(it);
const phOf=it=>it&&typeof it==='object'&&okUrl(it.photo)?it.photo:null;
const isDr=n=>n.drawer===true||(n.drawer!==false&&/抽屜|抽屉/.test(n.name));
const MIC='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
const CAM='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';
const HOME='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10"/></svg>';
const C=window.claude;
const SC=1.08,PULL=0.42;
let cur=null,sel=null,edit=false,pend=null,armed=null,hist=[],flash=new Set(),opened=new Set(),animOpen=null,litId=null,lastOut=[];
const snd=(n,d)=>{if(window.FX)window.FX.play(n,d)};
let art=null,artReady=false,timer=0,dirty=false,busy=false,assets=null,canData=true,photoTarget=null,note='';
let dict=null,dTarget=null,dBtn=null,dBase='',listening=false;
let IDX={},PAR={};
function reindex(){IDX={};PAR={};const w=(n,p)=>{IDX[n.id]=n;PAR[n.id]=p;if(!Array.isArray(n.kids))n.kids=[];if(!Array.isArray(n.items))n.items=[];n.kids.forEach(k=>w(k,n.id))};S.scenes.forEach(n=>w(n,null))}
reindex();
const pathTo=id=>{const p=[];let x=id;while(x&&IDX[x]){p.unshift(IDX[x]);x=PAR[x]}return p};
const nid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const r1=v=>Math.round(v*10)/10;
const q$=(s,id)=>document.querySelector(`${s}[data-id="${CSS.escape(id)}"]`);

/* traditional and simplified both match */
const TSP='電电線线機机絲丝鉗钳帶带膠胶紙纸書书筆笔記记讀读計计鑰钥錢钱證证藥药劑剂發发髮发說说櫃柜屜屉層层褲裤襪袜圍围頭头數数據据遙遥燈灯開开關关備备錘锤釘钉繩绳鎖锁鏈链鍊链錶表鐘钟鏡镜濕湿廁厕衛卫簽签創创貼贴醫医療疗體体溫温熱热風风車车駕驾護护帳帐賬帐账帐單单約约銀银盤盘腦脑鍵键標标顯显網网視视頻频攝摄響响適适轉转換换蓋盖鍋锅鏟铲壺壶葉叶鹽盐醬酱麵面餅饼乾干幹干維维鈣钙魚鱼傘伞襯衬內内墊垫簾帘門门積积圖图運运動动夾夹飾饰項项環环妝妆紅红黃黄藍蓝綠绿長长舊旧籃篮側侧邊边後后裡里裏里條条東东買买賣卖務务費费資资報报雜杂誌志曆历歷历儲储納纳鐵铁銅铜鋁铝鋼钢彈弹齒齿輪轮軸轴們们個个這这麼么沒没還还過过時时間间問问題题學学習习課课試试錄录腳脚臉脸膚肤髒脏淨净潔洁衝冲沖冲臺台檯台颱台隻只係系繫系餘余穀谷鬆松鬥斗闆板範范準准製制幾几鈕钮釦扣鬍胡綁绑紮扎傳传輸输碼码號号寫写畫画壓压縮缩廚厨櫥橱樓楼牆墙籠笼寵宠糧粮飼饲貓猫鳥鸟處处貨货幣币紀纪獎奖盃杯冊册臥卧廳厅陽阳鑽钻鋸锯錐锥鑿凿噴喷燙烫縫缝針针鈔钞補补繃绷濾滤霧雾蟲虫滅灭驅驱蠟蜡燭烛種种澆浇擴扩聲声憶忆裝装聯联當当兒儿寶宝嬰婴戲戏鬧闹鑷镊銼锉鋤锄鏽锈鐮镰紗纱綿绵絨绒緞缎縐绉綢绸織织繡绣鈴铃鍾钟壞坏雙双對对張张塊块閥阀龍龙點点錫锡銹锈彎弯閘闸軟软頂顶滾滚槍枪螢萤';const TS={};for(let i=0;i+1<TSP.length;i+=2)TS[TSP[i]]=TSP[i+1];
const norm=s=>{let o='';for(const ch of String(s).toLowerCase())o+=TS[ch]||ch;return o};

$('#app').innerHTML=`<header class="band top"><div class="wrap"><div class="hero"><div class="hero-t"><h1>實景收納</h1><p class="sub">拍下房間的實景，框出櫃子、抽屜。之後打字或用說的，抽屜就會自己拉開給你看。</p></div></div>
<div class="search"><input id="q" type="search" placeholder="找什麼？例如：螺絲" autocomplete="off" enterkeyhint="search"><button id="mic" class="mic" type="button" aria-label="語音輸入">${MIC}</button></div><div id="recent"></div><div id="results"></div></div></header>
<main class="band"><div class="wrap"><nav class="crumb" id="crumb"></nav><section id="main"></section><p id="status" class="status"></p></div></main>
<nav class="fab" id="fab" hidden aria-label="回到上一層或首頁"></nav>
<input type="file" id="file" accept="image/*" hidden><input type="file" id="cam" accept="image/*" capture="environment" hidden><div class="bged" id="bged" hidden><div class="bg-box"><div class="bg-head"><button type="button" class="x" data-bg="cancel" aria-label="取消">✕</button><b>去背 <small>v${APPV}</small></b><button type="button" class="pri use" data-bg="use">✓ 用這張</button></div>
<div class="bg-tools"><button type="button" data-tool="keep" class="on">點要留的</button><button type="button" data-tool="drop">點要去掉的</button><button type="button" data-tool="erase">手指擦掉</button><button type="button" data-tool="restore">手指補回</button></div>
<div class="bg-stage"><canvas id="bgc"></canvas></div><p class="bg-busy" id="bgbusy" hidden><i class="spin"></i><span></span></p><p class="bg-msg" id="bgmsg"></p>
<label class="tol">邊緣收乾淨<input type="range" id="bgedge" min="0" max="6" value="1"></label>
<label class="tol" id="bgbrw" hidden>筆刷大小<input type="range" id="bgbr" min="6" max="60" value="22"></label>
<div class="bg-acts"><button type="button" class="auto" data-bg="auto">✨ 自動去背</button><button type="button" data-bg="undo">↶ 上一步</button><button type="button" data-bg="reset">重來</button><button type="button" data-bg="orig">不去背</button></div></div></div><input type="file" id="rfile" accept="application/json,.json" hidden>
<div class="lb" id="lb" hidden><div class="lb-sc" id="lbsc"><img id="lbimg" alt=""></div><p class="lb-cap" id="lbcap"></p><p class="lb-tip">點照片放大／縮小，放大後可以滑動看</p><button type="button" class="lb-chg" id="lbchg">換一張照片</button><button type="button" class="lb-x" id="lbx" aria-label="關閉">✕</button></div>
<div class="sheet" id="delsheet" hidden><div class="sh-box"><b id="deltt"></b><p class="del-t" id="deltx"></p><button type="button" class="dangerbig" id="delok">刪除</button><button type="button" id="delno">取消</button></div></div>
<div class="sheet" id="mvsheet" hidden><div class="sh-box mv-box" id="mvbox"></div></div>
<div class="sheet" id="sheet" hidden><div class="sh-box"><b>加入照片</b><button type="button" class="pri" data-pick="cam">${CAM}<span>開相機拍照</span></button><button type="button" data-pick="lib"><span>從相簿選一張</span></button><button type="button" data-pick="no">取消</button></div></div>`;

/* ---------- search ---------- */
const terms=()=>norm($('#q').value).split(/[\s,，、]+/).filter(Boolean);
const hit=(txt,t)=>t.length>0&&t.every(w=>norm(txt).includes(w));
function subHit(n,t){return hit(n.name,t)||n.items.some(i=>hit(nm(i),t))||n.kids.some(k=>subHit(k,t))}
function search(t){const out=[];
  const walk=(n,path)=>{const p=path.concat(n);
    n.items.forEach(it=>{if(hit(nm(it),t))out.push({name:nm(it),path:p,ph:phOf(it)})});
    if(hit(n.name,t)&&!n.items.some(it=>hit(nm(it),t)))out.push({name:n.name,path:p,ph:okUrl(n.photo)?n.photo:null});
    n.kids.forEach(k=>walk(k,p))};
  S.scenes.forEach(n=>walk(n,[]));return out}
function renderResults(){
  const t=terms(),R=$('#results');lastOut=t.length?search(t):[];if(!t.length){R.innerHTML='';return}
  R.innerHTML=lastOut.length?lastOut.slice(0,30).map((r,k)=>{const ph=r.ph||[...r.path].reverse().map(n=>okUrl(n.photo)?n.photo:null).find(Boolean);
    return `<button class="res" type="button" data-r="${k}">${ph?`<img src="${esc(PU(ph))}" alt="">`:''}<div class="rt"><b>${esc(r.name)}</b><span>${esc(r.path.map(n=>n.name).join(' › '))}</span></div></button>`}).join('')
    :`<p class="none">沒有找到「${esc($('#q').value.trim())}」。可以換個說法，簡體、繁體都能找。</p>`;
  if(lastOut.length)R.insertAdjacentHTML('afterbegin',`<p class="found">找到 ${lastOut.length} 樣，點一下前往</p>`);
}
const RK='scene-recent';
function getRecent(){try{const a=JSON.parse(localStorage.getItem(RK)||'[]');return Array.isArray(a)?a.filter(x=>typeof x==='string'&&x).slice(0,6):[]}catch(_){return[]}}
function addRecent(q){q=String(q||'').trim();if(!q)return;try{const a=getRecent().filter(x=>x!==q);a.unshift(q);localStorage.setItem(RK,JSON.stringify(a.slice(0,6)))}catch(_){}}
function renderRecent(){const a=$('#q').value.trim()?[]:getRecent();$('#recent').innerHTML=a.length?`<span>最近找過</span>${a.map(x=>`<button type="button" data-rq="${esc(x)}">${esc(x)}</button>`).join('')}`:''}
function goResult(r){
  addRecent($('#q').value);
  const p=r.path;let j=-1;
  /* 先在外面那張照片上，把放東西的框框亮起來＋跳出小視窗；想看裡面再按「進去看」 */
  for(let i=p.length-2;i>=0;i--)if(okUrl(p[i].photo)&&p[i+1].r){j=i;break}
  if(j<0)for(let i=p.length-1;i>=0;i--)if(okUrl(p[i].photo)&&(i===p.length-1||p[i+1].r)){j=i;break}
  if(j<0){const last=p[p.length-1];cur=PAR[last.id]?PAR[last.id]:last.id;sel=PAR[last.id]?last.id:null}
  else if(j===p.length-1){cur=p[j].id;sel=null}
  else{cur=p[j].id;sel=p[j+1].id}
  flash=new Set(p.map(n=>n.id));opened=new Set();
  const k=sel&&IDX[sel];animOpen=k&&k.r&&okUrl(IDX[cur].photo)?sel:null;litId=animOpen;snd('found',.12);
  edit=false;pend=null;armed=null;$('#q').blur();renderAll();
  requestAnimationFrame(()=>{const el=$('#crumb');if(el)el.scrollIntoView({behavior:'smooth',block:'start'})});
}

/* ---------- views ---------- */
function renderCrumb(){const p=cur?pathTo(cur):[];
  $('#crumb').innerHTML=`<button type="button" data-go="">全部地方</button>`+p.map(n=>`<i>›</i><button type="button" data-go="${esc(n.id)}">${esc(n.name)}</button>`).join('')}
const thumb=n=>okUrl(n.photo)?n.photo:null;
const countAll=n=>n.items.length+n.kids.reduce((a,k)=>a+countAll(k),0);
const undoBtn=()=>`<button type="button" data-act="undo" ${hist.length?'':'disabled'}>↶ 復原</button>`;
function renderHome(){const t=terms();
  $('#main').innerHTML=`<div class="bar"><h2>我的地方</h2><div class="tools">${undoBtn()}</div></div><div class="grid">${S.scenes.map(n=>`<button type="button" class="scard ${t.length&&subHit(n,t)?'hit':''}" data-go="${esc(n.id)}"><div class="im" ${thumb(n)?`style="background-image:url('${esc(PU(thumb(n)))}')"`:''}>${thumb(n)?'':'還沒拍照'}</div><b>${esc(n.name)}</b><span>${n.kids.length} 個位置・${countAll(n)} 樣東西</span><em class="lp">長按可刪除</em></button>`).join('')}
  <button type="button" class="scard new" data-act="newscene">＋ 拍一個新地方</button></div>
  <p class="tip">${S.scenes.length?'一個地方拍一張，例如「衣櫃那面牆」「書桌」「床頭櫃」。拍好後在照片上框出每個櫃子、抽屜。':'第一次用？有備份檔的話，按下面「從備份還原」，之前記的東西和照片就會回來。'}</p>
  <div class="go3d pv-home"><b>🧭 360° 房間實景</b><span>${PLIST.length?`已經有 ${PLIST.length} 個實景，不同地方、不同時間可以各拍一個`:'站在房間中間轉一圈拍照，用手指或轉手機看整個房間，在實景上標出箱子'}</span>
    <div class="pv-chips">${PLIST.map(p=>`<a href="pano.html?pano=${encodeURIComponent(p.id)}">${esc(p.name)}<small>${esc(p.when)}</small></a>`).join('')}<a class="pv-new" href="pano.html?new=1">＋ 拍新的實景</a></div></div>
  <div class="panel"><p class="lbl" style="margin-top:0">資料存在這支手機裡，換手機或清除資料前記得先備份。</p><div class="row"><button type="button" data-act="backup">備份到手機</button><button type="button" class="${armed==='restore'?'danger arm':''}" data-act="restore">${armed==='restore'?'再按一次選備份檔（會取代目前資料）':'從備份還原'}</button>${installEvt?'<button type="button" class="pri" data-act="install">安裝到手機桌面</button>':''}</div></div>`}
function renderNode(){
  const n=IDX[cur];if(!n){cur=null;return renderHome()}
  if(sel&&!(IDX[sel]&&PAR[sel]===n.id))sel=null;
  const hasP=okUrl(n.photo);
  $('#main').innerHTML=`<div class="bar"><h2>${esc(n.name)}</h2><div class="tools">${panoFor(sel||cur)?`<a class="pano-go" href="pano.html?node=${encodeURIComponent(sel||cur)}">🧭 實景</a>`:''}${undoBtn()}${hasP?`<button type="button" class="edit ${edit||pend?'on':''}" data-act="edit">${edit||pend?'完成框框':'框框模式'}</button>`:''}</div></div><div id="pz"></div><div id="tz"></div><div id="sz"></div><div id="nz"></div>`;
  renderPhoto();renderPanels();
}
function spotHTML(k,t){const r=k.r;
  const cls=['spot',sel===k.id?'sel':'',(flash.has(k.id)||(t.length&&subHit(k,t)))?'hit':(t.length?'dim':''),opened.has(k.id)?'isopen':''].join(' ');
  return `<button type="button" class="${cls}" data-spot="${esc(k.id)}" style="left:${r.x}%;top:${r.y}%;width:${r.w}%;height:${r.h}%" aria-label="${esc(k.name)}"><span>${esc(k.name)}</span><i class="hd" data-h="1"></i></button>`}

/* ---------- drawers ---------- */
const woodMap=new Map();
const woodKey=(k,p)=>`${p.length}|${p.slice(-32)}|${k.r.x},${k.r.y},${k.r.w},${k.r.h}`;
const shade=(c,f)=>`rgb(${c.map(v=>Math.round(clamp(v*f,0,255))).join(',')})`;
function sampleWood(n,img){
  if(!img.naturalWidth)return;const todo=n.kids.filter(k=>k.r&&isDr(k)&&!woodMap.has(woodKey(k,n.photo)));if(!todo.length)return;
  try{const s=Math.min(1,240/Math.max(img.naturalWidth,img.naturalHeight)),cw=Math.max(1,Math.round(img.naturalWidth*s)),ch=Math.max(1,Math.round(img.naturalHeight*s));
    const c=document.createElement('canvas');c.width=cw;c.height=ch;const g=c.getContext('2d');g.drawImage(img,0,0,cw,ch);
    todo.forEach(k=>{const r=k.r,x=clamp(Math.floor(r.x/100*cw),0,cw-1),y=clamp(Math.floor(r.y/100*ch),0,ch-1),w=clamp(Math.round(r.w/100*cw),1,cw-x),h=clamp(Math.round(r.h/100*ch),1,ch-y);
      const d=g.getImageData(x,y,w,h).data,px=[];for(let i=0;i<d.length;i+=4)px.push([d[i],d[i+1],d[i+2],d[i]*.3+d[i+1]*.59+d[i+2]*.11]);
      px.sort((a,b)=>a[3]-b[3]);const a=Math.floor(px.length*.35),b=Math.max(a+1,Math.floor(px.length*.85)),m=[0,0,0];
      for(let i=a;i<b&&i<px.length;i++){m[0]+=px[i][0];m[1]+=px[i][1];m[2]+=px[i][2]}
      woodMap.set(woodKey(k,n.photo),m.map(v=>v/Math.max(1,Math.min(b,px.length)-a)))});
    todo.forEach(k=>{const wd=woodMap.get(woodKey(k,n.photo)),cv=q$('.cav',k.id),fr=q$('.dfront',k.id);if(cv)cv.style.setProperty('--wf',shade(wd,.9));if(fr)fr.style.setProperty('--wt',shade(wd,1.12))});
  }catch(_){}
}
function drawerParts(k,photo,t){const r=k.r,op=opened.has(k.id),id=esc(k.id),pk=(PULL*r.w/100).toFixed(4);
  const L=(r.x-(SC-1)*r.w/2).toFixed(2),W=(r.w*SC).toFixed(2),ins=(SC-1)/(2*SC)*100;
  const wd=woodMap.get(woodKey(k,photo));
  const bs=`background-size:${(100/r.w*100).toFixed(2)}% ${(100/r.h*100).toFixed(2)}%;background-position:${r.w>=100?0:(r.x/(100-r.w)*100).toFixed(2)}% ${r.h>=100?0:(r.y/(100-r.h)*100).toFixed(2)}%`;
  const show=k.items.slice(0,6),more=k.items.length-show.length;
  const its=show.map(i=>{const p=phOf(i),on=hit(nm(i),t)?' on':'';return p?`<i class="ti${on}" style="background-image:url('${esc(PU(p))}')"></i>`:`<b class="tt${on}">${esc(nm(i))}</b>`}).join('')+(more>0?`<b class="tt">+${more}</b>`:'');
  const inside=okUrl(k.photo)?`<div class="inph" style="background-image:url('${esc(PU(k.photo))}')"></div>`:'';
  return [`<div class="cav ${op?'open':''}" data-id="${id}" style="left:${L}%;top:${r.y}%;width:${W}%;height:calc(${(r.h*SC).toFixed(2)}% + var(--pw) * ${pk});--pull:calc(var(--pw) * ${pk});clip-path:polygon(${ins.toFixed(2)}% 0,${(100-ins).toFixed(2)}% 0,100% 100%,0 100%)${wd?`;--wf:${shade(wd,.9)}`:''}">${inside}<div class="cshade"></div><div class="tin">${its||(inside?'':'<em>空的</em>')}</div></div>`,
    `<div class="dfront ${op?'open':''}" data-id="${id}" style="left:${r.x}%;top:${r.y}%;width:${r.w}%;height:${r.h}%;${bs};--pull:calc(var(--pw) * ${pk})${wd?`;--wt:${shade(wd,1.12)}`:''}"></div>`]}
function popHTML(k,t){const r=k.r,op=opened.has(k.id),id=esc(k.id),cx=clamp(r.x+r.w/2,24,76);
  const its=k.items.map(i=>{const p=phOf(i),on=hit(nm(i),t)?' on':'';return p?`<span class="pi${on}"><i style="background-image:url('${esc(PU(p))}')"></i>${esc(nm(i))}</span>`:`<span class="pt${on}">${esc(nm(i))}</span>`}).join('');
  return `<div class="pop ${op?'open':''}${isDr(k)?'':' nd'} up" data-id="${id}" style="left:${cx.toFixed(2)}%;bottom:${(100-r.y).toFixed(2)}%">
    ${okUrl(k.photo)?`<button type="button" class="pimg" data-go="${id}" style="background-image:url('${esc(PU(k.photo))}')" aria-label="看「${esc(k.name)}」裡面的照片"></button>`:''}
    <div class="pb"><label class="pnm"><span>✎</span><input class="rename" data-n="${id}" value="${esc(k.name)}" placeholder="輸入名稱" aria-label="改名字" enterkeyhint="done"><em>可改名</em><button type="button" class="pnmok" data-pnmok="${id}">✓ 確定</button></label><div class="pis">${its||`<span class="pe">${okUrl(k.photo)?'照片裡的東西還沒寫名字':'還沒記東西'}</span>`}</div>
    <div class="pa"><button type="button" data-act="poped" data-n="${id}">記東西</button><button type="button" data-go="${id}">進去看 →</button></div><button type="button" class="padj" data-act="adjust" data-n="${id}">⤢ 調框框大小／位置</button></div></div>`}
function fitPop(id){const pop=q$('.pop',id),ph=$('#photo'),k=IDX[id];if(!pop||!ph||!k||!k.r)return;
  const H=ph.clientHeight,W=ph.clientWidth;if(!H||!W)return;
  const top=k.r.y/100*H,bot=(k.r.y+k.r.h*SC)/100*H+PULL*k.r.w/100*W;
  const im=pop.querySelector('.pimg');if(im){im.style.display='';im.style.height=''}
  const upS=top-14,dnS=H-bot-14,up=upS>=dnS,space=Math.max(upS,dnS);let h=pop.offsetHeight;
  if(h>space&&im){const nh=im.offsetHeight-(h-space);if(nh>=64)im.style.height=nh+'px';else im.style.display='none';h=pop.offsetHeight}
  const pw=pop.offsetWidth,cx=(k.r.x+k.r.w/2)/100*W;pop.style.left=Math.max(pw/2+6,Math.min(W-pw/2-6,cx))+'px';
  pop.classList.toggle('up',up);pop.classList.toggle('dn',!up);
  if(up){pop.style.top='';pop.style.bottom=(H-top+10)+'px'}else{pop.style.bottom='';pop.style.top=Math.max(4,Math.min(bot+10,H-h-4))+'px'}}
function setDrawerDom(id,open){['.cav','.dfront','.pop'].forEach(s=>{const el=q$(s,id);if(el)el.classList.toggle('open',open)});
  const sp=document.querySelector(`.spot[data-spot="${CSS.escape(id)}"]`),k=IDX[id];if(sp)sp.classList.toggle(k&&!isDr(k)?'popon':'isopen',open);
  const ph=$('#photo');if(ph)ph.classList.toggle('dopen',opened.size>0)}
function openDrawer(id){if(litId!==id)unlit();if(!opened.has(id)&&IDX[id]&&isDr(IDX[id]))snd('open');[...opened].forEach(x=>{if(x!==id){opened.delete(x);setDrawerDom(x,false)}});opened.add(id);fitPop(id);setDrawerDom(id,true)}
/* 找到東西：周圍變暗、那一格發光，關掉小視窗就恢復 */
function unlit(){litId=null;const l=$('#lit');if(l)l.classList.add('off')}
const litHTML=k=>`<div class="lit" id="lit"><i style="left:${k.r.x}%;top:${k.r.y}%;width:${k.r.w}%;height:${k.r.h}%"></i></div>`;
function closeDrawers(){unlit();if([...opened].some(x=>IDX[x]&&isDr(IDX[x])))snd('close');[...opened].forEach(x=>{opened.delete(x);setDrawerDom(x,false)})}
function toggleDrawer(id){if(opened.has(id))closeDrawers();else openDrawer(id);sel=id;markSel();renderPanels()}
function markSel(){document.querySelectorAll('.spot').forEach(s=>s.classList.toggle('sel',s.dataset.spot===sel))}

/* ---------- photo ---------- */
const photoRO=new ResizeObserver(es=>{for(const e of es)setPW(e.target);opened.forEach(fitPop)});
function setPW(el){const w=el.clientWidth;if(w)el.style.setProperty('--pw',w+'px')}
function renderPhoto(){
  const n=IDX[cur],pz=$('#pz');if(!n||!pz)return;const t=terms();
  if(!okUrl(n.photo)&&PAR[n.id]){pz.innerHTML='';return}
  if(!okUrl(n.photo)){pz.innerHTML=`<div class="nophoto"><b>這裡還沒有照片</b><span>拍一張照片，就能在上面框出櫃子、抽屜的位置。</span><button type="button" class="pri" data-act="photo" data-pt="node" data-n="${esc(n.id)}">拍照片</button></div>`;return}
  const ed=edit||!!pend,framed=n.kids.filter(x=>x.r);
  const drs=ed?[]:framed.filter(isDr).sort((a,b)=>a.r.y-b.r.y);
  const pops=ed?[]:framed;
  [...opened].forEach(x=>{if(!pops.some(k=>k.id===x))opened.delete(x)});
  const parts=drs.map(k=>drawerParts(k,n.photo,t));
  pz.innerHTML=`<div class="photo ${ed?'editing':''} ${opened.size?'dopen':''}" id="photo" style="--img:url('${esc(PU(n.photo))}')"><img id="pimg" src="${esc(PU(n.photo))}" alt="${esc(n.name)}">${litId&&!ed&&litId===sel&&framed.some(k=>k.id===litId)?litHTML(IDX[litId]):''}<div class="dl">${parts.map(p=>p[0]).join('')}${parts.map(p=>p[1]).join('')}</div><div class="ov" id="ov">${framed.map(x=>spotHTML(x,t)).join('')}</div><div class="pl">${pops.map(k=>popHTML(k,t)).join('')}</div></div>`;
  const ph=$('#photo'),img=$('#pimg');photoRO.disconnect();photoRO.observe(ph);setPW(ph);
  const done=()=>{setPW(ph);sampleWood(n,img);opened.forEach(fitPop)};if(img.complete&&img.naturalWidth)done();else img.addEventListener('load',done,{once:true});
  bindPhoto();
  if(animOpen&&pops.some(k=>k.id===animOpen)){const id=animOpen;animOpen=null;setTimeout(()=>{openDrawer(id);renderPanels()},380)}else animOpen=null;
}
let eLpT=0;
function askDelBox(id){const k=IDX[id];if(!k)return;const name=k.name||'這個框';lpId=null;
  delCb=()=>{const p=PAR[id];if(!IDX[id])return;if(cur===id)cur=p||null;if(sel===id)sel=null;opened.delete(id);
    mut(()=>{if(p)IDX[p].kids=IDX[p].kids.filter(x=>x.id!==id);else S.scenes=S.scenes.filter(x=>x.id!==id)});note=`已刪除「${name}」。刪錯了可以按「↶ 復原」。`;setStatus()};
  $('#deltt').textContent=`刪除「${name}」這個框？`;
  $('#deltx').textContent=`裡面記的 ${countAll(k)} 樣東西也會一起刪掉。刪錯了可以按「↶ 復原」救回來。`;$('#delsheet').hidden=false}
function bindPhoto(){
  const ov=$('#ov');if(!ov)return;let st=null;
  ov.addEventListener('click',e=>{if(edit||pend)return;
    if(opened.size){e.stopPropagation();closeDrawers();renderPanels();return}
    if(!e.target.closest('.spot')&&sel){sel=null;markSel();renderPanels()}});
  const pc=e=>{const r=ov.getBoundingClientRect();return[clamp((e.clientX-r.left)/r.width*100,0,100),clamp((e.clientY-r.top)/r.height*100,0,100)]};
  ov.addEventListener('pointerdown',e=>{
    if(!(edit||pend))return;e.preventDefault();const[x,y]=pc(e),sp=e.target.closest('.spot');
    try{ov.setPointerCapture(e.pointerId)}catch(_){}
    if(sp&&!pend){const k=IDX[sp.dataset.spot];if(!k)return;sel=k.id;markSel();
      st={mode:e.target.dataset.h?'size':'move',k,el:sp,x0:x,y0:y,r0:{...k.r},snap:JSON.stringify(S),cx:e.clientX,cy:e.clientY};
      /* 長按框框（不動）→ 問要不要刪除 */
      clearTimeout(eLpT);const me=st;eLpT=setTimeout(()=>{if(st!==me)return;st=null;Object.assign(k.r,me.r0);
        Object.assign(sp.style,{left:k.r.x+'%',top:k.r.y+'%',width:k.r.w+'%',height:k.r.h+'%'});
        try{navigator.vibrate&&navigator.vibrate(30)}catch(_){}askDelBox(k.id)},650);return}
    /* 已經選了一個框：在照片任何地方拖，都是移動這個框（不用點很準，也不會誤畫新框） */
    if(!pend&&sel&&IDX[sel]&&IDX[sel].r){const k=IDX[sel],el=document.querySelector(`.spot[data-spot="${CSS.escape(k.id)}"]`);
      if(el){st={mode:'move',free:true,k,el,x0:x,y0:y,r0:{...k.r},snap:JSON.stringify(S)};return}}
    const d=document.createElement('div');d.className='draw';ov.appendChild(d);st={mode:'draw',x0:x,y0:y,el:d};
  });
  ov.addEventListener('pointermove',e=>{if(!st)return;if(st.cx!==undefined&&Math.hypot(e.clientX-st.cx,e.clientY-st.cy)>10)clearTimeout(eLpT);const[x,y]=pc(e);
    if(st.mode==='draw'){const r={x:Math.min(x,st.x0),y:Math.min(y,st.y0),w:Math.abs(x-st.x0),h:Math.abs(y-st.y0)};st.r=r;Object.assign(st.el.style,{left:r.x+'%',top:r.y+'%',width:r.w+'%',height:r.h+'%'});return}
    const r=st.k.r,dx=x-st.x0,dy=y-st.y0;
    if(st.mode==='move'){r.x=r1(clamp(st.r0.x+dx,0,100-r.w));r.y=r1(clamp(st.r0.y+dy,0,100-r.h))}else{r.w=r1(clamp(st.r0.w+dx,2,100-r.x));r.h=r1(clamp(st.r0.h+dy,2,100-r.y))}
    st.moved=true;Object.assign(st.el.style,{left:r.x+'%',top:r.y+'%',width:r.w+'%',height:r.h+'%'});
  });
  const end=()=>{clearTimeout(eLpT);if(!st)return;const s0=st;st=null;
    if(s0.mode==='draw'){s0.el.remove();const r=s0.r,ob=ov.getBoundingClientRect();
      /* 太小的框（手指點一下、想拖框卻沒點準）不算，不會多跑出一個細細的新框 */
      if(!r||r.w/100*ob.width<12||r.h/100*ob.height<12){if(r&&sel){sel=null;renderAll()}return}const rr={x:r1(r.x),y:r1(r.y),w:r1(r.w),h:r1(r.h)};
      if(pend&&IDX[pend]){const id=pend;pend=null;edit=true;sel=id;mut(()=>{IDX[id].r=rr});focusName(id);return}
      const id=nid();sel=id;mut(()=>{IDX[cur].kids.push({id,name:'新位置',r:rr,items:[],kids:[]})});focusName(id);return}
    if(s0.moved){hist.push(s0.snap);if(hist.length>30)hist.shift();renderAll();queueSave()}
    else if(s0.free){sel=null;renderAll()}else{renderPanels()}};
  ov.addEventListener('pointerup',end);ov.addEventListener('pointercancel',end);
  /* 一般模式：長按框框 → 直接拖到新位置 */
  let lp=null,lpTm=0,eatClick=false;
  const lpClear=()=>{clearTimeout(lpTm);lp=null};
  ov.addEventListener('pointerdown',e=>{if(edit||pend||opened.size)return;const sp=e.target.closest('.spot');if(!sp)return;
    const k=IDX[sp.dataset.spot];if(!k||!k.r)return;const[x,y]=pc(e);
    lp={k,el:sp,id:e.pointerId,cx:e.clientX,cy:e.clientY,x0:x,y0:y,r0:{...k.r},on:false};
    lpTm=setTimeout(()=>{if(!lp)return;lp.on=true;lp.snap=JSON.stringify(S);
      try{ov.setPointerCapture(lp.id)}catch(_){}sp.classList.add('lift');$('#photo').classList.add('lifting');
      try{navigator.vibrate&&navigator.vibrate(25)}catch(_){}},420)});
  ov.addEventListener('pointermove',e=>{if(!lp||e.pointerId!==lp.id)return;
    if(!lp.on){if(Math.hypot(e.clientX-lp.cx,e.clientY-lp.cy)>10)lpClear();return}
    e.preventDefault();if(Math.hypot(e.clientX-lp.cx,e.clientY-lp.cy)>12)lp.far=true;const[x,y]=pc(e),r=lp.k.r;
    r.x=r1(clamp(lp.r0.x+x-lp.x0,0,100-r.w));r.y=r1(clamp(lp.r0.y+y-lp.y0,0,100-r.h));lp.moved=true;
    Object.assign(lp.el.style,{left:r.x+'%',top:r.y+'%'})});
  const lpEnd=()=>{if(!lp)return;const s0=lp;lpClear();if(!s0.on)return;eatClick=true;setTimeout(()=>eatClick=false,400);
    s0.el.classList.remove('lift');const ph=$('#photo');if(ph)ph.classList.remove('lifting');
    /* 長按後沒拖動就放開 → 問要不要刪除這個框 */
    if(!s0.far){const r=s0.k.r;Object.assign(r,s0.r0);Object.assign(s0.el.style,{left:r.x+'%',top:r.y+'%'});askDelBox(s0.k.id);return}
    if(s0.moved){hist.push(s0.snap);if(hist.length>30)hist.shift();sel=s0.k.id;note=`已把「${s0.k.name}」移到新位置。放錯可以按「↶ 復原」。`;renderAll();queueSave()}};
  ov.addEventListener('pointerup',lpEnd);ov.addEventListener('pointercancel',lpEnd);
  ov.addEventListener('touchmove',e=>{if(lp&&lp.on)e.preventDefault()},{passive:false});
  ov.addEventListener('contextmenu',e=>{if(e.target.closest('.spot'))e.preventDefault()});
  ov.addEventListener('click',e=>{if(eatClick){eatClick=false;e.stopPropagation();e.preventDefault()}},true);
}
function focusName(id){requestAnimationFrame(()=>{const el=document.querySelector(`.rename[data-n="${CSS.escape(id)}"]`);if(el){el.focus();el.select()}})}

let COL=new Set();try{COL=new Set(JSON.parse(localStorage.getItem('scene-fold')||'[]'))}catch(_){}
const folded=(n,t)=>COL.has(n.id)&&!(t.length&&n.items.some(it=>hit(nm(it),t)));
const foldHead=(n,t,lbl)=>`<div class="ilist ${folded(n,t)?'col':''}"><div class="ihead"><p class="lbl">${lbl}${n.items.length?`（${n.items.length} 樣）`:''}</p><button type="button" class="fold" data-act="fold" data-n="${esc(n.id)}"><span class="f-c">收起 ▲</span><span class="f-o">展開 ▼</span></button></div>`;
/* ---------- panels ---------- */
function chipsHTML(n,t){const id=esc(n.id);
  return n.items.length?n.items.map((it,i)=>{const name=nm(it),on=hit(name,t)?'on':'',ph=phOf(it);
    if(ph)return `<div class="pcard ${on}" data-nm="${esc(name)}"><img src="${esc(PU(ph))}" alt="${esc(name)}" class="zim" data-cap="${esc(name)}" data-n="${id}" data-i="${i}"><input class="iname" data-n="${id}" data-i="${i}" value="${esc(name)}" placeholder="輸入名稱" aria-label="名稱"><button type="button" class="px" data-act="delitem" data-n="${id}" data-i="${i}" aria-label="移除 ${esc(name)}">×</button><button type="button" class="mvb" data-act="moveitem" data-n="${id}" data-i="${i}">搬到…</button></div>`;
    return `<span class="chip ${on}" data-nm="${esc(name)}">${esc(name)}${(assets||canData)?`<button type="button" class="cam" data-act="photo" data-pt="item" data-n="${id}" data-i="${i}" aria-label="幫 ${esc(name)} 拍照">${CAM}</button>`:''}<button type="button" class="mvc" data-act="moveitem" data-n="${id}" data-i="${i}" aria-label="把 ${esc(name)} 搬到別的地方">搬</button><button type="button" data-act="delitem" data-n="${id}" data-i="${i}" aria-label="移除 ${esc(name)}">×</button></span>`}).join('')
    :'<span class="empty">還沒有東西，可以在下面輸入或拍照加入。</span>'}
const addForm=n=>`<form class="additem" data-n="${esc(n.id)}"><input placeholder="加東西，逗號可一次加多個" aria-label="加東西" enterkeyhint="done"><button type="submit">加入</button>${(assets||canData)?`<button type="button" class="camb" data-act="photo" data-pt="newitem" data-n="${esc(n.id)}" aria-label="拍照加入">${CAM}</button>`:''}<button type="button" class="mic sm" data-act="mic" aria-label="語音加入">${MIC}</button></form>`;
function kidsHTML(n,t){return n.kids.length?`<div class="kids">${n.kids.map(k=>{const th=thumb(k);
  return `<button type="button" class="kid ${t.length&&subHit(k,t)?'hit':''}" data-sel="${esc(k.id)}">${th?`<img src="${esc(PU(th))}" alt="">`:'<i class="ni"></i>'}<b>${esc(k.name)}</b><em>${k.r?'':(okUrl(n.photo)?'<span class="nf">還沒框</span>・':'')}${countAll(k)} 樣</em></button>`}).join('')}</div>`:''}
function nudgeHTML(k){const id=esc(k.id);return `<div class="nudge"><div class="nm"><input class="rename" data-n="${id}" value="${esc(k.name)}" aria-label="這個框的名稱"><button type="button" class="nmok" data-nmok="1">✓ 確定</button></div><p class="tip">選到這個框後，<b>在照片任何地方用手指拖</b>都會移動它，不用點很準；拉右下角白點改大小。想準一點就用下面刻度或打數字。點一下照片空白處＝取消選取。</p>
  <div class="sz">${[['x','左右'],['y','上下'],['w','寬'],['h','高']].map(([key,lb])=>`<label class="szr"><span>${lb}</span><input type="range" min="0" max="100" step="0.5" value="${k.r[key]}" data-szr="${key}" aria-label="${lb}"><input type="number" inputmode="decimal" min="0" max="100" step="0.5" value="${k.r[key]}" data-szn="${key}" aria-label="${lb}數字"></label>`).join('')}</div>
  <div class="ng"><span>位置</span><button type="button" data-nudge="x,-0.5" aria-label="往左">←</button><button type="button" data-nudge="x,0.5" aria-label="往右">→</button><button type="button" data-nudge="y,-0.5" aria-label="往上">↑</button><button type="button" data-nudge="y,0.5" aria-label="往下">↓</button>
  <span>大小</span><button type="button" data-nudge="w,-0.5">窄</button><button type="button" data-nudge="w,0.5">寬</button><button type="button" data-nudge="h,-0.5">矮</button><button type="button" data-nudge="h,0.5">高</button></div>
  <div class="row"><button type="button" data-act="newbox">＋ 畫新框</button><button type="button" data-act="dup" data-dir="auto">⧉ 複製一樣大小的框</button><button type="button" class="${armed===k.id?'danger arm':'danger'}" data-act="del" data-n="${id}">${armed===k.id?'確定刪除':'刪除這個框'}</button></div><div class="row"><button type="button" class="pri done" data-act="back">✓ 完成，回上一頁</button></div></div>`}
function spotPanel(k,parent,t){const id=esc(k.id),dr=k.r&&isDr(k),hasPP=okUrl(parent.photo);
  const fr=k.r?'':(hasPP?`<button type="button" class="pri" data-act="frame" data-n="${id}">在照片上框出位置</button>`:'');
  return `<div class="panel focus" id="spotpanel"><div class="nm"><input class="rename" data-n="${id}" value="${esc(k.name)}" aria-label="名稱"><button type="button" class="nmok" data-nmok="1">✓ 確定</button></div>
  ${dr?`<div class="row"><button type="button" class="pri" data-act="pull" data-n="${id}">${opened.has(k.id)?'推回抽屜':'拉開抽屜'}</button><button type="button" data-act="photo" data-pt="node" data-n="${id}">${okUrl(k.photo)?'換抽屜裡面的照片':'拍抽屜裡面'}</button></div>`:''}
  <div class="row"><button type="button" class="${dr?'':'pri'}" data-go="${id}">${okUrl(k.photo)?'點進去看近照 →':'點進去（可拍近照、框格子）→'}</button>${fr}${k.r&&hasPP?`<button type="button" data-act="frame" data-n="${id}">重新框</button><button type="button" data-act="adjust" data-n="${id}">調大小</button><button type="button" data-act="dup" data-dir="auto" data-src="${id}">複製框</button>`:''}</div>
  ${foldHead(k,t,'裡面放的東西')}<div class="ibody">${k.items.length>=3?`<div class="addtop">${addForm(k)}</div>`:''}${k.items.length>=3?`<div class="lfind"><input type="search" placeholder="🔍 在這個清單裡找（共 ${k.items.length} 樣）" aria-label="在這個清單裡找" enterkeyhint="search"><span class="lf-n"></span></div>`:''}<div class="chips">${chipsHTML(k,t)}</div>${addForm(k)}</div></div>
  ${k.kids.length?`<p class="lbl">裡面的位置（抽屜、格子）</p>${kidsHTML(k,t)}`:''}
  <div class="row">${k.r?`<button type="button" data-act="drtoggle" data-n="${id}">${isDr(k)?'不是抽屜（不用拉開）':'這是抽屜（點了會拉開）'}</button>`:''}<button type="button" class="${armed===k.id?'danger arm':'danger'}" data-act="del" data-n="${id}">${armed===k.id?'確定刪除（裡面的也會刪）':'刪除這個位置'}</button></div></div>`}
function nodePanel(n,t){const id=esc(n.id),hasP=okUrl(n.photo);
  return `<div class="panel"><div class="nm"><input class="rename" data-n="${id}" value="${esc(n.name)}" aria-label="這個地方的名稱"><button type="button" class="nmok" data-nmok="1">✓ 確定</button></div>
  ${hasP?`<div class="row"><button type="button" data-act="photo" data-pt="node" data-n="${id}">換照片</button></div>`:''}
  ${PAR[n.id]&&!n.kids.length?'':`<div class="ilist ${COL.has('k:'+n.id)&&!(t.length&&n.kids.some(c=>subHit(c,t)))?'col':''}"><div class="ihead"><p class="lbl">這裡的位置${n.kids.length?`（${n.kids.length} 個）`:''}</p><button type="button" class="fold" data-act="fold" data-n="k:${id}"><span class="f-c">收起 ▲</span><span class="f-o">展開 ▼</span></button></div><div class="ibody">${kidsHTML(n,t)||'<span class="empty">還沒有位置</span>'}
  <div class="row"><button type="button" data-act="addkid" data-n="${id}">＋ 新增位置</button></div></div></div>`}
  ${!PAR[n.id]&&!n.items.length?'':`${foldHead(n,t,PAR[n.id]&&isDr(n)?'這個抽屜裡的東西':'直接放在這裡的東西')}<div class="ibody">${n.items.length>=3?`<div class="addtop">${addForm(n)}</div>`:''}${n.items.length>=3?`<div class="lfind"><input type="search" placeholder="🔍 在這個清單裡找（共 ${n.items.length} 樣）" aria-label="在這個清單裡找" enterkeyhint="search"><span class="lf-n"></span></div>`:''}<div class="chips">${chipsHTML(n,t)}</div>${addForm(n)}</div></div>`}
  <div class="row"><button type="button" class="${armed===n.id?'danger arm':'danger'}" data-act="del" data-n="${id}">${armed===n.id?'確定刪除（裡面的也會刪）':(PAR[n.id]?'刪除這個位置':'刪除這個地方')}</button></div></div>`}
function renderPanels(){
  const n=IDX[cur],tz=$('#tz');if(!n||!tz)return;const t=terms(),hasP=okUrl(n.photo),k=sel&&IDX[sel]&&PAR[sel]===n.id?IDX[sel]:null;
  let tip='';
  if(pend)tip=`<p class="tip go">用手指在照片上拉一個框，框出「${esc(IDX[pend]?IDX[pend].name:'')}」的位置。</p>`;
  else if(edit)tip=k&&k.r?nudgeHTML(k):'<p class="tip go">框框模式：用手指在照片上拉一個框，就會新增一個位置。點一下已經有的框選起來，之後在照片任何地方拖都會移動它；長按框框可以刪除。</p>';
  else if(hasP)tip=n.kids.some(x=>x.r&&isDr(x))?'<p class="tip">點抽屜，它就會拉出來給你看；點照片任何地方推回去。其他框點一下會跳出小視窗，按「進去看」看近照。東西搬了位置？長按框框就能直接拖過去；長按後不動直接放開，可以刪除框框。</p>':(n.kids.some(x=>x.r)?'<p class="tip">點框框會跳出小視窗看裡面放什麼，按「進去看」就能看近照。東西搬了位置？長按框框就能直接拖過去；長按後不動直接放開，可以刪除框框。</p>':(PAR[n.id]&&isDr(n)?`<p class="tip">這是「${esc(n.name)}」裡面的照片。在下面記下裡面有什麼（也可以按相機拍照加入）；裡面有小盒子的話，按右上角「框框模式」框出來。</p>`:'<p class="tip">按右上角「框框模式」，在照片上框出櫃子、抽屜。</p>'));
  tz.innerHTML=tip;$('#sz').innerHTML=k&&!(edit&&k.r)?spotPanel(k,n,t):'';$('#nz').innerHTML=edit||pend?'':nodePanel(n,t);
}
function renderFab(){const f=$('#fab');if(!cur){f.hidden=true;f.innerHTML='';document.body.classList.remove('has-fab');return}
  const p=PAR[cur]&&IDX[PAR[cur]];
  f.innerHTML=`<button type="button" class="back" data-act="back" aria-label="回到上一頁"><span aria-hidden="true">←</span><span class="bn">上一頁</span></button><button type="button" class="home" data-act="home">${HOME}<span>首頁</span></button>`;
  f.hidden=false;document.body.classList.add('has-fab')}
function goBack(){const ae=document.activeElement;if(ae&&ae.blur)ae.blur();
  if(sel){sel=null;edit=false;pend=null;armed=null;flash=new Set();opened=new Set();renderAll();const c=$('#crumb');window.scrollTo({top:c?Math.max(0,c.getBoundingClientRect().top+scrollY-8):0,behavior:'smooth'});return}
  if(edit||pend){edit=false;pend=null;armed=null;opened=new Set();renderAll();return}
  if(!cur)return;
  const from=cur,p=PAR[cur]||null;cur=p;sel=p&&IDX[from]&&IDX[from].r?from:null;edit=false;pend=null;armed=null;flash=new Set();opened=new Set();renderAll();
  const c=$('#crumb');if(c)window.scrollTo({top:Math.max(0,c.getBoundingClientRect().top+scrollY-8),behavior:'smooth'})}
/* 手機的「返回」手勢／返回鍵：在 App 裡面時先回上一頁，不會直接跳出 */
let guard=false;
function syncGuard(){if((cur||sel||edit||pend)&&!guard){try{history.pushState({ss:1},'');guard=true}catch(_){}}}
window.addEventListener('popstate',()=>{guard=false;
  const open=[...document.querySelectorAll('.sheet,.bged,#lb')].find(x=>!x.hidden);
  if(open){if(open.id==='lb'&&typeof lbClose==='function')lbClose();else{const no=open.querySelector('[data-pick="no"],#delno,[data-bg="cancel"],.mv-x,[data-mv="x"]');if(no)no.click();else open.hidden=true}syncGuard();return}
  if(cur||sel||edit||pend){goBack();syncGuard()}});
let lastCur;
function renderAll(){reindex();renderRecent();renderResults();renderCrumb();cur?renderNode():renderHome();renderFab();setStatus();syncGuard();
  if(lastCur!==undefined&&lastCur!==cur){const m=$('#main');m.classList.remove('vin');void m.offsetWidth;m.classList.add('vin')}lastCur=cur}
/* ---------- tap ripple on buttons ---------- */
document.addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(!b||b.disabled||b.closest('#photo')||b.classList.contains('spot'))return;
  const r=b.getBoundingClientRect(),d=Math.max(r.width,r.height)*2.2,sp=document.createElement('span');sp.className='rpl';
  sp.style.cssText=`width:${d}px;height:${d}px;left:${e.clientX-r.left-d/2}px;top:${e.clientY-r.top-d/2}px`;b.classList.add('rph');b.appendChild(sp);setTimeout(()=>sp.remove(),600)},{passive:true});

/* ---------- edits ---------- */
function mut(fn){hist.push(JSON.stringify(S));if(hist.length>30)hist.shift();fn();armed=null;note='';renderAll();queueSave()}
function nextName(name,sibs){const used=new Set(sibs.map(s=>s.name));const m=name.match(/^(.*?)(\d+)(\D*)$/);let c;
  if(m){let i=+m[2];do{i++;c=m[1]+i+m[3]}while(used.has(c))}
  else if(name.includes('上')&&!used.has(name.replace('上','下')))c=name.replace('上','下');
  else{let i=2;do{c=name+' '+i;i++}while(used.has(c))}
  return c}
function shrink(file,max,q){return new Promise((res,rej)=>{const img=new Image(),u=URL.createObjectURL(file);
  img.onload=()=>{const k=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
    c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>b?res({b,c}):rej(new Error('blob')),'image/jpeg',q)};
  img.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('img'))};img.src=u})}
function openSheet(){$('#sheet').hidden=false}
document.addEventListener('click',e=>{const b=e.target.closest('[data-pick]');if(!b&&e.target.id!=='sheet')return;
  e.stopPropagation();$('#sheet').hidden=true;const k=b?b.dataset.pick:'no';
  if(k==='cam')$('#cam').click();else if(k==='lib')$('#file').click();else photoTarget=null},true);
async function onPicked(e){
  const f=e.target.files&&e.target.files[0];e.target.value='';const tg=photoTarget;photoTarget=null;if(!f||!tg)return;
  note='照片處理中…';setStatus();
  try{let url;const big=tg.pt==='node';
    {const{b}=await shrink(f,big?1800:1200,0.85);let ob=b;url=await putPhoto(ob)}
    if(!okUrl(url))throw new Error('url');reindex();const n=IDX[tg.n];if(!n)return;let fk=null;note='';
    if(tg.pt==='node')mut(()=>{n.photo=url});
    else if(tg.pt==='newitem'){mut(()=>{n.items.push({name:tg.name,photo:url})});fk=n.items.length-1;if(tg.form)tg.form.querySelector('input').value=''}
    else if(tg.pt==='item'){const i=+tg.i;mut(()=>{n.items[i]={name:nm(n.items[i]),photo:url}});fk=i}
    if(fk!==null)requestAnimationFrame(()=>{const el=document.querySelector(`.iname[data-n="${CSS.escape(tg.n)}"][data-i="${fk}"]`);if(el){el.scrollIntoView({block:'center'});if(!el.value)el.focus()}});
  }catch(err){note='照片上傳失敗，請再試一次。';setStatus()}
}
$('#file').addEventListener('change',onPicked);$('#cam').addEventListener('change',onPicked);

document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const ds=b.dataset;
  if(b.id==='mic')return micClick(b,$('#q'),false);
  if(ds.rq!==undefined){$('#q').value=ds.rq;onSearch();return}
  if(b.classList.contains('res')){const r=lastOut[+ds.r];if(r)goResult(r);return}
  if(ds.go!==undefined){cur=ds.go||null;sel=null;edit=false;pend=null;armed=null;flash=new Set();opened=new Set();renderAll();const c=$('#crumb');if(c)window.scrollTo({top:Math.max(0,c.getBoundingClientRect().top+scrollY-8),behavior:'smooth'});return}
  if(ds.spot){if(edit||pend)return;const id=ds.spot,k=IDX[id];if(!k)return;
    toggleDrawer(id);return}
  if(ds.sel){if(!IDX[ds.sel])return;sel=ds.sel;armed=null;renderAll();requestAnimationFrame(()=>{const p=$('#spotpanel');if(p)p.scrollIntoView({behavior:'smooth',block:'center'})});return}
  if(ds.nudge){const k=IDX[sel];if(!k||!k.r)return;const[key,dv]=ds.nudge.split(','),d=+dv;
    mut(()=>{const r=k.r;if(key==='x')r.x=r1(clamp(r.x+d,0,100-r.w));else if(key==='y')r.y=r1(clamp(r.y+d,0,100-r.h));else if(key==='w')r.w=r1(clamp(r.w+d,2,100-r.x));else r.h=r1(clamp(r.h+d,2,100-r.y))});return}
  const a=ds.act;if(!a)return;
  if(a==='moveitem')return openMove(ds.n,+ds.i);
  if(a==='fold'){const id=ds.n,w=b.closest('.ilist');COL.has(id)?COL.delete(id):COL.add(id);try{localStorage.setItem('scene-fold',JSON.stringify([...COL]))}catch(_){}if(w)w.classList.toggle('col',COL.has(id));return}
  if(a==='mic')return micClick(b,b.closest('form').querySelector('input'),true);
  if(a==='bgitem'){const n=IDX[ds.n],it=n&&n.items[+ds.i];const u=it&&it.photo;if(!u||!u.startsWith('idb:'))return;
    phGet(u.slice(4)).then(b=>b&&bgEdit(b)).then(async nb=>{if(!nb)return;const url=await putPhoto(nb);mut(()=>{it.photo=url})});return}
  if(a==='backup'){makeBackup();return}
  if(a==='restore'){if(S.scenes.length&&armed!=='restore'){armed='restore';renderHome();return}armed=null;renderHome();$('#rfile').click();return}
  if(a==='install'){if(installEvt){installEvt.prompt();installEvt.userChoice.finally(()=>{installEvt=null;if(!cur)renderHome()})}return}
  if(a==='home'){cur=null;sel=null;edit=false;pend=null;armed=null;flash=new Set();opened=new Set();renderAll();window.scrollTo({top:0,behavior:'smooth'});return}
  if(a==='back'){goBack();return}
  if(a==='undo'){if(!hist.length)return;S=JSON.parse(hist.pop());reindex();if(cur&&!IDX[cur])cur=null;if(sel&&!IDX[sel])sel=null;if(pend&&!IDX[pend])pend=null;
    opened=new Set([...opened].filter(x=>IDX[x]));armed=null;note='已復原上一步。';renderAll();queueSave();return}
  if(a==='newscene'){const id=nid();mut(()=>{S.scenes.push({id,name:'新地方',items:[],kids:[]})});cur=id;sel=null;renderAll();photoTarget={pt:'node',n:id};openSheet();return}
  if(a==='photo'){const f=b.closest('form');photoTarget={pt:ds.pt,n:ds.n,i:ds.i,name:f?f.querySelector('input').value.trim():'',form:f};openSheet();return}
  if(a==='edit'){if(edit||pend){edit=false;pend=null}else{edit=true;sel=null}opened=new Set();renderAll();return}
  if(a==='pull'){toggleDrawer(ds.n);const p=$('#photo');if(p)p.scrollIntoView({behavior:'smooth',block:'nearest'});return}
  if(a==='poped'){sel=ds.n;markSel();renderPanels();requestAnimationFrame(()=>{const f=document.querySelector(`#spotpanel .additem[data-n="${CSS.escape(ds.n)}"] input`);if(f){f.scrollIntoView({behavior:'smooth',block:'center'});f.focus()}});return}
  if(a==='drtoggle'){const k=IDX[ds.n];if(!k)return;const v=!isDr(k);if(!v)opened.delete(k.id);mut(()=>{k.drawer=v});return}
  if(a==='newbox'){sel=null;edit=true;pend=null;renderAll();note='在照片上用手指拉一個框，就會新增一個位置。';setStatus();const p=$('#photo');if(p)p.scrollIntoView({behavior:'smooth',block:'nearest'});return}
  if(a==='adjust'){if(!IDX[ds.n])return;edit=true;pend=null;sel=ds.n;opened=new Set();renderAll();requestAnimationFrame(()=>{const p=document.querySelector('.nudge .sz');if(p)p.scrollIntoView({behavior:'smooth',block:'center'})});return}
  if(a==='frame'){pend=ds.n;sel=ds.n;edit=false;opened=new Set();renderAll();const p=$('#photo');if(p)p.scrollIntoView({behavior:'smooth',block:'nearest'});return}
  if(a==='addkid'){const n=IDX[ds.n];if(!n)return;if(okUrl(n.photo)){edit=true;pend=null;sel=null;opened=new Set();renderAll();const p=$('#photo');if(p)p.scrollIntoView({behavior:'smooth',block:'nearest'});return}
    const id=nid();sel=id;mut(()=>{n.kids.push({id,name:'新位置',items:[],kids:[]})});focusName(id);return}
  if(a==='dup'){if(ds.src&&IDX[ds.src])sel=ds.src;const k=IDX[sel],p=IDX[cur];if(!k||!k.r||!p)return;const r=k.r,down=ds.dir==='down';
    let nr;if(ds.dir==='auto'){const g=1;
      if(r.x+r.w*2+g<=100)nr={x:r1(r.x+r.w+g),y:r.y};else if(r.x-r.w-g>=0)nr={x:r1(r.x-r.w-g),y:r.y};
      else if(r.y+r.h*2+g<=100)nr={x:r.x,y:r1(r.y+r.h+g)};else if(r.y-r.h-g>=0)nr={x:r.x,y:r1(r.y-r.h-g)};
      else nr={x:r1(clamp(r.x+4,0,100-r.w)),y:r1(clamp(r.y+4,0,100-r.h))};nr.w=r.w;nr.h=r.h}
    else nr=down?{x:r.x,y:r1(clamp(r.y+r.h,0,100-r.h)),w:r.w,h:r.h}:{x:r1(clamp(r.x+r.w,0,100-r.w)),y:r.y,w:r.w,h:r.h};
    const id=nid(),o={id,name:nextName(k.name,p.kids),r:nr,items:[],kids:[]};if(k.drawer!==undefined)o.drawer=k.drawer;
    sel=id;edit=true;pend=null;opened=new Set();mut(()=>{p.kids.push(o)});note='已複製一個一樣大小的框，可以拖到要的位置，或用下面刻度調。';setStatus();return}
  if(a==='delitem'){const n=IDX[ds.n],i=+ds.i,it=n&&n.items[i];if(!it)return;const name=nm(it)||'這樣東西';
    lpId=null;delCb=()=>{const n2=IDX[ds.n];if(!n2||n2.items[i]!==it)return;mut(()=>{n2.items.splice(i,1)});note=`已刪除「${name}」。刪錯了可以按「↶ 復原」。`;setStatus()};
    $('#deltt').textContent=`刪除「${name}」？`;$('#deltx').textContent=`確定要把「${name}」從「${n.name||'這裡'}」刪掉嗎？刪錯了可以按「↶ 復原」救回來。`;$('#delsheet').hidden=false;return}
  if(a==='del'){if(armed!==ds.n){armed=ds.n;renderPanels();return}const id=ds.n,p=PAR[id];
    if(cur===id)cur=p||null;if(sel===id)sel=null;opened.delete(id);
    mut(()=>{if(p)IDX[p].kids=IDX[p].kids.filter(k=>k.id!==id);else S.scenes=S.scenes.filter(k=>k.id!==id)});
    note='已刪除，按「↶ 復原」可以救回來。';setStatus();return}
});
document.addEventListener('submit',e=>{
  const f=e.target.closest('.additem');if(!f)return;e.preventDefault();
  const inp=f.querySelector('input'),add=inp.value.split(/[,，、;；\n]+/).map(x=>x.trim()).filter(Boolean);if(!add.length)return;
  const id=f.dataset.n;mut(()=>{IDX[id].items.push(...add)});
  const ni=document.querySelector(`.additem[data-n="${CSS.escape(id)}"] input`);if(ni)ni.focus();
});

/* 刻度／數字調框框：拉的時候即時看到，放開才存檔（可以復原） */
let szSnap=null;
function szApply(key,raw){const k=IDX[sel];if(!k||!k.r)return null;const r=k.r;let v=parseFloat(raw);if(!isFinite(v))return null;
  if(key==='x')v=clamp(v,0,100-r.w);else if(key==='y')v=clamp(v,0,100-r.h);else if(key==='w')v=clamp(v,2,100-r.x);else v=clamp(v,2,100-r.y);
  r[key]=r1(v);const sp=document.querySelector(`.spot[data-spot="${CSS.escape(k.id)}"]`);
  if(sp){sp.style.left=r.x+'%';sp.style.top=r.y+'%';sp.style.width=r.w+'%';sp.style.height=r.h+'%'}
  document.querySelectorAll(`[data-szr="${key}"],[data-szn="${key}"]`).forEach(el=>{if(el!==document.activeElement||el.type==='range')el.value=r[key]});return r[key]}
document.addEventListener('input',e=>{const el=e.target,key=el.dataset&&(el.dataset.szr||el.dataset.szn);if(!key)return;
  if(!szSnap)szSnap=JSON.stringify(S);if(el.dataset.szn&&el.value==='')return;szApply(key,el.value)});
document.addEventListener('change',e=>{const el=e.target,key=el.dataset&&(el.dataset.szr||el.dataset.szn);if(!key)return;
  const v=szApply(key,el.value);if(el.dataset.szn&&v!==null)el.value=v;
  if(szSnap){hist.push(szSnap);if(hist.length>30)hist.shift();szSnap=null;queueSave()}});

/* 小視窗改名：按「✓ 確定」或鍵盤完成 → 存好名字並關掉小視窗 */
let pnmDone=false;
function popRename(id,v){closeDrawers();sel=null;const k=IDX[id];
  if(k&&v&&k.name!==v){mut(()=>{k.name=v});note=`已改名為「${v}」。`;setStatus()}else renderAll()}
document.addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('[data-pnmok]');if(!b)return;e.preventDefault();e.stopPropagation();
  const inp=b.parentElement.querySelector('input.rename');const v=inp?inp.value.trim():'';pnmDone=true;setTimeout(()=>pnmDone=false,300);
  if(inp)inp.blur();popRename(b.dataset.pnmok,v)},true);
document.addEventListener('click',e=>{if(pnmDone){e.preventDefault();e.stopPropagation()}},true);
/* 面板名稱格子的「✓ 確定」：按了就存好名字、收起鍵盤 */
document.addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('[data-nmok]');if(!b)return;e.preventDefault();
  const inp=b.parentElement.querySelector('input.rename');if(inp)inp.blur()},true);
document.addEventListener('change',e=>{
  const el=e.target,v=el.value.trim(),ds=el.dataset;
  if(el.classList.contains('rename')&&el.closest('.pop')){if(pnmDone)return;pnmDone=true;setTimeout(()=>pnmDone=false,300);popRename(ds.n,v);return}
  if(el.classList.contains('rename')&&v&&IDX[ds.n]&&IDX[ds.n].name!==v)mut(()=>{IDX[ds.n].name=v});
  else if(el.classList.contains('iname')&&IDX[ds.n]){const it=IDX[ds.n].items[+ds.i];if(it&&typeof it==='object'&&it.name!==v)mut(()=>{it.name=v})}
});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.classList&&e.target.classList.contains('rename'))e.target.blur()});
/* 只有鍵盤真的跳出來時才把「上一頁」藏起來；鍵盤收起就馬上出現 */
const kbOpen=()=>{const v=window.visualViewport;return !!v&&v.height<window.innerHeight*0.78};
function syncTyping(){const a=document.activeElement,inp=a&&a.tagName==='INPUT'&&a.type!=='file';document.body.classList.toggle('typing',!!inp&&kbOpen())}
document.addEventListener('focusin',()=>setTimeout(syncTyping,300));
document.addEventListener('focusout',()=>setTimeout(syncTyping,60));
if(window.visualViewport)window.visualViewport.addEventListener('resize',syncTyping);
function onSearch(){flash=new Set();renderRecent();renderResults();cur?renderNode():renderHome()}
$('#q').addEventListener('input',onSearch);
$('#q').addEventListener('keydown',e=>{if(e.key==='Enter'&&lastOut.length){e.preventDefault();goResult(lastOut[0])}});


function dataToBlob(s){const i=s.indexOf(','),mime=s.slice(5,i).split(';')[0]||'image/jpeg',bin=atob(s.slice(i+1)),a=new Uint8Array(bin.length);for(let j=0;j<bin.length;j++)a[j]=bin.charCodeAt(j);return new Blob([a],{type:mime})}

/* ---------- background removal ---------- */
// AI 在背景 worker 跑（seg-worker.js → seg-core.js）：一張照片只「看」一次，之後每次點選都快，畫面也不會卡住。
const MPV='1.2.3';
const MODEL='https://storage.googleapis.com/mediapipe-models/interactive_segmenter_v2/magic_touch/int8/1/interactive_segmentation.task';
const LEGMODEL='https://storage.googleapis.com/mediapipe-models/interactive_segmenter/magic_touch/float32/1/magic_touch.tflite';
const segCfg=()=>({mp:window.__mpBase||`https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MPV}`,model:window.__segModel||MODEL,legacy:window.__segLegacy||LEGMODEL,fakeUrl:window.__segFakeUrl||'',legacyOnly:!!window.__segLegacyOnly});
const TMO={init:240e3,image:150e3,seg:90e3,auto:180e3};
let BG=null,AI=null,bgTok=0,busyT=0;
const em=e=>String(e&&e.message||e).slice(0,90);
const sec=ms=>ms<950?'不到 1 秒':(ms/1000).toFixed(1)+' 秒';
const xyOf=p=>({x:p.x,y:p.y});
const paintYield=()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,20)));
function aiStart(){if(AI)return AI.ready;const A=AI={seq:0,wait:new Map(),w:null,eng:null,kind:'',mode:'',dead:false};
  A.ready=(async()=>{
    if(!window.__noWorker&&typeof Worker!=='undefined'){try{
      const w=A.w=new Worker('seg-worker.js?v='+APPV,{type:'module'});
      w.onmessage=e=>{const m=e.data,c=A.wait.get(m.id);if(!c)return;A.wait.delete(m.id);clearTimeout(c.t);m.err?c.rej(new Error(m.err)):c.res(m)};
      w.onerror=e=>{try{e.preventDefault()}catch(_){}aiKill(A,'背景 AI 停掉了'+(e&&e.message?'：'+e.message:''))};
      const r=await aiCall({t:'init',cfg:segCfg(),v:APPV});A.kind=r.kind;A.why=r.why;A.mode='worker';return}
    catch(e){A.werr=em(e);try{A.w&&A.w.terminate()}catch(_){}A.w=null;A.dead=false;A.wait.clear()}}
    const core=await import('./seg-core.js?v='+APPV);A.eng=await core.createEngine(segCfg());A.kind=A.eng.kind;A.why=A.eng.why||'';A.mode='main'})()
    .catch(e=>{if(AI===A)AI=null;throw e});
  return A.ready}
function aiKill(A,why){A.dead=true;const er=new Error(why);A.wait.forEach(c=>{clearTimeout(c.t);c.rej(er)});A.wait.clear();try{A.w&&A.w.terminate()}catch(_){}if(AI===A&&A.mode)AI=null}
function aiCall(msg,tr){const A=AI;if(!A)return Promise.reject(new Error('AI 還沒準備好'));
  if(A.w&&!A.dead)return new Promise((res,rej)=>{const id=++A.seq,c={res,rej};c.t=setTimeout(()=>aiKill(A,'AI 太久沒有回應'),TMO[msg.t]||9e4);A.wait.set(id,c);A.w.postMessage({...msg,id},tr||[])});
  if(!A.eng)return Promise.reject(new Error('AI 還沒準備好'));
  return paintYield().then(()=>{const E=A.eng,t0=performance.now(),ms=()=>performance.now()-t0;
    if(msg.t==='image'){E.setImage(new ImageData(new Uint8ClampedArray(msg.buf),msg.w,msg.h));return{ms:ms()}}
    if(msg.t==='seg'){const u=E.segment(msg.pos,msg.neg);return{ms:ms(),mask:u.buffer}}
    const b=E.auto(msg.n);return b?{ms:ms(),mask:b.u.buffer,x:b.x,y:b.y,s:b.s}:{ms:ms()}})}

function bgEdit(blob){return new Promise(res=>{const img=new Image(),u=URL.createObjectURL(blob);
  img.onload=()=>{URL.revokeObjectURL(u);const k=Math.min(1,640/Math.max(img.width,img.height)),W=Math.max(1,Math.round(img.width*k)),H=Math.max(1,Math.round(img.height*k));
    const c=$('#bgc');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});
    const src=document.createElement('canvas');src.width=W;src.height=H;const sg=src.getContext('2d',{willReadFrequently:true});sg.drawImage(img,0,0,W,H);
    BG={res,orig:blob,c,g,src,W,H,px:sg.getImageData(0,0,W,H),out:new ImageData(W,H),ai:null,base:null,baseFor:undefined,baseE:-1,
      pos:[],neg:[],brush:new Int8Array(W*H),stack:[],tool:'keep',tok:++bgTok,ready:false,fail:'',wantAuto:true,running:false,again:false,edits:0,pv:0,imgMs:0,autoN:0};
    setTool('keep');aiBusy(null);bgMsg('AI 會自動找出照片中間的東西、把背景去掉。也可以直接點你要留下的東西。');$('#bged').hidden=false;drawBG();bgPrepare(BG)};
  img.onerror=()=>{URL.revokeObjectURL(u);res(blob)};img.src=u})}
async function bgPrepare(B){
  aiBusy(AI&&AI.mode?'AI 正在看這張照片':'AI 準備中（第一次要下載，請稍等）');
  try{await aiStart()}catch(e){if(BG===B){aiBusy(null);B.fail='AI 載入失敗（'+em(e)+'）。可以用「手指擦掉」把背景擦掉。';bgMsg(B.fail)}return}
  if(BG!==B)return;aiBusy('AI 正在看這張照片');
  const im=B.src.getContext('2d').getImageData(0,0,B.W,B.H);
  try{const r=await aiCall({t:'image',w:B.W,h:B.H,buf:im.data.buffer},[im.data.buffer]);B.imgMs=r.ms}
  catch(e){if(BG===B){aiBusy(null);B.fail='AI 看不了這張照片（'+em(e)+'）。可以用「手指擦掉」把背景擦掉。';bgMsg(B.fail)}return}
  if(BG!==B)return;B.ready=true;aiBusy(null);
  if(B.pos.length)requestSeg();else if(B.wantAuto)runAuto();else bgMsg('AI 準備好了，點一下要留下的東西。')}
function bgMsg(t){$('#bgmsg').textContent=t}
function aiBusy(t){clearInterval(busyT);const el=$('#bgbusy');if(!t){el.hidden=true;return}
  const t0=Date.now(),sp=el.querySelector('span'),up=()=>{const s=Math.floor((Date.now()-t0)/1000);sp.textContent=t+'…'+(s>=1?`（${s} 秒）`:'')};
  el.hidden=false;up();busyT=setInterval(up,500)}
function bgDone(v){const r=BG&&BG.res;BG=null;aiBusy(null);$('#bged').hidden=true;if(r)r(v)}
function setTool(t){if(!BG)return;BG.tool=t;document.querySelectorAll('.bg-tools [data-tool]').forEach(b=>b.classList.toggle('on',b.dataset.tool===t));$('#bgbrw').hidden=!(t==='erase'||t==='restore')}
function snap(){const B=BG;B.stack.push({pos:B.pos.slice(),neg:B.neg.slice(),ai:B.ai,brush:B.brush.slice()});if(B.stack.length>12)B.stack.shift()}
// AI 的結果 → 透明度（門檻、往內收邊、柔化）。只在結果或拉桿改變時才重算，用手指塗的時候才順。
function baseAlpha(B){const e=+$('#bgedge').value;if(B.baseFor===B.ai&&B.baseE===e)return B.base;
  let a=null;if(B.ai){const{W,H,ai}=B,N=W*H;a=new Float32Array(N);for(let i=0;i<N;i++)a[i]=ai[i]>127?1:0;
    for(let k=0;k<e;k++){const b=a.slice();for(let i=0;i<N;i++){if(!b[i])continue;const x=i%W;if((x>0&&!b[i-1])||(x<W-1&&!b[i+1])||(i>=W&&!b[i-W])||(i<N-W&&!b[i+W]))a[i]=0}}
    const b=a.slice();for(let i=0;i<N;i++){const x=i%W;let s=b[i]*2,n=2;if(x>0){s+=b[i-1];n++}if(x<W-1){s+=b[i+1];n++}if(i>=W){s+=b[i-W];n++}if(i<N-W){s+=b[i+W];n++}a[i]=s/n}}
  B.base=a;B.baseFor=B.ai;B.baseE=e;return a}
function compose(){const B=BG,{W,H,px,brush}=B,a=baseAlpha(B),d=B.out.data,s=px.data;
  for(let i=0,N=W*H;i<N;i++){const j=i*4,br=brush[i];d[j]=s[j];d[j+1]=s[j+1];d[j+2]=s[j+2];d[j+3]=br<0?0:br>0?255:a?Math.round(a[i]*255):255}return B.out}
function drawBG(){const B=BG;if(!B)return;const{g,W,H}=B;g.putImageData(compose(),0,0);
  const r=Math.max(4,W/70);[[B.pos,'#2fbf4a'],[B.neg,'#e5483b']].forEach(([L,col])=>L.forEach(p=>{g.beginPath();g.arc(p.x*W,p.y*H,r,0,7);g.fillStyle=col;g.fill();g.lineWidth=2;g.strokeStyle='#fff';g.stroke()}))}
function bgTap(x,y){const B=BG;
  if(B.tool==='drop'&&!B.pos.length){setTool('keep');bgMsg('要先用「點要留的」點一下你想留下的東西（綠點）。紅點是之後用來去掉多圈到的地方。');return}
  snap();B.edits++;B.pv++;B.wantAuto=false;(B.tool==='keep'?B.pos:B.neg).push({x,y});drawBG();requestSeg()}
async function requestSeg(){const B=BG;if(!B)return;
  if(B.fail){bgMsg(B.fail);return}
  if(!B.ready){aiBusy('收到！AI 準備好就幫你圈');return}
  if(B.running){B.again=true;return}
  B.running=true;
  try{do{B.again=false;const pv=B.pv;
      if(!B.pos.length){B.ai=null;drawBG();break}
      aiBusy('AI 圈選中');const r=await aiCall({t:'seg',pos:B.pos.map(xyOf),neg:B.neg.map(xyOf)});
      if(BG!==B)return;
      if(B.pv!==pv){B.again=true;continue}
      B.ai=new Uint8Array(r.mask);B.lastMs=r.ms;drawBG()}while(B.again&&BG===B);
    if(BG!==B)return;aiBusy(null);
    bgMsg(B.ai?`圈好了（AI 用了 ${sec(B.lastMs||0)}）。滿意就按右上「用這張」。多圈到就用「點要去掉的」，邊緣不乾淨就拉「邊緣收乾淨」。`:'點一下要留下的東西，或按「✨ 自動去背」。')}
  catch(e){if(BG===B){aiBusy(null);bgMsg('AI 圈不出來（'+em(e)+'）。可以換個地方再點，或用「手指擦掉」把背景擦掉。')}}
  finally{B.running=false;if(BG===B&&B.wantAuto)runAuto()}}
async function runAuto(){const B=BG;if(!B)return;
  if(B.fail){bgMsg(B.fail);return}
  if(!B.ready){B.wantAuto=true;aiBusy('AI 準備好就自動去背');return}
  if(B.running){B.wantAuto=true;return}
  B.wantAuto=false;B.running=true;const e0=B.edits;aiBusy('自動去背中：AI 在找照片中間的東西');
  try{const r=await aiCall({t:'auto',n:AI&&AI.kind==='v1'?5:9});
    if(BG!==B||B.edits!==e0)return;
    aiBusy(null);const ms=r.ms+(B.autoN++?0:B.imgMs);
    if(r.mask){snap();B.pv++;B.pos=[{x:r.x,y:r.y}];B.neg=[];B.ai=new Uint8Array(r.mask);drawBG();
      bgMsg(`✓ 自動去背好了（AI 用了 ${sec(ms)}）。滿意就按右上「用這張」。沒圈對：按「重來」再點你要的東西；少圈到就再點一下補上。`)}
    else bgMsg('沒有自動找到明顯的東西，請點一下要留下的東西。')}
  catch(e){if(BG===B){aiBusy(null);bgMsg('自動去背失敗（'+em(e)+'）。請直接點要留下的東西。')}}
  finally{B.running=false;if(BG===B){if(B.again){B.again=false;requestSeg()}else if(B.wantAuto)runAuto()}}}
let brushing=false;
function bgXY(e){const r=BG.c.getBoundingClientRect();return[clamp((e.clientX-r.left)/r.width,0,1),clamp((e.clientY-r.top)/r.height,0,1)]}
function paint(x,y){const{W,H,brush}=BG,rad=+$('#bgbr').value*W/640,cx=x*W,cy=y*H,v=BG.tool==='erase'?-1:1;
  for(let yy=Math.max(0,Math.floor(cy-rad));yy<=Math.min(H-1,Math.ceil(cy+rad));yy++)for(let xx=Math.max(0,Math.floor(cx-rad));xx<=Math.min(W-1,Math.ceil(cx+rad));xx++)if((xx-cx)**2+(yy-cy)**2<=rad*rad)brush[yy*W+xx]=v}
$('#bgc').addEventListener('pointerdown',e=>{if(!BG)return;const[x,y]=bgXY(e);
  if(BG.tool==='erase'||BG.tool==='restore'){e.preventDefault();brushing=true;try{BG.c.setPointerCapture(e.pointerId)}catch(_){}snap();paint(x,y);drawBG();return}
  bgTap(x,y)});
$('#bgc').addEventListener('pointermove',e=>{if(!brushing||!BG)return;const[x,y]=bgXY(e);paint(x,y);drawBG()});
const endBrush=()=>{if(brushing){brushing=false;bgMsg(BG&&BG.tool==='erase'?'擦掉了。擦太多可以按「↶ 上一步」或用「手指補回」。':'補回來了。')}};
$('#bgc').addEventListener('pointerup',endBrush);$('#bgc').addEventListener('pointercancel',endBrush);
$('#bgedge').addEventListener('input',()=>{if(!BG)return;drawBG();if(!BG.ai)bgMsg('「邊緣收乾淨」要先圈出東西才有作用：先按「✨ 自動去背」或點一下東西。')});
function cropOut(){const{W,H}=BG,im=compose(),d=im.data;let x0=W,y0=H,x1=-1,y1=-1;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(d[(y*W+x)*4+3]>8){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  const t=document.createElement('canvas');if(x1<0){t.width=W;t.height=H;t.getContext('2d').putImageData(im,0,0);return t}
  const m=Math.round(Math.max(W,H)*0.03);x0=Math.max(0,x0-m);y0=Math.max(0,y0-m);x1=Math.min(W-1,x1+m);y1=Math.min(H-1,y1+m);
  t.width=x1-x0+1;t.height=y1-y0+1;t.getContext('2d').putImageData(im,-x0,-y0);return t}
$('#bged').addEventListener('click',e=>{const B=BG;if(!B)return;const tb=e.target.closest('[data-tool]');if(tb){setTool(tb.dataset.tool);
    bgMsg({keep:'點一下要留下的東西（綠點）。',drop:'點一下被多圈到的背景（紅點），AI 會把它去掉。',erase:'用手指在要去掉的地方塗一塗。',restore:'用手指把不小心去掉的地方塗回來。'}[tb.dataset.tool]);return}
  const b=e.target.closest('[data-bg]');if(!b)return;const k=b.dataset.bg;
  if(k==='cancel')return bgDone(null);
  if(k==='orig')return bgDone(B.orig);
  if(k==='use'){if(!B.ai&&!B.brush.some(v=>v<0))return bgDone(B.orig);cropOut().toBlob(bl=>bgDone(bl||B.orig),'image/png');return}
  if(k==='auto'){B.wantAuto=true;runAuto();return}
  if(k==='undo'){const s0=B.stack.pop();if(s0){B.edits++;B.pv++;B.wantAuto=false;Object.assign(B,s0);drawBG();bgMsg('已回到上一步。')}else bgMsg('沒有上一步了。');return}
  if(k==='reset'){snap();B.edits++;B.pv++;B.wantAuto=false;B.pos=[];B.neg=[];B.ai=null;B.brush=new Int8Array(B.W*B.H);drawBG();bgMsg('重來：點一下要留下的東西，或按「✨ 自動去背」。')}});

/* ---------- move items to another place ---------- */
let MV=null;
function pathName(id){const a=[];let k=id;while(k){const n=IDX[k];if(!n)break;a.unshift(n.name||'未命名');k=PAR[k]}return a.join(' › ')}
function openMove(nid,i){reindex();const n=IDX[nid];if(!n||!n.items[i])return;MV={n:nid,sel:new Set([i])};drawMove();$('#mvsheet').hidden=false}
function drawMove(){const n=IDX[MV.n],dest=[];
  const walk=(k,d)=>{dest.push([k,d]);k.kids.forEach(c=>walk(c,d+1))};S.scenes.forEach(k=>walk(k,0));
  const items=n.items.map((it,i)=>{const ph=phOf(it);return `<label class="mv-it"><input type="checkbox" data-mvi="${i}" ${MV.sel.has(i)?'checked':''}>${ph?`<img src="${esc(PU(ph))}" alt="">`:''}<span>${esc(nm(it)||'（沒名字）')}</span></label>`}).join('');
  const dl=dest.map(([k,d])=>k.id===MV.n?`<div class="mv-d here" style="padding-left:${12+d*18}px">${esc(k.name||'未命名')}（現在在這裡）</div>`
    :`<button type="button" class="mv-d" data-mvto="${esc(k.id)}" style="padding-left:${12+d*18}px">${d?'└ ':''}${esc(k.name||'未命名')}</button>`).join('');
  $('#mvbox').innerHTML=`<div class="mv-h"><b>搬到哪裡？</b><button type="button" data-mv="x" aria-label="關閉">✕</button></div>
   <p class="mv-t">1. 勾要搬的東西（可以一次勾很多個）　<button type="button" class="mv-all" data-mv="all">${MV.sel.size===n.items.length?'全部取消':'全選'}</button></p>
   <div class="mv-items">${items}</div><p class="mv-t">2. 點要搬去的地方（從「${esc(pathName(MV.n))}」搬走）</p><div class="mv-dest">${dl}</div>`}
$('#mvsheet').addEventListener('change',e=>{const c=e.target.closest('[data-mvi]');if(!c||!MV)return;const i=+c.dataset.mvi;c.checked?MV.sel.add(i):MV.sel.delete(i);drawMove()});
$('#mvsheet').addEventListener('click',e=>{if(!MV)return;if(e.target.id==='mvsheet'){MV=null;$('#mvsheet').hidden=true;return}
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.mv==='x'){MV=null;$('#mvsheet').hidden=true;return}
  if(b.dataset.mv==='all'){const n=IDX[MV.n];MV.sel=MV.sel.size===n.items.length?new Set():new Set(n.items.map((_,i)=>i));drawMove();return}
  const to=b.dataset.mvto;if(!to)return;
  if(!MV.sel.size){b.closest('.mv-box').querySelector('.mv-t').classList.add('warn');return}
  const from=MV.n,idx=[...MV.sel].sort((x,y)=>x-y),cnt=idx.length,dn=IDX[to].name||'未命名';MV=null;$('#mvsheet').hidden=true;
  mut(()=>{const f=IDX[from],moved=idx.map(i=>f.items[i]);for(let k=idx.length-1;k>=0;k--)f.items.splice(idx[k],1);IDX[to].items.push(...moved)});
  note=`已把 ${cnt} 樣搬到「${dn}」。搬錯可以按「復原」。`;setStatus()});

/* ---------- photo viewer ---------- */
document.addEventListener('click',e=>{const im=e.target.closest('img.zim');if(!im)return;e.preventDefault();
  const lb=$('#lb'),li=$('#lbimg');li.src=im.src;lb.dataset.n=im.dataset.n||'';lb.dataset.i=im.dataset.i||'';li.classList.remove('big');$('#lbcap').textContent=im.dataset.cap||'';lb.hidden=false;document.body.classList.add('lbopen')});
$('#lbimg').addEventListener('click',e=>{const li=e.currentTarget,sc=$('#lbsc'),r=li.getBoundingClientRect(),fx=(e.clientX-r.left)/r.width,fy=(e.clientY-r.top)/r.height;
  li.classList.toggle('big');if(li.classList.contains('big'))requestAnimationFrame(()=>{sc.scrollLeft=li.offsetWidth*fx-sc.clientWidth/2;sc.scrollTop=li.offsetHeight*fy-sc.clientHeight/2})});
const lbClose=()=>{$('#lb').hidden=true;$('#lbimg').src='';document.body.classList.remove('lbopen')};
$('#lbx').addEventListener('click',lbClose);
$('#lbchg').addEventListener('click',()=>{const lb=$('#lb'),n=lb.dataset.n,i=lb.dataset.i;if(!n)return;lbClose();photoTarget={pt:'item',n,i,name:'',form:null};openSheet()});
$('#lb').addEventListener('click',e=>{if(e.target.id==='lb'||e.target.id==='lbsc')lbClose()});

/* ---------- find inside one list ---------- */
document.addEventListener('input',e=>{const inp=e.target.closest('.lfind input');if(!inp)return;
  const box=inp.closest('.lfind'),ch=box.nextElementSibling,t=norm(inp.value).split(/[\s,，、]+/).filter(Boolean);let n=0;
  if(!ch||!ch.classList.contains('chips'))return;
  ch.querySelectorAll('[data-nm]').forEach(el=>{const ok=!t.length||t.every(w=>norm(el.dataset.nm).includes(w));el.hidden=!ok;el.classList.toggle('lf-on',ok&&t.length>0);if(ok)n++});
  box.querySelector('.lf-n').textContent=t.length?(n?`找到 ${n} 樣`:'這裡沒有'):''});

/* ---------- long-press a place on home to delete it ---------- */
let lpT=0,lpXY=null,lpEat=false,lpId=null;
document.addEventListener('pointerdown',e=>{const c=e.target.closest('.scard[data-go]');if(!c||!c.dataset.go)return;lpXY=[e.clientX,e.clientY];clearTimeout(lpT);
  c.classList.add('pressing');lpT=setTimeout(()=>{c.classList.remove('pressing');lpEat=true;try{navigator.vibrate&&navigator.vibrate(30)}catch(_){}askDel(c.dataset.go)},600)});
const lpStop=()=>{clearTimeout(lpT);document.querySelectorAll('.scard.pressing').forEach(x=>x.classList.remove('pressing'))};
document.addEventListener('pointermove',e=>{if(lpXY&&Math.hypot(e.clientX-lpXY[0],e.clientY-lpXY[1])>12)lpStop()});
document.addEventListener('pointerup',lpStop);document.addEventListener('pointercancel',lpStop);
document.addEventListener('contextmenu',e=>{if(e.target.closest('.scard'))e.preventDefault()});
document.addEventListener('click',e=>{if(lpEat){lpEat=false;if(e.target.closest('.scard')){e.preventDefault();e.stopPropagation()}}},true);
function askDel(id){reindex();const n=IDX[id];if(!n)return;lpId=id;delCb=null;
  $('#deltt').textContent=`刪除「${n.name||'未命名'}」？`;
  $('#deltx').textContent=`裡面的 ${n.kids.length} 個位置、${countAll(n)} 樣東西也會一起刪掉。刪錯了可以按「↶ 復原」救回來。`;
  $('#delsheet').hidden=false}
let delCb=null;
$('#delno').addEventListener('click',()=>{lpId=null;delCb=null;$('#delsheet').hidden=true});
$('#delsheet').addEventListener('click',e=>{if(e.target.id==='delsheet'){lpId=null;delCb=null;$('#delsheet').hidden=true}});
$('#delok').addEventListener('click',()=>{const id=lpId,cb=delCb;lpId=null;delCb=null;$('#delsheet').hidden=true;if(cb){cb();return}if(!id)return;const nmx=(IDX[id]&&IDX[id].name)||'';
  mut(()=>{S.scenes=S.scenes.filter(x=>x.id!==id)});note=`已刪除「${nmx}」。刪錯了可以按「↶ 復原」。`;setStatus()});

/* ---------- phone storage ---------- */
let DB=null,installEvt=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;if(!cur)renderHome()});
function idb(){return new Promise((res,rej)=>{const r=indexedDB.open('scene-store',1);r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains('kv'))d.createObjectStore('kv');if(!d.objectStoreNames.contains('photos'))d.createObjectStore('photos')};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
function tx(store,mode,fn){return new Promise((res,rej)=>{const t=DB.transaction(store,mode),q=fn(t.objectStore(store));let out;if(q)q.onsuccess=()=>{out=q.result};t.oncomplete=()=>res(out);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})}
const kvGet=k=>tx('kv','readonly',s=>s.get(k)),kvSet=(k,v)=>tx('kv','readwrite',s=>s.put(v,k));
const phGet=id=>tx('photos','readonly',s=>s.get(id)),phSet=(id,b)=>tx('photos','readwrite',s=>s.put(b,id)),phKeys=()=>tx('photos','readonly',s=>s.getAllKeys());
async function loadPhotos(){for(const k of await phKeys()){if(URLS.has(k))continue;const b=await phGet(k);if(b)URLS.set(k,URL.createObjectURL(b))}}
async function putPhoto(blob){const id=nid();await phSet(id,blob);URLS.set(id,URL.createObjectURL(blob));return 'idb:'+id}
function queueSave(){dirty=true;setStatus();clearTimeout(timer);timer=setTimeout(save,400)}
async function save(){if(!DB)return;try{await kvSet('state',JSON.stringify(S));dirty=false;if(note.startsWith('儲存失敗'))note=''}catch(_){note='儲存失敗，請再試一次。'}setStatus()}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&dirty){clearTimeout(timer);save()}});
function blobToData(b){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>rej(r.error);r.readAsDataURL(b)})}
async function makeBackup(){note='正在準備備份檔…';setStatus();
  try{const used=new Set(),w=n=>{[n.photo,...n.items.map(i=>i&&typeof i==='object'?i.photo:null)].forEach(u=>{if(typeof u==='string'&&u.startsWith('idb:'))used.add(u.slice(4))});n.kids.forEach(w)};S.scenes.forEach(w);
    const photos={};for(const id of used){const b=await phGet(id);if(b)photos[id]=await blobToData(b)}
    const blob=new Blob([JSON.stringify({app:'scene-storage',v:1,saved:new Date().toISOString(),state:S,photos})],{type:'application/json'});
    const d=new Date(),p2=x=>String(x).padStart(2,'0'),name=`實景收納備份-${d.getFullYear()}${p2(d.getMonth()+1)}${p2(d.getDate())}.json`;
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},5000);
    note=`已下載備份檔「${name}」，放在手機的「下載」資料夾。`}catch(_){note='備份失敗，請再試一次。'}setStatus()}
async function restoreBackup(file){
  try{const o=JSON.parse(await file.text());if(!o||!o.state||!Array.isArray(o.state.scenes))throw 0;
    note='還原中…';setStatus();hist.push(JSON.stringify(S));
    for(const[id,du]of Object.entries(o.photos||{})){if(typeof du!=='string'||!du.startsWith('data:image/'))continue;const b=dataToBlob(du);await phSet(id,b);if(!URLS.has(id))URLS.set(id,URL.createObjectURL(b))}
    S=o.state;cur=null;sel=null;opened=new Set();flash=new Set();note='已從備份還原。';renderAll();await save()}
  catch(_){note='這個檔案不是實景收納的備份檔。';setStatus()}}
$('#rfile').addEventListener('change',e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(f)restoreBackup(f)});
function setStatus(){$('#status').textContent=note||(!DB?'讀取中…':dirty?'儲存中…':'已存在這支手機裡。')}

/* ---------- voice (Chrome) ---------- */
const SRc=window.SpeechRecognition||window.webkitSpeechRecognition;let rec=null;
if(SRc)document.body.classList.add('has-mic');
function micClick(btn,input,append){if(!SRc)return;if(rec){try{rec.stop()}catch(_){}return}
  const base=append&&input.value?input.value+'，':'';rec=new SRc();rec.lang='zh-TW';rec.interimResults=true;rec.continuous=false;btn.classList.add('live');
  rec.onresult=e=>{let t='';for(const r of e.results)t+=r[0].transcript;input.value=base+t.replace(/[。．.!！?？]+$/,'');if(input.id==='q')input.dispatchEvent(new Event('input'))};
  rec.onend=()=>{btn.classList.remove('live');rec=null};rec.onerror=()=>{};
  try{rec.start()}catch(_){rec=null;btn.classList.remove('live')}}

/* 360° 實景的標記（只讀 scene-pano），用來在地方頁顯示「在實景裡看」 */
let PMK=new Set(),PLIST=[];
const pdate=t=>{if(!t)return'';const d=new Date(t);return `${d.getFullYear()}/${d.getMonth()+1}/${d.getDate()}`};
function loadPanoMarks(){return new Promise(res=>{let r;try{r=indexedDB.open('scene-pano',1)}catch(_){return res()}
  r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains('kv'))d.createObjectStore('kv');if(!d.objectStoreNames.contains('shots'))d.createObjectStore('shots')};
  r.onerror=()=>res();
  r.onsuccess=()=>{const d=r.result;try{const q=d.transaction('kv','readonly').objectStore('kv').get('list');
    q.onsuccess=()=>{d.close();const s=new Set(),L=[];try{(JSON.parse(q.result||'[]')||[]).forEach(p=>{if(!p||!p.id)return;L.push({id:p.id,name:String(p.name||'實景'),when:pdate(p.at||parseInt(String(p.id).slice(0,8),36))});(p.marks||[]).forEach(k=>{if(k&&k.node)s.add(k.node)})})}catch(_){}PMK=s;PLIST=L;res()};q.onerror=()=>{d.close();res()}}catch(_){d.close();res()}}})}
function panoFor(id){if(!id)return false;let k=id;while(k){if(PMK.has(k))return true;k=PAR[k]}
  const w=n=>PMK.has(n.id)||n.kids.some(w);return IDX[id]?w(IDX[id]):false}
async function boot(){
  try{DB=await idb();const st=await kvGet('state');if(st){const o=JSON.parse(st);if(o&&Array.isArray(o.scenes))S=o}await loadPhotos();
    if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}
  catch(_){note='這個瀏覽器不能存資料，請用 Chrome 開。'}
  await loadPanoMarks();renderAll();
  const op=new URLSearchParams(location.search).get('open');
  if(op&&IDX[op]){goResult({path:pathTo(op)});history.replaceState(null,'',location.pathname)}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)loadPanoMarks().then(()=>renderAll())});
renderAll();boot();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
}
