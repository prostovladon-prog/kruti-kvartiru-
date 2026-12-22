/* 🏆 Конкурс аватарок 08.12 (08:00–22:00 Минск): вопрос «Участвуешь?» при входе (кроме новичков), предупреждение при отказе,
   второй (последний) шанс через 2 часа. Места: «Ещё», плашка на экране крутилки, блок внизу главного экрана. */
(function(){
const START=Date.UTC(2026,11,15,5),END=Date.UTC(2026,11,15,19);
let D=null,last=0,busy=false,asked="";
const esc=s=>typeof escH==="function"?escH(s):String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const left=ms=>{ms=Math.max(0,ms);const h=Math.floor(ms/36e5),m=Math.floor(ms%36e5/6e4);return h?h+" ч "+m+" мин":m+" мин"};
const near=()=>Date.now()>=START-3*36e5&&Date.now()<Date.UTC(2026,11,16,22);
const live=()=>Date.now()>=START&&Date.now()<END;
async function load(force){if(typeof ONLINE!=="undefined"&&!ONLINE||!near())return null;if(!force&&D&&Date.now()-last<60e3)return D;
  const _t=toast;toast=()=>{};let r=null;try{r=await act("pc3_get",{},15000)}finally{toast=_t}if(r){D=r;last=Date.now()}return D}
async function call(a,p){const r=await act(a,p||{},15000);if(r){D=r;last=Date.now();paint()}return r}
const prizes=()=>'<div class="tk-pr"><div><small>1 место</small><b>700 ⭐</b></div><div><small>2 место</small><b>300 ⭐</b></div><div><small>3 место</small><b>200 ⭐</b></div><div><small>4 место</small><b>100 ⭐</b></div><div><small>5 место</small><b>100 ⭐</b></div></div>';
const step=(n,t,b)=>'<div class="pc-step"><i>'+n+'</i><div><b>'+t+'</b>'+(b?'<small>'+b+'</small>':'')+'</div></div>';
/* ---------- вопрос «Участвуешь?» ---------- */
function askView(second){const m=$("modal"),sh=$("msheet");m.hidden=false;
  sh.innerHTML='<div class="box nickbox tkbox pc3-ask"><small class="tk-k">'+(second?"ПОСЛЕДНИЙ ШАНС":"ТОЛЬКО СЕГОДНЯ · ДО 22:00")+'</small><h3>🏆 Конкурс аватарок на 1400 ⭐</h3>'+prizes()+
   '<p class="cln">Поставь аватарку «Воины Эпох» и добавь <b>@VoinyEpohBot</b> в имя или «О себе» — и ты в розыгрыше. Победителей выберем случайно после 22:00.</p>'+
   (second?'<p class="pc3-warn">⚠️ Ты уже отказался. Это второй и последний вопрос: если снова откажешься, участвовать в конкурсе будет нельзя.</p>':'')+
   '<p class="pc3-q"><b>Участвуешь в конкурсе?</b></p><button type="button" class="craftbtn" id="pc3-yes">✅ Да, участвую</button><button type="button" class="ghost" id="pc3-no">'+(second?"Нет, окончательно":"Нет")+'</button></div>';
  $("pc3-yes").onclick=async()=>{$("pc3-yes").disabled=true;const r=await call("pc3_answer",{yes:1});if(!r){$("pc3-yes").disabled=false;return}try{hapN("success")}catch(e){}openView()};
  $("pc3-no").onclick=()=>warnView(second)}
function warnView(second){const sh=$("msheet");
  sh.innerHTML='<div class="box nickbox pc3-ask"><h3>⚠️ Точно отказываешься?</h3><p class="pc3-warn">'+(second?"Это окончательно: после этого подать заявку в конкурс аватарок на 1400 ⭐ будет нельзя до самого конца.":"Если откажешься — участвовать в конкурсе ты не сможешь. Передумать получится только один раз: через пару часов мы спросим ещё.")+'</p>'+
   '<button type="button" class="craftbtn" id="pc3-back">✅ Всё-таки участвую</button><button type="button" class="ghost" id="pc3-sure">Да, отказываюсь</button></div>';
  $("pc3-back").onclick=async()=>{$("pc3-back").disabled=true;const r=await call("pc3_answer",{yes:1});if(!r){$("pc3-back").disabled=false;return}openView()};
  $("pc3-sure").onclick=async()=>{$("pc3-sure").disabled=true;const r=await call("pc3_answer",{no:1});if(!r){$("pc3-sure").disabled=false;return}closeModal();
    toast(second?"Ты отказался от конкурса аватарок":"Хорошо. Если передумаешь — через пару часов спросим ещё раз")}}
/* ---------- окно конкурса ---------- */
function view(){const t=D;if(!t)return;const sh=$("msheet"),pre=t.now<t.start,ended=t.now>=t.end,no=t.ans==="no"||t.ans==="no1";
  let act2;
  if(t.status)act2='<p class="pc-ok"><b>✅ Профиль подтверждён — ты участвуешь!</b><br><small>Не убирай аватарку и отметку до розыгрыша.</small></p>';
  else if(pre)act2='<p>Конкурс начнётся 15 декабря в 8:00 по Минску. Аватарку можно сделать уже сейчас.</p>';
  else if(ended)act2='<p>Приём заявок завершён.</p>';
  else if(t.ans==="yes")act2='<button type="button" class="craftbtn" id="pc3-join">✅ Проверить профиль</button>';
  else if(t.second)act2='<button type="button" class="craftbtn" id="pc3-ask">🏆 Последний шанс — участвую?</button>';
  else if(t.ans==="no")act2='<p class="pc3-warn">Ты отказался от участия — в этом конкурсе заявку подать уже нельзя.</p>';
  else if(t.ans==="no1")act2='<p class="pc3-warn">Ты отказался от участия. Ещё один шанс будет '+(t.again&&t.again<t.end-30*60e3?"через "+left(t.again-t.now):"— увы, до конца уже не успеть")+'.</p>';
  else act2='<button type="button" class="craftbtn" id="pc3-ask">✅ Участвую</button>';
  sh.innerHTML='<div class="box nickbox tkbox profile-contest-box"><small class="tk-k">8 ДЕКАБРЯ · 08:00 — 22:00 · МИНСК</small><h3>🎨 Конкурс аватарок</h3>'+
    (!ended&&!pre?'<p class="cln">⏳ До конца: <b>'+left(t.end-t.now)+'</b></p>':'')+prizes()+
    step(1,"Сделай аватарку","Впиши ник, выбери героя — бот пришлёт картинку в чат")+
    '<button type="button" class="craftbtn pc-gen" id="pc3-gen">🎨 Сгенерировать аватарку</button>'+
    step(2,"Поставь её на аватарку Telegram","Настройки → Изменить профиль → Выбрать фото")+
    step(3,"Добавь @VoinyEpohBot в имя или «О себе»","")+
    '<div class="profile-contest-example"><div><small>Имя</small><b>Алексей @VoinyEpohBot</b></div><span>или</span><div><small>О себе</small><b>Играю в @VoinyEpohBot ⚔️</b></div></div>'+
    '<a class="mini2 profile-contest-settings" href="tg://settings">Открыть профиль Telegram ↗</a>'+
    step(4,"Нажми «Проверить профиль»","Бот проверит отметку @VoinyEpohBot")+act2+
    '<p><b>Участников: '+(t.participants||0)+'</b></p>'+
    '<p class="cln">Одна заявка на аккаунт. Победителей выберем случайно среди подтверждённых заявок после 22:00, перед выдачей проверим аватарку и отметку. Отказался — второй шанс будет один раз через пару часов, после второго отказа участвовать нельзя. Звёзды — на игровой баланс.</p>'+
    (t.winners?'<h4>Победители</h4>'+(t.winners.map((w,i)=>'<p>'+(i+1)+'. '+esc(w.name)+' · '+w.stars+' ⭐</p>').join("")||'<p>Нет подтверждённых заявок.</p>'):'')+
    (t.admin&&ended&&!t.winners?(t.pending&&t.pending.length?'<h4>Кандидаты (аватарки — в чате бота)</h4>'+t.pending.map((w,i)=>'<p>'+(i+1)+'. '+esc(w.name)+' <button type="button" class="mini2" data-pc3-reroll="'+(i+1)+'">Перевыбрать</button></p>').join("")+'<button type="button" class="craftbtn" id="pc3-award">Выдать призы</button>':'<button type="button" class="craftbtn" id="pc3-draw">Выбрать победителей</button>'):'')+
    '<button type="button" class="ghost" id="pc3-x">Закрыть</button></div>';
  $("pc3-x").onclick=closeModal;$("pc3-gen").onclick=()=>{if(typeof avaGenOpen==="function")avaGenOpen()};
  const run=async(b,a,p)=>{b.disabled=true;const r=await call(a,p);b.disabled=false;if(r&&!$("modal").hidden)view()};
  if($("pc3-join"))$("pc3-join").onclick=()=>run($("pc3-join"),"pc3_join");
  if($("pc3-ask"))$("pc3-ask").onclick=()=>askView(!!t.second);
  if($("pc3-draw"))$("pc3-draw").onclick=()=>{if(confirm("Выбрать 3 кандидатов? Их аватарки придут тебе в чат бота."))run($("pc3-draw"),"pc3_draw")};
  if($("pc3-award"))$("pc3-award").onclick=()=>{if(confirm("Выдать призы этим трём игрокам?"))run($("pc3-award"),"pc3_award")};
  sh.querySelectorAll("[data-pc3-reroll]").forEach(b=>b.onclick=()=>{if(confirm("Перевыбрать "+b.dataset.pc3Reroll+" место?"))run(b,"pc3_reroll",{place:+b.dataset.pc3Reroll})})}
async function openView(){$("modal").hidden=false;view()}
async function pc3Open(){if(typeof ONLINE!=="undefined"&&!ONLINE){toast("Открой игру через Telegram");return}if(busy)return;busy=true;
  try{if(!await load(true)){toast("Конкурс сейчас недоступен");return}}finally{busy=false}
  if(D.ask||D.second)return askView(!!D.second);openView()}
window.pc3Open=pc3Open;
/* генератор аватарок возвращает «назад» в окно конкурса — пока идёт этот конкурс, ведём в него */
if(typeof profileContestOpen==="function"){const _po=profileContestOpen;profileContestOpen=function(){if(near()&&D)return pc3Open();return _po.apply(this,arguments)}}
/* ---------- места показа ---------- */
function sub(){const t=D;if(!t)return"";if(t.status)return"✅ ты участвуешь · розыгрыш после 22:00";if(t.ans==="no")return"ты отказался от участия";
  if(t.ans==="yes")return"осталось нажать «Проверить профиль»";if(!live())return Date.now()<START?"старт в 8:00 по Минску":"итоги после 22:00";return"1400 ⭐ · до 22:00 · ещё "+left(END-Date.now())}
function bar(){const sp=$("sec-spin");if(!sp||typeof S==="undefined"||!S)return;let b=$("pc3-slide");
  if(!D||!near()){if(b)b.remove();return}
  try{if(typeof EVENT_BARS!=="undefined"&&!EVENT_BARS.includes("pc3-slide"))EVENT_BARS.unshift("pc3-slide")}catch(e){}
  if(!b){b=document.createElement("button");b.type="button";b.id="pc3-slide";b.className="lot-bar pc3-bar";b.onclick=()=>pc3Open();sp.insertBefore(b,sp.firstChild);if(typeof evCar==="function")evCar()}
  const t='<i aria-hidden="true">🎨</i><span><b>Конкурс аватарок · 1400 ⭐</b><small>'+esc(sub())+'</small></span><em aria-hidden="true">›</em>';if(b.innerHTML!==t)b.innerHTML=t}
function mainBox(){const anchor=$("chal");if(!anchor||typeof S==="undefined"||!S)return;let box=$("pc3-main");
  if(!D||!near()){if(box)box.remove();return}
  if(!box){box=document.createElement("div");box.id="pc3-main";box.className="chal pc3-main";anchor.parentNode.insertBefore(box,anchor);box.addEventListener("click",e=>{if(e.target.closest("button"))pc3Open()})}
  const t=D,h='<div class="chal-h"><span>🎨 КОНКУРС АВАТАРОК</span><b>'+(live()?left(END-Date.now()):Date.now()<START?"с 8:00":"ИТОГИ")+'</b></div>'+
   '<div class="chal-t">Аватарка «Воины Эпох» + @VoinyEpohBot в имени или «О себе» — и ты в розыгрыше. Трёх победителей выберем случайно после 22:00.</div>'+
   '<div class="chal-p"><div>🥇<b>700 ⭐</b></div><div>🥈<b>300 ⭐</b></div><div>🥉<b>200 ⭐</b></div><div>4️⃣<b>100 ⭐</b></div><div>5️⃣<b>100 ⭐</b></div></div>'+
   '<div class="chal-me">'+esc(sub())+' · участников: <b>'+(t.participants||0)+'</b></div>'+
   (live()&&!t.status&&t.ans!=="no"?'<button type="button" class="craftbtn">'+(t.ans==="yes"?"✅ ПРОВЕРИТЬ ПРОФИЛЬ":"🎨 УЧАСТВОВАТЬ")+'</button>':'<button type="button" class="linkbtn">Подробнее →</button>');
  if(box.dataset.h!==h){box.dataset.h=h;box.innerHTML=h}}
function paint(){try{bar();mainBox()}catch(e){}}
/* «Ещё»: плитка в первой группе + пункт «Сейчас важно» */
try{if(near()&&typeof MENU_GROUPS!=="undefined")MENU_GROUPS[0][1].unshift({k:"pc3",ic:"🎨",n:"Конкурс 1400 ⭐",c:["#ffe066","#c03a8a"]})}catch(e){}
if(typeof menuGo==="function"){const _mg=menuGo;menuGo=function(k){if(k==="pc3"){try{menuClose()}catch(e){}return pc3Open()}return _mg.apply(this,arguments)}}
if(typeof nowItems==="function"){const _ni=nowItems;nowItems=function(){const L=_ni.apply(this,arguments);try{if(D&&live()&&!D.status&&D.ans!=="no")L.unshift({k:"pc3",ic:"🎨",t:"Конкурс аватарок · 1400 ⭐",s:sub(),c:"#c03a8a,#5a1aa0",hot:true,em:"!"})}catch(e){}return L}}
document.addEventListener("click",e=>{const el=e.target.closest&&e.target.closest('[data-nk="pc3"]');if(el){e.preventDefault();e.stopPropagation();pc3Open()}},true);
/* вопрос при входе — когда игра загрузилась и нет других окон */
function maybeAsk(){return;if(!D||!(D.ask||D.second)||!live()||asked===(D.second?"s":"f"))return;if(typeof S==="undefined"||!S||$("boot")||$("tut")||$("nks")||!$("modal").hidden)return;
  asked=D.second?"s":"f";askView(!!D.second)}
setInterval(async()=>{try{if(typeof S==="undefined"||!S||$("boot"))return;await load();paint();maybeAsk()}catch(e){}},15000);
setTimeout(async()=>{try{await load(true);paint();setTimeout(maybeAsk,2500)}catch(e){}},4500);
{const q=(()=>{try{return new URLSearchParams(location.search).get("startapp")||(tg&&tg.initDataUnsafe&&tg.initDataUnsafe.start_param)||""}catch(e){return ""}})();
 if(q==="pc3"){asked="f";const tm=setInterval(()=>{if(typeof S==="undefined"||!S||$("boot"))return;clearInterval(tm);pc3Open()},500)}}
})();
