/* 👑 Админка — одна понятная страница: сегодня, деньги, неделя, обучение, быстрые кнопки */
async function admOpen(){if(!S||!S.admin)return;const m=$("modal"),sh=$("msheet");m.hidden=false;sh.innerHTML='<div class="box nickbox admbox"><div class="rd-load">👑</div></div>';const r=await act("adm_dash");if(!r){closeModal();return}admDraw(r)}
function admDraw(R){const sh=$("msheet");if(!sh)return;const U=R.U,F=R.F,n=x=>Number(x||0).toLocaleString("ru-RU"),pc=(a,b)=>b?Math.round(a/b*100)+"%":"—";
  const tile=(v,l,c,sub)=>'<div class="ad-t" style="--c:'+c+'"><b>'+v+'</b><span>'+l+'</span>'+(sub?'<small>'+sub+'</small>':'')+'</div>';
  const mx=Math.max(1,...R.days.map(d=>Math.max(d.n,d.a))),ms=Math.max(1,...R.days.map(d=>d.s));
  const chart='<div class="ad-ch">'+R.days.map(d=>'<div><i class="a" style="height:'+(d.a/mx*100)+'%"></i><i class="n" style="height:'+(d.n/mx*100)+'%"></i><em style="height:'+(d.s/ms*100)+'%"></em><small>'+d.d.slice(3)+'.'+d.d.slice(0,2)+'</small></div>').join("")+'</div><div class="ad-lg"><span class="a">активные</span><span class="n">новые</span><span class="s">⭐ доход</span></div>';
  const step=(l,v,base)=>'<div class="ad-f"><span>'+l+'</span><div><i style="width:'+(base?v/base*100:0)+'%"></i></div><b>'+n(v)+'</b><u>'+pc(v,base)+'</u></div>';
  const go=(k,ic,t)=>'<button type="button" class="ad-b" data-k="'+k+'"><i>'+ic+'</i>'+t+'</button>';
  sh.innerHTML='<div class="box nickbox admbox"><div class="ad-hd"><b>👑 Админка</b><button type="button" id="ad-rl">⟳</button></div>'+
   '<div class="ad-g">'+tile(n(U.on),"онлайн сейчас","#3ddc84","📨 в рассылке: "+n(U.pm||0)+" · игроков "+n(U.n||0))+tile(n(U.a1),"играли сегодня","#0a84ff")+tile(n(U.t),"новых сегодня","#ffb020",(U.to_?"+"+n(U.to_)+" нажали Старт без входа · ":"")+"вчера "+n(U.y))+tile(n(R.S.t)+" ⭐","доход сегодня","#ffd23f",n(R.S.tu)+" покупателей · вчера "+n(R.S.y))+'</div>'+
   '<div class="ad-s"><h4>📅 Неделя</h4><div class="ad-g3">'+tile(n(U.w),"новых за 7 дней","#ffb020")+tile(n(U.a7),"активных за 7 дней","#0a84ff")+tile(n(R.S.w)+" ⭐","доход за 7 дней","#ffd23f")+'</div>'+chart+'</div>'+
   '<div class="ad-s" id="ad-refs"><h4>👥 Кто больше всех пригласил <small>за сутки</small></h4><button type="button" class="mini2" id="ad-refs-go">Показать</button></div>'+'<div class="ad-s"><h4>🎓 Новое обучение <small>с '+new Date(F.since).toLocaleString("ru-RU",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})+'</small></h4>'+
    step("Пришли новые",F.n,F.n)+step("Прошли обучение и поставили ник",F.nk,F.n)+step("Сделали 15 открытий",F.o15,F.n)+step("Подписались на канал",F.sub,F.n)+step("Вернулись на следующий день",F.back,F.n)+'</div>'+
   '<div class="ad-s"><h4>⚡ Быстрые действия</h4><div class="ad-bs">'+go("sales","📊","Продажи")+go("stars","⭐","Звёзды игроку")+go("promo","🎟","Создать промокод")+go("ads","📈","Реклама")+go("dm","✉️","Сообщения")+go("rf","🎁","Реф-слоты")+go("vote","🗳","Голосования")+go("tut","🎓","Обучение")+go("crash","💥","Вылеты")+go("chat","💬","Чат")+'</div><button type="button" class="tu-next ad-all" id="ad-all">📊 Вся подробная статистика</button><div>'+'</div>'+
   '<small class="ad-n">Всего игроков: <b>'+n(U.n)+'</b> · пришли по приглашениям в реф-слотах: <b>'+n(R.ref)+'</b></small></div>'+
   '<button type="button" class="ghost" id="ad-x">Закрыть</button></div>';
  if(R.recruitDelivery){const D=R.recruitDelivery,b=document.createElement("div");b.className="ad-s";const title=document.createElement("h4");title.textContent="📨 Рассылка конкурса приглашений";b.append(title);
    for(const text of ["Канал — "+D.channel,"Чат — "+D.chat,"В бота отправлено — "+n(D.sent)+" · ожидает повтора — "+n(D.waiting)+" · недоступны — "+n(D.skipped),D.reason,...D.errors]){if(!text)continue;const p=document.createElement("p");p.className="cln";p.textContent=text;b.append(p)}sh.querySelector(".ad-g").after(b)}
  $("ad-x").onclick=closeModal;$("ad-all").onclick=admStats;$("ad-rl").onclick=()=>{hap("light");admOpen()};
  sh.querySelectorAll(".ad-b").forEach(b=>b.onclick=()=>{const k=b.dataset.k;closeModal();if(k==="rf")return openCas("rc");if(k==="vote")return voteHub();if(k==="tut")return tutOpen(true);if(k==="chat")return openChat();if(k==="promo")return admPromo();if(k==="crash")return crashOpen();if(k==="sales")return admSalesOpen(7);menuGo(k)})}
