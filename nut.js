/* 🥜 Вкладка «Щелкунчик»: «Волшебный орех» — игроки шлют орехи с желанием, хозяин Щелкунчика каждый день до Нового года
   раскалывает три (с каждого экземпляра): игроку 30 прокруток, хозяину +10 за орех (10.12–31.12.2026) */
(function(){
const NUT_SHOW=[Date.UTC(2026,11,10,5,0),Date.UTC(2027,0,1,21,0)];
const nutVisible=()=>Date.now()>=NUT_SHOW[0]&&Date.now()<NUT_SHOW[1];
const esc=t=>String(t==null?"":t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const dd=d=>{const [y,m,x]=String(d||"").split("-");return x+"."+m};
let busy=false;
async function nutOpen(a="nut_state",p={}){
  if(typeof ONLINE!=="undefined"&&!ONLINE){toast("Открой игру через Telegram");return}
  if(busy)return;busy=true;let R;try{R=await act(a,p,20000)}finally{busy=false}if(!R)return;
  if(a==="nut_wish")toast("🥜 Орех с желанием отправлен Щелкунчику!");
  if(a==="nut_gift")toast("🥜 Орех расколот — подарок вручён! Тебе +"+R.gift.own+" прокруток");
  const m=$("modal"),sh=$("msheet");m.hidden=false;
  const now=Date.now(),dcOnNow=now>=R.dc.at&&now<R.dc.until,O=R.owners||[];
  let h='<div class="box nickbox tkbox dedbox nutbox"><small class="tk-k">🥜 ДО НОВОГО ГОДА</small><h3>🥜 Щелкунчик</h3>';
  if(O.length)h+=O.map(o=>'<div class="ded-owner"><i>🥜</i><div><small>Щелкунчик № '+o.no+'/2</small><b>'+esc(o.name)+'</b><span>сегодня осталось орехов: '+o.left+' из '+R.gift.n+'</span></div></div>').join("");
  else h+='<div class="ded-owner ded-free"><i>❓</i><div><small>Щелкунчик пока ничей</small><b>'+(dcOnNow?'Карта дня идёт прямо сейчас!':now<R.dc.at?'Карта дня 10 декабря, 18:00–23:59':'Хозяина нет — орехи ждут')+'</b><span>2 экземпляра: за ⭐ и в Особом прокруте</span></div></div>'+
    (dcOnNow?'<button type="button" class="craftbtn" id="nut-dc">🌙 Открыть карту дня</button>':'');
  h+='<div class="ded-rules"><b>«Волшебный орех»</b><p>🥜 Игроки шлют Щелкунчику орехи с желанием. Каждый день до 31 декабря хозяин раскалывает <b>три ореха</b> — каждому из этих игроков <b>'+R.gift.sp+' прокруток</b>.</p><p>👑 За каждый расколотый орех сам хозяин получает <b>+'+R.gift.own+' прокруток</b> — до +'+R.gift.own*R.gift.n+' в день.</p><p>🔁 Одному игроку — не чаще раза в 2 дня.</p></div>';
  if(R.isOwner){
    h+='<div class="ded-panel"><b>🥜 Сегодня расколото: '+R.today+' / '+R.max+'</b>'+(R.today>=R.max?'<p>Все орехи на сегодня расколоты. Завтра — новые! 🥜</p>':'')+'</div>';
    if(R.today<R.max){
      h+=(R.list&&R.list.length?'<b class="ag-l">🥜 Орехи с желаниями</b>'+R.list.map(w=>'<div class="ded-w"><div><b>'+esc(w.name)+'</b><p>'+esc(w.text)+'</p></div><button type="button" class="mini2 nut-g" data-u="'+w.uid+'" data-n="'+esc(w.name)+'">🥜 Расколоть</button></div>').join(""):'<p class="cln">📭 Орехов пока нет — подари тому, кого выберешь сам 👇</p>')+
        '<label class="ag-l">🥜 Подарить по своему выбору — впиши ник игрока</label><div class="ded-nk"><input id="nut-nick" maxlength="30" placeholder="ник игрока"><button type="button" class="mini2" id="nut-ng">🥜 Расколоть</button></div>'}
  }else if(R.on){
    h+='<div class="ded-panel"><b>🥜 Орех с желанием</b>';
    if(R.lastGift)h+='<p class="pc-ok">🎁 Последний раз твой орех раскололи '+dd(R.lastGift)+'.</p>';
    h+='<p class="cln">Загадай желание и отправь орех. Хозяин Щелкунчика читает все желания и сам выбирает, чей орех расколоть.</p>'+
      '<textarea id="nut-t" maxlength="200" rows="3" placeholder="Например: хочу собрать всю коллекцию эпохи викингов…">'+esc(R.wish?R.wish.text:"")+'</textarea>'+
      '<button type="button" class="craftbtn" id="nut-send">'+(R.wish?'✏️ Изменить желание':'🥜 Отправить орех')+'</button>'+(R.wish?'<small class="cln">Твой орех ждёт Щелкунчика ✅</small>':'')+'</div>';
  }
  h+='<p class="cln">Орехов сейчас: <b>'+fmtN(R.wishes)+'</b></p>';
  if(R.feed&&R.feed.length)h+='<h4>🥜 Последние расколотые орехи</h4>'+R.feed.slice(0,12).map(g=>'<div class="ded-f"><span>'+dd(g.day)+'</span><b>'+esc(g.name)+'</b><em>'+R.gift.sp+' 🎴</em></div>').join("");
  h+='<button type="button" class="ghost" id="nut-x">Закрыть</button></div>';
  sh.innerHTML=h;
  $("nut-x").onclick=closeModal;
  const dc=$("nut-dc");if(dc)dc.onclick=()=>{closeModal();if(typeof dcOpen==="function")dcOpen()};
  const send=$("nut-send");if(send)send.onclick=()=>{const t=$("nut-t").value.trim();if(t.length<10){toast("Напиши хотя бы пару слов");return}nutOpen("nut_wish",{text:t})};
  const ng=$("nut-ng");if(ng)ng.onclick=()=>{const n=($("nut-nick").value||"").trim().replace(/^@/,"");if(n.length<2){toast("Впиши ник игрока");return}
    if(!confirm("Расколоть орех игрока «"+n+"» — подарить "+R.gift.sp+" прокруток?"))return;nutOpen("nut_gift",{nick:n})};
  sh.querySelectorAll(".nut-g").forEach(b=>b.onclick=()=>{if(!confirm("Расколоть орех игрока "+b.dataset.n+" — подарить "+R.gift.sp+" прокруток?"))return;nutOpen("nut_gift",{uid:+b.dataset.u})});
}
window.nutOpen=nutOpen;window.nutVisible=nutVisible;
function nutBar(){const sp=$("sec-spin");if(!sp||typeof S==="undefined"||!S)return;
  if(!nutVisible()){$("nut-slide")&&$("nut-slide").remove();return}
  if($("nut-slide"))return;const b=document.createElement("button");b.type="button";b.id="nut-slide";b.className="lot-bar";
  b.innerHTML='<i aria-hidden="true">🥜</i><span><b>Щелкунчик</b><small>отправь орех с желанием — он дарит по 30 прокруток</small></span><em aria-hidden="true">›</em>';
  b.onclick=()=>nutOpen();sp.appendChild(b);if(typeof evCar==="function")evCar()}
setInterval(nutBar,3000);
{const q=(()=>{try{return new URLSearchParams(location.search).get("startapp")||(tg&&tg.initDataUnsafe&&tg.initDataUnsafe.start_param)||""}catch(e){return ""}})();
 if(q==="nut"&&nutVisible()){const tm=setInterval(()=>{if(typeof S==="undefined"||!S||$("boot"))return;clearInterval(tm);nutOpen()},500)}}
})();
