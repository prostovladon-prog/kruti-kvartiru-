/* 👥 «Великий призыв»: конкурс приглашений. prizOpen(), ?startapp=prizyv. Правила и выплаты — INV в server.js (inv_get). Имя invOpen и ?startapp=inv заняты «Нашествием» */
(function(){
"use strict";
const $=id=>document.getElementById(id),E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const on=()=>{try{return typeof S!=="undefined"&&S&&typeof ONLINE!=="undefined"&&ONLINE}catch(e){return false}},art=h=>{try{return portrait(h,null,true)}catch(e){return ""}},hp=k=>{try{hap(k)}catch(e){}};
const pl=(n,a,b,c)=>n%10===1&&n%100!==11?a:n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?b:c,left=ms=>{ms=Math.max(0,ms);const h=Math.floor(ms/36e5),m=Math.floor(ms%36e5/6e4);return h?h+" ч "+m+" мин":m?m+" мин":"меньше минуты"},hm=t=>new Date(t+3*36e5).toISOString().slice(11,16);
let D=null,off=0,last=0;const now=()=>Date.now()+off,MD=["🥇","🥈","🥉"];
const css=`
#pz02{--bx:#1f4a7a;background:#0d2347}#pz02::before{content:"";position:fixed;inset:0;background:radial-gradient(#0d103050 1.2px,transparent 1.5px) 0 0/9px 9px,linear-gradient(180deg,#0d2347a8,#16386c80 40%,#0d2347f2 100%),url(assets/snowfield.webp) 50% 0/cover}
#pz02 .pz-c{position:relative;margin:4px 12px 0;padding:14px 14px 15px;border:4px solid var(--i);border-radius:22px;background:radial-gradient(#ffffff14 1.2px,transparent 1.5px) 0 0/9px 9px,linear-gradient(150deg,#1f9a6a,#174a8e);box-shadow:4px 6px 0 var(--i);overflow:hidden}
#pz02 .pz-h{display:flex;justify-content:center;align-items:flex-end;height:104px;margin:0 0 2px}#pz02 .pz-h i{width:112px;height:112px;margin:0 -15px -8px}#pz02 .pz-h i:nth-child(2){width:128px;height:128px;z-index:1}
#pz02 .pz-m{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px}#pz02 .pz-m div{padding:9px 3px;border:3px solid var(--i);border-radius:14px;background:#0d103070;text-align:center;font-size:13px;font-weight:700}#pz02 .pz-m b{display:block;font-size:25px;line-height:1.1;font-weight:900;color:var(--yellow)}
#pz02 .pz-t{margin:11px 0 0;font-size:15px;line-height:1.42;font-weight:700}
#pz-slide{background:radial-gradient(#0d103045 1.2px,transparent 1.5px) 0 0/8px 8px,linear-gradient(100deg,#1f9a6a,#174a8e)!important;color:#fff}`;
{const st=document.createElement("style");st.textContent=css;document.head.appendChild(st)}
const row=L=>'<ul class="f-b">'+L.map(([a,b,c])=>'<li class="'+(c?"me":"")+'"><span>'+a+'</span><b>'+b+'</b></li>').join("")+'</ul>',li=L=>'<ul class="f-b">'+L.map(x=>'<li><span style="overflow:visible">'+x+'</span></li>').join("")+'</ul>',fr=n=>n+" "+pl(n,"друг","друга","друзей");
function invite(){hp("light");sendLink("Залетай в «Воины Эпох»: крути карточки воинов, собирай легенды и сражайся! По моей ссылке тебе гарантированный эпик 🎁",linkFor("r_"+S.uid))}
function draw(){const B=$("pz02");if(!B)return;const w=B.querySelector(".f-w"),y=B.scrollTop,hd=s=>'<div class="f-h"><div><b>Великий призыв</b><small>'+s+'</small></div><button type="button" data-x aria-label="Закрыть">✕</button></div>';
 if(!D){w.innerHTML=hd("")+'<p class="f-t" style="text-align:center;padding:90px 0">Трубим в рог…</p>';return}
 if(!D.t0){w.innerHTML=hd("")+'<p class="f-t" style="text-align:center;padding:80px 10px;font-size:17px">Сейчас конкурс не идёт.<br>О следующем напишем в канале.</p>';return}
 const d=D,m=d.my||{},n=now();
 w.innerHTML=hd(d.on?"До конца "+left(d.end-n)+", закроется в "+hm(d.end)+" по Минску":d.paid?"Итоги подведены, призы уже в игре":"Приём закрыт, итоги в "+hm(d.res)+" по Минску")
 +'<div class="pz-c"><div class="pz-h"><i>'+art(11)+'</i><i>'+art(12)+'</i><i>'+art(17)+'</i></div><div class="pz-m"><div><b>'+(m.n||0)+'</b>'+pl(m.n||0,"друг","друга","друзей")+'</div><div><b>'+(m.place||"—")+'</b>место</div><div><b>'+(m.n||0)+'</b>'+pl(m.n||0,"билет","билета","билетов")+'</div></div>'
 +'<p class="pz-t">'+(m.pend?"Ещё "+fr(m.pend)+" в пути: "+pl(m.pend,"ему","им","им")+" осталось сделать "+d.need+" прокруток. Напомни!":m.n?"Отличное начало. Каждый новый друг — ещё билет в розыгрыш.":"Друг засчитывается, когда зайдёт по твоей ссылке и сделает "+d.need+" прокруток.")+'</p>'
 +(d.on?'<button type="button" class="f-go" style="width:100%;margin:13px 0 0" data-go>Позвать друга</button>':"")+'</div>'
 +'<h3>Призы</h3>'+row([["🥇 1 место",d.prizes[0]+" ⭐, Мифический"],["🥈 2 место",d.prizes[1]+" ⭐, Легендарный"],["🥉 3 место",d.prizes[2]+" ⭐, Королевский"],["Розыгрыш по билетам",d.lot.n+" × "+d.lot.st+" ⭐"],["Лучший клан","Королевский всем"],["Хотя бы один друг","Малый сундук"]])
 +'<h3>Кто впереди</h3>'+(d.top.length?row(d.top.map((x,i)=>[(MD[i]||(i+1)+".")+" "+E(x.name),x.n,x.me])):'<p class="f-t">Пока никого. Первое место ждёт тебя!</p>')
 +(d.clans.length?'<h3>Кланы</h3>'+row(d.clans.map((x,i)=>[(MD[i]||(i+1)+".")+" "+E(x.name),x.n,x.me])):"")
 +'<h3>Правила</h3>'+li(["Считаются новые игроки, которые пришли по твоей ссылке <b>сегодня с 00:00</b> и сделали "+d.need+" прокруток.","Новичку по ссылке — гарантированный эпик, тебе — 20 прокруток за друга вместо 10.","Каждый друг — билет. Тройка лидеров получает свои призы, среди остальных разыграем "+d.lot.n+" раза по "+d.lot.st+" ⭐.","Клановый зачёт: друзей складываем по клану, в котором ты был на старте."+(m.lateClan?" Ты вступил позже, поэтому в этот раз клан без тебя.":"")])+'<p class="f-t">Всего живых новичков сегодня: '+(d.tickets||0)+'</p>';B.scrollTop=y}
async function load(q){let r;try{r=await tvAsk("inv_get")}catch(e){r={e:"Нет связи"}}if(r.r){D=r.r;if(D.now)off=D.now-Date.now();last=Date.now();draw();slide();return}if(!q)toast(r.e||"Нет связи")}
window.prizOpen=()=>{if(!on())return;try{menuClose()}catch(e){}try{closeModal()}catch(e){}if(!$("pz02")){const b=document.createElement("div");b.id="pz02";b.className="f25";b.setAttribute("role","dialog");b.setAttribute("aria-label","Великий призыв");b.innerHTML='<div class="f-w"></div>';document.body.appendChild(b);b.addEventListener("click",e=>{const t=e.target.closest("button");if(!t)return;if("x" in t.dataset)return b.remove();if("go" in t.dataset)invite()})}draw();return load()};
function slide(){const sp=$("sec-spin"),ok=D&&D.t0&&(D.on||now()<D.res+2*36e5);let b=$("pz-slide");if(!ok||!sp){if(b)b.remove();return}
 if(!b){try{if(!EVENT_BARS.includes("pz-slide"))EVENT_BARS.unshift("pz-slide")}catch(e){}b=document.createElement("button");b.type="button";b.id="pz-slide";b.className="lot-bar";b.onclick=()=>prizOpen();sp.appendChild(b);if(typeof evCar==="function")evCar()}
 const m=D.my||{},h='<i aria-hidden="true">👥</i><span><b>Великий призыв</b><small>'+(D.on?(m.n?fr(m.n)+(m.place?", место "+m.place:""):D.prizes[0]+" ⭐ за первое место"):"итоги в "+hm(D.res))+'</small></span><em aria-hidden="true">›</em>';if(b.dataset.h!==h){b.dataset.h=h;b.innerHTML=h}}
setInterval(()=>{if(!on()||document.hidden||$("boot"))return;if(Date.now()-last>($("pz02")?2e4:D&&D.on?12e4:3e5))load(true);else slide()},5000);
const menu=()=>{try{const G=MENU_GROUPS[0][1],i=G.findIndex(x=>x.k==="prizyv"),ok=D&&D.t0&&now()<D.res+2*36e5;if(ok&&i<0)G.unshift({k:"prizyv",ic:"👥",n:"Великий призыв",c:["#1f9a6a","#174a8e"]});else if(!ok&&i>=0)G.splice(i,1)}catch(e){}};setInterval(menu,6000);
{const g=window.menuGo;window.menuGo=function(k){if(k==="prizyv"){hp("light");return prizOpen()}return g.apply(this,arguments)}}
{let s="";try{s=new URLSearchParams(location.search).get("startapp")||window.Telegram?.WebApp?.initDataUnsafe?.start_param||""}catch(e){}if(s==="prizyv"){const tm=setInterval(()=>{if(!on()||$("boot"))return;clearInterval(tm);prizOpen()},500)}}
})();
