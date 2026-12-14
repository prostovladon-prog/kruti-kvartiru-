/* 🏰 15.12.2026: Битва кланов — таблица, мой клан, правила. В зачёт клана — 5 лучших игроков */
(function(){
const esc=t=>String(t==null?"":t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const FROM=Date.UTC(2026,11,14,21),TO=Date.UTC(2026,11,15,21);
const live=()=>Date.now()>=FROM&&Date.now()<TO+6*36e5;
function left(ms){ms=Math.max(0,ms);const h=Math.floor(ms/36e5),m=Math.floor(ms%36e5/6e4);return h+" ч "+m+" мин"}
async function open(){const m=$("modal"),sh=$("msheet");m.hidden=false;sh.innerHTML='<div class="box cqbox"><p>Загрузка…</p></div>';
  const r=await act("cq15_get",{});if(!r){m.hidden=true;return}const R=r.rules,M=r.my,now=Date.now(),end=now>=r.to;
  let h='<div class="box cqbox"><small class="tk-k">🏰 БИТВА КЛАНОВ · 15 ДЕКАБРЯ</small><h3>'+(end?'Битва завершена':'До конца: '+left(r.to-now))+'</h3>'+
   '<p class="cq-s">Очки: 🎴 прокрутка — 1 · 🌋 удар по боссу — '+R.boss+' · 🏰 победа в Башне — '+R.tower+'.<br>⚖️ В зачёт клана идут только <b>'+R.top+' лучших</b> игроков — размер клана не важен.</p>';
  if(!M.clan)h+='<div class="cq-my">У тебя нет клана. Вступи или создай во вкладке «Кланы» — и твои очки пойдут в зачёт.</div>';
  else h+='<div class="cq-my"><b>Твой клан: '+(M.place?M.place+' место · '+M.score+' очков':'ещё нет очков')+'</b><br>Твои очки: <b>'+M.me+'</b>'+(M.me<R.min?' · для награды нужно '+R.min:' ✓ награда твоя, если клан в тройке')+
   (M.team.length?'<ol class="cq-team">'+M.team.map(t=>'<li'+(t.top?' class="on"':'')+'>'+esc(t.n)+' — '+t.p+'</li>').join("")+'</ol><small>Подсвечены те, кто идёт в зачёт</small>':'')+'</div>';
  h+='<div class="cq-h">🏆 Таблица кланов</div><ol class="cq-top">'+(r.top.length?r.top.map((x,i)=>'<li'+(x.clan===M.clan?' class="me"':'')+'><span>'+(["🥇","🥈","🥉"][i]||(i+1)+".")+' '+esc(x.name)+'</span><b>'+x.score+'</b></li>').join(""):'<li>Пока пусто — первые очки решают!</li>')+'</ol>'+
   '<div class="cq-h">🎁 Награды (каждому с '+R.min+'+ очками)</div><p class="cq-s">🥇 '+R.prizes[0].sp+' 🎴 + '+R.prizes[0].st+' ⭐ · 🥈 '+R.prizes[1].sp+' 🎴 + '+R.prizes[1].st+' ⭐ · 🥉 '+R.prizes[2].sp+' 🎴 + '+R.prizes[2].st+' ⭐</p>';
  sh.innerHTML=h+'<button type="button" class="mini2" id="cq-x">Закрыть</button></div>';$("cq-x").onclick=()=>{m.hidden=true}}
window.cq15Open=open;
try{if(live()&&typeof MENU_GROUPS!=="undefined")MENU_GROUPS[0][1].unshift({k:"cq15",ic:"🏰",n:"Битва кланов",c:["#ffd36b","#3a5ad8"]})}catch(e){}
if(typeof menuGo==="function"){const _mg=menuGo;menuGo=function(k){if(k==="cq15"){try{menuClose()}catch(e){}return open()}return _mg.apply(this,arguments)}}
function bar(){const sp=$("sec-spin");if(!sp||!live()||Date.now()>=TO)return;let b=$("cq15-slide");if(b)return;
  try{if(typeof EVENT_BARS!=="undefined"&&!EVENT_BARS.includes("cq15-slide"))EVENT_BARS.unshift("cq15-slide")}catch(e){}
  b=document.createElement("button");b.type="button";b.id="cq15-slide";b.className="lot-bar wb-bar";b.onclick=open;
  b.innerHTML='<i aria-hidden="true">🏰</i><span><b>Битва кланов — до 23:59</b><small>в зачёт 5 лучших игроков · награды до 50 🎴 + 30 ⭐</small></span><em aria-hidden="true">›</em>';sp.appendChild(b);if(typeof evCar==="function")evCar()}
setInterval(()=>{try{bar()}catch(e){}},3000);
try{const q=new URLSearchParams(location.search).get("startapp")||(tg&&tg.initDataUnsafe&&tg.initDataUnsafe.start_param)||"";if(q==="cq15"){const tm=setInterval(()=>{if(typeof S==="undefined"||!S||$("boot"))return;clearInterval(tm);open()},500)}}catch(e){}
})();
