/* 🔥 «Второе дыхание» — бинго эпох, 22.12 00:01–22:00 по Минску. Доска 4×4 из механик, которые уже есть в игре.
   Входы: слайд в карусели, плашка в «Все разделы», startapp=bingo. Сервер: bg_get (только чтение). */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const F=n=>String(Math.round(n||0)).replace(/\B(?=(\d{3})+(?!\d))/g," ");
/* два дня: 22.12 — своя доска, 23.12 — одна доска на клан (сервер отдаёт R.clan) */
const DAYS=[{from:Date.UTC(2026,11,21,21,1),end:Date.UTC(2026,11,22,19),n:"Второе дыхание",ic:"🔥",sub:"бинго эпох · до 22:00"},{from:Date.UTC(2026,11,22,21,1),end:Date.UTC(2026,11,23,19),n:"Клановое бинго",ic:"🛡",sub:"одна доска на весь клан · до 22:00"}];
const FROM=DAYS[0].from,END=DAYS[1].end,SHOW=END+3*36e5;const D=()=>now()<DAYS[1].from?DAYS[0]:DAYS[1];
const IMG={spin:"cur_spin",fight:"sub_duel",rk:"menu_top",tower:"menu_tower",conq:"menu_conquest",dun:"menu_dungeon",camp:"q_camp",knd:"menu_profile",forge:"menu_forge",dragon:"q_dragon",dga:"menu_bestiary",craft:"menu_craft",train:"menu_warpath",xpd:"menu_expedition",gem:"menu_gems",boss:"menu_worldboss"};
const RM=["","I","II","III"];
const hm=t=>new Date(t+3*36e5).toISOString().slice(11,16);
const left=ms=>{ms=Math.max(0,ms);const h=Math.floor(ms/36e5),m=Math.floor(ms%36e5/6e4),s=Math.floor(ms%6e4/1e3);return h?h+" ч "+m+" мин":m?m+" мин":s+" с"};
let R=null,off=0,sel=-1,busy=false,last=0,quiet=0;const now=()=>Date.now()+off;
const css=`
#bgo{position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center}
#bgo .bb{width:100%;max-width:560px;max-height:94vh;overflow:auto;-webkit-overflow-scrolling:touch;box-sizing:border-box;background:linear-gradient(180deg,#3a1030,#141c50 40%,#0e143c);border-top:3px solid #ffd23f;border-radius:22px 22px 0 0;padding:10px 12px calc(22px + env(safe-area-inset-bottom));color:#fff}
#bgo .bh{display:flex;align-items:center;gap:10px;position:sticky;top:-10px;margin:-10px -12px 0;padding:12px 12px 8px;background:#3a1030;z-index:3}
#bgo .bh b{font-size:19px;font-weight:900;line-height:1.1}
#bgo .bh small{display:block;font-size:12px;font-weight:700;color:#ffd9a8;margin-top:2px}
#bgo .bx{margin-left:auto;width:36px;height:36px;flex:none;border-radius:50%;border:2px solid #1a1430;background:#fff;color:#1a1430;font-weight:900;font-size:15px;padding:0}
#bgo .bs{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:4px 0 10px}
#bgo .bs div{background:rgba(255,255,255,.08);border-radius:12px;padding:7px 4px;text-align:center;font-size:11px;color:#cfe0ff}
#bgo .bs b{display:block;font-size:20px;color:#ffe066;line-height:1.1}
#bgo .bg{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
#bgo .bc{position:relative;aspect-ratio:1/1.12;min-width:0;border:2px solid rgba(255,255,255,.18);border-radius:14px;background:rgba(255,255,255,.07);color:#fff;font:inherit;padding:5px 2px 4px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;overflow:hidden}
#bgo .bc img,#bgo .bc .em{width:46%;max-width:38px;aspect-ratio:1;object-fit:contain;display:grid;place-items:center;font-size:24px;font-style:normal}
#bgo .bc span{font-size:10.5px;font-weight:800;line-height:1.1;text-align:center;max-width:100%;overflow-wrap:anywhere}
#bgo .bc em{font-style:normal;font-size:10.5px;font-weight:800;color:#ffe9a8;line-height:1}
#bgo .bc.l1{border-color:#d8884a;background:linear-gradient(180deg,rgba(216,136,74,.5),rgba(120,60,20,.35))}
#bgo .bc.l2{border-color:#cfdcf0;background:linear-gradient(180deg,rgba(190,210,240,.5),rgba(70,90,140,.4))}
#bgo .bc.l3{border-color:#ffd23f;background:linear-gradient(180deg,rgba(255,210,63,.6),rgba(190,90,0,.45));box-shadow:0 0 12px rgba(255,210,63,.4)}
#bgo .bc.sel{outline:3px solid #fff;outline-offset:-1px}
#bgo .bc .rm{position:absolute;top:3px;left:5px;font-size:11px;font-weight:900;color:#fff}
#bgo .bc .x2{position:absolute;top:3px;right:3px;font-size:10px;font-weight:900;background:#ff2e63;border-radius:7px;padding:1px 4px}
#bgo .bi{margin:10px 0;background:rgba(0,0,0,.3);border:2px solid #ffd23f;border-radius:16px;padding:11px 12px}
#bgo .bi h4{margin:0 0 4px;font-size:15.5px}
#bgo .bi p{margin:0 0 8px;font-size:13px;line-height:1.4;color:#dbe6ff}
#bgo .bl{display:grid;gap:5px;margin-bottom:9px}
#bgo .bl div{display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:800}
#bgo .bl i{flex:1;height:9px;border-radius:5px;background:rgba(255,255,255,.14);overflow:hidden}
#bgo .bl i s{display:block;height:100%;background:linear-gradient(90deg,#ff8a3a,#ffd23f)}
#bgo .bl u{text-decoration:none;width:26px;color:#ffe066}
#bgo .bl em{font-style:normal;min-width:88px;text-align:right;color:#cfe0ff}
#bgo .go{width:100%;min-height:44px;border:2.5px solid #1a1430;border-radius:14px;font:inherit;font-weight:900;font-size:15px;color:#2a1200;background:linear-gradient(180deg,#ffe066,#ffb21e);box-shadow:0 3px 0 #1a1430}
#bgo h3{font-size:15px;margin:16px 0 7px;color:#ffe9a8}
#bgo .bgd,#bgo .bm,#bgo .bt{display:grid;gap:5px}
#bgo .bgd div,#bgo .bm div,#bgo .bt div{display:flex;align-items:center;gap:8px;border-radius:12px;background:rgba(255,255,255,.07);padding:8px 10px;font-size:12.5px;line-height:1.25}
#bgo .bgd b{color:#ffe066;white-space:nowrap}
#bgo .bgd .on{background:linear-gradient(90deg,#c4283a,#ff8a3a)}#bgo .bgd .on b{color:#fff}
#bgo .bgd .past{opacity:.45}
#bgo .bm b{flex:0 0 42%}#bgo .bm .ok{background:rgba(40,190,100,.3)}
#bgo .bt span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:800}
#bgo .bt u{text-decoration:none;min-width:26px;text-align:center;font-weight:900}#bgo .bt em{font-style:normal;color:#ffe066;font-weight:900}#bgo .bt .me{outline:2px solid #ffd23f}
#bgo .rl{font-size:12.5px;line-height:1.5;color:#dbe6ff;margin:0;padding-left:18px}
#bg-slide{background:linear-gradient(90deg,#8a1230,#ff8a3a)!important;color:#fff}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);

/* куда ведёт клетка */
const tabGo=t=>()=>{if(typeof goSub==="function"&&["col","craft","duel","conq","camp"].includes(t))return goSub(t);setTab(t)};
const GO={spin:()=>setTab("spin"),fight:tabGo("duel"),rk:tabGo("duel"),tower:()=>menuGo("tower"),conq:tabGo("conq"),dun:()=>window.dunOpen?dunOpen():menuGo("dun"),camp:tabGo("camp"),
 knd:()=>$("tab-dragon").click(),forge:()=>$("tab-dragon").click(),dragon:()=>menuGo("dragon"),dga:()=>menuGo("dragon"),craft:tabGo("craft"),train:tabGo("col"),xpd:()=>window.xpdOpen?xpdOpen():menuGo("xpd"),gem:()=>menuGo("gems"),boss:()=>window.wbossOpen?wbossOpen():menuGo("wboss")};
const WHERE={rk:"Вкладка «Бой» → рейтинговый бой",knd:"Вкладка «Рыцарь» → Поединки",forge:"Вкладка «Рыцарь» → Кузня",dragon:"Вкладка «Рыцарь» → Дракон",dga:"«Рыцарь» → Дракон → Арена",train:"Открой любую свою карту → Тренировать"};
const gold=k=>R&&R.gold.find(g=>g.ks.includes(k));const isX=k=>{const g=gold(k),n=now();return !!(g&&n>=g.f&&n<g.t)};

function info(){const c=R.cells[sel];if(!c)return `<div class="bi"><p style="margin:0">👆 Нажми на клетку — увидишь задание, свой прогресс и кнопку, которая сразу ведёт в нужный режим.</p></div>`;const g=gold(c.k);
 return `<div class="bi"><h4>${c.ic} ${E(c.n)}${isX(c.k)?' · <span style="color:#ff9ab0">сейчас ×2</span>':""}</h4><p>${E(c.d)}.${WHERE[c.k]?" "+E(WHERE[c.k])+".":""}${g?" ⏰ ×2 с "+hm(g.f)+" до "+hm(g.t)+".":""}</p>
 ${R.clan?`<p>Твой вклад: <b>${F(c.me)}</b> из ${F(c.cap)} — больше с одного бойца в эту клетку не идёт.</p>`:""}<div class="bl">${c.lv.map((n,i)=>`<div><u>${RM[i+1]}</u><i><s style="width:${Math.min(100,c.my/n*100)}%"></s></i><em>${c.my>=n?"✅ ":""}${F(Math.min(c.my,n))} / ${F(n)}</em></div>`).join("")}</div>
 <button type="button" class="go" data-go="${c.k}">Играть ›</button></div>`}
function draw(){const box=$("bgo");if(!box||!R)return;const n=now(),sb=box.querySelector(".bb"),y=sb.scrollTop,ph=n<R.from?"старт через "+left(R.from-n):n<R.end?"до финиша "+left(R.end-n):"завершён";
 const nl=R.lines.filter(x=>x>0).length;
 sb.innerHTML=`<div class="bh"><div><b>${R.clan?"🛡 Клановое бинго":"🔥 Второе дыхание"}</b><small>${R.clan?(R.cname?"«"+E(R.cname)+"»":"ты пока без клана"):"Бинго эпох"} · ${ph}</small></div><button type="button" class="bx" data-x aria-label="Закрыть">✕</button></div>
 <div class="bs"><div><b>${R.s}</b>очков</div><div><b>${nl}/10</b>линий</div><div><b>${R.place||"—"}</b>место</div></div>
 ${R.clan&&!R.cid?`<div class="bi"><h4>🛡 Нужен клан</h4><p>Вступи в клан — и всё, что ты делаешь, пойдёт в общую доску. Очки до вступления не засчитываются.</p><button type="button" class="go" data-clan>Выбрать клан ›</button></div>`:""}
 <div class="bg">${R.cells.map((c,i)=>`<button type="button" class="bc l${c.l}${i===sel?" sel":""}" data-i="${i}" aria-label="${E(c.n)}, уровень ${c.l} из 3">${c.l?`<i class="rm" style="font-style:normal">${RM[c.l]}</i>`:""}${isX(c.k)?'<i class="x2" style="font-style:normal">×2</i>':""}<img src="assets/art/${IMG[c.k]}.png?v=1" alt="" data-ic="${c.ic}"><span>${E(c.n)}</span><em>${c.l>=3?"✅":F(c.my)+"/"+F(c.lv[c.l])}</em></button>`).join("")}</div>
 ${info()}
 <h3>⏰ Золотые часы — прогресс ×2</h3><div class="bgd">${R.gold.map(g=>`<div class="${n>=g.f&&n<g.t?"on":n>=g.t?"past":""}"><b>${hm(g.f)}–${hm(g.t)}</b><span>${E(g.n)}: ${g.ks.map(k=>{const c=R.cells.find(x=>x.k===k);return c.ic+" "+E(c.n.toLowerCase())}).join(", ")}</span></div>`).join("")}</div>
 <h3>🎁 Награды за доску — ${R.clan?"каждому, кто помог":"каждому"}</h3>${R.clan&&R.cid?`<p style="margin:0 0 7px;font-size:12.5px;color:#dbe6ff">Ты помог в клетках: <b>${R.q}</b>. Для наград нужно ${R.need}.</p>`:""}<div class="bm">${R.marks.map(m=>`<div class="${m.done?"ok":""}"><b>${m.done?"✅ ":""}${E(m.n)}</b><span>${E(m.r)}</span></div>`).join("")}</div>
 ${R.clan&&R.crew.length?`<h3>💪 Кто больше помог клану</h3><div class="bt">${R.crew.map(x=>`<div class="${x.me?"me":""}"><u>${x.place}</u><span>${E(x.name)}</span><em>${F(x.v)}</em></div>`).join("")}</div>`:""}
 <h3>${R.clan?"🏆 Кланы · звёзды десяти лучшим бойцам топ-3":"🏆 Топ-20 · призы первым десяти"}</h3><div class="bt">${R.top.length?R.top.map(x=>`<div class="${x.me?"me":""}"><u>${["🥇","🥈","🥉"][x.place-1]||x.place}</u><span>${E(x.name)}</span><em>${x.s} очк.</em>${R.prizes[x.place-1]?`<b>${R.clan?"по ":""}${R.prizes[x.place-1]} ⭐</b>`:""}</div>`).join(""):"<div>Пока никого — будь первым!</div>"}</div>
 <h3>📜 Правила</h3><ul class="rl">${R.clan?`<li>С 00:01 до 22:00 по Минску. Доска одна на весь клан, засчитываются действия, сделанные в этом клане.</li><li>У каждого бойца есть потолок на клетку — один человек доску не закроет.</li><li>Клетка: I — ${R.pts[0]} очко, II — ${R.pts[1]}, III — ${R.pts[2]}. Линия целиком на I — +${R.line[0]}, на II — +${R.line[1]}, на III — +${R.line[2]}.</li><li>Монеты и сундуки за доску получает каждый, кто помог хотя бы в ${R.need} клетках.</li><li>Звёзды — десяти самым полезным бойцам каждого из трёх первых кланов: по ${R.prizes.join(", ")} ⭐.</li><li>В «золотые часы» действия идут вдвойне. При равенстве выше клан, который набрал очки раньше.</li>`:`<li>С 00:01 до 22:00 по Минску. Задания у всех одинаковые, но расположение клеток у каждого своё.</li><li>Клетка: уровень I — ${R.pts[0]} очко, II — ${R.pts[1]}, III — ${R.pts[2]}.</li><li>Линия (ряд, столбец или диагональ) целиком на уровне I — +${R.line[0]}, на II — +${R.line[1]}, на III — +${R.line[2]} очков. Больше всего очков дают именно линии.</li><li>В «золотые часы» действия в этих режимах идут в зачёт вдвойне.</li><li>При равенстве выше тот, кто набрал свои очки раньше.</li><li>Очки и награды обновляются в течение минуты, сундуки приходят в «Призы».</li>`}</ul>`;
 sb.scrollTop=y;sb.querySelectorAll(".bc img").forEach(im=>im.onerror=()=>{const e=document.createElement("i");e.className="em";e.textContent=im.dataset.ic;im.replaceWith(e)})}
async function load(){if(busy)return;busy=true;try{const r=await act("bg_get");if(r&&r.cells){R=r;off=r.now-Date.now();last=Date.now();quiet=0;draw();slide()}else quiet=Date.now()+15*6e4}catch(e){quiet=Date.now()+15*6e4}finally{busy=false}}
function close(){const b=$("bgo");if(b)b.remove()}
function open(){try{if(typeof menuClose==="function")menuClose()}catch(e){}let b=$("bgo");if(!b){b=document.createElement("div");b.id="bgo";b.setAttribute("role","dialog");b.setAttribute("aria-label","Второе дыхание");b.innerHTML='<div class="bb"><p style="text-align:center;padding:40px 0">Загружаю доску…</p></div>';document.body.appendChild(b);b.addEventListener("click",click)}draw();load()}
function click(e){const t=e.target;if(t.id==="bgo"||t.closest("[data-x]"))return close();const c=t.closest("[data-i]");if(c){sel=+c.dataset.i;try{hap&&hap("light")}catch(x){}draw();return}
 if(t.closest("[data-clan]")){close();try{menuGo("clan")}catch(x){}return}
 const g=t.closest("[data-go]");if(g){close();try{GO[g.dataset.go]()}catch(x){console.warn("bingo go",x)}}}
window.bingoOpen=open;window.__bingoView=d=>{R=d;off=d.now-Date.now();open()};
setInterval(()=>{if($("bgo")&&Date.now()>quiet&&Date.now()-last>15e3)load()},3000);

function slide(){const n=now();let b=$("bg-slide");if(n<FROM-2*36e5||n>SHOW){if(b)b.remove();return}const sp=$("sec-spin");if(!sp)return;
 if(!b){try{if(typeof EVENT_BARS!=="undefined"&&!EVENT_BARS.includes("bg-slide"))EVENT_BARS.unshift("bg-slide")}catch(e){}b=document.createElement("button");b.type="button";b.id="bg-slide";b.className="lot-bar";b.onclick=open;sp.appendChild(b);if(typeof evCar==="function")evCar()}
 const d=D();let t=d.n,g=R&&R.gold.find(x=>n>=x.f&&n<x.t);if(n<d.from)t=d.n+" · в 00:01";else if(n>=d.end)t=d.n+" · итоги";else if(g)t="×2 сейчас: "+g.n;else if(R)t=d.n+" · "+R.s+" очк.";
 const h='<i aria-hidden="true">'+d.ic+'</i><span><b>'+E(t)+'</b><small>'+d.sub+'</small></span><em aria-hidden="true">›</em>';if(b.innerHTML!==h)b.innerHTML=h}
const on=()=>{try{return typeof S!=="undefined"&&S&&typeof ONLINE!=="undefined"&&ONLINE}catch(e){return false}};
setInterval(()=>{if(on()){slide();if(now()>=FROM&&now()<SHOW&&Date.now()-last>12e4&&Date.now()>quiet&&!document.hidden)load()}},4000);
{const mo=window.menuOpen;if(typeof mo==="function")window.menuOpen=menuOpen=function(){const x=mo.apply(this,arguments);try{if(on()&&now()>FROM-2*36e5&&now()<SHOW){const box=document.querySelector("#drw .drw-b");if(box&&!box.querySelector("[data-bg]")){const b=document.createElement("button");b.type="button";b.className="drw-ban";b.dataset.bg="1";b.style.background="linear-gradient(135deg,#8a1230,#ff8a3a)";b.innerHTML='<i>'+D().ic+'</i><span><b>'+D().n+'</b><small>'+D().sub+'</small></span><em>›</em>';b.onclick=e=>{e.stopPropagation();open()};(box.querySelector(".m2-now")||box).prepend(b)}}}catch(e){}return x}}
{let q="";try{q=new URLSearchParams(location.search).get("startapp")||window.Telegram?.WebApp?.initDataUnsafe?.start_param||""}catch(e){}if(q==="bingo"){const tm=setInterval(()=>{if(!on()||$("boot"))return;clearInterval(tm);open()},500)}}
})();
