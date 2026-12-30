/* ===================== Меню «Ещё»: шторка со всеми разделами + быстрые плитки на главной =====================
   Нижняя панель: Крутить · Карты · Бой · Дракон · Рынок · Ещё. Всё остальное — в шторке. */
/* ---------- разовые окна: «уже видел» хранится и в аккаунте, а не только в браузере — чтобы не показывать снова на другом устройстве или после очистки Telegram ---------- */
{const SYNC=k=>/^we-(don1|big-|dgann1)/.test(k),gi=Storage.prototype.getItem,si=Storage.prototype.setItem,sent=new Set();
  Storage.prototype.getItem=function(k){const v=gi.call(this,k);if(v==null&&SYNC(k)&&typeof S!=="undefined"&&S&&(S.seen||[]).includes(k))return "1";return v};
  Storage.prototype.setItem=function(k,v){si.call(this,k,v);if(SYNC(k)&&!sent.has(k)&&typeof S!=="undefined"&&S&&ONLINE&&!(S.seen||[]).includes(k)){sent.add(k);(S.seen=S.seen||[]).push(k);try{act("seen",{k})}catch(e){}}}}
const MENU_GROUPS=[
 ["⚔️ Сражения и задания",[
  {k:"wboss",ic:"🌋",n:"Мировой босс",c:["#ffb07a","#a8300a"]},
  {k:"quest",ic:"🎯",n:"Задания",c:["#7ee89a","#1e8a4a"]},
  {k:"dcard",ic:"🌙",n:"Карта дня",c:["#c8a8ff","#4a1a9a"]},
  {k:"wheel",ic:"🎡",n:"Колесо",c:["#ffb84d","#d0302a"]},
  {k:"camp",ic:"🎲",n:"Лагерь и Таверна",c:["#c9e86b","#4a7a1e"]},
  {k:"conq",ic:"🗺",n:"Покорение",c:["#ffcf5a","#8a4a10"]},
  {k:"b3",ic:"👑",n:"Битва Трёх",c:["#ffe066","#7a1a8a"]},
  {k:"copy",ic:"📠",n:"Копировальня",c:["#ff8fb1","#5a0a2a"]},
  {k:"duel",ic:"⚔️",n:"Арена",c:["#ff8a8a","#9a1a1a"]},
  {k:"top",ic:"🏆",n:"Топ",c:["#fff1a8","#c08a0a"]},
  {k:"war",ic:"⚔️",n:"Война армий",c:["#ff9a8a","#b0201a"]},
  {k:"emp",ic:"👑",n:"Империя",c:["#ffe066","#c47a00"]},
  {k:"hof",ic:"🏛",n:"Зал славы",c:["#ffe9a8","#b07a10"]},
  {k:"newcomers",ic:"⚔️",n:"Новые воины",c:["#f0bdff","#8041ac"]}]],
 ["🗂 Коллекция",[
  {k:"album",ic:"📖",n:"Альбом",c:["#a8e0ff","#2a6ab0"]},
  {k:"ach",ic:"🏅",n:"Достижения",c:["#ffe066","#b0700a"]},
  {k:"gems",ic:"💎",n:"Кузня гемов",c:["#9ae8ff","#2a5ad0"]},
  {k:"craft",ic:"⚒",n:"Крафт",c:["#d0d6e0","#5a6478"]},
  {k:"trade",ic:"🔄",n:"Обмены",c:["#9ff7d6","#1a8a7a"]},
  {k:"enc",ic:"📚",n:"Энциклопедия карт",c:["#ffe8b0","#a0600a"]},
  {k:"odds",ic:"🎲",n:"Шансы",c:["#e0c8ff","#6a3ab0"]}]],
 ["⭐ Донат",[
  {k:"dws",ic:"💎",n:"Алмазная мастерская",c:["#9ae8ff","#c03a8a"]},{k:"gold",ic:"🏪",n:"Сокровищница",c:["#ffe066","#ff9f0a"]},
  {k:"don",ic:"⭐",n:"Донат и понт",c:["#ffe9a8","#d06a00"]},
  {k:"topup",ic:"💳",n:"Пополнить",c:["#b8ffd8","#1a8a5a"]},
  {k:"pass",ic:"🎖",n:"Пропуск",c:["#ffd27a","#c0502a"]},
  {k:"luck",ic:"🍀",n:"Оберег удачи",c:["#b8ffcf","#1e9a52"]},
  {k:"promo",ic:"🎟",n:"Промокод",c:["#c8ffe0","#1a9a6a"]}]],
 ["💬 Сообщество",[
  {k:"friends",ic:"👥",n:"Друзья",c:["#c8ffd8","#1a8a4a"]},
  {k:"dedm",ic:"🎅",n:"Дед Мороз",c:["#ffe0e0","#c8202a"]},
  {k:"chat",ic:"💬",n:"Чат",c:["#9fe0ff","#1f6fd0"]},
  {k:"dm",ic:"✉️",n:"Сообщения",c:["#ffd0f0","#c03a8a"]},
  {k:"votes",ic:"🗳",n:"Голосование",c:["#ffd0c0","#d03a1a"]},
  {k:"sdlive",ic:"🎁",n:"Сундук в эфире",c:["#ffd23f","#c4400a"]},
  {k:"prof",ic:"👤",n:"Профиль",c:["#7cc8ff","#2a4fd0"]},
  {k:"tut",ic:"🎓",n:"Как играть",c:["#d0ffd8","#1a9a50"]},
  {k:"teach",ic:"🧙",n:"Мудрец (вопросы)",c:["#c8e8ff","#3a5ab0"]},
  {k:"upd",ic:"🆕",n:"Обновление",c:["#ff9ad5","#c42a8a"]},
  {k:"theme",ic:"🎨",n:"Тема",c:["#ffc8f0","#8a2ab0"]},
  {k:"fs",ic:"📱",n:"Полный экран",c:["#c8f0ff","#2a7ab0"]},
  {k:"home",ic:"📲",n:"Иконка на экран",c:["#d8ffc8","#2a9a3a"]},
  {k:"live",ic:"🎥",n:"Режим эфира",c:["#ff5a7a","#8a0a3a"]}]]];
/* 15.12: по просьбе игроков убраны лишние разделы. Война армий, Империя (есть на главной), Новые воины, Альбом (есть в «Картах»), Конкурс (есть на главной).
   Битва и Война кланов — внутри «Клана». Лагерь и Таверна — один раздел с переключателем сверху */
const MENU_HIDE=new Set(["war","emp","newcomers","album","pc3","cq15","cwar"]);
function lcSeg(){[["sec-camp",".cp-top","camp"],["sec-cas",".cs-top","cas"]].forEach(([sid,top,me])=>{const sec=$(sid);if(!sec||sec.querySelector(".lc-seg"))return;const t=sec.querySelector(top);if(!t)return;
  const d=document.createElement("div");d.className="cs-seg lc-seg";d.innerHTML='<button type="button" data-lc="camp" aria-pressed="'+(me==="camp")+'">🎯 Лагерь</button><button type="button" data-lc="cas" aria-pressed="'+(me==="cas")+'">🎲 Таверна</button>';
  d.onclick=e=>{const b=e.target.closest("[data-lc]");if(!b||b.dataset.lc===me)return;hap&&hap("light");if(me==="camp"){if(typeof openCas==="function"&&ONLINE)openCas();else toast("Таверна работает в игре через бота")}else goSub("camp")};t.after(d)})}
try{lcSeg()}catch(e){}
/* 16.12: плашка конкурса «Золотая лихорадка» в Лагере */
try{if(Date.now()<Date.UTC(2026,11,16,19)){const sec=$("sec-camp"),t=sec&&sec.querySelector(".cp-ar");if(t&&!sec.querySelector(".goldc")){const d=document.createElement("div");d.className="box goldc";d.innerHTML='<b>🪙 «Золотая лихорадка» 16.12 — 1200 ⭐</b><small>Топ-5 по золоту, натапанному в Лагере за 16 декабря (вкладка «День» в топе ниже): 500 · 300 · 200 · 100 · 100 ⭐. До 22:00 по Минску.</small>';t.before(d)}}}catch(e){}
/* ивенты кланов теперь кнопками в начале раздела «Клан» */
function clanEvBtns(){const b=$("clan-body");if(!b||b.querySelector(".clev"))return;const now=Date.now(),L=[];
  if(now<Date.UTC(2026,11,15,21)&&window.cq15Open)L.push(["cq15","🏰 Битва кланов",()=>window.cq15Open()]);
  if(now<Date.UTC(2026,11,16,20)&&window.cwOpen)L.push(["cwar","⚔️ Война кланов 3×3",()=>window.cwOpen()]);
  if(!L.length)return;const d=document.createElement("div");d.className="cs-seg clev";L.forEach(([k,n,f])=>{const x=document.createElement("button");x.type="button";x.textContent=n;x.onclick=f;d.appendChild(x)});b.prepend(d)}
if(typeof drawClan==="function"){const _dc=drawClan;drawClan=function(){const r=_dc.apply(this,arguments);try{clanEvBtns()}catch(e){}return r}}
function menuGo(k){const fromMenu=$("drw")?.classList.contains("on");menuClose();hap&&hap("light");
  if(k==="wboss")return window.wbossOpen?.();
  if(k==="newcomers")return window.openWelcomePost?.();
  if(k==="icehunt")return window.huntOpen?.(fromMenu?"menu":"");
  if(k==="ach")return achOpen();
  if(k==="dws")return openGold("dws");
  if(k==="gold")return openGold();
  if(k==="don")return openGold("flex");
  if(k==="promo")return promoOpen();
  if(k==="b3")return typeof b3Open==="function"&&b3Open();
  if(k==="copy")return typeof copyOpen==="function"&&copyOpen();
  if(k==="forbidden")return window.fpOpen?.();
  if(k==="dedm")return typeof dedOpen==="function"&&dedOpen();
  if(k==="riddle")return rdOpen();
  if(k==="vote")return vtOpen();
  if(k==="ftu")return ftuOpen();
  if(k==="votes")return voteHub();
  if(k==="vc")return vcOpen();
  if(k==="home")return homeAdd();
  if(k==="fs"){const on=!(tg&&tg.isFullscreen);try{localStorage.setItem("we-fs",on?"1":"0")}catch(e){}if(!fsApply(on))toast("Полный экран работает в Telegram на телефоне (версия 8.0+). Обнови Telegram");else toast(on?"📱 Полный экран включён":"Полный экран выключен");return}
  if(k==="teach")return teachOpen();
  if(k==="tut")return tutOpen(true);
  if(k==="admin")return admOpen();
  if(k==="enc")return encOpen();
  if(k==="upd"){updI=0;return updOpen()}
  if(k==="emp")return empOpen();
  if(k==="war")return warOpen();
  if(k==="theme")return themeOpen();
  if(k==="hof")return hofOpen();
  if(k==="luck")return luckOpen();
  if(k==="cas"){if(typeof openCas==="function"&&ONLINE)openCas();else setTab("cas");return}
  if(k==="prof"||k==="pass"||k==="conq"||k==="clan"||k==="camp")return goSub(k);
  if(k==="chat")return openChat();
  if(k==="trade"){setTab("col");if(typeof trInbox==="function")setTimeout(trInbox,50);return}
  if(k==="wheel"){setTab("quest");setTimeout(()=>{const e=$("wf-box");if(e)e.scrollIntoView({block:"start"})},60);return}
  if(k==="duel")return goSub("duel");
  if(k==="ads")return adOpen();
  if(k==="contest"){setTab("spin");setTimeout(()=>{const e=$("chal");if(e&&!e.hidden)e.scrollIntoView({block:"start"})},60);return}
  setTab(k)}
/* что ждёт игрока: красные точки на плитках и на кнопке «Ещё» */
function menuBadges(){const b={};if(!S)return b;const now=NOW();
  try{const D=day(S,now);const tk=TASKS.filter((T,i)=>Math.min(D[T.k],T.n)>=T.n&&!D.got.includes(i)).length;const stc=S.streak&&!S.streak.claimed?1:0;if(tk+stc)b.quest=tk+stc}catch(e){}
  try{if(S.wheelDay!==today(now))b.wheel="!"}catch(e){}
  try{const V=campView();if(V.en>=V.mx*.99||V.sq>=campSqRate(V.C)*SQ_HOURS*.99&&V.C.lv.sq)b.camp="!"}catch(e){}
  try{const V=passView();if(V.can)b.pass=V.can}catch(e){}
  try{const n=chatUnread();if(n)b.chat=n>99?"99+":n}catch(e){}
  try{if(S.trIn)b.trade=S.trIn}catch(e){}
  try{const n=typeof achClaimable==="function"?achClaimable():0;if(n)b.ach=n}catch(e){}
  return b}
function menuOpen(){let d=$("drw");if(!d){d=document.createElement("div");d.id="drw";d.className="drw";d.innerHTML='<div class="drw-bg"></div><div class="drw-sh" role="dialog" aria-label="Все разделы"><div class="drw-grab"></div><div class="drw-h"><b>Все разделы</b><button type="button" class="drw-x" aria-label="Закрыть">✕</button></div><div class="drw-b"></div></div>';document.body.appendChild(d);
    d.querySelector(".drw-bg").onclick=menuClose;d.querySelector(".drw-x").onclick=menuClose;
    d.querySelector(".drw-b").onclick=e=>{const t=e.target.closest("[data-go]");if(t)menuGo(t.dataset.go)};
    const sh=d.querySelector(".drw-sh");let y0=null,dy=0;sh.addEventListener("touchstart",e=>{if(sh.scrollTop>0)return;y0=e.touches[0].clientY;dy=0},{passive:true});
    sh.addEventListener("touchmove",e=>{if(y0==null)return;dy=Math.max(0,e.touches[0].clientY-y0);sh.style.transform="translateY("+dy+"px)"},{passive:true});
    sh.addEventListener("touchend",()=>{if(y0==null)return;y0=null;sh.style.transform="";if(dy>90)menuClose()})}
  const B=menuBadges(),on=!ONLINE||!!(S&&S.shopOn);let h="";
  if(S&&typeof chData!=="undefined"&&chData&&$("chal")&&!$("chal").hidden)h+='<button type="button" class="drw-ban" data-go="contest"><i>🏆</i><span><b>Идёт конкурс!</b><small>Участвуй и забирай призы</small></span><em>›</em></button>';
  if(S&&S.vts&&S.vts.length){const n=S.vts.filter(x=>!x.ch).length;h+='<button type="button" class="drw-ban vt'+(n?' pulse':'')+'" data-go="votes"><i>🗳</i><span><b>Голосование'+(n?' — голосуй!':' ✅')+'</b><small>'+(n?S.vts.filter(x=>!x.ch).map(x=>x.title).join(" · ")+' · выбери свой вариант':'Ты проголосовал везде — смотри результаты')+'</small></span><em>›</em></button>'}
  if(S&&ONLINE&&fpLive(Date.now()))h+='<button type="button" class="drw-ban" data-go="forbidden" style="background:linear-gradient(135deg,#441b5f,#a8312c)"><i>🖨</i><span><b>Запретный тираж</b><small>Ошибки печати и два сундука · до полуночи</small></span><em>›</em></button>';
  if(S&&ONLINE&&window.huntVisible?.())h+='<button type="button" class="drw-ban hunt-banner" data-go="icehunt"><i>❄️</i><span><b>Охота на Ледяного Вора</b><small>Задания, загадки и призы</small></span><em>›</em></button>';
  if(S&&S.ft&&!S.ft.ch)h+='<button type="button" class="drw-ban vt pulse" data-go="ftu"><i>🏆</i><span><b>Кто победит в бою '+S.ft.n+'?</b><small>'+ftuN(S.ft.a)+' vs '+ftuN(S.ft.b)+' · угадай и получи 🎴</small></span><em>›</em></button>';
  if(S&&S.poll&&!S.poll.v)h+='<button type="button" class="drw-ban vt pulse" data-go="poll"><i>📊</i><span><b>Опрос: '+escH(S.poll.q.slice(0,60))+'</b><small>Ответь в чате — твой голос важен</small></span></button>';
  if(S&&S.n2&&!S.n2.got)h+='<button type="button" class="drw-ban vt pulse" data-go="n2" style="background:linear-gradient(135deg,#ff7a1a,#d01a6a)"><i>🎁</i><span><b>Подарок новичку: VIP + 50 ⭐</b><small>Позови 2 друзей · '+Math.min(S.n2.have,S.n2.need)+'/'+S.n2.need+'</small></span></button>';
  if(S&&S.dc&&Date.now()<S.dc.until&&HEROES[S.dc.h]&&dayEdition(S.dc.h)!==ZEUS_DAY&&!repeatDaySpin(dayEdition(S.dc.h)))h+='<button type="button" class="drw-ban vt pulse" data-go="dcard" style="background:linear-gradient(135deg,#1a1050,#7a2ad0)"><i>🌙</i><span><b>Карта дня: '+escH((S.dcs||[S.dc]).filter(x=>HEROES[x.h]).map(x=>HEROES[x.h][0]).join(' и '))+'</b><small>'+(Date.now()<S.dc.at?'Старт в '+dcHM(S.dc.at)+' · '+(S.dc.one?'1 экземпляр':'2 экземпляра'):'Только до '+dcHM(S.dc.until)+' · ⭐ или Особый прокрут')+'</small></span></button>';
  if(S)h+='<button type="button" class="drw-ban" data-go="gems" style="background:linear-gradient(135deg,#2a8aff,#6a2ad0)"><i>💎</i><span><b>Кузня гемов</b><small>Осколки из лагеря, клана и дракона → гемы стихий, +35% к силе карты</small></span></button>';
  if(S&&S.admin)h+='<button type="button" class="drw-ban adm" data-go="admin"><i>👑</i><span><b>Админка</b><small>Онлайн, доход, новички, обучение и быстрые действия</small></span><em>›</em></button>';
  if(S&&S.admin)h+='<button type="button" class="drw-ban adm" data-go="sdlive" style="background:linear-gradient(135deg,#ff9a1a,#c4100a)"><i>🎁</i><span><b>Сундук в эфире</b><small>Стрим: код на звёзды — кто первый ввёл, тот забрал</small></span><em>›</em></button>';
  if(S&&S.admin)h+='<button type="button" class="drw-ban adm" data-go="stars"><i>⭐</i><span><b>Звёзды игрокам</b><small>Начислить звёзды на игровой баланс и написать игроку</small></span><em>›</em></button>';
  if(S&&S.admin)h+='<button type="button" class="drw-ban adm" data-go="ads"><i>📈</i><span><b>Реклама: ссылки и статистика</b><small>Переходы → Старт → зашли в игру → играют</small></span><em>›</em></button>';
  {let F=[];try{F=JSON.parse(localStorage.getItem("we-fav")||"[]")}catch(e){}const all=MENU_GROUPS.flatMap(x=>x[1]),fi=F.map(k=>all.find(it=>it.k===k)).filter(Boolean);
    h+='<div class="drw-g">⭐ Избранное <button type="button" class="drw-fe'+(window.FAVE?' on':'')+'" data-go="favedit">'+(window.FAVE?'✅ Готово':'✏️ Настроить')+'</button></div>'+(window.FAVE?'<p class="drw-fh">Нажимай на разделы ниже — они добавятся в избранное или уберутся из него</p>':'')+(fi.length?'<div class="drw-t">'+fi.map(it=>'<button type="button" class="drw-i" data-go="'+it.k+'" style="--a:'+it.c[0]+';--b:'+it.c[1]+'"><i>'+it.ic+'</i><span>'+it.n+'</span></button>').join("")+'</div>':(window.FAVE?'':'<p class="drw-fh">Нажми «Настроить», чтобы закрепить любимые разделы сверху</p>'))}
  MENU_GROUPS.forEach(([g,L])=>{const items=L.filter(it=>(it.k!=="gold"||on)&&!MENU_HIDE.has(it.k));if(!items.length)return;h+='<div class="drw-g">'+g+'</div><div class="drw-t">'+items.map(it=>'<button type="button" class="drw-i'+(window.FAVE&&(localStorage.getItem("we-fav")||"").includes('"'+it.k+'"')?' fav':'')+'" data-go="'+it.k+'" style="--a:'+it.c[0]+';--b:'+it.c[1]+'"><i>'+it.ic+'</i><span>'+it.n+'</span>'+(B[it.k]?'<em>'+B[it.k]+'</em>':it.k==="gold"&&S&&!S.newbie?'<em class="sale">−50%</em>':'')+'</button>').join("")+'</div>'});
  d.querySelector(".drw-b").innerHTML=h;d.hidden=false;document.body.classList.add("drw-on");requestAnimationFrame(()=>d.classList.add("on"));$("tab-more").setAttribute("aria-expanded","true")}
function menuClose(){const d=$("drw");if(!d||!d.classList.contains("on"))return;d.classList.remove("on");document.body.classList.remove("drw-on");$("tab-more").setAttribute("aria-expanded","false");setTimeout(()=>{if(!d.classList.contains("on"))d.hidden=true},260)}
$("tab-more").onclick=()=>{const d=$("drw");if(d&&d.classList.contains("on"))menuClose();else menuOpen()};
$("tab-dragon").onclick=()=>{menuClose();setTab("dragon")};
["tab-spin","tab-cards","tab-fight","tab-shop"].forEach(id=>$(id).addEventListener("click",menuClose));
/* быстрые плитки на главной вместо длинной ленты */
function qTiles(){const el=$("qtiles");if(!el||!S)return;const B=menuBadges();let pv=null;try{pv=passView()}catch(e){}
  const D=day(S,NOW()),td=TASKS.filter((T,i)=>D.got.includes(i)).length;
  const dg=typeof dgTile==="function"?dgTile():{ic:"🥚",n:"Тайное яйцо",s:"Что внутри?.."};
  const T=[
   {k:"quest",ic:"🎯",n:"Задания и бонусы",s:B.quest?"🎁 можно забрать: "+B.quest:"выполнено "+td+" из "+TASKS.length,dot:B.quest,c:["#1e8a4a","#7ee89a"]},
   {k:"wheel",ic:"🎡",n:"Колесо фортуны",s:B.wheel?"крутить бесплатно!":"снова завтра",dot:B.wheel,c:["#d0302a","#ffb84d"]},
   {k:"pass",ic:pv?pv.T.ic:"🎖",n:pv?"Пропуск · ур. "+pv.lv:"Пропуск",s:B.pass?"🎁 награды ждут: "+B.pass:pv?"задания дня: "+pv.qs.filter(q=>q.done).length+"/"+pv.qs.length:"",dot:B.pass,c:["#8a3a08","#ffd27a"]},
   {k:"dragon",ic:dg.ic,n:dg.n,s:dg.s,dot:dg.dot,c:dg.c||["#3a1a6a","#bf5af2"],cls:dg.cls}];
  const k=JSON.stringify(T);if(el.dataset.k===k)return;el.dataset.k=k;
  el.innerHTML=T.map(t=>'<button type="button" class="qt'+(t.cls?" "+t.cls:"")+'" data-q="'+t.k+'" style="--a:'+t.c[0]+';--b:'+t.c[1]+'"><i>'+t.ic+'</i><span><b>'+t.n+'</b><small>'+t.s+'</small></span>'+(t.dot?'<em></em>':'')+'</button>').join("")}
$("qtiles").onclick=e=>{const b=e.target.closest("[data-q]");if(!b)return;const k=b.dataset.q;if(k==="dragon")return setTab("dragon");menuGo(k)};
function moreDot(){const B=menuBadges(),n=Object.keys(B).filter(k=>k!=="chat").length;const d=$("more-dot");if(d)d.hidden=!n}
{const _ra=renderAll;renderAll=function(){_ra.apply(this,arguments);try{qTiles();moreDot()}catch(e){}}}
setInterval(()=>{try{if(S&&!$("sec-spin").hidden)qTiles();moreDot()}catch(e){}},5000);
setInterval(()=>{try{if(S&&!$("sec-quest").hidden)renderWheel()}catch(e){}},1000);
try{qTiles();moreDot()}catch(e){}

/* ===================== 📈 Реклама (только админ): свои ссылки и воронка ===================== */
let adData=null,adBusy=false;
const adPct=(a,b)=>b?Math.round(a/b*100)+"%":"—";
async function adOpen(){if(!S||!S.admin)return;const m=$("modal"),sh=$("msheet");m.hidden=false;sh.innerHTML='<div class="box nickbox adbox"><h3>📈 Рекламные ссылки</h3><p class="cln">Загружаю…</p></div>';
  const r=await act("ad_list");if(!r){closeModal();return}adData=r;adDraw()}
function adDraw(){const sh=$("msheet");if(!sh||!adData)return;const L=adData.links.filter(x=>!x.hidden),H=adData.links.filter(x=>x.hidden);
  const link=x=>(API_URL||"").replace(/\/$/,"")+"/go/"+x.code;
  const step=(v,l,base,cls)=>'<div class="adst'+(cls?" "+cls:"")+'"><b>'+fmtN(v)+'</b><span>'+l+'</span>'+(base!=null?'<em>'+adPct(v,base)+'</em>':'')+'</div>';
  const card=x=>{const mx=Math.max(1,...x.days.map(d=>Math.max(d.c,d.s)));
    return '<div class="adc"><div class="adh"><b>'+escH(x.name)+'</b><small>метка '+x.code+' · с '+new Date(x.created+3*3600e3).toISOString().slice(8,10)+'.'+new Date(x.created+3*3600e3).toISOString().slice(5,7)+'</small></div>'+
     '<div class="adl"><input readonly value="'+link(x)+'"><button type="button" class="mini2" data-cp="'+link(x)+'">Копировать</button></div>'+
     '<div class="adf">'+step(x.clicks,"перешли по ссылке",null)+step(x.starts,"нажали «Старт» в боте",x.clicks)+step(x.startsNew,"из них новые",x.starts)+step(x.opened,"зашли в игру",x.startsNew)+step(x.sp5,"сделали 5+ прокруток",x.opened)+step(x.back,"вернулись на 2-й день",x.opened)+step(x.stars,"⭐ потратили ("+x.payers+" чел.)",null,"gold")+'</div>'+
     '<div class="adt">Сегодня: переходов <b>'+x.clicksToday+'</b> · «Старт» <b>'+x.startsToday+'</b> · новых <b>'+x.newToday+'</b> · уникальных переходов всего '+x.uniq+'</div>'+
     (x.gift?'<div class="adt">🎁 Подарок (+'+x.gift.st+' ⭐ и VIP на '+x.gift.days+' дн.) получили: <b>'+fmtN(x.gift.n)+'</b> · сегодня <b>'+x.gift.today+'</b> · из них уже играли раньше <b>'+fmtN(x.gift.old)+'</b></div>':'')+
     '<div class="add">'+x.days.map(d=>'<div><i style="height:'+Math.round(d.c/mx*46)+'px" title="переходы"></i><u style="height:'+Math.round(d.s/mx*46)+'px" title="старт"></u><small>'+d.d.slice(8,10)+'</small></div>').join("")+'</div>'+
     '<div class="adb"><button type="button" class="ghost" data-cp="'+x.direct+'">Прямая ссылка (без счёта переходов)</button><button type="button" class="ghost" data-hide="'+x.code+'">'+(x.gift?'Скрыть и не выдавать подарок':'Скрыть')+'</button></div></div>'};
  sh.innerHTML='<div class="box nickbox adbox"><h3>📈 Рекламные ссылки</h3><p class="cln">Создай ссылку на каждую рекламу. Человек жмёт ссылку → она считает переход и открывает бота → бот считает «Старт» → дальше видно, кто зашёл в игру, играет и донатит.</p>'+
   '<div class="adn"><input id="ad-name" maxlength="40" placeholder="Название, например: TikTok яйцо"><button type="button" class="craftbtn" id="ad-new">➕ Создать ссылку</button></div>'+
   (L.length?L.map(card).join(""):'<p class="cln">Ссылок пока нет — создай первую.</p>')+
   (H.length?'<details class="adhid"><summary>Скрытые ('+H.length+')</summary>'+H.map(x=>'<div class="adr"><span>'+escH(x.name)+' · переходов '+x.clicks+' · старт '+x.starts+' · в игре '+x.opened+'</span><button type="button" class="mini2" data-show="'+x.code+'">Вернуть</button></div>').join("")+'</details>':'')+
   '<div class="adb"><button type="button" class="ghost" id="ad-re">🔄 Обновить</button><button type="button" class="ghost" id="ad-x">Закрыть</button></div></div>';
  $("ad-x").onclick=closeModal;$("ad-re").onclick=adOpen;
  $("ad-new").onclick=async()=>{if(adBusy)return;const n=$("ad-name").value.trim();if(!n){toast("Напиши название рекламы");return}adBusy=true;const r=await act("ad_create",{name:n});adBusy=false;if(!r)return;toast("✅ Ссылка создана");await adOpen();const x=adData.links.find(l=>l.code===r.code);if(x)adCopy(link(x))};
  sh.querySelectorAll("[data-cp]").forEach(b=>b.onclick=()=>adCopy(b.dataset.cp));
  sh.querySelectorAll("[data-hide]").forEach(b=>b.onclick=async()=>{await act("ad_hide",{code:b.dataset.hide,hidden:1});adOpen()});
  sh.querySelectorAll("[data-show]").forEach(b=>b.onclick=async()=>{await act("ad_hide",{code:b.dataset.show,hidden:0});adOpen()})}
function adCopy(t){try{navigator.clipboard.writeText(t).then(()=>toast("📋 Скопировано: "+t),()=>adCopyOld(t))}catch(e){adCopyOld(t)}}
function adCopyOld(t){const i=document.createElement("textarea");i.value=t;document.body.appendChild(i);i.select();try{document.execCommand("copy");toast("📋 Скопировано: "+t)}catch(e){toast(t)}i.remove()}
/* ===================== 👑 Розыгрыш 3 VIP: блок, полоска на всех экранах и плитка на главной ===================== */
const cDM=t=>{const d=new Date(t+3*3600e3);return String(d.getUTCDate()).padStart(2,"0")+"."+String(d.getUTCMonth()+1).padStart(2,"0")+" в "+d.toISOString().slice(11,16)};
{const _dc2=drawChal;drawChal=function(){_dc2();try{const C=chData;if(!C||!C.vip)return;const T=C.tickets||0,M=C.me,inn=M.n>=C.min;
  $("chal").querySelector(".chal-h span").textContent="👑 РОЗЫГРЫШ 3 VIP";$("chal").classList.add("vipc");
  $("chal-t").textContent=C.phase==="soon"?"Скоро старт! Пригласи "+C.min+" друзей — и ты в розыгрыше трёх VIP на месяц.":"Пригласи "+C.min+" друзей — и ты участник. Каждый друг = 1 билет: чем больше друзей, тем больше шанс. "+cDM(C.end)+" бот выберет трёх победителей — каждому VIP на месяц, выдаётся автоматически.";
  $("chal-p").innerHTML='<div>👑<b>3 VIP</b>на месяц</div><div>🎟<b>'+T+'</b>'+plural(T,"билет","билета","билетов")+'</div><div>👥<b>'+(C.players||0)+'</b>'+plural(C.players||0,"участник","участника","участников")+'</div>';
  const sm=$("chal-me").querySelector("small");if(sm)sm.textContent="твои друзья: "+M.d+(inn?" · каждый новый друг = +1 билет":" · нужно "+C.min);
  $("chal-rules").textContent="Считаются новые игроки, которые пришли по твоей ссылке с начала розыгрыша и до "+cDM(C.end)+" и открыли хотя бы "+C.need+" карточки. От "+C.min+" друзей ты участник, каждый друг — 1 билет. В конце бот случайно выбирает трёх разных победителей: чем больше билетов, тем выше шанс. Приз — VIP Золото на "+(C.vipDays||30)+" дней: 16 прокруток каждые 4 часа, +3 обмена золота, 360 мест для карточек и корона у ника. VIP включается победителям сам, сразу после итогов. Время — минское. Накрутка ботами и пустыми аккаунтами = снятие с розыгрыша."}catch(e){console.error(e)}}}
function cOn(){return chData&&(chData.lot||chData.gift)&&chData.phase==="on"}
function cLeft(){return chData?Math.max(0,chData.left-(NOW()-chData._t)):0}
function cGo(){menuClose();setTab("spin");setTimeout(()=>{const e=$("chal");if(e&&!e.hidden)e.scrollIntoView({behavior:"smooth",block:"start"})},80)}
/* полоска под шапкой — видна на любом экране, пока идёт розыгрыш */
{const hd=document.querySelector("header");if(hd&&!$("cstrip")){const b=document.createElement("button");b.type="button";b.id="cstrip";b.className="cstrip";b.hidden=true;hd.after(b);b.onclick=()=>{hap("light");cGo()}}}
function cStrip(){const b=$("cstrip");if(!b)return;const on=cOn();b.hidden=!on;if(!on)return;const C=chData;
  if(C.gift){const fd=C.frOk>=C.fr;b.innerHTML='<i>🐉</i><span><b>Розыгрыш NFT-подарка</b><small>'+(C.me&&fd?"✅ ты участвуешь":(fd?"✅ друзья есть":"друзья "+C.frOk+"/"+C.fr)+" · "+(C.me?"✅ история":"📸 выложи историю"))+'</small></span><em>'+tleft(cLeft())+'</em>';return}
  const M=C.me,inn=M.n>=C.min;
  b.classList.toggle("sk-myst",C.sk==="myst");b.innerHTML='<i>'+(C.invite?"🎟":C.sk==="myst"?"❓":C.vip?"👑":C.chest?"💎":"🎟")+'</i><span><b>'+(C.invite?"Розыгрыш за друзей":C.vip?"Розыгрыш 3 VIP на месяц":C.chest?(C.sk==="myst"?"Тайный розыгрыш за друзей":C.ttl?"Розыгрыш сундуков за друзей":"Розыгрыш сундуков · $70"):"Розыгрыш "+C.prizes[0])+'</b><small>'+(C.invite?"🎟 билетов у тебя: "+M.n+" · 700/500/300 ⭐ + VIP":inn?"🎟 у тебя "+M.n+" "+plural(M.n,"билет","билета","билетов"):C.min===1?"позови друга — получи билет":"пригласи "+C.min+" "+plural(C.min,"друга","друзей","друзей")+" — и ты в игре ("+M.n+"/"+C.min+")")+'</small></span><em>'+tleft(cLeft())+'</em>'}
setInterval(()=>{try{cStrip()}catch(e){}},1000);
{const _dch=drawChal;drawChal=function(){_dch();try{cStrip();qTiles()}catch(e){}}}
/* большая плитка розыгрыша на главной */
{const _qt=qTiles;qTiles=function(){_qt();const el=$("qtiles");if(!el)return;let w=$("qt-c");if(!cOn()){if(w)w.remove();return}
  if(!w){w=document.createElement("button");w.type="button";w.id="qt-c";w.className="qt qtc";w.onclick=cGo}
  if(el.firstChild!==w)el.prepend(w);const C=chData,M=C.me;
  if(C.gift){w.innerHTML='<i>🐉</i><span><b>Разыгрываем NFT-подарок!</b><small>«Дракончик» с ошибкой печати · пригласи '+C.fr+' друзей + история · итоги '+cDM(C.end)+'</small></span><em></em>';return}w.classList.toggle("sk-myst",C.sk==="myst");if(C.sk==="myst"){w.innerHTML='<i>❓</i><span><b>Тайный розыгрыш · $54</b><small>'+(M.n>=C.min?"🎟 у тебя билетов: "+M.n:"позови друга — получи билет")+' · итоги в '+new Date(C.end+3*3600e3).toISOString().slice(11,16)+'</small></span><em></em>';return}w.innerHTML='<i>'+(C.invite?"🎟":C.vip?"👑":"🎟")+'</i><span><b>'+(C.invite?"Розыгрыш за друзей":C.vip?"Разыгрываем 3 VIP на месяц!":"Розыгрыш "+C.prizes[0])+'</b><small>'+(C.invite?"твоих билетов: "+M.n+" · призы 700/500/300 ⭐ + VIP":M.n>=C.min?"ты участвуешь · билетов: "+M.n:"пригласи "+C.min+" друзей · у тебя "+M.n)+' · итоги '+cDM(C.end)+'</small></span><em></em>'}}
