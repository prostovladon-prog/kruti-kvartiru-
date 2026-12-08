/* ❄️ Вкладка «Снегурочка»: как у Деда Мороза — игроки пишут письма, хозяин Снегурочки каждый день до Нового года
   выбирает троих (с каждого экземпляра) и дарит по 30 прокруток (09.12–31.12.2026) */
(function(){
const SNOW_SHOW=[Date.UTC(2026,11,9,5,0),Date.UTC(2027,0,1,21,0)];
const snowVisible=()=>Date.now()>=SNOW_SHOW[0]&&Date.now()<SNOW_SHOW[1];
const esc=t=>String(t==null?"":t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const dd=d=>{const [y,m,x]=String(d||"").split("-");return x+"."+m};
let busy=false;
async function snowOpen(a="snow_state",p={}){
  if(typeof ONLINE!=="undefined"&&!ONLINE){toast("Открой игру через Telegram");return}
  if(busy)return;busy=true;let R;try{R=await act(a,p,20000)}finally{busy=false}if(!R)return;
  if(a==="snow_wish")toast("❄️ Письмо отправлено Снегурочке!");
  if(a==="snow_gift")toast("🎁 Подарок Снегурочки вручён!");
  const m=$("modal"),sh=$("msheet");m.hidden=false;
  const now=Date.now(),dcOnNow=now>=R.dc.at&&now<R.dc.until,O=R.owners||[];
  let h='<div class="box nickbox tkbox dedbox snowbox"><small class="tk-k">❄️ ДО НОВОГО ГОДА</small><h3>❄️ Снегурочка</h3>';
  if(O.length)h+=O.map(o=>'<div class="ded-owner"><i>❄️</i><div><small>Снегурочка № '+o.no+'/2</small><b>'+esc(o.name)+'</b><span>сегодня осталось подарков: '+o.left+' из '+R.gift.n+'</span></div></div>').join("");
  else h+='<div class="ded-owner ded-free"><i>❓</i><div><small>Снегурочка пока ничья</small><b>'+(dcOnNow?'Карта дня идёт прямо сейчас!':'Карта дня 9 декабря, 18:00–23:59')+'</b><span>2 экземпляра: за ⭐ и в Особом прокруте</span></div></div>'+
    (dcOnNow?'<button type="button" class="craftbtn" id="snow-dc">🌙 Открыть карту дня</button>':'');
  h+='<div class="ded-rules"><b>Что делает Снегурочка</b><p>🎁 Каждый день до 31 декабря её хозяин выбирает <b>трёх игроков</b> из писем ниже и дарит каждому <b>'+R.gift.sp+' прокруток</b>.</p><p>🔁 Одному игроку подарок — не чаще раза в 2 дня.</p><p>📭 Если писем нет — хозяин сам решает, кому подарить.</p></div>';
  if(R.isOwner){
    h+='<div class="ded-panel"><b>🎁 Сегодня вручено: '+R.today+' / '+R.max+'</b>'+(R.today>=R.max?'<p>Все подарки на сегодня вручены. Завтра — новые! ❄️</p>':'')+'</div>';
    if(R.today<R.max){
      h+=(R.list&&R.list.length?'<b class="ag-l">📜 Письма Снегурочке</b>'+R.list.map(w=>'<div class="ded-w"><div><b>'+esc(w.name)+'</b><p>'+esc(w.text)+'</p></div><button type="button" class="mini2 snow-g" data-u="'+w.uid+'" data-n="'+esc(w.name)+'">🎁 Подарить</button></div>').join(""):'<p class="cln">📭 Писем пока нет — подари тому, кого выберешь сам 👇</p>')+
        '<label class="ag-l">❄️ Подарить по своему выбору — впиши ник игрока</label><div class="ded-nk"><input id="snow-nick" maxlength="30" placeholder="ник игрока"><button type="button" class="mini2" id="snow-ng">🎁 Подарить</button></div>'}
  }else if(R.on){
    h+='<div class="ded-panel"><b>✍️ Письмо Снегурочке</b>';
    if(R.lastGift)h+='<p class="pc-ok">🎁 Последний подарок Снегурочки ты получил '+dd(R.lastGift)+'.</p>';
    h+='<p class="cln">Напиши, почему подарок должен достаться именно тебе. Хозяин Снегурочки читает все письма и сам выбирает, кому подарить.</p>'+
      '<textarea id="snow-t" maxlength="200" rows="3" placeholder="Например: коплю на Ошибку печати и каждый день кручу карты…">'+esc(R.wish?R.wish.text:"")+'</textarea>'+
      '<button type="button" class="craftbtn" id="snow-send">'+(R.wish?'✏️ Обновить письмо':'❄️ Отправить письмо')+'</button>'+(R.wish?'<small class="cln">Твоё письмо ждёт Снегурочку ✅</small>':'')+'</div>';
  }
  h+='<p class="cln">Писем сейчас: <b>'+fmtN(R.wishes)+'</b></p>';
  if(R.feed&&R.feed.length)h+='<h4>🎁 Последние подарки</h4>'+R.feed.slice(0,12).map(g=>'<div class="ded-f"><span>'+dd(g.day)+'</span><b>'+esc(g.name)+'</b><em>'+R.gift.sp+' 🎴</em></div>').join("");
  h+='<button type="button" class="ghost" id="snow-x">Закрыть</button></div>';
  sh.innerHTML=h;
  $("snow-x").onclick=closeModal;
  const dc=$("snow-dc");if(dc)dc.onclick=()=>{closeModal();if(typeof dcOpen==="function")dcOpen()};
  const send=$("snow-send");if(send)send.onclick=()=>{const t=$("snow-t").value.trim();if(t.length<10){toast("Напиши хотя бы пару слов");return}snowOpen("snow_wish",{text:t})};
  const ng=$("snow-ng");if(ng)ng.onclick=()=>{const n=($("snow-nick").value||"").trim().replace(/^@/,"");if(n.length<2){toast("Впиши ник игрока");return}
    if(!confirm("Подарить "+R.gift.sp+" прокруток игроку «"+n+"»?"))return;snowOpen("snow_gift",{nick:n})};
  sh.querySelectorAll(".snow-g").forEach(b=>b.onclick=()=>{if(!confirm("Подарить "+R.gift.sp+" прокруток игроку "+b.dataset.n+"?"))return;snowOpen("snow_gift",{uid:+b.dataset.u})});
}
window.snowOpen=snowOpen;window.snowVisible=snowVisible;
function snowBar(){const sp=$("sec-spin");if(!sp||typeof S==="undefined"||!S)return;
  if(!snowVisible()){$("snow-slide")&&$("snow-slide").remove();return}
  if($("snow-slide"))return;const b=document.createElement("button");b.type="button";b.id="snow-slide";b.className="lot-bar";
  b.innerHTML='<i aria-hidden="true">❄️</i><span><b>Снегурочка</b><small>напиши ей письмо — она дарит по 30 прокруток</small></span><em aria-hidden="true">›</em>';
  b.onclick=()=>snowOpen();sp.appendChild(b);if(typeof evCar==="function")evCar()}
setInterval(snowBar,3000);
{const q=(()=>{try{return new URLSearchParams(location.search).get("startapp")||(tg&&tg.initDataUnsafe&&tg.initDataUnsafe.start_param)||""}catch(e){return ""}})();
 if(q==="snow"&&snowVisible()){const tm=setInterval(()=>{if(typeof S==="undefined"||!S||$("boot"))return;clearInterval(tm);snowOpen()},500)}}
})();
