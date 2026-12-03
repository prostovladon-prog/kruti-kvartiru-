/* ⚔️ «Собери войско» 03.12: билеты за приглашения (друг = 2, друг друга = 1) */
(function(){
const SQ_SHOW=[Date.UTC(2026,11,2,21,1),Date.UTC(2026,11,5,21,0)],SQ_END=Date.UTC(2026,11,3,19,0);
const sqVisible=()=>Date.now()>=SQ_SHOW[0]&&Date.now()<SQ_SHOW[1];
const esc=t=>String(t==null?"":t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const left=ms=>{ms=Math.max(0,ms);const h=Math.floor(ms/36e5),m=Math.floor(ms%36e5/6e4);return h+" ч "+String(m).padStart(2,"0")+" мин"};
let busy=false;
async function squadOpen(){
  if(typeof ONLINE!=="undefined"&&!ONLINE){toast("Открой игру через Telegram");return}
  if(busy)return;busy=true;let R;try{R=await act("sq_get",{},20000)}finally{busy=false}if(!R)return;
  const now=Date.now(),live=now>=R.start&&now<R.end,m=$("modal"),sh=$("msheet");m.hidden=false;
  let h='<div class="box nickbox tkbox sqbox"><small class="tk-k">'+(now<R.start?"⏳ СТАРТ В 00:01 ПО МИНСКУ":live?"⏰ ДО КОНЦА "+left(R.end-now):"🏁 КОНКУРС ЗАВЕРШЁН")+'</small><h3>⚔️ Собери войско</h3>';
  h+='<div class="sq-tk"><b>'+R.tk+'</b><small>твоих билетов 🎟</small></div>';
  h+='<div class="sq-row"><div><b>'+R.d1+'</b><small>твои друзья<br>× 2 билета</small></div><div><b>'+R.d2+'</b><small>друзья друзей<br>× 1 билет</small></div><div><b>'+R.pend+'</b><small>ещё не открыли<br>'+R.op+' карт</small></div></div>';
  if(live)h+='<button type="button" class="craftbtn" id="sq-inv">📨 Позвать друга</button>';
  h+='<div class="sq-sec"><div class="sq-h">🏆 ПРИЗЫ</div>'+R.prizes.map((P,i)=>'<div class="sq-pr"><i>'+["🥇","🥈","🥉"][i]+'</i><span>'+P.st+' ⭐ + '+(P.ch>1?P.ch+' Королевских сундука':'Королевский сундук')+'</span></div>').join("")+'<div class="sq-pr"><i>🎁</i><span>'+R.bonus.min+'+ билетов — '+R.bonus.sp+' прокруток каждому</span></div></div>';
  h+='<div class="sq-sec"><div class="sq-h">📊 ТОП · новых воинов: '+R.total+'</div>'+(R.top.length?R.top.map(t=>'<div class="sq-t'+(t.me?" me":"")+'"><i>'+(["🥇","🥈","🥉"][t.i-1]||t.i+".")+'</i><b>'+esc(t.name)+'</b><em>'+t.tk+' 🎟</em></div>').join(""):'<p class="sq-n">Пока пусто — стань первым!</p>')+'</div>';
  h+='<div class="sq-rules">Друг засчитывается, когда впервые зайдёт по ссылке, откроет '+R.op+' карт и подпишется на канал и чат игры. Если друг позовёт своего друга по своей ссылке — тебе +1 билет. Конкурс до 22:00 по Минску, итоги в 22:15.</div>';
  h+='<button type="button" class="ghost" id="sq-x">Закрыть</button></div>';
  sh.innerHTML=h;$("sq-x").onclick=closeModal;
  const inv=$("sq-inv");if(inv)inv.onclick=()=>{const url="https://t.me/VoinyEpohBot?startapp=r_"+R.uid;if(typeof sendLink==="function")sendLink("⚔️ Залетай в «Воины Эпох» — собираю войско! Открой 10 карт, подпишись на канал и чат — и позови своих друзей 🔥",url)};
}
window.squadOpen=squadOpen;
window.squadVisible=sqVisible;
window.squadTeaser=()=>Date.now()<SQ_END?'друг = 2 🎟 · 1500 ⭐ за 1 место':'итоги конкурса';
function sqBar(){const sp=$("sec-spin");if(!sp||typeof S==="undefined"||!S)return;
  if(!sqVisible()){const slide=$("sq-slide");if(slide){slide.remove();if(typeof evCar==="function")evCar()}return}
  try{if(typeof EVENT_BARS!=="undefined"&&!EVENT_BARS.includes("sq-slide"))EVENT_BARS.unshift("sq-slide")}catch(e){}
  if($("sq-slide"))return;const b=document.createElement("button");b.type="button";b.id="sq-slide";b.className="lot-bar";
  b.innerHTML='<i aria-hidden="true">⚔️</i><span><b>Собери войско</b><small>'+window.squadTeaser()+'</small></span><em aria-hidden="true">›</em>';
  b.onclick=()=>squadOpen();sp.insertBefore(b,sp.firstChild);if(typeof evCar==="function")evCar()}
setInterval(sqBar,3000);
{const q=(()=>{try{return new URLSearchParams(location.search).get("startapp")||(tg&&tg.initDataUnsafe&&tg.initDataUnsafe.start_param)||""}catch(e){return ""}})();
 if(q==="squad"&&sqVisible()){const tm=setInterval(()=>{if(typeof S==="undefined"||!S||$("boot"))return;clearInterval(tm);squadOpen()},500)}}
})();