/* ---------- обязательная подписка на канал: через пару минут в игре окно не закрыть, пока не подпишется ---------- */
const SUBP_K="we-subpop",SUBP_GAP=12*36e5,SUBP_AFTER=80e3,subpT0=Date.now();
function subpLS(v){try{if(v===undefined)return +localStorage.getItem(SUBP_K)||0;localStorage.setItem(SUBP_K,String(v))}catch(e){return 0}}
let subpCool=0;
function subpCan(){return typeof S!=="undefined"&&S&&ONLINE&&!S.subGot2&&$("modal").hidden&&!document.querySelector(".onb")&&Date.now()-subpLS()>subpCool}
function subpBack(min){subpLS(Date.now());subpCool=min*60e3;closeModal()}
function openSubPop(){const m=$("modal"),sh=$("msheet");m.hidden=false;let st=0,busy=false;
  sh.innerHTML='<div class="box subpop" id="subpop"><div class="sp-ic"><svg viewBox="0 0 24 24"><path d="M21.5 4.3 2.9 11.5c-1.1.4-1.1 1.1-.2 1.4l4.7 1.5 1.8 5.6c.2.6.4.8.8.8.4 0 .6-.2.9-.5l2.3-2.2 4.8 3.5c.9.5 1.5.2 1.7-.8l3.1-14.7c.3-1.3-.5-1.9-1.3-1.5z" fill="#fff"/></svg></div>'+
  '<h3>Подпишись на канал — +10 прокруток прямо сейчас</h3><p class="sp-ch">@'+CHANNEL+'</p>'+
  '<ul><li>🔥 Новые карточки и обновления первым</li><li>👑 Розыгрыши VIP и призов</li><li>🎁 Промокоды и бонусы только для подписчиков</li></ul>'+
  '<div class="sp-rw">🎰 <b>+10 прокруток</b> за подписку</div>'+
  '<button type="button" class="craftbtn" id="sp-go">📢 Подписаться</button>'+
  '<button type="button" class="mini2 sp-chk" id="sp-chk">✅ Проверить подписку</button><p class="sp-t" id="sp-t"></p>'+
  '<button type="button" class="ghost sp-back" id="sp-back" hidden>← Назад в игру</button></div>';
  const go=$("sp-go"),ck=$("sp-chk"),t=$("sp-t"),bk=$("sp-back");
  bk.onclick=()=>{hap("light");subpBack(360)};
  const done=(msg)=>{sfx.coin();hapN("success");burst(2);closeModal();renderAll();toast(msg)};
  const check=async(auto)=>{if(busy||!$("subpop"))return;busy=true;ck.disabled=true;t.textContent="Проверяю…";
    let err="";const _t=toast;toast=m=>{err=String(m||"");if(!auto)_t(m)};let r=null;try{r=await act("sub_check")}finally{toast=_t}
    busy=false;if(!$("subpop"))return;ck.disabled=false;
    if(r){done("Спасибо за подписку! +10 прокруток 🎰");return}
    if(/уже получена/.test(err)){S.subGot2=1;closeModal();renderAll();toast("Подписка подтверждена ✅");return}
    if(/Не получилось проверить|Нет связи|перегружен/.test(err)){t.textContent="Telegram не ответил. Можно вернуться в игру, проверим позже";bk.hidden=false;return}
    if(auto){t.textContent="Подписался? Нажми «Проверить подписку»";return}
    t.textContent=st?"Подписки пока не видно. Подпишись на канал и нажми «Проверить» ещё раз":"Сначала нажми «Подписаться»";if(st)bk.hidden=false};
  go.onclick=()=>{hap("light");const u="https://t.me/"+CHANNEL;if(tg&&tg.openTelegramLink)tg.openTelegramLink(u);else window.open(u,"_blank");st=1;subStep=1;ck.classList.add("on");bk.hidden=false;t.textContent="Подписался? Вернись и нажми «Проверить подписку»"};
  ck.onclick=()=>check(false);
  /* вернулся из канала — проверяем сами */
  const back=()=>{if(st&&$("subpop")&&document.visibilityState!=="hidden")setTimeout(()=>check(true),700)};
  document.addEventListener("visibilitychange",back);try{tg&&tg.onEvent&&tg.onEvent("activated",back)}catch(e){}
}
/* подписка: не по таймеру, а в нужный момент — новичок застрял до 15 открытий (3 мин без прокруток), получил легенду за 15-е, или кончились прокрутки */
let subpOp=Date.now(),subpWhy=0;
{const _as=act;act=async function(n,p){const r=await _as(n,p);try{if(n==="open"||n==="open_multi"){subpOp=Date.now();if(r&&r.o15)subpWhy=Date.now()+4500;else if(S&&S.spins<=0)subpWhy=Date.now()+2500}}catch(e){}return r}}
setInterval(()=>{return;if(!subpCan()||!S.nick)return;const n=S.nOp||0,now=Date.now();
  if((subpWhy&&now>=subpWhy)||(n<15&&now-subpOp>=3*6e4)){subpWhy=0;subpOp=now;openSubPop()}},5e3);
/* ===================== ✉️ Личные сообщения: игрок ↔ игрок, администрация → игрок ===================== */
let dmPeerId=0,dmItems=[],dmTimer=0,dmInfo=null;
function dmTime(t){const d=new Date(t),n=new Date();return d.toDateString()===n.toDateString()?d.toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"}):d.toLocaleDateString("ru-RU",{day:"numeric",month:"short"})}
function dmStop(){dmPeerId=0;clearInterval(dmTimer)}
async function dmOpen(){if(!ONLINE){toast("Сообщения работают в игре через бота");return}dmStop();const m=$("modal"),sh=$("msheet");m.hidden=false;
  sh.innerHTML='<div class="box dmbox"><div class="dmtop"><b>✉️ Сообщения</b><button type="button" class="x" id="dm-x">Закрыть</button></div><div class="dml" id="dm-l"><p class="cln">Загружаю…</p></div><p class="dmhint">Чтобы написать игроку, нажми на его ник в чате или в топе и выбери «✉️ Написать»</p></div>';
  $("dm-x").onclick=closeModal;const r=await act("dm_list");const L=$("dm-l");if(!r||!L)return;
  if(!r.list.length){L.innerHTML='<p class="chempty">Пока нет сообщений</p>';return}
  L.innerHTML=r.list.map(c=>{const adm=c.adm&&!S.admin;return '<button type="button" class="dmc'+(c.un?" un":"")+'" data-u="'+c.uid+'"><i class="dmav'+(adm?" adm":"")+'" style="--h:'+((c.uid*47)%360)+'">'+(adm?"👑":esc(String(c.name||"?").slice(0,1).toUpperCase()))+'</i><span><b>'+(adm?"Администрация":(c.vip?"👑 ":"")+esc(c.name))+'</b><small>'+(c.mine?"Ты: ":"")+esc(String(c.text).slice(0,70))+'</small></span><em>'+dmTime(c.t)+(c.un?'<u>'+c.un+'</u>':'')+'</em></button>'}).join("");
  L.onclick=e=>{const b=e.target.closest("[data-u]");if(b)dmThread(+b.dataset.u)}}
async function dmThread(uid,options={}){if(!ONLINE||!uid)return;if(S&&uid===S.uid){toast("Себе написать нельзя");return}dmStop();dmPeerId=uid;dmItems=[];dmInfo=null;const m=$("modal"),sh=$("msheet");m.hidden=false;
  sh.innerHTML='<div class="chwrap dmw"><div class="chtop"><button type="button" class="dmback" id="dm-b">‹</button><b id="dm-n">…</b><button type="button" class="dmmore" id="dm-m">⋯</button><button type="button" class="x" id="dm-x">Закрыть</button></div><div class="chlist" id="dm-list"><p class="chempty">Загружаю…</p></div><div class="chin"><textarea id="dm-in" maxlength="500" rows="1" placeholder="Сообщение…"></textarea><button type="button" class="mini2" id="dm-send">➤</button></div><small class="chrule">Без мата, ссылок и спама. Пишут гадости? ⋯ → «Пожаловаться»</small></div>';
  $("dm-x").onclick=()=>{dmStop();closeModal()};$("dm-b").onclick=options.back||dmOpen;$("dm-m").onclick=dmMenu;
  const send=async()=>{const i=$("dm-in"),t=i.value.trim();if(!t)return;$("dm-send").disabled=true;const r=await act("dm_send",{uid,text:t,recruitmentClan:options.recruitmentClan});if($("dm-send"))$("dm-send").disabled=false;if(!r)return;i.value="";hap("light");dmPull()};
  $("dm-send").onclick=send;$("dm-in").onkeydown=e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send()}};
  await dmPull();if(dmPeerId===uid)dmTimer=setInterval(dmPull,4000)}
async function dmPull(){const uid=dmPeerId;if(!uid||!$("dm-list")){dmStop();return}const last=dmItems.length?dmItems[dmItems.length-1].id:0;
  const r=await act("dm_get",{uid,after:last});if(!r||uid!==dmPeerId||!$("dm-list"))return;dmInfo=r;
  $("dm-n").textContent=r.peer.adm&&!S.admin?"👑 Администрация":(r.peer.vip?"👑 ":"")+r.peer.name;
  if(r.items.length||!last){dmItems=dmItems.concat(r.items.filter(x=>x.id>last)).slice(-150);dmDraw()}
  const inp=$("dm-in");if(inp){inp.disabled=!!(r.blocked||r.blockedMe);inp.placeholder=r.blocked?"Ты заблокировал этого игрока":r.blockedMe?"Игрок ограничил сообщения":"Сообщение…";
    if(!S.nick&&!S.admin){inp.placeholder="Сначала выбери ник";inp.onfocus=()=>{dmStop();closeModal();openNick(false)}}}
  S.dmUn=r.un||0;moreDot()}
function dmDraw(){const box=$("dm-list");if(!box)return;const atEnd=!box.dataset.f||box.scrollHeight-box.scrollTop-box.clientHeight<80;
  if(!dmItems.length){box.innerHTML='<p class="chempty">Напиши первым 👋</p>';return}
  box.innerHTML=dmItems.map(m=>'<div class="chm dmm'+(m.a===S.uid?" me":"")+(m.adm&&m.a!==S.uid?" dmadm":"")+'"><div class="chx"></div><span class="cht">'+dmTime(m.t)+'</span></div>').join("");
  [...box.querySelectorAll(".chx")].forEach((e,i)=>e.textContent=dmItems[i].text);
  if(atEnd){box.scrollTop=box.scrollHeight;box.dataset.f="1"}}
function dmMenu(){const ex=$("dm-menu");if(ex){ex.remove();return}const r=dmInfo;if(!r)return;const d=document.createElement("div");d.id="dm-menu";d.className="dmmenu";
  d.innerHTML='<button type="button" data-k="p">👤 Витрина игрока</button>'+(r.peer.adm?'':'<button type="button" data-k="b">'+(r.blocked?"✅ Разблокировать":"🚫 Заблокировать")+'</button><button type="button" data-k="r">🚩 Пожаловаться</button>')+(S.admin&&!r.peer.adm?'<button type="button" data-k="s">⭐ Начислить звёзды</button>':'');
  d.onclick=async e=>{const b=e.target.closest("[data-k]");if(!b)return;const k=b.dataset.k,uid=dmPeerId;d.remove();
    if(k==="p"){dmStop();closeModal();openParam("u_"+uid)}
    if(k==="b"){const q=await act("dm_block",{uid,on:r.blocked?0:1});if(q){toast(q.blocked?"Игрок заблокирован: он больше не сможет тебе писать":"Игрок разблокирован");dmPull()}}
    if(k==="r"){const q=await act("dm_report",{uid});if(q){toast("Жалоба отправлена администрации, игрок заблокирован");dmPull()}}
    if(k==="s"){dmStop();stOpen({uid,name:r.peer.name})}};
  $("dm-list").before(d)}
/* кнопка «Написать» (и «Звёзды» для админа) на витрине игрока */
{const _osm=openShowcase;openShowcase=function(F){_osm(F);if(!ONLINE||!F||!F.uid||!S||F.uid===S.uid)return;const sh=$("msheet"),who=sh.querySelector(".who");if(!who||sh.querySelector(".dmrow"))return;
  const r=document.createElement("div");r.className="dmrow";r.innerHTML='<button type="button" class="mini2" data-k="dm">✉️ Написать</button>'+(S.admin?'<button type="button" class="mini2 stb" data-k="st">⭐ Звёзды</button>':'');
  r.onclick=e=>{const b=e.target.closest("[data-k]");if(!b)return;if(b.dataset.k==="dm")dmThread(F.uid);else stOpen({uid:F.uid,name:F.name})};who.after(r)}}
/* ===================== ⭐ Админ: звёзды на игровой баланс ===================== */
async function stOpen(pre){if(!S||!S.admin)return;dmStop();const m=$("modal"),sh=$("msheet");m.hidden=false;
  sh.innerHTML='<div class="box nickbox stbox" id="stbox"><button type="button" class="x" id="sgv-x">Закрыть</button><h3>⭐ Звёзды игрокам</h3><p class="cln">Звёзды падают на игровой баланс. Игрок тратит их в Сокровищнице как настоящие: сундуки, VIP, места, дракон. Ему придёт сообщение от бота.</p><input type="text" id="sgv-q" placeholder="🔎 ID, ник или имя игрока" autocomplete="off"><div id="sgv-res"></div><div id="sgv-form"></div><h3 class="sth">История начислений</h3><div id="sgv-log"><p class="cln">Загружаю…</p></div></div>';
  $("sgv-x").onclick=closeModal;let tm=0;$("sgv-q").oninput=()=>{clearTimeout(tm);tm=setTimeout(stFind,350)};
  if(pre)stForm(pre);stLog()}
async function stFind(){const q=$("sgv-q")?$("sgv-q").value.trim():"",R=$("sgv-res");if(!R)return;if(!q){R.innerHTML="";return}const r=await act("st_find",{q});if(!r||!$("sgv-res"))return;
  R.innerHTML=r.users.length?r.users.map(u=>'<button type="button" class="stu" data-u="'+u.uid+'"><span><b>'+(u.vip?"👑 ":"")+esc(u.name)+'</b><small>id '+u.uid+(u.tg&&u.tg!==u.name?" · "+esc(u.tg):"")+'</small></span><em>'+u.bal+' ⭐</em></button>').join(""):'<p class="cln">Никого не нашёл</p>';
  R.onclick=e=>{const b=e.target.closest("[data-u]");if(b)stForm(r.users.find(x=>x.uid===+b.dataset.u))}}
function stForm(u){const F=$("sgv-form");if(!F||!u)return;$("sgv-res").innerHTML="";let amt=50;
  F.innerHTML='<div class="stf"><div class="stwho"><b>'+esc(u.name)+'</b><small>id '+u.uid+(u.bal!=null?' · на балансе '+u.bal+' ⭐':'')+'</small></div><div class="stam">'+[25,50,100,250,500,1000].map(n=>'<button type="button" data-a="'+n+'"'+(n===amt?' class="on"':'')+'>'+n+'</button>').join("")+'</div><input type="number" id="sgv-a" min="1" max="100000" value="'+amt+'" inputmode="numeric"><input type="text" id="sgv-n" maxlength="200" placeholder="Комментарий для игрока (необязательно)"><button type="button" class="craftbtn" id="sgv-go"></button><button type="button" class="ghost" id="sgv-dm">✉️ Написать игроку</button></div>';
  const upd=()=>{amt=Math.round(+$("sgv-a").value||0);$("sgv-go").textContent="⭐ Начислить "+amt+" ⭐";[...F.querySelectorAll("[data-a]")].forEach(b=>b.classList.toggle("on",+b.dataset.a===amt))};upd();
  F.querySelector(".stam").onclick=e=>{const b=e.target.closest("[data-a]");if(!b)return;$("sgv-a").value=b.dataset.a;upd()};$("sgv-a").oninput=upd;
  $("sgv-dm").onclick=()=>dmThread(u.uid);
  $("sgv-go").onclick=async()=>{if(amt<1){toast("Укажи сумму");return}const g=$("sgv-go");g.disabled=true;const r=await act("st_give",{uid:u.uid,amt,note:$("sgv-n").value});g.disabled=false;if(!r)return;
    sfx.coin();hapN("success");toast("⭐ "+r.name+": +"+r.amt+" ⭐, теперь "+r.bal+" ⭐");F.innerHTML='<p class="stok">✅ '+esc(r.name)+' получил '+r.amt+' ⭐ · на балансе '+r.bal+' ⭐</p>';stLog()};
  F.scrollIntoView({block:"nearest"})}
async function stLog(){const r=await act("st_log");const L=$("sgv-log");if(!r||!L)return;const sh=$("msheet"),top=sh?sh.scrollTop:0;
  L.innerHTML='<p class="cln">Всего начислено: <b>'+r.sum+' ⭐</b> · '+r.n+' раз</p>'+r.log.map(x=>'<div class="stl"><span><b>'+esc(x.name||"id "+x.uid)+'</b><small>'+dmTime(x.t)+(x.note?" · "+esc(x.note):"")+'</small></span><em class="'+(x.amt<0?"neg":"")+'">'+(x.amt>0?"+":"")+x.amt+' ⭐</em></div>').join("");if(sh)sh.scrollTop=top}
{const _mg=menuGo;menuGo=function(k){if(k==="dm"){menuClose();return dmOpen()}if(k==="stars"){menuClose();return stOpen()}return _mg(k)}}
{const _mb=menuBadges;menuBadges=function(){const b=_mb();if(S&&S.dmUn)b.dm=S.dmUn>99?"99+":S.dmUn;return b}}
{const _cm=closeModal;closeModal=function(){dmStop();return _cm.apply(this,arguments)}}
/* ссылка из бота: ?dm=<id> — сразу в переписку */
{const q=+new URLSearchParams(location.search).get("dm");if(q){const t=setInterval(()=>{if(!S)return;clearInterval(t);setTimeout(()=>{try{closeModal()}catch(e){}dmThread(q)},800)},300)}}
setInterval(()=>{try{moreDot()}catch(e){}},15e3);
/* ===================== 🧭 «Путь воина»: понятный старт для новичка — 5 шагов, за каждый прокрутки, в конце сундук ===================== */
const PATH_UI=[
 {ic:"🎴",t:"Открой 3 карточки",d:"Жми большую жёлтую кнопку «Открыть»",go:"Открыть",f:()=>{setTab("spin");const o=$("open");if(o){o.scrollIntoView({block:"center",behavior:"smooth"});o.classList.remove("pth-pulse");void o.offsetWidth;o.classList.add("pth-pulse")}},n:st=>Math.min(3,st.nOp||0)+"/3"},
 {ic:"🏷",t:"Придумай себе ник",d:"С ником ты появишься в топах и чате",go:"Выбрать ник",f:()=>openNick(false)},
 {ic:"🎯",t:"Разбей мишень в Лагере",d:"Тапай по мишени — копишь золото 🪙 и прокачиваешься",go:"В Лагерь",f:()=>openCamp()},
 {ic:"⚔️",t:"Выиграй первый бой",d:"Выбери воина и характеристику, где он сильнее",go:"В бой",f:()=>setTab("duel")},
 {ic:"📅",t:"Забери награду за вход",d:"Заходи каждый день — награда растёт, на 7-й день эпик",go:"Забрать",f:()=>{setTab("quest");setTimeout(()=>{const e=$("streak");if(e)e.closest(".box").scrollIntoView({block:"center",behavior:"smooth"})},120)}}];
function pathSt(){if(!S)return null;const P=S.path||{got:[]};const ok=PATH_UI.map((x,i)=>{try{return pathOk(S,{nick:!!S.nick},i)}catch(e){return false}});return {P,ok,got:P.got||[],fin:!!P.fin}}
/* «новичковые» блоки — только тем, кто пришёл после их запуска (31.10): у старых игроков их нет */
const NEWB_FROM=Date.UTC(2026,9,30,21);
function pathShow(){const V=pathSt();if(!V||V.fin||!ONLINE)return false;return S.created>=NEWB_FROM&&NOW()-S.created<14*864e5}
function pathDraw(){let el=$("pathbox");if(!pathShow()){if(el)el.remove();return}
  if(!el){el=document.createElement("div");el.id="pathbox";el.className="pathbox";const h=$("open")&&$("open").parentElement;if(!h)return;h.after(el);
    el.onclick=async e=>{const b=e.target.closest("[data-pa]");if(!b)return;const a=b.dataset.pa,i=+b.dataset.i;hap("light");
      if(a==="go"){PATH_UI[i].f();return}
      if(a==="get"){b.disabled=true;const r=await act("path_claim",{i});if(r){sfx.coin();hapN("success");burst(1);toast("+"+r.sp+" прокрутки 🎴");renderAll()}else b.disabled=false;return}
      if(a==="fin"){b.disabled=true;const r=await act("path_claim",{fin:1});if(r){sfx.fanfare();hapN("success");burst(3);toast("🎁 Сундук открыт: +"+r.sp+" прокруток и следующая карточка — эпическая или лучше!");renderAll()}else b.disabled=false;return}
      if(a==="all"){el.classList.toggle("open")}}}
  const V=pathSt(),n=V.got.length,all=n>=PATH_UI.length,cur=PATH_UI.findIndex((x,i)=>!V.got.includes(i));
  const k=JSON.stringify([V.got,V.ok,S.nOp>=3?3:S.nOp,el.classList.contains("open")]);if(el.dataset.k===k)return;el.dataset.k=k;
  const row=(x,i)=>{const got=V.got.includes(i),ok=V.ok[i];return '<div class="pth-r'+(got?" got":ok?" ok":"")+(i===cur?" cur":"")+'"><i>'+(got?"✅":x.ic)+'</i><span><b>'+x.t+(x.n&&!got?' <u>'+x.n(S)+'</u>':'')+'</b><small>'+(got?"готово":ok?"выполнено — забирай награду!":x.d)+'</small></span>'+(got?'':ok?'<button type="button" class="pth-get" data-pa="get" data-i="'+i+'">+'+PATH[i].sp+' 🎴</button>':'<button type="button" class="pth-go" data-pa="go" data-i="'+i+'">'+x.go+' ›</button>')+'</div>'};
  el.innerHTML='<div class="pth-h"><b>🧭 Путь воина</b><span>'+n+' из '+PATH_UI.length+'</span></div><div class="pth-bar"><i style="width:'+(n/PATH_UI.length*100)+'%"></i></div>'+
    (all?'<div class="pth-fin"><span>🎁 Все шаги пройдены!<small>Сундук: +'+PATH_FIN.sp+' прокруток и эпическая карточка</small></span><button type="button" class="craftbtn" data-pa="fin">Открыть сундук</button></div>':
    row(PATH_UI[cur],cur)+'<div class="pth-all">'+PATH_UI.map((x,i)=>i===cur?'':row(x,i)).join("")+'</div><button type="button" class="pth-tg" data-pa="all">'+(el.classList.contains("open")?"Свернуть":"Все шаги и награды")+'</button><p class="pth-note">За каждый шаг +2 🎴, за весь путь — сундук с эпической карточкой</p>')}
{const _ra5=renderAll;renderAll=function(){_ra5();try{pathDraw()}catch(e){console.error(e)}}}
setInterval(()=>{try{pathDraw()}catch(e){}},2000);
const isPathNewbie=()=>{try{return pathShow()&&pathSt().got.length<3&&NOW()-S.created<36e5}catch(e){return false}};
/* новичку не мешаем всплывашками, пока он не прошёл первые шаги (подписка — после 3 шагов или через час) */
{const _sc=subpCan;subpCan=function(){if(isPathNewbie())return false;return _sc()}}
{const _sa=storyAnnWaiting;storyAnnWaiting=function(){if(isPathNewbie())return false;return _sa()}}
/* прокрутки кончились — понятная подсказка, что делать дальше */
function noSpinDraw(){let el=$("nospin");const show=S&&ONLINE&&(S.spins||0)<=0&&$("sec-spin")&&!$("sec-spin").hidden;if(!show){if(el)el.remove();return}
  if(!el){el=document.createElement("div");el.id="nospin";el.className="nospin";const h=$("open")&&$("open").parentElement;if(!h)return;h.after(el);
    el.onclick=e=>{const b=e.target.closest("[data-ns]");if(!b)return;hap("light");const k=b.dataset.ns;if(k==="camp")openCamp();else if(k==="quest")setTab("quest");else if(k==="wheel")menuGo("wheel");else if(k==="ref"){try{$("ref-go").click()}catch(x){}}}}
  const t=S.refillAt?Math.max(0,S.refillAt-NOW()):0;
  el.innerHTML='<b>🎴 Прокрутки закончились'+(t?' · новые через <span class="num">'+tleft(t)+'</span>':'')+'</b><div class="ns-g"><button type="button" data-ns="camp">🎯<span>Лагерь<small>золото → прокрутки</small></span></button><button type="button" data-ns="quest">🎁<span>Задания<small>и награда за вход</small></span></button><button type="button" data-ns="wheel">🎡<span>Колесо<small>бесплатно раз в день</small></span></button><button type="button" data-ns="ref">👥<span>Друг<small>+10 прокруток</small></span></button></div>'}
setInterval(()=>{try{noSpinDraw()}catch(e){}},1000);
/* ===================== 📅 «Сегодня» на главной: подарки новичка (7 дней), награда за вход, цель дня ===================== */
const NB_UI=[["🎴","5 прокруток"],["👑","Легенда"],["🪙","500 монет"],["🎴","10 прокруток"],["💎","Эпик"],["🪙","5 000 золота"],["🐉","Легенда +15"]];
function dayboxDraw(){let el=$("daybox");if(!S||!ONLINE){if(el)el.remove();return}
  const now=NOW(),V=nbView(S,{now,created:S.created||now}),Gv=goalView(S,now),sk=S.streak||{},stCan=sk.last!==today(now)||!sk.claimed;
  const showNb=!V.done&&V.age<21&&(S.created||0)>=NEWB_FROM;if(!showNb&&!stCan&&Gv.got){if(el)el.remove();return}
  if(!el){el=document.createElement("div");el.id="daybox";el.className="daybox";const h=$("pathbox")||($("open")&&$("open").parentElement);if(!h)return;h.after(el);
    el.onclick=async e=>{const b=e.target.closest("[data-db]");if(!b)return;hap("light");const k=b.dataset.db;b.disabled=true;
      if(k==="nb"){const r=await act("nb_claim");if(r){sfx.fanfare();hapN("success");burst(r.card?3:2);toast("🎁 Подарок дня "+r.day+": "+[r.sp?"+"+r.sp+" прокруток":"",r.cash?"+"+r.cash+" 🪙":"",r.runes?"+"+fmtN(r.runes)+" 🪙":"",r.guar?"следующая карточка — эпик":"",r.card?"легендарный воин!":""].filter(Boolean).join(", "));renderAll();if(r.card&&typeof openCardView==="function")setTimeout(()=>openCardView(r.card,{mine:true}),400)}}
      else if(k==="st"){const r=await act("streak");if(r){sfx.coin();hapN("success");toast(r.n===7?"Неделя подряд! Следующая карточка — эпическая или лучше 🔥":"+1 прокрутка за вход · день "+r.n);renderAll()}}
      else if(k==="goal"){const r=await act("goal_claim");if(r){sfx.fanfare();hapN("success");burst(2);toast("🎁 Сундук дня: +"+r.sp+" прокруток и +"+r.cash+" 🪙");renderAll()}}
      else if(k==="ggo"){const G=goalOf(now);if(G.k==="wins")setTab("duel");else{setTab("spin");const o=$("open");if(o)o.scrollIntoView({block:"center",behavior:"smooth"})}}
      b.disabled=false}}
  const tl=Math.max(0,(dayNumU(now)+1)*864e5-3*3600e3-now);
  const k=JSON.stringify([V,Gv,stCan,sk.n,showNb,Math.floor(tl/60e3)]);if(el.dataset.k===k)return;el.dataset.k=k;
  let h='<div class="db-h"><b>📅 Сегодня</b><span>новое через '+tleft(tl).replace(/:\d\d$/,"")+'</span></div>';
  if(showNb)h+='<div class="db-nb"><div class="db-t">🎁 Подарки новичка — заходи 7 дней подряд</div><div class="db-cal">'+NB_UI.map((x,i)=>'<div class="dbc'+(i<V.n?" got":i===V.n&&V.can?" now":"")+'"><small>День '+(i+1)+'</small><i>'+(i<V.n?"✅":x[0])+'</i><span>'+x[1]+'</span></div>').join("")+'</div>'+
    (V.can?'<button type="button" class="craftbtn db-go" data-db="nb">🎁 Забрать подарок дня '+(V.n+1)+'</button>':'<p class="db-wait">✅ Сегодня забрано. Подарок дня '+(V.n+1)+' — завтра!</p>')+'</div>';
  if(stCan)h+='<div class="db-r"><i>🔥</i><span><b>Награда за вход</b><small>серия: '+(sk.last===today(now)?sk.n:((sk.n||0)%7)+1)+' из 7 дней · на 7-й эпик</small></span><button type="button" class="pth-get" data-db="st">+1 🎴</button></div>';
  h+='<div class="db-r'+(Gv.got?" got":"")+'"><i>🎯</i><span><b>Цель дня: '+Gv.t+'</b><small>'+(Gv.got?"✅ сундук открыт — завтра новая цель":Gv.have+" из "+Gv.n+" · награда: +"+GOAL_R.sp+" 🎴 и "+GOAL_R.cash+" 🪙")+'</small><em class="db-bar"><u style="width:'+(Gv.have/Gv.n*100)+'%"></u></em></span>'+(Gv.got?'':Gv.can?'<button type="button" class="pth-get" data-db="goal">Сундук</button>':'<button type="button" class="pth-go" data-db="ggo">Вперёд ›</button>')+'</div>';
  el.innerHTML=h}
{const _ra6=renderAll;renderAll=function(){_ra6();try{dayboxDraw()}catch(e){console.error(e)}}}
setInterval(()=>{try{dayboxDraw()}catch(e){}},5000);
PATH_UI[4].d="Кнопка «+1 🎴» в блоке «Сегодня» на главной";PATH_UI[4].f=()=>{setTab("spin");setTimeout(()=>{const e=$("daybox");if(e)e.scrollIntoView({block:"center",behavior:"smooth"})},120)};
/* админ: удержание новичков и воронки */
{const _dsR=drawStats;drawStats=function(){_dsR();try{const R=stData,b=$("st-body");if(!R||!b||!R.retC)return;let box=$("st-ret");if(!box){box=document.createElement("div");box.id="st-ret";box.className="srcbox"}b.prepend(box);
  const pc=(a,n)=>n?Math.round(a/n*100)+"%":"—",T=R.retC.reduce((a,r)=>({n:a.n+r.n,d1:a.d1+r.d1,s5:a.s5+r.s5}),{n:0,d1:0,s5:0});
  box.innerHTML='<h4>📈 Удержание новичков (14 дней)</h4><p class="cln">Вернулись на 2-й день (D1), на 4-й (D3) и на 8-й (D7). Хорошо для игр: D1 30–40%, D7 10–15%.</p><table class="rett"><tr><th>Пришли</th><th>Новых</th><th>5+ карт</th><th>D1</th><th>D3</th><th>D7</th></tr>'+
    R.retC.map(r=>'<tr><td>'+r.day+'</td><td>'+r.n+'</td><td>'+pc(r.s5,r.n)+'</td><td>'+pc(r.d1,r.n)+'</td><td>'+pc(r.d3,r.n)+'</td><td>'+pc(r.d7,r.n)+'</td></tr>').join("")+'<tr class="tot"><td>Итого</td><td>'+T.n+'</td><td>'+pc(T.s5,T.n)+'</td><td>'+pc(T.d1,T.n)+'</td><td></td><td></td></tr></table>'+
    '<p class="cln"><b>Путь воина</b> (шагов пройдено → игроков): '+[0,1,2,3,4,5,6].map(k=>k+": "+((R.pathF||{})[k]||0)).join(" · ")+'</p><p class="cln"><b>Подарки новичка</b> (дней забрано → игроков): '+[0,1,2,3,4,5,6,7].map(k=>k+": "+((R.nbF||{})[k]||0)).join(" · ")+'</p>'}catch(e){console.error(e)}}}
/* ===================== 🎴 Мультиоткрытие: ×5 и ×10 ===================== */
function multiDraw(){let el=$("multi");const h=$("open")&&$("open").parentElement;if(!h||!S)return;const n=S.spins||0;
  if(!el){el=document.createElement("div");el.id="multi";el.className="multi";h.after(el);
    el.onclick=e=>{const b=e.target.closest("[data-mo]");if(b)openMulti(+b.dataset.mo)}}
  const show=n>=2&&!(typeof isPathNewbie==="function"&&isPathNewbie()&&(S.nOp||0)<3);el.hidden=!show;if(!show)return;
  const k=String(n>=10?2:n>=5?1:0)+(n<5?n:"");if(el.dataset.k===k)return;el.dataset.k=k;
  el.innerHTML=(n>=5?'<button type="button" data-mo="5">🎴 Открыть ×5</button>':'<button type="button" data-mo="'+n+'">🎴 Открыть все ×'+n+'</button>')+(n>=10?'<button type="button" class="x10" data-mo="10">🔥 Открыть ×10</button>':'')}
{const _ra8=renderAll;renderAll=function(){_ra8();try{multiDraw()}catch(e){}}}
setInterval(()=>{try{multiDraw()}catch(e){}},2000);
let multiBusy=false;
async function openMulti(n){if(multiBusy||!S)return;multiBusy=true;hap("medium");try{whoosh()}catch(e){}
  const r=await act("open_multi",{n});multiBusy=false;if(!r||!r.cards||!r.cards.length)return;renderAll();
  const C=r.cards,best=C.reduce((a,c)=>c.v>a.v?c:a,C[0]),tot=C.reduce((a,c)=>a+c.v,0),Lv=C.map(c=>revealLevel(c));
  const RC=["#9aa6bf","#34c759","#0a84ff","#bf5af2","#ff9f0a"],col=c=>c.f>=2?["","","#5ac8fa","#ffd23f","#ff3fd8"][c.f]||RC[HEROES[c.h][2]]:RC[HEROES[c.h][2]];
  const m=$("modal"),sh=$("msheet");m.hidden=false;
  sh.innerHTML='<div class="box mop2"><div class="mop-h"><b>🎴 Пачка ×'+C.length+'</b><span id="mop-sum">открываем…</span></div><div class="mop-stage"><div class="mop-rays"></div><div class="mop-g2" id="mop-g"></div></div>'+
    '<button type="button" class="mop-skip" id="mop-skip">⏩ Открыть все сразу</button><div class="mop-end" id="mop-end" hidden><div class="mop-best" id="mop-best"></div><div class="mop-b"><button type="button" class="craftbtn" id="mop-ok">Отлично!</button>'+(S.spins>=2?'<button type="button" class="mini2" id="mop-more">🎴 Ещё ×'+Math.min(S.spins,n)+'</button>':'')+'</div><button type="button" class="ghost" id="mop-sell" hidden></button></div></div>';
  const g=$("mop-g"),slots=[];
  C.forEach((c,i)=>{const w=document.createElement("div");w.className="mop-s";w.style.setProperty("--rc",col(c));w.style.setProperty("--d",(i*.07)+"s");w.style.setProperty("--fx",((i%3)-1)*-110+"%");w.style.setProperty("--fy",(-Math.floor(i/3)*100-60)+"%");
    w.innerHTML='<div class="mop-in"><div class="mop-back"><i>⚔️</i><b>ВОИНЫ<br>ЭПОХ</b></div><div class="mop-front"></div></div>';
    const d=bigMc(c,0);const v=d.querySelector(".v");if(v)v.innerHTML='<small>'+FIN[c.f].k+'</small><b class="num">'+fmt(c.v)+'</b>';w.querySelector(".mop-front").appendChild(d);
    if(c===best)w.classList.add("best");g.appendChild(w);slots.push({w,c,L:Lv[i],done:false});w.onclick=()=>flip(slots[i],true)});
  let sum=0,left=C.length,timer=0,idx=0;
  function flip(S2,fast){if(S2.done)return;S2.done=true;left--;if(!fast)try{S2.w.scrollIntoView({block:"nearest",behavior:"smooth"})}catch(e){}const L=S2.L;S2.w.classList.remove("tease");S2.w.classList.add("open","l"+L);
    try{sfx.reveal(Math.min(L,4))}catch(e){}if(L>=2){try{burst(L-1)}catch(e){}hap(L>=3?"heavy":"medium")}else if(!fast)hap("light");
    sum+=S2.c.v;$("mop-sum").innerHTML='на сумму <b class="num">'+fmt(sum)+'</b> 🪙';
    if(L>=3){const st=sh.querySelector(".mop-stage");st.classList.remove("boom");void st.offsetWidth;st.classList.add("boom");try{sfx.fanfare();hapN("success")}catch(e){}}
    if(!left)finish()}
  function next(){if(idx>=slots.length)return;const S2=slots[idx++];if(S2.done){next();return}
    if(S2.L>=2){S2.w.classList.add("tease");try{for(let k=0;k<3;k++)setTimeout(()=>sfx.rumble(k*.6),k*150)}catch(e){}timer=setTimeout(()=>{flip(S2);timer=setTimeout(next,S2.L>=3?900:420)},S2.L>=3?900:520)}
    else{flip(S2);timer=setTimeout(next,230)}}
  function finish(){clearTimeout(timer);$("mop-skip").hidden=true;const e=$("mop-end");e.hidden=false;
    best&&slots.find(x=>x.c===best).w.classList.add("crown");
    $("mop-best").innerHTML=Lv.some(l=>l>=2)?'⭐ Лучшая: <b>'+escH(HEROES[best.h][0])+'</b> · '+FIN[best.f].k+' · '+HT[HEROES[best.h][2]].k.toLowerCase():'Редких нет — повезёт в следующий раз!';
    /* выбор, что продать: тап по карточке ставит/снимает отметку; обычные отмечены сразу */
    const can=x=>x.c.f<5&&!x.sold&&S.cards.some(y=>y.id===x.c.id),sb=$("mop-sell"),k=()=>hhIs(NOW(),"coin")?1.5:1;
    slots.forEach(x=>{x.sel=can(x)&&x.c.f===0&&HEROES[x.c.h][2]===0;x.w.classList.toggle("msel",x.sel)});
    const upd=()=>{const L=slots.filter(x=>x.sel),v=L.reduce((a,x)=>a+sysV(x.c)*QUICK*k(),0);sb.hidden=false;sb.disabled=!L.length;sb.className="mop-sellb";
      sb.innerHTML=L.length?'💰 Продать выбранные ('+L.length+') · <b class="num">'+fmt(Math.round(v*100)/100)+'</b>':'Нажми на карточки, которые хочешь продать'};
    e.insertAdjacentHTML("afterbegin",'<p class="mop-hint">👆 Нажми на карточку, чтобы выбрать её для продажи</p>');
    slots.forEach(x=>{x.w.onclick=()=>{if(!can(x)){if(x.c.f>=5)toast("Эту карточку продать нельзя");return}x.sel=!x.sel;x.w.classList.toggle("msel",x.sel);hap("light");upd()}});upd();
    sb.onclick=async()=>{const L=slots.filter(x=>x.sel&&can(x));if(!L.length)return;sb.disabled=true;const q=await act("sellmany",{ids:L.map(x=>x.c.id)});
      if(q){try{sfx.coin()}catch(_){}hapN("success");toast("Продано "+q.n+" за "+fmt(q.got)+" 🪙");L.forEach(x=>{x.sel=false;x.sold=true;x.w.classList.remove("msel");x.w.classList.add("msold")});renderAll();upd()}else sb.disabled=false};
    $("mop-ok").onclick=closeModal;if($("mop-more"))$("mop-more").onclick=()=>{closeModal();setTimeout(()=>openMulti(n),120)}}
  $("mop-skip").onclick=()=>{clearTimeout(timer);slots.forEach((x,k)=>setTimeout(()=>flip(x,true),k*60))};
  setTimeout(next,C.length*70+450)}
