/* 🧩 «Найди пару» — 23.12 18:00 → 24.12 22:00 по Минску. Кто держит вторую половинку к твоей: купить лот или предложить обмен.
   Сервер: fp_get (только чтение); покупка — обычный buy, обмен — обычный tr_offer, сборка — обычный assemble. */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const F=n=>String(Math.round(n||0)).replace(/\B(?=(\d{3})+(?!\d))/g," ");
const FROM=Date.UTC(2026,11,23,15),END=Date.UTC(2026,11,24,19),SHOW=END+3*36e5;
const left=ms=>{ms=Math.max(0,ms);const h=Math.floor(ms/36e5),m=Math.floor(ms%36e5/6e4);return h?h+" ч "+m+" мин":m+" мин"};
let R=null,off=0,busy=false,ask=null,quiet=0,work=false;const now=()=>Date.now()+off;
const css=`
#fpr{position:fixed;inset:0;z-index:890;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center}
#fpr .bb{width:100%;max-width:560px;max-height:94vh;overflow:auto;-webkit-overflow-scrolling:touch;box-sizing:border-box;background:linear-gradient(180deg,#123a5a,#141c50 40%,#0e143c);border-top:3px solid #6fe0ff;border-radius:22px 22px 0 0;padding:10px 12px calc(22px + env(safe-area-inset-bottom));color:#fff}
#fpr .bh{display:flex;align-items:center;gap:10px;position:sticky;top:-10px;margin:-10px -12px 0;padding:12px 12px 8px;background:#123a5a;z-index:3}
#fpr .bh b{font-size:19px;font-weight:900;line-height:1.1}#fpr .bh small{display:block;font-size:12px;font-weight:700;color:#bfe9ff;margin-top:2px}
#fpr .bx{margin-left:auto;width:36px;height:36px;flex:none;border-radius:50%;border:2px solid #1a1430;background:#fff;color:#1a1430;font-weight:900;font-size:15px;padding:0}
#fpr .bs{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:4px 0 10px}
#fpr .bs div{background:rgba(255,255,255,.08);border-radius:12px;padding:7px 4px;text-align:center;font-size:11px;color:#cfe0ff}#fpr .bs b{display:block;font-size:20px;color:#ffe066;line-height:1.1}
#fpr h3{font-size:15px;margin:16px 0 7px;color:#ffe9a8}
#fpr p{font-size:13px;line-height:1.45;color:#dbe6ff;margin:0 0 8px}
#fpr .fpc{background:rgba(255,255,255,.07);border:2px solid rgba(255,255,255,.14);border-radius:16px;padding:10px;margin-bottom:8px}
#fpr .fpc.hot{border-color:#ffd23f}
#fpr .fph{display:flex;align-items:center;gap:10px;margin-bottom:4px}
#fpr .fpi{position:relative;width:64px;height:64px;flex:none;border-radius:14px;overflow:hidden;background:rgba(0,0,0,.35)}
#fpr .fpi i{position:absolute;inset:0;font-style:normal}#fpr .fpi i svg,#fpr .fpi i img{width:100%;height:100%;display:block;object-fit:cover}
#fpr .fpi i.no{filter:brightness(0) opacity(.45)}
#fpr .fph b{font-size:15px;line-height:1.2;display:block}#fpr .fph small{font-size:12px;color:#cfe0ff;line-height:1.3}
#fpr .fpw{display:flex;align-items:center;gap:8px;border-top:1px solid rgba(255,255,255,.12);padding:8px 0 0;margin-top:8px;font-size:13px}
#fpr .fpw span{flex:1;min-width:0;overflow-wrap:anywhere;line-height:1.3}#fpr .fpw small{display:block;font-size:11.5px;color:#cfe0ff}
#fpr .bt1{min-height:40px;padding:0 14px;border:2px solid #1a1430;border-radius:12px;font:inherit;font-weight:900;font-size:13px;color:#2a1200;background:linear-gradient(180deg,#ffe066,#ffb21e);flex:none}
#fpr .bt1.g{background:linear-gradient(180deg,#8dffb0,#2fc46a)}#fpr .bt1:disabled{opacity:.55}
#fpr .big{width:100%;min-height:44px;font-size:15px}
#fpr .ask{background:rgba(0,0,0,.35);border-radius:12px;padding:10px;margin-top:8px}
#fpr .ask input{width:100%;box-sizing:border-box;min-height:42px;border-radius:10px;border:2px solid #6fe0ff;background:#0b1030;color:#fff;font:inherit;font-size:16px;font-weight:800;padding:0 12px;margin:2px 0 8px}
#fpr .qk{display:flex;gap:6px;margin-bottom:8px}#fpr .qk button{flex:1;min-height:36px;border-radius:10px;border:1.5px solid rgba(255,255,255,.3);background:rgba(255,255,255,.1);color:#fff;font:inherit;font-weight:800;font-size:12px;padding:0 2px}
#fpr .tp{display:grid;gap:5px}#fpr .tp div{display:flex;align-items:center;gap:8px;border-radius:12px;background:rgba(255,255,255,.07);padding:8px 10px;font-size:12.5px}
#fpr .tp span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:800}#fpr .tp u{text-decoration:none;min-width:26px;text-align:center;font-weight:900}#fpr .tp em{font-style:normal;color:#ffe066;font-weight:900}#fpr .tp .me{outline:2px solid #ffd23f}
#fpr ul{font-size:12.5px;line-height:1.5;color:#dbe6ff;margin:0;padding-left:18px}
#fp-slide{background:linear-gradient(90deg,#1273a8,#3a3fc0)!important;color:#fff}
`;
{const st=document.createElement("style");st.textContent=css;document.head.appendChild(st)}
const PN=["","левая","правая"];
const half=(h,part)=>{const p=portrait(h,null,true);return '<i class="no" style="clip-path:'+HALF_CLIP[3-part]+'">'+p+'</i><i style="clip-path:'+HALF_CLIP[part]+'">'+p+'</i>'};
const card=(n,j)=>{const nm=HEROES[n.h][0],sw=n.own.some(o=>o.sw);
 const lots=n.lots.map(l=>`<div class="fpw"><span>🏪 На рынке<small>продаёт ${E(l.n)}</small></span><button type="button" class="bt1 g" data-buy="${l.id}" data-p="${l.price}">${F(l.price)} 🪙</button></div>`).join("");
 const own=n.own.map((o,i)=>`<div class="fpw"><span>${o.sw?"🔥 ":""}${E(o.n)}${o.on?" · сегодня в игре":""}<small>${o.sw?"ему нужна твоя "+PN[o.sw.part]+" «"+E(HEROES[o.sw.h][0])+"» — соберёте оба":"оценка "+F(o.v)+" 🪙"}</small></span>${o.sent?"<small>✅ отправлено</small>":`<button type="button" class="bt1" data-ask="${j}:${i}">${o.sw?"Поменяться":"Предложить"}</button>`}</div>${ask&&ask[0]===j&&ask[1]===i?askBox(o):""}`).join("");
 return `<div class="fpc${sw?" hot":""}"><div class="fph"><div class="fpi">${half(n.h,n.part)}</div><div><b>${E(nm)}</b><small>У тебя ${PN[n.part]}${n.n>1?" ×"+n.n:""}, нужна ${PN[3-n.part]}${FIN[n.f]&&n.f?" · "+E(FIN[n.f].k):""}</small></div></div>${lots}${own}${n.more?`<small style="display:block;margin-top:7px;color:#cfe0ff">и ещё у ${n.more}</small>`:""}${!lots&&!own?'<p style="margin:6px 0 0">Сейчас второй половинки ни у кого нет. Загляни позже: она может выпасть в любой момент.</p>':""}</div>`};
