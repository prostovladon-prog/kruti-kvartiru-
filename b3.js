/* ⚔️ Битва Трёх (с 03.12.2026): карты → рыцарь → дракон. Застава защищается без тебя, Корона даёт +4 ⭐ в час.
   Картинки лежат в assets/b3/ — если файла ещё нет, вместо него показывается эмодзи. */
(function(){
const B3_START=Date.UTC(2026,11,3,8,0),B3_BAR_END=Date.UTC(2026,11,10,21,0),IMG="assets/b3/";
const esc=t=>String(t==null?"":t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const CL=["💪","🛡","🌀"],CLN=["Сила","Стойкость","Ловкость"],EL={fire:"🔥 Огонь",ice:"❄️ Лёд",storm:"⚡ Буря"};
const MV={s:"🗡 Удар",d:"🛡 Защита",c:"🎭 Хитрость"},TAC={rush:"💥 Натиск",trick:"🌀 Хитрость",guard:"🛡 Оборона"};
const dur=ms=>{ms=Math.max(0,ms);const h=Math.floor(ms/36e5),m=Math.floor(ms%36e5/6e4);return h?h+" ч "+m+" мин":m+" мин"};
const pic=(f,fb,cls)=>'<span class="b3i '+(cls||"")+'"><img src="'+IMG+f+'" alt="" onerror="this.parentNode.classList.add(\'nf\')"><b>'+fb+'</b></span>';
let R=null,CR=null,busy=false,plan=null;
const sh=()=>$("msheet");
async function load(){const r=await act("b3_get",{},20000);if(r){R=r;CR=r.crown;CR.at=Date.now();b3Entry();try{nowDraw&&nowDraw()}catch(e){}}return r}
async function b3Open(view){if(typeof ONLINE!=="undefined"&&!ONLINE){toast("Открой игру через Telegram");return}
  if(busy)return;busy=true;try{if(!await load())return}finally{busy=false}$("modal").hidden=false;(view==="setup"?setupV:view==="rep"?repV:hub)()}
window.b3Open=b3Open;
function card(c,i,extra){if(!c)return '<div class="b3c b3e">—</div>';
  const art=c.h<0?pic("guard.png","🗿"):(typeof HEROES!=="undefined"&&HEROES[c.h]?portrait(c.h,null,1):"❓");
  return '<div class="b3c cl'+c.cl+(extra||"")+'" data-i="'+(i==null?"":i)+'"><div class="b3c-p">'+art+'</div><small>'+esc(c.h<0?"Страж":HEROES[c.h]?HEROES[c.h][0]:"Воин")+'</small><em>'+CL[c.cl]+' '+c.pow+'</em></div>'}
function crownBox(){const C=CR||R.crown,now=Date.now(),gl=C.gs+R.cfg.guardAfter-now;
  let h='<div class="b3-crown'+(C.me?" mine":"")+'">'+pic("crown.png","👑","b3-cic")+'<div class="b3-cr-t"><small>КОРОНА ЭПОХ · +4 ⭐ в час</small>';
  if(C.uid>0)h+='<b>'+(C.me?"Ты король! 👑":esc(C.name))+'</b><span>правит '+dur(now-C.since)+' · забрал '+C.earn+' ⭐</span><span class="b3-g">🗿 Страж придёт через '+dur(gl)+(C.wave?" · волна "+(C.wave+1):"")+'</span>';
  else h+='<b>Трон свободен</b><span>Корону охраняет Страж. Победи его — и +4 ⭐ капают тебе каждый час</span>';
  h+='</div></div>';
  if(!C.me)h+='<button type="button" class="craftbtn b3-go" id="b3-cr"'+(R.open&&R.me.cra>0?"":" disabled")+'>👑 Бросить вызов'+(R.open?' · '+R.me.cra+'/'+R.cfg.cra:'')+'</button>';
  return h}
function hub(){if(!R)return;const M=R.me,now=Date.now();
  let h='<div class="box b3box"><div class="b3-hero">'+pic("banner.jpg","⚔️","b3-ban")+'<div class="b3-ht"><h3>Битва Трёх</h3><small>🃏 карты → 🛡 рыцарь → 🐉 дракон</small></div></div>';
  if(!R.open)h+='<div class="b3-soon">⏳ Старт 3 декабря в 11:00 по Минску. Собери Заставу заранее — первые бои начнутся сразу!</div>';
  h+=crownBox();
  h+='<div class="b3-btns"><button type="button" class="b3-b" id="b3-raid"'+(R.open?"":" disabled")+'><i>⚔️</i><b>Набег</b><small>'+M.att+' из '+R.cfg.att+'</small></button>'+
     '<button type="button" class="b3-b" id="b3-set"><i>'+pic("outpost.png","🏰")+'</i><b>Застава</b><small>'+(M.saved?"готова":"собери!")+'</small></button>'+
     '<button type="button" class="b3-b" id="b3-rep"><i>📜</i><b>Отчёт</b><small>'+(M.unread?'<span class="b3-dot">'+M.unread+'</span> новых':'бои')+'</small></button></div>';
  h+='<div class="b3-st"><div><b>'+M.sl+'</b><small>слава</small></div><div><b>'+M.w+'</b><small>побед</small></div><div><b>'+M.dw+'</b><small>отбито</small></div><div><b>'+M.cst+'</b><small>⭐ с короны</small></div></div>';
  if(R.kd){const K=R.kd,left=K.end-now;h+='<div class="b3-sec b3-kd"><div class="b3-h">👑 КОНКУРС «КОРОЛЬ ДНЯ» · '+(K.done?'итоги':'до 22:00 · осталось '+dur(left))+'</div><small class="b3-n">Кто дольше всех продержит Корону — 🥇 '+K.prizes[0]+' ⭐ · 🥈 '+K.prizes[1]+' ⭐ · 🥉 '+K.prizes[2]+' ⭐. Время суммируется.</small>'+
    (K.top.length?K.top.map(t=>'<div class="b3-t'+(t.me?" me":"")+'"><i>'+(["🥇","🥈","🥉"][t.i-1]||t.i+".")+'</i><b>'+esc(t.name)+'</b><em>'+dur(t.ms)+'</em></div>').join(""):'<p class="b3-n">Пока никто не держал Корону — будь первым!</p>')+
    (K.my?'<small class="b3-n">Твоё время на троне: <b>'+dur(K.my)+'</b></small>':'')+'</div>'}
  h+='<div class="b3-sec"><div class="b3-h">🏆 ТОП СЛАВЫ</div>'+(R.top.length?R.top.map(t=>'<div class="b3-t'+(t.me?" me":"")+'"><i>'+(["🥇","🥈","🥉"][t.i-1]||t.i+".")+'</i><b>'+esc(t.name)+'</b><em>'+t.sl+'</em></div>').join(""):'<p class="b3-n">Пока пусто — стань первым!</p>')+'</div>';
  h+='<details class="b3-rules"><summary>Как играть</summary><p><b>Бой из трёх актов.</b> Выиграл 2 из 3 — победа.</p><p>🃏 <b>Акт 1 — карты.</b> Три пары по очереди. 💪 Сила бьёт 🌀 Ловкость, 🌀 Ловкость — 🛡 Стойкость, 🛡 Стойкость — 💪 Силу (+30%). Класс карты — по её главным статам.</p><p>🛡 <b>Акт 2 — рыцари.</b> Три хода: Удар бьёт Хитрость, Хитрость — Защиту, Защита — Удар (+50%).</p><p>🐉 <b>Акт 3 — драконы.</b> Лёд бьёт Огонь, Огонь — Бурю, Буря — Лёд. Тактика: Натиск бьёт Хитрость, Хитрость — Оборону, Оборона — Натиск.</p><p>⚡ Кто выиграл акт — получает натиск +10% на следующий.</p><p>❄️ <b>Ледяная Королева</b> в отряде морозит карту соперника в своей паре (−25%), а её владельца Страж Короны навещает через 7 часов, а не через 5 (до 21 декабря).</p><p>🏰 <b>Застава</b> защищается, даже когда тебя нет. Отбил набег — +'+R.cfg.def.cash+' 💰. После 3 падений за день — щит до завтра.</p><p>⚔️ <b>Набег:</b> победа +'+R.cfg.win.cash+' 💰 и слава, разгром 3:0 — ×1.5. Каждая 2-я победа за день — +1 прокрутка (до '+R.cfg.spinMax+' в день). Проиграл тебе — можно отомстить бесплатно.</p><p>👑 <b>Корона</b> одна на всю игру: +1 ⭐ каждые 15 минут, пока она у тебя. Если 5 часов никто не отнял — приходит Страж Короны и с каждой волной становится сильнее.</p></details>';
  h+='<button type="button" class="ghost" id="b3-x">Закрыть</button></div>';
  sh().innerHTML=h;$("b3-x").onclick=closeModal;$("b3-set").onclick=setupV;$("b3-rep").onclick=repV;
  $("b3-raid").onclick=findV;const cr=$("b3-cr");if(cr)cr.onclick=()=>planV(null,1)}
/* ---------- Застава ---------- */
function movesHtml(m,t){let h='<div class="b3-sec"><div class="b3-h">🛡 ХОДЫ РЫЦАРЯ</div>';
  for(let i=0;i<3;i++)h+='<div class="b3-mv" data-r="'+i+'"><i>'+(i+1)+'</i>'+Object.keys(MV).map(k=>'<button type="button" data-m="'+k+'" class="'+(m[i]===k?"on":"")+'">'+MV[k]+'</button>').join("")+'</div>';
  h+='</div><div class="b3-sec"><div class="b3-h">🐉 ТАКТИКА ДРАКОНА</div><div class="b3-tac">'+Object.keys(TAC).map(k=>'<button type="button" data-t="'+k+'" class="'+(t===k?"on":"")+'">'+TAC[k]+'</button>').join("")+'</div></div>';return h}
function bindMoves(st,redraw){sh().querySelectorAll(".b3-mv button").forEach(b=>b.onclick=()=>{st.m[+b.closest(".b3-mv").dataset.r]=b.dataset.m;redraw()});
  sh().querySelectorAll(".b3-tac button").forEach(b=>b.onclick=()=>{st.t=b.dataset.t;redraw()})}
function setupV(){const st={c:R.sel.slice(0,3),m:R.m.slice(),t:R.t};
  const draw=()=>{const byId=new Map(R.cards.map(c=>[c.id,c]));
    let h='<div class="box b3box"><div class="b3-top"><button type="button" class="b3-back" id="b3-bk">‹</button><h3>🏰 Застава</h3></div><p class="b3-n">Этот отряд защищает тебя, пока ты не в игре. Порядок карт важен: соперник видит твои карты, но не знает, кто выйдет первым.</p>';
    h+='<div class="b3-sec"><div class="b3-h">🃏 ПОРЯДОК КАРТ</div><div class="b3-row">'+[0,1,2].map(i=>'<div class="b3-slot"><i>'+(i+1)+'</i>'+card(byId.get(st.c[i]),i," sel")+'</div>').join("")+'</div><small class="b3-n">Нажми карту ниже — она встанет в следующий слот</small></div>';
    h+='<div class="b3-grid">'+R.cards.map(c=>card(c,c.id,st.c.includes(c.id)?" on":"")).join("")+'</div>';
    h+=movesHtml(st.m,st.t)+'<button type="button" class="craftbtn" id="b3-save">💾 Сохранить Заставу</button></div>';
    sh().innerHTML=h;$("b3-bk").onclick=hub;
    let nx=0;sh().querySelectorAll(".b3-grid .b3c").forEach(el=>el.onclick=()=>{const id=+el.dataset.i;if(st.c.includes(id))return;st.c[nx%3]=id;nx++;draw()});
    sh().querySelectorAll(".b3-slot .b3c").forEach(el=>el.onclick=()=>{const i=+el.dataset.i;if(i>0){[st.c[i-1],st.c[i]]=[st.c[i],st.c[i-1]];draw()}});
    bindMoves(st,draw);
    $("b3-save").onclick=async()=>{if(busy)return;busy=true;try{const r=await act("b3_setup",st);if(r){toast("🏰 Застава сохранена");await load();hub()}}finally{busy=false}}};
  if(!R.cards.length){sh().innerHTML='<div class="box b3box"><h3>🏰 Застава</h3><p class="b3-n">Нужны свободные карты (не на рынке и не в походе).</p><button type="button" class="ghost" id="b3-bk">Назад</button></div>';$("b3-bk").onclick=hub;return}
  draw()}
/* ---------- набег: выбор соперника ---------- */
async function findV(keep){if(busy)return;busy=true;let r;try{r=await act("b3_find",keep?{keep:1}:{},20000)}finally{busy=false}if(!r)return;
  let h='<div class="box b3box"><div class="b3-top"><button type="button" class="b3-back" id="b3-bk">‹</button><h3>⚔️ Набег</h3></div><p class="b3-n">Выбери Заставу. Карты соперника видны, но порядок — секрет.</p>';
  if(!r.list.length)h+='<p class="b3-n">Соперников рядом нет — попробуй позже.</p>';
  r.list.forEach((o,i)=>{const lv=o.rr<.9?["🟢","слабее"]:o.rr>1.1?["🔴","сильнее"]:["🟡","равный"];
    h+='<div class="b3-op"><div class="b3-op-h"><b>'+esc(o.name)+'</b><small>'+lv[0]+' '+lv[1]+'</small></div><div class="b3-row sm">'+o.c.map(c=>card(c)).join("")+'</div><div class="b3-op-f"><span>🛡 '+o.kp+'</span><span>🐉 '+(o.dp?o.dp+(o.de?" · "+EL[o.de]:""):"нет дракона")+'</span><button type="button" class="craftbtn" data-o="'+i+'">⚔️ Напасть</button></div></div>'});
  h+='<button type="button" class="ghost" id="b3-rf">🔄 Других соперников</button></div>';
  sh().innerHTML=h;$("b3-bk").onclick=hub;$("b3-rf").onclick=()=>findV(0);
  sh().querySelectorAll("[data-o]").forEach(b=>b.onclick=()=>planV(r.list[+b.dataset.o],0))}
/* ---------- план боя ---------- */
function planV(op,crown,rv,rvName){plan={op,crown,rv,ord:[0,1,2],m:R.m.slice(),t:R.t};let pick=-1;
  const draw=()=>{const C=CR||R.crown,mine=R.sq.c;
    let h='<div class="box b3box"><div class="b3-top"><button type="button" class="b3-back" id="b3-bk">‹</button><h3>'+(crown?"👑 Бой за Корону":rv?"🔥 Месть":"⚔️ План боя")+'</h3></div>';
    if(crown)h+='<div class="b3-vs">'+(C.uid>0?'Против короля <b>'+esc(C.name)+'</b> — его Застава защищается сама':pic("guard.png","🗿","b3-gd")+'<span>Против <b>Стража Короны</b> — он равен тебе по силе, но ходит непредсказуемо</span>')+'</div>';
    else if(op)h+='<div class="b3-sec"><div class="b3-h">ЗАСТАВА: '+esc(op.name)+' (порядок скрыт)</div><div class="b3-row sm">'+op.c.map(c=>card(c)).join("")+'</div><small class="b3-n">🛡 рыцарь '+op.kp+' · 🐉 '+(op.dp?op.dp+(op.de?" "+EL[op.de]:""):"нет дракона")+'</small></div>';
    else if(rv)h+='<div class="b3-vs">Отомсти <b>'+esc(rvName||"обидчику")+'</b> — бесплатно, не тратит набег</div>';
    h+='<div class="b3-sec"><div class="b3-h">🃏 ТВОЙ ПОРЯДОК</div><div class="b3-row">'+plan.ord.map((k,i)=>'<div class="b3-slot"><i>'+(i+1)+'</i>'+card(mine[k],i,pick===i?" pick":"")+'</div>').join("")+'</div><small class="b3-n">Нажми две карты, чтобы поменять их местами</small></div>';
    h+=movesHtml(plan.m,plan.t)+'<button type="button" class="craftbtn b3-fight" id="b3-go">⚔️ В БОЙ!</button></div>';
    sh().innerHTML=h;$("b3-bk").onclick=()=>op?findV(1):crown?hub():repV();
    sh().querySelectorAll(".b3-slot .b3c").forEach(el=>el.onclick=()=>{const i=+el.dataset.i;if(pick<0){pick=i}else{[plan.ord[pick],plan.ord[i]]=[plan.ord[i],plan.ord[pick]];pick=-1}draw()});
    bindMoves(plan,draw);$("b3-go").onclick=go};
  draw()}
async function go(){if(busy)return;busy=true;const P={ord:plan.ord,m:plan.m,t:plan.t};
  if(plan.crown)P.to="crown";else if(plan.rv)P.rv=plan.rv;else P.to=plan.op.uid;
  let r;try{r=await act("b3_attack",P,25000)}finally{busy=false}if(!r)return;try{hap&&hap("heavy")}catch(e){}fightV(r)}
/* ---------- бой: три акта по очереди ---------- */
function fightV(r){const A=r.R.acts,me=r.me,op=r.op;let skip=false,tm=[];
  let h='<div class="box b3box b3-fightbox"><div class="b3-fh"><b>'+esc(me.name)+'</b><span>VS</span><b>'+esc(op.name)+'</b></div><div class="b3-score" id="b3-sc">0 : 0</div><div id="b3-log"></div><div id="b3-end"></div><button type="button" class="ghost" id="b3-skip">⏩ Пропустить</button></div>';
  sh().innerHTML=h;const log=$("b3-log");let sa=0,sd=0;
  const steps=[];
  const actHead=(n,img,fb,t)=>'<div class="b3-act">'+pic(img,fb,"b3-ai")+'<div><small>АКТ '+n+'</small><b>'+t+'</b></div></div>';
  steps.push(()=>actHead(1,"act1.png","🃏","Карты"));
  A[0].r.forEach((x,i)=>steps.push(()=>'<div class="b3-pair '+(x[2]?"w":"l")+'">'+card(me.c[i])+'<div class="b3-pv"><b>'+x[0]+'</b><i>'+(x[4]?"❄️":x[3]>0?"⚡":x[3]<0?"💢":"⚔️")+'</i><b>'+x[1]+'</b></div>'+card(op.c[i])+'</div>'));
  const res=(w,i)=>()=>{if(w)sa++;else sd++;$("b3-sc").textContent=sa+" : "+sd;return '<div class="b3-ar '+(w?"w":"l")+'">'+(w?"✅ Акт "+i+" твой!":"❌ Акт "+i+" за соперником")+(i<3?" · натиск +10% "+(w?"тебе":"ему"):"")+'</div>'};
  steps.push(res(A[0].w,1));
  steps.push(()=>actHead(2,"act2.png","🛡","Рыцари"));
  A[1].r.forEach(x=>steps.push(()=>'<div class="b3-rd '+(x[2]?"w":"l")+'"><span>'+MV[x[3]]+'</span><b>'+x[0]+' : '+x[1]+'</b><span>'+MV[x[4]]+'</span></div>'));
  steps.push(res(A[1].w,2));
  steps.push(()=>actHead(3,"act3.png","🐉","Драконы")+'<div class="b3-rd i"><span>'+(A[2].ea?EL[A[2].ea]:"—")+'<br>'+TAC[A[2].ta]+'</span><b>'+(A[2].el>0?"стихия ⚡ ":A[2].el<0?"стихия 💢 ":"")+(A[2].tw>0?"тактика ⚡":A[2].tw<0?"тактика 💢":"")+'</b><span>'+(A[2].ed?EL[A[2].ed]:"—")+'<br>'+TAC[A[2].td]+'</span></div>');
  if(!me.dp||!op.dp)steps.push(()=>'<div class="b3-rd i"><span>🐉</span><b>'+(!me.dp&&!op.dp?"Драконов нет — акт за защитником":!me.dp?"У тебя нет дракона":"У соперника нет дракона")+'</b><span>🐉</span></div>');
  else   A[2].r.forEach(x=>steps.push(()=>'<div class="b3-rd '+(x[2]?"w":"l")+'"><span>🐉</span><b>'+x[0]+' : '+x[1]+'</b><span>🐉</span></div>'));
  steps.push(res(A[2].w,3));
  const fin=()=>{const W=r.R.win,rw=r.rw||{};let e='<div class="b3-fin '+(W?"w":"l")+'">'+(W?(r.crown?pic("crown.png","👑","b3-cic")+"<h2>КОРОНА ТВОЯ!</h2><p>+4 ⭐ каждый час, пока её не отнимут. Через 5 часов придёт Страж — держи Заставу сильной!</p>":"<h2>"+(rw.tri?"РАЗГРОМ 3:0!":"ПОБЕДА!")+"</h2>"):"<h2>ПОРАЖЕНИЕ</h2><p>Поменяй порядок карт или ходы — и снова в бой!</p>");
    const g=[];if(rw.cash)g.push("+"+rw.cash+" 💰");if(rw.sl)g.push((rw.sl>0?"+":"")+rw.sl+" славы");if(rw.sp)g.push("+"+rw.sp+" прокрутка 🎁");if(rw.ink)g.push("+"+rw.ink+" ✒️ ключ");
    e+=(g.length?'<div class="b3-rw">'+g.join(" · ")+'</div>':"")+'</div><button type="button" class="craftbtn" id="b3-again">'+(r.crown?"👑 К Короне":"⚔️ Ещё набег")+'</button><button type="button" class="ghost" id="b3-hub">В лагерь</button>';
    $("b3-end").innerHTML=e;$("b3-skip").remove();try{hap&&hap(W?"success":"error")}catch(x){}
    $("b3-again").onclick=async()=>{await load();r.crown?hub():findV(0)};$("b3-hub").onclick=async()=>{await load();hub()};try{if(typeof renderAll==="function")closeModal.dirty=1}catch(x){}};
  let i=0;const next=()=>{if(i>=steps.length)return fin();const d=document.createElement("div");d.className="b3-st-in";d.innerHTML=steps[i++]();log.appendChild(d);if(!skip){d.scrollIntoView({block:"nearest",behavior:"smooth"});tm.push(setTimeout(next,i===1||/АКТ/.test(d.innerHTML)?900:650))}else next()};
  $("b3-skip").onclick=()=>{skip=true;tm.forEach(clearTimeout);next()};next()}
/* ---------- отчёт ---------- */
async function repV(){if(busy)return;busy=true;let r;try{r=await act("b3_rep",{},15000)}finally{busy=false}if(!r)return;
  let h='<div class="box b3box"><div class="b3-top"><button type="button" class="b3-back" id="b3-bk">‹</button><h3>📜 Отчёт Заставы</h3></div>';
  if(!r.list.length)h+='<p class="b3-n">Пока боёв не было. Твоя Застава ждёт гостей 🏰</p>';
  r.list.forEach(x=>{const t=new Date(x.t+3*36e5).toISOString().slice(11,16);
    h+='<div class="b3-lg '+(x.won?"w":"l")+(x.isNew?" new":"")+'"><i>'+(x.crown===2?"🗿":x.crown?"👑":x.def?"🏰":"⚔️")+'</i><div><b>'+(x.def?(x.crown===2?"Страж Короны напал":esc(x.who)+" напал"+(x.crown?" за Корону":"")):(x.crown?"Ты бросил вызов: ":"Ты напал: ")+esc(x.who))+'</b><small>'+t+' · '+(x.won?"победа":"поражение")+(x.def&&x.won&&x.dr?" · +"+x.dr+" 💰":"")+'</small></div>'+(x.rv?'<button type="button" class="craftbtn" data-rv="'+x.id+'" data-n="'+esc(x.who)+'">🔥 Месть</button>':'')+'</div>'});
  h+='</div>';sh().innerHTML=h;$("b3-bk").onclick=async()=>{await load();hub()};
  sh().querySelectorAll("[data-rv]").forEach(b=>b.onclick=()=>planV(null,0,+b.dataset.rv,b.dataset.n))}
/* ---------- вход: карточка во вкладке «Бой», корона в «Важно», баннер ---------- */
async function crownPoll(){if(typeof S==="undefined"||!S||typeof ONLINE!=="undefined"&&!ONLINE)return;if(CR&&Date.now()-CR.at<60e3)return;
  try{const r=await act("b3_cr",{},10000);if(r&&r.crown){CR=r.crown;CR.at=Date.now();b3Entry()}}catch(e){}}
function crownLine(){const C=CR;if(!C)return "";return C.uid>0?(C.me?"👑 Ты король! +4 ⭐ в час":"👑 "+esc(C.name)+" · правит "+dur(Date.now()-C.since)):"👑 Трон свободен — победи Стража"}
function b3Entry(){const sec=$("sec-duel");if(!sec)return;let E=$("b3-entry");
  if(!E){E=document.createElement("button");E.type="button";E.id="b3-entry";E.className="b3-entry";E.onclick=()=>b3Open();sec.prepend(E)}else if(sec.firstElementChild!==E)sec.prepend(E);
  const on=Date.now()>=B3_START;E.innerHTML=pic("banner.jpg","⚔️","b3-eb")+'<span><b>Битва Трёх</b><small>'+(on?(crownLine()||"карты → рыцарь → дракон"):"старт 3.12 в 11:00 · собери Заставу")+'</small></span><em>›</em>'}
function b3Bar(){const sp=$("sec-spin");if(!sp||typeof S==="undefined"||!S)return;const now=Date.now();
  if(now<B3_START||now>=B3_BAR_END){$("b3-slide")&&$("b3-slide").remove();return}
  try{if(typeof EVENT_BARS!=="undefined"&&!EVENT_BARS.includes("b3-slide"))EVENT_BARS.unshift("b3-slide")}catch(e){}
  let b=$("b3-slide");if(!b){b=document.createElement("button");b.type="button";b.id="b3-slide";b.className="lot-bar b3-bar";b.onclick=()=>b3Open();sp.insertBefore(b,sp.firstChild);if(typeof evCar==="function")evCar()}
  const t='<i aria-hidden="true">👑</i><span><b>Битва Трёх</b><small>'+(crownLine()||"забери Корону: +4 ⭐ в час")+'</small></span><em aria-hidden="true">›</em>';if(b.innerHTML!==t)b.innerHTML=t}
/* «❗ Важно»: строка про Корону */
if(typeof nowItems==="function"){const _ni=nowItems;nowItems=function(){const L=_ni.apply(this,arguments);try{if(Date.now()>=B3_START&&CR){const C=CR;
  L.unshift({k:"b3",ic:"👑",t:C.uid>0?(C.me?"Ты король! +4 ⭐/час":"Король: "+C.name):"Корона свободна!",s:C.me?"Страж придёт через "+dur(C.gs+5*36e5-Date.now()):"забери Корону · +4 ⭐ в час",c:"#d09a0a,#7a1a8a",hot:!C.me,em:C.me?"":"!"})}}catch(e){}return L}}
setInterval(()=>{try{b3Entry();b3Bar();if(Date.now()>=B3_START)crownPoll()}catch(e){}},3000);
{const q=(()=>{try{return new URLSearchParams(location.search).get("startapp")||(tg&&tg.initDataUnsafe&&tg.initDataUnsafe.start_param)||""}catch(e){return ""}})();
 if(q==="b3"){const tm=setInterval(()=>{if(typeof S==="undefined"||!S||$("boot"))return;clearInterval(tm);b3Open()},500)}}
})();
