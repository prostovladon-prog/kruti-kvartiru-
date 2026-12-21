/* ❄️🏰 «Осада Ледяной Цитадели» (21.12 19:00 → 31.12 22:00 по Минску).
   Вкладка «Бой → 🏰 Осада», слайд в карусели событий, startapp=siege. Сервер: sg_get / sg_scout / sg_vote / sg_hit. */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const F=n=>String(Math.round(n||0)).replace(/\B(?=(\d{3})+(?!\d))/g," ");
const M=(d,h=0)=>Date.UTC(2026,11,d,h)-3*36e5;
const T0=M(21,19),T1=M(31,22);
const left=ms=>{ms=Math.max(0,ms);const d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5),m=Math.floor(ms%36e5/6e4),s=Math.floor(ms%6e4/1e3);return d?d+" д "+h+" ч":h?h+" ч "+m+" мин":m?m+" мин "+s+" с":s+" с"};
const hm=t=>new Date(t+3*36e5).toISOString().slice(11,16),dm=t=>{const d=new Date(t+3*36e5);return d.getUTCDate()+"."+String(d.getUTCMonth()+1).padStart(2,"0")};
let R=null,busy=false,lastLoad=0,timer=null,showRules=false;

const css=`
#siege{padding:0 12px 20px;color:#eaf6ff}
.sg-hd{display:flex;align-items:center;gap:10px;margin:6px 0 10px}
.sg-hd h2{margin:0;font-size:21px;font-family:var(--display,inherit);letter-spacing:.02em;color:#fff;text-shadow:0 2px 0 #0b1a4a}
.sg-hd small{display:block;font-size:12px;font-weight:800;color:#bfe6ff}
.sg-hd .sg-q{margin-left:auto;flex:none;border:2px solid #9fd8ff;background:#0f2a6a;color:#fff;border-radius:12px;padding:7px 10px;font:inherit;font-weight:900;font-size:12px}
.sg-card{background:linear-gradient(180deg,rgba(18,40,110,.96),rgba(10,20,64,.96));border:2px solid #9fd8ff;border-radius:18px;padding:12px;margin:0 0 12px;box-shadow:0 6px 18px rgba(0,0,0,.3)}
.sg-card.gold{border-color:#ffd23f}
.sg-card h3{margin:0 0 8px;font-size:16px;color:#fff;display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px}
.sg-card h3 em{margin-left:auto;font-style:normal;font-size:12px;color:#ffe9a8;font-weight:800}
.sg-card p{margin:6px 0;font-size:13px;line-height:1.4;color:#d7ecff}
.sg-svg{display:block;width:100%;height:auto;border-radius:16px;border:2px solid #9fd8ff;background:#0a1640;margin-bottom:12px}
.sg-bar{height:14px;border-radius:8px;background:rgba(255,255,255,.12);overflow:hidden;margin:6px 0 4px;position:relative}
.sg-bar i{display:block;height:100%;background:linear-gradient(90deg,#7fd6ff,#ffffff);border-radius:8px;transition:width .6s}
.sg-bar.gold i{background:linear-gradient(90deg,#ffb92e,#ffe680)}
.sg-bar.red i{background:linear-gradient(90deg,#ff4d6d,#ffb38a)}
.sg-row{display:flex;justify-content:space-between;gap:8px;font-size:12.5px;font-weight:800;color:#cfe8ff}
.sg-btn{display:block;width:100%;border:2.5px solid #ffd23f;border-radius:16px;padding:13px;font:inherit;font-weight:900;font-size:16px;color:#2a1200;background:linear-gradient(180deg,#ffe066,#ffb21e);box-shadow:0 4px 0 #8a4a00;margin-top:8px}
.sg-btn:disabled{filter:grayscale(.7);opacity:.6}
.sg-btn.ice{color:#fff;background:linear-gradient(180deg,#4aa8ff,#1a4ad0);border-color:#bfe6ff;box-shadow:0 4px 0 #0a1a5a}
.sg-btn:active{transform:translateY(3px);box-shadow:0 1px 0 #8a4a00}
.sg-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:7px;margin:8px 0}
.sg-cell{aspect-ratio:1;border-radius:12px;border:2px solid #6fb8ff;background:linear-gradient(180deg,#d9f1ff,#8cc8ff);font:inherit;font-size:22px;display:grid;place-items:center;color:#0a1a4a;box-shadow:inset 0 -4px 0 rgba(0,40,120,.25)}
.sg-cell b{font-size:10px;display:block;font-weight:900;line-height:1}
.sg-cell.r0{background:linear-gradient(180deg,#5a6a9a,#2a3460);color:#cfe0ff;border-color:#3a4a80}
.sg-cell.r1{background:linear-gradient(180deg,#ffb36b,#ff6a2a);color:#fff;border-color:#ffd23f}
.sg-cell.r2{background:linear-gradient(180deg,#ffe066,#ff9a1a);border-color:#fff;color:#2a1200;animation:sgPulse 1s ease-in-out infinite alternate}
.sg-cell.me{outline:2px solid #fff;outline-offset:1px}
@keyframes sgPulse{to{box-shadow:0 0 18px #ffd23f}}
.sg-tac{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-top:6px}
.sg-tac button{border:2px solid #6fb8ff;border-radius:14px;background:rgba(255,255,255,.06);color:#fff;font:inherit;padding:8px 4px;display:grid;justify-items:center;gap:2px;text-align:center}
.sg-tac button i{font-style:normal;font-size:24px}
.sg-tac button b{font-size:13px}
.sg-tac button small{font-size:10px;line-height:1.2;color:#cfe8ff}
.sg-tac button u{text-decoration:none;font-size:11px;font-weight:900;color:#ffe9a8}
.sg-tac button.on{border-color:#ffd23f;background:linear-gradient(180deg,rgba(255,210,63,.3),rgba(255,140,0,.15))}
.sg-tac button.win{box-shadow:0 0 0 2px #ffd23f,0 0 14px rgba(255,210,63,.5)}
.sg-parts{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}
.sg-part{border-radius:14px;padding:8px 6px;text-align:center;background:rgba(255,255,255,.06);border:1.5px solid rgba(159,216,255,.35);font-size:11px;color:#cfe8ff}
.sg-part i{display:block;font-style:normal;font-size:22px}
.sg-part b{display:block;font-size:12.5px;color:#fff}
.sg-part.now{border-color:#ffd23f;background:rgba(255,210,63,.12)}
.sg-part.done{border-color:#5dff8f;background:rgba(40,200,110,.15)}
.sg-list{list-style:none;margin:0;padding:0}
.sg-list li{display:flex;gap:8px;align-items:center;padding:6px 2px;border-top:1px solid rgba(255,255,255,.08);font-size:13px}
.sg-list li:first-child{border-top:0}
.sg-list li span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sg-list li b{color:#ffe9a8}
.sg-list li.me{background:rgba(255,210,63,.12);border-radius:8px}
.sg-trk{display:grid;grid-template-columns:repeat(5,1fr);gap:5px;margin-top:6px}
.sg-trk div{border-radius:10px;padding:6px 3px;text-align:center;font-size:10px;line-height:1.2;background:rgba(255,255,255,.06);border:1.5px solid rgba(159,216,255,.3)}
.sg-trk div b{display:block;font-size:12px;color:#fff}
.sg-trk div.got{border-color:#5dff8f;background:rgba(40,200,110,.18)}
.sg-ban{display:flex;gap:10px;align-items:center;padding:10px 12px;border-radius:14px;background:linear-gradient(90deg,#1e9a52,#3ddc84);color:#fff;font-weight:900;font-size:13px;margin-bottom:12px;border:2px solid #b8ffd0}
.sg-ban.warn{background:linear-gradient(90deg,#c41d2e,#ff6a3a);border-color:#ffd0c0}
.sg-ban button{margin-left:auto;flex:none;border:2px solid #fff;border-radius:10px;background:rgba(0,0,0,.2);color:#fff;font:inherit;font-weight:900;padding:6px 10px}
.sg-rules ol{margin:6px 0 0;padding-left:18px;font-size:12.5px;line-height:1.45;color:#d7ecff}
.sg-rules li{margin-bottom:5px}
.sg-big{font-size:28px;font-weight:900;color:#fff;font-family:var(--display,inherit)}
#sg-slide{background:linear-gradient(90deg,#123a9a,#4aa8ff)!important;color:#fff}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);

/* ---------- рисованная цитадель ---------- */
function citadel(o){
  const pr=o.prog||[],cur=o.cur,ph=o.phase;
  const S=i=>{const p=pr[i]||{},pct=p.hp?Math.min(1,p.dmg/p.hp):0;return {broke:!!p.broke,pct,now:i===cur&&ph==="siege"}};
  const fill=(i,a,b)=>{const s=S(i);return s.broke?"#3a4466":`url(#${a})`};
  const glow=i=>S(i).now&&!S(i).broke?' filter="url(#sgGlow)"':"";
  const cracks=(i,path)=>{const s=S(i);if(s.broke||s.pct<.15)return "";const n=Math.ceil(s.pct*4);return path.slice(0,n).map(d=>`<path d="${d}" stroke="#0a1a4a" stroke-width="1.6" fill="none" opacity=".75"/>`).join("")};
  const flag=(i,x,y)=>S(i).broke?`<g transform="translate(${x},${y})"><rect x="0" y="-22" width="2" height="24" fill="#ffd23f"/><path d="M2 -22 L18 -17 L2 -12Z" fill="#ff4d6d"/></g>`:"";
  const king=ph==="king"||ph==="end"||(pr[5]&&pr[5].broke);
  return `<svg class="sg-svg" viewBox="0 0 360 230" role="img" aria-label="Ледяная цитадель">
  <defs>
   <linearGradient id="sgSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070d2e"/><stop offset=".7" stop-color="#1a3a8a"/><stop offset="1" stop-color="#3a6ad0"/></linearGradient>
   <linearGradient id="sgIce" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2fbff"/><stop offset=".55" stop-color="#a9dcff"/><stop offset="1" stop-color="#5aa6ea"/></linearGradient>
   <linearGradient id="sgIce2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7cc4ff"/><stop offset=".5" stop-color="#e6f7ff"/><stop offset="1" stop-color="#6ab6f6"/></linearGradient>
   <linearGradient id="sgWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a9ae8"/><stop offset="1" stop-color="#173c8a"/></linearGradient>
   <linearGradient id="sgGate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a5a3a"/><stop offset="1" stop-color="#3a2410"/></linearGradient>
   <linearGradient id="sgGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1a8"/><stop offset="1" stop-color="#ffb21e"/></linearGradient>
   <filter id="sgGlow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3" result="b"/><feFlood flood-color="#ffd23f" flood-opacity=".9"/><feComposite in2="b" operator="in"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>
  <rect width="360" height="230" fill="url(#sgSky)"/>
  ${[[30,20],[80,40],[130,14],[250,26],[300,46],[335,16],[200,10],[60,70],[320,80]].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${i%3?1:1.6}" fill="#fff" opacity=".85"><animate attributeName="opacity" values=".3;1;.3" dur="${2+i%4}s" repeatCount="indefinite"/></circle>`).join("")}
  <circle cx="300" cy="38" r="16" fill="#fffbe0" opacity=".95"/><circle cx="306" cy="34" r="14" fill="#1a2a6a" opacity=".55"/>
  <path d="M0 150 L50 120 L95 140 L140 112 L190 138 L240 108 L290 136 L360 116 L360 160 L0 160Z" fill="#2a4a9a" opacity=".55"/>
  <!-- 5 тронный зал -->
  <g${glow(5)}><rect x="140" y="52" width="80" height="58" fill="${fill(5,"sgIce")}" stroke="#fff" stroke-width="1.5"/>
   <path d="M134 56 L180 18 L226 56Z" fill="${fill(5,"sgIce2")}" stroke="#fff" stroke-width="1.5"/>
   <path d="M170 18 L176 6 L180 14 L184 6 L190 18Z" fill="url(#sgGold)"/>
   <rect x="170" y="78" width="20" height="32" rx="10" fill="#0a1a4a" opacity=".8"/>${king&&!(pr[5]&&pr[5].broke)?"":""}
   ${cracks(5,["M150 60 l8 14 l-4 10","M210 64 l-6 12 l5 9","M160 95 l10 6","M195 90 l-8 8"])}</g>
  <!-- 4 двор -->
  <g${glow(4)}><rect x="108" y="96" width="144" height="34" fill="${fill(4,"sgIce")}" stroke="#fff" stroke-width="1.5"/>
   ${[0,1,2,3,4,5,6,7,8].map(k=>`<rect x="${110+k*16}" y="90" width="9" height="8" fill="${fill(4,"sgIce")}" stroke="#fff" stroke-width="1"/>`).join("")}
   ${cracks(4,["M120 100 l6 12 l-3 10","M240 104 l-7 10","M150 120 l12 -4","M215 118 l-9 6"])}</g>
  <!-- 3 башни -->
  <g${glow(3)}>${[[56,"L"],[276,"R"]].map(([x])=>`<rect x="${x}" y="70" width="30" height="92" fill="${fill(3,"sgIce")}" stroke="#fff" stroke-width="1.5"/><path d="M${x-5} 72 L${x+15} 34 L${x+35} 72Z" fill="${fill(3,"sgIce2")}" stroke="#fff" stroke-width="1.5"/><rect x="${x+10}" y="92" width="10" height="16" rx="5" fill="#0a1a4a" opacity=".75"/>`).join("")}
   ${cracks(3,["M62 90 l8 14 l-5 12","M290 96 l-6 12 l4 10","M66 130 l10 8","M282 136 l-8 6"])}</g>
  <!-- 1 стена -->
  <g${glow(1)}><rect x="40" y="128" width="280" height="44" fill="${fill(1,"sgIce")}" stroke="#fff" stroke-width="1.5"/>
   ${[...Array(14)].map((_,k)=>`<rect x="${42+k*20}" y="120" width="12" height="10" fill="${fill(1,"sgIce")}" stroke="#fff" stroke-width="1"/>`).join("")}
   ${cracks(1,["M70 134 l10 16 l-6 14","M290 134 l-9 14 l6 12","M110 160 l14 -6","M250 158 l-12 -6"])}</g>
  <!-- 2 ворота -->
  <g${glow(2)}><path d="M158 172 L158 146 Q180 124 202 146 L202 172Z" fill="${S(2).broke?"#1a1430":"url(#sgGate)"}" stroke="#ffd23f" stroke-width="2"/>
   ${S(2).broke?"":`<path d="M168 172 V144 M180 172 V136 M192 172 V144" stroke="#2a1608" stroke-width="2"/><circle cx="180" cy="158" r="3" fill="#ffd23f"/>`}
   ${cracks(2,["M164 150 l8 10","M196 150 l-8 10","M172 166 l16 -4","M176 140 l4 10"])}</g>
  <!-- 0 ров -->
  <g${glow(0)}><path d="M0 176 Q90 168 180 176 T360 176 L360 230 L0 230Z" fill="${S(0).broke?"#c9e6ff":"url(#sgWater)"}"/>
   ${S(0).broke?`<rect x="150" y="174" width="60" height="10" rx="3" fill="#8a5a2a" stroke="#ffd23f"/>`:`<path d="M20 194 q15 -5 30 0 t30 0 M120 206 q15 -5 30 0 t30 0 M240 196 q15 -5 30 0 t30 0" stroke="#bfe6ff" stroke-width="2" fill="none" opacity=".7"/>`}
   ${cracks(0,["M40 190 l20 6","M300 200 l-20 4","M150 214 l24 -4","M220 188 l18 8"])}</g>
  ${flag(0,214,176)}${flag(1,46,128)}${flag(2,203,146)}${flag(3,86,70)}${flag(4,250,96)}${flag(5,218,56)}
  ${king?`<g transform="translate(180,40)"><circle r="16" fill="#e6f7ff" stroke="#9fd8ff" stroke-width="2"/><path d="M-12 -12 L-6 -22 L0 -13 L6 -22 L12 -12Z" fill="url(#sgGold)"/><circle cx="-5" cy="-2" r="2.4" fill="#0a1a4a"/><circle cx="5" cy="-2" r="2.4" fill="#0a1a4a"/><path d="M-6 7 Q0 3 6 7" stroke="#0a1a4a" stroke-width="2" fill="none"/></g>`:""}
  </svg>`}

/* ---------- блоки ---------- */
function rules(o){return `<div class="sg-card sg-rules"><h3>📜 Правила осады</h3><ol>
 <li><b>21.12 с 19:00 — разведка.</b> У каждого 3 попытки найти слабое место стены. «Тепло» — рядом, «Здесь!» — нашли. Клан, нашедший слабое место до полуночи, получает +10% урона на всю осаду. За 3 разведки — 50 000 🪙.</li>
 <li><b>22–30.12 — штурм.</b> Каждый день открывается следующая часть: ров, стена, ворота, башни (2 дня), двор (2 дня), тронный зал (2 дня).</li>
 <li><b>Урон наносится обычной игрой</b> с 22.12: прокрутки, обычные и рейтинговые бои, тапы в лагере, поединки рыцаря, Башня, время в игре. Всё, что сделано до 22.12, на осаду не влияет и ни у кого не отнимается.</li>
 <li><b>Тактика.</b> Клан голосует до 2:00 ночи после открытия части: 🪵 таран (×2 за бои), ⛏ подкоп (×2 за лагерь, рыцаря, Башню) или 🪜 лестницы (×2 за прокрутки и время в игре).</li>
 <li><b>Честно для всех кланов:</b> прочность части зависит от числа активных игроков клана — маленький клан может взять стену так же, как большой. Лимит урона — ${o.cfg.dayCap} в день на игрока.</li>
 <li><b>Ничего не сгорает.</b> Не добили часть — она всё равно открывает следующую, а монеты дадут по проценту.</li>
 <li><b>Награды за часть</b> — каждому, кто внёс от ${o.cfg.minPart} урона: ${o.parts.map(p=>p.ic+" "+p.prize).join("; ")}.</li>
 <li><b>Вся цитадель взята</b> — каждому участнику клана (от 50 урона): ${E(o.full)}.</li>
 <li><b>31.12 в 20:00–22:00 — Ледяной король.</b> 10 ударов на игрока (раз в 20 с). Каждому, кто ударил: ${E(o.kingPrize.hit)}. Победили короля — ещё ${E(o.kingPrize.kill)}. Топ-3 клана осады: ${o.kingPrize.top.join(" / ")} ⭐ каждому участнику.</li>
 <li><b>Карт в наградах нет</b> — механика карт не меняется.</li></ol></div>`}
function subTxt(o){const now=o.now;let sub="";
 if(o.phase==="soon")sub="Разведка через "+left(o.scout-now);else if(o.phase==="scout")sub="Разведка · штурм через "+left(o.start-now);
 else if(o.phase==="siege"){const P=o.parts[o.cur];sub=P.ic+" «"+P.n+"» · до "+dm(P.to)+" "+hm(P.to)+" ("+left(P.to-now)+")"}
 else if(o.phase==="wait")sub="Ледяной король через "+left(o.king-now);else if(o.phase==="king")sub="Бой с королём · ещё "+left(o.kingEnd-now);else sub="Осада завершена";return sub}
function head(o){const sub=subTxt(o);
 return `<div class="sg-hd"><div><h2>🏰 Осада Ледяной Цитадели</h2><small id="sg-sub">${E(sub)}</small></div><button type="button" class="sg-q" data-sg="rules">${showRules?"✕ Скрыть":"📜 Правила"}</button></div>`}
function noClan(o){return o.clan?"":`<div class="sg-ban warn">⚔️ Осаду ведут кланы. Без клана копится только личный путь.<button type="button" data-sg="clan">В клан</button></div>`}
function scoutCard(o){const n=o.sc.n,max=o.cfg.scoutN,C=new Map(o.sc.cells.map(x=>[x.c,x])),lab=["❄️","🔥","💥"],tl=["холодно","тепло","здесь!"];
 return `<div class="sg-card gold"><h3>🔭 Разведка<em>${n}/${max} у тебя</em></h3>
 <p>Выбери место у стены. ${o.clan?"Твой клан видит все разведки.":"Без клана — разведка только для тебя."} ${o.bonus?"<b style='color:#5dff8f'>Слабое место найдено — клану +10% урона на всю осаду!</b>":""}</p>
 <div class="sg-grid">${[...Array(o.cfg.cells)].map((_,i)=>{const c=C.get(i);return c?`<div class="sg-cell r${c.r}${c.me?" me":""}" aria-label="${tl[c.r]}">${lab[c.r]}<b>${tl[c.r]}</b></div>`:`<button type="button" class="sg-cell" data-sg="sc" data-c="${i}" ${n>=max||o.phase!=="scout"?"disabled":""} aria-label="Разведать место ${i+1}">🧱</button>`}).join("")}</div>
 ${n>=max?`<p>✅ Все разведки сделаны${o.clan?"":""} — 50 000 🪙 у тебя. Штурм в полночь!</p>`:`<p>За 3 разведки — <b>50 000 🪙</b>.</p>`}</div>`}
function tacCard(o){if(!o.clan||o.votePart==null||o.votePart<0)return "";const P=o.parts[o.votePart],V=o.votes||{},win=o.tacNow||o.tacLead;
 return `<div class="sg-card"><h3>🗳 Тактика на «${E(P.n)}»<em>${o.voteOpen?"голосование до "+dm(P.from)+" "+hm(P.from+2*36e5):"выбрано"}</em></h3>
 <div class="sg-tac">${o.tac.map(t=>`<button type="button" data-sg="vote" data-t="${t.k}" class="${o.myVote===t.k?"on":""} ${win===t.k?"win":""}" ${o.voteOpen?"":"disabled"}><i>${t.ic}</i><b>${t.n}</b><small>${E(t.d)}</small><u>голосов: ${V[t.k]||0}</u></button>`).join("")}</div>
 ${o.tacNow?`<p>Действует: <b>${E(o.tac.find(t=>t.k===o.tacNow).n)}</b> — ${E(o.tac.find(t=>t.k===o.tacNow).d)}.</p>`:""}</div>`}
function siegeCard(o){if(!o.clan||o.cur<0)return "";const P=o.parts[o.cur],g=o.prog[o.cur],pct=g.hp?Math.min(100,g.dmg/g.hp*100):0;
 return `<div class="sg-card gold"><h3>${P.ic} ${E(P.n)}<em>${g.broke?"✅ ВЗЯТО":Math.floor(pct)+"%"}</em></h3>
 <div class="sg-bar ${g.broke?"gold":""}"><i style="width:${g.broke?100:pct}%"></i></div>
 <div class="sg-row"><span>Клан «${E(o.clanName)}»: ${F(g.dmg)} / ${F(g.hp)}</span><span>${o.bonus?"🔭 +10%":""}</span></div>
 <p>${g.broke?"Часть взята! Награда уже у всех, кто внёс от "+o.cfg.minPart+" урона. Можно продолжать — урон идёт в топ кланов.":"Награда за взятие: "+E(P.prize)}</p></div>`}
function meCard(o){const d=o.me.day,cap=o.cfg.dayCap,t=o.me.total;
 return `<div class="sg-card"><h3>⚔️ Твой урон<em>всего ${F(t)}</em></h3><div class="sg-bar"><i style="width:${Math.min(100,d/cap*100)}%"></i></div>
 <div class="sg-row"><span>Сегодня: ${F(d)} / ${cap}</span><span>обновляется раз в 30 с</span></div>
 <p>Крути карточки, дерись, тапай в лагере, проводи поединки рыцаря — всё это бьёт по стенам.</p>
 <div class="sg-trk">${o.track.map(x=>`<div class="${t>=x.n?"got":""}"><b>${x.n}</b>${E(x.prize)}</div>`).join("")}</div></div>`}
function partsCard(o){return `<div class="sg-card"><h3>🗺 Путь к трону</h3><div class="sg-parts">${o.parts.map((P,i)=>{const g=o.prog?o.prog[i]:null,done=g&&g.broke,now=i===o.cur;
 return `<div class="sg-part ${done?"done":now?"now":""}"><i>${done?"✅":P.ic}</i><b>${E(P.n)}</b>${dm(P.from)}${P.to-P.from>864e5?"–"+dm(P.to-1):""}${g&&g.hp&&!done?"<br>"+Math.min(99,Math.floor(g.dmg/g.hp*100))+"%":""}</div>`}).join("")}</div>
 <p>Взять все 6 частей — <b>${E(o.full)}</b> каждому участнику клана.</p></div>`}
function kingCard(o){if(o.phase!=="king"&&o.phase!=="wait"&&o.phase!=="end")return "";const K=o.king||{};
 if(o.phase==="wait")return `<div class="sg-card gold"><h3>👑 Ледяной король</h3><p>Выйдет 31.12 в 20:00 по Минску — через <b>${left(o.king-o.now)}</b>. У каждого будет 10 ударов. Каждому, кто ударит: ${E(o.kingPrize.hit)}.</p></div>`;
 const pct=K.hp?Math.min(100,(K.cdmg||0)/K.hp*100):0,cd=Math.max(0,(K.last||0)+o.cfg.cd-SN()),left10=o.cfg.hits-(K.hits||0);
 return `<div class="sg-card gold"><h3>👑 Ледяной король<em>${K.broke?"ПОВЕРЖЕН":Math.floor(100-pct)+"% льда"}</em></h3>
 ${o.clan?`<div class="sg-bar red"><i style="width:${100-pct}%"></i></div><div class="sg-row"><span>Клан нанёс ${F(K.cdmg||0)} / ${F(K.hp||0)}</span><span>ты: ${F(K.dmg||0)}</span></div>`:""}
 ${o.phase==="king"?`<button type="button" class="sg-btn" data-sg="hit" id="sg-hit" ${!o.clan||left10<=0||cd>0?"disabled":""}>${left10<=0?"Все удары сделаны ✅":cd>0?"Следующий удар через "+Math.ceil(cd/1000)+" с":"⚔️ Ударить ("+left10+" из "+o.cfg.hits+")"}</button>`:"<p>Бой окончен. Все награды начислены.</p>"}</div>`}
function membersCard(o){if(!o.clan||!o.members||!o.members.length)return "";return `<div class="sg-card"><h3>🛡 Клан «${E(o.clanName)}»</h3><ul class="sg-list">${o.members.map((m,i)=>`<li class="${m.me?"me":""}">${i+1}.<span>${E(m.name)}</span><b>${F(m.s)}</b></li>`).join("")}</ul></div>`}
function topCard(o){if(!o.top||!o.top.length)return "";return `<div class="sg-card"><h3>🏆 Топ кланов осады</h3><ul class="sg-list">${o.top.map((c,i)=>`<li class="${c.me?"me":""}">${["🥇","🥈","🥉"][i]||(i+1)+"."}<span>${E(c.name)}</span><b>${F(c.s)}</b></li>`).join("")}</ul><p>После короля топ-3: ${o.kingPrize.top.join(" / ")} ⭐ каждому участнику.</p></div>`}

function draw(){const box=$("siege");if(!box||!R)return;const o=R;
 let h=head(o)+(showRules?rules(o):"")+citadel(o)+noClan(o);
 if(o.phase==="soon")h+=`<div class="sg-card gold"><h3>🔭 Скоро разведка</h3><p>Начало в <b>19:00</b> по Минску — через <b class="sg-big">${left(o.scout-o.now)}</b></p><p>Урон начнёт считаться с 22.12 00:00 — у всех равный старт.</p></div>`+rules(o);
 else if(o.phase==="scout")h+=scoutCard(o)+tacCard(o)+partsCard(o);
 else if(o.phase==="siege")h+=siegeCard(o)+tacCard(o)+meCard(o)+partsCard(o)+membersCard(o)+topCard(o);
 else h+=kingCard(o)+partsCard(o)+membersCard(o)+topCard(o)+meCard(o);
 box.innerHTML=h}
async function load(force){if(typeof ONLINE!=="undefined"&&!ONLINE){const b=$("siege");if(b&&!b.innerHTML)b.innerHTML='<div class="sg-card"><h3>🏰 Осада Ледяной Цитадели</h3><p>Осада работает в игре через Telegram — @VoinyEpohBot</p></div>';return}if(busy)return;if(!force&&Date.now()-lastLoad<8e3)return;busy=true;try{const r=await act("sg_get");if(r){r.off=r.now-Date.now();R=r;lastLoad=Date.now();draw();slide()}}catch(e){}finally{busy=false}}
function open(){if(typeof setTab==="function")setTab("siege")}
window.openSiege=open;window.__sgView=d=>{d.off=d.off||0;R=d;draw()};const SN=()=>Date.now()+(R&&R.off||0);

document.addEventListener("click",async e=>{const b=e.target.closest("[data-sg]");if(!b||!b.closest("#siege"))return;const k=b.dataset.sg;
 try{if(typeof hap==="function")hap("light")}catch(x){}
 if(k==="rules"){showRules=!showRules;draw();return}
 if(k==="clan"){try{goSub("clan")}catch(x){}return}
 if(k==="sc"){b.disabled=true;try{const r=await act("sg_scout",{c:+b.dataset.c});if(r){toast(r.res===2?(r.found?"💥 Слабое место найдено! Клану +10% урона":"💥 Здесь!"):r.res===1?"🔥 Тепло — слабое место рядом":"❄️ Холодно");if(r.paid)setTimeout(()=>toast("🎁 +50 000 🪙 за разведку"),1200);if(r.res===2)try{burst(2)}catch(x){}}}catch(x){}load(true);return}
 if(k==="vote"){try{const r=await act("sg_vote",{t:b.dataset.t});if(r)toast("🗳 Голос принят")}catch(x){}load(true);return}
 if(k==="hit"){b.disabled=true;try{const r=await act("sg_hit");if(r){toast((r.killed?"👑💥 Король повержен! ":"⚔️ ")+"-"+r.dmg+" льда");try{sfx.coin()}catch(x){}if(r.killed)try{burst(3)}catch(x){}}}catch(x){}load(true);return}});

/* ---------- вкладка и обновление ---------- */
if(typeof setTab==="function"){const _st=setTab;setTab=function(t){const r=_st.apply(this,arguments);if(t==="siege"){draw();load(true)}return r}}
setInterval(()=>{const s=$("sec-siege");if(s&&!s.hidden){if(R){R.now=SN();const sub=$("sg-sub");if(sub){const t=subTxt(R);if(sub.textContent!==t)sub.textContent=t}
  const h=$("sg-hit");if(h&&R.king){const K=R.king,cd=Math.max(0,(K.last||0)+R.cfg.cd-SN()),l=R.cfg.hits-(K.hits||0);const t=l<=0?"Все удары сделаны ✅":cd>0?"Следующий удар через "+Math.ceil(cd/1000)+" с":"⚔️ Ударить ("+l+" из "+R.cfg.hits+")";if(h.textContent!==t){h.textContent=t;h.disabled=!R.clan||l<=0||cd>0}}
  if(R.phase==="soon"&&R.now>=R.scout||R.phase==="scout"&&R.now>=R.start||R.phase==="wait"&&R.now>=R.king||R.phase==="king"&&R.now>=R.kingEnd)load(true)}load()}else if(Date.now()-lastLoad>6e4)load()},1000);

/* ---------- слайд в карусели событий на главной ---------- */
function slide(){const now=Date.now();if(now<T0-12*36e5||now>T1+6*36e5)return;const sp=$("sec-spin");if(!sp)return;let b=$("sg-slide");
 if(!b){try{if(typeof EVENT_BARS!=="undefined"&&!EVENT_BARS.includes("sg-slide"))EVENT_BARS.unshift("sg-slide")}catch(e){}
  b=document.createElement("button");b.type="button";b.id="sg-slide";b.className="lot-bar";b.onclick=open;sp.appendChild(b);if(typeof evCar==="function")evCar()}
 const o=R;let t="Осада Ледяной Цитадели",s="клановое событие до 31.12";
 if(o){if(o.phase==="soon")t="🔭 Разведка в 19:00";else if(o.phase==="scout")t="🔭 Разведка — найди слабое место";else if(o.phase==="siege"&&o.prog&&o.cur>=0){const g=o.prog[o.cur];t=o.parts[o.cur].n+": "+(g.broke?"взято ✅":Math.floor(Math.min(1,g.dmg/Math.max(1,g.hp))*100)+"%")}else if(o.phase==="wait")t="👑 Король в 20:00";else if(o.phase==="king")t="👑 Бей Ледяного короля!";}
 const html='<i aria-hidden="true">🏰</i><span><b>'+E(t)+'</b><small>'+E(s)+'</small></span><em aria-hidden="true">›</em>';if(b.innerHTML!==html)b.innerHTML=html}
setInterval(()=>{try{if(typeof S!=="undefined"&&S&&typeof ONLINE!=="undefined"&&ONLINE)slide()}catch(e){}},3000);

/* ---------- startapp=siege ---------- */
{const q=(()=>{try{return new URLSearchParams(location.search).get("startapp")||(window.Telegram&&Telegram.WebApp&&Telegram.WebApp.initDataUnsafe&&Telegram.WebApp.initDataUnsafe.start_param)||""}catch(e){return ""}})();
 if(q==="siege"){const tm=setInterval(()=>{if(typeof S==="undefined"||!S||$("boot"))return;clearInterval(tm);open()},500)}}
})();
