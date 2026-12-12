(()=>{
const start=Date.UTC(2026,11,11,15),end=Date.UTC(2026,11,11,20,59),$=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]));
let R,cards=[],pick=[],moves=["s","d","c"],tac="rush",off=0,busy=false,msg="",page=0,search="";
const now=()=>Date.now()+off,live=()=>now()>=start&&now()<end+864e5;
const css=document.createElement("style");css.textContent=`
#vault11{position:fixed;inset:0;z-index:2147483000;overflow-y:auto;overscroll-behavior:contain;background:linear-gradient(155deg,#331463,#090d25 65%);color:white;padding: max(95px,var(--tg-content-safe-area-inset-top,0px)) 14px 100px;font:15px/1.45 Arial;box-sizing:border-box}
#vault11 article{max-width:510px;margin:auto}#vault11 section,#vault11 details{background:#161a3c;border:1px solid #7662ae;border-radius:18px;padding:13px;margin:10px 0;overflow-wrap:anywhere}
#vault11 button,#vaultEntry{border:1px solid #7062ad;border-radius:12px;padding:11px 6px;background:#292350;color:white;font-weight:900;cursor:pointer}
#vault11 .on,#vault11 #take{background:#ffce24;color:#1b103a;border-color:#fff29c}
#vault11 .row{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;margin:7px 0}
#vault11 .row button{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px}
#vault11 .face{height:62px;position:relative;display:block;overflow:hidden}#vault11 .face svg,#vault11 .face img{width:100%;height:100%}
#vault11 #take,#vaultEntry{width:100%;font-size:16px;padding:15px}#vault11 #take:disabled{background:#484263;color:white}
#vaultEntry{background:linear-gradient(115deg,#7815ae,#c42356);border:2px solid #ffcc36;margin:8px 0}
#vault11 header{text-align:center;padding:20px 6px;background:radial-gradient(ellipse at top,#a63390,#271852);border:2px solid gold;border-radius:20px}
#vault11 strong{color:#ffda43;font-size:24px}#vault11 summary{font-weight:bold;color:gold}#vault11 input{width:100%;box-sizing:border-box;padding:10px;border-radius:10px}
`;document.head.appendChild(css);
function update(r){
 R=r;off=r.now-Date.now();
 const o=r.history[0];
 $("vh").innerHTML='<b>👑 ПОХИЩЕНИЕ СОКРОВИЩ</b><br><strong>💰 '+r.gold+' ⭐</strong><br>'+(o?'Хранитель · '+esc(o.name):'Сундук свободен')+'<br>11 декабря · до 23:59 по Минску';
 $("vlog").innerHTML=r.history.map(x=>new Date(x.at+10800000).toISOString().slice(11,19)+' · '+esc(x.name)).join('<br>')||'Захватов пока нет';
 $("vw").innerHTML=r.winners.map(w=>esc(w.label)+' · '+esc(w.name)+' +'+w.stars+' ⭐').join('<br>');
 clock();
}
function clock(){
 if(!$("take")||!R)return;
 const b=$("take"),wait=Math.ceil((R.until-now())/1000);
 b.disabled=busy||R.mine||wait>0||now()>=end;
 b.textContent=now()>=end?"Завершено":busy?"Идёт бой…":R.mine?"Ты хранитель! "+(wait>0?"🛡 "+wait+" с":""):wait>0?"🛡 Защита · "+wait+" с":R.rev?"⚔️ Атаковать бесплатно":"👑 Забрать сундук";
}
function deck(){
 const list=cards.filter(c=>HEROES[c.h][0].toLowerCase().includes(search));
 $("vdeck").innerHTML=list.slice(page*9,page*9+9).map(c=>'<button data-card="'+c.id+'" class="'+(pick.includes(c.id)?'on':'')+'"><span class="face">'+portrait(c.h,null,1)+'</span>'+['💪','🛡','🌀'][c.cl]+esc(HEROES[c.h][0])+'<br>№'+esc(c.sn)+'</button>').join("");
 $("vpage").textContent=(page+1)+' / '+Math.max(1,Math.ceil(list.length/9));$("vnext").disabled=(page+1)*9>=list.length;
 $("vpick").innerHTML=[0,1,2].map(i=>{const c=cards.find(x=>x.id===pick[i]);return '<button data-drop="'+i+'">'+(i+1)+' · '+(c?esc(HEROES[c.h][0]):cards.length<3&&i>=cards.length?'Страж':'Выбери')+'</button>'}).join("");
}
async function refresh(){if(busy||!$("vault11"))return;const r=await act("vault_status");if(r&&$("vault11")&&!busy&&r.rev>=R.rev)update(r)}
async function open(){
 if($("vault11")||busy)return;
 busy=true;const r=await act("vault_get");busy=false;if(!r)return;
 cards=r.cards;pick=cards.slice(0,3).map(c=>c.id);page=0;search="";
 const el=document.createElement("div");el.id="vault11";
 el.innerHTML=`<article><button id="vback">← Назад</button><header id="vh"></header><div id="vw"></div>
 <section><div id="vmsg"></div><button id="take"></button>∞ Попытки бесплатны · Сила равна</section>
 <details><summary>📖 Правила и награды</summary><p>Первый забирает свободный сундук без боя и получает 100 прокруток дополнительно. Первый захват или первый завершённый бой даёт 20 прокруток один раз. После захвата защита 3 минуты. Между боями 3 секунды.</p>
 <p>Для захвата выиграй 2 раунда из 3. Карты сражаются по порядку. 💪 сильнее 🌀, 🌀 сильнее 🛡, 🛡 сильнее 💪. Рыцарь делает 3 хода. Удар побеждает хитрость, хитрость — защиту, защита — удар. Для дракона натиск побеждает хитрость, хитрость — оборону, оборона — натиск. Влияют стихия, удача и победа в предыдущем раунде. Отряд при захвате остаётся защищать сундук. Если бойцов не хватает, их заменяют стражи. Карты и попытки других режимов не тратятся.</p>
 <p>С 18:00 каждые 15 минут сумма растёт с 500 до 1 000 ⭐. В 23:59 последний владелец получает 1 000 ⭐, за суммарное время владения — 300 ⭐, за число захватов — 200 ⭐. При равенстве выигрывает тот, кто раньше впервые взял сундук. Награды складываются на игровом балансе.</p></details>
 <section>🃏 Порядок карт · нажми для замены<div class="row" id="vpick"></div><details><summary>Сменить карты</summary><input id="vsearch" placeholder="Имя героя"><div class="row" id="vdeck"></div><div class="row"><button id="vprev">←</button><b id="vpage"></b><button id="vnext">→</button></div></details></section>
 <section>🛡 Рыцарь · нажми, чтобы сменить ход<div class="row" id="vm"></div>🐉 Тактика дракона<div class="row" id="vt"></div></section>
 <section>🏆 Последние захваты<div id="vlog"></div></section><button id="vexit">Закрыть</button></article>`;
 document.body.appendChild(el);
 const tactics=()=>{$("vm").innerHTML=moves.map((m,i)=>'<button data-m="'+i+'">'+(i+1)+'. '+({s:"Удар",d:"Защита",c:"Хитрость"})[m]+'</button>').join("");$("vt").innerHTML=["rush","trick","guard"].map(t=>'<button class="'+(t===tac?'on':'')+'" data-t="'+t+'">'+DGA_TAC[t].n+'</button>').join("")};
 $("vsearch").oninput=e=>{search=e.target.value.toLowerCase();page=0;deck()};
 el.onclick=async e=>{
 const b=e.target.closest("button");if(!b||busy)return;const d=b.dataset;
 if(b.id==="vback"||b.id==="vexit"){el.remove();return}
 if(d.drop!=null)pick.splice(+d.drop,1);
 if(d.card){const id=+d.card;if(pick.includes(id))pick=pick.filter(x=>x!==id);else if(pick.length<3)pick.push(id);else return toast("Сначала убери карту из отряда")}
 if(b.id==="vprev")page=Math.max(0,page-1);if(b.id==="vnext")page++;
 if(d.m!=null)moves[d.m]=({s:"d",d:"c",c:"s"})[moves[d.m]];if(d.t)tac=d.t;
 if(b.id==="take"){
 if(pick.length<Math.min(cards.length,3)){ $("vmsg").textContent="Заполни места в отряде";return}
 busy=true;clock();const x=await act("vault_take",{c:pick,m:moves,t:tac,rev:R.rev});busy=false;
 if(x){$("vmsg").textContent=(x.win?"👑 Сундук твой! ":"Защита устояла. ")+x.rounds.map((w,i)=>["Карты","Рыцарь","Дракон"][i]+(w?" ✅":" ❌")).join(" ")+(x.grant?" +"+x.grant+" прокруток":"");}
 await refresh();return}
 deck();tactics()};
 deck();tactics();update(r);
}
let deep=new URLSearchParams(location.search).get("startapp")==="vault1211"||window.Telegram?.WebApp?.initDataUnsafe?.start_param==="vault1211";
setInterval(()=>{if(document.hidden||typeof S==="undefined"||!S||!ONLINE||$("boot"))return;
 const sec=$("sec-spin");if(!live()){$("vaultEntry")?.remove();return}
 if(now()>=end)$("vaultEntry")?.remove();
 else if(sec&&!$("vaultEntry")){const b=document.createElement("button");b.id="vaultEntry";b.textContent="👑 Похищение сокровищ · 1 000 ⭐";b.onclick=open;sec.prepend(b)}
 if(deep){deep=false;open()}clock()},1000);
setInterval(()=>{if(!document.hidden&&$("vault11")&&!R.winners.length)refresh()},10000);
})();

