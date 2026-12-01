/* 🎅 Вкладка «Дед Мороз»: один Дед Мороз на всю игру дарит подарки трём игрокам в день (01.12–31.12.2026) */
(function(){
const DED_SHOW=[Date.UTC(2026,11,1,5,0),Date.UTC(2027,0,1,21,0)];
const dedVisible=()=>Date.now()>=DED_SHOW[0]&&Date.now()<DED_SHOW[1];
const esc=t=>String(t==null?"":t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const dd=d=>{const [y,m,x]=String(d||"").split("-");return x+"."+m};
let busy=false;
async function dedOpen(a="ded_state",p={}){
  if(typeof ONLINE!=="undefined"&&!ONLINE){toast("Открой игру через Telegram");return}
  if(busy)return;busy=true;let R;try{R=await act(a,p,20000)}finally{busy=false}if(!R)return;
  if(a==="ded_wish")toast("🎅 Желание отправлено Деду Морозу!");
  if(a==="ded_gift")toast("🎁 Подарок вручён!");
  const m=$("modal"),sh=$("msheet");m.hidden=false;
  const O=R.owner,now=Date.now(),dcOnNow=now>=R.dc.at&&now<R.dc.until;
  let h='<div class="box nickbox tkbox dedbox"><small class="tk-k">❄️ ДО НОВОГО ГОДА</small><h3>🎅 Дед Мороз</h3>';
  h+='<div class="ded-one">❗ <b>Дед Мороз один на всю игру.</b> «Ошибка печати» 1 из 1 — второго не будет никогда.</div>';
  if(O){h+='<div class="ded-owner"><i>🎅</i><div><small>Дед Мороз этой зимы</small><b>'+esc(O.name)+'</b><span>каждый день дарит подарки трём игрокам</span></div></div>'}
  else{h+='<div class="ded-owner ded-free"><i>❓</i><div><small>Дед Мороз пока ничей</small><b>Стань им первым!</b><span>'+(dcOnNow?'🌙 Карта дня идёт прямо сейчас — до 00:00 по Минску':'🌙 Карта дня: 1 декабря, 14:30–00:00 по Минску')+'</span></div></div>'+
    '<div class="ded-ways"><div>🎰<b>1 на миллион</b><small>в Особом прокруте карты дня</small></div><div>⭐<b>'+fmtN(R.dc.stars)+'</b><small>в окне «Карта дня»</small></div><div>🪙<b>'+fmtN(R.coin)+'</b><small>купить прямо здесь</small></div></div>'+
    (dcOnNow?'<button type="button" class="craftbtn" id="ded-dc">🌙 Открыть карту дня</button>':'')+
    '<button type="button" class="craftbtn ded-coin" id="ded-coin">🪙 Купить Деда Мороза за '+fmtN(R.coin)+'<small>у тебя '+fmtN(Math.floor((S&&S.cash)||0))+' 🪙</small></button>'}
  h+='<div class="ded-rules"><b>Что делает Дед Мороз</b><p>🎁 Каждый день до 31 декабря выбирает <b>трёх игроков</b> из желаний ниже. Каждому игра дарит <b>'+R.gift.sp+' прокруток и '+R.gift.st+' ⭐</b>, а Дед Мороз может добавить монеты от себя.</p><p>⭐ Сам получает <b>'+R.daily.st+' ⭐ и '+R.daily.sp+' прокруток</b> каждый день.</p><p>🔁 Одному игроку подарок — не чаще раза в 2 дня.</p><p>📭 Если писем нет — Дед Мороз сам решает, кому подарить.</p></div>';
  if(R.isOwner){
    h+='<div class="ded-panel"><b>🎁 Сегодня вручено: '+R.today+' / 3</b>'+(R.today>=3?'<p>Все подарки на сегодня вручены. Завтра — новые три! 🎅</p>':'')+'</div>';
    if(R.today<3){h+='<label class="ag-l">Свои монеты в подарок (необязательно)</label><input id="ded-cash" type="number" min="0" step="100" placeholder="0" inputmode="numeric">';
      h+=(R.list&&R.list.length?'<b class="ag-l">📜 Письма Деду Морозу</b>'+R.list.map(w=>'<div class="ded-w"><div><b>'+esc(w.name)+'</b><p>'+esc(w.text)+'</p></div><button type="button" class="mini2 ded-g" data-u="'+w.uid+'" data-n="'+esc(w.name)+'">🎁 Подарить</button></div>').join(""):'<p class="cln">📭 Писем пока нет — подари тому, кого выберешь сам 👇</p>')+
        '<label class="ag-l">🎅 Подарить по своему выбору — впиши ник игрока</label><div class="ded-nk"><input id="ded-nick" maxlength="30" placeholder="ник игрока"><button type="button" class="mini2" id="ded-ng">🎁 Подарить</button></div>'}
  }else{
    h+='<div class="ded-panel"><b>✍️ Хочу подарок от Деда Мороза</b>';
    if(R.lastGift)h+='<p class="pc-ok">🎁 Последний подарок ты получил '+dd(R.lastGift)+'.</p>';
    h+='<p class="cln">Напиши, почему подарок должен достаться именно тебе. Дед Мороз читает все желания и сам выбирает троих в день.</p>'+
      '<textarea id="ded-t" maxlength="200" rows="3" placeholder="Например: играю каждый день и мечтаю собрать всю Скандинавию…">'+esc(R.wish?R.wish.text:"")+'</textarea>'+
      '<button type="button" class="craftbtn" id="ded-send">'+(R.wish?'✏️ Обновить желание':'🎅 Отправить желание')+'</button>'+(R.wish?'<small class="cln">Твоё желание ждёт Деда Мороза ✅</small>':'')+'</div>';
  }
  h+='<p class="cln">Желаний сейчас: <b>'+fmtN(R.wishes)+'</b></p>';
  if(R.feed&&R.feed.length)h+='<h4>🎁 Последние подарки</h4>'+R.feed.slice(0,12).map(g=>'<div class="ded-f"><span>'+dd(g.day)+'</span><b>'+esc(g.name)+'</b><em>'+R.gift.sp+' 🎴 + '+R.gift.st+' ⭐'+(g.cash?' + '+fmtN(g.cash)+' 🪙':'')+'</em></div>').join("");
  h+='<button type="button" class="ghost" id="ded-x">Закрыть</button></div>';
  sh.innerHTML=h;
  $("ded-x").onclick=closeModal;
  const dc=$("ded-dc");if(dc)dc.onclick=()=>{closeModal();if(typeof dcOpen==="function")dcOpen();else if(typeof openDc==="function")openDc()};
  const coin=$("ded-coin");if(coin)coin.onclick=async()=>{if(!confirm("Купить Деда Мороза за "+fmtN(R.coin)+" 🪙? Он один на всю игру."))return;coin.disabled=true;const r=await act("ded_buy",{},20000);coin.disabled=false;if(r&&r.card){toast("🎅 Теперь ты — Дед Мороз!");dedOpen()}};
  const send=$("ded-send");if(send)send.onclick=()=>{const t=$("ded-t").value.trim();if(t.length<10){toast("Напиши хотя бы пару слов");return}dedOpen("ded_wish",{text:t})};
  const ng=$("ded-ng");if(ng)ng.onclick=()=>{const n=($("ded-nick").value||"").trim();if(n.length<2){toast("Впиши ник игрока");return}const cash=Math.max(0,Math.floor(+($("ded-cash")&&$("ded-cash").value)||0));
    if(!confirm("Подарить подарок игроку «"+n+"»?"+(cash?"\nПлюс "+fmtN(cash)+" 🪙 от тебя.":"")))return;dedOpen("ded_gift",{nick:n,cash})};
  sh.querySelectorAll(".ded-g").forEach(b=>b.onclick=()=>{const cash=Math.max(0,Math.floor(+($("ded-cash")&&$("ded-cash").value)||0));
    if(!confirm("Подарить подарок игроку "+b.dataset.n+"?"+(cash?"\nПлюс "+fmtN(cash)+" 🪙 от тебя.":"")))return;dedOpen("ded_gift",{uid:+b.dataset.u,cash})});
}
window.dedOpen=dedOpen;window.dedVisible=dedVisible;
function dedBar(){const sp=$("sec-spin");if(!sp||typeof S==="undefined"||!S)return;
  if(!dedVisible()){$("ded-slide")&&$("ded-slide").remove();return}
  if($("ded-slide"))return;const b=document.createElement("button");b.type="button";b.id="ded-slide";b.className="lot-bar";
  b.innerHTML='<i aria-hidden="true">🎅</i><span><b>Дед Мороз</b><small>один на всю игру · загадай желание и получи подарок</small></span><em aria-hidden="true">›</em>';
  b.onclick=()=>dedOpen();sp.appendChild(b);if(typeof evCar==="function")evCar()}
setInterval(dedBar,3000);
{const q=(()=>{try{return new URLSearchParams(location.search).get("startapp")||(tg&&tg.initDataUnsafe&&tg.initDataUnsafe.start_param)||""}catch(e){return ""}})();
 if((q==="dedm"||new URLSearchParams(location.search).has("dedm"))&&dedVisible()){const tm=setInterval(()=>{if(typeof S==="undefined"||!S||$("boot"))return;clearInterval(tm);dedOpen()},500)}}
})();
