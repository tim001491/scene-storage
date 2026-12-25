// 音效：抽屜拉開／推回、找到東西的「叮」。右上角喇叭按鈕可以靜音，設定記在這支手機裡。
(()=>{
const K='scene-sound',VOL={open:.55,close:.5,found:.5},buf={},raw={};let ctx=null,on=true;
try{on=localStorage.getItem(K)!=='off'}catch(_){}
const ON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg>';
const OFF='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/></svg>';
Object.keys(VOL).forEach(n=>{raw[n]=fetch(`snd-${n}.mp3`).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)});
// 手機規定要先碰過畫面才能出聲，所以第一次碰的時候才準備
function unlock(){
  if(!ctx){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;try{ctx=new A()}catch(_){return}
    Object.keys(VOL).forEach(async n=>{const b=await raw[n];if(b)try{buf[n]=await ctx.decodeAudioData(b)}catch(_){}})}
  if(ctx.state!=='running'&&on)ctx.resume().catch(()=>{})}
['pointerdown','keydown'].forEach(t=>window.addEventListener(t,unlock,{capture:true,passive:true}));
function play(n,delay=0){if(!on||!ctx||ctx.state!=='running'||!buf[n]||document.hidden)return false;
  const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=buf[n];g.gain.value=VOL[n];s.connect(g).connect(ctx.destination);s.start(ctx.currentTime+delay);return true}
const top=document.querySelector('.top'),b=document.createElement('button');b.type='button';b.id='sndbtn';b.className='sndbtn';
const draw=()=>{b.innerHTML=on?ON:OFF;b.setAttribute('aria-pressed',on);b.setAttribute('aria-label',on?'音效開著，按一下靜音':'已靜音，按一下打開音效')};
b.addEventListener('click',()=>{on=!on;try{localStorage.setItem(K,on?'on':'off')}catch(_){}draw();if(on){unlock();setTimeout(()=>play('found'),60)}});
draw();if(top)top.appendChild(b);
window.FX={play,get on(){return on}};
})();
