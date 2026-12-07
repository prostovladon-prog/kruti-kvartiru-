/* 👥 «Великий призыв» 07.12 — конкурс на приглашения: топ, билеты, клановый зачёт */
(function(){
let D=null,busy=false,last=0;
const MED=["🥇","🥈","🥉"];
const esc=s=>typeof escH==="function"?escH(s):String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const left=ms=>{ms=Math.max(0,ms);const h=Math.floor(ms/36e5),m=Math.floor(ms%36e5/6e4);return h?h+" ч "+m+" мин":m+" мин"};
async function load(force){if(typeof ONLINE!=="undefined"&&!ONLINE)return null;if(!force&&D&&Date.now()-last<60e3)return D;
  const _t=toast;toast=()=>{};let r=null;try{r=await act("inv_get")}finally{toast=_t}if(r){D=r;last=Date.now()}return D}
function invite(){try{hap&&hap("light")}catch(e){}
  sendLink("Залетай в «Воины Эпох» — крути карточки воинов, собирай легенды и сражайся! По моей ссылке тебе гарантированный эпик 🎁",linkFor("r_"+S.uid))}
function view(){const d=D;if(!d)return;const sh=$("msheet"),now=Date.now(),my=d.my||{};
  const top=(d.top||[]).map((r,i)=>'<div class="inv-r'+(r.me?" me":"")+'"><b>'+(MED[i]||(i+1)+".")+'</b><span>'+esc(r.name)+'</span><em>'+r.n+'</em></div>').join("")||'<p class="cln">Пока пусто — первое место ждёт тебя!</p>';
  const cl=(d.clans||[]).map((c,i)=>'<div class="inv-r'+(c.me?" me":"")+'"><b>'+(MED[i]||(i+1)+".")+'</b><span>🛡 '+esc(c.name)+'</span><em>'+c.n+'</em></div>').join("")||'<p class="cln">Кланы ещё не начали</p>';
  const st=d.on?'⏳ До конца: <b>'+left(d.end-now)+'</b> (21:00 Минск)':(d.paid?'✅ Итоги подведены — призы уже в игре':'⌛ Приём друзей закрыт, итоги в 21:30');
  sh.innerHTML='<div class="box inv-box"><h3>👥 Великий призыв</h3><p class="cln">'+st+'</p>'+
   '<div class="inv-me"><div><b>'+(my.n||0)+'</b><small>живых друзей</small></div><div><b>'+(my.place||"—")+'</b><small>место</small></div><div><b>'+(my.n||0)+'</b><small>билетов</small></div></div>'+
   (my.pend?'<p class="cln">⏳ Ещё '+my.pend+' '+(my.pend===1?"друг":"друзей")+' пока не сделали '+d.need+' прокруток — напомни им!</p>':'')+
   (my.clan?'<p class="cln">🛡 Твой клан: '+(my.clan.place?my.clan.place+' место, '+my.clan.n+' друзей':'пока без друзей')+'</p>':my.lateClan?'<p class="cln">🛡 Ты вступил в клан после старта — клановый зачёт в этот раз без тебя</p>':'')+
   (d.on?'<button type="button" class="craftbtn" id="inv-go">👥 Позвать друга</button>':'')+
   '<div class="inv-pz"><div>🥇 '+d.prizes[0]+' ⭐ + Мифический сундук</div><div>🥈 '+d.prizes[1]+' ⭐ + Легендарный</div><div>🥉 '+d.prizes[2]+' ⭐ + Королевский</div>'+
   '<div>🎟 Каждый друг = билет: '+d.lot.n+' победителя по '+d.lot.st+' ⭐</div><div>🛡 Лучший клан: Королевский сундук каждому бойцу</div><div>🎁 За любого живого друга — Малый сундук</div></div>'+
   '<h4>🏆 Топ игроков</h4>'+top+'<h4>🛡 Топ кланов</h4>'+cl+
   '<p class="cln">Друг засчитывается, когда пришёл по твоей ссылке и сделал '+d.need+' прокруток. Новичку по ссылке — гарантированный эпик, тебе — ×2 прокрутки за друга. Всего живых новичков: '+(d.tickets||0)+'</p>'+
   '<button type="button" class="ghost" id="inv-x">Закрыть</button></div>';
  $("inv-x").onclick=closeModal;if($("inv-go"))$("inv-go").onclick=invite}
async function invOpen(){if(typeof ONLINE!=="undefined"&&!ONLINE){toast("Открой игру через Telegram");return}if(busy)return;busy=true;
  try{if(!await load(true))return}finally{busy=false}if(!D.t0){toast("Конкурс ещё не начался");return}$("modal").hidden=false;view()}
window.invOpen=invOpen;
const live=()=>D&&D.t0&&(D.on||!D.paid||Date.now()<D.res+12*36e5);
function bar(){const sp=$("sec-spin");if(!sp||typeof S==="undefined"||!S)return;let b=$("inv-slide");
  if(!live()){if(b)b.remove();return}
  try{if(typeof EVENT_BARS!=="undefined"&&!EVENT_BARS.includes("inv-slide"))EVENT_BARS.unshift("inv-slide")}catch(e){}
  if(!b){b=document.createElement("button");b.type="button";b.id="inv-slide";b.className="lot-bar inv-bar";b.onclick=()=>invOpen();sp.insertBefore(b,sp.firstChild);if(typeof evCar==="function")evCar()}
  const my=D.my||{},t='<i aria-hidden="true">👥</i><span><b>Великий призыв</b><small>'+(D.on?(my.n?"у тебя "+my.n+" · "+(my.place?my.place+" место":"")+" · ещё "+left(D.end-Date.now()):"1000 ⭐ за 1 место · до 21:00"):"итоги в 21:30 — призы придут в игру")+'</small></span><em aria-hidden="true">›</em>';
  if(b.innerHTML!==t)b.innerHTML=t}
if(typeof nowItems==="function"){const _ni=nowItems;nowItems=function(){const L=_ni.apply(this,arguments);try{if(D&&D.t0&&D.on){const my=D.my||{};
  L.unshift({k:"inv",ic:"👥",t:"Великий призыв · до 21:00",s:my.n?"у тебя "+my.n+" друзей · "+(my.place?my.place+" место":"зови ещё"):"зови друзей: 1000 ⭐ за 1 место",c:"#1f8a5a,#1a4a8a",hot:true,em:"!"})}}catch(e){}return L}}
/* клик по пункту «Важно» */
document.addEventListener("click",e=>{const el=e.target.closest&&e.target.closest('[data-nk="inv"]');if(el){e.preventDefault();e.stopPropagation();invOpen()}},true);
setInterval(async()=>{try{if(typeof S==="undefined"||!S||$("boot"))return;await load();bar()}catch(e){}},20000);
setTimeout(async()=>{try{await load();bar()}catch(e){}},4000);
{const q=(()=>{try{return new URLSearchParams(location.search).get("startapp")||(tg&&tg.initDataUnsafe&&tg.initDataUnsafe.start_param)||""}catch(e){return ""}})();
 if(q==="inv"){const tm=setInterval(()=>{if(typeof S==="undefined"||!S||$("boot"))return;clearInterval(tm);invOpen()},500)}}
})();
