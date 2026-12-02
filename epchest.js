/* 👑 Сундуки Эпох (2000 ⭐): кинематографичное открытие — тряска, вспышка, лучи, конфетти, карты вылетают и переворачиваются */
(function(){
const EP_COL={ep1:["#ffe9a0","#7a1414","#ffd23a"],ep2:["#ffffff","#1a3aa8","#7ad0ff"],ep3:["#e0f0ff","#1a2a44","#8ab8e8"],ep4:["#ffe0ee","#8a0a2a","#ff7ab0"],ep5:["#ffd23a","#2a0a4a","#ff4ad8"],ep6:["#fff4e0","#7a0a14","#ffd23a"],ep7:["#ffe9a0","#0a1a4a","#3a8aff"],ep8:["#ffffff","#3a1a6a","#ff6ab0"],whole:["#ffe14d","#3a1a00","#ffb02a"],fixhalf:["#7affd8","#0a2a3a","#3ad0ff"],relicc:["#fff6c8","#1a0a3a","#c88aff"]};
if(typeof CHEST_COL!=="undefined")Object.assign(CHEST_COL,EP_COL);
const fmtM=n=>(typeof fmtN==="function"?fmtN(n):String(n));
function epOpen(R,I,k){
  document.getElementById("epx")?.remove();
  const [c1,c2,gl]=EP_COL[k]||EP_COL.ep5,cs=R.cards||[];
  const chips=[];if(R.sp)chips.push("🎴 +"+fmtM(R.sp)+" прокруток");if(R.cash)chips.push("🪙 +"+fmtM(R.cash));if(I.luckH)chips.push("🍀 "+I.luckH+" ч удачи");if(I.castle)chips.push("🏰 +"+I.castle+" ур. замка");
  for(const f of I.frames||[])chips.push("🖼 рамка «"+((FRAMES[f]&&FRAMES[f].k)||f)+"»");if(I.title&&TITLES[I.title])chips.push(TITLES[I.title].ic+" титул «"+TITLES[I.title].n+"»");
  let conf="";for(let i=0;i<70;i++){const a=Math.random()*Math.PI*2,v=180+Math.random()*420,col=[c1,gl,"#fff",c2,"#ffd23a"][i%5];
    conf+=`<i style="--x:${Math.cos(a)*v}px;--y:${Math.sin(a)*v-120}px;--r:${Math.random()*720-360}deg;--d:${(Math.random()*.25).toFixed(2)}s;background:${col};width:${6+Math.random()*10}px;height:${8+Math.random()*16}px"></i>`}
  let suck="";for(let i=0;i<24;i++){const a=i/24*Math.PI*2;suck+=`<b style="--x:${Math.cos(a)*260}px;--y:${Math.sin(a)*260}px;--d:${(i%6)*.12}s;background:${i%2?gl:"#fff"}"></b>`}
  const n=cs.length,spread=n>1?Math.min(12,30/(n-1)):0;
  const cards=cs.map((c,i)=>{const a=(i-(n-1)/2)*spread;return `<div class="epx-c${c.f>=3?" gold":""}" style="--i:${i};--a:${a}deg;--tx:${(i-(n-1)/2)*Math.min(118,280/Math.max(1,n-1))}px"><div class="epx-in"><div class="epx-b" style="background:linear-gradient(135deg,${c1},${c2})"><span>⚔️</span></div><div class="epx-f">${miniSlot(c)}</div></div><small>${HEROES[c.h][0]}<em>${(FIN[c.f]||{}).k||""}</em></small></div>`}).join("");
  const d=document.createElement("div");d.id="epx";d.style.setProperty("--c1",c1);d.style.setProperty("--c2",c2);d.style.setProperty("--gl",gl);
  d.innerHTML=`<div class="epx-bg"></div><div class="epx-rays"></div><div class="epx-flash"></div>
   <div class="epx-title"><small>${k==='relicc'?'✨ ЗАБЫТЫЕ ЭПОХИ':k==='whole'||k==='fixhalf'?'🧩 СОСТАВНОЙ ВОИН':'👑 СУНДУК ЭПОХ'}</small><b>${I.n}</b></div>
   <div class="epx-stage"><div class="epx-suck">${suck}</div><div class="epx-chest">${chestSVG(k,230)}</div><div class="epx-conf">${conf}</div></div>
   <div class="epx-cards">${cards}</div>
   <div class="epx-chips">${chips.map((t,i)=>`<span style="--i:${i}">${t}</span>`).join("")}</div>
   <button type="button" class="craftbtn epx-ok">Забрать всё</button><div class="epx-skip">нажми, чтобы пропустить</div>`;
  document.body.appendChild(d);if(typeof hydrate==="function")hydrate(d);
  const T=[],at=(ms,f)=>T.push(setTimeout(f,ms));
  try{sfx.rumble&&sfx.rumble()}catch(e){}
  at(300,()=>d.classList.add("s1"));                       // сундук падает и трясётся
  at(1700,()=>{d.classList.add("s2");try{sfx.reveal();hapN&&hapN("success")}catch(e){}}); // взрыв света
  at(2300,()=>{d.classList.add("s3");try{sfx.fanfare()}catch(e){}});                      // вылет карт
  cs.forEach((c,i)=>at(2500+i*380,()=>{try{sfx.lock&&sfx.lock()}catch(e){}}));
  at(2600+n*380+500,()=>d.classList.add("s4"));             // награды и кнопка
  const end=()=>{T.forEach(clearTimeout);d.classList.add("s1","s2","s3","s4","fast")};
  d.addEventListener("click",e=>{if(e.target.closest(".epx-ok")){d.classList.add("out");setTimeout(()=>{d.remove();if(typeof renderAll==="function")renderAll()},350);return}if(!d.classList.contains("s4"))end()});
}
window.epOpen=epOpen;
/* 🧩 выбор воина перед покупкой «Целого воина» и «Второй половинки» */
const EPN={10:"🙃 Перевёрнутая печать",11:"🌑 Негатив",12:"🟨 Золотой брак",13:"💙 Синий брак",14:"🧪 Кислотная",15:"🌈 Сдвиг цвета",16:"👥 Двойной оттиск",17:"🎨 Пятно краски",18:"↔️ Сдвиг вбок",20:"🪞 Зеркальная",22:"🖤 Чёрно-белая"};
const prev=(h,f,part)=>miniSlot({id:"pv"+h+"_"+f,h,f,no:1,sn:"000001",part:part||0,hue:HEROES[h][4].hue||40,stats:HEROES[h][4].p.map(k=>440+k*18),v:0,xp:0,wins:0,stars:0});
async function epPick(item){const I=SHOP[item],m=$("modal"),sh=$("msheet");m.hidden=false;sh.innerHTML='<div class="box nickbox tkbox"><h3>👑 '+I.n+'</h3><p class="cln">Загружаю свободных героев…</p></div>';
  const r=await act("ep_free",{item},12000);if(!r)return;const picks=I.mp.map(()=>null);
  const draw=()=>{let h='<div class="box nickbox tkbox whbox"><small class="tk-k">'+fmtN(I.stars)+' ⭐ · ВЫБЕРИ ГЕРОЕВ</small><h3>👑 '+I.n+'</h3><p class="cln">Каждая карта «брака» — <b>одна на весь мир</b>. Серые уже у других игроков.</p>';
    I.mp.forEach((f,k)=>{const tk=new Set(r.taken[f]||[]);h+='<b class="ag-l">Карта '+(k+1)+': '+EPN[f]+' · 1 из 1</b><div class="whg">'+r.pool.map(x=>{const off=tk.has(x)||picks.some((y,j)=>j!==k&&y===x&&I.mp[j]===f);return '<button type="button" class="whp'+(off?' off':'')+(picks[k]===x?' on':'')+'" data-k="'+k+'" data-h="'+x+'"'+(off?' disabled':'')+'>'+prev(x,f)+'<small>'+HEROES[x][0]+(tk.has(x)?'<em>уже у игрока</em>':'')+'</small></button>'}).join("")+'</div>'});
    const ready=picks.every(x=>x!=null);h+='<button type="button" class="craftbtn" id="ep-go"'+(ready?'':' disabled')+'>'+(ready?'⭐ Купить за '+fmtN(I.stars):'Выбери героев для всех карт')+'</button><button type="button" class="ghost" id="wh-x">Отмена</button></div>';
    sh.innerHTML=h;if(typeof hydrate==="function")hydrate(sh);$("wh-x").onclick=closeModal;
    sh.querySelectorAll(".whp:not(.off)").forEach(b=>b.onclick=()=>{picks[+b.dataset.k]=+b.dataset.h;const y=sh.querySelector(".whg")?sh.scrollTop:0;draw()});
    $("ep-go").onclick=()=>{if(!picks.every(x=>x!=null))return;if(!confirm("Купить «"+I.n+"» за "+fmtN(I.stars)+" ⭐?\n"+I.mp.map((f,k)=>EPN[f]+" — "+HEROES[picks[k]][0]).join("\n")))return;closeModal();buyItem({item,picks})}};
  draw()}
async function relicPick(){const m=$("modal"),sh=$("msheet");m.hidden=false;sh.innerHTML='<div class="box nickbox tkbox"><h3>✨ Забытые Эпохи</h3><p class="cln">Загружаю…</p></div>';
  const r=await act("relic_left",{},12000);if(!r)return;const taken=new Set(r.taken||[]),pool=r.pool||[];
  const L=pool.map(h=>{const off=taken.has(h);return '<button type="button" class="whp'+(off?' off':'')+'" data-h="'+h+'"'+(off?' disabled':'')+'>'+prev(h,RELIC_F)+'<small>'+HEROES[h][0]+(off?'<em>уже куплен</em>':'')+'</small></button>'}).join("");
  sh.innerHTML='<div class="box nickbox tkbox whbox"><small class="tk-k">17 500 ⭐ · МЕГАРЕДКИЙ ГЕРОЙ</small><h3>✨ Выбери Забытого героя</h3><p class="cln">Каждого героя этим сундуком можно получить только один раз на всю игру. Свободно: <b>'+(pool.length-taken.size)+' из '+pool.length+'</b></p><div class="whg">'+L+'</div><button type="button" class="ghost" id="wh-x">Отмена</button></div>';
  if(typeof hydrate==="function")hydrate(sh);$("wh-x").onclick=closeModal;
  sh.querySelectorAll(".whp:not(.off)").forEach(b=>b.onclick=()=>{const h=+b.dataset.h;if(!confirm("Купить «"+HEROES[h][0]+"» (Забытые Эпохи) за 17 500 ⭐?"))return;closeModal();buyItem({item:"relicc",h})})}
async function wholePick(){const m=$("modal"),sh=$("msheet");m.hidden=false;sh.innerHTML='<div class="box nickbox tkbox"><h3>🧩 Выбери Золотого воина</h3><p class="cln">Загружаю…</p></div>';
  const r=await act("whole_left",{},12000);if(!r)return;const taken=new Set(r.taken||[]),pool=r.pool||[];
  const L=pool.map(h=>{const off=taken.has(h);return '<button type="button" class="whp'+(off?' off':'')+'" data-h="'+h+'"'+(off?' disabled':'')+'>'+prev(h,4)+'<small>'+HEROES[h][0]+(off?'<em>уже есть в мире</em>':'')+'</small></button>'}).join("");
  sh.innerHTML='<div class="box nickbox tkbox whbox"><small class="tk-k">6999 ⭐ · ЦЕЛАЯ «ОШИБКА ПЕЧАТИ» 1 ИЗ 1</small><h3>🧩 Выбери воина</h3><p class="cln">Целая «Ошибка печати» составного воина — одна на весь мир. Свободно: <b>'+(pool.length-taken.size)+' из '+pool.length+'</b></p><div class="whg">'+L+'</div><button type="button" class="ghost" id="wh-x">Отмена</button></div>';
  if(typeof hydrate==="function")hydrate(sh);$("wh-x").onclick=closeModal;
  sh.querySelectorAll(".whp:not(.off)").forEach(b=>b.onclick=()=>{const h=+b.dataset.h;if(!confirm("Купить целую «Ошибку печати» воина «"+HEROES[h][0]+"» за 6999 ⭐?"))return;closeModal();buyItem({item:"whole",h})})}
function fixPick(){const m=$("modal"),sh=$("msheet");m.hidden=false;const by={};
  for(const c of S.cards||[])if(c.part===1||c.part===2){if(HEROES[c.h][4].rift)continue;const x=by[c.h]||(by[c.h]={l:null,r:null});if(c.part===1)x.l=x.l||c;else x.r=x.r||c}
  const L=Object.keys(by).map(Number).filter(h=>!!by[h].l!==!!by[h].r);
  sh.innerHTML='<div class="box nickbox tkbox whbox"><small class="tk-k">3500 ⭐ · ВТОРАЯ ПОЛОВИНКА + 300 🎴</small><h3>🧩 Какого воина собрать?</h3>'+
   (L.length?'<p class="cln">Здесь воины, у которых у тебя есть только одна половинка. Сундук выдаст вторую той же отделки и сразу соберёт целую карту.</p><div class="whg">'+L.map(h=>{const c=by[h].l||by[h].r;return '<button type="button" class="whp" data-h="'+h+'">'+miniSlot(c)+'<small>'+HEROES[h][0]+'<em>нет '+(by[h].l?'правой':'левой')+'</em></small></button>'}).join("")+'</div>':'<p>У тебя нет воинов с одной половинкой. Половинки выпадают в Малом и Королевском сундуках.</p>')+
   '<button type="button" class="ghost" id="wh-x">Отмена</button></div>';
  if(typeof hydrate==="function")hydrate(sh);$("wh-x").onclick=closeModal;
  sh.querySelectorAll(".whp").forEach(b=>b.onclick=()=>{const h=+b.dataset.h;if(!confirm("Собрать «"+HEROES[h][0]+"» за 3500 ⭐? Сундук выдаст недостающую половинку и 300 прокруток."))return;closeModal();buyItem({item:"fixhalf",h})})}
/* ❄️ Новогодний сундук: шаг 1 — воин серии, шаг 2 — составной воин (левая половинка) */
function nyPick(step,h){const m=$("modal"),sh=$("msheet");m.hidden=false;const base=HEROES.map((H,i)=>i).filter(i=>HEROES[i][4].ny26&&HEROES[i][4].base),comp=HEROES.map((H,i)=>i).filter(i=>HEROES[i][4].ny26&&HEROES[i][4].comp);
  const two=step===2,L=(two?comp:base).map(x=>'<button type="button" class="whp" data-h="'+x+'">'+prev(x,0,two?1:0)+'<small>'+HEROES[x][0]+'</small></button>').join("");
  sh.innerHTML='<div class="box nickbox tkbox whbox"><small class="tk-k">'+SHOP.nyc.stars+' ⭐ · НОВОГОДНИЙ СУНДУК · ШАГ '+(two?2:1)+' ИЗ 2</small><h3>'+(two?'🧩 Выбери составного воина':'❄️ Выбери воина серии')+'</h3><p class="cln">'+(two?'Получишь его <b>левую половинку</b>. Правые выпадают в прокрутках и сундуках составных.':'Карточка Новогодней серии, обычная отделка.')+'</p><div class="whg">'+L+'</div><button type="button" class="ghost" id="wh-x">Отмена</button></div>';
  if(typeof hydrate==="function")hydrate(sh);$("wh-x").onclick=closeModal;
  sh.querySelectorAll(".whp").forEach(b=>b.onclick=()=>{const x=+b.dataset.h;if(!two)return nyPick(2,x);if(!confirm("Купить Новогодний сундук за "+SHOP.nyc.stars+" ⭐?\n\n❄️ "+HEROES[h][0]+"\n🧩 левая половинка: "+HEROES[x][0]+"\n🎴 "+SHOP.nyc.sp+" прокруток"))return;closeModal();buyItem({item:"nyc",h,c:x})})}
window.nyPick=nyPick;
{const _b=buyItem;buyItem=function(p){if(p&&p.item==="nyc"&&p.h==null)return nyPick(1);if(p&&p.item==="relicc"&&p.h==null)return relicPick();if(p&&/^ep[1-8]$/.test(p.item)&&SHOP[p.item].epb&&!p.picks)return epPick(p.item);if(p&&p.item==="whole"&&p.h==null)return wholePick();if(p&&p.item==="fixhalf"&&p.h==null)return fixPick();return _b.apply(this,arguments)}}
// подключаемся к показу покупки: для Сундуков Эпох — своё открытие
{const _ps=payShow;payShow=function(r){const k=r&&r.item;if(k&&(/^ep[1-8]$/.test(k)&&SHOP[k]&&SHOP[k].epb||k==="whole"||k==="fixhalf"||k==="relicc")&&SHOP[k]&&r.status!=="refund"){try{renderAll();loadGold()}catch(e){}try{sfx.coin();hapN("success")}catch(e){}return epOpen(r.res||{},SHOP[k],k)}return _ps.apply(this,arguments)}}
})();
