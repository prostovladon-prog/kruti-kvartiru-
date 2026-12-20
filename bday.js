/* 🎂 20.12: «Воинам Эпох — 2 месяца!» — праздничная вкладка: письмо от админа Влада, что нового в большом обновлении,
   «Подарок игре» (game_gift — добровольно, без игровых наград, звёзды идут на развитие игры). Открывается сама один раз, дальше — кнопка в «Ещё». */
(function(){
const FROM=Date.UTC(2026,11,19,21),TO=Date.UTC(2027,0,10,21);
const now=()=>typeof NOW==="function"?NOW():Date.now();
const online=()=>typeof ONLINE!=="undefined"&&ONLINE;
const on=()=>online()&&now()>=FROM&&now()<TO;
const NEW=[["🌟","Вознесение карт","после 5-го сброса — до V, «Ошибки печати» до X"],["🔥","Горнило","лишние карты → Эссенция эпохи"],["🧭","Экспедиции","отряды по эпохам → копии героев"],
  ["👹","Нашествие","весь сервер против Пепельного легиона"],["🏆","Ранговая лига","отряд защиты и 8 атак в день"],["👑","Династия","ступени за богатство коллекции"],
  ["🏛","Эпоха недели","герои эпохи сильнее в PvE"],["🏅","Конкурсы дня","2 новых конкурса каждый день"],["🗡","Последний герой","выживание на весь день"],
  ["❓","Тайные герои","кто первым откроет — получит 1 из 1"],["🌱","Путь новичка","7 дней наград и ускоритель ×2"],["✨","Искры кузни","гарантия «Золотой» и «Ошибки ковки»"],
  ["👹🧭","Две новые эпохи","«Пепельный легион» и «Эпоха открытий» — 16 героев"],["🛡","Новые сеты рыцаря","Нашествие, Лига, Династия"],["🔒","Замок на карту","и 3 сброса за 7 дней"]];
function draw(){const m=document.getElementById("modal"),sh=document.getElementById("msheet");if(!m||!sh)return;m.hidden=false;
  let h='<div class="box bday"><div class="bd-top"><i>🎂</i><h3>Воинам Эпох — 2 месяца!</h3><small>20 декабря 2026</small></div>';
  h+='<div class="bd-letter"><p>Друзья, привет! Это Влад — админ «Воинов Эпох».</p>'+
     '<p>Ровно два месяца назад игра была маленькой крутилкой карточек. Сегодня в ней Рыцари и Драконы, кланы и Цитадели, Башня, Арена, Покорение эпох — и всё это выросло из ваших идей, ваших сообщений в чате и даже ваших найденных багов.</p>'+
     '<p>Спасибо каждому, кто крутил карты, бился на Арене, держал оборону клана и звал друзей. Вы делаете эту игру живой. Без вас её бы просто не было.</p>'+
     '<p>К дню рождения мы выпустили самое большое обновление за всё время — посмотрите ниже, что появилось. И это только начало.</p>'+
     '<p class="bd-sign">С благодарностью,<br><b>Влад</b>, админ «Воинов Эпох» ⚔️</p></div>';
  h+='<h4 class="bd-h">🎁 Что нового</h4><div class="bd-new">'+NEW.map(([i,n,d])=>'<div><i>'+i+'</i><span><b>'+n+'</b><small>'+d+'</small></span></div>').join("")+'</div>';
  h+='<h4 class="bd-h">💝 Подарок игре на день рождения</h4><p class="bd-p">Если хочешь поддержать игру — сделай ей подарок. Все звёзды идут на развитие «Воинов Эпох»: новых героев, эпохи и ивенты. Это добровольно и <b>без игровых наград</b> — просто спасибо от тебя игре.</p>';
  h+='<div class="bd-gift">'+[25,50,100,250,500].map(n=>'<button type="button" class="bd-n" data-n="'+n+'">'+n+' ⭐</button>').join("")+'</div><div class="bd-row"><input id="bd-n" type="number" min="1" step="1" value="50" inputmode="numeric"><button type="button" class="craftbtn" id="bd-go">🎁 Подарить</button></div>';
  h+='<button type="button" class="craftbtn" id="bd-rules" style="width:100%;margin-bottom:8px">📖 Правила обновления — что, где и как</button><button type="button" class="ghost" id="bd-x">Спасибо, к игре!</button></div>';sh.innerHTML=h;
  const inp=document.getElementById("bd-n");
  sh.querySelectorAll(".bd-n").forEach(b=>b.onclick=()=>{inp.value=b.dataset.n;sh.querySelectorAll(".bd-n").forEach(x=>x.classList.toggle("on",x===b))});
  document.getElementById("bd-go").onclick=()=>{const n=Math.floor(+inp.value||0);if(!(n>=1))return toast("Введи сумму от 1 ⭐");try{buyItem({item:"game_gift",n})}catch(e){}};
  document.getElementById("bd-x").onclick=()=>{try{closeModal()}catch(e){m.hidden=true}};{const r=document.getElementById("bd-rules");if(r)r.onclick=()=>{try{closeModal()}catch(e){m.hidden=true}if(window.rules2m)rules2m()}}
  try{if(typeof burst==="function")burst(3)}catch(e){}}
function open(){if(!on())return;try{if(typeof menuClose==="function")menuClose()}catch(e){}draw()}
window.bdayOpen=open;window.bdayDraw=draw;
{const mg=window.menuGo;if(typeof mg==="function")window.menuGo=menuGo=function(k){if(k!=="bday")return mg.apply(this,arguments);open()}}
{const mo=window.menuOpen;if(typeof mo==="function")window.menuOpen=menuOpen=function(){const x=mo.apply(this,arguments);try{const box=document.querySelector("#drw .drw-b");if(on()&&box&&!box.querySelector("[data-go=bday]")){const b=document.createElement("button");b.type="button";b.className="drw-ban";b.dataset.go="bday";b.style.background="linear-gradient(135deg,#d6336c,#7a1fa8)";b.innerHTML='<i>🎂</i><span><b>Нам 2 месяца!</b><small>Письмо от админа · что нового · подарок игре</small></span><em>›</em>';box.insertBefore(b,box.firstChild)}}catch(e){}return x}}
/* сам открывается один раз — через несколько секунд после входа, когда игра загрузилась */
let tries=0;const boot=setInterval(()=>{if(++tries>60){clearInterval(boot);return}if(!on()||typeof S==="undefined"||!S||!S.cards)return;clearInterval(boot);
  try{if(localStorage.getItem("bday2seen")==="1")return;let sp="";try{sp=window.Telegram?.WebApp?.initDataUnsafe?.start_param||""}catch(e){}
    setTimeout(()=>{const m=document.getElementById("modal");if(m&&!m.hidden&&sp!=="bday")return;localStorage.setItem("bday2seen","1");open()},sp==="bday"?900:6000)}catch(e){}},500);
})();
