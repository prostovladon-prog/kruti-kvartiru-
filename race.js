/* 🎟 Гонка билетов 11.12: билеты за действия в игре и за каждые 3 минуты игры.
   Главный экран не двигаем: плитка в ленте «Сейчас важно», баннер в «Ещё», окно гонки и полные правила. */
(function(){
let TKS=null,tkActT=Date.now(),tkPingAt=0;const $$=id=>document.getElementById(id);
["pointerdown","touchstart","keydown","scroll"].forEach(ev=>document.addEventListener(ev,()=>{tkActT=Date.now()},{passive:true,capture:true}));
const E=t=>String(t==null?"":t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const tkT=ms=>{ms=Math.max(0,ms);const d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5),m=Math.floor(ms%36e5/6e4),s=Math.floor(ms%6e4/1e3);return (d?d+" д ":"")+(d||h?h+" ч ":"")+(d?"":m+" мин ")+(d||h?"":s+" с")};
const NOW=()=>Date.now()+(TKS?TKS.off:0);
const tkDay=()=>{try{return new Date(TKS.end+3*36e5).getUTCDate()+[" января"," февраля"," марта"," апреля"," мая"," июня"," июля"," августа"," сентября"," октября"," ноября"," декабря"][new Date(TKS.end+3*36e5).getUTCMonth()]}catch(e){return "сегодня"}};
const phase=()=>{if(!TKS)return -1;const n=NOW();return n<TKS.start?0:n<TKS.end?1:2};
const shown=()=>TKS&&!TKS.wb&&NOW()<TKS.end+864e5;
async function ping(force){if(typeof S==="undefined"||!S||!ONLINE||document.hidden)return;const now=Date.now();if(!force&&now-tkPingAt<30e3)return;tkPingAt=now;
  try{const r=await fetch(API_URL.replace(/\/$/,"")+"/api",{method:"POST",headers:{"Content-Type":"application/json","X-Init-Data":INIT||"","X-Dev-User":DEV_USER||""},body:JSON.stringify({a:"tk_ping",p:{act:now-tkActT<3*6e4?1:0}})});const j=await r.json();
    if(j.ok){const was=TKS?TKS.n:-1;TKS=j.res;TKS.off=TKS.now-Date.now();try{window.TKS_=TKS;window.dispatchEvent(new CustomEvent("tkdata",{detail:TKS}))}catch(e){}if(was>=0&&TKS.n>was&&phase()===1)fl(TKS.n-was,TKS.wb?"❄️":"🎟");try{nowSig=""}catch(e){}if($$("tkbox"))open()}}catch(e){}}
function fl(d,ic){const e=document.createElement("div");e.className="tk-fl";e.textContent="+"+d+" "+(ic||"🎟");document.body.appendChild(e);setTimeout(()=>e.remove(),1600)}
const medal=["🥇","🥈","🥉"];
const rateTxt=r=>r===1?"×1":r===.5?"×½":r===.25?"×¼":"лимит дня";
function open(){const T=TKS;if(!T)return;const m=$$("modal"),sh=$$("msheet");m.hidden=false;const now=NOW(),st=phase();
  const ava=x=>{try{return typeof avaHTML==="function"&&x.ava?avaHTML(x.ava,"xs"):""}catch(e){return ""}};
  sh.innerHTML='<div class="box nickbox tkbox" id="tkbox"><small class="tk-k">🎟 '+tkDay().toUpperCase()+' · ДО 22:00 ПО МИНСКУ</small><h3>Гонка билетов</h3>'+
   '<div class="tk-tm">'+(st===0?'Старт через <b>'+tkT(T.start-now)+'</b>':st===1?'До финиша <b>'+tkT(T.end-now)+'</b>':'<b>Гонка завершена</b>')+'</div>'+
   '<button type="button" class="craftbtn" id="tk-rules" style="margin:6px 0">📖 Правила — как получать билеты</button>'+
   '<div class="tk-me"><div><b>'+T.n+'</b><small>твоих билетов</small></div><div><b>'+(T.rank?'#'+T.rank:'—')+'</b><small>место из '+T.cnt+'</small></div></div>'+
   '<div class="tk-pr">'+T.prizes.map((p,i)=>'<div><i>'+medal[i]+'</i><b>'+E(p)+'</b></div>').join("")+'</div>'+
   (T.fin?'<div class="tk-fin"><b>🏆 Победители</b>'+T.fin.w.map((w,i)=>'<div>'+medal[i]+' '+E(w.name)+' — '+w.n+' 🎟</div>').join("")+'</div>':'')+
   '<div class="tk-top"><b>🏁 Таблица лидеров</b>'+(T.top.length?T.top.map((x,i)=>'<div class="'+(x.me?"me":"")+'"><em>'+(medal[i]||i+1)+'</em>'+ava(x)+'<span>'+E(String(x.name).slice(0,18))+'</span><b>'+x.n+' 🎟</b></div>').join(""):'<p class="cln">Пока пусто — стань первым!</p>')+'</div>'+
   (st===1&&T.caps&&T.caps.length?'<div class="tk-how tk-caps"><b>Твои билеты сегодня</b><p class="cln">×1 — полная цена, ×½ и ×¼ — билеты идут медленнее.</p>'+T.caps.map(c=>'<div class="'+(c.rate===0?"full":"")+'"><span>'+E(c.n)+(c.unit>1?' · '+c.raw+' тапов':c.k==='tower'?' · этажей: '+Math.floor(c.raw/2):c.k==='play'?' · игр: '+Math.floor(c.raw/5):'')+'</span><small>'+c.have+' 🎟 · '+rateTxt(c.rate)+(c.next&&c.rate===1?' · ещё '+c.next+' по полной':'')+'</small></div>').join("")+'</div>':'')+
   '<p class="cln">Покупки, прокрутки, таверна и платные попытки билетов не дают — победу не купить за звёзды.</p><button type="button" class="ghost" id="tk-x">Закрыть</button></div>';
  $$("tk-x").onclick=closeModal;$$("tk-rules").onclick=rules}
function rules(){const T=TKS;if(!T)return;const m=$$("modal"),sh=$$("msheet");m.hidden=false;
  const how=(T.how||[]).map(h=>'<div><i>'+h[0]+'</i><span><b>'+E(h[1])+'</b><br><small>'+E(h[2])+'</small></span></div>').join("");
  const sec=(t,b)=>'<div class="tk-how"><b>'+t+'</b>'+b+'</div>',p=t=>'<p class="cln" style="text-align:left;margin:6px 0">'+t+'</p>';
  sh.innerHTML='<div class="box nickbox tkbox" id="tkrules"><small class="tk-k">🎟 ГОНКА БИЛЕТОВ</small><h3>📖 Правила</h3>'+
   sec("⏰ Когда",p("До <b>"+tkDay()+" 22:00</b> по Минску. Засчитываем все подходящие действия с 00:00 по Минску, включая выполненные до запуска. В 22:00 таблица замирает, призы выдаются автоматически."))+
   sec("🏆 Призы",p(T.prizes.map((v,i)=>medal[i]+" "+E(v)).join("<br>")+"<br><br>Звёзды приходят на игровой баланс, сундук — во вкладку призов. Побеждают трое с наибольшим числом билетов. При равенстве выше тот, кто набрал итоговую сумму раньше."))+
   sec("🎟 Как получать билеты",how)+
   sec("📉 Без лимитов, но с умом",p("Жёстких лимитов почти нет: играть можно сколько хочешь. Но у каждого действия есть <b>полная цена в день</b> (×1), после неё билеты идут вдвое медленнее (×½), а потом — вчетверо (×¼). Поэтому выгоднее играть разнообразно.<br><br>Свой текущий темп по каждому действию видно в окне гонки: «×1», «×½», «×¼»."))+
   sec("⏱ Билеты за время",p("+1 билет за каждые 3 минуты, когда игра открыта и ты что-то нажимаешь. Если игра свёрнута или ты ничего не делаешь больше 3 минут — время не идёт. Первые 3 часа в день — ×1, потом ×½, после 6 часов — ×¼."))+
   sec("🚫 Что НЕ даёт билетов",p("Покупки за звёзды, прокрутки и открытие карт, таверна, рынок, ставки в боях, забеги Башни по купленным ключам, лишние забеги по VIP или пропуску, платные поединки рыцаря за монеты. Победу нельзя купить — только сыграть."))+
   sec("🛡 Честная игра",p("Обычные бои — не чаще одного раза в 20 секунд. Рейтинговый бой засчитывается, только если ты сделал хотя бы один ход; с одним соперником — до 5 боёв в день. Друг засчитывается, если пришёл по твоей ссылке во время гонки, открыл 15 карт и подписан на канал и чат.<br><br>Мультиаккаунты, автокликеры и договорные бои — снятие с гонки без приза. Топ проверяется вручную перед выдачей."))+
   sec("❓ Частые вопросы",p("<b>Победа и поражение дают разное?</b> Нет, одинаково — важно играть.<br><b>VIP даёт больше билетов?</b> Нет, у всех одинаково.<br><b>Билеты сгорают?</b> Нет, счёт сохраняется до финиша.<br><b>Не начислился билет?</b> Подожди до 30 секунд — счёт обновляется. Если действие было после лимита дня (×0), билета нет.<br><b>Где моё место?</b> В окне гонки: «место из …»."))+
   '<button type="button" class="craftbtn" id="tk-back">← К гонке</button><button type="button" class="ghost" id="tk-x2">Закрыть</button></div>';
  $$("tk-back").onclick=open;$$("tk-x2").onclick=closeModal}
window.tkOpen=open;window.tkPing=ping;
/* плитка в ленте «Сейчас важно» — лента над карточкой, листается вбок, карточку не двигает */
if(typeof nowItems==="function"){const ni=nowItems;nowItems=function(){const L=ni.apply(this,arguments);try{if(shown()){const st=phase();L.unshift({k:"tk",ic:"🎟",t:"Гонка билетов",s:st===0?"старт "+tkDay():st===1?TKS.n+" 🎟 · "+(TKS.rank?"место #"+TKS.rank:"начни играть"):"итоги гонки",c:"#d02a89,#5a1a9a",hot:st===1,em:st===1&&TKS.rank&&TKS.rank<=3?medal[TKS.rank-1]:""})}}catch(e){}return L}}
/* слайд в верхней карусели (лотерея / голосование) — листается, карточку не двигает */
try{if(typeof EVENT_BARS!=="undefined"&&!EVENT_BARS.includes("tk-slide"))EVENT_BARS.push("tk-slide")}catch(e){}
function slide(){const sp=$$("sec-spin");if(!sp)return;let b=$$("tk-slide");if(!shown()){if(b){b.remove();try{evCar()}catch(e){}}return}
  const st=phase(),txt='<i>🎟</i><span><b>'+(st===0?"Гонка билетов — старт "+tkDay():st===1?"Гонка билетов: у тебя "+TKS.n+" 🎟":"Гонка билетов — итоги")+'</b><small>'+(st===0?"1 день · билеты за игру · победу не купить":st===1?(TKS.rank?"место #"+TKS.rank+" · ":"")+"до финиша "+tkT(TKS.end-NOW()):"смотри победителей")+'</small></span><em>›</em>';
  if(!b){b=document.createElement("button");b.type="button";b.id="tk-slide";b.className="lot-bar";b.style.background="linear-gradient(135deg,#d02a89,#5a1a9a)";b.onclick=()=>open();sp.appendChild(b);b.innerHTML=txt;try{evCar()}catch(e){}return}
  if(b.innerHTML!==txt)b.innerHTML=txt}
/* «Ещё»: баннер «Сейчас идёт» и переход в гонку */
{const mo=window.menuOpen;if(typeof mo==="function")window.menuOpen=menuOpen=function(){const x=mo.apply(this,arguments);try{if(shown()){const box=document.querySelector("#drw .drw-b");if(box&&!box.querySelector("[data-go=tk]")){const st=phase(),b=document.createElement("button");b.type="button";b.className="drw-ban";b.dataset.go="tk";b.style.background="linear-gradient(135deg,#d02a89,#5a1a9a)";b.innerHTML='<i>🎟</i><span><b>'+(st===2?"Итоги гонки билетов":"Сейчас идёт: Гонка билетов")+'</b><small>'+(st===1?"У тебя "+TKS.n+" 🎟 · до финиша "+tkT(TKS.end-NOW()):st===0?"Старт "+tkDay()+" · 1 день":"Смотри победителей")+'</small></span><em>›</em>';box.prepend(b)}}}catch(e){}return x};
 const mg=window.menuGo;if(typeof mg==="function")window.menuGo=menuGo=function(k){if(k!=="tk")return mg.apply(this,arguments);try{menuClose()}catch(e){}if(TKS)open();else ping(true).then(()=>{if(TKS)open()})}}
setInterval(()=>{try{ping();slide();const o=$$("tkbox");if(o&&TKS){const t=o.querySelector(".tk-tm b"),n=NOW();if(t&&n<TKS.end)t.textContent=tkT((n<TKS.start?TKS.start:TKS.end)-n)}}catch(e){}},1000);
/* после действий — быстрее обновить счёт */
{const _a=act;act=async function(name){const r=await _a.apply(this,arguments);if(r&&TKS&&phase()===1&&TKS.act&&(TKS.act[name]||["rk_get","rk_act","kn_duel"].includes(name)))setTimeout(()=>ping(true),400);return r}}
if(new URLSearchParams(location.search).get("tk")||window.Telegram?.WebApp?.initDataUnsafe?.start_param==="tk1211"||window.Telegram?.WebApp?.initDataUnsafe?.start_param==="tk"||new URLSearchParams(location.search).get("startapp")==="tk1211"){const t=setInterval(()=>{if(typeof S==="undefined"||!S||!ONLINE||$$("boot")||!shown())return;clearInterval(t);setTimeout(open,400)},500)}
/* 🎟 большой блок гонки на главной — на месте прошлого конкурса (после «Испытания») */
const HCSS=`#tkh{position:relative;overflow:hidden;border-radius:22px;margin:12px 0;padding:14px;color:#fff;background:linear-gradient(160deg,#ff3d8b 0%,#b02ad0 40%,#3a148a 75%,#160a3e 100%);box-shadow:0 0 0 3px #ffd23a,0 0 28px rgba(255,61,139,.5),0 8px 0 #0b0f22}
#tkh:before{content:"";position:absolute;inset:-40%;background:conic-gradient(from 0deg,transparent 0 20deg,rgba(255,255,255,.1) 20deg 30deg,transparent 30deg 70deg,rgba(255,255,255,.08) 70deg 80deg,transparent 80deg 130deg,rgba(255,255,255,.1) 130deg 140deg,transparent 140deg);animation:tkhr 24s linear infinite;pointer-events:none}
@keyframes tkhr{to{transform:rotate(360deg)}}#tkh>*{position:relative}
.tkh-top{display:flex;align-items:center;gap:10px}.tkh-l{flex:1}
.tkh-tag{display:inline-block;background:#0b0f22;color:#ffd23a;font-weight:900;font-size:11px;letter-spacing:2px;padding:5px 10px;border-radius:20px;border:2px solid #ffd23a}
.tkh-h{font-weight:900;font-size:30px;line-height:1;margin:8px 0 4px;text-shadow:0 3px 0 #0b0f22,0 0 18px rgba(255,210,58,.6)}.tkh-h i{font-style:normal;color:#ffd23a}
.tkh-sub{font-weight:800;font-size:13px;color:#ffe2f2}
.tkh-tk{font-size:64px;line-height:1;filter:drop-shadow(0 6px 0 #0b0f22) drop-shadow(0 0 16px #ffd23a);animation:tkhb 2s ease-in-out infinite}@keyframes tkhb{50%{transform:rotate(-10deg) scale(1.08)}}
.tkh-tm{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}.tkh-tm b{background:#0b0f22;color:#ffd23a;border:2px solid rgba(255,210,58,.6);border-radius:10px;padding:5px 10px;font-weight:900;font-size:15px}
.tkh-me{display:grid;grid-template-columns:1fr 1fr;gap:8px}.tkh-me div{background:rgba(11,15,34,.55);border:2px solid rgba(255,255,255,.18);border-radius:14px;padding:8px;text-align:center}.tkh-me b{display:block;font-size:26px;font-weight:900;color:#ffd23a}.tkh-me small{font-size:11px;font-weight:800;opacity:.85}
.tkh-pz{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:8px 0}.tkh-pz div{background:rgba(255,255,255,.12);border-radius:12px;padding:6px 4px;text-align:center;font-size:11px;font-weight:800;line-height:1.2}.tkh-pz em{display:block;font-style:normal;font-size:20px}
.tkh-ld{background:rgba(11,15,34,.5);border-radius:14px;padding:6px 10px;font-size:13px;font-weight:800}.tkh-ld div{display:flex;justify-content:space-between;padding:3px 0}.tkh-ld .me{color:#ffd23a}
.tkh-b{display:block;width:100%;margin-top:8px;border:0;border-radius:14px;padding:12px;font:inherit;font-weight:900;font-size:16px;color:#1a0e00;background:linear-gradient(135deg,#ffd23a,#ff9a1a);box-shadow:0 5px 0 #8a4a00}
.tkh-b.r{background:rgba(255,255,255,.14);color:#fff;box-shadow:none;font-size:14px;padding:9px}`;
function hero(){const sec=$$("sec-spin");let b=$$("tkh");if(!sec||!TKS||!shown()){if(b)b.remove();return}
 if(!$$("tkh-css")){const c=document.createElement("style");c.id="tkh-css";c.textContent=HCSS;document.head.appendChild(c)}
 if(!b){b=document.createElement("div");b.id="tkh";const a=$$("chal");if(a&&a.parentNode)a.after(b);else sec.appendChild(b)}
 const T=TKS,st=phase(),tm=st===0?"старт через "+tkT(T.start-NOW()):st===1?"до финиша "+tkT(T.end-NOW()):"гонка завершена";
 const top=(T.top||[]).slice(0,3);
 b.innerHTML=`<div class="tkh-top"><div class="tkh-l"><span class="tkh-tag">🎟 ${st===2?"ИТОГИ":"ИДЁТ СЕЙЧАС"}</span><div class="tkh-h">ГОНКА<br><i>БИЛЕТОВ</i></div><div class="tkh-sub">Играй — копи билеты — забирай призы</div></div><div class="tkh-tk">🎟</div></div>
 <div class="tkh-tm"><b id="tkh-tm">⏳ ${tm}</b></div>
 <div class="tkh-me"><div><b>${T.n}</b><small>твоих билетов</small></div><div><b>${T.rank?"#"+T.rank:"—"}</b><small>место из ${T.cnt}</small></div></div>
 <div class="tkh-pz">${(T.prizes||[]).slice(0,3).map((p,i)=>`<div><em>${medal[i]}</em>${E(p)}</div>`).join("")}</div>
 ${top.length?`<div class="tkh-ld">${top.map((x,i)=>`<div class="${x.me?"me":""}"><span>${medal[i]} ${E(String(x.name).slice(0,16))}</span><b>${x.n} 🎟</b></div>`).join("")}</div>`:""}
 <button type="button" class="tkh-b" id="tkh-go">${st===2?"🏆 Смотреть победителей":"🎟 Открыть гонку"}</button><button type="button" class="tkh-b r" id="tkh-ru">📖 Правила — как получать билеты</button>`;
 $$("tkh-go").onclick=()=>open();$$("tkh-ru").onclick=()=>{try{rules()}catch(e){open()}}}
setInterval(()=>{try{const t=$$("tkh-tm");if(!$$("tkh")||(TKS&&$$("tkh").dataset.s!==String(TKS.n)+"|"+TKS.rank)){hero();const h=$$("tkh");if(h&&TKS)h.dataset.s=String(TKS.n)+"|"+TKS.rank}else if(t&&TKS){const st=phase();t.textContent="⏳ "+(st===0?"старт через "+tkT(TKS.start-NOW()):st===1?"до финиша "+tkT(TKS.end-NOW()):"гонка завершена")}}catch(e){}},1000);
})();
