/* 🏠 21.12: компактный главный экран.
   • Над картой одна строка: тонкая карусель событий + маленькие кнопки «Деревня · LIVE · Важно»; верхняя плашка «Сегодня» и подсказка «можно тапать» убраны.
   • Зимняя битва — одной строкой (полный блок открывается по нажатию).
   • Плитки (Задания, Колесо, Пропуск, Дракон), Лагерь, Аукцион, Карта мира, Сокровищница, Снегурочка, Щелкунчик и чат — в панели «⚡ Быстрые разделы»,
     которая открывается круглой кнопкой ⚡ на месте старой кнопки чата. Сундук «−50%» переехал на левую сторону от цены.
   Ничего не удалено: исходные блоки остаются в странице (скрыты) и продолжают обновляться своим кодом — панель берёт их текст и нажимает их же. */
(function(){
const css=document.createElement("style");css.textContent=`
#sec-spin .td-pin,#sec-spin>.hint{display:none!important}
#cb-box[hidden]{display:none!important}
#sec-spin #ev-car{margin-bottom:8px!important}
#sec-spin #ev-car .lot-bar{min-height:0!important;padding:7px 10px!important;border-radius:14px!important;gap:8px!important}
#sec-spin #ev-car .lot-bar>i{font-size:18px!important}
#sec-spin #ev-car .lot-bar b{font-size:12.5px!important;line-height:1.2!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}
#sec-spin #ev-car .lot-bar small{display:none!important}
#sec-spin #ev-car .lot-bar span{min-width:0}

#sec-spin #ev-car .ev-tr>* small{display:none!important}
#sec-spin #ev-car .ev-tr>*>i:first-child{font-size:22px!important;line-height:1!important;flex:0 0 auto;width:26px;text-align:center;font-style:normal}
#sec-spin #ev-car .ev-tr>* b{font-size:12.5px!important;line-height:1.2!important;white-space:nowrap!important;overflow:hidden;text-overflow:ellipsis;display:block}
#sec-spin #ev-car .ev-tr>*>span{flex:1;min-width:0;overflow:hidden}
#sec-spin #ev-car .ev-tr>*>em{font-size:18px!important;flex:0 0 auto;font-style:normal;opacity:.85}
#sec-spin #ev-car .wbs-bar{background:linear-gradient(90deg,#6a1a0c,#b8360e)!important}
#sec-spin #cx-row,#sec-spin #cx-row .cx-chip{overflow:visible!important}
#sec-spin #cx-row .cx-chip{height:40px!important;width:46px!important;flex:0 0 46px!important;background:linear-gradient(180deg,#2a2160,#160f38)!important;border:2px solid #ffd23f!important;box-shadow:0 2px 8px rgba(0,0,0,.35)}
#sec-spin #cx-row .cx-chip::before{font-size:21px}
#sec-spin #ev-car .ev-dots{margin-top:-6px!important;position:relative;z-index:2;pointer-events:none}
#sec-spin #cx-row{display:none!important;margin:0 12px 10px auto!important;width:max-content!important;justify-content:flex-end!important;gap:5px!important;position:relative;z-index:3;height:40px}
#sec-spin #cx-row .cx-chip{position:relative;width:42px!important;height:42px!important;min-width:0!important;padding:0!important;font-size:0!important;flex:0 0 42px!important;display:grid;place-items:center;border-radius:13px!important}
#sec-spin #cx-row .cx-chip::before{content:attr(data-ic);font-size:19px;line-height:1}
#sec-spin #cx-row .cx-chip b{position:absolute;top:-7px;right:-7px;z-index:2;font:900 10.5px/16px system-ui,sans-serif!important;min-width:20px;height:20px;padding:0 5px!important;border-radius:10px!important;background:linear-gradient(180deg,#ff4d6d,#e0123f)!important;color:#fff;border:2px solid #fff;box-shadow:0 2px 5px rgba(0,0,0,.4);text-align:center;box-sizing:border-box}
#qtiles,#qhost,#buy-go,#gold-go,#snow-slide,#nut-slide,#maptile,#auc-go,#wbh,#chatfab{display:none!important}
#cs-ex:empty{display:none!important}
/* ---- карусель: точки под плашкой, не наезжают ---- */
#sec-spin #ev-car{margin-bottom:12px!important}
#sec-spin #ev-car .ev-dots{margin-top:7px!important}
#vhstrip{display:none!important}
/* ---- две плашки прогресса в один ряд ---- */
#sec-spin .nmbox{display:grid!important;grid-template-columns:1fr 1fr;gap:8px!important}
#sec-spin .nmbox .nmrow:only-child{grid-column:1/-1}
#sec-spin .nmrow{flex-direction:column!important;align-items:stretch!important;gap:6px!important;padding:9px 10px 10px!important;min-width:0}
#sec-spin .nmrow>i{font-size:20px!important;width:auto!important;text-align:left!important;line-height:1;position:absolute;top:8px;left:10px}
#sec-spin .nmrow{position:relative}
#sec-spin .nmrow>span{gap:5px!important}
#sec-spin .nmrow b{font-size:13px!important;line-height:1.2!important;padding-left:28px;min-height:22px;display:block!important;line-height:1.2!important;white-space:normal!important;overflow-wrap:normal;word-break:normal;hyphens:none;padding-top:2px;font-size:clamp(11.5px,3.5vw,13.5px)!important}
#sec-spin .nmrow small.h2s{display:block!important;opacity:.85;white-space:normal!important;line-height:1.25;color:#ffe9a8;margin-top:-3px;padding-left:28px}
#sec-spin .nmrow>span{display:flex!important;flex-direction:column;flex:1}
#sec-spin .nmrow u{margin-top:auto}
#sec-spin .nmrow small{font-size:10.5px!important;white-space:normal;line-height:1.25}
/* ---- «Похвастаться» и «Оберег удачи» рядом ---- */
#h2brag{display:flex;justify-content:center;align-items:stretch;gap:8px;margin:2px 12px 6px;flex-wrap:nowrap}
#h2brag #share{margin:0!important;align-self:stretch}
#h2brag .lk-badge{margin:0!important;display:flex!important;align-items:center;justify-content:center;border-radius:12px!important;padding:8px 12px!important;font-size:12.5px!important;white-space:nowrap;border:2px solid #3ddc84!important;background:linear-gradient(180deg,#1f8a4c,#11552e)!important;color:#eafff1!important;box-shadow:3px 3px 0 #0b2a17!important}
#h2brag .lk-badge.on{background:linear-gradient(180deg,#3ddc84,#1e9a52)!important;color:#fff!important}

/* ---- блоки под картой в одном стиле: тёмно-синее стекло + золото ---- */
#sec-spin .nmbox{gap:8px;margin:12px 0 6px}
#sec-spin .nmrow{background:linear-gradient(180deg,rgba(30,34,92,.94),rgba(14,16,48,.94))!important;border:1.5px solid rgba(255,210,63,.5)!important;border-radius:16px!important;padding:10px 12px!important;box-shadow:0 4px 12px rgba(0,0,0,.25)}
#sec-spin .nmrow>i{font-size:22px;width:28px;text-align:center}
#sec-spin .nmrow b{font-size:13.5px}
#sec-spin .nmrow u{height:7px;background:rgba(255,255,255,.14)}
#sec-spin .nmrow.hot{border-color:#ffd23f!important;box-shadow:0 0 14px rgba(255,210,63,.35),0 4px 12px rgba(0,0,0,.25)}
#sec-spin .multi{gap:10px;margin:12px 0 4px}
#sec-spin .multi button{border:2.5px solid #ffd23f!important;border-radius:16px!important;padding:13px 8px!important;font-size:15px!important;line-height:1.1;white-space:nowrap;letter-spacing:.02em;color:#fff!important;text-shadow:0 1px 0 rgba(0,0,0,.45)!important;
  background:linear-gradient(180deg,#3f63e8,#1c2a8a)!important;box-shadow:0 4px 0 #0c1040,0 6px 14px rgba(0,0,0,.25)!important}
#sec-spin .multi .x10{background:linear-gradient(180deg,#ff6a3a,#c41d2e)!important;box-shadow:0 4px 0 #5a0a14,0 0 16px rgba(255,90,42,.45)!important}
#sec-spin .multi button:active{transform:translateY(3px);box-shadow:0 1px 0 #0c1040!important}
#sec-spin .daybox{background:linear-gradient(180deg,rgba(30,34,92,.96),rgba(14,16,48,.96))!important;border:2px solid #ffd23f!important;box-shadow:0 6px 16px rgba(0,0,0,.3)!important;color:#fff!important;border-radius:20px!important}
#sec-spin .daybox .db-h span{opacity:.75;color:#ffe9a8}
#sec-spin .daybox .db-r{background:rgba(255,255,255,.07)!important;border:1px solid rgba(255,255,255,.12);color:#fff}
#sec-spin .daybox .db-r small{opacity:.8}
#sec-spin .daybox .db-bar{background:rgba(255,255,255,.14)}
#sec-spin .daybox .pth-get,#sec-spin .daybox .db-r button{border:2px solid #ffd23f;border-radius:12px}
#sec-spin .daybox .dbc{color:#fff;background:rgba(255,255,255,.08)!important;border-color:rgba(255,255,255,.15)!important}

#fchest{position:fixed!important;right:auto!important;left:10px!important;top:auto!important;bottom:90px;width:66px!important;z-index:39!important;transition:transform .2s,opacity .2s}
#fchest.h2hide{transform:translateY(130px);opacity:0;pointer-events:none}
#fchest svg{width:58px!important;height:auto!important;display:block;margin:0 auto}
#fchest b{font-size:10px!important;padding:1px 4px!important;margin-top:-4px!important;box-shadow:0 2px 6px rgba(255,46,99,.5)}
.h2w{display:flex;align-items:center;gap:10px;margin:12px 12px 4px;padding:9px 12px;border-radius:16px;border:2.5px solid var(--ink,#1a1430);background:linear-gradient(135deg,#2a8aff,#14286a);color:#fff;box-shadow:0 3px 0 var(--ink,#1a1430);text-align:left;width:calc(100% - 24px)}
.h2w>i{font-style:normal;font-size:24px}.h2w>span{flex:1;min-width:0}.h2w b{display:block;font-size:14px;line-height:1.2}.h2w small{display:block;font-size:11px;font-weight:700;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.h2w>em{font-style:normal;background:#ffb020;color:#1a1430;border-radius:10px;padding:6px 9px;font-weight:900;font-size:12px;white-space:nowrap;border:2px solid #1a1430}
#h2fab{position:fixed;right:12px;bottom:90px;z-index:40;width:64px;height:64px;padding:0;border:0;background:none;filter:drop-shadow(0 4px 6px rgba(0,0,0,.45));transition:transform .2s,opacity .2s}
#h2fab img{width:100%;height:100%;display:block;pointer-events:none}
#h2fab em{position:absolute;top:-2px;right:-2px;min-width:22px;height:22px;padding:0 5px;border-radius:11px;background:linear-gradient(180deg,#ff4d6d,#e0123f);color:#fff;font:900 12px/18px system-ui,sans-serif;font-style:normal;border:2px solid #fff;box-shadow:0 2px 5px rgba(0,0,0,.45);text-align:center;box-sizing:border-box}
#h2fab.hide{transform:translateY(130px);opacity:0;pointer-events:none}#h2fab.off{display:none}
#h2fab.ping{animation:h2ping .6s}@keyframes h2ping{40%{transform:scale(1.18)}}
#h2sh{position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center}
#h2sh .h2b{width:100%;max-width:560px;background:#1e2a6a;border-radius:22px 22px 0 0;border-top:3px solid #ffd23f;padding:6px 12px calc(18px + env(safe-area-inset-bottom));max-height:82vh;overflow:auto;transform:translateY(0);transition:transform .22s}
#h2sh .h2gr{width:44px;height:5px;border-radius:3px;background:rgba(255,255,255,.35);margin:4px auto 8px}
#h2sh .h2hd{display:flex;justify-content:space-between;align-items:center;margin:0 2px 10px;color:#fff;font-size:17px;font-weight:900}
#h2sh .h2x{background:#fff;color:#1a1430;border:2px solid #1a1430;border-radius:50%;width:32px;height:32px;font-weight:900;font-size:15px}
#h2sh .h2ch{display:flex;align-items:center;gap:10px;width:100%;margin:0 0 10px;padding:9px 12px;border-radius:16px;background:#fff;border:2.5px solid #1a1430;color:#1a1430;text-align:left;font-weight:900;font-size:13px}
#h2sh .h2ch small{display:block;font-weight:600;opacity:.65;font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#h2sh .h2ch span{flex:1;min-width:0}#h2sh .h2ch em{font-style:normal;background:#ff2e63;color:#fff;border-radius:10px;padding:1px 7px;font-size:11px}
#h2sh .h2t{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
#h2sh .qt{min-height:0!important;width:100%;margin:0!important}
#h2sh .qt small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}`;
document.head.appendChild(css);
const $=id=>document.getElementById(id),txt=el=>el?String(el.textContent||"").replace(/\s+/g," ").trim():"";
const IC={vil:"🏘",live:"🔥",now:"❗"};
/* ---- плитки панели: берём живой текст исходных блоков ---- */
function artKey(x){const dk=x.el&&x.el.dataset&&x.el.dataset.k;if(dk==="vil")return "q_village";if(dk==="now")return "q_important";const t=(x.t||"")+" "+(x.el&&x.el.id||"");
  for(const [re,k] of [[/Задани/,"q_quests"],[/Колес/,"q_wheel"],[/Пропуск/,"q_pass"],[/яйц/i,"q_egg"],[/Дракон/,"q_dragon"],[/Лагер/,"q_camp"],[/Аукцион/,"q_auction"],[/Карта мира|maptile/,"q_worldmap"],[/Сокровищ/,"q_treasury"],[/Снегур|snow-slide/,"q_snowmaiden"],[/Щелкун|nut-slide/,"q_nut"]])if(re.test(t))return k;return ""}
function sources(){const L=[];
  const R=$("cx-row");if(R)for(const [k,ic,t,a,b] of [["vil","🏘","Деревня","#b8f0a0","#2f6a2a"],["now","❗","Важно сейчас","#ffd0a0","#a0301a"]]){const c=R.querySelector('.cx-chip[data-k="'+k+'"]');if(!c||c.hidden)continue;
    const cnt=txt(c.querySelector("b"));const raw=txt(c).replace(/^\S+\s*/,"");L.push({el:c,ic,t,s:k==="vil"?(raw.match(/\d+/)?"уровень "+raw.match(/\d+/)[0]:"твоя деревня"):(cnt?cnt+" новых — посмотри":"события и новости"),a,b,dot:k==="now"&&!!cnt&&cnt!=="0"})}
  const qt=$("qtiles");if(qt)qt.querySelectorAll(".qt").forEach(b=>L.push({el:b,ic:txt(b.querySelector("i")),t:txt(b.querySelector("b")),s:txt(b.querySelector("small")),dot:!!b.querySelector("em"),a:b.style.getPropertyValue("--a"),b:b.style.getPropertyValue("--b")}));
  const bg=$("buy-go");if(bg&&!bg.hidden)L.push({el:bg,ic:"🎯",t:"Лагерь",s:txt(bg.querySelector(".cpe-t")).replace(/^Тренировочный лагерь\s*/i,""),a:"#c9e86b",b:"#4a7a1e",dot:/ready|full/.test(bg.className)});
  const au=$("auc-go");if(au&&!au.hidden)L.push({el:au,ic:"🔨",t:"Аукцион",s:(txt($("auc-go-t")).replace(/^🔨\s*/,"")+" "+txt($("auc-go-s"))).trim(),a:"#ff8a8a",b:"#a01a4a"});
  const mp=$("maptile");if(mp)L.push({el:mp,ic:"🗺",t:"Карта мира",s:txt(mp.querySelector("small"))||"захватывай земли",a:"#9fd0ff",b:"#1a4a9a"});
  const gg=$("gold-go");if(gg&&!gg.hidden)L.push({el:gg,ic:"🏪",t:"Сокровищница",s:txt(gg.querySelector("small"))||"сундуки и наборы",a:"#ffe066",b:"#c47a00"});
  for(const [id,ic,a,b] of [["snow-slide","❄️","#ffc8e0","#a01a6a"],["nut-slide","🥜","#ffd8a8","#8a3a0a"]]){const e=$(id);if(e)L.push({el:e,ic,t:txt(e.querySelector("b")),s:txt(e.querySelector("small")),a,b})}
  return L}
function chatInfo(){let n=0;try{n=chatUnread()}catch(e){}const cs=$("chatstrip");return {n,s:cs?txt(cs).replace(/^Чат игроков\s*/i,""):"общий чат игры"}}
let sh=null;
function closeSh(){if(sh){sh.remove();sh=null}}
function openSh(){closeSh();try{hap("light")}catch(e){}
  sh=document.createElement("div");sh.id="h2sh";const C=chatInfo();
  sh.innerHTML='<div class="h2b"><div class="h2gr"></div><div class="h2hd"><span>⚡ Быстрые разделы</span><button type="button" class="h2x" aria-label="Закрыть">✕</button></div><button type="button" class="h2ch"><i class="h2chi" data-art="q_chat">💬</i><span>Чат игроков<small></small></span>'+(C.n?'<em>'+(C.n>99?"99+":C.n)+'</em>':'')+'</button><div class="h2t"></div></div>';
  sh.querySelector(".h2ch small").textContent=C.s;
  sh.querySelector(".h2ch").onclick=()=>{closeSh();try{openChat()}catch(e){}};
  const grid=sh.querySelector(".h2t");
  for(const x of sources()){const b=document.createElement("button");b.type="button";b.className="qt";b.style.cssText="--a:"+(x.a||"#c8d0ff")+";--b:"+(x.b||"#3a4a9a");b.innerHTML="<i></i><span><b></b><small></small></span>"+(x.dot?"<em></em>":"");
    b.querySelector("i").textContent=x.ic||"•";const ak=artKey(x);if(ak)b.querySelector("i").dataset.art=ak;b.querySelector("b").textContent=x.t||"";b.querySelector("small").textContent=x.s||"";
    b.onclick=()=>{closeSh();try{if(typeof setTab==="function"&&$("sec-spin")&&$("sec-spin").hidden&&x.el.closest("#sec-spin"))setTab("spin")}catch(e){}setTimeout(()=>x.el.click(),30)};grid.appendChild(b)}
  sh.onclick=e=>{if(e.target===sh)closeSh()};sh.querySelector(".h2x").onclick=closeSh;
  const box=sh.querySelector(".h2b");let y0=null,dy=0;box.addEventListener("touchstart",e=>{if(box.scrollTop>0)return;y0=e.touches[0].clientY;dy=0},{passive:true});
  box.addEventListener("touchmove",e=>{if(y0==null)return;dy=Math.max(0,e.touches[0].clientY-y0);box.style.transform="translateY("+dy+"px)"},{passive:true});
  box.addEventListener("touchend",()=>{if(y0==null)return;y0=null;box.style.transform="";if(dy>90)closeSh()});
  document.body.appendChild(sh)}
window.quickOpen=openSh;
/* ---- кнопка ⚡ (вместо кнопки чата: та же позиция и те же правила показа) ---- */
let fab=null,lastN=-1;
function fabTick(){if(typeof S==="undefined"||!S)return;
  if(!fab){fab=document.createElement("button");fab.type="button";fab.id="h2fab";fab.setAttribute("aria-label","Быстрые разделы и чат");fab.innerHTML='<img src="assets/ui/bolt.png?v=1" alt=""><em hidden></em>';fab.onclick=openSh;document.body.appendChild(fab)}
  const cf=$("chatfab");fab.classList.toggle("off",!!(cf&&cf.classList.contains("off")));const onSpin=!!($("sec-spin")&&!$("sec-spin").hidden);fab.classList.toggle("hide",!onSpin&&!!(cf&&cf.classList.contains("hide")));
  const nav=document.querySelector("nav.tabs");if(nav)fab.style.bottom=(nav.getBoundingClientRect().height+12)+"px";const fc=$("fchest");if(fc){fc.style.bottom=fab.style.bottom;fc.classList.toggle("h2hide",fab.classList.contains("hide")||fab.classList.contains("off"))}
  let n=0;try{n+=sources().filter(x=>x.dot).length}catch(e){}const C=chatInfo();if(C.n)n+=1;
  const e=fab.querySelector("em");e.hidden=!n;e.textContent=n;if(lastN>=0&&n>lastN){fab.classList.remove("ping");void fab.offsetWidth;fab.classList.add("ping")}lastN=n}
/* ---- Зимняя битва одной строкой ---- */
function winterRow(){const w=$("wbh"),sp=$("sec-spin");let r=$("h2w");if(!w||!sp){if(r)r.remove();return}
  if(!r){r=document.createElement("button");r.type="button";r.id="h2w";r.className="h2w";r.onclick=()=>{const g=$("wbh-go");if(g)g.click()}}
  if(r.nextElementSibling!==w)w.before(r);
  const g=w.querySelectorAll(".wbh-g b"),my=txt(g[0]),st=txt(g[1]),wk=txt(w.querySelector(".wb-wk div")).replace(/\s*×2.*/,"×2"),go=txt($("wbh-go")),m=go.match(/\((\d+)\)/);
  const html='<i>❄️</i><span><b>Зимняя битва · '+my+' ❄️</b><small>путь '+st+(wk?" · "+wk:"")+'</small></span><em>'+(m?"🎁 Забрать "+m[1]:"Открыть ›")+'</em>';if(r.innerHTML!==html)r.innerHTML=html}
/* ---- маленькие кнопки «Деревня · LIVE · Важно» ---- */
function chips(){const R=$("cx-row");if(!R)return;R.querySelectorAll(".cx-chip").forEach(b=>{const k=b.dataset.k;if(IC[k]&&b.dataset.ic!==IC[k])b.dataset.ic=IC[k];
  b.setAttribute("aria-label",txt(b))});
  const car=$("ev-car");if(car){car.style.removeProperty("margin-right");}R.style.removeProperty("margin-top")}
function noVote(){try{if(typeof EVENT_BARS!=="undefined"){const i=EVENT_BARS.indexOf("vhstrip");if(i>=0){EVENT_BARS.splice(i,1);const v=$("vhstrip");if(v&&v.closest("#ev-car")){$("sec-spin").appendChild(v)}if(typeof evCar==="function")evCar()}}}catch(e){}}

function multiUp(){const m=$("multi"),o=$("open");const row=o&&o.parentElement;if(m&&row&&row.nextElementSibling!==m)row.after(m)}
function brag(){const sh=$("share"),lk=$("lk-badge");if(!sh)return;let w=$("h2brag");
  if(!w){w=document.createElement("div");w.id="h2brag";sh.before(w);w.appendChild(sh)}
  if(sh.parentNode!==w){sh.before(w);w.appendChild(sh)}
  if(lk&&lk.parentNode!==w)w.appendChild(lk)}
if(typeof window.luckBadge==="function"){const _lb=window.luckBadge;window.luckBadge=function(){const r=_lb.apply(this,arguments);try{brag()}catch(e){}return r}}

function nmShort(){const B=$("nmbox");if(!B)return;B.querySelectorAll(".nmrow").forEach(r=>{const b=r.querySelector("b");if(!b||b.dataset.h2)return;const t=b.textContent;let T=t,sub="";
  let m=t.match(/через (\d+) (\S+)/);if(m){T="Легенда точно";sub="через "+m[1]+" "+m[2]}
  else if(/точно легендарная/.test(t)){T="Следующая — легенда!";sub="гарантия сработает"}
  else if((m=t.match(/^(.+?): (\d+) из (\d+)(?: · не хватает (.+))?$/))){T=m[1];sub=m[2]+" из "+m[3]+(m[4]?" · нет: "+m[4]:"")}
  else if((m=t.match(/«(.+)» собрана/))){T=m[1]+" собрана!";sub="забери награду"}
  b.dataset.h2="1";b.title=t;b.textContent=T;
  if(sub){const sp=b.parentNode;let q=sp.querySelector("small.h2s");if(!q){q=document.createElement("small");q.className="h2s";b.after(q)}q.textContent=sub}})}
try{if(typeof renderAll==="function"){const _r=renderAll;renderAll=function(){const x=_r.apply(this,arguments);try{nmShort()}catch(e){}try{multiUp()}catch(e){}return x}}}catch(e){}
function tick(){try{multiUp()}catch(e){}try{nmShort()}catch(e){}try{brag()}catch(e){}try{noVote()}catch(e){}try{chips()}catch(e){}try{winterRow()}catch(e){}try{fabTick()}catch(e){}}
setInterval(tick,700);setTimeout(tick,300);
})();