const askBox=o=>`<div class="ask"><p style="margin:0 0 4px">Сколько монет предложить ${E(o.n)}?</p><input id="fp-cash" inputmode="numeric" value="${F(Math.max(1000,o.v))}" aria-label="Сумма в монетах"><div class="qk">${[1,1.5,2,3].map(x=>`<button type="button" data-q="${Math.max(1000,Math.round(o.v*x))}">×${String(x).replace(".",",")}</button>`).join("")}</div><button type="button" class="bt1 big" data-send>Отправить предложение</button></div>`;
function draw(){const box=$("fpr");if(!box||!R)return;const sb=box.querySelector(".bb"),y=sb.scrollTop,n=now(),ph=n<R.from?"старт через "+left(R.from-n):n<R.end?"до финиша "+left(R.end-n):"завершено";
 const act1=R.need.filter(x=>x.lots.length||x.own.length),none=R.need.filter(x=>!x.lots.length&&!x.own.length);
 sb.innerHTML=`<div class="bh"><div><b>🧩 Найди пару</b><small>Собери воинов из половинок · ${ph}</small></div><button type="button" class="bx" data-x aria-label="Закрыть">✕</button></div>
 <div class="bs"><div><b>${R.s}</b>очков</div><div><b>${R.c}</b>собрано</div><div><b>${R.place||"—"}</b>место</div></div>
 ${R.ready.map(h=>`<div class="fpc hot"><div class="fph"><div class="fpi"><i>${portrait(h,null,true)}</i></div><div><b>${E(HEROES[h][0])}</b><small>Обе половинки у тебя!</small></div></div><button type="button" class="bt1 g big" data-asm="${h}">🧩 Собрать</button></div>`).join("")}
 ${act1.length?`<h3>Нашлась пара — ${act1.length}</h3>`:""}${act1.map(x=>card(x,R.need.indexOf(x))).join("")}
 ${!R.need.length&&!R.ready.length?'<p style="text-align:center;padding:14px 0">У тебя пока нет половинок без пары.<br>Они изредка выпадают в прокрутках и продаются на рынке.</p><button type="button" class="bt1 big" data-shop>Смотреть рынок ›</button>':""}
 ${none.length?`<h3>Пока без пары — ${none.length}</h3><p>${none.map(x=>E(HEROES[x.h][0])+" ("+PN[x.part]+")").join(", ")}</p>`:""}
 <h3>🎁 Награды</h3><ul><li>За каждого собранного воина: 50 000 🪙 и 10 прокруток, до ${R.cap} раз. За первого ещё Сундук воина.</li><li>Из твоей половинки собрали воина — тебе 30 000 🪙 и 5 прокруток, до ${R.cap} раз.</li><li>Очки: собрал — 1, а если половинку ты получил от другого игрока через рынок или обмен во время события — 3. Подарки дают 1.</li><li>Топ-10: ${R.prizes.join(", ")} ⭐. При равенстве выше тот, кто набрал очки раньше.</li><li>Обмен доступен, когда обоим аккаунтам 5 дней. Предложение живёт 24 часа.</li></ul>
 <h3>🏆 Топ-20</h3><div class="tp">${R.top.length?R.top.map(x=>`<div class="${x.me?"me":""}"><u>${["🥇","🥈","🥉"][x.place-1]||x.place}</u><span>${E(x.name)}</span><em>${x.s} очк.</em>${R.prizes[x.place-1]?`<b>${R.prizes[x.place-1]} ⭐</b>`:""}</div>`).join(""):"<div>Пока никого — будь первым!</div>"}</div>`;
 sb.scrollTop=y}