/* 🎟 создание промокодов — раньше жило в старой статистике */
function admPromo(){const m=$("modal"),sh=$("msheet");m.hidden=false;sh.innerHTML='<div class="box nickbox admbox"><div class="ad-hd"><b>🎟 Промокоды</b></div><div id="pr-adm" class="srcbox prad"></div><button type="button" class="ghost" id="ad-px">← Назад в админку</button></div>';$("ad-px").onclick=admOpen;promoAdmin($("pr-adm"))}
/* старый громоздкий блок статистики прячем — всё нужное теперь в «👑 Админке» */
let ADMST=null;
setInterval(()=>{const b=document.getElementById("admin-stats");if(b){ADMST=b;if(!b.hidden&&!b.closest("#msheet"))b.hidden=true}},1500);
/* 📊 вся подробная статистика (старая), внутри админки, без лишнего: эфир, старый конкурс видео, промокоды (они теперь отдельной кнопкой) */
function admClean(){["vid-go","pr-adm","ttadm","stadm"].forEach(id=>{const e=document.getElementById(id);if(e)e.remove()})}
function admStats(){const b=ADMST||document.getElementById("admin-stats");if(!b)return toast("Статистика ещё грузится — попробуй через пару секунд");const m=$("modal"),sh=$("msheet");m.hidden=false;
  sh.innerHTML='<div class="box nickbox admbox adst"><div class="ad-hd"><b>📊 Вся статистика</b><button type="button" id="ad-sb">← Назад</button></div><div id="ad-st"></div></div>';
  $("ad-st").appendChild(b);b.hidden=false;$("ad-sb").onclick=admOpen;try{loadStats(true)}catch(e){}[300,1200,3000].forEach(t=>setTimeout(admClean,t))}

/* топ пригласивших за сутки — видно накрутку: много «Стартов», мало открыли игру */
document.addEventListener("click",async e=>{if(!e.target.closest("#ad-refs-go"))return;const r=await act("ad_refs",{});if(!r)return;const B=$("ad-refs");
  const row=x=>'<div class="ad-rf"><b>'+(x.name?String(x.name).replace(/[<>&]/g,""):"id "+x.uid)+'</b><small>id '+x.uid+'</small><span>'+x.n+' пришли · открыли игру '+(x.op||0)+' · играют '+(x.pl||0)+'</span>'+(x.n>=10&&(x.op||0)<x.n/3?'<em>⚠️ похоже на накрутку</em>':'')+'<span class="ad-rb"><button type="button" class="mini2" data-who="'+x.uid+'">👤 Найти в Telegram</button><button type="button" class="mini2" data-dmu="'+x.uid+'">✉️ Написать</button>'+(x.n>=10&&(x.op||0)<x.n/3?'<button type="button" class="mini2 red" data-wipe="'+x.uid+'">🧹 Обнулить и забанить</button>':'')+'</span></div>';
  B.innerHTML='<h4>👥 Кто больше всех пригласил <small>за сутки</small></h4>'+((r.day||[]).map(row).join("")||'<p class="cln">Никого</p>')});
document.addEventListener("click",async e=>{const d=e.target.closest("[data-dmu]");if(d){closeModal();dmThread(+d.dataset.dmu);return}
  const w=e.target.closest("[data-wipe]");if(!w)return;if(!confirm("Обнулить аккаунт id "+w.dataset.wipe+"? Удалятся ВСЕ карточки, монеты, звёзды, прокрутки и VIP, а вход в игру будет заблокирован. Это нельзя отменить."))return;
  const r=await act("ad_wipe",{uid:+w.dataset.wipe,ban:1});if(r){toast("⛔ Обнулён и забанен");w.disabled=true;w.textContent="Забанен"}});