/* ===================== 📦 Хранилище: большая заметная кнопка в «Картах» ===================== */
function capBarDraw(){const H=$("col-head");if(!H||!S)return;let b=$("capbar");if(!b){b=document.createElement("button");b.type="button";b.id="capbar";b.className="capbig";H.after(b);b.onclick=()=>{hap("light");openCap()}}
  const n=S.cards.length,c=capOf(S),pc=Math.min(100,n/c*100),full=n>=c-3;const k=n+"/"+c;if(b.dataset.k===k)return;b.dataset.k=k;b.classList.toggle("full",full);
  b.innerHTML='<i>📦</i><span><b>Хранилище: '+n+' / '+c+'</b><em class="cb-bar"><u style="width:'+pc+'%"></u></em><small>'+(full?(n>=c?"Места нет! Новые карточки не влезут":"Почти заполнено — осталось "+(c-n))+"":"свободно "+(c-n)+" мест")+'</small></span><strong>＋ Место</strong>'}
{const _ra9=renderAll;renderAll=function(){_ra9();try{capBarDraw()}catch(e){}}}
/* ---------- 🍀 счастливые часы: плашка с таймером + окно в начале события ---------- */
const HH_GO={drag:{b:"🐉 К дракону",f:()=>setTab("dragon")},coin:{b:"🎴 К коллекции",f:()=>setTab("col")},camp:{b:"🎯 В Лагерь",f:()=>openCamp()},gift:{b:"🎁 Забрать +3",f:null}};
async function hhGo(k){hap("light");if(k==="gift"){const r=await act("hh_claim");if(r){sfx.fanfare();hapN("success");burst(2);toast("🍀 +3 прокрутки! Удачи на счастливом часе");renderAll()}return}closeModal();HH_GO[k].f()}
function hhPop(e){const T=HH_T[e.k],o=document.createElement("div");o.className="hhpop";
  o.innerHTML=`<div class="hhcard"><div class="hhrays"></div><div class="hhclv">🍀</div><div class="hhk">Счастливый час!</div><div class="hhic">${T.ic}</div><div class="hhn">${T.n}</div><div class="hhd">${T.d}</div><div class="hht">⏳ <b data-hht>30:00</b></div><button type="button" class="hhbtn" data-hg>${HH_GO[e.k].b}</button><button type="button" class="hhx" data-hx>Позже</button></div>`;
  document.body.appendChild(o);try{sfx.fanfare()}catch(_){}hapN("success");
  o.onclick=ev=>{if(ev.target.closest("[data-hg]")){o.remove();hhGo(e.k)}else if(ev.target.closest("[data-hx]")||ev.target===o)o.remove()}}
function hhTick(){let b=$("hhbar");const now=NOW(),e=S&&ONLINE?hhNow(now):null;
  if(!e||e.k==="gift"&&S.hhGot===e.at){if(b)b.remove();document.querySelectorAll(".hhpop [data-hht]").forEach(x=>{const p=x.closest(".hhpop");if(p&&!e)p.remove()});return}
  const T=HH_T[e.k],ms=e.end-now,mm=String(Math.floor(ms/60e3)).padStart(2,"0"),ss=String(Math.floor(ms/1e3)%60).padStart(2,"0");
  if(!b){b=document.createElement("button");b.type="button";b.id="hhbar";b.className="hhbar";b.onclick=()=>{const x=hhNow(NOW());if(x)hhGo(x.k)}}
  const sec=["spin","dragon","camp","col"].map(k=>$("sec-"+k)).find(s=>s&&!s.hidden);if(sec&&b.parentElement!==sec)sec.prepend(b);
  b.innerHTML=`<span class="hhb-i">🍀${T.ic}</span><span class="hhb-t"><b>${T.n}</b><small>${T.d}</small></span><span class="hhb-c">${mm}:${ss}</span>`;
  document.querySelectorAll(".hhpop [data-hht]").forEach(x=>x.textContent=mm+":"+ss);
  let seen="";try{seen=localStorage.getItem("we-hh")||""}catch(_){}
  if(0&&window.CSOK&&seen!==String(e.at)&&!$("onb")&&!document.querySelector(".modal:not([hidden]),.hhpop")){try{localStorage.setItem("we-hh",e.at)}catch(_){}hhPop(e)}}
setInterval(()=>{try{if(!document.hidden)hhTick()}catch(err){}},1000);
{const _r=renderAll;renderAll=function(){_r.apply(this,arguments);try{hhTick()}catch(e){}}}
/* ---------- 💎 «почти достиг»: честно показываем, сколько реально осталось до гарантии эпика и до полной эпохи ---------- */
function nmEra(){const have=new Set((S.cards||[]).map(c=>c.h)),got=S.eras||{};let best=null;
  for(const E of ERAS){if(got[E.k])continue;const miss=E.h.filter(h=>!have.has(h)),n=E.h.length-miss.length;if(!n)continue;
    const it={E,n,miss};if(!miss.length)return it;if(!best||miss.length<best.miss.length||miss.length===best.miss.length&&n/E.h.length>best.n/best.E.h.length)best=it}
  return best}
function nmPity(){return Math.max(1,LPITY-(S.lpity||0))}
let nmLast="";
function nmDraw(){let el=$("nmbox");if(!S||!ONLINE||!$("open")){if(el)el.remove();return}
  if(!el){el=document.createElement("div");el.id="nmbox";el.className="nmbox";const row=$("open").parentElement;row.after(el);
    el.onclick=e=>{const b=e.target.closest("[data-nm]");if(!b)return;hap("light");if(b.dataset.nm==="era")setTab("album");else if(b.dataset.nm==="pity")toast("Если "+(LPITY-1)+" карточек подряд не будет легендарной, "+LPITY+"-я точно будет легендарной. Счётчик обнуляется, когда выпадает легенда")}}
  const left=nmPity(),pp=left<=1?100:Math.round((S.lpity||0)/LPITY*100),R=nmEra();
  let h=`<button type="button" class="nmrow lg${left<=10?" hot":""}" data-nm="pity"><i>👑</i><span><b>${left<=1?"Следующая карточка — точно легендарная!":"Легенда гарантирована через "+left+" "+plural(left,"прокрутку","прокрутки","прокруток")}</b><u><s style="width:${pp}%"></s></u></span></button>`;
  if(R){const t=R.E.h.length,done=!R.miss.length,names=R.miss.slice(0,2).map(i=>HEROES[i][0]).join(", ");
    h+=`<button type="button" class="nmrow${done||R.miss.length<=2?" hot":""}" data-nm="era"><i>${R.E.ic}</i><span><b>${done?"Эпоха «"+R.E.n+"» собрана — забери награду!":R.E.n+": "+R.n+" из "+t+" · не хватает "+(R.miss.length<=2?names:R.miss.length+" воинов")}</b><u><s style="width:${R.n/t*100}%"></s></u><small>награда: ${R.E.sp} 🎴 + ${fmtN(R.E.cash)} 🪙</small></span></button>`}
  if(h!==nmLast){const chg=nmLast!=="";nmLast=h;el.innerHTML=h;if(chg){el.classList.remove("nmpulse");void el.offsetWidth;el.classList.add("nmpulse")}}}
{const _r=renderAll;renderAll=function(){_r.apply(this,arguments);try{nmDraw()}catch(e){console.error(e)}}}
/* после обычной прокрутки (не легенды) — одна честная подсказка, если до цели правда рукой подать */
{const _a=act;act=async function(n,p){const pre=n==="open"&&S?{era:nmEra(),left:nmPity()}:null;const r=await _a(n,p);
  try{if(pre&&r&&r.card){const c=r.card;if(HEROES[c.h][2]>=3||c.f>=3){if(HEROES[c.h][2]>=3&&pre.left<=1)setTimeout(()=>toast("👑 Гарантия сработала! Счётчик легенды начался заново"),2300);return r}const now=nmEra(),left=nmPity();let msg="";
    if(now&&!now.miss.length&&!(pre.era&&pre.era.E.k===now.E.k&&!pre.era.miss.length))msg="🗺 Эпоха «"+now.E.n+"» собрана! Забери "+now.E.sp+" прокруток в альбоме";
    else if(now&&now.miss.length<=2&&ERA_OF[c.h]===now.E.k&&(!pre.era||pre.era.E.k!==now.E.k||now.miss.length<pre.era.miss.length))msg="🔥 Почти! До эпохи «"+now.E.n+"» не хватает: "+now.miss.map(i=>HEROES[i][0]).join(", ");
    else if(left<=5&&left<pre.left)msg=left<=1?"👑 Следующая карточка точно будет легендарной!":"👑 Ещё "+left+" "+plural(left,"прокрутка","прокрутки","прокруток")+" — и легенда гарантирована";
    if(msg)setTimeout(()=>toast(msg),2300)}}catch(e){}
  return r}}
/* ---------- ⭐ донаты для понта: Соавтор, звёздные титулы, Звезда дня, поддержка проекта ---------- */
const ttlTag=k=>'<span class="ttlb'+(TITLES[k].stars||TITLES[k].sup?" ttls":"")+(k==="author"?" ttla":"")+'">'+TITLES[k].ic+" "+TITLES[k].n+'</span>';
function flexTop(D){const own=S.titles||[],al=D.authLeft==null?TITLES.author.month:D.authLeft,nx=D.sdayNext?D.sdayNext.split("-").reverse().slice(0,2).join("."):null,me=escH(S.nick||S.name||"Ты");
  const btn=(k,st)=>own.includes(k)?'<button type="button" class="buy sm alt" disabled>✓ Уже твой</button>':'<button type="button" class="buy sm" data-ttlbuy="'+k+'">⭐ '+fmtN(st)+'</button>';
  return '<div class="dnhero"><b>⭐ Донат и понт</b><span>Всё здесь — только для красоты и славы. На силу и шансы не влияет</span></div>'+
  '<div class="dnauth"><div class="dnglow"></div><div class="dnah">'+ttlTag("author")+'<em>'+(al>0?"мест в этом месяце: "+al+" из "+TITLES.author.month:"места на месяц закончились")+'</em></div>'+
   '<h4>Стань Соавтором игры</h4><ul><li>✍️ Титул <b>«Соавтор»</b> рядом с ником навсегда — особый, переливающийся</li><li>💡 <b>Твою идею добавим в игру</b>: новый воин, событие, предмет, режим — в пределах разумного</li><li>↩️ Не получится сделать — вернём звёзды</li></ul>'+
   '<div class="dnprev">Так увидят все: '+ttlTag("author")+' <b>'+me+'</b></div>'+
   (own.includes("author")?'<button type="button" class="craftbtn" disabled>✓ Ты уже Соавтор</button>':'<button type="button" class="craftbtn dnbig" data-ttlbuy="author"'+(al>0?"":" disabled")+'>Стать Соавтором · ⭐ '+fmtN(TITLES.author.stars)+'</button>')+'</div>'+
  '<div class="ghd">🎖 Титулы навсегда</div><p class="gnote">Видны рядом с ником в топах, чате, на арене и в витрине.</p><div class="dnttl">'+
   ["immortal","emperor"].map(k=>'<div class="dntc">'+ttlTag(k)+'<small>'+me+'</small>'+btn(k,TITLES[k].stars)+'</div>').join("")+'</div>'+
  '<div class="ghd">🌟 Звезда дня</div><div class="dnday"><div><b>Твой ник и лучшая карточка весь день на главной у всех игроков</b><small>'+(nx?"Ближайший свободный день: "+nx:"Все дни заняты")+' · один игрок в день</small></div><button type="button" class="buy sm" data-buy="sday"'+(nx?"":" disabled")+'>⭐ '+SDAY.stars+'</button></div>'+
  ""}
$("gold-body").addEventListener("click",e=>{const t=e.target.closest("button");if(!t||t.disabled)return;
  if(t.dataset.ttlbuy){hap("light");return buyItem({item:"title",k:t.dataset.ttlbuy})}
  if(t.dataset.supn){hap("light");const i=$("dn-n");if(i)i.value=t.dataset.supn;document.querySelectorAll(".dnp").forEach(x=>x.classList.toggle("on",x===t));return}
  if(t.dataset.sup){
    const input=$("dn-n");
    if(!input)return;
    const n=input.valueAsNumber,min=Number(input.min),max=input.max?Number(input.max):null;
    if(!Number.isSafeInteger(n)||n<min||(max!==null&&n>max)){toast("Выбери целую сумму от "+fmtN(min)+(max!==null?" до "+fmtN(max):"")+" ⭐");input.focus();return}
    hap("light");
    return buyItem({item:t.dataset.sup==="gift"?"game_gift":"support",n});
  }});
function flexDone(k){const T=TITLES[k],m=$("modal"),sh=$("msheet");m.hidden=false;sfx.fanfare();burst(4);hapN("success");
  sh.innerHTML='<div class="box nickbox grant dndone"><h3>'+(k==="author"?"✍️ Ты — Соавтор игры!":T.ic+" Титул «"+T.n+"» твой!")+'</h3><div class="dnprev big">'+ttlTag(k)+' <b>'+escH(S.nick||S.name||"")+'</b></div>'+
    (k==="author"?'<p>Теперь самое интересное: напиши свою идею в @voinyepohbotadmn. Новый воин, событие, режим — расскажи, что хочешь увидеть в игре.</p><button type="button" class="craftbtn" id="dn-idea">💡 Написать идею</button>':'<p>Его уже видят все рядом с твоим ником. Сменить титул можно в профиле → «Титулы».</p>')+
    '<button type="button" class="ghost" id="dn-ok">Отлично</button></div>';
  const i=$("dn-idea");if(i)i.onclick=()=>{try{tg.openTelegramLink("https://t.me/voinyepohbotadmn")}catch(e){open("https://t.me/voinyepohbotadmn")}};$("dn-ok").onclick=()=>{closeModal();renderAll()}}
function flexDay(d){const t=d===today(NOW());sfx.fanfare();burst(3);hapN("success");toast("🌟 Ты — Звезда дня "+(t?"прямо сейчас! Тебя видят все на главной":d.split("-").reverse().join(".")+"! В этот день тебя увидят все"))}
{const _ps=payShow;payShow=function(r){
  if(r?.status==="done"&&r.item==="game_gift"){
    loadGold();hapN("success");
    const m=$("modal"),sh=$("msheet");
    m.hidden=false;
    sh.innerHTML='<div class="box nickbox grant dndone"><h3>🎁 Спасибо за подарок игре!</h3><p>Получен платёж: '+fmtN(r.res?.n||0)+' ⭐.</p><button type="button" class="craftbtn" id="dn-ok">Готово</button></div>';
    $("dn-ok").onclick=closeModal;
    return;
  }
  if(r&&r.status==="done"&&r.item==="support"){const R=r.res||{};renderAll();loadGold();sfx.fanfare();burst(3);hapN("success");
  const m=$("modal"),sh=$("msheet");m.hidden=false;sh.innerHTML='<div class="box nickbox grant dndone"><h3>❤️ Спасибо!</h3><p>Твои '+R.n+' ⭐ пойдут на новых воинов, события и сервер. Это правда помогает игре расти.</p>'+(R.ttl?'<div class="dnprev big">'+ttlTag("patron")+' <b>'+escH(S.nick||S.name||"")+'</b></div><p>Тебе выдан титул «Меценат»!</p>':R.tot<SUP.title?'<p class="cln">До титула «Меценат» осталось '+(SUP.title-R.tot)+' ⭐</p>':'')+'<button type="button" class="craftbtn" id="dn-ok">Обнять разработчика 🤗</button></div>';$("dn-ok").onclick=closeModal;return}
  return _ps(r)}}
/* 🌟 Звезда дня на главной */
function sdayDraw(){let el=$("sdaybar");const d=S&&S.sday;if(!d||!ONLINE||!$("sec-spin")){if(el)el.remove();return}
  if(!el){el=document.createElement("button");el.type="button";el.id="sdaybar";el.className="sdaybar";$("sec-spin").prepend(el);el.onclick=()=>{hap("light");if(d.uid===S.uid)toast("🌟 Сегодня ты Звезда дня — тебя видят все!");else openGold("flex")}}
  const c=d.card,key=d.uid+"|"+(c&&c.id);if(el.dataset.k===key)return;el.dataset.k=key;
  el.innerHTML='<span class="sdi">🌟</span><span class="sdt"><small>ЗВЕЗДА ДНЯ</small><b></b>'+(c?'<em>'+escH(HEROES[c.h][0])+' · '+fmtC(c.v)+'</em>':"")+'</span><span class="sdq">Хочешь сюда?</span>';
  fxName(el.querySelector("b"),"",d.name,d.uid)}
{const _r=renderAll;renderAll=function(){_r.apply(this,arguments);try{sdayDraw()}catch(e){console.error(e)}}}
/* чужой звёздный титул — тап по нему открывает, где такой взять */
document.addEventListener("click",e=>{const b=e.target.closest(".ttlb[data-ttl]");if(!b)return;const T=TITLES[b.dataset.ttl];if(!T||!(T.stars||T.sup))return;e.stopPropagation();hap("light");
  toast(T.ic+" «"+T.n+"» — "+(T.sup?"титул за поддержку проекта":"титул из «Донат и понт»")+". Открываю…");setTimeout(()=>openGold("flex"),700)},true);
/* один раз рассказать, что донаты есть: тем, кто уже втянулся (30+ прокруток), не новичкам */
setInterval(()=>{return;try{if(!window.CSOK||!S||!ONLINE||document.hidden||(S.nOp||0)<40||$("onb")||document.querySelector(".modal:not([hidden]),.hhpop"))return;let seen=0;try{seen=+localStorage.getItem("we-don1")||0}catch(e){}if(seen)return;
  try{localStorage.setItem("we-don1",1)}catch(e){}const m=$("modal"),sh=$("msheet");m.hidden=false;
  sh.innerHTML='<div class="box nickbox dnann"><h3>⭐ Новое: Донат и понт</h3><div class="dnprev big">'+ttlTag("author")+' <b>'+escH(S.nick||S.name||"")+'</b></div><ul class="dnul"><li>✍️ <b>Стань Соавтором</b> — твою идею добавим в игру (3 места в месяц)</li><li>🎖 Титулы «Бессмертный» и «Император» рядом с ником</li><li>🌟 <b>Звезда дня</b> — тебя видят все на главной</li><li>❤️ Поддержать проект на любую сумму</li></ul><p class="cln">Только для красоты — на силу и шансы не влияет.</p><button type="button" class="craftbtn" id="dn-go">Посмотреть</button><button type="button" class="ghost" id="dn-x">Позже</button></div>';
  $("dn-go").onclick=()=>{closeModal();openGold("flex")};$("dn-x").onclick=closeModal}catch(e){}},20000);
/* ---------- 🎨 косметика: своя анимация выпадения, фон профиля, подарки друзьям ---------- */
function dfxPlay(k,host){host=host||$("stage");if(!host||!DFX[k])return;const o=document.createElement("div");o.className="dfx dfx-"+k;let h="";
  if(k==="storm"){h='<i class="dfx-dark"></i>'+[[-30,0],[40,1],[5,2]].map(([x,i])=>'<svg class="dfx-bolt" style="left:calc(50% + '+x+'%);animation-delay:'+(i*.18)+'s" viewBox="0 0 60 200"><path d="M34 0 L12 92 L30 92 L8 200 L52 74 L32 74 L48 0Z"/></svg>').join("")+'<i class="dfx-flash"></i>'}
  else if(k==="fire"){h='<i class="dfx-glow"></i>';for(let i=0;i<26;i++)h+='<i class="dfx-fl" style="left:'+(4+Math.random()*92)+'%;animation-delay:'+(Math.random()*.7).toFixed(2)+'s;--s:'+(.6+Math.random()*1.1).toFixed(2)+'"></i>'}
  else{for(let i=0;i<14;i++)h+='<i class="dfx-sh" style="left:'+(Math.random()*110-10)+'%;top:'+(Math.random()*40-20)+'%;animation-delay:'+(Math.random()*.9).toFixed(2)+'s"></i>';for(let i=0;i<22;i++)h+='<i class="dfx-sp" style="left:'+(Math.random()*100)+'%;top:'+(Math.random()*100)+'%;animation-delay:'+(Math.random()*1.2).toFixed(2)+'s"></i>'}
  o.innerHTML=h;host.appendChild(o);if(k==="storm"){host.classList.add("dfx-shake");setTimeout(()=>host.classList.remove("dfx-shake"),700)}setTimeout(()=>o.remove(),2300)}
{const _a=act;act=async function(n,p){const r=await _a(n,p);try{if(n==="open"&&r&&r.card&&S&&S.dfxOn)dfxPlay(S.dfxOn)}catch(e){}return r}}
const pbgBan=(k,name)=>'<div class="pbgb pbg-'+k+'"><i></i><i></i><i></i>'+(name?'<b>'+escH(name)+'</b>':"")+'</div>';
{const _os=openShowcase;openShowcase=function(F){_os.apply(this,arguments);const k=F&&F.pbg;if(!k||!PBG[k])return;
  const put=()=>{const t=$("msheet").querySelector(".wsh .top");if(!t||t.querySelector(".pbgb"))return !!t;t.classList.add("haspbg");t.insertAdjacentHTML("afterbegin",pbgBan(k).replace('class="pbgb','class="pbgb pbgbg'));return true};
  if(!put())setTimeout(put,300)}}
const presStars=w=>w==="vip"?VIP_T[1].stars:SHOP[w]?SHOP[w].stars:(()=>{const [c,k]=w.split(":");return (c==="t"?TITLES:c==="d"?DFX:PBG)[k].stars})();
let presW="vip";
function cosHTML(){const own=t=>S[t]||[],on=t=>S[t+"On"]||"";
  let v='<div class="ghd">✨ Своя анимация выпадения</div><p class="gnote">Каждый раз, когда ты открываешь карточку. Нажми на карточку — посмотри, как это выглядит.</p><div class="cosg">'+
   Object.keys(DFX).map(k=>{const K=DFX[k],h=own("dfx").includes(k),a=on("dfx")===k;return '<div class="cosc'+(a?" on":"")+'"><div class="cosp dfxp" data-dfxp="'+k+'"><span>'+K.ic+'</span></div><b>'+K.n+'</b>'+
    (h?'<button type="button" class="buy sm alt" data-cos="dfx" data-k="'+(a?"":k)+'">'+(a?"✓ Включена":"Включить")+'</button>':'<button type="button" class="buy sm" data-cosbuy="dfx" data-k="'+k+'">⭐ '+K.stars+'</button>')+'</div>'}).join("")+'</div>';
  v+='<div class="ghd">🖼 Фон профиля</div><p class="gnote">Живой фон в твоей витрине — его видят все, кто к тебе заходит.</p><div class="cosg c2">'+
   Object.keys(PBG).map(k=>{const K=PBG[k],h=own("pbg").includes(k),a=on("pbg")===k;return '<div class="cosc'+(a?" on":"")+'">'+pbgBan(k,S.nick||S.name)+'<b>'+K.ic+' '+K.n+'</b>'+
    (h?'<button type="button" class="buy sm alt" data-cos="pbg" data-k="'+(a?"":k)+'">'+(a?"✓ Стоит":"Поставить")+'</button>':'<button type="button" class="buy sm" data-cosbuy="pbg" data-k="'+k+'">⭐ '+K.stars+'</button>')+'</div>'}).join("")+'</div>';
  v+='<div class="ghd">🎁 Подарить другу</div><div class="presb"><p>Сделай другу сюрприз — он получит подарок сразу и узнает, что это от тебя.</p><div class="presg">'+
   Object.keys(PRESENT).map(w=>'<button type="button" class="presc'+(w===presW?" on":"")+'" data-presw="'+w+'"><span>'+PRESENT[w].ic+'</span><b>'+PRESENT[w].n+'</b><small>⭐ '+presStars(w)+'</small></button>').join("")+'</div>'+
   '<div class="dnsr"><input id="pres-n" placeholder="Ник друга" autocomplete="off"><button type="button" class="craftbtn" data-pres="1">🎁 Подарить</button></div></div>';
  return v}
{const _ft=flexTop;flexTop=function(D){return _ft(D)+cosHTML()}}
$("gold-body").addEventListener("click",async e=>{const t=e.target.closest("button,[data-dfxp]");if(!t||t.disabled)return;
  if(t.dataset.dfxp){hap("light");dfxPlay(t.dataset.dfxp,t);return}
  if(t.dataset.cosbuy){hap("light");return buyItem({item:"cos",t:t.dataset.cosbuy,k:t.dataset.k})}
  if(t.dataset.cos){hap("light");const r=await act("cos_set",{t:t.dataset.cos,k:t.dataset.k});if(r){sfx.coin();renderGold();if(r.t==="dfx"&&r.k)setTimeout(()=>toast("✨ Включено! Открой карточку — увидишь"),100)}return}
  if(t.dataset.presw){hap("light");presW=t.dataset.presw;document.querySelectorAll(".presc").forEach(x=>x.classList.toggle("on",x===t));return}
  if(t.dataset.pres){const n=String(($("pres-n")||{}).value||"").trim();if(!n){toast("Напиши ник друга");return}hap("light");return buyItem({item:"present",w:presW,nick:n})}});
{const _ps=payShow;payShow=function(r){if(r&&r.status==="done"&&(r.item==="cos"||r.item==="present")){renderAll();loadGold();sfx.fanfare();burst(3);hapN("success");const R=r.res||{};
  if(r.item==="present")toast("🎁 Подарок для "+R.tn+" отправлен! Он узнает, что это от тебя");else{const K=(R.t==="pbg"?PBG:DFX)[R.k];toast(K.ic+" «"+K.n+"» твоё!"+(R.t==="dfx"?" Открой карточку — посмотри":""));if(R.t==="dfx")setTimeout(()=>{setTab("spin");setTimeout(()=>dfxPlay(R.k),400)},900)}return}
  return _ps(r)}}
/* получил подарок от друга */
setInterval(()=>{try{if(!S||!ONLINE||!(S.prs&&S.prs.length)||document.hidden||$("onb")||document.querySelector(".modal:not([hidden]),.hhpop"))return;const L=S.prs.slice();S.prs=[];act("present_seen");
  const m=$("modal"),sh=$("msheet");m.hidden=false;sfx.fanfare();burst(4);hapN("success");
  sh.innerHTML='<div class="box nickbox prespop"><div class="presbox">🎁</div><h3>Тебе подарок!</h3>'+L.map(x=>'<p><b>'+escH(x.f)+'</b> подарил тебе '+(PRESENT[x.w]?PRESENT[x.w].ic+" <b>"+PRESENT[x.w].n+"</b>":"подарок")+'</p>').join("")+'<p class="cln">Всё уже в игре. Скажи спасибо — или подари что-нибудь в ответ 😉</p><button type="button" class="craftbtn" id="pr-ok">Ура!</button><button type="button" class="ghost" id="pr-back">🎁 Подарить в ответ</button></div>';
  $("pr-ok").onclick=closeModal;$("pr-back").onclick=()=>{closeModal();openGold("flex");setTimeout(()=>{const i=$("pres-n");if(i){i.value=L[L.length-1].f;i.scrollIntoView({block:"center"})}},500)}}catch(e){}},3000);
/* ---------- 🎟 большой розыгрыш: каждый друг = билет ---------- */
{const _dc=drawChal;drawChal=function(){_dc.apply(this,arguments);try{const C=chData,box=$("chal");if(!C||!C.big||!box)return;box.classList.add("bigc");
  const hm=t=>new Date(t+3*3600e3).toISOString().slice(11,16),dd=t=>new Date(t+3*3600e3).toISOString().slice(5,10).split("-").reverse().join("."),T=C.tickets||0,my=(C.me&&C.me.n)||0,ch=T&&my?Math.max(1,Math.round(my/T*100)):0;
  box.querySelector(".chal-h span").textContent="🎟 РОЗЫГРЫШ $15 · $8 · 100 ⭐";
  $("chal-t").innerHTML=C.phase==="soon"?'Старт <b>'+dd(C.start)+' в '+hm(C.start)+'</b>. Готовь список друзей — каждый друг будет билетом!':'<b>Каждый приглашённый друг = 1 билет.</b> 5 друзей — 5 билетов, 20 — 20 билетов. Чем больше билетов, тем больше шанс выиграть! Итоги <b>'+dd(C.end)+' в '+hm(C.end)+'</b>';
  $("chal-p").innerHTML=C.prizes.map((p,k)=>'<div class="bigpz"><span>'+["🥇","🥈","🥉"][k]+'</span><b>'+p+'</b><small>'+((C.pnote||[])[k]||"")+'</small></div>').join("");
  if(C.phase!=="soon")$("chal-me").innerHTML='<div class="bigme"><div class="bigt"><b>🎟 '+my+'</b><span>'+plural(my,"твой билет","твоих билета","твоих билетов")+'</span></div><div class="bigt"><b>'+(ch?ch+"%":"0%")+'</b><span>твой шанс</span></div><div class="bigt"><b>'+T+'</b><span>'+plural(T,"билет","билета","билетов")+' всего</span></div></div><p class="bigtip">'+(my?"🔥 Ещё 1 друг — и шанс вырастет до "+Math.round((my+1)/(T+1)*100)+"%":"👆 Пригласи 1 друга — и ты уже в розыгрыше!")+'</p>';
  {const tp=$("chal-top");if(tp&&/никто не набрал/.test(tp.textContent))tp.innerHTML='<div class="empty">Пока никого — пригласи первого друга и стань первым участником!</div>'}
  $("chal-rules").textContent="Билет — за каждого нового игрока, который пришёл по твоей ссылке с "+dd(C.start)+" "+hm(C.start)+" до "+dd(C.end)+" "+hm(C.end)+" (по Минску) и открыл хотя бы "+C.need+" карточки. От 1 друга ты участник. В "+hm(C.end)+" бот случайно выбирает трёх разных победителей: чем больше билетов, тем выше шанс. 1 место — $15 на игровой баланс (зачисляется звёздами) и карточка, которую сделаем специально для тебя с твоей подписью. 2 место — $8 на баланс и 10 прокруток. 3 место — 100 ⭐ на баланс и 5 прокруток. Накрутка ботами и пустыми аккаунтами — снятие с розыгрыша."}catch(e){console.error(e)}}}
/* один раз за розыгрыш — большое окно, чтобы точно увидели */
setInterval(()=>{return;try{const C=chData;if(!C||!C.big||C.chest||C.phase==="done"||!S||!ONLINE||(S.nOp||0)<3||document.hidden||$("onb")||document.querySelector(".modal:not([hidden]),.hhpop"))return;const key="we-big-"+C.id+"-"+C.phase;let seen="";try{seen=localStorage.getItem(key)}catch(e){}if(seen)return;try{localStorage.setItem(key,1)}catch(e){}
  const m=$("modal"),sh=$("msheet");m.hidden=false;sfx.fanfare();burst(3);
  sh.innerHTML='<div class="box nickbox bigpop"><div class="bigrays"></div><div class="bigk">🎟 РОЗЫГРЫШ</div><div class="bigusd">$15</div><div class="bigsub">+ карточка с твоей подписью</div><div class="bigrow"><div><b>🥈 $8</b><small>+10 прокруток</small></div><div><b>🥉 100 ⭐</b><small>+5 прокруток</small></div></div><small class="bignote">все призы — на баланс в игре</small>'+
    '<div class="bigrule"><b>Каждый приглашённый друг = 1 билет</b><span>Больше друзей — больше билетов — больше шанс!</span></div><button type="button" class="hhbtn" id="big-go">👥 Пригласить друзей</button><button type="button" class="hhx" id="big-x">Позже</button></div>';
  $("big-go").onclick=()=>{closeModal();setTab("spin");setTimeout(()=>{const b=$("chal");if(b){b.scrollIntoView({block:"center"});const g=$("chal-go");if(g)g.click()}},300)};$("big-x").onclick=closeModal}catch(e){}},4000);
/* ---------- новичок открыл игру и ничего не нажал: через 4 с кнопка зовёт, через 10 с первая карточка открывается сама ---------- */
{let touched=false,done=false;const t0=Date.now();["pointerdown","keydown","touchstart"].forEach(ev=>addEventListener(ev,()=>{touched=true},{capture:true,once:true}));
  const it=setInterval(()=>{try{if(done||touched){clearInterval(it);return}if(!S)return;
    if((S.cards||[]).length||(S.nOp||0)>0||(S.spins||0)<=0){clearInterval(it);return}
    if(!$("sec-spin")||$("sec-spin").hidden||!$("modal").hidden||document.querySelector(".terms,.hhpop"))return;
    const el=Date.now()-t0,b=$("open");if(el>4000&&b)b.classList.add("autonudge");
    if(el>10000){done=true;clearInterval(it);if(b)b.classList.remove("autonudge");try{scrollTo({top:0,behavior:"smooth"})}catch(e){}setTimeout(()=>{if(!touched)open()},400)}}catch(e){}},500)}
