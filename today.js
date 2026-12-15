/* 📅 16.12.2026: экран «Сегодня» — что забрать, что сделать, что скоро. Плюс знамение дня, сундук дня 1 из 3 и странствующий торговец. */
(function(){
const nf=n=>typeof fmtN==="function"?fmtN(n):String(n);
const hm=t=>new Date(t+3*36e5).toISOString().slice(11,16);
let lastAll=null;
const przTxt=P=>P.sp?"🎴 +"+P.sp+" прокруток":P.cash?"🪙 +"+nf(P.cash):P.guar?"💎 гарантия эпика":P.dsh?"🐉 +"+P.dsh+" чешуи":"?";
function soon(){const now=NOW(),d=new Date(now+3*36e5).toISOString().slice(0,10),at=(h,m)=>Date.parse(d+"T00:00:00Z")-3*36e5+h*36e5+(m||0)*6e4;
  const L=[[at(19),"🌋 Мировой босс"],[at(21),"🏟 Арена (по расписанию)"],[at(24),"🔄 Новый день: сундук дня, колесо, попытки"]];
  const W=wtrNow(now);if(!W.at&&W.next)L.push([W.next,"🧳 Странствующий торговец"]);
  return L.filter(x=>x[0]>now).sort((a,b)=>a[0]-b[0]).slice(0,4)}
function html(){const now=NOW(),O=omenOf(now),D3s=S.d3&&S.d3.d===today(now+3*36e5)?S.d3:null,W=wtrNow(now),D=day(S,now),td=TASKS.filter((T,i)=>D.got.includes(i)).length;
  let h='<div class="box td-o"><small>🔮 ЗНАМЕНИЕ ДНЯ</small><b>'+O.ic+' '+O.n+'</b><span>'+O.d+' — весь день для всех</span></div>';
  h+='<div class="box"><h3>🎁 Забрать</h3><p class="cln">Замок, Зал славы, оруженосец, серия входов, VIP-сундук, гнездо и подарок дракона, Час подарков, награда цитадели — одной кнопкой.</p><button type="button" class="craftbtn" data-all="1">🎁 Забрать всё</button>'+
    (lastAll?(lastAll.length?'<div class="td-got">'+lastAll.map(x=>'<div>'+x.n+': '+[x.g?"+"+nf(x.g)+" 🪙":"",x.sp?"+"+x.sp+" 🎴":"",x.sh?"+"+x.sh+" чешуи":""].filter(Boolean).join(" ")+'</div>').join("")+'</div>':'<p class="cln">Пока всё собрано — загляни позже</p>'):'')+'</div>';
  h+='<div class="box"><h3>🎁 Сундук дня</h3>'+(D3s?'<div class="td-3">'+D3s.L.map((P,i)=>'<div class="td-c'+(i===D3s.i?" on":"")+'"><i>'+(i===D3s.i?"✅":"📦")+'</i><small>'+przTxt(P)+'</small></div>').join("")+'</div><p class="cln">Новые три сундука — завтра</p>':
    '<p class="cln">Выбери один из трёх — в остальных тоже что-то было</p><div class="td-3">'+[0,1,2].map(i=>'<button type="button" class="td-c" data-d3="'+i+'"><i>🎁</i><small>Сундук '+(i+1)+'</small></button>').join("")+'</div>')+'</div>';
  h+='<div class="box"><h3>🧳 Странствующий торговец</h3>'+(W.at?'<p class="cln">Уйдёт в '+hm(W.end)+' по Минску. Каждый товар — один раз за визит</p>'+W.goods.map(g=>{const got=S.wtr&&S.wtr.at===W.at&&S.wtr.got.includes(g.k);return '<div class="cit-r"><span class="cit-ic">'+g.ic+'</span><div><b>'+g.n+'</b></div><button type="button" class="mini2" data-wtr="'+g.k+'"'+(got||(S.cash||0)<g.cash?' disabled':'')+'>'+(got?"куплено":nf(g.cash)+" 🪙")+'</button></div>'}).join(""):
    '<p class="cln">Сейчас его нет. '+(W.next?'Придёт сегодня в '+hm(W.next)+' по Минску на 30 минут':'Сегодня он уже был — завтра снова')+'</p>')+'</div>';
  h+='<div class="box"><h3>✅ Сделать</h3><div class="cit-r"><span class="cit-ic">🎯</span><div><b>Задания дня: '+td+' из '+TASKS.length+'</b><small>За задания — прокрутки и сундуки</small></div><button type="button" class="mini2" data-go="quest">Открыть</button></div>'+
    '<div class="cit-r"><span class="cit-ic">⛏</span><div><b>Подземелье</b><small>попыток сегодня: '+(typeof dunTries==="function"?Math.max(0,dunTries(S)-((S.dun&&S.dun.d===today(now))?(S.dun.n|0):0)):"—")+'</small></div><button type="button" class="mini2" data-go="dun">Вниз</button></div>'+
    '<div class="cit-r"><span class="cit-ic">🎡</span><div><b>Колесо фортуны</b><small>'+(S.wheelDay===today(now)?"уже крутилось":"ждёт тебя")+'</small></div><button type="button" class="mini2" data-go="wheel">Крутить</button></div></div>';
  h+='<div class="box"><h3>⏰ Скоро</h3>'+soon().map(([t,n])=>'<div class="cit-r"><span class="cit-ic">🕒</span><div><b>'+n+'</b><small>в '+hm(t)+' по Минску</small></div></div>').join("")+'</div>';
  return h}
function draw(){const sh=$("msheet"),r=sh&&sh.querySelector(".td-root");if(!r||$("modal").hidden)return;r.innerHTML=html()}
async function click(e){const t=e.target.closest("button");if(!t||t.disabled)return;
  if(t.dataset.all){t.disabled=true;const r=await act("today_all");if(r){lastAll=r.got||[];if(lastAll.length){sfx.coin&&sfx.coin();hapN&&hapN("success")}updCash&&updCash()}draw();return}
  if(t.dataset.d3){t.disabled=true;const r=await act("day3",{i:+t.dataset.d3});if(r){sfx.fanfare&&sfx.fanfare();toast("🎁 "+przTxt(r.L[r.i]));updCash&&updCash()}draw();return}
  if(t.dataset.wtr){t.disabled=true;const r=await act("wtr_buy",{k:t.dataset.wtr});if(r){sfx.coin&&sfx.coin();toast("🧳 Куплено!");updCash&&updCash()}draw();return}
  if(t.dataset.go){closeModal();if(t.dataset.go==="dun")return window.dunOpen&&window.dunOpen();if(typeof menuGo==="function")menuGo(t.dataset.go);return}}
function open(){if(!S)return;lastAll=null;const m=$("modal"),sh=$("msheet");m.hidden=false;sh.innerHTML='<div class="td-root"></div><button type="button" class="ghost" id="td-x">Закрыть</button>';sh.querySelector(".td-root").onclick=click;$("td-x").onclick=()=>closeModal();draw()}
window.todayOpen=open;
/* 👛 КОШЕЛЁК: нажми на золото в шапке — все ресурсы: сколько есть, где добыть, куда потратить */
function wallet(){if(!S)return;const D=S.dg||{},m=$("modal"),sh=$("msheet");m.hidden=false;
  const R=[["🪙","Золото",S.cash,"Лагерь, бои, Зал славы, Замок, Подземелье, колесо, Земли Покорения","прокачка и сброс карт, Таверна, торговец, казна клана, рынок"],
    ["⭐","Звёзды на балансе",S.starBal!=null?S.starBal:(S.star_bal||0),"конкурсы, раздачи, пополнение","любые покупки в Сокровищнице"],
    ["🎴","Прокрутки",S.spins,"каждые 2 часа, задания, сундук дня, колесо, промокоды, Храм цитадели","открытие карт"],
    ["💎","Гарантия эпика",S.guar||0,"колесо, сундук дня, торговец","следующая карта — эпик и выше"],
    ["🐉","Чешуя дракона",D.sh||0,"победы, желания, гнездо, походы","сундуки дракона, улучшение вещей, смена стихии"],
    ["✨","Осколки редких вещей",D.shd||0,"Королевский, Звёздный, Божественный сундуки","мифическая вещь на выбор"],
    ["🛡","Снаряжение карт",((S.dun||{}).inv||[]).length,"Подземелье, торговец","+3…22% ко всем характеристикам карты"]];
  sh.innerHTML='<div class="box"><h3>👛 Кошелёк</h3>'+R.map(([ic,n,v,src,use])=>'<div class="cit-r"><span class="cit-ic">'+ic+'</span><div><b>'+n+': '+nf(v||0)+'</b><small>📥 '+src+'</small><small>📤 '+use+'</small></div></div>').join("")+'</div><button type="button" class="ghost" id="wl-x">Закрыть</button>';$("wl-x").onclick=()=>closeModal()}
window.walletOpen=wallet;
{const c=$("cash");const cur=c&&c.closest(".cur");if(cur){cur.style.cursor="pointer";cur.addEventListener("click",wallet)}}
try{if(typeof MENU_GROUPS!=="undefined")MENU_GROUPS[0][1].unshift({k:"today",ic:"📅",n:"Сегодня",c:["#ffe066","#d0302a"]})}catch(e){}
if(typeof menuGo==="function"){const _mg=menuGo;menuGo=function(k){if(k==="today"){try{menuClose()}catch(e){}return open()}return _mg.apply(this,arguments)}}
/* кнопка «Сегодня» на главном экране */
function pin(){const sp=$("sec-spin");if(!sp||!S||sp.querySelector(".td-pin"))return;const b=document.createElement("button");b.type="button";b.className="td-pin";b.onclick=open;sp.prepend(b);upd()}
function upd(){const b=document.querySelector(".td-pin");if(!b||!S)return;const O=omenOf(NOW()),W=wtrNow(NOW()),d3=!(S.d3&&S.d3.d===today(NOW()+3*36e5));
  b.innerHTML='<b>📅 Сегодня</b><span>'+O.ic+' '+O.n+(d3?' · 🎁 сундук дня ждёт':'')+(W.at?' · 🧳 торговец здесь':'')+'</span>'}
const tm=setInterval(()=>{if(typeof S!=="undefined"&&S&&!$("boot")){pin();upd()}},4000);
})();