async function load(){if(busy)return;busy=true;try{const r=await act("fp_get");if(r&&r.need){R=r;off=r.now-Date.now();draw();slide()}else quiet=Date.now()+15*6e4}catch(e){quiet=Date.now()+15*6e4}finally{busy=false}}
function close(){const b=$("fpr");if(b)b.remove();ask=null}
function open(){try{if(typeof menuClose==="function")menuClose()}catch(e){}if(!$("fpr")){const b=document.createElement("div");b.id="fpr";b.setAttribute("role","dialog");b.setAttribute("aria-label","Найди пару");b.innerHTML='<div class="bb"><p style="text-align:center;padding:40px 0">Ищу пары…</p></div>';document.body.appendChild(b);b.addEventListener("click",click)}draw();load()}
async function click(e){const t=e.target;if(t.id==="fpr"||t.closest("[data-x]"))return close();if(work)return;
 const q=t.closest("[data-q]");if(q){$("fp-cash").value=F(+q.dataset.q);return}
 if(t.closest("[data-shop]")){close();setTab("shop");return}
 const b=t.closest("button");if(!b)return;const d=b.dataset;
 if(d.ask){const [j,i]=d.ask.split(":").map(Number),n=R.need[j],o=n.own[i];if(!o.sw){ask=ask&&ask[0]===j&&ask[1]===i?null:[j,i];return draw()}
  work=true;b.disabled=true;try{const r=await act("tr_offer",{uid:o.uid,my:o.sw.id,their:o.id,cash:0});if(r){o.sent=1;ok("🔄 Предложение отправлено: "+r.to)}}finally{work=false;draw()}return}
 if("send" in d){const [j,i]=ask,o=R.need[j].own[i],cash=Math.floor(+$("fp-cash").value.replace(/\D/g,"")||0);if(cash<1000){toast("Предложи хотя бы 1 000 🪙");return}
  work=true;b.disabled=true;try{const r=await act("tr_offer",{uid:o.uid,my:0,their:o.id,cash});if(r){o.sent=1;ask=null;ok("🔄 Предложение отправлено: "+r.to)}}finally{work=false;b.disabled=false;if(!ask)draw()}return}
 if(d.buy){if(!b.dataset.sure){b.dataset.sure="1";b.textContent="Точно купить?";setTimeout(()=>{if(b.isConnected&&!work){delete b.dataset.sure;b.textContent=F(+d.p)+" 🪙"}},4000);return}
  work=true;b.disabled=true;try{const r=await act("buy",{id:+d.buy,price:+d.p});if(r){for(const n of R.need)if(n.lots.some(l=>l.id===+d.buy)){R.ready.unshift(n.h);R.need=R.need.filter(x=>x!==n);break}ok("🛒 Куплено! Осталось собрать")}else setTimeout(load,300)}finally{work=false;draw()}const sb=document.querySelector("#fpr .bb");if(sb)sb.scrollTop=0;return}
 if(d.asm){work=true;b.disabled=true;try{const r=await act("assemble",{h:+d.asm});if(r){R.ready=R.ready.filter(x=>x!==+d.asm);close();try{sfx.fanfare()}catch(x){}try{renderAll()}catch(x){}showGrant({cards:[r.card]},"🧩 Воин собран!")}}finally{work=false;b.disabled=false}}}
