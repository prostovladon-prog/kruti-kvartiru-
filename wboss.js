/* 🌋 Мировой босс (с 13.12.2026): каждый день 19:00–23:00 по Минску, бьют все вместе, уровни растут ×1,4. Награды — всем, кто бил. */
(function(){
const START=Date.UTC(2026,11,13,16);
const esc=t=>String(t==null?"":t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const mskH=()=>new Date(Date.now()+3*36e5).getUTCHours();
const isOpen=()=>Date.now()>=START&&mskH()>=19&&mskH()<23;
const soon=()=>Date.now()>=START-3*36e5&&mskH()>=16&&mskH()<19;
const left=ms=>{ms=Math.max(0,ms);const h=Math.floor(ms/36e5),m=Math.floor(ms%36e5/6e4);return (h?h+" ч ":"")+m+" мин"};
let R=null,busy=false,timer=null;
function draw(hit){const m=$("modal"),sh=$("msheet");if(!R)return;m.hidden=false;const B=R.boss,M=R.me,now=Date.now();
  let h='<div class="box wbbox"><small class="tk-k">🌋 МИРОВОЙ БОСС · КАЖДЫЙ ДЕНЬ 19:00–23:00</small>';
  if(!B){h+='<div class="wb-ic">🌑</div><h3>Босс спит</h3><p class="wb-s">Проснётся через <b>'+left(R.next-now)+'</b>. Бьют все игроки вместе — чем больше бойцов, тем выше уровень.</p>'+(R.rec?'<p class="wb-s">🏆 Рекорд сервера: <b>'+R.rec+' ур.</b></p>':"")}
  else{const pc=Math.max(0,Math.min(100,B.hp/B.max*100));
    h+='<div class="wb-ic'+(hit?" hit":"")+'">'+B.ic+'</div><h3>'+esc(B.name)+' <span>ур. '+B.lv+'</span></h3>'+
      '<div class="wb-hp"><i style="width:'+pc.toFixed(1)+'%"></i><em>❤️ '+fmtN(B.hp)+' / '+fmtN(B.max)+'</em></div>'+
      '<p class="wb-s">Повержено сегодня: <b>'+R.killed+'</b> · до конца <b>'+left(R.end-now)+'</b>'+(R.rec?' · рекорд <b>'+R.rec+'</b>':'')+'</p>';
    if(hit)h+='<div class="wb-hit'+(hit.crit?" crit":"")+'">'+(hit.crit?"💥 КРИТ! ":"⚔️ ")+'−'+fmtN(hit.dmg)+(hit.titan?' <small>×2 Сердце Титана</small>':'')+(hit.killed?'<br><b>Ты добил уровень '+hit.lv+'! +15 🎴</b>':'')+'</div>';
    const n=M.lim-M.hits;
    h+='<button type="button" class="buy wb-go" data-wbhit="1"'+(n>0?"":" disabled")+'>'+(n>0?"⚔️ Ударить · осталось "+n+" из "+M.lim:"Удары закончились — завтра в 19:00")+'</button>'+
      '<p class="wb-s">Бьют 3 твоих сильнейших по атаке свободных воина. Шанс крита 15% (×2,5). VIP — +2 удара.</p>'+
      '<div class="wb-rw">🎁 За уровень '+B.lv+' всем, кто его бил: <b>+'+B.rw.sp+' 🎴 и +'+fmtN(B.rw.cash)+' 🪙</b><br>🥇 топ-1 уровня +25 🎴 · 🥈🥉 +10 🎴 · добивание +15 🎴<br>🔥 лучший боец дня — легендарный сундук</div>'}
  h+='<div class="wb-me">Твой урон сегодня: <b>'+fmtN(M.dmg)+'</b>'+(M.sp?' · получено +'+M.sp+' 🎴, +'+fmtN(M.cash)+' 🪙':'')+'</div>';
  if(R.top&&R.top.length)h+='<div class="wb-top"><b>🏆 Урон за день</b>'+R.top.map((x,i)=>'<div'+(x.uid===S.uid?' class="me"':'')+'><span>'+(i+1)+'. '+esc(x.n)+'</span><em>'+fmtN(x.d)+'</em></div>').join("")+'</div>';
  h+='<button type="button" class="linkbtn" onclick="closeModal()">Закрыть</button></div>';
  sh.innerHTML=h;const g=sh.querySelector("[data-wbhit]");if(g)g.onclick=()=>hitNow()}
async function load(){try{const r=await act("wb_state",{},15000);if(r)R=r}catch(e){}}
async function wbOpen(){if(typeof ONLINE!=="undefined"&&!ONLINE){toast("Открой игру через Telegram");return}await load();if(!R)return;draw();
  clearInterval(timer);timer=setInterval(async()=>{if($("modal").hidden||!$("msheet").querySelector(".wbbox")){clearInterval(timer);return}if(busy)return;await load();if(!busy)draw()},6000)}
async function hitNow(){if(busy)return;busy=true;const b=$("msheet").querySelector("[data-wbhit]");if(b)b.disabled=true;let r=null;
  try{r=await act("wb_hit",{},20000)}finally{busy=false}if(!r){await load();draw();return}R=r;
  try{hap(r.hit.crit?"heavy":"medium");if(r.hit.killed){sfx.fanfare();burst(3)}else sfx.coin()}catch(e){}draw(r.hit)}
window.wbossOpen=wbOpen;
function bar(){const sp=$("sec-spin");if(!sp||typeof S==="undefined"||!S)return;const on=isOpen(),sn=soon();let b=$("wboss-slide");

  /* 14.12: плашка босса — слайд в общей «горящей строке» (карусели событий), а не отдельная полоса */
  if(!b){try{if(typeof EVENT_BARS!=="undefined"&&!EVENT_BARS.includes("wboss-slide"))(on?EVENT_BARS.unshift("wboss-slide"):EVENT_BARS.push("wboss-slide"))}catch(e){}
    b=document.createElement("button");b.type="button";b.id="wboss-slide";b.className="lot-bar wbs-bar";b.onclick=()=>wbOpen();sp.appendChild(b);if(typeof evCar==="function")evCar()}
  const h=mskH(),when=h<19?"сегодня в 19:00":"завтра в 19:00";
  const t=on?'<b>Мировой босс проснулся!</b><small>бьют все вместе — награды каждому, кто ударил</small>':sn?'<b>Мировой босс в 19:00</b><small>собери сильных воинов — бьют 3 лучших по атаке</small>':'<b>Мировой босс · '+when+'</b><small>рекорд, топ бойцов и награды — загляни</small>';
  b.classList.toggle("wb-idle",!on&&!sn);
  const html='<i aria-hidden="true">🌋</i><span>'+t+'</span><em aria-hidden="true">›</em>';if(b.innerHTML!==html)b.innerHTML=html}
setInterval(bar,3000);
{const q=(()=>{try{return new URLSearchParams(location.search).get("startapp")||(tg&&tg.initDataUnsafe&&tg.initDataUnsafe.start_param)||""}catch(e){return ""}})();
 if(q==="wboss"){const tm=setInterval(()=>{if(typeof S==="undefined"||!S||$("boot"))return;clearInterval(tm);wbOpen()},500)}}
})();