/* ---------- 🎬 экран для ежедневного видео (только админ): «100 000 игроков до Нового года» ---------- */
const VID={start:Date.UTC(2026,10,2)-3*3600e3,goal:100000,ny:Date.UTC(2026,11,31,21)};
function vidOpen(){const R=stData;if(!R)return toast("Сначала обнови статистику");const now=NOW(),day=Math.floor((now-VID.start)/864e5)+1,tot=R.players||0,left=Math.max(0,VID.goal-tot),dl=Math.max(1,Math.ceil((VID.ny-now)/864e5)),need=Math.ceil(left/dl);
  const src=(R.srcs||[]).find(r=>r.code==="d"+(day-1)),p=Math.min(100,tot/VID.goal*100);
  const o=document.createElement("div");o.className="vids";
  o.innerHTML='<div class="vbg"><i></i><i></i><i></i></div><div class="vin"><div class="vtag">ВОИНЫ ЭПОХ · ЧЕЛЛЕНДЖ</div><div class="vday">ДЕНЬ <b>'+day+'</b><small>/ 60</small></div>'+
   '<div class="vgoal">цель: <b>100 000</b> игроков до Нового года 🎄</div><div class="vnum" data-to="'+tot+'">0</div><div class="vlbl">игроков сейчас</div>'+
   '<div class="vbar"><s style="--p:'+Math.max(.6,p).toFixed(2)+'%"></s><em>'+(p<1?p.toFixed(2):p.toFixed(1))+'%</em></div>'+
   '<div class="vrow"><div><b>+'+fmtN(R.newYesterday||0)+'</b><span>вчера</span></div><div><b>+'+fmtN(R.newToday||0)+'</b><span>сегодня</span></div><div><b>'+dl+'</b><span>'+plural(dl,"день","дня","дней")+' до НГ</span></div></div>'+
   '<div class="vneed">нужно <b>'+fmtN(need)+'</b> новых игроков в день</div>'+(src?'<div class="vsrc">📹 из вчерашнего видео пришло: <b>'+(src.fresh||0)+'</b></div>':'')+
   '<div class="vbot">@VoinyEpohBot</div><div class="vhint">метка для сегодняшнего видео: <b>s_d'+day+'</b> · тап — заново · ✕ — закрыть</div></div><button type="button" class="vx">✕</button>';
  document.body.appendChild(o);const run=()=>{const n=o.querySelector(".vnum"),to=+n.dataset.to,t0=performance.now();o.classList.remove("go");void o.offsetWidth;o.classList.add("go");
    const st=t=>{const k=Math.min(1,(t-t0)/10000),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;n.textContent=fmtN(Math.round(to*e));if(k<1)requestAnimationFrame(st)};requestAnimationFrame(st)};run();
  o.onclick=e=>{if(e.target.closest(".vx")){o.remove();return}run()}}
{const _ds=drawStats;drawStats=function(){_ds.apply(this,arguments);try{const b=$("st-body");if(!b||$("vid-go"))return;const x=document.createElement("button");x.type="button";x.id="vid-go";x.className="craftbtn";x.textContent="🎬 Экран для видео: день и игроки";x.onclick=vidOpen;b.prepend(x)}catch(e){}}}
/* ---------- 🎟 промокоды: окно для игрока + управление для админа ---------- */
function promoOpen(){if(!ONLINE)return toast("Промокоды работают в игре через Telegram");const m=$("modal"),sh=$("msheet");m.hidden=false;
  sh.innerHTML='<div class="box nickbox prbox"><div class="prtk">🎟</div><h3>Промокод</h3><p class="cln">Коды бывают в видео и постах канала. Введи — и забери награду</p><input id="pr-in" maxlength="24" autocomplete="off" autocapitalize="characters" placeholder="Например, ДЕНЬ1"><button type="button" class="craftbtn" id="pr-go">Активировать</button><button type="button" class="ghost" id="pr-x">Закрыть</button></div>';
  const i=$("pr-in"),go=async()=>{const v=i.value.trim();if(!v){i.focus();return}$("pr-go").disabled=true;const r=await act("promo_use",{code:v});$("pr-go").disabled=false;
    if(r&&r.rs){closeModal();sfx.fanfare();burst(4);hapN("success");toast("🎟 "+r.msg);try{if(typeof window.pullStars==="function")window.pullStars()}catch(e){}return}
    if(r&&r.live){closeModal();sfx.fanfare();burst(4);hapN("success");renderAll();showGrant({cards:[r.card]},"🎥 Карточка с эфира"+(r.sp?" + "+r.sp+" 🎴":""));return}
    if(r){sfx.fanfare();burst(3);hapN("success");renderAll();sh.innerHTML='<div class="box nickbox prbox"><div class="prtk ok">🎁</div><h3>Код активирован!</h3><div class="prrw">'+(r.st?'<b>+'+r.st+' ⭐</b><span>на игровой баланс</span>':'')+(r.gift?'<b>🎁 '+r.gift+'</b><span>NFT-подарок — уже в твоих подарках</span>':'')+(r.chest?'<b>📦 '+r.chest+'</b><span>в твоих сундуках</span>':'')+(r.sp?'<b>+'+r.sp+' 🎴</b><span>прокруток</span>':'')+(r.casino?'<b>+'+r.casino+' 🎰</b><span>бесплатные бонусные попытки в таверне</span>':'')+(r.cash?'<b>+'+fmtN(r.cash)+' 🪙</b><span>монет</span>':'')+(r.x2?'<b>×'+(r.xmul||2)+' ⭐</b><span>'+(r.ny?'к каждому пополнению от '+r.ny+' ⭐. Действует до 00:00 1 января по Минску':r.x2until?'к одному пополнению на любую сумму. Действует до '+x2T(r.x2until)+' по Минску, потом сгорает'+(r.ak?'. Пополнишь от 500 ⭐ — ещё '+(r.akn||2)+' Королевских сундука бесплатно':''):'к пополнению баланса (бонус до '+r.x2+' ⭐)')+'</span>':'')+(r.bon?'<b>+'+r.bon+' ⭐</b><span>в подарок к следующему пополнению баланса'+(r.bmin?' от '+r.bmin+' ⭐':'')+(r.until?' — до '+new Date(r.until).toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit",timeZone:"Europe/Moscow"})+' МСК':'')+'</span>':'')+'</div><button type="button" class="craftbtn" id="pr-ok">'+((r.x2||r.bon)&&!r.sp&&!r.cash?(r.bon?"⭐ Пополнить"+(r.bmin?" от "+r.bmin:"")+" и забрать +"+r.bon:"⭐ Пополнить с ×"+(r.xmul||2)):r.casino?"К бонусным спинам":"Крутить!")+'</button></div>';$("pr-ok").onclick=()=>{closeModal();if((r.x2||r.bon)&&!r.sp&&!r.cash)openGold("flex");else if(r.casino)openCas();else setTab("spin")}}
    else{i.classList.remove("shk");void i.offsetWidth;i.classList.add("shk")}};
  $("pr-go").onclick=go;i.onkeydown=e=>{if(e.key==="Enter")go()};$("pr-x").onclick=closeModal;setTimeout(()=>i.focus(),200)}
/* ссылка ?promo=КОД — сразу открывает окно с подставленным кодом */
{const q=new URLSearchParams(location.search).get("promo");if(q){const t=setInterval(()=>{if(!S)return;clearInterval(t);setTimeout(()=>{promoOpen();const i=$("pr-in");if(i)i.value=q},900)},400)}}
let promoL=null,paMode="bon";
async function promoAdmin(box){const $=id=>box.querySelector("#"+id)||document.getElementById(id);const r=await act("pcode_list");if(!r)return;promoL=r.list.filter(p=>!/^(РЕФ|ЭПОХ)/.test(p.code));const pc=(a,b)=>b?Math.round(a/b*100)+"%":"—",dt=t=>t?new Date(t+3*3600e3).toISOString().slice(5,10).split("-").reverse().join("."):"∞";
  const comeback=r.return30;
  const gift=r.ret11;
  const giftStats=gift?'<div class="tk-how"><b>🎁 ВЕРНИСЬ50 · 60 минут с отправки</b><p>В списке: '+fmtN(gift.eligible)+' · отправлено: '+fmtN(gift.delivered)+' · вернулись: '+fmtN(gift.returned)+' · ввели код: '+fmtN(gift.activated)+'</p></div>':'';
  const comebackStats=comeback?'<div class="tk-how"><b>📬 СНОВАВСТРОЮ100 · возврат после 48 часов</b><p>В списке: '+fmtN(comeback.eligible)+' · получили сообщение: '+fmtN(comeback.delivered)+' · вернулись: '+fmtN(comeback.returned)+' · ввели код: '+fmtN(comeback.activated)+'</p></div>':'';
  box.innerHTML='<h4>🎟 Промокоды</h4>'+giftStats+comebackStats+'<div class="prnew'+(paMode==="bon"?" bonly":"")+'"><div class="prmode"><button type="button" data-pmode="rw" class="'+(paMode==="rw"?"on":"")+'">🎴 Награда</button><button type="button" data-pmode="bon" class="'+(paMode==="bon"?"on":"")+'">⭐ Только звёзды сверху</button></div><input id="pa-code" maxlength="24" placeholder="'+(paMode==="bon"?"КОД, например ВОИН300":"КОД, например ДЕНЬ1")+'"><div class="prnr prrw"><label>🎴<input id="pa-sp" type="number" value="3" min="0"></label><label>🪙<input id="pa-cash" type="number" value="0" min="0"></label><label>Множитель<select id="pa-mul"><option value="2">×2</option><option value="3">×3</option></select></label><label title="Максимум бонусных звёзд">Бонус до ⭐<input id="pa-x2" type="number" value="0" min="0" max="5000"></label><label>лимит<input id="pa-mx" type="number" value="0" min="0" title="0 — без лимита"></label><label>дней<input id="pa-days" type="number" value="0" min="0" step="any" title="0 — бессрочно, можно 0.5"></label></div><div class="prnr prbon"><label title="Сколько звёзд дать сверху к пополнению">🎁 +⭐ сверху<input id="pa-bon" type="number" value="0" min="0" step="50"></label><label title="Минимальная сумма пополнения, с которой срабатывает бонус">от суммы ⭐<input id="pa-bmin" type="number" value="0" min="0" step="50"></label></div><button type="button" class="craftbtn" id="pa-go">Создать / изменить</button><small>🎁 +⭐ сверху — игрок вводит код и при пополнении баланса получает эти звёзды в подарок (один раз). «От суммы» — минимальное пополнение, с которого бонус срабатывает (0 — с любого). ×2 или ×3 действует на следующее пополнение. Поле «Бонус до» ограничивает число дополнительных звёзд. Лимит 0 — без ограничений, дней 0 — бессрочно. Ссылка с кодом: t.me/VoinyEpohBot?startapp=… не нужна — игрок вводит код в меню «Ещё → Промокод»</small></div>'+
   (promoL.length?'<div class="prl"><div class="prr h"><b>код</b><b>награда</b><b>ввели</b><b>новые</b><b>3+ карт</b><b>вернулись</b><b>до</b></div>'+promoL.map((P,i)=>'<div class="prr'+(P.off?" off":"")+'"><span data-pi="'+i+'"></span><i>'+(P.sp?P.sp+"🎴":"")+(P.cash?" "+fmtN(P.cash)+"🪙":"")+(P.x2?" ×"+(P.xmul||2)+" ⭐ до "+P.x2:"")+(P.bon?" 🎁+"+P.bon+"⭐"+(P.bmin?" от "+P.bmin:""):"")+(P.st?" "+P.st+"⭐":"")+(P.builtin?'<br><small>📌 '+P.note+'</small>':'')+'</i><b>'+P.n+(P.mx?"/"+P.mx:"")+'</b><i>'+(P.nw||0)+'</i><i>'+pc(P.a3||0,P.n)+'</i><i>'+pc(P.back||0,P.n)+'</i><i><button type="button" class="mini2" data-pwho="'+i+'" title="Кто ввёл">👥</button>'+(P.builtin?'':'<button type="button" class="mini2" data-poff="'+i+'">'+(P.off?"вкл":"выкл")+'</button><button type="button" class="mini2 prdel" data-pdel="'+i+'" title="Удалить">🗑</button>')+' '+dt(P.until)+'</i></div>').join("")+'</div><div id="pa-who"></div>':'<small>Кодов пока нет</small>');
  box.querySelectorAll("[data-pi]").forEach(e=>e.textContent=promoL[+e.dataset.pi].code);
  box.querySelectorAll("[data-pmode]").forEach(b=>b.onclick=()=>{const c=$("pa-code").value;paMode=b.dataset.pmode;promoAdmin(box).then(()=>{$("pa-code").value=c})});
  $("pa-go").onclick=async()=>{const B=paMode==="bon";if(B&&!(+$("pa-bon").value>0)){toast("Укажи, сколько ⭐ дать сверху");return}const r=await act("pcode_set",{code:$("pa-code").value,sp:B?0:+$("pa-sp").value,cash:B?0:+$("pa-cash").value,x2:B?0:+$("pa-x2").value,xmul:+$("pa-mul").value,bon:+$("pa-bon").value,bmin:+$("pa-bmin").value,mx:+$("pa-mx").value,days:+$("pa-days").value});if(r){toast("✅ Код "+r.code+" готов");promoAdmin(box)}};
  box.querySelectorAll("[data-pwho]").forEach(b=>b.onclick=async()=>{const P=promoL[+b.dataset.pwho],w=$("pa-who");if(!w)return;w.innerHTML="<small>Загружаю…</small>";const r=await act("pcode_who",{code:P.code});if(!r){w.innerHTML="";return}
    const fd=t=>t?new Date(t+3*3600e3).toISOString().slice(5,16).replace("T"," ").split(" ").map((x,i)=>i?x:x.split("-").reverse().join(".")).join(" "):"—";
    w.innerHTML='<div class="tk-how"><b>👥 '+r.code+' — ввели '+fmtN(r.n)+(r.n>r.list.length?" (показаны последние "+r.list.length+")":"")+'</b> <button type="button" class="mini2" id="pa-who-x">✕</button><div class="prl prwho"><div class="prr h"><b>игрок</b><b>ввёл</b><b>в игре с</b><b>открыл карт</b><b>коллекция</b></div>'+r.list.map((x,j)=>'<div class="prr"><span data-wn="'+j+'"></span><i>'+fd(x.t)+'</i><i>'+fd(x.created)+'</i><i>'+x.nop+'</i><i>'+fmtN(x.w)+'</i></div>').join("")+'</div></div>';
    w.querySelectorAll("[data-wn]").forEach(e=>{const x=r.list[+e.dataset.wn];e.textContent=x.name+" · "+x.uid+(x.pm?"":" 🔕")});$("pa-who-x").onclick=()=>{w.innerHTML=""};w.scrollIntoView({behavior:"smooth",block:"start"})});
  box.querySelectorAll("[data-poff]").forEach(b=>b.onclick=async()=>{const P=promoL[+b.dataset.poff];if(await act("pcode_off",{code:P.code}))promoAdmin(box)});
  box.querySelectorAll("[data-pdel]").forEach(b=>b.onclick=async()=>{const P=promoL[+b.dataset.pdel];if(!confirm("Удалить промокод "+P.code+"? Его больше нельзя будет ввести."))return;if(await act("pcode_del",{code:P.code})){toast("🗑 Промокод "+P.code+" удалён");promoAdmin(box)}})}
{const _ds=drawStats;drawStats=function(){_ds.apply(this,arguments);try{const b=$("st-body");if(!b||$("pr-adm"))return;const x=document.createElement("div");x.id="pr-adm";x.className="srcbox prad";const v=$("vid-go");if(v)v.after(x);else b.prepend(x);promoAdmin(x)}catch(e){}}}
/* экран для видео: «из вчерашнего видео пришло» — по меткам и промокодам ДЕНЬ<N-1>… */
{const _vo=vidOpen;vidOpen=async function(){const R=stData;if(R&&!promoL){try{const r=await act("pcode_list");if(r)promoL=r.list}catch(e){}}
  if(R&&promoL){const day=Math.floor((NOW()-VID.start)/864e5)+1,k="ДЕНЬ"+(day-1),pn=promoL.filter(P=>P.code===k||P.code.startsWith(k)&&!/^\d/.test(P.code.slice(k.length))).reduce((a,P)=>a+(P.n||0),0);
    if(pn){const src=(R.srcs||[]).find(r=>r.code==="d"+(day-1));R.srcs=(R.srcs||[]).filter(r=>r!==src).concat([{code:"d"+(day-1),fresh:((src&&src.fresh)||0)+pn}])}}
  return _vo.apply(this,arguments)}}
/* ---------- ⭐ пополнение игрового баланса (+ x2 по промокоду) ---------- */
const x2T=t=>new Date(t+3*36e5).toISOString().slice(11,16);let myX2U=0,myAk=0,myAkN=0,myX2=0,myBon=0,myBons=[],myMultipliers=[];const multiplierFor=n=>Math.max(0,...myMultipliers.map(x=>n>=(x.min||0)?Math.min(x.cap,n*(x.mul-1)):0));const bonFor=n=>{let b=0;myBons.forEach(x=>{if(n>=(x.bmin||0)&&x.bon>b)b=x.bon});return b};
{const _lg=loadGold;loadGold=async function(){try{if(ONLINE){const r=await act("promo_x2");if(r){myMultipliers=r.multipliers|| (r.x2?[{mul:2,cap:r.x2}]:[]);myX2=myMultipliers[0]?.cap||0;myX2U=r.x2until||0;myAk=r.ak||0;myAkN=r.akn||0;myBon=r.bon||0;myBons=r.bons||(r.bon?[{bon:r.bon,bmin:0}]:[])}}}catch(e){}return _lg.apply(this,arguments)}}
function topupHTML(){const xb=myX2||myBon,B0=myBons[0],ns=[50,100,250,500,1000];if(myMultipliers.some(x=>x.min))ns.push(2500,5000);myBons.forEach(x=>{if(x.bmin&&x.bmin<=2500&&!ns.includes(x.bmin))ns.push(x.bmin)});ns.sort((a,b)=>a-b);
  return '<div class="tpb'+(xb?" x2":"")+'"><div class="tph"><b>⭐ Пополнить игровой баланс</b>'+(myBon?'<em>🎁 +'+myBon+' ⭐ в подарок к пополнению'+(B0&&B0.bmin?' от '+B0.bmin+' ⭐':'')+'</em>':myX2?'<em>×'+(myMultipliers[0]?.mul||2)+' по промокоду · '+(myMultipliers[0]?.min?'на каждое пополнение от '+myMultipliers[0].min+' ⭐, до 00:00 1 января':myX2U?'до '+x2T(myX2U)+' по Минску, на одно пополнение':'бонус до '+myX2+' ⭐')+'</em>':'<small>звёзды на балансе тратятся на любые покупки в игре</small>')+(myAk?'<em>🎁 От 500 ⭐ ещё '+(myAkN||2)+' Королевских сундука бесплатно</em>':'')+'</div><div class="tpg">'+
  ns.map(n=>{const bb=bonFor(n),t=n+multiplierFor(n)+bb;return '<button type="button" class="tpc'+(bb?" bon":"")+'" data-topup="'+n+'"><b>'+n+' ⭐</b>'+(t>n?'<small>→ '+t+' ⭐</small>':'')+(myAk&&n>=500?'<small>+ '+(myAkN||2)+' 👑 сундука</small>':'')+'</button>'}).join("")+'</div><div class="tpcus"><input id="tp-n" type="number" inputmode="numeric" min="50" max="10000" step="1" placeholder="Своя сумма от 50 ⭐"><button type="button" class="craftbtn" id="tp-go">Пополнить</button></div></div>'}
{const _ft=flexTop;flexTop=function(D){const h=_ft(D),i=h.indexOf('</div>',h.indexOf('class="dnhero"'))+6;return h.slice(0,i)+topupHTML()+h.slice(i)}}
$("gold-body").addEventListener("click",e=>{if(e.target.closest("#tp-go")){const n=Math.floor(+($("tp-n")||{}).value||0);if(!(n>=50&&n<=10000)){toast("Пополнение — от 50 до 10 000 ⭐");return}hap("light");buyItem({item:"bal",n});return}const t=e.target.closest("[data-topup]");if(!t)return;hap("light");buyItem({item:"bal",n:+t.dataset.topup})});
{const _ps=payShow;payShow=function(r){if(r&&r.status==="done"&&r.item==="bal"){const R=r.res||{};firstTopup=null;$("first-topup-banner")?.remove();myX2=0;myBon=0;myBons=[];myMultipliers=[];renderAll();loadGold();sfx.coin();burst(R.b?3:1);hapN("success");toast("⭐ Баланс пополнен: +"+R.n+(R.b?" и +"+R.b+" ⭐ в подарок!":""));return}return _ps(r)}}
/* ---------- игра открыта без данных Telegram: прогресс не сохранится — говорим об этом прямо ---------- */
if(!ONLINE&&!DEV_USER){const b=document.createElement("a");b.className="demob";b.href="https://t.me/VoinyEpohBot";
  b.innerHTML=IN_TG?"⚠️ Telegram не передал данные входа — прогресс <b>не сохранится</b>. Закрой игру и открой снова через @VoinyEpohBot (если включён VPN — выключи его на минуту)":"⚠️ Это демо: прогресс <b>не сохраняется</b>. Играй в Telegram — <b>@VoinyEpohBot</b>";document.body.prepend(b)}
/* ===================== 🗺 КАРТА МИРА ===================== */
let MD=null,mapSel=-1,mapCard=null,mapStat=0;
const MCELLS=(()=>{const R=25,W=Math.sqrt(3)*R,all=[];for(let r=-6;r<=6;r++)for(let c=-5;c<=5;c++){const x=195+c*W+(Math.abs(r)%2?W/2:0),y=230+r*R*1.5;all.push({x,y,d:Math.hypot(x-195,(y-230)*1.15)})}
  all.sort((a,b)=>a.d-b.d);const base=all.slice(0,50),ext=all.slice(50).filter(p=>p.x>=24&&p.x<=366&&p.y>=18&&p.y<=452).slice(0,MAP_W.length-50);return base.concat(ext).map((p,k)=>({x:p.x,y:p.y,id:MAP_W[k],z:MAP_Z(MAP_W[k])}))})();
const MFC={fire:["#ff3b1f","#ffb21a"],gold:["#ffd23f","#ff9f0a"],skull:["#111","#444"],dragon:["#1a9a6a","#5df28a"],photo:["#fff","#ccc"],conq:["#7a3cff","#ff3fd8"],"":["#e9e4ff","#b7b0e0"]};
const hexP=(x,y,r)=>[...Array(6).keys()].map(k=>{const a=Math.PI/180*(60*k-30);return (x+r*Math.cos(a)).toFixed(1)+","+(y+r*Math.sin(a)).toFixed(1)}).join(" ");
function mapSVG(){const R=25,regs={};(MD.regs||[]).forEach(r=>regs[r.id]=r);const me=S.uid,col=u=>{if(u===me)return "#ffd23f";const h=(u*2654435761>>>0)%360;return `hsl(${h},85%,60%)`};
  let h=`<defs><radialGradient id="msea" cx="50%" cy="45%" r="70%"><stop offset="0" stop-color="#1d4fa8"/><stop offset=".6" stop-color="#12307a"/><stop offset="1" stop-color="#0a1440"/></radialGradient>
  <pattern id="mwave" width="40" height="20" patternUnits="userSpaceOnUse"><path d="M0 10 q10 -8 20 0 t20 0" fill="none" stroke="#5ab0ff" stroke-opacity=".18" stroke-width="2"/></pattern>
  ${["#6fe39a:#22995a","#b48cff:#6a33d6","#ffd86b:#d08a12"].map((c,i)=>`<linearGradient id="mz${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.split(":")[0]}"/><stop offset="1" stop-color="${c.split(":")[1]}"/></linearGradient>`).join("")}
  <radialGradient id="mglowg"><stop offset=".55" stop-color="#7fd4ff" stop-opacity="1"/><stop offset="1" stop-color="#7fd4ff" stop-opacity="0"/></radialGradient><radialGradient id="mfogg"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".6" stop-color="#ece8ff" stop-opacity=".7"/><stop offset="1" stop-color="#e8e4ff" stop-opacity="0"/></radialGradient>
  <clipPath id="mflagc"><path d="M0 0 h18 l-5 6 l5 6 h-18z"/></clipPath></defs>
  <rect width="390" height="470" fill="url(#msea)"/><rect width="390" height="470" fill="url(#mwave)"/><ellipse cx="195" cy="232" rx="195" ry="185" fill="url(#mglowg)" opacity=".18"/>`;
  MCELLS.forEach(p=>{h+=`<polygon points="${hexP(p.x,p.y+3,R+7)}" fill="#f3e2b0" opacity=".9"/>`});
  MCELLS.forEach(p=>{h+=`<polygon points="${hexP(p.x,p.y+6,R)}" fill="${["#14603a","#3d1a8a","#7a4a06"][p.z]}"/>`});
  const lockZ=z=>z===1&&!MD.z1||z===2&&!MD.z2;let fl="";
  MCELLS.forEach(p=>{const i=p.id,o=regs[i],lk=lockZ(p.z),M=MAP_R[i];
    h+=`<g data-rg="${i}" style="cursor:pointer"><polygon points="${hexP(p.x,p.y,R-1)}" fill="url(#mz${p.z})" stroke="${o&&o.owner?col(o.owner):"#fff"}" stroke-opacity="${o&&o.owner?1:.35}" stroke-width="${o&&o.owner?3.5:1.2}" opacity="${lk?.7:1}"/>
     <polygon points="${hexP(p.x,p.y-1,R-6)}" fill="none" stroke="#fff" stroke-opacity=".18"/>${i===mapSel?`<polygon points="${hexP(p.x,p.y,R+2)}" fill="none" stroke="#fff" stroke-width="4"/>`:""}
     <text x="${p.x}" y="${p.y+2}" font-size="${o&&o.statue?20:p.z===2?17:14}" text-anchor="middle">${o&&o.statue?"🗿":M[1]}</text>
     <text x="${p.x}" y="${p.y+15}" font-size="6.6" font-weight="900" fill="#fff" stroke="#120a34" stroke-width="2.2" paint-order="stroke" text-anchor="middle">${M[0].slice(0,9)}</text>
     ${lk?`<g opacity=".85"><circle cx="${p.x-8}" cy="${p.y-6}" r="16" fill="url(#mfogg)"/><circle cx="${p.x+7}" cy="${p.y-2}" r="17" fill="url(#mfogg)"/></g><text x="${p.x}" y="${p.y+1}" font-size="12" text-anchor="middle">🔒</text>`:""}
     ${o&&o.shield?`<text x="${p.x-14}" y="${p.y-8}" font-size="10">🛡</text>`:""}<polygon points="${hexP(p.x,p.y,R)}" fill="transparent"/></g>`;
    if(o&&o.owner){const mine=o.owner===me,C=MFC[o.flag]||MFC[""],nm=mine?"🏰 ТЫ":String(o.oname||"?").slice(0,8),w=Math.max(26,nm.length*5+8);
      fl+=`<g pointer-events="none"><line x1="${p.x+9}" y1="${p.y-27}" x2="${p.x+9}" y2="${p.y-8}" stroke="#3a2a10" stroke-width="2"/>
       <g transform="translate(${p.x+10},${p.y-27})">${o.flag==="photo"&&o.ph?`<image href="${API_URL.replace(/\/$/,"")}/mp/${o.owner}" width="18" height="12" preserveAspectRatio="xMidYMid slice" clip-path="url(#mflagc)"/>`:`<path d="M0 0 h18 l-5 6 l5 6 h-18z" fill="${C[0]}"/><path d="M0 0 h9 v12 h-9z" fill="${C[1]}" opacity=".6"/>`}<path d="M0 0 h18 l-5 6 l5 6 h-18z" fill="none" stroke="#fff" stroke-width=".8"/></g>
       <rect x="${p.x-20}" y="${p.y-34}" width="${w}" height="11" rx="5.5" fill="${mine?"#ffd23f":"rgba(10,6,40,.85)"}"/><text x="${p.x-20+w/2}" y="${p.y-26}" font-size="6.8" font-weight="900" fill="${mine?"#1c0a4a":"#fff"}" text-anchor="middle">${escH(nm)}</text></g>`}});
  return h+fl+`<text x="30" y="455" font-size="20">⛵</text><text x="340" y="40" font-size="18">⛵</text><text x="345" y="455" font-size="22">🐙</text>`}
async function mapLoad(){const r=await act("map_get");if(r){MD=r;MD._t=NOW()}return r}
let mapView="w";async function openMap(){if(!ONLINE)return toast("Карта мира работает в игре через Telegram");let o=$("mapscr");if(!o){o=document.createElement("div");o.id="mapscr";o.className="mapscr";document.body.appendChild(o);
    o.onclick=e=>{if(mzMoved){mzMoved=false;return}const zb=e.target.closest("[data-z]");if(zb){hap("light");const k=+zb.dataset.z;if(!k)mzSet(1,0,0,true);else mzZoomAt(k>0?1.6:1/1.6,.5,.5,true);return}const g=e.target.closest("[data-rg]");if(g){hap("light");mapSel=+g.dataset.rg;mapCard=null;mapDraw();mapSheet();return}const b=e.target.closest("[data-mb]");if(!b)return;hap("light");const k=b.dataset.mb;
      if(k==="x"){o.remove();return}if(k==="claim")return mapClaim();if(k==="pass")return mapPassOpen();if(k==="flags")return mapFlags();if(k==="pack")return buyItem({item:"mpack"});if(k==="help")return mapHelp();if(k==="alf")return alDo("al_find");if(k==="alc")return alDo("al_cancel");if(k==="alinv")return alInvite();if(k==="all"){if(confirm("Покинуть союз? Крепость останется за вами, но новых атак вместе не будет"))alDo("al_leave");return}
      if(k==="vw"||k==="vd"||k==="va"){mapView=k==="vd"?"d":k==="va"?"a":"w";if(mapView==="a")alLoad();try{mzSet(1,0,0)}catch(e){}mapDraw();return}}}
  o.innerHTML='<div class="mp-load">🗺 Загружаю карту…</div>';await mapLoad();if(!MD){o.remove();return}mapDraw();try{if(!localStorage.getItem("we-maph")){localStorage.setItem("we-maph",1);mapHelp()}}catch(e){}}
function mapDraw(){const o=$("mapscr");if(!o||!MD)return;const mine=MD.regs.filter(r=>r.owner===S.uid),P=S.mpass&&S.mpass.m===new Date(NOW()+3*3600e3).toISOString().slice(0,7)?S.mpass:{pts:0,prem:0,got:[],gotP:[]},lv=MPASS.th.filter(x=>P.pts>=x).length;
  const canClaim=P&&MPASS.th.some((t,i)=>i<lv&&(!P.got.includes(i)||P.prem&&!P.gotP.includes(i)));
  o.innerHTML=`<div class="mp-top"><button type="button" class="mp-x" data-mb="x">✕</button><b>🗺 Карта мира</b><span class="mp-pill">⚔️ ${Math.max(0,MD.att.left)} · 🏰 ${mine.filter(r=>MAP_Z(r.id)<3).length}/${MD.regMax||MAP.max}</span></div>
   <div class="mp-tabs"><button type="button" data-mb="vw" class="${mapView==="w"?"on":""}">🗺 Мир эпох</button><button type="button" data-mb="vd" class="dg${mapView==="d"?" on":""}">🐉 Драконы</button><button type="button" data-mb="va" class="al${mapView==="a"?" on":""}">🤝 Союзы<i>NEW</i></button></div>${mapView==="a"?alPanel():""}
   ${mapView==="a"?`<div class="mp-leg mp-dgl mp-all"><span>🤝 Крепости берут только вдвоём · сила = лучшие карты обоих · доход пополам · 1 крепость на пару</span></div>`:mapView==="d"?`<div class="mp-leg mp-dgl"><span>🐉 Логова держат только драконы · 1 логово на дракона · 🐲 Трон — доход ×${MAP.dthr}</span></div>`:`<div class="mp-leg"><span style="background:#22995a">🌱 Окраины${"" }</span><span style="background:#6a33d6">${MD.z1?"⚔️":"🔒"} Земли эпох${MD.z1?"":" · "+MAP.z1Spins+" 🎴"}</span><span style="background:#c07a10">${MD.z2?"👑":"🔒"} Сердце${MD.z2?"":" · 🐉 ст.3"}</span><button type="button" data-mb="help">❔</button></div>`}
   <div class="mp-map${mapView==="d"?" dgv":mapView==="a"?" alv":""}" id="mp-map"><svg id="mp-svg" viewBox="0 0 390 470" width="100%">${mapView==="a"?alLandSVG():mapView==="d"?dgLandSVG():mapSVG()}</svg><div class="mp-zm"><button type="button" data-z="1">＋</button><button type="button" data-z="-1">－</button><button type="button" data-z="0" class="mp-z0">⤢</button></div></div>
   <div class="mp-act"><button type="button" data-mb="pass">🎖 Пропуск${canClaim?' <i class="mp-dot"></i>':""}<small>ур. ${lv}/10</small></button><button type="button" data-mb="flags">🚩 Флаги<small>${MFLAG[S.mflagOn]?MFLAG[S.mflagOn].ic:"обычный"}</small></button><button type="button" data-mb="pack">⚔️ +${MAP.pack} атаки<small>⭐ ${MAP.packStars}</small></button></div>
   <div class="mp-my">${mine.length?`<span>🏰 ${mine.map(r=>MAP_R[r.id][0]).join(" · ")}<br><small>доход: +${fmtN(MD.inc.cash)} 🪙 · +${fmtN(MD.inc.runes)} 🪙</small></span><button type="button" data-mb="claim"${MD.inc.cash<1?" disabled":""}>Забрать</button>`:`<span>У тебя пока нет земель<br><small>нажми на свободный зелёный регион — и займи его воином</small></span>`}</div>`}
async function mapClaim(){const r=await act("map_claim");if(r){sfx.coin();burst(2);hapN("success");toast("🏰 Доход с земель: +"+fmtN(r.cash)+" 🪙 · +"+fmtN(r.runes)+" 🪙");await mapLoad();mapDraw()}}
function mapChance(me,op,r){const z=MAP_Z(r.id),dk=dgBonus(S,NOW())*1.5+(S.dg?.05:0),home=MAP_R[r.id][2]===ERA_OF[op.h]?MAP.home:0,fat=Math.min(MAP.fatMax,MAP.fat*(r.def_n||0)),k=(1+dk)/(1+home+.03-fat)-1;
  let w=0;for(let i=0;i<80;i++){const p2=aiPick(op,[mapStat]),p3=rndPick([mapStat,p2]),F=fight3(me,op,[mapStat,p2,p3],k);if(F.w>F.l)w++}return {p:Math.round(w/80*100),dk,home,fat}}
function mapSheet(){if(MAP_Z(mapSel)===4)return mapAlSheet(mapSel);if(MAP_Z(mapSel)===3)return mapDgSheet(mapSel);const i=mapSel,r=(MD.regs||[]).find(x=>x.id===i)||{id:i},M=MAP_R[i],z=MAP_Z(i),I=MAP.inc[z],m=$("modal"),sh=$("msheet"),mine=r.owner===S.uid,lk=z===1&&!MD.z1||z===2&&!MD.z2;m.hidden=false;
  const cards=(S.cards||[]).filter(c=>!away(c)&&!c.part&&!FIN[c.f].excl&&(z>0||HEROES[c.h][2]<=1)).sort((a,b)=>cpow(b)-cpow(a)).slice(0,24);if(!mapCard&&cards[0])mapCard=cards[0].id;const me=cards.find(c=>c.id===mapCard);
  let body=`<div class="ms-h"><b>${M[1]} ${M[0]}</b><em style="background:${MAP.zc[z]}">${["🌱","⚔️","👑"][z]} ${MAP.zn[z]} · +${I.c} 🪙/ч</em></div>`;
  if(lk)body+=`<p class="ms-lock">🔒 ${z===1?"Земли эпох откроются после "+MAP.z1Spins+" прокруток (у тебя "+(S.nOp||0)+")":"Сердце мира откроется, когда дракон дорастёт до 3-й стадии"}</p>`;
  else if(mine)body+=`<p class="ms-sub">Это твой регион · держишь ${tleft(NOW()-r.since)}${r.shield?" · 🛡 щит ещё "+tleft(r.shield-NOW()):""} · отбито атак: ${r.def_n||0}</p><div class="ms-one" id="ms-def"></div>
    <div class="ms-b">${r.statue?'<span class="ms-tag">🗿 Статуя стоит</span>':'<button type="button" class="craftbtn ms-st" id="ms-statue">🗿 Поставить статую · ⭐ '+MAP.statue+'</button>'}<button type="button" class="ghost" id="ms-leave">Покинуть регион</button></div>`;
  else{body+=`<p class="ms-sub">${r.owner?"Правитель: <b>"+escH(r.oname||"?")+"</b>"+(r.shield?" · 🛡 щит ещё "+tleft(r.shield-NOW()):" · щит снят")+(r.def_n?" · устал ×"+r.def_n:""):"Регион свободен — займи его без боя!"}</p>
    <div class="ms-vs"><div id="ms-me"></div>${r.owner?'<b>VS</b><div id="ms-def"></div>':""}</div>
    <div class="ms-pick">${cards.length?cards.map(c=>`<button type="button" class="ms-c${c.id===mapCard?" on":""}" data-mc="${c.id}">${escH(HEROES[c.h][0])}<small>${fmtN(cpow(c))}</small></button>`).join(""):'<small>Нет свободных карточек'+(z===0?" (на окраины — обычные и редкие)":"")+'</small>'}</div>
    ${r.owner&&me?`<div class="ms-st5">${STN.map((n,k)=>`<button type="button" data-ms="${k}" class="${k===mapStat?"on":""}">${n}<b>${Math.round(eff(me,k))}</b></button>`).join("")}</div><div id="ms-ch"></div>`:""}
    <button type="button" class="ms-go" id="ms-go"${!me||r.shield?" disabled":""}>${r.owner?"⚔️ Атаковать "+M[0]:"🏰 Занять "+M[0]}</button><p class="ms-note">${r.owner?"Атак сегодня: "+Math.max(0,MD.att.left)+". Победишь — регион твой и щит на 2 ч. Проиграешь — карточка останется у тебя.":"Воин встанет на охрану региона и будет приносить доход. Его можно вернуть в любой момент."}</p>`}
  sh.innerHTML='<div class="box nickbox mapsh">'+body+'<button type="button" class="ghost" id="ms-x">Закрыть</button></div>';$("ms-x").onclick=closeModal;
  const put=(id,c)=>{const e=$(id);if(e&&c){e.innerHTML="";e.appendChild(bigMc(c,0))}};put("ms-def",r.card);put("ms-me",me);
  if(r.owner&&me&&r.card&&!mine){const C=mapChance(me,r.card,r),ch=$("ms-ch");if(ch)ch.innerHTML=`<div class="ms-bon">${S.dg?`<span>🐉 Твой дракон: +${Math.round(C.dk*100)}%</span>`:'<span>🥚 Без дракона бонуса нет</span>'}${C.home?`<span>🏛 Защитник дома: +15%</span>`:""}${C.fat?`<span>😓 Защитник устал: −${Math.round(C.fat*100)}%</span>`:""}</div><div class="ms-chh"><span>Твой шанс</span><b>${C.p}%</b></div><div class="ms-bar"><s style="width:${C.p}%"></s></div>`}
  sh.onclick=async e=>{const c=e.target.closest("[data-mc]");if(c){mapCard=+c.dataset.mc||c.dataset.mc;hap("light");return mapSheet()}const s=e.target.closest("[data-ms]");if(s){mapStat=+s.dataset.ms;hap("light");return mapSheet()}};
  const go=$("ms-go");if(go)go.onclick=()=>mapAttack(i);const lv=$("ms-leave");if(lv)lv.onclick=async()=>{if(await act("map_leave",{rid:i})){toast("Воин вернулся в коллекцию");closeModal();await mapLoad();mapDraw()}};
  const stt=$("ms-statue");if(stt)stt.onclick=()=>{closeModal();buyItem({item:"mstatue",rid:i})}}
async function mapAttack(i){const go=$("ms-go");if(go)go.disabled=true;const r=await act("map_attack",{rid:i,id:mapCard,stat:mapStat});if(!r){if(go)go.disabled=false;return}
  closeModal();if(r.empty){sfx.fanfare();burst(3);hapN("success");toast("🏰 "+MAP_R[i][0]+" твой! Воин встал на охрану");await mapLoad();mapDraw();return}
  mapFightShow(r,i)}
function mapPassOpen(){const P=S.mpass&&S.mpass.m===new Date(NOW()+3*3600e3).toISOString().slice(0,7)?S.mpass:{pts:0,prem:0,got:[],gotP:[]},lv=MPASS.th.filter(x=>P.pts>=x).length,m=$("modal"),sh=$("msheet");m.hidden=false;
  const rw=R=>R.sp?"+"+R.sp+" 🎴":R.cash?"+"+fmtN(R.cash)+" 🪙":R.runes?"+"+fmtN(R.runes)+" 🪙":R.guar?"💎 эпик":R.leg?"⭐ легенда":"";
  sh.innerHTML=`<div class="box nickbox mpass"><h3>🎖 Пропуск завоевателя</h3><p class="cln">Очки: захват +5, отбитая атака +2, сбор дохода +1. У тебя <b>${P.pts}</b> очков · уровень ${lv}/10. Пропуск обновляется каждый месяц.</p>
   <div class="mpg"><div class="mph"><span>ур.</span><span>Бесплатно</span><span>🎖 Премиум</span></div>${MPASS.th.map((t,i)=>{const op=lv>i;return `<div class="mpr${op?" op":""}"><b>${i+1}<small>${t}</small></b>
    <button type="button" data-pc="${i}" ${!op||P.got.includes(i)?"disabled":""}>${P.got.includes(i)?"✅":rw(MPASS.free[i])}</button><button type="button" class="pr" data-pc="${i}" data-pp="1" ${!op||!P.prem||P.gotP.includes(i)?"disabled":""}>${P.gotP.includes(i)?"✅":rw(MPASS.prem[i])+(MPASS.prem[i].flag?" + 🎖 флаг":"")}</button></div>`}).join("")}</div>
   ${P.prem?'<p class="cln">✅ Премиум активен в этом месяце</p>':'<button type="button" class="craftbtn" id="mp-buy">🎖 Открыть премиум · ⭐ '+MPASS.stars+'</button>'}<button type="button" class="ghost" id="mp-x">Закрыть</button></div>`;
  $("mp-x").onclick=closeModal;const b=$("mp-buy");if(b)b.onclick=()=>{closeModal();buyItem({item:"mpass"})};
  sh.onclick=async e=>{const t=e.target.closest("[data-pc]");if(!t||t.disabled)return;t.disabled=true;const r=await act("mpass_claim",{i:+t.dataset.pc,prem:t.dataset.pp?1:0});if(r){sfx.coin();burst(r.card?4:1);toast("🎖 Награда: "+[r.sp?"+"+r.sp+" 🎴":"",r.cash?"+"+fmtN(r.cash)+" 🪙":"",r.runes?"+"+fmtN(r.runes)+" 🪙":"",r.guar?"эпик":"",r.card?"легенда "+HEROES[r.card.h][0]:"",r.flag?"флаг завоевателя":""].filter(Boolean).join(", "));mapPassOpen()}else t.disabled=false}}
function mapFlags(){const m=$("modal"),sh=$("msheet");m.hidden=false;const own=S.mflags||[];
  sh.innerHTML=`<div class="box nickbox mflags"><h3>🚩 Флаги над твоими землями</h3><p class="cln">Флаг видят все игроки на карте над каждым твоим регионом.</p><div class="mfg">${Object.keys(MFLAG).map(k=>{const F=MFLAG[k],C=MFC[k],h=own.includes(k),on=S.mflagOn===k;
    return `<div class="mfc${on?" on":""}"><div class="mff" style="background:linear-gradient(90deg,${C[1]} 50%,${C[0]} 50%)">${F.ic}</div><b>${F.n}</b>${h?`<button type="button" data-mf="${on?"":k}">${on?"✓ Поднят":"Поднять"}</button>`:F.pass?'<small>за пропуск</small>':`<button type="button" class="buy" data-mfb="${k}">⭐ ${F.stars}</button>`}</div>`}).join("")}</div>
   ${own.includes("photo")?`<div class="mph2"><b>📸 Твоё фото на флаге</b><small>${MD&&MD.ph===1?"✅ одобрено":MD&&MD.ph===0?"⏳ на проверке":MD&&MD.ph===2?"❌ отклонено — загрузи другое":"загрузи фото — модератор проверит"}</small><label class="craftbtn">Загрузить фото<input type="file" accept="image/*" id="mf-file" hidden></label></div>`:""}<button type="button" class="ghost" id="mf-x">Закрыть</button></div>`;
  $("mf-x").onclick=closeModal;sh.onclick=async e=>{const b=e.target.closest("[data-mfb]");if(b){closeModal();return buyItem({item:"mflag",k:b.dataset.mfb})}const s=e.target.closest("[data-mf]");if(s){if(await act("mflag_set",{k:s.dataset.mf})){sfx.coin();await mapLoad();mapDraw();mapFlags()}}};
  const f=$("mf-file");if(f)f.onchange=()=>{const file=f.files[0];if(!file)return;const im=new Image(),u=URL.createObjectURL(file);im.onload=async()=>{const c=document.createElement("canvas"),W=180,H=120;c.width=W;c.height=H;const x=c.getContext("2d"),s=Math.max(W/im.width,H/im.height);
    x.drawImage(im,(W-im.width*s)/2,(H-im.height*s)/2,im.width*s,im.height*s);URL.revokeObjectURL(u);const r=await act("map_photo",{img:c.toDataURL("image/jpeg",.8)});if(r){toast("📸 Фото отправлено на проверку");await mapLoad();mapFlags()}};im.src=u}}
function mapHelp(){const m=$("modal"),sh=$("msheet");m.hidden=false;sh.innerHTML=`<div class="box nickbox"><h3>🗺 Карта мира — как играть</h3><ul class="dnul">
  <li>🏰 <b>Займи регион</b> — поставь туда воина. Он охраняет землю и приносит монеты и золото каждый час.</li><li>⚔️ <b>Атакуй чужие</b> — 3 атаки в день. Победишь — регион твой и щит на 2 часа.</li>
  <li>🐉 <b>Дракон помогает</b> — чем он сильнее, тем больше бонус к атаке.</li><li>🏛 Воин своей эпохи защищает «родную землю» на 15% сильнее.</li>
  <li>🌱 Окраины открыты всем (обычные и редкие воины), ⚔️ Земли эпох — после ${MAP.z1Spins} прокруток, 👑 Сердце мира — когда дракон дорастёт до 3-й стадии.</li><li>🐉 <b>Земля драконов</b> — отдельный остров, где дерутся только драконы. Один дракон держит одно логово, 🐲 Трон Драконов приносит двойной доход.</li><li>📅 Каждый месяц карта начинается заново.</li></ul><button type="button" class="craftbtn" id="mh-ok">В бой!</button></div>`;$("mh-ok").onclick=closeModal}
{const _ps=payShow;payShow=function(r){if(r&&r.status==="done"&&/^(mflag|mpack|mpass|mstatue)$/.test(r.item)){renderAll();sfx.fanfare();burst(3);hapN("success");
  toast(r.item==="mflag"?"🚩 Флаг поднят над твоими землями!":r.item==="mpack"?"⚔️ +"+MAP.pack+" атаки!":r.item==="mpass"?"🎖 Пропуск завоевателя открыт!":"🗿 Статуя стоит!");if($("mapscr"))mapLoad().then(mapDraw);if(r.item==="mflag"&&r.res&&r.res.k==="photo")setTimeout(mapFlags,600);return}return _ps(r)}}
/* вход: меню «Ещё», плитка на главной, ссылка ?map=1 */
MENU_GROUPS[0][1].unshift({k:"shop",ic:"🛒",n:"Рынок",c:["#9ff7d6","#1a8a7a"]});
{const _mg=menuGo;menuGo=function(k){if(k==="map"){menuClose();hap&&hap("light");return openMap()}return _mg.apply(this,arguments)}}
function mapTile(){let t=$("maptile");const o=$("open");if(!S||!ONLINE||!o){if(t)t.remove();return}if(!t){t=document.createElement("button");t.type="button";t.id="maptile";t.className="maptile";t.onclick=()=>{hap("light");openMap()};
  t.innerHTML='<span class="mt-i">🗺</span><span><b>Карта мира <em>НОВОЕ</em></b><small>захватывай земли воинами · драконы помогают</small></span><i>→</i>';const g=$("gold-go");if(g)g.before(t);else o.parentElement.after(t)}}
{const _ra=renderAll;renderAll=function(){_ra.apply(this,arguments);try{mapTile()}catch(e){}}}
if(new URLSearchParams(location.search).get("map")){const t=setInterval(()=>{if(!S)return;clearInterval(t);setTimeout(openMap,900)},400)}
/* админ: модерация фото флагов */
{const _ds=drawStats;drawStats=function(){_ds.apply(this,arguments);try{const b=$("st-body");if(!b||$("mph-adm"))return;const x=document.createElement("div");x.id="mph-adm";x.className="srcbox";b.appendChild(x);
  act("mph_list").then(r=>{if(!r)return;x.innerHTML='<h4>📸 Фото флагов на проверке ('+r.list.length+')</h4>'+(r.list.length?r.list.map(p=>`<div class="mphr"><img src="${p.img}"><span>${escH(p.name||"?")}<br><small>id ${p.uid}</small></span><button type="button" class="mini2" data-pok="${p.uid}">✅</button><button type="button" class="mini2" data-pno="${p.uid}">❌</button></div>`).join(""):"<small>Пусто</small>");
    x.onclick=async e=>{const a=e.target.closest("[data-pok],[data-pno]");if(!a)return;const ok=!!a.dataset.pok;if(await act(ok?"mph_ok":"mph_no",{uid:+(a.dataset.pok||a.dataset.pno)})){a.closest(".mphr").remove()}}})}catch(e){}}}

/* нижнее меню: «Карта» вместо «Рынка»; кнопка «Донат» под балансом */
$("tab-map").onclick=()=>{hap("light");openMap()};
document.querySelectorAll("nav.tabs button").forEach(b=>{if(b.id!=="tab-map")b.addEventListener("click",()=>{const o=$("mapscr");if(o)o.remove();$("tab-map").setAttribute("aria-selected","false")})});
{const _om=openMap;openMap=async function(){document.querySelectorAll("nav.tabs button").forEach(b=>b.setAttribute("aria-selected",b.id==="tab-map"?"true":"false"));return _om.apply(this,arguments)}}
document.addEventListener("click",e=>{if(e.target.closest('[data-mb="x"]')){$("tab-map").setAttribute("aria-selected","false");try{setTab("spin")}catch(x){}}},true);
$("don-go").onclick=e=>{e.stopPropagation();hap("light");openGold("flex")};
/* админ: статистика карты мира */
{const _ds=drawStats;drawStats=function(){_ds.apply(this,arguments);try{const b=$("st-body");if(!b||$("mapst"))return;const x=document.createElement("div");x.id="mapst";x.className="srcbox mapst";const ph=$("mph-adm");if(ph)ph.before(x);else b.appendChild(x);
  act("map_stats").then(r=>{if(!r)return;const n=v=>fmtN(v||0),row=(t,P)=>`<div class="mst-r"><b>${t}</b><span>${n(P.fights)}<small>боёв</small></span><span>${n(P.caps)}<small>отжато</small></span><span>${n(P.held)}<small>отбито</small></span><span>${n(P.occ)}<small>занято пустых</small></span><span>${n(P.players)}<small>игроков</small></span></div>`;
    const IT={mflag:"🚩 флаги",mpack:"⚔️ +3 атаки",mpass:"🎖 пропуск",mstatue:"🗿 статуи"},stars=(r.pay||[]).reduce((a,p)=>a+(p.s||0),0);
    x.innerHTML=`<h4>🗺 Карта мира</h4>${row("Сегодня",r.today)}${row("7 дней",r.week)}${row("Сезон",r.season)}
     <div class="mst-g"><div><b>${r.occupied}/50</b><small>регионов занято</small></div><div><b>${r.zones[0]} · ${r.zones[1]} · ${r.zones[2]}</b><small>🌱 окраины · ⚔️ эпохи · 👑 сердце</small></div><div><b>${r.statues}</b><small>🗿 статуй</small></div><div><b>${n(stars)} ⭐</b><small>донат с карты за сезон</small></div></div>
     ${(r.pay||[]).length?`<p class="mst-p">${r.pay.map(p=>IT[p.item]+": "+p.n+" шт · "+n(p.s)+" ⭐").join(" · ")}</p>`:""}
     <div class="mst-cols"><div><h5>👑 Правители сейчас</h5>${r.rulers.length?r.rulers.map((u,i)=>`<p>${i+1}. <b>${escH(u.name||"?")}</b> — ${u.n} (${escH(u.reg.join(", "))})</p>`).join(""):"<p>никого</p>"}</div>
      <div><h5>⚔️ Завоеватели сезона</h5>${r.topA.length?r.topA.map((u,i)=>`<p>${i+1}. <b>${escH(u.name||"?")}</b> — отжал ${u.caps||0} из ${u.fights||0} боёв</p>`).join(""):"<p>боёв ещё не было</p>"}</div></div>
     <h5>🔥 Самые горячие регионы</h5><p>${r.hot.length?r.hot.map(h=>escH(h.name)+": "+h.n+" боёв, сменил хозяина "+(h.caps||0)+" раз").join(" · "):"—"}</p>
     <p class="mst-p">📸 фото флагов: ждут проверки ${n(r.ph&&r.ph.wait)}, одобрено ${n(r.ph&&r.ph.ok)}</p>`})}catch(e){}}}
/* ---------- 🔍 найти игрока по нику: витрина и «Написать» ---------- */
MENU_GROUPS[1][1].push({k:"find",ic:"🔍",n:"Найти игрока",c:["#ffe9a8","#c08a0a"]});
{const _mg=menuGo;menuGo=function(k){if(k==="find"){menuClose();hap("light");return findOpen()}return _mg.apply(this,arguments)}}
function fnEsc(t){return String(t||"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c])}
function findOpen(){if(!ONLINE)return toast("Поиск работает в игре через Telegram");const m=$("modal"),sh=$("msheet");m.hidden=false;
  sh.innerHTML='<div class="box nickbox fnd"><h3>🔍 Найти игрока</h3><p class="cln">Напиши ник — откроешь витрину игрока и сможешь написать ему</p><input id="fn-q" maxlength="30" autocomplete="off" placeholder="Ник игрока"><div id="fn-l" class="fn-l"></div><button type="button" class="ghost" id="fn-x">Закрыть</button></div>';
  $("fn-x").onclick=closeModal;const i=$("fn-q"),L=$("fn-l");let tm=0,seq=0;
  i.oninput=()=>{clearTimeout(tm);const q=i.value.trim();if(q.length<2){L.innerHTML="";return}tm=setTimeout(async()=>{const my=++seq;const r=await act("pl_find",{q});if(my!==seq||!r)return;
    L.innerHTML=r.list.length?r.list.map(u=>`<button type="button" class="fn-r" data-fu="${u.uid}"><b>${u.vip?"👑 ":""}${fnEsc(u.name)}</b><small>🃏 ${u.n}</small><i>→</i></button>`).join(""):'<p class="cln">Никого не нашли 🤷</p>'},350)};
  L.onclick=async e=>{const b=e.target.closest("[data-fu]");if(!b)return;hap("light");const uid=+b.dataset.fu,r=await act("profile",{uid});if(r){closeModal();openShowcase(Object.assign(r,{p:"u_"+uid}))}};setTimeout(()=>i.focus(),200)}
/* ---------- 💬 чат клана ---------- */
let cmLast=0,cmTm=0;
function cmOpen(){const m=$("modal"),sh=$("msheet");m.hidden=false;cmLast=0;
  sh.innerHTML='<div class="box nickbox cmbox"><div class="cm-h"><h3>💬 Чат клана</h3><button type="button" class="mp-x" id="cm-x">✕</button></div><div class="cm-l" id="cm-l"><p class="cln">Загружаю…</p></div><div class="cm-in"><input id="cm-t" maxlength="200" placeholder="Сообщение клану" autocomplete="off"><button type="button" class="craftbtn" id="cm-go">➤</button></div></div>';
  const stop=()=>{clearInterval(cmTm);cmTm=0};$("cm-x").onclick=()=>{stop();closeModal()};
  const send=async()=>{const t=$("cm-t"),v=t.value.trim();if(!v)return;t.value="";const r=await act("cm_send",{text:v});if(r){hap("light");pull()}else t.value=v};
  $("cm-go").onclick=send;$("cm-t").onkeydown=e=>{if(e.key==="Enter")send()};
  async function pull(){if(!$("cm-l")){stop();return}const r=await act("cm_get",{after:cmLast});if(!$("cm-l"))return;if(!r){if(!cmLast){$("cm-l").innerHTML='<p class="cln">Чат доступен только участникам клана</p>';stop()}return}const L=$("cm-l");if(!cmLast)L.innerHTML=r.list.length?"":'<p class="cln">Пока тихо. Напиши первым! 👋</p>';
    if(r.list.length&&cmLast===0)L.innerHTML="";r.list.forEach(x=>{cmLast=Math.max(cmLast,x.id);const d=document.createElement("div");d.className="cm-m"+(x.uid===r.me?" me":"");d.innerHTML='<b></b><span></span><small>'+new Date(x.t+3*3600e3).toISOString().slice(11,16)+'</small>';d.children[0].textContent=x.name||"?";d.children[1].textContent=x.text;L.appendChild(d)});
    if(r.list.length)L.scrollTop=L.scrollHeight}
  pull();stop();cmTm=setInterval(()=>{if(document.hidden)return;if(!$("cm-l")){stop();return}pull()},4000)}
{const _dc=drawClan;drawClan=function(){_dc.apply(this,arguments);try{const b=$("clan-body");if(!b||!clData||!clData.clan||b.querySelector("#cm-open"))return;const x=document.createElement("button");x.type="button";x.id="cm-open";x.className="cm-open";x.innerHTML="💬 Чат клана<small>пиши своим — видят только участники клана</small>";x.onclick=()=>{hap("light");cmOpen()};b.prepend(x)}catch(e){}}}

/* ---------- 🔍 зум карты: щипок двумя пальцами, перетаскивание, двойной тап, кнопки ＋/－ ---------- */
let MZ={s:1,x:0,y:0},mzMoved=false;
function mzBox(){const w=$("mp-map");return w?w.getBoundingClientRect():null}
function mzClamp(){const b=mzBox();if(!b)return;MZ.s=Math.max(1,Math.min(4,MZ.s));const mx=b.width*(MZ.s-1),my=b.height*(MZ.s-1);MZ.x=Math.min(0,Math.max(-mx,MZ.x));MZ.y=Math.min(0,Math.max(-my,MZ.y))}
let mzRaf=0,mzIdle=0;function mzLive(on){const w=$("mp-map");if(!w)return;clearTimeout(mzIdle);if(on)w.classList.add("mzing");else mzIdle=setTimeout(()=>{const x=$("mp-map");if(x)x.classList.remove("mzing")},320)}
function mzApply(anim){if(anim){cancelAnimationFrame(mzRaf);mzRaf=0;mzLive(true);mzDo(true);mzLive(false);return}if(mzRaf)return;mzLive(true);mzRaf=requestAnimationFrame(()=>{mzRaf=0;mzDo(false)})}
function mzDo(anim){const v=$("mp-svg");if(!v)return;mzClamp();v.style.transition=anim?"transform .28s cubic-bezier(.2,.8,.2,1)":"none";v.style.transform=`translate(${MZ.x}px,${MZ.y}px) scale(${MZ.s})`;const w=$("mp-map");if(w)w.classList.toggle("zoomed",MZ.s>1.02)}
function mzSet(s,x,y,anim){MZ={s,x,y};mzApply(anim)}
function mzZoomAt(f,fx,fy,anim){const b=mzBox();if(!b)return;const px=b.width*fx,py=b.height*fy,ns=Math.max(1,Math.min(4,MZ.s*f)),r=ns/MZ.s;MZ.x=px-(px-MZ.x)*r;MZ.y=py-(py-MZ.y)*r;MZ.s=ns;mzApply(anim)}
{const _md=mapDraw;mapDraw=function(){_md.apply(this,arguments);const w=$("mp-map");if(!w||w._mz)return;w._mz=1;mzDo(false);
  const pts=new Map();let st=null,lastTap=0;
  const snap=()=>{const a=[...pts.values()];const b=mzBox();if(a.length>=2){const cx=(a[0].x+a[1].x)/2-b.left,cy=(a[0].y+a[1].y)/2-b.top;st={pinch:1,d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)||1,cx,cy,s:MZ.s,x:MZ.x,y:MZ.y}}else if(a.length===1)st={pinch:0,px:a[0].x,py:a[0].y,x:MZ.x,y:MZ.y,t0x:a[0].x,t0y:a[0].y};else st=null};
  w.addEventListener("pointerdown",e=>{if(e.target.closest(".mp-zm"))return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});snap();if(pts.size===1)mzMoved=false},{passive:true});
  w.addEventListener("pointermove",e=>{if(!pts.has(e.pointerId)||!st)return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});const a=[...pts.values()],b=mzBox();
    if(st.pinch&&a.length>=2){const d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),cx=(a[0].x+a[1].x)/2-b.left,cy=(a[0].y+a[1].y)/2-b.top,ns=Math.max(1,Math.min(4,st.s*d/st.d)),r=ns/st.s;MZ.s=ns;MZ.x=cx-(st.cx-st.x)*r;MZ.y=cy-(st.cy-st.y)*r;mzMoved=true;mzApply(false)}
    else if(!st.pinch){const dx=e.clientX-st.px,dy=e.clientY-st.py;if(Math.abs(e.clientX-st.t0x)+Math.abs(e.clientY-st.t0y)>8)mzMoved=true;if(MZ.s>1.02&&mzMoved){MZ.x=st.x+dx;MZ.y=st.y+dy;mzApply(false)}}},{passive:true});
  const up=e=>{if(!pts.has(e.pointerId))return;pts.delete(e.pointerId);snap();if(!pts.size)mzLive(false);if(!pts.size&&!mzMoved){const now=Date.now(),b=mzBox();if(now-lastTap<300&&!e.target.closest("[data-rg]")){MZ.s>1.5?mzSet(1,0,0,true):mzZoomAt(2.2,(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height,true);lastTap=0}else lastTap=now}};
  w.addEventListener("pointerup",up);w.addEventListener("pointercancel",up);
  w.addEventListener("wheel",e=>{e.preventDefault();const b=mzBox();mzZoomAt(e.deltaY<0?1.15:1/1.15,(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height,false);mzLive(false)},{passive:false})}}
{const _om=openMap;openMap=function(){MZ={s:1,x:0,y:0};return _om.apply(this,arguments)}}

/* ---------- ⚔️ битва за регион: красивый бой по раундам ---------- */
function mapFightShow(r,i){const M=MAP_R[i],z=MAP_Z(i),m=$("modal"),sh=$("msheet");m.hidden=false;const reg=(MD&&MD.regs||[]).find(x=>x.id===i)||{},on=String(reg.oname||"Защитник").slice(0,14);
  const B=r.bon||{},chips=[B.dk>0?`🐉 Дракон +${Math.round(B.dk*100)}%`:"",B.ddk>0?`🐲 Дракон врага +${Math.round(B.ddk*100)}%`:"",B.home>0?`🏛 Родная земля врага +${Math.round(B.home*100)}%`:"",B.fat>0?`😮‍💨 Защитник устал −${Math.round(B.fat*100)}%`:""].filter(Boolean);
  const rows=r.rounds.map((x,k)=>`<div class="fx-rd" id="fx-rd${k}"><em>Раунд ${k+1}</em><span>${STN[r.picks[k]]}</span><b class="a">?</b><i>vs</i><b class="b">?</b></div>`).join("");
  sh.innerHTML=`<div class="box mfb z${z}"><div class="fx-bg"></div><div class="fx-sparks"></div>
   <div class="fx-h"><small>⚔️ БИТВА ЗА</small><b>${M[1]} ${M[0]}</b></div>
   <div class="fx-ar"><div class="fx-s me" id="fx-me"><div class="fx-c">${r.me?miniSlot(r.me):""}</div><b>Ты</b><div class="fx-hp"><i id="fx-hpa"></i></div></div>
    <div class="fx-vs"><span id="fx-vs">VS</span><em id="fx-sc">0 : 0</em></div>
    <div class="fx-s op" id="fx-op"><div class="fx-c">${r.opp?miniSlot(r.opp):""}</div><b>${escH(on)}</b><div class="fx-hp"><i id="fx-hpb"></i></div></div><div class="fx-flash" id="fx-fl"></div></div>
   <div class="fx-rds">${rows}</div>${chips.length?`<div class="fx-bon">${chips.map(c=>`<span>${c}</span>`).join("")}</div>`:""}
   <div class="fx-res" id="fx-res"></div><div class="fx-bt"><button type="button" class="ghost" id="fx-skip">⏩ Пропустить</button><button type="button" class="craftbtn" id="mf-ok" hidden>${r.won?"🏰 На карту":"⚔️ Ещё раз"}</button></div></div>`;
  const T=[];let done=false,sa=0,sb=0;const at=(ms,f)=>T.push(setTimeout(f,ms));const box=sh.querySelector(".mfb");
  const count=(el,v)=>{const t0=performance.now(),d=480;const st=()=>{const k=Math.min(1,(performance.now()-t0)/d);el.textContent=Math.round(v*(1-Math.pow(1-k,3)));if(k<1&&!done)requestAnimationFrame(st);else el.textContent=v};st()};
  const round=k=>{const x=r.rounds[k],row=$("fx-rd"+k);if(!row)return;row.classList.add("on");box.classList.remove("mf-hit");void box.offsetWidth;box.classList.add("mf-hit");try{sfx.clash()}catch(e){}hap("medium");
    count(row.querySelector(".a"),x.a);count(row.querySelector(".b"),x.b);
    at(520,()=>{const w=x.a>x.b;row.classList.add(w?"w":"l");w?sa++:sb++;$("fx-sc").textContent=sa+" : "+sb;$("fx-sc").classList.remove("pop");void $("fx-sc").offsetWidth;$("fx-sc").classList.add("pop");
      const L=$(w?"fx-op":"fx-me");L.classList.remove("dmg");void L.offsetWidth;L.classList.add("dmg");$("fx-fl").className="fx-flash "+(w?"g":"r");
      $("fx-hpa").style.width=Math.max(0,100-sb*50)+"%";$("fx-hpb").style.width=Math.max(0,100-sa*50)+"%";try{w?sfx.tick(1):sfx.lock()}catch(e){}})};
  const finish=()=>{if(done)return;done=true;T.forEach(clearTimeout);
    r.rounds.forEach((x,k)=>{const row=$("fx-rd"+k);if(!row)return;row.classList.add("on",x.a>x.b?"w":"l");row.querySelector(".a").textContent=x.a;row.querySelector(".b").textContent=x.b});
    $("fx-sc").textContent=r.w+" : "+r.l;$("fx-hpa").style.width=Math.max(0,100-r.l*50)+"%";$("fx-hpb").style.width=Math.max(0,100-r.w*50)+"%";
    box.classList.add(r.won?"mf-won":"mf-lost");$("fx-res").innerHTML=r.won?`<div class="fx-flag">🚩</div><b>ПОБЕДА!</b><small>${M[0]} теперь твой · воин встал на охрану</small>`:`<b>ЗАЩИТНИК ВЫСТОЯЛ</b><small>Попробуй другого воина или другую характеристику</small>`;
    $("fx-skip").hidden=true;$("mf-ok").hidden=false;if(r.won){try{sfx.fanfare()}catch(e){}burst(4);hapN("success")}else{try{sfx.lose()}catch(e){}hapN("error")}};
  box.classList.add("mf-in");try{sfx.rumble(2)}catch(e){}
  at(650,()=>{box.classList.add("mf-vs");hap("heavy")});r.rounds.forEach((_,k)=>at(1300+k*1250,()=>round(k)));at(1300+r.rounds.length*1250+250,finish);
  $("fx-skip").onclick=finish;$("mf-ok").onclick=async()=>{closeModal();await mapLoad();mapDraw();if(!r.won){mapSel=i;mapSheet()}}}
/* ---------- 👑 Король мира ---------- */
{const _ht=hhTick;hhTick=function(){try{hhKingSet(S&&S.kingHH)}catch(e){}return _ht.apply(this,arguments)}}
{const _fx=fxName;fxName=function(el,prefix,name,uid){_fx.apply(this,arguments);if(S&&S.wking&&uid!=null&&S.wking.uid==uid)el.insertAdjacentHTML("beforeend",' <span class="wkingb">👑 Король мира</span>');return el}}
let KG=null;
const kgLeft=ms=>{ms=Math.max(0,ms);const d=Math.floor(ms/864e5),h=Math.floor(ms/36e5)%24,m=Math.floor(ms/6e4)%60;return d?d+" д "+h+" ч":h?h+" ч "+m+" мин":m+" мин"};
{const _md=mapDraw;mapDraw=function(){_md.apply(this,arguments);const o=$("mapscr");if(!o||mapView==="d"||o.querySelector("#kg-bar"))return;const leg=o.querySelector(".mp-leg");if(!leg)return;
  const b=document.createElement("button");b.type="button";b.id="kg-bar";b.className="kg-bar";const K=S&&S.wking;
  b.innerHTML=K?`<i>👑</i><span><small>Король мира</small><b></b></span><em>${K.uid===S.uid?"Твой трон →":"Трон →"}</em>`:`<i>👑</i><span><small>Король мира</small><b>Трон свободен</b></span><em>Выборы →</em>`;
  if(K)b.querySelector("b").textContent=K.name;b.onclick=()=>{hap("light");kingOpen()};leg.after(b)}}
/* корона над Тронным залом (Рим) */
{const _ms=mapSVG;mapSVG=function(){let h=_ms.apply(this,arguments);try{const p=MCELLS[0];if(p)h+=`<g pointer-events="none"><circle cx="${p.x+13}" cy="${p.y-12}" r="7.5" fill="#3a1600" stroke="#ffd23f" stroke-width="1.5"/><text x="${p.x+13}" y="${p.y-8.6}" font-size="9" text-anchor="middle">👑</text></g>`}catch(e){}return h}}
async function kingOpen(){if(!ONLINE)return toast("Король мира работает в игре через Telegram");const r=await act("king_get");if(!r)return;KG=r;if(r.king){S.wking={uid:r.king.uid,name:r.king.name}}kingDraw()}
function kingDraw(){const r=KG,m=$("modal"),sh=$("msheet");m.hidden=false;const K=r.king,me=K&&K.uid===S.uid,vote=r.phase==="vote";
  let h=`<div class="box kg"><div class="kg-rays"></div><button type="button" class="kg-x" id="kg-x">✕</button><div class="kg-crown">👑</div><h3>Король мира</h3>`;
  if(K){h+=`<div class="kg-k"><b>${fnEsc(K.name)}</b><small>${K.votes?K.votes+" "+(K.votes%10===1&&K.votes%100!==11?"голос":"голосов")+" · ":""}${K.throne?"🏛 держит Тронный зал":"⚠️ Тронный зал не занят"}</small></div>`;
    if(me){h+=`<div class="kg-me"><div class="kg-tr"><span>💰 Казна</span><b>${fmtN(K.tre||0)} 🪙</b><button type="button" class="craftbtn" id="kg-claim"${(K.tre||0)<1?" disabled":""}>Забрать</button></div><small>Капает ${K.throne?"10":"5"}% с дохода всех земель на карте${K.throne?"":" · займи Рим — станет 10%"}</small>
      <div class="kg-dh">📜 Королевский указ${K.decDone?" — уже был сегодня":""}</div>${K.decDone||r.dec?`<p class="cln kg-dn">${r.dec?"Сейчас идёт: "+HH_T[r.dec.k].ic+" "+HH_T[r.dec.k].n:"Новый указ — завтра"}</p>`:`<div class="kg-dec">${Object.keys(HH_T).map(k=>`<button type="button" data-kd="${k}"><i>${HH_T[k].ic}</i><b>${HH_T[k].n}</b><small>${HH_T[k].d}</small></button>`).join("")}</div><p class="cln">Выбери счастливый час на 30 минут — для всех игроков, все узнают в чате</p>`}</div>`}
    else h+=`<p class="cln kg-hint">⚔️ Захвати Тронный зал (Рим) — и корона твоя до конца недели</p>`}
  else h+=`<p class="cln kg-hint">Трона ещё нет хозяина. В воскресенье — первые выборы!</p>`;
  h+=`<div class="kg-sec"><div class="kg-sh"><b>${vote?"🗳 Выборы Короля":"⚔️ Гонка завоевателей"}</b><span>${vote?"до конца ":"выборы через "}${kgLeft(r.ends-r.now)}</span></div>`;
  if(!r.list.length)h+=`<p class="cln">${vote?"Кандидатов нет — на этой неделе никто не воевал":"Пока никто не набрал очков. Захватывай регионы — и попадёшь в пятёрку!"}</p>`;
  else{const mx=Math.max(1,...r.list.map(c=>vote?c.votes:c.score));h+=r.list.map((c,i)=>{const v=vote?c.votes:c.score;return `<div class="kg-c${c.uid===S.uid?" me":""}${r.my===c.uid?" my":""}"><i>${["🥇","🥈","🥉","4","5"][i]}</i><span><b>${fnEsc(c.name)}</b><em style="width:${Math.round(v/mx*100)}%"></em></span><small>${vote?v+" 🗳":v+" оч."}</small>${vote?(r.my!=null?(r.my===c.uid?'<u>✅</u>':""):`<button type="button" data-kv="${c.uid}"${r.canVote?"":" disabled"}>Голос</button>`):""}</div>`}).join("")}
  h+=vote?(r.canVote?(r.my!=null?'<p class="cln">Твой голос учтён. Итоги — в понедельник в 00:00</p>':'<p class="cln">1 голос на неделю. Итоги — в понедельник в 00:00</p>'):'<p class="cln">Голосовать можно после 20 прокруток</p>'):'<p class="cln">Очки: захват +5, занять пустой +3, отбитая атака +2, каждый твой регион +3. В воскресенье пятёрка лучших станет кандидатами.</p>';
  h+=`</div><details class="kg-rl"><summary>Что даёт корона?</summary><p>👑 корона у ника на неделю<br>💰 5% с дохода всех земель в казну (10%, если держишь Рим)<br>📜 раз в день — указ: счастливый час для всех<br>⚔️ кто отобьёт у Короля Рим — забирает корону</p></details></div>`;
  sh.innerHTML=h;$("kg-x").onclick=closeModal;const cl=$("kg-claim");if(cl)cl.onclick=async()=>{cl.disabled=true;const x=await act("king_claim");if(x){sfx.coin();burst(2);hapN("success");toast("💰 Из казны: +"+fmtN(x.cash)+" 🪙");kingOpen()}else cl.disabled=false};
  sh.onclick=async e=>{const d=e.target.closest("[data-kd]");if(d){const k=d.dataset.kd;if(!confirm("Объявить «"+HH_T[k].n+"» для всех на 30 минут?"))return;const x=await act("king_decree",{k});if(x){S.kingHH=x;hhKingSet(x);sfx.fanfare();burst(3);hapN("success");toast("📜 Указ объявлен!");try{hhTick()}catch(e){}kingOpen()}return}
    const v=e.target.closest("[data-kv]");if(v&&!v.disabled){v.disabled=true;const x=await act("king_vote",{uid:+v.dataset.kv});if(x){sfx.coin();hapN("success");toast("🗳 Голос отдан!");kingOpen()}else v.disabled=false}}}
/* бой: корона перешла */
{const _mf=mapFightShow;mapFightShow=function(r,i){_mf.apply(this,arguments);if(r.crown){const t=setInterval(()=>{const x=$("fx-res");if(!x){clearInterval(t);return}if(x.innerHTML){clearInterval(t);x.insertAdjacentHTML("beforeend",'<div class="kg-won">👑 ТЫ ЗАБРАЛ КОРОНУ! Теперь ты — Король мира</div>');S.wking={uid:S.uid,name:S.name};burst(5)}},200)}}}
{const _sh=mapSheet;mapSheet=function(){_sh.apply(this,arguments);try{if(mapSel!==0)return;const b=document.querySelector("#msheet .ms-h");if(b&&!document.querySelector(".kg-th"))b.insertAdjacentHTML("afterend",'<div class="kg-th">👑 <b>Тронный зал.</b> Король, который держит Рим, получает 10% казны вместо 5%. Захвати Рим — и корона твоя до конца недели!</div>')}catch(e){}}}

/* ---------- 🧩 половинки: понятная причина, почему не собираются, и сборка прямо из меню карточки ---------- */
function compBusy(c){if(c.listed)return "выставлена на рынке";if(c.lock)return "сейчас в бою на арене";if(c.away){const d=String(c.dest||"");if(d==="won")return "ждёт реванша после боя на карточку (24 ч)";if(d.startsWith("map:"))return "охраняет регион на карте";if(typeof DEST!=="undefined"&&DEST[d])return "в походе «"+DEST[d].k+"»";return "сейчас занята"}return ""}
function compWhy(h){const H=compHave(h),n=HEROES[h][0];if(H.ok)return "";if(!H.L.length&&!H.R.length)return "Нет половинок воина «"+n+"»";
  if(!H.L.length)return "Не хватает левой половинки «"+n+"» ◧";if(!H.R.length)return "Не хватает правой половинки «"+n+"» ◨";
  const fl=H.L.filter(c=>!away(c)),fr=H.R.filter(c=>!away(c));
  const tip=c=>c.listed?" — сними её с продажи на рынке, и сразу соберёшь":c.lock?" — дождись конца боя":String(c.dest||"").startsWith("map:")?" — уведи её из региона на карте, и сразу соберёшь":" — дождись, когда вернётся, и сразу соберёшь";
  if(!fl.length)return "Левая половинка "+compBusy(H.L[0])+tip(H.L[0]);if(!fr.length)return "Правая половинка "+compBusy(H.R[0])+tip(H.R[0]);
  return "Отделка не совпадает: левая и правая половинки должны быть одной отделки"}
async function compGo(h){const why=compWhy(h);if(why){hapN("error");toast("🧩 "+why);return false}const r=await act("assemble",{h});if(!r)return false;sfx.coin();burst(4);hapN("success");try{renderGold()}catch(e){}showGrant({cards:[r.card]},"🧩 Воин собран!");return true}
{const _cm=cardMenu;cardMenu=function(c){_cm.apply(this,arguments);if(!c.part)return;const b=$("cm-view");if(!b)return;const why=compWhy(c.h);
  b.textContent=why?"🧩 Как собрать воина":"🧩 Соединить половинки";if(why)b.insertAdjacentHTML("afterend",'<p class="cln cmp-why">'+escH(why)+'</p>');
  b.onclick=async()=>{if(compWhy(c.h)){closeModal();openGold("comp");return}closeModal();await compGo(c.h)}}}

/* 🧩 баннер над коллекцией и кнопка в окне карточки, когда есть пара половинок */
{const _rc=renderCol;renderCol=function(){_rc.apply(this,arguments);try{const box=$("col");if(!box||colPick)return;const old=$("asm-ban");if(old)old.remove();const rd=COMP.filter(h=>compHave(h).ok);if(!rd.length)return;
  const b=document.createElement("div");b.id="asm-ban";b.className="asm-ban";b.innerHTML='<i>🧩</i><span><b>Можно собрать воина!</b><small>'+rd.map(h=>escH(HEROES[h][0])).join(", ")+' — есть обе половинки</small></span>';
  const go=document.createElement("button");go.type="button";go.textContent="Собрать";go.onclick=async()=>{hap("medium");go.disabled=true;if(await compGo(rd[0]))renderCol();else go.disabled=false};b.appendChild(go);box.before(b)}catch(e){}}}
{const _cv=openCardView;openCardView=function(c,o){_cv.apply(this,arguments);try{if(!c||!c.part||!(o&&o.mine))return;const info=document.querySelector("#msheet .cv-info");if(!info)return;const why=compWhy(c.h);
  const w=document.createElement("div");w.className="cv-asm";if(!why){w.innerHTML='<button type="button" class="craftbtn">🧩 Соединить половинки</button>';w.firstChild.onclick=async()=>{closeModal();if(await compGo(c.h))try{renderCol()}catch(e){}}}
  else w.innerHTML='<p class="cmp-why">🧩 '+escH(why)+'</p>';info.prepend(w)}catch(e){}}}

/* 🎬 админ: ники новичков за день — для видео */
{const _ds=drawStats;drawStats=function(){_ds.apply(this,arguments);try{const b=$("st-body");if(!b||$("nbx"))return;const x=document.createElement("div");x.id="nbx";x.className="srcbox nbx";b.prepend(x);
  const load=async day=>{x.innerHTML='<b>🎬 Ники новичков</b><p class="cln">Загружаю…</p>';const r=await act("adm_newbies",{day});if(!r){x.innerHTML='<b>🎬 Ники новичков</b><p class="cln">Не загрузилось</p>';return}
    x.innerHTML=`<div class="nb-h"><b>🎬 Ники новичков · ${r.day}</b><span><button type="button" data-nd="-1">Вчера</button><button type="button" data-nd="0">Сегодня</button></span></div><p class="cln">Пришло ${r.total}, с ником ${r.nicks.length}${r.total>r.nicks.length?" (остальные ещё не выбрали ник)":""}</p><textarea readonly rows="5"></textarea><button type="button" class="craftbtn" id="nb-cp">📋 Скопировать список</button>`;
    const t=x.querySelector("textarea");t.value=(r.best||[]).map(b=>b.nick+(b.hero?" — "+b.hero+" ("+b.tier+(b.fin?", "+b.fin:"")+")":"")).join("\n");x.querySelectorAll("[data-nd]").forEach(z=>z.onclick=()=>load(+z.dataset.nd));
    const nbc=x.querySelector("#nb-cp");if(nbc)nbc.onclick=async()=>{try{await navigator.clipboard.writeText(t.value);toast("📋 Скопировано: "+r.nicks.length+" ников")}catch(e){t.select();document.execCommand("copy");toast("📋 Скопировано")}}};
  load(-1)}catch(e){}}}

/* ---------- 💎 розыгрыш сундуков: друг = билет, TikTok = +1 билет ---------- */
{const _dc=drawChal;drawChal=function(){_dc.apply(this,arguments);try{const C=chData,box=$("chal");if(!C||!C.chest||!box)return;box.classList.add("chestc");box.classList.toggle("sk-myst",C.sk==="myst");
  const hm=t=>new Date(t+3*3600e3).toISOString().slice(11,16),dd=t=>new Date(t+3*3600e3).toISOString().slice(5,10).split("-").reverse().join(".");
  box.querySelector(".chal-h span").textContent=C.ttl?C.ttl:C.xbal?"💎 РОЗЫГРЫШ СУНДУКОВ · 5 МЕСТ":"💎 РОЗЫГРЫШ 3 СУНДУКОВ · $70";
  $("chal-t").innerHTML=C.phase==="soon"?'Старт <b>'+dd(C.start)+' в '+hm(C.start)+'</b>':'<b>Каждый друг = 1 билет.</b> '+(C.ttOn===0?'Больше друзей — больше шанс. ':'Нет друзей? Сними видео с игрой в TikTok — <b>+1 билет</b>. ')+'Итоги <b>'+dd(C.end)+' в '+hm(C.end)+'</b>';
  $("chal-p").innerHTML=(C.chests||[]).map((x,k)=>`<button type="button" class="chz chz${k}" data-chz="${k}"><i>${x.ic}</i><span><b>${["🥇","🥈","🥉"][k]} ${fnEsc(x.n)}</b><small>${x.d.length} ${plural(x.d.length,"награда","награды","наград")} внутри · нажми</small></span><em>${x.usd}</em></button>`).join("")+(C.xbal?C.xbal.map((v,k)=>v?k:-1).filter(k=>k>=0).length?`<div class="chz-x">🎖 ${C.xbal.map((v,k)=>v?k+1:0).filter(Boolean).join(" и ")} место — по ${Math.max(...C.xbal)} ⭐ на баланс в игре</div>`:"":"")+(C.fine?`<div class="chfine">${fnEsc(C.fine)}</div>`:"");
  if(C.sk==="myst")$("chal-p").insertAdjacentHTML("afterbegin",'<div class="mq-hero" data-chz="0"><div class="mq-card"><span>?</span><i>ОШИБКА ПЕЧАТИ</i></div><div class="mq-t"><b>Главный приз — тайная «Ошибка печати»</b><small>Тираж 1 штука. Какой воин внутри — не знает никто. Узнает только победитель, когда откроет 🤫</small></div></div>');
  $("chal-p").onclick=e=>{const b=e.target.closest("[data-chz]");if(b){hap("light");chestInfo(+b.dataset.chz)}};
  const T=C.tt||{st:-1};let w=$("tt-box");if(!w){w=document.createElement("div");w.id="tt-box";w.className="tt-box";const me=$("chal-me");if(me)me.after(w)}
  if(C.phase!=="on"||C.ttOn===0){w.hidden=true}else{w.hidden=false;
    w.innerHTML=T.st===1?'<b>🎬 Видео в TikTok засчитано — +1 билет ✅</b>':T.st===0?'<b>🎬 Видео на проверке ⏳</b><small>Как только проверим — билет придёт, бот напишет</small>':
      '<b>🎬 Нет друзей? Сними TikTok!</b><small>'+(T.st===2?"❌ Прошлое видео не засчитали: нужна игра в кадре и открытый профиль. ":"")+'Сними видео с игрой «Воины Эпох», выложи в TikTok и вставь ссылку — получишь +1 билет после проверки</small><div class="tt-in"><input id="tt-url" placeholder="https://vm.tiktok.com/…" inputmode="url" autocomplete="off"><button type="button" id="tt-go">Отправить</button></div>';
    const g=$("tt-go");if(g)g.onclick=async()=>{const u=$("tt-url").value.trim();if(!u)return toast("Вставь ссылку на видео");g.disabled=true;const r=await act("tt_send",{url:u});if(r){hapN("success");toast("🎬 Отправлено на проверку!");chData.tt={st:0,url:u};drawChal()}else g.disabled=false}}
  const rl=$("chal-rules");if(rl)rl.textContent="Билет — за каждого нового игрока, который пришёл по твоей ссылке с "+dd(C.start)+" "+hm(C.start)+" до "+dd(C.end)+" "+hm(C.end)+" (по Минску) и открыл хотя бы "+C.need+" карточки."+(C.ttOn===0?"":" За видео с игрой в TikTok — +1 билет после проверки (одно видео на человека).")+" От 1 билета ты участник. В "+hm(C.end)+" бот случайно выбирает "+(C.xbal?"пять":"трёх")+" разных победителей: чем больше билетов, тем выше шанс. Призы будут ждать победителей в игре — они откроют их сами"+(C.xbal?", звёзды за 4–5 место приходят на баланс":"")+". Накрутка ботами и пустыми аккаунтами — бан и отмена приза."}catch(e){}}}
function chestInfo(k){const C=chData,x=C&&C.chests&&C.chests[k];if(!x)return;const m=$("modal"),sh=$("msheet");m.hidden=false;
  sh.innerHTML=`<div class="box nickbox chinfo chz${k}"><div class="chi-rays"></div><div class="chi-ic">${x.ic}</div><h3>${fnEsc(x.n)}</h3><div class="chi-usd">≈ ${x.usd}</div><ul>${x.d.map(t=>"<li>"+fnEsc(t)+"</li>").join("")}</ul><p class="cln">${["🥇 1","🥈 2","🥉 3"][k]} место в розыгрыше. Приз будет ждать победителя в игре — откроет сам</p><button type="button" class="craftbtn" id="chi-go">👥 Позвать друзей</button><button type="button" class="ghost" id="chi-x">Закрыть</button></div>`;
  $("chi-x").onclick=closeModal;$("chi-go").onclick=()=>{closeModal();const g=$("chal-go");if(g)g.click()}}
/* один раз — большое окно про сундуки */
setInterval(()=>{return;try{const C=chData;if(!C||!C.chest||C.phase!=="on"||!S||!ONLINE||(S.nOp||0)<3||document.hidden||$("onb")||document.querySelector(".modal:not([hidden]),.hhpop"))return;const key="we-chest-"+C.id;let seen="";try{seen=localStorage.getItem(key)}catch(e){}if(seen)return;try{localStorage.setItem(key,1)}catch(e){}
  const m=$("modal"),sh=$("msheet");m.hidden=false;sfx.fanfare();burst(3);const X=C.chests||[];
  const Q=C.sk==="myst";sh.innerHTML='<div class="box nickbox chpop'+(Q?' sk-myst':'')+'"><div class="chi-rays"></div><div class="bigk">'+(Q?"❓ ТАЙНЫЙ РОЗЫГРЫШ":"💎 РОЗЫГРЫШ")+'</div>'+(Q?'<div class="mq-card big"><span>?</span><i>ОШИБКА ПЕЧАТИ</i></div>':'<div class="chp-ic">💎</div>')+'<div class="chp-n">'+fnEsc(X[0]?X[0].n:"")+'</div><div class="chp-u">на '+(X[0]?X[0].usd:"")+'</div><div class="bigrow">'+X.slice(1).map((x,k)=>'<div><b>'+["🥈","🥉"][k]+" "+x.ic+'</b><small>'+fnEsc(x.n)+" · "+x.usd+'</small></div>').join("")+'</div>'+
    '<div class="bigrule"><b>Каждый друг = 1 билет</b><span>'+(C.ttOn===0?"Больше друзей — больше шанс":"Нет друзей — сними TikTok с игрой: +1 билет")+'</span></div>'+(C.fine?'<div class="chfine">'+fnEsc(C.fine)+'</div>':'')+'<button type="button" class="hhbtn" id="chp-go">🎟 Участвовать</button><button type="button" class="hhx" id="chp-x">Позже</button></div>';
  $("chp-go").onclick=()=>{closeModal();setTab("spin");setTimeout(()=>{const b=$("chal");if(b)b.scrollIntoView({block:"center"})},300)};$("chp-x").onclick=closeModal}catch(e){}},4000);
/* админ: проверка TikTok-видео */
{const _ds=drawStats;drawStats=function(){_ds.apply(this,arguments);try{const b=$("st-body");if(!b||$("ttadm"))return;const x=document.createElement("div");x.id="ttadm";x.className="srcbox ttadm";const nb=$("nbx");if(nb)nb.after(x);else b.prepend(x);
  const load=async()=>{const r=await act("tt_list");if(!r){x.remove();return}const L=r.list||[];
    x.innerHTML='<b>🎬 TikTok-заявки</b>'+(L.length?L.map(t=>`<div class="tta-r st${t.st}"><span><b>${fnEsc(t.name||"?")}</b><a href="${fnEsc(t.url)}" target="_blank" rel="noopener">${fnEsc(t.url)}</a></span>${t.st===0?`<button type="button" data-tok="${t.uid}">✅</button><button type="button" data-tno="${t.uid}">❌</button>`:t.st===1?"<i>✅</i>":"<i>❌</i>"}</div>`).join(""):'<p class="cln">Заявок пока нет</p>');
    x.querySelectorAll("a").forEach(a=>a.onclick=e=>{e.preventDefault();try{tg&&tg.openLink?tg.openLink(a.href):open(a.href)}catch(_){open(a.href)}});
    x.onclick=async e=>{const o=e.target.closest("[data-tok],[data-tno]");if(!o)return;o.disabled=true;const ok=o.dataset.tok;if(await act(ok?"tt_ok":"tt_no",{uid:+(ok||o.dataset.tno)})){toast(ok?"✅ Засчитано — игроку +1 билет":"❌ Отклонено");load()}else o.disabled=false}};
  load()}catch(e){}}}

/* ---------- 🎥 режим эфира: «открываю за тебя» (только админ) ---------- */
/* «Эфир» убран из меню по просьбе админа */
{const _mo=menuOpen;menuOpen=function(){_mo.apply(this,arguments);if(!(S&&S.admin))document.querySelectorAll('.drw-i[data-go="live"],.drw-i[data-go="sdlive"]').forEach(b=>b.remove())}}
{const _mg=menuGo;menuGo=function(k){if(k==="live"){menuClose();return liveOpen()}if(k==="sdlive"){menuClose();return sdOpen()}return _mg.apply(this,arguments)}}
let LV=null;
function liveOpen(){if(!S||!S.admin)return;let o=$("lvscr");if(!o){o=document.createElement("div");o.id="lvscr";o.className="lvscr";document.body.appendChild(o)}o.hidden=false;liveForm()}
function liveForm(last){const o=$("lvscr");o.innerHTML=`<div class="lv-top"><button type="button" class="lv-x" id="lv-x">✕</button><b><i class="lv-rec"></i> РЕЖИМ ЭФИРА</b></div>
  <div class="lv-brand">⚔️ Игра в Telegram · <b>Воины Эпох</b></div><div class="lv-hero"><div class="lv-ic">🎁</div><h2>Открываю за тебя</h2><p>Напиши ник в комментариях — открою карточку для тебя</p></div>
  <div class="lv-in"><input id="lv-nm" maxlength="32" placeholder="Ник зрителя из комментариев" autocomplete="off"><button type="button" id="lv-go">🎁 Открыть для него</button></div>
  <button type="button" class="lv-wbtn" id="lv-wh">🎡 Колесо зрителей</button><button type="button" class="lv-wbtn" id="lv-sd" style="background:linear-gradient(180deg,#ffd23f,#f29a1a);color:#2a1000">⭐ Сундук в эфире</button><div class="tt-box2" id="tt-box2"></div>
  <div class="lv-hl"><b>Выдано за эфир</b><div id="lv-list"><p class="lv-mut">Загружаю…</p></div></div>`;$("lv-wh").onclick=()=>{hap("light");wheelForm()};ttBox();
  $("lv-x").onclick=()=>{o.hidden=true};if($("lv-sd"))$("lv-sd").onclick=()=>{o.hidden=true;sdOpen()};const i=$("lv-nm"),go=async()=>{const n=i.value.trim();if(!n){i.focus();return}$("lv-go").disabled=true;const r=await act("live_open",{name:n});$("lv-go").disabled=false;if(r)liveShow(r)};
  $("lv-go").onclick=go;i.onkeydown=e=>{if(e.key==="Enter")go()};liveList()}
async function liveList(){const r=await act("live_list"),L=$("lv-list");if(!r||!L)return;
  L.innerHTML=r.list.length?r.list.map(x=>`<div class="lv-r${x.got?" got":x.exp?" exp":""}"><span><b>@${fnEsc(x.name)}</b><small>${x.h!=null?HEROES[x.h][0]+" · "+HT[HEROES[x.h][2]].k+(x.f?" · "+FIN[x.f].k:""):"?"}${x.sp?" · +"+x.sp+" 🎴":""}</small></span><em>${x.got?"✅ "+fnEsc(x.who||"забрал"):x.exp?"⌛ истёк":x.code}</em></div>`).join(""):'<p class="lv-mut">Пока никому не открывали</p>'}
function liveShow(r){const o=$("lvscr"),t=HEROES[r.card.h][2],rar=HT[t].k,col=HT[t].c,big=t>=3;
  o.innerHTML=`<div class="lv-show t${t}" style="--rc:${col}"><div class="lv-rays"></div><div class="lv-brand">⚔️ Игра в Telegram · <b>Воины Эпох</b></div><div class="lv-for">🎁 Карточка для</div><div class="lv-nick">@${fnEsc(r.name)}</div>
   <div class="lv-stage"><div class="lv-back">⚔️<small>ВОИНЫ ЭПОХ</small></div><div class="lv-card">${miniSlot(r.card)}</div></div>
   <div class="lv-rar">${rar.toUpperCase()}${r.card.f?" · "+FIN[r.card.f].k:""}</div><div class="lv-sp">+${r.sp} 🎴 прокруток</div>
   <div class="lv-code"><small>КОД — введи в игре → «Промокод»</small><b>${r.code}</b><span>действует 48 часов · @VoinyEpohBot</span></div>
   <button type="button" class="lv-next" id="lv-next">Следующий зритель →</button></div>`;
  const s=o.querySelector(".lv-show");sfx.rumble&&sfx.rumble(2);setTimeout(()=>{s.classList.add("flip");big?(sfx.fanfare(),burst(5)):sfx.coin();hapN("success")},1300);setTimeout(()=>s.classList.add("info"),2100);
  $("lv-next").onclick=()=>liveForm()}

/* ---------- 🎡 колесо зрителей ---------- */
let WN=[];try{WN=JSON.parse(localStorage.getItem("we-wheel")||"[]")}catch(e){}
const wSave=()=>{try{localStorage.setItem("we-wheel",JSON.stringify(WN))}catch(e){}};
const WHC=["#ff4d6d","#ffb020","#3bdc7a","#2aabee","#a66bff","#ff7ad9","#20c9b0","#ff8a3d"];
function wheelForm(){const o=$("lvscr");o.innerHTML=`<div class="lv-top"><button type="button" class="lv-x" id="lv-bk">←</button><b><i class="lv-rec"></i> КОЛЕСО ЗРИТЕЛЕЙ</b></div>
  <div class="lv-brand">⚔️ Игра в Telegram · <b>Воины Эпох</b></div>
  <div class="lv-hero"><div class="lv-ic">🎡</div><h2>Пиши в чат — попадёшь на колесо</h2><p>Победитель получит карточку и прокрутки</p></div>
  <div class="lv-in"><input id="w-nm" maxlength="32" placeholder="Ник из чата → Enter" autocomplete="off"><button type="button" id="w-add">➕ Добавить</button></div>
  <div class="w-chips" id="w-chips"></div><div class="w-cnt" id="w-cnt"></div>
  <label class="w-auto"><input type="checkbox" id="w-auto"${WAUTO?" checked":""}> 🤖 Сам добавлять всех, кто пишет в чат TikTok</label><div class="tt-feed" id="tt-feed"></div><button type="button" class="lv-wbtn big" id="w-go">🎡 КРУТИТЬ</button><button type="button" class="lv-next w-clr" id="w-clr">Очистить список</button>`;
  $("lv-bk").onclick=()=>liveForm();const i=$("w-nm");
  const draw=()=>{$("w-chips").innerHTML=WN.map((n,k)=>`<span class="w-chip" style="--c:${WHC[k%WHC.length]}">@${fnEsc(n)}<button type="button" data-wr="${k}">✕</button></span>`).join("")||'<p class="lv-mut">Добавь хотя бы 2 ника</p>';$("w-cnt").textContent=WN.length?"На колесе: "+WN.length:"";$("w-go").disabled=WN.length<2};
  const add=()=>{const v=i.value.trim().replace(/^@/,"").slice(0,32);if(!v)return;if(!WN.some(x=>x.toLowerCase()===v.toLowerCase())&&WN.length<40)WN.push(v);i.value="";wSave();draw();i.focus()};
  $("w-add").onclick=add;i.onkeydown=e=>{if(e.key==="Enter")add()};$("w-chips").onclick=e=>{const b=e.target.closest("[data-wr]");if(b){WN.splice(+b.dataset.wr,1);wSave();draw()}};
  $("w-clr").onclick=()=>{if(confirm("Очистить список ников?")){WN=[];wSave();draw()}};$("w-auto").onchange=e=>{WAUTO=e.target.checked;try{localStorage.setItem("we-wauto",WAUTO?"1":"0")}catch(_){}};window.__wdraw=draw;ttFeedDraw();$("w-go").onclick=()=>wheelSpin();draw();setTimeout(()=>i.focus(),200)}
function wheelSpin(){const o=$("lvscr"),N=WN.slice(),n=N.length;if(n<2)return;
  o.innerHTML=`<div class="w-stage"><div class="lv-brand">⚔️ Игра в Telegram · <b>Воины Эпох</b></div><div class="w-title">🎡 КОЛЕСО ЗРИТЕЛЕЙ</div><div class="w-wrap"><div class="w-ptr"></div><canvas id="w-cv" width="720" height="720"></canvas><div class="w-hub">⚔️</div></div><div class="w-win" id="w-win"></div><div class="w-btns" id="w-btns"></div></div>`;
  const cv=$("w-cv"),x=cv.getContext("2d"),R=350,seg=Math.PI*2/n,rnd=new Uint32Array(1);crypto.getRandomValues(rnd);const win=rnd[0]%n;
  // указатель сверху (угол -90°). Конечный поворот: центр сектора победителя под указателем + несколько оборотов
  const target=Math.PI*2*(6+Math.floor(Math.random()*3))-(win+.5+(Math.random()-.5)*.6)*seg,T=6200;let t0=null,lastSeg=-1;
  const paint=a=>{x.clearRect(0,0,720,720);x.save();x.translate(360,360);for(let k=0;k<n;k++){x.beginPath();x.moveTo(0,0);x.arc(0,0,R,a+k*seg-Math.PI/2,a+(k+1)*seg-Math.PI/2);x.closePath();x.fillStyle=WHC[k%WHC.length];x.fill();x.strokeStyle="#1a0c30";x.lineWidth=4;x.stroke();
      x.save();x.rotate(a+(k+.5)*seg-Math.PI/2);x.textAlign="right";x.textBaseline="middle";x.fillStyle="#fff";x.font=`900 ${Math.max(18,Math.min(38,260/Math.max(6,N[k].length)+(n<8?6:0)))}px Rubik,system-ui,sans-serif`;x.shadowColor="rgba(0,0,0,.6)";x.shadowBlur=6;x.fillText(N[k].slice(0,16),R-26,0);x.restore()}
    x.beginPath();x.arc(0,0,R,0,Math.PI*2);x.lineWidth=14;x.strokeStyle="#ffd23f";x.stroke();x.restore()};
  const fr=ts=>{if(t0==null)t0=ts;const k=Math.min(1,(ts-t0)/T),e=1-Math.pow(1-k,4),a=target*e;paint(a);
    const cur=Math.floor(((((-a)%(Math.PI*2))+Math.PI*2)%(Math.PI*2))/seg);if(cur!==lastSeg){lastSeg=cur;try{sfx.tick&&sfx.tick(k>.8)}catch(_){}if(k>.85)hap("light")}
    if(k<1)requestAnimationFrame(fr);else done()};
  const done=()=>{const fin=Math.floor(((((-target)%(Math.PI*2))+Math.PI*2)%(Math.PI*2))/seg);if(fin!==win)console.warn("wheel mismatch",fin,win);sfx.fanfare();burst(5);hapN("success");$("w-win").innerHTML=`<small>ПОБЕДИТЕЛЬ</small><b>@${fnEsc(N[win])}</b>`;$("w-win").classList.add("on");
    $("w-btns").innerHTML=`<button type="button" class="lv-wbtn big" id="w-open">🎁 Открыть карточку для @${fnEsc(N[win])}</button><button type="button" class="lv-next" id="w-again">🎡 Ещё раз (без победителя)</button><button type="button" class="lv-next" id="w-back">← К списку</button>`;
    $("w-open").onclick=async()=>{$("w-open").disabled=true;const r=await act("live_open",{name:N[win]});if(r){WN=WN.filter(z=>z!==N[win]);wSave();liveShow(r);const nb=$("lv-next");if(nb){nb.textContent="🎡 К колесу →";nb.onclick=()=>wheelForm()}}else $("w-open").disabled=false};
    $("w-again").onclick=()=>{WN=WN.filter(z=>z!==N[win]);wSave();WN.length>=2?wheelSpin():wheelForm()};$("w-back").onclick=()=>wheelForm()};
  paint(0);setTimeout(()=>requestAnimationFrame(fr),400)}

/* ---------- 🎥 чат TikTok в режиме эфира: лента + автодобавление на колесо ---------- */
let WAUTO=true;try{WAUTO=localStorage.getItem("we-wauto")!=="0"}catch(e){}
let TT={st:null,last:0,feed:[],tm:0,busy:false};
function ttUser(){try{return localStorage.getItem("we-tt")||""}catch(e){return ""}}
function ttBox(){const b=$("tt-box2");if(!b)return;const st=TT.st||{state:"off"},on=st.state==="on",cl={on:"#3bdc7a",connecting:"#ffb020",error:"#ff4d5d",nolib:"#ff4d5d",lost:"#ffb020",ended:"#8f9bb3",off:"#8f9bb3"}[st.state]||"#8f9bb3";
  const tx={on:"читаю чат @"+st.user+" · "+(st.n||0)+" сообщ.",connecting:"подключаюсь к @"+st.user+"…",error:"ошибка",nolib:"не установлена библиотека",lost:"связь потеряна — подключи снова",ended:"эфир закончился",off:"чат не подключён"}[st.state]||st.state;
  b.innerHTML=`<b>💬 Чат TikTok</b><div class="tt-row"><input id="tt-u" placeholder="твой ник в TikTok" value="${fnEsc(ttUser())}" autocomplete="off"><button type="button" id="tt-go">${on?"Отключить":"Подключить"}</button></div>
   <div class="tt-st"><i style="background:${cl};box-shadow:0 0 8px ${cl}"></i>${fnEsc(tx)}</div>${st.err&&!on?`<div class="tt-err">${fnEsc(st.err)}</div>`:""}<div class="tt-feed" id="tt-feed"></div>`;
  $("tt-go").onclick=async()=>{const u=$("tt-u").value.trim().replace(/^@/,"");try{localStorage.setItem("we-tt",u)}catch(e){}$("tt-go").disabled=true;
    const r=await act("live_tt",on?{op:"stop"}:{op:"start",user:u});if(r){TT.st=r;if(r.state==="on"){hapN("success");toast("🟢 Чат @"+r.user+" подключён")}}ttBox()};ttFeedDraw()}
function ttFeedDraw(){const f=$("tt-feed");if(!f)return;const L=TT.feed.slice(-7);f.innerHTML=L.length?L.map(m=>`<div class="tt-m ${m.kind}">${m.pic?`<img src="${fnEsc(m.pic)}" alt="">`:`<i>${fnEsc((m.nick||"?")[0])}</i>`}<span><b>${fnEsc(m.nick)}</b> ${m.kind==="gift"?"🎁 "+fnEsc(m.text):m.kind==="join"?"зашёл на эфир":fnEsc(m.text)}</span></div>`).join(""):'<p class="lv-mut">Здесь появятся комментарии с эфира</p>'}
async function ttPoll(){const o=$("lvscr");if(!o||o.hidden||!S||!S.admin){clearInterval(TT.tm);TT.tm=0;return}if(TT.busy)return;TT.busy=true;
  try{const r=await act("live_feed",{after:TT.last});if(r){const pst=TT.st&&TT.st.state;TT.st=r.tt;if(r.last!=null&&!TT.last){TT.last=r.last;TT.feed=r.rows||[]}else for(const m of r.rows||[]){TT.last=Math.max(TT.last,m.id);TT.feed.push(m);
      if(WAUTO&&(m.kind==="chat"||m.kind==="gift")){const nm=(m.nick||m.uid||"").trim().slice(0,32);if(nm&&!WN.some(x=>x.toLowerCase()===nm.toLowerCase())&&WN.length<40){WN.push(nm);wSave();if(window.__wdraw&&$("w-chips"))window.__wdraw()}}}
    if(TT.feed.length>60)TT.feed=TT.feed.slice(-60);ttFeedDraw();const sb=$("tt-box2");if(sb&&r.tt&&r.tt.state!==pst)ttBox();else if(sb){const s2=sb.querySelector(".tt-st");if(s2&&r.tt&&r.tt.state==="on")s2.lastChild.textContent="читаю чат @"+r.tt.user+" · "+(r.tt.n||0)+" сообщ."}}}catch(e){}TT.busy=false}
{const _lo=liveOpen;liveOpen=function(){_lo.apply(this,arguments);if(!TT.tm){TT.last=0;TT.tm=setInterval(ttPoll,1500);ttPoll()}}}
/* ---------- 🔥 акция «3 друга → VIP + x2» ---------- */
function r3Left(){const R=S&&S.ref3;if(!R)return "";const ms=Math.max(0,R.end-NOW()),h=Math.floor(ms/36e5),m=Math.floor(ms/6e4)%60,s=Math.floor(ms/1e3)%60;return h+":"+String(m).padStart(2,"0")+":"+String(s).padStart(2,"0")}
function r3Invite(){hap("light");sendLink("Залетай в «Воины Эпох» — открывай карточки воинов, собирай легенды и сражайся! Это игра прямо в Telegram 👇",linkFor("r_"+S.uid))}
function r3Strip(){let b=$("r3strip");const R=S&&ONLINE?S.ref3:null;if(!R||R.end<=NOW()){if(b)b.remove();return}
  if(!b){const hd=$("cstrip")||document.querySelector("header");if(!hd)return;b=document.createElement("button");b.type="button";b.id="r3strip";b.className="r3strip";hd.after(b);b.onclick=()=>{if(S.ref3&&S.ref3.got)return toast("✅ Акция выполнена: VIP уже у тебя");r3Invite()}}
  const need=R.need||3,n=Math.min(need,R.n||0);b.classList.toggle("done",!!R.got);
  b.innerHTML=R.got?`<i>🎉</i><span><b>Акция выполнена!</b><small>👑 VIP включён${R.gold?" · золотой профиль активен":""}</small></span><em>${r3Left()}</em>`:
    `<i>🔥</i><span><b>${need} друзей → 👑 ${R.gold?"VIP и золотой профиль":"VIP-статус"}</b><small><u>${Array.from({length:need},(_,k)=>`<s class="${k<n?"y":""}"></s>`).join("")}</u> друзья ${n}/${need} · жми, чтобы позвать</small></span><em>${r3Left()}</em>`}
setInterval(()=>{try{r3Strip()}catch(e){}},1000);
/* один раз — окно про акцию */
setInterval(()=>{return;try{const R=S&&S.ref3;if(!R||R.got||R.end<=NOW()||!ONLINE||(S.nOp||0)<3||document.hidden||$("onb")||document.querySelector(".modal:not([hidden]),.hhpop,#lvscr:not([hidden])"))return;const key="we-r3-"+R.end;let seen="";try{seen=localStorage.getItem(key)}catch(e){}if(seen)return;try{localStorage.setItem(key,1)}catch(e){}
  const m=$("modal"),sh=$("msheet");m.hidden=false;sfx.fanfare();burst(3);
  sh.innerHTML=`<div class="box nickbox r3pop"><div class="kg-rays"></div><div class="r3-fire">🔥</div><h3>АКЦИЯ ТОЛЬКО ${Math.max(1,Math.round((R.end-NOW())/36e5))} ${plural(Math.max(1,Math.round((R.end-NOW())/36e5)),"ЧАС","ЧАСА","ЧАСОВ")}</h3><p class="r3-big">Пригласи ${R.need||3} друзей</p>
    <div class="r3-gifts one"><div><b>👑</b><span>VIP-статус</span><small>корона у ника в топах и чате, больше прокруток и места для карточек</small></div>${R.gold?"<div><b>✨</b><span>Золотой профиль</span><small>Золотая плашка и оформление на 7 дней</small></div>":""}</div>
    <p class="cln">Друг засчитывается, когда откроет ${R.open||(R.gold?30:3)} карт</p><button type="button" class="hhbtn" id="r3-go">👥 Позвать друзей</button><button type="button" class="hhx" id="r3-x">Позже</button></div>`;
  $("r3-go").onclick=()=>{closeModal();r3Invite()};$("r3-x").onclick=closeModal}catch(e){}},4000);
/* админ: кнопка в статистике */
{const _ds=drawStats;drawStats=function(){_ds.apply(this,arguments);try{const b=$("st-body");if(!b||$("r3adm"))return;const x=document.createElement("div");x.id="r3adm";x.className="srcbox r3adm";b.prepend(x);
  const load=async()=>{const r=await act("ref3_get");if(!r)return;const on=r.on;const left=on?Math.max(0,r.end-Date.now()):0;
    x.innerHTML=`<b>🔥 Акция «${on?(r.need||3):5} друзей → VIP${!on||r.gold?" и золотой профиль":""}»</b>`+(on?`<p class="cln">Идёт · осталось ${Math.floor(left/36e5)} ч ${Math.floor(left/6e4)%60} мин<br>новых по приглашениям: <b>${r.adm.fresh}</b> · выполнили акцию: <b>${r.adm.done}</b></p><button type="button" class="ghost" id="r3-stop">⏹ Остановить</button>`:
      (r.adm?`<p class="cln">Прошлая: выполнили ${r.adm.done}, пришло по приглашениям ${r.adm.fresh}</p>`:"")+`<p class="cln">5 друзей за время акции → VIP Золото, золотая плашка и профиль на ${r.days||7} дней. При запуске бот разошлёт анонс.</p><button type="button" class="craftbtn" id="r3-go3">🚀 Запустить до полуночи</button>`);
    const g=$("r3-go3");if(g)g.onclick=async()=>{if(!confirm("Запустить акцию до полуночи по Минску? Бот начнёт рассылку."))return;g.disabled=true;const q=await act("ref3_start",{});if(q){toast("🔥 Акция запущена до "+new Date(q.end+3*3600e3).toISOString().slice(11,16));const s2=await act("sync");load()}else g.disabled=false};
    const st=$("r3-stop");if(st)st.onclick=async()=>{if(!confirm("Остановить акцию?"))return;if(await act("ref3_stop")){toast("Акция остановлена");await act("sync");load()}}};load()}catch(e){}}}
/* ---------- 🔔 «разреши сообщения»: просим в хорошие моменты — после редкой карточки и раз в день при входе ---------- */
function pmAsk2(why){return;try{if(!canPmAsk()||!S||!$("modal").hidden||$("onb")||document.querySelector(".hhpop,#lvscr:not([hidden]),.drw:not([hidden])"))return;
  let st={n:0,t:0};try{st=JSON.parse(localStorage.getItem("we-pm2")||'{"n":0,"t":0}')}catch(e){}if(st.n>=5||Date.now()-st.t<20*36e5)return;st.n++;st.t=Date.now();try{localStorage.setItem("we-pm2",JSON.stringify(st))}catch(e){}
  const m=$("modal"),sh=$("msheet");m.hidden=false;hap("medium");
  sh.innerHTML=`<div class="box nickbox pmpop"><div class="kg-rays"></div><div class="pm-bell">🔔</div><h3>${why==="drop"?"Вот это выпало! 🔥":"Не пропускай главное"}</h3><p class="pm-sub">Разреши боту писать тебе — и узнавай первым:</p>
   <ul class="pm-ul"><li>🎁 о розыгрышах и акциях с призами</li><li>🎴 когда готовы новые прокрутки</li><li>⚔️ если кто-то напал на твой регион</li><li>💰 когда купили твою карточку</li></ul>
   <div class="pm-gift">+5 🎴 прокруток сразу</div><button type="button" class="hhbtn" id="pm2-yes">🔔 Разрешить сообщения</button><button type="button" class="hhx" id="pm2-no">Не сейчас</button><small class="pm-note">Ночью бот не пишет. Отключить можно в любой момент</small></div>`;
  $("pm2-yes").onclick=()=>{closeModal();enablePm()};$("pm2-no").onclick=closeModal}catch(e){}}
{const _act=act;act=async function(n,p){const r=await _act.apply(this,arguments);try{if(n==="open"&&r&&r.card&&HEROES[r.card.h][2]>=2)setTimeout(()=>pmAsk2("drop"),3800)}catch(e){}return r}}
setTimeout(()=>pmAsk2("day"),35000);

/* ---------- 🧩 «Загадка серии» — мультики «Хроники Эпох» ---------- */
const rdEsc=x=>String(x==null?"":x).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
async function rdOpen(){if(!ONLINE)return toast("Загадка работает в игре через Telegram");const m=$("modal"),sh=$("msheet");m.hidden=false;sh.innerHTML='<div class="box nickbox rdbox"><div class="rd-load">🧩</div></div>';
  const r=await act("rd_get");if(!r){closeModal();return}rdDraw(r)}
function rdDraw(r,fx){const sh=$("msheet");if(!sh)return;
  const hints=r.hints.map((h,i)=>`<div class="rd-h${i?" rd-h2":""}"><b>${i?"🔓 Подсказка 2":"💡 Подсказка"}</b><span>${rdEsc(h)}</span></div>`).join("")+(r.next&&!r.ok&&r.on?`<div class="rd-h rd-lock"><b>🔒 Подсказка 2</b><span>откроется после ${r.next} ${plural(r.next,"неверной попытки","неверных попыток","неверных попыток")}</span></div>`:"");
  const top=r.top.length?`<div class="rd-top"><b>🏆 Первые разгадавшие — попадут в следующую серию</b><ol>${r.top.map(n=>`<li>${rdEsc(n)}</li>`).join("")}</ol>${r.n>r.top.length?`<small>и ещё ${r.n-r.top.length} — всего разгадали ${r.n}</small>`:""}</div>`:`<div class="rd-top"><b>🏆 Пока никто не разгадал</b><small>Стань первым — и попадёшь в следующую серию!</small></div>`;
  let body;
  if(r.ok)body=`<div class="rd-win"><div class="rd-wbig">🎉</div><h4>Разгадал${r.place?` · ${r.place} место`:""}!</h4><p>Ответ: <b>«${rdEsc(r.ans)}»</b></p><p class="cln">+${r.sp} 🎴 прокруток уже у тебя${r.place&&r.place<=r.topN?". Ты в списке первых — увидишь свой ник в следующей серии 🔥":""}</p><p class="cln">Не пиши ответ в комментариях — пусть другие тоже поломают голову 😉</p></div>`;
  else if(!r.on)body=`<p class="cln">Загадка закрыта. Ответ: <b>«${rdEsc(r.ans||"…")}»</b> — жди следующую серию в TikTok!</p>`;
  else if(!r.left)body=`<p class="cln">Попытки закончились 😔 Ответ: <b>«${rdEsc(r.ans)}»</b>. В следующей серии — новая загадка!</p>`;
  else body=`<input id="rd-in" maxlength="60" autocomplete="off" placeholder="Твой ответ"><button type="button" class="craftbtn" id="rd-go">Ответить</button><small class="rd-left">Попыток: ${r.left} из ${r.max}${r.last?` · последний ответ: «${rdEsc(r.last)}» — не то`:""}</small>`;
  sh.innerHTML=`<div class="box nickbox rdbox${fx==="bad"?" rd-shake":""}"><div class="kg-rays"></div><div class="rd-ep">🎬 ${rdEsc(r.ser||"ХРОНИКИ ЭПОХ")} · ${rdEsc(r.title)}</div><div class="rd-ico">🧩</div><h3>Загадка серии</h3><p class="rd-q">${rdEsc(r.q)}</p>${hints}${body}
   <div class="rd-gift">🎁 За верный ответ: <b>+${r.sp} 🎴</b> · первые ${r.topN} — в следующую серию</div>${top}<button type="button" class="ghost" id="rd-x">Закрыть</button></div>`;
  $("rd-x").onclick=closeModal;const go=$("rd-go"),inp=$("rd-in");
  if(go){const send=async()=>{const v=(inp.value||"").trim();if(!v)return toast("Напиши ответ");go.disabled=true;const q=await act("rd_try",{a:v});go.disabled=false;if(!q)return;
      if(q.hit){sfx.fanfare();burst(4);hapN("success");rdDraw(q,"ok")}else{hapN("error");toast(q.left?"❌ Не угадал. Осталось попыток: "+q.left:"Попытки закончились");rdDraw(q,"bad")}};
    go.onclick=send;inp.onkeydown=e=>{if(e.key==="Enter")send()};setTimeout(()=>{try{inp.focus()}catch(e){}},200)}}
/* полоска под шапкой, пока загадка не разгадана */
function rdStrip(){let b=$("rdstrip");const R=S&&ONLINE?S.rd:null;if(!R||R.ok){if(b)b.remove();return}
  if(!b){const hd=$("r3strip")||$("cstrip")||document.querySelector("header");if(!hd)return;b=document.createElement("button");b.type="button";b.id="rdstrip";b.className="r3strip rdstrip";hd.after(b);b.onclick=()=>{hap("light");rdOpen()}
    b.innerHTML=`<i>🧩</i><span><b>Загадка серии — разгадай!</b><small>Ответ на вопрос из мультика «Хроники Эпох» · +🎴 и твой ник в серии</small></span><em>▶</em>`}}
try{const b=$("rdstrip");if(b)b.remove()}catch(e){}   // загадку убрали — осталось голосование
{const q=new URLSearchParams(location.search).get("startapp")||(()=>{try{return tg&&tg.initDataUnsafe&&tg.initDataUnsafe.start_param||INITP.get("start_param")}catch(e){return ""}})();if(q==="rd"){const t=setInterval(()=>{if(!S)return;clearInterval(t);setTimeout(vtOpen,1200)},400)}}
/* админ: кто разгадал */
{const _ds=drawStats;drawStats=function(){_ds.apply(this,arguments);try{const b=$("st-body");if(!b||$("rdadm")||1)return;const x=document.createElement("div");x.id="rdadm";x.className="srcbox r3adm";b.prepend(x);
  (async()=>{const r=await act("rd_list");if(!r)return;x.innerHTML=`<b>🧩 Загадка: ${rdEsc(r.title)}</b><p class="cln">Пытались: <b>${r.all}</b> · разгадали: <b>${r.ok}</b></p>`+(r.list.length?`<p class="cln rd-adl">${r.list.map((u,i)=>`${i+1}. ${rdEsc(u.name||u.uid)} <small>(${u.tries} поп.)</small>`).join("<br>")}</p><button type="button" class="ghost" id="rd-copy">📋 Скопировать первых 10 для видео</button>`:"");
    const c=$("rd-copy");if(c)c.onclick=()=>{const t=r.list.slice(0,10).map((u,i)=>`${i+1}. ${u.name||u.uid}`).join("\n");try{navigator.clipboard.writeText(t);toast("Скопировано")}catch(e){prompt("Скопируй",t)}}})()}catch(e){}}}

/* ---------- ⚔️ «Выбор серии» ---------- */
let VTID="";async function vtOpen(vid){if(typeof vid==="string")VTID=vid;if(!ONLINE)return toast("Голосование работает в игре через Telegram");const m=$("modal"),sh=$("msheet");m.hidden=false;sh.innerHTML='<div class="box nickbox vtbox"><div class="rd-load">⚔️</div></div>';
  const r=await act("vt_get",{vid:VTID});if(!r){closeModal();return}vtDraw(r)}
function vtDraw(r){const sh=$("msheet");if(!sh)return;const shown=r.my||!r.on;
  const opts=r.opts.map((o,i)=>`<button type="button" class="vt-o vt-o${i}${r.my===o.k?" on":""}" data-k="${o.k}" ${shown?"disabled":""}><i>${o.ic}</i><b>${rdEsc(o.n)}</b><small>${rdEsc(o.d)}</small>${shown?`<u style="width:${o.pc}%"></u><em>${o.pc}%</em>`:""}</button>`).join(r.opts.length===2?`<div class="vt-vs">VS</div>`:"");
  sh.innerHTML=`<div class="box nickbox vtbox"><div class="kg-rays"></div><div class="rd-ep">🎬 ${rdEsc(r.ser||"ХРОНИКИ ЭПОХ")} · ${rdEsc(r.title)}</div><h3>${r.id==="birthday-crown"?"👑 Кто достоин короны?":"⚔️ Выбор серии"}</h3><p class="rd-q">${rdEsc(r.q)}</p>${r.vid?`<video class="vt-video" src="${r.vid}" poster="${r.poster||""}" controls playsinline preload="metadata"></video>`:""}<div class="vt-opts${r.opts.length>2?" n3":""}">${opts}</div>${r.own&&r.on?`<div class="vt-own"><b>✍️ Свой вариант</b>${r.myOwn?`<p class="cln">Твой вариант: «${rdEsc(r.myOwn)}». Можно изменить:</p>`:`<p class="cln">Придумал, как будет лучше? Напиши — самые интересные идеи попадут в серию!</p>`}<textarea id="vt-ot" maxlength="200" rows="2" placeholder="Например: …">${r.myOwn?rdEsc(r.myOwn):""}</textarea><button type="button" class="craftbtn" id="vt-os">📨 Отправить</button></div>`:""}
   ${r.my?`<p class="cln">✅ Твой голос принят${r.sp?` · +${r.sp} 🎴 уже у тебя`:""}. Проголосовало: <b>${r.tot}</b>. ${r.id==="birthday-crown"?"Выбираем героя праздника!":"Как решит большинство — так и будет в следующей серии!"}</p>`:r.on?`<p class="cln">Один голос с аккаунта${r.sp?` · за голос <b>+${r.sp} 🎴</b>`:""}. ${r.id==="birthday-crown"?"Выбираем героя праздника":"Как решит большинство — так и будет в следующей серии"}</p>`:`<p class="cln">Голосование закончено — смотри, что выбрали, в следующей серии!</p>`}
   ${vtSocHtml(r)}${r.adm?vtAdmHtml(r):""}<button type="button" class="ghost" id="vt-x">Закрыть</button></div>`;
  $("vt-x").onclick=closeModal;vtSocBind(r);if($("vt-os"))$("vt-os").onclick=async()=>{const t=$("vt-ot").value.trim();if(t.length<3){toast("Напиши хотя бы пару слов");return}const q=await act("vt_own",{vid:r.id,t});if(q){toast("✅ Твой вариант отправлен!");hapN("success");vtDraw(q)}};sh.querySelectorAll(".vt-o:not([disabled])").forEach(b=>b.onclick=async()=>{const o=r.opts.find(x=>x.k===b.dataset.k);if(!confirm("Твой выбор: «"+o.n+"»? Переголосовать нельзя"))return;
    sh.querySelectorAll(".vt-o").forEach(x=>x.disabled=true);const q=await act("vt_vote",{ch:o.k,vid:r.id});if(!q){vtDraw(r);return}sfx.fanfare();burst(3);hapN("success");vtDraw(q)})}
function vtStrip(){let b=$("vtstrip");if(typeof vhStrip==="function"){if(b)b.remove();return}const R=S&&ONLINE?S.vt:null;if(!R||R.ch){if(b)b.remove();return}
  if(!b){const hd=$("rdstrip")||$("r3strip")||$("cstrip")||document.querySelector("header");if(!hd)return;b=document.createElement("button");b.type="button";b.id="vtstrip";b.className="r3strip vtstrip";hd.after(b);b.onclick=()=>{hap("light");vtOpen()}
    b.innerHTML=`<i>⚔️</i><span><b>Выбор серии — голосуй!</b><small>🪵 ударить или 🏃 позвать старика? Решаешь ты · +🎴 за голос</small></span><em>▶</em>`}}
setInterval(()=>{try{vtStrip()}catch(e){}},1500);
{const q=new URLSearchParams(location.search).get("startapp")||(()=>{try{return tg&&tg.initDataUnsafe&&tg.initDataUnsafe.start_param||INITP.get("start_param")}catch(e){return ""}})();if(q==="vt"){const t=setInterval(()=>{if(!S)return;clearInterval(t);setTimeout(vtOpen,1200)},400)}}
{const _ds=drawStats;drawStats=function(){_ds.apply(this,arguments);try{const b=$("st-body");if(!b||$("vtadm"))return;const x=document.createElement("div");x.id="vtadm";x.className="srcbox r3adm";b.prepend(x);
  (async()=>{const r=await act("vt_get");if(!r)return;const R=r.my||!r.on?r.opts:null;x.innerHTML=`<b>⚔️ Голосование: ${rdEsc(r.title)}</b>`+(R?`<p class="cln">${R.map(o=>`${o.ic} ${rdEsc(o.n)}: <b>${o.c}</b> (${o.pc}%)`).join("<br>")}<br>всего: ${r.tot}</p>`:`<p class="cln">Проголосовало: <b>${r.tot}</b>. Проценты видны после твоего голоса</p>`)})()}catch(e){}}}

/* видео с голосованием: ссылка + награда за лайк и комментарий */
function vtSocHtml(r){if(!r.url&&!r.urlIg)return "";const S2=r.soc||{};
  const claim=S2.got?`<p class="cln vt-sgot">✅ Награда получена <b>+${r.socSp}&nbsp;🎴</b></p>`:S2.open?`<button type="button" class="craftbtn vt-like" id="vt-like" ${S2.left>0?"disabled":""}>${S2.left>0?`⏳ Смотри видео… ${S2.left} сек`:`❤️ Я лайкнул и написал комментарий · +${r.socSp} 🎴`}</button>`:"";
  return `<div class="vt-soc"><b>🎬 Смотри серию и голосуй вместе со всеми</b><button type="button" class="vt-play" id="vt-play"><i>▶</i><span>Смотреть видео<small>поставь ❤️ лайк и напиши в комментариях свой выбор</small></span></button>${claim}${!S2.open&&!S2.got&&r.socSp?`<small class="vt-sh">🎁 За лайк и комментарий: <b>+${r.socSp} 🎴</b></small>`:""}</div>`}
let vtTick=null;
function vtGo(r,u){hap("light");try{tg&&tg.openLink?tg.openLink(u):open(u)}catch(e){open(u)}
  if(!(r.soc&&r.soc.open))act("vt_open",{vid:r.id}).then(q=>{if(q){r.soc=q.soc;vtDraw(r)}})}
function vtPick(r){const L=[r.url&&["tt","TikTok",r.url],r.urlIg&&["ig","Instagram",r.urlIg]].filter(Boolean);if(L.length===1)return vtGo(r,L[0][2]);
  let w=$("vt-pick");if(w)w.remove();w=document.createElement("div");w.id="vt-pick";w.className="vt-pick";
  w.innerHTML=`<div class="vt-pk"><b>Где смотреть видео?</b><button type="button" class="vt-pt tt" data-u="tt"><i>♪</i>TikTok</button><button type="button" class="vt-pt ig" data-u="ig"><i>◎</i>Instagram</button><button type="button" class="ghost" id="vt-pkx">Отмена</button></div>`;
  document.body.appendChild(w);w.onclick=e=>{if(e.target===w||e.target.id==="vt-pkx")w.remove()};w.querySelectorAll(".vt-pt").forEach(b=>b.onclick=()=>{w.remove();vtGo(r,b.dataset.u==="tt"?r.url:r.urlIg)})}
function vtSocBind(r){clearInterval(vtTick);const pl=$("vt-play");if(pl)pl.onclick=()=>vtPick(r);
  const lk=$("vt-like");if(lk&&r.soc&&r.soc.left>0){let left=r.soc.left;vtTick=setInterval(()=>{const b=$("vt-like");if(!b){clearInterval(vtTick);return}left--;if(left<=0){clearInterval(vtTick);r.soc.left=0;vtDraw(r);return}b.textContent="⏳ Смотри видео… "+left+" сек"},1000)}
  if(lk&&!(r.soc.left>0))lk.onclick=async()=>{lk.disabled=true;const q=await act("vt_soc",{vid:r.id});if(!q){lk.disabled=false;return}sfx.fanfare();burst(2);hapN("success");toast("❤️ +"+q.socSp+" 🎴 за поддержку видео!");vtDraw(q)};
  const pb=$("vt-pub");if(pb)pb.onclick=async()=>{if(!r.pon&&!confirm("Включить голосование «"+r.title+"» для всех игроков?"))return;pb.disabled=true;const q=await act("vt_on",{vid:r.id,on:r.pon?0:1});pb.disabled=false;if(q){toast(q.pon?"🚀 Голосование включено для всех":"⏸ Голосование скрыто");try{await act("sync")}catch(e){}vtDraw(q)}};
  const sv=$("vt-ssave");if(sv)sv.onclick=async()=>{const url=($("vt-surl").value||"").trim(),urlIg=($("vt-sig").value||"").trim();sv.disabled=true;const q=await act("vt_set",{vid:r.id,url,urlIg,socSp:+$("vt-ssp").value||0});sv.disabled=false;if(q){toast(url||urlIg?"✅ Ссылки сохранены — игроки уже видят кнопку":"Ссылки убраны");vtDraw(q)}}}
function vtAdmHtml(r){const A=r.adm||{};const c=A.cnt||{};return `<div class="vt-adm"><b>👑 Только для тебя</b>${A.own?`<details class="vt-ownl"><summary>✍️ Свои варианты: ${A.ownN}</summary>${A.own.map(o=>`<p class="cln"><b>${rdEsc(o.n)}</b>: ${rdEsc(o.t)}</p>`).join("")||"<p class=cln>Пока нет</p>"}</details>`:""}${r.gate===2?`<div class="vt-pub ${r.pon?"on":""}"><span>${r.pon?"✅ Видно всем игрокам":"🔒 Скрыто — видишь только ты"}</span><button type="button" class="craftbtn" id="vt-pub">${r.pon?"⏸ Скрыть":"🚀 Включить для всех"}</button></div>`:""}<small>Голоса: ${r.opts.map(o=>`${o.ic} ${c[o.k]||0}`).join(" · ")} · всего ${r.tot}<br>Открыли видео: ${A.opened||0} · забрали награду за лайк: ${A.soc||0}</small>
  <small>🎵 TikTok</small><input id="vt-surl" placeholder="https://www.tiktok.com/@…/video/…" value="${rdEsc(r.url)}"><small>📸 Instagram</small><input id="vt-sig" placeholder="https://www.instagram.com/reel/…" value="${rdEsc(r.urlIg)}"><label>🎴 за лайк и комментарий <input id="vt-ssp" type="number" min="0" max="20" value="${r.socSp||0}"></label><button type="button" class="craftbtn" id="vt-ssave">💾 Сохранить ссылки на видео</button></div>`}

/* ===================== 🍀 Оберег удачи ===================== */
function luckOpen(){const m=$("modal"),sh=$("msheet");m.hidden=false;const now=NOW(),on=(S.luckU||0)>now,n=S.luckD===today(now)?(S.luckN||0):0,pr=luckPrice(S,now),pity=S.fpity||0;
  sh.innerHTML='<div class="box nickbox lkbox"><div class="lk-ic'+(on?" on":"")+'">🍀</div><h3>Оберег удачи</h3>'+
   (on?'<p class="lk-on">✨ Активен ещё <b id="lk-t">'+tleft(S.luckU-now)+'</b></p>':'')+
   '<p class="cln">На 1 час шанс <b>Голограммы</b> и <b>Золотой</b> карточки становится ×1,25. Ошибки печати, Алмазы и легенды — по обычным шансам: удача помогает, но не ломает игру.</p>'+
   '<div class="lk-pity"><span>🎯 Гарант Голограммы</span><div class="bar"><i style="width:'+Math.min(100,pity/LUCK.pity*100)+'%"></i></div><small>'+pity+' / '+LUCK.pity+' — на '+LUCK.pity+'-й прокрутке без Голограммы она выпадет точно</small></div>'+
   '<button type="button" class="craftbtn lk-go" id="lk-go"'+(n>=LUCK.day?" disabled":"")+'>'+(n>=LUCK.day?"На сегодня обереги закончились":(on?"Продлить на 1 час":"Надеть оберег")+" · "+fmtN(pr)+" 🪙")+'</button>'+
   '<p class="lk-n">Сегодня осталось: '+(LUCK.day-n)+' из '+LUCK.day+' · каждый следующий дороже</p><button type="button" class="ghost" id="lk-x">Закрыть</button></div>';
  $("lk-x").onclick=closeModal;const g=$("lk-go");if(g)g.onclick=async()=>{g.disabled=true;const r=await act("luck_buy");if(r){hapN("success");try{sfx.fanfare();burst(2)}catch(e){}toast("🍀 Оберег надет на 1 час!");updCash&&updCash();luckBadge()}luckOpen()}}
function luckBadge(){const st=$("stage");if(!st||!S)return;let b=$("lk-badge");const on=(S.luckU||0)>NOW();
  if(!b){b=document.createElement("button");b.type="button";b.id="lk-badge";b.className="lk-badge";b.onclick=e=>{e.stopPropagation();luckOpen()}}
  const hn=st.parentNode.querySelector(".hint");if(hn&&b.nextElementSibling!==hn)st.parentNode.insertBefore(b,hn);else if(!hn&&!b.parentNode)st.parentNode.insertBefore(b,st)
  b.className="lk-badge"+(on?" on":"");b.innerHTML=on?'🍀 Удача ×1,25 · '+tleft(S.luckU-NOW()):'🍀 Оберег удачи'}
setInterval(()=>{try{luckBadge();const t=$("lk-t");if(t&&S)t.textContent=tleft(S.luckU-NOW())}catch(e){}},1000);
/* ===================== 🏛 Зал славы ===================== */
function hofOpen(pick){const m=$("modal"),sh=$("msheet");m.hidden=false;const C=S.cards||[],ids=S.hof||[],slots=hofSlots(S,S.cards),L=S.hofL||0,rate=hofRate(S,C),coll=hofColl(C),
    acc=Math.floor(rate*Math.min(HOF.cap,Math.max(0,NOW()-(S.hofAt||NOW())))/36e5),byId={};C.forEach(c=>byId[c.id]=c);
  if(pick){const sel=new Set(ids.filter(i=>byId[i])),top=C.slice().sort((a,b)=>(b.v||0)-(a.v||0)).slice(0,60);
    sh.innerHTML='<div class="box nickbox hofbox"><h3>🏛 Выбери карты для зала</h3><p class="cln">Мест: '+slots+'. Карта приносит до 0,5% цены в час (до 12 ч): с дорогих карт процент меньше — 0,25% / 0,1% / 0,05%.</p><div class="hof-pick" id="hof-pk">'+
      top.map(c=>'<button type="button" data-id="'+c.id+'" class="'+(sel.has(c.id)?"on":"")+'">'+miniSlot(c)+'<small>+'+fmtN(Math.round(hofCard(c.v)*10)/10)+'/ч</small></button>').join("")+'</div>'+
      '<button type="button" class="craftbtn" id="hof-ok">Сохранить</button><button type="button" class="ghost" id="hof-back">Назад</button></div>';
    try{hydrate(sh)}catch(e){}
    $("hof-pk").onclick=e=>{const b=e.target.closest("[data-id]");if(!b)return;const id=+b.dataset.id;if(sel.has(id)){sel.delete(id);b.classList.remove("on")}else{if(sel.size>=slots){toast("Все "+slots+" места заняты — убери карту или купи место");return}sel.add(id);b.classList.add("on")}hap("light")};
    $("hof-back").onclick=()=>hofOpen();$("hof-ok").onclick=async()=>{const r=await act("hof_set",{ids:[...sel]});if(r){hapN("success");hofOpen()}};return}
  sh.innerHTML='<div class="box nickbox hofbox"><div class="hof-hd"><span>🏛</span><div><h3>Зал славы</h3><small>Дорогие карты работают на тебя</small></div></div>'+
   '<div class="hof-inc"><div><b>+'+fmtN(Math.round(rate))+' 🪙</b><small>в час</small></div><div><b>'+fmtN(acc)+' 🪙</b><small>накоплено (до 12 ч)</small></div></div>'+
   '<div class="hof-sl">'+Array.from({length:HOF.slots[HOF.slots.length-1]},(x,i)=>{const c=i<slots?byId[ids[i]]:null;return i>=slots?'<div class="hof-s lock"><i>🔒</i><small>'+(i===slots?fmtN(HOF.slotP[L+1])+" 🪙":"")+'</small></div>':c?'<div class="hof-s">'+miniSlot(c)+'</div>':'<div class="hof-s empty" data-pk="1"><i>＋</i></div>'}).join("")+'</div>'+
   '<button type="button" class="craftbtn" id="hof-get"'+(acc<1?" disabled":"")+'>Забрать '+fmtN(acc)+' 🪙</button>'+
   '<div class="hof-b"><button type="button" class="ghost" id="hof-pk">🃏 Выбрать карты</button>'+(L<HOF.slots.length-1?'<button type="button" class="ghost" id="hof-buy">🔓 Место +1 · '+fmtN(HOF.slotP[L+1])+' 🪙</button>':'')+'</div>'+
   '<div class="hof-col"><b>📚 Коллекции героев: '+coll+'</b><small>Собери у одного героя все 4 отделки (обычная, блестящая, голограмма, золотая) — и зал приносит на 10% больше. До +50%. Сейчас: +'+Math.min(50,coll*10)+'%</small></div>'+
   '<button type="button" class="ghost" id="hof-x">Закрыть</button></div>';
  try{hydrate(sh)}catch(e){}
  $("hof-x").onclick=closeModal;$("hof-pk").onclick=()=>hofOpen(1);sh.querySelectorAll("[data-pk]").forEach(b=>b.onclick=()=>hofOpen(1));
  $("hof-get").onclick=async()=>{const r=await act("hof_claim");if(r){hapN("success");try{sfx.coin&&sfx.coin();burst(2)}catch(e){}toast("🏛 +"+fmtN(r.got)+" 🪙 из Зала славы");updCash&&updCash();hofOpen()}};
  const bb=$("hof-buy");if(bb)bb.onclick=async()=>{const r=await act("hof_slot");if(r){hapN("success");hofOpen()}}}

/* ===================== 🤝 Земли союзов ===================== */
let AL=null,alTm=0;
async function alLoad(){const r=await act("al_get");if(r){AL=r;if(mapView==="a"&&$("mapscr"))mapDraw()}clearInterval(alTm);alTm=0;if(AL&&AL.wait&&!AL.mate)alTm=setInterval(async()=>{if(!$("mapscr")||mapView!=="a"){clearInterval(alTm);alTm=0;return}const q=await act("al_get");if(q){const was=AL.mate;AL=q;if(q.mate&&!was){clearInterval(alTm);alTm=0;hapN("success");try{sfx.fanfare();burst(3)}catch(e){}toast("🤝 Напарник найден: "+q.mate.name)}if(q.mate||!q.wait)mapDraw()}},3000)}
async function alDo(a){const r=await act(a);if(r){AL=r;if(a==="al_find"&&r.mate){hapN("success");try{sfx.fanfare();burst(3)}catch(e){}toast("🤝 Напарник найден: "+r.mate.name)}mapDraw();if(r.wait&&!r.mate)alLoad()}}
function alInvite(){const link="https://t.me/VoinyEpohBot?startapp=al"+S.uid,txt="🤝 Давай вместе захватим крепость в «Воинах Эпох»! Жми — и мы союзники:";try{tg.openTelegramLink("https://t.me/share/url?url="+encodeURIComponent(link)+"&text="+encodeURIComponent(txt))}catch(e){try{navigator.clipboard.writeText(link);toast("Ссылка скопирована")}catch(x){}}}
function alPanel(){if(!AL)return '<div class="al-p"><span>Загрузка союза…</span></div>';
  if(AL.mate)return '<div class="al-p on"><div class="al-duo"><b>🛡 Ты</b><small>⚡'+fmtN(AL.my.pw)+'</small></div><i>🤝</i><div class="al-duo"><b>'+fnEsc(AL.mate.name)+'</b><small>⚡'+fmtN(AL.mate.pw)+'</small></div><div class="al-sum">сила пары<b>⚡'+fmtN(AL.my.pw+AL.mate.pw)+'</b></div><button type="button" data-mb="all" class="al-x">✕</button></div>';
  if(AL.wait)return '<div class="al-p wait"><span class="al-spin">🔍</span><div><b>Ищем напарника…</b><small>Подбираем игрока похожей силы. Можно закрыть — пришлём сообщение в бот</small></div><button type="button" data-mb="alc" class="ghost">Отмена</button></div>';
  return '<div class="al-p"><div><b>Нет напарника</b><small>Земли союзов берут только вдвоём</small></div><div class="al-b"><button type="button" data-mb="alf" class="craftbtn">🔍 Найти напарника</button><button type="button" data-mb="alinv" class="ghost">📨 Позвать друга</button></div></div>'}
const AL_R=33,AL_CELLS=hexIsland(MAP_AL.length,AL_R,195,240).map((p,k)=>({...p,id:MAP_AL[k]}));
function alLandSVG(){const R=AL_R,regs={};(MD.regs||[]).forEach(r=>regs[r.id]=r);const me=S.uid;
  let h=`<defs><radialGradient id="als" cx=".5" cy=".5" r=".75"><stop offset="0" stop-color="#1d5a8a"/><stop offset=".6" stop-color="#0c2a4a"/><stop offset="1" stop-color="#050f1e"/></radialGradient><linearGradient id="alh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a7ab8"/><stop offset="1" stop-color="#173a62"/></linearGradient><linearGradient id="alm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd23f"/><stop offset="1" stop-color="#c47a00"/></linearGradient><filter id="alb"><feGaussianBlur stdDeviation="3"/></filter></defs>
   <rect width="390" height="470" fill="url(#als)"/><g opacity=".25" stroke="#7cc8ff" fill="none"><circle cx="195" cy="240" r="150" stroke-dasharray="4 8" class="al-rot"/><circle cx="195" cy="240" r="190" stroke-dasharray="2 10"/></g>
   <text x="24" y="50" font-size="22" class="dl-fly">🦅</text><text x="340" y="440" font-size="22" class="dl-fly b">⛵</text><text x="20" y="440" font-size="20">🏕</text><text x="345" y="56" font-size="20">🚩</text>`;
  AL_CELLS.forEach(p=>{h+=`<polygon points="${hexP(p.x,p.y+5,R+4)}" fill="#020a14" opacity=".8"/><polygon points="${hexP(p.x,p.y+2,R+3)}" fill="#4ab0ff" opacity=".3" filter="url(#alb)"/>`});
  AL_CELLS.forEach(p=>{const i=p.id,o=regs[i],M=MAP_R[i],mine=o&&(o.owner===me||o.owner2===me);
    h+=`<g data-rg="${i}" style="cursor:pointer"><polygon points="${hexP(p.x,p.y,R-1)}" fill="url(#${mine?"alm":"alh"})" stroke="${o&&o.owner?(mine?"#fff":"#ff8a5a"):"#9fd6ff"}" stroke-width="${o&&o.owner?3.5:1.4}" stroke-opacity="${o&&o.owner?1:.6}"/>${i===mapSel?`<polygon points="${hexP(p.x,p.y,R+2)}" fill="none" stroke="#fff" stroke-width="4"/>`:""}
     <text x="${p.x}" y="${p.y+3}" font-size="17" text-anchor="middle">${M[1]}</text><text x="${p.x}" y="${p.y+17}" font-size="6.2" font-weight="900" fill="#fff" stroke="#05182c" stroke-width="2.2" paint-order="stroke" text-anchor="middle">${M[0].split(" ").slice(-1)[0]}</text>
     ${o&&o.owner?`<text x="${p.x}" y="${p.y-15}" font-size="5.8" font-weight="900" fill="${mine?"#3a1600":"#fff"}" stroke="${mine?"#ffe9a8":"#05182c"}" stroke-width="2" paint-order="stroke" text-anchor="middle">${escH(mine?"🤝 ВАША":(String(o.oname||"?").slice(0,7)+"+"+String(o.oname2||"?").slice(0,7)))}</text>`:""}${o&&o.shield?`<text x="${p.x-18}" y="${p.y-5}" font-size="8">🛡</text>`:""}<polygon points="${hexP(p.x,p.y,R)}" fill="transparent"/></g>`});
  return h}
function mapAlSheet(i){const r=(MD.regs||[]).find(x=>x.id===i)||{id:i},M=MAP_R[i],I=mapInc(i),m=$("modal"),sh=$("msheet"),mine=r.owner&&(r.owner===S.uid||r.owner2===S.uid);m.hidden=false;
  const our=(MD.regs||[]).find(x=>MAP_Z(x.id)===4&&AL&&AL.mate&&[S.uid,AL.mate.id].some(u=>u===x.owner||u===x.owner2));
  let b=`<div class="ms-h"><b>${M[1]} ${M[0]}</b><em style="background:${MAP.zc[4]}">🤝 ${MAP.zn[4]} · +${fmtN(Math.floor(I.c/2))} 🪙/ч каждому</em></div>`;
  if(mine)b+=`<p class="ms-sub">Крепость вашего союза: <b>${escH(r.oname||"")}</b> + <b>${escH(r.oname2||"")}</b>${r.shield?" · 🛡 щит ещё "+tleft(r.shield-NOW()):""}</p><p class="ms-note">Каждый получает +${fmtN(Math.floor(I.c/2))} 🪙 и +${fmtN(Math.floor(I.r/2))} 🪙 в час — забирай кнопкой «Собрать доход» на карте.</p><div class="ms-b"><button type="button" class="ghost" id="ms-leave">Оставить крепость</button></div>`;
  else if(!AL||!AL.mate)b+=`<p class="ms-lock">🤝 Сюда пускают только парой. Найди напарника — кнопка над картой.</p>`;
  else{const pa=AL.my.pw+AL.mate.pw;b+=`<p class="ms-sub">${r.owner?"Держат: <b>"+escH(r.oname||"?")+"</b> + <b>"+escH(r.oname2||"?")+"</b>"+(r.shield?" · 🛡 щит "+tleft(r.shield-NOW()):"")+(r.def_n?" · гарнизон устал ×"+r.def_n:""):"Крепость пустует — её охраняет гарнизон. Победите — и она ваша (атака не тратится)"}</p>
    <div class="al-vs"><div>${AL.my.c?miniSlot(AL.my.c):""}<small>Ты ⚡${fmtN(AL.my.pw)}</small></div><b>+</b><div>${AL.mate.c?miniSlot(AL.mate.c):""}<small>${escH(AL.mate.name)} ⚡${fmtN(AL.mate.pw)}</small></div></div>
    <p class="ms-sub" style="text-align:center">Сила вашей пары: <b>⚡${fmtN(pa)}</b> — в бой идут лучшие карты каждого</p>
    <button type="button" class="ms-go" id="ms-go"${r.shield||our||!AL.mate.pw||!AL.my.pw?" disabled":""}>${!AL.my.pw||!AL.mate.pw?"У обоих нужна боевая карточка":our?"Ваш союз уже держит крепость":r.owner?"⚔️ Штурмовать вдвоём":"🏰 Взять крепость"}</button><p class="ms-note">${r.owner?"Тратит 1 твою атаку. ":""}Победа — крепость ваша, щит 3 ч, напарнику придёт сообщение.</p>`}
  sh.innerHTML='<div class="box nickbox mapsh alsh">'+b+'<button type="button" class="ghost" id="ms-x">Закрыть</button></div>';try{hydrate(sh)}catch(e){}$("ms-x").onclick=closeModal;
  const go=$("ms-go");if(go)go.onclick=async()=>{go.disabled=true;const res=await act("map_attack",{rid:i});if(!res){go.disabled=false;return}alFight(res,i)};
  const lv=$("ms-leave");if(lv)lv.onclick=async()=>{if(await act("map_leave",{rid:i})){closeModal();await mapLoad();mapDraw()}}}
async function alFight(r,i){const m=$("modal"),sh=$("msheet"),M=MAP_R[i];m.hidden=false;
  sh.innerHTML='<div class="box nickbox alfight"><small class="alf-k">⚔️ ШТУРМ КРЕПОСТИ</small><h3>'+M[1]+' '+M[0]+'</h3><div class="alf-v"><div class="alf-s"><b>Вы вдвоём</b><big>⚡'+fmtN(r.pa)+'</big></div><i>VS</i><div class="alf-s"><b>'+(r.opp.garrison?"Гарнизон":"Защитники")+'</b><big>⚡'+fmtN(r.pb)+'</big></div></div><div class="alf-r" id="alf-r"></div><div id="alf-res"></div></div>';
  const L=$("alf-r"),w=ms=>new Promise(z=>setTimeout(z,ms));try{sfx.rumble(2)}catch(e){}
  for(let k=0;k<3;k++){await w(800);const x=r.rounds[k],win=x[0]>x[1],d=document.createElement("p");d.className=win?"w":"l";d.innerHTML='Волна '+(k+1)+': <b>'+fmtN(x[0])+'</b> : <b>'+fmtN(x[1])+'</b> '+(win?"✅":"❌");L.appendChild(d);try{win?sfx.clash():hap("medium")}catch(e){}}
  await w(600);const R=$("alf-res");if(!R)return;R.innerHTML='<div class="alf-end '+(r.won?"w":"l")+'"><h3>'+(r.won?"🏰 КРЕПОСТЬ ВАША!":"💥 Штурм отбит")+'</h3><p>'+(r.won?"Щит на 3 ч · доход пополам · напарник уже знает":"Прокачайте карты и попробуйте снова")+'</p><button type="button" class="craftbtn" id="alf-ok">🗺 На карту</button></div>';
  try{if(r.won){sfx.fanfare();burst(4);hapN("success")}else{sfx.lose();hapN("error")}}catch(e){}$("alf-ok").onclick=async()=>{closeModal();await mapLoad();mapDraw()}}
{const q=new URLSearchParams(location.search).get("startapp")||(()=>{try{return tg&&tg.initDataUnsafe&&tg.initDataUnsafe.start_param||INITP.get("start_param")}catch(e){return ""}})();
  if(q&&/^al\d+$/.test(q)){const t=setInterval(async()=>{if(!S||!ONLINE)return;clearInterval(t);const r=await act("al_join",{uid:+q.slice(2)});if(r){AL=r;hapN("success");toast("🤝 Вы теперь союзники с "+(r.mate?r.mate.name:"другом")+"!");mapView="a";try{openMap()}catch(e){}}},600)}}
/* ===================== 🧭 «Что делать дальше?» — гид для новичков (ничего не скрываем, просто ведём по шагам) ===================== */
const GUIDE=[
 {k:"spin",ic:"🎴",n:"Открой 5 карточек",d:"Жми на большую карту на главном — вдруг легенда?",ok:()=>(S.nOp||0)>=5,go:()=>setTab("spin")},
 {k:"fight",ic:"⚔️",n:"Сыграй первый бой",d:"Карты сражаются по характеристикам — выбирай с умом",ok:()=>gFlag("fight"),go:()=>{gSet("fight");$("tab-fight").click()}},
 {k:"camp",ic:"🎯",n:"Потренируйся в лагере",d:"Удары по манекену дают золото для таверны",ok:()=>!!(S.camp&&S.camp.total>0),go:()=>{try{openCamp()}catch(e){}}},
 {k:"dragon",ic:"🐉",n:"Выведи своего дракона",d:"Он растёт, дерётся на арене и держит логова",ok:()=>!!S.dg,go:()=>setTab("dragon")},
 {k:"map",ic:"🗺",n:"Захвати регион на карте мира",d:"Поставь флаг — регион приносит монеты каждый час",ok:()=>gFlag("map"),go:()=>{gSet("map");try{openMap()}catch(e){}}},
 {k:"hof",ic:"🏛",n:"Поставь карты в Зал славы",d:"Дорогие карты сами приносят монеты",ok:()=>(S.hof||[]).length>0,go:()=>hofOpen()},
 {k:"luck",ic:"🍀",n:"Надень оберег удачи",d:"Час повышенных шансов на Голограмму и Золото",ok:()=>!!S.luckN||(S.luckU||0)>0,go:()=>luckOpen()}];
const gFlag=k=>{try{return localStorage.getItem("we-g-"+k)==="1"}catch(e){return false}},gSet=k=>{try{localStorage.setItem("we-g-"+k,"1")}catch(e){}};
function guideOpen(){const m=$("modal"),sh=$("msheet");m.hidden=false;const done=GUIDE.filter(g=>g.ok()).length,nx=GUIDE.find(g=>!g.ok());
  sh.innerHTML='<div class="box nickbox gdbox"><h3>🧭 Что делать дальше?</h3><div class="gd-bar"><i style="width:'+(done/GUIDE.length*100)+'%"></i><span>'+done+' / '+GUIDE.length+'</span></div>'+
   GUIDE.map(g=>{const ok=g.ok(),U=typeof unlLocked==="function"&&{fight:"fight",camp:"fight",dragon:"dragon",map:"map",ally:"map"}[g.k],lk=U&&unlLocked(U),UA=lk&&UNLOCKS.find(x=>x.k===U);return '<button type="button" class="gd-i'+(ok?" ok":lk?" lk":g===nx?" nx":"")+'" data-g="'+g.k+'"><i>'+(ok?"✅":lk?"🔒":g.ic)+'</i><span><b>'+g.n+'</b><small>'+(lk?"Откроется после "+UA.at+" карт · осталось "+(UA.at-(S.nOp||0)):g.d)+'</small></span>'+(ok?"":"<em>›</em>")+'</button>'}).join("")+
   (done>=GUIDE.length?'<p class="gd-end">🏆 Ты прошёл всё! Теперь ты настоящий воин эпох</p>':'')+'<button type="button" class="ghost" id="gd-x">Закрыть</button></div>';
  $("gd-x").onclick=closeModal;sh.querySelectorAll("[data-g]").forEach(b=>b.onclick=()=>{const g=GUIDE.find(x=>x.k===b.dataset.g);if(!g||g.ok())return;closeModal();menuClose&&menuClose();setTimeout(()=>g.go(),50)})}
function guideChip(){if(!S||!ONLINE)return;let c=$("gd-chip");const left=GUIDE.filter(g=>!g.ok()).length,hide=!left||gFlag("hide")||(S.nOp||0)>400;
  if(hide){if(c)c.remove();return}if(!c){c=document.createElement("button");c.type="button";c.id="gd-chip";c.className="gd-chip";c.onclick=guideOpen;document.body.appendChild(c)}
  const nx=GUIDE.find(g=>!g.ok());c.innerHTML='<i>🧭</i><span><b>Что дальше?</b><small>'+nx.ic+' '+nx.n+'</small></span><em>'+left+'</em>'}
setInterval(()=>{try{guideChip()}catch(e){}},2000);
document.addEventListener("click",e=>{if(e.target.closest("#tab-fight"))gSet("fight");if(e.target.closest("#tab-map"))gSet("map")},true);
if(new URLSearchParams(location.search).get("hof")){const t=setInterval(()=>{if(!S||!ONLINE)return;clearInterval(t);setTimeout(()=>{try{hofOpen()}catch(e){}},500)},500)}
/* ===================== 🎵 МУЗЫКА: своя (без авторских прав), своя тема у каждого раздела, плавный переход ===================== */
const MUS={el:null,cur:"",vol:.32,on:(()=>{try{return localStorage.getItem("we-mus")!=="0"}catch(e){return true}})(),ok:false,fade:0};
function musTrack(){const vis=id=>{const e=$(id);return !!(e&&!e.hidden)},m=$("mapscr");if(m&&!m.hidden)return typeof mapView==="undefined"?"map":mapView==="d"?"dragon":mapView==="a"?"ally":"map";
  if(document.querySelector(".rkm:not([hidden])")||vis("sec-duel")||vis("sec-conq")||vis("sec-epoch-rift"))return "battle";
  if(vis("sec-cas"))return "casino";if(vis("sec-dragon"))return "dragon";if(vis("sec-camp"))return "camp";return "main"}
function musPlay(k){if(!MUS.ok||!MUS.on||document.hidden||muted){if(MUS.el&&!MUS.el.paused){MUS.el.pause()}return}
  if(MUS.cur===k&&MUS.el&&!MUS.el.paused)return;const old=MUS.el,og=MUS.g;MUS.cur=k;const a=new Audio("assets/music/"+k+".mp3");a.loop=true;a.preload="auto";a.crossOrigin="anonymous";MUS.el=a;
  /* громкость через WebAudio: на iPhone у <audio> громкость не меняется */
  let g=null;try{if(!AC)AC=new (window.AudioContext||window.webkitAudioContext)();if(AC.state==="suspended")AC.resume();const src=AC.createMediaElementSource(a);g=AC.createGain();g.gain.value=0;src.connect(g);g.connect(AC.destination)}catch(e){g=null;a.volume=0}
  MUS.g=g;const setV=(G,el,v)=>{if(G)G.gain.value=v;else if(el)el.volume=v};
  a.play().catch(()=>{});const t0=Date.now();clearInterval(MUS.fade);MUS.fade=setInterval(()=>{const p=Math.min(1,(Date.now()-t0)/1500);setV(g,a,MUS.vol*p);if(old)setV(og,old,Math.max(0,MUS.vol*(1-p)));if(p>=1){clearInterval(MUS.fade);if(old){old.pause();old.src=""}}},60)}
function musTick(){try{musPlay(musTrack())}catch(e){}}
["pointerdown","touchend","click"].forEach(ev=>document.addEventListener(ev,()=>{if(!MUS.ok){MUS.ok=true;musTick()}},{passive:true}));
document.addEventListener("visibilitychange",()=>{if(document.hidden){if(MUS.el)MUS.el.pause()}else musTick()});
setInterval(musTick,1000);
/* 🔊 → 🎵выкл → 🔇: звук и музыка одной кнопкой */
$("snd").onclick=()=>{if(!muted&&MUS.on){MUS.on=false;toast("🎵 Музыка выключена, звуки остались")}else if(!muted&&!MUS.on){muted=true;toast("🔇 Звук выключен")}else{muted=false;MUS.on=true;toast("🔊 Звук и музыка включены");try{sfx.coin()}catch(e){}}
  try{localStorage.setItem("we-mus",MUS.on?"1":"0")}catch(e){}$("snd").setAttribute("aria-pressed",!muted);$("snd").textContent=muted?"🔇":MUS.on?"🔊":"🔈";if(!MUS.on||muted){if(MUS.el)MUS.el.pause()}else{MUS.cur="";musTick()}};
try{if(!MUS.on)$("snd").textContent="🔈"}catch(e){}

/* ===================== 👑 ИМПЕРИЯ ===================== */
const empNow=()=>{const p=(S&&S.emp)||0,r=empRank(p),R=EMP.R[r],N=EMP.R[r+1],L=empLvl(p),a=empLvP(L),b=empLvP(L+1);return {p,r,R,N,L,next:L<EMP.MAXL?b:0,pc:L<EMP.MAXL?Math.min(100,(p-a)/(b-a)*100):100}};
let empLvSeen=0;setInterval(()=>{try{if(!S||!S.emp)return;const L=empLvl(S.emp);if(empLvSeen&&L>empLvSeen&&!(newbieQuiet()&&!EMP.band.includes(L))){const E=empNow();toast("🎉 Империя: уровень "+L+"!"+(EMP.band.includes(L)?" Новый ранг — "+E.R.ic+" "+E.R.n+"!":""));try{burst(4);sfx.fanfare();hapN("success")}catch(e){}}empLvSeen=L}catch(e){}},1500);
function avaHTML(h,cls){return '<span class="ava '+(cls||"")+'">'+(h!=null&&HEROES[h]?portrait(h):'<i>👤</i>')+'</span>'}
function empBar(){if(!S||!ONLINE)return;const sp=$("sec-spin");if(!sp)return;let b=$("emp-bar");if(!b){b=document.createElement("button");b.type="button";b.id="emp-bar";b.className="emp-bar";b.onclick=()=>empOpen();const h=$("hype");if(h&&h.parentNode===sp)h.after(b);else sp.insertBefore(b,sp.firstChild)}
  const E=empNow(),trib=S.empD!==new Date(NOW()).toISOString().slice(0,10),sig=E.p+"|"+E.r+"|"+trib+"|"+S.ava;if(b.dataset.sig===sig)return;b.dataset.sig=sig;
  b.innerHTML='<span class="eb-av">'+avaHTML(S.ava,"md")+'<i class="eb-lv">'+E.L+'</i></span><span class="eb-t"><small class="eb-k">ТВОЯ ИМПЕРИЯ</small><b>'+E.R.ic+' '+E.R.n+' <span class="eb-l">· ур. '+E.L+'</span></b><small>⚔️ '+fmtN(E.p)+' мощи'+(E.next?' · до ур. '+(E.L+1)+': '+fmtN(E.next-E.p):' · максимум!')+'</small><i class="eb-bar"><u style="width:'+E.pc+'%"></u></i></span>'+(trib?'<em class="eb-tr">💰<br>Дань</em>':'<em>›</em>')}
setInterval(()=>{try{empBar()}catch(e){}},1500);
function empOpen(){const m=$("modal"),sh=$("msheet");m.hidden=false;const E=empNow(),C=S.cards||[],coll=hofColl(C),cardsP=C.reduce((a,c)=>a+cardPow(c),0),dgP=S.dg?(S.dg.lv||0)*EMP.dg:0,trib=S.empD!==new Date(NOW()).toISOString().slice(0,10);
  const perk=i=>['🗺 '+EMP.reg[i]+' рег.','🏛 +'+EMP.hof[i]+' в Зале','⚔️ +'+EMP.att[i]+' атак','💰 +'+Math.round(EMP.inc*i*100)+'% дохода','🎁 дань '+fmtN(EMP.trib[i])+'🪙'+(EMP.tribSp[i]?' +'+EMP.tribSp[i]+'🎴':'')].filter((x,k)=>k===0||k===4||(k===1&&EMP.hof[i])||(k===2&&EMP.att[i])||(k===3&&i)).join(' · ');
  sh.innerHTML='<div class="box nickbox empbox"><div class="emp-hd">'+avaHTML(S.ava,"lg")+'<div><small>ТВОЯ ИМПЕРИЯ · УРОВЕНЬ '+E.L+' из '+EMP.MAXL+'</small><h3>'+E.R.ic+' '+E.R.n+'</h3><b>⚔️ '+fmtN(E.p)+' мощи</b></div></div>'+
   '<div class="emp-pr"><i style="width:'+E.pc+'%"></i><span>'+(E.next?'до ур. '+(E.L+1)+' ещё '+fmtN(E.next-E.p)+(E.N?' · ранг «'+E.N.n+'» с ур. '+EMP.band[E.r+1]:''):'🌟 Максимальный уровень!')+'</span></div>'+
   '<button type="button" class="craftbtn emp-trib" id="emp-trib"'+(trib?'':' disabled')+'>'+(trib?'💰 Собрать дань: +'+fmtN(EMP.trib[E.r])+' 🪙'+(EMP.tribSp[E.r]?' и '+EMP.tribSp[E.r]+' 🎴':''):'Дань собрана — завтра снова')+'</button>'+
   '<div class="emp-src"><div><b>🎴 '+fmtN(cardsP)+'</b><small>армия: '+C.length+' карт</small></div><div><b>📚 '+fmtN(coll*EMP.coll)+'</b><small>коллекций: '+coll+'</small></div><div><b>🐉 '+fmtN(dgP)+'</b><small>дракон</small></div></div>'+
   '<p class="emp-how">💡 Мощь дают <b>все</b> карты: редкость × отделка × уровень × звёзды. Золотая — в 6 раз сильнее обычной, Ошибка — в 12, Алмаз — в 14. Прокачивай, закаляй ★, собирай коллекции и расти дракона.</p>'+
   '<div class="emp-rk">'+EMP.R.map((R,i)=>'<div class="'+(i===E.r?"on":i<E.r?"ok":"")+'"><i>'+R.ic+'</i><span><b>'+R.n+'</b><small>ур. '+EMP.band[i]+'–'+(EMP.band[i+1]?EMP.band[i+1]-1:EMP.MAXL)+(i?' · от ⚔️ '+fmtN(R.p):'')+' · '+perk(i)+'</small></span>'+(i<E.r?'✅':i===E.r?'<em>ТЫ</em>':'')+'</div>').join("")+'</div>'+
   '<button type="button" class="craftbtn emp-war" id="emp-war">⚔️ Война армий</button><div class="emp-b"><button type="button" class="ghost" id="emp-top">🏆 Топ Империй</button><button type="button" class="ghost" id="emp-ava">🖼 Аватар</button><button type="button" class="ghost" id="emp-th">🎨 Тема</button></div>'+
   '<button type="button" class="ghost" id="emp-x">Закрыть</button></div>';
  $("emp-x").onclick=closeModal;$("emp-top").onclick=()=>{closeModal();try{tpView="emp";setTab("top");renderTop(true)}catch(e){}};$("emp-ava").onclick=avaOpen;$("emp-war").onclick=()=>warOpen();$("emp-th").onclick=themeOpen;
  const t=$("emp-trib");if(t)t.onclick=async()=>{t.disabled=true;const r=await act("emp_trib");if(r){hapN("success");try{sfx.coin();burst(3)}catch(e){}toast("💰 Дань собрана: +"+fmtN(r.cash)+" 🪙"+(r.sp?" и "+r.sp+" 🎴":""));updCash&&updCash();empOpen()}else t.disabled=false}}
/* 🖼 аватар: любой воин из своей коллекции */
function avaOpen(){const m=$("modal"),sh=$("msheet");m.hidden=false;const hs=[...new Set((S.cards||[]).map(c=>c.h))].filter(h=>HEROES[h]).sort((a,b)=>HEROES[b][2]-HEROES[a][2]);
  sh.innerHTML='<div class="box nickbox avabox"><h3>🖼 Выбери аватар</h3><p class="cln">Любой воин из твоей коллекции. Его увидят в топе Империй и на твоей плашке.</p><div class="ava-g">'+hs.map(h=>'<button type="button" data-h="'+h+'" class="'+(S.ava===h?"on":"")+'" style="--hc:'+HT[HEROES[h][2]].c+'">'+avaHTML(h)+'<small>'+HEROES[h][0]+'</small></button>').join("")+'</div><button type="button" class="ghost" id="ava-x">Назад</button></div>';
  $("ava-x").onclick=empOpen;sh.querySelector(".ava-g").onclick=async e=>{const b=e.target.closest("[data-h]");if(!b)return;const r=await act("ava_set",{h:+b.dataset.h});if(r){hapN("success");toast("🖼 Аватар обновлён");empBar();empOpen()}}}
/* 🎨 темы */
function themeApply(){const k=(S&&S.theme)||"";document.documentElement.dataset.theme=k;const T=THEMES.find(t=>t.k===k)||THEMES[0];try{tg&&tg.setHeaderColor&&tg.setHeaderColor(T.c[1]);tg&&tg.setBackgroundColor&&tg.setBackgroundColor(T.c[1])}catch(e){}}
function themeOpen(){const m=$("modal"),sh=$("msheet");m.hidden=false;
  sh.innerHTML='<div class="box nickbox thbox"><h3>🎨 Тема игры</h3><p class="cln">Меняет цвет всей игры. Выбирай под настроение!</p><div class="th-g">'+THEMES.map(t=>'<button type="button" data-k="'+t.k+'" class="'+(((S.theme||"")===t.k)?"on":"")+'" style="background:radial-gradient(circle at 50% 30%,'+t.c[0]+','+t.c[1]+')"><b>'+t.n+'</b></button>').join("")+'</div><button type="button" class="ghost" id="th-x">Назад</button></div>';
  $("th-x").onclick=empOpen;sh.querySelector(".th-g").onclick=async e=>{const b=e.target.closest("[data-k]");if(!b)return;document.documentElement.dataset.theme=b.dataset.k;const r=await act("theme_set",{k:b.dataset.k});if(r){hapN("success");themeApply();themeOpen()}}}
setInterval(()=>{try{if(S&&document.documentElement.dataset.theme!==(S.theme||""))themeApply()}catch(e){}},1500);
{const _tr=topRow;topRow=function(it,i,kind){const d=_tr.apply(this,arguments);if(kind==="emp"){const r=empRank(it.score||0),sm=d.querySelector("small");if(sm)sm.textContent=EMP.R[r].ic+" "+EMP.R[r].n;if(it.ava!=null&&HEROES[it.ava]){const e=d.querySelector(".e");if(e)e.innerHTML=avaHTML(it.ava)}}return d}}
/* ===================== 🆕 БОЛЬШОЕ ОБНОВЛЕНИЕ: слайды «что нового» + подарок ===================== */
const UPD_SL=[
 {ic:"🆕",c:["#ffb02e","#7a2ad6"],t:"16 новых воинов",d:"Варяг, Хускарл, Эль Сид, Чингисхан, Саладин, Ричард I, Александр Невский — и 4 новых мифа: Кецалькоатль, Ра, Афина и Сусаноо. Альбом теперь считает всех!",b:"🗂 В альбом",go:()=>{closeModal();setTab("col")}},
 {ic:"🙃",c:["#ff2e63","#2a0d3a"],t:"Перевёрнутая печать",d:"Ошибка печати вверх ногами — самая редкая карточка игры. Всего 4 штуки на весь мир, выпадает в обычной прокрутке. Кто поймает первым?",b:"🎰 Крутить",go:()=>{closeModal();setTab("spin")}},
 {ic:"🔥",c:["#ff6a1a","#5a0d0d"],t:"Огонёк",d:"Заходи каждый день подряд — огонёк растёт и даёт бонусные прокрутки. На 30-й день — огненная рамка, на 100-й — титул. Пропустил день? Огонёк можно спасти.",b:"🎰 Крутить",go:()=>{closeModal();setTab("spin")}},
 {ic:"👥",c:["#3ddc84","#0d3a5a"],t:"Подписчики",d:"Подписывайся на сильных игроков и следи за их выпадениями. Собирай своих подписчиков — за 10, 50, 100 и 500 есть награды, а лучший за неделю получает звёзды.",b:"👍 Круто",go:()=>{updI++;updOpen()}},
 {ic:"🛡",c:["#5ad8ff","#1a2a7a"],t:"Битва кланов",d:"Каждые выходные кланы соревнуются за сундуки. Карты драконов теперь усиливают твоего дракона, а трофеи и победы видны в витрине.",b:"🛡 Мой клан",go:()=>{closeModal();try{openClan()}catch(e){}}}];
let updI=0;
function updOpen(){const m=$("modal"),sh=$("msheet");m.hidden=false;const got=S&&S.updG===BIGUPD.id,last=updI>=UPD_SL.length;
  const X=last?null:UPD_SL[updI];
  sh.innerHTML='<div class="box nickbox updbox" style="'+(X?'--a:'+X.c[0]+';--b:'+X.c[1]:'--a:#ffd23f;--b:#c42a8a')+'"><div class="upd-k">🆕 БОЛЬШОЕ ОБНОВЛЕНИЕ</div>'+
   (X?'<div class="upd-ic">'+X.ic+'</div><h3>'+X.t+'</h3><p>'+X.d+'</p><button type="button" class="ghost upd-try" id="upd-try">'+X.b+'</button>':
     '<div class="upd-ic">🎁</div><h3>Подарок за обновление</h3><p>Спасибо, что играешь в «Воинов Эпох»! Держи прокрутки — вдруг выпадет алмаз 💎</p>')+
   '<div class="upd-dots">'+UPD_SL.concat([0]).map((x,i)=>'<i class="'+(i===updI?"on":"")+'"></i>').join("")+'</div>'+
   (X?'<button type="button" class="craftbtn upd-next" id="upd-next">Дальше ›</button>':'<button type="button" class="craftbtn upd-next" id="upd-gift"'+(got?" disabled":"")+'>'+(got?"✅ Подарок получен":"🎁 Забрать "+BIGUPD.sp+" прокруток")+'</button>')+
   '<button type="button" class="ghost upd-x" id="upd-x">'+(X?"Пропустить":"Закрыть")+'</button></div>';
  $("upd-x").onclick=()=>{try{localStorage.setItem("we-upd",BIGUPD.id)}catch(e){}closeModal()};
  const n=$("upd-next");if(n&&X)n.onclick=()=>{updI++;hap("light");updOpen()};const t=$("upd-try");if(t)t.onclick=()=>{try{localStorage.setItem("we-upd",BIGUPD.id)}catch(e){}X.go()};
  const g=$("upd-gift");if(g&&!got)g.onclick=async()=>{g.disabled=true;const r=await act("upd_gift");if(r){try{localStorage.setItem("we-upd",BIGUPD.id)}catch(e){}hapN("success");try{sfx.fanfare();burst(5)}catch(e){}toast("🎁 +"+r.sp+" прокруток — удачи!");updCash&&updCash();setTimeout(()=>{closeModal();try{renderAll()}catch(e){}},900)}else g.disabled=false}}
/* показать один раз после загрузки */
{const t=setInterval(()=>{clearInterval(t);return;let seen="";try{seen=localStorage.getItem("we-upd")}catch(e){}if(seen===BIGUPD.id||S.updG===BIGUPD.id||(S.created&&S.created>=Date.UTC(2026,10,16,2,0))){clearInterval(t);return}if(!$("modal").hidden)return;clearInterval(t);updI=0;updOpen()},1200)}

if(new URLSearchParams(location.search).get("upd")){const t=setInterval(()=>{if(!S||!ONLINE||$("boot"))return;clearInterval(t);setTimeout(()=>{updI=0;updOpen()},400)},500)}

/* ===================== ⚔️ ВОЙНА АРМИЙ ===================== */
let WR=null;
const armyRow=A=>'<div class="wr-army">'+[0,1,2,3,4].map(i=>A&&A[i]?'<span>'+miniSlot(A[i].c)+'<small>⚔️'+fmtN(A[i].p)+'</small></span>':'<span class="no">—</span>').join("")+'</div>';
async function warOpen(){const m=$("modal"),sh=$("msheet");m.hidden=false;if(!WR)sh.innerHTML='<div class="box nickbox warbox"><h3>⚔️ Война армий</h3><p class="cln">Ищем Империи для битвы…</p></div>';
  const r=await act("war_get");if(!r){if(!WR)closeModal();return}WR=r;warDraw()}
function warDraw(){const m=$("modal"),sh=$("msheet");m.hidden=false;const r=WR,M=r.me,ap=M.ap||0,ER=x=>{const k=empRank(x.emp||0);return EMP.R[k].ic+" "+EMP.R[k].n+" · ур. "+empLvl(x.emp||0)};
  sh.innerHTML='<div class="box nickbox warbox"><div class="wr-hd"><div><small>ВОЙНА АРМИЙ</small><h3>⚔️ '+fmtN(M.glory)+' славы</h3></div><div class="wr-left"><b>'+r.left+'</b><small>битв сегодня</small></div></div>'+
   '<p class="cln">Твои <b>5 сильнейших воинов</b> бьются против 5 сильнейших воинов другой Империи. 3 победы из 5 — армия разбита! Сильнее соперник — больше славы.</p>'+
   '<div class="wr-me"><b>🛡 Твоя армия · ⚔️ '+fmtN(ap)+'</b>'+armyRow(M.army)+'</div>'+
   (r.opp.length?r.opp.map(o=>{const d=o.ap/Math.max(1,ap),c=d<.8?"easy":d<1.15?"mid":"hard";return '<div class="wr-op '+c+'"><div class="wr-oh">'+avaHTML(o.ava,"sm")+'<span><b>'+fnEsc(o.name)+'</b><small>'+ER(o)+' · ⚔️ '+fmtN(o.glory)+' славы</small></span><em>'+(c==="easy"?"слабее":c==="mid"?"равный":"сильнее")+'<br>⚔️ '+fmtN(o.ap)+'</em></div>'+armyRow(o.army)+'<button type="button" class="craftbtn wr-go" data-u="'+o.uid+'"'+(r.left>0?"":" disabled")+'>⚔️ В атаку!</button></div>'}).join(""):'<p class="cln">Пока нет подходящих Империй — загляни позже.</p>')+
   '<button type="button" class="ghost" id="wr-re">🔄 Другие соперники</button>'+
   (r.log.length?'<div class="wr-log"><b>📜 Летопись битв</b>'+r.log.map(l=>'<div class="'+(l.win?"w":"l")+'">'+(l.att?"⚔️ Ты напал на ":"🛡 На тебя напал ")+fnEsc(l.name||"Игрок")+' — '+(l.win?"победа":"поражение")+(l.att?' <i>'+(l.gl>0?"+":"")+l.gl+'</i>':'')+'<small>'+ago(l.t)+'</small></div>').join("")+'</div>':'')+
   '<button type="button" class="ghost" id="wr-x">Закрыть</button></div>';
  try{hydrate(sh)}catch(e){}$("wr-x").onclick=closeModal;$("wr-re").onclick=()=>{WR=null;warOpen()};
  sh.querySelectorAll(".wr-go").forEach(b=>b.onclick=async()=>{b.disabled=true;const t0=b.textContent;b.textContent="⏳ Готовим армию…";
    let res=null,err="";try{const r=await fetch(API_URL.replace(/\/$/,"")+"/api",{method:"POST",headers:{"Content-Type":"application/json","X-Init-Data":INIT||"","X-Dev-User":DEV_USER||""},body:JSON.stringify({a:"war_attack",p:{uid:+b.dataset.u}})});const j=await r.json();if(j.ok){res=j.res;if(j.S){S=j.S;try{renderAll()}catch(e){}}}else err=j.err||("Ошибка сервера "+r.status)}catch(e){err="Нет связи с сервером"}
    if(!res){b.disabled=false;b.textContent=t0;let n=b.parentNode.querySelector(".wr-err");if(!n){n=document.createElement("p");n.className="wr-err";b.after(n)}n.textContent="⚠️ "+err;hapN("error");return}warFight(res)})}
async function warFight(r){const sh=$("msheet"),w=ms=>new Promise(z=>setTimeout(z,ms));
  sh.innerHTML='<div class="box nickbox warbox wfight"><small class="wf-k">⚔️ БИТВА ИМПЕРИЙ</small><h3>Ты vs '+fnEsc(r.opp.name)+'</h3><div class="wf-score"><b id="wf-a">0</b> : <b id="wf-b">0</b></div><div id="wf-d"></div><div id="wf-res"></div></div>';
  const D=$("wf-d");let a=0,b=0;try{sfx.rumble(2)}catch(e){}
  for(let i=0;i<r.duels.length;i++){await w(750);const x=r.duels[i],row=document.createElement("div");row.className="wf-row "+(x.win?"w":"l");
    row.innerHTML='<span>'+(x.a?miniSlot(x.a):'<i>—</i>')+'</span><em><b>'+fmtN(x.ap)+'</b><small>'+(x.win?"✅":"❌")+'</small><b>'+fmtN(x.bp)+'</b></em><span>'+(x.b?miniSlot(x.b):'<i>—</i>')+'</span>';D.appendChild(row);try{hydrate(row)}catch(e){}
    if(x.win)a++;else b++;$("wf-a").textContent=a;$("wf-b").textContent=b;try{x.win?sfx.clash():hap("medium")}catch(e){}}
  await w(700);const R=$("wf-res");if(!R)return;R.innerHTML='<div class="wf-end '+(r.win?"w":"l")+'"><h3>'+(r.win?"🏆 ПОБЕДА!":"💥 Армия отступила")+'</h3><p>'+(r.win?"+"+r.gl+" славы"+(r.cash?" · +"+fmtN(r.cash)+" 🪙":""):r.gl+" славы · усиль армию и вернись")+'</p><p class="wf-l">Битв сегодня осталось: '+r.left+'</p><button type="button" class="craftbtn" id="wf-ok">⚔️ К войне</button></div>';
  try{if(r.win){sfx.fanfare();burst(4);hapN("success")}else{sfx.lose();hapN("error")}}catch(e){}$("wf-ok").onclick=()=>{WR=null;warOpen()}}
if(new URLSearchParams(location.search).get("war")){const t=setInterval(()=>{if(!S||!ONLINE||$("boot"))return;clearInterval(t);setTimeout(()=>warOpen(),500)},500)}
/* ===================== 🎟 БИЛЕТНАЯ ГОНКА ===================== */
const profileContestStart=Date.UTC(2026,10,30,6),profileContestEnd=Date.UTC(2026,11,2,19);
const profileContestVisible=()=>Date.now()>=profileContestStart-3*3600e3&&Date.now()<profileContestEnd+2*864e5;
let profileContestCount=null;
function profileContestCountText(){return profileContestCount===null?"Счётчик загружается…":"Участников: "+fmtN(profileContestCount)}
function profileContestUpdateCount(t){
  if(!t||typeof t.participants!=="number")return;
  profileContestCount=t.participants;
  document.querySelectorAll("[data-profile-contest-count]").forEach(el=>{el.textContent=profileContestCountText()});
}
async function profileContestOpen(action="get",payload={}){
  if(!ONLINE){toast("Открой игру через Telegram");return}
  const t=await act("profile_contest_"+action,payload,15000);if(!t)return;
  profileContestUpdateCount(t);
  const pre=t.now<t.start,ended=t.now>=t.end;
  const m=$("modal"),sh=$("msheet");m.hidden=false;
  const step=(n,title,body)=>'<div class="pc-step"><i>'+n+'</i><div><b>'+title+'</b>'+(body?'<small>'+body+'</small>':'')+'</div></div>';
  sh.innerHTML='<div class="box nickbox tkbox profile-contest-box"><small class="tk-k">30.11 09:00 — 02.12 22:00 · МСК</small><h3>🎨 Конкурс аватарок</h3>'+
    '<div class="tk-pr">'+t.prizes.map(([stars,cash],i)=>'<div><small>'+(i+1)+' место</small><b>'+stars+' ⭐</b>'+(cash?'<b>'+fmtN(cash)+' 🪙</b>':'')+'</div>').join("")+'</div>'+
    step(1,"Сделай аватарку","Впиши ник, выбери героя — бот пришлёт картинку в чат")+
    '<button type="button" class="craftbtn pc-gen" id="pc-gen">🎨 Сгенерировать аватарку</button>'+
    step(2,"Поставь её на аватарку Telegram","Настройки → Изменить профиль → Выбрать фото")+
    step(3,"Добавь @VoinyEpohBot в имя или «О себе»","")+
    '<div class="profile-contest-example"><div><small>Имя</small><b>Алексей @VoinyEpohBot</b></div><span>или</span><div><small>О себе</small><b>Играю в @VoinyEpohBot ⚔️</b></div></div>'+
    '<a class="mini2 profile-contest-settings" href="tg://settings">Открыть профиль Telegram ↗</a>'+
    step(4,"Нажми «Проверить профиль»","Бот сам проверит имя и описание")+
    (t.status?'<p class="pc-ok"><b>✅ Профиль подтверждён — ты участвуешь!</b><br><small>Не меняй аватарку и отметку до розыгрыша.</small></p>':pre?'<p>Приём заявок начнётся 30 ноября в 9:00 МСК. Аватарку можно сделать уже сейчас.</p>':ended?'<p>Приём заявок завершён.</p>':'<button type="button" class="craftbtn" id="profile-contest-join">✅ Проверить профиль</button>')+
    '<p><b data-profile-contest-count>'+profileContestCountText()+'</b></p>'+
    '<p class="cln">Одна заявка на аккаунт. Победителей выберем случайно среди подтверждённых заявок, перед выдачей проверим аватарку и отметку. Звёзды зачисляются на игровой баланс.</p>'+
    (t.winners?'<h4>Победители</h4>'+(t.winners.map((w,i)=>'<p>'+(i+1)+'. '+fnEsc(w.name)+' · '+w.stars+' ⭐</p>').join("")||'<p>Нет подтверждённых заявок.</p>'):'')+
    (t.admin&&ended&&!t.winners?(t.pending&&t.pending.length?'<h4>Кандидаты (аватарки — в чате бота)</h4>'+t.pending.map((w,i)=>'<p>'+(i+1)+'. '+fnEsc(w.name)+' <button type="button" class="mini2" data-pc-reroll="'+(i+1)+'">Перевыбрать</button></p>').join("")+'<button type="button" class="craftbtn" id="profile-contest-award">Выдать призы</button>':'<button type="button" class="craftbtn" id="profile-contest-draw">Выбрать победителей</button>'):'')+
    '<button type="button" class="ghost" id="profile-contest-close">Закрыть</button></div>';
  $("profile-contest-close").onclick=closeModal;
  $("pc-gen").onclick=()=>{if(typeof avaGenOpen==="function")avaGenOpen()};
  const run=(button,a,p)=>{button.disabled=true;profileContestOpen(a,p).finally(()=>{button.disabled=false})};
  const join=$("profile-contest-join");if(join)join.onclick=()=>run(join,"join",{});
  const draw=$("profile-contest-draw");if(draw)draw.onclick=()=>{if(confirm("Выбрать 3 кандидатов? Их аватарки придут тебе в чат бота."))run(draw,"draw",{})};
  const award=$("profile-contest-award");if(award)award.onclick=()=>{if(confirm("Выдать призы этим трём игрокам?"))run(award,"award",{})};
  sh.querySelectorAll("[data-pc-reroll]").forEach(b=>b.onclick=()=>{if(confirm("Перевыбрать "+b.dataset.pcReroll+" место?"))run(b,"reroll",{place:+b.dataset.pcReroll})});
}
{const q=new URLSearchParams(location.search).get("startapp")||(()=>{try{return tg&&tg.initDataUnsafe&&tg.initDataUnsafe.start_param||INITP.get("start_param")}catch(e){return ""}})();
 if((q==="profilecontest"||new URLSearchParams(location.search).has("profilecontest"))&&profileContestVisible()){
  const timer=setInterval(()=>{if(!S||!ONLINE||$("boot"))return;clearInterval(timer);profileContestOpen()},500);
}}

/* 📲 иконка игры на главном экране телефона (Telegram 8.0+) */
function homeAdd(){try{if(tg&&tg.isVersionAtLeast&&tg.isVersionAtLeast("8.0")&&tg.addToHomeScreen){tg.addToHomeScreen();return}}catch(e){}
  toast("Обнови Telegram до последней версии — тогда можно будет добавить иконку игры на экран")}
try{if(tg&&tg.onEvent){tg.onEvent("homeScreenAdded",()=>{toast("📲 Иконка «Воинов Эпох» на экране! Теперь игра открывается одним нажатием");try{localStorage.setItem("we-home","1")}catch(e){}});
  tg.onEvent("homeScreenChecked",e=>{try{if(e&&e.status==="added")localStorage.setItem("we-home","1")}catch(x){}})}}catch(e){}
/* один раз мягко предложить игрокам, которые играют уже пару дней */
setTimeout(()=>{return;try{if(!tg||!tg.isVersionAtLeast||!tg.isVersionAtLeast("8.0")||!tg.checkHomeScreenStatus)return;if(localStorage.getItem("we-home")||localStorage.getItem("we-home-ask"))return;if(!S||(S.nOp||0)<30)return;
  tg.checkHomeScreenStatus(st=>{if(st!=="missed")return;localStorage.setItem("we-home-ask","1");const m=$("modal"),sh=$("msheet");if(!m.hidden)return;m.hidden=false;
    sh.innerHTML='<div class="box nickbox" style="text-align:center"><div style="font-size:64px">📲</div><h3>Игра — одним нажатием</h3><p class="cln">Добавь иконку «Воинов Эпох» на экран телефона — и открывай игру сразу, без поиска бота.</p><button type="button" class="craftbtn" id="hm-ok">📲 Добавить на экран</button><button type="button" class="ghost" id="hm-x">Не сейчас</button></div>';
    $("hm-x").onclick=closeModal;$("hm-ok").onclick=()=>{closeModal();homeAdd()}})}catch(e){}},25000);

/* ⭐ «Сундук в эфире» — экран для захвата в стрим: код на звёзды, кто первый ввёл — забрал */
const SD={code:null,stars:0,st:"idle",win:null,bank:null,poll:0,hide:0,auto:0,next:0,tk:0};
const SD_CH=(open)=>`<svg viewBox="0 -40 200 210" class="sd-chest${open?" op":""}"><circle cx="100" cy="70" r="${open?115:0}" fill="#ffd23f" opacity=".35"/><rect x="14" y="70" width="172" height="90" rx="10" fill="#d9820b" stroke="#1a0a20" stroke-width="7"/><path d="M14 104 H186" stroke="#7a3a08" stroke-width="7"/><rect x="80" y="86" width="40" height="40" rx="8" fill="#fff3a0" stroke="#1a0a20" stroke-width="6"/><g class="sd-lid"><path d="M14 70 Q14 14 100 14 Q186 14 186 70Z" fill="#ffb21f" stroke="#1a0a20" stroke-width="7"/><path d="M60 22 V70 M140 22 V70" stroke="#7a3a08" stroke-width="7"/></g></svg>`;
function sdOpen(){if(!S||!S.admin)return;let o=$("sdscr");if(!o){o=document.createElement("div");o.id="sdscr";o.className="sdscr";document.body.appendChild(o)}o.hidden=false;sdDraw();act("live_sd_bank",{}).then(b=>{if(b){SD.bank=b;sdDraw()}})}
function sdDraw(){const o=$("sdscr");if(!o)return;const B=SD.bank,left=B?B.lim-B.used:null;
  o.innerHTML=`<div class="sd-h">🎁 СУНДУК В ЭФИРЕ</div><div class="sd-bank">${B?`В банке: <b>${left} ⭐</b>`:""}</div>
  <div class="sd-how">Забирай звёзды: Telegram → <b>@VoinyEpohBot</b> → Ещё → Промокод → введи код <b>первым!</b></div>
  ${SD.auto?`<div class="sd-tmr top">🎁 Следующий сундук через <b id="sd-cd">${sdCd()}</b></div>`:""}
  <div class="sd-stage">${SD.st==="open"||SD.st==="won"?`<div class="sd-prize">${SD.stars} ⭐</div>`:""}${SD_CH(SD.st==="open"||SD.st==="won")}</div>
  ${SD.st==="open"||SD.st==="won"?`<div class="sd-code${SD.st==="won"?" got":""}">${SD.code.slice(0,3)} ${SD.code.slice(3)}</div>`:SD.st==="idle"?`<div class="sd-wait">Скоро откроем сундук… 👀</div>`:`<div class="sd-wait">Открываю…</div>`}
  ${SD.st==="won"?`<div class="sd-win">🏆 Забрал: <span id="sd-wn"></span></div>`:SD.st==="open"?`<div class="sd-wait sm">⏳ Кто первый?</div>`:""}
  <div class="sd-ctl"${SD.hide?" hidden":""}><div class="sd-row"><button type="button" class="sd-big" id="sd-open">🎁 ОТКРЫТЬ</button><select id="sd-au">${[0,1,2,3,5].map(m=>`<option value="${m}"${SD.auto===m?" selected":""}>${m?"⏱ каждые "+m+" мин":"⏱ авто выкл"}</option>`).join("")}</select><button type="button" id="sd-more">${SD.more?"▾":"⚙️"}</button></div>
   <div class="sd-more"${SD.more?"":" hidden"}><div class="sd-row">${[5,10,25,50,100].map(n=>`<button type="button" data-sd="${n}">${n} ⭐</button>`).join("")}<button type="button" data-sd="0">🎲</button></div>
   <div class="sd-row"><input id="sd-lim" type="number" min="0" placeholder="Лимит банка" value="${B?B.lim:""}"><button type="button" id="sd-sv">💾 Лимит</button><button type="button" id="sd-rs">↺ Обнулить</button><button type="button" id="sd-x">✕</button></div></div></div>
  <button type="button" class="sd-eye" id="sd-eye">${SD.hide?"⚙️":"🙈"}</button>`;
  const wn=$("sd-wn");if(wn)wn.textContent=SD.win||"";
  o.querySelectorAll("[data-sd]").forEach(b=>b.onclick=()=>sdNew(+b.dataset.sd));$("sd-open").onclick=()=>sdNew(0);
  $("sd-au").onchange=e=>{SD.auto=+e.target.value;clearInterval(SD.tk);if(SD.auto){SD.next=Date.now()+SD.auto*6e4;SD.tk=setInterval(sdTick,500)}sdDraw()};$("sd-more").onclick=()=>{SD.more=!SD.more;sdDraw()};
  $("sd-x").onclick=()=>{clearInterval(SD.poll);clearInterval(SD.tk);SD.auto=0;o.hidden=true};$("sd-eye").onclick=()=>{SD.hide=!SD.hide;sdDraw()};
  $("sd-sv").onclick=async()=>{const b=await act("live_sd_bank",{lim:+$("sd-lim").value||0});if(b){SD.bank=b;toast("Лимит: "+b.lim+" ⭐");sdDraw()}};
  $("sd-rs").onclick=async()=>{const b=await act("live_sd_bank",{reset:1});if(b){SD.bank=b;toast("Банк обнулён");sdDraw()}}}
function sdCd(){const s=Math.max(0,Math.ceil((SD.next-Date.now())/1e3));return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")}
function sdTick(){if(!SD.auto)return;const e=$("sd-cd");if(e)e.textContent=sdCd();if(Date.now()>=SD.next&&SD.st!=="opening"){SD.next=Date.now()+SD.auto*6e4;sdNew(0)}}
async function sdNew(n){if(SD.st==="opening")return;if(SD.auto)SD.next=Date.now()+SD.auto*6e4;const r=await act("live_sd_new",{stars:n});if(!r)return;clearInterval(SD.poll);SD.code=r.code;SD.stars=r.stars;SD.bank=r.bank;SD.win=null;SD.st="opening";sdDraw();
  const o=$("sdscr");o.classList.add("shake");try{sfx.spin&&sfx.spin()}catch(e){}
  setTimeout(()=>{o.classList.remove("shake");SD.st="open";sdDraw();try{sfx.fanfare()}catch(e){}try{burst(2)}catch(e){}},1800);
  SD.poll=setInterval(async()=>{if(SD.st!=="open")return;const g=await act("live_sd_get",{code:SD.code});if(g&&g.by_uid){SD.win=g.name||"игрок";SD.st="won";clearInterval(SD.poll);sdDraw();try{sfx.fanfare()}catch(e){}try{burst(5)}catch(e){}}else if(g&&g.gone){clearInterval(SD.poll);SD.st="idle";sdDraw()}},2000)}

/* ссылка ?startapp=promo — сразу окно промокода (викторины в канале) */
{const q=new URLSearchParams(location.search).get("startapp")||(()=>{try{return tg&&tg.initDataUnsafe&&tg.initDataUnsafe.start_param||INITP.get("start_param")}catch(e){return ""}})();if(q==="promo"){const t=setInterval(()=>{if(!S||$("boot"))return;clearInterval(t);setTimeout(promoOpen,1200)},400)}}