function ok(m){try{sfx.coin();hapN("success")}catch(x){}toast(m)}
window.pairOpen=open;window.__pairView=d=>{R=d;off=d.now-Date.now();open()};
function slide(){const n=now();let b=$("fp-slide");if(n<FROM||n>SHOW){if(b)b.remove();return}const sp=$("sec-spin");if(!sp)return;
 if(!b){try{if(typeof EVENT_BARS!=="undefined"&&!EVENT_BARS.includes("fp-slide"))EVENT_BARS.unshift("fp-slide")}catch(e){}b=document.createElement("button");b.type="button";b.id="fp-slide";b.className="lot-bar";b.onclick=open;sp.appendChild(b);if(typeof evCar==="function")evCar()}
 const k=R?R.need.filter(x=>x.lots.length||x.own.length).length+R.ready.length:0,h='<i aria-hidden="true">🧩</i><span><b>Найди пару'+(n>=END?" · итоги":k?" · есть "+k:"")+'</b><small>собери воина из половинок · до 22:00</small></span><em aria-hidden="true">›</em>';if(b.innerHTML!==h)b.innerHTML=h}
const on=()=>{try{return typeof S!=="undefined"&&S&&typeof ONLINE!=="undefined"&&ONLINE}catch(e){return false}};
let first=true;setInterval(()=>{if(!on())return;slide();if(first&&now()>=FROM&&now()<END&&Date.now()>quiet&&!document.hidden){first=false;load()}},4000);
{const mo=window.menuOpen;if(typeof mo==="function")window.menuOpen=menuOpen=function(){const x=mo.apply(this,arguments);try{if(on()&&now()>=FROM&&now()<SHOW){const box=document.querySelector("#drw .drw-b");if(box&&!box.querySelector("[data-fp]")){const b=document.createElement("button");b.type="button";b.className="drw-ban";b.dataset.fp="1";b.style.background="linear-gradient(135deg,#1273a8,#3a3fc0)";b.innerHTML='<i>🧩</i><span><b>Найди пару</b><small>собери воина из половинок</small></span><em>›</em>';b.onclick=e=>{e.stopPropagation();open()};(box.querySelector(".m2-now")||box).prepend(b)}}}catch(e){}return x}}
{let q="";try{q=new URLSearchParams(location.search).get("startapp")||window.Telegram?.WebApp?.initDataUnsafe?.start_param||""}catch(e){}if(q==="pair"){const tm=setInterval(()=>{if(!on()||$("boot"))return;clearInterval(tm);open()},500)}}
})();
