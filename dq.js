/* 🎯 «Испытания дня» (07.12 — 15 заданий, 08.12 — 25): награда за каждое + Королевский сундук за все */
(function(){
let D=null,last=0,busy=false;
const esc=s=>typeof escH==="function"?escH(s):String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const left=ms=>{ms=Math.max(0,ms);const h=Math.floor(ms/36e5),m=Math.floor(ms%36e5/6e4);return h?h+" ч "+m+" мин":m+" мин"};
async function load(force){if(typeof ONLINE!=="undefined"&&!ONLINE)return null;if(!force&&D&&Date.now()-last<45e3)return D;
  const _t=toast;toast=()=>{};let r=null;try{r=await act("dt7_get")}finally{toast=_t}if(r){D=r;last=Date.now()}return D}
const done=()=>D&&D.tasks?D.tasks.filter(t=>t.got).length:0;
const ready=()=>D&&D.tasks?D.tasks.filter(t=>!t.got&&t.n>=t.need).length+(D.milestones||[]).filter(m=>!m.got&&done()>=m.need).length+(!D.finGot&&done()>=D.fin?1:0):0;
function go(k){closeModal();try{
  if(k==="invite")return sendLink("Залетай в «Воины Эпох» — крути карточки воинов, собирай легенды и сражайся! По моей ссылке тебе бонус 🎁",linkFor("r_"+S.uid));if(k==="b3")return window.b3Open&&b3Open();if(k==="inv")return window.invOpen&&invOpen();if(k==="chat")return openChat();
  if(k==="knight"){const b=$("tab-dragon");if(b)b.click();return}
  return menuGo(k)}catch(e){}}
function view(){const d=D;if(!d||!d.tasks)return;const sh=$("msheet"),n=done();
  const rows=d.tasks.map(t=>{const pc=Math.round(100*t.n/t.need),ok=t.n>=t.need;
    return '<div class="dq-t'+(t.got?" got":ok?" ok":"")+'"><i>'+t.ic+'</i><span><b>'+esc(t.t)+'</b><small>'+(t.got?"✅ забрано":t.n+" / "+t.need)+' · '+esc(t.rw)+'</small>'+(t.got?'':'<u><s style="width:'+pc+'%"></s></u>')+'</span>'+
      (t.got?'':ok?'<button type="button" class="buy sm" data-dqc="'+t.k+'">Забрать</button>':(d.on&&t.go?'<button type="button" class="buy sm alt" data-dqg="'+t.go+'">Вперёд</button>':''))+'</div>'}).join("");
  const fin=d.finGot?'<div class="dq-fin got">👑 '+esc(d.finCh)+' забран — он в «Призах»!</div>':
    n>=d.fin?'<button type="button" class="craftbtn" data-dqc="fin">👑 Забрать '+esc(d.finCh)+'</button>':'<div class="dq-fin">👑 Все '+d.fin+' заданий → '+esc(d.finCh)+'<br><small>забрано '+n+' из '+d.fin+'</small><u><s style="width:'+Math.round(100*n/d.fin)+'%"></s></u></div>';
  const route=d.milestones?.length?'<div class="dq-fin"><b>🧭 Маршрут дня</b><br><small>Забрано наград за задания: '+n+'</small>'+d.milestones.map(m=>'<div style="margin-top:8px">'+(m.got?'✅ ':n>=m.need?'<button type="button" class="buy sm" data-dqc="'+m.k+'">Забрать</button> ':'🔒 ')+m.need+' заданий · +'+m.sp+' прокруток</div>').join('')+'</div>':'';
  sh.innerHTML='<div class="box dq-box"><h3>🎯 Испытания дня</h3><p class="cln">'+(d.on?"⏳ До полуночи: <b>"+left(d.end-Date.now())+"</b>":"Испытания закончились")+'</p>'+route+fin+rows+
    '<p class="cln">Прогресс обновляется сам. Бои и поединки считаются те же, что и в Зимней битве — без ставок и не чаще раза в 20 секунд.</p><button type="button" class="ghost" id="dq-x">Закрыть</button></div>';
  $("dq-x").onclick=closeModal;
  sh.querySelectorAll("[data-dqg]").forEach(b=>b.onclick=()=>go(b.dataset.dqg));
  sh.querySelectorAll("[data-dqc]").forEach(b=>b.onclick=async()=>{b.disabled=true;const k=b.dataset.dqc;const r=await act("dt7_claim",{k});if(!r){b.disabled=false;return}D=r;last=Date.now();
    try{sfx.coin();hapN("success");burst&&burst(k==="fin"?6:2)}catch(e){}toast(k==="fin"?"👑 Королевский сундук — в «Призах»!":"Награда получена!");try{renderAll()}catch(e){}view();bar()})}
async function dqOpen(){if(typeof ONLINE!=="undefined"&&!ONLINE){toast("Открой игру через Telegram");return}if(busy)return;busy=true;
  try{if(!await load(true))return}finally{busy=false}if(!D.tasks){toast("Испытания дня ещё не начались");return}$("modal").hidden=false;view()}
window.dqOpen=dqOpen;
function bar(){const sp=$("sec-spin");if(!sp||typeof S==="undefined"||!S)return;let b=$("dq-slide");
  if(!D||!D.tasks||!D.on){if(b)b.remove();return}
  try{if(typeof EVENT_BARS!=="undefined"&&!EVENT_BARS.includes("dq-slide"))EVENT_BARS.unshift("dq-slide")}catch(e){}
  if(!b){b=document.createElement("button");b.type="button";b.id="dq-slide";b.className="lot-bar dq-bar";b.onclick=()=>dqOpen();sp.insertBefore(b,sp.firstChild);if(typeof evCar==="function")evCar()}
  const r=ready(),t='<i aria-hidden="true">🎯</i><span><b>Испытания дня</b><small>'+(r?"🎁 можно забрать: "+r:"выполнено "+done()+" из "+D.fin+" · все "+D.fin+" → Королевский сундук")+'</small></span><em aria-hidden="true">›</em>';
  if(b.innerHTML!==t)b.innerHTML=t}
if(typeof nowItems==="function"){const _ni=nowItems;nowItems=function(){const L=_ni.apply(this,arguments);try{if(D&&D.tasks&&D.on&&!D.finGot){const r=ready();
  L.unshift({k:"dq",ic:"🎯",t:"Испытания дня",s:r?"можно забрать: "+r:"сделано "+done()+" из "+D.fin,c:"#c4400a,#7a1a8a",hot:!!r,em:r?r:""})}}catch(e){}return L}}
document.addEventListener("click",e=>{const el=e.target.closest&&e.target.closest('[data-nk="dq"]');if(el){e.preventDefault();e.stopPropagation();dqOpen()}},true);
setInterval(async()=>{try{if(typeof S==="undefined"||!S||$("boot"))return;await load();bar()}catch(e){}},30000);
setTimeout(async()=>{try{await load();bar()}catch(e){}},5000);
{const q=(()=>{try{return new URLSearchParams(location.search).get("startapp")||(tg&&tg.initDataUnsafe&&tg.initDataUnsafe.start_param)||""}catch(e){return ""}})();
 if(q==="dq"){const tm=setInterval(()=>{if(typeof S==="undefined"||!S||$("boot"))return;clearInterval(tm);dqOpen()},500)}}
})();
