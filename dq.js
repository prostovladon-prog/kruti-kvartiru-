/* 🎯 «Испытания дня» (07.12 — 15 заданий, 08.12 — 25): награда за каждое + Королевский сундук за все */
(function(){
let D=null,last=0,busy=false;
const esc=s=>typeof escH==="function"?escH(s):String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const left=ms=>{ms=Math.max(0,ms);const h=Math.floor(ms/36e5),m=Math.floor(ms%36e5/6e4);return h?h+" ч "+m+" мин":m+" мин"};
async function load(force){if(typeof ONLINE!=="undefined"&&!ONLINE)return null;if(!force&&D&&Date.now()-last<45e3)return D;
  const _t=toast;toast=()=>{};let r=null;try{r=await act("dt7_get")}finally{toast=_t}if(r){D=r;last=Date.now()}return D}
const done=()=>D&&D.tasks?D.tasks.filter(t=>t.got).length:0;
const ready=()=>D&&D.tasks?D.tasks.filter(t=>!t.got&&t.n>=t.need).length+(D.milestones||[]).filter(m=>!m.got&&done()>=m.need).length+(!D.finGot&&done()>=D.fin?1:0):0;
function go(k){closeModal();try{
  if(k==="invite")return sendLink("Залетай в «Воины Эпох» — крути карточки воинов, собирай легенды и сражайся! По моей ссылке тебе бонус 🎁",linkFor("r_"+S.uid));if(k==="b3")return window.b3Open&&b3Open();if(k==="inv")return window.invOpen&&invOpen();if(k==="chat")return openChat();
  if(k==="knight"){const b=$("tab-dragon");if(b)b.click();return}
  if(k==="dun")return window.dunOpen&&dunOpen();if(k==="xpd")return window.xpdOpen&&xpdOpen();if(k==="craft")return goSub("craft");if(k==="col")return setTab("col");
  return menuGo(k)}catch(e){}}
function view(){const d=D;if(!d||!d.tasks)return;const sh=$("msheet"),n=done();
  const rows=d.tasks.map(t=>{const pc=Math.round(100*t.n/t.need),ok=t.n>=t.need;
    return '<div class="dq-t'+(t.got?" got":ok?" ok":"")+'"><i>'+t.ic+'</i><span><b>'+esc(t.t)+'</b><small>'+(t.got?"✅ забрано":t.n+" / "+t.need)+' · '+esc(t.rw)+'</small>'+(t.got?'':'<u><s style="width:'+pc+'%"></s></u>')+'</span>'+
      (t.got?'':ok?'<button type="button" class="buy sm" data-dqc="'+t.k+'">Забрать</button>':(d.on&&t.go?'<button type="button" class="buy sm alt" data-dqg="'+t.go+'">Вперёд</button>':''))+'</div>'}).join("");
  const fin=d.finGot?'<div class="dq-fin got">👑 '+esc(d.finCh)+' забран — он в «Призах»!</div>':
    n>=d.fin?'<button type="button" class="craftbtn" data-dqc="fin">👑 Забрать '+esc(d.finCh)+'</button>':'<div class="dq-fin">👑 '+(d.fin<d.tasks.length?'Любые '+d.fin+' из '+d.tasks.length:'Все '+d.fin+' заданий')+' → '+esc(d.finCh)+'<br><small>забрано '+n+' из '+d.fin+'</small><u><s style="width:'+Math.round(100*n/d.fin)+'%"></s></u></div>';
  const route=d.milestones?.length?'<div class="dq-fin"><b>🧭 Маршрут дня</b><br><small>Забрано наград за задания: '+n+'</small>'+d.milestones.map(m=>'<div style="margin-top:8px">'+(m.got?'✅ ':n>=m.need?'<button type="button" class="buy sm" data-dqc="'+m.k+'">Забрать</button> ':'🔒 ')+m.need+' заданий · +'+m.sp+' прокруток</div>').join('')+'</div>':'';
  sh.innerHTML='<div class="box dq-box"><h3>🎯 Испытания дня</h3><p class="cln">'+(d.on?"⏳ До полуночи: <b>"+left(d.end-Date.now())+"</b>":"Испытания закончились")+'</p>'+route+fin+rows+
    '<p class="cln">Прогресс обновляется сам. Обычные бои засчитываются любые, кроме боёв на карту. Друг засчитывается, когда сделает 15 прокруток.</p><button type="button" class="ghost" id="dq-x">Закрыть</button></div>';
  $("dq-x").onclick=closeModal;
  sh.querySelectorAll("[data-dqg]").forEach(b=>b.onclick=()=>go(b.dataset.dqg));
  sh.querySelectorAll("[data-dqc]").forEach(b=>b.onclick=async()=>{b.disabled=true;const k=b.dataset.dqc;const r=await act("dt7_claim",{k});if(!r){b.disabled=false;return}D=r;last=Date.now();
    try{sfx.coin();hapN("success");burst&&burst(k==="fin"?6:2)}catch(e){}toast(k==="fin"?"👑 Королевский сундук — в «Призах»!":"Награда получена!");try{renderAll()}catch(e){}view();bar()})}
async function dqOpen(){if(typeof ONLINE!=="undefined"&&!ONLINE){toast("Открой игру через Telegram");return}if(busy)return;busy=true;
  try{if(!await load(true))return}finally{busy=false}if(!D.tasks){toast("Испытания дня ещё не начались");return}$("modal").hidden=false;view()}
window.dqOpen=dqOpen;
function bar(){const sp=$("sec-spin");if(!sp||typeof S==="undefined"||!S)return;let b=$("dq-slide");
  if(!D||!D.tasks||!D.on){if(b)b.remove();return}
  try{if(typeof EVENT_BARS!=="undefined"&&!EVENT_BARS.includes("dq-slide"))EVENT_BARS.unshift("dq-slide")}catch(e){}
  if(!b){b=document.createElement("button");b.type="button";b.id="dq-slide";b.className="lot-bar dq-bar";b.onclick=()=>dqOpen();sp.insertBefore(b,sp.firstChild);if(typeof evCar==="function")evCar()}
  const r=ready(),t='<i aria-hidden="true">🎯</i><span><b>Испытания дня</b><small>'+(r?"🎁 можно забрать: "+r:"выполнено "+done()+" из "+D.fin+" → Королевский сундук")+'</small></span><em aria-hidden="true">›</em>';
  if(b.innerHTML!==t)b.innerHTML=t}
if(typeof nowItems==="function"){const _ni=nowItems;nowItems=function(){const L=_ni.apply(this,arguments);try{if(D&&D.tasks&&D.on&&!D.finGot){const r=ready();
  L.unshift({k:"dq",ic:"🎯",t:"Испытания дня",s:r?"можно забрать: "+r:"сделано "+done()+" из "+D.fin,c:"#c4400a,#7a1a8a",hot:!!r,em:r?r:""})}}catch(e){}return L}}
document.addEventListener("click",e=>{const el=e.target.closest&&e.target.closest('[data-nk="dq"]');if(el){e.preventDefault();e.stopPropagation();dqOpen()}},true);
let impressions=null,imprintLoading=false,imprintFetched=0,imprintTab="tasks";
const imprintNumber=n=>Number(n).toLocaleString("ru-RU");
function previewImprint(card){
  const c={h:card.h,f:4,no:1,sn:card.serial,v:card.cap,stats:card.stats,
    hue:HEROES[card.h][4].hue,stars:STAR_MAX,xp:25*LMAX**2,wins:0};
  const sheet=$("msheet");
  sheet.innerHTML='<div class="box imprint-box"><p class="cln">Вид карты при полной прокачке</p><div id="imprint-card-preview"></div><button type="button" class="ghost" id="imprint-preview-back">Назад</button></div>';
  const preview=document.createElement("div");
  preview.className="cardview imprint-card";
  const face=document.createElement("div");
  face.innerHTML=FACE_TPL;
  preview.append(face);
  $("imprint-card-preview").append(preview);
  fillFace(face,c);
  $("imprint-preview-back").onclick=renderImprints;
}
function imprintBar(){
  const spin=$("sec-spin");
  if(!spin)return;
  let btn=$("imprint-slide");
  if(!impressions?.on){btn?.remove();return}
  if(!btn){
    btn=document.createElement("button");btn.id="imprint-slide";btn.type="button";btn.className="lot-bar dq-bar";
    btn.onclick=openImprints;
    if(typeof EVENT_BARS!=="undefined"&&!EVENT_BARS.includes(btn.id))EVENT_BARS.push(btn.id);
    spin.prepend(btn);
    if(typeof evCar==="function")evCar();
  }
  const label=impressions.closed?"Итоги · 10 победителей":"Осталось карт: "+impressions.left+" из 10";
  const html='<i aria-hidden="true">🔏</i><span><b>Десять оттисков</b><small>'+label+'</small></span><em aria-hidden="true">›</em>';
  if(btn.innerHTML!==html)btn.innerHTML=html;
}
async function loadImprints(force){
  if(!ONLINE||imprintLoading||(!force&&Date.now()-imprintFetched<60000))return;
  imprintLoading=true;
  try{
    const r=await act("imprint_get");
    if(r){impressions=r;imprintFetched=Date.now();imprintBar()}
  }finally{imprintLoading=false}
}
async function openImprints(){
  await loadImprints(true);
  if(!impressions?.on){toast("Серия ещё не открылась");return}
  imprintTab=impressions.closed?"winners":"tasks";
  $("modal").hidden=false;
  renderImprints();
}
function renderImprints(){
  const d=impressions,sheet=$("msheet"),complete=d.tasks.filter(t=>t.n>=t.need).length;
  const taskRows=d.tasks.map(t=>{
    const done=t.n>=t.need;
    const check=t.key==="mention"&&!d.closed&&!done?'<button type="button" class="mini2" id="imprint-profile-check">Проверить</button>':"";
    const profileTimer=check&&d.profileCheckAt?'<small>Повторная проверка после '+esc(new Date(d.profileCheckAt).toLocaleString("ru-RU",{timeZone:"Europe/Minsk",day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}))+' по Минску</small>':"";
    const step=!d.closed&&!done&&t.go?'<button type="button" class="mini2" data-imprint-go="'+t.go+'">Перейти</button>':"";
    return '<div class="dq-t'+(done?" got":"")+'"><span><b>'+esc(t.title)+'</b><small>'+imprintNumber(t.n)+' / '+imprintNumber(t.need)+'</small><progress value="'+t.n+'" max="'+t.need+'"></progress>'+profileTimer+'</span>'+step+check+'</div>';
  }).join("");
  const answer=d.question?'<section class="imprint-final"><h4>🔏 Финальная загадка</h4><p>'+esc(d.question)+'</p><form id="imprint-answer" class="seal-hunt-answer"><input name="answer" maxlength="60" required aria-label="Ответ на загадку"><button type="submit" class="mini2">Ответить и забрать карту</button></form></section>':"";
  const cards=d.stock.map((c,i)=>'<button type="button" data-imprint-card="'+i+'"><span class="imprint-portrait">'+portrait(c.h,null,true)+'</span><b>'+esc(HEROES[c.h][0])+'</b><small>Ошибка печати 1/1 · '+(c.taken?"Получена":"В пуле")+'</small><small>До '+imprintNumber(c.cap)+' 🪙</small></button>').join("");
  const winners=d.winners.map(w=>'<div class="dq-t"><span><b>'+w.place+'. '+esc(w.name)+'</b><small>'+esc(HEROES[w.h][0])+' · № '+esc(HEROES[w.h][4].imprintSerial)+'</small></span></div>').join("");
  const rules='<section class="imprint-rules"><h4>Правила</h4><p>Подтверждённые действия с 00:00 12 декабря по Минску засчитываются автоматически. Действия в обычных режимах засчитываются автоматически, даже если ты ещё не открыл вкладку события. Боевой зачёт требует двух разных дней по Минску. Для рыцаря нужно по 5 побед за день, для рейтинга — по 2 победы над разными игроками. Дни можно совмещать, пропуск дня не сбрасывает прогресс.</p><p>В обычных боях и рейтинге каждый живой соперник даёт до двух зачётных побед на игрока в каждом режиме. 300 обычных боёв считаются по факту завершения, без ставки. В боях на карту нужно закончить 25 боёв и выиграть 10 из них. Реванши не идут в зачёт.</p><p>Карты засчитываются из обычной прокрутки, включая массовое открытие. Сундуки, покупки карт и особые прокруты не считаются. Двух разных воинов нужно собрать во время события. Для сборки подойдут половинки, полученные раньше.</p><p>В Башне считаются победы на этажах бесплатных забегов. На Арене драконов и в Покорении считаются завершённые бои. Из походов воинов нужно забрать награду. В «Битве Трёх» засчитываются победы в собственных атаках.</p><p>Подарки считаются трём разным игрокам, которых ты добавил в друзья до подарка. Приглашённый должен быть новым игроком по твоей ссылке и открыть 15 карт. Для профиля Telegram нажми «Проверить» после добавления @VoinyEpohBot и повтори проверку не раньше чем через 24 часа. Если бот при проверке не увидит отметку, отсчёт сбросится.</p><p>После выполнения всех условий откроется загадка. После правильного ответа сервер сразу выдаст одну случайную карту из оставшихся. Первые десять игроков получают по одной «Ошибке печати» 1/1. Повторно получить карту нельзя. Когда разберут десятую карту, останутся итоги и витрина.</p></section>';
  const tabs=[["tasks","Задания"],["cards","10 карт"],["winners","Победители"],["rules","Правила"]];
  const current=d.mine?'<p class="imprint-final">Твоё место · '+d.mine.place+'<br>'+esc(HEROES[d.mine.h][0])+' уже в коллекции</p>':"";
  const body=imprintTab==="cards"?'<div class="imprint-grid">'+cards+'</div>':imprintTab==="rules"?rules:imprintTab==="winners"?(winners||'<p class="cln">Пока никто не собрал оттиск.</p>'):answer+taskRows;
  sheet.innerHTML='<div class="box imprint-box"><div class="imprint-hero"><h3>🔏 Десять оттисков</h3><p>'+(d.closed?"Все карты найдены":"Осталось "+d.left+" из 10 карт")+'</p><small>Выполнено '+complete+' из '+d.tasks.length+' условий</small></div>'+current+
    '<nav class="imprint-tabs">'+tabs.map(([id,name])=>'<button type="button" class="mini2" data-imprint-tab="'+id+'" aria-pressed="'+(imprintTab===id)+'">'+name+'</button>').join("")+'</nav>'+body+'<button type="button" class="ghost" id="imprint-back">Назад</button></div>';
  $("imprint-back").onclick=closeModal;
  sheet.querySelectorAll("[data-imprint-tab]").forEach(b=>b.onclick=()=>{imprintTab=b.dataset.imprintTab;renderImprints()});
  sheet.querySelectorAll("[data-imprint-card]").forEach(b=>b.onclick=()=>previewImprint(d.stock[Number(b.dataset.imprintCard)]));
  sheet.querySelectorAll("[data-imprint-go]").forEach(b=>b.onclick=()=>{
    const tab=b.dataset.imprintGo;
    if(tab==="tower"){closeModal();if(typeof openTower==="function")openTower();else menuGo(tab);return}
    go(tab);
  });
  const profileButton=$("imprint-profile-check");
  if(profileButton)profileButton.onclick=async()=>{
    profileButton.disabled=true;
    try{
      const r=await act("imprint_profile",{});
      if(r){impressions=r;imprintBar();if($("imprint-profile-check")===profileButton)renderImprints()}
      else{await loadImprints(true);if($("imprint-profile-check")===profileButton)renderImprints()}
    }finally{profileButton.disabled=false}
  };
  const form=$("imprint-answer");
  if(form)form.onsubmit=async e=>{
    e.preventDefault();
    const button=form.querySelector("button");button.disabled=true;
    try{
      const r=await act("imprint_answer",{answer:form.elements.answer.value});
      if(!r){await loadImprints(true);if(impressions.closed&&$("imprint-answer")===form)renderImprints();return}
      impressions=r;imprintBar();renderAll();
      if($("imprint-answer")===form){imprintTab="winners";renderImprints()}
    }finally{button.disabled=false}
  };
}
if(typeof nowItems==="function"){
  const previous=nowItems;
  nowItems=function(){
    const items=previous.apply(this,arguments);
    if(impressions?.on)items.unshift({k:"imprints",ic:"🔏",t:"Десять оттисков",s:impressions.closed?"Итоги":"Карт осталось "+impressions.left,c:"#622b83,#aa6528"});
    return items;
  };
}
document.addEventListener("click",e=>{
  if(e.target.closest?.('[data-nk="imprints"]')){e.preventDefault();e.stopPropagation();openImprints()}
},true);
let hunt=null,huntBusy=false;
const huntWindow=()=>Date.now()>=Date.UTC(2026,11,11,21)&&Date.now()<Date.UTC(2026,11,13,21);
function huntLabel(){
  const next=hunt.stages.find(stage=>!stage.open);
  const canClaim=hunt.prizes.some(prize=>!prize.got&&hunt.count>=prize.need);
  const status=canClaim?"Можно забрать награду":next?"Следующая в "+String(next.hour).padStart(2,"0")+":00":"Все печати открыты";
  return hunt.count+"/5 печатей · "+status;
}
function huntBar(){
  const spin=$("sec-spin");
  if(!spin)return;
  let button=$("seal-hunt-slide");
  if(!hunt?.on||Date.now()>=hunt.end){button?.remove();return}
  if(!button){
    if(typeof EVENT_BARS!=="undefined"&&!EVENT_BARS.includes("seal-hunt-slide"))EVENT_BARS.push("seal-hunt-slide");
    button=document.createElement("button");
    button.id="seal-hunt-slide";
    button.type="button";
    button.className="lot-bar dq-bar";
    button.onclick=openHunt;
    spin.insertBefore(button,spin.firstChild);
    if(typeof evCar==="function")evCar();
  }
  const content='<i aria-hidden="true">🔏</i><span><b>Охота за печатями</b><small>'+esc(huntLabel())+'</small></span><em aria-hidden="true">›</em>';
  if(button.innerHTML!==content)button.innerHTML=content;
}
async function huntRefresh(){
  if(!ONLINE||!huntWindow()||huntBusy){huntBar();return}
  huntBusy=true;
  try{
    const result=await act("seal_hunt_get");
    if(result)hunt=result;
    huntBar();
  }finally{huntBusy=false}
}
async function openHunt(){
  await huntRefresh();
  if(!hunt?.on||Date.now()>=hunt.end){toast("Охота закрыта");return}
  $("modal").hidden=false;
  renderHunt();
}
function renderHunt(){
  const sheet=$("msheet");
  const rows=hunt.stages.map(stage=>{
    const complete=stage.n>=stage.need;
    const status=complete?"✅ Печать получена":stage.open?esc(stage.task)+(stage.id==="riddle"?"":" · "+stage.n+"/"+stage.need):"🔒 Откроется в "+String(stage.hour).padStart(2,"0")+":00";
    const control=stage.open&&!complete&&stage.go?'<button type="button" class="mini2" data-hunt-go="'+stage.go+'">Перейти</button>':"";
    const riddle=stage.id==="riddle"&&stage.open&&!complete?'<form id="seal-hunt-answer" class="seal-hunt-answer"><input aria-label="Ответ на загадку" name="answer" maxlength="50" required placeholder="Твой ответ"><button type="submit" class="mini2">Проверить</button></form>':"";
    return '<div class="dq-t'+(complete?" got":"")+'"><i>'+stage.icon+'</i><span><b>'+esc(stage.title)+'</b><small>'+status+'</small>'+riddle+'</span>'+control+'</div>';
  }).join("");
  const prizes=hunt.prizes.map(prize=>{
    const button=!prize.got&&hunt.count>=prize.need?'<button type="button" class="mini2" data-hunt-claim="'+prize.need+'">Забрать</button>':"";
    return '<div class="dq-t"><span><b>'+prize.need+' печатей · '+esc(prize.text)+'</b>'+(prize.got?'<small>✅ Получено</small>':'')+'</span>'+button+'</div>';
  }).join("");
  sheet.innerHTML='<div id="seal-hunt-sheet" class="box dq-box"><h3>🔏 Охота за печатями</h3><p class="cln">'+esc(huntLabel())+' · до конца 13 декабря по Минску.</p><p class="cln">Действия с начала 12 декабря засчитываются автоматически, когда открывается печать.</p>'+rows+prizes+'<button type="button" class="ghost" id="seal-hunt-close">Назад</button></div>';
  const panel=$("seal-hunt-sheet");
  const submit=async(action,p,btn)=>{
    btn.disabled=true;
    try{
      const result=await act(action,p);
      if(!result)return;
      hunt=result;
      huntBar();
      if(action==="seal_hunt_claim"){renderAll();toast(p.need===4?"Малый сундук в «Призах»":p.need===5?"Рамка доступна в оформлении карт":"Начислено 10 прокруток")}
      if($("seal-hunt-sheet")===panel)renderHunt();
    }finally{btn.disabled=false}
  };
  $("seal-hunt-close").onclick=closeModal;
  sheet.querySelectorAll("[data-hunt-go]").forEach(button=>button.onclick=()=>go(button.dataset.huntGo));
  sheet.querySelectorAll("[data-hunt-claim]").forEach(button=>button.onclick=()=>submit("seal_hunt_claim",{need:Number(button.dataset.huntClaim)},button));
  const form=$("seal-hunt-answer");
  if(form)form.onsubmit=e=>{
    e.preventDefault();
    submit("seal_hunt_answer",{answer:form.elements.answer.value},form.querySelector("button"));
  };
}
if(typeof nowItems==="function"){
  const previous=nowItems;
  nowItems=function(){
    const items=previous.apply(this,arguments);
    if(hunt?.on&&Date.now()<hunt.end)items.unshift({k:"seal-hunt",ic:"🔏",t:"Охота за печатями",s:huntLabel(),c:"#493172,#b67727"});
    return items;
  };
}
document.addEventListener("click",e=>{
  if(e.target.closest?.('[data-nk="seal-hunt"]')){e.preventDefault();e.stopPropagation();openHunt()}
},true);
let welcomePost=null,welcomeLast=0;
async function loadWelcomePost(force=false){
  if(!ONLINE||!force&&Date.now()-welcomeLast<60000)return;
  welcomeLast=Date.now();
  const result=await act("newcomer_wall");
  if(result)welcomePost=result.post;
}
async function openWelcomePost(){
  await loadWelcomePost(true);
  if(!welcomePost){toast("Первый пост появится в 17:30 по Минску");return}
  const post=welcomePost,sheet=$("msheet"),day=post.day.split("-").reverse().slice(0,2).join(".");
  const cutoff=new Date(post.cutoff).toLocaleTimeString("ru-RU",{timeZone:"Europe/Minsk",hour:"2-digit",minute:"2-digit"});
  const list=post.names.map(name=>'<li>'+esc(name)+'</li>').join("");
  const missing=post.count-post.names.length;
  sheet.innerHTML='<article class="box newcomer-wall"><img src="event-assets/newcomer-wall.png" alt="Воины Эпох. Спасибо, что вы с нами!"><h3>Добро пожаловать в «Воины Эпох»!</h3><p><small>'+day+' · до '+cutoff+' по Минску</small></p><p><b>'+post.count+' новичков</b></p>'+
    (post.count?'<p>Спасибо, что присоединились! Увидимся в игре.</p>':'<p>До времени публикации новых игроков не было.</p>')+
    (list?'<ul class="newcomer-names">'+list+'</ul>':"")+
    (missing?'<p class="cln">Без игрового ника · '+missing+'</p>':"")+
    '<button type="button" class="ghost" id="newcomer-close">Назад</button></article>';
  $("modal").hidden=false;
  $("newcomer-close").onclick=closeModal;
}
window.openWelcomePost=openWelcomePost;
if(typeof nowItems==="function"){
  const previous=nowItems;
  nowItems=function(){
    const items=previous.apply(this,arguments);
    if(welcomePost)items.unshift({k:"newcomer-wall",ic:"⭐",t:"Новые воины",s:welcomePost.count+" новичков · итоги",c:"#62358a,#ad6424"});
    return items;
  };
}
document.addEventListener("click",event=>{
  if(event.target.closest?.('[data-nk="newcomer-wall"]')){
    event.preventDefault();event.stopPropagation();openWelcomePost();
  }
},true);
setInterval(async()=>{try{if(typeof S==="undefined"||!S||$("boot"))return;await load();bar();await huntRefresh();await loadImprints();await loadWelcomePost()}catch(e){}},30000);
setTimeout(async()=>{try{await load();bar();await huntRefresh();await loadImprints();await loadWelcomePost()}catch(e){}},5000);
{const q=(()=>{try{return new URLSearchParams(location.search).get("startapp")||(tg&&tg.initDataUnsafe&&tg.initDataUnsafe.start_param)||""}catch(e){return ""}})();
 if(q==="dq"||q==="imprints"||q==="newcomers"){const tm=setInterval(()=>{if(typeof S==="undefined"||!S||$("boot"))return;clearInterval(tm);if(q==="imprints")openImprints();else if(q==="newcomers")openWelcomePost();else dqOpen()},500)}}
})();
