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

/* Печать Трёх: задания и прогресс всегда подтверждает сервер. */
(function(){
  const begin=Date.UTC(2026,11,4,5),hide=Date.UTC(2026,11,6,21);
  const visible=()=>Date.now()>=begin&&Date.now()<hide;
  let loading=false;
  const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const icons=["🥇","🥈","🥉"];
  function draw(R){
    const sh=$("msheet"),p=R.p,need=R.need;
    const task=(key,label,go,cta="Открыть режим")=>'<div class="sq-pr seal-task"><span>'+label+'</span><b>'+Math.min(p[key],need[key])+'/'+need[key]+'</b><button class="mini2" type="button" data-seal-go="'+go+'">'+cta+'</button></div>';
    const field=(i,label)=>{
      const F=R.fields[i];
      if(F.done)return '<div class="seal-answer"><b>✅ '+label+'</b></div>';
      if(!F.open||R.ended)return '<div class="seal-answer"><b>'+label+'</b><small>'+(F.open?'Ответ не принят':'🔒 Ещё закрыто')+'</small></div>';
      return '<form class="seal-answer" data-seal-answer="'+i+'"><label for="seal-answer-'+i+'">'+label+'</label><div><input id="seal-answer-'+i+'" maxlength="80" placeholder="Ответ из канала" required><button class="mini2" type="submit">Проверить</button></div></form>';
    };
    sh.innerHTML='<div class="box nickbox tkbox sqbox seal-box">'+
      '<small class="tk-k">'+(R.ended?'🏁 КОНКУРС ЗАКРЫТ':'ДО ПОЛУНОЧИ ПО МИНСКУ')+'</small><h3>⚔️ Печать Трёх</h3>'+
      '<img class="seal-cover" src="event-assets/seal-2026-12-04-launch.jpg" alt="">'+
      '<div class="sq-sec"><div class="sq-h">🏆 МЕСТА '+R.top.length+'/3</div>'+R.prizes.map((P,i)=>{
        const w=R.top.find(x=>x.place===i+1);
        return '<div class="sq-pr"><i>'+icons[i]+'</i><span><b>'+(w?esc(w.name)+(w.me?' · Ты':''):'Место свободно')+'</b><small>'+P.stars+' ⭐ + '+esc(P.label)+(w?(w.paid?' · выдано':' · начисляется'):'')+'</small></span></div>';
      }).join("")+'</div>'+
      '<div class="sq-sec"><div class="sq-h">ОСКОЛКИ</div>'+
      task("open","🎴 Открыть карты","spin")+task("duel","⚔️ Победы картами","duel")+
      task("kn","🛡 Победы рыцарем","kn")+task("dg","🐉 Осколок дракона","dg","На Арену")+
      '<button type="button" class="btn" data-seal-go="conq">Открыть карту Покорения</button>'+
      '<p class="sq-rules">Открытия карт и дуэли без ставки считаются с 08:00 по Минску. У рыцаря и на Арене драконов засчитываются победы над разными игроками с полуночи. Новые победы над разными дикими драконами тоже идут в зачёт. Прошлые бои с дикими драконами восстановить нельзя. Попытки расходуются по обычным правилам. Если у дракона закончились бои или он в походе, добери победы на разных точках Покорения после обновления. Осколки засчитываются автоматически.</p></div>'+
      '<div class="sq-sec"><div class="sq-h">🧩 РУНЫ ИЗ КАНАЛА · '+Math.min(p.rune,need.rune)+'/3</div>'+
      field(0,"Загадка № 1")+field(1,"Загадка № 2")+field(2,"Загадка № 3")+'</div>'+
      '<div class="sq-sec"><div class="sq-h">'+(R.final?'🔓':'🔒')+' ПОСЛЕДНЯЯ ПЕЧАТЬ</div>'+
      (R.final?task("final","Победы тремя разными картами","duel")+
        '<p class="sq-rules">Три разных соперника и три разные характеристики, выбранные перед боем.</p>'+
        task("tap","👆 Тапы в лагере","camp")+field(3,"Финальная загадка"):'<p class="sq-rules">Откроется сегодня. Следи за конкурсом и каналом.</p>')+'</div>'+
      '<p class="sq-rules">Место фиксируется автоматически, когда выполнены все задания. Звёзды — на игровой баланс, сундук — в призы.</p>'+
      '<div class="seal-actions"><button type="button" class="ghost" id="seal-refresh">Обновить прогресс</button><button type="button" class="ghost" id="seal-close">Закрыть</button></div></div>';
    $("seal-close").onclick=closeModal;
    $("seal-refresh").onclick=open;
    sh.querySelectorAll("[data-seal-go]").forEach(b=>b.onclick=()=>{
      closeModal();
      const go=b.dataset.sealGo;
      if(go==="camp")return openCamp();
      if(go==="kn")return window.knOpen?.("duel");
      if(go==="conq")return openConq(true);
      if(go==="dg"){dgSub="arena";setTab("dragon");dgSubDraw();return}
      if(go==="duel"){duMode=0;duRecovery=null;btView="duel";setTab("duel");renderBattle();return}
      setTab("spin");
    });
    sh.querySelectorAll("[data-seal-answer]").forEach(form=>form.onsubmit=async e=>{
      e.preventDefault();const b=form.querySelector("button"),input=form.querySelector("input");
      b.disabled=true;
      try{
        const data=await act("seal_answer",{i:+form.dataset.sealAnswer,answer:input.value});
        if(data&&form.isConnected){toast("✅ Ответ засчитан");draw(data)}
      }finally{if(b.isConnected)b.disabled=false}
    });
  }
  async function open(){
    if(!S||!ONLINE||loading)return;
    loading=true;
    try{const R=await act("seal_get",{});if(R){$("modal").hidden=false;draw(R)}}finally{loading=false}
  }
  setInterval(async()=>{
    const sheet=document.querySelector(".seal-box");
    if(!sheet||$("modal").hidden||loading||sheet.querySelector("input:focus, input:not(:placeholder-shown),button:disabled"))return;
    loading=true;
    try{const R=await act("seal_get",{});if(R&&sheet.isConnected&&!$("modal").hidden&&!sheet.querySelector("input:focus, input:not(:placeholder-shown),button:disabled"))draw(R)}
    finally{loading=false}
  },15000);
  window.sealOpen=open;
  window.sealVisible=visible;
  function banner(){
    if(!S||!ONLINE)return;
    const sp=$("sec-spin"),old=$("seal-slide");
    if(!sp)return;
    if(!visible()){if(old){old.remove();if(typeof evCar==="function")evCar()}return}
    if(old)return;
    if(typeof EVENT_BARS!=="undefined"&&!EVENT_BARS.includes("seal-slide"))EVENT_BARS.unshift("seal-slide");
    const b=document.createElement("button");b.id="seal-slide";b.type="button";b.className="lot-bar";
    b.innerHTML='<i aria-hidden="true">⚔️</i><span><b>Печать Трёх</b><small>Задания · загадки · три призовых места</small></span><em aria-hidden="true">›</em>';
    b.onclick=open;sp.insertBefore(b,sp.firstChild);if(typeof evCar==="function")evCar();
  }
  setInterval(banner,3000);
})();
