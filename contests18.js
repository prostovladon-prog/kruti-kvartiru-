/* 🏅 «Конкурсы дня» — с 20.12.2026 ротация: 2 конкурса в день из пула, календарь на 7 дней, топ-10, порог участия → «Сундук воина».
   Кнопка в «Ещё», вход из канала по ?startapp=c18. */
(function(){
const FROM=Date.UTC(2026,11,17,21);
const now=()=>typeof NOW==="function"?NOW():Date.now();
const on=()=>now()>=FROM&&typeof ONLINE!=="undefined"&&ONLINE;
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const fm=n=>Number(n||0).toLocaleString("ru");
const tm=ms=>{ms=Math.max(0,ms);const h=Math.floor(ms/36e5),m=Math.floor(ms%36e5/6e4);return h?h+" ч "+m+" мин":m+" мин"};
const hm=t=>new Date(t+3*36e5).toISOString().slice(11,16);
const medal=i=>["🥇","🥈","🥉"][i]||(i+1)+".";
const WD=["Вс","Пн","Вт","Ср","Чт","Пт","Сб"];
function stamp(c){const n=now();return n<c.from?"старт через "+tm(c.from-n):n<c.end?"до финиша "+tm(c.end-n):"завершён — призы выданы"}
function top(L,u,pr){if(!L.length)return '<p class="c18-p">Пока никого — будь первым!</p>';
  return '<ol class="c18-top">'+L.map((x,i)=>'<li class="'+(x.me?"me":"")+'"><i>'+medal(i)+'</i><span>'+esc(x.name)+'</span><b>'+fm(x.s)+' '+esc(u)+'</b>'+(pr[i]?'<em>'+pr[i]+' ⭐</em>':'')+'</li>').join("")+'</ol>'}
function draw(r){const m=document.getElementById("modal"),sh=document.getElementById("msheet");if(!m||!sh)return;m.hidden=false;
  let h='<div class="box c18"><h3>🏅 Конкурсы дня</h3>';
  for(const c of r.list){const got=c.k==="siege"||c.k==="lh"?c.myc:c.my,thr=Math.min(100,Math.round(got*100/Math.max(1,c.thr)));
    h+='<section class="c18-s"><b class="c18-h">'+esc(c.n)+' · '+c.prizes.reduce((a,b)=>a+b,0)+' ⭐</b><small class="c18-t">'+hm(c.from)+'–'+hm(c.end)+' · '+stamp(c)+'</small>';
    h+='<p class="c18-p">'+esc(c.d)+'</p><p class="c18-my">Твой счёт: <b>'+fm(c.my)+' '+esc(c.u)+'</b></p>';
    h+='<div class="c18-thr"><i style="width:'+thr+'%"></i><span>🎁 Порог «Сундука воина»: '+fm(got)+' / '+fm(c.thr)+(c.k==="siege"?" атак":"")+(thr>=100?" ✅":"")+'</span></div>';
    h+=top(c.top,c.u,c.prizes)+(c.k==="lh"?'<button type="button" class="craftbtn" id="c18-lh">🗡 Мой боец и таблица выживших</button>':'')+'</section>'}
  if(r.cal&&r.cal.length)h+='<section class="c18-s"><b class="c18-h">📅 Календарь на неделю</b><div class="c18-k">'+r.cal.map((d,i)=>{const t=new Date(d.day+"T12:00:00Z");return '<div><span>'+(i?WD[t.getUTCDay()]+" "+d.day.slice(8)+"."+d.day.slice(5,7):"Сегодня")+'</span><b>'+d.ks.map(esc).join(" + ")+'</b></div>'}).join("")+'</div></section>';
  h+='<button type="button" class="ghost" id="c18-x">Закрыть</button></div>';sh.innerHTML=h;
  document.getElementById("c18-x").onclick=()=>{try{closeModal()}catch(e){m.hidden=true}};const lb=document.getElementById("c18-lh");if(lb)lb.onclick=lhOpen}
/* 🗡 «Последний герой» */
let LHR=null;
async function lhOpen(){const r=await act("lh_get");if(r){LHR=r;lhDraw()}}
function lhDraw(){const m=document.getElementById("modal"),sh=document.getElementById("msheet"),r=LHR;if(!m||!sh||!r)return;m.hidden=false;
  let h='<div class="box c18 lh"><h3>🗡 Последний герой</h3>';
  if(!r.on)h+='<p class="c18-p">Сегодня конкурса нет.'+(r.next?' Следующий — '+r.next.slice(8)+'.'+r.next.slice(5,7)+'.':'')+'</p>';
  else{const n=now(),pick=n<r.pickEnd,my=r.my;
    h+='<p class="c18-p">'+(pick?'Выбор бойца до 12:00 (осталось '+tm(r.pickEnd-n)+'). Сила фиксируется в момент выбора — перевыбрать можно до 12:00.':r.done?'Конкурс завершён.':'Идут раунды · следующий через '+tm(r.next-n)+' · в строю '+r.alive+' из '+r.n)+'</p>';
    if(my){const H=HEROES[my.h];h+='<section class="c18-s"><b class="c18-h">Твой боец: '+esc(H?H[0]:"?")+' · ⚔ '+fm(my.pow)+'</b><p class="c18-my">'+(my.alive?'✅ В строю':'💀 Выбыл')+' · раундов: <b>'+my.r+'</b> · побед: '+my.w+(my.last?' · '+(my.last.bye?'раунд '+my.last.i+' — проход без боя':(my.last.win?'🏆 победа в раунде ':'💢 поражение в раунде ')+my.last.i):'')+'</p>';
      if(!my.alive&&!my.rev&&!r.done&&n-my.lost<r.revMin*6e4)h+='<button type="button" class="craftbtn" id="lh-rev">💫 Воскресить за 2 000 000 🪙 · осталось '+tm(my.lost+r.revMin*6e4-n)+'</button>';
      h+='</section>'}
    if(pick){const L=S.cards.filter(c=>!c.away&&!c.listed).map(c=>({c,p:towerCardPow(c)})).sort((a,b)=>b.p-a.p).slice(0,30);
      h+='<section class="c18-s"><b class="c18-h">'+(my?'Сменить бойца':'Выбери бойца')+'</b><div class="lh-l">'+L.map(x=>'<button type="button" class="lh-c" data-id="'+x.c.id+'"><span>'+esc(HEROES[x.c.h][0])+'<small>'+FIN[x.c.f].k+'</small></span><b>⚔ '+fm(x.p)+'</b></button>').join("")+'</div></section>'}
    h+='<section class="c18-s"><b class="c18-h">Таблица ('+r.alive+' в строю)</b><ol class="c18-top">'+r.list.map((x,i)=>'<li class="'+(x.me?"me":"")+'"><i>'+(x.alive?"✅":"💀")+'</i><span>'+esc(x.name)+' · '+esc(HEROES[x.h]?HEROES[x.h][0]:"")+'</span><b>'+x.r+' р.</b></li>').join("")+'</ol></section>'}
  h+='<button type="button" class="ghost" id="lh-x">Назад</button></div>';sh.innerHTML=h;
  document.getElementById("lh-x").onclick=()=>open();
  const rv=document.getElementById("lh-rev");if(rv)rv.onclick=async()=>{if(!confirm("Воскресить бойца за 2 000 000 🪙? Это можно сделать только один раз."))return;const q=await act("lh_revive");if(q){LHR=q;toast("💫 Боец снова в строю!");lhDraw()}};
  sh.querySelectorAll(".lh-c").forEach(b=>b.onclick=async()=>{const q=await act("lh_pick",{id:+b.dataset.id});if(q){LHR=q;toast("🗡 Боец выбран");lhDraw()}})}
window.lhOpen=lhOpen;
async function open(){if(!on())return;try{if(typeof menuClose==="function")menuClose()}catch(e){}const r=await act("rot_get");if(r)draw(r)}
window.c18Open=open;
{const mg=window.menuGo;if(typeof mg==="function")window.menuGo=menuGo=function(k){if(k!=="c18")return mg.apply(this,arguments);open()}}
{const mo=window.menuOpen;if(typeof mo==="function")window.menuOpen=menuOpen=function(){const x=mo.apply(this,arguments);try{if(on()){const box=document.querySelector("#drw .drw-b");if(box&&!box.querySelector("[data-go=c18]")){const b=document.createElement("button");b.type="button";b.className="drw-ban";b.dataset.go="c18";b.style.background="linear-gradient(135deg,#1f8a5b,#0b4a7a)";b.innerHTML='<i>🏅</i><span><b>Конкурсы дня</b><small>2 конкурса каждый день · топ-5 и сундук за участие</small></span><em>›</em>';box.insertBefore(b,box.firstChild)}}}catch(e){}return x}}
let tries=0;const boot=setInterval(()=>{if(++tries>40){clearInterval(boot);return}if(!on()||typeof S==="undefined"||!S)return;clearInterval(boot);let sp="";try{sp=window.Telegram?.WebApp?.initDataUnsafe?.start_param||new URLSearchParams(location.search).get("startapp")||""}catch(e){}if(sp==="c18")setTimeout(open,900)},500);
})();