document.addEventListener("click",async e=>{const w=e.target.closest("[data-who]");if(!w)return;const r=await act("ad_who",{uid:+w.dataset.who});if(!r)return;
  if(r.username){w.textContent="@"+r.username;w.onclick=ev=>{ev.stopPropagation();try{tg.openTelegramLink("https://t.me/"+r.username)}catch(x){open("https://t.me/"+r.username)}};toast("@"+r.username+(r.name?" · "+r.name:""))}
  else{w.textContent=(r.name||"без имени")+" · без юзернейма";toast("У него нет юзернейма — напиши через «✉️ Написать»")}});

/* 📊 13.12: отчёт по продажам */
async function admSalesOpen(days){const m=$("modal"),sh=$("msheet");m.hidden=false;sh.innerHTML='<div class="box nickbox admbox"><div class="rd-load">📊</div></div>';
  const r=await act("adm_sales",{days});if(!r)return;const n=x=>fmtN(x||0),pc=(a,b)=>b?Math.round(a/b*1000)/10+"%":"—",e=t=>String(t==null?"":t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]);
  const tb=(head,rows)=>'<table class="sl-t"><tr>'+head.map(h=>'<th>'+h+'</th>').join("")+'</tr>'+rows.join("")+'</table>';
  const maxD=Math.max(1,...r.daysL.map(x=>x.s));
  let h='<div class="box nickbox admbox slbox"><h3>📊 Продажи</h3><div class="sl-seg">'+[1,7,30].map(d=>'<button type="button" class="'+(d===r.days?'on':'')+'" data-d="'+d+'">'+(d===1?'Сутки':d+' дней')+'</button>').join("")+'</div>'+
   '<div class="sl-kpi"><div><b>'+n(r.tg)+' ⭐</b><small>оплачено в Telegram</small></div><div><b>'+n(r.tot.s)+' ⭐</b><small>покупок товаров</small></div><div><b>'+n(r.top.s)+' ⭐</b><small>пополнений баланса ('+n(r.top.u)+' чел.)</small></div></div>'+
   '<h4>🛒 Воронка доната</h4><p class="cln">Заходили в игру: <b>'+n(r.dau)+'</b> · открыли донат: <b>'+n(r.vis)+'</b> ('+pc(r.vis,r.dau)+') · из них купили: <b>'+n(r.visBuy)+'</b> ('+pc(r.visBuy,r.vis)+')'+(r.vfrom&&r.vfrom>Date.now()-r.days*864e5?'<br><small>заходы в донат считаются с '+new Date(r.vfrom).toLocaleString("ru-RU",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})+'</small>':'')+'</p>'+
   '<h4>👤 Платящие</h4><p class="cln">Всего платили: <b>'+n(r.buyers)+'</b> · впервые: <b>'+n(r.fresh)+'</b> (принесли '+n(r.freshS)+' ⭐) · повторно: <b>'+n(r.buyers-r.fresh)+'</b></p>'+
   '<h4>📅 По дням (Telegram ⭐)</h4><div class="sl-days">'+r.daysL.map(x=>'<div><i style="height:'+Math.max(3,Math.round(x.s/maxD*70))+'px"></i><b>'+n(x.s)+'</b><small>'+x.d.slice(8)+'.'+x.d.slice(5,7)+'</small></div>').join("")+'</div>'+
   '<h4>🏷 Товары</h4>'+tb(["Товар","Покупок","Игроков","⭐"],r.items.map(x=>'<tr><td>'+e(x.n)+(x.bal?' <small>(с баланса '+n(x.bal)+')</small>':'')+'</td><td>'+n(x.cnt)+'</td><td>'+n(x.u)+'</td><td><b>'+n(x.s)+'</b></td></tr>'))+
   '<h4>🎟 Промокоды → донат</h4><p class="cln"><small>сколько ввели код и сколько из них потом заплатили в Telegram</small></p>'+tb(["Код","Ввели","Платили","⭐"],r.promos.map(x=>'<tr><td>'+e(x.code)+'</td><td>'+n(x.used)+'</td><td>'+n(x.payers)+' <small>'+pc(x.payers,x.used)+'</small></td><td><b>'+n(x.s)+'</b></td></tr>'))+
   (r.ads.length?'<h4>📈 Рекламные ссылки</h4>'+tb(["Метка","Пришли","Новых","Платили","⭐"],r.ads.map(x=>'<tr><td>'+e(x.code)+'</td><td>'+n(x.came)+'</td><td>'+n(x.fresh)+'</td><td>'+n(x.payers)+'</td><td><b>'+n(x.s)+'</b></td></tr>')):'')+
   '<button type="button" class="ghost" id="sl-x">Закрыть</button></div>';
  sh.innerHTML=h;$("sl-x").onclick=closeModal;sh.querySelectorAll(".sl-seg [data-d]").forEach(b=>b.onclick=()=>admSalesOpen(+b.dataset.d))}
