/* Охота на Ледяного Вора */
(function(){
 const title="Охота на Ледяного Вора";
 const from=Date.UTC(2026,11,4,21),end=Date.UTC(2026,11,5,19);
 const visible=()=>Date.now()>=from&&Date.now()<end+864e5;
 const live=()=>visible()&&Date.now()<end;
 const clues=[
  ["open","🧥 Обрывок плаща","Открой 35 карт обычными прокрутками","Крутить","spin"],
  ["duel","⚔️ Сломанная пряжка","Выиграй 6 дуэлей без ставки у разных игроков после обновления","К дуэлям","duel"],
  ["kn","🛡 Отпечаток сапога","Сыграй с 6 разными рыцарями и победи минимум 3 из них","К рыцарю","kn"],
  ["dg","🐉 Обгоревшая чешуя","Победи 3 разных соперников на Арене драконов или на разных точках Покорения. Дикие драконы и Покорение считаются после обновления","На Арену","dg"],
  ["tap","🔥 Копоть с факела","Сделай 800 тапов в лагере","В лагерь","camp"],
  ["tower","🗝 Ключ караульного","Пройди 4-й этаж или выше за один забег. Забеги за сегодня считаются с 00:00 по Минску.","В Башню","tower"],
  ["rune","📜 Записка Вора","Реши две загадки из канала"],
  ["profile","❄️ Знак охотника","Добавь @VoinyEpohBot в описание или отображаемое имя Telegram"]
 ];
 let busy=false,source="";
 function close(){
  closeModal();
  if(source==="menu")menuOpen();
 }
 function draw(R){
  const modal=$("modal"),sheet=$("msheet"),top=modal.hidden?0:modal.scrollTop;
  modal.hidden=false;
  sheet.innerHTML='<article class="box hunt-box"><header class="hunt-nav"><button type="button" class="ghost" id="hunt-back">‹ Назад</button><span>'+ (R.live?'До 22:00 по Минску':'Охота завершена')+'</span></header>'+
   '<img class="hunt-cover" src="event-assets/ice-hunt-launch.jpg" alt=""><h3>'+title+'</h3>'+
   '<div class="hunt-summary"><strong>'+R.done.length+'/8</strong><div>Собери 4 улики из 8<small>Хотя бы одна — из лагеря, Башни, загадок или профиля</small></div></div>'+
   '<details class="hunt-rules"><summary>Правила и зачёт</summary><p>Обычные прокрутки, тапы и бои рыцарей и драконов против игроков, а также забеги в Башне учитываются с 00:00 по Минску. Для карточных дуэлей, Покорения и диких драконов засчитываются действия после обновления.</p><p>Финал открывается в 20:30. До 22:00 у тебя одна попытка выбрать тайник. Трёх победителей случайно выберем среди тех, кто собрал улики и ответил верно.</p></details>'+
   '<div class="hunt-list">'+clues.map(([key,label,desc,cta,go])=>{
    const done=R.done.includes(key),n=Math.min(R.progress[key],R.need[key]);
    const btn=go?'<button type="button" class="mini2" data-hunt-go="'+go+'">'+cta+'</button>':'';
    const profile=key==="profile"?'<button type="button" class="mini2" data-hunt-act="profile">Проверить</button>':'';
    const map=key==="dg"?'<button type="button" class="mini2" data-hunt-go="conq">Покорение</button>':'';
    const riddles=key==="rune"?R.riddles.map((r,i)=>r.done?'<small>✅ Загадка '+(i+1)+'</small>':!r.open?'<small>🔒 Загадка '+(i+1)+' · ждём пост в канале</small>':'<form data-hunt-rune="'+i+'"><input aria-label="Ответ на загадку '+(i+1)+'" maxlength="80" placeholder="Ответ '+(i+1)+'" required><button type="submit" class="mini2">Проверить</button></form>').join(""):'';
    return '<section class="hunt-clue'+(done?' hunt-done':'')+'"><div><b>'+label+'</b><strong>'+(done?'✓ ': '')+n+'/'+R.need[key]+'</strong></div><p>'+desc+(key==="kn"?' · Победы '+Math.min(3,R.knWins)+'/3':'')+'</p>'+
     (!done&&R.live?btn+map+profile+riddles:'')+'</section>';
   }).join("")+'</div>'+
   '<section class="hunt-clue"><b>🎁 Награда за улики</b><p>10 прокруток и 10 000 монет</p>'+
    (R.bonus?'✅ Получено':R.ready&&R.live?'<button class="craftbtn" type="button" data-hunt-act="claim">Забрать</button>':'')+'</section>'+
   '<section class="hunt-clue"><b>🔐 Тайник</b><p>'+(R.entered?'✅ Твой ответ принят':!R.live?'Приём ответов завершён':!R.final?'Откроется в 20:30 по Минску':!R.ready?'Сначала собери 4 улики':'Выбери один тайник. Ответ изменить нельзя.')+'</p>'+
    (R.live&&R.final&&R.ready&&!R.entered?["А · Печь в кузнице","Б · Подо льдом пруда","В · Чердак башни"].map((label,i)=>'<button type="button" class="mini2" data-hunt-choice="'+i+'">'+label+'</button>').join(""):'')+'</section>'+
   '<section class="hunt-clue"><b>🏆 Призы</b>'+R.prizes.map((p,i)=>'<p>'+(i+1)+'. '+p.stars+' ⭐ + '+p.label+(R.top[i]?' · '+escH(R.top[i].name):'')+'</p>').join("")+'</section>'+
   '<button type="button" class="ghost" data-hunt-act="get">Обновить прогресс</button></article>';
  modal.scrollTop=top;
  $("hunt-back").onclick=close;
  sheet.querySelectorAll("[data-hunt-go]").forEach(b=>b.onclick=()=>{
   closeModal();
   const k=b.dataset.huntGo;
   if(k==="dg"){dgSub="arena";setTab("dragon");return dgSubDraw()}
   if(k==="kn")return window.knOpen?.("duel");
   if(k==="conq")return openConq(true);
   if(k==="camp")return openCamp();
   if(k==="tower")return window.twOpen?.("tower");
   if(k==="duel"){duMode=0;duRecovery=null;btView="duel";setTab("duel");return renderBattle()}
   setTab("spin");
  });
  sheet.querySelectorAll("[data-hunt-act]").forEach(b=>b.onclick=()=>request(b.dataset.huntAct,{}));
  sheet.querySelectorAll("[data-hunt-choice]").forEach(b=>b.onclick=()=>{
   if(confirm("Выбрать «"+b.textContent+"»? Ответ изменить нельзя."))request("enter",{choice:Number(b.dataset.huntChoice)});
  });
  sheet.querySelectorAll("[data-hunt-rune]").forEach(f=>f.onsubmit=e=>{
   e.preventDefault();request("rune",{i:Number(f.dataset.huntRune),answer:f.querySelector("input").value});
  });
 }
 async function request(action,p){
  if(busy)return;
  busy=true;
  const panel=document.querySelector(".hunt-box");
  try{const R=await act("hunt_"+action,p);if(R&&(!panel||panel.isConnected))draw(R)}
  finally{busy=false}
 }
 window.huntVisible=visible;
 window.huntLive=live;
 window.huntOpen=(origin="")=>{
  if(!visible())return toast("Охота завершена");
  source=origin;
  return request("get",{});
 };
 function banner(){
  const sec=$("sec-spin"),old=$("hunt-slide");
  if(!sec||!S||!ONLINE||!live()){if(old){old.remove();evCar()}return}
  if(old)return;
  const b=document.createElement("button");b.type="button";b.id="hunt-slide";b.className="lot-bar";
  b.innerHTML='<i aria-hidden="true">❄️</i><span><b>'+title+'</b><small>Улики, загадки и розыгрыш · до 22:00</small></span><em aria-hidden="true">›</em>';
  b.onclick=()=>window.huntOpen();
  if(!EVENT_BARS.includes(b.id))EVENT_BARS.unshift(b.id);
  sec.prepend(b);evCar();
 }
 setInterval(banner,1500);
})();
