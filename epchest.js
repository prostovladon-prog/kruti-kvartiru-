/* 👑 Сундуки Эпох (2000 ⭐): кинематографичное открытие — тряска, вспышка, лучи, конфетти, карты вылетают и переворачиваются */
(function(){
const EP_COL={ep1:["#ffe9a0","#7a1414","#ffd23a"],ep2:["#ffffff","#1a3aa8","#7ad0ff"],ep3:["#e0f0ff","#1a2a44","#8ab8e8"],ep4:["#ffe0ee","#8a0a2a","#ff7ab0"],ep5:["#ffd23a","#2a0a4a","#ff4ad8"]};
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
   <div class="epx-title"><small>👑 СУНДУК ЭПОХ</small><b>${I.n}</b></div>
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
// подключаемся к показу покупки: для Сундуков Эпох — своё открытие
{const _ps=payShow;payShow=function(r){const k=r&&r.item;if(k&&/^ep[1-5]$/.test(k)&&SHOP[k]&&SHOP[k].epb&&r.status!=="refund"){try{renderAll();loadGold()}catch(e){}try{sfx.coin();hapN("success")}catch(e){}return epOpen(r.res||{},SHOP[k],k)}return _ps.apply(this,arguments)}}
})();
