/* 🏆 Конкурс ПРЕМИУМ (09.12–16.12): промокод ПРЕМИУМ для новичков, самая дорогая коллекция среди участников — Telegram Premium на 3 месяца.
   Блок над переключателем рейтингов во вкладке «Топ» (только у участников). */
(function(){
let D=null,last=0;
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const left=ms=>{ms=Math.max(0,ms);const d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5),m=Math.floor(ms%36e5/6e4);return d?d+" д "+h+" ч":h?h+" ч "+m+" мин":m+" мин"};
const money=v=>typeof fmt==="function"?fmt(v):String(v);
function box(){let b=document.getElementById("tp5-box");const seg=document.getElementById("top-seg");if(!seg)return null;
  if(!b){b=document.createElement("div");b.id="tp5-box";b.className="tp5box";seg.parentNode.insertBefore(b,seg)}return b}
function paint(){const b=box();if(!b)return;if(!S||!S.tp5){b.hidden=true;return}b.hidden=false;
  const end=S.tp5.end,on=Date.now()<end;let h='<div class="tp5-h">🏆 Конкурс ПРЕМИУМ · 1 победитель · Telegram Premium на 3 месяца</div>';
  h+='<p class="tp5-n">'+(on?"Самая дорогая коллекция среди участников с промокодом ПРЕМИУМ забирает приз. До конца: <b>"+left(end-Date.now())+"</b>":"Конкурс завершён. Победителю напишет бот, Premium подарит администратор.")+'</p>';
  if(D){h+='<ol class="tp5-l">'+D.list.map((x,i)=>'<li class="'+(i<1?"win":"")+(S.uid===x.uid?" me":"")+'"><span>'+esc(x.name)+'</span><b>'+money(x.w)+'</b></li>').join("")+'</ol>';
    h+='<p class="tp5-n">'+(D.me?"Твоё место: <b>"+D.me.rank+"</b> из "+D.n+" · коллекция "+money(D.me.w):"Участников: "+D.n)+'</p>'}
  else h+='<p class="tp5-n">Загружаем список…</p>';
  b.innerHTML=h}
async function load(){if(typeof ONLINE!=="undefined"&&!ONLINE)return;if(D&&Date.now()-last<60e3){paint();return}
  const _t=toast;toast=()=>{};let r=null;try{r=await act("tp5_top",{},15000)}finally{toast=_t}if(r){D=r;last=Date.now()}paint()}
const orig=window.renderTop;
if(typeof orig==="function")window.renderTop=function(){const r=orig.apply(this,arguments);try{paint();if(S&&S.tp5)load()}catch(e){}return r};
})();
